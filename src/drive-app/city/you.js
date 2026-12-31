import { Color, CylinderGeometry, DoubleSide, Group, Mesh, MeshBasicMaterial, RingGeometry, Vector3 } from 'three';
import './you.css';
import { ACHIEVEMENTS } from '../achievement-rules.js';
import { getBoard, getConfig, getDeedsBoard, postVisit, robotCheck } from '../api.js';
import { boardPlace, boardTricks } from '../city-board.js';
import { deedWords } from '../city-deeds.js';
import { balance, onCoinsChange, refreshCoins } from '../coins.js';
import { coinText } from '../coins-rules.js';
import { goldName } from '../gold-name.js';
import { setUpLeaderboard } from '../leaderboard.js';
import { levelLine } from '../levels.js';
import { CITY_VISIT, earthUrl, readStored, writeStored } from '../orrery-first.js';
import { storage } from '../places.js';
import { onProChange } from '../pro.js';
import { createProgress, onLevelChange } from '../progress.js';
import { createDeeds } from './deeds.js';
import { createDriven } from './driven.js';
import { kmText } from './uncover-rules.js';
import { createLoadingBests } from './loading-bests.js';
import { createGoals, KINDS, progressText } from './goals.js';
import { createTopBoard } from './top-board.js';
import { createTour } from './tour.js';
import { createTargets, nearest, wantedBy } from './targets.js';

// Who you are in World Drive, while in City Drive: the same level, XP, coins, nickname and account as
// the main game's (its own files, kept under the same names, so what's earned here counts there and
// the other way about), the leaderboard, the way back to the globe at the spot you're at, and
// a goal to go for while you drive (goals.js). The scores posted from here go on the board for
// all worlds and City Drive's own (city-board.js), the goals done and landmarks reached on theirs (deeds.js), and the streets driven on theirs (driven.js). None of it may get in the way of driving: with no Worker, or a visit the
// robot check wouldn't have, what's earned is kept in this browser and shown all the same.

const GOALS_KEY = 'world-drive.city-goals', GOALS_ON_KEY = 'world-drive.city-goals-on';
// The Worker takes no more (scores.js's MAX_AIR, s).
const MAX_AIR = 120;
// Kept by supporter.js for whoever's signed in here (its LINKED_KEY).
const SIGNED_IN = 'world-drive.linked.2';
// From one goal done to the next (s), and how long the word of what's been earned stays (ms).
const NEXT_GOAL = 3, GAINED = 2600;
const BLUE = 0x3ec1ff;

/**
 * @param scene, camera, driver, hud the page's
 * @param chase the police (chase.js)
 * @param game main-game.js's: here(), pause()
 * @param ride () => { entry, vehicle }
 * @param city () => the city open, or null
 * @param vehicles () => the rides to pick from
 * @param whereIs ( east, north ) => { lat, lon }
 * @param streets () => [ east, north, heading ] runs: spots on the streets
 * @param stats the play stats (../stats.js)
 * @param resume () => void, on with the drive
 * @param workshop () => the Workshop (workshop.js), or null
 * @param areaNow () => the area being driven (uncover.js's), or null
 * @param quiet () => whether the goals wait: there's a sight being gone to (sights.js)
 */
