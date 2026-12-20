"""City Drive's buildings that OpenStreetMap hasn't got: Overture Maps' open building footprints
(OpenStreetMap's own, joined with Microsoft's ML Building Footprints and cities' open data) for the
city's frame, less every one the city draws already, in the same form as make-city.py's buildings.

Run it before make-infill.py and hand that the result (--also), so no house is made up where a real
one is now known.

    pip install pyarrow shapely osmium
    python scripts/make-more-buildings.py --city drive/public/cities/vancouver.json \
        --out drive/public/cities/vancouver.more.json [--cache overture.parquet] [--release 2026-12-16.0]

Overture Maps Foundation, overturemaps.org: buildings (c) OpenStreetMap contributors, Microsoft,
City of Vancouver; ODbL (credited on the page).
"""
import argparse, importlib.util, json, math, os, zlib
from shapely import wkb
from shapely.geometry import LineString, MultiPolygon, Polygon
from shapely.ops import transform
from shapely.strtree import STRtree

here = os.path.dirname( os.path.abspath( __file__ ) )
spec = importlib.util.spec_from_file_location( 'make_city', os.path.join( here, 'make-city.py' ) )
mc = importlib.util.module_from_spec( spec )
spec.loader.exec_module( mc )

R = 6371008.8


def fetch( box, release, cache ):

	import pyarrow.parquet as pq
	if cache and os.path.exists( cache ):
		return pq.read_table( cache ).to_pylist()
	import pyarrow.compute as pc, pyarrow.dataset as ds, pyarrow.fs as pafs
	fs = pafs.S3FileSystem( anonymous = True, region = 'us-west-2' )
	data = ds.dataset( f'overturemaps-us-west-2/release/{release}/theme=buildings/type=building/', filesystem = fs, format = 'parquet' )
	s, w, n, e = box
	inside = ( pc.field( 'bbox', 'xmin' ) < e ) & ( pc.field( 'bbox', 'xmax' ) > w ) & ( pc.field( 'bbox', 'ymin' ) < n ) & ( pc.field( 'bbox', 'ymax' ) > s )
	table = data.to_table( columns = [ 'id', 'geometry', 'height', 'num_floors', 'roof_shape', 'roof_color', 'facade_color', 'subtype', 'class', 'sources', 'bbox' ], filter = inside )
	if cache:
		pq.write_table( table, cache )
	return table.to_pylist()


