#!/usr/bin/env python3
"""
Works out which building is where in a wide photo of the city taken from a known spot, so that
each one's colours can be measured and each one can be looked at:

  python3 scripts/new-york/photos.py line-up photo.jpg --from 40.74844,-73.98566,388 --heading 0 [--fov 66] [--name esb-000]
      finds which way the camera pointed (its heading is a guess to start from) by laying the map's
      outlines over the photo's, and writes <name>.pose.json and a check picture, <name>.check.jpg
  python3 scripts/new-york/photos.py measure photo.jpg <name>.pose.json [--name ...]
      writes <name>.seen.json: every building seen well enough, how big, and its walls' colours

  python3 scripts/new-york/photos.py sheets '<folder>/*.seen.json' <out folder>
      cuts every building out of the photo it's best seen in, twelve to a sheet, with what was measured

  python3 scripts/new-york/photos.py colours '<folder>/*.seen.json' <sheets folder> --name looks/colours.json
      the rest, too small to be on a sheet: only the colour of their walls
  python3 scripts/new-york/photos.py crop '<folder>/*.seen.json' "Chrysler Building" --name chrysler.jpg
      one building cut out of the photos

It needs dump.mjs's and ground.mjs's file, and numpy, opencv, scipy, numba and mapbox_earcut. The photos are only looked at:
nothing of them goes into the game but what's measured here and what's seen in them.
"""
import argparse, glob, json, math, os, sys
import numpy as np, cv2, numba as nb, mapbox_earcut as earcut
from scipy.optimize import minimize

HOME = os.environ.get( 'CITY_NEW_YORK', os.path.expanduser( '~/.cache/new-york' ) )
LAT, LON = map( float, os.environ.get( 'CITY_SPOT', '40.745,-73.985' ).split( ',' ) )  # (dump.mjs's spot.)
R = 6371008.8


def metres( lat, lon ):

	return ( math.radians( lon - LON ) * R * math.cos( math.radians( LAT ) ), math.radians( lat - LAT ) * R )


class City:

	"""Every building as triangles: tri (n,3,3) east, north, up; piece (n) which piece; and pieces: [ building, wall's facing or None for a roof ]."""

	def __init__( self, eye, reach = 6000, skip = 40 ):

		self.buildings = json.load( open( os.path.join( HOME, 'buildings.json' ) ) )
		tri, face, self.faces = [], [], []
		for i, b in enumerate( self.buildings ):
			d = math.hypot( b[ 'e' ] - eye[ 0 ], b[ 'n' ] - eye[ 1 ] )
			if b.get( 'under' ) or d > reach or d < skip or ( d > 2500 and ( b.get( 'top' ) or 8 ) < 25 and b[ 'area' ] < 300 ):
				continue
			g = b.get( 'g', 0 )
			solids = [ ( p[ 'ring' ], p.get( 'min' ) or 0, p.get( 'h' ) or 0 ) for p in b.get( 'parts' ) or [] ]
			if not solids or min( s[ 1 ] for s in solids ) > 5:
				solids.append( ( b[ 'ring' ], 0, ( b.get( 'h' ) or 10 ) if not solids else min( s[ 1 ] for s in solids ) ) )
			for ring, low, high in solids:
				if high <= low or len( ring ) < 3:
					continue
				ring = np.array( ring, np.float64 )
				area = np.sum( ring[ :, 0 ] * np.roll( ring[ :, 1 ], - 1 ) - np.roll( ring[ :, 0 ], - 1 ) * ring[ :, 1 ] )
				if area < 0:
					ring = ring[ ::-1 ]
				for a, q in zip( ring, np.roll( ring, - 1, 0 ) ):
					if ( q[ 1 ] - a[ 1 ] ) * ( eye[ 0 ] - a[ 0 ] ) - ( q[ 0 ] - a[ 0 ] ) * ( eye[ 1 ] - a[ 1 ] ) <= 0:
						continue
					k = len( self.faces )
					self.faces.append( ( i, math.degrees( math.atan2( q[ 1 ] - a[ 1 ], - ( q[ 0 ] - a[ 0 ] ) ) ) % 360, math.hypot( *( q - a ) ) ) )
					A, B, C, D = ( *a, g + low ), ( *q, g + low ), ( *q, g + high ), ( *a, g + high )
					tri += [ ( A, B, C ), ( A, C, D ) ]
					face += [ k, k ]
				if g + high < eye[ 2 ]:
					k = len( self.faces )
					self.faces.append( ( i, None, 0 ) )
					for t in earcut.triangulate_float64( ring, np.array( [ len( ring ) ], np.uint32 ) ).reshape( - 1, 3 ):
						tri.append( tuple( ( *ring[ j ], g + high ) for j in t ) )
						face.append( k )
		self.tri, self.face = np.array( tri, np.float64 ), np.array( face, np.int32 )
		self.owner = np.array( [ f[ 0 ] for f in self.faces ], np.int32 )


