"""City Drive's facade kit: one bay (3.6 m) of one floor (3.2 m) of every building style, modelled
in Blender and rendered straight on, packed into the atlases src/drive-app/city/build.js wraps
round every building.

    ~/bl/bin/python scripts/blender/city-kit.py OUTDIR

Writes into OUTDIR (drive/public/cities/kit):
- facades.webp: a row per style (scripts/make-city.py STYLES, in that order), four tiles each:
  the ground floor, two upper floors, and a second ground floor (a door, a lobby): the colour, with
  the bay's own shading (reveals, slabs, mullions).
- facades-pbr.webp: the same tiles: R glass (mirror-like, reflects the sky), G roughness, B where
  the building's colour tints it (its walls, 1) and where it keeps its own (glass, brick, frames, 0).
- roofs.webp: four roof tiles 4 m square (gravel, shingles, standing-seam metal, clay tile).

(The page now draws its walls from scripts/make-walls.py's pictures, which are made from this file's
styles without Blender; these atlases are no longer loaded.)

Lit by an even sky (and a little sun) so each tile carries its own contact shading; the page lights
the result again.
"""
import math
import os
import random
import sys

import bpy
import numpy as np

try:
	from PIL import Image
except ModuleNotFoundError:
	# Blender's venv may share Pillow with its base interpreter.
	import site
	sys.path.extend( site.getsitepackages( [ sys.base_prefix ] ) )
	from PIL import Image

OUT = sys.argv[ -1 ] if len( sys.argv ) > 1 and not sys.argv[ -1 ].endswith( '.py' ) else 'drive/public/cities/kit'
W, H = 3.6, 3.2  # one bay, one floor (m)
TILE = 512
STYLES = [
	'glass_teal', 'glass_blue', 'glass_dark', 'balcony_tower', 'concrete_office', 'stucco_apartments',
	'brick_red', 'brick_brown', 'shopfront', 'house_siding', 'house_stucco', 'industrial', 'civic', 'shed',
	# Variants build.js swaps in for a share of the buildings above (VARIANTS there), so a street isn't
	# one style over and over: rows 14 on in the atlas. Not in make-city's list.
	'glass_green', 'glass_banded', 'tower_white', 'tower_rails', 'masonry_cream', 'heritage_stone',
	'house_shingle', 'house_special', 'metal_panel', 'lowrise_wood',
]
COLUMNS = [ 'ground', 'upper', 'upper2', 'entrance' ]


def reset():

	bpy.ops.wm.read_factory_settings( use_empty = True )
	scene = bpy.context.scene
	scene.render.engine = 'CYCLES'
	scene.cycles.device = 'CPU'
	scene.cycles.samples = 6
	scene.cycles.use_denoising = True
	scene.render.film_transparent = False
	scene.view_settings.view_transform = 'Standard'
	scene.render.image_settings.file_format = 'PNG'
	scene.render.image_settings.color_mode = 'RGB'


def srgb_to_linear( c ):

	return tuple( v / 12.92 if v <= 0.04045 else ( ( v + 0.055 ) / 1.055 ) ** 2.4 for v in c )


def hexc( h ):

	return srgb_to_linear( [ int( h[ i:i + 2 ], 16 ) / 255 for i in ( 1, 3, 5 ) ] )


# --- materials -------------------------------------------------------------------------------
# Each material: its colour (or a procedural one), and what the masks say about it:
# glass (reflects the sky), rough(ness), tint (takes the building's colour), night (lit windows).

class Kind:

	def __init__( self, name, colour, rough = 0.8, glass = 0.0, tint = 0.0, night = 0.0, brick = None, noise = 0.0 ):

		self.name, self.colour, self.rough, self.glass, self.tint, self.night = name, colour, rough, glass, tint, night
		self.brick, self.noise = brick, noise


def material( kind, mode ):

	"""The material for a kind in a render mode: 'colour', 'mask' (R glass, G rough, B tint)."""
	key = f'{ kind.name }:{ mode }'
	if key in bpy.data.materials:
		return bpy.data.materials[ key ]
	m = bpy.data.materials.new( key )
	m.use_nodes = True
	nodes, links = m.node_tree.nodes, m.node_tree.links
	nodes.clear()
	out = nodes.new( 'ShaderNodeOutputMaterial' )
	if mode != 'colour':
		emit = nodes.new( 'ShaderNodeEmission' )
		value = ( kind.glass, kind.rough, kind.tint, 1 )
		emit.inputs[ 'Color' ].default_value = value
		links.new( emit.outputs[ 0 ], out.inputs[ 'Surface' ] )
		return m
	bsdf = nodes.new( 'ShaderNodeBsdfPrincipled' )
	bsdf.inputs[ 'Roughness' ].default_value = 0.9
	links.new( bsdf.outputs[ 0 ], out.inputs[ 'Surface' ] )
	base = ( *kind.colour, 1 )
	if kind.brick:
		mortar, a, b, scale = kind.brick
		coords = nodes.new( 'ShaderNodeTexCoord' )
		brick = nodes.new( 'ShaderNodeTexBrick' )
		brick.inputs[ 'Color1' ].default_value = ( *a, 1 )
		brick.inputs[ 'Color2' ].default_value = ( *b, 1 )
		brick.inputs[ 'Mortar' ].default_value = ( *mortar, 1 )
		brick.inputs[ 'Scale' ].default_value = scale
		brick.inputs[ 'Mortar Size' ].default_value = 0.013
		brick.inputs[ 'Brick Width' ].default_value = 0.5
		brick.inputs[ 'Row Height' ].default_value = 0.17
		mapping = nodes.new( 'ShaderNodeMapping' )
		mapping.inputs[ 'Rotation' ].default_value = ( math.pi / 2, 0, 0 )
		links.new( coords.outputs[ 'Object' ], mapping.inputs[ 'Vector' ] )
		links.new( mapping.outputs[ 0 ], brick.inputs[ 'Vector' ] )
		links.new( brick.outputs[ 'Color' ], bsdf.inputs[ 'Base Color' ] )
	elif kind.noise:
		coords = nodes.new( 'ShaderNodeTexCoord' )
		noise = nodes.new( 'ShaderNodeTexNoise' )
		noise.inputs[ 'Scale' ].default_value = 9
		noise.inputs[ 'Detail' ].default_value = 6
		ramp = nodes.new( 'ShaderNodeValToRGB' )
		lo = tuple( v * ( 1 - kind.noise ) for v in kind.colour )
		ramp.color_ramp.elements[ 0 ].color = ( *lo, 1 )
		ramp.color_ramp.elements[ 1 ].color = base
		links.new( coords.outputs[ 'Object' ], noise.inputs[ 'Vector' ] )
		links.new( noise.outputs[ 'Fac' ], ramp.inputs[ 'Fac' ] )
		links.new( ramp.outputs[ 'Color' ], bsdf.inputs[ 'Base Color' ] )
	else:
		bsdf.inputs[ 'Base Color' ].default_value = base
	return m


# --- geometry ------------------------------------------------------------------------------
# Blender's frame for a tile: x across the bay (0..W), z up the floor (0..H), the wall's face at
# y = 0, the camera looking from -y. Things standing out from the wall have y < 0.

PARTS = []  # ( object, kind )


def block( x0, x1, z0, z1, y0, y1, kind, name = 'b' ):

	import bmesh
	mesh = bpy.data.meshes.new( name )
	bm = bmesh.new()
	bmesh.ops.create_cube( bm, size = 1 )
	for v in bm.verts:
		v.co.x = x0 if v.co.x < 0 else x1
		v.co.y = y0 if v.co.y < 0 else y1
		v.co.z = z0 if v.co.z < 0 else z1
	bm.to_mesh( mesh )
	bm.free()
	obj = bpy.data.objects.new( name, mesh )
	bpy.context.scene.collection.objects.link( obj )
	PARTS.append( ( obj, kind ) )
	return obj


def cyl( x, z0, z1, y, r, kind ):

	bpy.ops.mesh.primitive_cylinder_add( radius = r, depth = z1 - z0, location = ( x, y, ( z0 + z1 ) / 2 ), vertices = 12 )
	PARTS.append( ( bpy.context.object, kind ) )


def wall( kind, x0 = 0, x1 = W, z0 = 0, z1 = H, depth = 0.3 ):

	block( x0, x1, z0, z1, 0, depth, kind, 'wall' )


def hole_wall( kind, holes, depth = 0.3 ):

	"""A wall over the whole tile with rectangular openings ( x0, x1, z0, z1 ), built from strips."""
	xs = sorted( { 0, W, *[ h[ 0 ] for h in holes ], *[ h[ 1 ] for h in holes ] } )
	for xa, xb in zip( xs, xs[ 1: ] ):
		mid = ( xa + xb ) / 2
		spans = sorted( ( h[ 2 ], h[ 3 ] ) for h in holes if h[ 0 ] <= mid <= h[ 1 ] )
		z = 0
		for za, zb in spans:
			if za > z:
				block( xa, xb, z, za, 0, depth, kind, 'wall' )
			z = max( z, zb )
		if z < H:
			block( xa, xb, z, H, 0, depth, kind, 'wall' )


