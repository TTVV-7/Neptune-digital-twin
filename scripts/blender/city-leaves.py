# City Drive's leaves: sprays of leaves, needles and blossom rendered from real little models (each
# leaf its own shape, bent and turned), one to a square of a picture that every tree's leaf cards
# are cut from, with strips of bark down its right side. scripts/make-city-foliage.mjs builds the
# trees from it.
#
#   ~/bl/bin/python scripts/blender/city-leaves.py <out folder> [name,name...]
#
# Writes <out>/<name>.png (512 square, clear round the leaves; a frond 1024, the middle quarter of it used) and <out>/bark-<name>.png (128 by 2048,
# repeating up and down). All made here: no pictures from anywhere else.
import math, os, random, sys
import bpy
import numpy as np
from mathutils import Matrix, Vector

OUT = sys.argv[ 1 ]
ONLY = sys.argv[ 2 ].split( ',' ) if len( sys.argv ) > 2 else None
os.makedirs( OUT, exist_ok=True )
SIZE = 512
PI = math.pi

# --- a leaf's outline: points from its stalk (0, 0) up its length to (0, 1) and back ------------------
def outline( widths ):
	n = len( widths ) - 1
	right = [ ( w, i / n ) for i, w in enumerate( widths ) ]
	return right, [ ( - x, y ) for x, y in right ]

def maple():
	# Five pointed lobes, the middle one longest.
	pts = []
	tips = [ ( - 128, 0.42 ), ( - 62, 0.74 ), ( 0, 1.0 ), ( 62, 0.74 ), ( 128, 0.42 ) ]
	for i, ( a, r ) in enumerate( tips ):
		if i: pts.append( ( ( tips[ i - 1 ][ 0 ] + a ) / 2, 0.36 ) )
		pts += [ ( a - 15, r * 0.66 ), ( a - 9, r * 0.7 ), ( a, r ), ( a + 9, r * 0.7 ), ( a + 15, r * 0.66 ) ]
	return [ ( math.sin( math.radians( a ) ) * r * 0.72, 0.3 + math.cos( math.radians( a ) ) * r * 0.7 ) for a, r in pts ]

def simple( widths ):
	r, l = outline( widths )
	return r + l[ ::-1 ][ 1 : - 1 ]

SHAPES = {
	'maple': maple(),
	'heart': simple( [ 0.0, 0.3, 0.42, 0.43, 0.38, 0.3, 0.2, 0.09, 0.0 ] ),
	'oak': simple( [ 0.0, 0.05, 0.13, 0.09, 0.2, 0.13, 0.27, 0.17, 0.3, 0.19, 0.24, 0.12, 0.0 ] ),
	'birch': simple( [ 0.0, 0.2, 0.33, 0.34, 0.27, 0.18, 0.08, 0.0 ] ),
	'oval': simple( [ 0.0, 0.14, 0.23, 0.26, 0.24, 0.17, 0.0 ] ),
	'lance': simple( [ 0.0, 0.06, 0.1, 0.11, 0.09, 0.05, 0.0 ] ),
	'sickle': [ ( x + 0.1 * y * y, y ) for x, y in simple( [ 0.0, 0.035, 0.06, 0.066, 0.058, 0.04, 0.02, 0.0 ] ) ],
	'broad': simple( [ 0.0, 0.17, 0.27, 0.31, 0.3, 0.23, 0.11, 0.0 ] ),
	'petal': simple( [ 0.04, 0.2, 0.34, 0.36, 0.24, 0.08 ] ),
}

