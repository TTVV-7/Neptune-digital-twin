import { BoxGeometry, ConeGeometry, CylinderGeometry, Group, LatheGeometry, MeshBasicMaterial, SphereGeometry, TorusGeometry, Vector2, Vector3 } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { paintedMaterial } from './bushes.js';
import { Copies } from './district.js';
import { glows } from './lighting.js';
import { REFINERY, flameShape } from './refinery.js';
import { box, drum, part } from './rooftops.js';
import { cap, hoop, ladder, round, seam, strut, wall } from './works-parts.js';
import { paintOf } from './works-plan.js';

// The standard storage tank, silo, water tower, mast, floodlight, harbour light, lighthouse, lookout, cooling tower, gasholder and siren, put wherever the world map has one
// (works-plan.js). Each kind is one small model made here once, instanced by square and stretched to the size of the one that's
// there: a tank with its seams, its roof, the stair round it and the rail along its top.

const TOUCH = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
const CELL = 400;
const STEEL = 0x8d969b, PALE = 0xb9bfc1, DARK = 0x33383c, WHITE = 0xf4f3ee, CONCRETE = 0xc9c5ba, RED = 0xc23a2e;
// How far each is seen (m): the big ones over a whole city.
const FAR = { arms: 1500, helter: 1200, crude: 2600, cracker: 2600, spheres: 1500, flare: 4000, flame: 4000, tank: 900, tanklet: 420, silo: 900, waterball: 2600, waterlegs: 2600, waterbowl: 2600, monopole: 700, lattice: 1600, floodlight: 700, beacon: 600, lighthouse: 2600, cooling: 5000, gasholder: 1800, lookoutwood: 900, lookoutsteel: 1500, lookoutstone: 900, siren: 400, chimney: 5000, chimneylet: 1600 };

