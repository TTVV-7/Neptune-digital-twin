// The ferries of the open map (ferries.js): which routes are sailed, where they stop, and that they keep to their timetable.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BOATS, dockTest, planFerries, planHoppers, sailing } from '../src/drive-app/city/ferries.js';

const half = 700, line = ( from, to, n = 20 ) => Array.from( { length: n + 1 }, ( _, i ) => [ from[ 0 ] + ( to[ 0 ] - from[ 0 ] ) * i / n, from[ 1 ] + ( to[ 1 ] - from[ 1 ] ) * i / n ] );
// (A harbour: land north of y = 300.)
const wet = ( x, y ) => y < 300;

test( 'a route is followed from its landing out past the edge, with water under the whole boat', () => {

	const [ made, ...rest ] = planFerries( [ { name: 'Staten Island Ferry', line: line( [ 0, 340 ], [ 0, - 3000 ] ) } ], { half, wet } );
	assert.equal( rest.length, 0 );
	assert.equal( made.boat, 'orange' );
	assert.equal( made.gone, 2 );
	assert.ok( made.line[ 0 ][ 1 ] <= 300 - BOATS.orange.long / 2, `starts at ${ made.line[ 0 ] }` );
	assert.ok( made.line.at( - 1 )[ 1 ] < - half && made.line.at( - 1 )[ 1 ] > - half - 600 );

} );

test( 'one cut in two by the map is one route; two along the same water are one; one over land is none', () => {

	const cut = [ { name: 'A', line: line( [ - 600, 0 ], [ 0, 0 ] ) }, { name: 'A', line: line( [ 0, 0 ], [ 600, 0 ] ) } ];
	assert.equal( planFerries( cut, { half, wet } ).length, 1 );
	assert.equal( planFerries( [ ...cut, { name: 'B', line: line( [ - 600, 12 ], [ 600, 12 ] ) } ], { half, wet } ).length, 1 );
	assert.equal( planFerries( [ { name: 'C', line: line( [ - 600, 500 ], [ 600, 500 ] ) } ], { half, wet } ).length, 0 );
	assert.equal( planFerries( [ { name: 'D', line: line( [ 0, 0 ], [ 90, 0 ] ) } ], { half, wet } ).length, 0 );

} );

test( 'a narrow river has a small boat', () => {

	const [ made ] = planFerries( [ { name: '', line: line( [ - 600, 0 ], [ 600, 0 ] ) } ], { half, wet: ( x, y ) => Math.abs( y ) < 25 } );
	assert.equal( made.boat, 'small' );

} );

test( 'it goes there and back without a jump, no faster than it can, and fades out of sight past the edge', () => {

	for ( const route of planFerries( [ { name: 'Staten Island Ferry', line: line( [ 0, 340 ], [ 0, - 3000 ] ) }, { name: 'X', line: [ ...line( [ - 600, 100 ], [ 0, - 100 ] ), ...line( [ 0, - 100 ], [ 500, 200 ] ).slice( 1 ) ] } ], { half, wet } ) ) {

		const { round, at } = sailing( route ), { speed, both } = BOATS[ route.boat ];
		let last = at( 0 );
		for ( let t = 0.5; t <= round; t += 0.5 ) {

			// (Round a bend, out to the side of the line, a little quicker.)
			const now = at( t ), moved = Math.hypot( now.x - last.x, now.y - last.y );
			if ( now.share > 0.05 && last.share > 0.05 ) {

				assert.ok( moved <= speed * 0.5 * 1.6, `${ route.boat } moved ${ moved.toFixed( 2 ) } m in half a second at ${ t }` );
				const turned = Math.abs( Math.atan2( Math.sin( now.heading - last.heading ), Math.cos( now.heading - last.heading ) ) );
				assert.ok( turned < 0.2 || ( both && Math.abs( turned - Math.PI ) < 0.2 ), `${ route.boat } turned ${ turned.toFixed( 2 ) } at ${ t }` );

			}

			last = now;

		}

		const again = at( round );
		assert.ok( Math.hypot( again.x - at( 0 ).x, again.y - at( 0 ).y ) < 1 );
		if ( route.gone & 2 ) assert.equal( Math.min( ...Array.from( { length: Math.ceil( round ) }, ( _, t ) => at( t ).share ) ) < 0.02, true );

	}

} );

