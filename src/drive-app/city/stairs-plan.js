// The world's outdoor stairs, where the open map has them: Montmartre's, the ones between the Bronx's streets, Filbert
// Street's down Telegraph Hill, Hong Kong's ladder streets. Which of the map's are real flights on the game's own ground
// (place.js asks, once the ground's final), and where each tread, landing, wall, rail and lamp goes (stairs.js draws them,
// and shakes a car that goes down one). No drawing here, for the tests.

// A flight climbs at least so much (m), and at least so steeply: one on flat ground is under a street, or up in a building.
const RISE = 1.1, SLOPE = 0.075;
// A step is so high (m) where the ground lets it be, and no shallower or deeper than this.
export const RISER = 0.165, DEEP = [ 0.27, 1.3 ];
// So many steps to a landing, how long that is, and how long a flight with one can be.
const FLIGHT = 16, LANDING = 1.25, SPAN = [ 3.5, 13 ];
// The least and most from side to side; more for one with a name of its own, which is a street.
const WIDE = [ 2.2, 3, 5.6 ];

export const stairWidth = ( room, named ) => Math.round( Math.max( WIDE[ 0 ], Math.min( room * 2 - 0.7, named ? WIDE[ 2 ] : WIDE[ 1 ] ) ) * 10 ) / 10;

// The map runs a stair on to the middle of the street at either end; a real one stops at the sidewalk's back, this far (m) past
// the curb. No more than so much comes off an end.
const WALK = 2.6, OFF = 16;

/** What says whether a spot's in a street or on its sidewalk. roads: a place's own, [ [ e10, n10, ... ], how wide (m) ]. */
export function streetUnder( roads ) {

	const cells = new Map(), CELL = 40;
	for ( const [ flat, wide ] of roads ) for ( let i = 0; i + 3 < flat.length; i += 2 ) {

		const [ ax, ay, bx, by ] = [ flat[ i ] / 10, flat[ i + 1 ] / 10, flat[ i + 2 ] / 10, flat[ i + 3 ] / 10 ], r = wide / 2 + WALK, piece = [ ax, ay, bx - ax, by - ay, r ];
		for ( let x = Math.floor( ( Math.min( ax, bx ) - r ) / CELL ); x <= Math.floor( ( Math.max( ax, bx ) + r ) / CELL ); x ++ ) for ( let y = Math.floor( ( Math.min( ay, by ) - r ) / CELL ); y <= Math.floor( ( Math.max( ay, by ) + r ) / CELL ); y ++ ) { const key = `${ x },${ y }`; if ( ! cells.has( key ) ) cells.set( key, [] ); cells.get( key ).push( piece ); }

	}

	return ( e, n ) => ( cells.get( `${ Math.floor( e / CELL ) },${ Math.floor( n / CELL ) }` ) ?? [] ).some( ( [ ax, ay, u, v, r ] ) => {

		const t = Math.max( 0, Math.min( 1, ( ( e - ax ) * u + ( n - ay ) * v ) / ( u * u + v * v || 1 ) ) );
		return Math.hypot( ax + u * t - e, ay + v * t - n ) < r;

	} );

}

/** A stair's line without the part of its start that's in a street; the line as it was if that would take too much. */
function offStreet( line, street ) {

	if ( ! street( ...line[ 0 ] ) ) return line;
	let off = 0;
	for ( let i = 1; i < line.length; i ++ ) {

		const [ [ ax, ay ], [ bx, by ] ] = [ line[ i - 1 ], line[ i ] ], d = Math.hypot( bx - ax, by - ay );
		for ( let s = 0; s < d; s += 0.5, off += 0.5 ) {

			if ( off > OFF ) return line;
			const spot = [ ax + ( bx - ax ) * s / d, ay + ( by - ay ) * s / d ];
			if ( ! street( ...spot ) ) return [ spot, ...line.slice( i ) ];

		}

	}

	return line;

}

/**
 * The flights among a place's mapped stairs, for the place's own record: [ [ e10, n10, ... ] (its foot first), how wide (dm), 1 if it has a name ].
 * found: [ { line: [ [ e, n ] ... ], wide, named } ]; lie( e, n ): the ground; street( e, n ): streetUnder's.
 */
