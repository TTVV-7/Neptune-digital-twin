"""City Drive's shopfronts: the named shops, cafes, restaurants and the like in a city's box, from an
OpenStreetMap extract, for src/drive-app/city/shops.js to hang a sign, awning and window on the wall
each one faces.

    pip install osmium
    curl -o vancouver.osm.pbf https://download.bbbike.org/osm/bbbike/Vancouver/Vancouver.osm.pbf
    python scripts/make-shops.py vancouver.osm.pbf --bbox 49.270,-123.160,49.335,-123.035 \
        --out drive/public/cities/vancouver.shops.json

Same box and frame as make-city.py (metres east and north of the box's middle). Each shop is
[ east*10, north*10, name, kind ]: kind is a short word for its look (food, cafe, bar, shop, bank,
health, other). Names are OpenStreetMap's (ODbL, credited on the page), plain text, no logos.
"""
import argparse, json, math
import osmium

R = 6371008.8  # as make-city.py
FOOD = { 'restaurant', 'fast_food', 'food_court', 'ice_cream' }
CAFE = { 'cafe', 'bakery', 'coffee' }
BAR = { 'bar', 'pub', 'nightclub', 'biergarten' }
HEALTH = { 'pharmacy', 'chemist', 'dentist', 'clinic', 'doctors', 'optician' }
BANK = { 'bank', 'bureau_de_change' }
AMENITY = FOOD | CAFE | BAR | HEALTH | BANK


def kind_of( tags ):
	a, s = tags.get( 'amenity' ), tags.get( 'shop' )
	if a in CAFE or s in CAFE: return 'cafe'
	if a in FOOD or s in ( 'deli', 'butcher', 'confectionery', 'pastry' ): return 'food'
	if a in BAR or s in ( 'alcohol', 'wine', 'beverages' ): return 'bar'
	if a in HEALTH or s in HEALTH: return 'health'
	if a in BANK: return 'bank'
	if s: return 'shop'
	return 'other'


def main():
	parser = argparse.ArgumentParser()
	parser.add_argument( 'pbf' )
	parser.add_argument( '--bbox', required = True )
	parser.add_argument( '--out', required = True )
	args = parser.parse_args()
	s, w, n, e = map( float, args.bbox.split( ',' ) )
	lat0, lon0 = ( s + n ) / 2, ( w + e ) / 2
	cos0 = math.cos( math.radians( lat0 ) )
	shops = []

	class Handler( osmium.SimpleHandler ):
		def node( self, o ):
			tags = o.tags
			name = tags.get( 'name' )
			if not name or not ( 'shop' in tags or tags.get( 'amenity' ) in AMENITY ): return
			if tags.get( 'shop' ) in ( 'vacant', 'no' ): return
			lat, lon = o.location.lat, o.location.lon
			if not ( s <= lat <= n and w <= lon <= e ): return
			x, y = math.radians( lon - lon0 ) * R * cos0, math.radians( lat - lat0 ) * R
			shops.append( [ round( x * 10 ), round( y * 10 ), name.strip()[ :40 ], kind_of( tags ) ] )

	Handler().apply_file( args.pbf, locations = False )
	shops.sort( key = lambda v: ( v[ 1 ], v[ 0 ] ) )
	with open( args.out, 'w' ) as f:
		json.dump( shops, f, separators = ( ',', ':' ), ensure_ascii = False )
	print( len( shops ), 'shops' )


if __name__ == '__main__':
	main()
