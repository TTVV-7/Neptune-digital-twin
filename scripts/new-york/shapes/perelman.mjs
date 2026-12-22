import { box, shrink } from '../shape.mjs';

// The Perelman Performing Arts Center: a plain cube of veined white marble thin enough to let the light through,
// standing on a dark stone foot with a wide stair cut into its corner.
const ring = [ [ - 25.1, - 23.6 ], [ 22, - 23.8 ], [ 22.1, 24.2 ], [ - 25, 24.2 ] ];
const dark = { finish: 'stone', wall: '#55524e' };
export default {
	id: 'perelman', at: [ 40.712634, - 74.012291 ], heading: 14.4, pieces: [
		{ ring: [ [ - 25, - 8 ], [ - 14, - 8 ], [ - 14, - 23.4 ], [ 21.8, - 23.6 ], [ 21.9, 24 ], [ - 24.8, 24 ] ], y: [ 0, 6.4 ], ...dark },
		{ ring: box( - 14.2, - 23.5, - 13.8, - 8 ), y: [ 0, 6.1 ], style: 'glass_fins', wall: '#8b8378', glass: 'gold', floor: 6, bay: 2 },
		// The stair up under the corner.
		{ ring: box( - 25, - 23.4, - 14, - 7.8 ), y: [ 0, 5 ], top: [ [ - 14.5, - 23.4 ], [ - 14, - 23.4 ], [ - 14, - 7.8 ], [ - 14.5, - 7.8 ] ], finish: 'stone', wall: '#8d8982' },
		{ ring: shrink( ring, 1.004 ), y: [ 6.4, 42 ], finish: 'glow', wall: '#e6d3b4' },
	],
};
