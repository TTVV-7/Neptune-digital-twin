// Test helpers for the Worker: test signing keys standing in for Google's, ID tokens signed with
// them, a local server for the key set, `wrangler dev` with a throwaway database, the Vercel
// Function on an in-memory Postgres, and Stripe webhooks signed with a made-up secret. Nothing
// here talks to Google, Cloudflare, Vercel, Neon or Stripe.

import { spawn, spawnSync } from 'node:child_process';
import { createHmac } from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { vercelApi } from '../worker/vercel.js';

export const ROOT = join( dirname( fileURLToPath( import.meta.url ) ), '..' );
export const CLIENT_ID = 'test-client.apps.googleusercontent.com';
const wrangler = join( dirname( createRequire( import.meta.url ).resolve( 'wrangler/package.json' ) ), 'bin', 'wrangler.js' );

// --- keys and tokens -------------------------------------------------------------------

// An RSA key pair like the ones Google signs ID tokens with, plus its public key as a JWK.
export async function makeKey( kid ) {

	const { privateKey, publicKey } = await crypto.subtle.generateKey(
		{ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array( [ 1, 0, 1 ] ), hash: 'SHA-256' },
		true,
		[ 'sign', 'verify' ],
	);
	const jwk = { ...await crypto.subtle.exportKey( 'jwk', publicKey ), kid, alg: 'RS256', use: 'sig' };
	delete jwk.key_ops;
	delete jwk.ext;
	return { kid, privateKey, jwk };

}

// A signed ID token for a test user. Claims set to undefined are left out.
export async function makeToken( key, claims = {}, header = {} ) {

	const now = Math.floor( Date.now() / 1000 );
	const payload = {
		iss: 'https://accounts.google.com',
		azp: CLIENT_ID,
		aud: CLIENT_ID,
		sub: '1001',
		email: 'alice@example.com',
		email_verified: true,
		name: 'Alice Example',
		given_name: 'Alice',
		iat: now,
		exp: now + 3600,
		...claims,
	};
	const input = `${ encode( { alg: 'RS256', kid: key.kid, typ: 'JWT', ...header } ) }.${ encode( payload ) }`;
	const signature = await crypto.subtle.sign( 'RSASSA-PKCS1-v1_5', key.privateKey, new TextEncoder().encode( input ) );
	return `${ input }.${ Buffer.from( signature ).toString( 'base64url' ) }`;

}

function encode( value ) {

	return Buffer.from( JSON.stringify( value ) ).toString( 'base64url' );

}

// Serves { keys } the way Google serves its certs, on a free port on this machine.
export async function serveKeys( keys ) {

	const server = createServer( ( req, res ) => {

		res.writeHead( 200, { 'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=3600' } );
		res.end( JSON.stringify( { keys } ) );

	} );
	await new Promise( resolve => server.listen( 0, '127.0.0.1', resolve ) );
	return { url: `http://127.0.0.1:${ server.address().port }/oauth2/v3/certs`, close: () => server.close() };

}

// --- the Worker ------------------------------------------------------------------------

