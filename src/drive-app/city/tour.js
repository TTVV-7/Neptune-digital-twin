import { Color, CylinderGeometry, DoubleSide, Group, Mesh, MeshBasicMaterial, TorusGeometry, Vector3 } from 'three';
import './tour.css';
import { openPass } from '../pass.js';
import { isPro, onProChange, seenPro } from '../pro.js';
import { storage } from '../places.js';
import { CHAPTERS, createRun, FREE_STAGES, layGates, nextStage, payFor, readSaved, runText, stage, STAGES, stateOf } from './tour-rules.js';

// The Stunt Tour's screen (tour-rules.js): its sheet of stages, the line at the top while one's on,
// the gate ahead, and the card when it's over. you.js feeds it what happens as you drive, and the
// goals wait while a stage is on. What's cleared is kept in this browser.

const KEY = 'world-drive.city-tour';
const GOLD = 0xffd23f;
const NEEDS = {
	police: 'Switch Police on in the menu for this stage',
	parked: 'No parked cars in reach: start it on a busier street',
	things: 'Nothing to knock over in reach: start it on a busier street',
};

export function createTour( { scene, camera, driver, hud, game, stats, streets, has, resume, pauseFor, dialogs, onAccounts, pay } ) {

	const $ = id => document.getElementById( id );
	const sheet = $( 'tour-sheet' ), line = $( 'tour-line' ), card = $( 'tour-card' );
	let best = readSaved( storage( () => JSON.parse( localStorage.getItem( KEY ) ) ) );
	let run = null, pending = 0, cardTimer = 0, shown = '';
	const last = { east: 0, north: 0 };
	const gate = makeGate();
	scene.add( gate );
	const pass = () => isPro() || seenPro();
	const stars = n => '★'.repeat( n ) + '☆'.repeat( 3 - n );
	dialogs.add( sheet );

	// --- the sheet ----------------------------------------------------------------------------------

	function fill() {

		const got = Object.values( best ).reduce( ( sum, b ) => sum + b.stars, 0 );
		sheet.querySelector( '.total' ).textContent = `★ ${ got } / ${ STAGES.length * 3 } · ${ Object.keys( best ).length } of ${ STAGES.length } cleared`;
		const next = nextStage( best, pass() );
		sheet.querySelector( '.chapters' ).replaceChildren( ...CHAPTERS.map( ( name, c ) => {

			const section = document.createElement( 'section' );
			const title = Object.assign( document.createElement( 'h3' ), { textContent: name } );
			const tag = document.createElement( 'span' );
			const free = ( c + 1 ) * ( STAGES.length / CHAPTERS.length ) <= FREE_STAGES;
			tag.textContent = free ? 'Free' : '⭐ Supporter Pass';
			tag.className = free ? 'free' : 'paid';
			title.append( ' ', tag );
			const list = document.createElement( 'div' );
			list.className = 'stages';
			list.append( ...STAGES.filter( s => s.chapter === c ).map( s => {

				const state = stateOf( s.n, best, pass() );
				const button = Object.assign( document.createElement( 'button' ), { type: 'button', className: state } );
				button.dataset.stage = s.n;
				button.classList.toggle( 'next', s.n === next );
				const mark = state === 'done' ? stars( best[ s.n ].stars ) : state === 'pass' ? '⭐ Pass' : state === 'locked' ? '🔒' : 'Play';
				button.append(
					Object.assign( document.createElement( 'b' ), { textContent: s.n } ),
					Object.assign( document.createElement( 'span' ), { textContent: s.text } ),
					Object.assign( document.createElement( 'em' ), { textContent: mark } ),
				);
				button.disabled = state === 'locked';
				button.addEventListener( 'click', () => choose( s.n ) );
				return button;

			} ) );
			section.append( title, list );
			return section;

		} ) );

	}

	function open() {

		hideCard();
		pauseFor();
		fill();
		if ( ! sheet.open ) sheet.showModal();
		stats.add( 'city', 'tour' );
		sheet.querySelector( '.next' )?.scrollIntoView( { block: 'nearest' } );

	}

	function choose( n ) {

		if ( stateOf( n, best, pass() ) === 'pass' ) {

			stats.add( 'city', 'tour_pass' );
			// (Signing in and Buy, which the sheet's buy area is filled with.)
			onAccounts();
			openPass( `The Supporter Pass opens ${ STAGES.length - FREE_STAGES } more Stunt Tour stages.` );
			return;

		}

		sheet.close();
		start( n );

	}

	// --- a go at one --------------------------------------------------------------------------------

	// Asked for now, set up on the first frame it's being driven (from the menu, that's later).
	function start( n ) {

		stop();
		hideCard();
		pending = n;

	}

	function setUp() {

		const n = pending, of = stage( n );
		pending = 0;
		const need = { police: 'police', parked: 'parked', things: 'things' }[ of.kind ];
		if ( need && ! has( need ) ) return void hud.flash?.( NEEDS[ need ] );
		const course = of.kind === 'gates' ? layGates( of.target, streets(), driver ) : null;
		if ( of.kind === 'gates' && ! course ) return void hud.flash?.( 'Not enough streets here for gates: try another spot' );
		run = createRun( n, course );
		last.east = driver.east;
		last.north = driver.north;
		stats.add( 'city', 'tour_start' );
		hud.flash?.( `Stage ${ n }: ${ of.text }` );

	}

	function stop() {

		run = null;
		pending = 0;
		shown = '';
		line.hidden = true;
		gate.visible = false;

	}

	function end( result ) {

		if ( ! result ) return;
		if ( result.gate ) return void game.sfx?.play( 'coin' );
		const { n } = run.stage;
		if ( result.done ) {

			const first = ! best[ n ], was = best[ n ];
			const { stars: got, time } = result.done;
			if ( ! was || got > was.stars || time < was.time ) best[ n ] = { stars: Math.max( got, was?.stars ?? 0 ), time: Math.min( time, was?.time ?? time ) };
			storage( () => localStorage.setItem( KEY, JSON.stringify( best ) ) );
			stats.add( 'city', 'tour_done' );
			game.sfx?.play( 'goal' );
			if ( first ) pay( payFor( n ) );
			showCard( `Stage ${ n } cleared`, `${ stars( got ) } · ${ time.toFixed( 1 ) } s`, n + 1 <= STAGES.length ? n + 1 : 0, n );

		} else showCard( 'Out of time', `Stage ${ n }: ${ run.stage.text }`, 0, n );
		stop();

	}

	function showCard( title, text, next, again ) {

		card.querySelector( 'b' ).textContent = title;
		card.querySelector( 'p' ).textContent = text;
		const nextButton = card.querySelector( '.next' );
		nextButton.hidden = ! next;
		nextButton.textContent = next && stateOf( next, best, pass() ) === 'pass' ? `Stage ${ next } ⭐` : 'Next stage';
		nextButton.onclick = () => { hideCard(); choose( next ); };
		card.querySelector( '.again' ).onclick = () => { hideCard(); start( again ); };
		card.hidden = false;
		clearTimeout( cardTimer );
		cardTimer = setTimeout( hideCard, 20000 );

	}

	function hideCard() {

		clearTimeout( cardTimer );
		card.hidden = true;

	}

	// --- every frame --------------------------------------------------------------------------------

	const ahead = new Vector3();

	// events: what happened since the last frame (you.js's). plane: flying, which counts for nothing.
	function update( dt, events, { plane = false, height } = {} ) {

		if ( pending && driver.active ) setUp();
		const on = !! run && driver.active;
		if ( line.hidden === on ) line.hidden = ! on;
		if ( ! on ) return void ( gate.visible = false );
		// Put down somewhere else (the map): that's the stage given up.
		if ( Math.hypot( driver.east - last.east, driver.north - last.north ) > 90 ) return void stop();
		last.east = driver.east;
		last.north = driver.north;
		if ( ! run.going && Math.abs( driver.speed ) > 1 ) run.go();
		for ( const event of events ) if ( run ) end( run.tell( event ) );
		if ( run ) end( run.drive( dt, plane ? { east: Infinity, north: Infinity } : driver ) );
		if ( ! run ) return;
		const to = run.gate;
		gate.visible = !! to;
		const arrow = line.querySelector( '.arrow' );
		arrow.hidden = ! to;
		let text = runText( run );
		if ( to ) {

			gate.position.set( - to.east, height( to.east, to.north ), to.north );
			// Facing the car, so it reads as something to drive through from wherever it's come at.
			gate.rotation.y = Math.atan2( - driver.east + to.east, driver.north - to.north );
			camera.getWorldDirection( ahead );
			const turn = Math.atan2( to.east - driver.east, to.north - driver.north ) - Math.atan2( - ahead.x, ahead.z );
			arrow.style.rotate = `${ Math.round( turn * 180 / Math.PI ) }deg`;
			text += ` · ${ Math.round( Math.hypot( to.east - driver.east, to.north - driver.north ) ) } m`;

		}

		line.classList.toggle( 'late', run.going && run.left < 10 );
		if ( text === shown ) return;
		shown = text;
		line.querySelector( '.what' ).textContent = `${ run.stage.n }. ${ run.stage.text }`;
		line.title = run.stage.text;
		line.querySelector( '.count' ).textContent = text;

	}

	line.querySelector( '.quit' ).addEventListener( 'click', e => {

		e.currentTarget.blur();
		stop();

	} );
	sheet.querySelector( '.close' ).addEventListener( 'click', () => sheet.close() );
	sheet.addEventListener( 'click', e => e.target === sheet && sheet.close() );
	card.querySelector( '.shut' ).addEventListener( 'click', hideCard );
	for ( const button of document.querySelectorAll( '[data-do="tour"], .to-tour' ) ) button.addEventListener( 'click', e => {

		e.preventDefault();
		button.blur();
		open();

	} );
	onProChange( () => { if ( sheet.open ) fill(); } );

	return {
		open, start, stop, update, resume,
		get running() {

			return !! run || !! pending;

		},
		get run() {

			return run;

		},
		// The stage's gate, for the map: { east, north } or null.
		get target() {

			return gate.visible ? run?.gate ?? null : null;

		},
		// What a stage's things are to be pointed out with (targets.js's wantedBy).
		get wanted() {

			const kind = run?.stage.kind;
			return kind === 'parked' ? { id: 'parked' } : kind === 'things' ? { id: 'street' } : null;

		},
	};

}

// The gate: a tall gold ring over the street, with a beam above it to be seen over the roofs.
function makeGate() {

	const group = new Group();
	group.name = 'tour-gate';
	group.visible = false;
	const paint = opacity => new MeshBasicMaterial( { color: new Color( GOLD ), transparent: true, opacity, depthWrite: false, side: DoubleSide, fog: false } );
	const ring = new Mesh( new TorusGeometry( 7, 0.55, 10, 40, Math.PI ), paint( 0.85 ) );
	const beam = new Mesh( new CylinderGeometry( 1.2, 1.2, 220, 12, 1, true ).translate( 0, 117, 0 ), paint( 0.3 ) );
	group.add( ring, beam );
	return group;

}
