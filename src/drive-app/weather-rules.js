import { Color, SRGBColorSpace } from 'three';

// Live weather's rules on the page (docs/world-drive.md, "Live weather"): what the Worker's answer
// (worker/drive/weather.js: { kind, strength, temp, text, wind, windFrom, cloud, visibility }) looks
// like in the game, what its chip says, and which way and how hard the wind blows. Plain functions,
// importing nothing that needs a browser, so they're tested in node (scripts/test-drive-weather.mjs);
// weather.js draws them.

// The cell (lat, lon in degrees) the Worker shares an answer over: the same as weather.js's.
export const CELL = 0.25;
export function cellOf( lat, lon ) {

	return `${ Math.floor( lat / CELL ) },${ Math.floor( lon / CELL ) }`;

}

// Fog never closer than this (m), whatever the visibility: hard to see, never unplayable.
export const FOG_LEAST = 250;
// The wind the chip names (m/s, and over) and the wind that gusts (m/s, over).
// Fog from up high (2026-12-12, the owner: flying in the weather, the fog hid everything below):
// the look's fog is what's seen from the road; from FOG_LIFT.from m over the ground it reaches
// further, near by `near` and far by `far` m for each metre higher, so the ground straight under a
// plane stays clear and only the far horizon goes hazy (moderate rain's 450-3,000 m is 3,150-8,400 m
// at 600 m up and 7,650-17,400 m at 1,500 m).
export const FOG_LIFT = { from: 60, near: 5, far: 10 };
export function fogAtHeight( near, far, altitude ) {

	const h = Math.max( 0, ( Number.isFinite( altitude ) ? altitude : 0 ) - FOG_LIFT.from );
	return { near: near + h * FOG_LIFT.near, far: far + h * FOG_LIFT.far };

}
export const WIND_SAID = 8;
export const GUSTS_FROM = 10;

// Each look: sky [ top, horizon ]; clouds' colours [ light, dark ], least cover and (clouds) the most
// the dome is ever covered, so blue shows through; fog [ colour, near, far ] (m); light, the share of
// the sun's and the sky's light on the cars (Google's map is drawn as photographed, unlit); ground,
// how Google's map itself is shaded (see groundOf); rain streaks, snowflakes and drops on the screen
// (counts at full detail); splash rings. Retuned 2026-12-06 (the owner picked it from renders): the
// old looks hung a grey fog a few hundred metres out over a still-sunny map; now the map itself
// darkens, cools and takes drifting cloud shadows, and the fog stays far and soft blue.
// ground: tint [ r, g, b ], sat (1 as photographed), shadow (how much a cloud's shadow darkens it,
// 0..1), white (how much the brighter surfaces whiten, under snow).
const LOOKS = {
	clear: { sky: [ 0x5b95d6, 0xb9d6ef ], clouds: [ '#ffffff', '#d5dde6' ], cover: 0, fog: [ 0xd2e2f0, 3000, 20000 ], light: 1, ground: { tint: [ 1, 1, 1 ], sat: 1, shadow: 0.6, white: 0 } },
	// Clouds go from scattered (cloud 0.4 and under) to overcast (0.9 and over): see lookOf.
	clouds: {
		sky: [ 0x4f8fd8, 0xb7d5f0 ], clouds: [ '#ffffff', '#b9c4d2' ], cover: 0.3, most: 0.85, fog: [ 0xbcd3ea, 2500, 16000 ], light: 0.95, ground: { tint: [ 1.02, 1, 0.97 ], sat: 1.08, shadow: 0.6, white: 0 },
		overcast: { sky: [ 0x6f93bd, 0xc2d2e2 ], clouds: [ '#f4f6f9', '#9aa6b4' ], fog: [ 0xb4c6d8, 1800, 12000 ], light: 0.85, ground: { tint: [ 0.92, 0.95, 1 ], sat: 1.12, shadow: 0.45, white: 0 } },
	},
	fog: { sky: [ 0xb2bcc6, 0xc8ced4 ], clouds: [ '#dde1e5', '#adb5bd' ], cover: 0.9, fog: [ 0xc4ccd4, 30, 260 ], light: 0.7, ground: { tint: [ 0.95, 0.97, 1 ], sat: 1, shadow: 0, white: 0 } },
	rain: {
		light: { sky: [ 0x5d6f84, 0x99a9ba ], clouds: [ '#c9d1da', '#6c7888' ], cover: 0.92, fog: [ 0x8fa2b6, 700, 4500 ], light: 0.7, ground: { tint: [ 0.8, 0.85, 0.92 ], sat: 1.08, shadow: 0.18, white: 0 }, rain: 700, drops: 0, splash: true },
		moderate: { sky: [ 0x52627a, 0x8d9cad ], clouds: [ '#b9c2cc', '#5c6878' ], cover: 0.95, fog: [ 0x8496aa, 450, 3000 ], light: 0.6, ground: { tint: [ 0.74, 0.79, 0.87 ], sat: 1.05, shadow: 0.12, white: 0 }, rain: 2500, drops: 16, splash: true },
		heavy: { sky: [ 0x45536a, 0x7b8a9c ], clouds: [ '#a2acb8', '#4c5766' ], cover: 1, fog: [ 0x76889b, 250, 1800 ], light: 0.5, ground: { tint: [ 0.66, 0.71, 0.8 ], sat: 1, shadow: 0.1, white: 0 }, rain: 6000, drops: 34, splash: true },
	},
	snow: {
		light: { sky: [ 0x9fb4cc, 0xdde6ef ], clouds: [ '#f7f9fb', '#b3bfcc' ], cover: 0.92, fog: [ 0xdbe4ee, 500, 3500 ], light: 0.9, ground: { tint: [ 0.97, 0.99, 1.04 ], sat: 0.95, shadow: 0.15, white: 0.14 }, snow: 500 },
		moderate: { sky: [ 0xaabcd0, 0xe0e7ee ], clouds: [ '#f5f7fa', '#b0bbc7' ], cover: 0.95, fog: [ 0xdde5ee, 250, 1800 ], light: 0.85, ground: { tint: [ 0.98, 1, 1.04 ], sat: 0.9, shadow: 0.1, white: 0.25 }, snow: 1800 },
		heavy: { sky: [ 0xb8c5d3, 0xe4e9ef ], clouds: [ '#f2f4f7', '#b6bec8' ], cover: 1, fog: [ 0xe2e8ef, 90, 700 ], light: 0.8, ground: { tint: [ 0.98, 1, 1.03 ], sat: 0.85, shadow: 0.05, white: 0.35 }, snow: 4500 },
	},
	storm: { sky: [ 0x2f3846, 0x56626f ], clouds: [ '#77818c', '#262d36' ], cover: 1, fog: [ 0x4c5866, 250, 1500 ], light: 0.38, ground: { tint: [ 0.55, 0.6, 0.68 ], sat: 0.95, shadow: 0.08, white: 0 }, rain: 5000, drops: 28, splash: true, flash: true },
};

