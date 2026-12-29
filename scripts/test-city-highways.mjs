// City Drive's highways and overpasses: npm run test:city-highways
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { besideHighway, edgeScraps, highwayGrid, highwayProfiles, highwayWidth, laneKept, layout } from '../src/drive-app/city/highways.js';
import { CLEAR, deckHeights } from '../src/drive-app/city/decks.js';
import { fits } from '../src/drive-app/city/place.js';
import { readFileSync } from 'node:fs';
import { buildNet } from '../src/drive-app/city/roadnet.js';
import { groundLook, streetField } from '../src/drive-app/city/pavement.js';

const dm = line => line.flatMap( p => p.map( v => Math.round( v * 10 ) ) );
const way = ( line, more = {} ) => ( { line, deck: false, level: 0, path: false, rail: false, width: 11, rise: 0, ...more } );

test( 'a highway has whole lanes between its edge lines, with a shoulder outside each', () => {

	for ( const [ width, count ] of [ [ 14, 3 ], [ 10.8, 2 ], [ 7, 1 ] ] ) {

		const { lanes, edges, dashes } = layout( width );
		assert.equal( lanes.length, count );
		assert.equal( dashes.length, count - 1 );
		assert.ok( edges[ 0 ] >= - width / 2 + 0.6 && edges[ 1 ] <= width / 2 - 1.2, `shoulders at ${ width } m` );
		const each = ( edges[ 1 ] - edges[ 0 ] ) / count;
		assert.ok( each >= 3.4 && each <= 4.1, `${ each } m a lane` );

	}

	assert.equal( layout( highwayWidth( 49.33, - 123.07 ) ).lanes.length, 2, 'the Upper Levels Highway' );
	assert.equal( layout( highwayWidth( 34.05, - 118.25 ) ).lanes.length, 3 );

} );

test( 'a highway never narrows to a lane beside a building, nor asks for sidewalks', () => {

	assert.equal( fits( { mapped: 14, free: 9, highway: 1 } ), 14 );
	assert.equal( fits( { mapped: 14, free: 2, highway: 1 } ), 6 );
	assert.ok( fits( { mapped: 14, free: 9 } ) < 14, 'a street does' );

} );

test( 'an overpass climbs evenly, runs level over what it crosses, and clears it', () => {

	// A divided highway under a street 60 m of bridge long, on flat ground.
	const ways = [
		way( [ [ - 200, 8 ], [ 200, 8 ] ] ), way( [ [ 200, - 8 ], [ - 200, - 8 ] ] ),
		way( [ [ 0, - 160 ], [ 0, - 30 ] ] ), way( [ [ 0, - 30 ], [ 0, 30 ] ], { deck: true, level: 1 } ), way( [ [ 0, 30 ], [ 0, 160 ] ] ),
	];
	const { heights } = deckHeights( ways, { ground: () => 10 } );
	const points = [ 2, 3, 4 ].flatMap( id => heights[ id ].line.map( ( [ , y ], i ) => [ y, heights[ id ].y[ i ] ] ) ).sort( ( a, b ) => a[ 0 ] - b[ 0 ] ).filter( ( p, i, all ) => ! i || p[ 0 ] - all[ i - 1 ][ 0 ] > 0.5 );
	const at = y => { const i = Math.max( 1, points.findIndex( p => p[ 0 ] >= y ) ), [ a, b ] = [ points[ i - 1 ], points[ i ] ]; return a[ 1 ] + ( b[ 1 ] - a[ 1 ] ) * ( y - a[ 0 ] ) / ( b[ 0 ] - a[ 0 ] ); };
	for ( const y of [ - 8, 8 ] ) assert.ok( at( y ) >= 10 + CLEAR - 0.1, `clears it at ${ y }: ${ at( y ) }` );
	assert.ok( Math.max( ...points.map( p => p[ 1 ] ) ) < 10 + CLEAR + 1.2, 'no higher than it need be' );
	// One hump at most, and no kinks: the slope never changes by more than 4% from one point to the next.
	const slopes = points.slice( 1 ).map( ( p, i ) => ( p[ 1 ] - points[ i ][ 1 ] ) / ( p[ 0 ] - points[ i ][ 0 ] ) );
	assert.ok( slopes.every( s => Math.abs( s ) < 0.1 ) );
	for ( let i = 1; i < slopes.length; i ++ ) assert.ok( Math.abs( slopes[ i ] - slopes[ i - 1 ] ) < 0.04, `a kink at ${ points[ i ][ 0 ] }: ${ slopes[ i - 1 ].toFixed( 3 ) } to ${ slopes[ i ].toFixed( 3 ) }` );
	assert.equal( slopes.filter( ( s, i ) => i && s > 0.004 && slopes[ i - 1 ] < - 0.004 ).length, 0, 'never down and up again' );

} );

