// Packs the rival's car in Ceres's ball hall (ball-roll.js loads it): the game's own cyber muscle
// (drive/public/cars/cyber-muscle.glb), a fifth of its triangles and its pictures half the size, as
// it's only ever seen from some way off. Its colours are put on in ball-gear.js.
//
//   node scripts/pack-ceres-rival.mjs

import { join } from 'node:path';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, dequantize, meshopt, prune, simplify, textureCompress, weld } from '@gltf-transform/functions';
import sharp from 'sharp';
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';

await Promise.all( [ MeshoptEncoder.ready, MeshoptDecoder.ready, MeshoptSimplifier.ready ] );
const drive = join( import.meta.dirname, '..', 'drive', 'public' );
const io = new NodeIO()
	.registerExtensions( ALL_EXTENSIONS )
	.registerDependencies( { 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder } );
const doc = await io.read( join( drive, 'cars', 'cyber-muscle.glb' ) );
// (Its windows as plain tinted glass: one see-through as real glass is has the whole view drawn twice.)
for ( const ext of doc.getRoot().listExtensionsUsed() ) if ( /^KHR_materials_(transmission|volume|ior|clearcoat|specular|sheen|iridescence)$/.test( ext.extensionName ) ) ext.dispose();
const triangles = () => doc.getRoot().listMeshes().flatMap( mesh => mesh.listPrimitives() ).reduce( ( n, p ) => n + ( p.getIndices()?.getCount() ?? p.getAttribute( 'POSITION' ).getCount() ) / 3, 0 );
const was = triangles();
await doc.transform(
	dequantize(), dedup(), weld(),
	simplify( { simplifier: MeshoptSimplifier, ratio: 0.18, error: 0.012 } ),
	prune(),
	textureCompress( { encoder: sharp, targetFormat: 'webp', quality: 82, resize: [ 512, 512 ] } ),
	meshopt( { encoder: MeshoptEncoder, level: 'medium' } ),
);
const to = join( drive, 'rides', 'ceres-rival.glb' );
await io.write( to, doc );
console.log( `${ to }: ${ was } triangles to ${ triangles() }` );
