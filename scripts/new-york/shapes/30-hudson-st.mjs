import { box } from '../shape.mjs';

// 30 Hudson Street, Jersey City: a smooth tower of silver-blue glass with bowed sides, drawing in three times near its top,
// over a lower wing on the land side.
const glass = { style: 'glass_fins', wall: '#d3dade', glass: 'sky', floor: 4.2, bay: 3 };
const full = [ [ 25, - 29 ], [ 29.6, - 6.3 ], [ 30.1, 3.3 ], [ 26.7, 26.6 ], [ 19.2, 29 ], [ - 2.2, 29.9 ], [ - 17.9, 28.9 ], [ - 25, 26.7 ], [ - 29.7, 3.6 ], [ - 30.2, - 5.9 ], [ - 27.1, - 29.2 ], [ - 19.2, - 31.7 ], [ 1.7, - 32.5 ], [ 17.8, - 31.5 ] ];
const at = k => full.map( ( [ x, z ] ) => [ x * k, - 1.3 + ( z + 1.3 ) * k ] );
export default {
	id: '30-hudson-st', at: [ 40.713013, - 74.033773 ], heading: 8.2, pieces: [
		{ ring: box( - 28.9, - 66.6, 30.5, - 20 ), y: [ 0, 56 ], ...glass, wall: '#cfd5d6', glass: 'silver' },
		{ ring: full, y: [ 0, 145 ], ...glass },
		{ ring: at( 0.965 ), y: [ 145, 180 ], ...glass },
		{ ring: at( 0.93 ), y: [ 180, 210 ], ...glass },
		{ ring: at( 0.88 ), y: [ 210, 238 ], ...glass },
	],
};
