"""Every street's class as its own city publishes it, into one file for each of World Drive Build's own cities.

python3 roads.py <work> <out> (MAP_CITY=surrey for Surrey's): reads the downloads in <work> (fetch.sh, neighbours.py) and writes
<out>/roads.gz (tiles.py's kind of file, docs/vancouver.md): { cities, classes, names, roads }, where
  classes   [ city, the class as the city names it, its key in src/vancouver/road-specs.js or '' ]
  roads     [ name, class, truck, pci, lanes, width, year, line ]: name and class by number; truck 1 for
            a truck route, 2 for one only some trucks may take; pci 1 (very poor) to 5 (very good), Vancouver's 2023
            survey; lanes; width the paved width (dm); year it was built; each 0 where not published.
            line in dm from the frame's fixed point, first point then differences. truck 3 is a dangerous
            goods route too, 4 one no heavy truck may take. Surrey's have more after the line (surrey.py's streets).
"""

import argparse
import json

import numpy as np
import shapely
from frame import BOUNDS, CITY, xy
from pipes import SHIFT, number, year
from tiles import CITY_SHIFT, pack

CITIES = [ 'City of Vancouver', 'City of Burnaby', 'City of New Westminster', 'District of North Vancouver', 'City of North Vancouver', 'District of West Vancouver', 'City of Surrey' ]
# Each class as published to the key its pavement is listed under; '' where no standard is.
VANCOUVER = { 'Arterial': 'arterial', 'Secondary Arterial': 'secondary', 'Collector': 'collector', 'Residential': 'local', 'Lane': 'lane' }
BURNABY = {
	'Freeway': 'highway', 'Arterial Primary': 'major-arterial', 'Arterial Secondary': 'minor-arterial', 'Major Collector Primary': 'major-collector', 'Major Collector Secondary': 'major-collector',
	'Major Collector Greenway': 'major-collector', 'Local Collector': 'minor-collector', 'Residential': 'local', 'Lane': 'lane',
}
WESTMINSTER = { 'PROVINCIAL HIGHWAY': 'highway', 'ARTERIAL': 'arterial', 'COLLECTOR': 'collector', 'LOCAL': 'local' }
SHORE = { 'HIGHWAY': 'highway', 'MAJOR': 'arterial', 'MINOR': 'arterial', 'COLLECTOR': 'collector', 'LOCAL': 'local', 'RURAL': 'local', 'LANE': 'lane' }
PCI = { 'Very Poor': 1, 'Poor': 2, 'Fair': 3, 'Good': 4, 'Very Good': 5 }
SMALL = { 'Of', 'The', 'And' }


def named( v ):

	"""'W 43RD AV' as 'W 43rd Av'."""

	v = ' '.join( str( v or '' ).split() )
	if v.lower() in ( '', 'none', 'null' ): return ''
	words = [ w.capitalize() if not w[ :1 ].isdigit() else w.lower() for w in v.split( ' ' ) ]
	return ' '.join( w.lower() if w in SMALL and k else w for k, w in enumerate( words ) )


def lines( path, shift ):

	for f in json.load( open( path ) )[ 'features' ]:
		g = f[ 'geometry' ]
		if not g: continue
		for c in { 'LineString': [ g[ 'coordinates' ] ], 'MultiLineString': g[ 'coordinates' ] }.get( g[ 'type' ], [] ):
			a = np.array( [ q[ :2 ] for q in c ] )
			if len( a ) > 1: yield np.column_stack( xy( a[ :, 0 ], a[ :, 1 ] ) ) + shift, f[ 'properties' ]


def beside( work, names, value ):

	"""near( line ): value( facts ) of the line in these files running along this one, or 0."""

	found = [ ( shapely.LineString( a ), value( p ) ) for name in names for a, p in lines( f'{ work }/{ name }.geojson', CITY_SHIFT ) ]
	tree = shapely.STRtree( [ g for g, _ in found ] )

	def near( line ):

		middle = line.interpolate( 0.5, normalized = True )
		a, b = line.interpolate( 0.4, normalized = True ), line.interpolate( 0.6, normalized = True )
		best, most = 0, 9
		for k in tree.query( middle.buffer( most ) ):
			other, v = found[ k ]
			# Along it, not across it: both sides of the middle about as near.
			d = max( other.distance( p ) for p in ( a, b, middle ) )
			if v and d < most: best, most = v, d
		return best

	return near


def main( work, out ):

	roads, classes, names = [], [], { '': 0 }
	( x0, y0 ), ( x1, y1 ) = xy( BOUNDS[ 1 ], BOUNDS[ 0 ] ), xy( BOUNDS[ 3 ], BOUNDS[ 2 ] )

	def add( a, city, kind, key, name, truck = 0, pci = 0, lanes = 0, width = 0, built = 0, more = [] ):

		if a[ :, 0 ].max() < x0 or a[ :, 0 ].min() > x1 or a[ :, 1 ].max() < y0 or a[ :, 1 ].min() > y1: return
		c = [ city, kind, key ]
		if c not in classes: classes.append( c )
		q = np.rint( np.array( shapely.LineString( a ).simplify( 0.15 ).coords ) * 10 ).astype( int )
		q = q[ np.r_[ True, np.any( np.diff( q, axis = 0 ) != 0, axis = 1 ) ] ]
		if len( q ) < 2: return
		flat = np.vstack( [ q[ :1 ], np.diff( q, axis = 0 ) ] ).ravel().tolist()
		roads.append( [ names.setdefault( named( name ), len( names ) ), classes.index( c ), truck, pci, int( lanes or 0 ), int( round( ( width or 0 ) * 10 ) ), built, flat, *more ] )

	if CITY == 'surrey':
		import surrey
		for a, kind, key, name, truck, lanes, built, more in surrey.streets( work ): add( a, 6, kind, key, name, truck, 0, lanes, 0, year( built ), more )
	else: vancouver( work, add )

	size = pack( f'{ out }/roads.gz', { 'cities': CITIES, 'classes': classes, 'names': list( names ), 'roads': roads } )
	print( len( roads ), 'streets', len( names ), 'names', size )
	for k, c in enumerate( classes ): print( CITIES[ c[ 0 ] ], '|', c[ 1 ], '|', c[ 2 ], '|', sum( r[ 1 ] == k for r in roads ) )
	print( 'truck', sum( r[ 2 ] > 0 for r in roads ), 'pci', sum( r[ 3 ] > 0 for r in roads ), 'width', sum( r[ 5 ] > 0 for r in roads ), 'year', sum( r[ 6 ] > 0 for r in roads ) )


