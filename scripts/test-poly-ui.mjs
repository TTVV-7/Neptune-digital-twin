// npm run test:poly-ui: 6 mil poly over stockpiles and lining excavations (poly.js), in a real
// browser against the Vite dev server with no Google tiles on the flat stand-in ground; every
// request that isn't to the local server is blocked. Old piles and pits save byte for byte; Poly
// cover on a cone and a ridge (its sheet over the pile, the readout, sandbags or tires, what's
// saved, unticked, poured again, moved and hidden); a pit lined on its floor, its walls or both (the
// anchor strip and its sandbags, the readout against liningAreas, a shored side left unlined, a
// shaped pit, undo); and screenshots in 3D and plan view when TEST_SCREENSHOTS names a folder.
//
// Needs Playwright with Chromium (npm i -D playwright && npx playwright install chromium).
// TEST_VITE_PORT picks the port, or TEST_BASE=<url> uses a dev server that's already running
// (started without a Maps key).

import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { after, before, test } from 'node:test';
import { startVite } from './worker-harness.mjs';

const require = createRequire( import.meta.url );
const PORT = Number( process.env.TEST_VITE_PORT ) || 5199;
const SHOTS = process.env.TEST_SCREENSHOTS;
const LAYOUT_KEY = 'neptune-twin.layout.Neptune Terminals';
// On the stand-in's land, well clear of its water.
const [ E, N ] = [ 1000, 400 ];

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

	browser = await chromium.launch( { args: [ '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader' ] } );
	page = await browser.newPage( { viewport: { width: 1280, height: 800 } } );
	// Every handle at once, as before the tool bar (tools.js), for what's tested here.
	await page.addInitScript( () => { window.WD_TOOL = 'all'; } );
	page.on( 'pageerror', e => errors.push( String( e ) ) );
	await page.route( '**/*', route => {

		const url = route.request().url();
		return url.startsWith( base ) || url.startsWith( 'data:' ) || url.startsWith( 'blob:' ) ? route.continue() : route.abort();

	} );
	if ( SHOTS ) mkdirSync( SHOTS, { recursive: true } );

} );

after( async () => {

	await browser?.close();
	vite?.stop();

} );

async function openApp() {

	await page.goto( `${ base }/?prompt` );
	await page.click( '#skip' );
	await page.waitForFunction( () => window.twin?.sidebar && window.twin.poly && window.twin.terrain && ! window.twin.layout.loading );

}

