import { box, fins } from '../shape.mjs';

// 106 Central Park South (once the Barbizon-Plaza Hotel): the crown of gilded points on its tower. The rest of it's as it's mapped.
const gold = { finish: 'stone', wall: '#d8ab5c' }, glass = { style: 'piers_glass', wall: '#d2a55a', glass: 'gold', floor: 3, bay: 1.6 };
const T = [ - 5.6, - 18.4, 19.4, - 2.8 ];
export default {
	id: 'barbizon-plaza', at: [ 40.765341, - 73.976918 ], heading: 28.5, own: true, pieces: [
		{ ring: box( - 5.9, - 18.8, 19.8, - 2.4 ), y: [ 117, 124.2 ], ...glass }, ...fins( ...T, 7, 112, 127, gold, { out: 0.8, wide: 1.3, tip: 2.6 } ),
		{ ring: box( - 2.6, - 16, 16.4, - 5.2 ), y: [ 123.9, 129.4 ], ...glass }, ...fins( - 2.6, - 16, 16.4, - 5.2, 5, 123.9, 131, gold, { out: 0.6, wide: 1.2, tip: 2.6 } ),
	],
};
