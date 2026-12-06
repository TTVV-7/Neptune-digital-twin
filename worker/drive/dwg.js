import { HttpError } from '../http.js';
import { currentAccount } from './accounts.js';
import { setting } from './settings.js';

// DWG import for World Drive Build (docs/build.md, "DWG drawings"). The editor and the MCP server read
// DXF (src/dxf.js), not DWG, AutoCAD's closed format, so a DWG is converted to DXF first, by one of
// two providers, whichever is set up:
//
//   - CloudConvert (cloudconvert.com, Lunaweb GmbH), when CLOUDCONVERT_API_KEY is set: one job of
//     three tasks (import/upload, convert dwg to dxf, export/url), the DWG posted to the upload
//     task's form, the job polled with backoff till it's finished or errors, the DXF fetched from the
//     export task's URL, and the job deleted (cloudConvertClient, below);
//   - else AutoCAD itself, in Autodesk's cloud, when APS_CLIENT_ID and APS_CLIENT_SECRET are set:
//     Autodesk Platform Services' Design Automation for AutoCAD (APS, also called the Automation
//     API; apsClient, below, the fallback). Model Derivative has no DXF output for a DWG, so it isn't
//     used. For each DWG not converted before:
//
//   1. a 2-legged OAuth token (client credentials), kept in this Worker instance till a minute
//      before it expires;
//   2. an OSS bucket, transient (Autodesk deletes what's in it after 24 hours), named from the
//      client id, made if it isn't there yet;
//   3. the DWG uploaded to it through OSS's signed S3 upload (GET signeds3upload, PUT to S3, POST
//      signeds3upload to finish), a signed download URL made for it, and a signed upload URL for
//      the DXF that comes back;
//   4. the Activity (ACTIVITY, the AutoCAD engine running SCRIPT on the drawing: open it, DXFOUT
//      as 2018 DXF, quit; no appbundle), made once with its alias (ALIAS), and a new version of it
//      pointed to by the alias whenever its engine or script here changes;
//   5. a WorkItem for it, polled with backoff till it succeeds or fails (at most TIMEOUT_MS); on
//      a failure its report is logged (the end of it) and the person told plainly; the DXF is then
//      fetched from OSS, and both objects deleted.
//
// Whichever converts it, the DXF is kept by the DWG's SHA-256 (in R2 if DWG_CACHE is bound, else
// gzipped in D1 if it's small enough), so the same file is never converted, or billed, twice.
//
// The route: POST /build/app/api/dwg-to-dxf (and /build/api/...; build.js), the DWG's bytes as
// application/octet-stream, signed in (as saving a project is). It answers the DXF's bytes, or JSON
// { error, reason } with reason one of off (not set up: 503), too-big (413), not-dwg (415), busy
// (429: too many at once, today's conversions used up, or the provider's credits or rate limit),
// failed (502: it couldn't be converted), timeout (504), dxf-too-big (502). The MCP server's
// import_underlay converts the same way (convertDwg, from mcp-shapes.js).
//
// Settings:
//   CLOUDCONVERT_API_KEY  secret: a CloudConvert API key (scopes task.read and task.write). Set, it's
//                         the provider, whatever else is set
//   CLOUDCONVERT_CONVERT_OPTIONS  optional: JSON of more options for the convert task (an engine's
//                         DXF version, say), merged into it as given
//   APS_CLIENT_ID, APS_CLIENT_SECRET   secrets: the APS app's (aps.autodesk.com, with the Design
//                         Automation API and the Data Management API on), used when there's no
//                         CloudConvert key. Neither provider set up, DWG import is off (503, and the
//                         editor says how to convert it instead)
//   APS_DA_ENGINE         the AutoCAD engine (ENGINE if unset): see GET /da/us-east/v3/engines
//   APS_DA_NICKNAME       optional: a Design Automation nickname for the app, set if the app has none
//                         yet (it can only be set before anything's made); unset, the app's own
//                         (its client id, or the one it was given)
//   DWG_PER_ACCOUNT_DAILY conversions an account may start a UTC day (20 if unset), DWG_DAILY all
//                         accounts together (200 if unset): each one costs the provider's credits
//                         or Flex tokens. A file converted before costs nothing and isn't counted
//   DWG_CONVERTS          the rate limiter binding: conversions an account may ask for a minute
//   DWG_CACHE             optional R2 bucket binding for the converted DXFs (any size up to
//                         DXF_BYTES); unbound, D1's dwg_cache keeps those that gzip under
//                         D1_CACHE_BYTES, for CACHE_DAYS
//   CLOUDCONVERT_BASE, CLOUDCONVERT_POLL_MS, CLOUDCONVERT_TIMEOUT_MS, APS_BASE, APS_DA_POLL_MS,
//   APS_DA_TIMEOUT_MS     tests only (scripts/test-dwg.mjs, fake-cloudconvert.mjs, fake-aps.mjs):
//                         where the provider is, the first wait between polls and the time allowed
//
// A Worker on the Free plan may make 50 requests of its own (subrequests) for each request it
// answers. With CloudConvert a conversion takes 4 (the job, the upload, the DXF, the job deleted)
// plus its polls; with APS about 12 (fewer once this instance has its token, bucket and Activity)
// plus its polls. So polls are held to CC_MAX_POLLS and MAX_POLLS.

