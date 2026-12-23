"""Read what World Drive Build's Vancouver needs from an OpenStreetMap extract (ODbL), in the tiles'
frame (frame.py), and keep it in <work>/osm.pkl for tiles.py.

    curl -o <work>/Vancouver.osm.pbf https://download.bbbike.org/osm/bbbike/Vancouver/Vancouver.osm.pbf
    python scripts/vancouver/osm.py <work folder>
"""

import pickle
import sys
from collections import Counter

import osmium
import shapely
from frame import BOUNDS, TILE, tile_range, xy
from shapely.geometry import LineString, Point, Polygon, box
from shapely.ops import polygonize, unary_union

i0, j0, i1, j1 = tile_range()
AREA = box( i0 * TILE - 60, j0 * TILE - 60, ( i1 + 1 ) * TILE + 60, ( j1 + 1 ) * TILE + 60 )
S, W, N, E = BOUNDS

# What a closed way or multipolygon is drawn as on the ground, first match first.
GROUND = [
	( 'water', { 'natural': { 'water' }, 'waterway': { 'riverbank', 'dock' }, 'landuse': { 'basin', 'reservoir' } } ),
	( 'pitch', { 'leisure': { 'pitch', 'track' } } ),
	( 'pool', { 'leisure': { 'swimming_pool' } } ),
	( 'play', { 'leisure': { 'playground', 'dog_park' } } ),
	( 'parking', { 'amenity': { 'parking' } } ),
	( 'plaza', { 'highway': { 'pedestrian', 'footway' }, 'place': { 'square' }, 'area:highway': { 'pedestrian', 'footway' } } ),
	( 'pier', { 'man_made': { 'pier', 'breakwater', 'quay' } } ),
	( 'sand', { 'natural': { 'beach', 'sand', 'shingle' }, 'golf': { 'bunker' } } ),
	( 'rock', { 'natural': { 'bare_rock', 'scree', 'cliff' }, 'landuse': { 'quarry' } } ),
	( 'mud', { 'natural': { 'mud' }, 'wetland': { 'tidalflat' } } ),
	( 'forest', { 'natural': { 'wood' }, 'landuse': { 'forest' } } ),
	( 'scrub', { 'natural': { 'scrub', 'heath', 'wetland' }, 'landuse': { 'orchard', 'allotments', 'plant_nursery', 'farmland' } } ),
	( 'grass', { 'landuse': { 'grass', 'recreation_ground', 'village_green', 'cemetery', 'meadow', 'flowerbed' }, 'natural': { 'grassland' }, 'leisure': { 'park', 'garden', 'golf_course', 'nature_reserve' } } ),
	( 'build', { 'landuse': { 'construction', 'brownfield' } } ),
	( 'rail', { 'landuse': { 'railway' } } ),
	( 'works', { 'landuse': { 'industrial', 'port', 'commercial', 'retail' } } ),
	( 'homes', { 'landuse': { 'residential' } } ),
]
ROADS = { 'motorway': 14, 'trunk': 13, 'primary': 13, 'secondary': 12, 'tertiary': 10, 'motorway_link': 7, 'trunk_link': 7, 'primary_link': 7, 'secondary_link': 7, 'tertiary_link': 7, 'unclassified': 8, 'residential': 8.4, 'living_street': 6, 'service': 5, 'pedestrian': 7, 'track': 3.5, 'busway': 7 }
PATHS = { 'footway': 1.8, 'cycleway': 2.6, 'path': 1.6, 'steps': 2, 'bridleway': 2 }
RAILS = { 'rail', 'light_rail', 'subway', 'tram' }
KEEP = ( 'building', 'building:part', 'name', 'height', 'min_height', 'building:levels', 'building:min_level', 'building:material', 'building:colour', 'roof:shape', 'roof:height', 'roof:colour', 'addr:housenumber', 'addr:street', 'amenity', 'shop', 'office', 'tourism', 'layer', 'location', 'start_date' )


def number( text ):

	try:
		return float( str( text ).split( ';' )[ 0 ].replace( 'm', '' ).strip() )
	except ( TypeError, ValueError ):
		return None


