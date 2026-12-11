// The rules of real rocket launches on the Earth (docs/world-drive.md, "Real rocket launches"), apart
// from showing them (events.js marks and tells of them, launches.js flies them), so node can test them
// (scripts/test-drive-launches.mjs). A launch is the Worker's (worker/drive/launches.js): [ id, name,
// net (ms), status, precision, pad, lat, lon, place, rocket, provider, orbit ].

import { along, compass8, EARTH_KM } from './sky-rules.js';

const DEG = Math.PI / 180;

// How long (s) a launch is flown in the sky after liftoff: past second-stage cut-off it's too far
// and faint to see.
export const FLIGHT = 540;
// Launches on the globe: from this long (ms) before liftoff to FLIGHT after.
export const MARK_AHEAD = 48 * 3600e3;
// Told of on a chip within this far (km) of the pad; flown in the sky within this far.
export const TELL_REACH = 150;
export const SEE_REACH = 1500;

// "Falcon 9 Block 5 | Starlink Group 10-3" as { rocket, mission }.
export function launchParts( launch ) {

	const [ rocket, ...rest ] = String( launch[ 1 ] ).split( '|' ).map( part => part.trim() );
	return { rocket: launch[ 9 ] || rocket, mission: rest.join( ' | ' ) };

}

// The time to (or since) liftoff in words: "T-2 h 14 min", "T-12 min", "T-45 s", "T+3 min"; a time
// only known to the day or hour reads "T-2 days" / "T-5 h".
export function countdown( net, now, precision = 'MIN' ) {

	const s = Math.round( ( net - now ) / 1000 );
	const sign = s >= 0 ? 'T-' : 'T+';
	const a = Math.abs( s );
	if ( a >= 48 * 3600 || [ 'DAY', 'MON', 'QUA', 'HYR', 'YR' ].includes( precision ) ) return `${ sign }${ Math.round( a / 86400 ) } day${ Math.round( a / 86400 ) === 1 ? '' : 's' }`;
	if ( precision === 'HR' ) return `${ sign }${ Math.max( 1, Math.round( a / 3600 ) ) } h`;
	if ( a >= 3600 ) return `${ sign }${ Math.floor( a / 3600 ) } h ${ Math.floor( ( a % 3600 ) / 60 ) } min`;
	if ( a >= 60 ) return `${ sign }${ Math.floor( a / 60 ) } min`;
	return `${ sign }${ a } s`;

}

// Whether a launch is flying at `now`: it's gone (Go, In Flight or done well) and it's within FLIGHT
// of its time, which must be known to the minute; a scrub, a hold or a failure isn't flown.
export function flying( launch, now ) {

	const [ , , net, status, precision ] = launch;
	const t = ( now - net ) / 1000;
	return t >= 0 && t <= FLIGHT && [ 'Go', 'In Flight', 'Success', 'TBC' ].includes( status ) && [ 'SEC', 'MIN' ].includes( precision || 'MIN' );

}

// Which launches the globe marks at `now`.
export function markedLaunches( launches, now ) {

	return ( launches ?? [] ).filter( launch => launch[ 2 ] - now <= MARK_AHEAD && now - launch[ 2 ] <= FLIGHT * 1000 && ! [ 'Failure', 'Partial Failure' ].includes( launch[ 3 ] ) );

}

// The launch worth telling about from ( lat, lon ): from a pad within TELL_REACH, the soonest that's
// still to come or flying, with { km, way }; or a flying one within SEE_REACH. Null if none.
export function launchNear( launches, lat, lon, now ) {

	let best = null;
	for ( const launch of markedLaunches( launches, now ) ) {

		const { km, way } = along( lat, lon, launch[ 6 ], launch[ 7 ] );
		const up = flying( launch, now );
		if ( km > ( up ? SEE_REACH : TELL_REACH ) ) continue;
		const rank = ( up ? 0 : 1e13 ) + Math.abs( launch[ 2 ] - now );
		if ( ! best || rank < best.rank ) best = { launch, km, way, rank, up };

	}

	return best && { launch: best.launch, km: best.km, way: best.way, up: best.up };

}

// The chip's words: "🚀 Falcon 9 · Starlink Group 10-3 · T-2 h 14 min · pad 12 km to the E", or
// flying, "🚀 Liftoff! Falcon 9 climbing to the E".
export function launchWords( near, now ) {

	if ( ! near ) return '';
	const { rocket, mission } = launchParts( near.launch );
	const where = near.km < 3 ? 'pad right here' : `pad ${ Math.round( near.km ) } km to the ${ compass8( near.way ) }`;
	if ( near.up ) return `🚀 Liftoff! ${ rocket }${ mission ? ` · ${ mission }` : '' } · ${ countdown( near.launch[ 2 ], now ) }`;
	return `🚀 ${ rocket }${ mission ? ` · ${ mission }` : '' } · ${ countdown( near.launch[ 2 ], now, near.launch[ 4 ] ) } · ${ where }`;

}

// The way (degrees clockwise from north) a launch flies off its pad, by the orbit it's for: polar
// and sun-synchronous ones south (north from the southern hemisphere), the space station's up its
// 51.6° orbit (north-east), the rest east.
export function headingOf( launch ) {

	const [ , , , , , , lat, , , , , orbit ] = launch;
	if ( [ 'SSO', 'PO' ].includes( orbit ) ) return lat >= 0 ? 190 : 350;
	if ( orbit === 'ISS' || orbit === 'LEO' && Math.abs( lat ) > 45 ) return lat >= 0 ? 45 : 135;
	return 90;

}

// Where a launch is `t` s after liftoff: { height (m over its pad), down (m along the ground) }: a
// typical climb to orbit, about 10 km up a minute in, 50 km at stage separation (2.5 min), 200 km and
// 1,700 km downrange by second-stage cut-off (9 min).
export function ascentAt( t ) {

	const x = Math.min( 1, Math.max( 0, t / FLIGHT ) );
	const rise = x * x * ( 3 - 2 * x );
	return { height: 210e3 * rise ** 0.9, down: 1700e3 * x ** 2.6 };

}

// The point `km` along the ground from ( lat, lon ) heading `way` degrees: { lat, lon }.
export function ahead( lat, lon, way, km ) {

	const d = km / EARTH_KM;
	const [ a, b, h ] = [ lat * DEG, lon * DEG, way * DEG ];
	const lat2 = Math.asin( Math.sin( a ) * Math.cos( d ) + Math.cos( a ) * Math.sin( d ) * Math.cos( h ) );
	const lon2 = b + Math.atan2( Math.sin( h ) * Math.sin( d ) * Math.cos( a ), Math.cos( d ) - Math.sin( a ) * Math.sin( lat2 ) );
	return { lat: lat2 / DEG, lon: ( ( lon2 / DEG + 540 ) % 360 ) - 180 };

}

// The place a launch's mark flies to, named.
export function launchPlace( launch ) {

	return { lat: launch[ 6 ], lon: launch[ 7 ], name: `${ launch[ 1 ] }${ launch[ 5 ] ? `, ${ launch[ 5 ] }` : '' }` };

}

// Its mark's label: "Falcon 9 · T-3 h 12 min".
export function launchLabel( launch, now ) {

	return `${ launchParts( launch ).rocket } · ${ countdown( launch[ 2 ], now, launch[ 4 ] ) }`;

}
