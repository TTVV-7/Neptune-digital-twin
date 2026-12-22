import { Color, MathUtils, Vector3 } from 'three';
import { visitNote } from './visit.js';

// City Drive's time of day. The hour sets where the sun is, and that sets everything else: its light's
// colour and strength, the sky's, the air's, how far the night's come on (lighting.js's lamps, the
// lit windows, the headlights). Low in the west it goes gold, then red; after it the sky holds its
// blue a while; then the moon, a thin cold light, and the stars. Left alone the clock runs, a whole
// day in some forty minutes (slower through the day than the night), from mid-afternoon, and carries on
// from place to place through a visit (visit.js); or one time's picked, glided to, and it stays.
//
// The sun goes up to 47 degrees, as over a northern city in early autumn: high enough to reach down
// into a street of towers, low enough for long shadows all day.

export const TIMES = [
	{ id: 'auto', name: 'Auto' },
	{ id: 'day', name: 'Day', hour: 14.9 },
	{ id: 'sunset', name: 'Sunset', hour: 19.2 },
	{ id: 'night', name: 'Night', hour: 22.5 },
	{ id: 'dawn', name: 'Dawn', hour: 6.85 },
];
const START = 14.9;
const HIGHEST = 47, LOWEST = 30, NOON = 13, HALF_DAY = 6.5;
// The clock's pace, in hours a second: the day in some 25 minutes, dusk and dawn over four each, the night eight.
const PACE = { day: 11.2 / 1510, dusk: 2 / 260, night: 8.8 / 480 };
// Seconds a picked time takes to come round, and between notes of the hour.
const GLIDE = 2, NOTED = 10;

// By the sun's height (degrees): the light it (or, under the horizon, the moon) gives, the sky's
// light from above, the sky's colours, how much of the surroundings' reflections show, and the clouds.
const c = hex => new Color( hex );
const KEYS = [
	{ at: - 14, sun: c( 0x9db6ff ), power: 0.42, hemi: 0.2, over: c( 0x6f86c4 ), under: c( 0x20242e ), zenith: c( 0x0a1226 ), horizon: c( 0x1d2740 ), env: 0.2, cloud: c( 0x1c2436 ), shade: c( 0x0b101c ), glow: 0 },
	{ at: - 7, sun: c( 0x9db6ff ), power: 0.18, hemi: 0.3, over: c( 0x8291cf ), under: c( 0x2b2c36 ), zenith: c( 0x0b1430 ), horizon: c( 0x3a3f66 ), env: 0.28, cloud: c( 0x4a4668 ), shade: c( 0x1f2440 ), glow: 0.35 },
	{ at: - 2.5, sun: c( 0xff7a45 ), power: 0, hemi: 0.5, over: c( 0xb9a8cf ), under: c( 0x4a4046 ), zenith: c( 0x23386c ), horizon: c( 0xa8788c ), env: 0.42, cloud: c( 0xd98a7c ), shade: c( 0x5b4a6e ), glow: 0.85 },
	{ at: 2, sun: c( 0xff8648 ), power: 2.2, hemi: 0.62, over: c( 0xd8c0c8 ), under: c( 0x5f5148 ), zenith: c( 0x3a5a94 ), horizon: c( 0xe8a680 ), env: 0.5, cloud: c( 0xffc19a ), shade: c( 0x94708a ), glow: 1 },
	{ at: 9, sun: c( 0xffbe82 ), power: 4.2, hemi: 0.72, over: c( 0xeee4e4 ), under: c( 0x625f50 ), zenith: c( 0x4274b4 ), horizon: c( 0xeed3b6 ), env: 0.58, cloud: c( 0xfff0dc ), shade: c( 0xb8a6ac ), glow: 0.5 },
	{ at: 24, sun: c( 0xffecd2 ), power: 5, hemi: 0.95, over: c( 0xe9f1ff ), under: c( 0x6a665a ), zenith: c( 0x3f7cc0 ), horizon: c( 0xd3e2ef ), env: 0.58, cloud: c( 0xffffff ), shade: c( 0xa9b4c6 ), glow: 0.03 },
	{ at: 42, sun: c( 0xfff3e2 ), power: 5.2, hemi: 1, over: c( 0xe6f0ff ), under: c( 0x6e6a5e ), zenith: c( 0x3a78bf ), horizon: c( 0xcfe0f0 ), env: 0.58, cloud: c( 0xffffff ), shade: c( 0xa9b4c6 ), glow: 0 },
];

// Toward the sun at an hour (scene: x west, z north), and its height in degrees.
export function sunAtHour( hour, target = new Vector3() ) {

	const off = ( ( hour - NOON + 36 ) % 24 ) - 12;
	const swing = Math.cos( off / HALF_DAY * Math.PI / 2 ), height = swing * ( swing > 0 ? HIGHEST : LOWEST );
	const az = off * 11.4 * Math.PI / 180, up = height * Math.PI / 180;
	target.set( Math.sin( az ) * Math.cos( up ), Math.sin( up ), - Math.cos( az ) * Math.cos( up ) );
	return Math.max( height, - 30 );

}

// How dark it is for lamps and windows, by the sun's height.
export const darkness = height => 1 - MathUtils.smoothstep( height, - 4, 5 );