class Read( osmium.SimpleHandler ):

	def __init__( self ):

		super().__init__()
		self.wkb = osmium.geom.WKBFactory()
		self.out = { 'buildings': [], 'ground': [], 'roads': [], 'paths': [], 'rails': [], 'coast': [], 'power': [], 'lines': [], 'points': [] }

	def node( self, n ):

		t = n.tags
		if not t or not ( S <= n.location.lat <= N and W <= n.location.lon <= E ):
			return
		p = xy( n.location.lon, n.location.lat )
		add = lambda kind, **more: self.out[ 'points' ].append( ( kind, p, more ) )
		if t.get( 'power' ) in ( 'tower', 'pole' ): add( 'pylon' if t[ 'power' ] == 'tower' else 'pole', height = number( t.get( 'height' ) ) )
		elif t.get( 'highway' ) == 'traffic_signals': add( 'signals' )
		elif t.get( 'highway' ) == 'street_lamp': add( 'lamp' )
		elif t.get( 'highway' ) == 'bus_stop': add( 'bus_stop', name = t.get( 'name' ) )
		elif t.get( 'highway' ) == 'crossing': add( 'crossing', marked = t.get( 'crossing:markings', t.get( 'crossing', '' ) ) )
		elif t.get( 'emergency' ) == 'fire_hydrant': add( 'hydrant' )
		elif t.get( 'amenity' ) == 'bench': add( 'bench', heading = number( t.get( 'direction' ) ) )

	def way( self, w ):

		t = w.tags
		if not t or len( w.nodes ) < 2:
			return
		highway, railway = t.get( 'highway' ), t.get( 'railway' )
		coast = t.get( 'natural' ) == 'coastline'
		power = t.get( 'power' ) in ( 'line', 'minor_line', 'cable' )
		pipe = t.get( 'man_made' ) == 'pipeline'
		if not ( highway in ROADS or highway in PATHS or railway in RAILS or coast or power or pipe or t.get( 'waterway' ) in ( 'stream', 'river', 'canal' ) or t.get( 'barrier' ) in ( 'retaining_wall', 'wall' ) or t.get( 'man_made' ) == 'pier' ):
			return
		if t.get( 'area' ) == 'yes' and not coast:
			return
		try:
			line = LineString( [ xy( n.lon, n.lat ) for n in w.nodes if n.location.valid() ] )
		except ( osmium.InvalidLocationError, shapely.errors.GEOSException, ValueError ):
			return
		if not line.intersects( AREA ):
			return
		if coast:
			self.out[ 'coast' ].append( line )
			return
		bridge = t.get( 'bridge', 'no' ) != 'no'
		tunnel = t.get( 'tunnel', 'no' ) not in ( 'no', 'building_passage' ) or t.get( 'location' ) == 'underground'
		info = { 'id': w.id, 'bridge': bridge, 'tunnel': tunnel, 'layer': int( number( t.get( 'layer' ) ) or 0 ), 'name': t.get( 'name' ) }
		if highway in ROADS:
			lanes = number( t.get( 'lanes' ) )
			oneway = t.get( 'oneway' ) in ( 'yes', '1', 'true' ) or highway == 'motorway'
			width = number( t.get( 'width' ) ) or ( lanes * ( 3.5 if highway in ( 'motorway', 'trunk' ) else 3.2 ) + ( 1.2 if highway in ( 'motorway', 'trunk' ) else 0.6 ) if lanes else ROADS[ highway ] )
			# A street with kerbside parking is wider than its marked lanes.
			if highway in ( 'residential', 'tertiary', 'secondary', 'unclassified' ) and not t.get( 'width' ):
				width = max( width, ROADS[ highway ] )
			if highway == 'service' and t.get( 'service' ) == 'alley': width = 4.6
			if highway == 'service' and t.get( 'service' ) in ( 'driveway', 'parking_aisle' ): width = 3.4 if t.get( 'service' ) == 'driveway' else 5.5
			self.out[ 'roads' ].append( ( line, dict( info, kind = highway, service = t.get( 'service' ), width = min( width, 32 ), lanes = lanes, oneway = oneway, surface = t.get( 'surface' ) ) ) )
		elif highway in PATHS:
			self.out[ 'paths' ].append( ( line, dict( info, kind = highway, footway = t.get( 'footway' ), width = number( t.get( 'width' ) ) or PATHS[ highway ], surface = t.get( 'surface' ), marked = t.get( 'crossing:markings', t.get( 'crossing' ) ) ) ) )
		elif railway in RAILS:
			self.out[ 'rails' ].append( ( line, dict( info, kind = railway ) ) )
		elif power:
			self.out[ 'power' ].append( ( line, dict( info, kind = t[ 'power' ], voltage = t.get( 'voltage' ), cables = t.get( 'cables' ), operator = t.get( 'operator' ) ) ) )
		else:
			self.out[ 'lines' ].append( ( line, dict( info, kind = 'pipeline' if pipe else t.get( 'waterway' ) or t.get( 'barrier' ) or t.get( 'man_made' ), height = number( t.get( 'height' ) ), width = number( t.get( 'width' ) ), substance = t.get( 'substance' ), operator = t.get( 'operator' ), location = t.get( 'location' ) ) ) )

	def area( self, a ):

		t = a.tags
		building = t.get( 'building' ) or t.get( 'building:part' )
		kind = None
		if not building or building == 'no':
			building = None
			for name, rules in GROUND:
				if any( t.get( key ) in values for key, values in rules.items() ):
					kind = name
					break
			if not kind: return
		try:
			shape = shapely.from_wkb( self.wkb.create_multipolygon( a ) )
		except ( RuntimeError, osmium.InvalidLocationError ):
			return
		x0, y0, x1, y1 = shape.bounds
		( ax, ay ), ( bx, by ) = xy( x0, y0 ), xy( x1, y1 )
		if bx < AREA.bounds[ 0 ] or by < AREA.bounds[ 1 ] or ax > AREA.bounds[ 2 ] or ay > AREA.bounds[ 3 ]: return
		shape = shapely.transform( shape, _project )
		if not shape.is_valid: shape = shape.buffer( 0 )
		if shape.is_empty: return
		if building:
			for part in shape.geoms if shape.geom_type == 'MultiPolygon' else [ shape ]:
				if part.area > 6: self.out[ 'buildings' ].append( ( part, { k: t[ k ] for k in KEEP if k in t } ) )
		else:
			self.out[ 'ground' ].append( ( kind, shape, { 'sport': t.get( 'sport' ), 'surface': t.get( 'surface' ), 'name': t.get( 'name' ), 'tidal': t.get( 'tidal' ), 'parking': t.get( 'parking' ), 'layer': int( number( t.get( 'layer' ) ) or 0 ) } ) )


