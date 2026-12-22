import { EARTH_ONCE } from './earth-free.js';
import './orrery.css';
import {
	AdditiveBlending, CanvasTexture, Color, Group, Mesh, PerspectiveCamera, Raycaster, RGFormat, RedFormat, SRGBColorSpace, Scene, SphereGeometry, Sprite,
	SpriteMaterial, TextureLoader, Vector2, Vector3,
} from 'three';
import { BELT, BODIES, COMET, DRIVE_BODIES, KUIPER, ORRERY_FILES, OTHER_BODIES, SUN, bodyById, moonsOf, EARTH_GRAVITY } from './orrery-bodies.js';
import { CLOCK, airMesh, asSurface, freeTextures, makeBelt, makeComet, makeSky, makeSun, orbitLine, planetMaterial, ringMesh } from './orrery-look.js';
import { PLACES_ON } from './world-places.js';
import { WORLDS, WORLD_IDS, onWorld } from './worlds.js';
import { isPro } from './pro.js';
import { LAST_WORLD, readStored, writeStored } from './orrery-first.js';
import { GAMES } from './play-links.js';
import { cityCards } from './city-cards.js';

// The orrery: the Sun's family, the worlds you can drive on picked from it (docs/world-drive.md,
// "The orrery"). A lazy chunk of its own (main.js imports it the first time it opens), with its styles
// (orrery.css) and its pictures (/orrery/, scripts/make-orrery.mjs), so a plain load fetches none of
// it.
//
// It fills the page's empty modal <dialog id="orrery"> (drive/index.html) and is drawn by the page's
// own renderer into the page's own canvas (main.js calls render( dt ) each frame in place of its own
// drawing while it's open): no second WebGL context. The dialog and its backdrop are see-through, so
// the scene shows behind its buttons; a full-screen layer in it (.orrery-stage) takes the pointer, and
// the bodies are picked by casting a ray from it. Everything drawn is also in the DOM (a moon in its
// planet's sheet's list of moons, docs/world-drive.md's "Orbits and moons"): the eight worlds
// you can drive on are a radiogroup (the arrow keys move along it, a world's sheet following the
// focus; Enter, a click or a tap, or the sheet's Drive, turns the game's globe to it), the rest plain buttons, and each
// world's count of drivers now goes in its radio's name ("Mars, 3 driving now"), never in a live
// region. It opens on the whole Solar System; picking a body zooms in on it and opens its sheet.
//
// The contract (main.js):
// createOrrery( {
//   dialog,              the #orrery <dialog>
//   renderer,            the page's WebGLRenderer (never disposed here; its clear colour, alpha,
//                        autoClear and render target are put back after each frame drawn)
//   current: () => id,   the game's world, read again each frame (a switch can finish while it's open);
//                        null while it's on none yet (a plain load's, which opens here before any
//                        world's loaded: then no world says "You're here", and the Earth's checked)
//   counts: () => map,   { earth: { on, total }, … } (online.js's, discounted of this page), or null
//   party: () => [ { pid, name, world, away, globe } ],
//   spots: id => [ { id, name, place } ],  up to 4 of a world's start spots
//   earthClosed: () => null | { later, usedUp, hint },   no Earth this visit: a reload away (later:
//                                          a plain load, or a page on another world's link; hint: the
//                                          last Earth visit here was turned away today), or used up
//                                          (its sheet says which; a bare true, from before, is used up)
//   sheetExtra: id => null | { data, text, action: { label, run }, rocket: { label, run } },   asked each time a world's sheet
//                                          opens: a line on the data its ground is made from, a line
//                                          more (Discoveries found there) and a button (run once closed), and rocket mode's Fly there (the same)
//   reducedMotion: () => bool,             nothing orbits or spins, the camera moves at once
//   onDrive: id => …, onPlace: place => …, onJoin: pid => …,   each after it's closed
//   onPlay: game => …,                     a mini game's picture bubble tapped (play-links.js's GAMES:
//                                          straight into it, as its short link goes), after it's closed
//   onCity: card => …,                     a rebuilt city's picture card tapped (city-cards.js): off to City
//                                          Drive there. It stays open behind, so the browser's Back
//                                          comes back to it
//   onClose: () => …,                      called by close() before it returns
// } ) → { open( opener, { last } ), close(), render( dt ), update(), isOpen, dispose() }
//
// open( opener, { last: true } ) (a plain load's, which opens on it first: main.js) opens with the
// world last picked here already chosen (LAST_WORLD, written on each Drive) and its Drive in focus,
// so a returning player is one tap or Enter from where they were; the first time, the whole Solar
// System with nothing chosen, as any other open. A world you can drive on, tapped or clicked (in the
// scene, its tag or its radio), is driven to at once; its sheet is for the arrow keys and the rest.

const FOV = 40;
const HALF = Math.tan( FOV / 2 * Math.PI / 180 );
// Where a picked body sits: this share of the room left beside (or above) the sheet across.
const FILL = 0.55;
// The camera eases this much of the way per second (as a share left after a second), and stops
// within these of where it's going (scene units, radians).
const EASE = 0.0015;
const NEAR_ENOUGH = 1e-4;
// It opens from farther off and higher up, gliding in for this long (s), as much slower as this (left
// after a second); any touch, or a pick, and it's on its way as ever.
const GLIDE = { time: 4, ease: 0.16, distance: 2.1, yaw: - 0.9, pitch: 0.55 };
// How far round from the Sun a picked body's looked at from (radians): its lit side, with the edge of
// night down one side of it.
const ASIDE = 0.8;
// A picked world's finer pictures are fetched once it's been looked at this long (ms), so running along
// the list with the arrows doesn't fetch every one.
const LINGER = 450;
// A press that moves no more than this (px) is a tap; a small world within this of one (px) is hit.
const TAP = 5;
const REACH = 22;
// The app's phone layouts (style.css, orrery.css).
const NARROW = '(max-width: 760px)';
const LANDSCAPE = '(orientation: landscape) and (max-height: 520px)';
// While a world's picture is on its way.
const STAND_IN = { earth: '#3b6ea8', moon: '#9b9b98', mars: '#b4643d', vesta: '#8e877b', ceres: '#6d6a67', mercury: '#9a8f86', venus: '#c98a4a', phobos: '#6e625a', pluto: '#c9a888', charon: '#8f8b86', enceladus: '#dfe7ee', deimos: '#8a7f74', bennu: '#4a4846' };

