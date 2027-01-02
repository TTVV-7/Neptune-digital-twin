import './pro.css';
import {
	Box3,
	CanvasTexture,
	CircleGeometry,
	DirectionalLight,
	Group,
	HemisphereLight,
	MathUtils,
	Mesh,
	MeshBasicMaterial,
	PerspectiveCamera,
	Scene,
	SRGBColorSpace,
	Sphere,
	Vector3,
	WebGLRenderer,
} from 'three';
import { createDriveFx } from '../drive-fx.js';
import { frontToYaw } from '../library.js';
import { BOOSTS } from './boosts.js';
import { hornAudio, hornsOn, playHorn } from './horns.js';
import { applyLook, DECALS, defaultLook, FINISHES, FLAMES, fxOf, GLOWS, HORNS, isLocked, isPaintable, lookFor, RIMS, saveLook, savedLook, SMOKES, SWATCHES, TRAILS, unlockOf } from './paint.js';
import { openPass, proBadge } from './pass.js';
import { onProChange } from './pro.js';
import { getLevel, onLevelChange } from './progress.js';
import { onFeatsChange } from './feats.js';
import { unlockChipText, unlockWords } from './find-rewards.js';
import { coinText, itemOf, lookItem } from './coins-rules.js';
import { characterModel, createCharacterPanel } from './character.js';
import { loadArt } from './rides/art.js';
import { loadMoves } from './rides/figure-moves.js';
import { coinWhy } from './coin-words.js';
import { access, rideLocked, rideUnlock, unlockChip } from './vehicles.js';

// The Garage: each ride's paint, decals, rims, underglow, boost style, trail and horn (paint.js),
// chosen with the ride turning on a turntable, and kept in this browser for each ride. Opened from a
// Garage button by the ride picker on the globe's panel and in the pause menu, beside one for the
// Supporter Pass. A row over the choices goes straight to each group of them (paint, rims, underglow,
// boost, trail, horn), all in one list that scrolls; a swatch's heading says which is picked.
// Each locked choice says what unlocks it: a level ("Lv 12", levels.js's track), the pass (pro.js:
// a star, with one word on the pass above them all), or either ("Lv 12 · or Pass"). Choosing one
// the pass unlocks opens the pass's sheet; one only a level unlocks says which. A ride that needs
// the pass or a level (vehicles.js's rideLocked) can still be looked at here, its tab starred or
// saying the level. Changes made while paused are on the ride as soon as it drives on.

// How fast the turntable turns (rad/s), and how long a flame or trail shows when it's picked (s).
const TURN = 0.45;
const DEMO = 3;
// The preview's camera: its field of view (°) and how far it looks down on the ride.
const FOV = 30;
const ELEVATION = 0.32;
// The "You" tab's character is framed as a small car would be (the radius, m, framed round it), so
// it stands on the turntable at a person's size beside the rides, not blown up to fill it as a truck does.
const PERSON_FRAME = 1.8;

const PARTS = [
	{ part: 'colour', title: 'Body colour', list: SWATCHES, kind: 'swatch', paint: true },
	{ part: 'finish', title: 'Finish', list: FINISHES, kind: 'word', paint: true },
	{ part: 'decal', title: 'Decal', list: DECALS, kind: 'word', paint: true },
	{ part: 'rim', title: 'Rims', list: RIMS, kind: 'swatch', paint: true },
	{ part: 'glow', title: 'Underglow', list: GLOWS, kind: 'swatch', note: 'A neon glow on the ground under it' },
	...boostParts(),
	{ part: 'trail', title: 'Trail', list: TRAILS, kind: 'word', note: 'Behind you while boosting or flying' },
	{ part: 'smoke', title: 'Smoke colour', list: SMOKES, kind: 'swatch' },
	{ part: 'horn', title: 'Horn', list: HORNS, kind: 'word', note: 'What you honk with (H), for those driving with you' },
];
// Each part's choices in a row of `swatches`, `words` or `styles` (pro.css, levels.css).
const PLURAL = { swatch: 'swatches', word: 'words', style: 'styles' };
// The "You" tab's id among the rides'.
const YOU = '__you';
// How many frames the list of choices is still before it counts as stopped (see stopping).
const STILL_FRAMES = 10;
// The row over the choices: each group's name and its parts, the first of them shown scrolled to.
const GROUPS = [
	{ name: 'Paint', parts: [ 'colour', 'finish', 'decal' ] },
	{ name: 'Rims', parts: [ 'rim' ] },
	{ name: 'Underglow', parts: [ 'glow' ] },
	{ name: 'Boost', parts: [ 'boost', 'flame' ] },
	{ name: 'Trail', parts: [ 'trail', 'smoke' ] },
	{ name: 'Horn', parts: [ 'horn' ] },
];

