import { box, stack } from '../shape.mjs';

// 21 West Street: a slim tower of tan and orange brick with windows wrapped round its corners, stepping back
// from both ends while the middle of its river side goes straight up.
const brick = { style: 'deco', wall: '#c4a37f', floor: 3.36, bay: 3.8 };
export default {
	id: '21-west', at: [ 40.706343, - 74.015359 ], heading: 17.7, pieces: [
		{ ring: box( - 11.1, - 42.1, 10.9, 11.9 ), y: [ 0, 5 ], style: 'gothic', wall: '#bb9a7a', floor: 5, bay: 4.4 },
		...stack( [ [ box( - 11, - 41.9, 10.8, 11.6 ), 33.6 ], [ box( - 11, - 41.9, 10.8, 7.5 ), 53.8 ], [ box( - 11, - 41.9, 10.8, 4 ), 70.6 ], [ box( - 11, - 38.8, 7.6, 0.9 ), 87.5 ], [ box( - 11, - 36, 5.2, - 1.8 ), 99 ], [ box( - 11, - 34.6, 3.3, - 3.6 ), 106.5 ] ], brick, 5 ),
		{ ring: box( - 11, - 24.9, - 1.6, - 15.8 ), y: [ 106.5, 111 ], ...brick },
		{ ring: box( - 0.6, - 23.8, 2.8, - 16.8 ), y: [ 106.5, 112 ], finish: 'metal', wall: '#8f8878' },
	],
};
