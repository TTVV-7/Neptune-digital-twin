// npm run test:bare-ground: the bare ground under heights read from the top of the map
// (src/bare-ground.js), on made-up grids. A building on flat ground is taken away; a 10 % slope, a
// gentle hill, a cliff and an embankment are kept; flat ground is as read; gaps are filled; and it
// takes a few milliseconds on the largest grid an underlay reads.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { bareGround, fillGaps } from '../src/bare-ground.js';

// A grid of heights f( x, z ) (m) over w × d m, its nodes c m apart.
function grid( w, d, c, f ) {

	const nx = Math.round( w / c ) + 1, nz = Math.round( d / c ) + 1;
	const h = new Float64Array( nx * nz );
	for ( let j = 0; j < nz; j ++ ) for ( let i = 0; i < nx; i ++ ) h[ j * nx + i ] = f( i * c, j * c );
	return { h, nx, nz, c, at: ( x, z ) => Math.round( z / c ) * nx + Math.round( x / c ) };

}

const worst = ( a, b, where = () => true, g ) => {

	let most = 0;
	for ( let k = 0; k < a.length; k ++ ) if ( where( k % g.nx * g.c, Math.floor( k / g.nx ) * g.c ) ) most = Math.max( most, Math.abs( a[ k ] - b[ k ] ) );
	return most;

};

test( 'flat ground is as read, to the millimetre', () => {

	for ( const c of [ 2, 4.5 ] ) {

		const g = grid( 200, 150, c, () => 12.3 );
		const out = bareGround( g.h, g.nx, g.nz, c, c );
		assert.equal( out.length, g.h.length );
		assert.ok( worst( out, g.h, undefined, g ) < 1e-9 );
		assert.equal( out.offGround.some( Boolean ), false );

	}

} );

test( 'a 30 × 20 m building 15 m tall on flat ground is taken away', () => {

	for ( const c of [ 2, 3, 4.5 ] ) {

		const inside = ( x, z ) => x >= 85 && x <= 115 && z >= 70 && z <= 90;
		const g = grid( 200, 160, c, ( x, z ) => inside( x, z ) ? 20 : 5 );
		const out = bareGround( g.h, g.nx, g.nz, c, c );
		for ( let k = 0; k < out.length; k ++ ) assert.ok( Math.abs( out[ k ] - 5 ) < 0.25, `at ${ k } (${ c } m): ${ out[ k ] }` );

	}

} );

test( 'a conveyor, a stack and a tank on a 10 % slope are taken away; the slope is kept', () => {

	const c = 2;
	const ground = ( x, z ) => 0.1 * x + 0.02 * z;
	const things = ( x, z ) => {

		if ( z >= 60 && z <= 63 && x >= 20 && x <= 180 ) return 8; // a conveyor, 3 m wide
		if ( Math.hypot( x - 50, z - 120 ) <= 2 ) return 40; // a stack
		if ( Math.hypot( x - 140, z - 120 ) <= 15 ) return 12; // a tank 30 m across
		return 0;

	};

	const g = grid( 200, 160, c, ( x, z ) => ground( x, z ) + things( x, z ) );
	const truth = grid( 200, 160, c, ground );
	const out = bareGround( g.h, g.nx, g.nz, c, c );
	assert.ok( worst( out, truth.h, undefined, g ) < 0.35, `${ worst( out, truth.h, undefined, g ) }` );
	// Away from them, the slope exactly as read.
	const clear = ( x, z ) => things( x, z ) === 0 && ( z < 54 || z > 69 ) && Math.hypot( x - 50, z - 120 ) > 8 && Math.hypot( x - 140, z - 120 ) > 21;
	assert.ok( worst( out, truth.h, clear, g ) < 1e-9 );

} );

test( 'a 10 % slope and a gentle hill are kept as read', () => {

	for ( const c of [ 2, 4.5 ] ) {

		const slope = grid( 300, 200, c, x => 0.1 * x );
		assert.ok( worst( bareGround( slope.h, slope.nx, slope.nz, c, c ), slope.h, undefined, slope ) < 1e-9 );
		const hill = grid( 300, 300, c, ( x, z ) => 8 * Math.exp( - ( ( x - 150 ) ** 2 + ( z - 150 ) ** 2 ) / ( 2 * 50 ** 2 ) ) );
		assert.ok( worst( bareGround( hill.h, hill.nx, hill.nz, c, c ), hill.h, undefined, hill ) < 1e-9 );
		// A steeper knoll, 6 m over 40 m across: kept to within a little.
		const knoll = grid( 200, 200, c, ( x, z ) => 6 * Math.exp( - ( ( x - 100 ) ** 2 + ( z - 100 ) ** 2 ) / ( 2 * 12 ** 2 ) ) );
		assert.ok( worst( bareGround( knoll.h, knoll.nx, knoll.nz, c, c ), knoll.h, undefined, knoll ) < 0.5 );

	}

} );

