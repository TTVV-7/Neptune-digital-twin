import { EARTH_ONCE } from './earth-free.js';
import { APP } from './in-app.js';
import './pro.css';
import { BOOSTS } from './boosts.js';
import { CARS } from './cars.js';
import { RIDES } from './levels.js';
import { PRO_RIDES } from './rides/index.js';
import { rideThumb } from './catalog.js';
import { RIDE_FEATS } from './achievement-rules.js';
import { WORKS } from './works.js';
import { FREE_EARTH_DROPS, freeWorlds, listOf, PASS_WORLDS, WORLDS } from './worlds.js';
import { FINISHES, SWATCHES } from './paint.js';
import { chipOf, lookOf } from './weather-rules.js';
import { JET } from './on-foot.js';
import { FREE_STAGES, STAGES } from './city/tour-rules.js';

// The colours the pass gives (or comes with): not those only Discoveries unlock.
const PASS_SWATCHES = SWATCHES.filter( swatch => ! swatch.find );

// The Supporter Pass sheet: what the pass is and what comes with it (more Earth drives a day, first;
// the rides, which City Drive takes too; live weather on the Earth; every Garage look at once, +50% XP for levels, a name in gold), each
// shown as the game shows it (since 2026-12-04): the weather's real chip and each condition's sky in the game's
// own colours (weather-rules.js), the rides' thumbnails, the Garage's paint, a leaderboard row. Only
// the picture at the top is an illustration (drive/public/pass/hero.webp, made with hi3D), and it
// says so. The sheet scrolls under its buy area, which stays in view; opened from the globe's panel, the pause
// menu, the Garage, and anything locked (see pro.js). Its buy area says "Coming soon" until the
// payments code (supporter.js: signing in and Stripe) fills it with its own, and that calls
// setPro( true ) in pro.js once the pass is bought. The pass is bought once and kept for good, or
// for 24 hours (a day pass: the same pass, for a day), or monthly (a subscription).

export const PRICE = 'CA$19.99';
export const DAY_PRICE = 'CA$0.99';
export const MONTHLY_PRICE = 'CA$1.99/month';
// The app's words in place of Buy. (Google Play lets an app say where else its pass is sold, but not link
// or lead there: docs/android-app.md.)
export const NOT_SOLD_HERE = 'The Supporter Pass isn\'t sold in the app: it\'s on World Drive\'s website. Bought there, it works here once you sign in.';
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
// The worlds only the pass drives on, if any (none since 2026-12-22: the sheet leaves their perk out).
const PASS_ONLY = listOf( PASS_WORLDS );
// How many of the Garage's boost styles the pass adds to the free ones (boosts.js).
const PASS_BOOSTS = BOOSTS.filter( style => ! style.free ).length;
// Live weather's example chip (as the game writes it: chipOf), and a tile for each condition in its
// sky's colours (lookOf's), streaked where it rains and dotted where it snows.
const CHIP = { temp: 12, text: 'light rain', wind: 8.4 };
const SKIES = [ [ 'clear', 'Clear' ], [ 'clouds', 'Clouds' ], [ 'fog', 'Fog' ], [ 'rain', 'Rain' ], [ 'snow', 'Snow' ], [ 'storm', 'Storms' ] ];
const hex = n => `#${ n.toString( 16 ).padStart( 6, '0' ) }`;
// What the pass brings to World Drive Build (worlddrive.app/build): its 'supporter' plan, as
// src/build-plans.js's LIMITS.supporter and worker/drive/build.js's limitsOf have it (not imported,
// to keep Build's code out of the game's): change them together.
export const BUILD_PERK = 'The whole library and sets, 5 saved projects, 50 3D map views a month, share links and Build with Claude';
// The line over the sheet when Build sent them here (/?pass=build).
export const BUILD_WHY = 'The Supporter Pass unlocks World Drive Build too: one pass for the game and the site planner.';

let sheet = null;
// Called each time the sheet opens (main.js counts it for the play stats).
let onOpen = () => {};

