"""How high each building in Greater Vancouver really stands, what shape its roof is and where a tall one
steps back, measured from lidar: Natural Resources Canada's HRDEM mosaic (1 m, Open Government Licence -
Canada), its surface (roofs, trees) over its bare earth. For facts.py.

    CITY_NEW_YORK=~/.cache/vancouver-metro CITY_SPOT=49.245,-123.03 node scripts/new-york/dump.mjs 49.245,-123.03 16500
    python3 scripts/vancouver/measure.py ~/.cache/vancouver-metro 49.245,-123.03

Writes <folder>/measured.jsonl, a line for each building: { id, at, area, top (the map's), g (ground above
the sea), h (its roof's middle over the ground), hi (its highest), roof: [ kind, eaves, rise, share it explains ],
steps: [ [ ring (m east and north of the spot), from, to ], ... ] }.
Needs numpy, scipy, shapely, rasterio, affine.
"""

import json
import math
import os
import sys
from concurrent.futures import ProcessPoolExecutor

import numpy as np
import rasterio
import rasterio.features
import shapely
from affine import Affine
from rasterio.warp import transform
from rasterio.windows import Window
from scipy import ndimage, signal
from shapely.geometry import Polygon, shape as as_shape

BASE = 'https://canelevation-dem.s3.ca-central-1.amazonaws.com/hrdem-mosaic-1m/2_3-mosaic-1m-'
R = 6371008.8
BLOCK = 1500
MARGIN = 70
ENV = dict( GDAL_DISABLE_READDIR_ON_OPEN = 'EMPTY_DIR', GDAL_HTTP_MAX_RETRY = 6, GDAL_HTTP_RETRY_DELAY = 2, GDAL_HTTP_MULTIPLEX = 'NO', GDAL_CACHEMAX = 256 )


def box_of( p ):

	"""The outline's own box: its middle, its long side's angle, and half its length and width."""

	c = np.array( p.minimum_rotated_rectangle.exterior.coords )[ :4 ]
	a, b = c[ 1 ] - c[ 0 ], c[ 2 ] - c[ 1 ]
	la, lb = np.hypot( *a ), np.hypot( *b )
	if lb > la: a, la, lb = b, lb, la
	m = c.mean( axis = 0 )
	return m[ 0 ], m[ 1 ], math.atan2( a[ 1 ], a[ 0 ] ), la / 2, lb / 2


def pitched( h, U, V, inside, hu, hv ):

	"""The gable (its ridge along, or across) or hip that fits a small roof: [ kind, eaves, rise, share of its slope explained ]."""

	x = h[ inside ]
	ok = np.abs( x - np.median( x ) ) < 4.5
	if ok.sum() < 20: return None
	x, u, v = x[ ok ], np.abs( U[ inside ][ ok ] ), np.abs( V[ inside ][ ok ] )
	flat = x.std()
	if flat < 0.18: return None
	best = None
	for kind, d, reach in ( ( 1, v, hv ), ( 2, u, hu ), ( 3, np.maximum( v, u - ( hu - hv ) ), hv ) ):
		A = np.column_stack( [ np.ones_like( d ), d ] )
		( a, k ), *_ = np.linalg.lstsq( A, x, rcond = None )
		rms = np.sqrt( np.mean( ( x - a - k * d ) ** 2 ) )
		if not 0.07 < -k < 1.9: continue
		if best is None or rms < best[ 0 ] - 0.02: best = ( rms, kind, a + k * reach, -k * reach )
	if best is None: return None
	rms, kind, eaves, rise = best
	return [ kind, round( float( eaves ), 1 ), round( float( rise ), 1 ), round( float( 1 - ( rms / flat ) ** 2 ), 2 ) ]


def levels( x, cells, cell ):

	"""The heights a big roof keeps to, lowest first."""

	x = x[ x > 2.2 ]
	if x.size * cell * cell < 40: return []
	count, edges = np.histogram( x, bins = int( ( np.ceil( x.max() ) + 3 ) * 2 ), range = ( 0, np.ceil( x.max() ) + 3 ) )
	smooth = ndimage.gaussian_filter1d( count.astype( float ), 1.8 )
	mid = ( edges[ 1: ] + edges[ :-1 ] ) / 2
	need = max( 60 / ( cell * cell ), cells * 0.035 ) / 6
	peaks, _ = signal.find_peaks( smooth, height = need, distance = 7, prominence = need * 0.5 )
	if len( peaks ) == 0: peaks = [ int( smooth.argmax() ) ]
	return sorted( float( mid[ p ] ) for p in sorted( peaks, key = lambda p: - smooth[ p ] )[ :5 ] )


def square( ring ):

	"""A ring in the building's own frame, its near-straight sides made straight and its corners square."""

	pts = np.array( ring )
	for _ in range( 2 ):
		n = len( pts )
		out = pts.copy()
		for i in range( n ):
			j = ( i + 1 ) % n
			d = np.abs( pts[ j ] - pts[ i ] )
			if d[ 0 ] > d[ 1 ] * 3.2: out[ i ][ 1 ] = out[ j ][ 1 ] = ( out[ i ][ 1 ] + out[ j ][ 1 ] ) / 2
			elif d[ 1 ] > d[ 0 ] * 3.2: out[ i ][ 0 ] = out[ j ][ 0 ] = ( out[ i ][ 0 ] + out[ j ][ 0 ] ) / 2
		pts = out
	return pts


