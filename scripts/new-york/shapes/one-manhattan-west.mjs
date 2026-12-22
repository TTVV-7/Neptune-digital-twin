import { loft } from '../shape.mjs';

// One and Two Manhattan West: a pair of smooth dark blue-grey glass towers with rounded corners, their
// Ninth Avenue side leaning back as they rise, each ending in a clear glass crown.
const glass = { style: 'glass_fins', wall: '#8190a0', glass: 'steel', floor: 4.4, bay: 2.4 };
const r = 3.4, soft = [ 0, 30, 60, 90 ].map( d => d * Math.PI / 180 );
const ring = ( x0, z0, x1, z1 ) => [ [ x1 - r, z1 - r, 0 ], [ x0 + r, z1 - r, 90 ], [ x0 + r, z0 + r, 180 ], [ x1 - r, z0 + r, 270 ] ].flatMap( ( [ x, z, d ] ) => soft.map( a => [ x + Math.cos( a + d * Math.PI / 180 ) * r, z + Math.sin( a + d * Math.PI / 180 ) * r ] ) );
const tower = ( id, at, heading, [ x0, z0, x1, z1 ], lean, top, look = glass ) => ( { id, at, heading, pieces: [
	{ ring: ring( x0 + 1.2, z0 + 1.2, x1 - 1.2, z1 - 1.2 ), y: [ 0, 13.2 ], ...glass, floor: 13.2, bay: 4.4, wall: '#c3ccd2', glass: 'silver' },
	...loft( [ [ ring( x0, z0, x1, z1 ), 13.2 ], [ ring( x0, z0, x1, z1 - lean ), top - 9 ] ], look ),
	{ ring: ring( x0, z0, x1, z1 - lean ), y: [ top - 9, top ], ...glass, floor: 9, wall: '#94a2ae', glass: 'grey' },
] } );
export default [
	tower( 'one-manhattan-west', [ 40.752735, - 73.997689 ], 29.2, [ - 22.5, - 29.6, 22.4, 31 ], 11, 303, { ...glass, style: 'glass_dark', wall: '#626a70', glass: 'steel' } ),
	tower( 'two-manhattan-west', [ 40.75204, - 73.998094 ], 28.7, [ - 22.2, - 30.8, 23.4, 30.4 ], 9, 285 ),
];
