#!/usr/bin/env python3
"""The City of Surrey's own open data for World Drive Build's Surrey, fetched as GeoJSON:

    python3 scripts/vancouver/surrey.py <work folder>

From the city's ArcGIS server (its OpenData service). Files already there are kept, so remove one to
have it again. Published under the Open Government Licence - City of Surrey.

And read for tiles.py and roads.py: read() as pipes.py's does, outlines(), lots(), edge() and streets(),
in the tiles' frame ( MAP_CITY=surrey ).
"""

import json
import os
import sys
from concurrent.futures import ThreadPoolExecutor

import numpy as np
import shapely
from frame import xy
from neighbours import get
from pipes import levels, number
from pipes import material as common
from shapely.geometry import shape

SERVER = 'https://gisservices.surrey.ca/arcgis/rest/services/OpenData/MapServer/'
# Our name for each layer: its number there, and the facts kept of each feature.
# (Not the sanitary services, 44: the server lists all 96,357 of them with no line to any.)
LAYERS = {
	'water': ( 58, 'MAIN_TYPE2 MAIN_SIZE MATERIAL STATUS YR OWNER' ),
	'water-services': ( 69, 'CONNECTION_TYPE2 CONNECTION_SIZE MATERIAL STATUS YR' ),
	'hydrant-leads': ( 72, 'CONNECTION_TYPE2 CONNECTION_SIZE MATERIAL STATUS YR' ),
	'hydrants': ( 71, 'HYDRANT_NO STATUS' ),
	'valves': ( 74, 'VALVE_TYPE2 VALVE_SIZE STATUS OPERATING_STATUS' ),
	'sanitary': ( 41, 'MAIN_TYPE2 MAIN_SIZE MATERIAL UP_ELEVATION DOWN_ELEVATION STATUS YR OWNER' ),
	'sanitary-manholes': ( 46, 'MANHOLE_TYPE2 RIM_ELEVATION OUTFLOW_ELEVATION DEPTH STATUS' ),
	'storm': ( 18, 'MAIN_TYPE2 MAIN_SIZE MAIN_SIZE_2 MATERIAL MAIN_SHAPE UP_ELEVATION DOWN_ELEVATION STATUS YR OWNER' ),
	'storm-services': ( 22, 'LATERAL_TYPE2 LATERAL_SIZE MATERIAL IC_DEPTH INVERT STATUS YR' ),
	'storm-leads': ( 20, 'LATERAL_TYPE2 LATERAL_SIZE MATERIAL INVERT STATUS YR' ),
	'storm-manholes': ( 23, 'MANHOLE_TYPE2 RIM_ELEVATION OUTFLOW_ELEVATION DEPTH STATUS' ),
	'basins': ( 24, 'DEVICE_TYPE2 STATUS' ),
	'poles': ( 125, 'POLE_TYPE2 STATUS POLE_HEIGHT' ),
	'signals': ( 130, 'SIGNAL_TYPE2 STATUS' ),
	'roads': ( 151, 'ROAD_CENTRELINE_TYPE2 MATERIAL ROAD_NAME RD_CLASS NO_LANE SPEED ROW_WIDTH PAVING_DATE DATE_CONSTRUCTED DISASTER_RESPONSE_ROUTE MAJOR_ROAD_NETWORK TRUCK_ROUTE STATUS OWNER YR PQI PQI_YEAR' ),
	'buildings': ( 155, 'STATUS GROUND_ELEVATION BUILDING_HEIGHT' ),
	'lots': ( 148, 'OBJECTID' ),
	'boundary': ( 133, 'OBJECTID' ),
}
PAGE = 1000