def glazing( a, b, bottom, top, y, glass, rng ):

	# The fabric takes on the colour of the glazing in front of it.
	block( a, b, bottom, top, y, y + 0.02, pane( glass, rng ), 'glass' )
	if not rng or bottom < 0.1:
		return
	fabric = Kind( glass.name + '_linen', tuple( v * 0.6 + 0.2 for v in glass.colour ), rough = 0.36, glass = 0.32 )
	r = rng.random()
	if r < 0.45:
		hem = top - ( top - bottom ) * rng.uniform( 0.18, 0.75 )
		block( a, b, hem, top, y - 0.012, y, fabric )
		for z in np.arange( hem, top - 0.02, 0.085 ):
			block( a, b, z, z + 0.016, y - 0.026, y, K[ 'mullion' ] )
	elif r < 0.75:
		for x in ( a, b - 0.18 ):
			block( x, x + 0.18, bottom, top, y - 0.01, y, fabric )
			for i in range( 3 ):
				left = x + i * 0.06
				block( left, left + 0.034, bottom, top, y - 0.035, y, fabric )


def window( x0, x1, z0, z1, frame, glass, recess = 0.23, bar = 0.078, mullions = 1, transom = None, sill = None, rng = None ):

	"""A window in an opening: glass set back, a frame round it, mullions, maybe a sill."""
	step = ( x1 - x0 ) / mullions
	for i in range( mullions ):
		glazing( x0 + i * step, x0 + ( i + 1 ) * step, z0, z1, recess, glass, rng )
	trim = sill or K[ 'stone_trim' ]
	block( x0 - 0.07, x1 + 0.07, z1 + 0.015, z1 + 0.11, - 0.115, 0, trim )
	if z0 > 0.3:
		block( x0 - 0.09, x1 + 0.09, z0 - 0.105, z0 - 0.065, - 0.165, recess, trim, 'drip' )
		sill = trim
	elif z0 == 0:
		for x in ( 1.69, 1.91 ):
			block( x, x + 0.035, 0.82, 1.38, - 0.065, recess, K[ 'mullion' ] )
	block( x0, x1, z0, z0 + bar, recess - 0.14, recess - 0.002, frame )
	block( x0, x1, z1 - bar, z1, recess - 0.14, recess - 0.002, frame )
	block( x0, x0 + bar, z0 + bar, z1 - bar, recess - 0.14, recess - 0.002, frame )
	block( x1 - bar, x1, z0 + bar, z1 - bar, recess - 0.14, recess - 0.002, frame )
	for k in range( 1, mullions ):
		x = x0 + ( x1 - x0 ) * k / mullions
		block( x - bar / 2, x + bar / 2, z0, z1, recess - 0.11, recess - 0.002, frame )
	if transom:
		block( x0, x1, transom - bar / 2, transom + bar / 2, recess - 0.12, recess - 0.002, frame )
	if sill:
		block( x0 - 0.05, x1 + 0.05, z0 - 0.08, z0, - 0.13, recess, sill )


_panes = {}


def pane( glass, rng ):

	"""Glass, now and then with its blinds down or a lit room behind (a few shades of the same)."""
	if rng is None:
		return glass
	r = rng.random()
	if r < 0.09:
		key = glass.name + '+blind'
		if key not in _panes:
			_panes[ key ] = Kind( key, tuple( min( 1, v * 0.7 + 0.09 ) for v in glass.colour ), rough = 0.35, glass = glass.glass * 0.45, night = 1 )
		return _panes[ key ]
	if r < 0.5:
		key = glass.name + '+lit'
		if key not in _panes:
			_panes[ key ] = Kind( key, tuple( v * 1.25 + 0.02 for v in glass.colour ), rough = glass.rough, glass = glass.glass, night = 1 )
		return _panes[ key ]
	if r < 0.7:
		key = glass.name + '+dark'
		if key not in _panes:
			_panes[ key ] = Kind( key, tuple( v * 0.32 for v in glass.colour ), rough = glass.rough, glass = glass.glass )
		return _panes[ key ]
	return glass


def slats( kind, z0, z1, step = 0.2, depth = 0.025, x0 = 0, x1 = W ):

	"""Lapped siding: boards each standing out a little more at its foot."""
	z = z0
	while z < z1 - 1e-6:
		top = min( z1, z + step )
		block( x0, x1, z, top, - depth, 0.02, kind, 'slat' )
		block( x0, x1, z, z + 0.03, - depth - 0.012, - depth, kind, 'lip' )
		z = top


def ribs( kind, x0, x1, z0, z1, step = 0.2, depth = 0.04 ):

	x = x0
	while x < x1 - 1e-6:
		block( x, x + step * 0.45, z0, z1, - depth, 0.01, kind, 'rib' )
		x += step


# --- styles ----------------------------------------------------------------------------------

K = {}


def kinds():

	k = lambda name, *a, **kw: K.setdefault( name, Kind( name, *a, **kw ) )
	k( 'teal_glass', hexc( '#1f4a4f' ), rough = 0.08, glass = 1 )
	k( 'blue_glass', hexc( '#24405e' ), rough = 0.08, glass = 1 )
	k( 'dark_glass', hexc( '#15191d' ), rough = 0.06, glass = 1 )
	k( 'green_glass', hexc( '#2c5552' ), rough = 0.08, glass = 1 )
	k( 'clear_glass', hexc( '#3a4d55' ), rough = 0.1, glass = 0.8 )
	k( 'shop_glass', hexc( '#3b4549' ), rough = 0.1, glass = 0.7, night = 1 )
	k( 'spandrel_teal', hexc( '#173235' ), rough = 0.15, glass = 0.8 )
	k( 'spandrel_grey', hexc( '#9aa4aa' ), rough = 0.35, glass = 0.3 )
	k( 'mullion', hexc( '#9ea5a8' ), rough = 0.35 )
	k( 'mullion_dark', hexc( '#2b2f33' ), rough = 0.4 )
	k( 'white_frame', hexc( '#f3f3ef' ), rough = 0.5, tint = 1 )
	k( 'slab', hexc( '#ecebe6' ), rough = 0.7, tint = 1 )
	k( 'railing_glass', hexc( '#3d605f' ), rough = 0.1, glass = 0.7 )
	k( 'concrete', hexc( '#e4e2dc' ), rough = 0.9, tint = 1, noise = 0.12 )
	k( 'stucco', hexc( '#f2efe8' ), rough = 0.95, tint = 1, noise = 0.06 )
	k( 'siding', hexc( '#f4f4f1' ), rough = 0.8, tint = 1 )
	k( 'trim', hexc( '#f7f7f4' ), rough = 0.6 )
	k( 'dark_trim', hexc( '#33363a' ), rough = 0.6 )
	k( 'brick_red', hexc( '#8d4a37' ), brick = ( hexc( '#a49a8c' ), hexc( '#8a4231' ), hexc( '#6f3326' ), 2.3 ) )
	k( 'brick_brown', hexc( '#6e5444' ), brick = ( hexc( '#9c9488' ), hexc( '#6a4f41' ), hexc( '#523b30' ), 2.3 ) )
	k( 'stone', hexc( '#ddd3c0' ), rough = 0.9, brick = ( hexc( '#c4b9a5' ), hexc( '#ddd3c0' ), hexc( '#d2c7b2' ), 0.8 ), tint = 0.6 )
	k( 'stone_trim', hexc( '#e8e1d2' ), rough = 0.85 )
	k( 'wood_door', hexc( '#4f3a2b' ), rough = 0.6 )
	k( 'metal_door', hexc( '#5d666b' ), rough = 0.5 )
	k( 'sheet', hexc( '#e6e8e8' ), rough = 0.55, tint = 1 )
	k( 'board', hexc( '#efe9de' ), rough = 0.9, tint = 1 )
	k( 'awning_red', hexc( '#8c2f2a' ), rough = 0.85 )
	k( 'awning_green', hexc( '#2f5a45' ), rough = 0.85 )
	k( 'awning_navy', hexc( '#273a55' ), rough = 0.85 )
	k( 'sign', hexc( '#2a2d31' ), rough = 0.5, night = 0.6 )
	k( 'planter', hexc( '#596b4a' ), rough = 0.95 )
	k( 'paint', hexc( '#f0ede6' ), rough = 0.85, tint = 1 )
	k( 'spandrel_green', hexc( '#1e3b37' ), rough = 0.15, glass = 0.8 )
	k( 'band_white', hexc( '#eeeeea' ), rough = 0.4, glass = 0.1 )
	k( 'clear_rail', hexc( '#7f9a9f' ), rough = 0.08, glass = 0.6 )
	k( 'alu', hexc( '#b9bec1' ), rough = 0.35 )
	k( 'cream_brick', hexc( '#cdb68e' ), brick = ( hexc( '#b3a894' ), hexc( '#d2bc93' ), hexc( '#bfa57c' ), 2.3 ) )
	k( 'painted_brick', hexc( '#e8e4dc' ), brick = ( hexc( '#d6d1c8' ), hexc( '#ebe7df' ), hexc( '#e1ddd4' ), 2.3 ), tint = 0.8 )
	k( 'sandstone', hexc( '#c9b48f' ), rough = 0.9, brick = ( hexc( '#ad9d80' ), hexc( '#cbb791' ), hexc( '#bea983' ), 0.7 ) )
	k( 'shingle', hexc( '#7a5a3e' ), rough = 0.9, noise = 0.25 )
	k( 'panel_dark', hexc( '#3c4044' ), rough = 0.5 )
	k( 'panel_light', hexc( '#c8c9c6' ), rough = 0.55, tint = 0.7 )
	k( 'fibre_a', hexc( '#e9e6df' ), rough = 0.85, tint = 1 )
	k( 'fibre_b', hexc( '#5b5f63' ), rough = 0.8 )