def turn( heading, pitch, roll ):

	"""East, north, up to right, down, ahead."""
	h, p, r = np.radians( [ heading, pitch, roll ] )
	ahead = np.array( [ math.sin( h ) * math.cos( p ), math.cos( h ) * math.cos( p ), math.sin( p ) ] )
	right = np.array( [ math.cos( h ), - math.sin( h ), 0 ] )
	down = np.cross( ahead, right )
	return np.stack( [ right * math.cos( r ) + down * math.sin( r ), down * math.cos( r ) - right * math.sin( r ), ahead ] )


@nb.njit( cache = True )
def fill( tri, face, f, w, h, depth, ids ):

	near = 2.0
	for t in range( len( tri ) ):
		# Cut off what's behind the camera, then its one or two triangles.
		pts = np.empty( ( 4, 3 ) )
		n = 0
		for i in range( 3 ):
			a, b = tri[ t, i ], tri[ t, ( i + 1 ) % 3 ]
			if a[ 2 ] >= near:
				pts[ n ] = a
				n += 1
			if ( a[ 2 ] >= near ) != ( b[ 2 ] >= near ):
				pts[ n ] = a + ( b - a ) * ( near - a[ 2 ] ) / ( b[ 2 ] - a[ 2 ] )
				n += 1
		for k in range( 1, n - 1 ):
			p = ( pts[ 0 ], pts[ k ], pts[ k + 1 ] )
			x = np.array( [ q[ 0 ] / q[ 2 ] * f + w / 2 for q in p ] )
			y = np.array( [ q[ 1 ] / q[ 2 ] * f + h / 2 for q in p ] )
			z = np.array( [ 1 / q[ 2 ] for q in p ] )
			area = ( x[ 1 ] - x[ 0 ] ) * ( y[ 2 ] - y[ 0 ] ) - ( x[ 2 ] - x[ 0 ] ) * ( y[ 1 ] - y[ 0 ] )
			if abs( area ) < 1e-9:
				continue
			for j in range( max( 0, int( math.ceil( y.min() - 0.5 ) ) ), min( h - 1, int( math.floor( y.max() - 0.5 ) ) ) + 1 ):
				for i in range( max( 0, int( math.ceil( x.min() - 0.5 ) ) ), min( w - 1, int( math.floor( x.max() - 0.5 ) ) ) + 1 ):
					u, v = i + 0.5, j + 0.5
					a = ( ( x[ 1 ] - u ) * ( y[ 2 ] - v ) - ( x[ 2 ] - u ) * ( y[ 1 ] - v ) ) / area
					b = ( ( x[ 2 ] - u ) * ( y[ 0 ] - v ) - ( x[ 0 ] - u ) * ( y[ 2 ] - v ) ) / area
					c = 1 - a - b
					if a < - 1e-9 or b < - 1e-9 or c < - 1e-9:
						continue
					d = a * z[ 0 ] + b * z[ 1 ] + c * z[ 2 ]
					if d > depth[ j, i ]:
						depth[ j, i ] = d
						ids[ j, i ] = face[ t ]


def draw( city, eye, m, f, w, h ):

	"""Which face is at each pixel (-1 none), and 1 / its distance ahead."""
	depth, ids = np.zeros( ( h, w ) ), np.full( ( h, w ), - 1, np.int32 )
	fill( ( city.tri - eye ) @ m.T, city.face, f, w, h, depth, ids )
	return ids, depth


def edges( city, ids, depth ):

	"""Where one building ends and another (or a wall and a roof) begins: pixels, and which way each edge runs."""
	own = np.where( ids < 0, - 1, city.owner[ ids ] )
	out = np.zeros( ids.shape, np.uint8 )
	for axis in ( 0, 1 ):
		a, b = np.roll( ids, 1, axis ), np.roll( own, 1, axis )
		out |= ( ( b != own ) * 2 | ( a != ids ) ).astype( np.uint8 )
	out[ :2 ] = out[ :, :2 ] = out[ -2: ] = out[ :, -2: ] = 0
	return out