def steps_of( h, own, place, cell ):

	"""A big building's steps, from the street up: [ [ polygon in its own frame, from, to ] ]."""

	full = rasterio.features.rasterize( [ own ], h.shape, transform = place ).astype( bool )
	smooth = ndimage.median_filter( np.nan_to_num( h ), 5 )
	core = ndimage.binary_erosion( full, iterations = max( 1, round( 1 / cell ) ) )
	if core.sum() < 30: return None
	at = levels( smooth[ core ], core.sum(), cell )
	if len( at ) < 2: return None
	keep = [ at[ 0 ] ]
	for z in at[ 1: ]:
		if z - keep[ -1 ] > max( 3.2, 0.08 * at[ -1 ] ): keep.append( z )
		else: keep[ -1 ] = z if ( np.abs( smooth[ core ] - z ) < 1 ).sum() > ( np.abs( smooth[ core ] - keep[ -1 ] ) < 1 ).sum() else keep[ -1 ]
	at = keep
	if len( at ) < 2: return None
	area = own.area
	out, under = [], [ ( own, 0.0 ) ]
	for k, z in enumerate( at ):
		cut = ( at[ k - 1 ] + z ) / 2 if k else 2.2
		on = ( smooth > cut ) & full
		share = on.sum() / full.sum()
		if k == 0 or share > 0.93:
			shapes = [ own ]
		else:
			on = ndimage.binary_closing( np.pad( ndimage.binary_opening( on, iterations = max( 1, round( 1.5 / cell ) ) ), 4 ), iterations = 2 )[ 4:-4, 4:-4 ] & full
			shapes = [ as_shape( g ) for g, _ in rasterio.features.shapes( on.astype( 'uint8' ), mask = on, transform = place ) ]
			tidy = []
			for s in shapes:
				s = Polygon( s.exterior ).simplify( 1.3 )
				if s.is_empty or s.geom_type != 'Polygon' or s.area < max( 45, 0.02 * area ): continue
				t = Polygon( square( np.array( s.exterior.coords )[ :-1 ] ) )
				if not t.is_valid or abs( t.area - s.area ) > 0.12 * s.area: t = s
				t = t.intersection( own ) if own.is_valid else t
				tidy += [ q for q in ( t.geoms if hasattr( t, 'geoms' ) else [ t ] ) if q.geom_type == 'Polygon' and q.area > max( 45, 0.02 * area ) ]
			shapes = tidy
		if not shapes: break
		here = []
		for s in shapes:
			spot = s.representative_point()
			low = max( [ t for p, t in under if p.contains( spot ) ], default = None )
			if low is None: continue
			if z - low < 2.5: continue
			here.append( ( s, z ) )
			out.append( [ s, low, z ] )
		under = under + here
	return out if len( out ) > 1 else None


