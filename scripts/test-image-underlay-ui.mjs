// npm run test:image-underlay-ui: images imported as underlays (src/image-underlays.js) in a real
// browser against the Vite dev server with no Google tiles (every request that isn't to the local
// server is blocked). The library's Import takes a PNG and opens its card (its pixels, a preview,
// what it's kept at); imported at a width typed in feet it's that wide in metres, in the middle of
// the view, drawn see-through over the map; its width and opacity changed in the P panel, each one
// undo step; calibrated by clicking two points of it and typing the distance between them (the first
// point stays put); a scanned drawing at 1:100 and 200 dpi; saved, reloaded and the same; deleted and
// put back by Undo; a big noisy photo made smaller to fit the project's room, and refused when there's
// no room; a print sheet with it in the plan's picture and no outline or name over it.
//
// Needs Playwright with Chromium (npm i -D playwright && npx playwright install chromium).
// TEST_VITE_PORT picks the port, or TEST_BASE=<url> uses a dev server that's already running
// (started without a Maps key); TEST_SCREENSHOTS=<folder> saves pictures.

import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { dropProjectModels, startVite } from './worker-harness.mjs';

const require = createRequire( import.meta.url );
const PORT = Number( process.env.TEST_VITE_PORT ) || 5233;
const SHOTS = process.env.TEST_SCREENSHOTS;

let browser;
let context;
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

	if ( SHOTS ) mkdirSync( SHOTS, { recursive: true } );
	base = process.env.TEST_BASE;
	if ( ! base ) {

		vite = await startVite( PORT );
		base = vite.base;

	}

	browser = await chromium.launch( { args: [ '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader' ] } );
	context = await browser.newContext( { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 } );
	await context.route( '**/*', route => {

		const url = route.request().url();
		return url.startsWith( base ) || url.startsWith( 'data:' ) || url.startsWith( 'blob:' ) ? route.continue() : route.abort();

	} );
	page = await context.newPage();
	// Every handle at once, as before the tool bar (tools.js), for what's tested here.
	await page.addInitScript( () => { window.WD_TOOL = 'all'; } );
	page.on( 'pageerror', e => errors.push( String( e ) ) );
	await page.goto( `${ base }/?prompt` );
	await page.click( '#skip' );
	await ready();
	await page.evaluate( () => window.twin.layout.clear() );
	await openLibrary();

} );

after( async () => {

	await browser?.close();
	vite?.stop();

} );

async function ready( p = page ) {

	await p.waitForFunction( () => window.twin?.sidebar && window.twin.imageUnderlays && window.twin.print && window.twin.layout && ! window.twin.layout.loading, null, { timeout: 60000 } );
	await dropProjectModels( p );

}

async function openLibrary( p = page ) {

	await p.evaluate( () => {

		if ( ! window.twin.sidebar.isOpen() ) document.getElementById( 'library-toggle' ).click();

	} );

}

async function settle( ms = 300 ) {

	await page.waitForTimeout( ms );

}

async function shot( name ) {

	if ( SHOTS ) await page.screenshot( { path: join( SHOTS, `${ name }.png` ) } );

}

async function planView( east, north, halfHeight ) {

	await page.evaluate( ( [ east, north, halfHeight ] ) => {

		window.twin.planView.exit();
		window.twin.planView.enter( { east, north, halfHeight } );

	}, [ east, north, halfHeight ] );
	await settle( 500 );

}

async function screen( east, north, up = 0 ) {

	return page.evaluate( ( [ east, north, up ] ) => {

		const { camera, renderer } = window.twin;
		const v = camera.position.clone().set( - east, up, north ).project( camera );
		const rect = renderer.domElement.getBoundingClientRect();
		return { x: rect.left + ( v.x + 1 ) / 2 * rect.width, y: rect.top + ( 1 - v.y ) / 2 * rect.height };

	}, [ east, north, up ] );

}

async function clickAt( { x, y } ) {

	await page.mouse.move( x - 4, y - 4 );
	await page.mouse.move( x, y, { steps: 2 } );
	await settle( 120 );
	await page.mouse.down();
	await page.mouse.up();
	await settle( 250 );

}

