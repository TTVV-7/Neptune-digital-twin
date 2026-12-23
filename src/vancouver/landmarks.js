// What the lidar's heights can't make by themselves: the long bridges' towers, cables and trusses.
// Each is set out along its bridge's own deck (far.gz's decks), at places and heights read off the
// lidar where it has them. Seen from right across the city, so they're made with the map from afar.

import { SPANS, decksOf } from './street.js';
import { pointsOf } from './paint.js';
import { MeshBuilder, rgb, shade } from './mesh-builder.js';

const GREEN = rgb( 0x5f8a6e ); // Lions Gate's own
const CONCRETE = rgb( 0xb8b4aa );
const ORANGE = rgb( 0xa9643c ); // the Ironworkers'
const STONE = rgb( 0xc3bcab );

// A deck's line: at( metres along ) -> { x, y, z, ux, uy }, and its length.
function along( [ , flat, tops ] ) {

	const p = pointsOf( flat );
	const n = p.length / 2;
	const far = [ 0 ];
	for ( let k = 1; k < n; k ++ ) far.push( far[ k - 1 ] + Math.hypot( p[ k * 2 ] - p[ k * 2 - 2 ], p[ k * 2 + 1 ] - p[ k * 2 - 1 ] ) );
	return { length: far[ n - 1 ], at( d ) {

		let k = 1;
		while ( k < n - 1 && far[ k ] < d ) k ++;
		const t = Math.min( 1, Math.max( 0, ( d - far[ k - 1 ] ) / ( far[ k ] - far[ k - 1 ] ) ) );
		const dx = p[ k * 2 ] - p[ k * 2 - 2 ], dy = p[ k * 2 + 1 ] - p[ k * 2 - 1 ], l = Math.hypot( dx, dy ) || 1;
		return { x: p[ k * 2 - 2 ] + dx * t, y: p[ k * 2 - 1 ] + dy * t, z: ( tops[ k - 1 ] + ( tops[ k ] - tops[ k - 1 ] ) * t ) / 10, ux: dx / l, uy: dy / l };

	} };

}

const side = ( { x, y, ux, uy }, d, z ) => [ x - uy * d, y + ux * d, z ];

// Two towers, the main cables over them and the hangers down to the deck, a stiffening truss below.
function suspension( out, line, { towers: [ a, b ], ends, top, low, wide, colour } ) {

	for ( const d of [ a, b ] ) {

		const p = line.at( d );
		for ( const s of [ - 1, 1 ] ) {

			// Each leg leans in a little on its way up.
			const foot = s * ( wide + 1.6 ), head = s * wide;
			for ( const [ z0, z1, w ] of [ [ - 6, 9, 5.5 ], [ 9, p.z - 6, 3.4 ], [ p.z - 6, top, 2.8 ] ] ) {

				const mix = z => foot + ( head - foot ) * Math.max( 0, z ) / top;
				out.bar( side( p, mix( z0 ), z0 ), side( p, mix( z1 ), z1 ), w, w > 5 ? CONCRETE : colour );

			}

			out.bar( side( p, head, top ), side( p, head, top + 2.6 ), 1.4, colour );

		}

		// Its bracing: crosses below the deck and over it, and beams between.
		for ( const [ z0, z1 ] of [ [ 12, p.z * 0.5 ], [ p.z * 0.5, p.z - 8 ], [ p.z + 12, ( p.z + 12 + top ) / 2 ], [ ( p.z + 12 + top ) / 2, top - 2 ] ] ) {

			for ( const s of [ - 1, 1 ] ) out.bar( side( p, - s * wide, z0 ), side( p, s * wide, z1 ), 0.9, shade( colour, 0.94 ) );
			out.bar( side( p, - wide, z1 ), side( p, wide, z1 ), 1.5, colour );

		}

		out.bar( side( p, - wide, p.z + 12 ), side( p, wide, p.z + 12 ), 1.5, colour );

	}

	// The cables: the main span's sag, and the side spans' to where they meet the deck.
	const height = d => {

		if ( d >= a && d <= b ) return low + ( top - low ) * ( ( d - ( a + b ) / 2 ) / ( ( b - a ) / 2 ) ) ** 2;
		const [ from, to ] = d < a ? [ a, ends[ 0 ] ] : [ b, ends[ 1 ] ];
		const t = ( d - from ) / ( to - from );
		return top + ( line.at( to ).z + 1 - top ) * t - 4 * 11 * t * ( 1 - t );

	};
	const step = ( b - a ) / 40;
	for ( const s of [ - 1, 1 ] ) {

		let last = null;
		for ( let d = ends[ 0 ]; d <= ends[ 1 ] + 0.01; d += step ) {

			const p = line.at( d );
			const here = side( p, s * wide, Math.max( height( d ), p.z + 0.5 ) );
			if ( last ) out.bar( last, here, 0.55, shade( colour, 0.9 ) );
			if ( here[ 2 ] > p.z + 2 ) out.bar( side( p, s * wide, p.z ), here, 0.14, shade( colour, 0.8 ) );
			last = here;

		}

	}

	truss( out, line, { from: ends[ 0 ], to: ends[ 1 ], panel: step, wide: wide - 0.6, depth: () => 4.6, thick: 0.45, colour } );

}

