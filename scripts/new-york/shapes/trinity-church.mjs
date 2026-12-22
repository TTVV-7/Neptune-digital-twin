import { box, round, spire } from '../shape.mjs';

// Trinity Church: a dark brown sandstone gothic church, its square tower at the head of Wall Street going up into
// a tall eight-sided stone point, with rows of buttresses and little pinnacles down its sides.
const brown = '#7a5a45', stone = { finish: 'stone', wall: brown }, slate = { finish: 'stone', wall: '#62676a' };
const wall = { style: 'gothic', wall: brown, glass: 'smoke' };
const gable = ( x0, z0, x1, z1, y, look = slate ) => { const m = ( x0 + x1 ) / 2; return { ring: box( x0, z0, x1, z1 ), y, top: [ [ m - 0.1, z0 ], [ m + 0.1, z0 ], [ m + 0.1, z1 ], [ m - 0.1, z1 ] ], ...look }; };
const pinnacle = ( x, z, h, r, to ) => [ { ring: box( x - r, z - r, x + r, z + r ), y: [ 0, h ], ...stone }, spire( box( x - r, z - r, x + r, z + r ), h, to, stone ) ];
const tx = 3.1, tz = 38.4;
export default {
	id: 'trinity-church', at: [ 40.708056, - 74.01232 ], heading: 31.5, pieces: [
		// The aisles, the high nave between them and its roof.
		{ ring: box( - 9.5, - 7.3, 15.6, 31.6 ), y: [ 0, 11.5 ], ...wall, floor: 11, bay: 5 },
		{ ring: box( - 9.8, - 7.5, 15.9, 31.8 ), y: [ 11.5, 14 ], top: box( - 3, - 7.5, 9.2, 31.8 ), ...slate },
		{ ring: box( - 3.6, - 12, 9.8, 33 ), y: [ 0, 19.5 ], ...wall, floor: 6.5, bay: 5 },
		gable( - 4.1, - 12.3, 10.3, 33, [ 19.5, 26 ] ),
		...[ - 5, 0.4, 5.8, 11.2, 16.6, 22, 27.4 ].flatMap( z => [ ...pinnacle( - 9.9, z, 13.5, 0.6, 17.5 ), ...pinnacle( 16, z, 13.5, 0.6, 17.5 ) ] ),
		// The vestry and the chapel on either side of the far end.
		{ ring: box( 14.5, - 15.1, 21.5, 9.9 ), y: [ 0, 10 ], ...wall, floor: 5, bay: 4 },
		gable( 14.2, - 15.4, 21.8, 10.2, [ 10, 16 ] ),
		{ ring: box( - 22.5, - 16.8, - 9, 9.3 ), y: [ 0, 10 ], ...wall, floor: 5, bay: 4 },
		gable( - 22.8, - 17.1, - 9.2, 9.6, [ 10, 17 ] ),
		// The tower and its point.
		{ ring: box( tx - 5.3, tz - 5.3, tx + 5.3, tz + 5.3 ), y: [ 0, 40 ], ...wall, floor: 12.5, bay: 3.5 },
		...[ - 1, 1 ].flatMap( a => [ - 1, 1 ].flatMap( b => pinnacle( tx + a * 5.4, tz + b * 5.4, 43, 1.2, 54 ) ) ),
		{ ring: box( tx - 5.7, tz - 5.7, tx + 5.7, tz + 5.7 ), y: [ 40, 42 ], ...stone },
		{ ring: round( tx, tz, 4.6, 4.6, 8 ), y: [ 42, 83 ], top: round( tx, tz, 0.3, 0.3, 8 ), ...stone },
		{ ring: box( tx - 0.2, tz - 0.2, tx + 0.2, tz + 0.2 ), y: [ 83, 86 ], finish: 'metal', wall: '#b89a4e' },
		{ ring: box( tx - 1, tz - 0.15, tx + 1, tz + 0.15 ), y: [ 84.3, 84.8 ], finish: 'metal', wall: '#b89a4e' },
		// The deep pointed door on Broadway.
		{ ring: box( tx - 3, tz + 4, tx + 3, tz + 6.3 ), y: [ 0, 8 ], ...stone },
		gable( tx - 3.4, tz + 4, tx + 3.4, tz + 6.5, [ 8, 13 ], stone ),
		{ ring: box( tx - 1.7, tz + 4, tx + 1.7, tz + 6.7 ), y: [ 0, 6.5 ], finish: 'metal', wall: '#2c2420' },
	],
};
