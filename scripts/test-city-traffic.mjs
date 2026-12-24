import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { along, buildNet, lightOf } from '../src/drive-app/city/roadnet.js';
import { createDrivers } from '../src/drive-app/city/drivers.js';
import { createRails, joinTracks } from '../src/drive-app/city/rails.js';
import { createStrollers } from '../src/drive-app/city/strollers.js';
import { drivesOn } from '../src/drive-app/city/driving-side.js';

// City Drive's traffic and people by themselves, without drawing: they keep to the lights, keep off
// each other, keep moving, and no one's ever run over.

const read = file => JSON.parse( readFileSync( new URL( `../drive/public/cities/${ file }`, import.meta.url ) ) );
const nets = {};
// ( 'vancouver@london': the one's streets, driven as they do in the other. )
const PLACES = { london: [ 51.5, - 0.12 ] };
// (Moved to the other side of the world, a street's strips from kerb to kerb would be the wrong way round: left out.)
const plain = lanes => Object.fromEntries( Object.entries( lanes ).map( ( [ key, own ] ) => [ key, own.slice( 0, 6 ) ] ) );
const netOf = name => nets[ name ] ??= ( ( [ file, as ] ) => buildNet( { ...read( `${ file }.json` ), lanes: ( as ? plain : own => own )( read( `${ file }.lanes.json` ) ), ...as && { origin: PLACES[ as ] } }, read( `${ file }.crossings.json` ) ) )( name.split( '@' ) );
const kinds = Array.from( { length: 100 }, ( _, i ) => ( i % 20 ? { name: 'car', length: 4.6, width: 1.85, radius: 0.33 } : { name: 'bus', length: 12, width: 2.6, radius: 0.5, big: true, bus: true } ) );
const STEP = 1 / 30;

function run( name, east, north, seconds, playing = null ) {

	const net = netOf( name );
	let seed = 7;
	const random = () => ( seed = seed * 16807 % 2147483647 ) / 2147483647;
	const drivers = createDrivers( net, kinds, 230, random ), strollers = createStrollers( net, 80, 120, () => false, random );
	const seen = { reds: 0, passes: 0, moving: 0, samples: 0, touches: new Set(), hurt: 0, close: 0, crossed: 0, walking: 0, people: 0 };
	const player = playing ? { east, north, heading: 0, speed: 0, active: true } : null;
	const crossing = new Set();
	for ( let t = 0, step = 0; t < seconds; t += STEP, step ++ ) {

		if ( player ) playing( player, t, strollers, net );
		const was = drivers.cars.map( car => [ car.on, car.inside, car.approach ] );
		strollers.update( STEP, { east, north, player, cars: drivers.cars, clock: drivers.clock, busy: 1 } );
		drivers.update( STEP, { ground: () => 0, east, north, player, people: strollers.crossing, folk: strollers.near } );
		drivers.cars.forEach( ( car, i ) => {

			if ( ! car.on || ! was[ i ][ 0 ] || ! car.inside || was[ i ][ 1 ] ) return;
			seen.passes ++;
			const approach = was[ i ][ 2 ];
			if ( approach?.rule === 'signal' && lightOf( approach.junction, approach.group, drivers.clock ) === 'red' ) seen.reds ++;

		} );
		for ( const walker of strollers.folk ) if ( walker.on ) {

			if ( walker.cross && walker.mode === 'over' ) { if ( ! crossing.has( walker ) ) crossing.add( walker ), seen.crossed ++; } else crossing.delete( walker );
			if ( player ) {

				const turn = player.heading * Math.PI / 180, de = walker.e - player.east, dn = walker.n - player.north;
				const ahead = Math.abs( de * Math.sin( turn ) + dn * Math.cos( turn ) ), across = Math.abs( de * Math.cos( turn ) - dn * Math.sin( turn ) );
				if ( ahead < 2.3 && across < 1 + 0.25 ) seen.hurt ++;
				if ( ahead < 5 && across < 3 ) seen.close ++;

			}

		}

		if ( t < 10 || step % 15 ) continue;
		const out = drivers.cars.filter( car => car.on );
		seen.samples += out.length;
		seen.moving += out.filter( car => car.speed > 1 ).length;
		seen.people += strollers.folk.filter( walker => walker.on ).length;
		seen.walking += strollers.folk.filter( walker => walker.on && walker.speed > 0.3 ).length;
		for ( const a of out ) for ( const b of out ) {

			if ( a.id >= b.id || Math.hypot( a.e - b.e, a.n - b.n ) > 13 ) continue;
			for ( const i of [ - 1, 0, 1 ] ) for ( const j of [ - 1, 0, 1 ] ) {

				const la = i * ( a.length / 2 - 0.9 ), lb = j * ( b.length / 2 - 0.9 );
				if ( Math.hypot( a.e + Math.sin( a.heading ) * la - b.e - Math.sin( b.heading ) * lb, a.n + Math.cos( a.heading ) * la - b.n - Math.cos( b.heading ) * lb ) < 1.5 ) seen.touches.add( `${ a.id }-${ b.id }` );

			}

		}

	}

	return seen;

}

