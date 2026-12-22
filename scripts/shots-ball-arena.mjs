// Playtest of the ball arena on Ceres (ball-roll.js, ball-arena.js) for the PR:
// node scripts/shots-ball-arena.mjs <folder> [ride] [phone]
// Drops in on Ceres (the car starts in the arena at the kickoff), drives into the ball, drives up a
// side wall, an end wall and into a corner, up onto the ceiling, jumps and dodges, scores, then goes
// out by Exit arena, drives into the arena's outside wall, and back in by Enter arena; logging the
// car's place and the ball's at each step, with screenshots. Keys are held for a number of frames:
// SwiftShader runs a few frames a second, and each frame is at most 0.1 s of the game.
// SPOT=<a Ceres spot's name> for another drop-in; PORT=.
// MATCH=1: the match against the rival instead (the countdown, the cars held, goals for each
// side, next goal wins, the result, the Rival switch); without it the rival's off (free play).
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { startVite } from './worker-harness.mjs';
import { pickWorld } from './worlds-ui.mjs';
import { ARENA, CAR, LINE, depth } from '../src/drive-app/ball-arena.js';
const require = createRequire( import.meta.url );
const { chromium } = require( 'playwright' );
const OUT = process.argv[ 2 ] || 'shots';
const RIDE = process.argv[ 3 ] || 'go-kart';
const PHONE = process.argv[ 4 ] === 'phone';
const SPOT = process.env.SPOT || 'Cerealia Facula';
const MATCH = !! process.env.MATCH;
mkdirSync( OUT, { recursive: true } );
const PORT = process.env.PORT ? + process.env.PORT : ( PHONE ? 5598 : 5596 ) + ( process.env.MATCH ? 4 : 0 ), BASE = `http://127.0.0.1:${ PORT }`;
const vite = await startVite( PORT, {}, 'vite.drive.config.js' );
const browser = await chromium.launch( { args: [ '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader' ] } );
const log = [];
const problems = [];
const say = ( ...words ) => {
	const line = words.map( w => typeof w === 'string' ? w : JSON.stringify( w ) ).join( ' ' );
	console.log( line );
	log.push( line );
};
const check = ( ok, what ) => {
	say( ok ? '  ok:' : '  PROBLEM:', what );
	if ( ! ok ) problems.push( what );
};
const round = v => v.map( x => + x.toFixed( 1 ) );
const state = async page => {
	const s = await page.evaluate( () => ( { ...window.drive.ballRoll.state, driver: { inArena: window.drive.driver.inArena, east: window.drive.driver.east, north: window.drive.driver.north, grounded: window.drive.driver.grounded, speed: window.drive.driver.speed } } ) );
	return s;
};
const carLine = s => s.car ? { p: round( s.car.p ), up: round( s.car.u ), grounded: s.car.grounded, speed: + Math.hypot( ...s.car.v ).toFixed( 1 ), depth: + depth( s.car.p ).toFixed( 2 ) } : null;
// `n` frames of the game.
const frames = ( page, n ) => page.evaluate( n => new Promise( done => {
	let left = n;
	const frame = () => ( -- left <= 0 ? done() : requestAnimationFrame( frame ) );
	requestAnimationFrame( frame );
} ), n );
// Keys held for `n` frames, the car's lowest depth into the arena watched (never out, never stuck).
const hold = async ( page, keys, n ) => {
	for ( const key of keys ) await page.keyboard.down( key );
	const worst = await page.evaluate( n => new Promise( done => {
		let left = n;
		let least = Infinity;
		const frame = () => {
			const s = window.drive.ballRoll.state;
			if ( s.car && s.inside ) least = Math.min( least, s.carDepth );
			if ( -- left <= 0 ) return done( least );
			requestAnimationFrame( frame );
		};
		requestAnimationFrame( frame );
	} ), n );
	for ( const key of keys ) await page.keyboard.up( key );
	return worst;
};
// Where the car is on the screen (-1..1 across and up; in the picture when both are within 1).
const onScreen = page => page.evaluate( () => {
	const { camera, entry } = window.drive.driver;
	camera.updateMatrixWorld();
	const at = entry.pivot.getWorldPosition( camera.position.clone() ).project( camera );
	return { x: + at.x.toFixed( 2 ), y: + at.y.toFixed( 2 ), ahead: at.z < 1 };
} );
const inView = at => at.ahead && Math.abs( at.x ) < 0.9 && Math.abs( at.y ) < 0.9;
const place = ( page, what ) => page.evaluate( what => window.drive.ballRoll.place( what ), what );
run: try {
	const context = await browser.newContext( PHONE ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true } : { viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 } );
	await context.addInitScript( ( [ ride, match ] ) => {
		if ( ! localStorage.getItem( 'world-drive.ball-rival' ) ) localStorage.setItem( 'world-drive.ball-rival', match ? 'on' : 'off' );
		localStorage.setItem( 'world-drive.vehicle', ride );
		localStorage.setItem( 'world-drive.pads', 'off' );
		localStorage.setItem( 'world-drive.tricks', 'on' );
	}, [ RIDE, MATCH ] );
	const page = await context.newPage();
	page.on( 'pageerror', e => {
		say( 'pageerror', e.message );
		problems.push( 'pageerror ' + e.message );
	} );
	await page.route( /^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort() );
	await page.goto( BASE + '/' );
	await page.waitForFunction( () => window.drive?.mode === 'globe', null, { timeout: 60000 } );
	await pickWorld( page, 'ceres' );
	await page.waitForFunction( () => window.drive?.world === 'ceres', null, { timeout: 90000 } );
	await page.waitForFunction( () => window.drive?.globe && ! window.drive.globe.flight, null, { timeout: 60000 } );
	await page.locator( '#globe-ui .spots button', { hasText: SPOT } ).first().click();
	await page.waitForFunction( () => window.drive?.globe && ! window.drive.globe.flight, null, { timeout: 60000 } );
	await page.locator( '.pin-card .go' ).click();
	await page.waitForFunction( () => window.drive.mode === 'driving', null, { timeout: 240000 } );
	// (The match's first moments, before anything else: its countdown is 3 s of the game.)
	await page.waitForFunction( () => window.drive.ballRoll.state.inside, null, { timeout: 150000, polling: 'raf' } );
	const first = MATCH ? await page.evaluate( () => {
		const box = q => {
			const el = document.querySelector( q );
			if ( ! el || el.hidden ) return null;
			const r = el.getBoundingClientRect();
			return { left: Math.round( r.left ), right: Math.round( r.right ), top: Math.round( r.top ), bottom: Math.round( r.bottom ), text: el.textContent };
		};
		const { match, rival } = window.drive.ballRoll.state;
		return { match, rival, banner: box( '.ball-goal' ), help: box( '.ball-help' ), wide: innerWidth };
	} ) : null;
	if ( MATCH ) await page.screenshot( { path: join( OUT, 'm0-countdown.png' ) } );
	await page.waitForFunction( () => window.drive.ballRoll.state.inside && window.drive.ballRoll.state.model, null, { timeout: 150000 } );
	await frames( page, 20 );
	let s = await state( page );
	say( 'dropped in:', { inside: s.inside, built: s.built, car: carLine( s ), ball: round( s.ball.p ), driverInArena: s.driver.inArena, arena: { floor: + s.arena.floor.toFixed( 1 ), low: + s.arena.low.toFixed( 1 ) } } );
	check( s.inside && s.driver.inArena && s.car.grounded && Math.abs( s.car.p[ 2 ] ) < 0.1, 'starts inside on the floor at the kickoff' );
	await page.screenshot( { path: join( OUT, '1-kickoff.png' ) } );
	if ( MATCH ) {

		const ui = () => page.evaluate( () => {
			const box = q => {
				const el = document.querySelector( q );
				if ( ! el || el.hidden ) return null;
				const r = el.getBoundingClientRect();
				return { left: Math.round( r.left ), right: Math.round( r.right ), top: Math.round( r.top ), bottom: Math.round( r.bottom ), text: el.textContent };
			};
			return { chip: box( '.ball-chip' ), banner: box( '.ball-goal' ), help: box( '.ball-help' ), wide: innerWidth, high: innerHeight };
		} );
		const until = ( test, timeout = 240000 ) => page.waitForFunction( test, null, { timeout, polling: 'raf' } ).catch( () => {} );
		// The countdown: the rival's there, the controls are on a card, and nothing moves.
		let u = await ui();
		say( 'match:', { match: s.match, rival: s.rival, ui: u } );
		say( 'first moments:', first );
		check( first.match?.phase === 'ready' && Math.abs( first.rival.p[ 1 ] - 40 ) < 1, 'a match is counting down, the rival on its spot' );
		check( !! first.help && first.help.left >= 0 && first.help.right <= first.wide, `the controls card is up, on the screen (${ JSON.stringify( first.help ) })` );
		check( ! first.banner || /^\d/.test( first.banner.text ), `the countdown is up (${ first.banner?.text })` );
		check( !! s.rival?.shown, 'the rival is drawn' );
		check( !! u.chip && u.chip.left >= 0 && u.chip.right <= u.wide && /–/.test( u.chip.text ), `the chip has the score, on the screen (${ JSON.stringify( u.chip ) })` );
		const spot = s.car.p;
		await hold( page, [ 'w' ], 6 );
		s = await state( page );
		if ( s.match.phase === 'ready' ) check( Math.hypot( s.car.p[ 0 ] - spot[ 0 ], s.car.p[ 1 ] - spot[ 1 ] ) < 0.5, 'held through the countdown' );
		await page.screenshot( { path: join( OUT, 'm1-countdown.png' ) } );
		await until( () => window.drive.ballRoll.state.match?.phase === 'play' );
		// Play: both cars go for the ball.
		await hold( page, [ 'w' ], 30 );
		s = await state( page );
		say( 'play:', { match: s.match, car: carLine( s ), rival: s.rival && round( s.rival.p ), ball: round( s.ball.p ) } );
		check( s.match.phase === 'play' && s.car.p[ 1 ] > spot[ 1 ] + 5, 'driving once it says go' );
		check( s.rival.p[ 1 ] < 38 || Math.hypot( ...s.rival.v ) > 3, 'the rival is driving too' );
		check( s.match.left < 180, 'the clock is running' );
		await page.screenshot( { path: join( OUT, 'm2-play.png' ) } );
		// Your goal (the one ahead).
		await place( page, { car: { p: [ 60, 0, 0 ], v: [ 0, 0, 0 ], f: [ 0, 1, 0 ], u: [ 0, 0, 1 ] }, rival: { p: [ - 60, 0, 0 ] }, ball: { p: [ 0, LINE - 30, 2.6 ], v: [ 0, 30, 0 ] } } );
		await until( () => window.drive.ballRoll.state.scored );
		await frames( page, 2 );
		s = await state( page );
		u = await ui();
		say( 'your goal:', { match: s.match, goals: s.goals, banner: u.banner?.text } );
		check( s.match.you === 1 && s.match.rival === 0 && s.goals === 1 && /GOAL!/.test( u.banner?.text ?? '' ), 'your goal counts for you' );
		await page.screenshot( { path: join( OUT, 'm3-your-goal.png' ) } );
		await until( () => ! window.drive.ballRoll.state.scored );
		s = await state( page );
		check( s.match.phase === 'ready' && Math.abs( s.rival.p[ 1 ] - 40 ) < 1 && Math.abs( s.car.p[ 1 ] + 40 ) < 1, 'a countdown again, both cars back on their spots' );
		await until( () => window.drive.ballRoll.state.match?.phase === 'play' );
		// The rival's goal (the one behind).
		await place( page, { car: { p: [ 60, 0, 0 ], v: [ 0, 0, 0 ], f: [ 0, 1, 0 ], u: [ 0, 0, 1 ] }, rival: { p: [ - 60, 0, 0 ] }, ball: { p: [ 0, - LINE + 30, 2.6 ], v: [ 0, - 30, 0 ] } } );
		await until( () => window.drive.ballRoll.state.scored );
		await frames( page, 2 );
		s = await state( page );
		u = await ui();
		say( 'the rival scores:', { match: s.match, goals: s.goals, banner: u.banner?.text } );
		check( s.match.you === 1 && s.match.rival === 1 && s.goals === 1 && /RIVAL SCORES/.test( u.banner?.text ?? '' ), 'the goal behind counts for the rival' );
		await page.screenshot( { path: join( OUT, 'm4-rival-goal.png' ) } );
		await until( () => ! window.drive.ballRoll.state.scored );
		await until( () => window.drive.ballRoll.state.match?.phase === 'play' );
		// Time up, level: the next goal wins.
		await place( page, { match: { left: 0.3 }, car: { p: [ 60, 0, 0 ], v: [ 0, 0, 0 ], f: [ 0, 1, 0 ], u: [ 0, 0, 1 ] }, rival: { p: [ - 60, 0, 0 ] }, ball: { p: [ 0, 60, 2.6 ] } } );
		await until( () => window.drive.ballRoll.state.match?.extra );
		s = await state( page );
		u = await ui();
		say( 'time up, level:', { match: s.match, chip: u.chip?.text } );
		check( s.match.extra && /Next goal wins/.test( u.chip?.text ?? '' ), 'level at time: next goal wins' );
		await place( page, { car: { p: [ 60, 0, 0 ], v: [ 0, 0, 0 ], f: [ 0, 1, 0 ], u: [ 0, 0, 1 ] }, rival: { p: [ - 60, 0, 0 ] }, ball: { p: [ 0, LINE - 30, 2.6 ], v: [ 0, 30, 0 ] } } );
		await until( () => window.drive.ballRoll.state.match?.phase === 'over' && ! window.drive.ballRoll.state.scored );
		await frames( page, 2 );
		s = await state( page );
		u = await ui();
		say( 'the result:', { match: s.match, banner: u.banner?.text } );
		check( s.match.winner === 'you' && /YOU WIN!/.test( u.banner?.text ?? '' ), 'the winning goal ends it: YOU WIN!' );
		await page.screenshot( { path: join( OUT, 'm5-result.png' ) } );
		await until( () => window.drive.ballRoll.state.match?.phase === 'ready' );
		s = await state( page );
		check( s.match.phase === 'ready' && s.match.you === 0 && s.match.rival === 0 && s.match.left === 180, 'a rematch starts by itself' );
		// The Rival switch: free play, and back.
		await page.locator( '.ball-chip .ball-rival' ).click();
		await frames( page, 3 );
		s = await state( page );
		u = await ui();
		check( ! s.match && ! s.rival && s.inside && ! u.banner, 'Rival off: free play, no rival, no countdown' );
		await page.screenshot( { path: join( OUT, 'm6-free-play.png' ) } );
		await hold( page, [ 'w' ], 8 );
		s = await state( page );
		check( Math.hypot( ...s.car.v ) > 2, 'free play: driving at once' );
		await page.locator( '.ball-chip .ball-rival' ).click();
		await frames( page, 3 );
		s = await state( page );
		check( s.match?.phase === 'ready' && s.rival?.shown, 'Rival on: a match again' );
		// Out: the match ends.
		await page.locator( '.ball-chip .ball-door' ).click();
		await frames( page, 6 );
		s = await state( page );
		check( ! s.inside && ! s.match, 'out of the arena, the match is over' );
		say( problems.length ? `PROBLEMS: ${ problems.length }` : 'all checks ok' );
		break run;

	}

	// Into the ball from the kickoff spot.
	const before = s.touches;
	let worst = await hold( page, [ 'w' ], 40 );
	s = await state( page );
	say( 'drove at the ball:', { car: carLine( s ), ball: round( s.ball.p ), ballSpeed: + Math.hypot( ...s.ball.v ).toFixed( 1 ), touches: s.touches, worstDepth: + worst.toFixed( 2 ) } );
	check( s.touches > before, 'the car hit the ball' );
	await page.screenshot( { path: join( OUT, '2-hit.png' ) } );

	// Up the right side wall: put on the floor 30 m from it, going 30 m/s at it, gas held.
	await place( page, { car: { p: [ ARENA.width / 2 - 40, 0, 0 ], v: [ 30, 0, 0 ], f: [ 1, 0, 0 ], u: [ 0, 0, 1 ] }, ball: { p: [ - 60, 60, 2.6 ] } } );
	worst = await hold( page, [ 'w' ], 14 );
	s = await state( page );
	say( 'up the side wall:', { car: carLine( s ), worstDepth: + worst.toFixed( 2 ) } );
	check( s.car.grounded && s.car.p[ 2 ] > 10 && Math.abs( s.car.u[ 0 ] ) > 0.7, 'on the side wall, wheels on it' );
	say( '  camera:', { roll: + s.camRoll.toFixed( 2 ), eye: round( s.view.eye ), eyeDepth: + depth( s.view.eye ).toFixed( 2 ) } );
	check( s.camRoll < 1 && depth( s.view.eye ) > 1.4, 'the camera level (not tipped with the car) and inside, on the wall' );
	let seen = await onScreen( page );
	check( inView( seen ), `the car in the picture on the wall (${ JSON.stringify( seen ) })` );
	await page.screenshot( { path: join( OUT, '3-side-wall.png' ) } );
	// Along it, then let go: it drops off and lands on its wheels.
	worst = await hold( page, [ 'w', 'a' ], 10 );
	s = await state( page );
	say( 'along the wall, turning:', { car: carLine( s ), worstDepth: + worst.toFixed( 2 ) } );
	await page.screenshot( { path: join( OUT, '3b-along-wall.png' ) } );
	worst = await hold( page, [ 's' ], 8 );
	// (Then nothing, until it's down or 40 s of the game.)
	await page.waitForFunction( () => {
		const { car } = window.drive.ballRoll.state;
		return car.grounded && car.p[ 2 ] < 1 && car.u[ 2 ] > 0.95;
	}, null, { timeout: 400000, polling: 'raf' } ).catch( () => {} );
	s = await state( page );
	say( 'braked on the wall, then nothing:', { car: carLine( s ), worstDepth: + worst.toFixed( 2 ) } );
	check( s.car.grounded && s.car.p[ 2 ] < 1 && s.car.u[ 2 ] > 0.95, 'down off the wall, back on the floor upright' );

	// Up the end wall beside the goal and on over onto the ceiling.
	await place( page, { car: { p: [ 60, LINE - 50, 0 ], v: [ 0, 38, 0 ], f: [ 0, 1, 0 ], u: [ 0, 0, 1 ] } } );
	worst = await hold( page, [ 'w', 'Shift' ], 30 );
	s = await state( page );
	say( 'up the end wall, boosting:', { car: carLine( s ), worstDepth: + worst.toFixed( 2 ) } );
	check( s.car.p[ 2 ] > 20, 'high up the end wall (or over onto the ceiling)' );
	await page.screenshot( { path: join( OUT, '4-end-wall.png' ) } );

	// Along the ceiling: the camera stays the right way up.
	await place( page, { car: { p: [ 20, - 60, ARENA.height ], v: [ 0, 40, 0 ], f: [ 0, 1, 0 ], u: [ 0, 0, - 1 ] }, ball: { p: [ 0, 40, 2.6 ] } } );
	worst = await hold( page, [ 'w' ], 12 );
	s = await state( page );
	say( 'along the ceiling:', { car: carLine( s ), camera: { roll: + s.camRoll.toFixed( 2 ), eye: round( s.view.eye ), eyeDepth: + depth( s.view.eye ).toFixed( 2 ) } } );
	check( s.car.grounded && s.car.u[ 2 ] < - 0.9, 'driving on the ceiling' );
	check( s.camRoll < 1 && depth( s.view.eye ) > 1.4, 'the camera level and inside, under the ceiling' );
	seen = await onScreen( page );
	check( inView( seen ), `the car in the picture on the ceiling (${ JSON.stringify( seen ) })` );
	await page.screenshot( { path: join( OUT, '4b-ceiling.png' ) } );
	await hold( page, [ 's' ], 6 );
	await page.waitForFunction( () => window.drive.ballRoll.state.car.grounded && window.drive.ballRoll.state.car.u[ 2 ] > 0.95, null, { timeout: 400000, polling: 'raf' } ).catch( () => {} );
	s = await state( page );
	check( s.car.grounded && s.car.u[ 2 ] > 0.95 && s.camRoll < 1, 'dropped off it onto its wheels, the camera level' );

	// The boost tank: full after a rest, burnt by boosting, on the HUD's gauge.
	await place( page, { car: { p: [ 0, - 100, 0 ], v: [ 0, 0, 0 ], f: [ 0, 1, 0 ], u: [ 0, 0, 1 ], tank: CAR.tank }, ball: { p: [ - 80, 100, 2.6 ] } } );
	await frames( page, 2 );
	const full = ( await state( page ) ).tank;
	await hold( page, [ 'w', 'Shift' ], 12 );
	s = await state( page );
	const gauge = await page.evaluate( () => {
		const bar = document.querySelector( '.dhud .dhud-boost' );
		return bar ? { hidden: bar.hidden, width: bar.querySelector( '.dhud-bar i' )?.style.width } : null;
	} );
	say( 'boosted:', { full, tank: + s.tank.toFixed( 1 ), speed: carLine( s ).speed, gauge } );
	check( full === CAR.tank && s.tank < full - 10, 'boosting burns the tank' );
	check( gauge && ! gauge.hidden, 'the boost gauge is on the HUD' );
	// The pads: an empty tank over a big one is full, and the pad's away for a while.
	const bigPad = s.pads.find( pad => pad.big && pad.x > 0 && pad.y === 0 );
	await place( page, { car: { p: [ bigPad.x - 12, 0, 0 ], v: [ 20, 0, 0 ], f: [ 1, 0, 0 ], u: [ 0, 0, 1 ], tank: 0 } } );
	await hold( page, [], 6 );
	s = await state( page );
	say( 'over a big pad:', { tank: s.tank, pad: s.pads.find( pad => pad.x === bigPad.x && pad.y === 0 ) } );
	check( s.tank === CAR.tank && s.pads.find( pad => pad.x === bigPad.x && pad.y === 0 ).wait > 0, 'a big pad fills the tank and is away' );
	await page.screenshot( { path: join( OUT, '4c2-pads.png' ) } );
	// The controls card, by the chip's ? button.
	await page.locator( '.ball-chip .ball-keys' ).click();
	await frames( page, 2 );
	s = await state( page );
	const card = await page.evaluate( () => { const r = document.querySelector( '.ball-help' ).getBoundingClientRect(); return { left: r.left, right: r.right, top: r.top, bottom: r.bottom, wide: innerWidth, high: innerHeight }; } );
	check( s.helpUp && card.left >= 0 && card.right <= card.wide && card.top >= 0 && card.bottom <= card.high, `? puts the controls card up, on the screen (${ JSON.stringify( card ) })` );
	await page.screenshot( { path: join( OUT, '4c3-controls.png' ) } );
	await page.locator( '.ball-chip .ball-keys' ).click();
	check( await page.evaluate( () => document.querySelector( '.ball-help' ).hidden ), '? again takes it down' );
	await page.screenshot( { path: join( OUT, '4c-boost.png' ) } );

	// A power slide: X held with a turn, the nose comes round while it keeps going.
	await place( page, { car: { p: [ 0, - 100, 0 ], v: [ 0, 35, 0 ], f: [ 0, 1, 0 ], u: [ 0, 0, 1 ] } } );
	await hold( page, [ 'w', 'd', PHONE ? 'x' : 'q' ], 6 );
	s = await state( page );
	const off = Math.atan2( s.car.f[ 0 ], s.car.f[ 1 ] ) - Math.atan2( s.car.v[ 0 ], s.car.v[ 1 ] );
	say( 'power slide:', { car: carLine( s ), sliding: s.sliding, noseOffItsWay: + off.toFixed( 2 ) } );
	check( off > 0.25 && s.car.grounded, 'sliding: its nose well round from the way it is going' );
	await page.screenshot( { path: join( OUT, '4d-slide.png' ) } );
	if ( PHONE ) {
		const button = page.locator( '.dhud-touch .ball-slide' );
		const box = await button.boundingBox();
		const others = await page.evaluate( () => [ ...document.querySelectorAll( '.dhud-touch button' ) ].filter( b => b.offsetParent && ! b.classList.contains( 'ball-slide' ) ).map( b => { const r = b.getBoundingClientRect(); return { name: b.className, x: r.x, y: r.y, w: r.width, h: r.height }; } ) );
		const over = box ? others.filter( o => o.x < box.x + box.width && box.x < o.x + o.w && o.y < box.y + box.height && box.y < o.y + o.h ).map( o => o.name ) : [ 'no button' ];
		check( box && ! over.length, `SLIDE is on the screen, clear of the other buttons (${ over.join( ', ' ) || 'clear' })` );
		await button.dispatchEvent( 'pointerdown', { pointerId: 7, bubbles: true } );
		await frames( page, 2 );
		const held = await page.evaluate( () => window.drive.driver.keys.has( 'KeyX' ) );
		await button.dispatchEvent( 'pointerup', { pointerId: 7, bubbles: true } );
		await frames( page, 1 );
		check( held && ! await page.evaluate( () => window.drive.driver.keys.has( 'KeyX' ) ), 'SLIDE holds the slide while it is pressed' );
	}
	await hold( page, [], 10 );

	// Into a corner at speed.
	await place( page, { car: { p: [ ARENA.width / 2 - 45, LINE - 45, 0 ], v: [ 25, 25, 0 ], f: [ Math.SQRT1_2, Math.SQRT1_2, 0 ], u: [ 0, 0, 1 ] } } );
	worst = await hold( page, [ 'w' ], 30 );
	s = await state( page );
	say( 'into a corner:', { car: carLine( s ), worstDepth: + worst.toFixed( 2 ) } );
	check( worst > - 0.3, 'never through the corner' );
	await page.screenshot( { path: join( OUT, '5-corner.png' ) } );
	await hold( page, [], 40 );

	// A jump, and a second one.
	await place( page, { car: { p: [ 0, - 20, 0 ], v: [ 0, 10, 0 ], f: [ 0, 1, 0 ], u: [ 0, 0, 1 ] } } );
	await hold( page, [ 'Space' ], 2 );
	await hold( page, [], 3 );
	await hold( page, [ 'Space' ], 2 );
	await frames( page, 2 );
	s = await state( page );
	say( 'jumped twice:', { car: carLine( s ), jumps: s.jumps, up: + s.car.v[ 2 ].toFixed( 1 ) } );
	check( ! s.car.grounded && s.car.p[ 2 ] > 2 && s.jumps === 2, 'up in the air on its second pop' );
	await page.screenshot( { path: join( OUT, '6-jump.png' ) } );
	await hold( page, [], 30 );

	// A dodge forward: the car flips over the way it goes.
	await place( page, { car: { p: [ 0, - 20, 0 ], v: [ 0, 10, 0 ], f: [ 0, 1, 0 ], u: [ 0, 0, 1 ] } } );
	await hold( page, [ 'Space' ], 2 );
	await frames( page, 2 );
	await page.keyboard.down( 'w' );
	await page.keyboard.down( 'Space' );
	const flip = await page.evaluate( () => new Promise( done => {
		let low = 1;
		let began = false;
		let ahead = 0;
		let left = 40;
		const frame = () => {
			const s = window.drive.ballRoll.state;
			if ( s.dodge ) {
				began = true;
				low = Math.min( low, s.shownUp[ 2 ] );
			}
			ahead = Math.max( ahead, s.car.v[ 1 ] );
			if ( ( began && ! s.dodge ) || -- left <= 0 ) return done( { began, low, ahead } );
			requestAnimationFrame( frame );
		};
		requestAnimationFrame( frame );
	} ) );
	await page.screenshot( { path: join( OUT, '6b-flip.png' ) } );
	await page.keyboard.up( 'Space' );
	await page.keyboard.up( 'w' );
	say( 'dodged forward:', flip );
	check( flip.began && flip.low < 0 && flip.ahead > 20, 'a front flip: over past upside down, and sent ahead' );
	await hold( page, [], 30 );

	// A goal: the ball rolled in at the goal ahead.
	await place( page, { car: { p: [ 0, LINE - 60, 0 ], v: [ 0, 0, 0 ], f: [ 0, 1, 0 ], u: [ 0, 0, 1 ] }, ball: { p: [ 0, LINE - 30, 2.6 ], v: [ 0, 30, 0 ] } } );
	await page.waitForFunction( () => window.drive.ballRoll.state.scored, null, { timeout: 150000 } ).catch( () => {} );
	await frames( page, 2 );
	s = await state( page );
	say( 'goal:', { scored: s.scored, goals: s.goals } );
	check( !! s.scored, 'scored in the goal ahead' );
	await page.screenshot( { path: join( OUT, '7-goal.png' ) } );
	await page.waitForFunction( () => ! window.drive.ballRoll.state.scored, null, { timeout: 150000 } ).catch( () => {} );
	s = await state( page );
	say( 'kickoff after the goal:', { car: carLine( s ), ball: round( s.ball.p ) } );

	// Out by Exit arena.
	await page.locator( '.ball-chip .ball-door' ).click();
	const after = [];
	for ( let i = 0; i < 4; i ++ ) {
		await frames( page, 2 );
		after.push( await page.evaluate( () => ( { speed: + window.drive.driver.speed.toFixed( 1 ), keys: [ ...window.drive.driver.keys ], gravity: window.drive.driver.gravity, grounded: window.drive.driver.grounded } ) ) );
	}
	s = await state( page );
	say( 'exit arena:', { inside: s.inside, driver: s.driver, after } );
	check( ! s.inside && ! s.driver.inArena, 'out of the arena' );
	await page.screenshot( { path: join( OUT, '8-outside.png' ) } );
	// Drive straight back at its wall: it stops there, outside.
	const outside = s.driver;
	await page.evaluate( () => { window.drive.driver.heading = ( window.drive.driver.heading + 180 ) % 360; } );
	await hold( page, [ 'w' ], 50 );
	s = await state( page );
	say( 'drove into the outside wall:', { inside: s.inside, driver: s.driver } );
	check( ! s.inside, 'still outside' );
	await page.screenshot( { path: join( OUT, '8b-against-outside.png' ) } );
	say( 'moved', + Math.hypot( s.driver.east - outside.east, s.driver.north - outside.north ).toFixed( 1 ), 'm toward it' );

	// Back in by Enter arena.
	await page.locator( '.ball-chip .ball-door' ).click();
	await frames( page, 8 );
	s = await state( page );
	say( 'enter arena:', { inside: s.inside, car: carLine( s ) } );
	check( s.inside && s.driver.inArena, 'back in at the kickoff' );
	await page.screenshot( { path: join( OUT, '9-back-in.png' ) } );
	// G gets out too.
	await page.keyboard.press( 'g' );
	await frames( page, 4 );
	s = await state( page );
	check( ! s.inside, 'G gets out' );
	await page.keyboard.press( 'g' );
	await frames( page, 3 );
	s = await state( page );
	say( 'G again (outside):', { mode: await page.evaluate( () => window.drive.mode ) } );
	say( problems.length ? `PROBLEMS: ${ problems.length }` : 'all checks ok' );
} catch ( error ) {
	say( 'error', error.message );
	problems.push( error.message );
} finally {
	writeFileSync( join( OUT, 'playtest.txt' ), log.join( '\n' ) + '\n' );
	await browser.close();
	vite.stop();
	process.exit( problems.length ? 1 : 0 );
}
