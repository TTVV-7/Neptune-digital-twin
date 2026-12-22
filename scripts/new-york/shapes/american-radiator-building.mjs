import { box, cut, middle, shrink, spire } from '../shape.mjs';

// The American Radiator Building, 40 West 40th Street (a hotel now): a slim tower of black brick with its
// corners cut off, stepping in near the top, every step edged with gilded gothic points and the crown gold all over.
const black = { style: 'gothic', wall: '#2b2624', glass: 'black', floor: 3.75, bay: 3.1 }, gold = { finish: 'stone', wall: '#cda149' }, granite = { finish: 'stone', wall: '#2c2927' };
const steps = [ [ cut( - 8.3, 4.6, 15.1, 22.8, 2 ), 66 ], [ cut( - 4.6, 6, 13.9, 21.4, 2 ), 77 ], [ cut( - 1.8, 7.2, 12.8, 20.2, 2 ), 88 ], [ cut( 0, 8.6, 11.2, 18.8, 2 ), 95 ] ];
const post = ( [ x, z ], from, to, t = 0.55 ) => [ { ring: box( x - t, z - t, x + t, z + t ), y: [ from, to ], ...gold }, spire( box( x - t, z - t, x + t, z + t ), to, to + 2.4, gold ) ];
export default {
	id: 'american-radiator-building', at: [ 40.752833, - 73.983943 ], heading: 29.8, pieces: [
		// The low wing beside it, and the shop floors behind the black granite front.
		{ ring: box( - 17.2, - 21.2, 11, 4.8 ), y: [ 0, 26 ], ...black }, { ring: box( 9, - 20.9, 15.4, 4.4 ), y: [ 0, 17 ], ...black, bay: 4 },
		{ ring: box( 14.4, - 21.2, 15.8, 4.4 ), y: [ 16.6, 17.8 ], ...gold },
		{ ring: box( - 14.4, 4.4, 15.5, 23.1 ), y: [ 0, 15 ], ...black, floor: 5, bay: 4.6 }, { ring: box( - 14.4, 4.6, - 6, 22.9 ), y: [ 15, 25 ], ...black },
		{ ring: box( 14.4, 4.1, 15.9, 23.4 ), y: [ 14.4, 16 ], ...gold },
		// The shaft and its steps, a gold edge to each, and points at their corners.
		...steps.map( ( [ ring, to ], i ) => ( { ring, y: [ i ? steps[ i - 1 ][ 1 ] : 15, to ], ...black } ) ),
		...steps.map( ( [ ring, to ] ) => ( { ring: shrink( ring, 1.035 ), y: [ to - 1.1, to + 0.5 ], ...gold } ) ),
		...steps.slice( 0, 3 ).flatMap( ( [ ring, to ] ) => [ 0, 2, 4, 6 ].flatMap( i => post( middle( [ ring[ i ], ring[ i + 1 ], ...[ 0, 1 ].map( k => shrink( ring, 0.95 )[ i + k ] ) ] ), to - 5, to + 1.8 ) ) ),
		// Black brick piers up the middle of the front and back, gilded at the tips.
		...[ 10.6, 13.7, 16.8 ].flatMap( z => [ { ring: box( 12, z - 0.5, 15.6, z + 0.5 ), y: [ 16, 66 ], ...granite }, spire( box( 13.8, z - 0.5, 15, z + 0.5 ), 66, 69.6, gold ) ] ),
		// The crown.
		{ ring: cut( 1.6, 10, 9.6, 17.4, 1.8 ), y: [ 95, 100.5 ], finish: 'glow', wall: '#e0b04e' },
		...[ 0, 1, 2, 3, 4, 5, 6, 7 ].flatMap( i => post( shrink( cut( 1.1, 9.5, 10.1, 17.9, 2.2 ), 1 )[ i ], 95, 99.6, 0.45 ) ),
		spire( cut( 2, 10.4, 9.2, 17, 1.6 ), 100.5, 103.6, gold ),
	],
};
