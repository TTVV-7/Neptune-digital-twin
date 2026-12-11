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

// A storm's kind in words, by the NHC's classification and its wind (knots): "Hurricane (Cat 3)",
// "Tropical Storm", ...
export function stormKind( kind, wind ) {

	if ( kind === 'HU' ) {

		const cat = wind >= 137 ? 5 : wind >= 113 ? 4 : wind >= 96 ? 3 : wind >= 83 ? 2 : 1;
		return { word: 'Hurricane', cat };

	}

	const words = { TS: 'Tropical Storm', TD: 'Tropical Depression', STS: 'Subtropical Storm', SS: 'Subtropical Storm', SD: 'Subtropical Depression', PTC: 'Potential Tropical Cyclone', PC: 'Post-Tropical Cyclone' };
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

// Which quakes the globe marks: magnitude 4 and up, within a day.
export function markedQuakes( quakes, now ) {

	return ( quakes ?? [] ).filter( q => q[ 4 ] >= 4 && now - q[ 5 ] <= 24 * 3600e3 );

}

// A quake's mark on the globe (px across), by its magnitude.
export function quakeSize( mag ) {

	return Math.round( Math.min( 46, 12 + ( mag - 4 ) * 9 ) );

}

// The place a mark flies to, named: { lat, lon, name }.
export function quakePlace( quake ) {

	const [ , lat, lon, , mag, , place ] = quake;
	return { lat, lon, name: `M${ mag.toFixed( 1 ) } earthquake${ place ? `, ${ place }` : '' }` };

}

export function stormPlace( storm ) {

	return { lat: storm[ 3 ], lon: storm[ 4 ], name: stormName( storm ) };

}
