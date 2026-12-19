// Screenshots of a Mars colony late in the game (chapters 3 to 5: research, land, outposts, the
// spaceport and terraforming) in the browser-only test colony (?coins=, colony.js's testing), on a
// desktop and a phone: node scripts/shots-colony-late.mjs <folder>. TERRA=n sets the shared
// terraforming meter (150000: a pink sky; 2600000: Green Mars).
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { startVite } from './worker-harness.mjs';
import { pickWorld } from './worlds-ui.mjs';
import { ICE, onHQ } from '../src/drive-app/colony-rules.js';
const require = createRequire( import.meta.url );
const { chromium, devices } = require( 'playwright' );
const OUT = process.argv[ 2 ] || 'shots';
const TERRA = Number( process.env.TERRA ?? 150000 );
mkdirSync( OUT, { recursive: true } );
const PORT = 5597, BASE = `http://127.0.0.1:${ PORT }`;
const vite = await startVite( PORT, {}, 'vite.drive.config.js' );
const browser = await chromium.launch( { args: [ '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader' ] } );
const now = Date.now();
// A Capital of Mars: all the land, every kind of building, both outposts and a cargo run on its way.
const places = [];
const ice = new Set( ICE.map( ( [ x, y ] ) => `${ x },${ y }` ) );
const plan = [ 'reactor', 'solar', 'solar', 'habitat', 'habitat', 'greenhouse', 'electrolyser', 'smelter', 'silo', 'lab', 'methane', 'hauler', 'digger', 'depot', 'habitat', 'solar' ];
let k = 0;
for ( let y = 12; y >= - 3; y -- ) for ( let x = - 3; x <= 12; x ++ ) {
	if ( onHQ( x, y ) || ( x + y ) % 5 === 0 ) continue;
	if ( ice.has( `${ x },${ y }` ) ) places.push( { k: 'drill', x, y } );
	else if ( x === 6 && y === 7 ) places.push( { k: 'spaceport', x, y } );
	else if ( ( x === 2 && y === 2 ) || ( x === 8 && y === 10 ) ) places.push( { k: 'terraformer', x, y } );
	else places.push( { k: plan[ k ++ % plan.length ], x, y } );
}
const colony = {
	at: now, trip: now - 3600000, spent: 91000, rocks: {}, people: 140, filled: [], orders: 40,
	stock: { cash: 48200, steel: 3900, ore: 2100, water: 3300, oxygen: 1800, food: 1500, fuel: 760, metals: 420, science: 340, terra: 860 },
	places, techs: [ 'drills', 'truck', 'shields', 'sabatier', 'hydroponics', 'furnaces', 'robots', 'stacked', 'breeders', 'rovers', 'atmosphere' ], land: 3,
	outposts: { polar: { mk: 2, stock: { water: 1240 } }, canyon: { mk: 1, stock: { ore: 640, metals: 55 } } },
	cargo: [ { from: 'polar', load: { water: 800 }, due: now + 70 * 60000 } ], exported: 500, terraformed: 12000,
};
const shot = async ( page, name ) => {
	await page.waitForTimeout( 1200 );
	await page.screenshot( { path: join( OUT, name ) } );
	console.log( 'shot', name );
};
async function into( context ) {
	await context.addInitScript( ( { colony, terra } ) => {
		localStorage.setItem( 'world-drive.vehicle', 'go-kart' );
		localStorage.setItem( 'world-drive.pads', 'off' );
		localStorage.setItem( 'world-drive.mars-weather', 'off' );
		localStorage.setItem( 'world-drive.colony-test', JSON.stringify( colony ) );
		localStorage.setItem( 'world-drive.colony-test-terra', String( terra ) );
	}, { colony, terra: TERRA } );
	const page = await context.newPage();
	page.on( 'pageerror', e => console.log( 'pageerror', e.message ) );
	page.on( 'console', m => m.type() === 'error' && console.log( 'console', m.text().slice( 0, 200 ) ) );
	await page.route( /^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort() );
	await page.goto( BASE + '/?coins=8000' );
	await page.waitForFunction( () => window.drive?.mode === 'globe', null, { timeout: 60000 } );
	await pickWorld( page, 'mars' );
	await page.waitForFunction( () => window.drive.world === 'mars', null, { timeout: 90000 } );
	await page.waitForFunction( () => ! window.drive.globe.flight, null, { timeout: 60000 } );
	await page.evaluate( () => window.drive.goToColony( 'colony' ) );
	await page.waitForFunction( () => window.drive.colonyView?.isOpen, null, { timeout: 300000 } );
	await page.waitForTimeout( 9000 );
	return page;
}
try {
	// The desktop (PHONE=1 skips it).
	let context, page;
	if ( ! process.env.PHONE ) {
	context = await browser.newContext( { viewport: { width: 1280, height: 720 } } );
	page = await into( context );
	await page.evaluate( () => Object.assign( window.drive.colonyView.view, { aim: 260, pitch: 42, heading: 20 } ) );
	await page.waitForTimeout( 5000 );
	await shot( page, 'late-1-overhead.png' );
	await page.evaluate( () => Object.assign( window.drive.colonyView.view, { east: 0, north: 10, aim: 80, pitch: 22, heading: 200 } ) );
	await page.waitForTimeout( 5000 );
	await shot( page, 'late-2-low.png' );
	await page.evaluate( () => Object.assign( window.drive.colonyView.view, { east: 30, north: 30, aim: 45, pitch: 18, heading: 160 } ) );
	await page.waitForTimeout( 5000 );
	await shot( page, 'late-3-spaceport.png' );
	await page.evaluate( () => Object.assign( window.drive.colonyView.view, { east: 0, north: 0, aim: 220, pitch: 45, heading: 20 } ) );
	await page.locator( '#colony-view .cv-grow' ).click();
	await page.waitForTimeout( 1500 );
	await shot( page, 'late-4-grow.png' );
	await page.locator( '#colony-view .cv-info' ).evaluate( node => node.scrollTop = node.scrollHeight );
	await shot( page, 'late-5-grow-end.png' );
	await page.locator( '#colony-view .cv-grow' ).click();
	await page.locator( '#colony-view .cv-plan' ).click();
	await page.waitForTimeout( 1500 );
	await shot( page, 'late-6-planner.png' );
	await context.close();
	}
	// A phone.
	context = await browser.newContext( { ...devices[ 'iPhone 13' ], deviceScaleFactor: 2 } );
	page = await into( context );
	await page.evaluate( () => Object.assign( window.drive.colonyView.view, { aim: 260, pitch: 45, heading: 20 } ) );
	await page.waitForTimeout( 5000 );
	await shot( page, 'phone-1-overhead.png' );
	await page.locator( '#colony-view .cv-grow' ).click();
	await page.waitForTimeout( 1500 );
	await shot( page, 'phone-2-grow.png' );
	await page.locator( '#colony-view .cv-grow' ).click();
	await page.locator( '#colony-view .cv-kind' ).first().click();
	await page.waitForTimeout( 800 );
	await shot( page, 'phone-3-picked.png' );
	await page.locator( '#colony-view .cv-plan' ).click();
	await page.waitForTimeout( 1500 );
	await shot( page, 'phone-4-planner.png' );
	await context.close();
} finally {
	await browser.close();
	vite.stop();
}
