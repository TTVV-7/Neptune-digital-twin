import { json, noContent } from '../http.js';
import { lookKey } from './challenges.js';

// Live planes and live waves on the Earth (docs/world-drive.md, "Live planes and waves").
//
// GET /api/planes?lat=&lon= answers the aircraft flying near there now, from adsb.lol's open ADS-B
// API (api.adsb.lol, ODbL 1.0: the page credits it). Each 0.5° cell (about 55 km) is looked up at
// most once every PLANES_FRESH ms, round the cell's middle out to PLANES_RADIUS nautical miles, and
// the answer shared by everyone in it (D1's feed_cells). Its free API allows 500 lookups a day from
// an address without a key (1,000 with a free one, more for sponsors), so the Worker holds itself to
// PLANES_DAILY_CAP uncached lookups a UTC day (450 if unset) from everyone together, and sends
// ADSB_LOL_API_KEY (a secret, optional) as its x-api-key if it's set. PLANES_FOR says who's answered:
// "everyone", or (unset, the default) supporters and the owner only, as for Live weather.
//
// GET /api/waves?lat=&lon= answers the sea's waves round there this hour, from NOAA's WaveWatch III
// global wave model as PacIOOS serves it from its own ERDDAP (free to use and redistribute, its
// licence says), or else through NOAA CoastWatch's mirror of it (WAVES_URLS, tried in turn, each
// given WAVES_WAIT ms: CoastWatch's stopped answering at all in Dec 2026, and a lookup that hangs
// holds the page's waves back for as long): every 0.5° grid point in the 1° cell and half a degree round it,
// with the waves' height, period and the way they come from (all of them, the swell and the wind's
// waves). Each 1° cell is looked up at most once an hour (the model's step) and shared; at most
// WAVES_DAILY_CAP uncached lookups a day (2,000 if unset). Everyone is answered.
//
// Both: anyone the Worker won't answer, a cap reached and every failure get 204 No Content (no
// planes, a calm sea), never an error. A failed lookup is remembered as none for FAILED ms. One
// address asks at most LIVE_FEEDS (the rate limiter binding: 12 a minute) of them.

export const PLANES_CELL = 0.5;
export const PLANES_FRESH = 30e3;
export const PLANES_RADIUS = 40;
export const WAVES_CELL = 1;
export const FAILED = 5 * 60e3;
const PLANES_CAP = 450;
const WAVES_CAP = 2000;
// The most aircraft one answer holds (the nearest the cell's middle).
export const MOST_PLANES = 80;
// Older positions than this (s) are left out: a plane that's landed or flown out of range.
const STALE = 60;
const PLANES_URL = 'https://api.adsb.lol/v2/point';
// (The same model, grid and fields at each.)
export const WAVES_URLS = [
	'https://pae-paha.pacioos.hawaii.edu/erddap/griddap/ww3_global.json',
	'https://coastwatch.pfeg.noaa.gov/erddap/griddap/NWW3_Global_Best.json',
];
export const WAVES_WAIT = 8e3;
const WAVE_FIELDS = [ 'Thgt', 'Tper', 'Tdir', 'shgt', 'sper', 'sdir', 'whgt', 'wper', 'wdir' ];
const HOUR = 3600e3;

// The cell ( lat, lon ) in degrees is in, of `size`° squares: "row,column".
export function cellOf( lat, lon, size ) {

	return `${ Math.floor( lat / size ) },${ Math.floor( lon / size ) }`;

}

const round = ( value, places ) => Math.round( value * 10 ** places ) / 10 ** places;
const number = value => typeof value === 'number' && Number.isFinite( value ) ? value : null;

