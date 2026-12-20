"""City Drive's parking and piers, from an OpenStreetMap extract, for src/drive-app/city/extras.js:

- lots: surface car parks (amenity=parking areas that aren't buildings or underground), as rings;
- parkades: a point in each multi-storey car park (building=parking, or parking=multi-storey), so
  the building standing there is drawn as one (open decks, cars on the roof);
- rooftops: a point in each rooftop car park (parking=rooftop), for the building under it;
- piers: man_made=pier, as rings (areas) and as lines with a width (m);
- industrial: landuse=industrial, port and railway land, as [ ring, kind ] (kind 'containers' for a
  container terminal, 'port' for other docks, else 'works'), so what stands there looks the part;
- cranes: man_made=crane (lines: a gantry's track or boom), silos: silos and storage tanks as
  [ east, north, radius, height ], rails: railway tracks as lines;
- sites: building sites (landuse=construction, buildings under construction), as rings;
- helipads: a point at each helicopter pad; airgates: an airport's (or seaplane base's) gates;
- pitches: sports pitches (leisure=pitch) as [ east, north, half length, half width, heading in
  hundredths of a radian from north, sport ]: the smallest rectangle round each;
- gardens: gardens and flower beds as rings; playgrounds: a point in each;
- entrances: car park entrances (amenity=parking_entrance) as [ east, north, 1 if into a
  multi-storey one else 0 (underground) ];
- boxes: a point in each mall, supermarket, department store and big retail building.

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
	out = { 'lots': [], 'parkades': [], 'rooftops': [], 'piers': [], 'pier_lines': [], 'industrial': [], 'cranes': [], 'silos': [], 'rails': [], 'boxes': [], 'sites': [], 'helipads': [], 'airgates': [], 'pitches': [], 'gardens': [], 'playgrounds': [], 'entrances': [] }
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
			works = t.get( 'landuse' ) in ( 'industrial', 'port', 'railway', 'harbour' )
			tank = t.get( 'man_made' ) in ( 'silo', 'storage_tank' )
			store = building and ( t.get( 'shop' ) in ( 'mall', 'supermarket', 'department_store' ) or t.get( 'building' ) in ( 'retail', 'supermarket' ) )
			if t.get( 'aeroway' ) == 'helipad':
				for poly in polygons( a ):
					c = poly.centroid
					out[ 'helipads' ].append( [ round( c.x * 10 ), round( c.y * 10 ) ] )
			if t.get( 'leisure' ) == 'pitch' and not building:
				sport = ( t.get( 'sport' ) or 'field' ).split( ';' )[ 0 ]
				for poly in polygons( a ):
					if not 120 < poly.area < 20000: continue
					box_ = poly.minimum_rotated_rectangle
					xs = list( box_.exterior.coords )
					e0 = ( xs[ 1 ][ 0 ] - xs[ 0 ][ 0 ], xs[ 1 ][ 1 ] - xs[ 0 ][ 1 ] ); e1 = ( xs[ 2 ][ 0 ] - xs[ 1 ][ 0 ], xs[ 2 ][ 1 ] - xs[ 1 ][ 1 ] )
					l0, l1 = math.hypot( *e0 ), math.hypot( *e1 )
					long_, half_l, half_w = ( e0, l0 / 2, l1 / 2 ) if l0 >= l1 else ( e1, l1 / 2, l0 / 2 )
					if half_w < 3 or poly.area < 0.6 * box_.area and sport != 'baseball': continue
					c = box_.centroid
					out[ 'pitches' ].append( [ round( c.x * 10 ), round( c.y * 10 ), round( half_l, 1 ), round( half_w, 1 ), round( math.atan2( long_[ 0 ], long_[ 1 ] ) * 100 ), sport ] )
			if t.get( 'leisure' ) == 'garden' or t.get( 'landuse' ) == 'flowerbed' or t.get( 'garden:type' ):
				for poly in polygons( a ):
					if 25 < poly.area < 30000: out[ 'gardens' ].append( ring( poly.simplify( 0.8 ) ) )
			if t.get( 'leisure' ) == 'playground':
				for poly in polygons( a ):
					c = poly.representative_point()
					out[ 'playgrounds' ].append( [ round( c.x * 10 ), round( c.y * 10 ), round( math.sqrt( poly.area ) ) ] )
			site = t.get( 'landuse' ) == 'construction' or t.get( 'building' ) == 'construction' or 'construction' in t
			if site:
				for poly in polygons( a ):
					if 250 < poly.area < 60000: out[ 'sites' ].append( ring( poly.simplify( 1.0 ) ) )
			if works or tank or store:
				for poly in polygons( a ):
					p = poly.representative_point()
					if works:
						words = ( t.get( 'industrial', '' ) + ' ' + t.get( 'name', '' ) ).lower()
						kind = 'containers' if 'container' in words or 'centerm' in words or 'vanterm' in words else 'port' if 'port' in words or 'terminal' in words or 'shipyard' in words or t.get( 'landuse' ) in ( 'port', 'harbour' ) else 'works'
						out[ 'industrial' ].append( [ ring( poly ), kind ] )
					elif tank:
						c = poly.centroid
						radius = math.sqrt( poly.area / math.pi )
						try: height = float( t.get( 'height', '' ).split()[ 0 ] )
						except ( ValueError, IndexError ): height = max( 9, min( 34, radius * ( 4.5 if t[ 'man_made' ] == 'silo' else 1.1 ) ) )
						if 1.5 < radius < 40: out[ 'silos' ].append( [ round( c.x * 10 ), round( c.y * 10 ), round( radius, 1 ), round( height, 1 ) ] )
					elif poly.area > 1800:
						out[ 'boxes' ].append( [ round( p.x * 10 ), round( p.y * 10 ) ] )
			if not ( parking or pier or t.get( 'building' ) == 'parking' ): return
			for poly in polygons( a ):
				p = poly.representative_point()
				at = [ round( p.x * 10 ), round( p.y * 10 ) ]
				kind = t.get( 'parking', '' )
				if t.get( 'building' ) == 'parking' or 'multi-storey' in kind: out[ 'parkades' ].append( at )
				elif parking and kind == 'rooftop': out[ 'rooftops' ].append( at )
				elif parking and not building and kind in ( '', 'surface' ) and poly.area > 150 and t.get( 'layer', '0' ) in ( '0', ) and t.get( 'location' ) not in ( 'roof', 'rooftop', 'underground' ): out[ 'lots' ].append( ring( poly ) )
				elif pier: out[ 'piers' ].append( ring( poly ) )

		def node( self, n ):
			if n.tags.get( 'amenity' ) == 'parking_entrance':
				x, y = project( n.location.lon, n.location.lat )
				if abs( x ) < half_w and abs( y ) < half_h:
					out[ 'entrances' ].append( [ round( x * 10 ), round( y * 10 ), 1 if n.tags.get( 'parking' ) == 'multi-storey' else 0 ] )
			if n.tags.get( 'aeroway' ) != 'gate': return
			x, y = project( n.location.lon, n.location.lat )
			if abs( x ) < half_w and abs( y ) < half_h: out[ 'airgates' ].append( [ round( x * 10 ), round( y * 10 ) ] )

		def way( self, w ):
			t = w.tags
			crane = t.get( 'man_made' ) == 'crane'
			rail = t.get( 'railway' ) == 'rail' and t.get( 'tunnel' ) in ( None, 'no' ) and t.get( 'bridge' ) in ( None, 'no' )
			if crane or rail:
				try:
					line = LineString( [ project( n.lon, n.lat ) for n in w.nodes ] ).intersection( frame )
				except Exception:
					return
				if line.is_empty or not isinstance( line, LineString ) or line.length < 4: return
				flat = [ round( v * 10 ) for xy in line.simplify( 0.4 ).coords for v in xy ]
				out[ 'cranes' if crane else 'rails' ].append( flat )
				return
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
