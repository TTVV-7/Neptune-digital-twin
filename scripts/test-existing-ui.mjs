// npm run test:existing-ui: building on existing concrete in a real browser, against the Vite dev
// server with no Google tiles (every request that isn't to the local server is blocked). The
// project's datum typed in the Show panel (src/datum-setting.js): the P panels' levels as EL, and
// taking EL; the Existing structure tool (src/existing.js) clicked round an outline, hatched grey,
// its levels set as EL, demo drawn red; an existing pour's P panel down to its size, level, status
// and notes; a new block in the notch of an existing L-shaped foundation, its faces against it found
// (Faces against existing work), formed on its other two, dowels drilled and epoxied into the L on
// both faces and in its bar list; a column dropped on an existing pedestal standing on it; a section
// through them labelled in geodetic EL; and saved and reloaded the same.
//
// Needs Playwright with Chromium (npm i -D playwright && npx playwright install chromium).
// TEST_VITE_PORT picks the port, or TEST_BASE=<url> uses a dev server that's already running;
// TEST_SCREENSHOTS=<folder> saves pictures.

import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { startVite } from './worker-harness.mjs';

const require = createRequire( import.meta.url );
const PORT = Number( process.env.TEST_VITE_PORT ) || 5199;
const SHOTS = process.env.TEST_SCREENSHOTS;
const LAYOUT_KEY = 'neptune-twin.layout.Neptune Terminals';
// Where it's laid out: open, level ground.
const AT = [ 1500, 1085 ];
// The existing L-shaped foundation, its corners from its middle (6 x 5 m, its foot 2 m wide, its
// upright 2 m wide), and the new block in its notch: 2 m square, its middle 3 m east and 3 m north of
// the L's south-west corner.
const L = [ [ - 3, - 2.5 ], [ 3, - 2.5 ], [ 3, - 0.5 ], [ - 1, - 0.5 ], [ - 1, 2.5 ], [ - 3, 2.5 ] ];
const DATUM = 100.618;

let browser;
let vite;
let page;
let base;
const errors = [];

before( async () => {

	let chromium;
	try {

		( { chromium } = require( 'playwright' ) );

	} catch {

		throw new Error( 'Playwright is needed: npm i -D playwright && npx playwright install chromium' );

	}

	base = process.env.TEST_BASE;
	if ( ! base ) {

		vite = await startVite( PORT );
		base = vite.base;

	}

	if ( SHOTS ) mkdirSync( SHOTS, { recursive: true } );
	browser = await chromium.launch( { args: [ '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader' ] } );
	page = await browser.newPage( { viewport: { width: 1280, height: 800 } } );
	// Every handle at once, as before the tool bar (tools.js), for what's tested here.
	await page.addInitScript( () => { window.WD_TOOL = 'all'; } );
	page.on( 'pageerror', e => errors.push( String( e ) ) );
	await page.route( '**/*', route => {

		const url = route.request().url();
		return url.startsWith( base ) || url.startsWith( 'data:' ) || url.startsWith( 'blob:' ) ? route.continue() : route.abort();

	} );
	await openApp();

} );

after( async () => {

	await browser?.close();
	vite?.stop();

} );

async function openApp() {

	await page.goto( `${ base }/?prompt` );
	await page.click( '#skip' );
	await page.waitForFunction( () => window.twin?.sidebar && window.twin.terrain && window.twin.concrete && window.twin.datum && ! window.twin.layout.loading );

}

const near = ( a, b, tolerance ) => Math.abs( a - b ) <= tolerance;

function frames( n = 2 ) {

	return page.evaluate( n => new Promise( resolve => {

		const step = () => n -- <= 0 ? resolve() : requestAnimationFrame( step );
		step();

	} ), n );

}

async function fresh() {

	await page.evaluate( () => {

		const { sidebar, layout, controls } = window.twin;
		sidebar.cancelDrawing();
		sidebar.deselect();
		layout.clear();
		controls.setMode( 'fly' );
		if ( ! sidebar.isOpen() ) document.getElementById( 'library-toggle' ).click();
		const gui = document.querySelector( '.lil-gui.lil-root' );
		if ( gui.style.display === 'none' ) window.dispatchEvent( new KeyboardEvent( 'keydown', { code: 'KeyP' } ) );
		window.placed = [];

	} );

}