// vehicles: from loadVehicles(). panel: the globe's panel (for the ride picked there). models: the
// world's ModelManager, whose loader loads the trucks for the turntable. current(): the ride being
// driven, { entry, vehicle }, or null. onLook(): the ride being driven has a new look on. onOpen(),
// onEdit( part, changed ): opened, and a part of a look picked (for the play stats), changed if it
// wasn't what the look had already (for the achievements' Garage changes).
// effects: the driving's effects ({ detail, calm }, which screen-fx.js keeps up to date), so the
// turntable's bursts are as calm and as many as driving's.
// coins: the coin shop's { balance(), buy( id ) } (main.js, coins.js), for a level's look bought early;
// null for none.
// characterDress(): how the ride's driver is dressed (on-foot.js's dressOf), for the "You" tab's
// "Your ride's" (character.js).
export function setUpGarage( { vehicles, panel, models, current, onLook = () => {}, onOpen = () => {}, onEdit = () => {}, effects, coins = null, characterDress = () => ( {} ), walking = () => false } ) {

	const dialog = build();
	const canvas = dialog.querySelector( 'canvas' );
	let vehicle = panel.vehicle;
	let look = savedLook( vehicle );
	let preview = null;
	// How many horns have been played here, and the last one's id, for the tests.
	let hornsPlayed = 0;
	let lastHorn = null;

	// The buttons by both ride pickers.
	const globePanel = document.querySelector( '#globe-ui .panel' );
	const pauseCard = document.querySelector( '#pause .card' );
	addButtons( globePanel, () => panel.vehicle );
	addButtons( pauseCard, () => current()?.vehicle ?? panel.vehicle, true );

	function addButtons( root, which, paused = false ) {

		const row = document.createElement( 'div' );
		row.className = 'ride-actions';
		row.innerHTML = `
			<button type="button" class="garage-open"><svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true"><path d="M2 9 10 3l8 6v8H2z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M6 17v-5h8v5" fill="none" stroke="currentColor" stroke-width="1.6"/></svg> Garage</button>
			<button type="button" class="pass-open">⭐ Supporter Pass</button>`;
		row.querySelector( '.garage-open' ).addEventListener( 'click', () => {

			open( which() );
			// Out walking, the Garage opens on you.
			if ( paused && walking() ) showYou();

		} );
		row.querySelector( '.pass-open' ).addEventListener( 'click', () => openPass() );
		// Under the rides, and the word on a locked one picked (panel.js) if there is one.
		( root.querySelector( '.vehicles + .ride-note' ) ?? root.querySelector( '.vehicles' ) ).after( row );

	}

	// --- the choices ---

	const tabs = dialog.querySelector( '.rides' );
	tabs.replaceChildren( ...vehicles.map( v => {

		const tab = document.createElement( 'button' );
		tab.type = 'button';
		tab.className = 'ride-tab';
		tab.dataset.id = v.id;
		tab.textContent = v.name;
		if ( v.pro ) tab.append( Object.assign( document.createElement( 'i' ), { className: 'star', textContent: '⭐', title: 'Supporter Pass' } ) );
		else if ( rideUnlock( v ) ) tab.append( Object.assign( document.createElement( 'i' ), { className: `level-chip${ v.feat ? ' feat-chip' : '' }`, textContent: unlockChip( rideUnlock( v ), true ), title: unlockTitle( v ) } ) );
		tab.addEventListener( 'click', () => show( v ) );
		return tab;

	} ) );
	// Your character first (character.js): who walks when you get out.
	const youTab = document.createElement( 'button' );
	youTab.type = 'button';
	youTab.className = 'ride-tab you-tab';
	youTab.dataset.id = YOU;
	youTab.textContent = '🚶 You';
	youTab.addEventListener( 'click', () => showYou() );
	tabs.prepend( youTab );
	let you = false;

	const options = dialog.querySelector( '.options' );
	const characterPanel = createCharacterPanel( {
		options,
		coins,
		dress: characterDress,
		show: wear => {

			const ask = ++ characterAsk;
			Promise.all( [ loadArt( 'figure' ), loadMoves() ] ).then( ( [ art, moves ] ) => art && you && ask === characterAsk && preview?.put( characterModel( art, wear, moves ) ) );

		},
	} );
	let characterAsk = 0;
	for ( const { part, title, list, kind, note } of PARTS ) {

		const section = document.createElement( 'section' );
		section.dataset.part = part;
		section.innerHTML = `<h3><span class="title">${ title }</span><span class="picked"></span></h3>${ note ? `<p class="note">${ note }</p>` : '' }<div class="choices ${ PLURAL[ kind ] }"></div>`;
		section.querySelector( '.choices' ).replaceChildren( ...list.map( choice => {

			const button = document.createElement( 'button' );
			button.type = 'button';
			button.className = `choice ${ kind }`;
			button.dataset.id = choice.id;
			button.dataset.name = choice.name;
			button.title = choice.name;
			if ( kind === 'swatch' ) {

				button.style.setProperty( '--swatch', choice.css ?? `#${ choice.hex.toString( 16 ).padStart( 6, '0' ) }` );
				button.setAttribute( 'aria-label', choice.name );

			} else if ( kind === 'style' ) styleButton( button, choice );
			else button.textContent = choice.name;
			button.append( Object.assign( document.createElement( 'i' ), { className: 'star', textContent: '⭐' } ) );
			// What unlocks it, while it's locked (see mark).
			button.append( Object.assign( document.createElement( 'i' ), { className: 'unlock' } ) );
			button.addEventListener( 'click', () => choose( part, choice.id ) );
			return button;

		} ) );
		if ( part === 'decal' ) {

			const number = document.createElement( 'label' );
			number.className = 'number';
			number.innerHTML = 'Number <input type="number" min="0" max="99" step="1" inputmode="numeric" />';
			number.querySelector( 'input' ).addEventListener( 'change', e => {

				const value = MathUtils.clamp( Math.round( Number( e.target.value ) || 0 ), 0, 99 );
				e.target.value = value;
				look.number = value;
				changed( 'decal' );

			} );
			section.append( number );

		}

		options.append( section );

	}

	// The row of groups: each scrolls the list to its first part shown, just under the row (the first
	// group, to the top, with the word on the pass over it), and the one in view is lit. The one gone
	// to stays lit while the list is on its way there and while it sits there: on a wide screen the
	// last groups together are shorter than the list, so going to Trail ends at the bottom, where the
	// last group, the horn, would be the one in view. It's judged by where the list is, not by what
	// moved it (a wheel, a finger, the keys, the scroll bar, Tab, find in the page, a drag starting on
	// the row): the list turning back, stopping short, or moving on once it's there lights the one in
	// view again.
	const jump = dialog.querySelector( '.jump' );
	// The group gone to, the scrollTop it sent the list to (see fromGoneTo), how near the list has come
	// to it so far (px), and the frame watching for where the list stops.
	let goneTo = null;
	let goneTop = 0;
	let away = 0;
	let still = 0;
	jump.replaceChildren( ...GROUPS.map( group => {

		const button = document.createElement( 'button' );
		button.type = 'button';
		button.dataset.group = group.name;
		button.textContent = group.name;
		button.addEventListener( 'click', () => {

			const top = topOf( group );
			if ( top === null ) return;
			goTo( group, top );
			markJump();

		} );
		return button;

	} ) );

	// Sends the list smoothly to `top`, where going to `group` leaves it.
	function goTo( group, top ) {

		goneTo = group;
		goneTop = top;
		away = Math.abs( options.scrollTop - top );
		// Where an earlier scroll stopped no longer counts.
		cancelAnimationFrame( still );
		options.scrollTo( { top, behavior: 'smooth' } );

	}

	// Whether the browser tells when a scroll has ended (see stopping).
	const ends = 'onscrollend' in options;
	options.addEventListener( 'scroll', () => {

		if ( goneTo ) {

			// Further from it than it has been (beyond a rounding): something else is scrolling the list,
			// the other way, or on from where the jump left it.
			const off = fromGoneTo( false );
			if ( off > away + 2 ) goneTo = null;
			else away = Math.min( away, off );
			if ( ! ends ) stopping();

		}

		markJump();

	}, { passive: true } );
	options.addEventListener( 'scrollend', () => goneTo && stopping() );

	// Where the list stopped decides it, once it has been still for a few frames after a scroll's end
	// (or after each scroll, where a browser has no scrollend): a wheel's end can be told just after a
	// group is clicked, and the jump's own scroll takes a frame or two to start. Stopped short of the
	// place gone to, the one in view is lit.
	function stopping() {

		cancelAnimationFrame( still );
		let at = options.scrollTop;
		let frames = 0;
		const look = () => {

			if ( ! goneTo ) return;
			if ( options.scrollTop !== at ) {

				at = options.scrollTop;
				frames = 0;

			}

			if ( ++ frames < STILL_FRAMES ) {

				still = requestAnimationFrame( look );
				return;

			}

			if ( fromGoneTo( false ) > 2 ) goneTo = null;
			markJump();

		};

		still = requestAnimationFrame( look );

	}

	// What's shown has changed (mark). A choice picked shows or hides a part: one below what's in view
	// leaves the list where it was, or pulls its end up, the place gone to coming up with it; one above
	// it, the browser keeps what's in view where it was, which leaves the list just where going to the
	// group now would. Either way it stays lit while the list is still on its way there or sitting
	// there. Another ride's list (fresh) is new. A list still on its way goes on to the group's place
	// on this one, rather than to where the jump was taking it on the last (which on a wide screen is
	// the end, where the horn would be lit), unless this ride doesn't show the group. A list sitting
	// there keeps the group lit only if it sits just where going to it on this list would leave it.
	function stillGoneTo( fresh ) {

		if ( ! goneTo ) return;
		const there = away <= 2;
		const off = fromGoneTo( fresh );
		if ( fresh && ! there ) {

			const top = topOf( goneTo );
			if ( top !== null ) return goTo( goneTo, top );
			// Not on this ride's list: the jump stops where the list is.
			goneTo = null;
			options.scrollTo( { top: options.scrollTop } );
			return;

		}

		if ( off > 2 && there ) goneTo = null;
		else away = off;

	}

	// How far the list is (px) from the place gone to, which becomes the nearer of where going to the
	// group would leave it now and, unless the list is another ride's (fresh), where the jump sent it,
	// as near as the list's end allows now.
	function fromGoneTo( fresh ) {

		const at = options.scrollTop;
		const places = [ topOf( goneTo ) ];
		if ( ! fresh ) places.push( Math.min( goneTop, options.scrollHeight - options.clientHeight ) );
		let off = Infinity;
		for ( const place of places ) if ( place !== null && Math.abs( at - place ) < off ) {

			off = Math.abs( at - place );
			goneTop = place;

		}

		return off;

	}

	// The scrollTop going to a group scrolls the list to: its first part shown just under the row (the
	// first group, the top), as near as the list's end allows; null if none of it is shown.
	function topOf( group ) {

		const section = shownSection( group );
		if ( ! section ) return null;
		const first = GROUPS.find( shownSection ) === group;
		const top = first ? 0 : options.scrollTop + section.getBoundingClientRect().top - options.getBoundingClientRect().top - jump.offsetHeight - 4;
		return MathUtils.clamp( top, 0, options.scrollHeight - options.clientHeight );

	}

	function shownSection( group ) {

		return group.parts.map( part => options.querySelector( `section[data-part="${ part }"]` ) ).find( section => ! section.hidden );

	}

	// The group gone to with the row, or else whose section is under the row now (the last, scrolled
	// to the bottom).
	function markJump() {

		const line = options.getBoundingClientRect().top + jump.offsetHeight + 12;
		const end = options.scrollTop + options.clientHeight >= options.scrollHeight - 2;
		let current = goneTo && shownSection( goneTo ) ? goneTo.name : null;
		if ( ! current ) for ( const group of GROUPS ) {

			const section = shownSection( group );
			if ( section && ( end || section.getBoundingClientRect().top <= line ) ) current = group.name;

		}

		current ??= GROUPS.find( shownSection )?.name;
		for ( const button of jump.children ) button.setAttribute( 'aria-current', String( button.dataset.group === current ) );

	}

	dialog.querySelector( '.factory' ).addEventListener( 'click', () => {

		if ( you ) return characterPanel.reset();
		look = defaultLook( vehicle );
		changed( 'colour' );

	} );
	dialog.querySelector( '.locked-banner button' ).addEventListener( 'click', () => openPass() );
	const levelNote = dialog.querySelector( '.level-note' );
	const passNote = dialog.querySelector( '.pass-note' );
	passNote.prepend( proBadge(), ' ' );
	passNote.querySelector( 'button' ).addEventListener( 'click', () => openPass() );
	dialog.querySelector( '.demo' ).addEventListener( 'click', () => preview?.boost() );

	function locked( part, id ) {

		return rideLocked( vehicle ) || isLocked( vehicle, part, id, access() );

	}

	// "Plasma boost comes at level 12 (you're 7), or now with coins: [Buy for 🪙 200] · [Or get it with
	// the pass]".
	function offerCoins( part, id, unlock ) {

		const name = PARTS.find( p => p.part === part ).list.find( choice => choice.id === id )?.name ?? id;
		const item = itemOf( lookItem( part === 'smoke' ? 'colour' : part, id ) );
		if ( ! item ) return;
		const have = coins.balance();
		levelNote.replaceChildren();
		levelNote.append( `${ name } comes at level ${ unlock.level } (you're ${ getLevel() })` );
		levelNote.append( have >= item.price ? ', or now with coins: ' : `, or now for 🪙 ${ coinText( item.price ) } (you have 🪙 ${ coinText( have ) }). ` );
		const buyButton = document.createElement( 'button' );
		buyButton.type = 'button';
		buyButton.className = 'link coin-buy';
		buyButton.textContent = have >= item.price ? `Buy for 🪙 ${ coinText( item.price ) }` : 'How to earn coins';
		buyButton.addEventListener( 'click', async () => {

			if ( have < item.price ) {

				levelNote.textContent = 'Coins come with XP: drive, find new areas, start spots and Discoveries. 1 coin for every 5 XP.';
				return;

			}

			buyButton.disabled = true;
			const result = await coins.buy( item.id );
			if ( result.ok ) {

				mark();
				choose( part, id );
				levelNote.textContent = `${ name } is yours.`;
				levelNote.hidden = false;

			} else {

				levelNote.textContent = coinWhy( result.reason );
				levelNote.hidden = false;

			}

		} );
		levelNote.append( buyButton );
		if ( unlock.pass ) {

			const passButton = document.createElement( 'button' );
			passButton.type = 'button';
			passButton.className = 'link';
			passButton.textContent = 'Or get it with the pass';
			passButton.addEventListener( 'click', () => openPass() );
			levelNote.append( ' · ', passButton );

		}

		levelNote.hidden = false;

	}

	function choose( part, id ) {

		levelNote.hidden = true;
		// A horn can't be seen on the turntable: it's heard as it's picked (the same one again too),
		// and a locked one is heard as well, before it's bought. Not with horn sounds switched off.
		if ( part === 'horn' && hornsOn() ) {

			lastHorn = playHorn( hornAudio(), id );
			hornsPlayed ++;

		}

		if ( locked( part, id ) ) {

			// A construction ride not earned yet: what earns it (the pass doesn't).
			if ( vehicle.feat && rideLocked( vehicle ) ) {

				levelNote.textContent = `${ rideUnlock( vehicle ).unlock } the ${ vehicle.name.toLowerCase() }.`;
				levelNote.hidden = false;
				return;

			}

			// Only Discoveries give it: which world's, and how many (nothing to buy).
			const unlock = unlockOf( vehicle, part, id );
			if ( unlock?.find && ! rideLocked( vehicle ) ) {

				const name = PARTS.find( p => p.part === part ).list.find( choice => choice.id === id )?.name ?? id;
				const { world, count } = unlock.find;
				levelNote.textContent = `${ name } ${ unlockWords( unlock.find ) }: you have ${ access().finds?.[ world ] ?? 0 } of ${ count }. Drive to them from the Discoveries book.`;
				levelNote.hidden = false;
				return;

			}

			// A level gives it: it can be bought now with coins (coins-rules.js), or, if the pass
			// gives it too, had with that.
			if ( unlock && unlock.level !== null && ! rideLocked( vehicle ) && coins ) {

				offerCoins( part, id, unlock );
				return;

			}

			// Only a level gives it: which one (the pass's sheet would only disappoint).
			if ( unlock && ! unlock.pass && ! rideLocked( vehicle ) ) {

				const name = PARTS.find( p => p.part === part ).list.find( choice => choice.id === id )?.name ?? id;
				levelNote.textContent = `${ name } comes at level ${ unlock.level }: you're level ${ getLevel() }. Drive on!`;
				levelNote.hidden = false;
				return;

			}

			openPass();
			return;

		}

		const was = JSON.stringify( look );
		look[ part ] = id;
		// Smoke's colour only shows with the smoke trail, and the flame's with the classic flame.
		if ( part === 'smoke' ) look.trail = 'smoke';
		if ( part === 'flame' ) look.boost = 'classic';
		changed( part );
		onEdit( part, JSON.stringify( look ) !== was );

	}

	// Keep it, and show it: on the turntable, on the ride being driven, and in the picker's drawing.
	function changed( part ) {

		saveLook( vehicle, look );
		mark();
		preview?.wear( vehicle, shown() );
		if ( SHOWN_OFF.includes( part ) ) preview?.boost();
		const ride = current();
		if ( ride?.vehicle.id === vehicle.id ) {

			applyLook( ride.entry.pivot, lookFor( vehicle, access() ), vehicle );
			onLook();

		}

		recolourIcons();

	}

	// What the turntable shows: the look as chosen, or for a locked ride (a look round it), as saved;
	// anything else locked, as it would be driven.
	function shown() {

		return rideLocked( vehicle ) ? look : lookFor( vehicle, access() );

	}

	// fresh: another ride's list (see stillGoneTo).
	function mark( fresh = false ) {

		const wearing = shown();
		const rideShut = rideLocked( vehicle );
		for ( const tab of tabs.children ) {

			tab.setAttribute( 'aria-pressed', String( tab.dataset.id === ( you ? YOU : vehicle.id ) ) );
			const chip = tab.querySelector( '.level-chip' );
			if ( chip ) chip.hidden = ! rideLocked( vehicles.find( v => v.id === tab.dataset.id ) );

		}

		// With the cars there are more rides than fit across: the one shown is scrolled into view.
		tabs.querySelector( '[aria-pressed="true"]' )?.scrollIntoView( { block: 'nearest', inline: 'nearest' } );
		const paintable = vehicle.paintable !== false;
		let anyLocked = false;
		for ( const section of options.querySelectorAll( ':scope > section' ) ) {

			const { part } = section.dataset;
			const { paint, title, kind } = PARTS.find( p => p.part === part );
			section.hidden = paint && ! paintable || part === 'smoke' && wearing.trail !== 'smoke' || boostHidden( part, wearing );
			// A hovercraft's "rims" are its duct and rudders.
			section.querySelector( 'h3 .title' ).textContent = part === 'rim' ? vehicle.rims ?? title : title;
			// A swatch has no word on it: the one picked is named by the heading.
			const picked = kind === 'swatch' ? section.querySelector( `.choice[data-id="${ wearing[ part ] }"]` )?.dataset.name ?? '' : '';
			section.querySelector( 'h3 .picked' ).textContent = picked;
			for ( const button of section.querySelectorAll( '.choice' ) ) {

				const on = button.dataset.id === wearing[ part ];
				const shut = locked( part, button.dataset.id );
				const unlock = shut ? unlockOf( vehicle, part, button.dataset.id ) : null;
				// A locked ride's choices are all the pass's, whatever a level would unlock on the others.
				const pass = !! unlock?.pass || ( shut && rideShut && ! vehicle.feat );
				anyLocked ||= pass && ! section.hidden;
				button.classList.toggle( 'on', on );
				button.setAttribute( 'aria-pressed', String( on ) );
				button.classList.toggle( 'locked', shut );
				button.classList.toggle( 'pass', pass );
				button.classList.toggle( 'level-only', shut && ! pass && ! unlock?.find );
				button.classList.toggle( 'find-only', shut && !! unlock?.find && ! rideShut );
				const chip = button.querySelector( '.unlock' );
				const says = unlock && ! rideShut;
				chip.textContent = says ? unlockText( unlock, button.classList.contains( 'swatch' ) ) : '';
				button.title = says ? `${ button.dataset.name }: ${ unlockSentence( unlock ) }` : button.dataset.name;

			}

		}

		// Once, over the choices, rather than on each part: the stars say which. A locked ride has its
		// own word on the pass, over the turntable.
		passNote.hidden = ! anyLocked || rideShut;
		// The groups with nothing shown (a truck's paint and rims) go from the row; a hovercraft's rims
		// are its trim there too.
		for ( const button of jump.children ) button.hidden = ! shownSection( GROUPS.find( group => group.name === button.dataset.group ) );
		jump.querySelector( '[data-group="Rims"]' ).textContent = vehicle.rims ?? 'Rims';

		const number = options.querySelector( '.number' );
		number.hidden = wearing.decal !== 'number';
		number.querySelector( 'input' ).value = wearing.number;
		dialog.querySelector( '.paint-note' ).hidden = paintable;
		const banner = dialog.querySelector( '.locked-banner' );
		banner.hidden = ! rideShut;
		banner.querySelector( 'span' ).textContent = vehicle.pro ? '⭐ A Supporter Pass ride' : vehicle.feat ? `🔒 ${ rideUnlock( vehicle ).unlock }` : `Comes at level ${ rideUnlock( vehicle )?.level }, or with the ⭐ Supporter Pass`;
		// A construction ride comes only with its achievement: nothing to buy.
		banner.querySelector( 'button' ).hidden = !! vehicle.feat;
		dialog.querySelector( '.ride-name' ).textContent = vehicle.name;
		// Last, with everything in the list as it now is (the decal's number box and the word on paint
		// that can't be changed too): where a group is now, and so where a jump on its way goes.
		stillGoneTo( fresh );
		markJump();

	}

	// The picker's drawings in each ride's colour (the trucks have photos).
	function recolourIcons() {

		for ( const v of vehicles ) {

			const swatch = SWATCHES.find( s => s.id === lookFor( v, rideUnlock( v ) ? { ...access(), pro: true } : access() ).colour );
			for ( const shape of document.querySelectorAll( `.vehicle[data-id="${ v.id }"] [data-paint]` ) ) shape.setAttribute( 'fill', `#${ swatch.hex.toString( 16 ).padStart( 6, '0' ) }` );

		}

	}

	// What a locked ride's tab says on hovering: its level, or a construction ride's achievement.
	function unlockTitle( v ) {

		return v.feat ? rideUnlock( v ).unlock : `Comes at level ${ rideUnlock( v ).level }, or with the Supporter Pass`;

	}

	// --- opening, closing ---

	function show( which ) {

		if ( you ) {

			you = false;
			delete dialog.dataset.mode;
			dialog.querySelector( '.demo' ).textContent = '▶ Boost';
			characterPanel.close();

		}

		vehicle = which;
		look = savedLook( vehicle );
		levelNote.hidden = true;
		mark( true );
		preview?.load( vehicle, shown() );

	}

	// The "You" tab: the character on the turntable, its choices in the list.
	function showYou() {

		you = true;
		dialog.dataset.mode = 'you';
		levelNote.hidden = true;
		mark();
		dialog.querySelector( '.ride-name' ).textContent = 'You';
		dialog.querySelector( '.locked-banner' ).hidden = true;
		dialog.querySelector( '.demo' ).textContent = '▶ Jetpack';
		options.scrollTo( { top: 0 } );
		characterPanel.open();

	}

	function open( which ) {

		if ( ! dialog.open ) {

			dialog.showModal();
			onOpen();

		}

		preview ??= createPreview( canvas, models, () => vehicle, paintable => {

			// Its paint turning out to be its model's (the first time a truck is shown) hides the paint's
			// parts: as new a list as another ride's.
			const fresh = ( vehicle.paintable !== false ) !== paintable;
			vehicle.paintable = paintable;
			mark( fresh );

		}, effects );
		show( which ?? panel.vehicle );
		preview.start();

	}

	dialog.addEventListener( 'close', () => {

		preview?.stop();
		// Closing ends a jump still on its way: its list stops where it is, and opened again, the one
		// in view is lit.
		if ( away > 2 ) goneTo = null;

	} );
	dialog.querySelector( '.done' ).addEventListener( 'click', () => dialog.close() );
	dialog.querySelector( '.close' ).addEventListener( 'click', () => dialog.close() );
	dialog.addEventListener( 'click', e => e.target === dialog && dialog.close() );
	// Keys pressed here are the Garage's, not the game's: Esc closes it, Enter doesn't drive on.
	dialog.addEventListener( 'keydown', e => e.stopPropagation() );
	// The pass coming or going, or a level reached, unlocks (or locks) choices here and on the rides.
	const unlocked = () => {

		mark();
		preview?.wear( vehicle, shown() );
		recolourIcons();

	};
	onProChange( unlocked );
	onLevelChange( unlocked );
	onFeatsChange( unlocked );
	// Once the pickers are drawn.
	requestAnimationFrame( recolourIcons );

	return {
		open,
		// Open on the "You" tab.
		openCharacter() {

			open( current()?.vehicle ?? panel.vehicle );
			showYou();

		},
		close: () => dialog.close(),
		get isOpen() {

			return dialog.open;

		},
		get vehicle() {

			return vehicle;

		},
		get you() {

			return you;

		},
		characterPanel,
		get preview() {

			return preview;

		},
		get hornsPlayed() {

			return hornsPlayed;

		},
		get lastHorn() {

			return lastHorn;

		},
	};

}