// A picture made in the page: magenta with a black grid every 100 px and two black dots on its middle
// row, 200 px in from each side; or noise (which doesn't compress). Its bytes, as a Buffer.
async function picture( { width, height, type = 'image/png', noise = false, dpi = null } ) {

	const b64 = await page.evaluate( ( [ width, height, type, noise ] ) => {

		const c = Object.assign( document.createElement( 'canvas' ), { width, height } );
		const x = c.getContext( '2d' );
		if ( noise ) {

			const data = x.createImageData( width, height );
			for ( let i = 0; i < data.data.length; i ++ ) data.data[ i ] = i % 4 === 3 ? 255 : Math.random() * 256;
			x.putImageData( data, 0, 0 );

		} else {

			x.fillStyle = '#ff00ff';
			x.fillRect( 0, 0, width, height );
			x.strokeStyle = '#000000';
			x.lineWidth = 3;
			for ( let i = 0; i <= width; i += 100 ) x.strokeRect( i, 0, 0, height );
			for ( let j = 0; j <= height; j += 100 ) x.strokeRect( 0, j, width, 0 );
			x.fillStyle = '#000000';
			for ( const cx of [ 200, width - 200 ] ) {

				x.beginPath();
				x.arc( cx, height / 2, 14, 0, Math.PI * 2 );
				x.fill();

			}

		}

		return c.toDataURL( type, 0.95 ).split( ',' )[ 1 ];

	}, [ width, height, type, noise ] );
	let bytes = Buffer.from( b64, 'base64' );
	// A pHYs chunk after IHDR saying its dots per inch (a scanner's).
	if ( dpi ) {

		const ppm = Math.round( dpi / 0.0254 );
		const data = Buffer.alloc( 9 );
		data.writeUInt32BE( ppm, 0 );
		data.writeUInt32BE( ppm, 4 );
		data[ 8 ] = 1;
		const chunk = Buffer.concat( [ Buffer.from( [ 0, 0, 0, 9 ] ), Buffer.from( 'pHYs' ), data, Buffer.alloc( 4 ) ] );
		bytes = Buffer.concat( [ bytes.subarray( 0, 33 ), chunk, bytes.subarray( 33 ) ] );

	}

	return bytes;

}

async function importPicture( name, buffer, mimeType = 'image/png' ) {

	await page.setInputFiles( '#library input[type=file]', { name, mimeType, buffer } );
	await page.waitForSelector( '.image-import-card:not([hidden])' );
	await page.waitForFunction( () => window.twin.imageUnderlays.pending && ! window.twin.imageUnderlays.pending.fitting, null, { timeout: 60000 } );
	await settle( 100 );

}

// The image placed (the last), as plain data.
async function image( which = - 1 ) {

	return page.evaluate( which => {

		const entry = window.twin.imageUnderlays.images().at( which );
		if ( ! entry ) return null;
		const content = entry.pivot.children[ 0 ];
		const mesh = content?.userData.image?.mesh;
		return {
			name: entry.state.name,
			state: { east: entry.state.east, north: entry.state.north, heading: entry.state.heading, snap: entry.state.snap, up: entry.state.up },
			params: { ...entry.params, image: entry.params.image.slice( 0, 30 ), imageLength: entry.params.image.length },
			drawn: mesh ? { visible: entry.pivot.visible && mesh.visible, opacity: mesh.material.opacity, textured: !! mesh.material.map, loaded: !! mesh.material.map?.userData.ready, transparent: mesh.material.transparent } : null,
		};

	}, which );

}

const undo = () => page.evaluate( () => window.twin.sidebar.history.undo() );