class Mesh:
	def __init__( self ):
		self.v, self.f, self.c = [], [], []
	def add( self, points, faces, colour ):
		b = len( self.v )
		self.v += points
		self.f += [ tuple( b + i for i in f ) for f in faces ]
		self.c += [ colour ] * len( points )
	# A leaf: its outline folded along the middle and drooping to its tip.
	def leaf( self, shape, at, size, turn, tilt, roll, colour, fold=0.25, droop=0.25 ):
		pts = SHAPES[ shape ]
		m = Matrix.Translation( at ) @ Matrix.Rotation( turn, 4, 'Z' ) @ Matrix.Rotation( tilt, 4, 'X' ) @ Matrix.Rotation( roll, 4, 'Y' )
		z = lambda x, y: - abs( x ) * - fold - droop * y * y
		ring = [ m @ Vector( ( x * size, y * size, z( x, y ) * size ) ) for x, y in pts ]
		spine = [ m @ Vector( ( 0, y * size, z( 0, y ) * size ) ) for y in ( 0.1, 0.4, 0.75 ) ]
		mid = m @ Vector( ( 0, 0.42 * size, z( 0, 0.42 ) * size ) )
		n = len( ring )
		self.add( [ mid ] + ring, [ ( 0, 1 + i, 1 + ( i + 1 ) % n ) for i in range( n ) ], colour )
	# A stick from a to b.
	def stick( self, a, b, ra, rb, colour, sides=5 ):
		a, b = Vector( a ), Vector( b )
		d = ( b - a ).normalized() if ( b - a ).length > 1e-6 else Vector( ( 0, 1, 0 ) )
		u = d.cross( Vector( ( 0.1, 0.2, 1 ) ) ).normalized(); w = d.cross( u )
		pts = [ p + ( u * math.cos( k / sides * 2 * PI ) + w * math.sin( k / sides * 2 * PI ) ) * r for p, r in ( ( a, ra ), ( b, rb ) ) for k in range( sides ) ]
		self.add( pts, [ ( k, ( k + 1 ) % sides, sides + ( k + 1 ) % sides, sides + k ) for k in range( sides ) ], colour )
	# A needle: a sliver.
	def needle( self, a, b, w, colour ):
		a, b = Vector( a ), Vector( b )
		s = ( b - a ).cross( Vector( ( 0, 0, 1 ) ) )
		s = s.normalized() * w if s.length > 1e-6 else Vector( ( w, 0, 0 ) )
		self.add( [ a - s, a + s, ( a + b ) / 2 + s, b, ( a + b ) / 2 - s ], [ ( 0, 1, 2, 3, 4 ) ], colour )

def vary( rng, c, light=0.18, hue=0.08 ):
	l = 1 + ( rng.random() * 2 - 1 ) * light; h = ( rng.random() * 2 - 1 ) * hue
	return ( min( 1, c[ 0 ] * l * ( 1 + h * 1.6 ) ), min( 1, c[ 1 ] * l ), min( 1, c[ 2 ] * l * ( 1 - h ) ), 1 )

# A spray of broad leaves: a twig up the middle forking a few times, and leaves all along it, thick
# enough that a crown of them is closed.
def spray( rng, shape, colour, size, count, twig=( 0.16, 0.11, 0.07 ), droop=0.0, tip=None, wide=1.0 ):
	m = Mesh()
	lines = []
	def grow( at, angle, length, depth ):
		p = Vector( at )
		for i in range( 4 ):
			q = p + Vector( ( math.sin( angle ), math.cos( angle ) - droop * i * 0.1, 0 ) ) * ( length / 4 )
			q.z = p.z + ( rng.random() - 0.5 ) * 0.05
			# (No bare twig ends sticking out past the leaves.)
			if Vector( ( q.x, q.y - 0.02 ) ).length > ( 0.36 if q.y > - 0.2 else 1 ): break
			m.stick( p, q, 0.008 * ( 0.6 ** depth ), 0.007 * ( 0.6 ** depth ), ( *twig, 1 ) )
			lines.append( ( p.copy(), q.copy(), angle, depth ) )
			p = q; angle += ( rng.random() - 0.5 ) * 0.35
			if depth < 2:
				for side in ( - 1, 1 ):
					if rng.random() < 0.82: grow( p, angle + side * ( 0.55 + rng.random() * 0.5 ), length * ( 0.56 - i * 0.05 ), depth + 1 )
	grow( ( 0, - 0.49, 0 ), 0.0, 0.8, 0 )
	n = 0; tries = 0
	while n < count and tries < count * 30:
		tries += 1
		# (Half of them along the twigs, half anywhere in the spray's round shape.)
		if rng.random() < 0.55:
			a, b, angle, depth = rng.choice( lines ); p = a.lerp( b, rng.random() ) + Vector( ( rng.gauss( 0, 0.03 ), rng.gauss( 0, 0.03 ), 0 ) )
		else:
			r = 0.4 * math.sqrt( rng.random() ); t = rng.random() * 2 * PI
			p = Vector( ( math.cos( t ) * r * wide, math.sin( t ) * r + 0.02, 0 ) )
		edge = 0.46 - size * 0.62
		# A ragged round edge: bays and lobes, not a disc.
		t = math.atan2( p.y, p.x )
		edge *= 0.86 + 0.09 * math.sin( t * 3 + 1.3 ) + 0.08 * math.sin( t * 5 + 0.4 ) + 0.05 * math.sin( t * 9 )
		if Vector( ( p.x / wide, p.y ) ).length > edge: continue
		out = math.atan2( - p.x, p.y + 0.25 )
		p.z = ( rng.random() - 0.3 ) * 0.16
		c = tip if tip and rng.random() < 0.12 + p.length * 0.5 else colour
		m.leaf( shape, p, size * ( 0.75 + rng.random() * 0.5 ), out + rng.gauss( 0, 0.65 ), rng.gauss( - 0.2, 0.45 ), rng.gauss( 0, 0.5 ), vary( rng, c ), droop=0.2 + rng.random() * 0.2 )
		n += 1
	return m

