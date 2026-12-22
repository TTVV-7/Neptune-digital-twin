import { box, loft } from '../shape.mjs';

// The Chrysler Building: a pale brick shaft with dark bands round its corners and upright strips in the
// middle of each side, steel eagles at the corners of the 61st floor, and the crown: seven steel arches, each
// smaller and higher than the last on all four sides, full of three-cornered windows, up to a needle.
const X = 5.2, Z = 3.75;	// (The tower's own middle.)
const white = '#e4dfd3', steel = { finish: 'metal', wall: '#d2d7da' }, lamp = { finish: 'glow', wall: '#5e574a' };
const brick = { style: 'rockefeller', wall: white, glass: 'smoke', floor: 3.5, bay: 3.9 };
const strips = { style: 'piers_glass', wall: '#efebe1', glass: 'smoke', floor: 3.5, bay: 3.15 };
const bands = { style: 'ribbon', wall: '#dcd7cb', glass: 'black', floor: 3.5, bay: 4.1 };
const mid = ( lx, lz ) => box( X - lx, Z - lz, X + lx, Z + lz );

// An arch right through the tower, both ways: `long` half its length, `half` half its width, straight up to where it
// springs and round to its top. n: slices of the round.
const width = ( half, top, rise, y ) => half * Math.sqrt( Math.max( 0.0004, 1 - Math.max( 0, ( y - top + rise ) / rise ) ** 2 ) );
const arches = ( longX, longZ, half, from, top, rise, n, look ) => {

	const heights = [ from, ...Array.from( { length: n + 1 }, ( _, i ) => top - rise + rise * Math.sin( i / n * Math.PI / 2 ) ) ];
	const steps = heights.map( y => [ width( half, top, rise, y ), y ] );
	return [ ...loft( steps.map( ( [ w, y ] ) => [ mid( longX, w ), y ] ), look ), ...loft( steps.map( ( [ w, y ] ) => [ mid( w, longZ ), y ] ), look ) ];

};

// The steel arches: half the length, half the width, the foot, the top, the rise of the round, slices, windows on each side.
const tiers = [
	[ 11.5, 10.9, 218, 235.5, 11, 5, 7 ],
	[ 10.3, 9.8, 224, 243.5, 10.5, 5, 7 ],
	[ 9, 8.5, 232, 251.5, 9.8, 4, 5 ],
	[ 7.4, 7, 241, 259.5, 9, 4, 5 ],
	[ 5.7, 5.4, 250, 267, 8.4, 4, 3 ],
	[ 4, 3.7, 259, 274, 7.6, 3, 1 ],
];
// Each arch's windows: in the crescent between it and the arch in front, fanned out.
const four = [ ( a, b ) => [ X + a, Z + b ], ( a, b ) => [ X - b, Z + a ], ( a, b ) => [ X - a, Z - b ], ( a, b ) => [ X + b, Z - a ] ];
const fans = tiers.flatMap( ( [ long, half, , top, rise, , n ], k ) => {

	const [ low, lowTop, lowRise ] = k ? [ tiers[ k - 1 ][ 1 ], tiers[ k - 1 ][ 3 ], tiers[ k - 1 ][ 4 ] ] : [ 7.9, 229, 7.9 ];
	return Array.from( { length: n }, ( _, i ) => {

		const a = n === 1 ? 0 : ( i / ( n - 1 ) * 2 - 1 ) * ( k ? 0.92 : 1.05 ), s = Math.sin( a ), c = Math.cos( a );
		const z0 = low * s, y0 = lowTop - lowRise + lowRise * c, z1 = half * s, y1 = top - rise + rise * c;
		const foot = y0 + ( y1 - y0 ) * 0.12, tip = y0 + ( y1 - y0 ) * 0.86, at = z0 + ( z1 - z0 ) * 0.2, to = z1 * 1.02, w = 1.3 - k * 0.08;
		return four.map( put => ( { ring: [ put( long + 0.3, at - w ), put( long + 0.3, at + w ), put( long - 0.8, at ) ], y: [ foot, tip ], top: [ put( long + 0.3, to ), put( long + 0.3, to ), put( long + 0.3, to ) ], ...lamp } ) );

	} ).flat();

} );

// Something sticking out from a corner: an eagle's head (61st floor), a winged cap (31st).
const beak = ( [ x, z ], turn, long, wide, y0, y1 ) => {

	const c = Math.cos( turn ), s = Math.sin( turn ), put = ( a, b ) => [ x + a * c - b * s, z + a * s + b * c ];
	return { ring: [ put( - 1, - wide ), put( long * 0.72, - wide * 0.45 ), put( long * 0.72, wide * 0.45 ), put( - 1, wide ) ], y: [ y0, y1 ], top: [ put( - 1, - wide * 0.8 ), put( long, - wide * 0.3 ), put( long, wide * 0.3 ), put( - 1, wide * 0.8 ) ], ...steel };

};
const corners = ( lx, lz ) => [ [ 1, 1 ], [ - 1, 1 ], [ - 1, - 1 ], [ 1, - 1 ] ].map( ( [ a, b ] ) => [ [ X + a * lx, Z + b * lz ], Math.atan2( b, a ) ] );

