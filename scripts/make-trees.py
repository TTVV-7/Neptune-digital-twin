"""City Drive's street trees where they really stand: a city's own public tree list (for Vancouver,
the City of Vancouver's "Public trees", about 184,000 boulevard trees with their spot, genus and
height; Open Government Licence - Vancouver), for src/drive-app/city/props.js to plant in place of
OpenStreetMap's (much thinner) tree nodes.

    curl -o trees.csv "https://opendata.vancouver.ca/api/explore/v2.1/catalog/datasets/public-trees/exports/csv?select=genus_name,height_m,diameter_cm,geo_point_2d&delimiter=%2C"
    python scripts/make-trees.py trees.csv --city drive/public/cities/vancouver.json \
        --out drive/public/cities/vancouver.trees.bin

Same frame as make-city.py (metres east and north of the city's origin). The file is Int16s, four
per tree: east*4, north*4, kind (0 maple-like broadleaf, 1 cherry/plum/apple, 2 cedar-like
conifer, 3 tall conifer), height in decimetres.
"""
import argparse, csv, json, math
from array import array

R = 6371008.8  # as make-city.py
CHERRY = { 'PRUNUS', 'MALUS', 'PYRUS', 'CRATAEGUS', 'MAGNOLIA', 'CORNUS', 'STYRAX', 'CERCIS', 'AMELANCHIER', 'SYRINGA' }
CEDAR = { 'THUJA', 'CHAMAECYPARIS', 'JUNIPERUS', 'TAXUS', 'CUPRESSUS', 'CALOCEDRUS', 'XCUPRESSOCYPARIS', 'CRYPTOMERIA', 'THUJOPSIS' }
FIR = { 'PSEUDOTSUGA', 'PICEA', 'ABIES', 'TSUGA', 'PINUS', 'SEQUOIADENDRON', 'SEQUOIA', 'CEDRUS', 'METASEQUOIA', 'LARIX', 'TAXODIUM', 'ARAUCARIA' }


def kind_of( genus ):
	g = ( genus or '' ).upper()
	if g in CHERRY: return 1
	if g in CEDAR: return 2
	if g in FIR: return 3
	return 0


def main():
	parser = argparse.ArgumentParser()
	parser.add_argument( 'csv' )
	parser.add_argument( '--city', required = True )
	parser.add_argument( '--out', required = True )
	args = parser.parse_args()
	city = json.load( open( args.city ) )
	lat0, lon0 = city[ 'origin' ]
	half_w, half_h = city[ 'size' ][ 0 ] / 2, city[ 'size' ][ 1 ] / 2
	cos0 = math.cos( math.radians( lat0 ) )
	trees = []
	for row in csv.DictReader( open( args.csv, encoding = 'utf-8-sig' ) ):
		point = row.get( 'geo_point_2d' )
		if not point: continue
		lat, lon = map( float, point.split( ',' ) )
		x, y = math.radians( lon - lon0 ) * R * cos0, math.radians( lat - lat0 ) * R
		if abs( x ) > half_w or abs( y ) > half_h: continue
		try: height = float( row.get( 'height_m' ) or 0 )
		except ValueError: height = 0
		# Unknown or silly heights: a middling street tree.
		if not 1 < height < 60: height = 9
		trees.append( ( round( x * 4 ), round( y * 4 ), kind_of( row.get( 'genus_name' ) ), round( height * 10 ) ) )
	trees.sort( key = lambda t: ( t[ 1 ], t[ 0 ] ) )
	out = array( 'h' )
	for t in trees: out.extend( t )
	if out.itemsize != 2: raise SystemExit( 'Int16 needed' )
	open( args.out, 'wb' ).write( out.tobytes() )
	print( len( trees ), 'trees ->', args.out )


if __name__ == '__main__':
	main()
