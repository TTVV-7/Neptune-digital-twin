import { json, noContent } from '../http.js';
import { allowed, cached, cap } from './live-feeds.js';

// The world's rocket launches, real ones (docs/world-drive.md, "Real rocket launches"), for everyone.
//
// GET /api/launches answers the next launches and any of the last hour, from The Space Devs' Launch
// Library 2 (its free API: 15 calls an hour from an address, none needing a key; credited on the
// About page): each launch's name, time (NET: no earlier than), status, pad and where it is, the
// rocket and who flies it, and the orbit it's for. One answer for everyone (D1's feed_cells, cell
// "all"), looked up at most once every LAUNCHES_FRESH ms and LAUNCHES_DAILY_CAP times a UTC day (200
// if unset). Its free API throttles by address and the Worker's is shared, so a refused lookup keeps
// the last answer (up to LAUNCHES_STALE) and asks again when told to. Anyone the rate limit turns away, a cap reached and every failure get 204 No Content.

export const LAUNCHES_FRESH = 15 * 60e3;
const LAUNCHES_CAP = 200;
// How long past stale the last answer still stands in while Launch Library 2 throttles the Worker.
export const LAUNCHES_STALE = 12 * 3600e3;
export const MOST_LAUNCHES = 40;
const URL_BASE = 'https://ll.thespacedevs.com/2.3.0/launches/upcoming/';

const number = value => typeof value === 'number' && Number.isFinite( value ) ? value : typeof value === 'string' && value.trim() !== '' && Number.isFinite( Number( value ) ) ? Number( value ) : null;
const text = ( value, most ) => String( value ?? '' ).slice( 0, most );

// Launch Library 2's answer as the page takes it: [ [ id, name, net (ms), status (its abbreviation:
// Go, TBC, TBD, Hold, In Flight, Success, Failure...), precision (of the time: SEC, MIN, HR, DAY...),
// pad, lat, lon, place, rocket, provider, orbit (LEO, SSO, GTO, ISS...) ] ], soonest first. Null if it
// isn't one.
export function launchesOf( body ) {

	if ( ! Array.isArray( body?.results ) ) return null;
	const launches = [];
	for ( const launch of body.results ) {

		const net = Date.parse( launch?.net ?? '' );
		const [ lat, lon ] = [ number( launch?.pad?.latitude ), number( launch?.pad?.longitude ) ];
		if ( ! Number.isFinite( net ) || lat === null || lon === null ) continue;
		launches.push( [
			text( launch.id, 40 ), text( launch.name, 90 ), net, text( launch.status?.abbrev, 16 ), text( launch.net_precision?.abbrev, 8 ),
			text( launch.pad?.name, 60 ), Math.round( lat * 1e5 ) / 1e5, Math.round( lon * 1e5 ) / 1e5, text( launch.pad?.location?.name, 80 ),
			text( launch.rocket?.configuration?.full_name ?? launch.rocket?.configuration?.name, 40 ), text( launch.launch_service_provider?.name, 60 ),
			text( launch.mission?.orbit?.abbrev, 12 ),
		] );

	}

	launches.sort( ( a, b ) => a[ 2 ] - b[ 2 ] );
	return launches.slice( 0, MOST_LAUNCHES );

}

// The launches at `now`: { launches, at, until } or null.
export async function launchesFor( { env, now, fetch = globalThis.fetch } ) {

	const got = await cached( {
		db: env.DB, feed: 'launches', cell: 'all', now,
		daily: cap( env.LAUNCHES_DAILY_CAP, LAUNCHES_CAP ),
		fresh: () => now + LAUNCHES_FRESH,
		stale: LAUNCHES_STALE,
		ask: async () => {

			const headers = { Accept: 'application/json', 'User-Agent': 'worlddrive.app (rocket launches)' };
			// (A supporter's key from The Space Devs raises the hourly limit, if one's ever set.)
			if ( env.LL2_API_KEY ) headers.Authorization = `Token ${ env.LL2_API_KEY }`;
			const res = await fetch( `${ URL_BASE }?limit=${ MOST_LAUNCHES }&mode=normal&format=json`, { headers } );
			if ( ! res.ok ) {

				const said = ( await res.text() ).slice( 0, 160 );
				// Throttled ("Expected available in 81 seconds."): asked again then, the last answer kept.
				const wait = Number( said.match( /available in (\d+) seconds/ )?.[ 1 ] );
				throw Object.assign( new Error( `launches: Launch Library 2 answered ${ res.status }: ${ said }` ), Number.isFinite( wait ) ? { retry: ( wait + 5 ) * 1000 } : {} );

			}
			const launches = res.ok ? launchesOf( await res.json() ) : null;
			if ( res.ok && ! launches?.length ) console.warn( 'launches: none in Launch Library 2\'s answer' );
			return launches && { launches, at: now };

		},
	} );
	return got?.answer ? { ...got.answer, until: got.until } : null;

}

// GET /api/launches.
export async function getLaunches( context, fetch = globalThis.fetch ) {

	const { env, now } = context;
	if ( ! env.DB || ! await allowed( context ) ) return noContent();
	const answer = await launchesFor( { env, now, fetch } );
	return answer ? json( answer, 200, { 'Cache-Control': `public, max-age=${ Math.max( 0, Math.floor( ( answer.until - now ) / 1000 ) ) }` } ) : noContent();

}
