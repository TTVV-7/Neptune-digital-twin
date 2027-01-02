import { NEWEST, fetchAgain } from '../fetch-again.js';
import { openStart } from './under-roof.js';

// The places people pick most on the Earth, built ahead of time: the same city record place.js makes
// in the browser, made by the site's own build with the same code (vite.drive.config.js's readySpots),
// so it's never older than the builder. Built on the spot, a city's middle is about 12 MB of map tiles
// from another continent for some; ready, it's one file of about 1 MB from the site itself. Anywhere
// else, and whenever a file isn't there or can't be read, the page builds the place as before.
//
// From where people drop in (dropins_daily, December 2026) and the globe's start spots (places.js),
// at the same coordinates as those. Not the ones high up (the Furka Pass), whose snow comes and goes.
export const READY_SPOTS = [
	{ id: 'manhattan', lat: 40.75765, lon: - 73.98577 },
	{ id: 'golden-gate', lat: 37.8199, lon: - 122.4783 },
	{ id: 'lions-gate', lat: 49.3151, lon: - 123.1389 },
	{ id: 'neptune', lat: 49.30653, lon: - 123.04957 },
	{ id: 'grand-canyon', lat: 36.0708, lon: - 112.15374 },
	{ id: 'lower-manhattan', lat: 40.71247, lon: - 74.00982 },
	{ id: 'monaco', lat: 43.73658, lon: 7.42144 },
	{ id: 'arc', lat: 48.8738, lon: 2.2962 },
	{ id: 'sydney', lat: - 33.8523, lon: 151.2108 },
	{ id: 'sea-to-sky', lat: 49.55656, lon: - 123.23345 },
	{ id: 'shibuya', lat: 35.6595, lon: 139.7005 },
	{ id: 'vegas', lat: 36.1129, lon: - 115.1728 },
	{ id: 'rome', lat: 41.90224, lon: 12.4568 },
	{ id: 'rio', lat: - 22.98474, lon: - 43.20496 },
	{ id: 'eiffel', lat: 48.85837, lon: 2.29448 },
	{ id: 'london', lat: 51.50074, lon: - 0.12462 },
	{ id: 'miami', lat: 25.77467, lon: - 80.19307 },
	{ id: 'hollywood', lat: 34.10142, lon: - 118.32604 },
	{ id: 'toronto', lat: 43.65326, lon: - 79.38318 },
	{ id: 'mexico-city', lat: 19.43290, lon: - 99.13540 },
	{ id: 'buenos-aires', lat: - 34.60480, lon: - 58.38160 },
	// (The wonders' own first starts: wonders.js.)
	{ id: 'niagara', lat: 43.0797, lon: - 79.0781 },
	{ id: 'yosemite', lat: 37.74668, lon: - 119.58954 },
	{ id: 'giza', lat: 29.9753, lon: 31.1388 },
	{ id: 'machu-picchu', lat: - 13.16534, lon: - 72.54465 },
	{ id: 'stelvio', lat: 46.533509, lon: 10.481822 },
	{ id: 'big-sur', lat: 36.369475, lon: - 121.90188 },
	{ id: 'amalfi-coast', lat: 40.61394, lon: 14.55366 },
	{ id: 'nordschleife', lat: 50.339892, lon: 6.955393 },
	{ id: 'spa', lat: 50.4436, lon: 5.96558 },
	// (The galaxy view's Vancouver card: city-cards.js.)
	{ id: 'vancouver', lat: 49.2827, lon: - 123.1207 },
];

// How far (m) from a ready spot's middle a pick is still driven in its square (each is at least
// 2.2 km across, and more loads past its edge: outskirts.js).
const REACH = 400;
// A file older than this (days) isn't used: the builder follows the season's snow and the map's months.
const FRESH_DAYS = 45;
const R = 6371008.8;

export const readyFile = id => `cities/ready/${ id }.gz`;

// The ready spot a pick at ( lat, lon ) is driven in, with how far east and north of its middle it is
// (m), or null.
export function readySpotAt( lat, lon ) {

	let best = null;
	for ( const spot of READY_SPOTS ) {

		const east = ( lon - spot.lon ) * Math.PI / 180 * R * Math.cos( spot.lat * Math.PI / 180 ), north = ( lat - spot.lat ) * Math.PI / 180 * R;
		const away = Math.hypot( east, north );
		if ( away <= REACH && ( ! best || away < best.away ) ) best = { spot, east, north, away };

	}

	return best;

}

