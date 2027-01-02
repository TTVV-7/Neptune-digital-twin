import { Group } from 'three';
import { FrontCopies, Shape, showCells } from './front-kit.js';

// The signs beside the roads (road-signs-plan.js says which and where): each country's own shape, its letters and numbers drawn as strokes,
// so they're sharp close to and nothing's downloaded for them. +z is the way a sign looks; its post stands at the middle.

const TOUCH = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
const NEAR = TOUCH ? 40 : 75, SEEN = TOUCH ? 120 : 260;
const POST = 0x8f9496, BACK = 0x9aa0a2, WHITE = 0xf3f3ef, BLACK = 0x17181a, RED = 0xc3202b, LIME = 0xb9d62a, YELLOW = 0xf0bd1c, BLUE = 0x1c55a5;

const arc = ( cx, cy, rx, ry, from, to, n = 6 ) => Array.from( { length: n + 1 }, ( _, k ) => { const t = ( from + ( to - from ) * k / n ) * Math.PI / 180; return [ cx + Math.cos( t ) * rx, cy + Math.sin( t ) * ry ]; } );
// Each in a box 0.6 wide and 1 high, as strokes.
const GLYPHS = {
	0: [ [ ...arc( 0.3, 0.72, 0.24, 0.22, 0, 180 ), ...arc( 0.3, 0.28, 0.24, 0.22, 180, 360 ), [ 0.54, 0.72 ] ] ],
	1: [ [ [ 0.14, 0.76 ], [ 0.34, 0.94 ], [ 0.34, 0.05 ] ] ],
	2: [ [ ...arc( 0.3, 0.69, 0.24, 0.25, 160, - 30 ), [ 0.06, 0.06 ], [ 0.56, 0.06 ] ] ],
	3: [ [ ...arc( 0.28, 0.72, 0.24, 0.22, 150, - 90 ), ...arc( 0.28, 0.28, 0.27, 0.23, 90, - 150 ) ] ],
	4: [ [ [ 0.44, 0.05 ], [ 0.44, 0.94 ], [ 0.05, 0.28 ], [ 0.58, 0.28 ] ] ],
	5: [ [ [ 0.52, 0.94 ], [ 0.12, 0.94 ], [ 0.09, 0.54 ], ...arc( 0.29, 0.32, 0.26, 0.27, 120, - 150 ) ] ],
	6: [ [ ...arc( 0.34, 0.66, 0.28, 0.28, 50, 180 ), [ 0.06, 0.3 ] ], arc( 0.3, 0.3, 0.24, 0.25, 0, 360, 9 ) ],
	7: [ [ [ 0.06, 0.94 ], [ 0.55, 0.94 ], [ 0.24, 0.05 ] ] ],
	8: [ arc( 0.3, 0.73, 0.2, 0.21, 0, 360, 8 ), arc( 0.3, 0.29, 0.25, 0.24, 0, 360, 9 ) ],
	9: [ arc( 0.3, 0.7, 0.24, 0.25, 0, 360, 9 ), [ [ 0.54, 0.7 ], ...arc( 0.26, 0.34, 0.28, 0.28, 0, - 130 ) ] ],
	A: [ [ [ 0.03, 0.05 ], [ 0.3, 0.95 ], [ 0.57, 0.05 ] ], [ [ 0.13, 0.33 ], [ 0.47, 0.33 ] ] ],
	D: [ [ [ 0.08, 0.06 ], [ 0.08, 0.94 ], [ 0.26, 0.94 ], ...arc( 0.26, 0.5, 0.28, 0.44, 70, - 70 ), [ 0.26, 0.06 ], [ 0.08, 0.06 ] ] ],
	E: [ [ [ 0.52, 0.94 ], [ 0.08, 0.94 ], [ 0.08, 0.06 ], [ 0.52, 0.06 ] ], [ [ 0.08, 0.5 ], [ 0.44, 0.5 ] ] ],
	H: [ [ [ 0.07, 0.05 ], [ 0.07, 0.95 ] ], [ [ 0.53, 0.05 ], [ 0.53, 0.95 ] ], [ [ 0.07, 0.5 ], [ 0.53, 0.5 ] ] ],
	I: [ [ [ 0.3, 0.05 ], [ 0.3, 0.95 ] ] ],
	K: [ [ [ 0.08, 0.05 ], [ 0.08, 0.95 ] ], [ [ 0.52, 0.95 ], [ 0.1, 0.45 ] ], [ [ 0.22, 0.58 ], [ 0.54, 0.05 ] ] ],
	'/': [ [ [ 0.12, 0 ], [ 0.48, 1 ] ] ],
	L: [ [ [ 0.1, 0.95 ], [ 0.1, 0.06 ], [ 0.52, 0.06 ] ] ],
	M: [ [ [ 0.02, 0.05 ], [ 0.05, 0.95 ], [ 0.3, 0.3 ], [ 0.55, 0.95 ], [ 0.58, 0.05 ] ] ],
	P: [ [ [ 0.08, 0.05 ], [ 0.08, 0.94 ], [ 0.3, 0.94 ], ...arc( 0.3, 0.71, 0.23, 0.23, 70, - 70, 4 ), [ 0.3, 0.48 ], [ 0.08, 0.48 ] ] ],
	S: [ [ ...arc( 0.3, 0.72, 0.22, 0.22, 30, 250 ), ...arc( 0.3, 0.28, 0.24, 0.23, 80, - 150 ) ] ],
	T: [ [ [ 0.03, 0.94 ], [ 0.57, 0.94 ] ], [ [ 0.3, 0.94 ], [ 0.3, 0.05 ] ] ],
	U: [ [ [ 0.07, 0.95 ], ...arc( 0.3, 0.3, 0.23, 0.25, 180, 360 ), [ 0.53, 0.95 ] ] ],
	X: [ [ [ 0.05, 0.05 ], [ 0.55, 0.95 ] ], [ [ 0.05, 0.95 ], [ 0.55, 0.05 ] ] ],
};
// (A sign's seen from +z with x to the right.)
const stroke = ( s, line, w, z, hex ) => { for ( let i = 1; i < line.length; i ++ ) { const [ ax, ay ] = line[ i - 1 ], [ bx, by ] = line[ i ], l = Math.hypot( bx - ax, by - ay ) || 1, ux = ( bx - ax ) / l * w / 2, uy = ( by - ay ) / l * w / 2, k = 0.22; s.face( [ [ ax - ux * k - uy, ay - uy * k + ux, z ], [ ax - ux * k + uy, ay - uy * k - ux, z ], [ bx + ux * k + uy, by + uy * k - ux, z ], [ bx + ux * k - uy, by + uy * k + ux, z ] ], hex, 0, [ 0, 0, 1 ] ); } };
/** A word in the middle of x, its foot at y, so high. */
function word( s, text, x, y, high, z, hex, weight = 0.15, gap = 0.2 ) {

	const step = ( 0.6 + gap ) * high * 0.82, from = x - ( String( text ).length - 1 ) / 2 * step;
	[ ...String( text ) ].forEach( ( c, i ) => { for ( const line of GLYPHS[ c ] ?? [] ) stroke( s, line.map( ( [ u, v ] ) => [ from + i * step + ( u - 0.3 ) * high * 0.82, y + v * high ] ), weight * high, z, hex ); } );

}
const disc = ( s, r, y, z, hex, n = 20, back = false ) => s.face( Array.from( { length: n }, ( _, k ) => [ Math.cos( k / n * Math.PI * 2 ) * r, y + Math.sin( k / n * Math.PI * 2 ) * r, z ] ), hex, 0, [ 0, 0, back ? - 1 : 1 ] );
const plate = ( s, points, z, hex, back = BACK ) => { s.face( points.map( ( [ x, y ] ) => [ x, y, z ] ), hex, 0, [ 0, 0, 1 ] ); if ( back !== null ) s.face( points.map( ( [ x, y ] ) => [ x, y, z - 0.012 ] ), back, 0, [ 0, 0, - 1 ] ); };
const inset = ( points, k ) => { const cx = points.reduce( ( t, p ) => t + p[ 0 ], 0 ) / points.length, cy = points.reduce( ( t, p ) => t + p[ 1 ], 0 ) / points.length; return points.map( ( [ x, y ] ) => [ cx + ( x - cx ) * k, cy + ( y - cy ) * k ] ); };
const box = ( w, y0, y1 ) => [ [ - w, y0 ], [ w, y0 ], [ w, y1 ], [ - w, y1 ] ];
const post = ( s, top ) => s.block( - 0.03, 0.03, - 0.2, top, - 0.03, 0.03, POST, { sides: 'lrnf' } );
// Someone walking, so high, their feet at y; `way` 1 to the right.
function walker( s, x, y, h, z, hex, fine, way = 1 ) {

	const at = pts => pts.map( ( [ u, v ] ) => [ x + u * h * way, y + v * h ] ), bar = ( w, ...pts ) => stroke( s, at( pts ), w * h, z, hex ), [ hx, hy ] = at( [ [ 0.03, 0.91 ] ] )[ 0 ];
	s.face( Array.from( { length: fine ? 10 : 5 }, ( _, k ) => [ hx + Math.cos( k / ( fine ? 10 : 5 ) * 6.283 ) * h * 0.085, hy + Math.sin( k / ( fine ? 10 : 5 ) * 6.283 ) * h * 0.085, z ] ), hex, 0, [ 0, 0, 1 ] );
	bar( 0.17, [ 0, 0.72 ], [ - 0.02, 0.47 ] ); bar( 0.1, [ - 0.01, 0.45 ], [ 0.13, 0.24 ], [ 0.17, 0.03 ] ); bar( 0.1, [ - 0.03, 0.45 ], [ - 0.07, 0.23 ], [ - 0.24, 0.05 ] );
	bar( 0.07, [ 0.02, 0.75 ], [ 0.17, 0.56 ], [ 0.27, 0.58 ] ); bar( 0.07, [ - 0.03, 0.75 ], [ - 0.16, 0.6 ], [ - 0.15, 0.45 ] );

}

