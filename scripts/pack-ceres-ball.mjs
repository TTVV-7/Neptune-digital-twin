// Packs the giant ball you push round Ceres (built in Blender: scripts/blender/ceres-ball.py) for World Drive:
// welded, joined per material and meshopt-compressed as the cars are, its baked maps made WebP, written to
// drive/public/rides/ceres-ball.glb (ball-roll.js loads it).
//
//   node scripts/pack-ceres-ball.mjs out/ceres-ball.glb

import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { NodeIO, getBounds } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, flatten, join as joinMeshes, meshopt, prune, textureCompress, weld } from '@gltf-transform/functions';
import sharp from 'sharp';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';

const file = process.argv[ 2 ];
if ( ! file ) throw new Error( 'Usage: node scripts/pack-ceres-ball.mjs ceres-ball.glb' );
await Promise.all( [ MeshoptEncoder.ready, MeshoptDecoder.ready ] );
const io = new NodeIO()
	.registerExtensions( ALL_EXTENSIONS )
	.registerDependencies( { 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder } );
const doc = await io.read( file );
await doc.transform(
	flatten(), dedup(), weld(), joinMeshes(), prune(),
	// (The normal map kept sharper: its seams and tread are the ball's detail.)
	textureCompress( { encoder: sharp, targetFormat: 'webp', slots: /normal/, quality: 85 } ),
	// (Roughness and glow change slowly: half the size is plenty.)
	textureCompress( { encoder: sharp, targetFormat: 'webp', slots: /metallicRoughness|emissive/, quality: 80, resize: [ 960, 960 ] } ),
	textureCompress( { encoder: sharp, targetFormat: 'webp', slots: /baseColor/, quality: 82 } ),
	meshopt( { encoder: MeshoptEncoder, level: 'medium' } ),
);
const out = join( import.meta.dirname, '..', 'drive', 'public', 'rides' );
await mkdir( out, { recursive: true } );
const to = join( out, 'ceres-ball.glb' );
await io.write( to, doc );
const bounds = getBounds( doc.getRoot().listScenes()[ 0 ] );
const round = v => v.map( n => Math.round( n * 100 ) / 100 );
console.log( `${ to }: from ${ round( bounds.min ) } to ${ round( bounds.max ) } m` );
