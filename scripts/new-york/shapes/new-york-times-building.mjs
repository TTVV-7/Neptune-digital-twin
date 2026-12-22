import { box, loft, round } from '../shape.mjs';

// The New York Times Building: a glass tower on a cross plan, a pale screen of rods hung in front of each
// of its four faces and running on up past the roof, grey steel showing in the open corners, and a thin mast.
const glass = { style: 'glass_fins', wall: '#a9b0b3', glass: 'grey', floor: 4.3, bay: 1.5 * 2 }, rods = { style: 'ribbon', wall: '#c0bfb9', glass: 'silver', floor: 4.3, bay: 6 };
const lace = { finish: 'ribs', wall: '#c3c3be' }, steel = { finish: 'stone', wall: '#8f969a' };
// One screen: ring( a ) gives it drawn in by a m at each end; from the street door's height up.
const screen = ( ring, from ) => [ { ring: ring( 0 ), y: [ from, 231 ], ...rods }, { ring: ring( 0 ), y: [ 231, 247 ], ...lace }, { ring: ring( 7 ), y: [ 247, 254 ], ...lace } ];
export default {
	id: 'new-york-times-building', at: [ 40.755838, - 73.989517 ], heading: 28.8, pieces: [
		{ ring: box( - 29.4, - 31.9, 28.9, 41.8 ), y: [ 0, 25 ], ...rods, floor: 5 },
		{ ring: box( - 25.1, - 79.1, 22.9, - 31.7 ), y: [ 0, 228 ], ...glass },
		{ ring: box( - 30.1, - 70, 27.9, - 44.4 ), y: [ 0, 227.4 ], ...glass },
		...screen( a => box( - 23.2 + a, - 81.6, 21.4 - a, - 76 ), 12 ), ...screen( a => box( - 23.2 + a, - 33.5, 21.4 - a, - 30.8 ), 25 ),
		...screen( a => box( - 31, - 70.4 + a * 0.6, - 28, - 44 - a * 0.6 ), 7 ), ...screen( a => box( 26, - 70.4 + a * 0.6, 28.8, - 44 - a * 0.6 ), 7 ),
		// The steel columns in the corners, all the way up.
		...[ - 29.2, 27 ].flatMap( x => [ [ x, - 74.8 ], [ x, - 39.6 ] ] ).flatMap( ( [ x, z ] ) => [ { ring: box( x - 0.5, z - 0.5, x + 0.5, z + 0.5 ), y: [ 0, 229 ], ...steel } ] ),
		...[ [ - 24, - 78 ], [ 21.8, - 78 ], [ - 24, - 32.8 ], [ 21.8, - 32.8 ] ].map( ( [ x, z ] ) => ( { ring: box( x - 1.3, z - 1.3, x + 1.3, z + 1.3 ), y: [ 0, 232 ], ...steel } ) ),
		// Beams out to those columns every few floors.
		...[ 38, 76, 114, 152, 190, 226 ].flatMap( y => [ [ - 29.6, - 75.2, - 20, - 74.3 ], [ 18, - 75.2, 27.4, - 74.3 ], [ - 29.6, - 40, - 20, - 39.1 ], [ 18, - 40, 27.4, - 39.1 ] ].map( q => ( { ring: box( ...q ), y: [ y, y + 1.2 ], ...steel } ) ) ),
		{ ring: box( - 22, - 85, 21, - 71 ), y: [ 9.6, 10.4 ], ...steel },
		{ ring: box( - 16, - 66.4, 13.6, - 46 ), y: [ 227, 234 ], ...steel, wall: '#7d8386' },
		...loft( [ [ round( - 1, - 56.4, 1.3, 1.3, 6 ), 234 ], [ round( - 1, - 56.4, 0.9, 0.9, 6 ), 280 ], [ round( - 1, - 56.4, 0.25, 0.25, 6 ), 319 ] ], { finish: 'stone', wall: '#e4e6e5' } ),
	],
};
