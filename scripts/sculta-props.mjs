// The Moon base's small things (lamps, crates, a rover, a robot cart...), modelled in Sculta
// (github.com/wrong-nebula/sculta, npx sculta-3d; scripts/sculta/moon/<kind>.sculta, z up, front
// +y) and put in one file, a top node a kind, its parts joined by material:
//
//   node scripts/sculta-props.mjs OUT.glb
//   node scripts/pack-ride-art.mjs OUT.glb      (named base-props.glb: src/drive-app/base-life.js)

import { execFileSync } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';
import { Document, NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { joinPrimitives, mergeDocuments, transformMesh, unpartition } from '@gltf-transform/functions';

const from = join( import.meta.dirname, 'sculta', 'moon' );
const work = mkdtempSync( join( tmpdir(), 'sculta-' ) );
const io = new NodeIO().registerExtensions( ALL_EXTENSIONS );
const all = new Document();
const scene = all.createScene( 'props' );
const kinds = readdirSync( from ).filter( file => file.endsWith( '.sculta' ) ).map( file => basename( file, '.sculta' ) );
for ( const kind of kinds ) {

	const file = join( work, `${ kind }.glb` );
	execFileSync( 'npx', [ '-y', 'sculta-3d', 'eval', '--strict', '--scene', '--out', file ], { input: readFileSync( join( from, `${ kind }.sculta` ) ), stdio: [ 'pipe', 'ignore', 'inherit' ] } );
	const doc = await io.read( file );
	mergeDocuments( all, doc );
	const own = all.getRoot().listScenes().at( - 1 );
	// Each material once, by its name, the same in every kind.
	const byMaterial = new Map();
	own.traverse( node => {

		const mesh = node.getMesh();
		if ( ! mesh ) return;
		const copy = mesh.clone();
		copy.listPrimitives().forEach( prim => copy.removePrimitive( prim ).addPrimitive( prim.clone() ) );
		transformMesh( copy, node.getWorldMatrix() );
		for ( const prim of copy.listPrimitives() ) {

			for ( const name of prim.listSemantics() ) if ( ! [ 'POSITION', 'NORMAL' ].includes( name ) ) prim.setAttribute( name, null );
			const name = prim.getMaterial()?.getName().replace( /\d+$/, '' ) ?? 'shell';
			const same = all.getRoot().listMaterials().find( one => one.getName() === name ) ?? prim.getMaterial().setName( name );
			prim.setMaterial( same );
			byMaterial.set( name, [ ...byMaterial.get( name ) ?? [], prim ] );

		}

	} );
	const mesh = all.createMesh( kind );
	for ( const prims of byMaterial.values() ) mesh.addPrimitive( prims.length > 1 ? joinPrimitives( prims ) : prims[ 0 ] );
	own.listChildren().forEach( child => own.removeChild( child ) );
	own.dispose();
	scene.addChild( all.createNode( kind ).setMesh( mesh ) );
	console.log( kind, mesh.listPrimitives().reduce( ( n, prim ) => n + ( prim.getIndices()?.getCount() ?? 0 ) / 3, 0 ), 'triangles,', mesh.listPrimitives().length, 'materials' );

}

all.getRoot().setDefaultScene( scene );
await all.transform( unpartition() );
await io.write( process.argv[ 2 ], all );
