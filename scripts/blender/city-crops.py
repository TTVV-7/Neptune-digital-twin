# City Drive's field crops: corn, wheat and a flowering crop, each plant modelled leaf by leaf, and pictures of
# rows of them that the game's fields are cut from (src/drive-app/city/crop-art.js).
#
#   ~/bl/bin/python scripts/blender/city-crops.py <out folder> [again]
#   (then: node scripts/pack-ride-art.mjs --to drive/public/cities/kit <out folder>/crops.glb)
#
# again: the pictures already rendered there, only put together afresh.
# Writes crops.webp and crops-small.webp (a phone's) into drive/public/cities/kit, and <out folder>/crops.glb: a few
# plain corn plants for right beside the camera. The pictures are rendered under an even sky, so what's deep in
# the row is dark and the game's own sun does the rest. All made here: no photos.
import math, os, random, sys
import bpy
import numpy as np
from mathutils import Matrix, Vector
from PIL import Image

OUT, AGAIN = sys.argv[ 1 ], 'again' in sys.argv[ 2: ]
KIT = os.path.join( os.path.dirname( __file__ ), '..', '..', 'drive', 'public', 'cities', 'kit' )
os.makedirs( OUT, exist_ok=True )
PI = math.pi

def srgb( h ):
	c = [ ( h >> s & 255 ) / 255 for s in ( 16, 8, 0 ) ]
	return tuple( ( x / 12.92 if x <= 0.04045 else ( ( x + 0.055 ) / 1.055 ) ** 2.4 ) for x in c )

def mix( a, b, t ): return tuple( x + ( y - x ) * t for x, y in zip( a, b ) )
def times( c, k ): return tuple( min( 1, x * k ) for x in c )

class Shape:
	def __init__( self ): self.v, self.f, self.c = [], [], []
	# A strip: rows of points, each row as many across; a colour a point.
	def strip( self, rows, colours, closed=False ):
		b, n = len( self.v ), len( rows[ 0 ] )
		for row, cs in zip( rows, colours ): self.v += row; self.c += cs
		for r in range( len( rows ) - 1 ):
			for k in range( n if closed else n - 1 ):
				j = ( k + 1 ) % n
				self.f.append( ( b + r * n + k, b + r * n + j, b + ( r + 1 ) * n + j, b + ( r + 1 ) * n + k ) )
	# A tube along points, as thick as each says.
	def tube( self, points, radii, colours, sides=6 ):
		rows, cs = [], []
		for i, p in enumerate( points ):
			d = ( points[ min( i + 1, len( points ) - 1 ) ] - points[ max( i - 1, 0 ) ] ).normalized()
			u = d.cross( Vector( ( 0.31, 0.95, 0.05 ) ) ).normalized(); w = d.cross( u )
			rows.append( [ p + ( u * math.cos( k / sides * 2 * PI ) + w * math.sin( k / sides * 2 * PI ) ) * radii[ i ] for k in range( sides ) ] )
			cs.append( [ colours[ i ] ] * sides )
		self.strip( rows, cs, True )
	def mesh( self, name ):
		me = bpy.data.meshes.new( name )
		me.from_pydata( [ tuple( p ) for p in self.v ], [], self.f )
		a = me.color_attributes.new( 'Col', 'FLOAT_COLOR', 'POINT' )
		a.data.foreach_set( 'color', np.array( [ ( *c, 1 ) for c in self.c ], dtype=np.float32 ).ravel() )
		me.polygons.foreach_set( 'use_smooth', [ True ] * len( me.polygons ) )
		me.materials.append( MATERIAL )
		return me

def material():
	m = bpy.data.materials.new( 'crop' ); m.use_nodes = True
	n = m.node_tree.nodes; n.clear(); l = m.node_tree.links
	col = n.new( 'ShaderNodeVertexColor' ); col.layer_name = 'Col'
	d = n.new( 'ShaderNodeBsdfDiffuse' ); t = n.new( 'ShaderNodeBsdfTranslucent' ); mx = n.new( 'ShaderNodeMixShader' ); mx.inputs[ 0 ].default_value = 0.3
	o = n.new( 'ShaderNodeOutputMaterial' )
	l.new( col.outputs[ 0 ], d.inputs[ 0 ] ); l.new( col.outputs[ 0 ], t.inputs[ 0 ] )
	l.new( d.outputs[ 0 ], mx.inputs[ 1 ] ); l.new( t.outputs[ 0 ], mx.inputs[ 2 ] ); l.new( mx.outputs[ 0 ], o.inputs[ 0 ] )
	return m

