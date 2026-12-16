"""City Drive's street things and trees, one node each, for src/drive-app/city/props.js to scatter
where OpenStreetMap maps them (and trees over the parks and woods).

    ~/bl/bin/python scripts/blender/city-props.py drive/public/cities/kit/props.glb

Nodes (metres, standing on y = 0, the front toward -z):
- maple: a street tree (Vancouver's are mostly maples, cherries and lindens), ~9 m; maple_far a
  plainer one for far away (and cherry_far).
- fir: a Douglas fir, Stanley Park's tall conifer, ~30 m (scaled per tree).
- cedar: a western red cedar, drooping tiers, ~22 m.
- cherry: a blossoming street cherry, ~7 m.
- lamp: a street lamp, a davit pole with its head over the road (+x).
- signal: a traffic signal: pole, a mast arm over the road (+x) and two signal heads.
- bench, hydrant, stop (a bus stop pole and sign).
Ambient occlusion is baked into each node's vertex colours.
"""
import math
import os
import random
import sys

sys.path.insert( 0, os.path.dirname( __file__ ) )
from lib import ( bake_ao, box, cylinder, export, join, mat, reset, sphere, tris )  # noqa: E402

import bpy  # noqa: E402

OUT = sys.argv[ -1 ] if sys.argv[ -1 ].endswith( '.glb' ) else 'drive/public/cities/kit/props.glb'


def crown( name, clusters, material, rng, subdiv = 1 ):

	"""A leafy crown: lumpy icospheres, each pushed about a little."""
	parts = []
	for ( x, y, z, r ) in clusters:
		bpy.ops.mesh.primitive_ico_sphere_add( subdivisions = subdiv, radius = r, location = ( x, - z, y ) )
		o = bpy.context.active_object
		for v in o.data.vertices:
			v.co *= 1 + rng.uniform( - 0.18, 0.18 )
		o.data.materials.append( material )
		parts.append( o )
	return parts


def maple( rng, leaf, name = 'maple', height = 9.0, subdiv = 2 ):

	bark = mat( 'bark', 0x5b4a3c, 0.95 )
	parts = [ cylinder( 0.22, 3.2, ( 0, 1.6, 0 ), bark, axis = 'Y', verts = 7, r2 = 0.16 ) ]
	for a in range( 3 ):
		ang = a * 2.1 + rng.uniform( - 0.3, 0.3 )
		dx, dz = math.cos( ang ) * 1.1, math.sin( ang ) * 1.1
		b = cylinder( 0.1, 2.4, ( dx / 2, 4.0, dz / 2 ), bark, axis = 'Y', verts = 5, r2 = 0.05 )
		b.rotation_euler = ( math.atan2( dz, 2.2 ), - math.atan2( dx, 2.2 ), 0 )
		parts.append( b )
	clusters = [ ( 0, height * 0.62, 0, 2.6 ) ]
	for a in range( 6 ):
		ang = a * math.pi / 3 + rng.uniform( - 0.4, 0.4 )
		r = rng.uniform( 1.4, 2.1 )
		clusters.append( ( math.cos( ang ) * r, height * rng.uniform( 0.5, 0.75 ), math.sin( ang ) * r, rng.uniform( 1.5, 2.0 ) ) )
	clusters.append( ( 0, height * 0.85, 0, 1.8 ) )
	parts += crown( name, clusters, leaf, rng, subdiv )
	return join( parts, name )


def conifer( rng, name, height, spread, tiers, droop, green ):

	bark = mat( 'bark_dark', 0x4a3a30, 0.95 )
	parts = [ cylinder( spread * 0.06, height * 0.35, ( 0, height * 0.175, 0 ), bark, axis = 'Y', verts = 6, r2 = spread * 0.04 ) ]
	base = height * 0.22
	for i in range( tiers ):
		t = i / tiers
		y = base + ( height - base ) * t
		r = spread * ( 1 - t ) ** 0.9 + 0.3
		h = ( height - base ) / tiers * 1.9
		bpy.ops.mesh.primitive_cone_add( vertices = 7, radius1 = r, radius2 = 0, depth = h, location = ( rng.uniform( - 0.2, 0.2 ), rng.uniform( - 0.2, 0.2 ), y + h / 2 ) )
		o = bpy.context.active_object
		o.rotation_euler.z = rng.uniform( 0, 6.28 )
		# Ragged, drooping tips.
		for v in o.data.vertices:
			if v.co.z < - h / 2 + 0.01:
				k = 1 + rng.uniform( - 0.22, 0.25 )
				v.co.x *= k
				v.co.y *= k
				v.co.z -= droop * rng.uniform( 0.5, 1.0 )
		o.data.materials.append( green[ i % len( green ) ] )
		parts.append( o )
	return join( parts, name )


def lamp():

	grey = mat( 'pole', 0x8a9094, 0.5, 0.6 )
	head = mat( 'lamphead', 0x6c7276, 0.45, 0.5 )
	light = mat( 'lamplight', 0xfff4d6, 0.3, emit = 0xfff1d0, strength = 0.0 )
	parts = [ cylinder( 0.11, 8.5, ( 0, 4.25, 0 ), grey, axis = 'Y', verts = 10, r2 = 0.07 ) ]
	parts.append( cylinder( 0.06, 2.2, ( 1.05, 8.4, 0 ), grey, axis = 'X', verts = 8 ) )
	parts.append( box( ( 0.8, 0.18, 0.38 ), ( 2.2, 8.38, 0 ), head, bevel = 0.05 ) )
	parts.append( box( ( 0.6, 0.03, 0.28 ), ( 2.2, 8.28, 0 ), light ) )
	parts.append( cylinder( 0.2, 0.6, ( 0, 0.3, 0 ), grey, axis = 'Y', verts = 10, r2 = 0.14 ) )
	return join( parts, 'lamp' )


