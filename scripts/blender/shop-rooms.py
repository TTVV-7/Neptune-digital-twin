"""What's inside City Drive's shops, seen through their windows (shops.js): eight kinds of shop, each
in four pictures the window's shader stacks at different depths so they slide past each other as you
drive by: the back wall, what stands in the middle of the room, what's set in the window, and a side
wall. All modelled here from plain shapes (no pictures, no brands) and rendered with Cycles.

	python shop-rooms.py <out folder> [only,these,kinds]	(Blender's Python: renders)
	python shop-rooms.py <out folder> pack		(one with numpy and Pillow: packs)

Writes shop-rooms.webp (2048 px, 4 x 8 cells of 512 x 256: 5.6 x 2.8 m each) and shop-rooms-small.webp
(1024 px, phones). Rows, top down: KINDS.
"""
import math
import os
import random
import sys

try: import bpy
except ImportError: bpy = None	# packing only

KINDS = [ 'cafe', 'food', 'bar', 'fashion', 'grocery', 'health', 'office', 'goods' ]
W, H = 512, 256
WIDE, HIGH, DEEP = 5.6, 2.8, 5.6

mats = {}


def mat( rgb, rough = 0.6, glow = 0, metal = 0 ):
	key = ( tuple( round( c, 3 ) for c in rgb ), rough, glow, metal )
	if key in mats: return mats[ key ]
	m = bpy.data.materials.new( 'm' )
	m.use_nodes = True
	b = m.node_tree.nodes[ 'Principled BSDF' ]
	b.inputs[ 'Base Color' ].default_value = ( *rgb, 1 )
	b.inputs[ 'Roughness' ].default_value = rough
	b.inputs[ 'Metallic' ].default_value = metal
	if glow:
		b.inputs[ 'Emission Color' ].default_value = ( *rgb, 1 )
		b.inputs[ 'Emission Strength' ].default_value = glow
	mats[ key ] = m
	return m


def hexa( h ):
	return tuple( ( int( h[ i:i + 2 ], 16 ) / 255 ) ** 2.2 for i in ( 1, 3, 5 ) )


WOOD, DARKWOOD, PALEWOOD = hexa( '#8a5f3c' ), hexa( '#4a2f20' ), hexa( '#c8a578' )
BLACK, STEEL, WHITE, CREAM = hexa( '#1c1c1e' ), hexa( '#a8adb0' ), hexa( '#eeece6' ), hexa( '#e6dac2' )


# Everything's built straight into one mesh a material: ( x across, y into the room, z up ).
class Build:

	def __init__( self ): self.parts = {}

	def add( self, verts, faces, m, smooth = False ):
		v, f, s = self.parts.setdefault( m.name, ( [], [], [] ) )
		k = len( v )
		v.extend( verts )
		f.extend( [ [ i + k for i in face ] for face in faces ] )
		s.extend( [ smooth ] * len( faces ) )

	def box( self, x, y, z, w, d, h, m, turn = 0 ):
		c, s = math.cos( turn ), math.sin( turn )
		v = []
		for zz in ( z, z + h ):
			for a, b in ( ( - 1, - 1 ), ( 1, - 1 ), ( 1, 1 ), ( - 1, 1 ) ):
				px, py = a * w / 2, b * d / 2
				v.append( ( x + px * c - py * s, y + px * s + py * c, zz ) )
		self.add( v, [ ( 0, 3, 2, 1 ), ( 4, 5, 6, 7 ), ( 0, 1, 5, 4 ), ( 1, 2, 6, 5 ), ( 2, 3, 7, 6 ), ( 3, 0, 4, 7 ) ], m )

	# A turned shape: [ ( radius, height ) ... ] up from z.
	def lathe( self, x, y, z, profile, m, n = 14, squash = 1 ):
		v, f = [], []
		for r, h in profile:
			for i in range( n ):
				a = i / n * math.tau
				v.append( ( x + math.cos( a ) * r, y + math.sin( a ) * r * squash, z + h ) )
		for j in range( len( profile ) - 1 ):
			for i in range( n ): f.append( ( j * n + i, j * n + ( i + 1 ) % n, ( j + 1 ) * n + ( i + 1 ) % n, ( j + 1 ) * n + i ) )
		f.append( tuple( reversed( range( n ) ) ) )
		f.append( tuple( ( len( profile ) - 1 ) * n + i for i in range( n ) ) )
		self.add( v, f, m, True )

	def ball( self, x, y, z, r, m, tall = 1, n = 10 ):
		self.lathe( x, y, z, [ ( max( 0.001, r * math.sin( i / 7 * math.pi ) ), - r * tall * math.cos( i / 7 * math.pi ) ) for i in range( 8 ) ], m, n )

	def make( self ):
		out = []
		for name, ( v, f, s ) in self.parts.items():
			me = bpy.data.meshes.new( name )
			me.from_pydata( v, [], f )
			me.polygons.foreach_set( 'use_smooth', s )
			me.materials.append( bpy.data.materials[ name ] )
			o = bpy.data.objects.new( name, me )
			bpy.context.collection.objects.link( o )
			out.append( o )
		return out


rnd = random.Random( 5 )
pick = rnd.choice

BOTTLES = [ hexa( c ) for c in ( '#2f4a2a', '#5a2a18', '#7a4a1c', '#c9b98a', '#24343a', '#8a1f22', '#d9d4c4', '#b8862c' ) ]
GOODS = [ hexa( c ) for c in ( '#c0392b', '#e0a030', '#2f6f9f', '#3a7a55', '#f0ead8', '#7a4a9a', '#e8742c', '#5fa8a0', '#d9d2c0', '#30343c' ) ]
CLOTHS = [ hexa( c ) for c in ( '#24303f', '#b8a88f', '#7a2e33', '#e6e0d4', '#4f5a46', '#c98f6a', '#1f1f22', '#8fa3b0', '#d8b8b0', '#6a5a7a' ) ]
SOFT = [ hexa( c ) for c in ( '#ffffff', '#dfeef0', '#9fd0c0', '#f0c8c8', '#7fb0d0', '#e8e4c8', '#c0e0b0', '#5a90b8' ) ]


def bottle( b, x, y, z, tall = 0.3, m = None ):
	m = m or mat( pick( BOTTLES ), 0.15 )
	t = tall * rnd.uniform( 0.85, 1.1 )
	b.lathe( x, y, z, [ ( 0.036, 0 ), ( 0.036, t * 0.58 ), ( 0.013, t * 0.76 ), ( 0.013, t ) ], m, 8 )
	if rnd.random() < 0.7: b.lathe( x, y, z + t * 0.16, [ ( 0.038, 0 ), ( 0.038, t * 0.26 ) ], mat( pick( [ CREAM, WHITE, hexa( '#c9b070' ) ] ) ), 8 )


