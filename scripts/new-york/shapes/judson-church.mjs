import { box, round } from '../shape.mjs';

// Judson Memorial Church on Washington Square: buff brick banded with white terracotta, round-headed windows, a low gable, and
// beside it the ten-storey bell tower with its open arches and flat tiled roof. x ahead: uptown, the square; z right: east.
const brick = { finish: 'stone', wall: '#cda873' }, trim = { finish: 'stone', wall: '#e6dac2' }, dark = { finish: 'stone', wall: '#3a3b3c' }, tile = { finish: 'ribs', wall: '#a3603f' };
const at = ( ring, y0, y1, look, top ) => ( { ring, y: [ y0, y1 ], ...top && { top }, ...look } );
const on = ( along, wall, s, u0, u1, out ) => along ? box( wall - s * 1.4, u0, wall + s * out, u1 ) : box( u0, wall - s * 1.4, u1, wall + s * out );
// A round-headed window w m to each side of u, from y0 up to y1, and one in a white frame.
const arch = ( along, wall, s, u, w, y0, y1, look = dark, out = 0.15 ) => [ at( on( along, wall, s, u - w, u + w, out ), y0, y1 - w, look ), at( on( along, wall, s, u - w, u + w, out ), y1 - w, y1 - w * 0.35, look, on( along, wall, s, u - w * 0.76, u + w * 0.76, out ) ), at( on( along, wall, s, u - w * 0.76, u + w * 0.76, out ), y1 - w * 0.35, y1, look, on( along, wall, s, u - w * 0.25, u + w * 0.25, out ) ) ];
const framed = ( along, wall, s, u, w, y0, y1 ) => [ ...arch( along, wall, s, u, w + 0.5, y0, y1 + 0.5, trim, 0.12 ), ...arch( along, wall, s, u, w, y0, y1, dark, 0.26 ) ];
// The tower's middle and half its width.
const X = 11.2, Z = - 13.3, H = 3.4;
const tower = ( d, y0, y1, look, d1 = d ) => at( box( X - H - d, Z - H - d, X + H + d, Z + H + d ), y0, y1, look, d1 === d ? null : box( X - H - d1, Z - H - d1, X + H + d1, Z + H + d1 ) );
const faces = [ [ true, X + H, 1, Z ], [ true, X - H, - 1, Z ], [ false, Z + H, 1, X ], [ false, Z - H, - 1, X ] ];

// (Every ring's corners run the way the game lights walls from outside: against the clock, seen from above.)
const outward = p => p.ring.reduce( ( s, [ x, z ], i, all ) => s + x * all[ ( i + 1 ) % all.length ][ 1 ] - all[ ( i + 1 ) % all.length ][ 0 ] * z, 0 ) > 0 ? { ...p, ring: [ ...p.ring ].reverse(), ...p.top && { top: [ ...p.top ].reverse() } } : p;

export default {
	id: 'judson-church', at: [ 40.730192, - 73.998405 ], heading: 32.9, over: [ [ 8, - 12 ] ], pieces: [
		// The church: a plain foot, the hall, its gable and its tiled roof.
		at( box( - 15.4, - 9.7, 15.2, 9.8 ), 0, 15.6, brick ),
		at( box( - 15.6, - 9.8, 15.5, 10.1 ), 0, 1.4, trim ),
		at( box( - 15.6, - 9.8, 15.5, 10.1 ), 5.4, 6, trim ),
		at( box( - 15.7, - 9.9, 15.7, 10.3 ), 15.2, 16.2, trim ),
		at( box( - 15.4, - 9.7, 15.3, 9.9 ), 16.2, 20.6, tile, [ [ - 15.4, 0.1 ], [ 15.3, 0.1 ], [ 15.3, 0.1 ], [ - 15.4, 0.1 ] ] ),
		at( box( 14.2, - 9.9, 15.6, 10.2 ), 16.2, 21.4, brick, [ [ 14.2, 0.1 ], [ 15.6, 0.1 ], [ 15.6, 0.1 ], [ 14.2, 0.1 ] ] ),
		// The front on the square: three great windows, small ones under them; the side street's the same.
		...[ - 5.8, 0.1, 6 ].flatMap( u => framed( true, 15.2, 1, u, 1.7, 7, 13.6 ) ),
		...[ - 6.9, - 2.2, 2.4, 7.1 ].flatMap( u => arch( true, 15.2, 1, u, 0.7, 2, 4.8 ) ),
		...[ - 11, - 4.4, 2.2, 8.8 ].flatMap( u => [ ...framed( false, 9.8, 1, u, 1.7, 7, 13.6 ), ...arch( false, 9.8, 1, u, 0.8, 2, 4.8 ) ] ),
		// The low entrance between church and tower.
		at( box( 6.2, - 15, 15.3, - 9.6 ), 0, 11, brick ),
		// The tower, banded, with windows in pairs and the open arches at the top.
		tower( 0, 0, 38, brick ),
		tower( 0.15, 0, 5.6, trim ),
		...arch( true, X + H, 1, Z, 1.2, 0, 4.4, dark, 0.3 ),
		...[ 10.4, 16, 21.6, 27.2, 32.8 ].map( y => tower( 0.2, y, y + 0.6, trim ) ),
		...faces.flatMap( ( [ along, wall, s, u ] ) => [ 11.6, 17.2, 22.8, 28.4, 33.9 ].map( y => at( on( along, wall, s, u - 1.3, u + 1.3, 0.12 ), y, y + 3, dark ) ) ),
		tower( 0.45, 37.4, 38.6, trim ),
		tower( - 0.9, 38.6, 46, dark ),
		...[ - 1, 1 ].flatMap( i => [ - 1, 1 ].map( j => at( box( X + i * ( H - 1.3 ), Z + j * ( H - 1.3 ), X + i * H, Z + j * H ), 38.6, 45, brick ) ) ),
		...faces.flatMap( ( [ along, wall, s, u ] ) => [ - 0.75, 0.75 ].map( d => at( along ? box( wall - s * 0.7, u + d - 0.2, wall - s * 0.15, u + d + 0.2 ) : box( u + d - 0.2, wall - s * 0.7, u + d + 0.2, wall - s * 0.15 ), 38.6, 45, trim ) ) ),
		tower( 0.02, 43.8, 46, brick ),
		tower( 0.2, 46, 47, trim, 0.9 ),
		tower( 0.9, 47, 49.6, tile, - H + 0.1 ),
		at( round( X, Z, 0.12, 0.12, 4 ), 49.6, 52, trim ),
	].map( outward ),
};
