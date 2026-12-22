import { box, cut, dome, move, round, shrink, spire } from '../shape.mjs';

// Brookfield Place on the Hudson: four towers of pinkish grey granite whose windows grow with every setback until
// the top is nearly all glass, each with its own green copper roof (a pyramid, a dome, a stepped pyramid and a
// pyramid with its point cut off), two eight-sided gatehouses, and the glass vaults of the Winter Garden.
const granite = '#b9a596', green = '#79a595';
const low = { style: 'granite', wall: granite, glass: 'smoke', floor: 4, bay: 3 }, mid = { style: 'eggcrate', wall: granite, glass: 'smoke', floor: 4, bay: 3 };
const high = { style: 'glass_blue', wall: '#a7a09a', glass: 'grey', floor: 4, bay: 3 }, copper = { finish: 'ribs', wall: green };
const turn = ( ring, deg, [ cx, cz ] ) => { const a = deg * Math.PI / 180; return ring.map( ( [ x, z ] ) => [ cx + ( x - cx ) * Math.cos( a ) - ( z - cz ) * Math.sin( a ), cz + ( x - cx ) * Math.sin( a ) + ( z - cz ) * Math.cos( a ) ] ); };
const gatehouse = ( x, z, r ) => [ { ring: round( x, z, r, r, 8 ), y: [ 0, 40 ], ...low }, { ring: round( x, z, r * 0.94, r * 0.94, 8 ), y: [ 40, 42 ], ...copper }, ...dome( round( x, z, r * 0.88, r * 0.88, 16 ), 42, 8.5, copper, 3 ) ];

const vesey200 = {
	id: '200-vesey', at: [ 40.71357, - 74.014809 ], heading: 28.6, pieces: [
		{ ring: [ [ 40.4, - 37.8 ], [ 39.6, - 1.9 ], [ 38.4, 26.2 ], [ 10.8, 33 ], [ - 9, 41 ], [ - 15, 37 ], [ - 18, 30 ], [ - 37.6, 34 ], [ - 45.2, 29.5 ], [ - 47.2, 3.3 ], [ - 41.2, - 10 ], [ - 41, - 38 ] ], y: [ 0, 18 ], ...low },
		{ ring: [ [ 40, - 37.4 ], [ 38, 25.8 ], [ - 36, 28 ], [ - 36, - 20 ], [ 0, - 37.4 ] ], y: [ 18, 40 ], ...low },
		{ ring: [ [ 30.2, - 36.5 ], [ 30.3, 26.5 ], [ - 36, 26.5 ], [ - 36.2, - 10.5 ], [ - 9, - 36.5 ] ], y: [ 40, 100 ], ...mid },
		{ ring: box( - 32.2, - 34.2, 26.3, 22.4 ), y: [ 18, 181 ], ...mid },
		{ ring: cut( - 31.9, - 33.9, 26, 22.1, 8.4 ), y: [ 181, 190 ], ...high },
		{ ring: box( - 29.2, - 29.6, 22.3, 19 ), y: [ 181, 198 ], ...high },
		spire( box( - 27, - 27.6, 20.4, 17 ), 198, 225.4, copper ),
	],
};

