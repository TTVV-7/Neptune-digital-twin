// npm run test:concrete-ui: footings and walls (src/concrete.js) in a real browser, against the Vite
// dev server with no Google tiles; every request that isn't to the local server is blocked. The
// Footing tool (clicked point by point, double-click to end) places a strip formed in lumber side
// boards on stakes, its P panel's quantities as the design works them out; a pad from the P panel,
// its handles a rectangle, and one cast against the earth with no forms; the Wall tool drawn over a
// strip footing stands on it and follows it, and moved off it says so and stands on the ground; a
// wall's forms tightening as the pour gets faster, and hand-set panels past their rating giving the
// fastest pour instead; the stages and the Show panel's Formwork row; saved and reloaded the same,
// and an old layout saved back as it was.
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

		window.cc = { design: await import( '/src/concrete-design.js' ), forms: await import( '/src/formwork-design.js' ), kinds: await import( '/src/kinds.js' ) };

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
	assert.deepEqual( Object.keys( made.saved ), [ 'label', 'points' ] );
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
	assert.ok( d.forms && ! d.concrete, 'formed: forms, no concrete yet' );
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
	await pose( 1488, 1200, 14, 90, - 35 );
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
	// The footing was shown formed: it's poured and stripped before the wall's formed on it.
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

test( 'saved and reloaded the same, and old layouts unchanged', async () => {

	await fresh();
	await place( 'footing', { label: 'F1', points: [ [ - 5, - 5 ], [ 5, - 5 ], [ 5, 5 ], [ - 5, 5 ], [ - 5, - 5 ] ], width: 0.8 }, 1600, 1500 );
	const footingId = await page.evaluate( () => window.twin.models.idOf( window.placed[ 0 ] ) );
	await place( 'concrete-wall', { label: 'W1', points: [ [ - 5, - 5 ], [ 5, - 5 ], [ 5, 5 ], [ - 5, 5 ], [ - 5, - 5 ] ], levelBy: 'footing', on: footingId, stage: 'poured' }, 1600, 1500 );
	await place( 'concrete-wall', { label: 'W2', points: [ [ 0, 0 ], [ 8, 0 ] ], height: 3, forms: 'hand-set', braces: 'left' }, 1620, 1500 );
	await frames( 4 );
	const before = await page.evaluate( () => ( {

		items: window.twin.layout.getData().items,
		drawn: window.placed.map( entry => ( { counts: entry.pivot.children[ 0 ].userData.forms.counts, y: entry.pivot.children[ 0 ].position.y } ) ),

	} ) );
	assert.deepEqual( before.items.map( item => item.params ), [
		{ label: 'F1', points: [ [ - 5, - 5 ], [ 5, - 5 ], [ 5, 5 ], [ - 5, 5 ], [ - 5, - 5 ] ], width: 0.8 },
		{ label: 'W1', stage: 'poured', points: [ [ - 5, - 5 ], [ 5, - 5 ], [ 5, 5 ], [ - 5, 5 ], [ - 5, - 5 ] ], levelBy: 'footing', on: footingId },
		{ label: 'W2', points: [ [ 0, 0 ], [ 8, 0 ] ], height: 3, forms: 'hand-set', braces: 'left' },
	] );
	assert.ok( near( before.drawn[ 1 ].y, 0.3, 1e-6 ), 'the loop wall on its footing' );
	await page.evaluate( ( [ key, value ] ) => localStorage.setItem( key, value ), [ LAYOUT_KEY, JSON.stringify( { version: 2, site: 'Neptune Terminals', lat: 49.605, lon: - 123.0218, items: before.items, extras: {} } ) ] );
	await openApp();
	await page.waitForFunction( () => window.twin.models.entries.filter( e => window.twin.concrete.isPour( e ) ).length === 3 );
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
