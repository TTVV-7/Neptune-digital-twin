# City Drive's other farms: every row crop, fruit tree, palm and vine modelled leaf by leaf, and the pictures of them
# the game's fields are cut from (src/drive-app/city/farm-art.js); and the painted sides of bales, grain bins and glasshouses.
#
#   ~/bl/bin/python scripts/blender/city-farms.py <out folder> [again] [only=soy,vine]
#
# again: the pictures already rendered there, only put together afresh (only=: but these, rendered again).
# Writes farm-rows.webp and farm-trees.webp (and -small, a phone's) into drive/public/cities/kit, and where each picture is on
# them into src/drive-app/city/farm-cells.js. Rendered under an even sky as city-crops.py's are. All made here: no photos.
import importlib, math, os, random, sys
sys.path.insert( 0, os.path.dirname( os.path.abspath( __file__ ) ) )
import bpy
import numpy as np
from mathutils import Vector
from PIL import Image, ImageFilter
K = importlib.import_module( 'city-crops' )
srgb, mix, times, Shape = K.srgb, K.mix, K.times, K.Shape
OUT, AGAIN = K.OUT, K.AGAIN
ONLY = next( ( a[ 5: ].split( ',' ) for a in sys.argv if a.startswith( 'only=' ) ), None )
HERE = os.path.join( os.path.dirname( os.path.abspath( __file__ ) ), '..', '..' )
PI = math.pi
Z = Vector( ( 0, 0, 1 ) )

def way( a, up=0 ): return Vector( ( math.cos( a ) * math.cos( up ), math.sin( a ) * math.cos( up ), math.sin( up ) ) )

# One leaf from p along d: long, wide, folded a little, its tip drooping. shape: where it's widest (0.3 heart, 0.5 oval, 0.65 paddle).
def leaf( s, p, d, long, wide, c, droop=0.5, shape=0.45, seg=4, twist=0 ):
	across = d.cross( Z ); across = across.normalized() if across.length > 0.05 else Vector( ( 1, 0, 0 ) )
	if twist: across = ( across * math.cos( twist ) + across.cross( d ) * math.sin( twist ) ).normalized()
	rows, cs = [], []; k = math.log( 0.5 ) / math.log( shape )
	for i in range( seg + 1 ):
		t = i / seg
		if i: p = p + d * ( long / seg ); d = ( d - Z * droop / seg ).normalized()
		w = wide * 0.5 * max( 0.04, math.sin( PI * min( 1, max( 0, 0.04 + 0.95 * t ) ) ** k ) ); up = across.cross( d )
		rows.append( [ p + across * w + up * w * 0.35, p, p - across * w + up * w * 0.35 ] )
		cs.append( [ c, times( c, 1.18 ), times( c, 0.9 ) ] )
	s.strip( rows, cs )

def ball( s, p, r, c, tall=1 ):
	s.tube( [ p - Z * r * tall, p - Z * r * 0.6 * tall, p, p + Z * r * 0.6 * tall, p + Z * r * tall ], [ r * 0.15, r * 0.8, r, r * 0.8, r * 0.1 ], [ times( c, 0.7 ), times( c, 0.85 ), c, times( c, 1.15 ), times( c, 1.25 ) ], 8 )

def flower( s, p, d, r, c, middle=None, petals=5 ):
	u = d.cross( Vector( ( 0.3, 0.9, 0.1 ) ) ).normalized(); w = d.cross( u )
	for k in range( petals ):
		x = u * math.cos( k * 2 * PI / petals ) + w * math.sin( k * 2 * PI / petals ); y = d.cross( x ); g = r * 2.4 / petals
		s.strip( [ [ p, p ], [ p + x * r * 0.6 + y * g + d * r * 0.2, p + x * r * 0.6 - y * g + d * r * 0.2 ], [ p + x * r + y * g * 0.5, p + x * r - y * g * 0.5 ] ], [ [ times( c, 0.8 ) ] * 2, [ c ] * 2, [ c ] * 2 ] )
	if middle: ball( s, p + d * r * 0.15, r * 0.25, middle )

# A leafy plant: stems up into its shape, and leaves over the outside of that, thinner within.
# shape: 'dome', 'box' (clipped), 'cone', 'vase'; fruit and bloom: ( how many, how big, colour ).
def bush( rng, tall, wide, leaves, long, broad, colours, shape='dome', foot=0.12, deep=None, stems=7, wood=srgb( 0x6d5a3c ), droop=0.6, oval=0.45, fruit=None, bloom=None, fold=0.35, three=False ):
	s = Shape(); deep = deep or wide; lift = tall * foot
	def spot( inner ):
		a = rng.uniform( 0, 2 * PI ); h = rng.random()
		if shape == 'box':
			x, y, z = rng.uniform( - 1, 1 ), rng.uniform( - 1, 1 ), rng.uniform( 0, 1 ) ** 0.8; k = rng.randrange( 3 )
			if not inner:
				if k == 0: x = math.copysign( rng.uniform( 0.86, 1 ), x )
				elif k == 1: y = math.copysign( rng.uniform( 0.86, 1 ), y )
				else: z = rng.uniform( 0.9, 1 )
			n = Vector( ( x if k == 0 else 0.2 * x, y if k == 1 else 0.2 * y, 1 if k == 2 else 0.35 ) ).normalized()
			return Vector( ( x * wide / 2, y * deep / 2, lift + z * ( tall - lift ) ) ), n
		if shape == 'cone': r = ( 1 - h ) ** 0.85 + 0.03; n = way( a, 0.35 )
		elif shape == 'vase': h = h ** 0.75; r = 0.45 + 0.55 * h if h < 0.75 else 0.86 * math.sqrt( max( 0, 1 - ( ( h - 0.75 ) / 0.25 ) ** 2 ) ) + 0.05; n = way( a, 0.2 + h )
		else: h = 1 - h ** 1.4; e = ( h - 0.4 ) / 0.6 if h > 0.4 else ( 0.4 - h ) / 0.75; r = math.sqrt( max( 0, 1 - e * e ) ); n = way( a, math.asin( max( - 0.3, min( 1, ( h - 0.35 ) * 1.5 ) ) ) )
		r *= rng.uniform( 0.4, 0.85 ) if inner else rng.uniform( 0.86, 1.06 )
		if not inner and shape != 'cone' and rng.random() < 0.25: r *= rng.random() ** 0.5
		return Vector( ( math.cos( a ) * r * wide / 2, math.sin( a ) * r * deep / 2, lift + h * ( tall - lift ) ) ), n
	for i in range( stems ):
		p, _ = spot( True ); b = Vector( ( p.x * 0.12, p.y * 0.12, 0 ) ); m = ( b + p ) / 2 + Vector( ( p.x * 0.12, p.y * 0.12, 0 ) ); r = 0.004 + tall * 0.006
		s.tube( [ b, m, p ], [ r, r * 0.7, r * 0.3 ], [ times( wood, 0.8 ), wood, wood ], 5 )
	for i in range( leaves ):
		inner = rng.random() < 0.3; p, n = spot( inner )
		d = ( n + Vector( ( rng.uniform( - 1, 1 ), rng.uniform( - 1, 1 ), rng.uniform( - 0.6, 0.9 ) ) ) * 0.75 ).normalized(); c = times( mix( colours[ 0 ], colours[ 1 ], rng.random() ** 1.3 * ( 0.4 + 0.6 * p.z / tall ) ), rng.uniform( 0.85, 1.15 ) ); g = rng.uniform( 0.75, 1.2 )
		for k in ( ( - 0.9, 0, 0.9 ) if three else ( 0, ) ):
			e = d if not k else ( d + d.cross( Z ) * k ).normalized()
			leaf( s, p, e, long * g, broad * g, c, droop, oval, 3, rng.uniform( - 0.9, 0.9 ) )
	for what, make in ( ( fruit, lambda p, n, r, c: ball( s, p + n * r * 0.8, r, c ) ), ( bloom, lambda p, n, r, c: flower( s, p + n * r, n, r, c, srgb( 0xe0b93c ) ) ) ):
		if not what: continue
		for i in range( what[ 0 ] ):
			p, n = spot( False ); make( p + n * long * 0.4, n, what[ 1 ] * rng.uniform( 0.8, 1.15 ), times( what[ 2 ], rng.uniform( 0.85, 1.12 ) ) )
	return s

