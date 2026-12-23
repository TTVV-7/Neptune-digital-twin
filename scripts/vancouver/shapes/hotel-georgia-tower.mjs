import { box } from '../../new-york/shape.mjs';

// The Private Residences at Hotel Georgia (2012): blue glass with thin white lines, one side bowed, a white crown.
const glass = { style: 'tower_rails', wall: '#dde8ee', glass: 'blue', floor: 3.1, bay: 2.9 };
const ring = [ [ - 14, - 15.5 ], [ 14.2, - 15.5 ], [ 14.2, 11 ], [ 11, 15.5 ], [ - 3, 16.5 ], [ - 15.5, 18 ], [ - 15, 0 ] ];
export default {
	id: 'hotel-georgia-tower', at: [ 49.283809, - 123.118683 ], heading: 44.9, pieces: [
		{ ring: box( - 15, - 18, 14.8, 18 ), y: [ 0, 20 ], style: 'glass_banded', wall: '#cfd8dc', glass: 'sky', floor: 4.5, bay: 3 },
		{ ring, y: [ 20, 147 ], ...glass }, { ring: box( - 6, - 14.5, 13, 11 ), y: [ 147, 154.5 ], style: 'glass_fins', wall: '#eaf0f2', glass: 'ice', floor: 7.5, bay: 2.4 },
	],
};
