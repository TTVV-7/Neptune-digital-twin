import { BufferGeometry, DoubleSide, Float32BufferAttribute, Group, Mesh, MeshBasicMaterial, MeshLambertMaterial, ShapeUtils, Vector2 } from 'three';
import { Solid } from './district.js';
import { FrontCopies, Shape, showCells } from './front-kit.js';
import { along, BOARD, GATE, PIECE, POLE, WINNING } from './racing-plan.js';

// Horse racecourses (racing-plan.js says where): harrowed dirt laid over the ground, white running rails on leaning posts, the winning
// posts with their discs, striped furlong poles, the board in the infield, and a starting gate of padded stalls across the track.

const TOUCH = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
const WHITE = 0xf2f2ec, GREEN = 0x2f6a45, RED = 0xb8322c, DARK = 0x23272a, STEEL = 0x8f9696, AMBER = 0xe8b23c;
const box = ( s, x, y, z, w, h, l, hex, sides = 'lrtfn' ) => s.block( x - w / 2, x + w / 2, y, y + h, z - l / 2, z + l / 2, hex, { sides } );
const ready = new Map();
const kept = ( key, make ) => { if ( ! ready.has( key ) ) ready.set( key, make().geometry() ); return ready.get( key ); };

// A piece of rail from one post to the next ( 4 m along +z ), its post set back and leaning out under the rail.
export const railShape = fine => kept( `rail${ fine }`, () => {

	const s = new Shape();
	box( s, 0, 1.06, PIECE / 2, 0.11, 0.1, PIECE + 0.05, WHITE, 'lrtb' );
	if ( fine ) { s.bar( [ 0.32, - 0.3, 0 ], [ 0.32, 0.55, 0 ], 0.07, 0.07, WHITE ); s.bar( [ 0.32, 0.55, 0 ], [ 0, 1.08, 0 ], 0.07, 0.07, WHITE ); } else s.bar( [ 0.3, - 0.2, 0 ], [ 0, 1.08, 0 ], 0.09, 0.09, WHITE );
	return s;

} );

const winning = () => kept( 'winning', () => {

	const s = new Shape();
	for ( let k = 0; k < 7; k ++ ) box( s, 0, k * 0.85 - ( k ? 0 : 0.3 ), 0, 0.2, 0.85 + ( k ? 0 : 0.3 ), 0.2, k % 2 ? WHITE : RED );
	// (Its disc faces up and down the track.)
	for ( const [ r, hex, out ] of [ [ 0.75, RED, 0.05 ], [ 0.52, WHITE, 0.07 ], [ 0.24, RED, 0.09 ] ] ) for ( const z of [ - out, out ] ) { const around = Array.from( { length: 16 }, ( _, i ) => [ Math.cos( i * Math.PI / 8 ) * r, 6.6 + Math.sin( i * Math.PI / 8 ) * r, z ] ); for ( let i = 1; i < 15; i ++ ) s.face( z > 0 ? [ around[ 0 ], around[ i ], around[ i + 1 ] ] : [ around[ 0 ], around[ i + 1 ], around[ i ] ], hex ); }
	return s;

} );

const pole = () => kept( 'pole', () => {

	const s = new Shape();
	for ( let k = 0; k < 6; k ++ ) box( s, 0, k * 0.55 - ( k ? 0 : 0.3 ), 0, 0.17, 0.55 + ( k ? 0 : 0.3 ), 0.17, k % 2 ? 0x1f3f7a : WHITE );
	s.turned( 0, 0, [ [ 0, 3.27 ], [ 0.17, 3.38 ], [ 0.17, 3.5 ], [ 0, 3.62 ] ], AMBER );
	return s;

} );

// The board looks down +z: two legs of steel, a dark face with rows of lit figures, a white rim.
const board = () => kept( 'board', () => {

	const s = new Shape();
	for ( const x of [ - 7, - 2.4, 2.4, 7 ] ) box( s, x, - 0.6, 0, 0.3, 2.6, 0.5, STEEL );
	box( s, 0, 1.8, 0, 18, 5.4, 0.7, WHITE, 'lrtbfn' );
	box( s, 0, 2.05, 0.36, 17.5, 4.9, 0.06, DARK, 'f' );
	const cell = ( x, y, w, h, hex ) => s.face( [ [ x - w / 2, y, 0.42 ], [ x + w / 2, y, 0.42 ], [ x + w / 2, y + h, 0.42 ], [ x - w / 2, y + h, 0.42 ] ], hex );
	for ( let i = 0; i < 12; i ++ ) for ( let j = 0; j < 4; j ++ ) { const x = - 8 + ( i % 6 ) * 1.22 + ( i > 5 ? 8.8 : 0 ), y = 2.4 + j * 1.02; cell( x + 0.12, y, 0.28, 0.56, ( i * 5 + j * 3 ) % 4 ? AMBER : 0x7a5a1e ); cell( x + 0.5, y, 0.28, 0.56, ( i * 3 + j * 7 ) % 5 ? AMBER : 0x7a5a1e ); }
	cell( 0, 6.4, 7, 0.34, 0xd8dcd6 );
	box( s, 0, 7.2, 0, 18.3, 0.25, 1, GREEN, 'lrtbfn' );
	return s;

} );

