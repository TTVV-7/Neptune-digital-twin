"""The streets of a city's file as OpenStreetMap has them, for patch-decks.mjs: each way's points in
the city's own decimetres, its layer, and its name.

    python scripts/extract-ways.py Vancouver.osm.pbf drive/public/cities/vancouver.json ways.json
"""
import json, math, sys
import osmium

pbf, city_file, out_file = sys.argv[ 1: ]
city = json.load( open( city_file ) )
lat0, lon0 = city[ 'origin' ]
R, cos0 = 6371008.8, math.cos( math.radians( lat0 ) )
half = max( city[ 'size' ] ) * 5 + 5000
out = []


class Ways( osmium.SimpleHandler ):

	def way( self, w ):

		if 'highway' not in w.tags:
			return
		try:
			line = [ ( round( math.radians( n.lon - lon0 ) * R * cos0 * 10 ), round( math.radians( n.lat - lat0 ) * R * 10 ) ) for n in w.nodes ]
		except osmium.InvalidLocationError:
			return
		if any( abs( x ) < half and abs( y ) < half for x, y in line ):
			out.append( [ [ v for p in line for v in p ], w.tags.get( 'layer', '' ), w.tags.get( 'name', '' ), 'bridge' in w.tags ] )


Ways().apply_file( pbf, locations = True )
json.dump( out, open( out_file, 'w' ), separators = ( ',', ':' ) )
print( len( out ), 'ways' )
