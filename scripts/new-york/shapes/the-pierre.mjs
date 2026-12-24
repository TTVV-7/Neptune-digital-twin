import { box, cut, loft, round, shrink } from '../shape.mjs';

// The Pierre: a cream tower over the park's corner under a tall eight-sided copper roof like a royal chapel's, with
// arched windows, round dormers and urns below it.
const brick = { style: 'prewar', wall: '#d9c9ae', glass: 'smoke', floor: 3.5, bay: 3.6 }, trim = { finish: 'stone', wall: '#d8c9b0' }, copper = { finish: 'ribs', wall: '#6f9a8a' }, dark = { finish: 'metal', wall: '#313c40' };
const walls = ( x0, z0, x1, z1, from, to ) => ( { ring: box( x0, z0, x1, z1 ), y: [ from, to ], ...brick } );
const band = ( x0, z0, x1, z1, y, h = 0.9, out = 0.6 ) => ( { ring: box( x0 - out, z0 - out, x1 + out, z1 + out ), y: [ y, y + h ], ...trim } );
const T = [ - 15.2, - 18.2, 3.8, 17.3 ], top = [ - 13.6, - 16.6, 2.2, 15.7 ], roof = ( k, c ) => { const [ x0, z0, x1, z1 ] = top; return cut( x0 + k, z0 + k, x1 - k, z1 - k, c ); };
export default {
	id: 'the-pierre', at: [ 40.76508, - 73.971663 ], heading: 29.2, pieces: [
		{ ring: box( - 15.4, - 41.2, 15.2, 41.2 ), y: [ 0, 10 ], style: 'civic', wall: '#dfd3bd', glass: 'smoke', floor: 5, bay: 4 }, band( - 15.3, - 41.1, 15.1, 41.1, 10, 0.8, 0.4 ),
		walls( - 9.5, - 41, 9.4, - 27.2, 0, 38 ), walls( 9.4, - 27.2, 15, - 9.8, 0, 38 ), walls( 9.8, 8.8, 15, 41, 0, 38 ), walls( - 8.6, 26, 10, 41, 0, 38 ),
		walls( - 9.4, - 27.3, 9.5, - 9.8, 0, 61 ), walls( - 8.7, 17.2, 4, 26.1, 0, 61 ), walls( 3.8, 9, 9.8, 26, 0, 48 ),
		band( - 9.5, - 41, 9.4, - 27.2, 38 ), band( - 8.6, 26, 10, 41, 38 ), band( - 9.4, - 27.3, 9.5, - 9.8, 61 ), band( - 8.7, 17.2, 4, 26.1, 61 ),
		walls( ...T, 0, 131 ), band( ...T, 72, 0.7, 0.4 ), band( ...T, 120, 0.7, 0.4 ), band( ...T, 131, 1, 0.9 ),
		{ ring: box( ...top ), y: [ 132, 141 ], ...brick, floor: 9, bay: 4.4, style: 'civic', wall: '#dccfb8' }, band( ...top, 141, 1, 0.7 ),
		...loft( [ [ roof( 0.6, 4 ), 142 ], [ roof( 2, 3.6 ), 148 ], [ roof( 4.6, 2.4 ), 155.4 ] ], copper ), { ring: roof( 4.4, 2.4 ), y: [ 155.4, 156.3 ], ...trim, wall: '#7fa596' }, { ring: box( - 7.6, - 6, - 3.8, 5 ), y: [ 156.3, 159.6 ], ...copper },
		// (Round windows in the roof, and an urn on each corner.)
		...[ - 9, - 0.4, 8.2 ].flatMap( z => [ - 1, 1 ].flatMap( s => { const x = s > 0 ? 1 : - 12.4; return [ { ring: box( x - 1.1, z - 1.5, x + 1.1, z + 1.5 ), y: [ 142, 146.4 ], ...trim }, { ring: box( x + s * 0.4 - 0.9, z - 0.8, x + s * 0.4 + 0.9, z + 0.8 ), y: [ 143.2, 145.2 ], ...dark } ]; } ) ),
		...[ - 15.4, 14.5 ].flatMap( ( z, i ) => [ { ring: box( - 7.4, z - 1.1, - 4, z + 1.1 ), y: [ 142, 146.4 ], ...trim }, { ring: box( - 6.6, z + ( i ? 0.4 : - 0.4 ) - 0.9, - 4.8, z + ( i ? 0.4 : - 0.4 ) + 0.9 ), y: [ 143.2, 145.2 ], ...dark } ] ),
		...[ [ - 14, - 17 ], [ 2.6, - 17 ], [ 2.6, 16.1 ], [ - 14, 16.1 ] ].flatMap( ( [ x, z ] ) => [ { ring: box( x - 0.9, z - 0.9, x + 0.9, z + 0.9 ), y: [ 132, 134.4 ], ...trim }, { ring: round( x, z, 0.8, 0.8, 6 ), y: [ 134.4, 136.6 ], top: round( x, z, 0.2, 0.2, 6 ), ...trim } ] ),
	],
};