const foot = [ [ - 8.5, - 28.2 ], [ 35.8, - 28.5 ], [ 35.8, 35.6 ], [ 26.9, 35.4 ], [ - 1.3, 27.3 ], [ - 27.2, 23.6 ], [ - 27, - 28.2 ] ];
export default {
	id: 'chrysler', at: [ 40.751577, - 73.975402 ], heading: 29.1, pieces: [
		// The foot: dark granite round the shops, then the two wings either side of a court.
		{ ring: foot, y: [ 0, 7 ], style: 'piers_glass', wall: '#45474b', glass: 'smoke', floor: 7, bay: 4.6 },
		{ ring: foot, y: [ 7, 14 ], ...brick },
		{ ring: [ [ - 27, - 28.2 ], [ - 8.5, - 28.2 ], [ - 8.4, 26 ], [ - 27.2, 23.6 ] ], y: [ 14, 49 ], ...brick },
		{ ring: [ [ 17.2, - 28.5 ], [ 35.8, - 28.5 ], [ 35.8, 35.6 ], [ 26.9, 35.4 ], [ 17.1, 32.6 ] ], y: [ 14, 49 ], ...brick },
		{ ring: box( - 21, - 22.5, - 8.3, 24.8 ), y: [ 49, 70 ], ...brick },
		{ ring: box( 17.3, - 22.8, 30.1, 29.5 ), y: [ 49, 70 ], ...brick },
		{ ring: box( - 18.2, - 19.6, - 8.2, 23.4 ), y: [ 70, 80.5 ], ...brick },
		{ ring: box( 17.4, - 19.8, 27.4, 26.9 ), y: [ 70, 80.5 ], ...brick },
		{ ring: box( - 15.2, - 10.5, 24.5, 18.1 ), y: [ 14, 91 ], ...brick },
		// The way in from Lexington Avenue: a tall dark portal, narrower at the top.
		{ ring: box( - 1.2, - 28.9, 10, - 27.6 ), y: [ 0, 12.5 ], top: [ [ 1.4, - 28.9 ], [ 7.4, - 28.9 ], [ 7.4, - 27.6 ], [ 1.4, - 27.6 ] ], finish: 'stone', wall: '#2f3135' },
		{ ring: box( 0.6, - 29.2, 8.2, - 28 ), y: [ 0, 10 ], top: [ [ 2.4, - 29.2 ], [ 6.4, - 29.2 ], [ 6.4, - 28 ], [ 2.4, - 28 ] ], style: 'glass_fins', wall: '#a89a78', glass: 'gold', floor: 3.4, bay: 1.6 },
		// The shaft: banded corners, and the middle of each side standing out a little and higher.
		{ ring: mid( 17.6, 14.3 ), y: [ 91, 185.5 ], ...bands },
		{ ring: mid( 13.6, 12.2 ), y: [ 185.5, 199.5 ], ...bands },
		{ ring: mid( 18, 9.5 ), y: [ 91, 199.5 ], ...strips },
		{ ring: mid( 9.6, 14.8 ), y: [ 91, 199.5 ], ...strips },
		{ ring: mid( 11.1, 11 ), y: [ 199.5, 220.5 ], style: 'granite', wall: '#cfcdc6', glass: 'smoke', floor: 3.5, bay: 2.7 },
		// The brick bay on each side, round at the top in a steel frame.
		...arches( 15, 14.6, 6.5, 199.5, 227, 6.5, 4, strips ),
		...arches( 14.2, 13.8, 7.9, 199.5, 229, 7.9, 4, steel ),
		...tiers.flatMap( ( [ long, half, from, top, rise, n ] ) => arches( long, long, half, from, top, rise, n, steel ) ),
		...fans,
		// The needle.
		...loft( [ [ mid( 2.6, 2.6 ), 270 ], [ mid( 1.5, 1.5 ), 277 ], [ mid( 0.8, 0.8 ), 285 ], [ mid( 0.42, 0.42 ), 298 ], [ mid( 0.06, 0.06 ), 319 ] ], steel ),
		// Eight eagles at the 61st floor; a winged cap at each corner of the 31st.
		...corners( 18, 9.5 ).map( ( [ q, turn ] ) => beak( q, Math.sign( turn ) * ( Math.abs( turn ) > 1.6 ? 2.6 : 0.55 ), 3.8, 1.1, 197.6, 199.9 ) ),
		...corners( 9.6, 14.8 ).map( ( [ q, turn ] ) => beak( q, Math.sign( turn ) * ( Math.abs( turn ) > 1.6 ? 2.05 : 1.1 ), 3.8, 1.1, 197.6, 199.9 ) ),
		...corners( 19.6, 14.1 ).map( ( [ q, turn ] ) => beak( q, turn, 3.6, 2.2, 88.6, 91.4 ) ),
	],
};