async function pose( east, north, up, heading, pitch ) {

	await page.evaluate( ( [ east, north, up, heading, pitch ] ) => {

		const { controls, camera } = window.twin;
		controls.setMode( 'fly' );
		controls.setPose( camera.position.clone().set( - east, up, north ), heading, pitch );

	}, [ east, north, up, heading, pitch ] );
	await frames( 3 );

}

function screenOf( east, north, up = 0 ) {

	return page.evaluate( ( [ east, north, up ] ) => {

		const { camera, renderer } = window.twin;
		camera.updateMatrixWorld();
		const v = camera.position.clone().set( - east, up, north ).project( camera );
		const rect = renderer.domElement.getBoundingClientRect();
		return { x: rect.left + ( v.x + 1 ) / 2 * rect.width, y: rect.top + ( 1 - v.y ) / 2 * rect.height };

	}, [ east, north, up ] );

}

function place( kind, params, east, north, heading = 0 ) {

	return page.evaluate( async ( { kind, params, east, north, heading } ) => {

		const entry = await window.twin.models.load( { kind, name: params.label || kind, params, east, north, heading, up: null } );
		window.placed = [ ...window.placed ?? [], entry ];
		return window.placed.length - 1;

	}, { kind, params, east, north, heading } );

}

async function tool( name ) {

	await page.evaluate( name => [ ...document.querySelectorAll( '#library .card.tool' ) ].find( c => c.querySelector( '.name' ).textContent === name ).click(), name );

}

async function draw( name, points ) {

	await tool( name );
	for ( const [ e, n ] of points.slice( 0, - 1 ) ) {

		const s = await screenOf( e, n );
		await page.mouse.click( s.x, s.y );
		await page.waitForTimeout( 350 );

	}

	const last = await screenOf( ...points.at( - 1 ) );
	await page.mouse.move( last.x, last.y, { steps: 3 } );
	await page.mouse.dblclick( last.x, last.y );

}

// A picture of the scene alone: every panel, toolbar and label over it hidden while it's taken.
async function sceneShot( name ) {

	if ( ! SHOTS ) return;
	await page.evaluate( () => {

		const canvas = window.twin.renderer.domElement;
		window.shotHidden = [];
		for ( let e = canvas; e && e !== document.body; e = e.parentElement ) {

			for ( const sibling of e.parentElement.children ) {

				if ( sibling === e || sibling.style.visibility === 'hidden' ) continue;
				sibling.style.visibility = 'hidden';
				window.shotHidden.push( sibling );

			}

		}

	} );
	await frames( 2 );
	await page.screenshot( { path: join( SHOTS, `${ name }.png` ) } );
	await page.evaluate( () => {

		for ( const e of window.shotHidden ) e.style.visibility = '';

	} );

}

// The open P panel's rows, for a folder titled `title`: { name: { shown, value } }.
function panelRows( title ) {

	return page.evaluate( title => {

		const folder = [ ...document.querySelectorAll( '.lil-gui.lil-root > .lil-children > .lil-gui' ) ].find( f => ! f.classList.contains( 'lil-closed' ) && f.querySelector( '.lil-title' )?.textContent === title );
		if ( ! folder ) throw new Error( `no open panel ${ title }` );
		const shows = element => {

			for ( let e = element; e && e !== folder; e = e.parentElement ) if ( e.style.display === 'none' ) return false;
			return true;

		};
		const rows = {};
		for ( const c of folder.querySelectorAll( '.lil-controller' ) ) {

			const name = c.querySelector( '.lil-name' )?.textContent;
			const select = c.querySelector( 'select' );
			const value = select ? select.selectedOptions[ 0 ]?.textContent ?? '' : c.querySelector( '.readout-note' )?.textContent ?? c.querySelector( 'input' )?.value;
			if ( ! rows[ name ]?.shown ) rows[ name ] = { shown: shows( c ), value };

		}

		return rows;

	}, title );

}

