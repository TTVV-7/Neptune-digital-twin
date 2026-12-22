import { box } from '../shape.mjs';

// The Whitney Museum: pale blue-grey steel plates in upright strips, a heavy block held over a glass ground floor, a great
// window to the river, and on the other side the floors stepping back in terraces with outdoor stairs.
// x ahead: north; z right: east, the High Line (the river is on the left).
const steel = { finish: 'ribs', wall: '#b4c0c7' }, pale = { finish: 'ribs', wall: '#c6d0d5' }, glass = { style: 'glass_fins', wall: '#a9b4ba', glass: 'smoke', floor: 5.8, bay: 1.6 }, dark = { finish: 'metal', wall: '#5d666b' };
const at = ( ring, y0, y1, look, top ) => ( { ring, y: [ y0, y1 ], ...top && { top }, ...look } );
// One of the floors over the lower block, from the river side to z m east, its south wall leaning in.
const floor = ( z, x0, x1, y0, y1, look ) => at( [ [ x0, - 36.4 ], [ - 4, - 36.6 ], [ x1, - 22.4 ], [ x1, z ], [ x0, z ] ], y0, y1, look, [ [ x0 + 0.7, - 36.4 ], [ - 4, - 36.6 ], [ x1, - 22.4 ], [ x1, z ], [ x0 + 0.7, z ] ] );

// (Every ring's corners run the way the game lights walls from outside: against the clock, seen from above.)
const outward = p => p.ring.reduce( ( s, [ x, z ], i, all ) => s + x * all[ ( i + 1 ) % all.length ][ 1 ] - all[ ( i + 1 ) % all.length ][ 0 ] * z, 0 ) > 0 ? { ...p, ring: [ ...p.ring ].reverse(), ...p.top && { top: [ ...p.top ].reverse() } } : p;

export default {
	id: 'whitney-museum', at: [ 40.739632, - 74.009003 ], heading: 2.5, pieces: [
		// The glass ground floor, and columns under the block's edge on Gansevoort Street.
		at( [ [ - 11.5, - 33 ], [ - 3.5, - 33.5 ], [ 17.5, - 20.5 ], [ 17.5, 19 ], [ 5.5, 19 ], [ 5.2, 44 ], [ - 11.5, 44 ] ], 0, 5.8, glass ),
		...[ - 28, - 10, 8, 26, 41 ].map( z => at( box( - 16.6, z - 0.4, - 15.8, z + 0.4 ), 0, 5.8, dark ) ),
		// The lower block, its window to the river, and strips of windows north and south.
		at( [ [ - 18.7, - 37.1 ], [ - 3.8, - 37.4 ], [ 19.6, - 22.7 ], [ 19.1, 20.6 ], [ 6.6, 20.5 ], [ 6.2, 45.2 ], [ - 18.8, 45.2 ] ], 5.8, 23.2, steel ),
		at( box( - 17, - 37.7, - 5.2, - 34 ), 16.6, 22.4, { ...glass, bay: 3 } ),
		at( box( - 19.1, - 20, - 16, 12 ), 12.6, 14.4, { ...glass, floor: 1.8 } ),
		at( box( - 19.1, 18, - 16, 45.6 ), 7.4, 11.4, { ...glass, floor: 4 } ),
		at( box( - 14, 42, 4, 45.6 ), 17.4, 22.4, glass ),
		// The upper floors, each shorter than the one under it, glass at the end toward its terrace.
		floor( 31, - 16.6, 6.2, 23.2, 29.4, pale ), at( box( - 14, 28, 4, 31.4 ), 23.2, 28.4, glass ),
		at( box( 6, - 22.4, 19, 20 ), 23.2, 36, steel ),
		floor( 18, - 15.6, 18.8, 29.4, 36, steel ), at( box( - 13, 15, 5, 18.4 ), 29.4, 34.8, glass ),
		floor( 4, - 14.4, 18.6, 36, 43, pale ), at( box( - 12, 1, 6, 4.4 ), 36, 41.6, glass ),
		at( [ [ 0, - 30 ], [ 18.4, - 21.6 ], [ 18.4, 8 ], [ 0, 8 ] ], 43, 50.5, steel ),
		at( box( 3, - 14, 8, - 9 ), 50.5, 54.5, dark ), at( box( 10, - 6, 15, - 1 ), 50.5, 54.5, dark ),
		// The stairs between the terraces: slanting runs of dark steel.
		...[ [ 33, 23.2, 29.4 ], [ 20, 29.4, 36 ], [ 6, 36, 43 ] ].map( ( [ z, y0, y1 ] ) => at( box( 0.5, z, 2.5, z + 9 ), y0, y1 + 0.9, dark, box( 0.5, z, 2.5, z + 0.6 ) ) ),
	].map( outward ),
};