// The models, each with the size it was made at: [ radius, height, shape ].
const MAKE = {
	// A big one, white: its plates' seams, a low cone of a roof with a hatch and vents, the rail, the stair that winds up a third of the way round.
	tank() {

		const r = 12, h = 12, turn = Math.PI * 0.62, steps = 26, on = k => [ Math.cos( k / steps * turn ) * ( r + 0.55 ), Math.sin( k / steps * turn ) * ( r + 0.55 ) ];
		return [ r, h, mergeGeometries( [
			wall( r, r, - 1.5, h, WHITE, 36 ), cap( r + 0.08, 0.8, h, h + 0.85, 0xe6e7e3, 36 ), seam( r + 0.05, PALE, 0.35, 0.18, 36 ), seam( r + 0.05, PALE, h - 0.1, 0.2, 36 ),
			...[ 2.4, 4.8, 7.2, 9.6 ].map( y => seam( r + 0.02, 0xc4c8c6, y, 0.07, 36 ) ),
			...round( 18, ( x, z ) => [ box( 0.05, 1.05, 0.05, STEEL, x * ( r - 0.15 ), h, z * ( r - 0.15 ) ) ] ), hoop( r - 0.15, 0.03, STEEL, h + 1.05, 36 ), hoop( r - 0.15, 0.022, STEEL, h + 0.55, 36 ),
			drum( 0.45, 0.5, PALE, 0, h + 0.8, 0, 10 ), drum( 0.35, 0.8, PALE, 4, h + 0.4, 3, 8 ), drum( 0.5, 0.35, STEEL, - r + 2.4, h + 0.15, 1.2, 10 ),
			...Array.from( { length: steps }, ( _, k ) => { const [ x, z ] = on( k + 0.5 ), g = new BoxGeometry( 1, 0.06, 0.62 ); g.rotateY( - ( k + 0.5 ) / steps * turn ); return part( g, STEEL, x, ( k + 0.7 ) / steps * h, z ); } ),
			...Array.from( { length: 9 }, ( _, k ) => { const a = on( k * steps / 9 ), b = on( ( k + 1 ) * steps / 9 ), f = 1 + 0.45 / r, y = q => q / 9 * h; return [ strut( [ a[ 0 ] * f, y( k ) + 1.1, a[ 1 ] * f ], [ b[ 0 ] * f, y( k + 1 ) + 1.1, b[ 1 ] * f ], 0.05, STEEL ), strut( [ a[ 0 ] * f, y( k ), a[ 1 ] * f ], [ a[ 0 ] * f, y( k ) + 1.1, a[ 1 ] * f ], 0.05, STEEL ) ]; } ).flat(),
			// (The pipe in, and its valve.)
			part( new CylinderGeometry( 0.28, 0.28, 3, 8 ).rotateX( Math.PI / 2 ), PALE, - 3, 0.75, - r - 1.4 ), drum( 0.42, 1.1, 0x3d6fa8, - 3, 0.2, - r - 1.7, 8 ),
		] ) ];

	},
	// A small one: a domed drum, a ladder up it.
	tanklet() {

		const r = 3, h = 6;
		return [ r, h, mergeGeometries( [
			wall( r, r, - 1, h, WHITE, 20 ), part( new SphereGeometry( r, 20, 4, 0, Math.PI * 2, 0, Math.PI / 2 ).scale( 1, 0.22, 1 ), 0xe9eae5, 0, h, 0 ), hoop( r, 0.06, PALE, h - 0.03, 20 ), hoop( r, 0.05, PALE, 0.2, 20 ), seam( r + 0.015, 0xc4c8c6, h / 2, 0.05, 20 ),
			...ladder( r + 0.25, 0, h + 0.7, STEEL ), drum( 0.28, 0.35, PALE, 0.6, h + 0.55, 0.3, 8 ), part( new CylinderGeometry( 0.12, 0.12, 1.4, 6 ).rotateX( Math.PI / 2 ), PALE, 1, 0.5, - r - 0.5 ),
		] ) ];

	},
	// A silo: tall and round, its hoops, a cone on top with its little head house, a caged ladder.
	silo() {

		const r = 3.2, h = 15;
		return [ r, h, mergeGeometries( [
			wall( r, r, - 1.5, h, WHITE, 24 ), cap( r + 0.12, 0.5, h, h + 1.5, 0xdadbd8, 24 ), ...[ 1, 3, 5, 7, 9, 11, 13 ].map( y => seam( r + 0.02, 0xb9bbb7, y, 0.08, 24 ) ), hoop( r + 0.05, 0.08, PALE, h, 24 ),
			box( 1.3, 1.2, 1.3, PALE, 0, h + 1.2, 0 ), box( 1.5, 0.1, 1.5, STEEL, 0, h + 2.4, 0 ),
			...ladder( r + 0.3, 0.3, h + 0.6, STEEL ), ...[ 3, 5, 7, 9, 11, 13 ].map( y => part( new TorusGeometry( 0.42, 0.025, 3, 8, Math.PI ).rotateX( Math.PI / 2 ), STEEL, 0, y, r + 0.32 ) ),
			strut( [ - r - 0.25, 0, 0 ], [ - r - 0.25, h + 0.9, 0 ], 0.22, PALE ), strut( [ - r - 0.25, h + 0.9, 0 ], [ - 0.4, h + 1.9, 0 ], 0.22, PALE ),
		] ) ];

	},
	// America's: a flattened ball on a stalk that spreads at its foot.
	waterball() {

		const h = 36;
		return [ 6, h, mergeGeometries( [
			wall( 3.1, 1.75, - 1, 5, WHITE, 20 ), wall( 1.75, 1.6, 5, h - 11, WHITE, 20 ), wall( 1.6, 4.2, h - 11, h - 8, WHITE, 24 ),
			part( new SphereGeometry( 7, 28, 14 ).scale( 1, 0.72, 1 ), WHITE, 0, h - 5.05, 0 ), hoop( 7.02, 0.12, 0xcdd2d4, h - 5.05, 28 ),
			...round( 10, ( x, z ) => [ box( 0.05, 0.9, 0.05, STEEL, x * 1.5, h - 0.15, z * 1.5 ) ] ), hoop( 1.5, 0.035, STEEL, h + 0.75, 12 ), drum( 0.4, 0.5, PALE, 0, h - 0.1, 0, 8 ),
			drum( 0.05, 2.4, DARK, 0.7, h, 0, 5 ), part( new SphereGeometry( 0.16, 8, 6 ), RED, 0.7, h + 2.5, 0 ), box( 1, 2.1, 0.1, 0x5f6b70, 0, 0, 2.95 ),
		] ) ];

	},
	// The older kind: a drum with a pointed roof on six braced legs.
	waterlegs() {

		const h = 34, top = h - 8.5, leg = ( x, z, y ) => { const k = 1 - 0.2 * y / top; return [ x * 5.4 * k, y, z * 5.4 * k ]; };
		return [ 6, h, mergeGeometries( [
			...round( 6, ( x, z, i ) => { const a = ( i + 1 ) / 6 * Math.PI * 2, x2 = Math.cos( a ), z2 = Math.sin( a ), out = [ strut( leg( x, z, - 0.8 ), leg( x, z, top + 0.6 ), 0.42, WHITE ) ];
				for ( let k = 0; k < 3; k ++ ) { const y0 = k * top / 3, y1 = ( k + 1 ) * top / 3; out.push( strut( leg( x, z, y1 ), leg( x2, z2, y1 ), 0.2, WHITE ), strut( leg( x, z, y0 ), leg( x2, z2, y1 ), 0.07, STEEL ), strut( leg( x2, z2, y0 ), leg( x, z, y1 ), 0.07, STEEL ) ); }
				return out; } ),
			drum( 0.55, top - 0.5, WHITE, 0, 0, 0, 10 ), part( new SphereGeometry( 5.2, 24, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2 ).scale( 1, 0.42, 1 ), WHITE, 0, top + 0.8, 0 ),
			wall( 5.2, 5.2, top + 0.8, h - 2, WHITE, 24 ), cap( 5.5, 0, h - 2, h + 0.6, 0xd4d7d6, 24 ), hoop( 5.9, 0.05, STEEL, top + 1.8, 24 ), part( new CylinderGeometry( 5.95, 5.95, 0.08, 24 ), STEEL, 0, top + 0.8, 0 ), part( new SphereGeometry( 0.25, 8, 6 ), PALE, 0, h + 0.7, 0 ),
			...ladder( 5.35, 8, top + 0.8, STEEL ),
		] ) ];

	},
	// Elsewhere: a concrete stalk opening into a bowl, a lantern on its roof.
	waterbowl() {

		const h = 36;
		return [ 6, h, mergeGeometries( [
			wall( 2.7, 2.3, - 1, h - 13, CONCRETE, 16 ), ...round( 8, ( x, z ) => [ strut( [ x * 2.75, 0, z * 2.75 ], [ x * 2.35, h - 13, z * 2.35 ], 0.34, 0xb8b4a8 ) ] ),
			wall( 2.3, 9, h - 13, h - 5.5, CONCRETE, 32 ), wall( 9, 9, h - 5.5, h - 2.6, 0xdad6cb, 32 ), hoop( 9.02, 0.13, 0xaaa69b, h - 5.5, 32 ), hoop( 9.05, 0.16, 0xaaa69b, h - 2.6, 32 ), cap( 9.1, 2, h - 2.6, h - 1.2, 0xb1ada2, 32 ),
			...round( 16, ( x, z ) => [ box( 0.55, 0.9, 0.55, 0x3a4348, x * 8.8, h - 4.6, z * 8.8 ) ] ), drum( 1.9, 1.5, CONCRETE, 0, h - 1.5, 0, 14 ), cap( 2.1, 0, h, h + 0.7, 0x8f9a94, 14 ), drum( 0.05, 4, DARK, 0, h + 0.5, 0, 5 ), box( 1.1, 2.2, 0.2, 0x55605f, 0, 0, 2.75 ),
		] ) ];

	},
	// A phone mast: a pole with three faces of panel aerials at its head, a cabinet and a fence at its foot.
	monopole() {

		const h = 30;
		return [ 1.6, h, mergeGeometries( [
			wall( 0.5, 0.24, - 0.5, h, 0xc3c8ca, 10 ), ...[ h - 1.2, h - 5 ].flatMap( ( y, k ) => [ 0, 1, 2 ].flatMap( s => {

				const a = s * Math.PI * 2 / 3 + k * 0.3, ux = Math.cos( a ), uz = Math.sin( a );
				return [ strut( [ 0, y, 0 ], [ ux * 1.4, y, uz * 1.4 ], 0.1, STEEL ), strut( [ ux * 1.4 - uz * 1.5, y, uz * 1.4 + ux * 1.5 ], [ ux * 1.4 + uz * 1.5, y, uz * 1.4 - ux * 1.5 ], 0.09, STEEL ),
					...[ - 1.2, 0, 1.2 ].map( t => { const g = new BoxGeometry( 0.16, 2, 0.36 ); g.rotateY( - a ); return part( g, 0xe9ebea, ux * 1.58 - uz * t, y, uz * 1.58 + ux * t ); } ) ];

			} ) ),
			box( 1.1, 1.8, 0.8, 0xb9beb8, 1.7, 0, 0.6 ), box( 0.8, 1.5, 0.7, 0xa9afa9, 1.7, 0, - 0.8 ),
			...[ [ - 1.6, - 2 ], [ 3, - 2 ], [ 3, 2 ], [ - 1.6, 2 ] ].flatMap( ( [ x, z ], i, all ) => { const [ x2, z2 ] = all[ ( i + 1 ) % 4 ]; return [ box( 0.08, 2.1, 0.08, STEEL, x, 0, z ), strut( [ x, 2.05, z ], [ x2, 2.05, z2 ], 0.05, STEEL ), strut( [ x, 1, z ], [ x2, 1, z2 ], 0.04, STEEL ) ]; } ),
		] ) ];

	},
	// A radio mast: a tapering lattice in red and white, dishes and rods on it.
	lattice() {

		const h = 45, n = 9, at = ( s, y ) => { const w = 2.3 - 1.75 * y / h; return [ [ - w, - w ], [ w, - w ], [ w, w ], [ - w, w ] ][ s & 3 ].flatMap( ( v, i ) => i ? [ y, v ] : [ v ] ); }, out = [];
		for ( let k = 0; k < n; k ++ ) for ( let s = 0; s < 4; s ++ ) {

			const y0 = k ? h * ( 1 - ( 1 - k / n ) ** 1.15 ) : - 0.5, y1 = h * ( 1 - ( 1 - ( k + 1 ) / n ) ** 1.15 ), hex = k & 1 ? WHITE : RED;
			out.push( strut( at( s, y0 ), at( s, y1 ), 0.17, hex ), strut( at( s, y1 ), at( s + 1, y1 ), 0.09, hex ), strut( at( s, y0 ), at( s + 1, y1 ), 0.075, hex ), strut( at( s + 1, y0 ), at( s, y1 ), 0.075, hex ) );

		}

		const dish = ( y, a, r ) => { const g = new CylinderGeometry( r, r * 0.8, 0.45, 14 ).rotateX( Math.PI / 2 ).translate( 0, 0, 1.15 ).rotateY( a ); return part( g, 0xe9eae7, 0, y, 0 ); };
		return [ 2.3, h, mergeGeometries( [ ...out, dish( h * 0.72, 0.4, 0.9 ), dish( h * 0.8, 2.3, 0.7 ), dish( h * 0.62, 4, 1.1 ), drum( 0.06, 5, WHITE, 0, h, 0, 5 ), drum( 0.04, 3, WHITE, 0.4, h, 0.4, 5 ), part( new SphereGeometry( 0.2, 8, 6 ), RED, 0, h + 5, 0 ) ] ) ];

	},
	// A yard's or a stadium's lamps, high on a pole: a ring of them.
	floodlight() {

		const h = 25;
		return [ 1, h, mergeGeometries( [ wall( 0.34, 0.16, - 0.4, h, 0xa9b0b3, 10 ), drum( 0.6, 0.3, STEEL, 0, - 0.05, 0, 10 ), hoop( 1.2, 0.06, STEEL, h - 0.3, 16 ), ...round( 8, ( x, z ) => [ strut( [ 0, h - 0.1, 0 ], [ x * 1.2, h - 0.3, z * 1.2 ], 0.06, STEEL ), box( 0.5, 0.22, 0.5, 0x4d5559, x * 1.35, h - 0.5, z * 1.35 ), box( 0.4, 0.03, 0.4, 0xfdf6de, x * 1.35, h - 0.54, z * 1.35 ) ] ) ] ) ];

	},
	// A harbour light: a banded post on its block, a lantern, a rail. (Its colour is the copy's.)
	beacon() {

		const h = 6;
		return [ 1, h, mergeGeometries( [ drum( 1.1, 0.9, 0xb9b5aa, 0, - 0.3, 0, 12 ), wall( 0.62, 0.42, 0.6, h - 1.2, 0xffffff, 12 ), drum( 0.85, 0.1, DARK, 0, h - 1.25, 0, 12 ), ...round( 8, ( x, z ) => [ box( 0.035, 0.75, 0.035, DARK, x * 0.8, h - 1.2, z * 0.8 ) ] ), hoop( 0.8, 0.025, DARK, h - 0.45, 12 ), drum( 0.3, 0.75, 0xfff2c4, 0, h - 1.2, 0, 10 ), cap( 0.42, 0, h - 0.45, h, 0xffffff, 10 ), ...ladder( 0.66, 0.6, h - 1.2, DARK ) ] ) ];

	},
	// A lighthouse: a white tower tapering up, a red band, its gallery and glass lantern under a red dome.
	lighthouse() {

		const h = 18, top = h - 4;
		return [ 3, h, mergeGeometries( [
			drum( 3.4, 1.2, 0xaaa79c, 0, - 0.6, 0, 20 ), wall( 2.75, 1.75, 0.5, top, WHITE, 20 ), wall( 2.39, 2.1, top * 0.42, top * 0.7, RED, 20 ),
			wall( 1.75, 2.3, top, top + 0.5, WHITE, 20 ), drum( 2.45, 0.14, DARK, 0, top + 0.5, 0, 20 ), ...round( 14, ( x, z ) => [ box( 0.045, 1, 0.045, DARK, x * 2.3, top + 0.6, z * 2.3 ) ] ), hoop( 2.3, 0.035, DARK, top + 1.6, 20 ), hoop( 2.3, 0.025, DARK, top + 1.1, 20 ),
			drum( 1.35, 0.6, WHITE, 0, top + 0.6, 0, 12 ), drum( 1.15, 1.7, 0xbfd6da, 0, top + 1.2, 0, 12 ), drum( 0.45, 1.1, 0xfff0b8, 0, top + 1.5, 0, 8 ), ...round( 8, ( x, z ) => [ box( 0.07, 1.7, 0.07, DARK, x * 1.2, top + 1.2, z * 1.2 ) ] ),
			part( new SphereGeometry( 1.5, 14, 5, 0, Math.PI * 2, 0, Math.PI / 2 ).scale( 1, 0.72, 1 ), RED, 0, top + 2.9, 0 ), part( new SphereGeometry( 0.2, 8, 6 ), DARK, 0, top + 4.1, 0 ), drum( 0.03, 1.1, DARK, 0, top + 4.1, 0, 5 ),
			box( 1.05, 2.1, 0.3, 0x4a5a52, 0, 0.6, 2.62 ), ...[ 0.3, 0.55, 0.85 ].map( ( k, i ) => { const r = 2.75 - ( top * k - 0.5 ) / ( top - 0.5 ), a = i * 1.4; return part( new BoxGeometry( 0.6, 0.95, 0.16 ).translate( 0, 0, r ).rotateY( a ), DARK, 0, top * k, 0 ); } ),
		] ) ];

	},
};

