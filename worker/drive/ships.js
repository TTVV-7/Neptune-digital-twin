import { json, noContent } from '../http.js';
import { allowed, cached, cap } from './live-feeds.js';

export { SHIPS_BOX } from '../../src/drive-app/ships-rules.js';

// Real ships on the Earth (docs/world-drive.md, "Real ships"), for everyone.
//
// GET /api/ships answers the ships Finland's Digitraffic (Fintraffic's open data, CC BY 4.0: "Source:
// Fintraffic / digitraffic.fi") hears on AIS now: every vessel in the Finnish coast's receivers'
// reach, from the Gulf of Finland and the Åland Sea to the Bothnian Bay (and the Estonian and Swedish
// shores across them), about 750 to 1,500 at a time. One answer for everyone (D1's feed_cells, cell
// "all"): their places (`/api/ais/v1/locations`) and who they are (`/api/ais/v1/vessels`: name, type,
// size, destination), looked up at most every SHIPS_FRESH ms and SHIPS_DAILY_CAP times a UTC day
// (1,500 if unset). Digitraffic asks every client to name itself in a Digitraffic-User header.
//
// Anyone the rate limit turns away, a cap reached and every failure get 204 No Content, never an error.

export const SHIPS_FRESH = 60e3;
const SHIPS_CAP = 1500;
// A ship last heard longer ago than this (ms) is left out (moored ones send every 3 minutes, and
// a receiver may miss one).
export const SHIP_FRESH_REPORT = 20 * 60e3;
export const MOST_SHIPS = 2000;
const DIGITRAFFIC = 'https://meri.digitraffic.fi/api/ais/v1';
const HEADERS = { Accept: 'application/json', 'Accept-Encoding': 'gzip', 'Digitraffic-User': 'worlddrive.app' };

const round = ( value, places ) => Math.round( value * 10 ** places ) / 10 ** places;
const number = value => typeof value === 'number' && Number.isFinite( value ) ? value : null;

// Digitraffic's two answers as the page takes them: { ships: [ [ mmsi, lat, lon, speed (knots), course
// (degrees, over the ground), heading (degrees, or null), name, type (AIS ship type, 0-99), length (m),
// beam (m), age (s since heard at `now`), destination, moored (0 or 1) ] ] }, the ones under way first.
// Null if the places aren't there.
export function shipsOf( places, vessels, now ) {

	if ( ! Array.isArray( places?.features ) ) return null;
	const who = new Map();
	for ( const v of Array.isArray( vessels ) ? vessels : [] ) if ( Number.isInteger( v?.mmsi ) ) who.set( v.mmsi, v );
	const ships = [];
	for ( const feature of places.features ) {

		const p = feature?.properties ?? {};
		const [ lon, lat ] = feature?.geometry?.coordinates ?? [];
		const mmsi = number( feature?.mmsi ?? p.mmsi );
		if ( mmsi === null || number( lat ) === null || number( lon ) === null || Math.abs( lat ) > 90 || Math.abs( lon ) > 180 ) continue;
		const heard = number( p.timestampExternal );
		const age = heard === null ? 0 : Math.max( 0, Math.round( ( now - heard ) / 1000 ) );
		if ( age * 1000 > SHIP_FRESH_REPORT ) continue;
		// (AIS's "not available": speed 102.3, course 360, heading 511.)
		const speed = number( p.sog ) !== null && p.sog < 102 ? p.sog : 0;
		const course = number( p.cog ) !== null && p.cog < 360 ? p.cog : null;
		const heading = number( p.heading ) !== null && p.heading < 360 ? p.heading : null;
		const v = who.get( mmsi ) ?? {};
		const size = ( a, b ) => {

			const total = ( number( a ) ?? 0 ) + ( number( b ) ?? 0 );
			return total > 0 && total < 500 ? total : null;

		};
		// (Navigational status 1 at anchor, 5 moored.)
		const moored = p.navStat === 1 || p.navStat === 5 || speed < 0.3 ? 1 : 0;
		ships.push( [
			mmsi, round( lat, 5 ), round( lon, 5 ), round( speed, 1 ), course === null ? ( heading ?? 0 ) : round( course, 1 ), heading,
			String( v.name ?? '' ).trim().slice( 0, 24 ), number( v.shipType ) ?? 0, size( v.referencePointA, v.referencePointB ), size( v.referencePointC, v.referencePointD ),
			age, String( v.destination ?? '' ).trim().slice( 0, 20 ), moored,
		] );

	}

	ships.sort( ( a, b ) => a[ 12 ] - b[ 12 ] || b[ 3 ] - a[ 3 ] );
	return { ships: ships.slice( 0, MOST_SHIPS ) };

}

// The ships at `now`: { ships, at, until } or null.
export async function shipsFor( { env, now, fetch = globalThis.fetch } ) {

	const got = await cached( {
		db: env.DB, feed: 'ships', cell: 'all', now,
		daily: cap( env.SHIPS_DAILY_CAP, SHIPS_CAP ),
		fresh: () => now + SHIPS_FRESH,
		ask: async () => {

			const take = async url => {

				try {

					const res = await fetch( url, { headers: HEADERS } );
					if ( ! res.ok ) console.warn( `ships: Digitraffic answered ${ res.status } for ${ url }` );
					return res.ok ? res.json() : null;

				} catch {

					return null;

				}

			};
			const since = now - SHIP_FRESH_REPORT;
			const [ places, vessels ] = await Promise.all( [ take( `${ DIGITRAFFIC }/locations?from=${ since }` ), take( `${ DIGITRAFFIC }/vessels` ) ] );
			const answer = shipsOf( places, vessels, now );
			return answer && { ...answer, at: now };

		},
	} );
	return got?.answer ? { ...got.answer, until: got.until } : null;

}

// GET /api/ships.
export async function getShips( context, fetch = globalThis.fetch ) {

	const { env, now } = context;
	if ( ! env.DB || ! await allowed( context ) ) return noContent();
	const answer = await shipsFor( { env, now, fetch } );
	return answer ? json( answer, 200, { 'Cache-Control': `public, max-age=${ Math.max( 0, Math.floor( ( answer.until - now ) / 1000 ) ) }` } ) : noContent();

}