def curtain_wall( glass, spandrel, mullion, step, band, rng, ground = False, entrance = False ):

	"""Glass from slab to slab, mullions every `step`, a spandrel band over each slab."""
	block( 0, W, 0, H, 0.12, 0.2, glass, 'back' )
	if ground:
		window( 0, W, 0, 2.75, mullion, glass, recess = 0.1, mullions = 4, transom = 2.2, rng = rng )
		block( 0, W, H - 0.45, H, - 0.02, 0.1, spandrel )
		if entrance:
			block( 0.6, 3.0, 0, 2.5, 0.05, 0.1, K[ 'dark_glass' ] )
			block( 1.78, 1.82, 0, 2.5, 0.0, 0.08, mullion )
			block( 0.3, 3.3, 2.5, 2.75, - 1.4, 0.1, K[ 'slab' ] )
		block( - 0.05, 0.05, 0, H, - 0.05, 0.12, mullion )
		return
	block( 0, W, 0, band, 0.0, 0.12, spandrel, 'spandrel' )
	n = round( W / step )
	for i in range( n ):
		glazing( i * W / n, ( i + 1 ) * W / n, band, H, 0.1, glass, rng )
		block( i * W / n + 0.07, ( i + 1 ) * W / n - 0.07, 0.065, band - 0.065, - 0.024, 0, K[ 'metal_door' ] if glass.name == 'dark_glass' else glass )
	block( 0, W, 2.57, 2.62, - 0.04, 0.1, mullion )
	for i in range( n ):
		x = i * W / n
		block( x - 0.035, x + 0.035, 0, H, - 0.07, 0.12, mullion, 'mullion' )
	for z in ( 0, band ):
		block( 0, W, z - 0.025, z + 0.025, - 0.05, 0.12, mullion, 'transom' )


def balcony_tower( col, rng ):

	if col in ( 'ground', 'entrance' ):
		# A podium of townhouses or a lobby: stone and dark frames, a door, planters.
		hole_wall( K[ 'stone' ], [ ( 0.35, 3.25, 0, 2.9 ) ] )
		if col == 'entrance':
			window( 0.35, 3.25, 0.0, 2.9, K[ 'dark_trim' ], K[ 'shop_glass' ], mullions = 3, transom = 2.4, rng = rng )
			block( 0, W, 2.95, 3.2, - 1.6, 0.1, K[ 'slab' ] )
		else:
			window( 0.35, 1.9, 0.5, 2.9, K[ 'dark_trim' ], K[ 'clear_glass' ], mullions = 2, transom = 2.3, rng = rng )
			block( 1.9, 3.25, 0, 2.9, 0.21, 0.3, K[ 'stone' ] )
			block( 2.15, 2.9, 1.15, 2.25, 0.11, 0.16, K[ 'clear_glass' ] )
			block( 2.05, 3.0, 0.0, 2.4, 0.15, 0.2, K[ 'wood_door' ] )
			block( 1.9, 2.05, 0.0, 2.9, 0.0, 0.3, K[ 'stone' ] )
			block( 0.2, 1.9, 0, 0.5, - 0.7, 0, K[ 'planter' ] )
		return
	# Floor-to-ceiling green glass behind a balcony: a slab edge and a glass railing.
	block( 0, W, 0, H, 0.6, 0.7, K[ 'green_glass' ], 'back' )
	n = 3
	for i in range( n ):
		glazing( i * W / n, ( i + 1 ) * W / n, 0.25, H, 0.55, K[ 'green_glass' ], rng )
		block( i * W / n - 0.04, i * W / n + 0.04, 0.25, H, 0.5, 0.6, K[ 'white_frame' ] )
	if col == 'upper':
		block( 0, W, 0, 0.25, - 1.5, 0.7, K[ 'slab' ], 'balcony' )
		block( 0, W, 0.25, 1.3, - 1.48, - 1.42, K[ 'railing_glass' ], 'railing' )
		block( 0, W, 1.25, 1.32, - 1.5, - 1.4, K[ 'white_frame' ] )
	else:
		block( 0, W, 0, 0.25, - 0.15, 0.7, K[ 'slab' ], 'slab' )
		block( 0, W, 0.25, 1.0, 0.45, 0.5, K[ 'railing_glass' ] )
	block( - 0.1, 0.1, 0, H, - 0.2, 0.7, K[ 'slab' ], 'fin' )


def concrete_office( col, rng ):

	if col in ( 'ground', 'entrance' ):
		hole_wall( K[ 'concrete' ], [ ( 0.25, 3.35, 0 if col == 'entrance' else 0.4, 2.8 ) ] )
		window( 0.25, 3.35, 0.0 if col == 'entrance' else 0.4, 2.8, K[ 'mullion_dark' ], K[ 'shop_glass' ], mullions = 2, transom = 2.35, rng = rng )
		block( 0, W, 2.8, 3.05, - 1.2, 0.0, K[ 'mullion_dark' ], 'canopy' )
		return
	x0, x1 = ( 0.5, 3.1 ) if col == 'upper' else ( 0.35, 3.25 )
	hole_wall( K[ 'concrete' ], [ ( x0, x1, 0.9, 2.7 ) ], depth = 0.4 )
	window( x0, x1, 0.9, 2.7, K[ 'mullion' ], K[ 'blue_glass' ], recess = 0.3, mullions = 2 if col == 'upper' else 3, rng = rng )
	block( 0, W, 0, 0.18, - 0.06, 0.1, K[ 'concrete' ], 'band' )


def stucco_apartments( col, rng ):

	if col in ( 'ground', 'entrance' ):
		if col == 'entrance':
			hole_wall( K[ 'stucco' ], [ ( 0.9, 2.7, 0.0, 2.6 ) ] )
			window( 0.9, 2.7, 0.0, 2.6, K[ 'dark_trim' ], K[ 'shop_glass' ], mullions = 2, rng = rng )
			block( 0.6, 3.0, 2.6, 2.8, - 1.2, 0.0, K[ 'dark_trim' ] )
		else:
			hole_wall( K[ 'stucco' ], [ ( 0.9, 2.7, 1.0, 2.5 ) ] )
			window( 0.9, 2.7, 1.0, 2.5, K[ 'white_frame' ], K[ 'clear_glass' ], mullions = 2, sill = K[ 'trim' ], rng = rng )
			block( 0.2, 3.4, 0.0, 0.6, - 0.8, 0, K[ 'planter' ] )
		return
	if col == 'upper':
		hole_wall( K[ 'stucco' ], [ ( 0.5, 3.1, 0.15, 2.5 ) ] )
		window( 0.5, 3.1, 0.15, 2.5, K[ 'white_frame' ], K[ 'clear_glass' ], mullions = 3, transom = 2.0, rng = rng )
		block( 0.2, 3.4, 0.0, 0.15, - 1.1, 0.0, K[ 'slab' ], 'balcony' )
		for i in range( 15 ):
			x = 0.25 + i * 3.1 / 14
			block( x - 0.015, x + 0.015, 0.15, 1.05, - 1.08, - 1.05, K[ 'dark_trim' ] )
		block( 0.2, 3.4, 1.02, 1.07, - 1.1, - 1.03, K[ 'dark_trim' ] )
	else:
		hole_wall( K[ 'stucco' ], [ ( 0.8, 2.8, 0.9, 2.4 ) ] )
		window( 0.8, 2.8, 0.9, 2.4, K[ 'white_frame' ], K[ 'clear_glass' ], mullions = 2, sill = K[ 'trim' ], rng = rng )