export function createYou( { scene, camera, driver, hud, chase, game, ride, city, vehicles, whereIs, streets, stats, resume, quiet = () => false, workshop = () => null, areaNow = () => null, together = () => false, onWho = () => {}, partyNow = () => null } ) {

	const $ = id => document.getElementById( id );
	const pill = $( 'you' ), line = $( 'goal' ), gained = $( 'gained' ), sheet = $( 'you-sheet' );
	let visit = null;
	let board = null, ranks = null, loading = null, progress = null, accounts = null, config = null;
	let gainedTimer = 0;
	const deeds = createDeeds( { player: () => board?.player ?? null, visit: () => visit, place: () => boardPlace( city()?.spec.name ), onPosted: deedsPosted } );
	const driven = createDriven( { player: () => board?.player ?? null, visit: () => visit, onPosted: streetsPosted } );

	// --- the level, coins and name -----------------------------------------------------------------

	function render() {

		if ( ! progress ) return;
		const { level, into, span, fraction, xp, next } = progress.progress;
		const coins = coinText( balance( xp, board.player?.id ?? '' ) );
		pill.hidden = false;
		pill.querySelector( '.level' ).textContent = `Lv ${ level }`;
		pill.querySelector( '.bar i' ).style.width = `${ Math.round( fraction * 100 ) }%`;
		pill.querySelector( '.coins' ).textContent = `🪙 ${ coins }`;
		if ( ! sheet.open ) return;
		const { player } = board;
		sheet.querySelector( '.name' ).textContent = player ? player.name : 'No nickname yet';
		sheet.querySelector( '.rename' ).textContent = player ? 'Rename' : 'Pick one';
		sheet.querySelector( '.level' ).textContent = levelLine( level, progress.title );
		sheet.querySelector( '.xp' ).textContent = next === null ? `${ xp.toLocaleString( 'en-CA' ) } XP` : `${ into.toLocaleString( 'en-CA' ) } / ${ span.toLocaleString( 'en-CA' ) } XP to level ${ level + 1 }`;
		sheet.querySelector( '.bar i' ).style.width = `${ Math.round( fraction * 100 ) }%`;
		sheet.querySelector( '.coins' ).textContent = `🪙 ${ coins } coins`;
		sheet.querySelector( '.goals' ).textContent = goals.total ? `· ${ goals.total } goal${ goals.total === 1 ? '' : 's' } done` : '';

	}

	// A word under the pill for a moment: XP earned, a level reached.
	function say( text, ms = GAINED ) {

		gained.textContent = text;
		gained.hidden = false;
		clearTimeout( gainedTimer );
		gainedTimer = setTimeout( () => { gained.hidden = true; }, ms );

	}

	// Tasks or landmarks gone up: where that puts you this week, when it's higher than it was.
	const stood = { tasks: Infinity, landmarks: Infinity };
	function deedsPosted( answer ) {

		const said = [];
		for ( const kind of Object.keys( stood ) ) {

			const { n, rank } = answer[ kind ].week;
			if ( rank === null ) continue;
			if ( rank < stood[ kind ] ) said.push( `#${ rank } this week: ${ n } ${ deedWords( kind, n ) }` );
			stood[ kind ] = rank;

		}

		if ( said.length ) say( said[ 0 ], 5000 );
		board.counted();

	}

	// Streets gone up: the same, in the area they're in, else in the world this week. (Not each time: a rank
	// has to have got better.)
	const streetRanks = new Map();
	function streetsPosted( answer, { area } ) {

		const better = ( key, rank ) => { const was = streetRanks.get( key ) ?? Infinity; if ( rank !== null ) streetRanks.set( key, rank ); return rank !== null && rank < was; };
		const here = answer.area && better( area[ 0 ], answer.area.rank ), world = better( '', answer.week.rank );
		if ( here ) say( `#${ answer.area.rank } for streets driven in ${ area[ 1 ].split( ',' )[ 0 ] }: ${ kmText( answer.area.n ) }`, 5000 );
		else if ( world ) say( `#${ answer.week.rank } in the world this week: ${ kmText( answer.week.n ) } of streets`, 5000 );
		board.counted();

	}

	// The streets' boards, for uncover.js.
	const streetBoards = {
		driven,
		get on() { return !! config && !! board; },
		// Your place on an area's, all time: { rank, total }, or null.
		async standing( { id } ) {

			const answer = board?.player ? await getDeedsBoard( { kind: 'streets', period: 'all', area: id, id: board.player.id } ) : null;
			return answer?.ok && answer.body.me ? { rank: answer.body.me.rank, total: answer.body.total } : null;

		},
		open: ( { id, name } ) => openBoard( { kind: 'streets', period: 'all', area: { id, name } } ),
	};

	// --- the sheet, the board and the globe ---------------------------------------------------------

	// Either of them open is a pause; closed again, on with the drive (if that's where it opened from).
	let wasDriving = false;
	const dialogs = [ sheet, $( 'leaderboard' ) ];
	// (The Stunt Tour's sheet pauses as these do.)
	const shut = () => {

		if ( dialogs.some( other => other.open ) ) return render();
		if ( wasDriving ) resume();
		wasDriving = false;

	};
	function pauseFor() {

		if ( dialogs.some( dialog => dialog.open ) ) return;
		wasDriving = !! game.here();
		if ( wasDriving ) game.pause();

	}

	for ( const dialog of dialogs ) dialog.addEventListener( 'close', shut );

	function openSheet() {

		if ( ! board ) return;
		pauseFor();
		if ( ! sheet.open ) sheet.showModal();
		stats.add( 'city', 'you' );
		render();
		loadAccounts();

	}

	function openBoard( first ) {

		if ( ! board ) return;
		pauseFor();
		board.open( first );

	}

	// World Drive's globe, at the spot you're at (its pin, with everything the globe can do from there).
	function toGlobe() {

		const place = city();
		const here = game.here() ?? ( ride().entry ? driver : null );
		const spot = here ?? ( place?.data?.starts?.[ 0 ] && { east: place.data.starts[ 0 ].at[ 0 ], north: place.data.starts[ 0 ].at[ 1 ] } );
		progress?.report( { keepalive: true } );
		stats.add( 'city', 'globe' );
		const at = spot && place?.data?.origin ? { ...whereIs( spot.east, spot.north ), name: place.spec.name } : null;
		// (With the party you're in, whose friends may be anywhere.)
		const url = new URL( earthUrl( at ? { at } : {}, new URL( '/', location.href ).href ), location.href ), party = partyNow();
		if ( party ) url.searchParams.set( 'party', party );
		location.assign( url.href );

	}

	pill.addEventListener( 'click', openSheet );
	sheet.querySelector( '.close' ).addEventListener( 'click', () => sheet.close() );
	sheet.querySelector( '.board' ).addEventListener( 'click', () => openBoard() );
	sheet.querySelector( '.globe' ).addEventListener( 'click', toGlobe );
	sheet.querySelector( '.rename' ).addEventListener( 'click', () => {

		openBoard();
		const dialog = $( 'leaderboard' );
		if ( board.player ) dialog.querySelector( '.rename' ).click();
		else dialog.querySelector( '.name-form input' ).focus();

	} );
	// A click beside it closes it, as the leaderboard's does.
	sheet.addEventListener( 'click', e => {

		const box = sheet.getBoundingClientRect();
		if ( e.target === sheet && ( e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom ) ) sheet.close();

	} );
	document.querySelector( '#side [data-do="globe"]' ).addEventListener( 'click', toGlobe );
	for ( const [ name, act ] of [ [ 'to-globe', toGlobe ], [ 'to-board', openBoard ], [ 'to-you', openSheet ] ] ) for ( const button of document.querySelectorAll( `.${ name }` ) ) button.addEventListener( 'click', e => {

		e.preventDefault();
		act();

	} );

	// --- the visit, the leaderboard player and the account ------------------------------------------

	// This visit's token: the game's, left in this tab as it opened City Drive, or for a page opened
	// straight here, one of its own (a robot check, as the game's; counted as a visit to City Drive).
	async function askVisit() {

		const kept = readStored( CITY_VISIT, globalThis.sessionStorage );
		if ( lasts( kept ) ) return kept;
		if ( ! config?.turnstileSiteKey ) return null;
		try {

			const outcome = await postVisit( await robotCheck( config.turnstileSiteKey, $( 'robot' ) ), { globe: true, start: 'city' } );
			if ( outcome.visit ) writeStored( CITY_VISIT, outcome.visit, globalThis.sessionStorage );
			if ( outcome.visit ) stats.arrived();
			return outcome.visit ?? null;

		} catch ( err ) {

			console.warn( 'City Drive: no visit', err?.message );
			return null;

		} finally {

			$( 'robot' ).replaceChildren();

		}

	}

	// Signing in (supporter.js, a big file, and a phone's memory is short: only as the sheet opens, or
	// once there's a moment for someone who's signed in here before, whose player and pass it brings).
	function loadAccounts() {

		if ( ! config || ! ( config.googleClientId || config.passwords === true ) ) return null;
		accounts ??= import( '../supporter.js' ).then( supporter => {

			supporter.setUpSupporter( {
				worker: true, googleClientId: config.googleClientId, passwords: config.passwords === true, turnstileSiteKey: config.turnstileSiteKey,
				player: () => board.player,
				adopt: player => {

					board.adopt( player );
					if ( player ) say( `Signed in as ${ player.name }`, 5000 );
					refreshCoins( board.player );
					render();

				},
			} );
			supporter.fillAccountArea( sheet.querySelector( '.account' ) );
			supporter.onLinked( () => progress.refresh() );
			supporter.linkPlayer();
			return supporter;

		} ).catch( err => {

			console.warn( 'City Drive: no accounts', err?.message );
			accounts = null;

		} );
		return accounts;

	}

	async function start() {

		config = await getConfig();
		const worker = !! config;
		board = setUpLeaderboard( {
			dialog: $( 'leaderboard' ), card: $( 'best-card' ), vehicles: vehicles(), worker,
			getPlace: () => city() ? boardPlace( city().spec.name ) : null,
			onPlayer: async () => {

				refreshCoins( board.player );
				stats.add( 'board', 'named' );
				if ( accounts ) await ( await accounts )?.linkPlayer();
				progress.report();
				onWho();

			},
			onName: () => { onWho(); render(); loading?.changed(); deeds.changed(); driven.changed(); ranks?.refresh(); },
			onPosted: () => ranks?.refresh(),
			getAreas: areaNow,
			onOpen: () => stats.add( 'city', 'board' ),
		} );
		// (With no Worker there's no board to be on.)
		if ( worker ) {

			loading = createLoadingBests( { board, visit: () => visit } );
			ranks = createTopBoard( { button: $( 'ranks' ), getBoard, playerId: () => board.player?.id ?? null, nameTag: goldName, onOpen: period => openBoard( { period, world: '', kind: 'runs' } ) } );

		}

		progress = createProgress( {
			worker, visit: () => visit, player: () => board.player,
			onChange: render,
			onPop: ( { text, kind } ) => {

				say( text );
				if ( kind === 'bonus' ) game.sfx?.play( 'coin' );

			},
			onLevelUp: ( { level, rewards } ) => {

				stats.add( 'level_up', 'all' );
				game.sfx?.play( 'levelup' );
				onWho();
				say( `Level ${ level }!${ rewards.length ? ` Unlocked: ${ rewards.map( reward => reward.name ).join( ', ' ) }` : '' }`, 6000 );

			},
			onAchievement: ( { ids } ) => {

				const names = ids.map( id => ACHIEVEMENTS.find( a => a.id === id )?.name ).filter( Boolean );
				if ( names.length ) say( `Achievement: ${ names.join( ', ' ) }`, 6000 );

			},
		} );
		onCoinsChange( render );
		onProChange( () => progress.refresh() );
		progress.start();
		refreshCoins( board.player );
		if ( ! worker ) return;
		visit = await askVisit();
		board.setVisit( visit );
		loading.changed();
		deeds.changed();
		driven.changed();
		if ( visit ) stats.setVisit( visit );
		progress.refresh();
		if ( storage( () => localStorage.getItem( SIGNED_IN ) ) ) ( window.requestIdleCallback ?? ( fn => setTimeout( fn, 3000 ) ) )( loadAccounts, { timeout: 20000 } );

	}

	// --- goals --------------------------------------------------------------------------------------

	const goals = createGoals( { has, pickPlace, nextBuild: () => workshop()?.store.toward ?? null, saved: storage( () => JSON.parse( localStorage.getItem( GOALS_KEY ) ) ) } );
	const beacon = makeBeacon();
	scene.add( beacon );
	const targets = createTargets( { scene, driver } );
	const goalSwitch = $( 'goals' );
	goalSwitch.checked = storage( () => localStorage.getItem( GOALS_ON_KEY ) ) !== 'off';
	goalSwitch.addEventListener( 'change', () => {

		storage( () => localStorage.setItem( GOALS_ON_KEY, goalSwitch.checked ? 'on' : 'off' ) );
		if ( ! goalSwitch.checked ) showGoal();

	} );
	line.querySelector( '.skip' ).addEventListener( 'click', e => {

		e.currentTarget.blur();
		// (With all it takes gathered, it's the way into the Workshop instead: O, or a tray and a tap.)
		if ( goals.goal?.item?.ready ) return void workshop()?.open();
		goals.skip();
		showGoal();

	} );
	const tour = createTour( {
		scene, camera, driver, hud, game, stats, streets, has, resume, pauseFor,
		dialogs: { add: dialog => { dialogs.push( dialog ); dialog.addEventListener( 'close', shut ); } },
		onAccounts: () => loadAccounts(),
		pay: points => driver.payTricks( [ { name: 'Stage clear', points } ] ),
	} );

	// What's happened since the last frame (told outside the driver's own update, which a goal's
	// points go through too), the city the goals are for, and the places sent to lately.
	const events = [];
	let of = null, wait = 0, shown = '', been = [];
	const seen = { wrecks: 0, escapes: 0, level: 0 };
	let air = 0;
	const last = { east: 0, north: 0 };

	function has( need ) {

		if ( need === 'police' ) return chase.on;
		// (The real 3D Earth's: earth-tour.js.)
		if ( need === 'traffic' ) return false;
		if ( need === 'stunts' ) return ( of?.stunts?.spots.length ?? 0 ) > 0;
		// (On the car's own level: the ones on roofs were counted once, on a street with none.)
		if ( need === 'parked' || need === 'things' ) return nearest( of?.smash?.near( driver.east, driver.north, need === 'parked' ? 250 : 150 ) ?? [], wantedBy( { id: need === 'parked' ? 'parked' : 'street' } ), driver, 8 ).length >= 8;
		if ( need === 'ram' ) return !! driver.power?.through;
		if ( need === 'build' ) return !! workshop()?.store.toward && ! workshop().store.lent;
		return true;

	}

	// Somewhere to go: one of the city's named spots not been sent to lately, else a spot on a street.
	function pickPlace( { timed } ) {

		const { east, north } = driver;
		const away = at => Math.hypot( at[ 0 ] - east, at[ 1 ] - north );
		const fits = ( at, most ) => away( at ) > 350 && away( at ) < most;
		const named = ( of?.data?.starts ?? [] ).filter( spot => fits( spot.at, 2600 ) && ! been.includes( spot.name ) );
		const points = streets() ?? [];
		let spot = named.length ? named[ Math.floor( Math.random() * named.length ) ] : null;
		for ( let i = 0; ! spot && i < 60 && points.length; i ++ ) {

			const k = Math.floor( Math.random() * points.length / 3 ) * 3;
			if ( fits( [ points[ k ], points[ k + 1 ] ], timed ? 1400 : 1100 ) ) spot = { name: '', at: [ points[ k ], points[ k + 1 ] ] };

		}

		if ( ! spot ) return null;
		if ( spot.name ) been = [ spot.name, ...been ].slice( 0, 3 );
		return { name: spot.name, east: spot.at[ 0 ], north: spot.at[ 1 ], away: away( spot.at ) };

	}

	function showGoal() {

		const { goal } = goals;
		const on = goalSwitch.checked && !! goal && !! game.here() && ! quiet();
		if ( line.hidden === on ) line.hidden = ! on;
		const place = on ? goal.place : null;
		beacon.visible = !! place;
		if ( ! on ) return void ( shown = '' );
		// (What the Workshop has gathered since.)
		if ( goal.item ) goal.item = workshop()?.store.toward ?? goal.item;
		const here = game.here();
		const away = place ? Math.hypot( place.east - here.east, place.north - here.north ) : null;
		const text = `${ goal.text }|${ progressText( goal, away ) }`;
		// The way to it: the place, or the nearest thing to hit once it's not right there.
		const thing = place ? null : targets.first;
		const aim = place ?? ( thing?.away > 25 ? { east: thing.e, north: thing.n } : null );
		if ( place ) {

			beacon.position.set( - place.east, of.heightAt( place.east, place.north ), place.north );

		}

		line.querySelector( '.arrow' ).hidden = ! aim;
		if ( aim ) {

			// Which way it is from where you're looking.
			camera.getWorldDirection( ahead );
			const turn = Math.atan2( aim.east - here.east, aim.north - here.north ) - Math.atan2( - ahead.x, ahead.z );
			line.querySelector( '.arrow' ).style.rotate = `${ Math.round( turn * 180 / Math.PI ) }deg`;

		}

		if ( text === shown ) return;
		shown = text;
		line.querySelector( '.what' ).textContent = goal.text;
		line.querySelector( '.count' ).textContent = progressText( goal, away );
		const button = line.querySelector( '.skip' ), ready = !! goal.item?.ready;
		button.textContent = ready ? 'Build' : 'Skip';
		button.title = ready ? 'Open the Workshop (O)' : 'Another goal';
		button.setAttribute( 'aria-label', button.title );
		button.classList.toggle( 'ready', ready );
		line.classList.toggle( 'late', goal.left !== null && goal.left < 10 );

	}

	const ahead = new Vector3();
	function finish( result ) {

		if ( ! result ) return;
		wait = NEXT_GOAL;
		if ( result.missed ) return void hud.flash?.( 'Out of time' );
		const { done } = result;
		hud.flash?.( 'Goal done!' );
		game.sfx?.play( 'goal' );
		stats.add( 'city', 'goal' );
		deeds.task();
		storage( () => localStorage.setItem( GOALS_KEY, JSON.stringify( goals.save() ) ) );
		driver.payTricks( [ { name: 'Goal done', points: done.pay } ] );

	}

	function goalFrame( dt ) {

		// Another city, or the first: its own goals.
		if ( of !== city() ) {

			if ( of ) tour.stop();
			of = city();
			been = [];
			events.length = 0;
			wait = 1.5;
			goals.clear();

		}

		if ( ! of || ( ! goalSwitch.checked && ! tour.running ) || ! driver.active || quiet() ) {

			events.length = 0;
			tour.update( dt, [] );
			targets.update( dt, null, null );
			return showGoal();

		}

		// A Stunt Tour stage on: the goal waits, out of sight.
		if ( tour.running ) {

			goals.clear();
			wait = NEXT_GOAL;
			const flying = !! driver.aircraft?.on || !! driver.flying;
			gather( dt, flying );
			tour.update( dt, events.splice( 0 ), { plane: flying, height: of.heightAt } );
			targets.update( dt, of.smash, flying ? null : wantedBy( tour.wanted ) );
			return showGoal();

		}

		// Put down somewhere else (the map): that's no way to reach a place, so another goal.
		if ( Math.hypot( driver.east - last.east, driver.north - last.north ) > 90 && goals.goal?.place ) goals.clear();
		// The police switched off: nothing to be asked about them.
		if ( ! chase.on && KINDS[ goals.goal?.id ]?.needs === 'police' ) goals.clear();
		// The ram gone back: no buildings to go through.
		if ( goals.goal?.id === 'through' && ! driver.power?.through && ! driver.aircraft?.on ) goals.clear();
		last.east = driver.east;
		last.north = driver.north;
		if ( ! goals.goal && ( wait -= dt ) <= 0 ) {

			goals.next();
			wait = NEXT_GOAL;

		}

		const plane = !! driver.aircraft?.on || !! driver.flying;
		gather( dt, plane );
		for ( const event of events.splice( 0 ) ) finish( goals.tell( event ) );
		// (Flown to doesn't count; the clock runs all the same.)
		finish( goals.drive( dt, plane ? { east: Infinity, north: Infinity } : driver ) );
		targets.update( dt, of.smash, plane ? null : wantedBy( goals.goal, workshop()?.store.toward?.short ) );
		showGoal();

	}

	// What this frame brought: the speed, the way and the air of it, and the police.
	function gather( dt, plane ) {

		const speed = Math.abs( driver.speed );
		air = plane || driver.grounded ? 0 : air + dt;
		if ( ! plane ) {

			events.push( { kind: 'speed', kmh: speed * 3.6 }, { kind: 'drove', km: Math.min( speed, 200 ) * dt / 1000 } );
			if ( air > 0 ) events.push( { kind: 'air', seconds: air } );

		}

		// (The stars it had when they lost you are gone by the time it says so.)
		const { wrecks, escapes, level } = chase.state;
		for ( ; seen.wrecks < wrecks; seen.wrecks ++ ) events.push( { kind: 'wreck' } );
		for ( ; seen.escapes < escapes; seen.escapes ++ ) events.push( { kind: 'lost', level: seen.level } );
		seen.level = level;

	}

	// The tricks landed, by name, as the HUD is told them.
	const { tricks } = hud;
	if ( tricks ) hud.tricks = ( told, ...rest ) => {

		for ( const name of told?.lines ?? [] ) events.push( { kind: 'trick', name } );
		return tricks.call( hud, told, ...rest );

	};

	return {
		start, openSheet, openBoard, toGlobe, goals, tour, deeds, streetBoards,
		pickName: ( name, say ) => board?.pickName( name, say ) ?? false,
		// Something hit, by its name (main.js's scoreHit); a stunt spot jumped.
		hit: name => events.push( { kind: 'hit', name } ),
		// (Told at once: it's done with the Workshop's sheet open, when nothing's driven and events are let go.)
		built: () => finish( goals.tell( { kind: 'built' } ) ),
		stunt: () => events.push( { kind: 'stunt' } ),
		pad: () => progress?.pad(),
		// Each time points are won (the Driver's onScore), with the run so far.
		scored( run ) {

			if ( ! board ) return;
			board.onScore( { ...run, tricks: boardTricks( run.tricks ), airTime: Math.min( run.airTime, MAX_AIR, run.runSeconds ), place: boardPlace( city()?.spec.name ), vehicle: ride().vehicle?.id } );
			progress.landed( run, ride().entry );

		},
		// A ride put down, and the drive stopped (the menu, or getting out).
		dropped: () => progress?.dropped( { world: 'earth' } ),
		stopped: () => progress?.report(),
		// Every frame, driving or not.
		update( dt ) {

			if ( driver.active && progress ) {

				// (As a plane nothing counts, as in the main game.)
				const plane = !! driver.aircraft?.on;
				progress.drive( dt, { speed: plane ? 0 : Math.abs( driver.speed ), air: ! plane && ! driver.grounded && ! driver.flying, boost: plane ? null : driver.boost, together: together(), where: plane || ! city()?.data?.origin ? () => ( {} ) : () => whereIs( driver.east, driver.north ), vehicle: ride().vehicle?.id ?? null } );

			}

			ranks?.update( driver.active, driver.score );
			goalFrame( dt );

		},
		// Where the goal is, for the map: { east, north } or null.
		get target() {

			return tour.target ?? ( beacon.visible ? goals.goal?.place ?? null : null );

		},
		// fn() when the rides you can drive may have changed (a level reached, the pass come).
		onRides( fn ) {

			onLevelChange( fn );
			onProChange( fn );

		},
		get board() {

			return board;

		},
		get progress() {

			return progress;

		},
		get visit() {

			return visit;

		},
		// What /api/config said, or null.
		get config() {

			return config;

		},
	};

}

// Whether a visit's token (visits.js: v1.<id>.<expires, s>.<signature>) has a good while left.
export function lasts( token, now = Date.now() ) {

	const expires = typeof token === 'string' ? Number( token.split( '.' )[ 2 ] ) * 1000 : NaN;
	return expires > now + 10 * 60000;

}

// The place to reach: a tall beam of blue light, and a ring on the street.
function makeBeacon() {

	const group = new Group();
	group.name = 'goal-beacon';
	group.visible = false;
	const paint = opacity => new MeshBasicMaterial( { color: new Color( BLUE ), transparent: true, opacity, depthWrite: false, side: DoubleSide, fog: false } );
	const beam = new Mesh( new CylinderGeometry( 2.2, 2.2, 260, 16, 1, true ).translate( 0, 130, 0 ), paint( 0.38 ) );
	const ring = new Mesh( new RingGeometry( 7, 9, 40 ).rotateX( - Math.PI / 2 ).translate( 0, 0.5, 0 ), paint( 0.7 ) );
	group.add( beam, ring );
	return group;

}
