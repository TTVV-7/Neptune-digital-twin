// npm run test:city-airports: City Drive's airports, in node, no browser. The runways read from the
// open map's lines (airfields.js), what they're painted with (airfield-shapes.js), and taking off from one and
// landing on it (airfield-flight.js and src/plane.js) on a stand-in Driver, as test-drive-plane.mjs's.

import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { Box3, Group, Vector3 } from 'three';
import { Driver } from '../src/drive.js';
import { PlaneMode } from '../src/plane.js';
import { FIELD_RULES, GRADES, createAirfields, fieldAt } from '../src/drive-app/city/airfield-flight.js';
import { PLANES, TYPES, airfieldTest, hasAirfield, joinRunways, namesOf, parkPlanes, readAirfield, runwayStart } from '../src/drive-app/city/airfields.js';
import { layAirfield, runwayLights } from '../src/drive-app/city/airfield-shapes.js';

const DT = 1 / 60;
const LINE = 2, AREA = 3, POINT = 1;
// A made-up airport: a runway 09/27, 2,400 m by 45 m, mapped in two pieces; a taxiway beside it; an apron with six gates.
const features = [
	[ LINE, [ [ - 1200, 0 ], [ 100, 0 ] ], { subtype: 'airport', class: 'runway', ref: '09/27', surface: 'asphalt', width: 45 } ],
	[ LINE, [ [ 100, 0 ], [ 1200, 0 ] ], { subtype: 'airport', class: 'runway', ref: '09/27', surface: 'asphalt', width: 45 } ],
	[ LINE, [ [ - 1200, - 150 ], [ 1200, - 150 ] ], { subtype: 'airport', class: 'taxiway', ref: 'A' } ],
	[ AREA, [ [ - 200, - 400 ], [ 200, - 400 ], [ 200, - 200 ], [ - 200, - 200 ] ], { subtype: 'airport', class: 'apron', surface: 'concrete' } ],
	...[ - 150, - 90, - 30, 30, 90, 150 ].map( x => [ POINT, [ x, - 380 ], { subtype: 'airport', class: 'airport_gate' } ] ),
];

// (Its terminal, along the apron's south side: decimetres, as the city's buildings are.)
const terminal = [ [ - 2000, - 4400, 2000, - 4400, 2000, - 3850, - 2000, - 3850 ], 0, 140, '#ffffff', 0, 0 ];

describe( 'the map', () => {

	test( 'pieces of a runway are one runway, named from both its ends', () => {

		assert.ok( hasAirfield( features ) );
		const { record } = readAirfield( features, 2400 );
		assert.equal( record.runways.length, 1 );
		const [ r ] = record.runways;
		assert.equal( Math.round( Math.hypot( r.b[ 0 ] - r.a[ 0 ], r.b[ 1 ] - r.a[ 1 ] ) ), 2400 );
		assert.equal( r.width, 45 );
		assert.deepEqual( r.names, [ '09', '27' ] );
		assert.deepEqual( namesOf( '08R/26L', 98 ), [ '08R', '26L' ] );
		assert.equal( joinRunways( [] ).length, 0 );
		assert.equal( readAirfield( [ [ LINE, [ [ 0, 0 ], [ 9, 9 ] ], { subtype: 'power', class: 'line' } ] ], 2400 ), null );

	} );

	test( 'on it, beside it, and out past its end', () => {

		const { record } = readAirfield( features, 2400 ), field = airfieldTest( record );
		assert.ok( field.on( 0, 20 ) && ! field.on( 0, 30 ) && field.on( 0, 30, 10 ) );
		assert.ok( field.on( 0, - 300 ), 'the apron' );
		assert.ok( field.clear( 0, 120 ) && ! field.clear( 0, 400 ), 'nothing grows beside it' );
		assert.ok( field.clear( 1500, 0 ) && ! field.clear( 1500, 200 ), 'nor under the way in' );
		assert.equal( airfieldTest( null ), null );

	} );

	test( 'planes stand at the gates, clear of each other and of the runway', () => {

		const { record, gates } = readAirfield( features, 2400 );
		assert.equal( gates.length, 6 );
		const planes = parkPlanes( record, gates, [ terminal ], 2400 );
		assert.ok( planes.length >= 4, `${ planes.length } planes` );
		const field = airfieldTest( record );
		for ( const [ e, n, , type ] of planes ) {

			assert.ok( PLANES[ TYPES[ type ] ], 'a kind there is' );
			assert.ok( field.off( e, n ).runway > 30 );

		}

		for ( let i = 0; i < planes.length; i ++ ) for ( let j = 0; j < i; j ++ ) assert.ok( Math.hypot( planes[ i ][ 0 ] - planes[ j ][ 0 ], planes[ i ][ 1 ] - planes[ j ][ 1 ] ) > 9 );

	} );

	test( 'a start on the runway, facing down it', () => {

		const { record } = readAirfield( features, 2400 ), { at: [ east, north ], heading } = runwayStart( record, [ 0, 0 ], 2400 );
		assert.ok( airfieldTest( record ).off( east, north ).runway < 0 );
		assert.ok( Math.min( Math.abs( heading - 90 ), Math.abs( heading - 270 ) ) < 1, `heading ${ heading }` );
		assert.ok( Math.sign( east ) === ( Math.abs( heading - 90 ) < 1 ? - 1 : 1 ), 'most of it ahead' );

	} );

	test( 'painted and lit', () => {

		const { record } = readAirfield( features, 2400 ), sheets = layAirfield( record, { at: () => 3, half: 2400 } );
		for ( const part of [ 'apron', 'taxi', 'runway', 'white', 'yellow' ] ) assert.ok( sheets[ part ], part );
		const { lights, slopes, signs } = runwayLights( record, 2400 );
		assert.ok( lights.length > 150 );
		assert.equal( slopes.length, 2 );
		assert.deepEqual( signs.map( s => s[ 3 ] ).sort(), [ '09', '27' ] );

	} );

} );

