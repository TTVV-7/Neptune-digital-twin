import { box } from '../shape.mjs';

// 500 Fifth Avenue: cream brick going up in steps from 42nd Street to a slim tower, with dark upright strips up the
// middle of each side and small points along its stepped top.
const brick = { style: 'granite', wall: '#e6dab9', glass: 'smoke', floor: 3.6, bay: 2.7 }, strips = { style: 'piers_glass', wall: '#e2d6b9', glass: 'black', floor: 3.6, bay: 3.2 }, stone = { finish: 'stone', wall: '#e3d9c0' };
const point = ( x, z, y, tall = 3.4 ) => ( { ring: box( x - 0.7, z - 0.7, x + 0.7, z + 0.7 ), y: [ y - 3, y + tall ], top: box( x - 0.25, z - 0.25, x + 0.25, z + 0.25 ), ...stone } );
export default {
	id: '500-fifth', at: [ 40.753926, - 73.981196 ], heading: 29, pieces: [
		{ ring: box( - 15.2, - 31.2, 15.4, 31.5 ), y: [ 0, 10.8 ], style: 'loft', wall: '#cfc5ae', glass: 'smoke', floor: 5.4, bay: 5.2 },
		{ ring: box( - 15.2, - 31.2, 15.4, 31.5 ), y: [ 10.8, 21.6 ], ...brick },
		// West of the tower.
		{ ring: box( - 15.1, - 24.4, 15.3, - 5.7 ), y: [ 21.6, 68.4 ], ...brick },
		{ ring: box( - 12.5, - 24.3, 15.2, - 5.7 ), y: [ 68.4, 86.4 ], ...brick },
		{ ring: box( - 7.9, - 24.2, 15.1, - 5.7 ), y: [ 86.4, 108 ], ...brick },
		{ ring: box( - 1.7, - 21.6, 14.3, - 5.8 ), y: [ 108, 126 ], ...brick },
		// East of it, along Fifth Avenue.
		{ ring: box( - 15, 9.2, 15.1, 31.4 ), y: [ 21.6, 50.4 ], ...brick },
		{ ring: box( - 11.7, 9.3, 15, 27.4 ), y: [ 50.4, 64.8 ], ...brick },
		{ ring: box( - 8.6, 9.4, 14.9, 24 ), y: [ 64.8, 75.6 ], ...brick },
		{ ring: box( - 4.1, 9.5, 14.8, 21.6 ), y: [ 75.6, 82.8 ], ...brick },
		// The tower.
		{ ring: box( - 2.5, - 12.8, 15.5, 19.5 ), y: [ 21.6, 187.2 ], ...brick },
		{ ring: box( - 2.1, - 10.1, 15.1, 16.8 ), y: [ 187.2, 198 ], ...brick },
		{ ring: box( - 1.7, - 6, 14.7, 12.7 ), y: [ 198, 207 ], ...brick },
		{ ring: box( - 0.5, 0, 12.8, 7.6 ), y: [ 207, 216 ], finish: 'metal', wall: '#8d8f8c' },
		{ ring: box( - 3, - 3.1, 0, 9.8 ), y: [ 21.6, 204 ], ...strips },
		{ ring: box( 13, - 3.1, 16, 9.8 ), y: [ 21.6, 204 ], ...strips },
		{ ring: box( 1.7, 16, 11.3, 20 ), y: [ 82.8, 190 ], ...strips },
		{ ring: box( 1.7, - 13.3, 11.3, - 9 ), y: [ 126, 190 ], ...strips },
		...[ - 3, 0.25, 3.35, 6.5, 9.7 ].flatMap( z => [ point( - 2.7, z, 205 ), point( 15.35, z, 205 ) ] ),
		...[ [ - 9.4 ], [ 16.1 ] ].flatMap( ( [ z ] ) => [ point( - 1.6, z, 198 ), point( 14.6, z, 198 ) ] ),
		...[ - 12.1, 18.8 ].flatMap( z => [ point( - 1.9, z, 187.2 ), point( 14.8, z, 187.2 ) ] ),
	],
};
