"""City Drive's pedestrian crossings: where OpenStreetMap maps a crossing on a street you can drive
(highway=crossing on the street's way), for src/drive-app/city/streets.js to paint stripes across it.

    pip install osmium
    python scripts/make-crossings.py vancouver.osm.pbf --bbox 49.270,-123.160,49.335,-123.035 \
        --out drive/public/cities/vancouver.crossings.json

Same frame as make-city.py. Each crossing is [ east*10, north*10, heading*10 (the street's way, degrees
clockwise from north), width*10 (the street's), major (1 for a major street's lift), style ]: style 0 zebra bars, 1 two lines
across the street, 2 two dotted lines (crossing:markings; a signalled crossing with none mapped has lines).
"""
import argparse, json, math
import osmium

R = 6371008.8  # as make-city.py
ROADS = {
	'motorway': 14, 'trunk': 13, 'primary': 12, 'secondary': 11, 'tertiary': 10,
	'motorway_link': 7, 'trunk_link': 7, 'primary_link': 7, 'secondary_link': 7, 'tertiary_link': 7,
	'unclassified': 8, 'residential': 8, 'living_street': 6, 'service': 5,
}
MAJOR = { 'motorway', 'trunk', 'primary', 'secondary' }  # as make-city.py's 'major' (with the links)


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
	crossings = {}

	class Nodes( osmium.SimpleHandler ):
		def node( self, o ):
			if o.tags.get( 'highway' ) == 'crossing' or o.tags.get( 'crossing' ) in ( 'marked', 'zebra', 'traffic_signals', 'uncontrolled' ):
				marks = o.tags.get( 'crossing:markings' )
				if o.tags.get( 'crossing' ) not in ( 'unmarked', 'no' ) and marks not in ( 'no', 'surface' ):
					crossings[ o.id ] = ( 1 if marks in ( 'lines', 'dashes', 'pictograms' ) else 2 if marks == 'dots' else 0 if marks else
						1 if o.tags.get( 'crossing' ) == 'traffic_signals' or o.tags.get( 'crossing:signals' ) == 'yes' else 0 )

	Nodes().apply_file( args.pbf )
	out = {}

	class Ways( osmium.SimpleHandler ):
		def way( self, o ):
			kind = o.tags.get( 'highway' )
			if kind not in ROADS or o.tags.get( 'bridge' ) or o.tags.get( 'tunnel' ): return
			nodes = list( o.nodes )
			width = ROADS[ kind ]
			lanes = number( o.tags.get( 'lanes' ) )
			if lanes: width = max( width * 0.6, min( 28, lanes * 3.3 + 1 ) )
			for i, nd in enumerate( nodes ):
				if nd.ref not in crossings or nd.ref in out or not nd.location.valid(): continue
				lat, lon = nd.location.lat, nd.location.lon
				if not ( s <= lat <= n and w <= lon <= e ): continue
				a, b = nodes[ max( 0, i - 1 ) ], nodes[ min( len( nodes ) - 1, i + 1 ) ]
				if not ( a.location.valid() and b.location.valid() ) or a.ref == b.ref: continue
				ax, ay = project( a.location.lat, a.location.lon )
				bx, by = project( b.location.lat, b.location.lon )
				x, y = project( lat, lon )
				heading = math.degrees( math.atan2( bx - ax, by - ay ) ) % 360
				out[ nd.ref ] = [ round( x * 10 ), round( y * 10 ), round( heading * 10 ), round( width * 10 ), 1 if kind in MAJOR or kind.endswith( '_link' ) else 0, crossings[ nd.ref ] ]

	Ways().apply_file( args.pbf, locations = True )
	with open( args.out, 'w' ) as f:
		json.dump( sorted( out.values() ), f, separators = ( ',', ':' ) )
	print( len( out ), 'crossings' )


if __name__ == '__main__':
	main()
