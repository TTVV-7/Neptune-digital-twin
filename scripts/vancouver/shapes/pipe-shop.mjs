import { box } from '../../new-york/shape.mjs';

// The old Pipe Shop at The Shipyards, a restaurant now: a long shed of pale boards under a red tin roof, its tall
// workshop window in the gable to the water, red awnings and umbrellas out in front. The yard's yellow crane stands beyond it.
const boards = { finish: 'ribs', wall: '#d3c8ae' }, red = { finish: 'ribs', wall: '#b13a37' }, awning = { finish: 'stone', wall: '#b32d2f', hang: true }, glass = { style: 'mies', wall: '#4c4f4e', glass: 'steel', floor: 1.6, bay: 1.3, hang: true };
const L = 29.4, W = 6.7, eaves = 7.4, ridge = 12.6;
const gable = ( x0, x1, w, from, to, look ) => ( { ring: box( x0, - w, x1, w ), y: [ from, to ], top: [ [ x0, - 0.08 ], [ x1, - 0.08 ], [ x1, 0.08 ], [ x0, 0.08 ] ], ...look } );
const umbrella = ( x, z ) => [ { ring: box( x - 0.06, z - 0.06, x + 0.06, z + 0.06 ), y: [ 0, 2.5 ], ...boards }, { ring: box( x - 1.8, z - 1.8, x + 1.8, z + 1.8 ), y: [ 2.4, 3.3 ], top: box( x - 0.1, z - 0.1, x + 0.1, z + 0.1 ), ...awning } ];
// THE SHIPYARDS in white letters along its roof, to the ferry side: each letter's strokes on a grid 4 wide and 6 high, [ x0, y0, x1, y1 ].
const A = [ [ 0, 0, 1, 6 ], [ 3, 0, 4, 6 ], [ 1, 5, 3, 6 ], [ 1, 2, 3, 3 ] ], S = [ [ 0, 0, 4, 1 ], [ 3, 1, 4, 3 ], [ 0, 2.5, 4, 3.5 ], [ 0, 3, 1, 5 ], [ 0, 5, 4, 6 ] ], H = [ [ 0, 0, 1, 6 ], [ 3, 0, 4, 6 ], [ 1, 2.5, 3, 3.5 ] ];
const FONT = { A, S, H, T: [ [ 1.5, 0, 2.5, 5 ], [ 0, 5, 4, 6 ] ], E: [ [ 0, 0, 1, 6 ], [ 1, 0, 4, 1 ], [ 1, 2.5, 3.4, 3.5 ], [ 1, 5, 4, 6 ] ], I: [ [ 0, 0, 1, 6 ] ], P: [ [ 0, 0, 1, 6 ], [ 1, 5, 4, 6 ], [ 1, 2.5, 4, 3.5 ], [ 3, 3.5, 4, 5 ] ], Y: [ [ 1.5, 0, 2.5, 3 ], [ 0, 3, 1, 6 ], [ 3, 3, 4, 6 ], [ 1, 2.6, 3, 3.6 ] ], R: [ [ 0, 0, 1, 6 ], [ 1, 5, 4, 6 ], [ 1, 2.5, 4, 3.5 ], [ 3, 3.5, 4, 5 ], [ 2.6, 0, 3.6, 2.5 ] ], D: [ [ 0, 0, 1, 6 ], [ 1, 0, 3.5, 1 ], [ 1, 5, 3.5, 6 ], [ 3, 1, 4, 5 ] ] };
const sign = ( text, x, y, z, u ) => { const out = []; for ( const c of text ) { for ( const [ a, b, d, e ] of FONT[ c ] ?? [] ) out.push( { ring: box( x - d * u, z - 0.12, x - a * u, z ), y: [ y + b * u, y + e * u ], finish: 'glow', wall: '#f6f2e6', hang: true } ); x -= c === 'I' ? 2.2 * u : c === ' ' ? 3 * u : 5.2 * u; } return out; };
const dark = { finish: 'metal', wall: '#33383a', hang: true };
export default {
	id: 'pipe-shop', at: [ 49.310189, - 123.080016 ], heading: 33.5, pieces: [
		{ ring: box( - L, - W, L, W ), y: [ 0, eaves ], ...boards }, gable( - L, L, W, eaves, ridge - 0.3, boards ), gable( - L + 0.5, L + 0.4, W + 0.5, eaves - 0.1, ridge, red ),
		// (The raised strip of roof along the ridge, that let the smoke out.)
		{ ring: box( - 14, - 1.7, 22, 1.7 ), y: [ ridge - 1.2, ridge + 1 ], ...boards }, gable( - 14.4, 22.4, 2.2, ridge + 1, ridge + 1.9, red ),
		{ ring: box( - L - 0.2, - 2.3, - L, 2.3 ), y: [ 0.4, 8.6 ], ...glass },
		...[ - 22, - 13, - 4, 5, 14 ].flatMap( x => [ { ring: box( x, W, x + 5, W + 0.2 ), y: [ 3.6, 5.8 ], ...glass }, { ring: box( x, - W - 0.2, x + 5, - W ), y: [ 3.6, 5.8 ], ...glass } ] ),
		{ ring: box( - L - 3.4, - 5.6, - L, - 2.6 ), y: [ 2.9, 4.4 ], top: [ [ - L - 0.1, - 5.6 ], [ - L, - 5.6 ], [ - L, - 2.6 ], [ - L - 0.1, - 2.6 ] ], ...awning }, { ring: box( - L - 3.4, 2.6, - L, 5.6 ), y: [ 2.9, 4.4 ], top: [ [ - L - 0.1, 2.6 ], [ - L, 2.6 ], [ - L, 5.6 ], [ - L - 0.1, 5.6 ] ], ...awning },
		{ ring: box( 3.6, - 0.9, 17.2, - 0.75 ), y: [ ridge + 1.9, ridge + 3.9 ], ...dark }, ...[ 4.5, 10.4, 16.3 ].map( x => ( { ring: box( x - 0.08, - 0.95, x + 0.08, - 0.7 ), y: [ ridge - 0.6, ridge + 2 ], ...dark } ) ), ...sign( 'THE SHIPYARDS', 16.6, ridge + 2.35, - 0.9, 0.2 ),
		...[ [ - 36, - 4.5 ], [ - 36, 0 ], [ - 36, 4.5 ] ].flatMap( q => umbrella( ...q ) ),
	],
};
