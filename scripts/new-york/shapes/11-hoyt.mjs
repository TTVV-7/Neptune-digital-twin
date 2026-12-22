import { loft } from '../shape.mjs';

// 11 Hoyt Street: a tall slab of white concrete whose bays swell out and in again in long slanting folds, like
// cloth, over a low base with a garden on it.
const four = [ [ 17.4, - 0.5 ], [ 17.8, 28.2 ], [ - 30.6, 22.6 ], [ - 30.5, 5.4 ] ], bays = [ 4, 7, 3, 7 ];
// The plan at one height: every bay comes out to a point in its middle, some more and some less, by its number and the height.
const folds = h => four.flatMap( ( a, i ) => {

	const b = four[ ( i + 1 ) % 4 ], n = bays[ i ], l = Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ), out = [ ( b[ 1 ] - a[ 1 ] ) / l, - ( b[ 0 ] - a[ 0 ] ) / l ];
	const at = ( t, d ) => [ a[ 0 ] + ( b[ 0 ] - a[ 0 ] ) * t + out[ 0 ] * d, a[ 1 ] + ( b[ 1 ] - a[ 1 ] ) * t + out[ 1 ] * d ];
	return Array.from( { length: n }, ( _, k ) => [ at( k / n, 0 ), at( ( k + 0.5 ) / n, 0.9 + 0.8 * Math.sin( k * 1.9 + i * 2 + h / 24 ) ) ] ).flat();

} );
const white = { style: 'eggcrate', wall: '#e4e2da', glass: 'grey', floor: 3.4, bay: 3.5 };
export default {
	id: '11-hoyt', at: [ 40.689839, - 73.985038 ], heading: 27.4, pieces: [
		{ ring: [ [ 33.2, 15.7 ], [ 33.3, 50.4 ], [ - 35.5, 50.3 ], [ - 35.5, - 34.2 ], [ 26.6, - 34.3 ], [ 27.1, - 26.4 ], [ 34.2, - 26.5 ] ], y: [ 0, 9 ], ...white, floor: 4.5, bay: 4 },
		...loft( [ 9, 45, 80, 115, 150, 187 ].map( h => [ folds( h ), h ] ), white ),
	],
};
