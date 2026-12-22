import { box, loft, round } from '../shape.mjs';

// The New York Public Library: a long low palace of white marble on Fifth Avenue. Three deep arches between pairs of
// tall columns in the middle of the front, columns all along the wings, a pointed gable at each end, broad steps with
// two lions, and the tall windows of the reading room across the back, over the park.
const marble = '#ddd8ca', stone = { finish: 'stone', wall: marble }, warm = { finish: 'stone', wall: '#d2ccbc' }, roof = { finish: 'ribs', wall: '#8b9a92' };
const walls = { style: 'civic', wall: marble, glass: 'smoke', floor: 6.8, bay: 5.3 };
const F = 38.7;	// (The front, on the avenue: z to the east.)
const M = 7.9;	// (The front's middle, along the avenue.)
const arch = ( x, half, from, top, out, n, look ) => loft( [ [ half, from ], ...Array.from( { length: n + 1 }, ( _, i ) => [ half * Math.max( 0.03, Math.cos( i / n * Math.PI / 2 ) ), top - half + half * Math.sin( i / n * Math.PI / 2 ) ] ) ].map( ( [ w, y ] ) => [ box( x - w, F + 4, x + w, F + out ), y ] ), look );
const column = ( x, z, from, to, r = 0.85, n = 10 ) => ( { ring: round( x, z, r, r, n ), y: [ from, to ], top: round( x, z, r * 0.86, r * 0.86, n ), ...stone } );
export default {
	id: 'ny-public-library', at: [ 40.753142, - 73.982288 ], heading: 28.9, pieces: [
		// The terrace and the steps up to it.
		{ ring: box( - 47.4, - 41, 65.8, 38.6 ), y: [ 0, 1.8 ], ...warm },
		{ ring: box( M - 15, 38, M + 15, 55.5 ), y: [ 0, 0.7 ], ...warm }, { ring: box( M - 14.5, 38, M + 14.5, 53.5 ), y: [ 0.7, 1.3 ], ...warm }, { ring: box( M - 14, 38, M + 14, 51.5 ), y: [ 1.3, 1.9 ], ...warm },
		// (The two lions on their blocks.)
		...[ - 1, 1 ].flatMap( s => [
			{ ring: box( M + s * 17 - 1.5, 49, M + s * 17 + 1.5, 55 ), y: [ 0, 2.6 ], ...stone },
			{ ring: box( M + s * 17 - 0.7, 49.6, M + s * 17 + 0.7, 54.2 ), y: [ 2.6, 4 ], top: box( M + s * 17 - 0.55, 50, M + s * 17 + 0.55, 53.6 ), ...warm },
			{ ring: box( M + s * 17 - 0.75, 52.2, M + s * 17 + 0.75, 53.9 ), y: [ 4, 5.4 ], top: box( M + s * 17 - 0.45, 52.6, M + s * 17 + 0.45, 53.8 ), ...warm },
		] ),
		// The wings round two courts, and the hall between them.
		{ ring: box( 28.6, - 40.5, 65.6, 38.5 ), y: [ 1.8, 22.2 ], ...walls },
		{ ring: box( - 47.3, - 40.7, - 14.6, 38.5 ), y: [ 1.8, 22.2 ], ...walls },
		{ ring: box( - 14.6, - 40.4, 28.6, F ), y: [ 1.8, 22.2 ], ...walls },
		{ ring: box( - 47.9, - 41.3, 66.2, 39.1 ), y: [ 22.2, 23.2 ], ...stone },
		{ ring: box( 27.5, - 38, 64, 37 ), y: [ 23.2, 27 ], top: box( 45, - 22, 47, 21 ), ...roof },
		{ ring: box( - 46, - 38, - 12.5, 37 ), y: [ 23.2, 27 ], top: box( - 30, - 22, - 28, 21 ), ...roof },
		// The reading room at the back: its row of tall arched windows, a long roof.
		{ ring: box( - 41.6, - 42, 55.6, - 10 ), y: [ 1.8, 29.4 ], style: 'gothic', wall: marble, glass: 'smoke', floor: 27.6, bay: 5.4 },
		{ ring: box( - 42.2, - 42.6, 56.2, - 9.4 ), y: [ 29.4, 30.3 ], ...stone },
		{ ring: box( - 41, - 41.2, 55, - 10.8 ), y: [ 30.3, 35.6 ], top: box( - 27, - 27, 41, - 25 ), ...roof },
		{ ring: box( - 8.2, - 10, 22.2, 26.6 ), y: [ 22.2, 27.5 ], ...warm },
		{ ring: box( - 8.2, - 10.2, 22.2, 26.6 ), y: [ 27.5, 33.5 ], top: box( 6.8, - 10.2, 7.2, 26.6 ), ...roof },
		// The portico: a block standing forward, three arches in it, pairs of columns, and the tall attic.
		{ ring: box( M - 14.2, 32, M + 14.2, F + 5.4 ), y: [ 0, 21 ], ...stone },
		...[ - 9, 0, 9 ].flatMap( d => [ ...arch( M + d, 2.9, 1.9, 15.6, 5.65, 4, warm ), ...arch( M + d, 2.35, 1.9, 14.9, 5.9, 4, { finish: 'stone', wall: '#4a463e' } ) ] ),
		...[ - 13, - 4.5, 4.5, 13 ].flatMap( d => [ { ring: box( M + d - 2.1, F + 4, M + d + 2.1, F + 8 ), y: [ 0, 3.4 ], ...stone }, ...[ - 1.05, 1.05 ].map( e => column( M + d + e, F + 6.8, 3.4, 16.6 ) ) ] ),
		{ ring: box( M - 15.4, F + 4, M + 15.4, F + 8 ), y: [ 16.6, 19.6 ], ...stone },
		{ ring: box( M - 15.9, F + 3, M + 15.9, F + 8.6 ), y: [ 19.6, 20.6 ], ...stone },
		{ ring: box( M - 14.4, 30, M + 14.4, F + 6.6 ), y: [ 20.6, 25.4 ], ...stone },
		{ ring: box( M - 14.8, 29.6, M + 14.8, F + 7 ), y: [ 25.4, 26.2 ], ...stone },
		// Columns along the wings, under a band; a gable on columns at each end.
		...[ - 28.5, - 23, - 17.5, - 12, 27.8, 33.3, 38.8, 44.3 ].map( x => column( x, F + 1, 4.4, 18.6, 0.8, 8 ) ),
		...[ [ - 31.5, - 9 ], [ 24.8, 47.3 ] ].flatMap( ( [ a, b ] ) => [ { ring: box( a, 38, b, F + 2.1 ), y: [ 0, 4.4 ], ...stone }, { ring: box( a, 38, b, F + 2 ), y: [ 18.6, 22.1 ], ...stone } ] ),
		...[ - 39.6, 57.4 ].flatMap( x => [
			{ ring: box( x - 6.6, 34, x + 6.6, F + 2 ), y: [ 0, 18.6 ], ...walls },
			...[ - 5.6, - 2.4, 2.4, 5.6 ].map( d => column( x + d, F + 2.7, 4.4, 18.6, 0.75, 8 ) ),
			{ ring: box( x - 6.8, 36, x + 6.8, F + 3.6 ), y: [ 0, 4.4 ], ...stone },
			{ ring: box( x - 7, 34, x + 7, F + 3.8 ), y: [ 18.6, 22 ], ...stone },
			{ ring: box( x - 7.4, 28, x + 7.4, F + 4.2 ), y: [ 22, 25.6 ], top: box( x - 0.1, 28, x + 0.1, F + 4.2 ), ...stone },
		] ),
	],
};