const c225 = [ 1.4, - 6.6 ];
const liberty225 = {
	id: '225-liberty', at: [ 40.712469, - 74.015354 ], heading: 29.9, pieces: [
		{ ring: [ [ 38.9, - 63.5 ], [ 38.9, 5.3 ], [ 42.8, 4.1 ], [ 49.8, 8.9 ], [ 50.3, 18 ], [ 45.9, 24.8 ], [ 26.6, 29.5 ], [ 23, 42 ], [ 5, 47 ], [ - 20, 49 ], [ - 20.5, 56.2 ], [ - 56, 64 ], [ - 61.7, 24.5 ], [ - 32.3, 17.6 ], [ - 40.8, 0 ], [ - 45, - 33.5 ], [ - 17, - 41.2 ], [ - 16.9, - 62.7 ] ], y: [ 0, 18 ], ...low },
		{ ring: [ [ 25.8, - 49 ], [ 38.5, 5.3 ], [ 45.5, 24.4 ], [ 22.6, 41 ], [ - 19, 48.4 ], [ - 20.8, 55.8 ], [ - 55, 63 ], [ - 60.6, 30.4 ], [ - 31.8, 22.9 ], [ - 44.5, - 33.2 ] ], y: [ 18, 40 ], ...low },
		{ ring: [ [ 29.3, - 34 ], [ 41.7, 16.7 ], [ - 26.6, 33 ], [ - 42.4, - 32.5 ], [ 10.8, - 45.3 ] ], y: [ 40, 60 ], ...mid },
		{ ring: [ [ 34, - 14.9 ], [ 41.7, 16.7 ], [ - 26.6, 33 ], [ - 42.4, - 32.5 ], [ - 8.6, - 41 ] ].map( q => shrink( [ q ], 0.996, c225 )[ 0 ] ), y: [ 60, 100 ], ...mid },
		{ ring: [ [ 22.1, - 42.9 ], [ 35.5, 13 ], [ - 22.6, 27.1 ], [ - 36.3, - 29.2 ] ], y: [ 40, 158 ], ...mid },
		{ ring: turn( cut( c225[ 0 ] - 29.5, c225[ 1 ] - 28.4, c225[ 0 ] + 29.5, c225[ 1 ] + 28.4, 7 ), - 13.3, c225 ), y: [ 158, 171 ], ...high },
		{ ring: turn( box( c225[ 0 ] - 25.8, c225[ 1 ] - 24.6, c225[ 0 ] + 25.8, c225[ 1 ] + 24.6 ), - 13.3, c225 ), y: [ 158, 182 ], ...high },
		...dome( round( ...c225, 23, 23, 24 ), 182, 15, copper, 4 ),
		...gatehouse( - 67.6, 58.7, 17.5 ),
	],
};

const steps250 = [ [ 24, 140, 143.5 ], [ 21.4, 143.5, 147 ], [ 18.6, 147, 150.5 ], [ 15.6, 150.5, 154 ], [ 12.4, 154, 157.5 ] ];
const vesey250 = {
	id: '250-vesey', at: [ 40.714092, - 74.015976 ], heading: 28.6, pieces: [
		{ ring: [ [ 42, - 41.4 ], [ 40.3, 2.7 ], [ 38.9, 31.2 ], [ 25, 42.5 ], [ 24.3, 66.6 ], [ 13.8, 75.9 ], [ - 8.8, 75.9 ], [ - 43.5, 12.4 ], [ - 43, - 41.5 ] ], y: [ 0, 18 ], ...low },
		{ ring: [ [ 41.6, - 41 ], [ 38.5, 30.8 ], [ 27.5, 39.2 ], [ 15.8, 34.2 ], [ 15.8, 28 ], [ - 35, 20 ], [ - 35.2, - 12.8 ], [ - 42.6, - 12.8 ], [ - 42.6, - 41 ] ], y: [ 18, 40 ], ...low },
		{ ring: [ [ 28.5, - 35.3 ], [ 28.2, 28.2 ], [ - 10.2, 28.2 ], [ - 34.9, 0.5 ], [ - 34.7, - 35.5 ] ], y: [ 40, 100 ], ...mid },
		{ ring: box( - 31.5, - 32, 25, 24.8 ), y: [ 18, 124 ], ...mid },
		{ ring: cut( - 31.2, - 31.7, 24.7, 24.5, 8.6 ), y: [ 124, 133 ], ...high },
		{ ring: box( - 27.2, - 27.4, 20.3, 20.3 ), y: [ 124, 140 ], ...high },
		...steps250.map( ( [ r, a, b ] ) => ( { ring: move( box( - r, - r, r, r ), - 3.4, - 3.5 ), y: [ a, b ], ...copper } ) ),
	],
};

