import { box } from '../shape.mjs';

// 375 Pearl Street: the great pale slab beside the Brooklyn Bridge, nearly without windows, only thin dark slits
// running all the way up it, one every three metres; since 2018 the upper half of its wings is glass.
const stone = { finish: 'stone', wall: '#dbd6c9' }, dark = { style: 'glass_dark', wall: '#34383a', glass: 'black', floor: 4.8, bay: 1.5 };
const glass = { style: 'glass_fins', wall: '#b9c3c6', glass: 'grey', floor: 4.8, bay: 3 };
const out = [ [ - 41, 1.9 ], [ - 35, 1.7 ], [ - 34.8, - 16.4 ], [ - 17, - 16.2 ], [ - 17, - 24.4 ], [ 18.4, - 24.4 ], [ 18.6, - 16.3 ], [ 32.2, - 16.1 ], [ 32.2, 1.5 ], [ 26, 1.7 ], [ 25.9, 21.5 ], [ 13.9, 21.4 ], [ 13.9, 26.2 ], [ - 11, 26.1 ], [ - 11.1, 21.4 ], [ - 41.1, 21.2 ] ];
// n slits from a to b along a wall at z (or x), facing dir: three-cornered, so only their fronts cost anything.
const row = ( n, a, b ) => Array.from( { length: n }, ( _, i ) => a + ( b - a ) * ( i + 0.5 ) / n );
const slits = ( n, a, b, z, dir, to ) => row( n, a, b ).map( x => ( { ring: [ [ x - 0.55, z + dir * 0.3 ], [ x + 0.55, z + dir * 0.3 ], [ x, z - dir * 1.4 ] ], y: [ 6, to ], ...dark } ) );
const across = ( n, a, b, x, dir, to ) => row( n, a, b ).map( z => ( { ring: [ [ x + dir * 0.3, z - 0.55 ], [ x + dir * 0.3, z + 0.55 ], [ x - dir * 1.4, z ] ], y: [ 6, to ], ...dark } ) );
export default {
	id: '375-pearl', at: [ 40.710924, - 74.001195 ], heading: 29.2, pieces: [
		{ ring: out, y: [ 0, 155 ], ...stone },
		{ ring: box( - 11, 20, 13.9, 26.2 ), y: [ 155, 165 ], ...stone },
		{ ring: box( - 17, - 24.4, 18.4, - 9.4 ), y: [ 155, 171.5 ], ...stone },
		...slits( 11, - 15.4, 16.8, - 24.4, - 1, 169.5 ), ...slits( 3, - 26, - 17.4, - 16.3, - 1, 153 ), ...slits( 3, - 34.4, - 26, - 16.3, - 1, 88 ), ...slits( 4, 19.4, 31.4, - 16.2, - 1, 153 ),
		...slits( 8, - 10.4, 13.2, 26.15, 1, 153 ), ...slits( 9, - 40.2, - 12, 21.3, 1, 88 ), ...slits( 4, 14.4, 25.4, 21.45, 1, 153 ),
		...across( 5, - 15.8, 0.8, - 34.9, - 1, 88 ), ...across( 6, 2.8, 20.4, - 41.05, - 1, 153 ), ...across( 6, - 15.4, 0.8, 32.2, 1, 153 ), ...across( 6, 2.6, 20.6, 25.95, 1, 153 ),
		// The new glass.
		{ ring: box( - 35.2, - 16.8, - 25.6, 1 ), y: [ 90, 147 ], ...glass },
		{ ring: box( - 38.6, 20, - 13.4, 21.7 ), y: [ 90, 147 ], ...glass },
	],
};
