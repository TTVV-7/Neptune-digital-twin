import { Shape } from './fleet-british.js';
import { kind, sign } from './fleet-east.js';
import { indianKinds } from './fleet-indian.js';

// What's driven in Kuala Lumpur, Jakarta and Manila: the fleet's own cars in each city's taxi colours (Kuala Lumpur's red ones have
// white roofs), Jakarta's little vans on their routes and its blue three-wheelers (the auto-rickshaw's shape, its hood grey), and
// Manila's own two, drawn here: the jeepney, long in the nose, open at the back, bright metal and stripes, and the tricycle, a
// motorcycle with a covered seat at its side. Names no brand.

const flat = ( x, y ) => [ x / 2048, y / 3072 ], WHITE = flat( 1330, 1800 ), DARK = flat( 300, 1400 );

// --- the jeepney -----------------------------------------------------------------------------------
// Its nose is a box with a bright grille and two lamps, its body one long box with a row of open windows, benches along both
// sides, a rack on the roof, a board over the windscreen, and a step and a way in at the back.
function jeepney( fine ) {

	const s = new Shape(), W = 0.88, S = [ 1, - 1 ], slab = ( side, x0, x1, ...rest ) => s.box( Math.min( side * x0, side * x1 ), Math.max( side * x0, side * x1 ), ...rest );
	// Under it, the nose, the bonnet's lid and the wings over its front wheels.
	s.box( - 0.62, 0.62, 0.34, 0.6, - 2.9, 2.75, 'black' );
	s.box( - 0.56, 0.56, 0.6, 1.2, 1.6, 2.86, 'paint' );
	s.quad( [ - 0.57, 1.2, 2.88 ], [ 0.57, 1.2, 2.88 ], [ 0.66, 1.34, 1.58 ], [ - 0.66, 1.34, 1.58 ], [ 0, 1, 0.1 ], 'paint' );
	for ( const side of S ) {

		s.quad( [ side * 0.57, 1.2, 2.88 ], [ side * 0.66, 1.34, 1.58 ], [ side * 0.66, 1.1, 1.58 ], [ side * 0.57, 1.1, 2.88 ], [ side, 0, 0 ], 'silver' );
		slab( side, 0.52, 0.9, 0.84, 0.9, 1.72, 2.82, 'paint' );
		slab( side, 0.52, 0.9, 0.62, 0.86, 2.78, 2.84, 'paint' );
		slab( side, 0.56, 0.9, 0.42, 0.88, 1.6, 1.72, 'paint' );
		s.disc( side * 0.68, 1.0, 2.9, 0.12, 'round', 1, fine ? 14 : 8 );
		s.ahead( side * 0.74, 0.76, 2.85, 0.16, 0.08, 'amber' );

	}

	// The grille: bright, with dark slots; the bumper, the plate.
	s.ahead( 0, 0.9, 2.875, 0.94, 0.52, 'silver' );
	for ( let i = 0; i < ( fine ? 7 : 3 ); i ++ ) s.ahead( 0, 0.7 + i * ( fine ? 0.065 : 0.17 ), 2.882, 0.74, fine ? 0.03 : 0.08, 'black' );
	s.box( - 0.9, 0.9, 0.44, 0.6, 2.92, 3.02, 'silver' );
	s.ahead( 0, 0.52, 3.025, 0.4, 0.11, 'white' );
	s.ahead( 0, 0.52, 3.03, 0.3, 0.09, 'plate' );
	// The windscreen in two, leaning, its frame, and the board over it with where it's going.
	s.quad( [ - 0.8, 1.3, 1.62 ], [ 0.8, 1.3, 1.62 ], [ 0.8, 1.94, 1.4 ], [ - 0.8, 1.94, 1.4 ], [ 0, 0.3, 1 ], 'glass' );
	s.box( - 0.03, 0.03, 1.3, 1.94, 1.5, 1.64, 'silver' );
	s.box( - W, W, 1.2, 1.34, 1.46, 1.66, 'silver' );
	s.box( - W - 0.04, W + 0.04, 1.96, 2.26, 1.36, 1.72, 'paint' );
	s.ahead( 0, 2.11, 1.725, 1.56, 0.22, 'yellow' );
	s.ahead( 0, 2.11, 1.73, 1.1, 0.13, 'number' );
	// The long body: bright below, a band of the paint and a stripe of yellow on it, posts between the windows, the roof.
	for ( const side of S ) {

		s.box( Math.min( side * W, side * ( W - 0.05 ) ), Math.max( side * W, side * ( W - 0.05 ) ), 0.56, 1.32, - 2.95, 1.6, 'silver' );
		s.beside( side * ( W + 0.004 ), 1.12, - 0.68, 4.5, 0.3, 'paint', side );
		s.beside( side * ( W + 0.008 ), 0.93, - 0.68, 4.5, 0.05, 'yellow', side );
		s.beside( side * ( W + 0.008 ), 0.72, - 0.5, 2.9, 0.16, 'paint', side );
		for ( const z of fine ? [ 1.52, 0.72, - 0.02, - 0.76, - 1.5, - 2.24, - 2.92 ] : [ 1.52, - 0.02, - 1.5, - 2.92 ] ) slab( side, W - 0.05, W, 1.3, 1.98, z - 0.04, z + 0.04, 'silver' );
		// (Its seats' backs, seen through the windows.)
		slab( side, 0.44, 0.8, 0.86, 0.98, - 2.85, 0.6, 'black' );
		if ( fine ) { s.beside( side * ( W + 0.01 ), 1.12, - 0.9, 1.5, 0.12, 'yellow', side ); slab( side, W, W + 0.14, 1.42, 1.66, 1.6, 1.64, 'black' ); }
		s.ahead( side * 0.72, 0.8, - 2.96, 0.14, 0.2, 'red', - 1 );
		s.ahead( side * 0.72, 0.62, - 2.96, 0.14, 0.09, 'amber', - 1 );
		s.ahead( side * 0.72, 1.14, - 2.955, 0.3, 1.0, 'paint', - 1 );

	}

	s.box( - W - 0.03, W + 0.03, 1.96, 2.1, - 3.0, 1.5, 'silver' );
	s.beside( W + 0.034, 2.03, - 0.75, 4.4, 0.08, 'yellow' );
	s.beside( - W - 0.034, 2.03, - 0.75, 4.4, 0.08, 'yellow', - 1 );
	s.box( - 0.8, 0.8, 0.56, 0.62, - 2.95, 1.5, 'black' );
	s.box( - 0.5, 0.5, 0.36, 0.42, - 3.2, - 2.95, 'silver' );
	s.ahead( 0, 2.18, - 2.9, 0.7, 0.14, 'yellow', - 1 );
	s.ahead( 0, 0.48, - 3.0, 0.34, 0.09, 'plate', - 1 );
	// The spare on its left side, and the rack on the roof.
	if ( fine ) {

		for ( const x of [ - 0.78, 0.78 ] ) s.box( x - 0.015, x + 0.015, 2.24, 2.27, - 2.7, 0.9, 'silver' );
		for ( const z of [ - 2.7, - 1.8, - 0.9, 0, 0.9 ] ) { s.box( - 0.79, 0.79, 2.24, 2.27, z - 0.015, z + 0.015, 'silver' ); for ( const x of [ - 0.78, 0.78 ] ) s.box( x - 0.015, x + 0.015, 2.1, 2.25, z - 0.015, z + 0.015, 'silver' ); }
		for ( const x of [ - 0.3, 0.3 ] ) s.box( x - 0.03, x + 0.03, 1.25, 1.42, 2.5, 2.62, 'silver' );
		for ( const x of [ - 0.46, 0.46 ] ) s.box( x - 0.02, x + 0.02, 0.6, 1.98, - 2.94, - 2.9, 'silver' );

	}

	s.pair( 'cab', 2.2, 0.38, 0.88, 0.2, true, fine ? 16 : 9 );
	s.pair( 'cab', - 1.95, 0.38, 0.87, 0.24, false, fine ? 16 : 9 );
	return s.geometry();

}

