"""City Drive's passages: the streets make-city.py leaves out because they run under something (a
tunnel, a way through a building, a covered lane, anything on a layer below the ground), for
src/drive-app/city/passages.js to lay at grade with an opening through whatever stands over them.

    pip install osmium
    python scripts/make-passages.py vancouver.osm.pbf --bbox 49.270,-123.160,49.335,-123.035 \
        --out drive/public/cities/vancouver.passages.json

Same frame as make-city.py. Each is [ line (east, north, tenths of a metre), width (m), kind ]:
kind 1 through a building or under a roof (building_passage, covered), 0 a tunnel or a low layer.
"""
import argparse, json, math
import osmium

R = 6371008.8  # as make-city.py
ROADS = {
	'motorway': 14, 'trunk': 13, 'primary': 12, 'secondary': 11, 'tertiary': 10,
	'motorway_link': 7, 'trunk_link': 7, 'primary_link': 7, 'secondary_link': 7, 'tertiary_link': 7,
	'unclassified': 8, 'residential': 8, 'living_street': 6, 'service': 5, 'pedestrian': 7, 'track': 4,
}


def number( v ):
	try:
		return float( v.split( ';' )[ 0 ] )
	except ( AttributeError, ValueError ):
		return None


def main():
	parser = argparse.ArgumentParser()
	parser.add_argument( 'pbf' )
	parser.add_argument( '--bbox', required = True )
	parser.add_argument( '--out', required = True )
	args = parser.parse_args()
	s, w, n, e = map( float, args.bbox.split( ',' ) )
	lat0, lon0 = ( s + n ) / 2, ( w + e ) / 2
	cos0 = math.cos( math.radians( lat0 ) )
	project = lambda lat, lon: ( math.radians( lon - lon0 ) * R * cos0, math.radians( lat - lat0 ) * R )
	out = []

	class Ways( osmium.SimpleHandler ):
		def way( self, o ):
			t = o.tags
			kind = t.get( 'highway' )
			if kind not in ROADS or t.get( 'bridge' ) not in ( None, 'no' ): return
			try:
				layer = int( t.get( 'layer', '0' ) )
			except ValueError:
				layer = 0
			through = t.get( 'tunnel' ) == 'building_passage' or t.get( 'covered' ) == 'yes'
			if not ( through or t.get( 'tunnel' ) in ( 'yes', 'culvert' ) or layer < 0 ): return
			try:
				points = [ ( nd.lat, nd.lon ) for nd in o.nodes ]
			except osmium.InvalidLocationError:
				return
			if len( points ) < 2 or not all( s <= lat <= n and w <= lon <= e for lat, lon in points ): return
			width = ROADS[ kind ]
			lanes = number( t.get( 'lanes' ) )
			if lanes: width = max( width * 0.6, min( 28, lanes * 3.3 + 1 ) )
			flat = []
			for lat, lon in points:
				x, y = project( lat, lon )
				flat += [ round( x * 10 ), round( y * 10 ) ]
			out.append( [ flat, round( width * 10 ) / 10, 1 if through else 0 ] )

	Ways().apply_file( args.pbf, locations = True )
	with open( args.out, 'w' ) as f:
		json.dump( out, f, separators = ( ',', ':' ) )
	print( len( out ), 'passages,', sum( 1 for p in out if p[ 2 ] ), 'through buildings' )


if __name__ == '__main__':
	main()
