// Opens City Drive's own packed models for the loading games' pictures (scripts/blender/loading-games.py draws
// them): Blender's Python module reads neither meshopt nor the fleet's own points, so each comes out plain.
//
//   node scripts/unpack-loading-art.mjs OUT
//
// OUT gets fleet.json and trees.json ({ name: { p: points (m), n, uv, i: corners, part } }) and a plain GLB of each
// of the rest.

import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTMeshoptCompression, KHRMeshQuantization } from '@gltf-transform/extensions';
import { dequantize, prune } from '@gltf-transform/functions';
import { MeshoptDecoder } from 'meshoptimizer';

const out = process.argv[ 2 ], root = join( import.meta.dirname, '..', 'drive', 'public' );
await mkdir( out, { recursive: true } );
await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions( ALL_EXTENSIONS ).registerDependencies( { 'meshopt.decoder': MeshoptDecoder } );
const open = path => io.read( join( root, path ) );

const fleet = {}, kit = await open( 'cities/kit/traffic.glb' );
for ( const node of kit.getRoot().listNodes() ) {

	if ( ! node.getMesh() || node.getName().endsWith( '-thin' ) ) continue;
	const prim = node.getMesh().listPrimitives()[ 0 ];
	const at = ( name, size ) => { const a = prim.getAttribute( name ), list = []; for ( let i = 0; i < a.getCount(); i ++ ) list.push( ...a.getElement( i, [] ).slice( 0, size ) ); return list; };
	fleet[ node.getName() ] = { p: at( 'POSITION', 3 ).map( v => v / 1000 ), uv: at( 'TEXCOORD_0', 2 ), part: at( '_PART', 1 ), n: at( 'NORMAL', 3 ), i: [ ...prim.getIndices().getArray() ] };

}

await writeFile( join( out, 'fleet.json' ), JSON.stringify( fleet ) );

// The street trees, leaf by leaf, the same way (foliage.js: down the picture is kept as an eighth of itself).
const trees = {}, grove = await open( 'cities/kit/foliage.glb' );
await grove.transform( dequantize() );
for ( const node of grove.getRoot().listNodes() ) {

	if ( ! [ 'maple', 'cherry', 'linden' ].includes( node.getName() ) ) continue;
	const prim = node.getMesh().listPrimitives()[ 0 ], m = node.getWorldMatrix();
	const at = ( name, size ) => { const a = prim.getAttribute( name ), list = []; for ( let i = 0; i < a.getCount(); i ++ ) list.push( ...a.getElement( i, [] ).slice( 0, size ) ); return list; };
	const p = at( 'POSITION', 3 ).map( ( v, i ) => v * m[ ( i % 3 ) * 5 ] + m[ 12 + i % 3 ] );
	trees[ node.getName() ] = { p, uv: at( 'TEXCOORD_0', 2 ).map( ( v, i ) => i % 2 ? v * 8 : v ), n: at( 'NORMAL', 3 ), i: [ ...prim.getIndices().getArray() ] };

}

await writeFile( join( out, 'trees.json' ), JSON.stringify( trees ) );

// The named models of the street kit, each to a file of its own.
async function plain( path, names, to ) {

	const doc = await open( path );
	if ( names ) for ( const scene of doc.getRoot().listScenes() ) for ( const node of scene.listChildren() ) if ( ! names.includes( node.getName() ) ) node.dispose();
	await doc.transform( dequantize(), prune() );
	for ( const ext of doc.getRoot().listExtensionsUsed() ) if ( [ EXTMeshoptCompression.EXTENSION_NAME, KHRMeshQuantization.EXTENSION_NAME ].includes( ext.extensionName ) ) ext.dispose();
	await io.write( join( out, to ), doc );

}

for ( const name of [ 'cone', 'drum', 'barrier', 'barricade', 'dumpster', 'bricks' ] ) await plain( 'cities/kit/street-near.glb', [ name ], `${ name }.glb` );
