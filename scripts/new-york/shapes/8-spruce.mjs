import { box, loft } from '../shape.mjs';

// 8 Spruce Street, New York by Gehry: a T-shaped tower of stainless steel that ripples like hanging cloth, the
// folds wandering as they go up, on a plain brick foot. Its south-west side alone is flat.
const steel = { style: 'granite', wall: '#c4cbd0', glass: 'grey', floor: 3.4, bay: 2.9 }, S = 3.1;
// The T at a height: its flat side, the bar's two ends (z0, z1) and the stem's end (x1).
const plan = ( z0, z1, x1, s ) => [ [ - 24.3, z0 ], [ - 4, z0 ], [ - 4, - 13 - s ], [ x1, - 13 - s ], [ x1, 5.5 + s ], [ - 4.8, 5.5 + s ], [ - 4.8, z1 ], [ - 24.3, z1 ] ];
const ring = ( T, y ) => {

	const out = [];
	let along = 0;
	T.forEach( ( a, i ) => {

		const b = T[ ( i + 1 ) % T.length ], l = Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ), flat = i === T.length - 1, n = flat ? 1 : Math.max( 2, Math.round( l / S ) ), nx = ( b[ 1 ] - a[ 1 ] ) / l, nz = - ( b[ 0 ] - a[ 0 ] ) / l;
		for ( let k = 0; k < n; k ++ ) {

			const t = k / n, s = along + t * l, fold = Math.sin( s / 12.4 * 2 * Math.PI + 1.9 * Math.sin( y / 34 + s / 26 ) ), deep = i === 0 && k === 0 || flat ? 0 : 2.5 * ( 0.6 + 0.4 * Math.sin( y / 23 + s / 9 ) );
			out.push( [ a[ 0 ] + ( b[ 0 ] - a[ 0 ] ) * t + nx * fold * deep, a[ 1 ] + ( b[ 1 ] - a[ 1 ] ) * t + nz * fold * deep ] );

		}

		along += l;

	} );
	return out;

};
const part = ( T, ...ys ) => loft( ys.map( y => [ ring( T, y ), y ] ), steel );
export default {
	id: '8-spruce', at: [ 40.710925, - 74.00557 ], heading: 51.6, pieces: [
		{ ring: [ [ 24.5, - 25.8 ], [ 25.5, 18.2 ], [ - 30.3, 34 ], [ - 30.3, - 26.5 ] ], y: [ 0, 26 ], style: 'loft', wall: '#ad8867', glass: 'smoke', floor: 4.3, bay: 5.5 },
		{ ring: box( - 24.5, - 14, 17, 17 ), y: [ 0, 26.5 ], ...steel },
		...part( plan( - 26, 26, 20.2, 0.5 ), 26, 58, 90 ),
		...part( plan( - 23.8, 21.2, 20, 0.4 ), 90, 115, 140 ),
		...part( plan( - 21.9, 18.4, 18.6, 0.2 ), 140, 160, 180 ),
		...part( plan( - 21.8, 15.2, 16.5, 0 ), 180, 201, 222, 243, 265 ),
		{ ring: box( - 21, - 10, 12, 4 ), y: [ 265, 270 ], finish: 'metal', wall: '#b4bbc0' },
	],
};