def fetch( name, work ):

	path = os.path.join( work, f'surrey-{ name }.geojson' )
	if os.path.exists( path ): return name, 'kept'
	number, facts = LAYERS[ name ]
	about = json.loads( get( f'{ SERVER }{ number }?f=json' ) )
	key = next( f[ 'name' ] for f in about[ 'fields' ] if f[ 'type' ] == 'esriFieldTypeOID' )
	# (A name the server doesn't have would fail the whole query: only those it lists.)
	has = { f[ 'name' ] for f in about[ 'fields' ] }
	fields = ','.join( dict.fromkeys( [ key ] + [ f for f in facts.split() if f in has ] ) )
	ids = sorted( json.loads( get( f'{ SERVER }{ number }/query?where=1%3D1&returnIdsOnly=true&f=json' ) )[ 'objectIds' ] )

	def page( k ):

		some = ids[ k:k + PAGE ]
		got = json.loads( get( f'{ SERVER }{ number }/query?where={ key }%3E%3D{ some[ 0 ] }%20AND%20{ key }%3C%3D{ some[ -1 ] }&outFields={ fields }&outSR=4326&geometryPrecision=8&f=geojson' ) )
		if len( got.get( 'features', [] ) ) != len( some ): raise SystemExit( f'{ name }: { len( some ) } asked for, { len( got.get( "features", [] ) ) } sent: { str( got )[ :200 ] }' )
		return got[ 'features' ]

	with ThreadPoolExecutor( 3 ) as pool:
		features = [ f for some in pool.map( page, range( 0, len( ids ), PAGE ) ) for f in some ]
	if not any( f[ 'geometry' ] for f in features ): raise SystemExit( f'{ name }: none of its { len( features ) } has a shape' )
	missing = [ f for f in facts.split() if f not in has ]
	with open( path + '.part', 'w' ) as f: json.dump( { 'type': 'FeatureCollection', 'features': features }, f )
	os.replace( path + '.part', path )
	return name, len( features ), 'no such fact: ' + ' '.join( missing ) if missing else ''


# ---------- What tiles.py and roads.py read ----------

# The city's frame against the lidar's, m east and north: the walls of 500 of its building outlines matched
# to the lidar's. Its published manhole rims are the lidar's ground to 7 cm in the middle of 1,479.
SHIFT = ( -1.2, 0.6 )
BY = 4  # in src/vancouver/utility-shapes.js's CITIES
# Its codes that aren't the neighbours' ( the server's own lists say what each is ).
MATERIALS = {
	'CP': 'CONC', 'CO': 'CONC', 'CSU': 'CONC', 'PSCP': 'CONC', 'CAS': 'CI', 'WD': 'WOOD', 'CT': 'VC', 'SPV': 'PVC', 'PE QLINE': 'PE', 'XXX': '', 'DC': '',
	'DI-TRF': 'DI', 'DI-TRE': 'DI', 'DI-TR': 'DI', 'DI-K': 'DI', 'DI-TJ': 'DI', 'DI-TJR': 'DI', 'GS': '',
}
# Each kind of main by its name here. None: not a sewer or a drain ( air pipes, clean-up wells ).
SANITARY = {
	'Gravity': 'Sanitary', 'Stub': 'Sanitary', 'Siphon': 'Siphon', 'Force': 'Forced', 'Private Force': 'Forced', 'Surcharge Pressure': 'Forced', 'Low Pressure': 'Low pressure sewer', 'Vacuum': 'Vacuum sewer',
	'Odour Control': None, 'Remediation': None,
}
STORM = { 'Gravity': 'Storm', 'Stub': 'Storm', 'Culvert': 'Culvert', 'Perforated': 'Perforated drain', 'Foundation Drain': 'Foundation drain', 'Forcemain': 'Storm force main', 'Flood Box': 'Flood box', 'Sea Dam': 'Sea dam', 'Irrigation Line': 'Irrigation line' }
# Under pressure they follow the ground, not a straight fall from one end's level to the other's.
PRESSED = { 'Forced', 'Siphon', 'Low pressure sewer', 'Vacuum sewer', 'Storm force main', 'Irrigation line' }
MANHOLES = { 'Regular', 'Inside Drop', 'Outside Drop', 'Inside Outside Drop', 'Inside Ramp', 'Outside Ramp', 'Manhole Chamber', 'Terminal', 'Sump', 'Catch Basin Manhole', 'Box', 'Overflow', 'Riser' }
THERE = { 'In Service', 'Open' }
SHAPES = { 'Rectangular': 'box', 'Arch': 'arch', 'Elliptical': 'ellipse' }


def features( work, name ):

	for f in json.load( open( f'{ work }/surrey-{ name }.geojson' ) )[ 'features' ]:
		if f[ 'geometry' ]: yield f[ 'geometry' ], f[ 'properties' ]


def moved( c ):

	a = np.array( [ q[ :2 ] for q in c ], float )
	return np.column_stack( xy( a[ :, 0 ], a[ :, 1 ] ) ) + SHIFT


def lines( work, name ):

	for g, p in features( work, name ):
		parts = { 'LineString': [ g[ 'coordinates' ] ], 'MultiLineString': g[ 'coordinates' ] }.get( g[ 'type' ], [] )
		for c in parts:
			if len( c ) > 1: yield moved( c ), dict( p, whole = len( parts ) == 1 )


def spots( work, name ):

	for g, p in features( work, name ):
		if g[ 'type' ] == 'Point': yield moved( [ g[ 'coordinates' ] ] )[ 0 ], p