// A stair up inside a square tower of half-width `w( y )`, a flight to each side in turn, `rise` a time: [ its pieces ].
function winding( w, y0, y1, rise, hex, tread ) {

	const out = [], n = Math.max( 1, Math.round( ( y1 - y0 ) / rise ) ), up = ( y1 - y0 ) / n, corner = ( k, y ) => { const r = w( y ) - 0.45; return [ [ - r, y, - r ], [ r, y, - r ], [ r, y, r ], [ - r, y, r ] ][ k & 3 ]; };
	for ( let k = 0; k < n; k ++ ) {

		const a = corner( k, y0 + k * up ), b = corner( k + 1, y0 + ( k + 1 ) * up );
		for ( const off of [ - 0.32, 0.32 ] ) { const s = k & 1 ? [ off, 0 ] : [ 0, off ]; out.push( strut( [ a[ 0 ] + s[ 0 ], a[ 1 ], a[ 2 ] + s[ 1 ] ], [ b[ 0 ] + s[ 0 ], b[ 1 ], b[ 2 ] + s[ 1 ] ], 0.1, hex ) ); }
		for ( let i = 1; i < 7; i ++ ) { const t = i / 7; out.push( box( k & 1 ? 0.7 : 0.26, 0.05, k & 1 ? 0.26 : 0.7, tread, a[ 0 ] + ( b[ 0 ] - a[ 0 ] ) * t, a[ 1 ] + up * t, a[ 2 ] + ( b[ 2 ] - a[ 2 ] ) * t ) ); }
		out.push( box( 0.95, 0.07, 0.95, tread, b[ 0 ], b[ 1 ] - 0.03, b[ 2 ] ), strut( [ a[ 0 ], a[ 1 ] + 1, a[ 2 ] ], [ b[ 0 ], b[ 1 ] + 1, b[ 2 ] ], 0.05, hex ) );

	}

	return out;

}

