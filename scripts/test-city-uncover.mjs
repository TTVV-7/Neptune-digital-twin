// npm run test:city-uncover: City Drive's "Uncover the Earth" rules (src/drive-app/city/
// uncover-rules.js), in node: what driving lights, what's kept, and the percents.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { areasOf, cellAt, createLit, createStreets, pack, passed, percent, shareOf, unpack } from '../src/drive-app/city/uncover-rules.js';

const R = 6371008.8;
const at = ( lat0, lon0 ) => ( east, north ) => ( { lat: lat0 + north / R * 180 / Math.PI, lon: lon0 + east / ( R * Math.cos( lat0 * Math.PI / 180 ) ) * 180 / Math.PI } );
const shelf = () => { const kept = new Map(); return { kept, get: key => kept.get( key ) ?? null, set: ( key, text ) => ( kept.set( key, text ), true ) }; };
const streets = ( roads, store = shelf(), whereIs = at( 49.28, - 123.11 ) ) => { const lit = createLit( store ); return { lit, store, ...createStreets( { roads, whereIs, lit, areaOf: () => 'Here' } ) }; };
const drive = ( s, from, to, heading, y ) => { let m = 0; for ( let k = 0; k <= 100; k ++ ) for ( const p of s.drive( from[ 0 ] + ( to[ 0 ] - from[ 0 ] ) * k / 100, from[ 1 ] + ( to[ 1 ] - from[ 1 ] ) * k / 100, heading, y ) ) m += p.length; return m; };

// A street running north and one crossing it, 200 m each.
const CROSS = [ [ [ 0, - 1000, 0, 1000 ], 10, 'minor' ], [ [ - 1000, 0, 1000, 0 ], 10, 'major' ] ];

test( 'a street driven is lit, the one it crosses is not, and only once', () => {

	const s = streets( CROSS );
	const m = drive( s, [ 2, - 100 ], [ 2, 100 ], 0 );
	assert.ok( m > 199 && m < 201, `${ m }` );
	assert.equal( drive( s, [ 2, 100 ], [ 2, - 100 ], 180 ), 0 );
	assert.ok( Math.abs( shareOf( s.areas.get( 'Here' ) ) - 0.5 ) < 0.01 );

} );

test( 'only the street: not from the field beside it, nor across it, nor under a bridge', () => {

	const s = streets( CROSS );
	assert.equal( drive( s, [ 40, - 100 ], [ 40, - 20 ], 0 ), 0 );
	assert.equal( drive( s, [ 2, - 60 ], [ 2, - 59 ], 90 ), 0 );
	const bridge = streets( [ [ [ 0, - 1000, 0, 1000 ], 10, 'major', [ 400, 400 ] ] ] );
	assert.equal( drive( bridge, [ 0, - 100 ], [ 0, 100 ], 0, 2 ), 0 );
	assert.ok( drive( bridge, [ 0, - 100 ], [ 0, 100 ], 0, 40.5 ) > 199 );

} );

test( 'in the air: a jump lights the street along it, a plane every one near under it, and no tunnel', () => {

	const s = streets( CROSS );
	let m = 0;
	for ( let n = - 100; n <= 100; n += 4 ) for ( const p of s.drive( 2, n, 0, 25, 0 ) ) m += p.length;
	assert.ok( m > 199 && m < 201, `${ m }` );
	// Over the cross from corner to corner, 300 m up: both streets where it's near them, not their ends.
	const f = streets( CROSS );
	for ( let k = - 100; k <= 100; k += 10 ) f.fly( k, k, 30, 300, 0 );
	const share = shareOf( f.all );
	assert.ok( share > 0.25 && share < 0.55, `${ share }` );
	assert.equal( f.fly( 60, 60, 30, 300, 0 ).length, 0 );
	const levels = height => streets( [ [ [ 0, - 1000, 0, 1000 ], 10, 'major', [ height, height ] ] ] );
	assert.equal( levels( - 120 ).fly( 0, 0, 30, 300, 0 ).length, 0, 'a tunnel' );
	assert.equal( levels( - 120 ).drive( 0, 0, 0, 5, 0 ).length, 0, 'a tunnel jumped over' );
	assert.ok( levels( 400 ).fly( 0, 0, 30, 300, 0 ).length > 0, 'a bridge' );
	assert.equal( levels( 400 ).fly( 0, 0, 30, 5, 0 ).length, 0, 'a bridge flown under' );

} );