// --- the tricycle ----------------------------------------------------------------------------------
// The motorcycle on its left, its rider's seat under the same roof; the sidecar on its right with a windscreen and a round front.
function tricycle( fine ) {

	const s = new Shape(), M = 0.42, sides = fine ? 14 : 8;
	// (The bike: a frame, a tank, a seat, a fork, bars and a lamp.)
	s.box( M - 0.12, M + 0.12, 0.3, 0.62, - 0.4, 0.34, 'black' );
	s.box( M - 0.13, M + 0.13, 0.66, 0.84, 0.0, 0.42, 'paint' );
	s.box( M - 0.13, M + 0.13, 0.7, 0.78, - 0.74, 0.0, 'black' );
	s.box( M - 0.05, M + 0.05, 0.3, 0.98, 0.56, 0.66, 'silver' );
	s.box( M - 0.32, M + 0.32, 0.98, 1.02, 0.46, 0.5, 'black' );
	s.disc( M, 0.88, 0.72, 0.1, 'round', 1, sides );
	s.box( M - 0.08, M + 0.08, 0.6, 0.64, 0.5, 0.96, 'paint' );
	s.ahead( M, 0.66, - 0.78, 0.14, 0.09, 'red', - 1 );
	// (The sidecar: a tub, bright trim, its seat, a windscreen, posts and the roof over all of it.)
	s.box( - 0.74, 0.14, 0.24, 0.72, - 0.66, 0.6, 'paint' );
	s.quad( [ - 0.74, 0.24, 0.6 ], [ 0.14, 0.24, 0.6 ], [ 0.08, 0.86, 0.84 ], [ - 0.68, 0.86, 0.84 ], [ 0, - 0.2, 1 ], 'paint' );
	for ( const [ x, k ] of [ [ - 0.74, - 1 ], [ 0.14, 1 ] ] ) s.quad( [ x, 0.24, 0.6 ], [ x, 0.86, 0.56 ], [ x - k * 0.06, 0.86, 0.84 ], [ x, 0.24, 0.6 ], [ k, 0, 0 ], 'paint' );
	s.ahead( - 0.3, 0.5, 0.735, 0.5, 0.1, 'silver' );
	s.beside( - 0.745, 0.6, - 0.05, 1.2, 0.06, 'silver', - 1 );
	s.beside( - 0.745, 0.42, - 0.05, 1.2, 0.14, 'yellow', - 1 );
	s.quad( [ - 0.68, 0.88, 0.83 ], [ 0.08, 0.88, 0.83 ], [ 0.08, 1.44, 0.6 ], [ - 0.68, 1.44, 0.6 ], [ 0, 0.2, 1 ], 'glass' );
	s.box( - 0.66, 0.08, 0.72, 0.84, - 0.6, - 0.1, 'black' );
	s.box( - 0.66, 0.08, 0.84, 1.3, - 0.66, - 0.58, 'paint' );
	for ( const [ x, z ] of [ [ - 0.7, 0.6 ], [ - 0.7, - 0.64 ], [ 0.12, 0.6 ], [ 0.12, - 0.64 ], [ 0.72, - 0.64 ] ] ) s.box( x - 0.02, x + 0.02, x > 0.5 ? 0.7 : 0.7, 1.52, z - 0.02, z + 0.02, 'silver' );
	s.box( - 0.78, 0.78, 1.5, 1.58, - 0.86, 0.86, 'paint' );
	s.ahead( 0, 1.54, 0.865, 1.5, 0.06, 'yellow' );
	s.ahead( - 0.3, 0.5, - 0.665, 0.34, 0.1, 'plate', - 1 );
	if ( fine ) { s.beside( - 0.785, 1.54, 0, 1.6, 0.06, 'yellow', - 1 ); s.box( M + 0.3, M + 0.34, 1.0, 1.2, 0.44, 0.48, 'black' ); }
	s.pair( 'cab', - 0.12, 0.25, 0.8, 0.09, false, sides );
	// (A sidecar has only the outer one: the first of the two is taken off again.)
	s.list = s.list.filter( q => q.wheel !== 1 );
	// (Its own two wheels stand one behind the other.)
	const from = s.list.length;
	s.pair( 'cab', 0.74, 0.27, 0.05, 0.1, true, sides );
	s.pair( 'cab', - 0.56, 0.27, 0.05, 0.1, false, sides );
	const moved = new Set( s.list.slice( from ) );
	for ( const q of moved ) q.p = [ q.p[ 0 ] + M, q.p[ 1 ], q.p[ 2 ] ];
	for ( const w of s.wheels.slice( 2 ) ) w[ 0 ] += M;
	return s.geometry();

}