// A Driver on the made-up airport's flat ground, 3 m up, heading down runway 09.
const { record } = readAirfield( features, 2400 );
function rig( { east = - 1100, north = 0, y = 3, speed = 0, heading = 90, field = true, top = 180 } = {} ) {

	const d = Object.create( Driver.prototype ), flashes = [];
	Object.assign( d, {
		keys: new Set(), pressedAt: new Map(), clock: 0, active: true, machine: null, fly: false, launch: true,
		east, north, y, heading, course: heading, speed, vy: 0, pitch: 0, roll: 0, steer: 0,
		gravity: 1, trickRate: 1, height: 1.5, front: 2, spec: { topSpeed: top }, centre: new Vector3( 0, 0.6, 0 ), entry: { pivot: new Group() }, ownBox: new Box3( new Vector3( - 1, 0, - 2.4 ), new Vector3( 1, 1.5, 2.4 ) ), firing: false,
		air: null, chute: null, boost: null, grounded: true, flying: false,
		score: 0, mult: 1, best: 0, bestJump: null, gauge: 0, runStart: 0, runAir: 0, bestAir: 0, lastTrick: - Infinity,
		hud: { flash: text => flashes.push( text ), setPending() {}, setPlane() {}, setScore() {}, tricks() {} },
		showChute() {}, onPlane() {}, onScore: null,
		cast: ( origin, dir, far ) => dir.y < - 0.5 && origin.y >= 3 && origin.y - 3 <= far ? { point: { y: 3 }, distance: origin.y - 3 } : null,
	} );
	if ( field ) d.airfield = createAirfields( { city: () => ( { data: { airport: record } } ), outskirts: () => null } );
	d.aircraft = new PlaneMode( d );
	return { d, plane: d.aircraft, flashes };

}

function fly( { d, plane }, seconds, keys = [], until = null ) {

	d.keys = new Set( keys );
	for ( let t = 0; t < seconds; t += DT ) { d.clock += DT; plane.update( DT ); if ( ! plane.on || until?.() ) return t; }
	return seconds;

}

