// An oil refinery's process units, the standard ones put wherever the map has a refinery (refinery-plan.js): a crude unit with its tall
// towers, furnace and pipe rack, a cat cracker in its steel frame, a pair of gas spheres, and a flare. Each stands on its own slab
// with its length along z, made once and copied (works.js). `lamps`: where its lights are at night, [ x, y, z ].
import { CylinderGeometry, SphereGeometry, Vector3 } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { box, drum, part } from './rooftops.js';
import { strut } from './works-parts.js';

const SILVER = 0xc3c9cb, ALLOY = 0xaab1b4, GREY = 0x858c8f, STEEL = 0x6d7477, DARK = 0x3b4043, SLAB = 0xb3afa4, WHITE = 0xeeeeea, RUST = 0x8a6a55, YELLOW = 0xe0b52c, BRICK = 0xa39a8c;
const PIPES = [ SILVER, 0xd8dcdc, ALLOY, SILVER, 0x9c7f5e, SILVER, 0x7f9aa6 ];

// A pipe from one spot to another.
function pipe( a, b, r, hex, sides = 7 ) {

	const from = new Vector3( ...a ), to = new Vector3( ...b ), long = from.distanceTo( to ), g = new CylinderGeometry( r, r, long, sides, 1, true ).rotateX( Math.PI / 2 );
	g.lookAt( to.clone().sub( from ) );
	const mid = from.add( to ).multiplyScalar( 0.5 );
	return part( g, hex, mid.x, mid.y, mid.z );

}

const run = ( spots, r, hex, sides ) => spots.slice( 1 ).flatMap( ( b, i ) => [ pipe( spots[ i ], b, r, hex, sides ), ...( i ? [ part( new SphereGeometry( r * 1.04, 7, 4 ), hex, ...spots[ i ] ) ] : [] ) ] );
const shaft = ( x, z, r0, r1, y0, y1, hex, sides = 16 ) => part( new CylinderGeometry( r1, r0, y1 - y0, sides, 1, true ), hex, x, ( y0 + y1 ) / 2, z );
const dome = ( x, z, r, y, hex, flat = 0.5, sides = 16 ) => part( new SphereGeometry( r, sides, 4, 0, Math.PI * 2, 0, Math.PI / 2 ).scale( 1, flat, 1 ), hex, x, y, z );
const slab = ( w, l ) => box( w, 4.4, l, SLAB, 0, - 4, 0 );

// A walkway round a tower, with its rail: part of the way round.
function balcony( x, z, r, y, from = 0, round = Math.PI * 1.4, wide = 1.1 ) {

	const n = Math.max( 5, Math.round( round * ( r + wide ) / 2.1 ) ), out = r + wide, list = [ part( new CylinderGeometry( out, out, 0.12, n, 1, false, from, round ), STEEL, x, y, z ) ];
	const at = k => { const a = from + round * k / n; return [ x + Math.sin( a ) * out, z + Math.cos( a ) * out ]; };
	for ( let k = 0; k < n; k ++ ) { const [ ax, az ] = at( k ), [ bx, bz ] = at( k + 1 ); list.push( strut( [ ax, y + 1.1, az ], [ bx, y + 1.1, bz ], 0.07, YELLOW ), box( 0.06, 1.1, 0.06, YELLOW, ax, y, az ) ); }
	return list;

}

