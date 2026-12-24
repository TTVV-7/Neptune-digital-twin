import { wallFrom } from './strung-plan.js';
import { BLADES, BOARDS } from './tokyo-signs.js';

// Streets in cities of other fronts whose walls are hung with signs up several floors: Koreatown's block of 32nd Street,
// Chinatown's, and Flushing's Main Street and Roosevelt Avenue in Queens, looked at in photos. The signs are the sheets made for Seoul and Hong
// Kong (asia-signs.js), of words for ordinary businesses. A street's a line down its middle; a sign goes where the game's own walls are, and no
// higher than they go. No drawing here, for the tests.

// stack: how many of its stops have blades out over the sidewalk, one over another; boards: flat on the wall. The rest have
// none. floors: the most, one over another.
export const SIGNED = [
	{ id: 'korea-way', name: 'Koreatown', sheet: 'seoul-signs', along: [ [ 40.748306, - 73.988194 ], [ 40.747993, - 73.987481 ], [ 40.747257, - 73.985741 ] ], every: 4.7, stack: 0.42, boards: 0.42, floors: 5 },
	{ id: 'mott-signs', name: 'Chinatown', sheet: 'hk-signs', along: [ [ 40.71675, - 73.997815 ], [ 40.715631, - 73.998494 ], [ 40.714997, - 73.998864 ], [ 40.714513, - 73.9988 ], [ 40.71365, - 73.998665 ] ], every: 6.5, stack: 0.38, boards: 0.22, floors: 2 },
	{ id: 'bayard-signs', name: 'Chinatown', sheet: 'hk-signs', along: [ [ 40.71583, - 73.99907 ], [ 40.715363, - 73.997715 ], [ 40.715066, - 73.996868 ] ], every: 7, stack: 0.4, boards: 0.2, floors: 2 },
	{ id: 'pell-signs', name: 'Chinatown', sheet: 'hk-signs', along: [ [ 40.714997, - 73.998864 ], [ 40.714676, - 73.997281 ] ], every: 5.5, stack: 0.5, boards: 0.22, floors: 3 },
	{ id: 'flushing-main', name: 'Flushing', sheet: 'hk-signs', along: [ [ 40.762167, - 73.831472 ], [ 40.761549, - 73.831118 ], [ 40.760826, - 73.830754 ], [ 40.760237, - 73.830464 ], [ 40.759562, - 73.830136 ], [ 40.758193, - 73.829471 ], [ 40.757522, - 73.829134 ], [ 40.756669, - 73.82879 ] ], every: 5.6, stack: 0.36, boards: 0.4, floors: 3 },
	{ id: 'flushing-roosevelt', name: 'Flushing', sheet: 'hk-signs', along: [ [ 40.758318, - 73.833715 ], [ 40.758806, - 73.832298 ], [ 40.758961, - 73.831917 ], [ 40.759351, - 73.830781 ], [ 40.759562, - 73.830136 ] ], every: 5.6, stack: 0.4, boards: 0.36, floors: 3 },
];

// A blade is so wide and tall (m), a board so; over the sidewalk by this much, and so far from the one under it.
export const BLADE = [ 1.02, 3.06 ], BOARD = [ 4, 1 ], LOW = 5.1, FLOOR = 3.3;
// (A pawnbroker's and two gaming rooms' among Hong Kong's: not in New York.)
const NOT = { 'hk-signs': [ 0, 4, 12 ] };

const R = 111194.93;
const metres = origin => { const across = R * Math.cos( origin[ 0 ] * Math.PI / 180 ); return ( [ lat, lon ] ) => [ ( lon - origin[ 1 ] ) * across, ( lat - origin[ 0 ] ) * R ]; };
const chance = ( a, b ) => { const v = Math.sin( a * 127.1 + b * 311.7 ) * 43758.5453; return v - Math.floor( v ); };

/** Whether a place has any of it. */
export const signedNear = ( origin, reach ) => SIGNED.filter( ( { along } ) => along.some( p => Math.max( ...metres( origin )( p ).map( Math.abs ) ) < reach + 60 ) );

