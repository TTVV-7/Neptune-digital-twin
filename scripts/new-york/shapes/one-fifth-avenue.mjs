import { box, cut } from '../shape.mjs';

// One Fifth Avenue: a hotel turned flats of 1927 at the foot of the avenue, brown brick with pale upright stripes, stepping
// in by cut corners to a tower with a small crown. x ahead: uptown; z left: Fifth Avenue.
const F = 3.15, brick = { style: 'deco', wall: '#b98a63', glass: 'smoke', floor: F, bay: 4 }, stone = { finish: 'stone', wall: '#d6c8ae' };
const at = ( ring, y0, y1, look ) => ( { ring, y: [ y0, y1 ], ...look } );
// (The block's corners, and the same drawn in d m with c m off each corner.)
const X = [ - 14.8, 22 ], Z = [ - 14.6, 15.6 ];
const step = ( d, c, y0, y1, look = brick ) => at( cut( X[ 0 ] + d, Z[ 0 ] + d, X[ 1 ] - d * 1.4, Z[ 1 ] - d, c ), y0, y1, look );

// (Every ring's corners run the way the game lights walls from outside: against the clock, seen from above.)
const outward = p => p.ring.reduce( ( s, [ x, z ], i, all ) => s + x * all[ ( i + 1 ) % all.length ][ 1 ] - all[ ( i + 1 ) % all.length ][ 0 ] * z, 0 ) > 0 ? { ...p, ring: [ ...p.ring ].reverse(), ...p.top && { top: [ ...p.top ].reverse() } } : p;

export default {
	id: 'one-fifth-avenue', at: [ 40.731877, - 73.996216 ], heading: 29, pieces: [
		at( box( X[ 0 ], Z[ 0 ], X[ 1 ], Z[ 1 ] ), 0, 3 * F, { ...brick, wall: '#e6d8bd' } ),
		step( 0.02, 1.6, 3 * F, 16 * F ),
		step( - 0.3, 1.6, 3 * F - 0.3, 3 * F + 0.6, stone ),
		step( 2.6, 2.4, 16 * F, 19 * F ), step( 2.3, 2.4, 19 * F - 0.6, 19 * F + 0.5, stone ),
		step( 5, 3.2, 19 * F, 24 * F ), step( 4.7, 3.2, 24 * F - 0.6, 24 * F + 0.5, stone ),
		step( 7, 2.6, 24 * F, 26 * F ), step( 6.7, 2.6, 26 * F - 0.4, 26 * F + 0.7, stone ),
		step( 9.4, 2, 26 * F + 0.7, 87.5, stone ),
	].map( outward ),
};
