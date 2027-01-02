import { Group } from 'three';
import { FrontCopies, Shape, showCells } from './front-kit.js';

// What stands about a golf course (golf-things-plan.js says where): carts with a roof, two seats and bags strapped on behind, the sign,
// bench and ball washer of a tee and its markers, and rakes. +z is the front of a cart and the side a tee's sign is read from.

const TOUCH = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
const NEAR = TOUCH ? 25 : 55, SEEN = TOUCH ? 130 : 280;
const BODIES = [ 0xf1efe6, 0xf1efe6, 0xe3dcc6, 0x24513a, 0x2b3f63, 0x7a2530 ];
const BLACK = 0x1b1c1e, FRAME = 0x36383b, SEAT = 0xcdbf9f, ROOF = 0xefece2, WOOD = 0x8d6a45, GREENED = 0x1f4a33, PALE = 0xf2f0e8;

// A wheel on its axle across ( x is its outer face ).
function wheel( s, x, y, z, r, w, sides, fine ) {

	const at = ( k, q, to ) => [ to, y + Math.cos( k / sides * 6.2832 ) * q, z + Math.sin( k / sides * 6.2832 ) * q ], side = Math.sign( x );
	for ( let k = 0; k < sides; k ++ ) {

		s.face( [ at( k, r, x - side * w ), at( k + 1, r, x - side * w ), at( k + 1, r, x ), at( k, r, x ) ], BLACK, 0, [ 0, Math.cos( ( k + 0.5 ) / sides * 6.2832 ), Math.sin( ( k + 0.5 ) / sides * 6.2832 ) ] );
		s.face( [ at( k, r, x ), at( k + 1, r, x ), [ x, y, z ] ], BLACK, 0, [ side, 0, 0 ] );
		if ( fine ) s.face( [ at( k, r * 0.55, x + side * 0.012 ), at( k + 1, r * 0.55, x + side * 0.012 ), [ x + side * 0.012, y, z ] ], 0xb9bbbc, 0, [ side, 0.2, 0 ] );

	}

}
function bag( s, x, hex, fine ) {

	s.own = true;
	s.bar( [ x, 0.55, - 1.08 ], [ x, 1.3, - 1.2 ], 0.25, 0.25, hex );
	s.bar( [ x, 1.24, - 1.19 ], [ x, 1.3, - 1.2 ], 0.27, 0.27, BLACK );
	if ( fine ) for ( const [ a, b, h, metal ] of [ [ - 0.07, 0.05, 0.24, BLACK ], [ 0.06, 0.04, 0.28, 0x8b2a2a ], [ 0, - 0.06, 0.18, 0xb8bcbf ], [ 0.07, - 0.06, 0.15, 0xb8bcbf ], [ - 0.07, - 0.05, 0.16, 0xb8bcbf ] ] ) {

		s.bar( [ x + a, 1.28, - 1.2 + b ], [ x + a, 1.3 + h, - 1.22 + b ], 0.014, 0.014, 0xc3c6c8 );
		s.block( x + a - 0.03, x + a + 0.05, 1.3 + h, 1.36 + h, - 1.26 + b, - 1.18 + b, metal, { sides: 'lrtfn' } );

	}

}
function cart( s, fine ) {

	s.own = false;
	// The tub: its floor and sides, the cowl in front with a slope to it, the box under the seats and the tail.
	s.block( - 0.58, 0.58, 0.27, 0.36, - 1.12, 1.08, 0xffffff, { sides: 'lrtfn' } );
	const side = ( x, line ) => { const out = Math.sign( x ); s.face( out > 0 ? line.map( ( [ z, y ] ) => [ x, y, z ] ) : line.map( ( [ z, y ] ) => [ x, y, z ] ).reverse(), 0xffffff, 0, [ out, 0.1, 0 ] ); };
	const cowl = [ [ 1.16, 0.34 ], [ 1.18, 0.58 ], [ 0.98, 0.8 ], [ 0.62, 0.93 ], [ 0.56, 0.36 ] ], tail = [ [ 0.02, 0.36 ], [ 0.02, 0.62 ], [ - 0.55, 0.72 ], [ - 1.1, 0.68 ], [ - 1.12, 0.36 ] ];
	for ( const [ line, w ] of [ [ cowl, 0.56 ], [ tail, 0.59 ] ] ) {

		side( w, line ); side( - w, line );
		for ( let i = 0; i + 1 < line.length; i ++ ) { const [ za, ya ] = line[ i ], [ zb, yb ] = line[ i + 1 ]; s.face( [ [ - w, ya, za ], [ w, ya, za ], [ w, yb, zb ], [ - w, yb, zb ] ], 0xffffff, 0, [ 0, Math.abs( zb - za ) + 0.05, yb - ya > 0 && za > 0.5 || za === 0.02 && zb === 0.02 ? 0.5 : - 0.3 ] ); }
		s.face( [ [ - w, line.at( - 1 )[ 1 ], line.at( - 1 )[ 0 ] ], [ w, line.at( - 1 )[ 1 ], line.at( - 1 )[ 0 ] ], [ w, line[ 0 ][ 1 ], line[ 0 ][ 0 ] ], [ - w, line[ 0 ][ 1 ], line[ 0 ][ 0 ] ] ], 0xffffff, 0, [ 0, - 1, 0 ] );

	}
	s.own = true;
	for ( const z of [ - 0.78, 0.84 ] ) for ( const x of [ - 0.61, 0.61 ] ) wheel( s, x, 0.23, z, 0.23, 0.18, fine ? 12 : 7, fine );
	// Seats, a back to lean on, its rails; the roof on its four posts, the glass; the wheel to steer.
	s.block( - 0.54, 0.54, 0.7, 0.83, - 0.5, 0.04, SEAT, { sides: 'lrtfn' } );
	s.face( [ [ - 0.52, 0.9, - 0.5 ], [ 0.52, 0.9, - 0.5 ], [ 0.52, 1.22, - 0.6 ], [ - 0.52, 1.22, - 0.6 ] ], SEAT, 0, [ 0, 0.2, 1 ] );
	s.face( [ [ 0.52, 0.9, - 0.58 ], [ - 0.52, 0.9, - 0.58 ], [ - 0.52, 1.22, - 0.68 ], [ 0.52, 1.22, - 0.68 ] ], BLACK, 0, [ 0, 0, - 1 ] );
	s.block( - 0.52, 0.52, 1.2, 1.23, - 0.68, - 0.6, SEAT, { sides: 'tlr' } );
	for ( const x of [ - 0.55, 0.55 ] ) { s.bar( [ x, 0.9, 0.66 ], [ x * 0.98, 1.84, 0.42 ], 0.035, 0.035, FRAME ); s.bar( [ x, 0.68, - 0.66 ], [ x * 0.98, 1.84, - 0.82 ], 0.035, 0.035, FRAME ); if ( fine ) s.bar( [ x, 0.95, - 0.5 ], [ x, 0.95, - 0.05 ], 0.05, 0.03, BLACK ); }
	s.face( [ [ - 0.52, 0.94, 0.655 ], [ 0.52, 0.94, 0.655 ], [ 0.51, 1.8, 0.435 ], [ - 0.51, 1.8, 0.435 ] ], 0xa9bcc0, 0, [ 0, 0.5, 0.8 ] );
	s.block( - 0.62, 0.62, 1.84, 1.9, - 1.05, 0.62, ROOF, { sides: 'lrtbfn' } );
	s.block( - 0.52, 0.52, 1.9, 1.93, - 0.92, 0.5, ROOF, { sides: 'lrtfn' } );
	if ( fine ) {

		s.bar( [ 0.27, 0.8, 0.6 ], [ 0.27, 1.02, 0.36 ], 0.04, 0.04, BLACK );
		for ( let k = 0; k < 10; k ++ ) { const at = t => [ 0.27 + Math.cos( t ) * 0.17, 1.03 + Math.sin( t ) * 0.12, 0.35 + Math.sin( t ) * 0.12 ]; s.bar( at( k * 0.6283 ), at( ( k + 1 ) * 0.6283 ), 0.025, 0.025, BLACK ); }
		for ( const x of [ - 0.38, 0.38 ] ) { s.block( x - 0.1, x + 0.1, 0.6, 0.7, 1.06, 1.17, 0xfaf6e2, { sides: 'lrtf' } ); s.block( x - 0.06, x + 0.06, 0.5, 0.58, - 1.14, - 1.1, 0xb02525, { sides: 'lrtn' } ); }
		s.block( - 0.57, 0.57, 0.3, 0.4, 1.14, 1.2, BLACK, { sides: 'lrtbf' } );
		s.bar( [ - 0.5, 1.02, - 1.02 ], [ 0.5, 1.02, - 1.02 ], 0.03, 0.03, FRAME );

	}
	// (Sorts: 0 has none strapped on, 1 a bag, 2 two.)
	s.only( 1, 2 ); bag( s, - 0.24, 0x1d3d66, fine );
	s.only( 2 ); bag( s, 0.24, 0x3a3b3d, fine );
	s.only(); s.own = false;

}

