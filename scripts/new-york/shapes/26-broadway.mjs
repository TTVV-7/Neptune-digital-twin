import { box, cut, loft, round, stack } from '../shape.mjs';

// 26 Broadway: a limestone office block bent along the curve of Broadway, and set square to the harbour above it
// a tower that ends in three storeys of columns, each smaller than the last, a steep stepped pyramid and on that a great dark oil lamp.
const stone = { style: 'granite', wall: '#d0c7b3', floor: 3.8, bay: 2.8 }, plain = { finish: 'stone', wall: '#d3cab6' };
const columns = { style: 'piers_glass', wall: '#d6cdba', bay: 3 };
const X = 7, Z = 1.8, square = r => box( X - r, Z - r, X + r, Z + r ), eight = ( r, c = 3.4 ) => cut( X - r, Z - r, X + r, Z + r, c );
export default {
	id: '26-broadway', at: [ 40.705298, - 74.012989 ], heading: 21.8, pieces: [
		{ ring: [ [ - 21, 4.6 ], [ - 27.1, - 13 ], [ 3, - 25.5 ], [ 9.2, - 27 ], [ 19.9, - 28.3 ], [ 19.9, 32.6 ], [ - 8.6, 33.2 ], [ - 11.8, 31.1 ], [ - 17.6, 14.4 ] ], y: [ 0, 12 ], style: 'gothic', wall: '#c9c0ad', floor: 12, bay: 6 },
		{ ring: [ [ - 20.6, 4.6 ], [ - 26.6, - 12.7 ], [ 3, - 25.1 ], [ 9.2, - 26.6 ], [ 19.6, - 27.9 ], [ 19.6, 32.2 ], [ - 8.4, 32.8 ], [ - 11.5, 30.8 ], [ - 17.2, 14.4 ] ], y: [ 12, 54 ], ...stone },
		{ ring: [ [ - 16.8, 2.2 ], [ - 21.8, - 14 ], [ 3.2, - 24.4 ], [ 9.4, - 25.8 ], [ 19.2, - 27 ], [ 19.2, 28.8 ], [ - 7, 29.8 ], [ - 13, 13.6 ] ], y: [ 54, 78 ], ...stone },
		{ ring: box( - 6.2, - 20, 19, 22.4 ), y: [ 78, 87 ], ...stone },
		{ ring: box( - 3, - 18.6, 17.2, 21.6 ), y: [ 87, 104 ], ...stone },
		{ ring: eight( 12.8 ), y: [ 87, 123 ], ...stone },
		{ ring: eight( 12 ), y: [ 123, 133 ], ...columns, floor: 10 },
		{ ring: eight( 12.6 ), y: [ 133, 134.4 ], ...plain },
		{ ring: square( 8.6 ), y: [ 134.4, 139.4 ], ...columns, floor: 5 },
		{ ring: square( 6.3 ), y: [ 139.4, 143.4 ], ...columns, floor: 4 },
		...stack( [ [ square( 5.7 ), 145 ], [ square( 4.8 ), 146.6 ], [ square( 3.9 ), 148.2 ], [ square( 3 ), 149.8 ] ], plain, 143.4 ),
		...loft( [ [ round( X, Z, 2, 2, 8 ), 149.8 ], [ round( X, Z, 1.3, 1.3, 8 ), 152 ], [ round( X, Z, 2.1, 2.1, 8 ), 154.2 ], [ round( X, Z, 1.8, 1.8, 8 ), 155.8 ], [ round( X, Z, 0.5, 0.5, 8 ), 158.5 ] ], { finish: 'metal', wall: '#54564f' } ),
	],
};
