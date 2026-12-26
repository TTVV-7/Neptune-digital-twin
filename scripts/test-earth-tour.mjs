// npm run test:earth-tour: the sights and goals on the real 3D Earth (src/drive-app/earth-roads.js,
// city/goals.js's order there): the open map's tiles as streets the way there can be found on, real
// ones round downtown Vancouver, the nearest street to a sight, and the line laid on the ground.

import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { describe, test } from 'node:test';
import { KINDS, createGoals } from '../src/drive-app/city/goals.js';
import { createWays } from '../src/drive-app/city/sight-rules.js';
import { between, layWay, middleOf, nearestStreet, prepareWay, someStreet, squareOf } from '../src/drive-app/earth-roads.js';
import { roadsOf, tileOf } from '../src/drive-app/traffic-rules.js';

const ORIGIN = { lat: 49.2847, lon: - 123.1224 };
const spotOf = ( lat, lon ) => [ ( lon - ORIGIN.lon ) * 111320 * Math.cos( ORIGIN.lat * Math.PI / 180 ), ( lat - ORIGIN.lat ) * 111320 ];
const FIXTURES = new URL( './fixtures/traffic-vancouver/', import.meta.url );
const squares = readdirSync( FIXTURES ).map( file => {

	const key = file.replace( '.pbf', '' ).replaceAll( '-', '/' ), [ z, x, y ] = key.split( '/' ).map( Number );
	return squareOf( roadsOf( readFileSync( new URL( file, FIXTURES ) ), { x, y, z } ), key, middleOf( key ), spotOf );

} );

describe( 'the streets', () => {

	test( 'a tile\'s middle is in the tile', () => {

		for ( const key of [ '14/2588/5606', '14/8000/5000', '14/16383/9000' ] ) {

			const { lat, lon } = middleOf( key ), { x, y, u, v } = tileOf( lat, lon );
			assert.equal( `14/${ x }/${ y }`, key );
			assert.ok( Math.abs( u - 0.5 ) < 1e-6 && Math.abs( v - 0.5 ) < 1e-6 );

		}

	} );

	test( 'a way is found across two tiles, along streets, one after another', () => {

		const ways = createWays( squares );
		// Downtown to Science World's end of False Creek, and out to the West End.
		for ( const [ lat, lon ] of [ [ 49.2745, - 123.1040 ], [ 49.2880, - 123.1400 ] ] ) {

			const [ east, north ] = spotOf( lat, lon ), way = ways.route( { east: 0, north: 0 }, { east, north } );
			assert.ok( way?.length > 5 );
			const end = way.at( - 1 );
			// (As near as any street there is, these being tiles of the bigger ones only.)
			const nearest = nearestStreet( squares, east, north, 400 );
			assert.ok( Math.hypot( end.east - east, end.north - north ) <= nearest.away + 1, 'gets there' );
			let long = 0;
			for ( let i = 1; i < way.length; i ++ ) long += Math.hypot( way[ i ].east - way[ i - 1 ].east, way[ i ].north - way[ i - 1 ].north );
			const straight = Math.hypot( east, north );
			assert.ok( long >= straight * 0.8 && long < straight * 2.2, `${ long } for ${ straight }` );
			for ( const spot of way ) assert.ok( nearestStreet( squares, spot.east, spot.north, 2 ), 'on a street all the way' );

		}

	} );

	test( 'a one-way street drawn against its traffic is turned round, and marked', () => {

		const points = [ [ 49.28, - 123.12 ], [ 49.281, - 123.12 ] ];
		const key = '14/2588/5607', square = squareOf( [ { kind: 'minor', oneway: - 1, points } ], key, middleOf( key ), spotOf );
		const [ [ flat ] ] = square.roads;
		assert.ok( flat[ 1 ] > flat[ 3 ], 'south now' );
		assert.equal( square.lanes[ flat.join() ][ 3 ] & 16, 16 );

	} );

	test( 'the nearest street, and somewhere on one', () => {

		const near = nearestStreet( squares, 0, 0, 200 );
		assert.ok( near.away < 80 && Math.abs( Math.hypot( near.east, near.north ) - near.away ) < 1e-6 );
		assert.equal( nearestStreet( squares, 90000, 0, 200 ), null );
		for ( const r of [ 0, 0.4, 0.999 ] ) {

			const spot = someStreet( squares, 0, 0, 350, 1000, () => r );
			assert.ok( spot.away > 350 && spot.away < 1000 );

		}

		assert.equal( someStreet( [], 0, 0, 350, 1000 ), null );

	} );

	test( 'the roads asked for along the way there', () => {

		const stops = between( ORIGIN, { lat: 49.3, lon: - 123.1 } );
		assert.deepEqual( stops[ 0 ], ORIGIN );
		assert.ok( Math.abs( stops.at( - 1 ).lat - 49.3 ) < 1e-9 );
		assert.ok( stops.length >= 3 && stops.length <= 24 );
		assert.equal( between( ORIGIN, { lat: 48, lon: - 122 } ).length, 24, 'never more than so many' );
		assert.equal( between( ORIGIN, ORIGIN ).length, 2 );

	} );

} );

