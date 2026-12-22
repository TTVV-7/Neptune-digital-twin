import { box } from '../shape.mjs';

// The Standard, High Line: a hotel like an open book, two slabs of concrete and glass meeting at a bend, held seventeen metres
// up on heavy concrete legs with the old railway running through under it. x ahead: uptown; z left: the river.
const rooms = { style: 'eggcrate', wall: '#d3cec2', glass: 'sky', floor: 3.05, bay: 3.9 }, concrete = { finish: 'stone', wall: '#b9b3a7' }, brick = { style: 'loft', wall: '#a06a54', glass: 'smoke', floor: 5, bay: 5 };
const at = ( ring, y0, y1, look, top ) => ( { ring, y: [ y0, y1 ], ...top && { top }, ...look } );
const LOW = 17, HIGH = 70.4;

// (Every ring's corners run the way the game lights walls from outside: against the clock, seen from above.)
const outward = p => p.ring.reduce( ( s, [ x, z ], i, all ) => s + x * all[ ( i + 1 ) % all.length ][ 1 ] - all[ ( i + 1 ) % all.length ][ 0 ] * z, 0 ) > 0 ? { ...p, ring: [ ...p.ring ].reverse(), ...p.top && { top: [ ...p.top ].reverse() } } : p;

export default {
	id: 'the-standard', at: [ 40.740726, - 74.008021 ], heading: 29.5, pieces: [
		// What stands under it at the street.
		at( [ [ 23.4, - 22 ], [ 14.6, 13.1 ], [ 13.1, 16 ], [ - 13.8, 16.2 ], [ - 13.9, 10.5 ], [ - 17.8, 4.4 ], [ - 23.6, 6.1 ], [ - 28.7, - 6.5 ], [ - 28.6, - 12.9 ], [ 2.3, - 13.3 ], [ 2.3, - 52.7 ], [ 17.2, - 52.9 ], [ 34.3, - 44.8 ], [ 34.3, - 25.6 ] ], 0, 5, brick ),
		// The legs.
		...[ - 50, - 40, - 30, - 20 ].map( z => at( box( 9, z - 1.3, 16.4, z + 1.3 ), 5, LOW, concrete, box( 8.4, z - 0.9, 17, z + 0.9 ) ) ),
		at( [ [ 2.6, 6.6 ], [ 13.6, 3.4 ], [ 14.4, 6 ], [ 3.4, 9.2 ] ], 5, LOW, concrete ),
		// The two slabs, their blank concrete ends, and the frame round top and bottom.
		at( [ [ 8, - 52.6 ], [ 17.3, - 52.6 ], [ 17.3, - 17.6 ], [ 8.6, - 17.6 ] ], LOW, HIGH, rooms ),
		at( [ [ 8.6, - 17.6 ], [ 18.6, - 17.6 ], [ 14.6, 13 ], [ - 0.6, 13 ] ], LOW, HIGH, { ...rooms, glass: 'blue' } ),
		at( box( 7.7, - 53.1, 17.6, - 51.6 ), LOW - 0.4, HIGH + 1.6, concrete ),
		at( [ [ - 0.7, 12 ], [ 15.1, 12 ], [ 15, 13.5 ], [ - 1, 13.5 ] ], LOW - 0.4, HIGH + 1.6, concrete ),
		at( [ [ 7.6, - 53 ], [ 17.7, - 53 ], [ 17.7, - 17.6 ], [ 8.2, - 17.6 ] ], LOW - 0.8, LOW + 0.4, concrete ), at( [ [ 8.2, - 17.6 ], [ 19, - 17.6 ], [ 15, 13.4 ], [ - 1, 13.4 ] ], LOW - 0.8, LOW + 0.4, concrete ),
		at( [ [ 7.6, - 53 ], [ 17.7, - 53 ], [ 17.7, - 17.6 ], [ 8.2, - 17.6 ] ], HIGH, HIGH + 1.2, concrete ), at( [ [ 8.2, - 17.6 ], [ 19, - 17.6 ], [ 15, 13.4 ], [ - 1, 13.4 ] ], HIGH, HIGH + 1.2, concrete ),
		// The stairs' and lifts' tower behind the bend, and the glass rooms on the roof.
		at( box( 15.7, - 47.3, 23.4, - 23 ), 0, 74, { finish: 'stone', wall: '#aaa498' } ),
		at( box( 9, - 46, 16, - 26 ), HIGH + 1.2, 76.5, { style: 'glass_fins', wall: '#d5d8d8', glass: 'silver', floor: 5, bay: 2 } ),
		at( box( 16.4, - 44, 22, - 30 ), 74, 79, concrete ),
	].map( outward ),
};
