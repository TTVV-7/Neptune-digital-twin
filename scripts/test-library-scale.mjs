// npm run test:library-scale: every library item is the size the library lists for it, and the
// listed sizes of common items are real-world sizes.
//
// Three ways an item can come out the wrong size on the map, each caught here:
// 1. Drift: a model file is swapped or touched up (npm run touchup), its scale in
//    public/library/library.json is edited, or a builder in code changes, and the size listed in
//    library.json and in worker/drive/build-catalog.json (what MCP search_library tells Claude)
//    no longer matches what the editor draws. Every item is loaded in a real browser the way the
//    editor places it (models.js via library.js itemConfig) and measured, to 2% (3 cm on small
//    pieces), against the catalog.
// 2. A placed item saved by the MCP server ({ library: id, scale: 1 }, mcp.js configOf) has to
//    come back at the library's scale, not 1 (layout.js resolve).
// 3. A wrong listed size: a model added with a wrong --length or --scale (npm run add-asset) is
//    measured "correctly" at the wrong size, so drift can't see it. REAL_SIZES below holds
//    real-world ranges for common items. Ranges are for the item's box as drawn (mirrors, booms
//    and stairs included), compared longer side to longer side, so which way its front faces
//    doesn't matter. Containers are ISO 668; the rest are typical overall sizes for the class
//    named, from makers' spec sheets, kept wide enough for differences between makes.
//
// The map adds no scale of its own: Google's tiles are placed by ReorientationPlugin, a rigid
// turn and shift (world.js), and enuToLocal (geo.js) is metres for metres.
//
// Needs Playwright with Chromium for the browser part. TEST_VITE_PORT picks the port (5255).

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { ROOT, startVite } from './worker-harness.mjs';

const require = createRequire( import.meta.url );
const PORT = Number( process.env.TEST_VITE_PORT ) || 5255;

const LIBRARY = JSON.parse( readFileSync( join( ROOT, 'public', 'library', 'library.json' ), 'utf8' ) );
const CATALOG = JSON.parse( readFileSync( join( ROOT, 'worker', 'drive', 'build-catalog.json' ), 'utf8' ) );
const LISTED = new Map( CATALOG.items.map( item => [ item.id, item ] ) );