// The set at a tee: +z to the tee. The sign's hole is drawn as it lies, no two alike but for the two sides it can bend to.
function tee( s, fine ) {

	s.own = true;
	for ( const x of [ - 2.02, - 1.38 ] ) s.block( x - 0.05, x + 0.05, - 0.2, 1.28, - 0.05, 0.05, WOOD, { sides: 'lrtfn' } );
	s.block( - 2.1, - 1.3, 0.72, 1.24, 0.05, 0.1, GREENED, { sides: 'lrtbfn' } );
	const z = 0.106, spot = ( x, y, a, b, hex, dz = 0, n = 8 ) => s.face( Array.from( { length: n }, ( _, k ) => [ x + Math.cos( k / n * 6.2832 ) * a, y + Math.sin( k / n * 6.2832 ) * b, z + dz ] ), hex, 0, [ 0, 0, 1 ] );
	for ( const bend of [ 0, 1 ] ) {

		s.only( bend );
		const k = bend ? - 1 : 1;
		for ( const [ x, y, a, b ] of [ [ - 1.72 - k * 0.1, 0.84, 0.06, 0.06 ], [ - 1.72 - k * 0.06, 0.93, 0.075, 0.07 ], [ - 1.72 + k * 0.02, 1.02, 0.07, 0.07 ] ] ) spot( x, y, a, b, 0x6fae52 );
		spot( - 1.72 + k * 0.13, 1.11, 0.075, 0.055, 0x9fd873, 0.002 );
		if ( fine ) { spot( - 1.72 + k * 0.03, 1.13, 0.03, 0.022, 0xe9d9a4, 0.002, 6 ); spot( - 1.72 + k * 0.22, 1.05, 0.03, 0.025, 0xe9d9a4, 0.002, 6 ); s.face( [ [ - 1.72 - k * 0.14 - 0.03, 0.77, z + 0.002 ], [ - 1.72 - k * 0.14 + 0.03, 0.77, z + 0.002 ], [ - 1.72 - k * 0.14 + 0.03, 0.79, z + 0.002 ], [ - 1.72 - k * 0.14 - 0.03, 0.79, z + 0.002 ] ], PALE, 0, [ 0, 0, 1 ] ); }

	}
	s.only();
	if ( fine ) for ( const y of [ 0.74, 1.215 ] ) s.face( [ [ - 2.08, y, z ], [ - 1.32, y, z ], [ - 1.32, y + 0.012, z ], [ - 2.08, y + 0.012, z ] ], PALE, 0, [ 0, 0, 1 ] );
	// The bench.
	for ( const x of [ - 0.75, 0.75 ] ) { s.block( x - 0.05, x + 0.05, - 0.15, 0.42, - 0.25, 0.2, FRAME, { sides: 'lrfn' } ); s.bar( [ x, 0.42, - 0.22 ], [ x, 0.9, - 0.32 ], 0.06, 0.05, FRAME ); }
	for ( const from of fine ? [ - 0.22, - 0.07, 0.08 ] : [ - 0.22 ] ) s.block( - 0.9, 0.9, 0.42, 0.46, from, fine ? from + 0.13 : 0.21, WOOD, { sides: 'lrtbfn' } );
	for ( const y of fine ? [ 0.56, 0.74 ] : [ 0.6 ] ) s.face( [ [ - 0.9, y, - 0.23 ], [ 0.9, y, - 0.23 ], [ 0.9, y + ( fine ? 0.13 : 0.28 ), - 0.27 ], [ - 0.9, y + ( fine ? 0.13 : 0.28 ), - 0.27 ] ], WOOD, 0, [ 0, 0.2, 1 ] ), s.face( [ [ 0.9, y, - 0.27 ], [ - 0.9, y, - 0.27 ], [ - 0.9, y + 0.13, - 0.31 ], [ 0.9, y + 0.13, - 0.31 ] ], WOOD, 0, [ 0, 0, - 1 ] );
	// The ball washer, and a bin.
	s.turned( 1.5, 0, [ [ 0.035, - 0.15 ], [ 0.035, 0.85 ] ], FRAME, { sides: 5 } );
	s.turned( 1.5, 0, [ [ 0.02, 0.84 ], [ 0.12, 0.86 ], [ 0.12, 1.08 ], [ 0.07, 1.14 ], [ 0.001, 1.15 ] ], 0xa12a2a, { sides: fine ? 9 : 5 } );
	if ( fine ) { s.bar( [ 1.5, 1.14, 0 ], [ 1.5, 1.3, 0 ], 0.02, 0.02, 0xc3c6c8 ); s.turned( 1.5, 0, [ [ 0.001, 1.28 ], [ 0.035, 1.31 ], [ 0.001, 1.35 ] ], BLACK, { sides: 6 } ); }
	s.turned( 2.05, 0, [ [ 0.2, - 0.1 ], [ 0.24, 0.72 ], [ 0.25, 0.74 ], [ 0.1, 0.84 ], [ 0.001, 0.85 ] ], GREENED, { sides: fine ? 10 : 6 } );
	s.own = false;

}
// (Sorts: 0 to 2 the tees of the strong, the middling and the young, by colour; 3 a rake lying down.)
function small( s ) {

	s.own = true;
	for ( const [ k, hex ] of [ 0x2455a4, 0xf4f3ee, 0xb3262c ].entries() ) { s.only( k ); for ( const x of [ - 1, 1 ] ) s.turned( x, 0, [ [ 0.07, - 0.05 ], [ 0.1, 0.05 ], [ 0.09, 0.13 ], [ 0.001, 0.17 ] ], hex, { sides: 7 } ); }
	s.only( 3 );
	s.bar( [ 0, 0.03, - 0.8 ], [ 0, 0.05, 0.85 ], 0.03, 0.03, 0xd8c49a );
	s.block( - 0.3, 0.3, 0.02, 0.06, 0.84, 0.92, 0x2c4f3a, { sides: 'lrtfn' } );
	for ( let x = - 0.27; x < 0.3; x += 0.09 ) s.bar( [ x, 0.06, 0.88 ], [ x, 0.12, 0.89 ], 0.015, 0.015, 0x2c4f3a );
	s.only(); s.own = false;

}
let kit = null;
/** @returns { cart, tee, small: { near, far, triangles } } */
export const golfShapes = () => kit ??= Object.fromEntries( [ [ 'cart', cart ], [ 'tee', tee ], [ 'small', small ] ].map( ( [ name, make ] ) => { const [ near, far ] = [ ! TOUCH, false ].map( fine => { const s = new Shape(); make( s, fine ); return s; } ); return [ name, { near: near.geometry(), far: far.geometry(), triangles: [ near.triangles, far.triangles ] } ]; } ) );

