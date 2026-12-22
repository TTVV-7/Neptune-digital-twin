import { box, shrink } from '../../new-york/shape.mjs';

// The Electra (1957), BC Hydro's old head office: a slim lozenge of glass and blue-green enamel, its floors hung from the core.
const ring = [ [ - 17.4, - 46.8 ], [ - 4, - 46.8 ], [ - 1.5, - 36 ], [ 0.8, - 17 ], [ - 1.5, 3 ], [ - 4, 14 ], [ - 17.4, 14 ], [ - 19.6, 3 ], [ - 21.6, - 17 ], [ - 19.6, - 36 ] ];
export default {
	id: 'electra', at: [ 49.281099, - 123.124959 ], heading: 45, pieces: [
		{ ring, y: [ 0, 81 ], style: 'mies', wall: '#7f9f9e', glass: 'teal', floor: 3.75, bay: 2.4 },
		{ ring: shrink( ring, 0.62 ), y: [ 81, 91 ], finish: 'stone', wall: '#5d8f97' },
		{ ring: [ [ - 18.6, 12 ], [ - 4, 14 ], [ 0, - 17 ], [ 18.3, - 9.5 ], [ 18.6, 31.5 ], [ - 35.4, 31.5 ], [ - 36.2, 12.5 ] ], y: [ 0, 8 ], style: 'glass_banded', wall: '#c9cfcd', glass: 'teal', floor: 4, bay: 3 },
		{ ring: box( 0.4, - 38, 21.6, - 9.5 ), y: [ 0, 15 ], style: 'concrete_office', wall: '#cfcdc5', glass: 'grey', floor: 3.7, bay: 3.4 },
	],
};
