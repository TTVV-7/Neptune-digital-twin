import { hornAudio } from './horns.js';
import { storage } from './places.js';

// The ride's sounds while it's driven (docs/world-drive.md, "Engine and road sounds"): its engine,
// revving through its gears with the speed, louder and brighter on the gas, burbling off it, dipping
// for a moment at each shift and screaming in a wheelspin or with its wheels off the ground; the
// tyres' squeal while they scrub on the Earth's roads (a drift, a spin, wheelspin: drive.js's
// `scrub`, which lays the skid marks too); the road's roar under it and the wind past it, both
// growing with speed; and the booster's roar while it fires. Each ride sounds like what it is
// (PROFILES): a kart's single buzzing cylinder, a muscle car's V8, a hypercar's howl, a diesel's
// clatter for the trucks and the construction rides, an electric whine for the rover and the saucer,
// and a hovercraft's fan. Where there's no air (the Moon, Vesta...: the Driver's effects.air) no
// wind, and the engine is heard only muffled, through the seat.
//
// All made with WebAudio as it plays (oscillators, a loop of noise, filters and gains: about fifteen
// nodes, nothing to load), on the page's one AudioContext (horns.js's), made at the first click or
// key, as a browser won't play sound before. Built when first heard and taken down after a moment of
// silence (on the globe, paused, the switch off), so nothing runs while it's quiet. The pause menu's
// "Engine sounds" switch (kept in this browser, on unless it's turned off) turns it all off.

const KEY = 'world-drive.engine';
const KMH = 3.6;
// How loud it all is, under the music's default 0.6.
const MASTER = 0.42;
// How quickly (s, time constants) the levels and the pitch follow; the pitch a touch slower than
// the levels, a fall slower than a rise.
const LEVEL_EASE = 0.05;
const PITCH_EASE = 0.06;
// A gear change: the engine's level dips to SHIFT_DIP for SHIFT_TIME s.
const SHIFT_TIME = 0.16;
const SHIFT_DIP = 0.35;
// Shifts up at this share of the redline (on the gas; higher in a wheelspin), down below this.
const UP_AT = 0.9;
const DOWN_AT = 0.42;
// Silent this long (s), it's taken down.
const IDLE_OFF = 1.5;

// How each kind of engine sounds: `cyl` cylinders (the note is how often they fire: rpm / 60 × cyl / 2),
// an idle and a redline (rpm), `gears` (each gear's top as a share of the ride's top speed; none: it
// revs straight with the speed), the engine's level (`loud`) and how bright it gets on the gas (`bright`,
// Hz of the filter), `kind` ('petrol', 'diesel' with a clatter, 'electric' a whine, 'fan' a drone) and
// the share of its sub-octave (`sub`, the lumpy rumble a V8 has).
const PROFILES = {
	kart: { kind: 'petrol', cyl: 1, idle: 2200, red: 9500, gears: null, loud: 0.8, bright: 2600, sub: 0.15 },
	small: { kind: 'petrol', cyl: 2, idle: 1500, red: 7000, gears: null, loud: 0.65, bright: 1600, sub: 0.2 },
	petrol: { kind: 'petrol', cyl: 6, idle: 850, red: 6800, gears: [ 0.24, 0.4, 0.57, 0.75, 1 ], loud: 0.85, bright: 2200, sub: 0.35 },
	v8: { kind: 'petrol', cyl: 8, idle: 750, red: 6200, gears: [ 0.26, 0.44, 0.62, 0.8, 1 ], loud: 1, bright: 1900, sub: 0.7 },
	race: { kind: 'petrol', cyl: 10, idle: 1100, red: 9000, gears: [ 0.18, 0.3, 0.43, 0.57, 0.71, 0.85, 1 ], loud: 1, bright: 3200, sub: 0.25 },
	diesel: { kind: 'diesel', cyl: 6, idle: 650, red: 2600, gears: [ 0.15, 0.27, 0.4, 0.55, 0.7, 0.85, 1 ], loud: 0.95, bright: 1200, sub: 0.5 },
	electric: { kind: 'electric', cyl: 2, idle: 0, red: 9000, gears: null, loud: 0.5, bright: 3000, sub: 0 },
	fan: { kind: 'fan', cyl: 4, idle: 1800, red: 5200, gears: null, loud: 0.8, bright: 1400, sub: 0.3 },
	// A bike has no engine: only its tyres on the road and the wind.
	bike: { kind: 'electric', cyl: 1, idle: 0, red: 3000, gears: null, loud: 0, bright: 1000, sub: 0 },
};