def directions( img ):

	"""How strong a photo's edges are, in 4 directions they can run."""
	g = cv2.GaussianBlur( cv2.cvtColor( img, cv2.COLOR_BGR2GRAY ), ( 0, 0 ), 1.0 ).astype( np.float32 )
	gx, gy = cv2.Sobel( g, cv2.CV_32F, 1, 0 ), cv2.Sobel( g, cv2.CV_32F, 0, 1 )
	mag, ang = np.hypot( gx, gy ), np.arctan2( gy, gx ) % np.pi
	mag = mag / ( cv2.GaussianBlur( mag, ( 0, 0 ), 25 ) + 12 )
	return np.stack( [ np.minimum( mag, 3 ) * np.maximum( 0, np.cos( 2 * ( ang - k * np.pi / 4 ) ) ) for k in range( 4 ) ] )


def line_up( photo, at, heading, fov, name, pitches = ( - 32, 2 ), spread = 9, step = 4.0, move = 0 ):

	full = cv2.imread( photo )
	scale = 960 / full.shape[ 1 ]
	img = cv2.resize( full, None, fx = scale, fy = scale, interpolation = cv2.INTER_AREA )
	h, w = img.shape[ :2 ]
	layers = directions( img )
	lat, lon, up = at
	east, north = metres( lat, lon )
	head = math.radians( heading )
	# (Taken from the rail, a few metres from the middle.)
	eye = np.array( [ east + step * math.sin( head ), north + step * math.cos( head ), up ] )
	city = City( eye )

	def rays( base, wide, size ):

		"""The city's edges as directions, and which way each runs, as seen round one way of pointing."""
		m, f = turn( *base ), size / 2 / math.tan( math.radians( wide / 2 ) )
		tall = int( size * 0.95 )
		ids, depth = draw( city, eye, m, f, size, tall )
		e = edges( city, ids, depth )
		s = cv2.GaussianBlur( ( e > 1 ).astype( np.float32 ), ( 0, 0 ), 1.5 )
		ang = np.arctan2( cv2.Sobel( s, cv2.CV_32F, 0, 1, ksize = 5 ), cv2.Sobel( s, cv2.CV_32F, 1, 0, ksize = 5 ) )
		j, i = np.nonzero( e > 1 )
		# (Which way an edge runs, from the shape of what's round it.)
		xx = cv2.GaussianBlur( cv2.Sobel( s, cv2.CV_32F, 1, 0 ) ** 2, ( 0, 0 ), 2 ); yy = cv2.GaussianBlur( cv2.Sobel( s, cv2.CV_32F, 0, 1 ) ** 2, ( 0, 0 ), 2 )
		xy = cv2.GaussianBlur( cv2.Sobel( s, cv2.CV_32F, 1, 0 ) * cv2.Sobel( s, cv2.CV_32F, 0, 1 ), ( 0, 0 ), 2 )
		way = 0.5 * np.arctan2( 2 * xy, xx - yy )
		del ang
		keep = np.random.default_rng( 1 ).permutation( len( i ) )[ :24000 ]
		i, j = i[ keep ], j[ keep ]
		v = np.stack( [ ( i + 0.5 - size / 2 ) / f, ( j + 0.5 - tall / 2 ) / f, np.ones( len( i ) ) ], 1 )
		return ( v / np.linalg.norm( v, axis = 1, keepdims = True ) ) @ m, way[ j, i ] % np.pi, depth[ j, i ]

	def scorer( blur ):

		maps = np.stack( [ cv2.GaussianBlur( l, ( 0, 0 ), blur ) for l in layers ] ) if blur else layers
		mean = maps.mean( ( 1, 2 ) )
		def score( dirs, way, q ):

			c = dirs @ turn( *q[ :3 ] ).T
			f = w / 2 / math.tan( math.radians( q[ 3 ] / 2 ) )
			ok = c[ :, 2 ] > 0.1
			x, y = c[ ok, 0 ] / c[ ok, 2 ] * f + w / 2, c[ ok, 1 ] / c[ ok, 2 ] * f + h / 2
			inside = ( x > 3 ) & ( x < w - 4 ) & ( y > 3 ) & ( y < h - 4 )
			if inside.sum() < 500:
				return 0
			k = ( np.round( ( way[ ok ][ inside ] + math.radians( q[ 2 ] - base[ 2 ] ) ) / ( np.pi / 4 ) ).astype( int ) ) % 4
			return float( ( maps[ k, y[ inside ].astype( int ), x[ inside ].astype( int ) ] / mean[ k ] ).mean() )
		return score

	# (A long lens is searched, and drawn, in proportion.)
	zoom = min( 1, fov / 62 )
	pace = 0.8 * zoom
	base = ( heading, sum( pitches ) / 2, 0 )
	dirs, way, _ = rays( base, min( 110, fov * 1.1 + 2 * spread + 4 ), 1500 )
	coarse = scorer( 7 )
	sub = slice( 0, 7000 )
	best = max( ( coarse( dirs[ sub ], way[ sub ], ( heading + a, p, 0, v ) ), heading + a, p, v ) for a in np.arange( - spread, spread + 0.1, pace ) for p in np.arange( *pitches, pace ) for v in ( fov - 2 * zoom, fov, fov + 2 * zoom ) )
	q = np.array( [ best[ 1 ], best[ 2 ], 0, best[ 3 ] ] )
	for blur in ( 5, 2.5, 1.2 ):
		base = tuple( q[ :3 ] )
		dirs, way, _ = rays( base, min( 84, fov * 1.35 ), 1700 )
		s = scorer( blur )
		q = minimize( lambda v: - s( dirs, way, v ), q, method = 'Nelder-Mead', options = dict( initial_simplex = q + np.vstack( [ np.zeros( 4 ), np.diag( np.array( [ 0.4 * zoom, 0.4 * zoom, 0.4, 0.6 * zoom ] ) * blur / 2 ) ] ), xatol = 0.002, fatol = 1e-5, maxiter = 400 ) ).x
	# (Where it was taken from is only roughly known: a few metres either way, by how the nearest buildings sit against the far ones.)
	sharp = scorer( 1.2 )
	def fitted( e, q0 ):

		nonlocal eye, city
		eye, city = e, City( e )
		dirs, way, _ = rays( tuple( q0[ :3 ] ), min( 84, fov * 1.35 ), 1700 )
		r = minimize( lambda v: - soft( dirs, way, v ), q0, method = 'Nelder-Mead', options = dict( initial_simplex = q0 + np.vstack( [ np.zeros( 4 ), np.diag( [ 0.2 * zoom, 0.2 * zoom, 0.2, 0.3 * zoom ] ) ] ), xatol = 0.003, fatol = 1e-5, maxiter = 160 ) )
		return - r.fun, r.x

	soft, first = scorer( 2 ), eye
	have, q = fitted( first, q )
	at_, sideways, ahead = first, np.array( [ math.cos( head ), - math.sin( head ), 0 ] ), np.array( [ math.sin( head ), math.cos( head ), 0 ] )
	for size in ( ( 9, 4, 1.5 ) if move else () ):
		for way_ in ( sideways, ahead, np.array( [ 0, 0, 0.6 ] ) ):
			for sign in ( 1, - 1 ):
				while np.linalg.norm( at_ + way_ * size * sign - first ) <= move:
					s_, q_ = fitted( at_ + way_ * size * sign, q )
					if s_ <= have + 1e-4:
						break
					have, q, at_ = s_, q_, at_ + way_ * size * sign
	have, q = fitted( at_, q )
	base = tuple( q[ :3 ] )
	dirs, way, _ = rays( base, min( 84, fov * 1.35 ), 1700 )
	got = sharp( dirs, way, q )
	near = [ sharp( dirs, way, q + np.array( d ) ) for d in np.array( ( ( 1.5, 0, 0, 0 ), ( - 1.5, 0, 0, 0 ), ( 0, 1.5, 0, 0 ), ( 0, - 1.5, 0, 0 ) ) ) * zoom ]
	pose = dict( photo = os.path.basename( photo ), size = [ full.shape[ 1 ], full.shape[ 0 ] ], eye = eye.round( 2 ).tolist(), heading = round( q[ 0 ] % 360, 3 ), pitch = round( q[ 1 ], 3 ), roll = round( q[ 2 ], 3 ), fov = round( q[ 3 ], 3 ), fit = round( got, 3 ), beside = round( max( near ), 3 ) )
	json.dump( pose, open( f'{ name }.pose.json', 'w' ) )
	show = cv2.resize( full, ( 1920, round( full.shape[ 0 ] * 1920 / full.shape[ 1 ] ) ), interpolation = cv2.INTER_AREA )
	f = 960 / math.tan( math.radians( q[ 3 ] / 2 ) )
	ids, depth = draw( city, eye, turn( *q[ :3 ] ), f, 1920, show.shape[ 0 ] )
	show[ edges( city, ids, depth ) > 1 ] = ( 0, 0, 255 )
	cv2.imwrite( f'{ name }.check.jpg', show, [ cv2.IMWRITE_JPEG_QUALITY, 80 ] )
	return pose


