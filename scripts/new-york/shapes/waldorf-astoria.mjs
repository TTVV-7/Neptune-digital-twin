import { box, cut, loft, shrink } from '../shape.mjs';

// The Waldorf Astoria: a whole block of pale limestone and grey brick stepping up from Park Avenue to two tall
// towers side by side, each with a green copper cap and a lantern on it.
const grey = { style: 'rockefeller', wall: '#e2d6bd', glass: 'smoke', floor: 3.6, bay: 4.4 }, copper = { finish: 'ribs', wall: '#7fa595' }, stone = { finish: 'stone', wall: '#e2d6bd' };
const solid = ( x0, z0, x1, z1, to ) => ( { ring: box( x0, z0, x1, z1 ), y: [ 0, to ], ...grey } );
// One tower with its shoulders; `s` which way its outside is.
const tower = ( z, s ) => {

	const cap = cut( - 7.3, z - 7, 6.5, z + 7, 3.4 ), across = ( a, b ) => [ Math.min( z + s * a, z + s * b ), Math.max( z + s * a, z + s * b ) ];
	const slab = ( x0, x1, a, b, to ) => { const [ z0, z1 ] = across( a, b ); return solid( x0, z0, x1, z1, to ); };
	return [
		slab( - 30.7, 30.6, - 6.8, 9.2, 61.2 ), slab( - 26, 27.4, - 6.9, 9.1, 75.6 ), slab( - 19.4, 23.4, - 7, 9, 140.4 ), slab( - 12.1, 17, - 7.1, 9.3, 158.4 ),
		slab( - 7.7, 10, 9.3, 13.4, 151.2 ), slab( - 7.6, 10, 13.4, 16.6, 140.4 ),
		{ ring: cap, y: [ 158.4, 174.6 ], ...grey },
		{ ring: shrink( cap, 1.04 ), y: [ 174.6, 175.8 ], ...stone },
		...loft( [ [ shrink( cap, 0.94 ), 175.8 ], [ shrink( cap, 0.9 ), 179.5 ], [ shrink( cap, 0.68 ), 184 ], [ shrink( cap, 0.4 ), 186.6 ] ], copper ),
		{ ring: shrink( cap, 0.3 ), y: [ 186.6, 189 ], ...stone, wall: '#8d9d90' },
		{ ring: shrink( cap, 0.38 ), y: [ 189, 191.6 ], top: shrink( cap, 0.05 ), ...copper },
	];

};
export default {
	id: 'waldorf-astoria', at: [ 40.756374, - 73.973051 ], heading: 28.6, pieces: [
		solid( - 30.8, - 92.1, 30.8, 32.5, 21.6 ),
		// Park Avenue's front, and Lexington's.
		solid( - 30.6, - 91.9, 30.6, - 72.5, 68.4 ), solid( - 28.2, - 89.9, 28.9, - 67.9, 75.6 ),
		solid( - 30.7, 13, 30.7, 32.3, 46.8 ), solid( - 23.9, 5.4, 26, 28.1, 75.6 ),
		// The slab between the towers.
		solid( 3.6, - 45, 22.6, - 17.4, 163 ), solid( 8.4, - 40.5, 17.8, - 21.9, 167.4 ),
		...tower( - 51.4, - 1 ), ...tower( - 11.1, 1 ),
	],
};