def main():

	parser = argparse.ArgumentParser()
	parser.add_argument( '--city', required = True )
	parser.add_argument( '--out', required = True )
	parser.add_argument( '--cache' )
	parser.add_argument( '--release', default = '2026-12-16.0' )
	args = parser.parse_args()
	city = json.load( open( args.city ) )
	lat0, lon0 = city[ 'origin' ]
	half_w, half_h = city[ 'size' ][ 0 ] / 2, city[ 'size' ][ 1 ] / 2
	cos0 = math.cos( math.radians( lat0 ) )
	project = lambda lon, lat, z = None: ( math.radians( lon - lon0 ) * R * cos0, math.radians( lat - lat0 ) * R )
	unproject = lambda x, y: ( lat0 + math.degrees( y / R ), lon0 + math.degrees( x / ( R * cos0 ) ) )
	s, w = unproject( - half_w, - half_h )
	n, e = unproject( half_w, half_h )
	rows = fetch( ( s, w, n, e ), args.release, args.cache )

	drawn = []
	for ring, *_ in city[ 'buildings' ]:
		if len( ring ) >= 6:
			poly = Polygon( [ ( ring[ i ] / 10, ring[ i + 1 ] / 10 ) for i in range( 0, len( ring ), 2 ) ] )
			drawn.append( poly if poly.is_valid else poly.buffer( 0 ) )
	for mark in ( city.get( 'landmarks' ) or [] ):
		ring = mark.get( 'ring' ) if isinstance( mark, dict ) else None
		if ring and len( ring ) >= 6:
			drawn.append( Polygon( [ ( ring[ i ] / 10, ring[ i + 1 ] / 10 ) for i in range( 0, len( ring ), 2 ) ] ).buffer( 0 ) )
	built = STRtree( drawn )
	roads = [ LineString( [ ( line[ i ] / 10, line[ i + 1 ] / 10 ) for i in range( 0, len( line ), 2 ) ] ).buffer( ( width if kind != 'path' else 1.6 ) / 2 + 0.6 )
		for line, width, kind, *_ in city[ 'roads' ] if len( line ) >= 4 ]
	streets = STRtree( roads )

	out, shapes, sources = [], [], {}
	kinds = { 'house': 0, 'shed': 0, 'other': 0 }
	for row in sorted( rows, key = lambda r: r[ 'id' ] ):
		try:
			shape = transform( project, wkb.loads( row[ 'geometry' ] ) )
		except Exception:
			continue
		if not shape.is_valid:
			shape = shape.buffer( 0 )
		if isinstance( shape, MultiPolygon ):
			shape = max( shape.geoms, key = lambda g: g.area )
		if not isinstance( shape, Polygon ) or shape.area < 14:
			continue
		centre = shape.representative_point()
		if abs( centre.x ) > half_w - 20 or abs( centre.y ) > half_h - 20:
			continue
		# Drawn already, in whole or part.
		over = sum( shape.intersection( drawn[ i ] ).area for i in built.query( shape, predicate = 'intersects' ) )
		if over > 0.1 * shape.area or over > 4:
			continue
		# A footprint a street runs through is the map's mistake, one side or the other.
		if any( shape.intersection( roads[ i ] ).area > 0.12 * shape.area for i in streets.query( shape, predicate = 'intersects' ) ):
			continue
		if any( shape.intersection( other ).area > 1 for other in shapes[ - 30 : ] ):
			continue
		# (What only OpenStreetMap has and the city doesn't draw was left out on purpose: roofs over
		# nothing, canopies.)
		if { s[ 'dataset' ] for s in row[ 'sources' ] } == { 'OpenStreetMap' }:
			continue
		seed = row[ 'id' ]
		h = zlib.crc32( seed.encode() )
		area = shape.area
		top = row.get( 'height' )
		floors = row.get( 'num_floors' )
		if top is None and floors:
			top = floors * mc.FLOOR + 1
		near = [ drawn[ i ] for i in built.query( centre.buffer( 45 ), predicate = 'intersects' ) ]
		among_big = sum( 1 for b in near if b.area > 700 ) >= 2
		if area < 30:
			kind = 'shed'
			top = top or 2.6 + h % 8 / 10
		elif area < 300 and ( top is None or top <= 11 ) and not among_big:
			kind = 'house'
			top = top or ( 3.9 if ( h >> 5 ) % 10 < 3 else 6.5 ) + ( h >> 7 ) % 14 / 10
		else:
			kind = row.get( 'class' ) if row.get( 'class' ) in ( 'apartments', 'retail', 'commercial', 'industrial', 'warehouse', 'office', 'school', 'church' ) else 'yes'
			top = top or ( 5 + h % 4 if area < 1500 else 7 + h % 5 )
		top = max( 2.4, min( float( top ), 120 ) )
		tags = { 'building': kind }
		if row.get( 'roof_shape' ):
			tags[ 'roof:shape' ] = row[ 'roof_shape' ]
		if row.get( 'roof_color' ):
			tags[ 'roof:colour' ] = row[ 'roof_color' ]
		if row.get( 'facade_color' ):
			tags[ 'building:colour' ] = row[ 'facade_color' ]
		style = mc.style_of( tags, top, area, unproject( centre.x, centre.y ), seed )
		tints = mc.TINTS.get( style )
		fill = mc.colour( tags.get( 'building:colour' ) ) or ( tints[ h % len( tints ) ] if tints else mc.pick( seed, mc.TALL if top > 40 else mc.LOW ) )
		# A house's outline as the ML drew it is often a little ragged: squared up when it nearly is.
		rect = shape.minimum_rotated_rectangle
		if kind in ( 'house', 'shed' ) and shape.area > 0.86 * rect.area:
			shape = rect
		roof = mc.roof_of( tags, style, top, shape, seed )
		for ring in mc.polygon_out( shape, 0.25 ):
			out.append( [ ring[ 0 ], 0, round( top * 10 ), fill, mc.STYLE[ style ], roof ] )
		shapes.append( shape )
		kinds[ kind if kind in kinds else 'other' ] += 1
		for name in sorted( { s[ 'dataset' ] for s in row[ 'sources' ] } ):
			sources[ name ] = sources.get( name, 0 ) + 1
	json.dump( out, open( args.out, 'w' ), separators = ( ',', ':' ) )
	print( len( rows ), 'Overture buildings in the box,', len( drawn ), 'drawn already,', len( out ), 'added', kinds, sources )


if __name__ == '__main__':
	main()
