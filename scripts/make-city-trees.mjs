// City Drive's close-up trees and shrubs: the construction library's (public/library/, the same
// models World Drive Build places) thinned for the city and packed into one file,
// drive/public/cities/kit/trees.glb, with their own leaf pictures (cut out, not see-through). props.js
// shows them only near the camera, in place of the plain trees (kit/props.glb) further off, a
// different kind of tree for each of the city's (a maple street tree is a maple, a linden or an
// autumn street tree; a fir a spruce or a pine) and park trees by the park: oaks, birches, willows
// and cottonwoods in the open parks, firs and red cedars in the forest.
// Each comes out at its real size, standing on y 0, as a node named by its short name.
//
//   node scripts/make-city-trees.mjs
//   TRY=tree-oak-15m node scripts/make-city-trees.mjs    (how one thins, nothing written)
//
// Their credits go into street.json beside it (marked tree), which the page credits from.

import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { Document, NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, flatten, join as joinMeshes, mergeDocuments, meshopt, prune, simplify, textureCompress, unpartition, weld } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
import sharp from 'sharp';

// [ name, the library's id, triangles to thin it to, its pictures' size ]
const MODELS = [
	// Street trees.
	[ 'maple', 'tree-maple-12m', 3500, 256 ],
	[ 'linden', 'tree-linden-12m', 3500, 256 ],
	[ 'autumn', 'tree-street-autumn-14m', 3500, 256 ],
	[ 'young', 'tree-street-young-6m', 1800, 256 ],
	[ 'cherry', 'tree-flowering-cherry-5m', 3000, 256 ],
	// Conifers.
	[ 'spruce', 'tree-spruce-18m', 2400, 256 ],
	[ 'pine', 'tree-pine-20m', 2400, 256 ],
	[ 'redcedar', 'tree-cedar-western-red', 2800, 256 ],
	// Park trees.
	[ 'oak', 'tree-oak-15m', 4000, 256 ],
	[ 'birch', 'tree-birch-clump', 3500, 256 ],
	[ 'willow', 'tree-willow-weeping', 4000, 256 ],
	[ 'cottonwood', 'tree-cottonwood-18m', 4000, 256 ],
	// Shrubs and grasses.
	[ 'shrub', 'shrub-round', 250, 256 ],
	[ 'grass', 'ornamental-grass-clump', 200, 128 ],
];
if ( process.env.TRY ) MODELS.splice( 0, MODELS.length, ...process.env.TRY.split( ',' ).map( id => [ id, id, Number( process.env.BUDGET ?? 3500 ), 256 ] ) );
const TURN = { '+z': 0, '-z': Math.PI, '+x': - Math.PI / 2, '-x': Math.PI / 2 };

const root = join( import.meta.dirname, '..' );
const library = JSON.parse( await readFile( join( root, 'public/library/library.json' ), 'utf8' ) );
await Promise.all( [ MeshoptEncoder.ready, MeshoptDecoder.ready, MeshoptSimplifier.ready ] );
const io = new NodeIO().registerExtensions( ALL_EXTENSIONS ).registerDependencies( { 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder } );
const triangles = doc => doc.getRoot().listMeshes().flatMap( mesh => mesh.listPrimitives() )
	.reduce( ( sum, prim ) => sum + ( prim.getIndices() ?? prim.getAttribute( 'POSITION' ) ).getCount() / 3, 0 );

// Leaves drawn as cards (a picture with holes) don't thin: each card is its own little piece. What's
// over budget then loses whole cards, one in so many, and those it keeps grow about their middles to
// cover for them, so the crown keeps its shape and fullness.
function dropCards( doc, budget ) {

	const over = triangles( doc ) / budget;
	if ( over <= 1.05 ) return;
	const grow = Math.min( 2.4, Math.sqrt( over ) );
	for ( const mesh of doc.getRoot().listMeshes() ) for ( const prim of mesh.listPrimitives() ) {

		const material = prim.getMaterial();
		if ( material?.getAlphaMode() !== 'MASK' ) continue;
		const index = prim.getIndices(), position = prim.getAttribute( 'POSITION' );
		if ( ! index ) continue;
		const from = index.getArray(), points = position.getArray().slice();
		const kept = [];
		let card = - 1, keep = true, members = new Set();
		// (A card's points pushed out from their middle.)
		const enlarge = () => {

			if ( ! keep || ! members.size ) return;
			const mid = [ 0, 0, 0 ];
			for ( const i of members ) for ( let k = 0; k < 3; k ++ ) mid[ k ] += points[ i * 3 + k ] / members.size;
			for ( const i of members ) for ( let k = 0; k < 3; k ++ ) points[ i * 3 + k ] = mid[ k ] + ( points[ i * 3 + k ] - mid[ k ] ) * grow;

		};

		// (Cards by their shared points: a triangle joins the card of the one before it when they share one.)
		for ( let t = 0; t < from.length; t += 3 ) {

			const shares = members.has( from[ t ] ) || members.has( from[ t + 1 ] ) || members.has( from[ t + 2 ] );
			if ( ! shares ) {

				enlarge();
				members = new Set();
				card ++;
				keep = ( card * 0.618034 ) % 1 < 1 / over;

			}

			members.add( from[ t ] ).add( from[ t + 1 ] ).add( from[ t + 2 ] );
			if ( keep ) kept.push( from[ t ], from[ t + 1 ], from[ t + 2 ] );

		}

		enlarge();
		index.setArray( new Uint32Array( kept ) );
		position.setArray( points );

	}

}

