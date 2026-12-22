import { box, loft } from '../shape.mjs';

// Five Manhattan West: a wide old concrete block whose lower floors slope in, now wrapped in glass that
// is folded like a pleated skirt, a fold to every floor.
const glass = { style: 'glass_fins', wall: '#c4cfd3', glass: 'clear', floor: 4.7, bay: 2.2 }, F = 4.7, N = 10;
// (k 0 at the pavement, 1 where the slope ends; out: how far a fold sticks out.)
const ring = ( k, out ) => { const w = v => v * k; return [ [ 91.5 - w( 16.4 ) + out, 38 + out ], [ - 48.2 + w( 16.4 ) - out, 37.6 + out ], [ - 48.1 + w( 16.4 ) - out, - 42.3 + w( 8.4 ) - out ], [ 91.6 - w( 16.4 ) + out, - 42.4 + w( 8.4 ) - out ] ]; };
const folds = [];
for ( let i = 0; i < N; i ++ ) folds.push( [ ring( i / N, 0 ), i * F ], [ ring( ( i + 0.5 ) / N, 0.9 ), ( i + 0.5 ) * F ] );
folds.push( [ ring( 1, 0 ), N * F ] );
export default {
	id: 'five-manhattan-west', at: [ 40.752885, - 73.999612 ], heading: 28.8, pieces: [
		...loft( folds, glass ),
		...loft( [ [ ring( 1, 0 ), 47 ], [ ring( 1, 0.8 ), 49.4 ], [ ring( 1, 0 ), 51.7 ], [ ring( 1, 0.8 ), 54 ], [ ring( 1, 0 ), 56.4 ], [ ring( 1, 0.8 ), 58.8 ], [ ring( 1, 0 ), 61.1 ], [ ring( 1, 0.4 ), 66.8 ] ], glass ),
		// The four stair towers at its corners.
		...[ [ - 31, 36.6, - 22, 42.2 ], [ 65, 36.6, 74, 42.3 ] ].map( q => ( { ring: box( ...q ), y: [ 0, 71 ], ...glass, wall: '#aab5ba', glass: 'grey' } ) ),
		...[ [ - 30.9, - 34.6, - 25.3, - 28.1 ], [ 68.8, - 34.6, 74.4, - 27.5 ] ].map( q => ( { ring: box( ...q ), y: [ 60, 71 ], ...glass, wall: '#aab5ba', glass: 'grey' } ) ),
		{ ring: box( - 14, - 18, 56, 24 ), y: [ 66.8, 71 ], finish: 'metal', wall: '#8d9598' },
	],
};
