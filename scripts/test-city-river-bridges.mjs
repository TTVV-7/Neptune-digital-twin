// The bridges of a city with a river through it (river-bridges.js): which of the map's short pieces make one bridge,
// how high it runs, its arches and lamps, and what's drawn of it.
// node --test scripts/test-city-river-bridges.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { riverPiers, riverSpans, riverWorks, spanHeight } from '../src/drive-app/city/river-bridges.js';

// A river 200 m wide, running north, its middle at east 0.
const wet = e => Math.abs( e ) < 100;
const run = ( n, from, to, step = 25 ) => { const list = []; for ( let e = from; e < to; e += step ) list.push( [ e, n ] ); list.push( [ to, n ] ); return list; };
const piece = ( points, more = {} ) => ( { points, heights: points.map( () => 6 ), width: 7, path: false, name: 'Westminster Bridge', ...more } );
// Two carriageways side by side, one of them in two pieces, and a footpath along each side.
const PIECES = [
	piece( run( - 3.5, - 120, 120 ), { heights: run( - 3.5, - 120, 120 ).map( ( [ e ] ) => 6 - ( 120 - Math.abs( e ) ) / 60 ) } ),
	piece( run( 3.5, - 120, 0 ), { name: '' } ), piece( run( 3.5, 0, 120 ), { name: '' } ),
	piece( run( 9, - 115, 115 ), { width: 2, path: true, name: '' } ), piece( run( - 9, - 115, 115 ), { width: 2, path: true, name: '' } ),
	// Another one well away.
	piece( run( 300, - 110, 110 ), { name: 'Lambeth Bridge' } ),
];

test( 'the map\'s pieces come together as the bridges they are', () => {

	const spans = riverSpans( PIECES, wet );
	assert.equal( spans.length, 2 );
	const one = spans.find( s => /Westminster/.test( s.name ) );
	assert.deepEqual( [ ...one.roads ].sort(), [ 0, 1, 2 ] );
	assert.deepEqual( [ ...one.paths ].sort(), [ 3, 4 ] );
	assert.ok( one.to - one.from >= 200 && one.to - one.from <= 260, `${ one.to - one.from } m` );
	assert.ok( Math.abs( one.right - one.left - 14 ) < 0.6, `its road's ${ one.right - one.left } m wide` );
	// A road that never meets the water is no bridge of the river's.
	assert.equal( riverSpans( [ piece( run( 0, 150, 260 ) ) ], wet ).length, 0 );

} );

test( 'it runs from bank to bank with no dip', () => {

	for ( const span of riverSpans( PIECES, wet ) ) {

		const ends = span.ends;
		assert.ok( ends.every( Number.isFinite ) );
		assert.ok( Math.abs( spanHeight( span, span.from ) - ends[ 0 ] ) < 1e-6 && Math.abs( spanHeight( span, span.to ) - ends[ 1 ] ) < 1e-6 );
		for ( let s = span.from; s <= span.to; s += 5 ) assert.ok( spanHeight( span, s ) >= Math.min( ...ends ) - 1e-6, `${ span.name } dips at ${ s }` );
		// (Past its ends it stays as it was there.)
		assert.ok( Math.abs( spanHeight( span, span.to + 40 ) - ends[ 1 ] ) < 1e-6 );

	}

} );

test( 'its arches are those it has, its lamps over its piers', () => {

	const span = riverSpans( PIECES, wet ).find( s => /Westminster/.test( s.name ) ), { many, pier, bay, lamps } = riverPiers( span );
	assert.equal( many, 7 );
	assert.ok( Math.abs( many * bay + ( many - 1 ) * pier - ( span.to - span.from ) ) < 1e-6, 'arches and piers fill it from end to end' );
	assert.equal( lamps.length, ( many - 1 ) * 2 );
	for ( const [ e, n ] of lamps ) assert.ok( wet( e ) && Math.abs( n ) > 7 && Math.abs( n ) < 12, `a lamp at ${ e }, ${ n }` );
	// One nobody's written down has some all the same.
	assert.ok( riverPiers( { ...span, name: 'Nobody Bridge' } ).many >= 4 );

} );

test( 'what\'s drawn of it is sound', () => {

	const points = [], solid = new Proxy( {}, { get: ( o, name ) => ( ...args ) => { points.push( [ name, args ] ); } } );
	for ( const span of riverSpans( PIECES, wet ) ) riverWorks( span, solid, 'london' );
	assert.ok( points.length > 100, `${ points.length } pieces` );
	const numbers = v => typeof v === 'number' ? [ v ] : Array.isArray( v ) ? v.flatMap( numbers ) : [];
	assert.ok( points.every( ( [ , args ] ) => numbers( args ).every( Number.isFinite ) ), 'a point that is nowhere' );

} );

test( 'one that isn\'t straight is built round its bend', () => {

	// (Prague's Charles Bridge: 6 m to the side in the middle, on the map in four pieces.)
	const sway = e => 6 * Math.cos( e / 120 * Math.PI / 2 );
	const pieces = [ - 120, - 60, 0, 60 ].map( e => piece( run( 0, e, e + 60, 10 ).map( ( [ x ] ) => [ x, sway( x ) ] ), { name: 'Karlův most' } ) );
	const [ span ] = riverSpans( pieces, wet );
	assert.ok( span?.bend, 'it bends' );
	const most = Math.max( ...span.bend ), least = Math.min( ...span.bend );
	assert.ok( most - least > 3 && most - least < 7, `${ least } to ${ most } m` );
	assert.ok( Math.abs( span.right - span.left - 7 ) < 0.8, `${ span.right - span.left } m wide` );
	assert.ok( ! riverSpans( [ piece( run( 0, - 120, 120 ) ) ], wet )[ 0 ].bend, 'a straight one doesn\'t' );
	const points = [], solid = new Proxy( {}, { get: ( o, name ) => ( ...args ) => { points.push( args ); } } );
	riverWorks( span, solid, 'budapest' );
	const numbers = v => typeof v === 'number' ? [ v ] : Array.isArray( v ) ? v.flatMap( numbers ) : [];
	assert.ok( points.length > 100 && points.flatMap( numbers ).every( Number.isFinite ), 'a point that is nowhere' );

} );
