import { box, cut, spire, stack } from '../../new-york/shape.mjs';

// The Fairmont Hotel Vancouver (1939): the last of the railway's castles. A stone block, two wings to the street at each end,
// a taller spine between them under a steep copper roof gone green, dormers along it.
const stone = { style: 'heritage_stone', wall: '#dcdad2', glass: 'smoke', floor: 3.5, bay: 3.2 }, copper = { finish: 'ribs', wall: '#7fa693' };
const dormers = [ - 14, - 7, 0, 7, 14 ].flatMap( z => [ 1.5, 21.5 ].map( x => ( { ring: box( x, z - 1.6, x + 3, z + 1.6 ), y: [ 80, 86 ], ...stone } ) ) );
export default {
	id: 'hotel-vancouver', at: [ 49.283715, - 123.12111 ], heading: 44.5, pieces: [
		{ ring: [ [ - 39, - 16 ], [ - 39, - 40 ], [ - 26.5, - 40 ], [ - 26.5, - 29 ], [ - 16, - 29 ], [ - 16, 30 ], [ - 33.5, 30 ], [ - 33.5, - 16 ] ], y: [ 0, 18.5 ], ...stone, floor: 5.5 },
		{ ring: box( - 16, - 40, 41, 38 ), y: [ 0, 18.5 ], ...stone, floor: 5.5 },
		...[ [ - 40, - 19.5 ], [ 17.5, 38 ] ].flatMap( ( [ a, b ] ) => [
			{ ring: box( - 14, a, 39.5, b ), y: [ 18.5, 52 ], ...stone }, { ring: box( - 14, a, 39.5, b ), y: [ 52, 58 ], top: box( - 8, a + 6, 33.5, b - 6 ), ...copper } ] ),
		...stack( [ [ box( - 0.5, - 27, 25.5, 24 ), 76 ] ], stone, 18.5 ),
		{ ring: box( - 0.5, - 27, 25.5, 24 ), y: [ 76, 82 ], top: box( 3, - 23, 22, 20 ), ...copper },
		{ ring: box( 2, - 17, 23, 14 ), y: [ 76, 81 ], ...stone },
		{ ring: box( 2, - 17, 23, 14 ), y: [ 81, 104 ], top: box( 11.5, - 9, 13.5, 6 ), ...copper },
		...dormers,
		...[ [ - 0.5, - 27 ], [ 25.5, - 27 ], [ 25.5, 24 ], [ - 0.5, 24 ] ].flatMap( ( [ x, z ] ) => [ { ring: cut( x - 2.2, z - 2.2, x + 2.2, z + 2.2, 1.2 ), y: [ 60, 80 ], ...stone, bay: 2 }, spire( cut( x - 2.3, z - 2.3, x + 2.3, z + 2.3, 1.2 ), 80, 88, copper ) ] ),
	],
};
