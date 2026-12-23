import { box } from '../../new-york/shape.mjs';

// The Parq (2017): two hotels round a garden, the one beside the stadium in deep copper-red glass.
const red = { style: 'mies', wall: '#5e2c25', glass: 'copper', floor: 3.4, bay: 2.6 }, grey = { style: 'glass_banded', wall: '#a9b4b6', glass: 'grey', floor: 3.4, bay: 3 };
export default {
	id: 'parq', at: [ 49.275407, - 123.113046 ], heading: 44.9, pieces: [
		{ ring: [ [ - 29.2, 10 ], [ - 29.2, - 105.4 ], [ 0.5, - 107.6 ], [ 25, - 102.3 ], [ 20.5, - 63.2 ], [ 20.7, - 38.7 ], [ 15, - 29.6 ], [ 27.6, 1.7 ], [ 30, 10 ] ], y: [ 0, 28 ], ...grey, wall: '#8f9a9c', glass: 'smoke', floor: 5.6 },
		{ ring: box( - 29.2, - 105.4, - 10, - 40 ), y: [ 28, 57 ], ...grey },
		{ ring: [ [ - 29.4, 10 ], [ 30, 10 ], [ 39.3, 21.9 ], [ 19.8, 41.4 ], [ - 18.8, 30.3 ], [ - 29.5, 28.4 ] ], y: [ 0, 57 ], ...red },
	],
};
