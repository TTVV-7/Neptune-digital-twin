// Round fields (src/drive-app/city/round-fields.js): found in a crop map, and drawn as circles.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cropMap } from '../src/drive-app/city/crop-map.js';
import { SIDE } from '../worker/drive/crops.js';
import { FARMS, NORTH, farmId, rowsIn, sow } from '../src/drive-app/city/farm-plan.js';
import { circleOf, edgeBy, fillRounds, findRounds, overRounds, roundRing, roundsFarmed, softenEdges } from '../src/drive-app/city/round-fields.js';

const CORN = 1, WHEAT = 24, GRASS = 176, SIZE = 30;
// A map of 30 m squares: `at( x, y )` in squares says what's grown.
const picture = ( side, at ) => ( { wide: side, high: side, data: Uint8Array.from( { length: side * side }, ( _, i ) => at( i % side, Math.floor( i / side ) ) ) } );
const inside = ( x, y, [ X, Y, R ] ) => Math.hypot( x - X, y - Y ) < R;
const close = ( got, [ X, Y, R ], by = 0.5 ) => got.some( o => Math.hypot( o.x - X, o.y - Y ) < by && Math.abs( o.r - R ) < by );

test( 'circles are found where they are, to a few metres, touching ones and ones in two crops too', () => {

	const four = [ [ 30.3, 30.2, 13.2 ], [ 56.9, 30.4, 13.2 ], [ 30.1, 57, 13.2 ], [ 57.2, 57.1, 13.2 ] ], big = [ 105.4, 45.2, 26.4 ];
	const got = findRounds( picture( 140, ( x, y ) => {

		// (All four in corn, touching; the big one half and half.)
		if ( four.some( one => inside( x, y, one ) ) ) return CORN;
		if ( inside( x, y, big ) ) return x < 104 ? CORN : WHEAT;
		return GRASS;

	} ), SIZE );
	assert.equal( got.length, 5 );
	for ( const one of [ ...four, big ] ) assert.ok( close( got, one ), `${ one }: ${ JSON.stringify( got ) }` );

} );

test( 'square fields, strips and a town\'s specks have none', () => {

	const squares = picture( 140, ( x, y ) => [ CORN, WHEAT, GRASS, 5 ][ ( Math.floor( x / 27 ) * 3 + Math.floor( y / 27 ) * 5 ) % 4 ] );
	assert.deepEqual( findRounds( squares, SIZE ), [] );
	assert.deepEqual( findRounds( picture( 140, ( x, y ) => Math.floor( y / 13 ) % 2 ? CORN : WHEAT ), SIZE ), [] );
	let seed = 7;
	assert.deepEqual( findRounds( picture( 140, () => [ CORN, WHEAT, GRASS, 121, 122 ][ ( seed = seed * 48271 % 2147483647 ) % 5 ] ), SIZE ), [] );

} );

test( 'a field at the picture\'s side is found from the part that shows', () => {

	const got = findRounds( picture( 80, ( x, y ) => inside( x, y, [ 5, 40, 13.3 ] ) ? CORN : GRASS ), SIZE );
	assert.ok( close( got, [ 5, 40, 13.3 ], 0.8 ), JSON.stringify( got ) );

} );

test( 'a round field is filled to its edge, its specks gone and its two crops kept', () => {

	const side = 121, corn = farmId( 'corn' ), grain = farmId( 'grain' ), hay = farmId( 'hay' ), round = { x: 60, y: 60, r: 40 };
	// (Three cells to a square of the map, as it's read; a speck of hay, and a road's gap.)
	const farm = Uint8Array.from( { length: side * side }, ( _, i ) => {

		const x = Math.floor( i % side / 3 ) * 3 + 1, y = Math.floor( i / side / 3 ) * 3 + 1;
		if ( Math.hypot( x - 60, y - 60 ) > 40.5 ) return 0;
		return x === 40 && y === 61 ? hay : x === 70 && y === 40 ? 0 : x < 61 ? corn : grain;

	} );
	const mask = fillRounds( farm, { columns: side, rows: side }, [ round ] );
	for ( let y = 0; y < side; y ++ ) for ( let x = 0; x < side; x ++ ) {

		const off = Math.hypot( x - 60, y - 60 ) - 40, id = farm[ y * side + x ];
		assert.equal( mask[ y * side + x ], off < 0 ? 1 : 0 );
		if ( off >= 0 ) assert.equal( id, 0, `${ x },${ y } is past it` );
		else if ( Math.abs( x - 60 ) > 3 ) assert.equal( id, x < 60 ? corn : grain, `${ x },${ y }` );

	}

} );