// `wrangler dev` on this machine with a fresh database (migrations applied) and the given vars,
// which replace any in wrangler.jsonc or .dev.vars. Resolves once it answers. With `config`
// (World Drive's wrangler.drive.jsonc) it runs that Worker instead, with its own database and
// only the vars given here: no .dev.vars file is read. The site's files are a test page, and
// `assets` ({ path: contents }) besides, for a Worker that reads its own (ASSETS). `without` names
// rate limiter bindings (`ratelimits`) left out of `config` for this run, for a suite that sends
// more from one address than a limiter lets through to test what's behind it: a copy of the config
// beside it (so its paths still hold), gone when the Worker's stopped.
export async function startWorker( { port, vars, config = null, assets: files = {}, without = [] } ) {

	// The owner's AdSense id is in wrangler.drive.jsonc; tests have ads off unless they set it.
	if ( config && ! ( 'ADSENSE_CLIENT' in vars ) ) vars = { ...vars, ADSENSE_CLIENT: '' };

	if ( without.length ) {

		let text = readFileSync( join( ROOT, config ), 'utf8' );
		for ( const name of without ) {

			const line = new RegExp( `^\\s*\\{ "name": "${ name }",.*\\n`, 'm' );
			if ( ! line.test( text ) ) throw new Error( `${ name } isn't one of ${ config }'s rate limiters` );
			text = text.replace( line, '' );

		}

		config = `.wrangler-test-${ port }.jsonc`;
		writeFileSync( join( ROOT, config ), text );

	}

	const dir = mkdtempSync( join( tmpdir(), 'twin-worker-' ) );
	const state = join( dir, 'state' );
	const assets = join( dir, 'assets' );
	mkdirSync( assets );
	writeFileSync( join( assets, 'index.html' ), '<!doctype html><title>test site</title>' );
	for ( const [ path, contents ] of Object.entries( files ) ) {

		mkdirSync( dirname( join( assets, path ) ), { recursive: true } );
		writeFileSync( join( assets, path ), contents );

	}
	const env = { ...process.env, WRANGLER_SEND_METRICS: 'false', CI: 'true' };

	const migrate = spawnSync( process.execPath, [ wrangler, 'd1', 'migrations', 'apply', 'DB', '--local', '--persist-to', state, ...( config ? [ '-c', config ] : [] ) ], { cwd: ROOT, env, encoding: 'utf8' } );
	if ( migrate.status !== 0 ) throw new Error( `migrations failed:\n${ migrate.stdout }\n${ migrate.stderr }` );

	// An empty settings file stands in for .dev.vars, so a developer's own settings stay out of it.
	const envFile = join( dir, 'empty.env' );
	writeFileSync( envFile, '' );
	const args = [
		wrangler, 'dev', ...( config ? [ '-c', config, '--env-file', envFile ] : [] ),
		'--local', '--ip', '127.0.0.1', '--port', String( port ), '--inspector-port', String( await freePort() ),
		'--persist-to', state, '--assets', assets, '--show-interactive-dev-session=false',
		...Object.entries( vars ).flatMap( ( [ name, value ] ) => [ '--var', `${ name }:${ value }` ] ),
	];
	const child = spawn( process.execPath, args, { cwd: ROOT, env, detached: process.platform !== 'win32', stdio: [ 'ignore', 'pipe', 'pipe' ] } );
	let log = '';
	child.stdout.on( 'data', chunk => log += chunk );
	child.stderr.on( 'data', chunk => log += chunk );

	const stop = () => {

		if ( child.exitCode === null ) {

			if ( process.platform === 'win32' ) spawnSync( 'taskkill', [ '/pid', String( child.pid ), '/t', '/f' ] );
			else process.kill( - child.pid, 'SIGTERM' );

		}

		// workerd may still be writing a room's state as it stops: retry while the folder isn't empty yet.
		rmSync( dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 } );
		if ( without.length ) rmSync( join( ROOT, config ), { force: true } );

	};

	const base = `http://127.0.0.1:${ port }`;
	const deadline = Date.now() + 90000;
	while ( Date.now() < deadline ) {

		if ( child.exitCode !== null ) break;
		try {

			const res = await fetch( `${ base }/api/config` );
			// state: where it keeps its storage, to look at what it stored; d1( sql ): the rows a
			// statement gives on its database, as the owner would see them in the D1 console;
			// d1Read( sqls ): the rows D1 says it read for each statement (what the Free plan's daily 5
			// million count), a promise.
			if ( res.ok ) return { base, stop, log: () => log, state, d1: sql => queryD1( state, config, sql ), d1Read: sqls => readD1( state, config, sqls ) };

		} catch {

			// Not listening yet.

		}

		await new Promise( resolve => setTimeout( resolve, 300 ) );

	}

	stop();
	throw new Error( `wrangler dev didn't start:\n${ log }` );

}

// The rows `sql` gives on the local D1 database in `state` (wrangler d1 execute).
function queryD1( state, config, sql ) {

	const args = [ wrangler, 'd1', 'execute', 'DB', '--local', '--persist-to', state, ...( config ? [ '-c', config ] : [] ), '--command', sql, '--json' ];
	const run = spawnSync( process.execPath, args, { cwd: ROOT, env: { ...process.env, WRANGLER_SEND_METRICS: 'false', CI: 'true' }, encoding: 'utf8' } );
	if ( run.status !== 0 ) throw new Error( `d1 execute failed:\n${ run.stdout }\n${ run.stderr }` );
	return JSON.parse( run.stdout ).flatMap( result => result.results );

}

