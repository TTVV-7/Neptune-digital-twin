"""The North Shore's trees as they stand, each fir, cedar and maple by itself, from the lidar measure.py reads (Natural
Resources Canada's HRDEM, 1 m, Open Government Licence - Canada): its surface over its bare earth, less the buildings.

    python3 scripts/vancouver/trees.py ~/.cache/vancouver-metro 49.245,-123.03      (after measure.py)

Writes <folder>/trees.jsonl, a line a block of ground: [ [ lat, lon, height (m), conifer 0 to 1, metres to the nearest building ], ... ],
for trees.mjs to pack for the game.
"""

import json
import math
import os
import sys
from concurrent.futures import ProcessPoolExecutor

import numpy as np
import rasterio
import rasterio.features
from affine import Affine
from rasterio.warp import transform
from rasterio.windows import Window
from scipy import ndimage
from shapely.geometry import Polygon

from measure import BASE, BLOCK, ENV, MARGIN, R

# Further than this from any building it's a wood's: only its tallest, a tree to some 11 m.
NEAR, WOOD = 38, 5
# Whose roofs are left out of the wood: south, west, north, east (the North Shore's, unless BOUNDS says).
SOUTH, WEST, NORTH, EAST = map( float, os.environ.get( 'BOUNDS', '49.294,-123.30,49.39,-122.92' ).split( ',' ) )


def block( job ):

	folder, x0, y0, rings = job
	done = f'{ folder }/trees/{ x0 }_{ y0 }.json'
	if os.path.exists( done ): return len( json.load( open( done ) ) )
	size, got = BLOCK + 2 * MARGIN, {}
	with rasterio.Env( **ENV ):
		for kind in ( 'dtm', 'dsm' ):
			with rasterio.open( f'{ BASE }{ kind }.tif' ) as src:
				r, c = src.index( x0 - MARGIN + 0.5, y0 + BLOCK + MARGIN - 0.5 )
				a = src.read( 1, window = Window( c, r, size, size ), boundless = True, fill_value = src.nodata ).astype( 'float32' )
				a[ ( a < -500 ) | ( a > 5000 ) ] = np.nan
				got[ kind ] = a
	h = np.nan_to_num( got[ 'dsm' ] - got[ 'dtm' ], nan = 0 )
	place = Affine( 1, 0, x0 - MARGIN, 0, -1, y0 + BLOCK + MARGIN )
	shapes = [ p for p in ( Polygon( q ) for q in rings ) if p.is_valid and p.area > 12 ]
	built = rasterio.features.rasterize( [ p.buffer( 1.2 ) for p in shapes ], h.shape, transform = place ).astype( bool ) if shapes else np.zeros( h.shape, bool )
	away = ndimage.distance_transform_edt( ~built )
	h[ built ] = 0
	soft = ndimage.gaussian_filter( h, 0.8 )
	# Treetops: the highest spot for as far round as a tree that tall spreads.
	top = np.zeros( h.shape, bool )
	for low, high, reach in ( ( 4.5, 9, 2 ), ( 9, 16, 3 ), ( 16, 26, 4 ), ( 26, 75, 5 ) ):
		k = np.hypot( *np.mgrid[ -reach:reach + 1, -reach:reach + 1 ] ) <= reach + 0.3
		top |= ( soft >= ndimage.maximum_filter( soft, footprint = k ) ) & ( soft > low ) & ( soft <= high )
	k = np.hypot( *np.mgrid[ -WOOD:WOOD + 1, -WOOD:WOOD + 1 ] ) <= WOOD + 0.3
	row, col = np.nonzero( top & ( ( away < NEAR ) | ( soft >= ndimage.maximum_filter( soft, footprint = k ) ) ) )
	keep = ( row >= MARGIN ) & ( row < MARGIN + BLOCK ) & ( col >= MARGIN ) & ( col < MARGIN + BLOCK )
	row, col = row[ keep ], col[ keep ]
	out = []
	if len( row ):
		lon, lat = transform( 'EPSG:3979', 'EPSG:4326', ( x0 - MARGIN + col + 0.5 ).tolist(), ( y0 + BLOCK + MARGIN - row - 0.5 ).tolist() )
		disc = lambda r0, r1: [ ( i, j ) for i in range( -r1, r1 + 1 ) for j in range( -r1, r1 + 1 ) if r0 < math.hypot( i, j ) <= r1 + 0.2 ]
		inner, rim = disc( 0.5, 1 ), disc( 2, 3 )
		at = lambda ring: np.array( [ h[ np.clip( row + i, 0, size - 1 ), np.clip( col + j, 0, size - 1 ) ] for i, j in ring ] )
		peak = np.maximum( h[ row, col ], soft[ row, col ] )
		core, edge = at( inner ), at( rim )
		for k in range( len( row ) ):
			tall = float( peak[ k ] )
			# (A wire, a pole or a crane is a spike with nothing beside it.)
			if ( core[ :, k ] > 0.45 * tall ).sum() < 3: continue
			# How steeply it falls away from its top: a fir's a cone, a maple's a dome.
			fall = ( tall - float( np.median( edge[ :, k ] ) ) ) / tall
			cone = min( 1, max( 0, ( fall * min( tall, 24 ) / 3 - 1.1 ) / 1.6 ) )
			out.append( [ round( lat[ k ], 6 ), round( lon[ k ], 6 ), round( tall, 1 ), round( cone, 2 ), round( float( away[ row[ k ], col[ k ] ] ) ) ] )
	with open( done + '.tmp', 'w' ) as f: json.dump( out, f, separators = ( ',', ':' ) )
	os.replace( done + '.tmp', done )
	return len( out )