def signal():

	pole = mat( 'signalpole', 0x5c6266, 0.5, 0.5 )
	yellow = mat( 'signalyellow', 0xd8b22a, 0.6 )
	black = mat( 'signalblack', 0x1d1f21, 0.6 )
	red, amber, green = mat( 'red', 0xc0392b, 0.3 ), mat( 'amber', 0xb98a2a, 0.3 ), mat( 'green', 0x2d7a4a, 0.3 )
	parts = [ cylinder( 0.16, 6.4, ( 0, 3.2, 0 ), pole, axis = 'Y', verts = 10, r2 = 0.12 ) ]
	parts.append( cylinder( 0.08, 7.0, ( 3.5, 6.1, 0 ), pole, axis = 'X', verts = 8, r2 = 0.06 ) )
	for x in ( 4.0, 6.6 ):
		parts.append( box( ( 0.62, 1.4, 0.06 ), ( x, 5.3, - 0.18 ), yellow ) )
		parts.append( box( ( 0.36, 1.05, 0.3 ), ( x, 5.3, 0 ), black ) )
		for k, m in enumerate( ( red, amber, green ) ):
			parts.append( cylinder( 0.12, 0.04, ( x, 5.65 - k * 0.34, 0.16 ), m, axis = 'Z', verts = 12 ) )
	# The pedestrian head on the pole.
	parts.append( box( ( 0.32, 0.6, 0.3 ), ( 0, 2.8, 0.25 ), black ) )
	return join( parts, 'signal' )


def bench():

	wood = mat( 'benchwood', 0x8a6a4a, 0.8 )
	iron = mat( 'benchiron', 0x2e3134, 0.5, 0.5 )
	parts = []
	for z in ( - 0.12, 0.05, 0.22 ):
		parts.append( box( ( 1.8, 0.04, 0.14 ), ( 0, 0.45, z ), wood ) )
	for y in ( 0.62, 0.78 ):
		parts.append( box( ( 1.8, 0.12, 0.04 ), ( 0, y, 0.33 ), wood ) )
	for x in ( - 0.75, 0.75 ):
		parts.append( box( ( 0.06, 0.45, 0.5 ), ( x, 0.22, 0.05 ), iron ) )
		parts.append( box( ( 0.06, 0.5, 0.06 ), ( x, 0.65, 0.33 ), iron ) )
	return join( parts, 'bench' )


def hydrant():

	red = mat( 'hydrantred', 0xb8362c, 0.5 )
	cap = mat( 'hydrantcap', 0xe8e4da, 0.5 )
	parts = [ cylinder( 0.13, 0.62, ( 0, 0.31, 0 ), red, axis = 'Y', verts = 12 ) ]
	parts.append( cylinder( 0.17, 0.08, ( 0, 0.04, 0 ), red, axis = 'Y', verts = 12 ) )
	parts.append( sphere( 0.14, ( 0, 0.64, 0 ), cap, scale = ( 1, 0.7, 1 ), segs = 12, rings = 6 ) )
	parts.append( cylinder( 0.05, 0.42, ( 0, 0.42, 0 ), red, axis = 'X', verts = 8 ) )
	parts.append( cylinder( 0.07, 0.1, ( 0, 0.4, - 0.15 ), cap, axis = 'Z', verts = 10 ) )
	return join( parts, 'hydrant' )


def stop():

	pole = mat( 'stoppole', 0x9aa0a4, 0.5, 0.5 )
	sign = mat( 'stopsign', 0x1f4e8c, 0.5 )
	white = mat( 'stopwhite', 0xf2f2ee, 0.5 )
	parts = [ cylinder( 0.05, 3.0, ( 0, 1.5, 0 ), pole, axis = 'Y', verts = 8 ) ]
	parts.append( box( ( 0.45, 0.6, 0.03 ), ( 0, 2.6, 0.06 ), sign ) )
	parts.append( box( ( 0.3, 0.12, 0.035 ), ( 0, 2.72, 0.06 ), white ) )
	return join( parts, 'stop' )


def main():

	reset()
	rng = random.Random( 4 )
	leaves = mat( 'leaves', 0x4f7a3c, 0.9 )
	nodes = [
		maple( random.Random( 4 ), leaves ),
		maple( random.Random( 9 ), mat( 'blossom', 0xe8b6c8, 0.9 ), 'cherry', 7.0 ),
		maple( random.Random( 4 ), leaves, 'maple_far', subdiv = 1 ),
		maple( random.Random( 9 ), mat( 'blossom', 0xe8b6c8, 0.9 ), 'cherry_far', 7.0, subdiv = 1 ),
		conifer( rng, 'fir', 30, 3.6, 9, 0.5, [ mat( 'fir1', 0x2f4f33, 0.95 ), mat( 'fir2', 0x355a3a, 0.95 ) ] ),
		conifer( rng, 'cedar', 22, 4.2, 8, 1.1, [ mat( 'cedar1', 0x3d5f36, 0.95 ), mat( 'cedar2', 0x46693c, 0.95 ) ] ),
		lamp(), signal(), bench(), hydrant(), stop(),
	]
	# Each node at the origin, side by side only while baking (so they don't shade each other).
	for i, o in enumerate( nodes ):
		o.location.x += i * 20
	bake_ao( nodes, samples = 48, floor = 0.45, distance = 1.2, ground = True, ground_size = 400 )
	for o in nodes:
		o.location.x -= nodes.index( o ) * 20
	print( { o.name: tris( o ) for o in nodes } )
	export( OUT, nodes )


main()