// The auto-rickshaw with its yellow hood gone dark.
const hooded = shape => {

	const g = shape.clone(), { uv, part } = g.attributes;
	for ( let i = 0; i < uv.count; i ++ ) if ( Math.round( part.getX( i ) ) === 0 && Math.abs( uv.getX( i ) - 12 / 2048 ) < 1e-4 && Math.abs( uv.getY( i ) - 1728 / 3072 ) < 1e-4 ) uv.setXY( i, ...DARK );
	return g;

};

const known = new Map();
let drawn = null;
/** The kinds a place of these has beside the fleet's own: { taxia, angkota, jeepneya, ... }. */
export function southeasternKinds( kinds, region ) {

	if ( known.get( region )?.from === kinds ) return known.get( region ).made;
	const car = kinds.sedan, van = kinds.minivan, made = {};
	const taxi = ( hex, test, spot ) => kind( car, hex, test, car.height && sign( car ), spot );
	if ( region === 'kualalumpur' && car?.geometry ) Object.assign( made, { taxia: taxi( 0xc2201f, ( x, y ) => y > 0.93, WHITE ), taxib: taxi( 0x1f4fa8 ) } );
	if ( region === 'jakarta' ) {

		const { auto } = indianKinds( region );
		made.bajaj = { ...auto, geometry: hooded( auto.geometry ), close: hooded( auto.close ), hex: 0x1f6fc4 };
		if ( car?.geometry ) Object.assign( made, { taxia: taxi( 0x4f9fd8 ), taxib: taxi( 0xeeeeea ) } );
		// (The little vans: each route's colour, a band of white along its sides.)
		if ( van?.geometry ) for ( const [ name, hex ] of [ [ 'angkota', 0x35a0d6 ], [ 'angkotb', 0xc4302a ] ] ) made[ name ] = kind( van, hex, ( x, y ) => y > 0.62 && y < 0.84, null, WHITE );

	}

	if ( region === 'manila' ) {

		drawn ??= { jeepney: { geometry: jeepney( false ), close: jeepney( true ), width: 1.84, height: 2.27, length: 6.2, radius: 0.38, painted: true }, tricycle: { geometry: tricycle( false ), close: tricycle( true ), width: 1.6, height: 1.58, length: 2.05, radius: 0.27, painted: true } };
		for ( const [ name, hex ] of [ [ 'jeepneya', 0xb3241f ], [ 'jeepneyb', 0x1f55a8 ], [ 'jeepneyc', 0x2f8a4a ] ] ) made[ name ] = { ...drawn.jeepney, hex };
		for ( const [ name, hex ] of [ [ 'tricyclea', 0x2f6fc0 ], [ 'tricycleb', 0xb8332a ] ] ) made[ name ] = { ...drawn.tricycle, hex };
		if ( car?.geometry ) made.taxia = taxi( 0xf0f0ec );

	}

	known.set( region, { from: kinds, made } );
	return made;

}