def polygons( work, name ):

	for g, p in features( work, name ):
		g = shapely.make_valid( shapely.transform( shape( g ), lambda c: np.column_stack( xy( c[ :, 0 ], c[ :, 1 ] ) ) + SHIFT ) )
		for q in getattr( g, 'geoms', [ g ] ):
			if q.geom_type == 'Polygon': yield q, p


def material( v ):

	v = str( v or '' ).strip().upper()
	return MATERIALS[ v ] if v in MATERIALS else common( v )


def laid( v ):

	return int( v ) if v and 1880 <= v <= 2030 else 0


def read( work ):

	"""As pipes.read: only what's in the ground, so nothing proposed. Its lines are drawn downstream: the
	level published for a main's upper end is its first manhole's."""

	def facts( p, size, type_ = '', up = None, down = None ):

		mm = number( p[ size ], 9 ) or 0
		# What few have: a shape that isn't round, with a second size ( which is the width isn't said ), and an owner who isn't the city.
		more = {}
		if p.get( 'MAIN_SHAPE' ) in SHAPES:
			more[ 'shape' ] = SHAPES[ p[ 'MAIN_SHAPE' ] ]
			also = round( number( p[ 'MAIN_SIZE_2' ], 9 ) or 0 )
			if mm and 0 < also <= 6000: more[ 'also' ] = also
		if p.get( 'OWNER' ) not in ( None, '', 'Surrey', 'Metro Vancouver' ): more[ 'owner' ] = p[ 'OWNER' ]
		return { 'type': type_, 'mat': material( p[ 'MATERIAL' ] ), 'mm': round( mm ) if mm <= 6000 else 0, 'year': laid( p.get( 'YR' ) ), 'up': up, 'down': down, 'by': BY, 'more': more }

	for a, p in lines( work, 'water' ):
		dead = p[ 'STATUS' ] == 'Abandoned'
		if dead or p[ 'STATUS' ] in THERE: yield 'line', 'dead-water' if dead else 'transmission' if p[ 'OWNER' ] == 'Metro Vancouver' else 'water', a, facts( p, 'MAIN_SIZE' )
	for name, kinds in ( ( 'sanitary', SANITARY ), ( 'storm', STORM ) ):
		for a, p in lines( work, name ):
			dead, type_ = p[ 'STATUS' ] == 'Abandoned', kinds.get( p[ 'MAIN_TYPE2' ], name.capitalize() )
			if not type_ or not ( dead or p[ 'STATUS' ] in THERE ): continue
			up, down = levels( p[ 'UP_ELEVATION' ], p[ 'DOWN_ELEVATION' ] ) if p[ 'whole' ] and type_ not in PRESSED else ( None, None )
			yield 'line', 'dead-sewer' if dead else 'trunk' if name == 'sanitary' and p[ 'OWNER' ] == 'Metro Vancouver' else 'sewer', a, facts( p, 'MAIN_SIZE', type_, up, down )
	for name, size, type_ in ( ( 'water-services', 'CONNECTION_SIZE', 'Water' ), ( 'hydrant-leads', 'CONNECTION_SIZE', 'Hydrant' ), ( 'storm-services', 'LATERAL_SIZE', 'Storm' ), ( 'storm-leads', 'LATERAL_SIZE', 'Basin' ) ):
		for a, p in lines( work, name ):
			if p[ 'STATUS' ] in THERE: yield 'line', 'service', a, facts( p, size, type_ )
			elif p[ 'STATUS' ] == 'Abandoned': yield 'line', 'dead-water' if type_ in ( 'Water', 'Hydrant' ) else 'dead-sewer', a, facts( p, size, 'Storm' )
	for name in ( 'sanitary', 'storm' ):
		for at, p in spots( work, f'{ name }-manholes' ):
			if p[ 'STATUS' ] not in THERE or p[ 'MANHOLE_TYPE2' ] not in MANHOLES: continue
			rim, out = number( p[ 'RIM_ELEVATION' ] ) or None, number( p[ 'OUTFLOW_ELEVATION' ] ) or None
			yield 'point', 'manhole', at, { 'type': name.capitalize(), 'el': rim, 'deep': number( p[ 'DEPTH' ], 0.3 ) or ( rim - out if rim and out else None ), 'by': BY }
	for at, p in spots( work, 'basins' ):
		if p[ 'STATUS' ] in THERE: yield 'point', 'basin', at, {}
	for at, p in spots( work, 'hydrants' ):
		if p[ 'STATUS' ] in THERE: yield 'point', 'hydrant', at, { 'colour': '', 'id': p[ 'HYDRANT_NO' ] }
	for at, p in spots( work, 'valves' ):
		if p[ 'STATUS' ] in THERE: yield 'point', 'valve', at, { 'big': ( number( p[ 'VALVE_SIZE' ] ) or 0 ) >= 300, 'shut': p[ 'OPERATING_STATUS' ] == 'Closed' }
	for at, p in spots( work, 'poles' ):
		if p[ 'STATUS' ] not in THERE: continue
		if p[ 'POLE_TYPE2' ].startswith( 'Hydro' ): yield 'point', 'pole', at, { 'height': number( p[ 'POLE_HEIGHT' ], 3 ) or 0 }
		elif p[ 'POLE_TYPE2' ] in ( 'Streetlight', 'Streetlight with Service Base', 'Private Property Light' ): yield 'point', 'lamp', at, {}
	for at, p in spots( work, 'signals' ):
		if p[ 'STATUS' ] in THERE and p[ 'SIGNAL_TYPE2' ] in ( 'Traffic', 'Pedestrian' ): yield 'point', 'signals', at, {}


