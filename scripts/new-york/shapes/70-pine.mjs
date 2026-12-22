import { box, loft, round, stack } from '../shape.mjs';

// 70 Pine Street: a slim tower of buff brick with notched corners rising out of many small setbacks, paler
// toward the top, and there the glass lantern with its tall steel needle. x ahead is toward Cedar Street's side.
const notch = ( x0, z0, x1, z1, c ) => [ [ x0 + c, z0 ], [ x1 - c, z0 ], [ x1 - c, z0 + c ], [ x1, z0 + c ], [ x1, z1 - c ], [ x1 - c, z1 - c ], [ x1 - c, z1 ], [ x0 + c, z1 ], [ x0 + c, z1 - c ], [ x0, z1 - c ], [ x0, z0 + c ], [ x0 + c, z0 + c ] ];
const brick = { style: 'deco', wall: '#d6c29a', floor: 3.7, bay: 4.2 }, pale = { ...brick, wall: '#e6dabd' };
const steel = { finish: 'metal', wall: '#c9ced0' };
export default {
	id: '70-pine', at: [ 40.706434, - 74.007655 ], heading: 40.1, pieces: [
		{ ring: [ [ 3, - 45.6 ], [ 18.3, - 46.2 ], [ 18.3, 32.4 ], [ - 17.1, 32.6 ], [ - 18.6, 6 ], [ - 21.7, - 43.3 ], [ 3, - 44 ] ], y: [ 0, 8 ], style: 'gothic', wall: '#c2a692', floor: 8, bay: 5.2 },
		{ ring: [ [ 3, - 45.3 ], [ 18, - 45.9 ], [ 18, 32.1 ], [ - 16.8, 32.3 ], [ - 18.3, 6 ], [ - 21.4, - 43 ], [ 3, - 43.7 ] ], y: [ 8, 45 ], ...brick },
		// Two wings, one each side of the tower, stepping up to it.
		...stack( [
			[ [ [ - 18.8, - 42.8 ], [ 14.8, - 45.2 ], [ 14.4, 4 ], [ - 16.4, 4 ] ], 60 ], [ [ [ - 16.4, - 42.7 ], [ 12, - 45 ], [ 12, 4 ], [ - 14.4, 4 ] ], 74 ],
			[ [ [ - 13, - 42.6 ], [ 8, - 44.8 ], [ 8, 0 ], [ - 11, 0 ] ], 90 ], [ [ [ - 10, - 42.5 ], [ 5.6, - 44.5 ], [ 5.6, 0 ], [ - 9, 0 ] ], 101 ], [ [ [ - 7.2, - 42.4 ], [ 2.8, - 43.8 ], [ 2.8, - 5 ], [ - 6.6, - 5 ] ], 113 ],
		], brick, 45 ),
		...stack( [ [ box( - 15.4, 3, 15.4, 29.6 ), 60 ], [ box( - 12.8, 3, 13, 27 ), 70 ], [ box( - 10.6, 3, 10.8, 24.6 ), 80 ], [ box( - 9, 3, 9, 22.6 ), 91 ], [ box( - 4.6, 8, 4.4, 20.6 ), 105 ] ], brick, 45 ),
		// The tower.
		{ ring: notch( - 12.8, - 21.2, 11.6, 18.4, 3.6 ), y: [ 45, 180 ], ...brick },
		...stack( [ [ notch( - 12.8, - 21.2, 11.6, 18.4, 3.6 ), 212 ], [ notch( - 12.6, - 18.6, 11.4, 15.8, 4 ), 226 ], [ notch( - 12, - 15, 10.8, 12.2, 4.4 ), 238 ], [ notch( - 9.4, - 11.8, 8.2, 9, 3 ), 245 ], [ notch( - 6.6, - 8.8, 5.2, 6, 2 ), 252 ] ], pale, 180 ),
		// The lantern's glass steps, and the needle.
		{ ring: round( - 0.8, - 1.4, 5.2, 5.6, 8 ), y: [ 252, 256 ], finish: 'glow', wall: '#e9dfbf' },
		{ ring: round( - 0.8, - 1.4, 3.9, 4.3, 8 ), y: [ 256, 260 ], finish: 'glow', wall: '#e9dfbf' },
		...loft( [ [ round( - 0.8, - 1.4, 2.4, 2.6, 8 ), 260 ], [ round( - 0.8, - 1.4, 1.1, 1.1, 8 ), 266 ], [ round( - 0.8, - 1.4, 0.7, 0.7, 8 ), 279 ], [ round( - 0.8, - 1.4, 0.12, 0.12, 8 ), 290 ] ], steel ),
	],
};