// why: a line over the sheet saying what asked for the pass (a world only it drives on, the page's
// free drop-ins used), or none.
export function openPass( why = '' ) {

	sheet ??= build();
	const note = sheet.querySelector( '.why' );
	note.textContent = typeof why === 'string' ? why : '';
	note.hidden = ! note.textContent;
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

	if ( ! price || APP ) return;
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
			<div class="scroll">
				<header class="hero">
					<img src="${ new URL( 'pass/hero.webp', document.baseURI ).href }" alt="" width="1200" height="670" loading="lazy" />
					<div class="hero-text">
						<p class="pro-badge">⭐ Support World Drive</p>
						<h2 id="pass-title">Supporter Pass</h2>
					</div>
					<span class="art-note">Illustration</span>
				</header>
				<p class="why" role="status" hidden></p>
				<p class="lead">World Drive streams the real 3D world, and every drive costs us a little. The pass helps keep it running${ APP ? '' : `: <b>${ MONTHLY_PRICE }</b>, <b class="pass-price">${ PRICE }</b> once for good, or try it for a day` }. It comes with:</p>
				<ul class="perks">
					<li class="drives"><b>30 real Earth drives a day, drop in anywhere</b><span>Google's 3D map of the real world. Without the pass it's ${ EARTH_ONCE ? 'one free try' : 'one free drive a day' } with ${ FREE_EARTH_DROPS } drop-ins. City Drive, ${ freeWorlds() } are free for everyone.</span></li>${ PASS_WORLDS.length ? `
					<li class="worlds"><span class="new">New</span><b>${ PASS_ONLY[ 0 ].toUpperCase() + PASS_ONLY.slice( 1 ) }</b><span>${ PASS_WORLDS.length === 1 ? 'A world' : 'Worlds' } only supporters drive on, from NASA's own maps: ${ PASS_WORLDS.map( id => WORLDS[ id ].blurb ?? WORLDS[ id ].name ).join( '; ' ) }.</span></li>` : '' }
					<li class="rides"><b>${ count( PASS_CARS.length + PASS_WORKS.length + PRO_RIDES.length ) } more rides</b><span>${ count( PASS_CARS.length ) } cars, ${ count( PASS_WORKS.length ).toLowerCase() } work vehicles and ${ count( PRO_RIDES.length ).toLowerCase() } built rides; drive them in City Drive and on every world. Levels bring ${ count( LEVEL_CARS.length + LEVEL_WORKS.length ).toLowerCase() } of them too.</span><div class="ride-icons"></div></li>
					<li class="tour"><span class="new">New</span><b>${ STAGES.length - FREE_STAGES } more Stunt Tour stages</b><span>City Drive's levels, against the clock in any city: gates, jumps, flips, smashing and police chases, each harder than the last. The first ${ FREE_STAGES } are free.</span></li>
					<li class="weather">
						<span class="new">New</span>
						<b>Live weather on the real Earth</b>
						<span>The weather where you're driving, now: its clouds, fog, rain, snow and storms, its sky and its light, and the wind pushing you in the air. Or pick it yourself, and the time of day: sunset, night, rain or snow anywhere.</span>
						<p class="weather-chip"></p>
						<div class="skies"></div>
					</li>
					<li class="ride"><span class="new">New</span><b>Ride mode: your bike on the real Earth</b><span>Pair a smart trainer or power meter and a heart rate strap over Bluetooth, and ride the real roads: your watts set your speed, the real hills come back through the trainer, and every ride saves as a .FIT file for Strava or Garmin.</span></li>
					<li class="build"><span class="new">New</span><b>World Drive Build, unlocked</b><span>Plan real construction sites on the 3D map at worlddrive.app/build. ${ BUILD_PERK }.</span><a class="build-link" href="/build/app/" target="_blank" rel="noopener">Open World Drive Build</a></li>
					<li class="garage"><b>The whole Garage, now</b><span>Every look at once: ${ count( PASS_SWATCHES.length ).toLowerCase() } colours, finishes up to chrome, eight decals, rims, underglow, horns, ${ count( PASS_BOOSTS ).toLowerCase() } more boost styles (a galaxy, dragon fire...), flame colours and trails. Levels unlock some as you drive; the pass doesn't wait.</span><div class="swatches"></div><div class="finishes"></div></li>
					<li class="jetpack"><span class="new">New</span><b>The big jetpack tank</b><span>Get out and walk anywhere (G), free for everyone: run, vault, climb, wall-run and fly a jetpack. With the pass the jetpack flies for ${ JET.pass } seconds instead of ${ JET.free }.</span></li>
					<li class="xp"><b>+50% XP</b><span>Every level sooner, with its titles and level-only colours.</span><p class="xp-sample"><s>+46 XP</s> <b>+69 XP</b> · 1.4 km</p></li>
					<li class="board"><b>Your name in gold on the leaderboard</b><span>And over your car and among friends, a light sweeping across it, for everyone to see.</span><p class="board-row"><i>1</i><b class="gold-name">You</b><em>52,340</em></p></li>
				</ul>
			</div>
			<div class="buy-area">
${ APP ? '<p class="small">' + NOT_SOLD_HERE + '</p>' : `<button type="button" class="primary buy" disabled>Coming soon</button>
				<p class="small">Pay once, keep it for good. Buying opens soon.</p>` }
			</div>
		</div>`;
	dialog.querySelector( '.weather-chip' ).textContent = chipOf( CHIP );
	dialog.querySelector( '.skies' ).replaceChildren( ...SKIES.map( ( [ kind, name ] ) => {

		const look = lookOf( { kind, strength: 'moderate' } );
		const tile = document.createElement( 'span' );
		tile.className = `sky${ look.rain ? ' wet' : '' }${ look.snow ? ' snowy' : '' }`;
		tile.style.backgroundImage = `linear-gradient( ${ hex( look.sky[ 0 ] ) }, ${ hex( look.sky[ 1 ] ) } )`;
		tile.append( Object.assign( document.createElement( 'b' ), { textContent: name } ) );
		return tile;

	} ) );
	dialog.querySelector( '.swatches' ).replaceChildren( ...PASS_SWATCHES.map( swatch => Object.assign( document.createElement( 'span' ), {
		className: 'swatch', title: swatch.name, style: `background: ${ hex( swatch.hex ) }`,
	} ) ) );
	dialog.querySelector( '.finishes' ).replaceChildren( ...FINISHES.map( finish => Object.assign( document.createElement( 'span' ), { className: 'finish', textContent: finish.name } ) ) );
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
