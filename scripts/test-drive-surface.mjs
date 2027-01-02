// npm run test:drive-surface: World Drive's far worlds' ground (src/drive-surface.js and the
// Driver's use of it in src/drive.js), in node, no browser. The far worlds' surfaces (worlds.js):
// loose grip that never goes under a floor, oversteer that builds only from a turn held at speed
// and comes back quicker for steering into it, and the spin a hit sets going; then the Driver,
// made without its constructor (Object.create) as scripts/test-drive-plane.mjs's is: the Earth
// handling as it always has, the Moon running wider, a straight line staying straight, the
// hovercraft getting the grip but not the oversteer, a Space drift still paying its boost; hits on
// the far worlds skating and spinning the car along the ground; and tyre tracks.

import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { Group, Matrix4, Vector3 } from 'three';
import { Driver, SCORING } from '../src/drive.js';
import { WORLDS } from '../src/drive-app/worlds.js';
import { createTyreTracks } from '../src/drive-tracks.js';
import { tyreGround } from '../src/drive-app/city/tyre-ground.js';
import { LOOKS } from '../src/drive-app/body.js';
import { GROUND_TEXELS, SPREAD, groundTile, marsTile } from '../src/drive-app/moon-ground.js';
import { createGround } from '../src/drive-app/body-height.js';
import { GRIP_FLOOR, HIT_SPIN, OVERSTEER, oversteer, spinFromHit, surfaceHandling } from '../src/drive-surface.js';

const DT = 1 / 60;
const FAR = [ 'moon', 'mars', 'vesta', 'ceres' ];
const MOON = WORLDS.moon.surface;

// `oversteer` run for `seconds` from `state` with the same inputs each step.
function hold( state, seconds, inputs ) {

	for ( let t = 0; t < seconds - 1e-9; t += DT ) state = oversteer( state, { dt: DT, ...inputs } );
	return state;

}

describe( 'surfaces', () => {

	test( 'earth has no surface; the far worlds are looser, the smallest loosest', () => {

		assert.equal( WORLDS.earth.surface, undefined );
		for ( const id of FAR ) assert.ok( WORLDS[ id ].surface.grip < 1, id );
		assert.ok( WORLDS.moon.surface.grip < WORLDS.mars.surface.grip );
		assert.ok( WORLDS.vesta.surface.grip <= WORLDS.moon.surface.grip );
		assert.ok( WORLDS.ceres.surface.grip <= WORLDS.moon.surface.grip );
		for ( const id of FAR ) assert.ok( WORLDS[ id ].surface.trackLife > 0, id );
		// No air to blow them away: tracks last longer than on Mars.
		assert.ok( WORLDS.moon.surface.trackLife > WORLDS.mars.surface.trackLife );

	} );

	test( 'null surface returns the same handling', () => {

		const h = { grip: 12, slip: 2 };
		assert.equal( surfaceHandling( h, null ), h );

	} );

	test( 'grip scales and floors', () => {

		const h = { grip: 12, slip: 2 };
		const moon = surfaceHandling( h, { grip: 0.35 } );
		assert.ok( Math.abs( moon.grip - 4.2 ) < 1e-9 );
		assert.equal( moon.slip, 2 );
		assert.equal( h.grip, 12, 'not changed in place' );
		assert.equal( surfaceHandling( { grip: 1.4 }, { grip: 0.25 } ).grip, GRIP_FLOOR );
		assert.equal( GRIP_FLOOR, 1.2 );

	} );

	test( 'no steering, no oversteer', () => {

		const state = hold( { held: 0, extra: 0 }, 5, { steer: 0, speedShare: 1, surface: MOON } );
		assert.equal( state.extra, 0 );

	} );

	test( 'a held turn builds oversteer, then caps', () => {

		assert.equal( hold( { held: 0, extra: 0 }, 0.4, { steer: 1, speedShare: 0.8, surface: MOON } ).extra, 0 );
		const long = hold( { held: 0, extra: 0 }, 3, { steer: 1, speedShare: 0.8, surface: MOON } );
		assert.equal( long.extra, OVERSTEER.most );
		assert.equal( OVERSTEER.most, 30 );
		// The other way, the other way.
		assert.equal( hold( { held: 0, extra: 0 }, 3, { steer: - 1, speedShare: 0.8, surface: MOON } ).extra, - OVERSTEER.most );

	} );

	test( 'slow speed does not oversteer', () => {

		assert.equal( hold( { held: 0, extra: 0 }, 3, { steer: 1, speedShare: 0.3, surface: MOON } ).extra, 0 );

	} );

	test( 'counter-steer recovers faster than it fades', () => {

		const counter = hold( { held: 0, extra: 30 }, 0.2, { steer: - 1, speedShare: 0.8, surface: MOON } );
		const left = hold( { held: 0, extra: 30 }, 0.2, { steer: 0, speedShare: 0.8, surface: MOON } );
		assert.ok( counter.extra < left.extra, JSON.stringify( { counter, left } ) );
		assert.ok( counter.extra >= 0, 'not past straight' );

	} );

	test( 'no surface, no oversteer', () => {

		assert.deepEqual( oversteer( { held: 2, extra: 20 }, { steer: 1, speedShare: 1, dt: DT, surface: null } ), { held: 0, extra: 0 } );

	} );

	test( 'a hit\'s spin is capped and signed', () => {

		assert.equal( spinFromHit( 100, 1 ), HIT_SPIN.most );
		assert.equal( spinFromHit( 100, - 1 ), - HIT_SPIN.most );
		assert.equal( HIT_SPIN.most, 4 );
		assert.equal( spinFromHit( 4, 0 ), 0 );
		assert.ok( Math.abs( spinFromHit( 8, 0.5 ) - 8 * HIT_SPIN.per * 0.5 ) < 1e-9 );

	} );

} );