# Shelves along x, from x0 to x1, at y (their back), `levels` heights; `fill( b, x, y, z, room )` puts
# one thing on and says how wide it was.
def shelves( b, x0, x1, y, levels, fill, m, deep = 0.32, room = 0.36, ends = True, back = None, floor = 0 ):
	for i, z in enumerate( levels ):
		b.box( ( x0 + x1 ) / 2, y - deep / 2, z - 0.03, x1 - x0, deep, 0.03, m )
		x = x0 + 0.06
		while x < x1 - 0.06:
			if rnd.random() < 0.06:
				x += rnd.uniform( 0.05, 0.15 )
				continue
			x += fill( b, x, y - deep * 0.55, z, room )
	top = max( levels ) + room + 0.04
	if ends:
		for x in ( x0, x1 ): b.box( x, y - deep / 2, floor, 0.04, deep, top - floor, m )
		b.box( ( x0 + x1 ) / 2, y - deep / 2, top, x1 - x0 + 0.04, deep, 0.05, m )
	if back: b.box( ( x0 + x1 ) / 2, y - 0.01, floor, x1 - x0, 0.02, top - floor, back )


def boxes( palette, low = 0.4 ):
	def fill( b, x, y, z, room ):
		w, h = rnd.uniform( 0.06, 0.17 ), rnd.uniform( low, 0.92 ) * room
		c = pick( palette )
		n = pick( [ 1, 2, 2, 3 ] )
		for i in range( n ):
			b.box( x + ( i + 0.5 ) * ( w + 0.008 ), y, z, w, 0.2, h, mat( c, 0.5 ) )
			b.box( x + ( i + 0.5 ) * ( w + 0.008 ), y - 0.101, z + h * 0.3, w * 0.7, 0.004, h * 0.3, mat( pick( [ WHITE, CREAM, BLACK, pick( palette ) ] ), 0.5 ) )
		return n * ( w + 0.008 ) + 0.01
	return fill


def bottles( b, x, y, z, room ):
	bottle( b, x + 0.045, y, z, min( 0.32, room * 0.92 ) )
	if rnd.random() < 0.5: bottle( b, x + 0.045, y + 0.09, z, min( 0.32, room * 0.92 ) )
	return 0.095


def books( b, x, y, z, room ):
	if rnd.random() < 0.12:
		w = 0.2
		b.box( x + w / 2, y - 0.05, z, w, 0.03, room * 0.75, mat( pick( GOODS ), 0.5 ) )
		b.box( x + w / 2, y - 0.067, z + room * 0.45, w * 0.7, 0.003, room * 0.12, mat( WHITE ) )
		return w + 0.03
	w = rnd.uniform( 0.022, 0.05 )
	b.box( x + w / 2, y, z, w, 0.18, room * rnd.uniform( 0.6, 0.88 ), mat( pick( GOODS + CLOTHS ), 0.55 ) )
	return w + 0.002


def cups( b, x, y, z, room ):
	m = mat( pick( [ WHITE, WHITE, CREAM, hexa( '#5f7f86' ), hexa( '#c98a5a' ) ] ), 0.3 )
	if rnd.random() < 0.3:
		b.lathe( x + 0.08, y, z, [ ( 0.065, 0 ), ( 0.07, 0.03 ), ( 0.07, 0.17 ), ( 0.05, 0.19 ) ], mat( pick( [ hexa( '#6a3f22' ), CREAM, hexa( '#8a5a30' ) ] ), 0.3 ) )
		return 0.18
	for i in range( rnd.randint( 1, 3 ) ): b.lathe( x + 0.05, y, z + i * 0.055, [ ( 0.025, 0 ), ( 0.042, 0.07 ) ], m, 10 )
	return 0.1


def folded( b, x, y, z, room ):
	c = pick( CLOTHS )
	n = rnd.randint( 2, 6 )
	for i in range( n ): b.box( x + 0.15, y, z + i * 0.045, 0.27, 0.24, 0.038, mat( c if rnd.random() < 0.6 else pick( CLOTHS ), 0.95 ), rnd.uniform( - 0.03, 0.03 ) )
	return 0.32


# Clothes on a rail from x0 to x1.
def rail( b, x0, x1, y, z, m, long = 0.85 ):
	b.box( ( x0 + x1 ) / 2, y, z, x1 - x0, 0.025, 0.025, m )
	x = x0 + 0.06
	while x < x1 - 0.05:
		c = mat( pick( CLOTHS ), 0.95 )
		l = long * rnd.uniform( 0.75, 1.1 )
		t = rnd.uniform( 0.03, 0.055 )
		w = rnd.uniform( 0.36, 0.44 )
		v = []
		for zz, half in ( ( 0, w * 0.55 ), ( l * 0.55, w * 0.46 ), ( l - 0.06, w * 0.5 ), ( l, w * 0.18 ) ):
			for a, d in ( ( - 1, - 1 ), ( 1, - 1 ), ( 1, 1 ), ( - 1, 1 ) ): v.append( ( x + a * t / 2, y + d * half, z - 0.05 - l + zz ) )
		f = [ ( 0, 3, 2, 1 ), ( 12, 13, 14, 15 ) ]
		for j in range( 3 ):
			for i in range( 4 ): f.append( ( j * 4 + i, j * 4 + ( i + 1 ) % 4, j * 4 + 4 + ( i + 1 ) % 4, j * 4 + 4 + i ) )
		b.add( v, f, c )
		x += t + rnd.uniform( 0.005, 0.03 )


def table( b, x, y, r = 0.36, top = WOOD, z = 0.74, laid = True ):
	b.lathe( x, y, z, [ ( r, 0 ), ( r, 0.035 ) ], mat( top, 0.35 ), 24 )
	b.lathe( x, y, 0, [ ( r * 0.6, 0 ), ( r * 0.6, 0.02 ), ( 0.03, 0.05 ), ( 0.03, z ) ], mat( BLACK, 0.4 ), 14 )
	if laid:
		b.lathe( x - 0.14, y, z + 0.035, [ ( 0.05, 0 ), ( 0.1, 0.015 ) ], mat( WHITE, 0.2 ), 16 )
		b.lathe( x + 0.12, y - 0.05, z + 0.035, [ ( 0.03, 0 ), ( 0.035, 0.09 ) ], mat( CREAM, 0.2 ), 12 )
		b.lathe( x + 0.02, y + 0.14, z + 0.035, [ ( 0.03, 0 ), ( 0.03, 0.12 ) ], mat( hexa( '#dfe8e4' ), 0.1 ), 12 )
		b.ball( x + 0.02, y + 0.14, z + 0.2, 0.06, mat( hexa( '#6f8f4a' ) ) )


def chair( b, x, y, turn = 0, m = WOOD, seat = None ):
	c, s = math.cos( turn ), math.sin( turn )
	at = lambda px, py: ( x + px * c - py * s, y + px * s + py * c )
	w = mat( m, 0.45 )
	for px, py in ( ( - 0.18, - 0.18 ), ( 0.18, - 0.18 ), ( 0.18, 0.18 ), ( - 0.18, 0.18 ) ):
		q = at( px, py )
		b.box( *q, 0, 0.035, 0.035, 0.9 if py > 0 else 0.44, w, turn )
	b.box( x, y, 0.43, 0.42, 0.42, 0.045, mat( seat or m, 0.6 ), turn )
	for z in ( 0.62, 0.74, 0.86 ): b.box( *at( 0, 0.18 ), z, 0.36, 0.025, 0.06, w, turn )