/** @param plan planGolfThings()'s, at( e, n ) the ground's height. @returns (a part at a time) { group, count, update( camera ) }, or null */
export function* golfThingParts( plan, at ) {

	const { tees, markers, carts, rakes } = plan;
	if ( ! tees.length && ! carts.length && ! markers.length ) return null;
	const group = new Group(), cells = [], kit = golfShapes(), sets = { carts: new FrontCopies( kit.cart.near, { plain: kit.cart.far, near: NEAR, smash: 'golf-cart' } ), tees: new FrontCopies( kit.tee.near, { plain: kit.tee.far, near: NEAR, smash: 'golf-tee' } ), small: new FrontCopies( kit.small.near ) };
	group.name = 'golf course';
	for ( const { at: [ e, n ], heading, seed } of carts ) {

		// (Its nose up or down the slope it stands on.)
		const s = Math.sin( heading ) * 0.8, c = Math.cos( heading ) * 0.8, a = at( e + s, n + c ), b = at( e - s, n - c );
		sets.carts.add( e, ( a + b ) / 2, n, heading, Math.atan2( a - b, 1.6 ), 1, 1, 1, BODIES[ Math.floor( seed * BODIES.length ) ], seed * 7 % 1 < 0.2 ? 0 : seed * 7 % 1 < 0.45 ? 1 : 2 );

	}
	for ( const { at: [ e, n ], heading, number } of tees ) sets.tees.add( e, at( e, n ), n, heading, 0, 1, 1, 1, 0xffffff, number % 2 );
	markers.forEach( ( { at: [ e, n ], heading, wide }, i ) => sets.small.add( e, at( e, n ) + 0.02, n, heading, 0, wide, 1, 1, 0xffffff, i % 3 ) );
	for ( const { at: [ e, n ], heading } of rakes ) sets.small.add( e, at( e, n ) + 0.03, n, heading, 0, 1, 1, 1, 0xffffff, 3 );
	yield* sets.carts.building( group, cells, 'near', SEEN );
	yield* sets.tees.building( group, cells, 'near', SEEN );
	yield* sets.small.building( group, cells, false, TOUCH ? 40 : 80 );
	for ( const mesh of group.children ) Object.assign( mesh.userData, { square: true, flat: ! mesh.castShadow, clear: true } );
	return { group, count: { carts: carts.length, tees: tees.length, rakes: rakes.length }, update( camera ) { showCells( cells, camera ); } };

}