// Nothing placed or selected, the library open (build mode), and the P panel shown.
async function fresh() {

	if ( ! await page.evaluate( () => !! window.twin?.sidebar ) ) await openApp();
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

function frames( n = 2 ) {

	return page.evaluate( n => new Promise( resolve => {

		const step = () => n -- <= 0 ? resolve() : requestAnimationFrame( step );
		step();

	} ), n );

}

// Places one; returns its index in window.placed. Its pour or dig is finished at once.
async function place( kind, params, east = E, north = N, heading = 0 ) {

	const i = await page.evaluate( async ( { kind, params, east, north, heading } ) => {

		const entry = await window.twin.models.load( { kind, params, east, north, heading, up: null } );
		window.placed = [ ...window.placed ?? [], entry ];
		return window.placed.length - 1;

	}, { kind, params, east, north, heading } );
	await settle();
	return i;

}

// Every pour and dig finished, the terrain up to date and the sheets made again.
async function settle() {

	await frames( 2 );
	await page.evaluate( () => {

		const { earthworks, terrain, poly } = window.twin;
		for ( const anim of earthworks.anims.values() ) anim.t = anim.duration;

	} );
	await frames( 3 );
	await page.evaluate( () => {

		window.twin.terrain.flush();
		window.twin.poly.update();

	} );
	await frames( 2 );

}

// What's drawn for item i: its sheet's numbers, the highest and lowest of its corners, how many
// weights and which, its readouts and its saved params.
function sheetOf( i ) {

	return page.evaluate( i => {

		const { poly, models } = window.twin;
		const entry = window.placed[ i ];
		const item = poly.shown.get( entry );
		const out = { saved: models.toConfig( entry ).params, params: { ...entry.params } };
		if ( ! item ) return out;
		const mesh = item.group.children.find( o => o.name === 'poly sheet' );
		const p = mesh.geometry.attributes.position;
		let [ top, low ] = [ - Infinity, Infinity ];
		const corners = [];
		for ( let k = 0; k < p.count; k ++ ) {

			top = Math.max( top, p.getY( k ) );
			low = Math.min( low, p.getY( k ) );
			corners.push( [ p.getX( k ), p.getY( k ), p.getZ( k ) ] );

		}

		const weights = item.group.children.find( o => o.isInstancedMesh );
		const places = [];
		const m = new weights.matrix.constructor();
		for ( let k = 0; k < weights.count; k ++ ) {

			weights.getMatrixAt( k, m );
			places.push( [ m.elements[ 12 ], m.elements[ 13 ], m.elements[ 14 ] ] );

		}

		return { ...out, sheet: item.sheet, top, low, corners, visible: item.group.visible && poly.root.visible, weights: weights.name, places, seams: !! item.group.children.find( o => o.name === 'poly seams' ), design: { rim: window.twin.earthworks.designs.get( entry ).rim, solved: window.twin.earthworks.designs.get( entry ).solved } };

	}, i );

}

// The open P panel's rows: name -> { shown, value }.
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
			const box = c.querySelector( 'input[type=checkbox]' );
			const value = select ? select.selectedOptions[ 0 ]?.textContent ?? '' : box ? box.checked : c.querySelector( '.readout-note' )?.textContent ?? c.querySelector( 'input' )?.value;
			if ( ! rows[ name ]?.shown ) rows[ name ] = { shown: shows( c ), value };

		}

		return rows;

	}, title );

}

// Changes a P panel row as a person would: ticks a box, or picks an option by its text.
function setRow( title, name, value ) {

	return page.evaluate( ( [ title, name, value ] ) => {

		const folder = [ ...document.querySelectorAll( '.lil-gui.lil-root > .lil-children > .lil-gui' ) ].find( f => ! f.classList.contains( 'lil-closed' ) && f.querySelector( '.lil-title' )?.textContent === title );
		const row = [ ...folder.querySelectorAll( '.lil-controller' ) ].find( c => c.querySelector( '.lil-name' )?.textContent === name && c.style.display !== 'none' );
		const box = row.querySelector( 'input[type=checkbox]' );
		if ( box ) {

			if ( box.checked !== value ) box.click();
			return;

		}

		const select = row.querySelector( 'select' );
		select.selectedIndex = [ ...select.options ].findIndex( o => o.textContent === value );
		if ( select.selectedIndex < 0 ) throw new Error( `${ name } has no ${ value }` );
		select.dispatchEvent( new Event( 'change' ) );

	}, [ title, name, value ] );

}

async function select( i ) {

	await page.evaluate( i => window.twin.sidebar.select( window.placed[ i ] ), i );
	await frames( 2 );

}

// Looks at item i from the south-west, up and pitched down; or straight down in plan view. The
// library, Show and Controls panels are put away for it; selected, its P panel shows.
async function shot( name, i, { plan = false, distance = 18, selected = false } = {} ) {

	if ( ! SHOTS ) return;
	await page.evaluate( ( [ i, plan, distance, selected ] ) => {

		const { controls, camera, sidebar, planView } = window.twin;
		const entry = window.placed[ i ];
		const { east, north } = entry.state;
		if ( selected ) sidebar.select( entry );
		else sidebar.deselect();
		if ( planView.on ) planView.exit();
		if ( plan ) planView.enter( { east, north, halfHeight: distance * 0.6 } );
		else {

			controls.setMode( 'fly' );
			controls.setPose( camera.position.clone().set( - ( east - distance * 0.6 ), distance * 0.6, north - distance * 0.6 ), 45, - 33 );

		}

		for ( const id of [ 'library', 'layers', 'legend' ] ) document.getElementById( id ).style.visibility = 'hidden';

	}, [ i, plan, distance, selected ] );
	await frames( 8 );
	await page.screenshot( { path: `${ SHOTS }/${ name }.png` } );
	await page.evaluate( () => {

		const { planView } = window.twin;
		if ( planView.on ) planView.exit();
		for ( const id of [ 'library', 'layers', 'legend' ] ) document.getElementById( id ).style.visibility = '';

	} );

}

