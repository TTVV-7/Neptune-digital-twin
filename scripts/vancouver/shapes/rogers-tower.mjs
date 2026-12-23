import { shrink } from '../../new-york/shape.mjs';

// The Rogers (Shaw) Tower (2004): a faceted tower of pale sky glass by the harbour, a strip of light down its front.
const glass = { style: 'glass_banded', wall: '#d3e0e5', glass: 'sky', floor: 3.6, bay: 2.8 };
const tower = [ [ - 19.5, 16 ], [ - 15, 1 ], [ - 8, - 7.5 ], [ 9, - 5 ], [ 19, 3.5 ], [ 25.6, 6.5 ], [ 23.2, 12 ], [ 25.6, 17.2 ], [ 15, 21.5 ], [ - 5, 29.5 ], [ - 16, 24 ] ];
export default {
	id: 'rogers-tower', at: [ 49.288443, - 123.11798 ], heading: 21.8, pieces: [
		{ ring: [ [ - 20.4, - 37.1 ], [ 21.7, - 20 ], [ 18.8, - 13.5 ], [ 22, - 3.1 ], [ 9, - 5 ], [ - 8, - 7.5 ], [ - 15, 1 ], [ - 20.3, 10 ] ], y: [ 0, 21 ], ...glass, floor: 4.2 },
		{ ring: [ [ - 23, 17.2 ], [ - 5, 29.5 ], [ 15.9, 21.3 ], [ 16.2, 38.7 ], [ - 22.8, 38.8 ] ], y: [ 0, 66 ], ...glass },
		{ ring: tower, y: [ 0, 140 ], ...glass }, { ring: shrink( tower, 0.9 ), y: [ 140, 146 ], ...glass, glass: 'ice', floor: 6 },
		{ ring: [ [ 21, 11.4 ], [ 24.6, 11.4 ], [ 24.6, 12.6 ], [ 21, 12.6 ] ], y: [ 4, 149 ], finish: 'glow', wall: '#a9d8f2' },
	],
};
