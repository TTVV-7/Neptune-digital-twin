// Readies a garage upgrade's model (coins-rules.js's HOMES; home-garage.js's SHELLS) for World Drive:
// a GLB made with hi3D from Tom's credits (2026-12-10), written to drive/public/garages/<id>.glb.
//
//   node scripts/add-garage-model.mjs --file hi3d.glb --id lunar-garage --width 13 [--yaw 0] \
//     [--max-texture 1024] [--simplify 0.5]
//
// - Turned --yaw degrees about the up axis (from above, anticlockwise), so its door faces −Z.
// - Scaled to --width m across (x), standing on y = 0 round x = z = 0.
// - Compressed as the cars are (add-drive-car.mjs): meshopt geometry, WebP textures no bigger than
//   --max-texture, and --simplify its triangles (a share kept; hi3D's meshes are dense).
// Its size and where its roof is are printed, for SHELLS.

import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { NodeIO, getBounds } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, flatten, join as joinMeshes, meshopt, prune, simplify, textureCompress, weld } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
import sharp from 'sharp';

const { values: opts } = parseArgs( { options: {
	file: { type: 'string' },
	id: { type: 'string' },
	width: { type: 'string' },
	yaw: { type: 'string', default: '0' },
	'max-texture': { type: 'string', default: '1024' },
	simplify: { type: 'string', default: '0.5' },
} } );
if ( ! opts.file || ! opts.id || ! opts.width ) throw new Error( 'Usage: --file in.glb --id name --width m [--yaw deg]' );

await Promise.all( [ MeshoptEncoder.ready, MeshoptDecoder.ready, MeshoptSimplifier.ready ] );
const io = new NodeIO()
	.registerExtensions( ALL_EXTENSIONS )
	.registerDependencies( { 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder } );
const doc = await io.read( opts.file );
const scene = doc.getRoot().listScenes()[ 0 ];

// One root that turns, scales and moves it.
const root = doc.createNode( 'garage' );
for ( const child of scene.listChildren() ) {

	scene.removeChild( child );
	root.addChild( child );

}

scene.addChild( root );
const yaw = Number( opts.yaw ) * Math.PI / 180;
root.setRotation( [ 0, Math.sin( yaw / 2 ), 0, Math.cos( yaw / 2 ) ] );
let bounds = getBounds( scene );
const scale = Number( opts.width ) / ( bounds.max[ 0 ] - bounds.min[ 0 ] );
root.setScale( [ scale, scale, scale ] );
bounds = getBounds( scene );
root.setTranslation( [ - ( bounds.min[ 0 ] + bounds.max[ 0 ] ) / 2, - bounds.min[ 1 ], - ( bounds.min[ 2 ] + bounds.max[ 2 ] ) / 2 ] );

await doc.transform(
	flatten(),
	dedup(),
	weld(),
	simplify( { simplifier: MeshoptSimplifier, ratio: Number( opts.simplify ), error: 0.001 } ),
	joinMeshes(),
	prune(),
	textureCompress( { encoder: sharp, targetFormat: 'webp', resize: [ Number( opts[ 'max-texture' ] ), Number( opts[ 'max-texture' ] ) ] } ),
	meshopt( { encoder: MeshoptEncoder, level: 'medium' } ),
);

bounds = getBounds( scene );
const out = join( import.meta.dirname, '..', 'drive', 'public', 'garages' );
await mkdir( out, { recursive: true } );
const file = join( out, `${ opts.id }.glb` );
await io.write( file, doc );
const round = v => v.map( n => Math.round( n * 100 ) / 100 );
console.log( `${ file }: from ${ round( bounds.min ) } to ${ round( bounds.max ) } m` );
