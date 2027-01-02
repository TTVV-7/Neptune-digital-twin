// What stands round a baseball diamond (ballpark.js), and what's kept off a stadium's grass (stands-plan.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { drawBallpark } from '../src/drive-app/city/ballpark.js';
import { planSports } from '../src/drive-app/city/sports-plan.js';
import { drawRidingRing } from '../src/drive-app/city/pitch-gear.js';
import { buildSports } from '../src/drive-app/city/sports.js';
import { standsTest } from '../src/drive-app/city/stands-plan.js';

const draw = ( over = {}, free = () => true ) => {

	const blocks = [], halfL = over.halfL ?? 55, halfW = halfL, home = [ - halfL + 5, - halfW + 5 ], edge = [];
	for ( let s = 0; s <= 24; s ++ ) { const a = s / 24 * Math.PI / 2, r = halfL * 2 - 5; edge.push( [ home[ 0 ] + Math.cos( a ) * r, home[ 1 ] + Math.sin( a ) * r ] ); }
	const made = drawBallpark( { home, side: 27.4, edge, ...over }, { block: ( u, v, turn, y0, y1, l, w, hex, solid ) => blocks.push( { u: u - home[ 0 ], v: v - home[ 1 ], y0, y1, l, w, hex, solid } ), wire() {}, slab() {}, free } );
	return { made, blocks };

};
const stand = long => ( { rings: [ [ 0, 0, 10, 0, 10, 10 ] ], list: [ { columns: Array.from( { length: long }, ( _, i ) => { const a = i / long * Math.PI * 1.5, b = ( i + 1 ) / long * Math.PI * 1.5, r = ( t, k ) => [ Math.cos( t ) * k, Math.sin( t ) * k ]; return [ ...r( a, 600 ), ...r( a, 800 ), ...r( b, 600 ), ...r( b, 800 ), 0 ].map( Math.round ); } ) } ] } );

test( 'a full diamond has both teams\' dugouts, seats, a fence and a board; a small one has benches and no fence', () => {

	assert.deepEqual( Object.values( draw().made ), [ 23, 2, 2, 1 ] );
	const small = draw( { halfL: 28, side: 18 } ).made;
	assert.equal( small.dugouts, 2 );
	assert.equal( small.fence, 0 );
	assert.equal( small.board, 0 );

} );

test( 'nothing stands on the field of play', () => {

	for ( const over of [ {}, { grand: true, seated: true }, { halfL: 28, side: 18 } ] ) for ( const b of draw( over ).blocks ) {

		const far = Math.hypot( b.u, b.v ), limit = ( over.halfL ?? 55 ) * 2 - 6.5;
		assert.ok( b.u < - 1 || b.v < - 1 || far > limit || b.y0 > 2, `${ b.u.toFixed( 1 ) }, ${ b.v.toFixed( 1 ) }` );

	}

} );

test( 'where there\'s a grandstand it has no small ones, a wall a car stops at, and a dark screen', () => {

	const { made, blocks } = draw( { grand: true, seated: true } );
	assert.equal( made.bleachers, 0 );
	assert.ok( blocks.filter( b => b.solid ).length > 40 );
	assert.ok( blocks.some( b => b.solid && b.l === 9 && b.y1 > 8 ) );

} );

test( 'nothing goes where there\'s no room', () => {

	assert.deepEqual( Object.values( draw( {}, () => false ).made ), [ 0, 0, 0, 0 ] );

} );

test( 'a place\'s diamond is drawn with its wire, and a grand one with something to run into', () => {

	const pitch = [ [ 0, 0, 55, 55, 0, 'baseball', 'grass', 1 ] ];
	const plain = buildSports( pitch, () => 0 ), grand = buildSports( pitch, () => 0, { stands: stand( 30 ) } );
	assert.ok( plain.group.getObjectByName( 'wire' ) );
	assert.ok( grand.solid );
	for ( const made of [ plain, grand ] ) made.group.traverse( o => { if ( o.geometry ) assert.ok( o.geometry.attributes.position.array.every( Number.isFinite ) ); } );

} );