// A tower: a dark skirt, its plates in rings, a domed head, walkways up it with a ladder between them, and the pipe from its head
// down its side. `slim`: [ height, radius ] where it narrows.
function tower( x, z, r, h, { hex = SILVER, slim = null, face = 0, decks = Math.max( 1, Math.round( h / 9 ) ), down = true } = {} ) {

	const list = [ shaft( x, z, r * 1.08, r * 1.02, 0, 3, GREY ) ], top = slim ? slim[ 1 ] : r, at = y => ! slim || y < slim[ 0 ] ? r : y > slim[ 0 ] + 2.5 ? top : r + ( top - r ) * ( y - slim[ 0 ] ) / 2.5;
	if ( slim ) list.push( shaft( x, z, r, r, 3, slim[ 0 ], hex ), shaft( x, z, r, top, slim[ 0 ], slim[ 0 ] + 2.5, hex ), shaft( x, z, top, top, slim[ 0 ] + 2.5, h, hex ) ); else list.push( shaft( x, z, r, r, 3, h, hex ) );
	list.push( dome( x, z, top, h, hex ) );
	for ( let y = 6; y < h - 2; y += 6 ) { const q = at( y ) + 0.04; list.push( shaft( x, z, q, q, y, y + 0.22, ALLOY ) ); }
	for ( let k = 1; k <= decks; k ++ ) { const y = h * k / ( decks + 0.15 ); list.push( ...balcony( x, z, at( y ), y, face + k * 1.9, k === decks ? Math.PI * 1.9 : Math.PI * 1.1 ) ); }
	const s = Math.sin( face ), c = Math.cos( face );
	list.push( strut( [ x + s * ( r + 0.45 ), 0.4, z + c * ( r + 0.45 ) ], [ x + s * ( top + 0.45 ), h, z + c * ( top + 0.45 ) ], 0.42, STEEL ) );
	if ( down ) { const w = Math.max( 0.28, top * 0.28 ), u = - s, v = - c, o = r + w + 0.35; list.push( ...run( [ [ x, h + top * 0.4, z ], [ x, h + top * 0.5 + 1.6, z ], [ x + u * o, h + top * 0.5 + 1.6, z + v * o ], [ x + u * o, 9, z + v * o ] ], w, WHITE, 8 ) ); }
	return list;

}

// A drum on its side, on two saddles, along z.
const vessel = ( x, y, z, r, long, hex = SILVER ) => [ part( new CylinderGeometry( r, r, long, 14, 1, true ).rotateX( Math.PI / 2 ), hex, x, y, z ), ...[ - 1, 1 ].map( s => part( new SphereGeometry( r, 14, 6 ).scale( 1, 1, 0.5 ), hex, x, y, z + s * long / 2 ) ), ...[ - 0.32, 0.32 ].map( s => box( r * 1.5, y - 0.2, 0.5, SLAB, x, 0.2, z + s * long ) ) ];

// A steel frame of floors, open all round, with a stair up one side.
function frame( x, z, w, l, floors, rise, hex = STEEL ) {

	const list = [], h = floors * rise;
	for ( const s of [ - 1, 1 ] ) for ( const t of [ - 1, 1 ] ) list.push( box( 0.42, h + 1.1, 0.42, hex, x + s * w / 2, 0.3, z + t * l / 2 ) );
	for ( let k = 1; k <= floors; k ++ ) {

		const y = k * rise;
		list.push( box( w + 1, 0.16, l + 1, GREY, x, y - 0.16, z ) );
		for ( const s of [ - 1, 1 ] ) list.push( box( 0.3, 0.45, l, hex, x + s * w / 2, y - 0.6, z ), box( w, 0.45, 0.3, hex, x, y - 0.6, z + s * l / 2 ), box( 0.07, 0.07, l + 1, YELLOW, x + s * ( w / 2 + 0.5 ), y + 1.05, z ), box( w + 1, 0.07, 0.07, YELLOW, x, y + 1.05, z + s * ( l / 2 + 0.5 ) ) );
		// (Braced on two sides, and its stair on a third.)
		list.push( strut( [ x - w / 2, y - rise, z - l / 2 ], [ x + w / 2, y - 0.5, z - l / 2 ], 0.2, hex ), strut( [ x + w / 2, y - rise, z - l / 2 ], [ x + w / 2, y - 0.5, z + l / 2 ], 0.2, hex ) );
		const t = k & 1 ? 1 : - 1;
		list.push( strut( [ x - w / 2 - 1.1, y - rise + 0.1, z - t * l * 0.36 ], [ x - w / 2 - 1.1, y, z + t * l * 0.36 ], 0.85, GREY ) );

	}

	return list;

}

