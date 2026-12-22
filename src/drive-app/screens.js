// The screens and overlays round the globe and the drive: the splash while World Drive starts,
// full-screen notices (today's drives used up, the robot check, maps off, errors), the drop-in's
// loading card, the pause menu, the keys card and short messages.

import { EARTH_ONCE } from './earth-free.js';
import { EARTH, FREE_OFF_EARTH, listOf, MOON, onWorld, WORLDS } from './worlds.js';
import { artFor, artUrl, slideshow, SLIDE_MS } from './wait-art.js';

const $ = id => document.getElementById( id );
// "the Moon, Mars, Vesta and Ceres": every world but the Earth (all free), for the used-up notice.
const FREE = listOf( FREE_OFF_EARTH );

let toastTimer;
let countdownTimer;
let keysTimer;

export function splash( text ) {

	$( 'splash' ).hidden = false;
	$( 'splash' ).querySelector( '.status' ).textContent = text;

}

export function hideSplash() {

	$( 'splash' ).hidden = true;

}

// A full-screen notice instead of the globe: kind is 'used-up', 'robot', 'resting' or 'error'.
// options: retryAfter (s, for used-up), reason (used-up: 'visitor' for this visitor's own free
// drive, else everyone's for the day), message (for error), onRetry, onTestPad, onMoon (used-up:
// another world instead, `world` (the Moon unless it's said: the one the game is on), never limited,
// as none but the Earth is), onCity (used-up: City Drive at the same spot, free), onPass (used-up: "Get the Supporter Pass", the pass's sheet, where a day
// pass or the pass for good gives more today, whichever cap it was).
// passName (used-up): this browser was last signed in to an account with the Supporter Pass ('' when
// its name isn't known, null when it wasn't): the notice asks them to sign in again to use it.
// coins (used-up, the Earth's): coinPart's, the way to a bonus Earth drive bought with coins.
export function notice( kind, { retryAfter = 0, reason = '', message = '', onRetry, onTestPad, onMoon, onCity, onPass, world = MOON, passName = null, coins = null } = {} ) {

	hideSplash();
	const root = $( 'notice' );
	const passWords = onPass ? 'With the Supporter Pass you get 30 real Earth drives a day, for 24 hours, monthly or for good. ' : '';
	const texts = {
		'used-up': onMoon && passName !== null
			? [ 'Sign in to use your Supporter Pass', `You're signed out, so this drive was counted as a free player's. Your Supporter Pass${ passName ? ` (${ passName })` : '' } stays with your account: sign in again below, then press Drive here again.` ]
			: onMoon && ! EARTH_ONCE
			? ( reason === 'visitor'
				? [ 'You\'ve had today\'s free Earth drive', `The real 3D Earth is Google's map, streamed live, and each drive costs us a little, so everyone gets one free drive a day. Come back tomorrow for another. Sharing Wi-Fi or mobile data with others? Signing in gives you a free drive of your own. ${ passWords }City Drive goes to the same places for free, as often as you like, and ${ FREE } are free too.` ]
				: [ 'Today\'s free Earth drives are used up', `Each drive on the real 3D Earth costs us a little, so there's a daily limit for everyone together. Come back tomorrow for a fresh set. ${ passWords }City Drive goes to the same places for free, as often as you like, and ${ FREE } are free too.` ] )
			: onMoon
			? ( reason === 'tried'
				? [ 'You\'ve had your free try of the real Earth', `The real 3D Earth is Google's map, streamed live, and each drive costs us a little, so everyone gets one free try. ${ passWords }City Drive goes to the same places for free, as often as you like, and ${ FREE } are free too.` ]
				: reason === 'visitor'
				? [ 'Today\'s free try here is taken', `Everyone gets one free try of the real 3D Earth, but only one a day on the same internet connection, and today's is used. Yours is still waiting: come back tomorrow, or sign in for one of your own. ${ passWords }City Drive is free, as often as you like, and ${ FREE } are free too.` ]
				: [ 'Today\'s free tries are used up', `Each drive on the real 3D Earth costs us a little, so there's a daily limit on free tries for everyone together. Yours is still waiting: come back tomorrow. ${ passWords }City Drive is free, as often as you like, and ${ FREE } are free too.` ] )
			: [ 'Today\'s free drives are used up', 'World Drive streams the real 3D world, and each drive costs us a little, so there\'s a daily limit. Come back tomorrow for a fresh set of drives.' ],
		robot: [ 'We couldn\'t check you\'re a person', 'The quick robot check didn\'t go through. It can help to turn off a blocker for this site, or try another browser.' ],
		resting: [ 'World Drive is getting ready', 'The 3D world is switched off for now. Check back soon.' ],
		error: [ 'Something went wrong', message || 'World Drive couldn\'t start. Try again in a moment.' ],
	}[ kind ];
	root.dataset.kind = kind;
	root.querySelector( '.title' ).textContent = texts[ 0 ];
	root.querySelector( '.message' ).textContent = texts[ 1 ];

	const buttons = root.querySelector( '.buttons' );
	buttons.replaceChildren();
	const button = ( text, onClick, primary = true ) => {

		const b = Object.assign( document.createElement( 'button' ), { type: 'button', textContent: text, className: primary ? 'primary' : '' } );
		b.addEventListener( 'click', onClick );
		buttons.append( b );

	};

	if ( onRetry ) button( 'Try again', () => {

		root.hidden = true;
		onRetry();

	} );
	if ( onPass ) button( 'Get the Supporter Pass', () => onPass() );
	if ( onCity ) button( 'City Drive (free)', () => onCity(), ! onPass );
	if ( onMoon ) button( `Drive ${ onWorld( world ) }`, () => {

		root.hidden = true;
		onMoon();

	}, ! onPass && ! onCity );
	if ( onTestPad ) button( 'Drive the test pad', () => {

		root.hidden = true;
		onTestPad();

	}, ! onRetry );

	const countdown = root.querySelector( '.countdown' );
	clearInterval( countdownTimer );
	countdown.hidden = kind !== 'used-up' || ! retryAfter || reason === 'tried';
	if ( ! countdown.hidden ) {

		const until = Date.now() + retryAfter * 1000;
		const tick = () => {

			const left = Math.max( 0, until - Date.now() );
			const hours = Math.floor( left / 3600000 );
			const minutes = Math.ceil( ( left % 3600000 ) / 60000 );
			countdown.textContent = left > 0 ? `${ onMoon ? ( EARTH_ONCE ? 'Free tries again' : 'Fresh Earth drives' ) : 'Fresh drives' } in ${ hours ? `${ hours } h ` : '' }${ minutes } min` : `${ onMoon ? ( EARTH_ONCE ? 'Free tries' : 'Fresh Earth drives' ) : 'Fresh drives' } are ready: reload the page.`;

		};

		tick();
		countdownTimer = setInterval( tick, 30000 );

	}

	root.querySelector( '.coins' )?.remove();
	if ( kind === 'used-up' && onMoon && coins ) countdown.after( coinPart( coins, reason ) );

	root.hidden = false;

}