function build() {

	const dialog = document.createElement( 'dialog' );
	dialog.id = 'garage';
	dialog.setAttribute( 'aria-labelledby', 'garage-title' );
	dialog.innerHTML = `
		<div class="sheet">
			<header>
				<h2 id="garage-title">Garage</h2>
				<button type="button" class="close" aria-label="Close the Garage">&times;</button>
			</header>
			<div class="rides" role="group" aria-label="Ride"></div>
			<div class="body">
				<div class="stage">
					<canvas aria-label="The ride, turning"></canvas>
					<p class="ride-name"></p>
					<button type="button" class="demo">▶ Boost</button>
					<p class="hint">Drag to turn it</p>
					<div class="locked-banner" hidden><span>⭐ A Supporter Pass ride</span><button type="button" class="link">What's in the pass</button></div>
				</div>
				<div class="options">
					<nav class="jump" aria-label="Go to"></nav>
					<p class="pass-note" hidden>Starred choices come with the pass; levels unlock some of them as you drive. 🔭 ones come with Discoveries on other worlds. <button type="button" class="link">What's in it</button></p>
					<p class="level-note" hidden role="status"></p>
					<p class="paint-note small" hidden>Its paint is part of the model, so it keeps it: pick its underglow, boost, trail and horn.</p>
				</div>
			</div>
			<footer>
				<button type="button" class="factory">Back to how it came</button>
				<button type="button" class="primary done">Done</button>
			</footer>
		</div>`;
	document.body.append( dialog );
	return dialog;

}