def stool( b, x, y, z = 0.75, seat = DARKWOOD ):
	b.lathe( x, y, z, [ ( 0.17, 0 ), ( 0.18, 0.03 ), ( 0.17, 0.06 ) ], mat( seat, 0.5 ), 18 )
	b.lathe( x, y, 0, [ ( 0.19, 0 ), ( 0.19, 0.015 ), ( 0.022, 0.04 ), ( 0.022, z ) ], mat( STEEL, 0.3, metal = 1 ), 14 )
	b.lathe( x, y, 0.28, [ ( 0.13, 0 ), ( 0.13, 0.02 ) ], mat( STEEL, 0.3, metal = 1 ), 14 )


def pendant( b, x, y, z, r = 0.13, shade = BLACK ):
	b.box( x, y, z + r * 1.1, 0.012, 0.012, HIGH - z - r * 1.1, mat( BLACK ) )
	b.lathe( x, y, z - r * 0.2, [ ( r * 1.25, 0 ), ( r * 1.1, r * 0.35 ), ( r * 0.35, r * 1.25 ) ], mat( shade, 0.4 ), 18 )
	b.ball( x, y, z - r * 0.12, r * 0.55, mat( ( 1, 0.72, 0.4 ), 0.5, 9 ) )


def plant( b, x, y, z = 0, size = 1 ):
	b.lathe( x, y, z, [ ( 0.13 * size, 0 ), ( 0.17 * size, 0.32 * size ) ], mat( pick( [ WHITE, hexa( '#a86a45' ), BLACK, STEEL ] ), 0.5 ) )
	for i in range( 46 ):
		a, e, r = rnd.uniform( 0, math.tau ), rnd.uniform( 0.35, 1.45 ), rnd.uniform( 0.3, 0.75 ) * size
		tx, ty, tz = x + math.cos( a ) * math.cos( e ) * r, y + math.sin( a ) * math.cos( e ) * r, z + 0.32 * size + math.sin( e ) * r
		wx, wy = - math.sin( a ) * 0.05 * size, math.cos( a ) * 0.05 * size
		mx, my, mz = ( x + tx ) / 2, ( y + ty ) / 2, ( z + 0.32 * size + tz ) / 2 + 0.06 * size
		b.add( [ ( x, y, z + 0.3 * size ), ( mx + wx, my + wy, mz ), ( tx, ty, tz ), ( mx - wx, my - wy, mz ) ], [ ( 0, 1, 2, 3 ) ], mat( pick( [ hexa( '#3f7a35' ), hexa( '#2f6a3a' ), hexa( '#5f9548' ) ] ), 0.6 ) )


def picture( b, x, y, z, w, h, m = None ):
	b.box( x, y - 0.015, z, w, 0.03, h, mat( pick( [ BLACK, WOOD, WHITE ] ) ) )
	b.box( x, y - 0.032, z + 0.04, w - 0.08, 0.004, h - 0.08, mat( CREAM ) )
	for i in range( 5 ):
		pw, ph = rnd.uniform( 0.15, 0.5 ) * w, rnd.uniform( 0.1, 0.4 ) * h
		b.box( x + rnd.uniform( - 0.22, 0.22 ) * w, y - 0.035 - i * 0.001, z + 0.08 + rnd.uniform( 0, 0.45 ) * h, pw, 0.003, ph, m or mat( pick( GOODS ) ) )


# A board of writing: a heading and rows of small strokes, no real words.
def board( b, x, y, z, w, h, m = BLACK, ink = CREAM, columns = 1 ):
	b.box( x, y - 0.02, z, w, 0.04, h, mat( m, 0.7 ) )
	im = mat( ink, 0.7 )
	cw = w / columns
	for c in range( columns ):
		cx = x - w / 2 + cw * ( c + 0.5 )
		b.box( cx, y - 0.043, z + h - 0.12, cw * 0.5, 0.004, 0.05, mat( hexa( '#e0a030' ) ) )
		zz = z + h - 0.2
		while zz > z + 0.05:
			xx = cx - cw * 0.4
			while xx < cx + cw * 0.12:
				t = rnd.uniform( 0.03, 0.09 )
				b.box( xx + t / 2, y - 0.043, zz, t, 0.004, 0.02, im )
				xx += t + 0.02
			b.box( cx + cw * 0.33, y - 0.043, zz, 0.06, 0.004, 0.02, im )
			zz -= 0.058


def counter( b, x0, x1, y, deep = 0.6, high = 1.0, front = DARKWOOD, top = PALEWOOD, slats = True ):
	b.box( ( x0 + x1 ) / 2, y, 0.08, x1 - x0, deep, high - 0.12, mat( front, 0.5 ) )
	b.box( ( x0 + x1 ) / 2, y, 0, x1 - x0 - 0.1, deep - 0.1, 0.1, mat( BLACK ) )
	b.box( ( x0 + x1 ) / 2, y, high - 0.04, x1 - x0 + 0.06, deep + 0.08, 0.05, mat( top, 0.25 ) )
	if slats:
		x = x0 + 0.05
		while x < x1:
			b.box( x, y - deep / 2 - 0.012, 0.1, 0.05, 0.025, high - 0.18, mat( tuple( c * 1.25 for c in front ), 0.5 ) )
			x += 0.1


# A glass case of cakes: shelves of them under light.
def case( b, x0, x1, y, z = 0.0, high = 1.25 ):
	b.box( ( x0 + x1 ) / 2, y, z, x1 - x0, 0.6, 0.45, mat( WHITE, 0.4 ) )
	for x in ( x0, x1 ): b.box( x, y, z + 0.45, 0.025, 0.6, high - 0.45, mat( STEEL, 0.3, metal = 1 ) )
	b.box( ( x0 + x1 ) / 2, y, z + high, x1 - x0, 0.6, 0.03, mat( STEEL, 0.3, metal = 1 ) )
	b.box( ( x0 + x1 ) / 2, y - 0.2, z + high - 0.03, x1 - x0 - 0.1, 0.05, 0.02, mat( ( 1, 0.85, 0.6 ), 0.5, 7 ) )
	b.box( ( x0 + x1 ) / 2, y + 0.28, z + 0.45, x1 - x0, 0.02, high - 0.45, mat( CREAM ) )
	for level in ( 0.47, 0.72, 0.97 ):
		if level > high - 0.15: continue
		b.box( ( x0 + x1 ) / 2, y, z + level - 0.015, x1 - x0, 0.5, 0.012, mat( hexa( '#cfd8d8' ), 0.1 ) )
		x = x0 + 0.12
		while x < x1 - 0.08:
			c = pick( [ hexa( '#b87a3c' ), hexa( '#d9a45a' ), hexa( '#6a3a22' ), hexa( '#f0dcc0' ), hexa( '#c8384a' ), hexa( '#e8c070' ) ] )
			if rnd.random() < 0.35: b.lathe( x, y - 0.08, z + level, [ ( 0.085, 0 ), ( 0.085, 0.07 ) ], mat( c, 0.6 ), 18 )
			else:
				for dy in ( - 0.15, 0, 0.13 ): b.ball( x, y + dy, z + level + 0.03, 0.05, mat( c, 0.6 ), 0.7 )
			x += rnd.uniform( 0.12, 0.2 )


