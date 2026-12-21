"""City Drive's missing houses: where OpenStreetMap has a residential street but no buildings along
it (whole suburbs are mapped that way), houses are made up along both sides, a lot apart, set back
from the street, in the same form as make-city.py's own buildings, so the city draws them as it does
the mapped ones (walls, roofs, yards).

A made-up house is left out where anything is already there: a mapped building, any road, a park,
water, a car park, a school's or hospital's grounds, shops' or works' land, a sports pitch; and where
the buildings round about are big ones (it's not a street of houses).

    pip install osmium shapely
    python scripts/make-infill.py vancouver.osm.pbf --city drive/public/cities/vancouver.json \
        --out drive/public/cities/vancouver.infill.json [--also drive/public/cities/vancouver.more.json]

Same frame as make-city.py (metres east and north of the city's origin), coordinates in decimetres.
Map data (c) OpenStreetMap contributors, ODbL (credited on the page).
"""
import argparse, json, math, zlib
import osmium
from shapely import wkb as wkblib
from shapely.geometry import LineString, Point, Polygon, box
from shapely.ops import transform
from shapely.strtree import STRtree

R = 6371008.8  # as make-city.py
SIDING = [ '#f1efe8', '#d9dcd6', '#9fb0b8', '#7d8f86', '#c9c09a', '#3f4f5f', '#b9a58a', '#e6dcc4', '#8a6f5a', '#5d6b74' ]
STUCCO = [ '#efe8da', '#e4dccb', '#d8d4cc', '#f3efe6', '#cfc3ad' ]
ROOFS = [ '#4a4d52', '#3d3f43', '#5a554f', '#6b5a4c', '#3f4a45', '#7a4a3a', '#55595e' ]
# The streets houses stand along.
STREETS = { 'residential', 'living_street', 'unclassified', 'tertiary' }
# Land a house doesn't stand on.
NOT_HOMES = { 'commercial', 'industrial', 'retail', 'railway', 'construction', 'cemetery', 'religious', 'education', 'military', 'port', 'harbour', 'allotments', 'farmland', 'quarry', 'landfill', 'brownfield', 'garages', 'institutional' }
GROUNDS = { 'parking', 'school', 'university', 'college', 'hospital', 'kindergarten', 'place_of_worship', 'fire_station', 'police', 'community_centre', 'bus_station', 'fuel', 'grave_yard', 'marketplace' }