// A rail round a square deck: posts, a top bar and one below it.
const railing = ( w, y, hex, n = 4 ) => [ [ - w, - w, 1, 0 ], [ w, - w, 0, 1 ], [ w, w, - 1, 0 ], [ - w, w, 0, - 1 ] ].flatMap( ( [ x, z, ux, uz ] ) => [
	...Array.from( { length: n }, ( _, i ) => box( 0.07, 1.1, 0.07, hex, x + ux * 2 * w * i / n, y, z + uz * 2 * w * i / n ) ),
	...[ 0.55, 1.08 ].map( up => box( ux ? 2 * w : 0.06, 0.07, uz ? 2 * w : 0.06, hex, x + ux * w, y + up, z + uz * w ) ) ] );

// The frame of a square tower: four legs leaning in, a hoop and crossed braces to each bay.
function frame( w, y1, bays, leg, brace, hex, steel = hex ) {

	const at = ( s, y ) => { const r = w( y ); return [ [ - r, y, - r ], [ r, y, - r ], [ r, y, r ], [ - r, y, r ] ][ s & 3 ]; }, out = [];
	for ( let s = 0; s < 4; s ++ ) {

		out.push( strut( at( s, - 0.8 ), at( s, y1 ), leg, hex ) );
		for ( let k = 0; k < bays; k ++ ) { const a = y1 * k / bays, b = y1 * ( k + 1 ) / bays; out.push( strut( at( s, b ), at( s + 1, b ), brace * 1.4, hex ), strut( at( s, a + 0.1 ), at( s + 1, b ), brace, steel ), strut( at( s + 1, a + 0.1 ), at( s, b ), brace, steel ) ); }

	}

	return out;

}