def sun_at( when, lat = 40.75, lon = - 73.98 ):

	"""Where the sun is: compass direction and height (degrees). when: 2021-10-02T18:26 (UTC)."""
	from datetime import datetime
	t = datetime.fromisoformat( when )
	d = ( t - datetime( 2000, 1, 1, 12 ) ).total_seconds() / 86400
	g, l = math.radians( ( 357.529 + 0.98560028 * d ) % 360 ), ( 280.459 + 0.98564736 * d ) % 360
	l = math.radians( l + 1.915 * math.sin( g ) + 0.02 * math.sin( 2 * g ) )
	e = math.radians( 23.439 )
	dec, ra = math.asin( math.sin( e ) * math.sin( l ) ), math.atan2( math.cos( e ) * math.sin( l ), math.cos( l ) )
	ha = math.radians( ( 18.697374558 + 24.06570982441908 * d ) % 24 * 15 + lon ) - ra
	la = math.radians( lat )
	alt = math.asin( math.sin( la ) * math.sin( dec ) + math.cos( la ) * math.cos( dec ) * math.cos( ha ) )
	az = math.atan2( - math.sin( ha ), math.tan( dec ) * math.cos( la ) - math.sin( la ) * math.cos( ha ) )
	return math.degrees( az ) % 360, math.degrees( alt )