bpy.ops.wm.read_factory_settings( use_empty=True )
MATERIAL = material()

# --- corn ------------------------------------------------------------------------------------------------------------
LEAF, LEAF_LIT, RIB, DRY = srgb( 0x4f7a2b ), srgb( 0x7d9f3e ), srgb( 0xb9c983 ), srgb( 0xb39a58 )
STALK, HUSK, SILK, TASSEL = srgb( 0x7f9a48 ), srgb( 0x9db45a ), srgb( 0x6a3d20 ), srgb( 0xecd49a )

# fine: 1 the full thing, for the pictures; 0 a plain one of about 150 triangles, for beside the camera.
def corn( rng, fine=1 ):
	s, tall = Shape(), 2.02 + rng.random() * 0.24
	lean = Vector( ( rng.uniform( - 0.05, 0.05 ), rng.uniform( - 0.05, 0.05 ), 0 ) )
	at = lambda h: Vector( ( 0, 0, h ) ) + lean * ( h / tall ) ** 2 * tall
	n = 9 if fine else 3
	hs = [ tall * i / ( n - 1 ) for i in range( n ) ]
	s.tube( [ at( h ) for h in hs ], [ 0.016 - 0.011 * h / tall for h in hs ], [ mix( times( STALK, 0.8 ), STALK, h / tall ) for h in hs ], 6 if fine else 3 )
	count = 13 if fine else 9
	plane = rng.uniform( 0, PI )
	for i in range( count ):
		f = ( i + 0.6 ) / count
		h = tall * ( 0.1 + 0.83 * f )
		side = plane + ( PI if i % 2 else 0 ) + rng.uniform( - 0.45, 0.45 )
		# Longest at the ear's height, short and steep at the top, the lowest going dry.
		long = ( 0.5 + 0.45 * math.sin( PI * min( 1, f * 1.05 ) ** 0.9 ) ) * rng.uniform( 0.88, 1.1 )
		wide = 0.043 * ( 0.75 + 0.45 * math.sin( PI * f ) )
		steep = math.radians( 42 + 28 * f + rng.uniform( - 8, 8 ) ); droop = math.radians( rng.uniform( 105, 150 ) * ( 1.08 - 0.5 * f ) )
		dry = max( 0, 0.95 - f * 7 ) * rng.uniform( 0.5, 1 )
		out = Vector( ( math.cos( side ), math.sin( side ), 0 ) ); across = Vector( ( - out.y, out.x, 0 ) )
		p, rows, cs = at( h ), [], []
		seg = 16 if fine else 4
		base = times( mix( LEAF, LEAF_LIT, 0.15 + 0.6 * f * rng.uniform( 0.7, 1.2 ) ), rng.uniform( 0.88, 1.1 ) )
		twist, wave = rng.uniform( - 0.7, 0.7 ), rng.uniform( 0, 6 )
		for k in range( seg + 1 ):
			t = k / seg
			a = steep - droop * t ** 1.5
			d = out * math.cos( a ) + Vector( ( 0, 0, 1 ) ) * math.sin( a )
			if k: p = p + d * ( long / seg )
			up = d.cross( across ) * - 1
			w = wide * ( 0.7 + 0.3 * min( 1, t * 5 ) ) * ( 1 - t ** 2.6 ) + 0.0015
			sd = across * math.cos( twist * t ) + up * math.sin( twist * t ); nm = up * math.cos( twist * t ) - across * math.sin( twist * t )
			ripple = 0.011 * math.sin( wave + t * 22 ) if fine else 0
			c = mix( mix( base, LEAF_LIT, 0.35 * t ), DRY, min( 1, dry + max( 0, t - 0.86 ) * 3 * rng.random() ) )
			rib = mix( c, RIB, 0.75 * ( 1 - t ) )
			if fine:
				rows.append( [ p + sd * w + nm * ( w * 0.55 + ripple ), p + sd * w * 0.12, p - sd * w * 0.12, p - sd * w + nm * ( w * 0.55 - ripple ) ] )
				cs.append( [ c, rib, rib, times( c, 0.93 ) ] )
			else:
				rows.append( [ p + sd * w * 1.1 + nm * w * 0.5, p, p - sd * w * 1.1 + nm * w * 0.5 ] ); cs.append( [ c, rib, times( c, 0.9 ) ] )
		s.strip( rows, cs )
	# Its ear, in the husk, with the silk going brown.
	a = plane + rng.uniform( - 0.4, 0.4 ); out = Vector( ( math.cos( a ), math.sin( a ), 0 ) )
	d = ( out * 0.42 + Vector( ( 0, 0, 1 ) ) ).normalized(); b = at( tall * rng.uniform( 0.42, 0.5 ) ) + out * 0.014
	prof = [ ( 0, 0.012 ), ( 0.05, 0.027 ), ( 0.12, 0.031 ), ( 0.19, 0.022 ), ( 0.24, 0.007 ) ] if fine else [ ( 0, 0.014 ), ( 0.11, 0.034 ), ( 0.24, 0.005 ) ]
	s.tube( [ b + d * x for x, _ in prof ], [ r for _, r in prof ], [ mix( HUSK, LEAF_LIT, i * 0.1 ) for i in range( len( prof ) ) ], 8 if fine else 4 )
	for i in range( 14 if fine else 1 ):
		e = b + d * 0.23; q = ( d + Vector( ( rng.uniform( - 1, 1 ), rng.uniform( - 1, 1 ), rng.uniform( - 0.9, 0.4 ) ) ) * ( 0.9 if fine else 0.3 ) ).normalized()
		s.tube( [ e, e + q * 0.03, e + q * 0.05 - Vector( ( 0, 0, 0.02 ) ) ], [ 0.003, 0.0025, 0.001 ] if fine else [ 0.012, 0.012, 0.002 ], [ times( SILK, 1.5 ), SILK, SILK ], 3 )
	# The tassel: a spike and its branches.
	top = at( tall )
	for i in range( 12 if fine else 5 ):
		a = i * 2.4 + rng.random(); o = 0 if i == 0 else rng.uniform( 0.35, 0.8 ); ln = 0.3 if i == 0 else rng.uniform( 0.17, 0.25 )
		foot = top + Vector( ( 0, 0, - 0.02 + 0.09 * ( i / 12 if fine else i / 5 ) ) )
		d = Vector( ( math.cos( a ) * o, math.sin( a ) * o, 1 ) ).normalized(); tint = times( TASSEL, rng.uniform( 0.8, 1.12 ) )
		mid = foot + d * ln * 0.6; tip = mid + ( d + Vector( ( math.cos( a ) * o, math.sin( a ) * o, - o * 0.9 ) ) * 0.7 ).normalized() * ln * 0.45
		s.tube( [ foot, mid, tip ], [ 0.003, 0.0062, 0.002 ] if fine else [ 0.004, 0.011, 0.002 ], [ mix( STALK, tint, 0.5 ), tint, tint ], 4 if fine else 3 )
	return s