# Thin twigs arching over, and long narrow leaves hanging straight down from them.
def hanging( rng, colour, tip ):
	m = Mesh(); twigs = []
	for k in range( 11 ):
		a = ( k - 5 ) * 0.3 + rng.gauss( 0, 0.08 ); p = Vector( ( rng.gauss( 0, 0.02 ), - 0.2, 0 ) )
		for i in range( 6 ):
			q = p + Vector( ( math.sin( a ), math.cos( a ), rng.gauss( 0, 0.2 ) ) ) * 0.1
			if q.length > 0.44: break
			m.stick( p, q, 0.006 * ( 1 - i * 0.1 ), 0.005 * ( 1 - i * 0.1 ), ( 0.3, 0.16, 0.1, 1 ) ); twigs.append( ( p.copy(), q.copy() ) )
			p = q; a += math.copysign( 0.16, a )
	n = 0
	while n < 420:
		a, b = rng.choice( twigs ); p = a.lerp( b, rng.random() ) + Vector( ( rng.gauss( 0, 0.05 ), rng.gauss( 0.02, 0.05 ), ( rng.random() - 0.3 ) * 0.16 ) ); l = 0.2 * ( 0.7 + rng.random() * 0.55 )
		if Vector( ( p.x, p.y - l * 0.6 ) ).length > 0.45 or p.length > 0.47 or p.y - l < - 0.49: continue
		m.leaf( 'sickle', p, l, PI + rng.gauss( 0, 0.33 ), rng.gauss( 0, 0.3 ), rng.gauss( 0, 0.9 ), vary( rng, tip if rng.random() < 0.3 else colour, 0.22 ), droop=0.1 )
		n += 1
	return m

# Blossom: balls of five-petalled flowers along twigs.
def blossom( rng, colour, leaf=None, size=0.055, balls=84, each=11, bell=False ):
	m = spray( rng, 'oval', leaf or colour, 0.075, 60 if leaf else 0 )
	for b in range( balls ):
		r = 0.39 * math.sqrt( rng.random() ); t = rng.random() * 2 * PI
		r *= 0.88 + 0.12 * math.sin( t * 4 + 1 )
		at = Vector( ( math.cos( t ) * r, math.sin( t ) * r, rng.random() * 0.08 ) )
		for k in range( each ):
			n = Vector( ( rng.gauss( 0, 1 ), rng.gauss( 0, 1 ), abs( rng.gauss( 0.6, 0.6 ) ) ) ).normalized()
			p = at + n * 0.05
			if Vector( ( p.x, p.y ) ).length > 0.455: continue
			base = n.to_track_quat( 'Z', 'Y' ).to_matrix().to_4x4()
			c = vary( rng, colour, 0.12, 0.05 )
			for q in range( 5 ):
				w = Matrix.Translation( p ) @ base @ Matrix.Rotation( q * 2 * PI / 5 + k, 4, 'Z' ) @ Matrix.Rotation( 0.9 if bell else 0.3, 4, 'X' )
				ring = [ w @ Vector( ( x * size * 0.8, y * size * ( 0.62 if not bell else 0.75 ), 0 ) ) for x, y in SHAPES[ 'petal' ] ]
				m.add( ring, [ tuple( range( len( ring ) ) ) ], c )
			m.add( [ p + base.to_3x3() @ Vector( ( math.cos( q * 1.57 ) * size * 0.12, math.sin( q * 1.57 ) * size * 0.12, size * 0.06 ) ) for q in range( 4 ) ], [ ( 0, 1, 2, 3 ) ], ( 0.6, 0.35, 0.3, 1 ) if not bell else ( 0.75, 0.7, 0.85, 1 ) )
	return m