// A truss under a deck (or over it: depth below zero), `depth( metres along )` deep.
function truss( out, line, { from, to, panel, wide, depth, thick, colour, drop = 1.3 } ) {

	const n = Math.max( 2, Math.round( ( to - from ) / panel ) );
	for ( const s of [ - 1, 1 ] ) for ( let k = 0; k < n; k ++ ) {

		const [ d0, d1 ] = [ from + ( to - from ) * k / n, from + ( to - from ) * ( k + 1 ) / n ];
		const p = line.at( d0 ), q = line.at( d1 );
		const [ a0, a1 ] = [ side( p, s * wide, p.z - drop ), side( q, s * wide, q.z - drop ) ];
		const [ b0, b1 ] = [ side( p, s * wide, p.z - drop - depth( d0 ) ), side( q, s * wide, q.z - drop - depth( d1 ) ) ];
		out.bar( a0, a1, thick, colour );
		out.bar( b0, b1, thick * 1.15, colour );
		out.bar( a0, b0, thick * 0.8, shade( colour, 0.95 ) );
		if ( k % 2 ) out.bar( a0, b1, thick * 0.8, shade( colour, 0.95 ) );
		else out.bar( b0, a1, thick * 0.8, shade( colour, 0.95 ) );
		if ( s > 0 ) out.bar( b0, side( p, - wide, b0[ 2 ] ), thick * 0.7, shade( colour, 0.9 ) );

	}

}

// By the bridge's name in OpenStreetMap: what to add to its first long deck of that name.
const BRIDGES = {
	// From Stanley Park north. Towers 473 m apart; their tops and the cables' lowest, off the lidar.
	'Lions Gate Bridge': ( out, line ) => suspension( out, line, { towers: [ 224.5, 697.5 ], ends: [ 37, 885 ], top: 117, low: 71.5, wide: 7.6, colour: GREEN } ),
	// The cantilever truss under the decks: 335 m between its main piers, 142 m either side.
	'Ironworkers Memorial Second Narrows Crossing': ( out, line ) => {

		const p0 = line.at( 0 );
		const south = line.at( line.length ).y < p0.y;
		// Its middle, in the map's metres north, found along this deck whichever way it runs.
		const middle = Math.abs( p0.y - 3880 );
		const reach = 167.5;
		const depth = d => {

			const out_ = Math.abs( d - middle );
			return out_ < reach ? 11 + 21 * ( out_ / reach ) ** 2 : 10 + 22 * Math.max( 0, 1 - ( out_ - reach ) / 142 ) ** 1.6;

		};
		const [ from, to ] = [ Math.max( 0, middle - reach - 142 ), Math.min( line.length, middle + reach + 142 ) ];
		truss( out, line, { from, to, panel: 12, wide: 5.4, depth, thick: 0.7, colour: ORANGE } );
		if ( ! south ) return;
		// Its piers, across both decks.
		for ( const d of [ middle - reach, middle + reach ] ) {

			const p = line.at( d );
			for ( const s of [ 0, 14 ] ) out.box( ...side( p, s, 0 ).slice( 0, 2 ), - 10, p.z - depth( d ) - 1.3, 3.2, 5, p.ux, p.uy, CONCRETE );

		}

	},
	// The steel span in the middle, and the galleries over the road at each end of it.
	'Burrard Street Bridge': burrard,
};

function burrard( out, line, first ) {

	if ( ! first ) return;
	const middle = line.near( - 2715, 1708 );
	if ( middle === null ) return;
	truss( out, line, { from: middle - 46, to: middle + 46, panel: 7.7, wide: 10.4, depth: d => - 11 - 3 * ( 1 - ( ( d - middle ) / 46 ) ** 2 ), thick: 0.6, colour: rgb( 0x8f9a8c ), drop: 0 } );
	for ( const d of [ middle - 53, middle + 53 ] ) {

		const p = line.at( d );
		for ( const s of [ - 11.5, 11.5 ] ) out.box( ...side( p, s, 0 ).slice( 0, 2 ), - 6, p.z + 13, 3, 2.4, p.ux, p.uy, STONE, shade( STONE, 0.9 ) );
		out.box( p.x, p.y, p.z + 8, p.z + 15, 2.7, 12, p.ux, p.uy, STONE, shade( STONE, 0.85 ) );
		for ( const s of [ - 9.5, 9.5 ] ) out.box( ...side( p, s, 0 ).slice( 0, 2 ), p.z + 15, p.z + 17.5, 1.9, 1.9, p.ux, p.uy, STONE );

	}

}

// far.gz's long decks and what stands on them: { decks, frames }, meshes in the map's own metres.
export function bridgesOf( data ) {

	const out = new MeshBuilder();
	const seen = new Set();
	for ( const deck of data.decks ?? [] ) {

		const name = deck[ 5 ];
		const add = BRIDGES[ name ];
		if ( ! add ) continue;
		const line = along( deck );
		line.near = ( x, y ) => {

			let best = null;
			for ( let d = 0; d <= line.length; d += 2 ) {

				const p = line.at( d ), off = Math.hypot( p.x - x, p.y - y );
				if ( off < ( best?.off ?? 60 ) ) best = { d, off };

			}

			return best && best.d;

		};
		add( out, line, ! seen.has( name ) );
		if ( line.near( - 2715, 1708 ) !== null || name !== 'Burrard Street Bridge' ) seen.add( name );

	}

	return { decks: decksOf( { decks: data.decks ?? [] }, true, seen.size ? SPANS : [] ), frames: out.done() };

}