def linear( c ):

	c = np.asarray( c, np.float64 ) / 255
	return np.where( c <= 0.04045, c / 12.92, ( ( c + 0.055 ) / 1.055 ) ** 2.4 )


def hexed( c ):

	c = np.clip( c, 0, 1 )
	return '#%02x%02x%02x' % tuple( int( v ) for v in np.round( 255 * np.where( c <= 0.0031308, c * 12.92, 1.055 * c ** ( 1 / 2.4 ) - 0.055 ) ) )


HAZE = 12000.0  # m: how far off a wall has lost two thirds of its own colour to the air


def air( light, depth ):

	"""The colour of the air in a photo, from how much lighter its darkest things get with distance."""
	d = np.where( depth > 0, 1 / np.maximum( depth, 1e-9 ), 0 )
	found = []
	for low, high in ( ( 700, 1000 ), ( 1000, 1400 ), ( 1400, 2000 ), ( 2000, 3000 ), ( 3000, 4500 ) ):
		at = ( d > low ) & ( d < high )
		if at.sum() > 20000:
			found.append( ( np.percentile( light[ at ], 3, 0 ) - 0.004 ) / ( 1 - math.exp( - ( low + high ) / 2 / HAZE ) ) )
	return np.clip( np.median( found, 0 ), 0, 0.6 ) if found else np.zeros( 3 )


def measure( photo, pose, name, when = None ):

	"""What can be seen of each building: its share of the photo, the box it's in, and its walls' colours, lit and shaded, with the air between taken off."""
	full = cv2.imread( photo )
	h, w = full.shape[ :2 ]
	eye = np.array( pose[ 'eye' ] )
	city = City( eye )
	f = w / 2 / math.tan( math.radians( pose[ 'fov' ] / 2 ) )
	ids, depth = draw( city, eye, turn( pose[ 'heading' ], pose[ 'pitch' ], pose[ 'roll' ] ), f, w, h )
	# (A photo cropped off its lens's middle is padded out to have it in the middle again: pose.json's `crop` says what of it is photo.)
	if 'crop' in pose:
		x0, y0, x1, y1 = pose[ 'crop' ]
		out = np.ones( ids.shape, bool ); out[ y0:y1, x0:x1 ] = False
		ids[ out ] = - 1; depth[ out ] = 0
	np.save( f'{ name }.ids.npy', np.where( ids < 0, - 1, city.owner[ ids ] ).astype( np.int32 ) )
	light = linear( full[ ..., ::-1 ] ).astype( np.float32 )
	haze = air( light, depth )
	# (Each face without the pixels at its edge: the line-up is good to a pixel or three.)
	border = cv2.dilate( edges( city, ids, depth ), np.ones( ( 7, 7 ), np.uint8 ) ) > 0
	flat = np.where( border | ( ids < 0 ), - 1, ids ).ravel()
	order = np.argsort( flat, kind = 'stable' )
	keys, starts = np.unique( flat[ order ], return_index = True )
	groups = dict( zip( keys.tolist(), np.split( order, starts[ 1: ] ) ) )
	sun = sun_at( when, LAT, LON ) if when else None
	seen = {}
	whole = np.where( ids < 0, - 1, city.owner[ ids ] )
	count = np.bincount( whole[ whole >= 0 ].ravel(), minlength = len( city.buildings ) )
	for k, px in groups.items():
		if k < 0 or len( px ) < 60:
			continue
		i, facing, long = city.faces[ k ]
		at = 1 / float( np.median( depth.ravel()[ px ] ) )
		t = math.exp( - at / HAZE )
		c = ( light.reshape( - 1, 3 )[ px ] - haze * ( 1 - t ) ) / t
		lum = c @ np.array( [ 0.2126, 0.7152, 0.0722 ] )
		rank = np.argsort( lum )
		n = len( rank )
		part = lambda a, b: c[ rank[ int( a * n ) : max( int( a * n ) + 1, int( b * n ) ) ] ].mean( 0 )
		face = dict( px = n, dark = part( 0.05, 0.3 ).round( 4 ).tolist(), mid = part( 0.4, 0.6 ).round( 4 ).tolist(), pale = part( 0.65, 0.92 ).round( 4 ).tolist() )
		if facing is not None:
			face[ 'faces' ] = round( facing )
			if sun:
				face[ 'sun' ] = round( max( 0, math.cos( math.radians( facing - sun[ 0 ] ) ) * math.cos( math.radians( sun[ 1 ] ) ) ), 2 )
		seen.setdefault( i, dict( px = int( count[ i ] ), far = round( at ), walls = [], roofs = [] ) )[ 'roofs' if facing is None else 'walls' ].append( face )
	for i, v in seen.items():
		j = np.argwhere( whole == i ) if v[ 'px' ] > 1500 else None
		if j is not None:
			v[ 'box' ] = [ int( j[ :, 1 ].min() ), int( j[ :, 0 ].min() ), int( j[ :, 1 ].max() ), int( j[ :, 0 ].max() ) ]
		v[ 'walls' ].sort( key = lambda u: - u[ 'px' ] )
		v[ 'id' ] = city.buildings[ i ][ 'id' ]
	json.dump( dict( photo = os.path.abspath( photo ), sun = sun, air = haze.round( 3 ).tolist(), seen = { str( k ): v for k, v in seen.items() } ), open( f'{ name }.seen.json', 'w' ) )
	return len( seen ), sum( v[ 'px' ] > 1500 for v in seen.values() ), sum( v[ 'px' ] > 6000 for v in seen.values() )


