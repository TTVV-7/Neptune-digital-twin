import { box, cut, loft, round, shrink } from '../shape.mjs';

// The Beresford: a cliff of tan brick on two sides of a corner of the park, its top floors in terraces, and three
// eight-sided towers with tall arched windows, round ones over them, and green copper roofs with a lantern each.
const brick = { style: 'prewar', wall: '#cfc1a7', glass: 'smoke', floor: 3.4, bay: 3.7 }, stone = { finish: 'stone', wall: '#d9caae' }, dark = { finish: 'metal', wall: '#33424c' }, copper = { finish: 'ribs', wall: '#7fae93' };
const block = [ [ - 9.5, 45.8 ], [ - 9.4, - 12.1 ], [ 5.6, - 12 ], [ 5.5, - 7.4 ], [ 17.4, - 7.2 ], [ 17.4, 8.8 ], [ 5.4, 9.2 ], [ 5.2, 30.4 ], [ 13.1, 30.8 ], [ 13, 23.1 ], [ 19.2, 23.3 ], [ 19.6, 21 ], [ 21.2, 21.2 ], [ 21.3, 23.2 ], [ 29.5, 23.3 ], [ 29.4, 30.6 ], [ 37.5, 30.3 ], [ 37.7, 9 ], [ 25.4, 9.1 ], [ 25.6, - 5.5 ], [ 37.5, - 5.4 ], [ 37.6, - 10.1 ], [ 52.5, - 10 ], [ 52.3, 45.8 ] ];
const walls = ( x0, z0, x1, z1, from, to ) => ( { ring: box( x0, z0, x1, z1 ), y: [ from, to ], ...brick } );
const band = ( x0, z0, x1, z1, from, to, out = 0.45 ) => ( { ring: box( x0 - out, z0 - out, x1 + out, z1 + out ), y: [ from, to ], ...stone } );
// A tower on its square block; `h` how much higher than the lowest of the three its floors are.
const tower = ( x, z, h ) => {

	const s = 7.2, eight = k => cut( x - s * k, z - s * k, x + s * k, z + s * k, 4.2 * k ), side = [ [ 1, 0 ], [ - 1, 0 ], [ 0, 1 ], [ 0, - 1 ] ];
	// (An arch of glass, and a round window, on each of its four long sides.)
	const pane = ( [ a, b ], w, from, to, out ) => a ? box( ...[ x + a * ( s - 0.3 ), x + a * ( s + out ) ].sort( ( p, q ) => p - q ).flatMap( ( v, i ) => [ v, z + ( i ? w : - w ) ] ) ) : box( ...[ z + b * ( s - 0.3 ), z + b * ( s + out ) ].sort( ( p, q ) => p - q ).flatMap( ( v, i ) => [ x + ( i ? w : - w ), v ] ) );
	return [
		walls( x - 8, z - 8, x + 8, z + 8, 52, 65 + h ), band( x - 8, z - 8, x + 8, z + 8, 65 + h, 65.8 + h ),
		{ ring: eight( 1 ), y: [ 65.8 + h, 79.4 + h ], ...stone, wall: '#cfbc9a' }, { ring: eight( 1.09 ), y: [ 75.2 + h, 76 + h ], ...stone }, { ring: eight( 1.1 ), y: [ 79.4 + h, 80.3 + h ], ...stone },
		...side.flatMap( q => [
			{ ring: pane( q, 2.6, 0, 0, 0.5 ), y: [ 66.6 + h, 74.6 + h ], ...stone }, { ring: pane( q, 1.9, 0, 0, 0.62 ), y: [ 68 + h, 72 + h ], ...dark },
			{ ring: pane( q, 1.9, 0, 0, 0.62 ), y: [ 72 + h, 73.7 + h ], top: shrink( pane( q, 1.9, 0, 0, 0.62 ), 0.55 ), ...dark },
			{ ring: pane( q, 1.4, 0, 0, 0.55 ), y: [ 76 + h, 79 + h ], ...stone }, { ring: pane( q, 0.75, 0, 0, 0.66 ), y: [ 76.6 + h, 78.5 + h ], ...dark },
		] ),
		...loft( [ [ eight( 1.08 ), 80.3 + h ], [ eight( 0.6 ), 82.8 + h ], [ eight( 0.22 ), 85 + h ] ], copper ),
		{ ring: round( x, z, 1, 1, 8 ), y: [ 85 + h, 88 + h ], ...stone, wall: '#8fae98' },
		...loft( [ [ round( x, z, 1.3, 1.3, 8 ), 88 + h ], [ round( x, z, 0.5, 0.5, 8 ), 89 + h ], [ round( x, z, 0.05, 0.05, 8 ), 91.4 + h ] ], copper ),
	];

};
export default {
	id: 'beresford', at: [ 40.782485, - 73.972206 ], heading: 28.8, pieces: [
		{ ring: block, y: [ 0, 51.4 ], ...brick },
		{ ring: box( - 9.7, 31, 52.5, 46 ), y: [ 0, 10 ], style: 'civic', wall: '#ddd0b8', glass: 'smoke', floor: 4.6, bay: 3.7 }, { ring: box( - 9.7, - 12.3, 5, 46 ), y: [ 0, 10 ], style: 'civic', wall: '#ddd0b8', glass: 'smoke', floor: 4.6, bay: 3.7 },
		band( - 9.5, 31, 52.4, 45.8, 10, 10.6, 0.35 ), band( - 9.5, - 12, 5, 45.8, 10, 10.6, 0.35 ), band( - 9.5, 31, 52.4, 45.8, 51.4, 52.3 ), band( - 9.5, - 12, 5, 45.8, 51.4, 52.3 ), band( 38, - 10, 52.4, 45.8, 51.4, 52.3 ),
		// The terraces: along the park, along 81st Street, along 82nd.
		walls( - 7.5, 32.5, 50.4, 43.4, 52.3, 58.4 ), walls( - 7.4, - 10, 4.6, 43, 52.3, 58.4 ), walls( 39.4, - 8, 50.4, 43, 52.3, 58.4 ),
		walls( - 5.6, 31, 48.6, 41, 58.4, 64.6 ), walls( - 5.6, - 4, 5, 41, 58.4, 64.6 ), walls( 39, 0, 48.6, 41, 58.4, 62 ), walls( 6, 30.6, 36, 39, 64.6, 69 ), walls( 16, 31, 26, 37.6, 69, 72.6 ),
		...tower( - 1, 37.4, 5 ), ...tower( 44, 37.4, 0 ), ...tower( - 1, - 3.8, 0 ),
	],
};
