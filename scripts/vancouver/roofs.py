"""A building's shape, measured from lidar: how high its walls stand, its roof's shape, and the steps
a tall one goes up in (a podium, a tower on it, the plant on top).

shape_of( footprint, dsm, ground ) gives the building's parts, each
	{ 'rings': [ outer, *holes ], 'bottom': z, 'top': z, 'roof': None | ( kind, ... ) }
in metres in the tiles' frame and above sea level, or None where the lidar shows nothing standing.
Roofs: ( 'gable' | 'hip', cx, cy, angle, half length, half width, rise ): over the box turned `angle`
about its middle, the ridge along its length, `top` its eaves; ( 'mesh', points xyz, triangles,
heights round the outer ring ): any other shape (sails, domes, vaults), as measured.
"""

import math

import numpy as np
import rasterio.features
import shapely
from affine import Affine
from scipy import ndimage, signal
from scipy.spatial import Delaunay
from shapely.geometry import Polygon, shape as as_shape
from shapely.ops import nearest_points

# The least a thing must stand over the ground to be a building there.
LEAST = 1.8


def turned( footprint ):

	"""The footprint's own box: its middle, its long side's angle, and half its length and width."""

	box = footprint.minimum_rotated_rectangle
	c = np.array( box.exterior.coords )[ :4 ]
	a, b = c[ 1 ] - c[ 0 ], c[ 2 ] - c[ 1 ]
	la, lb = np.hypot( *a ), np.hypot( *b )
	if lb > la: a, la, lb = b, lb, la
	mid = c.mean( axis = 0 )
	return mid[ 0 ], mid[ 1 ], math.atan2( a[ 1 ], a[ 0 ] ), la / 2, lb / 2


def look( dsm, cx, cy, angle, hu, hv, cell ):

	"""The surface over a turned box: heights (rows along v, columns along u) and each cell's u, v."""

	nu, nv = max( 2, math.ceil( 2 * hu / cell ) ), max( 2, math.ceil( 2 * hv / cell ) )
	u = ( np.arange( nu ) + 0.5 ) * cell - nu * cell / 2
	v = ( np.arange( nv ) + 0.5 ) * cell - nv * cell / 2
	U, V = np.meshgrid( u, v )
	c, s = math.cos( angle ), math.sin( angle )
	return dsm( cx + U * c - V * s, cy + U * s + V * c ), U, V, Affine( cell, 0, u[ 0 ] - cell / 2, 0, cell, v[ 0 ] - cell / 2 )


def local( geometry, cx, cy, angle ):

	c, s = math.cos( angle ), math.sin( angle )
	return shapely.transform( geometry, lambda p: np.column_stack( [ ( p[ :, 0 ] - cx ) * c + ( p[ :, 1 ] - cy ) * s, - ( p[ :, 0 ] - cx ) * s + ( p[ :, 1 ] - cy ) * c ] ) )


def world( geometry, cx, cy, angle ):

	c, s = math.cos( angle ), math.sin( angle )
	return shapely.transform( geometry, lambda p: np.column_stack( [ cx + p[ :, 0 ] * c - p[ :, 1 ] * s, cy + p[ :, 0 ] * s + p[ :, 1 ] * c ] ) )


def polygons( geometry, least = 0 ):

	if geometry.is_empty: return []
	parts = geometry.geoms if hasattr( geometry, 'geoms' ) else [ geometry ]
	return [ p for p in parts if p.geom_type == 'Polygon' and p.area > least ]


def rings( p ):

	return [ np.array( p.exterior.coords )[ :-1 ] ] + [ np.array( r.coords )[ :-1 ] for r in p.interiors if Polygon( r ).area > 4 ]


def pitched( h, U, V, inside, hu, hv ):

	"""The gable or hip that fits a small roof best: ( kind, along v?, eaves, rise ), or None if it's flat."""

	x = h[ inside ]
	mid = np.median( x )
	ok = np.abs( x - mid ) < 4.5
	if ok.sum() < 12: return None
	x, u, v = x[ ok ], np.abs( U[ inside ][ ok ] ), np.abs( V[ inside ][ ok ] )
	flat = x.std()
	if flat < 0.18: return None
	best = None
	for kind, turn, d, reach in ( ( 'gable', False, v, hv ), ( 'gable', True, u, hu ), ( 'hip', False, np.maximum( v, u - ( hu - hv ) ), hv ) ):
		A = np.column_stack( [ np.ones_like( d ), d ] )
		( a, k ), *_ = np.linalg.lstsq( A, x, rcond = None )
		rms = np.sqrt( np.mean( ( x - a - k * d ) ** 2 ) )
		if not 0.09 < -k < 1.9: continue
		if best is None or rms < best[ 0 ] - 0.02: best = ( rms, kind, turn, a + k * reach, -k * reach )
	if best is None or best[ 0 ] > flat * 0.82 or best[ 4 ] > 7: return None
	return best[ 1: ]


