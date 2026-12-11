// npm run test:drive-sound: World Drive's engine and road sounds (src/drive-app/engine-sound.js) and
// the car's shadow (src/drive-shadow.js), in node, no browser. The engine's gears and revs; which
// ride gets which engine; the sounds played as the Driver says (a fake AudioContext stands in for
// the browser's): the squeal only while the tyres scrub, no wind where there's no air, silence when
// it isn't heard or is switched off; and the shadow laid on the ground under the car, fading as it
// goes up.

import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { Group, Object3D, Vector3 } from 'three';

// --- a fake WebAudio, enough for engine-sound.js ---

class Param {

	constructor( value = 0 ) {

		this.value = value;

	}

	setTargetAtTime( value ) {

		this.value = value;

	}

	setValueAtTime( value ) {

		this.value = value;

	}

}

class Node {

	constructor() {

		this.gain = new Param( 1 );
		this.frequency = new Param( 440 );
		this.detune = new Param( 0 );
		this.Q = new Param( 1 );

	}

	connect( to ) {

		return to;

	}

	disconnect() {}

	start() {

		FakeContext.started ++;

	}

	stop() {

		FakeContext.stopped ++;

	}

}

class FakeContext {

	static started = 0;
	static stopped = 0;
	constructor() {

		this.state = 'running';
		this.currentTime = 0;
		this.sampleRate = 8000;
		this.destination = new Node();

	}

	resume() {

		return Promise.resolve();

	}

	createGain() {

		return new Node();

	}

	createOscillator() {

		return new Node();

	}

	createBiquadFilter() {

		return new Node();

	}

	createWaveShaper() {

		return new Node();

	}

	createBufferSource() {

		return new Node();

	}

	createBuffer( channels, length ) {

		const data = new Float32Array( length );
		return { getChannelData: () => data };

	}

}

globalThis.AudioContext = FakeContext;
const store = new Map();
globalThis.localStorage = { getItem: k => store.get( k ) ?? null, setItem: ( k, v ) => store.set( k, String( v ) ), removeItem: k => store.delete( k ) };

const { createEngineSound, engineSoundOn, engineVolume, profileOf, rpmAt, setEngineSoundOn, setEngineVolume } = await import( '../src/drive-app/engine-sound.js' );
const { createDriveShadow } = await import( '../src/drive-shadow.js' );

const DT = 1 / 60;

// A Driver as engine-sound.js reads one.
function driver( over = {} ) {

	return { active: true, spec: { topSpeed: 160 }, speed: 0, grounded: true, flying: false, air: null, aircraft: null, pedal: 0, firing: false, boost: null, wheelspin: 0, scrub: 0, warp: 0, floats: false, ...over };

}

function run( sound, d, seconds, options ) {

	for ( let t = 0; t < seconds; t += DT ) sound.update( DT, d, options );
	return { ...sound.now };

}