// A cooling tower: a great waisted shell of concrete standing on crossed legs, open at its top, streaked and dark inside.
MAKE.cooling = () => {

	const r = 40, h = 100, foot = 7, wide = y => { const t = ( y - 76 ) / 69; return r * 0.56 * Math.sqrt( 1 + ( t < 0 ? 1.95 : 1.1 ) * t * t ); }, n = 36;
	const lathe = ( y0, y1, hex, inside = 0, steps = 10 ) => { const p = Array.from( { length: steps + 1 }, ( _, i ) => { const y = y0 + ( y1 - y0 ) * i / steps; return new Vector2( wide( y ) - inside, y ); } ); return part( new LatheGeometry( inside ? p.reverse() : p, n ), hex, 0, 0, 0 ); };
	return [ r, h, mergeGeometries( [
		lathe( foot, h - 1.6, 0xb9b5aa, 0, 11 ), lathe( foot, h, 0x8c897f, 0.7, 6 ), wall( wide( h ) + 0.5, wide( h ) + 0.5, h - 1.6, h, 0xa5a197, n ), part( new CylinderGeometry( wide( h ) + 0.5, wide( h ) + 0.5, 0.01, n, 1, true ), 0xa5a197, 0, h, 0 ),
		hoop( wide( foot ), 0.7, 0xa5a197, foot, n ), ...round( 30, ( x, z, i ) => { const a = ( i + 0.5 ) / 30 * Math.PI * 2, R = wide( foot ), up = [ Math.cos( a ) * R, foot, Math.sin( a ) * R ], o = R + 1.6, a2 = ( i + 1 ) / 30 * Math.PI * 2; return [ strut( [ x * o, - 1.5, z * o ], up, 0.8, 0xa9a599 ), strut( [ Math.cos( a2 ) * o, - 1.5, Math.sin( a2 ) * o ], up, 0.8, 0xa9a599 ) ]; } ),
		// (What's in it at its foot: the packing the water runs down, and the pond's wall.)
		wall( r * 0.9, r * 0.9, 0.5, foot, 0x3c3f3d, 32 ), wall( r + 3.2, r + 3.2, - 1.5, 0.7, 0x9c998f, 40 ), wall( r + 3.2, r + 1.4, 0.7, 0.75, 0x9c998f, 40 ),
	] ) ];

};

// A gasholder: its round frame of iron columns and girders, and the bell that rises in it part of the way up.
MAKE.gasholder = () => {

	const r = 20, h = 25, n = 12, IRON = 0x4d6a5e, BELL = 0x7d8f86, at = ( i, y, k = 1 ) => { const a = i / n * Math.PI * 2; return [ Math.cos( a ) * r * k, y, Math.sin( a ) * r * k ]; }, out = [];
	for ( let i = 0; i < n; i ++ ) {

		out.push( strut( at( i, - 1 ), at( i, h ), 0.75, IRON ), strut( at( i, h - 0.3 ), at( i, h + 1.1 ), 0.4, IRON ) );
		for ( const y of [ h * 0.36, h * 0.68, h - 0.4 ] ) { out.push( strut( at( i, y ), at( i + 1, y ), 0.36, IRON ) ); if ( y > h * 0.5 ) out.push( strut( at( i, y - 1 ), at( i + 1, y - 1 ), 0.3, IRON ) ); for ( let k = 0; y > h * 0.5 && k < 2; k ++ ) { const lerp = t => at( i, 0 ).map( ( v, c ) => v + ( at( i + 1, 0 )[ c ] - v ) * t ), a = lerp( k / 2 ), b = lerp( ( k + 1 ) / 2 ); out.push( strut( [ a[ 0 ], y - ( k & 1 ), a[ 2 ] ], [ b[ 0 ], y - 1 + ( k & 1 ), b[ 2 ] ], 0.12, IRON ) ); } }
		out.push( strut( at( i, h * 0.36 ), at( i + 1, h * 0.68 ), 0.13, IRON ) );

	}

	const top = h * 0.44, R = r * 0.94;
	return [ r, h, mergeGeometries( [ ...out, wall( r + 0.2, r + 0.2, - 1.5, 2.2, 0x9a8b78, 32 ), wall( r + 0.2, R, 2.2, 2.3, 0x6f6a60, 32 ), wall( R, R, 0, top, BELL, 40 ), ...[ 0.35, 0.7 ].map( t => seam( R + 0.02, 0x65776e, 2 + ( top - 2 ) * t, 0.12, 40 ) ), ...round( 12, ( x, z ) => [ box( 0.2, top - 2.2, 0.16, 0x6b7d74, x * R, 2.2, z * R ) ] ),
		part( new SphereGeometry( R / Math.sin( 0.3 ), 32, 2, 0, Math.PI * 2, 0, 0.3 ), 0x8a9b92, 0, top - R / Math.tan( 0.3 ), 0 ), hoop( R, 0.14, 0x65776e, top, 40 ) ] ) ];

};

