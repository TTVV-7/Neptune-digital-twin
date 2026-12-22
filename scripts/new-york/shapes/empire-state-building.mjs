import { box, cut, loft, round } from '../shape.mjs';

// The Empire State Building: limestone with its windows in upright steel strips, the map's own setbacks (floors 5, 20, 24,
// 30, 72, 80, 84 and 86) evened out, and on top the mooring mast: four winged corners round a tall glass lantern, the round
// room of the 102nd floor, its dome and the antenna. x ahead: uptown; z right: Fifth Avenue.
const C = - 2.65, F = 3.7;	// (The tower stands a little back of the middle of its foot.)
const stone = { style: 'rockefeller', wall: '#f1e4cb', glass: 'grey', floor: F, bay: 4.3 };
const metal = { finish: 'metal', wall: '#c6cccf' }, dark = { finish: 'stone', wall: '#a9afb2' }, lamp = { finish: 'glow', wall: '#f3ead2' };
// A ring alike on all four sides from its corners in one quarter, [ how far out in x, in z ], from the x side round to the z side.
const four = q => { const back = [ ...q ].reverse(); return [ ...q, ...back.map( ( [ x, z ] ) => [ - x, z ] ), ...q.map( ( [ x, z ] ) => [ - x, - z ] ), ...back.map( ( [ x, z ] ) => [ x, - z ] ) ].map( ( [ x, z ] ) => [ C + x, z ] ); };
const at = ( ring, y0, y1, look ) => ( { ring, y: [ y0, y1 ], ...look } );
const mid = ( x0, z0, x1, z1 ) => box( C + x0, z0, C + x1, z1 );
// One of the mast's wings: a thin plate from its middle out to `out` m, along one of the diagonals.
const wing = ( k, out, half ) => { const a = Math.PI / 4 + k * Math.PI / 2, u = Math.cos( a ), v = Math.sin( a ); return [ [ 2.5, - half ], [ out, - half ], [ out, half ], [ 2.5, half ] ].map( ( [ r, s ] ) => [ C + r * u - s * v, r * v + s * u ] ); };
const drum = ( r, n = 16 ) => round( C, 0, r, r, n );
// (Every ring's corners run the way the game lights walls from outside: against the clock, seen from above.)
const outward = p => p.ring.reduce( ( s, [ x, z ], i, all ) => s + x * all[ ( i + 1 ) % all.length ][ 1 ] - all[ ( i + 1 ) % all.length ][ 0 ] * z, 0 ) > 0 ? { ...p, ring: [ ...p.ring ].reverse(), ...p.top && { top: [ ...p.top ].reverse() } } : p;

