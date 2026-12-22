import { box } from '../shape.mjs';

// Eleven Madison (the Metropolitan Life North Building): the map's stepped stump stands as it is; these are the tall
// arched porches cut in its four corners.
const stone = { finish: 'stone', wall: '#ded5c3' }, dark = { finish: 'stone', wall: '#2f2f2f' };
const X = [ - 29.4, 29.7 ], Z = [ - 63.9, 63.8 ];
// A piece on a wall that faces along x (or z), from u0 to u1 m along it.
const on = ( along, wall, s, u0, u1, out ) => along ? box( wall - s, u0, wall + s * out, u1 ) : box( u0, wall - s, u1, wall + s * out );
const arch = ( along, wall, s, u ) => [
	{ ring: on( along, wall, s, u - 4.4, u + 4.4, 0.35 ), y: [ 0, 17.6 ], ...stone },
	{ ring: on( along, wall, s, u - 3.2, u + 3.2, 0.6 ), y: [ 0, 12 ], ...dark },
	{ ring: on( along, wall, s, u - 3.2, u + 3.2, 0.6 ), y: [ 12, 14.2 ], top: on( along, wall, s, u - 2.4, u + 2.4, 0.6 ), ...dark },
	{ ring: on( along, wall, s, u - 2.4, u + 2.4, 0.6 ), y: [ 14.2, 15.4 ], top: on( along, wall, s, u - 0.9, u + 0.9, 0.6 ), ...dark } ];
// (Every ring's corners run the way the game lights walls from outside: against the clock, seen from above.)
const outward = p => p.ring.reduce( ( s, [ x, z ], i, all ) => s + x * all[ ( i + 1 ) % all.length ][ 1 ] - all[ ( i + 1 ) % all.length ][ 0 ] * z, 0 ) > 0 ? { ...p, ring: [ ...p.ring ].reverse(), ...p.top && { top: [ ...p.top ].reverse() } } : p;

export default {
	id: 'eleven-madison-arches', at: [ 40.74151, - 73.986488 ], heading: 29, own: true, pieces: X.flatMap( ( x, i ) => Z.flatMap( ( z, j ) => {

		const s = i ? 1 : - 1, t = j ? 1 : - 1;
		return [ ...arch( true, x, s, z - t * 5.2 ), ...arch( false, z, t, x - s * 5.2 ) ];

	} ) ).map( outward ),
};