const near = ( a, b, within ) => Math.abs( a - b ) <= within;
const CONE = { material: 'gravel', shape: 'cone', volume: 50, width: 8, length: 12, maxHeight: 0 };
const RIDGE = { material: 'sand', shape: 'ridge', volume: 50, width: 8, length: 20, maxHeight: 2.5 };

test( 'old stockpiles load and save byte for byte', async () => {

	const items = [
		{ name: 'Stockpile', kind: 'stockpile', params: CONE, east: E, north: N, up: null, heading: 0, scale: 1 },
		{ name: 'Stockpile', kind: 'stockpile', params: RIDGE, east: E + 30, north: N, up: null, heading: 30, scale: 1 },
	];
	const saved = { version: 2, site: 'Neptune Terminals', lat: 49.3005, lon: - 123.0218, items, extras: {} };
	await page.goto( `${ base }/?prompt` );
	await page.evaluate( ( [ key, value ] ) => localStorage.setItem( key, value ), [ LAYOUT_KEY, JSON.stringify( saved ) ] );
	await openApp();
	await page.waitForFunction( () => window.twin.models.entries.filter( e => e.kind === 'stockpile' ).length === 2 );
	const now = await page.evaluate( () => window.twin.layout.getData().items.map( item => JSON.stringify( item ) ) );
	assert.deepEqual( now, items.map( item => JSON.stringify( item ) ) );
	assert.equal( await page.evaluate( () => window.twin.poly.shown.size ), 0, 'no poly on them' );
	await page.evaluate( () => localStorage.removeItem( 'neptune-twin.layout.Neptune Terminals' ) );

} );