def brick( brick_kind, col, rng, paired = False ):

	if col in ( 'ground', 'entrance' ):
		# A shopfront under a sign band, between brick piers.
		hole_wall( brick_kind, [ ( 0.35, 3.25, 0.0, 2.6 ) ] )
		if col == 'entrance':
			window( 0.35, 3.25, 0.0, 2.6, K[ 'wood_door' ], K[ 'shop_glass' ], mullions = 3, transom = 2.1, rng = rng )
		else:
			block( 0.35, 3.25, 0.0, 0.5, 0.12, 0.2, K[ 'wood_door' ] )
			window( 0.35, 3.25, 0.5, 2.6, K[ 'wood_door' ], K[ 'shop_glass' ], mullions = 2, transom = 2.1, rng = rng )
		block( 0.2, 3.4, 2.65, 3.0, - 0.08, 0.0, K[ 'sign' ], 'sign' )
		block( 0, W, 3.0, 3.12, - 0.12, 0.0, K[ 'stone_trim' ], 'cornice' )
		return
	if paired:
		openings = [ ( 0.5, 1.6, 0.8, 2.75 ), ( 2.0, 3.1, 0.8, 2.75 ) ]
	else:
		openings = [ ( 0.9, 2.7, 0.75, 2.8 ) ] if col == 'upper' else [ ( 0.7, 1.65, 0.75, 2.8 ), ( 1.95, 2.9, 0.75, 2.8 ) ]
	hole_wall( brick_kind, openings, depth = 0.35 )
	for x0, x1, z0, z1 in openings:
		window( x0, x1, z0, z1, K[ 'trim' ] if not paired else K[ 'dark_trim' ], K[ 'clear_glass' ], recess = 0.22, mullions = 2 if x1 - x0 > 1.4 else 1, transom = ( z0 + z1 ) / 2, rng = rng )
		block( x0 - 0.1, x1 + 0.1, z1, z1 + 0.22, - 0.04, 0.05, K[ 'stone_trim' ], 'lintel' )
		block( x0 - 0.08, x1 + 0.08, z0 - 0.1, z0, - 0.07, 0.22, K[ 'stone_trim' ], 'sill' )


def shopfront( col, rng ):

	if col in ( 'ground', 'entrance' ):
		hole_wall( K[ 'paint' ], [ ( 0.25, 3.35, 0.0, 2.7 ) ] )
		if col == 'entrance':
			window( 0.25, 3.35, 0.0, 2.7, K[ 'dark_trim' ], K[ 'shop_glass' ], mullions = 3, transom = 2.2, rng = rng )
			awning = K[ 'awning_green' ]
		else:
			block( 0.25, 3.35, 0.0, 0.45, 0.1, 0.2, K[ 'dark_trim' ] )
			window( 0.25, 3.35, 0.45, 2.7, K[ 'dark_trim' ], K[ 'shop_glass' ], mullions = 2, transom = 2.2, rng = rng )
			awning = K[ 'awning_red' ] if rng.random() < 0.5 else K[ 'awning_navy' ]
		# A sloping awning.
		import bmesh
		mesh = bpy.data.meshes.new( 'awning' )
		bm = bmesh.new()
		v = [ bm.verts.new( p ) for p in ( ( 0.15, 0.0, 3.0 ), ( 3.45, 0.0, 3.0 ), ( 3.45, - 1.2, 2.45 ), ( 0.15, - 1.2, 2.45 ) ) ]
		bm.faces.new( v )
		bmesh.ops.solidify( bm, geom = bm.faces[:], thickness = 0.04 )
		bm.to_mesh( mesh )
		bm.free()
		obj = bpy.data.objects.new( 'awning', mesh )
		bpy.context.scene.collection.objects.link( obj )
		PARTS.append( ( obj, awning ) )
		block( 0.15, 3.45, 2.25, 2.45, - 1.22, - 1.18, awning )
		block( 0, W, 3.0, 3.2, - 0.06, 0.0, K[ 'paint' ] )
		return
	openings = [ ( 0.55, 1.6, 0.9, 2.6 ), ( 2.0, 3.05, 0.9, 2.6 ) ] if col == 'upper' else [ ( 0.9, 2.7, 0.9, 2.6 ) ]
	hole_wall( K[ 'paint' ], openings )
	for x0, x1, z0, z1 in openings:
		window( x0, x1, z0, z1, K[ 'white_frame' ], K[ 'clear_glass' ], transom = z0 + ( z1 - z0 ) * 0.55, sill = K[ 'trim' ], mullions = 2 if x1 - x0 > 1.4 else 1, rng = rng )


def house( stucco, col, rng ):

	skin = K[ 'stucco' ] if stucco else K[ 'siding' ]
	if col == 'entrance':
		hole_wall( skin, [ ( 1.3, 2.3, 0.0, 2.2 ) ], depth = 0.2 )
		block( 1.3, 2.3, 0.0, 2.2, 0.1, 0.15, K[ 'wood_door' ] if rng.random() < 0.5 else K[ 'awning_navy' ] )
		for x0, x1 in ( ( 1.18, 1.3 ), ( 2.3, 2.42 ) ):
			block( x0, x1, 0, 2.32, - 0.05, 0.1, K[ 'trim' ] )
		block( 1.18, 2.42, 2.2, 2.32, - 0.05, 0.1, K[ 'trim' ] )
		block( 0.9, 2.7, 2.5, 2.6, - 1.2, 0, K[ 'trim' ], 'porch' )
		if not stucco:
			slats( K[ 'siding' ], 0, H, x0 = 0, x1 = 1.18 )
			slats( K[ 'siding' ], 0, H, x0 = 2.42, x1 = W )
			slats( K[ 'siding' ], 2.32, H, x0 = 1.18, x1 = 2.42 )
		return
	if col == 'upper2':
		# A blank bit of wall (houses have fewer windows than bays).
		wall( skin, depth = 0.2 )
		if not stucco:
			slats( K[ 'siding' ], 0, H )
		return
	x0, x1, z0, z1 = ( 1.0, 2.6, 0.9, 2.5 )
	hole_wall( skin, [ ( x0, x1, z0, z1 ) ], depth = 0.2 )
	window( x0, x1, z0, z1, K[ 'trim' ] if not stucco else K[ 'dark_trim' ], K[ 'clear_glass' ], recess = 0.18, transom = ( z0 + z1 ) / 2, mullions = 2, sill = K[ 'trim' ], rng = rng )
	if not stucco:
		slats( K[ 'siding' ], 0, z0, x0 = 0, x1 = W )
		slats( K[ 'siding' ], z1, H, x0 = 0, x1 = W )
		slats( K[ 'siding' ], z0, z1, x0 = 0, x1 = x0 - 0.12 )
		slats( K[ 'siding' ], z0, z1, x0 = x1 + 0.12, x1 = W )
		for a, b in ( ( x0 - 0.12, x0 ), ( x1, x1 + 0.12 ) ):
			block( a, b, z0 - 0.1, z1 + 0.12, - 0.05, 0.1, K[ 'trim' ] )
		block( x0 - 0.12, x1 + 0.12, z1, z1 + 0.12, - 0.05, 0.1, K[ 'trim' ] )


def industrial( col, rng ):

	block( 0, W, 0, H, 0.0, 0.1, K[ 'sheet' ], 'back' )
	if col == 'ground':
		block( 0.3, 3.3, 0.0, 3.0, - 0.02, 0.02, K[ 'metal_door' ], 'door' )
		for z in np.arange( 0.1, 3.0, 0.12 ):
			block( 0.3, 3.3, z, z + 0.03, - 0.05, - 0.02, K[ 'metal_door' ] )
		block( 0.2, 3.4, 3.0, 3.15, - 0.25, 0.02, K[ 'dark_trim' ] )
		return
	ribs( K[ 'sheet' ], 0, W, 0, H )
	if col == 'entrance':
		block( 1.3, 2.3, 0.0, 2.2, - 0.06, 0.0, K[ 'metal_door' ] )
		block( 1.1, 2.5, 2.3, 2.4, - 0.8, 0.0, K[ 'dark_trim' ] )
	elif col == 'upper':
		block( 0.2, 3.4, 2.1, 2.8, - 0.07, - 0.04, pane( K[ 'clear_glass' ], rng ) )
		block( 0.2, 3.4, 2.04, 2.1, - 0.1, - 0.04, K[ 'dark_trim' ] )
		block( 0.2, 3.4, 2.8, 2.86, - 0.1, - 0.04, K[ 'dark_trim' ] )