// A Driver on the ground with kart handling (World Drive's), going `speed` m/s, on `surface` (null:
// the Earth; or none at all, as before surfaces were). Only what kartSteer and crash look at.
function kart( { surface, speed = 25, floats = false, pivot = 0, noHook = false } = {} ) {

	const d = Object.create( Driver.prototype );
	const flashes = [];
	Object.assign( d, {
		keys: new Set(), clock: 0, speed, heading: 0, course: 0, steer: 0, grounded: true, driftHop: false,
		drifting: 0, driftTime: 0, driftLevel: 0, driftEnded: - Infinity, boost: null, floats, wheelbase: 2.6,
		spec: { topSpeed: 180 }, fx: null, air: null, flying: false,
		handling: { grip: 12, slip: 2, driftYaw: [ 40, 110 ], turn: [ 150, 55 ], lock: 35, pivot },
		hud: { flash: text => flashes.push( text ) },
		jolt() {},
	} );
	if ( ! noHook ) d.surfaceOf = () => surface ?? null;
	d.resetSurface();
	return { d, flashes };

}

// kartSteer for `seconds`, with `keys` held (the steering from them, as drive.js's update passes it).
function steerFor( d, seconds, keys = [] ) {

	d.keys = new Set( keys );
	const trace = [];
	for ( let t = 0; t < seconds - 1e-9; t += DT ) {

		d.clock += DT;
		d.kartSteer( DT, d.steerInput() );
		trace.push( [ d.heading, d.course ] );

	}

	return trace;

}

const gap = d => Math.abs( ( ( d.heading - d.course ) % 360 + 540 ) % 360 - 180 );

describe( 'Driver on a surface', () => {

	test( 'the earth handles as it always has', () => {

		const before = kart( { noHook: true } ).d;
		const earth = kart( { surface: null } ).d;
		const keys = [ [ 'KeyD' ], [], [ 'KeyA' ], [ 'KeyD' ] ];
		const a = [], b = [];
		for ( const held of keys ) {

			a.push( ...steerFor( before, 0.75, held ) );
			b.push( ...steerFor( earth, 0.75, held ) );

		}

		assert.deepEqual( b, a );

	} );

	test( 'the moon runs wider', () => {

		const earth = kart( { surface: null } ).d;
		const moon = kart( { surface: MOON } ).d;
		steerFor( earth, 2, [ 'KeyD' ] );
		steerFor( moon, 2, [ 'KeyD' ] );
		assert.ok( gap( moon ) > gap( earth ) + 1, JSON.stringify( { moon: gap( moon ), earth: gap( earth ) } ) );
		assert.ok( moon.sliding > 0 && moon.sliding <= 1 );
		assert.equal( earth.sliding, 0 );

	} );

	test( 'a straight line stays straight', () => {

		const { d } = kart( { surface: MOON, speed: 30 } );
		steerFor( d, 10 );
		assert.ok( gap( d ) < 0.01 );
		assert.equal( d.slip.extra, 0 );
		assert.equal( d.sliding, 0 );

	} );

	test( 'a long hold at speed swings the tail out', () => {

		const { d } = kart( { surface: MOON, speed: 40 } );
		steerFor( d, 3, [ 'KeyD' ] );
		assert.equal( d.slip.extra, OVERSTEER.most );

	} );

	test( 'the hovercraft and tracks get the grip but not the oversteer', () => {

		for ( const ride of [ { floats: true }, { pivot: 60 } ] ) {

			const { d } = kart( { surface: MOON, speed: 40, ...ride } );
			steerFor( d, 3, [ 'KeyD' ] );
			assert.equal( d.slip.extra, 0, JSON.stringify( ride ) );

		}

	} );

	test( 'a space drift still pays its boost', () => {

		const { d, flashes } = kart( { surface: MOON } );
		steerFor( d, 1, [ 'KeyD', 'Space' ] );
		assert.ok( d.drifting );
		steerFor( d, DT, [ 'KeyD' ] );
		assert.ok( d.boost, JSON.stringify( flashes ) );
		assert.ok( flashes.includes( 'Drift boost' ) );

	} );

	test( 'resetting clears the slide', () => {

		const { d } = kart( { surface: MOON } );
		d.slip = { held: 2, extra: 20 };
		d.sliding = 0.7;
		d.resetSurface();
		assert.deepEqual( d.slip, { held: 0, extra: 0 } );
		assert.equal( d.sliding, 0 );

	} );

} );