// [ id, [ long min, max ], [ short min, max ], [ height min, max ] ] in metres; long and short are
// the item's two sides on the ground, whichever its front is.
const REAL_SIZES = [
	// ISO 668 containers: 6.058 x 2.438 x 2.591 m and 12.192 x 2.438 x 2.896 m.
	[ 'container-20', [ 6.0, 6.15 ], [ 2.4, 2.5 ], [ 2.55, 2.65 ] ],
	[ 'container-40', [ 12.1, 12.3 ], [ 2.4, 2.5 ], [ 2.55, 2.65 ] ],
	[ 'container-40hc', [ 12.1, 12.3 ], [ 2.4, 2.5 ], [ 2.85, 2.95 ] ],
	// Cars and light trucks (mirrors included in the width).
	[ 'car-sedan', [ 4.5, 5.1 ], [ 1.75, 2.2 ], [ 1.35, 1.6 ] ],
	[ 'suv-compact-crossover', [ 4.3, 4.8 ], [ 1.8, 2.2 ], [ 1.5, 1.8 ] ],
	[ 'police-suv', [ 4.9, 5.4 ], [ 1.95, 2.35 ], [ 1.65, 1.95 ] ],
	[ 'pickup-truck', [ 5.2, 6.4 ], [ 1.95, 2.5 ], [ 1.8, 2.35 ] ],
	// A one-ton with a service body: Ford's F-250 regular cab long bed is 5.89 m by 2.69 m (mirrors
	// out) by 2.0 m.
	[ 'pickup-service-body', [ 5.6, 6.8 ], [ 2.0, 2.7 ], [ 1.85, 2.4 ] ],
	[ 'cargo-van', [ 5.3, 6.2 ], [ 2.0, 2.5 ], [ 1.95, 2.35 ] ],
	[ 'motorcycle-standard', [ 1.9, 2.3 ], [ 0.7, 1.0 ], [ 1.0, 1.35 ] ],
	// Buses and trucks.
	[ 'city-transit-bus', [ 11.9, 12.6 ], [ 2.55, 3.2 ], [ 3.0, 3.7 ] ],
	[ 'school-bus', [ 10.5, 12.5 ], [ 2.4, 3.0 ], [ 3.0, 3.4 ] ],
	[ 'box-truck-16ft', [ 6.3, 7.5 ], [ 2.3, 2.75 ], [ 2.9, 3.6 ] ],
	[ 'semi-tractor-t800', [ 7.0, 9.5 ], [ 2.4, 2.7 ], [ 3.3, 4.1 ] ],
	[ 'dry-van-trailer-45', [ 13.5, 14.3 ], [ 2.55, 3.05 ], [ 3.8, 4.3 ] ],
	[ 'flatbed-trailer', [ 14.4, 14.9 ], [ 2.55, 2.75 ], [ 1.3, 1.7 ] ],
	[ 'concrete-mixer-truck', [ 8.3, 10.0 ], [ 2.4, 2.75 ], [ 3.6, 4.1 ] ],
	[ 'dump-truck-tandem', [ 8.0, 9.6 ], [ 2.5, 3.0 ], [ 3.0, 3.6 ] ],
	[ 'tri-tri', [ 21.0, 23.0 ], [ 2.5, 2.75 ], [ 3.0, 3.6 ] ],
	// Heavy equipment (boom, bucket and blade in the box).
	[ 'excavator-20t', [ 9.0, 10.0 ], [ 2.8, 3.3 ], [ 2.9, 4.4 ] ],
	[ 'excavator-mini', [ 4.2, 5.0 ], [ 1.6, 1.8 ], [ 2.3, 2.6 ] ],
	[ 'excavator-midi-10t', [ 6.0, 7.2 ], [ 2.3, 2.65 ], [ 2.6, 3.2 ] ],
	[ 'skid-steer-loader', [ 3.0, 3.7 ], [ 1.55, 2.0 ], [ 1.9, 2.2 ] ],
	[ 'compact-track-loader', [ 3.4, 4.0 ], [ 1.7, 2.1 ], [ 2.0, 2.2 ] ],
	[ 'wheel-loader', [ 7.5, 8.8 ], [ 2.5, 3.0 ], [ 3.2, 3.6 ] ],
	[ 'crawler-dozer-d6', [ 5.0, 6.0 ], [ 3.2, 4.0 ], [ 2.9, 3.3 ] ],
	[ 'forklift-5000lb', [ 3.3, 3.8 ], [ 1.0, 1.3 ], [ 2.0, 2.3 ] ],
	[ 'scissor-lift-32ft', [ 2.3, 2.7 ], [ 1.1, 1.25 ], [ 2.1, 2.5 ] ],
	// Site pieces.
	[ 'jersey-barrier', [ 3.0, 3.1 ], [ 0.55, 0.65 ], [ 0.78, 0.86 ] ],
	[ 'fence-panel', [ 3.0, 3.4 ], [ 0.3, 0.8 ], [ 1.8, 1.95 ] ],
	[ 'office-trailer-10x40', [ 12.1, 12.5 ], [ 3.0, 6.0 ], [ 3.0, 3.8 ] ],
	// People.
	[ 'worker-standing', [ 0.3, 0.8 ], [ 0.25, 0.7 ], [ 1.65, 1.9 ] ],
	[ 'worker-vest-tool-belt', [ 0.3, 0.8 ], [ 0.25, 0.7 ], [ 1.65, 1.9 ] ],
	[ 'pedestrian-man-suit', [ 0.3, 0.8 ], [ 0.25, 0.7 ], [ 1.65, 1.9 ] ],
];

