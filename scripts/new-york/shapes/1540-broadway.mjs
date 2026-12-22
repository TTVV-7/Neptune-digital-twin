import { box } from '../shape.mjs';

// 1540 Broadway: dark blue glass and pale green glass side by side, a sharp green prow pointing out over
// Broadway all the way up, and a white steel spike standing on it.
const blue = { style: 'glass_blue', wall: '#4b566c', glass: 'black', floor: 3.9, bay: 3.6 }, green = { style: 'glass_blue', wall: '#a9cdbd', glass: 'green', floor: 3.9, bay: 3.6 };
const spike = [ [ - 2.2, - 20.2 ], [ 2, - 15 ], [ 1.8, - 7.3 ], [ - 6.3, - 7.3 ], [ - 6.4, - 15 ] ];
export default {
	id: '1540-broadway', at: [ 40.758058, - 73.984877 ], heading: 28.6, pieces: [
		{ ring: [ [ 26.9, - 29 ], [ 27, 2.4 ], [ 33.2, 2.4 ], [ 33.2, 38.3 ], [ 2.4, 38.2 ], [ 2.2, 27.6 ], [ - 27.6, 27.7 ], [ - 27.6, - 29 ] ], y: [ 0, 24 ], ...blue, floor: 5 },
		{ ring: box( 8, - 5.2, 26.4, 37.4 ), y: [ 24, 132 ], ...green },
		{ ring: box( - 19.2, - 9.8, 14.2, 26.7 ), y: [ 24, 155 ], ...blue },
		{ ring: box( - 18.6, - 1.4, 13.6, 26 ), y: [ 155, 178 ], ...blue },
		{ ring: box( - 19.6, - 10.2, - 15, - 5 ), y: [ 24, 168 ], ...green }, { ring: box( 10, - 10.2, 14.6, - 5 ), y: [ 24, 168 ], ...green },
		{ ring: box( - 10.7, - 15, 5.8, 2 ), y: [ 24, 188 ], ...blue },
		{ ring: [ [ - 2.2, - 20 ], [ 2.4, - 14.6 ], [ - 6.8, - 14.6 ] ], y: [ 24, 180 ], ...green, bay: 3.4 },
		{ ring: spike, y: [ 180, 226 ], top: spike.map( ( [ x, z ] ) => [ - 2.2 + ( x + 2.2 ) * 0.05, - 19.6 + ( z + 20.2 ) * 0.05 ] ), finish: 'ribs', wall: '#d9dee0' },
		{ ring: box( - 12, 4, 8, 22 ), y: [ 178, 183 ], finish: 'metal', wall: '#4a5468' },
	],
};
