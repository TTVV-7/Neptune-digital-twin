// node --test scripts/test-drive-play-links-ui.mjs: the mini games' short addresses in the real page
// on the dev server (src/drive-app/play-links.js, drive/site/play-pages.js): worlddrive.app/mars-tycoon
// and the rest open the game's world and drop in at its spot by themselves, Mars Tycoon goes up into
// the colony's overhead view, and a ?ref= tag stays in the address for the play stats.

import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { after, before, describe, test } from 'node:test';
import { startVite } from './worker-harness.mjs';

const require = createRequire( import.meta.url );
const { chromium } = require( 'playwright' );
const PORT = 5601, BASE = `http://127.0.0.1:${ PORT }`;
let vite, browser;

before( async () => {

	vite = await startVite( PORT, {}, 'vite.drive.config.js' );
	browser = await chromium.launch( { args: [ '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader' ] } );

} );

after( async () => {

	await browser?.close();
	vite?.stop();

} );

async function open( path ) {

	const context = await browser.newContext( { viewport: { width: 1280, height: 720 } } );
	await context.addInitScript( () => {

		localStorage.setItem( 'world-drive.vehicle', 'go-kart' );
		localStorage.setItem( 'world-drive.pads', 'off' );
		localStorage.setItem( 'world-drive.mars-weather', 'off' );

	} );
	const page = await context.newPage();
	const errors = [];
	page.on( 'pageerror', e => errors.push( e.message ) );
	await page.route( /^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort() );
	await page.goto( BASE + path );
	return { page, context, errors };

}

describe( 'a mini game\'s short address', { timeout: 15 * 60000 }, () => {

	for ( const [ path, world, spot ] of [ [ '/mars-tycoon?ref=reel-test', 'mars', 'mars-colony' ], [ '/moon-base/?ref=reel-test', 'moon', 'moon-base' ], [ '/ceres-ball?ref=reel-test', 'ceres', 'ceres-occator' ] ] ) {

		test( `${ path }: ${ world }, dropped in at ${ spot } by itself, the ref tag kept`, async () => {

			const { page, context, errors } = await open( path );
			try {

				await page.waitForFunction( () => !! window.drive, null, { timeout: 120000 } );
				const url = new URL( page.url() );
				assert.equal( url.pathname, '/' );
				assert.equal( url.searchParams.get( 'ref' ), 'reel-test' );
				await page.waitForFunction( ( [ world, spot ] ) => window.drive.world === world && window.drive.mode === 'driving' && window.drive.place?.id === spot, [ world, spot ], { timeout: 400000 } );
				const now = new URL( page.url() );
				assert.equal( now.searchParams.get( 'play' ), null, '?play= is taken out once used, so a reload is a plain one' );
				assert.equal( now.searchParams.get( 'ref' ), 'reel-test' );
				if ( world === 'mars' ) await page.waitForFunction( () => window.drive.colonyView?.isOpen, null, { timeout: 300000 } );
				assert.deepEqual( errors, [] );

			} finally {

				await context.close();

			}

		} );

	}

} );
