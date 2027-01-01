import { fillHudIcons, watchHudIcons } from '../hud-icons.js';
import { storage } from '../places.js';
import { rideUnlock, unlockChip } from '../vehicles.js';
import { secondFingerTaps } from './second-finger.js';

// What City Drive has of its own on a touch screen (its look is the end of drive/city/index.html's
// styles, under body.touch): the tray behind the "more" button, which walking, the horn, the weather
// and the time of day move into; the menu's rides as pictures to tap; HUD messages that say what the
// thumbs do; a word, once, about turning the phone sideways; and Safari kept from zooming the page
// or bouncing it about under a drive.

const $ = id => document.getElementById( id );
export const onTouch = () => document.body.classList.contains( 'touch' );
export const tapWord = () => onTouch() ? 'Tap' : 'Click';

// Messages naming keys, in place of the HUD's own words for a touch screen (drive-hud.js's
// TOUCH_WORDS), which speak of two arrows: here there's a stick, and icons on the buttons.
const WORDS = [
	[ 'A/D spin · W/S flip · Q/E roll', 'Stick to spin · GAS or BRAKE to flip · DRIFT + stick to roll' ],
	[ 'W/S flip · A/D spin · Boost to dive', 'Stick to spin · GAS or BRAKE to flip · BOOST to dive' ],
	[ 'W/S drive · A/D steer · Space up · Shift down', 'GAS and BRAKE to drive · stick to steer · UP and DOWN' ],
	[ 'W go · A/D steer · Space float · Shift drop faster', 'GAS to go · stick to steer · UP to float · DOWN to drop faster' ],
	[ 'Stuck? Press R', 'Stuck? Tap the arrow, top right' ],
];
// Two free rides' pictures drawn as the cars' are, for a dark card: the go-kart has none of its own,
// and the pickup's is on black.
const PICTURES = { 'go-kart': '/cars/thumbs/go-kart.webp', 'pickup-truck': '/cars/thumbs/pickup-truck.webp' };
// How long into the first drive the hint about turning the phone comes (ms), and what remembers it.
const SIDEWAYS_AFTER = 12000;
const SIDEWAYS_KEPT = 'city-sideways-hint';