def swatch( v ):

	"""A building's likely wall colour, and how dark what's between is, from its walls' measured light: the sunlit ones first."""
	lit = [ u for u in v[ 'walls' ] if u.get( 'sun', 0 ) > 0.35 ]
	use = lit or v[ 'walls' ]
	if not use:
		return None
	n = sum( u[ 'px' ] for u in use )
	pale, dark = ( sum( np.array( u[ k ] ) * u[ 'px' ] for u in use ) / n for k in ( 'pale', 'dark' ) )
	# (Full sun on a white wall comes out at about 1 in these photos; a wall in the shade gets a fifth of that, and bluer.)
	gain = np.array( [ 0.8, 0.86, 0.95 ] ) if lit else np.array( [ 3.4, 3.3, 3.1 ] )
	return dict( lit = bool( lit ), wall = hexed( np.minimum( pale * gain, 0.86 ) ), between = hexed( np.minimum( dark * gain, 0.86 ) ) )


def gather( names ):

	"""The best view of every building over several photos: [ score, name, record ] by building."""
	best = {}
	for name in names:
		d = json.load( open( f'{ name }.seen.json' ) )
		for i, v in d[ 'seen' ].items():
			if 'box' not in v:
				continue
			walls = sum( u[ 'px' ] * ( 1 + 1.5 * u.get( 'sun', 0 ) ) for u in v[ 'walls' ] )
			best.setdefault( int( i ), [] ).append( ( walls, name, v ) )
	return { i: sorted( l, key = lambda u: - u[ 0 ] ) for i, l in best.items() }


def on_sheets( folders ):

	return { b[ 'id' ] for folder in folders for f in glob.glob( f'{ folder }/sheet-*.json' ) for b in json.load( open( f ) ) }