test( 'one a road runs on to takes cars, and comes in at a ramp; the rest at a floating stage', async () => {

	const { buildLandings } = await import( '../src/drive-app/city/ferry-landings.js' ), pieces = [ { name: 'A - B', line: line( [ 0, 340 ], [ 0, - 3000 ] ) } ], up = list => list.map( r => ( { ...r, landings: r.landings.map( l => ( { ...l, y: 3 } ) ) } ) );
	const [ car ] = planFerries( pieces, { half, wet, driven: ( x, y ) => Math.hypot( x, y - 340 ) < 4 } ), [ foot ] = planFerries( pieces, { half, wet } );
	assert.equal( car.boat, 'car' );
	assert.equal( foot.boat, 'cat' );
	assert.equal( car.landings[ 0 ].piles.length, 6 );
	for ( const route of [ car, foot ] ) { const [ { shore, bow, gap }, ...more ] = route.landings; assert.equal( more.length, 0 ); assert.ok( Math.abs( shore[ 1 ] - 340 ) < 1 && bow[ 1 ] < 300 && gap > 30 && gap < 90 ); }
	const { count, solid } = buildLandings( up( [ car, foot ] ) );
	assert.deepEqual( count, { ramps: 1, stages: car.landings[ 0 ].bow[ 1 ] - foot.landings[ 0 ].bow[ 1 ] > 16 || foot.landings[ 0 ].bow[ 1 ] - car.landings[ 0 ].bow[ 1 ] > 16 ? 1 : 0 } );
	assert.equal( buildLandings( up( [ foot ] ) ).count.stages, 1 );
	for ( const { geometry } of solid.children ) for ( const v of geometry.attributes.position.array ) assert.ok( Number.isFinite( v ) );

} );

test( "a landmark's own berth has its own ships: no other car ferry comes in", () => {

	const pieces = [ { name: 'A - B', line: line( [ 0, 340 ], [ 0, - 3000 ] ) } ], driven = ( x, y ) => Math.hypot( x, y - 340 ) < 4, theirs = ( x, y ) => Math.hypot( x, y - 340 ) < 50;
	assert.equal( planFerries( pieces, { half, wet, driven, theirs } ).length, 0 );
	assert.equal( planFerries( pieces, { half, wet, theirs } ).length, 1 );

} );

test( 'short routes that meet dock to dock are one round for little boats, which call at each and lie beside the dock', () => {

	const docks = [ [ - 500, 0 ], [ - 200, 60 ], [ 100, - 40 ], [ 400, 50 ], [ 100, - 400 ] ], hop = ( a, b, id ) => ( { id, name: '', line: line( docks[ a ], docks[ b ], 6 ) } );
	const near = dockTest( docks.map( ( [ x, y ] ) => [ [ x * 10, y * 10, x * 10, y * 10 + 120 ], 2.4 ] ) );
	// (There and back are two lines on the map; the last one's a branch; the big ferry's not theirs.)
	const pieces = [ hop( 0, 1, 'a' ), hop( 1, 0, 'b' ), hop( 1, 2, 'c' ), hop( 3, 2, 'd' ), hop( 2, 4, 'e' ), { id: 'far', name: 'Far', line: line( [ - 100, - 200 ], [ - 100, - 3000 ] ) } ];
	const { routes, left } = planHoppers( pieces, { half, wet, dock: near } );
	assert.deepEqual( left.map( p => p.id ), [ 'far' ] );
	assert.equal( routes.length, 2 );
	const [ main, branch ] = routes;
	assert.equal( main.calls.length, 2 );
	assert.equal( branch.calls.length, 0 );
	for ( const route of routes ) {

		const { at, round } = sailing( route ), waits = [];
		let last = at( 0 ), still = 0;
		for ( let t = 0.25; t <= round; t += 0.25 ) {

			const now = at( t ), moved = Math.hypot( now.x - last.x, now.y - last.y );
			assert.ok( moved <= BOATS.hopper.speed * 0.25 * 1.7, `moved ${ moved } at ${ t }` );
			if ( moved < 0.001 ) still += 0.25; else { if ( still > 5 ) waits.push( now ); still = 0; }
			last = now;

		}

		assert.equal( waits.length + ( still > 5 ? 1 : 0 ), 2 * route.calls.length + 2 );
		for ( const w of waits ) assert.ok( ! near( w.x, w.y ) && docks.some( q => Math.hypot( q[ 0 ] - w.x, q[ 1 ] - w.y ) < 16 ), `waits at ${ w.x }, ${ w.y }` );

	}

	assert.deepEqual( routes.flatMap( r => r.landings ), [], 'the map has their docks' );
	// Without docks on the map each gets a stage from the shore, if that's near.
	const inlet = ( x, y ) => y < 90;
	assert.ok( planHoppers( pieces, { half, wet: inlet } ).routes[ 0 ].landings.length >= 1 );
	assert.equal( planHoppers( pieces.slice( 0, 2 ), { half, wet } ).routes.length, 0 );

} );

test( 'the ready-made Vancouver has its SeaBus from shore to shore and the little ferries of False Creek', async () => {

	const { readFileSync } = await import( 'node:fs' ), { ferries } = JSON.parse( readFileSync( new URL( '../drive/public/cities/vancouver.json', import.meta.url ) ) );
	const bus = ferries.find( f => f.boat === 'seabus' ), little = ferries.filter( f => f.boat === 'hopper' );
	assert.ok( bus.line[ 0 ][ 1 ] < - 1600 && bus.line.at( - 1 )[ 1 ] > 700 );
	assert.ok( little.every( f => f.line.every( ( [ , y ] ) => y > - 3614 ) ), 'none runs on past the edge, over land' );
	assert.ok( little.reduce( ( sum, f ) => sum + f.calls.length + 1, 0 ) >= 5 );

} );
