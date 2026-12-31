// Buildings over a main street that the map has standing on it: a walkway between two towers, a station on legs. The map often
// leaves out how high off the ground they start, and drawn from the ground they were a wall across the road, with the
// road pinched to a lane at it. Where a main street goes in at one side and out at the other, there's room under it.

import { joinPieces } from './flag-spans.js';

const MAIN = new Set( [ 'motorway', 'trunk', 'primary', 'secondary', 'tertiary' ] );
// Room under one (dm), the least from its floor to its roof (dm), how deep it can be along the street (m), how high its
// roof (dm), and how far it reaches either side of the street's middle (m): a house that only leans over the line is mapped a little off.
const ROOM = 52, STOREY = 32, DEEP = 45, HIGH = 300, SIDE = 5, LEAST = 3;

const inside = ( ring, x, y ) => {

	let hit = false;
	for ( let i = 0, j = ring.length - 2; i < ring.length; j = i, i += 2 ) if ( ( ring[ i + 1 ] > y ) !== ( ring[ j + 1 ] > y ) && x < ( ring[ j ] - ring[ i ] ) * ( y - ring[ i + 1 ] ) / ( ring[ j + 1 ] - ring[ i + 1 ] ) + ring[ i ] ) hit = ! hit;
	return hit;

};

// (Joined up: a street is often in two pieces that meet under one.)
/** The main streets on the ground, as lines of [ x, y ] in m, from the map's ways ([ type, line, p ]). */
export const mainStreets = segments => joinPieces( segments.filter( ( [ type, , p ] ) => type === 2 && p.subtype === 'road' && MAIN.has( p.class ) && ! /is_tunnel|is_bridge|is_covered|is_under_construction/.test( p.road_flags ?? '' ) ).map( ( [ , line ] ) => line ) );

/** Lifts the buildings ([ ring (dm), floor (dm), top (dm) … ]) that a main street goes right through. In place. => how many. */
export function liftOverStreets( buildings, streets ) {

	const C = 60, cells = new Map(), key = ( x, y ) => Math.floor( x / C ) * 4096 + Math.floor( y / C );
	streets.forEach( line => {

		for ( let i = 1; i < line.length; i ++ ) {

			const [ ax, ay ] = line[ i - 1 ], [ bx, by ] = line[ i ], n = Math.max( 1, Math.ceil( Math.hypot( bx - ax, by - ay ) / 30 ) ), done = new Set();
			for ( let k = 0; k <= n; k ++ ) { const c = key( ax + ( bx - ax ) * k / n, ay + ( by - ay ) * k / n ); if ( ! done.has( c ) ) { done.add( c ); let list = cells.get( c ); if ( ! list ) cells.set( c, list = new Set() ); list.add( line ); } }

		}

	} );
	let lifted = 0;
	for ( const building of buildings ) {

		const [ ring, floor, top ] = building;
		if ( floor > 0 || top > HIGH ) continue;
		let x0 = Infinity, y0 = Infinity, x1 = - Infinity, y1 = - Infinity;
		for ( let i = 0; i < ring.length; i += 2 ) { x0 = Math.min( x0, ring[ i ] ); x1 = Math.max( x1, ring[ i ] ); y0 = Math.min( y0, ring[ i + 1 ] ); y1 = Math.max( y1, ring[ i + 1 ] ); }
		const about = new Set();
		for ( let cx = Math.floor( x0 / 10 / C ); cx <= Math.floor( x1 / 10 / C ); cx ++ ) for ( let cy = Math.floor( y0 / 10 / C ); cy <= Math.floor( y1 / 10 / C ); cy ++ ) for ( const line of cells.get( cx * 4096 + cy ) ?? [] ) about.add( line );
		if ( ! [ ...about ].some( line => through( ring, line, [ x0, y0, x1, y1 ] ) ) ) continue;
		building[ 1 ] = ROOM;
		building[ 2 ] = Math.max( top, ROOM + STOREY );
		lifted ++;

	}

	return lifted;

}

// Whether a line goes in at one side of a ring and out at another, with the ring well to both sides of it.
function through( ring, line, [ x0, y0, x1, y1 ] ) {

	let run = null, before = false;
	for ( let i = 1; i < line.length; i ++ ) {

		const [ ax, ay ] = line[ i - 1 ], [ bx, by ] = line[ i ], long = Math.hypot( bx - ax, by - ay );
		if ( Math.max( ax, bx ) * 10 < x0 || Math.min( ax, bx ) * 10 > x1 || Math.max( ay, by ) * 10 < y0 || Math.min( ay, by ) * 10 > y1 ) { run = null; before = true; continue; }
		const n = Math.max( 1, Math.ceil( long ) ), ux = ( bx - ax ) / ( long || 1 ), uy = ( by - ay ) / ( long || 1 );
		for ( let k = i > 1 ? 1 : 0; k <= n; k ++ ) {

			const x = ax + ( bx - ax ) * k / n, y = ay + ( by - ay ) * k / n;
			if ( inside( ring, x * 10, y * 10 ) ) {

				if ( ! before && ! run ) continue;
				run ??= { long: 0, sides: 0 };
				run.long += long / n;
				if ( [ SIDE, - SIDE ].every( d => inside( ring, ( x - uy * d ) * 10, ( y + ux * d ) * 10 ) ) ) run.sides += long / n;

			} else {

				if ( run && run.long >= LEAST && run.long <= DEEP && run.sides > run.long * 0.5 ) return true;
				run = null; before = true;

			}

		}

	}

	return false;

}