// A kart on a stunt-mode world (crash: 'launch') about to hit a wall facing back at it (south: it's
// going north), on its right front corner (`side` 1) or left (−1) or square (0).
function walled( { surface = MOON, side = 1, walls = 'bounce', speed = 20 } = {} ) {

	const r = kart( { surface, speed } );
	const { d } = r;
	const paid = [], bounced = [], impacts = [];
	Object.assign( d, {
		launch: true, walls, drift: true, half: { x: 1, y: 0.7, z: 2 }, scrapeAt: { at: new Vector3(), normal: new Vector3(), speed: 0 },
		// Heading 0 is north: its right is the scene's −x (east is −x).
		contact: () => ( { lever: new Vector3( - side, 0, 2 ), point: new Vector3() } ),
		impact: ( ...hit ) => impacts.push( hit ),
		payTricks: tricks => paid.push( ...tricks ),
		bounce: ( ...hit ) => bounced.push( hit ),
	} );
	return { ...r, paid, bounced, impacts, hit: ( into = speed ) => d.crash( 0, into, { east: 0, north: - 1 } ) };

}

describe( 'Hits on a surface', () => {

	test( 'a moon hit skates and spins along the ground', () => {

		const { d, hit, bounced } = walled( { side: 1 } );
		d.vy = 0;
		hit( 20 );
		assert.equal( bounced.length, 0 );
		assert.equal( d.air, null, 'not thrown into the air' );
		assert.equal( d.vy, 0 );
		assert.ok( d.spin > 0, 'the right corner turns it right' );
		assert.ok( d.speed !== 0 );
		const travel = Math.cos( d.course * Math.PI / 180 ) * d.speed;
		assert.ok( travel < 0, 'away from the wall' );
		const left = walled( { side: - 1 } );
		left.hit( 20 );
		assert.ok( left.d.spin < 0 );

	} );

	test( 'with walls sliding too', () => {

		const { d, hit } = walled( { walls: 'slide' } );
		hit( 20 );
		assert.ok( d.spin > 0 );

	} );

	test( 'an earth hit is as it was', () => {

		const { d, hit, bounced } = walled( { surface: null } );
		hit( 20 );
		assert.equal( bounced.length, 1 );
		assert.equal( d.spin, 0 );

	} );

	test( 'a nudge doesn\'t spin', () => {

		const { d, hit } = walled( { speed: 2 } );
		hit( 2 );
		assert.equal( d.speed, 0 );
		assert.equal( d.spin, 0 );
		const heading = d.heading;
		for ( let i = 0; i < 60; i ++ ) {

			d.speed = 2;
			hit( 2 );
			d.kartSteer( DT, 0 );

		}

		assert.equal( d.spin, 0 );
		assert.equal( d.heading, heading );

	} );

	test( 'a hard hit scores a wall bounce, a softer one doesn\'t', () => {

		const hard = walled( { speed: 12 } );
		hard.hit( 12 );
		assert.deepEqual( hard.paid, [ { name: 'Wall bounce', points: SCORING.points.bounce } ] );
		const soft = walled( { speed: 6 } );
		soft.hit( 6 );
		assert.equal( soft.paid.length, 0 );
		assert.equal( soft.impacts.length, 1, 'still felt' );

	} );

	test( 'the spin turns it, then dies away', () => {

		const { d } = kart( { surface: MOON, speed: 10 } );
		d.spin = 4;
		steerFor( d, 0.5 );
		assert.ok( d.heading > 45, `${ d.heading }` );
		steerFor( d, 4 );
		assert.equal( d.spin, 0 );

	} );

	test( 'flying, a hit is as it was and the spin goes', () => {

		const { d, hit, bounced } = walled();
		d.flying = true;
		d.spin = 3;
		hit( 20 );
		assert.equal( bounced.length, 1 );
		assert.equal( d.spin, 0 );

	} );

	test( 'resetting stops the spin', () => {

		const { d } = kart( { surface: MOON } );
		d.spin = 3;
		d.resetSurface();
		assert.equal( d.spin, 0 );

	} );

} );

// Both wheels rolled north from `from` m to `to` m in `step` m steps, 1.5 m apart.
function roll( tracks, from, to, step, dark = 0 ) {

	const up = new Vector3( 0, 1, 0 );
	for ( let z = from; z <= to + 1e-9; z += step ) tracks.add( new Vector3( - 0.75, 0, z ), new Vector3( 0.75, 0, z ), up, 0.25, dark );

}

