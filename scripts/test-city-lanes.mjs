// Bike lanes, bus lanes, the people on bicycles, and the railways on viaducts (src/drive-app/city: lane-records.js, street-section.js,
// lane-marks.js, riders.js, guideway.js), on made-up streets.
import assert from 'node:assert/strict';
import test from 'node:test';
import { lineOf, unpackLanes } from '../src/drive-app/city/lane-records.js';
import { sectionFor, sectionOf, widthFor } from '../src/drive-app/city/street-section.js';
import { cycleway, lanePaint, layMarks } from '../src/drive-app/city/lane-marks.js';
import { buildNet } from '../src/drive-app/city/roadnet.js';
import { createRiders, cyclewaysOf } from '../src/drive-app/city/riders.js';
import { buildElevated, elevatedRails, elevatedTrains, planElevated } from '../src/drive-app/city/elevated.js';
import { guidewayAt, longEnough } from '../src/drive-app/city/guideway.js';
import { roadGrid, streetGrid, roadIndex } from '../src/drive-app/city/build.js';
import { metroLines } from '../src/drive-app/city/metro.js';

const kinds = section => sectionOf( [ 0, 0, 0, 0, '', '', section ] ).map( strip => `${ strip.kind }${ strip.both ? '2' : '' }${ strip.way < 0 ? '-' : '' }` ).join( ' ' );
const seeded = ( s = 7 ) => () => ( s = ( s * 16807 ) % 2147483647 ) / 2147483647;

test( 'a file of ways reads back as it was written', () => {

	const ways = unpackLanes( Uint8Array.from( [ 5, 0b0101, 0, 0x80 | 3, 2, 0b10000, 2 ] ) );
	assert.deepEqual( [ ...ways ], [ [ 5, 5 ], [ 5 + 3 + 256, 16 + 512 ] ] );
	assert.deepEqual( [ lineOf( 5 ).bikeRight, lineOf( 5 ).bikeLeft, lineOf( 16 + 512 ).busRight, lineOf( 16 + 512 ).lanes ], [ 1, 1, 1, 2 ] );

} );

test( 'a street with lanes for bikes and buses: at the kerbs, the right way round on either side of the road', () => {

	const both = { bikeRight: 1, bikeLeft: 1, busRight: 0, busLeft: 0, lanes: 2, parks: 0, parkRight: 0, parkLeft: 0, against: 0 };
	assert.equal( kinds( sectionFor( both, 11 ) ), 'bike- lane- lane bike' );
	assert.equal( kinds( sectionFor( both, 11, { hand: - 1 } ) ), 'bike lane lane- bike-' );
	assert.equal( kinds( sectionFor( { ...both, bikeRight: 0, bikeLeft: 0, busRight: 1, lanes: 3 }, 13, { oneway: true } ) ), 'lane lane bus' );
	assert.equal( kinds( sectionFor( { ...both, bikeRight: 2, bikeLeft: 0, against: 2 }, 11 ) ), 'lane- lane gap bike2' );
	assert.equal( kinds( sectionFor( { ...both, bikeRight: 0, bikeLeft: 0, busRight: 3, busLeft: 3, lanes: 4 }, 16 ) ), 'lane- bus- bus lane' );
	// Every one of them as wide as its street.
	for ( const width of [ 6, 8, 11, 14, 20 ] ) for ( const oneway of [ false, true ] ) { const s = sectionOf( [ 0, 0, 0, 0, '', '', sectionFor( { ...both, busRight: 1, lanes: 4 }, width, { oneway } ) ] ); assert.ok( Math.abs( s.at( - 1 ).x1 - s[ 0 ].x0 - width ) < 0.6, `${ width }` ); }
	assert.equal( widthFor( both, 8 ), 9 );
	assert.equal( widthFor( both, 8, true ), 8 );

} );