# A tuft of blades; heads: how many bear a nodding head of grain.
def blades( rng, tall, spread, count, wide, colours, arch=1.0, heads=0, head=srgb( 0xc9b160 ), long=0.16 ):
	s = Shape()
	for i in range( count ):
		a = rng.uniform( 0, 2 * PI ); o = way( a ); p = o * rng.random() * spread * 0.25; ln = tall * rng.uniform( 0.75, 1.15 ); lean = rng.uniform( 0.02, 0.32 ); bend = rng.uniform( 0.4, 1.5 ) * arch
		c = times( mix( colours[ 0 ], colours[ 1 ], rng.random() ), rng.uniform( 0.88, 1.1 ) ); rows, cs = [], []; ac = Vector( ( - o.y, o.x, 0 ) ); g = i < heads
		for k in range( 9 ):
			t = k / 8; e = lean + bend * t ** 2.2
			if k: p = p + ( o * math.sin( e ) + Z * math.cos( e ) ) * ln / 8
			w = ( wide * ( 1 - t ** 2.5 ) if not g else 0.0025 ) + 0.0008; tw = ac * math.cos( t * 1.4 ) + o * math.sin( t * 1.4 )
			rows.append( [ p + tw * w, p - tw * w ] ); cs.append( [ mix( times( c, 0.75 ), c, t ), mix( times( c, 0.7 ), times( c, 0.92 ), t ) ] )
		s.strip( rows, cs )
		if g:
			d = o * math.sin( e ) + Z * math.cos( e )
			for k in range( 26 ):
				t = k / 25; q = p + d * long * t; d = ( d - Z * 0.05 + o * 0.01 ).normalized(); b = q + Vector( ( rng.uniform( - 1, 1 ), rng.uniform( - 1, 1 ), rng.uniform( - 1, 0.2 ) ) ) * 0.016 * ( 1.2 - t ); ball( s, b, 0.0042, times( head, rng.uniform( 0.85, 1.15 ) ), 1.6 )
				p = p + d * 0.0008
	return s

def rosette( rng, wide, leaves, colours, heart=None, tall=0.6 ):
	s = Shape()
	for i in range( leaves ):
		t = i / leaves; a = i * 2.4 + rng.uniform( - 0.2, 0.2 ); up = 0.15 + 1.15 * t; ln = wide * 0.5 * ( 1.05 - 0.5 * t )
		leaf( s, way( a ) * 0.02 + Z * 0.02, way( a, up ), ln, ln * 0.95, times( mix( colours[ 0 ], colours[ 1 ], t ), rng.uniform( 0.9, 1.1 ) ), 0.35 - 0.9 * t, 0.62, 6 )
	if heart: ball( s, Z * wide * 0.24, wide * 0.2, heart, 0.9 )
	return s

def lavender( rng ):
	s = Shape(); green, purple = srgb( 0x7f9172 ), ( srgb( 0x6b4aa0 ), srgb( 0x9a78cc ) )
	for i in range( 330 ):
		a = rng.uniform( 0, 2 * PI ); t = math.sqrt( rng.random() ); d = way( a, PI / 2 - t * 1.12 ); ln = rng.uniform( 0.5, 0.66 ) * ( 1 - 0.12 * t ); b = way( a ) * t * 0.1; m = b + d * ln * 0.6; e = b + d * ln + Z * 0.015
		s.tube( [ b, m, e ], [ 0.0022, 0.0018, 0.0016 ], [ times( green, 0.6 ), green, green ], 3 )
		if i % 2: leaf( s, b + d * ln * rng.uniform( 0.1, 0.45 ), ( d + way( a + rng.uniform( - 1.5, 1.5 ) ) * 0.5 ).normalized(), 0.07, 0.009, times( green, rng.uniform( 0.7, 1.05 ) ), 0.1, 0.5, 2 )
		c = times( mix( *purple, rng.random() ), rng.uniform( 0.9, 1.15 ) ); n = 6
		s.tube( [ e + d * 0.085 * k / n for k in range( n + 1 ) ], [ 0.0075 if k % 2 else 0.005 for k in range( n ) ] + [ 0.002 ], [ times( c, 0.85 + 0.3 * ( k % 2 ) ) for k in range( n + 1 ) ], 5 )
	return s

def sunflower( rng ):
	s, tall = Shape(), rng.uniform( 1.45, 1.68 ); stem, green, lit = srgb( 0x86a04c ), srgb( 0x4f7a2c ), srgb( 0x86a648 )
	at = lambda h: Vector( ( 0.02 * math.sin( h * 2 ), 0, h ) )
	s.tube( [ at( tall * i / 6 ) for i in range( 7 ) ], [ 0.015 - 0.006 * i / 6 for i in range( 7 ) ], [ times( stem, 0.8 + 0.2 * i / 6 ) for i in range( 7 ) ], 6 )
	for i in range( 15 ):
		f = i / 14; a = i * 2.4 + rng.uniform( - 0.3, 0.3 ); p = at( tall * ( 0.14 + 0.78 * f ) ); d = way( a, 0.5 ); stalk = 0.13 * ( 1.1 - 0.5 * f ); s.tube( [ p, p + d * stalk ], [ 0.004, 0.003 ], [ stem ] * 2, 4 )
		leaf( s, p + d * stalk, way( a, 0.1 ), 0.3 * ( 1.1 - 0.55 * f ), 0.27 * ( 1.1 - 0.55 * f ), times( mix( green, lit, f * 0.8 ), rng.uniform( 0.88, 1.1 ) ), 0.9, 0.34, 6 )
	# (All its heads the same way, as they do.)
	f = ( Vector( ( rng.uniform( - 0.35, 0.35 ), - 1, rng.uniform( - 0.05, 0.3 ) ) ) ).normalized(); c = at( tall ) + f * 0.05 + Z * 0.02; u = f.cross( Z ).normalized(); w = u.cross( f ); r = rng.uniform( 0.085, 0.105 ); gold = srgb( 0xf2b90f )
	s.tube( [ at( tall ), c ], [ 0.01, 0.03 ], [ stem, green ], 6 )
	for ring in range( 2 ):
		for k in range( 21 ):
			b = ( k + ring * 0.5 ) * 2 * PI / 21 + rng.uniform( - 0.05, 0.05 ); x = u * math.cos( b ) + w * math.sin( b ); y = f.cross( x ); ln = r * rng.uniform( 0.85, 1.05 ); g = times( mix( gold, srgb( 0xe89a10 ), rng.random() * 0.5 ), rng.uniform( 0.92, 1.08 ) ); e = c + x * r * 0.92 - f * 0.004 * ring
			s.strip( [ [ e + y * 0.008, e - y * 0.008 ], [ e + x * ln * 0.5 + y * 0.016 + f * 0.012, e + x * ln * 0.5 - y * 0.016 + f * 0.012 ], [ e + x * ln + y * 0.002, e + x * ln - y * 0.002 ] ], [ [ times( g, 0.8 ) ] * 2, [ g ] * 2, [ g ] * 2 ] )
	for k in range( 5 ):
		q = [ c + f * ( 0.004 + 0.012 * ( 1 - ( k / 4 ) ** 2 ) ) ]
	rings = [ ( 1.0, 0.0, 0x6b4315 ), ( 0.8, 0.014, 0x8a5a1c ), ( 0.5, 0.02, 0x4a2c12 ), ( 0.02, 0.018, 0x5a4a1c ) ]
	s.strip( [ [ c + ( u * math.cos( k * PI / 8 ) + w * math.sin( k * PI / 8 ) ) * r * g + f * h for k in range( 16 ) ] for g, h, _ in rings ], [ [ times( srgb( q ), 0.8 + 0.4 * ( k % 2 ) ) for k in range( 16 ) ] for _, _, q in rings ], True )
	return s