if __name__ == '__main__':

	folder = os.path.expanduser( sys.argv[ 1 ] )
	lat0, lon0 = map( float, sys.argv[ 2 ].split( ',' ) )
	cos = math.cos( math.radians( lat0 ) )
	os.makedirs( f'{ folder }/trees', exist_ok = True )
	all_ = [ b for b in json.load( open( f'{ folder }/buildings.json' ) ) if not b.get( 'under' ) and WEST < b[ 'lon' ] < EAST and SOUTH < b[ 'lat' ] < NORTH ]
	flat = np.array( [ q for b in all_ for q in b[ 'ring' ] ] )
	xs, ys = transform( 'EPSG:4326', 'EPSG:3979', ( lon0 + np.degrees( flat[ :, 0 ] / ( R * cos ) ) ).tolist(), ( lat0 + np.degrees( flat[ :, 1 ] / R ) ).tolist() )
	xy, jobs, k = np.column_stack( [ xs, ys ] ), {}, 0
	for b in all_:
		ring = xy[ k:k + len( b[ 'ring' ] ) ]
		k += len( b[ 'ring' ] )
		# (In every block whose margin it's in, so no roof at an edge is taken for a tree.)
		for x in { int( ( ring[ :, 0 ].min() - MARGIN ) // BLOCK ), int( ( ring[ :, 0 ].max() + MARGIN ) // BLOCK ) }:
			for y in { int( ( ring[ :, 1 ].min() - MARGIN ) // BLOCK ), int( ( ring[ :, 1 ].max() + MARGIN ) // BLOCK ) }: jobs.setdefault( ( x * BLOCK, y * BLOCK ), [] ).append( ring )
	order = sorted( jobs, key = lambda q: - len( jobs[ q ] ) )
	if len( sys.argv ) > 3: order = order[ :int( sys.argv[ 3 ] ) ]
	print( len( all_ ), 'buildings in', len( order ), 'blocks', flush = True )
	n = 0
	with ProcessPoolExecutor( 3 ) as pool:
		for i, got in enumerate( pool.map( block, ( ( folder, *q, jobs[ q ] ) for q in order ) ) ):
			n += got
			if i % 10 == 0: print( i + 1, len( order ), n, flush = True )
	with open( f'{ folder }/trees.jsonl', 'w' ) as f:
		for q in order: f.write( open( f'{ folder }/trees/{ q[ 0 ] }_{ q[ 1 ] }.json' ).read() + '\n' )
	print( n, 'trees' )
