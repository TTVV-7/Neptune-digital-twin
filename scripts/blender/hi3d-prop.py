"""Shrink a hi3D model (image-to-3D GLB, ~50 MB) into a small game prop for City Drive.

    ~/bl/bin/python scripts/blender/hi3d-prop.py raw.glb out.glb --name steam_clock --height 5.5 --tris 12000 --texture 1024

Imports the model, joins it, decimates it to about --tris triangles, scales it so it stands
--height m tall on y = 0 centred on its foot, shrinks its textures to --texture px and writes one
node named --name (textures as JPEG). Our hi3D models come only from our own prompts and pictures.
"""
import argparse
import sys

import bpy

args = argparse.ArgumentParser()
args.add_argument( 'src' )
args.add_argument( 'out' )
args.add_argument( '--name', required = True )
args.add_argument( '--height', type = float, required = True )
args.add_argument( '--tris', type = int, default = 12000 )
args.add_argument( '--texture', type = int, default = 1024 )
a = args.parse_args( sys.argv[ sys.argv.index( '--' ) + 1: ] if '--' in sys.argv else sys.argv[ 1: ] )

bpy.ops.wm.read_factory_settings( use_empty = True )
bpy.ops.import_scene.gltf( filepath = a.src )
meshes = [ o for o in bpy.context.scene.objects if o.type == 'MESH' ]
bpy.ops.object.select_all( action = 'DESELECT' )
for o in meshes: o.select_set( True )
bpy.context.view_layer.objects.active = meshes[ 0 ]
if len( meshes ) > 1: bpy.ops.object.join()
obj = bpy.context.view_layer.objects.active
bpy.ops.object.parent_clear( type = 'CLEAR_KEEP_TRANSFORM' )
bpy.ops.object.transform_apply( location = True, rotation = True, scale = True )
for o in list( bpy.context.scene.objects ):
	if o is not obj: bpy.data.objects.remove( o )

tris = sum( len( p.vertices ) - 2 for p in obj.data.polygons )
if tris > a.tris:
	mod = obj.modifiers.new( 'decimate', 'DECIMATE' )
	mod.ratio = a.tris / tris
	mod.use_collapse_triangulate = True
	bpy.ops.object.modifier_apply( modifier = mod.name )

# Blender is z up: stand it on z = 0, centred on its foot, a.height tall.
vs = [ obj.matrix_world @ v.co for v in obj.data.vertices ]
lo = min( v.z for v in vs ); hi = max( v.z for v in vs )
foot = [ v for v in vs if v.z < lo + ( hi - lo ) * 0.05 ]
cx = ( min( v.x for v in foot ) + max( v.x for v in foot ) ) / 2
cy = ( min( v.y for v in foot ) + max( v.y for v in foot ) ) / 2
s = a.height / ( hi - lo )
for v in obj.data.vertices:
	v.co.x = ( v.co.x - cx ) * s; v.co.y = ( v.co.y - cy ) * s; v.co.z = ( v.co.z - lo ) * s
obj.name = a.name
for img in bpy.data.images:
	if img.size[ 0 ] > a.texture: img.scale( a.texture, a.texture )

print( 'tris', sum( len( p.vertices ) - 2 for p in obj.data.polygons ), 'was', tris )
bpy.ops.export_scene.gltf( filepath = a.out, export_format = 'GLB', export_image_format = 'JPEG', export_jpeg_quality = 85, use_selection = False, export_apply = True )