async function thin( item, budget, size ) {

	const doc = await io.read( join( root, 'public/library', item.file ) );
	const before = triangles( doc );
	await doc.transform( dedup(), flatten() );
	for ( const material of doc.getRoot().listMaterials() ) {

		for ( const extension of material.listExtensions() ) material.setExtension( extension.extensionName, null );
		material.setNormalTexture( null ).setOcclusionTexture( null ).setMetallicRoughnessTexture( null ).setEmissiveTexture( null ).setEmissiveFactor( [ 0, 0, 0 ] );
		material.setMetallicFactor( 0 ).setRoughnessFactor( 0.9 ).setDoubleSided( true );
		// Leaves: cut out where the picture's clear, never blended (blending sorts badly in a crowd).
		if ( material.getAlphaMode() === 'BLEND' || ( material.getAlphaMode() === 'MASK' ) ) material.setAlphaMode( 'MASK' ).setAlphaCutoff( 0.45 );

	}

	await doc.transform( prune(), dedup(), textureCompress( { encoder: sharp, targetFormat: 'webp', resize: [ size, size ], quality: 80 } ) );
	await doc.transform( joinMeshes(), weld(), simplify( { simplifier: MeshoptSimplifier, ratio: Math.min( 1, budget / before ), error: 0.01, lockBorder: false } ), prune() );
	dropCards( doc, budget );
	if ( triangles( doc ) > budget * 1.3 ) await doc.transform( simplify( { simplifier: MeshoptSimplifier, ratio: budget / triangles( doc ), error: 0.05, lockBorder: false } ), prune() );
	return { doc, before };

}

function place( doc, item, name, into, scene ) {

	const from = doc.getRoot().listScenes()[ 0 ];
	const holder = doc.createNode( name ).setScale( [ item.scale ?? 1, item.scale ?? 1, item.scale ?? 1 ] ).setRotation( [ 0, Math.sin( TURN[ item.front ?? '+z' ] / 2 ), 0, Math.cos( TURN[ item.front ?? '+z' ] / 2 ) ] );
	for ( const child of from.listChildren() ) {

		from.removeChild( child );
		holder.addChild( child );

	}

	from.addChild( holder );
	const map = mergeDocuments( into, doc );
	scene.addChild( map.get( holder ) );
	for ( const extra of into.getRoot().listScenes() ) if ( extra !== scene ) extra.dispose();

}

const out = new Document();
out.createBuffer();
const scene = out.createScene( 'trees' );
const credits = [];
for ( const [ name, id, budget, size ] of MODELS ) {

	const item = library.find( entry => entry.id === id );
	if ( ! item ) throw new Error( `${ id } isn't in the library` );
	const { doc, before } = await thin( item, budget, size );
	const materials = doc.getRoot().listMaterials().map( m => `${ m.getName() }:${ m.getAlphaMode() }` ).join( ' ' );
	console.log( `${ name }: ${ before } -> ${ triangles( doc ) } triangles; ${ materials }` );
	if ( process.env.TRY ) {

		await doc.transform( unpartition(), prune() );
		await writeFile( join( process.env.TRY_DIR ?? '.', `try-${ name }.glb` ), await io.writeBinary( doc ) );

	}

	place( doc, item, name, out, scene );
	credits.push( { name, id, title: item.name, own: ! item.source, author: item.source?.author, url: item.source?.url, license: item.source?.license } );

}

if ( process.env.TRY ) process.exit( 0 );
await out.transform( unpartition(), dedup(), prune(), meshopt( { encoder: MeshoptEncoder, level: 'medium' } ) );
const bytes = await io.writeBinary( out );
await writeFile( join( root, 'drive/public/cities/kit/trees.glb' ), bytes );
// (Their credits go in with the street models', street.json, which the page credits from.)
const streetJson = join( root, 'drive/public/cities/kit/street.json' );
const street = JSON.parse( await readFile( streetJson, 'utf8' ) ).filter( c => ! credits.some( t => t.id === c.id ) && ! c.tree );
await writeFile( streetJson, JSON.stringify( [ ...street, ...credits.map( c => ( { ...c, tree: true } ) ) ] ) );
console.log( `trees.glb: ${ Math.round( bytes.length / 1024 ) } KB, ${ triangles( out ) } triangles, ${ out.getRoot().listMaterials().length } materials, ${ out.getRoot().listTextures().length } pictures` );