// A built place (buildPlace's answer) as one file's bytes, before gzip: the record's length, the
// record with no ground arrays, then the ground's heights, how far each was moved (both to the
// nearest 1/64 m, which packs small and reads back exactly), its kinds and, where there's any, its canopy and its snow.
export function packPlace( { city, counts }, made = Date.now() ) {

	const { heights, moved, kinds, canopy, snow, ...ground } = city.ground, more = [ canopy, snow ].filter( Boolean );
	const text = new TextEncoder().encode( JSON.stringify( { made, counts, city: { ...city, ground: { ...ground, ...( canopy ? { wooded: true } : {} ), ...( snow ? { snowy: true } : {} ) } } } ) );
	const round = list => Float32Array.from( list, v => Math.round( v * 64 ) / 64 );
	const at = 4 + Math.ceil( text.length / 4 ) * 4;
	const bytes = new Uint8Array( at + heights.length * ( 9 + more.length ) );
	new DataView( bytes.buffer ).setUint32( 0, text.length, true );
	bytes.set( text, 4 );
	bytes.set( new Uint8Array( round( heights ).buffer ), at );
	bytes.set( new Uint8Array( round( moved ).buffer ), at + heights.length * 4 );
	bytes.set( kinds, at + heights.length * 8 );
	more.forEach( ( list, k ) => bytes.set( list, at + heights.length * ( 9 + k ) ) );
	return bytes;

}

export function unpackPlace( buffer ) {

	const length = new DataView( buffer ).getUint32( 0, true );
	const { made, counts, city } = JSON.parse( new TextDecoder().decode( new Uint8Array( buffer, 4, length ) ) );
	const at = 4 + Math.ceil( length / 4 ) * 4, n = city.ground.columns * city.ground.rows;
	if ( buffer.byteLength !== at + n * ( 9 + ( city.ground.wooded ? 1 : 0 ) + ( city.ground.snowy ? 1 : 0 ) ) ) throw new Error( 'a ready place cut short' );
	city.ground.heights = new Float32Array( buffer, at, n );
	city.ground.moved = new Float32Array( buffer, at + n * 4, n );
	city.ground.kinds = new Uint8Array( buffer, at + n * 8, n );
	if ( city.ground.wooded ) city.ground.canopy = new Uint8Array( buffer, at + n * 9, n );
	if ( city.ground.snowy ) city.ground.snow = new Uint8Array( buffer, at + n * ( city.ground.wooded ? 10 : 9 ), n );
	return { made, counts, city };

}

// The street nearest ( east, north ) in a place's record, to start a drive on, in the open: { at,
// heading }, or null.
export function startNear( { roads, buildings = [] }, east, north ) {

	const spots = [];
	for ( const [ flat, width, kind, , , , bored ] of roads ) {

		if ( bored || kind === 'path' || width < 5.5 ) continue;
		for ( let i = 0; i + 3 < flat.length; i += 2 ) {

			const mx = ( flat[ i ] + flat[ i + 2 ] ) / 20, my = ( flat[ i + 1 ] + flat[ i + 3 ] ) / 20, d = Math.hypot( mx - east, my - north );
			spots.push( { d, at: [ mx, my ], heading: Math.round( Math.atan2( flat[ i + 2 ] - flat[ i ], flat[ i + 3 ] - flat[ i + 1 ] ) * 180 / Math.PI ) } );

		}

	}

	const start = openStart( spots, buildings );
	return start && { at: start.at, heading: start.heading };

}

// The place at ( lat, lon ) from its ready file, named `name`, as buildPlace would answer it; null
// when there's none for it, or it's old, or this browser can't open it.
export async function loadReady( { lat, lon, name }, { fetcher = fetchAgain, now = Date.now() } = {} ) {

	const found = readySpotAt( lat, lon );
	if ( ! found || typeof DecompressionStream === 'undefined' ) return null;
	const began = Date.now();
	try {

		const res = await fetcher( `/${ readyFile( found.spot.id ) }`, NEWEST );
		if ( ! res.ok || /html/.test( res.headers.get( 'Content-Type' ) ?? '' ) ) return null;
		const { made, counts, city } = unpackPlace( await new Response( res.body.pipeThrough( new DecompressionStream( 'gzip' ) ) ).arrayBuffer() );
		if ( now - made > FRESH_DAYS * 86400000 ) return null;
		const start = ( found.away > 25 ? startNear( city, found.east, found.north ) : null ) ?? city.starts[ 0 ];
		city.name = name;
		// (Where the asked for spot is in this square, m: a link's &at= is counted from it.)
		city.asked = [ found.east, found.north ];
		city.starts = [ { ...start, name } ];
		return { city, counts: { ...counts, ready: found.spot.id }, took: { all: Date.now() - began } };

	} catch ( err ) {

		console.warn( 'City Drive: no ready place, building it', err?.message ?? err );
		return null;

	}

}
