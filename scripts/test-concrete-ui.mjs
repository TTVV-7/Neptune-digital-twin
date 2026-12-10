// npm run test:concrete-ui: footings and walls (src/concrete.js) in a real browser, against the Vite
// dev server with no Google tiles; every request that isn't to the local server is blocked. The
// Footing tool (clicked point by point, double-click to end) places a strip formed in lumber side
// boards on stakes, its P panel's quantities as the design works them out; a pad from the P panel,
// its handles a rectangle, and one cast against the earth with no forms; the Wall tool drawn over a
// strip footing stands on it and follows it, and moved off it says so and stands on the ground; a
// wall's forms tightening as the pour gets faster, and hand-set panels past their rating giving the
// fastest pour instead; the stages and the Show panel's Formwork row. The Slab tool's outline shored
// to the ground under each shore (longer in a pit dug under it), on frames or on grade, its edges
// typed in, drop panels at the columns under it, and stripped with its reshores; the Column tool on a
// pad footing, in a tube when round. The bars in every pour drawn where rebar-design.js places them,
// inside the concrete, the stages and the Show panel's Rebar row, the bar list card and its CSV,
// switching a pour to ACI's # bars, and the checks in the P panel. Saved and reloaded the same (and
// the saved fixtures), and an old layout saved back as it was.
//
// Needs Playwright with Chromium (npm i -D playwright && npx playwright install chromium).
// TEST_VITE_PORT picks the port, or TEST_BASE=<url> uses a dev server that's already running
// (started without a Maps key); TEST_SCREENSHOTS=<folder> saves pictures.

import assert from 'node:assert/strict';
import { mkdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { startVite } from './worker-harness.mjs';

const require = createRequire( import.meta.url );
const PORT = Number( process.env.TEST_VITE_PORT ) || 5199;
const SHOTS = process.env.TEST_SCREENSHOTS;
const LAYOUT_KEY = 'neptune-twin.layout.Neptune Terminals';
const OLD_PITS = JSON.parse( readFileSync( new URL( './test-excavation-old.json', import.meta.url ), 'utf8' ) );
// Saved pours, as scripts/test-concrete.mjs pins them.
const FIXTURES = JSON.parse( readFileSync( new URL( './test-concrete-saved.json', import.meta.url ), 'utf8' ) );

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
	await page.waitForFunction( () => window.twin?.sidebar && window.twin.terrain && window.twin.concrete && ! window.twin.layout.loading );
	await page.evaluate( async () => {

		window.cc = { design: await import( '/src/concrete-design.js' ), forms: await import( '/src/formwork-design.js' ), falsework: await import( '/src/falsework-design.js' ), rebar: await import( '/src/rebar-design.js' ), kinds: await import( '/src/kinds.js' ) };

	} );

}

const near = ( a, b, tolerance ) => Math.abs( a - b ) <= tolerance;

function frames( n = 2 ) {

	return page.evaluate( n => new Promise( resolve => {

		const step = () => n -- <= 0 ? resolve() : requestAnimationFrame( step );
		step();

	} ), n );

}

// Nothing placed or selected, the library open (build mode), and the P panel shown.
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

// Fly, looking from (east, north, up) along a heading, pitched down (degrees, negative).
async function pose( east, north, up, heading, pitch ) {

	await page.evaluate( ( [ east, north, up, heading, pitch ] ) => {

		const { controls, camera } = window.twin;
		controls.setMode( 'fly' );
		controls.setPose( camera.position.clone().set( - east, up, north ), heading, pitch );

	}, [ east, north, up, heading, pitch ] );
	await frames( 3 );

}

// Where a point (east, north, up) is on screen, in client pixels.
function screenOf( east, north, up = 0 ) {

	return page.evaluate( ( [ east, north, up ] ) => {

		const { camera, renderer } = window.twin;
		camera.updateMatrixWorld();
		const v = camera.position.clone().set( - east, up, north ).project( camera );
		const rect = renderer.domElement.getBoundingClientRect();
		return { x: rect.left + ( v.x + 1 ) / 2 * rect.width, y: rect.top + ( 1 - v.y ) / 2 * rect.height };

	}, [ east, north, up ] );

}

// Places a pour; returns its index in window.placed.
function place( kind, params, east, north, heading = 0 ) {

	return page.evaluate( async ( { kind, params, east, north, heading } ) => {

		const entry = await window.twin.models.load( { kind, name: params.label || kind, params, east, north, heading, up: null } );
		window.placed = [ ...window.placed ?? [], entry ];
		return window.placed.length - 1;

	}, { kind, params, east, north, heading } );

}

// Clicks a tool's points on the ground and double-clicks the last.
async function draw( tool, points ) {

	await page.evaluate( tool => [ ...document.querySelectorAll( '#library .card.tool' ) ].find( c => c.querySelector( '.name' ).textContent === tool ).click(), tool );
	for ( const [ e, n ] of points.slice( 0, - 1 ) ) {

		const s = await screenOf( e, n );
		await page.mouse.click( s.x, s.y );
		await page.waitForTimeout( 350 );

	}

	const last = await screenOf( ...points.at( - 1 ) );
	await page.mouse.move( last.x, last.y, { steps: 3 } );
	await page.mouse.dblclick( last.x, last.y );

}