test( 'Poly cover on a cone: the sheet over it, the readout, what\'s saved; tires; off again', async () => {

	await fresh();
	const i = await place( 'stockpile', { material: 'gravel', shape: 'cone', volume: 50 } );
	await select( i );
	let rows = await panelRows( 'Stockpile' );
	assert.equal( rows[ 'Poly cover (6 mil)' ]?.shown, true, 'the tick box' );
	assert.equal( rows[ 'Poly cover (6 mil)' ].value, false );
	assert.equal( rows[ 'poly colour' ].shown, false, 'its choices wait for it' );
	assert.equal( rows.poly.shown, false, 'no readout while it\'s off' );
	const old = ( await sheetOf( i ) ).saved;

	await setRow( 'Stockpile', 'Poly cover (6 mil)', true );
	await settle();
	const on = await sheetOf( i );
	assert.equal( on.params.poly, true );
	assert.ok( on.sheet, 'a sheet is drawn' );
	// Its highest corner is at the pile's top, a few centimetres up.
	assert.ok( near( on.top, on.design.solved.top + 0.03, 0.1 ), `top ${ on.top } against ${ on.design.solved.top }` );
	// Every corner is on or over the ground the terrain draws.
	const under = await page.evaluate( corners => corners.filter( ( [ x, y, z ] ) => y < window.twin.terrain.surfaceAt( x, z ) - 0.005 ).length, on.corners );
	assert.equal( under, 0, 'none of it is under the pile' );
	// The cone's surface and a skirt, on flat ground: π r √(r² + h²) and the ring round it.
	const tan = Math.tan( 37 * Math.PI / 180 );
	const r = Math.cbrt( 3 * 50 / ( Math.PI * tan ) );
	const expected = Math.PI * r * r * Math.sqrt( 1 + tan * tan ) + Math.PI * ( ( r + 0.5 ) ** 2 - r * r );
	assert.ok( near( on.sheet.area / expected, 1, 0.08 ), `area ${ on.sheet.area } against ${ expected }` );
	assert.equal( on.weights, 'poly sandbags' );
	assert.ok( on.places.length > 15, `sandbags round it (${ on.places.length })` );
	rows = await panelRows( 'Stockpile' );
	assert.match( rows.poly.value, /^\d+ m² of 6 mil poly, \d+ rolls? \(20 × 100 ft\), \d+ sandbags$/ );
	assert.equal( Number( rows.poly.value.match( /(\d+) sandbags/ )[ 1 ] ), on.places.length, 'the readout counts the sandbags drawn' );
	assert.equal( Number( rows.poly.value.match( /(\d+) rolls? \(/ )[ 1 ] ), on.sheet.rolls, 'and the rolls its strips are cut from' );
	assert.equal( rows[ 'poly colour' ].shown, true );
	assert.deepEqual( on.saved, { ...old, poly: true }, 'saved: poly true and nothing else new' );
	assert.equal( JSON.stringify( on.saved ), JSON.stringify( { ...old, poly: true } ) );
	await shot( 'pile-cone-white-sandbags', i );
	await shot( 'pile-cone-selected', i, { selected: true } );
	await shot( 'pile-cone-plan', i, { plan: true } );

	// Tires, and the other choices saved.
	await select( i );
	await setRow( 'Stockpile', 'held down with', 'tires' );
	await setRow( 'Stockpile', 'poly colour', 'black' );
	await settle();
	const tires = await sheetOf( i );
	assert.equal( tires.weights, 'poly tires' );
	assert.deepEqual( tires.saved, { ...old, poly: true, polyColour: 'black', polyWeights: 'tires' } );
	assert.match( ( await panelRows( 'Stockpile' ) ).poly.value, /, \d+ tires$/ );
	await shot( 'pile-cone-black-tires', i );

	// Undone, the colour is back.
	await page.evaluate( () => window.twin.sidebar.history.undo() );
	await settle();
	assert.equal( ( await sheetOf( i ) ).params.polyColour, 'white' );

	// Off: nothing drawn, and saved as it was.
	await select( i );
	await setRow( 'Stockpile', 'Poly cover (6 mil)', false );
	await settle();
	const off = await sheetOf( i );
	assert.equal( off.sheet, undefined );
	assert.equal( JSON.stringify( off.saved ), JSON.stringify( old ) );

} );

test( 'a ridge covered: poured again and moved, the sheet follows; hidden with the stockpiles', async () => {

	await fresh();
	const i = await place( 'stockpile', { material: 'sand', shape: 'ridge', width: 8, length: 20, poly: true, polyColour: 'clear' }, E, N, 30 );
	const first = await sheetOf( i );
	assert.ok( first.sheet );
	assert.ok( first.seams, 'a 20 m ridge takes more than one roll: seams' );
	// Hip-roof faces at the repose angle and the skirt: the sheet is a little more than that.
	const tan = Math.tan( 33 * Math.PI / 180 );
	const roof = 8 * 20 * Math.sqrt( 1 + tan * tan );
	assert.ok( first.sheet.area > roof && first.sheet.area < roof * 1.25, `area ${ first.sheet.area } against ${ roof }` );
	await shot( 'pile-ridge-clear', i, { distance: 26 } );

	// Poured again: while it's low the sheet is low, then back up with it.
	await page.evaluate( i => window.twin.earthworks.pour( window.placed[ i ] ), i );
	await page.waitForTimeout( 1200 );
	await page.evaluate( () => window.twin.poly.update() );
	const pouring = await sheetOf( i );
	assert.ok( pouring.top < first.top - 0.3, `lower while pouring: ${ pouring.top } against ${ first.top }` );
	await settle();
	assert.ok( near( ( await sheetOf( i ) ).top, first.top, 0.05 ) );

	// Moved 15 m east: the sheet goes with it.
	await page.evaluate( i => {

		const entry = window.placed[ i ];
		const at = entry.pivot.position.clone();
		at.x -= 15;
		window.twin.models.moveTo( entry, at );

	}, i );
	await settle();
	const moved = await sheetOf( i );
	const middle = corners => corners.reduce( ( sum, [ x ] ) => sum + x, 0 ) / corners.length;
	assert.ok( near( middle( moved.corners ) - middle( first.corners ), - 15, 0.5 ), `moved ${ middle( moved.corners ) - middle( first.corners ) } in x (east is -x)` );

	// The stockpiles hidden in the Show panel: so is the sheet; shown, it's back.
	await page.evaluate( () => document.querySelector( '#layers [data-layer="kind:stockpile"]' ).click() );
	await settle();
	assert.equal( ( await sheetOf( i ) ).sheet, undefined, 'hidden with its pile' );
	await page.evaluate( () => document.querySelector( '#layers [data-layer="kind:stockpile"]' ).click() );
	await settle();
	assert.ok( ( await sheetOf( i ) ).sheet, 'back' );
	// And the Show panel's own row for it.
	assert.match( await page.evaluate( () => document.querySelector( '#layers [data-layer="poly"]' )?.textContent ?? '' ), /Poly sheeting\s*1/ );
	assert.deepEqual( errors, [] );

} );

test( 'a sheet is made again only when the ground under it changes', async () => {

	await fresh();
	const i = await place( 'stockpile', { material: 'gravel', shape: 'cone', volume: 50, poly: true } );
	// Tags the sheet drawn now, and says later whether it's still that one.
	const tag = () => page.evaluate( i => {

		window.tagged = window.twin.poly.shown.get( window.placed[ i ] ).group;

	}, i );
	const same = () => page.evaluate( i => window.twin.poly.shown.get( window.placed[ i ] )?.group === window.tagged, i );
	await tag();
	// Another pile poured 150 m away, and dug: this sheet isn't touched.
	const far = await place( 'stockpile', { material: 'sand', shape: 'cone', volume: 80 }, E + 150, N );
	await page.evaluate( i => window.twin.earthworks.pour( window.placed[ i ] ), far );
	await page.waitForTimeout( 600 );
	await settle();
	assert.equal( await same(), true, 'not made again for a pile across the site' );
	// One poured against it: made again over the ground that changed.
	await place( 'stockpile', { material: 'sand', shape: 'cone', volume: 30 }, E + 6, N );
	assert.equal( await same(), false, 'made again for a pile beside it' );
	assert.deepEqual( errors, [] );

} );

// Item i's sheet corners and weights in its pit's frame: [ u, v, depth below the rim ].
function inPit( i, sheet ) {

	return page.evaluate( async ( [ i, corners, places ] ) => {

		const { toPit } = await import( '/src/excavation-design.js' );
		const design = window.twin.earthworks.designs.get( window.placed[ i ] );
		const frame = ( [ x, y, z ] ) => [ ...toPit( design.frame, x, z ), design.rim - y ];
		return { corners: corners.map( frame ), places: places.map( frame ) };

	}, [ i, sheet.corners, sheet.places ] );

}

// The readout's numbers: { floor, walls, anchor, total, rolls, weights }.
function lining( text ) {

	const number = pattern => Number( text.match( pattern )?.[ 1 ]?.replace( /,/g, '' ) ?? NaN );
	return { floor: number( /floor ([\d,.]+) m²/ ), walls: number( /walls ([\d,.]+) m²/ ), anchor: number( /anchor ([\d,.]+) m²/ ), total: number( /: ([\d,.]+) m² of 6 mil poly/ ), rolls: number( /(\d+) rolls? \(/ ), weights: number( /(\d+) sandbags/ ) };

}

function liningAreas( params, which ) {

	return page.evaluate( async ( [ params, which ] ) => {

		const { liningAreas } = await import( '/src/poly-sheet.js' );
		const { planExcavation } = await import( '/src/excavation-design.js' );
		return liningAreas( planExcavation( params ), which );

	}, [ params, which ] );

}

const PIT = { width: 10, length: 10, depth: 2, outline: 'floor', slopeBy: 'custom', slope: 1 };

test( 'a 10 × 10 × 2 m pit lined: floor and walls, the floor, the walls; undone, saved as it was', async () => {

	await fresh();
	const i = await place( 'excavation', PIT );
	const old = ( await sheetOf( i ) ).saved;
	assert.equal( ( await sheetOf( i ) ).params.poly, 'none' );
	await select( i );
	let rows = await panelRows( 'Excavation' );
	assert.equal( rows[ 'poly lining (6 mil)' ]?.value, 'none' );
	assert.equal( rows[ 'poly colour' ].shown, false );
	assert.equal( rows[ 'poly lining' ].shown, false, 'no readout while it\'s off' );

	await setRow( 'Excavation', 'poly lining (6 mil)', 'floor and walls' );
	await settle();
	const both = await sheetOf( i );
	assert.equal( both.params.poly, 'both' );
	assert.equal( JSON.stringify( both.saved ), JSON.stringify( { ...old, poly: 'both' } ), 'saved: poly and nothing else new' );
	const at = await inPit( i, both );
	// It lines the floor (2 m down), the faces, and reaches 1 m past the top of the cut (7 m out).
	const out = at.corners.map( ( [ u, v ] ) => Math.max( Math.abs( u ), Math.abs( v ) ) );
	assert.ok( near( Math.max( ...out ), 8, 0.4 ), `out to ${ Math.max( ...out ) }` );
	assert.ok( at.corners.some( ( [ u, v, d ] ) => Math.hypot( u, v ) < 1 && near( d, 2 - 0.03, 0.05 ) ), 'on the floor' );
	assert.ok( at.corners.some( ( [ u, , d ] ) => near( u, 6, 0.3 ) && near( d, 1, 0.3 ) ), 'on a face' );
	// Sandbags along the anchor strip's outer edge.
	const outer = at.places.filter( ( [ u, v ] ) => near( Math.max( Math.abs( u ), Math.abs( v ) ), 8, 0.5 ) );
	assert.ok( outer.length >= 30, `sandbags round the anchor strip (${ outer.length })` );
	rows = await panelRows( 'Excavation' );
	const readout = lining( rows[ 'poly lining' ].value );
	const areas = await liningAreas( PIT, 'both' );
	assert.match( rows[ 'poly lining' ].value, /^floor [\d,.]+ m², walls [\d,.]+ m², anchor [\d,.]+ m²: [\d,.]+ m² of 6 mil poly, \d+ rolls? \(20 × 100 ft\), \d+ sandbags\.$/ );
	for ( const part of [ 'floor', 'walls', 'anchor' ] ) assert.ok( near( readout[ part ] / areas[ part ], 1, 0.02 ), `${ part } ${ readout[ part ] } against ${ areas[ part ] }` );
	assert.equal( readout.weights, both.places.length, 'the sandbags drawn' );
	assert.equal( readout.rolls, both.sheet.rolls, 'the rolls its strips are cut from' );
	// And the sheet itself is about that much: the ground's triangles, not the design's.
	assert.ok( near( both.sheet.area / ( areas.floor + areas.walls + areas.anchor ), 1, 0.12 ), `drawn ${ both.sheet.area }` );
	await shot( 'pit-lined-both', i, { distance: 22 } );
	await shot( 'pit-lined-both-plan', i, { plan: true, distance: 16 } );

	// The floor only: nothing up the faces.
	await select( i );
	await setRow( 'Excavation', 'poly lining (6 mil)', 'the floor' );
	await settle();
	const floor = await inPit( i, await sheetOf( i ) );
	assert.ok( floor.corners.every( ( [ , , d ] ) => d > 2 - 0.1 - 0.03 ), `no corner above the floor plus 0.1 m: ${ JSON.stringify( floor.corners.filter( ( [ , , d ] ) => d <= 2 - 0.13 ).slice( 0, 5 ) ) }` );
	assert.match( ( await panelRows( 'Excavation' ) )[ 'poly lining' ].value, /^floor [\d,.]+ m²: / );
	await shot( 'pit-lined-floor', i, { distance: 22 } );

	// The walls only: none on the floor's middle.
	await select( i );
	await setRow( 'Excavation', 'poly lining (6 mil)', 'the walls' );
	await settle();
	const walls = await inPit( i, await sheetOf( i ) );
	assert.equal( walls.corners.filter( ( [ u, v ] ) => Math.abs( u ) < 4 && Math.abs( v ) < 4 ).length, 0, 'the floor\'s middle is bare' );
	assert.ok( walls.corners.some( ( [ u ] ) => near( Math.abs( u ), 8, 0.4 ) ), 'the anchor strip' );

	// Undone, it's the floor again; undone again, none, and saved as it was.
	await page.evaluate( () => window.twin.sidebar.history.undo() );
	await settle();
	assert.equal( ( await sheetOf( i ) ).params.poly, 'floor' );
	await page.evaluate( () => window.twin.sidebar.history.undo() );
	await page.evaluate( () => window.twin.sidebar.history.undo() );
	await settle();
	const none = await sheetOf( i );
	assert.equal( none.params.poly, 'none' );
	assert.equal( none.sheet, undefined );
	assert.equal( JSON.stringify( none.saved ), JSON.stringify( old ) );

} );

test( 'a sheet-piled side is left unlined, and the readout says so', async () => {

	await fresh();
	const i = await place( 'excavation', { ...PIT, method: 'sides', side1: 'sheet-piles', poly: 'both' } );
	const sheet = await sheetOf( i );
	assert.ok( sheet.sheet );
	const at = await inPit( i, sheet );
	// Side 1 is the front (+v): its face, 5 m out from the middle, from 0.2 m down to the floor.
	const onFace = at.corners.filter( ( [ u, v, d ] ) => v > 5.3 && Math.abs( u ) < 4 && d > 0.2 && d < 1.8 );
	assert.equal( onFace.length, 0, 'none on the sheet-piled face' );
	assert.ok( at.corners.some( ( [ u, v, d ] ) => v < - 5.3 && d > 0.5 && d < 1.5 ), 'the back face is lined' );
	const text = ( await sheetOf( i ), await select( i ), await panelRows( 'Excavation' ) )[ 'poly lining' ].value;
	assert.match( text, /The shored faces \([\d,.]+ m²\) aren't lined: the shoring holds them\.$/ );
	await shot( 'pit-lined-sheet-piled-side', i, { distance: 22 } );

} );

test( 'a shaped pit (an L) lined, floor and walls', async () => {

	await fresh();
	const L = [ [ - 5, - 5 ], [ 5, - 5 ], [ 5, - 1 ], [ - 1, - 1 ], [ - 1, 5 ], [ - 5, 5 ] ];
	const params = { points: L, depth: 2, outline: 'floor', slopeBy: 'custom', slope: 1, poly: 'both', polyWeights: 'tires' };
	const i = await place( 'excavation', params );
	const sheet = await sheetOf( i );
	assert.ok( sheet.sheet, 'a sheet' );
	assert.equal( sheet.weights, 'poly tires' );
	await select( i );
	const text = ( await panelRows( 'Excavation' ) )[ 'poly lining' ].value;
	const readout = lining( text );
	const areas = await liningAreas( params, 'both' );
	for ( const part of [ 'floor', 'walls', 'anchor' ] ) assert.ok( near( readout[ part ] / areas[ part ], 1, 0.02 ), `${ part } ${ readout[ part ] } against ${ areas[ part ] }` );
	assert.match( text, /, \d+ tires\.$/ );
	assert.deepEqual( sheet.saved.poly, 'both' );
	assert.deepEqual( sheet.saved.polyWeights, 'tires' );
	await shot( 'pit-L-lined-tires', i, { distance: 22 } );
	assert.deepEqual( errors, [] );

} );