def block( job ):

	folder, lat0, lon0, x0, y0, list_ = job
	done = f'{ folder }/measured/{ x0 }_{ y0 }.jsonl'
	if os.path.exists( done ): return 0
	size = BLOCK + 2 * MARGIN
	got = {}
	with rasterio.Env( **ENV ):
		for kind in ( 'dtm', 'dsm' ):
			with rasterio.open( f'{ BASE }{ kind }.tif' ) as src:
				r, c = src.index( x0 - MARGIN + 0.5, y0 + BLOCK + MARGIN - 0.5 )
				a = src.read( 1, window = Window( c, r, size, size ), boundless = True, fill_value = src.nodata ).astype( 'float32' )
				a[ ( a < -500 ) | ( a > 5000 ) ] = np.nan
				got[ kind ] = a
	dtm, dsm = got[ 'dtm' ], got[ 'dsm' ]
	left, topmost = x0 - MARGIN, y0 + BLOCK + MARGIN
	cos = math.cos( math.radians( lat0 ) )
	lines = []
	for b, ring in list_:
		p = Polygon( ring )
		if not p.is_valid: p = p.buffer( 0 )
		if p.geom_type != 'Polygon' or p.area < 30: continue
		cx, cy, angle, hu, hv = box_of( p )
		cell = 0.5 if p.area < 500 else 1
		nu, nv = math.ceil( 2 * hu / cell ) + 2, math.ceil( 2 * hv / cell ) + 2
		u, v = ( np.arange( nu ) + 0.5 ) * cell - nu * cell / 2, ( np.arange( nv ) + 0.5 ) * cell - nv * cell / 2
		U, V = np.meshgrid( u, v )
		co, si = math.cos( angle ), math.sin( angle )
		X, Y = cx + U * co - V * si, cy + U * si + V * co
		at = [ topmost - Y - 0.5, X - left - 0.5 ]
		ground = ndimage.map_coordinates( dtm, at, order = 1, mode = 'nearest' )
		roof = ndimage.map_coordinates( dsm, at, order = 1, mode = 'nearest' )
		own = shapely.transform( p, lambda q: np.column_stack( [ ( q[ :, 0 ] - cx ) * co + ( q[ :, 1 ] - cy ) * si, - ( q[ :, 0 ] - cx ) * si + ( q[ :, 1 ] - cy ) * co ] ) )
		place = Affine( cell, 0, u[ 0 ] - cell / 2, 0, cell, v[ 0 ] - cell / 2 )
		core = own.buffer( -1 )
		if core.is_empty: core = own
		inside = rasterio.features.rasterize( [ core ], U.shape, transform = place ).astype( bool ) & np.isfinite( roof ) & np.isfinite( ground )
		if inside.sum() < 12: continue
		# (Its lowest ground: a building stands on the low side of its slope in the game too.)
		g = float( np.median( ground[ inside ] ) )
		h = roof - g
		x = h[ inside ]
		rec = { 'id': b[ 'id' ], 'at': [ b[ 'lat' ], b[ 'lon' ] ], 'area': b[ 'area' ], 'top': b.get( 'top' ), 'floors': b.get( 'floors' ), 'cls': b.get( 'cls' ), 'g': round( g, 1 ), 'h': round( float( np.median( x ) ), 1 ), 'hi': round( float( np.percentile( x, 97 ) ), 1 ), 'lo': round( float( np.percentile( x, 10 ) ), 1 ) }
		if p.area < 900 and rec[ 'h' ] > 2 and rec[ 'h' ] < 18:
			fit = pitched( h, U, V, inside & ( h > 1.5 ), hu, hv )
			if fit: rec[ 'roof' ] = fit
		if rec[ 'hi' ] > 15 and p.area > 260:
			s = steps_of( h, own, place, cell )
			if s:
				rec[ 'steps' ] = []
				for q, low, z in s:
					w = np.array( q.exterior.coords )[ :-1 ]
					wx, wy = cx + w[ :, 0 ] * co - w[ :, 1 ] * si, cy + w[ :, 0 ] * si + w[ :, 1 ] * co
					lo, la = transform( 'EPSG:3979', 'EPSG:4326', wx.tolist(), wy.tolist() )
					rec[ 'steps' ].append( [ [ [ round( math.radians( o - lon0 ) * R * cos, 1 ), round( math.radians( a - lat0 ) * R, 1 ) ] for o, a in zip( lo, la ) ], round( low, 1 ), round( z, 1 ) ] )
		lines.append( json.dumps( rec, separators = ( ',', ':' ) ) )
	with open( done + '.tmp', 'w' ) as f: f.write( '\n'.join( lines ) + '\n' )
	os.replace( done + '.tmp', done )
	return len( lines )


if __name__ == '__main__':

	folder = os.path.expanduser( sys.argv[ 1 ] )
	lat0, lon0 = map( float, sys.argv[ 2 ].split( ',' ) )
	cos = math.cos( math.radians( lat0 ) )
	os.makedirs( f'{ folder }/measured', exist_ok = True )
	all_ = [ b for b in json.load( open( f'{ folder }/buildings.json' ) ) if b[ 'area' ] >= 40 and not b.get( 'under' ) and -123.30 < b[ 'lon' ] < -122.86 and 49.10 < b[ 'lat' ] < 49.385 ]
	flat = np.array( [ q for b in all_ for q in b[ 'ring' ] ] )
	xs, ys = transform( 'EPSG:4326', 'EPSG:3979', ( lon0 + np.degrees( flat[ :, 0 ] / ( R * cos ) ) ).tolist(), ( lat0 + np.degrees( flat[ :, 1 ] / R ) ).tolist() )
	xy = np.column_stack( [ xs, ys ] )
	jobs, k = {}, 0
	for b in all_:
		ring = xy[ k:k + len( b[ 'ring' ] ) ]
		k += len( b[ 'ring' ] )
		m = ring.mean( axis = 0 )
		key = ( int( m[ 0 ] // BLOCK * BLOCK ), int( m[ 1 ] // BLOCK * BLOCK ) )
		jobs.setdefault( key, [] ).append( ( { q: b.get( q ) for q in ( 'id', 'lat', 'lon', 'area', 'top', 'floors', 'cls' ) }, ring ) )
	order = sorted( jobs, key = lambda q: - len( jobs[ q ] ) )
	if len( sys.argv ) > 3: order = order[ :int( sys.argv[ 3 ] ) ]
	print( len( all_ ), 'buildings in', len( order ), 'blocks', flush = True )
	n = 0
	with ProcessPoolExecutor( 4 ) as pool:
		for i, got in enumerate( pool.map( block, ( ( folder, lat0, lon0, *q, jobs[ q ] ) for q in order ) ) ):
			n += got
			if i % 20 == 0: print( i + 1, len( order ), n, flush = True )
	with open( f'{ folder }/measured.jsonl', 'w' ) as f:
		for q in order: f.write( open( f'{ folder }/measured/{ q[ 0 ] }_{ q[ 1 ] }.jsonl' ).read() )
	print( n, 'measured' )