export const DWG_BYTES = 50 * 1024 * 1024;
export const DXF_BYTES = 60 * 1024 * 1024;
const D1_CACHE_BYTES = 1900 * 1000;
const CACHE_DAYS = 30;
const DAY_MS = 24 * 3600 * 1000;
const APS = 'https://developer.api.autodesk.com';
const SCOPES = 'code:all data:write data:read bucket:create bucket:read';
// AutoCAD 2025's engine. A newer one (Autodesk.AutoCAD+25_1, AutoCAD 2026) can be set in APS_DA_ENGINE.
export const ENGINE = 'Autodesk.AutoCAD+25_0';
export const ACTIVITY = 'WorldDriveDwgToDxf';
export const ALIAS = 'live';
// Design Automation's region in its URLs (us-east, the default one).
const DA = '/da/us-east/v3';
// The script accoreconsole runs on the drawing it opened (/i): DXFOUT to result.dxf (the Result
// argument's localName, uploaded when it ends), Version 2018, 16 decimal places, then quit. A space
// or a line end is Enter in a script, so no file name here has a space.
export const SCRIPT = '_.DXFOUT result.dxf _V 2018 16\n_.QUIT _Y\n';
const POLL_MS = 2000;
const POLL_MOST_MS = 15000;
const TIMEOUT_MS = 180000;
const MAX_POLLS = 25;
const REPORT_CHARS = 2000;
const CLOUDCONVERT = 'https://api.cloudconvert.com/v2';
const CC_POLL_MS = 1000;
const CC_POLL_MOST_MS = 8000;
const CC_TIMEOUT_MS = 120000;
const CC_MAX_POLLS = 30;
const CC_MESSAGE_CHARS = 500;
// The job's tasks' names (any names do: they're how the tasks point at each other).
export const CC_TASKS = { upload: 'upload-dwg', convert: 'convert-dwg', export: 'export-dxf' };

// What went wrong, as the route answers it (status, reason) and the person reads it (message).
export class DwgError extends Error {

	constructor( status, reason, message ) {

		super( message );
		this.status = status;
		this.reason = reason;

	}

}

// Which provider converts DWGs: 'cloudconvert' (its key set, whatever else is), 'aps' (both its
// secrets set), or null (DWG import is off).
export function dwgProvider( env ) {

	if ( text( env.CLOUDCONVERT_API_KEY ) ) return 'cloudconvert';
	if ( text( env.APS_CLIENT_ID ) && text( env.APS_CLIENT_SECRET ) ) return 'aps';
	return null;

}

// Whether DWG import is set up (by either provider).
export function dwgOn( env ) {

	return dwgProvider( env ) !== null;

}

// A DWG's first bytes: AC10 and two digits, its version (AC1009 R12 ... AC1032 2018 and on).
export function isDwg( bytes ) {

	return bytes?.length >= 6 && bytes[ 0 ] === 0x41 && bytes[ 1 ] === 0x43 && bytes[ 2 ] === 0x31 && bytes[ 3 ] === 0x30;

}

const text = value => typeof value === 'string' ? value.trim() : '';

// --- the route -------------------------------------------------------------------------------------

// POST dwg-to-dxf (build.js runs it before its JSON-only checks): the DWG's bytes in, the DXF's out.
// application/octet-stream from this site's own pages only: no form or script on another site can
// send that without a CORS preflight, which is never answered.
export async function dwgToDxf( context ) {

	const { request, env, url } = context;
	try {

		if ( request.headers.get( 'Origin' ) !== url.origin ) throw new HttpError( 403, 'Forbidden' );
		if ( ( request.headers.get( 'Content-Type' ) ?? '' ).split( ';' )[ 0 ].trim().toLowerCase() !== 'application/octet-stream' ) throw new HttpError( 415, 'Send the DWG as application/octet-stream' );
		if ( ! dwgOn( env ) ) throw new DwgError( 503, 'off', 'DWG import isn\'t set up yet' );
		const account = await currentAccount( context );
		if ( ! account ) throw new HttpError( 401, 'Sign in first' );
		const bytes = await readDwg( request );
		const name = ( url.searchParams.get( 'name' ) ?? 'drawing.dwg' ).slice( 0, 100 );
		const { dxf, cached } = await convertDwg( context, bytes, { account, name } );
		return new Response( dxf, { headers: { 'Content-Type': 'application/dxf', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'X-Dwg-Cached': cached ? '1' : '0' } } );

	} catch ( err ) {

		if ( err instanceof DwgError ) throw new HttpError( err.status, err.message, { reason: err.reason } );
		throw err;

	}

}