test( 'its rows stop at the circle itself, not at the ground\'s squares', () => {

	const side = 101, spacing = 10, R = 397, [ E, N ] = [ 12, - 7 ], corn = farmId( 'corn' );
	const at = i => [ - 500 + i % side * spacing, 500 - Math.floor( i / side ) * spacing ];
	const farm = Uint8Array.from( { length: side * side }, ( _, i ) => { const [ e, n ] = at( i ); return Math.hypot( e - E, n - N ) < R ? corn : 0; } );
	const ground = { columns: side, rows: side, spacing, west: - 500, north: 500, farm, farmTurn: new Uint8Array( side * side ).fill( NORTH ), rounds: [ E, N, R ] };
	const whole = rowsIn( ground, [ - 500, - 500, 500, 500 ] ), far = whole.map( ( { e, n } ) => Math.hypot( e - E, n - N ) );
	assert.ok( Math.max( ...far ) < R );
	// (All the way out to it, whichever way: the furthest one each 3 degrees.)
	const most = new Float64Array( 120 );
	whole.forEach( ( { e, n }, i ) => { const way = Math.floor( ( Math.atan2( n - N, e - E ) / Math.PI / 2 + 0.5 ) * 120 ) % 120; most[ way ] = Math.max( most[ way ], far[ i ] ); } );
	assert.ok( Math.min( ...most ) > R - 4, `${ Math.min( ...most ) }` );
	// (And boxes side by side still share them out.)
	let n = 0;
	for ( let e = - 500; e < 500; e += 50 ) for ( let y = - 500; y < 500; y += 50 ) n += rowsIn( ground, [ e, y, e + 50, y + 50 ] ).length;
	assert.equal( n, whole.length );

} );

test( 'the ground\'s colours cross the edge by how far each point is over it', () => {

	const side = 101, ground = { columns: side, rows: side, spacing: 10, west: - 500, north: 500, rounds: [ 0, 0, 303 ] };
	const list = Float32Array.from( { length: side * side }, ( _, i ) => Math.hypot( i % side * 10 - 500, 500 - Math.floor( i / side ) * 10 ) < 303 ? 1 : 0 );
	softenEdges( ground, [ [ list, 1 ] ] );
	const at = e => list[ 50 * side + 50 + e / 10 ];
	assert.equal( at( 290 ), 1 );
	assert.equal( at( 310 ), 0 );
	assert.ok( Math.abs( at( 300 ) - 0.75 ) < 0.01, `${ at( 300 ) }` );

} );

test( 'by two that touch, a spot goes with the one it is in', () => {

	assert.ok( edgeBy( [ 0, 0, 400, 801, 0, 400 ], 399, 0, 7 ).off < 0 );
	assert.equal( Math.round( edgeBy( [ 0, 0, 400, 801, 0, 400 ], 402, 0, 7 ).e ), - 1 );
	assert.equal( edgeBy( [ 0, 0, 400 ], 380, 0, 7 ), null );

} );

test( 'a field the open map draws round is known, whole or cut by a tile, and others are not', () => {

	const ring = Array.from( { length: 32 }, ( _, k ) => [ 100 + 390 * Math.cos( k * Math.PI / 16 ), - 50 + 390 * Math.sin( k * Math.PI / 16 ) ] );
	const round = roundRing( ring );
	assert.ok( round.whole && Math.abs( round.r - 390 ) < 1 && Math.hypot( round.x - 100, round.y + 50 ) < 1 );
	assert.equal( circleOf( round ).length, 72 );
	// (Cut down its middle by a tile's side: the same circle, and not a whole one.)
	const cut = ring.filter( p => p[ 0 ] < 101 );
	const half = roundRing( [ ...cut, [ 101, cut.at( - 1 )[ 1 ] ], [ 101, cut[ 0 ][ 1 ] ] ] );
	assert.ok( half && ! half.whole && Math.abs( half.r - 390 ) < 5, JSON.stringify( half ) );
	assert.equal( roundRing( [ [ 0, 0 ], [ 400, 0 ], [ 400, 400 ], [ 0, 400 ] ] ), null );
	assert.equal( roundRing( Array.from( { length: 40 }, ( _, k ) => [ 600 * Math.cos( k * Math.PI / 20 ), 300 * Math.sin( k * Math.PI / 20 ) ] ) ), null );

} );

