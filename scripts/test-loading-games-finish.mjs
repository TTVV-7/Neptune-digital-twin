// npm run test:loading-games-finish: going straight into a city (cityLoad.finish, in city/index.html) lets
// whoever's playing finish their game first, in each of them, in a real browser: from the first tap,
// through the stretches with nothing to tap, and with no new game cut short. Only that page's own script
// and the games are served, so it takes about a minute; test:loading-games-ui has the whole page.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { after, before, describe, test } from 'node:test';

const require = createRequire( import.meta.url );
const read = path => readFileSync( new URL( path, import.meta.url ), 'utf8' );
const page = read( '../drive/city/index.html' );
const cover = page.match( /<script>\s*\/\/ The games played while a city is built[\s\S]*?<\/script>/ )[ 0 ];
const css = page.match( /^\s*#warmup .*$/gm ).join( '\n' );
const FILES = {
	'/city/': [ 'text/html', `<!doctype html><meta name="viewport" content="width=device-width"><style>body { margin: 0 } ${ css }</style><body>${ cover }</body>` ],
	'/city-warmup.html': [ 'text/html', read( '../drive/public/city-warmup.html' ) ],
	'/city-warmup.js': [ 'text/javascript', read( '../drive/public/city-warmup.js' ) ],
};
const GAMES = [ 'keepup', 'stack', 'balloons', 'lights', 'targets', 'park', 'odd', 'dodge', 'jump', 'gears' ];
const SCREENS = { computer: { viewport: { width: 1280, height: 760 } }, phone: { viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true } };

let server, browser, base;
before( async () => {

	server = createServer( ( req, res ) => {

		const file = FILES[ new URL( req.url, 'http://x' ).pathname ];
		res.writeHead( file ? 200 : 404, { 'Content-Type': file?.[ 0 ] ?? 'text/plain' } );
		res.end( file?.[ 1 ] );

	} );
	await new Promise( done => server.listen( 0, '127.0.0.1', done ) );
	base = `http://127.0.0.1:${ server.address().port }`;
	browser = await require( 'playwright' ).chromium.launch();

} );
after( async () => { await browser?.close(); server?.close(); } );

async function open( game, screen = 'computer' ) {

	const context = await browser.newContext( SCREENS[ screen ] );
	const tab = await context.newPage();
	await tab.goto( `${ base }/city/?warmup=frame&game=${ game }` );
	await tab.evaluate( () => { window.cityLoad.start( 'Testville' ); } );
	const frame = await ( await tab.waitForSelector( '#warmup iframe' ) ).contentFrame();
	await frame.waitForFunction( () => window.game?.look );
	return { tab, frame };

}

// A tap on the game's own screen, as a finger makes it.
const press = ( frame, x, y ) => frame.evaluate( ( [ x, y ] ) => { dispatchEvent( new PointerEvent( 'pointerdown', { clientX: x, clientY: y, cancelable: true } ) ); }, [ x, y ] );
const finish = tab => tab.evaluate( () => { window.in = false; Promise.resolve( window.cityLoad.finish() ).then( () => { window.in = true; } ); } );
const state = tab => tab.evaluate( () => ( { active: window.cityLoad.active, holding: window.cityLoad.holding, in: window.in } ) );
const WAITING = { active: true, holding: true, in: false };
const over = frame => frame.waitForFunction( () => window.game.look().over, null, { timeout: 15000, polling: 20 } );
const letIn = ( tab, timeout = 5000 ) => tab.waitForFunction( () => window.in && ! window.cityLoad.active && ! window.cityLoad.holding, null, { timeout } );

// Plays a game the right way until it's scored this much, or is told to stop.
const play = ( frame, score ) => frame.evaluate( score => new Promise( done => {

	const tap = ( x, y ) => dispatchEvent( new PointerEvent( 'pointerdown', { clientX: x, clientY: y, cancelable: true } ) );
	const next = () => {

		const { mode, streak, over, things, stack, lights, park, odd, dodge, jump, gears, here, hopes, lamp, cell } = window.game.look();
		if ( streak >= score || over ) return done( streak );
		if ( mode === 'stack' ) { if ( stack.block && Math.abs( stack.block.x - stack.floors.at( - 1 ).x ) < 12 ) tap( 30, 300 ); }
		else if ( mode === 'park' ) { if ( ! park.parked && Math.abs( park.x - park.bay.x ) < 5 ) tap( 30, 300 ); }
		else if ( mode === 'lights' ) { if ( lights.phase === 'tap' ) { const { x, y } = lamp( lights.order[ lights.at ] ); tap( x, y ); } }
		else if ( mode === 'odd' ) { const { x, y } = cell( odd.which ); tap( x, y ); }
		else if ( mode === 'dodge' ) { const row = dodge.rows.find( row => ! row.passed ), shut = lane => row.cars.some( car => car.lane === lane ); if ( row && shut( dodge.lane ) ) tap( [ 0, 1, 2 ].some( lane => lane < dodge.lane && ! shut( lane ) ) ? 1 : innerWidth - 1, 300 ); }
		else if ( mode === 'jump' ) { const block = jump.blocks.find( block => ! block.passed ); if ( block && ! jump.air && block.x - here < hopes * 1.1 ) tap( 30, 300 ); }
		else if ( mode === 'gears' ) { if ( Math.abs( gears.x - gears.zone.x ) < gears.zone.half * 0.6 ) tap( 30, 300 ); }
		else { const thing = things.find( thing => ! thing.down && ( mode === 'keepup' ? thing.vy > 0 && thing.y > innerHeight * 0.5 : thing.y < innerHeight * 0.85 ) ); if ( thing ) tap( thing.x, thing.y ); }
		setTimeout( next, 4 );

	};
	next();

} ), score );

// Ends the game being played, by the miss each has.
const miss = frame => frame.evaluate( () => new Promise( done => {

	const next = () => {

		const { mode, over, stack, lights, park, odd, lamp, cell } = window.game.look();
		if ( over ) return done();
		if ( mode === 'stack' ) { const under = stack.floors.at( - 1 ); if ( Math.abs( stack.block.x - under.x ) > under.w ) window.game.tap( 30, 300 ); }
		else if ( mode === 'park' ) { if ( ! park.parked && Math.abs( park.x - park.bay.x ) > park.bay.w ) window.game.tap( 30, 300 ); }
		else if ( mode === 'lights' ) { if ( lights.phase === 'tap' ) { const { x, y } = lamp( ( lights.order[ lights.at ] + 1 ) % 4 ); window.game.tap( x, y ); } }
		else if ( mode === 'odd' ) { const { x, y } = cell( odd.which ? 0 : 1 ); window.game.tap( x, y ); }
		setTimeout( next, 4 );

	};
	next();

} ) );

describe( 'going straight in', { concurrency: 4 }, () => {

	for ( const screen of Object.keys( SCREENS ) ) for ( const game of GAMES ) test( `${ game } on a ${ screen }: a game just begun is finished, then in`, async () => {

		const { tab, frame } = await open( game, screen );
		assert.ok( await play( frame, 1 ) >= 1 );
		await finish( tab );
		await tab.waitForTimeout( 300 );
		assert.deepEqual( await state( tab ), WAITING );
		await miss( frame );
		await over( frame );
		await tab.waitForTimeout( 200 );
		assert.deepEqual( await state( tab ), WAITING, 'how it went is seen first' );
		await letIn( tab );
		await tab.context().close();

	} );

	// (Each of these sits still between taps for longer than a few seconds.)
	for ( const game of [ 'stack', 'lights', 'park' ] ) test( `${ game }: thinking for six seconds is still playing`, async () => {

		const { tab, frame } = await open( game );
		await play( frame, 3 );
		await tab.waitForTimeout( 6000 );
		await finish( tab );
		await tab.waitForTimeout( 7000 );
		assert.deepEqual( await state( tab ), WAITING );
		await tab.context().close();

	} );

	test( 'a new game begun while the last one\'s score is up is finished too', async () => {

		const { tab, frame } = await open( 'stack' );
		await play( frame, 3 );
		await finish( tab );
		await miss( frame );
		await frame.waitForFunction( () => window.game.look().over?.age > 0.8, null, { polling: 20 } );
		await press( frame, 30, 300 );
		await tab.waitForTimeout( 2500 );
		assert.deepEqual( await state( tab ), WAITING );
		await miss( frame );
		await letIn( tab );
		await tab.context().close();

	} );

	test( 'the city ready while the score is up: seen, then in', async () => {

		const { tab, frame } = await open( 'stack' );
		await play( frame, 3 );
		await miss( frame );
		await finish( tab );
		await tab.waitForTimeout( 600 );
		assert.deepEqual( await state( tab ), WAITING );
		await letIn( tab );
		await tab.context().close();

	} );

	test( 'another game picked is finished too', async () => {

		const { tab, frame } = await open( 'keepup' );
		await play( frame, 3 );
		await finish( tab );
		const { next } = await frame.evaluate( () => ( { next: window.game.look().next } ) );
		await press( frame, next.x + 5, next.y + 5 );
		await tab.waitForTimeout( 2500 );
		assert.equal( await frame.evaluate( () => window.game.look().mode ), 'stack' );
		assert.deepEqual( await state( tab ), WAITING );
		await tab.context().close();

	} );

	test( 'the Enter button coming up under a finger that\'s playing isn\'t pressed by it', async () => {

		const { tab, frame } = await open( 'keepup' );
		await play( frame, 1 );
		await finish( tab );
		const button = await ( await tab.waitForSelector( '#enter', { state: 'attached' } ) ).boundingBox();
		await tab.mouse.click( button.x + button.width / 2, button.y + button.height / 2 );
		assert.deepEqual( await state( tab ), WAITING );
		// And a moment later it works.
		await tab.waitForTimeout( 1100 );
		if ( ( await state( tab ) ).active ) await tab.mouse.click( button.x + button.width / 2, button.y + button.height / 2 );
		await letIn( tab );
		await tab.context().close();

	} );

	test( 'no one playing: straight in', async () => {

		for ( const game of GAMES ) {

			const { tab } = await open( game );
			await finish( tab );
			await letIn( tab, 1000 );
			await tab.context().close();

		}

	} );

	test( 'left alone in the middle of a game: in after a while', async () => {

		const { tab, frame } = await open( 'park' );
		await play( frame, 1 );
		await finish( tab );
		await tab.waitForTimeout( 15000 );
		assert.deepEqual( await state( tab ), WAITING );
		await letIn( tab, 9000 );
		await tab.context().close();

	} );

	// (As phones have it: the game can't be seen into, so it's tapped and left to fall.)
	for ( const kind of [ 'worker', 'on the page' ] ) test( `the game ${ kind === 'worker' ? 'in a worker' : kind }: finished, then in`, async () => {

		const context = await browser.newContext( SCREENS.phone );
		const tab = await context.newPage();
		// (With no word of being Chromium, as Safari: the game's not in a frame.)
		await tab.addInitScript( () => Object.defineProperty( navigator, 'userAgentData', { value: undefined } ) );
		if ( kind !== 'worker' ) await tab.addInitScript( () => { delete HTMLCanvasElement.prototype.transferControlToOffscreen; } );
		await tab.goto( `${ base }/city/?warmup=1&game=keepup` );
		await tab.evaluate( () => { window.cityLoad.start( 'Testville' ); } );
		await tab.waitForTimeout( 500 );
		assert.equal( await tab.locator( '#warmup canvas' ).count(), 1 );
		await tab.touchscreen.tap( 20, 400 );
		await finish( tab );
		await tab.waitForTimeout( 150 );
		assert.deepEqual( await state( tab ), WAITING );
		await letIn( tab, 8000 );
		await context.close();

	} );

} );
