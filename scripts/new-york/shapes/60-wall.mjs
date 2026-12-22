import { box, shrink } from '../shape.mjs';

// 60 Wall Street: a wide tower drawn like a giant column, grey-white stone piers with green glass between them, notched corners,
// an arcade at its foot and a steep metal roof with a flat top.
const notch = ( x0, z0, x1, z1, c ) => [ [ x0 + c, z0 ], [ x1 - c, z0 ], [ x1 - c, z0 + c ], [ x1, z0 + c ], [ x1, z1 - c ], [ x1 - c, z1 - c ], [ x1 - c, z1 ], [ x0 + c, z1 ], [ x0 + c, z1 - c ], [ x0, z1 - c ], [ x0, z0 + c ], [ x0 + c, z0 + c ] ];
const look = { style: 'piers_glass', wall: '#c9c9c0', glass: 'teal', floor: 3.9, bay: 3 }, stone = { finish: 'stone', wall: '#cdccc3' }, metal = { finish: 'ribs', wall: '#92a09e' };
const top = notch( - 24.6, - 24, 27.4, 27.4, 4.4 );
export default {
	id: '60-wall', at: [ 40.706244, - 74.008473 ], heading: 36.1, pieces: [
		{ ring: [ [ - 5.6, 31.1 ], [ - 4.7, 48.4 ], [ - 25, 48.4 ], [ - 25, - 42.6 ], [ 30.6, - 46 ], [ 28.7, 29 ] ], y: [ 0, 21 ], ...look, floor: 5.2, bay: 4.4 },
		// The arcade on Wall Street.
		...Array.from( { length: 10 }, ( _, i ) => ( { ring: box( - 29.3, - 42.8 + i * 9.9, - 27.3, - 40.4 + i * 9.9 ), y: [ 0, 18.6 ], ...stone } ) ),
		{ ring: box( - 29.6, - 43, - 19, 48.7 ), y: [ 18.6, 24 ], ...stone },
		{ ring: [ [ - 5.2, 31.4 ], [ - 4.4, 48.6 ], [ - 25.4, 48.6 ], [ - 25.4, - 42.9 ], [ 30.9, - 46.4 ], [ 29, 29.4 ] ], y: [ 21, 24.4 ], ...stone },
		{ ring: notch( - 25.8, - 25.3, 28.7, 28.8, 4.6 ), y: [ 24.4, 196 ], ...look },
		{ ring: notch( - 26.2, - 25.7, 29.1, 29.2, 4.6 ), y: [ 196, 198.5 ], ...stone },
		{ ring: top, y: [ 198.5, 207 ], ...look },
		{ ring: top, y: [ 207, 225 ], top: shrink( top, 0.56 ), ...metal },
		{ ring: shrink( top, 0.5 ), y: [ 225, 227 ], ...metal },
	],
};
