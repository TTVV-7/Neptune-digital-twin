// The bridges held up by cables straight from their towers (src/drive-app/city/stayed-spans.js, stayed-bridges.js): their
// measures hold together, the roads and rails that run along one take its real height, and what's drawn stands where it should.
import assert from 'node:assert/strict';
import test from 'node:test';
import { Box3 } from 'three';
import { STAYED, laySpan, onSpan, pinSpan } from '../src/drive-app/city/stayed-spans.js';
import { stayedBridge } from '../src/drive-app/city/stayed-bridges.js';

const flat = ( [ lat0, lon0 ] ) => ( lat, lon ) => [ ( lon - lon0 ) * 111320 * Math.cos( lat0 * Math.PI / 180 ), ( lat - lat0 ) * 110574 ];
const laid = STAYED.map( s => [ s, laySpan( s, flat( s.at[ 0 ] ) ) ] );

test( 'each one\'s towers stand far apart, well above its road, and its road is known all along its cables', () => {

	for ( const [ s, span ] of laid ) {

		assert.ok( span.towers.length >= 2 );
		for ( let i = 1; i < span.towers.length; i ++ ) assert.ok( span.towers[ i ] - span.towers[ i - 1 ] > 200, `${ s.id }: ${ span.towers }` );
		for ( const d of span.towers ) assert.ok( ( s.top ?? span.road( d ) + s.over ) - span.road( d ) > 35, `${ s.id } at ${ d }` );
		for ( let d = span.start; d <= span.end; d += 25 ) assert.ok( s.rail ? pinSpan( span ).pin( ...span.place( d, 0 ) ) > 30 : span.sure( d ) > ( d > - 50 && d < span.apart + 50 ? 0.98 : 0 ), `${ s.id } at ${ d }: ${ span.sure( d ) }` );
		for ( let i = 1; i < s.deck.length; i ++ ) assert.ok( Math.abs( s.deck[ i ] - s.deck[ i - 1 ] ) < 3.6, `${ s.id }'s road steps by ${ s.deck[ i ] - s.deck[ i - 1 ] }` );

	}

} );

test( 'a spot along one and back again is the same spot', () => {

	for ( const [ s, span ] of laid ) {

		const [ d, side ] = span.spot( ...span.place( 137, - 6 ) );
		assert.ok( Math.abs( d - 137 ) < 1e-6 && Math.abs( side + 6 ) < 1e-6, s.id );

	}

} );

test( 'a road along one takes its height; one under it, or a slip road off it, keeps its own', () => {

	const [ , span ] = laid[ 0 ], dm = points => points.flatMap( p => p.map( v => Math.round( v * 10 ) ) );
	const run = [ - 100, 0, 100, 200, 300 ].map( d => span.place( d, 12 ) );
	const heights = onSpan( span, dm( run ), run.map( () => 300 ) );
	heights.forEach( ( h, i ) => assert.ok( Math.abs( h / 10 - span.road( - 100 + i * 100 ) ) < 0.2, `${ h }` ) );
	assert.equal( onSpan( span, dm( [ - 60, 0, 60 ].map( s => span.place( 200, s ) ) ), [ 40, 40, 40 ] ), null, 'one across, under it' );
	assert.equal( onSpan( span, dm( run ), run.map( () => 60 ) ), null, 'one along it, on the ground' );
	assert.equal( onSpan( span, dm( [ - 100, 0, 100 ].map( d => span.place( d, 70 ) ) ), [ 400, 400, 400 ] ), null, 'one beside it' );

} );

test( 'past what\'s known of its road, a road comes to its own height bit by bit', () => {

	const [ s, span ] = laid[ 1 ], ds = Array.from( { length: 40 }, ( _, i ) => s.from - 100 + i * 20 );
	const heights = onSpan( span, ds.flatMap( d => span.place( d, span.middle( d ) ).map( v => Math.round( v * 10 ) ) ), ds.map( d => 240 + ( d - ds[ 0 ] ) * 0.5 ) );
	assert.equal( heights[ 0 ], 240 );
	for ( let i = 1; i < heights.length; i ++ ) assert.ok( Math.abs( heights[ i ] - heights[ i - 1 ] ) < 20 * 1, `${ ds[ i ] }: ${ heights[ i ] - heights[ i - 1 ] }` );

} );

test( 'the SkyBridge carries its railway at its own height, and nothing off to the side', () => {

	const [ s, span ] = laid.find( ( [ e ] ) => e.rail ), pin = pinSpan( span );
	assert.ok( s.rail.test( 'Expo Line' ) );
	assert.ok( Math.abs( pin.pin( ...span.place( 170, 2 ) ) - span.road( 170 ) ) < 1e-6 );
	assert.equal( pin.pin( ...span.place( 170, 60 ) ), null );

} );

test( 'what\'s drawn: towers to their height, cables between them and the deck, not one number missing', () => {

	for ( const [ s, span ] of laid ) {

		const line = [ ...span.place( span.start, 0 ), ...span.place( span.end, 0 ) ], length = span.end - span.start;
		const deck = Array.from( { length: Math.ceil( length / 10 ) + 1 }, ( _, i ) => [ i * 10, span.road( span.start + i * 10 ) ] );
		const towers = span.towers.map( d => d - span.start ), tops = span.towers.map( d => s.top ?? span.road( d ) + s.over );
		const group = stayedBridge( { id: s.id, own: s.id, line, part: [ 0, length ], towers, tops, deck }, { at: () => 0 } );
		const box = new Box3().setFromObject( group );
		assert.ok( Math.abs( box.max.y - Math.max( ...tops ) ) < 6, `${ s.id } is ${ box.max.y } high` );
		let triangles = 0;
		group.traverse( o => { if ( o.geometry ) { const p = o.geometry.attributes.position; assert.ok( p.array.every( Number.isFinite ), s.id ); triangles += ( o.geometry.index?.count ?? p.count ) / 3 * ( o.count ?? 1 ); } } );
		assert.ok( triangles > 500 && triangles < 60000, `${ s.id }: ${ triangles } triangles` );

	}

} );
