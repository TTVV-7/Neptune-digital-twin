// npm run test:city-flood: the made-up flood's sums (src/drive-app/city/flood-sim.js) and Richmond's real ground
// (real-ground.js): water runs downhill, a dike holds it till it's over the top, none's made from nothing, and it all goes again.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createFloodSim } from '../src/drive-app/city/flood-sim.js';
import { lumpsNear, realGround } from '../src/drive-app/city/real-ground.js';
import { site } from './site-files.mjs';

const SIDE = 40, WIDE = SIDE * 2 + 1;
// A window of ground, its heights by `at( x, y )` (points from the south-west), sea where that's under -1.
function windowOf( at ) {

	const sim = createFloodSim( SIDE ), heights = new Float32Array( WIDE * WIDE );
	for ( let r = 0; r < WIDE; r ++ ) for ( let c = 0; c < WIDE; c ++ ) heights[ r * WIDE + c ] = at( c, WIDE - 1 - r );
	sim.lay( { heights, columns: WIDE, rows: WIDE, isSea: i => heights[ i ] < - 1 }, 0, WIDE - 1 );
	sim.settle();
	return sim;

}

const on = ( sim, seconds ) => { for ( let t = 0; t < seconds; ) { const dt = sim.longest(); sim.step( dt ); t += dt; } };
const cell = ( c, r ) => r * SIDE + c;

test( 'a flat shore floods to the sea\'s own level, and drains', () => {

	const sim = windowOf( x => x < 11 ? - 4 : 1 );
	sim.level = 3;
	on( sim, 120 );
	assert.ok( sim.depth[ cell( 8, 20 ) ] > 0.3 && sim.depth[ cell( 38, 20 ) ] < 0.5, 'it comes in from the sea' );
	on( sim, 6000 );
	for ( const c of [ 8, 20, 39 ] ) assert.ok( Math.abs( sim.depth[ cell( c, 20 ) ] - 2 ) < 0.05, `${ c }: ${ sim.depth[ cell( c, 20 ) ] }` );
	sim.level = 0;
	on( sim, 8000 );
	assert.ok( sim.depth[ cell( 20, 20 ) ] < 0.3, 'it runs back out' );
	for ( let k = 0; k < 40; k ++ ) sim.soak( 0.05 );
	on( sim, 5 );
	assert.equal( sim.wet, 0 );

} );

test( 'a dike one height wide holds till the sea is over it, slanted or straight', () => {

	for ( const [ name, along ] of [ [ 'straight', ( x, y ) => x ], [ 'slanted', ( x, y ) => Math.round( x + y * 0.4 ) - 14 ] ] ) {

		const sim = windowOf( ( x, y ) => { const d = along( x, y ); return d < 15 ? - 4 : d <= 16 ? 3.5 : 1; } );
		sim.level = 3;
		on( sim, 4000 );
		assert.equal( sim.wet, 0, `${ name }: dry behind it` );
		assert.ok( sim.surface( cell( 30, 20 ) ) < 1 && sim.surface( cell( 12, 20 ) ) < 3, `${ name }: and none drawn` );
		sim.level = 4.2;
		on( sim, 4000 );
		assert.ok( sim.depth[ cell( 35, 20 ) ] > 1, `${ name }: over the top` );

	}

} );

test( 'none is made or lost on land', () => {

	const sim = windowOf( ( x, y ) => 5 + Math.sin( x / 5 ) * 2 + Math.cos( y / 7 ) * 2 );
	assert.ok( sim.inland, 'no sea: it rises from the lowest spots' );
	sim.sea.fill( 0 );
	for ( let i = 0; i < SIDE * 8; i ++ ) sim.depth[ i + SIDE * 16 ] = 1.5;
	const all = () => sim.depth.reduce( ( a, b ) => a + b, 0 ), before = all();
	on( sim, 3000 );
	assert.ok( Math.abs( all() - before ) / before < 1e-3, `${ before } -> ${ all() }` );
	assert.ok( sim.depth.every( d => d >= 0 && d < 10 ) );

} );

test( 'buildings slow it, ground not there yet stops it, and the window moves with its water', () => {

	const open = windowOf( x => x < 11 ? - 4 : 1 ), built = windowOf( x => x < 11 ? - 4 : 1 );
	for ( let r = 0; r < SIDE; r ++ ) built.look( r, c => c > 12 && c < 25 );
	for ( const sim of [ open, built ] ) { sim.level = 3; on( sim, 500 ); }
	assert.ok( built.depth[ cell( 30, 20 ) ] < open.depth[ cell( 30, 20 ) ] * 0.7, `${ built.depth[ cell( 30, 20 ) ] } < ${ open.depth[ cell( 30, 20 ) ] }` );
	const was = open.depth[ cell( 25, 20 ) ];
	open.shift( 5, - 3 );
	open.settle();
	assert.equal( open.depth[ cell( 20, 23 ) ], was );
	assert.equal( open.known[ cell( 37, 20 ) ], 0 );
	on( open, 200 );
	assert.equal( open.depth[ cell( 37, 20 ) ], 0 );

} );

test( 'Metro Vancouver\'s ground is its lidar\'s: Richmond about a metre and a half up, eased into the tiles\' at the box\'s edge', async () => {

	const real = realGround( 'vancouver', site ), across = lon => Math.floor( ( lon + 180 ) / 360 * 16384 ), down = lat => Math.floor( ( 1 - Math.asinh( Math.tan( lat * Math.PI / 180 ) ) / Math.PI ) / 2 * 16384 );
	const at = async ( lat, lon, h ) => { await real.add( [ [ 14, across( lon ), down( lat ) ] ] ); return real.at( lat, lon, h ); };
	const middle = await at( 49.1666, - 123.1336, 6.2 );
	assert.ok( middle > 0.6 && middle < 3, `${ middle }` );
	// (And the files at half the detail beside them: a wharf in North Vancouver, downtown and Burnaby Mountain.)
	for ( const [ lat, lon, low, high ] of [ [ 49.3058, - 123.052, 3, 6 ], [ 49.2828, - 123.1207, 28, 38 ], [ 49.278, - 122.918, 320, 360 ] ] ) { const h = await at( lat, lon, 99 ); assert.ok( h > low && h < high, `${ lat }, ${ lon }: ${ h }` ); }
	// (No step where the two sorts of file meet, nor at the box's edge.)
	for ( let i = 0; i < 40; i ++ ) { const lat = 49.2105 + Math.floor( i / 10 ) * 0.0002, lon = - 123.215 + ( i % 10 ) * 0.029, a = await at( lat, lon, 0 ), b = await at( lat + 0.0002, lon, 0 ); assert.ok( Math.abs( a - b ) < 12, `${ lat }, ${ lon }: ${ a } and ${ b }` ); }
	const edge = await at( 49.25, - 122.7001, 9 );
	assert.ok( Math.abs( edge - 9 ) < 0.3, `${ edge }` );
	assert.equal( realGround( 'nyc', site ).at( 40.7, - 74, 3 ), 3 );

} );

test( 'a hill the elevation has over level streets is taken away, and the ground round it is left as it was', () => {

	assert.equal( lumpsNear( 49.28, - 123.12 ), null );
	const lump = lumpsNear( 40.7058, - 74.0145 );
	assert.ok( lump( 40.7058, - 74.0151, 36 ) <= 3.4 );
	assert.ok( lump( 40.7058, - 74.0145, 27 ) < 8 );
	assert.equal( lump( 40.7058, - 74.0151, 2.6 ), 2.6 );
	assert.equal( lump( 40.7075, - 74.0115, 9.5 ), 9.5 );

} );