describe( 'taking off and landing', () => {

	test( 'it stays on its wheels till it is fast enough, then climbs away', () => {

		const r = rig();
		r.plane.toggle();
		fly( r, 1.2, [ 'KeyW' ] );
		assert.equal( r.plane.phase, 'rolling' );
		assert.ok( Math.abs( r.d.y - 3 ) < 0.05, 'on the ground' );
		assert.ok( r.plane.fans < 0.05, 'its wheels down' );
		fly( r, 0.5, [ 'KeyW', 'Space' ] );
		assert.equal( r.plane.phase, 'rolling', 'too slow to lift off' );
		assert.ok( r.flashes.some( t => /Faster first/.test( t ) ) );
		const took = fly( r, 20, [ 'KeyW' ], () => r.d.speed * 3.6 > 131 );
		assert.ok( took > 2 && took < 6, `${ took } s to lift off speed` );
		assert.ok( r.flashes.some( t => /Space to take off/.test( t ) ) );
		fly( r, 1, [ 'KeyW', 'Space' ] );
		assert.equal( r.plane.phase, 'flying' );
		assert.ok( Math.atan2( r.plane.vy, r.d.speed ) < 0.45, 'no steeper than a plane goes' );
		fly( r, 6, [ 'KeyW', 'Space' ] );
		assert.ok( r.d.y > 40, `${ r.d.y } m up` );
		assert.ok( r.plane.fans > 0.9, 'its wheels away' );
		assert.ok( ! r.plane.stalled );

	} );

	test( 'a slow ride can take off too', () => {

		const r = rig( { top: 45 } );
		r.plane.toggle();
		fly( r, 12, [ 'KeyW' ] );
		fly( r, 3, [ 'KeyW', 'Space' ] );
		assert.equal( r.plane.phase, 'flying' );
		assert.ok( r.d.y > 6, `${ r.d.y }` );

	} );

	const approach = given => {

		const r = rig( { east: - 1100, y: 40, speed: 55, ...given } );
		r.d.grounded = false;
		r.plane.begin();
		r.plane.rolls = false;
		r.plane.phase = 'flying';
		r.plane.deploy = 1;
		r.plane.ground = 3;
		r.plane.aloft = 20;
		return r;

	};

	test( 'Shift held all the way down is a fair landing, and it rolls on', () => {

		const r = approach();
		fly( r, 40, [ 'ShiftLeft' ], () => r.plane.phase === 'rolling' );
		assert.equal( r.plane.phase, 'rolling' );
		assert.ok( r.plane.landed.sink > GRADES[ 0 ].sink && r.plane.landed.sink <= GRADES[ 2 ].sink, `${ r.plane.landed.sink } m/s` );
		assert.ok( r.d.speed > 30 );
		assert.ok( r.d.east < 1200, 'before the end of it' );
		assert.ok( r.flashes.some( t => /Lined up with runway 09/.test( t ) ) );
		fly( r, 6, [ 'KeyS' ] );
		assert.ok( r.d.speed < 0.5, 'braked to a stop' );
		r.plane.toggle();
		fly( r, 1 );
		assert.equal( r.plane.on, false, 'a car again' );
		assert.ok( Math.abs( r.d.y - 3 ) < 0.05 );

	} );

	test( 'let go near the ground, it settles onto it: perfect', () => {

		const r = approach();
		fly( r, 40, [ 'ShiftLeft' ], () => r.d.y < 6 );
		fly( r, 12, [], () => r.plane.phase === 'rolling' );
		assert.equal( r.plane.phase, 'rolling' );
		assert.match( r.plane.landed.words, /Butter.*centreline/ );
		assert.ok( r.d.gauge >= 0.6 );

	} );

	test( 'touch and go', () => {

		const r = approach();
		fly( r, 40, [ 'ShiftLeft' ], () => r.plane.phase === 'rolling' );
		fly( r, 3, [ 'KeyW', 'Space' ] );
		assert.equal( r.plane.phase, 'flying' );
		assert.ok( r.d.y > 5 );

	} );

	test( 'a low pass along it without coming down lands nothing', () => {

		const r = approach( { y: 5 } );
		fly( r, 10, [ 'KeyW' ] );
		assert.equal( r.plane.phase, 'flying' );
		assert.ok( Math.abs( r.d.y - 5 ) < 0.3 );

	} );

	test( 'away from an airport, and in every other world, it is as it was', () => {

		for ( const given of [ { field: false }, { north: 900 } ] ) {

			const r = rig( given );
			r.plane.toggle();
			fly( r, 2 );
			assert.equal( r.plane.phase, 'flying' );
			assert.ok( r.d.y > 5, 'lifted off by itself' );

		}

		assert.equal( fieldAt( record, 0, 900 ), null );

	} );

	test( 'the rules', () => {

		assert.ok( FIELD_RULES.liftSpeed( 100 ) === 36 && FIELD_RULES.liftSpeed( 25 ) < 16 );
		assert.ok( FIELD_RULES.turn( 36 ) < 10 && FIELD_RULES.turn( 6 ) > 25 && FIELD_RULES.turn( 0 ) === 0 );
		assert.ok( FIELD_RULES.settle( 3, 120 ) === 0 && FIELD_RULES.settle( 3, 50 ) > 0.8 );
		assert.equal( FIELD_RULES.grade( 9 ).hard, true );
		assert.equal( fieldAt( record, - 1000, 5, 92 ).runway.name, '09' );
		assert.equal( fieldAt( record, 1000, 5, 265 ).runway.name, '27' );

	} );

} );