describe( 'engine', () => {

	test( 'shifts up through the gears as it speeds up, revs staying under the redline', () => {

		const p = profileOf( { id: 'pickup-truck' } );
		let gear = 0;
		const seen = [];
		for ( let share = 0; share <= 1.001; share += 0.01 ) {

			const at = rpmAt( p, share, gear, true );
			assert.ok( at.rpm >= p.idle && at.rpm <= p.red * 1.04, `${ share }: ${ at.rpm }` );
			assert.ok( at.gear >= gear, 'never down while speeding up' );
			gear = at.gear;
			seen.push( gear );

		}

		assert.equal( gear, p.gears.length - 1, 'top gear at top speed' );
		assert.equal( new Set( seen ).size, p.gears.length, 'every gear used' );

	} );

	test( 'shifts back down as it slows', () => {

		const p = profileOf( { id: 'pickup-truck' } );
		let gear = p.gears.length - 1;
		for ( let share = 1; share >= 0; share -= 0.01 ) gear = rpmAt( p, share, gear, false ).gear;
		assert.equal( gear, 0 );

	} );

	test( 'no gears: revs straight with the speed', () => {

		const kart = profileOf( { id: 'go-kart' } );
		assert.equal( kart.gears, null );
		assert.ok( rpmAt( kart, 0.8, 0, true ).rpm > rpmAt( kart, 0.4, 0, true ).rpm );

	} );

	test( 'each ride its engine', () => {

		assert.equal( profileOf( { id: 'go-kart' } ).cyl, 1 );
		assert.equal( profileOf( { id: 'muscle-car' } ).cyl, 8 );
		assert.equal( profileOf( { id: 'lunar-rover' } ).kind, 'electric' );
		assert.equal( profileOf( { id: 'hovercraft' } ).kind, 'fan' );
		assert.equal( profileOf( { id: 'wheel-loader', works: true } ).kind, 'diesel' );
		assert.equal( profileOf( { id: 'city-bus' } ).kind, 'diesel' );
		assert.equal( profileOf( { id: 'pickup-truck' } ).kind, 'petrol' );
		assert.equal( profileOf( null ).kind, 'petrol' );

	} );

	test( 'louder and higher on the gas at speed than idling', () => {

		const sound = createEngineSound();
		const idle = run( sound, driver(), 0.5 );
		const fast = run( sound, driver( { speed: 30, pedal: 1 } ), 0.5 );
		assert.ok( fast.engine > idle.engine, JSON.stringify( { idle, fast } ) );
		assert.ok( fast.rpm > idle.rpm );
		assert.ok( fast.road > 0 && fast.wind > 0 );
		assert.equal( idle.road, 0 );

	} );

	test( 'the tyres squeal only while they scrub', () => {

		const sound = createEngineSound();
		assert.equal( run( sound, driver( { speed: 20 } ), 0.2 ).squeal, 0 );
		assert.ok( run( sound, driver( { speed: 20, scrub: 1 } ), 0.2 ).squeal > 0.9 );
		// Standing still, wheelspin or not, no squeal yet.
		assert.ok( run( sound, driver( { speed: 0.5, scrub: 1 } ), 0.2 ).squeal < 0.1 );

	} );

	test( 'no air: no wind, no squeal, the engine muffled', () => {

		const sound = createEngineSound();
		const earth = run( sound, driver( { speed: 40, pedal: 1, scrub: 1 } ), 0.5, { air: 1 } );
		const moon = run( sound, driver( { speed: 40, pedal: 1, scrub: 1 } ), 0.5, { air: 0 } );
		assert.equal( moon.wind, 0 );
		assert.equal( moon.squeal, 0 );
		assert.ok( moon.engine < earth.engine );

	} );

	test( 'the booster roars; wheels off the ground, it revs free', () => {

		const sound = createEngineSound();
		assert.ok( run( sound, driver( { speed: 50, firing: true } ), 0.3 ).roar > 0.5 );
		const down = run( sound, driver( { speed: 10, pedal: 1 } ), 0.5 );
		const up = run( sound, driver( { speed: 10, pedal: 1, grounded: false } ), 0.5 );
		assert.ok( up.rpm > down.rpm );
		assert.equal( up.road, 0 );

	} );

	test( 'silent when not heard, switched off, or nothing is driven; taken down after a moment', () => {

		const sound = createEngineSound();
		run( sound, driver( { speed: 20, pedal: 1 } ), 0.2 );
		assert.ok( sound.now.engine > 0 );
		assert.equal( run( sound, driver( { speed: 20, pedal: 1 } ), 0.1, { heard: false } ).engine, 0 );
		const stopped = FakeContext.stopped;
		run( sound, null, 2 );
		assert.ok( FakeContext.stopped > stopped, 'its oscillators stopped' );
		setEngineSoundOn( false );
		assert.equal( engineSoundOn(), false );
		assert.equal( store.get( 'world-drive.engine' ), 'off' );
		assert.equal( run( sound, driver( { speed: 20, pedal: 1 } ), 0.2 ).engine, 0 );
		setEngineSoundOn( true );
		assert.ok( run( sound, driver( { speed: 20, pedal: 1 } ), 0.2 ).engine > 0 );

	} );

	test( 'the Engine slider: the engine louder or quieter, the road and wind as they were; kept', () => {

		assert.equal( engineVolume(), 0.35 );
		const sound = createEngineSound();
		setEngineVolume( 1 );
		const loud = run( sound, driver( { speed: 30, pedal: 1 } ), 0.5 );
		setEngineVolume( 0.2 );
		const soft = run( sound, driver( { speed: 30, pedal: 1 } ), 0.5 );
		// (A fifth, give or take the engine's little wander in pitch.)
		assert.ok( Math.abs( soft.engine / loud.engine - 0.2 ) < 0.01, JSON.stringify( { soft, loud } ) );
		assert.equal( soft.road, loud.road );
		assert.equal( soft.wind, loud.wind );
		assert.equal( store.get( 'world-drive.engine-volume' ), '0.2' );
		setEngineVolume( 7 );
		assert.equal( engineVolume(), 1 );
		setEngineVolume( 0.35 );

	} );

	test( 'a test page makes none', () => {

		const sound = createEngineSound( { enabled: false } );
		assert.equal( run( sound, driver( { speed: 20, pedal: 1 } ), 0.2 ).engine, 0 );

	} );

} );

