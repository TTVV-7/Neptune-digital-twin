import test from 'node:test';
import assert from 'node:assert/strict';
import { along, BOARD, courseOf, GATE, PIECE, planRacing, POLE, racingTest, WINNING } from '../src/drive-app/city/racing-plan.js';
import { dirtOf, patchOf, racingParts } from '../src/drive-app/city/racing.js';

// A course: two straights and two half rounds, the straights along x.
const oval = ( straight, r ) => [ ...Array.from( { length: 13 }, ( _, i ) => [ straight + Math.sin( i * Math.PI / 12 ) * r, Math.cos( i * Math.PI / 12 ) * r ] ), ...Array.from( { length: 13 }, ( _, i ) => [ - straight - Math.sin( i * Math.PI / 12 ) * r, - Math.cos( i * Math.PI / 12 ) * r ] ) ];
const tags = ( surface, more = '' ) => ( { id: 'a', class: 'track', source_tags: `{"leisure":"track","sport":"horse_racing"${ surface ? `,"surface":"${ surface }"` : '' }${ more }}` } );
const course = ( p = tags( 'dirt' ) ) => [ [ 3, oval( 180, 95 ), p ], [ 3, oval( 180, 72 ), p ] ];
const done = parts => { let one; do one = parts.next(); while ( ! one.done ); return one.value; };

test( 'a horses\' course is told from a runners\' track and a cyclists\', and dirt from turf', () => {

	assert.equal( courseOf( tags( 'dirt' ) ), 'dirt' );
	assert.equal( courseOf( tags( 'grass' ) ), 'turf' );
	assert.equal( courseOf( tags( '' ), true ), 'dirt' );
	assert.equal( courseOf( tags( '' ), false ), 'turf' );
	assert.equal( courseOf( { class: 'track', source_tags: '{"sport":"running"}' } ), null );
	assert.equal( courseOf( { class: 'pitch', source_tags: '{"sport":"horse_racing"}' } ), null );

} );

test( 'rails go all the way round both sides, with the posts, the board and the gate by them', () => {

	const plan = planRacing( course() ), round = r => 4 * 180 + 2 * Math.PI * r;
	assert.equal( plan.courses.length, 1 );
	assert.ok( Math.abs( plan.rails.length * PIECE - round( 95 ) - round( 72 ) ) < 90, `${ plan.rails.length } pieces` );
	const kinds = k => plan.things.filter( t => t[ 3 ] === k );
	assert.equal( kinds( WINNING ).length, 2 );
	assert.equal( kinds( BOARD ).length, 1 );
	assert.equal( kinds( GATE ).length, 1 );
	assert.ok( kinds( POLE ).length >= 4 );
	const on = racingTest( plan );
	assert.ok( on( 0, 84 ) && on( 0, - 84 ) && ! on( 0, 0 ) && ! on( 0, 130 ) );
	// The board's in the infield, the gate on the track and no wider than it.
	const [ x, y ] = kinds( BOARD )[ 0 ], [ gx, gy, , , stalls ] = kinds( GATE )[ 0 ];
	assert.ok( Math.abs( y / 10 ) < 60 && Math.abs( x / 10 ) < 190 );
	assert.ok( on( gx / 10, gy / 10 ) && stalls * 1.15 < 23 );

} );

test( 'no rail crosses a street, nor runs along the edge of a map\'s tile, nor twice side by side', () => {

	const streets = planRacing( course(), { free: x => Math.abs( x ) > 8 } );
	assert.ok( streets.rails.every( ( [ x ] ) => Math.abs( x / 10 ) > 8 ) );
	const half = ring => ring.map( ( [ x, y ] ) => [ Math.max( x, 20 ), y ] ).filter( ( q, i, all ) => i === 0 || q[ 0 ] > 20.01 || all[ i - 1 ][ 0 ] > 20.01 || Math.abs( q[ 1 ] ) > 70 );
	const cut = planRacing( [ [ 3, half( oval( 180, 95 ) ), tags( 'dirt' ) ] ] );
	assert.ok( cut.rails.every( ( [ x ] ) => x / 10 > 20.3 || x / 10 < 20 || false ) || cut.rails.filter( ( [ x, y ] ) => Math.abs( x / 10 - 20 ) < 0.3 && Math.abs( y / 10 ) < 90 ).length === 0 );
	const twice = planRacing( [ ...course(), ...course( { ...tags( 'grass' ), id: 'b' } ) ] );
	assert.ok( Math.abs( twice.rails.length - planRacing( course() ).rails.length ) < 5, 'one rail where two courses meet' );

} );

test( 'they\'re drawn on the ground as it lies, the dirt between the rails', () => {

	const at = ( e, n ) => e * 0.01 + n * 0.005, plan = planRacing( course() ), made = done( racingParts( plan, at ) );
	assert.equal( made.count.dirt, 1 );
	assert.equal( made.count.rails, plan.rails.length );
	assert.ok( made.count.things >= 8 );
	const p = dirtOf( plan.courses[ 0 ][ 1 ], plan.courses[ 0 ][ 2 ], at ).attributes.position, on = racingTest( plan );
	let off = 0, loose = 0;
	for ( let i = 0; i < p.count; i ++ ) { const e = - p.getX( i ), n = p.getZ( i ); off = Math.max( off, Math.abs( p.getY( i ) - at( e, n ) ) ); if ( i % 6 > 0 && i % 6 < 5 && ! on( e, n ) ) loose ++; }
	assert.ok( off < 0.15, 'on the ground' ); assert.ok( loose < p.count * 0.02, `${ loose } points off the track` );
	const pair = course().map( ( [ type, ring, p ], i ) => [ type, ring, { ...p, id: i } ] );
	assert.equal( planRacing( pair ).rails.length, plan.rails.length, 'two whole ovals are one course' );
	assert.ok( ! planRacing( [] ) && racingTest( null ) === null );
	made.update( { position: { x: 0, y: 2, z: 84 } } );

} );

test( 'a course drawn in two halves has dirt all over both, and no rail across it where they meet', () => {

	const top = [ [ - 200, 60 ], [ 200, 60 ], [ 201, 90 ], [ - 201, 91 ] , [ - 202, 75 ], [ - 201, 70 ] ], next = [ [ 200, 60 ], [ 420, 61 ], [ 421, 92 ], [ 300, 91 ], [ 201, 90 ], [ 200.5, 75 ] ];
	const plan = planRacing( [ [ 3, top, { ...tags( 'dirt' ), id: 'a' } ], [ 3, next, { ...tags( 'dirt' ), id: 'b' } ] ] );
	assert.equal( plan.courses.length, 2 );
	assert.ok( plan.rails.every( ( [ x, y ] ) => ! ( Math.abs( x / 10 - 200.5 ) < 1.5 && y / 10 > 64 && y / 10 < 84 ) ) );
	const made = patchOf( plan.courses[ 0 ][ 1 ], () => 3 ), p = made.attributes.position, area = Array.from( { length: made.index.count / 3 }, ( _, i ) => { const [ a, b, c ] = [ 0, 1, 2 ].map( k => made.index.getX( i * 3 + k ) ); return Math.abs( ( p.getX( b ) - p.getX( a ) ) * ( p.getZ( c ) - p.getZ( a ) ) - ( p.getX( c ) - p.getX( a ) ) * ( p.getZ( b ) - p.getZ( a ) ) ) / 2; } ).reduce( ( a, b ) => a + b, 0 );
	assert.ok( Math.abs( area - 12300 ) < 400, `${ area } m2` );

} );