# A vine along its wires: post, trunk, arms, and shoots tied up between them; dark grapes low down.
def vine( rng, post ):
	s = bush( rng, 1.85, 1.12, 760, 0.13, 0.135, ( srgb( 0x4f7a2a ), srgb( 0x93b048 ) ), 'box', 0.42, 0.42, 0, droop=0.9, oval=0.36 )
	bark = srgb( 0x5c4733 ); x = rng.uniform( - 0.05, 0.05 )
	s.tube( [ Vector( ( 0, 0, 0 ) ), Vector( ( x, 0, 0.3 ) ), Vector( ( - x, 0.01, 0.6 ) ), Vector( ( 0, 0, 0.8 ) ) ], [ 0.035, 0.026, 0.028, 0.024 ], [ times( bark, 0.8 ), bark, bark, bark ], 7 )
	s.tube( [ Vector( ( - 0.5, 0, 0.82 ) ), Vector( ( 0, 0, 0.8 ) ), Vector( ( 0.5, 0, 0.82 ) ) ], [ 0.012, 0.02, 0.012 ], [ bark ] * 3, 6 )
	for i in range( 7 ):
		c = Vector( ( rng.uniform( - 0.48, 0.48 ), rng.choice( ( - 1, 1 ) ) * rng.uniform( 0.12, 0.22 ), rng.uniform( 0.7, 0.92 ) ) ); d = mix( srgb( 0x3a2352 ), srgb( 0x5b3f78 ), rng.random() )
		for k in range( 34 ): t = k / 34; ball( s, c - Z * t * 0.17 + Vector( ( rng.uniform( - 1, 1 ), rng.uniform( - 1, 1 ), 0 ) ) * 0.04 * ( 1.1 - t ), 0.011, times( d, rng.uniform( 0.8, 1.3 ) ) )
	for i in range( 12 ):
		p = Vector( ( rng.uniform( - 0.5, 0.5 ), rng.uniform( - 0.12, 0.12 ), 1.75 ) ); d = way( rng.uniform( 0, 6.3 ), rng.uniform( 0.5, 1.4 ) )
		for k in range( 5 ): leaf( s, p + d * k * 0.055, way( k * 2.4 + i, 0.3 ), 0.085, 0.085, srgb( 0x9dbb52 ), 0.7, 0.36, 3 )
	if post: s.tube( [ Vector( ( 0.55, 0, 0 ) ), Vector( ( 0.55, 0, 1.92 ) ) ], [ 0.04, 0.04 ], [ srgb( 0x7a6a58 ), srgb( 0x9a8a74 ) ], 8 )
	return s

def hop( rng ):
	s = bush( rng, 5.4, 0.62, 1500, 0.17, 0.17, ( srgb( 0x47722c ), srgb( 0x8aac4a ) ), 'box', 0.05, 0.62, 0, droop=0.8, oval=0.36, fruit=( 420, 0.028, srgb( 0xb4c86a ) ) )
	# (Wider at the top, where it's run out of string, and ragged.)
	s.v = [ Vector( ( p.x * ( 0.45 + 0.24 * p.z ** 0.9 * ( 1 + 0.25 * math.sin( p.z * 5 ) ) / 1.05 ), p.y * ( 0.45 + 0.24 * p.z ** 0.9 / 1.05 ), p.z ) ) for p in s.v ]
	s.tube( [ Vector( ( 0, 0, 0 ) ), Vector( ( 0, 0, 5.5 ) ) ], [ 0.012, 0.008 ], [ srgb( 0x6d5a3c ) ] * 2, 5 )
	return s

