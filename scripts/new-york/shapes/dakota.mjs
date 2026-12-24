import { box, gabled, loft, round, shrink, spire } from '../shape.mjs';

// The Dakota: a square of buff brick round a courtyard, brown stone at its corners and bands, with steep gables,
// pointed roofs of slate and copper, dormers, chimneys and round bays under little domes.
const brick = { style: 'brownstone', wall: '#cdbb98', glass: 'smoke', floor: 4.3, bay: 5.4 }, buff = { finish: 'stone', wall: '#cdbb98' }, brown = { finish: 'stone', wall: '#7e6550' }, slate = { finish: 'ribs', wall: '#66716c' }, copper = { finish: 'ribs', wall: '#7f9f92' }, dark = { finish: 'metal', wall: '#2f3638' };
const S = 31.6, D = 17, EAVES = 30;
const wing = ( x0, z0, x1, z1 ) => ( { ring: box( x0, z0, x1, z1 ), y: [ 0, EAVES ], ...brick } );
// A ledge round the outside, with a rail on the one at the eaves.
const ledge = ( y, h, out ) => [ box( - S - out, - S + 0.6 - out, S + out, - S + 2 ), box( - S - out, S - 2, S + out, S - 0.6 + out ), box( - S - out, - S, - S + 2, S ), box( S - 2, - S, S + out, S ) ].map( ring => ( { ring, y: [ y, y + h ], ...brown } ) );
// A steep gable on the outside: `side` is which way it faces, `at` where along that wall its middle is.
const gable = ( side, at, half, to, deep = 13 ) => {

	const e = S + 0.1, b = { south: [ - e, at - half, - e + deep, at + half ], north: [ e - deep, at - half, e, at + half ], east: [ at - half, e - 0.9 - deep, at + half, e - 0.9 ], west: [ at - half, - e + 0.9, at + half, - e + 0.9 + deep ] }[ side ];
	const along = side === 'south' || side === 'north' ? 'x' : 'z', out = side === 'south' || side === 'west' ? - 1 : 1, face = side === 'south' ? b[ 0 ] : side === 'north' ? b[ 2 ] : side === 'east' ? b[ 3 ] : b[ 1 ];
	const pane = ( c, y, w, h ) => ( { ring: along === 'x' ? box( ...[ face - out * 1, face + out * 0.25 ].sort( ( p, q ) => p - q ).flatMap( ( v, i ) => [ v, at + c + ( i ? w : - w ) ] ) ) : box( ...[ face - out * 1, face + out * 0.25 ].sort( ( p, q ) => p - q ).flatMap( ( v, i ) => [ at + c + ( i ? w : - w ), v ] ) ), y: [ EAVES + y, EAVES + y + h ], ...dark } );
	const tip = along === 'x' ? [ face - out * 0.6, at ] : [ at, face - out * 0.6 ];
	return [ ...gabled( ...b, EAVES, to, slate, buff, along ), pane( - half * 0.45, 1.2, 0.7, 2.4 ), pane( 0, 1.2, 0.7, 2.4 ), pane( half * 0.45, 1.2, 0.7, 2.4 ), pane( - 1.4, 5, 0.6, 2 ), pane( 1.4, 5, 0.6, 2 ), pane( 0, 8.4, 0.5, 1.4 ), spire( round( ...tip, 0.4, 0.4, 5 ), to, to + 2.6, brown ) ];

};
const dormer = ( x, z, ox, oz ) => [ { ring: box( x - 1.3, z - 1.3, x + 1.3, z + 1.3 ), y: [ EAVES, EAVES + 3.4 ], ...buff }, { ring: box( x - 0.75 + ox, z - 0.75 + oz, x + 0.75 + ox, z + 0.75 + oz ), y: [ EAVES + 0.8, EAVES + 2.8 ], ...dark }, spire( box( x - 1.6, z - 1.6, x + 1.6, z + 1.6 ), EAVES + 3.4, EAVES + 6.6, copper ) ];
const turret = ( x, z, to = 35.4 ) => [ { ring: round( x, z, 1, 1, 10 ), y: [ 7, 9.4 ], top: round( x, z, 2.1, 2.1, 10 ), ...brown }, { ring: round( x, z, 2.1, 2.1, 10 ), y: [ 9.4, to ], ...brick, bay: 3 }, ...[ 13.4, 21.8, 29.8, to ].map( y => ( { ring: round( x, z, 2.45, 2.45, 10 ), y: [ y, y + 0.7 ], ...brown } ) ), ...loft( [ [ round( x, z, 2.4, 2.4, 10 ), to + 0.7 ], [ round( x, z, 1.9, 1.9, 10 ), to + 2.6 ], [ round( x, z, 0.7, 0.7, 10 ), to + 4 ], [ round( x, z, 0.08, 0.08, 10 ), to + 6.4 ] ], slate ) ];
const chimney = ( x, z ) => [ { ring: box( x - 1.1, z - 0.7, x + 1.1, z + 0.7 ), y: [ 0, 45.6 ], ...brown }, { ring: box( x - 1.3, z - 0.9, x + 1.3, z + 0.9 ), y: [ 45.6, 46.3 ], ...brown } ];
// The roof of one wing: up steeply from its outside wall, flat on top, down to the courtyard.
const roof = ( x0, z0, x1, z1 ) => ( { ring: box( x0, z0, x1, z1 ), y: [ EAVES, 40 ], top: box( x0 + 4.6, z0 + 4.6, x1 - 4.6, z1 - 4.6 ), ...slate } );
const hip = ( x, z, w, to ) => [ { ring: box( x - w, z - w, x + w, z + w ), y: [ 34, to ], top: box( x - 1.2, z - 1.2, x + 1.2, z + 1.2 ), ...copper }, { ring: box( x - 1.3, z - 1.3, x + 1.3, z + 1.3 ), y: [ to, to + 0.7 ], ...brown } ];
export default {
	id: 'dakota', at: [ 40.776776, - 73.976154 ], heading: 29, pieces: [
		wing( - S, - 30.7, - S + D, 30.5 ), wing( S - D, - 30.6, S, 30.8 ), wing( - S + D, 30.6 - D, S - D, 29.6 ), wing( - S + D, - 28.6, S - D, - 28.6 + D ),
		// (The two lowest floors are darker stone.)
		...ledge( 0, 1.2, 0.3 ), ...ledge( 8.6, 0.9, 0.3 ), ...ledge( 25.4, 0.5, 0.25 ), ...ledge( EAVES - 0.8, 0.8, 0.8 ),
		roof( - S + 0.3, - 30.4, - S + D, 30.2 ), roof( S - D, - 30.4, S - 0.3, 30.4 ), roof( - 18, 30.6 - D, 18, 29.4 ), roof( - 18, - 28.4, 18, - 28.6 + D ),
		// 72nd Street's side, the park's, 73rd's, the back.
		...gable( 'south', 23.4, 7, 45.6 ), ...gable( 'south', - 23.4, 7, 45.6 ), ...gable( 'east', - 23.6, 7.4, 48.6 ), ...gable( 'east', 24, 7, 46.6 ), ...gable( 'north', 23.4, 7, 45.6 ), ...gable( 'north', - 23.4, 7, 45.6 ), ...gable( 'west', - 24, 7, 45.6 ), ...gable( 'west', 24, 7, 45.6 ),
		...hip( 0, 21.6, 7, 49.6 ), ...hip( - 23, 0, 6.6, 48.4 ), ...hip( 23, 0, 6.6, 48.4 ),
		...turret( - S + 0.3, 13.4 ), ...turret( - S + 0.3, - 13.4 ), ...turret( - 14.2, 29.8, 26 ),
		...[ - 7.5, 7.5 ].flatMap( v => [ ...dormer( - S + 2, v, - 0.7, 0 ), ...dormer( S - 2, v, 0.7, 0 ) ] ), ...[ - 11.4, 11.4 ].flatMap( v => dormer( v, 28, 0, 0.7 ) ), ...dormer( 0, 28.4, 0, 0.7 ),
		...chimney( - 20, 12 ), ...chimney( - 20, - 12 ), ...chimney( 20, 12 ), ...chimney( 11, 20.4 ), ...chimney( - 11, 20.4 ),
	],
};