// adsb.lol's answer as the page takes it: { planes: [ [ hex, callsign, type, category, lat, lon,
// alt (ft over the ellipsoid, else null), baro (ft, pressure altitude, else null), gs (knots),
// track (degrees), rate (ft/min), turn (degrees/s), ago (s since its position) ] ] }, the nearest
// ( lat, lon ) first and at most MOST_PLANES; on the ground or long unheard, left out. Null if it
// isn't one.
export function planesOf( body, lat, lon ) {

	if ( ! Array.isArray( body?.ac ) ) return null;
	const planes = [];
	for ( const ac of body.ac ) {

		const [ at, along ] = [ number( ac?.lat ), number( ac?.lon ) ];
		if ( at === null || along === null || ac.alt_baro === 'ground' ) continue;
		const ago = number( ac.seen_pos ) ?? number( ac.seen ) ?? 0;
		if ( ago > STALE ) continue;
		const geom = number( ac.alt_geom );
		const baro = number( ac.alt_baro );
		if ( geom === null && baro === null ) continue;
		const track = number( ac.track ) ?? number( ac.true_heading ) ?? number( ac.mag_heading ) ?? 0;
		planes.push( [
			String( ac.hex ?? '' ).slice( 0, 8 ),
			String( ac.flight ?? '' ).trim().slice( 0, 10 ),
			String( ac.t ?? '' ).slice( 0, 6 ),
			String( ac.category ?? '' ).slice( 0, 2 ),
			round( at, 5 ), round( along, 5 ),
			geom, baro,
			round( number( ac.gs ) ?? 0, 1 ),
			round( track, 1 ),
			Math.round( number( ac.geom_rate ) ?? number( ac.baro_rate ) ?? 0 ),
			round( number( ac.track_rate ) ?? 0, 2 ),
			round( ago, 1 ),
		] );

	}

	const far = ( [ , , , , a, b ] ) => ( a - lat ) ** 2 + ( ( b - lon ) * Math.cos( lat * Math.PI / 180 ) ) ** 2;
	planes.sort( ( a, b ) => far( a ) - far( b ) );
	return { planes: planes.slice( 0, MOST_PLANES ) };

}

// ERDDAP's table as the page takes it: { points: [ [ lat, lon (-180..180), height (m), period (s),
// from (degrees), swell height, swell period, swell from, wind waves' height, period, from ] ] },
// the grid points over the sea (land's are empty); a value the model hasn't is null. Null if it
// isn't one, or there's no sea there at all.
export function wavesOf( body ) {

	const table = body?.table;
	if ( ! Array.isArray( table?.columnNames ) || ! Array.isArray( table.rows ) ) return null;
	const column = name => table.columnNames.indexOf( name );
	const [ lat, lon ] = [ column( 'latitude' ), column( 'longitude' ) ];
	const fields = WAVE_FIELDS.map( column );
	if ( lat < 0 || lon < 0 || fields.some( i => i < 0 ) ) return null;
	const points = [];
	for ( const row of table.rows ) {

		const values = fields.map( i => number( row[ i ] ) );
		if ( values[ 0 ] === null || number( row[ lat ] ) === null || number( row[ lon ] ) === null ) continue;
		const east = row[ lon ] > 180 ? row[ lon ] - 360 : row[ lon ];
		points.push( [ row[ lat ], east, ...values.map( v => v === null ? null : round( v, 2 ) ) ] );

	}

	return points.length ? { points } : null;

}

// The URL to ask ERDDAP for the cell ( lat, lon ) is in, at `now`'s hour: the grid's points from half
// a degree south and west of the cell to half a degree north and east of it.
export function wavesUrl( lat, lon, now, source = WAVES_URLS[ 0 ] ) {

	const [ south, west ] = [ Math.floor( lat / WAVES_CELL ) * WAVES_CELL, Math.floor( lon / WAVES_CELL ) * WAVES_CELL ];
	const clampLat = v => Math.min( 77.5, Math.max( - 77.5, v ) );
	// (Its longitudes run 0 to 359.5. A cell by the prime meridian keeps to its own side of it.)
	const east360 = v => ( ( v % 360 ) + 360 ) % 360;
	let [ from, to ] = [ east360( west - 0.5 ), east360( west + WAVES_CELL + 0.5 ) ];
	if ( to < from ) [ from, to ] = from > 359 ? [ 0, to ] : [ from, 359.5 ];
	const hour = new Date( Math.floor( now / HOUR ) * HOUR ).toISOString().replace( '.000Z', 'Z' );
	const box = `[(${ hour })][(0.0)][(${ clampLat( south - 0.5 ) }):(${ clampLat( south + WAVES_CELL + 0.5 ) })][(${ from }):(${ to })]`;
	return `${ source }?${ WAVE_FIELDS.map( field => field + box ).join( ',' ) }`;

}

