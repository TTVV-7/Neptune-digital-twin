"""City Drive's distant ground: the mountains, hills and shores round a city's box, coarse (every
--spacing m), so the skyline is the real one. The city's own ground (make-city.py) covers the box;
here the box is sunk out of sight under it.

    pip install rasterio numpy
    python scripts/make-far.py --bbox 49.270,-123.160,49.335,-123.035 --reach 30000 \
        --out drive/public/cities/vancouver

Writes <out>.far.bin (Int16 metres above sea level, rows from the north, each from the west) and
<out>.far.json { columns, rows, spacing, west, north } in metres east and north of the box's middle,
the frame make-city.py uses. Heights are the Copernicus DEM GLO-30 (free to use, commercially too,
credited on the page: "Copernicus DEM (c) DLR e.V. 2010-2014 and (c) Airbus Defence and Space GmbH
2014-2018, provided under COPERNICUS by the European Union and ESA"), read over the internet from its
public cloud-optimised tiles for just the area needed.
"""
import argparse, json, math
import numpy as np
import rasterio
from rasterio.windows import from_bounds

R = 6371008.8  # as make-city.py


def tile_url( lat, lon ):
	ns = ( 'N' if lat >= 0 else 'S' ) + '%02d' % abs( lat )
	ew = ( 'E' if lon >= 0 else 'W' ) + '%03d' % abs( lon )
	name = f"Copernicus_DSM_COG_10_{ ns }_00_{ ew }_00_DEM"
	return f"https://copernicus-dem-30m.s3.amazonaws.com/{ name }/{ name }.tif"


def main():
	parser = argparse.ArgumentParser()
	parser.add_argument( '--bbox', required = True )
	parser.add_argument( '--reach', type = float, default = 30000 )
	parser.add_argument( '--spacing', type = float, default = 150 )
	parser.add_argument( '--out', required = True )
	args = parser.parse_args()
	s, w, n, e = map( float, args.bbox.split( ',' ) )
	lat0, lon0 = ( s + n ) / 2, ( w + e ) / 2
	cos0 = math.cos( math.radians( lat0 ) )
	sp = args.spacing
	columns = rows = int( 2 * args.reach / sp ) + 1
	west, north = - args.reach, args.reach
	xs = west + np.arange( columns ) * sp
	ys = north - np.arange( rows ) * sp
	lons = lon0 + np.degrees( xs / ( R * cos0 ) )
	lats = lat0 + np.degrees( ys / R )
	heights = np.zeros( ( rows, columns ), dtype = np.float32 )
	for tlat in range( math.floor( lats.min() ), math.floor( lats.max() ) + 1 ):
		for tlon in range( math.floor( lons.min() ), math.floor( lons.max() ) + 1 ):
			r_in = np.where( ( lats >= tlat ) & ( lats < tlat + 1 ) )[ 0 ]
			c_in = np.where( ( lons >= tlon ) & ( lons < tlon + 1 ) )[ 0 ]
			if not len( r_in ) or not len( c_in ): continue
			try:
				src = rasterio.open( tile_url( tlat, tlon ) )
			except rasterio.errors.RasterioIOError:
				continue  # open sea: no tile
			with src:
				data = src.read( 1, out_shape = ( max( 2, int( src.height / ( sp / 30 ) ) ), max( 2, int( src.width / ( sp / 30 * cos0 ) ) ) ) )
				for r in r_in:
					row = int( ( src.bounds.top - lats[ r ] ) / ( src.bounds.top - src.bounds.bottom ) * data.shape[ 0 ] )
					row = min( max( row, 0 ), data.shape[ 0 ] - 1 )
					cols = ( ( lons[ c_in ] - src.bounds.left ) / ( src.bounds.right - src.bounds.left ) * data.shape[ 1 ] ).astype( int ).clip( 0, data.shape[ 1 ] - 1 )
					heights[ r, c_in ] = data[ row, cols ]
	heights = np.nan_to_num( heights, nan = 0 )
	heights[ heights < 0.5 ] = - 4  # the sea (drawn by the page) shows over it
	# Sink the city's box (inside it by more than a step) out of sight under the city's ground.
	bx0, by0 = math.radians( w - lon0 ) * R * cos0, math.radians( s - lat0 ) * R
	bx1, by1 = math.radians( e - lon0 ) * R * cos0, math.radians( n - lat0 ) * R
	X, Y = np.meshgrid( xs, ys )
	inside = ( X > bx0 + sp ) & ( X < bx1 - sp ) & ( Y > by0 + sp ) & ( Y < by1 - sp )
	heights[ inside ] = - 80
	heights.round().clip( - 32768, 32767 ).astype( '<i2' ).tofile( args.out + '.far.bin' )
	with open( args.out + '.far.json', 'w' ) as f:
		json.dump( { 'columns': columns, 'rows': rows, 'spacing': sp, 'west': west, 'north': north,
			'credit': 'Copernicus DEM (c) DLR e.V. 2010-2014 and (c) Airbus Defence and Space GmbH 2014-2018, provided under COPERNICUS by the European Union and ESA' }, f )
	print( columns, rows, float( heights.max() ) )


if __name__ == '__main__':
	main()
