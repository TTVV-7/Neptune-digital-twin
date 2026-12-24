// The car parks of a place built on the spot (car-parks.js has where they are), laid on the ground where the streets are
// shaped (build.js, in the background worker): a sheet of tarmac, concrete or gravel just over the lawn and under the lanes
// that run through it, and white lines between the stalls.
import { ShapeUtils, Vector2 } from 'three';
import { DEEP, STALL } from './car-parks.js';

export const LOT_LIFT = 0.1;
const PAINT = 0.045;

const corners = flat => Array.from( { length: flat.length / 2 }, ( _, i ) => new Vector2( flat[ i * 2 ] / 10, flat[ i * 2 + 1 ] / 10 ) );
// The part of a ring where value( point ) is over 0.
function part( ring, value ) {

	const out = [];
	for ( let i = 0; i < ring.length; i ++ ) {

		const a = ring[ i ], b = ring[ ( i + 1 ) % ring.length ], va = value( a ), vb = value( b );
		if ( va >= 0 ) out.push( a );
		if ( va >= 0 !== vb >= 0 ) { const t = va / ( va - vb ); out.push( [ a[ 0 ] + ( b[ 0 ] - a[ 0 ] ) * t, a[ 1 ] + ( b[ 1 ] - a[ 1 ] ) * t ] ); }

	}

	return out;

}

// A ring that far further out all round (a hole's, run the other way, so much smaller): under the edge of the sidewalk beside it, or a strip of lawn shows between the two in teeth.
const OVER = 0.6;
function grown( ring ) {

	const way = ring.map( ( p, i ) => { const q = ring[ ( i + 1 ) % ring.length ], long = Math.hypot( q.x - p.x, q.y - p.y ) || 1; return [ ( q.y - p.y ) / long, ( p.x - q.x ) / long ]; } );
	return ring.map( ( p, i ) => {

		const a = way[ ( i || ring.length ) - 1 ], b = way[ i ], k = OVER / Math.max( 0.5, 1 + a[ 0 ] * b[ 0 ] + a[ 1 ] * b[ 1 ] );
		return new Vector2( p.x + ( a[ 0 ] + b[ 0 ] ) * k, p.y + ( a[ 1 ] + b[ 1 ] ) * k );

	} );

}

/**
 * @param lots, rows the record's `lots` and `bays`
 * @param ground the record's: its grid's squares are what the sheet is cut into, so it lies along them
 * @param at( e, n ) the ground's height; sheet pavement.js's, with `pave`; white takes a line's four corners
 */
export function layLots( lots, rows, { ground, at, sheet, white } ) {

	const { spacing, west, north } = ground;
	for ( const [ made, ring, ...holes ] of lots ) {

		const outer = corners( ring ), inner = holes.map( corners );
		if ( ShapeUtils.isClockWise( outer ) ) outer.reverse();
		for ( const hole of inner ) if ( ! ShapeUtils.isClockWise( hole ) ) hole.reverse();
		for ( const edge of [ outer, ...inner ] ) edge.splice( 0, edge.length, ...grown( edge ) );
		const all = [ ...outer, ...inner.flat() ];
		for ( const three of ShapeUtils.triangulateShape( outer, inner ) ) {

			const piece = three.map( i => [ all[ i ].x, all[ i ].y ] ), xs = piece.map( p => p[ 0 ] ), ys = piece.map( p => p[ 1 ] ), x1 = Math.max( ...xs ), y0 = Math.min( ...ys );
			for ( let y = north - Math.floor( ( north - Math.max( ...ys ) ) / spacing ) * spacing; y > y0; y -= spacing ) {

				const row = part( part( piece, p => y - p[ 1 ] ), p => p[ 1 ] - y + spacing );
				if ( row.length > 2 ) for ( let x = west + Math.floor( ( Math.min( ...xs ) - west ) / spacing ) * spacing; x < x1; x += spacing ) {

					const cell = part( part( row, p => p[ 0 ] - x ), p => x + spacing - p[ 0 ] );
					// (On the two triangles the ground's square is drawn as.)
					if ( cell.length > 2 ) for ( const side of [ 1, - 1 ] ) { const half = part( cell, p => ( spacing - ( p[ 0 ] - x ) - ( y - p[ 1 ] ) ) * side ); if ( half.length > 2 ) sheet.fan( half.map( ( [ e, n ] ) => [ - e, at( e, n ) + LOT_LIFT, n, made, 0, 0, 0 ] ) ); }

				}

			}

		}

	}

	// (No lines on grass or gravel.)
	const soft = lots.filter( lot => lot[ 0 ] > 1 ).map( lot => corners( lot[ 1 ] ) );
	const onSoft = ( e, n ) => soft.some( ring => { let hit = false; for ( let i = 0, j = ring.length - 1; i < ring.length; j = i ++ ) if ( ( ring[ i ].y > n ) !== ( ring[ j ].y > n ) && e < ( ring[ j ].x - ring[ i ].x ) * ( n - ring[ i ].y ) / ( ring[ j ].y - ring[ i ].y ) + ring[ i ].x ) hit = ! hit; return hit; } );
	for ( let k = 0; k + 3 < ( rows?.length ?? 0 ); k += 4 ) {

		const x = rows[ k ] / 10, y = rows[ k + 1 ] / 10, turn = rows[ k + 2 ] / 50 * Math.PI / 180, ix = Math.sin( turn ), iy = Math.cos( turn );
		if ( soft.length && onSoft( x + iy * 1.3 + ix * 2.5, y - ix * 1.3 + iy * 2.5 ) ) continue;
		for ( let i = 0; i <= rows[ k + 3 ]; i ++ ) {

			const put = ( a, d ) => { const e = x + iy * ( i * STALL + a ) + ix * d, n = y - ix * ( i * STALL + a ) + iy * d; return [ - e, at( e, n ) + LOT_LIFT + PAINT, n ]; };
			white( put( - 0.055, 0 ), put( 0.055, 0 ), put( 0.055, DEEP ), put( - 0.055, DEEP ) );

		}

	}

	return sheet;

}