# An orchard's tree: a short trunk, limbs, and its crown of leaves in clumps.
def tree( rng, tall, wide, leaves, long, broad, colours, bark, trunk=0.75, clumps=26, fruit=None, flat=0.8, droop=0.6 ):
	s = Shape(); mid = Vector( ( 0, 0, trunk + ( tall - trunk ) * 0.5 ) ); top = Vector( ( rng.uniform( - 0.1, 0.1 ), rng.uniform( - 0.1, 0.1 ), trunk ) )
	s.tube( [ Vector( ( 0, 0, 0 ) ), top * 0.5 + Vector( ( 0.03, 0, 0 ) ), top ], [ 0.13, 0.095, 0.1 ], [ times( bark, 0.75 ), bark, bark ], 9 )
	spots = []
	for i in range( clumps ):
		f = ( i + 0.5 ) / clumps; up = math.asin( 1 - 1.55 * f ); a = i * 2.39996 + rng.uniform( - 0.3, 0.3 ); r = rng.uniform( 0.68, 0.88 )
		p = mid + Vector( ( math.cos( a ) * math.cos( up ) * wide / 2 * r, math.sin( a ) * math.cos( up ) * wide / 2 * r, math.sin( up ) * ( tall - trunk ) / 2 * r ) ); spots.append( p )
		q = top + ( p - top ) * 0.5 + Vector( ( 0, 0, - 0.12 ) ); s.tube( [ top - Z * 0.05, q, p ], [ 0.045, 0.026, 0.008 ], [ bark ] * 3, 5 )
	spots += [ mid + Vector( ( rng.uniform( - 0.3, 0.3 ) * wide, rng.uniform( - 0.3, 0.3 ) * wide, rng.uniform( - 0.2, 0.25 ) * tall ) ) for _ in range( clumps // 4 ) ]
	size = wide * 0.2
	for i in range( leaves ):
		c = spots[ i % len( spots ) ]; n = way( rng.uniform( 0, 2 * PI ), math.asin( rng.uniform( - 0.75, 1 ) ) ); r = size * rng.uniform( 0.5, 1.15 ); p = c + Vector( ( n.x * r, n.y * r, n.z * r * flat ) )
		out = ( p - mid ).normalized(); d = ( n * 0.6 + out * 0.5 + Vector( ( rng.uniform( - 1, 1 ), rng.uniform( - 1, 1 ), rng.uniform( - 0.8, 0.5 ) ) ) * 0.6 ).normalized()
		leaf( s, p, d, long * rng.uniform( 0.75, 1.2 ), broad * rng.uniform( 0.8, 1.15 ), times( mix( *colours, rng.random() ** 1.4 * ( 0.35 + 0.65 * ( p.z - trunk ) / ( tall - trunk ) ) ), rng.uniform( 0.85, 1.15 ) ), droop, 0.45, 2, rng.uniform( - 1, 1 ) )
	if fruit:
		for i in range( fruit[ 0 ] ):
			c = spots[ rng.randrange( clumps ) ]; n = ( ( c - mid ).normalized() + Vector( ( rng.uniform( - 1, 1 ), rng.uniform( - 1, 1 ), rng.uniform( - 1.1, 0.4 ) ) ) * 0.8 ).normalized(); ball( s, c + n * size * 0.85, fruit[ 1 ] * rng.uniform( 0.85, 1.12 ), times( mix( fruit[ 2 ], fruit[ 3 ], rng.random() ), rng.uniform( 0.9, 1.1 ) ) )
	return s

# A bough of it by itself, for the crowns right by the camera: leaves out from the middle of a round spray.
def bough( rng, leaves, long, broad, colours, bark, fruit=None, droop=0.4 ):
	s = Shape()
	for i in range( 9 ):
		a = i * 2 * PI / 9 + rng.uniform( - 0.3, 0.3 ); e = Vector( ( math.cos( a ) * 0.4, rng.uniform( - 0.1, 0.1 ), math.sin( a ) * 0.4 ) ); s.tube( [ Vector( ( 0, 0, 0 ) ), e * 0.5, e ], [ 0.012, 0.008, 0.003 ], [ bark ] * 3, 4 )
	for i in range( leaves ):
		a = rng.uniform( 0, 2 * PI ); r = 0.43 * rng.random() ** 0.55 * ( 0.88 + 0.12 * math.sin( a * 5 + 1 ) ); p = Vector( ( math.cos( a ) * r, rng.uniform( - 0.16, 0.1 ), math.sin( a ) * r ) )
		d = Vector( ( math.cos( a ) + rng.uniform( - 0.9, 0.9 ), rng.uniform( - 0.9, 0.3 ), math.sin( a ) + rng.uniform( - 0.9, 0.9 ) ) ).normalized(); shade = 0.72 + 0.5 * ( 0.1 - p.y ) / 0.26
		leaf( s, p, d, long * rng.uniform( 0.75, 1.15 ), broad * rng.uniform( 0.8, 1.1 ), times( mix( *colours, rng.random() ** 1.3 ), shade * rng.uniform( 0.88, 1.1 ) ), droop, 0.45, 3, rng.uniform( - 1, 1 ) )
	if fruit:
		for i in range( fruit[ 0 ] ): a = rng.uniform( 0, 2 * PI ); r = 0.34 * math.sqrt( rng.random() ); ball( s, Vector( ( math.cos( a ) * r, - 0.2, math.sin( a ) * r ) ), fruit[ 1 ], times( mix( fruit[ 2 ], fruit[ 3 ], rng.random() ), rng.uniform( 0.9, 1.1 ) ) )
	return s

# A palm's frond from p, its leaflets hanging off the rib. flat: laid out straight to be pictured.
def frond( s, rng, p, d, long, c, droop=1.5, flat=False ):
	n = 46; pts = [ p ]
	for i in range( n ):
		if not flat: d = ( d - Z * droop / n * ( 0.4 + 1.3 * i / n ) ).normalized()
		p = p + d * long / n; pts.append( p )
	s.tube( pts[ ::5 ], [ 0.028 * ( 1 - i / 10.5 ) + 0.004 for i in range( len( pts[ ::5 ] ) ) ], [ srgb( 0xa9a865 ) ] * len( pts[ ::5 ] ), 5 )
	for i in range( 5, n + 1 ):
		t = i / n; e = ( pts[ i ] - pts[ i - 1 ] ).normalized(); side = e.cross( Z ).normalized(); up = side.cross( e ); ln = long * 0.21 * math.sin( PI * min( 1, 0.16 + 0.8 * t ) ) ** 0.7
		for k in ( - 1, 1 ): leaf( s, pts[ i ], ( side * k + e * ( 0.55 + 0.5 * t ) + up * 0.15 ).normalized(), ln * rng.uniform( 0.9, 1.08 ), 0.05, times( c, rng.uniform( 0.82, 1.14 ) ), 0.05 if flat else 0.9, 0.35, 3 )

def palm( rng ):
	s = Shape(); bark = srgb( 0x8a7658 ); n = 24
	s.tube( [ Vector( ( 0.12 * math.sin( i / n * 2 ), 0, 5.0 * i / n ) ) for i in range( n + 1 ) ], [ 0.2 - 0.06 * i / n + 0.02 * ( i % 2 ) for i in range( n + 1 ) ], [ times( bark, 0.75 + 0.35 * ( i % 2 ) ) for i in range( n + 1 ) ], 9 )
	top = Vector( ( 0.11, 0, 5.0 ) ); dark, lit = srgb( 0x3f6b2a ), srgb( 0x83a344 )
	for i in range( 26 ): f = i / 25; frond( s, rng, top + Z * 0.1 * f, way( i * 2.4, - 0.25 + 1.5 * f ), 2.7 - 0.5 * f, mix( dark, lit, f ), 1.6 )
	for i in range( 22 ): a = i * 2.4; ball( s, top + way( a ) * 0.26 - Z * ( 0.12 + 0.012 * i ), 0.09, mix( srgb( 0xb0752a ), srgb( 0x86932e ), rng.random() ) )
	return s

def bananaleaf( s, rng, p, d, long, c, droop=1.2, flat=False ):
	n = 26; side = None; pts = []
	for i in range( n + 1 ): pts.append( p ); d = d if flat else ( d - Z * droop / n * ( 0.3 + 1.5 * i / n ) ).normalized(); p = p + d * long / n
	rib = srgb( 0xc3cf7c ); s.tube( pts[ ::5 ], [ 0.026 * ( 1 - i / 6 ) + 0.004 for i in range( len( pts[ ::5 ] ) ) ], [ rib ] * len( pts[ ::5 ] ), 5 )
	for k in ( - 1, 1 ):
		gone = 0
		for i in range( 3, n ):
			t = i / n; e = ( pts[ i + 1 ] - pts[ i ] ).normalized(); x = e.cross( Z ).normalized() * k; up = Vector( ( 0, 0, 1 ) ) if flat else x.cross( e ) * k; w = long * 0.135 * math.sin( PI * min( 1, 0.1 + 0.87 * t ) ) ** 0.55
			# (Torn across by the wind, here and there.)
			if rng.random() < 0.3: gone = rng.uniform( 0.0, 0.3 )
			drop = - 0.0 if flat else - 0.35 - gone; q = c if rng.random() > 0.08 else mix( c, srgb( 0xa98d45 ), 0.6 ); g = times( q, rng.uniform( 0.9, 1.1 ) )
			a, b = pts[ i ], pts[ i + 1 ] - e * long / n * 0.12 * ( gone > 0.12 )
			s.strip( [ [ a, b ], [ a + x * w * 0.5 + Z * w * drop * 0.3 + e * w * 0.12, b + x * w * 0.5 + Z * w * drop * 0.3 + e * w * 0.12 ], [ a + x * w + Z * w * drop + e * w * 0.3, b + x * w + Z * w * drop + e * w * 0.3 ] ], [ [ times( g, 1.15 ) ] * 2, [ g ] * 2, [ times( g, 0.9 ) ] * 2 ] )

def banana( rng ):
	s = Shape(); stem = srgb( 0x9a9a58 ); s.tube( [ Vector( ( 0, 0, 1.7 * i / 6 ) ) for i in range( 7 ) ], [ 0.13 - 0.05 * i / 6 for i in range( 7 ) ], [ times( mix( srgb( 0x7a6238 ), stem, i / 6 ), 0.85 + 0.15 * ( i % 2 ) ) for i in range( 7 ) ], 9 )
	for i in range( 11 ): f = i / 10; bananaleaf( s, rng, Z * ( 1.55 + 0.25 * f ), way( i * 2.4, 0.35 + 1.0 * f ), 1.95 - 0.35 * f, mix( srgb( 0x5f8f30 ), srgb( 0x9cc04c ), f ), 1.5 - 0.5 * f )
	b = Vector( ( 0.2, - 0.24, 1.55 ) ); s.tube( [ Z * 1.75, b + Z * 0.1, b - Z * 0.5 ], [ 0.03, 0.025, 0.02 ], [ stem ] * 3, 5 )
	for i in range( 36 ): a = i * 2.4; p = b - Z * ( 0.01 * i ) + way( a ) * 0.05; s.tube( [ p, p + way( a ) * 0.07, p + way( a ) * 0.1 + Z * 0.08 ], [ 0.012, 0.018, 0.006 ], [ srgb( 0x9db24a ), srgb( 0xb2bf4c ), srgb( 0x7f8f3c ) ], 5 )
	return s

G = lambda a, b: ( srgb( a ), srgb( b ) )
BARK, GREY, DARK = srgb( 0x6b543c ), srgb( 0x8a7f6c ), srgb( 0x54402e )
# The row crops. make: a plant; every: m apart along a row; long, tall: what its picture shows (m); at: where its rows are
# across the picture from above, which is `across` m wide; light: how light the picture comes out.
ROWS = {
	'field': dict( make=lambda r: blades( r, 0.46, 0.12, 34, 0.0065, G( 0x6d8f3c, 0xa3b456 ), 0.9 ), kinds=9, every=0.05, long=2, tall=0.55, depth=( - 0.05, 0.05 ), across=1.2, at=[ ( k + 0.5 ) * 0.15 - 0.6 for k in range( 8 ) ], light=0.27 ),
	'soy': dict( make=lambda r: bush( r, 0.72, 0.6, 210, 0.085, 0.065, G( 0x4f7f2e, 0x86aa45 ), 'dome', three=True, wood=srgb( 0x7a7a44 ) ), kinds=6, every=0.16, long=2, tall=0.85, across=1.5, at=[ - 0.375, 0.375 ], light=0.2 ),
	'pulse': dict( make=lambda r: bush( r, 0.5, 0.52, 620, 0.055, 0.026, G( 0x6f9a48, 0xaac56e ), 'dome', wood=srgb( 0x8f9a58 ), bloom=( 16, 0.018, srgb( 0xf0ecf2 ) ) ), kinds=6, every=0.14, long=2, tall=0.6, across=1.2, at=[ - 0.4, 0, 0.4 ], light=0.27 ),
	'potato': dict( make=lambda r: bush( r, 0.52, 0.66, 420, 0.095, 0.055, G( 0x47752f, 0x7ba045 ), 'dome', wood=srgb( 0x6f8a48 ), bloom=( 14, 0.02, srgb( 0xf2eef6 ) ) ), kinds=6, every=0.3, long=2.1, tall=0.62, across=2.2, at=[ - 0.733, 0, 0.733 ], light=0.2 ),
	'lettuce': dict( make=lambda r: rosette( r, r.uniform( 0.36, 0.44 ), 26, G( 0x5f9434, 0xc2d873 ) ) if r.random() < 0.6 else rosette( r, 0.42, 22, G( 0x587f5c, 0x9fbd92 ), srgb( 0xb7cf9c ) ), kinds=8, every=0.35, long=2.1, tall=0.34, across=2.2, at=[ - 0.733, 0, 0.733 ], light=0.3 ),
	'lavender': dict( one=( 1.1, 2 ), make=lavender, kinds=5, every=0.5, long=2, tall=0.8, across=2.4, at=[ - 0.6, 0.6 ], light=0.24 ),
	'cotton': dict( one=( 0.86, 3 ), make=lambda r: bush( r, 0.98, 0.72, 150, 0.1, 0.095, G( 0x5f7038, 0x93824a ), 'vase', stems=16, wood=srgb( 0x6d4a34 ), fruit=( 74, 0.034, srgb( 0xf4f1e8 ) ), oval=0.36 ), kinds=6, every=0.34, long=2.04, tall=1.12, across=2.4, at=[ - 0.6, 0.6 ], light=0.3 ),
	'berry': dict( one=( 1.3, 2 ), make=lambda r: bush( r, 1.35, 1.12, 3000, 0.07, 0.04, G( 0x3f6d35, 0x86a452 ), 'vase', stems=18, wood=srgb( 0x7a5038 ), fruit=( 420, 0.014, srgb( 0x46588f ) ) ), kinds=5, every=0.8, long=2.4, tall=1.5, across=3, at=[ 0 ], light=0.17 ),
	'tea': dict( make=lambda r: bush( r, 0.92, 0.62, 2600, 0.075, 0.036, G( 0x2f6630, 0x9cbf4c ), 'box', 0.14, 1.12, 5, droop=0.1 ), kinds=5, every=0.6, long=2.4, tall=1.02, across=1.9, at=[ 0 ], light=0.2 ),
	'coffee': dict( one=( 1.55, 2 ), make=lambda r: bush( r, 1.72, 1.3, 1900, 0.14, 0.062, G( 0x23582a, 0x5b8f3a ), 'dome', 0.08, stems=20, wood=srgb( 0x7a684c ), fruit=( 170, 0.017, srgb( 0xb52a22 ) ), droop=0.9 ), kinds=5, every=1.1, long=2.2, tall=1.9, across=3, at=[ 0 ], light=0.14 ),
	'nursery': dict( one=( 0.78, 3 ), make=lambda r: ( lambda k: bush( r, 1.25, 0.62, 5200, 0.07, 0.014, G( 0x2f6240, 0x6d9a58 ), 'cone', 0.06, wood=BARK, droop=0.2 ) if k == 0 else bush( r, 0.72, 0.7, 2600, 0.05, 0.032, G( 0x3f7434, 0x86ab4a ), 'dome', 0.1, wood=BARK ) if k == 1 else bush( r, 0.95, 0.6, 1500, 0.065, 0.04, G( 0x6f4636, 0x9a7650 ), 'dome', 0.12, wood=BARK ) )( r.kind ), kinds=6, every=0.7, long=2.1, tall=1.4, across=2.6, at=[ - 0.65, 0.65 ], light=0.17 ),
	'rice': dict( make=lambda r: blades( r, 0.78, 0.2, 60, 0.006, G( 0x7fa03c, 0xc2c45c ), 1.0, 15, srgb( 0xd2b75a ) ), kinds=8, every=0.18, long=1.98, tall=0.9, across=1.2, at=[ - 0.45, - 0.15, 0.15, 0.45 ], light=0.3 ),
	'vine': dict( make=lambda r: vine( r, r.kind == 0 ), kinds=5, every=1.1, long=3.3, tall=2.05, across=2.8, at=[ 0 ], light=0.19, turn=False, order=True ),
	'hop': dict( make=hop, kinds=4, every=0.85, long=1.7, tall=5.6, across=3.4, at=[ 0 ], light=0.18, scale=0.62 ),
	'sunflower': dict( make=sunflower, kinds=8, every=0.25, long=2, tall=1.9, across=2.4, at=[ - 0.8, 0, 0.8 ], light=0.25, turn=False ),
}
FRUIT = {
	'orchard': dict( tree=dict( tall=3.5, wide=3.5, leaves=17000, long=0.12, broad=0.06, colours=G( 0x41702c, 0x8bab48 ), bark=BARK ), fruit=( 46, 0.042, srgb( 0xd98a3c ), srgb( 0xc9552c ) ), bough=dict( leaves=520, long=0.12, broad=0.055 ), light=0.17 ),
	'apple': dict( tree=dict( tall=3.3, wide=2.9, leaves=15000, long=0.105, broad=0.066, colours=G( 0x3f6d2d, 0x86a848 ), bark=GREY ), fruit=( 170, 0.046, srgb( 0xc02a22 ), srgb( 0xd9713a ) ), bough=dict( leaves=520, long=0.11, broad=0.064 ), light=0.17 ),
	'cherry': dict( tree=dict( tall=3.7, wide=3.4, leaves=15000, long=0.13, broad=0.066, colours=G( 0x35642a, 0x7ba23f ), bark=DARK, droop=1.1 ), fruit=( 420, 0.021, srgb( 0x9e1220 ), srgb( 0xc92a2c ) ), bough=dict( leaves=430, long=0.14, broad=0.06, droop=0.9 ), light=0.16 ),
	'citrus': dict( tree=dict( tall=3.1, wide=3.2, leaves=17000, long=0.105, broad=0.058, colours=G( 0x24562a, 0x5c8f36 ), bark=GREY, trunk=0.45, clumps=34 ), fruit=( 190, 0.05, srgb( 0xf08a12 ), srgb( 0xf2ab2c ) ), bough=dict( leaves=620, long=0.1, broad=0.05 ), light=0.15 ),
	'olive': dict( tree=dict( tall=3.6, wide=3.7, leaves=26000, long=0.1, broad=0.03, colours=G( 0x66785a, 0xaab394 ), bark=GREY, clumps=22, flat=0.9 ), fruit=None, bough=dict( leaves=1100, long=0.1, broad=0.026 ), light=0.24 ),
	'nut': dict( tree=dict( tall=3.9, wide=3.7, leaves=16000, long=0.13, broad=0.06, colours=G( 0x4f7d33, 0x97b355 ), bark=DARK ), fruit=( 90, 0.03, srgb( 0x9fb46a ), srgb( 0x8a9a5a ) ), bough=dict( leaves=480, long=0.14, broad=0.056 ), light=0.2 ),
}

# Its middle colour brought to so light, colour kept: what's deep in the row stays dark.
LIGHT = {}
def level( im, name, above ):
	a = np.asarray( im ).astype( np.float32 ) / 255; c, al = a[ ..., :3 ], a[ ..., 3: ]
	lin = np.where( c <= 0.04045, c / 12.92, ( ( c + 0.055 ) / 1.055 ) ** 2.4 ); half = slice( 0, None ) if above else slice( 0, a.shape[ 0 ] * 7 // 10 )
	mid = ( lin * al )[ half ].sum( ( 0, 1 ) ) / al[ half ].sum(); gain = LIGHT.get( name, 0.2 ) / float( mid @ np.array( [ 0.2126, 0.7152, 0.0722 ] ) )
	lin = lin * gain
	# (Its greens calmed: under the game's sun and sky they come out much brighter than they went in.)
	grey = ( lin @ np.array( [ 0.2126, 0.7152, 0.0722 ], np.float32 ) )[ ..., None ]; green = np.clip( ( lin[ ..., 1: 2 ] - np.maximum( lin[ ..., :1 ], lin[ ..., 2: ] ) ) / ( grey + 1e-4 ) * 4, 0, 1 )
	lin = lin * ( 1 - 0.3 * green ) + grey * np.array( [ 1.06, 0.98, 0.72 ], np.float32 ) * 0.3 * green; lin = lin * ( 1 - 0.14 * green )
	lin = np.where( lin > 0.7, 0.7 + 0.3 * np.tanh( ( lin - 0.7 ) / 0.3 ), lin )
	out = np.where( lin <= 0.0031308, lin * 12.92, 1.055 * np.maximum( lin, 1e-6 ) ** ( 1 / 2.4 ) - 0.055 )
	return Image.fromarray( ( np.concatenate( [ out, al ], -1 ) * 255 + 0.5 ).astype( np.uint8 ), 'RGBA' )
K.level = level

def shoot( name, wide, high, px, light, build, above=False ):
	LIGHT[ name ] = light; file = os.path.join( OUT, name + '.png' )
	fresh = ONLY and name.split( '-' )[ 0 ] in ONLY or not AGAIN or not os.path.exists( file )
	if not fresh: return level( Image.open( file ).convert( 'RGBA' ), name, above )
	made = build(); was, K.AGAIN = K.AGAIN, False
	im = K.shoot( name, wide, high, px, above ); K.AGAIN = was; K.clear( made ); print( 'made', name, flush=True )
	return im

# --- painted, not modelled: what a farm's bales, bins and glasshouses are covered in ----------------------------------------
def noise( h, w, cells, seed ):
	g = np.random.default_rng( seed ).random( ( cells[ 0 ], cells[ 1 ] ) ).astype( np.float32 )
	return np.asarray( Image.fromarray( ( np.pad( g, 1, mode='wrap' ) * 255 ).astype( np.uint8 ) ).resize( ( w, h ), Image.BICUBIC ), np.float32 ) / 255
def paint( rgb ): return Image.fromarray( ( np.clip( np.concatenate( [ rgb, np.ones( rgb.shape[ :2 ] + ( 1, ) ) ], - 1 ), 0, 1 ) * 255 ).astype( np.uint8 ), 'RGBA' )
def hexed( h ): return np.array( [ ( h >> s & 255 ) / 255 for s in ( 16, 8, 0 ) ], np.float32 )
def straw( h, w, seed, flat=True ):
	n = sum( noise( h, w, ( h // a, max( 2, w // b ) ) if flat else ( max( 2, h // b ), w // a ), seed + i ) * k for i, ( a, b, k ) in enumerate( ( ( 2, 40, 0.4 ), ( 3, 90, 0.35 ), ( 9, 60, 0.25 ) ) ) )
	return hexed( 0x8f7538 ) + ( hexed( 0xe6cd8a ) - hexed( 0x8f7538 ) ) * np.clip( ( n - 0.25 ) * 1.9, 0, 1 )[ ..., None ]
def baleside( w, h ):
	c = straw( h, w, 3 ); y = np.arange( h )[ :, None, None ] / h; return paint( c * ( 0.93 + 0.07 * np.sin( np.arange( w )[ None, :, None ] / w * 2 * PI * 26 ) ) * ( 0.96 + 0.04 * np.sin( y * 60 ) ) )
def baleend( w, h ):
	y, x = np.mgrid[ 0:h, 0:w ] / w * 2 - 1; r = np.hypot( x, y ); a = np.arctan2( y, x ); n = noise( h, w, ( 40, 40 ), 5 ); m = noise( h, w, ( 90, 90 ), 6 )
	ring = 0.5 + 0.5 * np.sin( ( r * 13 + a / ( 2 * PI ) + n * 0.35 ) * 2 * PI ); c = hexed( 0x86692f ) + ( hexed( 0xe0c67f ) - hexed( 0x86692f ) ) * np.clip( ring * 0.55 + m * 0.6 - 0.1, 0, 1 )[ ..., None ]
	return paint( c * ( 1 - 0.25 * np.clip( ( r - 0.9 ) / 0.1, 0, 1 ) )[ ..., None ] )
def square( w, h ):
	# (Square bales in a stack: three high, bond like bricks, a string or two round each.)
	c = straw( h, w, 9 ); y, x = np.mgrid[ 0:h, 0:w ]; row = y * 3 // h; u = ( x / w * 2 + row * 0.5 ) % 1; v = ( y * 3 / h ) % 1; own = np.sin( ( np.floor( x / w * 2 + row * 0.5 ) % 2 * 3.1 + row ) * 12.9 ) * 0.07
	edge = np.minimum( np.minimum( u, 1 - u ) * 6, np.minimum( v, 1 - v ) * 3 ); c = c * ( 1 + own )[ ..., None ] * ( 0.38 + 0.62 * np.clip( edge * 5, 0, 1 ) )[ ..., None ]
	return paint( c * np.where( ( abs( u - 0.3 ) < 0.008 ) | ( abs( u - 0.7 ) < 0.008 ), 0.7, 1 )[ ..., None ] )
def steel( w, h ):
	y, x = np.mgrid[ 0:h, 0:w ].astype( np.float32 ); k = 0.5 + 0.5 * np.sin( y / h * 2 * PI * 40 ); c = hexed( 0x9aa1a4 ) + ( hexed( 0xdfe4e4 ) - hexed( 0x9aa1a4 ) ) * k[ ..., None ]
	sheet = ( y / h * 8 ) % 1; col = ( x / w * 4 + np.floor( y / h * 8 ) * 0.5 ) % 1; seam = ( sheet < 0.03 ) | ( col < 0.008 ); c = c * np.where( seam, 0.68, 1 )[ ..., None ]
	bolt = ( np.minimum( col, 1 - col ) < 0.02 ) & ( ( y / h * 64 ) % 1 < 0.35 ); c = np.where( bolt[ ..., None ], c * 0.62, c ); c *= ( 0.9 + 0.16 * noise( h, w, ( 3, 40 ), 2 ) )[ ..., None ]; c *= ( 0.94 + 0.1 * np.sin( np.floor( y / h * 8 ) * 7.1 + np.floor( x / w * 4 + np.floor( y / h * 8 ) * 0.5 ) % 4 * 2.3 ) )[ ..., None ]
	rust = np.clip( noise( h, w, ( 4, 60 ), 8 ) * noise( h, w, ( 12, 24 ), 9 ) * 2.6 - 1.0, 0, 1 ) * 0.25; return paint( c * ( 1 - rust[ ..., None ] ) + hexed( 0x8a5c3c ) * rust[ ..., None ] )
# A glasshouse's wall (4 m by 2.6, its beds of green seen through it, dimly) and its roof's panes.
def glass( w, h, roof ):
	y, x = np.mgrid[ 0:h, 0:w ].astype( np.float32 ); v, u = y / h, x / w; sky = hexed( 0xc4d6da ) + ( hexed( 0xe8f0ef ) - hexed( 0xc4d6da ) ) * ( noise( h, w, ( 2, 4 ), 4 ) * ( 1 - v ) )[ ..., None ]
	leafy = noise( h, w, ( 24, 48 ), 11 ) * 0.6 + noise( h, w, ( 60, 120 ), 12 ) * 0.4; green = hexed( 0x35562f ) + ( hexed( 0x8fae62 ) - hexed( 0x35562f ) ) * np.clip( leafy * 1.6 - 0.3, 0, 1 )[ ..., None ]
	see = 0.32 if roof else 0.62; tops = 0.42 + 0.1 * noise( h, w, ( 2, 18 ), 13 ); k = np.full( ( h, w ), see * 0.7 ) * np.clip( noise( h, w, ( 6, 9 ), 15 ) * 1.6 - 0.2, 0, 1 ) if roof else np.where( v > tops, see, 0.05 ); c = sky * ( 1 - k[ ..., None ] ) + green * k[ ..., None ]
	c = c * ( 1 + 0.05 * np.sin( np.floor( u * 6 ) * 5.1 + np.floor( v * ( 4 if roof else 3 ) ) * 2.7 ) )[ ..., None ]
	bar = lambda t, n, half: np.minimum( ( t * n ) % 1, 1 - ( t * n ) % 1 ) / n < half
	frame = bar( u, 6, 0.0035 ) | bar( v, 4 if roof else 3, 0.006 ); thick = bar( u, 1, 0.011 ) | ( v < 0.03 ) | ( v > 0.965 ); c = np.where( frame[ ..., None ], hexed( 0xaeb9ba ), c ); c = np.where( thick[ ..., None ], hexed( 0xf0f3f2 ) * 0.95, c )
	if not roof: c = np.where( ( v > 0.86 )[ ..., None ], hexed( 0xb9b7af ) * ( 0.9 + 0.12 * noise( h, w, ( 30, 60 ), 14 ) )[ ..., None ], c )
	return paint( c )
def barkpaint( w, h ):
	n = noise( h, w, ( 6, 30 ), 21 ) * 0.6 + noise( h, w, ( 20, 60 ), 22 ) * 0.4; return paint( hexed( 0x4a392a ) + ( hexed( 0x9a8468 ) - hexed( 0x4a392a ) ) * np.clip( n * 1.7 - 0.35, 0, 1 )[ ..., None ] )

# --- the sheets --------------------------------------------------------------------------------------------------------------
SIZE = 2048
def shrunk( im, k ):
	a = np.asarray( im ).astype( np.float32 ); a[ ..., :3 ] *= a[ ..., 3: ] / 255; size = ( round( im.width * k ), round( im.height * k ) )
	a = np.stack( [ np.asarray( Image.fromarray( a[ ..., i ] ).resize( size, Image.BOX ) ) for i in range( 4 ) ], - 1 ); a[ ..., :3 ] *= 255 / np.maximum( a[ ..., 3: ], 1 ); return Image.fromarray( np.clip( a + 0.5, 0, 255 ).astype( np.uint8 ), 'RGBA' )
# (As large as they all fit.)
def sheet( file, pictures ):
	for k in range( 100, 60, - 2 ):
		try: return laid( file, pictures if k == 100 else [ ( n, shrunk( p, k / 100 ), a ) for n, p, a in pictures ] )
		except OverflowError: pass
def laid( file, pictures ):
	# Tallest first along shelves, a gap between, the bottom right corner left white.
	im = Image.new( 'RGBA', ( SIZE, SIZE ) ); cells = {}; shelves = []; foot = 0
	for name, pic, about in sorted( pictures, key=lambda p: - p[ 1 ].height ):
		w, h = pic.size; room = next( ( s for s in shelves if s[ 0 ] + w <= s[ 3 ] and h <= s[ 2 ] ), None )
		if room is None: room = [ 0, foot, h, SIZE if foot + h < 1976 else 1976 ]; shelves.append( room ); foot += h + 8
		if room[ 1 ] + h > SIZE: raise OverflowError
		im.paste( pic, ( room[ 0 ], room[ 1 ] ) ); cells[ name ] = { 'at': [ room[ 0 ], room[ 1 ], w, h ], **about }; room[ 0 ] += w + 8
	im.paste( ( 255, 255, 255, 255 ), ( 1984, 1984, 2048, 2048 ) ); whole = K.bled( im ); print( file, 'filled to', foot )
	whole.save( os.path.join( K.KIT, f'{ file }.webp' ), quality=80, alpha_quality=80, exact=True, method=6 )
	whole.resize( ( 1024, 1024 ), Image.BOX ).save( os.path.join( K.KIT, f'{ file }-small.webp' ), quality=78, alpha_quality=80, exact=True, method=6 ); whole.save( os.path.join( OUT, f'{ file }.png' ) )
	return cells

def mesh_all( name, make, kinds, seed ):
	out = []
	for i in range( kinds ): r = random.Random( seed + i * 101 ); r.kind = i % 3; out.append( make( r ).mesh( f'{ name }{ i }' ) )
	return out

def main():
	PX, pictures = 290, []
	for n, ( name, k ) in enumerate( ROWS.items() ):
		rng = random.Random( 100 + n ); long, tall, every = k[ 'long' ], k[ 'tall' ], k[ 'every' ]; px = PX * k.get( 'scale', 1 ); held = []
		def meshes( k=k, name=name, n=n ):
			if not held: held.extend( mesh_all( name, k[ 'make' ], k[ 'kinds' ], 1000 * n ) )
			return held
		def spots( across, long, k=k, every=every, rng=rng ):
			out = []; count = round( long / every )
			for y in across:
				for i in range( count ):
					x = ( i + 0.5 ) * every - long / 2; one = ( i % k[ 'kinds' ] if k.get( 'order' ) else rng.randrange( k[ 'kinds' ] ), rng.uniform( 0, 2 * PI ) if k.get( 'turn', True ) and name != 'tea' else rng.uniform( - 0.15, 0.15 ) if name == 'sunflower' else 0, rng.uniform( 0.93, 1.07 ) )
					for w in ( - long, 0, long ):
						if abs( x + w ) < long / 2 + 1.2: out.append( ( one[ 0 ], x + w, y, one[ 1 ], one[ 2 ] ) )
			return out
		pictures.append( ( name, shoot( name, long, tall, ( round( long * px ), round( tall * px ) ), k[ 'light' ], lambda: K.plant( meshes(), spots( k.get( 'depth', ( 0, ) ), long ) ) ), { 'long': long, 'tall': tall, 'every': every } ) )
		if 'one' in k:
			# (Some by themselves, their outline whole: what stands alone, right by the camera.)
			wide, count = k[ 'one' ]; pictures.append( ( name + 'One', shoot( name + '-one', wide * count, tall, ( round( wide * count * px * 0.8 ), round( tall * px * 0.8 ) ), k[ 'light' ], lambda: K.plant( meshes(), [ ( i, ( i + 0.5 - count / 2 ) * wide, 0, i * 1.9, 0.98 ) for i in range( count ) ] ) ), { 'long': wide * count, 'tall': tall, 'every': wide } ) )
		top = min( 200, 512 / long, 512 / k[ 'across' ] ) * ( 1 if name != 'hop' else 0.7 )
		# (A row past each side too: a wide one's leaves carry on into the next.)
		pictures.append( ( name + 'Top', shoot( name + '-top', long, k[ 'across' ], ( round( long * top ), round( k[ 'across' ] * top ) ), k[ 'light' ], lambda: K.plant( meshes(), spots( [ y + o for o in ( - k[ 'across' ], 0, k[ 'across' ] ) for y in k[ 'at' ] ], long ) ), True ), { 'long': long, 'across': k[ 'across' ] } ) )
	cells = { 'rows': sheet( 'farm-rows', pictures ) }

	pictures = []
	for n, ( name, k ) in enumerate( FRUIT.items() ):
		t, light = k[ 'tree' ], k[ 'light' ]; held = []; wide = 4.4
		def one( k=k, n=n ):
			if not held: held.append( tree( random.Random( 50 + n ), fruit=k[ 'fruit' ], **k[ 'tree' ] ).mesh( name ) )
			return K.plant( held, [ ( 0, 0, 0, 0, 1 ) ] )
		def spray( k=k, n=n ):
			f = k[ 'fruit' ]; f = f and ( max( 3, min( 14, f[ 0 ] // 14 ) ), f[ 1 ] * 1.05, f[ 2 ], f[ 3 ] ); o = K.plant( [ bough( random.Random( 70 + n ), colours=t[ 'colours' ], bark=t[ 'bark' ], fruit=f, **k[ 'bough' ] ).mesh( name + 'b' ) ], [ ( 0, 0, 0, 0, 1 ) ] ); o[ 0 ].location.z = 0.55; return o
		pictures.append( ( name, shoot( name, wide, 4.2, ( 448, 428 ), light, one ), { 'long': wide, 'tall': 4.2 } ) )
		pictures.append( ( name + 'Top', shoot( name + '-top', wide, wide, ( 256, 256 ), light, one, True ), { 'long': wide, 'across': wide } ) )
		pictures.append( ( name + 'Bough', shoot( name + '-bough', 1.1, 1.1, ( 320, 320 ), light * 1.1, spray ), { 'long': 1.1, 'tall': 1.1 } ) )
	for name, make, wide, tall, px, leafy in ( ( 'palm', palm, 5.6, 6.6, 76, lambda s, r: frond( s, r, Vector( ( - 1.35, 0, 0 ) ), Vector( ( 1, 0, 0 ) ), 2.7, srgb( 0x5f8a36 ), flat=True ) ), ( 'banana', banana, 4.2, 3.6, 100, lambda s, r: bananaleaf( s, r, Vector( ( - 1.35, 0, 0 ) ), Vector( ( 1, 0, 0 ) ), 2.7, srgb( 0x7fae40 ), flat=True ) ) ):
		held = []
		def one():
			if not held: held.append( make( random.Random( 5 ) ).mesh( name ) )
			return K.plant( held, [ ( 0, 0, 0, 0, 1 ) ] )
		def leafed(): s = Shape(); leafy( s, random.Random( 6 ) ); return K.plant( [ s.mesh( name + 'l' ) ], [ ( 0, 0, 0, 0, 1 ) ] )
		pictures.append( ( name, shoot( name, wide, tall, ( round( wide * px ), round( tall * px ) ), 0.17, one ), { 'long': wide, 'tall': tall } ) )
		pictures.append( ( name + 'Top', shoot( name + '-top', wide, wide, ( 288, 288 ), 0.17, one, True ), { 'long': wide, 'across': wide } ) )
		pictures.append( ( name + 'Leaf', shoot( name + '-leaf', 2.8, 1.2, ( 640, 274 ), 0.2, leafed, True ), { 'long': 2.8, 'across': 1.2 } ) )
	for name, pic in ( ( 'baleSide', baleside( 256, 256 ) ), ( 'baleEnd', baleend( 256, 256 ) ), ( 'stack', square( 384, 256 ) ), ( 'steel', steel( 512, 384 ) ), ( 'glass', glass( 512, 320, False ) ), ( 'glassRoof', glass( 512, 320, True ) ), ( 'bark', barkpaint( 96, 256 ) ) ): pictures.append( ( name, pic, {} ) )
	cells[ 'trees' ] = sheet( 'farm-trees', pictures )

	with open( os.path.join( HERE, 'src', 'drive-app', 'city', 'farm-cells.js' ), 'w' ) as f:
		f.write( '// Made by scripts/blender/city-farms.py: where each picture is on farm-rows.webp and farm-trees.webp (px of 2048: left,\n// top, wide, high), and what it shows (m): long, and tall from the side or across from above; every: a plant to so much of it.\n' )
		for key, name in ( ( 'rows', 'ROW_CELLS' ), ( 'trees', 'TREE_CELLS' ) ):
			f.write( f'export const { name } = {{\n' )
			for cell, about in cells[ key ].items(): f.write( f'\t{ cell }: {{ ' + ', '.join( f'{ a }: { "[ " + ", ".join( map( str, b ) ) + " ]" if isinstance( b, list ) else b }' for a, b in about.items() ) + ' },\n' )
			f.write( '};\n' )

if __name__ == '__main__': main()
