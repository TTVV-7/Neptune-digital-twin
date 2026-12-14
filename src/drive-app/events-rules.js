// The rules of what's happening on the Earth now (docs/world-drive.md, "Earthquakes, storms and
// wildfires"), apart from showing it (events.js, fires.js), so node can test them
// (scripts/test-drive-events.mjs): plain numbers and words. The Worker's answers are
// worker/drive/earth-events.js's: a quake [ id, lat, lon, depth, mag, time, place, tsunami ], a
// storm [ id, name, class, lat, lon, wind (kt), heading, speed (kt), pressure ], a fire [ lat, lon,
// frp, hours ].

import { along, compass8 } from './sky-rules.js';

const KNOT_KMH = 1.852;

// How far (km) from a quake of magnitude `mag` it's felt (a rough rule: about 25 km for a 4, 80 km
// for a 5, 250 km for a 6, 800 km for a 7).
export function feltReach( mag ) {

	return 10 ** ( 0.5 * mag - 0.6 );

}

// How long ago `ms` was at `now`, in words: "just now", "12 min ago", "3 h ago".
export function ago( ms, now ) {

	const minutes = Math.max( 0, Math.round( ( now - ms ) / 60e3 ) );
	if ( minutes < 2 ) return 'just now';
	if ( minutes < 60 ) return `${ minutes } min ago`;
	return `${ Math.round( minutes / 60 ) } h ago`;

}

// The quake worth telling about from ( lat, lon ) at `now`: within a day, and near enough to matter
// (three times as far as it's felt, at least 100 km), the biggest for how near; with { km, way }.
// Null if none.
export function quakeNear( quakes, lat, lon, now ) {

	let best = null;
	for ( const quake of quakes ?? [] ) {

		const [ , qLat, qLon, , mag, time ] = quake;
		if ( now - time > 24 * 3600e3 || time > now + 60e3 ) continue;
		const { km, way } = along( lat, lon, qLat, qLon );
		const reach = Math.max( 100, 3 * feltReach( mag ) );
		if ( km > reach ) continue;
		const score = mag - 2 * km / reach;
		if ( ! best || score > best.score ) best = { quake, km, way, score };

	}

	return best && { quake: best.quake, km: best.km, way: best.way };

}

// The chip's words for a quake near ( quakeNear's ): "〰️ M4.2 earthquake 30 km to the SW · 12 min
// ago" ("here" within 5 km).
export function quakeWords( near, now ) {

	if ( ! near ) return '';
	const [ , , , , mag, time ] = near.quake;
	const where = near.km < 5 ? 'right here' : `${ Math.round( near.km ) } km to the ${ compass8( near.way ) }`;
	return `〰️ M${ mag.toFixed( 1 ) } earthquake ${ where } · ${ ago( time, now ) }`;

}

// How hard the ground shakes (0..1) from a quake `km` off that struck `seconds` ago: only for the
// first SHAKE_FRESH seconds after it struck, within where it's felt, more the bigger and nearer.
export const SHAKE_FRESH = 600;
export function shakeOf( mag, km, seconds ) {

	const reach = feltReach( mag );
	if ( seconds < 0 || seconds > SHAKE_FRESH || km > reach ) return 0;
	return Math.min( 1, ( 1 - km / reach ) * Math.max( 0.15, ( mag - 2.5 ) / 4 ) );

}

// A storm's kind in words, by the NHC's classification (or JMA's: TY, SVS) and its wind (knots):
// "Hurricane (Cat 3)", "Typhoon (Cat 4)", "Tropical Storm", ... (A typhoon's category is the
// Saffir-Simpson scale's, by its wind, as for a hurricane; JMA's winds are 10-minute ones, a little
// under the NHC's 1-minute, so it's if anything a step low.)
export function stormKind( kind, wind ) {

	if ( kind === 'HU' || kind === 'TY' ) {

		const cat = wind >= 137 ? 5 : wind >= 113 ? 4 : wind >= 96 ? 3 : wind >= 83 ? 2 : 1;
		return { word: kind === 'TY' ? 'Typhoon' : 'Hurricane', cat };

	}

	// (SVS: JMA's severe tropical storm, worker/drive/earth-events.js's jmaStormsOf.)
	const words = { SVS: 'Severe Tropical Storm', TS: 'Tropical Storm', TD: 'Tropical Depression', STS: 'Subtropical Storm', SS: 'Subtropical Storm', SD: 'Subtropical Depression', PTC: 'Potential Tropical Cyclone', PC: 'Post-Tropical Cyclone' };
	return { word: words[ kind ] ?? 'Storm', cat: null };

}

