import { box, dome, round } from '../shape.mjs';

// The Plaza Hotel: a French chateau eighteen floors high: marble below, white brick above, a balcony all the way round,
// then a steep green roof full of dormers, gabled fronts, and a round turret with a dome at both corners on the fountain's side.
const white = '#ebe6d9', stone = { finish: 'stone', wall: white }, green = { finish: 'stone', wall: '#6f9482' }, copper = { finish: 'stone', wall: '#8cb6a3' }, dark = { finish: 'stone', wall: '#3b4148' };
const brick = { style: 'granite', wall: white, glass: 'smoke', floor: 3.8, bay: 3.3 };
const ring = [ [ - 31.5, - 45.4 ], [ - 1.3, - 45.4 ], [ - 1.1, - 35.8 ], [ 18.9, - 35.8 ], [ 19.1, - 38.2 ], [ 30, - 38.2 ], [ 30, - 18.1 ], [ 28.2, - 18.1 ], [ 28.2, 13.7 ], [ 30, 13.7 ], [ 30, 33.4 ], [ 24, 37.4 ], [ 8.2, 37.4 ], [ 8.2, 35.2 ], [ - 11.9, 35.2 ], [ - 11.9, 37.4 ], [ - 29, 37.4 ], [ - 32.7, 33 ], [ - 32.7, 13.3 ], [ - 31.5, 13.3 ] ];
// The ring d metres further out (or in) all round.
const out = d => ring.map( ( p, i ) => {

	const a = ring[ ( i + ring.length - 1 ) % ring.length ], b = ring[ ( i + 1 ) % ring.length ];
	const n = ( u, v ) => { const l = Math.hypot( v[ 0 ] - u[ 0 ], v[ 1 ] - u[ 1 ] ); return [ ( v[ 1 ] - u[ 1 ] ) / l, - ( v[ 0 ] - u[ 0 ] ) / l ]; };
	const [ ax, az ] = n( a, p ), [ bx, bz ] = n( p, b ), k = d / ( 1 + ax * bx + az * bz );
	return [ p[ 0 ] + ( ax + bx ) * k, p[ 1 ] + ( az + bz ) * k ];

} );
const pane = ( [ x, z ], [ nx, nz ], w, from, to ) => [ [ - w / 2, from ], [ w / 2, from ], [ w / 2, to ], [ - w / 2, to ] ].map( ( [ t, o ] ) => [ x + nz * t + nx * o, z - nx * t + nz * o ] );

// The slope of the roof: 6 m in over 19 m up from the balcony.
const EAVE = 60.4, RIDGE = 79;
const dormer = ( at, n, y, w, roofed ) => {

	const back = - ( y - EAVE ) * 6 / ( RIDGE - EAVE );
	return [
		{ ring: pane( at, n, w, back - 2.2, back + 0.5 ), y: [ y, y + 3 ], ...stone },
		{ ring: pane( at, n, w * 0.55, back - 0.6, back + 0.75 ), y: [ y + 0.5, y + 2.5 ], ...dark },
		...roofed ? [ { ring: pane( at, n, w + 0.5, back - 3, back + 0.7 ), y: [ y + 3, y + 4.9 ], top: pane( at, n, 0.06, back - 3, back + 0.7 ), ...copper } ] : [],
	];

};
const line = ( from, to, n, make ) => Array.from( { length: n }, ( _, i ) => make( from + ( to - from ) * i / ( n - 1 ) ) ).flat();
// A gabled front: white up past the balcony to a point, with a green roof running back from it.
const gable = ( at, n, w ) => [
	{ ring: pane( at, n, w, - 6, 0.35 ), y: [ 59, 69.5 ], ...brick, top: pane( at, n, w, - 6, 0.35 ) },
	{ ring: pane( at, n, w, - 12, 0 ), y: [ 69.5, 80 ], top: pane( at, n, 0.06, - 12, 0 ), ...green },
	{ ring: pane( at, n, w + 0.6, - 0.5, 0.5 ), y: [ 69.5, 81.5 ], top: pane( at, n, 0.5, - 0.5, 0.5 ), ...stone },
	{ ring: pane( at, n, 2.4, - 0.5, 0.8 ), y: [ 71, 75.5 ], ...dark },
];
const E = [ 0, 1 ], N = [ 1, 0 ], S = [ - 1, 0 ];
const turret = ( x, z ) => [
	{ ring: round( x, z, 3.7, 3.7, 10 ), y: [ 0, 69 ], top: round( x, z, 3.7, 3.7, 10 ), ...brick, bay: 1.95 },
	{ ring: round( x, z, 4.2, 4.2, 10 ), y: [ 68.4, 69.8 ], ...stone },
	...dome( round( x, z, 3.8, 3.8, 10 ), 69.8, 5.6, copper, 3 ),
	{ ring: round( x, z, 0.5, 0.5, 6 ), y: [ 75, 80 ], top: round( x, z, 0.05, 0.05, 6 ), ...copper },
];