// Which engine each ride has; anything not named is a straight six (the pickup, the sedan...), and
// the construction rides (works.js) diesels.
const RIDES = {
	'go-kart': 'kart',
	'golf-cart': 'electric',
	'tuk-tuk': 'small',
	'lawn-tractor': 'small',
	'ice-cream-van': 'petrol',
	'muscle-car': 'v8',
	'cyber-muscle': 'v8',
	'monster-truck': 'v8',
	'night-cruiser': 'v8',
	'police-cruiser': 'v8',
	'farm-truck': 'diesel',
	'city-bus': 'diesel',
	'formula-racer': 'race',
	'hypercar': 'race',
	'neon-racer': 'race',
	'retro-wedge': 'race',
	'sports-coupe': 'race',
	'rocket-dragster': 'race',
	'dune-buggy': 'petrol',
	'lunar-rover': 'electric',
	'flying-saucer': 'electric',
	'hovercraft': 'fan',
	'road-bike': 'bike',
	'sport-bike': 'race',
	'chopper': 'small',
	'dirt-bike': 'small',
	'delivery-moped': 'small',
	'e-scooter': 'electric',
	'trail-scooter': 'electric',
	'electric-dirt-bike': 'electric',
};

export function profileOf( vehicle ) {

	if ( ! vehicle ) return PROFILES.petrol;
	const named = RIDES[ vehicle.id ];
	if ( named ) return PROFILES[ named ];
	return vehicle.works ? PROFILES.diesel : PROFILES.petrol;

}

// The engine's speed (rpm) and gear for a ride going `share` of its top speed, in `gear` before
// (0 the first), on the gas or not. Pure, for the tests.
export function rpmAt( profile, share, gear, onGas ) {

	const { idle, red, gears } = profile;
	share = Math.abs( share );
	if ( ! gears ) return { rpm: Math.max( idle, red * Math.min( 1.1, share ) * 0.95 ), gear: 0, shifted: false };
	const of = g => red * share / gears[ g ];
	let next = Math.min( gear, gears.length - 1 );
	// Up while it's over the shift point (never past the top gear), down while it's under the floor.
	while ( next < gears.length - 1 && of( next ) > red * ( onGas ? UP_AT : 0.8 ) ) next ++;
	while ( next > 0 && of( next ) < red * DOWN_AT && of( next - 1 ) < red * UP_AT * 0.95 ) next --;
	return { rpm: Math.min( red * 1.04, Math.max( idle, of( next ) ) ), gear: next, shifted: next !== gear };

}

let on = null;
export function engineSoundOn() {

	on ??= storage( () => localStorage.getItem( KEY ) ) !== 'off';
	return on;

}

export function setEngineSoundOn( yes ) {

	on = !! yes;
	storage( () => localStorage.setItem( KEY, on ? 'on' : 'off' ) );

}

// How loud the engine itself is (0..1, the pause menu's Engine slider, kept in this browser): the
// engine and a diesel's clatter only; the tyres, road, wind and booster stay as they are. A third at
// first (since 2026-12-11: Tom found it too much at full), as he picked from clips of the choices.
const VOLUME_KEY = 'world-drive.engine-volume';
const VOLUME = 0.35;
let volume = null;
export function engineVolume() {

	if ( volume === null ) {

		const kept = Number( storage( () => localStorage.getItem( VOLUME_KEY ) ) ?? NaN );
		volume = Number.isFinite( kept ) && kept >= 0 && kept <= 1 ? kept : VOLUME;

	}

	return volume;

}

export function setEngineVolume( value ) {

	volume = Math.min( 1, Math.max( 0, Number( value ) || 0 ) );
	storage( () => localStorage.setItem( VOLUME_KEY, String( volume ) ) );

}

