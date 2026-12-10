// node --test scripts/test-build-mcp-concrete.mjs: the MCP server's concrete tools beyond
// test-build-mcp.mjs (in World Drive's Worker under wrangler dev, on its own ports so its calls don't
// eat into that suite's hourly budget): lenient against (a number, "3", [ 2, 4 ], "[2,4]", "2,4",
// 'all'), against_item by geometry against two items, faces echoed with their compass directions, a
// datum given as datum_el and levels as *_el with replies in EL, top instead of height or depth,
// dowels cast in and drilled and epoxied (adhesive cartridges, a GPR scan), grout, add_embed (an
// anchor rod bolt circle with its plate and grout), takeoff grouped three ways with trucks per pour
// and CSV, add_concrete_batch ("$0" references, all or nothing, embeds in it), a stale version
// passing over appends only (parallel add_embed calls all landing), post-installed anchor rods,
// labels refused where one's already used, an ACI pour's reply in inches and feet, and a column on a
// footing moving, turning and going with it.
// TEST_BUILD_MCP_CONCRETE_PORT (7611 unless given).

import assert from 'node:assert/strict';
import { createHash, randomBytes } from 'node:crypto';
import { createServer } from 'node:http';
import { after, before, test } from 'node:test';
import { CLIENT_ID, makeKey, makeToken, serveKeys, startWorker } from './worker-harness.mjs';
import { logAppend, onlyAppended, onlyAppendedSince } from '../worker/drive/mcp-appends.js';

const PORT = Number( process.env.TEST_BUILD_MCP_CONCRETE_PORT ) || 7611;
const REDIRECT = 'https://claude.ai/api/mcp/auth_callback';