// The used-up notice's coins (Tom's ask, 2026-12-11: out of Earth drives, earn coins for more): the
// balance on its way to a bonus Earth drive (coins-rules.js's DRIVE_PRICE), a buy once it's there,
// and where coins come from till then. coins: { have, price, held, buy: async () => ({ ok,
// why }), onDrive (after a buy: ask for the Earth again) }. reason: the notice's ('visitor': this
// player's free drive had; 'daily': everyone's, which a bonus drive can't get past today).
// Drives already waiting mean today's one bonus drive is had (the Worker would have taken one), so
// they wait for tomorrow.
function coinPart( coins, reason ) {

	const el = ( tag, className, text = '' ) => Object.assign( document.createElement( tag ), { className, textContent: text } );
	const n = value => Math.max( 0, Math.floor( value ) ).toLocaleString( 'en-US' );
	const part = el( 'div', 'coins' );
	const { have, price, held } = coins;
	part.append( el( 'p', 'coins-title', '🪙 Earn more Earth drives with coins' ) );
	const bar = el( 'div', 'coins-bar' );
	bar.setAttribute( 'role', 'progressbar' );
	bar.setAttribute( 'aria-label', 'Coins toward a bonus Earth drive' );
	bar.setAttribute( 'aria-valuemin', '0' );
	bar.setAttribute( 'aria-valuemax', String( price ) );
	bar.setAttribute( 'aria-valuenow', String( Math.min( have, price ) ) );
	const fill = el( 'i', '' );
	fill.style.width = `${ Math.min( 100, have / price * 100 ) }%`;
	bar.append( fill );
	part.append( bar, el( 'p', 'coins-count', `🪙 ${ n( Math.min( have, price ) ) } of ${ n( price ) } for a bonus Earth drive` ) );
	const line = el( 'p', 'coins-line' );
	const earn = 'Drive the Moon or Mars for free to earn them: about 10 coins a minute, 20 for a new area or a Discovery, 50 for a famous start spot, and your Moon base grows more while you\'re away.';
	part.append( line );

	const show = () => {

		line.textContent = held > 0
			? `You have ${ held } bonus Earth drive${ held > 1 ? 's' : '' } waiting. You can use one a day, so your next is ready tomorrow.`
			: have >= price
			? ( reason === 'daily'
				? 'You have enough for a bonus Earth drive. Today\'s Earth drives for everyone are all taken, so one bought now waits for another day.'
				: 'You have enough for a bonus Earth drive: one more drive on the real 3D Earth today.' )
			: `${ n( price - have ) } more to go. ${ earn }`;

	};

	show();
	if ( held === 0 && have >= price ) {

		const buy = el( 'button', 'primary coin-buy', `Buy one for 🪙 ${ n( price ) }` );
		buy.type = 'button';
		buy.addEventListener( 'click', async () => {

			buy.disabled = true;
			const result = await coins.buy();
			if ( ! result?.ok ) {

				buy.disabled = false;
				line.textContent = result?.why || 'That didn\'t work. Try again in a moment.';
				return;

			}

			buy.remove();
			fill.style.width = '100%';
			// The Earth's the way on now, not the Moon's button below.
			part.closest( '#notice' )?.querySelectorAll( '.buttons button.primary' ).forEach( b => b.classList.remove( 'primary' ) );
			if ( reason === 'daily' || ! coins.onDrive ) {

				line.textContent = `Bought! It's used the next time you pick the real 3D Earth after ${ EARTH_ONCE ? 'your free try' : 'the day\'s free drive' }.`;
				return;

			}

			line.textContent = 'Bought! One bonus Earth drive is yours. (If you\'ve had a bonus drive today already, it waits for tomorrow.)';
			const go = el( 'button', 'primary coin-drive', 'Drive the Earth now' );
			go.type = 'button';
			go.addEventListener( 'click', () => coins.onDrive() );
			part.append( go );

		} );
		part.append( buy );

	}

	return part;

}

