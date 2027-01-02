import { Group, MeshBasicMaterial } from 'three';
import { Solid } from './district.js';
import { FrontCopies, Shape, showCells } from './front-kit.js';
import { PIECE } from './zoo-plan.js';

// A zoo's pens (zoo-plan.js says where): a fence of round posts, rails and wire, and a board by each with a paw on it. The animals are wildlife.js's.

const TOUCH = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
const WOOD = 0x8a6d4c, RAIL = 0x9c7e59, WIRE = 0x6f7672, GREEN = 0x2f5a3c, CREAM = 0xf0e6c8, TIN = 0x5d6a63;

// A length of it along +z from its post.
function fence( fine ) {

	const s = new Shape();
	s.own = true;
	s.turned( 0, 0, [ [ 0.11, - 0.7 ], [ 0.1, 1.72 ], [ 0, 1.78 ] ], WOOD, { sides: fine ? 7 : 4 } );
	for ( const y of fine ? [ 0.35, 0.95, 1.55 ] : [ 0.5, 1.5 ] ) s.bar( [ 0.09, y, 0 ], [ 0.09, y, PIECE ], 0.06, 0.13, RAIL );
	if ( fine ) {

		for ( let z = 0.3; z < PIECE; z += 0.3 ) s.angle( [ - 0.02, 0.05, z ], [ - 0.02, 1.62, z ], 0.014, 0.014, WIRE );
		for ( const y of [ 0.2, 0.55, 0.78, 1.15, 1.35 ] ) s.angle( [ - 0.02, y, 0 ], [ - 0.02, y, PIECE ], 0.014, 0.014, WIRE );

	}
	const g = s.geometry();
	g.userData.triangles = s.triangles;
	return g;

}

// The board, looking down +z: two posts, a green panel under a little roof, a cream paw on it.
function board() {

	const s = new Shape(), round = ( x, y, r, tall = r ) => s.face( Array.from( { length: 9 }, ( _, k ) => { const t = k / 9 * Math.PI * 2; return [ x + Math.cos( t ) * r, y + Math.sin( t ) * tall, 0.075 ]; } ), CREAM );
	s.own = true;
	for ( const x of [ - 0.62, 0.62 ] ) s.block( x - 0.06, x + 0.06, - 0.5, 1.95, - 0.06, 0.06, WOOD, { sides: 'lrtfn' } );
	s.block( - 0.56, 0.56, 0.75, 1.75, - 0.04, 0.05, GREEN, { sides: 'lrtbfn' } );
	s.face( [ [ - 0.8, 1.9, 0.32 ], [ 0.8, 1.9, 0.32 ], [ 0.8, 2.15, 0 ], [ - 0.8, 2.15, 0 ] ], RAIL ); s.face( [ [ 0.8, 1.9, - 0.32 ], [ - 0.8, 1.9, - 0.32 ], [ - 0.8, 2.15, 0 ], [ 0.8, 2.15, 0 ] ], RAIL );
	round( 0, 1.1, 0.19, 0.15 );
	for ( const [ x, y ] of [ [ - 0.25, 1.28 ], [ - 0.1, 1.42 ], [ 0.1, 1.42 ], [ 0.25, 1.28 ] ] ) round( x, y, 0.075, 0.1 );
	const g = s.geometry();
	g.userData.triangles = s.triangles;
	return g;

}

// A shelter open at +z: posts, boarded back and sides, a roof falling to the back, hay in a rack inside.
function shelter() {

	const s = new Shape(), w = 2.7, d = 1.8, post = [ 0.09, WOOD ];
	s.own = true;
	for ( const x of [ - w, 0, w ] ) for ( const z of [ - d, d ] ) s.block( x - post[ 0 ], x + post[ 0 ], - 0.8, z > 0 ? 3.05 : 2.35, z - post[ 0 ], z + post[ 0 ], WOOD, { sides: 'lrfn' } );
	for ( let y = 0.1, k = 0; y < 2.2; y += 0.3, k ++ ) { const tone = [ RAIL, 0x93744f, 0xa58660 ][ k % 3 ]; s.block( - w, w, y, y + 0.27, - d - 0.13, - d - 0.09, tone, { sides: 'lrtbfn' } ); for ( const x of [ - w - 0.13, w + 0.09 ] ) s.block( x, x + 0.04, y, y + 0.27, - d, d, tone, { sides: 'lrtbfn' } ); }
	// The roof: its top, its underside, its four edges.
	const [ x, a, b, hi, lo, t ] = [ w + 0.35, d + 0.5, - d - 0.4, 3.22, 2.32, 0.1 ];
	s.face( [ [ - x, hi, a ], [ x, hi, a ], [ x, lo, b ], [ - x, lo, b ] ], TIN ); s.face( [ [ x, hi - t, a ], [ - x, hi - t, a ], [ - x, lo - t, b ], [ x, lo - t, b ] ], RAIL );
	s.face( [ [ - x, hi - t, a ], [ x, hi - t, a ], [ x, hi, a ], [ - x, hi, a ] ], TIN ); s.face( [ [ x, lo - t, b ], [ - x, lo - t, b ], [ - x, lo, b ], [ x, lo, b ] ], TIN );
	s.face( [ [ x, hi - t, a ], [ x, lo - t, b ], [ x, lo, b ], [ x, hi, a ] ], TIN ); s.face( [ [ - x, lo - t, b ], [ - x, hi - t, a ], [ - x, hi, a ], [ - x, lo, b ] ], TIN );
	s.block( - 1.6, 1.6, 0.55, 1.15, - d + 0.12, - d + 0.7, 0xc9ac5e, { sides: 'lrtbfn' } );
	for ( const q of [ - 1.5, - 0.75, 0, 0.75, 1.5 ] ) s.block( q - 0.03, q + 0.03, - 0.3, 1.25, - d + 0.72, - d + 0.78, WOOD, { sides: 'lrtfn' } );
	const g = s.geometry();
	g.userData.triangles = s.triangles;
	return g;

}

