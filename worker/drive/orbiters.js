import { json, noContent } from '../http.js';
import { allowed, cached, cap } from './live-feeds.js';

// The spacecraft really going round the other worlds now (docs/world-drive.md, "Spacecraft round
// Mars and the Moon"), for everyone: where each is over the next ORBIT_AHEAD, from NASA JPL's Horizons
// (its free API: an observer table seen from the spacecraft, of the world under it: the point below
// (planetocentric latitude and longitude) and how far its middle is). One answer for each world
// (D1's feed_cells, cell the world), looked up at most every ORBITERS_FRESH ms and ORBITERS_DAILY_CAP
// times a UTC day (60 if unset), one spacecraft after another. A spacecraft Horizons hasn't is left
// out; none at all, rate-limited or capped: 204.

export const ORBITERS_FRESH = 3 * 3600e3;
export const ORBIT_AHEAD = 6 * 3600e3;
// A point every this many minutes (the low ones go round in under 2 hours).
export const ORBIT_STEP = 2;
const ORBITERS_CAP = 60;
const URL_BASE = 'https://ssd.jpl.nasa.gov/api/horizons.api';

// Each world's spacecraft: [ name, Horizons id ]; the world's own Horizons id.
// (MAVEN left out: its mission ended, and Horizons has no ephemeris for it after March 2026.)
export const ORBITERS = {
	mars: { body: '499', craft: [ [ 'MRO', '-74' ], [ 'Mars Odyssey', '-53' ], [ 'Mars Express', '-41' ], [ 'ExoMars TGO', '-143' ], [ 'Hope', '-62' ] ] },
	moon: { body: '301', craft: [ [ 'LRO', '-85' ], [ 'Chandrayaan-2', '-152' ], [ 'Danuri', '-155' ] ] },
};

const stamp = ms => new Date( ms ).toISOString().slice( 0, 16 ).replace( 'T', ' ' );

// The Horizons ask for `id` over `body` from `start` (ms).
export function orbiterUrl( body, id, start ) {

	const q = {
		format: 'text', COMMAND: `'${ body }'`, CENTER: `'500@${ id }'`, MAKE_EPHEM: 'YES', EPHEM_TYPE: 'OBSERVER', OBJ_DATA: 'NO',
		START_TIME: `'${ stamp( start ) }'`, STOP_TIME: `'${ stamp( start + ORBIT_AHEAD ) }'`, STEP_SIZE: `'${ ORBIT_STEP } m'`,
		QUANTITIES: "'14,20'", RANGE_UNITS: "'KM'", ANG_FORMAT: "'DEG'", CSV_FORMAT: "'YES'", TIME_DIGITS: "'MINUTES'",
	};
	return `${ URL_BASE }?${ Object.entries( q ).map( ( [ k, v ] ) => `${ k }=${ encodeURIComponent( v ) }` ).join( '&' ) }`;

}

// Horizons's table as the page takes it: [ [ t (ms), x, y, z (km, the world's own frame: z its north
// pole, x through 0° E) ] ], or null if it isn't one. Its longitudes are as its header says: west
// positive for some worlds (Mars), east for others (the Moon).
export function orbitOf( text ) {

	const lines = String( text ).split( '\n' );
	const soe = lines.findIndex( line => line.trim() === '$$SOE' );
	const eoe = lines.findIndex( line => line.trim() === '$$EOE' );
	if ( soe < 1 || eoe < soe ) return null;
	// The columns' names: the last line before $$SOE naming them.
	const header = lines.slice( 0, soe ).reverse().find( line => /ObsSub-LON/.test( line ) );
	if ( ! header ) return null;
	const names = header.split( ',' ).map( name => name.trim() );
	const [ iLon, iLat, iRange ] = [ 'ObsSub-LON', 'ObsSub-LAT', 'delta' ].map( name => names.indexOf( name ) );
	if ( iLon < 0 || iLat < 0 || iRange < 0 ) return null;
	const west = /Target pole\/equ[^\n]*West-longitude positive/i.test( text );
	const rows = [];
	for ( const line of lines.slice( soe + 1, eoe ) ) {

		const cells = line.split( ',' ).map( cell => cell.trim() );
		const t = Date.parse( `${ cells[ 0 ].replace( /^([0-9]{4})-([A-Za-z]{3})-([0-9]{2})/, '$2 $3 $1' ) } UTC` );
		const [ lon, lat, range ] = [ iLon, iLat, iRange ].map( i => Number( cells[ i ] ) );
		if ( ! Number.isFinite( t ) || ! Number.isFinite( lon ) || ! Number.isFinite( lat ) || ! Number.isFinite( range ) ) continue;
		const [ a, b ] = [ lat * Math.PI / 180, ( west ? - lon : lon ) * Math.PI / 180 ];
		rows.push( [ t, ...[ range * Math.cos( a ) * Math.cos( b ), range * Math.cos( a ) * Math.sin( b ), range * Math.sin( a ) ].map( v => Math.round( v * 10 ) / 10 ) ] );

	}

	return rows.length >= 2 ? rows : null;

}

// The spacecraft round `world` at `now`: { orbiters: [ { name, orbit } ], at, until } or null.
export async function orbitersFor( { env, now, world, fetch = globalThis.fetch } ) {

	const known = ORBITERS[ world ];
	if ( ! known ) return null;
	const got = await cached( {
		db: env.DB, feed: 'orbiters', cell: world, now,
		daily: cap( env.ORBITERS_DAILY_CAP, ORBITERS_CAP ),
		fresh: () => now + ORBITERS_FRESH,
		// (The last orbits stand in while Horizons is away: they run ORBIT_AHEAD past their start.)
		stale: ORBIT_AHEAD - ORBITERS_FRESH,
		ask: async () => {

			const start = Math.floor( now / 60e3 ) * 60e3 - 10 * 60e3;
			const orbiters = [];
			// (One after another: Horizons asks not to be sent many at once.)
			for ( const [ name, id ] of known.craft ) {

				try {

					const res = await fetch( orbiterUrl( known.body, id, start ), { headers: { 'User-Agent': 'worlddrive.app (spacecraft)' } } );
					const text = await res.text();
					const orbit = res.ok ? orbitOf( text ) : null;
					if ( orbit ) orbiters.push( { name, orbit } );
					else console.warn( `orbiters: Horizons gave nothing for ${ name } (${ res.status }): ${ text.slice( 0, 160 ).replace( /\s+/g, ' ' ) }` );

				} catch ( err ) {

					console.warn( `orbiters: ${ name }: ${ err?.message ?? err }` );

				}

			}

			return orbiters.length ? { orbiters, at: now } : null;

		},
	} );
	return got?.answer ? { orbiters: got.answer.orbiters, at: got.answer.at, until: got.until } : null;

}

// GET /api/orbiters?world=mars.
export async function getOrbiters( context, fetch = globalThis.fetch ) {

	const { env, now, url } = context;
	const world = url.searchParams.get( 'world' );
	if ( ! env.DB || ! ORBITERS[ world ] || ! await allowed( context ) ) return noContent();
	const answer = await orbitersFor( { env, now, world, fetch } );
	return answer ? json( answer, 200, { 'Cache-Control': `public, max-age=${ Math.max( 0, Math.floor( ( answer.until - now ) / 1000 ) ) }` } ) : noContent();

}