// The world the next drop-in's card is for (main.js, as the world changes): its picture's.
let artWorld = 'earth';
export function setLoadingWorld( world ) {

	artWorld = world;

}

// The drop-in's card's picture (wait-art.js): fades in over the drawn scene once it's loaded, so a
// slow or failed fetch leaves the drawn one.
function showArt( root ) {

	const scene = root.querySelector( '.scene' );
	clearTimeout( slideTimer );
	scene.querySelectorAll( '.art' ).forEach( img => img.remove() );
	let last = null;
	try { last = localStorage.getItem( 'worldDriveWaitArt' ); } catch {}
	const id = artFor( artWorld, last );
	try { localStorage.setItem( 'worldDriveWaitArt', id ); } catch {}
	const slides = slideshow( artWorld, id );
	let at = 0;
	const show = () => {

		const img = Object.assign( document.createElement( 'img' ), { className: 'art', alt: '', decoding: 'async' } );
		img.dataset.art = slides[ at ];
		img.addEventListener( 'load', () => {

			img.classList.add( 'in' );
			// The one before goes once this one has faded in over it.
			for ( const old of scene.querySelectorAll( '.art' ) ) if ( old !== img ) setTimeout( () => old.remove(), 1200 );

		} );
		img.addEventListener( 'error', () => img.remove() );
		img.src = artUrl( slides[ at ] );
		scene.append( img );
		// Next picture while the card is still up; the timer stops once it's hidden.
		if ( slides.length > 1 ) slideTimer = setTimeout( () => {

			if ( root.hidden || ! scene.isConnected ) return;
			at = ( at + 1 ) % slides.length;
			show();

		}, SLIDE_MS );

	};
	show();

}
let slideTimer = 0;

