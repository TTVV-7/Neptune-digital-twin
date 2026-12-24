import { box, cut, loft, round, shrink } from '../shape.mjs';

// The Ansonia: a Paris apartment house grown to seventeen floors on Broadway, pale and full of balconies, with round
// towers on its corners under domes, and a deep slate roof edged in green copper.
const brick = { style: 'prewar', wall: '#cdc8be', glass: 'smoke', floor: 3.6, bay: 3.6 }, base = { style: 'civic', wall: '#d8d1c2', glass: 'smoke', floor: 5, bay: 4 }, trim = { finish: 'stone', wall: '#dad3c4' }, slate = { finish: 'ribs', wall: '#626b6e' }, copper = { finish: 'ribs', wall: '#6fa88e' }, dark = { finish: 'metal', wall: '#30383c' };
const block = [ [ - 19, - 4.5 ], [ - 20, - 7.1 ], [ - 29.5, - 9.9 ], [ - 25.1, - 25.9 ], [ - 13.6, - 22.6 ], [ - 10.6, - 33.1 ], [ - 22.6, - 36.7 ], [ - 17.7, - 53.2 ], [ 9.8, - 45.1 ], [ 2.2, - 19 ], [ 5.3, - 17.8 ], [ 6.2, - 21.9 ], [ 10.7, - 20.6 ], [ 9.3, - 16.6 ], [ 12.3, - 15.8 ], [ 18.8, - 40.3 ], [ 44.7, - 33.5 ], [ 41.9, - 22.1 ], [ 29.5, - 25.2 ], [ 28.4, - 20.3 ], [ 40.3, - 17.1 ], [ 36.9, - 4.3 ], [ 25, - 7.3 ], [ 23.7, - 2.9 ], [ 35.2, 0.4 ], [ 30.9, 16.8 ], [ 29.1, 19 ], [ - 7.1, 19 ], [ - 29.6, 20.4 ], [ - 32.7, 21.1 ], [ - 35.2, 19.9 ], [ - 36.7, 17.9 ], [ - 36.9, 15.2 ], [ - 31.8, - 1.9 ], [ - 20.7, 1.5 ] ];
const bar = [ [ - 32, 0.6 ], [ 33.6, 1.4 ], [ 30, 18.4 ], [ - 33.6, 19.2 ] ], west = [ [ - 17, - 51.6 ], [ 8.4, - 44.2 ], [ - 1.6, - 9 ], [ - 27, - 16 ] ], north = [ [ 19.4, - 38.8 ], [ 43.2, - 32.6 ], [ 34, 2 ], [ 11, - 5 ] ];
const mansard = ring => [ { ring, y: [ 53.2, 61.6 ], top: shrink( ring, 0.84 ), ...slate }, { ring: shrink( ring, 0.86 ), y: [ 61.6, 62.6 ], ...copper } ];
const tower = ( x, z, h ) => [
	{ ring: round( x, z, 5.4, 5.4, 16 ), y: [ 0, 57 + h ], ...brick }, { ring: round( x, z, 5.6, 5.6, 16 ), y: [ 0, 14 ], ...base }, ...[ 14, 25, 39.6, 50.4, 57 + h ].map( y => ( { ring: round( x, z, 6.3, 6.3, 16 ), y: [ y, y + 0.8 ], ...trim } ) ),
	...loft( [ [ round( x, z, 5.2, 5.2, 16 ), 57.8 + h ], [ round( x, z, 5, 5, 16 ), 60.4 + h ], [ round( x, z, 3.8, 3.8, 16 ), 63 + h ], [ round( x, z, 1.9, 1.9, 16 ), 64.6 + h ] ], slate ),
	{ ring: round( x, z, 1.7, 1.7, 8 ), y: [ 64.6 + h, 67.4 + h ], ...trim }, ...loft( [ [ round( x, z, 2.1, 2.1, 8 ), 67.4 + h ], [ round( x, z, 1.4, 1.4, 8 ), 68.8 + h ], [ round( x, z, 0.1, 0.1, 8 ), 71 + h ] ], copper ),
];
export default {
	id: 'ansonia', at: [ 40.7801, - 73.98208 ], heading: 13.7, pieces: [
		{ ring: block, y: [ 0, 52 ], ...brick }, { ring: box( - 30, 4, 30.4, 19.9 ), y: [ 0, 14 ], ...base }, ...[ 14, 25, 39.6 ].map( y => ( { ring: box( - 30, 4, 30.6, 20.6 ), y: [ y, y + 0.7 ], ...trim } ) ),
		{ ring: box( - 32, 3, 32.4, 20.9 ), y: [ 52, 53.2 ], ...trim }, { ring: shrink( west, 1.03 ), y: [ 52, 53.2 ], ...trim }, { ring: shrink( north, 1.03 ), y: [ 52, 53.2 ], ...trim },
		...mansard( bar ), ...mansard( west ), ...mansard( north ),
		...Array.from( { length: 11 }, ( _, i ) => - 24 + i * 4.7 ).flatMap( x => [ { ring: box( x - 1.2, 16, x + 1.2, 19 ), y: [ 53.2, 57 ], ...trim }, { ring: box( x - 0.7, 17, x + 0.7, 19.2 ), y: [ 53.8, 56.4 ], ...dark }, { ring: box( x - 1.4, 15.8, x + 1.4, 19.2 ), y: [ 57, 58.4 ], top: shrink( box( x - 1.4, 15.8, x + 1.4, 19.2 ), 0.4 ), ...copper } ] ),
		...tower( - 32, 15.8, 2.4 ), ...tower( 28.6, 14.8, 0 ),
	],
};