/** What finds how high (m) the building at a spot stands, 0 where there's none. buildings: a place's own records. */
export function topsOf( buildings ) {

	const boxes = buildings.map( ( [ ring, , high ] ) => { let a = Infinity, b = Infinity, c = - Infinity, d = - Infinity; for ( let i = 0; i < ring.length; i += 2 ) { a = Math.min( a, ring[ i ] ); c = Math.max( c, ring[ i ] ); b = Math.min( b, ring[ i + 1 ] ); d = Math.max( d, ring[ i + 1 ] ); } return [ a, b, c, d, high, ring ]; } );
	return ( e, n ) => {

		const x = e * 10, y = n * 10;
		let top = 0;
		for ( const [ a, b, c, d, high, ring ] of boxes ) {

			if ( x < a || x > c || y < b || y > d || high <= top ) continue;
			let inside = false;
			for ( let i = 0, j = ring.length - 2; i < ring.length; j = i, i += 2 ) if ( ring[ i + 1 ] > y !== ring[ j + 1 ] > y && x < ( ring[ j ] - ring[ i ] ) * ( y - ring[ i + 1 ] ) / ( ring[ j + 1 ] - ring[ i + 1 ] ) + ring[ i ] ) inside = ! inside;
			if ( inside ) top = high;

		}

		return top / 10;

	};

}

/**
 * A street's signs within `reach` m of the origin: [ { board (or it's a blade), pick (which on its sheet), e, n (on the wall),
 * up (m, its foot over the ground there), out: [ e, n ] (away from the wall) } ].
 */
export function signsAlong( street, origin, reach, built, topAt, most = 9 ) {

	const line = street.along.map( metres( origin ) ), signs = [], not = NOT[ street.sheet ] ?? [];
	let left = street.every / 2, k = 0;
	for ( let i = 1; i < line.length; i ++ ) {

		const [ [ e0, n0 ], [ e1, n1 ] ] = [ line[ i - 1 ], line[ i ] ], long = Math.hypot( e1 - e0, n1 - n0 ), ue = ( e1 - e0 ) / long, un = ( n1 - n0 ) / long;
		for ( ; left <= long; left += street.every, k ++ ) for ( const side of [ 1, - 1 ] ) {

			const own = k * 2 + ( side > 0 ? 1 : 0 ), what = chance( own, 3 ), board = what >= street.stack;
			if ( what >= street.stack + street.boards ) continue;
			const d = left + ( chance( own, 5 ) - 0.5 ) * ( board ? 0.2 : 1.4 ), e = e0 + ue * d, n = n0 + un * d;
			if ( Math.max( Math.abs( e ), Math.abs( n ) ) > reach ) continue;
			const we = un * side, wn = - ue * side, wall = ( f = 0 ) => wallFrom( e + ue * f, n + un * f, we, wn, built, 18 ), w = wall();
			if ( w === null ) continue;
			// (A board wants a flat wall as wide as itself.)
			if ( board && [ - BOARD[ 0 ] / 2, BOARD[ 0 ] / 2 ].some( f => { const o = wall( f ); return o === null || Math.abs( o - w ) > 0.35 + Math.abs( f ) * 0.12 ; } ) ) continue;
			const [ x, y ] = [ e + we * w, n + wn * w ], top = topAt( x + we * 0.8, y + wn * 0.8 ), tall = board ? BOARD[ 1 ] : BLADE[ 1 ];
			const floors = Math.min( most, board ? Math.max( 1, street.floors - 2 ) : street.floors, Math.floor( ( top - 0.6 - LOW - tall ) / FLOOR ) + 1 ), many = Math.ceil( floors * ( 0.45 + 0.55 * chance( own, 7 ) ) );
			for ( let f = 0; f < many; f ++ ) {

				let pick = Math.floor( chance( own, 11 + f ) * ( board ? BOARDS : BLADES ) );
				if ( ! board && not.includes( pick ) ) pick += 1;
				signs.push( { board, pick, e: x, n: y, up: LOW + f * FLOOR, out: [ - we, - wn ] } );

			}

		}

		left -= long;

	}

	return signs;

}
