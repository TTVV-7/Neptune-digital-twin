// npm run test:build-mcp: World Drive Build's MCP server (worker/drive/mcp.js) and its OAuth
// (worker/drive/oauth.js) in World Drive's Worker under wrangler dev, end to end as Claude uses them:
// /mcp's 401 points to the metadata; the client registers, the person signs in and allows it (only
// Build Pro and the owner can), the code and PKCE verifier become tokens, and every tool lays out a
// project (concrete pours too: footings, walls on them, slabs and columns, with their forms, bars and
// checks in the reply), which then opens in the real editor (/build/app/) in a browser with what was
// placed. And:
// codes are used once, refresh tokens are replaced, signing out everywhere disconnects, a plan that
// lapses stops the tools, the hourly limit holds, and items locked in the editor are reported and
// left alone. view_site's satellite picture is made from a stand-in for Google's Map Tiles API
// (solid-colour tiles), decoded and looked at pixel by pixel: its size, the grid, what's placed
// drawn where it is, the attribution, the cache, the map views it counts, and its errors. And a blank
// site (no map): made with no place, said to be blank, and its view_site drawn here with no request to
// Google and no map view counted.
// TEST_SCREENSHOTS=<dir> keeps the picture.
//
// Needs Playwright with Chromium, and the built site (npm run build:drive; built if missing).

import assert from 'node:assert/strict';
import { createHash, randomBytes } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { join, relative } from 'node:path';
import { after, before, test } from 'node:test';
import { deflateSync } from 'node:zlib';
import { CLIENT_ID, ROOT, makeKey, makeToken, serveKeys, startWorker, stripeSignature } from './worker-harness.mjs';
import * as D from '../src/concrete-design.js';
import * as B from '../src/rebar-design.js';

const require = createRequire( import.meta.url );
const PORT = Number( process.env.TEST_BUILD_MCP_PORT ) || 8784;
// A second Worker with BUILD_SALES 'on' (the last test): TEST_BUILD_MCP_SALES_PORT, else the next port.
const SALES_PORT = Number( process.env.TEST_BUILD_MCP_SALES_PORT ) || PORT + 1;
const DIST = join( ROOT, 'dist-drive', 'build' );
const REDIRECT = 'https://claude.ai/api/mcp/auth_callback';
const WEBHOOK_SECRET = 'whsec_test_mcp';
const BUILD_LINK_ID = 'plink_build0000000000000001';
// Enough for every tool's calls in the tests before the one that runs into it.
const HOURLY = 360;
// Build Pro's map views a month here: view_site's pictures count against them.
const PRO_MONTHLY = 6;
const SCREENSHOTS = process.env.TEST_SCREENSHOTS;
// The stand-in tiles' colour, and the attribution its viewport gives.
const GROUND = [ 40, 110, 50 ];
const COPYRIGHT = 'Imagery ©2026 Test Imagery Co.';

let server;
let keys;
let googleKey;
let upstream;
let tiles;
let client;
let tokens;
let project;
let browser;