# A fir's bough: a stem with side shoots in a flat plume, each thick with short needles.
def bough( rng, colour, tip, needle=0.05, shoots=17, thick=0.0022, droop=0.15, dense=58 ):
	m = Mesh()
	def shoot( a, angle, length, w ):
		p = Vector( a ); steps = max( 3, int( length / 0.03 ) )
		for i in range( steps ):
			angle += ( rng.random() - 0.5 ) * 0.08 - math.copysign( 0.006, math.sin( angle ) ) * droop * 10 * 0
			q = p + Vector( ( math.sin( angle ), math.cos( angle ), - droop * 0.4 * i / steps ) ) * ( length / steps )
			m.stick( p, q, w * ( 1 - i / steps * 0.6 ), w * ( 1 - ( i + 1 ) / steps * 0.6 ), ( 0.22, 0.14, 0.08, 1 ), 4 )
			for k in range( max( 2, int( dense * length / steps ) ) ):
				t = rng.random(); at = p.lerp( q, t )
				for side in ( - 1, 1 ):
					na = angle + side * ( 0.75 + rng.random() * 0.45 ); l = needle * ( 0.75 + rng.random() * 0.45 ) * ( 1 - 0.35 * ( i + t ) / steps )
					new = ( i + t ) / steps > 0.72
					m.needle( at, at + Vector( ( math.sin( na ), math.cos( na ), rng.gauss( 0.15, 0.5 ) ) ) * l, thick * 1.35, vary( rng, tip if new else colour, 0.25 ) )
			p = q
	shoot( ( 0, - 0.48, 0 ), 0, 0.92, 0.009 )
	for i in range( shoots ):
		t = ( i + 0.4 ) / shoots; y = - 0.44 + 0.84 * t
		# (Widest low down, coming in to the tip.)
		length = 0.44 * ( 1 - t ) ** 0.75 * min( 1, 0.45 + t * 3 ) + 0.05
		for side in ( - 1, 1 ):
			a = side * ( 1.0 - 0.3 * t + rng.gauss( 0, 0.07 ) ); l = length * ( 0.85 + rng.random() * 0.25 )
			shoot( ( 0, y + rng.gauss( 0, 0.008 ), rng.gauss( 0, 0.02 ) ), a, l, 0.004 )
			for s in ( - 1, 1 ):
				for f in ( 0.35, 0.62 ):
					if l > 0.16: shoot( ( math.sin( a ) * l * f, y + math.cos( a ) * l * f, 0 ), a + s * 0.7, l * 0.42 * ( 1.2 - f ), 0.0028 )
	return m

# Pine: tufts of long needles at the ends of forked twigs.
def tufts( rng, colour, tip ):
	m = Mesh(); ends = []
	def grow( p, angle, length, depth ):
		q = Vector( p ) + Vector( ( math.sin( angle ), math.cos( angle ), 0 ) ) * length
		m.stick( p, q, 0.011 * 0.65 ** depth, 0.009 * 0.65 ** depth, ( 0.27, 0.17, 0.1, 1 ) )
		ends.append( ( Vector( p ).lerp( q, 0.6 ), angle ) ); ends.append( ( q, angle ) )
		if depth < 3:
			for k in range( 3 ): grow( q, angle + ( k - 1 ) * 0.75 + rng.gauss( 0, 0.15 ), length * 0.72, depth + 1 )
	grow( ( 0, - 0.47, 0 ), 0, 0.23, 0 )
	for p, angle in ends:
		for k in range( 24 ):
			a = angle + rng.gauss( 0, 0.8 ); l = 0.15 * ( 0.7 + rng.random() * 0.5 )
			e = p + Vector( ( math.sin( a ), math.cos( a ), rng.gauss( 0.2, 0.5 ) ) ) * l
			if Vector( ( e.x, e.y ) ).length < 0.485: m.needle( p, e, 0.0028, vary( rng, tip if rng.random() < 0.3 else colour, 0.25 ) )
	return m

