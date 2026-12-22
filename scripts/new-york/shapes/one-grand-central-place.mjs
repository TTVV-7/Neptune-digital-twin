import { box, loft, move } from '../shape.mjs';

// One Grand Central Place (the Lincoln Building): brown brick wings in steps on both sides of a broad flat slab, tall
// pointed windows in pale stone under its cornice, and a low dark roof.
const brick = { style: 'prewar', wall: '#a88c62', glass: 'smoke', floor: 3.6, bay: 4.7 }, pale = { finish: 'stone', wall: '#bfa97f' };
const west = [ - 24.9, - 7.4 ], east = [ 9.8, 27.1 ];
// A pointed arch on a broad side: way - 1 the south, 1 the north.
const arch = ( z, half, from, top, out, way, look ) => {

	const plane = way < 0 ? [ - 6.4 - out, - 5 ] : [ 11, 12.6 + out ];
	return loft( [ [ half, from ], [ half, top - half * 1.5 ], ...half > 2 ? [ [ half * 0.72, top - half * 0.7 ] ] : [], [ 0.12, top ] ].map( ( [ w, y ] ) => [ box( plane[ 0 ], z - w, plane[ 1 ], z + w ), y ] ), look );

};
export default {
	id: 'one-grand-central-place', at: [ 40.752117, - 73.978717 ], heading: 28.8, pieces: [
		{ ring: box( - 31.2, - 30.5, 31, 27.1 ), y: [ 0, 14.4 ], style: 'loft', wall: '#b9a886', glass: 'smoke', floor: 4.8, bay: 5.4 },
		{ ring: box( - 14.9, - 65.4, 2.4, - 30.4 ), y: [ 0, 14.4 ], style: 'loft', wall: '#b9a886', glass: 'smoke', floor: 4.8, bay: 5.4 },
		{ ring: box( - 14.8, - 65.2, 2.3, - 24.8 ), y: [ 14.4, 39.6 ], ...brick },
		{ ring: box( - 14.7, - 57.8, 2.2, - 24.8 ), y: [ 39.6, 61.2 ], ...brick },
		{ ring: box( - 14.6, - 51, 2.1, - 24.8 ), y: [ 61.2, 72 ], ...brick },
		// The wings, two each side of a court to the south and to the north.
		...[ west, east ].flatMap( ( [ a, b ] ) => [
			{ ring: box( - 31.1, a, - 6.2, b ), y: [ 14.4, 28.8 ], ...brick }, { ring: box( - 24.8, a, - 6.2, b ), y: [ 28.8, 50.4 ], ...brick },
			{ ring: box( - 18.6, a, - 6.2, b ), y: [ 50.4, 72 ], ...brick }, { ring: box( - 12.5, a, - 6.2, b ), y: [ 72, 90 ], ...brick },
			{ ring: box( 12.4, a, 30.9, b ), y: [ 14.4, 50.4 ], ...brick }, { ring: box( 12.4, a, 24.9, b ), y: [ 50.4, 72 ], ...brick }, { ring: box( 12.4, a, 18.9, b ), y: [ 72, 90 ], ...brick },
		] ),
		{ ring: box( - 6.4, - 24.8, 12.6, 27.1 ), y: [ 14.4, 198 ], ...brick },
		// The top: string courses, three great windows on each broad side, a cornice, the roof.
		...[ [ 163.5, 1 ], [ 190.6, 1 ] ].map( ( [ y, h ] ) => ( { ring: box( - 7.1, - 25.5, 13.3, 27.8 ), y: [ y, y + h ], ...pale } ) ),
		{ ring: box( - 7.5, - 25.9, 13.7, 28.2 ), y: [ 197, 199.4 ], ...pale },
		...[ - 1, 1 ].flatMap( way => [ - 15.4, 1.15, 17.7 ].flatMap( z => [ ...arch( z, 4.7, 164.5, 188.6, 0.4, way, pale ), ...[ - 2.75, 0, 2.75 ].flatMap( d => arch( z + d, 1.05, 166, d ? 180.5 : 184.5, 0.7, way, { style: 'glass_fins', wall: '#5c5242', glass: 'smoke', floor: 3.6, bay: 1 } ) ) ] ) ),
		{ ring: box( - 5.6, - 22, 11.8, 24.3 ), y: [ 199.4, 205.5 ], top: move( box( - 1.6, - 11, 1.6, 11 ), 3.1, 1.15 ), finish: 'ribs', wall: '#54575b' },
	],
};