export function createOrrery( {
	dialog,
	renderer,
	current = () => 'earth',
	counts = () => null,
	party = () => [],
	spots = () => [],
	earthClosed = () => null,
	sheetExtra = () => null,
	reducedMotion = () => false,
	onDrive = () => {},
	onPlace = () => {},
	onJoin = () => {},
	onPlay = () => {},
	onCity = () => {},
	onClose = () => {},
} ) {

	let isOpen = false;
	let ui = null;
	let gl = null;
	// The body whose sheet is open (null: the whole Solar System), and the drivable world checked in
	// the radiogroup (the game's, until another's picked).
	let chosen = null;
	let picked = current() ?? WORLD_IDS[ 0 ];
	let shownCurrent = null;
	let countsKey = '';
	let partyKey = '';
	// Whether the scene needs drawing again, and whether the camera's where it's going.
	let dirty = true;
	let settled = false;

	// --- the DOM ---

	function el( tag, props = {}, ...children ) {

		const node = document.createElement( tag );
		for ( const [ key, value ] of Object.entries( props ) ) {

			if ( key === 'class' ) node.className = value;
			else if ( key === 'text' ) node.textContent = value;
			else if ( key === 'html' ) node.innerHTML = value;
			else if ( key.startsWith( 'on' ) ) node.addEventListener( key.slice( 2 ), value );
			else if ( value === true ) node.setAttribute( key, '' );
			else if ( value !== false && value !== null && value !== undefined ) node.setAttribute( key, value );

		}

		node.append( ...children );
		return node;

	}

	// A small padlock: a Supporter Pass world's mark (decorative: the name and its sheet say it).
	const LOCK = '<svg viewBox="0 0 12 12" width="10" height="10" aria-hidden="true"><rect x="2" y="5.2" width="8" height="5.8" rx="1.3" fill="currentColor"/><path d="M3.9 5.4V3.9a2.1 2.1 0 0 1 4.2 0v1.5" fill="none" stroke="currentColor" stroke-width="1.4"/></svg>';

	// The rebuilt cities' picture cards (city-cards.js), as the mini games' bubbles are.
	const cityButtons = () => cityCards().map( card => el( 'button', { type: 'button', class: 'orrery-game', 'data-city': card.id, 'aria-label': `Drive in ${ card.name }` },
		el( 'img', { src: card.picture, alt: '', decoding: 'async', draggable: 'false' } ),
		el( 'span', { class: 'orrery-game-name', text: card.name } ) ) );

	function buildUi() {

		const stage = el( 'div', { class: 'orrery-stage', 'aria-hidden': 'true' } );
		const tags = el( 'div', { class: 'orrery-tags', 'aria-hidden': 'true' } );
		const total = el( 'p', { class: 'orrery-total', hidden: true } );
		const close = el( 'button', { type: 'button', class: 'orrery-close', 'aria-label': 'Close the worlds', html: '<svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><path d="M5 5l10 10M15 5L5 15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>' } );
		// What a first-time visitor, a renderer and a screen reader meet first (the dialog's description):
		// what this is for, and that the ground is real.
		// Which worlds are free and which come with the Supporter Pass (a lock on those, left off for a
		// supporter: open's is-pro), said before anything's picked, so a gold name isn't read as a free
		// world's highlight.
		const free = DRIVE_BODIES.filter( body => ! WORLDS[ body.id ]?.pass ).map( body => body.name );
		const intro = el( 'p', { id: 'orrery-intro', class: 'orrery-intro' },
			...free.length === DRIVE_BODIES.length ? [ el( 'span', { text: 'Every world here is free to drive. ' } ) ] : [
				el( 'span', { text: `Free to drive: ${ free.slice( 0, - 1 ).join( ', ' ) } and ${ free.at( - 1 ) }. ` } ),
				el( 'span', { class: 'orrery-intro-pass' }, el( 'span', { class: 'orrery-lock', html: LOCK } ), el( 'span', { text: ' Gold worlds come with the Supporter Pass. ' } ) ),
			],
			el( 'span', { text: 'Every surface is built from real spacecraft maps.' } ) );
		const bar = el( 'header', { class: 'orrery-bar' },
			el( 'h2', { id: 'orrery-title', text: 'Where will you drive?' } ),
			total,
			el( 'p', { class: 'orrery-hint' },
				el( 'span', { class: 'orrery-hint-mouse', text: 'Drag to turn, right-drag to move, scroll to zoom' } ),
				el( 'span', { class: 'orrery-hint-touch', text: 'Drag to turn, two fingers to move and zoom' } ) ),
			close );
		const worlds = el( 'div', { class: 'orrery-worlds', role: 'radiogroup', 'aria-label': 'Worlds you can drive on' } );
		const radios = {};
		for ( const body of DRIVE_BODIES ) {

			radios[ body.id ] = el( 'button', { type: 'button', role: 'radio', 'data-world': body.id, 'aria-checked': 'false', tabindex: '-1' },
				el( 'span', { class: 'orrery-icon', 'aria-hidden': 'true', style: `--at: ${ DRIVE_BODIES.indexOf( body ) }` } ),
				// A world only the Supporter Pass drives on: its name in gold, as a supporter's is.
				el( 'span', { class: `orrery-name${ WORLDS[ body.id ]?.pass ? ' gold-name' : '' }`, text: body.name } ),
				el( 'span', { class: 'orrery-n' } ),
				...WORLDS[ body.id ]?.pass ? [ el( 'span', { class: 'orrery-lock', title: 'Comes with the Supporter Pass', html: LOCK } ) ] : [] );
			worlds.append( radios[ body.id ] );

		}

		const others = el( 'div', { class: 'orrery-others', role: 'group', 'aria-label': 'The rest of the Solar System' } );
		const buttons = {};
		for ( const body of OTHER_BODIES ) {

			buttons[ body.id ] = el( 'button', { type: 'button', 'data-body': body.id, 'aria-label': `${ body.name }, ${ body.ground === 'later' ? 'not in the game yet' : 'no ground to drive on' }`, text: body.name } );
			others.append( buttons[ body.id ] );

		}

		const pick = el( 'div', { class: 'orrery-pick' }, intro, el( 'div', { class: 'orrery-row' }, worlds, others ) );
		const sheet = {
			kicker: el( 'p', { class: 'orrery-kicker' } ),
			name: el( 'h3', { id: 'orrery-sheet-name' } ),
			count: el( 'p', { class: 'orrery-count' } ),
			counted: el( 'p', { class: 'orrery-counted', text: 'Counted: drivers in an area\'s room, who show themselves to drivers nearby. Not anyone on a globe, or only in a party.' } ),
			lede: el( 'p', { class: 'orrery-lede' } ),
			facts: el( 'dl', { class: 'orrery-facts' } ),
			spots: el( 'div', { class: 'orrery-spots' } ),
			// The Earth's: the rebuilt cities' picture cards.
			cities: el( 'div', { class: 'orrery-sheet-cities', role: 'group', 'aria-label': 'Cities to drive in', hidden: true }, ...cityButtons() ),
			// A planet's moons (or a moon's planet and sisters), each picked from here as from the scene.
			moons: el( 'div', { class: 'orrery-moons' } ),
			party: el( 'div', { class: 'orrery-party' } ),
			note: el( 'p', { class: 'orrery-note' } ),
			hint: el( 'p', { class: 'orrery-hint-used' } ),
			// sheetExtra's: the data a world's ground is made from, a line more and its button.
			extra: el( 'div', { class: 'orrery-extra', hidden: true } ),
			source: el( 'p', { class: 'orrery-source' } ),
			drive: el( 'button', { type: 'button', class: 'orrery-drive' } ),
		};
		const content = el( 'div', { class: 'orrery-sheet-body' }, sheet.kicker, sheet.name, sheet.count, sheet.cities, sheet.lede, sheet.facts, sheet.extra, sheet.spots, sheet.moons, sheet.party, sheet.note, sheet.hint, sheet.counted, sheet.source );
		sheet.root = el( 'section', { class: 'orrery-sheet', 'aria-labelledby': 'orrery-sheet-name', hidden: true }, content, el( 'div', { class: 'orrery-go' }, sheet.drive ) );
		// The mini games, each a small picture bubble at the side (Tom, 2026-12-18: "a mini game map on
		// the side ... it doesn't even need a description ... just in the picture with like Mars colony"):
		// one tap drops straight in, as its short link does (play-links.js), not five taps through a world.
		const games = el( 'nav', { class: 'orrery-games', 'aria-label': 'Mini games' },
			el( 'p', { class: 'orrery-games-title', text: 'Mini games' } ),
			...GAMES.filter( game => game.cover ).map( game => el( 'button', { type: 'button', class: 'orrery-game', 'data-game': game.id, 'aria-label': `Play ${ game.title }` },
				el( 'img', { src: game.cover, alt: '', decoding: 'async', draggable: 'false' } ),
				el( 'span', { class: 'orrery-game-name', text: game.short ?? game.title } ) ) ) );
		games.addEventListener( 'click', event => {

			const game = GAMES.find( one => one.id === event.target.closest( '[data-game]' )?.dataset.game );
			if ( ! game ) return;
			closeOrrery();
			onPlay( game );

		} );
		// The cities rebuilt from photos, above the mini games in the same bubbles, once they're in.
		const side = el( 'div', { class: 'orrery-side' }, games );
		if ( cityCards().length ) side.prepend( el( 'nav', { class: 'orrery-cities', 'aria-label': 'Cities to drive in' }, el( 'p', { class: 'orrery-games-title', text: 'Drive a city' } ), ...cityButtons() ) );
		const credit = el( 'p', { class: 'orrery-credit', text: 'Not to scale. Pictures: NASA, USGS, Solar System Scope (CC BY 4.0). The stars are the real ones.' } );

		dialog.replaceChildren( stage, tags, bar, pick, side, sheet.root, credit );
		dialog.classList.add( 'orrery' );
		dialog.setAttribute( 'aria-describedby', 'orrery-intro' );
		dialog.addEventListener( 'click', event => {

			const card = cityCards().find( one => one.id === event.target.closest?.( '[data-city]' )?.dataset.city );
			if ( card ) onCity( card );

		} );

		// The worlds you can drive on: a radiogroup, the arrows moving along it (and round), Home and
		// End to its ends, the sheet following; Enter drives there. A click (or Space) only picks.
		worlds.addEventListener( 'keydown', event => {

			const id = event.target.closest?.( '[role=radio]' )?.dataset.world;
			if ( ! id ) return;
			const at = WORLD_IDS.indexOf( id );
			const to = { ArrowRight: at + 1, ArrowDown: at + 1, ArrowLeft: at - 1, ArrowUp: at - 1, Home: 0, End: WORLD_IDS.length - 1 }[ event.key ];
			if ( to !== undefined ) {

				event.preventDefault();
				const next = WORLD_IDS[ ( to + WORLD_IDS.length ) % WORLD_IDS.length ];
				choose( next );
				radios[ next ].focus();

			} else if ( event.key === 'Enter' ) {

				event.preventDefault();
				drive( id );

			}

		} );
		// A click or a tap on a world you can drive on goes straight to it; the arrows and Space only
		// pick, the sheet following, and Enter drives.
		worlds.addEventListener( 'click', event => {

			// (Space on a radio clicks it with no pointer, detail 0: that only picks, as the arrows do.)
			const id = event.target.closest( '[role=radio]' )?.dataset.world;
			if ( id ) event.detail === 0 ? choose( id ) : tapped( id );

		} );
		others.addEventListener( 'click', event => {

			const id = event.target.closest( '[data-body]' )?.dataset.body;
			if ( id ) choose( id );

		} );
		tags.addEventListener( 'click', event => {

			const id = event.target.closest( '[data-tag]' )?.dataset.tag;
			if ( id ) tappedInScene( id );

		} );
		close.addEventListener( 'click', () => closeOrrery() );
		sheet.drive.addEventListener( 'click', () => chosen && bodyById[ chosen ].world && drive( chosen ) );
		content.addEventListener( 'click', event => {

			const spot = event.target.closest( '[data-spot]' );
			const join = event.target.closest( '[data-join]' );
			const moon = event.target.closest( '[data-moon]' );
			if ( moon ) choose( moon.dataset.moon );
			else if ( spot ) {

				const place = shownSpots.find( item => item.id === spot.dataset.spot )?.place;
				if ( ! place ) return;
				// (A spot's a pick of its world too.)
				chosen && remember( chosen );
				closeOrrery();
				onPlace( place );

			} else if ( join ) {

				closeOrrery();
				onJoin( join.dataset.join );

			} else if ( event.target.closest( '.orrery-extra-go' ) ) {

				// (The rocket's, rocket mode's way to the world: main.js's sheetExtra.)
				const run = event.target.closest( '.orrery-rocket' ) ? extraShown?.rocket?.run : extraShown?.action?.run;
				closeOrrery();
				run?.();

			}

		} );

		// Keys pressed here are the orrery's, never the game's (main.js's would otherwise see an M
		// closing it as one opening it again, and an Esc as unpinning): M closes it, as Esc does (the
		// browser's cancel, below).
		dialog.addEventListener( 'keydown', event => {

			event.stopPropagation();
			if ( isM( event ) ) {

				event.preventDefault();
				closeOrrery();

			}

		} );
		// Esc: an "other body"'s sheet first (back to the whole Solar System), then the orrery. Done
		// here rather than by the browser, so closing is this page's (and synchronous).
		dialog.addEventListener( 'cancel', event => {

			event.preventDefault();
			if ( chosen && ! bodyById[ chosen ].world ) {

				overview();
				radios[ picked ]?.focus();

			} else closeOrrery();

		} );
		// Should the browser close it all the same (a second Esc it won't let a page stop), it's closed.
		dialog.addEventListener( 'close', () => isOpen && closeOrrery() );

		// The scene: dragged to turn, wheeled or pinched to zoom, a tap picking what's under it (a
		// tap on nothing going back to the whole Solar System).
		const pointers = new Map();
		let press = null;
		let pinch = null;
		stage.addEventListener( 'pointerdown', event => {

			glide = 0;
			pointers.set( event.pointerId, { x: event.clientX, y: event.clientY } );
			stage.setPointerCapture?.( event.pointerId );
			// The right or middle button, or Shift, moves the view across instead of turning it.
			const pans = event.button === 1 || event.button === 2 || event.shiftKey;
			if ( pointers.size === 1 ) press = { x: event.clientX, y: event.clientY, moved: 0, pans, at: { x: event.clientX, y: event.clientY }, ...turnOf() };
			else if ( pointers.size === 2 ) {

				press = null;
				pinch = { apart: apart( pointers ), zoom: zoomOf(), mid: middle( pointers ) };

			}

		} );
		stage.addEventListener( 'pointermove', event => {

			const pointer = pointers.get( event.pointerId );
			if ( pointer ) {

				pointer.x = event.clientX;
				pointer.y = event.clientY;

			}

			if ( pinch && pointers.size === 2 ) {

				setZoom( pinch.zoom * pinch.apart / Math.max( 1, apart( pointers ) ) );
				// Two fingers moving together move the view across.
				const mid = middle( pointers );
				pan( mid.x - pinch.mid.x, mid.y - pinch.mid.y );
				pinch.mid = mid;

			} else if ( press && pointer ) {

				const dx = event.clientX - press.x;
				const dy = event.clientY - press.y;
				press.moved = Math.max( press.moved, Math.hypot( dx, dy ) );
				if ( press.moved > TAP ) {

					stage.classList.add( 'dragging' );
					if ( press.pans ) {

						pan( event.clientX - press.at.x, event.clientY - press.at.y );
						press.at = { x: event.clientX, y: event.clientY };

					} else setTurn( press.yaw - dx * 0.005, press.pitch + dy * 0.004 );

				}

			} else if ( event.pointerType === 'mouse' ) stage.classList.toggle( 'pointing', !! bodyAt( event.clientX, event.clientY ) );

		} );
		const lift = event => {

			const wasPress = press && pointers.size === 1 && press.moved <= TAP && event.type === 'pointerup';
			pointers.delete( event.pointerId );
			if ( pointers.size < 2 ) pinch = null;
			stage.classList.remove( 'dragging' );
			if ( wasPress ) {

				const id = bodyAt( event.clientX, event.clientY );
				if ( id ) tappedInScene( id );
				else if ( chosen ) overview();
				else recentre();

			}

			if ( pointers.size === 0 ) press = null;

		};
		stage.addEventListener( 'pointerup', lift );
		stage.addEventListener( 'pointercancel', lift );
		stage.addEventListener( 'contextmenu', event => event.preventDefault() );
		stage.addEventListener( 'wheel', event => {

			event.preventDefault();
			glide = 0;
			setZoom( zoomOf() * Math.exp( event.deltaY * 0.001 ) );

		}, { passive: false } );

		const tagOf = {};
		for ( const body of BODIES ) {

			tagOf[ body.id ] = el( 'button', { type: 'button', tabindex: '-1', class: `orrery-tag${ body.world ? ' drive' : '' }`, 'data-tag': body.id, hidden: true },
				...WORLDS[ body.id ]?.pass ? [ el( 'span', { class: 'orrery-lock', html: LOCK } ) ] : [],
				el( 'span', { text: body.name, ...( WORLDS[ body.id ]?.pass ? { class: 'gold-name' } : {} ) } ), el( 'span', { class: 'orrery-tag-n' } ) );
			tags.append( tagOf[ body.id ] );

		}

		return { stage, tags, tagOf, total, close, worlds, radios, others, buttons, pick, side, sheet, credit };

	}

	const isM = event => event.code === 'KeyM' && ! event.ctrlKey && ! event.metaKey && ! event.altKey && ! event.repeat;
	const middle = pointers => {

		const [ a, b ] = [ ...pointers.values() ];
		return { x: ( a.x + b.x ) / 2, y: ( a.y + b.y ) / 2 };

	};
	const apart = pointers => {

		const [ a, b ] = [ ...pointers.values() ];
		return Math.hypot( a.x - b.x, a.y - b.y );

	};

	// While it's open, keys whose focus has fallen out of it (to the page's body) aren't the game's
	// either; M there closes it too.
	function guard( event ) {

		if ( ! isOpen || dialog.contains( event.target ) ) return;
		event.stopPropagation();
		if ( isM( event ) ) {

			event.preventDefault();
			closeOrrery();

		}

	}

	// --- the sheet ---

	let shownSpots = [];

	function choose( id ) {

		const body = bodyById[ id ];
		if ( ! body ) return;
		if ( body.world ) picked = id;
		const changed = chosen !== id;
		// (Within a planet's family, framed whole, the view's left as it was turned.)
		const moved = changed && ! ( systemOf( id ) && systemOf( id ) === systemOf( chosen ) );
		chosen = id;
		glide = 0;
		sharpen( id );
		familyPictures( id );
		if ( moved ) {

			near.turn = near.tilt = 0;
			near.zoom = 1;

		}

		markRadios();
		for ( const [ other, button ] of Object.entries( ui.buttons ) ) button.classList.toggle( 'is-chosen', other === id );
		fill( id );
		ui.sheet.root.hidden = false;
		dialog.classList.add( 'has-sheet' );
		// (On a phone the worlds are one row, scrolled along: the picked one brought into it.)
		( ui.radios[ id ] ?? ui.buttons[ id ] )?.scrollIntoView?.( { inline: 'center', block: 'nearest', behavior: reducedMotion() ? 'auto' : 'smooth' } );
		changed && ui.sheet.root.querySelector( '.orrery-sheet-body' ).scrollTo?.( 0, 0 );
		relayout();

	}

	// A body tapped (on the stage, its tag or its button): a world you can drive on is driven to at once,
	// with no sheet in between; anything else (the Sun, a planet with no ground), and the Earth when
	// it's used up for today (its sheet says so), opens its sheet.
	function tapped( id ) {

		if ( bodyById[ id ]?.world && ! ( id === 'earth' && earthState() === 'used-up' ) ) drive( id );
		else choose( id );

	}

	// A planet with a moon you can drive on (the Earth and the Moon, Mars and Phobos): its own, which
	// its moons' views frame whole; null for the rest.
	function systemOf( id ) {

		const body = bodyById[ id ];
		const planet = body?.parent ?? id;
		return bodyById[ planet ]?.world && moonsOf( planet ).some( moon => moon.world ) ? planet : null;

	}

	// A body tapped in the scene (or its tag there): over the whole family, the Earth or Mars (or its
	// moon) first frames that planet with its moons, its sheet open, so either can be picked there
	// (the Moon's too small to hit beside the Earth from that far); once in, a tap on one drives it,
	// as anywhere else. The world list's buttons go straight on, the Moon having its own.
	function tappedInScene( id ) {

		const system = systemOf( id );
		if ( system && systemOf( chosen ) !== system ) choose( system );
		else tapped( id );

	}

	function overview() {

		chosen = null;
		sharpen( null );
		for ( const button of Object.values( ui.buttons ) ) button.classList.remove( 'is-chosen' );
		ui.sheet.root.hidden = true;
		dialog.classList.remove( 'has-sheet' );
		relayout();

	}

	function markRadios() {

		const here = current();
		for ( const [ id, radio ] of Object.entries( ui.radios ) ) {

			radio.setAttribute( 'aria-checked', String( id === picked ) );
			radio.tabIndex = id === picked ? 0 : - 1;
			radio.classList.toggle( 'is-here', id === here );

		}

	}

	// "3 driving now", "Driving with others is off there today", or nothing (no counts: live is off).
	function countOf( id ) {

		const worlds = counts();
		const world = worlds?.[ id ];
		if ( ! world ) return null;
		if ( world.on === false ) return { off: true, text: 'Driving with others is off there today' };
		const total = Number.isFinite( world.total ) ? Math.max( 0, world.total ) : 0;
		return { total, text: `${ total } driving now` };

	}

	function fill( id ) {

		const body = bodyById[ id ];
		const { sheet } = ui;
		const drivable = !! body.world;
		const here = drivable && id === current();
		sheet.kicker.textContent = here ? 'You\'re here' : drivable ? 'You can drive here' : body.ground === 'later' ? 'Not in the game yet' : 'No ground to drive on';
		sheet.kicker.classList.toggle( 'yes', drivable );
		sheet.name.textContent = body.heading;
		sheet.lede.textContent = body.lede;

		const share = body.gravity / EARTH_GRAVITY * 100;
		const facts = [
			[ 'Gravity', share >= 10 ? `${ Math.round( share ) }%` : share >= 1 ? `${ share.toFixed( 1 ) }%` : `${ +share.toPrecision( 1 ) }%`, 'of Earth\'s' ],
			[ 'Radius', body.radius.toLocaleString( 'en-GB' ), 'km' ],
			[ 'A day', body.day, '' ],
			body.parent && ! drivable ? [ 'Goes round', bodyById[ body.parent ].name, '' ] : [ 'From the Sun', String( body.au ), 'AU' ],
		];
		sheet.facts.replaceChildren( ...facts.map( ( [ name, value, unit ] ) => el( 'div', {},
			el( 'dt', { text: name } ),
			el( 'dd', {}, value, unit ? ' ' : '', unit ? el( 'small', { text: unit } ) : '' ) ) ) );

		sheet.cities.hidden = id !== 'earth' || ! cityCards().length;
		shownSpots = drivable ? ( spots( id ) ?? [] ).slice( 0, 4 ) : [];
		const many = drivable && id !== 'earth' ? PLACES_ON[ id ]?.length : 0;
		sheet.spots.hidden = ! shownSpots.length;
		sheet.spots.replaceChildren( ...( shownSpots.length ? [
			el( 'h4', { text: many ? `${ many } named places, including` : 'A few of the places' } ),
			el( 'ul', {}, ...shownSpots.map( spot => el( 'li', {}, el( 'button', { type: 'button', 'data-spot': spot.id, text: spot.name } ) ) ) ),
		] : [] ) );

		// Its moons (or, for a moon, its planet and its sisters).
		const family = body.parent ? [ bodyById[ body.parent ], ...moonsOf( body.parent ).filter( other => other.id !== id ) ] : moonsOf( id );
		sheet.moons.hidden = ! family.length;
		sheet.moons.replaceChildren( ...( family.length ? [
			el( 'h4', { text: body.parent ? `${ bodyById[ body.parent ].name } and its moons` : family.length === 1 ? 'Its moon' : 'Its moons' } ),
			el( 'ul', {}, ...family.map( other => el( 'li', {}, el( 'button', { type: 'button', 'data-moon': other.id,
				'aria-label': `${ other.name }, ${ other.world ? 'you can drive here' : other.ground === 'later' ? 'not in the game yet' : 'no ground to drive on' }`,
				text: `${ other.world ? '★ ' : '' }${ other.name }` } ) ) ) ),
		] : [] ) );

		// The Earth with none this visit: used up for today (Drive says why: boot.js's notice), or a
		// reload away (a plain load, or a page opened on another world's link), which is said, as it
		// spends one of the day's free Earth drives.
		const shut = id === 'earth' ? earthState() : null;
		const closed = shut === 'used-up';
		// A world driven in gravity not its own (Phobos's, too weak: worlds.js's realGravity) says so.
		const pull = body.gameGravity && Math.abs( body.gameGravity - body.gravity ) > 0.01
			? `Its own gravity is only ${ body.gravity } m/s²: anything faster than about 41 km/h would fly off it for good. You drive it in the Moon's, ${ +body.gameGravity.toFixed( 2 ) } m/s².`
			: `Gravity there is ${ +body.gravity.toFixed( 2 ) } m/s²${ body.gravity > 0.75 * EARTH_GRAVITY ? ', nearly the Earth\'s.' : ', so every bump is a long, slow hop.' }`;
		sheet.note.textContent = ! drivable ? ( body.ground === 'later' ? 'Coming later, maybe.' : 'Nothing to land on.' )
			: closed ? 'The Earth is used up for today: this visit\'s Earth drives are spent.'
				: shut ? `City Drive is free there; the real 3D Earth has one free ${ EARTH_ONCE ? 'try' : 'drive a day' }. Picking it reloads the page.`
					: WORLDS[ id ]?.pass && ! isPro() ? `For supporters: ${ WORLDS[ id ].the } comes with the Supporter Pass. ${ pull.replace( /, (nearly|so every)[^.]*\.$/, '.' ) }`
						: id !== 'earth' ? pull : '';
		sheet.note.classList.toggle( 'closed', closed );
		sheet.hint.textContent = shut === 'later-hint' ? `Today's free ${ EARTH_ONCE ? 'try of' : 'drive on' } the real 3D Earth may be used up.` : '';
		fillExtra( id );
		sheet.source.textContent = body.credit ?? '';

		sheet.drive.hidden = ! drivable;
		sheet.drive.parentElement.hidden = ! drivable;
		if ( drivable ) {

			sheet.drive.replaceChildren(
				el( 'span', { text: here ? `Back to ${ WORLDS[ id ].the }` : `${ WORLDS[ id ]?.pass && ! isPro() ? '⭐ ' : '' }Drive ${ onWorld( id ) }` } ),
				el( 'span', { 'aria-hidden': 'true', text: '→' } ) );

		}

		fillCount();
		partyKey = '';
		fillParty();

	}

	// The Earth's state this visit, from earthClosed(): null (open), 'later' (a reload away),
	// 'later-hint' (the same, and the last Earth visit here was turned away today) or 'used-up'.
	function earthState() {

		const shut = earthClosed();
		if ( ! shut ) return null;
		if ( shut === true || shut.usedUp ) return 'used-up';
		return shut.hint ? 'later-hint' : 'later';

	}

	// sheetExtra's lines and button for world `id` (asked afresh each time: what's been found there
	// changes as you drive). One that throws leaves the sheet without them rather than broken.
	let extraShown = null;
	function fillExtra( id ) {

		const { sheet } = ui;
		let extra = null;
		try {

			extra = bodyById[ id ].world ? sheetExtra( id ) ?? null : null;

		} catch ( err ) {

			console.error( err );

		}

		extraShown = extra;
		const action = extra?.action?.label && typeof extra.action.run === 'function' ? extra.action : null;
		const rocket = extra?.rocket?.label && typeof extra.rocket.run === 'function' ? extra.rocket : null;
		sheet.extra.hidden = ! extra || ! ( extra.data || extra.text || action || rocket );
		sheet.extra.replaceChildren( ...( sheet.extra.hidden ? [] : [
			extra.data ? el( 'p', { class: 'orrery-data', text: extra.data } ) : '',
			extra.text || action ? el( 'p', { class: 'orrery-extra-line' },
				el( 'span', { text: extra.text ?? '' } ),
				action ? el( 'button', { type: 'button', class: 'orrery-extra-go', text: action.label } ) : '' ) : '',
			rocket ? el( 'p', { class: 'orrery-extra-line' }, el( 'span', { text: 'Or get there the fun way.' } ), el( 'button', { type: 'button', class: 'orrery-extra-go orrery-rocket', text: rocket.label } ) ) : '',
		] ) );

	}

	function fillCount() {

		const { sheet } = ui;
		const count = chosen && bodyById[ chosen ].world ? countOf( chosen ) : null;
		sheet.count.hidden = ! count;
		sheet.counted.hidden = ! count || count.off;
		sheet.count.textContent = count?.text ?? '';
		sheet.count.classList.toggle( 'off', !! count?.off );

	}

	// The party on the chosen world: those driving there (Join), and those looking at its globe.
	function fillParty() {

		const { sheet } = ui;
		const members = chosen && bodyById[ chosen ].world ? party() ?? [] : [];
		const there = members.filter( member => member.world === chosen && ! member.away );
		const looking = members.filter( member => member.away && member.globe === chosen );
		const key = JSON.stringify( [ chosen, there.map( member => [ member.pid, member.name ] ), looking.map( member => [ member.pid, member.name ] ) ] );
		if ( key === partyKey ) return;
		partyKey = key;
		const had = document.activeElement?.dataset?.join;
		sheet.party.hidden = ! there.length && ! looking.length;
		sheet.party.replaceChildren( ...( sheet.party.hidden ? [] : [
			el( 'h4', { text: 'Your party here' } ),
			el( 'ul', {},
				...there.map( member => el( 'li', {}, el( 'button', { type: 'button', 'data-join': member.pid, 'aria-label': `Join ${ member.name }` }, el( 'span', { text: member.name } ), el( 'span', { class: 'orrery-join', 'aria-hidden': 'true', text: 'Join' } ) ) ) ),
				...looking.map( member => el( 'li', { class: 'orrery-looking', text: `${ member.name } · on its globe` } ) ) ),
		] ) );
		if ( had ) sheet.party.querySelector( `[data-join="${ CSS.escape( had ) }"]` )?.focus();

	}

	// Each world's count, on its radio (in its name), its tag, the sheet and the total.
	function fillCounts() {

		const worlds = counts();
		const key = worlds ? WORLD_IDS.map( id => `${ worlds[ id ]?.on }:${ worlds[ id ]?.total }` ).join( ',' ) : '';
		if ( key === countsKey ) return;
		countsKey = key;
		let sum = 0;
		for ( const body of DRIVE_BODIES ) {

			const count = countOf( body.id );
			const n = count && ! count.off ? count.total : null;
			if ( n ) sum += n;
			ui.radios[ body.id ].setAttribute( 'aria-label', n === null ? body.name : `${ body.name }, ${ n } driving now` );
			ui.radios[ body.id ].querySelector( '.orrery-n' ).textContent = n ? String( n ) : '';
			ui.tagOf[ body.id ].querySelector( '.orrery-tag-n' ).textContent = n ? ` · ${ n }` : '';

		}

		ui.total.hidden = ! worlds;
		ui.total.textContent = `${ sum } driving now`;
		fillCount();
		dirty = true;

	}

	function drive( id ) {

		remember( id );
		closeOrrery();
		onDrive( id );

	}

	// The world picked, for the next plain load's first open (open's `last`).
	function remember( id ) {

		if ( bodyById[ id ]?.world ) writeStored( LAST_WORLD, id );

	}

	// --- the scene (built the first time it opens; freed as the page goes) ---

	const camera = new PerspectiveCamera( FOV, 1, 0.01, 2000 );
	const raycaster = new Raycaster();
	const ndc = new Vector2();
	const size = new Vector2( 1, 1 );
	const seen = new Vector2( 0, 0 );
	const _v = new Vector3();
	const _v2 = new Vector3();
	const _target2 = new Vector3();
	const _target = new Vector3();
	const _offset = new Vector3();
	const clearColour = new Color();
	// The overview's turn and zoom, and a picked body's (from where the Sun lights it).
	// The whole family's view: turned, tilted, zoomed and moved across (`centre`, on the ecliptic).
	const view = { yaw: - 0.5, pitch: 0.62, zoom: 1, centre: new Vector3() };
	// How far it may be moved from the Sun (scene units: past Neptune's orbit).
	const ROAM = 44;
	const near = { turn: 0, tilt: 0, zoom: 1 };
	const look = { target: new Vector3(), distance: 58, yaw: - 0.5, pitch: 0.62 };
	// How much of the opening glide is left (s: GLIDE).
	let glide = 0;
	// The room the scene has beside the sheet and above the dock: its middle's offset from the
	// screen's middle, and its smaller side (px).
	const room = { x: 0, y: 0, across: 1, aspect: 1 };

	function turnOf() {

		return chosen ? { yaw: near.turn, pitch: near.tilt } : { yaw: view.yaw, pitch: view.pitch };

	}

	function setTurn( yaw, pitch ) {

		if ( chosen ) {

			near.turn = yaw;
			near.tilt = Math.min( 1.25, Math.max( - 1.6, pitch ) );

		} else {

			// From above or below the ecliptic, as you like: all the way round but over the poles.
			view.yaw = yaw;
			view.pitch = Math.min( 1.5, Math.max( - 1.5, pitch ) );

		}

		dirty = true;

	}

	const zoomOf = () => chosen ? near.zoom : view.zoom;
	function setZoom( zoom ) {

		if ( chosen ) near.zoom = Math.min( 9, Math.max( 0.4, zoom ) );
		else {

			view.zoom = Math.min( 2.6, Math.max( 0.06, zoom ) );
			if ( view.zoom < 0.5 ) familyPictures( null );

		}

		dirty = true;

	}

	// A drag of (dx, dy) px moving the whole family's view across the ecliptic, as if the plane were
	// dragged under the pointer (a body picked, it's followed instead: the drag turns).
	function pan( dx, dy ) {

		if ( chosen ) return setTurn( turnOf().yaw - dx * 0.005, turnOf().pitch + dy * 0.004 );
		const scale = look.distance * 2 * HALF / Math.max( 1, size.y );
		const [ s, c ] = [ Math.sin( look.yaw ), Math.cos( look.yaw ) ];
		// Across the screen, and into it (on the plane: further for a flatter view, to a point).
		const into = scale / Math.max( 0.35, Math.abs( Math.sin( look.pitch ) ) );
		const up = Math.sign( Math.sin( look.pitch ) || 1 );
		view.centre.x += - s * dx * scale - c * dy * into * up;
		view.centre.z += c * dx * scale - s * dy * into * up;
		if ( view.centre.length() > ROAM ) view.centre.setLength( ROAM );
		dirty = true;

	}

	// Back to the Sun in the middle (a tap on nothing, with nothing picked).
	function recentre() {

		if ( view.centre.lengthSq() === 0 ) return;
		view.centre.set( 0, 0, 0 );
		dirty = true;

	}

	function glowTexture( inner, outer ) {

		const canvas = document.createElement( 'canvas' );
		canvas.width = canvas.height = 128;
		const context = canvas.getContext( '2d' );
		const gradient = context.createRadialGradient( 64, 64, 0, 64, 64, 64 );
		gradient.addColorStop( 0, inner );
		gradient.addColorStop( 0.25, outer );
		gradient.addColorStop( 1, 'rgba(0,0,0,0)' );
		context.fillStyle = gradient;
		context.fillRect( 0, 0, 128, 128 );
		const texture = new CanvasTexture( canvas );
		texture.colorSpace = SRGBColorSpace;
		return texture;

	}

	// A body's orbit, as orrery-bodies.js gives it: its ellipse's axes in the scene (P towards its
	// nearest the Sun, or its planet, Q a quarter round ahead), so a point on it is P·x + Q·y. The
	// ecliptic's x, y and north are the scene's x, -z and y.
	function frameOf( body ) {

		const rad = Math.PI / 180;
		const [ O, w, i ] = [ ( body.node ?? 0 ) * rad, ( body.peri ?? 0 ) * rad, ( body.i ?? 0 ) * rad ];
		const toScene = ( x, y, z ) => new Vector3( x, z, - y );
		const e = Math.min( 0.9, body.e ?? 0 );
		return {
			a: body.orbit, e, b: body.orbit * Math.sqrt( 1 - e * e ),
			P: toScene( Math.cos( O ) * Math.cos( w ) - Math.sin( O ) * Math.sin( w ) * Math.cos( i ), Math.sin( O ) * Math.cos( w ) + Math.cos( O ) * Math.sin( w ) * Math.cos( i ), Math.sin( w ) * Math.sin( i ) ),
			Q: toScene( - Math.cos( O ) * Math.sin( w ) - Math.sin( O ) * Math.cos( w ) * Math.cos( i ), - Math.sin( O ) * Math.sin( w ) + Math.cos( O ) * Math.cos( w ) * Math.cos( i ), Math.cos( w ) * Math.sin( i ) ),
		};

	}

	// Where along its ellipse a body is at its mean anomaly M (radians): Kepler's equation solved for
	// the eccentric anomaly by Newton's method (a few steps are plenty below e 0.25), so it runs
	// faster near the Sun, as it should.
	function along( frame, M, out ) {

		// (A comet's long thin one starts from the far end and takes a few more.)
		let E = frame.e > 0.7 ? Math.PI : M;
		for ( let k = frame.e > 0.7 ? 14 : 4; k > 0; k -- ) E -= ( E - frame.e * Math.sin( E ) - M ) / ( 1 - frame.e * Math.cos( E ) );
		const x = frame.a * ( Math.cos( E ) - frame.e );
		const y = frame.b * Math.sin( E );
		frame.E = E;
		return out.copy( frame.P ).multiplyScalar( x ).addScaledVector( frame.Q, y );

	}

	function orbitOf( frame, colour, opacity ) {

		const points = new Float32Array( 257 * 3 );
		for ( let i = 0; i <= 256; i ++ ) {

			const E = i / 256 * Math.PI * 2;
			_v.copy( frame.P ).multiplyScalar( frame.a * ( Math.cos( E ) - frame.e ) ).addScaledVector( frame.Q, frame.b * Math.sin( E ) );
			points.set( [ _v.x, _v.y, _v.z ], i * 3 );

		}

		return orbitLine( points, colour, opacity );

	}

	// Vesta's and Ceres's shapes: the sphere moved out or in by their heights (1° grid, rows from
	// 90° N, columns from 180° W, each the middle of its cell), read where each vertex's uv puts it.
	async function shape( geometry, { url, step, radius }, signal ) {

		const response = await fetch( url, { signal } );
		if ( ! response.ok ) throw new Error( `${ url }: ${ response.status }` );
		const data = new DataView( await response.arrayBuffer() );
		const heights = new Float32Array( 360 * 180 );
		for ( let i = 0; i < heights.length; i ++ ) heights[ i ] = data.getInt16( i * 2, true ) * step;
		const at = ( lat, lon ) => {

			const fr = Math.min( 179, Math.max( 0, 89.5 - lat ) );
			const fc = ( ( lon + 179.5 ) % 360 + 360 ) % 360;
			const r0 = Math.floor( fr ), c0 = Math.floor( fc ), r1 = Math.min( 179, r0 + 1 ), c1 = ( c0 + 1 ) % 360;
			const a = fr - r0, b = fc - c0;
			const h = ( r, c ) => heights[ r * 360 + c ];
			return ( h( r0, c0 ) * ( 1 - b ) + h( r0, c1 ) * b ) * ( 1 - a ) + ( h( r1, c0 ) * ( 1 - b ) + h( r1, c1 ) * b ) * a;

		};

		const position = geometry.attributes.position;
		const uv = geometry.attributes.uv;
		for ( let i = 0; i < position.count; i ++ ) {

			_v.fromBufferAttribute( position, i ).multiplyScalar( 1 + at( uv.getY( i ) * 180 - 90, uv.getX( i ) * 360 - 180 ) / radius );
			position.setXYZ( i, _v.x, _v.y, _v.z );

		}

		position.needsUpdate = true;
		geometry.computeVertexNormals();
		geometry.boundingSphere = null;
		geometry.computeBoundingSphere();

	}

	function buildScene() {

		const scene = new Scene();
		const loading = new AbortController();
		const pixelRatio = renderer.getPixelRatio();
		const small = smallScreen();

		// The sky, the Sun, the asteroid belt and the comet (orrery-look.js).
		const sky = makeSky( { pixelRatio } );
		scene.add( sky.group );
		fetch( `${ ORRERY_FILES }stars.bin`, { signal: loading.signal } )
			.then( response => response.ok ? response.arrayBuffer() : Promise.reject( new Error( `stars.bin: ${ response.status }` ) ) )
			.then( buffer => {

				sky.addStars( buffer );
				dirty = true;

			} ).catch( () => {} );
		const sun = makeSun( SUN );
		scene.add( sun );
		const belt = makeBelt( { ...BELT, count: small ? BELT.count / 2 : BELT.count, rocks: small ? 300 : 900, outer: small ? { ...KUIPER, count: KUIPER.count / 2 } : KUIPER, pixelRatio } );
		scene.add( belt );
		const comet = { ...makeComet(), frame: frameOf( COMET ), angle: COMET.start * Math.PI / 180 };
		scene.add( comet.group );

		const loader = new TextureLoader();
		// A picture into one of a surface's uniforms (and `on`, if it has one, to 1), once it's in.
		const into = ( url, uniforms, name, on = null, { most = 1024, ...options } = {} ) => loader.load( url, texture => {

			if ( loading.signal.aborted ) return texture.dispose();
			if ( small ) shrink( texture, most );
			uniforms[ name ].value?.image?.width === 1 && name === 'map' && uniforms[ name ].value.dispose();
			uniforms[ name ].value = asSurface( texture, { anisotropy, ...options } );
			if ( on ) uniforms[ on ].value = 1;
			dirty = true;

		} );
		loader.load( `${ ORRERY_FILES }milky-way.webp`, texture => {

			if ( loading.signal.aborted ) return texture.dispose();
			sky.addMap( texture );
			dirty = true;

		} );
		const anisotropy = Math.min( 4, renderer.capabilities.getMaxAnisotropy() );
		const halo = glowTexture( 'rgba(255,210,63,0.0)', 'rgba(255,210,63,0.13)' );
		const bodies = {};
		// Each planet before its moons, so a moon's orbit has its planet's pivot to go round (Enceladus is
		// listed with the worlds you can drive on, before Saturn).
		for ( const body of BODIES.toSorted( ( a, b ) => Boolean( a.parent ) - Boolean( b.parent ) ) ) {

			const pivot = new Group();
			const geometry = new SphereGeometry( body.size, ...( body.shape ? [ 192, 96 ] : body.parent && ! body.world ? [ 48, 24 ] : [ 96, 48 ] ) );
			// (Uranus's rings are too thin and dark to shade it.)
			const rings = body.rings ? { inner: body.size * body.rings.inner, outer: body.size * body.rings.outer } : null;
			const material = planetMaterial( {
				id: body.id, kind: body.id === 'earth' ? 'earth' : body.gas ? 'gas' : 'rock', gain: body.gain,
				colour: body.colour ?? STAND_IN[ body.id ], rings: rings && ! body.rings.faint ? rings : null,
			} );
			// (A giant's moons are specks from here: theirs wait till they're looked at, familyPictures.)
			// (On a phone the worlds you can drive on are smaller still till they're picked: sharpen. Not the Earth,
			// which it opens beside.)
			const picture = () => into( body.picture, material.uniforms, 'map', null, { most: waitsSharp( body ) ? 512 : 1024 } );
			const waits = body.parent && ! body.world ? picture : null;
			if ( ! waits ) picture();
			if ( body.id === 'earth' ) {

				into( `${ ORRERY_FILES }earth-clouds.webp`, material.uniforms, 'clouds', 'cloudsOn', { colour: false, format: RedFormat } );
				into( `${ ORRERY_FILES }earth-lights.webp`, material.uniforms, 'lights', 'lightsOn' );

			}

			if ( body.shape ) shape( geometry, body.shape, loading.signal ).then( () => dirty = true, () => {} );
			const mesh = new Mesh( geometry, material );
			mesh.userData.id = body.id;
			// Leaning as it does (`tilt`), it turns about its own pole, its rings round its middle.
			const lean = new Group();
			lean.rotation.x = ( body.tilt ?? 0 ) * Math.PI / 180;
			lean.add( mesh );
			pivot.add( lean );
			if ( rings ) {

				const ring = ringMesh( { ...rings, size: body.size, faint: body.rings.faint } );
				lean.add( ring );
				if ( ! body.rings.faint ) loader.load( `${ ORRERY_FILES }saturn-rings.webp`, texture => {

					if ( loading.signal.aborted ) return texture.dispose();
					texture.colorSpace = SRGBColorSpace;
					texture.anisotropy = anisotropy;
					ring.material.uniforms.map.value = material.uniforms.rings.value = texture;
					ring.material.uniforms.on.value = material.uniforms.ringsOn.value = 1;
					dirty = true;

				} );

			}

			const air = airMesh( body.id, body.size );
			if ( air ) pivot.add( air );

			// The worlds you can drive on wear a faint yellow halo, so they read from far out.
			let glowing = null;
			if ( body.world ) {

				glowing = new Sprite( new SpriteMaterial( { map: halo, blending: AdditiveBlending, depthWrite: false, transparent: true } ) );
				glowing.scale.setScalar( Math.max( body.size * 5, 1.1 ) );
				pivot.add( glowing );

			}

			// A moon's orbit goes round its planet with it (the planet's pivot, which doesn't spin).
			const home = body.parent ? bodies[ body.parent ].pivot : scene;
			home.add( pivot );
			const frame = frameOf( body );
			const line = orbitOf( frame, body.world ? 0xffc23a : 0x6f8fd0, body.parent ? ( body.world ? 0.34 : 0.24 ) : body.world ? 0.4 : 0.32 );
			home.add( line );
			// Kepler's third law, squeezed: the further out, the slower round.
			bodies[ body.id ] = {
				body, pivot, mesh, halo: glowing, frame, line, waits,
				angle: ( body.start ?? 0 ) * Math.PI / 180,
				pace: body.pace ?? 0.9 * Math.pow( 9.6 / body.orbit, 1.5 ),
				screen: new Vector3(), shown: false, tagAt: [ NaN, NaN ],
			};

		}

		const list = Object.values( bodies );
		const meshes = list.map( entry => entry.mesh );
		place( list, 0, 0 );
		moveComet( comet, 0 );
		const rank = ( { body } ) => ! body.world ? 1 : WORLDS[ body.id ]?.pass ? 2 : 0;
		const byTag = list.toSorted( ( a, b ) => rank( a ) - rank( b ) );
		return { scene, bodies, list, byTag, meshes, belt, sun, sky, comet, loading, loader, anisotropy };

	}

	// The giants' moons' pictures: `of`'s (a planet, or one of its moons), or everyone's (null).
	function familyPictures( of ) {

		const planet = of && ( bodyById[ of ].parent ?? of );
		for ( const entry of gl?.list ?? [] ) if ( entry.waits && ( ! planet || entry.body.parent === planet ) ) {

			entry.waits();
			entry.waits = null;

		}

	}

	// The worlds sharpen() gives a phone's finer picture to.
	const waitsSharp = body => !! body.world && body.id !== 'earth';

	// A phone's pictures, no wider than `most` (half as wide is a quarter of the memory).
	function shrink( texture, most ) {

		const { image } = texture;
		if ( ! ( image?.width > most ) ) return;
		const canvas = document.createElement( 'canvas' );
		canvas.width = most;
		canvas.height = Math.round( image.height * most / image.width );
		const context = canvas.getContext( '2d' );
		context.imageSmoothingQuality = 'high';
		context.drawImage( image, 0, 0, canvas.width, canvas.height );
		texture.image = canvas;
		// The canvas's own memory, given back once the graphics card has the picture.
		texture.onUpdate = () => {

			canvas.width = canvas.height = 0;
			texture.onUpdate = null;

		};

	}

	function freeScene() {

		if ( ! gl ) return;
		dull();
		gl.loading.abort();
		const textures = new Set();
		gl.scene.traverse( object => {

			object.geometry?.dispose();
			object.isInstancedMesh && object.dispose();
			for ( const material of [ object.material ].flat().filter( Boolean ) ) {

				if ( material.map ) textures.add( material.map );
				freeTextures( material, textures );
				material.dispose();

			}

		} );
		for ( const texture of textures ) texture.dispose();
		gl = null;

	}

	// A phone's screen (either way up): fewer rocks, and none of the biggest pictures (its memory).
	const smallScreen = () => matchMedia( '(pointer: coarse)' ).matches || Math.min( innerWidth, innerHeight ) <= 520;

	// A picked world up close: how its ground slopes, so its mountains and craters catch the light, and on a
	// computer its picture four times as fine (the game's own, which it'd fetch to drive there anyway), on a phone the
	// orrery's at its full size. One world's at a time, let go as another's picked.
	let fine = null;
	function sharpen( id ) {

		if ( fine?.id === id ) return;
		dull();
		const body = id && bodyById[ id ];
		if ( ! gl || ! body?.world ) return;
		const { uniforms } = gl.bodies[ id ].mesh.material;
		const { loader, anisotropy } = gl;
		const mine = fine = { id, uniforms, flat: uniforms.relief.value, coarse: null, textures: [], timer: setTimeout( () => {

			const take = ( url, options, use ) => loader.load( url, texture => {

				if ( fine !== mine ) return texture.dispose();
				mine.textures.push( asSurface( texture, { anisotropy, ...options } ) );
				use( texture );
				dirty = true;

			} );
			if ( WORLDS[ id ].heights ) take( `${ ORRERY_FILES }${ id }-relief.webp`, { colour: false, format: RGFormat }, texture => {

				uniforms.relief.value = texture;
				uniforms.reliefOn.value = body.relief ?? 0.7;

			} );
			const picture = smallScreen() ? waitsSharp( body ) && body.picture : ! navigator.connection?.saveData && ( id === 'earth' ? '/earth/colour.webp' : WORLDS[ id ].picture );
			if ( picture ) take( picture, {}, texture => {

				mine.coarse = uniforms.map.value;
				uniforms.map.value = texture;

			} );

		}, LINGER ) };

	}

	function dull() {

		if ( ! fine ) return;
		clearTimeout( fine.timer );
		fine.uniforms.reliefOn.value = 0;
		// (Not left holding a slope that's let go of: the next frame would put it back on the graphics card.)
		fine.uniforms.relief.value = fine.flat;
		if ( fine.coarse ) fine.uniforms.map.value = fine.coarse;
		for ( const texture of fine.textures ) texture.dispose();
		fine = null;

	}

	function moveComet( comet, dt ) {

		comet.angle = ( comet.angle + COMET.pace * dt ) % ( Math.PI * 2 );
		along( comet.frame, comet.angle + 0.002, _v2 );
		along( comet.frame, comet.angle, _v );
		comet.place( _v, _v2.sub( _v ) );

	}

	// Each body along its orbit (and turning on its axis) after `dt` at `speed`.
	function place( list, dt, speed ) {

		for ( const entry of list ) {

			entry.angle = ( entry.angle + entry.pace * speed * dt ) % ( Math.PI * 2 );
			along( entry.frame, entry.angle, entry.pivot.position );
			entry.line.userData.head.value = entry.frame.E / ( Math.PI * 2 );
			entry.mesh.rotation.y += entry.body.spin * dt * speed * 5;

		}

	}

	// --- the layout: where the scene has room (read only when it changes, never each frame) ---

	function relayout() {

		if ( ! isOpen ) return;
		renderer.getSize( size );
		seen.copy( size );
		const [ w, h ] = [ size.x, size.y ];
		const box = { left: 0, top: 0, right: w, bottom: h };
		const pick = ui.pick.getBoundingClientRect();
		const narrow = matchMedia( NARROW ).matches;
		const landscape = matchMedia( LANDSCAPE ).matches;
		box.top = Math.min( h * 0.5, pick.bottom );
		if ( chosen ) {

			const sheet = ui.sheet.root.getBoundingClientRect();
			if ( narrow && ! landscape ) box.bottom = Math.max( box.top + 80, sheet.top );
			else box.right = Math.max( 80, sheet.left );

		} else if ( narrow && ! landscape ) {

			// (The bubbles are along the bottom there: the family's between them and the worlds.)
			box.bottom = Math.max( box.top + 80, ui.side.getBoundingClientRect().top );

		}

		// On a wide screen a picked body goes beside the lists or below them, whichever has more room.
		if ( chosen && ! narrow && Math.min( box.right - pick.right, h - 60 ) > Math.min( box.right, h - pick.bottom ) ) {

			box.left = pick.right;
			box.top = 60;

		}

		room.x = w / 2 - ( box.left + box.right ) / 2;
		room.y = h / 2 - ( box.top + box.bottom ) / 2;
		room.across = Math.max( 60, Math.min( box.right - box.left, box.bottom - box.top ) );
		room.aspect = ( box.right - box.left ) / Math.max( 1, box.bottom - box.top );
		camera.aspect = w / h;
		camera.setViewOffset( w, h, room.x, room.y, w, h );
		camera.updateProjectionMatrix();
		settled = false;
		dirty = true;

	}

	// Where the camera's going: round the whole family, or at a picked body from its sunny side.
	const goal = { distance: 58, yaw: 0, pitch: 0 };
	function aim( bodies ) {

		const system = chosen && systemOf( chosen );
		if ( system ) {

			// The planet and its moons together: framed on the planet out to its farthest moon's
			// farthest (its pivot doesn't spin, so the frame holds still as they go round).
			const planet = bodies[ system ];
			planet.pivot.getWorldPosition( _target );
			const reach = Math.max( ...moonsOf( system ).map( moon => {

				const { frame } = bodies[ moon.id ];
				return frame.a * ( 1 + frame.e ) + moon.size;

			} ) );
			const extent = Math.max( planet.body.size * 1.1, reach * 0.6 );
			goal.distance = extent * size.y / ( FILL * room.across * HALF ) * near.zoom;
			goal.yaw = Math.atan2( _target.z, _target.x ) + Math.PI - ASIDE + near.turn;
			// From above, so a moon close in (Phobos) is seen round its planet, not in front or behind.
			goal.pitch = 0.6 + near.tilt;

		} else if ( chosen ) {

			const entry = bodies[ chosen ];
			entry.mesh.getWorldPosition( _target );
			const extent = entry.body.size * ( entry.body.rings ? 2.4 : 1.1 );
			goal.distance = extent * size.y / ( FILL * room.across * HALF ) * near.zoom;
			goal.yaw = Math.atan2( _target.z, _target.x ) + Math.PI - ASIDE + near.turn;
			// (A ringed one from higher, its rings open.)
			goal.pitch = ( entry.body.rings && ! entry.body.rings.faint ? 0.62 : 0.28 ) + near.tilt;

		} else {

			_target.copy( view.centre );
			goal.distance = ( room.aspect < 0.8 ? 92 : room.aspect < 1.2 ? 70 : 58 ) * view.zoom;
			goal.yaw = view.yaw;
			goal.pitch = view.pitch;

		}

		return goal;

	}

	function draw( dt ) {

		const reduced = reducedMotion();
		const { bodies, list } = gl;
		if ( ! reduced ) {

			// Slower once a body's picked, so it isn't chased round its orbit.
			place( list, dt, chosen ? 0.012 : 0.05 );
			gl.belt.rotation.y += dt * 0.004;
			moveComet( gl.comet, dt * ( chosen ? 0.012 : 0.05 ) );
			CLOCK.value += dt;

		}

		const goal = aim( bodies );
		if ( ! settledOnce && ! reduced && glide > 0 && ! chosen ) {

			look.target.copy( _target );
			look.distance = goal.distance * GLIDE.distance;
			look.yaw = goal.yaw + GLIDE.yaw;
			look.pitch = Math.min( 1.45, goal.pitch + GLIDE.pitch );
			settledOnce = true;

		}

		glide = Math.max( 0, glide - dt );
		const ease = reduced || ! settledOnce ? 1 : 1 - Math.pow( glide > 0 ? GLIDE.ease : EASE, dt );
		settledOnce = true;
		let turn = goal.yaw - look.yaw;
		turn = Math.atan2( Math.sin( turn ), Math.cos( turn ) );
		const off = look.target.distanceTo( _target ) + Math.abs( goal.distance - look.distance ) / Math.max( 1, goal.distance ) + Math.abs( turn ) + Math.abs( goal.pitch - look.pitch );
		if ( off < NEAR_ENOUGH * Math.max( 1, goal.distance ) ) {

			look.target.copy( _target );
			look.distance = goal.distance;
			look.yaw = goal.yaw;
			look.pitch = goal.pitch;
			settled = true;

		} else {

			look.target.lerp( _target, ease );
			look.distance += ( goal.distance - look.distance ) * ease;
			look.yaw += turn * ease;
			look.pitch += ( goal.pitch - look.pitch ) * ease;
			settled = false;

		}

		_offset.set( Math.cos( look.pitch ) * Math.cos( look.yaw ), Math.sin( look.pitch ), Math.cos( look.pitch ) * Math.sin( look.yaw ) ).multiplyScalar( look.distance );
		camera.position.copy( look.target ).add( _offset );
		camera.lookAt( look.target );
		camera.updateMatrixWorld();
		const { glare } = gl.sun.userData;
		glare.value += ( ( chosen ? 0.06 : 1 ) - glare.value ) * ease;
		gl.sky.group.position.copy( camera.position );
		for ( const entry of list ) if ( entry.halo ) entry.halo.visible = ! chosen;

		// Drawn with the page's renderer, everything of its own put back after.
		const target = renderer.getRenderTarget();
		const autoClear = renderer.autoClear;
		renderer.getClearColor( clearColour );
		const clearAlpha = renderer.getClearAlpha();
		renderer.setRenderTarget( null );
		renderer.autoClear = true;
		renderer.setClearColor( 0x000000, 0 );
		renderer.render( gl.scene, camera );
		renderer.setClearColor( clearColour, clearAlpha );
		renderer.autoClear = autoClear;
		renderer.setRenderTarget( target );

		moveTags();

	}

	// The tags under the bodies: all of them with room (but the moons, which would sit on their
	// planets') over the whole family; only the picked body's and its moons' once one's picked.
	function moveTags() {

		const narrow = size.x <= 760 || size.y <= 520;
		// A tag that would sit on one already put down is left off: the picked body's comes first, then the worlds
		// free to drive, then the giants, then the rest.
		const put = [];
		for ( const entry of chosen ? [ gl.bodies[ chosen ], ...gl.byTag.filter( entry => entry.body.id !== chosen ) ] : gl.byTag ) {

			const { body } = entry;
			entry.mesh.getWorldPosition( _v );
			entry.screen.copy( _v ).project( camera );
			entry.shown = entry.screen.z < 1;
			_v.y -= body.size * 1.15;
			_v.project( camera );
			// Over the whole family, the planets' (a moon's would sit on its planet's); once one's picked,
			// its own, its moons' and its planet's (so a planet's moons are named round it).
			const show = entry.shown && ! behindPlanet( entry ) && ( chosen ? body.id === chosen || body.parent === chosen || ( ! narrow && body.id === bodyById[ chosen ]?.parent ) : ! body.parent );
			const tag = ui.tagOf[ body.id ];
			const x = Math.round( ( _v.x + 1 ) / 2 * size.x );
			const y = Math.round( ( 1 - _v.y ) / 2 * size.y + 2 );
			let shown = show;
			if ( show ) {

				// (About as wide as its name is long, so nothing's measured each frame. One that's up stays up
				// till it's well under another, so they don't flicker as they pass.)
				const half = ( body.name.length * 7 + ( body.world ? 34 : 18 ) ) / 2 - ( tag.hidden ? 0 : 6 );
				const high = tag.hidden ? 22 : 17;
				shown = ! put.some( other => Math.abs( other.x - x ) < other.half + half && Math.abs( other.y - y ) < high );
				if ( shown ) put.push( { x, y, half } );

			}

			if ( tag.hidden === shown ) tag.hidden = ! shown;
			if ( ! shown ) continue;
			if ( entry.tagAt[ 0 ] === x && entry.tagAt[ 1 ] === y ) continue;
			entry.tagAt[ 0 ] = x;
			entry.tagAt[ 1 ] = y;
			tag.style.transform = `translate(${ x }px, ${ y }px) translate(-50%, 0)`;

		}

	}

	// Is a moon behind its planet from here (its tag would sit on the planet)?
	function behindPlanet( entry ) {

		const { parent } = entry.body;
		if ( ! parent ) return false;
		const planet = gl.bodies[ parent ];
		planet.mesh.getWorldPosition( _target2 );
		entry.mesh.getWorldPosition( _v2 );
		const toPlanet = _target2.distanceTo( camera.position );
		if ( _v2.distanceTo( camera.position ) < toPlanet ) return false;
		// Within the planet's disc, as seen from the camera.
		const apartBy = _v2.sub( camera.position ).normalize().angleTo( _target2.sub( camera.position ).normalize() );
		return apartBy < Math.asin( Math.min( 1, planet.body.size / toPlanet ) );

	}

	// The body under a point on the screen: hit, or else the nearest within REACH px (small worlds
	// are hard to hit).
	function bodyAt( x, y ) {

		if ( ! gl ) return null;
		ndc.set( x / size.x * 2 - 1, - y / size.y * 2 + 1 );
		raycaster.setFromCamera( ndc, camera );
		const hit = raycaster.intersectObjects( gl.meshes, false )[ 0 ];
		if ( hit ) return hit.object.userData.id;
		let best = null;
		let nearest = REACH;
		for ( const entry of gl.list ) {

			if ( ! entry.shown ) continue;
			// A moon's only near enough once it, its planet or a sister's picked: over the whole family
			// its planet's in the way.
			const { parent } = entry.body;
			if ( parent && ! chosen ) continue;
			if ( parent && chosen !== entry.body.id && chosen !== parent && bodyById[ chosen ]?.parent !== parent ) continue;
			const d = Math.hypot( ( entry.screen.x + 1 ) / 2 * size.x - x, ( 1 - entry.screen.y ) / 2 * size.y - y );
			if ( d < nearest ) {

				nearest = d;
				best = entry.body.id;

			}

		}

		return best;

	}

	let settledOnce = false;

	// --- the API ---

	function open( opener = null, { last = false } = {} ) {

		if ( isOpen ) return;
		ui ??= buildUi();
		if ( ! gl ) {

			gl = buildScene();
			settledOnce = false;

		}

		isOpen = true;
		// (A supporter drives every world: no locks.)
		dialog.classList.toggle( 'is-pro', isPro() );
		picked = current() ?? WORLD_IDS[ 0 ];
		shownCurrent = current();
		countsKey = null;
		fillCounts();
		chosen = null;
		overview();
		markRadios();
		view.zoom = 1;
		view.centre.set( 0, 0, 0 );
		dialog.showModal();
		window.addEventListener( 'keydown', guard, true );
		relayout();
		settledOnce = false;
		glide = GLIDE.time;
		// The world last picked here, its sheet up and Drive in focus (a plain load's first open); a
		// first-timer's, the Earth's (since 2026-12-18, the owner's pick: framed close with the Moon,
		// not the whole Solar System from far off, so the first view is a world to drive on).
		const lastWorld = last ? readStored( LAST_WORLD ) ?? 'earth' : null;
		if ( lastWorld && bodyById[ lastWorld ]?.world ) {

			choose( lastWorld );
			ui.sheet.drive.focus( { preventScroll: true } );

		} else ui.radios[ picked ]?.focus( { preventScroll: true } );
		dirty = true;

	}

	// Synchronous: onClose has run (the page's own things shown again, the focus back) by the time it
	// returns, so whatever closed it (Drive, a spot, Join) finds the globe as it was.
	function closeOrrery() {

		if ( ! isOpen ) return;
		isOpen = false;
		window.removeEventListener( 'keydown', guard, true );
		if ( dialog.open ) dialog.close();
		// A phone has little memory for pictures, and the Earth's tiles want all of it (iOS stops a page that
		// takes too much): this scene's go now, and are built again (from the browser's cache) if it's opened again.
		sharpen( null );
		if ( smallScreen() ) freeScene();
		onClose();

	}

	function render( dt = 0 ) {

		if ( ! isOpen ) return;
		if ( ! gl ) {

			// Freed as the page went (pagehide), and the page is back.
			gl = buildScene();
			settledOnce = false;

		}

		renderer.getSize( size );
		if ( size.x !== seen.x || size.y !== seen.y ) relayout();
		const here = current();
		if ( here !== shownCurrent ) {

			shownCurrent = here;
			markRadios();
			if ( chosen ) fill( chosen );
			dirty = true;

		}

		if ( ! dirty && settled && reducedMotion() ) return;
		dirty = false;
		draw( Math.min( Math.max( dt, 0 ), 0.05 ) );

	}

	// The counts, the party and the game's world read again (main.js: on new counts, on the party's
	// changes).
	function update() {

		if ( ! ui ) return;
		fillCounts();
		const here = current();
		if ( here !== shownCurrent ) {

			shownCurrent = here;
			markRadios();
			if ( chosen ) fill( chosen );

		} else fillParty();
		dirty = true;

	}

	function dispose() {

		closeOrrery();
		freeScene();
		removeEventListener( 'pagehide', freeScene );
		ui = null;
		dialog.replaceChildren();

	}

	// The pictures and shapes go from the GPU as the page goes (built again should it come back).
	addEventListener( 'pagehide', freeScene );

	return {
		open,
		close: closeOrrery,
		render,
		update,
		dispose,
		get isOpen() {

			return isOpen;

		},
	};

}