// The rack the pipes run along, z0 to z1: its legs, two tiers of pipes, and fans over it that cool what's in them.
function rack( x, z0, z1, fans = true ) {

	const list = [], bays = Math.round( ( z1 - z0 ) / 6 );
	for ( let k = 0; k <= bays; k ++ ) { const z = z0 + ( z1 - z0 ) * k / bays; for ( const s of [ - 1, 1 ] ) list.push( box( 0.36, 8.8, 0.36, STEEL, x + s * 2.9, 0.2, z ) ); for ( const y of [ 4.6, 6.6, 8.7 ] ) list.push( box( 6.1, 0.34, 0.3, STEEL, x, y, z ) ); }
	for ( const [ tier, y ] of [ 5.2, 7.2 ].entries() ) for ( let k = 0; k < 7; k ++ ) { const r = [ 0.3, 0.17, 0.24, 0.36, 0.15, 0.27, 0.2 ][ ( k + tier * 3 ) % 7 ]; list.push( pipe( [ x - 2.4 + k * 0.8, y - 0.26 + r, z0 - 0.5 ], [ x - 2.4 + k * 0.8, y - 0.26 + r, z1 + 0.5 ], r, PIPES[ ( k + tier * 2 ) % 7 ] ) ); }
	if ( fans ) for ( let k = 0; k < bays; k ++ ) { const z = z0 + ( z1 - z0 ) * ( k + 0.5 ) / bays; list.push( box( 7.2, 0.9, 5.3, SILVER, x, 10.3, z ), box( 7.3, 0.12, 5.4, STEEL, x, 11.2, z ) ); for ( const s of [ - 1, 1 ] ) list.push( part( new CylinderGeometry( 1.9, 1.3, 0.9, 12, 1, true ), ALLOY, x + s * 1.8, 9.8, z ) ); }
	return list;

}

// Lamps along a unit's pipes, over and under them, and along its far side.
const LIT = ( long, across ) => [ - 1, - 0.6, - 0.2, 0.2, 0.6, 1 ].flatMap( ( t, i ) => [ [ - across + 1.4, i % 2 ? 8.6 : 5, t * long * 0.92 ], [ across - 1.6, i % 2 ? 3.4 : 6.8, t * long * 0.88 ] ] );