const lerp = ( a, b, t ) => a + ( b - a ) * t;
const _x = new Color();
const _y = new Color();
const hexLerp = ( a, b, t ) => _x.set( a ).lerp( _y.set( b ), t ).getHex();
const smooth = ( a, b, v ) => {

	const t = Math.min( 1, Math.max( 0, ( v - a ) / ( b - a ) ) );
	return t * t * ( 3 - 2 * t );

};

// The look for `answer` (null for none): { sky: [ top, horizon ], clouds: { cover, light, dark },
// fog: { colour, near, far }, light, ground: { tint, sat, shadow, cover, white }, rain, snow, drops,
// splash, flash }. ground.cover is how much of the map lies under a cloud's shadow (the cloud %, and
// at least 0.85 in rain, snow and storms).
export function lookOf( answer ) {

	if ( ! answer ) return null;
	const entry = LOOKS[ answer.kind ] ?? LOOKS.clear;
	const cloud = Number.isFinite( answer.cloud ) ? Math.min( 1, Math.max( 0, answer.cloud ) ) : 0;
	let base = entry.sky ? entry : entry[ answer.strength ] ?? entry.moderate;
	if ( entry.overcast ) {

		// Scattered to overcast by the cloud %.
		const t = smooth( 0.4, 0.9, cloud );
		const o = entry.overcast;
		base = {
			...entry,
			sky: [ hexLerp( entry.sky[ 0 ], o.sky[ 0 ], t ), hexLerp( entry.sky[ 1 ], o.sky[ 1 ], t ) ],
			clouds: [ '#' + hexLerp( entry.clouds[ 0 ], o.clouds[ 0 ], t ).toString( 16 ).padStart( 6, '0' ), '#' + hexLerp( entry.clouds[ 1 ], o.clouds[ 1 ], t ).toString( 16 ).padStart( 6, '0' ) ],
			fog: [ hexLerp( entry.fog[ 0 ], o.fog[ 0 ], t ), lerp( entry.fog[ 1 ], o.fog[ 1 ], t ), lerp( entry.fog[ 2 ], o.fog[ 2 ], t ) ],
			light: lerp( entry.light, o.light, t ),
			ground: {
				tint: entry.ground.tint.map( ( v, i ) => lerp( v, o.ground.tint[ i ], t ) ),
				sat: lerp( entry.ground.sat, o.ground.sat, t ),
				shadow: lerp( entry.ground.shadow, o.ground.shadow, t ),
				white: 0,
			},
		};

	}

	const visibility = Number.isFinite( answer.visibility ) ? answer.visibility : 10000;
	const far = Math.max( FOG_LEAST, Math.min( base.fog[ 2 ], visibility ) );
	const wet = !! ( base.rain || base.snow || base.flash );
	return {
		sky: [ ...base.sky ],
		clouds: { cover: Math.max( base.cover, Math.min( base.most ?? 1, cloud ) ), light: base.clouds[ 0 ], dark: base.clouds[ 1 ] },
		fog: { colour: base.fog[ 0 ], near: Math.min( base.fog[ 1 ], far * 0.5 ), far },
		light: base.light,
		ground: { ...base.ground, tint: [ ...base.ground.tint ], cover: wet ? Math.max( 0.85, cloud ) : cloud },
		rain: base.rain ?? 0,
		snow: base.snow ?? 0,
		drops: base.drops ?? 0,
		splash: !! base.splash,
		flash: !! base.flash,
	};

}