describe( 'Tyre tracks', () => {

	test( 'a segment every 0.4 m', () => {

		const tracks = createTyreTracks( new Group(), { life: 40, colour: 0x999999 } );
		roll( tracks, 0, 4, 0.1 );
		assert.ok( Math.abs( tracks.count - 10 ) <= 1, `${ tracks.count }` );

	} );

	test( 'a two-wheeler lays one track, not two', () => {

		const tracks = createTyreTracks( new Group(), { life: 40, colour: 0x999999, skid: true } );
		const up = new Vector3( 0, 1, 0 );
		for ( let z = 0; z <= 4 + 1e-9; z += 0.1 ) tracks.add( new Vector3( 0, 0, z ), null, up, 0.15, 1 );
		// (count is per wheel, of two: one wheel's 10 segments read as 5.)
		assert.ok( Math.abs( tracks.count - 5 ) <= 1, `${ tracks.count }` );

	} );

	test( 'they fade and go', () => {

		const tracks = createTyreTracks( new Group(), { life: 2, colour: 0x999999 } );
		roll( tracks, 0, 4, 0.5 );
		assert.ok( tracks.count > 0 );
		tracks.update( 1 );
		assert.ok( tracks.count > 0 );
		tracks.update( 1.1 );
		assert.equal( tracks.count, 0 );

	} );

	test( 'at most so many, fewer on a phone', () => {

		const tracks = createTyreTracks( new Group(), { life: 40, colour: 0x999999, detail: 0.5 } );
		roll( tracks, 0, 2000 * 0.5, 0.5 );
		assert.ok( tracks.count <= 750, `${ tracks.count }` );
		assert.ok( tracks.count >= 740 );

	} );

	test( 'clearing empties them', () => {

		const tracks = createTyreTracks( new Group(), { life: 40, colour: 0x999999 } );
		roll( tracks, 0, 10, 0.5 );
		tracks.clear();
		assert.equal( tracks.count, 0 );
		// And starts afresh: no segment joining the old last point to the next.
		roll( tracks, 50, 50, 0.5 );
		assert.equal( tracks.count, 0 );

	} );

	test( 'laid in the group they\'re given', () => {

		const root = new Group();
		createTyreTracks( root, { life: 40, colour: 0x999999 } );
		assert.equal( root.children.length, 1 );

	} );

	test( 'none on the earth; a far world\'s last as long as it says', () => {

		const earth = kart( { surface: null } ).d;
		earth.models = { group: new Group() };
		earth.setUpTracks();
		assert.equal( earth.tracks, null );
		const moon = kart( { surface: MOON } ).d;
		moon.models = { group: new Group() };
		moon.setUpTracks();
		assert.ok( moon.tracks );
		assert.equal( moon.tracks.life, MOON.trackLife );

	} );

} );

describe( 'Skid marks on the Earth', () => {

	// A kart on the Earth (no surface) asked for skid marks in frame `frame`, put down on a Group.
	function earthKart( frame = 'here' ) {

		const { d } = kart( { surface: null } );
		const root = new Group();
		const pivot = new Group();
		root.add( pivot );
		Object.assign( d, {
			models: { group: pivot }, entry: { pivot }, width: 2, length: 4, rear: 2, scale: 1, height: 1.5,
			wheelspin: 0, spin: 0, sliding: 0, arenaScrub: 0, effects: { detail: 1 },
		} );
		d.skidsOf = () => frame;
		d.setUpTracks();
		return { d, root, pivot, setFrame: f => { frame = f; } };

	}

	// updateFx for `seconds`, the car driven forward along its own z at its speed.
	function drive( d, pivot, seconds ) {

		for ( let t = 0; t < seconds - 1e-9; t += DT ) {

			pivot.position.z += d.speed * DT;
			pivot.updateMatrixWorld();
			d.updateFx( DT );

		}

	}

	test( 'the Earth gets skid marks that stay; a far world keeps its grooves', () => {

		const { d } = earthKart();
		assert.ok( d.tracks );
		assert.equal( d.tracks.skid, true );
		assert.equal( d.tracks.life, Infinity );
		assert.equal( d.tracks.mesh.name, 'skid-marks' );
		const moon = kart( { surface: MOON } ).d;
		moon.models = { group: new Group() };
		moon.skidsOf = () => 'here';
		moon.setUpTracks();
		assert.equal( moon.tracks.skid, false );
		// None asked for (the construction app's Driver): none, as before.
		const plain = kart( { surface: null } ).d;
		plain.models = { group: new Group() };
		plain.setUpTracks();
		assert.equal( plain.tracks, null );

	} );

	test( 'rolling leaves nothing; a drift, a spin or wheelspin leaves rubber', () => {

		const { d, pivot } = earthKart();
		drive( d, pivot, 1 );
		assert.equal( d.tracks.count, 0 );
		d.drifting = 1;
		drive( d, pivot, 1 );
		const drifted = d.tracks.count;
		assert.ok( drifted > 20, `${ drifted }` );
		d.drifting = 0;
		drive( d, pivot, 1 );
		assert.equal( d.tracks.count, drifted );
		d.spin = 2;
		drive( d, pivot, 0.5 );
		assert.ok( d.tracks.count > drifted );
		d.spin = 0;
		const spun = d.tracks.count;
		d.wheelspin = 0.8;
		drive( d, pivot, 0.5 );
		assert.ok( d.tracks.count > spun );

	} );

	test( 'no dust thrown up off the Earth\'s roads', () => {

		const { d, pivot } = earthKart();
		let dusty = 'unset';
		d.fx = { update: o => { dusty = o.dusty; } };
		d.entry.pivot = pivot;
		d.scraping = 0;
		d.drifting = 1;
		try {

			d.updateFx( DT );

		} catch {

			// (The rest of the effects' inputs aren't made here: only what reaches dusty matters.)

		}

		assert.equal( dusty, null );

	} );

	test( 'kept while the frame is the same place, cleared for a new one', () => {

		const { d, pivot, setFrame } = earthKart( 'a' );
		d.drifting = 1;
		drive( d, pivot, 1 );
		const tracks = d.tracks;
		d.setUpTracks();
		assert.equal( d.tracks, tracks );
		assert.ok( d.tracks.count > 0 );
		setFrame( 'b' );
		d.setUpTracks();
		assert.notEqual( d.tracks, tracks );
		assert.equal( d.tracks.count, 0 );

	} );

} );

