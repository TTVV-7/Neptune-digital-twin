import { box } from '../shape.mjs';

// The CBS Building, "Black Rock": a sheer slab of dark granite, all three-cornered piers as wide as the
// windows between them, from the pavement to the roof with nothing in between.
const X = 19.2, Z = 24.7, TOP = 150, OUT = 0.95;
const granite = { finish: 'stone', wall: '#5b5b5f' };
const pier = ( x, z, nx, nz ) => ( { ring: [ [ x + nz * 0.8 - nx * 0.3, z - nx * 0.8 - nz * 0.3 ], [ x - nz * 0.8 - nx * 0.3, z + nx * 0.8 - nz * 0.3 ], [ x + nx * OUT, z + nz * OUT ] ].reverse(), y: [ 0, TOP ], ...granite } );
const row = ( half, n ) => Array.from( { length: n }, ( _, i ) => - half + ( i + 0.5 ) * 2 * half / n );
const body = box( - X, - Z, X, Z );

export default {
	id: 'cbs-building', at: [ 40.761252, - 73.978785 ], heading: 28.9, pieces: [
		{ ring: body, y: [ 0, TOP - 2 ], top: body, style: 'piers_glass', wall: '#3c3c3f', glass: 'black', floor: 3.9, bay: 3.05 },
		{ ring: box( - X - 0.3, - Z - 0.3, X + 0.3, Z + 0.3 ), y: [ TOP - 3.5, TOP - 0.3 ], ...granite },
		...row( Z, 16 ).flatMap( z => [ pier( - X, z, - 1, 0 ), pier( X, z, 1, 0 ) ] ), ...row( X, 13 ).flatMap( x => [ pier( x, - Z, 0, - 1 ), pier( x, Z, 0, 1 ) ] ),
	],
};
