import { box, loft } from '../shape.mjs';

// One Vanderbilt: four glass towers in one, each leaning in as it goes up and each cut off at a slant at its own
// height, the innermost under a white needle. Pale bands between the floors. At the foot the glass is cut away at
// an angle toward Grand Central, over a clear hall.
const bands = { style: 'ribbon', wall: '#c4cbcb', glass: 'smoke', floor: 4.3, bay: 4.6 };
const crown = { style: 'glass_fins', wall: '#dbe3e6', glass: 'sky', floor: 4.3, bay: 1.5 };

// The four towers: corners at the ground and at the top (south-west, north-west, north-east, south-east).
const south = [ [ [ - 31.5, - 30.8 ], [ 19, - 28 ], [ 19, 28 ], [ - 31.5, 28.2 ] ], [ [ - 18.8, - 18.4 ], [ 15, - 17.9 ], [ 15, 12 ], [ - 19.2, 12 ] ], 304 ];
const east = [ [ [ - 22.3, 0 ], [ 23.8, 0 ], [ 23.6, 32.4 ], [ - 22.3, 32 ] ], [ [ - 16.5, 0 ], [ 16.4, 0 ], [ 16.2, 22.4 ], [ - 16.5, 21.6 ] ], 325 ];
const north = [ [ [ - 12, - 18.4 ], [ 25, - 18.2 ], [ 26, 21 ], [ - 12, 21 ] ], [ [ - 8.8, - 12.4 ], [ 20.2, - 12 ], [ 19.9, 5.7 ], [ - 9, 5.4 ] ], 344 ];
const middle = [ [ [ - 4.9, - 4.4 ], [ 13, - 4 ], [ 13, 13.8 ], [ - 5, 13.4 ] ], [ [ - 2.7, - 2.8 ], [ 12.1, - 2.4 ], [ 11.6, 12.2 ], [ - 2.9, 11.8 ] ], 382 ];
const between = ( [ foot, top, high ], y ) => foot.map( ( [ x, z ], i ) => [ x + ( top[ i ][ 0 ] - x ) * y / high, z + ( top[ i ][ 1 ] - z ) * y / high ] );
// From one height to another, and the slant on top (its `low` corners drawn over to the others).
const tower = ( t, from, change, rise, [ a, b ] ) => {

	const top = between( t, t[ 2 ] ), tip = top.map( ( q, i ) => i === a[ 0 ] ? top[ b[ 0 ] ] : i === a[ 1 ] ? top[ b[ 1 ] ] : q ).map( ( q, i ) => i === a[ 0 ] || i === a[ 1 ] ? [ q[ 0 ] + ( top[ i ][ 0 ] - q[ 0 ] ) * 0.04, q[ 1 ] + ( top[ i ][ 1 ] - q[ 1 ] ) * 0.04 ] : q );
	return [
		...change > from ? [ { ring: between( t, from ), y: [ from, change ], top: between( t, change ), ...bands } ] : [],
		{ ring: between( t, change ), y: [ change, t[ 2 ] ], top, ...crown },
		{ ring: top, y: [ t[ 2 ], t[ 2 ] + rise ], top: tip, ...crown },
	];

};
const cut = 34;
export default {
	id: 'one-vanderbilt', at: [ 40.752979, - 73.978532 ], heading: 28.3, pieces: [
		// The hall, set back under the slanting foot of the towers on the two sides toward the station.
		{ ring: [ [ - 21, - 30 ], [ 27, - 30 ], [ 24, 21 ], [ - 18, 19 ] ], y: [ 0, cut ], style: 'glass_fins', wall: '#b9c2c4', glass: 'clear', floor: 8.5, bay: 2.4 },
		{ ring: [ [ - 28.5, - 30.4 ], [ 18.6, - 27.8 ], [ 18.6, 18 ], [ - 19.6, 18 ] ], y: [ 13, cut ], top: between( south, cut ), ...bands },
		{ ring: [ [ - 18, 0 ], [ 23, 0 ], [ 23.4, 30.5 ], [ - 18, 20 ] ], y: [ 13, cut ], top: between( east, cut ), ...bands },
		// The lower block along Madison Avenue and round the corner of 43rd Street.
		{ ring: box( - 24.9, - 32.8, 29, - 26 ), y: [ 0, 73.1 ], ...bands },
		{ ring: box( 18, - 26, 28.9, 16.2 ), y: [ 0, 73.1 ], ...bands },
		...tower( south, cut, 290, 6, [ [ 1, 0 ], [ 2, 3 ] ] ),
		...tower( east, cut, 290, 7, [ [ 3, 2 ], [ 0, 1 ] ] ),
		...tower( north, cut, 290, 9, [ [ 0, 1 ], [ 3, 2 ] ] ),
		...tower( middle, 296, 296, 10, [ [ 0, 1 ], [ 3, 2 ] ] ),
		...loft( [ [ box( 5.4, 4.8, 9.4, 8.8 ), 382 ], [ box( 6, 5.4, 8.8, 8.2 ), 396 ], [ box( 7.1, 6.5, 7.7, 7.1 ), 427 ] ], { finish: 'metal', wall: '#e4e8ea' } ),
	],
};