// The cloud shadows' pattern: a tiling square of SHADE_SIZE x SHADE_SIZE values (0..255), value noise
// over five octaves, made once and shared by the map's shader (weather.js) and the car's light here.
export const SHADE_SIZE = 128;
// The pattern laid twice over the ground (m across): once big, once smaller and turned, so it doesn't
// visibly repeat.
export const SHADE_SPANS = [ 4000, 1700 ];
let shadeData = null;
export function shadeField() {

	if ( shadeData ) return shadeData;
	const N = SHADE_SIZE;
	const hash = ( x, y, p ) => {

		x = ( ( x % p ) + p ) % p;
		y = ( ( y % p ) + p ) % p;
		let h = Math.imul( x, 374761393 ) + Math.imul( y, 668265263 ) + p * 977;
		h = Math.imul( h ^ ( h >>> 13 ), 1274126177 );
		return ( ( h ^ ( h >>> 16 ) ) >>> 0 ) / 4294967295;

	};
	const noise = ( x, y, p ) => {

		const ix = Math.floor( x ), iy = Math.floor( y );
		const fx = x - ix, fy = y - iy;
		const ux = fx * fx * ( 3 - 2 * fx ), uy = fy * fy * ( 3 - 2 * fy );
		const a = hash( ix, iy, p ), b = hash( ix + 1, iy, p ), c = hash( ix, iy + 1, p ), d = hash( ix + 1, iy + 1, p );
		return lerp( lerp( a, b, ux ), lerp( c, d, ux ), uy );

	};
	const values = new Float32Array( N * N );
	let lo = Infinity, hi = - Infinity;
	for ( let y = 0; y < N; y ++ ) for ( let x = 0; x < N; x ++ ) {

		let v = 0, amp = 0.5, period = 4;
		for ( let o = 0; o < 5; o ++ ) {

			v += amp * noise( x / N * period, y / N * period, period );
			amp *= 0.5;
			period *= 2;

		}

		values[ y * N + x ] = v;
		lo = Math.min( lo, v );
		hi = Math.max( hi, v );

	}

	shadeData = new Uint8Array( N * N );
	for ( let i = 0; i < N * N; i ++ ) shadeData[ i ] = Math.round( ( values[ i ] - lo ) / ( hi - lo ) * 255 );
	return shadeData;

}

// The pattern at ( u, v ) in tiles (wrapping), 0..1, smoothly between its values as the GPU reads it.
function sample( u, v ) {

	const N = SHADE_SIZE, data = shadeField();
	const x = u * N - 0.5, y = v * N - 0.5;
	const ix = Math.floor( x ), iy = Math.floor( y );
	const fx = x - ix, fy = y - iy;
	const at = ( i, j ) => data[ ( ( ( j % N ) + N ) % N ) * N + ( ( ( i % N ) + N ) % N ) ] / 255;
	return lerp( lerp( at( ix, iy ), at( ix + 1, iy ), fx ), lerp( at( ix, iy + 1 ), at( ix + 1, iy + 1 ), fx ), fy );

}

