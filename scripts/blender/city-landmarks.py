"""Vancouver's landmarks for City Drive, one node each, which src/drive-app/city/landmarks.js puts
where OpenStreetMap has them (in place of their plain footprints).

    ~/bl/bin/python scripts/blender/city-landmarks.py drive/public/cities/kit/landmarks.glb

Each is modelled from its real size, standing on y = 0, its long side along x, in metres:
- lions_gate_tower: one of the Lions Gate Bridge's two green steel towers, 111 m from the water,
  its legs either side of the deck (the deck and cables are drawn by the page from the city file).
- harbour_centre: the 146 m tower with the round lookout on top, on its podium.
- canada_place: the cruise ship pier: the terminal along it and the five white sails.
- science_world: the geodesic dome on its base by False Creek.
- bc_place: the stadium: its bowl, the white roof and the ring of masts that holds it up.
"""
import math
import os
import sys

sys.path.insert( 0, os.path.dirname( __file__ ) )
from lib import ( box, cylinder, export, join, lathe, mat, reset, tris )  # noqa: E402

import bmesh  # noqa: E402
import bpy  # noqa: E402
from mathutils import Vector  # noqa: E402

OUT = sys.argv[ -1 ] if sys.argv[ -1 ].endswith( '.glb' ) else 'drive/public/cities/kit/landmarks.glb'


def g( x, y, z ):

	return Vector( ( x, - z, y ) )


def mesh_from( name, verts, faces, material ):

	m = bpy.data.meshes.new( name )
	m.from_pydata( [ g( *v ) for v in verts ], [], faces )
	m.update()
	o = bpy.data.objects.new( name, m )
	bpy.context.scene.collection.objects.link( o )
	o.data.materials.append( material )
	return o


def lions_gate_tower():

	green = mat( 'bridge_green', 0x4f7f62, 0.55, 0.3 )
	dark = mat( 'bridge_dark', 0x2f4a3a, 0.6, 0.2 )
	parts = []
	# Two legs, 4 x 3 m at the foot narrowing to 3 x 2.4, 13 m either side of the middle (the deck is
	# ~12 m wide between them), on concrete piers.
	pier = mat( 'pier', 0xb9b5aa, 0.9 )
	for z in ( - 9.5, 9.5 ):
		parts.append( box( ( 9, 8, 7 ), ( 0, 4, z ), pier, bevel = 0.3 ) )
		leg = mesh_from( 'leg', [
			( - 2.0, 8, z - 1.6 ), ( 2.0, 8, z - 1.6 ), ( 2.0, 8, z + 1.6 ), ( - 2.0, 8, z + 1.6 ),
			( - 1.5, 111, z - 1.2 ), ( 1.5, 111, z - 1.2 ), ( 1.5, 111, z + 1.2 ), ( - 1.5, 111, z + 1.2 ),
		], [ ( 0, 1, 2, 3 ), ( 4, 7, 6, 5 ), ( 0, 4, 5, 1 ), ( 1, 5, 6, 2 ), ( 2, 6, 7, 3 ), ( 3, 7, 4, 0 ) ], green )
		parts.append( leg )
		# Vertical ribs (the art deco fluting).
		for x in ( - 1.6, 1.6 ):
			parts.append( box( ( 0.4, 100, 0.4 ), ( x * 0.9, 58, z + ( 1.45 if z > 0 else - 1.45 ) ), dark ) )
		# The cap where the cable saddle sits.
		parts.append( box( ( 3.6, 2.5, 3.2 ), ( 0, 112, z ), dark, bevel = 0.3 ) )
	# Portals between the legs: under the deck, two above it and an arch at the top.
	for y, h in ( ( 50, 5 ), ( 80, 3.5 ), ( 100, 3 ) ):
		parts.append( box( ( 2.6, h, 17 ), ( 0, y, 0 ), green ) )
		parts.append( box( ( 2.8, 0.4, 17 ), ( 0, y - h / 2, 0 ), dark ) )
	# X bracing between the lower portals.
	for sign in ( - 1, 1 ):
		b = box( ( 1.2, 1.2, 30 ), ( 0, 0, 0 ), green )
		b.rotation_euler.x = sign * math.atan2( 26, 17 )
		b.location = g( 0, 65, 0 )
		parts.append( b )
	return join( parts, 'lions_gate_tower' )