async function shot( name ) {

	if ( SHOTS ) await page.screenshot( { path: join( SHOTS, `${ name }.png` ) } );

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

// The open P panel's rows, for a folder titled `title`: { name: { shown, value, options } }.
function panelRows( title ) {

	return page.evaluate( title => {

		const folder = [ ...document.querySelectorAll( '.lil-gui.lil-root > .lil-children > .lil-gui' ) ].find( f => ! f.classList.contains( 'lil-closed' ) && f.querySelector( '.lil-title' )?.textContent === title );
		const shows = element => {

			for ( let e = element; e && e !== folder; e = e.parentElement ) if ( e.style.display === 'none' ) return false;
			return true;

		};
		const rows = {};
		for ( const c of folder.querySelectorAll( '.lil-controller' ) ) {

			const name = c.querySelector( '.lil-name' )?.textContent;
			const select = c.querySelector( 'select' );
			const value = select ? select.selectedOptions[ 0 ]?.textContent ?? '' : c.querySelector( '.readout-note' )?.textContent ?? c.querySelector( 'input' )?.value;
			if ( ! rows[ name ]?.shown ) rows[ name ] = { shown: shows( c ), value, options: select ? [ ...select.options ].map( o => o.textContent ) : null };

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

const params = i => page.evaluate( i => JSON.parse( JSON.stringify( window.placed[ i ].params ) ), i );

// A placed pour's drawing: which of its forms and concrete are shown, what the forms count, its
// content's height, and the design's levels.
function drawn( i ) {

	return page.evaluate( i => {

		const entry = window.placed[ i ];
		const content = entry.pivot.children[ 0 ];
		const shown = name => content.children.some( c => c.name === name && c.visible && c.children.length > 0 );
		const design = window.twin.concrete.designOf( entry );
		return { forms: shown( 'forms' ), concrete: shown( 'concrete' ), counts: content.userData.forms?.counts ?? null, quantities: content.userData.forms?.quantities ?? null, y: content.position.y, up: entry.state.up, levels: design.levels, flags: design.flags.map( f => f.id ) };

	}, i );

}

// The world box of what's drawn of placed item i, by mesh name.
function boxOf( i, name ) {

	return page.evaluate( ( [ i, name ] ) => {

		const entry = window.placed[ i ];
		entry.pivot.updateMatrixWorld( true );
		const box = { min: [ Infinity, Infinity, Infinity ], max: [ - Infinity, - Infinity, - Infinity ] };
		entry.pivot.traverse( o => {

			if ( ! o.isMesh || o.name !== name ) return;
			o.geometry.computeBoundingBox();
			const b = o.geometry.boundingBox.clone().applyMatrix4( o.matrixWorld );
			for ( let k = 0; k < 3; k ++ ) {

				box.min[ k ] = Math.min( box.min[ k ], b.min.getComponent( k ) );
				box.max[ k ] = Math.max( box.max[ k ], b.max.getComponent( k ) );

			}

		} );
		return box;

	}, [ i, name ] );

}

test( 'the Footing tool: a strip along its path, formed, its quantities', async () => {

	await fresh();
	await pose( 1500, 1070, 22, 0, - 45 );
	await draw( 'Footing', [ [ 1490, 1085 ], [ 1505, 1085 ], [ 1505, 1095 ] ] );
	await page.waitForFunction( () => window.twin.models.entries.some( e => e.kind === 'footing' ) );
	await frames( 4 );
	const made = await page.evaluate( () => {

		const entry = window.twin.models.entries.find( e => e.kind === 'footing' );
		window.placed = [ entry ];
		const { design, forms, kinds } = window.cc;
		const kind = kinds.getKind( 'footing' );
		const shape = design.pourShape( 'footing', entry.params );
		const plan = forms.footingForms( entry.params, shape, null, { ground: 0 } );
		const order = design.concreteOrder( 'footing', entry.params, shape.volume );
		return {
			saved: kind.save( entry.params ),
			name: entry.state.name,
			selected: window.twin.sidebar.getSelected() === entry,
			counts: entry.pivot.children[ 0 ].userData.forms.counts,
			stakes: plan.quantities.stakes.count,
			spreaders: plan.quantities.spreaders.count,
			boards: plan.quantities.boards.count,
			readout: kind.readouts.find( r => r.label === 'concrete' ).get( entry ),
			expected: `${ order.neat.toFixed( 2 ) } m³ neat (${ order.yd3.toFixed( 2 ) } yd³) + 5 % = ${ order.total.toFixed( 2 ) } m³: order ${ order.order.toFixed( 2 ) } m³`,
			volume: shape.volume,
			length: shape.length,
		};

	} );
	// (New pours show poured, forms on: their stage is saved, as it isn't the default.)
	assert.deepEqual( Object.keys( made.saved ), [ 'label', 'stage', 'points' ] );
	assert.equal( made.saved.stage, 'poured' );
	assert.equal( made.saved.label, 'F1' );
	assert.equal( made.name, 'F1' );
	assert.equal( made.saved.points.length, 3 );
	assert.ok( made.selected, 'selected when made' );
	assert.ok( near( made.length, 25, 0.3 ), `${ made.length } m` );
	assert.ok( near( made.volume, made.length * 0.6 * 0.3, 1e-6 ) );
	assert.deepEqual( [ made.counts.stake, made.counts.spreader, made.counts.board ], [ made.stakes, made.spreaders, made.boards ] );
	assert.equal( made.readout, made.expected );
	const rows = await panelRows( 'F1' );
	assert.equal( rows.concrete.value, made.expected );
	// 0.3 m deep: a 2x12 (286 mm) and a 2x4 over it.
	assert.match( rows.formwork.value, /^Lumber side boards on stakes: 2x12 under 2x4 side boards on edge/ );
	assert.equal( rows.pressure.shown, false, 'no pressure readout for boards' );
	const d = await drawn( 0 );
	assert.ok( d.forms && d.concrete, 'a new pour is shown poured, its forms on' );
	// The boards stand on the ground beside it, the stakes driven 0.45 m into it, and nothing higher
	// than the boards (a 2x12 and a 2x4, 0.375 m) and the spreaders on them.
	const boards = await boxOf( 0, 'forms' );
	assert.ok( near( boards.min[ 1 ], d.up - 0.45, 0.01 ) && boards.max[ 1 ] <= d.up + 0.375 + 0.038 + 0.001, JSON.stringify( boards ) );
	await shot( 'footing-strip' );
	assert.deepEqual( errors, [] );

} );

test( 'a pad, and earth-formed', async () => {

	await fresh();
	const i = await place( 'footing', { label: 'F1', points: [ [ 0, - 1 ], [ 0, 1 ] ] }, 1500, 1200 );
	await page.evaluate( i => window.twin.sidebar.select( window.placed[ i ] ), i );
	await pose( 1500, 1192, 8, 0, - 40 );
	assert.equal( await page.evaluate( () => window.twin.sidebar.handles.positions().filter( h => h.type === 'point' ).length ), 2 );
	await setRow( 'shape', 'pad', 'F1' );
	await setRow( 'width, across (m)', 1.5, 'F1' );
	await setRow( 'length, along (m)', 1.5, 'F1' );
	await setRow( 'depth (m)', 0.4, 'F1' );
	await frames( 4 );
	const handles = await page.evaluate( () => window.twin.sidebar.handles.positions().map( h => h.type ) );
	assert.equal( handles.filter( t => t === 'corner' ).length, 4, handles.join() );
	assert.equal( handles.filter( t => t === 'point' ).length, 0 );
	assert.deepEqual( await page.evaluate( i => window.cc.kinds.getKind( 'footing' ).save( window.placed[ i ].params ), i ), { label: 'F1', shape: 'pad', points: [ [ 0, - 1 ], [ 0, 1 ] ], width: 1.5, depth: 0.4 } );
	let rows = await panelRows( 'F1' );
	assert.equal( rows.concrete.value, '0.90 m³ neat (1.18 yd³) + 5 % = 0.95 m³: order 1.00 m³' );
	assert.equal( rows[ 'form contact' ].value, '2.40 m² (26 ft²)' );
	// 0.4 m deep: a 2x12 under a 2x6 on each of its four sides.
	assert.equal( ( await drawn( i ) ).counts.board, 8 );
	await shot( 'footing-pad' );
	// Cast against the earth: no forms, 10 % over.
	await setRow( 'forms', 'none: cast against the earth', 'F1' );
	await frames( 2 );
	rows = await panelRows( 'F1' );
	assert.equal( rows.concrete.value, '0.90 m³ neat (1.18 yd³) + 10 % = 0.99 m³: order 1.00 m³' );
	assert.equal( rows[ 'form contact' ].value, 'none: cast against the earth' );
	assert.equal( rows[ 'waste over neat (%)' ].value, '10' );
	const d = await drawn( i );
	assert.deepEqual( d.counts, {} );
	assert.ok( ! d.forms );
	assert.deepEqual( errors, [] );

} );

test( 'the Wall tool over a footing stands on it, and follows it', async () => {

	await fresh();
	const f = await place( 'footing', { label: 'F1', points: [ [ 0, - 10 ], [ 0, 10 ] ] }, 1500, 1200 );
	// Looking east, the wall's ends left of the Show and Controls panels (the Show panel has the Rebar
	// row too).
	await pose( 1482, 1194, 18, 90, - 38 );
	await draw( 'Wall', [ [ 1500, 1193 ], [ 1500, 1207 ] ] );
	await page.waitForFunction( () => window.twin.models.entries.some( e => e.kind === 'concrete-wall' ) );
	await frames( 4 );
	const w = await page.evaluate( () => {

		window.placed.push( window.twin.models.entries.find( e => e.kind === 'concrete-wall' ) );
		return window.placed.length - 1;

	} );
	const p = await params( w );
	const footingId = await page.evaluate( f => window.placed[ f ].id, f );
	assert.equal( p.levelBy, 'footing' );
	assert.equal( p.on, footingId );
	// The footing was shown with its forms on: it's poured and stripped before the wall's formed on it.
	assert.equal( ( await params( f ) ).stage, 'stripped' );
	assert.match( footingId, /^i[a-z0-9]{8}$/ );
	let [ footing, wall ] = [ await drawn( f ), await drawn( w ) ];
	assert.ok( near( wall.levels.bottom, footing.levels.top, 1e-6 ), `${ wall.levels.bottom } on ${ footing.levels.top }` );
	assert.ok( near( wall.y, footing.levels.top - wall.up, 1e-6 ) );
	// No stakes driven through the footing; braces down to the ground beside it.
	assert.ok( ! wall.counts.stake && wall.counts.brace > 0 );
	const braces = await page.evaluate( w => window.twin.concrete.designOf( window.placed[ w ] ).plan.members.filter( m => m.type === 'brace' ).map( m => m.foot[ 2 ] ), w );
	assert.ok( braces.every( y => near( y, - 0.3, 1e-6 ) ), String( braces ) );
	assert.match( ( await panelRows( 'W1' ) ).levels.value, /\(on F1\)/ );
	await shot( 'wall-on-footing' );
	// The footing set 0.5 m higher: the wall goes up with it.
	await page.evaluate( f => window.twin.models.setParams( window.placed[ f ], { levelBy: 'level', bottom: window.placed[ f ].state.up + 0.5 } ), f );
	await frames( 2 );
	[ footing, wall ] = [ await drawn( f ), await drawn( w ) ];
	assert.ok( near( wall.levels.bottom, footing.levels.top, 1e-6 ) && near( wall.levels.bottom, footing.up + 0.8, 1e-6 ) );
	// The wall moved 0.5 m off it: flagged, and on the ground.
	await page.evaluate( w => {

		const entry = window.placed[ w ];
		entry.state.east += 0.5;
		window.twin.models.apply( entry );

	}, w );
	await frames( 2 );
	wall = await drawn( w );
	assert.ok( wall.flags.includes( 'wall-off-footing' ) );
	assert.ok( near( wall.levels.bottom, wall.up, 1e-6 ) );
	assert.match( ( await panelRows( 'W1' ) ).checks.value, /isn't within that footing any more/ );
	// Back on it: on it again.
	await page.evaluate( w => {

		const entry = window.placed[ w ];
		entry.state.east -= 0.5;
		window.twin.models.apply( entry );

	}, w );
	await frames( 2 );
	assert.ok( ! ( await drawn( w ) ).flags.includes( 'wall-off-footing' ) );
	// The footing taken away: the wall stands on the ground, still set on it (for Undo).
	await page.evaluate( f => window.twin.models.remove( window.placed[ f ] ), f );
	await frames( 2 );
	wall = await drawn( w );
	assert.ok( wall.flags.includes( 'wall-off-footing' ) && near( wall.levels.bottom, wall.up, 1e-6 ) );
	assert.equal( ( await params( w ) ).on, footingId );
	assert.deepEqual( errors, [] );

} );

test( 'a wall\'s forms tighten with the pour rate', async () => {

	await fresh();
	const i = await place( 'concrete-wall', { label: 'W1', points: [ [ - 5, 0 ], [ 5, 0 ] ] }, 1500, 1300 );
	await page.evaluate( i => window.twin.sidebar.select( window.placed[ i ] ), i );
	await pose( 1500, 1290.5, 5, 0, - 20 );
	let rows = await panelRows( 'W1' );
	// The 10 m wall at 1.5 m/h, 10 °C: as the plan works it out.
	assert.equal( rows.pressure.value, '49.6 kPa (1,035 psf): 1.5 m/h at 10 °C, GU (ACI 347)' );
	assert.equal( rows.formwork.value, 'Job-built ply forms: Plyform on 2x4 studs at 10 in, double 2x4 walers at 18 in, standard snap ties at 16 in (9.2 kN each): 82 studs, 120 m of double waler (240 m of 2x4), 150 ties, 17 sheets, 6 pipe braces at 2.1 m.' );
	assert.equal( rows.concrete.value, '4.80 m³ neat (6.28 yd³) + 5 % = 5.04 m³: order 5.25 m³' );
	assert.equal( rows[ 'form contact' ].value, '48.96 m² (527 ft²)' );
	await shot( 'wall-job-built' );
	await setRow( 'pour rate (m/h, rise in the form)', 0.5, 'W1' );
	const slow = ( await drawn( i ) ).counts;
	await setRow( 'pour rate (m/h, rise in the form)', 2, 'W1' );
	const fast = ( await drawn( i ) ).counts;
	assert.ok( fast.stud > slow.stud && fast.tie > slow.tie, `${ slow.stud } → ${ fast.stud } studs, ${ slow.tie } → ${ fast.tie } ties` );
	// Hand-set panels on a 3.6 m wall at 2 m/h: over their 50 kPa, and the fastest pour they take.
	await setRow( 'forms', 'hand-set aluminium panels', 'W1' );
	await setRow( 'height (m)', 3.6, 'W1' );
	rows = await panelRows( 'W1' );
	assert.equal( rows[ 'fastest pour' ].value, '1.5 m/h at 10 °C for 50 kPa' );
	assert.match( rows.checks.value, /Stop: 63\.7 kPa at 2\.0 m\/h is over the panels' 50 kPa: pour no faster than 1\.5 m\/h, or use gang forms\./ );
	assert.equal( rows.studs.shown, false, 'no studs to pick for panels' );
	await pose( 1500, 1290, 6, 0, - 22 );
	await shot( 'wall-hand-set' );
	await setRow( 'forms', 'crane-set gang panels', 'W1' );
	rows = await panelRows( 'W1' );
	assert.doesNotMatch( rows.checks.value, /Stop:/ );
	// The full head of 3.6 m is 84.8 kPa: gang panels take up to 3.55 m/h.
	assert.equal( rows[ 'fastest pour' ].value, '3.55 m/h at 10 °C for 80 kPa' );
	await shot( 'wall-gang' );
	assert.deepEqual( errors, [] );

} );

test( 'stages and the Show panel', async () => {

	await fresh();
	const w = await place( 'concrete-wall', { label: 'W1', points: [ [ - 4, 0 ], [ 4, 0 ] ] }, 1500, 1400 );
	const f = await place( 'footing', { label: 'F1', points: [ [ - 4, 0 ], [ 4, 0 ] ] }, 1500, 1405 );
	await page.evaluate( w => window.twin.sidebar.select( window.placed[ w ] ), w );
	let d = await drawn( w );
	assert.ok( d.forms && ! d.concrete, 'formed' );
	await setRow( 'show', 'poured, forms on', 'W1' );
	d = await drawn( w );
	assert.ok( d.forms && d.concrete, 'poured' );
	await pose( 1500, 1392, 5, 0, - 18 );
	await shot( 'wall-poured' );
	await setRow( 'show', 'stripped', 'W1' );
	d = await drawn( w );
	assert.ok( ! d.forms && d.concrete, 'stripped' );
	await setRow( 'show', 'bars only (no forms)', 'W1' );
	d = await drawn( w );
	assert.ok( ! d.forms && ! d.concrete, 'bars only' );
	await setRow( 'show', 'formed, bars in', 'W1' );
	// The concrete stands inside its forms: the wall's 0.2 m between the ply (and the ties' patched
	// holes 2 mm proud of each face).
	await setRow( 'show', 'poured, forms on', 'W1' );
	const concrete = await boxOf( w, 'concrete' );
	assert.ok( near( concrete.max[ 2 ] - concrete.min[ 2 ], 0.204, 1e-3 ) && near( concrete.max[ 1 ] - concrete.min[ 1 ], 2.4, 1e-3 ), JSON.stringify( concrete ) );
	// The Formwork row hides every pour's forms, and shows them again.
	assert.ok( await page.evaluate( () => [ ...document.querySelectorAll( '#layers .rows *' ) ].some( e => e.textContent === 'Formwork' ) ), 'a Formwork row in the Show panel' );
	await page.evaluate( () => window.twin.layers.setLayerShown( 'formwork', false ) );
	assert.ok( ! ( await drawn( w ) ).forms && ! ( await drawn( f ) ).forms );
	await page.evaluate( () => window.twin.layers.setLayerShown( 'formwork', true ) );
	assert.ok( ( await drawn( w ) ).forms && ( await drawn( f ) ).forms );
	assert.deepEqual( errors, [] );

} );

// A placed slab's falsework as drawn: its shores (or frame legs) on plan with their feet and tops in
// site levels, the ground under each (dug or not), its counts, and the design's levels.
function shored( i ) {

	return page.evaluate( i => {

		const entry = window.placed[ i ];
		const { terrain, models } = window.twin;
		const design = window.twin.concrete.designOf( entry );
		const content = entry.pivot.children[ 0 ];
		const at = ( u, v ) => ( { east: entry.state.east + u, north: entry.state.north + v } );
		const groundAt = ( east, north ) => terrain.surfaceAt( - east, north ) ?? models.originalHeight( - east, north );
		const soffit = design.levels.bottom;
		const posts = design.plan.members.filter( m => m.type === 'shore' || ( m.type === 'jack' && ! m.head ) ).map( m => {

			const { east, north } = at( ...m.at );
			return { east, north, foot: soffit + m.y0, top: soffit + m.y1, ground: groundAt( east, north ), size: m.size };

		} );
		const sills = design.plan.members.filter( m => m.type === 'sill' ).map( m => {

			const { east, north } = at( m.a[ 0 ], m.a[ 1 ] );
			return { under: soffit + m.a[ 2 ], ground: groundAt( east, north ) };

		} );
		const shown = name => content.children.some( c => c.name === name && c.visible && c.children.length > 0 );
		return { posts, sills, soffit, levels: design.levels, falsework: content.userData.falsework, counts: content.userData.forms.counts, quantities: design.plan.quantities, flags: design.flags.map( f => f.id ), y: content.position.y, up: entry.state.up, forms: shown( 'forms' ), concrete: shown( 'concrete' ), reshores: shown( 'reshores' ) };

	}, i );

}

// Clicks a P panel button by its name.
function press( name, title ) {

	return page.evaluate( ( [ name, title ] ) => {

		const folder = [ ...document.querySelectorAll( '.lil-gui.lil-root > .lil-children > .lil-gui' ) ].find( f => ! f.classList.contains( 'lil-closed' ) && f.querySelector( '.lil-title' )?.textContent === title );
		const row = [ ...folder.querySelectorAll( '.lil-controller' ) ].find( c => c.querySelector( '.lil-name' )?.textContent === name && c.style.display !== 'none' );
		if ( ! row ) throw new Error( `no button ${ name }` );
		row.querySelector( 'button' ).click();

	}, [ name, title ] );

}

test( 'the Slab tool: an outline, shored to the ground', async () => {

	await fresh();
	await pose( 1500, 1066, 26, 0, - 50 );
	// Four corners, double-clicked at the last: it closes itself.
	await draw( 'Slab', [ [ 1495, 1085 ], [ 1505, 1085 ], [ 1505, 1095 ], [ 1495, 1095 ] ] );
	await page.waitForFunction( () => window.twin.models.entries.some( e => e.kind === 'slab' ) );
	await frames( 4 );
	const made = await page.evaluate( () => {

		const entry = window.twin.models.entries.find( e => e.kind === 'slab' );
		window.placed = [ entry ];
		const { design, falsework, kinds } = window.cc;
		const shape = design.pourShape( 'slab', entry.params );
		const plan = falsework.slabFalsework( entry.params, shape, design.pourLevels( 'slab', entry.params, entry.state.up ), () => entry.state.up );
		return { saved: kinds.getKind( 'slab' ).save( entry.params ), shores: plan.quantities.shores.count, area: shape.area, selected: window.twin.sidebar.getSelected() === entry };

	} );
	assert.deepEqual( Object.keys( made.saved ), [ 'label', 'stage', 'points' ] );
	assert.equal( made.saved.label, 'S1' );
	assert.equal( made.saved.points.length, 4, 'closed without repeating its first corner' );
	assert.ok( made.selected );
	assert.ok( near( made.area, 100, 1.5 ), `${ made.area } m²` );
	const s = await shored( 0 );
	// A 10 × 10 m slab 3 m up: 54 shores, as the design works it out, drawn.
	assert.equal( s.falsework.shores, made.shores );
	assert.ok( Math.abs( made.shores - 54 ) <= 6, `${ made.shores } shores` );
	assert.equal( s.counts.shore, made.shores );
	assert.equal( s.posts.length, made.shores );
	// The deck at the soffit, 3 m over the ground; every sill on the ground under it and every
	// shore on its sill.
	assert.ok( near( s.soffit, s.up + 3, 1e-6 ) && near( s.y, 3, 1e-6 ) );
	assert.ok( s.sills.every( m => near( m.under, m.ground, 0.02 ) ), JSON.stringify( s.sills.find( m => ! near( m.under, m.ground, 0.02 ) ) ) );
	assert.ok( s.posts.every( m => near( m.foot, m.ground + 0.038, 0.02 ) ), JSON.stringify( s.posts.find( m => ! near( m.foot, m.ground + 0.038, 0.02 ) ) ) );
	const rows = await panelRows( 'S1' );
	assert.match( rows.shoring.value, /^Steel post shores: Aluminium joists at 16 in on aluminium stringers at 2\.1 m, \d+ steel post shores at 1\.2 m \(1\.8-3\.0 m\), 19\.4 kN each of 20; \d+ sheets\.$/ );
	assert.equal( rows.load.value, '7.7 kPa: 4.8 dead, 0.5 forms, 2.4 live (ACI 347)' );
	assert.match( rows[ 'form contact' ].value, /: deck \d+\.\d\d, edges \d\.\d\d$/ );
	assert.equal( rows.pressure, undefined, 'no pressure for a slab' );
	assert.match( rows.checks.value, /mudsill/ );
	await pose( 1500, 1072, 9, 0, - 12 );
	await sceneShot( 'slab-shores' );
	await pose( 1497, 1090, 1.6, 30, 18 );
	await sceneShot( 'slab-from-below' );
	assert.deepEqual( errors, [] );

} );

test( 'a slab over a pit: longer shores in it', async () => {

	await fresh();
	const i = await place( 'slab', { label: 'S1', points: [ [ - 5, - 5 ], [ 5, - 5 ], [ 5, 5 ], [ - 5, 5 ] ] }, 1700, 1100 );
	const before = await shored( i );
	// A pit 2 m deep under its east half (sloped back, so the ground under each shore is its floor or
	// the ground beside it).
	await page.evaluate( async () => {

		const pit = await window.twin.models.load( { kind: 'excavation', params: { width: 5, length: 14, depth: 2, slope: 0, support: 'none' }, east: 1703.5, north: 1100, heading: 0, up: null } );
		window.placed.push( pit );
		window.twin.terrain.flush();

	} );
	await frames( 6 );
	const after = await shored( i );
	assert.ok( near( after.soffit, before.soffit, 1e-6 ), 'the soffit stays where it was' );
	const inPit = after.posts.filter( m => m.east > 1701.5 && m.east < 1705.5 );
	const outside = after.posts.filter( m => m.east < 1700.5 );
	assert.ok( inPit.length > 0 && outside.length > 0 );
	for ( const m of inPit ) {

		const was = before.posts.find( b => near( b.east, m.east, 1e-6 ) && near( b.north, m.north, 1e-6 ) );
		assert.ok( near( was.foot - m.foot, 2, 0.03 ), `${ was.foot } → ${ m.foot }` );

	}

	assert.ok( outside.every( m => before.posts.some( b => near( b.east, m.east, 1e-6 ) && near( b.foot, m.foot, 1e-6 ) ) ) );
	// 4.55 m of shore: past the steel shores' sizes, flagged.
	assert.ok( after.flags.includes( 'shore-long' ) && ! before.flags.includes( 'shore-long' ) );
	assert.ok( inPit.every( m => /^over/.test( m.size ) ) );
	await page.evaluate( i => window.twin.sidebar.select( window.placed[ i ] ), i );
	await frames( 2 );
	assert.match( ( await panelRows( 'S1' ) ).checks.value, /Stop: 4\.\d m from the sill to the stringer at \( [\d.]+, -?[\d.]+ \) m from its middle: longer than steel post shores go \(4\.0 m\)\. Frames, or aluminium shores\./ );
	// Aluminium shores take it.
	await setRow( 'support', 'aluminium post shores (45 kN)', 'S1' );
	assert.ok( ! ( await shored( i ) ).flags.includes( 'shore-long' ) );
	await pose( 1700, 1088, 6, 0, - 12 );
	await sceneShot( 'slab-over-pit' );
	assert.deepEqual( errors, [] );

} );

test( 'frames and on grade', async () => {

	await fresh();
	const i = await place( 'slab', { label: 'S1', points: [ [ - 5, - 5 ], [ 5, - 5 ], [ 5, 5 ], [ - 5, 5 ] ] }, 1700, 1200 );
	await page.evaluate( i => window.twin.sidebar.select( window.placed[ i ] ), i );
	await setRow( 'support', 'frame towers (22 kN a leg)', 'S1' );
	await frames( 2 );
	let s = await shored( i );
	assert.equal( s.falsework.shores, 0 );
	assert.ok( s.falsework.frames > 0 && s.counts.frame >= s.falsework.frames && s.counts.jack === 2 * s.falsework.legs );
	// Each frame leg's base jack on its sill on the ground.
	assert.ok( s.posts.every( m => near( m.foot, m.ground + 0.038, 0.02 ) ) );
	assert.ok( ! s.flags.includes( 'jack-travel' ) );
	assert.match( ( await panelRows( 'S1' ) ).shoring.value, /^Frame towers: Aluminium joists at 16 in on aluminium stringers on \d+ frames in rows 1\.2 m apart, braced at 2\.13 m/ );
	await pose( 1693, 1190, 4.5, 35, - 10 );
	await sceneShot( 'slab-frames' );
	// On grade: its edge boards only, the slab on the ground.
	await setRow( 'support', 'on grade (edge forms only)', 'S1' );
	await frames( 2 );
	s = await shored( i );
	assert.equal( s.falsework.shores, 0 );
	assert.ok( ! s.counts.shore && ! s.counts.frame && s.counts.board === 4 && s.counts.stake > 0 );
	assert.ok( near( s.levels.bottom, s.up, 1e-6 ) );
	const rows = await panelRows( 'S1' );
	assert.equal( rows[ 'form contact' ].value, '8.00 m² (86 ft²): its edges' );
	assert.equal( rows.reshores.shown, false );
	assert.equal( rows[ 'levels reshored below' ].shown, false );
	assert.deepEqual( errors, [] );

} );

test( 'edges typed in', async () => {

	await fresh();
	const i = await place( 'slab', { label: 'S1', points: [ [ - 5, - 5 ], [ 5, - 5 ], [ 5, 5 ], [ - 5, 5 ] ] }, 1700, 1300 );
	await page.evaluate( i => window.twin.sidebar.select( window.placed[ i ] ), i );
	await pose( 1700, 1284, 20, 0, - 50 );
	const before = await shored( i );
	const dimensions = await page.evaluate( () => window.twin.sidebar.handles.dimensions() );
	assert.deepEqual( dimensions.map( d => d.text ), [ 'E1 10.00 m', 'E2 10.00 m', 'E3 10.00 m', 'E4 10.00 m' ] );
	// The south edge typed to 12 m: its east end moves 2 m east.
	const e1 = dimensions.find( d => d.index === 0 );
	await page.mouse.click( e1.screen.x, e1.screen.y );
	const input = page.locator( '.dimension-input' );
	await input.waitFor( { state: 'visible' } );
	await page.keyboard.press( 'Control+A' );
	await page.keyboard.type( '12' );
	await page.keyboard.press( 'Enter' );
	await frames( 2 );
	const p = await params( i );
	assert.ok( near( Math.hypot( p.points[ 1 ][ 0 ] - p.points[ 0 ][ 0 ], p.points[ 1 ][ 1 ] - p.points[ 0 ][ 1 ] ), 12, 0.011 ), JSON.stringify( p.points ) );
	const after = await shored( i );
	assert.ok( after.falsework.shores > before.falsework.shores, `${ before.falsework.shores } → ${ after.falsework.shores } shores` );
	assert.equal( after.counts.shore, after.falsework.shores );
	assert.deepEqual( errors, [] );

} );

test( 'the Column tool: forms by section, on a pad footing', async () => {

	await fresh();
	const pad = await place( 'footing', { label: 'F1', shape: 'pad', width: 1.5, length: 1.5, depth: 0.4 }, 1700, 1400 );
	await pose( 1700, 1393, 6, 0, - 40 );
	await page.evaluate( () => [ ...document.querySelectorAll( '#library .card.tool' ) ].find( c => c.querySelector( '.name' ).textContent === 'Column' ).click() );
	const spot = await screenOf( 1700, 1400, 0.4 );
	await page.mouse.click( spot.x, spot.y );
	await page.waitForFunction( () => window.twin.models.entries.some( e => e.kind === 'column' ) );
	await frames( 4 );
	const c = await page.evaluate( () => {

		window.placed.push( window.twin.models.entries.find( e => e.kind === 'column' ) );
		return window.placed.length - 1;

	} );
	const p = await params( c );
	assert.equal( p.levelBy, 'footing' );
	assert.equal( p.on, await page.evaluate( f => window.placed[ f ].id, pad ) );
	assert.equal( ( await params( pad ) ).stage, 'stripped', 'the pad shown poured first' );
	let [ footing, column ] = [ await drawn( pad ), await drawn( c ) ];
	assert.ok( near( column.levels.bottom, footing.levels.top, 1e-6 ), `${ column.levels.bottom } on ${ footing.levels.top }` );
	// Its clamps as the design counts them.
	const expected = await page.evaluate( c => {

		const entry = window.placed[ c ];
		const { design, forms } = window.cc;
		return forms.columnForms( entry.params, design.pourShape( 'column', entry.params ), null, { ground: - 0.4 } ).quantities.clamps.count;

	}, c );
	assert.equal( column.counts.clamp, expected );
	assert.equal( column.counts.stud, 12 );
	let rows = await panelRows( 'C1' );
	assert.match( rows.formwork.value, /^Job-built ply with column clamps: Plyform with 3 stiffeners a face \(2x4 on edge\), \d column clamps from 18 in apart at the foot/ );
	assert.equal( rows.pressure.value, '70.6 kPa (1,475 psf): the full liquid head, 3.00 m (ACI 347)' );
	assert.match( rows.levels.value, /\(on F1\)/ );
	await pose( 1701.6, 1397.4, 3.2, - 30, - 22 );
	await sceneShot( 'column-job-built' );
	// Round: a tube.
	await setRow( 'section', 'round', 'C1' );
	await setRow( 'diameter (m)', 0.6, 'C1' );
	await frames( 2 );
	column = await drawn( c );
	assert.equal( ( await params( c ) ).forms, 'tube' );
	assert.equal( column.counts.tube, 1 );
	assert.ok( ! column.counts.clamp );
	rows = await panelRows( 'C1' );
	assert.match( rows.formwork.value, /^Fibre tube \(Sonotube-type\): A 24 in \(610 mm\) fibre tube/ );
	assert.match( rows.checks.value, /The nearest tube is 24 in \(610 mm\)/ );
	await sceneShot( 'column-tube' );
	// Its handles a circle's.
	const handles = await page.evaluate( () => window.twin.sidebar.handles.positions().map( h => h.type ) );
	assert.ok( handles.includes( 'radius' ), handles.join() );
	// Moved off the pad: it says so, and stands on the ground.
	await page.evaluate( c => {

		const entry = window.placed[ c ];
		entry.state.east += 2;
		window.twin.models.apply( entry );

	}, c );
	await frames( 2 );
	column = await drawn( c );
	assert.ok( column.flags.includes( 'column-off-footing' ) && near( column.levels.bottom, column.up, 1e-6 ) );
	assert.deepEqual( errors, [] );

} );

test( 'drops at the columns', async () => {

	await fresh();
	const i = await place( 'slab', { label: 'S1', points: [ [ - 6, - 6 ], [ 6, - 6 ], [ 6, 6 ], [ - 6, 6 ] ] }, 1800, 1100 );
	for ( const [ e, n ] of [ [ - 3, - 3 ], [ 3, - 3 ], [ 3, 3 ], [ - 3, 3 ] ] ) await place( 'column', { label: `C${ e }${ n }`, stage: 'stripped' }, 1800 + e, 1100 + n );
	await page.evaluate( i => window.twin.sidebar.select( window.placed[ i ] ), i );
	const before = await shored( i );
	// No shore stands on a column (within 0.3 m of its sides).
	assert.ok( before.posts.every( m => [ [ - 3, - 3 ], [ 3, - 3 ], [ 3, 3 ], [ - 3, 3 ] ].every( ( [ e, n ] ) => Math.abs( m.east - 1800 - e ) >= 0.5 - 1e-6 || Math.abs( m.north - 1100 - n ) >= 0.5 - 1e-6 ) ) );
	await press( 'Drops at the columns under it', 'S1' );
	await frames( 2 );
	assert.deepEqual( ( await params( i ) ).drops, [ [ - 3, - 3, 2, 2, 0.1 ], [ 3, - 3, 2, 2, 0.1 ], [ 3, 3, 2, 2, 0.1 ], [ - 3, 3, 2, 2, 0.1 ] ] );
	const after = await shored( i );
	// The shores under the drops stand 0.1 m shorter; the rest as they were.
	const inDrop = after.posts.filter( m => [ [ - 3, - 3 ], [ 3, - 3 ], [ 3, 3 ], [ - 3, 3 ] ].some( ( [ e, n ] ) => Math.abs( m.east - 1800 - e ) < 1 && Math.abs( m.north - 1100 - n ) < 1 ) );
	assert.ok( inDrop.length > 0 );
	for ( const m of after.posts ) {

		const was = before.posts.find( b => near( b.east, m.east, 1e-6 ) && near( b.north, m.north, 1e-6 ) );
		assert.ok( near( was.top - m.top, inDrop.includes( m ) ? 0.1 : 0, 1e-6 ), `${ was.top } → ${ m.top }` );

	}

	const rows = await panelRows( 'S1' );
	assert.match( rows.size.value, /4 drop panels/ );
	// 12 × 12 × 0.2 = 28.8 m³ and four 2 × 2 × 0.1 drops, 1.6: 30.40 m³.
	assert.match( rows.concrete.value, /^30\.40 m³ neat/ );
	await pose( 1797, 1091, 1.6, 20, 14 );
	await sceneShot( 'slab-drops' );
	// Undone in one step; and cleared.
	await page.evaluate( () => window.twin.sidebar.history.undo() );
	await frames( 2 );
	assert.deepEqual( ( await params( i ) ).drops, [] );
	await press( 'Drops at the columns under it', 'S1' );
	await frames( 2 );
	assert.equal( ( await params( i ) ).drops.length, 4 );
	await press( 'Clear drops', 'S1' );
	await frames( 2 );
	assert.deepEqual( ( await params( i ) ).drops ?? [], [] );
	assert.deepEqual( errors, [] );

} );

test( 'stripped: the slab and its reshores', async () => {

	await fresh();
	const i = await place( 'slab', { label: 'S1', points: [ [ - 5, - 5 ], [ 5, - 5 ], [ 5, 5 ], [ - 5, 5 ] ], reshores: 2 }, 1800, 1250 );
	let s = await shored( i );
	assert.ok( s.forms && ! s.concrete && ! s.reshores, 'formed' );
	assert.equal( s.falsework.reshores, 2 * s.falsework.shores );
	await page.evaluate( i => window.twin.sidebar.select( window.placed[ i ] ), i );
	await setRow( 'show', 'stripped', 'S1' );
	s = await shored( i );
	assert.ok( ! s.forms && s.concrete && s.reshores, 'stripped: the concrete and its reshores' );
	assert.equal( s.counts.reshore, s.falsework.shores );
	assert.match( ( await panelRows( 'S1' ) ).reshores.value, /^2 levels below: up to \d+ \(at the shores' grid\)$/ );
	await pose( 1800, 1238, 4, 0, - 4 );
	await sceneShot( 'slab-stripped' );
	// The Formwork row hides them too.
	await page.evaluate( () => window.twin.layers.setLayerShown( 'formwork', false ) );
	assert.ok( ! ( await shored( i ) ).reshores );
	await page.evaluate( () => window.twin.layers.setLayerShown( 'formwork', true ) );
	assert.deepEqual( errors, [] );

} );

// --- rebar ---------------------------------------------------------------------------------------

// A placed pour's bars as drawn: the marks drawn and the design's counts, and the box round its
// rebar meshes in its content's frame (x = u, y up from its bottom, z = -v), with what bounds it.
function barsDrawn( i ) {

	return page.evaluate( i => {

		const entry = window.placed[ i ];
		const content = entry.pivot.children[ 0 ];
		content.updateMatrixWorld( true );
		const design = window.twin.concrete.designOf( entry );
		const inverse = content.matrixWorld.clone().invert();
		const box = { min: [ Infinity, Infinity, Infinity ], max: [ - Infinity, - Infinity, - Infinity ] };
		let shown = false;
		content.traverse( o => {

			if ( ! o.isMesh || o.name !== 'rebar' ) return;
			shown = shown || ( o.visible && o.parent.visible );
			o.geometry.computeBoundingBox();
			const b = o.geometry.boundingBox.clone().applyMatrix4( o.matrixWorld ).applyMatrix4( inverse );
			for ( let k = 0; k < 3; k ++ ) {

				box.min[ k ] = Math.min( box.min[ k ], b.min.getComponent( k ) );
				box.max[ k ] = Math.max( box.max[ k ], b.max.getComponent( k ) );

			}

		} );
		const expected = Object.fromEntries( design.rebar.bars.map( bar => [ bar.mark, bar.count ] ) );
		const outline = design.shape.outline.flat();
		return {
			marks: content.userData.rebar?.marks ?? null,
			expected,
			box,
			shown,
			bounds: { minU: Math.min( ...outline.map( p => p[ 0 ] ) ), maxU: Math.max( ...outline.map( p => p[ 0 ] ) ), minV: Math.min( ...outline.map( p => p[ 1 ] ) ), maxV: Math.max( ...outline.map( p => p[ 1 ] ) ), height: design.shape.height },
			covers: design.rebar.covers,
			total: design.rebar.total,
			flags: design.flags.map( f => f.id ),
		};

	}, i );

}

test( 'bars drawn where planned, inside the concrete', async () => {

	await fresh();
	const f = await place( 'footing', { label: 'F1', points: [ [ - 4, 0 ], [ 4, 0 ] ], stage: 'stripped' }, 1500, 1600 );
	const footingId = await page.evaluate( f => window.twin.models.idOf( window.placed[ f ] ), f );
	const w = await place( 'concrete-wall', { label: 'W1', points: [ [ - 3.5, 0 ], [ 3.5, 0 ] ], levelBy: 'footing', on: footingId }, 1500, 1600 );
	const s = await place( 'slab', { label: 'S1', points: [ [ - 3, - 3 ], [ 3, - 3 ], [ 3, 3 ], [ - 3, 3 ] ], topAt: 0.3, stage: 'bars' }, 1520, 1600 );
	const c = await place( 'column', { label: 'C1', lapAbove: false }, 1540, 1600 );
	await frames( 4 );
	for ( const i of [ w, s, c ] ) {

		const d = await barsDrawn( i );
		assert.deepEqual( d.marks, d.expected, `pour ${ i }` );
		assert.ok( d.shown, `pour ${ i }'s bars shown` );
		// On plan, inside its outline less the side cover (to the 0.1 mm the runs are given in, and the
		// bars' surfaces: the box is round their outsides).
		const side = d.covers.sides / 1000 - 1e-3;
		assert.ok( d.box.min[ 0 ] >= d.bounds.minU + side && d.box.max[ 0 ] <= d.bounds.maxU - side, `pour ${ i } across ${ JSON.stringify( d.box ) } ${ JSON.stringify( d.bounds ) }` );
		assert.ok( - d.box.max[ 2 ] >= d.bounds.minV + side && - d.box.min[ 2 ] <= d.bounds.maxV - side, `pour ${ i } along ${ JSON.stringify( d.box ) }` );
		// Up: under its top less the cover; the wall's dowels down into its footing, on its bars.
		assert.ok( d.box.max[ 1 ] <= d.bounds.height - d.covers.top / 1000 + 1e-3, `pour ${ i } top ${ d.box.max[ 1 ] }` );
		if ( i === w ) assert.ok( near( d.box.min[ 1 ], - 0.3 + 0.075 + 0.016, 0.002 ), `the dowels' feet ${ d.box.min[ 1 ] }` );
		else assert.ok( d.box.min[ 1 ] >= 0, `pour ${ i } bottom ${ d.box.min[ 1 ] }` );

	}

	// The slab's mats on their chairs, the top on high chairs.
	assert.equal( await page.evaluate( s => window.placed[ s ].pivot.children[ 0 ].userData.rebar.chairs, s ), 72 );
	// A suspended slab's mats are on its deck: its falsework shows with them.
	assert.ok( ( await drawn( s ) ).forms && ! ( await drawn( s ) ).concrete );
	// Pictures, nothing selected: the wall's curtain and its dowels on the poured footing, then inside
	// its forms; the slab's mats on its deck; the column's cage, and a round one's spiral on a pad.
	await page.evaluate( ( [ w, f ] ) => {

		window.twin.models.setParams( window.placed[ w ], { stage: 'bars' } );
		window.twin.models.setParams( window.placed[ f ], { stage: 'poured' } );
		window.twin.sidebar.deselect();

	}, [ w, f ] );
	await frames( 3 );
	await pose( 1501.6, 1596.3, 2.6, - 25, - 20 );
	await sceneShot( 'footing-dowels' );
	await page.evaluate( w => window.twin.models.setParams( window.placed[ w ], { stage: 'formed' } ), w );
	await pose( 1503.9, 1600.6, 3.4, - 120, - 40 );
	await sceneShot( 'wall-bars' );
	await pose( 1521.5, 1601.5, 4.6, - 150, - 35 );
	await sceneShot( 'slab-mats' );
	await page.evaluate( c => window.twin.models.setParams( window.placed[ c ], { stage: 'bars' } ), c );
	await pose( 1541.4, 1598.6, 2.4, - 40, - 18 );
	await sceneShot( 'column-cage' );
	const pad = await place( 'footing', { label: 'F2', shape: 'pad', width: 1.5, length: 1.5, depth: 0.6, stage: 'poured' }, 1560, 1600 );
	const padId = await page.evaluate( f => window.twin.models.idOf( window.placed[ f ] ), pad );
	await place( 'column', { label: 'C2', section: 'round', width: 0.6, tieType: 'spiral', levelBy: 'footing', on: padId, stage: 'bars' }, 1560, 1600 );
	await frames( 3 );
	await pose( 1561.6, 1597.8, 2.2, - 35, - 22 );
	await sceneShot( 'column-spiral' );
	assert.deepEqual( errors, [] );

} );

test( 'stages: bars only, formed, poured; the Rebar row', async () => {

	await fresh();
	const w = await place( 'concrete-wall', { label: 'W1', points: [ [ - 3, 0 ], [ 3, 0 ] ], stage: 'bars' }, 1500, 1650 );
	await frames( 3 );
	let [ d, b ] = [ await drawn( w ), await barsDrawn( w ) ];
	assert.ok( b.shown && ! d.forms && ! d.concrete, 'bars only' );
	await page.evaluate( w => window.twin.models.setParams( window.placed[ w ], { stage: 'formed' } ), w );
	[ d, b ] = [ await drawn( w ), await barsDrawn( w ) ];
	assert.ok( b.shown && d.forms && ! d.concrete, 'formed, bars in' );
	await page.evaluate( w => window.twin.models.setParams( window.placed[ w ], { stage: 'poured' } ), w );
	[ d, b ] = [ await drawn( w ), await barsDrawn( w ) ];
	assert.ok( ! b.shown && d.forms && d.concrete, 'poured: the bars in the concrete' );
	await page.evaluate( w => window.twin.models.setParams( window.placed[ w ], { stage: 'formed' } ), w );
	// The Rebar row (listed again once the panel looks at its counts, every 300 ms) hides every pour's
	// bars, and shows them again.
	await page.waitForFunction( () => [ ...document.querySelectorAll( '#layers .rows *' ) ].some( e => e.textContent === 'Rebar' ), null, { timeout: 5000 } );
	await page.evaluate( () => window.twin.layers.setLayerShown( 'rebar', false ) );
	assert.ok( ! ( await barsDrawn( w ) ).shown && ( await drawn( w ) ).forms );
	await page.evaluate( () => window.twin.layers.setLayerShown( 'rebar', true ) );
	assert.ok( ( await barsDrawn( w ) ).shown );
	assert.deepEqual( errors, [] );

} );

test( 'the bar list card, and its CSV', async () => {

	await fresh();
	await page.context().grantPermissions( [ 'clipboard-read', 'clipboard-write' ], { origin: base } );
	const f = await place( 'footing', { label: 'F1', points: [ [ - 4, 0 ], [ 4, 0 ] ], stage: 'stripped' }, 1500, 1700 );
	const footingId = await page.evaluate( f => window.twin.models.idOf( window.placed[ f ] ), f );
	const w = await place( 'concrete-wall', { label: 'W1', points: [ [ - 3.5, 0 ], [ 3.5, 0 ] ], levelBy: 'footing', on: footingId }, 1500, 1700 );
	await frames( 3 );
	await page.evaluate( w => window.twin.sidebar.select( window.placed[ w ] ), w );
	await press( 'Bar list', 'W1' );
	const card = () => page.evaluate( () => {

		const card = document.querySelector( '.bar-list-card' );
		return { hidden: card.hidden, title: card.querySelector( '.title' ).textContent, rows: [ ...card.querySelectorAll( 'tbody tr' ) ].map( r => ( { mark: r.dataset.mark, count: Number( r.dataset.count ), mass: Number( r.dataset.mass ) } ) ), all: Number( card.querySelector( 'tfoot .all' )?.dataset.kg ) };

	} );
	let shown = await card();
	const expected = await page.evaluate( w => {

		const entry = window.placed[ w ];
		return window.cc.rebar.barList( window.twin.concrete.designOf( entry ).rebar, 'W1' ).map( row => ( { mark: row.mark, count: row.count, mass: row.mass } ) );

	}, w );
	assert.ok( ! shown.hidden && shown.title === 'Bar list: W1', shown.title );
	assert.deepEqual( shown.rows, expected );
	assert.deepEqual( shown.rows.map( r => r.mark ), [ 'W1-1', 'W1-2', 'W1-3' ] );
	await shot( 'bar-list' );
	// Copy as CSV: the list on the clipboard, its header first.
	await page.click( '.bar-list-card .copy' );
	await page.waitForTimeout( 200 );
	const pasted = await page.evaluate( () => navigator.clipboard.readText() );
	assert.equal( pasted, await page.evaluate( () => window.twin.concrete.barCard.csv() ) );
	assert.match( pasted, /^Mark,Size,Count,Length \(m\),Length \(ft-in\),Shape,A,B,C,D,Mass \(kg\),Where\nW1-1,15M,/ );
	// Changed while it's open: worked out again.
	await setRow( 'verticals apart (m, 0 = none)', 0.2, 'W1' );
	await frames( 2 );
	shown = await card();
	assert.ok( shown.rows[ 0 ].count > expected[ 0 ].count, 'more verticals' );
	// Every pour's: the footing's and the wall's together.
	await press( 'Bar list (all pours)', 'W1' );
	shown = await card();
	assert.equal( shown.title, 'Bar list: all pours' );
	assert.ok( shown.rows.some( r => r.mark.startsWith( 'F1-' ) ) && shown.rows.some( r => r.mark.startsWith( 'W1-' ) ) );
	const sum = await page.evaluate( () => window.twin.models.entries.filter( e => window.twin.concrete.isPour( e ) ).reduce( ( kg, e ) => kg + window.twin.concrete.designOf( e ).rebar.total, 0 ) );
	assert.ok( near( shown.all, sum, 0.2 ), `${ shown.all } ${ sum }` );
	await shot( 'bar-list-all' );
	// Esc closes it.
	await page.keyboard.press( 'Escape' );
	assert.ok( ( await card() ).hidden );
	assert.deepEqual( errors, [] );

} );

test( 'switching to ACI converts the sizes', async () => {

	await fresh();
	const w = await place( 'concrete-wall', { label: 'W1', points: [ [ - 3, 0 ], [ 3, 0 ] ], vertSize: '20M' }, 1500, 1750 );
	await frames( 2 );
	await page.evaluate( w => window.twin.sidebar.select( window.placed[ w ] ), w );
	let rows = await panelRows( 'W1' );
	assert.equal( rows.verticals.value, '20M' );
	assert.equal( rows.laps.value, '20M 750 mm; 15M 600 mm, top bars 800 mm (CSA A23.3 class B at 25 MPa)' );
	assert.equal( rows.cover.value, '75 mm bottom, 40 mm sides and top (F-2)' );
	assert.match( rows.rebar.value, /^\d+\.\d kg \(\d+ lb\): 20M [\d.]+ kg, 15M [\d.]+ kg; \d+ kg\/m³$/ );
	await setRow( 'bars by', 'ACI 318 (# bars)', 'W1' );
	await frames( 2 );
	const p = await params( w );
	assert.deepEqual( [ p.code, p.vertSize, p.horizSize ], [ 'aci', '#6', '#5' ] );
	rows = await panelRows( 'W1' );
	assert.equal( rows.verticals.value, '#6 (3/4 in)' );
	// ACI's laps at 25 MPa (3630 psi) and covers in inches: #6 39 in, #5 33 in (top 42).
	assert.match( rows.laps.value, /^#6 \d+ in; #5 \d+ in, top bars \d+ in \(ACI 318 class B at 3630 psi\)$/ );
	assert.equal( rows.cover.value, '3 in bottom, 2 in sides and top (F-2)' );
	// One undo step back to CSA.
	await page.evaluate( () => window.twin.sidebar.history.undo() );
	await frames( 2 );
	assert.deepEqual( await params( w ).then( q => [ q.code, q.vertSize ] ), [ 'csa', '20M' ] );
	assert.deepEqual( errors, [] );

} );

test( 'checks in the P panel', async () => {

	await fresh();
	const pad = await place( 'footing', { label: 'F1', shape: 'pad', width: 1.8, length: 1.8, depth: 0.4, stage: 'stripped' }, 1500, 1800 );
	const padId = await page.evaluate( f => window.twin.models.idOf( window.placed[ f ] ), pad );
	const c = await place( 'column', { label: 'C1', levelBy: 'footing', on: padId }, 1500, 1800 );
	await frames( 3 );
	await page.evaluate( c => window.twin.sidebar.select( window.placed[ c ] ), c );
	let rows = await panelRows( 'C1' );
	assert.match( rows.checks.value, /The dowels need 484 mm in the pad to develop in compression and it gives 293/ );
	assert.match( rows.checks.value, /CSA A23\.3-19 12\.3/ );
	assert.match( rows.laps.value, /^25M 750 mm in compression \(CSA A23\.3 12\.16\)$/ );
	// The pad deepened to 600 mm: no flag.
	await page.evaluate( f => window.twin.models.setParams( window.placed[ f ], { depth: 0.6 } ), pad );
	await frames( 2 );
	rows = await panelRows( 'C1' );
	assert.doesNotMatch( rows.checks.value ?? '', /develop in compression/ );
	assert.deepEqual( errors, [] );

} );

test( 'the saved fixtures placed in a page save back the same', async () => {

	await fresh();
	const all = [ ...FIXTURES.saved, ...FIXTURES.saved2 ];
	for ( const [ k, { kind, params } ] of all.entries() ) await place( kind, JSON.parse( JSON.stringify( params ) ), 1800 + ( k % 4 ) * 30, 1350 + Math.floor( k / 4 ) * 30 );
	await frames( 4 );
	const saved = await page.evaluate( () => window.twin.layout.getData().items.map( item => ( { kind: item.kind, params: item.params } ) ) );
	assert.deepEqual( saved.map( item => JSON.stringify( item ) ), all.map( item => JSON.stringify( item ) ) );
	assert.deepEqual( errors, [] );

} );

test( 'saved and reloaded the same, and old layouts unchanged', async () => {

	await fresh();
	await place( 'footing', { label: 'F1', points: [ [ - 5, - 5 ], [ 5, - 5 ], [ 5, 5 ], [ - 5, 5 ], [ - 5, - 5 ] ], width: 0.8 }, 1600, 1500 );
	const footingId = await page.evaluate( () => window.twin.models.idOf( window.placed[ 0 ] ) );
	await place( 'concrete-wall', { label: 'W1', points: [ [ - 5, - 5 ], [ 5, - 5 ], [ 5, 5 ], [ - 5, 5 ], [ - 5, - 5 ] ], levelBy: 'footing', on: footingId, stage: 'poured' }, 1600, 1500 );
	await place( 'concrete-wall', { label: 'W2', points: [ [ 0, 0 ], [ 8, 0 ] ], height: 3, forms: 'hand-set', braces: 'left' }, 1620, 1500 );
	await place( 'slab', { label: 'S1', points: [ [ - 4, - 4 ], [ 4, - 4 ], [ 4, 4 ], [ - 4, 4 ] ], support: 'frames', reshores: 1, drops: [ [ 0, 0, 2, 2, 0.1 ] ] }, 1640, 1500 );
	await place( 'column', { label: 'C1', section: 'round', width: 0.6 }, 1640, 1500 );
	await frames( 4 );
	const before = await page.evaluate( () => ( {

		items: window.twin.layout.getData().items,
		drawn: window.placed.map( entry => ( { counts: entry.pivot.children[ 0 ].userData.forms.counts, y: entry.pivot.children[ 0 ].position.y } ) ),

	} ) );
	assert.deepEqual( before.items.map( item => item.params ), [
		{ label: 'F1', points: [ [ - 5, - 5 ], [ 5, - 5 ], [ 5, 5 ], [ - 5, 5 ], [ - 5, - 5 ] ], width: 0.8 },
		{ label: 'W1', stage: 'poured', points: [ [ - 5, - 5 ], [ 5, - 5 ], [ 5, 5 ], [ - 5, 5 ], [ - 5, - 5 ] ], levelBy: 'footing', on: footingId },
		{ label: 'W2', points: [ [ 0, 0 ], [ 8, 0 ] ], height: 3, forms: 'hand-set', braces: 'left' },
		{ label: 'S1', points: [ [ - 4, - 4 ], [ 4, - 4 ], [ 4, 4 ], [ - 4, 4 ] ], support: 'frames', reshores: 1, drops: [ [ 0, 0, 2, 2, 0.1 ] ] },
		{ label: 'C1', section: 'round', width: 0.6 },
	] );
	assert.ok( near( before.drawn[ 1 ].y, 0.3, 1e-6 ), 'the loop wall on its footing' );
	await page.evaluate( ( [ key, value ] ) => localStorage.setItem( key, value ), [ LAYOUT_KEY, JSON.stringify( { version: 2, site: 'Neptune Terminals', lat: 49.605, lon: - 123.0218, items: before.items, extras: {} } ) ] );
	await openApp();
	await page.waitForFunction( () => window.twin.models.entries.filter( e => window.twin.concrete.isPour( e ) ).length === 5 );
	await frames( 4 );
	const after = await page.evaluate( () => {

		window.placed = window.twin.models.entries.filter( e => window.twin.concrete.isPour( e ) );
		return {
			items: window.twin.layout.getData().items,
			drawn: window.placed.map( entry => ( { counts: entry.pivot.children[ 0 ].userData.forms.counts, y: entry.pivot.children[ 0 ].position.y } ) ),
		};

	} );
	assert.deepEqual( after.items.map( item => JSON.stringify( item ) ), before.items.map( item => JSON.stringify( item ) ) );
	assert.deepEqual( after.drawn, before.drawn );
	// A layout from before concrete: the excavation suite's old pits, saved back byte for byte.
	const old = OLD_PITS.map( pit => ( { name: 'Excavation', kind: 'excavation', params: pit.params, east: pit.at[ 0 ], north: pit.at[ 1 ], up: pit.at[ 3 ], heading: pit.at[ 2 ], scale: 1 } ) );
	await page.evaluate( ( [ key, value ] ) => localStorage.setItem( key, value ), [ LAYOUT_KEY, JSON.stringify( { version: 2, site: 'Neptune Terminals', lat: 49.605, lon: - 123.0218, items: old, extras: {} } ) ] );
	await openApp();
	await page.waitForFunction( n => window.twin.models.entries.filter( e => e.kind === 'excavation' ).length === n, old.length );
	await frames( 4 );
	const saved = await page.evaluate( () => window.twin.layout.getData().items );
	assert.deepEqual( saved.map( item => JSON.stringify( item ) ), old.map( item => JSON.stringify( item ) ) );
	await page.evaluate( key => localStorage.removeItem( key ), LAYOUT_KEY );
	await openApp();
	assert.deepEqual( errors, [] );

} );
