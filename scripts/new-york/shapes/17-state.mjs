import { box, round } from '../shape.mjs';

// 17 State Street: a quarter circle of mirror glass, its curve toward the harbour, up on columns over a glass
// lobby; its two straight backs, to the north and east, are white metal bands and dark strips of window. The curve looks south and west.
const X = 15.9, Z = 15.2;	// (The circle's middle: the corner at the back.)
const quarter = ( r, n = 14 ) => [ [ X, Z ], ...Array.from( { length: n + 1 }, ( _, i ) => { const a = Math.PI + i / n * Math.PI / 2; return [ X + Math.cos( a ) * r, Z + Math.sin( a ) * r ]; } ) ];
const glass = { style: 'glass_fins', wall: '#d8dfe2', glass: 'sky', floor: 3.75, bay: 3 }, white = { finish: 'metal', wall: '#dfe2e2' };
const back = d => [ [ X + d, - 20.2 ], [ X + d, Z + d ], [ - 19.5, Z + d ], [ - 19.5, Z - 0.3 ], [ X - 0.3, Z - 0.3 ], [ X - 0.3, - 20.2 ] ];
export default {
	id: '17-state', at: [ 40.70292, - 74.013959 ], heading: 2.2, pieces: [
		{ ring: quarter( 32, 8 ), y: [ 0, 9 ], style: 'glass_fins', wall: '#aab6ba', glass: 'grey', floor: 9, bay: 3 },
		...[ 1, 3, 5, 7, 9, 11, 13 ].map( i => { const a = Math.PI + i / 14 * Math.PI / 2; return { ring: round( X + Math.cos( a ) * 34.4, Z + Math.sin( a ) * 34.4, 0.8, 0.8, 8 ), y: [ 0, 9 ], ...white }; } ),
		{ ring: quarter( 36 ), y: [ 9, 10.4 ], ...white },
		{ ring: quarter( 35.6 ), y: [ 10.4, 157 ], ...glass },
		{ ring: back( 0.4 ), y: [ 10.4, 152.9 ], style: 'ribbon', wall: '#d6d9d9', glass: 'smoke', floor: 3.75, bay: 5.4 },
		{ ring: back( 0.55 ), y: [ 152.9, 158.4 ], ...white },
		{ ring: quarter( 35.9 ), y: [ 157, 158.3 ], ...white },
		// The machines on the roof: a dark frame, and pale boxes on it.
		{ ring: quarter( 28, 8 ), y: [ 158.3, 163 ], finish: 'metal', wall: '#565b5f' },
		{ ring: box( - 2, - 8, 10.5, 10 ), y: [ 163, 168 ], finish: 'ribs', wall: '#b4b8b7' },
		{ ring: box( 0, - 4.5, 8, 6.5 ), y: [ 168, 171.5 ], finish: 'metal', wall: '#8b8f8f' },
	],
};
