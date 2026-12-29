import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BED, BRICK, CHARGER, CONCRETE, GATE, GUARD, HEDGE, HUT, JERSEY, LINES, RAILS, SEAT, STRIP, WALL, WIRE, WOOD, layGarden, lineOf, pathThrough, piecesOf, planPlots, wayTo } from '../src/drive-app/city/plots-plan.js';
import { SMASH } from '../src/drive-app/city/smash.js';
import { CITY_HITS } from '../src/drive-app/city-board.js';

const box = ( x, y, w, h ) => [ [ x, y ], [ x + w, y ], [ x + w, y + h ], [ x, y + h ] ], tags = o => ( { source_tags: JSON.stringify( o ) } );
const thingsOf = plan => Array.from( { length: plan.things.length / 6 }, ( _, i ) => plan.things.slice( i * 6, i * 6 + 6 ) ), linesOf = plan => Array.from( { length: plan.lines.length / 6 }, ( _, i ) => plan.lines.slice( i * 6, i * 6 + 6 ) );

test( 'A barrier is what the map says it is made of, as high as it says', () => {

	assert.deepEqual( lineOf( { class: 'fence' } ), [ RAILS, 1.25 ] );
	assert.deepEqual( lineOf( { class: 'fence', ...tags( { fence_type: 'chain_link', height: '2.4 m' } ) } ), [ WIRE, 2.4 ] );
	assert.equal( lineOf( { class: 'fence', ...tags( { fence_type: 'wood' } ) } )[ 0 ], WOOD );
	assert.equal( lineOf( { class: 'wall', ...tags( { wall: 'brick' } ) } )[ 0 ], BRICK );
	assert.equal( lineOf( { class: 'wall' } )[ 0 ], WALL );
	assert.equal( lineOf( { class: 'wall' }, { dry: true } )[ 0 ], CONCRETE );
	assert.equal( lineOf( { class: 'retaining_wall' } )[ 0 ], CONCRETE );
	assert.equal( lineOf( { class: 'hedge' } )[ 0 ], HEDGE );
	assert.equal( lineOf( { class: 'jersey_barrier' } )[ 0 ], JERSEY );
	assert.deepEqual( lineOf( { class: 'guard_rail' } ), [ GUARD, 0.76 ] );
	assert.equal( lineOf( { class: 'kerb' } ), null );
	// (A wall of forty metres is a slip of the pen.)
	assert.equal( lineOf( { class: 'wall', ...tags( { height: '40' } ) } )[ 1 ], 1.25 );

} );

test( 'its pieces meet end to end', () => {

	const list = piecesOf( [ [ 0, 0 ], [ 0, 10 ], [ 7, 10 ] ] );
	assert.ok( Math.abs( list.reduce( ( sum, q ) => sum + q[ 3 ], 0 ) - 17 ) < 1e-9 );
	assert.ok( list.every( q => q[ 3 ] > 2 && q[ 3 ] < 4.5 ) );

} );

test( 'a fence stops at a street and lets a path through, and is drawn once', () => {

	const roads = [ [ [ - 1000, 200, 1000, 200 ], 8, 'street' ], [ [ 100, - 1000, 100, 1000 ], 2, 'path' ] ], way = wayTo( roads );
	const fence = [ 2, [ [ 0, 0 ], [ 0, 40 ] ], { class: 'fence' } ], plan = planPlots( [], [ fence, fence, [ 2, [ [ 0, 5 ], [ 20, 5 ] ], { class: 'hedge' } ] ], { free: ( x, y ) => Math.abs( y - 20 ) > 4, across: pathThrough( roads ), way } );
	const own = linesOf( plan ).filter( q => q[ 0 ] === RAILS ), hedge = linesOf( plan ).filter( q => q[ 0 ] === HEDGE );
	assert.ok( own.length > 8 && own.length < 13, `${ own.length }` );
	assert.ok( own.every( q => Math.abs( q[ 3 ] / 10 - 20 ) > 4 ) );
	assert.ok( hedge.length && hedge.every( q => Math.abs( q[ 2 ] / 10 - 10 ) > 1 ) && hedge.length < 7 );
	assert.equal( planPlots( [], [ [ 3, box( 0, 0, 20, 30 ), { class: 'fence', ...tags( { barrier: 'fence', leisure: 'pitch' } ) } ] ] ), null );

} );

test( 'a railing along a cycle path stands at its edge, not on it', () => {

	const roads = [ [ [ 0, - 1000, 0, 1000 ], 3, 'path' ] ], across = pathThrough( roads ), plan = planPlots( [], [ [ 2, [ [ 0.4, - 30 ], [ 0.4, 30 ] ], { class: 'fence' } ], [ 2, [ [ - 6, - 30 ], [ - 6, 30 ] ], { class: 'fence' } ] ], { across } ), all = linesOf( plan );
	assert.ok( all.length > 35 && all.every( q => Math.abs( q[ 2 ] / 10 ) > 1.5 ), `${ all.map( q => q[ 2 ] ) }` );
	assert.ok( all.some( q => q[ 2 ] > 0 ) && all.filter( q => q[ 2 ] === - 60 ).length > 15 );
	// (Between two paths side by side, where moving it off one puts it on the other, it stays at the first one's edge or goes.)
	assert.equal( across( 40, 0, 0 ), null );

} );