describe( 'Review fixes', () => {

	test( 'a tap and let go leaves no slide building (the smoothed steering never quite reaches 0)', () => {

		const { d } = kart( { surface: MOON, speed: 40 } );
		steerFor( d, 0.2, [ 'KeyD' ] );
		steerFor( d, 3 );
		assert.equal( d.slip.extra, 0 );
		assert.ok( gap( d ) < 1, `${ gap( d ) }` );

	} );

	test( 'a knock back off a head-on hit never drives it back into what it hit', () => {

		const { d, hit } = walled( { side: 0, speed: 10 } );
		hit( 10 );
		for ( let t = 0; t < 1; t += DT ) {

			d.kartSteer( DT, 0 );
			const towards = Math.cos( d.course * Math.PI / 180 ) * d.speed;
			assert.ok( towards <= 1e-6, `${ towards } m/s towards it at ${ t.toFixed( 2 ) } s` );

		}

	} );

	test( 'hard hits score at most once every few seconds', () => {

		const { d, hit, paid } = walled( { speed: 12 } );
		hit( 12 );
		d.clock += 1;
		d.speed = 12; d.heading = 0; d.course = 0;
		hit( 12 );
		assert.equal( paid.length, 1 );
		d.clock += 3;
		d.speed = 12; d.heading = 0; d.course = 0;
		hit( 12 );
		assert.equal( paid.length, 2 );

	} );

	test( 'R puts it back with no spin or slide, and its tracks start afresh', () => {

		const { d } = kart( { surface: MOON } );
		let lifted = 0;
		Object.assign( d, {
			spin: 3, slip: { held: 1, extra: 20 }, sliding: 0.8, lastGood: { east: 0, north: 0, y: 0 }, launch: false,
			tracks: { lift: () => lifted ++ },
			wallAhead: () => ( { travel: 0 } ),
		} );
		d.respawn();
		assert.equal( d.spin, 0 );
		assert.deepEqual( d.slip, { held: 0, extra: 0 } );
		assert.equal( lifted, 1 );

	} );

	test( 'tracks are carried when the frame moves (the asteroids recentre)', () => {

		const root = new Group();
		const tracks = createTyreTracks( root, { life: 40, colour: 0x999999 } );
		roll( tracks, 0, 2, 0.5 );
		const position = root.children[ 0 ].geometry.attributes.position;
		const before = position.getZ( 0 );
		tracks.transform( new Matrix4().makeTranslation( 0, 0, - 1000 ) );
		assert.ok( Math.abs( position.getZ( 0 ) - ( before - 1000 ) ) < 1e-3 );
		// And the next segment joins on where it now is, not 1 km away.
		roll( tracks, - 1000 + 2.5, - 1000 + 2.5, 0.5 );
		const last = tracks.count;
		let longest = 0;
		for ( let n = 0; n + 2 < position.count; n += 3 ) longest = Math.max( longest, Math.abs( position.getZ( n ) - position.getZ( n + 2 ) ) );
		assert.ok( longest < 5, `${ longest } m` );
		assert.ok( last > 0 );

	} );

	test( 'a new segment uploads only itself', () => {

		const tracks = createTyreTracks( new Group(), { life: 40, colour: 0x999999 } );
		roll( tracks, 0, 0.5, 0.5 );
		const { position } = tracks.mesh.geometry.attributes;
		position.clearUpdateRanges();
		roll( tracks, 1, 1, 0.5 );
		assert.ok( position.updateRanges.length > 0 );
		for ( const range of position.updateRanges ) assert.ok( range.count <= 18 * 2, JSON.stringify( range ) );

	} );

} );