def harbour_centre():

	concrete = mat( 'hc_concrete', 0xd4cfc4, 0.85 )
	glass = mat( 'hc_glass', 0x6a8494, 0.2, 0.45 )
	white = mat( 'hc_white', 0xeceae4, 0.6 )
	lookout = mat( 'hc_lookout', 0x3a4c58, 0.2, 0.6 )
	gold = mat( 'hc_gold', 0xc9a24a, 0.35, 0.7 )
	parts = []
	# The podium (the mall and university floors), stepped.
	parts.append( box( ( 80, 16, 78 ), ( 0, 8, 0 ), concrete ) )
	parts.append( box( ( 80.4, 9, 78.4 ), ( 0, 7, 0 ), glass ) )
	parts.append( box( ( 60, 10, 58 ), ( 0, 21, 0 ), concrete ) )
	# The tower: a concrete shaft 26 x 22 m, with dark glass bands up each face and the glass
	# elevator tower on its side.
	parts.append( box( ( 26, 131, 22 ), ( 0, 65.5, 0 ), concrete ) )
	for x in ( - 8, - 2.7, 2.7, 8 ):
		parts.append( box( ( 2.2, 120, 22.3 ), ( x, 70, 0 ), glass ) )
	for z in ( - 6, 0, 6 ):
		parts.append( box( ( 26.3, 120, 2.2 ), ( 0, 70, z ), glass ) )
	parts.append( box( ( 5, 140, 5 ), ( 0, 70, - 13.5 ), glass ) )
	parts.append( box( ( 5.4, 2, 5.4 ), ( 0, 140, - 13.5 ), white ) )
	# The lookout: a saucer 40 m across on top.
	saucer = lathe( [ ( 0, 131 ), ( 14, 131 ), ( 20, 134 ), ( 20.5, 137.5 ), ( 19, 141 ), ( 14, 143 ), ( 0, 143.5 ) ], lookout, segments = 40, axis = 'Y' )
	parts.append( saucer )
	parts.append( lathe( [ ( 0, 136.6 ), ( 20.7, 136.6 ), ( 20.7, 137.6 ), ( 0, 137.6 ) ], white, segments = 40, axis = 'Y' ) )
	parts.append( lathe( [ ( 0, 143.4 ), ( 9, 143.4 ), ( 7, 146 ), ( 0, 146.5 ) ], white, segments = 24, axis = 'Y' ) )
	parts.append( cylinder( 0.5, 14, ( 0, 153, 0 ), gold, axis = 'Y', verts = 8, r2 = 0.15 ) )
	return join( parts, 'harbour_centre' )


def sail( cx, cz, height, radius, material ):

	"""A tensile fabric peak: five corners pulled out, the cloth sagging in a concave curve from
	the rim up to the mast top, shaded smooth so it reads as fabric rather than facets."""
	bm = bmesh.new()
	n = 40
	steps = 9
	rows = []
	for k in range( steps ):
		t = k / ( steps - 1 )
		ring = []
		for i in range( n ):
			a = i / n * math.tau
			corner = 0.84 + 0.16 * math.cos( 5 * a )
			r = radius * corner * ( 1 - t ) ** 2.2 + 0.6 * t
			ring.append( bm.verts.new( g( cx + math.cos( a ) * r, height * t, cz + math.sin( a ) * r ) ) )
		rows.append( ring )
	for k in range( steps - 1 ):
		for i in range( n ):
			j = ( i + 1 ) % n
			bm.faces.new( ( rows[ k ][ i ], rows[ k ][ j ], rows[ k + 1 ][ j ], rows[ k + 1 ][ i ] ) )
	m = bpy.data.meshes.new( 'sail' )
	bm.to_mesh( m )
	bm.free()
	for poly in m.polygons:
		poly.use_smooth = True
	o = bpy.data.objects.new( 'sail', m )
	bpy.context.scene.collection.objects.link( o )
	o.data.materials.append( material )
	return o


def canada_place():

	white = mat( 'cp_white', 0xf4f4f0, 0.7 )
	sailcloth = mat( 'cp_sail', 0xfbfbf8, 0.55 )
	grey = mat( 'cp_grey', 0xb9bcbd, 0.7 )
	glass = mat( 'cp_glass', 0x2f4652, 0.15, 0.6 )
	mast = mat( 'cp_mast', 0xe8e8e4, 0.5, 0.4 )
	parts = []
	# The pier's terminal: 500 x 100 m, 18 m high, glass along its sides, a promenade deck round it.
	parts.append( box( ( 500, 14, 96 ), ( 0, 7, 0 ), grey ) )
	parts.append( box( ( 500.5, 6, 96.5 ), ( 0, 9, 0 ), glass ) )
	parts.append( box( ( 504, 0.8, 104 ), ( 0, 14.4, 0 ), white ) )
	parts.append( box( ( 430, 6, 70 ), ( 30, 17.5, 0 ), white ) )
	# The five sails along the outer (+x) end, over the hall.
	for ( x, z, h, r ) in ( ( 80, - 18, 34, 22 ), ( 120, 14, 38, 24 ), ( 160, - 14, 40, 25 ), ( 200, 16, 36, 23 ), ( 235, - 8, 32, 20 ) ):
		parts.append( sail( x, z, h, r, sailcloth ) )
		parts.append( cylinder( 0.8, h + 6, ( x, 20.5 + ( h + 6 ) / 2, z ), mast, axis = 'Y', verts = 8 ) )
	# The sails stand on the roof (20.5 m).
	for o in parts[ 4: ]:
		if o.name.startswith( 'sail' ):
			o.location.z += 20.5
	# The Pan Pacific hotel at the land (-x) end: a 23 storey slab.
	parts.append( box( ( 50, 70, 30 ), ( - 215, 55, 18 ), white ) )
	parts.append( box( ( 50.4, 62, 26 ), ( - 215, 55, 18 ), glass ) )
	return join( parts, 'canada_place' )