def civic( col, rng ):

	if col in ( 'ground', 'entrance' ):
		opening = ( 0.9, 2.7, 0.0 if col == 'entrance' else 0.7, 2.9 )
		hole_wall( K[ 'stone' ], [ opening ], depth = 0.45 )
		window( *opening, K[ 'dark_trim' ], K[ 'clear_glass' ] if col == 'ground' else K[ 'shop_glass' ], recess = 0.35, mullions = 2, transom = 2.3, rng = rng )
		for a, b in ( ( 0, 0.9 ), ( 2.7, W ) ) if col == 'entrance' else ( ( 0, W ), ):
			block( a, b, 0, 0.5, - 0.15, 0.1, K[ 'stone_trim' ], 'plinth' )
	else:
		hole_wall( K[ 'stone' ], [ ( 1.0, 2.6, 0.7, 2.75 ) ], depth = 0.45 )
		window( 1.0, 2.6, 0.7, 2.75, K[ 'dark_trim' ], K[ 'clear_glass' ], recess = 0.35, mullions = 2, transom = 2.1, rng = rng )
		block( 0.9, 2.7, 0.6, 0.7, - 0.1, 0.35, K[ 'stone_trim' ] )
		if col == 'upper':
			block( 0.85, 2.75, 2.75, 2.95, - 0.12, 0.1, K[ 'stone_trim' ] )
	block( - 0.25, 0.25, 0, H, - 0.18, 0.1, K[ 'stone_trim' ], 'pilaster' )
	block( 0, W, H - 0.15, H, - 0.15, 0.1, K[ 'stone_trim' ] )


def shed( col, rng ):

	block( 0, W, 0, H, 0.0, 0.1, K[ 'board' ], 'back' )
	x = 0
	while x < W:
		block( x, x + 0.08, 0, H, - 0.04, 0.0, K[ 'board' ] )
		x += 0.3
	if col == 'ground':
		block( 0.5, 3.1, 0.0, 2.3, - 0.08, - 0.02, K[ 'board' ], 'door' )
		block( 0.5, 3.1, 1.12, 1.18, - 0.1, - 0.06, K[ 'trim' ] )
	elif col == 'entrance':
		block( 1.3, 2.3, 0.0, 2.1, - 0.08, - 0.02, K[ 'wood_door' ] )
	elif col == 'upper':
		block( 1.2, 2.4, 1.2, 2.0, - 0.08, - 0.04, pane( K[ 'clear_glass' ], rng ) )
		for a, b, c, d in ( ( 1.12, 2.48, 1.12, 1.2 ), ( 1.12, 2.48, 2.0, 2.08 ), ( 1.12, 1.2, 1.12, 2.08 ), ( 2.4, 2.48, 1.12, 2.08 ) ):
			block( a, b, c, d, - 0.1, - 0.04, K[ 'trim' ] )


# --- variants (rows 14 on) -------------------------------------------------------------------

def tower_white( col, rng ):

	"""A West End concrete tower: deep white slab balconies with solid upstands, sliding doors."""
	if col in ( 'ground', 'entrance' ):
		hole_wall( K[ 'concrete' ], [ ( 0.4, 3.2, 0.0 if col == 'entrance' else 0.6, 2.7 ) ] )
		window( 0.4, 3.2, 0.0 if col == 'entrance' else 0.6, 2.7, K[ 'alu' ], K[ 'shop_glass' ] if col == 'entrance' else K[ 'clear_glass' ], mullions = 3, transom = 2.25, rng = rng )
		block( 0, W, 2.85, 3.1, - 1.4, 0.0, K[ 'slab' ], 'canopy' )
		return
	block( 0, W, 0, H, 0.9, 1.0, K[ 'concrete' ], 'back' )
	for i in range( 3 ):
		glazing( 0.15 + i * 1.1, 0.15 + ( i + 1 ) * 1.1, 0.2, 2.55, 0.85, K[ 'clear_glass' ], rng )
		block( 0.11 + i * 1.1, 0.19 + i * 1.1, 0.2, 2.55, 0.8, 0.9, K[ 'alu' ] )
	block( 0, W, 2.55, H, 0.8, 0.95, K[ 'concrete' ] )
	if col == 'upper':
		block( - 0.02, W + 0.02, 0, 0.22, - 1.3, 0.95, K[ 'slab' ], 'balcony' )
		block( - 0.02, W + 0.02, 0.22, 1.05, - 1.3, - 1.18, K[ 'slab' ], 'upstand' )
	else:
		block( 0, W, 0, 0.22, - 0.1, 0.95, K[ 'slab' ] )
		block( 0, W, 0.22, 1.0, 0.0, 0.12, K[ 'slab' ] )
	block( - 0.12, 0.12, 0, H, - 1.3, 0.95, K[ 'slab' ], 'fin' )


def tower_rails( col, rng ):

	"""A glass tower of the 2000s: blue-grey glass, white frames, clear glass balcony rails."""
	if col in ( 'ground', 'entrance' ):
		curtain_wall( K[ 'clear_glass' ], K[ 'band_white' ], K[ 'alu' ], 1.2, 0.5, rng, True, col == 'entrance' )
		return
	block( 0, W, 0, H, 0.5, 0.6, K[ 'blue_glass' ], 'back' )
	for i in range( 2 ):
		glazing( i * W / 2, ( i + 1 ) * W / 2, 0.2, H, 0.45, K[ 'blue_glass' ], rng )
		block( i * W / 2 - 0.04, i * W / 2 + 0.04, 0.2, H, 0.4, 0.5, K[ 'white_frame' ] )
	if col == 'upper':
		block( 0, W, 0, 0.2, - 1.6, 0.6, K[ 'band_white' ], 'balcony' )
		block( 0, W, 0.2, 1.1, - 1.56, - 1.52, K[ 'clear_rail' ], 'railing' )
		block( 0, W, 1.07, 1.12, - 1.58, - 1.5, K[ 'alu' ] )
		for x in ( 0.02, 1.8, 3.58 ):
			block( x - 0.02, x + 0.02, 0.2, 1.1, - 1.58, - 1.5, K[ 'alu' ] )
	else:
		block( 0, W, 0, 0.2, - 0.1, 0.6, K[ 'band_white' ] )
		block( 0, W, 0.2, 1.0, 0.3, 0.33, K[ 'clear_rail' ] )


def masonry( skin, col, rng, arched = False ):

	"""Cream brick or sandstone: tall paired windows under stone heads, a plain shop below."""
	if col in ( 'ground', 'entrance' ):
		hole_wall( skin, [ ( 0.4, 3.2, 0.0, 2.7 ) ], depth = 0.4 )
		if col == 'entrance':
			window( 0.4, 3.2, 0.0, 2.7, K[ 'dark_trim' ], K[ 'shop_glass' ], recess = 0.3, mullions = 3, transom = 2.15, rng = rng )
		else:
			block( 0.4, 3.2, 0.0, 0.55, 0.2, 0.3, K[ 'dark_trim' ] )
			window( 0.4, 3.2, 0.55, 2.7, K[ 'dark_trim' ], K[ 'shop_glass' ], recess = 0.3, mullions = 2, transom = 2.15, rng = rng )
		block( 0, W, 2.8, 3.2, - 0.1, 0.0, K[ 'stone_trim' ], 'cornice' )
		for x in ( 0, W - 0.4 ):
			block( x, x + 0.4, 0, 2.8, - 0.08, 0.0, skin, 'pier' )
		return
	openings = [ ( 0.55, 1.55, 0.7, 2.75 ), ( 2.05, 3.05, 0.7, 2.75 ) ]
	hole_wall( skin, openings, depth = 0.4 )
	for x0, x1, z0, z1 in openings:
		window( x0, x1, z0, z1, K[ 'white_frame' ], K[ 'clear_glass' ], recess = 0.28, mullions = 1, transom = z0 + ( z1 - z0 ) * 0.62, rng = rng )
		block( x0 - 0.12, x1 + 0.12, z1, z1 + 0.28, - 0.06, 0.05, K[ 'stone_trim' ], 'head' )
		if arched:
			block( ( x0 + x1 ) / 2 - 0.1, ( x0 + x1 ) / 2 + 0.1, z1, z1 + 0.34, - 0.1, 0.05, K[ 'stone_trim' ], 'key' )
		block( x0 - 0.08, x1 + 0.08, z0 - 0.12, z0, - 0.1, 0.28, K[ 'stone_trim' ], 'sill' )
	if col == 'upper2':
		block( 0, W, 0, 0.16, - 0.05, 0.0, K[ 'stone_trim' ], 'string' )