# --- wheat, ripe -----------------------------------------------------------------------------------------------------
STRAW, GRAIN, AWN, OLD = srgb( 0xc9a653 ), srgb( 0xd9b05a ), srgb( 0xe6cb87 ), srgb( 0xb08c48 )

def wheat( rng ):
	s, tall = Shape(), rng.uniform( 0.64, 0.8 )
	turn = rng.uniform( 0, 2 * PI ); out = Vector( ( math.cos( turn ), math.sin( turn ), 0 ) ); nod = rng.uniform( 0.05, 0.9 ) ** 1.4
	tint = rng.uniform( 0.85, 1.12 ); lean = rng.uniform( 0.0, 0.12 )
	pts, p = [], Vector( ( 0, 0, 0 ) )
	for i in range( 10 ):
		pts.append( p )
		a = lean + nod * max( 0, i / 9 - 0.55 ) * 1.5
		p = p + ( out * math.sin( a ) + Vector( ( 0, 0, math.cos( a ) ) ) ) * ( tall / 9 )
	s.tube( pts, [ 0.0022 ] * 10, [ times( mix( OLD, STRAW, i / 9 ), tint * 0.95 ) for i in range( 10 ) ], 4 )
	for i in range( 3 ):
		a = rng.uniform( 0, 2 * PI ); o = Vector( ( math.cos( a ), math.sin( a ), 0 ) ); ac = Vector( ( - o.y, o.x, 0 ) )
		q, rows, cs, ln = pts[ min( 8, 1 + i * 2 + rng.randrange( 3 ) ) ], [], [], rng.uniform( 0.14, 0.24 )
		c = times( mix( OLD, STRAW, rng.random() ), tint )
		for k in range( 7 ):
			t = k / 6; g = 1.15 - 2.9 * t
			if k: q = q + ( o * math.cos( g ) + Vector( ( 0, 0, math.sin( g ) ) ) ) * ln / 6
			w = 0.0045 * ( 1 - t ** 2 ) + 0.0006; r = ac * math.cos( t * 3 ) + Vector( ( 0, 0, 1 ) ) * math.sin( t * 3 )
			rows.append( [ q + r * w, q - r * w ] ); cs.append( [ c, times( c, 0.9 ) ] )
		s.strip( rows, cs )
	# The head: two ranks of plump grains and their long beards.
	d = ( pts[ - 1 ] - pts[ - 2 ] ).normalized(); u = d.cross( out ).normalized() if d.cross( out ).length > 0.01 else Vector( ( - out.y, out.x, 0 ) ); w = d.cross( u ); long = rng.uniform( 0.075, 0.1 )
	for i in range( 18 ):
		t = i / 17; side = 1 if i % 2 else - 1; third = ( i % 3 - 1 ) * 0.5
		b = pts[ - 1 ] + d * long * t + ( u * side * 0.0045 + w * third * 0.006 ) * ( 1 - 0.4 * t )
		g = ( d + u * side * 0.38 + w * third * 0.3 ).normalized(); c = times( mix( GRAIN, OLD, rng.random() * 0.45 ), tint )
		s.tube( [ b, b + g * 0.006, b + g * 0.014 ], [ 0.0018, 0.0042, 0.001 ], [ times( c, 0.75 ), c, times( c, 1.1 ) ], 5 )
		tip = b + g * 0.014; aw = ( d + u * side * 0.22 + w * third * 0.3 ).normalized() * rng.uniform( 0.05, 0.075 )
		s.tube( [ tip, tip + aw ], [ 0.0007, 0.0003 ], [ times( AWN, tint ), times( AWN, tint ) ], 3 )
	return s

