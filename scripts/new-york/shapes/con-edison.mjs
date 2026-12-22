import { box, cut, round, shrink } from '../shape.mjs';

// The Consolidated Edison Building: pale limestone offices on a whole block and, on the corner of Irving Place and 14th
// Street, a tower with a row of columns at its foot, a clock on each side and on top a small temple under a bronze roof with a
// great lantern on it. x ahead: uptown; z right: Third Avenue (Irving Place is on the left).
const F = 4.2;
const walls = { style: 'civic', wall: '#fbf0db', glass: 'smoke', floor: F, bay: 3.7 }, stone = { finish: 'stone', wall: '#ddd4c1' }, dark = { finish: 'stone', wall: '#45423d' }, bronze = { finish: 'stone', wall: '#6f7d6d' };
const at = ( ring, y0, y1, look, top ) => ( { ring, y: [ y0, y1 ], ...top && { top }, ...look } );
// The tower's middle and half its width.
const X = - 15, Z = - 31.6, H = 12;
const block = ( d, y0, y1, look, d1 = d ) => at( box( X - H - d, Z - H - d, X + H + d, Z + H + d ), y0, y1, look, d1 === d ? null : box( X - H - d1, Z - H - d1, X + H + d1, Z + H + d1 ) );
const side = ( k, u0, u1, w0, w1, d = 0 ) => { const s = k < 2 ? 1 : - 1, r = H + d; return k % 2 ? box( X + u0, Z + s * ( r + w0 ), X + u1, Z + s * ( r + w1 ) ) : box( X + s * ( r + w0 ), Z + u0, X + s * ( r + w1 ), Z + u1 ); };
const plate = ( k, y, r, w1, look, angles ) => { const s = [ ...angles.map( a => - a ), ...angles.toReversed() ].map( a => a * Math.PI / 180 ); return s.slice( 1 ).map( ( a, i ) => at( side( k, - Math.cos( s[ i ] ) * r, Math.cos( s[ i ] ) * r, - 1.4, w1 ), y + Math.sin( s[ i ] ) * r, y + Math.sin( a ) * r, look, side( k, - Math.cos( a ) * r, Math.cos( a ) * r, - 1.4, w1 ) ) ); };
const HAND = [ - 2, 2, 2, - 2 ], CLOCK = 97, TOP = 25 * F, four = [ 0, 1, 2, 3 ];
const column = ( x, z, y0, y1, r, n = 8 ) => at( round( x, z, r, r, n ), y0, y1, stone );
// (Every ring's corners run the way the game lights walls from outside: against the clock, seen from above.)
const outward = p => p.ring.reduce( ( s, [ x, z ], i, all ) => s + x * all[ ( i + 1 ) % all.length ][ 1 ] - all[ ( i + 1 ) % all.length ][ 0 ] * z, 0 ) > 0 ? { ...p, ring: [ ...p.ring ].reverse(), ...p.top && { top: [ ...p.top ].reverse() } } : p;