test( 'every model file in library.json is listed for the MCP server at the same size', () => {

	const wrong = [];
	for ( const item of LIBRARY ) {

		if ( item.category === 'Race' ) continue;
		const listed = LISTED.get( item.id );
		if ( ! listed ) wrong.push( `${ item.id }: not in build-catalog.json` );
		else if ( JSON.stringify( listed.dimensions ) !== JSON.stringify( item.dimensions ) ) wrong.push( `${ item.id }: library.json ${ JSON.stringify( item.dimensions ) }, catalog ${ JSON.stringify( listed.dimensions ) }` );

	}

	assert.deepEqual( wrong, [], 'Run npm run make-build-catalog after changing the library' );

} );

test( 'common items are listed at real-world sizes', () => {

	const wrong = [];
	for ( const [ id, long, short, height ] of REAL_SIZES ) {

		const item = LISTED.get( id );
		if ( ! item ) {

			wrong.push( `${ id }: not in the library` );
			continue;

		}

		const { length, width, height: h } = item.dimensions;
		const sides = { long: Math.max( length, width ), short: Math.min( length, width ), height: h };
		for ( const [ name, [ min, max ] ] of Object.entries( { long, short, height } ) ) {

			if ( sides[ name ] < min || sides[ name ] > max ) wrong.push( `${ id } ${ name } ${ sides[ name ] } m, real ${ min } to ${ max } m` );

		}

	}

	assert.deepEqual( wrong, [] );

} );

let browser;
let vite;
let page;
// What test 3 measured, by id, for test 4.
const drawn = {};

before( async () => {

	const { chromium } = require( 'playwright' );
	vite = await startVite( PORT );
	browser = await chromium.launch( { args: [ '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader' ] } );
	page = await browser.newPage();
	await page.route( '**/*', route => {

		const url = route.request().url();
		return url.startsWith( vite.base ) || url.startsWith( 'data:' ) || url.startsWith( 'blob:' ) ? route.continue() : route.abort();

	} );
	await page.goto( `${ vite.base }/?prompt` );
	await page.click( '#skip' );
	await page.waitForFunction( () => window.twin?.models && window.twin.layout && ! window.twin.layout.loading, null, { timeout: 120000 } );

} );

after( async () => {

	await browser?.close();
	vite?.stop();

} );

// Loads each item as the editor places it, measures what is drawn (every vertex, skinned meshes
// posed; a box round each part's own box would grow on turned parts) and takes it out again.
// Helpers given an empty box so they don't count in an item's size, as a tower crane's reach
// circle is (tower-crane.js), are left out, as Box3.setFromObject leaves them out in the editor. Heading 0 faces north, so length runs north-south (z), width east-west (x).
function measure( ids, asSaved = false ) {

	return page.evaluate( async ( { ids, asSaved } ) => {

		const { loadLibrary, itemConfig } = await import( '/src/library.js' );
		const { resolveItem } = await import( '/src/layout.js' );
		const { Box3, Vector3 } = await import( '/node_modules/three/build/three.module.js' );
		const { models } = window.twin;
		const library = await loadLibrary();
		const out = {};
		for ( const id of ids ) {

			const item = library.find( i => i.id === id );
			if ( ! item ) {

				out[ id ] = { error: 'not in the library' };
				continue;

			}

			// As the MCP server saves a placed item (mcp.js configOf).
			const config = asSaved
				? resolveItem( item.kind ? { name: item.name, kind: item.kind, params: { ...item.params }, east: 0, north: 0, up: 0, heading: 0, scale: 1 } : { name: item.name, library: item.id, east: 0, north: 0, up: 0, heading: 0, scale: 1 }, library )
				: itemConfig( item, { east: 0, north: 0, up: 0, heading: 0 } );
			try {

				const entry = await models.load( config );
				entry.pivot.updateMatrixWorld( true );
				const box = new Box3();
				const part = new Box3();
				entry.pivot.traverse( object => {

					const geometry = object.geometry;
					if ( ! geometry?.attributes?.position ) return;
					if ( geometry.boundingBox === null ) geometry.computeBoundingBox();
					if ( geometry.boundingBox.isEmpty() ) return;
					// (Its own vertices only: its children are visited in turn.)
					const children = object.children;
					object.children = [];
					box.union( part.makeEmpty().expandByObject( object, true ) );
					object.children = children;

				} );
				const size = box.getSize( new Vector3() );
				const middle = box.getCenter( new Vector3() );
				// The editor's own box round it (selection box, handles, snapping to the ground).
				const editor = new Box3().setFromObject( entry.pivot ).getSize( new Vector3() );
				out[ id ] = { length: size.z, width: size.x, height: size.y, base: box.min.y, east: - middle.x, north: middle.z, boxed: { length: editor.z, width: editor.x, height: editor.y }, pivot: !! config.pivot || !! config.kind };
				models.remove( entry );

			} catch ( err ) {

				out[ id ] = { error: String( err ) };

			}

		}

		return out;

	}, { ids, asSaved } );

}

