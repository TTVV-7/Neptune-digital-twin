// The wide piers of places built on demand (pier-decks-plan.js): which outlines get a deck, and what of them.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { planPierDecks, pleasurePiers } from '../src/drive-app/city/pier-decks-plan.js';

const box = ( x0, y0, x1, y1 ) => [ [ x0, y0 ], [ x1, y0 ], [ x1, y1 ], [ x0, y1 ] ], pier = ( points, type = 3 ) => [ type, points, { class: 'pier' } ], sea = { half: 480, wet: ( x, y ) => y > 0 };
const area = flat => { let s = 0; for ( let i = 0; i < flat.length; i += 2 ) { const j = ( i + 2 ) % flat.length; s += flat[ i ] * flat[ j + 1 ] - flat[ j ] * flat[ i + 1 ]; } return Math.abs( s ) / 200; };

test( 'an outline out over the sea gets a deck, once; a line, one on land and a scrap get none', () => {

	const out = box( - 10, - 20, 10, 100 ), decks = planPierDecks( [ pier( out ), pier( out ), pier( [ out ] ), pier( [ [ 0, 0 ], [ 0, 80 ] ], 2 ), pier( box( 50, - 90, 70, 10 ) ), pier( box( 100, 20, 102, 22 ) ), [ 3, box( 200, 20, 220, 80 ), { class: 'breakwater' } ] ], sea );
	assert.equal( decks.length, 1 );
	assert.equal( area( decks[ 0 ] ), 2400 );

} );

test( 'it ends at the square\'s side', () => {

	const [ deck ] = planPierDecks( [ pier( box( 400, 100, 700, 120 ) ) ], sea );
	assert.equal( area( deck ), 80 * 20 );
	assert.ok( deck.every( v => Math.abs( v ) <= 4800 ) );
	assert.equal( planPierDecks( [ pier( box( 600, 100, 700, 120 ) ) ], sea ).length, 0 );

} );

test( 'a landmark\'s own place is left to it, and the nearest come first where there are too many', () => {

	assert.equal( planPierDecks( [ pier( box( 0, 20, 20, 90 ) ) ], { ...sea, free: x => x > 100 } ).length, 0 );
	const many = Array.from( { length: 60 }, ( _, i ) => pier( box( - 470, 5 + i * 7, 470, 9 + i * 7 ) ) ), kept = planPierDecks( many, sea );
	assert.ok( kept.length > 3 && kept.length < 10 );
	assert.equal( kept[ 0 ][ 1 ], 50 );

} );

test( 'a pleasure pier is known by the map\'s tags or its name, and a working one isn\'t', () => {

	const long = box( 0, 0, 20, 400 ), one = ( name, tags = {} ) => pleasurePiers( [ [ 3, long, { class: 'pier', names: name && JSON.stringify( { primary: name } ), source_tags: JSON.stringify( tags ) } ] ] ).length;
	for ( const name of [ 'Llandudno Pier', 'Blackpool North Pier', 'Steel Pier', 'Seebrücke Sellin' ] ) assert.equal( one( name ), 1, name );
	for ( const name of [ 'Pier 35', 'Pier A12', 'Inner Government Pier', 'Ferry Pier', 'Southerly Breakwater', 'F', '' ] ) assert.equal( one( name ), 0, name );
	assert.equal( one( '', { tourism: 'attraction' } ), 1 );
	assert.equal( one( 'West Pier', { tourism: 'attraction', historic: 'ruins' } ), 0 );
	assert.equal( one( 'Marina Pier', { floating: 'yes' } ), 0 );
	assert.equal( pleasurePiers( [ [ 3, box( 0, 0, 10, 60 ), { class: 'pier', source_tags: '{"tourism":"attraction"}' } ] ] ).length, 0, 'a jetty' );

} );