// How much the point ( x, z ) of the scene (m, plus the clouds' drift `offset` [ x, z ]) lies in a
// cloud's shadow, 0..1, for `cover` (0..1, the share of the ground shaded): as the map's shader says.
export function shadowAt( x, z, cover, offset = [ 0, 0 ] ) {

	const px = x + offset[ 0 ], pz = z + offset[ 1 ];
	const a = sample( px / SHADE_SPANS[ 0 ], pz / SHADE_SPANS[ 0 ] );
	const b = sample( ( 0.8 * px + 0.6 * pz ) / SHADE_SPANS[ 1 ], ( - 0.6 * px + 0.8 * pz ) / SHADE_SPANS[ 1 ] );
	const n = Math.min( 1, Math.max( 0, ( 0.65 * a + 0.35 * b - 0.5 ) * 2.2 + 0.5 ) );
	// (The edge moves from past the brightest, none shaded, to under the darkest, all of it.)
	const edge = lerp( 1.12, - 0.12, cover );
	return smooth( edge - 0.12, edge + 0.12, n );

}

// How bright the sunlight is where `shade` (shadowAt) is, for a look's ground.shadow `strength`:
// a touch brighter in the sun, darker in the shade, as the map's shader has it.
export function sunAt( shade, strength ) {

	return lerp( 1 + strength * 0.25, 1 - strength, shade );

}

// The chip's words for `answer` ('' for none): "11°C · Moderate rain", and the wind when it's strong:
// "· 45 km/h wind".
export function chipOf( answer ) {

	if ( ! answer ) return '';
	const temp = Math.round( answer.temp );
	const text = String( answer.text || answer.kind );
	const parts = [ `${ temp < 0 ? '−' : '' }${ Math.abs( temp ) }°C`, text.charAt( 0 ).toUpperCase() + text.slice( 1 ) ];
	if ( answer.wind >= WIND_SAID ) parts.push( `${ Math.round( answer.wind * 3.6 ) } km/h wind` );
	return parts.join( ' · ' );

}

// The wind at `t` (s): the way the air moves, east and north (m/s), from `answer`'s speed and the
// direction it blows from; over GUSTS_FROM m/s, gusting between 0.6 and 1.4 of it over a few seconds.
// null for none.
export function windOf( answer, t ) {

	if ( ! answer ) return null;
	let speed = Math.max( 0, answer.wind || 0 );
	if ( speed > GUSTS_FROM ) speed *= 1 + 0.4 * ( 0.6 * Math.sin( 1.3 * t ) + 0.4 * Math.sin( 3.1 * t + 1 ) );
	const toward = ( ( answer.windFrom || 0 ) + 180 ) * Math.PI / 180;
	const east = Math.sin( toward ) * speed;
	const north = Math.cos( toward ) * speed;
	return { east: Math.abs( east ) < 1e-12 ? 0 : east, north: Math.abs( north ) < 1e-12 ? 0 : north };

}

// Weather isn't asked for over this (m over the ground: above the clouds, where none is drawn), nor
// more often than ASK_GAP (ms) however fast cells go by under a plane.
export const ASK_ABOVE = 6000;
export const ASK_GAP = 60e3;

// Whether to ask the Worker now: weather `on` (driving on the Earth, switched on, signed in), not
// asking already, under the clouds, and either in another cell than the last answer's (`at` now,
// `cell` the answer's) or past `askAgain` (ms), and not within ASK_GAP of the last ask (`lastAsk`).
export function shouldAsk( { on, asking, cell, at, now, askAgain, lastAsk, altitude } ) {

	if ( ! on || asking || altitude > ASK_ABOVE ) return false;
	if ( at === cell && now <= askAgain ) return false;
	return lastAsk <= 0 || now - lastAsk >= ASK_GAP;

}

const _top = new Color();
const _low = new Color();
const _light = new Color();
const _dark = new Color();
const _c = new Color();
const _d = new Color();
const _out = { r: 0, g: 0, b: 0 };

// The sky dome's picture at `t` (0 overhead to 1 at the horizon) where the clouds' pattern is `v`
// (0..1): [ r, g, b ] (0..255, sRGB, as a canvas takes them) for `look`.
export function skyRGB( look, t, v ) {

	_c.lerpColors( _top.set( look.sky[ 0 ] ), _low.set( look.sky[ 1 ] ), t ** 1.5 );
	const edge = 1 - look.clouds.cover;
	const amount = Math.min( 1, Math.max( 0, ( v - edge * 0.75 - 0.15 ) / 0.22 ) );
	_d.lerpColors( _light.set( look.clouds.light ), _dark.set( look.clouds.dark ), Math.min( 1, Math.max( 0, ( v - 0.35 ) * 2.2 ) ) );
	_c.lerp( _d, amount * ( 1 - t * 0.35 ) );
	_c.getRGB( _out, SRGBColorSpace );
	return [ _out.r * 255, _out.g * 255, _out.b * 255 ];

}
