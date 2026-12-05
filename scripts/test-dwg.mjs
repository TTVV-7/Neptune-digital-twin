// npm run test:dwg: DWG import (worker/drive/dwg.js) against a stand-in for Autodesk Platform
// Services on this machine (scripts/fake-aps.mjs), in World Drive's Worker under wrangler dev with
// its migrations applied to a fresh local database. POST /build/app/api/dwg-to-dxf: a DWG converted
// (the token, the transient bucket, the signed S3 upload, the Activity and its alias, the WorkItem
// polled, the DXF fetched and both objects deleted), the same file again from the cache with no
// WorkItem, too big, not a DWG, not signed in, not sent as bytes, a conversion that fails (its report
// in the logs, a plain message), one that takes too long, and an account's day of conversions used
// up; without the APS secrets, 503 "DWG import isn't set up yet". The APS client on its own: a new
// engine makes a new version of the Activity and moves its alias; APS_DA_NICKNAME is set while it
// can be. And the MCP server's import_underlay taking a DWG (base64) the same way.
//
// TEST_DWG_PORT picks the Worker's port (TEST_DWG_OFF_PORT the second's, without the secrets).

import assert from 'node:assert/strict';
import { createHash, randomBytes } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { after, before, describe, test } from 'node:test';
import { CLIENT_ID, makeKey, makeToken, serveKeys, startWorker } from './worker-harness.mjs';
import { FAKE_CLIENT_ID, FAKE_CLIENT_SECRET, startFakeAps } from './fake-aps.mjs';
import { ACTIVITY, ALIAS, DWG_BYTES, ENGINE, SCRIPT, apsClient, bucketOf } from '../worker/drive/dwg.js';
import { parseDxf } from '../src/dxf.js';

const PORT = Number( process.env.TEST_DWG_PORT ) || 7401;
const OFF_PORT = Number( process.env.TEST_DWG_OFF_PORT ) || PORT + 1;
const DXF = readFileSync( join( import.meta.dirname, 'fixtures', 'r2000-site-mm.dxf' ) );
const REDIRECT = 'https://claude.ai/api/mcp/auth_callback';
const PER_ACCOUNT = 3;

let aps;
let server;
let off;
let keys;
let googleKey;

// A made-up DWG: AC1032 (2018 on) and some bytes, different for each `seed`.
const fakeDwg = seed => Buffer.concat( [ Buffer.from( 'AC1032' ), Buffer.alloc( 10 ), Buffer.from( `drawing ${ seed } ${ randomBytes( 8 ).toString( 'hex' ) }` ) ] );

async function convert( worker, bytes, { cookie, type = 'application/octet-stream', origin = worker.base, name = 'site.dwg' } = {} ) {

	const headers = { 'Content-Type': type, Origin: origin, 'CF-Connecting-IP': '198.18.9.1' };
	if ( cookie ) headers.Cookie = cookie;
	const res = await fetch( `${ worker.base }/build/app/api/dwg-to-dxf?name=${ encodeURIComponent( name ) }`, { method: 'POST', headers, body: bytes } );
	const body = Buffer.from( await res.arrayBuffer() );
	let json = null;
	try {

		json = JSON.parse( body.toString( 'utf8' ) );

	} catch {

		// The DXF.

	}

	return { status: res.status, headers: res.headers, body, json };

}

async function signIn( worker, claims ) {

	const res = await fetch( `${ worker.base }/build/api/session`, { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: worker.base }, body: JSON.stringify( { credential: await makeToken( googleKey, claims ) } ) } );
	const token = /^__Host-wd_session=([\w-]{43});/.exec( res.headers.get( 'Set-Cookie' ) ?? '' )?.[ 1 ];
	assert.ok( token, `signed in: ${ res.status }` );
	return `__Host-wd_session=${ token }`;

}

// Until `check()` is true, or a couple of seconds have gone (the Worker deletes OSS's objects after it answers).
async function until( check ) {

	for ( let i = 0; i < 40 && ! check(); i ++ ) await new Promise( resolve => setTimeout( resolve, 50 ) );
	return check();

}