const MAKE = {
	canada: {
		limit( s, fine, value ) {

			post( s, 2.75 ); const edge = box( 0.3, 2.05, 2.8 );
			plate( s, edge, 0.045, BLACK ); plate( s, inset( edge, 0.94 ), 0.05, WHITE, null );
			if ( fine ) word( s, 'MAXIMUM', 0, 2.63, 0.085, 0.056, BLACK, 0.17, 0.14 ); word( s, value, 0, 2.24, 0.34, 0.056, BLACK, 0.17, 0.16 );
			if ( fine ) word( s, 'KM/H', 0, 2.1, 0.07, 0.056, BLACK, 0.17 );

		},
		school( s, fine ) {

			post( s, 2.85 ); const five = [ [ - 0.34, 2.15 ], [ 0.34, 2.15 ], [ 0.34, 2.55 ], [ 0, 2.9 ], [ - 0.34, 2.55 ] ];
			plate( s, five, 0.045, BLACK ); plate( s, inset( five, 0.93 ), 0.05, LIME, null );
			walker( s, - 0.1, 2.21, 0.46, 0.056, BLACK, fine ); walker( s, 0.15, 2.21, 0.38, 0.056, BLACK, fine );
			const tab = box( 0.26, 1.72, 2.08 ); plate( s, tab, 0.045, BLACK ); plate( s, inset( tab, 0.93 ), 0.05, WHITE, null );
			word( s, 30, 0, 1.84, 0.2, 0.056, BLACK, 0.17, 0.16 ); if ( fine ) word( s, 'KM/H', 0, 1.755, 0.055, 0.056, BLACK, 0.17 );

		},
		walkers( s, fine, way ) {

			post( s, 2.78 ); const edge = box( 0.3, 2.1, 2.85 );
			plate( s, edge, 0.045, BLACK ); plate( s, inset( edge, 0.94 ), 0.05, WHITE, null ); walker( s, 0, 2.2, 0.56, 0.056, BLACK, fine, - way );
			if ( fine ) for ( const x of [ - 0.2, - 0.1, 0, 0.1, 0.2 ] ) stroke( s, [ [ x - 0.01, 2.145 ], [ x + 0.01, 2.175 ] ], 0.05, 0.056, BLACK );

		},
	},
	usa: {
		limit( s, fine, value ) {

			post( s, 2.78 ); const edge = box( 0.31, 2.08, 2.85 );
			plate( s, edge, 0.045, WHITE ); if ( fine ) { const rim = inset( edge, 0.93 ); for ( let i = 0; i < 4; i ++ ) stroke( s, [ rim[ i ], rim[ ( i + 1 ) % 4 ] ], 0.016, 0.05, BLACK ); word( s, 'SPEED', 0, 2.67, 0.1, 0.05, BLACK, 0.17 ); word( s, 'LIMIT', 0, 2.54, 0.1, 0.05, BLACK, 0.17 ); }
			word( s, value, 0, 2.15, 0.34, 0.05, BLACK, 0.18, 0.16 );

		},
		school( s, fine ) {

			post( s, 2.85 ); const five = [ [ - 0.36, 2.15 ], [ 0.36, 2.15 ], [ 0.36, 2.55 ], [ 0, 2.92 ], [ - 0.36, 2.55 ] ];
			plate( s, five, 0.045, BLACK ); plate( s, inset( five, 0.93 ), 0.05, LIME, null );
			walker( s, - 0.1, 2.21, 0.46, 0.056, BLACK, fine ); walker( s, 0.16, 2.21, 0.38, 0.056, BLACK, fine );

		},
		walkers( s, fine, way ) {

			post( s, 2.8 ); const edge = [ [ 0, 2.05 ], [ 0.44, 2.49 ], [ 0, 2.93 ], [ - 0.44, 2.49 ] ];
			plate( s, edge, 0.045, BLACK ); plate( s, inset( edge, 0.94 ), 0.05, LIME, null ); walker( s, 0, 2.25, 0.48, 0.056, BLACK, fine, - way );
			const tab = box( 0.3, 1.72, 2.02 ); plate( s, tab, 0.045, LIME ); stroke( s, [ [ 0.16 * way * - 1, 1.96 ], [ - 0.12 * way * - 1, 1.79 ] ], 0.05, 0.05, BLACK ); stroke( s, [ [ 0.01 * way, 1.77 ], [ 0.14 * way, 1.775 ], [ 0.11 * way, 1.88 ] ], 0.045, 0.05, BLACK );

		},
	},
	world: {
		limit( s, fine, value ) {

			const n = fine ? 24 : 12;
			post( s, 2.6 ); disc( s, 0.32, 2.5, 0.033, BACK, n, true ); disc( s, 0.32, 2.5, 0.045, RED, n ); disc( s, 0.245, 2.5, 0.05, WHITE, n );
			word( s, value, 0, 2.5 - ( value > 99 ? 0.1 : 0.13 ), value > 99 ? 0.2 : 0.26, 0.056, BLACK, 0.17, 0.12 );

		},
		school( s, fine ) {

			post( s, 2.6 ); const three = [ [ - 0.42, 2.15 ], [ 0.42, 2.15 ], [ 0, 2.88 ] ];
			plate( s, three, 0.045, RED ); plate( s, inset( three, 0.76 ), 0.05, WHITE, null ); walker( s, - 0.08, 2.24, 0.34, 0.056, BLACK, fine ); walker( s, 0.1, 2.24, 0.28, 0.056, BLACK, fine );

		},
		walkers( s, fine, way ) {

			post( s, 2.7 ); plate( s, box( 0.34, 2.1, 2.78 ), 0.045, BLUE ); plate( s, [ [ - 0.27, 2.17 ], [ 0.27, 2.17 ], [ 0, 2.68 ] ], 0.05, WHITE, null ); walker( s, 0, 2.19, 0.33, 0.056, BLACK, fine, - way );

		},
	},
};
// (The same the world over.)
function noentry( s, fine ) { const n = fine ? 24 : 12; post( s, 2.6 ); disc( s, 0.34, 2.45, 0.033, BACK, n, true ); disc( s, 0.34, 2.45, 0.045, RED, n ); plate( s, box( 0.25, 2.4, 2.5 ), 0.05, WHITE, null ); }
// (+x is to the right of whoever looks at it.)
function bend( s, fine, way, style ) {

	const yellow = style !== 'world', edge = box( yellow ? 0.25 : 0.34, 1.05, yellow ? 1.68 : 1.73 ), mid = 1.37, a = 0.14 * way;
	post( s, 1.62 ); plate( s, edge, 0.045, yellow ? YELLOW : WHITE );
	for ( const k of [ - 1, 1 ] ) s.face( [ [ - a - 0.09, mid + k * 0.24, 0.05 ], [ - a + 0.09, mid + k * 0.24, 0.05 ], [ a + 0.09, mid, 0.05 ], [ a - 0.09, mid, 0.05 ] ], yellow ? BLACK : RED, 0, [ 0, 0, 1 ] );

}
const kit = new Map();
/** A sign's shapes: { near, far, triangles: [ near, far ] }. */
export function signShape( style, kind, value ) {

	const key = `${ style }:${ kind }:${ value }`;
	if ( ! kit.has( key ) ) {

		const [ near, far ] = [ ! TOUCH, false ].map( fine => { const s = new Shape(); if ( kind === 'noentry' ) noentry( s, fine ); else if ( kind === 'bend' ) bend( s, fine, value, style ); else MAKE[ style ][ kind ]( s, fine, Math.abs( value ) ); return s; } );
		kit.set( key, { near: near.geometry(), far: far.geometry(), triangles: [ near.triangles, far.triangles ] } );

	}
	return kit.get( key );

}