# --- a crop in flower: its flowers white, for the game to colour (canola, mustard, flax, a flower farm's) ---------------
STEM, SAGE = srgb( 0x6f9440 ), srgb( 0x55803a )

def flowering( rng ):
	s, tall = Shape(), rng.uniform( 0.7, 0.86 )
	lean = Vector( ( rng.uniform( - 0.09, 0.09 ), rng.uniform( - 0.09, 0.09 ), 0 ) )
	at = lambda h: Vector( ( 0, 0, h ) ) + lean * h * h
	s.tube( [ at( tall * i / 5 ) for i in range( 6 ) ], [ 0.005 - 0.003 * i / 5 for i in range( 6 ) ], [ STEM ] * 6, 4 )
	heads = [ ( at( tall ), Vector( ( 0, 0, 1 ) ) ) ]
	for i in range( 5 ):
		a = i * 2.4 + rng.random(); h = tall * rng.uniform( 0.45, 0.75 ); o = Vector( ( math.cos( a ), math.sin( a ), 0 ) ); ln = tall * rng.uniform( 0.94, 1.02 ) - h
		b = at( h ); m = b + o * 0.05 + Vector( ( 0, 0, ln * 0.5 ) ); e = b + o * 0.1 + Vector( ( 0, 0, ln ) )
		s.tube( [ b, m, e ], [ 0.003, 0.0025, 0.0018 ], [ STEM ] * 3, 3 ); heads.append( ( e, Vector( ( o.x * 0.25, o.y * 0.25, 1 ) ) ) )
	for i in range( 7 ):
		a = i * 2.4; o = Vector( ( math.cos( a ), math.sin( a ), 0 ) ); ac = Vector( ( - o.y, o.x, 0 ) ); q = at( tall * ( 0.06 + 0.09 * i + 0.07 * rng.random() ) ); ln = 0.17 - 0.012 * i; rows, cs = [], []; c = times( SAGE, rng.uniform( 0.8, 1.15 ) )
		for k in range( 6 ):
			t = k / 5; g = 0.9 - 1.6 * t
			if k: q = q + ( o * math.cos( g ) + Vector( ( 0, 0, math.sin( g ) ) ) ) * ln / 5
			w = 0.026 * math.sin( PI * ( 0.12 + 0.84 * t ) ); rows.append( [ q + ac * w, q - ac * w ] ); cs.append( [ c, times( c, 0.88 ) ] )
		s.strip( rows, cs )
	for e, d in heads:
		for i in range( 20 ):
			a = i * 2.4; r = 0.006 + 0.0062 * math.sqrt( i ); o = Vector( ( math.cos( a ), math.sin( a ), 0 ) )
			c = e + o * r - Vector( ( 0, 0, i * 0.0042 ) ) + Vector( ( 0, 0, 0.02 ) ); f = ( o * ( 0.2 + i * 0.05 ) + Vector( ( 0, 0, 1 ) ) ).normalized()
			u = f.cross( Vector( ( 0.3, 0.9, 0.1 ) ) ).normalized(); w = f.cross( u ); white = ( rng.uniform( 0.72, 0.95 ), ) * 3
			for k in range( 4 ):
				b = k * PI / 2 + i; x = u * math.cos( b ) + w * math.sin( b ); y = f.cross( x )
				s.strip( [ [ c, c ], [ c + x * 0.006 + y * 0.0055, c + x * 0.006 - y * 0.0055 ], [ c + x * 0.0115 + y * 0.004, c + x * 0.0115 - y * 0.004 ] ], [ [ times( white, 0.8 ) ] * 2, [ white ] * 2, [ white ] * 2 ] )
	return s