def main():
	parser = argparse.ArgumentParser()
	parser.add_argument( 'pbf' )
	parser.add_argument( '--city', required = True )
	parser.add_argument( '--out', required = True )
	# More buildings known to stand there (scripts/make-more-buildings.py's file): none made up on them.
	parser.add_argument( '--also' )
	args = parser.parse_args()
	city = json.load( open( args.city ) )
	if args.also:
		city[ 'buildings' ] = city[ 'buildings' ] + json.load( open( args.also ) )
	lat0, lon0 = city[ 'origin' ]
	half_w, half_h = city[ 'size' ][ 0 ] / 2, city[ 'size' ][ 1 ] / 2
	cos0 = math.cos( math.radians( lat0 ) )
	frame = box( - half_w + 20, - half_h + 20, half_w - 20, half_h - 20 )
	project = lambda lon, lat, z = None: ( math.radians( lon - lon0 ) * R * cos0, math.radians( lat - lat0 ) * R )
	factory = osmium.geom.WKBFactory()
	streets, blocked = [], []

	class Handler( osmium.SimpleHandler ):
		def way( self, w ):
			if w.tags.get( 'highway' ) not in STREETS or w.tags.get( 'tunnel' ) or w.tags.get( 'bridge' ):
				return
			try:
				line = LineString( [ project( n.lon, n.lat ) for n in w.nodes ] )
			except Exception:
				return
			if line.length > 40 and line.intersects( frame ):
				streets.append( ( w.id, line ) )

		def area( self, a ):
			t = a.tags
			if not ( t.get( 'landuse' ) in NOT_HOMES or t.get( 'tourism' ) in ( 'caravan_site', 'camp_site' ) or t.get( 'amenity' ) in GROUNDS or 'leisure' in t or 'natural' in t or 'aeroway' in t or t.get( 'power' ) or t.get( 'man_made' ) in ( 'pier', 'bridge' ) or t.get( 'waterway' ) ):
				return
			if t.get( 'leisure' ) in ( 'garden', ) and t.get( 'garden:type' ) == 'residential':
				return
			try:
				shape = transform( project, wkblib.loads( factory.create_multipolygon( a ), hex = True ) )
			except Exception:
				return
			if shape.intersects( frame ):
				blocked.append( shape if shape.is_valid else shape.buffer( 0 ) )

	Handler().apply_file( args.pbf, locations = True )

	# What's there already: the city's buildings and roads.
	buildings = []
	for ring, base, top, *_ in city[ 'buildings' ]:
		if len( ring ) >= 6:
			poly = Polygon( [ ( ring[ i ] / 10, ring[ i + 1 ] / 10 ) for i in range( 0, len( ring ), 2 ) ] )
			buildings.append( ( poly if poly.is_valid else poly.buffer( 0 ), top / 10 ) )
	built = STRtree( [ b[ 0 ] for b in buildings ] )
	roads = [ LineString( [ ( line[ i ] / 10, line[ i + 1 ] / 10 ) for i in range( 0, len( line ), 2 ) ] ).buffer( ( width if kind != 'path' else 2 ) / 2 + 2.5 ) for line, width, kind, *_ in city[ 'roads' ] if len( line ) >= 4 ]
	solid = STRtree( roads + blocked )
	solids = roads + blocked


	placed, shapes, out = [], [], []
	placed_tree = None
	for way, line in sorted( streets, key = lambda s: s[ 0 ] ):
		seed = zlib.crc32( str( way ).encode() )
		length = line.length
		for side in ( 1, - 1 ):
			at = 13 + ( seed >> 3 ) % 5
			number = 0
			while at < length - 13:
				h = zlib.crc32( f'{way}:{side}:{number}'.encode() )
				number += 1
				lot = 11.5 + ( h % 40 ) / 10
				wide, deep = 7.2 + ( h >> 4 ) % 28 / 10, 9 + ( h >> 9 ) % 40 / 10
				here = at + lot / 2
				at += lot
				if here > length - 13:
					break
				p, q = line.interpolate( here - 1 ), line.interpolate( here + 1 )
				tx, ty = q.x - p.x, q.y - p.y
				norm = math.hypot( tx, ty )
				if norm < 0.5:
					continue
				tx, ty = tx / norm, ty / norm
				nx, ny = - ty * side, tx * side
				back = 4 + 3.6 + 4.5 + ( h >> 14 ) % 25 / 10 + deep / 2
				mid = line.interpolate( here )
				# Where it fits: as first laid out, or nearer the street, further back or smaller (a
				# driveway, a lane or a neighbour in the way of one leaves room for another).
				house = None
				for shift, size in ( ( 0, 1 ), ( - 2.5, 1 ), ( 3.5, 1 ), ( 0, 0.8 ), ( - 2.5, 0.8 ), ( 7, 0.8 ) ):
					w2, d2 = wide * size / 2, deep * size / 2
					cx, cy = mid.x + nx * ( back + shift ), mid.y + ny * ( back + shift )
					corners = [ ( cx + tx * a * w2 + nx * b * d2, cy + ty * a * w2 + ny * b * d2 ) for a, b in ( ( - 1, - 1 ), ( 1, - 1 ), ( 1, 1 ), ( - 1, 1 ) ) ]
					fits = Polygon( corners )
					room = fits.buffer( 2.2 )
					if not frame.contains( fits ) or len( built.query( room, predicate = 'intersects' ) ) or len( solid.query( fits.buffer( 0.5 ), predicate = 'intersects' ) ):
						continue
					if any( room.intersects( other ) for other in shapes[ - 40 : ] ) or ( placed_tree is not None and len( placed_tree.query( room, predicate = 'intersects' ) ) ):
						continue
					house = fits
					break
				if house is None:
					continue
				# Not a street of houses if the buildings round about are big.
				near = built.query( Point( cx, cy ).buffer( 60 ), predicate = 'intersects' )
				if any( buildings[ i ][ 1 ] > 15 or buildings[ i ][ 0 ].area > 900 for i in near ):
					continue
				shapes.append( house )
				stucco = h % 10 < 3
				storeys = 1 if ( h >> 5 ) % 10 < 3 else 2
				top = ( 38 if storeys == 1 else 64 ) + ( h >> 7 ) % 14
				roof = [ 'hipped' if ( h >> 11 ) % 20 < 9 else 'gabled', round( min( 45, wide * 3.4 ) ), ROOFS[ ( h >> 13 ) % len( ROOFS ) ] ]
				tint = ( STUCCO if stucco else SIDING )[ ( h >> 17 ) % ( 5 if stucco else 10 ) ]
				out.append( [ [ round( v * 10 ) for xy in corners for v in xy ], 0, top, tint, 'house_stucco' if stucco else 'house_siding', roof ] )
		# (A tree of the houses so far, rebuilt now and then: streets meet at corners.)
		if len( shapes ) - len( placed ) > 400:
			placed = list( shapes )
			placed_tree = STRtree( placed )

	# Corners where two streets' houses meet, missed between rebuilds of the tree.
	tree = STRtree( shapes )
	keep = []
	dropped = set()
	for i, house in enumerate( shapes ):
		if i in dropped:
			continue
		for j in tree.query( house.buffer( 2.2 ), predicate = 'intersects' ):
			if j > i:
				dropped.add( int( j ) )
		keep.append( out[ i ] )
	styles = city[ 'styles' ]
	for record in keep:
		record[ 4 ] = styles.index( record[ 4 ] )
	json.dump( keep, open( args.out, 'w' ), separators = ( ',', ':' ) )
	print( len( streets ), 'streets', len( blocked ), 'blocked areas', len( keep ), 'houses' )


if __name__ == '__main__':
	main()