def mannequin( b, x, y, dress = None, turn = 0, z = 0.08, kind = 0 ):
	skin = mat( pick( [ WHITE, hexa( '#d8cfc0' ), hexa( '#3a3a3c' ) ] ), 0.35 )
	c = mat( dress or pick( CLOTHS ), 0.95 )
	d = mat( pick( CLOTHS ), 0.95 )
	b.lathe( x, y, 0, [ ( 0.2, 0 ), ( 0.2, 0.03 ) ], mat( STEEL, 0.3, metal = 1 ), 20 )
	b.ball( x, y, z + 1.64, 0.095, skin, 1.3, 14 )
	b.lathe( x, y, z + 1.38, [ ( 0.05, 0 ), ( 0.045, 0.16 ) ], skin, 12 )
	b.lathe( x, y, z + 0.92, [ ( 0.15, 0 ), ( 0.125, 0.14 ), ( 0.17, 0.34 ), ( 0.19, 0.45 ), ( 0.08, 0.52 ) ], c, 18, 0.62 )
	for s in ( - 1, 1 ):
		b.lathe( x + s * 0.215, y, z + 0.74, [ ( 0.03, 0 ), ( 0.04, 0.3 ), ( 0.055, 0.6 ), ( 0.02, 0.65 ) ], c if kind else skin, 10 )
	if kind == 0: b.lathe( x, y, z + 0.42, [ ( 0.29, 0 ), ( 0.2, 0.34 ), ( 0.14, 0.52 ) ], c, 20, 0.75 )
	for s in ( - 1, 1 ): b.lathe( x + s * 0.085, y, z - 0.05, [ ( 0.035, 0 ), ( 0.055, 0.35 ), ( 0.085, 0.95 ) ], skin if kind == 0 else d, 12 )
	if kind == 2: b.lathe( x, y, z + 0.6, [ ( 0.24, 0 ), ( 0.19, 0.3 ), ( 0.21, 0.72 ), ( 0.1, 0.84 ) ], c, 18, 0.7 )


def crate( b, x, y, z, w = 0.55, d = 0.4, fruit = None, m = PALEWOOD, tilt = 0.12 ):
	b.box( x, y, z, w, d, 0.13, mat( m, 0.7 ) )
	c = fruit or pick( [ hexa( '#c8301e' ), hexa( '#e8862a' ), hexa( '#7aa83a' ), hexa( '#e8c838' ), hexa( '#5a2a4a' ), hexa( '#d8483a' ), hexa( '#3f7a35' ) ] )
	r = rnd.uniform( 0.036, 0.05 )
	for i in range( int( w / r / 2 ) ):
		for j in range( int( d / r / 2 ) ):
			b.ball( x - w / 2 + r + i * 2 * r + rnd.uniform( - 0.01, 0.01 ), y - d / 2 + r + j * 2 * r, z + 0.13 + ( j * 2 * r ) * tilt + rnd.uniform( 0, 0.03 ), r, mat( tuple( v * rnd.uniform( 0.8, 1.15 ) for v in c ), 0.4 ), n = 8 )


def screen( b, x, y, z, w = 0.55, h = 0.34 ):
	b.box( x, y, z + 0.12, w, 0.03, h, mat( BLACK, 0.3 ) )
	b.box( x, y, z, 0.05, 0.05, 0.14, mat( BLACK ) )
	b.box( x, y, z, 0.24, 0.16, 0.015, mat( BLACK ) )


def desk( b, x, y, w = 1.4, m = PALEWOOD ):
	b.box( x, y, 0.71, w, 0.7, 0.035, mat( m, 0.4 ) )
	for s in ( - 1, 1 ): b.box( x + s * ( w / 2 - 0.03 ), y, 0, 0.04, 0.6, 0.71, mat( m, 0.5 ) )
	b.box( x, y - 0.25, 0.25, w - 0.1, 0.02, 0.46, mat( m, 0.5 ) )
	screen( b, x + rnd.uniform( - 0.25, 0.2 ), y, 0.745 )
	b.box( x - w * 0.36, y, 0.745, 0.21, 0.28, rnd.uniform( 0.02, 0.09 ), mat( WHITE ) )


# --- the kinds: ( walls, floor, light ), and what's in each layer -------------------------------
LOOK = {
	'cafe': ( hexa( '#d9c8a8' ), hexa( '#8a6242' ), ( 1, 0.82, 0.6 ) ), 'food': ( hexa( '#a8503a' ), hexa( '#6a452e' ), ( 1, 0.78, 0.55 ) ),
	'bar': ( hexa( '#3f4a46' ), hexa( '#3a281c' ), ( 1, 0.7, 0.42 ) ), 'fashion': ( hexa( '#ece6dc' ), hexa( '#b89a78' ), ( 1, 0.93, 0.84 ) ),
	'grocery': ( hexa( '#e8e4d4' ), hexa( '#b8b4aa' ), ( 1, 0.97, 0.9 ) ), 'health': ( hexa( '#eef2f0' ), hexa( '#c8cccc' ), ( 0.95, 1, 1 ) ),
	'office': ( hexa( '#cfd0c4' ), hexa( '#6f7274' ), ( 1, 0.96, 0.9 ) ), 'goods': ( hexa( '#8fa39a' ), hexa( '#94714e' ), ( 1, 0.88, 0.7 ) ),
}
X0, X1 = - WIDE / 2, WIDE / 2


