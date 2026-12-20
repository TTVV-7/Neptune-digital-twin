// npm run test:drive-traffic: World Drive's made-up traffic's rules (src/drive-app/traffic-rules.js),
// in node, no browser: the roads read from a vector tile as OpenFreeMap serves them (written here by
// scripts/lib/road-tile.mjs, OpenMapTiles' schema), joined where they meet (and across tiles' edges),
// cars on their side of the road, never the wrong way up a one-way street, slowing behind the car
// ahead and for the player's car, turning round at a dead end.

import { knockAlong } from '../src/drive-app/traffic-rules.js';
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { roadTile } from './lib/road-tile.mjs';
import { ROADS, driveOn, drivesLeft, nextEdge, placeOn, roadNetwork, roadsOf, startEdge, tileOf, tilesNear } from '../src/drive-app/traffic-rules.js';

const M = 111320;
const AT = { lat: 49.2827, lon: - 123.1207 };
// ( e, n ) m from AT as [ lat, lon ].
const p = ( e, n ) => [ AT.lat + n / M, AT.lon + e / ( M * Math.cos( AT.lat * Math.PI / 180 ) ) ];
// A crossroads: a two-way primary east-west through AT, a one-way minor street north-south through
// it (going north), a dead-end tertiary off to the north-east, and a tunnel (no cars).
const ROADS_HERE = [
	{ kind: 'primary', oneway: 0, points: [ p( - 400, 0 ), p( 0, 0 ), p( 400, 0 ) ] },
	{ kind: 'minor', oneway: 1, points: [ p( 0, - 300 ), p( 0, 0 ), p( 0, 300 ) ] },
	{ kind: 'tertiary', oneway: 0, points: [ p( 400, 0 ), p( 400, 200 ) ] },
	{ kind: 'primary', oneway: 0, brunnel: 'tunnel', points: [ p( - 400, 100 ), p( 400, 100 ) ] },
	{ kind: 'path', oneway: 0, points: [ p( - 100, - 100 ), p( 100, - 100 ) ] },
];
const TILE = tileOf( AT.lat, AT.lon );
const roads = roadsOf( roadTile( ROADS_HERE, TILE ), TILE );
const network = roadNetwork( roads, AT );
const seeded = ( seed = 1 ) => () => ( seed = ( seed * 16807 ) % 2147483647 ) / 2147483647;

