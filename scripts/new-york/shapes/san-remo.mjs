import { box, loft, round, shrink, spire } from '../shape.mjs';

// The San Remo: a cream brick block along the park with its top floors stepped back behind terraces, and two towers,
// each ending in a little round temple with a copper cone, over scrolled gables and urns.
const brick = { style: 'prewar', wall: '#dccdb2', glass: 'smoke', floor: 3.35, bay: 3.6 }, stone = { finish: 'stone', wall: '#d9ccb3' }, pale = { finish: 'stone', wall: '#e2d8c4' }, copper = { finish: 'ribs', wall: '#7fae9c' };
const block = [ [ - 9.9, - 34 ], [ 8.1, - 34.1 ], [ 8.1, - 30.4 ], [ 16.4, - 30.5 ], [ 16.5, - 14.5 ], [ 7.1, - 14.5 ], [ 7.3, - 5.8 ], [ 34.6, - 5.9 ], [ 34.6, - 15.2 ], [ 26, - 15.1 ], [ 26, - 28 ], [ 34.3, - 27.9 ], [ 34.2, - 31 ], [ 51.7, - 31 ], [ 51.7, 10.9 ], [ - 9.8, 10.9 ] ];
const walls = ( x0, z0, x1, z1, from, to ) => ( { ring: box( x0, z0, x1, z1 ), y: [ from, to ], ...brick } );
const band = ( x0, z0, x1, z1, from, to, out = 0.5 ) => ( { ring: box( x0 - out, z0 - out, x1 + out, z1 + out ), y: [ from, to ], ...stone } );
const tower = x => {

	const s = 8.9, z = - 0.4, at = k => [ x - s * k, z - s * k, x + s * k, z + s * k ], corners = k => [ [ - 1, - 1 ], [ 1, - 1 ], [ 1, 1 ], [ - 1, 1 ] ].map( ( [ a, b ] ) => [ x + a * s * k, z + b * s * k ] );
	const [ x0, z0, x1, z1 ] = at( 1 );
	return [
		walls( x0, z0, x1, z1, 0, 97.4 ), band( x0, z0, x1, z1, 90.4, 91, 0.35 ), band( x0, z0, x1, z1, 97.4, 98.4 ),
		// (A bay down the middle of each side, with its balcony and its broken gable.)
		...[ [ x - 2.6, z0 - 0.35, x + 2.6, z1 + 0.35 ], [ x0 - 0.35, z - 2.6, x1 + 0.35, z + 2.6 ] ].map( b => walls( ...b, 86, 101.6 ) ),
		walls( ...at( 0.8 ), 98.4, 103.4 ), band( ...at( 0.8 ), 103.4, 104.2, 0.4 ),
		...[ [ x - 2.2, z - s * 0.8 - 0.5, x + 2.2, z + s * 0.8 + 0.5 ], [ x - s * 0.8 - 0.5, z - 2.2, x + s * 0.8 + 0.5, z + 2.2 ] ].map( b => ( { ring: box( ...b ), y: [ 103, 106.4 ], top: shrink( box( ...b ), 0.7 ), ...stone } ) ),
		{ ring: box( ...at( 0.58 ) ), y: [ 104.2, 107.6 ], ...stone },
		...corners( 0.72 ).flatMap( ( [ a, b ] ) => [ { ring: box( a - 0.75, b - 0.75, a + 0.75, b + 0.75 ), y: [ 104.2, 106.6 ], ...pale }, spire( round( a, b, 0.7, 0.7, 6 ), 106.6, 109.6, pale ) ] ),
		{ ring: round( x, z, 4.4, 4.4, 14 ), y: [ 107.6, 108.8 ], ...pale }, { ring: round( x, z, 2.1, 2.1, 10 ), y: [ 108.8, 114 ], ...stone },
		...Array.from( { length: 10 }, ( _, i ) => ( { ring: round( x + Math.cos( i * Math.PI / 5 ) * 3.3, z + Math.sin( i * Math.PI / 5 ) * 3.3, 0.38, 0.38, 6 ), y: [ 108.8, 114 ], ...pale } ) ),
		{ ring: round( x, z, 4, 4, 14 ), y: [ 114, 115.3 ], ...pale },
		...loft( [ [ round( x, z, 3, 3, 10 ), 115.3 ], [ round( x, z, 2.2, 2.2, 10 ), 116.6 ], [ round( x, z, 1.1, 1.1, 10 ), 118 ], [ round( x, z, 0.8, 0.8, 10 ), 120 ], [ round( x, z, 0.1, 0.1, 10 ), 123.4 ] ], copper ),
	];

};
export default {
	id: 'san-remo', at: [ 40.777798, - 73.975151 ], heading: 29, pieces: [
		{ ring: block, y: [ 0, 50.6 ], ...brick },
		{ ring: box( - 10.1, - 6, 51.9, 11.1 ), y: [ 0, 9.6 ], style: 'civic', wall: '#e0d6c2', glass: 'smoke', floor: 4.4, bay: 3.6 },
		band( - 9.9, - 5.9, 51.7, 10.9, 9.6, 10.3, 0.4 ), band( - 9.9, - 5.9, 51.7, 10.9, 43.2, 43.8, 0.35 ), band( - 9.9, - 5.9, 51.7, 10.9, 50.6, 51.6, 0.7 ),
		// The floors stepping back, with a pavilion at each corner and one in the middle.
		walls( - 8, - 5.5, 49.8, 7.6, 50.6, 57.4 ), walls( - 8, - 28, 6, - 5.5, 50.6, 57.4 ), walls( 36, - 27, 49.8, - 5.5, 50.6, 57.4 ), walls( - 9.4, - 5, - 1, 10.4, 51.6, 60.6 ), walls( 42.8, - 5, 51.2, 10.4, 51.6, 60.6 ), walls( 15.4, - 5, 26.4, 10.4, 51.6, 64 ),
		band( - 9.4, - 5, - 1, 10.4, 60.6, 61.4 ), band( 42.8, - 5, 51.2, 10.4, 60.6, 61.4 ), band( 15.4, - 5, 26.4, 10.4, 64, 64.9 ),
		walls( - 6, - 5.6, 47.8, 9, 57.4, 62.4 ), band( - 6, - 5.6, 47.8, 9, 62.4, 63.1, 0.35 ),
		...tower( 6.9 ), ...tower( 34.9 ),
	],
};