// lights: { sun, hemisphere }; sky: sky.js's; toward: the shared vector to the sun that the walls'
// shadows, haze and rays read; weather( base ): told the clear sky's numbers each frame it changes;
// fog: the fog colour the weather starts from; air: another colour kept as it (the mountains').
export function startDaytime( { lights, sky, toward, base, fog, air } ) {

	const note = visitNote( 'time' ), kept = note.read();
	let id = TIMES.some( t => t.id === kept?.id ) ? kept.id : 'auto', hour = START, drawn = null, glide = null, noted = 0;
	const at = TIMES.find( t => t.id === id ).hour;
	if ( at !== undefined ) hour = at;
	else if ( Number.isFinite( kept?.hour ) ) hour = kept.hour;
	const over = new Color();
	const keep = () => { noted = 0; if ( id !== 'held' ) note.write( { id, hour } ); };
	const sun = new Vector3(), moon = new Vector3( - 0.42, 0.72, 0.38 ).normalize();
	const state = { hour, height: 0, night: 0, warmth: 0, sunlit: 1, id };
	const mixed = ( key, a, b, t, target ) => target.copy( a[ key ] ).lerp( b[ key ], t );

	function apply() {

		const height = state.height = sunAtHour( hour, sun );
		let k = 0;
		while ( k < KEYS.length - 2 && height > KEYS[ k + 1 ].at ) k ++;
		const a = KEYS[ k ], b = KEYS[ k + 1 ], t = MathUtils.clamp( ( height - a.at ) / ( b.at - a.at ), 0, 1 );
		// (The sun's own light is out by the time the moon takes over from it.)
		const moonlit = height < - 2.5;
		toward.copy( moonlit ? moon : sun );
		if ( ! moonlit ) { toward.y = Math.max( toward.y, 0.045 ); toward.normalize(); }
		mixed( 'sun', a, b, t, lights.sun.color );
		if ( a.at === - 7 ) lights.sun.color.copy( a.sun );
		base.sun = MathUtils.lerp( a.power, b.power, t );
		base.sky = MathUtils.lerp( a.hemi, b.hemi, t );
		base.env = MathUtils.lerp( a.env, b.env, t );
		mixed( 'over', a, b, t, over );
		mixed( 'under', a, b, t, lights.hemisphere.groundColor );
		mixed( 'zenith', a, b, t, base.zenith );
		mixed( 'horizon', a, b, t, base.horizon );
		mixed( 'cloud', a, b, t, base.cloud );
		mixed( 'shade', a, b, t, base.shade );
		// How bright the day is, for what the weather's looks say as by day.
		base.dim = MathUtils.lerp( 0.055, 1, MathUtils.smoothstep( height, - 11, 12 ) );
		fog.copy( base.horizon );
		air.copy( base.horizon );
		state.night = darkness( height );
		// How much of the sun's still there (its rays, its warmth in the haze): out before the light's way
		// swings round to the moon, whose own glow comes up after.
		state.sunlit = MathUtils.smoothstep( height, - 2.4, 2 );
		state.warmth = 0.75 * state.sunlit + 0.12 * ( 1 - MathUtils.smoothstep( height, - 7, - 2.6 ) );
		const u = sky.dome.material.uniforms;
		u.sunDir.value.copy( sun );
		u.moonDir.value.copy( moon );
		u.night.value = 1 - MathUtils.smoothstep( height, - 9, - 2 );
		u.glow.value = MathUtils.lerp( a.glow, b.glow, t );
		drawn = hour;

	}

	apply();
	lights.hemisphere.color.copy( over );
	return {
		state,
		// Each frame. `running`: driving (the clock stands still in the menu).
		update( dt, running ) {

			if ( glide ) {

				glide.done = Math.min( 1, glide.done + dt / GLIDE );
				hour = ( glide.from + glide.by * MathUtils.smoothstep( glide.done, 0, 1 ) ) % 24;
				if ( glide.done === 1 ) { hour = glide.to; glide = null; drawn = null; }

			} else if ( id === 'auto' && running ) {

				const h = state.height;
				hour = ( hour + dt * ( h > 10 ? PACE.day : h > - 8 ? PACE.dusk : PACE.night ) ) % 24;

			}

			if ( ( noted += dt ) > NOTED ) keep();

			if ( drawn === null || Math.abs( hour - drawn ) > 0.002 ) apply();
			// (Each frame: a tunnel's lamps tint it, below.js.)
			lights.hemisphere.color.copy( over );
			state.hour = hour;

		},
		set( next ) {

			const time = TIMES.find( t => t.id === next );
			if ( ! time ) return;
			state.id = id = next;
			// (Always forward, as a day goes.)
			glide = time.hour === undefined || time.hour === hour ? null : { from: hour, by: ( time.hour - hour + 24 ) % 24, to: time.hour, done: 0 };
			keep();

		},
		// (For looking: any hour, held.)
		hold( at ) { state.id = id = 'held'; hour = at; drawn = glide = null; },
		next() {

			this.set( TIMES[ ( TIMES.findIndex( t => t.id === id ) + 1 ) % TIMES.length ].id );

		},
		get name() { return TIMES.find( t => t.id === id )?.name ?? `${ hour.toFixed( 1 ) } h`; },
	};

}
