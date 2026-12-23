"""Makes a drone photo's rough place (pose.py's) exact: tries places all round it, each with the way of pointing
that lays the map's outlines best over the photo's, and closes in on the best.

    python3 scripts/vancouver/search.py photo.jpg <rough>.pose.json <name> [--round 120,120,60] [--rough 5]

A drone's wide photo is often several stitched into a panorama: its uprights stand upright all over it. Say so with
--kind level (as far down the picture as down in degrees), cylinder or mercator; then pose.json has its kind,
and the photo makes plain photos of it for photos.py.

Writes <name>.pose.json and <name>.check.jpg, as photos.py line-up does.
"""

import argparse
import json
import math
import os
import sys
from concurrent.futures import ProcessPoolExecutor

import cv2
import numpy as np
from scipy.optimize import minimize

sys.path.insert( 0, os.path.join( os.path.dirname( os.path.abspath( __file__ ) ), '../new-york' ) )
import photos
from photos import City, directions, draw, edges, turn

W = 960


def maps_of( photo, blur ):

	img = cv2.imread( photo )
	img = cv2.resize( img, None, fx = W / img.shape[ 1 ], fy = W / img.shape[ 1 ], interpolation = cv2.INTER_AREA )
	layers = np.stack( [ cv2.GaussianBlur( l, ( 0, 0 ), blur ) for l in directions( img ) ] )
	return layers / layers.mean( ( 1, 2 ), keepdims = True )


def rays( city, eye, base, wide, size = 1700, kind = 'plain' ):

	m, f = turn( *base ), size / 2 / math.tan( math.radians( wide / 2 ) )
	tall = int( size * 0.8 )
	ids, depth = draw( city, eye, m, f, size, tall )
	e = edges( city, ids, depth )
	s = cv2.GaussianBlur( ( e > 1 ).astype( np.float32 ), ( 0, 0 ), 1.5 )
	gx, gy = cv2.Sobel( s, cv2.CV_32F, 1, 0 ), cv2.Sobel( s, cv2.CV_32F, 0, 1 )
	soft = lambda q: cv2.GaussianBlur( q, ( 0, 0 ), 2 )
	way = 0.5 * np.arctan2( 2 * soft( gx * gy ), soft( gx ** 2 ) - soft( gy ** 2 ) )
	j, i = np.nonzero( e > 1 )
	# (As many from near as from far: a far town is all edges, and says little of where the photo was taken.)
	far = depth[ j, i ]
	order = np.argsort( far )
	dice = np.random.default_rng( 1 )
	keep = np.concatenate( [ dice.permutation( part )[ :5000 ] for part in np.array_split( order[ np.isfinite( far[ order ] ) ], 5 ) ] )
	i, j = i[ keep ], j[ keep ]
	run = way[ j, i ]
	v = np.stack( [ ( i + 0.5 - size / 2 ) / f, ( j + 0.5 - tall / 2 ) / f, np.ones( len( i ) ) ], 1 )
	dirs = ( v / np.linalg.norm( v, axis = 1, keepdims = True ) ) @ m
	if kind != 'plain':
		# (The way an edge runs in the panorama: its two ends, shown there.)
		q = ( *base[ :2 ], 0, wide )
		# (`way` is across the edge, as the photo's: turned a quarter, run along it, and back.)
		along = run + np.pi / 2
		ends = [ shown( ( v + np.column_stack( [ np.cos( along ) * k, np.sin( along ) * k, 0 * run ] ) ) @ m, q, 1000, 800, kind ) for k in ( -0.002, 0.002 ) ]
		run = np.arctan2( ends[ 1 ][ 1 ] - ends[ 0 ][ 1 ], ends[ 1 ][ 0 ] - ends[ 0 ][ 0 ] ) - np.pi / 2
	return dirs, run % np.pi


def down( tan, kind ):

	return np.arctan( tan ) if kind == 'level' else tan if kind == 'cylinder' else np.arcsinh( tan )


