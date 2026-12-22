import { box, stack } from '../shape.mjs';

// The Downtown Athletic Club, 20 West Street: mottled orange-brown brick, a thin tower climbing in uneven
// steps toward one side, with a tall arched foot.
const brick = { style: 'deco', wall: '#ba8d6a', floor: 3.6, bay: 3.8 };
export default {
	id: 'downtown-athletic', at: [ 40.706167, - 74.015507 ], heading: 17.5, pieces: [
		{ ring: [ [ - 12.7, 4.2 ], [ - 11.5, 4.2 ], [ - 11.4, - 30.3 ], [ 11.5, - 30.4 ], [ 11.5, 11.8 ], [ - 12.7, 11.8 ] ], y: [ 0, 14.4 ], style: 'gothic', wall: '#ae8465', floor: 7.2, bay: 4.6 },
		...stack( [ [ box( - 11.2, - 30.1, 11.3, 3.7 ), 60 ], [ box( - 11.2, - 26.2, 11.3, 3.7 ), 72 ], [ box( - 10.2, - 26, 11.3, 1.4 ), 90 ], [ box( - 9, - 25.8, 11.3, - 1.1 ), 105 ], [ box( - 7.8, - 23.6, 11.3, - 1.4 ), 118.5 ], [ box( - 7.2, - 23.2, 11.3, - 6.4 ), 143.6 ], [ box( 0.4, - 22, 11.3, - 7 ), 149 ], [ box( 3.4, - 19.4, 11.3, - 9.6 ), 158 ] ], brick, 14.4 ),
		{ ring: box( 5, - 17.6, 9.8, - 11.4 ), y: [ 158, 162.5 ], finish: 'stone', wall: '#ae8465' },
	],
};