def back( b, kind ):
	y = DEEP
	if kind == 'cafe':
		b.box( 0, y - 0.01, 0, WIDE, 0.02, 1.2, mat( hexa( '#3f5f52' ), 0.4 ) )
		board( b, - 0.7, y - 0.02, 1.62, 2.4, 0.9, columns = 3 )
		shelves( b, 1.0, 2.6, y, [ 1.25, 1.62, 1.99 ], cups, mat( WOOD ), 0.26, 0.28 )
		counter( b, - 2.3, 1.6, y - 1.3 )
		case( b, - 2.2, - 0.6, y - 1.3 )
		b.box( 0.4, y - 1.3, 1.01, 0.75, 0.45, 0.42, mat( STEEL, 0.2, metal = 1 ) )
		b.box( 0.4, y - 1.54, 1.1, 0.6, 0.03, 0.14, mat( BLACK ) )
		for i in range( 6 ): b.lathe( 0.12 + i * 0.11, y - 1.3, 1.43, [ ( 0.03, 0 ), ( 0.042, 0.08 ) ], mat( WHITE ), 10 )
		b.lathe( 1.15, y - 1.3, 1.01, [ ( 0.08, 0 ), ( 0.07, 0.2 ), ( 0.1, 0.25 ), ( 0.1, 0.45 ) ], mat( BLACK, 0.3 ) )
		plant( b, 2.3, y - 0.6, 0, 1.2 )
	elif kind == 'food':
		b.box( 0, y - 0.02, 0, WIDE, 0.04, 1.05, mat( DARKWOOD, 0.5 ) )
		for i in range( 14 ): b.box( X0 + 0.2 + i * 0.4, y - 0.045, 0.08, 0.32, 0.02, 0.88, mat( tuple( c * 1.4 for c in DARKWOOD ), 0.5 ) )
		b.box( - 1.35, y - 0.35, 0, 2.6, 0.55, 0.45, mat( hexa( '#6b1f24' ), 0.7 ) )
		b.box( - 1.35, y - 0.12, 0.45, 2.6, 0.14, 0.55, mat( hexa( '#6b1f24' ), 0.7 ) )
		for x, w in ( ( - 2.1, 0.55 ), ( - 1.35, 0.7 ), ( - 0.5, 0.5 ) ): picture( b, x, y, 1.35, w, 0.75 )
		shelves( b, 1.1, 2.6, y, [ 1.1, 1.45, 1.8 ], bottles, mat( DARKWOOD ), 0.25, 0.33 )
		b.box( 0.55, y - 0.03, 0, 0.85, 0.06, 2.1, mat( hexa( '#3a2417' ), 0.5 ) )
		b.box( 0.55, y - 0.065, 1.2, 0.35, 0.02, 0.6, mat( ( 1, 0.85, 0.6 ), 0.5, 2 ) )
		table( b, - 2, y - 0.95, 0.38, WHITE )
		table( b, - 0.7, y - 0.95, 0.38, WHITE )
	elif kind == 'bar':
		b.box( 0, y - 0.01, 0, WIDE, 0.02, 1.0, mat( DARKWOOD, 0.5 ) )
		shelves( b, - 2.2, 2.2, y, [ 1.12, 1.5, 1.88 ], bottles, mat( DARKWOOD, 0.3 ), 0.28, 0.35, back = mat( hexa( '#c98a4a' ), 0.4, 0.5 ), floor = 1.0 )
		counter( b, - 2.6, 2.5, y - 1.3, 0.6, 1.08, hexa( '#3a2418' ), hexa( '#2a1a10' ) )
		for x in ( - 1.2, - 1.0, - 0.8 ): b.lathe( x, y - 1.3, 1.09, [ ( 0.025, 0 ), ( 0.02, 0.2 ), ( 0.03, 0.22 ), ( 0.02, 0.38 ) ], mat( hexa( '#c9a040' ), 0.2, metal = 1 ), 10 )
		for i in range( 8 ): b.lathe( 0.3 + i * 0.1, y - 1.2, 1.09, [ ( 0.03, 0 ), ( 0.036, 0.14 ) ], mat( hexa( '#cfdad8' ), 0.05 ), 10 )
		for i in range( 5 ): stool( b, - 2 + i * 0.95, y - 1.95 )
	elif kind == 'fashion':
		rail( b, - 2.6, - 0.9, y - 0.28, 1.65, mat( BLACK ), 0.95 )
		b.box( - 1.75, y - 0.18, 1.95, 1.8, 0.34, 0.03, mat( PALEWOOD ) )
		for i in range( 5 ): folded( b, - 2.55 + i * 0.34, y - 0.18, 1.98, 0.3 )
		shelves( b, 0.95, 2.65, y, [ 0.35, 0.75, 1.15, 1.55, 1.95 ], folded, mat( PALEWOOD ), 0.34, 0.36 )
		b.box( 0.05, y - 0.02, 0.1, 1.1, 0.03, 2.2, mat( hexa( '#9fb0b4' ), 0.05, metal = 1 ) )
		b.box( 0.05, y - 0.01, 0.05, 1.2, 0.02, 2.3, mat( WOOD ) )
	elif kind == 'grocery':
		for x0, x1 in ( ( - 2.75, - 1.0 ), ( - 0.95, 0.85 ) ): shelves( b, x0, x1, y, [ 0.2, 0.6, 1.0, 1.4, 1.8 ], boxes( GOODS ), mat( WHITE ), 0.36, 0.36 )
		b.box( 1.85, y - 0.35, 0, 1.8, 0.7, 2.2, mat( hexa( '#d8dcdc' ), 0.4 ) )
		b.box( 1.85, y - 0.72, 0.18, 1.7, 0.02, 1.9, mat( hexa( '#dfeaec' ), 0.4, 0.7 ) )
		shelves( b, 1.03, 2.67, y - 0.73, [ 0.25, 0.65, 1.05, 1.45, 1.8 ], bottles, mat( WHITE ), 0.2, 0.3, ends = False )
		for x in ( 1.0, 1.85, 2.7 ): b.box( x, y - 0.98, 0.1, 0.05, 0.03, 2.0, mat( STEEL, 0.3, metal = 1 ) )
	elif kind == 'health':
		for x0, x1 in ( ( - 2.75, - 0.95 ), ( 0.95, 2.75 ) ): shelves( b, x0, x1, y, [ 0.3, 0.68, 1.06, 1.44, 1.82 ], boxes( SOFT, 0.3 ), mat( WHITE, 0.4 ), 0.3, 0.34, back = mat( hexa( '#e8f4f2' ), 0.4, 0.35 ) )
		b.box( 0, y - 0.02, 0, 1.8, 0.04, 2.35, mat( hexa( '#4f9a80' ), 0.5 ) )
		for w, h in ( ( 0.56, 0.18 ), ( 0.18, 0.56 ) ): b.box( 0, y - 0.05, 1.8 - h / 2, w, 0.03, h, mat( WHITE, 0.4, 1.2 ) )
		counter( b, - 1.3, 1.3, y - 1.3, 0.55, 1.0, WHITE, hexa( '#d8e4e0' ), slats = False )
		screen( b, - 0.5, y - 1.3, 1.01 )
		for i in range( 9 ): b.box( 0.15 + i * 0.1, y - 1.4, 1.01, 0.07, 0.07, rnd.uniform( 0.08, 0.16 ), mat( pick( SOFT ) ) )
	elif kind == 'office':
		b.box( - 1.9, y - 0.2, 0, 1.6, 0.4, 1.1, mat( PALEWOOD, 0.5 ) )
		for i in range( 11 ): b.box( - 2.6 + i * 0.13, y - 0.22, 1.1, 0.07, 0.25, 0.3, mat( pick( [ BLACK, WHITE, hexa( '#2f5d7a' ), hexa( '#7a8a8c' ) ] ) ) )
		picture( b, - 0.4, y, 1.25, 1.0, 0.7 )
		picture( b, 0.75, y, 1.25, 0.7, 0.7 )
		b.box( 2.0, y - 0.02, 0, 0.95, 0.04, 2.1, mat( hexa( '#5f7078' ), 0.5 ) )
		b.box( 1.65, y - 0.05, 1.0, 0.03, 0.04, 0.2, mat( STEEL, 0.3, metal = 1 ) )
		desk( b, - 1.0, y - 1.4 )
		desk( b, 0.9, y - 1.5 )
		plant( b, 2.5, y - 1.3, 0, 1.3 )
	else:
		for x0, x1 in ( ( - 2.75, - 1.4 ), ( - 1.35, 0.0 ), ( 0.05, 1.4 ), ( 1.45, 2.75 ) ): shelves( b, x0, x1, y, [ 0.15, 0.52, 0.89, 1.26, 1.63, 2.0 ], books if rnd.random() < 0.75 else boxes( GOODS ), mat( WOOD ), 0.28, 0.33 )


