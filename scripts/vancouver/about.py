"""What the city's records and the lidar say about one building, and its height map as shape.mjs measures it:
x metres ahead along its heading, z metres to the right of that, round its own spot (outline.mjs's).

    . ~/.cache/vancouver/env.sh; python3 scripts/vancouver/about.py "<name, id or lat,lon>" [heading] [--reach 60] [--out x.png]

Prints outline.mjs's answer, the record (year, zone, what facts.py takes it for) and the laser's levels, and
draws the heights over the ground: colours by height, a line every 10 m, numbers in metres. (HRDEM is from
2016 to 2022 by area: a tower built since isn't in it.)
"""

import json
import math
import os
import re
import subprocess
import sys

import numpy as np
import rasterio
from matplotlib import pyplot as plt
from rasterio.warp import transform
from rasterio.windows import Window
from scipy import ndimage

from measure import BASE, ENV, R

args = sys.argv[ 1: ]
def option( name, other ):
	if name not in args: return other
	i = args.index( name )
	args.pop( i )
	return args.pop( i )
reach, out = float( option( '--reach', 0 ) ), option( '--out', 'about.png' )
here = os.path.dirname( os.path.abspath( __file__ ) )
said = subprocess.run( [ 'node', f'{ here }/../new-york/outline.mjs', *args ], capture_output = True, text = True ).stdout
print( said )
if 'id ' not in said: sys.exit( 1 )
id_ = re.search( r'id (\S+)', said ).group( 1 )
lat, lon = map( float, re.search( r'at: \[ ([\d.-]+),([\d.-]+)', said ).groups() )
heading = float( re.search( r'heading: ([\d.]+)', said ).group( 1 ) )
outline = np.array( json.loads( re.search( r'^outline (.*)$', said, re.M ).group( 1 ) ) )
metro = os.path.expanduser( '~/.cache/vancouver-metro' )
fact = next( ( json.loads( l ) for l in subprocess.run( [ 'grep', '-F', id_, f'{ metro }/facts.jsonl' ], capture_output = True, text = True ).stdout.splitlines() ), None )
if fact: print( 'record:', { k: fact[ k ] for k in ( 'kind', 'year', 'zone', 'units', 'h' ) } )
reach = reach or float( np.abs( outline ).max() ) + 14
cell = 0.5
axis = np.arange( -reach, reach + cell, cell )
X, Z = np.meshgrid( axis, axis )
s, c = math.sin( math.radians( heading ) ), math.cos( math.radians( heading ) )
E, N = X * s + Z * c, X * c - Z * s
los, las = lon + np.degrees( E / ( R * math.cos( math.radians( lat ) ) ) ), lat + np.degrees( N / R )
with rasterio.Env( **ENV ):
	got = []
	for kind in ( 'dtm', 'dsm' ):
		with rasterio.open( f'{ BASE }{ kind }.tif' ) as src:
			px, py = transform( 'EPSG:4326', src.crs, los.ravel().tolist(), las.ravel().tolist() )
			px, py = np.array( px ), np.array( py )
			r0, c0 = src.index( px.min() - 3, py.max() + 3 )
			r1, c1 = src.index( px.max() + 3, py.min() - 3 )
			a = src.read( 1, window = Window( c0, r0, c1 - c0, r1 - r0 ) ).astype( float )
			a[ ( a < -500 ) | ( a > 5000 ) ] = np.nan
			x0, y0 = src.xy( r0, c0 )
			got.append( ndimage.map_coordinates( a, [ y0 - py, px - x0 ], order = 1, mode = 'nearest' ).reshape( X.shape ) )
ground = np.nanmedian( got[ 0 ] )
h = got[ 1 ] - ground
print( f'ground { ground:.0f} m above the sea; highest { np.nanmax( h ):.1f} m over it' )
high = max( 12, float( np.nanpercentile( h, 99.8 ) ) )
fig, ax = plt.subplots( figsize = ( 11, 10 ) )
im = ax.imshow( h, extent = [ -reach, reach, reach, -reach ], cmap = 'turbo', vmin = 0, vmax = high )
ax.contour( X, Z, ndimage.gaussian_filter( h, 1 ), levels = np.arange( 10, high, 10 ), colors = 'k', linewidths = 0.3 )
ring = np.vstack( [ outline, outline[ :1 ] ] )
ax.plot( ring[ :, 0 ], ring[ :, 1 ], 'w-', lw = 2 )
step = max( 4, round( reach / 9 ) )
for z in np.arange( -math.floor( reach / step ) * step, reach, step ):
	for x in np.arange( -math.floor( reach / step ) * step, reach, step ):
		v = h[ int( ( z + reach ) / cell ), int( ( x + reach ) / cell ) ]
		ax.text( x, z, f'{ v:.0f}', ha = 'center', va = 'center', fontsize = 7, color = 'white' if v < high * 0.25 or v > high * 0.8 else 'black' )
ax.set_xlabel( f'x: metres ahead ({ heading } degrees)' )
ax.set_ylabel( f'z: metres right ({ ( heading + 90 ) % 360:.1f} degrees)' )
ax.set_xticks( np.arange( -math.floor( reach / 10 ) * 10, reach, 10 ) )
ax.set_yticks( np.arange( -math.floor( reach / 10 ) * 10, reach, 10 ) )
ax.grid( alpha = 0.25 )
fig.colorbar( im, label = 'metres over the ground' )
fig.savefig( out, dpi = 75, bbox_inches = 'tight' )
print( out )
