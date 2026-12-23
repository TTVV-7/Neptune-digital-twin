import { box } from '../../new-york/shape.mjs';

// Arthur Erickson's MacMillan Bloedel Building (1968): two slabs of raw concrete slid past each other, every window a deep square.
const waffle = { style: 'eggcrate', wall: '#bfb9ac', glass: 'smoke', floor: 3.75, bay: 2.9 };
export default {
	id: 'macmillan-bloedel', at: [ 49.286022, - 123.122095 ], heading: 44.4, pieces: [
		{ ring: box( - 42.6, - 9.4, - 28.6, 41.4 ), y: [ 0, 102 ], top: box( - 42, - 8.8, - 29.2, 40.8 ), ...waffle },
		{ ring: box( - 21, - 21.4, - 6.6, 22.6 ), y: [ 0, 102 ], top: box( - 20.5, - 20.8, - 7.2, 22 ), ...waffle },
		{ ring: box( - 28.6, - 6.5, - 21, 20.5 ), y: [ 0, 104.5 ], finish: 'stone', wall: '#b1ab9f' },
		{ ring: box( - 6.6, - 21, 29, 21.6 ), y: [ 0, 7 ], ...waffle, floor: 7 },
	],
};