export default {
	id: 'con-edison', at: [ 40.734072, - 73.987899 ], heading: 29.2, pieces: [
		// The offices.
		at( [ [ - 32.3, - 20.4 ], [ - 2.9, - 20.4 ], [ - 2.9, - 48.9 ], [ 32.6, - 48.9 ], [ 32.6, 49.2 ], [ - 32.3, 49.2 ] ], 0, 19 * F, walls ),
		at( [ [ - 26.6, - 19 ], [ - 2, - 19 ], [ - 2, - 43 ], [ 26.4, - 43 ], [ 26.4, 45 ], [ - 26.6, 45 ] ], 19 * F, 21 * F, walls ),
		at( box( - 13, 8, 12, 42 ), 21 * F, 95, stone ),
		// The columns along 14th Street and Irving Place.
		at( box( - 30.6, - 46.6, - 2.8, - 20.4 ), 0, 11, { ...walls, floor: 5.5 } ),
		...[ 0, 1, 2, 3, 4 ].map( i => column( - 4.6 - i * 5, - 47.7, 0.9, 10.6, 0.85 ) ), ...[ 0, 1, 2, 3 ].map( i => column( - 31.6, - 22.3 - i * 5.4, 0.9, 10.6, 0.85 ) ),
		at( box( - 32.8, - 49, - 29.9, - 45.7 ), 0, 10.6, stone ),
		at( box( - 32.7, - 48.9, - 2.8, - 46 ), 0, 0.9, stone ), at( box( - 32.7, - 46, - 30.2, - 20.4 ), 0, 0.9, stone ),
		at( box( - 33, - 49.2, - 2.8, - 20.3 ), 10.6, 13.4, stone ),
		// The tower.
		block( 0, 13.4, TOP, { ...walls, bay: 3.4 } ),
		...[ [ - 1, - 1 ], [ - 1, 1 ], [ 1, 1 ], [ 1, - 1 ] ].map( ( [ i, j ] ) => at( box( X + i * ( H - 2 ), Z + j * ( H - 2 ), X + i * ( H + 0.35 ), Z + j * ( H + 0.35 ) ), 13.4, TOP + 6, stone ) ),
		...four.flatMap( k => [ ...plate( k, CLOCK, 3.9, 0.6, { finish: 'stone', wall: '#8d816c' }, [ 67.5, 22.5 ] ), ...plate( k, CLOCK, 3.1, 0.8, { finish: 'glow', wall: '#f4efe0' }, [ 75, 45, 15 ] ),
			at( side( k, - 0.18, 0.18, - 1.4, 1 ), CLOCK, CLOCK + 2.6, dark ), at( side( k, Math.min( 0, HAND[ k ] ), Math.max( 0, HAND[ k ] ), - 1.4, 1 ), CLOCK - 0.2, CLOCK + 0.2, dark ) ] ),
		block( 0.6, TOP - 0.4, TOP + 0.7, stone ),
		block( - 0.3, TOP, 111.4, { ...walls, bay: 3.4 } ),
		block( 0, 111.4, 112.8, stone, 0.9 ),
		block( - 1.2, 112.8, 114.6, stone ), block( - 2.4, 114.6, 116.5, stone ),
		// The temple.
		block( - 5.4, 116.5, 126, dark ),
		...four.flatMap( k => [ - 2.6, 2.6 ].map( u => column( ...( k % 2 ? [ X + u, Z + ( k < 2 ? 1 : - 1 ) * ( H - 4.3 ) ] : [ X + ( k < 2 ? 1 : - 1 ) * ( H - 4.3 ), Z + u ] ), 116.5, 126, 0.65, 6 ) ) ),
		...[ [ - 1, - 1 ], [ - 1, 1 ], [ 1, 1 ], [ 1, - 1 ] ].map( ( [ i, j ] ) => at( box( X + i * ( H - 6.4 ), Z + j * ( H - 6.4 ), X + i * ( H - 3.4 ), Z + j * ( H - 3.4 ) ), 116.5, 126, stone ) ),
		block( - 3.2, 126, 127.6, stone, - 2.7 ),
		// The bronze roof and the lantern, lit at night.
		at( cut( X - 7.8, Z - 7.8, X + 7.8, Z + 7.8, 1.6 ), 127.6, 133, bronze, shrink( cut( X - 7.8, Z - 7.8, X + 7.8, Z + 7.8, 1.6 ), 0.5 ) ),
		at( round( X, Z, 3.4, 3.4, 8 ), 133, 134, bronze ),
		at( round( X, Z, 2.5, 2.5, 8 ), 134, 140.5, { finish: 'glow', wall: '#f7e3ad' } ),
		...Array.from( { length: 8 }, ( _, k ) => { const a = ( k + 0.5 ) / 4 * Math.PI, x = X + Math.cos( a ) * 2.8, z = Z + Math.sin( a ) * 2.8; return at( box( x - 0.3, z - 0.3, x + 0.3, z + 0.3 ), 134, 140.5, bronze ); } ),
		at( round( X, Z, 3.5, 3.5, 8 ), 140.5, 141.3, bronze ),
		at( round( X, Z, 3, 3, 8 ), 141.3, 145.4, bronze, round( X, Z, 0.3, 0.3, 8 ) ),
	].map( outward ),
};