export const REFINERY = {
	crude() {

		const list = [ slab( 26, 46 ), ...rack( - 2, - 21, 21 ), ...tower( 8, - 13, 2.5, 44, { slim: [ 33, 1.9 ], face: 1.2 } ), ...tower( 9.6, - 5.2, 1.05, 27, { face: 0.6, decks: 2 } ), ...tower( - 9.4, - 15, 1.4, 31, { face: - 1.4 } ), ...tower( - 9.6, - 9.6, 0.95, 22, { face: - 1, decks: 2, hex: ALLOY } ) ];
		// The vacuum tower: narrow, very wide, and narrow again.
		list.push( shaft( 8, 3.4, 2, 1.8, 0, 6, GREY ), shaft( 8, 3.4, 1.8, 1.8, 6, 9, SILVER ), shaft( 8, 3.4, 1.8, 3.5, 9, 12, SILVER ), shaft( 8, 3.4, 3.5, 3.5, 12, 24, SILVER ), shaft( 8, 3.4, 3.5, 2.1, 24, 27, SILVER ), shaft( 8, 3.4, 2.1, 2.1, 27, 33, SILVER ), dome( 8, 3.4, 2.1, 33, SILVER ), ...[ 15, 18, 21 ].map( y => shaft( 8, 3.4, 3.55, 3.55, y, y + 0.22, ALLOY ) ), ...balcony( 8, 3.4, 3.5, 12.4, 0, Math.PI * 1.9 ), ...balcony( 8, 3.4, 3.5, 23.4, 1, Math.PI * 1.3 ), ...balcony( 8, 3.4, 2.1, 32, 0, Math.PI * 1.9 ), strut( [ 11.9, 0.4, 3.4 ], [ 11.9, 32, 3.4 ], 0.4, STEEL ), ...run( [ [ 8, 33.6, 3.4 ], [ 8, 36, 3.4 ], [ 3.8, 36, 3.4 ], [ 3.8, 11.6, 3.4 ] ], 0.75, WHITE, 8 ) );
		// The furnace: a box on legs with its burners under it, the narrower part above, and its stack.
		for ( const x of [ 4.6, 8, 11.4 ] ) for ( const z of [ 13, 17, 21 ] ) list.push( box( 0.5, 2.6, 0.5, STEEL, x, 0.2, z ) );
		list.push( box( 7.8, 9, 9.2, BRICK, 8, 2.6, 17 ), box( 8.1, 0.4, 9.5, STEEL, 8, 2.5, 17 ), box( 8.1, 0.3, 9.5, STEEL, 8, 7, 17 ), box( 8.1, 0.4, 9.5, STEEL, 8, 11.4, 17 ), ...[ - 3, 0, 3 ].flatMap( d => [ - 1, 1 ].map( s => box( 0.14, 9, 0.3, STEEL, 8 + s * 4, 2.6, 17 + d ) ) ), box( 4.4, 5, 8, GREY, 8, 11.8, 17 ), box( 2.6, 2.4, 2.6, STEEL, 8, 16.8, 17 ), shaft( 8, 17, 1.35, 1.05, 19.2, 42, ALLOY, 14 ), shaft( 8, 17, 1.12, 1.12, 41.2, 42.1, DARK, 14 ), ...balcony( 8, 17, 1.15, 36, 0, Math.PI * 1.9 ), ...run( [ [ 1, 7, 15 ], [ 4.2, 7, 15 ] ], 0.4, SILVER ), ...run( [ [ 1, 5, 19 ], [ 4.2, 5, 19 ] ], 0.4, RUST ) );
		// Drums and heat exchangers in rows on the other side, a frame with more of them up in it, pumps along the rack's foot.
		list.push( ...frame( - 9, 13.6, 5.4, 11, 2, 5.4 ), ...vessel( - 9, 7.1, 13.6, 1.3, 7.5 ), ...vessel( - 10.4, 12.2, 13.6, 0.8, 7, ALLOY ), ...vessel( - 7.6, 12.2, 13.6, 0.8, 7, SILVER ), ...vessel( - 9.2, 2.2, - 2.6, 1.3, 7.4, WHITE ), ...vessel( - 10.6, 1.9, 4.6, 0.62, 6, SILVER ), ...vessel( - 8.6, 1.9, 4.6, 0.62, 6, RUST ) );
		for ( let k = 0; k < 6; k ++ ) { const z = - 17 + k * 6.4; list.push( box( 0.9, 0.7, 1.7, k % 2 ? 0x4f7f95 : 0x5e6f63, - 5.9, 0.5, z ), drum( 0.4, 0.7, DARK, - 5.9, 1.1, z + 0.5, 8 ), ...run( [ [ - 5.9, 1.4, z - 0.4 ], [ - 5.9, 5, z - 0.4 ], [ - 4.4, 5, z - 0.4 ] ], 0.13, SILVER, 5 ) ); }
		list.push( ...run( [ [ 5.4, 3, - 13 ], [ 2.6, 3, - 13 ], [ 2.6, 7, - 13 ], [ 0, 7, - 13 ] ], 0.36, SILVER ), ...run( [ [ 5.4, 12, - 14 ], [ 2, 12, - 14 ] ], 0.3, SILVER ), ...run( [ [ - 8, 4, - 15 ], [ - 5, 4, - 15 ], [ - 5, 7.4, - 15 ], [ - 4, 7.4, - 15 ] ], 0.24, SILVER ) );
		return [ 1, 46, mergeGeometries( list ), [ ...LIT( 22, 12 ), [ 8, 45.5, - 13 ], [ 11, 33.4, - 13 ], [ 5.4, 22, - 11 ], [ 11, 11, - 13 ], [ - 11, 31.5, - 15 ], [ - 11, 20, - 15 ], [ - 7.8, 10.5, - 14 ], [ 11.6, 24.6, 4 ], [ 11.8, 13.6, 4 ], [ 8, 34, 5.4 ], [ 9.4, 37, 17 ], [ 4, 11.4, 21 ], [ 12, 6, 12 ], [ - 12, 11.6, 19 ], [ - 6, 11.6, 8 ], [ - 12, 6, 8 ], [ - 2, 12, - 20 ], [ - 2, 12, 0 ], [ - 2, 12, 20 ], [ - 5.4, 4, - 6 ], [ - 5.4, 4, 9 ], [ 1.4, 4, - 1 ] ] ];

	},
	cracker() {

		const list = [ slab( 28, 36 ), ...rack( - 9.6, - 16, 16 ), ...frame( 3, - 6, 14, 15, 5, 7.4 ) ];
		// The regenerator, wide and domed, on its cone; the reactor beside it, higher; the sloping pipes that the catalyst runs through.
		list.push( shaft( 5, - 6.6, 1.6, 1.6, 0, 6, GREY ), shaft( 5, - 6.6, 1.6, 4.9, 6, 11, ALLOY, 22 ), shaft( 5, - 6.6, 4.9, 4.9, 11, 27, SILVER, 22 ), dome( 5, - 6.6, 4.9, 27, SILVER, 0.75, 22 ), ...[ 14, 18, 22, 26 ].map( y => shaft( 5, - 6.6, 4.96, 4.96, y, y + 0.3, ALLOY, 22 ) ) );
		list.push( shaft( - 1.6, - 1.6, 1, 1, 1, 25, WHITE, 12 ), shaft( - 1.6, - 1.6, 1, 2.6, 25, 28, SILVER ), shaft( - 1.6, - 1.6, 2.6, 2.6, 28, 41, SILVER ), dome( - 1.6, - 1.6, 2.6, 41, SILVER, 0.8 ), ...balcony( - 1.6, - 1.6, 2.6, 40, 0, Math.PI * 1.9 ), ...run( [ [ - 1, 26, - 2.4 ], [ 2.6, 14, - 5 ] ], 0.8, WHITE, 10 ), ...run( [ [ 3.4, 9, - 5.4 ], [ - 1.6, 3, - 1.6 ] ], 0.8, WHITE, 10 ) );
		// The flue off its head and down to its own boiler and stack; the reactor's off to the main tower.
		list.push( ...run( [ [ 5, 30.4, - 6.6 ], [ 5, 34, - 6.6 ], [ 11.9, 34, - 6.6 ], [ 11.9, 7, - 6.6 ], [ 11.9, 7, 3 ] ], 1.05, ALLOY, 10 ), box( 4.4, 9, 7, BRICK, 11.2, 0.3, 6.4 ), box( 4.7, 0.3, 7.3, STEEL, 11.2, 5, 6.4 ), box( 4.7, 0.3, 7.3, STEEL, 11.2, 9.2, 6.4 ), shaft( 11, 13.6, 1.8, 1.25, 0.3, 50, BRICK, 16 ), ...[ 47, 43 ].map( y => shaft( 11, 13.6, 1.45, 1.42, y, y + 2, 0xb6402f, 16 ) ), ...balcony( 11, 13.6, 1.45, 38, 0, Math.PI * 1.9 ), ...run( [ [ 11.2, 7, 9.6 ], [ 11.2, 7, 12.4 ] ], 1.1, ALLOY, 10 ) );
		list.push( ...tower( 1.4, 11.2, 2.5, 39, { face: 0.4 } ), ...run( [ [ - 1.6, 43, - 1.6 ], [ - 1.6, 45, - 1.6 ], [ - 1.6, 45, 7.6 ], [ - 1.6, 12, 7.6 ], [ - 0.6, 10, 9.6 ] ], 0.7, WHITE, 8 ), ...tower( - 3.8, 14.6, 1.1, 24, { face: - 0.8, decks: 2 } ), ...vessel( 5.4, 2, 14, 1.2, 5, WHITE ) );
		return [ 1, 50, mergeGeometries( list ), [ ...LIT( 17, 13 ), [ - 1.6, 44, - 4.4 ], [ 1.4, 42, 13.8 ], [ 11, 39.5, 15.6 ], [ - 4.4, 38.6, - 14 ], [ 10.4, 38.6, - 14 ], [ 10.4, 31, 2 ], [ - 4.4, 31, 2 ], [ 10.4, 23.6, - 14 ], [ - 4.4, 23.6, - 14 ], [ 10.4, 16, 2 ], [ - 4.4, 16, 2 ], [ 10.4, 9, - 14 ], [ - 4.4, 9, - 14 ], [ 4.4, 21, 11.2 ], [ - 9.6, 12, - 14 ], [ - 9.6, 12, 0 ], [ - 9.6, 12, 14 ], [ 13.6, 10, 10 ], [ - 5, 5, 8 ] ] ];

	},
	spheres() {

		const list = [ slab( 20, 42 ) ], lamps = [], R = 7.4, Y = 9.6;
		for ( const z of [ - 10.6, 10.6 ] ) {

			list.push( part( new SphereGeometry( R, 28, 18 ), WHITE, 0, Y, z ), shaft( 0, z, R + 0.04, R + 0.04, Y - 0.15, Y + 0.15, 0xd0d3d1, 28 ) );
			for ( let k = 0; k < 10; k ++ ) { const a = k * Math.PI / 5, b = a + Math.PI / 5, x = Math.sin( a ) * R * 0.99, q = z + Math.cos( a ) * R * 0.99, x1 = Math.sin( b ) * R * 0.99, q1 = z + Math.cos( b ) * R * 0.99; list.push( part( new CylinderGeometry( 0.34, 0.34, Y + 0.6, 8 ), WHITE, x, Y / 2, q ), strut( [ x, 1, q ], [ x1, Y - 2.4, q1 ], 0.12, GREY ), strut( [ x1, 1, q1 ], [ x, Y - 2.4, q ], 0.12, GREY ) ); }
			// (The stair that winds up over it, a small deck and its valves on top.)
			let last = null;
			for ( let k = 0; k <= 16; k ++ ) { const up = - 0.35 + k / 16 * 1.75, a = k * 0.1 + ( z < 0 ? 0 : Math.PI ), o = Math.cos( up ) * ( R + 0.45 ), spot = [ Math.sin( a ) * o, Y + Math.sin( up ) * ( R + 0.45 ), z + Math.cos( a ) * o ]; if ( last ) list.push( strut( last, spot, 0.6, STEEL ), strut( [ last[ 0 ], last[ 1 ] + 1.1, last[ 2 ] ], [ spot[ 0 ], spot[ 1 ] + 1.1, spot[ 2 ] ], 0.08, YELLOW ) ); last = spot; }
			list.push( ...balcony( 0, z, 0.6, Y + R + 0.2, 0, Math.PI * 1.9 ), drum( 0.35, 1.3, 0xb6402f, 0, Y + R, z, 8 ), ...run( [ [ 0, Y - R, z ], [ 0, 1.1, z ], [ - 8.4, 1.1, z ] ], 0.3, SILVER ) );
			lamps.push( [ 0, Y + R + 2, z ], [ 8.6, 4, z ], [ - 8.6, 4, z ] );

		}

		list.push( ...run( [ [ - 8.4, 1.1, - 20 ], [ - 8.4, 1.1, 20 ] ], 0.3, SILVER ), ...run( [ [ - 9.1, 0.9, - 20 ], [ - 9.1, 0.9, 20 ] ], 0.2, 0xe0b52c ) );
		for ( const s of [ - 1, 1 ] ) list.push( box( 0.3, 1.2, 42, SLAB, s * 9.85, 0.4, 0 ), box( 20, 1.2, 0.3, SLAB, 0, 0.4, s * 20.85 ) );
		return [ 1, 17, mergeGeometries( list ), lamps ];

	},
	// The platform where a tanker takes on or lands her oil, on piles of its own in the sea (0: the sea's own level): four jointed arms reaching over her
	// rail (out along x), the pipes behind them, her gangway's tower, a small control house, lights.
	arms() {

		const Y = 5.2, list = [ box( 13, 0.7, 30, SLAB, - 6.5, Y - 0.7, 0 ), box( 0.5, 1.3, 30.2, BRICK, 0, Y - 1.2, 0 ) ], ARM = 0xd9dcdb, up = 1.1;
		for ( const x of [ - 1.4, - 11.6 ] ) for ( const z of [ - 13, - 6.5, 0, 6.5, 13 ] ) list.push( shaft( x, z, 0.42, 0.42, - 6, Y - 0.7, 0x5d5a54, 8 ) );
		for ( const z of [ - 12.5, 12.5 ] ) list.push( box( 0.9, 3.4, 3, 0x23262a, 0.45, Y - 4, z ), box( 0.3, 3.8, 3.4, 0x4a4f53, 0, Y - 4.2, z ) );
		for ( let i = 0; i < 4; i ++ ) {

			const z = - 4.5 + i * 4;
			list.push( shaft( - 2.4, z, 0.7, 0.55, Y, Y + 1, STEEL, 8 ), ...run( [ [ - 2.4, Y, z ], [ - 2.4, Y + 8, z ], [ - 6, Y + 19.5, z ], [ 6.6, Y + 9.6, z ], [ 7.3, Y + 7.8, z ] ], 0.3, ARM, 8 ), strut( [ - 2, Y + 8, z ], [ 0.6, Y + 1.2, z ], 0.12, STEEL ) );
			list.push( part( new CylinderGeometry( 0.62, 0.62, 0.95, 10 ).rotateX( Math.PI / 2 ), YELLOW, - 2.4, Y + 8, z ), part( new CylinderGeometry( 0.62, 0.62, 0.95, 10 ).rotateX( Math.PI / 2 ), YELLOW, - 6, Y + 19.5, z ), part( new CylinderGeometry( 0.42, 0.42, 0.5, 8 ).rotateZ( 0.35 ), 0xb6402f, 7.2, Y + 8, z ) );
			// (What balances it, low behind.)
			list.push( strut( [ - 2.4, Y + 8, z ], [ - 0.6, Y + 2.8, z ], 0.34, ARM ), box( 1.7, 1.5, 1.1, GREY, - 0.5, Y + 1.6, z ), ...run( [ [ - 2.4, Y + 0.7, z ], [ - 9.4 + i * 0.75, Y + 0.7, z ], [ - 9.4 + i * 0.75, Y + 0.7, - 15 ] ], 0.28, PIPES[ i ], 7 ) );

		}

		// Her gangway: a tower of floors and the bridge let down to her deck.
		for ( const x of [ - 6.4, - 3.4 ] ) for ( const z of [ 9.6, 12.2 ] ) list.push( strut( [ x, Y, z ], [ x, Y + 12, z ], 0.24, 0x3d6fa8 ) );
		for ( let k = 1; k <= 4; k ++ ) list.push( box( 3.4, 0.14, 3, STEEL, - 4.9, Y + k * 3 - 0.1, 10.9 ), strut( [ k % 2 ? - 6.2 : - 3.6, Y + k * 3 - 3, 10.4 ], [ k % 2 ? - 3.6 : - 6.2, Y + k * 3, 10.4 ], 0.3, YELLOW ) );
		for ( const z of [ 10.3, 11.5 ] ) list.push( strut( [ - 3.4, Y + 9.1, z ], [ 7.4, Y + 6.8, z ], 0.16, 0x3d6fa8 ), strut( [ - 3.4, Y + 10.2, z ], [ 7.4, Y + 7.9, z ], 0.1, 0x3d6fa8 ) );
		list.push( strut( [ - 3.4, Y + 9, 10.9 ], [ 7.4, Y + 6.7, 10.9 ], 1, ALLOY ) );
		// The control house, and the rail round.
		list.push( box( 4, 3.2, 4.6, WHITE, - 10.4, Y, 11.4 ), box( 4.1, 1.1, 4.7, DARK, - 10.4, Y + 1.6, 11.4 ), box( 4.5, 0.25, 5.1, GREY, - 10.4, Y + 3.2, 11.4 ) );
		for ( const h of [ 0.55, up ] ) list.push( strut( [ - 12.9, Y + h, - 14.8 ], [ - 12.9, Y + h, 14.8 ], 0.07, YELLOW ), strut( [ - 12.9, Y + h, 14.8 ], [ - 0.2, Y + h, 14.8 ], 0.07, YELLOW ), strut( [ - 12.9, Y + h, - 14.8 ], [ - 0.2, Y + h, - 14.8 ], 0.07, YELLOW ) );
		for ( let z = - 14.8; z < 15; z += 3.7 ) list.push( box( 0.07, up, 0.07, YELLOW, - 12.9, Y, z ) );
		for ( const z of [ - 13.6, 13.9 ] ) list.push( shaft( - 1.6, z, 0.16, 0.1, Y, Y + 15, STEEL, 6 ), box( 0.5, 0.35, 1.6, DARK, - 1.4, Y + 15, z ) );
		return [ 1, 25, mergeGeometries( list ), [ [ - 1.2, Y + 14.9, - 13.6 ], [ - 1.2, Y + 14.9, 13.9 ], [ - 8.2, Y + 3, 11.4 ], [ - 4.9, Y + 12, 10.9 ], [ - 12, Y + 2, - 8 ] ] ];

	},
	flare() {

		const h = 72, list = [ slab( 10, 10 ) ], w = y => 3.6 - 2.7 * y / h, n = 9, corners = [ [ - 1, - 1 ], [ 1, - 1 ], [ 1, 1 ], [ - 1, 1 ] ];
		for ( const [ s, t ] of corners ) list.push( strut( [ s * w( 0 ), 0.3, t * w( 0 ) ], [ s * w( h ), h, t * w( h ) ], 0.3, SILVER ) );
		for ( let k = 0; k < n; k ++ ) { const y0 = h * k / n, y1 = h * ( k + 1 ) / n, a = w( y0 ), b = w( y1 ); corners.forEach( ( [ s, t ], i ) => { const [ u, v ] = corners[ ( i + 1 ) % 4 ]; list.push( strut( [ s * b, y1, t * b ], [ u * b, y1, v * b ], 0.16, SILVER ), strut( [ s * a, y0 + 0.3, t * a ], [ u * b, y1, v * b ], 0.13, SILVER ) ); } ); }
		list.push( ...run( [ [ 0, 1.6, 7 ], [ 0, 1.6, 0 ], [ 0, h + 5, 0 ] ], 0.5, ALLOY, 9 ), drum( 0.75, 1.6, DARK, 0, h + 4.4, 0, 10 ), box( 2.6, 0.14, 2.6, GREY, 0, h - 0.4, 0 ), ...vessel( 3, 2.2, 3.4, 1, 2.4 ) );
		return [ 1, 78, mergeGeometries( list ), [ [ 1, h + 0.8, 1 ], [ 2.6, 38, 2.6 ], [ 4, 3, - 4 ] ] ];

	},
};

// The flame over a flare: three leaning tongues, bright by themselves.
export function flameShape() {

	const tongue = ( r, h, hex, x, z ) => { const g = new SphereGeometry( r, 10, 7 ), p = g.attributes.position; for ( let i = 0; i < p.count; i ++ ) { const t = ( p.getY( i ) / r + 1 ) / 2, thin = 1 - 0.72 * t * t; p.setXYZ( i, p.getX( i ) * thin + x + 1.7 * t * t, t * h, p.getZ( i ) * thin + z + 0.6 * t ); } return part( g, hex, 0, 0, 0 ); };
	return mergeGeometries( [ tongue( 1.5, 8, 0xff7a1c, 0, 0 ), tongue( 1.05, 5.4, 0xffb43a, 0.35, 0.8 ), tongue( 0.9, 4.2, 0xffe08a, 0.5, - 0.75 ) ] );

}