for ( const [ name, city, east, north ] of [ [ 'Robson Street', 'vancouver', - 1818, - 1996 ], [ 'Gastown', 'vancouver', - 817, - 2022 ], [ 'Los Angeles', 'losangeles', 0, 0 ], [ 'Robson Street, driven on the left', 'vancouver@london', - 1818, - 1996 ] ] ) test( `${ name }: the traffic keeps the rules and keeps moving`, () => {

	const { reds, passes, moving, samples, touches, crossed, people, walking } = run( city, east, north, 150 );
	console.log( name, { reds, passes, moving: ( moving / samples ).toFixed( 2 ), touches: touches.size, crossed, people: ( people / ( 140 * 2 ) ).toFixed( 0 ), walking: ( walking / people ).toFixed( 2 ) } );
	assert.equal( reds, 0, 'no one drives in on a red light' );
	assert.ok( passes > 150, `${ passes } passes through junctions` );
	assert.ok( moving / samples > 0.35, 'most of the traffic is moving' );
	assert.ok( touches.size <= 6, `${ touches.size } pairs of cars touched` );
	assert.ok( crossed > 10, `${ crossed } people crossed a street` );
	assert.ok( walking / people > 0.6, 'most people are walking' );

} );

test( 'they drive on the left where they do', () => {

	for ( const [ side, places ] of [ [ - 1, { London: [ 51.5, - 0.12 ], Dover: [ 51.13, 1.31 ], Dublin: [ 53.35, - 6.26 ], Sydney: [ - 33.87, 151.21 ], Tokyo: [ 35.68, 139.76 ], Fukuoka: [ 33.59, 130.4 ], 'Hong Kong': [ 22.28, 114.16 ], Mumbai: [ 19.07, 72.88 ], Bangkok: [ 13.75, 100.5 ], Singapore: [ 1.29, 103.85 ], Jakarta: [ - 6.2, 106.85 ], 'Cape Town': [ - 33.92, 18.42 ], Nairobi: [ - 1.29, 36.82 ], Auckland: [ - 36.85, 174.76 ], Kingston: [ 18, - 76.79 ] } ], [ 1, { Calais: [ 50.95, 1.86 ], Paris: [ 48.85, 2.35 ], Seoul: [ 37.57, 126.98 ], Busan: [ 35.18, 129.08 ], Shanghai: [ 31.23, 121.47 ], Shenzhen: [ 22.54, 114.06 ], Hanoi: [ 21.03, 105.85 ], Manila: [ 14.6, 120.98 ], Dubai: [ 25.2, 55.27 ], Cairo: [ 30.04, 31.24 ], Luanda: [ - 8.84, 13.23 ], Miami: [ 25.76, - 80.19 ], Honolulu: [ 21.3, - 157.86 ], 'New York': [ 40.75, - 73.98 ], Vancouver: [ 49.28, - 123.12 ] } ] ] ) for ( const name in places ) assert.equal( drivesOn( places[ name ] ), side, name );
	assert.equal( drivesOn( undefined ), 1 );
	// Every lane of a two-way street is on that side of its middle, and its signals with it. (Where a bike lane or a bus lane down one side
	// moves both over, of the lane that comes the other way.)
	for ( const [ name, hand ] of [ [ 'vancouver', 1 ], [ 'vancouver@london', - 1 ] ] ) {

		const net = netOf( name ), at = {}, mid = {};
		let lanes = 0, wrong = 0;
		for ( const edge of net.edges ) if ( ! edge.oneway && edge.length > 40 && edge.lanes[ 0 ].length === 1 && edge.lanes[ 1 ].length === 1 && edge.width > 9.5 ) {

			const offs = [ 0, 1 ].map( way => {

				const { track } = net.laneOf( edge, way, 0 );
				along( track, track.length / 2, at );
				let near = Infinity, off = 0;
				for ( let d = 0; d <= edge.length; d += 0.5 ) { along( edge.middle, d, mid ); const gap = Math.hypot( at.e - mid.e, at.n - mid.n ); if ( gap < near ) near = gap, off = ( at.e - mid.e ) * at.un - ( at.n - mid.n ) * at.ue; }
				return off * hand;

			} );
			lanes += 2;
			if ( edge.section ) { if ( offs[ 0 ] + offs[ 1 ] < 2 ) wrong ++; } else wrong += offs.filter( off => off < 0.5 ).length;

		}
		assert.ok( lanes > 100, `${ lanes } lanes` );
		assert.equal( wrong, 0, `${ name }: ${ wrong } of ${ lanes } lanes on the wrong side` );

	}

} );