// A storm's name: "Hurricane Erin (Cat 3)", "Tropical Storm Gert".
export function stormName( storm ) {

	const [ , name, kind, , , wind ] = storm;
	const { word, cat } = stormKind( kind, wind );
	return `${ word } ${ name }${ cat ? ` (Cat ${ cat })` : '' }`.trim();

}

// How far (km) away a storm's told about.
export const STORM_REACH = 1000;

// The nearest storm to ( lat, lon ) within STORM_REACH, with { km, way }, or null.
export function stormNear( storms, lat, lon ) {

	let best = null;
	for ( const storm of storms ?? [] ) {

		const { km, way } = along( lat, lon, storm[ 3 ], storm[ 4 ] );
		if ( km <= STORM_REACH && ( ! best || km < best.km ) ) best = { storm, km, way };

	}

	return best;

}

// The chip's words: "🌀 Hurricane Erin (Cat 3) 240 km to the SE · 185 km/h winds" ("over you" within
// 60 km, its eye's reach).
export function stormWords( near ) {

	if ( ! near ) return '';
	const wind = Math.round( near.storm[ 5 ] * KNOT_KMH / 5 ) * 5;
	const where = near.km < 60 ? 'over you' : `${ Math.round( near.km ) } km to the ${ compass8( near.way ) }`;
	return `🌀 ${ stormName( near.storm ) } ${ where } · ${ wind } km/h winds`;

}

// How far (km) round the car wildfires are drawn and counted.
export const FIRES_REACH = 60;

// The fires within FIRES_REACH of ( lat, lon ), nearest first: [ { fire, km, way } ].
export function firesNear( fires, lat, lon ) {

	const near = [];
	for ( const fire of fires ?? [] ) {

		const { km, way } = along( lat, lon, fire[ 0 ], fire[ 1 ] );
		if ( km <= FIRES_REACH ) near.push( { fire, km, way } );

	}

	return near.sort( ( a, b ) => a.km - b.km );

}

// The chip's words: "🔥 Wildfire 12 km to the NE" (one), "🔥 8 wildfire hotspots within 60 km"; ''.
export function fireWords( near ) {

	if ( ! near?.length ) return '';
	if ( near.length === 1 ) return `🔥 Wildfire ${ Math.max( 1, Math.round( near[ 0 ].km ) ) } km to the ${ compass8( near[ 0 ].way ) }`;
	return `🔥 ${ near.length } wildfire hotspots within ${ FIRES_REACH } km`;

}

// How big (m across, and how tall) a fire's smoke is, by its fire radiative power (MW): a small fire
// (5 MW) a thin wisp, a big one (500 MW and more) a tall column.
export function smokeOf( frp ) {

	const t = Math.min( 1, Math.max( 0, Math.log10( Math.max( 1, frp ) ) / Math.log10( 500 ) ) );
	return { wide: 250 + 650 * t, tall: 700 + 2800 * t };

}

// Which quakes the globe marks: magnitude 4.5 and up (5 on a phone, `least`), within a day, the
// biggest first (so where they crowd, it's the bigger that's kept).
export function markedQuakes( quakes, now, least = 4.5 ) {

	return ( quakes ?? [] ).filter( q => q[ 4 ] >= least && now - q[ 5 ] <= 24 * 3600e3 ).sort( ( a, b ) => b[ 4 ] - a[ 4 ] || b[ 5 ] - a[ 5 ] );

}

// A quake's mark on the globe (px across), by its magnitude.
export function quakeSize( mag ) {

	return Math.round( Math.max( 8, Math.min( 34, 8 + ( mag - 4.5 ) * 7 ) ) );

}

// How many of the globe's quakes are named beside their mark (the biggest; the rest on a hover or a
// focus), and how close (px) two marks may be before the smaller is left out.
export const QUAKES_NAMED = { wide: 3, narrow: 1 };
export const QUAKE_GAP = 26;
// A quake pulses only this long (ms) after it struck.
export const QUAKE_PULSE = 6 * 3600e3;

// The place a mark flies to, named: { lat, lon, name }.
export function quakePlace( quake ) {

	const [ , lat, lon, , mag, , place ] = quake;
	return { lat, lon, name: `M${ mag.toFixed( 1 ) } earthquake${ place ? `, ${ place }` : '' }` };

}

export function stormPlace( storm ) {

	return { lat: storm[ 3 ], lon: storm[ 4 ], name: stormName( storm ) };

}