def middle( b, kind ):
	y = 2.7
	if kind == 'cafe':
		for x in ( - 1.9, 0.1, 2.0 ):
			table( b, x, y, 0.36, PALEWOOD )
			chair( b, x - 0.55, y, math.pi / 2, BLACK, WOOD )
			chair( b, x + 0.55, y + 0.1, - math.pi / 2, BLACK, WOOD )
		for x in ( - 1.9, - 0.6, 0.7, 2.0 ): pendant( b, x, y, 2.05 )
	elif kind == 'food':
		for x in ( - 2.0, 0, 2.0 ):
			table( b, x, y, 0.42, WHITE )
			b.lathe( x, y, 0.45, [ ( 0.44, 0 ), ( 0.42, 0.31 ) ], mat( WHITE, 0.8 ), 24 )
			chair( b, x - 0.62, y, math.pi / 2, DARKWOOD, hexa( '#8a2f28' ) )
			chair( b, x + 0.62, y, - math.pi / 2, DARKWOOD, hexa( '#8a2f28' ) )
			pendant( b, x, y, 1.95, 0.17, hexa( '#a8431f' ) )
	elif kind == 'bar':
		for x in ( - 1.6, 1.5 ):
			table( b, x, y, 0.33, DARKWOOD, 1.05, laid = False )
			for i in range( 3 ): b.lathe( x - 0.15 + i * 0.13, y, 1.09, [ ( 0.03, 0 ), ( 0.037, 0.14 ) ], mat( pick( [ hexa( '#d89a2c' ), hexa( '#7a3a18' ) ] ), 0.1 ), 10 )
			stool( b, x - 0.55, y )
			stool( b, x + 0.55, y )
		for x in ( - 2.2, - 1.1, 0, 1.1, 2.2 ): pendant( b, x, y, 2.05, 0.11, hexa( '#b8862c' ) )
	elif kind == 'fashion':
		rail( b, - 2.5, - 0.9, y, 1.35, mat( BLACK ), 0.8 )
		for x in ( - 2.5, - 0.9 ): b.box( x, y, 0, 0.03, 0.03, 1.36, mat( BLACK ) )
		b.box( 0.4, y, 0.72, 1.5, 0.8, 0.05, mat( PALEWOOD ) )
		for x in ( - 0.28, 1.08 ): b.box( x, y, 0, 0.05, 0.7, 0.72, mat( PALEWOOD ) )
		for i in range( 4 ): folded( b, - 0.3 + i * 0.36, y, 0.77, 0.3 )
		mannequin( b, 2.1, y, kind = 2 )
	elif kind == 'grocery':
		for x0, x1 in ( ( - 2.5, - 0.5 ), ( 0.6, 2.5 ) ): shelves( b, x0, x1, y, [ 0.12, 0.5, 0.88, 1.24 ], boxes( GOODS ), mat( WHITE ), 0.4, 0.33 )
	elif kind == 'health':
		for x0, x1 in ( ( - 2.4, - 0.8 ), ( 0.9, 2.4 ) ): shelves( b, x0, x1, y, [ 0.12, 0.47, 0.82, 1.12 ], boxes( SOFT, 0.3 ), mat( WHITE, 0.4 ), 0.36, 0.28 )
	elif kind == 'office':
		desk( b, - 1.5, y )
		desk( b, 1.3, y )
		for x in ( - 1.6, 1.4 ):
			b.box( x, y - 0.7, 0.45, 0.48, 0.46, 0.08, mat( BLACK, 0.8 ) )
			b.box( x, y - 0.92, 0.55, 0.44, 0.06, 0.5, mat( BLACK, 0.8 ) )
			b.lathe( x, y - 0.7, 0, [ ( 0.27, 0 ), ( 0.27, 0.04 ), ( 0.03, 0.08 ), ( 0.03, 0.45 ) ], mat( STEEL, 0.3, metal = 1 ) )
	else:
		b.box( - 1.2, y, 0.75, 1.9, 0.9, 0.05, mat( WOOD ) )
		for x in ( - 2.1, - 0.3 ): b.box( x, y, 0, 0.06, 0.8, 0.75, mat( WOOD ) )
		for i in range( 9 ):
			n = rnd.randint( 2, 7 )
			for k in range( n ): b.box( - 2.0 + i * 0.21, y + rnd.uniform( - 0.2, 0.1 ), 0.8 + k * 0.035, 0.17, 0.24, 0.032, mat( pick( GOODS ) ), rnd.uniform( - 0.1, 0.1 ) )
		shelves( b, 0.7, 2.4, y, [ 0.15, 0.52, 0.89 ], books, mat( WOOD ), 0.32, 0.33 )
		for x in ( 0.9, 1.5 ): b.lathe( x, y - 0.15, 1.28, [ ( 0.06, 0 ), ( 0.1, 0.12 ), ( 0.04, 0.26 ) ], mat( pick( GOODS ), 0.2 ) )
		plant( b, 2.1, y - 0.15, 1.28, 0.6 )