describe( 'Tracks that stay', () => {

	test( 'on a world with no air they never fade; Mars\'s wind still fills them in, slowly', () => {

		for ( const id of [ 'moon', 'vesta', 'ceres' ] ) assert.equal( WORLDS[ id ].surface.trackLife, Infinity, id );
		assert.ok( WORLDS.mars.surface.trackLife >= 60 && Number.isFinite( WORLDS.mars.surface.trackLife ) );
		const tracks = createTyreTracks( new Group(), { life: Infinity, colour: 0x999999 } );
		roll( tracks, 0, 4, 0.5 );
		const count = tracks.count;
		tracks.update( 100000 );
		assert.equal( tracks.count, count );

	} );

	test( 'a long way of them is kept, the oldest given up first', () => {

		const tracks = createTyreTracks( new Group(), { life: Infinity, colour: 0x999999 } );
		roll( tracks, 0, 5000, 0.5 );
		assert.ok( tracks.count >= 1500 && tracks.count <= 1600, `${ tracks.count }` );

	} );

	test( 'stopping and driving on again on the same world keeps them', () => {

		const { d } = kart( { surface: MOON } );
		d.models = { group: new Group() };
		d.setUpTracks();
		const first = d.tracks;
		roll( first, 0, 4, 0.5 );
		const count = first.count;
		d.setUpTracks();
		assert.equal( d.tracks, first );
		assert.equal( d.tracks.count, count );
		// Another world: new ones.
		d.surfaceOf = () => WORLDS.mars.surface;
		d.setUpTracks();
		assert.notEqual( d.tracks, first );
		assert.equal( d.tracks.count, 0 );

	} );

} );

describe( 'Wind', () => {

	// A kart with nothing in its way (or a wall `wall` m ahead, east), moving 1 s.
	const windy = ( over = {}, wall = null ) => {

		const { d } = kart( { surface: null, speed: 0 } );
		Object.assign( d, { east: 0, north: 0, wallAhead: ( de, dn, distance ) => wall !== null && de > 0 && wall < distance ? { travel: wall, east: - 1, north: 0 } : null, crash() {} }, over );
		return d;

	};

	test( 'on the ground: no push', () => {

		const d = windy( { grounded: true, wind: { east: 10, north: 0 } } );
		d.move( 1 );
		assert.equal( d.east, 0 );

	} );

	test( 'a jump is pushed', () => {

		const d = windy( { grounded: false, wind: { east: 10, north: 0 } } );
		d.move( 1 );
		assert.ok( Math.abs( d.east - 3 ) < 1e-9, `${ d.east }` );

	} );

	test( 'the plane drifts, more', () => {

		const d = windy( { grounded: false, flying: true, wind: { east: 10, north: 0 } } );
		d.move( 1 );
		assert.ok( Math.abs( d.east - 7 ) < 1e-9, `${ d.east }` );

	} );

	test( 'a headwind slows the plane over the ground', () => {

		const d = windy( { grounded: false, flying: true, speed: 20, heading: 0, course: 0, wind: { east: 0, north: - 10 } } );
		d.move( 1 );
		assert.ok( Math.abs( d.north - 13 ) < 1e-9, `${ d.north }` );

	} );

	test( 'no wind, as before', () => {

		const a = windy( { grounded: false, speed: 12, wind: null } );
		const b = windy( { grounded: false, speed: 12 } );
		a.move( 1 );
		b.move( 1 );
		assert.deepEqual( [ a.east, a.north ], [ b.east, b.north ] );

	} );

	test( 'turns untouched', () => {

		const d = windy( { grounded: false, speed: 12, heading: 30, course: 30, wind: { east: 10, north: 5 } } );
		for ( let i = 0; i < 10; i ++ ) d.move( 0.1 );
		assert.deepEqual( [ d.speed, d.course, d.heading ], [ 12, 30, 30 ] );

	} );

	test( 'a wall still stops it', () => {

		const d = windy( { grounded: false, wind: { east: 10, north: 0 } }, 0.5 );
		d.move( 1 );
		assert.ok( d.east <= 0.5 + 1e-9, `${ d.east }` );

	} );

} );