def sheets( names, out, least = 2500, across = 4, down = 3, cell = 470, skip = () ):

	"""Pictures of twelve buildings each, cut out of the photos and outlined, and what's known of each beside them (sheet-000.jpg, sheet-000.json)."""
	os.makedirs( out, exist_ok = True )
	city = json.load( open( os.path.join( HOME, 'buildings.json' ) ) )
	# (A smaller photo's dots are bigger.)
	big = { n: ( 3840 / json.load( open( f'{ n }.pose.json' ) )[ 'size' ][ 0 ] ) ** 1.2 for n in names }
	done = on_sheets( skip )
	best = { i: l for i, l in gather( names ).items() if max( a * big[ n ] for a, n, _ in l ) > least and city[ i ][ 'id' ] not in done and not city[ i ].get( 'under' ) }
	photos, whose = {}, {}
	# (Neighbours together, so an agent sees a street at a time: by a coarse square, then within it.)
	order = sorted( best, key = lambda i: ( - round( city[ i ][ 'n' ] / 260 ), round( city[ i ][ 'e' ] / 260 ), - city[ i ][ 'n' ] ) )
	made = []
	for k in range( 0, len( order ), across * down ):
		page, notes = np.full( ( down * ( cell + 26 ), across * ( cell + 6 ), 3 ), 30, np.uint8 ), []
		for j, i in enumerate( order[ k : k + across * down ] ):
			b, views = city[ i ], best[ i ]
			_, name, v = views[ 0 ]
			if name not in photos:
				photos[ name ] = cv2.imread( json.load( open( f'{ name }.seen.json' ) )[ 'photo' ] )
				whose[ name ] = np.load( f'{ name }.ids.npy' )
			img, ids = photos[ name ], whose[ name ]
			x0, y0, x1, y1 = v[ 'box' ]
			pad = max( 14, int( 0.1 * max( x1 - x0, y1 - y0 ) ) )
			x0, y0, x1, y1 = max( 0, x0 - pad ), max( 0, y0 - pad ), min( img.shape[ 1 ], x1 + pad ), min( img.shape[ 0 ], y1 + pad )
			cut, own = img[ y0:y1, x0:x1 ].copy(), ( ids[ y0:y1, x0:x1 ] == i ).astype( np.uint8 )
			scale = min( 3.0, cell / max( cut.shape[ :2 ] ) )
			cut = cv2.resize( cut, None, fx = scale, fy = scale, interpolation = cv2.INTER_AREA if scale < 1 else cv2.INTER_CUBIC )
			own = cv2.resize( own, ( cut.shape[ 1 ], cut.shape[ 0 ] ), interpolation = cv2.INTER_NEAREST )
			cut[ own == 0 ] = ( cut[ own == 0 ] * 0.62 ).astype( np.uint8 )
			cv2.drawContours( cut, cv2.findContours( own, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE )[ 0 ], - 1, ( 40, 40, 255 ), 1 )
			X, Y = ( j % across ) * ( cell + 6 ), ( j // across ) * ( cell + 26 )
			page[ Y + 26 : Y + 26 + cut.shape[ 0 ], X : X + cut.shape[ 1 ] ] = cut
			top = b.get( 'top' ) or 0
			cv2.putText( page, f"{ j + 1 }  { ( b.get( 'name' ) or '' ).encode( 'ascii', 'ignore' ).decode()[ :30 ] }  { top:.0f} m", ( X + 4, Y + 18 ), cv2.FONT_HERSHEY_SIMPLEX, 0.52, ( 255, 255, 255 ), 1, cv2.LINE_AA )
			sw = next( ( q for q in ( swatch( u[ 2 ] ) for u in views ) if q and q[ 'lit' ] ), None ) or swatch( v )
			box = cv2.minAreaRect( np.array( b[ 'ring' ], np.float32 ) )[ 1 ]
			notes.append( dict( n = j + 1, id = b[ 'id' ], name = b.get( 'name' ), at = [ b[ 'lat' ], b[ 'lon' ] ], height = round( top, 1 ), size = [ round( max( box ) ), round( min( box ) ) ], floors = b.get( 'floors' ), mapped = b.get( 'mat' ), parts = len( b.get( 'parts' ) or [] ), measured = sw, metres_per_pixel = round( v[ 'far' ] * 2 * math.tan( math.radians( 31.3 ) ) / img.shape[ 1 ] / scale, 2 ) ) )
		cv2.imwrite( f'{ out }/sheet-{ len( made ):03d}.jpg', page, [ cv2.IMWRITE_JPEG_QUALITY, 86 ] )
		json.dump( notes, open( f'{ out }/sheet-{ len( made ):03d}.json', 'w' ), indent = 0 )
		made.append( len( notes ) )
	return len( best ), 'buildings on', len( made ), 'sheets'


def inner( b ):

	"""A spot surely inside a building (the middle of a U isn't), as latitude and longitude."""
	ring = np.array( b[ 'ring' ], np.float32 )
	low, high = ring.min( 0 ), ring.max( 0 )
	spots = [ ( b[ 'e' ], b[ 'n' ] ) ] + [ ( low + ( high - low ) * ( i / 12, j / 12 ) ).tolist() for i in range( 1, 12 ) for j in range( 1, 12 ) ]
	deep = [ cv2.pointPolygonTest( ring, ( float( x ), float( y ) ), True ) for x, y in spots ]
	x, y = spots[ 0 if deep[ 0 ] > 2 else int( np.argmax( deep ) ) ]
	return [ round( b[ 'lat' ] + ( y - b[ 'n' ] ) / 111195, 6 ), round( b[ 'lon' ] + ( x - b[ 'e' ] ) / ( 111195 * math.cos( math.radians( b[ 'lat' ] ) ) ), 6 ) ]


def colours( names, sheets_, out, least = 150 ):

	"""The buildings that are on no sheet, with the colour of their walls."""
	city, done, made = json.load( open( os.path.join( HOME, 'buildings.json' ) ) ), on_sheets( sheets_ ), []
	best = {}
	for name in names:
		for i, v in json.load( open( f'{ name }.seen.json' ) )[ 'seen' ].items():
			n = sum( u[ 'px' ] for u in v[ 'walls' ] if u.get( 'sun', 0 ) > 0.35 )
			if n >= least and n > best.get( int( i ), ( 0, ) )[ 0 ]:
				best[ int( i ) ] = ( n, v )
	for i, ( _, v ) in sorted( best.items() ):
		b = city[ i ]
		wall = swatch( v )[ 'wall' ]
		# (A wall that ought to be in the sun but is this dark is in another building's shadow: its colour isn't known.)
		if b[ 'id' ] not in done and not b.get( 'under' ) and max( int( wall[ j : j + 2 ], 16 ) for j in ( 1, 3, 5 ) ) >= 105:
			made.append( dict( at = inner( b ), wall = wall ) )
	open( out, 'w' ).write( '[\n' + ',\n'.join( json.dumps( m ) for m in made ) + '\n]\n' )
	return len( made ), 'buildings known by their colour alone'


def crops( names, which, out, most = 4 ):

	"""One building (its name or id) cut out of the photos it's best seen in, side by side, with nothing drawn on it."""
	city = json.load( open( os.path.join( HOME, 'buildings.json' ) ) )
	views = [ ( i, v ) for i, l in gather( names ).items() for v in l if which.lower() in ( ( city[ i ].get( 'name' ) or '' ).lower(), city[ i ][ 'id' ] ) ]
	if not views:
		return 'not seen in any photo:', which
	page = []
	for i, ( _, name, v ) in views[ :most ]:
		img = cv2.imread( json.load( open( f'{ name }.seen.json' ) )[ 'photo' ] )
		x0, y0, x1, y1 = v[ 'box' ]
		pad = max( 20, int( 0.25 * max( x1 - x0, y1 - y0 ) ) )
		cut = img[ max( 0, y0 - pad ) : y1 + pad, max( 0, x0 - pad ) : x1 + pad ]
		k = min( 4, 900 / cut.shape[ 0 ] )
		cut = cv2.resize( cut, None, fx = k, fy = k, interpolation = cv2.INTER_AREA if k < 1 else cv2.INTER_CUBIC )
		page.append( cv2.copyMakeBorder( cut, 0, max( 0, 900 - cut.shape[ 0 ] ), 0, 8, cv2.BORDER_CONSTANT, value = ( 30, 30, 30 ) )[ :900 ] )
	cv2.imwrite( out, np.hstack( page ), [ cv2.IMWRITE_JPEG_QUALITY, 88 ] )
	return out, 'seen in', *( os.path.basename( n ) for _, ( _, n, _ ) in views[ :most ] )


if __name__ == '__main__':

	a = argparse.ArgumentParser()
	a.add_argument( 'what' ); a.add_argument( 'photo' ); a.add_argument( 'pose', nargs = '?' )
	a.add_argument( '--from', dest = 'at' ); a.add_argument( '--heading', type = float ); a.add_argument( '--fov', type = float, default = 66 ); a.add_argument( '--name' ); a.add_argument( '--step', type = float, default = 4 ); a.add_argument( '--when' ); a.add_argument( '--pitch', type = float ); a.add_argument( '--spread', type = float, default = 9 ); a.add_argument( '--move', type = float, default = 0 ); a.add_argument( '--skip' )
	o = a.parse_args()
	name = o.name or os.path.splitext( o.photo )[ 0 ]
	if o.what == 'line-up':
		print( json.dumps( line_up( o.photo, [ float( v ) for v in o.at.split( ',' ) ], o.heading, o.fov, name, step = o.step, spread = o.spread, move = o.move, **( dict( pitches = ( o.pitch - min( 2, o.spread ), o.pitch + min( 2, o.spread ) ) ) if o.pitch is not None else {} ) ) ) )
	elif o.what == 'sheets':
		print( *sheets( sorted( { f[ :-10 ] for f in glob.glob( o.photo ) } ), o.pose, skip = o.skip.split( ',' ) if o.skip else () ) )
	elif o.what == 'colours':
		print( *colours( sorted( { f[ :-10 ] for f in glob.glob( o.photo ) } ), o.pose.split( ',' ), o.name ) )
	elif o.what == 'crop':
		print( *crops( sorted( { f[ :-10 ] for f in glob.glob( o.photo ) } ), o.pose, o.name ) )
	else:
		print( 'seen, over 1500 px, over 6000 px:', measure( o.photo, json.load( open( o.pose ) ), name, o.when ) )