// The body's bytes, refused past DWG_BYTES before all of it's read.
async function readDwg( request ) {

	const tooBig = () => new DwgError( 413, 'too-big', `It's more than ${ DWG_BYTES / 1024 / 1024 } MB, the most a DWG can be here` );
	if ( Number( request.headers.get( 'Content-Length' ) ) > DWG_BYTES ) throw tooBig();
	if ( ! request.body ) throw new DwgError( 415, 'not-dwg', 'That isn\'t a DWG' );
	const bytes = await readAll( request.body, DWG_BYTES, tooBig );
	return bytes;

}

// A stream's bytes, at most `limit` of them (else `tooBig()` is thrown).
async function readAll( body, limit, tooBig ) {

	const reader = body.getReader();
	const chunks = [];
	let size = 0;
	for ( ;; ) {

		const { done, value } = await reader.read();
		if ( done ) break;
		size += value.byteLength;
		if ( size > limit ) {

			await reader.cancel().catch( () => {} );
			throw tooBig();

		}

		chunks.push( value );

	}

	const bytes = new Uint8Array( size );
	let at = 0;
	for ( const chunk of chunks ) {

		bytes.set( chunk, at );
		at += chunk.byteLength;

	}

	return bytes;

}

// --- converting ------------------------------------------------------------------------------------

// A DWG's bytes as a DXF's: { dxf (Uint8Array), cached }. `account` is who asked (for the limits);
// `name` the file's, for the logs. Throws DwgError.
export async function convertDwg( context, bytes, { account, name = 'drawing.dwg', fetch = globalThis.fetch } = {} ) {

	const { env, now = Date.now(), ctx } = context;
	if ( ! dwgOn( env ) ) throw new DwgError( 503, 'off', 'DWG import isn\'t set up yet' );
	if ( bytes.length > DWG_BYTES ) throw new DwgError( 413, 'too-big', `It's more than ${ DWG_BYTES / 1024 / 1024 } MB, the most a DWG can be here` );
	if ( ! isDwg( bytes ) ) throw new DwgError( 415, 'not-dwg', 'That isn\'t a DWG (a DWG starts with AC10)' );
	const sha = await sha256( bytes );
	const hit = await cacheGet( env, sha, now );
	if ( hit ) return { dxf: hit, cached: true };

	if ( env.DWG_CONVERTS && ! ( await env.DWG_CONVERTS.limit( { key: String( account.id ) } ) ).success ) throw new DwgError( 429, 'busy', 'Too many DWGs at once: wait a minute and try again' );
	const refused = await takeConversion( env.DB, now, account.id, setting( env.DWG_PER_ACCOUNT_DAILY, 20 ), setting( env.DWG_DAILY, 200 ) );
	if ( refused ) throw new DwgError( 429, 'busy', refused === 'account' ? 'You\'ve converted today\'s DWGs: more tomorrow (UTC), or save it as DXF in AutoCAD and import that' : 'Today\'s DWG conversions are used up: more tomorrow (UTC), or save it as DXF in AutoCAD and import that' );

	const client = dwgProvider( env ) === 'cloudconvert' ? cloudConvertClient( env, fetch ) : apsClient( env, fetch );
	const dxf = await client.convert( bytes, { sha, name, ctx } );
	await cachePut( env, sha, dxf, now ).catch( err => console.error( 'DWG cache', err?.name, err?.message ) );
	return { dxf, cached: false };

}

async function sha256( bytes ) {

	const hash = new Uint8Array( await crypto.subtle.digest( 'SHA-256', bytes ) );
	return [ ...hash ].map( b => b.toString( 16 ).padStart( 2, '0' ) ).join( '' );

}

// One more conversion today for `account`, if neither its cap nor everyone's is reached: null, or
// 'account' / 'daily' for the cap that refused it. A new day's first count clears the old days'.
async function takeConversion( db, now, account, perAccount, daily ) {

	if ( ! db ) return null;
	const day = new Date( now ).toISOString().slice( 0, 10 );
	const fresh = await db.prepare( 'INSERT OR IGNORE INTO dwg_days ( day, count ) VALUES ( ?, 0 )' ).bind( day ).run();
	if ( fresh.meta?.changes ) {

		await db.batch( [
			db.prepare( 'DELETE FROM dwg_days WHERE day != ?' ).bind( day ),
			db.prepare( 'DELETE FROM dwg_accounts WHERE day != ?' ).bind( day ),
		] );

	}

	await db.prepare( 'INSERT OR IGNORE INTO dwg_accounts ( day, account, count ) VALUES ( ?, ?, 0 )' ).bind( day, String( account ) ).run();
	const mine = await db.prepare( 'UPDATE dwg_accounts SET count = count + 1 WHERE day = ? AND account = ? AND count < ? RETURNING count' ).bind( day, String( account ), perAccount ).first();
	if ( ! mine ) return 'account';
	const all = await db.prepare( 'UPDATE dwg_days SET count = count + 1 WHERE day = ? AND count < ? RETURNING count' ).bind( day, daily ).first();
	if ( all ) return null;
	// (Refused by everyone's cap: the account's count given back, as nothing was converted.)
	await db.prepare( 'UPDATE dwg_accounts SET count = count - 1 WHERE day = ? AND account = ? AND count > 0' ).bind( day, String( account ) ).run();
	return 'daily';

}

