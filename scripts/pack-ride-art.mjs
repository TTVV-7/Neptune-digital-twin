// Packs a ride's Blender art (scripts/blender/<id>.py) for World Drive: welded, its unused UVs
// dropped (its shade is in its vertex colours), meshopt-compressed as the cars are, and written to
// drive/public/rides/<id>.glb (rides/art.js loads it).
//
//   node scripts/pack-ride-art.mjs out/go-kart.glb [more.glb ...]
//
// With --textures (art that keeps an image, such as the Mars colony's Sketchfab parts): its images
// made WebP, at most 1024 px. With --light (the boats, whose many flat faces make many vertices): its
// normals to 10 bits and its shade to 16 greys. With --to DIR: written there instead.

import { mkdir } from 'node:fs/promises';
import { basename, join } from 'node:path';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, meshopt, prune, textureCompress, weld } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';

const textures = process.argv.includes( '--textures' );
const light = process.argv.includes( '--light' );
const toAt = process.argv.indexOf( '--to' );
const files = process.argv.slice( 2 ).filter( ( arg, i ) => ! arg.startsWith( '--' ) && i + 2 !== toAt + 1 );
if ( ! files.length ) throw new Error( 'Usage: node scripts/pack-ride-art.mjs ride.glb [...]' );
await Promise.all( [ MeshoptEncoder.ready, MeshoptDecoder.ready ] );
const io = new NodeIO()
	.registerExtensions( ALL_EXTENSIONS )
	.registerDependencies( { 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder } );
const out = toAt > 0 ? process.argv[ toAt + 1 ] : join( import.meta.dirname, '..', 'drive', 'public', 'rides' );
await mkdir( out, { recursive: true } );
for ( const file of files ) {

	const doc = await io.read( file );
	for ( const mesh of doc.getRoot().listMeshes() ) for ( const prim of mesh.listPrimitives() ) {

		if ( ! prim.getMaterial()?.getBaseColorTexture() ) prim.setAttribute( 'TEXCOORD_0', null );
		const shade = light && prim.getAttribute( 'COLOR_0' );
		if ( ! shade ) continue;
		const greys = new Uint8Array( shade.getCount() * 3 );
		for ( let i = 0, el = []; i < shade.getCount(); i ++ ) greys.fill( Math.round( shade.getElement( i, el )[ 0 ] * 15 ) * 17, i * 3, i * 3 + 3 );
		prim.setAttribute( 'COLOR_0', doc.createAccessor().setType( 'VEC3' ).setArray( greys ).setNormalized( true ).setBuffer( shade.getBuffer() ) );

	}

	// Each top node stays apart, by its name: they're the ride's parts. Its mesh goes down a level, so
	// what quantizing puts on a mesh's node (a scale and an offset) isn't on the part's own.
	const scene = doc.getRoot().listScenes()[ 0 ];
	for ( const part of scene.listChildren() ) {

		const mesh = part.getMesh();
		if ( ! mesh ) continue;
		part.setMesh( null );
		part.addChild( doc.createNode( `${ part.getName() }-mesh` ).setMesh( mesh ) );

	}

	// (Each top node stays apart, by its name: they're the ride's parts.)
	// (Normals kept to 12 bits: 8 bands smooth moulding into stripes in the light.)
	if ( textures ) await doc.transform( textureCompress( { encoder: ( await import( 'sharp' ) ).default, targetFormat: 'webp', resize: [ 1024, 1024 ] } ) );
	await doc.transform( dedup(), weld(), prune(), meshopt( { encoder: MeshoptEncoder, level: light ? 'high' : 'medium', quantizeNormal: light ? 10 : 12, quantizePosition: 14 } ) );
	const to = join( out, basename( file ) );
	await io.write( to, doc );
	let triangles = 0;
	for ( const mesh of doc.getRoot().listMeshes() ) for ( const prim of mesh.listPrimitives() ) triangles += ( prim.getIndices()?.getCount() ?? prim.getAttribute( 'POSITION' ).getCount() ) / 3;
	console.log( `${ to }: ${ doc.getRoot().listNodes().map( n => n.getName() ).filter( Boolean ).join( ', ' ) }; ${ Math.round( triangles ) } triangles` );

}
