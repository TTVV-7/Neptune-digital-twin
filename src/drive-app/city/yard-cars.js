import { Group, MeshLambertMaterial } from 'three';
import { Solid } from './district.js';
import { inYard } from './icon-places.js';
import { joinTracks } from './rails.js';
import { along, track } from './roadnet.js';

// The freight cars that stand in a port's own yard ( a landmark's `works`, icon-places.js ): strings of open coal
// cars, full and empty, on the tracks no train of rails.js runs on. All one mesh, that's driven into as well as seen.

const LONG = 16.4, HALF = 1.55, RAIL = 0.27;
const MOST = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0 ? 110 : 170;
const PAINTS = [ 0xaeb3b5, 0xa3a9ac, 0xb9bcba, 0x9ba1a5 ], ENDS = [ 0x9a3428, 0x1f6f78, 0xc9a227 ];

/**
 * Where they stand.
 * @param rails the city's tracks ([ east, north, ... ] in dm)
 * @param within( e, n ) whether a spot's in such a yard, free( e, n ) whether a car can stand there
 * @param busy the lines trains run on ([ { way } ]: rails.js)
 * @return [ { e, n, ue, un, full, tint, end } ]
 */
export function planYardCars( rails, { within, free = () => true, busy = [], most = MOST } ) {

	const cars = [], taken = new Map(), key = ( e, n ) => `${ Math.floor( e / 4 ) },${ Math.floor( n / 4 ) }`, spot = {};
	const near = ( e, n, r, own ) => {

		const ce = Math.floor( e / 4 ), cn = Math.floor( n / 4 );
		for ( let i = - 1; i <= 1; i ++ ) for ( let k = - 1; k <= 1; k ++ ) for ( const p of taken.get( `${ ce + i },${ cn + k }` ) ?? [] ) if ( p[ 2 ] !== own && ( p[ 0 ] - e ) ** 2 + ( p[ 1 ] - n ) ** 2 < r * r ) return true;
		return false;

	};
	const take = ( e, n, own ) => { const k = key( e, n ); if ( ! taken.has( k ) ) taken.set( k, [] ); taken.get( k ).push( [ e, n, own ] ); };
	for ( const { way } of busy ) for ( let d = 0; d <= way.length; d += 3 ) { along( way, d, spot ); if ( within( spot.e, spot.n ) ) take( spot.e, spot.n, - 1 ); }
	let seed = 90210;
	const random = () => ( ( seed = ( seed * 1664525 + 1013904223 ) >>> 0 ) / 4294967296 );
	const lines = joinTracks( rails ).map( p => track( Float32Array.from( p ) ) ).filter( way => way.length > 90 ).sort( ( a, b ) => b.length - a.length );
	lines.forEach( ( way, own ) => {

		// ( Clear of the switches at its ends; a string, a gap, the next. )
		let d = 26 + random() * 30, left = 0, full = false, end = 0;
		while ( d + LONG < way.length - 24 && cars.length < most ) {

			if ( left <= 0 ) { left = 7 + Math.floor( random() * 13 ); full = random() < 0.55; end = ENDS[ Math.floor( random() * ENDS.length ) ]; }
			const spots = [];
			let clear = true;
			for ( let k = 0; k <= 4 && clear; k ++ ) {

				along( way, d + LONG * k / 4, spot );
				spots.push( [ spot.e, spot.n ] );
				clear = within( spot.e, spot.n ) && free( spot.e, spot.n ) && ! near( spot.e, spot.n, 3.5, own );

			}

			// ( Something in the way: the string ends, and the next begins further on. )
			if ( ! clear ) { if ( left > 0 ) left = 0; d += 9; continue; }
			const [ a, , mid, , b ] = spots, long = Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] );
			for ( const [ e, n ] of spots ) take( e, n, own );
			cars.push( { e: ( a[ 0 ] + b[ 0 ] ) / 4 + mid[ 0 ] / 2, n: ( a[ 1 ] + b[ 1 ] ) / 4 + mid[ 1 ] / 2, ue: ( b[ 0 ] - a[ 0 ] ) / long, un: ( b[ 1 ] - a[ 1 ] ) / long, full, end, tint: PAINTS[ Math.floor( random() * PAINTS.length ) ] } );
			d += LONG + 0.9;
			if ( -- left <= 0 ) d += 40 + random() * 70;

		}

	} );
	return cars;

}