// The rows D1 reads for each of `sqls` on the local database in `state`: its meta's rows_read, which
// wrangler d1 execute doesn't say, from the same database opened through wrangler's platform proxy
// (workerd's D1, as the Worker's own; it keeps its data where wrangler's --persist-to keeps v3).
async function readD1( state, config, sqls ) {

	const { getPlatformProxy } = await import( 'wrangler' );
	const proxy = await getPlatformProxy( { ...config ? { configPath: join( ROOT, config ) } : {}, persist: { path: join( state, 'v3' ) } } );
	try {

		const reads = [];
		for ( const sql of sqls ) reads.push( ( await proxy.env.DB.prepare( sql ).all() ).meta.rows_read );
		return reads;

	} finally {

		await proxy.dispose();

	}

}

// --- the Vercel Function ---------------------------------------------------------------

// The Vercel entry (worker/vercel.js, which api/index.js exports) in this process, on PGlite:
// Postgres compiled to WebAssembly, in memory, behind the same driver interface as Neon. Like
// Neon's driver it hands over 64-bit integers and numerics as text, so the adapter has to turn
// them into numbers here as it does there. Requests are real Request objects addressed the way
// Vercel's rewrite delivers them: /api/layouts/x?site=y arrives as an internal address,
// /api?__path=layouts/x&site=y, with the visitor's host and protocol in X-Forwarded-Host and
// X-Forwarded-Proto. origin is the public address, e.g. https://twin.example.app
export async function startVercelApi( { origin, vars } ) {

	const { PGlite } = await import( '@electric-sql/pglite' );
	const pg = await PGlite.create( { parsers: { 20: text => text, 1700: text => text } } );
	const result = ( { rows, fields, affectedRows } ) => ( { rows, fields, rowCount: affectedRows ?? 0 } );
	const driver = {
		query: async ( text, values ) => result( await pg.query( text, values ) ),
		transaction: queries => pg.transaction( async tx => {

			const results = [];
			for ( const { text, values } of queries ) results.push( result( await tx.query( text, values ) ) );
			return results;

		} ),
	};
	const env = { DATABASE_URL: 'postgres://test:test@db.invalid/test', ...vars };
	const api = vercelApi( { getEnv: () => env, connect: () => driver } );
	return {
		base: origin,
		fetch: ( path, init ) => api.fetch( rewritten( origin, path, init ) ),
		// Straight to the database, to look at what the API stored.
		query: async ( text, values ) => ( await pg.query( text, values ) ).rows,
		stop: () => pg.close(),
	};

}

// A request for origin + path as the function receives it after vercel.json's rewrite.
export function rewritten( origin, path, init = {} ) {

	const { host, protocol } = new URL( origin );
	const asked = new URL( path, origin );
	const inner = new URL( 'http://function.internal/api' );
	inner.searchParams.set( '__path', asked.pathname.replace( /^\/api\/?/, '' ) );
	for ( const [ name, value ] of asked.searchParams ) inner.searchParams.append( name, value );
	const headers = { ...init.headers, 'X-Forwarded-Host': host, 'X-Forwarded-Proto': protocol.replace( ':', '' ) };
	return new Request( inner, { ...init, headers } );

}

// --- the app in a browser --------------------------------------------------------------

// Stands in for Google's script: its button signs in with whatever token the test left in
// window.testCredential.
export const GOOGLE_STUB = `window.google = { accounts: { id: {
	initialize( options ) { this.options = options; },
	renderButton( parent, options ) {
		const button = document.createElement( 'button' );
		button.type = 'button';
		button.className = 'stub-google';
		button.textContent = 'Sign in with Google';
		button.onclick = () => {
			options?.click_listener?.();
			this.options.callback( { credential: window.testCredential, select_by: 'btn' } );
		};
		parent.append( button );
	},
	prompt() {}, disableAutoSelect() {}, cancel() {},
} } };`;

