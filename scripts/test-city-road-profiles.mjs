// The streets' own smooth heights (src/drive-app/city/road-profiles.js), and the land brought to them.
import test from 'node:test';
import assert from 'node:assert/strict';
import { bedHeight, bedsOf, roadProfiles } from '../src/drive-app/city/road-profiles.js';
import { groundHeight, landHeight } from '../src/drive-app/city/build.js';

const half = 300, spacing = 10, columns = 61, rows = 61;
// A steep hillside, as rough as an open height map has it: some metres up or down every 30 m or so.
const rough = ( x, y ) => 100 + x * 0.5 + 3 * Math.sin( x / 9 ) * Math.cos( y / 11 ) + 2 * Math.sin( y / 6 );
const landOf = high => Float32Array.from( { length: columns * rows }, ( _, i ) => high( - half + i % columns * spacing, half - Math.floor( i / columns ) * spacing ) );
const jolt = ( line, at ) => {

	// (As a car at 20 m/s feels it, m/s2 up or down: the worst along the line.)
	let most = 0;
	for ( let i = 1; i < line.length; i ++ ) {

		const [ ax, ay ] = line[ i - 1 ], [ bx, by ] = line[ i ], long = Math.hypot( bx - ax, by - ay ), ux = ( bx - ax ) / long, uy = ( by - ay ) / long;
		for ( let d = 5; d < long - 5; d += 1 ) { const h = o => at( ax + ux * ( d + o ), ay + uy * ( d + o ) ); most = Math.max( most, Math.abs( h( - 5 ) - 2 * h( 0 ) + h( 5 ) ) / 25 * 400 ); }

	}

	return most;

};
const lay = ( lines, high, wide = 3 ) => {

	const heights = landOf( high ), grid = { heights, columns, rows, spacing, west: - half, north: half, kinds: new Uint8Array( columns * rows ) };
	const was = heights.slice(), before = ( x, y ) => landHeight( { ...grid, heights: was }, x, y );
	const streets = lines.map( ( line, id ) => ( { id, line, wide } ) ), profiles = roadProfiles( streets, before, half );
	const beds = bedsOf( streets.map( one => ( { ...one, profile: profiles.get( one.id ) } ) ), { heights, columns, rows, spacing, half, still: () => false } );
	return { ground: { ...grid, ...( beds.length ? { beds } : {} ) }, before, beds, profiles };

};

test( 'a mountain road loses its jolts and keeps its climb', () => {

	const line = [ [ 20, - 270 ], [ 60, 0 ], [ 20, 270 ] ], { ground, before } = lay( [ line ], rough );
	const inside = [ [ 24, - 243 ], [ 60, 0 ], [ 24, 243 ] ];
	assert.ok( jolt( inside, before ) > 8, `${ jolt( inside, before ) }` );
	assert.ok( jolt( inside, ( x, y ) => groundHeight( ground, x, y ) ) < 1.5, `${ jolt( inside, ( x, y ) => groundHeight( ground, x, y ) ) }` );
	assert.ok( groundHeight( ground, 60, 0 ) - groundHeight( ground, 20, - 270 ) > 12 );

} );

test( 'it is level across, with no land over it', () => {

	const { ground } = lay( [ [ [ 20, - 270 ], [ 60, 0 ], [ 20, 270 ] ] ], rough );
	for ( let y = - 240; y <= 240; y += 7 ) {

		const x = 60 - Math.abs( y ) * 40 / 270, middle = groundHeight( ground, x, y );
		for ( const o of [ - 2.8, 2.8 ] ) { assert.ok( Math.abs( groundHeight( ground, x + o, y ) - middle ) < 0.15 ); assert.ok( landHeight( ground, x + o, y ) < middle + 0.15, `${ landHeight( ground, x + o, y ) - middle } at ${ y }` ); }

	}

} );

test( 'beside it the bank comes down to the land, with no step', () => {

	const { ground } = lay( [ [ [ 20, - 270 ], [ 60, 0 ], [ 20, 270 ] ] ], rough );
	for ( let y = - 200; y <= 200; y += 13 ) for ( let o = 3.4, last = null; o < 14; o += 0.1 ) { const h = groundHeight( ground, 60 - Math.abs( y ) * 40 / 270 - o, y ); if ( last !== null ) assert.ok( Math.abs( h - last ) < 0.35, `${ h - last } at ${ y }, ${ o }` ); last = h; }
	assert.equal( groundHeight( ground, - 200, 0 ), landHeight( ground, - 200, 0 ) );

} );

test( 'a flat town stays as it is', () => {

	const flat = ( x, y ) => 20 + x * 0.01, { ground, beds } = lay( [ [ [ - 270, 0 ], [ 270, 0 ] ], [ [ 0, - 270 ], [ 0, 0 ], [ 0, 270 ] ] ], flat );
	assert.equal( beds.length, 0 );
	for ( const x of [ - 200, 3, 150 ] ) assert.ok( Math.abs( groundHeight( ground, x, 1 ) - flat( x ) ) < 0.08, `${ groundHeight( ground, x, 1 ) - flat( x ) } at ${ x }` );

} );

test( 'streets meet at one height, a side road the map leaves a little short too', () => {

	const { profiles, ground } = lay( [ [ [ 0, - 270 ], [ 0, 270 ] ], [ [ 1, 40 ], [ 200, 60 ] ], [ [ 0, 270 ], [ 0, 280 ] ] ], rough );
	assert.ok( Math.abs( profiles.get( 1 )( 0 ) - profiles.get( 0 )( 310 ) ) < 0.15 );
	assert.ok( Math.abs( groundHeight( ground, 0, 40 ) - profiles.get( 0 )( 310 ) ) < 0.2 );

} );

test( 'by the edge of the square it keeps the land\'s height, so the next one\'s road meets it', () => {

	const { profiles, before } = lay( [ [ [ 0, - 300 ], [ 0, 300 ] ] ], rough );
	assert.ok( Math.abs( profiles.get( 0 )( 0 ) - before( 0, - 300 ) ) < 0.01 );
	assert.ok( Math.abs( profiles.get( 0 )( 600 ) - before( 0, 300 ) ) < 0.01 );

} );

test( 'no beds, no change', () => assert.equal( bedHeight( [ 0, 0, 0, 500, 100, 0, 500, 30 ], 400, 400, 7 ), 7 ) );