def house_shingle( col, rng ):

	"""A Craftsman house: cedar shingles, white trim, wide windows of small panes."""
	if col == 'entrance':
		hole_wall( K[ 'shingle' ], [ ( 1.3, 2.3, 0.0, 2.2 ) ], depth = 0.2 )
		block( 1.3, 2.3, 0.0, 2.2, 0.1, 0.15, K[ 'wood_door' ] )
		for a, b in ( ( 1.16, 1.3 ), ( 2.3, 2.44 ) ):
			block( a, b, 0, 2.34, - 0.05, 0.1, K[ 'trim' ] )
		block( 1.16, 2.44, 2.2, 2.34, - 0.05, 0.1, K[ 'trim' ] )
		block( 0.6, 3.0, 2.5, 2.62, - 1.6, 0, K[ 'trim' ], 'porch' )
		for x in ( 0.7, 2.8 ):
			block( x, x + 0.16, 0, 2.5, - 1.55, - 1.39, K[ 'trim' ], 'post' )
		shingles( 0, H, skip = ( 1.16, 2.44, 0, 2.34 ) )
		return
	if col == 'upper2':
		wall( K[ 'shingle' ], depth = 0.2 )
		shingles( 0, H )
		return
	x0, x1, z0, z1 = 0.7, 2.9, 0.9, 2.45
	hole_wall( K[ 'shingle' ], [ ( x0, x1, z0, z1 ) ], depth = 0.2 )
	window( x0, x1, z0, z1, K[ 'trim' ], K[ 'clear_glass' ], recess = 0.16, mullions = 3, transom = z0 + ( z1 - z0 ) * 0.7, sill = K[ 'trim' ], rng = rng )
	for a, b in ( ( x0 - 0.14, x0 ), ( x1, x1 + 0.14 ) ):
		block( a, b, z0 - 0.1, z1 + 0.16, - 0.06, 0.1, K[ 'trim' ] )
	block( x0 - 0.14, x1 + 0.14, z1, z1 + 0.16, - 0.06, 0.1, K[ 'trim' ] )
	shingles( 0, H, skip = ( x0 - 0.14, x1 + 0.14, z0 - 0.1, z1 + 0.16 ) )


def shingles( z0, z1, skip = None ):

	"""Rows of cedar shingles, each a little proud of the one above, their joints staggered."""
	z, row = z0, 0
	while z < z1 - 1e-6:
		x = - 0.12 * ( row % 2 )
		while x < W:
			a, b = max( 0, x ), min( W, x + 0.2 )
			if not ( skip and a < skip[ 1 ] and b > skip[ 0 ] and z < skip[ 3 ] and z + 0.18 > skip[ 2 ] ):
				block( a + 0.006, b - 0.006, z, min( z1, z + 0.18 ), - 0.03, 0.02, K[ 'shingle' ], 'shingle' )
			x += 0.2
		z += 0.18
		row += 1


def house_special( col, rng ):

	"""A Vancouver Special: brick below, stucco above with wide aluminium windows and a deck rail."""
	if col in ( 'ground', 'entrance' ):
		skin = K[ 'brick_brown' ]
		if col == 'entrance':
			hole_wall( skin, [ ( 1.3, 2.3, 0.0, 2.15 ) ], depth = 0.2 )
			block( 1.3, 2.3, 0.0, 2.15, 0.1, 0.15, K[ 'metal_door' ] )
		else:
			hole_wall( skin, [ ( 0.6, 3.0, 0.9, 2.2 ) ], depth = 0.2 )
			window( 0.6, 3.0, 0.9, 2.2, K[ 'alu' ], K[ 'clear_glass' ], recess = 0.15, mullions = 3, rng = rng )
		block( 0, W, 2.6, H, - 0.05, 0.2, K[ 'stucco' ] )
		return
	hole_wall( K[ 'stucco' ], [ ( 0.35, 3.25, 0.8, 2.5 ) ], depth = 0.2 )
	window( 0.35, 3.25, 0.8, 2.5, K[ 'alu' ], K[ 'clear_glass' ], recess = 0.14, mullions = 4, rng = rng )
	if col == 'upper':
		block( 0, W, 0.0, 0.12, - 1.0, 0.0, K[ 'slab' ], 'deck' )
		for i in range( 19 ):
			x = 0.05 + i * 3.5 / 18
			block( x - 0.012, x + 0.012, 0.12, 1.0, - 0.98, - 0.95, K[ 'alu' ] )
		block( 0, W, 0.97, 1.02, - 1.0, - 0.93, K[ 'alu' ] )


def metal_panel( col, rng ):

	"""A new office or lab: dark and light metal panels, long ribbon windows."""
	if col in ( 'ground', 'entrance' ):
		curtain_wall( K[ 'dark_glass' ], K[ 'panel_dark' ], K[ 'mullion_dark' ], 1.2, 0.45, rng, True, col == 'entrance' )
		return
	panel = K[ 'panel_light' ] if col == 'upper' else K[ 'panel_dark' ]
	block( 0, W, 0, 1.05, - 0.02, 0.1, panel, 'panel' )
	block( 0, W, 2.55, H, - 0.02, 0.1, panel, 'panel' )
	for x in np.arange( 0, W, 0.9 ):
		block( x, x + 0.012, 0, 1.05, - 0.03, - 0.02, K[ 'panel_dark' ] )
		block( x, x + 0.012, 2.55, H, - 0.03, - 0.02, K[ 'panel_dark' ] )
	for i in range( 4 ):
		glazing( i * 0.9, ( i + 1 ) * 0.9, 1.05, 2.55, 0.12, K[ 'dark_glass' ] if col == 'upper2' else K[ 'clear_glass' ], rng )
		block( i * 0.9 - 0.03, i * 0.9 + 0.03, 1.05, 2.55, 0.0, 0.12, K[ 'mullion_dark' ] )
	block( 0, W, 1.02, 1.08, - 0.05, 0.12, K[ 'mullion_dark' ] )


def lowrise_wood( col, rng ):

	"""A four-storey wood-frame condo: two colours of fibre-cement panel, stacked windows, a Juliet rail."""
	if col in ( 'ground', 'entrance' ):
		hole_wall( K[ 'fibre_b' ], [ ( 0.5, 3.1, 0.0 if col == 'entrance' else 0.8, 2.6 ) ], depth = 0.2 )
		window( 0.5, 3.1, 0.0 if col == 'entrance' else 0.8, 2.6, K[ 'dark_trim' ], K[ 'shop_glass' ] if col == 'entrance' else K[ 'clear_glass' ], recess = 0.14, mullions = 2, rng = rng )
		if col == 'ground':
			block( 0.2, 3.4, 0, 0.55, - 0.7, 0, K[ 'planter' ] )
		return
	dark = col == 'upper2'
	skin = K[ 'fibre_b' ] if dark else K[ 'fibre_a' ]
	hole_wall( skin, [ ( 0.6, 1.7, 0.5, 2.6 ), ( 2.2, 3.1, 1.0, 2.6 ) ], depth = 0.2 )
	window( 0.6, 1.7, 0.5, 2.6, K[ 'dark_trim' ], K[ 'clear_glass' ], recess = 0.12, mullions = 1, transom = 1.1, rng = rng )
	window( 2.2, 3.1, 1.0, 2.6, K[ 'dark_trim' ], K[ 'clear_glass' ], recess = 0.12, mullions = 1, rng = rng )
	for x in np.arange( 0, W, 1.2 ):
		block( x, x + 0.015, 0, H, - 0.012, 0, K[ 'fibre_b' ] if not dark else K[ 'fibre_a' ] )
	block( 0.6, 1.7, 0.5, 1.45, - 0.12, - 0.1, K[ 'dark_trim' ], 'juliet' )
	for x in np.linspace( 0.62, 1.68, 9 ):
		block( x - 0.01, x + 0.01, 0.5, 1.45, - 0.12, - 0.1, K[ 'dark_trim' ] )