// ---- Felt while driving (events.js, weather.js, waves.js; docs/world-drive.md, "Quakes and storms
// you can feel") ----

// The ground rumbling near a fresh quake: for RUMBLE_FRESH s after it struck (its aftershocks), within
// RUMBLE_REACH times where it's felt, more the bigger, nearer and fresher. Felt only (the camera
// trembles, the car rocks on its wheels): the handling is never touched, so a road can still be driven.
export const RUMBLE_FRESH = 3 * 3600;
export const RUMBLE_REACH = 1.5;

// The rumble from ( lat, lon ) at `now`: { quake, strength (0..1), km } of the quake rumbling most, or
// null for none.
export function rumbleOf( quakes, lat, lon, now ) {

	let best = null;
	for ( const quake of quakes ?? [] ) {

		const [ , qLat, qLon, , mag, time ] = quake;
		const seconds = ( now - time ) / 1000;
		if ( seconds < 0 || seconds > RUMBLE_FRESH || mag < 3 ) continue;
		const reach = RUMBLE_REACH * feltReach( mag );
		const { km } = along( lat, lon, qLat, qLon );
		if ( km > reach ) continue;
		const strength = ( 1 - km / reach ) * Math.min( 1, Math.max( 0.15, ( mag - 3 ) / 4 ) ) * ( 1 - seconds / RUMBLE_FRESH ) ** 2;
		if ( strength > 0.01 && ( ! best || strength > best.strength ) ) best = { quake, strength, km };

	}

	return best;

}

// The rumble's swell over time `t` (s): a low trembling all the while, and an aftershock rolling
// through every TREMOR.every s for TREMOR.lasts s. 0..1.
export const TREMOR = { every: 17, lasts: 5, floor: 0.25 };
export function tremorAt( t ) {

	const into = ( ( t % TREMOR.every ) + TREMOR.every ) % TREMOR.every;
	const pulse = into < TREMOR.lasts ? Math.sin( Math.PI * into / TREMOR.lasts ) : 0;
	return TREMOR.floor + ( 1 - TREMOR.floor ) * pulse;

}

// How much the car rocks (rad, at most) and the camera trembles (its shake, at most) at a rumble of 1.
export const WOBBLE_MOST = 0.06;
export const RUMBLE_SHAKE = 0.14;

// The car's rock at time `t` for a rumble `level` (strength × tremorAt): { pitch, roll } (rad), a mix of
// quick, uneven sways, as a car on shaking ground does.
export function wobbleAt( level, t ) {

	const a = WOBBLE_MOST * Math.min( 1, Math.max( 0, level ) );
	if ( a === 0 ) return { pitch: 0, roll: 0 };
	return {
		pitch: a * 0.6 * ( 0.6 * Math.sin( t * 13.1 ) + 0.4 * Math.sin( t * 21.7 + 1.3 ) ),
		roll: a * ( 0.55 * Math.sin( t * 11.3 + 0.4 ) + 0.45 * Math.sin( t * 17.9 + 2.1 ) ),
	};

}

// Inside a real tropical storm: its wind round the car and how stormy it is there. A storm's winds
// (the NHC's wind, its strongest) are at their strongest at STORM_CORE km from its centre, calm in
// its eye within STORM_EYE_CALM km, and die away out to its reach (stormReach: about 170 km for a
// tropical storm, 250 km for a big hurricane). They turn round it anticlockwise north of the equator
// (clockwise south of it), turned in toward the centre by STORM_INFLOW degrees.
export const STORM_CORE = 40;
export const STORM_EYE_CALM = 12;
export const STORM_INFLOW = 20;
const KNOT_MS = 0.5144;

export function stormReach( wind ) {

	return 100 + 1.5 * Math.max( 0, wind );

}

