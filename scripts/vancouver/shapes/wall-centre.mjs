import { shrink } from '../../new-york/shape.mjs';

// The Wall Centre: One Wall Centre (2001), a tall slim lens of dark blue glass on the city's high ground, and its two older towers.
const lens = [ [ 48.5, 16.3 ], [ 43.5, 15.6 ], [ 39.4, 14.2 ], [ 34.9, 11.6 ], [ 29.7, 6.8 ], [ 25.5, - 0.5 ], [ 23.9, - 5 ], [ 24.1, - 10.5 ], [ 24.8, - 14.8 ], [ 34.8, - 12.7 ], [ 38.9, - 10.1 ], [ 43, - 6.4 ], [ 46.2, - 1.9 ], [ 48, 2.3 ], [ 49.2, 10.2 ] ];
const podium = { style: 'glass_banded', wall: '#b9bfc0', glass: 'steel', floor: 4.6, bay: 3 }, dark = { style: 'glass_banded', wall: '#8b989f', glass: 'deep', floor: 3, bay: 3 };
export default {
	id: 'wall-centre', at: [ 49.280288, - 123.125894 ], heading: 43.6, over: [ [ 37, 0 ], [ - 70, - 47 ], [ - 72, 2 ], [ - 40, 10 ], [ 0, 0 ] ], pieces: [
		{ ring: [ [ - 28, - 19.4 ], [ - 11, - 17.9 ], [ 18.2, - 18.8 ], [ 29.9, - 23.5 ], [ 40.6, - 19.1 ], [ 49.1, - 11.2 ], [ 50.7, 13 ], [ 50.4, 17.1 ], [ 7.2, 18 ], [ - 29.7, 15.5 ], [ - 49.8, 15.3 ], [ - 43.5, 3.9 ], [ - 29.1, - 8.2 ] ], y: [ 0, 17 ], ...podium },
		{ ring: lens, y: [ 17, 104 ], style: 'mies', wall: '#33485c', glass: 'deep', floor: 3.3, bay: 2.6 },
		{ ring: lens, y: [ 104, 144 ], style: 'mies', wall: '#44607a', glass: 'deep', floor: 3.3, bay: 2.6 },
		{ ring: shrink( lens, 0.8 ), y: [ 144, 149.5 ], finish: 'metal', wall: '#8fa0ad' },
		{ ring: [ [ - 86.2, - 61.3 ], [ - 57, - 61.1 ], [ - 53.8, - 45.4 ], [ - 69, - 29.8 ], [ - 75.4, - 28.5 ], [ - 84.2, - 28.8 ] ], y: [ 0, 97 ], ...dark },
		{ ring: [ [ - 84.2, 16.4 ], [ - 84.1, - 12.8 ], [ - 71.1, - 12.7 ], [ - 55.1, 4.1 ], [ - 55, 13.8 ], [ - 55.9, 16.2 ] ], y: [ 0, 84 ], ...dark },
		{ ring: [ [ - 84.2, - 28.8 ], [ - 80.4, - 28.7 ], [ - 80.8, - 12.7 ], [ - 84.1, - 12.8 ] ], y: [ 0, 12 ], ...podium },
	],
};