test( 'its marks: a bicycle along each bike lane, facing the way it runs, and none in a junction', () => {

	const section = sectionOf( [ 0, 0, 0, 0, '', '', 'K16- L30- L30 G9 K16' ] ), quads = [];
	const stretches = Array.from( { length: 80 }, ( _, k ) => ( { from: k * 2.5, length: 2.5, open: ( off, s ) => Math.abs( k * 2.5 + s - 100 ) > 10, spot: ( off, s, up = 0 ) => [ off, up, k * 2.5 + s ] } ) );
	layMarks( stretches, section, { ...lanePaint( [ 49.28, - 123.1 ] ), hand: 1 }, ( ...q ) => quads.push( q ) );
	const flat = quads.filter( q => q.every( p => p[ 1 ] === 0 ) ), posts = quads.filter( q => q.some( p => p[ 1 ] > 0.5 ) );
	assert.ok( flat.length > 60 && posts.length > 60 );
	for ( const q of quads ) for ( const [ off, , d ] of q ) { assert.ok( Math.abs( d - 100 ) > 9.8, `paint in the junction at ${ d }` ); assert.ok( Math.abs( off ) < 5.1 && Math.abs( off ) > 1.9, `${ off }` ); }
	assert.equal( lanePaint( [ 52.37, 4.9 ] ).bike, 'brick' );
	assert.equal( lanePaint( [ 35.68, 139.7 ] ).word, false );
	assert.equal( lanePaint( [ 51.5, - 0.12 ] ).word, true );
	assert.equal( cycleway( 3 )[ 0 ].both, true );

} );

// A cross of two streets with bike lanes and a light where they meet, and a cycleway off the end of one.
const dm = ( ...m ) => m.map( v => v * 10 ), S = 'K16- L40- L40 K16', key = line => line.slice( 0, 4 ).join();
const city = { origin: [ 49.28, - 123.1 ], roads: [ [ dm( - 200, 0, 0, 0, 200, 0 ), 11.2, 'major' ], [ dm( 0, - 200, 0, 0, 0, 200 ), 11.2, 'major' ], [ dm( 206, 0, 300, 40 ), 3, 'path' ] ], lanes: {} };
for ( const [ line ] of city.roads.slice( 0, 2 ) ) city.lanes[ key( line ) ] = [ 0, 0, 0, 0, '', '', S ];
city.lanes[ key( city.roads[ 2 ][ 0 ] ) ] = [ 0, 0, 0, 32 ];

test( 'people on bikes keep to their lanes, stop at a red light, and are never hit', () => {

	const net = buildNet( city ), paths = cyclewaysOf( city );
	assert.equal( paths.length, 1 );
	const riding = createRiders( net, paths, 24, 220, undefined, seeded() );
	let waited = 0, most = 0, onPath = 0, least = Infinity, astray = 0, moved = 0;
	const car = { active: true, east: - 190, north: - 4, heading: 90, speed: 25, width: 1.9, length: 4.6 };
	for ( let t = 0; t < 200; t += 1 / 30 ) {

		// (Driven back and forth down the bike lane, as fast as 50 m/s.)
		car.speed = 12 + 38 * Math.abs( Math.sin( t / 9 ) );
		car.east += car.speed / 30 * ( car.heading === 90 ? 1 : - 1 );
		if ( car.east > 195 ) car.heading = 270, car.north = 4; else if ( car.east < - 195 ) car.heading = 90, car.north = - 4;
		riding.update( 1 / 30, { east: 0, north: 0, player: car, clock: t } );
		for ( const rider of riding.riders ) {

			if ( ! rider.on ) continue;
			most = Math.max( most, rider.id );
			moved += rider.speed / 30;
			if ( rider.leg.kind === 'path' ) onPath ++;
			if ( rider.still > 1 && rider.leg.light ) waited ++;
			if ( rider.leg.kind === 'lane' && ! rider.offE && ! rider.offN && Math.min( Math.abs( Math.abs( rider.n ) - 4.8 ), Math.abs( Math.abs( rider.e ) - 4.8 ) ) > 0.4 ) astray ++;
			// (How far outside the car's own box.)
			const along = Math.abs( rider.e - car.east ) - car.length / 2, across = Math.abs( rider.n - car.north ) - car.width / 2;
			least = Math.min( least, Math.max( along, across ) );

		}

	}

	assert.ok( most >= 8 && moved > 2000, `${ most } riders, ${ moved } m` );
	assert.ok( waited > 30, 'nobody stopped at the light' );
	assert.ok( onPath > 30, 'nobody took the cycleway' );
	assert.equal( astray, 0 );
	assert.ok( least > 0.3, `one came within ${ least.toFixed( 2 ) } m of the car` );

} );

test( 'a lane for buses: in the net, and only where the street has one', () => {

	const lanes = { ...city.lanes, [ key( city.roads[ 0 ][ 0 ] ) ]: [ 0, 0, 0, 0, '', '', 'B32- L32- L32 B32' ] }, net = buildNet( { ...city, lanes } );
	const at = net.edges.map( edge => net.busLane( net.laneOf( edge, 1, 0 ) ) ), has = at.filter( Boolean );
	assert.ok( has.length >= 2 && has.length < at.length, `${ has.length } of ${ at.length }` );
	for ( const lane of has ) { const { p } = lane.track ?? lane; for ( let i = 1; i < p.length; i += 2 ) if ( Math.abs( p[ i - 1 ] ) > 15 ) assert.ok( Math.abs( Math.abs( p[ i ] ) - 4.8 ) < 0.4, `${ p[ i ] }` ); }

} );