test( 'a long bridge over water keeps its own shape', () => {

	const ways = [ way( [ [ 0, - 200 ], [ 0, 0 ] ] ), way( [ [ 0, 0 ], [ 0, 600 ] ], { deck: true, level: 1 } ), way( [ [ 0, 600 ], [ 0, 800 ] ] ) ];
	const { heights } = deckHeights( ways, { ground: ( x, y ) => ( y > 20 && y < 580 ? 0 : 4 ), wet: ( x, y ) => y > 20 && y < 580 } );
	assert.ok( Math.max( ...heights[ 1 ].y ) > 12 );

} );

test( 'a highway is cut smooth through bumpy ground, and lower where a street goes over', () => {

	const bumpy = x => 20 + 1.5 * Math.sin( x / 9 ), roads = [ { id: 1, line: [ [ 0, 0 ], [ 200, 0 ] ] }, { id: 2, line: [ [ 200, 0 ], [ 400, 0 ] ] } ];
	const flat = highwayProfiles( roads, bumpy ), cut = highwayProfiles( roads, () => 20, [ { x: 200, y: 0, short: 2 } ] );
	const steps = Array.from( { length: 18 }, ( _, i ) => Math.abs( flat.get( 1 )( i * 8 + 48 ) - flat.get( 1 )( i * 8 + 40 ) ) );
	assert.ok( Math.max( ...steps ) < 0.4, `${ Math.max( ...steps ) } m in 8` );
	assert.ok( Math.abs( flat.get( 1 )( 200 ) - flat.get( 2 )( 0 ) ) < 0.01, 'one height where two pieces meet' );
	assert.ok( cut.get( 1 )( 200 ) < 18.6 && cut.get( 1 )( 40 ) > 19.7 );

} );

const pair = [ [ dm( [ [ 0, 8 ], [ 300, 8 ] ] ).reverse().reduce( ( out, v, i, all ) => ( i % 2 ? out : [ ...out, all[ i + 1 ], v ] ), [] ), 11, 'major', null, null, 0, 0, 1 ], [ dm( [ [ 0, - 8 ], [ 300, - 8 ] ] ), 11, 'major', null, null, 0, 0, 1 ] ];

test( 'one barrier between two carriageways, and a rail only where the ground falls away', () => {

	const grid = highwayGrid( pair, () => 10 ), made = pair.map( ( [ line, width ], road ) => besideHighway( { points: [ 0, 2 ].map( k => [ line[ k ] / 10, line[ k + 1 ] / 10, 10 ] ), half: width / 2, kind: 1, road }, { grid, ground: ( x, y ) => ( y < - 14 && x > 100 && x < 200 ? 5 : 9.8 ), street: () => false } ) );
	assert.equal( made.reduce( ( sum, m ) => sum + m.barriers.length, 0 ), 1 );
	for ( const [ , y ] of made[ 0 ].barriers[ 0 ] ) assert.ok( Math.abs( y ) < 0.1, 'halfway between' );
	const rails = made.flatMap( m => m.rails );
	assert.equal( rails.length, 1 );
	for ( const [ x, y ] of rails[ 0 ] ) assert.ok( x > 90 && x < 210 && y < - 13.5 && y > - 14.5 );

} );

