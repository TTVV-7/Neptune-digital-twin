import { box } from '../shape.mjs';

// 100 Eleventh Avenue: a tower whose curved side to the river is a mosaic of glass panes in many blues, no two alike in
// size or slant; behind it walls of black brick with scattered windows. x ahead: uptown; z left: the river.
const panes = { style: 'glass_blue', wall: '#aebbc0', glass: 'teal', floor: 3.3, bay: 3 }, black = { style: 'white_brick', wall: '#3d3b3a', glass: 'grey', floor: 3.3, bay: 4.6 };
const at = ( ring, y0, y1, look ) => ( { ring, y: [ y0, y1 ], ...look } );
const curve = [ [ 14.3, - 26.3 ], [ 4.5, - 22.4 ], [ - 5.5, - 18.2 ], [ - 7.3, - 16.3 ], [ - 8.8, - 13.6 ], [ - 9.5, - 10.6 ], [ - 9.5, 2 ], [ - 9.3, 17.2 ] ];

// (Every ring's corners run the way the game lights walls from outside: against the clock, seen from above.)
const outward = p => p.ring.reduce( ( s, [ x, z ], i, all ) => s + x * all[ ( i + 1 ) % all.length ][ 1 ] - all[ ( i + 1 ) % all.length ][ 0 ] * z, 0 ) > 0 ? { ...p, ring: [ ...p.ring ].reverse(), ...p.top && { top: [ ...p.top ].reverse() } } : p;

export default {
	id: 'eleventh-avenue-100', at: [ 40.746153, - 74.007583 ], heading: 29, pieces: [
		// The low outer screen along the street with the garden behind it.
		at( [ [ 14.3, - 28.9 ], [ 14.3, - 26 ], [ - 5.4, - 17.8 ], [ - 9.2, - 10.8 ], [ - 9, 17.2 ], [ - 13.9, 17.2 ], [ - 13.5, - 17.6 ] ], 0, 19.8, { ...panes, glass: 'silver' } ),
		at( [ ...curve, [ - 7, 17.2 ], [ - 7, - 9 ], [ - 3, - 15.6 ], [ 14.3, - 22.6 ] ], 0, 76, panes ),
		at( [ [ 14.2, - 23.4 ], [ 14.2, - 8 ], [ 2.4, 0 ], [ 2.2, 17 ], [ - 7.4, 17 ], [ - 7.4, - 9.4 ], [ - 3.2, - 16 ] ], 0, 75.6, black ),
		at( box( - 4, 3, 2, 15 ), 75.6, 79, { finish: 'metal', wall: '#4a4d4f' } ),
	].map( outward ),
};
