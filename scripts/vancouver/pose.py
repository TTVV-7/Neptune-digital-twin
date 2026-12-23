"""Where a photo was taken from, by a few things in it whose place is known: for a photo from a drone or a
spot nobody wrote down. Then photos.py line-up makes it exact.

    python3 scripts/vancouver/pose.py photo.jpg points.txt --from 49.272,-123.105,250 --heading 310 [--fov 66] [--wide 1920]

points.txt, a line each: x y lat,lon,height over the sea   (x and y in the photo as if it were --wide pixels wide)
"""

import argparse
import math
import os
import sys

import cv2
import numpy as np
from scipy.optimize import least_squares

sys.path.insert( 0, os.path.join( os.path.dirname( os.path.abspath( __file__ ) ), '../new-york' ) )
from photos import LAT, LON, R, metres, turn

a = argparse.ArgumentParser()
a.add_argument( 'photo' ); a.add_argument( 'points' ); a.add_argument( '--from', dest = 'at' ); a.add_argument( '--heading', type = float ); a.add_argument( '--fov', type = float, default = 66 ); a.add_argument( '--wide', type = float, default = 1920 ); a.add_argument( '--pitch', type = float, default = -8 )
o = a.parse_args()
H, W = cv2.imread( o.photo ).shape[ :2 ]
w, h = o.wide, H * o.wide / W
rows = [ l.split( '#' )[ 0 ].split() for l in open( o.points ) if l.split( '#' )[ 0 ].strip() ]
seen = np.array( [ [ float( r[ 0 ] ), float( r[ 1 ] ) ] for r in rows ] )
there = np.array( [ [ *metres( *map( float, r[ 2 ].split( ',' )[ :2 ] ) ), float( r[ 2 ].split( ',' )[ 2 ] ) ] for r in rows ] )


def shown( q ):

	c = ( there - q[ :3 ] ) @ turn( *q[ 3:6 ] ).T
	f = w / 2 / math.tan( math.radians( q[ 6 ] / 2 ) )
	return np.column_stack( [ c[ :, 0 ] / c[ :, 2 ] * f + w / 2, c[ :, 1 ] / c[ :, 2 ] * f + h / 2 ] )


lat, lon, up = map( float, o.at.split( ',' ) )
first = [ *metres( lat, lon ), up, o.heading, o.pitch, 0, o.fov ]
got = least_squares( lambda q: np.append( ( shown( q ) - seen ).ravel(), [ q[ 5 ] * 3, ( q[ 6 ] - o.fov ) * 0.3 ] ), first, loss = 'soft_l1', f_scale = 12, x_scale = [ 100, 100, 50, 5, 5, 2, 5 ] )
q = got.x
for r, s, t in zip( rows, seen, shown( q ) ): print( f'{ np.hypot( *( s - t ) ):6.1f} px off  ', *r[ :3 ], '->', t.round().astype( int ).tolist() )
print( f'--from { LAT + math.degrees( q[ 1 ] / R ):.6f},{ LON + math.degrees( q[ 0 ] / ( R * math.cos( math.radians( LAT ) ) ) ):.6f},{ q[ 2 ]:.0f} --heading { q[ 3 ] % 360:.2f} --pitch { q[ 4 ]:.2f} --fov { q[ 6 ]:.2f}   (roll { q[ 5 ]:.2f})' )