def build_tile( style, col, rng ):

	g = K
	upper = col.startswith( 'upper' )
	dark, silver = g[ 'dark_trim' ], g[ 'mullion' ]
	if style == 'balcony_tower' and upper:
		for x in np.linspace( 0.03, 3.57, 7 ):
			block( x - 0.022, x + 0.022, 0.23, 1.31, - 1.54, - 1.46, silver )
		block( 0, W, 1.29, 1.35, - 1.57, - 1.43, dark )
		block( 0, W, 0.17, 0.2, - 1.55, 0, dark )
	if style == 'stucco_apartments' and col == 'upper2':
		block( 0.55, 3.05, 0.69, 0.8, - 0.65, 0, g[ 'slab' ] )
		for x in np.linspace( 0.6, 3, 13 ):
			block( x, x + 0.035, 0.8, 1.64, - 0.6, - 0.55, dark )
		block( 0.55, 3.05, 1.61, 1.67, - 0.62, - 0.53, dark )
	if style == 'concrete_office':
		for x in ( 0, 3.585 ):
			block( x, x + 0.015, 0, H, - 0.08, 0, dark )
		for z in ( ( 0.21, 0.73, 2.97 ) if upper else ( 3.11, ) ):
			block( 0, W, z, z + 0.02, - 0.015, 0, silver )
	if style.startswith( 'brick' ) or style == 'civic':
		block( 0, W, 3.12, H, - 0.21, 0, g[ 'stone_trim' ] )
		block( 0, W, 3.07, 3.12, - 0.16, 0, g[ 'stone' ] )
	if col == 'upper2' and style in ( 'industrial', 'shed', 'house_stucco', 'brick_brown' ):
		block( 0.23, 0.99, 0.16, 0.59, - 0.26, 0, silver )
		for z in np.arange( 0.21, 0.56, 0.055 ):
			block( 0.28, 0.94, z, z + 0.03, - 0.29, - 0.26, dark )
	if style in ( 'industrial', 'shed' ):
		if col == 'upper':
			for x in ( ( 0.22, 1, 1.8, 2.6, 3.36 ) if style == 'industrial' else ( 1.8, ) ):
				block( x - 0.025, x + 0.025, 2.1 if style == 'industrial' else 1.2, 2.8 if style == 'industrial' else 2, - 0.13, - 0.07, dark )
		if col == 'ground':
			for x in ( 0.8, 1.5, 2.2 ):
				block( x, x + 0.55, 1.53, 1.94, - 0.12, 0, dark )
				block( x + 0.04, x + 0.51, 1.57, 1.9, - 0.13, 0, g[ 'blue_glass' ] )
	if col == 'entrance' and ( style.startswith( 'house' ) or style in ( 'industrial', 'shed' ) ):
		block( 1.4, 2.2, 1.22, 1.94, - 0.1, 0.1, dark )
		for x in ( 1.45, 1.82 ):
			block( x, x + 0.33, 1.27, 1.89, - 0.11, 0, g[ 'clear_glass' ] )
		block( 2.08, 2.16, 0.87, 1.05, - 0.15, 0.11, silver )
	if not upper and ( style.startswith( 'brick' ) or style == 'shopfront' ):
		y = - 1.26 if style == 'shopfront' else - 0.13
		z = 2.53 if style == 'shopfront' else 2.67
		block( 0.52, 3.08, z, z + 0.29, y, y + 0.05, dark )
		letters = bpy.data.curves.new( 'letters', 'FONT' )
		letters.body = { 'shopfront': 'M A R K E T', 'brick_red': 'C O F F E E', 'brick_brown': 'B A K E R Y' }[ style ]
		letters.align_x = 'CENTER'
		letters.align_y = 'CENTER'
		letters.size = 0.19
		obj = bpy.data.objects.new( 'lettering', letters )
		obj.rotation_euler.x = math.pi / 2
		obj.location = ( W / 2, y - 0.012, z + 0.145 )
		bpy.context.scene.collection.objects.link( obj )
		PARTS.append( ( obj, g[ 'stone_trim' ] ) )
		for h in ( z + 0.025, z + 0.245 ):
			block( 0.56, 3.04, h, h + 0.018, y - 0.01, y, g[ 'stone_trim' ] )
		for x in ( 0.72, 2.76 ):
			block( x, x + 0.12, z + 0.09, z + 0.2, y - 0.02, y, g[ 'stone_trim' ] )
		if style.startswith( 'brick' ):
			block( 0.24, 3.36, 2.32, 2.55, - 0.86, 0, g[ 'awning_green' if style == 'brick_red' else 'awning_red' ] )
		else:
			for x in np.arange( 0.18, 3.4, 0.3 ):
				block( x, x + 0.08, 2.25, 2.45, - 1.24, - 1.22, g[ 'stone_trim' ] )
	if style == 'glass_teal':
		curtain_wall( g[ 'teal_glass' ], g[ 'spandrel_teal' ], g[ 'mullion' ], 1.2, 0.55, rng, col in ( 'ground', 'entrance' ), col == 'entrance' )
	elif style == 'glass_blue':
		curtain_wall( g[ 'blue_glass' ], g[ 'spandrel_grey' ], g[ 'mullion' ], 1.8 if col == 'upper' else 0.9, 0.95, rng, col in ( 'ground', 'entrance' ), col == 'entrance' )
	elif style == 'glass_dark':
		curtain_wall( g[ 'dark_glass' ], g[ 'dark_glass' ], g[ 'mullion_dark' ], 1.8, 0.35, rng, col in ( 'ground', 'entrance' ), col == 'entrance' )
	elif style == 'balcony_tower':
		balcony_tower( col, rng )
	elif style == 'concrete_office':
		concrete_office( col, rng )
	elif style == 'stucco_apartments':
		stucco_apartments( col, rng )
	elif style == 'brick_red':
		brick( g[ 'brick_red' ], col, rng )
	elif style == 'brick_brown':
		brick( g[ 'brick_brown' ], col, rng, paired = True )
	elif style == 'shopfront':
		shopfront( col, rng )
	elif style == 'house_siding':
		house( False, col, rng )
	elif style == 'house_stucco':
		house( True, col, rng )
	elif style == 'industrial':
		industrial( col, rng )
	elif style == 'civic':
		civic( col, rng )
	elif style == 'shed':
		shed( col, rng )
	elif style == 'glass_green':
		curtain_wall( g[ 'green_glass' ], g[ 'spandrel_green' ], g[ 'mullion' ], 1.2, 0.5, rng, col in ( 'ground', 'entrance' ), col == 'entrance' )
	elif style == 'glass_banded':
		curtain_wall( g[ 'blue_glass' ], g[ 'band_white' ], g[ 'alu' ], 1.8, 1.05, rng, col in ( 'ground', 'entrance' ), col == 'entrance' )
	elif style == 'tower_white':
		tower_white( col, rng )
	elif style == 'tower_rails':
		tower_rails( col, rng )
	elif style == 'masonry_cream':
		masonry( g[ 'cream_brick' ], col, rng )
	elif style == 'heritage_stone':
		masonry( g[ 'sandstone' ], col, rng, arched = True )
	elif style == 'house_shingle':
		house_shingle( col, rng )
	elif style == 'house_special':
		house_special( col, rng )
	elif style == 'metal_panel':
		metal_panel( col, rng )
	elif style == 'lowrise_wood':
		lowrise_wood( col, rng )


# --- rendering -----------------------------------------------------------------------------

def stage( width, height, ortho, at, sky = 1.0, sun = 2.2 ):

	"""Camera straight at the tile (from -y), an even sky and a soft sun from the upper left."""
	scene = bpy.context.scene
	cam = bpy.data.objects.new( 'cam', bpy.data.cameras.new( 'cam' ) )
	cam.data.type = 'ORTHO'
	cam.data.ortho_scale = ortho
	cam.location = ( at[ 0 ], - 30, at[ 1 ] )
	cam.rotation_euler = ( math.pi / 2, 0, 0 )
	cam.data.clip_end = 100
	scene.collection.objects.link( cam )
	scene.camera = cam
	scene.render.resolution_x, scene.render.resolution_y = width, height
	world = bpy.data.worlds.new( 'sky' )
	world.use_nodes = True
	world.node_tree.nodes[ 'Background' ].inputs[ 'Strength' ].default_value = sky
	world.node_tree.nodes[ 'Background' ].inputs[ 'Color' ].default_value = ( 1, 1, 1, 1 )
	scene.world = world
	light = bpy.data.objects.new( 'sun', bpy.data.lights.new( 'sun', 'SUN' ) )
	light.data.energy = sun
	light.data.angle = math.radians( 12 )
	light.rotation_euler = ( math.radians( 50 ), math.radians( -25 ), math.radians( -20 ) )
	scene.collection.objects.link( light )
	return world, light


def render( path, mode, world, light ):

	scene = bpy.context.scene
	for obj, kind in PARTS:
		obj.data.materials.clear()
		obj.data.materials.append( material( kind, mode ) )
	if mode == 'colour':
		scene.cycles.samples = 6
		scene.cycles.use_denoising = True
		world.node_tree.nodes[ 'Background' ].inputs[ 'Strength' ].default_value = 1.0
		light.hide_render = False
	else:
		scene.cycles.samples = 2
		scene.cycles.use_denoising = False
		world.node_tree.nodes[ 'Background' ].inputs[ 'Strength' ].default_value = 0.0
		light.hide_render = True
	scene.render.filepath = path
	bpy.ops.render.render( write_still = True )


def load( path ):

	return np.asarray( Image.open( path ).convert( 'RGB' ).resize( ( TILE, TILE ), Image.LANCZOS ) ).astype( np.float32 )


