import { json, noContent } from '../http.js';

// Live weather on the Earth, for supporters and the owner (docs/world-drive.md, "Live weather"):
// GET /api/weather?lat=&lon= answers what the weather is there now, from OpenWeather's Current
// Weather API on its free plan, which is never billed (OPENWEATHER_API_KEY, a Worker secret, never
// sent to the page). Each 0.25° cell (about 25 km) is looked up at most once every FRESH ms and its
// answer shared by everyone in it (D1's weather_cells); a failed lookup is remembered as none for
// FAILED ms, so an outage isn't hammered. On top of OpenWeather's own limits, the Worker holds itself
// to WEATHER_DAILY_CAP uncached lookups a UTC day from everyone together (1,000 if unset) and
// WEATHER_PER_ACCOUNT from any one account (100 if unset), both counted before OpenWeather is asked.
// Anyone else, and every failure, gets 204 No Content: no weather isn't an error.

export const CELL = 0.25;
export const FRESH = 15 * 60e3;
export const FAILED = 5 * 60e3;
const DAILY_CAP = 1000;
const PER_ACCOUNT = 100;
const URL_BASE = 'https://api.openweathermap.org/data/2.5/weather';

// The cell (lat, lon in degrees) is in: "row,column" of CELL° squares.
export function cellOf( lat, lon ) {

	return `${ Math.floor( lat / CELL ) },${ Math.floor( lon / CELL ) }`;

}

// What OpenWeather's condition code is to the game: { kind: clear | clouds | fog | rain | snow |
// storm, strength: light | moderate | heavy }.
export function conditionOf( id ) {

	const of = ( kind, strength ) => ( { kind, strength } );
	if ( id >= 200 && id < 300 ) return of( 'storm', [ 202, 212, 221, 232 ].includes( id ) ? 'heavy' : [ 200, 210, 230 ].includes( id ) ? 'light' : 'moderate' );
	if ( id >= 300 && id < 400 ) return of( 'rain', 'light' );
	if ( id >= 500 && id < 600 ) return of( 'rain', [ 500, 520 ].includes( id ) ? 'light' : [ 502, 503, 504, 522 ].includes( id ) ? 'heavy' : 'moderate' );
	if ( id >= 600 && id < 700 ) return of( 'snow', [ 602, 622 ].includes( id ) ? 'heavy' : [ 600, 612, 615, 620 ].includes( id ) ? 'light' : 'moderate' );
	if ( id >= 700 && id < 800 ) return of( 'fog', 'moderate' );
	if ( id === 801 || id === 802 ) return of( 'clouds', 'light' );
	if ( id === 803 ) return of( 'clouds', 'moderate' );
	if ( id === 804 ) return of( 'clouds', 'heavy' );
	return of( 'clear', 'light' );

}

// OpenWeather's answer as the page takes it, or null if it isn't one: { kind, strength, temp (°C),
// text, wind (m/s), windFrom (degrees it blows from), cloud (0..1), visibility (m) }.
export function answerOf( owm ) {

	const weather = owm?.weather?.[ 0 ];
	if ( ! Number.isFinite( weather?.id ) ) return null;
	const number = ( value, fallback ) => Number.isFinite( value ) ? value : fallback;
	return {
		...conditionOf( weather.id ),
		temp: number( owm.main?.temp, 15 ),
		text: String( weather.description ?? '' ).slice( 0, 60 ),
		wind: number( owm.wind?.speed, 0 ),
		windFrom: number( owm.wind?.deg, 0 ),
		cloud: Math.min( 1, Math.max( 0, number( owm.clouds?.all, 0 ) / 100 ) ),
		visibility: number( owm.visibility, 10000 ),
	};

}