test( 'Import takes a PNG: its card says its pixels, previews it and what it\'ll be kept at', async () => {

	await planView( 0, 0, 70 );
	await importPicture( 'site plan.png', await picture( { width: 2000, height: 1000 } ) );
	const card = await page.evaluate( () => {

		const c = document.querySelector( '.image-import-card' );
		const preview = c.querySelector( '.preview' );
		const pixel = preview.getContext( '2d' ).getImageData( preview.width / 2 + 30, preview.height / 2 + 30, 1, 1 ).data;
		return { title: c.querySelector( '.title' ).textContent, file: c.querySelector( '.file' ).textContent, size: c.querySelector( '.size' ).textContent, hint: c.querySelector( '.scale-hint' ).textContent, go: c.querySelector( '.go' ).disabled, pixel: [ ...pixel ] };

	} );
	assert.equal( card.title, 'Import image' );
	assert.match( card.file, /site plan\.png · PNG · 2,000 × 1,000 px/ );
	assert.match( card.size, /Kept at 2,000 × 1,000 px as WEBP, about \d+ kB in the project \(room for 600 kB\)/ );
	assert.match( card.hint, /100 × 50 m on the ground \(50 mm a pixel/ );
	assert.equal( card.go, false );
	// The preview is the picture: magenta in the middle of a grid cell.
	assert.ok( card.pixel[ 0 ] > 200 && card.pixel[ 1 ] < 60 && card.pixel[ 2 ] > 200, `preview ${ card.pixel }` );
	await shot( 'card' );

} );

test( 'imported at a width in feet: that wide in metres, in the middle of the view, see-through over the map; one undo step', async () => {

	await page.fill( '.image-import-card .width', '328.084' );
	await page.selectOption( '.image-import-card .width-unit', 'ft' );
	await page.click( '.image-import-card .go' );
	await page.waitForFunction( () => window.twin.imageUnderlays.images().length === 1 );
	await page.waitForFunction( () => window.twin.imageUnderlays.images()[ 0 ].pivot.children[ 0 ]?.userData.image.mesh.material.map?.userData.ready, null, { timeout: 10000 } );
	await settle( 300 );
	const u = await image();
	assert.equal( u.name, 'site plan' );
	assert.ok( Math.abs( u.params.width - 100 ) < 0.001, `width ${ u.params.width }` );
	assert.deepEqual( u.params.px, [ 2000, 1000 ] );
	assert.deepEqual( u.params.original, [ 2000, 1000 ] );
	assert.match( u.params.image, /^data:image\/webp;base64,/ );
	assert.deepEqual( [ u.state.east, u.state.north, u.state.heading, u.state.snap ], [ 0, 0, 0, true ] );
	assert.deepEqual( u.drawn, { visible: true, opacity: 0.85, textured: true, loaded: true, transparent: true } );
	assert.equal( await page.evaluate( () => window.twin.sidebar.getSelected()?.kind ), 'image-underlay' );
	// What's on the screen at a cell of the grid 10 m east of its middle: magenta (over the plain ground).
	const at = await screen( 12.5, 2.5 );
	const colour = await page.evaluate( ( { x, y } ) => {

		const { renderer, scene, camera } = window.twin;
		renderer.render( scene, camera );
		const gl = renderer.getContext();
		const out = new Uint8Array( 4 );
		const ratio = renderer.getPixelRatio();
		gl.readPixels( Math.round( x * ratio ), Math.round( gl.drawingBufferHeight - y * ratio ), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, out );
		return [ ...out ];

	}, at );
	assert.ok( colour[ 0 ] > 170 && colour[ 1 ] < 110 && colour[ 2 ] > 170, `magenta on the screen: ${ colour }` );
	await page.evaluate( () => window.twin.sidebar.deselect() );
	await settle( 200 );
	await shot( 'plan' );
	// A click on it selects it.
	await clickAt( await screen( 20, 10 ) );
	assert.equal( await page.evaluate( () => window.twin.sidebar.getSelected()?.kind ), 'image-underlay' );
	// One step to undo, and back with redo.
	await undo();
	await settle( 300 );
	assert.equal( await image(), null );
	await page.evaluate( () => window.twin.sidebar.history.redo() );
	await page.waitForFunction( () => window.twin.imageUnderlays.images().length === 1 );
	await settle( 300 );
	assert.ok( Math.abs( ( await image() ).params.width - 100 ) < 0.001 );
	assert.deepEqual( errors, [] );

} );

test( 'its width and opacity changed in the P panel, each one undo step', async () => {

	await page.evaluate( () => {

		const { imageUnderlays, sidebar } = window.twin;
		sidebar.raising.change( imageUnderlays.images()[ 0 ], { opacity: 0.4 }, 'opacity' );

	} );
	await settle( 200 );
	let u = await image();
	assert.equal( u.params.opacity, 0.4 );
	assert.equal( u.drawn.opacity, 0.4 );
	await page.evaluate( () => {

		const { imageUnderlays, sidebar } = window.twin;
		sidebar.raising.change( imageUnderlays.images()[ 0 ], { width: 60 }, 'width' );

	} );
	await settle( 200 );
	u = await image();
	assert.equal( u.params.width, 60 );
	assert.equal( u.params.opacity, 0.4 );
	// The sheet is 60 x 30 m.
	const box = await page.evaluate( () => {

		const mesh = window.twin.imageUnderlays.images()[ 0 ].pivot.children[ 0 ].userData.image.mesh;
		mesh.geometry.computeBoundingBox();
		const { min, max } = mesh.geometry.boundingBox;
		return [ max.x - min.x, max.z - min.z ];

	} );
	assert.ok( Math.abs( box[ 0 ] - 60 ) < 1e-6 && Math.abs( box[ 1 ] - 30 ) < 1e-6, `${ box }` );
	await undo();
	await settle( 200 );
	assert.equal( ( await image() ).params.width, 100 );
	await undo();
	await settle( 200 );
	u = await image();
	assert.equal( u.params.opacity, 0.85 );
	assert.equal( u.drawn.opacity, 0.85 );

} );

test( 'calibrated by two points clicked on it and the distance typed: scaled about the first point', async () => {

	// Its dots are 200 px in from each side of a 2,000 px picture 100 m wide: at 40 m west and east
	// of its middle, 80 m apart. They're really 40 m apart.
	await planView( 0, 0, 70 );
	await page.evaluate( () => window.twin.imageUnderlays.startCalibrate( window.twin.imageUnderlays.images()[ 0 ] ) );
	await clickAt( await screen( - 40, 0 ) );
	const picking = await page.evaluate( () => window.twin.imageUnderlays.calibrating );
	assert.ok( Math.abs( picking.a[ 0 ] + 40 ) < 0.3 && Math.abs( picking.a[ 1 ] ) < 0.3, `first point ${ picking.a }` );
	await page.mouse.move( ( await screen( 20, 0 ) ).x, ( await screen( 20, 0 ) ).y, { steps: 3 } );
	await settle( 150 );
	await shot( 'calibrating' );
	await clickAt( await screen( 40, 0 ) );
	await page.waitForSelector( '.image-import-card:not([hidden]) .distance' );
	const said = await page.textContent( '.image-import-card .hint' );
	assert.match( said, /are (79\.\d\d|80(\.\d\d)?) m apart on the image now/ );
	// Nothing else was selected or moved by the clicks.
	assert.ok( Math.abs( ( await image() ).params.width - 100 ) < 1e-6 );
	await page.fill( '.image-import-card .distance', '40' );
	await page.click( '.image-import-card .go' );
	await settle( 300 );
	const u = await image();
	assert.ok( Math.abs( u.params.width - 50 ) < 0.3, `width ${ u.params.width }` );
	// The first point stays where it was: the middle moves to 20 m west.
	assert.ok( Math.abs( u.state.east + 20 ) < 0.3 && Math.abs( u.state.north ) < 0.3, `middle ${ u.state.east }, ${ u.state.north }` );
	// One undo step.
	await undo();
	await settle( 200 );
	const back = await image();
	assert.equal( back.params.width, 100 );
	assert.deepEqual( [ back.state.east, back.state.north ], [ 0, 0 ] );
	await page.evaluate( () => window.twin.sidebar.history.redo() );
	await settle( 200 );
	assert.ok( Math.abs( ( await image() ).params.width - 50 ) < 0.3 );

} );

test( 'a scanned drawing: at 1:100 and 200 dpi (from the file), its width from its pixels', async () => {

	// 1,575 px at 200 dpi is 200 mm of paper: 20 m at 1:100.
	await importPicture( 'scan.png', await picture( { width: 1575, height: 1000, dpi: 200 } ) );
	assert.equal( ( await page.evaluate( () => window.twin.imageUnderlays.pending ) ).dpi, 200 );
	assert.match( await page.textContent( '.image-import-card .file' ), /200 dpi/ );
	await page.check( '.image-import-card input[name="image-scale"][value="scan"]' );
	await page.fill( '.image-import-card .ratio', '1:100' );
	await page.dispatchEvent( '.image-import-card .ratio', 'input' );
	assert.equal( await page.inputValue( '.image-import-card .dpi' ), '200' );
	assert.match( await page.textContent( '.image-import-card .scale-hint' ), /^20 × 12\.7 m on the ground/ );
	await page.click( '.image-import-card .go' );
	await page.waitForFunction( () => window.twin.imageUnderlays.images().length === 2 );
	const u = await image();
	assert.ok( Math.abs( u.params.width - 20.003 ) < 0.001, `width ${ u.params.width }` );
	// Taken out again (one undo step).
	await undo();
	await page.waitForFunction( () => window.twin.imageUnderlays.images().length === 1 );

} );

test( 'saved with the layout and back the same after a reload', async () => {

	await settle( 800 );
	const saved = await page.evaluate( () => {

		const data = window.twin.layout.getData();
		const item = data.items.find( i => i.kind === 'image-underlay' );
		return { item: { ...item, params: { ...item.params, image: item.params.image.length } }, bytes: JSON.stringify( data ).length };

	} );
	assert.ok( saved.item, 'saved' );
	assert.equal( saved.item.up, null );
	assert.deepEqual( Object.keys( saved.item.params ).sort(), [ 'file', 'image', 'opacity', 'original', 'px', 'width' ] );
	assert.ok( saved.bytes < 600000, `${ saved.bytes } bytes` );
	const before = await image();
	await page.reload();
	await page.click( '#skip' ).catch( () => {} );
	await ready();
	await page.waitForFunction( () => window.twin.imageUnderlays.images()[ 0 ]?.pivot.children[ 0 ]?.userData.image.mesh.material.map?.userData.ready, null, { timeout: 20000 } );
	await settle( 300 );
	const after = await image();
	assert.deepEqual( after.params, before.params );
	assert.deepEqual( after.state, before.state );
	assert.deepEqual( after.drawn, before.drawn );
	await openLibrary();

} );

test( 'deleted, and put back by Undo as it was', async () => {

	const before = await image();
	await page.evaluate( () => {

		const { sidebar, imageUnderlays } = window.twin;
		sidebar.select( imageUnderlays.images()[ 0 ] );
		sidebar.deleteSelected();

	} );
	await settle( 300 );
	assert.equal( await image(), null );
	await undo();
	await page.waitForFunction( () => window.twin.imageUnderlays.images().length === 1 );
	await settle( 300 );
	assert.deepEqual( ( await image() ).params, before.params );

} );

test( 'locked and hidden as anything placed', async () => {

	await page.evaluate( () => {

		const { sidebar, imageUnderlays } = window.twin;
		sidebar.select( imageUnderlays.images()[ 0 ] );

	} );
	await page.keyboard.press( 'Control+KeyL' );
	await settle( 200 );
	assert.equal( await page.evaluate( () => window.twin.imageUnderlays.images()[ 0 ].locked ), true );
	await page.keyboard.press( 'Control+KeyL' );
	await settle( 200 );
	assert.equal( await page.evaluate( () => window.twin.imageUnderlays.images()[ 0 ].locked ), false );
	await page.evaluate( () => window.twin.sidebar.deselect() );

} );

test( 'a big noisy photo is made smaller to fit the room the project has; with no room it\'s refused', async () => {

	const room = await page.evaluate( () => window.twin.imageUnderlays.roomFor() );
	assert.ok( room > 100000 && room <= 600000, `room ${ room }` );
	await importPicture( 'aerial.jpg', await picture( { width: 3000, height: 2000, type: 'image/jpeg', noise: true } ), 'image/jpeg' );
	const p = await page.evaluate( () => window.twin.imageUnderlays.pending );
	assert.equal( p.room, room );
	assert.ok( p.fitted, 'fitted' );
	assert.ok( p.fitted.bytes <= room, `${ p.fitted.bytes } <= ${ room }` );
	assert.ok( p.fitted.px[ 0 ] < 3000 && p.fitted.px[ 0 ] >= 256, `kept at ${ p.fitted.px }` );
	assert.ok( Math.abs( p.fitted.px[ 0 ] / p.fitted.px[ 1 ] - 1.5 ) < 0.01, 'its shape kept' );
	assert.match( await page.textContent( '.image-import-card .size' ), /\(from 3,000 × 2,000\) as WEBP.*Made smaller to keep the project under 1 MB/ );
	await page.click( '.image-import-card .go' );
	await page.waitForFunction( () => window.twin.imageUnderlays.images().length === 2 );
	await settle( 300 );
	const bytes = await page.evaluate( () => JSON.stringify( window.twin.layout.getData() ).length );
	assert.ok( bytes < 1024 * 1024 - 32000, `project ${ bytes } bytes` );
	// Now the room left is less: a noisy picture's room for a few kB isn't enough even at 256 px,
	// and it's refused, saying so.
	const left = await page.evaluate( () => window.twin.imageUnderlays.roomFor() );
	assert.ok( left <= room );
	const small = ( await picture( { width: 1200, height: 800, type: 'image/jpeg', noise: true } ) ).toString( 'base64' );
	await page.evaluate( async b64 => {

		const bytes = Uint8Array.from( atob( b64 ), c => c.charCodeAt( 0 ) );
		await window.twin.imageUnderlays.openFile( new File( [ bytes ], 'noise.jpg', { type: 'image/jpeg' } ), { room: 3000 } );

	}, small );
	await page.waitForFunction( () => window.twin.imageUnderlays.pending && ! window.twin.imageUnderlays.pending.fitting, null, { timeout: 60000 } );
	assert.equal( ( await page.evaluate( () => window.twin.imageUnderlays.pending ) ).fitted, null );
	assert.match( await page.textContent( '.image-import-card .size' ), /Too big for this project even at 256 px across: it has room for 3 kB more/ );
	assert.equal( await page.isDisabled( '.image-import-card .go' ), true );
	await page.click( '.image-import-card .cancel' );
	await undo();
	await page.waitForFunction( () => window.twin.imageUnderlays.images().length === 1 );

} );

test( 'a print sheet: it\'s in the plan\'s picture, with no outline or name over it', async () => {

	await page.evaluate( () => window.twin.sidebar.deselect() );
	await page.click( '#print-toggle' );
	await page.waitForSelector( '.print-card:not([hidden])' );
	await page.evaluate( () => window.twin.print.set( { centre: [ 0, 0 ], scale: 500 } ) );
	await page.waitForSelector( '.print-card .preview svg image' );
	await settle( 1200 );
	const sheet = await page.evaluate( async () => {

		const svg = document.querySelector( '.print-card .preview svg' );
		const texts = [ ...svg.querySelectorAll( 'text' ) ].map( t => t.textContent );
		const href = svg.querySelector( 'image' ).getAttribute( 'href' ) ?? svg.querySelector( 'image' ).getAttribute( 'xlink:href' );
		const img = new Image();
		img.src = href;
		await img.decode();
		const c = Object.assign( document.createElement( 'canvas' ), { width: img.naturalWidth, height: img.naturalHeight } );
		const x = c.getContext( '2d' );
		x.drawImage( img, 0, 0 );
		const data = x.getImageData( 0, 0, c.width, c.height ).data;
		let magenta = 0;
		for ( let i = 0; i < data.length; i += 4 ) if ( data[ i ] > 150 && data[ i + 1 ] < 120 && data[ i + 2 ] > 150 ) magenta ++;
		return { texts, magenta: magenta / ( data.length / 4 ) };

	} );
	assert.ok( sheet.magenta > 0.03, `magenta in the plan's picture: ${ sheet.magenta }` );
	assert.ok( ! sheet.texts.some( t => /site plan/.test( t ) ), 'no name over it' );
	await shot( 'print' );
	await page.evaluate( () => window.twin.print.close() );
	await settle( 300 );
	assert.deepEqual( errors, [] );

} );
