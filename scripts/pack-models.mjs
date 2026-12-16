// Shrinks World Drive's models in place, so they download faster: every GLB under drive/public's
// cars/, rides/, garages/ and ride/ (or just the files named) is re-encoded with meshopt's
// filters (level 'high': octahedral normals, the same int8 layout the game already reads, ~20%
// smaller than 'medium'), and a mesh denser than BUDGET triangles is simplified down to it (hi3D's
// garages came in at ~690k triangles). Textures stay WebP: KTX2 (ETC1S/UASTC) was tried on the
// cars on 2026-12-15 and made every file bigger to download (hypercar 0.87 -> 1.57 MB).
//
//   node scripts/pack-models.mjs              (all of them)
//   node scripts/pack-models.mjs drive/public/garages/lunar-garage.glb
//   node scripts/pack-models.mjs --dry        (print what it would save, write nothing)
//
// Safe to run again: a file that comes out no smaller is left as it was.

import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { meshopt, simplify, weld } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
import { gzipSync } from 'node:zlib';

// Triangles a single model may have before it's simplified (the densest Blender ride, the hypercar,
// has ~66k; the garages are seen whole from the Moon base and from inside).
const BUDGET = 160000;
const FOLDERS = [ 'cars', 'rides', 'garages', 'ride' ];

const args = process.argv.slice( 2 );
const dry = args.includes( '--dry' );
const named = args.filter( arg => ! arg.startsWith( '--' ) );
const root = join( import.meta.dirname, '..', 'drive', 'public' );
const files = named.length ? named : ( await Promise.all( FOLDERS.map( async folder => ( await readdir( join( root, folder ) ) ).filter( name => name.endsWith( '.glb' ) ).map( name => join( root, folder, name ) ) ) ) ).flat();

await Promise.all( [ MeshoptEncoder.ready, MeshoptDecoder.ready, MeshoptSimplifier.ready ] );
const io = new NodeIO()
	.registerExtensions( ALL_EXTENSIONS )
	.registerDependencies( { 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder } );

const triangles = doc => doc.getRoot().listMeshes().flatMap( mesh => mesh.listPrimitives() )
	.reduce( ( sum, prim ) => sum + ( prim.getIndices() ?? prim.getAttribute( 'POSITION' ) ).getCount() / 3, 0 );
const kb = bytes => `${ Math.round( bytes / 1024 ) } KB`;
let before = 0, after = 0, beforeGz = 0, afterGz = 0;
for ( const file of files ) {

	const old = await readFile( file );
	const doc = await io.readBinary( new Uint8Array( old ) );
	const tris = triangles( doc );
	const steps = [];
	if ( tris > BUDGET ) steps.push( weld(), simplify( { simplifier: MeshoptSimplifier, ratio: BUDGET / tris, error: 0.002, lockBorder: true } ) );
	steps.push( meshopt( { encoder: MeshoptEncoder, level: 'high' } ) );
	await doc.transform( ...steps );
	const now = Buffer.from( await io.writeBinary( doc ) );
	const smaller = now.length < old.length;
	const kept = smaller ? now : old;
	before += old.length; after += kept.length;
	beforeGz += gzipSync( old ).length; afterGz += gzipSync( kept ).length;
	console.log( `${ file.slice( root.length + 1 ) }: ${ kb( old.length ) } -> ${ kb( kept.length ) }${ tris > BUDGET ? ` (${ Math.round( tris / 1000 ) }k -> ${ Math.round( triangles( doc ) / 1000 ) }k triangles)` : '' }${ smaller ? '' : ' (kept)' }` );
	if ( smaller && ! dry ) await writeFile( file, now );

}

console.log( `All: ${ kb( before ) } -> ${ kb( after ) } (gzipped ${ kb( beforeGz ) } -> ${ kb( afterGz ) })` );