// The Vite dev server on 127.0.0.1:port, with env added to this process's environment (TWIN_API
// sends /api to a local server). config: another Vite config, e.g. World Drive's
// vite.drive.config.js. Resolves once it answers. Throws if something still answers there after a
// few seconds (one just stopped is given those to go): a server left running by a run that was
// killed (its own process group outlives it) would otherwise be tested in this one's place,
// serving whatever tree it was started in.
// args: more for Vite's command line (e.g. [ '--mode', 'worlddrive' ] for World Drive Build).
export async function startVite( port, env = {}, config = null, args = [] ) {

	const bin = join( dirname( createRequire( import.meta.url ).resolve( 'vite/package.json' ) ), 'bin', 'vite.js' );
	const base = `http://127.0.0.1:${ port }`;
	for ( let i = 0; await fetch( base ).then( () => true, () => false ); i ++ ) {

		if ( i === 20 ) throw new Error( `Something is already answering on port ${ port }: stop it (a dev server left from a killed run?), or set this test's port` );
		await new Promise( resolve => setTimeout( resolve, 250 ) );

	}
	// Never a Maps key in tests: blank every name the Vite config would read one from.
	const noKey = Object.fromEntries( [ 'GOOGLE_API', 'google_api', 'GOOGLE_MAPS_API_KEY', 'VITE_GOOGLE_MAPS_API_KEY', 'GOOGLE_MAPS_KEY', 'GOOGLE_MAPS_API' ].map( name => [ name, '' ] ) );
	const child = spawn( process.execPath, [ bin, ...( config ? [ '--config', config ] : [] ), ...args, '--port', String( port ), '--strictPort', '--host', '127.0.0.1' ], {
		cwd: ROOT,
		env: { ...process.env, TWIN_API: '', ...noKey, ...env },
		detached: process.platform !== 'win32',
		stdio: 'ignore',
	} );
	const stop = () => {

		if ( child.exitCode !== null ) return;
		if ( process.platform === 'win32' ) spawnSync( 'taskkill', [ '/pid', String( child.pid ), '/t', '/f' ] );
		else process.kill( - child.pid, 'SIGTERM' );

	};

	for ( let i = 0; i < 100; i ++ ) {

		// (--strictPort: it quits rather than take another port.)
		if ( child.exitCode !== null ) throw new Error( `Vite quit (exit ${ child.exitCode }): is port ${ port } taken?` );
		try {

			if ( ( await fetch( base ) ).ok ) return { base, stop };

		} catch {

			// Not listening yet.

		}

		await new Promise( resolve => setTimeout( resolve, 300 ) );

	}

	stop();
	throw new Error( 'Vite didn\'t start' );

}

// --- Stripe ----------------------------------------------------------------------------

// Stripe-Signature for a webhook body, as Stripe makes it: t=<seconds>,v1=<HMAC-SHA256 hex>.
export function stripeSignature( body, secret, time = Math.floor( Date.now() / 1000 ) ) {

	return `t=${ time },v1=${ createHmac( 'sha256', secret ).update( `${ time }.${ body }` ).digest( 'hex' ) }`;

}

function freePort() {

	return new Promise( resolve => {

		const server = createServer();
		server.listen( 0, '127.0.0.1', () => {

			const { port } = server.address();
			server.close( () => resolve( port ) );

		} );

	} );

}

// Takes the project's own models (MODELS in src/config.js, such as the B2D2 repair model at the
// terminal centre) out of a test page once they've loaded, so tests that count, walk into or
// save what's placed see only what they placed themselves, whatever the project keeps there.
export async function dropProjectModels( page ) {

	await page.evaluate( async () => {

		const { MODELS } = await import( '/src/config.js' );
		const { models } = window.twin;
		// Not items the admin saved for everyone (shared-items.js), which tests of that need.
		const fromConfig = () => models.entries.filter( entry => entry.inConfig && ! entry.sharedId );
		const end = performance.now() + 20000;
		while ( fromConfig().length < MODELS.length && performance.now() < end ) await new Promise( resolve => setTimeout( resolve, 50 ) );
		for ( const entry of fromConfig() ) models.remove( entry );

	} );

}
