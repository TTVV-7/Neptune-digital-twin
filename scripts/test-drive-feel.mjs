// npm run test:drive-feel: how City Drive's cars answer the controls (src/drive-feel.js, and the
// Driver with `feel` on), in node, no browser: a tap at speed is a nudge, a hold is a turn a street
// corner can be taken with, the same at 30 and 144 frames a second; the steering help straightens up
// along a street but never fights a turn; a trigger part way down holds part of the speed; the view
// floats over a kerb; and R finds a street. With no `feel`, the Driver steers and coasts as it did.

import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { BoxGeometry, DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { Driver } from '../src/drive.js';
import { CITY_FEEL, pedal, straighten, turnLimit, windWheel, wrap } from '../src/drive-feel.js';
import { alongside, backOnStreet, streetLines, streetWay } from '../src/drive-app/city/road-help.js';

const KMH = 3.6;

function car( { kmh = 50, feel = CITY_FEEL, way = null } = {} ) {

	const d = Object.create( Driver.prototype );
	return Object.assign( d, {
		keys: new Set(), speed: kmh / KMH, steer: 0, heading: 0, course: 0, grounded: true, realistic: false, drifting: 0, spin: 0, slip: { held: 0, extra: 0 },
		spec: { topSpeed: 160, accel: 6, brake: 11, reverse: 30 }, wheelbase: 2.7, steerStick: 0, help: true, feel, streetWay: way,
		handling: { grip: 12, slip: 2, driftYaw: [ 40, 110 ], turn: [ 150, 55 ], lock: 35, pivot: 0, drag: 1 },
	} );

}

function steerFor( d, seconds, keys, dt = 1 / 60 ) {

	d.keys = new Set( keys );
	for ( let t = 0; t < seconds - 1e-9; t += dt ) d.kartSteer( dt, d.steerInput() );
	return d.heading;

}

describe( 'steering', () => {

	test( 'a tap at speed is a nudge: well under half of what it was', () => {

		const tap = feel => {

			const d = car( { kmh: 90, feel } );
			steerFor( d, 0.1, [ 'KeyD' ] );
			return steerFor( d, 0.6, [] );

		};
		const now = tap( CITY_FEEL ), was = tap( null );
		console.log( `      a 0.1 s tap at 90 km/h: ${ was.toFixed( 1 ) }° before, ${ now.toFixed( 1 ) }° now` );
		assert.ok( now > 0.5 && now < was * 0.45, `${ now } ${ was }` );

	} );

	test( 'held at 45 km/h it takes a street corner in under 1.5 s', () => {

		const d = car( { kmh: 45 } );
		assert.ok( steerFor( d, 1.5, [ 'KeyD' ] ) > 90, `${ d.heading }` );

	} );

	test( 'the same at 30, 60 and 144 frames a second', () => {

		const at = [ 30, 60, 144 ].map( fps => steerFor( car( { kmh: 60 } ), 1, [ 'KeyA' ], 1 / fps ) );
		assert.ok( Math.max( ...at ) - Math.min( ...at ) < 3, at.join( ' ' ) );

	} );

	test( 'from one lock to the other goes through the middle quickly', () => {

		let steer = 1, t = 0;
		while ( steer > - 0.5 ) { steer = windWheel( steer, - 1, 20, 1 / 60, CITY_FEEL ); t += 1 / 60; }
		assert.ok( t < 0.25, `${ t }` );

	} );

	test( 'even boosting it turns', () => assert.ok( turnLimit( 90, 55, CITY_FEEL ) >= CITY_FEEL.least ) );

	test( 'with no feel it turns as it did', () => {

		// (The old sums, written out: the wheel eased at 10/s, the turn capped by speed alone.)
		const d = car( { kmh: 60, feel: null } );
		let steer = 0, heading = 0;
		const speed = 60 / KMH, cap = 150 + ( 55 - 150 ) * speed / ( 160 / KMH ), lock = speed / 2.7 * Math.tan( 35 * Math.PI / 180 ) * 180 / Math.PI;
		for ( let i = 0; i < 60; i ++ ) { steer += ( 1 - steer ) * Math.min( 1, 10 / 60 ); heading += steer * Math.min( lock, cap ) / 60; }
		assert.ok( Math.abs( steerFor( d, 1, [ 'KeyD' ] ) - heading ) < 1e-6 );

	} );

} );

describe( 'steering help', () => {

	const to = way => ( e, n, heading ) => Math.abs( wrap( way - heading ) ) <= 16 ? wrap( way - heading ) : null;
	test( 'hands off, it lines up with the street', () => {

		const d = car( { kmh: 50, way: to( 10 ) } );
		assert.ok( Math.abs( steerFor( d, 3, [] ) - 10 ) < 1, `${ d.heading }` );

	} );
	test( 'not while steering, nor switched off, nor far off the street\'s way', () => {

		const free = steerFor( car( { way: null } ), 1, [ 'KeyA' ] );
		assert.equal( steerFor( car( { way: to( 10 ) } ), 1, [ 'KeyA' ] ), free );
		assert.equal( steerFor( Object.assign( car( { way: to( 10 ) } ), { help: false } ), 3, [] ), 0 );
		assert.equal( straighten( 30, 15, 5, 1 / 60, CITY_FEEL ), 0 );
		assert.equal( straighten( 10, 2, 5, 1 / 60, CITY_FEEL ), 0 );

	} );

} );

describe( 'pedals', () => {

	test( 'a key is all of it, a trigger its share, a resting one nothing', () => {

		assert.deepEqual( [ pedal( true, 0 ), pedal( false, 0.5 ), pedal( false, 0.02 ), pedal( false ) ], [ 1, 0.5, 0, 0 ] );

	} );

} );

describe( 'the view', () => {

	test( 'floats over a kerb, and keeps up with a hill', () => {

		const d = car( { kmh: 40 } );
		Object.assign( d, { lastBase: new Vector3(), viewY: 0, viewSlope: 0, pitch: 0, air: null, flying: false } );
		const base = new Vector3( 0, 0.15, 0 );
		d.floatBase( 1 / 60, base );
		assert.ok( base.y < 0.03, `one frame after a 0.15 m kerb: ${ base.y }` );
		for ( let i = 0; i < 60; i ++ ) d.floatBase( 1 / 60, base.setY( 0.15 ) );
		assert.ok( Math.abs( base.y - 0.15 ) < 0.01 );
		d.pitch = Math.atan( 0.15 );
		let y = 0.15;
		for ( let i = 0; i < 180; i ++ ) d.floatBase( 1 / 60, base.setY( y += d.speed * 0.15 / 60 ) );
		assert.ok( Math.abs( base.y - y ) < 0.1, `behind by ${ y - base.y } m up a 15 % street` );

	} );

} );

describe( 'the streets', () => {

	// A street 10 m wide north from (0, 0), another 8 m wide crossing it at 100 m, a path.
	const lines = streetLines( [ [ [ 0, 0, 0, 2000 ], 10, 'major' ], [ [ - 1000, 1000, 1000, 1000 ], 8, 'minor' ], [ [ 300, 0, 300, 2000 ], 6, 'path' ] ] );
	test( 'their way is found either way along, and a crossing doesn\'t turn it', () => {

		assert.ok( Math.abs( streetWay( lines, 1, 50, 8, 16 ) + 8 ) < 1e-6 );
		assert.ok( Math.abs( streetWay( lines, 1, 50, 170, 16 ) - 10 ) < 1e-6 );
		assert.ok( Math.abs( streetWay( lines, 0, 100, 5, 16 ) + 5 ) < 1e-6 );
		assert.equal( streetWay( lines, 0, 50, 45, 16 ), null );
		assert.equal( streetWay( lines, 30, 50, 0, 16 ), null );
		assert.equal( alongside( 90, - 80 ), 10 );

	} );
	test( 'R: the nearest, on the right, facing the way it faced', () => {

		const [ up ] = backOnStreet( lines, 20, 40, 30 );
		assert.ok( up.east > 0 && Math.abs( up.north - 40 ) < 1e-6 && up.heading === 0, JSON.stringify( up ) );
		const [ down ] = backOnStreet( lines, 20, 40, 170 );
		assert.ok( down.east < 0 && Math.abs( down.heading - 180 ) < 1e-6, JSON.stringify( down ) );
		assert.deepEqual( backOnStreet( lines, 5000, 5000, 0 ), [] );

	} );

} );

// Steered into a wall and held there (as in a tight bend with a wall round it), it runs on along the wall.
describe( 'a wall', () => {

	// A wall across the north, `reach` m on; one more face `corner` m east of it closes the way.
	function against( { steer, fps = 60, corner = Infinity } ) {

		const face = new BoxGeometry( 1, 1, 1 ), box = ( x, z, w, d ) => { const m = new Mesh( face, new MeshBasicMaterial( { side: DoubleSide } ) ); m.position.set( x, 1, z ); m.scale.set( w, 4, d ); m.updateMatrixWorld(); return m; };
		const walls = [ box( 0, 3.5, 2000, 1 ) ], ray = new Raycaster();
		if ( corner < Infinity ) walls.push( box( - corner - 0.5, 0, 1, 40 ) );
		const d = car( { kmh: 40 } );
		Object.assign( d, {
			east: 0, north: 1.8, y: 0, heading: 85, course: 85, front: 2.2, rear: 2.2, width: 2, bumpers: [ 0.5 ], launch: true, walls: 'slide', shake: 0, motion: false, scrapeAt: { at: new Vector3(), normal: new Vector3() },
			cast: ( from, way, far ) => { ray.set( from, way ); ray.far = far; return ray.intersectObjects( walls )[ 0 ] ?? null; }, contact: () => ( { point: new Vector3() } ), hud: { flash() {} }, squashBy() {},
		} );
		for ( let t = 0; t < 2 - 1e-9; t += 1 / fps ) { d.heading -= steer / fps; d.course = d.heading; d.speed = 40 / KMH; d.move( 1 / fps ); }
		return d;

	}

	test( 'held into it, it goes on along it instead of hanging there', () => {

		for ( const fps of [ 30, 60, 144 ] ) { const d = against( { steer: 90, fps } ); assert.ok( d.east > 15, `${ fps }: ${ d.east } m along it in 2 s` ); assert.ok( d.north < 2.05, `${ d.north }` ); }

	} );

	test( 'and not through what stands at the end of it', () => {

		const d = against( { steer: 90, corner: 8 } );
		assert.ok( d.east < 8 && d.north < 2.05, `${ d.east }, ${ d.north }` );

	} );

} );