def science_world():

	silver = mat( 'sw_silver', 0xc9ced2, 0.35, 0.8 )
	strut = mat( 'sw_strut', 0x7f878c, 0.4, 0.6 )
	base = mat( 'sw_base', 0xd6d3cb, 0.85 )
	glass = mat( 'sw_glass', 0x33474f, 0.15, 0.6 )
	parts = []
	parts.append( box( ( 70, 8, 56 ), ( 0, 4, 0 ), base ) )
	parts.append( box( ( 70.4, 5, 56.4 ), ( 0, 4.5, 0 ), glass ) )
	# The dome: a geodesic sphere 47 m across, its middle 26 m up (resting on the base's legs).
	bpy.ops.mesh.primitive_ico_sphere_add( subdivisions = 3, radius = 23.5, location = g( 0, 30, 0 ) )
	dome = bpy.context.active_object
	dome.data.materials.append( silver )
	parts.append( dome )
	wire = dome.copy()
	wire.data = dome.data.copy()
	bpy.context.scene.collection.objects.link( wire )
	mod = wire.modifiers.new( 'w', 'WIREFRAME' )
	mod.thickness = 0.35
	bpy.context.view_layer.objects.active = wire
	bpy.ops.object.modifier_apply( modifier = 'w' )
	wire.data.materials.clear()
	wire.data.materials.append( strut )
	wire.scale = ( 1.006, 1.006, 1.006 )
	parts.append( wire )
	for a in range( 8 ):
		ang = a / 8 * math.tau
		parts.append( cylinder( 0.8, 12, ( math.cos( ang ) * 14, 8, math.sin( ang ) * 14 ), strut, axis = 'Y', verts = 8 ) )
	return join( parts, 'science_world' )


def bc_place():

	white = mat( 'bc_white', 0xf1f1ee, 0.6 )
	grey = mat( 'bc_grey', 0xa9adb0, 0.7 )
	glass = mat( 'bc_glass', 0x3a4e5a, 0.2, 0.5 )
	mast = mat( 'bc_mast', 0xe6e6e2, 0.5, 0.5 )
	parts = []
	a, b = 112, 94  # the oval's half length and half width
	# The bowl: an oval wall 32 m high with a glass band, stepped in near the top.
	outer = lathe( [ ( 0.0, 0 ), ( 1.0, 0 ), ( 1.0, 24 ), ( 0.97, 32 ), ( 0.0, 32 ) ], grey, segments = 48, axis = 'Y' )
	outer.scale = ( a, b, 1 )
	parts.append( outer )
	band = lathe( [ ( 0.0, 10 ), ( 1.003, 10 ), ( 1.003, 20 ), ( 0.0, 20 ) ], glass, segments = 48, axis = 'Y' )
	band.scale = ( a, b, 1 )
	parts.append( band )
	# The roof: a white membrane rising to 55 m, with the open centre's ring.
	roof = lathe( [ ( 0.97, 32 ), ( 0.75, 44 ), ( 0.45, 52 ), ( 0.2, 55 ), ( 0.0, 55.5 ) ], white, segments = 48, axis = 'Y' )
	roof.scale = ( a, b, 1 )
	parts.append( roof )
	# 36 masts round the rim, leaning out, 70 m to their tips, with a cable to the roof's crown each.
	for i in range( 36 ):
		ang = i / 36 * math.tau
		x, z = math.cos( ang ) * a, math.sin( ang ) * b
		m = cylinder( 0.9, 42, ( x * 1.02, 32 + 21, z * 1.02 ), mast, axis = 'Y', verts = 6, r2 = 0.5 )
		parts.append( m )
		tip = Vector( ( x * 1.02, 74, z * 1.02 ) )
		end = Vector( ( x * 0.35, 54, z * 0.35 ) )
		mid = ( tip + end ) / 2
		d = end - tip
		c = cylinder( 0.25, d.length, ( 0, 0, 0 ), mast, axis = 'Y', verts = 4 )
		c.rotation_mode = 'QUATERNION'
		c.rotation_quaternion = Vector( ( 0, 0, 1 ) ).rotation_difference( g( d.x, d.y, d.z ).normalized() )
		c.location = g( mid.x, mid.y, mid.z )
		parts.append( c )
	return join( parts, 'bc_place' )


def main():

	reset()
	nodes = [ lions_gate_tower(), harbour_centre(), canada_place(), science_world(), bc_place() ]
	print( { o.name: tris( o ) for o in nodes } )
	export( OUT, nodes )


main()
