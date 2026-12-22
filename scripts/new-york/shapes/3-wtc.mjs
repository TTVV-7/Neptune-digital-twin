import { box, move } from '../shape.mjs';

// 3 World Trade Center: a tall clear glass slab with lower ones against its north and south sides and a wide
// glass block in front, and stainless steel K braces up the whole of its two wide faces. (Built without the masts first drawn.)
const steel = { finish: 'metal', wall: '#e2e7ea' }, glass = { style: 'glass_fins', wall: '#aebcc4', glass: 'sky', floor: 4.2, bay: 3 };
const west = - 26.6, east = 30.8, x0 = - 20, x1 = 18, mid = ( x0 + x1 ) / 2;
// One brace in the face at z, from a at height y[ 0 ] to b at y[ 1 ].
const proud = ( x0, x1, z, d ) => z < 0 ? box( x0, z - d, x1, z + 1.5 ) : box( x0, z - 1.5, x1, z + d );
const brace = ( z, a, b, y ) => { const ring = proud( a - 1.2, a + 1.2, z, 0.7 ); return { ring, y, top: move( ring, b - a, 0 ), ...steel }; };
const braces = ( z, from, n ) => Array.from( { length: n }, ( _, i ) => {
	const y = from + i * 25, out = i % 2;
	return [ brace( z, out ? x0 + 1 : mid - 1, out ? mid - 1 : x0 + 1, [ y, y + 25 ] ), brace( z, out ? x1 - 1 : mid + 1, out ? mid + 1 : x1 - 1, [ y, y + 25 ] ) ];
} ).flat();
const posts = ( z, from ) => [ x0 + 0.6, x1 - 0.6 ].map( x => ( { ring: proud( x - 1, x + 1, z, 1 ), y: [ from, 331 ], ...steel } ) );
export default {
	id: '3-wtc', at: [ 40.710923, - 74.011499 ], heading: 26.5, pieces: [
		{ ring: [ [ - 29.1, - 54.1 ], [ 27.8, - 65.7 ], [ 27.5, west + 1 ], [ - 29.1, west + 1 ] ], y: [ 0, 75 ], ...glass, wall: '#c3cfd5' },
		{ ring: box( x0, west, x1, east ), y: [ 0, 329 ], ...glass },
		{ ring: box( x1 - 1, - 24.6, 29, 26.6 ), y: [ 0, 281 ], ...glass },
		{ ring: box( - 31.7, - 25, x0 + 1, 30.2 ), y: [ 0, 220 ], ...glass },
		...posts( west, 0 ), ...posts( east, 0 ),
		...braces( west, 75, 10 ), ...braces( east, 25, 12 ),
	],
};