describe( 'shadow', () => {

	// A car 2 m wide and 4.5 long standing at `y` over ground at `ground`.
	function car( { y = 10, ground = 10, grounded = true } = {} ) {

		const root = new Group();
		const pivot = new Object3D();
		pivot.position.set( 3, y, - 4 );
		root.add( pivot );
		return { root, d: { entry: { pivot }, underfoot: ground, grounded, flying: false, air: null, floats: false, onWater: false, width: 2, length: 4.5, scale: 1, centre: new Vector3( 0, 0.7, 0 ) } };

	}

	test( 'on the ground: under the car, its size, dark', () => {

		const { root, d } = car();
		const shadow = createDriveShadow( root, d );
		shadow.update( d );
		const { mesh } = shadow;
		assert.ok( mesh.visible );
		assert.ok( Math.abs( mesh.position.x - 3 ) < 1e-6 && Math.abs( mesh.position.z + 4 ) < 1e-6 );
		assert.ok( mesh.position.y > 10 && mesh.position.y < 10.1 );
		assert.ok( mesh.scale.x > 2 && mesh.scale.z > 4.5 );
		assert.ok( mesh.material.opacity > 0.5 );
		shadow.dispose();
		assert.equal( mesh.parent, null );

	} );

	test( 'up in the air: on the ground still, fainter and wider; gone high up', () => {

		const { root, d } = car( { y: 16, ground: 10, grounded: false } );
		const shadow = createDriveShadow( root, d );
		shadow.update( d );
		assert.ok( shadow.mesh.visible );
		assert.ok( shadow.mesh.position.y < 10.1 );
		assert.ok( shadow.mesh.material.opacity < 0.3 );
		assert.ok( shadow.mesh.scale.x > 2.5 );
		d.entry.pivot.position.y = 40;
		shadow.update( d );
		assert.equal( shadow.mesh.visible, false );

	} );

	test( 'no ground under it, or floating on water: none', () => {

		const { root, d } = car();
		const shadow = createDriveShadow( root, d );
		shadow.update( { ...d, underfoot: null } );
		assert.equal( shadow.mesh.visible, false );
		shadow.update( { ...d, floats: true, onWater: true } );
		assert.equal( shadow.mesh.visible, false );

	} );

	test( 'never caught by a ray', () => {

		const { root, d } = car();
		const shadow = createDriveShadow( root, d );
		const hits = [];
		shadow.mesh.raycast( null, hits );
		assert.equal( hits.length, 0 );

	} );

} );