// A soft clip, for the petrol engines' grit.
function clipCurve() {

	const n = 1024;
	const curve = new Float32Array( n );
	for ( let i = 0; i < n; i ++ ) {

		const x = i / ( n - 1 ) * 2 - 1;
		curve[ i ] = Math.tanh( 2.2 * x ) / Math.tanh( 2.2 );

	}

	return curve;

}

function noiseBuffer( context ) {

	const length = Math.floor( context.sampleRate * 2 );
	const buffer = context.createBuffer( 1, length, context.sampleRate );
	const data = buffer.getChannelData( 0 );
	// Brown-ish: white noise, a little smoothed, so the road and the wind aren't hiss.
	let last = 0;
	for ( let i = 0; i < length; i ++ ) {

		const white = Math.random() * 2 - 1;
		last = last * 0.6 + white * 0.4;
		data[ i ] = last * 1.6;

	}

	return buffer;

}

// The sounds. `enabled` false (a test) makes none.
// Stones: sharp little knocks at random over a soft bed, two seconds of them.
function stonesBuffer( c ) {

	const rate = c.sampleRate, buffer = c.createBuffer( 1, rate * 2, rate ), data = buffer.getChannelData( 0 );
	let knock = 0, smooth = 0;
	for ( let i = 0; i < data.length; i ++ ) {

		if ( Math.random() < 90 / rate ) knock = 0.35 + Math.random() * 0.65;
		knock *= Math.exp( - 420 / rate );
		smooth += ( Math.random() * 2 - 1 - smooth ) * 0.3;
		data[ i ] = ( Math.random() * 2 - 1 ) * knock + smooth * 0.12;

	}

	return buffer;

}

// A tunnel's echo: noise dying away over a second and a half, its highs first.
function echoBuffer( c ) {

	const long = Math.round( c.sampleRate * 1.5 ), buffer = c.createBuffer( 2, long, c.sampleRate );
	for ( let channel = 0; channel < 2; channel ++ ) {

		const data = buffer.getChannelData( channel );
		let low = 0;
		for ( let i = 0; i < long; i ++ ) { const t = i / long; low += ( Math.random() * 2 - 1 - low ) * ( 0.7 - 0.6 * t ); data[ i ] = low * ( 1 - t ) ** 3; }

	}

	return buffer;

}

