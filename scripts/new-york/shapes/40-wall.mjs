import { box, loft, round, shrink, spire, stack } from '../shape.mjs';

// 40 Wall Street: a buff brick tower on a limestone foot that steps back from Wall Street and Pine Street,
// and on top the steep green copper pyramid with its lantern and needle. x ahead is away from Wall Street.
const brick = { style: 'deco', wall: '#d9c9a6', floor: 3.6, bay: 4.4 };
const stone = { style: 'granite', wall: '#cfc6b4', floor: 3.8, bay: 2.8 };
const copper = { finish: 'ribs', wall: '#93bfaa' };
const roof = box( - 11.9, - 9.4, 11.4, 13.8 );
export default {
	id: '40-wall', at: [ 40.706978, - 74.00971 ], heading: 38.4, pieces: [
		{ ring: [ [ - 30, 11 ], [ - 29, - 19.2 ], [ 7.7, - 20.1 ], [ 6.8, - 44.6 ], [ 29.3, - 45.2 ], [ 29.3, 18.9 ], [ - 7.1, 20 ], [ - 7.1, 25.2 ], [ - 30, 26.1 ] ], y: [ 0, 30 ], ...stone },
		// The two wings on Wall Street, with the court between them, in three steps.
		...stack( [ [ box( - 29, - 19, - 17, - 3.4 ), 58 ], [ box( - 27.2, - 18.6, - 17, - 4 ), 66 ], [ box( - 25.4, - 18.2, - 17, - 5 ), 74 ] ], brick, 30 ),
		...stack( [ [ box( - 29.6, 10.7, - 17, 25.7 ), 58 ], [ box( - 27.6, 11.2, - 17, 25.3 ), 66 ], [ box( - 25.6, 12.2, - 17, 24.9 ), 74 ] ], brick, 30 ),
		{ ring: box( - 23.2, - 18, - 7.3, 24.3 ), y: [ 30, 92 ], ...brick },
		// Toward Pine Street.
		{ ring: [ [ - 8, - 19.6 ], [ 8.2, - 19.6 ], [ 7.4, - 44.2 ], [ 27.2, - 44.6 ], [ 27.2, 18.4 ], [ - 8, 19.4 ] ], y: [ 30, 42 ], ...brick },
		{ ring: [ [ - 8, - 19 ], [ 8.8, - 19 ], [ 8, - 43.8 ], [ 23.4, - 44 ], [ 23.4, 18 ], [ - 8, 19 ] ], y: [ 42, 66 ], ...brick },
		{ ring: [ [ - 8, - 18 ], [ 9.4, - 18 ], [ 8.6, - 43.2 ], [ 19.4, - 43.4 ], [ 19.4, 17.6 ], [ - 8, 18.6 ] ], y: [ 66, 92 ], ...brick },
		{ ring: box( 9, - 42.6, 16.4, - 15 ), y: [ 92, 102 ], ...brick },
		{ ring: box( - 17.6, - 16.6, 14.8, 20 ), y: [ 92, 130 ], ...brick },
		...stack( [ [ box( - 14.7, - 12.4, 14.2, 16.4 ), 212 ], [ box( - 13.4, - 11, 12.9, 15.2 ), 225 ], [ box( - 12.4, - 10, 11.9, 14.4 ), 231 ] ], brick, 130 ),
		// The crown: a pinnacle at each corner, the pyramid, the lantern, the needle.
		...[ [ - 12.6, - 10.2 ], [ 12.1, - 10.2 ], [ 12.1, 14.6 ], [ - 12.6, 14.6 ] ].map( ( [ x, z ] ) => spire( box( x - 1.3, z - 1.3, x + 1.3, z + 1.3 ), 225, 239, { finish: 'stone', wall: '#cfc0a0' } ) ),
		{ ring: roof, y: [ 231, 262 ], top: shrink( roof, 0.17 ), ...copper },
		...stack( [ [ round( - 0.25, 2.2, 1.9, 1.9, 8 ), 268 ], [ round( - 0.25, 2.2, 1.2, 1.2, 8 ), 271 ] ], { finish: 'metal', wall: '#93b8a6' }, 262 ),
		...loft( [ [ round( - 0.25, 2.2, 0.8, 0.8, 6 ), 271 ], [ round( - 0.25, 2.2, 0.15, 0.15, 6 ), 283 ] ], { finish: 'metal', wall: '#8a9a90' } ),
	],
};
