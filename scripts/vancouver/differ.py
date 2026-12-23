"""Where the game's city looks least like the photo: each building's colour in the photo next to its colour in the
game's picture from the same spot (scripts/new-york/beside.mjs, both cut with photos.py measure's map of who's where),
worst first, and a sheet of the pairs to look at.

  python3 scripts/vancouver/differ.py <beside.jpg> <name>.ids.npy <name>.seen.json <name>.pose.json out.jpg [how many]

(The studio's ground is flat, 12 m up: what stands on a hill in the photo is looked for that much lower in the game's.)
"""
import json
import math
import os
import sys

import numpy as np
from PIL import Image, ImageDraw

beside, ids, seen, pose, out = sys.argv[ 1:6 ]
many = int( sys.argv[ 6 ] ) if len( sys.argv ) > 6 else 40
pose = json.load( open( pose ) )
both = Image.open( beside ).convert( 'RGB' )
w, h = ( both.width - 6 ) // 2, both.height
photo, game = both.crop( ( 0, 0, w, h ) ), both.crop( ( w + 6, 0, w * 2 + 6, h ) )
who = np.load( ids )
who = np.asarray( Image.fromarray( who.astype( np.int32 ) ).resize( ( w, h ), Image.NEAREST ) )
a, b = np.asarray( photo ).astype( float ), np.asarray( game ).astype( float )
city = json.load( open( os.path.join( os.environ[ 'CITY_NEW_YORK' ], 'buildings.json' ) ) )
city = city[ 'buildings' ] if isinstance( city, dict ) else city
seen = json.load( open( seen ) )[ 'seen' ]
rows = { int( i ): city[ int( i ) ] for i in seen }
# Each building's pixels in both.
zoom = w / 2 / math.tan( math.radians( pose[ 'fov' ] / 2 ) )
pairs = []
for i in np.unique( who[ who >= 0 ] ):
	ys, xs = np.nonzero( who == i )
	if len( ys ) < 400 or int( i ) not in rows:
		continue
	down = int( round( ( ( rows[ int( i ) ].get( 'g' ) or 12 ) - 12 ) * zoom / seen[ str( int( i ) ) ][ 'far' ] ) )
	on = ys + down < h
	pairs.append( ( int( i ), ys[ on ], xs[ on ], down ) )
# (The photo's light against the game's: one factor for each colour, over everything both show.)
light = np.array( [ np.median( [ np.median( a[ ys, xs, c ] ) / np.median( b[ ys + d, xs, c ] ) for _, ys, xs, d in pairs ] ) for c in range( 3 ) ] )
print( 'the photo against the game, red green blue:', light.round( 2 ) )
found = []
for i, ys, xs, d in pairs:
	p, g = np.median( a[ ys, xs ], 0 ), np.median( b[ ys + d, xs ], 0 ) * light
	dark = ( p.mean() - g.mean() ) / 60
	hue = np.abs( ( p - p.mean() ) - ( g - g.mean() ) ).sum() / 40
	found.append( ( ( abs( dark ) + hue ) * len( ys ) ** 0.25, i, p, g, ( xs.min() - 6, xs.max() + 6, ys.min() - 6, ys.max() + 6 ), d ) )
found.sort( key = lambda f: - f[ 0 ] )
CW, CH = 300, 210
sheet = Image.new( 'RGB', ( CW * 6, CH * ( ( many + 5 ) // 6 ) ) )
draw = ImageDraw.Draw( sheet )
for n, ( score, i, p, g, ( x0, x1, y0, y1 ), d ) in enumerate( found[ :many ] ):
	for k, im in enumerate( ( photo, game ) ):
		cut = im.crop( ( x0, y0 + k * d, x1, y1 + k * d ) )
		s = min( ( CW / 2 - 4 ) / cut.width, ( CH - 16 ) / cut.height )
		sheet.paste( cut.resize( ( max( 1, int( cut.width * s ) ), max( 1, int( cut.height * s ) ) ) ), ( n % 6 * CW + k * CW // 2, n // 6 * CH + 14 ) )
	r = rows[ i ]
	draw.text( ( n % 6 * CW + 2, n // 6 * CH + 1 ), f'{ n + 1 } { ( r.get( "name" ) or "" )[ :26 ] } { r.get( "top" ) or 0:.0f} m', fill = 'white' )
	print( n + 1, r[ 'id' ], r.get( 'name' ), round( r[ 'lat' ], 5 ), round( r[ 'lon' ], 5 ), r.get( 'top' ), 'photo', p.astype( int ), 'game', g.astype( int ) )
sheet.save( out, quality = 90 )