// A wooden lookout: legs and braces of round timber, a stair winding up in them, a roofed deck.
MAKE.lookoutwood = () => {

	const h = 12, deck = h - 3.4, w = y => 2.5 - 0.7 * Math.min( 1, y / deck ), LOG = 0x7a5b3c, PLANK = 0xa48560;
	return [ 3, h, mergeGeometries( [ ...frame( w, deck, 2, 0.32, 0.13, LOG ), ...winding( w, 0, deck, 2.9, LOG, PLANK ), box( 5, 0.16, 5, PLANK, 0, deck, 0 ), ...railing( 2.42, deck + 0.16, LOG, 5 ),
		...[ [ - 2.2, - 2.2 ], [ 2.2, - 2.2 ], [ 2.2, 2.2 ], [ - 2.2, 2.2 ] ].map( ( [ x, z ] ) => box( 0.2, 2.4, 0.2, LOG, x, deck, z ) ), part( new ConeGeometry( 4.1, 1.5, 4, 1 ).rotateY( Math.PI / 4 ), 0x5b4a3b, 0, deck + 3.1, 0 ), ...[ - 1, 1 ].map( s => box( 1.6, 0.08, 0.4, PLANK, 0, deck + 0.6, s * 1.9 ) ) ] ) ];

};

// A steel one: a tall braced frame with its stair going round inside, a wide deck at its head over the treetops, a mast.
MAKE.lookoutsteel = () => {

	const h = 28, deck = h - 1.3, w = y => 2.9 - 0.8 * Math.min( 1, y / deck ), G = 0x9ba3a6;
	return [ 3, h, mergeGeometries( [ ...frame( w, deck, 5, 0.26, 0.09, G ), ...winding( w, 0, deck, 3, G, 0x6b7376 ), box( 7, 0.2, 7, 0x6b7376, 0, deck, 0 ), ...railing( 3.42, deck + 0.2, G, 7 ), ...[ [ - 1, - 1 ], [ 1, - 1 ], [ 1, 1 ], [ - 1, 1 ] ].map( ( [ x, z ] ) => strut( [ x * 2.15, deck - 2.4, z * 2.15 ], [ x * 3.3, deck, z * 3.3 ], 0.16, G ) ),
		drum( 0.07, 5, WHITE, 0, deck + 0.2, 0, 6 ), box( 4.6, 0.3, 4.6, CONCRETE, 0, - 0.15, 0 ) ] ) ];

};

// An old one of concrete: a square shaft with slots for windows, a wider room at its head looking out all round.
MAKE.lookoutstone = () => {

	const h = 11, head = h - 3, GREY = 0xb4b0a5, HOLE = 0x2c2d2c;
	return [ 3, h, mergeGeometries( [ box( 4, head + 1, 4, GREY, 0, - 1, 0 ), box( 5, 1.1, 5, GREY, 0, head, 0 ), box( 4.5, 0.9, 4.5, HOLE, 0, head + 1.1, 0 ), ...[ [ - 1, - 1 ], [ 1, - 1 ], [ 1, 1 ], [ - 1, 1 ], [ 0, - 1 ], [ 1, 0 ], [ 0, 1 ], [ - 1, 0 ] ].map( ( [ x, z ] ) => box( 0.5, 0.9, 0.5, GREY, x * 2.25, head + 1.1, z * 2.25 ) ), box( 5.4, 0.45, 5.4, 0xa29e93, 0, head + 2, 0 ), box( 1.6, 0.5, 1.6, GREY, 0.6, head + 2.4, 0.6 ),
		box( 1, 2, 0.1, HOLE, 0, 0.1, 2 ), ...[ 0.42, 0.72 ].flatMap( t => [ [ 0, 2 ], [ 0, - 2 ], [ 2, 0 ], [ - 2, 0 ] ].map( ( [ x, z ] ) => box( x ? 0.1 : 0.45, 1, z ? 0.1 : 0.45, HOLE, x, head * t, z ) ) ), box( 4.06, 0.16, 4.06, 0x9d998e, 0, head * 0.36, 0 ), box( 4.06, 0.16, 4.06, 0x9d998e, 0, head * 0.66, 0 ) ] ) ];

};

