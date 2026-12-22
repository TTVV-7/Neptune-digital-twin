import { box } from '../shape.mjs';

// 432 Park Avenue: a very thin square tower, a plain grid of white concrete with six square windows to a side,
// two floors left open to the wind after every twelve.
const F = 426 / 90, grid = { style: 'eggcrate', wall: '#ece8df', glass: 'smoke', floor: F, bay: 4.74 };
const ring = box( - 21.9, - 9.5, 6.5, 19 ), drums = [ 20, 34, 48, 62, 76, 90 ];
export default {
	id: '432-park-avenue', at: [ 40.761697, - 73.971849 ], heading: 28.4, pieces: [
		...drums.flatMap( ( n, i ) => [
			{ ring, top: ring, y: [ i ? drums[ i - 1 ] * F : 0, i < 5 ? ( n - 2 ) * F : 426 ], ...grid },
			...i < 5 ? [ { ring, top: ring, y: [ ( n - 2 ) * F, n * F ], ...grid, glass: 'black', wall: '#d8d5ce' } ] : [],
		] ),
		{ ring: [ [ 6.5, - 9.5 ], [ - 21.8, - 9.5 ], [ - 21.8, - 18.9 ], [ 21.7, - 18.9 ], [ 21.4, 19 ], [ 6.5, 19 ] ], y: [ 0, 28.4 ], ...grid },
	],
};
