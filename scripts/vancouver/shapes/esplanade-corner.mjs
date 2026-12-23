import { box, shrink } from '../../new-york/shape.mjs';

// Lonsdale and Esplanade, the uphill corner: two floors of dark brick piers under steel and glass canopies, white frames
// and glass balconies over them, and a floor of glass set back under a wide flat roof.
const ring = [ [ - 16.2, - 11.6 ], [ 10.2, - 11.6 ], [ 10.1, 3.6 ], [ 5.8, 3.5 ], [ 6.1, 8.1 ], [ - 16, 8.1 ] ], white = { finish: 'stone', wall: '#edeae2' }, steel = { finish: 'metal', wall: '#2f3336', hang: true };
export default {
	id: 'esplanade-corner', at: [ 49.311435, - 123.078607 ], heading: 124.2, pieces: [
		{ ring, y: [ 0, 8 ], style: 'brick_red', wall: '#6f3f38', glass: 'aqua', floor: 4, bay: 4.2 }, { ring, y: [ 8, 8.5 ], ...white },
		{ ring, y: [ 8.5, 17.6 ], style: 'tower_rails', wall: '#edeae2', glass: 'aqua', floor: 3, bay: 4.2 }, { ring, y: [ 17.6, 18.2 ], ...white },
		{ ring: shrink( ring, 0.88 ), y: [ 18.2, 22.4 ], style: 'glass_banded', wall: '#c8d6d4', glass: 'aqua', floor: 4.2, bay: 2 }, { ring: shrink( ring, 1.02 ), y: [ 22.4, 22.9 ], ...white },
		{ ring: box( - 18.4, - 11, - 16.2, 8 ), y: [ 4.3, 4.5 ], ...steel }, { ring: box( - 15, 8.1, 5, 10.3 ), y: [ 4.3, 4.5 ], ...steel },
	],
};
