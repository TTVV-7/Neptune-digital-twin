import { json, noContent } from '../http.js';
import { allowed, cached, cap, cellOf, where } from './live-feeds.js';

// What's happening on the Earth now (docs/world-drive.md, "Earthquakes, storms and wildfires"), for
// everyone.
//
// GET /api/events answers the world's earthquakes of the past day and its tropical storms now, one
// answer for everyone (D1's feed_cells, cell "all"), looked up at most every EVENTS_FRESH ms and
// EVENTS_DAILY_CAP times a UTC day (400 if unset):
// - quakes from the USGS's feed of magnitude 2.5 and up over the past day (public domain);
// - storms from the National Hurricane Center's CurrentStorms.json: the Atlantic's and the eastern
//   and central Pacific's tropical storms and hurricanes (public domain; NOAA covers no others).
// Either source failing leaves the other's.
//
// GET /api/fires?lat=&lon= answers the wildfires burning round there now: NASA FIRMS's hotspots from
// the VIIRS instruments (NOAA-20's and Suomi NPP's) over the past day in the 1° cell the place is in
// and half a degree round it, each 375 m across. It needs FIRMS_MAP_KEY (a free key from NASA, a
// secret); unset, it's 204. Each 1° cell is looked up at most once every FIRES_FRESH ms (the
// satellites pass a few times a day) and FIRES_DAILY_CAP times a day (500 if unset); FIRMS allows
// 5,000 calls in 10 minutes for a key.
//
// Anyone the rate limit turns away, a cap reached and every failure get 204 No Content (no events),
// never an error.

export const EVENTS_FRESH = 5 * 60e3;
export const FIRES_FRESH = 60 * 60e3;
export const FIRES_CELL = 1;
const EVENTS_CAP = 400;
const FIRES_CAP = 500;
// The most quakes and fires an answer holds (the biggest first).
export const MOST_QUAKES = 300;
export const MOST_FIRES = 400;
const QUAKES_URL = 'https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/2.5_day.geojson';
const STORMS_URL = 'https://www.nhc.noaa.gov/CurrentStorms.json';
const FIRMS_URL = 'https://firms.modaps.eosdis.nasa.gov/api/area/csv';
export const FIRE_SOURCES = [ 'VIIRS_NOAA20_NRT', 'VIIRS_SNPP_NRT' ];

const round = ( value, places ) => Math.round( value * 10 ** places ) / 10 ** places;
const number = value => typeof value === 'number' && Number.isFinite( value ) ? value : typeof value === 'string' && value.trim() !== '' && Number.isFinite( Number( value ) ) ? Number( value ) : null;

// The USGS's GeoJSON as the page takes it: [ [ id, lat, lon, depth (km), magnitude, time (ms), place,
// tsunami (0 or 1) ] ], the biggest first, at most MOST_QUAKES. Null if it isn't one.
export function quakesOf( body ) {

	if ( ! Array.isArray( body?.features ) ) return null;
	const quakes = [];
	for ( const feature of body.features ) {

		const [ lon, lat, depth ] = feature?.geometry?.coordinates ?? [];
		const p = feature?.properties ?? {};
		const mag = number( p.mag );
		if ( number( lat ) === null || number( lon ) === null || mag === null || number( p.time ) === null ) continue;
		if ( p.type && p.type !== 'earthquake' ) continue;
		quakes.push( [ String( feature.id ?? '' ).slice( 0, 24 ), round( lat, 3 ), round( lon, 3 ), round( number( depth ) ?? 0, 1 ), round( mag, 1 ), p.time, String( p.place ?? '' ).slice( 0, 80 ), p.tsunami ? 1 : 0 ] );

	}

	quakes.sort( ( a, b ) => b[ 4 ] - a[ 4 ] || b[ 5 ] - a[ 5 ] );
	return quakes.slice( 0, MOST_QUAKES );

}

// The NHC's storms as the page takes them: [ [ id, name, classification (HU, TS, TD, STS, SS, SD,
// PTC, PC...), lat, lon, wind (knots), heading (degrees, where it's going), speed (knots), pressure
// (mb) ] ]. Null if it isn't one.
export function stormsOf( body ) {

	if ( ! Array.isArray( body?.activeStorms ) ) return null;
	const storms = [];
	for ( const storm of body.activeStorms ) {

		const [ lat, lon ] = [ number( storm?.latitudeNumeric ), number( storm?.longitudeNumeric ) ];
		if ( lat === null || lon === null ) continue;
		storms.push( [
			String( storm.id ?? '' ).slice( 0, 12 ), String( storm.name ?? '' ).slice( 0, 30 ), String( storm.classification ?? '' ).slice( 0, 4 ),
			round( lat, 2 ), round( lon, 2 ), number( storm.intensity ) ?? 0, number( storm.movementDir ) ?? 0, number( storm.movementSpeed ) ?? 0, number( storm.pressure ),
		] );

	}

	return storms;

}

