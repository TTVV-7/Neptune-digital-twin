import { box } from '../../new-york/shape.mjs';

// Lonsdale Quay Market (1986): white concrete and glass under long glass roofs, red steel along its terraces,
// and at the corner by the water the red stair tower with the big white Q turning on top.
const white = { style: 'concrete_office', wall: '#ecebe5', glass: 'steel', floor: 4, bay: 4.4 }, plain = { finish: 'stone', wall: '#e8e6df' }, red = { finish: 'metal', wall: '#c9252b', hang: true }, roof = { style: 'glass_banded', wall: '#dfe3e2', glass: 'clear', floor: 1.6, bay: 1.6 };
const tower = [ 13, - 41 ];
const post = ( x, z, from, to, wide = 0.3, look = red ) => ( { ring: box( x - wide / 2, z - wide / 2, x + wide / 2, z + wide / 2 ), y: [ from, to ], ...look } );
const T = [ [ - 1.6, - 1.6 ], [ 1.6, - 1.6 ], [ 1.6, 1.6 ], [ - 1.6, 1.6 ] ];
export default {
	id: 'lonsdale-quay', at: [ 49.310195, - 123.081945 ], heading: 33.6, pieces: [
		{ ring: box( - 42, - 33, 78, 13 ), y: [ 0, 8.6 ], ...white }, { ring: box( - 42.6, - 33.6, 78.6, 13.6 ), y: [ 8.6, 9.3 ], ...plain },
		// (Its long glass roofs, pitched like a greenhouse.)
		...[ - 22, 0 ].map( z => ( { ring: box( - 34, z - 5, 70, z + 5 ), y: [ 9.3, 13 ], top: [ [ - 34, z - 0.1 ], [ 70, z - 0.1 ], [ 70, z + 0.1 ], [ - 34, z + 0.1 ] ], ...roof } ) ),
		{ ring: box( 38, - 31, 76, - 11 ), y: [ 9.3, 13.5 ], ...white },
		// Red steel frames and a red roof over the terrace.
		...Array.from( { length: 9 }, ( _, i ) => post( - 40 + i * 9, - 37.5, 0, 6.6 ) ), { ring: box( - 41, - 38.2, 33, - 33 ), y: [ 6.6, 7.6 ], top: box( - 41, - 34, 33, - 33 ), ...red }, { ring: box( - 41, - 37.6, 33, - 37.3 ), y: [ 3.4, 3.7 ], ...red },
		// The tower.
		...T.map( ( [ x, z ] ) => post( tower[ 0 ] + x, tower[ 1 ] + z, 0, 21 ) ), post( ...tower, 0, 27, 0.5 ),
		...Array.from( { length: 6 }, ( _, i ) => ( { ring: box( tower[ 0 ] - 2.4, tower[ 1 ] - 2.4, tower[ 0 ] + 2.4, tower[ 1 ] + 2.4 ), y: [ 3.2 + i * 3.4, 3.45 + i * 3.4 ], ...red } ) ),
		...Array.from( { length: 6 }, ( _, i ) => ( { ring: box( tower[ 0 ] - 2.4, tower[ 1 ] - 2.4, tower[ 0 ] + 2.4, tower[ 1 ] - 2.3 ), y: [ 4.35 + i * 3.4, 4.45 + i * 3.4 ], ...red } ) ),
		// Its Q: a white ring and a tail, flat to the avenue.
		...Array.from( { length: 16 }, ( _, i ) => { const a = i / 16 * 2 * Math.PI, r = 2.1; return { ring: box( tower[ 0 ] + Math.cos( a ) * r - 0.45, tower[ 1 ] - 0.2, tower[ 0 ] + Math.cos( a ) * r + 0.45, tower[ 1 ] + 0.2 ), y: [ 27 + Math.sin( a ) * r - 0.45, 27 + Math.sin( a ) * r + 0.45 ], finish: 'glow', wall: '#fbf6ec', hang: true }; } ),
		{ ring: box( tower[ 0 ] + 0.8, tower[ 1 ] - 0.25, tower[ 0 ] + 1.5, tower[ 1 ] + 0.25 ), y: [ 24.6, 26 ], finish: 'glow', wall: '#fbf6ec', hang: true },
	],
};
