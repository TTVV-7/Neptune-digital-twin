// City Drive's lighter models for phones, made from the ones computers get (src/drive-app/city/packed.js
// swaps them in): only what a phone draws, so there's less to download, to hold and to draw.
//   traffic-small.glb   the thinned cars alone: a phone never draws the close-up ones (traffic.js, models.js)
//   foliage-small.glb   the middle-sized trees alone, the same way (foliage.js)
//   street-small.glb    what's on a built place's streets and railways, none over MOST triangles
//   pickup-small.glb    the pickup everyone starts in, at PICKUP triangles or so
// Run it again after any of those four is remade:
//   node scripts/make-phone-kit.mjs
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { meshopt, prune, simplify, simplifyPrimitive, weld, weldPrimitive } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';

const MOST = 4000;
// (No machines, containers or crews: only the listed cities have ports and building sites, and a phone there
// still gets the whole file.)
const STREET = /^(locomotive|gondola|centerbeam|shelter|bikerack|bikeshare|scooters|meter|planter|cart|dumpster|picnic|transformer|walker\d)$/;
const PICKUP = 90000;

const root = join( import.meta.dirname, '..' ), kit = join( root, 'drive/public/cities/kit' );
await Promise.all( [ MeshoptEncoder.ready, MeshoptDecoder.ready, MeshoptSimplifier.ready ] );
const io = new NodeIO().registerExtensions( ALL_EXTENSIONS ).registerDependencies( { 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder } );
const count = prim => ( prim.getIndices() ?? prim.getAttribute( 'POSITION' ) ).getCount() / 3;
const triangles = doc => doc.getRoot().listMeshes().flatMap( mesh => mesh.listPrimitives() ).reduce( ( sum, prim ) => sum + count( prim ), 0 );

async function lighter( from, to, change ) {

	const old = await readFile( from ), doc = await io.readBinary( new Uint8Array( old ) ), before = triangles( doc );
	await change( doc );
	const bytes = Buffer.from( await io.writeBinary( doc ) );
	await writeFile( join( kit, to ), bytes );
	console.log( `${ to }: ${ Math.round( before / 1000 ) }k -> ${ Math.round( triangles( doc ) / 1000 ) }k triangles, gzipped ${ Math.round( gzipSync( old ).length / 1024 ) } -> ${ Math.round( gzipSync( bytes ).length / 1024 ) } KB` );

}

// Only the nodes `keep` names, everything else as it was, to the bit.
const only = keep => async doc => {

	for ( const node of doc.getRoot().listNodes() ) if ( node.getMesh() && ! keep.test( node.getName() ) ) node.setMesh( null );
	await doc.transform( prune( { keepAttributes: true, keepLeaves: true, keepExtras: true } ) );

};

await lighter( join( kit, 'traffic.glb' ), 'traffic-small.glb', only( /-thin$/ ) );
await lighter( join( kit, 'foliage.glb' ), 'foliage-small.glb', only( /_mid$/ ) );
await lighter( join( kit, 'street.glb' ), 'street-small.glb', async doc => {

	const scene = doc.getRoot().listScenes()[ 0 ];
	for ( const node of scene.listChildren() ) if ( ! STREET.test( node.getName() ) ) node.dispose();
	await doc.transform( prune() );
	for ( const mesh of doc.getRoot().listMeshes() ) {

		const total = mesh.listPrimitives().reduce( ( sum, prim ) => sum + count( prim ), 0 );
		if ( total > MOST ) for ( const prim of mesh.listPrimitives() ) { weldPrimitive( prim, { overwrite: true } ); simplifyPrimitive( prim, { simplifier: MeshoptSimplifier, ratio: MOST / total, error: 0.1, lockBorder: false } ); }

	}

	await doc.transform( prune(), meshopt( { encoder: MeshoptEncoder, level: 'high' } ) );

} );
await lighter( join( root, 'public/library/pickup-truck.glb' ), 'pickup-small.glb', async doc => {

	await doc.transform( weld(), simplify( { simplifier: MeshoptSimplifier, ratio: PICKUP / triangles( doc ), error: 0.002, lockBorder: true } ), meshopt( { encoder: MeshoptEncoder, level: 'high' } ) );

} );
