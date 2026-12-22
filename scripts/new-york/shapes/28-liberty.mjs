import { box } from '../shape.mjs';

// 28 Liberty Street (One Chase Manhattan Plaza): a huge plain slab of aluminium and glass with its columns
// standing outside it on both long sides, from the plaza to the roof, over a set-back glass lobby.
const aluminium = '#c2c6c8', post = { finish: 'metal', wall: '#d3d7d9' };
const spots = [ - 32.9, - 24, - 15, - 6.1, 3, 11.8, 20.7, 29.6, 38.6, 47.6 ];
export default {
	id: '28-liberty', at: [ 40.707894, - 74.009047 ], heading: 40.9, pieces: [
		{ ring: box( - 12, - 31, 11.5, 46 ), y: [ 0, 9 ], style: 'glass_fins', wall: '#9aa0a3', glass: 'clear', floor: 8, bay: 4.5 },
		{ ring: box( - 16.4, - 35.6, 16, 50.4 ), y: [ 8, 248 ], style: 'mies', wall: aluminium, glass: 'smoke', floor: 3.9, bay: 1.8 },
		...spots.flatMap( z => [ box( 11, z - 0.7, 17.4, z + 0.7 ), box( - 17.8, z - 0.7, - 11, z + 0.7 ) ] ).map( ring => ( { ring, y: [ 0, 247 ], ...post } ) ),
	],
};