export function createEngineSound( { enabled = true } = {} ) {

	let context = null;
	let nodes = null;
	let profile = PROFILES.petrol;
	let gear = 0;
	let shiftLeft = 0;
	let rpm = 0;
	let quiet = 0;
	let clock = 0;
	// What it's playing now (0..1 each), for the tests.
	const now = { engine: 0, rpm: 0, gear: 0, squeal: 0, road: 0, wind: 0, roar: 0 };

	function build() {

		context ??= hornAudio();
		if ( ! context ) return false;
		const c = context;
		const master = c.createGain();
		master.gain.value = 0;
		master.connect( c.destination );

		// The engine: a sawtooth at its firing note, one an octave down (detuned, for the beat) and a
		// square an octave up, clipped a little and through a low-pass that opens on the gas.
		const engine = c.createGain();
		engine.gain.value = 0;
		const filter = c.createBiquadFilter();
		filter.type = 'lowpass';
		filter.Q.value = 2;
		const shaper = c.createWaveShaper();
		shaper.curve = clipCurve();
		const main = c.createOscillator();
		main.type = 'sawtooth';
		const sub = c.createOscillator();
		sub.type = 'sawtooth';
		sub.detune.value = 7;
		const high = c.createOscillator();
		high.type = 'square';
		const mainGain = c.createGain();
		const subGain = c.createGain();
		const highGain = c.createGain();
		main.connect( mainGain ).connect( shaper );
		sub.connect( subGain ).connect( shaper );
		high.connect( highGain ).connect( shaper );
		shaper.connect( filter ).connect( engine ).connect( master );

		// Noise, looped, through its own filters: the tyres' squeal, the road, the wind, the booster's
		// roar and a diesel's clatter.
		const noise = c.createBufferSource();
		noise.buffer = noiseBuffer( c );
		noise.loop = true;
		const layer = ( type, frequency, q ) => {

			const f = c.createBiquadFilter();
			f.type = type;
			f.frequency.value = frequency;
			f.Q.value = q;
			const g = c.createGain();
			g.gain.value = 0;
			noise.connect( f ).connect( g ).connect( master );
			return { filter: f, gain: g };

		};

		const squeal = layer( 'bandpass', 1150, 9 );
		const road = layer( 'lowpass', 220, 0.7 );
		const wind = layer( 'bandpass', 500, 0.6 );
		const roar = layer( 'lowpass', 420, 1 );
		const clatter = layer( 'bandpass', 2600, 1.5 );
		// The ground's rumble after a quake, and a storm's gale howling (events.js, weather.js).
		const rumble = layer( 'lowpass', 55, 1.2 );
		const gale = layer( 'bandpass', 380, 1.4 );
		// The squeal is two notes: a second, higher band through the same gain.
		const squealHigh = c.createBiquadFilter();
		squealHigh.type = 'bandpass';
		squealHigh.frequency.value = 2300;
		squealHigh.Q.value = 12;
		noise.connect( squealHigh ).connect( squeal.gain );

		const t = c.currentTime;
		// Stones under the tyres on gravel: its own loop of clicks and crackles.
		const stones = c.createBufferSource();
		stones.buffer = stonesBuffer( c );
		stones.loop = true;
		const crunchFilter = c.createBiquadFilter();
		crunchFilter.type = 'bandpass';
		crunchFilter.frequency.value = 1500;
		crunchFilter.Q.value = 0.6;
		const crunchGain = c.createGain();
		crunchGain.gain.value = 0;
		stones.connect( crunchFilter ).connect( crunchGain ).connect( master );
		const crunch = { filter: crunchFilter, gain: crunchGain };

		for ( const o of [ main, sub, high, noise, stones ] ) o.start( t );
		nodes = { stones, crunch, master, hall: null, wet: null, engine, filter, main, sub, high, mainGain, subGain, highGain, squeal, squealHigh, road, wind, roar, clatter, rumble, gale, noise };
		setProfile( profile );
		return true;

	}

	// Back off a tunnel's walls: the lot again through a hall's worth of echo (made at the first
	// tunnel: it's work for the phone's sound all the while it's there).
	function echoes( amount ) {

		if ( ! nodes?.hall ) {

			if ( ! nodes || amount <= 0 || ! context.createConvolver ) return;
			const hall = nodes.hall = context.createConvolver(), wet = nodes.wet = context.createGain();
			hall.buffer = echoBuffer( context );
			wet.gain.value = 0;
			nodes.master.connect( hall ).connect( wet ).connect( context.destination );

		}

		ease( nodes.wet.gain, amount * 0.9, 0.15 );

	}

	function tearDown() {

		if ( ! nodes ) return;
		const { master, hall, wet, main, sub, high, noise } = nodes;
		for ( const o of [ main, sub, high, noise, nodes.stones ] ) {

			try {

				o.stop();

			} catch {

				// (Already stopped.)

			}

		}

		master.disconnect();
		hall?.disconnect();
		wet?.disconnect();
		nodes = null;

	}

	function setProfile( p ) {

		profile = p;
		gear = 0;
		if ( ! nodes ) return;
		const { main, sub, high, mainGain, subGain, highGain } = nodes;
		const electric = p.kind === 'electric';
		const fan = p.kind === 'fan';
		main.type = electric ? 'sine' : fan ? 'triangle' : 'sawtooth';
		sub.type = electric ? 'triangle' : 'sawtooth';
		high.type = electric ? 'sine' : 'square';
		mainGain.gain.value = electric ? 0.5 : 0.55;
		subGain.gain.value = electric ? 0.12 : p.sub * 0.6;
		highGain.gain.value = electric ? 0.25 : p.kind === 'diesel' ? 0.05 : 0.12;

	}

	function ease( param, value, time = LEVEL_EASE ) {

		param.setTargetAtTime( value, context.currentTime, time );

	}

	// Out of sight (another tab, the phone locked), silent at once: the frames stop, and with them
	// the updates that would quieten it.
	if ( enabled && typeof document !== 'undefined' ) {

		document.addEventListener( 'visibilitychange', () => {

			if ( ! nodes ) return;
			if ( ! document.hidden ) return context.resume?.().catch( () => {} );
			nodes.master.gain.setValueAtTime( 0, context.currentTime );
			// (And the whole page's sound stopped, which a phone would go on working out, silent, on its
			// battery, till it's back.)
			context.suspend?.().catch( () => {} );

		} );

	}

	return {

		now,

		// The ride driven now ({ id, works }, as vehicles.js lists it).
		setVehicle( vehicle ) {

			const p = profileOf( vehicle );
			if ( p !== profile ) setProfile( p );

		},

		// Each frame: the Driver (or null when nothing's driven), whether it's heard now (driving, not
		// paused), and the share of the air there (0 none, 1 the Earth's).
		// ( echo: 0 in the open to 1 deep in a tunnel. )
		update( dt, driver, { heard = true, air = 1, echo = 0 } = {} ) {

			echoes( echo );

			clock += dt;
			const wanted = enabled && engineSoundOn() && heard && !! driver?.active && ! ( typeof document !== 'undefined' && document.hidden );
			if ( ! wanted ) {

				for ( const k in now ) now[ k ] = 0;
				if ( nodes ) {

					ease( nodes.master.gain, 0, 0.08 );
					quiet += dt;
					if ( quiet > IDLE_OFF ) tearDown();

				}

				return;

			}

			quiet = 0;
			if ( ! nodes && ! build() ) return;
			if ( context.state === 'suspended' ) context.resume().catch( () => {} );
			const d = driver;
			const top = ( d.spec?.topSpeed ?? 120 ) / KMH;
			const speed = Math.abs( d.speed ?? 0 );
			const share = speed / top;
			const plane = !! d.aircraft?.on;
			const wheelsDown = d.grounded && ! d.flying && ! d.air && ! plane;
			const gas = d.pedal === 1 || !! d.firing;
			const braking = d.pedal === - 1;

			// The engine's speed: its gear's, revving free with its wheels off the ground (or spinning),
			// steady and high as a plane or flying.
			const geared = rpmAt( profile, share, gear, gas );
			if ( geared.shifted && wheelsDown && speed > 2 ) shiftLeft = SHIFT_TIME;
			gear = geared.gear;
			let want = geared.rpm;
			const { idle, red } = profile;
			if ( plane || d.flying ) want = red * 0.72;
			else if ( ! wheelsDown ) want = gas ? red * 0.92 : Math.max( idle, want * 0.7 );
			want = Math.max( want, idle + ( red - idle ) * 0.85 * ( d.wheelspin ?? 0 ) );
			// A little wander, as a real engine never holds a note dead still.
			want *= 1 + 0.006 * Math.sin( clock * 9.3 ) + 0.004 * Math.sin( clock * 23.1 );
			rpm = rpm ? rpm + ( want - rpm ) * Math.min( 1, dt / PITCH_EASE ) : want;
			shiftLeft = Math.max( 0, shiftLeft - dt );

			const electric = profile.kind === 'electric';
			const n = nodes;
			// Its note: how often its cylinders fire (an electric motor's whine higher still).
			const note = electric ? 120 + rpm / 60 * 9 : Math.max( 18, rpm / 60 * profile.cyl / 2 );
			n.main.frequency.setTargetAtTime( note, context.currentTime, 0.02 );
			n.sub.frequency.setTargetAtTime( note / 2, context.currentTime, 0.02 );
			n.high.frequency.setTargetAtTime( note * 2, context.currentTime, 0.02 );
			const load = gas ? 1 : braking ? 0.12 : 0.3;
			const revs = Math.min( 1, ( rpm - idle ) / Math.max( 1, red - idle ) );
			// No air: only what comes through the seat, low and dull.
			const muffle = air > 0 ? 1 : 0.35;
			ease( n.filter.frequency, Math.min( 12000, ( 250 + note * 2.5 + load * profile.bright * ( 0.5 + revs ) ) * ( air > 0 ? 1 : 0.3 ) ) );
			const dip = shiftLeft > 0 ? SHIFT_DIP : 1;
			const level = profile.loud * ( electric ? revs * 0.9 + 0.05 : 0.35 + 0.65 * load ) * ( 0.55 + 0.45 * revs ) * dip * muffle * 0.32;
			const loud = engineVolume();
			ease( n.engine.gain, level * loud, shiftLeft > 0 ? 0.015 : LEVEL_EASE );
			ease( n.clatter.gain.gain, profile.kind === 'diesel' ? ( 0.04 + 0.08 * load ) * ( 0.5 + revs ) * muffle * loud : 0 );

			// The tyres' squeal: only where drive.js says they scrub (the Earth's roads), and moving.
			const squeal = air > 0 ? Math.min( 1, d.scrub ?? 0 ) * Math.min( 1, speed / 8 ) : 0;
			ease( n.squeal.gain.gain, squeal * 0.22 );
			ease( n.squeal.filter.frequency, 1050 + 180 * Math.sin( clock * 6.1 ) + 120 * Math.sin( clock * 13.7 ), 0.03 );
			// The road's roar under the tyres, and the wind past it (none without air).
			const road = wheelsDown && ! d.floats ? Math.min( 1, share ) : 0;
			ease( n.road.gain.gain, road * 0.32 * muffle );
			ease( n.road.filter.frequency, 140 + 260 * Math.min( 1, share ) );
			// Gravel crunching (`rocky`, 0..1: City Drive), quicker and brighter the faster it rolls.
			const rocky = wheelsDown ? Math.min( 1, d.crunch ?? d.rocky ?? 0 ) : 0;
			ease( n.crunch.gain.gain, rocky * 0.5 * muffle, 0.06 );
			// (`tread`: what else it's rolling over, each with its own note: snow's low squeak, sod's dull swish.)
			if ( n.stones.playbackRate ) ease( n.stones.playbackRate, ( 0.6 + 0.8 * Math.min( 1, speed / 25 ) ) * ( d.tread?.pitch ?? 1 ), 0.1 );
			if ( n.crunch.filter?.frequency ) ease( n.crunch.filter.frequency, d.tread?.hz ?? 1500, 0.1 );
			// At full boost the wind swells and opens up (the rush, screen-fx.js), as it does past an
			// open window: louder and brighter, without a hiss.
			const rush = air * Math.min( 1, d.effects?.rush ?? 0 );
			const wind = air * Math.min( 1, ( speed / 55 ) ** 2 ) * ( wheelsDown ? 0.7 : 1 );
			ease( n.wind.gain.gain, wind * 0.4 * ( 1 + 0.6 * rush ) );
			ease( n.wind.filter.frequency, 350 + 1400 * Math.min( 1, speed / 70 ) + 900 * rush );
			// The booster: a roar while it fires (and in overdrive).
			const roar = d.firing ? 0.6 + 0.4 * ( d.warp ?? 0 ) : d.boost ? 0.35 : 0;
			ease( n.roar.gain.gain, roar * 0.45 * ( air > 0 ? 1 : 0.4 ), roar ? 0.04 : 0.25 );
			// The ground rumbling (events.js's level, 0..1) and a storm's gale (weather.js's, m/s).
			ease( n.rumble.gain.gain, Math.min( 1, d.rumble ?? 0 ) * 1.1, 0.15 );
			const gale = d.gale ? Math.min( 1, Math.hypot( d.gale.east, d.gale.north ) / 30 ) : 0;
			ease( n.gale.gain.gain, gale * 0.3 * ( air > 0 ? 1 : 0.4 ), 0.4 );
			ease( n.gale.filter.frequency, 300 + 260 * gale + 90 * Math.sin( clock * 0.9 ), 0.2 );
			ease( n.master.gain, MASTER, 0.1 );

			Object.assign( now, { engine: level * loud, rpm, gear: profile.gears ? gear + 1 : 0, squeal, road, wind, roar } );

		},

		dispose() {

			tearDown();

		},

	};

}