describe( 'World Drive: made-up traffic', () => {

	test( 'the roads in a tile: cars\' roads only, no tunnels, where they are', () => {

		assert.deepEqual( roads.map( r => r.kind ), [ 'primary', 'minor', 'tertiary' ] );
		assert.equal( roads[ 1 ].oneway, 1 );
		const [ lat, lon ] = roads[ 0 ].points[ 1 ];
		assert.ok( Math.abs( lat - AT.lat ) * M < 2 && Math.abs( lon - AT.lon ) * M * 0.65 < 2 );

	} );

	test( 'the tiles round a place', () => {

		assert.equal( tilesNear( AT.lat, AT.lon, 10 ).length, 1 );
		const { u, v } = tileOf( AT.lat, AT.lon );
		assert.ok( u > 0 && u < 1 && v > 0 && v < 1 );
		assert.ok( tilesNear( AT.lat, AT.lon, 3000 ).length === 9 );

	} );

	test( 'joined at the crossroads, a one-way street one way only', () => {

		const middle = network.nodes.findIndex( n => Math.hypot( n.e, n.n ) < 1 );
		assert.ok( middle >= 0 );
		// Out of the crossroads: east, west and north (the one-way minor street), never south.
		const ways = network.nodes[ middle ].out.map( e => Math.round( e.way ) ).sort( ( a, b ) => a - b );
		assert.deepEqual( ways, [ 0, 90, 270 ] );

	} );

	test( 'road ends a metre or two apart (a tile\'s edge) are one junction', () => {

		const split = roadNetwork( [ { kind: 'primary', oneway: 0, points: [ p( 0, 0 ), p( 100, 0 ) ] }, { kind: 'primary', oneway: 0, points: [ p( 101.5, 0.5 ), p( 200, 0 ) ] } ], AT );
		assert.equal( split.nodes.length, 3 );

	} );

	test( 'on their own side: the right here, the left in London', () => {

		const east = network.edges.find( e => e.kind === 'primary' && Math.round( e.way ) === 90 );
		const at = placeOn( network, east, 10 );
		assert.ok( at.n < - 3 && at.n > - 4, `${ at.n }` );
		assert.ok( Math.abs( placeOn( network, east, 10, true ).n - 3.5 ) < 0.01 );
		// (A one-way street's cars keep to its middle.)
		const north = network.edges.find( e => e.kind === 'minor' );
		assert.ok( Math.abs( placeOn( network, north, 10 ).e ) < 0.01 );
		assert.equal( drivesLeft( 51.5, - 0.12 ), true );
		assert.equal( drivesLeft( 35.68, 139.76 ), true );
		assert.equal( drivesLeft( - 33.86, 151.21 ), true );
		assert.equal( drivesLeft( AT.lat, AT.lon ), false );
		assert.equal( drivesLeft( 48.86, 2.35 ), false );

	} );

	test( 'at a junction mostly straight on, at a dead end round, never the wrong way', () => {

		const random = seeded( 7 );
		const east = network.edges.find( e => e.kind === 'primary' && Math.round( e.way ) === 90 && network.nodes[ e.from ].e < - 1 );
		let straight = 0;
		for ( let i = 0; i < 200; i ++ ) if ( Math.round( nextEdge( network, east, random ).way ) === 90 ) straight ++;
		assert.ok( straight > 120, `${ straight }` );
		// Never south down the one-way street.
		for ( let i = 0; i < 200; i ++ ) assert.notEqual( Math.round( nextEdge( network, east, random ).way ), 180 );
		const deadEnd = network.edges.find( e => e.kind === 'tertiary' && Math.round( e.way ) === 0 );
		assert.equal( Math.round( nextEdge( network, deadEnd, random ).way ), 180 );

	} );

	test( 'they drive on, slow behind the car ahead and for the player\'s car', () => {

		const east = network.edges.find( e => e.kind === 'primary' && Math.round( e.way ) === 90 && network.nodes[ e.from ].e < - 1 );
		const lead = { edge: east, s: 60, speed: 0, length: 4.5, pace: 0 };
		const follow = { edge: east, s: 20, speed: 14, length: 4.5 };
		const cars = [ lead, follow ];
		for ( let i = 0; i < 100; i ++ ) driveOn( network, cars, 0.1, null, seeded( 3 ) );
		assert.equal( lead.s, 60 );
		assert.ok( follow.s < 60 - 4.5 - 8, `${ follow.s }` );
		assert.ok( follow.speed < 1 );
		// The player's car stopped in its lane 40 m ahead.
		const car = { edge: east, s: 100, speed: 14, length: 4.5 };
		const lane = placeOn( network, east, 140 );
		for ( let i = 0; i < 100; i ++ ) driveOn( network, [ car ], 0.1, { e: lane.e, n: lane.n }, seeded( 3 ) );
		assert.ok( car.s < 140 - 5 && car.speed < 1, `${ car.s } ${ car.speed }` );
		// Free, it goes at its road's speed and on to the next edge.
		const free = { edge: east, s: 0, speed: ROADS.primary.speed, length: 4.5 };
		driveOn( network, [ free ], 30, null, seeded( 5 ) );
		assert.notEqual( free.edge, east );

	} );

	test( 'a place to start: on a road the right distance off', () => {

		const random = seeded( 11 );
		for ( let i = 0; i < 50; i ++ ) {

			const { edge, s } = startEdge( network, 0, 0, 150, 450, random );
			const a = network.nodes[ edge.from ], b = network.nodes[ edge.to ], t = s / edge.length;
			const d = Math.hypot( a.e + ( b.e - a.e ) * t, a.n + ( b.n - a.n ) * t );
			assert.ok( d >= 140 && d <= 460 );

		}

		assert.equal( startEdge( network, 0, 0, 5000, 6000, random ), null );
		// (On the very road the player's on, too: a long one through the middle.)
		const close = Array.from( { length: 40 }, () => startEdge( network, 0, 0, 5, 40, random ) ).filter( Boolean );
		assert.ok( close.length > 0 );

	} );

	test( 'a car hit is knocked the way the player\'s car is going, backwards when it backs into it', () => {

		const near = ( a, b ) => Math.abs( a.x - b.x ) < 1e-9 && Math.abs( a.z - b.z ) < 1e-9;
		// Facing north (scene +z), and east (scene -x: east is -x in the scene).
		assert.ok( near( knockAlong( 0 ), { x: - 0, z: 1 } ) );
		assert.ok( near( knockAlong( 90, { x: - 0.5, z: 0 } ), { x: - 1, z: 0 } ) );
		// Going forwards: along the nose; backing up (moving the other way): the other way.
		assert.ok( near( knockAlong( 0, { x: 0, z: 0.3 } ), { x: 0, z: 1 } ) );
		assert.ok( near( knockAlong( 0, { x: 0.01, z: - 0.3 } ), { x: 0, z: - 1 } ) );
		assert.ok( near( knockAlong( 90, { x: 0.4, z: 0 } ), { x: 1, z: 0 } ) );

	} );

} );
