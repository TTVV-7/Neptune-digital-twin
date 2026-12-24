// The fountains and formal pools of a city's squares (basins.js): node --test scripts/test-city-basins.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { basinOf, basinWaters, raiseBasins } from '../src/drive-app/city/basins.js';

const ring = ( n, r, e = 0, k = 1 ) => Array.from( { length: n }, ( _, i ) => [ e + Math.cos( i / n * Math.PI * 2 ) * r, Math.sin( i / n * Math.PI * 2 ) * r * k ] );
const flat = points => points.flatMap( p => p.map( v => Math.round( v * 100 ) ) );
const plain = () => {

	const made = [];
	const tri = ( a, b, c ) => made.push( a, b, c );
	return { made, tri, slab: ( a, b, c, d ) => { tri( a, b, c ); tri( a, c, d ); } };

};

test( 'A round fountain drawn as eight corners on the map is round again, and as big', () => {

	const p = basinOf( ring( 8, 8 ), { kind: 'water', paved: true } );
	assert.ok( p.length > 16 );
	const area = Math.abs( p.reduce( ( sum, a, i ) => { const b = p[ ( i + 1 ) % p.length ]; return sum + a[ 0 ] * b[ 1 ] - b[ 0 ] * a[ 1 ]; }, 0 ) / 2 );
	assert.ok( Math.abs( area - 181 ) < 8, `${ area }` );

} );

test( 'A long pool keeps its corners; a pond in a park, a lake and a swimming pool stay what they were', () => {

	assert.equal( basinOf( [ [ 0, 0 ], [ 60, 0 ], [ 60, 12 ], [ 0, 12 ] ], { kind: 'reflecting_pool' } ).length, 4 );
	const pond = ring( 14, 20 ).map( ( [ x, y ], i ) => [ x * ( i % 2 ? 1.6 : 1 ), y * ( i % 3 ? 1 : 1.5 ) ] );
	assert.equal( basinOf( pond, { kind: 'water' } ), null );
	assert.equal( basinOf( ring( 12, 9 ), { kind: 'pond' } ), null );
	assert.equal( basinOf( ring( 12, 9 ), { kind: 'swimming_pool', paved: true } ), null );
	assert.equal( basinOf( ring( 24, 60 ), { kind: 'water', paved: true } ), null );

} );

test( 'Every size of basin has a rim over the ground, water under its top, and nothing out past the rim', () => {

	const slope = ( e, n ) => 10 + e * 0.03;
	for ( const r of [ 1.1, 2, 4, 6, 8.3, 11, 20 ] ) for ( const region of [ 'rome', null ] ) {

		const basin = flat( ring( 22, r, 40 ) ), walls = plain();
		raiseBasins( walls, [ basin ], slope, region );
		assert.ok( walls.made.length > 100 && walls.made.every( p => p.every( Number.isFinite ) ) );
		const out = Math.max( ...walls.made.map( ( [ x, , z ] ) => Math.hypot( - x - 40, z ) ) );
		assert.ok( out < r * 1.03 + 0.1, `${ r }: ${ out }` );
		const water = basinWaters( [ basin ], slope ), top = slope( 40 + r, 0 );
		assert.ok( water.length >= 9 * 18 );
		for ( let i = 1; i < water.length; i += 3 ) assert.ok( water[ i ] > top + 0.2 && water[ i ] < top + 0.5 );
		// (Facing up.)
		for ( let i = 0; i < water.length; i += 9 ) { const [ ax, , az, bx, , bz, cx, , cz ] = water.slice( i, i + 9 ); assert.ok( ( bz - az ) * ( cx - ax ) - ( bx - ax ) * ( cz - az ) >= 0 ); }

	}

} );

test( 'A long pool has its jets inside it', () => {

	const walls = plain();
	raiseBasins( walls, [ flat( [ [ 0, 0 ], [ 60, 0 ], [ 60, 12 ], [ 0, 12 ] ] ) ], () => 0 );
	for ( const [ x, , z ] of walls.made ) assert.ok( - x > - 0.3 && - x < 60.3 && z > - 0.3 && z < 12.3 );

} );
