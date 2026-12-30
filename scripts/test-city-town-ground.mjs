import { test } from 'node:test';
import assert from 'node:assert/strict';
import { evened, sunk } from '../src/drive-app/city/place.js';
import { townGround } from '../src/drive-app/city/town-ground.js';

const half = 500, spacing = 10, columns = 101, rows = 101;
const house = ( x, y, w = 30, h = 30 ) => [ [ x, y ], [ x + w, y ], [ x + w, y + h ], [ x, y + h ] ];
// Blocks of houses over the ground, but for where `open` says.
const blocks = ( open = () => false ) => { const all = []; for ( let x = - 900; x < 900; x += 60 ) for ( let y = - 900; y < 900; y += 60 ) if ( ! open( x, y ) ) all.push( house( x, y ) ); return all; };
// (A radar's roofs: a lump of 0 to 12 m every 70 m or so.)
const roofs = ( x, y ) => 6 + 6 * Math.sin( x / 23 ) * Math.cos( y / 29 );
const at = ( out, x, y ) => out[ Math.round( ( half - y ) / spacing ) * columns + Math.round( ( x + half ) / spacing ) ];
const ground = ( land, built, more = {} ) => townGround( {
	columns, rows, spacing, half, evened, built, known: [ - 900, - 900, 900, 900 ], wet: () => false,
	heightAt: ( c, r ) => land( c * spacing - half, half - r * spacing ), ...more,
} );
const steepest = out => { let most = 0; for ( let i = 0; i < out.length; i ++ ) if ( i % columns ) most = Math.max( most, Math.abs( out[ i ] - out[ i - 1 ] ) / spacing ); return most; };

test( 'A flat town is flat, whatever roofs the height map has', () => {

	const out = ground( ( x, y ) => 5 + roofs( x, y ), blocks() );
	assert.ok( steepest( out ) < 0.02, `steepest ${ steepest( out ) }` );

} );

test( 'Out of town the land is as it came', () => {

	const land = ( x, y ) => 5 + roofs( x, y );
	assert.equal( ground( land, [] ), null );
	const out = ground( land, blocks( x => x > - 200 ) );
	assert.ok( Math.abs( at( out, 300, 100 ) - land( 300, 100 ) ) < 0.01 );

} );

test( 'A street up a real hill stays as steep', () => {

	const out = ground( x => 200 + x * 0.15, blocks() );
	assert.ok( Math.abs( at( out, 100, 0 ) - at( out, - 100, 0 ) - 30 ) < 0.5 );

} );

test( 'A bare rock in the middle of a town still stands', () => {

	const rock = ( x, y ) => 40 * Math.max( 0, 1 - Math.max( 0, Math.hypot( x, y ) - 60 ) / 50 );
	const out = ground( ( x, y ) => 5 + rock( x, y ), blocks( ( x, y ) => Math.hypot( x + 15, y + 15 ) < 130 ) );
	assert.ok( at( out, 0, 0 ) > 40, `${ at( out, 0, 0 ) }` );

} );

test( 'Two squares side by side agree along the edge they share', () => {

	const land = ( x, y ) => 5 + roofs( x, y ), all = blocks();
	const west = ground( land, all ), east = ground( ( x, y ) => land( x + 1000, y ), all.map( ring => ring.map( ( [ x, y ] ) => [ x - 1000, y ] ) ), { known: [ - 1900, - 900, - 100, 900 ] } );
	for ( let y = - 400; y <= 400; y += 50 ) assert.ok( Math.abs( at( west, 500, y ) - at( east, - 500, y ) ) < 0.6, `${ y }` );

} );

test( 'Past its edge a square has the ground as the next one has it, without the roofs', () => {

	const land = ( x, y ) => 5 + roofs( x, y ), all = blocks();
	let past = null, cells = 0;
	ground( land, all, { past: ( height, out ) => { past = height; cells = out; } } );
	const east = ground( ( x, y ) => land( x + 1000, y ), all.map( ring => ring.map( ( [ x, y ] ) => [ x - 1000, y ] ) ), { known: [ - 1900, - 900, - 100, 900 ] } );
	assert.ok( cells * spacing > 200, `${ cells } cells` );
	for ( let out = 20; out <= 100; out += 20 ) for ( let y = - 300; y <= 300; y += 60 ) {

		const h = past( ( 1000 + out ) / spacing, ( 500 - y ) / spacing );
		assert.ok( Math.abs( h - at( east, - 500 + out, y ) ) < 0.8, `${ out } m out: ${ h }, the next square's ${ at( east, - 500 + out, y ) }` );

	}

} );

test( 'a stream between towers comes down to its banks, and the sea and low water stay', () => {

	const n = 21, i = ( c, r ) => r * n + c, h = new Float32Array( n * n ).fill( 5 ), lake = new Set(), sea = new Set();
	for ( let c = 0; c < n; c ++ ) { lake.add( i( c, 10 ) ); h[ i( c, 10 ) ] = 30; }
	lake.add( i( 5, 3 ) ); h[ i( 5, 3 ) ] = 2;
	sea.add( i( 15, 3 ) ); h[ i( 15, 3 ) ] = 9;
	sunk( h, { columns: n, rows: n, water: k => lake.has( k ), wet: k => lake.has( k ) || sea.has( k ) } );
	for ( let c = 0; c < n; c ++ ) assert.equal( h[ i( c, 10 ) ], 5 );
	assert.equal( h[ i( 5, 3 ) ], 2 );
	assert.equal( h[ i( 15, 3 ) ], 9 );

} );