function compare( measured ) {

	const wrong = [];
	for ( const [ id, size ] of Object.entries( measured ) ) {

		if ( size.error ) {

			wrong.push( `${ id }: ${ size.error }` );
			continue;

		}

		const listed = LISTED.get( id ).dimensions;
		for ( const side of [ 'length', 'width', 'height' ] ) {

			if ( Math.abs( size[ side ] - listed[ side ] ) > Math.max( 0.03, listed[ side ] * 0.02 ) ) wrong.push( `${ id } ${ side }: drawn ${ size[ side ].toFixed( 2 ) } m, listed ${ listed[ side ] } m` );

		}

	}

	return wrong;

}

test( 'every library item is drawn at its listed size', { timeout: 15 * 60 * 1000 }, async () => {

	const ids = CATALOG.items.map( item => item.id );
	for ( let i = 0; i < ids.length; i += 50 ) Object.assign( drawn, await measure( ids.slice( i, i + 50 ) ) );
	assert.deepEqual( compare( drawn ), [] );

} );

// Placed by its middle with its base on the ground (models.js recentring), so it neither floats
// nor sinks and stands where it's put, and the editor's box round it (its selection box, handles
// and snapping) is the size it's drawn: models.js boxes it part by part, and a part turned inside
// its model gets a box much bigger than itself unless baked (npm run bake-node-transforms). Not items placed by something else: a crane by the point it
// turns on (pivot), a tower crane by its mast (a kind).
test( 'every library item stands on the ground at the spot it is placed, boxed at its size', () => {

	assert.ok( Object.keys( drawn ).length, 'the size test measures them' );
	const wrong = [];
	for ( const [ id, size ] of Object.entries( drawn ) ) {

		if ( size.error || size.pivot ) continue;
		// (A skinned model's box comes from its bones' rest pose: up to 5 cm out.)
		if ( Math.abs( size.base ) > 0.05 ) wrong.push( `${ id }: base ${ size.base.toFixed( 2 ) } m off the ground` );
		const off = Math.hypot( size.east, size.north );
		if ( off > Math.max( 0.05, 0.02 * Math.max( size.length, size.width ) ) ) wrong.push( `${ id }: middle ${ off.toFixed( 2 ) } m from where it's placed` );
		for ( const side of [ 'length', 'width', 'height' ] ) {

			if ( Math.abs( size.boxed[ side ] - size[ side ] ) > Math.max( 0.05, size[ side ] * 0.03 ) ) wrong.push( `${ id } ${ side }: boxed ${ size.boxed[ side ].toFixed( 2 ) } m in the editor, drawn ${ size[ side ].toFixed( 2 ) } m (npm run bake-node-transforms)` );

		}

	}

	assert.deepEqual( wrong, [] );

} );

test( 'items placed by the MCP server come back at the library\'s scale', async () => {

	// A model file far from 1:1 (in centimetres, in inches, at 100x), one built in code and a kind.
	const ids = [ 'boom-lift-40ft', 'cargo-van', 'excavator-40t', 'pickup-service-body', 'container-20', 'tower-crane' ];
	assert.deepEqual( compare( await measure( ids.filter( id => LISTED.has( id ) ), true ) ), [] );

} );