const made = new Map(), once = ( key, make ) => made.get( key ) ?? made.set( key, make() ).get( key );
/** One of each, to look at. */
export const zooShapes = () => ( { fence: { near: once( 'fence', () => fence( ! TOUCH ) ), far: once( 'far', () => fence( false ) ) }, board: { near: once( 'board', board ), far: once( 'board', board ) }, shelter: { near: once( 'shelter', shelter ), far: once( 'shelter', shelter ) } } );

/** @param zoo planZoo()'s, at( e, n ) the ground's height. @returns (a part at a time) { group, solid, count, update( camera ) }, or null */
export function* zooParts( zoo, at ) {

	if ( ! zoo?.fences.length ) return null;
	const group = new Group(), cells = [], solid = new Solid(), shapes = zooShapes(), count = { pens: zoo.pens.length, fences: 0, boards: 0, sheds: zoo.sheds.length };
	group.name = 'zoo';
	const fences = new FrontCopies( shapes.fence.near, { plain: shapes.fence.far, near: 55 } ), boards = new FrontCopies( shapes.board.near, { plain: shapes.board.far, near: 60 } ), sheds = new FrontCopies( shapes.shelter.near, { plain: shapes.shelter.far, near: 60 } );
	for ( const [ i, [ x, y, turn, long ] ] of zoo.fences.entries() ) {

		const e = x / 10, n = y / 10, heading = turn / 100, l = PIECE * long / 100, dir = { x: Math.sin( heading ), y: Math.cos( heading ) }, a = at( e, n ), b = at( e + dir.x * l, n + dir.y * l );
		fences.add( e, a, n, heading, Math.atan2( b - a, l ), 1, 1, Math.hypot( l, b - a ) / PIECE, 0xffffff );
		solid.box( e + dir.x * l / 2, n + dir.y * l / 2, Math.min( a, b ) - 0.5, Math.max( a, b ) + 1.7, dir, l / 2, 0.08, 0xffffff );
		count.fences ++;
		if ( i % 60 === 59 ) yield;

	}
	for ( const [ x, y, turn ] of zoo.boards ) { boards.add( x / 10, at( x / 10, y / 10 ), y / 10, turn / 100, 0, 1, 1, 1, 0xffffff ); count.boards ++; }
	for ( const [ x, y, turn ] of zoo.sheds ) {

		const e = x / 10, n = y / 10, heading = turn / 100, out = { x: Math.sin( heading ), y: Math.cos( heading ) }, high = Math.max( at( e, n ), at( e + out.x * 1.8, n + out.y * 1.8 ), at( e - out.x * 1.8, n - out.y * 1.8 ) ) - 0.1;
		sheds.add( e, high, n, heading, 0, 1, 1, 1, 0xffffff );
		solid.box( e, n, high - 1, high + 2.9, out, 1.9, 2.8, 0xffffff );

	}
	for ( const copies of [ fences, boards, sheds ] ) yield* copies.building( group, cells, 'near', TOUCH ? 260 : 520 );
	for ( const mesh of group.children ) Object.assign( mesh.userData, { square: true, clear: true } );
	const hard = new Group(), walls = solid.mesh( new MeshBasicMaterial(), 'zoo' );
	hard.name = 'zoo'; walls.visible = false; hard.add( walls );
	return { group, solid: hard, count, update( camera ) { showCells( cells, camera ); } };

}
