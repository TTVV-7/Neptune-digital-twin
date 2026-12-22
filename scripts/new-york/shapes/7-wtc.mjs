import { shrink } from '../shape.mjs';

// 7 World Trade Center: a leaning rectangle of very clear glass, one smooth sheet on top of a tall base
// wrapped in stainless steel slats, with a glass lobby under it.
const ring = [ [ - 23.2, - 24.7 ], [ 40.7, - 24.6 ], [ 22.7, 24.7 ], [ - 40.8, 24.3 ] ];
const glass = { style: 'glass_fins', wall: '#cfd9de', glass: 'sky', floor: 4.1, bay: 3 };
export default {
	id: '7-wtc', at: [ 40.713397, - 74.012076 ], heading: 10.6, pieces: [
		{ ring: shrink( ring, 0.985 ), y: [ 0, 6 ], ...glass, floor: 6, glass: 'clear' },
		{ ring, y: [ 6, 42 ], finish: 'ribs', wall: '#aab4ba' },
		{ ring: shrink( ring, 0.99 ), y: [ 42, 45 ], finish: 'metal', wall: '#59636a' },
		{ ring, y: [ 45, 222 ], ...glass },
		{ ring: shrink( ring, 0.985 ), y: [ 222, 226 ], finish: 'metal', wall: '#b9c6cd' },
	],
};