let server, keys, googleKey, upstream, tokens, project, ownerCookie;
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
async function tool( name, args ) {

	const res = await call( '/mcp', { method: 'POST', body: { jsonrpc: '2.0', id: ++ rpcId, method: 'tools/call', params: { name, arguments: args } }, headers: { Authorization: `Bearer ${ tokens.access_token }`, Accept: 'application/json, text/event-stream' } } );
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

const listed = async () => ( await tool( 'get_project', { project_id: project } ) ).value;
const ok = result => {

	assert.equal( result.error, false, result.text );
	return result;

};

before( async () => {

	upstream = createServer( ( req, res ) => res.end( '[]' ) );
	await new Promise( resolve => upstream.listen( 0, '127.0.0.1', resolve ) );
	googleKey = await makeKey( 'mcp-concrete-key' );
	keys = await serveKeys( [ googleKey.jwk ] );
	server = await startWorker( { port: PORT, config: 'wrangler.drive.jsonc', vars: {
		GOOGLE_MAPS_API_KEY: '', GOOGLE_CLIENT_ID: CLIENT_ID, GOOGLE_JWKS_URL: keys.url, STRIPE_WEBHOOK_SECRET: 'whsec_x', ADMIN_EMAILS: 'boss@example.com',
		MCP_HOURLY: '300', BUILD_LAYOUT_LIMIT: '5', SEARCH_UPSTREAM: `http://127.0.0.1:${ upstream.address().port }/search`, MAP_TILES_UPSTREAM: `http://127.0.0.1:${ upstream.address().port }`,
	} } );
	// The owner connects as Claude does.
	const session = await call( '/build/api/session', { method: 'POST', body: { credential: await makeToken( googleKey, { sub: 'boss', email: 'boss@example.com', name: 'Boss' } ) }, headers: { Origin: server.base } } );
	const cookie = `__Host-wd_session=${ /^__Host-wd_session=([\w-]{43});/.exec( session.headers.get( 'Set-Cookie' ) ?? '' )[ 1 ] }`;
	ownerCookie = cookie;
	const client = ( await call( '/oauth/register', { method: 'POST', body: { redirect_uris: [ REDIRECT ], client_name: 'test' } } ) ).json;
	const verifier = b64url( randomBytes( 32 ) );
	const params = { response_type: 'code', client_id: client.client_id, redirect_uri: REDIRECT, code_challenge: b64url( createHash( 'sha256' ).update( verifier ).digest() ), code_challenge_method: 'S256', state: 's', scope: 'build', resource: `${ server.base }/mcp` };
	const allowed = await call( '/oauth/authorize', { method: 'POST', form: { ...params, decision: 'allow' }, headers: { Cookie: cookie, Origin: server.base } } );
	assert.equal( allowed.status, 302, allowed.text );
	const code = new URL( allowed.headers.get( 'Location' ) ).searchParams.get( 'code' );
	tokens = ( await call( '/oauth/token', { method: 'POST', form: { grant_type: 'authorization_code', code, redirect_uri: REDIRECT, client_id: client.client_id, code_verifier: verifier } } ) ).json;
	assert.ok( tokens?.access_token );

} );

after( () => {

	server?.stop();
	keys?.close();
	upstream?.close();

} );

test( 'datum_el, levels as EL; a pedestal against two existing blocks with cast-in dowels, grout and anchor rods', async () => {

	const made = ok( await tool( 'create_project', { name: 'Pedestal', blank: true, datum_el: 100 } ) );
	project = made.value.project_id;
	assert.equal( made.value.datum, 'site point = EL 100.000' );
	assert.match( ( await tool( 'create_project', { name: 'x', blank: true, datum: 1, datum_el: 2 } ) ).text, /datum and datum_el are the same thing/ );
	const e1 = ok( await tool( 'add_existing', { project_id: project, east: - 0.75, north: 0, width: 0.5, length: 1, bottom_el: 99.5, top_el: 100.5 } ) );
	assert.match( e1.text, /its bottom at -0\.500 m \(EL 99\.500\), its top at 0\.500 m \(EL 100\.500\)/ );
	ok( await tool( 'add_existing', { project_id: project, east: 0.75, north: 0, width: 0.5, length: 1, bottom_el: 99.5, top_el: 100.5 } ) );
	// A footing under it by its top's EL, not its depth.
	const footing = ok( await tool( 'add_concrete', { project_id: project, element: 'pad-footing', east: 0, north: 0, width: 2.5, length: 2.5, bottom_el: 99, top_el: 99.5, pour: 'Pour 1' } ) );
	assert.match( footing.text, /a pad footing 2\.50 × 2\.50 m, 0\.50 m deep, its bottom at -1 m \(EL 99\.000\), its top at -0\.5 m \(EL 99\.500\).*In Pour 1\./ );
	let { version, items } = await listed();
	assert.deepEqual( items[ 2 ].params.pour, 'Pour 1' );
	// The pedestal: on the footing, its top by EL, against both blocks (a JSON string of indexes).
	const pedestal = ok( await tool( 'add_concrete', { project_id: project, version, element: 'column', east: 0, north: 0, width: 1, on: 2, top_el: 100.5, against_item: '[0,1]', dowels: { size: '15M', count: 4, face: 'top' }, grout: { thickness: 0.025, type: 'non-shrink' }, pour: 'Pour 2', label: 'P1' } ) );
	assert.match( pedestal.text, /1000 × 1000 mm column, 1\.00 m tall, standing on F1 \(dowelled into it\), its top at 0\.5 m \(EL 100\.500\)/ );
	assert.match( pedestal.text, /faces 2 \(east\) and 4 \(west\) cast against E1 and E2 \(face 4 on E1; face 2 on E2\) \([\d.]+ m² less\); formed 1 \(north\) and 3 \(south\)/ );
	assert.match( pedestal.text, /Cast-in dowels: 4 15M into F1, \d+ mm in and \d+ mm out/ );
	assert.match( pedestal.text, /Grout: Non-shrink grout 25 mm on 1\.00 m²: 0\.025 m³, 3 × 25 kg bags/ );
	assert.match( pedestal.text, /In Pour 2\./ );
	// Clamps on the formed faces only.
	assert.match( pedestal.text, /Job-built ply with column clamps on 2 faces, no clamps \(cast against on the others\)/ );
	( { version, items } = await listed() );
	const saved = items[ 3 ];
	// Standing on a footing at a level, its levels are known too (and as EL).
	assert.deepEqual( [ saved.bottom, saved.top, saved.bottom_el, saved.top_el ], [ - 0.5, 0.5, 99.5, 100.5 ] );
	// Its footing shown poured and stripped, as the editor shows it (not formed under a pedestal).
	assert.equal( items[ 2 ].params.stage, 'stripped' );
	assert.ok( ! pedestal.text.includes( 'footing it stands on is shown not yet poured' ) );
	assert.deepEqual( [ saved.params.against, saved.params.faceOrder, saved.params.dowelFace, saved.params.dowelCount, saved.params.grout, saved.params.pour, saved.params.height ], [ [ 2, 4 ], 'front', 'top', 4, 0.025, 'Pour 2', 1 ] );
	// Anchor rods in its top: a bolt circle under a grouted plate.
	const rods = ok( await tool( 'add_embed', { project_id: project, version, into: 3, count: 4, diameter: 0.4, embed: 0.3, projection: 0.15, plate: { width: 0.5, length: 0.5, thickness: 0.025 }, grout: { thickness: 0.03 } } ) );
	assert.match( rods.text, /^Placed AR1 \(index 4\), 4 3\/4" anchor rods in a 400 mm bolt circle into P1 \(cast in\), its top at 0\.5 m \(EL 100\.500\)\. Rods: AR1-1: 4 × 3\/4" × 490 mm/ );
	assert.match( rods.text, /12 nuts, 12 washers, a setting template, a 500 mm × 500 mm × 25 mm base plate/ );
	assert.match( rods.text, /Non-shrink grout under the plate, 30 mm: 0\.011 m³, 1 × 25 kg bag/ );
	assert.match( rods.text, /ACI 318-19 Chapter 17 \/ CSA A23\.3-19 Annex D/ );
	( { version, items } = await listed() );
	assert.deepEqual( [ items[ 4 ].element, items[ 4 ].into, items[ 4 ].rods, items[ 4 ].params ], [ 'embed', 3, 4, { label: 'AR1', diameter: 0.4, plateWidth: 0.5, plateLength: 0.5, grout: 0.03, on: items[ 3 ].id } ] );
	assert.match( ( await tool( 'add_embed', { project_id: project, east: 0, north: 0 } ) ).text, /into \(the index of the pour or existing structure\), or east, north and top/ );
	assert.match( ( await tool( 'add_embed', { project_id: project, version, into: 3, top: 1 } ) ).text, /leave top out with into/ );
	// An embed plate on its west face: the rods level into it, two 20M at each rod.
	const side = ok( await tool( 'add_embed', { project_id: project, version, into: 3, face: 'west', level_el: 100.2, along: 0.05, turn: 15, pattern: 'grid', rows: 2, cols: 2, spacing: [ 0.2, 0.15 ], embed: 0.3, projection: 0.1, bars: { per_rod: 2, size: '20M', length: 0.8 }, label: 'AR-W' } ) );
	assert.match( side.text, /face 4 \(west/, side.text );
	assert.match( side.text, /AR-W-B/, side.text );
	( { version, items } = await listed() );
	const w = items.find( i => i.label === 'AR-W' );
	// below 0.3 is the default, so it isn't saved; the listing gives it.
	assert.deepEqual( [ w.params.face, w.params.below, w.params.along, w.params.turn, w.params.barsPerRod, w.params.barLength ], [ 4, undefined, 0.05, 15, 2, 0.8 ] );
	assert.deepEqual( [ w.face, w.below, w.along, w.turn ], [ 4, 0.3, 0.05, 15 ] );
	assert.match( w.face_words, /face 4 \(west/ );
	assert.match( ( await tool( 'add_embed', { project_id: project, version, into: 3, face: 4, below: 0.3, grout: { thickness: 0.03 } } ) ).text, /grout/ );
	assert.match( ( await tool( 'add_embed', { project_id: project, version, into: 3, turn: 10 } ) ).text, /face/ );
	// Taken out again, so the takeoff below is as it was.
	ok( await tool( 'remove_items', { project_id: project, version, indexes: [ items.indexOf( w ) ] } ) );

} );

test( 'drilled and epoxied into existing work: adhesive cartridges, GPR; refusals name the faces', async () => {

	ok( await tool( 'add_existing', { project_id: project, east: 10, north: 0, width: 2, length: 2, bottom: 0, top: 1, label: 'E3' } ) );
	let { version, items } = await listed();
	const e3 = items.findIndex( i => i.label === 'E3' );
	const column = ok( await tool( 'add_concrete', { project_id: project, version, element: 'column', east: 10, north: 0, width: 0.4, height: 2, on: e3, dowels: { size: '15M', count: 4, embed: 0.2, adhesive: 'HIT-RE 500' } } ) );
	assert.match( column.text, /standing on E3 \(existing: dowels drilled and epoxied into it\)/ );
	assert.match( column.text, /Dowels: 4 15M drilled and epoxied into E3 \(its top\), \d+ mm holes 200 mm deep.*adhesive about \d+ mL a hole: 1 × 500 mL cartridge of Hilti HIT-RE 500 V3 epoxy/ );
	assert.match( column.text, /GPR scan the existing concrete for bars before drilling/ );
	( { version, items } = await listed() );
	assert.deepEqual( [ items.at( - 1 ).params.adhesive, items.at( - 1 ).params.dowelCount, items.at( - 1 ).params.dowelEmbed ], [ 'HIT-RE500', 4, 0.2 ] );
	// get_project's rebar is the takeoff's: the dowels drilled and epoxied into E3 in it.
	const row = ok( await tool( 'takeoff', { project_id: project, group_by: 'label' } ) ).value.rows.find( r => r.group === items.at( - 1 ).label );
	assert.ok( row.rebar_by_size_kg[ '15M' ] > 0 );
	assert.equal( items.at( - 1 ).rebar_kg, row.rebar_kg );
	for ( const [ args, why ] of [
		[ { element: 'pad-footing', east: 30, north: 0, against_item: e3, version }, /against_item: none of its faces lies on item \d+ \(E3\) within 25 mm: give the faces by number \(against_faces: A pad's or column's: 1 front/ ],
		[ { element: 'pad-footing', east: 30, north: 0, against_item: e3 }, /version: the one get_project gave/ ],
		[ { element: 'pad-footing', east: 30, north: 0, against: [ 7 ] }, /it has 4 faces \(1 to 4\); there's no face 7\. A pad's or column's: 1 front/ ],
		[ { element: 'pad-footing', east: 30, north: 0, dowels: { size: '15M', adhesive: 'glue' } }, /dowels\.adhesive: HIT-RE500, HIT-HY200, epoxy/ ],
		[ { element: 'wall', points: [ { east: 30, north: 0 }, { east: 34, north: 0 } ], bottom: 0, height: 2, top: 3 }, /top/ ],
	] ) {

		const refused = await tool( 'add_concrete', { project_id: project, ...args } );
		assert.ok( refused.error, `${ JSON.stringify( args ) } was taken` );
		assert.match( refused.text, why );

	}

	// The same words across elements: top with height (its bottom under it), forms job-built or ply.
	ok( await tool( 'add_concrete', { project_id: project, element: 'wall', points: [ { east: 40, north: 0 }, { east: 44, north: 0 } ], height: 2, top: 3, forms: 'ply' } ) );
	( { items } = await listed() );
	assert.deepEqual( [ items.at( - 1 ).params.levelBy, items.at( - 1 ).params.bottom, items.at( - 1 ).params.height, items.at( - 1 ).params.forms ?? 'job-built' ], [ 'level', 1, 2, 'job-built' ] );
	ok( await tool( 'add_concrete', { project_id: project, element: 'pad-footing', east: 50, north: 0, forms: 'job-built' } ) );
	( { items } = await listed() );
	assert.equal( items.at( - 1 ).params.forms, 'ply' );

} );

test( 'against, leniently: a number, "3", [ 2, 4 ], "[2,4]", "2,4", \'all\'', async () => {

	const cases = [ [ 3, [ 3 ] ], [ '3', [ 3 ] ], [ [ 2, 4 ], [ 2, 4 ] ], [ '[2,4]', [ 2, 4 ] ], [ '2, 4', [ 2, 4 ] ], [ 'all', 'all' ] ];
	for ( const [ i, [ against, want ] ] of cases.entries() ) {

		const placed = await tool( 'add_concrete', { project_id: project, element: 'pad-footing', east: 40 + 4 * i, north: 0, against } );
		assert.equal( placed.error, false, `${ JSON.stringify( against ) }: ${ placed.text }` );
		assert.deepEqual( ( await listed() ).items.at( - 1 ).params.against, want, JSON.stringify( against ) );

	}

	const faces = ok( await tool( 'add_concrete', { project_id: project, element: 'pad-footing', east: 70, north: 0, heading: 90, against_faces: '1' } ) );
	// Turned to face east: its front is east.
	assert.match( faces.text, /face 1 \(east\) cast against existing work or the earth \([\d.]+ m² less\); formed 2 \(south\), 3 \(west\) and 4 \(north\)/ );

} );

test( 'takeoff: by status, label and pour, trucks per pour, CSV', async () => {

	const byPour = ok( await tool( 'takeoff', { project_id: project, group_by: 'pour', truck_m3: '8' } ) ).value;
	assert.equal( byPour.truck_m3, 8 );
	const groups = byPour.rows.map( r => r.group );
	assert.ok( groups.includes( 'Pour 1' ) && groups.includes( 'Pour 2' ) && groups.includes( '(no pour)' ), groups.join() );
	const two = byPour.rows.find( r => r.group === 'Pour 2' );
	assert.deepEqual( [ two.items, two.trucks, two.dowels, two.holes, two.anchor_rods ], [ [ 'P1', 'AR1' ], 1, 4, 0, { '3/4" × 490 mm': 4 } ] );
	// Only the plate's 30 mm: P1's own 25 mm under the plate isn't counted (the plate's grout is the grout there).
	assert.ok( two.grout_m3 > 0.005 && two.grout_m3 < 0.02 && two.grout_bags === 1, JSON.stringify( two ) );
	const none = byPour.rows.find( r => r.group === '(no pour)' );
	assert.ok( none.cartridges[ '500 mL HIT-RE500' ] === 1 && none.holes === 4, JSON.stringify( none ) );
	assert.ok( byPour.total.rebar_kg > 0 && byPour.total.order_yd3 > 0 && byPour.total.form_contact_m2 > 0 );
	assert.match( byPour.csv, /^pour,items,concrete m3,order m3,order yd3,waste %,trucks/ );
	assert.match( byPour.csv.split( '\n' ).at( - 1 ), /^total,/ );
	const byStatus = ok( await tool( 'takeoff', { project_id: project } ) ).value;
	assert.deepEqual( byStatus.rows.map( r => r.group ), [ 'new' ] );
	assert.ok( ok( await tool( 'takeoff', { project_id: project, group_by: 'label' } ) ).value.rows.some( r => r.group === 'AR1' ) );
	assert.match( ( await tool( 'takeoff', { project_id: project, group_by: 'colour' } ) ).text, /group_by/ );

} );

test( 'add_concrete_batch: "$0" references, one save, their takeoff; all or nothing', async () => {

	const before = ( await listed() ).items.length;
	const batch = ok( await tool( 'add_concrete_batch', { project_id: project, elements: [
		{ element: 'pad-footing', east: 0, north: 20, width: 1.5, length: 1.5, depth: 0.5, pour: 'Pour 3', label: 'BF' },
		{ element: 'column', east: 0, north: 20, width: 0.5, height: 2, on: '$0', pour: 'Pour 4', label: 'BC' },
	] } ) );
	assert.match( batch.text, new RegExp( `^\\[\\$0 = index ${ before }\\] Placed BF, a pad footing` ) );
	assert.match( batch.text, new RegExp( `\\[\\$1 = index ${ before + 1 }\\] Placed BC, a 500 × 500 mm column, 2\\.00 m tall, standing on BF` ) );
	assert.match( batch.text, /Together: \{"rows":\[\{"group":"Pour 3"/ );
	assert.equal( batch.text.match( /A planning aid, not a design/g ).length, 1 );
	const { items, version } = await listed();
	assert.equal( items.length, before + 2 );
	assert.equal( items.at( - 1 ).on, before );
	// One bad element: nothing placed.
	const bad = await tool( 'add_concrete_batch', { project_id: project, elements: [ { element: 'pad-footing', east: 0, north: 30 }, { element: 'column', east: 0, north: 30, against: [ 9 ] } ] } );
	assert.ok( bad.error );
	assert.match( bad.text, /^elements\[1\] \(column\): against: it has 4 faces.*Nothing was placed\./ );
	assert.equal( ( await listed() ).items.length, before + 2 );
	assert.match( ( await tool( 'add_concrete_batch', { project_id: project, elements: [ { element: 'column', east: 0, north: 30, on: '$0' } ] } ) ).text, /\$0 is element 0, not one placed before it/ );
	assert.match( ( await tool( 'add_concrete_batch', { project_id: project, elements: [ { element: 'column', east: 0, north: 20, on: before } ] } ) ).text, /version: an element names a get_project index/ );
	ok( await tool( 'add_concrete_batch', { project_id: project, version, elements: [ { element: 'column', east: 0.2, north: 20, width: 0.3, on: before } ] } ) );

} );

test( 'extruded pours and cut existing work with the concrete tools: on, against_item, add_embed, pour, grout, takeoff, batch', async () => {

	const { tools } = ( await call( '/mcp', { method: 'POST', body: { jsonrpc: '2.0', id: ++ rpcId, method: 'tools/list', params: {} }, headers: { Authorization: `Bearer ${ tokens.access_token }`, Accept: 'application/json, text/event-stream' } } ) ).json.result;
	// add_concrete's own top described, and an extrude's beside it.
	const top = tools.find( t => t.name === 'add_concrete' ).inputSchema.properties.top.description;
	assert.match( top, /instead of height \(wall, column\)/ );
	assert.match( top, /an extrude's top/ );

	project = ok( await tool( 'create_project', { name: 'Shapes and concrete', blank: true } ) ).value.project_id;
	const square = ( e, n, w, l = w ) => [ { east: e - w / 2, north: n - l / 2 }, { east: e + w / 2, north: n - l / 2 }, { east: e + w / 2, north: n + l / 2 }, { east: e - w / 2, north: n + l / 2 } ];
	// An existing extruded block (index 0): stood on, cast against, set in.
	ok( await tool( 'add_concrete', { project_id: project, element: 'extrude', status: 'existing', points: square( 0, 0, 4, 2 ), bottom: - 1, top: 0, label: 'X1' } ) );
	const v = async () => ( await listed() ).version;
	const wall = ok( await tool( 'add_concrete', { project_id: project, version: await v(), element: 'wall', points: [ { east: - 1.5, north: 0 }, { east: 1.5, north: 0 } ], height: 2, on: 0 } ) );
	assert.match( wall.text, /standing on X1 .*its top at 2 m/ );
	const pad = ok( await tool( 'add_concrete', { project_id: project, version: await v(), element: 'pad-footing', east: 0, north: 1.5, width: 1, length: 1, bottom: - 1, depth: 0.5, against_item: 0 } ) );
	assert.match( pad.text, /face 3 \(south\) cast against X1/ );
	const rods = ok( await tool( 'add_embed', { project_id: project, version: await v(), into: 0 } ) );
	assert.match( rods.text, /into X1 \(existing: drilled and epoxied\), its top at 0 m/ );

	// A 3 m existing block cut at 1 m: what stands on it sits at the cut; cast against it, 1 m of face.
	ok( await tool( 'add_existing', { project_id: project, points: square( 20, 0, 4, 2 ), bottom: 0, top: 3, label: 'E1' } ) );
	let { items, version } = await listed();
	const e1 = items.findIndex( i => i.label === 'E1' );
	ok( await tool( 'cut_existing', { project_id: project, version: ( await listed() ).version, index: e1, cut_at: 1 } ) );
	assert.match( ok( await tool( 'add_concrete', { project_id: project, version: await v(), element: 'wall', points: [ { east: 19, north: 0 }, { east: 21, north: 0 } ], height: 3, on: e1 } ) ).text, /its top at 4 m/ );
	const against = ok( await tool( 'add_concrete', { project_id: project, version: await v(), element: 'wall', points: [ { east: 18, north: 1.1 }, { east: 22, north: 1.1 } ], bottom: 0, height: 3, thickness: 0.2, against_item: e1 } ) );
	assert.match( against.text, /cast against E1 \(4\.0 m² less\)/ );

	// A new extrude against it by index, in a pour, grouted; another by face number; dowels refused.
	const block = ok( await tool( 'add_concrete', { project_id: project, version: await v(), element: 'extrude', points: square( 20, - 2, 2 ), bottom: 0, height: 2, against_item: e1, pour: 'Pour X', grout: { thickness: 0.02 } } ) );
	assert.match( block.text, /face 3 cast against E1 \(2\.00 m² less\)/ );
	assert.match( block.text, /Grout: Non-shrink grout 20 mm on 4\.00 m²/ );
	assert.match( block.text, /In Pour X\./ );
	ok( await tool( 'add_concrete', { project_id: project, element: 'extrude', points: square( 30, 0, 1 ), against_faces: '2,3', label: 'XF' } ) );
	( { items, version } = await listed() );
	assert.deepEqual( items.find( i => i.label === 'XF' ).against, [ 2, 3 ] );
	assert.deepEqual( [ items.at( - 2 ).pour, items.at( - 2 ).grout ], [ 'Pour X', 0.02 ] );
	assert.match( ( await tool( 'add_concrete', { project_id: project, element: 'extrude', points: square( 30, 5, 1 ), dowels: { size: '15M' } } ) ).text, /dowels: into what\? It's set on nothing/ );

	// An existing column on a footing, cut: its levels from what it stands on.
	ok( await tool( 'add_concrete', { project_id: project, element: 'pad-footing', east: 40, north: 0, width: 1, length: 1, depth: 0.5, bottom: 0, label: 'F9' } ) );
	( { items, version } = await listed() );
	ok( await tool( 'add_concrete', { project_id: project, version, element: 'column', east: 40, north: 0, width: 0.4, height: 2, on: items.length - 1, status: 'existing', label: 'C9' } ) );
	( { items, version } = await listed() );
	assert.match( ok( await tool( 'cut_existing', { project_id: project, version, index: items.length - 1, cut_at: 1.5 } ) ).text, /cut at 1\.500 m.*: 0\.160 m³ above it/ );

	// The takeoff: the extrude in its pour with its truck, E1's and C9's tops to come out.
	const byPour = ok( await tool( 'takeoff', { project_id: project, group_by: 'pour' } ) ).value;
	const x = byPour.rows.find( r => r.group === 'Pour X' );
	assert.deepEqual( [ x.items, x.concrete_m3, x.order_m3, x.trucks, x.form_contact_m2 ], [ [ 'X2' ], 8, 8.5, 2, 14 ] );
	assert.ok( Math.abs( x.grout_m3 - 0.08 ) < 1e-9 );
	assert.equal( byPour.rows.find( r => r.group === 'demo' ).demo_m3, 16.16 );

	// A batch: an existing extrude, a column on it and an extrude against it by "$0".
	const batch = ok( await tool( 'add_concrete_batch', { project_id: project, elements: [
		{ element: 'extrude', status: 'existing', points: square( 60, 0, 2 ), bottom: - 1, top: 0, label: 'BX' },
		{ element: 'column', east: 60, north: 0, width: 0.4, height: 1, on: '$0', label: 'BC' },
		{ element: 'extrude', points: square( 60, 1.5, 1 ), bottom: - 1, height: 1, against_item: '$0', label: 'BY', pour: 'Pour B' },
	] } ) );
	assert.match( batch.text, /\[\$0 = index \d+\] Placed BX \(index \d+\), existing: an extrude/ );
	assert.match( batch.text, /\[\$1 = index \d+\] Placed BC, .*standing on BX/ );
	assert.match( batch.text, /\[\$2 = index \d+\] Placed BY .*face 1 cast against BX \(1\.00 m² less\)/ );
	assert.match( batch.text, /Together: \{"rows":\[.*"group":"Pour B"/ );

} );

test( 'a stale version passes while every change since only appended: parallel add_embed calls all land; anything else refuses it', async () => {

	project = ok( await tool( 'create_project', { name: 'B2D2 pedestals', blank: true } ) ).value.project_id;
	ok( await tool( 'add_concrete', { project_id: project, element: 'column', east: 0, north: 0, width: 1.2, height: 1.5, label: 'P1' } ) );
	ok( await tool( 'add_existing', { project_id: project, east: 10, north: 0, width: 2, length: 2, bottom: 0, top: 1, label: 'E1' } ) );
	const { version } = await listed();
	// Six at once, all with the one version: none refused, none lost.
	const placed = await Promise.all( [ 0, 1, 2, 3, 4, 5 ].map( k => tool( 'add_embed', { project_id: project, version, into: k % 2, label: `AR${ k + 1 }` } ) ) );
	for ( const p of placed ) ok( p );
	let { items, version: now } = await listed();
	assert.equal( items.length, 8 );
	assert.deepEqual( items.slice( 2 ).map( i => i.label ).sort(), [ 'AR1', 'AR2', 'AR3', 'AR4', 'AR5', 'AR6' ] );
	for ( const item of items.slice( 2 ) ) assert.equal( item.into, ( Number( item.label.slice( 2 ) ) - 1 ) % 2, JSON.stringify( item ) );
	// A batch on the old version too (appends).
	ok( await tool( 'add_concrete_batch', { project_id: project, version, elements: [ { element: 'embed', into: 1, label: 'AR7' } ] } ) );
	// Batches at once (each read and made again over the others' saves): an extrude set on E1 with
	// its dowels into it, a block on that ("$0") and rods in it ("$1"); each lands whole, its "$n"
	// its own, nothing doubled or carried over from a try that lost.
	const square = ( e, n, w ) => [ { east: e - w / 2, north: n - w / 2 }, { east: e + w / 2, north: n - w / 2 }, { east: e + w / 2, north: n + w / 2 }, { east: e - w / 2, north: n + w / 2 } ];
	const batches = await Promise.all( [ 0, 1, 2, 3 ].map( k => tool( 'add_concrete_batch', { project_id: project, version, elements: [
		{ element: 'extrude', points: square( 9.5 + k * 0.3, 0, 0.25 ), on: 1, height: 0.5, label: `PX${ k }`, dowels: [ { into: 1, face: 'bottom', size: '15M', count: 1 } ] },
		{ element: 'extrude', points: square( 9.5 + k * 0.3, 0, 0.2 ), on: '$0', height: 0.3, label: `PY${ k }` },
		{ element: 'embed', into: '$1', size: 'M12', count: 1, embed: 0.1, label: `PR${ k }` },
	] } ) ) );
	for ( const b of batches ) ok( b );
	const after = ( await listed() ).items;
	assert.equal( after.length, 8 + 1 + 12 );
	for ( let k = 0; k < 4; k ++ ) {

		const [ x, y, r ] = [ `PX${ k }`, `PY${ k }`, `PR${ k }` ].map( label => after.findIndex( i => i.label === label ) );
		assert.ok( x >= 0 && y === x + 1 && r === x + 2, `${ k }: ${ x } ${ y } ${ r }` );
		assert.deepEqual( [ after[ x ].on, after[ y ].on, after[ r ].into ], [ 1, x, y ], JSON.stringify( after.slice( x, x + 3 ) ) );
		assert.equal( after[ x ].dowels.length, 1 );

	}

	// A move is not an append: the old versions are refused, the newest passes.
	( { version: now } = await listed() );
	ok( await tool( 'move_item', { project_id: project, version: now, index: 1, east: 12 } ) );
	const refused = await tool( 'add_embed', { project_id: project, version, into: 0 } );
	assert.ok( refused.error );
	assert.match( refused.text, /changed since those indexes were read \(something removed, moved or edited/ );
	assert.ok( ( await tool( 'add_embed', { project_id: project, version: now, into: 0 } ) ).error, 'the version before the move is stale too' );
	ok( await tool( 'add_embed', { project_id: project, version: ( await listed() ).version, into: 0, label: 'AR8' } ) );

} );

test( 'the append log: ids stamped in count as appending; a log saved with a loop in it (or made over a later version) ends, not hangs', () => {

	const before = [ { name: 'P1', east: 0 } ].map( i => JSON.stringify( i ) );
	assert.equal( onlyAppended( before, [ { name: 'P1', east: 0, id: 'abc' }, { name: 'AR1' } ] ), true );
	assert.equal( onlyAppended( before, [ { name: 'P1', east: 1 }, { name: 'AR1' } ] ), false );
	const layout = { items: [], extras: {} };
	logAppend( layout, { v: 20, from: 10, n: 1 } );
	logAppend( layout, { v: 30, from: 20, n: 2 } );
	assert.equal( onlyAppendedSince( layout, 30, 10 ), true );
	assert.equal( onlyAppendedSince( layout, 30, 15 ), false );
	// Saved by hand (or by an old editor) with entries that loop: left out, so the walk back ends.
	layout.extras.mcpAppends.push( { v: 40, from: 40 }, { v: 50, from: 60 }, { v: 60, from: 50 } );
	assert.equal( onlyAppendedSince( layout, 40, 10 ), false );
	assert.equal( onlyAppendedSince( layout, 60, 10 ), false );
	logAppend( layout, null );
	assert.equal( layout.extras.mcpAppends, undefined );

} );

test( 'add_embed install: post-installed (HIT-RE500 V3, embedded 200) into a new pedestal; holes and cartridges in the takeoff; in a batch with "$n"', async () => {

	let { items, version } = await listed();
	const p1 = items.findIndex( i => i.label === 'P1' );
	const e1 = items.findIndex( i => i.label === 'E1' );
	const post = ok( await tool( 'add_embed', { project_id: project, version, into: p1, size: 'M20', count: 4, diameter: 0.6, embed: 0.2, projection: 0.1, install: 'post-installed', adhesive: 'HIT-RE500 V3', label: 'PA1' } ) );
	assert.match( post.text, /into P1 \(post-installed: drilled and bonded\)/ );
	assert.match( post.text, /Rods: PA1-1: 4 × M20 × 340 mm \(200 mm embedded \+ 100 mm out \+ the nut and washer, threaded full length\)/ );
	assert.match( post.text, /4 nuts, 4 washers/ );
	assert.doesNotMatch( post.text, /template|GPR/ );
	assert.match( post.text, /4 holes 24 mm across, 200 mm deep; about \d+ mL of adhesive a hole, \d+ mL in all: 1 × 500 mL cartridge of Hilti HIT-RE 500 V3 epoxy/ );
	assert.match( post.text, /about 7 h at 20 °C/ );
	assert.match( post.text, /at least 21 days old/ );
	( { items, version } = await listed() );
	assert.deepEqual( [ items.at( - 1 ).install, items.at( - 1 ).adhesive, items.at( - 1 ).params.install, items.at( - 1 ).params.adhesive ], [ 'post-installed', 'HIT-RE500', 'post-installed', 'HIT-RE500' ] );
	// An adhesive alone into new concrete: post-installed. Into existing: install left unsaved.
	ok( await tool( 'add_embed', { project_id: project, version, into: p1, adhesive: 'HY200', label: 'PA2' } ) );
	ok( await tool( 'add_embed', { project_id: project, version, into: e1, adhesive: 'HY200', label: 'PA3' } ) );
	( { items, version } = await listed() );
	assert.deepEqual( [ items.at( - 2 ).params.install, items.at( - 2 ).params.adhesive ], [ 'post-installed', 'HIT-HY200' ] );
	assert.deepEqual( [ items.at( - 1 ).params.install, items.at( - 1 ).params.adhesive ], [ undefined, 'HIT-HY200' ] );
	for ( const [ args, why ] of [
		[ { into: e1, install: 'cast-in' }, /E1 is existing concrete: rods can only be drilled and bonded into it/ ],
		[ { into: p1, install: 'glued' }, /install: cast-in or post-installed/ ],
		[ { into: p1, install: 'cast-in', adhesive: 'epoxy' }, /adhesive: cast-in rods take none/ ],
		[ { into: p1, adhesive: 'glue' }, /adhesive: HIT-RE500, HIT-HY200, epoxy/ ],
	] ) {

		const refused = await tool( 'add_embed', { project_id: project, version, ...args } );
		assert.ok( refused.error, JSON.stringify( args ) );
		assert.match( refused.text, why );

	}

	const row = ok( await tool( 'takeoff', { project_id: project, group_by: 'label' } ) ).value.rows.find( r => r.group === 'PA1' );
	assert.deepEqual( [ row.holes, row.cartridges ], [ 4, { '500 mL HIT-RE500': 1 } ] );

	// A pedestal and its rods in one batch: "$0".
	const before = items.length;
	const batch = ok( await tool( 'add_concrete_batch', { project_id: project, elements: [
		{ element: 'column', east: 30, north: 0, width: 1.2, height: 1.5, label: 'P9', pour: 'Pour 9' },
		{ element: 'embed', into: '$0', size: 'M20', count: 4, diameter: 0.6, embed: 0.2, install: 'post-installed', adhesive: 'HIT-RE500', label: 'PA9' },
	] } ) );
	assert.match( batch.text, new RegExp( `\\[\\$1 = index ${ before + 1 }\\] Placed PA9 \\(index ${ before + 1 }\\), 4 M20 anchor rods in a 600 mm bolt circle into P9 \\(post-installed: drilled and bonded\\)` ) );
	assert.match( batch.text, /Together: \{"rows":\[.*"holes":4/ );
	( { items } = await listed() );
	assert.deepEqual( [ items.length, items.at( - 1 ).into ], [ before + 2, before ] );
	// All or nothing, and "$n" only to one before it.
	assert.match( ( await tool( 'add_concrete_batch', { project_id: project, elements: [ { element: 'embed', into: '$0' } ] } ) ).text, /elements\[0\] \(embed\): \$0 is element 0, not one placed before it/ );
	const bad = await tool( 'add_concrete_batch', { project_id: project, elements: [ { element: 'column', east: 40, north: 0 }, { element: 'embed', into: '$0', install: 'nailed' } ] } );
	assert.match( bad.text, /elements\[1\] \(embed\): install/ );
	assert.equal( ( await listed() ).items.length, before + 2 );
	assert.match( ( await tool( 'add_concrete_batch', { project_id: project, elements: [ { element: 'embed', into: 0 } ] } ) ).text, /version: an element names a get_project index/ );

} );

test( 'move_item and remove_items: anchor rods set in a pour move, turn and go with it', async () => {

	let { items, version } = await listed();
	const before = items.length;
	ok( await tool( 'add_concrete_batch', { project_id: project, version, elements: [
		{ element: 'column', east: 50, north: 5, width: 0.8, height: 1.2, label: 'P20' },
		{ element: 'embed', into: '$0', rows: 2, cols: 2, spacing: 0.3, label: 'AR20' },
	] } ) );
	( { items, version } = await listed() );
	const rods = items.findIndex( i => i.label === 'AR20' );
	// The rods off its middle, so a turn swings them round it.
	ok( await tool( 'move_item', { project_id: project, version, index: rods, east: 50.2, north: 5 } ) );
	( { items, version } = await listed() );
	const moved = ok( await tool( 'move_item', { project_id: project, version, index: before, east: 60, north: 0, heading: 90 } ) );
	assert.match( moved.text, /AR20 \(set in it\) moved with it/ );
	( { items, version } = await listed() );
	assert.deepEqual( [ items[ rods ].east, items[ rods ].north, items[ rods ].heading ], [ 60, - 0.2, 90 ] );
	const gone = ok( await tool( 'remove_items', { project_id: project, version, indexes: [ before ] } ) );
	assert.match( gone.text, /Removed 2: / );
	( { items } = await listed() );
	assert.equal( items.length, before );
	assert.ok( ! items.some( i => i.label === 'AR20' || i.label === 'P20' ) );

} );

test( 'with a datum: an extruded pour\'s reply gives its levels as EL too', async () => {

	project = ok( await tool( 'create_project', { name: 'Thrust block', blank: true, datum_el: 50 } ) ).value.project_id;
	const block = ok( await tool( 'add_concrete', { project_id: project, element: 'extrude', points: [ { east: - 1.5, north: - 1 }, { east: 1, north: - 1 }, { east: 1.5, north: 0 }, { east: 1, north: 1 }, { east: - 1.5, north: 1 } ], bottom_el: 48.8, top_el: 49.9, label: 'TB1' } ) );
	assert.match( block.text, /its bottom at -1\.200 m \(EL 48\.800\), its top at -0\.100 m \(EL 49\.900\)/ );

} );

test( 'labels are one pour\'s alone: add_concrete and add_concrete_batch refuse one already used, naming it', async () => {

	project = ok( await tool( 'create_project', { name: 'Labels', blank: true } ) ).value.project_id;
	ok( await tool( 'add_concrete', { project_id: project, element: 'column', east: 0, north: 0, label: 'C32' } ) );
	const again = await tool( 'add_concrete', { project_id: project, element: 'column', east: 5, north: 0, label: 'c32' } );
	assert.equal( again.error, true );
	assert.match( again.text, /label: there's a C32 already \(index 0\): give another label, or leave it out for the next free one/ );
	// In a batch: the second C32 clashes with the first, and nothing is placed.
	const batch = await tool( 'add_concrete_batch', { project_id: project, elements: [ { element: 'column', east: 10, north: 0, label: 'C40' }, { element: 'column', east: 12, north: 0, label: 'C40' } ] } );
	assert.equal( batch.error, true );
	assert.match( batch.text, /elements\[1\] \(column\): label: there's a C40 already \(index 1\).*Nothing was placed\./ );
	// Across kinds too: anchor rods, extruded pours and existing work share them.
	assert.match( ( await tool( 'add_existing', { project_id: project, east: 20, north: 0, width: 1, length: 1, label: 'C32' } ) ).text, /there's a C32 already/ );
	assert.match( ( await tool( 'add_concrete', { project_id: project, element: 'extrude', points: [ { east: 30, north: 0 }, { east: 31, north: 0 }, { east: 31, north: 1 } ], height: 1, label: 'C32' } ) ).text, /there's a C32 already/ );
	const { items } = await listed();
	assert.equal( items.length, 1 );
	// Left out, the next free one, past those of any kind.
	ok( await tool( 'add_concrete', { project_id: project, element: 'column', east: 40, north: 0 } ) );
	assert.equal( ( await listed() ).items.at( - 1 ).label, 'C33' );

} );

test( 'an ACI pour\'s reply gives its sizes in inches and feet, # bars, not mm', async () => {

	const pad = ok( await tool( 'add_concrete', { project_id: project, element: 'pad-footing', east: 60, north: 0, width: 1.8, length: 1.8, depth: 0.15, code: 'aci', bars: { size: '#5', spacing: 0.3 } } ) );
	assert.ok( ! /\d mm\b/.test( pad.text ), pad.text.match( /.{80}\d mm\b.{20}/ )?.[ 0 ] );
	assert.match( pad.text, /#5/ );
	const { version, items } = await listed();
	const column = ok( await tool( 'add_concrete', { project_id: project, version, element: 'column', on: items.length - 1, east: 60, north: 0, width: 0.3, height: 6, code: 'aci', bars: { size: '#8', count: 4 } } ) );
	assert.ok( ! /\d mm\b/.test( column.text ), column.text.match( /.{80}\d mm\b.{20}/ )?.[ 0 ] );
	assert.match( column.text, /\d+(-\d+\/\d+)? in\b|\d+'-\d+"/ );

} );

test( 'move_item and remove_items: a column standing on a footing moves and turns with it, its rods too, and goes with it', async () => {

	let { items, version } = await listed();
	const before = items.length;
	ok( await tool( 'add_concrete_batch', { project_id: project, version, elements: [
		{ element: 'pad-footing', east: 80, north: 0, width: 2, length: 2, depth: 0.5, label: 'F50' },
		{ element: 'column', on: '$0', east: 80.2, north: 0, width: 0.6, height: 1.2, label: 'P50' },
		{ element: 'embed', into: '$1', rows: 2, cols: 2, spacing: 0.3, label: 'AR50' },
	] } ) );
	( { items, version } = await listed() );
	const moved = ok( await tool( 'move_item', { project_id: project, version, index: before, east: 90, north: 0, heading: 90 } ) );
	assert.match( moved.text, /P50 \(standing on it\), AR50 \(set in P50\) moved with it/ );
	( { items, version } = await listed() );
	// 200 mm east of the footing's middle, turned a quarter: 200 mm south of it.
	const column = items.find( i => i.label === 'P50' );
	assert.deepEqual( [ column.east, column.north, column.heading ], [ 90, - 0.2, 90 ] );
	const rods = items.find( i => i.label === 'AR50' );
	assert.deepEqual( [ rods.east, rods.north, rods.heading ], [ 90, - 0.2, 90 ] );
	const gone = ok( await tool( 'remove_items', { project_id: project, version, indexes: [ before ] } ) );
	assert.match( gone.text, /^Removed 3: .* P50 \(standing on F50\), AR50 \(set in P50\) went with it\./ );
	assert.equal( ( await listed() ).items.length, before );

} );

test( 'edit_item: an extruded pour changed in place keeps its index, its id and the rods set in it', async () => {

	const square = ( e, n, w ) => [ { east: e - w / 2, north: n - w / 2 }, { east: e + w / 2, north: n - w / 2 }, { east: e + w / 2, north: n + w / 2 }, { east: e - w / 2, north: n + w / 2 } ];
	let { items, version } = await listed();
	ok( await tool( 'add_concrete_batch', { project_id: project, version, elements: [
		{ element: 'extrude', points: square( 70, 0, 2 ), bottom: 0, height: 1, label: 'PED9' },
		{ element: 'embed', into: '$0', rows: 2, cols: 2, spacing: 0.3, label: 'AR9' },
	] } ) );
	( { items, version } = await listed() );
	const at = items.findIndex( i => i.label === 'PED9' );
	const count = items.length;

	// Index alone: its settings, by name, nothing saved.
	const shown = ok( await tool( 'edit_item', { project_id: project, version, index: at } ) );
	assert.equal( shown.value.settings.height, 1 );
	assert.equal( shown.value.settings.levelBy, 'level' );
	assert.equal( ( await listed() ).version, version );

	// Taller, and bars for its faces both ways: both entries stand.
	const edited = ok( await tool( 'edit_item', { project_id: project, version, index: at, set: { height: 1.5, bars: { faces: [ { face: 'all', size: '20M', spacing: 0.2, horizontal: false }, { face: 'all', size: '15M', spacing: 0.3, vertical: false } ] } } } ) );
	assert.match( edited.text, /Edited PED9 in place: height 1 -> 1\.5/ );
	( { items, version } = await listed() );
	assert.equal( items.length, count, 'nothing added or taken away' );
	assert.equal( items[ at ].label, 'PED9' );
	assert.ok( items.some( i => i.label === 'AR9' ), 'the anchor rods are still set in it' );
	const settings = ( await tool( 'edit_item', { project_id: project, version, index: at } ) ).value.settings;
	assert.equal( settings.height, 1.5 );
	assert.equal( settings.bars.faces.length, 2 );

	// Kept within limits, said so; an unknown name refused; null back to the default.
	const clamped = ok( await tool( 'edit_item', { project_id: project, version, index: at, set: { height: 99 } } ) );
	assert.match( clamped.text, /height 1\.5 -> 30 \(asked 99\)/ );
	( { version } = await listed() );
	const unknown = await tool( 'edit_item', { project_id: project, version, index: at, set: { colour: 'red' } } );
	assert.ok( unknown.error );
	assert.match( unknown.text, /colour: not a setting of PED9/ );
	ok( await tool( 'edit_item', { project_id: project, version, index: at, set: { bars: null } } ) );
	( { version } = await listed() );
	assert.equal( ( await tool( 'edit_item', { project_id: project, version, index: at } ) ).value.settings.bars, null );

	// Not something it doesn't edit.
	ok( await tool( 'add_laydown_area', { project_id: project, east: 70, north: 10, width: 5, length: 5, label: 'LD9' } ) );
	( { items, version } = await listed() );
	const note = await tool( 'edit_item', { project_id: project, version, index: items.length - 1, set: { label: 'LD10' } } );
	assert.ok( note.error );
	assert.match( note.text, /isn't one edit_item changes/ );

} );

test( 'edit_item takes points as get_project gives them, links by index, bars merged, bulkheads in words; refuses what it can\'t keep, and says new checks', async () => {

	const box = ( e, n, w, l = w ) => [ { east: e - w / 2, north: n - l / 2 }, { east: e + w / 2, north: n - l / 2 }, { east: e + w / 2, north: n + l / 2 }, { east: e - w / 2, north: n + l / 2 } ];
	let { items, version } = await listed();
	ok( await tool( 'add_concrete_batch', { project_id: project, version, elements: [
		{ element: 'extrude', points: box( 150, 0, 2, 1 ), bottom: 0, height: 1, label: 'XB1', bars: { top: { size: '15M', spacing: 0.3 }, bottom: { size: '15M', spacing: 0.3 } } },
		{ element: 'extrude', points: box( 160, 0, 2 ), bottom: 0, height: 1, label: 'XB2' },
		{ element: 'embed', into: '$1', face: 'east', rows: 1, cols: 2, spacing: 0.3, label: 'XR2' },
	] } ) );
	ok( await tool( 'add_existing', { project_id: project, east: 170, north: 0, width: 2, length: 2, bottom: 0, top: 1, label: 'XE3' } ) );
	ok( await tool( 'add_trench', { project_id: project, points: [ { east: 180, north: 0 }, { east: 186, north: 0 } ] } ) );
	( { items, version } = await listed() );
	const at = label => items.findIndex( i => i.label === label );
	const [ b1, b2, e3 ] = [ at( 'XB1' ), at( 'XB2' ), at( 'XE3' ) ];
	const trench = items.length - 1;
	const edit = async ( index, set ) => {

		const result = await tool( 'edit_item', { project_id: project, version, index, set } );
		if ( ! result.error ) ( { items, version } = await listed() );
		return result;

	};

	// Its outline as get_project gives points, on the site: kept as given (4 x 1 m now).
	const wider = ok( await edit( b1, { points: box( 150, 0, 4, 1 ) } ) );
	assert.match( wider.text, /Edited XB1 in place: points/ );
	assert.equal( items[ b1 ].area, 4 );
	assert.deepEqual( items[ b1 ].points, box( 150, 0, 4, 1 ) );
	// One whose edges cross, refused, nothing changed.
	const was = version;
	const crossed = await edit( b1, { points: [ { east: 148, north: - 0.5 }, { east: 152, north: 0.5 }, { east: 152, north: - 0.5 }, { east: 148, north: 0.5 } ] } );
	assert.ok( crossed.error );
	assert.match( crossed.text, /points: couldn't take them as given/ );
	assert.equal( ( await listed() ).version, was );
	// A trench's path of one point: refused in words, not "Something went wrong".
	const short = await edit( trench, { points: [ { east: 180, north: 0 } ] } );
	assert.ok( short.error );
	assert.match( short.text, /points: 2 to \d+ points along its path/ );

	// Bars merged: its faces' bars added, its top and bottom mats kept; a cage as add_concrete takes it.
	ok( await edit( b1, { bars: { faces: { face: 'all', size: '15M', spacing: 0.3 } } } ) );
	let settings = ( await tool( 'edit_item', { project_id: project, version, index: b1 } ) ).value.settings;
	assert.deepEqual( Object.keys( settings.bars ).sort(), [ 'bottom', 'faces', 'top' ] );
	ok( await edit( b1, { bars: { cage: { size: '20M', spacing: 0.2, face_size: '15M', face_spacing: 0.3 }, top: null } } ) );
	settings = ( await tool( 'edit_item', { project_id: project, version, index: b1 } ) ).value.settings;
	assert.deepEqual( settings.bars.cage, { size: '20M', spacing: 0.2, faceSize: '15M', faceSpacing: 0.3 } );
	assert.equal( settings.bars.top, undefined, 'a part given null goes' );
	assert.ok( settings.bars.bottom && settings.bars.faces );
	const junk = await edit( b1, { bars: { faces: 'all' } } );
	assert.ok( junk.error );
	assert.match( junk.text, /bars\.faces: couldn't take "all"/ );

	// Bulkheads in the P panel's words.
	ok( await edit( b1, { bulkheads: '2 keyway 15M@300 x600; 4' } ) );
	settings = ( await tool( 'edit_item', { project_id: project, version, index: b1 } ) ).value.settings;
	assert.deepEqual( settings.bulkheads.map( b => b.face ), [ 2, 4 ] );
	assert.equal( settings.bulkheads[ 0 ].size, '15M' );
	assert.ok( ( await edit( b1, { bulkheads: '2 keyway 12M@300' } ) ).error );

	// A label another has, refused.
	const taken = await edit( b1, { label: 'XB2' } );
	assert.ok( taken.error );
	assert.match( taken.text, /label: there's a XB2 already/ );

	// Dowels into another by its index (as its id), and set on it by index; a level kept but unused said so.
	ok( await edit( b2, { dowels: [ { into: e3, face: 4, size: '20M', count: 4 } ] } ) );
	settings = ( await tool( 'edit_item', { project_id: project, version, index: b2 } ) ).value.settings;
	assert.equal( settings.dowels[ 0 ].into, items[ e3 ].id );
	// XB2's west face isn't on XE3 (10 m away): get_project says its dowels place none.
	assert.ok( items[ b2 ].checks?.some( c => /^warn: Dowels 1 .*none placed/.test( c ) ), JSON.stringify( items[ b2 ].checks ) );
	const onIt = ok( await edit( b2, { on: e3, levelBy: 'footing' } ) );
	assert.match( onIt.text, /on "" -> "i\w+"/ );
	assert.equal( items[ b2 ].on, e3 );
	const unused = ok( await edit( b2, { bottom: 0.5 } ) );
	assert.match( unused.text, /bottom .* \(kept, but not used while levelBy is 'footing'/ );
	const nowhere = await edit( b2, { on: 'NOPE' } );
	assert.ok( nowhere.error );
	assert.match( nowhere.text, /on: no item "NOPE"/ );

	// Rods: face in words; a face it hasn't got, or set in a trench, refused.
	const rods = at( 'XR2' );
	ok( await edit( rods, { face: 'north' } ) );
	assert.equal( ( await tool( 'edit_item', { project_id: project, version, index: rods } ) ).value.settings.face, 3, 'its north face: its third, from its first point (south-west)' );
	const noFace = await edit( rods, { face: 9 } );
	assert.ok( noFace.error );
	assert.match( noFace.text, /face: XB2 has no face 9; its faces: / );
	const inTrench = await edit( rods, { on: trench } );
	assert.ok( inTrench.error );
	assert.match( inTrench.text, /on: item \d+ is .*not a concrete pour/ );

	// New points: what names its faces by number is said, to check.
	const reshaped = ok( await edit( b2, { points: [ { east: 159, north: - 1 }, { east: 160, north: - 1.5 }, { east: 161, north: - 1 }, { east: 161, north: 1 }, { east: 159, north: 1 } ] } ) );
	assert.match( reshaped.text, /may be other faces now: check dowels 1 \(face 4\), XR2 \(face 3\)/ );

	// An existing structure's join: a name it can't keep, refused (not "not a setting").
	const joined = await edit( e3, { joined: 'J 1' } );
	assert.ok( joined.error );
	assert.match( joined.text, /joined: a join's name/ );
	ok( await edit( e3, { joined: 'J1' } ) );

} );

test( 'move_item leaves what a locked follower carries, and won\'t move rods in a side face; remove_items names what stood on or was dowelled into what went', async () => {

	const box = ( e, n, w ) => [ { east: e - w / 2, north: n - w / 2 }, { east: e + w / 2, north: n - w / 2 }, { east: e + w / 2, north: n + w / 2 }, { east: e - w / 2, north: n + w / 2 } ];
	let { items, version } = await listed();
	const first = items.length;
	ok( await tool( 'add_concrete_batch', { project_id: project, version, elements: [
		{ element: 'pad-footing', east: 200, north: 0, width: 2, length: 2, label: 'LF' },
		{ element: 'column', east: 200, north: 0, on: '$0', label: 'LC' },
		{ element: 'embed', into: '$1', count: 4, diameter: 0.25, label: 'LR' },
		{ element: 'extrude', points: box( 210, 0, 2 ), bottom: 0, height: 1, label: 'LX' },
		{ element: 'embed', into: '$3', face: 'east', rows: 1, cols: 2, spacing: 0.3, label: 'LXR' },
	] } ) );
	// The column locked in the editor.
	const data = ( await call( `/build/api/layouts/${ project }`, { headers: { Cookie: ownerCookie } } ) ).json.data;
	data.items[ first + 1 ].locked = true;
	assert.equal( ( await call( `/build/api/layouts/${ project }`, { method: 'PUT', body: { data }, headers: { Cookie: ownerCookie, Origin: server.base } } ) ).status, 200 );
	( { items, version } = await listed() );
	const moved = ok( await tool( 'move_item', { project_id: project, version, index: first, east: 205 } ) );
	assert.match( moved.text, /LC \(standing on it\) is locked in the editor, so stayed where it was, with what's on or in it\./ );
	( { items, version } = await listed() );
	assert.deepEqual( [ items[ first ].east, items[ first + 1 ].east, items[ first + 2 ].east ], [ 205, 200, 200 ], 'the column stayed, and its rods with it' );

	// Rods in a side face: east and north don't place them.
	const faceRods = first + 4;
	assert.ok( items[ faceRods ].plate_middle, JSON.stringify( items[ faceRods ] ) );
	assert.equal( items[ faceRods ].plate_middle.east, 211 );
	const refused = await tool( 'move_item', { project_id: project, version, index: faceRods, east: 300 } );
	assert.ok( refused.error );
	assert.match( refused.text, /LXR are set in a side face \(face 2\).*edit_item moves them on it/ );

	// Existing work with an extruded pour set on it, dowelled into it: removed, the pour stays and says so.
	ok( await tool( 'add_existing', { project_id: project, east: 220, north: 0, width: 3, length: 3, bottom: - 1, top: 0, label: 'LE' } ) );
	( { items, version } = await listed() );
	const work = items.length - 1;
	ok( await tool( 'add_concrete', { project_id: project, version, element: 'extrude', points: box( 220, 0, 1 ), on: work, height: 1, label: 'LS', dowels: [ { into: work, face: 'bottom', count: 4, size: '15M' } ] } ) );
	( { items, version } = await listed() );
	const gone = ok( await tool( 'remove_items', { project_id: project, version, indexes: [ work ] } ) );
	assert.match( gone.text, /^Removed 1: .*LS stood on LE: on the ground under it now; its dowels into LE go\./ );

} );
