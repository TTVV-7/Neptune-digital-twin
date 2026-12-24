import { upNow } from './icon-places.js';

// What hangs over a city's streets from wall to wall: Chinatown's paper lanterns, Little Italy's tinsel, lights and
// sign. A street's a line down its middle, looked at in photos; where each thing's tied is the game's own walls, found
// from the middle outward, so there's nothing over a crossing. No drawing here, for the tests.

// What a string has on it: balls of these colours, `red` lanterns with gold caps and a tassel, warm `bulbs`, or
// `tinsel` in an arch (Italy's three colours). every: m between strings; slant: m one end's further on than the other,
// the next one the other way; high: how high it's tied (m).
const BRIGHT = [ 0xd9307c, 0xf07a22, 0xf2bd2c, 0xd3242a, 0x8b4aa8, 0xf07a22, 0xe45a9a, 0xb9c437 ], YELLOW = [ 0xf6d64a, 0xf2e27a, 0xf4c62e ];
export const STREETS = [
	{ id: 'mott-street', name: 'Chinatown', along: [ [ 40.71675, - 73.997815 ], [ 40.715631, - 73.998494 ], [ 40.714997, - 73.998864 ], [ 40.714513, - 73.9988 ], [ 40.71365, - 73.998665 ] ], every: 6.5, slant: 2.4, high: 6.7, balls: BRIGHT, bulbs: true },
	{ id: 'bayard-street', name: 'Chinatown', along: [ [ 40.71583, - 73.99907 ], [ 40.715363, - 73.997715 ], [ 40.715066, - 73.996868 ] ], every: 9, slant: 1.5, high: 6.6, balls: BRIGHT },
	{ id: 'pell-street', name: 'Chinatown', along: [ [ 40.714997, - 73.998864 ], [ 40.714676, - 73.997281 ], [ 40.714639, - 73.997174 ] ], every: 8, slant: 0, high: 6.6, red: true },
	{ id: 'doyers-street', name: 'Chinatown', along: [ [ 40.714785, - 73.998016 ], [ 40.714574, - 73.998091 ], [ 40.71444, - 73.998091 ], [ 40.714342, - 73.997871 ], [ 40.714196, - 73.997743 ], [ 40.714143, - 73.99762 ], [ 40.71402, - 73.997415 ] ], every: 3.6, slant: 1.2, high: 5.9, balls: YELLOW, bulbs: true },
	{ id: 'mulberry-lights', name: 'Little Italy', along: [ [ 40.717119, - 73.99859 ], [ 40.718164, - 73.997936 ], [ 40.718794, - 73.99756 ], [ 40.719331, - 73.997302 ], [ 40.720506, - 73.996836 ] ], every: 7.5, slant: 0, high: 6.9, bulbs: true },
	{ id: 'mulberry-tinsel', name: 'Little Italy', along: [ [ 40.71725, - 73.99851 ], [ 40.718164, - 73.997936 ], [ 40.718794, - 73.99756 ], [ 40.719331, - 73.997302 ], [ 40.720506, - 73.996836 ] ], every: 27, slant: 0, high: 5.3, tinsel: true },
	{ id: 'stone-street-lights', name: 'Stone Street', along: [ [ 40.704314, - 74.01037 ], [ 40.704355, - 74.010306 ], [ 40.704786, - 74.009742 ] ], every: 3.4, slant: 1.6, high: 5.9, bulbs: true },
];

// Signs across a street: `at` its middle, `heading` the way a driver looks who reads it.
export const SIGNS = [
	{ id: 'little-italy-canal', at: [ 40.71725, - 73.99851 ], heading: 25.4, high: 6.3 },
	{ id: 'little-italy-broome', at: [ 40.720415, - 73.996872 ], heading: 196.7, high: 6.3 },
];

const R = 111194.93;
const metres = origin => { const across = R * Math.cos( origin[ 0 ] * Math.PI / 180 ); return ( [ lat, lon ] ) => [ ( lon - origin[ 1 ] ) * across, ( lat - origin[ 0 ] ) * R ]; };

/** How far a wall is from ( e, n ) going ( de, dn ), m, or null past `most`. built( e, n ): whether a spot's in a building. */
export function wallFrom( e, n, de, dn, built, most = 13 ) {

	if ( built( e, n ) ) return null;
	for ( let d = 2; d <= most; d += 0.5 ) if ( built( e + de * d, n + dn * d ) ) {

		for ( let back = 0.1; back < 0.55; back += 0.1 ) if ( ! built( e + de * ( d - back ), n + dn * ( d - back ) ) ) return d - back;
		return d;

	}

	return null;

}

/** A street's strings within `reach` m of the origin: [ { a: [ e, n ], b: [ e, n ], k } ], each end at a wall. */
export function spansOf( street, origin, reach, built, now ) {

	if ( ! upNow( street, now ) ) return [];
	const line = street.along.map( metres( origin ) ), spans = [];
	let left = street.every / 2, k = 0;
	for ( let i = 1; i < line.length; i ++ ) {

		const [ [ e0, n0 ], [ e1, n1 ] ] = [ line[ i - 1 ], line[ i ] ], long = Math.hypot( e1 - e0, n1 - n0 ), ue = ( e1 - e0 ) / long, un = ( n1 - n0 ) / long;
		for ( ; left <= long; left += street.every, k ++ ) {

			const ends = [ 1, - 1 ].map( side => {

				const d = left + ( street.slant ?? 0 ) / 2 * side * ( k % 2 ? 1 : - 1 ), e = e0 + ue * d, n = n0 + un * d, w = Math.max( Math.abs( e ), Math.abs( n ) ) > reach ? null : wallFrom( e, n, un * side, - ue * side, built );
				return w === null ? null : [ e + un * side * w, n - ue * side * w ];

			} );
			if ( ends[ 0 ] && ends[ 1 ] ) spans.push( { a: ends[ 0 ], b: ends[ 1 ], k } );

		}

		left -= long;

	}

	return spans;

}

/** The signs' middles in a place's metres, with the walls each hangs between: { sign, e, n, left, right } (m to each). */
export function signsIn( origin, reach, built ) {

	return SIGNS.flatMap( sign => {

		const [ e, n ] = metres( origin )( sign.at ), h = sign.heading * Math.PI / 180;
		if ( Math.max( Math.abs( e ), Math.abs( n ) ) > reach ) return [];
		// (Where there's a wall on one side only, the nearest spot up or down the street with both.)
		for ( const on of [ 0, 3, - 3, 6, - 6, 10, - 10, 15, - 15, 20, - 20 ] ) {

			const x = e + Math.sin( h ) * on, y = n + Math.cos( h ) * on, right = wallFrom( x, y, Math.cos( h ), - Math.sin( h ), built ), left = wallFrom( x, y, - Math.cos( h ), Math.sin( h ), built );
			if ( right && left ) return [ { sign, e: x, n: y, left, right } ];

		}

		return [];

	} );

}

/** Whether a place has any of it. */
export const strungNear = ( origin, reach ) => STREETS.some( ( { along } ) => along.some( p => Math.max( ...metres( origin )( p ).map( Math.abs ) ) < reach ) );
