import { box, cut } from '../shape.mjs';

// Citigroup Center (601 Lexington Avenue): a square tower in bands of white aluminium and glass, lifted 35 m up on
// four great piers under the middles of its sides (none at its corners) and a core, its top cut off at 45 degrees
// toward the south. Saint Peter's Church, a cut block of grey granite, stands under its corner, and the
// low terraced building of shops round its other side.
const bands = { style: 'ribbon', wall: '#dde0e1', glass: 'smoke', floor: 3.9, bay: 4.9 };
const plate = { finish: 'stone', wall: '#d3d6d6' }, stone = { finish: 'stone', wall: '#a59e96' };
const W = - 28.7, E = 21, N = - 47, S = 2, foot = 35.1, eave = 241.8, top = 279;
export default {
	id: 'citigroup-center', at: [ 40.758331, - 73.969991 ], heading: 29.6, over: [ [ 20, - 45 ] ], pieces: [
		// The piers and the core.
		{ ring: box( - 28.4, - 26.3, - 20.4, - 18.8 ), y: [ 0, foot ], ...plate },
		{ ring: box( 12.7, - 26.3, 20.7, - 18.8 ), y: [ 0, foot ], ...plate },
		{ ring: box( - 7.6, - 46.7, 0.6, - 38.8 ), y: [ 0, foot ], ...plate },
		{ ring: box( - 7.6, - 6.2, 0.6, 1.7 ), y: [ 0, foot ], ...plate },
		{ ring: cut( - 12.3, - 30.6, 4.7, - 14.3, 2.4 ), y: [ 0, foot ], style: 'glass_fins', wall: '#aeb4b6', glass: 'smoke', floor: 5.8, bay: 3.4 },
		// The tower, and its slanted top.
		{ ring: box( W, N, E, S ), y: [ foot, eave ], ...bands },
		{ ring: box( - 23.4, N + 0.1, E - 0.1, S - 0.1 ), y: [ eave, top ], top: box( 17.6, N + 0.1, E - 0.1, S - 0.1 ), ...plate, wall: '#dcdfdf' },
		// The shops: terraces up to the seven-floor part and its glass-roofed court.
		{ ring: box( - 28.5, - 18.4, 33.2, - 7.4 ), y: [ 0, 11.1 ], ...bands, floor: 3.7 },
		{ ring: box( - 28.5, - 7.4, 33.2, - 3 ), y: [ 0, 14.8 ], ...bands, floor: 3.7 },
		{ ring: box( - 28.5, - 3, 33.2, 1.9 ), y: [ 0, 22.2 ], ...bands, floor: 3.7 },
		{ ring: [ [ - 28.6, 1.9 ], [ 33.3, 1.9 ], [ 33.3, 61.9 ], [ 3, 61.9 ], [ 3, 33.4 ], [ - 28.6, 33.4 ] ], y: [ 0, 25.9 ], ...bands, floor: 3.7 },
		{ ring: box( - 12, 19.3, 23.5, 47.5 ), y: [ 25.9, 27 ], top: box( - 2, 23, 14, 44 ), finish: 'metal', wall: '#8fa3ab' },
		// The church: two blocks with roofs sloping up to the long window between them.
		{ ring: [ [ 4.8, - 27.2 ], [ 4.8, - 55.8 ], [ 11.8, - 55.8 ], [ 17.4, - 60.6 ], [ 17.4, - 27.2 ] ], y: [ 0, 12 ], ...stone },
		{ ring: [ [ 4.8, - 27.2 ], [ 4.8, - 55.8 ], [ 11.8, - 55.8 ], [ 17.4, - 60.6 ], [ 17.4, - 27.2 ] ], y: [ 12, 25 ], top: [ [ 15.4, - 27.2 ], [ 15.4, - 55.8 ], [ 16, - 55.8 ], [ 17.4, - 60.6 ], [ 17.4, - 27.2 ] ], ...stone },
		{ ring: box( 17.4, - 60.2, 19.6, - 28 ), y: [ 0, 24.2 ], style: 'glass_dark', wall: '#5b5f62', glass: 'smoke', floor: 8, bay: 2.2 },
		{ ring: box( 19.6, - 62.2, 32.8, - 27.2 ), y: [ 0, 14 ], ...stone },
		{ ring: box( 19.6, - 62.2, 32.8, - 27.2 ), y: [ 14, 25.4 ], top: box( 19.6, - 62.2, 24, - 27.2 ), ...stone },
	],
};
