import { box, loft, round } from '../shape.mjs';

// The Battery Maritime Building: the old ferry house of painted iron, green and buff, a porch of tall columns
// along the street over its ground floor, great arches for the boats on the water side, and a new glass storey above.
const iron = { finish: 'metal', wall: '#9cab8f' }, buff = { finish: 'stone', wall: '#d3c39d' };
const front = - 30.6;
export default {
	id: 'battery-maritime', at: [ 40.701052, - 74.011772 ], heading: 73.4, pieces: [
		{ ring: box( - 37.8, front, 44.2, - 20 ), y: [ 0, 6 ], style: 'cast_iron', wall: '#9cab8f', floor: 6, bay: 4.6 },
		// The porch: its back wall, columns in pairs, the beam over them.
		{ ring: box( - 37.4, - 26.4, 43.8, - 19 ), y: [ 6, 16 ], style: 'cast_iron', wall: '#cdbd98', floor: 5, bay: 4.6 },
		...[ - 36.6, - 27.4, - 18.2, - 9, 0.2, 6.2, 15.4, 24.6, 33.8, 43 ].flatMap( x => loft( [ [ round( x, - 29.6, 0.62, 0.62, 8 ), 6 ], [ round( x, - 29.6, 0.5, 0.5, 8 ), 15 ], [ round( x, - 29.6, 0.85, 0.85, 8 ), 16 ] ], iron ) ),
		{ ring: box( - 38.2, - 30.9, 44.6, - 19 ), y: [ 16, 18.4 ], ...iron },
		{ ring: box( - 38.2, - 30.9, 44.6, - 17 ), y: [ 18.4, 21.4 ], top: [ [ - 34, - 25.6 ], [ 40.4, - 25.6 ], [ 40.4, - 22 ], [ - 34, - 22 ] ], finish: 'ribs', wall: '#8fae9c' },
		// The halls, and the slips: three wide arches on the water.
		{ ring: box( - 35.8, - 20.4, 44, 13 ), y: [ 0, 16 ], style: 'cast_iron', wall: '#c9ba97', floor: 5.3, bay: 4.6 },
		{ ring: [ [ - 45.6, 11.6 ], [ 51.5, 12.8 ], [ 51.5, 29.3 ], [ - 45.6, 29.3 ] ], y: [ 0, 15 ], style: 'gothic', wall: '#a7b397', floor: 15, bay: 16 },
		{ ring: [ [ - 46, 11.2 ], [ 51.9, 12.4 ], [ 51.9, 29.8 ], [ - 46, 29.8 ] ], y: [ 15, 17.6 ], ...buff },
		{ ring: box( - 24, - 14, 32, 8 ), y: [ 16, 28 ], style: 'glass_fins', wall: '#b9c6c8', glass: 'sky', floor: 4, bay: 3 },
		{ ring: box( - 24.8, - 14.8, 32.8, 8.8 ), y: [ 28, 29 ], finish: 'metal', wall: '#b9bdbb' },
	],
};
