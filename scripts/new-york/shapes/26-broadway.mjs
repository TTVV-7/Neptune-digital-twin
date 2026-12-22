import { box, cut, loft, round, stack } from '../shape.mjs';

// 26 Broadway: a limestone office block bent along the curve of Broadway, and set square to the harbour above it
// a tower with a row of columns near its top, a stepped pyramid and on that a great stone oil lamp.
const stone = { style: 'granite', wall: '#d0c7b3', floor: 3.8, bay: 2.8 }, plain = { finish: 'stone', wall: '#d3cab6' };
const X = 7, Z = 1.8, eight = ( r, c = 3.4 ) => cut( X - r, Z - r, X + r, Z + r, c );
export default {
	id: '26-broadway', at: [ 40.705298, - 74.012989 ], heading: 21.8, pieces: [
		{ ring: [ [ - 21, 4.6 ], [ - 27.1, - 13 ], [ 3, - 25.5 ], [ 9.2, - 27 ], [ 19.9, - 28.3 ], [ 19.9, 32.6 ], [ - 8.6, 33.2 ], [ - 11.8, 31.1 ], [ - 17.6, 14.4 ] ], y: [ 0, 12 ], style: 'gothic', wall: '#c9c0ad', floor: 12, bay: 6 },
		{ ring: [ [ - 20.6, 4.6 ], [ - 26.6, - 12.7 ], [ 3, - 25.1 ], [ 9.2, - 26.6 ], [ 19.6, - 27.9 ], [ 19.6, 32.2 ], [ - 8.4, 32.8 ], [ - 11.5, 30.8 ], [ - 17.2, 14.4 ] ], y: [ 12, 54 ], ...stone },
		{ ring: [ [ - 16.8, 2.2 ], [ - 21.8, - 14 ], [ 3.2, - 24.4 ], [ 9.4, - 25.8 ], [ 19.2, - 27 ], [ 19.2, 28.8 ], [ - 7, 29.8 ], [ - 13, 13.6 ] ], y: [ 54, 78 ], ...stone },
		{ ring: box( - 6.2, - 20, 19, 22.4 ), y: [ 78, 87 ], ...stone },
		{ ring: box( - 3, - 18.6, 17.2, 21.6 ), y: [ 87, 104 ], ...stone },
		{ ring: eight( 12.8 ), y: [ 87, 121 ], ...stone },
		{ ring: eight( 12 ), y: [ 121, 135 ], style: 'piers_glass', wall: '#d6cdba', floor: 7, bay: 2.8 },
		{ ring: eight( 12.7 ), y: [ 135, 137.6 ], ...plain },
		...stack( [ [ eight( 9.8 ), 140.6 ], [ eight( 8.2 ), 143.2 ], [ eight( 6.7, 2.6 ), 145.8 ], [ eight( 5.2, 2 ), 148.4 ], [ eight( 3.7, 1.4 ), 151 ] ], plain, 137.6 ),
		...loft( [ [ round( X, Z, 1.5, 1.5, 8 ), 151 ], [ round( X, Z, 1.1, 1.1, 8 ), 152.4 ], [ round( X, Z, 2.6, 2.6, 8 ), 154.6 ], [ round( X, Z, 2.2, 2.2, 8 ), 156 ], [ round( X, Z, 0.4, 0.4, 8 ), 158.5 ] ], { finish: 'metal', wall: '#8b8a7c' } ),
	],
};
