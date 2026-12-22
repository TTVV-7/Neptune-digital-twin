"""City Drive's buildings that are mapped as parts, but only some of the way: make-city.py draws such
a building as its parts, so a tower whose lift room is mapped was just its lift room, and two towers
stood without the floors they share. This adds what is left of each outline to the city's .more.json
(place.js does the same for a city built in the browser: leftOver). Safe to run again: whatever is
drawn already is left alone. Run it after make-more-buildings.py, which writes that file afresh.

    python scripts/patch-parts.py Vancouver.osm.pbf --city drive/public/cities/vancouver.json
"""
import argparse, importlib.util, json, math, os, zlib
from shapely.geometry import LineString, Polygon, box
from shapely.ops import unary_union
from shapely.strtree import STRtree

here = os.path.dirname( os.path.abspath( __file__ ) )
spec = importlib.util.spec_from_file_location( 'make_city', os.path.join( here, 'make-city.py' ) )
mc = importlib.util.module_from_spec( spec )
spec.loader.exec_module( mc )
R = 6371008.8


def shape_of( ring ):

	shape = Polygon( [ ( ring[ i ] / 10, ring[ i + 1 ] / 10 ) for i in range( 0, len( ring ), 2 ) ] )
	return shape if shape.is_valid else shape.buffer( 0 )


def main():

	parser = argparse.ArgumentParser()
	parser.add_argument( 'pbf' )
	parser.add_argument( '--city', required = True )
	args = parser.parse_args()
	city = json.load( open( args.city ) )
	beside = lambda name: args.city[ :-5 ] + f'.{ name }.json'
	more = json.load( open( beside( 'more' ) ) )
	infill = json.load( open( beside( 'infill' ) ) ) if os.path.exists( beside( 'infill' ) ) else []
	infill = infill if isinstance( infill, list ) else infill.get( 'buildings', [] )
	lat0, lon0 = city[ 'origin' ]
	w, h = city[ 'size' ]
	cos0 = math.cos( math.radians( lat0 ) )
	project = lambda lat, lon: ( math.radians( lon - lon0 ) * R * cos0, math.radians( lat - lat0 ) * R )
	unproject = lambda x, y: ( lat0 + math.degrees( y / R ), lon0 + math.degrees( x / ( R * cos0 ) ) )
	south, west = unproject( - w / 2, - h / 2 )
	north, east = unproject( w / 2, h / 2 )
	reader = mc.Reader( ( south, west, north, east ), project )
	reader.apply_file( args.pbf, locations = True )

	drawn = [ shape_of( b[ 0 ] ) for b in city[ 'buildings' ] + more + infill if len( b[ 0 ] ) >= 6 ]
	drawn += [ shape_of( m[ 'ring' ] ).buffer( 1 ) for m in city.get( 'landmarks' ) or [] if m.get( 'ring' ) ]
	built = STRtree( drawn )
	roads = [ LineString( [ ( line[ i ] / 10, line[ i + 1 ] / 10 ) for i in range( 0, len( line ), 2 ) ] ).buffer( width / 2 + 0.6 )
		for line, width, kind, *_ in city[ 'roads' ] if len( line ) >= 4 and kind != 'path' ]
	streets = STRtree( roads )
	parts = [ b for b in reader.buildings if b[ 2 ] ]
	pieces = STRtree( [ p[ 0 ].representative_point() for p in parts ] )
	frame = box( - w / 2 + 10, - h / 2 + 10, w / 2 - 10, h / 2 - 10 )

	added, area = 0, 0
	for polygon, tags, is_part, osm_id in reader.buildings:

		if is_part or not frame.contains( polygon ) or tags.get( 'building' ) in ( 'roof', 'carport', 'no', 'demolished', 'construction' ):
			continue
		if ( mc.number( tags.get( 'layer' ) ) or 0 ) < 0 or tags.get( 'location' ) == 'underground':
			continue
		rest = polygon.difference( unary_union( [ drawn[ i ] for i in built.query( polygon, predicate = 'intersects' ) ] ) )
		if rest.area < 25 or rest.area < 0.1 * polygon.area:
			continue
		rest = rest.difference( unary_union( [ roads[ i ] for i in streets.query( rest, predicate = 'intersects' ) ] ) )
		# Slivers go: nothing under 3 m wide.
		rest = rest.buffer( - 1.5, join_style = 2 ).buffer( 1.4, join_style = 2 )
		if rest.area < 25:
			continue
		heights = mc.height_of( tags )
		if not heights or heights[ 0 ] > 3:
			continue
		top = heights[ 1 ]
		said = mc.number( tags.get( 'height' ) ) is not None or mc.number( tags.get( 'building:levels' ) ) is not None
		mine = [ mc.height_of( parts[ i ][ 1 ] ) for i in pieces.query( polygon, predicate = 'contains' ) ]
		mine = [ t for t in mine if t ]
		if mine:
			highest = max( t[ 1 ] for t in mine )
			low = [ t[ 1 ] for t in mine if t[ 0 ] < 4 ]
			# The outline's height is often the highest part's: what's round the parts is lower floors.
			if ( not said and low ) or ( said and rest.area < 0.7 * polygon.area and top > 20 and top >= highest * 0.8 ):
				top = min( [ 14 ] + low )
		at = rest.representative_point()
		style = mc.style_of( tags, top, rest.area, unproject( at.x, at.y ), osm_id )
		tints = mc.TINTS.get( style )
		seed = zlib.crc32( str( osm_id ).encode() )
		fill = mc.colour( tags.get( 'building:colour' ) ) or ( tints[ seed % len( tints ) ] if tints else mc.pick( osm_id, mc.TALL if top > 40 else mc.LOW ) )
		for ring, *_ in mc.polygon_out( rest, 0.2 ):
			more.append( [ ring, 0, round( top * 10 ), fill, mc.STYLE[ style ], 0 ] )
		added += 1
		area += rest.area

	json.dump( more, open( beside( 'more' ), 'w' ), separators = ( ',', ':' ) )
	print( added, 'buildings completed,', round( area ), 'm2;', len( more ), 'in', beside( 'more' ) )


if __name__ == '__main__':
	main()