test( 'where they drive on the left the barrier is still between the two, not outside them', () => {

	// (The same two, each going the other way.)
	const back = pair.map( ( [ line, ...rest ] ) => [ [ line[ 2 ], line[ 3 ], line[ 0 ], line[ 1 ] ], ...rest ] ), grid = highwayGrid( back, () => 10 );
	const made = hand => back.map( ( [ line, width ], road ) => besideHighway( { points: [ 0, 2 ].map( k => [ line[ k ] / 10, line[ k + 1 ] / 10, 10 ] ), half: width / 2, kind: 1, road }, { grid, hand, ground: ( x, y ) => ( y < - 14 && x > 100 && x < 200 ? 5 : 9.8 ), street: () => false } ) );
	const left = made( - 1 ), runs = left.flatMap( m => m.barriers );
	assert.equal( runs.length, 1 );
	for ( const [ , y ] of runs[ 0 ] ) assert.ok( Math.abs( y ) < 0.1, 'halfway between' );
	assert.equal( left.flatMap( m => m.rails ).length, 1 );
	assert.equal( made( 1 ).flatMap( m => m.barriers ).length, 0 );

} );

test( 'the traffic keeps to the painted lanes, and never stops where a slip road joins', () => {

	const slip = [ dm( [ [ 150, - 8 ], [ 200, - 14 ], [ 260, - 40 ] ] ), 7, 'major', null, null, 0, 0, 2 ];
	const main = [ [ dm( [ [ 0, - 8 ], [ 150, - 8 ] ] ), 11, 'major', null, null, 0, 0, 1 ], [ dm( [ [ 150, - 8 ], [ 300, - 8 ] ] ), 11, 'major', null, null, 0, 0, 1 ] ];
	const roads = [ ...main, slip ], net = buildNet( { roads, graded: true, lanes: Object.fromEntries( roads.map( ( [ line ] ) => [ line.slice( 0, 4 ).join(), [ 0, 0, 0, 16 ] ] ) ) } );
	assert.deepEqual( net.edges[ 0 ].lanes[ 0 ], layout( 11 ).lanes );
	assert.equal( net.edges[ 2 ].lanes[ 0 ].length, 1 );
	assert.ok( net.junctions.length && net.junctions.every( j => j.approaches.every( a => a.rule === 'go' ) ) );

} );

test( 'two carriageways that run together: each paints only the lanes nearer its own middle', () => {

	// 14 m wide each, their middles 8 m apart.
	const grid = highwayGrid( [ [ dm( [ [ 0, 0 ], [ 100, 0 ] ] ), 14, 'major', null, null, 0, 0, 1 ], [ dm( [ [ 0, 8 ], [ 100, 8 ] ] ), 14, 'major', null, null, 0, 0, 1 ] ], () => 0 );
	const kept = off => laneKept( off, 1, 0, grid.at( 50, off, 0 ) );
	assert.equal( kept( - 2 ), true );
	assert.equal( kept( 1.7 ), true );
	assert.equal( kept( 5 ), false, 'over the other one' );
	// Each has a line 2.5 m left of its middle, and here the two lie side by side: only the first road's is painted.
	const beside = road => [ { road, kind: 1, off: 2.5, half: 7, ux: 1, uy: 0, up: 0 } ];
	assert.equal( laneKept( 2.5, 1, 0, beside( 0 ), 1 ), false );
	assert.equal( laneKept( 2.5, 1, 0, beside( 2 ), 1 ), true );
	assert.equal( laneKept( 5, 1, 0, [] ), true, 'nothing there' );
	assert.equal( laneKept( 5, 0, 1, grid.at( 50, 5, 0 ) ), true, 'one that crosses is no matter' );

} );

test( 'no scrap of an edge line is left between two joins', () => {

	const line = ( ...runs ) => runs.flatMap( ( [ many, lost ] ) => Array( many ).fill( lost ) );
	assert.deepEqual( edgeScraps( line( [ 20, true ], [ 6, false ], [ 20, true ] ) ), [ [ 20, 26 ] ] );
	assert.deepEqual( edgeScraps( line( [ 20, true ], [ 40, false ], [ 5, true ] ) ), [] );
	assert.deepEqual( edgeScraps( line( [ 60, false ] ) ), [] );
	assert.deepEqual( edgeScraps( line( [ 8, false ] ) ), [], 'a short piece of a longer road' );

} );

