import { box, cut, loft, round } from '../shape.mjs';

// Hearst Tower: glass in a web of big steel triangles, four floors to each, whose corners go in and out like a
// row of beaks; it stands inside the six cast-stone storeys of 1928, with their tall columns.
const X0 = - 20, X1 = 19.4, Z0 = - 26, Z1 = 24.8, FROM = 34, ROW = 16.4, ROWS = 9;
const steel = { finish: 'metal', wall: '#ccd2d5' }, stone = '#cfc6b2';
const glass = { style: 'glass_fins', wall: '#7f8b90', glass: 'smoke', floor: 4.1, bay: 3.2 };
const level = v => FROM + v * ROW;
// (At every other level the corners are cut off by half a triangle.)
const ringAt = ( v, out = 0 ) => cut( X0 - out, Z0 - out, X1 + out, Z1 + out, v % 2 ? 6.4 : 0.5 );

// A steel member on a wall from a to b (metres along it), standing 0.45 m out.
const member = ( a, b, u0, v0, u1, v1 ) => {

	const long = Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ), ex = ( b[ 0 ] - a[ 0 ] ) / long, ez = ( b[ 1 ] - a[ 1 ] ) / long, w = 0.55;
	const at = u => [ [ w, - 0.2 ], [ - w, - 0.2 ], [ - w, 0.45 ], [ w, 0.45 ] ].map( ( [ t, o ] ) => [ a[ 0 ] + ex * ( u + t ) + ez * o, a[ 1 ] + ez * ( u + t ) - ex * o ] );
	return { ring: at( u0 * long ), y: [ level( v0 ), level( v1 ) ], top: at( u1 * long ), ...steel };

};
const web = ( a, b, n ) => {

	const list = [];
	for ( let c = - ROWS + 1; c < n; c += 2 ) {

		const v0 = Math.max( 0, - c ), v1 = Math.min( ROWS, n - c );
		list.push( member( a, b, ( v0 + c ) / n, v0, ( v1 + c ) / n, v1 ), member( a, b, 1 - ( v0 + c ) / n, v0, 1 - ( v1 + c ) / n, v1 ) );

	}

	return list;

};
const [ A, B, C, D ] = box( X0, Z0, X1, Z1 );
const foot = [ [ - 30.8, - 27.9 ], [ 29.8, - 27.9 ], [ 29.6, 27.5 ], [ 25.3, 31 ], [ - 26.3, 31 ], [ - 30.8, 27.5 ] ];
const column = ( x, z, to ) => ( { ring: round( x, z, 1.1, 1.1, 8 ), y: [ 0, to ], top: round( x, z, 0.9, 0.9, 8 ), finish: 'stone', wall: '#d4ccba' } );

export default {
	id: 'hearst-tower', at: [ 40.766572, - 73.983634 ], heading: 29, pieces: [
		// The old building: tall windows, a parapet, a deep arch on Eighth Avenue, columns that go up past the roof.
		{ ring: foot, y: [ 0, 28.5 ], style: 'rockefeller', wall: stone, glass: 'smoke', floor: 4.75, bay: 4.6 },
		{ ring: foot.map( ( [ x, z ] ) => [ x * 1.012, z * 1.012 ] ), y: [ 27.4, 30.4 ], finish: 'stone', wall: stone },
		{ ring: [ [ - 5, 30.4 ], [ 5, 30.4 ], [ 5, 31.7 ], [ - 5, 31.7 ] ], y: [ 0, 15 ], finish: 'stone', wall: stone },
		...loft( [ [ box( - 3.2, 31.2, 3.2, 32 ), 0 ], [ box( - 3.2, 31.2, 3.2, 32 ), 8 ], [ box( - 2.3, 31.2, 2.3, 32 ), 10.6 ], [ box( - 0.8, 31.2, 0.8, 32 ), 11.6 ] ], { finish: 'stone', wall: '#2f3338' } ),
		...[ - 25.5, - 7, 7, 24.6 ].map( x => column( x, 31.6, 34 ) ), ...[ - 25, 26 ].map( z => column( 30.4, z, 34 ) ), ...[ - 25, 26 ].map( z => column( - 31.4, z, 34 ) ),
		// The glass, row by row, and the steel on it.
		{ ring: box( - 19, - 25, 18.4, 23.8 ), y: [ 0, FROM ], top: box( - 19, - 25, 18.4, 23.8 ), ...glass },
		...loft( Array.from( { length: ROWS + 1 }, ( _, v ) => [ ringAt( v ), level( v ) ] ), glass ),
		...Array.from( { length: ROWS + 1 }, ( _, v ) => ( { ring: ringAt( v, 0.4 ), y: [ level( v ) - 0.45, level( v ) + 0.45 ], ...steel } ) ),
		...web( A, B, 6 ), ...web( B, C, 8 ), ...web( C, D, 6 ), ...web( D, A, 8 ),
	],
};
