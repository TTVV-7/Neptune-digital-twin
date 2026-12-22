import { loft } from '../shape.mjs';

// The Oculus: white steel ribs standing in two rows along a long oval, leaning in to the skylight along its
// back and then sweeping up and out over the street as a pair of spiky wings.
const white = { finish: 'metal', wall: '#f2f2ee' }, glass = { style: 'glass_fins', wall: '#e4e6e5', glass: 'grey', floor: 4, bay: 1.7 };
// The oval's long middle line is not quite square to the heading.
const lean = ( [ x, z ] ) => [ 0.7 + x + z * 0.165, z + 0.3 ];
// The glass body: [ height, half its width, half its length ].
const body = [ [ 0, 15.6, 53 ], [ 11, 14, 48.5 ], [ 21, 8.6, 37 ], [ 29, 1.6, 19 ] ];
const oval = ( rx, rz, n = 16 ) => Array.from( { length: n }, ( _, i ) => { const a = ( i + 0.5 ) / n * 2 * Math.PI; return lean( [ Math.cos( a ) * rx, Math.sin( a ) * rz ] ); } );
const at = y => { const i = Math.max( 1, body.findIndex( b => b[ 0 ] >= y ) ), [ a, b ] = [ body[ i - 1 ], body[ i ] ], t = ( y - a[ 0 ] ) / ( b[ 0 ] - a[ 0 ] ); return [ a[ 1 ] + ( b[ 1 ] - a[ 1 ] ) * t, a[ 2 ] + ( b[ 2 ] - a[ 2 ] ) * t ]; };
const wide = ( y, z ) => { const [ rx, rz ] = at( y ); return Math.max( 1.2, rx * Math.sqrt( Math.max( 0, 1 - ( z / rz ) ** 2 ) ) ); };
const across = ( side, x, z, deep, thick = 0.5 ) => [ [ x - deep, z - thick ], [ x + 0.9, z - thick ], [ x + 0.9, z + thick ], [ x - deep, z + thick ] ].map( ( [ a, b ] ) => lean( [ a * side, b ] ) );
const ribs = [], N = 21;
for ( let i = 0; i < N; i ++ ) {

	const z = - 48 + 96 * i / ( N - 1 ), k = 1 - ( z / 53 ) ** 2;
	// How high the body is here.
	let top = 29;
	while ( at( top )[ 1 ] * 0.96 < Math.abs( z ) ) top -= 0.25;
	for ( const side of [ - 1, 1 ] ) {

		// From the pavement up the body to the skylight, then the wing: out and up, longest in the middle.
		const x = wide( top, z ), up = [ 0, 11, 21, top ].filter( ( y, j ) => j === 3 || y < top - 2 ).map( y => [ across( side, y === top ? x : wide( y, z ), z, 1.2 ), y ] );
		ribs.push( ...loft( [ ...up, [ across( side, x + 6 + 19 * k, z * 1.06, - 0.35, 0.18 ), top + 4 + 18 * k ] ], white ) );

	}

}
export default {
	id: 'oculus', at: [ 40.711543, - 74.011422 ], heading: 49.5, pieces: [
		...loft( body.map( ( [ y, rx, rz ] ) => [ oval( rx, rz ), y ] ), glass ),
		...ribs,
	],
};