// Whether a car standing at a spot would block the view from where a drive starts, the terminal behind it out of sight.
export const inTheWay = starts => ( e, n ) => starts.some( ( { at, heading } ) => {

	const a = heading * Math.PI / 180, dx = e - at[ 0 ], dy = n - at[ 1 ], ahead = dx * Math.sin( a ) + dy * Math.cos( a );
	return ahead > - 14 && ahead < 130 && Math.abs( dx * Math.cos( a ) - dy * Math.sin( a ) ) < 16 + Math.max( 0, ahead ) * 0.6;

} );

/**
 * @param city its record, rails its tracks, at the ground's height, free and busy as planYardCars()'s
 * @return { group, cars } or null where no yard has any
 */
export function buildYardCars( city, rails, at, { free, busy } ) {

	const yards = ( city.landmarks ?? [] ).filter( l => l.works );
	if ( ! yards.length || ! rails?.length ) return null;
	const blocks = inTheWay( city.starts ?? [] );
	const cars = planYardCars( rails, { within: ( e, n ) => inYard( yards, e, n ), free: ( e, n ) => ! blocks( e, n ) && ( free?.( e, n ) ?? true ), busy } );
	if ( ! cars.length ) return null;
	const solid = new Solid();
	for ( const { e, n, ue, un, full, tint, end } of cars ) {

		const dir = { x: ue, y: un }, y = at( e, n ) + RAIL, half = LONG / 2;
		const box = ( along, across, y0, y1, halfL, halfW, hex, top = hex ) => solid.box( e + ue * along - un * across, n + un * along + ue * across, y + y0, y + y1, dir, halfL, halfW, hex, top );
		// Two bogies, the frame between them, the tub's four sides with their end posts, and what's in it.
		for ( const side of [ - 1, 1 ] ) box( side * ( half - 2.1 ), 0, 0, 0.86, 1.35, 1.12, 0x2c2a29 );
		box( 0, 0, 0.82, 1.12, half, 0.5, 0x3a3836 );
		for ( const side of [ - 1, 1 ] ) box( 0, side * ( HALF - 0.05 ), 1.0, 3.55, half - 0.3, 0.05, tint );
		for ( const side of [ - 1, 1 ] ) box( side * ( half - 0.35 ), 0, 1.0, 3.55, 0.05, HALF, side > 0 ? end : tint );
		for ( const side of [ - 1, 1 ] ) for ( let k = - 2; k <= 2; k ++ ) box( k * ( half - 0.5 ) / 2.3, side * ( HALF + 0.03 ), 1.0, 3.5, 0.07, 0.04, 0x8b9194 );
		if ( ! full ) { box( 0, 0, 1.0, 1.25, half - 0.4, HALF - 0.1, 0x4a4746 ); continue; }
		// ( Coal, heaped along the middle. )
		const spotOf = ( l, w, h ) => [ - ( e + ue * l - un * w ), y + h, n + un * l + ue * w ], L = half - 0.4, W = HALF - 0.1, R = L - 1.2;
		const edge = 3.35, ridge = 3.95;
		for ( const side of [ - 1, 1 ] ) {

			solid.quad( spotOf( - L, side * W, edge ), spotOf( L, side * W, edge ), spotOf( R, 0, ridge ), spotOf( - R, 0, ridge ), [ un * side * 0.35, 0.93, ue * side * 0.35 ], 0x1b1b1d );
			solid.quad( spotOf( side * L, - W, edge ), spotOf( side * L, W, edge ), spotOf( side * R, 0, ridge ), spotOf( side * R, 0, ridge ), [ - ue * side * 0.35, 0.93, un * side * 0.35 ], 0x1b1b1d );

		}

	}

	const group = new Group();
	group.name = 'yard cars';
	const mesh = solid.mesh( new MeshLambertMaterial( { vertexColors: true } ), 'yard cars' );
	mesh.castShadow = mesh.receiveShadow = true;
	group.add( mesh );
	return { group, cars };

}
