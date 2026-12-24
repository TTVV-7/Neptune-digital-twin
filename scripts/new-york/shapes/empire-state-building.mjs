import { box } from '../shape.mjs';

// The Empire State Building: limestone with its windows in upright steel strips, the map's own setbacks (floors 5, 20, 24,
// 30 and 72) evened out. Its top, the mooring mast and the doorway on Fifth Avenue are a model that stands on this
// ( scripts/blender/new_york_towers.py ). x ahead: uptown; z right: Fifth Avenue.
const C = - 2.65, F = 3.7;	// (The tower stands a little back of the middle of its foot.)
const stone = { style: 'rockefeller', wall: '#f1e4cb', glass: 'grey', floor: F, bay: 4.3 };
const metal = { finish: 'metal', wall: '#c6cccf' };
// A ring alike on all four sides from its corners in one quarter, [ how far out in x, in z ], from the x side round to the z side.
const four = q => { const back = [ ...q ].reverse(); return [ ...q, ...back.map( ( [ x, z ] ) => [ - x, z ] ), ...q.map( ( [ x, z ] ) => [ - x, - z ] ), ...back.map( ( [ x, z ] ) => [ x, - z ] ) ].map( ( [ x, z ] ) => [ C + x, z ] ); };
const at = ( ring, y0, y1, look ) => ( { ring, y: [ y0, y1 ], ...look } );
// (Every ring's corners run the way the game lights walls from outside: against the clock, seen from above.)
const outward = p => p.ring.reduce( ( s, [ x, z ], i, all ) => s + x * all[ ( i + 1 ) % all.length ][ 1 ] - all[ ( i + 1 ) % all.length ][ 0 ] * z, 0 ) > 0 ? { ...p, ring: [ ...p.ring ].reverse(), ...p.top && { top: [ ...p.top ].reverse() } } : p;

export default {
	id: 'empire-state-building', at: [ 40.748443, - 73.985657 ], heading: 29.1, pieces: [
		// The five floors along the pavement.
		at( box( - 29.7, - 64.6, 29.8, 64.6 ), 0, 18.5, stone ),
		// The awnings of steel over the doors on 33rd and 34th Street.
		...[ - 30, 30 ].flatMap( z => [ at( box( 27.9, z - 5, 31.5, z + 5 ), 4.4, 5.4, metal ), at( box( - 31.3, z - 5, - 27.9, z + 5 ), 4.4, 5.4, metal ) ] ),
		// The setbacks.
		at( four( [ [ 20.7, 14 ], [ 25.1, 14 ], [ 25.1, 35.4 ], [ 20.7, 35.4 ], [ 20.7, 46.9 ] ] ), 18.5, 74, stone ),
		at( four( [ [ 20.7, 14 ], [ 25.1, 14 ], [ 25.1, 35.4 ], [ 7.3, 35.4 ], [ 7.3, 33.9 ] ] ), 74, 88.8, stone ),
		at( four( [ [ 20.7, 27.8 ], [ 14.2, 27.8 ], [ 14.2, 33.8 ] ] ), 88.8, 114.7, stone ),
		at( four( [ [ 14.4, 9 ], [ 20.7, 9 ], [ 20.7, 27.8 ] ] ), 114.7, 255.3, stone ),
		// (From the 72nd floor up, and its doorway on Fifth Avenue: a model, new_york_towers.py.)
	].map( outward ),
};
