#!/usr/bin/env python3
"""City Drive's overhead wires, from OpenStreetMap: <city>.wires.json.

  python3 scripts/make-wires.py Vancouver.osm.pbf --city drive/public/cities/vancouver.json --out drive/public/cities/vancouver.wires.json

- lines: [ kind, [ east, north, ... ] ] in decimetres from the city's middle, a way's own nodes
  (each a pole or a tower: not simplified). kind 0: power=minor_line, the wires along a street's
  poles; kind 1: power=line, a transmission line on its towers.
- towers: [ east, north, ... ] the power=tower nodes.
What's underground (power=cable, location=underground) is left out.
"""
import argparse, json, math
import osmium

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
	project = lambda lon, lat: ( math.radians( lon - lon0 ) * R * cos0, math.radians( lat - lat0 ) * R )
	inside = lambda x, y: abs( x ) < half_w - 5 and abs( y ) < half_h - 5
	out = { 'lines': [], 'towers': [] }

	class Handler( osmium.SimpleHandler ):
		def node( self, n ):
			if n.tags.get( 'power' ) != 'tower': return
			x, y = project( n.location.lon, n.location.lat )
			if inside( x, y ): out[ 'towers' ] += [ round( x * 10 ), round( y * 10 ) ]

		def way( self, w ):
			t = w.tags
			kind = { 'minor_line': 0, 'line': 1 }.get( t.get( 'power' ) )
			if kind is None or t.get( 'location' ) in ( 'underground', 'underwater', 'indoor' ) or t.get( 'tunnel' ) == 'yes': return
			run = []
			def close():
				if len( run ) >= 4: out[ 'lines' ].append( [ kind, list( run ) ] )
				run.clear()
			for n in w.nodes:
				if not n.location.valid(): close(); continue
				x, y = project( n.location.lon, n.location.lat )
				# (Only what's in the city's frame: a line leaving it stops at its last pole inside.)
				if inside( x, y ): run.extend( [ round( x * 10 ), round( y * 10 ) ] )
				else: close()
			close()

	Handler().apply_file( args.pbf, locations = True )
	json.dump( out, open( args.out, 'w' ), separators = ( ',', ':' ) )
	spans = sum( len( line ) // 2 - 1 for _, line in out[ 'lines' ] )
	print( f"{ sum( 1 for k, _ in out[ 'lines' ] if k == 0 ) } street lines, { sum( 1 for k, _ in out[ 'lines' ] if k == 1 ) } transmission lines, { spans } spans, { len( out[ 'towers' ] ) // 2 } towers" )


if __name__ == '__main__':
	main()