// --- the cache -------------------------------------------------------------------------------------

async function cacheGet( env, sha, now ) {

	try {

		if ( env.DWG_CACHE ) {

			const object = await env.DWG_CACHE.get( `dxf/${ sha }.dxf` );
			if ( ! object ) return null;
			if ( object.uploaded && now - object.uploaded.getTime() > CACHE_DAYS * DAY_MS ) {

				await env.DWG_CACHE.delete( `dxf/${ sha }.dxf` );
				return null;

			}

			return new Uint8Array( await object.arrayBuffer() );

		}

		if ( ! env.DB ) return null;
		const row = await env.DB.prepare( 'SELECT dxf FROM dwg_cache WHERE sha256 = ? AND at > ?' ).bind( sha, now - CACHE_DAYS * DAY_MS ).first();
		return row ? await gunzip( new Uint8Array( row.dxf ) ) : null;

	} catch ( err ) {

		console.error( 'DWG cache', err?.name, err?.message );
		return null;

	}

}

async function cachePut( env, sha, dxf, now ) {

	if ( env.DWG_CACHE ) {

		await env.DWG_CACHE.put( `dxf/${ sha }.dxf`, dxf, { httpMetadata: { contentType: 'application/dxf' } } );
		return;

	}

	if ( ! env.DB ) return;
	const packed = await gzip( dxf );
	if ( packed.length > D1_CACHE_BYTES ) return;
	// Old ones go as new ones come, a few at a time.
	await env.DB.batch( [
		env.DB.prepare( 'INSERT INTO dwg_cache ( sha256, dxf, at ) VALUES ( ?, ?, ? ) ON CONFLICT ( sha256 ) DO UPDATE SET dxf = excluded.dxf, at = excluded.at' ).bind( sha, packed, now ),
		env.DB.prepare( 'DELETE FROM dwg_cache WHERE sha256 IN ( SELECT sha256 FROM dwg_cache WHERE at < ? LIMIT 20 )' ).bind( now - CACHE_DAYS * DAY_MS ),
	] );

}

async function gzip( bytes ) {

	return new Uint8Array( await new Response( new Blob( [ bytes ] ).stream().pipeThrough( new CompressionStream( 'gzip' ) ) ).arrayBuffer() );

}

async function gunzip( bytes ) {

	return new Uint8Array( await new Response( new Blob( [ bytes ] ).stream().pipeThrough( new DecompressionStream( 'gzip' ) ) ).arrayBuffer() );

}

// --- CloudConvert ----------------------------------------------------------------------------------

// The job sent to CloudConvert (POST /jobs): upload, convert dwg to dxf (with `options`), export a URL.
export function cloudConvertJob( options = {} ) {

	return {
		tag: 'world-drive-dwg',
		tasks: {
			[ CC_TASKS.upload ]: { operation: 'import/upload' },
			[ CC_TASKS.convert ]: { ...options, operation: 'convert', input: CC_TASKS.upload, input_format: 'dwg', output_format: 'dxf' },
			[ CC_TASKS.export ]: { operation: 'export/url', input: CC_TASKS.convert },
		},
	};

}

// A CloudConvert error code (or a task's message) that says the account's credits, or its plan's
// conversions for the day, are used up.
const outOfCredits = ( code, message = '' ) => /CREDIT|QUOTA|PAYMENT|LIMIT_REACHED|LIMIT_EXCEEDED/i.test( code ?? '' ) || /\bcredits?\b/i.test( message ?? '' );

