import './pro.css';
import { BOOSTS } from './boosts.js';
import { CARS } from './cars.js';
import { RIDES } from './levels.js';
import { PRO_RIDES } from './rides/index.js';
import { rideThumb } from './catalog.js';
import { RIDE_FEATS } from './achievement-rules.js';
import { WORKS } from './works.js';
import { listOf, OFF_EARTH } from './worlds.js';

// The Supporter Pass sheet: what the pass is and what comes with it (the rides, every Garage look at
// once, +50% XP for levels, the ⭐, more drives a day), opened from the globe's panel, the pause
// menu, the Garage, and anything locked (see pro.js). Its buy area says "Coming soon" until the
// payments code (supporter.js: signing in and Stripe) fills it with its own, and that calls
// setPro( true ) in pro.js once the pass is bought. The pass is bought once and kept for good, or
// for 24 hours (a day pass: the same pass, for a day), or monthly (a subscription).

export const PRICE = 'CA$19.99';
export const DAY_PRICE = 'CA$0.99';
export const MONTHLY_PRICE = 'CA$1.99/month';
const BADGE = '⭐ Supporter Pass';
const COUNTS = [ 'No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen', 'Twenty' ];
const count = n => COUNTS[ n ] ?? String( n );
// What the pass adds to the rides: the cars that need it or a level (cars.js, levels.js's ride
// rewards), and the rides built for it.
const LEVEL_CARS = CARS.filter( car => RIDES.some( reward => reward.id === car.id ) );
const PASS_CARS = CARS.filter( car => car.pro || LEVEL_CARS.includes( car ) );
// The work vehicles the pass unlocks (works.js; not those only achievements do): a level's, at once,
// and the pass's own (pro), whose pictures the sheet shows.
const PASS_WORKS = WORKS.filter( work => ! RIDE_FEATS[ work.id ] );
const WORKS_ONLY = PASS_WORKS.filter( work => work.pro );
const LEVEL_WORKS = PASS_WORKS.filter( work => RIDES.some( reward => reward.id === work.id ) );
// "The Moon, Mars, Vesta and Ceres": the worlds free for everyone, pass or not.
const FREE = listOf( OFF_EARTH );
const FREE_WORLDS = FREE[ 0 ].toUpperCase() + FREE.slice( 1 );
// How many of the Garage's boost styles the pass adds to the free ones (boosts.js).
const PASS_BOOSTS = BOOSTS.filter( style => ! style.free ).length;

let sheet = null;
// Called each time the sheet opens (main.js counts it for the play stats).
let onOpen = () => {};

export function openPass() {

	sheet ??= build();
	if ( ! sheet.open ) {

		sheet.showModal();
		onOpen();

	}

	sheet.querySelector( '.close' ).focus();

}

// fn() each time the sheet opens, from wherever it's opened.
export function onPassOpen( fn ) {

	onOpen = fn;

}

export function closePass() {

	sheet?.close();

}

// Where the buy button goes.
export function buyArea() {

	sheet ??= build();
	return sheet.querySelector( '.buy-area' );

}

// The lifetime pass's price as the Worker says it is (SUPPORTER_PRICE), in the sheet's words.
export function setPrice( price ) {

	if ( ! price ) return;
	sheet ??= build();
	sheet.querySelector( '.pass-price' ).textContent = price;

}

// The small badge on anything locked.
export function proBadge() {

	return Object.assign( document.createElement( 'span' ), { className: 'pro-badge', textContent: BADGE } );

}

function build() {

	const dialog = document.createElement( 'dialog' );
	dialog.id = 'pass';
	dialog.setAttribute( 'aria-labelledby', 'pass-title' );
	dialog.innerHTML = `
		<div class="sheet">
			<button type="button" class="close" aria-label="Close">&times;</button>
			<p class="pro-badge">${ BADGE }</p>
			<h2 id="pass-title">Supporter Pass</h2>
			<p class="lead">World Drive streams the real 3D world, and every drive costs us a little. The pass helps keep it running: <b>${ MONTHLY_PRICE }</b>, <b class="pass-price">${ PRICE }</b> once for good, or try it for a day. It comes with:</p>
			<ul class="perks">
				<li class="rides"><b>${ count( PASS_CARS.length + PASS_WORKS.length + PRO_RIDES.length ) } more rides</b><span>${ count( PASS_CARS.length ) } cars, ${ count( PASS_WORKS.length ).toLowerCase() } work vehicles (${ count( WORKS_ONLY.length ).toLowerCase() } only with the pass) and ${ count( PRO_RIDES.length ).toLowerCase() } built rides; levels bring ${ count( LEVEL_CARS.length + LEVEL_WORKS.length ).toLowerCase() } of them too.</span><div class="ride-icons"></div></li>
				<li><b>The whole Garage, now</b><span>Every look at once: 20 colours, finishes up to chrome, eight decals, rims, underglow, horns, ${ count( PASS_BOOSTS ).toLowerCase() } more boost styles (a galaxy, dragon fire...), flame colours and trails. Levels unlock some as you drive; the pass doesn't wait.</span></li>
				<li><b>+50% XP</b><span>Every level sooner, with its titles and level-only colours.</span></li>
				<li><b>A ⭐ on the leaderboard</b><span>By your name, for everyone to see.</span></li>
				<li><b>30 Earth drives a day</b><span>Instead of 1, even once the day's free drives are all taken. ${ FREE_WORLDS } are free for everyone.</span></li>
			</ul>
			<div class="buy-area">
				<button type="button" class="primary buy" disabled>Coming soon</button>
				<p class="small">Pay once, keep it for good. Buying opens soon.</p>
			</div>
		</div>`;
	dialog.querySelector( '.ride-icons' ).replaceChildren( ...[ ...PASS_CARS, ...WORKS_ONLY, ...PRO_RIDES ].map( ride => {

		// Each named by its picture alone, in two rows, which keeps the sheet short enough for Buy and
		// signing in to be on a laptop's screen.
		const icon = document.createElement( 'span' );
		icon.className = 'ride-icon';
		icon.title = ride.name;
		icon.setAttribute( 'role', 'img' );
		icon.setAttribute( 'aria-label', ride.name );
		// A car's or a work vehicle's picture is its thumbnail (rideThumb); a built ride's, its drawing.
		if ( ride.icon ) icon.innerHTML = ride.icon;
		else icon.append( Object.assign( document.createElement( 'img' ), { src: new URL( rideThumb( ride.id ), document.baseURI ).href, alt: '', loading: 'lazy' } ) );
		return icon;

	} ) );
	dialog.querySelector( '.close' ).addEventListener( 'click', () => dialog.close() );
	// A click on the backdrop (the dialog itself, round its sheet) closes it.
	dialog.addEventListener( 'click', e => e.target === dialog && dialog.close() );
	// Keys pressed here are the sheet's, not the game's: Esc closes it rather than driving on.
	dialog.addEventListener( 'keydown', e => e.stopPropagation() );
	document.body.append( dialog );
	return dialog;

}
