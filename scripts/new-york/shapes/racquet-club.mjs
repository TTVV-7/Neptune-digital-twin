import { box, loft } from '../shape.mjs';

// The Racquet and Tennis Club (370 Park Avenue): a brown stone and brick palace like Florence's, big arches along the
// street, a loggia of three arches in the middle, blank arches over it and a deep cornice.
const stone = { finish: 'stone', wall: '#b9a78e' }, brick = '#a98a70', dark = { finish: 'stone', wall: '#3b322b' };
const S = - 16.2, N = 45.9, W = - 15.4, E = 15.5, mid = ( S + N ) / 2;
// Half a round arch: a pier `edge` wide that leans in to the middle.
const half = ( x, side, r, edge, from, spring ) => loft( [ [ from, r ], [ spring, r ], [ spring + r * 0.6, r * 0.8 ], [ spring + r * 0.92, r * 0.4 ], [ spring + r, 0.01 ] ].map( ( [ y, w ] ) => { const a = x + side * w, b = x + side * edge; return [ box( Math.min( a, b ), E, Math.max( a, b ), E + 0.45 ), y ]; } ), stone );
export default {
	id: 'racquet-club', at: [ 40.758786, - 73.973299 ], heading: 29, pieces: [
		{ ring: box( S - 0.4, W - 0.4, N + 0.4, E + 0.6 ), y: [ 0, 0.4 ], ...stone },
		{ ring: box( S, W, N, E ), y: [ 0, 9 ], style: 'gothic', wall: '#b9a78e', glass: 'smoke', floor: 9, bay: 5.6 },
		{ ring: box( S + 0.3, W + 0.3, N - 0.3, E - 0.3 ), y: [ 9, 33 ], style: 'civic', wall: brick, glass: 'smoke', floor: 6, bay: 5.6 },
		{ ring: box( S - 0.4, W - 0.4, N + 0.4, E + 0.4 ), y: [ 9, 9.9 ], ...stone },
		// The loggia.
		{ ring: box( mid - 9.2, E - 0.4, mid + 9.2, E + 0.12 ), y: [ 10, 19 ], ...dark },
		...[ - 6, 0, 6 ].flatMap( x => [ ...half( mid + x, - 1, 2.3, 3.0, 10, 15.4 ), ...half( mid + x, 1, 2.3, 3.0, 10, 15.4 ) ] ),
		{ ring: box( mid - 9.4, E - 0.3, mid + 9.4, E + 0.6 ), y: [ 17.7, 19.3 ], ...stone },
		{ ring: box( S - 0.1, W - 0.1, N + 0.1, E + 0.1 ), y: [ 26, 26.8 ], ...stone },
		// The cornice and the wall round the roof, and the courts' roofs.
		{ ring: box( S - 0.4, W - 0.4, N + 0.4, E + 0.4 ), y: [ 33, 34.4 ], top: box( S - 1.6, W - 1.6, N + 1.6, E + 1.6 ), ...stone },
		{ ring: box( S + 0.2, W + 0.2, N - 0.2, E - 0.2 ), y: [ 34.4, 36 ], ...stone },
		{ ring: box( - 14.6, - 13, 19, 13.4 ), y: [ 36, 40 ], top: box( - 12, - 1, 16, 1.4 ), finish: 'ribs', wall: '#7c8480' },
		{ ring: box( 26.3, - 4.8, 43.2, 13 ), y: [ 36, 39.4 ], top: box( 29, 3.6, 41, 4.6 ), finish: 'ribs', wall: '#7c8480' },
	],
};
