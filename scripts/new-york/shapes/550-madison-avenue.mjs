import { box, loft } from '../shape.mjs';

// 550 Madison Avenue (the old AT&T Building): a pink granite slab with a tall round-headed arch at its foot and a
// broken pediment on its top, a round bite out of the middle, like the top of an old cabinet.
const pink = '#d8b19b', stone = { finish: 'stone', wall: pink };
const S = - 44.7, N = 15.6, back = - 15.4, front = 15.5, mid = ( S + N ) / 2;
const eave = 185, top = 197, base = 38, R = 7.6, spring = 27.6;
// The pediment: its slopes, and the round bite.
const slope = y => ( y - eave ) / ( top - eave ) * 27, bite = y => Math.sqrt( Math.max( 0, 5.2 ** 2 - ( y - 192.8 ) ** 2 ) );
const levels = [ 187.6, 189, 190.8, 193, 195.2, top ];
const half = ( side, z0, z1 ) => loft( levels.map( y => { const out = side < 0 ? S + slope( y ) : N - slope( y ), at = mid + side * Math.max( 0.01, bite( y ) ); return [ box( Math.min( out, at ), z0, Math.max( out, at ), z1 ), y ]; } ), stone );
// Half of the arch: a pier that leans in to meet the other.
const arch = side => loft( [ 0, spring, 30.6, 33, 34.6, 35.2 ].map( y => { const inner = mid + side * ( y <= spring ? R : Math.sqrt( Math.max( 0, R * R - ( y - spring ) ** 2 ) ) ), out = mid + side * 9.2; return [ box( Math.min( inner, out ), 12, Math.max( inner, out ), front ), y ]; } ), stone );
// (Beside it three tall openings each way.)
const piers = [ S, - 37.9, - 30.7, N - 1.6, 7.2, 0 ].map( x => ( { ring: box( x, 12, x + 1.6, front ), y: [ 0, 18.3 ], ...stone } ) );
export default {
	id: '550-madison-avenue', at: [ 40.761537, - 73.973291 ], heading: 29.1, pieces: [
		{ ring: box( S, 11, N, front ), y: [ 0, 0.2 ], ...stone, wall: '#a98d82' },
		{ ring: box( S, back, N, 11 ), y: [ 0, base ], style: 'granite', wall: pink, glass: 'bronze', floor: 3.8, bay: 2.55 },
		{ ring: box( S + 0.4, 11, N - 0.4, 11.6 ), y: [ 0, 35.6 ], style: 'glass_dark', wall: '#6b5648', glass: 'bronze', floor: 5, bay: 3 },
		...piers, ...arch( - 1 ), ...arch( 1 ),
		{ ring: box( S, 11.6, mid - 9.2, front ), y: [ 18.3, base ], ...stone },
		{ ring: box( mid + 9.2, 11.6, N, front ), y: [ 18.3, base ], ...stone },
		{ ring: box( mid - 9.2, 11.6, mid + 9.2, front ), y: [ 35.2, base ], ...stone },
		// The shaft, the tall windows of its top floors, the blank band over them.
		...[ [ base, 159.6, { style: 'granite', floor: 3.8, bay: 2.55 } ], [ 159.6, 172.4, { style: 'piers_glass', floor: 4.27, bay: 5.1 } ] ].map( ( [ a, b, look ] ) => ( { ring: box( S, back, N, front ), top: box( S, back, N, front ), y: [ a, b ], wall: pink, glass: 'bronze', ...look } ) ),
		{ ring: box( S, back, N, front ), y: [ 172.4, eave ], ...stone },
		{ ring: box( S, back, N, front ), y: [ eave, 187.6 ], top: box( S + slope( 187.6 ), back, N - slope( 187.6 ), front ), ...stone },
		...[ - 1, 1 ].flatMap( side => [ ...half( side, back, back + 2.2 ), ...half( side, front - 2.2, front ) ] ),
		// Its copper roof between them.
		{ ring: box( S + 7.4, back + 2.2, mid - 4.9, front - 2.2 ), y: [ 187.6, 196.2 ], top: box( S + 26, back + 2.2, mid - 3.6, front - 2.2 ), finish: 'ribs', wall: '#9ccab0' },
		{ ring: box( mid + 4.9, back + 2.2, N - 7.4, front - 2.2 ), y: [ 187.6, 196.2 ], top: box( mid + 3.6, back + 2.2, N - 26, front - 2.2 ), finish: 'ribs', wall: '#9ccab0' },
	],
};
