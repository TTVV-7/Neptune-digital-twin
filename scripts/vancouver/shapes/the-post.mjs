import { box } from '../../new-york/shape.mjs';

// The Post: the old mail sorting building (1958), pale granite with panels of red-brown brick, and two towers of dark glass on its roof since 2022.
const stone = { finish: 'stone', wall: '#e0dcd2' }, brick = { style: 'eggcrate', wall: '#b98a76', glass: 'bronze', floor: 3.4, bay: 2.6 }, teal = { style: 'glass_banded', wall: '#4a7078', glass: 'teal', floor: 4.1, bay: 3 };
export default {
	id: 'the-post', at: [ 49.280813, - 123.113916 ], heading: 45, pieces: [
		{ ring: box( - 55, - 38, 80.5, 38.5 ), y: [ 0, 23.3 ], style: 'heritage_stone', wall: '#e2e2e0', glass: 'smoke', floor: 5.6, bay: 5 },
		// Its panels of brick and window, along both long sides.
		...[ - 39, 36.9 ].flatMap( z => [ [ - 53, - 33 ], [ - 14, 34 ], [ 54, 78 ] ].map( ( [ a, b ] ) => ( { ring: box( a, z, b, z + 2.1 ), y: [ 8, 20.5 ], ...brick } ) ) ),
		{ ring: box( - 14, - 20, 28, 22 ), y: [ 23.3, 28 ], ...teal, glass: 'aqua', wall: '#dfe6e4' },
		// The south tower: white bands on its west half.
		{ ring: box( - 52.5, - 34, - 37, 37 ), y: [ 23.3, 68.2 ], style: 'ribbon', wall: '#f1f1ee', glass: 'smoke', floor: 4.1, bay: 3 },
		{ ring: box( - 37, - 34, - 20, 36 ), y: [ 23.3, 68.2 ], ...teal },
		// The north one.
		{ ring: box( 35.5, - 33, 44, 33 ), y: [ 23.3, 66 ], ...teal }, { ring: box( 44, - 38.8, 79.5, 38 ), y: [ 23.3, 71.4 ], ...teal },
		{ ring: box( 50, - 24, 74, 24 ), y: [ 71.4, 76 ], ...stone },
	],
};