# Cedar and cypress: flat ferny sprays of scales, hanging.
def fronds( rng, colour, tip ):
	m = Mesh()
	def frond( p, angle, length, depth ):
		p = Vector( p ); n = max( 3, int( length / 0.022 ) )
		for i in range( n ):
			t = i / n; angle += rng.gauss( 0, 0.05 )
			q = p + Vector( ( math.sin( angle ), math.cos( angle ), rng.gauss( 0, 0.1 ) ) ) * ( length / n )
			w = 0.0052 * ( 1.1 - t * 0.7 )
			m.needle( p - ( q - p ) * 0.4, q + ( q - p ) * 0.4, w, vary( rng, tip if t > 0.6 else colour, 0.25 ) )
			if depth < 2:
				for s in ( - 1, 1 ):
					if rng.random() < 0.95: frond( p, angle + s * ( 0.75 + rng.random() * 0.2 ), length * ( 0.46 if depth == 0 else 0.3 ) * ( 1 - t * 0.75 ), depth + 1 )
			p = q
	for k, ( x, a, l ) in enumerate( [ ( 0, 0, 0.9 ), ( - 0.02, - 0.42, 0.7 ), ( 0.02, 0.42, 0.7 ), ( - 0.02, - 0.85, 0.46 ), ( 0.02, 0.85, 0.46 ) ] ):
		frond( ( x, - 0.47 + 0.02 * k, 0.04 * k ), a, l, 0 )
	return m

# A fan palm's leaf: folded blades out of the stalk's end, split to their thread-fine tips.
def fan( rng, colour ):
	m = Mesh()
	hub = Vector( ( 0, - 0.16, 0 ) )
	m.stick( ( 0, - 0.5, 0 ), hub, 0.014, 0.012, ( 0.35, 0.4, 0.14, 1 ) )
	n = 46
	for i in range( n ):
		a = ( i / ( n - 1 ) * 2 - 1 ) * 2.3 + rng.gauss( 0, 0.015 )
		l = 0.6 * ( 1 - 0.22 * abs( a / 2.3 ) ) * ( 0.93 + rng.random() * 0.1 )
		if l * math.cos( a ) - 0.16 > 0.485: l = 0.645 / max( 0.2, math.cos( a ) )
		c = vary( rng, colour, 0.16 )
		d = Vector( ( math.sin( a ), math.cos( a ), 0 ) ); s = Vector( ( d.y, - d.x, 0 ) )
		prev = None
		for t, w in ( ( 0.02, 0.004 ), ( 0.3, 0.017 ), ( 0.55, 0.026 ), ( 0.78, 0.014 ), ( 1.0, 0.001 ) ):
			p = hub + d * l * t - Vector( ( 0, 0.07 * t ** 4, 0.12 * t ** 3 ) )
			if abs( p.x ) > 0.49: p.x = math.copysign( 0.49, p.x )
			row = [ p - s * w + Vector( ( 0, 0, 0.012 ) ), p, p + s * w + Vector( ( 0, 0, 0.012 ) ) ]
			if prev: m.add( prev + row, [ ( 0, 1, 4, 3 ), ( 1, 2, 5, 4 ) ], c )
			prev = row
	return m

# A feather palm's frond, up the middle of the picture: a rib, and leaflets off both sides of it, longest in the
# middle; `loose`: hanging untidily (a coconut's), not combed (a royal palm's, its leaflets standing off the rib every way).
def frond( rng, colour, loose ):
	m = Mesh()
	rib = lambda t: Vector( ( 0.004 * math.sin( t * 5 ), - 0.495 + 0.985 * t, 0 ) )
	for i in range( 24 ): m.stick( rib( i / 24 ), rib( ( i + 1 ) / 24 ), 0.0062 * ( 1.05 - i / 24 ), 0.0062 * ( 1.05 - ( i + 1 ) / 24 ), ( 0.42, 0.43, 0.17, 1 ) )
	n = 96
	for i in range( n ):
		t = 0.1 + 0.89 * i / n
		for s in ( - 1, 1 ):
			for k in range( 1 if loose else 2 ):
				l = 0.125 * min( 1, ( t - 0.02 ) * 5 ) * ( 1 - 0.75 * max( 0, t - 0.55 ) / 0.45 ) * ( 0.86 + rng.random() * 0.2 )
				a = ( 0.85 if loose else 0.95 ) - 0.45 * t + rng.gauss( 0, 0.1 if loose else 0.13 )
				d = Vector( ( s * math.sin( a ), math.cos( a ), ( - 0.25 if loose else ( 0.45 if k else - 0.35 ) ) + rng.gauss( 0, 0.12 ) ) )
				p = rib( t ); c = vary( rng, colour, 0.22 ); prev = None; side = Vector( ( d.y, - d.x, 0 ) ).normalized()
				for u, w in ( ( 0, 0.0022 ), ( 0.3, 0.0046 ), ( 0.7, 0.0036 ), ( 1, 0.0004 ) ):
					q = p + d * l * 1.12 * u - Vector( ( 0, 0.02 * u * u if loose else 0, 0 ) ); q.x = max( - 0.123, min( 0.123, q.x ) ); q.y = min( 0.497, q.y )
					row = [ q - side * w, q + side * w ]
					if prev: m.add( prev + row, [ ( 0, 1, 3, 2 ) ], c )
					prev = row
	return m

