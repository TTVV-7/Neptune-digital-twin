import { BoxGeometry, ConeGeometry, CylinderGeometry, Group, SphereGeometry, TorusGeometry, Vector3 } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { paintedMaterial } from './bushes.js';
import { Copies } from './district.js';
import { box, drum, part } from './rooftops.js';
import { paintOf } from './works-plan.js';

// The standard storage tank, silo, water tower, mast, floodlight, harbour light and lighthouse, put wherever the world map has one
// (works-plan.js). Each kind is one small model made here once, instanced by square and stretched to the size of the one that's
// there: a tank with its seams, its roof, the stair round it and the rail along its top.

const TOUCH = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
const CELL = 400;
const STEEL = 0x8d969b, PALE = 0xb9bfc1, DARK = 0x33383c, WHITE = 0xf4f3ee, CONCRETE = 0xc9c5ba, RED = 0xc23a2e;
// How far each is seen (m): the big ones over a whole city.
const FAR = { tank: 900, tanklet: 420, silo: 900, waterball: 2600, waterlegs: 2600, waterbowl: 2600, monopole: 700, lattice: 1600, floodlight: 700, beacon: 600, lighthouse: 2600 };

// A bar from one spot to another, `t` thick.
function strut( a, b, t, hex ) {

	const from = new Vector3( ...a ), to = new Vector3( ...b ), long = from.distanceTo( to ), g = new BoxGeometry( t, t, long );
	g.lookAt( to.clone().sub( from ) );
	const mid = from.add( to ).multiplyScalar( 0.5 );
	return part( g, hex, mid.x, mid.y, mid.z );

}

const hoop = ( r, t, hex, y, sides = 28 ) => part( new TorusGeometry( r, t, 3, sides ).rotateX( Math.PI / 2 ), hex, 0, y, 0 );
const wall = ( r0, r1, y0, y1, hex, sides = 28 ) => part( new CylinderGeometry( r1, r0, y1 - y0, sides, 1, true ), hex, 0, ( y0 + y1 ) / 2, 0 );
// (A seam or a hoop close on a wall: its outer face alone.)
const seam = ( r, hex, y, tall, sides ) => wall( r, r, y - tall / 2, y + tall / 2, hex, sides );
const cap = ( r0, r1, y0, y1, hex, sides = 28 ) => part( r1 ? new CylinderGeometry( r1, r0, y1 - y0, sides ) : new ConeGeometry( r0, y1 - y0, sides ), hex, 0, ( y0 + y1 ) / 2, 0 );
const round = ( n, fn ) => Array.from( { length: n }, ( _, i ) => fn( Math.cos( i / n * Math.PI * 2 ), Math.sin( i / n * Math.PI * 2 ), i ) ).flat();
// A ladder up a side, out at z.
const ladder = ( z, y0, y1, hex ) => [ box( 0.05, y1 - y0, 0.05, hex, - 0.22, y0, z ), box( 0.05, y1 - y0, 0.05, hex, 0.22, y0, z ), ...Array.from( { length: Math.floor( ( y1 - y0 ) / 0.6 ) }, ( _, i ) => box( 0.42, 0.035, 0.035, hex, 0, y0 + 0.4 + i * 0.6, z ) ) ];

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

// (Made once, however many squares have them.)
const kit = new Map();
const modelOf = kind => { if ( ! kit.has( kind ) ) kit.set( kind, MAKE[ kind ]() ); return kit.get( kind ); };
let material = null;

export const KINDS = Object.keys( MAKE );

/**
 * @param works a place's own list: [ kind, east, north, radius, height, pick ] (dm but for the sizes, which are m)
 * @param at the ground's height at (east, north)
 * @return { group, count, update( camera ) }: each drawn within its own reach
 */
export function buildWorks( works, at ) {

	const group = new Group(), copies = {}, count = {}, cells = [];
	group.name = 'works';
	for ( const [ kind, x10, y10, r, h, pick ] of works ?? [] ) {

		const name = kind === 'tank' && r < 5.5 ? 'tanklet' : kind;
		if ( ! MAKE[ name ] ) continue;
		const e = x10 / 10, n = y10 / 10, [ r0, h0, shape ] = modelOf( name ), wide = /^(tank|tanklet|silo)$/.test( name ) ? ( r + 0.06 ) / r0 : Math.min( 1.5, Math.max( 0.6, ( h / h0 ) ** 0.6 ) );
		copies[ name ] ??= new Copies( shape, material ??= paintedMaterial(), CELL );
		copies[ name ].add( e, at( e, n ), n, pick % 628 / 100, 0, wide, h / h0, wide, kind === 'beacon' ? [ 0xf4f3ee, 0xd8453a, 0x2f8f56 ][ pick ] ?? 0xf4f3ee : paintOf( kind, e, n, pick ) );
		count[ kind ] = ( count[ kind ] ?? 0 ) + 1;

	}

	for ( const name in copies ) copies[ name ].build( group, cells, ! TOUCH && name !== 'floodlight', FAR[ name ] * ( TOUCH ? 0.6 : 1 ) );
	return { group, count, update( camera ) { for ( const cell of cells ) cell.mesh.visible = Math.hypot( cell.x - camera.x, cell.z - camera.z ) < cell.range + cell.half; } };

}