// FIRMS's CSV as the page takes it: [ [ lat, lon, frp (MW, its fire's radiative power), hours (since
// it was seen) ] ], low-confidence spots left out, the strongest first, at most MOST_FIRES. Null if it
// isn't one.
export function firesOf( texts, now ) {

	const fires = [];
	let any = false;
	for ( const text of texts ) {

		const lines = String( text ?? '' ).trim().split( /\r?\n/ );
		const head = lines[ 0 ]?.split( ',' ) ?? [];
		const column = name => head.indexOf( name );
		const [ lat, lon, frp, date, time, confidence ] = [ 'latitude', 'longitude', 'frp', 'acq_date', 'acq_time', 'confidence' ].map( column );
		if ( lat < 0 || lon < 0 || frp < 0 ) continue;
		any = true;
		for ( const line of lines.slice( 1 ) ) {

			const cells = line.split( ',' );
			const [ a, b, power ] = [ number( cells[ lat ] ), number( cells[ lon ] ), number( cells[ frp ] ) ];
			if ( a === null || b === null || power === null ) continue;
			const sure = confidence < 0 ? 'n' : String( cells[ confidence ] ).trim().toLowerCase();
			if ( sure === 'l' || sure === 'low' || ( number( sure ) !== null && number( sure ) < 30 ) ) continue;
			const hhmm = String( cells[ time ] ?? '' ).padStart( 4, '0' );
			const seen = Date.parse( `${ cells[ date ] }T${ hhmm.slice( 0, 2 ) }:${ hhmm.slice( 2, 4 ) }:00Z` );
			fires.push( [ round( a, 4 ), round( b, 4 ), round( power, 1 ), Number.isFinite( seen ) ? round( Math.max( 0, now - seen ) / 3600e3, 1 ) : null ] );

		}

	}

	if ( ! any ) return null;
	fires.sort( ( x, y ) => y[ 2 ] - x[ 2 ] );
	return { fires: fires.slice( 0, MOST_FIRES ) };

}

// The URL to ask FIRMS for `source`'s hotspots of the past day round the 1° cell ( lat, lon ) is in.
export function firesUrl( key, source, lat, lon ) {

	const [ south, west ] = [ Math.floor( lat / FIRES_CELL ) * FIRES_CELL, Math.floor( lon / FIRES_CELL ) * FIRES_CELL ];
	const clamp = ( v, most ) => Math.min( most, Math.max( - most, v ) );
	const box = [ clamp( west - 0.5, 180 ), clamp( south - 0.5, 90 ), clamp( west + FIRES_CELL + 0.5, 180 ), clamp( south + FIRES_CELL + 0.5, 90 ) ].join( ',' );
	return `${ FIRMS_URL }/${ encodeURIComponent( key ) }/${ source }/${ box }/1`;

}

// The quakes and storms at `now`: { quakes, storms, at, until } or null.
export async function eventsFor( { env, now, fetch = globalThis.fetch } ) {

	const got = await cached( {
		db: env.DB, feed: 'events', cell: 'all', now,
		daily: cap( env.EVENTS_DAILY_CAP, EVENTS_CAP ),
		fresh: () => now + EVENTS_FRESH,
		ask: async () => {

			const headers = { Accept: 'application/json', 'User-Agent': 'worlddrive.app (earth events)' };
			const take = async ( url, of ) => {

				try {

					const res = await fetch( url, { headers } );
					return res.ok ? of( await res.json() ) : null;

				} catch {

					return null;

				}

			};
			const [ quakes, storms ] = await Promise.all( [ take( QUAKES_URL, quakesOf ), take( STORMS_URL, stormsOf ) ] );
			if ( ! quakes && ! storms ) return null;
			return { quakes: quakes ?? [], storms: storms ?? [], at: now };

		},
	} );
	return got?.answer ? { ...got.answer, until: got.until } : null;

}

// The fires round ( lat, lon ) at `now`: { fires, until } or null.
export async function firesFor( { env, now, lat, lon, fetch = globalThis.fetch } ) {

	const got = await cached( {
		db: env.DB, feed: 'fires', cell: cellOf( lat, lon, FIRES_CELL ), now,
		daily: cap( env.FIRES_DAILY_CAP, FIRES_CAP ),
		fresh: () => now + FIRES_FRESH,
		ask: async () => {

			const texts = await Promise.all( FIRE_SOURCES.map( async source => {

				const res = await fetch( firesUrl( env.FIRMS_MAP_KEY, source, lat, lon ), { headers: { Accept: 'text/csv', 'User-Agent': 'worlddrive.app (wildfires)' } } );
				return res.ok ? res.text() : '';

			} ) );
			return firesOf( texts, now );

		},
	} );
	return got?.answer ? { ...got.answer, until: got.until } : null;

}

// GET /api/events.
export async function getEvents( context, fetch = globalThis.fetch ) {

	const { env, now } = context;
	if ( ! env.DB || ! await allowed( context ) ) return noContent();
	const answer = await eventsFor( { env, now, fetch } );
	return answer ? json( answer, 200, { 'Cache-Control': `public, max-age=${ Math.max( 0, Math.floor( ( answer.until - now ) / 1000 ) ) }` } ) : noContent();

}

// GET /api/fires?lat=&lon=.
export async function getFires( context, fetch = globalThis.fetch ) {

	const { url, env, now } = context;
	const at = where( url );
	if ( ! at ) return json( { error: 'lat and lon are needed, in degrees' }, 400 );
	if ( ! env.DB || ! env.FIRMS_MAP_KEY || ! await allowed( context ) ) return noContent();
	const answer = await firesFor( { env, now, ...at, fetch } );
	return answer ? json( answer ) : noContent();

}