// --- the boost ------------------------------------------------------------------------------

// What's picked here is shown off at once with a moment of boosting on the turntable.
const SHOWN_OFF = [ 'boost', 'flame', 'trail', 'smoke' ];

// The boost's parts: its style (boosts.js), each a button with a little picture, and the classic
// flame's colour, which was the only boost there was and now shows only under the classic flame.
function boostParts() {

	return [
		{ part: 'boost', title: 'Boost', list: BOOSTS, kind: 'style', note: 'What your booster leaves behind' },
		{ part: 'flame', title: 'Flame colour', list: FLAMES, kind: 'swatch' },
	];

}

// What unlocks a choice, on its chip: "Lv 12 · or Pass", "Pass" or "Lv 25" (a swatch, being
// small, only the level, or "Pass").
function unlockText( { level, pass, find }, small ) {

	if ( find ) return small ? `🔭 ${ find.count }` : unlockChipText( find );
	if ( level === null ) return 'Pass';
	if ( small || ! pass ) return `Lv ${ level }`;
	return `Lv ${ level } · or Pass`;

}

function unlockSentence( { level, pass, find } ) {

	if ( find ) return unlockWords( find );
	if ( level === null ) return 'comes with the Supporter Pass';
	if ( ! pass ) return `unlocks at level ${ level }`;
	return `unlocks at level ${ level }, or with the Supporter Pass`;

}