// The drop-in's card's line saying the ground is real (the owner's ask, 2026-12-09): on the Earth,
// Google's photorealistic 3D of the place itself; on another world, the mission's maps it's built
// from, named from its credit without the world or the bracketed partners (worlds.js: "Mars: NASA MGS
// MOLA, Viking (USGS)" says "NASA MGS MOLA, Viking"). Its heights and colours are those maps; only the
// smallest craters and rocks are made up.
export function realLine( world ) {

	if ( world === EARTH || ! WORLDS[ world ] ) return 'Real data: every road, building and tree is Google\'s photorealistic 3D of the actual place.';
	const { credit = '', the } = WORLDS[ world ];
	const source = credit.replace( /^[^:]*:\s*/, '' ).replace( /\s*\([^)]*\)/g, '' ).trim();
	const named = source.replace( /, (?=[^,]*$)/, ' and ' );
	return source ? `Real data: built from ${ named } maps of ${ the }'s actual surface.` : `Real data: ${ the } as it actually is.`;

}

// The drop-in's card: what's happening, and how far the tiles have loaded (0 to 1, or null).
export function loading( title, progress = null ) {

	const root = $( 'loading' );
	if ( root.hidden ) {

		startTips( root );
		showArt( root );
		const real = root.querySelector( '.real' );
		if ( real ) real.textContent = realLine( artWorld );

	}
	root.hidden = false;
	root.querySelector( '.title' ).textContent = title;
	setProgress( progress );

}

export function setProgress( progress ) {

	const bar = $( 'loading' ).querySelector( '.bar' );
	bar.hidden = progress === null;
	if ( progress !== null ) bar.firstElementChild.style.transform = `scaleX(${ Math.max( 0.04, Math.min( 1, progress ) ) })`;

}

export function hideLoading() {

	clearTimeout( slideTimer );
	$( 'loading' ).hidden = true;
	clearInterval( tipTimer );

}

// The drop-in's card's tips (drive/index.html's, as its scene is), a new one every few seconds
// while it's up.
let tipTimer;
function startTips( root ) {

	const loading = window.worldDriveLoading;
	const tip = root.querySelector( '.tip' );
	clearInterval( tipTimer );
	if ( ! loading ) {

		tip.hidden = true;
		return;

	}

	const show = () => {

		tip.classList.remove( 'in' );
		void tip.offsetWidth;
		tip.innerHTML = `<b>Tip</b> ${ loading.nextTip() }`;
		tip.classList.add( 'in' );

	};
	show();
	tipTimer = setInterval( show, 5000 );

}

export function pause( show ) {

	$( 'pause' ).hidden = ! show;
	if ( show ) $( 'pause' ).querySelector( '.resume' ).focus();

}

export function isPaused() {

	return ! $( 'pause' ).hidden;

}

// The driving keys, shown for a while as a drive starts (and with the ? button).
export function showKeys( ms = 7000 ) {

	const keys = $( 'drive-ui' ).querySelector( '.keys' );
	keys.hidden = false;
	clearTimeout( keysTimer );
	if ( ms ) keysTimer = setTimeout( () => keys.hidden = true, ms );

}

export function toggleKeys() {

	const keys = $( 'drive-ui' ).querySelector( '.keys' );
	if ( keys.hidden ) showKeys( 0 );
	else hideKeys();

}

export function hideKeys() {

	clearTimeout( keysTimer );
	$( 'drive-ui' ).querySelector( '.keys' ).hidden = true;

}

// A short message; with `action` ({ label, onClick }), a button after it (driving with others'
// "Join").
export function toast( text, ms = 5000, action = null ) {

	const root = $( 'toast' );
	root.textContent = text;
	if ( action ) {

		const button = Object.assign( document.createElement( 'button' ), { type: 'button', className: 'toast-action', textContent: action.label } );
		button.addEventListener( 'click', () => {

			root.hidden = true;
			action.onClick();

		} );
		root.append( ' ', button );

	}

	root.hidden = false;
	clearTimeout( toastTimer );
	toastTimer = setTimeout( () => root.hidden = true, ms );

}