// A power station's chimney: a tall concrete stack, its red and white bands near the top, rings of platforms, the flues showing.
MAKE.chimney = () => {

	const r = 10, h = 180, at = y => r * ( 1 - 0.34 * ( y / h ) ** 0.8 ), GREY = 0xb8b4a9, ys = [ - 2, 20, 60, 120, 144, 152, 160, 168, 176, h ];
	return [ r, h, mergeGeometries( [ ...ys.slice( 1 ).map( ( y, i ) => wall( at( Math.max( 0, ys[ i ] ) ), at( y ), ys[ i ], y, i < 3 ? GREY : i & 1 ? RED : WHITE, 28 ) ), part( new CylinderGeometry( at( h ), at( h ), 0.6, 28 ), 0x3a3936, 0, h - 0.9, 0 ),
		...[ 60, 120, h - 5 ].flatMap( y => [ part( new CylinderGeometry( at( y ) + 1.1, at( y ) + 1.1, 0.25, 28 ), STEEL, 0, y, 0 ), hoop( at( y ) + 1.05, 0.06, STEEL, y + 1.1, 28 ) ] ), ...[ 0, 1, 2 ].map( i => drum( at( h ) * 0.34, 3, 0x6d6a64, Math.cos( i * 2.1 ) * at( h ) * 0.46, h - 1, Math.sin( i * 2.1 ) * at( h ) * 0.46, 12 ) ),
		strut( [ 0, 0, r + 0.1 ], [ 0, h, at( h ) + 0.1 ], 0.5, STEEL ), box( 3, 3.4, 0.5, 0x4b4f50, 4.4, 0, r - 0.9 ) ] ) ];

};

// A mill's: brick, a plinth at its foot, iron bands, a corbelled crown.
MAKE.chimneylet = () => {

	const r = 2, h = 36, BRICK = 0x9a5a43, at = y => r * ( 1 - 0.36 * y / h );
	return [ r, h, mergeGeometries( [ wall( r * 1.12, r * 1.12, - 1.5, 3, 0x8b5040, 12 ), wall( r * 1.12, r, 3, 3.4, 0xb7a690, 12 ), wall( at( 3 ), at( h - 2 ), 3, h - 2, BRICK, 16 ), ...[ 9, 16, 23, 29 ].map( y => seam( at( y ) + 0.03, 0x4a4643, y, 0.12, 16 ) ),
		wall( at( h - 2 ), at( h ) * 1.28, h - 2, h - 1.2, 0x8b5040, 16 ), cap( at( h ) * 1.28, at( h ) * 1.24, h - 1.2, h, 0x8b5040, 16 ), part( new CylinderGeometry( at( h ) * 0.85, at( h ) * 0.85, 0.05, 12 ), 0x22201f, 0, h + 0.02, 0 ), box( 0.9, 1.6, 0.2, 0x3a3632, 0, 0, r * 1.1 ) ] ) ];

};

// A siren: a pole with a ring of horns at its head, and its box.
MAKE.siren = () => {

	const h = 10;
	return [ 1, h, mergeGeometries( [ wall( 0.16, 0.1, - 0.4, h, STEEL, 8 ), ...[ 0, 1, 2, 3 ].flatMap( s => [ 0, 0.62 ].map( up => part( new CylinderGeometry( 0.34, 0.09, 0.75, 10 ).rotateX( Math.PI / 2 ).translate( 0, 0, 0.5 ).rotateY( s * Math.PI / 2 ), PALE, 0, h - 1.1 + up, 0 ) ) ), box( 0.45, 0.7, 0.28, PALE, 0, 2.2, 0.26 ), cap( 0.2, 0, h, h + 0.15, STEEL, 8 ) ] ) ];

};

// A fair's helter-skelter: a tapering boarded tower in stripes, the slide that winds down round it with its sides, a mat at the bottom, a little
// room at the top under a striped cap and a flag.
MAKE.helter = () => {

	const h = 15, foot = 2.6, neck = 1.45, body = 10.6, turns = 2.6, n = 44, RED_ = 0xc8372c, CREAM = 0xf6efdc, YELLOW = 0xf0b92e, BLUE = 0x2f6da8, list = [], at = y => foot + ( neck - foot ) * y / body;
	for ( let k = 0; k < 16; k ++ ) { const g = new CylinderGeometry( neck, foot, body, 1, 1, true, k / 16 * Math.PI * 2, Math.PI / 8 ); list.push( part( g, k % 2 ? RED_ : CREAM, 0, body / 2, 0 ) ); }
	const spot = ( t, r, up ) => { const y = 0.5 + ( body - 0.9 ) * ( 1 - t ), a = t * turns * Math.PI * 2 + 0.6; return [ Math.sin( a ) * ( at( y ) + r ), y + up, Math.cos( a ) * ( at( y ) + r ) ]; };
	for ( let k = 0; k < n; k ++ ) {

		const a = k / n, b = ( k + 1 ) / n;
		list.push( strut( spot( a, 0.55, 0 ), spot( b, 0.55, 0 ), 0.16, YELLOW ), strut( spot( a, 0.25, 0 ), spot( b, 0.25, 0 ), 0.16, YELLOW ), strut( spot( a, 0.85, 0 ), spot( b, 0.85, 0 ), 0.16, YELLOW ), strut( spot( a, 1.05, 0.24 ), spot( b, 1.05, 0.24 ), 0.3, k % 4 < 2 ? BLUE : RED_ ) );
		if ( k % 5 === 2 ) { const p = spot( a, 1, 0 ), q = spot( a, 0, - 1 ); list.push( strut( p, q, 0.1, CREAM ) ); }

	}

	const end = spot( 1, 0.55, - 0.42 );
	list.push( box( 2.6, 0.18, 2.6, BLUE, end[ 0 ] * 1.1, 0.02, end[ 2 ] * 1.1 ), wall( 0.02, 3.2, 0.02, 0.05, 0x8a6a48, 16 ) );
	// The door, the room at the top with its openings, the cap and its flag.
	list.push( box( 1.2, 2.2, 0.3, 0x3a2b22, Math.sin( 3.6 ) * foot * 0.95, 0, Math.cos( 3.6 ) * foot * 0.95 ), cap( neck + 0.75, neck + 0.75, body, body + 0.16, YELLOW, 16 ), wall( neck * 0.9, neck * 0.9, body + 0.16, body + 1, CREAM, 16 ), wall( neck * 0.55, neck * 0.55, body + 1, body + 2, 0x3a2b22, 10 ) );
	for ( let k = 0; k < 8; k ++ ) { const a = k * Math.PI / 4; list.push( strut( [ Math.sin( a ) * neck * 0.9, body + 1, Math.cos( a ) * neck * 0.9 ], [ Math.sin( a ) * neck * 0.9, body + 2.1, Math.cos( a ) * neck * 0.9 ], 0.13, RED_ ) ); }
	for ( let k = 0; k < 16; k ++ ) list.push( part( new CylinderGeometry( 0.05, neck + 0.55, 1.9, 1, 1, true, k / 16 * Math.PI * 2, Math.PI / 8 ), k % 2 ? CREAM : RED_, 0, body + 3, 0 ) );
	list.push( strut( [ 0, body + 3.8, 0 ], [ 0, h + 0.6, 0 ], 0.08, WHITE ), box( 0.9, 0.5, 0.04, BLUE, 0.48, h, 0 ) );
	return [ 4.4, h, mergeGeometries( list ) ];

};