test( 'a bank by a town street is grass all along, or a wall all along if it is steeper than soil stands', () => {

	// A street along y = 0, and north of it land that climbs `up` m for each metre over 30 m.
	const columns = 21, rows = 21, spacing = 10, n = columns * rows, road = [ dm( [ [ - 100, 0 ], [ 100, 0 ] ] ), 8, 'major' ];
	const look = up => groundLook( { columns, rows, spacing, west: - 100, north: 100, kinds: new Uint8Array( n ), heights: Float32Array.from( { length: n }, ( _, i ) => Math.min( 30, Math.max( 0, 100 - Math.floor( i / columns ) * spacing ) ) * up ) }, [ 'land', 'rock' ], [ road ], { paving: new Float32Array( n ).fill( 1 ) } ).lay;
	const along = lay => new Set( [ 6, 7, 8, 9, 10, 11, 12, 13, 14 ].map( c => lay[ ( 9 * columns + c ) * 3 + 2 ] ) );
	assert.deepEqual( [ ...along( look( 0.8 ) ) ], [ - 2 ] );
	assert.deepEqual( [ ...along( look( 1.5 ) ) ], [ - 1 ] );

} );

test( 'the narrow strip between a slip road and a street is one piece, with no step halfway', () => {

	// Edges 4 m apart; the slip road 0.4 m higher.
	const roads = [ [ dm( [ [ 0, 0 ], [ 200, 0 ] ] ), 8, 'minor', null, null, 0, 0 ], [ dm( [ [ 0, 11.5 ], [ 200, 11.5 ] ] ), 7, 'major', null, null, 0, 0, 2 ] ];
	const field = streetField( roads, ( x, y ) => 10 + Math.max( 0, Math.min( 1, ( y - 4 ) / 4 ) ) * 0.4 );
	const heights = Array.from( { length: 9 }, ( _, i ) => field.strip( 100, 4 + i / 2 )?.h );
	assert.ok( heights.every( Number.isFinite ) );
	for ( let i = 1; i < heights.length; i ++ ) assert.ok( Math.abs( heights[ i ] - heights[ i - 1 ] ) < 0.12, `a step of ${ heights[ i ] - heights[ i - 1 ] }` );
	assert.equal( field.strip( 100, - 6 ), null, 'nothing beside it on the other side' );
	assert.equal( streetField( [ roads[ 0 ], [ ...roads[ 1 ].slice( 0, 7 ) ] ], () => 10 ).strip( 100, 6 ), null, 'nor between two streets' );

} );

test( 'the ready-made cities know their highways: marked, one way, in whole lanes', () => {

	for ( const [ id, km ] of [ [ 'vancouver', 14 ], [ 'losangeles', 7 ] ] ) {

		const read = name => JSON.parse( readFileSync( new URL( `../drive/public/cities/${ id }.${ name }`, import.meta.url ) ) ), city = read( 'json' ), lanes = read( 'lanes.json' );
		const highways = city.roads.filter( road => road[ 7 ] === 1 ), slips = city.roads.filter( road => road[ 7 ] === 2 );
		const long = ( [ line ] ) => { let sum = 0; for ( let k = 2; k < line.length; k += 2 ) sum += Math.hypot( line[ k ] - line[ k - 2 ], line[ k + 1 ] - line[ k - 1 ] ); return sum / 10000; };
		assert.ok( highways.reduce( ( sum, road ) => sum + long( road ), 0 ) > km && slips.length > 20, id );
		assert.ok( highways.every( road => lanes[ road[ 0 ].slice( 0, 4 ).join() ]?.[ 3 ] & 16 ), `${ id }: each carriageway one way` );
		for ( const road of highways ) { const { lanes: each } = layout( road[ 1 ], true ); assert.ok( each.length >= 1 && ( road[ 1 ] - 3.5 ) / each.length > 3.3, `${ road[ 1 ] } m` ); }
		assert.equal( city.ground.highways, 1, 'the ground levelled under them' );

	}

} );
