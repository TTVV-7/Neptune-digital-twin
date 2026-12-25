import { box } from '../shape.mjs';

// The Metropolitan Life Tower: the bell tower of Saint Mark's square made four times as big in pale marble. Here is its
// shaft, plain at the corners; its clocks, gallery, pyramid and gilded lantern are a model (scripts/blender/new_york_squares.py).
// With it the rest of its block, One Madison Avenue: the old limestone offices with a glass tower on top of them.
// x ahead: uptown; z right: Park Avenue (Madison Avenue is on the left).
const A = 11.2, B = 12.7, F = 3.9;	// (Half its depth and half its width.)
const walls = { style: 'civic', wall: '#fff4e0', glass: 'smoke', floor: F, bay: 3.1 }, stone = { finish: 'stone', wall: '#d8cfbc' };
const glass = { style: 'glass_fins', wall: '#b9c4ca', glass: 'blue', floor: 4.4, bay: 3 };
const at = ( ring, y0, y1, look, top ) => ( { ring, y: [ y0, y1 ], ...top && { top }, ...look } );
const block = ( d, y0, y1, look, d1 = d ) => at( box( - A - d, - B - d, A + d, B + d ), y0, y1, look, d1 === d ? null : box( - A - d1, - B - d1, A + d1, B + d1 ) );
const ARCH = 30 * F;
// (Every ring's corners run the way the game lights walls from outside: against the clock, seen from above.)
const outward = p => p.ring.reduce( ( s, [ x, z ], i, all ) => s + x * all[ ( i + 1 ) % all.length ][ 1 ] - all[ ( i + 1 ) % all.length ][ 0 ] * z, 0 ) > 0 ? { ...p, ring: [ ...p.ring ].reverse(), ...p.top && { top: [ ...p.top ].reverse() } } : p;

export default {
	id: 'met-life-tower', at: [ 40.741268, - 73.98736 ], heading: 29, over: [ [ - 30, 60 ] ], pieces: [
		block( 0, 0, 5 * F, { ...walls, bay: 3.6 } ),
		block( 0.5, 5 * F - 0.4, 5 * F + 0.7, stone ),
		block( 0, 5 * F, ARCH, walls ),
		block( 0.6, 11 * F - 0.4, 11 * F + 0.7, stone ),
		// Its plain corners.
		...[ [ - 1, - 1 ], [ - 1, 1 ], [ 1, 1 ], [ 1, - 1 ] ].map( ( [ i, j ] ) => at( box( i * ( A - 2.6 ), j * ( B - 2.6 ), i * ( A + 0.35 ), j * ( B + 0.35 ) ), 11 * F, ARCH, stone ) ),
		block( 0, ARCH - 0.1, ARCH + 0.5, stone ),
		// One Madison Avenue.
		at( [ [ - 48.9, - 12.6 ], [ - 11.5, - 12.6 ], [ - 11.5, 13 ], [ 11, 13 ], [ 11, 116 ], [ - 48.9, 116 ] ], 0, 40, { style: 'rockefeller', wall: '#f6ead2', glass: 'smoke', floor: 4.4, bay: 4.6 } ),
		at( box( - 37.9, 16, 3.4, 83.7 ), 40, 48, glass ),
		at( box( - 37.9, 25, - 17.7, 110.7 ), 40, 129, glass ),
		at( box( - 18, 34, - 4.2, 45.8 ), 48, 119, glass ), at( box( - 18, 83.6, - 4.2, 106 ), 40, 119, glass ),
		at( box( - 19.6, 45.6, - 3.9, 83.8 ), 48, 141.8, { ...glass, glass: 'smoke' } ), at( box( - 34, 79.6, - 22.2, 105.9 ), 129, 134, { finish: 'metal', wall: '#8d9396' } ),
	].map( outward ),
};
