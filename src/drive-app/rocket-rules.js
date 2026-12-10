// Rocket mode's numbers (docs/world-drive.md, "Rocket mode"): how far apart two worlds are, how long
// the flight between them takes, and what the boost rings and rocks do to it. Plain data and small
// functions, with no imports but the worlds' list, so the flight (rocket.js), main.js and the tests
// share them.
//
// The flight is squeezed: a real one to Mars takes months, this one under half a minute. Its length
// grows with the log of the real distance, so the Moon is a quick hop and Pluto the longest trip,
// but never more than a minute (TRIP).

import { WORLDS } from './worlds.js';

export const KM_PER_AU = 149597871;
export const LIGHT_KM_S = 299792;

// Where each world is: its distance from the Sun (AU), and, for a moon, its planet and how far out
// it goes round it (km). From orrery-bodies.js's (the real ones); kept here so this file needs no
// more than worlds.js.
export const PLACES = {
	mercury: { au: 0.39 },
	venus: { au: 0.72 },
	earth: { au: 1 },
	moon: { au: 1, parent: 'earth', km: 384400 },
	bennu: { au: 1.13 },
	mars: { au: 1.52 },
	phobos: { au: 1.52, parent: 'mars', km: 9376 },
	deimos: { au: 1.52, parent: 'mars', km: 23460 },
	vesta: { au: 2.36 },
	ceres: { au: 2.77 },
	enceladus: { au: 9.54, parent: 'saturn', km: 238000 },
	pluto: { au: 39.5 },
	charon: { au: 39.5, parent: 'pluto', km: 19591 },
};

// The flight's length (s): `short` for the nearest hop, `long` at most, `per` more for each doubling
// of the distance (in AU, past one Moon's worth).
export const TRIP = { short: 18, long: 60, per: 8 };

// The launch (s) before the trip's clock starts, and the coming in (s) after it's done.
export const LAUNCH = 3;
export const ARRIVE = 1.6;

// The boost rings: one every `every` s of the trip; through one, the rocket goes `burst` times
// faster for a moment (fading at `fade` a second) and its booster gets `fuel` back.
export const RINGS = { every: 1.4, burst: 1.6, fade: 0.9, fuel: 0.3, reach: 6 };
// The booster (held): `speed` times faster while it fires, draining `drain` of a full tank a second
// and filling `fill` a second while it doesn't.
export const BOOSTER = { speed: 1.2, drain: 0.32, fill: 0.08 };
// The rocks in the asteroid belt (crossed on any trip to, from or past it): one every `every` s
// while in it; one hit slows the rocket to `slow` of its speed for a moment.
export const ROCKS = { every: 0.35, slow: 0.45, reach: 3.2 };
// The belt, between these (AU).
export const BELT = [ 2.1, 3.3 ];

// How far apart two worlds are (km): a moon and its planet (or two moons of one planet, or the
// planet's moon and a moon of its) by how far out the moon goes; else by their distances from the
// Sun at their nearest (the game's squeezed solar system has no dates).
export function distanceKm( from, to ) {

	const a = PLACES[ from ];
	const b = PLACES[ to ];
	if ( ! a || ! b || from === to ) return 0;
	const planetA = a.parent ?? from;
	const planetB = b.parent ?? to;
	if ( planetA === planetB ) return Math.abs( ( a.km ?? 0 ) - ( b.km ?? 0 ) ) || ( a.km ?? 0 ) + ( b.km ?? 0 );
	return Math.abs( a.au - b.au ) * KM_PER_AU || 0.1 * KM_PER_AU;

}

// How long the trip between two worlds takes, with nothing to speed it up (s).
export function tripSeconds( from, to ) {

	const km = distanceKm( from, to );
	if ( ! km ) return 0;
	const moons = km / PLACES.moon.km;
	return Math.min( TRIP.long, Math.max( TRIP.short, TRIP.short + TRIP.per * Math.log2( Math.max( 1, moons ) ) / 4 ) );

}

// Whether a trip crosses the asteroid belt (where its rocks are).
export function crossesBelt( from, to ) {

	const a = PLACES[ from ]?.au;
	const b = PLACES[ to ]?.au;
	if ( a === undefined || b === undefined ) return false;
	const [ low, high ] = [ Math.min( a, b ), Math.max( a, b ) ];
	return low < BELT[ 1 ] && high > BELT[ 0 ];

}

// The worlds a rocket can go to from `from`: every other world, each with whether it's locked (a
// Supporter Pass world, without the pass) and its trip's length.
export function destinations( from, { pro = false } = {} ) {

	return Object.keys( WORLDS ).filter( id => id !== from && PLACES[ id ] ).map( id => ( {
		id,
		name: WORLDS[ id ].name,
		locked: !! WORLDS[ id ].pass && ! pro,
		seconds: Math.round( tripSeconds( from, id ) ),
		km: distanceKm( from, id ),
	} ) );

}

// A distance for the HUD: "384,400 km", "78.3 million km", "5.6 billion km".
export function kmText( km ) {

	if ( km >= 1e9 ) return `${ ( km / 1e9 ).toFixed( 1 ) } billion km`;
	if ( km >= 1e6 ) return `${ ( km / 1e6 ).toFixed( 1 ) } million km`;
	return `${ Math.round( km ).toLocaleString( 'en-US' ) } km`;

}

// A speed for the HUD: km/s, and how many times the speed of light once past it.
export function speedText( kmPerS ) {

	if ( kmPerS >= LIGHT_KM_S ) return `${ Math.round( kmPerS / LIGHT_KM_S ).toLocaleString( 'en-US' ) }× light speed`;
	return `${ Math.round( kmPerS ).toLocaleString( 'en-US' ) } km/s`;

}