function setRow( name, value, title ) {

	return page.evaluate( ( [ name, value, title ] ) => {

		const folder = [ ...document.querySelectorAll( '.lil-gui.lil-root > .lil-children > .lil-gui' ) ].find( f => ! f.classList.contains( 'lil-closed' ) && f.querySelector( '.lil-title' )?.textContent === title );
		const row = [ ...folder.querySelectorAll( '.lil-controller' ) ].find( c => c.querySelector( '.lil-name' )?.textContent === name && c.style.display !== 'none' );
		if ( ! row ) throw new Error( `no row ${ name }` );
		const select = row.querySelector( 'select' );
		if ( select ) {

			select.selectedIndex = [ ...select.options ].findIndex( o => o.textContent === value || o.value === value );
			if ( select.selectedIndex < 0 ) throw new Error( `${ name } has no ${ value }` );
			select.dispatchEvent( new Event( 'change' ) );
			return;

		}

		const input = row.querySelector( 'input' );
		input.focus();
		input.value = String( value );
		input.dispatchEvent( new Event( 'input' ) );
		input.dispatchEvent( new Event( 'change' ) );
		input.blur();

	}, [ name, value, title ] );

}

function clickAction( label ) {

	return page.evaluate( label => [ ...document.querySelectorAll( '.lil-gui button' ) ].find( b => b.textContent.trim() === label && b.offsetParent ).click(), label );

}

async function focus( i ) {

	await page.evaluate( i => window.twin.sidebar.select( window.placed[ i ] ), i );
	await frames( 2 );

}

const params = i => page.evaluate( i => JSON.parse( JSON.stringify( window.placed[ i ].params ) ), i );