# --- the pictures ------------------------------------------------------------------------------------------------------
sc = bpy.context.scene
sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = 28; sc.cycles.use_denoising = False; sc.cycles.max_bounces = 5
sc.render.film_transparent = True; sc.view_settings.view_transform = 'Standard'
sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'
world = bpy.data.worlds.new( 'sky' ); sc.world = world; world.use_nodes = True
world.node_tree.nodes[ 'Background' ].inputs[ 0 ].default_value = ( 1, 1, 1, 1 )
world.node_tree.nodes[ 'Background' ].inputs[ 1 ].default_value = 0.95
sun = bpy.data.objects.new( 'sun', bpy.data.lights.new( 'sun', 'SUN' ) ); sun.data.energy = 0.9; sun.data.angle = 0.6; sun.rotation_euler = ( 0.5, 0.35, 0 ); sc.collection.objects.link( sun )
cam = bpy.data.objects.new( 'cam', bpy.data.cameras.new( 'cam' ) ); cam.data.type = 'ORTHO'; sc.collection.objects.link( cam ); sc.camera = cam

def plant( meshes, spots ):
	made = []
	for mesh, x, y, turn, size in spots:
		o = bpy.data.objects.new( 'p', meshes[ mesh ] ); o.location = ( x, y, 0 ); o.rotation_euler = ( 0, 0, turn ); o.scale = ( size, ) * 3
		sc.collection.objects.link( o ); made.append( o )
	return made

# What each picture's middling colour is brought to, its top half's or the whole of one from above, so that the same
# field is the same colour drawn either way; a crop in flower only by how light its flowers are.
MEANS = { 'corn': srgb( 0x6a873f ), 'corn-top': srgb( 0x7f9649 ), 'wheat': srgb( 0xd2ab5c ) }