def window( b, kind ):
	y = 0.55
	if kind == 'cafe':
		b.box( 0, y, 0.95, 5.2, 0.35, 0.045, mat( WOOD, 0.35 ) )
		for x in ( - 2.3, - 1.4, 0.3, 1.2, 2.1 ): stool( b, x, y - 0.05, 0.66, WOOD )
		for x in ( - 1.8, 0.7 ): b.lathe( x, y, 0.995, [ ( 0.03, 0 ), ( 0.045, 0.08 ) ], mat( WHITE ), 12 )
		plant( b, - 0.5, y, 0.995, 0.55 )
		plant( b, 2.45, y, 0.995, 0.45 )
	elif kind == 'food':
		b.box( 0, y, 0.48, 5.4, 0.03, 0.62, mat( hexa( '#efe6d6' ), 0.9 ) )
		b.box( 0, y, 1.1, 5.5, 0.03, 0.03, mat( hexa( '#c9a040' ), 0.2, metal = 1 ) )
		for i in range( 36 ): b.box( - 2.65 + i * 0.151, y - 0.02, 0.48, 0.05, 0.03, 0.62, mat( hexa( '#f8f2e6' ), 0.9 ) )
	elif kind == 'bar':
		for x in ( - 1.9, 1.7 ):
			for i in range( 4 ): bottle( b, x + i * 0.12, y, 0.62, 0.32 )
			b.box( x + 0.18, y, 0.5, 0.75, 0.3, 0.12, mat( DARKWOOD ) )
			b.box( x + 0.18, y, 0, 0.6, 0.25, 0.5, mat( DARKWOOD ) )
		plant( b, - 0.2, y, 0.3, 0.6 )
	elif kind == 'fashion':
		b.box( 0, y, 0, 5.4, 0.8, 0.1, mat( PALEWOOD ) )
		for x, k in ( ( - 2.1, 0 ), ( - 1.35, 2 ), ( 0.6, 1 ), ( 1.9, 0 ) ): mannequin( b, x, y, z = 0.12, kind = k )
		b.box( - 0.4, y, 0.1, 0.4, 0.4, 0.5, mat( WHITE ) )
		b.box( - 0.4, y, 0.6, 0.3, 0.13, 0.22, mat( hexa( '#a8623a' ), 0.4 ) )
		b.lathe( - 0.4, y, 0.8, [ ( 0.09, 0 ), ( 0.08, 0.1 ), ( 0.02, 0.13 ) ], mat( hexa( '#8a4f2c' ), 0.4 ), 14, 0.2 )
	elif kind == 'grocery':
		for i in range( 9 ): crate( b, - 2.45 + i * 0.61, y + 0.05, 0.55 )
		for i in range( 9 ): crate( b, - 2.45 + i * 0.61, y - 0.28, 0.32 )
		b.box( 0, y, 0, 5.5, 0.5, 0.5, mat( PALEWOOD ) )
	elif kind == 'health':
		for x in ( - 2.0, 1.9 ):
			b.box( x, y, 0, 1.0, 0.35, 0.65, mat( WHITE ) )
			for i in range( 6 ): b.box( x - 0.4 + i * 0.16, y, 0.65, 0.11, 0.1, rnd.uniform( 0.14, 0.34 ), mat( pick( SOFT ), 0.3 ) )
		b.box( 0.2, y, 0.5, 1.0, 0.02, 1.4, mat( hexa( '#bfe0d6' ), 0.6 ) )
		b.ball( 0.2, y - 0.02, 1.35, 0.26, mat( WHITE, 0.6 ) )
		b.box( 0.2, y - 0.02, 0.65, 0.7, 0.01, 0.05, mat( hexa( '#3f7a68' ) ) )
		b.box( 0.2, y - 0.02, 0.78, 0.5, 0.01, 0.05, mat( hexa( '#3f7a68' ) ) )
	elif kind == 'office':
		for x in ( - 2.3, 2.3 ): plant( b, x, y, 0, 1.25 )
		for x in ( - 1.0, - 0.3, 0.4, 1.1 ):
			b.box( x, y, 1.05 if x in ( - 1.0, 0.4 ) else 0.95, 0.5, 0.015, 0.7, mat( WHITE, 0.6 ) )
			b.box( x, y - 0.01, 1.35, 0.4, 0.01, 0.3, mat( pick( GOODS[ : 4 ] ), 0.6 ) )
			for k in range( 3 ): b.box( x - 0.05, y - 0.01, 1.12 + k * 0.06, 0.28, 0.01, 0.02, mat( BLACK ) )
	else:
		b.box( 0, y, 0, 5.4, 0.5, 0.42, mat( WOOD ) )
		for i in range( 17 ):
			x = - 2.5 + i * 0.31
			r = rnd.random()
			if r < 0.45:
				b.box( x, y, 0.42, 0.2, 0.05, 0.28, mat( pick( GOODS ), 0.5 ) )
				b.box( x, y - 0.03, 0.55, 0.13, 0.01, 0.05, mat( WHITE ) )
			elif r < 0.7: b.lathe( x, y, 0.42, [ ( 0.06, 0 ), ( 0.1, 0.1 ), ( 0.05, 0.22 ), ( 0.06, 0.26 ) ], mat( pick( GOODS ), 0.2 ) )
			elif r < 0.85: b.box( x, y, 0.42, 0.22, 0.2, 0.2, mat( pick( GOODS ), 0.5 ), 0.4 )
			else: plant( b, x, y, 0.42, 0.4 )


def side( b, kind ):
	# Along the left wall: built as a back wall is (x along it), so it's drawn the same way.
	y = DEEP
	if kind in ( 'cafe', 'food', 'bar', 'office' ):
		if kind != 'office': b.box( 0, y - 0.02, 0, WIDE, 0.04, 1.0, mat( DARKWOOD if kind != 'cafe' else hexa( '#3f5f52' ), 0.5 ) )
		for x in ( - 2.0, - 0.8, 0.5, 1.8 ): picture( b, x, y, 1.3 + rnd.uniform( - 0.05, 0.1 ), rnd.uniform( 0.5, 0.85 ), rnd.uniform( 0.55, 0.85 ) )
		if kind == 'office':
			for x in ( - 1.4, 1.2 ): b.box( x, y - 0.2, 0, 1.6, 0.4, 0.9, mat( PALEWOOD ) )
		else:
			for x in ( - 1.4, 1.15 ): b.lathe( x, y - 0.12, 1.85, [ ( 0.05, 0 ), ( 0.09, 0.16 ) ], mat( ( 1, 0.75, 0.45 ), 0.5, 5 ), 12 )
	elif kind == 'fashion':
		for x0 in ( - 2.6, 0.2 ): rail( b, x0, x0 + 2.3, y - 0.28, 1.6, mat( BLACK ), 0.95 )
		b.box( 0, y - 0.17, 1.9, 5.4, 0.34, 0.03, mat( PALEWOOD ) )
		for i in range( 14 ): folded( b, - 2.6 + i * 0.37, y - 0.17, 1.93, 0.3 )
	else:
		fill = { 'grocery': boxes( GOODS ), 'health': boxes( SOFT, 0.3 ), 'goods': books }[ kind ]
		m = mat( WOOD ) if kind == 'goods' else mat( WHITE )
		for k in range( 3 ): shelves( b, - 2.75 + k * 1.85, - 0.95 + k * 1.85, y, [ 0.2, 0.6, 1.0, 1.4, 1.8 ], fill, m, 0.32, 0.35 )


def lamp( x, y, z, size, power, colour, down = True, at = None ):
	l = bpy.data.lights.new( 'l', 'AREA' )
	l.shape = 'RECTANGLE'
	l.size, l.size_y = size
	l.energy = power
	l.color = colour
	o = bpy.data.objects.new( 'l', l )
	o.location = ( x, y, z )
	if not down: o.rotation_euler = at
	bpy.context.collection.objects.link( o )
	o.visible_camera = False