const liberty200 = {
	id: '200-liberty', at: [ 40.710472, - 74.015612 ], heading: 16.2, pieces: [
		{ ring: [ [ - 48.5, - 27.3 ], [ - 22, - 27.4 ], [ - 22, 25.6 ], [ - 48.8, 25.5 ], [ - 46.5, 10.3 ], [ - 46.5, - 12.3 ] ], y: [ 0, 8 ], ...low },
		{ ring: [ [ 39.2, - 31.6 ], [ 39.1, - 20.8 ], [ 58, - 20 ], [ 56.9, 6.6 ], [ 53.1, 19.5 ], [ 39, 19.4 ], [ 39.2, 30.1 ], [ - 22.4, 30.1 ], [ - 22.1, - 31.6 ] ], y: [ 0, 40 ], ...low },
		{ ring: box( - 20.1, - 28.6, 36.2, 26.4 ), y: [ 40, 52 ], ...mid },
		{ ring: [ [ 36.1, - 28.6 ], [ 36.1, 6.4 ], [ 16.5, 26.4 ], [ - 20, 26.4 ], [ - 20, - 28.6 ] ].map( q => shrink( [ q ], 0.996, [ 8, - 1 ] )[ 0 ] ), y: [ 52, 100 ], ...mid },
		{ ring: box( - 15, - 23.8, 31.6, 21.6 ), y: [ 40, 147 ], ...mid },
		{ ring: cut( - 14.7, - 23.5, 31.3, 21.3, 5.5 ), y: [ 147, 155 ], ...high },
		{ ring: box( - 11.7, - 20.3, 28.4, 18.2 ), y: [ 147, 162 ], ...high },
		{ ring: box( - 10.4, - 19, 27.1, 16.9 ), y: [ 162, 176 ], top: box( - 0.9, - 9.6, 17.2, 7.4 ), ...copper },
		...gatehouse( 69.3, - 11, 17 ),
	],
};

// The Winter Garden: barrel vaults one behind the other, the biggest in the middle. Each is stood up in layers.
const vault = ( z0, z1, x0, x1, top, look ) => {

	const n = 5, m = ( x0 + x1 ) / 2, r = ( x1 - x0 ) / 2, half = i => Math.max( 0.6, r * Math.cos( i / n * Math.PI / 2 ) ), up = i => top - r + r * Math.sin( i / n * Math.PI / 2 );
	return [ { ring: box( x0, z0, x1, z1 ), y: [ 0, top - r ], ...look }, ...Array.from( { length: n }, ( _, i ) => ( { ring: box( m - half( i ), z0, m + half( i ), z1 ), y: [ up( i ), up( i + 1 ) ], top: box( m - half( i + 1 ), z0, m + half( i + 1 ), z1 ), ...look } ) ) ];

};
const pane = { style: 'glass_blue', wall: '#cdd6d2', glass: 'grey', floor: 3, bay: 3 };
const garden = {
	id: 'winter-garden', at: [ 40.713133, - 74.015395 ], heading: 29.9, over: [ [ - 1.5, - 20 ], [ - 2, - 8 ], [ - 2, 6 ], [ - 2, 15 ], [ - 1.4, 26 ] ], pieces: [
		{ ring: [ [ 24.4, - 22 ], [ 25.3, 9.2 ], [ 22.7, 22.8 ], [ 22.2, 49.1 ], [ - 11.9, 57.5 ], [ - 19.5, 43.9 ], [ - 23.4, 45.1 ], [ - 23.4, - 22 ] ], y: [ 0, 14 ], ...low },
		...vault( - 23.9, - 15.6, - 17.5, 14.3, 35, pane ), ...vault( - 16, - 0.8, - 20.7, 16.9, 40, pane ), ...vault( - 1.2, 13.2, - 18.4, 13.7, 36, pane ), ...vault( 12.8, 24, - 14.6, 10.8, 31, pane ),
		...dome( round( - 1.5, 25, 9.8, 9.8, 12 ), 14, 13, pane, 3 ),
	],
};
export default [ vesey200, liberty225, vesey250, liberty200, garden ];
