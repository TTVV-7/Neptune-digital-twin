import { box } from '../shape.mjs';

// One New York Plaza: the big grey block at the tip of the island, all small square windows in a deep metal grid, a pale pier
// near each corner and, under the roof, a pale storey of wide openings.
const pale = { finish: 'stone', wall: '#c4c3be' }, all = box( - 60.9, - 21.6, 24.9, 21.6 );
export default {
	id: 'one-new-york-plaza', at: [ 40.70223, - 74.011832 ], heading: 77.5, pieces: [
		{ ring: all, y: [ 0, 188.7 ], style: 'granite', wall: '#64696d', glass: 'black', floor: 3.7, bay: 2.5 },
		...[ - 58.2, 22.2 ].map( x => ( { ring: box( x - 0.8, - 22, x + 0.8, 22 ), y: [ 0, 188.7 ], ...pale } ) ),
		{ ring: box( - 61.2, - 21.9, 25.2, 21.9 ), y: [ 188.7, 194.2 ], style: 'eggcrate', wall: '#c6c4bd', glass: 'smoke', floor: 5.5, bay: 6.2 },
		{ ring: box( - 61.5, - 22.2, 25.5, 22.2 ), y: [ 194.2, 195.2 ], ...pale },
		{ ring: box( - 35.6, - 8, - 4, 6.7 ), y: [ 195.2, 203 ], finish: 'metal', wall: '#45494b' },
	],
};