const b64url = buffer => buffer.toString( 'base64' ).replace( /\+/g, '-' ).replace( /\//g, '_' ).replace( /=+$/, '' );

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

async function signIn( claims ) {

	const res = await call( '/build/api/session', { method: 'POST', body: { credential: await makeToken( googleKey, claims ) }, headers: { Origin: server.base } } );
	const token = /^__Host-wd_session=([\w-]{43});/.exec( res.headers.get( 'Set-Cookie' ) ?? '' )?.[ 1 ];
	assert.ok( token, res.text );
	return `__Host-wd_session=${ token }`;

}

// The whole of connecting, as Claude does it, for the account signed in with `cookie`: { tokens } or
// the authorize page's answer when it doesn't allow.
async function connect( cookie ) {

	const verifier = b64url( randomBytes( 32 ) );
	const challenge = b64url( createHash( 'sha256' ).update( verifier ).digest() );
	const params = { response_type: 'code', client_id: client.client_id, redirect_uri: REDIRECT, code_challenge: challenge, code_challenge_method: 'S256', state: 'xyz', scope: 'build', resource: `${ server.base }/mcp` };
	const page = await call( `/oauth/authorize?${ new URLSearchParams( params ) }`, { headers: { Cookie: cookie } } );
	if ( ! page.text.includes( 'name="decision" value="allow"' ) ) return { page };
	const allowed = await call( '/oauth/authorize', { method: 'POST', form: { ...params, decision: 'allow' }, headers: { Cookie: cookie, Origin: server.base } } );
	assert.equal( allowed.status, 302, allowed.text );
	const back = new URL( allowed.headers.get( 'Location' ) );
	assert.equal( back.origin + back.pathname, REDIRECT );
	assert.equal( back.searchParams.get( 'state' ), 'xyz' );
	const code = back.searchParams.get( 'code' );
	const exchanged = await call( '/oauth/token', { method: 'POST', form: { grant_type: 'authorization_code', code, redirect_uri: REDIRECT, client_id: client.client_id, code_verifier: verifier } } );
	assert.equal( exchanged.status, 200, exchanged.text );
	return { tokens: exchanged.json, code, verifier };

}

let rpcId = 0;
async function rpc( method, params, token = tokens.access_token ) {

	const res = await call( '/mcp', { method: 'POST', body: { jsonrpc: '2.0', id: ++ rpcId, method, params }, headers: { Authorization: `Bearer ${ token }`, Accept: 'application/json, text/event-stream' } } );
	assert.equal( res.status, 200, res.text );
	return res.json.result;

}

async function tool( name, args, token ) {

	const result = await rpc( 'tools/call', { name, arguments: args }, token );
	const text = result.content[ 0 ].text;
	let value = text;
	try {

		value = JSON.parse( text );

	} catch {

		// Words.

	}

	return { error: !! result.isError, text, value };

}

async function webhook( event ) {

	const body = JSON.stringify( event );
	const res = await call( '/api/stripe/webhook', { method: 'POST', body: event, headers: { 'Stripe-Signature': stripeSignature( body, WEBHOOK_SECRET ) } } );
	assert.equal( res.status, 200, res.text );
	return res;

}

function assetsOf() {

	const files = {};
	const add = path => files[ join( 'build', relative( DIST, path ) ) ] = readFileSync( path );
	const walk = dir => {

		for ( const name of readdirSync( dir ) ) {

			const path = join( dir, name );
			if ( statSync( path ).isDirectory() ) walk( path );
			else add( path );

		}

	};

	add( join( DIST, 'app', 'index.html' ) );
	add( join( DIST, 'app', 'google-maps-logo.svg' ) );
	walk( join( DIST, 'app', 'assets' ) );
	add( join( DIST, 'app', 'library', 'library.json' ) );
	add( join( DIST, 'app', 'library', 'traffic-cone.glb' ) );
	// The geoid (geoid.js), from World Drive's own files, for get_project's map EL.
	files[ join( 'sea', 'egm96.bin' ) ] = readFileSync( join( ROOT, 'drive', 'public', 'sea', 'egm96.bin' ) );
	return files;

}

before( async () => {

	if ( ! existsSync( join( DIST, 'app', 'index.html' ) ) ) {

		const built = spawnSync( process.execPath, [ join( ROOT, 'node_modules', 'vite', 'bin', 'vite.js' ), 'build', '--config', 'vite.drive.config.js', '--logLevel', 'error' ], { cwd: ROOT, encoding: 'utf8' } );
		assert.equal( built.status, 0, built.stderr );

	}

	upstream = createServer( ( req, res ) => {

		res.setHeader( 'Content-Type', 'application/json' );
		res.end( JSON.stringify( [ { lat: '49.2827', lon: '-123.1207', display_name: 'Vancouver City Hall, West 12th Avenue, Vancouver, British Columbia, Canada', type: 'townhall' } ] ) );

	} );
	await new Promise( resolve => upstream.listen( 0, '127.0.0.1', resolve ) );
	tiles = await serveTiles();
	googleKey = await makeKey( 'mcp-test-key-1' );
	keys = await serveKeys( [ googleKey.jwk ] );
	server = await startWorker( { port: PORT, config: 'wrangler.drive.jsonc', vars: workerVars(), assets: assetsOf() } );

} );

// The Worker's settings; `extra` on top (BUILD_SALES, for the last test).
function workerVars( extra = {} ) {

	return {
		GOOGLE_MAPS_API_KEY: 'test-maps-key-not-real',
		GOOGLE_CLIENT_ID: CLIENT_ID,
		GOOGLE_JWKS_URL: keys.url,
		STRIPE_WEBHOOK_SECRET: WEBHOOK_SECRET,
		SUPPORTER_PAYMENT_LINK: 'https://buy.stripe.com/test_pass',
		SUPPORTER_PAYMENT_LINK_ID: '',
		BUILD_PAYMENT_LINK: 'https://buy.stripe.com/test_build',
		BUILD_PAYMENT_LINK_ID: BUILD_LINK_ID,
		ADMIN_EMAILS: 'boss@example.com',
		MCP_HOURLY: String( HOURLY ),
		BUILD_LAYOUT_LIMIT: '2',
		SEARCH_UPSTREAM: `http://127.0.0.1:${ upstream.address().port }/search`,
		MAP_TILES_UPSTREAM: tiles.url,
		BUILD_PRO_MONTHLY: String( PRO_MONTHLY ),
		...extra,
	};

}

after( async () => {

	await browser?.close();
	server?.stop();
	keys?.close();
	upstream?.close();
	tiles?.server.close();

} );

// A stand-in for Google's Map Tiles API: a session, the viewport's attribution, and every 2D tile a
// PNG of one colour. It keeps what it was asked ({ sessions, tiles, requests, keys, referers }), and with
// refuse set turns everything away as Google does a key without the API on.
async function serveTiles() {

	const png = solidPng( 256, 256, GROUND );
	const state = { sessions: 0, tiles: 0, requests: 0, keys: new Set(), referers: new Set(), refuse: false, bodies: [] };
	const server = createServer( ( req, res ) => {

		state.requests ++;
		const url = new URL( req.url, 'http://localhost' );
		state.keys.add( url.searchParams.get( 'key' ) );
		state.referers.add( req.headers.referer );
		if ( state.refuse ) {

			res.writeHead( 403, { 'Content-Type': 'application/json' } );
			return res.end( JSON.stringify( { error: { code: 403, message: 'Map Tiles API has not been used in project 1 before or it is disabled.', status: 'PERMISSION_DENIED' } } ) );

		}

		if ( req.method === 'POST' && url.pathname === '/v1/createSession' ) {

			let body = '';
			req.on( 'data', chunk => body += chunk );
			req.on( 'end', () => {

				state.sessions ++;
				state.bodies.push( JSON.parse( body ) );
				res.writeHead( 200, { 'Content-Type': 'application/json' } );
				res.end( JSON.stringify( { session: 'fake-session', expiry: String( Math.floor( Date.now() / 1000 ) + 14 * 86400 ), tileWidth: 256, tileHeight: 256, imageFormat: 'png' } ) );

			} );
			return;

		}

		if ( url.pathname === '/tile/v1/viewport' && url.searchParams.get( 'session' ) === 'fake-session' ) {

			res.writeHead( 200, { 'Content-Type': 'application/json' } );
			return res.end( JSON.stringify( { copyright: COPYRIGHT, maxZoomRects: [ { maxZoom: 19, north: 90, south: - 90, east: 180, west: - 180 } ] } ) );

		}

		if ( /^\/v1\/2dtiles\/\d+\/\d+\/\d+$/.test( url.pathname ) && url.searchParams.get( 'session' ) === 'fake-session' ) {

			state.tiles ++;
			res.writeHead( 200, { 'Content-Type': 'image/png', 'Cache-Control': 'private, max-age=86400' } );
			return res.end( png );

		}

		res.writeHead( 404 );
		res.end();

	} );
	await new Promise( resolve => server.listen( 0, '127.0.0.1', resolve ) );
	return Object.assign( state, { server, url: `http://127.0.0.1:${ server.address().port }` } );

}

// A PNG of one colour, made here (8-bit RGB, no filtering).
function solidPng( width, height, [ r, g, b ] ) {

	const crcTable = Array.from( { length: 256 }, ( _, n ) => {

		let c = n;
		for ( let k = 0; k < 8; k ++ ) c = c & 1 ? 0xedb88320 ^ ( c >>> 1 ) : c >>> 1;
		return c >>> 0;

	} );
	const crc = bytes => {

		let c = 0xffffffff;
		for ( const byte of bytes ) c = crcTable[ ( c ^ byte ) & 0xff ] ^ ( c >>> 8 );
		return ( c ^ 0xffffffff ) >>> 0;

	};
	const chunk = ( name, body ) => {

		const head = Buffer.alloc( 8 );
		head.writeUInt32BE( body.length, 0 );
		head.write( name, 4, 'latin1' );
		const tail = Buffer.alloc( 4 );
		tail.writeUInt32BE( crc( Buffer.concat( [ head.subarray( 4 ), body ] ) ), 0 );
		return Buffer.concat( [ head, body, tail ] );

	};
	const header = Buffer.alloc( 13 );
	header.writeUInt32BE( width, 0 );
	header.writeUInt32BE( height, 4 );
	header.set( [ 8, 2, 0, 0, 0 ], 8 );
	const row = Buffer.alloc( 1 + width * 3 );
	for ( let x = 0; x < width; x ++ ) row.set( [ r, g, b ], 1 + x * 3 );
	const raw = Buffer.concat( Array.from( { length: height }, () => row ) );
	return Buffer.concat( [ Buffer.from( [ 137, 80, 78, 71, 13, 10, 26, 10 ] ), chunk( 'IHDR', header ), chunk( 'IDAT', deflateSync( raw ) ), chunk( 'IEND', Buffer.alloc( 0 ) ) ] );

}

// view_site's answer, its picture decoded: { error, text, image: { width, height, at( x, y ) }, bytes }.
async function look( args, token ) {

	const result = await rpc( 'tools/call', { name: 'view_site', arguments: args }, token );
	const text = result.content.find( c => c.type === 'text' )?.text ?? '';
	const picture = result.content.find( c => c.type === 'image' );
	if ( result.isError || ! picture ) return { error: !! result.isError, text };
	assert.equal( picture.mimeType, 'image/jpeg' );
	const bytes = Buffer.from( picture.data, 'base64' );
	const sharp = require( 'sharp' );
	const { data, info } = await sharp( bytes ).raw().toBuffer( { resolveWithObject: true } );
	const at = ( x, y ) => [ ...data.subarray( ( y * info.width + x ) * info.channels, ( y * info.width + x ) * info.channels + 3 ) ];
	return { error: false, text, bytes, image: { width: info.width, height: info.height, format: ( await sharp( bytes ).metadata() ).format, at } };

}

const near = ( got, want, by = 40 ) => got.every( ( v, k ) => Math.abs( v - want[ k ] ) <= by );

test( 'without a token, /mcp says where to connect; the metadata says how', async () => {

	const res = await call( '/mcp', { method: 'POST', body: { jsonrpc: '2.0', id: 1, method: 'initialize', params: {} } } );
	assert.equal( res.status, 401 );
	// (Under wrangler dev, /.well-known/ requests reach the Worker addressed to the route's host,
	// worlddrive.app; on the site every address is worlddrive.app's.)
	const meta = await call( '/.well-known/oauth-authorization-server' );
	const site = meta.json.issuer;
	assert.match( site, /^https?:\/\/(127\.0\.0\.1:\d+|worlddrive\.app)$/ );
	assert.match( res.headers.get( 'WWW-Authenticate' ), /^Bearer resource_metadata="https?:\/\/[^/"]+\/\.well-known\/oauth-protected-resource"$/ );
	const resource = await call( '/.well-known/oauth-protected-resource' );
	assert.deepEqual( resource.json.authorization_servers, [ site ] );
	assert.equal( resource.json.resource, `${ site }/mcp` );
	assert.equal( meta.json.token_endpoint, `${ site }/oauth/token` );
	assert.deepEqual( meta.json.code_challenge_methods_supported, [ 'S256' ] );
	assert.equal( ( await call( '/mcp' ) ).status, 405, 'no event stream: POST only' );

} );

test( 'a client registers itself; bad redirects are refused', async () => {

	const bad = await call( '/oauth/register', { method: 'POST', body: { redirect_uris: [ 'http://evil.example/cb' ], client_name: 'x' } } );
	assert.equal( bad.status, 400 );
	const res = await call( '/oauth/register', { method: 'POST', body: { redirect_uris: [ REDIRECT ], client_name: 'Claude <script>' } } );
	assert.equal( res.status, 201, res.text );
	client = res.json;
	assert.match( client.client_id, /^[\w-]{22}$/ );
	assert.equal( client.token_endpoint_auth_method, 'none' );

} );

test( 'the authorize page: sign in first; the free plan can\'t; names are shown safely', async () => {

	const params = new URLSearchParams( { response_type: 'code', client_id: client.client_id, redirect_uri: REDIRECT, code_challenge: 'a'.repeat( 43 ), code_challenge_method: 'S256' } );
	const signedOut = await call( `/oauth/authorize?${ params }` );
	assert.equal( signedOut.status, 200 );
	assert.match( signedOut.text, /Sign in with the Google account/ );
	assert.ok( signedOut.text.includes( 'Claude &lt;script&gt;' ) && ! signedOut.text.includes( 'Claude <script>' ), 'the client\'s name is escaped' );
	const wrongRedirect = await call( `/oauth/authorize?${ new URLSearchParams( { ...Object.fromEntries( params ), redirect_uri: 'https://claude.ai/other' } ) }` );
	assert.match( wrongRedirect.text, /didn&#39;t register/ );
	const free = await signIn( { sub: 'mcp-free', email: 'free@example.com', name: 'Fran Free' } );
	const { page } = await connect( free );
	// BUILD_SALES is unset here (the default): buying Build Pro is hidden, so only the Supporter Pass
	// (World Drive's, sold there) is offered.
	assert.match( page.text, /comes with World Drive&#39;s <strong>Supporter Pass<\/strong>\.|comes with World Drive's <strong>Supporter Pass<\/strong>\./ );
	assert.match( page.text, /<a class="button" href="\/\?pass=build">Get the Supporter Pass<\/a>/ );
	assert.doesNotMatch( page.text, /Build Pro|Upgrade|Subscribe|US\$|\/month|\/year/ );

} );

test( 'Build Pro connects: allowed, the code becomes tokens once, with the right verifier only', async () => {

	const cookie = await signIn( { sub: 'mcp-pro', email: 'pro@example.com', name: 'Pat Pro' } );
	const me = await call( '/build/api/me', { headers: { Cookie: cookie } } );
	await webhook( { id: 'evt_pro', object: 'event', type: 'checkout.session.completed', livemode: false, data: { object: {
		id: 'cs_test_pro', object: 'checkout.session', mode: 'subscription', payment_status: 'paid', amount_total: 500, currency: 'usd',
		client_reference_id: me.json.premium.clientReferenceId, customer_details: { email: 'pro@example.com' }, payment_intent: 'pi_pro', payment_link: BUILD_LINK_ID, subscription: 'sub_pro',
	} } } );
	const plan = await call( '/build/api/me', { headers: { Cookie: cookie } } );
	assert.equal( plan.json.plan.tier, 'pro', plan.text );
	const connected = await connect( cookie );
	assert.ok( connected.tokens, connected.page?.text.slice( -600 ) );
	tokens = connected.tokens;
	assert.equal( tokens.token_type, 'Bearer' );
	assert.equal( tokens.expires_in, 3600 );
	assert.ok( tokens.refresh_token );
	const again = await call( '/oauth/token', { method: 'POST', form: { grant_type: 'authorization_code', code: connected.code, redirect_uri: REDIRECT, client_id: client.client_id, code_verifier: connected.verifier } } );
	assert.equal( again.json.error, 'invalid_grant', 'a code is used once' );

} );

test( 'initialize, tools/list and a notification', async () => {

	const init = await rpc( 'initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'test', version: '1' } } );
	assert.equal( init.protocolVersion, '2025-06-18' );
	assert.equal( init.serverInfo.name, 'world-drive-build' );
	assert.match( init.instructions, /find_site/ );
	assert.match( init.instructions, /view_site/ );
	const { tools } = await rpc( 'tools/list', {} );
	assert.deepEqual( tools.map( t => t.name ), [ 'find_site', 'create_project', 'set_datum', 'list_projects', 'get_project', 'view_site', 'search_library', 'list_sets', 'place_items', 'place_set', 'place_row', 'add_flatten_area', 'add_laydown_area', 'add_stockpile', 'add_trench', 'add_manhole', 'add_concrete', 'add_existing', 'add_embed', 'add_concrete_batch', 'takeoff', 'add_markup', 'add_section', 'move_item', 'transform_items', 'edit_item', 'remove_items', 'set_phases', 'share_project', 'export_ifc', 'cut_existing', 'view_section', 'import_underlay', 'list_layers' ] );
	for ( const t of tools ) assert.equal( t.inputSchema.type, 'object', t.name );
	const note = await call( '/mcp', { method: 'POST', body: { jsonrpc: '2.0', method: 'notifications/initialized' }, headers: { Authorization: `Bearer ${ tokens.access_token }` } } );
	assert.equal( note.status, 202 );

} );

test( 'the tools lay out a site', async () => {

	const site = await tool( 'find_site', { query: 'Vancouver City Hall' } );
	assert.equal( site.value[ 0 ].lat, 49.2827 );
	const made = await tool( 'create_project', { name: 'City hall staging', place: 'Vancouver City Hall', lat: site.value[ 0 ].lat, lon: site.value[ 0 ].lon } );
	assert.equal( made.error, false, made.text );
	project = made.value.project_id;
	assert.match( made.value.editor, /\/build\/app\/\?at=49\.282700%2C-123\.120700&place=Vancouver\+City\+Hall&project=/ );

	// Projects Claude makes keep to the account's limit as the editor's do (BUILD_LAYOUT_LIMIT here 2).
	assert.equal( ( await tool( 'create_project', { name: 'Second', place: 'Vancouver City Hall', lat: 49.2827, lon: - 123.1207 } ) ).error, false );
	assert.match( ( await tool( 'create_project', { name: 'Third', place: 'Vancouver City Hall', lat: 49.2827, lon: - 123.1207 } ) ).text, /That's 2 projects, the most Build Pro saves/ );

	const lib = await tool( 'search_library', { query: 'office trailer' } );
	assert.ok( lib.value.some( i => i.id === 'office-trailer-10x40' && i.size.length > 3 ), lib.text );
	assert.ok( ( await tool( 'search_library', {} ) ).value.categories.Vehicles > 10 );
	assert.ok( ( await tool( 'list_sets', {} ) ).value.some( s => s.id === 'set-site-office' ) );
	// A tower crane stands by its mast, not the middle of its size: Claude is told so.
	assert.match( ( await tool( 'search_library', { query: 'tower crane' } ) ).value.find( i => i.id === 'tower-crane' ).placed, /by its mast.*51 m the way it faces.*16 m behind/ );

	const placed = await tool( 'place_items', { project_id: project, items: [
		{ item: 'office-trailer-10x40', east: 0, north: 20, heading: 180 },
		{ item: 'worker-standing', east: 3, north: 14 },
		{ item: 'traffic-cone', east: 6, north: 10 },
	] } );
	assert.match( placed.text, /Placed 3/ );
	assert.ok( ( await tool( 'place_items', { project_id: project, items: [ { item: 'no-such-thing', east: 0, north: 0 } ] } ) ).error );
	assert.match( ( await tool( 'place_set', { project_id: project, set_id: 'set-lane-closure', east: - 30, north: 0, heading: 90 } ) ).text, /Placed Lane closure/ );
	// A 30.5 m fence line, panels sharing their feet (10 ft apart, not their 3.25 m box), each along
	// the line by its width, what's over split between the ends.
	const row = await tool( 'place_row', { project_id: project, item: 'fence-panel', points: [ [ 10, 0 ], [ 10, 30.5 ] ] } );
	assert.match( row.text, /row of 10 ×/ );
	assert.match( ( await tool( 'add_flatten_area', { project_id: project, east: 0, north: 20, width: 30, length: 20, surface: 'asphalt', fence: 'screened', entrances: 2 } ) ).text, /surfaced with asphalt, fenced \(green privacy screen\) with 2 entrances/ );
	// Graded: falling 3% to its left, edges battered 3 : 1; out-of-range numbers are clamped and
	// unknown grades refused. Without a grade, a new area follows the ground.
	assert.match( ( await tool( 'add_flatten_area', { project_id: project, east: 60, north: 20, width: 40, length: 25, grade: 'slope', fall: 3, toward: 'left', batter: 3 } ) ).text, /surfaced with gravel, falling 3% to the left, edges battered 3 : 1/ );
	assert.match( ( await tool( 'add_flatten_area', { project_id: project, east: 60, north: 60, width: 20, length: 20, grade: 'terraces', steps: 40 } ) ).text, /in 8 terraces/ );
	// Following the ground smoothed over 50 m at most; one best-fit slope through it, capped.
	assert.match( ( await tool( 'add_flatten_area', { project_id: project, east: 120, north: 20, width: 60, length: 40, grade: 'follow', smoothing: 99 } ) ).text, /following the ground \(smoothed over 50 m\)/ );
	assert.match( ( await tool( 'add_flatten_area', { project_id: project, east: 120, north: 80, width: 30, length: 30, grade: 'plane', max_grade: 8 } ) ).text, /on one slope fitted through the ground \(no steeper than 8%\)/ );
	assert.ok( ( await tool( 'add_flatten_area', { project_id: project, east: 60, north: 90, width: 20, length: 20, grade: 'follow', smoothing: 'lots' } ) ).error );
	assert.ok( ( await tool( 'add_flatten_area', { project_id: project, east: 60, north: 90, width: 20, length: 20, grade: 'bumpy' } ) ).error );
	assert.ok( ( await tool( 'add_flatten_area', { project_id: project, east: 60, north: 90, width: 20, length: 20, grade: 'slope', toward: 'uphill' } ) ).error );
	// Under an overpass: keeping what has open space under it, or everything above a height (clamped).
	assert.match( ( await tool( 'add_flatten_area', { project_id: project, east: 200, north: 20, width: 30, length: 20, grade: 'level', keep_overhead: 'auto' } ) ).text, /level, keeping what passes over it with open space under it/ );
	assert.match( ( await tool( 'add_flatten_area', { project_id: project, east: 200, north: 60, width: 30, length: 20, grade: 'level', keep_overhead: 'height', keep_above: 900 } ) ).text, /keeping everything more than 200 m above it/ );
	assert.ok( ( await tool( 'add_flatten_area', { project_id: project, east: 200, north: 90, width: 20, length: 20, keep_overhead: 'some' } ) ).error );
	assert.ok( ( await tool( 'add_flatten_area', { project_id: project, east: 200, north: 90, width: 20, length: 20, keep_overhead: 'height', keep_above: 'high' } ) ).error );
	// Raised or lowered from the ground's height (clamped to ±30 m), or at an exact finished height.
	assert.match( ( await tool( 'add_flatten_area', { project_id: project, east: 260, north: 20, width: 20, length: 20, grade: 'slope', fall: 2, raise: 1.25 } ) ).text, /falling 2% to the front, edges battered 2 : 1, raised 1\.25 m from the ground's height/ );
	assert.match( ( await tool( 'add_flatten_area', { project_id: project, east: 260, north: 60, width: 20, length: 20, grade: 'level', raise: - 99 } ) ).text, /level, lowered 30 m from the ground's height/ );
	assert.match( ( await tool( 'add_flatten_area', { project_id: project, east: 260, north: 100, width: 20, length: 20, grade: 'level', finished_height: 42.5, keep_overhead: 'auto' } ) ).text, /level, finished at 42\.5 m \(as the editor's up\), keeping what passes/ );
	assert.ok( ( await tool( 'add_flatten_area', { project_id: project, east: 260, north: 140, width: 20, length: 20, raise: 'up a bit' } ) ).error );
	// Any shape, by its points: a triangle with its own slopes (graded through them), and an L
	// turned 30° with none (graded as asked). Edges that cross, too few or too many points, or one
	// over 2000 m across are refused.
	assert.match( ( await tool( 'add_flatten_area', { project_id: project, points: [ { east: 300, north: 0, up: 1 }, { east: 330, north: 0, up: - 0.5 }, { east: 310, north: 24 } ] } ) ).text, /Flattened a 3-point area of 360 m² \(30 × 24 m across\), surfaced with gravel, graded through the heights at its points/ );
	assert.match( ( await tool( 'add_flatten_area', { project_id: project, heading: 30, grade: 'level', points: [ { east: 340, north: 0 }, { east: 360, north: 0 }, { east: 360, north: 8 }, { east: 348, north: 8 }, { east: 348, north: 20 }, { east: 340, north: 20 } ] } ) ).text, /a 6-point area of 256 m²/ );
	assert.match( ( await tool( 'add_flatten_area', { project_id: project, points: [ { east: 0, north: 0 }, { east: 10, north: 10 }, { east: 10, north: 0 }, { east: 0, north: 10 } ] } ) ).text, /the edges cross/ );
	assert.ok( ( await tool( 'add_flatten_area', { project_id: project, points: [ { east: 0, north: 0 }, { east: 10, north: 0 } ] } ) ).error );
	assert.ok( ( await tool( 'add_flatten_area', { project_id: project, points: Array.from( { length: 51 }, ( _, i ) => ( { east: 10 * Math.cos( i / 51 * 6.28 ), north: 10 * Math.sin( i / 51 * 6.28 ) } ) ) } ) ).error );
	assert.ok( ( await tool( 'add_flatten_area', { project_id: project, points: [ { east: 0, north: 0 }, { east: 2500, north: 0 }, { east: 0, north: 10 } ] } ) ).error );
	assert.ok( ( await tool( 'add_flatten_area', { project_id: project, points: [ { east: 0, north: 0 }, { east: 10, north: 0 }, { east: 0, north: 10, up: 'high' } ] } ) ).error );
	assert.match( ( await tool( 'add_laydown_area', { project_id: project, east: 25, north: 25, width: 15, length: 10, label: 'Rebar' } ) ).text, /Rebar/ );
	assert.match( ( await tool( 'add_stockpile', { project_id: project, east: 30, north: - 10, material: 'road-base', volume: 80 } ) ).text, /road-base, 80 m³/ );
	// Bigger than the editor makes them is refused, not reported and then drawn smaller.
	assert.match( ( await tool( 'add_stockpile', { project_id: project, east: 30, north: - 10, volume: 50000 } ) ).text, /volume must be a number from 0.5 to 20000/ );
	assert.ok( ( await tool( 'add_stockpile', { project_id: project, east: 30, north: - 10, shape: 'ridge', width: 10, length: 400 } ) ).error );
	// Covered in poly: stored as the editor saves it (no keys at their defaults), with roughly how
	// much in the reply; refused for a weight that isn't one.
	assert.match( ( await tool( 'add_stockpile', { project_id: project, east: 60, north: - 10, volume: 50, poly: true, poly_weights: 'tires' } ) ).text, /gravel, 50 m³, covered in 6 mil poly \(about \d+ m², 1 roll of 20 × 100 ft, held down with tires\)/ );
	assert.match( ( await tool( 'add_stockpile', { project_id: project, east: 60, north: - 10, poly: true, poly_weights: 'bricks' } ) ).text, /poly_weights must be one of sandbags, tires/ );
	assert.ok( ( await tool( 'add_laydown_area', { project_id: project, east: 25, north: 25, width: 1500, length: 10 } ) ).error );

	const got = await tool( 'get_project', { project_id: project } );
	const items = got.value.items;
	const lane = 10; // the lane closure set: arrow board, two flaggers, seven cones
	assert.equal( items.length, 3 + lane + 10 + 15 );
	const piles = items.filter( i => i.item === 'stockpile' );
	assert.deepEqual( piles.map( i => i.params ), [ { shape: 'cone', volume: 80, material: 'road-base' }, { shape: 'cone', volume: 50, material: 'gravel', poly: true, polyWeights: 'tires' } ] );
	const panels = items.filter( i => i.item === 'fence-panel' );
	assert.deepEqual( panels.slice( 0, 2 ).map( i => [ i.east, i.north, i.heading ] ), [ [ 10, 1.53, 270 ], [ 10, 4.58, 270 ] ] );
	assert.deepEqual( items[ 0 ], { index: 0, item: 'office-trailer-10x40', name: items[ 0 ].name, east: 0, north: 20, heading: 180, size: items[ 0 ].size } );
	assert.ok( items.some( i => i.item === 'flatten-zone' && i.params.surface === 'asphalt' && i.params.fence === 'screened' && i.params.gates === 2 && i.params.grade === 'follow' && i.params.batter === 2 ) );
	assert.ok( items.some( i => i.item === 'flatten-zone' && i.params.grade === 'slope' && i.params.fall === 3 && i.params.toward === 'left' && i.params.batter === 3 ) );
	assert.ok( items.some( i => i.item === 'flatten-zone' && i.params.grade === 'terraces' && i.params.steps === 8 ) );
	assert.ok( items.some( i => i.item === 'flatten-zone' && i.params.grade === 'follow' && i.params.smoothing === 50 ) );
	assert.ok( items.some( i => i.item === 'flatten-zone' && i.params.grade === 'plane' && i.params.maxGrade === 8 && i.params.smoothing === undefined ) );
	assert.ok( items.some( i => i.item === 'flatten-zone' && i.params.keep === 'auto' && i.params.height === 0 ) );
	assert.ok( items.some( i => i.item === 'flatten-zone' && i.params.height === 200 && ! ( 'keep' in i.params ) ) );
	assert.ok( items.some( i => i.item === 'flatten-zone' && i.params.raise === 1.25 && ! ( 'finished' in i.params ) ) );
	assert.ok( items.some( i => i.item === 'flatten-zone' && i.params.raise === - 30 ) );
	assert.ok( items.some( i => i.item === 'flatten-zone' && i.params.finished === 42.5 && ! ( 'raise' in i.params ) && i.params.keep === 'auto' ) );
	// The usual smoothing isn't saved, as the editor saves it.
	assert.ok( items.some( i => i.item === 'flatten-zone' && i.params.surface === 'asphalt' && ! ( 'smoothing' in i.params ) ) );
	// The shaped areas: their points as saved (from their middle, as if they faced north) and where
	// they are on the site, as they were given.
	const triangle = items.find( i => i.item === 'flatten-zone' && i.params.points?.length === 3 );
	assert.deepEqual( [ triangle.east, triangle.north, triangle.params.width, triangle.params.length, triangle.params.grade ], [ 315, 12, 30, 24, 'points' ] );
	assert.deepEqual( triangle.params.points, [ [ - 15, - 12, 1 ], [ 15, - 12, - 0.5 ], [ - 5, 12 ] ] );
	assert.deepEqual( triangle.points, [ { east: 300, north: 0, up: 1 }, { east: 330, north: 0, up: - 0.5 }, { east: 310, north: 24 } ] );
	const ell = items.find( i => i.item === 'flatten-zone' && i.params.points?.length === 6 );
	assert.equal( ell.heading, 30 );
	assert.equal( ell.params.grade, undefined, 'level, as saved' );
	ell.points.forEach( ( p, k ) => assert.ok( Math.hypot( p.east - [ 340, 360, 360, 348, 348, 340 ][ k ], p.north - [ 0, 0, 8, 8, 20, 20 ][ k ] ) < 0.03, JSON.stringify( ell.points ) ) );
	// Indexes come with the version they're from: without it, or once the project has been saved
	// since (here by the editor, as when someone moves something), they're refused, not acted on.
	assert.ok( ( await tool( 'move_item', { project_id: project, index: 1, east: 4 } ) ).error );
	const moved = await tool( 'move_item', { project_id: project, version: got.value.version, index: 1, east: 4, heading: 45 } );
	assert.match( moved.text, /Moved .* to 4 m east, 14 m north, facing 45°/ );
	// A change that doesn't renumber gives the new version, and the old indexes still hold.
	const next = Number( moved.text.match( /version (\d+)/ )[ 1 ] );
	assert.match( ( await tool( 'remove_items', { project_id: project, version: got.value.version, indexes: [ 2 ] } ) ).text, /changed since those indexes were read/ );
	assert.match( ( await tool( 'remove_items', { project_id: project, version: next, indexes: [ 2 ] } ) ).text, /Removed 1: Traffic cone/ );
	assert.equal( ( await tool( 'get_project', { project_id: project } ) ).value.items.length, items.length - 1 );
	const before = ( await tool( 'get_project', { project_id: project } ) ).value;
	const proCookie = await signIn( { sub: 'mcp-pro', email: 'pro@example.com', name: 'Pat Pro' } );
	const { data } = ( await call( `/build/api/layouts/${ project }`, { headers: { Cookie: proCookie } } ) ).json;
	const saved = await call( `/build/api/layouts/${ project }`, { method: 'PUT', body: { data: { ...data, items: data.items.reverse() } }, headers: { Cookie: proCookie, Origin: server.base } } );
	assert.equal( saved.status, 200, saved.text );
	assert.match( ( await tool( 'remove_items', { project_id: project, version: before.version, indexes: [ 0 ] } ) ).text, /changed since those indexes were read/ );
	// Something locked in the editor (saved with locked: true) says so in get_project, and isn't
	// moved or removed from here: nothing changes, with a remove of it and something else too.
	// Unlocked again, it moves.
	const lockedData = ( await call( `/build/api/layouts/${ project }`, { headers: { Cookie: proCookie } } ) ).json.data;
	lockedData.items[ 0 ].locked = true;
	assert.equal( ( await call( `/build/api/layouts/${ project }`, { method: 'PUT', body: { data: lockedData }, headers: { Cookie: proCookie, Origin: server.base } } ) ).status, 200 );
	const withLock = ( await tool( 'get_project', { project_id: project } ) ).value;
	assert.equal( withLock.items[ 0 ].locked, true );
	assert.ok( withLock.items.slice( 1 ).every( i => ! ( 'locked' in i ) ) );
	const lockedMove = await tool( 'move_item', { project_id: project, version: withLock.version, index: 0, east: 50 } );
	assert.ok( lockedMove.error );
	assert.match( lockedMove.text, /^Item 0 \(.+\) is locked in the editor; unlock it there first\. Nothing was changed\./ );
	const lockedRemove = await tool( 'remove_items', { project_id: project, version: withLock.version, indexes: [ 1, 0 ] } );
	assert.ok( lockedRemove.error );
	assert.match( lockedRemove.text, /^Item 0 .* is locked in the editor; unlock it there first/ );
	const untouched = ( await tool( 'get_project', { project_id: project } ) ).value;
	assert.equal( untouched.version, withLock.version );
	assert.deepEqual( untouched.items, withLock.items );
	lockedData.items[ 0 ].locked = true;
	lockedData.items[ 1 ].locked = true;
	assert.equal( ( await call( `/build/api/layouts/${ project }`, { method: 'PUT', body: { data: lockedData }, headers: { Cookie: proCookie, Origin: server.base } } ) ).status, 200 );
	const both = ( await tool( 'get_project', { project_id: project } ) ).value;
	assert.match( ( await tool( 'remove_items', { project_id: project, version: both.version, indexes: [ 0, 1, 2 ] } ) ).text, /^Items 0, 1 are locked in the editor; unlock them there first/ );
	delete lockedData.items[ 0 ].locked;
	delete lockedData.items[ 1 ].locked;
	assert.equal( ( await call( `/build/api/layouts/${ project }`, { method: 'PUT', body: { data: lockedData }, headers: { Cookie: proCookie, Origin: server.base } } ) ).status, 200 );
	const unlocked = ( await tool( 'get_project', { project_id: project } ) ).value;
	assert.ok( unlocked.items.every( i => ! ( 'locked' in i ) ) );
	assert.equal( ( await tool( 'move_item', { project_id: project, version: unlocked.version, index: 0, east: unlocked.items[ 0 ].east } ) ).error, false );

	// Drawing layers (the editor's Show panel, cad-layers.js): get_project lists them and says each
	// item's by name; what's on a locked layer isn't moved or removed from here, as a locked item
	// isn't; its layer unlocked, it moves.
	const layered = ( await call( `/build/api/layouts/${ project }`, { headers: { Cookie: proCookie } } ) ).json.data;
	layered.items[ 0 ].layer = 'l1';
	layered.extras = { ...layered.extras, cadLayers: { layers: [ { id: 'l1', name: 'Existing services', colour: '#34d06b', locked: true } ], current: 'l1' } };
	assert.equal( ( await call( `/build/api/layouts/${ project }`, { method: 'PUT', body: { data: layered }, headers: { Cookie: proCookie, Origin: server.base } } ) ).status, 200 );
	const withLayers = ( await tool( 'get_project', { project_id: project } ) ).value;
	assert.deepEqual( withLayers.layers, [ { name: 'Existing services', colour: '#34d06b', locked: true, current: true } ] );
	assert.equal( withLayers.items[ 0 ].layer, 'Existing services' );
	assert.ok( withLayers.items.slice( 1 ).every( i => ! ( 'layer' in i ) ) );
	const layerMove = await tool( 'move_item', { project_id: project, version: withLayers.version, index: 0, east: 50 } );
	assert.ok( layerMove.error );
	assert.match( layerMove.text, /^Item 0 \(.+\) is on the locked layer Existing services; unlock it in the editor's Show panel first\. Nothing was changed\./ );
	assert.ok( ( await tool( 'remove_items', { project_id: project, version: withLayers.version, indexes: [ 0 ] } ) ).error );
	layered.extras.cadLayers.layers[ 0 ].locked = false;
	assert.equal( ( await call( `/build/api/layouts/${ project }`, { method: 'PUT', body: { data: layered }, headers: { Cookie: proCookie, Origin: server.base } } ) ).status, 200 );
	const layerOpen = ( await tool( 'get_project', { project_id: project } ) ).value;
	assert.equal( ( await tool( 'move_item', { project_id: project, version: layerOpen.version, index: 0, east: layerOpen.items[ 0 ].east } ) ).error, false );
	// A library item's category row locked in the Show panel (category:Containers, as layers.js
	// names it): the editor won't select it, so it isn't moved or removed from here either.
	const catalogue = require( '../worker/drive/build-catalog.json' );
	const libraryIndex = layered.items.findIndex( item => ! item.kind && catalogue.items.some( c => c.id === item.library ) );
	assert.ok( libraryIndex >= 0 );
	const category = catalogue.items.find( c => c.id === layered.items[ libraryIndex ].library ).category;
	layered.extras.cadLayers.kindLocks = [ `category:${ category }` ];
	assert.equal( ( await call( `/build/api/layouts/${ project }`, { method: 'PUT', body: { data: layered }, headers: { Cookie: proCookie, Origin: server.base } } ) ).status, 200 );
	const categoryLocked = ( await tool( 'get_project', { project_id: project } ) ).value;
	const categoryMove = await tool( 'move_item', { project_id: project, version: categoryLocked.version, index: libraryIndex, east: 50 } );
	assert.ok( categoryMove.error );
	assert.ok( categoryMove.text.startsWith( `Item ${ libraryIndex } (` ) && categoryMove.text.includes( `) is in ${ category }, locked in the Show panel; unlock it in the editor's Show panel first. Nothing was changed.` ), categoryMove.text );
	assert.ok( ( await tool( 'remove_items', { project_id: project, version: categoryLocked.version, indexes: [ libraryIndex ] } ) ).error );
	assert.equal( ( await tool( 'get_project', { project_id: project } ) ).value.version, categoryLocked.version );
	delete layered.extras.cadLayers.kindLocks;
	delete layered.items[ 0 ].layer;
	delete layered.extras.cadLayers;
	assert.equal( ( await call( `/build/api/layouts/${ project }`, { method: 'PUT', body: { data: layered }, headers: { Cookie: proCookie, Origin: server.base } } ) ).status, 200 );
	assert.ok( ! ( 'layers' in ( await tool( 'get_project', { project_id: project } ) ).value ) );

	// Level 0 on the map (origin-height.js): once the editor has measured the ground at the site
	// point, get_project gives its height over the ellipsoid and the site point's EL the map makes
	// it (less the EGM96 geoid, geoid.js), to help pick a datum.
	const unmeasured = ( await tool( 'get_project', { project_id: project } ) ).value;
	assert.match( unmeasured.level_0, /^the ground at the site point \(the editor sets it/ );
	assert.equal( unmeasured.site_point_el_from_map, undefined );
	const measured = ( await call( `/build/api/layouts/${ project }`, { headers: { Cookie: proCookie } } ) ).json.data;
	measured.extras = { ...measured.extras, origin: { height: - 15.14, lat: unmeasured.lat, lon: unmeasured.lon } };
	assert.equal( ( await call( `/build/api/layouts/${ project }`, { method: 'PUT', body: { data: measured }, headers: { Cookie: proCookie, Origin: server.base } } ) ).status, 200 );
	const fromMap = ( await tool( 'get_project', { project_id: project } ) ).value;
	assert.equal( fromMap.level_0, 'the ground at the site point, -15.14 m over the WGS84 ellipsoid' );
	const geoidTable = new Int8Array( readFileSync( join( ROOT, 'drive', 'public', 'sea', 'egm96.bin' ) ) );
	const { geoidHeight, mapElevation } = await import( '../src/geoid.js' );
	const expectEl = mapElevation( - 15.14, geoidHeight( geoidTable, unmeasured.lat, unmeasured.lon ) );
	assert.deepEqual( { el: fromMap.site_point_el_from_map.el, within_m: fromMap.site_point_el_from_map.within_m }, { el: expectEl, within_m: 2 } );
	assert.match( fromMap.site_point_el_from_map.note, /^Google's ground at the site point over the EGM96 geoid: an estimate\./ );
	delete measured.extras.origin;
	assert.equal( ( await call( `/build/api/layouts/${ project }`, { method: 'PUT', body: { data: measured }, headers: { Cookie: proCookie, Origin: server.base } } ) ).status, 200 );

	// A section line drawn in the editor (A-A): get_project says where it runs and which way it
	// looks, and remove_items takes it away.
	const withSection = ( await call( `/build/api/layouts/${ project }`, { headers: { Cookie: proCookie } } ) ).json.data;
	withSection.items.push( { name: 'Section A-A', kind: 'section', params: { points: [ [ - 20, 0 ], [ 20, 0 ] ], label: 'A' }, east: 10, north: 5, up: null, heading: 0, scale: 1 } );
	assert.equal( ( await call( `/build/api/layouts/${ project }`, { method: 'PUT', body: { data: withSection }, headers: { Cookie: proCookie, Origin: server.base } } ) ).status, 200 );
	const sectioned = ( await tool( 'get_project', { project_id: project } ) ).value;
	const section = sectioned.items.find( i => i.item === 'section' );
	assert.equal( section.section, 'Section A-A from (-10, 5) to (30, 5), looking north' );
	assert.equal( section.length, 40 );
	assert.deepEqual( section.points, [ { east: - 10, north: 5 }, { east: 30, north: 5 } ] );
	assert.match( ( await tool( 'remove_items', { project_id: project, version: sectioned.version, indexes: [ section.index ] } ) ).text, /Section A-A/ );
	assert.ok( ! ( await tool( 'get_project', { project_id: project } ) ).value.items.some( i => i.item === 'section' ) );

	// A barrier loop round a 10 m square: end to end all the way, across the corners rather than
	// short of them or sticking out past them, with what's over left where the loop closes.
	const loop = await tool( 'place_row', { project_id: project, item: 'jersey-barrier', points: [ [ 100, 0 ], [ 110, 0 ], [ 110, 10 ], [ 100, 10 ], [ 100, 0 ] ] } );
	assert.match( loop.text, /row of 12 ×.*gap where the loop closes/, loop.text );
	const barriers = ( await tool( 'get_project', { project_id: project } ) ).value.items.filter( i => i.item === 'jersey-barrier' );
	const ends = barriers.map( b => {

		// Its long side (3.05 m) is across its front, a quarter turn from its heading.
		const h = ( b.heading + 90 ) * Math.PI / 180;
		const [ de, dn ] = [ Math.sin( h ) * 3.05 / 2, Math.cos( h ) * 3.05 / 2 ];
		return [ [ b.east - de, b.north - dn ], [ b.east + de, b.north + dn ] ];

	} );
	for ( const [ a, b ] of ends ) for ( const [ e, n ] of [ a, b ] ) assert.ok( e > 99.98 && e < 110.02 && n > - 0.02 && n < 10.02, `${ e }, ${ n } is outside the square` );
	for ( let i = 1; i < ends.length; i ++ ) assert.ok( Math.hypot( ends[ i ][ 0 ][ 0 ] - ends[ i - 1 ][ 1 ][ 0 ], ends[ i ][ 0 ][ 1 ] - ends[ i - 1 ][ 1 ][ 1 ] ) < 0.03, `a gap before barrier ${ i }` );
	// Markups: a dimension (its length on plan), a height dimension, an arrow and a note, each
	// returned as stored; bad ones are refused, saying why.
	const dimension = await tool( 'add_markup', { project_id: project, kind: 'dimension', points: [ { east: 0, north: 0 }, { east: 24.6, north: 0 } ], offset: 3 } );
	assert.equal( dimension.error, false, dimension.text );
	assert.match( dimension.text, /a dimension of 24\.6 m \(white\)/ );
	const stored = JSON.parse( dimension.text.slice( dimension.text.indexOf( '{' ), dimension.text.lastIndexOf( '}' ) + 1 ) );
	assert.deepEqual( stored, { name: 'Dimension', kind: 'markup', params: { type: 'dimension', points: [ [ - 12.3, 0, 0 ], [ 12.3, 0, 0 ] ], colour: 'white', text: '', offset: 3, vertical: false }, east: 12.3, north: 0, up: null, heading: 0, scale: 1 } );
	assert.match( ( await tool( 'add_markup', { project_id: project, kind: 'dimension', height: true, points: [ { east: 5, north: 5, up: 10 }, { east: 5, north: 5, up: 11.2 } ] } ) ).text, /a height dimension of 1\.2 m/ );
	assert.match( ( await tool( 'add_markup', { project_id: project, kind: 'arrow', points: [ [ 10, 0 ], [ 16, 6 ] ], text: 'Gas main', colour: 'amber' } ) ).text, /an arrow saying "Gas main" \(amber\)/ );
	const note = await tool( 'add_markup', { project_id: project, kind: 'note', points: [ { east: 20, north: 30 } ], text: 'Hazard: open trench', colour: 'red' } );
	assert.match( note.text, /a note saying "Hazard: open trench" \(red\).*"kind":"markup"/ );
	for ( const [ args, why ] of [
		[ { kind: 'hexagon', points: [ { east: 0, north: 0 } ] }, /kind must be one of dimension, arrow, note, line, polyline, arc, circle, rectangle/ ],
		[ { kind: 'circle', points: [ { east: 0, north: 0 } ] }, /a circle takes 2 points/ ],
		[ { kind: 'dimension', points: [ { east: 0, north: 0 } ] }, /a dimension takes 2 points/ ],
		[ { kind: 'note', points: [ { east: 0, north: 0 } ] }, /what the note says/ ],
		[ { kind: 'note', points: [ { east: 'here', north: 0 } ], text: 'x' }, /east must be a number/ ],
		[ { kind: 'note', points: [ { east: 0, north: 0 } ], text: 'x', colour: 'purple' }, /colour must be one of/ ],
		[ { kind: 'note', points: [ { east: 0, north: 0 } ], text: 'x'.repeat( 501 ) }, /at most 500 characters/ ],
		[ { kind: 'dimension', points: [ { east: 3, north: 3 }, { east: 3, north: 3 } ] }, /must be apart/ ],
		[ { kind: 'arrow', points: [ { east: 0, north: 0 }, { east: 0, north: 0 } ], text: 'x' }, /an arrow's points must be apart/ ],
		[ { kind: 'arrow', points: [ { east: 2, north: 2, up: 1 }, { east: 2, north: 2, up: 1 } ], text: 'x' }, /an arrow's points must be apart/ ],
		[ { kind: 'dimension', height: true, points: [ { east: 0, north: 0 }, { east: 1, north: 0 } ] }, /needs up for both points/ ],
		[ { kind: 'dimension', points: [ { east: 0, north: 0, up: 1 }, { east: 1, north: 0 } ] }, /up for every point or for none/ ],
		[ { kind: 'arrow', height: true, points: [ { east: 0, north: 0 }, { east: 1, north: 0 } ] }, /only for a dimension/ ],
		[ { kind: 'dimension', offset: 5000, points: [ { east: 0, north: 0 }, { east: 1, north: 0 } ] }, /offset must be a number/ ],
	] ) {

		const refused = await tool( 'add_markup', { project_id: project, ...args } );
		assert.ok( refused.error, `${ JSON.stringify( args ) } was taken` );
		assert.match( refused.text, why );

	}

	const listed = ( await tool( 'get_project', { project_id: project } ) ).value.items.filter( i => i.item === 'markup' );
	assert.deepEqual( listed.map( i => [ i.name, i.params.type, i.measures ?? null ] ), [ [ 'Dimension', 'dimension', '24.6 m' ], [ 'Height', 'dimension', '1.2 m' ], [ 'Arrow', 'arrow', null ], [ 'Note', 'note', null ] ] );
	// An aligned dimension is listed as it always was: no linear, no ends.
	assert.equal( 'linear' in listed[ 0 ] || 'ends' in listed[ 0 ], false );
	// A linear dimension (DIMLINEAR) with arrows: only the east-west distance of a diagonal pair,
	// stored as the editor keeps it, and listed saying so.
	const linear = await tool( 'add_markup', { project_id: project, kind: 'dimension', measures: 'east-west', ends: 'arrows', points: [ { east: 0, north: 40 }, { east: 8, north: 46 } ], offset: 8 } );
	assert.equal( linear.error, false, linear.text );
	assert.match( linear.text, /a dimension of 8\.0 m east-west with arrows \(white\)/ );
	const kept = JSON.parse( linear.text.slice( linear.text.indexOf( '{' ), linear.text.lastIndexOf( '}' ) + 1 ) );
	assert.deepEqual( kept.params, { type: 'dimension', points: [ [ - 4, - 3, 0 ], [ 4, 3, 0 ] ], colour: 'white', text: '', offset: 8, vertical: false, axis: 'east', ends: 'arrows' } );
	assert.match( ( await tool( 'add_markup', { project_id: project, kind: 'dimension', measures: 'north-south', points: [ { east: 0, north: 40 }, { east: 8, north: 46 } ] } ) ).text, /a dimension of 6\.0 m north-south \(white\)/ );
	for ( const [ args, why ] of [
		[ { kind: 'arrow', measures: 'east-west', text: 'x', points: [ { east: 0, north: 0 }, { east: 1, north: 1 } ] }, /measures: only for a dimension/ ],
		[ { kind: 'dimension', measures: 'up', points: [ { east: 0, north: 0 }, { east: 1, north: 1 } ] }, /measures must be one of aligned, east-west, north-south/ ],
		[ { kind: 'dimension', measures: 'east-west', height: true, points: [ { east: 0, north: 0, up: 0 }, { east: 1, north: 1, up: 2 } ] }, /a height dimension measures height/ ],
		[ { kind: 'dimension', measures: 'north-south', points: [ { east: 0, north: 0 }, { east: 5, north: 0 } ] }, /points must be apart north-south/ ],
		[ { kind: 'note', ends: 'arrows', text: 'x', points: [ { east: 0, north: 0 } ] }, /ends: only for a dimension/ ],
		[ { kind: 'dimension', ends: 'dots', points: [ { east: 0, north: 0 }, { east: 1, north: 1 } ] }, /ends must be one of ticks, arrows/ ],
	] ) {

		const refused = await tool( 'add_markup', { project_id: project, ...args } );
		assert.ok( refused.error, `${ JSON.stringify( args ) } was taken` );
		assert.match( refused.text, why );

	}

	const relisted = ( await tool( 'get_project', { project_id: project } ) ).value.items.filter( i => i.item === 'markup' );
	assert.deepEqual( relisted.slice( 4 ).map( i => [ i.measures, i.linear, i.ends ?? null ] ), [ [ '8.0 m', 'east-west', 'arrows' ], [ '6.0 m', 'north-south', null ] ] );
	// Drafting: a line, a polyline (open, and closed: a polygon with its area), a three-point arc, a
	// circle and a rectangle, each said in words and stored as the editor keeps it (defaults left
	// out); bad ones refused, saying why.
	const drafted = async args => {

		const made = await tool( 'add_markup', { project_id: project, ...args } );
		assert.equal( made.error, false, made.text );
		return { text: made.text, config: JSON.parse( made.text.slice( made.text.indexOf( '{' ), made.text.lastIndexOf( '}' ) + 1 ) ) };

	};
	const line = await drafted( { kind: 'line', points: [ { east: - 40, north: 40 }, { east: - 28, north: 45 } ] } );
	assert.match( line.text, /a line 13\.0 m long \(white\)/ );
	assert.deepEqual( line.config, { name: 'Line', kind: 'markup', params: { type: 'line', points: [ [ - 6, - 2.5, 0 ], [ 6, 2.5, 0 ] ], colour: 'white' }, east: - 34, north: 42.5, up: null, heading: 0, scale: 1 } );
	const open = await drafted( { kind: 'polyline', points: [ [ - 40, 50 ], [ - 30, 50 ], [ - 30, 56 ] ], weight: 'thick', style: 'dashed', colour: 'amber' } );
	assert.match( open.text, /a polyline of 3 points, 16\.0 m long \(thick, dashed\) \(amber\)/ );
	assert.deepEqual( open.config.params, { type: 'polyline', points: [ [ - 5, - 3, 0 ], [ 5, - 3, 0 ], [ 5, 3, 0 ] ], colour: 'amber', weight: 'thick', style: 'dashed' } );
	const polygon = await drafted( { kind: 'polyline', closed: true, label: true, points: [ { east: - 40, north: 60 }, { east: - 30, north: 60 }, { east: - 30, north: 66 }, { east: - 40, north: 66 } ] } );
	assert.match( polygon.text, /a closed polyline of 4 points, 32\.0 m round, 60\.0 m²/ );
	assert.deepEqual( [ polygon.config.name, polygon.config.params.closed, polygon.config.params.label ], [ 'Polyline', true, true ] );
	assert.match( ( await drafted( { kind: 'arc', points: [ [ - 20, 40 ], [ - 15, 45 ], [ - 10, 40 ] ] } ) ).text, /an arc of radius 5\.0 m, 15\.7 m long/ );
	assert.match( ( await drafted( { kind: 'circle', points: [ [ - 20, 60 ], [ - 17, 64 ] ], colour: 'red' } ) ).text, /a circle of radius 5\.0 m, 78\.5 m² \(red\)/ );
	const rectangle = await drafted( { kind: 'rectangle', label: true, weight: 'thin', points: [ { east: - 8, north: 40, up: 1 }, { east: 4, north: 48, up: 1 } ] } );
	assert.match( rectangle.text, /a rectangle 12\.0 × 8\.0 m, 96\.0 m² \(thin\)/ );
	assert.equal( rectangle.config.up, 1 );
	for ( const [ args, why ] of [
		[ { kind: 'polyline', points: [ { east: 0, north: 0 } ] }, /a polyline takes 2 to 1000 points/ ],
		[ { kind: 'arc', points: [ [ 0, 0 ], [ 5, 5 ] ] }, /an arc takes 3 points/ ],
		[ { kind: 'arc', points: [ [ 0, 0 ], [ 5, 5 ], [ 10, 10 ] ] }, /an arc's three points mustn't be in a line/ ],
		[ { kind: 'circle', points: [ [ 0, 0 ], [ 0, 0 ] ] }, /away from its centre/ ],
		[ { kind: 'rectangle', points: [ [ 0, 0 ], [ 10, 0 ] ] }, /apart east-west and north-south/ ],
		[ { kind: 'polyline', points: [ [ 0, 0 ], [ 0, 0 ], [ 5, 5 ] ] }, /next to each other must be apart/ ],
		[ { kind: 'polyline', closed: true, points: [ [ 0, 0 ], [ 5, 5 ] ] }, /3 points or more/ ],
		[ { kind: 'line', closed: true, points: [ [ 0, 0 ], [ 5, 5 ] ] }, /closed: only for a polyline/ ],
		[ { kind: 'line', weight: 'heavy', points: [ [ 0, 0 ], [ 5, 5 ] ] }, /weight must be one of thin, medium, thick/ ],
		[ { kind: 'note', style: 'dashed', text: 'x', points: [ [ 0, 0 ] ] }, /style: only for a line, polyline, arc, circle or rectangle/ ],
		[ { kind: 'dimension', label: true, points: [ [ 0, 0 ], [ 5, 5 ] ] }, /label: only for a line/ ],
	] ) {

		const refused = await tool( 'add_markup', { project_id: project, ...args } );
		assert.ok( refused.error, `${ JSON.stringify( args ) } was taken` );
		assert.match( refused.text, why );

	}

	// get_project lists them with their figures.
	const drafts = ( await tool( 'get_project', { project_id: project } ) ).value.items.filter( i => i.item === 'markup' ).slice( 6 );
	assert.deepEqual( drafts.map( i => [ i.name, i.length, i.area ?? null, i.radius ?? null, i.sides ?? null ] ), [
		[ 'Line', '13.0 m', null, null, null ],
		[ 'Polyline', '16.0 m', null, null, null ],
		[ 'Polyline', '32.0 m', '60.0 m²', null, null ],
		[ 'Arc', '15.7 m', null, '5.0 m', null ],
		[ 'Circle', '31.4 m', '78.5 m²', '5.0 m', null ],
		[ 'Rectangle', '40.0 m', '96.0 m²', null, '12.0 × 8.0 m' ],
	] );
	const shared = await tool( 'share_project', { project_id: project } );
	assert.match( shared.value.share, /\/build\/app\/\?at=49\.282700%2C-123\.120700&place=Vancouver\+City\+Hall&view=[\w-]{22}$/ );
	assert.match( ( await tool( 'list_projects', {} ) ).text, /City hall staging/ );

} );

test( 'add_trench: a trench along points, by depths or levels, its sides, and what\'s refused', async () => {

	const { normaliseTrench, pathPlacement, saveTrench } = await import( '../src/trench-design.js' );
	const stored = async () => {

		const { items } = ( await tool( 'get_project', { project_id: project } ) ).value;
		return items[ items.length - 1 ];

	};
	// An L by depths: 30 m east then 20 m north, out of the way of what view_site looks at.
	const points = [ { east: 30, north: - 50 }, { east: 60, north: - 50 }, { east: 60, north: - 30 } ];
	const dug = await tool( 'add_trench', { project_id: project, points, depth_start: 1.5, depth_end: 2.1 } );
	assert.equal( dug.error, false, dug.text );
	assert.match( dug.text, /^Dug a 50\.0 m trench for 8 in PVC \(213 mm OD\), 0\.85 m wide at the floor, 1\.5 m to the invert at the start and 2\.1 m at the end, sides sloped 1\.5 : 1 for soil C: about \d+ m³ to dig on level ground\./ );
	const placed = pathPlacement( points.map( p => [ p.east, p.north ] ), 0 );
	let item = await stored();
	assert.deepEqual( [ item.item, item.east, item.north, item.heading ], [ 'trench', placed.east, placed.north, 0 ] );
	assert.deepEqual( item.params, saveTrench( normaliseTrench( { points: placed.points, slopeBy: 'soil', depthStart: 1.5, depthEnd: 2.1 } ) ) );
	assert.deepEqual( item.params, { points: [ [ - 15, - 10 ], [ 15, - 10 ], [ 15, 10 ] ], depthStart: 1.5, depthEnd: 2.1, slopeBy: 'soil' } );
	// get_project gives its path back on the site, its length and what's in it.
	assert.deepEqual( item.points, points );
	assert.equal( item.length, 50 );
	assert.equal( item.carries, '8 in PVC (213 mm OD)' );
	assert.equal( item.sides, 'sloped' );
	assert.equal( item.sheeting, undefined );

	// By levels: the start and a grade make the end; a 36 in RCP in a trench box.
	const rcp = await tool( 'add_trench', { project_id: project, points: [ { east: 80, north: - 50 }, { east: 80, north: - 10 } ], material: 'rcp', size: 36, invert_start: - 2, grade: 0.5, sides: 'box' } );
	assert.equal( rcp.error, false, rcp.text );
	assert.match( rcp.text, /40\.0 m trench for 36 in RCP \(1118 mm OD\), 2\.00 m wide at the floor, inverts -2 m at the start and -2\.2 m at the end \(0\.50 %\), in a trench box\./ );
	item = await stored();
	assert.deepEqual( item.params, { points: [ [ 0, - 20 ], [ 0, 20 ] ], material: 'rcp', size: 36, invertBy: 'level', invertStart: - 2, invertEnd: - 2.2, method: 'box' } );
	// A duct bank with vertical sides, and a pipe of its own size.
	assert.match( ( await tool( 'add_trench', { project_id: project, points: [ { east: 90, north: - 50 }, { east: 100, north: - 50 } ], carries: 'duct', duct_width: 0.8, duct_height: 0.6, sides: 'vertical' } ) ).text, /for duct bank 0\.80 × 0\.60 m, 1\.40 m wide at the floor, .*, vertical sides/ );
	assert.deepEqual( ( await stored() ).params, { points: [ [ - 5, 0 ], [ 5, 0 ] ], carries: 'duct', ductWidth: 0.8, ductHeight: 0.6, slope: 0 } );
	assert.match( ( await tool( 'add_trench', { project_id: project, points: [ { east: 90, north: - 40 }, { east: 100, north: - 40 } ], material: 'custom', od: 400, sides: 'stepped', soil: 'A' } ) ).text, /for 400 mm OD pipe, 1\.00 m wide at the floor, .*, stepped \(benched\) sides for soil A/ );

	// Shored (src/trench-shoring.js), well away from what view_site looks at: hydraulic shores with
	// plywood behind the rails, wider by the rails and the plywood, its shoring on level ground said.
	const shores = await tool( 'add_trench', { project_id: project, points: [ { east: 200, north: - 200 }, { east: 230, north: - 200 } ], sides: 'hydraulic', sheeting: 'plywood', soil: 'B', depth_start: 2.85, depth_end: 2.85 } );
	assert.equal( shores.error, false, shores.text );
	assert.match( shores.text, /^Dug a 30\.0 m trench for 8 in PVC \(213 mm OD\), 1\.00 m wide at the floor, 2\.85 m to the invert at the start and 2\.85 m at the end, shored with aluminium hydraulic shores with plywood sheeting in soil B: about \d+ m³ to dig on level ground\. Its shoring on level ground: 13 shores 2\.40 m apart, 39 × 2 in cylinders on 26 rails \(3\.0 m\), 61 plywood sheets; about 860 kg of aluminium and 1\.2 t of sheeting\. A layout from typical sizes and tables/ );
	item = await stored();
	assert.deepEqual( item.params, saveTrench( normaliseTrench( { points: [ [ - 15, 0 ], [ 15, 0 ] ], soil: 'B', method: 'hydraulic', sheeting: 'plywood', depthStart: 2.85, depthEnd: 2.85 } ) ) );
	assert.deepEqual( item.params, { points: [ [ - 15, 0 ], [ 15, 0 ] ], depthStart: 2.85, depthEnd: 2.85, method: 'hydraulic', sheeting: 'plywood', soil: 'B' } );
	assert.equal( item.sides, 'hydraulic shores' );
	assert.equal( item.sheeting, 'plywood' );
	// Slide rail and sheet piles: their bays or sheets said.
	const rail = await tool( 'add_trench', { project_id: project, points: [ { east: 200, north: - 220 }, { east: 220, north: - 220 } ], sides: 'slide-rail', depth_start: 2.85, depth_end: 2.85 } );
	assert.match( rail.text, /, 1\.35 m wide at the floor, .*, shored with slide rail: about \d+ m³ to dig on level ground\. Its shoring on level ground: 5 bays: 8 line posts, 4 corner posts, 10 panels 2\.4 m \+ 10 × 1\.2 m, 2 end panel stacks, 4 roller struts; about \d+ t of steel\./ );
	assert.deepEqual( ( await stored() ).params, { points: [ [ - 10, 0 ], [ 10, 0 ] ], depthStart: 2.85, depthEnd: 2.85, method: 'slide-rail' } );
	assert.equal( ( await stored() ).sides, 'slide rail' );
	const sheets = await tool( 'add_trench', { project_id: project, points: [ { east: 200, north: - 240 }, { east: 230, north: - 240 } ], sides: 'sheet-piles', depth_start: 5.85, depth_end: 5.85 } );
	assert.match( sheets.text, /, 1\.45 m wide at the floor, .*, shored with sheet piles, walers and struts: .*Its shoring on level ground: 106 sheets 10\.0 m long \(50 a wall, 3 across each end\), 4 corner piles, 2 levels: \d+ m of W360 waler, 16 struts; about \d+ t of steel\./ );
	assert.equal( ( await stored() ).sides, 'sheet piles' );
	// What stops it said as a check: a 36 in RCP doesn't fit under hydraulic shores' cylinders.
	const stopped = await tool( 'add_trench', { project_id: project, points: [ { east: 200, north: - 260 }, { east: 230, north: - 260 } ], sides: 'hydraulic', material: 'rcp', size: 36, soil: 'A', depth_start: 2.85, depth_end: 2.85 } );
	assert.equal( stopped.error, false, stopped.text );
	assert.match( stopped.text, /Checks: The 36 in RCP needs 1\.42 m under the lowest cylinder, and hydraulic shores put it no more than 1\.2 m above the floor: a trench box or slide rail\./ );
	// What it warns of said after: vertical shores in the default soil C aren't tabulated.
	const warned = await tool( 'add_trench', { project_id: project, points: [ { east: 200, north: - 280 }, { east: 230, north: - 280 } ], sides: 'hydraulic', depth_start: 2.85, depth_end: 2.85 } );
	assert.equal( warned.error, false, warned.text );
	assert.doesNotMatch( warned.text, /Checks:/ );
	assert.match( warned.text, /\. Warnings: Vertical shores aren't tabulated in soil C: .* \(OSHA 1926 Subpart P App\. D Tables D-1\.3, D-1\.4, for comparison\) A layout from typical sizes/ );

	for ( const [ args, why ] of [
		[ { points: [ { east: 0, north: 0 } ] }, /points: 2 to 50 points/ ],
		[ { points: Array.from( { length: 51 }, ( _, i ) => ( { east: i, north: 0 } ) ) }, /points: 2 to 50 points/ ],
		[ { points: [ { east: - 600, north: 0 }, { east: 600, north: 0 } ] }, /1200 m long, and a trench is at most 1000 m/ ],
		[ { points: [ { east: 0, north: 0 }, { east: 0, north: 0 } ] }, /all in one place/ ],
		[ { points, depth_start: 2, invert_start: 1, invert_end: 0.5 }, /Either depths .* or levels/ ],
		[ { points, invert_end: 0.5 }, /invert_start: the invert at the first point/ ],
		[ { points, invert_start: 1 }, /give invert_end or a grade/ ],
		[ { points, material: 'clay' }, /material must be one of pvc, hdpe, rcp, custom/ ],
		[ { points, sides: 'shored' }, /sides must be one of sloped, stepped, vertical, box, hydraulic, slide-rail, sheet-piles/ ],
		[ { points, sides: 'box', sheeting: 'plywood' }, /sheeting goes behind hydraulic shores' rails: only with sides hydraulic/ ],
		[ { points, sides: 'hydraulic', sheeting: 'osb' }, /sheeting must be one of none, plywood, finform/ ],
		[ { points, material: 'custom' }, /od must be a number from 50 to 3000/ ],
	] ) {

		const refused = await tool( 'add_trench', { project_id: project, ...args } );
		assert.ok( refused.error, `${ JSON.stringify( args ).slice( 0, 80 ) } was taken` );
		assert.match( refused.text, why );

	}

} );

test( 'add_manhole, and trenches joined to manholes', async () => {

	const items = async () => ( await tool( 'get_project', { project_id: project } ) ).value;
	const idsOf = async () => ( await items() ).items.map( i => i.id ?? null );
	const mh = await tool( 'add_manhole', { project_id: project, east: 30, north: - 70 } );
	assert.equal( mh.error, false, mh.text );
	assert.match( mh.text, /^Set MH1 \(1200 mm manhole\), 2\.4 m to its invert, following the ground, in a pit 2\.67 × 2\.67 m at its floor\./ );
	const cb = await tool( 'add_manhole', { project_id: project, east: 60, north: - 70, heading: 90, type: 'catch-basin', rim: 0.25, sides: 'vertical' } );
	assert.match( cb.text, /^Set CB1 \(catch basin\), 1\.2 m to its invert, its rim at 0\.25 m, its invert at -0\.95 m, in a pit 2\.11 × 2\.42 m at its floor\./ );
	assert.match( ( await tool( 'add_manhole', { project_id: project, east: 90, north: - 70, label: 'MH-A', depth: 3.2, clearance: 0.9, sides: 'stepped', soil: 'A' } ) ).text, /^Set MH-A \(1200 mm manhole\), 3\.2 m/ );
	let { items: list, version } = await items();
	const [ m1, c1, m2 ] = list.slice( - 3 );
	assert.deepEqual( [ m1.item, m1.type, m1.label, m1.east, m1.north ], [ 'manhole', 'manhole', 'MH1', 30, - 70 ] );
	assert.deepEqual( m1.params, { type: 'manhole', label: 'MH1', slopeBy: 'soil' } );
	assert.deepEqual( c1.params, { type: 'catch-basin', label: 'CB1', rimBy: 'level', rimLevel: 0.25, slope: 0 } );
	assert.equal( c1.heading, 90 );
	assert.deepEqual( m2.params, { type: 'manhole', label: 'MH-A', depth: 3.2, clearance: 0.9, method: 'bench', soil: 'A' } );
	for ( const [ args, why ] of [
		[ { east: 0, north: 0, type: 'pit' }, /type must be one of manhole, catch-basin, vault, handhole/ ],
		[ { east: 0, north: 0, sides: 'shored' }, /sides must be one of sloped, stepped, vertical, box, slide-rail, sheet-piles, hydraulic/ ],
		[ { east: 0, north: 0, sides: 'sloped', rail_posts: 'corner' }, /rail_posts are a slide rail pit's: only with sides slide-rail/ ],
		[ { east: 0, north: 0, sides: 'slide-rail', rail_posts: 'square' }, /rail_posts must be one of auto, corner, linear/ ],
		[ { east: 0, north: 0, sides: 'box', sheeting: 'finform' }, /sheeting goes behind a hydraulic brace's walers: only with sides hydraulic/ ],
		[ { east: 0, north: 0, depth: 40 }, /depth must be a number from 0\.3 to 12/ ],
	] ) assert.match( ( await tool( 'add_manhole', { project_id: project, ...args } ) ).text, why );

	// get_project says each pit's sides.
	assert.deepEqual( [ m1.pit, c1.pit, m2.pit ], [ 'sloped', 'vertical', 'stepped' ] );
	// Shored pits: saved with the method and only the keys set, the reply giving the shoring.
	const shoredPits = [
		[ { sides: 'box' }, { method: 'box' }, /in a pit 3\.29 × 3\.29 m at its floor, shored with a manhole box: 10 × 10 ft inside, 8 \+ 4 ft high: 8 panels/, 'manhole box' ],
		[ { sides: 'slide-rail', type: 'vault', rail_posts: 'linear' }, { method: 'slide-rail', railPosts: 'linear' }, /shored with slide rail: linear posts and end panels, 8 \+ 4 ft high: .*roller struts/, 'slide rail' ],
		[ { sides: 'sheet-piles', depth: 5 }, { method: 'sheet-piles', depth: 5 }, /shored with sheet piles on a waler frame: \d+ sheets [\d.]+ m long, 4 corner piles, 2 waler frames/, 'sheet piles' ],
		[ { sides: 'hydraulic', sheeting: 'finform', soil: 'A' }, { method: 'hydraulic', soil: 'A', sheeting: 'finform' }, /shored with a hydraulic manhole brace: 3 frames of aluminium walers .* FinForm sheets/, 'hydraulic brace' ],
		[ { sides: 'hydraulic', type: 'vault' }, { method: 'hydraulic' }, /Checks: .*bigger than a manhole brace is made for.* Warnings: Soil C: hydraulic systems there take sheeting/, 'hydraulic brace' ],
		[ { sides: 'box', depth: 8 }, { method: 'box', depth: 8 }, /shored with a manhole box: .* Warnings: 8\.35 m deep, over 6 m: .*\(WorkSafeBC 20\.78, 20\.81\(1\)\(f\)\)/, 'manhole box' ],
	];
	for ( const [ k, [ args, saved, said, pit ] ] of shoredPits.entries() ) {

		const set = await tool( 'add_manhole', { project_id: project, east: 120 + 15 * k, north: - 70, label: `S${ k }`, ...args } );
		assert.equal( set.error, false, set.text );
		assert.match( set.text, said );
		const item = ( await items() ).items.at( - 1 );
		assert.deepEqual( item.params, { type: args.type ?? 'manhole', label: `S${ k }`, ...saved } );
		assert.equal( item.pit, pit );

	}

	const pits = ( await items() ).items.slice( - shoredPits.length );
	assert.equal( pits[ 1 ].rail_posts, 'linear' );
	assert.equal( pits[ 3 ].sheeting, 'finform' );
	assert.equal( pits[ 4 ].sheeting, 'plywood' );
	( { items: list, version } = await items() );

	// A trench from MH1 to CB1: its ends on their middles, ids given them, saved once.
	const joined = await tool( 'add_trench', { project_id: project, version, points: [ { east: 31, north: - 69 }, { east: 45, north: - 75 }, { east: 59, north: - 70.5 } ], from_manhole: m1.index, to_manhole: c1.index, drop_end: 0.3 } );
	assert.equal( joined.error, false, joined.text );
	assert.match( joined.text, /trench for 8 in PVC \(213 mm OD\), 0\.85 m wide at the floor, from MH1 to CB1, its inverts from the manholes, sides sloped/ );
	( { items: list, version } = await items() );
	const trench = list.at( - 1 );
	assert.deepEqual( trench.points.map( p => [ p.east, p.north ] ), [ [ 30, - 70 ], [ 45, - 75 ], [ 60, - 70 ] ] );
	assert.equal( trench.params.endDrop, 0.3 );
	// The ids, as the editor's (i and 8 letters or digits), on the manholes and the trench's ends.
	const ids = await idsOf();
	assert.match( ids[ m1.index ], /^i[a-z0-9]{8}$/ );
	assert.deepEqual( [ trench.params.startManhole, trench.params.endManhole ], [ ids[ m1.index ], ids[ c1.index ] ] );
	// A second trench out of MH1 keeps its id.
	assert.equal( ( await tool( 'add_trench', { project_id: project, version, points: [ { east: 0, north: 0 }, { east: 30, north: - 50 } ], to_manhole: m1.index } ) ).error, false );
	assert.equal( ( await idsOf() )[ m1.index ], ids[ m1.index ] );
	( { version } = await items() );
	for ( const [ args, why ] of [
		[ { from_manhole: m1.index }, /version: the one get_project gave/ ],
		[ { version: 1, from_manhole: m1.index }, /The project has changed since those indexes were read/ ],
		[ { version, from_manhole: 0 }, /item 0 is .*, not a manhole/ ],
		[ { version, to_manhole: 9999 }, /No item 9999/ ],
		[ { version, from_manhole: m1.index, to_manhole: m1.index }, /a trench can't start and end at the same manhole/ ],
		// 1000 m as given, 1001 m once its end is on MH1's middle.
		[ { version, points: [ { east: - 971, north: - 70 }, { east: 29, north: - 70 } ], to_manhole: m1.index }, /1001 m long from manhole to manhole, and a trench is at most 1000 m/ ],
	] ) {

		const refused = await tool( 'add_trench', { project_id: project, points: [ { east: 0, north: - 90 }, { east: 20, north: - 90 } ], ...args } );
		assert.ok( refused.error, `${ JSON.stringify( args ) } was taken` );
		assert.match( refused.text, why );

	}

} );

test( 'add_concrete: footings, walls, slabs and columns with their forms and bars', async () => {

	// On the account's second project, out of the way of the first's.
	const pours = ( await tool( 'list_projects', {} ) ).value.find( p => p.name === 'Second' ).project_id;
	const items = async () => ( await tool( 'get_project', { project_id: pours } ) ).value;
	const saved = async () => ( await items() ).items.at( - 1 );
	// A 20 m strip footing, as the editor's Footing tool places one: its middle the origin, facing north.
	const strip = await tool( 'add_concrete', { project_id: pours, element: 'strip-footing', points: [ { east: - 10, north: 20 }, { east: 10, north: 20 } ] } );
	assert.equal( strip.error, false, strip.text );
	const footing = D.normaliseFooting( { label: 'F1', points: [ [ - 10, 0 ], [ 10, 0 ] ] } );
	const order = D.concreteOrder( D.FOOTING, footing, D.pourShape( D.FOOTING, footing ).volume );
	assert.match( strip.text, new RegExp( `^Placed F1, a 20\\.0 m strip footing, 0\\.60 m wide, 0\\.30 m deep, on the ground under it: 3\\.60 m³ neat \\(4\\.71 yd³\\), order ${ order.order.toFixed( 2 ) } m³ with 5 % waste; 12\\.4 m² \\(133 ft²\\) of form contact\\. Lumber side boards` ) );
	assert.match( strip.text, /Rebar: [\d.]+ kg \([\d,]+ lb\): 15M [\d.]+ kg; the bar list .* is in the editor/ );
	assert.match( strip.text, /A planning aid, not a design/ );
	let item = await saved();
	// A new pour is shown poured (its forms and its concrete), as the editor's tools place one.
	assert.deepEqual( item.params, D.saveFooting( { ...footing, stage: 'poured' } ) );
	assert.deepEqual( [ item.element, item.label, item.east, item.north, item.forms, item.stage ], [ 'strip-footing', 'F1', 0, 20, 'lumber', 'poured' ] );
	assert.deepEqual( item.size, { width: 0.6, depth: 0.3, length: 20 } );
	assert.equal( item.volume, 3.6 );
	assert.equal( item.rebar_kg, B.pourRebar( D.FOOTING, footing, D.pourShape( D.FOOTING, footing ) ).total );
	assert.deepEqual( item.points, [ { east: - 10, north: 20 }, { east: 10, north: 20 } ] );
	let { version, items: list } = await items();
	const f1 = list.length - 1;
	// A wall on it: its level from the footing, dowelled in; the footing given an id.
	const wall = await tool( 'add_concrete', { project_id: pours, version, element: 'wall', points: [ { east: - 9, north: 20 }, { east: 9, north: 20 } ], on: f1, bars: { vertical: { size: '15M', spacing: 0.3 } } } );
	assert.equal( wall.error, false, wall.text );
	assert.match( wall.text, /^Placed W1, a 18\.0 m wall, 0\.20 m thick, 2\.40 m tall, standing on F1 \(dowelled into it\)/ );
	assert.match( wall.text, /Job-built ply forms/i );
	// Its dowels' hooks need more than the 300 mm footing gives: a warning, with what would do.
	assert.match( wall.text, /Warnings: .*The dowels' hooks need 224 mm in the footing and it gives 209/ );
	( { version, items: list } = await items() );
	item = list.at( - 1 );
	assert.equal( item.on, f1 );
	assert.match( list[ f1 ].id, /^i[a-z0-9]{8}$/ );
	assert.deepEqual( item.params, D.saveWall( D.normaliseWall( { label: 'W1', points: [ [ - 9, 0 ], [ 9, 0 ] ], levelBy: 'footing', on: list[ f1 ].id, vertAt: 0.3, stage: 'poured' } ) ) );
	// Refused: a stale version, a wall off its footing, things that don't go with the element, a size
	// in the other code's system.
	for ( const [ args, why ] of [
		[ { element: 'wall', points: [ { east: - 9, north: 20 }, { east: 9, north: 20 } ], on: f1, version: 1 }, /The project has changed since those indexes were read/ ],
		[ { element: 'wall', points: [ { east: - 9, north: 20 }, { east: 9, north: 20 } ], on: f1 }, /version: the one get_project gave/ ],
		[ { element: 'wall', points: [ { east: - 9, north: 21 }, { east: 9, north: 21 } ], on: f1, version }, /on: the wall's path isn't within footing/ ],
		[ { element: 'column', east: 0, north: 20, on: f1, version }, /isn't on pad footing/ ],
		[ { element: 'column', east: 0, north: 0, forms: 'tube' }, /forms must be one of job-built, steel for a square or rectangular column/ ],
		[ { element: 'column', east: 0, north: 0, bars: { size: '#5' } }, /bars\.size must be one of 10M, 15M, 20M, 25M, 30M, 35M, 45M, 55M/ ],
		[ { element: 'wall', points: [ { east: 0, north: 0 }, { east: 5, north: 0 } ], depth: 0.4 }, /depth doesn't go with a wall \(it goes with strip-footing, pad-footing\)/ ],
		[ { element: 'slab', points: [ { east: 0, north: 0 }, { east: 5, north: 5 }, { east: 5, north: 0 }, { east: 0, north: 5 } ] }, /its edges cross/ ],
		[ { element: 'pad-footing', east: 0, north: 0, bars: { vertical: { size: '15M' } } }, /bars\.vertical doesn't go with a pad-footing: its bars take size, spacing, top_spacing/ ],
		[ { element: 'beam', east: 0, north: 0 }, /element must be one of strip-footing, pad-footing, wall, slab, column/ ],
		[ { element: 'wall', points: [ { east: 0, north: 0 }, { east: 5, north: 0 } ], surface: 'D' }, /surface must be one of A-B, C/ ],
		[ { element: 'slab', points: [ { east: 0, north: 0 }, { east: 5, north: 0 }, { east: 5, north: 5 } ], surface: 'C' }, /surface doesn't go with a slab/ ],
	] ) {

		const refused = await tool( 'add_concrete', { project_id: pours, ...args } );
		assert.ok( refused.error, `${ JSON.stringify( args ) } was taken` );
		assert.match( refused.text, why );

	}

	// A hand-set wall 3.6 m tall poured at 2 m/h: over the panels' rating, with the fastest pour.
	const panels = await tool( 'add_concrete', { project_id: pours, element: 'wall', points: [ { east: - 5, north: 40 }, { east: 5, north: 40 } ], height: 3.6, forms: 'hand-set', rate: 2 } );
	assert.equal( panels.error, false, panels.text );
	assert.match( panels.text, /Checks: 63\.7 kPa at 2\.0 m\/h is over the panels' 50 kPa: pour no faster than 1\.5 m\/h/ );
	// A buried wall's class C surface saved with it.
	assert.equal( ( await tool( 'add_concrete', { project_id: pours, element: 'wall', points: [ { east: - 5, north: 45 }, { east: 5, north: 45 } ], surface: 'C' } ) ).error, false );
	assert.equal( ( await saved() ).params.surface, 'C' );
	// A pad, a column on it by ACI, with # bars.
	assert.equal( ( await tool( 'add_concrete', { project_id: pours, element: 'pad-footing', east: 30, north: 20, width: 1.8, length: 1.8, depth: 0.6, bars: { size: '20M', spacing: 0.25 } } ) ).error, false );
	( { version, items: list } = await items() );
	const pad = list.at( - 1 );
	assert.deepEqual( [ pad.element, pad.label, pad.size ], [ 'pad-footing', 'F2', { width: 1.8, length: 1.8, depth: 0.6 } ] );
	assert.deepEqual( pad.params, { label: 'F2', shape: 'pad', width: 1.8, length: 1.8, depth: 0.6, matSize: '20M', matAt: 0.25, stage: 'poured' } );
	const column = await tool( 'add_concrete', { project_id: pours, version, element: 'column', east: 30, north: 20, on: pad.index, code: 'aci', bars: { size: '#9', count: 8, ties: { size: '#3' } } } );
	assert.equal( column.error, false, column.text );
	assert.match( column.text, /^Placed C1, a 15-3\/4 in × 15-3\/4 in column, 3\.00 m tall, standing on F2 \(dowelled into it\)/ );
	assert.match( column.text, /Rebar: [\d.]+ kg .*#9 [\d.]+ kg, #3 [\d.]+ kg/ );
	item = await saved();
	assert.deepEqual( item.params, { label: 'C1', code: 'aci', levelBy: 'footing', on: list[ pad.index ].id ?? ( await items() ).items[ pad.index ].id, barSize: '#9', stage: 'poured' } );
	assert.deepEqual( [ item.element, item.size, item.on, item.code ], [ 'column', { section: 'square', width: 0.4, height: 3 }, pad.index, 'aci' ] );
	// A round one: its diameter, in a tube.
	const round = await tool( 'add_concrete', { project_id: pours, element: 'column', east: 40, north: 20, diameter: 0.6, bars: { ties: { type: 'spiral' } } } );
	assert.match( round.text, /^Placed C2, a 600 mm round column/ );
	assert.match( round.text, /Fibre tube/ );
	assert.deepEqual( ( await saved() ).params, { label: 'C2', section: 'round', width: 0.6, tieType: 'spiral', stage: 'poured' } );
	// A slab on post shores: its shores counted, from flat ground at its level.
	const slab = await tool( 'add_concrete', { project_id: pours, element: 'slab', points: [ { east: - 5, north: 55 }, { east: 5, north: 55 }, { east: 5, north: 65 }, { east: - 5, north: 65 } ] } );
	assert.equal( slab.error, false, slab.text );
	assert.match( slab.text, /^Placed S1, a 100\.0 m² slab, 200 mm thick, its soffit 3 m over the ground: 20\.00 m³ neat/ );
	assert.match( slab.text, /Steel post shores \(its shores from flat ground at its level; the editor takes them from the ground under each\): .*54 steel post shores/ );
	item = await saved();
	assert.deepEqual( item.params, { label: 'S1', points: [ [ - 5, - 5 ], [ 5, - 5 ], [ 5, 5 ], [ - 5, 5 ] ], stage: 'poured' } );
	assert.deepEqual( [ item.element, item.forms, item.size ], [ 'slab', 'post-shores', { thickness: 0.2, area: 100, soffit_height: 3 } ] );
	// view_site draws them: the slab's outline light grey.
	const seen = await look( { project_id: pours, east: 0, north: 40, size: 80 } );
	assert.equal( seen.error, false, seen.text );
	if ( SCREENSHOTS ) writeFileSync( join( SCREENSHOTS, 'view-site-concrete.jpg' ), seen.bytes );
	const px = ( east, north ) => [ Math.floor( east / ( 80 / 768 ) + 384 ), Math.floor( 384 - ( north - 40 ) / ( 80 / 768 ) ) ];
	const edge = seen.image.at( ...px( 0, 65 ) );
	assert.ok( edge.every( v => v > 150 ) && Math.max( ...edge ) - Math.min( ...edge ) < 40, `the slab's edge is ${ edge }` );

} );

test( 'building on existing concrete: status, existing structures, the datum, faces against, epoxied dowels, sections', async () => {

	const pours = ( await tool( 'list_projects', {} ) ).value.find( p => p.name === 'Second' ).project_id;
	const items = async () => ( await tool( 'get_project', { project_id: pours } ) ).value;
	const saved = async () => ( await items() ).items.at( - 1 );
	// 1. An existing pad and a demo column: no forms, bars or order; saved with their status.
	const old = await tool( 'add_concrete', { project_id: pours, element: 'pad-footing', east: 60, north: 100, width: 2, length: 2, depth: 0.5, status: 'existing', label: 'X1' } );
	assert.equal( old.error, false, old.text );
	assert.match( old.text, /^Placed X1, existing pad footing, on the ground under it: 2\.00 m³ in place\. No forms, bars or concrete to order\. Existing concrete/ );
	let item = await saved();
	assert.deepEqual( item.params, { label: 'X1', status: 'existing', shape: 'pad', width: 2, length: 2, depth: 0.5 } );
	assert.deepEqual( [ item.element, item.status, item.volume, 'forms' in item, 'rebar_kg' in item ], [ 'pad-footing', 'existing', 2, false, false ] );
	const demo = await tool( 'add_concrete', { project_id: pours, element: 'column', east: 64, north: 100, width: 0.6, height: 1.2, status: 'demo' } );
	assert.match( demo.text, /^Placed C\d+, to be demolished column, .*0\.43 m³ in place.*To be demolished: about 0\.43 m³ to break out and haul \(about 1\.0 t/ );
	assert.equal( ( await saved() ).status, 'demo' );
	for ( const [ args, why ] of [
		[ { element: 'pad-footing', east: 0, north: 100, status: 'existing', forms: 'ply' }, /forms: existing concrete has no forms, bars or pour; leave it out/ ],
		[ { element: 'wall', points: [ { east: 0, north: 100 }, { east: 4, north: 100 } ], status: 'demo', bars: { curtains: 1 } }, /bars: demo concrete has no forms/ ],
		[ { element: 'wall', points: [ { east: 0, north: 100 }, { east: 4, north: 100 } ], status: 'old' }, /status must be one of new, existing, demo/ ],
	] ) {

		const refused = await tool( 'add_concrete', { project_id: pours, ...args } );
		assert.ok( refused.error, `${ JSON.stringify( args ) } was taken` );
		assert.match( refused.text, why );

	}

	// 2. An existing L-shaped foundation by its corners, between its bottom and top; a demo pedestal
	// as a rectangle turned 30°.
	const L = [ [ 70, 100 ], [ 76, 100 ], [ 76, 102 ], [ 72, 102 ], [ 72, 105 ], [ 70, 105 ] ];
	const foundation = await tool( 'add_existing', { project_id: pours, points: L.map( ( [ east, north ] ) => ( { east, north } ) ), bottom: - 1.2, top: - 0.2 } );
	assert.equal( foundation.error, false, foundation.text );
	assert.match( foundation.text, /^Placed E1 \(index \d+\), an existing structure, 6 corners, 18\.00 m² on plan, its bottom at -1\.200 m, its top at -0\.200 m: 18\.00 m³\./ );
	item = await saved();
	assert.deepEqual( item.params, { label: 'E1', points: [ [ - 3, - 2.5 ], [ 3, - 2.5 ], [ 3, - 0.5 ], [ - 1, - 0.5 ], [ - 1, 2.5 ], [ - 3, 2.5 ] ], levelBy: 'level', bottom: - 1.2 } );
	assert.deepEqual( [ item.element, item.label, item.status, item.area, item.height, item.volume, item.bottom, item.top ], [ 'existing-structure', 'E1', 'existing', 18, 1, 18, - 1.2, - 0.2 ] );
	assert.deepEqual( item.points, L.map( ( [ east, north ] ) => ( { east, north } ) ) );
	const pedestal = await tool( 'add_existing', { project_id: pours, east: 80, north: 100, width: 0.8, length: 1.2, heading: 30, height: 0.9, status: 'demo', label: 'Ped' } );
	assert.match( pedestal.text, /^Placed Ped .*to be demolished.*on the ground under it, 0\.90 m tall: 0\.86 m³\. To be demolished: about 0\.86 m³ to break out/ );
	item = await saved();
	assert.deepEqual( [ item.status, item.heading, item.params.height ], [ 'demo', 30, 0.9 ] );
	for ( const [ args, why ] of [
		[ { points: [ { east: 0, north: 0 }, { east: 5, north: 5 }, { east: 5, north: 0 }, { east: 0, north: 5 } ] }, /its edges cross/ ],
		[ { east: 0, north: 0, width: 1 }, /points \(its outline\), or east, north, width and length/ ],
		[ { east: 0, north: 0, width: 1, length: 1, top: 3 }, /top needs bottom or height/ ],
		[ { east: 0, north: 0, width: 1, length: 1, status: 'gone' }, /status must be existing or demo/ ],
		[ { east: 0, north: 0, width: 1, length: 1, bottom: - 1, top: 150 }, /top is 151 m over bottom: an existing structure is 100 m tall at the most/ ],
	] ) {

		const refused = await tool( 'add_existing', { project_id: pours, ...args } );
		assert.ok( refused.error, `${ JSON.stringify( args ) } was taken` );
		assert.match( refused.text, why );

	}

	// 3. The datum: refused as an EL until one's set; then levels given and taken as EL.
	assert.match( ( await tool( 'add_existing', { project_id: pours, east: 0, north: 0, width: 1, length: 1, bottom_el: 1 } ) ).text, /bottom_el: the project has no datum \(set_datum first\)/ );
	const datum = await tool( 'set_datum', { project_id: pours, el: 2.618 } );
	assert.equal( datum.error, false, datum.text );
	assert.match( datum.text, /Datum set: site point = EL 2\.618/ );
	// Past the range: refused, the datum kept (not cleared).
	const far = await tool( 'set_datum', { project_id: pours, el: 12000 } );
	assert.equal( far.error, true );
	assert.match( far.text, /el \(the site point's EL, m\) must be a number from -9000 to 9000/ );
	let listed = await items();
	assert.deepEqual( listed.datum, { site_point_el: 2.618 } );
	const e1 = listed.items.findIndex( i => i.label === 'E1' );
	assert.deepEqual( [ listed.items[ e1 ].bottom_el, listed.items[ e1 ].top_el ], [ 1.418, 2.418 ] );
	const byEl = await tool( 'add_concrete', { project_id: pours, element: 'pad-footing', east: 60, north: 110, bottom_el: 2.118, depth: 0.5 } );
	assert.equal( byEl.error, false, byEl.text );
	item = await saved();
	assert.deepEqual( [ item.params.levelBy, item.params.bottom, item.bottom, item.top, item.bottom_el, item.top_el ], [ 'level', - 0.5, - 0.5, 0, 2.118, 2.618 ] );
	assert.match( ( await tool( 'add_concrete', { project_id: pours, element: 'pad-footing', east: 60, north: 110, bottom: 1, bottom_el: 2.118 } ) ).text, /Either bottom or bottom_el, not both/ );
	const tools = ( await rpc( 'tools/list', {} ) ).tools;
	assert.ok( tools.find( t => t.name === 'add_concrete' ).inputSchema.properties.bottom_el );
	assert.ok( tools.find( t => t.name === 'add_existing' ).inputSchema.properties.top_el );
	assert.ok( tools.find( t => t.name === 'add_trench' ).inputSchema.properties.invert_start_el );
	assert.ok( tools.find( t => t.name === 'add_markup' ).inputSchema.properties.points.items.properties.up_el );

	// 4. A new block in the L's notch, cast against it on the faces lying on it (its south and west),
	// formed in ply on the other two; a wall cast against on one side.
	let { version } = await items();
	const block = await tool( 'add_concrete', { project_id: pours, version, element: 'pad-footing', east: 73, north: 103, width: 2, length: 2, depth: 1.2, bottom_el: 1.418, forms: 'ply', against: e1, label: 'B1' } );
	assert.equal( block.error, false, block.text );
	// E1 is 1 m tall, the block 1.2 m deep: those faces formed their top 0.2 m.
	assert.match( block.text, /5\.6 m² \(60 ft²\) of form contact, faces 3 \(south\) and 4 \(west\) cast against E1 \(4\.0 m² less\); formed 1 \(north\) and 2 \(east\)/ );
	// 5. Dowelled into E1 where it's cast against it: drilled and epoxied, each face's checked.
	assert.match( block.text, /Dowels: 18 15M drilled and epoxied into E1 \(face 3\), 20 mm holes 250 mm deep, lapped 600 mm into it, 150 mm from the existing edge at the least, [^;]*adhesive about \d+ mL a hole: \d+ × 600 mL cartridges? of epoxy anchoring adhesive; 18 15M drilled and epoxied into E1 \(face 4\)/ );
	assert.match( block.text, /GPR scan the existing concrete for bars before drilling/ );
	assert.match( block.text, /typical adhesive-anchor values: verify against the adhesive maker's ESR \/ CCMC data/ );
	item = await saved();
	assert.deepEqual( [ item.against, item.params.against, item.params.faceOrder, item.bottom, item.top ], [ [ 3, 4 ], [ 3, 4 ], 'front', - 1.2, 0 ] );
	const wall = await tool( 'add_concrete', { project_id: pours, element: 'wall', points: [ { east: 90, north: 100 }, { east: 95, north: 100 } ], against: [ 1 ] } );
	assert.match( wall.text, /Warnings: .*Formed on one side only, against existing work or the earth: no ties through it, so it's a single-sided form.*single-sided bracing system.*professional engineer/ );
	// Cast against on every face: no forms, and not a single-sided form.
	const boxed = await tool( 'add_concrete', { project_id: pours, element: 'wall', points: [ { east: 90, north: 104 }, { east: 95, north: 104 } ], against: 'all' } );
	assert.match( boxed.text, /; cast against on every face \(no forms\): 1 \(south\), 2 \(east\), 3 \(north\) and 4 \(west\) against existing work or the earth\./ );
	assert.doesNotMatch( boxed.text, /one side only|single-sided/ );
	( { version } = await items() );
	for ( const [ args, why ] of [
		[ { element: 'pad-footing', east: 0, north: 120, against: [ 9 ] }, /against: it has 4 faces \(1 to 4\); there's no face 9/ ],
		[ { element: 'pad-footing', east: 0, north: 120, against: e1, version }, /against_item: none of its faces lies on item \d+ \(E1\) within 25 mm/ ],
		[ { element: 'pad-footing', east: 0, north: 120, against: 'some' }, /against: face numbers/ ],
		[ { element: 'pad-footing', east: 0, north: 120, against_item: e1 }, /version: the one get_project gave/ ],
		// In E1's notch on plan, but 5 m over it.
		[ { element: 'pad-footing', east: 73, north: 103, width: 2, length: 2, bottom: 5, against: e1, version }, /against_item: its faces lie on item \d+ \(E1\) on plan, but not at its height \(it's 5 to 5\.3 m, item \d+ -1\.2 to -0\.2 m\)/ ],
		[ { element: 'column', east: 0, north: 120, diameter: 0.6, against: [ 1 ] }, /against: a round column is cast against all round \('all'\) or not at all/ ],
		[ { element: 'column', east: 71, north: 101, diameter: 0.6, against: e1, version }, /against: a round column is cast against all round/ ],
		[ { element: 'column', east: 80, north: 100, on: listed.items.findIndex( i => i.label === 'Ped' ), version }, /not a footing .* or existing work/ ],
	] ) {

		const refused = await tool( 'add_concrete', { project_id: pours, ...args } );
		assert.ok( refused.error, `${ JSON.stringify( args ) } was taken` );
		assert.match( refused.text, why );

	}

	// A column standing on E1's foot: on its top, its verticals dowelled into it.
	const column = await tool( 'add_concrete', { project_id: pours, version, element: 'column', east: 71, north: 101, on: e1 } );
	assert.equal( column.error, false, column.text );
	assert.match( column.text, /standing on E1 \(existing: dowels drilled and epoxied into it\)/ );
	assert.match( column.text, /Dowels: 8 25M drilled and epoxied into E1 \(its top\), 32 mm holes 400 mm deep/ );
	assert.match( column.text, /Warnings: .*8 25M dowels into E1 \(its top\) are \d+ mm apart, under the 151 mm/ );
	item = await saved();
	assert.deepEqual( [ item.on, item.params.levelBy ], [ e1, 'footing' ] );

	// 6. A section through the L and the block, looking north.
	const section = await tool( 'add_section', { project_id: pours, a: { east: 68, north: 103 }, b: { east: 84, north: 103 } } );
	assert.equal( section.error, false, section.text );
	assert.match( section.text, /^Added Section A-A \(index \d+\) from \(68, 103\) to \(84, 103\), 16 m, looking north\. It cuts E1 \(existing\), B1 / );
	item = await saved();
	assert.deepEqual( [ item.item, item.name, item.params ], [ 'section', 'Section A-A', { points: [ [ - 8, 0 ], [ 8, 0 ] ], label: 'A' } ] );
	const south = await tool( 'add_section', { project_id: pours, a: { east: 71, north: 98 }, b: { east: 71, north: 106 }, looks: 'right', label: 'c' } );
	assert.match( south.text, /^Added Section C-C .*looking east\. It cuts E1 \(existing\)/ );
	listed = await items();
	assert.deepEqual( listed.sections.map( s => s.name ), [ 'Section A-A', 'Section C-C' ] );
	assert.match( listed.sections[ 1 ].section, /^Section C-C from \(71, 98\) to \(71, 106\), looking east$/ );
	assert.match( ( await tool( 'add_section', { project_id: pours, a: { east: 0, north: 0 }, b: { east: 5, north: 0 }, label: 'A' } ) ).text, /There's a section A-A already/ );
	assert.match( ( await tool( 'add_section', { project_id: pours, a: { east: 0, north: 0 }, b: { east: 0.1, north: 0 } } ) ).text, /less than 0\.5 m apart/ );

} );

test( 'view_site: the site from above, with the grid and what\'s placed drawn on', async () => {

	const proCookie = await signIn( { sub: 'mcp-pro', email: 'pro@example.com', name: 'Pat Pro' } );
	const viewsUsed = async () => ( await call( '/build/api/me', { headers: { Cookie: proCookie } } ) ).json.plan.views.used;
	const before = await viewsUsed();
	const seen = await look( { project_id: project } );
	assert.equal( seen.error, false, seen.text );
	assert.equal( seen.image.format, 'jpeg' );
	assert.deepEqual( [ seen.image.width, seen.image.height ], [ 768, 768 ] );
	if ( SCREENSHOTS ) {

		mkdirSync( SCREENSHOTS, { recursive: true } );
		writeFileSync( join( SCREENSHOTS, 'view-site.jpg' ), seen.bytes );

	}

	// 150 m across by default, round the site point: 0.195 m a pixel, the site point in the middle.
	assert.match( seen.text, /150 m across in 768 × 768 px, 0\.2 m a pixel\. It runs from -75 to 75 m east and -75 to 75 m north/ );
	assert.match( seen.text, /Grid lines every 20 m/ );
	assert.ok( seen.text.includes( `Imagery: Google, ${ COPYRIGHT }.` ), seen.text );
	assert.match( seen.text, /one of the plan's map views: \d+ of 6 this month/ );
	const px = ( east, north ) => [ Math.floor( east / ( 150 / 768 ) + 384 ), Math.floor( 384 - north / ( 150 / 768 ) ) ];
	// Open ground away from everything is the tiles' own colour.
	assert.ok( near( seen.image.at( ...px( - 65, 65 ) ), GROUND, 12 ), String( seen.image.at( ...px( - 65, 65 ) ) ) );
	// The office trailer at 0, 20 facing south: 12.29 m across, 5.83 m along its heading, so its
	// north edge 2.9 m north of its middle, drawn yellow, numbered with its index.
	const edge = seen.image.at( ...px( 3, 22.92 ) );
	assert.ok( edge[ 0 ] > 200 && edge[ 1 ] > 170 && edge[ 2 ] < 150, `the trailer's edge is ${ edge }` );
	// MH1 at 30 m east, 70 m south: a grey circle, filled faintly.
	// (Inside it, clear of the two trenches' lines, to the south and the north-west.)
	const mhPixel = seen.image.at( ...px( 30.4, - 69.6 ) );
	assert.ok( mhPixel[ 0 ] > GROUND[ 0 ] + 15 && mhPixel[ 2 ] > GROUND[ 2 ] + 15, `MH1 is ${ mhPixel }` );
	// The trench along 30 to 60 m east at 50 m south, an orange line.
	const trench = seen.image.at( ...px( 45, - 50 ) );
	assert.ok( trench[ 0 ] > 180 && trench[ 1 ] > 90 && trench[ 1 ] < 170 && trench[ 2 ] < 90, `the trench is ${ trench }` );
	const trailer = ( await tool( 'get_project', { project_id: project } ) ).value.items.find( i => i.item === 'office-trailer-10x40' );
	assert.match( seen.text, /Drawn on: \d+ of the project's \d+ things in view, each numbered with its get_project index/ );
	assert.ok( Number.isInteger( trailer.index ) );
	// The grid: a line every 20 m (lighter than the ground), and the site point's red cross.
	const line = seen.image.at( px( - 60, 0 )[ 0 ], px( 0, - 65 )[ 1 ] );
	assert.ok( line[ 0 ] > GROUND[ 0 ] + 60, `the grid line at 60 m west is ${ line }` );
	const cross = seen.image.at( 384, 378 );
	assert.ok( cross[ 0 ] > 200 && cross[ 1 ] < 110 && cross[ 2 ] < 110, `the site point's cross is ${ cross }` );
	// The labels along the top are white, and "Google" and the copyright darken the foot.
	const top = Array.from( { length: 14 * 768 }, ( _, k ) => seen.image.at( k % 768, 4 + Math.floor( k / 768 ) ) );
	assert.ok( top.some( p => p.every( v => v > 220 ) ), 'no white labels along the top' );
	const foot = seen.image.at( 380, 762 );
	assert.ok( foot[ 1 ] < GROUND[ 1 ] - 20 || foot.every( v => v > 200 ), `the foot is ${ foot }` );
	// One map view counted; the key the editor's handed, as from the site's own pages; satellite, PNG tiles.
	assert.equal( await viewsUsed(), before + 1 );
	assert.deepEqual( [ ...tiles.keys ], [ 'test-maps-key-not-real' ] );
	assert.ok( [ ...tiles.referers ].every( r => /\/build\/app\/$/.test( r ) ), [ ...tiles.referers ].join() );
	assert.deepEqual( tiles.bodies[ 0 ], { mapType: 'satellite', language: 'en-US', region: 'US', imageFormat: 'png' } );

	// The same view again: the tiles come from the cache, and the session is kept.
	const fetched = tiles.tiles;
	assert.ok( fetched > 0 && fetched <= 49, `${ fetched } tiles` );
	assert.equal( ( await look( { project_id: project } ) ).error, false );
	assert.equal( tiles.tiles, fetched, 'the tiles were fetched again' );
	assert.equal( tiles.sessions, 1 );
	// Somewhere else, bigger: 400 m round 100 m east, the trailer a few pixels, still drawn.
	const wide = await look( { project_id: project, east: 100, north: 0, size: 400 } );
	assert.match( wide.text, /400 m across .* -100 to 300 m east and -200 to 200 m north/ );
	assert.match( wide.text, /Grid lines every 50 m/ );
	assert.equal( await viewsUsed(), before + 3 );

	// Refused: no such project, a size out of range, and Google turning the key away (nothing counted).
	assert.match( ( await look( { project_id: 'nope' } ) ).text, /No such project/ );
	assert.match( ( await look( { project_id: project, size: 5 } ) ).text, /size must be a number from 20 to 2000/ );
	tiles.refuse = true;
	const refused = await look( { project_id: project, size: 160 } );
	tiles.refuse = false;
	assert.equal( refused.error, true );
	assert.match( refused.text, /turned the key away \(403\)\. .*Map Tiles API/ );
	assert.doesNotMatch( refused.text, /test-maps-key-not-real/ );
	assert.equal( await viewsUsed(), before + 3 );
	assert.equal( ( await look( { project_id: project, size: 160 } ) ).error, false, 'a new session once Google takes the key again' );

} );

test( 'the project opens in the editor with what was placed', async () => {

	const { chromium } = require( 'playwright' );
	browser = await chromium.launch( { args: [ '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader' ] } );
	const page = await browser.newPage();
	const errors = [];
	page.on( 'pageerror', e => errors.push( String( e ) ) );
	// Nothing leaves the machine.
	await page.route( '**/*', route => route.request().url().startsWith( server.base ) ? route.continue() : route.abort() );
	// Signed in as the person who connected Claude (the browser keeps the cookie: 127.0.0.1 counts as secure).
	const signed = await page.context().request.post( `${ server.base }/build/api/session`, { data: { credential: await makeToken( googleKey, { sub: 'mcp-pro', email: 'pro@example.com', name: 'Pat Pro' } ) }, headers: { Origin: server.base } } );
	assert.equal( signed.status(), 200 );
	const editor = ( await tool( 'get_project', { project_id: project } ) ).value.editor;
	// The link names the site's own address; here that's the local Worker.
	const link = new URL( editor );
	await page.goto( server.base + link.pathname + link.search );
	const logs = [];
	page.on( 'console', m => logs.push( m.text() ) );
	await page.waitForFunction( n => window.twin?.models?.entries.filter( e => ! e.placing ).length >= n, 31, { timeout: 60000 } ).catch( async e => {

		const state = await page.evaluate( () => ( { url: location.href, twin: !! window.twin, n: window.twin?.models?.entries.length, site: window.twin?.SITE } ) );
		throw new Error( `${ e.message }\n${ JSON.stringify( state ) }\n${ logs.slice( -15 ).join( '\n' ) }\n${ errors.join( '\n' ) }` );

	} );
	const loaded = await page.evaluate( () => ( {
		kinds: window.twin.models.entries.map( e => e.kind ).filter( Boolean ),
		trailer: window.twin.models.entries.find( e => e.library === 'office-trailer-10x40' )?.state,
		site: window.twin.SITE,
	} ) );
	assert.equal( loaded.site.name, 'Vancouver City Hall' );
	assert.ok( loaded.kinds.includes( 'flatten-zone' ) && loaded.kinds.includes( 'laydown' ) && loaded.kinds.includes( 'stockpile' ) && loaded.kinds.includes( 'markup' ) && loaded.kinds.includes( 'trench' ), loaded.kinds.join() );
	// Claude's trenches load and save as Claude stored them.
	const trenches = await page.evaluate( () => window.twin.models.entries.filter( e => e.kind === 'trench' ).map( e => window.twin.models.toConfig( e ).params ) );
	assert.deepEqual( trenches[ 0 ], { points: [ [ - 15, - 10 ], [ 15, - 10 ], [ 15, 10 ] ], depthStart: 1.5, depthEnd: 2.1, slopeBy: 'soil' } );
	assert.equal( trenches.length, 11 );
	// And the shored ones as stored.
	assert.ok( trenches.some( params => params.method === 'hydraulic' && params.sheeting === 'plywood' ), JSON.stringify( trenches ) );
	// Its manholes, and the trench joined to them taking their inverts; the shored pits with their
	// shoring drawn.
	await page.waitForFunction( () => window.twin.models.entries.filter( e => e.kind === 'manhole' && e.pivot.getObjectByName( 'Manhole shoring' ) ).length === 6, null, { timeout: 30000 } ).catch( () => {} );
	const joined = await page.evaluate( () => {

		const trench = window.twin.models.entries.filter( e => e.kind === 'trench' ).find( e => e.params.startManhole && e.params.endManhole );
		return { levels: window.twin.earthworks.designs.get( trench ).geom.levels, manholes: window.twin.models.entries.filter( e => e.kind === 'manhole' ).map( e => e.params.label ), shored: window.twin.models.entries.filter( e => e.kind === 'manhole' && e.pivot.getObjectByName( 'Manhole shoring' ) ).map( e => [ e.params.label, e.params.method ] ) };

	} );
	assert.deepEqual( joined.manholes, [ 'MH1', 'CB1', 'MH-A', 'S0', 'S1', 'S2', 'S3', 'S4', 'S5' ] );
	// The shored pits with their shoring drawn.
	assert.deepEqual( joined.shored, [ [ 'S0', 'box' ], [ 'S1', 'slide-rail' ], [ 'S2', 'sheet-piles' ], [ 'S3', 'hydraulic' ], [ 'S4', 'hydraulic' ], [ 'S5', 'box' ] ] );
	assert.ok( Math.abs( joined.levels.invertEnd - ( 0.25 - 1.2 + 0.3 ) ) < 1e-6 && joined.levels.from.start === 'manhole', JSON.stringify( joined.levels ) );
	// Claude's markups, labelled in the editor as get_project measured them (the linear ones only
	// east-west, 8.0 m, and north-south, 6.0 m).
	await page.waitForFunction( () => [ ...document.querySelectorAll( '.markup-label' ) ].some( l => l.textContent === '24.6 m' ) );
	const labels = await page.evaluate( () => [ ...document.querySelectorAll( '.markup-label' ) ].map( l => l.textContent ).sort() );
	assert.deepEqual( labels, [ '1.2 m', '12.0 × 8.0 m', '24.6 m', '6.0 m', '60.0 m²', '8.0 m', 'Gas main', 'Hazard: open trench' ] );
	// Its drafting as Claude stored it: the polygon closed, the open polyline thick and dashed.
	const drafting = await page.evaluate( () => window.twin.models.entries.filter( e => e.kind === 'markup' && [ 'line', 'polyline', 'arc', 'circle', 'rectangle' ].includes( e.params.type ) ).map( e => window.twin.models.toConfig( e ).params ) );
	assert.deepEqual( drafting.map( p => p.type ), [ 'line', 'polyline', 'polyline', 'arc', 'circle', 'rectangle' ] );
	assert.deepEqual( drafting[ 1 ], { type: 'polyline', points: [ [ - 5, - 3, 0 ], [ 5, - 3, 0 ], [ 5, 3, 0 ] ], colour: 'amber', weight: 'thick', style: 'dashed' } );
	assert.equal( drafting[ 2 ].closed, true );
	assert.equal( loaded.trailer.east, 0 );
	assert.equal( loaded.trailer.north, 20 );
	// The raised and the exact-height areas as Claude made them.
	const heights = await page.evaluate( () => window.twin.models.entries.filter( e => e.kind === 'flatten-zone' ).map( e => [ e.params.raise, e.params.finished ] ) );
	assert.ok( heights.some( ( [ r, f ] ) => r === 1.25 && f === null ) && heights.some( ( [ r, f ] ) => r === - 30 ) && heights.some( ( [ , f ] ) => f === 42.5 ), JSON.stringify( heights ) );
	// The shaped ones as Claude made them: the triangle graded through its points' heights.
	const shaped = await page.evaluate( () => window.twin.models.entries.filter( e => e.kind === 'flatten-zone' && e.params.points ).map( e => ( { points: e.params.points, grade: e.params.grade, saved: window.twin.models.toConfig( e ).params.points } ) ) );
	assert.equal( shaped.length, 2 );
	const tri = shaped.find( a => a.points.length === 3 );
	assert.equal( tri.grade, 'points' );
	assert.deepEqual( tri.saved, [ [ - 15, - 12, 1 ], [ 15, - 12, - 0.5 ], [ - 5, 12 ] ] );
	assert.deepEqual( errors, [] );

} );

test( 'view_site stops when the month\'s map views are used up', async () => {

	const proCookie = await signIn( { sub: 'mcp-pro', email: 'pro@example.com', name: 'Pat Pro' } );
	const { used, limit } = ( await call( '/build/api/me', { headers: { Cookie: proCookie } } ) ).json.plan.views;
	assert.equal( limit, PRO_MONTHLY );
	for ( let i = used; i < limit; i ++ ) assert.equal( ( await look( { project_id: project } ) ).error, false );
	const out = await look( { project_id: project } );
	assert.equal( out.error, true );
	assert.match( out.text, /map views are used up \(6 on the plan/ );

} );

test( 'a blank site: made with no place, said to be blank, and view_site draws it without Google or a map view', async () => {

	const proCookie = await signIn( { sub: 'mcp-pro', email: 'pro@example.com', name: 'Pat Pro' } );
	const views = async () => ( await call( '/build/api/me', { headers: { Cookie: proCookie } } ) ).json.plan.views;
	// Room for it (BUILD_LAYOUT_LIMIT is 2 here, and a blank site counts as a project): Second goes.
	const second = ( await tool( 'list_projects', {} ) ).value.find( p => p.name === 'Second' );
	const gone = await call( `/build/api/layouts/${ second.project_id }`, { method: 'DELETE', body: {}, headers: { Cookie: proCookie, Origin: server.base } } );
	assert.equal( gone.status, 204, gone.text );

	const made = await tool( 'create_project', { name: 'Yard', blank: true, slope: 2, toward: 180 } );
	assert.equal( made.error, false, made.text );
	const id = made.value.project_id;
	assert.equal( made.value.site, 'Blank site' );
	assert.deepEqual( made.value.blank, { slope: 2, toward: 180, ground: 'Falls 2 % to the south' } );
	assert.match( made.value.editor, /\/build\/app\/\?blank=2%2C180&project=[\w-]{16}$/ );
	assert.match( ( await tool( 'create_project', { name: 'Third', blank: true } ) ).text, /That's 2 projects, the most Build Pro saves/, 'it counts as a project' );
	assert.match( ( await tool( 'create_project', { name: 'Nowhere' } ) ).text, /name and place, please \(or blank: true/ );

	// list_projects and get_project say it's blank, with its ground and no lat or lon.
	const listed = ( await tool( 'list_projects', {} ) ).value.find( p => p.project_id === id );
	assert.deepEqual( listed.blank, { slope: 2, toward: 180, ground: 'Falls 2 % to the south' } );
	assert.equal( listed.editor, made.value.editor );
	assert.equal( ( await tool( 'list_projects', {} ) ).value.find( p => p.project_id === project ).blank, undefined );
	const stored = await call( `/build/api/layouts/${ id }`, { headers: { Cookie: proCookie } } );
	assert.deepEqual( stored.json.data.blank, { slope: 2, toward: 180 } );
	assert.deepEqual( stored.json.blank, { slope: 2, toward: 180 } );

	// Laid out like any other: a trailer, a flatten area by its points and a stockpile.
	assert.equal( ( await tool( 'place_items', { project_id: id, items: [ { item: 'office-trailer-10x40', east: - 10, north: 10, heading: 90 } ] } ) ).error, false );
	assert.equal( ( await tool( 'add_flatten_area', { project_id: id, points: [ { east: 0, north: - 5 }, { east: 20, north: - 5 }, { east: 20, north: 15 }, { east: 10, north: 15 }, { east: 10, north: 5 }, { east: 0, north: 5 } ] } ) ).error, false );
	assert.equal( ( await tool( 'add_stockpile', { project_id: id, east: - 15, north: - 15, volume: 60 } ) ).error, false );
	const got = await tool( 'get_project', { project_id: id } );
	assert.deepEqual( got.value.blank, { slope: 2, toward: 180, ground: 'Falls 2 % to the south' } );
	assert.equal( got.value.lat, undefined );
	assert.equal( got.value.items.length, 3 );

	// view_site: the grid on plain ground with what's placed, nothing asked of Google, no map view
	// taken (this month's are all used up by the test before), and no Google attribution.
	const asked = { sessions: tiles.sessions, tiles: tiles.tiles, requests: tiles.requests };
	const before = await views();
	assert.equal( before.used, before.limit );
	const seen = await look( { project_id: id, size: 60 } );
	assert.equal( seen.error, false, seen.text );
	if ( SCREENSHOTS ) writeFileSync( join( SCREENSHOTS, 'view-site-blank.jpg' ), seen.bytes );
	assert.deepEqual( [ seen.image.width, seen.image.height ], [ 768, 768 ] );
	assert.match( seen.text, /a blank site \(no map: plain ground, falls 2 % to the south\)/ );
	assert.match( seen.text, /60 m across in 768 × 768 px/ );
	assert.match( seen.text, /isn't one of the plan's map views/ );
	assert.doesNotMatch( seen.text, /Google|Imagery/ );
	assert.deepEqual( { sessions: tiles.sessions, tiles: tiles.tiles, requests: tiles.requests }, asked, 'nothing asked of Google' );
	assert.deepEqual( await views(), before, 'no map view counted' );
	const px = ( east, north ) => [ Math.floor( east / ( 60 / 768 ) + 384 ), Math.floor( 384 - north / ( 60 / 768 ) ) ];
	// Plain ground away from everything, the flatten area's outline cyan along its points (here the
	// L's inside edge, 10 m east), the trailer yellow, and no dark band of attribution at the foot.
	const ground = seen.image.at( ...px( 25, - 25 ) );
	assert.ok( near( ground, [ 112, 104, 88 ], 14 ), `the ground is ${ ground }` );
	const inside = seen.image.at( ...px( 10, 10 ) );
	assert.ok( inside[ 2 ] > 180 && inside[ 1 ] > 160 && inside[ 0 ] < 140, `the flatten area's edge is ${ inside }` );
	const trailer = seen.image.at( ...px( - 10 + 2.9, 13 ) );
	assert.ok( trailer[ 0 ] > 200 && trailer[ 1 ] > 170 && trailer[ 2 ] < 150, `the trailer's edge is ${ trailer }` );
	assert.ok( near( seen.image.at( 700, 764 ), ground, 30 ), `the foot is ${ seen.image.at( 700, 764 ) }` );

	// A CAD drawing imported in the editor (a DXF underlay: src/cad-underlays.js): get_project says
	// what it is, where and its layers (not its packed linework), view_site draws its lines in its
	// layers' colours (not those that are off), and remove_items takes its layers with it.
	const { parseDxf } = await import( '../src/dxf.js' );
	const { makeUnderlay, placeUnderlay, withLayerIds } = await import( '../src/cad-underlay-design.js' );
	const lot = makeUnderlay( parseDxf( readFileSync( join( ROOT, 'scripts/fixtures/r2000-lot-ft.dxf' ) ) ), { name: 'lot.dxf' } );
	const placed = placeUnderlay( lot.params, 'point', { point: [ 0, 0 ] } );
	const withDrawing = ( await call( `/build/api/layouts/${ id }`, { headers: { Cookie: proCookie } } ) ).json.data;
	withDrawing.items.push( { name: 'lot', kind: 'cad-underlay', id: 'iunder001', params: withLayerIds( placed.params, [ 'l1', 'l2' ] ), east: - 28, north: - 26, up: null, heading: 0, scale: 1 } );
	withDrawing.extras = { ...withDrawing.extras, cadLayers: { layers: [ { id: 'l1', name: 'LOT', colour: '#ff3b30', group: 'iunder001' }, { id: 'l2', name: 'NOTES', colour: '#ffff00', shown: false, group: 'iunder001' } ] } };
	assert.equal( ( await call( `/build/api/layouts/${ id }`, { method: 'PUT', body: { data: withDrawing }, headers: { Cookie: proCookie, Origin: server.base } } ) ).status, 200 );
	const drawn = ( await tool( 'get_project', { project_id: id } ) ).value;
	assert.ok( ! ( 'layers' in drawn ), 'a drawing\'s layers aren\'t the project\'s own' );
	const described = drawn.items.find( i => i.item === 'cad-underlay' );
	assert.equal( described.params, undefined );
	assert.deepEqual( described.underlay, {
		file: 'lot.dxf',
		units: 'ft',
		base_point: { x: 0, y: 0, east: - 28, north: - 26 },
		rotation: 0,
		elevation: 'on the ground',
		extents: { east: [ - 28, 2.48 ], north: [ - 26, - 10.76 ] },
		layers: [ { name: 'LOT', colour: '#ff3b30', lines: 1 }, { name: 'NOTES', colour: '#ffff00', texts: 1, shown: false } ],
	} );
	const withLot = await look( { project_id: id, size: 60 } );
	assert.equal( withLot.error, false, withLot.text );
	if ( SCREENSHOTS ) writeFileSync( join( SCREENSHOTS, 'view-site-cad.jpg' ), withLot.bytes );
	assert.match( withLot.text, /CAD drawings \(imported DXF underlays\) as their linework/ );
	// The lot's south edge, 26 m south, red as its layer is.
	const edge = withLot.image.at( ...px( 0, - 26 ) );
	assert.ok( edge[ 0 ] > 200 && edge[ 1 ] < 130 && edge[ 2 ] < 130, `the lot's edge is ${ edge }` );
	const removed = await tool( 'remove_items', { project_id: id, version: drawn.version, indexes: [ drawn.items.indexOf( described ) ] } );
	assert.equal( removed.error, false, removed.text );
	const after = ( await call( `/build/api/layouts/${ id }`, { headers: { Cookie: proCookie } } ) ).json.data;
	assert.equal( after.extras.cadLayers, undefined, 'its layers went with it' );
	assert.equal( after.items.length, 3 );

	// Its share link opens it blank too.
	assert.match( ( await tool( 'share_project', { project_id: id } ) ).value.share, /\/build\/app\/\?blank=2%2C180&view=[\w-]{22}$/ );

} );

test( 'construction phases: set_phases, things placed in them, get_project, move_item and view_site of one phase', async () => {

	const proCookie = await signIn( { sub: 'mcp-pro', email: 'pro@example.com', name: 'Pat Pro' } );
	const id = ( await tool( 'list_projects', {} ) ).value.find( p => p.name === 'Yard' ).project_id;
	const stored = async () => ( await call( `/build/api/layouts/${ id }`, { headers: { Cookie: proCookie } } ) ).json.data;
	// No phases yet: asking for one says how to make them.
	assert.match( ( await tool( 'place_items', { project_id: id, items: [ { item: 'traffic-cone', east: 0, north: 0 } ], phases: 'Demolition' } ) ).text, /no construction phases yet: set_phases adds them/ );
	assert.equal( ( await stored() ).items.length, 3, 'nothing placed' );
	const made = await tool( 'set_phases', { project_id: id, add: [ 'Demolition', 'Excavation' ] } );
	assert.equal( made.error, false, made.text );
	assert.match( made.text, /Added Demolition\. Added Excavation\. The phases now: 1 Demolition, 2 Excavation\./ );
	assert.deepEqual( ( await stored() ).extras.phases, [ { id: 'p1', name: 'Demolition' }, { id: 'p2', name: 'Excavation' } ] );
	// A trailer from Excavation on, a stockpile in phase 1 only (by number); an unknown phase refused.
	const trailer = await tool( 'place_items', { project_id: id, items: [ { item: 'office-trailer-10x40', east: 15, north: - 20, heading: 90 } ], phases: { from: 'excavation' } } );
	assert.match( trailer.text, /In phase Excavation and those after it\./ );
	assert.match( ( await tool( 'add_stockpile', { project_id: id, east: 20, north: 20, volume: 30, phases: 1 } ) ).text, /In phase Demolition only\./ );
	const wrong = await tool( 'add_stockpile', { project_id: id, east: 20, north: 20, volume: 30, phases: { from: 'Paving' } } );
	assert.equal( wrong.error, true );
	assert.match( wrong.text, /no phase "Paving"\. The project's phases: 1 Demolition, 2 Excavation/ );
	assert.match( ( await tool( 'add_stockpile', { project_id: id, east: 20, north: 20, volume: 30, phases: { from: 2, to: 1 } } ) ).text, /Excavation comes after Demolition/ );
	let data = await stored();
	assert.deepEqual( data.items.map( i => i.phases ), [ undefined, undefined, undefined, { from: 'p2' }, { from: 'p1', to: 'p1' } ] );
	// get_project lists them, and each thing's by name.
	let got = ( await tool( 'get_project', { project_id: id } ) ).value;
	assert.deepEqual( got.phases, [ 'Demolition', 'Excavation' ] );
	assert.deepEqual( got.items.map( i => i.phases ), [ undefined, undefined, undefined, { from: 'Excavation' }, { from: 'Demolition', to: 'Demolition' } ] );
	// move_item changes an item's phases (null: every phase again) without moving it.
	const moved = await tool( 'move_item', { project_id: id, version: got.version, index: 0, phases: { to: 'Demolition' } } );
	assert.match( moved.text, /In the phases up to Demolition\./ );
	assert.deepEqual( ( await stored() ).items[ 0 ].phases, { to: 'p1' } );
	assert.equal( ( await stored() ).items[ 0 ].east, - 10 );
	got = ( await tool( 'get_project', { project_id: id } ) ).value;
	assert.match( ( await tool( 'move_item', { project_id: id, version: got.version, index: 0, phases: null } ) ).text, /In every phase\./ );
	assert.equal( 'phases' in ( await stored() ).items[ 0 ], false );

	// view_site of one phase: only what's in it is drawn. The trailer (Excavation on) isn't in
	// Demolition's picture and is in Excavation's.
	const px = ( east, north ) => [ Math.floor( east / ( 60 / 768 ) + 384 ), Math.floor( 384 - north / ( 60 / 768 ) ) ];
	const yellow = c => c[ 0 ] > 200 && c[ 1 ] > 170 && c[ 2 ] < 150;
	const demolition = await look( { project_id: id, size: 60, phase: 'Demolition' } );
	assert.equal( demolition.error, false, demolition.text );
	assert.match( demolition.text, /Only what's in Demolition \(phase 1 of 2\) is drawn\./ );
	assert.ok( ! yellow( demolition.image.at( ...px( 15 + 2.9, - 17 ) ) ), `no trailer: ${ demolition.image.at( ...px( 15 + 2.9, - 17 ) ) }` );
	const excavation = await look( { project_id: id, size: 60, phase: 2 } );
	assert.ok( yellow( excavation.image.at( ...px( 15 + 2.9, - 17 ) ) ), `the trailer: ${ excavation.image.at( ...px( 15 + 2.9, - 17 ) ) }` );
	if ( SCREENSHOTS ) writeFileSync( join( SCREENSHOTS, 'view-site-phase.jpg' ), excavation.bytes );
	assert.match( ( await look( { project_id: id, size: 60, phase: 'Paving' } ) ).text, /no phase "Paving"/ );

	// Renamed, and removed: what was only in Excavation keeps the phase next to it; the last one gone,
	// everything's in every phase and no phases are saved at all.
	assert.match( ( await tool( 'set_phases', { project_id: id, rename: [ { phase: 1, name: 'Demo' } ] } ) ).text, /Renamed Demolition to Demo\. The phases now: 1 Demo, 2 Excavation\./ );
	assert.match( ( await tool( 'set_phases', { project_id: id, remove: [ 'Excavation' ] } ) ).text, /Removed Excavation \(1 thing in it kept the phases next to it\)\. The phases now: 1 Demo\./ );
	data = await stored();
	assert.deepEqual( data.items.map( i => i.phases ), [ undefined, undefined, undefined, { from: 'p1' }, { from: 'p1', to: 'p1' } ] );
	assert.match( ( await tool( 'set_phases', { project_id: id, remove: [ 1 ] } ) ).text, /The phases now: none/ );
	data = await stored();
	assert.equal( data.extras.phases, undefined );
	assert.ok( data.items.every( i => ! ( 'phases' in i ) ) );
	assert.equal( ( await tool( 'set_phases', { project_id: id } ) ).error, true );

} );

test( 'refresh tokens are replaced; Disconnect on the dashboard cuts Claude off', async () => {

	const refreshed = await call( '/oauth/token', { method: 'POST', form: { grant_type: 'refresh_token', refresh_token: tokens.refresh_token, client_id: client.client_id } } );
	assert.equal( refreshed.status, 200, refreshed.text );
	const reused = await call( '/oauth/token', { method: 'POST', form: { grant_type: 'refresh_token', refresh_token: tokens.refresh_token, client_id: client.client_id } } );
	assert.equal( reused.json.error, 'invalid_grant' );
	tokens = refreshed.json;
	assert.equal( ( await tool( 'list_projects', {} ) ).error, false );

	const owner = await signIn( { sub: 'mcp-boss', email: 'boss@example.com', name: 'Big Boss' } );
	const ownerTokens = ( await connect( owner ) ).tokens;
	assert.equal( ( await tool( 'list_projects', {}, ownerTokens.access_token ) ).error, false, 'the owner connects too' );
	const home = await call( '/build/api/home', { headers: { Cookie: owner } } );
	assert.equal( home.json.connections, 1 );
	const out = await call( '/build/api/connections', { method: 'DELETE', body: {}, headers: { Cookie: owner, Origin: server.base } } );
	assert.equal( out.status, 204, out.text );
	assert.equal( ( await call( '/build/api/home', { headers: { Cookie: owner } } ) ).json.connections, 0 );
	const gone = await call( '/mcp', { method: 'POST', body: { jsonrpc: '2.0', id: 9, method: 'tools/list' }, headers: { Authorization: `Bearer ${ ownerTokens.access_token }` } } );
	assert.equal( gone.status, 401 );

} );

test( 'a plan that lapses stops the tools; the hourly limit holds', async () => {

	await webhook( { id: 'evt_pro_end', object: 'event', type: 'customer.subscription.deleted', livemode: false, created: Math.floor( Date.now() / 1000 ) + 10, data: { object: { id: 'sub_pro', object: 'subscription', status: 'canceled' } } } );
	const lapsed = await tool( 'list_projects', {} );
	assert.equal( lapsed.error, true );
	// BUILD_SALES unset (the default): the Supporter Pass, with nothing about buying Build Pro.
	assert.match( lapsed.text, /comes with World Drive's Supporter Pass/ );
	assert.match( lapsed.text, /https:\/\/worlddrive\.app\/\?pass=build/ );
	assert.doesNotMatch( lapsed.text, /Build Pro|Upgrade|Subscribe|https:\/\/worlddrive\.app\/build\// );
	// Back on Pro (a new subscription), then past the hour's calls.
	await webhook( { id: 'evt_pro2', object: 'event', type: 'checkout.session.completed', livemode: false, data: { object: {
		id: 'cs_test_pro2', object: 'checkout.session', mode: 'subscription', payment_status: 'paid', amount_total: 500, currency: 'usd',
		client_reference_id: null, customer_details: { email: 'pro@example.com' }, payment_intent: 'pi_pro2', payment_link: BUILD_LINK_ID, subscription: 'sub_pro2',
	} } } );
	let last;
	for ( let i = 0; i < HOURLY; i ++ ) last = await tool( 'list_sets', {} );
	assert.equal( last.error, true );
	assert.match( last.text, /changes this hour/ );

} );

// Everything above runs with BUILD_SALES unset (the default: buying hidden). With it 'on', the free
// plan is offered Build Pro as before it was hidden: the authorize page's "Go Build Pro" and the
// tools' "Upgrade at ...". On a Worker of its own (fresh, so registered and signed in again).
test( 'with BUILD_SALES on: the authorize page and the tools offer Build Pro to the free plan', async () => {

	server?.stop();
	// And no Maps key: view_site says there are no pictures.
	server = await startWorker( { port: SALES_PORT, config: 'wrangler.drive.jsonc', vars: workerVars( { BUILD_SALES: 'on', GOOGLE_MAPS_API_KEY: '' } ), assets: assetsOf() } );
	const registered = await call( '/oauth/register', { method: 'POST', body: { redirect_uris: [ REDIRECT ], client_name: 'Claude' } } );
	assert.equal( registered.status, 201, registered.text );
	client = registered.json;
	const free = await signIn( { sub: 'mcp-sales-free', email: 'sfree@example.com', name: 'Sal Free' } );
	const { page } = await connect( free );
	assert.match( page.text, /<strong>Supporter Pass<\/strong> or <strong>Build Pro<\/strong>/ );
	assert.match( page.text, /<a class="button" href="\/\?pass=build">Get the Supporter Pass<\/a>/ );
	assert.doesNotMatch( page.text, /isn&#39;t available to buy|isn't available to buy/ );
	// Pro connects, then lapses: the tools say where to upgrade.
	const cookie = await signIn( { sub: 'mcp-sales-pro', email: 'spro@example.com', name: 'Sam Pro' } );
	const me = await call( '/build/api/me', { headers: { Cookie: cookie } } );
	await webhook( { id: 'evt_sales_pro', object: 'event', type: 'checkout.session.completed', livemode: false, data: { object: {
		id: 'cs_test_sales_pro', object: 'checkout.session', mode: 'subscription', payment_status: 'paid', amount_total: 500, currency: 'usd',
		client_reference_id: me.json.premium.clientReferenceId, customer_details: { email: 'spro@example.com' }, payment_intent: 'pi_sales_pro', payment_link: BUILD_LINK_ID, subscription: 'sub_sales_pro',
	} } } );
	const connected = await connect( cookie );
	assert.ok( connected.tokens, connected.page?.text.slice( -600 ) );
	assert.equal( ( await tool( 'list_projects', {}, connected.tokens.access_token ) ).error, false );
	const made = await tool( 'create_project', { name: 'No map', place: 'Somewhere', lat: 49.2827, lon: - 123.1207 }, connected.tokens.access_token );
	const keyless = await look( { project_id: made.value.project_id }, connected.tokens.access_token );
	assert.equal( keyless.error, true );
	assert.match( keyless.text, /no Google map key on the server/ );
	await webhook( { id: 'evt_sales_pro_end', object: 'event', type: 'customer.subscription.deleted', livemode: false, created: Math.floor( Date.now() / 1000 ) + 10, data: { object: { id: 'sub_sales_pro', object: 'subscription', status: 'canceled' } } } );
	const lapsed = await tool( 'list_projects', {}, connected.tokens.access_token );
	assert.equal( lapsed.error, true );
	assert.equal( lapsed.text, 'World Drive Build\'s Claude connector comes with World Drive\'s Supporter Pass (https://worlddrive.app/?pass=build) or Build Pro (https://worlddrive.app/build/). Get one and try again.' );

} );
