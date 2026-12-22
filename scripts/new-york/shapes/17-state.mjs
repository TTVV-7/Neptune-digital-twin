import { box, round } from '../shape.mjs';

// 17 State Street: a quarter circle of mirror glass, its curve toward the harbour, up on columns over a glass
// lobby, with a white frame of fins round the machines on its roof. The curve looks south and west.
const X = 15.9, Z = 15.2;	// (The circle's middle: the corner at the back.)
const quarter = ( r, n = 14 ) => [ [ X, Z ], ...Array.from( { length: n + 1 }, ( _, i ) => { const a = Math.PI + i / n * Math.PI / 2; return [ X + Math.cos( a ) * r, Z + Math.sin( a ) * r ]; } ) ];
const glass = { style: 'glass_fins', wall: '#d8dfe2', glass: 'sky', floor: 3.75, bay: 3 }, white = { finish: 'metal', wall: '#dfe2e2' };
export default {
	id: '17-state', at: [ 40.70292, - 74.013959 ], heading: 2.2, pieces: [
		{ ring: quarter( 32, 8 ), y: [ 0, 9 ], style: 'glass_fins', wall: '#aab6ba', glass: 'grey', floor: 9, bay: 3 },
		...[ 1, 3, 5, 7, 9, 11, 13 ].map( i => { const a = Math.PI + i / 14 * Math.PI / 2; return { ring: round( X + Math.cos( a ) * 34.4, Z + Math.sin( a ) * 34.4, 0.8, 0.8, 8 ), y: [ 0, 9 ], ...white }; } ),
		{ ring: quarter( 36 ), y: [ 9, 10.4 ], ...white },
		{ ring: quarter( 35.6 ), y: [ 10.4, 157 ], ...glass },
		{ ring: quarter( 35.9 ), y: [ 157, 158.4 ], ...white },
		{ ring: quarter( 27, 8 ), y: [ 158.4, 166 ], finish: 'ribs', wall: '#d3d7d8' },
		{ ring: box( - 2.8, - 1.7, - 1.6, - 0.5 ), y: [ 166, 174 ], ...white },
	],
};