test( 'a viaduct: whole lines, not lone bridges; its piers out of the street; trains on it', () => {

	const piece = ( x, n0, n1 ) => ( { line: [ [ x, n0 ], [ x, n1 ] ] } );
	assert.equal( longEnough( [ piece( 0, 0, 200 ), piece( 0, 200, 400 ), piece( 50, 0, 40 ) ] ).length, 2 );
	assert.deepEqual( [ guidewayAt( 49.28, - 123.1 ), guidewayAt( 51.505, - 0.02 ), guidewayAt( 13.7, 100.5 ) ], [ 'skytrain', 'docklands', 'concrete' ] );
	const roads = [ [ dm( 0, - 400, 0, 0 ), 13, 'major' ], [ dm( - 300, 100, 300, 100 ), 14, 'major' ] ], roadsNear = roadGrid( { roads } );
	for ( const style of [ 'concrete', 'brick' ] ) {

		const plan = planElevated( { style, tracks: [ [ dm( - 2, - 400, - 2, 400 ), 2, 0 ], [ dm( 2, - 400, 2, 400 ), 2, 0 ] ], halls: [ dm( 3.6, 200, 7.5, 200, 7.5, 290, 3.6, 290 ) ] }, () => 5 );
		const made = buildElevated( plan, () => 5, { roadsNear, nearestRoad: roadIndex( { roads } ) } );
		assert.ok( made.posts.length > 20 && made.count.bents > 15, `${ style }: ${ JSON.stringify( made.count ) }` );
		for ( const { e, n } of made.posts ) assert.ok( ! roadsNear( e, n, 0.2 ), `${ style }: a pier in the road at ${ e.toFixed( 1 ) }, ${ n.toFixed( 1 ) }` );
		assert.equal( plan.platforms.length, 1 );
		made.group.traverse( o => { const { position } = o.geometry?.attributes ?? {}; if ( position ) for ( const v of position.array ) if ( ! Number.isFinite( v ) ) assert.fail( `${ style }: a point that's nowhere` ); } );
		assert.equal( metroLines( elevatedRails( plan ) ).length, 2 );
		assert.ok( elevatedTrains( plan ).liveries.length );

	}

} );

test( 'a railway that comes down stays clear of the streets it crosses, and still lands past them', () => {

	const el = { style: 'docklands', tracks: [ [ dm( 0, - 400, 0, 400 ), 2, 2 ] ], halls: [] }, roads = [ [ dm( - 300, 340, 300, 340 ), 14, 'major' ] ];
	const [ low, clear ] = [ null, streetGrid( { roads } ) ].map( street => planElevated( el, () => 5, street ).tracks[ 0 ].points );
	const over = points => Math.min( ...points.filter( p => Math.abs( p.n - 340 ) < 8 ).map( p => p.h - 5 ) );
	assert.ok( over( low ) < 4, 'it came down on the street before' );
	assert.ok( over( clear ) > 6.5, `${ over( clear ) } m over the street` );
	assert.ok( clear.at( - 1 ).h < 5 + 4, 'it goes on down' );
	// (Along the middle of a street, it may land in it.)
	const along = planElevated( el, () => 5, streetGrid( { roads: [ [ dm( 0, - 400, 0, 400 ), 14, 'major' ] ] } ) ).tracks[ 0 ].points;
	assert.ok( along.at( - 1 ).h < 5.6 );

} );

test( 'a bus lane\'s paint lies on top where another street runs over its own, and stays one piece where none does', async () => {

	const { layFills } = await import( '../src/drive-app/city/build.js' );
	const lay = top => { const made = []; layFills( [ [ { quad: ( ...c ) => made.push( c ) }, [ [ 0, 5, 0 ], [ - 3, 5, 0 ], [ - 3, 5, 8 ], [ 0, 5, 8 ] ] ] ], top ); return made; };
	assert.equal( lay( () => 4.98 ).length, 1 );
	assert.equal( lay( () => null ).length, 1 );
	// (The other one's 10 cm over it from 4 m on.)
	const over = ( e, n ) => n > 4 ? 5.1 : 4.98, made = lay( over );
	assert.ok( made.length > 10 );
	for ( const [ x, y, z ] of made.flat() ) assert.ok( y > over( - x, z ) + 0.015, `${ x },${ y },${ z }` );

} );