// The gate: padded partitions, a beam over them with lamps, its doors shut at the front, a wheel at each end. The horses leave down +z.
const gate = stalls => kept( `gate${ stalls }`, () => {

	const s = new Shape(), w = stalls * 1.15 / 2;
	for ( let i = 0; i <= stalls; i ++ ) {

		const x = - w + i * 1.15;
		box( s, x, 0.55, - 0.2, 0.2, 1.35, 3, i % 2 ? GREEN : 0x3c7c54 );
		box( s, x, 0, 1.25, 0.12, 2.9, 0.12, WHITE ); box( s, x, 0, - 1.65, 0.12, 2.9, 0.12, WHITE );
		if ( i < stalls ) { for ( const q of [ 0.3, 0.85 ] ) box( s, x + q, 0.75, 1.3, 0.5, 1.25, 0.08, WHITE, 'lrtfn' ); box( s, x + 0.575, 2.62, 1.34, 0.42, 0.34, 0.06, DARK ); s.face( [ [ x + 0.5, 2.68, 1.38 ], [ x + 0.65, 2.68, 1.38 ], [ x + 0.65, 2.9, 1.38 ], [ x + 0.5, 2.9, 1.38 ] ], WHITE ); }

	}
	box( s, 0, 2.9, 1.2, w * 2 + 0.5, 0.4, 0.45, GREEN, 'lrtbfn' ); box( s, 0, 2.95, - 1.65, w * 2 + 0.5, 0.22, 0.25, GREEN, 'lrtbfn' );
	for ( const x of [ - w, 0, w ] ) box( s, x, 2.95, - 0.2, 0.16, 0.16, 3, GREEN, 'lrtb' );
	for ( const x of [ - w - 0.45, w + 0.45 ] ) { box( s, x, 0.1, - 0.3, 0.35, 0.9, 0.9, DARK, 'lrtfnb' ); box( s, x, 0.95, - 0.3, 0.3, 0.2, 2.2, STEEL ); }
	return s;

} );

let dirt = null;
const dirtPaint = () => dirt ??= new MeshLambertMaterial( { vertexColors: true, side: DoubleSide, polygonOffset: true, polygonOffsetFactor: - 2, polygonOffsetUnits: - 4 } );

// (The ground's drawn in flat triangles, which stand a little over its own height where it bends: the dirt's laid clear of them.)
const over = ( at, e, n ) => Math.max( at( e, n ), ( at( e - 2, n ) + at( e + 2, n ) ) / 2, ( at( e, n - 2 ) + at( e, n + 2 ) ) / 2 ) + 0.13;

/** The dirt between a course's two rails, laid on the ground: a strip of five across from each few metres of the one to the nearest of the other. */
export function dirtOf( outer, inner, at ) {

	const points = f => Array.from( { length: f.length / 2 }, ( _, i ) => [ f[ i * 2 ] / 10, f[ i * 2 + 1 ] / 10 ] ), out = along( points( outer ), 5 ), line = along( points( inner ), 2 ), rows = 6, position = [], colour = [], index = [];
	out.forEach( ( [ x, y ], i ) => {

		let to = line[ 0 ], far = Infinity;
		for ( const q of line ) { const d = ( q[ 0 ] - x ) ** 2 + ( q[ 1 ] - y ) ** 2; if ( d < far ) { far = d; to = q; } }
		for ( let k = 0; k < rows; k ++ ) {

			const t = k / ( rows - 1 ), e = x + ( to[ 0 ] - x ) * t, n = y + ( to[ 1 ] - y ) * t, tone = 0.94 + 0.05 * Math.sin( i * 1.7 + k * 2.1 ) + ( k % 2 ? 0.05 : 0 );
			position.push( - e, over( at, e, n ), n );
			colour.push( 0.35 * tone, 0.235 * tone, 0.14 * tone );
			if ( k ) { const a = i * rows + k, b = ( i + 1 ) % out.length * rows + k; index.push( a - 1, a, b, a - 1, b, b - 1 ); }

		}

	} );
	return laid( position, colour, index );

}

function laid( position, colour, index ) {

	const shape = new BufferGeometry();
	shape.setAttribute( 'position', new Float32BufferAttribute( position, 3 ) );
	shape.setAttribute( 'normal', new Float32BufferAttribute( position.map( ( _, i ) => i % 3 === 1 ? 1 : 0 ), 3 ) );
	shape.setAttribute( 'color', new Float32BufferAttribute( colour, 3 ) );
	shape.setIndex( index );
	return shape;

}

