import { box } from '../shape.mjs';

// One Madison: a very thin shaft of dark bronze glass over 22nd and 23rd Street with stacks of paler glass rooms
// hung on its north and east sides, a dark gap between one stack and the next. x ahead: uptown; z right: Park Avenue.
const F = 3.5;
const dark = { style: 'glass_dark', wall: '#8d8f90', glass: 'smoke', floor: F, bay: 2.6 }, pale = { style: 'glass_fins', wall: '#f0f2f2', glass: 'silver', floor: F, bay: 2.2 };
const pod = [ [ - 6.8, 2 ], [ 6, 2 ], [ 6, - 8.6 ], [ 8.8, - 8.6 ], [ 8.8, 5.2 ], [ - 6.8, 5.2 ] ];
const stacks = [ [ 21, 42.7 ], [ 46, 67.2 ], [ 70.5, 91.7 ], [ 95, 116.2 ], [ 119.5, 140.7 ], [ 144, 165.2 ] ];
// (Every ring's corners run the way the game lights walls from outside: against the clock, seen from above.)
const outward = p => p.ring.reduce( ( s, [ x, z ], i, all ) => s + x * all[ ( i + 1 ) % all.length ][ 1 ] - all[ ( i + 1 ) % all.length ][ 0 ] * z, 0 ) > 0 ? { ...p, ring: [ ...p.ring ].reverse(), ...p.top && { top: [ ...p.top ].reverse() } } : p;

export default {
	id: 'one-madison', at: [ 40.740623, - 73.988052 ], heading: 28.8, pieces: [
		{ ring: [ [ - 28, 3.3 ], [ - 18.4, 3.2 ], [ - 18.4, - 12.2 ], [ 11.4, - 12.2 ], [ 11.4, 11.1 ], [ - 19.4, 11.1 ], [ - 19.4, 13.6 ], [ - 28, 13.6 ] ], y: [ 0, 6 * F ], ...dark, glass: 'grey' },
		{ ring: box( - 47, 3.4, - 28, 13.6 ), y: [ 0, 26 ], ...dark, glass: 'grey' },
		{ ring: box( - 8.7, - 12.1, 6.9, 2.7 ), y: [ 6 * F, 187.5 ], ...dark },
		{ ring: box( - 6.5, - 10, 4.7, 0.6 ), y: [ 187.5, 190 ], finish: 'metal', wall: '#6f7376' },
		...stacks.map( y => ( { ring: pod, y, ...pale } ) ),
	].map( outward ),
};