export function cap( setting, fallback ) {

	const n = Number( setting );
	return setting !== undefined && setting !== '' && Number.isFinite( n ) && n >= 0 ? n : fallback;

}

// One more uncached lookup of `feed` on `day`, if the day's cap isn't reached: checked and counted in
// one statement. A new day's first count clears the old days' rows and the cells that went stale
// before the day began.
async function take( db, feed, day, daily ) {

	const fresh = await db.prepare( 'INSERT OR IGNORE INTO feed_days ( feed, day, count ) VALUES ( ?, ?, 0 )' ).bind( feed, day ).run();
	if ( fresh.meta?.changes ) {

		await db.prepare( 'DELETE FROM feed_days WHERE feed = ? AND day != ?' ).bind( feed, day ).run();
		await db.prepare( 'DELETE FROM feed_cells WHERE feed = ? AND until < ?' ).bind( feed, Date.parse( day ) ).run();

	}

	return !! await db.prepare( 'UPDATE feed_days SET count = count + 1 WHERE feed = ? AND day = ? AND count < ? RETURNING count' ).bind( feed, day, daily ).first();

}

// `feed`'s answer for `cell` at `now`: the cached one while it's fresh, else looked up with `ask()`
// (its answer, or null) if the day's cap allows, and kept till `fresh( answer )` ms (FAILED for none,
// or the `retry` ms an error ask() throws carries: a source's "try again in"). With `stale` ms, a lookup
// that fails (or is capped) keeps the last good answer for up to that long past when it went stale,
// asking again after FAILED (or `retry`): for sources that change slowly and sometimes turn the Worker
// away (Launch Library 2 throttles Cloudflare's shared addresses). Returns { answer, until } (answer
// null: none) or null (capped, nothing kept).
export async function cached( { db, feed, cell, now, daily, ask, fresh, stale = 0 } ) {

	const kept = await db.prepare( 'SELECT body, until FROM feed_cells WHERE feed = ? AND cell = ?' ).bind( feed, cell ).first();
	if ( kept && kept.until > now ) return { answer: kept.body ? JSON.parse( kept.body ) : null, until: kept.until };
	// The last good answer, if it may still stand in. (A row keeps it while stood in: its old `until` in
	// the body's `$stale`.)
	const old = kept?.body && stale ? JSON.parse( kept.body ) : null;
	const oldUntil = old ? old.$stale ?? kept.until : 0;
	const standIn = old && oldUntil + stale > now ? old : null;
	if ( ! await take( db, feed, new Date( now ).toISOString().slice( 0, 10 ), daily ) ) return standIn && { answer: standIn, until: now + FAILED };
	let answer = null;
	let retry = FAILED;
	try {

		answer = await ask();

	} catch ( err ) {

		// (Logged, so a source that's turned the Worker away shows in the Worker's logs.)
		console.warn( `${ feed } ${ cell }: ${ err?.message ?? err }` );
		if ( Number.isFinite( err?.retry ) ) retry = Math.max( 60e3, Math.min( FAILED, err.retry ) );
		answer = null;

	}

	if ( ! answer && standIn ) {

		const until = now + retry;
		await db.prepare( 'UPDATE feed_cells SET body = ?, until = ? WHERE feed = ? AND cell = ?' ).bind( JSON.stringify( { ...standIn, $stale: oldUntil } ), until, feed, cell ).run();
		return { answer: standIn, until };

	}

	const until = answer ? fresh( answer ) : now + retry;
	await db.prepare( 'INSERT INTO feed_cells ( feed, cell, body, until ) VALUES ( ?, ?, ?, ? ) ON CONFLICT ( feed, cell ) DO UPDATE SET body = excluded.body, until = excluded.until' )
		.bind( feed, cell, answer ? JSON.stringify( answer ) : null, until ).run();
	return { answer, until };

}

