import { box, round, spire } from '../shape.mjs';

// The Thurgood Marshall Courthouse: a low pale granite block with a row of tall columns on Foley Square, and out of
// its middle a square tower of thirty floors ending in a gilded pyramid.
const pale = '#dcd3c0', stone = { finish: 'stone', wall: '#e2dac9' }, wall = { style: 'civic', wall: pale, glass: 'smoke', floor: 4.4, bay: 3.8 };
const shaft = { style: 'rockefeller', wall: pale, glass: 'smoke', floor: 3.9, bay: 4 }, gold = { finish: 'ribs', wall: '#d0a544' };
const c = [ - 15.9, - 2.8 ], square = r => box( c[ 0 ] - r, c[ 1 ] - r, c[ 0 ] + r, c[ 1 ] + r );
export default {
	id: 'thurgood-marshall-courthouse', at: [ 40.713759, - 74.002337 ], heading: 54.2, pieces: [
		{ ring: [ [ 13.4, - 25.5 ], [ 20.3, - 24.6 ], [ 39.1, 42 ], [ 29.3, 53.3 ], [ 17.1, 61.7 ], [ 8.1, 60.3 ], [ - 1.8, 54 ], [ - 21.9, 49.2 ], [ - 17.6, 17.2 ], [ - 32.4, 8.2 ], [ - 61.8, - 1.3 ], [ - 51.4, - 25 ], [ - 44.5, - 25.5 ] ], y: [ 0, 24 ], ...wall },
		// The columns: a stone foot with steps, ten shafts, the beam over them and the storey above that.
		{ ring: box( - 45, - 33.4, 13.8, - 24 ), y: [ 0, 3 ], top: box( - 45, - 31.2, 13.8, - 24 ), ...stone },
		...Array.from( { length: 10 }, ( _, i ) => ( { ring: round( - 39.6 + i * 5.36, - 29.4, 0.95, 0.95, 8 ), y: [ 3, 17.6 ], ...stone } ) ),
		...[ - 43.6, 12.4 ].map( x => ( { ring: box( x - 1.5, - 30.8, x + 1.5, - 24 ), y: [ 3, 17.6 ], ...stone } ) ),
		{ ring: box( - 45.3, - 31, 14.1, - 24 ), y: [ 17.6, 21 ], ...stone },
		{ ring: box( - 44.4, - 29.8, 13.2, - 16 ), y: [ 21, 27 ], ...wall },
		// The tower.
		{ ring: square( 15.9 ), y: [ 0, 108 ], ...shaft }, { ring: square( 16.4 ), y: [ 108, 110 ], ...stone },
		{ ring: square( 14.6 ), y: [ 110, 126 ], ...shaft }, { ring: square( 13.2 ), y: [ 126, 141 ], ...shaft, floor: 7.5 },
		{ ring: square( 13.8 ), y: [ 141, 143 ], ...stone }, { ring: square( 12 ), y: [ 143, 149 ], ...stone },
		{ ring: square( 12.1 ), y: [ 149, 171 ], top: square( 1.7 ), ...gold },
		{ ring: square( 1.6 ), y: [ 171, 175 ], ...stone }, spire( square( 1.9 ), 175, 180, gold ),
	],
};
