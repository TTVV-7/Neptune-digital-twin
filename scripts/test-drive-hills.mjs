// npm run test:drive-hills: World Drive's hills (src/drive.js's SLOPE, Driver.hill), in node, no
// browser, on a Driver made without its constructor as scripts/test-drive-realistic.mjs's are: going
// up slows it, going down speeds it up, by the world's gravity (the Moon's far less than the
// Earth's), held to a real steep street's pull on Google's lumps, running past its top downhill by
// no more than SLOPE's `over`, staying put let go of at a standstill, and none at all with slopes
// off (a challenge's run) or in the air.

import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { Driver } from '../src/drive.js';

const DT = 1 / 60;
const KMH = 3.6;
const TOP = 160 / KMH;

function car( { speed = 20, pitch = 0, gravity = 1, slopes = true, grounded = true, realistic = false } = {} ) {

	const d = Object.create( Driver.prototype );
	Object.assign( d, {
		keys: new Set(), speed, pitch, gravity, slopes, grounded, realistic, air: null, flying: false, downhill: 0,
		spec: { topSpeed: 160, accel: 6, brake: 11, reverse: 30 },
		handling: { drag: 1, gravity: 1 }, surfaceOf: () => null,
	} );
	return d;

}

// Driven on the gas for `seconds` on ground climbing at `degrees` (down if less than 0), as update()
// does it on the ground: the gas (arcade or Realistic driving), then the hill; and, as thrust does,
// what's over the top (and the hill's allowance) eased off. Its speed at the end (m/s).
function drive( d, seconds, degrees, { throttle = true } = {} ) {

	d.pitch = degrees * Math.PI / 180;
	for ( let t = 0; t < seconds; t += DT ) {

		if ( d.realistic ) d.realPedals( DT, { throttle, brake: false, boost: false, top: TOP } );
		else if ( throttle ) d.speed += d.spec.accel * Math.max( 0, 1 - ( d.speed / TOP ) ** 2 ) * DT;
		else {

			const drag = ( 0.4 + 0.0009 * d.speed * d.speed ) * DT;
			d.speed = Math.abs( d.speed ) <= drag ? 0 : d.speed - Math.sign( d.speed ) * drag;

		}
		d.hill( DT, { throttle, brake: false, top: TOP } );
		const most = TOP + d.downhill;
		if ( d.speed > most ) d.speed = Math.max( most, d.speed - ( d.speed - most ) * Math.min( 1, DT * 1.2 ) - DT );

	}

	return d.speed;

}

describe( 'hills', () => {

	test( 'up a hill on the gas it tops out slower than on the level', () => {

		const level = drive( car( { speed: TOP } ), 30, 0 );
		const up = drive( car( { speed: TOP } ), 30, 10 );
		assert.ok( Math.abs( level - TOP ) < 0.5, `${ level }` );
		// Pull 9.81 × sin 10° = 1.7 m/s² against 6 at full gas: about 85 % of the top.
		assert.ok( up < TOP * 0.9 && up > TOP * 0.8, `${ up * KMH } km/h` );

	} );

	test( 'down a hill it gathers speed, past its top but by no more than `over`', () => {

		const d = car( { speed: TOP } );
		const down = drive( d, 30, - 15 );
		assert.ok( down > TOP * 1.1, `${ down * KMH } km/h` );
		assert.ok( down <= TOP * 1.25 + 1e-6, `${ down * KMH } km/h` );
		// Back on the level, it eases back to its top.
		const after = drive( d, 10, 0 );
		assert.ok( Math.abs( after - TOP ) < 0.5, `${ after * KMH } km/h` );

	} );

	test( 'coasting downhill it speeds up; coasting uphill it slows faster than on the level', () => {

		assert.ok( drive( car( { speed: 15 } ), 3, - 8, { throttle: false } ) > 15 );
		const level = drive( car( { speed: 15 } ), 3, 0, { throttle: false } );
		const up = drive( car( { speed: 15 } ), 3, 8, { throttle: false } );
		assert.ok( up < level - 3, `${ up } ${ level }` );

	} );

	test( 'by the world\'s gravity: on the Moon a hill hardly slows it', () => {

		const earth = 20 - drive( car( { speed: 20 } ), 2, 10, { throttle: false } );
		const moon = 20 - drive( car( { speed: 20, gravity: 1.62 / 9.81 } ), 2, 10, { throttle: false } );
		assert.ok( moon < earth * 0.5, `${ moon } ${ earth }` );
		assert.ok( moon > 0 );

	} );

	test( 'a lump in the mesh pulls no harder than a real steep street', () => {

		const d = car( { speed: 20 } );
		d.pitch = 40 * Math.PI / 180;
		d.hill( 1, { throttle: true, brake: false, top: TOP } );
		assert.ok( 20 - d.speed <= 9.81 * 0.3 + 1e-9, `${ 20 - d.speed }` );

	} );

	test( 'let go of at a standstill on a slope, it stays put', () => {

		const d = car( { speed: 0 } );
		assert.equal( drive( d, 5, 12, { throttle: false } ), 0 );
		assert.equal( drive( d, 5, - 12, { throttle: false } ), 0 );

	} );

	test( 'none with slopes off (a challenge\'s run), nor in the air', () => {

		const off = car( { speed: 20, pitch: 0.2, slopes: false } );
		off.hill( 1, { throttle: true, brake: false, top: TOP } );
		assert.equal( off.speed, 20 );
		const air = car( { speed: 20, pitch: 0.2, grounded: false } );
		air.hill( 1, { throttle: true, brake: false, top: TOP } );
		assert.equal( air.speed, 20 );

	} );

	test( 'Realistic driving feels the hill too', () => {

		const level = drive( car( { speed: 20, realistic: true } ), 3, 0, { throttle: false } );
		const down = drive( car( { speed: 20, realistic: true } ), 3, - 8, { throttle: false } );
		assert.ok( down > level + 3, `${ down } ${ level }` );

	} );

} );