def steps( h, inside, ground, cell ):

	"""The heights a roof keeps to, lowest first (m above sea level)."""

	x = h[ inside ]
	x = x[ x > ground + LEAST ]
	if x.size * cell * cell < 8: return []
	lo, hi = np.floor( x.min() ), np.ceil( x.max() ) + 1
	count, edges = np.histogram( x, bins = int( ( hi - lo ) * 2 ) + 4, range = ( lo - 1, hi + 1 ) )
	smooth = ndimage.gaussian_filter1d( count.astype( float ), 1.6 )
	mid = ( edges[ 1: ] + edges[ :-1 ] ) / 2
	need = max( 14 / ( cell * cell ), x.size * 0.03 ) / 6
	peaks, _ = signal.find_peaks( smooth, height = need, distance = 5, prominence = need * 0.5 )
	if len( peaks ) == 0: peaks = [ int( smooth.argmax() ) ]
	return sorted( float( mid[ p ] ) for p in sorted( peaks, key = lambda p: -smooth[ p ] )[ :9 ] )


def mesh_roof( footprint, dsm, ground ):

	"""The roof as measured: a net of points over it, the walls as high as it is at its edges."""

	step = min( 6, max( 1.6, math.sqrt( footprint.area ) / 26 ) )
	outer = footprint.exterior
	n = max( 8, round( outer.length / step ) )
	corners = [ outer.project( shapely.Point( c ) ) for c in outer.coords[ :-1 ] ]
	at = sorted( set( np.round( corners + [ outer.length * k / n for k in range( n ) ], 1 ) ) )
	keep = [ at[ 0 ] ]
	for d in at[ 1: ]:
		if d - keep[ -1 ] > step * 0.35: keep.append( d )
	edge = np.array( [ outer.interpolate( d ).coords[ 0 ] for d in keep ] )
	x0, y0, x1, y1 = footprint.bounds
	X, Y = np.meshgrid( np.arange( x0 + step / 2, x1, step ), np.arange( y0 + step / 2, y1, step ) )
	X = X + ( np.arange( X.shape[ 0 ] ) % 2 )[ :, None ] * step / 2
	grid = np.column_stack( [ X.ravel(), Y.ravel() ] )
	core = footprint.buffer( - step * 0.45 )
	grid = grid[ shapely.contains_xy( core, grid[ :, 0 ], grid[ :, 1 ] ) ]
	# At the edge, the height a little way in: the lidar's cells there are half the ground's.
	inner = footprint.buffer( -1.3 )
	if inner.is_empty: inner = footprint
	near = np.array( [ nearest_points( inner, shapely.Point( p ) )[ 0 ].coords[ 0 ] for p in edge ] )
	at = np.vstack( [ near, grid ] ) if len( grid ) else near
	spread = [ dsm( at[ :, 0 ] + dx, at[ :, 1 ] + dy ) for dx, dy in ( ( 0, 0 ), ( 0.8, 0 ), ( -0.8, 0 ), ( 0, 0.8 ), ( 0, -0.8 ) ) ]
	z = np.maximum( np.median( spread, axis = 0 ), ground + 1 )
	points = np.vstack( [ edge, grid ] ) if len( grid ) else edge
	t = Delaunay( points ).simplices
	middle = points[ t ].mean( axis = 1 )
	t = t[ shapely.contains_xy( footprint.buffer( 0.05 ), middle[ :, 0 ], middle[ :, 1 ] ) ]
	a, b, c = points[ t[ :, 0 ] ], points[ t[ :, 1 ] ], points[ t[ :, 2 ] ]
	turn = ( b[ :, 0 ] - a[ :, 0 ] ) * ( c[ :, 1 ] - a[ :, 1 ] ) - ( b[ :, 1 ] - a[ :, 1 ] ) * ( c[ :, 0 ] - a[ :, 0 ] )
	t[ turn < 0 ] = t[ turn < 0 ][ :, ::-1 ]
	return edge, z[ :len( edge ) ], np.column_stack( [ points, z ] ), t[ np.abs( turn ) > 0.01 ]