export default {
	id: 'plaza-hotel', at: [ 40.76446, - 73.974415 ], heading: 28.5, pieces: [
		{ ring: out( 0.35 ), y: [ 0, 14 ], top: out( 0.35 ), style: 'civic', wall: '#e4ddcc', glass: 'smoke', floor: 4.7, bay: 4.2 },
		{ ring, y: [ 0, 59 ], top: ring, ...brick },
		{ ring: out( 0.7 ), y: [ 13.4, 14.4 ], ...stone }, { ring: out( 1 ), y: [ 59, EAVE ], ...stone },
		{ ring: out( - 0.1 ), y: [ EAVE, RIDGE ], top: out( - 6 ), ...green },
		{ ring: out( - 5.7 ), y: [ RIDGE - 0.6, RIDGE + 0.5 ], ...copper },
		// The fountain's side: two gables, dormers between them, the porch on its columns.
		...gable( [ 16.1, 37.4 ], E, 12 ), ...gable( [ - 20, 37.4 ], E, 12 ),
		...line( - 9.6, 6, 4, x => [ ...dormer( [ x, 35.2 ], E, 61.6, 2.5, true ), ...dormer( [ x, 35.2 ], E, 69, 1.9, false ) ] ),
		{ ring: box( - 10.7, 30, 7.3, 40 ), y: [ 6.6, 8.4 ], ...stone }, ...[ - 10, - 6.6, 3.2, 6.6 ].map( x => ( { ring: round( x, 39.2, 0.5, 0.5, 6 ), y: [ 0, 6.8 ], ...stone } ) ),
		// Central Park South, then 58th Street.
		...gable( [ 30, - 28.5 ], N, 12 ), ...gable( [ 30, 21.5 ], N, 11 ),
		...line( - 17, 10, 5, z => [ ...dormer( [ 28.2, z ], N, 61.6, 2.5, true ), ...dormer( [ 28.2, z ], N, 69, 1.9, false ) ] ),
		...line( - 41, 9, 8, z => dormer( [ - 31.5, z ], S, 61.6, 2.5, true ) ), ...line( 18, 27, 2, z => dormer( [ - 32.7, z ], S, 61.6, 2.5, true ) ),
		...turret( 26.6, 34.2 ), ...turret( - 29.6, 34.2 ),
		// Chimneys and the plain top.
		{ ring: box( - 18, - 27, 14, 20 ), y: [ RIDGE, 84 ], ...stone },
		...[ [ - 22, - 30 ], [ - 22, 4 ], [ 18, - 24 ], [ 18, 6 ], [ - 4, 24 ] ].map( ( [ x, z ] ) => ( { ring: box( x - 1.2, z - 2.6, x + 1.2, z + 2.6 ), y: [ 70, 89 ], finish: 'stone', wall: '#d9d0bd' } ) ),
	],
};