describe( 'Dust grains', () => {

	const MOON_G = 9.81 * 0.165;
	const VESTA_G = 0.25;
	const flown = ( grains, seconds, dt = DT ) => {

		for ( let t = 0; t < seconds - 1e-9; t += dt ) grains.update( dt );

	};

	test( 'a grain arcs up and is gone once back down to where it started', async () => {

		const { createGrains } = await import( '../src/drive-grains.js' );
		const root = new Group();
		const grains = createGrains( root, { colour: 0x999999 } );
		grains.throw( new Vector3( 0, 0.1, 0 ), new Vector3( 0, 2, - 1 ), MOON_G );
		assert.equal( grains.count, 1 );
		flown( grains, 1 );
		assert.equal( grains.count, 1, 'still flying after 1 s (2 m/s up at the Moon\'s gravity: about 2.5 s)' );
		const sprite = root.children.find( child => child.visible );
		assert.ok( sprite.position.y > 0.1, `higher than it started: ${ sprite.position.y }` );
		flown( grains, 1.6 );
		assert.equal( grains.count, 0, 'back down and gone: nothing hangs in the air' );
		assert.ok( root.children.every( child => ! child.visible ) );

	} );

	test( 'low gravity: the same throw lasts longer, but never past GRAIN_LONGEST', async () => {

		const { createGrains, GRAIN_LONGEST } = await import( '../src/drive-grains.js' );
		const moon = createGrains( new Group(), { colour: 0x999999 } );
		const vesta = createGrains( new Group(), { colour: 0x999999 } );
		moon.throw( new Vector3(), new Vector3( 0, 1, 0 ), MOON_G );
		vesta.throw( new Vector3(), new Vector3( 0, 1, 0 ), VESTA_G );
		flown( moon, 1.5 );
		flown( vesta, 1.5 );
		assert.equal( moon.count, 0 );
		assert.equal( vesta.count, 1 );
		// 1 m/s up at 0.25 m/s² would be 8 s up and down: cut short.
		flown( vesta, GRAIN_LONGEST - 1.5 + 0.05 );
		assert.equal( vesta.count, 0 );
		assert.ok( GRAIN_LONGEST < 8 );

	} );

	test( 'no upward throw: gone at once, never stuck', async () => {

		const { createGrains } = await import( '../src/drive-grains.js' );
		const grains = createGrains( new Group(), { colour: 0x999999 } );
		grains.throw( new Vector3(), new Vector3( 1, 0, 0 ), MOON_G );
		grains.throw( new Vector3(), new Vector3( 0, - 1, 0 ), MOON_G );
		grains.throw( new Vector3(), new Vector3( 0, 1, 0 ), 0 );
		flown( grains, 0.1 );
		assert.equal( grains.count, 0 );

	} );

	test( 'a pool\'s worth at most, the oldest reused', async () => {

		const { createGrains } = await import( '../src/drive-grains.js' );
		const root = new Group();
		const grains = createGrains( root, { size: 10, colour: 0x999999 } );
		for ( let i = 0; i < 25; i ++ ) grains.throw( new Vector3(), new Vector3( 0, 2, 0 ), MOON_G );
		assert.equal( grains.count, 10 );
		assert.equal( root.children.length, 10 );

	} );

	test( 'a huge dt leaves none flying, and none under the ground', async () => {

		const { createGrains } = await import( '../src/drive-grains.js' );
		const root = new Group();
		const grains = createGrains( root, { colour: 0x999999 } );
		grains.throw( new Vector3( 0, 0.1, 0 ), new Vector3( 0, 2, 0 ), MOON_G );
		grains.update( 30 );
		assert.equal( grains.count, 0 );
		assert.ok( root.children.every( child => ! child.visible ) );

	} );

	test( 'moved with the frame as it\'s recentred, still arcing the same way', async () => {

		const { createGrains } = await import( '../src/drive-grains.js' );
		const root = new Group();
		const grains = createGrains( root, { colour: 0x999999 } );
		grains.throw( new Vector3( 0, 0.1, 0 ), new Vector3( 1, 2, 0 ), MOON_G );
		grains.update( 0.5 );
		const sprite = root.children.find( child => child.visible );
		const before = sprite.position.clone();
		grains.transform( new Matrix4().makeTranslation( - 100, 0, 0 ) );
		assert.ok( sprite.position.distanceTo( before.clone().add( new Vector3( - 100, 0, 0 ) ) ) < 1e-9 );
		// A quarter turn about up: its sideways speed turns with it.
		grains.transform( new Matrix4().makeRotationY( Math.PI / 2 ) );
		const x = sprite.position.x;
		grains.update( 0.1 );
		assert.ok( Math.abs( sprite.position.x - x ) < 1e-6, 'its +x speed is now along -z' );

	} );

	test( 'clear hides them all', async () => {

		const { createGrains } = await import( '../src/drive-grains.js' );
		const root = new Group();
		const grains = createGrains( root, { colour: 0x999999 } );
		for ( let i = 0; i < 5; i ++ ) grains.throw( new Vector3(), new Vector3( 0, 2, 0 ), MOON_G );
		grains.clear();
		assert.equal( grains.count, 0 );
		assert.ok( root.children.every( child => ! child.visible ) );

	} );

} );

