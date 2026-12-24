import { box, gabled, loft, round, shrink, spire } from '../shape.mjs';

// The Sherry-Netherland: brown brick stepping back to a slim tower, its top a French castle's: a steep copper roof
// between tall chimneys, a gable on every side, and a needle of a spire.
const brick = { style: 'prewar', wall: '#a08a70', glass: 'smoke', floor: 3.4, bay: 3.6 }, trim = { finish: 'stone', wall: '#b39d7c' }, copper = { finish: 'ribs', wall: '#86b09c' }, dark = { finish: 'metal', wall: '#2c3134' };
const walls = ( x0, z0, x1, z1, from, to ) => ( { ring: box( x0, z0, x1, z1 ), y: [ from, to ], ...brick } );
const band = ( x0, z0, x1, z1, y, h = 0.8, out = 0.5 ) => ( { ring: box( x0 - out, z0 - out, x1 + out, z1 + out ), y: [ y, y + h ], ...trim } );
const T = [ - 10, - 14, 8.7, 4.7 ], cx = - 0.65, cz = - 4.65;
// (A pavilion with three tall arches on each corner of the first terrace.)
const pavilion = ( x, z ) => [ walls( x - 3, z - 3, x + 3, z + 3, 70, 80 ), band( x - 3, z - 3, x + 3, z + 3, 80 ), { ring: box( x - 2, z - 2, x + 2, z + 2 ), y: [ 80.8, 82.6 ], top: shrink( box( x - 2, z - 2, x + 2, z + 2 ), 0.5 ), ...copper } ];
export default {
	id: 'sherry-netherland', at: [ 40.764309, - 73.97253 ], heading: 29, pieces: [
		walls( - 14.7, - 18.6, 14.8, 18.5, 0, 72 ),
		{ ring: box( - 14.9, - 18.8, 15, 18.7 ), y: [ 0, 14 ], style: 'civic', wall: '#d6c8ab', glass: 'smoke', floor: 6.4, bay: 4.2 }, band( - 14.7, - 18.6, 14.8, 18.5, 14, 1, 0.8 ), band( - 14.7, - 18.6, 14.8, 18.5, 68 ), band( - 14.7, - 18.6, 14.8, 18.5, 72 ),
		...pavilion( - 11.4, - 15.2 ), ...pavilion( - 11.4, 15.2 ), ...pavilion( 11.4, - 15.2 ),
		walls( - 12.4, - 16, 13.4, 16.4, 72, 80 ), band( - 12.4, - 16, 13.4, 16.4, 80 ), walls( - 11, - 15, 12, 12, 80, 88 ), band( - 11, - 15, 12, 12, 88 ),
		walls( ...T, 88, 137 ), band( ...T, 131.6, 1.2, 1.1 ), band( ...T, 141 ), { ring: box( - 9.6, - 13.6, 8.3, 4.3 ), y: [ 137, 141 ], ...brick },
		// (Its beasts, leaning out under the gallery.)
		...[ - 7, - 0.65, 5.7 ].flatMap( v => [ { ring: box( v - 0.3, - 16.4, v + 0.3, - 13 ), y: [ 130.4, 131 ], ...copper }, { ring: box( v - 0.3, 3.7, v + 0.3, 7 ), y: [ 130.4, 131 ], ...copper } ] ),
		...loft( [ [ box( - 8.4, - 12.4, 7.1, 3.1 ), 141.8 ], [ box( - 4.4, - 8.4, 3.1, - 0.9 ), 154 ], [ box( - 1.7, - 5.7, 0.4, - 3.6 ), 157 ] ], copper ),
		...gabled( - 10, cz - 3.4, 8.7, cz + 3.4, 141.8, 152, copper, trim ), ...gabled( cx - 3.4, - 14, cx + 3.4, 4.7, 141.8, 152, copper, trim, 'z' ),
		...[ [ - 9.7, - 9.3, 0, 1 ], [ 8, 8.8, 0, 1 ] ].flatMap( ( [ a, b ] ) => [ - 1.4, 0, 1.4 ].map( v => ( { ring: box( a - ( a < 0 ? 0.5 : 0 ), cz + v - 0.45, b + ( a < 0 ? 0 : 0.2 ), cz + v + 0.45 ), y: [ 143, 146.4 ], ...dark } ) ) ),
		...[ - 14.2, 4 ].flatMap( a => [ - 1.4, 0, 1.4 ].map( v => ( { ring: box( cx + v - 0.45, a, cx + v + 0.45, a + 0.9 ), y: [ 143, 146.4 ], ...dark } ) ) ),
		// The chimneys on its corners.
		...[ [ - 8.6, - 12.6 ], [ - 8.6, 3.3 ], [ 7.3, - 12.6 ], [ 7.3, 3.3 ] ].flatMap( ( [ x, z ] ) => [ { ring: box( x - 1.3, z - 1.3, x + 1.3, z + 1.3 ), y: [ 141, 149.4 ], ...trim }, { ring: box( x - 1.6, z - 1.6, x + 1.6, z + 1.6 ), y: [ 149.4, 150.2 ], ...trim } ] ),
		{ ring: round( cx, cz, 1.3, 1.3, 8 ), y: [ 157, 160 ], ...copper }, { ring: round( cx, cz, 2, 2, 8 ), y: [ 160, 160.7 ], ...copper }, { ring: round( cx, cz, 1, 1, 8 ), y: [ 160.7, 163.4 ], ...copper },
		spire( round( cx, cz, 1.5, 1.5, 8 ), 163.4, 173.6, copper ),
	],
};
