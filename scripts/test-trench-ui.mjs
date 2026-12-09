// npm run test:trench-ui: trenches (src/trenches.js) in a real browser, against the Vite dev server
// with no Google tiles; every request that isn't to the local server is blocked. The Trench tool
// (clicked point by point, double-click to end) digs on grade; its points dragged, added and taken
// out with the shared handles; a 1 km trench makes chunks only along its path; hidden, it isn't dug;
// saved and reloaded the same; the pipe on its invert and its bedding, trench boxes leg by leg, the
// library's RCP and duct bank laid where they fit; its label; the P panel's fields, levels (a grade
// typed in, fixed levels), the cover warning, quantities and the spoil pile; the profile card. And
// manholes (src/manholes.js): the Manhole tool, each type in its dug pit, a fixed rim; trench ends
// snapping to them, taking their inverts and drops, the pipe stopped (and counted) at the wall, a
// drop on the way out ponding, in and out going by the grade, what a manhole's pit holds, a short
// lead joined at one end only; moved, turned and undone, let go, deleted and undone, copied, hidden
// and shown again; a joined trench's spoil kept off the pit; the overlap counted
// once; the profile from manhole to manhole; saved and reloaded; and old layouts saved as they were.
// Trench shoring (src/trench-shoring.js, src/shoring-runs.js): hydraulic shores, slide rail and sheet
// piles drawn along the run as planned and within the walls, round a bend with corner posts, corner
// piles and boxes clear of each other, the ground's walls straight behind them; chosen in the P
// panel, the trench redug wider, its quantities and room under the struts listed, saved only when
// chosen. Manhole pits shored (src/manhole-shoring.js): a manhole box, slide rail, sheet piles or a
// hydraulic brace, dug to its size, drawn round it as planned and standing out of the ground, the
// ground straightened behind it; chosen in the P panel; old manholes as they were; and a shored
// trench meeting a shored manhole, its boxes butting up to the manhole box and into the slide rail
// pit's opening, the cut counted once.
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
	await page.waitForFunction( () => window.twin?.sidebar && window.twin.terrain && window.twin.trenches && ! window.twin.layout.loading );
	await page.evaluate( async () => {

		window.tr = { design: await import( '/src/trench-design.js' ), kinds: await import( '/src/kinds.js' ), boxes: await import( '/src/box-run.js' ), manhole: await import( '/src/manhole-design.js' ), excavation: await import( '/src/excavation-design.js' ), shoring: await import( '/src/trench-shoring.js' ) };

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

// Places a trench (or another kind); returns its index in window.placed. Dug at once (no animation).
async function place( params, east, north, heading = 0, kind = 'trench' ) {

	return page.evaluate( async ( { params, east, north, heading, kind } ) => {

		const { models, earthworks, terrain } = window.twin;
		const entry = await models.load( { kind, params, east, north, heading, up: null } );
		earthworks.anims.delete( entry );
		terrain.flush();
		window.placed = [ ...window.placed ?? [], entry ];
		return window.placed.length - 1;

	}, { params, east, north, heading, kind } );

}

const manhole = ( params, east, north, heading = 0 ) => place( params, east, north, heading, 'manhole' );

// Where a placed trench's end points are on the site, and its levels.
function trenchOf( i ) {

	return page.evaluate( i => {

		const entry = window.placed[ i ];
		const r = entry.state.heading * Math.PI / 180;
		const ends = [ entry.params.points[ 0 ], entry.params.points.at( - 1 ) ].map( ( [ u, v ] ) => [ entry.state.east + u * Math.cos( r ) + v * Math.sin( r ), entry.state.north - u * Math.sin( r ) + v * Math.cos( r ) ] );
		const design = window.twin.earthworks.designs.get( entry );
		return { ends, params: JSON.parse( JSON.stringify( entry.params ) ), levels: design.geom.levels, trim: design.geom.trim };

	}, i );

}

// The world box of what's drawn of placed item i, by mesh name.
function boxesOf( i, name ) {

	return page.evaluate( ( [ i, name ] ) => {

		const entry = window.placed[ i ];
		entry.pivot.updateMatrixWorld( true );
		const box = { min: [ Infinity, Infinity, Infinity ], max: [ - Infinity, - Infinity, - Infinity ] };
		entry.pivot.traverse( o => {

			if ( ! o.isMesh || ( name && ! o.name.startsWith( name ) ) ) return;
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

// How deep the ground is dug at a point on the site.
const dugAt = ( east, north ) => page.evaluate( ( [ east, north ] ) => window.twin.terrain.groundAt( - east, north ) - window.twin.terrain.surfaceAt( - east, north ), [ east, north ] );

// Waits for every dig to finish and the terrain to be up to date.
async function dug() {

	await page.waitForFunction( () => window.twin.earthworks.anims.size === 0, null, { timeout: 30000 } );
	await page.evaluate( () => window.twin.terrain.flush() );
	await frames( 2 );

}

async function shot( name ) {

	if ( SHOTS ) await page.screenshot( { path: join( SHOTS, `${ name }.png` ) } );

}

// The selected trench's (or manhole's: title) P panel rows: { name: { shown, value } }.
function panelRows( title = 'Trench' ) {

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

function setRow( name, value, title = 'Trench' ) {

	return page.evaluate( ( [ name, value, title ] ) => {

		const folder = [ ...document.querySelectorAll( '.lil-gui.lil-root > .lil-children > .lil-gui' ) ].find( f => ! f.classList.contains( 'lil-closed' ) && f.querySelector( '.lil-title' )?.textContent === title );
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

	}, [ name, value, title ] );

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

	// In a trench box, on an L: a run of boxes along each leg, set back from the bend so they don't
	// clash on its inside, each box stacked for the ground over it.
	const j = await place( { points: [ [ - 15, - 10 ], [ 15, - 10 ], [ 15, 20 ] ], method: 'box', depthStart: 2.5, depthEnd: 2.5 }, 1500, 1500 );
	const expected = await page.evaluate( j => {

		const { boxRun, boxStack } = window.tr.boxes;
		const { bendsOf, trenchBoxes } = window.tr.design;
		const geom = window.twin.earthworks.designs.get( window.placed[ j ] ).geom;
		const [ bend ] = bendsOf( geom.path, geom.width );
		const runs = trenchBoxes( geom );
		// Each leg's run fits its length less the setback at the bend.
		if ( runs.some( run => run.lengths.join() !== boxRun( run.leg.length - bend.setback ).join() ) ) return - 1;
		return runs.reduce( ( sum, run ) => sum + run.boxes.reduce( ( n, box ) => n + boxStack( box.depth ).length, 0 ), 0 );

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
	assert.equal( card.title, 'Profile · Trench, 40.0 m of 8 in PVC' );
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

// --- manholes ------------------------------------------------------------------------------------

test( 'the Manhole tool: click, and a 1200 mm manhole stands in its dug pit', async () => {

	await fresh();
	await pose( 1500, 580, 30, 0, - 55 );
	for ( const east of [ 1495, 1505 ] ) {

		await page.evaluate( () => [ ...document.querySelectorAll( '#library .card.tool' ) ].find( c => c.querySelector( '.name' ).textContent === 'Manhole' ).click() );
		const s = await screenOf( east, 600 );
		await page.mouse.click( s.x, s.y );
		await page.waitForFunction( n => window.twin.models.entries.filter( e => e.kind === 'manhole' ).length === n, east === 1495 ? 1 : 2 );

	}

	await dug();
	const made = await page.evaluate( () => {

		const list = window.twin.models.entries.filter( e => e.kind === 'manhole' );
		window.placed = list;
		const kind = window.tr.kinds.getKind( 'manhole' );
		return list.map( e => ( { label: e.params.label, name: e.state.name, at: [ e.state.east, e.state.north ], saved: kind.save( e.params ), text: window.twin.earthworks.labels.text( e ), selected: window.twin.sidebar.getSelected() === e } ) );

	} );
	assert.deepEqual( made.map( m => m.label ), [ 'MH1', 'MH2' ] );
	assert.deepEqual( made[ 0 ].saved, { type: 'manhole', label: 'MH1', slopeBy: 'soil' } );
	assert.equal( made[ 0 ].name, 'MH1' );
	assert.ok( made[ 1 ].selected );
	const [ e, n ] = made[ 0 ].at;
	// Its pit's floor 2.75 below the rim, beside the structure (2.4 to the invert, the base and bedding).
	assert.ok( near( await dugAt( e + 1.0, n ), 2.75, 0.05 ), String( await dugAt( e + 1.0, n ) ) );
	// The cover at the rim (the ground), the base's bottom 2.6 under it.
	const box = await boxesOf( 0, 'structure' );
	assert.ok( near( box.max[ 1 ], 0, 0.02 ) && near( box.min[ 1 ], - 2.6, 0.02 ), JSON.stringify( box ) );
	// 1.47 m across, with the pipe boots on its base standing a little proud.
	const across = Math.min( box.max[ 0 ] - box.min[ 0 ], box.max[ 2 ] - box.min[ 2 ] );
	assert.ok( across > 1.46 && across < 1.6, String( across ) );
	assert.equal( made[ 0 ].text, 'MH1 · rim 0.00 · inv -2.40' );
	await shot( 'manhole-tool' );
	assert.deepEqual( errors, [] );

} );

test( 'a catch basin, a vault and a handhole: their models or box, their pits', async () => {

	await fresh();
	for ( const [ type, east ] of [ [ 'catch-basin', 1500 ], [ 'vault', 1510 ], [ 'handhole', 1520 ] ] ) {

		const i = await manhole( { type, label: '' }, east, 700 );
		const t = window_types[ type ];
		const box = await boxesOf( i, 'structure' );
		assert.ok( near( box.max[ 1 ], 0, 0.03 ), `${ type }: its top at ${ box.max[ 1 ] }` );
		assert.ok( near( box.min[ 1 ], - t.height, 0.02 ), `${ type }: its bottom at ${ box.min[ 1 ] }` );
		const out = t.outside / 2 + 0.3;
		assert.ok( near( await dugAt( east + out, 700 ), t.height + 0.15, 0.05 ), `${ type }: dug ${ await dugAt( east + out, 700 ) }` );

	}

	await pose( 1510, 688, 9, 0, - 35 );
	await shot( 'manhole-types' );

} );
// Each type's height (rim to the bottom of its base) and outside width, as manhole-design.js has them.
const window_types = {
	'catch-basin': { height: 1.2 + 0.3 + 0.15, outside: 0.9144 },
	vault: { height: 2.1 + 0.25, outside: 2.8448 },
	handhole: { height: 0.6 + 0.1, outside: 0.762 },
};

test( 'a fixed rim level: the structure and its pit go to it', async () => {

	await fresh();
	const i = await manhole( { type: 'manhole', label: 'MH1', rimBy: 'level', rimLevel: 0.5 }, 1500, 800 );
	const box = await boxesOf( i, 'structure' );
	assert.ok( near( box.max[ 1 ], 0.5, 0.02 ) && near( box.min[ 1 ], - 2.1, 0.02 ), JSON.stringify( box ) );
	// Dug from the ground (0) to 0.5 − 2.6 − 0.15.
	assert.ok( near( await dugAt( 1501, 800 ), 2.25, 0.05 ) );
	assert.equal( await page.evaluate( i => window.twin.earthworks.labels.text( window.placed[ i ] ), i ), 'MH1 · rim 0.50 · inv -1.90' );

} );

test( 'a trench drawn to a manhole snaps to its middle and takes its invert', async () => {

	await fresh();
	const mh = await manhole( { type: 'manhole', label: 'MH1' }, 1500, 900 );
	// Its end 0.9 m off the manhole's middle.
	const t = await place( { points: [ [ - 20, 0 ], [ 19.4, 0.6 ] ], slopeBy: 'soil' }, 1480, 900 );
	let trench = await trenchOf( t );
	const id = await page.evaluate( i => window.placed[ i ].id, mh );
	assert.match( id, /^i[a-z0-9]{8}$/ );
	assert.deepEqual( trench.ends[ 1 ].map( v => Math.round( v * 100 ) / 100 ), [ 1500, 900 ] );
	assert.equal( trench.params.endManhole, id );
	assert.equal( trench.params.startManhole, '' );
	assert.ok( near( trench.levels.invertEnd, - 2.4, 1e-6 ) && trench.levels.from.end === 'manhole' );
	// The pipe stops at the manhole's wall.
	assert.ok( near( trench.trim.end, 1.473 / 2, 0.001 ) );
	const pipe = await boxesOf( t, 'pipe' );
	assert.ok( near( - pipe.min[ 0 ], 1500 - 1.473 / 2, 0.02 ), `the pipe reaches ${ - pipe.min[ 0 ] } east` );
	// With a drop it comes in higher.
	await page.evaluate( i => window.twin.models.setParams( window.placed[ i ], { endDrop: 0.3 } ), t );
	trench = await trenchOf( t );
	assert.ok( near( trench.levels.invertEnd, - 2.1, 1e-6 ) );
	// The manhole lists it.
	await page.evaluate( i => window.twin.sidebar.select( window.placed[ i ] ), mh );
	await frames( 2 );
	const text = await page.evaluate( i => window.tr.kinds.getKind( 'manhole' ).readouts.find( r => r.label === 'pipes in' ).get( window.placed[ i ] ), mh );
	assert.equal( text, 'Trench (8 in PVC (213 mm OD)) in at -2.10, drop 0.30.' );
	// And the trench's P panel: no depth at the linked end, its drop instead.
	await page.evaluate( i => window.twin.sidebar.select( window.placed[ i ] ), t );
	await frames( 2 );
	const rows = await panelRows();
	assert.ok( rows[ 'depth to the invert at the start (m)' ].shown && ! rows[ 'depth to the invert at the end (m)' ].shown );
	assert.ok( rows[ 'drop into MH1 (m)' ]?.shown, Object.keys( rows ).join() );
	assert.match( rows.inverts.value, /→ end -2\.10 \(from MH1, drop 0\.30\)$/ );

} );

test( 'moving or turning the manhole carries the end; Undo carries it back', async () => {

	await fresh();
	const mh = await manhole( { type: 'vault', label: 'VLT1' }, 1500, 1000 );
	const t = await place( { points: [ [ - 20, 0 ], [ 20, 0 ] ], slopeBy: 'soil' }, 1480, 1000 );
	await page.evaluate( () => window.twin.sidebar.history.clear() );
	await pose( 1500, 980, 30, 0, - 55 );
	await page.evaluate( i => window.twin.sidebar.select( window.placed[ i ] ), mh );
	await frames( 2 );
	// Dragged 5 m north by its top.
	const from = await screenOf( 1500.5, 1000.5 );
	const to = await screenOf( 1500.5, 1005.5 );
	await page.mouse.move( from.x, from.y );
	await page.mouse.down();
	await page.mouse.move( ( from.x + to.x ) / 2, ( from.y + to.y ) / 2, { steps: 5 } );
	await page.mouse.move( to.x, to.y, { steps: 5 } );
	await page.mouse.up();
	await frames( 4 );
	const moved = await page.evaluate( i => ( { ...window.placed[ i ].state } ), mh );
	assert.ok( moved.north > 1003, `the vault is at ${ moved.north } north` );
	let trench = await trenchOf( t );
	assert.deepEqual( trench.ends[ 1 ].map( v => Math.round( v * 100 ) / 100 ), [ moved.east, moved.north ].map( v => Math.round( v * 100 ) / 100 ) );
	assert.deepEqual( trench.ends[ 0 ].map( v => Math.round( v * 100 ) / 100 ), [ 1460, 1000 ] );
	// Its wall along the trench's way: the vault's ends now nearer than its half-length, as it's skewed.
	assert.ok( trench.trim.end > 1.4 && trench.trim.end < 2.04, String( trench.trim.end ) );
	// Turned: the end stays on its middle, and the pipe stops at its wall the other way.
	await page.evaluate( i => {

		const entry = window.placed[ i ];
		entry.state.heading = 90;
		window.twin.models.apply( entry );

	}, mh );
	trench = await trenchOf( t );
	assert.deepEqual( trench.ends[ 1 ].map( v => Math.round( v * 100 ) / 100 ), [ moved.east, moved.north ].map( v => Math.round( v * 100 ) / 100 ) );
	await page.evaluate( i => {

		const entry = window.placed[ i ];
		entry.state.heading = 0;
		window.twin.models.apply( entry );

	}, mh );
	// Undo: back where it was, and the end with it.
	await page.keyboard.press( 'Control+Z' );
	await frames( 4 );
	assert.equal( await page.evaluate( i => window.placed[ i ].state.north, mh ), 1000 );
	trench = await trenchOf( t );
	assert.deepEqual( trench.ends[ 1 ].map( v => Math.round( v * 100 ) / 100 ), [ 1500, 1000 ] );

} );

test( 'dragging the end away lets go; deleting the manhole keeps the link for Undo', async () => {

	await fresh();
	const mh = await manhole( { type: 'manhole', label: 'MH1' }, 1500, 1100 );
	const t = await place( { points: [ [ - 20, 0 ], [ 20, 0 ] ], slopeBy: 'soil' }, 1480, 1100 );
	const id = await page.evaluate( i => window.placed[ i ].id, mh );
	assert.equal( ( await trenchOf( t ) ).params.endManhole, id );
	// Deleted: the link stays, unused; the end takes its own depth again.
	await page.evaluate( i => window.twin.sidebar.select( window.placed[ i ] ), mh );
	await page.evaluate( () => window.twin.sidebar.history.clear() );
	await page.keyboard.press( 'Delete' );
	await frames( 2 );
	let trench = await trenchOf( t );
	assert.equal( trench.params.endManhole, id );
	assert.ok( near( trench.levels.invertEnd, - 1.8, 1e-6 ) && trench.levels.from.end === 'depth' );
	// Undo: it's back, with its id, and the trench takes its invert again.
	await page.keyboard.press( 'Control+Z' );
	await page.waitForFunction( id => window.twin.models.entries.some( e => e.id === id ), id );
	await frames( 4 );
	trench = await trenchOf( t );
	assert.equal( trench.params.endManhole, id );
	assert.ok( near( trench.levels.invertEnd, - 2.4, 1e-6 ), String( trench.levels.invertEnd ) );
	// The end moved 5 m off: it lets go.
	await page.evaluate( i => {

		const entry = window.placed[ i ];
		window.twin.models.setParams( entry, { points: [ [ - 22.5, 0 ], [ 17.5, 0 ] ] } );

	}, t );
	trench = await trenchOf( t );
	assert.equal( trench.params.endManhole, '' );
	assert.ok( near( trench.levels.invertEnd, - 1.8, 1e-6 ) );

} );

test( 'copy and paste a linked trench: the copy isn\'t linked', async () => {

	await fresh();
	await manhole( { type: 'manhole', label: 'MH1' }, 1500, 1200 );
	const t = await place( { points: [ [ - 20, 0 ], [ 20, 0 ] ], slopeBy: 'soil' }, 1480, 1200 );
	assert.notEqual( ( await trenchOf( t ) ).params.endManhole, '' );
	await pose( 1480, 1170, 40, 0, - 55 );
	await page.evaluate( i => window.twin.sidebar.select( window.placed[ i ] ), t );
	await frames( 2 );
	await page.keyboard.press( 'Control+C' );
	const spot = await screenOf( 1470, 1225 );
	await page.mouse.move( spot.x, spot.y );
	await page.keyboard.press( 'Control+V' );
	await page.waitForFunction( () => window.twin.models.entries.filter( e => e.kind === 'trench' ).length === 2 );
	await frames( 2 );
	const pasted = await page.evaluate( () => window.twin.models.entries.filter( e => e.kind === 'trench' ).at( - 1 ).params );
	assert.equal( pasted.endManhole, '' );
	assert.equal( pasted.startManhole, '' );

} );

test( 'between two manholes: the pipe and bedding counted wall to wall; a drop on the way out ponds', async () => {

	await fresh();
	const a = await manhole( { type: 'manhole', label: 'MH1' }, 1500, 1600 );
	await manhole( { type: 'manhole', label: 'MH2', depth: 2.6 }, 1510, 1600 );
	const t = await place( { points: [ [ - 5, 0 ], [ 5, 0 ] ], slopeBy: 'soil', material: 'rcp', size: 36 }, 1505, 1600 );
	const trench = await trenchOf( t );
	assert.notEqual( trench.params.startManhole, '' );
	assert.notEqual( trench.params.endManhole, '' );
	const reach = 1.473 / 2;
	assert.ok( near( trench.trim.start, reach, 0.001 ) && near( trench.trim.end, reach, 0.001 ), JSON.stringify( trench.trim ) );
	await page.evaluate( i => window.twin.sidebar.select( window.placed[ i ] ), t );
	await frames( 2 );
	let rows = await panelRows();
	const m3 = name => Number( rows[ name ].value.split( ' ' )[ 0 ] );
	const od = await page.evaluate( i => window.tr.design.outsideHeight( window.placed[ i ].params ), t );
	const laid = 10 - 2 * reach;
	assert.ok( near( m3( 'pipe or duct bank' ), Math.PI / 4 * od ** 2 * laid, 0.06 ), JSON.stringify( rows[ 'pipe or duct bank' ] ) );
	assert.ok( near( m3( 'bedding' ), 1.75 * 0.15 * laid, 0.06 ), JSON.stringify( rows.bedding ) );
	assert.ok( near( m3( 'bedding' ) + m3( 'pipe or duct bank' ) + m3( 'backfill' ), m3( 'cut (bank)' ), 0.15 ), JSON.stringify( rows ) );
	// It falls MH1 to MH2: out of MH1, into MH2.
	assert.ok( rows[ 'out of MH1 above its invert (m)' ]?.shown && rows[ 'drop into MH2 (m)' ]?.shown, Object.keys( rows ).join() );
	const checks = () => page.evaluate( i => window.tr.kinds.getKind( 'manhole' ).readouts.find( r => r.label === 'checks' ).get( window.placed[ i ] ), a );
	assert.doesNotMatch( await checks(), /ponds/ );
	// Leaving MH1 above its invert: nothing drains it.
	await setRow( 'out of MH1 above its invert (m)', 0.2 );
	await frames( 2 );
	assert.equal( ( await params( t ) ).startDrop, 0.2 );
	assert.match( await checks(), /Trench leaves at -2\.20, above the invert \(-2\.40\), so it ponds 0\.2 m deep/ );
	// Rising MH1 to MH2 (MH2 shallower), MH2's end is the one out.
	await page.evaluate( i => window.twin.models.setParams( window.placed[ i ], { depth: 2 } ), a + 1 );
	await frames( 2 );
	rows = await panelRows();
	assert.ok( rows[ 'drop into MH1 (m)' ]?.shown && rows[ 'out of MH2 above its invert (m)' ]?.shown, Object.keys( rows ).join() );
	assert.deepEqual( errors, [] );

} );

// A manhole's readout, by its label.
const readout = ( i, label ) => page.evaluate( ( [ i, label ] ) => window.tr.kinds.getKind( 'manhole' ).readouts.find( r => r.label === label ).get( window.placed[ i ] ), [ i, label ] );

test( 'in and out go by the grade: a trench drawn uphill; a drop on the pipe out ponds with a pipe in at the invert', async () => {

	await fresh();
	const a = await manhole( { type: 'manhole', label: 'MH1', depth: 2 }, 1500, 2400 );
	const b = await manhole( { type: 'manhole', label: 'MH2', depth: 2.6 }, 1520, 2400 );
	// Drawn from MH2 to MH1, rising to its end: it flows MH1 to MH2.
	const t = await place( { points: [ [ 10, 0 ], [ - 10, 0 ] ], slopeBy: 'soil' }, 1510, 2400 );
	const trench = await trenchOf( t );
	assert.ok( near( trench.levels.grade, - 3, 1e-6 ), String( trench.levels.grade ) );
	assert.equal( await readout( a, 'pipes in' ), 'Trench (8 in PVC (213 mm OD)) out at -2.00.' );
	assert.equal( await readout( b, 'pipes in' ), 'Trench (8 in PVC (213 mm OD)) in at -2.60.' );
	// MH3: a pipe in at the invert, the pipe out 0.3 m above it.
	const c = await manhole( { type: 'manhole', label: 'MH3' }, 1500, 2450 );
	await place( { points: [ [ - 10, 0 ], [ 10, 0 ] ], slopeBy: 'soil' }, 1490, 2450 );
	const out = await place( { points: [ [ - 10, 0 ], [ 10, 0 ] ], slopeBy: 'soil', depthEnd: 3, startDrop: 0.3 }, 1510, 2450 );
	assert.equal( ( await trenchOf( out ) ).params.startManhole, await page.evaluate( i => window.placed[ i ].id, c ) );
	assert.equal( await readout( c, 'pipes in' ), 'Trench (8 in PVC (213 mm OD)) in at -2.40. Trench (8 in PVC (213 mm OD)) out at -2.10, drop 0.30.' );
	assert.match( await readout( c, 'checks' ), /^Trench leaves at -2\.10, above the invert \(-2\.40\), so it ponds 0\.3 m deep before it drains\./ );
	// The drop taken off: in and out at the invert, no fall across it.
	await page.evaluate( i => window.twin.models.setParams( window.placed[ i ], { startDrop: 0 } ), out );
	assert.match( await readout( c, 'checks' ), /^No fall across it: Trench leaves at -2\.40, and Trench comes in at -2\.40\. Keep about 30 mm/ );
	// What MH3's pit holds: its cut less the structure and the bedding.
	await dug();
	const m3 = async label => Number( ( await readout( c, label ) ).split( ' ' )[ 0 ] );
	const [ cut, structure, bedding, backfill, surplus ] = [ await m3( 'cut (bank)' ), await m3( 'structure in the ground' ), await m3( 'bedding' ), await m3( 'backfill' ), await m3( 'surplus to haul' ) ];
	assert.ok( near( structure, Math.PI / 4 * 1.473 ** 2 * 2.6, 0.06 ), String( structure ) );
	assert.ok( near( bedding, 2.673 ** 2 * 0.15, 0.06 ), String( bedding ) );
	assert.ok( cut > 0 && near( backfill, cut - structure - bedding, 0.15 ), JSON.stringify( { cut, structure, bedding, backfill } ) );
	assert.ok( near( surplus, ( structure + bedding ) * 1.25, 0.15 ), String( surplus ) );
	assert.deepEqual( errors, [] );

} );

test( 'a hidden manhole keeps its trenches; shown again, it joins those in reach and lets go of those moved away', async () => {

	await fresh();
	const mh = await manhole( { type: 'manhole', label: 'MH1' }, 1500, 2500 );
	const t = await place( { points: [ [ - 20, 0 ], [ 20, 0 ] ], slopeBy: 'soil' }, 1480, 2500 );
	const id = await page.evaluate( i => window.placed[ i ].id, mh );
	assert.equal( ( await trenchOf( t ) ).params.endManhole, id );
	// Hidden, the trench edited: still joined, its invert still the manhole's.
	await page.evaluate( i => window.twin.models.setHidden( window.placed[ i ], true ), mh );
	await page.evaluate( i => window.twin.models.setParams( window.placed[ i ], { size: 10 } ), t );
	let trench = await trenchOf( t );
	assert.equal( trench.params.endManhole, id );
	assert.ok( near( trench.levels.invertEnd, - 2.4, 1e-6 ) && trench.levels.from.end === 'manhole', JSON.stringify( trench.levels ) );
	// A trench drawn to it while it's hidden doesn't join it…
	const other = await place( { points: [ [ 0, 0.6 ], [ 0, 20 ] ], slopeBy: 'soil' }, 1500, 2500 );
	assert.equal( ( await trenchOf( other ) ).params.startManhole, '' );
	// …until it's shown again.
	await page.evaluate( i => window.twin.models.setHidden( window.placed[ i ], false ), mh );
	trench = await trenchOf( t );
	assert.equal( trench.params.endManhole, id );
	const joined = await trenchOf( other );
	assert.equal( joined.params.startManhole, id );
	assert.deepEqual( joined.ends[ 0 ].map( v => Math.round( v * 100 ) / 100 ), [ 1500, 2500 ] );
	// Hidden again, the first trench's end dragged 2.5 m off: kept while hidden, let go once shown.
	await page.evaluate( i => window.twin.models.setHidden( window.placed[ i ], true ), mh );
	await page.evaluate( i => window.twin.models.setParams( window.placed[ i ], { points: [ [ - 22.5, 0 ], [ 17.5, 0 ] ] } ), t );
	assert.equal( ( await trenchOf( t ) ).params.endManhole, id );
	await page.evaluate( i => window.twin.models.setHidden( window.placed[ i ], false ), mh );
	trench = await trenchOf( t );
	assert.equal( trench.params.endManhole, '' );
	assert.ok( near( trench.levels.invertEnd, - 1.8, 1e-6 ) );
	assert.equal( ( await trenchOf( other ) ).params.startManhole, id );
	assert.deepEqual( errors, [] );

} );

test( 'a short lead off a manhole joins it at one end only', async () => {

	await fresh();
	const mh = await manhole( { type: 'manhole', label: 'MH1' }, 1500, 1700 );
	// 1.5 m out of its middle: both ends in its reach.
	const t = await place( { points: [ [ - 0.75, 0 ], [ 0.75, 0 ] ], slopeBy: 'soil' }, 1500.75, 1700 );
	let trench = await trenchOf( t );
	const id = await page.evaluate( i => window.placed[ i ].id, mh );
	assert.equal( trench.params.startManhole, id );
	assert.equal( trench.params.endManhole, '' );
	assert.deepEqual( trench.ends.map( p => p.map( v => Math.round( v * 100 ) / 100 ) ), [ [ 1500, 1700 ], [ 1501.5, 1700 ] ] );
	assert.equal( trench.levels.from.start, 'manhole' );
	assert.equal( trench.levels.from.end, 'depth' );
	const text = await page.evaluate( i => window.tr.kinds.getKind( 'manhole' ).readouts.find( r => r.label === 'pipes in' ).get( window.placed[ i ] ), mh );
	assert.equal( ( text.match( /Trench/g ) ?? [] ).length, 1, text );
	// Drawn the other way, into it: its end joins, its start doesn't.
	const back = await place( { points: [ [ - 0.75, 0 ], [ 0.75, 0 ] ], slopeBy: 'soil' }, 1499.25, 1700 );
	trench = await trenchOf( back );
	assert.equal( trench.params.endManhole, id );
	assert.equal( trench.params.startManhole, '' );
	assert.equal( trench.levels.from.start, 'depth' );
	assert.deepEqual( errors, [] );

} );

test( 'a joined trench\'s spoil pile stops short of the manhole\'s pit', async () => {

	await fresh();
	const mh = await manhole( { type: 'manhole', label: 'MH1' }, 1500, 2300 );
	// 24 m east from MH1's middle, in a trench box: its spoil on the right (south).
	const t = await place( { points: [ [ - 12, 0 ], [ 12, 0 ] ], slopeBy: 'soil', method: 'box' }, 1512, 2300 );
	await dug();
	const { pile, reach } = await page.evaluate( async ( [ t, mh ] ) => {

		const { u0, u1, v0, v1 } = window.tr.excavation.outlines( window.twin.earthworks.designs.get( window.placed[ mh ] ).geom ).top;
		const pile = await window.twin.trenches.spoil( window.placed[ t ] );
		const out = { params: { ...pile.params }, east: pile.state.east, north: pile.state.north, heading: pile.state.heading };
		window.twin.models.remove( pile );
		return { pile: out, reach: Math.max( - u0, u1, - v0, v1 ) };

	}, [ t, mh ] );
	assert.equal( pile.params.shape, 'ridge' );
	assert.ok( near( pile.heading, 90, 0.01 ) && pile.north < 2300, JSON.stringify( pile ) );
	// From the pit's top plus 0.6 m to the trench's far end, its middle halfway.
	assert.ok( reach > 4, String( reach ) );
	assert.ok( near( pile.params.length, 24 - reach - 0.6, 0.02 ), `${ pile.params.length } m long, the pit reaching ${ reach } m` );
	assert.ok( near( pile.east - pile.params.length / 2, 1500 + reach + 0.6, 0.02 ), JSON.stringify( pile ) );

} );

test( 'where the trench meets the pit, the cut counts once', async () => {

	await fresh();
	const mh = await manhole( { type: 'manhole', label: 'MH1' }, 1500, 1300 );
	const t = await place( { points: [ [ - 20, 0 ], [ 20, 0 ] ], slopeBy: 'soil' }, 1480, 1300 );
	await dug();
	const { summed, union } = await page.evaluate( ( [ mh, t ] ) => {

		const { terrain, earthworks } = window.twin;
		const designs = earthworks.designs;
		const volume = entry => {

			const design = designs.get( entry );
			return ( design.parts ?? [ entry ] ).reduce( ( sum, part ) => sum + terrain.designVolume( design.parts ? part : entry ).cut, 0 );

		};
		let union = 0;
		for ( let e = 1450; e <= 1510; e += 0.5 ) for ( let n = 1280; n <= 1320; n += 0.5 ) union += Math.max( 0, terrain.groundAt( - e, n ) - terrain.surfaceAt( - e, n ) ) * 0.25;
		return { summed: volume( window.placed[ mh ] ) + volume( window.placed[ t ] ), union };

	}, [ mh, t ] );
	assert.ok( near( summed, union, 0.01 * union ), `${ summed } m³ counted, ${ union } m³ dug` );

} );

test( 'a manhole\'s Profile draws the run through it', async () => {

	await fresh();
	const a = await manhole( { type: 'manhole', label: 'MH1' }, 1460, 1400 );
	await manhole( { type: 'manhole', label: 'MH2', depth: 2.6 }, 1500, 1400 );
	await manhole( { type: 'manhole', label: 'MH3', depth: 3 }, 1500, 1430 );
	await place( { points: [ [ - 20, 0 ], [ 20, 0 ] ], slopeBy: 'soil' }, 1480, 1400 );
	// Drawn the other way, MH3 to MH2.
	await place( { points: [ [ 0, 15 ], [ 0, - 15 ] ], slopeBy: 'soil' }, 1500, 1415 );
	await page.evaluate( i => {

		window.twin.sidebar.select( window.placed[ i ] );
		window.tr.kinds.getKind( 'manhole' ).actions.find( a => a.label === 'Profile' ).run( window.placed[ i ] );

	}, a );
	await frames( 2 );
	const card = await page.evaluate( () => ( {
		title: document.querySelector( '.profile-card .title' ).textContent,
		labels: [ ...document.querySelectorAll( '.profile-card .tp-label' ) ].map( t => t.textContent ),
		structures: [ ...document.querySelectorAll( '.profile-card g.tp-structure' ) ].map( g => g.dataset.label ),
	} ) );
	assert.equal( card.title, 'Profile · MH1 – MH2 – MH3, 70.0 m' );
	assert.deepEqual( card.structures, [ 'MH1', 'MH2', 'MH3' ] );
	for ( const text of [ 'MH1 RIM 0.00 / INV -2.40', 'MH2 RIM 0.00 / INV -2.60', 'MH3 RIM 0.00 / INV -3.00', '40.0 m @ 0.50 %', '30.0 m @ 1.33 %' ] ) assert.ok( card.labels.some( l => l.startsWith( text ) ), `${ text } in ${ card.labels }` );
	await pose( 1470, 1380, 14, 30, - 35 );
	await shot( 'manholes-profile' );
	await page.keyboard.press( 'Escape' );
	assert.deepEqual( errors, [] );

} );

test( 'manholes and linked trenches saved and reloaded the same; old layouts as they were', async () => {

	await fresh();
	await manhole( { type: 'catch-basin', label: 'CB1', rimBy: 'level', rimLevel: 0.2 }, 1600, 1500 );
	await manhole( { type: 'manhole', label: 'MH4', depth: 3.1 }, 1640, 1500, 30 );
	await place( { points: [ [ - 20, 0 ], [ 20, 0 ] ], slopeBy: 'soil', startDrop: 0.2 }, 1620, 1500 );
	await dug();
	const before = await page.evaluate( () => {

		const { layout, terrain } = window.twin;
		const heights = [];
		for ( let x = - 1645; x <= - 1595; x += 0.5 ) for ( const z of [ 1499, 1500, 1501 ] ) heights.push( terrain.surfaceAt( x, z ) );
		return { items: layout.getData().items, heights };

	} );
	const [ cb, mh, trench ] = before.items;
	assert.deepEqual( { ...cb, id: undefined }, { name: 'Manhole', kind: 'manhole', params: { type: 'catch-basin', label: 'CB1', rimBy: 'level', rimLevel: 0.2 }, east: 1600, north: 1500, up: null, heading: 0, scale: 1, id: undefined } );
	assert.match( cb.id, /^i[a-z0-9]{8}$/ );
	assert.deepEqual( mh.params, { type: 'manhole', label: 'MH4', depth: 3.1 } );
	assert.deepEqual( trench.params, { points: [ [ - 20, 0 ], [ 20, 0 ] ], slopeBy: 'soil', startManhole: cb.id, endManhole: mh.id, startDrop: 0.2 } );
	await page.evaluate( ( [ key, value ] ) => localStorage.setItem( key, value ), [ LAYOUT_KEY, JSON.stringify( { version: 2, site: 'Neptune Terminals', lat: 49.605, lon: - 123.0218, items: before.items, extras: {} } ) ] );
	await openApp();
	await page.waitForFunction( () => window.twin.models.entries.filter( e => e.kind === 'manhole' || e.kind === 'trench' ).length === 3 );
	await page.evaluate( () => {

		for ( const entry of window.twin.earthworks.anims.keys() ) window.twin.earthworks.anims.delete( entry );

	} );
	await dug();
	const after = await page.evaluate( () => {

		const { layout, terrain } = window.twin;
		const heights = [];
		for ( let x = - 1645; x <= - 1595; x += 0.5 ) for ( const z of [ 1499, 1500, 1501 ] ) heights.push( terrain.surfaceAt( x, z ) );
		const trench = window.twin.models.entries.find( e => e.kind === 'trench' );
		return { items: layout.getData().items, heights, levels: window.twin.earthworks.designs.get( trench ).geom.levels };

	} );
	assert.deepEqual( after.items.map( item => JSON.stringify( item ) ), before.items.map( item => JSON.stringify( item ) ) );
	assert.deepEqual( after.heights, before.heights );
	// Its start from the catch basin (0.2 − 1.2, and the drop), its end from MH4.
	assert.ok( near( after.levels.invertStart, - 0.8, 1e-6 ) && near( after.levels.invertEnd, - 3.1, 1e-6 ), JSON.stringify( after.levels ) );

	// A layout from before trenches and manholes: an excavation, a stockpile, a flatten area and a
	// markup pinned to a model, saved again exactly as it was.
	const old = [
		{ name: 'Excavation', kind: 'excavation', params: { width: 16, length: 14, depth: 3, slope: 0.5, support: 'none' }, east: 1700, north: 1500, up: null, heading: 30, scale: 1 },
		{ name: 'Stockpile', kind: 'stockpile', params: { material: 'gravel', shape: 'cone', volume: 50, width: 8, length: 12, maxHeight: 0 }, east: 1730, north: 1500, up: null, heading: 0, scale: 1 },
		{ name: 'Flattened area', kind: 'flatten-zone', params: { width: 20, length: 12, height: 0, surface: 'gravel' }, east: 1760, north: 1500, up: null, heading: 0, scale: 1 },
	];
	await page.evaluate( ( [ key, value ] ) => localStorage.setItem( key, value ), [ LAYOUT_KEY, JSON.stringify( { version: 2, site: 'Neptune Terminals', lat: 49.605, lon: - 123.0218, items: old, extras: {} } ) ] );
	await openApp();
	await page.waitForFunction( () => window.twin.models.entries.filter( e => e.kind ).length >= 3 );
	await frames( 4 );
	const saved = await page.evaluate( () => window.twin.layout.getData().items );
	assert.deepEqual( saved.map( item => JSON.stringify( item ) ), old.map( item => JSON.stringify( item ) ) );
	await page.evaluate( key => localStorage.removeItem( key ), LAYOUT_KEY );
	await openApp();
	assert.deepEqual( errors, [] );

} );

// --- trench shoring ---------------------------------------------------------------------------------

// A picture of the shoring with the library closed and nothing selected, so the view is clear.
async function shoringShot( name, view ) {

	if ( ! SHOTS ) return;
	await page.evaluate( () => {

		window.twin.sidebar.deselect();
		if ( window.twin.sidebar.isOpen() ) document.getElementById( 'library-toggle' ).click();

	} );
	await pose( ...view );
	await shot( name );

}

// What a placed trench's shoring plan says it draws, and what was drawn: counts, mesh names, the
// shoring's world box and the trench's width.
function shoringOf( i ) {

	return page.evaluate( i => {

		const entry = window.placed[ i ];
		const design = window.twin.earthworks.designs.get( entry );
		const plan = window.tr.shoring.trenchShoring( design.geom, entry.params, design.faces ?? {} );
		const count = type => plan.members.filter( m => m.type === type ).length;
		const sheets = plan.members.filter( m => m.type === 'sheets' ).reduce( ( sum, m ) => {

			let length = 0;
			for ( let k = 1; k < m.line.length; k ++ ) length += Math.hypot( m.line[ k ][ 0 ] - m.line[ k - 1 ][ 0 ], m.line[ k ][ 1 ] - m.line[ k - 1 ][ 1 ] );
			return sum + Math.max( 1, Math.round( length / 0.6 ) );

		}, 0 );
		const boxes = plan.members.filter( m => m.type === 'box' ).reduce( ( sum, m ) => sum + m.stack.length, 0 );
		const group = entry.pivot.getObjectByName( 'Trench pipe and lines' );
		group.updateMatrixWorld( true );
		const box = { min: [ Infinity, Infinity, Infinity ], max: [ - Infinity, - Infinity, - Infinity ] };
		const names = new Set();
		group.traverse( o => {

			if ( ! o.isMesh || ! [ 'trench box', 'hydraulic shores', 'sheeting', 'slide rail', 'sheet piles', 'walers', 'struts' ].includes( o.name ) ) return;
			names.add( o.name );
			o.geometry.computeBoundingBox();
			const b = o.geometry.boundingBox.clone().applyMatrix4( o.matrixWorld );
			for ( let k = 0; k < 3; k ++ ) {

				box.min[ k ] = Math.min( box.min[ k ], b.min.getComponent( k ) );
				box.max[ k ] = Math.max( box.max[ k ], b.max.getComponent( k ) );

			}

		} );
		return {
			expected: { system: plan.system, boxes, shores: count( 'shore' ), posts: count( 'post' ), panels: count( 'panel' ), sheets, struts: count( 'strut' ) },
			drawn: group.userData.shoring,
			same: JSON.stringify( design.shoring ) === JSON.stringify( plan ),
			names: [ ...names ].sort(),
			box,
			width: design.geom.width,
			plan: { summary: plan.summary, lowest: plan.lowest, members: plan.members.filter( m => m.type === 'box' ).map( m => ( { at: m.at, yaw: m.yaw, length: m.length, width: m.width } ) ), corners: plan.members.filter( m => m.type === 'corner-pile' ).length, posts: plan.members.filter( m => m.type === 'post' ).map( m => m.kind ) },
		};

	}, i );

}

test( 'each system is drawn along the trench, counted as planned, within its walls', async () => {

	await fresh();
	const systems = [
		{ method: 'hydraulic', sheeting: 'plywood', names: [ 'hydraulic shores', 'sheeting' ], width: 1, out: 0.05, top: 0.3 },
		{ method: 'slide-rail', names: [ 'slide rail' ], width: 1.35, out: 0.05, top: 0.3 },
		{ method: 'sheet-piles', names: [ 'sheet piles', 'struts', 'walers' ], width: 1.45, out: 0.19 + 0.03 + 0.05, top: 1 },
	];
	for ( const [ k, system ] of systems.entries() ) {

		const north = 1900 + 25 * k;
		const i = await place( { points: [ [ - 15, 0 ], [ 15, 0 ] ], method: system.method, sheeting: system.sheeting, soil: 'A', depthStart: 2.85, depthEnd: 2.85 }, 1500, north );
		const got = await shoringOf( i );
		assert.ok( got.same, system.method );
		assert.deepEqual( got.drawn, got.expected, system.method );
		assert.deepEqual( got.names, system.names, system.method );
		assert.equal( got.width, system.width );
		// Across: within the trench's walls (sheets are centred on them); along, within its 30 m; up,
		// from below the floor to the shoring's stick-up.
		assert.ok( got.box.min[ 2 ] >= north - system.width / 2 - system.out && got.box.max[ 2 ] <= north + system.width / 2 + system.out, `${ system.method } ${ JSON.stringify( got.box ) }` );
		assert.ok( got.box.min[ 0 ] >= - 1515 - system.out && got.box.max[ 0 ] <= - 1485 + system.out, `${ system.method } ${ JSON.stringify( got.box ) }` );
		assert.ok( got.box.max[ 1 ] >= system.top - 0.01, `${ system.method } stands ${ got.box.max[ 1 ] } out of the ground` );
		// The ground's walls stand straight behind the shoring: dug to the floor just inside them.
		const floor = await page.evaluate( ( [ x, z ] ) => window.twin.terrain.surfaceAt( x, z ), [ - 1500, north + system.width / 2 - 0.1 ] );
		assert.ok( floor < - 1.5, `${ system.method }: ${ floor }` );
		// Looking along it from inside, between two bays or shores, and from above at the side.
		await shoringShot( `trench-${ system.method }`, [ 1486.6, north, - 1, 90, - 8 ] );
		await shoringShot( `trench-${ system.method }-above`, [ 1479, north + 4, 4, 105, - 28 ] );

	}

	assert.deepEqual( errors, [] );

} );

// Whether two boxes on plan (at, yaw: atan2( du, dv ) the way they run, length, width) overlap: the
// separating axis test on their sides.
function overlap( a, b ) {

	const corners = m => {

		const along = [ Math.sin( m.yaw ), Math.cos( m.yaw ) ], across = [ along[ 1 ], - along[ 0 ] ];
		return [ [ 1, 1 ], [ 1, - 1 ], [ - 1, - 1 ], [ - 1, 1 ] ].map( ( [ p, q ] ) => [ m.at[ 0 ] + along[ 0 ] * p * m.length / 2 + across[ 0 ] * q * m.width / 2, m.at[ 1 ] + along[ 1 ] * p * m.length / 2 + across[ 1 ] * q * m.width / 2 ] );

	};
	const [ ca, cb ] = [ corners( a ), corners( b ) ];
	for ( const m of [ a, b ] ) {

		for ( const axis of [ [ Math.sin( m.yaw ), Math.cos( m.yaw ) ], [ Math.cos( m.yaw ), - Math.sin( m.yaw ) ] ] ) {

			const span = list => list.map( p => p[ 0 ] * axis[ 0 ] + p[ 1 ] * axis[ 1 ] );
			const [ pa, pb ] = [ span( ca ), span( cb ) ];
			if ( Math.max( ...pa ) <= Math.min( ...pb ) + 0.03 || Math.max( ...pb ) <= Math.min( ...pa ) + 0.03 ) return false;

		}

	}

	return true;

}

test( 'round a bend: boxes clear of each other, a corner post, corner piles, the corner dug square', async () => {

	await fresh();
	const L = [ [ - 15, - 10 ], [ 15, - 10 ], [ 15, 20 ] ];
	const box = await shoringOf( await place( { points: L, method: 'box', depthStart: 2.5, depthEnd: 2.5 }, 1500, 2000 ) );
	const boxes = box.plan.members;
	for ( let a = 0; a < boxes.length; a ++ ) for ( let b = a + 1; b < boxes.length; b ++ ) assert.ok( ! overlap( boxes[ a ], boxes[ b ] ), `boxes ${ a } and ${ b } overlap` );
	await shoringShot( 'trench-box-bend', [ 1505, 1980, 8, 45, - 35 ] );

	const rail = await shoringOf( await place( { points: L, method: 'slide-rail', depthStart: 2.85, depthEnd: 2.85 }, 1600, 2000 ) );
	// A standard corner post at the bend and one in each corner of the two closed ends.
	assert.equal( rail.plan.posts.filter( kind => kind === 'corner' || kind === 'end' ).length, 5 );
	// The outside corner (south-east), dug square to the corner post: a point inside the square corner
	// but outside the round one (0.69 m from the bend, the trench 1.35 m wide) is dug most of the way
	// (the grid eases it across a cell; round, it would be under half).
	const corner = await page.evaluate( () => window.twin.terrain.surfaceAt( - ( 1615 + 0.4 ), 1990 - 0.55 ) );
	assert.ok( corner < - 2, String( corner ) );
	// Outside it, the ground.
	assert.ok( Math.abs( await page.evaluate( () => window.twin.terrain.surfaceAt( - ( 1615 + 1.2 ), 1990 - 1.2 ) ) ) < 0.05 );
	await shoringShot( 'trench-slide-rail-bend', [ 1620.5, 1986, 1.6, - 40, - 20 ] );

	const sheets = await shoringOf( await place( { points: L, method: 'sheet-piles', depthStart: 3.85, depthEnd: 3.85 }, 1700, 2000 ) );
	// A standard corner pile each side of the bend, two at each closed end.
	assert.equal( sheets.plan.corners, 6 );
	await shoringShot( 'trench-sheet-piles-bend', [ 1719, 1986, 3, - 45, - 35 ] );

	assert.deepEqual( errors, [] );

} );

test( 'P panel: a shoring system chosen redigs it wider, lists its members and the room under them, saves only what it changes', async () => {

	await fresh();
	const i = await place( { points: [ [ - 15, 0 ], [ 15, 0 ] ], slopeBy: 'soil', soil: 'B', depthStart: 2.85, depthEnd: 2.85 }, 1500, 2100 );
	await page.evaluate( i => window.twin.sidebar.select( window.placed[ i ] ), i );
	await frames( 2 );
	let rows = await panelRows();
	assert.ok( ! rows[ 'sheeting behind the rails' ].shown );
	assert.ok( rows.sides.options.includes( 'aluminium hydraulic shores' ) && rows.sides.options.includes( 'slide rail' ) && rows.sides.options.includes( 'sheet piles, walers and struts' ) );
	await setRow( 'sides', 'aluminium hydraulic shores' );
	await frames( 2 );
	rows = await panelRows();
	assert.equal( rows[ 'width at the floor' ].value, '0.95 m' );
	assert.ok( rows[ 'sheeting behind the rails' ].shown );
	assert.ok( ! [ ...Object.keys( rows ) ].some( name => name.startsWith( 'slope (' ) && rows[ name ].shown ) );
	await setRow( 'sheeting behind the rails', 'plywood (28.6 mm)' );
	await frames( 2 );
	rows = await panelRows();
	assert.equal( rows[ 'width at the floor' ].value, '1.00 m' );
	assert.match( rows.shoring.value, /^Aluminium hydraulic shores: 13 shores 2\.40 m apart, 39 × 2 in cylinders on 26 rails \(3\.0 m\), 61 plywood sheets; about 860 kg of aluminium and 1\.2 t of sheeting\.$/ );
	assert.equal( rows[ 'clear under the lowest strut' ].value, '0.75 m over the floor (cylinders), 0.70 m clear; the pipe needs 0.51 m' );
	assert.match( rows.checks.value, /Used to the maker's tabulated data/ );
	assert.match( rows[ 'planning aid' ].value, /a professional engineer's design for sheet piles/ );
	assert.deepEqual( await params( i ), { ...( await params( i ) ), method: 'hydraulic', sheeting: 'plywood' } );
	await setRow( 'sides', 'slide rail' );
	await frames( 2 );
	rows = await panelRows();
	assert.equal( rows[ 'width at the floor' ].value, '1.35 m' );
	assert.ok( ! rows[ 'sheeting behind the rails' ].shown );
	assert.match( rows.shoring.value, /^Slide rail: 8 bays: 14 line posts, 4 corner posts, 16 panels 2\.4 m \+ 16 × 1\.2 m, 2 end panel stacks, 7 roller struts; about \d+ t of steel\.$/ );
	await setRow( 'sides', 'sheet piles, walers and struts' );
	await frames( 2 );
	rows = await panelRows();
	assert.equal( rows[ 'width at the floor' ].value, '1.45 m' );
	assert.match( rows.shoring.value, /^Sheet piles, walers and struts: 106 sheets 5\.5 m long/ );
	// Saved: the method; the shores' sheeting isn't, as sheet piles don't take it.
	let saved = await page.evaluate( () => window.twin.layout.getData().items.find( item => item.kind === 'trench' ).params );
	assert.deepEqual( saved, { points: [ [ - 15, 0 ], [ 15, 0 ] ], depthStart: 2.85, depthEnd: 2.85, method: 'sheet-piles', soil: 'B', slopeBy: 'soil' } );
	await setRow( 'sides', 'aluminium hydraulic shores' );
	await setRow( 'sheeting behind the rails', 'none' );
	saved = await page.evaluate( () => window.twin.layout.getData().items.find( item => item.kind === 'trench' ).params );
	assert.deepEqual( saved, { points: [ [ - 15, 0 ], [ 15, 0 ] ], depthStart: 2.85, depthEnd: 2.85, method: 'hydraulic', soil: 'B', slopeBy: 'soil' } );
	// Back to a trench box: the readout as it always was.
	await setRow( 'sides', 'trench box' );
	await frames( 2 );
	rows = await panelRows();
	assert.match( rows[ 'trench boxes' ].value, /^30\.0 m: \d+ × 8 × \d+ ft/ );
	assert.equal( rows[ 'clear under the lowest strut' ].value, '1.20 m over the floor (spreaders), 1.12 m clear; the pipe needs 0.51 m' );
	assert.deepEqual( errors, [] );

} );

// --- manhole pits shored ------------------------------------------------------------------------------

// What a placed manhole's shoring plan says, and what was drawn: the plan's outline, stack and
// openings, the drawn counts, mesh names and world box, its pit's floor as dug, and its levels.
function manholeShoringOf( i ) {

	return page.evaluate( i => {

		const entry = window.placed[ i ];
		const design = window.twin.earthworks.designs.get( entry );
		const plan = window.twin.manholes.shoringOf( entry );
		const group = entry.pivot.getObjectByName( 'Manhole shoring' );
		const box = { min: [ Infinity, Infinity, Infinity ], max: [ - Infinity, - Infinity, - Infinity ] };
		const names = new Set();
		group?.updateMatrixWorld( true );
		group?.traverse( o => {

			if ( ! o.isMesh ) return;
			names.add( o.name );
			o.geometry.computeBoundingBox();
			const b = o.geometry.boundingBox.clone().applyMatrix4( o.matrixWorld );
			for ( let k = 0; k < 3; k ++ ) {

				box.min[ k ] = Math.min( box.min[ k ], b.min.getComponent( k ) );
				box.max[ k ] = Math.max( box.max[ k ], b.max.getComponent( k ) );

			}

		} );
		const { floorSize } = window.tr.excavation.outlines( design.final );
		return {
			system: plan.system, outline: plan.outline, stack: plan.stack, summary: plan.summary,
			openings: plan.sides.map( side => side.openings.map( o => ( { t0: o.t0, t1: o.t1, kind: o.kind } ) ) ),
			posts: plan.members.filter( m => m.type === 'post' ).map( m => ( { kind: m.kind, at: m.at } ) ),
			drawn: group?.userData.shoring ?? null, names: [ ...names ].sort(), box,
			floor: floorSize, levels: design.levels,
			pit: window.tr.manhole.manholePit( entry.params, design.levels.ground ),
			ground: window.twin.shoring.ground.uniforms.twinShoreCount.value,
		};

	}, i );

}

test( 'a manhole\'s pit shored four ways: dug to its size, drawn round it, standing out of the ground', async () => {

	await fresh();
	const systems = [
		{ method: 'box', names: [ 'manhole box' ], out: 0.05, outline: 3.288 },
		{ method: 'slide-rail', names: [ 'slide rail' ], out: 0.05, outline: 3.173 },
		{ method: 'sheet-piles', names: [ 'sheet piles', 'walers' ], out: 0.19 + 0.03 + 0.05, outline: 3.773 },
		{ method: 'hydraulic', names: [ 'hydraulic brace', 'sheeting' ], out: 0.05, outline: 2.93 },
	];
	const at = k => [ 1500 + 25 * k, 2300 ];
	const placed = [];
	for ( const [ k, system ] of systems.entries() ) placed.push( await manhole( { type: 'manhole', label: `MH${ k + 1 }`, method: system.method, soil: 'A' }, ...at( k ) ) );
	await dug();
	for ( const [ k, system ] of systems.entries() ) {

		const [ east, north ] = at( k );
		const got = await manholeShoringOf( placed[ k ] );
		assert.equal( got.system, system.method );
		assert.ok( near( got.outline[ 0 ], system.outline, 0.0005 ), `${ system.method } ${ got.outline }` );
		// Dug to the plan's size, straight down.
		assert.ok( near( got.floor.width, system.outline, 0.02 ) && near( got.floor.length, system.outline, 0.02 ), `${ system.method } ${ JSON.stringify( got.floor ) }` );
		assert.deepEqual( got.names, system.names, system.method );
		// Round the pit's outline (sheets centred on it), and standing out of the ground.
		const half = system.outline / 2;
		assert.ok( got.box.min[ 0 ] >= - east - half - system.out && got.box.max[ 0 ] <= - east + half + system.out, `${ system.method } ${ JSON.stringify( got.box ) }` );
		assert.ok( got.box.min[ 2 ] >= north - half - system.out && got.box.max[ 2 ] <= north + half + system.out, `${ system.method } ${ JSON.stringify( got.box ) }` );
		assert.ok( got.box.max[ 0 ] >= - east + half - system.out - 0.2 && got.box.min[ 0 ] <= - east - half + system.out + 0.2, system.method );
		assert.ok( got.box.max[ 1 ] >= got.levels.ground + 0.3 - 0.01, `${ system.method } stands ${ got.box.max[ 1 ] } out of the ground` );
		assert.ok( got.box.min[ 1 ] <= got.levels.pitFloor + 0.31, `${ system.method } from ${ got.box.min[ 1 ] }` );
		// Dug to the floor just inside its walls.
		const floor = await page.evaluate( ( [ x, z ] ) => window.twin.terrain.surfaceAt( x, z ), [ - east, north + half - 1 ] );
		assert.ok( near( floor, got.levels.pitFloor, 0.05 ), `${ system.method }: ${ floor }` );
		await shoringShot( `manhole-${ system.method }`, [ east - 6, north - 6, 6, 45, - 40 ] );

	}

	// The ground's walls straight up behind each of them.
	assert.ok( ( await manholeShoringOf( placed[ 0 ] ) ).ground >= systems.length );
	assert.deepEqual( errors, [] );

} );

test( 'old manholes look as they did: no shoring, the same pit', async () => {

	await fresh();
	const i = await manhole( { type: 'manhole', label: 'MH1', slopeBy: 'soil' }, 1500, 2400 );
	await dug();
	const got = await manholeShoringOf( i );
	assert.equal( got.system, null );
	assert.deepEqual( got.names, [] );
	assert.equal( await page.evaluate( i => window.placed[ i ].pivot.getObjectByName( 'Manhole shoring' ), i ), undefined );
	assert.deepEqual( Object.keys( got.pit ), [ 'width', 'length', 'depth', 'outline', 'method', 'soil', 'slopeBy', 'slope', 'benchHeight', 'benchWidth', 'bracing' ] );
	assert.ok( near( got.pit.width, 1.473 + 1.2, 0.001 ) );
	assert.deepEqual( await params( i ), { ...( await params( i ) ), method: 'slope' } );
	const saved = await page.evaluate( () => window.twin.layout.getData().items.find( item => item.kind === 'manhole' ).params );
	assert.deepEqual( saved, { type: 'manhole', label: 'MH1', slopeBy: 'soil' } );

} );

test( 'P panel: a manhole\'s pit shored, its members listed, saved only what it changes', async () => {

	await fresh();
	const i = await manhole( { type: 'manhole', label: 'MH1', slopeBy: 'soil', soil: 'A' }, 1500, 2500 );
	await dug();
	await page.evaluate( i => window.twin.sidebar.select( window.placed[ i ] ), i );
	await frames( 2 );
	let rows = await panelRows( 'Manhole' );
	assert.deepEqual( rows.sides.options, [ 'sloped (0 = vertical)', 'stepped (benched)', 'manhole box', 'slide rail', 'sheet piles + waler frame', 'hydraulic manhole brace' ] );
	assert.ok( ! rows[ 'slide rail posts' ].shown && ! rows[ 'sheeting behind the walers' ].shown );
	assert.equal( rows.shoring.value, '' );
	await setRow( 'sides', 'manhole box', 'Manhole' );
	await dug();
	rows = await panelRows( 'Manhole' );
	assert.equal( rows[ 'its pit' ].value, '3.29 × 3.29 m, 2.75 m deep, shored: manhole box 10 × 10 ft inside, 8 + 4 ft' );
	assert.match( rows.shoring.value, /^Manhole box: 10 × 10 ft inside, 8 \+ 4 ft high: 8 panels \(4 × 2\.4 m, 4 × 1\.2 m\), 4 corner pins; about [\d.]+ t of steel\.$/ );
	assert.match( rows.checks.value, /Used to the maker's tabulated data/ );
	assert.ok( ! /vertical sides/.test( rows.checks.value ) );
	assert.match( rows[ 'planning aid' ].value, /The pit's shoring is laid out from typical sizes/ );
	await setRow( 'sides', 'slide rail', 'Manhole' );
	await dug();
	rows = await panelRows( 'Manhole' );
	assert.ok( rows[ 'slide rail posts' ].shown );
	assert.match( rows.shoring.value, /^Slide rail: corner posts, 8 \+ 4 ft high: 4 corner posts, 4 panels 2\.4 m \+ 4 × 1\.2 m/ );
	await setRow( 'slide rail posts', 'linear posts + end panels', 'Manhole' );
	await dug();
	rows = await panelRows( 'Manhole' );
	assert.match( rows.shoring.value, /^Slide rail: linear posts and end panels/ );
	await setRow( 'sides', 'hydraulic manhole brace', 'Manhole' );
	await dug();
	rows = await panelRows( 'Manhole' );
	assert.ok( rows[ 'sheeting behind the walers' ].shown );
	assert.equal( rows[ 'sheeting behind the walers' ].value, 'plywood (28.6 mm)' );
	assert.match( rows.shoring.value, /^Hydraulic manhole brace: 3 frames of aluminium walers/ );
	// Saved: the method; the slide rail's posts aren't, as a brace doesn't take them.
	const saved = await page.evaluate( () => window.twin.layout.getData().items.find( item => item.kind === 'manhole' ).params );
	assert.deepEqual( saved, { type: 'manhole', label: 'MH1', method: 'hydraulic', soil: 'A', slopeBy: 'soil' } );
	assert.deepEqual( errors, [] );

} );

test( 'a shored trench into a shored manhole: they meet, the cut counted once', async () => {

	await fresh();
	const a = await manhole( { type: 'manhole', label: 'MH1', method: 'box', soil: 'A' }, 1500, 2600 );
	const b = await manhole( { type: 'manhole', label: 'MH2', method: 'slide-rail', soil: 'A' }, 1530, 2600 );
	const t = await place( { points: [ [ - 15, 0 ], [ 15, 0 ] ], method: 'box', soil: 'A' }, 1515, 2600 );
	await dug();
	assert.equal( ( await params( t ) ).startManhole, await page.evaluate( i => window.placed[ i ].id, a ) );
	const trench = await shoringOf( t );
	assert.ok( trench.same );
	// The trench's boxes run from MH1's box's outside face to MH2's slide rail.
	const faces = await page.evaluate( i => window.twin.earthworks.designs.get( window.placed[ i ] ).faces, t );
	assert.ok( near( faces.start.face, 3.288 / 2, 0.001 ) && faces.start.system === 'box' );
	assert.ok( near( faces.end.face, 3.173 / 2, 0.001 ) && faces.end.system === 'slide-rail' );
	const boxes = await boxesOf( t, 'trench box' );
	assert.ok( near( - boxes.max[ 0 ], 1500 + 3.288 / 2, 0.05 ), `${ - boxes.max[ 0 ] }` );
	assert.ok( - boxes.min[ 0 ] <= 1530 - 3.173 / 2 + 0.05 );
	// MH1's box: a cut-out in its east side (2) for the pipe; MH2's slide rail: an opening in its west
	// side (4) the trench's width, a post either side.
	const one = await manholeShoringOf( a );
	assert.equal( one.openings[ 1 ].length, 1 );
	assert.equal( one.openings[ 1 ][ 0 ].kind, 'cut-out' );
	const two = await manholeShoringOf( b );
	assert.equal( two.openings[ 3 ].length, 1 );
	assert.equal( two.openings[ 3 ][ 0 ].kind, 'opening' );
	assert.ok( near( two.openings[ 3 ][ 0 ].t1 - two.openings[ 3 ][ 0 ].t0, trench.width, 1e-6 ) );
	const line = two.posts.filter( p => p.kind === 'line' );
	assert.equal( line.length, 2 );
	assert.ok( line.every( p => near( Math.abs( p.at[ 1 ] ), trench.width / 2 + 0.15, 1e-6 ) ) );
	// The cut counted once: the three designs' volumes add up to what's dug.
	const { summed, union } = await page.evaluate( ( list ) => {

		const { terrain, earthworks } = window.twin;
		const volume = entry => {

			const design = earthworks.designs.get( entry );
			return ( design.parts ?? [ entry ] ).reduce( ( sum, part ) => sum + terrain.designVolume( design.parts ? part : entry ).cut, 0 );

		};
		let union = 0;
		for ( let e = 1490; e <= 1540; e += 0.5 ) for ( let n = 2590; n <= 2610; n += 0.5 ) union += Math.max( 0, terrain.groundAt( - e, n ) - terrain.surfaceAt( - e, n ) ) * 0.25;
		return { summed: list.reduce( ( sum, i ) => sum + volume( window.placed[ i ] ), 0 ), union };

	}, [ a, b, t ] );
	assert.ok( near( summed, union, 0.01 * union ), `${ summed } m³ counted, ${ union } m³ dug` );
	await shoringShot( 'junction-box-box', [ 1497, 2595, 5, 50, - 38 ] );
	await shoringShot( 'junction-box-rail', [ 1533, 2595, 5, - 50, - 38 ] );
	assert.deepEqual( errors, [] );

} );