describe( 'The Moon\'s ground up close (moon-ground.js)', () => {

	const tile = groundTile();
	const N = GROUND_TEXELS;
	const at = ( c, x, y ) => tile[ ( ( y % N ) * N + ( x % N ) ) * 4 + c ] / 255;

	test( 'R is the grit as it always was, in both tiles; the airless worlds read the Moon\'s tile, Mars its own', () => {

		for ( const each of [ tile, marsTile() ] ) {

			let hash = 0;
			for ( let i = 0; i < each.length; i += 4 ) hash = ( Math.imul( hash, 31 ) + each[ i ] ) | 0;
			assert.equal( hash, - 1823743067 );

		}

		assert.deepEqual( [ 'moon', 'mars', 'vesta', 'ceres' ].map( id => LOOKS[ id ].variety.tile ), [ 'moon', 'mars', 'moon', 'moon' ] );
		assert.equal( LOOKS.mars.variety.rays, false );
		for ( const id of FAR ) {

			const [ lo, hi ] = LOOKS[ id ].variety.dark;
			assert.ok( lo > 0 && lo < hi && hi < 0.5, id );

		}

	} );

	test( 'Mars\'s tile: rocky plain roughest of its dark and bright kinds, the rippled dust smoothest; the same every time', () => {

		const mars = marsTile();
		const spread = c => {

			let sum = 0, square = 0;
			for ( let i = 0; i < N * N; i ++ ) {

				const v = mars[ i * 4 + c ] / 255;
				sum += v;
				square += v * v;

			}

			return Math.sqrt( square / ( N * N ) - ( sum / ( N * N ) ) ** 2 );

		};
		assert.ok( spread( 2 ) < spread( 1 ) && spread( 1 ) <= spread( 3 ) + 0.02, [ 1, 2, 3 ].map( spread ).join( ' ' ) );
		assert.deepEqual( marsTile(), mars );

	} );

	test( 'mare, highland and blocks: each evened out to a middle of 0.5, mare the smoothest and blocks the roughest', () => {

		const spread = {};
		for ( const [ c, name ] of [ [ 1, 'mare' ], [ 2, 'highland' ], [ 3, 'blocks' ] ] ) {

			let sum = 0, square = 0;
			for ( let i = 0; i < N * N; i ++ ) {

				const v = tile[ i * 4 + c ] / 255;
				sum += v;
				square += v * v;

			}

			const mean = sum / ( N * N );
			spread[ name ] = Math.sqrt( square / ( N * N ) - mean * mean );
			assert.ok( Math.abs( mean - 0.5 ) < 0.02, `${ name } ${ mean }` );
			assert.ok( Math.abs( spread[ name ] - SPREAD[ name ] ) < 0.05, `${ name } ${ spread[ name ] }` );

		}

		assert.ok( spread.mare < spread.highland && spread.highland < spread.blocks, JSON.stringify( spread ) );

	} );

	test( 'seamless: across the tile\'s edges it changes no more than between neighbours inside it', () => {

		for ( const c of [ 1, 2, 3 ] ) {

			let edge = 0, inside = 0;
			for ( let y = 0; y < N; y ++ ) {

				edge += Math.abs( at( c, N - 1, y ) - at( c, 0, y ) ) + Math.abs( at( c, y, N - 1 ) - at( c, y, 0 ) );
				inside += Math.abs( at( c, N / 2 - 1, y ) - at( c, N / 2, y ) ) + Math.abs( at( c, y, N / 2 - 1 ) - at( c, y, N / 2 ) );

			}

			assert.ok( edge < inside * 1.5, `channel ${ c }: ${ edge.toFixed( 1 ) } at the edges, ${ inside.toFixed( 1 ) } inside` );

		}

	} );

	test( 'made the same every time', () => {

		assert.deepEqual( groundTile(), tile );

	} );

} );

describe( 'Bumps felt on Mars, Vesta and Ceres (body-height.js, worlds.js\'s bumps)', () => {

	// The made-up ground's height at many points along a 400 m line on the equator, with and without
	// the bumps (no NASA heights handed over: the big shapes are 0 here).
	function heights( id, bumps = true ) {

		const world = WORLDS[ id ];
		const ground = createGround( bumps ? world : { ...world, ground: { ...world.ground, bumps: null } } );
		return Array.from( { length: 800 }, ( _, i ) => {

			const a = ( 1000 + i * 0.5 ) / world.radius;
			return ground.groundAt( Math.cos( a ), Math.sin( a ), 0 ).height;

		} );

	}

	test( 'the Moon has none: its ground (and so its challenges\' routes) as it always was', () => {

		assert.equal( WORLDS.moon.ground.bumps ?? null, null );

	} );

	test( 'on Mars, metre-scale bumps a few tens of cm high, smaller on Vesta and Ceres in their weak gravity', () => {

		const size = id => {

			const a = heights( id ), b = heights( id, false );
			return Math.max( ...a.map( ( h, i ) => Math.abs( h - b[ i ] ) ) );

		};
		const mars = size( 'mars' );
		assert.ok( mars > 0.05 && mars < 0.6, `Mars ${ mars }` );
		for ( const id of [ 'vesta', 'ceres' ] ) assert.ok( size( id ) < mars * 0.6, `${ id } ${ size( id ) }` );

	} );

	test( 'left out where the mesh is too coarse to hold them (finest 4 m and up), so they never shimmer', () => {

		const world = WORLDS.mars;
		const ground = createGround( world );
		const plain = createGround( { ...world, ground: { ...world.ground, bumps: null } } );
		for ( let i = 0; i < 50; i ++ ) {

			const a = ( 2000 + i * 3.1 ) / world.radius;
			assert.equal( ground.groundAt( Math.cos( a ), Math.sin( a ), 0, 4 ).height, plain.groundAt( Math.cos( a ), Math.sin( a ), 0, 4 ).height );

		}

	} );

} );

describe( 'City Drive: what the tyres are on', () => {

	test( 'grass and sand take a track, a street and a bridge over a park don\'t, water none at all', () => {

		assert.equal( tyreGround( {} ), null );
		assert.deepEqual( tyreGround( { kind: 'green' } ), { soft: true, dust: null, ground: 'sod' } );
		assert.deepEqual( tyreGround( { kind: 'sand' } ), { soft: true, dust: null, ground: 'dirt' } );
		assert.equal( tyreGround( { kind: 'green', above: 6 } ), null );
		assert.equal( tyreGround( { kind: 'rock' } ), null );
		assert.equal( tyreGround( { white: 0.8 } ).soft, true );
		assert.deepEqual( tyreGround( { afloat: true, kind: 'sand', white: 1 } ), { none: true } );

	} );

} );