function styleButton( button, choice ) {

	button.classList.add( 'word' );
	button.innerHTML = choice.icon;
	button.append( Object.assign( document.createElement( 'span' ), { textContent: choice.name } ) );

}

// The flame's colour only matters with the classic flame.
function boostHidden( part, wearing ) {

	return part === 'flame' && wearing.boost !== 'classic';

}

// --- the turntable --------------------------------------------------------------------------

// A little scene of its own on the Garage's canvas: the ride on a lit disc, turning, its flame and
// trail shown for a moment when picked (with drive-fx.js, as driving does). It only draws while
// the Garage is open. onPaintable( yes ): whether the ride shown has paint to change. effects: as
// setUpGarage's.
function createPreview( canvas, models, getVehicle, onPaintable, effects ) {

	const renderer = new WebGLRenderer( { canvas, antialias: true, alpha: true } );
	renderer.setPixelRatio( Math.min( window.devicePixelRatio, 2 ) );
	const scene = new Scene();
	scene.add( new HemisphereLight( 0xffffff, 0x3a4250, 1.7 ) );
	const sun = new DirectionalLight( 0xffffff, 2.2 );
	sun.position.set( 4, 9, 6 );
	scene.add( sun );
	const rim = new DirectionalLight( 0x9fc8ff, 0.9 );
	rim.position.set( - 6, 4, - 5 );
	scene.add( rim );
	const floor = new Mesh( new CircleGeometry( 1, 48 ), new MeshBasicMaterial( { map: floorPicture(), transparent: true, depthWrite: false } ) );
	floor.rotation.x = - Math.PI / 2;
	scene.add( floor );
	const turntable = new Group();
	scene.add( turntable );
	const camera = new PerspectiveCamera( FOV, 1, 0.05, 500 );
	const target = new Vector3();
	const sphere = new Sphere();
	const box = new Box3();
	const still = new Vector3();
	const size = { width: 1, height: 1, length: 1, rear: 1, scale: 1 };
	const wheels = [ new Vector3(), new Vector3() ];
	// The driving's detail and calm alone: the turntable is always in the Earth's air and gravity,
	// wherever the last drive was (driving's effects have the Moon's while there, see main.js).
	const earthly = effects && {
		get detail() {

			return effects.detail;

		},
		get calm() {

			return effects.calm;

		},
	};
	let model = null;
	let fx = null;
	let fxKey = '';
	let demo = 0;
	let lit = false;
	let angle = 0.7;
	let loading = 0;
	let last = 0;
	let drag = null;

	canvas.addEventListener( 'pointerdown', e => {

		drag = { x: e.clientX, angle };
		canvas.setPointerCapture( e.pointerId );

	} );
	canvas.addEventListener( 'pointermove', e => {

		if ( drag ) angle = drag.angle + ( e.clientX - drag.x ) * 0.012;

	} );
	const letGo = () => drag = null;
	canvas.addEventListener( 'pointerup', letGo );
	canvas.addEventListener( 'pointercancel', letGo );

	function frame( time ) {

		const dt = Math.min( 0.1, last ? ( time - last ) / 1000 : 0 );
		last = time;
		resize();
		if ( ! drag ) angle += TURN * dt;
		turntable.rotation.y = angle;
		demo = Math.max( 0, demo - dt );
		model?.userData.onDrive?.( { steer: 0, speed: 0, dt, airborne: false, vy: 0, throttle: demo > 0 } );
		if ( model && fx ) {

			model.updateMatrixWorld( true );
			// Let go at the end of the show: the flame dies down and the exhaust cools.
			if ( lit && demo <= 0 ) fx.cool();
			lit = demo > 0;
			fx.update( { pivot: model, size, wheels, velocity: still, flame: demo > 0 ? 1 : 0, trail: demo > 0 ? 1 : 0, drifting: false, level: 0, grounded: true, preview: true, dt } );

		}

		renderer.render( scene, camera );

	}

	function resize() {

		const width = canvas.clientWidth;
		const height = canvas.clientHeight;
		if ( ! width || ! height ) return;
		const ratio = renderer.getPixelRatio();
		if ( canvas.width !== Math.round( width * ratio ) || canvas.height !== Math.round( height * ratio ) ) {

			renderer.setSize( width, height, false );
			camera.aspect = width / height;
			frameModel();

		}

	}

	// Far enough back that the ride fits however it's turned, looking a little down on it.
	function frameModel() {

		if ( ! model ) return;
		const radius = sphere.radius;
		const fit = Math.max( radius / Math.sin( FOV / 2 * MathUtils.DEG2RAD ), radius / Math.sin( Math.atan( Math.tan( FOV / 2 * MathUtils.DEG2RAD ) * camera.aspect ) ) );
		// (A figure is tall: aimed at its middle, so its head's in.)
		const tall = model.userData.character;
		target.set( 0, sphere.center.y * ( tall ? 1 : 0.8 ), 0 );
		camera.position.set( 0, Math.sin( ELEVATION ), Math.cos( ELEVATION ) ).multiplyScalar( fit ).add( target );
		camera.near = fit / 50;
		camera.far = fit * 10;
		camera.lookAt( target );
		camera.updateProjectionMatrix();
		floor.scale.setScalar( Math.max( sphere.radius * 1.1, 1.5 ) );

	}

	// A ride's model, as driving shows it: built, a car made ready to drive (cars.js) or a truck
	// loaded from the library, standing on y = 0 in the middle and facing -Z.
	async function modelOf( vehicle ) {

		if ( vehicle.build ) return vehicle.build();
		if ( vehicle.load ) return vehicle.load( models.loader );
		const { item } = vehicle;
		const content = ( await models.loader.loadAsync( new URL( `library/${ item.file }`, document.baseURI ).href ) ).scene;
		content.rotation.y = frontToYaw( item.front );
		content.scale.setScalar( item.scale ?? 1 );
		const holder = new Group();
		holder.add( content );
		holder.updateMatrixWorld( true );
		box.setFromObject( holder );
		content.position.set( - ( box.min.x + box.max.x ) / 2, - box.min.y, - ( box.min.z + box.max.z ) / 2 );
		return holder;

	}

	async function load( vehicle, look ) {

		const ask = ++ loading;
		let next;
		try {

			next = await modelOf( vehicle );

		} catch {

			return;

		}

		if ( ask !== loading ) return dispose( next );
		if ( model ) {

			turntable.remove( model );
			dispose( model );

		}

		model = next;
		turntable.add( model );
		model.updateMatrixWorld( true );
		box.setFromObject( model );
		box.getBoundingSphere( sphere );
		box.getSize( still );
		Object.assign( size, { width: still.x, height: still.y, length: still.z, rear: box.max.z, scale: 1 } );
		wheels[ 0 ].set( - still.x * 0.4, 0.05, box.max.z * 0.6 );
		wheels[ 1 ].set( still.x * 0.4, 0.05, box.max.z * 0.6 );
		still.set( 0, 0, 0 );
		onPaintable( isPaintable( model ) );
		wear( vehicle, look );
		frameModel();

	}

	function wear( vehicle, look ) {

		if ( ! model || model.userData.character || vehicle !== getVehicle() ) return;
		applyLook( model, look, vehicle );
		// A new flame or trail is a new set of effects.
		const want = fxOf( look );
		const key = JSON.stringify( want );
		if ( key === fxKey ) return;
		fx?.dispose();
		fx = createDriveFx( scene, want, { effects: earthly } );
		fxKey = key;

	}

	function dispose( object ) {

		object.traverse( o => {

			if ( ! o.geometry?.userData.shared ) o.geometry?.dispose();
			const materials = Array.isArray( o.material ) ? o.material : [ o.material ];
			materials.forEach( m => m && ! m.userData.shared && m.dispose() );

		} );

	}

	// Something else on the turntable (the "You" tab's character), framed as a ride is.
	function put( object ) {

		loading ++;
		if ( model ) {

			turntable.remove( model );
			dispose( model );

		}

		model = object;
		turntable.add( model );
		model.updateMatrixWorld( true );
		box.setFromObject( model );
		box.getBoundingSphere( sphere );
		if ( model.userData.character ) sphere.radius = Math.max( sphere.radius, PERSON_FRAME );
		fx?.dispose();
		fx = null;
		fxKey = '';
		frameModel();

	}

	return {
		load,
		wear,
		put,
		boost() {

			// Lit as it is driving, with its burst (unless it's burning already).
			if ( demo <= 0 ) fx?.ignite();
			demo = DEMO;

		},
		start() {

			last = 0;
			renderer.setAnimationLoop( frame );

		},
		stop() {

			renderer.setAnimationLoop( null );

		},
		get model() {

			return model;

		},
		get fx() {

			return fx;

		},
		get demo() {

			return demo;

		},
		renderer,
	};

}

// The turntable's floor: a soft round shadow fading out to its edge.
let floorTexture = null;
function floorPicture() {

	if ( floorTexture ) return floorTexture;
	const canvas = document.createElement( 'canvas' );
	canvas.width = canvas.height = 128;
	const ctx = canvas.getContext( '2d' );
	const gradient = ctx.createRadialGradient( 64, 64, 0, 64, 64, 64 );
	gradient.addColorStop( 0, 'rgba(255,255,255,0.22)' );
	gradient.addColorStop( 0.55, 'rgba(255,255,255,0.14)' );
	gradient.addColorStop( 0.9, 'rgba(255,255,255,0.05)' );
	gradient.addColorStop( 1, 'rgba(255,255,255,0)' );
	ctx.fillStyle = gradient;
	ctx.fillRect( 0, 0, 128, 128 );
	floorTexture = new CanvasTexture( canvas );
	floorTexture.colorSpace = SRGBColorSpace;
	return floorTexture;

}
