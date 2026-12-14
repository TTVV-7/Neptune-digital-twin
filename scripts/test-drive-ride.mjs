// npm run test:drive-ride: ride mode's sums (src/drive-app/ride-rules.js), its sensors' byte layouts
// (ride-sensors.js, the Bluetooth SIG's Heart Rate, Cycling Power, CSC and FTMS) and its .FIT file
// (ride-fit.js): header, messages and CRC; and the set routes (ride-route.js, ride-routes.json):
// where a rider is along one, the steering that keeps them on it, and what's coming up.

import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { addTo, easeGrade, headwindOf, newTotals, shouldSend, speedStep, steadySpeed, summaryOf, trainerGrade, windWords } from '../src/drive-app/ride-rules.js';
import { cadenceOf, isApple, parseCsc, parseHeartRate, parseIndoorBike, parsePower, simulationBytes } from '../src/drive-app/ride-sensors.js';
import { crcOf, fitOf } from '../src/drive-app/ride-fit.js';
import { bearingOf, climbsOf, comingUp, follow, locate, offsetOf, profileAhead, routeOf, steerOf, turnOf } from '../src/drive-app/ride-route.js';
import { ARCH_BACK, archSpot, groundOf } from '../src/drive-app/ride-arch.js';
import { readFileSync } from 'node:fs';

const ROUTES = JSON.parse( readFileSync( new URL( '../src/drive-app/ride-routes.json', import.meta.url ) ) );

const view = bytes => new DataView( Uint8Array.from( bytes ).buffer );
const kmh = ( watts, grade ) => steadySpeed( watts, grade ) * 3.6;

describe( 'ride physics', () => {

	test( 'speeds for watts are a road bike\'s', () => {

		// About what any bike computer's virtual speed says for a 75 kg rider.
		assert.ok( kmh( 200, 0 ) > 31 && kmh( 200, 0 ) < 37, kmh( 200, 0 ) );
		assert.ok( kmh( 300, 0 ) > kmh( 200, 0 ) );
		assert.ok( kmh( 200, 0.05 ) > 13 && kmh( 200, 0.05 ) < 17, kmh( 200, 0.05 ) );
		assert.ok( kmh( 250, 0.1 ) < 12 );
		// Coasting down 5%: about 50 km/h.
		assert.ok( kmh( 0, - 0.05 ) > 40 && kmh( 0, - 0.05 ) < 60, kmh( 0, - 0.05 ) );

	} );

	test( 'the real wind: a headwind slows, a tailwind helps, a crosswind barely', () => {

		// A 10 m/s wind (36 km/h, 10 m up) blowing toward the south: from the north.
		const southward = { east: 0, north: - 10 };
		// Riding north, into it: 6 m/s at the rider's height against.
		assert.ok( Math.abs( headwindOf( southward, 0 ) - 6 ) < 1e-9 );
		assert.ok( Math.abs( headwindOf( southward, 180 ) + 6 ) < 1e-9 );
		assert.ok( Math.abs( headwindOf( southward, 90 ) ) < 1e-9 );
		const calm = kmh( 200, 0 );
		const into = steadySpeed( 200, 0, undefined, headwindOf( southward, 0 ) ) * 3.6;
		const behind = steadySpeed( 200, 0, undefined, headwindOf( southward, 180 ) ) * 3.6;
		assert.ok( into < calm - 8, `${ into } vs ${ calm }` );
		assert.ok( behind > calm + 8, `${ behind } vs ${ calm }` );
		assert.equal( windWords( southward, 0 ), 'Headwind 22 km/h' );
		assert.equal( windWords( southward, 180 ), 'Tailwind 22 km/h' );
		assert.equal( windWords( southward, 90 ), 'Crosswind 22 km/h' );
		assert.equal( windWords( { east: 0.5, north: 0 }, 0 ), '' );
		assert.equal( windWords( null, 0 ), '' );

	} );

	test( 'no watts on a climb stops it, and never rolls back', () => {

		let speed = 5;
		for ( let i = 0; i < 200; i ++ ) speed = speedStep( { speed, watts: 0, grade: 0.08, dt: 0.05 } );
		assert.equal( speed, 0 );

	} );

	test( 'the mesh\'s steps are not hills: grades capped and eased', () => {

		assert.equal( easeGrade( NaN, 0.6, 1 ), 0.2 );
		const eased = easeGrade( 0, 0.2, 1 );
		assert.ok( eased > 0 && eased < 0.03, eased );
		assert.equal( trainerGrade( 0.05 ), 500 );
		assert.equal( trainerGrade( 0.05, { difficulty: 0.5 } ), 250 );
		assert.equal( trainerGrade( - 0.04, { downhill: false } ), 0 );
		assert.equal( shouldSend( null, 0, 0 ), true );
		assert.equal( shouldSend( 100, 400, 500 ), false );
		assert.equal( shouldSend( 100, 400, 1200 ), true );
		assert.equal( shouldSend( 100, 120, 1200 ), false );
		assert.equal( shouldSend( 100, 120, 3500 ), true );

	} );

	test( 'a ride adds up', () => {

		const totals = newTotals();
		for ( let i = 0; i < 120; i ++ ) addTo( totals, { dt: 1, watts: i < 60 ? 200 : 300, hr: 140, cadence: 90, metres: 9, height: i * 0.5, speed: 9 } );
		const s = summaryOf( totals );
		assert.equal( s.seconds, 120 );
		assert.equal( s.km, 1.08 );
		assert.equal( Math.round( s.avgWatts ), 250 );
		assert.equal( s.maxWatts, 300 );
		assert.ok( s.np >= s.avgWatts );
		assert.equal( s.avgHr, 140 );
		assert.ok( s.climb > 55 && s.climb <= 60, s.climb );
		assert.equal( Math.round( s.kj ), 30 );

	} );

} );