def grass( rng ):
	m = Mesh()
	for i in range( 150 ):
		x = rng.gauss( 0, 0.13 ); a = x * 1.3 + rng.gauss( 0, 0.22 ); l = 0.55 + rng.random() * 0.4
		c = vary( rng, ( 0.3, 0.42, 0.12 ) if rng.random() < 0.75 else ( 0.55, 0.5, 0.24 ), 0.25 )
		p = Vector( ( x, - 0.5, rng.random() * 0.1 ) ); w = 0.006 + rng.random() * 0.004; prev = None
		for k in range( 6 ):
			t = k / 5; q = p + Vector( ( math.sin( a + a * t * 1.4 ) * l * 0.2, math.cos( a + a * t * 1.4 ) * l * 0.2, 0 ) )
			row = [ Vector( ( p.x - w * ( 1 - t ), p.y, p.z ) ), Vector( ( p.x + w * ( 1 - t ), p.y, p.z ) ) ]
			if abs( p.x ) > 0.49 or p.y > 0.49: break
			if prev: m.add( prev + row, [ ( 0, 1, 3, 2 ) ], c )
			prev = row; p = q
	return m

KINDS = {
	'maple': lambda r: spray( r, 'maple', ( 0.17, 0.33, 0.075 ), 0.125, 270, tip=( 0.25, 0.42, 0.1 ) ),
	'linden': lambda r: spray( r, 'heart', ( 0.18, 0.35, 0.085 ), 0.092, 330, tip=( 0.28, 0.45, 0.12 ) ),
	'oak': lambda r: spray( r, 'oak', ( 0.14, 0.26, 0.06 ), 0.125, 330, tip=( 0.21, 0.33, 0.08 ) ),
	'birch': lambda r: spray( r, 'birch', ( 0.2, 0.36, 0.08 ), 0.068, 430, droop=1.0, tip=( 0.32, 0.46, 0.12 ), wide=0.9 ),
	'cherry': lambda r: blossom( r, ( 0.93, 0.68, 0.74 ) ),
	'jacaranda': lambda r: blossom( r, ( 0.42, 0.32, 0.78 ), leaf=( 0.2, 0.36, 0.1 ), bell=True, balls=62, each=13, size=0.05 ),
	'fir': lambda r: bough( r, ( 0.07, 0.17, 0.075 ), ( 0.13, 0.27, 0.1 ) ),
	'pine': lambda r: tufts( r, ( 0.11, 0.22, 0.09 ), ( 0.18, 0.31, 0.12 ) ),
	'cedar': lambda r: fronds( r, ( 0.09, 0.2, 0.07 ), ( 0.17, 0.31, 0.1 ) ),
	'shrub': lambda r: spray( r, 'oval', ( 0.13, 0.26, 0.07 ), 0.082, 420, tip=( 0.22, 0.38, 0.1 ) ),
	'palm': lambda r: fan( r, ( 0.21, 0.32, 0.1 ) ),
	'olive': lambda r: spray( r, 'lance', ( 0.21, 0.29, 0.14 ), 0.13, 380, tip=( 0.33, 0.4, 0.24 ) ),
	'grass': lambda r: grass( r ),
	'royal': lambda r: frond( r, ( 0.13, 0.26, 0.07 ), False ),
	'coconut': lambda r: frond( r, ( 0.23, 0.34, 0.08 ), True ),
	# A gum's long curved leaves, all hanging; a fig's or magnolia's broad glossy ones; and blossom nearly white, for the tree to colour.
	'gum': lambda r: hanging( r, ( 0.2, 0.29, 0.13 ), ( 0.33, 0.38, 0.2 ) ),
	'glossy': lambda r: spray( r, 'broad', ( 0.1, 0.215, 0.05 ), 0.125, 300, tip=( 0.19, 0.33, 0.085 ) ),
	'bloom': lambda r: blossom( r, ( 0.92, 0.92, 0.92 ), balls=78, each=12, size=0.052 ),
}