// hud: the driving HUD; vehicles: the rides in the menu's list; toast( text, ms ).
// locked(): the rides not to be had yet. onRide(): the tray's Ride button, to the menu, where the rides are first.
export function createTouchUi( { hud, vehicles, toast, locked = () => [], onRide = () => {} } ) {

	const menu = $( 'menu' ), tray = $( 'tray' ), rides = $( 'rides' ), ride = $( 'ride' ), credit = $( 'credit' );
	const more = document.querySelector( '#side [data-do="more"]' );
	let dressed = false;

	const flash = hud.flash;
	hud.flash = ( message, kind ) => {

		if ( onTouch() ) for ( const [ keys, thumbs ] of WORDS ) message = message.replace( keys, thumbs );
		flash( message, kind );

	};

	// Menu, your level and the rest while a thumb's on GAS or the stick (second-finger.js).
	secondFingerTaps();

	// --- Safari's own gestures ---

	// (iOS zooms by pinching whatever the page's viewport says; the big map's own pinch is its own.)
	for ( const type of [ 'gesturestart', 'gesturechange' ] ) document.addEventListener( type, e => e.preventDefault(), { passive: false } );
	document.addEventListener( 'dblclick', e => onTouch() && ! e.target.closest( '#bigmap' ) && e.preventDefault() );
	// (With a listener here, however idle, iOS shows a button's :active look while it's pressed.)
	document.addEventListener( 'touchstart', () => {}, { passive: true } );
	// The keyboard pushes the page up for the search box, and iOS can leave it there.
	menu.addEventListener( 'focusout', () => setTimeout( () => window.scrollTo( 0, 0 ), 50 ) );

	// --- the tray ---

	function openTray( open = tray.hidden ) {

		tray.hidden = ! open;
		more.setAttribute( 'aria-expanded', String( open ) );

	}

	more.addEventListener( 'click', () => openTray() );
	// It stays open for another honk or the next weather; a press anywhere else puts it away.
	document.addEventListener( 'pointerdown', e => { if ( ! tray.hidden && ! e.target.closest?.( '#tray, #side [data-do="more"]' ) ) openTray( false ); }, true );

	// --- the rides ---

	const pick = id => {

		ride.value = id;
		ride.dispatchEvent( new Event( 'change' ) );

	};
	function showRide() {

		if ( ! dressed ) return;
		for ( const card of rides.children ) {

			const on = card.dataset.id === ride.value;
			card.setAttribute( 'aria-checked', String( on ) );
			if ( ! on || ! rides.offsetWidth ) continue;
			// (Brought into the strip's view, if it's out of it.)
			const left = card.offsetLeft - rides.offsetLeft, over = left + card.offsetWidth - rides.clientWidth;
			if ( left < rides.scrollLeft || over > rides.scrollLeft ) rides.scrollLeft = left - ( rides.clientWidth - card.offsetWidth ) / 2;

		}

	}

	ride.addEventListener( 'change', showRide );

	// Credits from the menu too, which on a phone lies over their chip.
	$( 'menu-credits' ).addEventListener( 'click', () => credit.querySelector( '.credit-chip' )?.click() );
	// (Open, the card is over everything, and clear of the home bar.)
	new MutationObserver( () => {

		const card = credit.querySelector( '.credit-all' );
		credit.classList.toggle( 'open', !! card && ! card.hidden );

	} ).observe( credit, { subtree: true, childList: true, attributes: true, attributeFilter: [ 'hidden' ] } );

	// The first time it's known to be a touch screen: at once on a phone, at the first touch on a
	// computer that has both.
	function dress() {

		if ( dressed ) return;
		dressed = true;
		const swap = Object.assign( document.createElement( 'button' ), { type: 'button', title: 'Change your ride' } );
		swap.dataset.do = 'ride';
		swap.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 16v-3.5l2.4-5.2A2 2 0 0 1 7.7 6h8.6a2 2 0 0 1 1.8 1.3l2.4 5.2V16a1 1 0 0 1-1 1h-15a1 1 0 0 1-1-1zM4 12.5h16"/><circle cx="7.5" cy="17" r="1.8"/><circle cx="16.5" cy="17" r="1.8"/></svg><span class="word">Ride</span>';
		swap.addEventListener( 'click', () => { swap.blur(); onRide(); } );
		tray.append( swap );
		for ( const name of [ 'out', 'horn', 'workshop' ] ) tray.append( document.querySelector( `[data-do="${ name }"]` ) );
		tray.append( $( 'weather' ), $( 'time' ), $( 'look' ), $( 'flood' ), $( 'below' ) );
		// (The sights, directions, and the way back to the globe, where there's a button for it.)
		for ( const name of [ 'tour', 'sights', 'route', 'globe' ] ) { const button = document.querySelector( `#side [data-do="${ name }"]` ); if ( button ) tray.append( button ); }
		watchHudIcons( $( 'hud' ) );
		fillHudIcons( tray );
		fillHudIcons( $( 'touch-help' ) );
		showRides( vehicles );

	}

	// The rides there are to pick, as cards (again when a level or the pass unlocks more).
	function showRides( list ) {

		vehicles = list;
		if ( ! dressed ) return;
		// (Then the ones still to unlock, each saying how: three free rides on their own look like all there are.)
		rides.replaceChildren( ...[ ...vehicles, ...locked() ].map( ( vehicle, i ) => {

			const card = Object.assign( document.createElement( 'button' ), { type: 'button' } );
			card.dataset.id = vehicle.id;
			card.setAttribute( 'role', 'radio' );
			// (Those drawn in code have a line drawing of their own.)
			const src = PICTURES[ vehicle.id ] ?? vehicle.thumb;
			if ( src ) card.append( Object.assign( document.createElement( 'img' ), { src, alt: '', loading: 'lazy', decoding: 'async' } ) );
			else if ( vehicle.icon ) card.insertAdjacentHTML( 'beforeend', vehicle.icon );
			card.append( Object.assign( document.createElement( 'span' ), { textContent: vehicle.name } ) );
			if ( i >= vehicles.length ) {

				const how = rideUnlock( vehicle );
				card.classList.add( 'locked' );
				card.append( Object.assign( document.createElement( 'em' ), { textContent: unlockChip( how, true ) } ) );
				card.addEventListener( 'click', () => toast( how.unlock ?? ( how.level === null ? `${ vehicle.name } comes with the Supporter Pass` : `${ vehicle.name } unlocks at level ${ how.level }${ how.pass ? ', or with the Supporter Pass' : '' }` ), 3500 ) );

			} else card.addEventListener( 'click', () => pick( vehicle.id ) );
			return card;

		} ) );
		showRide();

	}

	// --- turning the phone ---

	const upright = window.matchMedia( '(orientation: portrait) and (max-width: 520px)' );
	let sideways = 0;
	function hintSideways() {

		clearTimeout( sideways );
		if ( ! dressed || storage( () => localStorage.getItem( SIDEWAYS_KEPT ) ) ) return;
		sideways = setTimeout( () => {

			if ( upright.matches ) toast( 'Turn your phone sideways to see more of the road', 4000 );
			storage( () => localStorage.setItem( SIDEWAYS_KEPT, '1' ) );

		}, SIDEWAYS_AFTER );

	}

	return {

		dress, showRide, showRides, openTray,

		// 'driving', 'walking', 'paused' or 'globe', as main-game.js has it, when it changes.
		mode( now ) {

			openTray( false );
			if ( now === 'driving' ) hintSideways();
			else clearTimeout( sideways );

		},
	};

}
