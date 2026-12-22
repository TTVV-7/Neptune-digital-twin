import { box, stack } from '../shape.mjs';

// The Bankers Trust building, 14 Wall Street: a granite shaft like a campanile, a row of columns high up under
// its cornice, and on top the great stepped pyramid; round two sides of it a plainer, lower block. x ahead is away from Wall Street.
const granite = { style: 'granite', wall: '#c3bfb4', floor: 3.9, bay: 3 }, plain = { finish: 'stone', wall: '#c9c5ba' };
const x = - 14.9, z = 8.9, side = r => box( x - r, z - r, x + r, z + r );
export default {
	id: 'bankers-trust', at: [ 40.707626, - 74.010767 ], heading: 35.8, pieces: [
		{ ring: [ [ 28.6, 26.8 ], [ - 1, 27.5 ], [ - 1, - 5 ], [ - 30.2, - 5 ], [ - 29, - 26.7 ], [ 30.7, - 26.7 ] ], y: [ 0, 84 ], ...granite, style: 'rockefeller', bay: 4.4 },
		{ ring: [ [ 26, 23.6 ], [ - 1.6, 23.8 ], [ - 1.6, - 7 ], [ - 26.4, - 7 ], [ - 26, - 23.8 ], [ 27.6, - 23.8 ] ], y: [ 84, 100 ], ...granite, style: 'rockefeller', bay: 4.4 },
		// The foot: columns three floors high between the corners.
		{ ring: side( 15 ), y: [ 0, 5 ], ...granite, floor: 5 },
		{ ring: side( 14.7 ), y: [ 5, 18 ], style: 'piers_glass', wall: '#c3bfb4', floor: 6.5, bay: 3.7 },
		{ ring: side( 15 ), y: [ 18, 20 ], ...plain },
		{ ring: side( 14.2 ), y: [ 20, 112 ], ...granite },
		{ ring: side( 14.6 ), y: [ 112, 114 ], ...plain },
		{ ring: side( 13.8 ), y: [ 114, 125 ], style: 'piers_glass', wall: '#cbc7bc', floor: 5.5, bay: 3.1 },
		{ ring: side( 14.9 ), y: [ 125, 128 ], ...plain },
		{ ring: side( 13.2 ), y: [ 128, 134 ], ...granite },
		...stack( Array.from( { length: 9 }, ( _, i ) => [ side( 13.2 - ( i + 1 ) * 1.18 ), 134 + ( i + 1 ) * 3.1 ] ), plain, 134 ),
		{ ring: side( 1.7 ), y: [ 161.9, 165 ], ...plain },
	],
};
