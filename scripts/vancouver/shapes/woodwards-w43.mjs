import { shrink } from '../../new-york/shape.mjs';

// Woodward's W43 (2009): a flatiron of glass behind a red steel frame, made for wisteria to climb.
const ring = [ [ 1.8, - 28.5 ], [ 10.8, - 34.1 ], [ 13, - 33.1 ], [ 13.5, - 31.5 ], [ 13.5, 10.1 ], [ - 14.7, 17.7 ], [ - 17.3, 17.1 ], [ - 18.3, 15.1 ], [ - 18.2, 6.9 ] ];
const frame = { style: 'eggcrate', wall: '#a4564a', glass: 'grey', floor: 2.85, bay: 3.6 };
export default {
	id: 'woodwards-w43', at: [ 49.282938, - 123.108039 ], heading: 16.3, pieces: [
		{ ring, y: [ 0, 9 ], style: 'glass_fins', wall: '#8b8f90', glass: 'smoke', floor: 4.5, bay: 3 }, { ring, y: [ 9, 116 ], ...frame },
		{ ring: shrink( ring, 0.72 ), y: [ 116, 121 ], style: 'glass_fins', wall: '#b9bdbc', glass: 'grey', floor: 5, bay: 3 },
	],
};
