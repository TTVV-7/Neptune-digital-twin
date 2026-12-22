import { round, stack } from '../shape.mjs';

// Exchange Place Centre, 10 Exchange Place in Jersey City: green glass over a stone foot, with a half-round bay on the river side
// that goes on up past the flat roof in round steps to a mast. x ahead is north, z toward the Hudson.
const glass = { style: 'glass_fins', wall: '#a9beb4', glass: 'green', floor: 4, bay: 3 }, stone = { style: 'granite', wall: '#cbbfae', floor: 4.2, bay: 4.2 };
const X = 2.8, Z = 15, bay = Array.from( { length: 9 }, ( _, i ) => { const a = i / 8 * Math.PI; return [ X + Math.cos( a ) * 14.6, Z + Math.sin( a ) * 14.6 ]; } );
const low = [ [ 20.8, - 63.1 ], [ 20.8, 20.6 ], [ 17.2, 20.8 ], [ 12, 27.1 ], [ 2.7, 30 ], [ - 6.4, 27 ], [ - 11.4, 20.6 ], [ - 21.3, 20.4 ], [ - 21.6, - 10.6 ], [ - 30.4, - 13.9 ], [ - 34.2, - 22.4 ], [ - 29.8, - 30.4 ], [ - 21.4, - 32.6 ], [ - 21.2, - 63.3 ] ];
const shaft = d => [ [ 20.5 - d, - 62.8 + d * 2.4 ], [ 20.5 - d, 15 ], ...bay, [ - 21 + d, 15 ], [ - 21 + d, - 62.8 + d * 2.4 ] ];
export default {
	id: 'exchange-place-centre', at: [ 40.71667, - 74.033106 ], heading: 9, pieces: [
		{ ring: low, y: [ 0, 25 ], ...stone },
		...stack( [ [ shaft( 0 ), 113 ], [ shaft( 2.4 ), 121 ], [ shaft( 5 ), 129 ] ], glass, 25 ),
		...stack( [ [ round( X, Z, 12, 12, 16 ), 137 ], [ round( X, Z, 8.6, 8.6, 16 ), 141 ] ], glass, 129 ),
		{ ring: round( X, Z, 0.7, 0.7, 6 ), y: [ 141, 157 ], top: round( X, Z, 0.2, 0.2, 6 ), finish: 'metal', wall: '#c2c8c6' },
	],
};
