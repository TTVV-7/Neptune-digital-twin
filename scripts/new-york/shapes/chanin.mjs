import { box } from '../shape.mjs';

// The Chanin Building: buff brick going up in steps to a flat slab of a tower, and a crown of deep upright fins
// with dark between them.
const brick = { style: 'gothic', wall: '#bd9d70', glass: 'smoke', floor: 3.5, bay: 3.9 }, fin = { finish: 'stone', wall: '#cfb286' };
// A fin on the crown: its foot on the wall, its back in it, a little narrower at the top.
const upright = ( x, z, dx, dz ) => {

	const at = ( wide, out, back ) => dx ? ( dx > 0 ? box( x - back, z - wide, x + out, z + wide ) : box( x - out, z - wide, x + back, z + wide ) ) : dz > 0 ? box( x - wide, z - back, x + wide, z + out ) : box( x - wide, z - out, x + wide, z + back );
	return [ { ring: at( 0.95, 1.9, 1 ), y: [ 183, 199 ], ...fin }, { ring: at( 0.95, 1.9, 1 ), y: [ 199, 205 ], top: at( 0.6, 0.7, 1 ), ...fin } ];

};
export default {
	id: 'chanin', at: [ 40.751097, - 73.976648 ], heading: 29, pieces: [
		// The foot: shops in dark bronze under a band of ornament.
		...[ box( - 17.4, - 13.7, 42.5, 14.1 ), box( - 17.3, - 38.8, 3.8, - 13.7 ), box( 27, - 23.3, 42.5, - 13.7 ), box( 3.8, - 39, 15.1, - 23.1 ) ].map( ring => ( { ring, y: [ 0, 10.5 ], style: 'loft', wall: '#7a5f3f', glass: 'smoke', floor: 5.2, bay: 4.6 } ) ),
		{ ring: box( 3.8, - 39, 15.1, - 23.1 ), y: [ 10.5, 24.5 ], ...brick },
		{ ring: box( - 17.8, - 13, 42.9, 14.5 ), y: [ 12.6, 14.6 ], finish: 'stone', wall: '#d8c39d' },
		{ ring: box( - 17.4, - 13.7, 42.4, 14 ), y: [ 10.5, 52.5 ], ...brick },
		{ ring: box( 27, - 23.3, 42.4, - 13.7 ), y: [ 10.5, 52.5 ], ...brick },
		{ ring: box( - 17.3, - 38.8, 3.8, - 13.7 ), y: [ 10.5, 49 ], ...brick },
		{ ring: box( - 14.6, - 38.6, 3.7, - 13.7 ), y: [ 49, 59.5 ], ...brick },
		{ ring: box( - 9.9, - 38.4, 3.6, - 13.7 ), y: [ 59.5, 84 ], ...brick },
		{ ring: box( - 5.9, - 38.2, 3.5, - 13.7 ), y: [ 84, 91 ], ...brick },
		{ ring: box( - 3.7, - 31.9, 2.4, - 13.7 ), y: [ 91, 108.5 ], ...brick },
		{ ring: box( - 14.7, - 20.8, 39.5, 11.9 ), y: [ 52.5, 59.5 ], ...brick },
		{ ring: box( - 12.9, - 18.9, 37.7, 9.7 ), y: [ 59.5, 66.5 ], ...brick },
		{ ring: box( - 9.9, - 14.6, 34.4, 9.6 ), y: [ 66.5, 84 ], ...brick },
		{ ring: box( - 2.9, - 13, 27.6, 6.7 ), y: [ 84, 101.5 ], ...brick },
		{ ring: box( - 8.6, - 13.6, 33.4, 4.2 ), y: [ 84, 185.5 ], ...brick },
		// The crown.
		{ ring: box( - 6.9, - 11.9, 31.7, 2.5 ), y: [ 185.5, 203.6 ], finish: 'stone', wall: '#4a3d2c' },
		...Array.from( { length: 10 }, ( _, i ) => - 6 + i * 4.09 ).flatMap( x => [ ...upright( x, 2.5, 0, 1 ), ...upright( x, - 11.9, 0, - 1 ) ] ),
		...[ - 10.4, - 6.6, - 2.8, 1 ].flatMap( z => [ ...upright( 31.7, z, 1, 0 ), ...upright( - 6.9, z, - 1, 0 ) ] ),
	],
};