describe( 'sensor bytes', () => {

	test( 'heart rate, one byte or two', () => {

		assert.deepEqual( parseHeartRate( view( [ 0x00, 142 ] ) ), { hr: 142 } );
		assert.deepEqual( parseHeartRate( view( [ 0x01, 0x2c, 0x01 ] ) ), { hr: 300 } );

	} );

	test( 'cycling power, with crank data for cadence', () => {

		// Flags 0x20 (crank revolution data), 250 W, 10 revs at time 1024; then 11 revs 0.667 s later.
		const first = parsePower( view( [ 0x20, 0x00, 250, 0, 10, 0, 0x00, 0x04 ] ) );
		assert.equal( first.watts, 250 );
		assert.equal( first.cadence, undefined );
		const next = parsePower( view( [ 0x20, 0x00, 0xfa, 0, 11, 0, 0xab, 0x06 ] ), first.crank );
		assert.equal( next.cadence, 90 );
		// With pedal balance and wheel data ahead of the crank's.
		const full = parsePower( view( [ 0x31, 0x00, 0x2c, 0x01, 50, 1, 0, 0, 0, 0, 0, 5, 0, 0, 0 ] ) );
		assert.equal( full.watts, 300 );
		assert.deepEqual( full.crank, { revs: 5, time: 0 } );

	} );

	test( 'cadence counters wrap', () => {

		assert.equal( cadenceOf( { revs: 0xffff, time: 0xff00 }, { revs: 0, time: 0x0100 }, 1024 ), 120 );
		assert.equal( cadenceOf( { revs: 3, time: 10 }, { revs: 3, time: 10 }, 1024 ), undefined );
		assert.equal( parseCsc( view( [ 0x02, 4, 0, 0, 4 ] ) ).crank.revs, 4 );

	} );

	test( 'indoor bike data: speed (bit 0 clear), cadence, power, heart rate', () => {

		const out = parseIndoorBike( view( [ 0x44, 0x02, 0xb8, 0x0b, 180, 0, 0xc8, 0x00, 133 ] ) );
		assert.equal( out.cadence, 90 );
		assert.equal( out.watts, 200 );
		assert.equal( out.hr, 133 );
		assert.ok( Math.abs( out.speed * 3.6 - 30 ) < 1e-9 );

	} );

	test( 'the grade as a trainer takes it', () => {

		const bytes = [ ...new Uint8Array( simulationBytes( 550 ) ) ];
		assert.deepEqual( bytes, [ 0x11, 0, 0, 0x26, 0x02, 40, 51 ] );
		const down = new DataView( simulationBytes( - 300 ) );
		assert.equal( down.getInt16( 3, true ), - 300 );

	} );

	test( 'an iPad that says it\'s a Mac is an Apple device', () => {

		assert.equal( isApple( { userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', maxTouchPoints: 5 } ), true );
		assert.equal( isApple( { userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', maxTouchPoints: 0 } ), false );
		assert.equal( isApple( { userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)' } ), true );
		assert.equal( isApple( { userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/131' } ), false );

	} );

} );

describe( 'the .FIT file', () => {

	test( 'a header, messages and a CRC that checks', () => {

		const start = Date.parse( '2026-12-13T17:00:00Z' );
		const samples = Array.from( { length: 60 }, ( _, i ) => ( { t: start + i * 1000, lat: 37.8 + i * 1e-4, lon: - 122.47, alt: 20, hr: 140, cadence: 88, watts: 220, metres: i * 9, speed: 9 } ) );
		const totals = newTotals();
		for ( let i = 0; i < 60; i ++ ) addTo( totals, { dt: 1, watts: 220, hr: 140, cadence: 88, metres: 9, speed: 9 } );
		const bytes = fitOf( { start, samples, summary: summaryOf( totals ) } );
		const head = new DataView( bytes.buffer );
		assert.equal( head.getUint8( 0 ), 14 );
		assert.equal( String.fromCharCode( ...bytes.slice( 8, 12 ) ), '.FIT' );
		assert.equal( head.getUint32( 4, true ), bytes.length - 16 );
		assert.equal( crcOf( bytes.subarray( 0, 14 ) ), 0 );
		assert.equal( crcOf( bytes ), 0 );
		// 60 records of 31 bytes (a header byte and 30 of fields), and more besides.
		assert.ok( bytes.length > 60 * 31 );

	} );

} );

describe( 'set routes', () => {

	const routes = ROUTES.routes.map( routeOf );
	// A step m east and north of a point.
	const moved = ( [ lat, lon ], east, north ) => [ lat + north / 6371008.8 * 180 / Math.PI, lon + east / ( 6371008.8 * Math.cos( lat * Math.PI / 180 ) ) * 180 / Math.PI ];

	test( 'the routes are whole roads, credited, every 10 m', () => {

		assert.match( ROUTES.licence, /OpenStreetMap contributors/ );
		assert.match( ROUTES.licence, /Open Database License/ );
		assert.match( ROUTES.licence, /Copernicus/ );
		assert.ok( routes.length >= 3 );
		for ( const route of routes ) {

			assert.ok( route.length > 2000, route.id );
			// No jumps: each point 10 m on from the last, along the road.
			for ( let i = 1; i < route.points.length; i ++ ) assert.ok( Math.hypot( ...offsetOf( route.points[ i - 1 ], route.points[ i ] ) ) < 10.5, `${ route.id } ${ i }` );
			assert.ok( route.climbs.length >= 1, route.id );
			assert.ok( route.climb > 50, route.id );

		}

	} );

	test( 'a climb is found, its dips and flats aside', () => {

		const step = 10;
		// 500 m flat, 1 km at 6%, 300 m down, 500 m at 2% (too gentle), then 400 m at 8%.
		const h = [];
		let y = 100;
		const add = ( metres, grade ) => {

			for ( let i = 0; i < metres / step; i ++ ) h.push( y += grade * step );

		};
		h.push( y );
		add( 500, 0 );
		add( 1000, 0.06 );
		add( 300, - 0.05 );
		add( 500, 0.02 );
		add( 400, 0.08 );
		const climbs = climbsOf( h, step );
		assert.equal( climbs.length, 2 );
		assert.ok( Math.abs( climbs[ 0 ].from - 500 ) <= 10 && Math.abs( climbs[ 0 ].to - 1500 ) <= 10, JSON.stringify( climbs[ 0 ] ) );
		assert.ok( Math.abs( climbs[ 0 ].grade - 0.06 ) < 0.003 );
		assert.ok( climbs[ 1 ].gain >= 32 );

	} );

	test( 'where a rider is along the road, and how far off it', () => {

		const route = routes[ 0 ];
		const p = route.at( 500 );
		const at = locate( route, p, 480 );
		assert.ok( Math.abs( at.along - 500 ) < 1, at.along );
		assert.ok( at.off < 0.5 );
		// 8 m to one side of the road.
		const b = bearingOf( route.at( 495 ), route.at( 505 ) ) * Math.PI / 180;
		const side = moved( p, Math.cos( b ) * 8, - Math.sin( b ) * 8 );
		const off = locate( route, side, 480 );
		assert.ok( Math.abs( off.off - 8 ) < 1.5, off.off );
		assert.ok( Math.abs( off.along - 500 ) < 3, off.along );

	} );

	test( 'the steering turns toward the road ahead, and is full lock when far off it', () => {

		const route = routes[ 0 ];
		const p = route.at( 300 );
		const ahead = bearingOf( p, route.at( 310 ) );
		assert.ok( Math.abs( steerOf( route, p, ahead, 5, 300 ).steer ) < 0.6 );
		// Facing 60° right of the road: steer left.
		assert.ok( steerOf( route, p, ahead + 60, 5, 300 ).steer < - 0.9 );
		assert.ok( steerOf( route, p, ahead - 60, 5, 300 ).steer > 0.9 );
		assert.equal( turnOf( 350, 10 ), 20 );
		assert.equal( turnOf( 10, 350 ), - 20 );

	} );

	test( 'a rider steered by it rides the whole route to the finish', () => {

		for ( const route of routes ) {

			const rider = follow( route );
			let spot = route.at( 0 ), heading = route.start.heading;
			const speed = 6, dt = 0.1;
			let worst = 0, puts = 0;
			for ( let t = 0; t < route.length / speed * 1.5 && ! rider.done; t += dt ) {

				const { steer, put } = rider.step( { lat: spot[ 0 ], lon: spot[ 1 ] }, heading, speed, true, dt );
				if ( put ) puts ++;
				// The bike's own turning (drive.js): a rate easing from 70 to 28 °/s by 15 m/s.
				heading += steer * ( 70 - 42 * Math.min( 1, speed / 15 ) ) * dt;
				const r = heading * Math.PI / 180;
				spot = moved( spot, Math.sin( r ) * speed * dt, Math.cos( r ) * speed * dt );
				worst = Math.max( worst, rider.off );

			}

			assert.ok( rider.done, `${ route.id } got to ${ rider.along }` );
			assert.equal( puts, 0, route.id );
			assert.ok( worst < 6, `${ route.id }: ${ worst.toFixed( 1 ) } m off at worst` );

		}

	} );

	test( 'off the road or stuck, the rider is put back on it, a little on', () => {

		const route = routes[ 0 ];
		const rider = follow( route );
		const start = route.at( 0 );
		rider.step( { lat: start[ 0 ], lon: start[ 1 ] }, route.start.heading, 5, true, 0.1 );
		let put = null;
		// Stuck against something, pedalling.
		for ( let t = 0; t < 3.2 && ! put; t += 0.1 ) put = rider.step( { lat: start[ 0 ], lon: start[ 1 ] }, route.start.heading, 0, true, 0.1 ).put;
		assert.ok( put );
		assert.ok( Math.hypot( put.de, put.dn ) > 3 && Math.hypot( put.de, put.dn ) < 12 );
		// Coasting to a stop isn't stuck.
		const coasting = follow( route );
		let none = null;
		for ( let t = 0; t < 5; t += 0.1 ) none ??= coasting.step( { lat: start[ 0 ], lon: start[ 1 ] }, route.start.heading, 0, false, 0.1 ).put;
		assert.equal( none, null );
		// 40 m off the road for 2 s.
		const off = follow( route );
		const far = moved( start, 40, 0 );
		let back = null;
		for ( let t = 0; t < 2.5 && ! back; t += 0.1 ) back = off.step( { lat: far[ 0 ], lon: far[ 1 ] }, 0, 6, true, 0.1 ).put;
		assert.ok( back );
		assert.ok( Math.abs( Math.hypot( back.de, back.dn ) - 40 ) < 12 );

	} );

	test( 'what\'s coming up: the climb ahead, its top and the finish', () => {

		const route = routeOf( { id: 't', name: 'T', step: 10, points: Array.from( { length: 301 }, ( _, i ) => [ 37 + i * 10 / 111195, - 122, i < 100 ? 50 : i < 250 ? 50 + ( i - 100 ) * 0.7 : 155 ] ) } );
		const before = comingUp( route, 400 );
		assert.equal( before.toFinish, 2600 );
		assert.equal( before.climb.on, false );
		assert.equal( before.climb.start, 600 );
		assert.ok( Math.abs( before.climb.grade - 0.07 ) < 0.002 );
		const on = comingUp( route, 1500 );
		assert.equal( on.climb.on, true );
		assert.equal( on.climb.top, 1000 );
		assert.ok( Math.abs( on.climb.left - 70 ) < 1 );
		assert.equal( comingUp( route, 2700 ).climb, undefined );
		const profile = profileAhead( route, 2800, 2000, 20 );
		assert.equal( profile.at( - 1 ).along, 3000 );

	} );

} );

describe( 'finish arch', () => {

	test( 'stands across the road at each route\'s end, facing the way ridden', () => {

		for ( const route of ROUTES.routes.map( routeOf ) ) {

			const spot = archSpot( route );
			const end = route.at( route.length );
			const back = Math.hypot( ...offsetOf( [ spot.lat, spot.lon ], end ) );
			assert.ok( Math.abs( back - ARCH_BACK ) < 1, `${ route.id }: ${ back } m short of the end` );
			const last = bearingOf( route.at( route.length - 30 ), end );
			assert.ok( Math.abs( turnOf( last, spot.bearing ) ) < 45, `${ route.id }: faces ${ spot.bearing }, the road ${ last }` );

		}

	} );

	test( 'its ground is the middle of three probes, or the lower of two', () => {

		assert.equal( groundOf( [ 10, 12, 11 ] ), 11 );
		assert.equal( groundOf( [ 10, null, 14 ] ), 10 );
		assert.equal( groundOf( [ null, null, null ] ), null );

	} );

} );