def shown( dirs, q, w, h, kind ):

	"""Directions (east, north, up) as pixels, and which of them are ahead. For a panorama q is its middle's heading, its middle's height as an angle, its tilt, and how many degrees wide it is."""
	if kind == 'plain':
		c = dirs @ turn( *q[ :3 ] ).T
		f = w / 2 / math.tan( math.radians( q[ 3 ] / 2 ) )
		ok = c[ :, 2 ] > 0.1
		z = np.where( ok, c[ :, 2 ], 1 )
		return c[ :, 0 ] / z * f + w / 2, c[ :, 1 ] / z * f + h / 2, ok
	az = ( np.degrees( np.arctan2( dirs[ :, 0 ], dirs[ :, 1 ] ) ) - q[ 0 ] + 180 ) % 360 - 180
	f = w / math.radians( q[ 3 ] )
	x, y = np.radians( az ) * f, ( down( math.tan( math.radians( q[ 1 ] ) ), kind ) - down( dirs[ :, 2 ] / np.hypot( dirs[ :, 0 ], dirs[ :, 1 ] ), kind ) ) * f
	c, s = math.cos( math.radians( q[ 2 ] ) ), math.sin( math.radians( q[ 2 ] ) )
	return x * c + y * s + w / 2, y * c - x * s + h / 2, np.abs( az ) < 80


def score( maps, dirs, way, q, roll0, kind = 'plain' ):

	h = maps.shape[ 1 ]
	x, y, ok = shown( dirs, q, W, h, kind )
	x, y = x[ ok ], y[ ok ]
	inside = ( x > 3 ) & ( x < W - 4 ) & ( y > 3 ) & ( y < h - 4 )
	if inside.sum() < 3000: return 0
	k = np.round( ( way[ ok ][ inside ] + math.radians( q[ 2 ] - roll0 ) ) / ( np.pi / 4 ) ).astype( int ) % 4
	return float( maps[ k, y[ inside ].astype( int ), x[ inside ].astype( int ) ].mean() )


def tried( job ):

	photo, eye, q, blur, kind = job
	global KEPT, CITY
	if 'KEPT' not in globals() or KEPT[ 0 ] != blur: KEPT = ( blur, maps_of( photo, blur ) )
	eye, q = np.array( eye, float ), np.array( q, float )
	# (Its walls are the ones seen from about here: near enough for all the places tried.)
	if 'CITY' not in globals(): CITY = City( eye )
	city = CITY
	for _ in range( 1 if blur > 3 else 2 ):
		dirs, way = rays( city, eye, tuple( q[ :3 ] ), min( 110, q[ 3 ] * 1.2 ), kind = kind )
		r = minimize( lambda v: - score( KEPT[ 1 ], dirs, way, v, q[ 2 ], kind ), q, method = 'Nelder-Mead', options = dict( initial_simplex = q + np.vstack( [ np.zeros( 4 ), np.diag( np.array( [ 0.5, 0.5, 0.4, 0.7 ] ) * blur / 3 ) ] ), xatol = 0.003, fatol = 1e-5, maxiter = 220 ) )
		q = r.x
	return - r.fun, eye.tolist(), q.tolist()


