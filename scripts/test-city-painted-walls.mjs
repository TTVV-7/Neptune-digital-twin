// Bushwick's painted walls (painted-walls-plan.js): which walls are painted, and what goes where on them.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { MURALS, PAINTED, paintedNear, paintedWalls, wallsOf } from '../src/drive-app/city/painted-walls-plan.js';

const origin = [ 40.70762, - 73.921799 ], R = 111194.93, across = R * Math.cos( origin[ 0 ] * Math.PI / 180 );
const [ far, near ] = PAINTED[ 0 ].along.slice( 0, 2 ).map( ( [ lat, lon ] ) => [ ( lon - origin[ 1 ] ) * across, ( lat - origin[ 0 ] ) * R ] );
// Troutman Street's own way, and a house on it: so far along, so far from its middle, so wide, so deep, so high.
const long = Math.hypot( far[ 0 ] - near[ 0 ], far[ 1 ] - near[ 1 ] ), u = [ ( far[ 0 ] - near[ 0 ] ) / long, ( far[ 1 ] - near[ 1 ] ) / long ], out = [ u[ 1 ], - u[ 0 ] ];
const house = ( along, off, wide, deep, high, turned = false ) => {

	const spots = [ [ 0, 0 ], [ wide, 0 ], [ wide, deep ], [ 0, deep ] ].map( ( [ a, b ] ) => [ near[ 0 ] + u[ 0 ] * ( along + a ) + out[ 0 ] * ( off + b ), near[ 1 ] + u[ 1 ] * ( along + a ) + out[ 1 ] * ( off + b ) ] );
	return [ ( turned ? spots.reverse() : spots ).flatMap( p => p.map( v => Math.round( v * 10 ) ) ), 0, high * 10 ];

};

test( 'a wall has its outside on the right as it goes, and one that goes straight on is one wall', () => {

	for ( const ring of [ [ 0, 0, 50, 0, 100, 0, 100, 100, 0, 100 ], [ 0, 100, 100, 100, 100, 0, 50, 0, 0, 0 ] ] ) {

		const walls = wallsOf( ring );
		assert.equal( walls.length, 4 );
		for ( const [ a, b, c, d ] of walls ) { const m = [ ( a + c ) / 2 + ( d - b ) * 0.01, ( b + d ) / 2 - ( c - a ) * 0.01 ]; assert.ok( m[ 0 ] < 0 || m[ 0 ] > 10 || m[ 1 ] < 0 || m[ 1 ] > 10 ); }

	}

} );

test( 'a low warehouse is painted on its street and down its open side, never against its neighbour', () => {

	const buildings = [];
	for ( let k = 0; k < 5; k ++ ) buildings.push( house( 12 + k * 24, 9.5, 16, 20, 6, k % 2 ) );
	buildings.push( house( 28, 9.5, 8, 20, 6 ) );	// one between the first two, wall to wall
	const walls = paintedWalls( { origin, buildings }, 400 );
	assert.ok( walls.length >= 6, String( walls.length ) );
	for ( const { a, b, out: way, high, long: length, pictures, doors } of walls ) {

		assert.ok( Math.abs( Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ) - length ) < 0.01 && high <= 6 );
		// (Left to right for who looks at it: the outside is on the right of the way from a to b.)
		assert.ok( Math.abs( ( b[ 1 ] - a[ 1 ] ) / length - way[ 0 ] ) < 0.01 && Math.abs( ( a[ 0 ] - b[ 0 ] ) / length - way[ 1 ] ) < 0.01 );
		// (None in the gap that isn't there: between 27 and 37 m along, only the fronts.)
		const m = [ ( a[ 0 ] + b[ 0 ] ) / 2 - near[ 0 ], ( a[ 1 ] + b[ 1 ] ) / 2 - near[ 1 ] ], along = m[ 0 ] * u[ 0 ] + m[ 1 ] * u[ 1 ], side = Math.abs( way[ 0 ] * u[ 0 ] + way[ 1 ] * u[ 1 ] ) > 0.9;
		assert.ok( ! ( side && along > 27 && along < 37 ), `a wall inside at ${ along }` );
		let last = 0;
		for ( const { from, size, up, pick } of pictures ) { assert.ok( from >= last && from + size <= length && up > 0 && up + size <= high && pick >= 0 && pick < MURALS ); last = from + size; }
		for ( const d of doors ) assert.ok( d > 0.6 && d < length - 0.6 );

	}

} );

test( 'a tall building keeps its front, and nothing is painted anywhere else', () => {

	const tall = paintedWalls( { origin, buildings: [ house( 12, 9.5, 16, 20, 15 ) ] }, 400 );
	for ( const { out: way } of tall ) assert.ok( Math.abs( way[ 0 ] * u[ 0 ] + way[ 1 ] * u[ 1 ] ) > 0.9 );
	assert.equal( paintedWalls( { origin, buildings: [ house( 12, 60, 16, 20, 6 ) ] }, 400 ).length, 0 );
	assert.deepEqual( paintedNear( [ 40.7583, - 73.9855 ], 1100 ), [] );
	assert.ok( paintedNear( origin, 1100 ).length >= 5 );

} );

test( 'the pictures are there, for a computer and for a phone', () => {

	for ( const [ name, most ] of [ [ 'ny-murals', 620e3 ], [ 'ny-murals-small', 260e3 ] ] ) assert.ok( readFileSync( new URL( `../drive/public/cities/kit/${ name }.webp`, import.meta.url ) ).length < most, name );

} );
