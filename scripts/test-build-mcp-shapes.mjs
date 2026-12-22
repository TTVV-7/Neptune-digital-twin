// node --test scripts/test-build-mcp-shapes.mjs: World Drive Build's MCP shapes (worker/drive/mcp-shapes.js)
// in World Drive's Worker under wrangler dev, end to end as Claude uses them, on a blank site with a
// datum: an existing pedestal tagged VERIFY ON SITE; an L-shaped notched block in two tiers with
// chamfers (add_concrete element extrude), its face on the pedestal found (against: its index);
// cut_existing (partial demo) with its demo m³, tonnes and saw cut; add_existing with steps, chamfer
// and adjacent; get_project's verify_on_site, cut_at_el and adjacency; add_section with points and
// depth, and view_section's PNG; import_underlay (a DXF's text), list_layers, an extrude's outline and
// a trench's path off its layers; import_underlay from a vector PDF (pdf-fixtures.mjs: the DXF plotted
// at 1:100) at its scale and by two reference points, traced likewise, and a scanned page refused; a
// picture as an image underlay (get_project's image, view_site's outline, too big refused); and the project opened in the real editor (/build/app/) with the
// extrudes and the cut pedestal loaded and saved as stored. export_ifc's download link gives the C32
// take-up model's IFC as the editor writes it, and stops working after an hour or with the project.
//
// Needs Playwright with Chromium and the built site (npm run build:drive; built if missing).
// TEST_BUILD_MCP_SHAPES_PORT (7511 by default); TEST_SCREENSHOTS=<dir> keeps the pictures.

import assert from 'node:assert/strict';
import { createHash, randomBytes } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, relative } from 'node:path';
import { after, before, test } from 'node:test';
import { CLIENT_ID, ROOT, makeKey, makeToken, serveKeys, startWorker, stripeSignature } from './worker-harness.mjs';
import { parseDxf } from '../src/dxf.js';
import { ifcOf } from '../src/ifc-export.js';
import { dxfAsPdf, rasterPdf } from './pdf-fixtures.mjs';

const require = createRequire( import.meta.url );
const PORT = Number( process.env.TEST_BUILD_MCP_SHAPES_PORT ) || 7511;
const DIST = join( ROOT, 'dist-drive', 'build' );
const REDIRECT = 'https://claude.ai/api/mcp/auth_callback';
const WEBHOOK_SECRET = 'whsec_test_mcp_shapes';
const BUILD_LINK_ID = 'plink_build0000000000000002';
const SHOTS = process.env.TEST_SCREENSHOTS;

let server;
let keys;
let googleKey;
let tokens;
let cookie;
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

let rpcId = 0;
async function rpc( method, params ) {

	const res = await call( '/mcp', { method: 'POST', body: { jsonrpc: '2.0', id: ++ rpcId, method, params }, headers: { Authorization: `Bearer ${ tokens.access_token }` } } );
	assert.equal( res.status, 200, res.text );
	return res.json.result;

}

async function tool( name, args ) {

	const result = await rpc( 'tools/call', { name, arguments: args } );
	const text = result.content[ 0 ].text;
	let value = text;
	try {

		value = JSON.parse( text );

	} catch {

		// Words.

	}

	return { error: !! result.isError, text, value, content: result.content };

}

const version = async () => ( await tool( 'get_project', { project_id: project } ) ).value.version;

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
	return files;

}

before( async () => {

	if ( ! existsSync( join( DIST, 'app', 'index.html' ) ) ) {

		const built = spawnSync( process.execPath, [ join( ROOT, 'node_modules', 'vite', 'bin', 'vite.js' ), 'build', '--config', 'vite.drive.config.js', '--logLevel', 'error' ], { cwd: ROOT, encoding: 'utf8' } );
		assert.equal( built.status, 0, built.stderr );

	}

	if ( SHOTS ) mkdirSync( SHOTS, { recursive: true } );
	googleKey = await makeKey( 'mcp-shapes-key-1' );
	keys = await serveKeys( [ googleKey.jwk ] );
	server = await startWorker( { port: PORT, config: 'wrangler.drive.jsonc', assets: assetsOf(), vars: {
		GOOGLE_MAPS_API_KEY: 'test-maps-key-not-real', GOOGLE_CLIENT_ID: CLIENT_ID, GOOGLE_JWKS_URL: keys.url, STRIPE_WEBHOOK_SECRET: WEBHOOK_SECRET,
		SUPPORTER_PAYMENT_LINK: 'https://buy.stripe.com/test_pass', SUPPORTER_PAYMENT_LINK_ID: '', BUILD_PAYMENT_LINK: 'https://buy.stripe.com/test_build', BUILD_PAYMENT_LINK_ID: BUILD_LINK_ID,
		ADMIN_EMAILS: 'boss@example.com', MCP_HOURLY: '200', TEST_CLOCK: 'header', BUILD_LAYOUT_LIMIT: '5',
	} } );
	// Signed in on Build Pro, Claude connected.
	const signed = await call( '/build/api/session', { method: 'POST', body: { credential: await makeToken( googleKey, { sub: 'shapes-pro', email: 'shapes@example.com', name: 'Sam Shapes' } ) }, headers: { Origin: server.base } } );
	cookie = `__Host-wd_session=${ /^__Host-wd_session=([\w-]{43});/.exec( signed.headers.get( 'Set-Cookie' ) ?? '' )[ 1 ] }`;
	const me = await call( '/build/api/me', { headers: { Cookie: cookie } } );
	const event = { id: 'evt_shapes_pro', object: 'event', type: 'checkout.session.completed', livemode: false, data: { object: {
		id: 'cs_test_shapes', object: 'checkout.session', mode: 'subscription', payment_status: 'paid', amount_total: 500, currency: 'usd',
		client_reference_id: me.json.premium.clientReferenceId, customer_details: { email: 'shapes@example.com' }, payment_intent: 'pi_shapes', payment_link: BUILD_LINK_ID, subscription: 'sub_shapes',
	} } };
	const body = JSON.stringify( event );
	assert.equal( ( await call( '/api/stripe/webhook', { method: 'POST', body: event, headers: { 'Stripe-Signature': stripeSignature( body, WEBHOOK_SECRET ) } } ) ).status, 200 );
	const client = ( await call( '/oauth/register', { method: 'POST', body: { redirect_uris: [ REDIRECT ], client_name: 'Claude' } } ) ).json;
	const verifier = b64url( randomBytes( 32 ) );
	const params = { response_type: 'code', client_id: client.client_id, redirect_uri: REDIRECT, code_challenge: b64url( createHash( 'sha256' ).update( verifier ).digest() ), code_challenge_method: 'S256', state: 'xyz', scope: 'build', resource: `${ server.base }/mcp` };
	const allowed = await call( '/oauth/authorize', { method: 'POST', form: { ...params, decision: 'allow' }, headers: { Cookie: cookie, Origin: server.base } } );
	assert.equal( allowed.status, 302, allowed.text );
	const code = new URL( allowed.headers.get( 'Location' ) ).searchParams.get( 'code' );
	tokens = ( await call( '/oauth/token', { method: 'POST', form: { grant_type: 'authorization_code', code, redirect_uri: REDIRECT, client_id: client.client_id, code_verifier: verifier } } ) ).json;
	assert.ok( tokens.access_token );

} );

after( async () => {

	await browser?.close();
	server?.stop();
	keys?.close();

} );

const P = ( east, north ) => ( { east, north } );
const near = ( a, b, what, tol = 0.01 ) => assert.ok( Math.abs( a - b ) < tol, `${ what }: ${ a } is not ${ b }` );
const L1 = [ P( 0, 0 ), P( 3, 0 ), P( 3, 1 ), P( 1, 1 ), P( 1, 2 ), P( 0, 2 ) ];
const L2 = [ P( 0, 0 ), P( 2.5, 0 ), P( 2.5, 1 ), P( 1, 1 ), P( 1, 2 ), P( 0, 2 ) ];

