// City Drive's boats: modelled in Sculta (scripts/sculta/boats/*.sculta, a text file each: bow +x,
// z up, the waterline at z 0, metres) and packed into drive/public/cities/kit/boats.glb, a node a
// boat named as its file, the bow along +z, port +x, up +y, the waterline at y 0. Its materials'
// names say what paints them: 'hull', 'band' and 'top' take a boat's paint (harbour.js's PAINTS),
// the rest keep their own colour (src/drive-app/city/boats.js).
//
//   node scripts/make-city-boats.mjs        (needs network the first time: npx fetches sculta-3d)

import { execFileSync } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Document, NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { meshopt, weld } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';

const here = dirname( fileURLToPath( import.meta.url ) );
const SOURCES = process.env.BOAT_SOURCES ?? join( here, 'sculta/boats' );
const OUT = process.env.BOAT_OUT ?? join( here, '../drive/public/cities/kit/boats.glb' );

await MeshoptDecoder.ready;
await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions( ALL_EXTENSIONS ).registerDependencies( { 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder } );
const out = new Document();
const buffer = out.createBuffer();
const scene = out.createScene( 'boats' );
const tmp = mkdtempSync( join( tmpdir(), 'boats-' ) );
for ( const file of readdirSync( SOURCES ).filter( f => f.endsWith( '.sculta' ) ).sort() ) {

	const name = file.replace( /\.sculta$/, '' );
	const glb = join( tmp, name + '.glb' );
	execFileSync( 'npx', [ '-y', 'sculta-3d', 'eval', '--strict', '--scene', '--out', glb ], { input: readFileSync( join( SOURCES, file ) ), stdio: [ 'pipe', 'ignore', 'inherit' ] } );
	const doc = await io.read( glb );
	const node = out.createNode( name );
	const mesh = out.createMesh( name );
	let triangles = 0;
	// One primitive a material: every part painted alike joined, its points listed plainly.
	const joined = new Map();
	for ( const part of doc.getRoot().listNodes() ) for ( const prim of part.getMesh()?.listPrimitives() ?? [] ) {

		const source = prim.getMaterial();
		const slot = source.getName();
		if ( ! joined.has( slot ) ) joined.set( slot, { colour: source.getBaseColorFactor(), position: [], normal: [] } );
		const into = joined.get( slot );
		const position = prim.getAttribute( 'POSITION' ), normal = prim.getAttribute( 'NORMAL' );
		const count = prim.getIndices()?.getCount() ?? position.getCount();
		for ( let i = 0; i < count; i ++ ) {

			const k = prim.getIndices() ? prim.getIndices().getScalar( i ) : i;
			const p = position.getElement( k, [] ), n = normal.getElement( k, [] );
			// Sculta's export is bow +x, up +y: turned so the bow is along +z and port +x.
			into.position.push( - p[ 2 ], p[ 1 ], p[ 0 ] );
			into.normal.push( - n[ 2 ], n[ 1 ], n[ 0 ] );

		}

		triangles += count / 3;

	}

	for ( const [ slot, { colour, position, normal } ] of joined ) {

		// (A material of its own a boat, so none is shared and merged away.)
		const material = out.createMaterial( slot ).setBaseColorFactor( colour ).setRoughnessFactor( 1 ).setMetallicFactor( 0 ).setExtras( { boat: name } );
		mesh.addPrimitive( out.createPrimitive().setMaterial( material )
			.setAttribute( 'POSITION', out.createAccessor().setType( 'VEC3' ).setArray( new Float32Array( position ) ).setBuffer( buffer ) )
			.setAttribute( 'NORMAL', out.createAccessor().setType( 'VEC3' ).setArray( new Float32Array( normal ) ).setBuffer( buffer ) ) );

	}

	node.setMesh( mesh );
	scene.addChild( node );
	console.log( name, triangles, 'triangles' );

}

await out.transform( weld(), meshopt( { encoder: MeshoptEncoder, level: 'medium' } ) );
await io.write( OUT, out );
console.log( '->', OUT );