/** @param list planRoadSigns()'s, at( e, n ) the ground's height, style signsOf()'s. @returns (a part at a time) { group, count, update( camera ) }, or null */
export function* roadSignParts( list, at, style ) {

	if ( ! list.length ) return null;
	const group = new Group(), cells = [], count = {}, sorts = new Map();
	group.name = 'road signs';
	for ( const one of list ) { const key = `${ one.kind }:${ one.value }`; sorts.has( key ) ? sorts.get( key ).push( one ) : sorts.set( key, [ one ] ); count[ one.kind ] = ( count[ one.kind ] ?? 0 ) + 1; }
	for ( const some of sorts.values() ) {

		const shape = signShape( style, some[ 0 ].kind, some[ 0 ].value ), copies = new FrontCopies( shape.near, { plain: shape.far, near: NEAR, smash: 'road-sign' } );
		for ( const { at: [ e, n ], heading } of some ) copies.add( e, at( e, n ), n, heading, 0, 1, 1, 1, 0xffffff );
		yield* copies.building( group, cells, 'near', SEEN );

	}
	for ( const mesh of group.children ) Object.assign( mesh.userData, { square: true, flat: ! mesh.castShadow, clear: true } );
	return { group, count, update( camera ) { showCells( cells, camera ); } };

}
/** All a style's signs, to look at. */
export const roadSignShapes = () => Object.fromEntries( [ [ 'canada', 50, 80 ], [ 'usa', 35, 65 ], [ 'world', 30, 120 ] ].flatMap( ( [ style, a, b ] ) => [ [ 'limit', a ], [ 'limit', b ], [ 'school', 0 ], [ 'walkers', 1 ], [ 'noentry', 0 ], [ 'bend', 1 ] ].map( ( [ kind, value ] ) => [ `${ style }-${ kind }-${ value }`, signShape( style, kind, value ) ] ) ) );