test( 'the grass a long row of seats goes round is kept clear; a short stand\'s isn\'t', () => {

	assert.ok( standsTest( stand( 30 ) )( 0, 5 ) );
	assert.ok( ! standsTest( stand( 6 ) )( - 20, 5 ) );
	assert.equal( standsTest( null ), null );

} );

test( 'a soccer field has its flags, shelters and seats off the grass; a ball hockey box its boards, with a way in', () => {

	const size = ( sport, l, w, more = [] ) => { const made = buildSports( [ [ 0, 0, l, w, 0, sport, '', 0 ], ...more ], () => 0 ); let n = 0; made.group.traverse( o => { if ( o.geometry ) { assert.ok( o.geometry.attributes.position.array.every( Number.isFinite ) ); n += Object.values( o.geometry.attributes ).reduce( ( s, a ) => s + a.array.byteLength, 0 ); } } ); return { n, made }; };
	assert.ok( size( 'soccer', 50, 32 ).n < 120_000 );
	const box = size( 'hockey_box', 28, 14 );
	assert.ok( box.n < 160_000, box.n );
	assert.ok( box.made.solid );
	// (Somewhere along its long side a car gets in.)
	const p = box.made.solid.geometry.attributes.position, xs = [];
	for ( let i = 0; i < p.count; i ++ ) if ( p.getX( i ) < - 13 ) xs.push( p.getZ( i ) );
	assert.ok( Math.min( ...xs.map( Math.abs ) ) > 1, 'a gap in the boards' );

} );

test( 'ball hockey, and lacrosse or hockey on a small hard court, are played in a box', () => {

	const played = ( sport, l, w, surface ) => planSports( [ [ 3, [ [ - l, - w ], [ l, - w ], [ l, w ], [ - l, w ] ], { id: 'p', class: 'pitch', source_tags: JSON.stringify( { sport, surface } ) } ] ], 500 ).pitches[ 0 ][ 5 ];
	assert.equal( played( 'roller_hockey', 30, 15 ), 'hockey_box' );
	assert.equal( played( 'lacrosse', 30, 14 ), 'hockey_box' );
	assert.equal( played( 'lacrosse', 50, 30 ), 'lacrosse' );
	assert.equal( played( 'hockey', 28, 14, 'asphalt' ), 'hockey_box' );
	assert.equal( played( 'hockey', 46, 27, 'artificial_turf' ), 'field_hockey' );

} );

test( 'a riding ring has jumps well inside its fence, and a court its benches and a net under each hoop', () => {

	const weigh = ( sport, l, w, opts ) => { const made = buildSports( [ [ 0, 0, l, w, 0, sport, '', 0 ] ], () => 0, opts ); let n = 0; made.group.traverse( o => { if ( o.geometry ) { assert.ok( o.geometry.attributes.position.array.every( Number.isFinite ) ); n += Object.values( o.geometry.attributes ).reduce( ( s, a ) => s + a.array.byteLength, 0 ); } } ); return n; };
	for ( const [ sport, l, w ] of [ [ 'equestrian', 35, 20 ], [ 'tennis', 18, 9 ], [ 'basketball', 14, 8 ] ] ) {

		const more = weigh( sport, l, w ), plain = weigh( sport, l, w, { gear: false } );
		assert.ok( more > plain, sport );
		assert.ok( more - plain < 110_000, `${ sport } ${ more - plain }` );

	}

	const at = [], free = () => true, block = ( u, v, turn, y0, y1 ) => at.push( [ u, v, y1 ] );
	assert.ok( drawRidingRing( { halfL: 35, halfW: 20, seed: 1 }, { block, free } ).jumps >= 5 );
	assert.ok( at.filter( ( [ , v ] ) => v < 20 ).every( ( [ u, v ] ) => Math.abs( u ) < 34.9 && Math.abs( v ) < 19.9 ) );
	assert.equal( drawRidingRing( { halfL: 30, halfW: 10, seed: 3 }, { block, free } ).jumps, 0 );

} );
