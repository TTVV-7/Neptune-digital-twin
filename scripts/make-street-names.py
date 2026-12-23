"""City Drive's street names for a listed city, for the signs at its corners and on its traffic
lights' arms (src/drive-app/city/corner-names.js). A place built in the browser has its own (place.js).

    pip install osmium
    python scripts/make-street-names.py vancouver.osm.pbf --city drive/public/cities/vancouver.json \
        --out drive/public/cities/vancouver.names.json

The file is { "streets": [ each name once ], "of": [ for each of the city's roads, in its file's order:
one more than its name's place in the list, 0 for none ] }. A road is known by its first two points, as
in make-lanes.py. Same frame as make-city.py.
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
	with open( args.city ) as f:
		city = json.load( f )
	lat0, lon0 = city[ 'origin' ]
	cos0 = math.cos( math.radians( lat0 ) )
	dm = lambda nd: ( round( math.radians( nd.lon - lon0 ) * R * cos0 * 10 ), round( math.radians( nd.lat - lat0 ) * R * 10 ) )
	# Every stretch of every named street, by its two ends either way round: a road cut in two still finds its own.
	names = {}

	class Ways( osmium.SimpleHandler ):
		def way( self, o ):
			name = o.tags.get( 'name' )
			if not name or not o.tags.get( 'highway' ): return
			try:
				points = [ dm( nd ) for nd in o.nodes ]
			except osmium.InvalidLocationError:
				return
			for a, b in zip( points, points[ 1: ] ):
				names[ a, b ] = names[ b, a ] = name

	Ways().apply_file( args.pbf, locations = True )
	streets, of, wanted = {}, [], 0
	for line, _, kind, *_ in city[ 'roads' ]:
		points = list( zip( line[ ::2 ], line[ 1::2 ] ) )
		name = None if kind == 'path' else next( ( names[ pair ] for pair in zip( points, points[ 1: ] ) if pair in names ), None )
		wanted += kind != 'path'
		of.append( streets.setdefault( name, len( streets ) + 1 ) if name else 0 )
	with open( args.out, 'w' ) as f:
		json.dump( { 'streets': list( streets ), 'of': of }, f, separators = ( ',', ':' ), ensure_ascii = False )
	print( len( streets ), 'names,', sum( 1 for i in of if i ), 'of', wanted, 'streets' )


if __name__ == '__main__':
	main()