export function stairsOf( found, lie, street = () => false ) {

	const out = [], had = new Set();
	for ( const { line: mapped, wide, named } of found ) {

		const line = [ ...offStreet( [ ...offStreet( mapped, street ) ].reverse(), street ) ].reverse();

		let long = 0;
		for ( let i = 1; i < line.length; i ++ ) long += Math.hypot( line[ i ][ 0 ] - line[ i - 1 ][ 0 ], line[ i ][ 1 ] - line[ i - 1 ][ 1 ] );
		const from = lie( ...line[ 0 ] ), to = lie( ...line.at( - 1 ) ), rise = Math.abs( to - from );
		if ( long < 3 || ! ( rise > RISE ) || rise / long < SLOPE || rise / long > 1.4 ) continue;
		const flat = ( to < from ? [ ...line ].reverse() : line ).flatMap( ( [ e, n ] ) => [ Math.round( e * 10 ), Math.round( n * 10 ) ] ), key = flat.join();
		if ( had.has( key ) ) continue;
		had.add( key );
		out.push( [ flat, Math.round( wide * 10 ), named ? 1 : 0 ] );

	}

	return out;

}

/**
 * One flight's pieces. at( e, n ): the ground. Heights are the scene's.
 * @returns { treads: [ { a, b (its lower and its upper edge's middle), out (a unit, to the right of who climbs), y, from (how high the last one was) } ],
 *   sides: [ { a, b, ya, yb, out } ] (the steps' own slope, a stretch at a time, for the walls beside it and for the car), lamps: [ { e, n, y, side, out } ], half, long }
 */
export function flightOf( [ flat, wide10, named ], at, { built = () => false } = {} ) {

	const p = [], half = wide10 / 20, treads = [], sides = [], lamps = [];
	for ( let i = 0; i + 1 < flat.length; i += 2 ) p.push( [ flat[ i ] / 10, flat[ i + 1 ] / 10 ] );
	// (Level from side to side, so it's as high as the higher side's ground.)
	const high = ( [ e, n ], out ) => Math.max( at( e, n ), at( e + out[ 0 ] * half, n + out[ 1 ] * half ), at( e - out[ 0 ] * half, n - out[ 1 ] * half ) ) + 0.05;
	let long = 0, last = null, lit = 6;
	for ( let i = 0; i + 1 < p.length; i ++ ) {

		const [ ax, ay ] = p[ i ], [ bx, by ] = p[ i + 1 ], d = Math.hypot( bx - ax, by - ay );
		if ( d < 0.3 ) continue;
		const ux = ( bx - ax ) / d, uy = ( by - ay ) / d, out = [ uy, - ux ], spot = s => [ ax + ux * s, ay + uy * s ], ground = s => high( spot( s ), out );
		// A step from s to t, as high as `want`, or as the ground if that's higher.
		const step = ( s, t, want ) => {

			const y = Math.max( want, ground( s ), ground( t ) ), a = spot( s ), b = spot( t );
			if ( built( ...spot( ( s + t ) / 2 ) ) ) { last = null; return y; }
			treads.push( { a, b, out, y, from: last ?? y - 0.3 } );
			last = y;
			return y;

		};
		let s = 0;
		while ( s < d - 0.05 ) {

			// As far as so many steps go on this slope; then a landing, if it's far enough.
			const ahead = Math.min( 6, d - s ), grade = Math.abs( ground( s + ahead ) - ground( s ) ) / ahead;
			let span = Math.max( SPAN[ 0 ], Math.min( SPAN[ 1 ], FLIGHT * RISER / Math.max( 0.02, grade ) ) );
			if ( d - s < span * 1.5 ) span = d - s;
			const low = Math.max( ground( s ), last ?? - Infinity ), rise = ground( s + span ) - low, rest = span > 5 && s + span < d - 1 && rise / span > 0.1 ? LANDING : 0, run = span - rest;
			const count = Math.max( 1, Math.min( Math.floor( run / DEEP[ 0 ] ), Math.max( Math.ceil( run / DEEP[ 1 ] ), Math.round( Math.abs( rise ) / RISER ) ) ) ), deep = run / count;
			const began = treads.length;
			for ( let k = 0; k < count; k ++ ) step( s + deep * k, s + deep * ( k + 1 ) + ( k === count - 1 ? rest : 0 ), low + rise * ( k + 1 ) / count );
			const mine = treads.slice( began );
			// (The slope their edges make, in stretches of 2 m or so.)
			for ( let k = 0; k < mine.length; ) {

				const from = mine[ k ], end = Math.min( mine.length - 1, k + Math.max( 1, Math.round( 2.2 / deep ) ) ), to = mine[ end ];
				if ( end > k ) sides.push( { a: from.a, b: to.a, ya: from.y, yb: to.y, out } );
				if ( end === mine.length - 1 ) { sides.push( { a: to.a, b: to.b, ya: to.y, yb: to.y, out } ); break; }
				k = end;

			}

			// (Lamps at the landings, or where one's due, on one side and then the other.)
			lit += span;
			if ( named && mine.length && lit > 12 ) {

				const { b, y } = mine.at( - 1 ), side = lamps.length % 2 ? - 1 : 1, x = ( half + 0.14 ) * side, back = Math.min( 0.6, span / 2 );
				lamps.push( { e: b[ 0 ] - ux * back + out[ 0 ] * x, n: b[ 1 ] - uy * back + out[ 1 ] * x, y, side, out } );
				lit = 0;

			}

			s += span;

		}

		long += d;

	}

	return { treads, sides, lamps, half, long };

}