test( 'the datum, typed in the Show panel: levels as EL in the P panel, and taken as EL', async () => {

	await fresh();
	await page.evaluate( () => window.twin.datum.set( null ) );
	const input = page.locator( '#layers .drawing-settings .datum' );
	await input.fill( String( DATUM ) );
	await input.press( 'Enter' );
	assert.equal( await page.evaluate( () => window.twin.datum.el ), DATUM );
	// Past ±9000 m: refused with a toast, the datum kept (not cleared).
	await input.fill( '12000' );
	await input.press( 'Enter' );
	assert.equal( await page.evaluate( () => window.twin.datum.el ), DATUM );
	assert.equal( await input.inputValue(), DATUM.toFixed( 3 ) );
	assert.match( await page.locator( '.toast' ).last().textContent(), /The datum is between -9000 and 9000 m: 12000 isn't a site point's EL \(still EL / );
	await pose( AT[ 0 ], AT[ 1 ] - 16, 14, 0, - 35 );
	// The Existing structure tool, clicked round an L.
	await draw( 'Existing structure', L.map( ( [ u, v ] ) => [ AT[ 0 ] + u, AT[ 1 ] + v ] ) );
	await page.waitForFunction( () => window.twin.models.entries.some( e => e.kind === 'existing-structure' && ! e.placing ) );
	await frames( 3 );
	const drawn = await page.evaluate( () => {

		const entry = window.twin.models.entries.find( e => e.kind === 'existing-structure' );
		window.placed = [ entry ];
		const meshes = [];
		entry.pivot.traverse( o => o.isMesh && o.name === 'existing' && meshes.push( o.material.name ) );
		return { label: entry.params.label, points: entry.params.points.length, height: entry.params.height, meshes, up: entry.state.up };

	} );
	assert.deepEqual( [ drawn.label, drawn.points, drawn.height ], [ 'E1', 6, 1 ] );
	assert.deepEqual( drawn.meshes, [ 'concrete existing' ] );
	await focus( 0 );
	let rows = await panelRows( 'E1' );
	// Its levels as EL, to the millimetre.
	assert.match( rows.levels.value, new RegExp( `^bottom EL ${ ( drawn.up + DATUM ).toFixed( 3 ).replace( '.', '\\.' ) } \\(on the ground\\), top EL ` ) );
	assert.equal( rows[ 'top EL (m)' ].shown, true );
	// Its bottom typed in as an EL: kept as a level above the site point.
	await setRow( 'bottom', 'at a level', 'E1' );
	await setRow( 'bottom EL (m)', '99.918', 'E1' );
	assert.ok( near( ( await params( 0 ) ).bottom, 99.918 - DATUM, 1e-6 ) );
	await setRow( 'top EL (m)', '101.118', 'E1' );
	assert.ok( near( ( await params( 0 ) ).height, 1.2, 1e-6 ) );
	rows = await panelRows( 'E1' );
	assert.match( rows.levels.value, /^bottom EL 99\.918 \(set\), top EL 101\.118$/ );
	// The Show panel lists them.
	assert.ok( await page.evaluate( () => [ ...document.querySelectorAll( '#layers .rows .name' ) ].some( e => e.textContent.startsWith( 'Existing structures' ) ) ) );
	// Cleared, levels are above the site point again.
	await input.fill( '' );
	await input.press( 'Enter' );
	assert.equal( await page.evaluate( () => window.twin.datum.el ), null );
	rows = await panelRows( 'E1' );
	assert.match( rows.levels.value, /^bottom -0\.70 \(set\), top 0\.50$/ );
	assert.equal( rows[ 'top level (m)' ].shown, true );

} );

test( 'the map\'s estimate of the datum: shown in the empty box, taken by Enter or "map", never over a datum that\'s set', async () => {

	const input = page.locator( '#layers .drawing-settings .datum' );
	await page.evaluate( () => window.twin.datum.set( null ) );
	// As main.js gives it on a map site (the measured ground less the geoid).
	await page.evaluate( () => window.twin.datum.setEstimate( 4.63 ) );
	assert.equal( await input.getAttribute( 'placeholder' ), '≈ EL 4.6' );
	assert.match( await input.getAttribute( 'title' ), /From the map, the site point is about EL 4\.6 \(Google's ground over the EGM96 geoid: within 2 m or so\)/ );
	// Enter on the empty box takes it.
	await input.fill( '' );
	await input.press( 'Enter' );
	assert.equal( await page.evaluate( () => window.twin.datum.el ), 4.6 );
	assert.match( await page.locator( '.toast' ).last().textContent(), /Datum from the map: the site point is about EL 4\.6/ );
	// A surveyed EL typed over it; then "map" brings the estimate back.
	await input.fill( String( DATUM ) );
	await input.press( 'Enter' );
	assert.equal( await page.evaluate( () => window.twin.datum.el ), DATUM );
	await input.fill( 'map' );
	await input.press( 'Enter' );
	assert.equal( await page.evaluate( () => window.twin.datum.el ), 4.6 );
	// With a datum set, emptying the box still clears it (not the estimate).
	await input.fill( '' );
	await input.press( 'Enter' );
	assert.equal( await page.evaluate( () => window.twin.datum.el ), null );
	// No estimate (a blank site): the box as it was, and "map" refused.
	await page.evaluate( () => window.twin.datum.setEstimate( null ) );
	assert.equal( await input.getAttribute( 'placeholder' ), 'EL' );
	await input.fill( 'map' );
	await input.press( 'Enter' );
	assert.equal( await page.evaluate( () => window.twin.datum.el ), null );
	assert.match( await page.locator( '.toast' ).last().textContent(), /No map estimate here/ );

} );

test( 'a block in the notch of an existing L: cast against it on two faces, dowelled in, formed on the others; a demo pedestal', async () => {

	await fresh();
	await page.evaluate( datum => window.twin.datum.set( datum ), DATUM );
	const L1 = await place( 'existing-structure', { label: 'E1', points: L, levelBy: 'level', bottom: - 0.6, height: 1 }, AT[ 0 ], AT[ 1 ] );
	// The block: 2 m square, 1.2 m deep, its bottom with the L's, in ply forms, in the L's notch.
	const block = await place( 'footing', { label: 'B1', shape: 'pad', width: 2, length: 2, depth: 1.2, forms: 'ply', levelBy: 'level', bottom: - 0.6, stage: 'formed' }, AT[ 0 ], AT[ 1 ] + 0.5 );
	// A demo pedestal, and an existing pedestal with a column on it.
	const demo = await place( 'existing-structure', { label: 'P1', points: [ [ - 0.4, - 0.4 ], [ 0.4, - 0.4 ], [ 0.4, 0.4 ], [ - 0.4, 0.4 ] ], height: 0.9, status: 'demo' }, AT[ 0 ] + 6.5, AT[ 1 ] + 0.5 );
	const old = await place( 'footing', { label: 'X1', shape: 'pad', width: 1.2, length: 1.2, depth: 0.6, status: 'existing' }, AT[ 0 ] - 6, AT[ 1 ] + 1 );
	await frames( 3 );
	// Faces against existing work: found, its south and west.
	await focus( block );
	await clickAction( 'Faces against existing work' );
	await frames( 3 );
	assert.deepEqual( ( await params( block ) ).against, [ 3, 4 ] );
	const design = await page.evaluate( i => {

		const d = window.twin.concrete.designOf( window.placed[ i ] );
		const content = window.placed[ i ].pivot.children[ 0 ];
		return { contact: d.plan.contact, oneSided: d.plan.oneSided, dowels: d.rebar.dowels, flags: d.flags.map( f => [ f.id, f.level ] ), plies: d.plan.members.filter( m => m.type === 'ply' ).map( m => [ m.out, m.y0, m.y1 ] ), rebar: content.userData.rebar };

	}, block );
	// Formed on its north and east faces, and on the south and west only over the L (1 m tall, the
	// block 1.2 m deep): 2 × 2 × 1.2 + 2 × 2 × 0.2 m.
	assert.ok( near( design.contact, 5.6, 1e-6 ), `${ design.contact }` );
	assert.deepEqual( design.plies.map( ( [ out, y0, y1 ] ) => [ ...out.map( v => Math.round( v ) + 0 ), Math.round( y0 * 1000 ) / 1000, Math.round( y1 * 1000 ) / 1000 ] ).sort(), [ [ - 1, 0, 1, 1.2 ], [ 0, - 1, 1, 1.2 ], [ 0, 1, 0, 1.2 ], [ 1, 0, 0, 1.2 ] ] );
	assert.deepEqual( design.dowels.map( g => [ g.into, g.where, g.size, g.count ] ), [ [ 'E1', 'face 3', '15M', 18 ], [ 'E1', 'face 4', '15M', 18 ] ] );
	assert.ok( design.flags.some( ( [ id ] ) => id === 'against' ) );
	assert.ok( design.flags.some( ( [ id ] ) => id === 'epoxy-dowels' ) );
	// Its P panel: the faces, what's cast against, the contact less, and the dowels in the checks.
	let rows = await panelRows( 'B1' );
	assert.equal( rows[ 'cast against (faces: 1, 3 or all)' ].value, '3, 4' );
	assert.equal( rows.faces.value, '1 N 2.00 m · 2 E 2.00 m · 3 S 2.00 m · 4 W 2.00 m' );
	assert.match( rows[ 'form contact' ].value, /^5\.60 m² \(60 ft²\), 4\.00 m² less on faces 3, 4, cast against$/ );
	assert.match( rows.checks.value, /18 15M dowels drilled and epoxied into E1 \(face 3\): 20 mm holes 250 mm deep \(typical adhesive-anchor values: verify against the adhesive maker's ESR \/ CCMC data\)/ );
	assert.equal( rows[ 'epoxied dowels apart (m, 0 = none)' ].shown, true );
	// Its bar list: the dowels drilled and epoxied.
	await clickAction( 'Bar list' );
	await page.waitForSelector( '.bar-list-card:not([hidden])' );
	const csv = await page.evaluate( () => window.twin.concrete.barCard.csv() );
	assert.match( csv, /B1-\d+,15M,36,0\.850,.*,straight,.*drilled & epoxied into E1, face 3; drilled & epoxied into E1, face 4/ );
	await page.evaluate( () => document.querySelector( '.bar-list-card .close' )?.click() );
	// The demo pedestal red and see-through; the existing pour hatched, its P panel its size, level,
	// status and notes only.
	const looks = await page.evaluate( ( [ d, o ] ) => {

		const material = ( entry, name ) => {

			let found = null;
			entry.pivot.traverse( x => x.isMesh && x.name === name && x.visible && ( found = { name: x.material.name, opacity: x.material.opacity, transparent: x.material.transparent } ) );
			return found;

		};
		return { demo: material( window.placed[ d ], 'existing' ), old: material( window.placed[ o ], 'concrete' ), oldForms: window.placed[ o ].pivot.children[ 0 ].children.some( c => c.name === 'forms' && c.visible && c.children.length ) };

	}, [ demo, old ] );
	assert.deepEqual( looks.demo, { name: 'concrete demo', opacity: 0.55, transparent: true } );
	assert.equal( looks.old.name, 'concrete existing' );
	assert.equal( looks.oldForms, false );
	await focus( old );
	rows = await panelRows( 'X1' );
	const shown = Object.entries( rows ).filter( ( [ , r ] ) => r.shown ).map( ( [ name ] ) => name );
	for ( const name of [ 'label', 'status', 'shape', 'depth (m)', 'bottom', 'size', 'levels', 'checks' ] ) assert.ok( shown.includes( name ), `${ name } shown` );
	for ( const name of [ 'forms', 'concrete', 'form contact', 'rebar', 'bars by', 'strength f\'c', 'show', 'cast against (faces: 1, 3 or all)', 'planning aid' ] ) assert.ok( ! shown.includes( name ), `${ name } hidden` );
	assert.match( rows.checks.value, /Existing concrete, drawn as it is/ );
	// A column dropped on the existing pad: it stands on it, dowelled in.
	await pose( AT[ 0 ] - 6, AT[ 1 ] - 8, 8, 0, - 35 );
	// On its top, where the click lands.
	const top = await page.evaluate( o => window.placed[ o ].state.up + 0.6, old );
	const spot = await screenOf( AT[ 0 ] - 6, AT[ 1 ] + 1, top );
	await tool( 'Column' );
	await page.mouse.click( spot.x, spot.y );
	await page.waitForFunction( () => window.twin.models.entries.some( e => e.kind === 'column' && ! e.placing ) );
	await frames( 3 );
	const column = await page.evaluate( () => {

		const entry = window.twin.models.entries.find( e => e.kind === 'column' );
		const d = window.twin.concrete.designOf( entry );
		return { levelBy: entry.params.levelBy, on: entry.params.on, bottom: d.levels.bottom - entry.state.up, dowels: d.rebar.dowels?.map( g => [ g.into, g.where, g.count ] ) };

	} );
	assert.equal( column.levelBy, 'footing' );
	assert.deepEqual( column.dowels, [ [ 'X1', 'its top', 8 ] ] );
	// The picture: the L hatched, the block formed on two sides with its dowels, the demo pedestal red.
	await page.evaluate( () => {

		window.twin.sidebar.deselect();
		window.twin.legend?.hold?.( true );

	} );
	await pose( AT[ 0 ] + 1, AT[ 1 ] - 11, 7, - 8, - 28 );
	await frames( 6 );
	await sceneShot( 'existing-block-against-L' );
	// The block shown bars only: its dowels into the L's faces.
	await page.evaluate( i => window.twin.models.setParams( window.placed[ i ], { stage: 'bars' } ), block );
	await pose( AT[ 0 ] + 3.5, AT[ 1 ] - 3.5, 4, - 35, - 35 );
	await frames( 6 );
	await sceneShot( 'existing-block-dowels' );
	await page.evaluate( i => window.twin.models.setParams( window.placed[ i ], { stage: 'formed' } ), block );
	void L1;

} );

test( 'a section through the L, the block and the demo pedestal, labelled in geodetic EL', async () => {

	// Along the block's middle, east to west, looking north.
	await page.evaluate( async at => {

		const entry = await window.twin.models.load( { kind: 'section', name: 'Section A-A', params: { points: [ [ - 6, 0 ], [ 6, 0 ] ], label: 'A' }, east: at[ 0 ] + 2, north: at[ 1 ] + 0.5, up: null, heading: 0 } );
		window.section = entry;
		window.twin.sections.card.open( entry );

	}, AT );
	await page.waitForSelector( '.site-section-card:not([hidden]) .drawing svg' );
	await frames( 3 );
	const seen = await page.evaluate( () => {

		const svg = document.querySelector( '.site-section-card .drawing svg' );
		return {
			parts: [ ...document.querySelectorAll( '.site-section-card .parts li' ) ].map( li => [ li.dataset.kind, li.dataset.name ] ),
			datum: svg.querySelector( '.ss-datum' ).textContent,
			levels: [ ...svg.querySelectorAll( '.ss-level' ) ].map( t => t.textContent ),
			labels: [ ...svg.querySelectorAll( '.xs-label' ) ].map( t => t.textContent ),
			fills: [ ...svg.querySelectorAll( 'path.xs-fill' ) ].map( p => p.getAttribute( 'class' ).split( ' ' )[ 1 ] ),
		};

	} );
	assert.deepEqual( seen.parts.filter( ( [ kind ] ) => [ 'existing', 'pour', 'demo' ].includes( kind ) ), [ [ 'existing', 'E1' ], [ 'pour', 'B1' ], [ 'demo', 'P1' ] ] );
	assert.equal( seen.datum, `Levels: geodetic EL (the site point is EL ${ DATUM.toFixed( 3 ) }). Chainage from A.` );
	assert.match( await page.evaluate( () => document.querySelector( '.site-section-card .planning' ).textContent ), /levels are geodetic EL \(the site point is EL 100\.618\)/ );
	// On round ELs (every half metre at this scale), not round levels above the site point.
	assert.ok( seen.levels.every( words => Number.isInteger( Number( words ) * 2 ) ), seen.levels.join( ' ' ) );
	assert.ok( seen.labels.some( t => /^E1 \(existing\) · top EL 10\d\.\d{3}$/.test( t ) ), seen.labels.join( ' | ' ) );
	assert.ok( seen.labels.some( t => /^P1 \(demo\) · top EL 10\d\.\d{3}$/.test( t ) ) );
	for ( const kind of [ 'xs-existing', 'xs-concrete', 'xs-demo' ] ) assert.ok( seen.fills.includes( kind ), kind );
	await page.evaluate( () => document.querySelector( '.site-section-card [data-zoom=fit]' )?.click() );
	await frames( 2 );
	if ( SHOTS ) await page.locator( '.site-section-card' ).screenshot( { path: join( SHOTS, 'existing-section-datum.png' ) } );
	await page.evaluate( () => window.twin.sections.card.close?.() );

} );

test( 'saved and reloaded the same: the datum, existing structures, statuses, against', async () => {

	const before = await page.evaluate( () => window.twin.layout.getData() );
	assert.deepEqual( before.extras.datum, { el: DATUM } );
	const E1 = before.items.find( item => item.kind === 'existing-structure' && item.params.label === 'E1' );
	assert.deepEqual( E1.params, { label: 'E1', points: L, levelBy: 'level', bottom: - 0.6 } );
	const B1 = before.items.find( item => item.params?.label === 'B1' );
	assert.deepEqual( B1.params.against, [ 3, 4 ] );
	assert.equal( before.items.find( item => item.params?.label === 'P1' ).params.status, 'demo' );
	assert.equal( before.items.find( item => item.params?.label === 'X1' ).params.status, 'existing' );
	await page.evaluate( ( [ key, value ] ) => localStorage.setItem( key, value ), [ LAYOUT_KEY, JSON.stringify( { version: 2, site: 'Neptune Terminals', lat: 49.605, lon: - 123.0218, items: before.items, extras: before.extras } ) ] );
	await openApp();
	await page.waitForFunction( n => window.twin.models.entries.filter( e => ! e.placing ).length >= n, before.items.length );
	await frames( 4 );
	const after = await page.evaluate( () => window.twin.layout.getData() );
	assert.equal( await page.evaluate( () => window.twin.datum.el ), DATUM );
	assert.deepEqual( after.extras.datum, before.extras.datum );
	assert.deepEqual( after.items.map( item => JSON.stringify( item ) ), before.items.map( item => JSON.stringify( item ) ) );
	// The block's dowels into the L again, after the reload.
	const dowels = await page.evaluate( () => window.twin.concrete.designOf( window.twin.models.entries.find( e => e.params?.label === 'B1' ) ).rebar.dowels?.length );
	assert.equal( dowels, 2 );
	assert.deepEqual( errors, [] );

} );

test( 'a pedestal against two existing blocks: cast-in dowels, grout on its top, an anchor rod bolt circle under a grouted plate; the takeoff', async () => {

	await fresh();
	const [ e, n ] = [ AT[ 0 ] + 20, AT[ 1 ] ];
	const block = [ [ - 0.25, - 0.5 ], [ 0.25, - 0.5 ], [ 0.25, 0.5 ], [ - 0.25, 0.5 ] ];
	await place( 'existing-structure', { label: 'E1', points: block, levelBy: 'level', bottom: 0, height: 1 }, e - 0.75, n );
	await place( 'existing-structure', { label: 'E2', points: block, levelBy: 'level', bottom: 0, height: 1 }, e + 0.75, n );
	const footing = await place( 'footing', { label: 'F1', shape: 'pad', width: 2.5, length: 2.5, depth: 0.5, levelBy: 'level', bottom: - 0.5, stage: 'stripped', pour: 'Pour 1' }, e, n );
	const footingId = await page.evaluate( i => window.twin.models.idOf( window.placed[ i ] ), footing );
	const pedestal = await place( 'column', { label: 'P1', width: 1, height: 1, levelBy: 'footing', on: footingId, against: [ 2, 4 ], faceOrder: 'front', dowelFace: 'top', dowelCount: 4, dowelInto: footingId, grout: 0.025, pour: 'Pour 2', stage: 'stripped' }, e, n );
	const pedestalId = await page.evaluate( i => window.twin.models.idOf( window.placed[ i ] ), pedestal );
	const rods = await place( 'embed', { label: 'AR1', on: pedestalId, count: 4, diameter: 0.4, plateWidth: 0.5, plateLength: 0.5, grout: 0.03 }, e, n );
	await frames( 4 );
	const design = await page.evaluate( i => {

		const d = window.twin.concrete.designOf( window.placed[ i ] );
		return { against: d.plan.against?.faces, dowels: d.rebar.dowels?.map( g => [ g.cast === true, g.count ] ), grout: d.grout?.volume, top: d.levels.top };

	}, pedestal );
	assert.deepEqual( design.against, [ 2, 4 ] );
	assert.deepEqual( design.dowels, [ [ true, 4 ] ] );
	// Its own 25 mm of grout isn't counted: AR1's grout under its plate is the grout there.
	assert.equal( design.grout, 0 );
	// The rods stand out of the pedestal's top.
	assert.ok( Math.abs( await page.evaluate( i => window.twin.embeds.topOf( window.placed[ i ] ), rods ) - design.top ) < 1e-6 );
	const table = await page.evaluate( () => {

		const t = window.twin.concrete.takeoffNow( 'pour' );
		return { groups: t.rows.map( r => r.group ), rods: t.rows.find( r => r.group === 'Pour 2' )?.rods, csv: t.csv };

	} );
	assert.deepEqual( table.groups, [ 'Pour 1', 'Pour 2' ] );
	assert.deepEqual( table.rods, { '3/4" × 490 mm': 4 } );
	assert.match( table.csv, /^pour,items,/ );
	// Saved as it was given (the embed kind too).
	const saved = await page.evaluate( () => window.twin.layout.getData().items.find( item => item.kind === 'embed' ) );
	assert.deepEqual( saved.params, { label: 'AR1', diameter: 0.4, plateWidth: 0.5, plateLength: 0.5, grout: 0.03, on: pedestalId } );
	// Post-installed rods in the same new pedestal: holes and adhesive cartridges in the takeoff.
	const post = await place( 'embed', { label: 'AR2', on: pedestalId, size: 'M20', count: 4, diameter: 0.75, embed: 0.2, install: 'post-installed', adhesive: 'HIT-RE500' }, e, n );
	await frames( 2 );
	const drilled = await page.evaluate( () => {

		const row = window.twin.concrete.takeoffNow( 'pour' ).rows.find( r => r.group === 'Pour 2' );
		return { holes: row.holes, cartridges: row.cartridgeCount };

	} );
	assert.deepEqual( drilled, { holes: 4, cartridges: { '500 mL HIT-RE500': 1 } } );
	assert.deepEqual( await page.evaluate( i => window.twin.layout.getData().items.find( item => item.params?.label === 'AR2' ).params, post ), { label: 'AR2', size: 'M20', diameter: 0.75, embed: 0.2, install: 'post-installed', adhesive: 'HIT-RE500', on: pedestalId } );
	await focus( rods );
	await pose( e + 2.6, n - 2.6, 2.4, - 45, - 28 );
	await sceneShot( 'pedestal-dowels-anchor-rods-grout' );
	assert.deepEqual( errors, [] );

} );