// The storm's field at ( lat, lon ): { km (from its centre), speed (m/s, the real wind there), east,
// north (m/s: the way the air moves), from (degrees, the way it blows from), strength (0..1: how
// stormy, the rain and the dark: a Cat 4's eyewall 1) }, or null outside it.
export function stormField( storm, lat, lon ) {

	const [ , , , sLat, sLon, wind ] = storm;
	const reach = stormReach( wind );
	const { km, way } = along( sLat, sLon, lat, lon );
	if ( km >= reach ) return null;
	const most = Math.max( 0, wind ) * KNOT_MS;
	// (Rising across the eye to the eyewall, then falling off outward, to none at its reach.)
	const shape = km < STORM_CORE
		? Math.max( 0, ( km - STORM_EYE_CALM ) / ( STORM_CORE - STORM_EYE_CALM ) ) * 0.9 + 0.1 * ( km / STORM_CORE )
		: ( STORM_CORE / km ) ** 0.6 * ( 1 - ( ( km - STORM_CORE ) / ( reach - STORM_CORE ) ) ** 2 );
	const speed = most * Math.max( 0, shape );
	const toward = ( lat >= 0 ? way - 90 - STORM_INFLOW : way + 90 + STORM_INFLOW ) * Math.PI / 180;
	const east = Math.sin( toward ) * speed;
	const north = Math.cos( toward ) * speed;
	// How stormy: by the storm's strength (a 115 kt Cat 4 at the most), at least its rain bands' out to
	// its reach, the eye itself a little lighter.
	const power = Math.min( 1, Math.max( 0.35, wind / 115 ) );
	const bands = 1 - ( km / reach ) ** 1.5;
	const strength = Math.min( 1, power * Math.max( 0.25 * bands, shape ) * ( km < STORM_EYE_CALM ? 0.6 : 1 ) + 0.15 * bands );
	return { km, speed, east, north, from: ( toward * 180 / Math.PI + 180 + 360 ) % 360, strength };

}

// The storm the car is in at ( lat, lon ): the stormiest one's field, with { storm }; or null.
export function stormHere( storms, lat, lon ) {

	let best = null;
	for ( const storm of storms ?? [] ) {

		const field = stormField( storm, lat, lon );
		if ( field && ( ! best || field.strength > best.strength ) ) best = { storm, ...field };

	}

	return best;

}

// What the car feels of the storm's wind (m/s) at most: a jump or a plane is carried by a share of it
// (drive.js's AIR_DRIFT, PLANE_DRIFT), and on the road it's pushed sideways by a little of it, at
// speed only (drive.js's GALE_PUSH, GALE_PUSH_MOST).
export const GALE_MOST = 30;

// The weather a storm makes where the car is, as worker/drive/weather.js answers (weather-rules.js's
// lookOf draws it): an eyewall's a thunderstorm, the bands round it heavy then steady rain; the wind
// the storm's, held to GALE_MOST. Null for none.
export function stormWeather( here ) {

	if ( ! here || here.strength < 0.05 ) return null;
	const s = here.strength;
	const kind = s >= 0.55 ? 'storm' : 'rain';
	return {
		kind, strength: s >= 0.35 ? 'heavy' : 'moderate', text: stormName( here.storm ), temp: 26,
		wind: Math.min( GALE_MOST, here.speed ), windFrom: here.from, cloud: 1,
		visibility: Math.round( 10000 - 8800 * s ),
	};

}

// The sea a storm raises where the car is: `sea` (the wave model's, or null) with its waves made at
// least STORM_SEA's for the storm's strength there, from where the wind blows, never past STORM_SEA.most.
export const STORM_SEA = { least: 2, most: 11, period: [ 8, 13 ] };
export function stormSeaOf( sea, here ) {

	if ( ! here || here.strength < 0.05 ) return sea;
	const s = here.strength;
	const height = Math.min( STORM_SEA.most, Math.max( sea?.height ?? 0, STORM_SEA.least + ( STORM_SEA.most - STORM_SEA.least ) * s ) );
	const period = STORM_SEA.period[ 0 ] + ( STORM_SEA.period[ 1 ] - STORM_SEA.period[ 0 ] ) * s;
	const from = Math.round( here.from );
	return { ...( sea ?? {} ), height, period, from, swell: { height: height * 0.7, period: period * 1.15, from: ( from + 25 ) % 360 }, wind: { height: height * 0.75, period: period * 0.7, from } };

}

// Storm chaser (a Discovery for driving into a real storm): the car within STORM_CHASE km of a storm's
// centre (its eyewall) for STORM_CHASE_SECONDS s of driving pays STORM_CHASE_COINS coins, once a storm
// for an account (the Worker's to say: worker/drive/storm-chase.js).
export const STORM_CHASE = 60;
export const STORM_CHASE_SECONDS = 10;
export const STORM_CHASE_COINS = 50;

// The chip's words for a chase paid: "🌀 Storm chaser! You drove into Hurricane Erin (Cat 3) · 🪙 +50".
export function chaseWords( storm, coins ) {

	return `🌀 Storm chaser! You drove into ${ stormName( storm ) }${ coins > 0 ? ` · 🪙 +${ coins }` : '' }`;

}