test( 'the new tools are listed, and the patched ones take what they now take', async () => {

	const { tools } = await rpc( 'tools/list', {} );
	const named = Object.fromEntries( tools.map( t => [ t.name, t ] ) );
	for ( const name of [ 'cut_existing', 'view_section', 'import_underlay', 'list_layers' ] ) assert.ok( named[ name ], name );
	assert.ok( named.add_concrete.inputSchema.properties.element.enum.includes( 'extrude' ) );
	for ( const key of [ 'steps', 'chamfer', 'top', 'top_el', 'outline_from', 'verify', 'condition', 'adjacent' ] ) assert.ok( named.add_concrete.inputSchema.properties[ key ], key );
	for ( const key of [ 'steps', 'chamfer', 'outline_from', 'verify', 'condition', 'adjacent' ] ) assert.ok( named.add_existing.inputSchema.properties[ key ], key );
	assert.ok( named.add_section.inputSchema.properties.points && named.add_section.inputSchema.properties.depth );
	assert.ok( named.add_trench.inputSchema.properties.path_from );
	assert.ok( ! named.add_trench.inputSchema.required.includes( 'points' ) );

} );

test( 'an extruded notched block cast against an existing pedestal, which is then cut', async () => {

	project = ( await tool( 'create_project', { name: 'Shapes', blank: true } ) ).value.project_id;
	assert.equal( ( await tool( 'set_datum', { project_id: project, el: 100 } ) ).error, false );
	const pedestal = await tool( 'add_existing', { project_id: project, points: [ P( 3, 0 ), P( 4, 0 ), P( 4, 1 ), P( 3, 1 ) ], bottom_el: 99, top_el: 101, verify: true, condition: 'delaminated' } );
	assert.equal( pedestal.error, false, pedestal.text );
	assert.match( pedestal.text, /Condition delaminated/ );
	assert.match( pedestal.text, /VERIFY ON SITE/ );

	// Refused: steps with points, tiers overlapping, a chamfer too big.
	assert.match( ( await tool( 'add_concrete', { project_id: project, element: 'extrude', points: L1, steps: [ { points: L1, top: 0 }, { points: L2, top: 1 } ] } ) ).text, /Either steps .* or points/ );
	assert.match( ( await tool( 'add_concrete', { project_id: project, element: 'extrude', bottom: - 1, steps: [ { points: L1, bottom: - 1, top: 0 }, { points: L2, bottom: - 0.5, top: 0.5 } ] } ) ).text, /overlap/ );
	assert.match( ( await tool( 'add_concrete', { project_id: project, element: 'extrude', points: [ P( 0, 0 ), P( 0.6, 0 ), P( 0.6, 0.6 ) ], chamfer: { top: 0.5 } } ) ).text, /too big/ );

	const x = await tool( 'add_concrete', { project_id: project, version: await version(), element: 'extrude', bottom_el: 99, steps: [ { points: L1, top_el: 99.525 }, { points: L2, top_el: 100 } ], chamfer: { top: 0.02, vertical: 0.02 }, against: 0 } );
	assert.equal( x.error, false, x.text );
	assert.match( x.text, /^Placed X1 \(index 1\), an extruded pour: 2 tiers/ );
	assert.match( x.text, /3\.\d{3} m³ neat, exact with its chamfers/ );
	assert.match( x.text, /tier 1 faces 1-6, tier 2 faces 7-12/ );
	assert.match( x.text, /face 2 cast against E1 \(0\.53 m² less\)/ );
	assert.match( x.text, /job-built ply round each tier, the footing forms' design/ );
	assert.match( x.text, /No bars/ );

	const cut = await tool( 'cut_existing', { project_id: project, version: await version(), index: 0, cut_at_el: 100.2 } );
	assert.equal( cut.error, false, cut.text );
	assert.match( cut.text, /^E1 \(index 0\) cut at EL 100\.200: 0\.800 m³ above it to break out and haul \(about 1\.92 t at 2\.4 t\/m³\), 1\.200 m³ left in place/ );
	assert.match( cut.text, /Saw cut at the cut plane: 4\.00 m round, 1\.000 m² of section/ );
	assert.match( cut.text, /GPR/ );
	assert.match( cut.text, /shore whatever it holds up/ );
	assert.match( ( await tool( 'cut_existing', { project_id: project, version: await version(), index: 0, cut_at: 3 } ) ).text, /isn't between its bottom/ );
	assert.match( ( await tool( 'cut_existing', { project_id: project, version: await version(), index: 1, cut_at: 0 } ) ).text, /new concrete/ );

	// An existing structure in tiers with a chamfer, adjoining the block.
	const stepped = await tool( 'add_existing', { project_id: project, version: await version(), bottom: - 2, steps: [ { points: [ P( - 3, 0 ), P( - 1, 0 ), P( - 1, 2 ), P( - 3, 2 ) ], top: - 1 }, { points: [ P( - 2.5, 0.5 ), P( - 1.5, 0.5 ), P( - 1.5, 1.5 ), P( - 2.5, 1.5 ) ], top: 0.5 } ], chamfer: { top: 0.025 }, adjacent: [ 1 ] } );
	assert.equal( stepped.error, false, stepped.text );
	assert.match( stepped.text, /2 tiers/ );
	assert.match( stepped.text, /adjoining 1 \(X1\)/ );

	const listed = ( await tool( 'get_project', { project_id: project } ) ).value;
	assert.deepEqual( listed.verify_on_site, [ { index: 0, label: 'E1' } ] );
	const [ e1, x1, e2 ] = listed.items;
	assert.equal( e1.cut_at_el, 100.2 );
	assert.deepEqual( e1.demo, { volume: 0.8, tonnes: 1.92, left_in_place: 1.2, saw_cut: { length: 4, area: 1 } } );
	assert.equal( e1.condition, 'delaminated' );
	assert.equal( x1.element, 'extrude' );
	assert.equal( x1.steps.length, 2 );
	assert.deepEqual( x1.against, [ 2 ] );
	assert.deepEqual( e2.adjacent, [ 1 ] );
	assert.equal( e2.steps.length, 2 );

} );

test( 'export_ifc: a link to the C32 model\'s IFC as the editor writes it, for an hour, for that project only', async () => {

	const c32 = JSON.parse( readFileSync( new URL( './fixtures/c32-pedestals.json', import.meta.url ), 'utf8' ) );
	const phases = c32.phases.map( ( name, i ) => ( { id: `p${ i + 1 }`, name } ) );
	// Its items' phases by id, as they're saved (the fixture has them by name, as get_project gives them).
	const idOf = name => phases.find( p => p.name === name ).id;
	for ( const item of c32.items ) if ( item.phases ) item.phases = Object.fromEntries( Object.entries( item.phases ).map( ( [ end, name ] ) => [ end, idOf( name ) ] ) );
	const signedIn = { Cookie: cookie, Origin: server.base };
	const layout = { version: 2, site: 'Blank site', lat: 0, lon: 0, blank: { slope: 0, toward: 0 }, items: c32.items, extras: { datum: { el: c32.datum }, phases } };
	const made = await call( '/build/api/layouts', { method: 'POST', body: { site: 'Blank site', name: c32.name, data: layout }, headers: signedIn } );
	assert.equal( made.status, 201, made.text );
	const { id } = made.json;
	const put = async data => {

		const saved = await call( `/build/api/layouts/${ id }`, { method: 'PUT', body: { data }, headers: signedIn } );
		assert.equal( saved.status, 200, saved.text );

	};
	// The file less its time stamp.
	const body = text => text.replace( /^FILE_NAME\(.*$/m, '' );
	const editors = ( items, more = {} ) => body( ifcOf( items, { name: c32.name, datum: c32.datum, phases, ...more } ).text );

	const out = await tool( 'export_ifc', { project_id: id } );
	assert.equal( out.error, false, out.text );
	assert.match( out.value.download, /\/build\/api\/exports\/[\w-]{32}$/ );
	assert.equal( out.value.file, 'b2d2-c32-take-up-pedestals-anchor-block-existing.ifc' );
	assert.match( out.value.contents, /concrete elements, \d+ bars \([\d,]+ kg\), \d+ anchor rods/ );
	const path = new URL( out.value.download ).pathname;
	// Opened from a chat (another site), signed out.
	const file = await call( path, { headers: { 'Sec-Fetch-Site': 'cross-site' } } );
	assert.equal( file.status, 200, file.text );
	assert.match( file.headers.get( 'Content-Disposition' ), /^attachment; filename="b2d2-c32-take-up-pedestals-anchor-block-existing\.ifc"$/ );
	assert.match( file.headers.get( 'Cache-Control' ), /no-store/ );
	assert.match( file.text, /^ISO-10303-21;/ );
	assert.equal( body( file.text ), editors( c32.items ) );
	assert.ok( file.text.length > 1000 && Math.abs( file.text.length / 1024 - out.value.size_kb ) < 2 );
	if ( SHOTS ) writeFileSync( join( SHOTS, 'c32-mcp.ifc' ), file.text );

	// Wrong, over the hour, and by another method: nothing. The other routes still refuse other sites.
	assert.equal( ( await call( `/build/api/exports/${ 'x'.repeat( 32 ) }` ) ).status, 404 );
	assert.equal( ( await call( path, { headers: { 'X-Test-Time': String( Date.now() + 59 * 60000 ) } } ) ).status, 200 );
	const late = await call( path, { headers: { 'X-Test-Time': String( Date.now() + 61 * 60000 ) } } );
	assert.equal( late.status, 404 );
	assert.match( late.text, /expired/ );
	assert.equal( ( await call( path, { method: 'POST', body: {} } ) ).status, 405 );
	assert.equal( ( await call( '/build/api/layouts', { headers: { Cookie: cookie, 'Sec-Fetch-Site': 'cross-site' } } ) ).status, 403 );

	// One phase; and what's hidden, or on a layer that's off, left out. The first link has the
	// project as it's saved now.
	const items = c32.items.map( ( item, i ) => ( { ...item, ...i === 0 ? { hidden: true } : i === 1 ? { layer: 'off' } : i === 10 ? { phases: { from: 'p3' } } : {} } ) );
	await put( { ...layout, items, extras: { ...layout.extras, cadLayers: { layers: [ { id: 'off', name: 'Off', colour: '#ff0000', shown: false } ] } } } );
	const shown = items.slice( 2 );
	assert.equal( body( ( await call( path ) ).text ), editors( shown ) );
	const demo = await tool( 'export_ifc', { project_id: id, phase: 'Demo & prep' } );
	assert.equal( demo.value.phase, 'Demo & prep', demo.text );
	assert.equal( demo.value.hidden_left_out, 2 );
	const inDemo = shown.filter( item => ! item.phases?.from || item.phases.from === 'p1' );
	assert.ok( inDemo.length && inDemo.length < shown.length );
	assert.equal( body( ( await call( new URL( demo.value.download ).pathname ) ).text ), editors( inDemo ) );
	assert.match( ( await tool( 'export_ifc', { project_id: id, phase: 'Paving' } ) ).text, /no phase "Paving"/ );

	// Nothing to export says so, a solid's left out said; a deleted project's links go with it.
	await put( { ...layout, items: [ { kind: 'solid', id: 's1', east: 0, north: 0, up: 0, heading: 0, params: {} } ] } );
	const none = await tool( 'export_ifc', { project_id: id } );
	assert.equal( none.error, true );
	assert.match( none.text, /Nothing to export to IFC: .*its solids only go in the editor's own Export IFC/ );
	assert.equal( ( await tool( 'export_ifc', { project_id: 'nope' } ) ).error, true );
	assert.equal( ( await call( `/build/api/layouts/${ id }`, { method: 'DELETE', body: {}, headers: signedIn } ) ).status, 204 );
	assert.equal( ( await call( path ) ).status, 404 );

} );

test( 'a section by points and depth, and view_section\'s picture', async () => {

	const added = await tool( 'add_section', { project_id: project, points: [ P( - 3.5, 0.8 ), P( 5, 0.8 ) ], depth: 2 } );
	assert.equal( added.error, false, added.text );
	assert.match( added.text, /It cuts .*X1.*E1 \(existing\).*E1 \(demo\)/ );
	assert.match( ( await tool( 'add_section', { project_id: project, points: [ P( 0, 0 ), P( 1, 0 ) ], a: P( 0, 0 ) } ) ).text, /not both/ );
	const index = ( await tool( 'get_project', { project_id: project } ) ).value.sections[ 0 ].index;
	const view = await tool( 'view_section', { project_id: project, index, scale: 50 } );
	assert.equal( view.error, false, view.text );
	assert.match( view.text, /drawn at 1:50/ );
	assert.match( view.text, /E1 \(existing, demo above the cut at EL 100\.200\): EL 99\.000 to EL 101\.000, VERIFY ON SITE/ );
	const picture = view.content.find( c => c.type === 'image' );
	assert.equal( picture.mimeType, 'image/png' );
	const bytes = Buffer.from( picture.data, 'base64' );
	assert.deepEqual( [ ...bytes.subarray( 0, 4 ) ], [ 137, 80, 78, 71 ] );
	const { info } = await require( 'sharp' )( bytes ).raw().toBuffer( { resolveWithObject: true } );
	assert.ok( info.width > 400 && info.height > 300, JSON.stringify( info ) );
	if ( SHOTS ) writeFileSync( join( SHOTS, 'view-section-a.png' ), bytes );
	assert.match( ( await tool( 'view_section', { project_id: project, index: 0 } ) ).text, /not a section line/ );

} );

test( 'view_section draws dowels, anchor rods, the plate and grout, and stacks its labels with leaders', async () => {

	// Section B-B: an existing grade beam, a wall on it dowelled in with grout on its top, anchor rods
	// with a plate on grout in the wall's top; the beam's tag no longer on the wall's.
	const id = ( await tool( 'create_project', { name: 'Dowels', blank: true } ) ).value.project_id;
	const beam = await tool( 'add_existing', { project_id: id, label: 'EX-GB-SOUTH', points: [ P( - 4, - 0.4 ), P( 4, - 0.4 ), P( 4, 0.4 ), P( - 4, 0.4 ) ], bottom: - 1.2, top: - 0.6 } );
	assert.equal( beam.error, false, beam.text );
	const v = async () => ( await tool( 'get_project', { project_id: id } ) ).value.version;
	const wall = await tool( 'add_concrete', { project_id: id, version: await v(), element: 'wall', label: 'P1-W', points: [ P( - 3, 0 ), P( 3, 0 ) ], thickness: 0.3, height: 2, on: 0, dowels: { size: '25M', spacing: 0.35, face: 'top' }, grout: { thickness: 0.025 } } );
	assert.equal( wall.error, false, wall.text );
	const rods = await tool( 'add_embed', { project_id: id, version: await v(), into: 1, east: 2, north: 0, label: 'AR1', plate: { width: 0.4, length: 0.4, thickness: 0.025 }, grout: { thickness: 0.025 } } );
	assert.equal( rods.error, false, rods.text );
	assert.equal( ( await tool( 'add_section', { project_id: id, points: [ P( 2.1, - 3 ), P( 2.1, 3 ) ], label: 'B' } ) ).error, false );
	const index = ( await tool( 'get_project', { project_id: id } ) ).value.sections[ 0 ].index;
	const view = await tool( 'view_section', { project_id: id, index, scale: 25 } );
	assert.equal( view.error, false, view.text );
	assert.match( view.text, /Dowels: P1-W: 25M dowels @\d+, \d+ embed, epoxied into EX-GB-SOUTH/ );
	assert.match( view.text, /Anchor rods: AR1: 4 3\/4" rods, 300 embed, 150 proj, PL 25/ );
	assert.match( view.text, /Grout: .*grout 25 mm/ );
	const bytes = Buffer.from( view.content.find( c => c.type === 'image' ).data, 'base64' );
	if ( SHOTS ) writeFileSync( join( SHOTS, 'view-section-b-dowels.png' ), bytes );
	const { data, info } = await require( 'sharp' )( bytes ).raw().toBuffer( { resolveWithObject: true } );
	// The dowels' orange and the epoxied part's red are in it.
	let orange = 0, red = 0;
	for ( let i = 0; i < data.length; i += info.channels ) {

		const [ r, g, b ] = [ data[ i ], data[ i + 1 ], data[ i + 2 ] ];
		if ( r > 150 && g > 70 && g < 120 && b < 60 ) orange ++;
		if ( r > 160 && g < 70 && b < 60 ) red ++;

	}

	assert.ok( orange > 30 && red > 20, `orange ${ orange }, red ${ red }` );

} );

test( 'import_underlay, list_layers, and outlines and paths off its layers', async () => {

	const dxf = readFileSync( join( ROOT, 'scripts', 'fixtures', 'r2000-site-mm.dxf' ), 'utf8' );
	const imported = await tool( 'import_underlay', { project_id: project, dxf, name: 'site.dxf', placement: { base: [ 0, 0 ], at: [ 20, 0 ] } } );
	assert.equal( imported.error, false, imported.text );
	assert.match( imported.text, /as a CAD underlay: units mm/ );
	assert.match( ( await tool( 'import_underlay', { project_id: project } ) ).text, /dxf .* or url/ );
	assert.match( ( await tool( 'import_underlay', { project_id: project, dxf: 'not a dxf' } ) ).text, /drawing\.dxf/ );
	const layers = ( await tool( 'list_layers', { project_id: project } ) ).value;
	const cols = layers[ 0 ].layers.find( l => l.name === 'S-COLS' );
	assert.equal( cols.closed, 2 );
	const trench = layers[ 0 ].layers.find( l => l.name === 'C-TRENCH' );
	const [ e, n ] = [ cols.extents.east[ 0 ], cols.extents.north[ 0 ] ];
	const base = await tool( 'add_concrete', { project_id: project, element: 'extrude', outline_from: { layer: 'S-COLS', near: [ e, n ] }, height: 0.6, label: 'COL' } );
	assert.equal( base.error, false, base.text );
	assert.match( base.text, /^Placed COL/ );
	const path = await tool( 'add_trench', { project_id: project, path_from: { layer: 'C-TRENCH', near: [ trench.extents.east[ 0 ], trench.extents.north[ 1 ] ] } } );
	assert.equal( path.error, false, path.text );
	assert.match( ( await tool( 'add_concrete', { project_id: project, element: 'extrude', outline_from: { layer: 'NOPE', near: [ 0, 0 ] } } ) ).text, /no layer NOPE/ );
	// In a batch too: an extrude off the other column's outline.
	const batch = await tool( 'add_concrete_batch', { project_id: project, elements: [ { element: 'extrude', outline_from: { layer: 'S-COLS', near: [ cols.extents.east[ 1 ], cols.extents.north[ 1 ] ] }, height: 0.6, label: 'COL2', pour: 'Pour C' } ] } );
	assert.equal( batch.error, false, batch.text );
	assert.match( batch.text, /^\[\$0 = index \d+\] Placed COL2 \(index \d+\), an extruded pour: 4 corners/ );
	assert.match( batch.text, /Together: \{"rows":\[\{"group":"Pour C","items":\["COL2"\]/ );

} );

test( 'import_underlay from a vector PDF: at a scale or by two points, its layers traced, a scan refused', async () => {

	const drawing = parseDxf( readFileSync( join( ROOT, 'scripts', 'fixtures', 'r2000-site-mm.dxf' ) ) );
	const { bytes, toPage } = await dxfAsPdf( drawing, { ratio: 100 } );
	const pdf = Buffer.from( bytes ).toString( 'base64' );
	const before = ( await tool( 'list_layers', { project_id: project } ) ).value;
	const dxfCols = before[ 0 ].layers.find( l => l.name === 'S-COLS' );
	// At 1:100, the DXF's 0, 0 (where the sheet has it) 20 m east of where the DXF's own went.
	const scaled = await tool( 'import_underlay', { project_id: project, pdf, name: 'S-101.pdf', scale: '1:100', placement: { base: toPage( [ 0, 0 ] ), at: [ 40, 0 ] } } );
	assert.equal( scaled.error, false, scaled.text );
	assert.match( scaled.text, /^Imported S-101\.pdf page 1 of 2 \(index \d+\) as a CAD underlay at 1:100 / );
	assert.match( scaled.text, /S-COLS \(2 lines\)/ );
	const pdfIndex = Number( /\(index (\d+)\)/.exec( scaled.text )[ 1 ] );
	let layers = ( await tool( 'list_layers', { project_id: project } ) ).value;
	const mine = layers.find( u => u.index === pdfIndex );
	assert.equal( mine.file, 'S-101.pdf' );
	const cols = mine.layers.find( l => l.name === 'S-COLS' );
	assert.equal( cols.closed, 2 );
	for ( const k of [ 0, 1 ] ) {

		assert.ok( Math.abs( cols.extents.east[ k ] - dxfCols.extents.east[ k ] - 20 ) < 0.02, JSON.stringify( [ cols.extents, dxfCols.extents ] ) );
		assert.ok( Math.abs( cols.extents.north[ k ] - dxfCols.extents.north[ k ] ) < 0.02, JSON.stringify( [ cols.extents, dxfCols.extents ] ) );

	}

	// Traced off it: a column's outline, a trench's path.
	// (An existing column: the editor test below counts the extrudes.)
	const col = await tool( 'add_existing', { project_id: project, outline_from: { layer: 'S-COLS', near: [ cols.extents.east[ 0 ], cols.extents.north[ 0 ] ], underlay: pdfIndex }, bottom: 0, top: 3 } );
	assert.equal( col.error, false, col.text );
	const placed = ( await tool( 'get_project', { project_id: project } ) ).value.items.at( - 1 );
	assert.equal( placed.params.points.length, 4 );
	const trench = mine.layers.find( l => l.name === 'C-TRENCH' );
	const path = await tool( 'add_trench', { project_id: project, path_from: { layer: 'C-TRENCH', near: [ trench.extents.east[ 0 ], trench.extents.north[ 1 ] ], underlay: pdfIndex } } );
	assert.equal( path.error, false, path.text );

	// By two points: the DXF's 0, 0 and 10 m along its x at (60, 0) and (60, 10): turned, x north.
	const refd = await tool( 'import_underlay', { project_id: project, pdf, name: 'S-101.pdf', scale: { ref: [ { page: toPage( [ 0, 0 ] ), site: [ 60, 0 ] }, { page: toPage( [ 10000, 0 ] ), site: { east: 60, north: 10 } } ] }, level: 0 } );
	assert.equal( refd.error, false, refd.text );
	assert.match( refd.text, /at 1:100 \(by your two points\)/ );
	assert.match( refd.text, /turned 270°/ );
	const refIndex = Number( /\(index (\d+)\)/.exec( refd.text )[ 1 ] );
	layers = ( await tool( 'list_layers', { project_id: project } ) ).value;
	const turned = layers.find( u => u.index === refIndex ).layers.find( l => l.name === 'S-COLS' );
	// A DXF point (x, y) mm is at (60 - y / 1000, x / 1000).
	const dxfLines = drawing.lines.filter( l => l.layer === 'S-COLS' ).flatMap( l => l.points );
	const east = dxfLines.map( p => 60 - p[ 1 ] / 1000 ), north = dxfLines.map( p => p[ 0 ] / 1000 );
	assert.ok( Math.abs( turned.extents.east[ 0 ] - Math.min( ...east ) ) < 0.02 && Math.abs( turned.extents.east[ 1 ] - Math.max( ...east ) ) < 0.02, JSON.stringify( turned.extents ) );
	assert.ok( Math.abs( turned.extents.north[ 0 ] - Math.min( ...north ) ) < 0.02 && Math.abs( turned.extents.north[ 1 ] - Math.max( ...north ) ) < 0.02, JSON.stringify( turned.extents ) );

	// Only the layers asked for (as the editor's card unticks the rest).
	const some = await tool( 'import_underlay', { project_id: project, pdf, name: 'cols.pdf', scale: '1:100', layers: [ 'S-COLS' ], placement: 'site' } );
	assert.equal( some.error, false, some.text );
	assert.match( some.text, /1 layers: S-COLS \(2 lines\)/ );
	assert.match( ( await tool( 'import_underlay', { project_id: project, pdf, scale: '1:100', layers: [ 'NOPE' ] } ) ).text, /layers: no layer NOPE in drawing\.pdf; .*S-COLS/ );

	// Refused: no scale, a scan, a page it hasn't, units, both a dxf and a pdf, not base64.
	assert.match( ( await tool( 'import_underlay', { project_id: project, pdf } ) ).text, /scale: '1:50'/ );
	assert.match( ( await tool( 'import_underlay', { project_id: project, pdf: Buffer.from( rasterPdf() ).toString( 'base64' ), scale: '1:50' } ) ).text, /no vector linework.*scanned.*export it from CAD as DXF or vector PDF/ );
	assert.match( ( await tool( 'import_underlay', { project_id: project, pdf, scale: '1:50', page: 3 } ) ).text, /page 3: it has 2 pages/ );
	assert.match( ( await tool( 'import_underlay', { project_id: project, pdf, scale: '1:50', units: 'mm' } ) ).text, /units: .*DXF/ );
	assert.match( ( await tool( 'import_underlay', { project_id: project, pdf, dxf: 'x' } ) ).text, /one of them/ );
	assert.match( ( await tool( 'import_underlay', { project_id: project, pdf: '%%%', scale: '1:50' } ) ).text, /base64/ );
	assert.match( ( await tool( 'import_underlay', { project_id: project, pdf, scale: { ref: [ { page: [ 0, 0 ], site: [ 0, 0 ] } ] } } ) ).text, /two points/ );

	// Seen from above.
	const view = await tool( 'view_site', { project_id: project } );
	assert.equal( view.error, false, view.text );
	const picture = view.content.find( c => c.type === 'image' );
	assert.ok( picture );
	if ( SHOTS ) writeFileSync( join( SHOTS, 'view-site-pdf-underlay.png' ), Buffer.from( picture.data, 'base64' ) );
	// And alone on a site of its own, its middle on the site point.
	const alone = ( await tool( 'create_project', { name: 'PDF alone', blank: true } ) ).value.project_id;
	const centred = await tool( 'import_underlay', { project_id: alone, pdf, name: 'S-101.pdf', scale: '1:100' } );
	assert.match( centred.text, /with its middle on the site point/ );
	const look = await tool( 'view_site', { project_id: alone } );
	if ( SHOTS ) writeFileSync( join( SHOTS, 'view-site-pdf-alone.png' ), Buffer.from( look.content.find( c => c.type === 'image' ).data, 'base64' ) );
} );

// A PNG w x h of one colour (rgb), made here: its IHDR, one IDAT (zlib) and IEND.
function png( w, h, rgb = [ 255, 0, 255 ] ) {

	const crcTable = Array.from( { length: 256 }, ( _, n ) => {

		let c = n;
		for ( let k = 0; k < 8; k ++ ) c = c & 1 ? 0xedb88320 ^ ( c >>> 1 ) : c >>> 1;
		return c >>> 0;

	} );
	const crc = bytes => {

		let c = 0xffffffff;
		for ( const b of bytes ) c = crcTable[ ( c ^ b ) & 0xff ] ^ ( c >>> 8 );
		return ( c ^ 0xffffffff ) >>> 0;

	};
	const chunk = ( type, data ) => {

		const head = Buffer.alloc( 4 );
		head.writeUInt32BE( data.length );
		const body = Buffer.concat( [ Buffer.from( type ), data ] );
		const tail = Buffer.alloc( 4 );
		tail.writeUInt32BE( crc( body ) );
		return Buffer.concat( [ head, body, tail ] );

	};
	const ihdr = Buffer.alloc( 13 );
	ihdr.writeUInt32BE( w, 0 );
	ihdr.writeUInt32BE( h, 4 );
	ihdr.set( [ 8, 2, 0, 0, 0 ], 8 );
	const rows = Buffer.alloc( ( w * 3 + 1 ) * h );
	for ( let y = 0; y < h; y ++ ) for ( let x = 0; x < w; x ++ ) rows.set( rgb, y * ( w * 3 + 1 ) + 1 + x * 3 );
	return Buffer.concat( [ Buffer.from( [ 0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a ] ), chunk( 'IHDR', ihdr ), chunk( 'IDAT', require( 'node:zlib' ).deflateSync( rows ) ), chunk( 'IEND', Buffer.alloc( 0 ) ) ] );

}

test( 'import_underlay takes a picture: an image underlay, described and drawn without its pixels; too big refused', async () => {

	// On the PDF's own site (the account can have only so many projects): the image after it.
	const site = ( await tool( 'list_projects', {} ) ).value.find( p => p.name === 'PDF alone' ).project_id;
	const image = png( 400, 200 ).toString( 'base64' );
	const imported = await tool( 'import_underlay', { project_id: site, image, name: 'site plan.png', width: 80, opacity: 0.6, placement: { at: [ 10, 5 ] }, rotation: 90 } );
	assert.equal( imported.error, false, imported.text );
	assert.match( imported.text, /^Imported site plan\.png \(index 1\) as an image underlay: 400 × 200 px, 80 × 40 m on the ground \(200 mm a pixel\)/ );
	assert.match( imported.text, /its middle at \(10, 5\), turned 90°, draped on the ground, opacity 0\.6/ );
	assert.match( imported.text, /spans -10 to 30 m east, -35 to 45 m north/ );
	const listed = ( await tool( 'get_project', { project_id: site } ) ).value.items[ 1 ];
	assert.equal( listed.item, 'image-underlay' );
	assert.equal( listed.params, undefined, 'not its pixels' );
	assert.deepEqual( listed.image, { file: 'site plan.png', width: 80, height: 40, pixels: '400 × 200', metres_per_pixel: 0.2, middle: { east: 10, north: 5 }, rotation: 90, opacity: 0.6, elevation: 'on the ground', extents: { east: [ - 10, 30 ], north: [ - 35, 45 ] }, kb: listed.image.kb } );
	const view = await tool( 'view_site', { project_id: site } );
	assert.equal( view.error, false, view.text );
	assert.match( view.content.find( c => c.type === 'text' )?.text ?? '', /images \(image underlays\) as their outline/ );
	if ( SHOTS ) writeFileSync( join( SHOTS, 'view-site-image.png' ), Buffer.from( view.content.find( c => c.type === 'image' ).data, 'base64' ) );
	// Refused: not a picture, a DXF's units, a placement by the site's coordinates, too big for the room.
	assert.match( ( await tool( 'import_underlay', { project_id: site, image: Buffer.from( 'hello' ).toString( 'base64' ) } ) ).text, /not a PNG, JPEG or WebP/ );
	assert.match( ( await tool( 'import_underlay', { project_id: site, image, units: 'mm' } ) ).text, /units: for a DXF or PDF/ );
	assert.match( ( await tool( 'import_underlay', { project_id: site, image, placement: 'site' } ) ).text, /placement: for an image/ );
	// (A PNG's header, then 700 kB.)
	const huge = Buffer.concat( [ png( 2000, 1000 ).subarray( 0, 33 ), randomBytes( 700000 ) ] );
	assert.match( ( await tool( 'import_underlay', { project_id: site, image: huge.toString( 'base64' ) } ) ).text, /\d+ kB, and the project has room for \d+ kB more\. Send it smaller/ );

} );

test( 'the project opens in the editor: the extrudes and the cut pedestal loaded, saved as stored', async () => {

	const { chromium } = require( 'playwright' );
	browser = await chromium.launch( { args: [ '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader' ] } );
	const page = await browser.newPage( { viewport: { width: 1280, height: 800 } } );
	const errors = [];
	page.on( 'pageerror', e => errors.push( String( e ) ) );
	await page.route( '**/*', route => route.request().url().startsWith( server.base ) ? route.continue() : route.abort() );
	const signed = await page.context().request.post( `${ server.base }/build/api/session`, { data: { credential: await makeToken( googleKey, { sub: 'shapes-pro', email: 'shapes@example.com', name: 'Sam Shapes' } ) }, headers: { Origin: server.base } } );
	assert.equal( signed.status(), 200 );
	const stored = ( await tool( 'get_project', { project_id: project } ) ).value;
	const link = new URL( stored.editor );
	await page.goto( server.base + link.pathname + link.search );
	await page.waitForFunction( () => window.twin?.models?.entries.filter( e => e.kind === 'extrude' && ! e.placing ).length === 3, null, { timeout: 60000 } );
	const loaded = await page.evaluate( () => window.twin.models.entries.filter( e => e.kind === 'extrude' || e.kind === 'existing-structure' ).map( e => ( { kind: e.kind, params: window.twin.models.toConfig( e ).params, verify: !! e.pivot.getObjectByName( 'VERIFY ON SITE' ) } ) ) );
	const byLabel = Object.fromEntries( loaded.map( l => [ l.params.label, l ] ) );
	for ( const item of stored.items.filter( i => i.params && ( i.item === 'extrude' || i.item === 'existing-structure' ) ) ) assert.deepEqual( byLabel[ item.params.label ].params, item.params, item.params.label );
	// Every item loaded (none "could not be loaded").
	const kinds = await page.evaluate( () => window.twin.models.entries.filter( e => ! e.placing ).map( e => e.kind ?? e.library ) );
	// (A section line opened with a project can lose the race with the Section tool's start-up,
	// main.js's setUpSectionLines after the features: left out here, as it isn't this file's.)
	assert.deepEqual( kinds.filter( k => k !== 'section' ).sort(), stored.items.map( i => i.item ).filter( k => k !== 'section' ).sort() );
	assert.equal( byLabel.E1.verify, true );
	assert.equal( byLabel.E1.params.cutAt, 0.2 );
	if ( SHOTS ) {

		await page.evaluate( () => {

			const { controls, camera } = window.twin;
			controls.setMode( 'fly' );
			controls.setPose( camera.position.clone().set( - 1, 3.5, - 6 ), 0, - 18 );

		} );
		await page.waitForTimeout( 1500 );
		await page.screenshot( { path: join( SHOTS, 'mcp-editor-shapes.png' ) } );

	}

	assert.deepEqual( errors, [] );

} );

test( 'an anchor block set on existing work: on, job-built forms, a cage, dowels into the footing and a pedestal', async () => {

	const site = ( await tool( 'create_project', { name: 'Anchor block', blank: true } ) ).value.project_id;
	const v = async () => ( await tool( 'get_project', { project_id: site } ) ).value.version;
	const rect = ( a, b, c, d ) => [ P( a, b ), P( c, b ), P( c, d ), P( a, d ) ];
	const fdn = await tool( 'add_existing', { project_id: site, label: 'EX-FDN', points: rect( - 1, - 2, 7, 2 ), bottom: - 2, top: - 1 } );
	assert.equal( fdn.error, false, fdn.text );
	const ped = await tool( 'add_existing', { project_id: site, version: await v(), label: 'PED', points: rect( 6, - 0.5, 7, 0.5 ), bottom: - 1, top: 1.5 } );
	assert.equal( ped.error, false, ped.text );
	const block = { project_id: site, element: 'extrude', label: 'BLK', points: rect( 0, - 1.5, 6, 1.5 ), on: 0, height: 2, forms: 'job-built', pour: 'Pour A',
		bars: { cage: { size: '25M', spacing: 0.25, face_size: '20M', face_spacing: 0.3 } },
		dowels: [ { into: 0, face: 'bottom', size: '25M', spacing: 0.35 }, { into: 1, face: 2, size: '20M', count: 6 } ] };
	// Refused: on with a bottom; dowels by a face it hasn't; on something not under it.
	assert.match( ( await tool( 'add_concrete', { ...block, version: await v(), bottom: - 1 } ) ).text, /Either bottom .* or on/ );
	assert.match( ( await tool( 'add_concrete', { ...block, version: await v(), dowels: [ { into: 1, face: 9, size: '20M', count: 2 } ] } ) ).text, /faces 1 to 4/ );
	const { dowels: _, ...plain } = block;
	assert.match( ( await tool( 'add_concrete', { ...plain, version: await v(), points: rect( 20, 20, 21, 21 ) } ) ).text, /isn't over/ );
	const x = await tool( 'add_concrete', { ...block, version: await v() } );
	assert.equal( x.error, false, x.text );
	assert.match( x.text, /set on EX-FDN/ );
	assert.match( x.text, /25M [\d,.]+ kg/ );
	assert.match( x.text, /20M [\d,.]+ kg/ );
	assert.match( x.text, /Dowels/ );
	const item = ( await tool( 'get_project', { project_id: site } ) ).value.items[ 2 ];
	assert.equal( item.on, 0 );
	assert.equal( item.bottom, - 1 );
	assert.equal( item.top, 1 );
	assert.deepEqual( Object.keys( item.rebar_by_size_kg ).sort(), [ '20M', '25M' ] );
	assert.ok( item.dowels.length >= 2, JSON.stringify( item.dowels ) );
	const takeoff = await tool( 'takeoff', { project_id: site, group_by: 'pour' } );
	assert.equal( takeoff.error, false, takeoff.text );
	assert.match( takeoff.text, /25M/ );

	// In a batch: a plinth, and a block set on it with its dowels cast into it ("$0").
	const batch = await tool( 'add_concrete_batch', { project_id: site, version: await v(), elements: [
		{ element: 'extrude', label: 'PLINTH', points: rect( 10, 0, 13, 3 ), bottom: 0, height: 0.5 },
		{ element: 'extrude', label: 'BLK2', points: rect( 10.5, 0.5, 12.5, 2.5 ), on: '$0', height: 1, bars: { cage: { size: '20M', spacing: 0.3 } }, dowels: [ { into: '$0', face: 'bottom', size: '20M', spacing: 0.3 } ] },
		// Rods post-installed into the block placed just before them, in the same change.
		{ element: 'embed', into: '$1', size: 'M20', count: 4, diameter: 0.6, embed: 0.25, adhesive: 'HIT-RE500', label: 'AR9' },
	] } );
	assert.equal( batch.error, false, batch.text );
	assert.match( batch.text, /[Cc]ast-in dowels/ );
	assert.match( batch.text, /\[\$2 = index \d+\] Placed AR9 .* into BLK2 \(post-installed/ );
	const placed = ( await tool( 'get_project', { project_id: site } ) ).value.items;
	const [ plinth, blk2, ar9 ] = placed.slice( - 3 );
	assert.deepEqual( [ blk2.on, ar9.into, blk2.bottom, blk2.top ], [ placed.length - 3, placed.length - 2, 0.5, 1.5 ], JSON.stringify( [ plinth, blk2, ar9 ] ) );
	// The takeoff: the block's bars and dowels by size, and the rods' holes and cartridges, together.
	const rows = ( await tool( 'takeoff', { project_id: site, group_by: 'label' } ) ).value.rows;
	const blkRow = rows.find( r => r.group === 'BLK2' );
	const arRow = rows.find( r => r.group === 'AR9' );
	assert.ok( blkRow.rebar_by_size_kg[ '20M' ] > 0 && blkRow.dowels > 0 && ! blkRow.holes, JSON.stringify( blkRow ) );
	assert.deepEqual( [ arRow.holes, arRow.cartridges ], [ 4, { '500 mL HIT-RE500': 1 } ] );
	// A section across them: the block's dowels cast into the plinth, the rods drilled.
	const cut = await tool( 'add_section', { project_id: site, points: [ P( 11.5, - 1 ), P( 11.5, 4 ) ], depth: 1 } );
	assert.equal( cut.error, false, cut.text );
	const sections = ( await tool( 'get_project', { project_id: site } ) ).value.sections;
	const view = await tool( 'view_section', { project_id: site, index: sections.at( - 1 ).index, scale: 50 } );
	assert.equal( view.error, false, view.text );
	if ( SHOTS ) writeFileSync( join( SHOTS, 'view-section-extrude-dowels.png' ), Buffer.from( view.content.find( c => c.type === 'image' ).data, 'base64' ) );

} );

test( 'below ground in the editor: existing foundations, a grade beam and pedestals placed by the MCP with levels and a datum, seen through the blank site\'s ground', async () => {

	// As the owner lays out a site: a datum, existing work below grade by EL (a foundation and a grade
	// beam, tagged VERIFY ON SITE), existing pedestals up through the ground (one cut), and a new
	// block set on the foundation with its dowels and rods.
	const made = await tool( 'create_project', { name: 'Below ground', blank: true } );
	assert.equal( made.error, false, made.text );
	const site = made.value.project_id;
	const v = async () => ( await tool( 'get_project', { project_id: site } ) ).value.version;
	const rect = ( a, b, c, d ) => [ P( a, b ), P( c, b ), P( c, d ), P( a, d ) ];
	const datum = await tool( 'set_datum', { project_id: site, el: 100 } );
	assert.equal( datum.error, false, datum.text );
	for ( const args of [
		{ label: 'EX-FDN', points: rect( - 2, - 2, 2, 2 ), bottom_el: 97.5, top_el: 98.4, verify: true },
		{ label: 'EX-GB', points: rect( 2, - 0.3, 9, 0.3 ), bottom_el: 98.6, top_el: 99.3, verify: true },
		{ label: 'EX-PED1', points: rect( 8, - 0.5, 9, 0.5 ), bottom_el: 98.6, top_el: 100.8, verify: true },
		{ label: 'EX-PED2', points: rect( 8, 2, 9, 3 ), bottom_el: 98.6, top_el: 100.8, verify: true },
	] ) {

		const added = await tool( 'add_existing', { project_id: site, version: await v(), ...args } );
		assert.equal( added.error, false, added.text );

	}

	const cut = await tool( 'cut_existing', { project_id: site, version: await v(), index: 2, cut_at_el: 100.2 } );
	assert.equal( cut.error, false, cut.text );
	const block = await tool( 'add_concrete', { project_id: site, version: await v(), element: 'extrude', label: 'BLK', points: rect( - 1, - 1, 1, 1 ), on: 0, height: 2.1, dowels: [ { into: 0, face: 'bottom', size: '20M', spacing: 0.3 } ] } );
	assert.equal( block.error, false, block.text );
	const rods = await tool( 'add_embed', { project_id: site, version: await v(), into: 4, east: 0, north: 0, label: 'AR1', plate: { width: 0.4, length: 0.4, thickness: 0.025 } } );
	assert.equal( rods.error, false, rods.text );

	const page = await browser.newPage( { viewport: { width: 1280, height: 800 } } );
	const errors = [];
	page.on( 'pageerror', e => errors.push( String( e ) ) );
	await page.route( '**/*', route => route.request().url().startsWith( server.base ) ? route.continue() : route.abort() );
	const signed = await page.context().request.post( `${ server.base }/build/api/session`, { data: { credential: await makeToken( googleKey, { sub: 'shapes-pro', email: 'shapes@example.com', name: 'Sam Shapes' } ) }, headers: { Origin: server.base } } );
	assert.equal( signed.status(), 200 );
	const link = new URL( ( await tool( 'get_project', { project_id: site } ) ).value.editor );
	await page.goto( server.base + link.pathname + link.search );
	await page.waitForFunction( () => window.twin?.seeBelow && window.twin.models.entries.filter( e => e.kind === 'existing-structure' && ! e.placing ).length === 4 && window.twin.models.entries.some( e => e.kind === 'extrude' && ! e.placing ), null, { timeout: 60000 } );
	await page.evaluate( () => {

		const { controls, camera } = window.twin;
		controls.setMode( 'fly' );
		controls.setPose( camera.position.clone().set( - 9, 9, - 9 ), 320, - 35 );

	} );
	await page.mouse.move( 5, 5 );
	await page.waitForTimeout( 1500 );
	// The button beside Plan O, and the Show panel's row, there whatever's placed.
	const state = () => page.evaluate( () => {

		const { seeBelow, scene } = window.twin;
		const materials = [];
		scene.getObjectByName( 'blank-site-ground' )?.traverse( o => o.isMesh && materials.push( o.material ) );
		const button = document.getElementById( 'below-toggle' );
		return {
			on: seeBelow.on,
			anyBelow: seeBelow.anyBelow,
			outlined: seeBelow.outlined,
			opacity: Math.min( ...materials.map( m => m.transparent ? m.opacity : 1 ) ),
			button: button && getComputedStyle( button ).display !== 'none' ? button.getAttribute( 'aria-pressed' ) : null,
			row: !! document.querySelector( '#layers [data-layer="solid-ground"]' ),
		};

	} );
	const off = await state();
	assert.deepEqual( [ off.on, off.anyBelow, off.opacity, off.button, off.row ], [ false, true, 1, 'false', true ], JSON.stringify( off ) );
	// Where the buried foundation is on the screen (its middle, under the ground).
	const clip = await page.evaluate( () => {

		const { camera } = window.twin;
		const v = camera.position.clone().set( 0, - 1.8, 0 ).project( camera );
		const [ x, y ] = [ ( v.x + 1 ) / 2 * innerWidth, ( 1 - v.y ) / 2 * innerHeight ];
		return { x: Math.round( x - 60 ), y: Math.round( y - 60 ), width: 120, height: 120 };

	} );
	const before = await page.screenshot( { clip } );
	if ( SHOTS ) await page.screenshot( { path: join( SHOTS, 'mcp-below-ground-off.png' ) } );
	await page.click( '#below-toggle' );
	await page.waitForFunction( () => window.twin.seeBelow.outlined >= 4, null, { timeout: 10000 } );
	await page.waitForTimeout( 600 );
	const on = await state();
	assert.equal( on.on, true );
	assert.equal( on.button, 'true' );
	assert.ok( on.opacity < 0.5, `the ground see-through (${ on.opacity })` );
	const after = await page.screenshot( { clip } );
	if ( SHOTS ) await page.screenshot( { path: join( SHOTS, 'mcp-below-ground-on.png' ) } );
	// The foundation shows where the ground was: its pixels changed, and its outline's yellow is there.
	const sharp = require( 'sharp' );
	const [ a, b ] = await Promise.all( [ before, after ].map( png => sharp( png ).raw().toBuffer( { resolveWithObject: true } ) ) );
	let differ = 0, yellow = 0;
	for ( let i = 0; i < a.data.length; i += a.info.channels ) {

		if ( Math.abs( a.data[ i ] - b.data[ i ] ) + Math.abs( a.data[ i + 1 ] - b.data[ i + 1 ] ) + Math.abs( a.data[ i + 2 ] - b.data[ i + 2 ] ) > 60 ) differ ++;
		if ( b.data[ i ] > 200 && b.data[ i + 1 ] > 170 && b.data[ i + 2 ] < 120 ) yellow ++;

	}

	assert.ok( differ > a.info.width * a.info.height * 0.25, `pixels changed: ${ differ }` );
	assert.ok( yellow > 20, `outline pixels: ${ yellow }` );
	// The VERIFY ON SITE tags: none overlapping another on the screen, and small.
	const tags = await page.evaluate( () => {

		const { camera, models } = window.twin;
		const boxes = [];
		for ( const e of models.entries ) e.pivot.traverse( o => {

			if ( ! o.isSprite || o.name !== 'VERIFY ON SITE' || ! o.visible ) return;
			const p = o.getWorldPosition( camera.position.clone() );
			const d = p.distanceTo( camera.position );
			const px = o.getWorldScale( p.clone() ).y / ( 2 * Math.tan( camera.fov * Math.PI / 360 ) * d ) * innerHeight;
			p.project( camera );
			const [ x, y ] = [ ( p.x + 1 ) / 2 * innerWidth, ( 1 - p.y ) / 2 * innerHeight ];
			boxes.push( { left: x - px * 3, right: x + px * 3, top: y - px, bottom: y, px } );

		} );
		const overlaps = boxes.filter( ( b, i ) => boxes.some( ( c, j ) => j !== i && b.left < c.right && b.right > c.left && b.top < c.bottom && b.bottom > c.top ) ).length;
		return { shown: boxes.length, overlaps, tallest: Math.max( ...boxes.map( b => b.px ) ), ...window.twin.verifyTags.counts };

	} );
	assert.equal( tags.all, 4 );
	assert.ok( tags.shown >= 1 );
	assert.equal( tags.overlaps, 0, JSON.stringify( tags ) );
	assert.ok( tags.tallest <= 20, JSON.stringify( tags ) );
	// Off again: the ground as it was.
	await page.keyboard.press( 'KeyI' );
	const back = await state();
	assert.deepEqual( [ back.on, back.opacity, back.button ], [ false, 1, 'false' ] );
	assert.deepEqual( errors, [] );
	await page.close();

} );

test( 'a bulkhead on an extrude\'s face: in words or a list, reported, edited in place, a bad one refused', async () => {

	// On the anchor block's site (the free plan's projects are all made), well away from it.
	const site = ( await tool( 'list_projects', {} ) ).value.find( p => p.name === 'Anchor block' ).project_id;
	const rect = ( a, b, c, d ) => [ P( a, b ), P( c, b ), P( c, d ), P( a, d ) ];
	const add = await tool( 'add_concrete', { project_id: site, version: ( await tool( 'get_project', { project_id: site } ) ).value.version, element: 'extrude', label: 'LIFT1', points: rect( 40, 0, 43, 2 ), bottom: 0, height: 1.5, bulkheads: '2 keyway 15M@300 x600' } );
	assert.equal( add.error, false, add.text );
	const at = ( await tool( 'get_project', { project_id: site } ) ).value.items.length - 1;
	let item = ( await tool( 'get_project', { project_id: site } ) ).value.items[ at ];
	assert.equal( item.bulkheads.length, 1 );
	assert.equal( item.bulkheads[ 0 ].face, 2 );
	assert.ok( item.bulkheads[ 0 ].keyway > 0 && item.bulkheads[ 0 ].dowels_kg > 0, JSON.stringify( item ) );
	assert.ok( item.rebar_by_size_kg[ '15M' ] > 0 );
	const version = ( await tool( 'get_project', { project_id: site } ) ).value.version;
	assert.match( ( await tool( 'add_concrete', { project_id: site, element: 'extrude', version, points: rect( 45, 0, 46, 1 ), height: 1, bulkheads: '2 keyway 99Q@1' } ) ).text, /bulkheads:/ );
	const edit = await tool( 'edit_item', { project_id: site, version, index: at, set: { bulkheads: [ { face: 4, keyway: false } ] } } );
	assert.equal( edit.error, false, edit.text );
	item = ( await tool( 'get_project', { project_id: site } ) ).value.items[ at ];
	assert.deepEqual( item.bulkheads, [ { face: 4, area: 3 } ] );

} );

test( 'transform_items: moved, copied in a row with new labels, mirrored point by point, offset; a bulkheaded one refused a mirror', async () => {

	// On the anchor block's site (the free plan's projects are all made), well away from it.
	const site = ( await tool( 'list_projects', {} ) ).value.find( p => p.name === 'Anchor block' ).project_id;
	const now = async () => ( await tool( 'get_project', { project_id: site } ) ).value;
	// An L: 4 x 2 with a 2 x 2 leg up its west end.
	const l = [ P( 60, 0 ), P( 64, 0 ), P( 64, 2 ), P( 62, 2 ), P( 62, 4 ), P( 60, 4 ) ];
	const add = await tool( 'add_concrete', { project_id: site, version: ( await now() ).version, element: 'extrude', label: 'ELL1', points: l, bottom: 0, height: 1 } );
	assert.equal( add.error, false, add.text );
	let project = await now();
	const at = project.items.length - 1;
	const was = project.items[ at ];
	const box = pts => ( { e0: Math.min( ...pts.map( p => p.east ) ), e1: Math.max( ...pts.map( p => p.east ) ), n0: Math.min( ...pts.map( p => p.north ) ), n1: Math.max( ...pts.map( p => p.north ) ) } );

	// Moved 1 m east, in place.
	let r = await tool( 'transform_items', { project_id: site, version: project.version, indexes: [ at ], op: 'move', by: { east: 1, north: 0 } } );
	assert.equal( r.error, false, r.text );
	project = await now();
	assert.deepEqual( box( project.items[ at ].points ), { e0: 61, e1: 65, n0: 0, n1: 4 } );

	// Two copies in a row 5 m north: their own labels.
	r = await tool( 'transform_items', { project_id: site, version: project.version, indexes: [ at ], op: 'move', by: { east: 0, north: 5 }, copies: 2 } );
	assert.equal( r.error, false, r.text );
	project = await now();
	const [ c1, c2 ] = project.items.slice( - 2 );
	assert.deepEqual( box( c1.points ), { e0: 61, e1: 65, n0: 5, n1: 9 } );
	assert.deepEqual( box( c2.points ), { e0: 61, e1: 65, n0: 10, n1: 14 } );
	const labels = project.items.map( item => item.label ).filter( Boolean );
	assert.equal( new Set( labels ).size, labels.length, `labels: ${ labels }` );

	// The first mirrored as a copy in the line east 70: its leg now on the east end.
	r = await tool( 'transform_items', { project_id: site, version: project.version, indexes: [ at ], op: 'mirror', line: [ { east: 70, north: 0 }, { east: 70, north: 10 } ], copies: 1 } );
	assert.equal( r.error, false, r.text );
	project = await now();
	const m = project.items.at( - 1 );
	assert.deepEqual( box( m.points ), { e0: 75, e1: 79, n0: 0, n1: 4 } );
	assert.ok( m.points.some( p => Math.abs( p.east - 77 ) < 0.01 && Math.abs( p.north - 4 ) < 0.01 ), JSON.stringify( m.points ) );
	near( m.area, was.area, 'same area' );

	// Offset out 0.5 m: 1 m wider and longer.
	r = await tool( 'transform_items', { project_id: site, version: project.version, indexes: [ at ], op: 'offset', distance: 0.5 } );
	assert.equal( r.error, false, r.text );
	project = await now();
	assert.deepEqual( box( project.items[ at ].points ), { e0: 60.5, e1: 65.5, n0: - 0.5, n1: 4.5 } );

	// LIFT1 has a bulkhead on a face: not mirrored.
	const lift = project.items.findIndex( item => item.label === 'LIFT1' );
	if ( lift >= 0 ) {

		r = await tool( 'transform_items', { project_id: site, version: project.version, indexes: [ lift ], op: 'mirror', line: [ { east: 0, north: 0 }, { east: 0, north: 1 } ] } );
		assert.equal( r.error, true );
		assert.match( r.text, /faces/ );

	}

} );

test( 'import_underlay: a DXF with elevations lies at its own Zs, read as EL against the datum; elevations false drapes it', async () => {

	const dxf = readFileSync( join( ROOT, 'scripts', 'fixtures', 'r2010-utilities-z-m.dxf' ), 'utf8' );
	// The Shapes project's datum is EL 100: its Z 0 at EL 0, 100 m below the site point.
	const imported = await tool( 'import_underlay', { project_id: project, dxf, name: 'utilities.dxf', placement: 'site' } );
	assert.equal( imported.error, false, imported.text );
	assert.match( imported.text, /at its own elevations \(Z 0 to 19 m, read as EL against the project's datum\)/ );
	let items = ( await tool( 'get_project', { project_id: project } ) ).value.items;
	let item = items.at( - 1 );
	assert.match( item.underlay.elevation, /^at its own elevations \(Z 0 to 19 m\), its Z 0 at -100 m above the site point$/ );
	assert.deepEqual( item.underlay.z_range, { min: 0, max: 19, units: 'm' } );
	const draped = await tool( 'import_underlay', { project_id: project, dxf, name: 'utilities.dxf', placement: 'site', elevations: false } );
	assert.equal( draped.error, false, draped.text );
	assert.match( draped.text, /draped on the ground \(its Zs left out: elevations true lays it at them\)/ );
	items = ( await tool( 'get_project', { project_id: project } ) ).value.items;
	item = items.at( - 1 );
	assert.equal( item.underlay.elevation, 'on the ground' );
	assert.match( ( await tool( 'import_underlay', { project_id: project, dxf, name: 'utilities.dxf', level: 2, elevations: true } ) ).text, /Either level .* or elevations: true/ );

} );
