// City Drive's schoolyards: where the painted court and the portable classrooms go (schoolyard-plan.js), and what's drawn (schoolyard.js).
// Run: node scripts/test-city-schoolyard.mjs
import assert from 'node:assert/strict';
import test from 'node:test';
import { inside } from '../src/drive-app/city/services-plan.js';
import { planYards, yardRings } from '../src/drive-app/city/schoolyard-plan.js';
import { layYard } from '../src/drive-app/city/schoolyard.js';

// A school 40 x 20 m facing south (its front at y = 0), on ground that runs 90 m back from the street.
const SCHOOL = { kind: 'school', at: [ 0, 0 ], out: [ 0, - 1 ], seed: 64, style: 'canada', name: 'Maple Elementary School' };
const GROUND = [ { ring: [ [ - 60, - 15 ], [ 60, - 15 ], [ 60, 90 ], [ - 60, 90 ] ] } ];
const walls = ( x, y ) => Math.abs( x ) < 20 && y > - 0.5 && y < 20, free = ( x, y ) => ! walls( x, y );
const corners = yard => { const [ flat ] = yardRings( [ yard ] ); return [ 0, 2, 4, 6 ].map( i => [ flat[ i ] / 10, flat[ i + 1 ] / 10 ] ); };

test( 'a primary school gets a court behind it, on its own ground and clear of its walls', () => {

	const [ court ] = planYards( [ SCHOOL ], GROUND, { free } );
	assert.equal( court.kind, 'court' ); assert.equal( court.w, 28 ); assert.equal( court.older, false );
	assert.ok( court.at[ 1 ] > 20, 'behind' );
	for ( const q of corners( court ) ) { assert.ok( inside( GROUND[ 0 ].ring, ...q ) ); assert.ok( free( ...q ) ); }

} );

test( 'portables come only in North America and Australia, and never on the court', () => {

	const both = planYards( [ SCHOOL ], GROUND, { free } ), huts = both.find( one => one.kind === 'huts' );
	assert.ok( huts && huts.many >= 1 );
	const ring = corners( both[ 0 ] );
	for ( const q of corners( huts ) ) assert.ok( ! inside( ring, ...q ) );
	assert.ok( ! planYards( [ { ...SCHOOL, style: 'plain' } ], GROUND, { free } ).some( one => one.kind === 'huts' ) );

} );

test( 'nothing where there is no ground, no room, or a steep slope; nothing for other services', () => {

	assert.deepEqual( planYards( [ SCHOOL ], [], { free } ), [] );
	assert.deepEqual( planYards( [ SCHOOL ], GROUND, { free: () => false } ), [] );
	assert.deepEqual( planYards( [ SCHOOL ], GROUND, { free, lie: ( x, y ) => y * 0.4 + x * 0.3 } ), [] );
	assert.deepEqual( planYards( [ { ...SCHOOL, kind: 'hospital' } ], GROUND, { free } ), [] );

} );

test( 'never before the front door, even with no room behind', () => {

	const front = [ { ring: [ [ - 60, - 70 ], [ 60, - 70 ], [ 60, 24 ], [ - 60, 24 ] ] } ];
	for ( const { at, w } of planYards( [ SCHOOL ], front, { free } ) ) assert.ok( at[ 1 ] > 3 || Math.abs( at[ 0 ] ) >= 16 + w / 2 );

} );

test( 'what is drawn stands on the ground given, within its own spot, in a sane number of pieces', () => {

	const yards = planYards( [ SCHOOL, { ...SCHOOL, name: 'Maple Secondary School' } ], GROUND, { free, lie: ( x, y ) => 30 + y * 0.02 } );
	assert.ok( yards.some( one => one.older ) );
	for ( const yard of yards ) {

		const points = [], parts = at => ( { within: f => parts( q => at( f( q ) ) ), quad: ( a, b, c, d ) => points.push( ...[ a, b, c, d ].map( at ) ), box: ( x0, x1, y0, y1, z0, z1 ) => { assert.ok( x1 > x0 && y1 > y0 && z1 > z0, 'a box the right way round' ); points.push( at( [ x0, y0, z0 ] ), at( [ x1, y1, z1 ] ) ); }, beam: ( a, b ) => points.push( at( a ), at( b ) ) } );
		layYard( parts( q => q ), yard );
		assert.ok( points.length > 100 && points.length < 4000, String( points.length ) );
		for ( const [ x, up, y ] of points ) { assert.ok( Number.isFinite( x + up + y ) ); assert.ok( Math.hypot( x - yard.at[ 0 ], y - yard.at[ 1 ] ) < Math.hypot( yard.w, yard.d ) / 2 + 2 ); assert.ok( up > 28 && up < 37 ); }

	}

} );