def _project( c ):

	import numpy as np
	x, y = xy( c[ :, 0 ], c[ :, 1 ] )
	return np.column_stack( [ x, y ] )


def sea_of( coast ):

	"""The sea, from the coastline (land on its left), cut to AREA."""

	lines = unary_union( [ line.intersection( AREA ) for line in coast ] + [ AREA.exterior ] )
	faces = list( polygonize( lines ) )
	tree = shapely.STRtree( faces )
	votes = Counter()
	for line in coast:
		c = list( line.coords )
		for ( ax, ay ), ( bx, by ) in zip( c, c[ 1: ] ):
			dx, dy = bx - ax, by - ay
			d = ( dx * dx + dy * dy ) ** 0.5
			if d < 0.5: continue
			mx, my = ( ax + bx ) / 2, ( ay + by ) / 2
			for side in ( 1, -1 ):
				p = Point( mx - dy / d * 0.2 * side, my + dx / d * 0.2 * side )
				for f in tree.query( p, predicate = 'within' ): votes[ int( f ) ] += side * d
	return unary_union( [ f for n, f in enumerate( faces ) if votes[ n ] < 0 ] )


if __name__ == '__main__':

	work = sys.argv[ 1 ]
	read = Read()
	read.apply_file( f'{ work }/Vancouver.osm.pbf', locations = True )
	out = read.out
	out[ 'sea' ] = sea_of( out[ 'coast' ] )
	print( { k: len( v ) if hasattr( v, '__len__' ) else round( v.area / 1e6, 1 ) for k, v in out.items() } )
	print( Counter( k for k, *_ in out[ 'ground' ] ) )
	pickle.dump( out, open( f'{ work }/osm.pkl', 'wb' ) )