// The weather at lat, lon for `account` (its id) at `now` (ms): the answer with `until` (when to ask
// again), or null (none: no key, a cap reached, OpenWeather failing).
export async function weatherFor( { env, now, account, lat, lon, fetch = globalThis.fetch } ) {

	const db = env.DB;
	const cell = cellOf( lat, lon );
	const cached = await db.prepare( 'SELECT body, until FROM weather_cells WHERE cell = ?' ).bind( cell ).first();
	if ( cached && cached.until > now ) return cached.body ? { ...JSON.parse( cached.body ), until: cached.until } : null;
	if ( ! env.OPENWEATHER_API_KEY ) return null;
	const day = new Date( now ).toISOString().slice( 0, 10 );
	if ( ! await take( db, day, account, cap( env.WEATHER_PER_ACCOUNT, PER_ACCOUNT ), cap( env.WEATHER_DAILY_CAP, DAILY_CAP ) ) ) return null;
	// (The middle of the cell: everyone in it shares this one answer.)
	const middle = v => ( Math.floor( v / CELL ) + 0.5 ) * CELL;
	let answer = null;
	try {

		const res = await fetch( `${ URL_BASE }?lat=${ middle( lat ).toFixed( 3 ) }&lon=${ middle( lon ).toFixed( 3 ) }&units=metric&appid=${ encodeURIComponent( env.OPENWEATHER_API_KEY ) }` );
		if ( res.ok ) answer = answerOf( await res.json() );

	} catch {

		answer = null;

	}

	const until = now + ( answer ? FRESH : FAILED );
	await db.prepare( 'INSERT INTO weather_cells ( cell, body, until ) VALUES ( ?, ?, ? ) ON CONFLICT ( cell ) DO UPDATE SET body = excluded.body, until = excluded.until' )
		.bind( cell, answer ? JSON.stringify( answer ) : null, until ).run();
	return answer && { ...answer, until };

}

function cap( setting, fallback ) {

	const n = Number( setting );
	return setting !== undefined && setting !== '' && Number.isFinite( n ) && n >= 0 ? n : fallback;

}

// One more uncached lookup for `account` on `day`, if neither its cap nor the day's is reached:
// each checked and counted in one statement. A new day's first count clears the old days' rows and
// the cells that went stale before the day began.
async function take( db, day, account, perAccount, daily ) {

	const fresh = await db.prepare( 'INSERT OR IGNORE INTO weather_days ( day, count ) VALUES ( ?, 0 )' ).bind( day ).run();
	if ( fresh.meta?.changes ) {

		await db.prepare( 'DELETE FROM weather_days WHERE day != ?' ).bind( day ).run();
		await db.prepare( 'DELETE FROM weather_accounts WHERE day != ?' ).bind( day ).run();
		await db.prepare( 'DELETE FROM weather_cells WHERE until < ?' ).bind( Date.parse( day ) ).run();

	}

	await db.prepare( 'INSERT OR IGNORE INTO weather_accounts ( day, account, count ) VALUES ( ?, ?, 0 )' ).bind( day, String( account ) ).run();
	const mine = await db.prepare( 'UPDATE weather_accounts SET count = count + 1 WHERE day = ? AND account = ? AND count < ? RETURNING count' ).bind( day, String( account ), perAccount ).first();
	if ( ! mine ) return false;
	const all = await db.prepare( 'UPDATE weather_days SET count = count + 1 WHERE day = ? AND count < ? RETURNING count' ).bind( day, daily ).first();
	// (Refused by the day's cap: the account's count given back, as nothing was looked up for it.)
	if ( ! all ) await db.prepare( 'UPDATE weather_accounts SET count = count - 1 WHERE day = ? AND account = ? AND count > 0' ).bind( day, String( account ) ).run();
	return !! all;

}

// GET /api/weather?lat=&lon=. `who( context )`: the account asking if it may have the weather (a
// supporter's, or the owner's), else null.
export async function getWeather( context, who, fetch = globalThis.fetch ) {

	const { url, env, now } = context;
	const lat = Number( url.searchParams.get( 'lat' ) );
	const lon = Number( url.searchParams.get( 'lon' ) );
	if ( ! url.searchParams.has( 'lat' ) || ! url.searchParams.has( 'lon' ) || ! Number.isFinite( lat ) || ! Number.isFinite( lon ) || Math.abs( lat ) > 90 || Math.abs( lon ) > 180 ) {

		return json( { error: 'lat and lon are needed, in degrees' }, 400 );

	}

	if ( ! env.DB ) return noContent();
	const account = await who( context );
	if ( ! account ) return noContent();
	const answer = await weatherFor( { env, now, account: account.id ?? account, lat, lon, fetch } );
	return answer ? json( answer, 200, { 'Cache-Control': 'no-store' } ) : noContent();

}
