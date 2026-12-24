// npm run test:city-mooring-lines: what holds City Drive's boats and ships where they lie (mooring-lines.js).

import test from 'node:test';
import assert from 'node:assert/strict';
import { BoxGeometry, Group, Matrix4 } from 'three';
import { createMooringLines, sideAt } from '../src/drive-app/city/mooring-lines.js';

// A boat of a plain box, its bow to the north at ( east, north ).
const boatAt = ( e, n, long, beam, high ) => ( {
	look: { length: long, beam, full: { geometry: new BoxGeometry( beam, high, long, 4, 1, 20 ).translate( 0, high / 2, 0 ), lights: { stern: [ 0, high + 1, - long / 2 ] } } },
	matrix: new Matrix4().makeTranslation( - e, 0, n ),
} );
const ends = mesh => { const { from, to } = mesh.geometry.attributes; return Array.from( { length: from.count }, ( _, i ) => [ [ from.getX( i ), from.getY( i ), from.getZ( i ) ], [ to.getX( i ), to.getY( i ), to.getZ( i ) ] ] ); };
const made = fill => { const group = new Group(), cells = [], lines = createMooringLines( group, cells ); fill( lines ); lines.build(); return { group, cells, lines, ropes: group.children.filter( m => m.name === 'mooring-lines' ) }; };

test( 'a boat\'s side is found at a place along it', () => {

	const [ wide, high, z ] = sideAt( new BoxGeometry( 3, 2, 10, 1, 1, 20 ).translate( 0, 1, 0 ).attributes.position.array, 0.8 );
	assert.deepEqual( [ wide, high, z ], [ 1.5, 2, 4 ] );

} );

test( 'a berthed boat is held by both corners of the end that\'s by the float, the ropes not crossed', () => {

	// (The float's along the east, 0.5 m south of the stern.)
	const { ropes, lines } = made( lines => lines.berth( boatAt( 50, 50, 10, 3, 1 ), [ [ 47.7, 44.4 ], [ 52.3, 44.4 ] ], [ 52.3, 44.2 ], 3 ) );
	assert.equal( lines.count.ropes, 2 );
	for ( const [ from, to ] of ends( ropes[ 0 ] ).slice( 0, 2 ) ) {

		assert.ok( from[ 2 ] < 46.2 && to[ 2 ] < 45, `the stern's end: ${ from } to ${ to }` );
		assert.equal( Math.sign( from[ 0 ] + 50 ), Math.sign( to[ 0 ] + 50 ), 'each to its own side' );
		assert.ok( Math.hypot( from[ 0 ] - to[ 0 ], from[ 2 ] - to[ 2 ] ) < 3 );

	}

} );

test( 'its fenders hang down its sides and ride the tide; one that needs none has none', () => {

	const { lines, cells } = made( lines => { for ( let i = 0; i < 6; i ++ ) lines.berth( boatAt( 10 + i * 5, 50, 10, 3, 1 ), [ [ 8 + i * 5, 44.4 ], [ 12 + i * 5, 44.4 ] ], null, i ); } );
	assert.ok( lines.count.fenders > 8 );
	lines.update( 0.3 );
	assert.ok( cells.some( ( { mesh } ) => mesh.isInstancedMesh && mesh.matrixWorld.elements[ 13 ] === 0.3 ) );
	assert.equal( made( lines => lines.berth( boatAt( 10, 50, 10, 3, 1 ), [ [ 8, 44.4 ], [ 12, 44.4 ] ], null, 1, false ) ).lines.count.fenders, 0 );

} );

test( 'a ship is tied up to the quay on its own side, with a gangway down to it; none where there\'s no quay', () => {

	// (The quay's edge 3 m east of its side.)
	const quay = ( along, inland ) => [ 19 + inland, 2.5, along ];
	const { ropes, lines, group } = made( lines => lines.alongside( boatAt( 0, 0, 200, 32, 12 ), quay ) );
	assert.equal( lines.count.hawsers, 12 );
	for ( const mesh of ropes ) for ( const [ from, to ] of ends( mesh ) ) assert.ok( from[ 0 ] < - 15 && to[ 0 ] < - 19 && from[ 1 ] > to[ 1 ], `${ from } to ${ to }` );
	const [ { foot, top } ] = lines.gangways;
	assert.ok( foot[ 0 ] > 19 && top[ 0 ] < 17 && top[ 1 ] > foot[ 1 ] + 5 );
	assert.ok( group.getObjectByName( 'gangways' ) );
	assert.equal( made( lines => lines.alongside( boatAt( 0, 0, 200, 32, 12 ), () => null ) ).group.children.length, 0 );

} );

test( 'a ship at anchor has its chain down into the water ahead of it', () => {

	const { ropes } = made( lines => lines.anchored( boatAt( 0, 0, 200, 32, 12 ) ) );
	const [ [ from, to ] ] = ends( ropes[ 0 ] );
	assert.ok( to[ 1 ] < - 1 && from[ 1 ] > 5 && to[ 2 ] > from[ 2 ] );

} );