def level( im, name, above ):
	a = np.asarray( im ).astype( np.float32 ) / 255; c, al = a[ ..., :3 ], a[ ..., 3: ]
	lin = np.where( c <= 0.04045, c / 12.92, ( ( c + 0.055 ) / 1.055 ) ** 2.4 )
	half = slice( 0, None ) if above else slice( 0, a.shape[ 0 ] * 6 // 10 ); kind = name.split( '-' )[ 0 ]
	if kind in MEANS: gain = np.array( MEANS.get( name, MEANS[ kind ] ) ) / ( ( lin * al )[ half ].sum( ( 0, 1 ) ) / al[ half ].sum() )
	else:
		pale = ( al[ ..., 0 ] > 0.9 ) & ( c.min( -1 ) > 0.8 * c.max( -1 ) ) & ( c.max( -1 ) > 0.3 ); gain = 0.72 / lin[ pale ].mean()
		# (Its stems and leaves lighter than they come out under so many flowers.)
		lin = lin * ( 1 + 1.3 * np.clip( 1 - ( c.min( -1, keepdims=True ) / np.maximum( c.max( -1, keepdims=True ), 0.02 ) - 0.5 ) / 0.3, 0, 1 ) )
	print( 'level', name, gain ); lin = np.clip( lin * gain, 0, 1 )
	out = np.where( lin <= 0.0031308, lin * 12.92, 1.055 * np.maximum( lin, 1e-6 ) ** ( 1 / 2.4 ) - 0.055 )
	return Image.fromarray( ( np.concatenate( [ out, al ], -1 ) * 255 + 0.5 ).astype( np.uint8 ), 'RGBA' )

def shoot( name, wide, high, px, above=False ):
	if AGAIN: return level( Image.open( os.path.join( OUT, name + '.png' ) ).convert( 'RGBA' ), name, above )
	sc.render.resolution_x, sc.render.resolution_y = px
	cam.data.ortho_scale = max( wide, high ); cam.data.sensor_fit = 'HORIZONTAL' if wide >= high else 'VERTICAL'
	if above: cam.location = ( 0, 0, 20 ); cam.rotation_euler = ( 0, 0, 0 )
	else: cam.location = ( 0, - 20, high / 2 ); cam.rotation_euler = ( PI / 2, 0, 0 )
	sc.render.filepath = os.path.join( OUT, name + '.png' ); bpy.ops.render.render( write_still=True )
	return level( Image.open( sc.render.filepath ).convert( 'RGBA' ), name, above )

# Spots along rows, wrapped at the ends so a picture carries on into itself.
def rows( rng, kinds, long, across, every, jitter, size=0.08, depth=None ):
	out = []
	for y in across:
		n = round( long / every )
		for i in range( n ):
			x = - long / 2 + ( i + 0.5 ) * every + rng.uniform( - jitter, jitter ); one = ( rng.randrange( kinds ), y + rng.uniform( - jitter, jitter ), rng.uniform( 0, 2 * PI ), rng.uniform( 1 - size, 1 + size ) )
			for w in ( - long, 0, long ):
				if abs( x + w ) < long / 2 + 1: out.append( ( one[ 0 ], x + w, one[ 1 ], one[ 2 ], one[ 3 ] ) )
	return out

def clear( made ):
	for o in made: bpy.data.objects.remove( o )

if __name__ == '__main__':
	SHEET = Image.new( 'RGBA', ( 2048, 2048 ) )
	rng = random.Random( 7 )
	meshes = [ corn( rng ).mesh( f'corn{ i }' ) for i in range( 9 ) ]
	for i in range( 2 ):
		made = plant( meshes, rows( rng, 9, 3.0, ( 0, ), 0.2, 0.03 ) ); SHEET.paste( shoot( f'corn-{ i }', 3.0, 2.625, ( 1024, 896 ) ), ( i * 1024, 0 ) ); clear( made )
	made = plant( meshes, rows( rng, 9, 3.0, [ ( k - 3 ) * 0.8 for k in range( 7 ) ], 0.2, 0.03 ) ); SHEET.paste( shoot( 'corn-top', 3.0, 2.4, ( 640, 512 ), True ), ( 0, 1408 ) ); clear( made )
	meshes = [ wheat( rng ).mesh( f'wheat{ i }' ) for i in range( 16 ) ]
	made = plant( meshes, rows( rng, 16, 2.0, ( - 0.06, 0, 0.06 ), 0.021, 0.02, 0.1 ) ); SHEET.paste( shoot( 'wheat', 2.0, 1.0, ( 1024, 512 ) ), ( 0, 896 ) ); clear( made )
	made = plant( meshes, rows( rng, 16, 1.0, [ ( k - 7 ) * 1 / 12 for k in range( 15 ) ], 0.021, 0.02, 0.1 ) ); SHEET.paste( shoot( 'wheat-top', 1.0, 1.0, ( 512, 512 ), True ), ( 704, 1408 ) ); clear( made )
	meshes = [ flowering( rng ).mesh( f'flower{ i }' ) for i in range( 10 ) ]
	made = plant( meshes, rows( rng, 10, 2.0, ( - 0.05, 0.05 ), 0.08, 0.03, 0.12 ) ); SHEET.paste( shoot( 'flower', 2.0, 1.0, ( 1024, 512 ) ), ( 1024, 896 ) ); clear( made )
	made = plant( meshes, rows( rng, 10, 1.0, [ ( k - 5 ) * 0.125 for k in range( 11 ) ], 0.09, 0.04, 0.12 ) ); SHEET.paste( shoot( 'flower-top', 1.0, 1.0, ( 512, 512 ), True ), ( 1280, 1408 ) ); clear( made )
	SHEET.paste( ( 255, 255, 255, 255 ), ( 1984, 1984, 2048, 2048 ) )
	# The clear parts take the colour of what's next to them, so no edge or small copy goes dark: from ever smaller copies.
	def bled( im ):
		a = np.asarray( im ).astype( np.float32 ) / 255; rgb, al = a[ ..., :3 ] * a[ ..., 3: ], a[ ..., 3: ]
		levels = [ ( rgb, al ) ]
		while levels[ - 1 ][ 1 ].shape[ 0 ] > 8:
			c, w = levels[ - 1 ]; h = c.shape[ 0 ] // 2; k = c.shape[ 1 ] // 2
			levels.append( tuple( x[ : h * 2, : k * 2 ].reshape( h, 2, k, 2, - 1 ).mean( ( 1, 3 ) ) for x in ( c, w ) ) )
		fill = levels[ - 1 ][ 0 ] / np.maximum( levels[ - 1 ][ 1 ], 1e-4 )
		for c, w in reversed( levels[ : - 1 ] ):
			fill = np.repeat( np.repeat( fill, 2, 0 ), 2, 1 ); fill = fill * ( 1 - w ) + c
		out = np.concatenate( [ np.where( al > 0.02, a[ ..., :3 ], fill ), al ], - 1 )
		return Image.fromarray( ( np.clip( out, 0, 1 ) * 255 + 0.5 ).astype( np.uint8 ), 'RGBA' )
	whole = bled( SHEET ); whole.save( os.path.join( OUT, 'crops.png' ) )
	whole.save( os.path.join( KIT, 'crops.webp' ), quality=82, alpha_quality=80, exact=True, method=6 )
	whole.resize( ( 1024, 1024 ), Image.BOX ).save( os.path.join( KIT, 'crops-small.webp' ), quality=80, alpha_quality=80, exact=True, method=6 )
	# The plain corn for beside the camera.
	rng = random.Random( 21 ); near = []
	for i in range( 4 ):
		o = bpy.data.objects.new( f'corn-{ i }', corn( rng, 0 ).mesh( f'near{ i }' ) ); sc.collection.objects.link( o ); near.append( o ); print( 'near', len( o.data.polygons ) )
	bpy.ops.object.select_all( action='DESELECT' )
	for o in near: o.select_set( True )
	bpy.ops.export_scene.gltf( filepath=os.path.join( OUT, 'crops.glb' ), use_selection=True, export_materials='NONE', export_vertex_color='ACTIVE', export_all_vertex_colors=True )
