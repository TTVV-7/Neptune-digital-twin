"""City Drive's streams: the running water OpenStreetMap maps as a line (waterway=stream, river,
ditch, drain, canal), which make-city.py's water (areas) leaves out, for
src/drive-app/city/streams.js to lay as a ribbon of moving water with rocks along it.

    pip install osmium
    python scripts/make-streams.py vancouver.osm.pbf --bbox 49.270,-123.160,49.335,-123.035 \
        --out drive/public/cities/vancouver.streams.json

Same frame as make-city.py. Each is [ line (east, north, tenths of a metre), width (m) ]; stretches
in a tunnel or a culvert (under a street) are left out.
"""
import argparse, json, math
import osmium

R = 6371008.8  # as make-city.py
WIDTHS = { 'river': 9, 'canal': 7, 'stream': 2.6, 'ditch': 1.4, 'drain': 1.4 }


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
	kinds = {}

	class Ways( osmium.SimpleHandler ):
		def way( self, o ):
			t = o.tags
			kind = t.get( 'waterway' )
			if kind not in WIDTHS or t.get( 'tunnel' ) not in ( None, 'no' ) or t.get( 'intermittent' ) == 'yes':
				return
			try:
				points = [ ( nd.lat, nd.lon ) for nd in o.nodes ]
			except osmium.InvalidLocationError:
				return
			# (The part of it in the frame: its longest run of points inside.)
			runs, run = [], []
			for lat, lon in points:
				if s <= lat <= n and w <= lon <= e:
					run.append( ( lat, lon ) )
				else:
					runs.append( run ); run = []
			runs.append( run )
			width = WIDTHS[ kind ]
			try:
				width = max( 1, min( 30, float( t.get( 'width', '' ).split()[ 0 ] ) ) )
			except ( ValueError, IndexError ):
				pass
			for run in runs:
				if len( run ) < 2:
					continue
				flat = []
				for lat, lon in run:
					x, y = project( lat, lon )
					flat += [ round( x * 10 ), round( y * 10 ) ]
				out.append( [ flat, width ] )
				kinds[ kind ] = kinds.get( kind, 0 ) + 1

	Ways().apply_file( args.pbf, locations = True )
	json.dump( { 'streams': out }, open( args.out, 'w' ), separators = ( ',', ':' ) )
	print( f'{ len( out ) } stretches of running water { kinds }, { sum( len( f ) for f, _ in out ) // 2 } points' )


if __name__ == '__main__':
	main()