test( 'a crop map\'s round fields come with it, in the grid\'s own cells', async () => {

	// A field 395 m round a spot in Kansas, painted on the map's own squares.
	const lat = 37.8, lon = - 100.85, along = 111320 * Math.cos( lat * Math.PI / 180 ), n = 221, spacing = 10, half = 1100;
	const grid = { columns: n, rows: n, latAt: r => lat + ( half - r * spacing ) / 110990, lonAt: c => lon + ( c * spacing - half ) / along };
	const world = 2 ** 13 * SIDE, tiles = new Map();
	const read = async path => {

		const [ , tx, ty ] = path.split( '/' ).slice( 3 ).map( Number );
		if ( ! tiles.has( path ) ) {

			const points = new Uint8Array( SIDE * SIDE );
			for ( let i = 0; i < points.length; i ++ ) {

				const x = ( tx * SIDE + i % SIDE + 0.5 ) / world, y = ( ty * SIDE + Math.floor( i / SIDE ) + 0.5 ) / world;
				const e = ( x * 360 - 180 - lon ) * along, north = ( Math.atan( Math.sinh( Math.PI * ( 1 - 2 * y ) ) ) * 180 / Math.PI - lat ) * 110990;
				points[ i ] = Math.hypot( e - 200, north - 150 ) < 395 ? CORN : WHEAT;

			}

			const stream = new Blob( [ points ] ).stream().pipeThrough( new CompressionStream( 'deflate' ) );
			tiles.set( path, new Uint8Array( await new Response( stream ).arrayBuffer() ) );

		}

		return tiles.get( path );

	};

	const got = await cropMap( grid, { read } );
	assert.equal( got.rounds.length, 1 );
	const { x, y, r } = got.rounds[ 0 ];
	assert.ok( Math.hypot( x * spacing - half - 200, half - y * spacing - 150 ) < 12, `${ x * spacing - half }, ${ half - y * spacing }` );
	assert.ok( Math.abs( r * spacing - 395 ) < 10, `${ r * spacing }` );
	assert.equal( FARMS[ got.farm[ Math.round( y ) * n + Math.round( x ) ] ].id, 'corn' );
	assert.equal( got.inside.reduce( ( a, b ) => a + b ), got.farm.filter( id => id === farmId( 'corn' ) ).length );
	const farm = new Uint8Array( n * n ), turn = new Uint8Array( n * n );
	sow( farm, turn, got.farm, () => 2 );
	assert.equal( turn[ 0 ], NORTH );

} );

test( 'circles in a desert are seen from what is farmed alone, and a square farm is not one', () => {

	const own = { columns: 221, rows: 221, spacing: 10, west: - 1100, north: 1100 }, spot = i => [ i % 221 * 10 - 1100, 1100 - Math.floor( i / 221 ) * 10 ];
	const got = roundsFarmed( i => { const [ e, n ] = spot( i ); return Math.hypot( e + 300, n - 200 ) < 405; }, own );
	assert.equal( got.length, 1 );
	assert.ok( Math.hypot( got[ 0 ].x * 10 - 1100 + 300, 1100 - got[ 0 ].y * 10 - 200 ) < 8 && Math.abs( got[ 0 ].r * 10 - 405 ) < 8, JSON.stringify( got ) );
	assert.deepEqual( roundsFarmed( i => { const [ e, n ] = spot( i ); return Math.abs( e ) < 400 && Math.abs( n ) < 400; }, own ), [] );
	// (Desert in the middle of farms isn't a field.)
	assert.deepEqual( roundsFarmed( i => { const [ e, n ] = spot( i ); return Math.hypot( e, n ) > 405; }, own ), [] );
	// Its own cells, and the ones just past it with what's beyond.
	let within = 0;
	overRounds( [ - 300, 200, 405 ], own, 30, ( i, off, out ) => {

		const [ e, n ] = spot( i );
		assert.ok( Math.abs( Math.hypot( e + 300, n - 200 ) - 405 - off ) < 1e-6 );
		if ( off < 0 ) within ++;
		else { const [ x, y ] = spot( out ); assert.ok( Math.hypot( x + 300, y - 200 ) > 430 ); }

	} );
	assert.ok( Math.abs( within / ( Math.PI * 40.5 ** 2 ) - 1 ) < 0.02 );

} );
