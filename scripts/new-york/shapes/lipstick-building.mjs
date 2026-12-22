import { move, round, shrink } from '../shape.mjs';

// The Lipstick Building (885 Third Avenue): three long ellipses one in another like a lipstick pushed up, each step
// further back from Third Avenue, in bands of red granite, steel and glass, on a ring of tall columns.
const oval = ( z, rx, rz ) => round( 0, z, rx, rz, 28 );
const bands = { style: 'ribbon', wall: '#a5685b', glass: 'smoke', floor: 3.9, bay: 5.4 }, steel = { finish: 'stone', wall: '#b9aaa3' };
const foot = oval( 0, 30.4, 16.2 );
const drum = ( ring, from, to, look ) => ( { ring, top: ring, y: [ from, to ], ...look } );
export default {
	id: 'lipstick-building', at: [ 40.757892, - 73.968866 ], heading: 25.1, pieces: [
		{ ...drum( oval( 0, 26.6, 12.6 ), 0, 7.8 ), style: 'glass_dark', wall: '#6a5a54', glass: 'smoke', floor: 7.8, bay: 3.6 },
		...foot.filter( ( _, i ) => i % 2 === 0 ).map( ( [ x, z ] ) => ( { ring: round( x * 0.965, z * 0.94, 0.65, 0.65, 6 ), y: [ 0, 7.8 ], finish: 'stone', wall: '#96594e' } ) ),
		drum( foot, 7.8, 66.3, bands ),
		drum( shrink( foot, 1.012 ), 66.3, 67.3, steel ),
		drum( oval( 1.6, 28.9, 14.6 ), 67.3, 97.5, bands ),
		drum( move( shrink( oval( 0, 28.9, 14.6 ), 1.012 ), 0, 1.6 ), 97.5, 98.5, steel ),
		drum( oval( 3.5, 27, 12.6 ), 98.5, 128.7, bands ),
		drum( move( shrink( oval( 0, 27, 12.6 ), 1.012 ), 0, 3.5 ), 128.7, 129.9, steel ),
		drum( oval( 2.7, 22.4, 8.8 ), 129.9, 138, { finish: 'stone', wall: '#8f5f54' } ),
	],
};