def outlines( work ):

	"""Every building: [ outline ], [ its height (m) as published, or 0 ]."""

	both = [ ( g, number( p[ 'BUILDING_HEIGHT' ], 0 ) or 0 ) for g, p in polygons( work, 'buildings' ) if g.area > 6 ]
	return [ g for g, _ in both ], [ h for _, h in both ]


def lots( work ):

	return [ g for g, _ in polygons( work, 'lots' ) if g.area > 20 ]


def edge( work ):

	"""The city, and White Rock, which it goes round on three sides."""

	return shapely.union_all( [ g for g, _ in polygons( work, 'boundary' ) ] + [ shapely.Polygon( moved( [ ( -122.846, 49.0021 ), ( -122.779, 49.0021 ), ( -122.779, 49.0316 ), ( -122.846, 49.0316 ) ] ) ) ] )


# Each class as published to its key in src/vancouver/road-specs.js, and what's said of trucks.
CLASSES = { 'Arterial': 'arterial', 'Collector': 'collector', 'Local': 'local', 'Provincial Highway': 'highway' }
TRUCKS = { 'Truck Routes': 1, 'Truck Routes with Restrictions': 2, 'Dangerous Goods Routes': 3, 'No Heavy Truck Routes': 4 }


def streets( work ):

	"""( line, class, key, name, truck, lanes, year, more ) of each: more is what roads.py puts after its line,
	[ speed limit (km/h), road allowance (dm), pavement score (0 to 100) or null, its year, marks ], each 0 where not published. marks: 1 a
	primary disaster response route, 2 a secondary one, 4 on the Major Road Network, 8 gravel."""

	for a, p in lines( work, 'roads' ):
		what, kind = p[ 'ROAD_CENTRELINE_TYPE2' ], p[ 'RD_CLASS' ]
		if what == 'Railway' or p[ 'STATUS' ] not in THERE: continue
		lane, private = what in ( 'Access Lane', 'Street Lane' ), p[ 'OWNER' ] == 'Private'
		called = 'Private' if private else 'Lane' if lane else 'Highway interchange' if what == 'Highway Interchange' else kind or 'No class published'
		key = '' if private else 'lane' if lane else CLASSES.get( kind, '' )
		speed, allowance, built = number( p[ 'SPEED' ], 0 ) or 0, number( p[ 'ROW_WIDTH' ], 0 ) or 0, p[ 'DATE_CONSTRUCTED' ]
		marks = { 'Primary': 1, 'Secondary': 2 }.get( ( p[ 'DISASTER_RESPONSE_ROUTE' ] or '' ).split( ' ' )[ 0 ], 0 ) + ( 4 if ( p[ 'MAJOR_ROAD_NETWORK' ] or 'No' ) not in ( 'No', 'N', '<Null>' ) else 0 ) + ( 8 if p[ 'MATERIAL' ] == 'Gravel' else 0 )
		score = p[ 'PQI' ] if p[ 'PQI' ] is not None and p[ 'PQI_YEAR' ] else None
		year = built if built and built > 3000 else None
		yield a, called, key, p[ 'ROAD_NAME' ], TRUCKS.get( p[ 'TRUCK_ROUTE' ], 0 ), p[ 'NO_LANE' ], year, [ round( speed ), round( allowance * 10 ), score, p[ 'PQI_YEAR' ] if score is not None else 0, marks ]


if __name__ == '__main__':

	work = sys.argv[ 1 ]
	os.makedirs( work, exist_ok = True )
	with ThreadPoolExecutor( 3 ) as pool:
		for done in pool.map( lambda n: fetch( n, work ), LAYERS ): print( *done, flush = True )