test( 'people jump clear of the player, however fast they come', () => {

	// Straight at one person after another, along the sidewalk and across it, at up to 180 km/h.
	let target = null, since = 0;
	const { hurt, close } = run( 'vancouver', - 1818, - 1996, 120, ( player, t, strollers ) => {

		if ( ! target?.on || t - since > 2.5 ) {

			const out = strollers.folk.filter( walker => walker.on );
			if ( ! out.length ) return;
			target = out[ Math.floor( t * 7 ) % out.length ];
			since = t;
			player.heading = t * 77 % 360;
			player.speed = 5 + t * 13 % 45;
			const turn = player.heading * Math.PI / 180;
			player.east = target.e - Math.sin( turn ) * ( player.speed * 1.2 + 6 );
			player.north = target.n - Math.cos( turn ) * ( player.speed * 1.2 + 6 );

		}

		const turn = player.heading * Math.PI / 180;
		player.east += Math.sin( turn ) * player.speed * STEP;
		player.north += Math.cos( turn ) * player.speed * STEP;

	} );
	console.log( { hurt, close } );
	assert.ok( close > 50, 'the player did come close to people' );
	assert.equal( hurt, 0, 'and touched no one' );

} );

test( 'pieces of track are joined up into lines, streetcars only the way they run', () => {

	const a = [ 0, 0, 1000, 0 ], b = [ 2000, 0, 1000, 0 ], c = [ 1000, 0, 1000, 900 ];
	assert.deepEqual( joinTracks( [ a, b, c ] ).map( line => line.length / 2 ), [ 3, 2 ], 'on straight, whichever way the pieces are drawn' );
	assert.equal( joinTracks( [ a, b ], true ).length, 2, 'not head to head for a streetcar' );

} );

test( 'a train closes the level crossings ahead of it, and nothing is on the track as it goes over', () => {

	const net = netOf( 'vancouver' ), { rails } = read( 'vancouver.extras.json' );
	let seed = 11;
	const random = () => ( seed = seed * 16807 % 2147483647 ) / 2147483647;
	const run = createRails( net, { rails, sets: { rail: Array.from( { length: 8 }, () => ( { name: 'wagon', length: 17 } ) ), tram: [] }, random } );
	const train = run.trains.filter( it => ! it.standing && it.line.crossings.length > 2 ).sort( ( a, b ) => b.line.crossings.length - a.line.crossings.length )[ 0 ];
	const crossing = train.line.crossings[ 1 ], spot = along( train.line.way, ( crossing.from + crossing.to ) / 2, {} );
	Object.assign( train, { d: Math.max( train.long, crossing.from - 200 ), dir: 1 } );
	const [ east, north ] = [ spot.e, spot.n ];
	const drivers = createDrivers( net, kinds, 230, random ), strollers = createStrollers( net, 60, 120, () => false, random );
	let over = 0, struck = 0, shut = 0, passed = 0;
	for ( let t = 0; t < 110; t += STEP ) {

		run.update( STEP, { east, north, clock: drivers.clock, cars: drivers.cars, folk: strollers.near } );
		strollers.update( STEP, { east, north, cars: drivers.cars, clock: drivers.clock, busy: 1, rails: run } );
		drivers.update( STEP, { ground: () => 0, east, north, people: strollers.crossing, folk: strollers.near, rails: run } );
		if ( crossing.shut ) shut ++;
		const there = train.d > crossing.from && train.d - train.long < crossing.to;
		if ( there ) over ++;
		if ( train.d - train.long > crossing.to ) passed ++;
		if ( there ) for ( const car of train.cars ) {

			const inside = ( e, n, r ) => { const de = e - car.e, dn = n - car.n, ue = Math.sin( car.heading ), un = Math.cos( car.heading ); return Math.abs( de * ue + dn * un ) < car.length / 2 && Math.abs( de * un - dn * ue ) < 1.45 + r; };
			for ( const it of drivers.cars ) if ( it.on && train.speed > 1 && inside( it.e, it.n, 0.5 ) ) struck ++;
			for ( const it of strollers.folk ) if ( it.on && train.speed > 1 && inside( it.e, it.n, 0.1 ) ) struck ++;

		}

	}

	console.log( { over, struck, shut, passed } );
	assert.ok( over > 0 && passed > 0, 'the train went over the crossing' );
	assert.ok( shut > over, 'shut before it came' );
	assert.equal( struck, 0, 'with nobody on it' );

} );