export default {
	id: 'empire-state-building', at: [ 40.748443, - 73.985657 ], heading: 29.1, pieces: [
		// The five floors along the pavement, and the tall doorway on Fifth Avenue between its stone piers.
		at( box( - 29.7, - 64.6, 29.8, 64.6 ), 0, 18.5, stone ),
		at( box( - 6.4, 63, 6.4, 65 ), 0, 15, { style: 'piers_glass', wall: '#8b8f90', glass: 'black', floor: 5, bay: 2.1 } ),
		...[ - 7.6, - 2.4, 2.4, 7.6 ].map( x => at( box( x - 0.8, 62.6, x + 0.8, 65.7 ), 0, 17, { finish: 'stone', wall: '#e9dfcb' } ) ),
		at( box( - 9.2, 62.6, 9.2, 65.9 ), 17, 20.5, { finish: 'stone', wall: '#e9dfcb' } ),
		// The awnings of steel over the doors on 33rd and 34th Street.
		...[ - 30, 30 ].flatMap( z => [ at( box( 27.9, z - 5, 31.5, z + 5 ), 4.4, 5.4, metal ), at( box( - 31.3, z - 5, - 27.9, z + 5 ), 4.4, 5.4, metal ) ] ),
		// The setbacks.
		at( four( [ [ 20.7, 14 ], [ 25.1, 14 ], [ 25.1, 35.4 ], [ 20.7, 35.4 ], [ 20.7, 46.9 ] ] ), 18.5, 74, stone ),
		at( four( [ [ 20.7, 14 ], [ 25.1, 14 ], [ 25.1, 35.4 ], [ 7.3, 35.4 ], [ 7.3, 33.9 ] ] ), 74, 88.8, stone ),
		at( four( [ [ 20.7, 27.8 ], [ 14.2, 27.8 ], [ 14.2, 33.8 ] ] ), 88.8, 114.7, stone ),
		at( four( [ [ 14.4, 9 ], [ 20.7, 9 ], [ 20.7, 27.8 ] ] ), 114.7, 255.3, stone ),
		at( four( [ [ 14.4, 11.1 ], [ 18.6, 11.1 ], [ 18.6, 25.8 ] ] ), 255.3, 288.6, stone ),
		at( cut( C - 14.4, - 22.5, C + 14.4, 22.5, 2.3 ), 288.6, 310.8, stone ),
		at( cut( C - 13.3, - 21.6, C + 13.3, 21.6, 2 ), 310.8, 321.9, stone ),
		// The open-air deck's room, stepping up to the mast.
		at( cut( C - 9.4, - 13.5, C + 9.4, 13.5, 2 ), 321.9, 327.5, { style: 'piers_glass', wall: '#c9cbc8', glass: 'smoke', floor: 5.5, bay: 2.4 } ),
		at( cut( C - 8.2, - 9.6, C + 8.2, 9.6, 2 ), 327.5, 332, metal ),
		// The mast: the glass between its wings, lit at night.
		at( drum( 4.7, 12 ), 332, 369, { style: 'glass_fins', wall: '#c3c8cb', glass: 'silver', floor: 3.7, bay: 1.2 } ),
		...[ 0, 1, 2, 3 ].flatMap( k => { const a = k * Math.PI / 2, x = Math.round( Math.cos( a ) ), z = Math.round( Math.sin( a ) ), s = 0.9;
			return [ at( x ? mid( x * 4.2 - 0.9, - s, x * 4.2 + 0.9, s ) : mid( - s, z * 4.2 - 0.9, s, z * 4.2 + 0.9 ), 332, 366, lamp ) ]; } ),
		...[ 0, 1, 2, 3 ].flatMap( k => [
			{ ring: wing( k, 9.2, 1.1 ), y: [ 332, 345 ], top: wing( k, 8.4, 1 ), ...metal },
			{ ring: wing( k, 7.6, 1 ), y: [ 345, 358 ], top: wing( k, 6.9, 0.9 ), ...metal },
			{ ring: wing( k, 6.2, 0.9 ), y: [ 358, 368 ], top: wing( k, 5.2, 0.8 ), ...metal } ] ),
		// The 101st and 102nd floors, and the dome.
		{ ring: drum( 5 ), y: [ 368, 370 ], top: drum( 6 ), ...metal },
		at( drum( 6 ), 370, 371.6, metal ),
		at( drum( 5.1 ), 371.6, 374.4, lamp ),
		...loft( [ [ drum( 5.7 ), 374.4 ], [ drum( 5.1 ), 376.4 ], [ drum( 3.7 ), 379 ], [ drum( 2 ), 381 ] ], { finish: 'stone', wall: '#c9cecf' } ),
		// The antenna.
		at( drum( 1.5, 8 ), 381, 388, dark ),
		at( drum( 2.3, 8 ), 388, 392, metal ),
		at( drum( 1.4, 8 ), 392, 397, dark ),
		at( drum( 1.9, 8 ), 397, 408, metal ),
		at( drum( 1, 8 ), 408, 421, dark ),
		{ ring: drum( 0.7, 6 ), y: [ 421, 443.2 ], top: drum( 0.15, 6 ), ...metal },
	].map( outward ),
};