test( 'a cliff, a cut slope and an embankment are kept', () => {

	const c = 2;
	// A cliff 10 m high across the grid, the top 100 m wide.
	const cliff = grid( 200, 160, c, x => x >= 100 ? 10 : 0 );
	assert.ok( worst( bareGround( cliff.h, cliff.nx, cliff.nz, c, c ), cliff.h, undefined, cliff ) < 1e-9 );
	// A cut slope at 1:1, 12 m high.
	const cut = grid( 200, 160, c, x => Math.max( 0, Math.min( 12, x - 90 ) ) );
	assert.ok( worst( bareGround( cut.h, cut.nx, cut.nz, c, c ), cut.h, undefined, cut ) < 1e-9 );
	// A road on an embankment 4 m high, 12 m wide on top, its sides at 1:2: kept within half a metre.
	const bank = grid( 200, 160, c, x => Math.max( 0, Math.min( 4, 4 - ( Math.abs( x - 100 ) - 6 ) / 2 ) ) );
	const out = bareGround( bank.h, bank.nx, bank.nz, c, c );
	assert.ok( worst( out, bank.h, undefined, bank ) < 0.5, `${ worst( out, bank.h, undefined, bank ) }` );

} );

test( 'gaps (NaN) are filled; nothing read is null', () => {

	const c = 2;
	const g = grid( 100, 80, c, x => 0.05 * x );
	const holed = Float64Array.from( g.h );
	for ( let k = 0; k < holed.length; k += 7 ) holed[ k ] = NaN;
	const out = bareGround( holed, g.nx, g.nz, c, c );
	assert.ok( out.every( Number.isFinite ) );
	assert.ok( worst( out, g.h, undefined, g ) < 0.2 );
	assert.equal( bareGround( new Float64Array( 16 ).fill( NaN ), 4, 4, 2, 2 ), null );
	assert.equal( fillGaps( [ NaN, NaN ], 2, 1 ), null );
	assert.deepEqual( fillGaps( [ 1, NaN, 3 ], 3, 1 ), [ 1, 2, 3 ] );
	// A building with gaps in its roof: still taken away.
	const b = grid( 200, 160, c, ( x, z ) => x >= 85 && x <= 115 && z >= 70 && z <= 90 ? ( ( x + z ) % 6 === 0 ? NaN : 20 ) : 5 );
	const bare = bareGround( b.h, b.nx, b.nz, c, c );
	assert.ok( bare.every( v => Math.abs( v - 5 ) < 0.25 ) );

} );

test( 'unequal cells, tiny grids, and fast enough on the largest grid read', () => {

	const g = grid( 300, 120, 1, ( x, z ) => x >= 140 && x <= 170 && z >= 50 && z <= 70 ? 15 : 0 );
	// Read every 3 m across and 1.5 m down.
	const nx = 101, nz = 81;
	const h = new Float64Array( nx * nz );
	for ( let j = 0; j < nz; j ++ ) for ( let i = 0; i < nx; i ++ ) h[ j * nx + i ] = g.h[ g.at( i * 3, j * 1.5 ) ];
	assert.ok( bareGround( h, nx, nz, 3, 1.5 ).every( v => Math.abs( v ) < 0.25 ) );
	assert.deepEqual( Array.from( bareGround( [ 1, 2, 3, 4 ], 2, 2, 5, 5 ) ), [ 1, 2, 3, 4 ] );
	const big = grid( 500, 500, 500 / 111, ( x, z ) => 0.05 * x + ( Math.hypot( x - 250, z - 250 ) < 20 ? 18 : 0 ) );
	const start = performance.now();
	bareGround( big.h, big.nx, big.nz, big.c, big.c );
	const took = performance.now() - start;
	assert.ok( took < 250, `${ took } ms` );

} );
