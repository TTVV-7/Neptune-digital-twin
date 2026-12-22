import { box } from '../shape.mjs';

// 30 Hudson Street, Jersey City: a smooth tower of silver-blue glass with bowed sides, drawing in three times on its way up,
// its top corners clear glass beside a darker core, over a lower wing on the land side.
const glass = { style: 'glass_fins', wall: '#d3dade', glass: 'sky', floor: 4.2, bay: 3 };
const full = [ [ 25, - 29 ], [ 29.6, - 6.3 ], [ 30.1, 3.3 ], [ 26.7, 26.6 ], [ 19.2, 29 ], [ - 2.2, 29.9 ], [ - 17.9, 28.9 ], [ - 25, 26.7 ], [ - 29.7, 3.6 ], [ - 30.2, - 5.9 ], [ - 27.1, - 29.2 ], [ - 19.2, - 31.7 ], [ 1.7, - 32.5 ], [ 17.8, - 31.5 ] ];
const at = k => full.map( ( [ x, z ] ) => [ x * k, - 1.3 + ( z + 1.3 ) * k ] );
export default {
	id: '30-hudson-st', at: [ 40.713013, - 74.033773 ], heading: 8.2, pieces: [
		{ ring: box( - 28.9, - 66.6, 30.5, - 20 ), y: [ 0, 34 ], ...glass, wall: '#cfd5d6', glass: 'silver' },
		{ ring: full, y: [ 0, 147 ], ...glass },
		{ ring: at( 0.95 ), y: [ 147, 176 ], ...glass },
		{ ring: at( 0.89 ), y: [ 176, 210 ], ...glass },
		{ ring: at( 0.8 ), y: [ 210, 238 ], ...glass, wall: '#e2e7e8', glass: 'silver' },
		{ ring: box( - 24.6, - 11, 24.6, 9.5 ), y: [ 210, 237.6 ], ...glass },
		{ ring: box( - 12.5, - 26.9, 12.5, 24.4 ), y: [ 210, 237.8 ], ...glass },
	],
};