// The CloudConvert calls behind a small client (base: CLOUDCONVERT_BASE in tests, fake-cloudconvert.mjs).
export function cloudConvertClient( env, fetch = globalThis.fetch ) {

	const base = ( text( env.CLOUDCONVERT_BASE ) || CLOUDCONVERT ).replace( /\/+$/, '' );
	const key = text( env.CLOUDCONVERT_API_KEY );
	const pollMs = setting( env.CLOUDCONVERT_POLL_MS, CC_POLL_MS );
	const timeoutMs = setting( env.CLOUDCONVERT_TIMEOUT_MS, CC_TIMEOUT_MS );
	let options = {};
	try {

		const parsed = JSON.parse( text( env.CLOUDCONVERT_CONVERT_OPTIONS ) || '{}' );
		if ( parsed && typeof parsed === 'object' && ! Array.isArray( parsed ) ) options = parsed;

	} catch {

		console.error( 'DWG: CLOUDCONVERT_CONVERT_OPTIONS isn\'t JSON, so it\'s left out' );

	}

	// A request to CloudConvert: the response, or a CcFailure (its status and error code) for
	// anything not ok and not in `allow`.
	async function call( method, path, { body, auth = true, allow = [] } = {} ) {

		const headers = { Accept: 'application/json' };
		if ( auth ) headers.Authorization = `Bearer ${ key }`;
		let payload;
		if ( body !== undefined ) {

			payload = JSON.stringify( body );
			headers[ 'Content-Type' ] = 'application/json';

		}

		const external = /^https?:/.test( path );
		const where = external ? 'the file URL' : path;
		const res = await fetch( external ? path : base + path, { method, headers, body: payload } ).catch( err => {

			throw new CcFailure( `${ method } ${ where }: ${ err?.message ?? 'no answer' }` );

		} );
		if ( ! res.ok && ! allow.includes( res.status ) ) {

			const said = ( await res.text().catch( () => '' ) ).slice( 0, 300 );
			let code = '';
			try {

				code = String( JSON.parse( said ).code ?? '' );

			} catch {

				// Not JSON.

			}

			throw new CcFailure( `${ method } ${ where } answered ${ res.status }: ${ said }`, res.status, code );

		}

		return res;

	}

	// 1. The job, its tasks waiting for the upload.
	async function createJob() {

		const got = await ( await call( 'POST', '/jobs', { body: cloudConvertJob( options ) } ) ).json();
		if ( ! got?.data?.id ) throw new CcFailure( 'POST /jobs answered no job id' );
		return got.data;

	}

	// 2. The DWG posted to the upload task's form: its parameters, then the file, last (the storage it
	// goes to reads no field after the file).
	async function upload( job, bytes, filename ) {

		const form = job.tasks?.find( t => t.operation === 'import/upload' )?.result?.form;
		if ( ! form?.url ) throw new CcFailure( 'the job\'s upload task had no form' );
		const body = new FormData();
		for ( const [ field, value ] of Object.entries( form.parameters ?? {} ) ) body.append( field, String( value ) );
		body.append( 'file', new Blob( [ bytes ], { type: 'application/octet-stream' } ), filename );
		const res = await fetch( form.url, { method: 'POST', body, redirect: 'manual' } ).catch( err => {

			throw new CcFailure( `the upload: ${ err?.message ?? 'no answer' }` );

		} );
		// (Its storage may answer 200, 201, 204, or a redirect to say it's done.)
		if ( res.status >= 400 ) {

			const said = ( await res.text().catch( () => '' ) ).slice( 0, 300 );
			throw new CcFailure( `the upload answered ${ res.status }: ${ said }`, res.status );

		}

		await res.body?.cancel().catch( () => {} );

	}

	// 3. The job polled with backoff till it's finished or errors: its last state, or status
	// 'timeout' once it's taken longer than timeoutMs (or CC_MAX_POLLS polls).
	async function wait( id ) {

		const started = Date.now();
		let pause = pollMs;
		for ( let polls = 0; ; polls ++ ) {

			if ( Date.now() - started + pause > timeoutMs || polls >= CC_MAX_POLLS ) return { id, status: 'timeout', tasks: [] };
			await new Promise( resolve => setTimeout( resolve, pause ) );
			pause = Math.min( CC_POLL_MOST_MS, Math.round( pause * 1.5 ) );
			const job = ( await ( await call( 'GET', `/jobs/${ encodeURIComponent( id ) }` ) ).json() )?.data;
			if ( job?.status === 'finished' || job?.status === 'error' ) return job;

		}

	}

	// The job deleted, its files with it (CloudConvert deletes them after 24 hours anyway).
	async function remove( id ) {

		await call( 'DELETE', `/jobs/${ encodeURIComponent( id ) }`, { allow: [ 404 ] } ).catch( err => console.error( 'DWG cleanup', err.message ) );

	}

	const trimmed = message => {

		const said = String( message ?? '' ).replace( /\s+/g, ' ' ).trim();
		return said.length > CC_MESSAGE_CHARS ? `${ said.slice( 0, CC_MESSAGE_CHARS ) }...` : said;

	};

	const usedUp = () => new DwgError( 429, 'busy', 'Today\'s DWG conversions are used up (the conversion service\'s allowance): try again tomorrow, or save it as DXF in AutoCAD and import that' );

	// 1 to 3, then 4, the DXF fetched from the export task's URL, and the job deleted: the DWG's bytes
	// in, the DXF's out (Uint8Array). Throws DwgError.
	async function convert( bytes, { sha, name, ctx } ) {

		let jobId = null;
		try {

			const job = await createJob();
			jobId = job.id;
			await upload( job, bytes, `${ sha.slice( 0, 16 ) }.dwg` );
			const done = await wait( job.id );
			if ( done.status !== 'finished' ) {

				// The task that failed (not one that failed only because its input did).
				const task = done.tasks?.find( t => t.status === 'error' && t.code !== 'INPUT_TASK_FAILED' ) ?? done.tasks?.find( t => t.status === 'error' );
				console.error( `DWG ${ name }: CloudConvert job ${ done.id } ended ${ done.status }${ task ? `: task ${ task.name } (${ task.operation }) ${ task.code ?? '' }: ${ trimmed( task.message ) }` : '' }` );
				if ( done.status === 'timeout' ) throw new DwgError( 504, 'timeout', 'The conversion took too long. Try again, or save it as DXF in AutoCAD and import that' );
				if ( task && outOfCredits( task.code, task.message ) ) throw usedUp();
				throw new DwgError( 502, 'failed', 'CloudConvert couldn\'t convert it: it couldn\'t be read as a drawing. Save it as DXF in AutoCAD and import that' );

			}

			const url = done.tasks?.find( t => t.operation === 'export/url' )?.result?.files?.[ 0 ]?.url;
			if ( ! url ) throw new CcFailure( `job ${ done.id } finished with no file to fetch` );
			const res = await call( 'GET', url, { auth: false } );
			const tooBig = () => new DwgError( 502, 'dxf-too-big', `It converted, but as DXF it's more than ${ DXF_BYTES / 1024 / 1024 } MB, too big to import. Purge it and leave out what isn't needed, then try again` );
			if ( Number( res.headers.get( 'content-length' ) ) > DXF_BYTES ) {

				await res.body?.cancel().catch( () => {} );
				throw tooBig();

			}

			return await readAll( res.body, DXF_BYTES, tooBig );

		} catch ( err ) {

			if ( err instanceof DwgError ) throw err;
			console.error( `DWG ${ name }: ${ err?.message }` );
			if ( err instanceof CcFailure ) {

				// 402, or a credits code: the account's credits (or the free plan's day) used up.
				if ( err.status === 402 || outOfCredits( err.code ) ) throw usedUp();
				if ( err.status === 429 ) throw new DwgError( 429, 'busy', 'The conversion service is busy just now: wait a minute and try again' );
				// 401 or 403: the key is wrong, deleted, or lacks a scope.
				if ( err.status === 401 || err.status === 403 ) throw new DwgError( 503, 'off', 'DWG import isn\'t working just now (CloudConvert turned the server\'s key away). Save it as DXF in AutoCAD and import that' );

			}

			throw new DwgError( 502, 'failed', 'CloudConvert didn\'t answer as it should. Try again in a while, or save it as DXF in AutoCAD and import that' );

		} finally {

			if ( jobId ) {

				const cleanUp = remove( jobId );
				if ( ctx?.waitUntil ) ctx.waitUntil( cleanUp );
				else await cleanUp;

			}

		}

	}

	return { createJob, upload, wait, remove, convert };

}