// What of a ring is on one side of a line square to an axis.
const side = ( ring, axis, at, more ) => ring.flatMap( ( a, i ) => {

	const b = ring[ ( i + 1 ) % ring.length ], inA = more ? a[ axis ] >= at : a[ axis ] <= at, inB = more ? b[ axis ] >= at : b[ axis ] <= at, out = inA ? [ a ] : [];
	if ( inA !== inB ) { const t = ( at - a[ axis ] ) / ( b[ axis ] - a[ axis ] ), q = [ a[ 0 ] + ( b[ 0 ] - a[ 0 ] ) * t, a[ 1 ] + ( b[ 1 ] - a[ 1 ] ) * t ]; q[ axis ] = at; out.push( q ); }
	return out;

} );

/** The same for half a course, which has no hole in it: cut in squares and laid on the ground a square at a time. */
export function patchOf( outer, at, cell = 7 ) {

	const ring = Array.from( { length: outer.length / 2 }, ( _, i ) => [ outer[ i * 2 ] / 10, outer[ i * 2 + 1 ] / 10 ] ), xs = ring.map( q => q[ 0 ] ), ys = ring.map( q => q[ 1 ] ), position = [], colour = [], index = [];
	for ( let x = Math.min( ...xs ); x < Math.max( ...xs ); x += cell ) {

		const strip = side( side( ring, 0, x, true ), 0, x + cell, false );
		if ( strip.length > 2 ) for ( let y = Math.min( ...ys ); y < Math.max( ...ys ); y += cell ) {

			const piece = side( side( strip, 1, y, true ), 1, y + cell, false ), from = position.length / 3;
			if ( piece.length < 3 ) continue;
			const tone = 0.95 + 0.05 * Math.sin( x * 1.3 + y * 2.1 );
			for ( const [ e, n ] of piece ) { position.push( - e, over( at, e, n ), n ); colour.push( 0.35 * tone, 0.235 * tone, 0.14 * tone ); }
			for ( const tri of ShapeUtils.triangulateShape( piece.map( q => new Vector2( ...q ) ), [] ) ) index.push( ...tri.map( k => k + from ) );

		}

	}
	return laid( position, colour, index );

}

/** @param racing planRacing()'s, at( e, n ) the ground's height. @returns (a part at a time) { group, solid, count, update( camera ) }, or null */
export function* racingParts( racing, at ) {

	if ( ! racing?.rails.length ) return null;
	const group = new Group(), cells = [], solid = new Solid(), count = { rails: 0, things: 0, dirt: 0 };
	group.name = 'racecourse';
	for ( const [ loose, outer, inner ] of racing.courses ) if ( loose ) {

		const mesh = new Mesh( inner ? dirtOf( outer, inner, at ) : patchOf( outer, at ), dirtPaint() );
		mesh.name = 'racecourse dirt'; mesh.receiveShadow = true;
		Object.assign( mesh.userData, { square: true, clear: true } );
		group.add( mesh ); count.dirt ++;
		yield;

	}
	const rails = new FrontCopies( railShape( true ), { plain: railShape( false ), near: 70 } ), sets = new Map();
	for ( const [ i, [ x, y, turn ] ] of racing.rails.entries() ) {

		const e = x / 10, n = y / 10, heading = turn / 100, a = at( e, n ), b = at( e + Math.sin( heading ) * PIECE, n + Math.cos( heading ) * PIECE );
		if ( Math.abs( b - a ) > 1.6 ) continue;
		rails.add( e, a, n, heading, Math.atan2( b - a, PIECE ), 1, 1, 1, 0xffffff );
		count.rails ++;
		if ( i % 60 === 59 ) yield;

	}
	for ( const [ x, y, turn, what, much ] of racing.things ) {

		const e = x / 10, n = y / 10, heading = turn / 100, high = at( e, n ), dir = { x: Math.sin( heading ), y: Math.cos( heading ) }, key = what === GATE ? `gate${ much }` : what;
		if ( ! sets.has( key ) ) { const shape = what === WINNING ? winning() : what === POLE ? pole() : what === BOARD ? board() : gate( much ); sets.set( key, new FrontCopies( shape, { plain: shape, near: 60 } ) ); }
		sets.get( key ).add( e, high, n, heading, 0, 1, 1, 1, 0xffffff );
		if ( what === BOARD ) solid.box( e, n, high - 1, high + 7.4, dir, 0.4, 9, 0xffffff );
		else if ( what === GATE ) solid.box( e, n, high - 1, high + 3.2, dir, 1.6, much * 0.575 + 0.4, 0xffffff );
		else solid.box( e, n, high - 1, high + 3, dir, 0.1, 0.1, 0xffffff );
		count.things ++;

	}
	yield* rails.building( group, cells, 'near', TOUCH ? 350 : 700 );
	for ( const copies of sets.values() ) yield* copies.building( group, cells, 'near', TOUCH ? 700 : 1400 );
	for ( const mesh of group.children ) Object.assign( mesh.userData, { square: true, clear: true } );
	const hard = new Group(), walls = solid.mesh( new MeshBasicMaterial(), 'racecourse' );
	hard.name = 'racecourse'; walls.visible = false; hard.add( walls );
	return { group, solid: hard, count, update( camera ) { showCells( cells, camera ); } };

}