before( async () => {

	aps = await startFakeAps( { dxf: DXF } );
	googleKey = await makeKey( 'dwg-key-1' );
	keys = await serveKeys( [ googleKey.jwk ] );
	const vars = { GOOGLE_CLIENT_ID: CLIENT_ID, GOOGLE_JWKS_URL: keys.url, ADMIN_EMAILS: 'boss@example.com', TEST_CLOCK: 'header', MCP_HOURLY: '200' };
	server = await startWorker( { port: PORT, config: 'wrangler.drive.jsonc', without: [ 'DWG_CONVERTS' ], vars: {
		...vars, APS_CLIENT_ID: FAKE_CLIENT_ID, APS_CLIENT_SECRET: FAKE_CLIENT_SECRET, APS_BASE: aps.base, APS_DA_POLL_MS: '40', APS_DA_TIMEOUT_MS: '1500', DWG_PER_ACCOUNT_DAILY: String( PER_ACCOUNT ),
	} } );
	off = await startWorker( { port: OFF_PORT, config: 'wrangler.drive.jsonc', vars } );

} );

after( async () => {

	server?.stop();
	off?.stop();
	keys?.close();
	await aps?.close();

} );

describe( 'POST dwg-to-dxf', () => {

	let cookie;
	const first = fakeDwg( 'first' );

	before( async () => {

		cookie = await signIn( server, { sub: 'dwg-1', email: 'dana@example.com', name: 'Dana Draws' } );

	} );

	test( 'without the APS secrets: 503, not set up yet', async () => {

		const offCookie = await signIn( off, { sub: 'dwg-off', email: 'olly@example.com' } );
		const res = await convert( off, first, { cookie: offCookie } );
		assert.equal( res.status, 503 );
		assert.deepEqual( res.json, { error: 'DWG import isn\'t set up yet', reason: 'off' } );
		// Signed out too: it's off whoever asks.
		assert.equal( ( await convert( off, first ) ).json.reason, 'off' );
		assert.equal( aps.requests.length, 0 );

	} );

	test( 'refused before Autodesk is asked: signed out, not bytes, another site, not a DWG, too big', async () => {

		assert.equal( ( await convert( server, first ) ).status, 401 );
		assert.equal( ( await convert( server, first, { cookie, type: 'application/json' } ) ).status, 415 );
		assert.equal( ( await convert( server, first, { cookie, type: 'text/plain' } ) ).status, 415 );
		assert.equal( ( await convert( server, first, { cookie, origin: 'https://elsewhere.example' } ) ).status, 403 );
		const notDwg = await convert( server, Buffer.from( '0\nSECTION\n2\nHEADER\n0\nENDSEC\n0\nEOF\n' ), { cookie } );
		assert.equal( notDwg.status, 415 );
		assert.equal( notDwg.json.reason, 'not-dwg' );
		assert.match( notDwg.json.error, /isn't a DWG/ );
		const big = Buffer.alloc( DWG_BYTES + 1 );
		big.write( 'AC1032' );
		const tooBig = await convert( server, big, { cookie } );
		assert.equal( tooBig.status, 413 );
		assert.equal( tooBig.json.reason, 'too-big' );
		assert.match( tooBig.json.error, /more than 50 MB/ );
		const get = await fetch( `${ server.base }/build/app/api/dwg-to-dxf` );
		assert.equal( get.status, 405 );
		assert.equal( aps.requests.length, 0 );

	} );

	test( 'a DWG converted through APS: token, bucket, upload, Activity, WorkItem, DXF, clean-up', async () => {

		const res = await convert( server, first, { cookie } );
		assert.equal( res.status, 200, res.body.toString() );
		assert.equal( res.headers.get( 'content-type' ), 'application/dxf' );
		assert.equal( res.headers.get( 'x-dwg-cached' ), '0' );
		assert.deepEqual( res.body, DXF );
		assert.ok( parseDxf( new Uint8Array( res.body ) ).lines.length );

		const asked = aps.requests.map( r => `${ r.method } ${ r.path.replace( /\/objects\/[^/]+/, '/objects/:key' ).replace( /\/(put|get)\/[\w-]+$/, '/$1/:id' ).replace( /workitems\/\w+/, 'workitems/:id' ) }` );
		const bucket = bucketOf( FAKE_CLIENT_ID );
		assert.deepEqual( asked.slice( 0, 6 ), [
			'POST /authentication/v2/token',
			'POST /oss/v2/buckets',
			'GET /da/us-east/v3/forgeapps/me',
			`GET /da/us-east/v3/activities/${ encodeURIComponent( `${ FAKE_CLIENT_ID }.${ ACTIVITY }+${ ALIAS }` ) }`,
			'POST /da/us-east/v3/activities',
			`POST /da/us-east/v3/activities/${ ACTIVITY }/aliases`,
		] );
		const rest = asked.slice( 6 );
		assert.deepEqual( rest.slice( 0, 6 ), [
			`GET /oss/v2/buckets/${ bucket }/objects/:key/signeds3upload`,
			'PUT /s3/put/:id',
			`POST /oss/v2/buckets/${ bucket }/objects/:key/signeds3upload`,
			`GET /oss/v2/buckets/${ bucket }/objects/:key/signeds3download`,
			`GET /oss/v2/buckets/${ bucket }/objects/:key/signeds3upload`,
			'POST /da/us-east/v3/workitems',
		] );
		assert.ok( rest.includes( 'GET /da/us-east/v3/workitems/:id' ) );
		assert.ok( rest.includes( 'GET /s3/get/:id' ) );
		// Only one token for all of it, sent with every call to APS but the signed URLs'.
		assert.equal( aps.state.tokens, 1 );
		for ( const r of aps.requests.slice( 1 ) ) assert.equal( /^\/(s3|reports)\//.test( r.path ) ? r.auth : /^Bearer fake-token-/.test( r.auth ), /^\/(s3|reports)\//.test( r.path ) ? null : true, r.path );

		assert.deepEqual( aps.buckets.get( bucket ), { policyKey: 'transient', region: 'US' } );
		const [ activity ] = aps.activities.get( ACTIVITY );
		assert.equal( activity.engine, ENGINE );
		assert.deepEqual( activity.appbundles, [] );
		assert.equal( activity.settings.script.value, SCRIPT );
		assert.match( SCRIPT, /^_\.DXFOUT result\.dxf _V 2018 16\n_\.QUIT/ );
		assert.match( activity.commandLine[ 0 ], /accoreconsole\.exe \/i "\$\(args\[HostDwg\]\.path\)" \/s "\$\(settings\[script\]\.path\)"/ );
		assert.equal( activity.parameters.Result.localName, 'result.dxf' );
		const workitem = aps.requests.find( r => r.method === 'POST' && r.path.endsWith( '/workitems' ) ).body;
		assert.equal( workitem.activityId, `${ FAKE_CLIENT_ID }.${ ACTIVITY }+${ ALIAS }` );
		assert.equal( workitem.arguments.HostDwg.verb, 'get' );
		assert.equal( workitem.arguments.Result.verb, 'put' );
		assert.ok( await until( () => aps.objectKeys().length === 0 ), `OSS still holds ${ aps.objectKeys() }` );
		assert.equal( aps.requests.filter( r => r.method === 'DELETE' ).length, 2 );

	} );

	test( 'the same DWG again comes from the cache: no WorkItem, nothing sent to APS', async () => {

		const before = aps.requests.length;
		const res = await convert( server, first, { cookie } );
		assert.equal( res.status, 200 );
		assert.equal( res.headers.get( 'x-dwg-cached' ), '1' );
		assert.deepEqual( res.body, DXF );
		assert.equal( aps.requests.length, before );
		assert.equal( aps.state.workitems, 1 );
		assert.equal( server.d1( 'SELECT COUNT(*) AS n FROM dwg_cache' )[ 0 ].n, 1 );

	} );

	test( 'a conversion that fails: 502 with a plain message, and the report in the logs', async () => {

		aps.state.mode = 'fail';
		const res = await convert( server, fakeDwg( 'broken' ), { cookie, name: 'broken.dwg' } );
		aps.state.mode = 'ok';
		assert.equal( res.status, 502 );
		assert.equal( res.json.reason, 'failed' );
		assert.match( res.json.error, /Autodesk couldn't convert it.*Save it as DXF/ );
		assert.ok( await until( () => /DWG broken\.dwg: WorkItem \w+ ended failedInstructions\. Report: .*Drawing file is not valid/s.test( server.log() ) ), server.log().slice( - 2000 ) );
		assert.ok( await until( () => aps.objectKeys().length === 0 ) );
		// Nothing cached for it.
		assert.equal( server.d1( 'SELECT COUNT(*) AS n FROM dwg_cache' )[ 0 ].n, 1 );

	} );

	test( 'one that takes too long: 504, and its WorkItem cancelled', async () => {

		aps.state.mode = 'hang';
		const res = await convert( server, fakeDwg( 'slow' ), { cookie } );
		aps.state.mode = 'ok';
		assert.equal( res.status, 504 );
		assert.equal( res.json.reason, 'timeout' );
		assert.match( res.json.error, /took too long/ );
		assert.ok( aps.requests.some( r => r.method === 'DELETE' && /\/workitems\//.test( r.path ) ) );

	} );

	test( 'an account\'s day of conversions used up: 429; a file converted before still comes', async () => {

		const used = server.d1( 'SELECT count FROM dwg_accounts' )[ 0 ].count;
		assert.equal( used, PER_ACCOUNT );
		const items = aps.state.workitems;
		const res = await convert( server, fakeDwg( 'one more' ), { cookie } );
		assert.equal( res.status, 429 );
		assert.equal( res.json.reason, 'busy' );
		assert.match( res.json.error, /today's DWGs/ );
		assert.equal( aps.state.workitems, items );
		assert.equal( ( await convert( server, first, { cookie } ) ).status, 200 );
		// Someone else still can.
		const other = await signIn( server, { sub: 'dwg-2', email: 'eve@example.com' } );
		assert.equal( ( await convert( server, fakeDwg( 'eve' ), { cookie: other } ) ).status, 200 );

	} );

} );

describe( 'the APS client on its own', () => {

	test( 'a new engine makes a new version of the Activity and moves its alias; the nickname is set while it can be', async () => {

		const fresh = await startFakeAps( { dxf: DXF } );
		try {

			const env = { APS_BASE: fresh.base, APS_CLIENT_ID: FAKE_CLIENT_ID, APS_CLIENT_SECRET: FAKE_CLIENT_SECRET, APS_DA_NICKNAME: 'worlddrive' };
			assert.equal( await apsClient( env ).ensureActivity(), 'worlddrive' );
			assert.equal( fresh.state.nickname, 'worlddrive' );
			assert.equal( fresh.aliases.get( `${ ACTIVITY }+${ ALIAS }` ), 1 );
			// The same again: nothing made.
			const made = fresh.requests.length;
			await apsClient( env ).ensureActivity();
			assert.equal( fresh.requests.filter( r => r.method !== 'GET' ).length, fresh.requests.slice( 0, made ).filter( r => r.method !== 'GET' ).length );
			// A new engine: version 2, the alias moved to it.
			await apsClient( { ...env, APS_DA_ENGINE: 'Autodesk.AutoCAD+25_1' } ).ensureActivity();
			assert.equal( fresh.activities.get( ACTIVITY ).length, 2 );
			assert.equal( fresh.activities.get( ACTIVITY )[ 1 ].engine, 'Autodesk.AutoCAD+25_1' );
			assert.equal( fresh.aliases.get( `${ ACTIVITY }+${ ALIAS }` ), 2 );
			assert.ok( fresh.requests.some( r => r.method === 'PATCH' && r.path.endsWith( `/aliases/${ ALIAS }` ) ) );
			// Another nickname now can't be set (the app has an Activity): it keeps the one it has.
			const errors = [];
			const log = console.error;
			console.error = ( ...args ) => errors.push( args.join( ' ' ) );
			try {

				assert.equal( await apsClient( { ...env, APS_DA_NICKNAME: 'another' } ).nickname(), 'worlddrive' );

			} finally {

				console.error = log;

			}

			assert.equal( fresh.state.nickname, 'worlddrive' );
			assert.match( errors.join( '\n' ), /APS_DA_NICKNAME another can't be set now .*using worlddrive/ );

		} finally {

			await fresh.close();

		}

	} );

	test( 'wrong secrets: Autodesk turns the token away, and the person is told it isn\'t working', async () => {

		const { convertDwg } = await import( '../worker/drive/dwg.js' );
		const fresh = await startFakeAps( { dxf: DXF } );
		const log = console.error;
		console.error = () => {};
		try {

			const env = { APS_BASE: fresh.base, APS_CLIENT_ID: FAKE_CLIENT_ID, APS_CLIENT_SECRET: 'wrong' };
			await assert.rejects( convertDwg( { env }, new Uint8Array( fakeDwg( 'x' ) ), { account: { id: 1 } } ), err => err.status === 503 && err.reason === 'off' && /isn't working just now/.test( err.message ) );

		} finally {

			console.error = log;
			await fresh.close();

		}

	} );

} );

describe( 'the MCP server\'s import_underlay', () => {

	let tokens;
	let rpcId = 0;
	const b64url = buffer => buffer.toString( 'base64url' );

	async function call( path, { method = 'GET', body, headers = {}, form } = {} ) {

		const sent = { ...headers };
		let payload;
		if ( form ) {

			sent[ 'Content-Type' ] = 'application/x-www-form-urlencoded';
			payload = new URLSearchParams( form ).toString();

		} else if ( body !== undefined ) {

			sent[ 'Content-Type' ] = 'application/json';
			payload = JSON.stringify( body );

		}

		const res = await fetch( server.base + path, { method, headers: sent, body: payload, redirect: 'manual' } );
		const text = await res.text();
		let json = null;
		try {

			json = JSON.parse( text );

		} catch {

			// Not JSON.

		}

		return { status: res.status, headers: res.headers, text, json };

	}

	async function tool( name, args ) {

		const res = await call( '/mcp', { method: 'POST', body: { jsonrpc: '2.0', id: ++ rpcId, method: 'tools/call', params: { name, arguments: args } }, headers: { Authorization: `Bearer ${ tokens.access_token }` } } );
		assert.equal( res.status, 200, res.text );
		const text = res.json.result.content[ 0 ].text;
		let value = text;
		try {

			value = JSON.parse( text );

		} catch {

			// Words.

		}

		return { error: !! res.json.result.isError, text, value };

	}

	before( async () => {

		const cookie = await signIn( server, { sub: 'dwg-boss', email: 'boss@example.com', name: 'The Boss' } );
		const client = ( await call( '/oauth/register', { method: 'POST', body: { redirect_uris: [ REDIRECT ], client_name: 'Claude' } } ) ).json;
		const verifier = b64url( randomBytes( 32 ) );
		const params = { response_type: 'code', client_id: client.client_id, redirect_uri: REDIRECT, code_challenge: b64url( createHash( 'sha256' ).update( verifier ).digest() ), code_challenge_method: 'S256', state: 'xyz', scope: 'build', resource: `${ server.base }/mcp` };
		const allowed = await call( '/oauth/authorize', { method: 'POST', form: { ...params, decision: 'allow' }, headers: { Cookie: cookie, Origin: server.base } } );
		assert.equal( allowed.status, 302, allowed.text );
		const code = new URL( allowed.headers.get( 'Location' ) ).searchParams.get( 'code' );
		tokens = ( await call( '/oauth/token', { method: 'POST', form: { grant_type: 'authorization_code', code, redirect_uri: REDIRECT, client_id: client.client_id, code_verifier: verifier } } ) ).json;
		assert.ok( tokens.access_token );

	} );

	test( 'a DWG (base64) is converted by Autodesk and imported as its DXF', async () => {

		const listed = await call( '/mcp', { method: 'POST', body: { jsonrpc: '2.0', id: ++ rpcId, method: 'tools/list', params: {} }, headers: { Authorization: `Bearer ${ tokens.access_token }` } } );
		const tool_ = listed.json.result.tools.find( t => t.name === 'import_underlay' );
		assert.ok( tool_.inputSchema.properties.dwg );
		assert.match( tool_.description, /\.dwg.*converted to DXF by Autodesk/ );

		const project = ( await tool( 'create_project', { name: 'DWG', blank: true } ) ).value.project_id;
		const items = aps.state.workitems;
		const imported = await tool( 'import_underlay', { project_id: project, dwg: fakeDwg( 'mcp' ).toString( 'base64' ), name: 'plan.dwg', placement: 'site' } );
		assert.equal( imported.error, false, imported.text );
		assert.match( imported.text, /^Imported plan\.dwg \(index 0\) \(converted to DXF by Autodesk\) as a CAD underlay: units mm/ );
		assert.equal( aps.state.workitems, items + 1 );
		const got = ( await tool( 'get_project', { project_id: project } ) ).value;
		assert.equal( got.items[ 0 ].name ?? got.items[ 0 ].underlay?.file, 'plan' );

		assert.match( ( await tool( 'import_underlay', { project_id: project, dwg: Buffer.from( 'not a dwg at all' ).toString( 'base64' ) } ) ).text, /isn't a DWG/ );
		assert.match( ( await tool( 'import_underlay', { project_id: project, dwg: 'x', dxf: 'y' } ) ).text, /one of them/ );

	} );

} );
