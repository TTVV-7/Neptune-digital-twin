import { box, loft, round } from '../shape.mjs';

// The Metropolitan Life Tower: the bell tower of Saint Mark's square made four times as big in pale marble. A shaft with
// plain corners, a clock on each side, an open arcade over them, a smaller top storey, a steep pyramid and a gilded lantern.
// With it the rest of its block, One Madison Avenue: the old limestone offices with a glass tower on top of them.
// x ahead: uptown; z right: Park Avenue (Madison Avenue is on the left).
const A = 11.2, B = 12.7, F = 3.9;	// (Half its depth and half its width.)
const walls = { style: 'civic', wall: '#fff4e0', glass: 'smoke', floor: F, bay: 3.1 }, stone = { finish: 'stone', wall: '#d8cfbc' }, gold = { finish: 'stone', wall: '#e3b03a' }, dark = { finish: 'stone', wall: '#4a4a48' };
const glass = { style: 'glass_fins', wall: '#b9c4ca', glass: 'blue', floor: 4.4, bay: 3 };
const at = ( ring, y0, y1, look, top ) => ( { ring, y: [ y0, y1 ], ...top && { top }, ...look } );
const block = ( d, y0, y1, look, d1 = d ) => at( box( - A - d, - B - d, A + d, B + d ), y0, y1, look, d1 === d ? null : box( - A - d1, - B - d1, A + d1, B + d1 ) );
// A box on side k of a block pulled in or out d m: along the wall from u0 to u1, from w0 to w1 m out of it.
const side = ( k, u0, u1, w0, w1, d = 0 ) => { const s = k < 2 ? 1 : - 1, half = ( k % 2 ? B : A ) + d; return k % 2 ? box( u0, s * ( half + w0 ), u1, s * ( half + w1 ) ) : box( s * ( half + w0 ), u0, s * ( half + w1 ), u1 ); };
const sides = make => [ 0, 1, 2, 3 ].flatMap( make );
// A round plate standing on side k with its middle at height y.
const plate = ( k, y, r, w1, look, angles ) => { const s = [ ...angles.map( a => - a ), ...angles.toReversed() ].map( a => a * Math.PI / 180 ); return s.slice( 1 ).map( ( a, i ) => at( side( k, - Math.cos( s[ i ] ) * r, Math.cos( s[ i ] ) * r, - 1.4, w1 ), y + Math.sin( s[ i ] ) * r, y + Math.sin( a ) * r, look, side( k, - Math.cos( a ) * r, Math.cos( a ) * r, - 1.4, w1 ) ) ); };
const ARCH = 30 * F, CLOCK = 104, HAND = [ - 2.6, 2.6, 2.6, - 2.6 ];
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
		// The clocks.
		...sides( k => [ ...plate( k, CLOCK, 5.4, 0.7, { finish: 'stone', wall: '#a59c88' }, [ 67.5, 22.5 ] ), ...plate( k, CLOCK, 4.1, 0.95, { finish: 'glow', wall: '#f4efe0' }, [ 75, 45, 15 ] ),
			at( side( k, - 0.22, 0.22, - 1.4, 1.15 ), CLOCK, CLOCK + 3.5, dark ), at( side( k, Math.min( 0, HAND[ k ] ), Math.max( 0, HAND[ k ] ), - 1.4, 1.15 ), CLOCK - 0.25, CLOCK + 0.25, dark ) ] ),
		// The arcade: a dark room with arches round it.
		block( 0.8, ARCH - 0.6, ARCH + 0.8, stone ),
		block( - 2, ARCH + 0.8, ARCH + 13, { ...dark, wall: '#3c3d3c' } ),
		...sides( k => { const half = ( k % 2 ? A : B ) - 1.1; return Array.from( { length: 6 }, ( _, i ) => { const u = - half + i / 5 * 2 * half, w = i % 5 ? 0.65 : 1.1; return [
			at( side( k, u - w, u + w, - 1.5, - 0.05 * ( k % 2 ) ), ARCH + 0.8, ARCH + 8.6, stone ),
			at( side( k, u - w, u + w, - 1.5, - 0.05 * ( k % 2 ) ), ARCH + 8.6, ARCH + 11, stone, side( k, Math.max( - half - 1.1, u - half / 5 ), Math.min( half + 1.1, u + half / 5 ), - 1.5, - 0.05 * ( k % 2 ) ) ) ]; } ).flat(); } ),
		block( 0.2, ARCH + 11, ARCH + 13, stone ),
		block( 0.5, ARCH + 13, ARCH + 14.4, stone, 1.7 ),
		block( 1.5, ARCH + 14.4, ARCH + 15.4, stone ),
		// The smaller storeys over it.
		block( - 2.6, ARCH + 15.4, 152, { ...walls, bay: 2.6 } ),
		block( - 2.2, 151.6, 153.4, stone, - 1.5 ),
		// The pyramid with its dormers, the lookout and the gilded lantern.
		at( box( - A + 3, - B + 3, A - 3, B - 3 ), 153.4, 188, { ...stone, wall: '#d9d2c1' }, box( - 2.6, - 2.8, 2.6, 2.8 ) ),
		...sides( k => [ - 4.6, 0, 4.6 ].map( u => at( side( k, u - 0.8, u + 0.8, - 6.5, - 3.6 ), 155.5, 159.5, { finish: 'stone', wall: '#b8b1a1' } ) ) ),
		...sides( k => [ - 2, 2 ].map( u => at( side( k, u - 0.7, u + 0.7, - 8.5, - 5.6 ), 165, 168.4, { finish: 'stone', wall: '#b8b1a1' } ) ) ),
		at( round( 0, 0, 3.7, 3.7, 8 ), 188, 189.4, stone ),
		at( round( 0, 0, 2.2, 2.2, 8 ), 189.4, 195.5, { finish: 'glow', wall: '#f0d48c' } ),
		...[ 0, 1, 2, 3, 4, 5, 6, 7 ].map( k => { const a = ( k + 0.5 ) / 8 * 2 * Math.PI, x = Math.cos( a ) * 2.7, z = Math.sin( a ) * 2.7; return at( box( x - 0.35, z - 0.35, x + 0.35, z + 0.35 ), 189.4, 195.5, gold ); } ),
		at( round( 0, 0, 3.5, 3.5, 8 ), 195.5, 196.6, gold ),
		...loft( [ [ round( 0, 0, 2.9, 2.9, 12 ), 196.6 ], [ round( 0, 0, 2.6, 2.6, 12 ), 199 ], [ round( 0, 0, 1.2, 1.2, 12 ), 202 ], [ round( 0, 0, 0.9, 0.9, 12 ), 206 ], [ round( 0, 0, 0.1, 0.1, 12 ), 213.4 ] ], gold ),
		// One Madison Avenue.
		at( [ [ - 48.9, - 12.6 ], [ - 11.5, - 12.6 ], [ - 11.5, 13 ], [ 11, 13 ], [ 11, 116 ], [ - 48.9, 116 ] ], 0, 40, { style: 'rockefeller', wall: '#f6ead2', glass: 'smoke', floor: 4.4, bay: 4.6 } ),
		at( box( - 37.9, 16, 3.4, 83.7 ), 40, 48, glass ),
		at( box( - 37.9, 25, - 17.7, 110.7 ), 40, 129, glass ),
		at( box( - 18, 34, - 4.2, 45.8 ), 48, 119, glass ), at( box( - 18, 83.6, - 4.2, 106 ), 40, 119, glass ),
		at( box( - 19.6, 45.6, - 3.9, 83.8 ), 48, 141.8, { ...glass, glass: 'smoke' } ), at( box( - 34, 79.6, - 22.2, 105.9 ), 129, 134, { finish: 'metal', wall: '#8d9396' } ),
	].map( outward ),
};
