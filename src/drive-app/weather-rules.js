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
export const WIND_SAID = 8;
export const GUSTS_FROM = 10;

// Each look, as the owner picked them in the mock-up (2026-11-30): sky [ top, horizon ]; clouds' colours
// [ light, dark ] and least cover; fog [ colour, near, far ] (m); light, the share of the sun's and the
// sky's light; rain streaks, snowflakes and drops on the screen (counts at full detail); splash rings.
const LOOKS = {
	clear: { sky: [ 0x5b95d6, 0xb9d6ef ], clouds: [ '#ffffff', '#d5dde6' ], cover: 0, fog: [ 0xc7d8e8, 2500, 9000 ], light: 1 },
	clouds: { sky: [ 0x7f8fa0, 0xb3bcc6 ], clouds: [ '#e2e6ea', '#949ca6' ], cover: 0.3, fog: [ 0xb0b8c0, 600, 4000 ], light: 0.75 },
	fog: { sky: [ 0xb2b8bd, 0xc4c8cb ], clouds: [ '#d6d9dc', '#aab0b5' ], cover: 0.9, fog: [ 0xbfc3c6, 30, 260 ], light: 0.6 },
	rain: {
		light: { sky: [ 0x7f8b98, 0xa9b2bb ], clouds: [ '#c6ccd3', '#7d8792' ], cover: 0.85, fog: [ 0x98a2ac, 250, 1600 ], light: 0.55, rain: 700, drops: 0, splash: true },
		moderate: { sky: [ 0x67727e, 0x8e98a2 ], clouds: [ '#a9b1ba', '#5e6874' ], cover: 0.95, fog: [ 0x7f8a95, 150, 1000 ], light: 0.45, rain: 2500, drops: 16, splash: true },
		heavy: { sky: [ 0x4d5661, 0x6f7883 ], clouds: [ '#89919a', '#454e58' ], cover: 1, fog: [ 0x67717b, 70, 600 ], light: 0.35, rain: 6000, drops: 34, splash: true },
	},
	snow: {
		light: { sky: [ 0xa6b0bb, 0xd2d7dc ], clouds: [ '#e7eaee', '#a8b0b9' ], cover: 0.85, fog: [ 0xd0d5da, 300, 1800 ], light: 0.75, snow: 500 },
		moderate: { sky: [ 0xb3bac2, 0xd6dadf ], clouds: [ '#e3e6ea', '#a3abb4' ], cover: 0.95, fog: [ 0xd4d8dc, 120, 800 ], light: 0.7, snow: 1800 },
		heavy: { sky: [ 0xc2c8ce, 0xdde0e4 ], clouds: [ '#eceef0', '#b4bac1' ], cover: 1, fog: [ 0xdadde1, 40, 300 ], light: 0.7, snow: 4500 },
	},
	storm: { sky: [ 0x2c323a, 0x4a525c ], clouds: [ '#6b737d', '#22282f' ], cover: 1, fog: [ 0x434b54, 90, 700 ], light: 0.28, rain: 5000, drops: 28, splash: true, flash: true },
};

// The look for `answer` (null for none): { sky: [ top, horizon ], clouds: { cover, light, dark },
// fog: { colour, near, far }, light, rain, snow, drops, splash, flash }.
export function lookOf( answer ) {

	if ( ! answer ) return null;
	const entry = LOOKS[ answer.kind ] ?? LOOKS.clear;
	const base = entry.sky ? entry : entry[ answer.strength ] ?? entry.moderate;
	const cloud = Number.isFinite( answer.cloud ) ? answer.cloud : 0;
	const visibility = Number.isFinite( answer.visibility ) ? answer.visibility : 10000;
	const far = Math.max( FOG_LEAST, Math.min( base.fog[ 2 ], visibility ) );
	return {
		sky: [ ...base.sky ],
		clouds: { cover: Math.max( base.cover, Math.min( 1, cloud ) ), light: base.clouds[ 0 ], dark: base.clouds[ 1 ] },
		fog: { colour: base.fog[ 0 ], near: Math.min( base.fog[ 1 ], far * 0.5 ), far },
		light: base.light,
		rain: base.rain ?? 0,
		snow: base.snow ?? 0,
		drops: base.drops ?? 0,
		splash: !! base.splash,
		flash: !! base.flash,
	};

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