def shape_of( footprint, dsm, ground, bottom ):

	footprint = shapely.set_precision( footprint, 0.05 ).simplify( 0.12 )
	if footprint.geom_type != 'Polygon' or footprint.area < 6: return None
	cx, cy, angle, hu, hv = turned( footprint )
	area = footprint.area
	cell = 0.5 if area < 400 else 1 if area < 12000 else 1.5
	h, U, V, place = look( dsm, cx, cy, angle, hu, hv, cell )
	own = local( footprint, cx, cy, angle )
	core = own.buffer( -0.6 if area < 400 else -1 )
	if core.is_empty: core = own
	inside = rasterio.features.rasterize( [ core ], h.shape, transform = place ).astype( bool ) & np.isfinite( h )
	if inside.sum() < 4: return None
	x = h[ inside ]
	if np.percentile( x, 80 ) < ground + LEAST: return None
	whole = [ footprint ]
	part = lambda p, low, top, roof = None: { 'rings': rings( p ), 'bottom': float( low ), 'top': float( top ), 'roof': roof }

	# A house, a garage, a small walk-up: one block with a roof.
	middle = float( np.median( x[ x > ground + 1.2 ] ) )
	if area < 750 and middle - ground < 17:
		if area < 420 and np.percentile( x, 90 ) - middle > 5: x = x[ x < middle + 3 ]  # a tree over it
		roof = pitched( h, U, V, inside & ( h > ground + 1.2 ), hu, hv )
		if roof:
			kind, turn, eaves, rise = roof
			eaves = max( eaves, ground + 1.9 )
			box = ( cx, cy, angle + math.pi / 2, hv, hu ) if turn else ( cx, cy, angle, hu, hv )
			return [ part( footprint, bottom, eaves, ( kind, *box, rise ) ) ]
		if 55 < area < 380:
			# A house's roof that's neither (dormers, wings, trees over it), though it does slope: a hip
			# over its own box, from as low as it keeps to up to as high.
			up = h[ inside & ( h > ground + 1.2 ) & ( h < middle + 4 ) ]
			lean = ( ndimage.maximum_filter( h, 3 ) - ndimage.minimum_filter( h, 3 ) )[ inside ] / ( 2 * cell )
			if up.size > 20 and up.std() > 0.55 and np.mean( ( lean > 0.15 ) & ( lean < 1.8 ) ) > 0.5:
				low, high = np.percentile( up, ( 18, 95 ) )
				low = max( low, ground + 2.2 )
				if high - low > 0.5: return [ part( footprint, bottom, low, ( 'hip', cx, cy, angle, hu, hv, min( high - low, 3.6, hv * 1.2 ) ) ) ]
		if area < 260: return [ part( footprint, bottom, middle ) ]

	at = steps( ndimage.median_filter( h, 3 ), inside, ground, cell )
	if not at: return [ part( footprint, bottom, middle ) ]
	smooth = ndimage.median_filter( np.where( np.isfinite( h ), h, ground ), 3 if cell < 1 else 3 )
	cuts = [ ( a + b ) / 2 for a, b in zip( at, at[ 1: ] ) ]
	# Open ground inside the outline (a court, or an outline drawn too large) is left out.
	level = np.digitize( smooth, [ ground + LEAST, *cuts ] )
	level = ndimage.median_filter( level, 3 )

	# How far the steps are from what's there: a curved or sloping roof is drawn as measured.
	stepped = np.array( [ ground, *at ] )[ level ]
	off = np.abs( smooth - stepped )[ inside & ( level > 0 ) ]
	# Slopes, not steps: most of it leans, and hardly any of it jumps.
	lean = ( ndimage.maximum_filter( smooth, 3 ) - ndimage.minimum_filter( smooth, 3 ) )[ inside ] / ( 2 * cell )
	if area > 260 and off.size and np.mean( off > 0.8 ) > 0.2 and np.mean( lean > 1.4 ) < 0.07 and np.mean( lean > 0.09 ) > 0.5 and np.mean( level[ inside ] > 0 ) > 0.85:
		edge, tops, points, triangles = mesh_roof( footprint, dsm, ground )
		if len( triangles ):
			p = part( Polygon( edge ), bottom, tops.min(), ( 'mesh', points, triangles, tops ) )
			return [ p ]

	parts = []
	full = rasterio.features.rasterize( [ own ], h.shape, transform = place ).astype( bool )
	under = None  # what the next step up stands on: [ ( polygon, top ) ]
	for k in range( 1, len( at ) + 1 ):
		on = ( level >= k ) & full
		if k > 1 or on.sum() < full.sum() * 0.9:
			# The rim of the outline takes the level just inside it (its cells are half the ground's).
			grown = ndimage.binary_dilation( on & ndimage.binary_erosion( full, iterations = 1 ), iterations = max( 1, round( 1 / cell ) ) ) & full
			on = on | ( grown & ~ndimage.binary_erosion( full, iterations = max( 1, round( 1 / cell ) ) ) )
			on = ndimage.binary_opening( on, iterations = 1 )
			on = ndimage.binary_closing( np.pad( on, 2 ), iterations = 1 )[ 2:-2, 2:-2 ] & full
		if not on.any(): break
		if on.sum() > full.sum() * 0.9: shapes = [ own ]
		else:
			shapes = [ as_shape( g ) for g, v in rasterio.features.shapes( on.astype( 'uint8' ), mask = on, transform = place ) ]
			shapes = [ p for s in shapes for p in polygons( s.simplify( max( 0.8, cell * 1.05 ) ).buffer( 0 ).intersection( own ), max( 12, 0.004 * area ) ) ]
		if not shapes: break
		here = []
		for s in shapes:
			mask = rasterio.features.rasterize( [ s ], h.shape, transform = place ).astype( bool ) & ( level == k )
			top = float( np.median( smooth[ mask ] ) ) if mask.sum() > 6 else at[ k - 1 ]
			low = bottom
			if under:
				holds = [ t for p, t in under if p.intersects( s.representative_point() ) ]
				low = min( max( holds, default = min( t for _, t in under ) ), top )
			if top - low < 0.7: continue
			here.append( ( s, top ) )
			for p in polygons( world( s, cx, cy, angle ), 6 ): parts.append( part( p, low, top ) )
		if here: under = here if k == 1 else here + under
	return parts or [ part( footprint, bottom, middle ) ]
