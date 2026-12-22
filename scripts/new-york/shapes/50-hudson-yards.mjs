import { box } from '../shape.mjs';

// 50 Hudson Yards: a big dark glass block ruled into squares by thin pale stone lines, with a lower block to the west.
const glass = { style: 'glass_fins', wall: '#5d6870', glass: 'steel', floor: 4.2, bay: 3 }, line = { finish: 'stone', wall: '#9ba1a4' };
const X = 27, W = - 26.9, E = 48.7, LOW = - 45.3, P = 0.5;
const bands = ( x0, z0, x1, z1, from, to, step ) => { const out = []; for ( let y = from; y <= to + 0.1; y += step ) out.push( { ring: box( x0 - P, z0 - P, x1 + P, z1 + P ), y: [ y - 0.7, y ], ...line } ); return out; };
export default {
	id: '50-hudson-yards', at: [ 40.754519, - 74.000119 ], heading: 28.8, pieces: [
		{ ring: box( - 27.6, - 53.2, 27.6, 53.2 ), y: [ 0, 33.6 ], ...glass },
		{ ring: box( - X, LOW, X, - 20 ), y: [ 0, 159.6 ], ...glass },
		{ ring: box( - X, W, X, E ), y: [ 0, 302.4 ], ...glass },
		{ ring: box( - X + 2, W + 2, X - 2, E - 2 ), y: [ 302.4, 308.2 ], finish: 'metal', wall: '#6c7276' },
		// The grid: a line at every fifth floor and between the wide bays.
		...bands( - 27.6, - 53.2, 27.6, 53.2, 16.8, 34.2, 16.8 ),
		...bands( - X, LOW, X, - 20, 54.6, 160, 21 ),
		...bands( - X, W, X, E, 54.6, 303, 20.65 ).map( p => ( { ...p, ring: box( - X - P - 0.1, W - P, X + P + 0.1, E + P ) } ) ),
		...[ - X - 0.1, - 9, 9, X + 0.1 ].flatMap( x => [ { ring: box( x - 0.35, E - 0.3, x + 0.35, E + 0.8 ), y: [ 0, 303 ] }, { ring: box( x - 0.35, W - 0.8, x + 0.35, W + 0.3 ), y: [ 0, 303 ] }, { ring: box( x - 0.35, LOW - 0.8, x + 0.35, LOW + 0.3 ), y: [ 0, 160.3 ] } ] ),
		...[ - X, X ].flatMap( x => [ - 8, 11, 30 ].map( z => ( { ring: box( x - 0.9, z - 0.35, x + 0.9, z + 0.35 ), y: [ 0, 303 ] } ) ) ),
	].map( p => p.style || p.finish ? p : { ...p, ...line } ),
};