// The planes round ( lat, lon ) at `now`: { planes, at (ms, when they were heard), until } or null.
export async function planesFor( { env, now, lat, lon, fetch = globalThis.fetch } ) {

	const middle = v => ( Math.floor( v / PLANES_CELL ) + 0.5 ) * PLANES_CELL;
	const [ mLat, mLon ] = [ middle( lat ), middle( lon ) ];
	const got = await cached( {
		db: env.DB, feed: 'planes', cell: cellOf( lat, lon, PLANES_CELL ), now,
		daily: cap( env.PLANES_DAILY_CAP, PLANES_CAP ),
		fresh: () => now + PLANES_FRESH,
		ask: async () => {

			const headers = { Accept: 'application/json', 'User-Agent': 'worlddrive.app (live planes)' };
			if ( env.ADSB_LOL_API_KEY ) headers[ 'x-api-key' ] = env.ADSB_LOL_API_KEY;
			const res = await fetch( `${ PLANES_URL }/${ mLat.toFixed( 2 ) }/${ mLon.toFixed( 2 ) }/${ PLANES_RADIUS }`, { headers } );
			const answer = res.ok ? planesOf( await res.json(), mLat, mLon ) : null;
			return answer && { ...answer, at: now };

		},
	} );
	return got?.answer ? { ...got.answer, until: got.until } : null;

}

// The waves round ( lat, lon ) at `now`: { points, until } or null.
export async function wavesFor( { env, now, lat, lon, fetch = globalThis.fetch } ) {

	const got = await cached( {
		db: env.DB, feed: 'waves', cell: cellOf( lat, lon, WAVES_CELL ), now,
		daily: cap( env.WAVES_DAILY_CAP, WAVES_CAP ),
		// (Till the next hour's step of the model.)
		fresh: () => ( Math.floor( now / HOUR ) + 1 ) * HOUR,
		ask: async () => {

			// (Each source in turn, till one answers: why each didn't is logged.)
			const why = [];
			for ( const source of WAVES_URLS ) {

				try {

					const res = await fetch( wavesUrl( lat, lon, now, source ), { headers: { Accept: 'application/json', 'User-Agent': 'worlddrive.app (live waves)' }, signal: AbortSignal.timeout( WAVES_WAIT ) } );
					const answer = res.ok ? wavesOf( await res.json() ) : null;
					if ( answer ) return answer;
					why.push( `${ new URL( source ).host } ${ res.status }` );

				} catch ( err ) {

					why.push( `${ new URL( source ).host } ${ err?.name === 'TimeoutError' ? 'timed out' : err?.message ?? err }` );

				}

			}

			throw new Error( why.join( '; ' ) );

		},
	} );
	return got?.answer ? { ...got.answer, until: got.until } : null;

}

export function where( url ) {

	const lat = Number( url.searchParams.get( 'lat' ) );
	const lon = Number( url.searchParams.get( 'lon' ) );
	if ( ! url.searchParams.has( 'lat' ) || ! url.searchParams.has( 'lon' ) || ! Number.isFinite( lat ) || ! Number.isFinite( lon ) || Math.abs( lat ) > 90 || Math.abs( lon ) > 180 ) return null;
	return { lat, lon };

}

// One address's asks, at most LIVE_FEEDS' (the rate limiter, if bound) a minute.
export async function allowed( { env, request, now } ) {

	if ( ! env.LIVE_FEEDS ) return true;
	try {

		const { success } = await env.LIVE_FEEDS.limit( { key: await lookKey( env, request, now ) } );
		return success;

	} catch {

		return true;

	}

}

// GET /api/planes?lat=&lon=. `who( context )`: the account asking if it may have the planes when
// they're only for supporters (a supporter's, or the owner's), else null.
export async function getPlanes( context, who, fetch = globalThis.fetch ) {

	const { url, env, now } = context;
	const at = where( url );
	if ( ! at ) return json( { error: 'lat and lon are needed, in degrees' }, 400 );
	if ( ! env.DB || ! await allowed( context ) ) return noContent();
	if ( String( env.PLANES_FOR ?? '' ).trim().toLowerCase() !== 'everyone' && ! await who( context ) ) return noContent();
	const answer = await planesFor( { env, now, ...at, fetch } );
	return answer ? json( answer ) : noContent();

}

// GET /api/waves?lat=&lon=.
export async function getWaves( context, fetch = globalThis.fetch ) {

	const { url, env, now } = context;
	const at = where( url );
	if ( ! at ) return json( { error: 'lat and lon are needed, in degrees' }, 400 );
	if ( ! env.DB || ! await allowed( context ) ) return noContent();
	const answer = await wavesFor( { env, now, ...at, fetch } );
	return answer ? json( answer ) : noContent();

}
