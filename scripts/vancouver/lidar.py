"""Fetch the lidar for World Drive Build's Vancouver: Natural Resources Canada's HRDEM mosaic (1 m,
Open Government Licence - Canada), its bare earth (DTM) and its surface (DSM: roofs, trees, decks),
resampled to the tiles' frame (frame.py) a block at a time and kept in <work>/lidar.

    python scripts/vancouver/lidar.py <work folder>

<work>/lidar/<i>_<j>.npz: dtm and dsm, float32 540 x 540, 1 m cells, rows from the north; the tile
with MARGIN m round it. NaN where there's none (open water).
"""

import os
import sys
from concurrent.futures import ProcessPoolExecutor

import numpy as np
from frame import MX, MY, TILE, lonlat, tile_range

BASE = 'https://canelevation-dem.s3.ca-central-1.amazonaws.com/hrdem-mosaic-1m/2_3-mosaic-1m-'
MARGIN = 20
BLOCK = 4  # tiles a side fetched at once
SIZE = TILE + 2 * MARGIN


def fetch( job ):

	work, bi, bj = job
	import rasterio
	from rasterio.enums import Resampling
	from rasterio.transform import from_origin
	from rasterio.vrt import WarpedVRT
	want = [ ( i, j ) for i in range( bi, bi + BLOCK ) for j in range( bj, bj + BLOCK ) ]
	if all( os.path.exists( f'{ work }/lidar/{ i }_{ j }.npz' ) for i, j in want ):
		return 0
	size = BLOCK * TILE + 2 * MARGIN
	west, north = lonlat( bi * TILE - MARGIN, ( bj + BLOCK ) * TILE + MARGIN )
	got = {}
	env = dict( GDAL_DISABLE_READDIR_ON_OPEN = 'EMPTY_DIR', GDAL_HTTP_MAX_RETRY = 6, GDAL_HTTP_RETRY_DELAY = 2, GDAL_HTTP_MULTIPLEX = 'NO', GDAL_CACHEMAX = 512 )
	with rasterio.Env( **env ):
		for kind in ( 'dtm', 'dsm' ):
			with rasterio.open( f'{ BASE }{ kind }.tif' ) as src, WarpedVRT( src, crs = 'EPSG:4326', transform = from_origin( west, north, 1 / MX, 1 / MY ), width = size, height = size, resampling = Resampling.bilinear, src_nodata = src.nodata, nodata = -9999, dtype = 'float32' ) as vrt:
				a = vrt.read( 1 )
				a[ ( a < -500 ) | ( a > 5000 ) ] = np.nan
				got[ kind ] = a
	for i, j in want:
		c, r = ( i - bi ) * TILE, ( bj + BLOCK - 1 - j ) * TILE
		cut = { k: v[ r:r + SIZE, c:c + SIZE ] for k, v in got.items() }
		tmp = f'{ work }/lidar/{ i }_{ j }.tmp.npz'
		np.savez_compressed( tmp, **{ k: np.round( v, 2 ) for k, v in cut.items() } )
		os.replace( tmp, f'{ work }/lidar/{ i }_{ j }.npz' )
	return len( want )


if __name__ == '__main__':

	work = sys.argv[ 1 ]
	os.makedirs( f'{ work }/lidar', exist_ok = True )
	i0, j0, i1, j1 = tile_range()
	blocks = [ ( work, i, j ) for i in range( i0, i1 + 1, BLOCK ) for j in range( j0, j1 + 1, BLOCK ) ]
	# The middle of Vancouver first.
	blocks.sort( key = lambda b: ( b[ 1 ] + 1 ) ** 2 + ( b[ 2 ] - 3 ) ** 2 )
	with ProcessPoolExecutor( 6 ) as pool:
		for n, k in enumerate( pool.map( fetch, blocks ) ):
			print( n + 1, len( blocks ), k, flush = True )