/** What drives there, of every twenty. */
export const SOUTHEAST_TRAFFIC = {
	kualalumpur: [ 'sedan', 'hatchback', 'taxia', 'compact', 'suv', 'sedan', 'citybus', 'hatchback', 'minivan', 'compact', 'taxib', 'sedan', 'suv', 'pickup', 'taxia', 'hatchback', 'sedan', 'compact', 'suv', 'minivan' ],
	jakarta: [ 'minivan', 'suv', 'bajaj', 'taxia', 'angkota', 'minivan', 'compact', 'citybus', 'suv', 'bajaj', 'sedan', 'minivan', 'taxib', 'angkotb', 'compact', 'suv', 'bajaj', 'hatchback', 'minivan', 'pickup' ],
	manila: [ 'jeepneya', 'sedan', 'tricyclea', 'suv', 'jeepneyb', 'taxia', 'compact', 'tricycleb', 'minivan', 'jeepneyc', 'sedan', 'suv', 'taxia', 'jeepneya', 'tricyclea', 'pickup', 'citybus', 'compact', 'jeepneyb', 'suv' ],
};
/** And how much of what's parked is its own: [ name, up to this share ]. */
export const SOUTHEAST_PARKED = { kualalumpur: [ [ 'taxia', 0.05 ], [ 'compact', 0.2 ] ], jakarta: [ [ 'bajaj', 0.09 ], [ 'angkota', 0.13 ], [ 'minivan', 0.3 ] ], manila: [ [ 'tricyclea', 0.07 ], [ 'tricycleb', 0.13 ], [ 'jeepneya', 0.17 ], [ 'jeepneyb', 0.2 ] ] };
