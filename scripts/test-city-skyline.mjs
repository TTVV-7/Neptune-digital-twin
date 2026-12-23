// The far city's plain blocks (skyline.js): a building's box, which ones are worth one, and a square's own.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PER, blocksIn, blocksOf, boxed } from '../src/drive-app/city/skyline.js';

const near = ( a, b, off = 1e-6 ) => assert.ok( Math.abs( a - b ) <= off, `${ a } is not ${ b }` );
const closed = ring => [ ...ring, ring[ 0 ] ];

test( 'a building\'s box is its own size and way round, and no bigger than its ground', () => {

	const turn = 0.4, c = Math.cos( turn ), s = Math.sin( turn );
	const [ x, y, along, across, turned ] = boxed( closed( [ [ - 20, - 5 ], [ 20, - 5 ], [ 20, 5 ], [ - 20, 5 ] ].map( ( [ u, v ] ) => [ 100 + u * c - v * s, 50 + u * s + v * c ] ) ) );
	near( x, 100 ); near( y, 50 ); near( along, 40 ); near( across, 10 );
	near( Math.sin( 2 * turned ), Math.sin( 2 * turn ) );
	// An L's box covers as much ground as the L does.
	const ell = boxed( closed( [ [ 0, 0 ], [ 40, 0 ], [ 40, 10 ], [ 10, 10 ], [ 10, 40 ], [ 0, 40 ] ] ) );
	near( ell[ 2 ] * ell[ 3 ], 700 );
	assert.equal( boxed( closed( [ [ 0, 0 ], [ 40, 0 ], [ 20, 0 ] ] ) ), null );

} );

// A tile at [ 0, 0 ]: each building [ x, y, size ( tile units ), properties ].
const E = 4096, X = 8192, Y = 8191, of = { lat0: 0, lon0: 0, cos: 1, heightOf: p => p.height };
const layer = list => ( { length: list.length, feature: i => {

	const [ x, y, d, properties ] = list[ i ];
	return { type: 3, extent: E, properties, loadGeometry: () => [ closed( [ [ x, y ], [ x + d, y ], [ x + d, y + d ], [ x, y + d ] ].map( ( [ x, y ] ) => ( { x, y } ) ) ) ] };

} } );
const M = 2 * Math.PI * 6371008.8 / 2 ** 14 / E;

test( 'only what shows from far off is a block, once each', () => {

	const layers = {
		building: layer( [ [ 100, 4000, 40, { height: 60, facade_color: '#102030' } ], [ 200, 4000, 10, { height: 6 } ], [ 300, 4000, 40, { height: 60, has_parts: true } ], [ 400, 4000, 40, { height: 60, is_underground: true } ], [ - 10, 4000, 40, { height: 60 } ] ] ),
		building_part: layer( [ [ 300, 4000, 20, { height: 90 } ] ] ),
	};
	const out = blocksOf( layers, X, Y, { ...of, small: true } );
	assert.equal( out.length, 2 * PER );
	near( out[ 0 ], 120 * M, 0.01 );
	near( out[ 1 ], ( E - 4020 ) * M, 0.5 );
	assert.equal( out[ 5 ], 60 );
	assert.equal( out[ 6 ], 0x102030 );
	assert.equal( out[ PER + 5 ], 90 );
	assert.deepEqual( blocksOf( {}, X, Y, of ), [] );

} );

test( 'a square\'s blocks are those in it, and a tile is read once for all its squares', async () => {

	const layers = { building: layer( [ [ 100, 4000, 40, { height: 60 } ], [ 1500, 4000, 40, { height: 60 } ] ] ) };
	let read = 0;
	const kept = new Map(), tileOf = async ( z, x, y ) => { read ++; return x === X && y === Y ? { layers, bytes: 5 } : null; };
	const one = await blocksIn( { ...of, dx: 300, dy: 300, side: 500 }, tileOf, kept );
	assert.equal( one.blocks.length, PER );
	assert.equal( one.bytes, 5 );
	const before = read, two = await blocksIn( { ...of, dx: 800, dy: 300, side: 500 }, tileOf, kept );
	assert.equal( two.blocks.length, PER );
	assert.equal( two.bytes, 0 );
	assert.equal( read, before );

} );