// (An oil refinery's units: refinery.js.)
Object.assign( MAKE, REFINERY );

// (Made once, however many squares have them.)
const kit = new Map();
const modelOf = kind => { if ( ! kit.has( kind ) ) kit.set( kind, MAKE[ kind ]() ); return kit.get( kind ); };
let material = null, burning = null, flame = null;

export const KINDS = Object.keys( MAKE );
const BY_WIDTH = /^(tank|tanklet|silo|cooling|gasholder|chimney|chimneylet)$/;

/**
 * @param works a place's own list: [ kind, east, north, radius, height, pick ] (dm but for the sizes, which are m)
 * @param at the ground's height at (east, north)
 * @return { group, count, update( camera ) }: each drawn within its own reach
 */
export function buildWorks( works, at ) {

	const group = new Group(), copies = {}, count = {}, cells = [], lamps = [];
	group.name = 'works';
	for ( const [ kind, x10, y10, r, h, pick, facing ] of works ?? [] ) {

		const name = kind === 'tank' && r < 5.5 ? 'tanklet' : kind === 'chimney' && h < 70 && r < 4.5 ? 'chimneylet' : kind;
		if ( ! MAKE[ name ] ) continue;
		const e = x10 / 10, n = y10 / 10, [ r0, h0, shape, lights ] = modelOf( name ), own = name in REFINERY, wide = own ? 1 : BY_WIDTH.test( name ) ? ( r + 0.06 ) / r0 : Math.min( 1.5, Math.max( 0.6, ( h / h0 ) ** 0.6 ) );
		copies[ name ] ??= new Copies( shape, material ??= paintedMaterial(), CELL );
		// (A platform in the sea: from the sea's own level.)
		const floor = name === 'arms' ? 0 : at( e, n );
		copies[ name ].add( e, floor, n, own ? facing / 100 : pick % 628 / 100, 0, wide, own ? 1 : h / h0, wide, own ? 0xffffff : kind === 'beacon' ? [ 0xf4f3ee, 0xd8453a, 0x2f8f56 ][ pick ] ?? 0xf4f3ee : paintOf( kind, e, n, pick ) );
		count[ kind ] = ( count[ kind ] ?? 0 ) + 1;
		if ( ! own ) continue;
		// (Lit all over at night, as they are; a flare's flame day and night.)
		const s = Math.sin( facing / 100 ), c = Math.cos( facing / 100 ), y = floor;
		for ( const [ x, up, z ] of lights ) lamps.push( [ - e + x * c - z * s, y + up, n + x * s + z * c ] );
		if ( name === 'flare' ) ( copies.flame ??= new Copies( flame ??= flameShape(), burning ??= new MeshBasicMaterial( { vertexColors: true, toneMapped: false } ), CELL ) ).add( e, y + 77.6, n, pick, 0, 1, 1, 1, 0xffffff );

	}

	for ( const name in copies ) copies[ name ].build( group, cells, ! TOUCH && ! /^(floodlight|flame)$/.test( name ), FAR[ name ] * ( TOUCH ? 0.6 : 1 ) );
	if ( lamps.length ) {

		const points = glows( lamps.length, 3 ), { position, tint, shine } = points.geometry.attributes;
		lamps.forEach( ( spot, i ) => { position.setXYZ( i, ...spot ); tint.setXYZ( i, ...( i % 5 ? [ 1, 0.8, 0.5 ] : [ 0.86, 0.93, 1 ] ) ); shine.setX( i, 0.85 ); } );
		group.add( points );

	}

	return { group, count, update( camera ) { for ( const cell of cells ) cell.mesh.visible = Math.hypot( cell.x - camera.x, cell.z - camera.z ) < cell.range + cell.half; } };

}
