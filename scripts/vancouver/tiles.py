"""Cut World Drive Build's Vancouver, or another of its own cities (frame.py), into the tiles the editor streams (src/vancouver/, docs/vancouver.md).

    python scripts/vancouver/tiles.py <work folder> [--only i,j[,i,j...]] [--out drive/public/vancouver]
    MAP_CITY=surrey python scripts/vancouver/tiles.py <work folder> --out drive/public/surrey

Reads what lidar.py, osm.py and fetch.sh left in <work>. Writes, per 500 m tile:
  <i>_<j>.gz    the ground, buildings, roads, trees and what stands on the street
  <i>_<j>.u.gz  what's buried: water, sewers, drains, ducts, tunnels (where there's any)
and for all of it, far.gz (the country from a distance) and index.json.

A .gz is gzip of: uint32 (little-endian) length of the JSON, the JSON, zeros to a multiple of 4,
then the binary the JSON's `bin` names ({ name: [ offset, count, 'i16' | 'u8' | 'i32' ] }, offsets
from the binary's start). Positions are whole decimetres from the tile's south-west corner, a
line's or ring's as one flat list, first point then each next one's difference (x, y, dx, dy, ...).
Heights are decimetres above sea level (CGVD2013). Keys are listed in docs/vancouver.md.
"""

import argparse
import gzip
import json
import math
import os
import pickle
import struct
from collections import defaultdict
from concurrent.futures import ProcessPoolExecutor
from functools import lru_cache

import numpy as np
import pipes
import rasterio.features
import shapely
from affine import Affine
from frame import CITY, LAT0, LON0, MX, MY, TILE, tile_range, xy
from roofs import shape_of
from scipy import ndimage
from shapely.geometry import LineString, Point, Polygon, box, shape as as_shape

VERSION = 1
MARGIN = 20
STEP = 2  # m between the ground's heights
N = TILE // STEP + 1
# The lidar's frame against each source's, m east and north (NAD83 against the web's WGS84).
CITY_SHIFT, OSM_SHIFT = ( -1.0, 0.6 ), ( -0.7, 0.2 )
KINDS = [ 'house', 'walkup', 'tower', 'office', 'retail', 'industrial', 'civic', 'shed', 'parkade', 'glass', 'other' ]
GROUND = [ 'homes', 'works', 'rail', 'grass', 'scrub', 'forest', 'rock', 'mud', 'sand', 'build', 'parking', 'plaza', 'play', 'pitch', 'pool', 'water', 'pier' ]
ROADS = [ 'motorway', 'trunk', 'primary', 'secondary', 'tertiary', 'residential', 'service', 'alley', 'driveway', 'aisle', 'pedestrian', 'track' ]
PATHS = [ 'footway', 'sidewalk', 'crossing', 'cycleway', 'path', 'steps' ]

work = out = None
D = {}


# ---------- What's read ----------