def facades( out, tmp ):

	rows = []
	only = os.environ.get( 'ONLY' )
	for si, style in enumerate( STYLES ):
		if only and style not in only.split( ',' ):
			continue
		row = { 'colour': [], 'mask': [] }
		for ci, col in enumerate( COLUMNS ):
			reset()
			PARTS.clear()
			_panes.clear()
			K.clear()
			kinds()
			rng = random.Random( si * 31 + ci )
			# The tile and its neighbours (so shading at its edges is as it would be in a wall of them).
			for dx in ( -1, 0, 1 ):
				for dz in ( -1, 0, 1 ):
					if col in ( 'ground', 'entrance' ) and dz < 0:
						continue
					c = col if dz == 0 else ( 'upper' if dz > 0 else col )
					if dx and col == 'entrance':
						c = 'ground' if dz == 0 else c
					start = len( PARTS )
					build_tile( style, c, random.Random( si * 131 + ci * 17 + dx * 7 + dz * 3 ) if ( dx or dz ) else rng )
					for obj, _ in PARTS[ start: ]:
						obj.location.x += dx * W
						obj.location.z += dz * H
			if col in ( 'ground', 'entrance' ):
				block( - 2 * W, 3 * W, - 0.2, 0.0, - 6, 1, Kind( 'pavement', hexc( '#b9b5ad' ) ), 'pavement' )
			world, light = stage( 576, 512, W, ( W / 2, H / 2 ) )
			for mode in ( 'colour', 'mask' ):
				path = os.path.join( tmp, f'{ style }-{ col }-{ mode }.png' )
				render( path, mode, world, light )
				pixels = load( path )
				if mode == 'colour':
					# Rain streaks under projecting sills and pavement splash.
					x = np.linspace( 0, W, TILE )
					z = np.linspace( H, 0, TILE )[ :, None ]
					dirt = 0.24 * np.exp( - z * 4 ) if col in ( 'ground', 'entrance' ) else np.zeros_like( z )
					dirt = np.broadcast_to( dirt, ( TILE, TILE ) ).copy()
					for obj, _ in PARTS:
						if obj.name.startswith( 'drip' ) and not obj.location.length:
							a, b = obj.bound_box[ 0 ][ 0 ], obj.bound_box[ 6 ][ 0 ]
							d = obj.bound_box[ 0 ][ 2 ] - z
							dirt += 0.19 * ( x > a ) * ( x < b ) * ( d > 0 ) * np.exp( - np.maximum( d, 0 ) * 9 )
					pixels *= ( 1 - dirt * np.random.default_rng( si + ci ).uniform( 0.65, 1.35, TILE ) )[ :, :, None ]
				row[ mode ].append( pixels )
			print( 'tile', style, col, flush = True )
		rows.append( { k: np.concatenate( v, axis = 1 ) for k, v in row.items() } )
	colour = np.concatenate( [ r[ 'colour' ] for r in rows ], axis = 0 )
	mask = np.concatenate( [ r[ 'mask' ] for r in rows ], axis = 0 )
	# (No alpha anywhere: browsers premultiply images, which loses the colour where alpha is 0.)
	save( os.path.join( out, 'facades.webp' ), colour, quality = 78 )
	save( os.path.join( out, 'facades-pbr.webp' ), mask, quality = 76 )


def save( path, array, quality = 85 ):

	array = np.clip( array, 0, 255 ).astype( np.uint8 )
	Image.fromarray( array, 'RGBA' if array.shape[ 2 ] == 4 else 'RGB' ).save( path, 'WEBP', quality = quality, method = 6 )
	print( 'wrote', path, os.path.getsize( path ), flush = True )


# --- roofs ---------------------------------------------------------------------------------

def roofs( out, tmp ):

	tiles = []
	for name in ( 'gravel', 'shingles', 'metal', 'tile' ):
		reset()
		PARTS.clear()
		rng = random.Random( name )
		size = 4.0
		# Modelled lying in the x-z plane (seen from -y), so the same camera works.
		if name == 'gravel':
			block( - size, 2 * size, - size, 2 * size, 0.0, 0.1, Kind( 'gravel', hexc( '#8d8a84' ), noise = 0.35 ) )
			# Scatter the aggregate as a single mesh.
			import bmesh
			mesh = bpy.data.meshes.new( 'aggregate' )
			bm = bmesh.new()
			bmesh.ops.create_icosphere( bm, subdivisions = 1, radius = 1 )
			bm.verts.index_update()
			unit = [ v.co.copy() for v in bm.verts ]
			triangles = [ [ v.index for v in f.verts ] for f in bm.faces ]
			bm.free()
			verts, faces = [], []
			for _ in range( 6500 ):
				x, z = rng.uniform( - 0.04, 4.04 ), rng.uniform( - 0.04, 4.04 )
				r = rng.uniform( 0.009, 0.032 )
				offset = len( verts )
				verts.extend( ( x + v.x * r, v.y * r, z + v.z * r ) for v in unit )
				faces.extend( [ offset + i for i in f ] for f in triangles )
			mesh.from_pydata( verts, [], faces )
			obj = bpy.data.objects.new( 'aggregate', mesh )
			bpy.context.scene.collection.objects.link( obj )
			PARTS.append( ( obj, Kind( 'pebble', hexc( '#aba79c' ) ) ) )
			steel = Kind( 'galvanized', hexc( '#c1c5bf' ), noise = 0.3 )
			grille = Kind( 'grille', hexc( '#35393b' ) )
			for x, z, r in ( ( 1.1, 2.9, 0.32 ), ( 1.85, 2.9, 0.22 ), ( 3.35, 0.67, 0.12 ) ):
				y = - r * 1.4
				block( x - r - 0.08, x + r + 0.08, z - r - 0.08, z + r + 0.08, y, 0, steel )
				bpy.ops.mesh.primitive_cylinder_add( radius = r, depth = 0.04, location = ( x, y, z ), rotation = ( math.pi / 2, 0, 0 ), vertices = 32 )
				PARTS.append( ( bpy.context.object, grille ) )
				for i in range( - 5, 6 ):
					w = r * math.sqrt( 1 - ( i / 6 ) ** 2 )
					h = z + i * r / 6
					block( x - w, x + w, h, h + 0.012, y - 0.035, y, steel )
				block( x - 0.02, x + 0.02, z - r, z + r, y - 0.04, y, steel )
		elif name == 'shingles':
			block( - 1, 5, - 1, 5, 0, 0.1, Kind( 'felt', hexc( '#282931' ) ) )
			for row in range( - 1, 25 ):
				z = row / 6
				for i in range( - 1, 13 ):
					x = ( i + 0.5 * ( row % 2 ) ) / 3
					shade = rng.randrange( 6 )
					slate = Kind( f'slate{ shade }', tuple( v * ( 0.6 + shade * 0.09 ) for v in hexc( '#97999d' ) ), noise = 0.55 )
					block( x, x + 0.325, z, z + 0.164, - 0.022, 0, slate )
					block( x, x + 0.325, z, z + 0.023, - 0.036, 0, slate )
		elif name == 'metal':
			sheet = Kind( 'zinc', hexc( '#a6b1b8' ), noise = 0.16 )
			block( - 1, 5, - 1, 5, 0, 0.1, sheet )
			for x in np.arange( 0.04, size, 0.5 ):
				block( x, x + 0.035, - 1, 5, - 0.07, 0, Kind( 'fold', hexc( '#697278' ) ) )
				block( x, x + 0.022, - 1, 5, - 0.085, 0, Kind( 'cap', hexc( '#dfe3e3' ) ) )
				for dx in ( 0.17, 0.34 ):
					block( x + dx, x + dx + 0.018, - 1, 5, - 0.012, 0, sheet )
		else:
			block( - 1, 5, - 1, 5, 0, 0.1, Kind( 'terracotta', hexc( '#803e2a' ) ) )
			for row in range( - 1, 13 ):
				z = row / 3
				for i in range( 16 ):
					x = i / 4
					shade = rng.randrange( 5 )
					clay = Kind( f'clay{ shade }', tuple( v * ( 0.7 + shade * 0.08 ) for v in hexc( '#cc7149' ) ), noise = 0.22 )
					block( x, x + 0.25, z, z + 0.327, - 0.024, 0, clay )
					cyl( x + 0.125, z, z + 0.326, - 0.02, 0.09, clay )
					cyl( x + 0.125, z, z + 0.032, - 0.02, 0.103, clay )
		world, light = stage( 512, 512, size, ( size / 2, size / 2 ) )
		light.rotation_euler = ( math.radians( 35 ), math.radians( -30 ), 0 )
		path = os.path.join( tmp, f'roof-{ name }.png' )
		render( path, 'colour', world, light )
		tiles.append( load( path ) )
		print( 'roof', name, flush = True )
	save( os.path.join( out, 'roofs.webp' ), np.concatenate( tiles, axis = 1 ), quality = 85 )


if __name__ == '__main__':

	os.makedirs( OUT, exist_ok = True )
	tmp = os.environ.get( 'KIT_TMP', '/tmp/city-kit-tiles' )
	os.makedirs( tmp, exist_ok = True )
	which = os.environ.get( 'KIT', 'facades,roofs' ).split( ',' )
	if 'roofs' in which:
		roofs( OUT, tmp )
	if 'facades' in which:
		facades( OUT, tmp )