test( 'kept: the same after a reload, and in another square that has the street too', () => {

	const s = streets( CROSS );
	drive( s, [ 2, - 100 ], [ 2, 100 ], 0 );
	s.lit.count( 200 );
	s.lit.save();
	const again = streets( CROSS, s.store );
	assert.deepEqual( again.pieces.map( p => p.on ), s.pieces.map( p => p.on ) );
	assert.equal( again.lit.metres, 200 );
	// The square next door, its middle 500 m east: the same street, 500 m west of it.
	const { lat, lon } = at( 49.28, - 123.11 )( 500, 0 );
	const next = streets( [ [ [ - 5000, - 1000, - 5000, 1000 ], 10, 'minor' ] ], s.store, at( lat, lon ) );
	assert.ok( shareOf( next.all ) > 0.9 );

} );

test( 'two tabs keep each other\'s streets', () => {

	const store = shelf(), a = streets( CROSS, store ), b = streets( CROSS, store );
	drive( a, [ 2, - 100 ], [ 2, 100 ], 0 );
	a.lit.count( 200 );
	drive( b, [ - 100, 2 ], [ 100, 2 ], 90 );
	b.lit.count( 200 );
	a.lit.save();
	b.lit.save();
	const both = streets( CROSS, store );
	assert.equal( shareOf( both.all ), 1 );
	assert.equal( both.lit.metres, 400 );

} );

test( 'back lanes light up but are no part of the percent', () => {

	const s = streets( [ ...CROSS, [ [ 500, - 1000, 500, 1000 ], 5, 'minor' ], [ [ 700, - 1000, 700, 1000 ], 8, 'path' ] ] );
	assert.ok( Math.abs( s.all.total - 400 ) < 0.01 );
	assert.ok( drive( s, [ 50, - 100 ], [ 50, 100 ], 0 ) > 199 );
	assert.equal( s.all.lit, 0 );

} );

test( 'cells pack and unpack, and rubbish in the browser\'s store does no harm', () => {

	const cells = new Set( [ 0, 5, 262143, 77, 78 ] );
	assert.deepEqual( unpack( pack( cells ) ), new Set( [ ...cells ].sort( ( a, b ) => a - b ) ) );
	assert.equal( unpack( '!! -4 zzzzzzzz' ).size, 0 );
	assert.equal( unpack( null ).size, 0 );
	for ( const [ lat, lon ] of [ [ - 33.9, 151.2 ], [ 0, 0 ], [ 84.9, 179.99 ] ] ) assert.ok( cellAt( lat, lon, - 200 ).cell < 262144 );

} );

test( 'the words: percents and milestones', () => {

	assert.deepEqual( [ 0, 0.0002, 0.043, 0.129, 0.9999, 1 ].map( percent ), [ '0%', '0.1%', '4.3%', '12%', '99%', '100%' ] );
	assert.equal( passed( 0.2, 0.3 )[ 0 ], 0.25 );
	assert.equal( passed( 0.2, 1 )[ 0 ], 1 );
	assert.equal( passed( 0.3, 0.4 ), null );

} );

test( 'Vancouver: every neighbourhood has streets, and it is quick', () => {

	const city = JSON.parse( readFileSync( new URL( '../drive/public/cities/vancouver.json', import.meta.url ) ) );
	const from = performance.now(), lit = createLit( shelf() );
	const s = createStreets( { roads: city.roads, whereIs: at( ...city.origin ), lit, areaOf: areasOf( 'vancouver', 'Vancouver' ) } );
	console.log( `${ s.pieces.length } pieces in ${ Math.round( performance.now() - from ) } ms, ${ Math.round( s.all.total / 1000 ) } km` );
	console.log( [ ...s.areas.values() ].map( a => `${ a.name } ${ ( a.total / 1000 ).toFixed( 1 ) }` ).join( ', ' ) );
	assert.equal( s.areas.size, 17 );
	for ( const area of s.areas.values() ) assert.ok( area.total > 2000, area.name );
	// Pieces that share a cell light together: few enough not to notice.
	const cells = new Set( s.pieces.map( p => `${ p.block }/${ p.cell }` ) );
	assert.ok( cells.size > s.pieces.length * 0.7, `${ cells.size }` );

} );
