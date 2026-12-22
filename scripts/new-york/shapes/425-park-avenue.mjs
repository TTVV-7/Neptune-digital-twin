import { box, move } from '../shape.mjs';

// 425 Park Avenue: three glass blocks one on another, each smaller and set back on slanted columns, against a
// pale steel core behind that ends in three thin blades high over the roof.
const glass = { style: 'glass_fins', wall: '#b9c2c6', glass: 'smoke', floor: 4.4, bay: 3 }, steel = { finish: 'stone', wall: '#dadcdb' };
const back = 8.6;
// Columns that lean from the lower block's front up to the higher one's.
const lean = ( x0, z0, x1, z1, from, to ) => { const ring = box( x0 - 0.45, z0 - 0.45, x0 + 0.45, z0 + 0.45 ); return { ring, y: [ from, to ], top: move( ring, x1 - x0, z1 - z0 ), ...steel }; };
const legs = ( [ x0, z0, x1 ], [ X0, Z0, X1 ], from, to, n ) => Array.from( { length: n } ).flatMap( ( _, i ) => { const at = x0 + 1 + ( x1 - x0 - 2 ) * ( i + 0.5 ) / n, up = k => X0 + 1 + ( X1 - X0 - 2 ) * ( i + k ) / n; return [ lean( at, z0 + 0.8, up( 0 ), Z0 + 0.8, from, to ), lean( at, z0 + 0.8, up( 1 ), Z0 + 0.8, from, to ) ]; } );
const blade = ( x0, x1, z0, to ) => ( { ring: box( x0, z0, x1, 19.6 ), y: [ 0, to ], ...steel } );
export default {
	id: '425-park-avenue', at: [ 40.760417, - 73.971055 ], heading: 28.2, pieces: [
		{ ring: box( - 23, - 15.5, 29.4, back ), y: [ 0, 9 ], ...glass, glass: 'clear', floor: 9 },
		...[ - 23.6, - 12.8, - 2, 8.8, 19.6, 30 ].map( x => ( { ring: box( x - 0.5, - 17.4, x + 0.5, - 16.4 ), y: [ 0, 9 ], ...steel } ) ),
		{ ring: box( - 27.2, - 19.8, 33.3, - 15.5 ), y: [ 0, 0.15 ], finish: 'stone', wall: '#a7a49e' },
		{ ring: box( - 27.2, - 19.8, 33.3, - 15.5 ), y: [ 9, 9.8 ], top: box( - 27.2, - 19.8, 33.3, - 15.5 ), ...steel },
		{ ring: box( - 24.7, - 17.8, 30.9, back ), y: [ 9.8, 45 ], ...glass },
		{ ring: box( - 14.6, - 11, 20.9, back ), y: [ 45, 55 ], ...glass, floor: 5 },
		...legs( [ - 24, - 17, 30 ], [ - 20.4, - 13.7, 26.3 ], 45, 55, 4 ),
		{ ring: box( - 20.4, - 13.7, 26.3, back ), y: [ 55, 110 ], ...glass },
		{ ring: box( - 10.8, - 7, 16.3, back ), y: [ 110, 120 ], ...glass, floor: 5 },
		...legs( [ - 20, - 13, 26 ], [ - 16.3, - 9.3, 21.9 ], 110, 120, 3 ),
		{ ring: box( - 16.3, - 9.3, 21.9, back ), y: [ 120, 219 ], ...glass },
		// The core: its sides in steps, dark glass between, the three blades.
		{ ring: box( - 23.4, back, 28.6, 19.2 ), y: [ 0, 45 ], ...glass, wall: '#d4d8d8' },
		{ ring: box( - 18.2, back, 22.6, 19.2 ), y: [ 45, 110 ], ...glass, wall: '#d4d8d8' },
		{ ring: box( - 14, back, 19.4, 19.2 ), y: [ 110, 219 ], ...glass, wall: '#d4d8d8' },
		{ ring: box( - 9.2, 4.6, 15.1, 19.2 ), y: [ 219, 242 ], ...glass, glass: 'black' },
		blade( - 14.2, - 11.6, 18, 219.5 ), blade( 17, 19.6, 18, 219.5 ),
		...[ - 7.4, 1.4, 10.3 ].flatMap( x => [ blade( x, x + 2.6, 18.4, 219 ), { ring: box( x, 4, x + 2.6, 19.6 ), y: [ 219, 262.2 ], ...steel } ] ),
	],
};