test( 'a community garden has raised beds; an allotment a hut to each plot; all inside it', () => {

	const ring = box( 0, 0, 40, 26 ), beds = layGarden( ring ), plots = layGarden( box( 0, 0, 60, 45 ), { plots: true } );
	assert.ok( beds.filter( q => q[ 0 ] === BED ).length > 40, `${ beds.length }` );
	assert.equal( beds.filter( q => q[ 0 ] === HUT ).length, 1 );
	assert.ok( beds.every( q => q[ 1 ] > 0 && q[ 1 ] < 40 && q[ 2 ] > 0 && q[ 2 ] < 26 ) );
	// (Room to walk between any two.)
	for ( const [ i, a ] of beds.entries() ) for ( const b of beds.slice( 0, i ) ) if ( a[ 0 ] === BED && b[ 0 ] === BED ) { const along = Math.abs( a[ 1 ] - b[ 1 ] ), over = Math.abs( a[ 2 ] - b[ 2 ] ); assert.ok( along > 3.9 || over > 2.2, `${ along } ${ over }` ); }
	const huts = plots.filter( q => q[ 0 ] === HUT ).length;
	assert.ok( huts >= 8 && plots.filter( q => q[ 0 ] === STRIP ).length > huts * 3, `${ huts }` );
	// (Where somebody's own hut stands on a plot already, it gets no second one, and what's grown keeps clear of it.)
	const hut = ( x, y ) => x > 28 && x < 34 && y > 8 && y < 13, round = layGarden( box( 0, 0, 60, 45 ), { plots: true, free: ( x, y ) => ! hut( x, y ) } );
	assert.ok( round.filter( q => q[ 0 ] === HUT ).length < huts );
	assert.ok( round.every( q => ! hut( q[ 1 ], q[ 2 ] ) ) && round.filter( q => q[ 0 ] === STRIP ).length > huts * 3 );

} );

test( 'gardens and dog parks are fenced, with a gate on the street side; trees grow in a dog park', () => {

	const roads = [ [ [ - 1000, - 80, 1000, - 80 ], 8, 'street' ] ], lands = [ [ 3, box( 0, 0, 40, 26 ), { class: 'allotments', id: 'a' } ], [ 3, box( 0, 0, 40, 26 ), { class: 'allotments', id: 'a' } ], [ 3, box( 100, 0, 50, 40 ), { class: 'dog_park', id: 'b' } ] ];
	const plan = planPlots( lands, [], { way: wayTo( roads ), lon: - 123 } ), gates = thingsOf( plan ).filter( q => q[ 0 ] === GATE );
	assert.equal( gates.length, 2 );
	assert.ok( gates.every( q => q[ 2 ] === 0 ), JSON.stringify( gates ) );
	assert.ok( linesOf( plan ).every( q => q[ 0 ] === WIRE && gates.every( g => Math.hypot( g[ 1 ] - q[ 2 ], g[ 2 ] - q[ 3 ] ) > 13 ) ) );
	assert.equal( plan.rings.length, 1 );
	assert.ok( thingsOf( plan ).some( q => q[ 0 ] === SEAT && q[ 1 ] > 1000 ) );

} );

test( 'a charger faces the street, a post to every two cars', () => {

	const plan = planPlots( [], [ [ 1, [ 0, 0 ], { class: 'charging_station', ...tags( { capacity: '4' } ) } ] ], { way: wayTo( [ [ [ - 1000, 100, 1000, 100 ], 8, 'street' ] ] ) } ), posts = thingsOf( plan );
	assert.equal( posts.length, 2 );
	assert.ok( posts.every( q => q[ 0 ] === CHARGER && Math.abs( q[ 3 ] ) < 20 ) );
	assert.ok( Math.abs( posts[ 0 ][ 1 ] - posts[ 1 ][ 1 ] ) > 40 );

} );

test( 'all of it is drawn, on a slope too, and what can be hit has a name the board knows', async () => {

	const { buildPlots } = await import( '../src/drive-app/city/plots.js' );
	const lines = LINES.flatMap( ( _, k ) => [ k, 150, k * 50, 0, 0, 30 ] ), things = [ BED, HUT, 2, 3, SEAT, STRIP, GATE, CHARGER ].flatMap( ( k, i ) => [ k, i * 60, 100, 30, 38, 6 ] );
	const { group, count } = buildPlots( { lines, things, rings: [] }, ( e, n ) => 5 + n * 0.1 );
	assert.equal( count, LINES.length + 8 );
	assert.ok( group.children.length >= 15 );
	assert.equal( buildPlots( { lines, things: [], rings: [] }, ( e, n ) => n > 0 ? 9 : 0 ).count, 0 );
	// (Out in the roadway there's none, but a rail along a road's edge is measured from its middle, and stays.)
	assert.equal( buildPlots( { lines, things: [], rings: [] }, () => 5, { laid: () => true } ).count, 1 );
	for ( const name of [ ...LINES, 'bedLeaves', 'bedMixed', 'bedTall', 'bedFlowers', 'bedBare', 'gardenHut', 'compost', 'gardenTap', 'plotSeat', 'plotGate', 'charger' ] ) assert.ok( CITY_HITS.has( SMASH[ name ]?.[ 0 ] ), name );

} );