def render( name, mesh ):
	bpy.ops.wm.read_factory_settings( use_empty=True )
	scene = bpy.context.scene
	me = bpy.data.meshes.new( name ); me.from_pydata( mesh.v, [], mesh.f )
	layer = me.color_attributes.new( 'tint', 'FLOAT_COLOR', 'POINT' )
	layer.data.foreach_set( 'color', np.array( mesh.c, dtype=np.float32 ).ravel() )
	ob = bpy.data.objects.new( name, me ); scene.collection.objects.link( ob )
	mat = bpy.data.materials.new( 'leaf' ); mat.use_nodes = True
	nt = mat.node_tree; nt.nodes.clear()
	tint = nt.nodes.new( 'ShaderNodeVertexColor' ); tint.layer_name = 'tint'
	d = nt.nodes.new( 'ShaderNodeBsdfDiffuse' ); t = nt.nodes.new( 'ShaderNodeBsdfTranslucent' ); mix = nt.nodes.new( 'ShaderNodeMixShader' ); o = nt.nodes.new( 'ShaderNodeOutputMaterial' )
	mix.inputs[ 0 ].default_value = 0.3
	nt.links.new( tint.outputs[ 0 ], d.inputs[ 0 ] ); nt.links.new( tint.outputs[ 0 ], t.inputs[ 0 ] )
	nt.links.new( d.outputs[ 0 ], mix.inputs[ 1 ] ); nt.links.new( t.outputs[ 0 ], mix.inputs[ 2 ] ); nt.links.new( mix.outputs[ 0 ], o.inputs[ 0 ] )
	me.materials.append( mat )
	# Mostly an even sky, so the picture is the leaves' own colour with the shade between them, and a
	# little sun from above so each leaf shows its own turn.
	world = bpy.data.worlds.new( 'w' ); scene.world = world; world.use_nodes = True
	world.node_tree.nodes[ 'Background' ].inputs[ 0 ].default_value = ( 1, 1, 1, 1 ); world.node_tree.nodes[ 'Background' ].inputs[ 1 ].default_value = 0.75
	sun = bpy.data.objects.new( 'sun', bpy.data.lights.new( 'sun', 'SUN' ) ); sun.data.energy = 1.5; sun.data.angle = 0.3; sun.rotation_euler = ( - 0.75, 0.25, 0 ); scene.collection.objects.link( sun )
	cam = bpy.data.objects.new( 'cam', bpy.data.cameras.new( 'cam' ) ); cam.data.type = 'ORTHO'; cam.data.ortho_scale = 1.0; cam.location = ( 0, 0, 3 ); scene.collection.objects.link( cam ); scene.camera = cam
	scene.render.engine = 'CYCLES'; scene.cycles.device = 'CPU'; scene.cycles.samples = 40; scene.cycles.use_denoising = False; scene.cycles.max_bounces = 4
	scene.render.film_transparent = True; scene.render.resolution_x = scene.render.resolution_y = SIZE * ( 2 if name in ( 'royal', 'coconut' ) else 1 ); scene.render.resolution_percentage = 100
	scene.view_settings.view_transform = 'Standard'
	scene.render.image_settings.file_format = 'PNG'; scene.render.image_settings.color_mode = 'RGBA'
	scene.render.filepath = os.path.join( OUT, name + '.png' )
	bpy.ops.render.render( write_still=True )

# --- bark: 128 across, 2048 up, meeting itself top to bottom ----------------------------------------------
def noise( rng, w, h, nx, ny ):
	g = rng.random( ( ny, nx ) )
	x = np.arange( w ) / w * nx; y = np.arange( h ) / h * ny
	i, j = x.astype( int ), y.astype( int ); fx, fy = x - i, y - j
	fx = fx * fx * ( 3 - 2 * fx ); fy = ( fy * fy * ( 3 - 2 * fy ) )[ :, None ]
	a = g[ j % ny ][ :, i % nx ]; b = g[ j % ny ][ :, ( i + 1 ) % nx ]; c = g[ ( j + 1 ) % ny ][ :, i % nx ]; d = g[ ( j + 1 ) % ny ][ :, ( i + 1 ) % nx ]
	return ( a * ( 1 - fx ) + b * fx ) * ( 1 - fy ) + ( c * ( 1 - fx ) + d * fx ) * fy

