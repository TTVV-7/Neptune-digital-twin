// npm run test:trench-ui: trenches (src/trenches.js) in a real browser, against the Vite dev server
// with no Google tiles; every request that isn't to the local server is blocked. The Trench tool
// (clicked point by point, double-click to end) digs on grade; its points dragged, added and taken
// out with the shared handles; a 1 km trench makes chunks only along its path; hidden, it isn't dug;
// saved and reloaded the same; the pipe on its invert and its bedding, trench boxes leg by leg, the
// library's RCP and duct bank laid where they fit; its label; the P panel's fields, levels (a grade
// typed in, fixed levels), the cover warning, quantities and the spoil pile; the profile card.
//
// Needs Playwright with Chromium (npm i -D playwright && npx playwright install chromium).
// TEST_VITE_PORT picks the port, or TEST_BASE=<url> uses a dev server that's already running
// (started without a Maps key); TEST_SCREENSHOTS=<folder> saves pictures.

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
	await page.waitForFunction( () => window.twin?.sidebar && window.twin.terrain && window.twin.trenches && ! window.twin.layout.loading );
	await page.evaluate( async () => {

		window.tr = { design: await import( '/src/trench-design.js' ), kinds: await import( '/src/kinds.js' ), boxes: await import( '/src/box-run.js' ) };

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

// Places a trench; returns its index in window.placed. Dug at once (no animation).
async function place( params, east, north, heading = 0 ) {

	return page.evaluate( async ( { params, east, north, heading } ) => {

		const { models, earthworks, terrain } = window.twin;
		const entry = await models.load( { kind: 'trench', params, east, north, heading, up: null } );
		earthworks.anims.delete( entry );
		terrain.flush();
		window.placed = [ ...window.placed ?? [], entry ];
		return window.placed.length - 1;

	}, { params, east, north, heading } );

}

// Waits for every dig to finish and the terrain to be up to date.
async function dug() {

	await page.waitForFunction( () => window.twin.earthworks.anims.size === 0, null, { timeout: 30000 } );
	await page.evaluate( () => window.twin.terrain.flush() );
	await frames( 2 );

}

async function shot( name ) {

	if ( SHOTS ) await page.screenshot( { path: join( SHOTS, `${ name }.png` ) } );

}

// The selected trench's P panel rows: { name: { shown, value } }.
function panelRows() {

	return page.evaluate( () => {

		const folder = [ ...document.querySelectorAll( '.lil-gui.lil-root > .lil-children > .lil-gui' ) ].find( f => ! f.classList.contains( 'lil-closed' ) && f.querySelector( '.lil-title' )?.textContent === 'Trench' );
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

	} );

}

function setRow( name, value ) {

	return page.evaluate( ( [ name, value ] ) => {

		const folder = [ ...document.querySelectorAll( '.lil-gui.lil-root > .lil-children > .lil-gui' ) ].find( f => ! f.classList.contains( 'lil-closed' ) && f.querySelector( '.lil-title' )?.textContent === 'Trench' );
		const named = text => name.endsWith( '…' ) ? text?.startsWith( name.slice( 0, - 1 ) ) : text === name;
		const row = [ ...folder.querySelectorAll( '.lil-controller' ) ].find( c => named( c.querySelector( '.lil-name' )?.textContent ) && c.style.display !== 'none' );
		if ( ! row ) throw new Error( `no row ${ name }` );
		const select = row.querySelector( 'select' );
		if ( select ) {

			select.selectedIndex = [ ...select.options ].findIndex( o => o.textContent === value );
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

	}, [ name, value ] );

}

const params = i => page.evaluate( i => JSON.parse( JSON.stringify( window.placed[ i ].params ) ), i );
const handleList = () => page.evaluate( () => window.twin.sidebar.handles.positions().map( ( { type, index, screen } ) => ( { type, index, x: screen.x, y: screen.y } ) ) );

// The fitted meshes of trench i: name and world box.
function meshesOf( i ) {

	return page.evaluate( i => {

		const entry = window.placed[ i ];
		entry.pivot.updateMatrixWorld( true );
		const out = [];
		entry.pivot.traverse( o => {

			if ( ! o.isMesh || o.name === 'Trench cap' ) return;
			o.geometry.computeBoundingBox();
			const box = o.geometry.boundingBox.clone().applyMatrix4( o.matrixWorld );
			out.push( { name: o.name, min: box.min.toArray(), max: box.max.toArray() } );

		} );
		return out;

	}, i );

}

test( 'the Trench tool: click a path, double-click, and it digs on grade', async () => {

	await fresh();
	await pose( 1500, 1060, 40, 0, - 55 );
	await page.evaluate( () => [ ...document.querySelectorAll( '#library .card.tool' ) ].find( c => c.querySelector( '.name' ).textContent === 'Trench' ).click() );
	for ( const [ e, n ] of [ [ 1485, 1085 ], [ 1505, 1085 ] ] ) {

		const s = await screenOf( e, n );
		await page.mouse.click( s.x, s.y );
		await page.waitForTimeout( 350 );

	}

	const last = await screenOf( 1515, 1100 );
	await page.mouse.move( last.x, last.y, { steps: 3 } );
	// While it's drawn: its length so far by the pointer.
	assert.match( await page.evaluate( () => document.querySelector( '.drawing-label' )?.textContent ?? '' ), /^[\d.]+ m · 1 bend · 1\.8 m to the invert$/ );
	await page.mouse.dblclick( last.x, last.y );
	await page.waitForFunction( () => window.twin.models.entries.some( e => e.kind === 'trench' ) );
	await dug();
	const made = await page.evaluate( () => {

		const entry = window.twin.models.entries.find( e => e.kind === 'trench' );
		window.placed = [ entry ];
		const { terrain, earthworks } = window.twin;
		const design = earthworks.designs.get( entry );
		const { geom } = design;
		const [ u, v ] = window.tr.design.pointAt( geom.path, 10 );
		const { east, north } = { east: entry.state.east + u, north: entry.state.north + v };
		const kind = window.tr.kinds.getKind( 'trench' );
		return {
			points: entry.params.points.length,
			heading: entry.state.heading,
			saved: kind.save( entry.params ),
			surface: terrain.surfaceAt( - east, north ),
			ground: terrain.groundAt( - east, north ),
			cut: Number( kind.readouts.find( r => r.label === 'cut (bank)' ).get( entry ).split( ' ' )[ 0 ] ),
			design: window.tr.design.trenchVolumes( geom, entry.params ).cut,
			selected: window.twin.sidebar.getSelected() === entry,
			label: earthworks.labels.text( entry ),
		};

	} );
	assert.equal( made.points, 3 );
	assert.equal( made.heading, 0 );
	assert.ok( made.selected, 'selected when made' );
	assert.deepEqual( Object.keys( made.saved ), [ 'points', 'slopeBy' ] );
	assert.ok( near( made.ground - made.surface, 1.95, 0.05 ), `${ made.ground - made.surface } m dug` );
	assert.ok( near( made.cut, made.design, 0.02 * made.design ), `${ made.cut } m³ against ${ made.design }` );
	assert.match( made.label, /^Trench · \d+ m · 8 in PVC · 0\.00 % · \d+ m³ cut$/ );
	assert.equal( await page.evaluate( () => document.querySelectorAll( '.drawing-label' ).length ), 0, 'the label goes' );
	assert.deepEqual( errors, [] );

} );

test( 'its points: a dot on each, a plus on each leg, double-click takes one out, never fewer than 2', async () => {

	await fresh();
	const i = await place( { points: [ [ - 12, 0 ], [ 0, 0 ], [ 12, 0 ] ], slopeBy: 'soil' }, 1500, 1200 );
	await page.evaluate( i => window.twin.sidebar.select( window.placed[ i ] ), i );
	await page.evaluate( () => window.twin.panel.gui.hide() );
	await pose( 1500, 1180, 30, 0, - 55 );
	await page.waitForFunction( () => window.twin.sidebar.handles.positions().filter( h => h.type === 'point' ).length === 3 );
	await page.waitForTimeout( 300 );
	let list = await handleList();
	assert.equal( list.filter( h => h.type === 'insert' ).length, 2, 'a plus on each leg, none closing it' );
	// A plus adds a point halfway.
	await page.mouse.click( list.find( h => h.type === 'insert' && h.index === 0 ).x, list.find( h => h.type === 'insert' && h.index === 0 ).y );
	await page.waitForTimeout( 300 );
	assert.deepEqual( ( await params( i ) ).points, [ [ - 12, 0 ], [ - 6, 0 ], [ 0, 0 ], [ 12, 0 ] ] );
	// A double-click takes one out, down to two and no further.
	for ( const left of [ 3, 2, 2 ] ) {

		list = await handleList();
		const dot = list.find( h => h.type === 'point' && h.index === 1 );
		await page.mouse.dblclick( dot.x, dot.y );
		await page.waitForTimeout( 400 );
		assert.equal( ( await params( i ) ).points.length, left );

	}

	// Dragged, the end moves and it's dug again there; Undo puts it back.
	list = await handleList();
	const end = list.find( h => h.type === 'point' && h.index === 1 );
	const to = await screenOf( 1512, 1206 );
	await page.mouse.move( end.x, end.y );
	await page.mouse.down();
	await page.mouse.move( to.x, to.y, { steps: 6 } );
	assert.match( await page.evaluate( () => window.twin.sidebar.handles.label() ), /^[\d.]+ m · 0\.00 % · 8 in PVC$/ );
	await page.mouse.up();
	await page.waitForTimeout( 300 );
	const moved = await page.evaluate( i => {

		const entry = window.placed[ i ];
		const [ u, v ] = entry.params.points[ 1 ];
		return [ entry.state.east + u, entry.state.north + v ];

	}, i );
	assert.ok( near( moved[ 0 ], 1512, 0.3 ) && near( moved[ 1 ], 1206, 0.3 ), String( moved ) );
	await dug();
	assert.ok( await page.evaluate( () => window.twin.terrain.surfaceAt( - 1511, 1205.5 ) ) < - 1.5, 'dug at the new end' );
	await page.keyboard.press( 'Control+z' );
	await page.waitForTimeout( 300 );
	assert.equal( ( await params( i ) ).points.length, 2 );
	assert.deepEqual( errors, [] );

} );

test( 'a 1 km diagonal trench makes chunks only along its path', async () => {

	await fresh();
	const before = await page.evaluate( () => window.twin.terrain.chunks.size );
	await place( { points: [ [ - 353, - 353 ], [ 353, 353 ] ] }, 3000, 3000 );
	const after = await page.evaluate( () => window.twin.terrain.chunks.size );
	// The box round it, 706 m square, would be 23 × 23 chunks of 32 m.
	const box = Math.ceil( 720 / 32 ) ** 2;
	assert.ok( after - before < box / 3, `${ after - before } chunks against ${ box } for the box` );
	const pieces = await page.evaluate( () => window.twin.earthworks.designs.get( window.placed.at( - 1 ) ).parts.length );
	assert.equal( pieces, 20 );
	assert.ok( await page.evaluate( () => window.twin.terrain.surfaceAt( - 3000, 3000 ) ) < - 1.9 );

} );

test( 'hidden, it isn\'t dug; shown again, it is', async () => {

	await fresh();
	const i = await place( { points: [ [ - 10, 0 ], [ 10, 0 ] ] }, 1500, 1300 );
	const surface = () => page.evaluate( () => {

		window.twin.terrain.flush();
		return window.twin.terrain.surfaceAt( - 1500, 1300 );

	} );
	assert.ok( await surface() < - 1.9 );
	await page.evaluate( i => window.twin.models.setHidden( window.placed[ i ], true ), i );
	assert.ok( near( await surface(), 0, 0.01 ), 'not dug while hidden' );
	const cut = await page.evaluate( i => window.tr.kinds.getKind( 'trench' ).readouts.find( r => r.label === 'cut (bank)' ).get( window.placed[ i ] ), i );
	assert.notEqual( cut, '0.0 m³', 'its P panel still says what it would cut' );
	await page.evaluate( i => window.twin.models.setHidden( window.placed[ i ], false ), i );
	assert.ok( await surface() < - 1.9, 'dug again' );

} );

test( 'saved and reloaded: the same params and the same ground', async () => {

	await fresh();
	const i = await place( { points: [ [ - 15, - 5 ], [ 5, - 5 ], [ 15, 5 ] ], slopeBy: 'soil' }, 1600, 1100 );
	await place( { points: [ [ - 15, 0 ], [ 15, 0 ] ], material: 'rcp', size: 36, method: 'box', invertBy: 'level', invertStart: - 2.5, invertEnd: - 2.8, spoil: 'left' }, 1600, 1140 );
	const before = await page.evaluate( () => {

		const { layout, terrain } = window.twin;
		const heights = [];
		for ( let x = - 1620; x <= - 1580; x += 0.5 ) for ( const z of [ 1095, 1100, 1140 ] ) heights.push( terrain.surfaceAt( x, z ) );
		return { items: layout.getData().items, heights };

	} );
	// A new trench saves its points and the soil's slope, and nothing else of its params.
	assert.deepEqual( before.items[ 0 ], { name: 'Trench', kind: 'trench', params: { points: [ [ - 15, - 5 ], [ 5, - 5 ], [ 15, 5 ] ], slopeBy: 'soil' }, east: 1600, north: 1100, up: null, heading: 0, scale: 1 } );
	assert.deepEqual( before.items[ 1 ].params, { points: [ [ - 15, 0 ], [ 15, 0 ] ], material: 'rcp', size: 36, invertBy: 'level', invertStart: - 2.5, invertEnd: - 2.8, method: 'box', spoil: 'left' } );
	await page.evaluate( ( [ key, value ] ) => localStorage.setItem( key, value ), [ LAYOUT_KEY, JSON.stringify( { version: 2, site: 'Neptune Terminals', lat: 49.3005, lon: - 123.0218, items: before.items, extras: {} } ) ] );
	await openApp();
	await page.waitForFunction( () => window.twin.models.entries.filter( e => e.kind === 'trench' ).length === 2 );
	await page.evaluate( () => {

		for ( const entry of window.twin.earthworks.anims.keys() ) window.twin.earthworks.anims.delete( entry );

	} );
	await dug();
	const after = await page.evaluate( () => {

		const { layout, terrain } = window.twin;
		const heights = [];
		for ( let x = - 1620; x <= - 1580; x += 0.5 ) for ( const z of [ 1095, 1100, 1140 ] ) heights.push( terrain.surfaceAt( x, z ) );
		return { items: layout.getData().items, heights };

	} );
	assert.deepEqual( after.items.map( item => JSON.stringify( item ) ), before.items.map( item => JSON.stringify( item ) ) );
	assert.deepEqual( after.heights, before.heights );
	assert.ok( i >= 0 );
	// Old layouts with no trenches load and save as they were (test:excavation-ui checks a whole one).
	await page.evaluate( key => localStorage.removeItem( key ), LAYOUT_KEY );
	await openApp();

} );

test( 'the pipe lies on its invert, the bedding under it, the boxes along each leg', async () => {

	await fresh();
	const i = await place( { points: [ [ - 20, 0 ], [ 20, 0 ] ], invertBy: 'level', invertStart: - 2, invertEnd: - 2.4 }, 1500, 1400 );
	const meshes = await meshesOf( i );
	const pipe = meshes.find( m => m.name === 'pipe: pvc' );
	const bedding = meshes.find( m => m.name === 'bedding' );
	// Level from end to end: its lowest is the end's invert, its highest the start's crown.
	assert.ok( near( pipe.min[ 1 ], - 2.4, 0.02 ) && near( pipe.max[ 1 ], - 2 + 0.2134, 0.02 ), JSON.stringify( pipe ) );
	assert.ok( near( bedding.max[ 1 ], - 2, 0.02 ) && near( bedding.min[ 1 ], - 2.4 - 0.15, 0.02 ), JSON.stringify( bedding ) );
	// Across: the trench's width, centred on the path.
	assert.ok( near( bedding.max[ 2 ] - bedding.min[ 2 ], 0.85, 0.02 ) && near( ( bedding.max[ 2 ] + bedding.min[ 2 ] ) / 2, 1400, 0.01 ) );
	// The floor it's dug to is the bedding's bottom.
	const floor = await page.evaluate( () => window.twin.terrain.surfaceAt( - 1500, 1400 ) );
	assert.ok( near( floor, - 2.2 - 0.15, 0.03 ), String( floor ) );

	// In a trench box, on an L: a run of boxes along each leg, stacked for its depth.
	const j = await place( { points: [ [ - 15, - 10 ], [ 15, - 10 ], [ 15, 20 ] ], method: 'box', depthStart: 2.5, depthEnd: 2.5 }, 1500, 1500 );
	const expected = await page.evaluate( j => {

		const { boxRun, boxStack } = window.tr.boxes;
		const geom = window.twin.earthworks.designs.get( window.placed[ j ] ).geom;
		return geom.path.legs.reduce( ( sum, leg ) => sum + boxRun( leg.length ).length * boxStack( geom.maxDepth ).length, 0 );

	}, j );
	const boxes = await page.evaluate( j => window.placed[ j ].pivot.getObjectByName( 'Trench pipe and lines' ).userData.boxes, j );
	assert.ok( await page.evaluate( j => window.placed[ j ].pivot.getObjectByName( 'trench box' ) !== undefined, j ) );
	assert.equal( boxes, expected );
	assert.deepEqual( errors, [] );

} );

test( 'a 36 in RCP is laid from the library\'s pipe; a 0.5 × 0.4 duct bank from its model; others are cylinders', async () => {

	await fresh();
	const names = async params => [ ...new Set( ( await meshesOf( await place( { points: [ [ - 10, 0 ], [ 10, 0 ] ], ...params }, 1500, 1600 ) ) ).map( m => m.name ) ) ].sort();
	assert.deepEqual( await names( { material: 'rcp', size: 36 } ), [ 'bedding', 'model: rcp-pipe-36in' ] );
	assert.deepEqual( await names( { material: 'rcp', size: 24 } ), [ 'bedding', 'pipe: rcp' ] );
	assert.deepEqual( await names( { carries: 'duct' } ), [ 'bedding', 'model: duct-bank-6way' ] );
	assert.deepEqual( await names( { carries: 'duct', ductWidth: 1, ductHeight: 0.6 } ), [ 'bedding', 'duct bank' ] );
	assert.deepEqual( await names( { material: 'hdpe', size: 18 } ), [ 'bedding', 'pipe: hdpe' ] );
	assert.deepEqual( await names( { material: 'custom', od: 0.4, bedding: 0 } ), [ 'pipe: custom' ] );

} );

test( 'P panel: the fields for a pipe, a custom pipe and a duct bank', async () => {

	await fresh();
	const i = await place( { points: [ [ - 10, 0 ], [ 10, 0 ] ], slopeBy: 'soil' }, 1500, 1700 );
	await page.evaluate( i => window.twin.sidebar.select( window.placed[ i ] ), i );
	await frames( 2 );
	let rows = await panelRows();
	assert.equal( rows[ 'what goes in it' ].value, 'a pipe' );
	assert.equal( rows.pipe.value, 'PVC sewer (SDR 35)' );
	assert.equal( rows.size.value, '8 in (213 mm OD)' );
	assert.ok( rows[ 'width at the floor (0 = 0.85 m)' ].shown );
	assert.ok( ! rows[ 'outside diameter (m)' ].shown && ! rows[ 'duct bank width (m)' ].shown );
	await setRow( 'pipe', 'HDPE, dual-wall corrugated' );
	rows = await panelRows();
	assert.deepEqual( ( await params( i ) ).size, 12, 'the size snaps to the material\'s' );
	assert.equal( rows.size.value, '12 in (368 mm OD)' );
	assert.ok( rows[ 'width at the floor (0 = 1.00 m)' ].shown );
	await setRow( 'pipe', 'other (an OD of my own)' );
	rows = await panelRows();
	assert.ok( rows[ 'outside diameter (m)' ].shown && ! rows.size.shown );
	await setRow( 'what goes in it', 'a duct bank' );
	rows = await panelRows();
	assert.ok( rows[ 'duct bank width (m)' ].shown && rows[ 'duct bank height (m)' ].shown && ! rows.pipe.shown && ! rows[ 'outside diameter (m)' ].shown );
	assert.equal( rows[ 'width at the floor' ].value, '1.10 m' );
	// Sides: a trench box, and the slope's rows go.
	await setRow( 'sides', 'trench box' );
	rows = await panelRows();
	assert.ok( ! rows[ 'slope (h : v)' ]?.shown && ! [ ...Object.keys( rows ) ].some( name => name.startsWith( 'slope (' ) && rows[ name ].shown ) );
	assert.match( rows[ 'trench boxes' ].value, /^20\.0 m: \d+ × 8 × \d+ ft/ );
	assert.deepEqual( errors, [] );

} );

test( 'levels: typing a grade moves the end invert; switching to fixed levels keeps them where they were', async () => {

	await fresh();
	const i = await place( { points: [ [ - 20, 0 ], [ 20, 0 ] ] }, 1500, 1800 );
	await page.evaluate( i => window.twin.sidebar.select( window.placed[ i ] ), i );
	await frames( 2 );
	await setRow( 'grade (%, falling to the end)', 1 );
	await dug();
	let p = await params( i );
	assert.equal( p.depthEnd, 2.2 );
	let rows = await panelRows();
	assert.equal( rows.grade.value, '1.00 %' );
	assert.equal( rows.inverts.value, 'start -1.80 (1.80 m down) → end -2.20 (2.20 m down)' );
	await setRow( 'inverts by', 'fixed levels' );
	p = await params( i );
	assert.deepEqual( [ p.invertBy, p.invertStart, p.invertEnd ], [ 'level', - 1.8, - 2.2 ] );
	rows = await panelRows();
	assert.equal( rows.inverts.value, 'start -1.80 (fixed) → end -2.20 (fixed)' );
	assert.ok( rows[ 'invert at the start (m)' ].shown && ! rows[ 'depth to the invert at the start (m)' ].shown );
	await setRow( 'grade (%, falling to the end)', 0.5 );
	assert.equal( ( await params( i ) ).invertEnd, - 2 );
	// And back: the depths they have now.
	await setRow( 'inverts by', 'depth below the ground' );
	p = await params( i );
	assert.deepEqual( [ p.depthStart, p.depthEnd ], [ 1.8, 2 ] );

} );

test( 'cover under the minimum is a warning, with where', async () => {

	await fresh();
	const i = await place( { points: [ [ - 20, 0 ], [ 20, 0 ] ], depthStart: 0.6, depthEnd: 1.5, slopeBy: 'soil' }, 1500, 1900 );
	await page.evaluate( i => window.twin.sidebar.select( window.placed[ i ] ), i );
	await frames( 2 );
	const rows = await panelRows();
	assert.equal( rows[ 'least cover' ].value, '0.39 m at 0+000 (under 0.9 m)' );
	assert.match( rows.checks.value, /^Cover under 0\.9 m: 0\.39 m over the pipe at its least \(0\+000\), from 0\+000 to 0\+0(2|3)\d\./ );

} );

test( 'spoil pile: a ridge beside the longest leg on the chosen side, holding the loose cut', async () => {

	await fresh();
	const i = await place( { points: [ [ - 20, 0 ], [ 10, 0 ], [ 10, 8 ] ], slopeBy: 'soil' }, 1500, 2000 );
	await pose( 1500, 1960, 40, 0, - 50 );
	for ( const [ side, sign ] of [ [ 'right', - 1 ], [ 'left', 1 ] ] ) {

		await page.evaluate( ( [ i, side ] ) => window.twin.models.setParams( window.placed[ i ], { spoil: side } ), [ i, side ] );
		const pile = await page.evaluate( async i => {

			const pile = await window.twin.trenches.spoil( window.placed[ i ] );
			const cut = window.twin.terrain.designVolume( window.twin.earthworks.designs.get( window.placed[ i ] ).parts[ 0 ] ).cut;
			const out = { params: { ...pile.params }, east: pile.state.east, north: pile.state.north, heading: pile.state.heading, cut };
			window.twin.models.remove( pile );
			return out;

		}, i );
		assert.equal( pile.params.shape, 'ridge' );
		assert.equal( pile.params.length, 30 );
		// Along the 30 m leg (east), on its right (south) or left (north), clear of the top of the cut.
		assert.ok( near( pile.heading, 90, 0.01 ), String( pile.heading ) );
		assert.ok( near( pile.east, 1495, 0.01 ) );
		assert.ok( Math.sign( pile.north - 2000 ) === sign && Math.abs( pile.north - 2000 ) > 0.425 + 1.5 * 1.95 + 0.6 + 2 + pile.params.width / 2 - 0.01, JSON.stringify( pile ) );
		// It holds the loose cut: the ridge's volume, W² tan (3L − W) / 12.
		const tan = Math.tan( 34 * Math.PI / 180 );
		const held = tan * pile.params.width ** 2 * ( 3 * pile.params.length - pile.params.width ) / 12;
		assert.ok( held > 0.5 * pile.cut, `${ held } m³` );

	}

	await shot( 'spoil' );

} );

test( 'quantities: bedding + pipe + backfill = cut', async () => {

	await fresh();
	const i = await place( { points: [ [ - 20, 0 ], [ 0, 0 ], [ 10, 10 ] ], material: 'rcp', size: 24 }, 1500, 2100 );
	await page.evaluate( i => window.twin.sidebar.select( window.placed[ i ] ), i );
	await frames( 2 );
	const rows = await panelRows();
	const m3 = name => Number( rows[ name ].value.split( ' ' )[ 0 ] );
	assert.ok( near( m3( 'bedding' ) + m3( 'pipe or duct bank' ) + m3( 'backfill' ), m3( 'cut (bank)' ), 0.15 ), JSON.stringify( rows ) );
	assert.ok( near( m3( 'loose (×1.25)' ), m3( 'cut (bank)' ) * 1.25, 0.1 ) );
	assert.match( rows[ 'surplus to haul' ].value, /^[\d.]+ m³ loose: about \d+ \(tandem, 10 m³\)$/ );
	assert.equal( rows[ 'planning aid' ].value.startsWith( 'A planning aid, not a design' ), true );
	assert.deepEqual( errors, [] );

} );

test( 'Profile opens a card with the drawing; Esc closes it', async () => {

	await fresh();
	const i = await place( { points: [ [ - 20, 0 ], [ 20, 0 ] ], invertBy: 'level', invertStart: - 1.6, invertEnd: - 2, slopeBy: 'soil' }, 1500, 2200 );
	await page.evaluate( i => window.twin.sidebar.select( window.placed[ i ] ), i );
	await frames( 2 );
	const rows = await panelRows();
	assert.equal( rows[ 'least cover' ].value, '1.39 m at 0+000' );
	assert.equal( rows[ 'most cover' ].value, '1.79 m at 0+040' );
	// The P panel's Profile button.
	await page.evaluate( () => {

		const folder = [ ...document.querySelectorAll( '.lil-gui.lil-root > .lil-children > .lil-gui' ) ].find( f => ! f.classList.contains( 'lil-closed' ) && f.querySelector( '.lil-title' )?.textContent === 'Trench' );
		[ ...folder.querySelectorAll( 'button' ) ].find( b => b.textContent === 'Profile' ).click();

	} );
	await frames( 2 );
	const card = await page.evaluate( () => {

		const card = document.querySelector( '.profile-card' );
		return {
			hidden: card.hidden,
			title: card.querySelector( '.title' ).textContent,
			ground: !! card.querySelector( '.tp-ground' ),
			pipe: card.querySelectorAll( '.tp-pipe[data-run]' ).length,
			labels: [ ...card.querySelectorAll( '.tp-label' ) ].map( t => t.textContent ),
			exaggeration: card.querySelector( 'svg' ).dataset.exaggeration,
		};

	} );
	assert.equal( card.hidden, false );
	assert.match( card.title, /^Profile · .*40\.0 m of 8 in PVC$/ );
	assert.ok( card.ground );
	assert.equal( card.pipe, 1 );
	for ( const text of [ 'INV -1.60', 'INV -2.00', '40.0 m @ 1.00 %', 'GRD 0.00' ] ) assert.ok( card.labels.includes( text ), `${ text } in ${ card.labels }` );
	assert.equal( card.exaggeration, '5' );
	// It follows the trench while it's open.
	await page.evaluate( i => window.twin.models.setParams( window.placed[ i ], { invertEnd: - 2.4 } ), i );
	await frames( 2 );
	assert.ok( await page.evaluate( () => [ ...document.querySelectorAll( '.profile-card .tp-label' ) ].some( t => t.textContent === 'INV -2.40' ) ) );
	await shot( 'profile' );
	await page.keyboard.press( 'Escape' );
	assert.equal( await page.evaluate( () => document.querySelector( '.profile-card' ).hidden ), true );
	assert.deepEqual( errors, [] );

} );
