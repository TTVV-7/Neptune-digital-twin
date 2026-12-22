import { box, cut } from '../shape.mjs';

// The Four Seasons on 57th Street: a pale limestone tower going up in many even steps to a small lantern, with a tall
// flat stone front and a round window over its door.
const lime = { style: 'granite', wall: '#dfd4bd', glass: 'smoke', floor: 4, bay: 3 }, stone = { finish: 'stone', wall: '#dcd0b8' };
const solid = ( x0, z0, x1, z1, from, to, look = lime ) => ( { ring: box( x0, z0, x1, z1 ), y: [ from, to ], ...look } );
export default {
	id: 'four-seasons-57th', at: [ 40.762307, - 73.971321 ], heading: 28.6, pieces: [
		solid( - 28.9, - 17.3, 28.6, 17, 0, 28 ), solid( 1.4, 17, 27, 27.5, 0, 28 ),
		solid( - 24.3, - 11.2, 24.2, 11.4, 28, 44 ), solid( - 19.8, - 11.1, 18, 11.3, 44, 80 ), solid( - 15.4, - 11, 17.9, 11.2, 80, 120 ),
		solid( - 16, - 4.8, 20.9, 5.2, 0, 124 ), solid( - 10, - 10.8, 11.8, 11.1, 120, 176 ), solid( - 13.9, - 4.7, 16.6, 5.1, 124, 180 ),
		solid( - 3.8, - 11.6, 5.6, 12.3, 28, 188 ),
		solid( - 11.6, - 4.6, 13.4, 5, 180, 190, stone ), solid( - 7, - 7.8, 9, 8.2, 176, 194, stone ), solid( - 3.9, - 4.7, 5.8, 5.1, 194, 200, stone ),
		{ ring: cut( - 3.8, - 4.6, 5.6, 5, 2.8 ), y: [ 200, 207 ], style: 'glass_dark', wall: '#c9bda4', glass: 'gold', floor: 7, bay: 2.4 },
		{ ring: cut( - 4.1, - 4.9, 5.9, 5.3, 2.9 ), y: [ 207, 208.4 ], ...stone },
	],
};
