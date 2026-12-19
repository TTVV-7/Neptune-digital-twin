"""City Drive's parking and piers, from an OpenStreetMap extract, for src/drive-app/city/extras.js:

- lots: surface car parks (amenity=parking areas that aren't buildings or underground), as rings;
- parkades: a point in each multi-storey car park (building=parking, or parking=multi-storey), so
  the building standing there is drawn as one (open decks, cars on the roof);
- rooftops: a point in each rooftop car park (parking=rooftop), for the building under it;
- piers: man_made=pier, as rings (areas) and as lines with a width (m).

    pip install osmium shapely
    python scripts/make-extras.py vancouver.osm.pbf --city drive/public/cities/vancouver.json \
        --out drive/public/cities/vancouver.extras.json

Same frame as make-city.py (metres east and north of the city's origin), coordinates in decimetres.
Map data (c) OpenStreetMap contributors, ODbL (credited on the page).
"""
import argparse, json, math
import osmium
from shapely import wkb as wkblib
from shapely.geometry import LineString, Polygon, box
from shapely.ops import transform

R = 6371008.8  # as make-city.py


def main():
	parser = argparse.ArgumentParser()
	parser.add_argument( 'pbf' )
	parser.add_argument( '--city', required = True )
	parser.add_argument( '--out', required = True )
	args = parser.parse_args()
	city = json.load( open( args.city ) )
	lat0, lon0 = city[ 'origin' ]
	half_w, half_h = city[ 'size' ][ 0 ] / 2, city[ 'size' ][ 1 ] / 2
	cos0 = math.cos( math.radians( lat0 ) )
	frame = box( - half_w, - half_h, half_w, half_h )
	project = lambda lon, lat, z = None: ( math.radians( lon - lon0 ) * R * cos0, math.radians( lat - lat0 ) * R )
	factory = osmium.geom.WKBFactory()
	out = { 'lots': [], 'parkades': [], 'rooftops': [], 'piers': [], 'pier_lines': [] }
	ring = lambda poly: [ round( v * 10 ) for xy in list( poly.exterior.coords )[ : -1 ] for v in xy ]

	def polygons( area ):
		try:
			shape = transform( project, wkblib.loads( factory.create_multipolygon( area ), hex = True ) )
		except Exception:
			return []
		shape = shape.intersection( frame )
		parts = getattr( shape, 'geoms', [ shape ] )
		return [ p.simplify( 0.3 ) for p in parts if isinstance( p, Polygon ) and p.area > 4 ]

	class Handler( osmium.SimpleHandler ):
		def area( self, a ):
			t = a.tags
			parking = t.get( 'amenity' ) == 'parking'
			pier = t.get( 'man_made' ) == 'pier'
			building = t.get( 'building' ) not in ( None, 'no' )
			if not ( parking or pier or t.get( 'building' ) == 'parking' ): return
			for poly in polygons( a ):
				p = poly.representative_point()
				at = [ round( p.x * 10 ), round( p.y * 10 ) ]
				kind = t.get( 'parking', '' )
				if t.get( 'building' ) == 'parking' or 'multi-storey' in kind: out[ 'parkades' ].append( at )
				elif parking and kind == 'rooftop': out[ 'rooftops' ].append( at )
				elif parking and not building and kind in ( '', 'surface' ) and poly.area > 150 and t.get( 'layer', '0' ) in ( '0', ) and t.get( 'location' ) not in ( 'roof', 'rooftop', 'underground' ): out[ 'lots' ].append( ring( poly ) )
				elif pier: out[ 'piers' ].append( ring( poly ) )

		def way( self, w ):
			t = w.tags
			if t.get( 'man_made' ) != 'pier' or w.is_closed(): return
			try:
				line = LineString( [ project( n.lon, n.lat ) for n in w.nodes ] ).intersection( frame )
			except Exception:
				return
			if line.is_empty or line.length < 3 or not isinstance( line, LineString ): return
			try: width = float( t.get( 'width', '' ).split()[ 0 ] )
			except ( ValueError, IndexError ): width = 2.4 if t.get( 'floating' ) == 'yes' else 3.5
			out[ 'pier_lines' ].append( [ [ round( v * 10 ) for xy in line.simplify( 0.3 ).coords for v in xy ], min( width, 12 ) ] )

	Handler().apply_file( args.pbf, locations = True )
	json.dump( out, open( args.out, 'w' ), separators = ( ',', ':' ) )
	print( { k: len( v ) for k, v in out.items() }, '->', args.out )


if __name__ == '__main__':
	main()
