// npm run bake-node-transforms -- <id> [<id> ...]: bakes each node's turn, shift and scale into its
// mesh in a library model (public/library/<id>.glb), so every part sits in the model's own frame.
//
// Why: the editor boxes an item (recentring it on its middle and base in models.js, its selection
// box, its handles, snapping it to the ground) with Box3.setFromObject, which boxes each part's
// own box turned into place. A part turned inside its node (a leaning plank, a tripod leg) then
// gets a box much bigger than the part: a waste lumber pile 0.75 m high was boxed 2.65 m high and
// stood 1.3 m off the ground. Baked, each part's box is tight. The model looks exactly the same
// and keeps its size; library.json is not changed. A skinned model is refused (its bones place
// it). npm run test:library-scale checks the result.

import { fileURLToPath } from 'node:url';
import { dequantize, meshopt, transformMesh } from '@gltf-transform/functions';
import { MeshoptEncoder } from 'meshoptimizer';
import { libraryIO } from './library-files.mjs';

const LIBRARY = new URL( '../public/library/', import.meta.url );
const ids = process.argv.slice( 2 );
if ( ! ids.length ) {

	console.error( 'Usage: npm run bake-node-transforms -- <id> [<id> ...]' );
	process.exit( 1 );

}

const io = await libraryIO();
// The model's size from every vertex, placed by its nodes (getBounds boxes each part's box).
const size = doc => {

	const root = doc.getRoot();
	const min = [ Infinity, Infinity, Infinity ];
	const max = [ - Infinity, - Infinity, - Infinity ];
	const p = [ 0, 0, 0 ];
	for ( const node of root.listNodes() ) {

		const mesh = node.getMesh();
		if ( ! mesh ) continue;
		const m = node.getWorldMatrix();
		for ( const primitive of mesh.listPrimitives() ) {

			const position = primitive.getAttribute( 'POSITION' );
			for ( let i = 0; i < position.getCount(); i ++ ) {

				position.getElement( i, p );
				for ( let k = 0; k < 3; k ++ ) {

					const v = m[ k ] * p[ 0 ] + m[ 4 + k ] * p[ 1 ] + m[ 8 + k ] * p[ 2 ] + m[ 12 + k ];
					if ( v < min[ k ] ) min[ k ] = v;
					if ( v > max[ k ] ) max[ k ] = v;

				}

			}

		}

	}

	return max.map( ( v, i ) => v - min[ i ] );

};

for ( const id of ids ) {

	const path = fileURLToPath( new URL( `${ id }.glb`, LIBRARY ) );
	const doc = await io.read( path );
	const root = doc.getRoot();
	if ( root.listSkins().length ) throw new Error( `${ id } is skinned: its bones place it, so it isn't baked` );
	const before = size( doc );
	await doc.transform( dequantize() );

	// A mesh used by more than one node gets its own copy for each, so baking one doesn't move
	// the others.
	const users = new Map();
	for ( const node of root.listNodes() ) {

		const mesh = node.getMesh();
		if ( ! mesh ) continue;
		if ( users.has( mesh ) ) {

			// (Mesh.clone() keeps the same primitives: copy those too.)
			const copy = doc.createMesh( mesh.getName() );
			for ( const primitive of mesh.listPrimitives() ) copy.addPrimitive( primitive.clone() );
			node.setMesh( copy );

		} else users.set( mesh, node );

	}

	// Likewise vertex data shared between parts (dedup() shares identical accessors): baking turns
	// an accessor in place, so each part needs its own positions, normals and tangents.
	const seen = new Set();
	for ( const mesh of root.listMeshes() ) {

		for ( const primitive of mesh.listPrimitives() ) {

			for ( const semantic of [ 'POSITION', 'NORMAL', 'TANGENT' ] ) {

				const accessor = primitive.getAttribute( semantic );
				if ( ! accessor ) continue;
				if ( seen.has( accessor ) ) primitive.setAttribute( semantic, accessor.clone() );
				else seen.add( accessor );

			}

		}

	}

	// Each part's mesh takes its node's whole placement (world matrix, read before any is
	// cleared), then every node is set back to no turn, shift or scale. (clearNodeTransform
	// multiplies a child's matrix the wrong way round for turned parents, so it isn't used.)
	const world = new Map( root.listNodes().map( node => [ node, node.getWorldMatrix() ] ) );
	let baked = 0;
	for ( const [ node, matrix ] of world ) if ( node.getMesh() ) {

		transformMesh( node.getMesh(), matrix );
		baked ++;

	}

	for ( const node of world.keys() ) node.setMatrix( [ 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1 ] );
	// Geometry compressed again as library-files.mjs compresses it; textures left as they were.
	await doc.transform( meshopt( { encoder: MeshoptEncoder, level: 'medium' } ) );
	const after = size( doc );
	const drift = Math.max( ...after.map( ( v, i ) => Math.abs( v - before[ i ] ) / Math.max( before[ i ], 1e-6 ) ) );
	if ( drift > 0.005 ) throw new Error( `${ id }: size changed baking it (${ before.map( v => v.toFixed( 3 ) ) } -> ${ after.map( v => v.toFixed( 3 ) ) }); not written` );
	await io.write( path, doc );
	console.log( `${ id }: ${ baked } nodes baked, size kept (${ after.map( v => v.toFixed( 2 ) ).join( ' x ' ) } file units)` );

}
