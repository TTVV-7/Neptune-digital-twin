import test from 'node:test';
import assert from 'node:assert/strict';
import { stat } from 'node:fs/promises';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
import { ROW, ROWS, posesOf } from '../src/drive-app/city/crowd.js';
import { standing } from '../src/drive-app/city/walkers.js';

// City Drive's people (crowd.js) without drawing: everyone's whole in both files, their feet keep to the ground they're
// put on, and nobody reads a phone that isn't there.

await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions( ALL_EXTENSIONS ).registerDependencies( { 'meshopt.decoder': MeshoptDecoder } );
const kit = new URL( '../drive/public/cities/kit/', import.meta.url ).pathname;
const numbers = ( text, by ) => { const b = Buffer.from( text, 'base64' ); return Float32Array.from( new Int16Array( b.buffer.slice( b.byteOffset, b.byteOffset + b.length ) ), x => x / by ); };
const files = {};
for ( const [ name, people, most ] of [ [ 'people', 24, 2700 ], [ 'people-small', 12, 900 ] ] ) {

	const root = ( await io.read( `${ kit }${ name }.glb` ) ).getRoot();
	files[ name ] = { root, told: root.listScenes()[ 0 ].getExtras(), people, most };

}

const STEPS = 32;
// Where a bone's own start is (m, z up) at a moment: its skin's move, put back to where it was made.
const placed = ( poses, bones, person, row, b ) => {

	const at = ( row * ( bones.length + 1 ) + b ) * 12, { back } = person, i = b * 16;
	// (The way back from the world turned round gives where it was made.)
	const [ x, y, z ] = [ 0, 1, 2 ].map( c => - ( back[ i + c ] * back[ i + 3 ] + back[ i + 4 + c ] * back[ i + 7 ] + back[ i + 8 + c ] * back[ i + 11 ] ) );
	return [ 0, 4, 8 ].map( r => poses[ at + r ] * x + poses[ at + r + 1 ] * y + poses[ at + r + 2 ] * z + poses[ at + r + 3 ] );

};

for ( const [ name, { root, told, people, most } ] of Object.entries( files ) ) {

	test( `${ name }: everyone close up and far off, and light enough to fetch`, async () => {

		assert.ok( ( await stat( `${ kit }${ name }.glb` ) ).size < most * 1024 );
		assert.equal( told.people.length, people );
		const meshes = Object.fromEntries( root.listNodes().filter( n => n.getMesh() ).map( n => [ n.getName(), n.getMesh().listPrimitives()[ 0 ] ] ) );
		for ( let kind = 0; kind < people; kind ++ ) {

			const near = meshes[ `${ kind }-near` ], far = meshes[ `${ kind }-far` ];
			assert.ok( near && far, `${ kind } has both` );
			assert.ok( far.getIndices().getCount() / 3 <= 650 && near.getIndices().getCount() > far.getIndices().getCount() * 1.5 );
			const joints = near.getAttribute( 'JOINTS_0' ), weights = near.getAttribute( 'WEIGHTS_0' ), w = [], j = [];
			for ( let i = 0; i < joints.getCount(); i ++ ) {

				assert.ok( Math.abs( weights.getElement( i, w ).reduce( ( a, b ) => a + b ) - 1 ) < 0.01 );
				assert.ok( joints.getElement( i, j ).every( b => b <= told.bones.length ) );

			}

		}

	} );

	test( `${ name }: a planted foot stays where it's put, and the phone comes and goes`, () => {

		const turns = numbers( told.turns, 32767 ), hips = numbers( told.hips, 16384 ), { bones } = told, count = bones.length + 1, toes = [ bones.indexOf( 'L Toe0' ), bones.indexOf( 'R Toe0' ) ];
		told.people.forEach( ( person, kind ) => {

			const walk = Math.floor( kind / 2 ) % 4, poses = posesOf( person, { ...told, turns, hips, walk }, new Float32Array( ROWS * count * 12 ) ), goes = told.moves[ person.sex ][ `walk${ walk }` ].goes * person.leg;
			assert.ok( poses.every( Number.isFinite ) );
			assert.ok( goes > 0.9 && goes < 1.7, `${ kind } goes ${ goes } m a round` );
			let slid = 0, all = 0;
			for ( let k = 0; k < STEPS; k ++ ) {

				// The lower foot, from this moment to the next, while the person's gone on (towards -y).
				const now = toes.map( b => placed( poses, bones, person, ROW.walk + k, b ) ), next = toes.map( b => placed( poses, bones, person, ROW.walk + ( k + 1 ) % STEPS, b ) ), low = now[ 0 ][ 2 ] + next[ 0 ][ 2 ] < now[ 1 ][ 2 ] + next[ 1 ][ 2 ] ? 0 : 1;
				slid += Math.abs( next[ low ][ 1 ] - now[ low ][ 1 ] - goes / STEPS );
				all += goes / STEPS;

			}

			assert.ok( slid / all < 0.2, `${ kind }'s feet slide ${ ( slid / all * 100 ).toFixed( 0 ) }% of the way` );
			const phone = row => poses.subarray( ( row * count + bones.length ) * 12, ( row * count + bones.length + 1 ) * 12 ).some( x => x );
			assert.ok( phone( ROW.phone ) && phone( ROW.reading + 5 ) && ! phone( ROW.walk ) && ! phone( ROW.idle ) && ! phone( ROW.talk ) );

		} );

	} );

}

test( 'what they do standing: all four for those who stop, only waiting at a kerb, and a reader keeps reading', () => {

	const ids = Array.from( { length: 200 }, ( _, id ) => id );
	assert.deepEqual( new Set( ids.map( id => standing( id, true ) ) ), new Set( [ 'idle', 'look', 'phone', 'talk' ] ) );
	assert.deepEqual( new Set( ids.map( id => standing( id, false ) ) ), new Set( [ 'idle', 'look' ] ) );
	assert.ok( ids.every( id => standing( id, false, true ) === 'phone' ) );

} );