class CcFailure extends Error {

	constructor( message, status = 0, code = '' ) {

		super( message );
		this.status = status;
		this.code = code;

	}

}

// --- APS -------------------------------------------------------------------------------------------

// What this Worker instance knows already, by client id (and nickname wanted): its token { value, until } and whether its
// bucket and Activity are there (`ready`, the engine and script they were made with).
const known = new Map();

// The bucket's name: OSS's are global (3 to 128 of a-z, 0-9, - _ .), so this app's own, from its id.
export function bucketOf( clientId ) {

	return `wd-dwg-${ clientId.toLowerCase().replace( /[^a-z0-9]/g, '' ) }`.slice( 0, 128 );

}

// The Activity's definition for `engine`: what's sent to make it, or a version of it.
export function activityOf( engine ) {

	return {
		commandLine: [ '$(engine.path)\\accoreconsole.exe /i "$(args[HostDwg].path)" /s "$(settings[script].path)"' ],
		parameters: {
			HostDwg: { verb: 'get', description: 'The DWG to convert', required: true, localName: 'input.dwg' },
			Result: { verb: 'put', description: 'The drawing as DXF', required: true, localName: 'result.dxf' },
		},
		engine,
		appbundles: [],
		settings: { script: { value: SCRIPT } },
		description: `World Drive Build: DWG to 2018 DXF (${ engine })`,
	};

}