def bark():
	W, H = 128, 2048
	rng = np.random.default_rng( 4 )
	def save( name, l, dark, light, extra=None ):
		l = np.clip( l, 0, 1 )[ ..., None ]
		c = np.array( dark ) * ( 1 - l ) + np.array( light ) * l
		if extra is not None: c = c * ( 1 - extra[ 0 ][ ..., None ] ) + np.array( extra[ 1 ] ) * extra[ 0 ][ ..., None ]
		img = bpy.data.images.new( name, W, H )
		img.pixels.foreach_set( np.dstack( [ np.clip( c, 0, 1 ), np.ones( ( H, W ) ) ] ).astype( np.float32 ).ravel() )
		img.filepath_raw = os.path.join( OUT, 'bark-%s.png' % name ); img.file_format = 'PNG'; img.save()
	# Furrowed: long dark cracks wandering up between plates.
	warp = noise( rng, W, H, 4, 48 ) * 0.5 + noise( rng, W, H, 8, 110 ) * 0.3
	x = np.arange( W )[ None, : ] / W
	ridges = 1 - np.abs( np.sin( ( x * 5 + warp * 1.6 ) * PI ) ) ** 0.55
	fine = noise( rng, W, H, 40, 260 )
	furrow = 0.18 + 0.75 * ( 1 - ridges ) * ( 0.65 + 0.35 * noise( rng, W, H, 9, 90 ) ) + ( fine - 0.5 ) * 0.3
	save( 'furrowed', furrow, ( 0.13, 0.105, 0.085 ), ( 0.47, 0.42, 0.36 ) )
	# Birch: white, peeling in bands, with dark dashes across it.
	band = noise( rng, W, H, 3, 150 ); dash = ( noise( rng, W, H, 5, 260 ) > 0.8 ) * ( noise( rng, W, H, 3, 60 ) > 0.4 ) * 1.0
	scar = np.clip( ( noise( rng, W, H, 4, 26 ) - 0.8 ) * 8, 0, 1 )
	save( 'birch', 0.55 + 0.4 * band + ( fine - 0.5 ) * 0.12, ( 0.55, 0.52, 0.46 ), ( 0.92, 0.9, 0.85 ), ( np.clip( dash * 0.75 + scar, 0, 1 ), ( 0.12, 0.1, 0.09 ) ) )
	# Conifer: red-brown scaly plates.
	plate = 1 - np.abs( np.sin( ( x * 4 + noise( rng, W, H, 6, 70 ) * 1.2 ) * PI ) ) ** 0.4
	save( 'scaly', 0.2 + 0.6 * ( 1 - plate ) * ( 0.5 + 0.5 * noise( rng, W, H, 7, 150 ) ) + ( fine - 0.5 ) * 0.35, ( 0.12, 0.09, 0.07 ), ( 0.42, 0.33, 0.265 ) )
	# Palm: rings up it, grey-brown, frayed.
	y = ( np.arange( H )[ :, None ] / H * 40 + noise( rng, W, H, 5, 40 ) * 0.35 ) % 1
	save( 'palm', 0.35 + 0.45 * y + ( fine - 0.5 ) * 0.4 - 0.3 * ( y < 0.1 ), ( 0.2, 0.165, 0.13 ), ( 0.56, 0.5, 0.42 ) )

	# A royal palm's: pale and smooth as concrete, faint rings, a stain here and there.
	save( 'smooth', 0.62 + 0.16 * noise( rng, W, H, 3, 60 ) + ( fine - 0.5 ) * 0.14 - 0.12 * ( ( np.arange( H )[ :, None ] / H * 26 ) % 1 < 0.05 ) - 0.2 * np.clip( noise( rng, W, H, 4, 34 ) - 0.7, 0, 1 ) * 3, ( 0.3, 0.29, 0.26 ), ( 0.8, 0.79, 0.74 ) )

for i, ( name, make ) in enumerate( KINDS.items() ):
	if ONLY and name not in ONLY: continue
	render( name, make( random.Random( 7 + i ) ) )
if not ONLY or 'bark' in ONLY: bark()