describe( 'the line on the ground', () => {

	// Ground rising 1 m in 10, a bridge 9 m over it from 100 m on, a parked car at 48 m.
	const way = () => prepareWay( [ { east: 0, north: 0, h: null, name: '', fork: false }, { east: 0, north: 200, h: null, name: 'A St', fork: true } ] );
	const flat = n => n / 10;

	test( 'a spot every few metres, laid a few looks at a time', () => {

		const line = way();
		assert.ok( line.length > 30 );
		assert.equal( line.at( - 1 ).fork, true );
		let looked = 0;
		layWay( line, 0, { y: 0, now: 1, looks: 6, look: ( e, n ) => { looked ++; return flat( n ); } } );
		assert.equal( looked, 6 );
		assert.equal( line.filter( spot => spot.h !== null ).length, 6 );

	} );

	test( 'under a bridge it stays on the street, and over a car in the picture it\'s level', () => {

		const line = way();
		const look = ( e, n, top, depth ) => {

			const ground = flat( n ) + ( Math.abs( n - 48 ) < 3 ? 1.5 : 0 ), deck = n > 100 ? flat( n ) + 9 : null;
			const seen = [ deck, ground ].filter( v => v !== null && v <= top && v >= top - depth );
			return seen.length ? Math.max( ...seen ) : null;

		};
		for ( let i = 0; i < 12; i ++ ) layWay( line, 0, { y: 0, now: 1, look } );
		for ( const spot of line ) assert.ok( Math.abs( spot.h - flat( spot.north ) ) < 0.7, `${ spot.north }: ${ spot.h }` );

	} );

	test( 'with nothing loaded there it goes on level, and is looked for till it\'s found', () => {

		const line = way();
		for ( let i = 0; i < 12; i ++ ) layWay( line, 0, { y: 5, now: 1, look: () => null } );
		assert.ok( line.every( spot => spot.h === 5 ) );
		for ( let i = 0; i < 12; i ++ ) layWay( line, 0, { y: 5, now: 4, look: () => 3 } );
		assert.equal( line[ 2 ].h, 3 );
		assert.equal( line.at( - 1 ).h, 3 );
		for ( let i = 0; i < 12; i ++ ) layWay( line, 0, { y: 3, now: 9, look: () => 2.5 } );
		assert.equal( line[ 2 ].h, 2.5, 'finer ground, near the ride' );
		assert.equal( line.at( - 1 ).h, 3, 'far off it waits' );

	} );

	test( 'the ground come in far under the guess, it\'s found from where the ride has landed', () => {

		const line = way(), at = height => ( e, n, top, depth ) => height <= top && height >= top - depth ? height : null;
		for ( let i = 0; i < 12; i ++ ) layWay( line, 0, { y: 0, now: 1, look: () => null } );
		for ( let i = 0; i < 24; i ++ ) layWay( line, 0, { y: - 13, now: 4 + i / 60, look: at( - 13 ) } );
		assert.ok( line.every( spot => spot.h === - 13 ), JSON.stringify( line.map( s => s.h ) ) );

	} );

} );

describe( 'the goals there', () => {

	const FIRST = [ 'reach', 'traffic', 'fast' ];

	test( 'in their own order, and none that needs City Drive\'s things', () => {

		const goals = createGoals( { first: FIRST, has: need => need === 'traffic' || need === 'places', pickPlace: () => ( { name: 'Canada Place', east: 0, north: 500, away: 500 } ) } );
		const seen = Array.from( { length: 60 }, () => goals.next().id );
		assert.deepEqual( seen.slice( 0, 3 ), FIRST );
		assert.deepEqual( [ ...new Set( seen ) ].sort(), [ 'air', 'drive', 'fast', 'flip', 'race', 'reach', 'traffic' ] );

	} );

	test( 'cars smashed in traffic count', () => {

		const goals = createGoals( { first: [ 'traffic' ] } );
		assert.equal( goals.next().text, 'Smash 3 cars in traffic' );
		assert.equal( goals.tell( { kind: 'smashed' } ), null );
		goals.tell( { kind: 'hit', name: 'Parked car' } );
		goals.tell( { kind: 'smashed' } );
		assert.equal( goals.tell( { kind: 'smashed' } ).done.id, 'traffic' );
		assert.ok( KINDS.traffic.needs );

	} );

} );