def load_all():

	"""Everything but the lidar, with an index of each: made once, shared by the workers (fork)."""

	osm = pickle.load( open( f'{ work }/osm.pkl', 'rb' ) )
	move = lambda g, d: shapely.transform( g, lambda c: c + np.array( d ) )
	for key in ( 'buildings', 'roads', 'paths', 'rails', 'power', 'lines' ):
		shapes = move( np.array( [ r[ 0 ] for r in osm[ key ] ], dtype = object ), OSM_SHIFT )
		D[ key ] = shapes, [ r[ 1 ] for r in osm[ key ] ], shapely.STRtree( shapes )
	shapes = move( np.array( [ r[ 1 ] for r in osm[ 'ground' ] ], dtype = object ), OSM_SHIFT )
	D[ 'ground' ] = shapes, [ dict( r[ 2 ], kind = r[ 0 ] ) for r in osm[ 'ground' ] ], shapely.STRtree( shapes )
	sea = move( osm[ 'sea' ], OSM_SHIFT )
	D[ 'sea' ] = sea
	D[ 'points' ] = defaultdict( list )
	for kind, ( x, y ), more in osm[ 'points' ]: put( D[ 'points' ], x + OSM_SHIFT[ 0 ], y + OSM_SHIFT[ 1 ], ( kind, more ) )

	D[ 'pipes' ], D[ 'city' ], D[ 'street-trees' ], D[ 'edge' ] = defaultdict( list ), defaultdict( list ), defaultdict( list ), None
	if CITY == 'surrey': return load_surrey()
	city = np.array( pickle.load( open( f'{ work }/city-buildings.pkl', 'rb' ) ), dtype = object )
	city = move( city, CITY_SHIFT )
	D[ 'footprints' ] = city, None, shapely.STRtree( city )

	def lines( name, kind, props ):

		for f in json.load( open( f'{ work }/{ name }.geojson' ) )[ 'features' ]:
			if not f[ 'geometry' ]: continue
			g, p = f[ 'geometry' ], f[ 'properties' ]
			for c in { 'LineString': [ g[ 'coordinates' ] ], 'MultiLineString': g[ 'coordinates' ] }.get( g[ 'type' ], [] ):
				a = np.array( [ q[ :2 ] for q in c ] )
				a = np.column_stack( xy( a[ :, 0 ], a[ :, 1 ] ) ) + CITY_SHIFT
				mid = a[ len( a ) // 2 ] if len( a ) > 2 else a.mean( axis = 0 )
				put( D[ 'pipes' ], *mid, ( kind, a, props( p ) ) )

	def points( name, kind, props = lambda p: {} ):

		for f in json.load( open( f'{ work }/{ name }.geojson' ) )[ 'features' ]:
			if not f[ 'geometry' ] or f[ 'geometry' ][ 'type' ] != 'Point': continue
			x, y = xy( *f[ 'geometry' ][ 'coordinates' ][ :2 ] )
			put( D[ 'city' ], x + CITY_SHIFT[ 0 ], y + CITY_SHIFT[ 1 ], ( kind, props( f[ 'properties' ] ) ) )

	year = lambda p: int( p[ 'installation_date' ][ :4 ] ) if p.get( 'installation_date' ) else 0
	known = lambda v: '' if not v or v.lower() in ( 'blank', 'unknown', 'none' ) else v
	water = lambda p: { 'mm': p.get( 'diameter_mm' ) or 0, 'mat': known( p.get( 'material' ) ), 'year': year( p ) }
	sewer = lambda p: { 'type': known( p.get( 'effluent_type' ) ), 'mat': known( p.get( 'material' ) ) }
	lines( 'water-distribution-mains', 'water', water )
	lines( 'water-transmission-mains', 'transmission', water )
	lines( 'dedicated-fire-protection-systems-dfps-water-mains', 'fire', water )
	lines( 'abandoned-water-mains', 'dead-water', water )
	lines( 'sewer-mains', 'sewer', sewer )
	lines( 'gvrd-sewer-trunk-mains', 'trunk', sewer )
	lines( 'street-lighting-conduits', 'duct', lambda p: { 'mat': known( p.get( 'wireset_type' ) ) } )
	lines( 'street-lighting-abandoned-conduits', 'dead-duct', lambda p: { 'mat': known( p.get( 'wireset_type' ) ) } )
	points( 'sewer-manholes', 'manhole', lambda p: { 'type': known( p.get( 'type' ) ), 'el': p.get( 'cover_elevation_m' ) } )
	points( 'sewer-catch-basins', 'basin' )
	points( 'water-control-valves', 'valve', lambda p: { 'big': p.get( 'size' ) == 'LARGE', 'shut': p.get( 'open_ind' ) == 'CLOSED' } )
	points( 'water-hydrants', 'hydrant', lambda p: { 'colour': known( p.get( 'color' ) ), 'id': p.get( 'id' ) } )
	points( 'street-lighting-poles', 'lamp' )
	points( 'street-lighting-junction-boxes', 'box' )
	points( 'street-lighting-service-panels', 'panel' )
	points( 'traffic-signals', 'signals' )
	put_all( pipes.read( work ) )
	for f in json.load( open( f'{ work }/public-trees.geojson' ) )[ 'features' ]:
		if not f[ 'geometry' ]: continue
		p = f[ 'properties' ]
		x, y = xy( *f[ 'geometry' ][ 'coordinates' ][ :2 ] )
		put( D[ 'street-trees' ], x + CITY_SHIFT[ 0 ], y + CITY_SHIFT[ 1 ], ( p.get( 'genus_name' ) or '', p.get( 'height_m' ) or 0, p.get( 'diameter_cm' ) or 0 ) )
	lots = []
	for f in json.load( open( f'{ work }/property-parcel-polygons.geojson' ) )[ 'features' ]:
		if not f[ 'geometry' ]: continue
		g = shapely.transform( as_shape( f[ 'geometry' ] ), lambda c: np.column_stack( xy( c[ :, 0 ], c[ :, 1 ] ) ) + CITY_SHIFT )
		lots += [ p for p in ( g.geoms if g.geom_type == 'MultiPolygon' else [ g ] ) if p.area > 20 ]
	lots = np.array( lots, dtype = object )
	D[ 'lots' ] = lots, None, shapely.STRtree( lots )


def load_surrey():

	import surrey
	shapes, heights = surrey.outlines( work )
	shapes = np.array( shapes, dtype = object )
	D[ 'footprints' ] = shapes, [ { 'height': h } for h in heights ], shapely.STRtree( shapes )
	put_all( surrey.read( work ) )
	lots = np.array( surrey.lots( work ), dtype = object )
	D[ 'lots' ] = lots, None, shapely.STRtree( lots )
	# Past the city by a little there's only the country from a distance.
	D[ 'edge' ] = surrey.edge( work ).buffer( 200 )


def put_all( read ):

	for what, kind, at, facts in read:
		if what == 'point': put( D[ 'city' ], *at, ( kind, facts ) )
		else: put( D[ 'pipes' ], *( at[ len( at ) // 2 ] if len( at ) > 2 else at.mean( axis = 0 ) ), ( kind, at, facts ) )


def put( index, x, y, what ):

	index[ math.floor( x / TILE ), math.floor( y / TILE ) ].append( ( x, y, what ) )


@lru_cache( 24 )
def lidar( i, j ):

	try:
		d = np.load( f'{ work }/lidar/{ i }_{ j }.npz' )
	except FileNotFoundError:
		return None
	return d[ 'dtm' ], d[ 'dsm' ]


def sampler( which, median = False ):

	"""f( x, y ): the lidar at any points, across the tiles' edges (NaN where there's none)."""

	def at( x, y ):

		x, y = np.asarray( x, float ), np.asarray( y, float )
		z = np.full( x.shape, np.nan )
		ti, tj = np.floor( x / TILE ).astype( int ), np.floor( y / TILE ).astype( int )
		for i, j in { *zip( ti.ravel().tolist(), tj.ravel().tolist() ) }:
			d = lidar( i, j )
			if d is None: continue
			on = ( ti == i ) & ( tj == j )
			row = ( j + 1 ) * TILE + MARGIN - y[ on ] - 0.5
			col = x[ on ] - i * TILE + MARGIN - 0.5
			z[ on ] = ndimage.map_coordinates( d[ which ], [ row, col ], order = 1, mode = 'nearest' )
		return z

	return at


bare, surface = sampler( 0 ), sampler( 1 )


# ---------- What's written ----------

def flat( points, x0, y0 ):

	p = np.round( ( np.asarray( points )[ :, :2 ] - ( x0, y0 ) ) * 10 ).astype( int )
	p = p[ np.r_[ True, np.any( np.diff( p, axis = 0 ) != 0, axis = 1 ) ] ]
	return np.vstack( [ p[ :1 ], np.diff( p, axis = 0 ) ] ).ravel().tolist()


def pack( path, data, binary = {} ):

	at, blobs, names = 0, [], {}
	for name, a in binary.items():
		kind = { 'int16': 'i16', 'uint8': 'u8', 'int32': 'i32' }[ a.dtype.name ]
		raw = a.astype( a.dtype.newbyteorder( '<' ) ).tobytes()
		names[ name ] = [ at, int( a.size ), kind ]
		raw += b'\0' * ( - len( raw ) % 4 )
		at += len( raw )
		blobs.append( raw )
	text = json.dumps( dict( data, bin = names ), separators = ( ',', ':' ), ensure_ascii = False ).encode()
	body = struct.pack( '<I', len( text ) ) + text + b'\0' * ( - ( 4 + len( text ) ) % 4 ) + b''.join( blobs )
	with open( path, 'wb' ) as f: f.write( gzip.compress( body, 9, mtime = 0 ) )
	return os.path.getsize( path )


def number( v ):

	try: return float( str( v ).split( ';' )[ 0 ].replace( 'm', '' ).strip() )
	except ( TypeError, ValueError ): return None


def kind_of( t, area, tall, use ):

	b = ( t.get( 'building' ) or t.get( 'building:part' ) or 'yes' ).lower()
	if b in ( 'garage', 'garages', 'shed', 'carport', 'hut', 'roof', 'kiosk' ) or ( area < 62 and tall < 5.5 ): return 'shed'
	if b in ( 'house', 'detached', 'semidetached_house', 'terrace', 'bungalow', 'houseboat', 'duplex' ): return 'house'
	if b == 'parking' or t.get( 'amenity' ) == 'parking': return 'parkade'
	if b in ( 'greenhouse', 'conservatory' ): return 'glass'
	if b in ( 'industrial', 'warehouse', 'manufacture', 'hangar', 'boathouse', 'storage_tank', 'silo', 'service', 'transportation' ): return 'industrial'
	if b in ( 'school', 'university', 'college', 'hospital', 'church', 'cathedral', 'temple', 'mosque', 'civic', 'public', 'government', 'train_station', 'museum', 'library', 'fire_station', 'stadium', 'grandstand', 'sports_hall', 'sports_centre', 'community_centre', 'religious' ) or t.get( 'amenity' ) in ( 'school', 'place_of_worship', 'library', 'hospital', 'theatre', 'community_centre', 'fire_station', 'police', 'townhall' ): return 'civic'
	if b in ( 'office', 'hotel' ) or 'office' in t: return 'office' if b != 'hotel' or tall > 22 else 'walkup'
	if b in ( 'apartments', 'residential', 'dormitory' ): return 'tower' if tall > 24 else 'walkup'
	if b in ( 'retail', 'supermarket', 'shop' ) or 'shop' in t: return 'retail' if tall < 24 else 'office'
	if b == 'commercial': return 'office' if tall > 13 else 'retail'
	if use == 'works': return 'industrial' if tall < 16 else 'office'
	if tall > 24: return 'tower'
	if area < 330 and tall < 12.5: return 'house'
	return 'walkup' if tall > 7.5 and area < 2500 else 'retail'


def tile( job ):

	i, j = job
	x0, y0 = i * TILE, j * TILE
	d = lidar( i, j )
	if d is None: return i, j, None
	dtm, dsm = d
	here, wide = box( x0, y0, x0 + TILE, y0 + TILE ), box( x0 - 14, y0 - 14, x0 + TILE + 14, y0 + TILE + 14 )
	grid = Affine( 1, 0, x0 - MARGIN, 0, -1, y0 + TILE + MARGIN )
	paint = lambda shapes, touched = False: rasterio.features.rasterize( shapes, dtm.shape, transform = grid, all_touched = touched ).astype( bool ) if shapes else np.zeros( dtm.shape, bool )
	inside = lambda x, y: x0 <= x < x0 + TILE and y0 <= y < y0 + TILE
	sea = D[ 'sea' ].intersection( box( x0 - MARGIN, y0 - MARGIN, x0 + TILE + MARGIN, y0 + TILE + MARGIN ) )
	wet = paint( [ sea ] if not sea.is_empty else [] )

	# ---------- the ground ----------
	z = np.where( np.isfinite( dtm ), dtm, 0 ).astype( float )
	hole = ~np.isfinite( dtm ) & ~wet
	if hole.any() and np.isfinite( dtm ).any():
		near = ndimage.distance_transform_edt( ~np.isfinite( dtm ), return_distances = False, return_indices = True )
		z = np.where( hole, np.where( np.isfinite( dtm ), dtm, 0 )[ tuple( near ) ], z )
	if wet.any():
		off = np.minimum( ndimage.distance_transform_edt( wet ), MARGIN - 2 )
		z = np.where( wet, - 0.9 - off * 0.2, z )
	def spots( key, least = 1, more = lambda t: True ):

		shapes, tags, tree = D[ key ]
		return [ ( shapes[ k ], tags[ k ] if tags else None ) for k in sorted( tree.query( wide, predicate = 'intersects' ).tolist() ) if not tags or more( tags[ k ] ) ]

	areas = []
	order = { k: n for n, k in enumerate( GROUND ) }
	for shape, t in sorted( spots( 'ground' ), key = lambda s: ( order[ s[ 1 ][ 'kind' ] ], - s[ 0 ].area ) ):
		if t[ 'layer' ] < 0 or t.get( 'parking' ) in ( 'underground', 'multi-storey', 'rooftop' ): continue
		# (A lake a little up its shore, as the sea is below.)
		cut = ( shape.buffer( 0.8 ) if t[ 'kind' ] == 'water' else shape ).intersection( wide ).simplify( 0.25 )
		for p in getattr( cut, 'geoms', [ cut ] ):
			if p.geom_type != 'Polygon' or p.area < 3: continue
			item = [ order[ t[ 'kind' ] ], [ flat( r.coords[ :-1 ], x0, y0 ) for r in ( p.exterior, *p.interiors ) ] ]
			if t[ 'kind' ] == 'water':
				inner = paint( [ p ] )
				if t.get( 'tidal' ) == 'yes' or not inner.any(): level = 0.
				else: level = float( np.nanpercentile( z[ inner ], 15 ) )
				z = np.where( inner, np.minimum( z, level - 0.9 ), z )
				item.append( round( level * 10 ) )
			elif t[ 'kind' ] == 'pier':
				inner = paint( [ p ], True )
				top = dsm[ inner & np.isfinite( dsm ) ]
				# Over the water it's a deck at its own height; on land, just paving.
				item.append( round( float( np.percentile( top, 35 ) ) * 10 ) if top.size and ( wet & inner ).sum() > inner.sum() * 0.3 else None )
			elif t[ 'kind' ] == 'pitch': item.append( t.get( 'sport' ) or '' )
			elif t[ 'kind' ] in ( 'plaza', 'parking' ): item.append( t.get( 'surface' ) or '' )
			areas.append( item )
	m = MARGIN
	nodes = np.zeros( ( N, N ) )
	c = m + STEP * np.arange( N )
	for dr, dc in ( ( -1, -1 ), ( -1, 0 ), ( 0, -1 ), ( 0, 0 ) ): nodes += z[ np.ix_( c + dr, c + dc ) ] / 4
	heights = np.round( nodes * 20 ).astype( np.int32 )  # rows from the north, each from the west: 5 cm steps
	d2 = np.diff( np.diff( heights, axis = 1, prepend = 0 ), axis = 0, prepend = 0 )
	soft = np.clip( d2, -32768, 32767 ).astype( np.int16 )

	# ---------- buildings ----------
	named = [ ( s, t ) for s, t in spots( 'buildings' ) ]
	ways = [ ( s, t ) for s, t in named if 'building:part' not in t or t.get( 'building' ) ]
	tree = shapely.STRtree( [ s for s, _ in ways ] )
	uses = [ ( s, t[ 'kind' ] ) for s, t in spots( 'ground', more = lambda t: t[ 'kind' ] in ( 'works', 'homes' ) ) ]
	found = []
	for s, t in spots( 'footprints' ): found.append( ( s, None ) )
	published = { id( s ): t[ 'height' ] for s, t in spots( 'footprints' ) if t }
	mine = shapely.STRtree( [ s for s, _ in found ] ) if found else None
	for s, t in ways:
		if mine is not None:
			over = [ found[ k ][ 0 ] for k in mine.query( s ) ]
			if over and shapely.union_all( over ).intersection( s ).area > 0.3 * s.area: continue
		found.append( ( s, t ) )
	buildings, solid, trade = [], [], []
	for s, t in found:
		if s.geom_type != 'Polygon': continue
		solid.append( s )
		q = s.representative_point()
		if not inside( q.x, q.y ): continue
		if t is None:
			best = max( ( ( ways[ k ][ 0 ].intersection( s ).area, k ) for k in tree.query( s, predicate = 'intersects' ) ), default = ( 0, 0 ) )
			t = ways[ best[ 1 ] ][ 1 ] if best[ 0 ] > 0.35 * s.area else {}
		if ( number( t.get( 'layer' ) ) or 0 ) < 0 or t.get( 'location' ) == 'underground': continue
		edge = np.array( s.exterior.segmentize( 4 ).coords )
		g = bare( edge[ :, 0 ], edge[ :, 1 ] )
		g = np.where( np.isfinite( g ), g, 0 )
		ground, low = float( np.median( g ) ), float( g.min() ) - 0.6
		floors = number( t.get( 'building:levels' ) )
		told = number( t.get( 'height' ) ) or ( floors * 3.1 + 1 if floors else published.get( id( s ) ) or None )
		parts = shape_of( s, surface, ground, low )
		if parts is None or ( told and told > 12 and max( p[ 'top' ] for p in parts ) < ground + told * 0.45 ):
			# Nothing there when the lidar was flown: newer, if the open map says how tall it is.
			if not told or told < 2.2:
				solid.pop()
				continue
			r = shapely.set_precision( s, 0.05 ).simplify( 0.12 )
			if r.geom_type != 'Polygon' or r.area < 6: continue
			parts = [ { 'rings': [ np.array( r.exterior.coords )[ :-1 ] ], 'bottom': low, 'top': ground + told, 'roof': None } ]
		tall = max( p[ 'top' ] for p in parts ) - ground
		use = next( ( k for a, k in uses if a.contains( q ) ), None )
		made = []
		for p in parts:
			r = p[ 'roof' ]
			dm = lambda v: round( float( v ) * 10 )
			item = [ [ flat( ring, x0, y0 ) for ring in p[ 'rings' ] ], dm( p[ 'bottom' ] ), dm( p[ 'top' ] ) ]
			if r and r[ 0 ] == 'mesh':
				_, points, triangles, tops = r
				item += [ 3, np.round( ( points - ( x0, y0, 0 ) ) * 10 ).astype( int ).ravel().tolist(), triangles.ravel().tolist(), len( tops ) ]
				item[ 0 ] = []  # the ring is the net's first points, with their heights
			elif r:
				kind, cx, cy, angle, hu, hv, rise = r
				item += [ 1 if kind == 'gable' else 2, [ dm( cx - x0 ), dm( cy - y0 ), round( math.degrees( angle ) * 10 ), dm( hu ), dm( hv ), dm( rise ) ] ]
			made.append( item )
		entry = [ KINDS.index( kind_of( t, s.area, tall, use ) ), round( ground * 10 ), made ]
		if KINDS[ entry[ 0 ] ] in ( 'office', 'retail', 'parkade' ): trade.append( s )
		extra = {}
		if t.get( 'name' ): extra[ 'n' ] = t[ 'name' ]
		if t.get( 'addr:housenumber' ) and t.get( 'addr:street' ): extra[ 'a' ] = f"{ t[ 'addr:housenumber' ] } { t[ 'addr:street' ] }"
		for key, short in ( ( 'building:colour', 'c' ), ( 'roof:colour', 'r' ), ( 'building:material', 'm' ) ):
			if t.get( key ): extra[ short ] = t[ key ]
		if floors: extra[ 'f' ] = floors
		if extra: entry.append( extra )
		buildings.append( entry )

	def from_afar():

		# From afar: every fourth height, what's there, and the bigger buildings as blocks.
		step = 10  # 20 m
		rough_kind = np.zeros( dtm.shape, np.uint8 )
		for name, k in ( ( 'homes', 1 ), ( 'works', 2 ), ( 'grass', 3 ), ( 'scrub', 4 ), ( 'forest', 4 ), ( 'sand', 5 ), ( 'rock', 6 ), ( 'mud', 6 ), ( 'water', 7 ) ):
			rough_kind[ paint( [ s for s, t in spots( 'ground', more = lambda t: t[ 'kind' ] == name and t[ 'layer' ] >= 0 ) ] ) ] = k
		rough_kind[ wet ] = 8
		far = nodes[ :-1:step, :-1:step ], rough_kind[ m + 10:m + TILE:20, m + 10:m + TILE:20 ]
		blocks = []
		for e in buildings:
			for p in e[ 2 ]:
				if p[ 2 ] - e[ 1 ] < 110: continue
				ring = np.cumsum( np.array( p[ 0 ][ 0 ] if p[ 0 ] else np.diff( np.array( p[ 4 ] ).reshape( -1, 3 )[ :p[ 6 ], :2 ], axis = 0, prepend = 0 ).ravel() ).reshape( -1, 2 ), axis = 0 ) / 10
				g = Polygon( ring )
				if g.area < 120: continue
				q = np.array( g.minimum_rotated_rectangle.exterior.coords )
				a, b = q[ 1 ] - q[ 0 ], q[ 2 ] - q[ 1 ]
				mid = q[ :4 ].mean( axis = 0 )
				blocks.append( [ round( x0 + mid[ 0 ] ), round( y0 + mid[ 1 ] ), round( np.hypot( *a ) ), round( np.hypot( *b ) ), round( math.degrees( math.atan2( a[ 1 ], a[ 0 ] ) ) ), round( p[ 1 ] / 10 ), round( p[ 2 ] / 10 ), e[ 0 ] ] )
		return far, blocks

	top = lambda: max( [ p[ 2 ] / 10 for e in buildings for p in e[ 2 ] ] + [ float( nodes.max() ) + 20 ] )
	# Outside the city: only what's seen of it from inside.
	if D[ 'edge' ] is not None and not D[ 'edge' ].intersects( here ): return i, j, ( 0, 0, 0, 0, {}, *from_afar(), [] )

	# ---------- roads, paths, rails and their decks ----------
	streets = spots( 'roads' ) + spots( 'rails' ) + [ s for s in spots( 'paths' ) if s[ 1 ][ 'bridge' ] ]
	width = lambda t: t.get( 'width' ) or 4.6
	bridges = [ ( s, t ) for s, t in streets if t[ 'bridge' ] and not t[ 'tunnel' ] ]

	def deck( line, t ):

		"""A bridge's own height along it, from the lidar's surface (cars and rails over it left out)."""

		n = max( 2, math.ceil( line.length / 8 ) + 1 )
		at = np.linspace( 0, line.length, n )
		p = np.array( [ line.interpolate( a ).coords[ 0 ] for a in at ] )
		q = np.array( [ line.interpolate( min( a + 0.5, line.length ) ).coords[ 0 ] for a in at ] ) - np.array( [ line.interpolate( max( a - 0.5, 0 ) ).coords[ 0 ] for a in at ] )
		q /= np.maximum( np.hypot( *q.T ), 1e-6 )[ :, None ]
		reach = np.linspace( -0.36, 0.36, 7 ) * width( t )
		x = p[ :, :1 ] - q[ :, 1: ] * reach
		y = p[ :, 1: ] + q[ :, :1 ] * reach
		h = surface( x, y )
		h = np.nanpercentile( np.where( np.isfinite( h ), h, 0 ), 28, axis = 1 )
		over = [ s.buffer( width( u ) / 2 + 1 ) for s, u in bridges if u[ 'layer' ] > t[ 'layer' ] and s.intersects( line ) ]
		if over:
			hid = shapely.contains_xy( shapely.union_all( over ), p[ :, 0 ], p[ :, 1 ] )
			if 0 < hid.sum() < n: h[ hid ] = np.interp( at[ hid ], at[ ~hid ], h[ ~hid ] )
		if n > 4:
			h = ndimage.median_filter( h, 5, mode = 'nearest' )
			ends = h[ [ 0, -1 ] ].copy()
			h = ndimage.gaussian_filter1d( h, 1.2, mode = 'nearest' )
			h[ [ 0, -1 ] ] = ends
		return p, h

	roads, paths, rails, decks, tunnels, spans = [], [], [], [], [], []
	for ( shapes, kind ) in ( ( spots( 'roads' ), 'road' ), ( spots( 'rails' ), 'rail' ), ( spots( 'paths' ), 'path' ) ):
		for s, t in shapes:
			if t[ 'bridge' ] and not t[ 'tunnel' ]:
				# Whole, in the tile its middle is in.
				c = s.interpolate( 0.5, normalized = True )
				if not inside( c.x, c.y ): continue
				p, h = deck( s, t )
				g = bare( p[ :, 0 ], p[ :, 1 ] )
				g = np.where( np.isfinite( g ), g, -2 )
				# A long one is drawn from further off than its tile is: it goes in far.gz too, in the map's
				# own metres, and the tile's is marked as left to that ( the last number ).
				long = s.length > 260 and kind == 'road'
				made = lambda a, b: [ kind, flat_all( p, a, b ), np.round( h * 10 ).astype( int ).tolist(), np.round( g * 10 ).astype( int ).tolist(), round( width( t ), 1 ), t.get( 'name' ) or '', t.get( 'lanes' ) or 0, t[ 'layer' ], t[ 'kind' ] ]
				decks.append( made( x0, y0 ) + ( [ 1 ] if long else [] ) )
				if long: spans.append( made( 0, 0 ) )
				continue
			cut = s.intersection( wide )
			for part in getattr( cut, 'geoms', [ cut ] ):
				if part.geom_type != 'LineString' or part.length < 0.5: continue
				xs = flat( part.simplify( 0.08 ).coords, x0, y0 )
				if t[ 'tunnel' ]:
					tunnels.append( [ kind, xs, round( width( t ), 1 ), t.get( 'name' ) or '', t[ 'kind' ] ] )
				elif kind == 'road':
					k = t[ 'kind' ].replace( '_link', '' )
					k = { 'alley': 'alley', 'driveway': 'driveway', 'parking_aisle': 'aisle' }.get( t.get( 'service' ), k ) if k == 'service' else { 'unclassified': 'residential', 'living_street': 'residential', 'busway': 'tertiary' }.get( k, k )
					roads.append( [ ROADS.index( k ), xs, round( t[ 'width' ], 1 ), t.get( 'lanes' ) or 0, 1 if t[ 'oneway' ] else 0, t.get( 'name' ) or '', 1 if '_link' in t[ 'kind' ] else 0, t.get( 'surface' ) or '' ] )
				elif kind == 'rail': rails.append( [ xs, t[ 'kind' ] ] )
				else:
					k = t.get( 'footway' ) if t.get( 'footway' ) in ( 'sidewalk', 'crossing' ) else { 'bridleway': 'path' }.get( t[ 'kind' ], t[ 'kind' ] )
					paths.append( [ PATHS.index( k ), xs, round( t[ 'width' ], 1 ), t.get( 'marked' ) or '' if k == 'crossing' else t.get( 'surface' ) or '' ] )

	# ---------- trees, each where the lidar finds one ----------
	tall = np.where( np.isfinite( dsm ) & np.isfinite( dtm ), dsm - dtm, 0 )
	power = spots( 'power', more = lambda t: t[ 'kind' ] != 'cable' )
	keep_off = [ s.buffer( 1.6 ) for s in solid ] + [ s.buffer( width( t ) / 2 + 1 ) for s, t in bridges ] + [ s.buffer( 2.5 ) for s, t in power if t[ 'kind' ] == 'line' ]
	near = [ ( x, y, w ) for a in ( -1, 0, 1 ) for b in ( -1, 0, 1 ) for x, y, w in D[ 'points' ].get( ( i + a, j + b ), [] ) ]
	keep_off += [ Point( x, y ).buffer( 9 ) for x, y, ( k, _ ) in near if k == 'pylon' ]
	works = paint( [ s for s, k in uses if k == 'works' ] )
	tall[ paint( keep_off, True ) | wet | ( tall > 78 ) ] = 0
	crowns = ndimage.gaussian_filter( ndimage.median_filter( tall, 3 ), 0.8 )
	tops = np.zeros( tall.shape, bool )
	for low, high, window in ( ( 2.6, 9, 5 ), ( 9, 19, 7 ), ( 19, 99, 9 ) ):
		on = ( crowns > low ) & ( crowns <= high )
		tops |= on & ( crowns == ndimage.maximum_filter( crowns, footprint = round_window( window ) ) )
	# A crown, not a post, a wire, a container or a parked truck: rough, and wide enough.
	spread = ndimage.uniform_filter( ( tall > 2 ).astype( float ), 5 )
	rough = ndimage.generic_gradient_magnitude( tall, ndimage.sobel )
	rough = ndimage.uniform_filter( rough, 5 )
	tops &= ( spread > 0.3 ) & ( rough > np.where( works, 6, 2.2 ) )
	# Lower than a truck on a roadway or a parking lot: that's what it is, unless the city has a tree there.
	driven = paint( [ s.buffer( max( width( t ) / 2 - 0.2, 1 ) ) for s, t in spots( 'roads' ) if not t[ 'tunnel' ] ] + [ s for s, k in uses if k == 'parking' ] )
	street = [ ( x, y, w ) for a in ( -1, 0, 1 ) for b in ( -1, 0, 1 ) for x, y, w in D[ 'street-trees' ].get( ( i + a, j + b ), [] ) ]
	kinds = near_points( street )
	trees, matched = [], set()
	r, c = np.nonzero( tops[ m:m + TILE, m:m + TILE ] )
	for a, b in zip( r.tolist(), c.tolist() ):
		h = float( crowns[ a + m, b + m ] )
		if crowns[ a + m, b + m ] == crowns[ a + m, b + m + 1 ] and tops[ a + m, b + m + 1 ]: continue
		px, py = b + 0.5, TILE - a - 0.5
		# How far out it stays above half its height, up to what a tree that tall may.
		lim = min( 9, 1.2 + h * 0.3 )
		reach = 1
		while reach < lim:
			ring = [ crowns[ int( a + m + reach * dy ), int( b + m + reach * dx ) ] for dx, dy in ( ( 1, 0 ), ( -1, 0 ), ( 0, 1 ), ( 0, -1 ), ( 0.7, 0.7 ), ( -0.7, 0.7 ), ( 0.7, -0.7 ), ( -0.7, -0.7 ) ) ]
			if np.median( ring ) < h * 0.55: break
			reach += 0.5
		near_one = kinds( x0 + px, y0 + py, 4.5 )
		if driven[ a + m, b + m ] and h < 4.4 and ( near_one is None or math.dist( ( x0 + px, y0 + py ), street[ near_one ][ :2 ] ) > 1.5 ): continue
		genus = 0
		if near_one is not None:
			matched.add( near_one )
			genus = GENERA.get( street[ near_one ][ 2 ][ 0 ].upper(), 1 )
		else: genus = 2 if h > 17 and h / max( reach, 1 ) > 4.2 else 0
		trees.append( ( round( px * 10 ), round( py * 10 ), round( h * 10 ), round( reach * 10 ) + 256 * genus ) )
	# The city's own that are too small or too new to see from the air.
	for k, ( x, y, ( genus, h, _ ) ) in enumerate( street ):
		if k in matched or not inside( x, y ): continue
		h = h if 1.5 < h < 9 else 3.5
		trees.append( ( round( ( x - x0 ) * 10 ), round( ( y - y0 ) * 10 ), round( h * 10 ), round( max( 0.7, h * 0.24 ) * 10 ) + 256 * GENERA.get( genus.upper(), 1 ) ) )

	# ---------- what stands on the street, and what's under it ----------
	spot = lambda x, y: [ round( ( x - x0 ) * 10 ), round( ( y - y0 ) * 10 ) ]
	things, buried = defaultdict( list ), defaultdict( list )
	# What a city lists here itself, the open map needn't.
	listed = { kind for _, _, ( kind, _ ) in D[ 'city' ].get( ( i, j ), [] ) }
	in_city = bool( listed )
	for x, y, ( kind, t ) in D[ 'city' ].get( ( i, j ), [] ):
		p = spot( x, y )
		if kind == 'manhole': things[ kind ].append( p + [ { 'Sanitary': 1, 'Storm': 2, 'Combined': 3 }.get( t[ 'type' ], 0 ), round( t[ 'el' ] * 100 ) if t[ 'el' ] else None ] + ( [ round( t[ 'deep' ] * 100 ) if t[ 'deep' ] and 0.3 < t[ 'deep' ] < 25 else None, t[ 'by' ] ] if t.get( 'by' ) else [] ) )
		elif kind == 'valve': things[ kind ].append( p + [ ( 1 if t[ 'big' ] else 0 ) + ( 2 if t[ 'shut' ] else 0 ) ] )
		elif kind == 'hydrant': things[ kind ].append( p + [ t[ 'colour' ], t[ 'id' ] or '' ] )
		elif kind == 'pole': things[ kind ].append( p + [ round( t[ 'height' ] * 10 ) ] )
		else: things[ kind ].append( p )
	for x, y, ( kind, t ) in D[ 'points' ].get( ( i, j ), [] ):
		if kind in listed and kind in ( 'lamp', 'hydrant', 'pole' ): continue
		p = spot( x, y )
		if kind in ( 'pylon', 'pole' ): p.append( round( ( t.get( 'height' ) or 0 ) * 10 ) )
		elif kind == 'bus_stop': p.append( t.get( 'name' ) or '' )
		elif kind == 'bench': p.append( t.get( 'heading' ) )
		elif kind == 'crossing': p.append( t.get( 'marked' ) or '' )
		things[ 'junction' if kind == 'signals' else kind ].append( p )
	wires = []
	for s, t in power:
		c = s.interpolate( 0.5, normalized = True )
		if inside( c.x, c.y ): wires.append( [ flat( s.coords, x0, y0 ), t[ 'kind' ], t.get( 'voltage' ) or '', t.get( 'cables' ) or '' ] )
	for x, y, ( kind, a, t ) in D[ 'pipes' ].get( ( i, j ), [] ):
		if len( a ) > 2: a = np.array( LineString( a ).simplify( 0.05 ).coords )
		xs = flat( a, x0, y0 )
		if len( xs ) < 4: continue
		by = t.get( 'by', 0 )
		if kind in ( 'sewer', 'trunk', 'dead-sewer' ):
			item = [ xs, t[ 'type' ], t[ 'mat' ] ]
			if by:
				# Its inverts, if they're somewhere a sewer could be under this ground: a slip in the city's
				# books ( a digit, or feet ) would have it in the air or a street's length down.
				ends = [ t[ 'up' ], t[ 'down' ] ]
				if ends[ 0 ] is not None:
					g = bare( a[ [ 0, -1 ], 0 ], a[ [ 0, -1 ], 1 ] )
					least = - 1.5 if t[ 'type' ] == 'Culvert' else 0.2
					if not all( least < g[ k ] - ends[ k ] < 20 for k in ( 0, 1 ) ): ends = [ None, None ]
				item += [ t[ 'mm' ], t[ 'year' ], *( None if e is None else round( e * 100 ) for e in ends ), by ]
			buried[ kind ].append( item )
		elif kind == 'service': buried[ kind ].append( [ xs, t[ 'type' ], t[ 'mm' ], t[ 'mat' ], t[ 'year' ], by ] )
		elif kind in ( 'duct', 'dead-duct' ): buried[ kind ].append( [ xs, t[ 'mat' ] ] + ( [ t[ 'mm' ], by ] if by else [] ) )
		else: buried[ kind ].append( [ xs, t[ 'mm' ], t[ 'mat' ], t[ 'year' ] ] + ( [ by ] if by else [] ) )
		if t.get( 'more' ): buried[ kind ][ -1 ].append( t[ 'more' ] )
	for s, t in spots( 'power', more = lambda t: t[ 'kind' ] == 'cable' ):
		c = s.interpolate( 0.5, normalized = True )
		if inside( c.x, c.y ): buried[ 'power' ].append( [ flat( s.coords, x0, y0 ), t.get( 'voltage' ) or '', t.get( 'operator' ) or '' ] )
	for s, t in spots( 'lines', more = lambda t: t[ 'kind' ] == 'pipeline' ):
		c = s.interpolate( 0.5, normalized = True )
		if inside( c.x, c.y ) and t.get( 'location' ) not in ( 'overground', 'overhead', 'surface' ): buried[ 'pipeline' ].append( [ flat( s.coords, x0, y0 ), t.get( 'substance' ) or '', t.get( 'operator' ) or '' ] )
	if tunnels: buried[ 'tunnel' ] = tunnels

	lots = []
	if in_city or CITY != 'vancouver' or i < 4:
		city = shapely.STRtree( solid ) if solid else None
		shops = shapely.STRtree( trade ) if trade else None
		for s, _ in spots( 'lots' ):
			full = sum( solid[ k ].intersection( s ).area for k in city.query( s ) ) / s.area if city else 0
			# Round an office or shops it's paving too, not a yard.
			shop = sum( trade[ k ].intersection( s ).area for k in shops.query( s ) ) / s.area if shops else 0
			q = s.representative_point()
			use = next( ( k for a, k in uses if a.contains( q ) ), None )
			cut = s.intersection( wide ).simplify( 0.2 )
			for p in getattr( cut, 'geoms', [ cut ] ):
				if p.geom_type == 'Polygon' and p.area > 10: lots.append( [ 1 if full > 0.62 or shop > 0.2 or use == 'works' else 0, flat( p.exterior.coords[ :-1 ], x0, y0 ) ] )
	# A little up the shore, so it meets the ground rather than stopping short of it.
	coast = sea.buffer( 1.3 ).intersection( wide ).simplify( 0.3 )
	shore = [ [ flat( r.coords[ :-1 ], x0, y0 ) for r in ( p.exterior, *p.interiors ) ] for p in getattr( coast, 'geoms', [ coast ] ) if p.geom_type == 'Polygon' and p.area > 1 ]
	data = { 'v': VERSION, 'i': i, 'j': j, 'sea': shore, 'areas': areas, 'lots': lots, 'buildings': buildings, 'roads': roads, 'paths': paths, 'rails': rails, 'decks': decks, 'things': things, 'wires': wires }
	size = pack( f'{ out }/{ i }_{ j }.gz', data, { 'ground': soft.ravel(), 'trees': np.array( trees, np.int16 ).reshape( -1, 4 ).ravel() } )
	under = pack( f'{ out }/{ i }_{ j }.u.gz', { 'v': VERSION, 'i': i, 'j': j, **buried } ) if buried else 0

	count = { 'buildings': len( buildings ), 'trees': len( trees ), 'pipes': sum( len( v ) for v in buried.values() ) }
	return i, j, ( size, under, float( nodes.min() ), top(), count, *from_afar(), spans )


# Tree genera the editor draws apart: 1 a broad street tree, 2 a conifer, 3 a cherry or plum, 4 a maple,
# 5 a narrow or small one.
GENERA = { **dict.fromkeys( [ 'PICEA', 'PSEUDOTSUGA', 'THUJA', 'TSUGA', 'PINUS', 'ABIES', 'CEDRUS', 'CHAMAECYPARIS', 'SEQUOIADENDRON', 'SEQUOIA', 'METASEQUOIA', 'CUPRESSUS', 'X', 'CALOCEDRUS', 'CRYPTOMERIA', 'TAXUS' ], 2 ), 'PRUNUS': 3, 'ACER': 4, 'CARPINUS': 5, 'MAGNOLIA': 5, 'CORNUS': 5, 'STYRAX': 5, 'PYRUS': 5, 'MALUS': 3, 'CRATAEGUS': 5, 'PARROTIA': 5 }


def round_window( n ):

	r = n // 2
	y, x = np.mgrid[ -r:r + 1, -r:r + 1 ]
	return x * x + y * y <= r * r + 1


def near_points( points ):

	if not points: return lambda x, y, reach: None
	from scipy.spatial import cKDTree
	tree = cKDTree( [ p[ :2 ] for p in points ] )

	def nearest( x, y, reach ):

		d, k = tree.query( ( x, y ), distance_upper_bound = reach )
		return int( k ) if np.isfinite( d ) else None

	return nearest


def flat_all( points, x0, y0 ):

	"""As flat, keeping every point (heights go with them)."""

	p = np.round( ( points - ( x0, y0 ) ) * 10 ).astype( int )
	return np.vstack( [ p[ :1 ], np.diff( p, axis = 0 ) ] ).ravel().tolist()


if __name__ == '__main__':

	a = argparse.ArgumentParser()
	a.add_argument( 'work' )
	a.add_argument( '--out', default = 'drive/public/vancouver' )
	a.add_argument( '--only' )
	args = a.parse_args()
	work, out = args.work, args.out
	os.makedirs( out, exist_ok = True )
	load_all()
	i0, j0, i1, j1 = tile_range()
	jobs = [ ( i, j ) for j in range( j0, j1 + 1 ) for i in range( i0, i1 + 1 ) ]
	if args.only:
		n = [ int( v ) for v in args.only.split( ',' ) ]
		jobs = list( zip( n[ ::2 ], n[ 1::2 ] ) )
	columns, rows = i1 - i0 + 1, j1 - j0 + 1
	cells = 25
	heights = np.zeros( ( rows * cells, columns * cells ), np.int16 )
	kinds = np.zeros( heights.shape, np.uint8 )
	blocks, spans, listed, total = [], [], [], 0
	import multiprocessing
	with ProcessPoolExecutor( 4, mp_context = multiprocessing.get_context( 'fork' ) ) as pool:
		for n, ( i, j, got ) in enumerate( pool.map( tile, jobs, chunksize = 4 ) ):
			if not got: continue
			size, under, low, top, count, ( fz, fk ), big, long = got
			total += size + under
			if size: listed.append( [ i, j, round( low ), round( top ), 1 if under else 0 ] )
			r, c = ( j1 - j ) * cells, ( i - i0 ) * cells
			heights[ r:r + cells, c:c + cells ] = np.round( fz * 10 )
			kinds[ r:r + cells, c:c + cells ] = fk
			blocks += big
			spans += long
			if args.only or n % 100 == 0: print( n, i, j, size, under, count, round( total / 1e6, 1 ), 'MB', flush = True )
	if not args.only:
		d2 = np.diff( np.diff( heights.astype( int ), axis = 1, prepend = 0 ), axis = 0, prepend = 0 ).astype( np.int16 )
		far = pack( f'{ out }/far.gz', { 'v': VERSION, 'west': i0 * TILE, 'north': ( j1 + 1 ) * TILE, 'spacing': 20, 'columns': columns * cells, 'rows': rows * cells, 'blocks': blocks, 'decks': spans }, { 'ground': d2.ravel(), 'kinds': kinds.ravel() } )
		json.dump( { 'version': VERSION, 'lat': LAT0, 'lon': LON0, 'mx': MX, 'my': MY, 'tile': TILE, 'step': STEP, 'range': [ i0, j0, i1, j1 ], 'kinds': KINDS, 'ground': GROUND, 'roads': ROADS, 'paths': PATHS, 'tiles': listed }, open( f'{ out }/index.json', 'w' ), separators = ( ',', ':' ) )
		print( 'far', far, 'total', round( ( total + far ) / 1e6, 1 ), 'MB', len( listed ), 'tiles,', len( blocks ), 'blocks' )
