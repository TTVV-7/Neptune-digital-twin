import { box, cut, fins, loft, round, shrink } from '../shape.mjs';

// The Carlyle: a pale brick block on Madison Avenue whose shoulders step up in chevrons to a slim tower with cut corners
// and a pointed roof of green and gold.
const brick = { style: 'prewar', wall: '#cbc3b3', glass: 'smoke', floor: 3.35, bay: 3.5 }, trim = { finish: 'stone', wall: '#d9cfba' }, roof = { finish: 'ribs', wall: '#8f9a6a' }, gold = { finish: 'metal', wall: '#c9a24e' };
const walls = ( x0, z0, x1, z1, from, to ) => ( { ring: box( x0, z0, x1, z1 ), y: [ from, to ], ...brick } );
const X = - 4, Z = - 10.5, at = ( k, c ) => cut( X - 8.6 * k, Z - 8.6 * k, X + 8.6 * k, Z + 8.6 * k, c * k );
export default {
	id: 'the-carlyle', at: [ 40.774416, - 73.963037 ], heading: 29.2, pieces: [
		{ ring: [ [ 11.1, 20.9 ], [ 13.3, 21.2 ], [ 13.5, 33.5 ], [ - 16.4, 33.7 ], [ - 16.4, - 22.7 ], [ 14.8, - 22.5 ], [ 14.6, 13.3 ], [ 11, 13.3 ] ], y: [ 0, 48 ], ...brick },
		{ ring: box( - 16.6, - 22.9, 14.9, 13 ), y: [ 0, 8.6 ], style: 'civic', wall: '#dcd3c1', glass: 'smoke', floor: 4.3, bay: 3.5 }, { ring: box( - 16.8, - 23.1, 15.1, 13 ), y: [ 8.6, 9.4 ], ...trim },
		...fins( - 16.4, - 22.7, 14.7, 13, 7, 43, 48.6, trim, { out: 0.25, wide: 1.1, tip: 1 } ),
		walls( - 14.6, 18, 11, 32, 48, 54 ), walls( - 15, - 21.4, 12.6, 9, 48, 57 ), ...fins( - 15, - 21.4, 12.6, 9, 6, 52, 57.6, trim, { out: 0.25, wide: 1.1, tip: 1 } ),
		walls( - 14.2, - 20.6, 8, 2, 57, 65 ), ...fins( - 14.2, - 20.6, 8, 2, 5, 60, 65.8, trim, { out: 0.3, wide: 1.1, tip: 1.2 } ),
		{ ring: at( 1.08, 3.4 ), y: [ 0, 72 ], ...brick }, { ring: at( 1, 3.4 ), y: [ 72, 118 ], ...brick }, { ring: at( 1.05, 3.4 ), y: [ 72, 72.8 ], ...trim }, { ring: at( 1.04, 3.4 ), y: [ 118, 119 ], ...trim },
		{ ring: at( 0.86, 3.4 ), y: [ 119, 123 ], ...brick }, { ring: at( 0.9, 3.4 ), y: [ 123, 123.8 ], ...trim },
		...loft( [ [ at( 0.84, 3.4 ), 123.8 ], [ at( 0.5, 3.4 ), 130 ], [ at( 0.16, 3.4 ), 134.6 ] ], roof ), ...loft( [ [ round( X, Z, 1.2, 1.2, 8 ), 134.6 ], [ round( X, Z, 0.6, 0.6, 8 ), 136 ], [ round( X, Z, 0.08, 0.08, 8 ), 139.4 ] ], gold ),
	],
};