// The APS calls behind a small client (base: APS_BASE in tests, fake-aps.mjs).
export function apsClient( env, fetch = globalThis.fetch ) {

	const base = text( env.APS_BASE ) || APS;
	const clientId = text( env.APS_CLIENT_ID );
	const secret = text( env.APS_CLIENT_SECRET );
	const engine = text( env.APS_DA_ENGINE ) || ENGINE;
	const wanted = text( env.APS_DA_NICKNAME );
	const pollMs = setting( env.APS_DA_POLL_MS, POLL_MS );
	const timeoutMs = setting( env.APS_DA_TIMEOUT_MS, TIMEOUT_MS );
	const bucket = bucketOf( clientId );
	const mine = known.get( `${ base } ${ clientId } ${ wanted }` ) ?? {};
	known.set( `${ base } ${ clientId } ${ wanted }`, mine );

	// A request to APS: the response, or an ApsFailure for anything not ok and not in `allow`.
	async function call( method, path, { body, headers = {}, auth = true, allow = [] } = {} ) {

		const sent = { ...headers };
		if ( auth ) sent.Authorization = `Bearer ${ await token() }`;
		let payload = body;
		if ( body !== undefined && ! ( body instanceof Uint8Array ) && typeof body !== 'string' ) {

			payload = JSON.stringify( body );
			sent[ 'Content-Type' ] = 'application/json';

		}

		const url = /^https?:/.test( path ) ? path : base + path;
		const res = await fetch( url, { method, headers: sent, body: payload } ).catch( err => {

			throw new ApsFailure( `${ method } ${ path.split( '?' )[ 0 ] }: ${ err?.message ?? 'no answer' }` );

		} );
		if ( ! res.ok && ! allow.includes( res.status ) ) {

			const said = ( await res.text().catch( () => '' ) ).slice( 0, 300 );
			throw new ApsFailure( `${ method } ${ /^https?:/.test( path ) ? 'signed URL' : path.split( '?' )[ 0 ] } answered ${ res.status }: ${ said }`, res.status );

		}

		return res;

	}

	// 1. The token, kept till a minute before it expires.
	async function token() {

		if ( mine.token && mine.token.until > Date.now() ) return mine.token.value;
		const res = await call( 'POST', '/authentication/v2/token', {
			auth: false,
			headers: { Authorization: `Basic ${ btoa( `${ clientId }:${ secret }` ) }`, 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' },
			body: new URLSearchParams( { grant_type: 'client_credentials', scope: SCOPES } ).toString(),
		} );
		const got = await res.json();
		if ( typeof got.access_token !== 'string' ) throw new ApsFailure( 'the token answer had no access_token' );
		mine.token = { value: got.access_token, until: Date.now() + Math.max( 0, ( Number( got.expires_in ) || 0 ) - 60 ) * 1000 };
		return mine.token.value;

	}

	// 2. The bucket, made if it isn't there (409: it is).
	async function ensureBucket() {

		await call( 'POST', '/oss/v2/buckets', { body: { bucketKey: bucket, policyKey: 'transient' }, headers: { 'x-ads-region': 'US' }, allow: [ 409 ] } );

	}

	const objectPath = key => `/oss/v2/buckets/${ encodeURIComponent( bucket ) }/objects/${ encodeURIComponent( key ) }`;

	// 3. Signed S3 upload: a URL to PUT to, and the uploadKey to finish it with.
	async function uploadUrl( key ) {

		const res = await call( 'GET', `${ objectPath( key ) }/signeds3upload?minutesExpiration=60` );
		const got = await res.json();
		if ( ! got.uploadKey || ! got.urls?.[ 0 ] ) throw new ApsFailure( 'signeds3upload answered no URL' );
		return { url: got.urls[ 0 ], uploadKey: got.uploadKey };

	}

	async function finishUpload( key, uploadKey ) {

		await call( 'POST', `${ objectPath( key ) }/signeds3upload`, { body: { uploadKey } } );

	}

	async function upload( key, bytes ) {

		const { url, uploadKey } = await uploadUrl( key );
		await call( 'PUT', url, { auth: false, body: bytes } );
		await finishUpload( key, uploadKey );

	}

	async function downloadUrl( key ) {

		const res = await call( 'GET', `${ objectPath( key ) }/signeds3download?minutesExpiration=60` );
		const got = await res.json();
		if ( ! got.url ) throw new ApsFailure( `signeds3download answered no URL (status ${ got.status })` );
		return got.url;

	}

	async function remove( key ) {

		await call( 'DELETE', objectPath( key ), { allow: [ 404 ] } ).catch( err => console.error( 'DWG cleanup', err.message ) );

	}

	// Design Automation's name for this app: APS_DA_NICKNAME, set if the app hasn't one of its own yet,
	// else whatever it has (its client id if none was ever set).
	async function nickname() {

		if ( mine.nickname ) return mine.nickname;
		const read = async () => {

			const got = await ( await call( 'GET', `${ DA }/forgeapps/me` ) ).json();
			return typeof got === 'string' ? got : got?.nickname ?? clientId;

		};
		let nick = await read();
		if ( wanted && nick !== wanted ) {

			// 409: the app has Activities or the like already, and keeps the nickname it has.
			const res = await call( 'PATCH', `${ DA }/forgeapps/me`, { body: { nickname: wanted }, allow: [ 409 ] } );
			if ( res.ok ) nick = wanted;
			else console.error( `DWG: APS_DA_NICKNAME ${ wanted } can't be set now (the app has things made under ${ nick }); using ${ nick }` );

		}

		mine.nickname = nick;
		return nick;

	}

	// 4. The Activity at ALIAS, as activityOf( engine ) says: made, or a new version of it pointed to.
	async function ensureActivity() {

		const nick = await nickname();
		const want = activityOf( engine );
		const res = await call( 'GET', `${ DA }/activities/${ encodeURIComponent( `${ nick }.${ ACTIVITY }+${ ALIAS }` ) }`, { allow: [ 404 ] } );
		if ( res.ok ) {

			const have = await res.json();
			if ( have.engine === want.engine && have.settings?.script?.value === SCRIPT && JSON.stringify( have.commandLine ) === JSON.stringify( want.commandLine ) ) return nick;

		}

		const made = await call( 'POST', `${ DA }/activities`, { body: { id: ACTIVITY, ...want }, allow: [ 409 ] } );
		const version = made.ok
			? ( await made.json() ).version
			: ( await ( await call( 'POST', `${ DA }/activities/${ ACTIVITY }/versions`, { body: want } ) ).json() ).version;
		const alias = await call( 'POST', `${ DA }/activities/${ ACTIVITY }/aliases`, { body: { id: ALIAS, version }, allow: [ 409 ] } );
		if ( ! alias.ok ) await call( 'PATCH', `${ DA }/activities/${ ACTIVITY }/aliases/${ ALIAS }`, { body: { version } } );
		return nick;

	}

	// The bucket and the Activity, once an instance (again if the engine changes).
	async function setUp() {

		if ( mine.ready === engine ) return mine.nickname;
		await ensureBucket();
		const nick = await ensureActivity();
		mine.ready = engine;
		return nick;

	}

	// 5. The WorkItem, polled till it ends: its last status ({ status, reportUrl, id }).
	async function run( nick, input, output ) {

		const res = await call( 'POST', `${ DA }/workitems`, { body: {
			activityId: `${ nick }.${ ACTIVITY }+${ ALIAS }`,
			arguments: { HostDwg: { url: input, verb: 'get' }, Result: { url: output, verb: 'put' } },
		} } );
		let item = await res.json();
		const started = Date.now();
		let wait = pollMs;
		for ( let polls = 0; item.status === 'pending' || item.status === 'inprogress'; polls ++ ) {

			if ( Date.now() - started + wait > timeoutMs || polls >= MAX_POLLS ) {

				await call( 'DELETE', `${ DA }/workitems/${ encodeURIComponent( item.id ) }`, { allow: [ 404, 409 ] } ).catch( () => {} );
				return { ...item, status: 'timeout' };

			}

			await new Promise( resolve => setTimeout( resolve, wait ) );
			wait = Math.min( POLL_MOST_MS, Math.round( wait * 1.5 ) );
			item = { id: item.id, ...await ( await call( 'GET', `${ DA }/workitems/${ encodeURIComponent( item.id ) }` ) ).json() };

		}

		return item;

	}

	// The end of a failed WorkItem's report, for the logs (never shown to the person: it has paths).
	async function report( url ) {

		if ( ! url ) return '(no report)';
		try {

			const res = await fetch( url );
			const said = await res.text();
			return said.length > REPORT_CHARS ? `...${ said.slice( - REPORT_CHARS ) }` : said;

		} catch {

			return '(the report couldn\'t be fetched)';

		}

	}

	// 1 to 5: the DWG's bytes in, the DXF's out (Uint8Array). Throws DwgError.
	async function convert( bytes, { sha, name, ctx } ) {

		const stem = `${ sha.slice( 0, 16 ) }-${ crypto.randomUUID().slice( 0, 8 ) }`;
		const inKey = `${ stem }.dwg`, outKey = `${ stem }.dxf`;
		let item = null;
		try {

			const nick = await setUp();
			await upload( inKey, bytes );
			const input = await downloadUrl( inKey );
			const output = await uploadUrl( outKey );
			item = await run( nick, input, output.url );
			if ( item.status !== 'success' ) {

				console.error( `DWG ${ name }: WorkItem ${ item.id } ended ${ item.status }. Report: ${ await report( item.reportUrl ) }` );
				if ( item.status === 'timeout' || item.status === 'failedLimitProcessingTime' ) throw new DwgError( 504, 'timeout', 'Autodesk took too long converting it. Try again, or save it as DXF in AutoCAD and import that' );
				throw new DwgError( 502, 'failed', 'Autodesk couldn\'t convert it: AutoCAD couldn\'t open it as a drawing. Save it as DXF in AutoCAD and import that' );

			}

			await finishUpload( outKey, output.uploadKey );
			const res = await call( 'GET', await downloadUrl( outKey ), { auth: false } );
			const tooBig = () => new DwgError( 502, 'dxf-too-big', `It converted, but as DXF it's more than ${ DXF_BYTES / 1024 / 1024 } MB, too big to import. Purge it and leave out what isn't needed, then try again` );
			if ( Number( res.headers.get( 'content-length' ) ) > DXF_BYTES ) {

				await res.body?.cancel().catch( () => {} );
				throw tooBig();

			}

			return await readAll( res.body, DXF_BYTES, tooBig );

		} catch ( err ) {

			if ( err instanceof DwgError ) throw err;
			console.error( `DWG ${ name }: ${ err?.message }` );
			// A 401 or 403 from APS: the secrets are wrong, or the app lacks an API.
			if ( err instanceof ApsFailure && ( err.status === 401 || err.status === 403 ) ) {

				mine.token = null;
				mine.ready = null;
				throw new DwgError( 503, 'off', 'DWG import isn\'t working just now (Autodesk turned the server\'s key away). Save it as DXF in AutoCAD and import that' );

			}

			mine.ready = null;
			throw new DwgError( 502, 'failed', 'Autodesk\'s conversion service didn\'t answer as it should. Try again in a while, or save it as DXF in AutoCAD and import that' );

		} finally {

			const cleanUp = Promise.all( [ remove( inKey ), remove( outKey ) ] );
			if ( ctx?.waitUntil ) ctx.waitUntil( cleanUp );
			else await cleanUp;

		}

	}

	return { token, ensureBucket, upload, uploadUrl, finishUpload, downloadUrl, remove, nickname, ensureActivity, run, convert };

}

class ApsFailure extends Error {

	constructor( message, status = 0 ) {

		super( message );
		this.status = status;

	}

}