def shoot( kind, layer, out ):
	bpy.ops.wm.read_factory_settings( use_empty = True )
	mats.clear()
	global rnd, pick
	rnd = random.Random( KINDS.index( kind ) * 17 + 3 )
	pick = rnd.choice
	scene = bpy.context.scene
	scene.render.engine = 'CYCLES'
	scene.cycles.samples = 40
	scene.cycles.use_denoising = True
	scene.cycles.max_bounces = 3
	scene.render.resolution_x, scene.render.resolution_y = W, H
	scene.render.film_transparent = layer in ( 'middle', 'window' )
	scene.view_settings.view_transform = 'Standard'
	scene.view_settings.exposure = - 0.1
	walls, floor, light = LOOK[ kind ]
	b = Build()
	{ 'back': back, 'middle': middle, 'window': window, 'side': side }[ layer ]( b, kind )
	b.make()
	shell = Build()
	wall = mat( walls, 0.9 )
	shell.box( 0, DEEP + 0.05, - 0.1, WIDE + 0.4, 0.1, HIGH + 1.2, wall )
	for x in ( X0 - 0.05, X1 + 0.05 ): shell.box( x, DEEP / 2, 0, 0.1, DEEP, HIGH, wall )
	shell.box( 0, DEEP / 2, - 0.1, WIDE, DEEP, 0.1, mat( floor, 0.6 ) )
	lid = mat( ( 0.8, 0.79, 0.78 ), 0.9 )
	shell.box( 0, DEEP / 2, HIGH, WIDE, DEEP, 0.1, lid )
	# (The camera, tipped, starts over the ceiling: it sees through it.)
	for o in shell.make():
		if scene.render.film_transparent or o.name.startswith( lid.name ): o.visible_camera = False
	dim = { 'bar': 0.5, 'food': 0.75, 'cafe': 0.9 }.get( kind, 1.05 )
	for y in ( 1.2, 3.0, 4.6 ):
		for x in ( - 1.6, 1.6 ): lamp( x, y, HIGH - 0.05, ( 0.9, 0.5 ), 46 * dim, light )
	# (A little of the day from the street.)
	lamp( 0, - 0.6, 1.6, ( 5, 2.4 ), 45, ( 0.85, 0.93, 1 ), False, ( math.pi / 2, 0, 0 ) )
	cam = bpy.data.cameras.new( 'c' )
	cam.type = 'ORTHO'
	cam.ortho_scale = WIDE
	o = bpy.data.objects.new( 'c', cam )
	bpy.context.collection.objects.link( o )
	# From a little above, so table and counter tops show (as they do from a person's height).
	tip = math.radians( 9 if layer != 'side' else 5 )
	deep = { 'back': DEEP - 0.6, 'middle': 2.7, 'window': 0.55, 'side': DEEP }[ layer ]
	# (The camera stands inside the room for the walls, so nothing in front of them is in the way.)
	back_off = 2.6 if layer in ( 'back', 'side' ) else 6
	o.location = ( 0, deep - math.cos( tip ) * back_off, HIGH / 2 + math.sin( tip ) * back_off )
	o.rotation_euler = ( math.pi / 2 - tip, 0, 0 )
	cam.clip_start = 0.01
	scene.camera = o
	world = bpy.data.worlds.new( 'w' )
	world.use_nodes = True
	world.node_tree.nodes[ 'Background' ].inputs[ 0 ].default_value = ( 0.6, 0.7, 0.8, 1 )
	world.node_tree.nodes[ 'Background' ].inputs[ 1 ].default_value = 0.25
	scene.world = world
	scene.render.filepath = out
	scene.render.image_settings.file_format = 'PNG'
	scene.render.image_settings.color_mode = 'RGBA'
	bpy.ops.render.render( write_still = True )


LAYERS = [ 'back', 'middle', 'window', 'side' ]


def main():
	folder = os.path.abspath( sys.argv[ 1 ] )
	only = sys.argv[ 2 ].split( ',' ) if len( sys.argv ) > 2 else KINDS
	os.makedirs( folder, exist_ok = True )
	if only == [ 'pack' ]: return pack( folder )
	for kind in only:
		for layer in LAYERS: shoot( kind, layer, os.path.join( folder, f'{ kind }-{ layer }.png' ) )


def pack( folder ):
	import numpy as np
	from PIL import Image

	# A back wall may be a picture instead, shop-walls/<kind>.webp beside this, straight on and floor to ceiling:
	# a square one is 2.8 m of wall, set beside its own mirror image.
	wall = lambda kind: os.path.join( os.path.dirname( os.path.abspath( __file__ ) ), 'shop-walls', f'{ kind }.webp' )

	def photo( kind ):
		im = Image.open( wall( kind ) ).convert( 'RGB' )
		if im.width < im.height * 1.5:
			half = im.resize( ( W, H * 2 ), Image.LANCZOS )
			im = Image.new( 'RGB', ( W * 2, H * 2 ) )
			im.paste( half, ( 0, 0 ) )
			im.paste( half.transpose( Image.FLIP_LEFT_RIGHT ), ( W, 0 ) )
		return im.resize( ( W * 2, H * 2 ), Image.LANCZOS ).convert( 'RGBA' )

	# The side wall in the back wall's light.
	def match( im, to ):
		a, b = ( np.asarray( v.convert( 'RGB' ) ).astype( np.float32 ) for v in ( im, to ) )
		by = np.clip( b.mean( ( 0, 1 ) ) / a.mean( ( 0, 1 ) ), 0.55, 1.3 )
		a = a * by
		grey = a.mean( 2, keepdims = True )
		a = grey + ( a - grey ) * 0.72
		return Image.fromarray( np.clip( a, 0, 255 ).astype( np.uint8 ), 'RGB' ).convert( 'RGBA' )

	sheet = Image.new( 'RGBA', ( W * 4, H * 8 ) )
	for row, kind in enumerate( KINDS ):
		for col, layer in enumerate( LAYERS ):
			file = os.path.join( folder, f'{ kind }-{ layer }.png' )
			if not os.path.exists( file ): continue
			im = Image.open( file ).convert( 'RGBA' )
			if col in ( 0, 3 ) and os.path.exists( wall( kind ) ): im = photo( kind ) if col == 0 else match( im, photo( kind ) )
			# (A lace curtain in full light reads as a lamp from the street.)
			if col == 2 and kind == 'food': im = Image.merge( 'RGBA', [ c.point( lambda v: int( v * 0.62 ) ) for c in im.split()[ :3 ] ] + [ im.getchannel( 'A' ) ] )
			a = np.asarray( im ).astype( np.float32 ) / 255
			if col in ( 0, 3 ): a[ ..., 3 ] = 1
			else:
				# Colour carried a little way out past the edges, so nothing's fringed with black.
				solid = a[ ..., 3: ]
				rgb, weight = a[ ..., :3 ] * solid, solid.copy()
				for r in ( 1, 2, 4, 8, 16, 32 ):
					for axis in ( 0, 1 ):
						for s in ( - r, r ):
							rgb = rgb + 0.05 * np.roll( rgb, s, axis )
							weight = weight + 0.05 * np.roll( weight, s, axis )
				a[ ..., :3 ] = np.where( solid > 0.5, a[ ..., :3 ], rgb / np.maximum( weight, 1e-5 ) )
			im = Image.fromarray( ( np.clip( a, 0, 1 ) * 255 ).astype( np.uint8 ), 'RGBA' )
			# (Its colours and its edge made smaller apart: a see-through pixel's colour counts.)
			rgb = im.convert( 'RGB' ).resize( ( W, H ), Image.LANCZOS )
			alpha = im.getchannel( 'A' ).resize( ( W, H ), Image.LANCZOS )
			rgb.putalpha( alpha )
			sheet.paste( rgb, ( col * W, row * H ) )
	sheet.save( os.path.join( folder, 'shop-rooms.png' ) )
	sheet.save( os.path.join( folder, 'shop-rooms.webp' ), quality = 80, alpha_quality = 80, method = 6, exact = True )
	sheet.resize( ( W * 2, H * 4 ), Image.LANCZOS ).save( os.path.join( folder, 'shop-rooms-small.webp' ), quality = 78, alpha_quality = 70, method = 6, exact = True )


main()