def vancouver( work, add ):

	"""Vancouver's streets, and its neighbours'."""

	truck = beside( work, [ 'truck-routes' ], lambda p: 1 if p[ 'type' ] == 'Truck Route' else 2 )
	pci = beside( work, [ 'pavement-condition-rating-2023', 'pavement-condition-rating-major-road-network-2023' ], lambda p: PCI.get( p[ 'pci_rating' ], 0 ) )
	for a, p in lines( f'{ work }/public-streets.geojson', CITY_SHIFT ):
		if p[ 'streetuse' ] == 'Closed': continue
		g = shapely.LineString( a )
		add( a, 0, p[ 'streetuse' ], VANCOUVER.get( p[ 'streetuse' ], '' ), p[ 'hblock' ], truck( g ), pci( g ) )
	for a, p in lines( f'{ work }/lanes.geojson', CITY_SHIFT ): add( a, 0, 'Lane', 'lane', f"Lane by {p[ 'from_hundred_block' ]} {p[ 'std_street' ]}" )
	for a, p in lines( f'{ work }/non-city-streets.geojson', CITY_SHIFT ):
		highway = 'TRANS CANADA' in str( p[ 'streetname' ] )
		add( a, 0, 'Highway (not the city\'s)' if highway else 'Private' if p[ 'type' ] == 'Private' else 'Not the city\'s', 'highway' if highway else '', p[ 'streetname' ] )

	for a, p in lines( f'{ work }/burnaby-streets.geojson', SHIFT[ 'burnaby' ] ):
		kind = p[ 'STREETCLASS_desc' ]
		add( a, 1, kind, BURNABY.get( kind, '' ), p[ 'STREETNAMEC' ], 1 if p[ 'TRUCKROUTE' ] == 'Y' else 0, 0, p[ 'NOLANES' ], number( p[ 'SURFWID' ] ), year( p[ 'INSTDATE' ] ) )
	for a, p in lines( f'{ work }/burnaby-lanes.geojson', SHIFT[ 'burnaby' ] ): add( a, 1, 'Lane', 'lane', 'Lane', 0, 0, 0, number( p[ 'SURFWID' ] ), year( p[ 'INSTDATE' ] ) )

	# New Westminster's classes are areas over its streets: the one a street's middle is in.
	areas = [ ( shapely.geometry.shape( f[ 'geometry' ] ), f[ 'properties' ][ 'RD_CLASS' ] ) for f in json.load( open( f'{ work }/westminster-road-class.geojson' ) )[ 'features' ] ]
	moved = shapely.transform( [ g for g, _ in areas ], lambda c: np.column_stack( xy( c[ :, 0 ], c[ :, 1 ] ) ) + SHIFT[ 'westminster' ] )
	tree, none = shapely.STRtree( moved ), 0
	for a, p in lines( f'{ work }/westminster-streets.geojson', SHIFT[ 'westminster' ] ):
		hits = tree.query( shapely.LineString( a ).interpolate( 0.5, normalized = True ), predicate = 'intersects' )
		kind = areas[ hits[ 0 ] ][ 1 ] if len( hits ) else ''
		lane = str( p[ 'STREET_NAM' ] ).strip().lower() in ( 'lane', '', 'none' ) and kind in ( '', 'ACCESS', 'LOCAL' ) and p[ 'ASSETOWNER' ] == 'City'
		none += not kind and not lane
		add( a, 2, 'Lane' if lane else kind.capitalize() or 'No class published', 'lane' if lane else WESTMINSTER.get( kind, '' ), p[ 'STREET_NAM' ] )
	print( 'New Westminster, outside any class', none )

	city = { 'DNV': 3, 'CNV': 4, 'DWV': 5 }
	for a, p in lines( f'{ work }/district-streets.geojson', SHIFT[ 'district' ] ):
		if p[ 'COMMUNITY' ] not in city: continue
		kind = p[ 'TYPE_RESOL' ]
		add( a, city[ p[ 'COMMUNITY' ] ], { 'MAJOR': 'Major arterial', 'MINOR': 'Minor arterial' }.get( kind, str( kind or 'No class published' ).capitalize() ), SHORE.get( kind, '' ), p[ 'DISPLAYNAM' ], 0, 0, number( p[ 'NUMLANES' ] ) )


if __name__ == '__main__':

	args = argparse.ArgumentParser()
	args.add_argument( 'work' )
	args.add_argument( 'out' )
	args = args.parse_args()
	main( args.work, args.out )