if __name__ == '__main__':

	a = argparse.ArgumentParser()
	a.add_argument( 'photo' ); a.add_argument( 'pose' ); a.add_argument( 'name' ); a.add_argument( '--round', default = '120,120,60' ); a.add_argument( '--rough', type = float, default = 5 ); a.add_argument( '--kind', default = 'plain' ); a.add_argument( '--quick', action = 'store_true' )
	o = a.parse_args()
	p = json.load( open( o.pose ) )
	eye, q = np.array( p[ 'eye' ], float ), [ p[ 'heading' ], p[ 'pitch' ], p[ 'roll' ], p[ 'fov' ] ]
	wide = np.array( [ float( v ) for v in o.round.split( ',' ) ] )
	aim = eye + np.array( [ math.sin( math.radians( q[ 0 ] ) ), math.cos( math.radians( q[ 0 ] ) ), 0 ] ) * 1100
	def pointed( e ):
		# (Moved a little, it points at the same thing.)
		return [ math.degrees( math.atan2( aim[ 0 ] - e[ 0 ], aim[ 1 ] - e[ 1 ] ) ), q[ 1 ] - math.degrees( ( e[ 2 ] - eye[ 2 ] ) / 1100 ), q[ 2 ], q[ 3 ] ]
	with ProcessPoolExecutor( 4 ) as pool:
		grid = [ eye + wide * [ x, y, z ] for x in ( -1, -0.5, 0, 0.5, 1 ) for y in ( -1, -0.5, 0, 0.5, 1 ) for z in ( -1, 0, 1 ) ]
		best = sorted( pool.map( tried, [ ( o.photo, e.tolist(), pointed( e ), o.rough, o.kind ) for e in grid ] ), reverse = True )
		for s, e, v in best[ :5 ]: print( round( s, 4 ), np.round( e ).astype( int ).tolist(), np.round( v, 2 ).tolist(), flush = True )
		if o.quick: sys.exit()
		step = wide / 4
		for blur in ( o.rough, 3, 2, 1.4, 1.2 ):
			now = best[ :3 if blur == o.rough else 2 if blur == 3 else 1 ]
			near = [ ( o.photo, ( np.array( e ) + step * d ).tolist(), v, blur, o.kind ) for _, e, v in now for d in ( ( 0, 0, 0 ), ( 1, 0, 0 ), ( -1, 0, 0 ), ( 0, 1, 0 ), ( 0, -1, 0 ), ( 0, 0, 1 ), ( 0, 0, -1 ), ( 1, 1, 0 ), ( -1, -1, 0 ), ( 1, -1, 0 ), ( -1, 1, 0 ), ( 0.5, 0, 0.5 ), ( -0.5, 0, -0.5 ), ( 0, 0.5, 0.5 ), ( 0, -0.5, -0.5 ) ) ]
			for _ in range( 6 ):
				best = sorted( pool.map( tried, near ), reverse = True )
				top = best[ 0 ]
				here = [ ( o.photo, ( np.array( top[ 1 ] ) + step * d ).tolist(), top[ 2 ], blur, o.kind ) for d in ( ( 0, 0, 0 ), ( 1, 0, 0 ), ( -1, 0, 0 ), ( 0, 1, 0 ), ( 0, -1, 0 ), ( 0, 0, 1 ), ( 0, 0, -1 ), ( 1, 1, 0 ), ( -1, -1, 0 ), ( 1, -1, 0 ), ( -1, 1, 0 ) ) ]
				if top[ 1 ] == near[ 0 ][ 1 ]: break
				near = here
			print( blur, round( best[ 0 ][ 0 ], 4 ), np.round( best[ 0 ][ 1 ], 1 ).tolist(), np.round( best[ 0 ][ 2 ], 2 ).tolist(), flush = True )
			step = step / 2.2
	s, e, v = best[ 0 ]
	eye, v = np.array( e ), np.array( v )
	photo = cv2.imread( o.photo )
	maps, city = maps_of( o.photo, 1.2 ), City( eye )
	dirs, way = rays( city, eye, tuple( v[ :3 ] ), min( 110, v[ 3 ] * 1.2 ), kind = o.kind )
	beside = max( score( maps, dirs, way, v + np.array( d ), v[ 2 ], o.kind ) for d in ( ( 1.5, 0, 0, 0 ), ( -1.5, 0, 0, 0 ), ( 0, 1.5, 0, 0 ), ( 0, -1.5, 0, 0 ) ) )
	pose = dict( photo = os.path.basename( o.photo ), size = [ photo.shape[ 1 ], photo.shape[ 0 ] ], eye = eye.round( 2 ).tolist(), heading = round( v[ 0 ] % 360, 3 ), pitch = round( v[ 1 ], 3 ), roll = round( v[ 2 ], 3 ), fov = round( v[ 3 ], 3 ), fit = round( score( maps, dirs, way, v, v[ 2 ], o.kind ), 3 ), beside = round( beside, 3 ), **( dict( kind = o.kind ) if o.kind != 'plain' else {} ) )
	json.dump( pose, open( f'{ o.name }.pose.json', 'w' ) )
	print( json.dumps( pose ) )
	show = cv2.resize( photo, ( 1920, round( photo.shape[ 0 ] * 1920 / photo.shape[ 1 ] ) ), interpolation = cv2.INTER_AREA )
	if o.kind == 'plain':
		ids, depth = draw( city, eye, turn( *v[ :3 ] ), 960 / math.tan( math.radians( v[ 3 ] / 2 ) ), 1920, show.shape[ 0 ] )
		show[ edges( city, ids, depth ) > 1 ] = ( 0, 0, 255 )
	else:
		m, size, tall = turn( *v[ :3 ] ), 3400, 2700
		f = size / 2 / math.tan( math.radians( 55 ) )
		ids, depth = draw( city, eye, m, f, size, tall )
		j, i = np.nonzero( edges( city, ids, depth ) > 1 )
		x, y, ok = shown( np.stack( [ ( i + 0.5 - size / 2 ) / f, ( j + 0.5 - tall / 2 ) / f, np.ones( len( i ) ) ], 1 ) @ m, v, 1920, show.shape[ 0 ], o.kind )
		ok &= ( x >= 0 ) & ( x < 1920 ) & ( y >= 0 ) & ( y < show.shape[ 0 ] )
		show[ y[ ok ].astype( int ), x[ ok ].astype( int ) ] = ( 0, 0, 255 )
	cv2.imwrite( f'{ o.name }.check.jpg', show, [ cv2.IMWRITE_JPEG_QUALITY, 80 ] )
