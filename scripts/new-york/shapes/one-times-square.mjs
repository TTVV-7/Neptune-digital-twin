import { box, loft, round, shrink, stack } from '../shape.mjs';

// One Times Square: a thin wedge of glass between Broadway and Seventh Avenue, its narrow end up the
// square carrying one lit screen over another right to the top, a taller part behind, and the New Year's ball on its pole.
const wedge = [ [ - 7.7, - 10.5 ], [ 10.7, - 4.5 ], [ 33.1, 1.4 ], [ 31.1, 8 ], [ - 12.8, 8 ] ];
const tower = [ [ - 7.1, - 9.4 ], [ 9.8, - 3.8 ], [ 7.6, 7.1 ], [ - 11.6, 7.2 ] ];
const glass = { style: 'glass_fins', wall: '#aeb9c0', glass: 'sky', floor: 4.4, bay: 3 };
const steel = { finish: 'metal', wall: '#4a4f55' };
// A slab along the line a to b, from u0 to u1 m along it and v0 to v1 m out to its right (up the square).
const slab = ( [ ax, az ], [ bx, bz ] ) => {

	const l = Math.hypot( bx - ax, bz - az ), dx = ( bx - ax ) / l, dz = ( bz - az ) / l;
	return ( u0, u1, v0, v1 ) => [ [ u0, v0 ], [ u1, v0 ], [ u1, v1 ], [ u0, v1 ] ].map( ( [ u, v ] ) => [ ax + dx * u + dz * v, az + dz * u - dx * v ] );

};
const nose = slab( [ 33.1, 1.4 ], [ 31.1, 8 ] ), brow = slab( [ 9.8, - 3.8 ], [ 7.6, 7.1 ] );
// The screens, each in two halves (the game hangs its own moving adverts on walls over 7 m wide: they go on the frame behind, just in front of these).
const screens = ( at, u0, u1, v, list ) => list.flatMap( ( [ from, to, wall ] ) => [ [ u0, ( u0 + u1 ) / 2 ], [ ( u0 + u1 ) / 2, u1 ] ].map( ( [ a, b ] ) => ( { ring: at( a, b, v - 3.2, v ), y: [ from, to ], finish: 'glow', wall } ) ) );
// A ring with its long walls cut into stretches under 7 m: the game hangs its adverts on longer ones, and a thin band high up shouldn't get any.
const short = ring => ring.flatMap( ( a, i ) => { const b = ring[ ( i + 1 ) % ring.length ], n = Math.ceil( Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ) / 6.9 ); return Array.from( { length: n }, ( _, k ) => [ a[ 0 ] + ( b[ 0 ] - a[ 0 ] ) * k / n, a[ 1 ] + ( b[ 1 ] - a[ 1 ] ) * k / n ] ); } );
export default {
	id: 'one-times-square', at: [ 40.756135, - 73.986575 ], heading: 14.4, pieces: [
		{ ring: wedge, y: [ 0, 79 ], ...glass },
		{ ring: short( shrink( wedge, 1.03 ) ), y: [ 78.6, 80.4 ], finish: 'metal', wall: '#d5d9da' },
		{ ring: tower, y: [ 80.4, 108 ], ...glass },
		{ ring: short( shrink( tower, 1.05 ) ), y: [ 106.5, 110.6 ], finish: 'metal', wall: '#d5d9da' },
		// The frame up the narrow end, and its screens; the same on the taller part behind.
		{ ring: nose( - 2.1, 9, - 2.4, 1 ), y: [ 5, 84 ], ...steel },
		...screens( nose, - 1.7, 8.6, 1.35, [ [ 6, 15, '#d8463f' ], [ 16, 33, '#2f6fd0' ], [ 34, 51, '#e6e2d6' ], [ 52, 66, '#c43c86' ], [ 67, 83, '#27a3b4' ] ] ),
		{ ring: brow( - 0.6, 11.7, - 2.4, 0.9 ), y: [ 80.4, 111.5 ], ...steel },
		...screens( brow, - 0.2, 11.3, 1.25, [ [ 85, 97.5, '#e8a33a' ], [ 98.5, 110.6, '#3c57c9' ] ] ),
		...stack( [ [ box( - 5, - 3, 3, 3.4 ), 113.5 ], [ round( - 1, 0, 0.45, 0.45, 6 ), 134 ] ], { finish: 'metal', wall: '#b9bec1' }, 110.6 ),
		...loft( [ [ round( - 1, 0, 0.9, 0.9, 10 ), 127.6 ], [ round( - 1, 0, 1.9, 1.9, 10 ), 128.7 ], [ round( - 1, 0, 1.9, 1.9, 10 ), 130.3 ], [ round( - 1, 0, 0.9, 0.9, 10 ), 131.4 ] ], { finish: 'glow', wall: '#dfe9f5' } ),
	],
};
