import { loft, round } from '../shape.mjs';

// The Alexander Hamilton Custom House: a grey granite palace on Bowling Green, a rough stone foot, a ring of
// great columns three floors high, a heavy cornice, an attic and a slate mansard; steps up to the middle of its
// front and four groups of marble figures beside them.
const out = [ [ - 22.4, - 48.6 ], [ 37, - 40.2 ], [ 37, - 23.9 ], [ 35.6, - 23.7 ], [ 35.6, 35.1 ], [ 36.9, 35.3 ], [ 36.8, 50.3 ], [ 10.9, 46.7 ], [ 11.3, 43.1 ], [ - 23.5, 37.9 ], [ - 24.5, 41.4 ], [ - 47.7, 37.6 ], [ - 44, 23.4 ], [ - 43.2, 23.5 ], [ - 27.6, - 32.4 ], [ - 28.4, - 33 ], [ - 24.4, - 47.4 ] ];
// The whole block without its small steps, for the floors above; drawn in d metres from every side.
const plain = [ [ - 23.6, - 48 ], [ 36.2, - 39.8 ], [ 36.2, 48.4 ], [ - 46.6, 37 ] ];
const pull = ( ring, d ) => ring.map( ( q, i ) => {

	const n = ring.length, side = ( [ ax, az ], [ bx, bz ] ) => { const l = Math.hypot( bx - ax, bz - az ); return [ - ( bz - az ) / l, ( bx - ax ) / l ]; };
	const a = side( ring[ ( i + n - 1 ) % n ], q ), b = side( q, ring[ ( i + 1 ) % n ] ), k = d / ( 1 + a[ 0 ] * b[ 0 ] + a[ 1 ] * b[ 1 ] );
	return [ q[ 0 ] + ( a[ 0 ] + b[ 0 ] ) * k, q[ 1 ] + ( a[ 1 ] + b[ 1 ] ) * k ];

} );
const granite = { finish: 'stone', wall: '#cfcabc' }, wall = { style: 'civic', wall: '#cbc5b6', bay: 4.7 }, slate = { finish: 'ribs', wall: '#7b8587' };
// u: metres along the front from its middle, v: out from it toward Bowling Green.
const P = ( u, v ) => [ 6.3 + u * 0.9907 + v * 0.136, - 43.9 + u * 0.136 - v * 0.9907 ];
const quad = ( u0, v0, u1, v1 ) => [ P( u0, v0 ), P( u1, v0 ), P( u1, v1 ), P( u0, v1 ) ];
const column = ( c, n = 8 ) => loft( [ [ round( ...c, 0.85, 0.85, n ), 7 ], [ round( ...c, 0.68, 0.68, n ), 19.4 ], [ round( ...c, 1.05, 1.05, n ), 20.8 ] ], granite );
const along = ( [ ax, az ], [ bx, bz ], n ) => Array.from( { length: n }, ( _, i ) => { const t = ( i + 0.5 ) / n; return [ ax + ( bx - ax ) * t, az + ( bz - az ) * t ]; } );
export default {
	id: 'custom-house', at: [ 40.70406, - 74.013748 ], heading: 82.9, pieces: [
		{ ring: out, y: [ 0, 7 ], style: 'granite', wall: '#beb8aa', floor: 7, bay: 4.7 },
		{ ring: pull( plain, 2 ), y: [ 7, 21 ], ...wall, floor: 4.7 },
		// Columns: in pairs on the front, a row on the two long sides.
		...[ - 26, - 23.4, - 16.6, - 14, - 7.2, - 4.6, 4.6, 7.2, 14, 16.6, 23.4, 26 ].flatMap( u => column( P( u, - 1.5 ) ) ),
		...along( [ 34.7, - 36 ], [ 34.7, 44 ], 9 ).flatMap( c => column( c, 6 ) ),
		...along( [ - 23.9, - 42 ], [ - 43.4, 32 ], 9 ).flatMap( c => column( c, 6 ) ),
		{ ring: pull( plain, 0.4 ), y: [ 20.8, 23.4 ], ...granite },
		{ ring: pull( plain, - 0.4 ), y: [ 23.4, 24.2 ], ...granite },
		{ ring: pull( plain, 1.6 ), y: [ 24.2, 28.4 ], ...wall, floor: 4.2 },
		{ ring: pull( plain, 1.1 ), y: [ 28.4, 29 ], ...granite },
		{ ring: pull( plain, 1.7 ), y: [ 29, 34 ], top: pull( plain, 5 ), ...slate },
		// Dormers in the front's roof.
		...[ - 20, - 10, 0, 10, 20 ].map( u => ( { ring: quad( u - 1.3, - 6, u + 1.3, - 2.2 ), y: [ 29, 32.6 ], style: 'civic', wall: '#cbc5b6', floor: 3.6, bay: 2.6 } ) ),
		// The arched doorway, the steps and the four groups of figures.
		{ ring: quad( - 5, - 2, 5, 1.2 ), y: [ 0, 8.4 ], style: 'gothic', wall: '#c8c2b4', floor: 8.4, bay: 10 },
		...[ 0, 1, 2, 3 ].map( i => ( { ring: quad( - 8, 1.2 + i * 1.1, 8, 2.3 + i * 1.1 ), y: [ 0, 2.4 - i * 0.6 ], ...granite } ) ),
		...[ - 23, - 11, 11, 23 ].flatMap( u => [ { ring: quad( u - 2, - 0.6, u + 2, 3.6 ), y: [ 0, 2.6 ], ...granite }, ...loft( [ [ 1.7, 1.5, 2.6 ], [ 1.4, 1.2, 4.2 ], [ 0.7, 0.6, 4.9 ], [ 0.75, 0.55, 6 ], [ 0.25, 0.25, 6.3 ], [ 0.3, 0.3, 6.9 ] ].map( ( [ ru, rv, y ] ) => [ round( ...P( u, 1.5 ), ru, rv, 6 ), y ] ), { finish: 'stone', wall: '#e0dccf' } ) ] ),
	],
};