/** What finds the stair under a spot, for the car: near( e, n ) -> null, or { flight (its place in the list), up (m from its foot), long }. flights: a place's `stairs`. */
export function stairsUnder( flights ) {

	const cells = new Map(), CELL = 20;
	( flights ?? [] ).forEach( ( [ flat, wide ], flight ) => {

		let along = 0;
		const pieces = [];
		for ( let i = 0; i + 3 < flat.length; i += 2 ) {

			const [ ax, ay, bx, by ] = [ flat[ i ] / 10, flat[ i + 1 ] / 10, flat[ i + 2 ] / 10, flat[ i + 3 ] / 10 ], long = Math.hypot( bx - ax, by - ay );
			if ( long < 0.1 ) continue;
			const piece = { flight, ax, ay, ux: ( bx - ax ) / long, uy: ( by - ay ) / long, piece: long, half: wide / 20, along, long: 0 }, r = piece.half;
			pieces.push( piece );
			for ( let x = Math.floor( ( Math.min( ax, bx ) - r ) / CELL ); x <= Math.floor( ( Math.max( ax, bx ) + r ) / CELL ); x ++ ) for ( let y = Math.floor( ( Math.min( ay, by ) - r ) / CELL ); y <= Math.floor( ( Math.max( ay, by ) + r ) / CELL ); y ++ ) { const k = `${ x },${ y }`; if ( ! cells.has( k ) ) cells.set( k, [] ); cells.get( k ).push( piece ); }
			along += long;

		}

		for ( const piece of pieces ) piece.long = along;

	} );

	return ( e, n ) => {

		for ( const { flight, ax, ay, ux, uy, piece, half, along, long } of cells.get( `${ Math.floor( e / CELL ) },${ Math.floor( n / CELL ) }` ) ?? [] ) {

			const t = ( e - ax ) * ux + ( n - ay ) * uy, side = Math.abs( ( e - ax ) * uy - ( n - ay ) * ux );
			if ( t >= 0 && t <= piece && side <= half ) return { flight, up: along + t, long };

		}

		return null;

	};

}

/** How a car rocks on a stair: { pitch, roll } (rad), `s` m up it at `speed` (m/s). A knock for every step, slower than they'd be at speed. */
export function rockOn( s, speed ) {

	const v = Math.abs( speed );
	if ( v < 0.4 ) return { pitch: 0, roll: 0 };
	// (Steps go by faster than a screen can show past about 4 m/s: then every other one, and so on.)
	const every = 0.5 * Math.max( 1, Math.ceil( v / 4 ) ), knock = s / every, up = Math.min( 1, 0.45 + v / 14 );
	return { pitch: ( Math.abs( ( knock % 1 + 1 ) % 1 - 0.5 ) - 0.25 ) * 0.085 * up, roll: Math.sin( knock * 2.1 ) * 0.014 * up };

}

// Driven down from near its top to near its foot (these parts of it), one at least so long (m) is worth a trick.
const TOP = 0.8, FOOT = 0.25, WORTH = 14;

/**
 * Watches a car on the stairs. step( on (stairsUnder's answer, its `flight` told apart from other squares' by the caller), speed ) ->
 * { pitch, roll, rumble (0 to 1), down: true the moment a long flight's been driven all the way down }.
 */
export function stairWatch() {

	let flight = null, top = false;
	return ( on, speed ) => {

		if ( ! on ) { flight = null; top = false; return { pitch: 0, roll: 0, rumble: 0, down: false }; }
		const at = on.up / on.long;
		if ( on.flight !== flight ) { flight = on.flight; top = false; }
		if ( at > TOP ) top = true;
		const down = top && at < FOOT && on.long >= WORTH;
		if ( at < FOOT ) top = false;
		return { ...rockOn( on.up, speed ), rumble: Math.min( 0.85, Math.abs( speed ) / 9 ), down };

	};

}
