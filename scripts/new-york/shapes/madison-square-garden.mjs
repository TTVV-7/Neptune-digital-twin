import { round } from '../shape.mjs';

// Madison Square Garden: a great round drum of tan concrete with upright ribs all round it, a white rim,
// and dark glass stair halls at its four corners.
const X = 1.2, Z = 3.3, tan = { finish: 'stone', wall: '#bdae96' }, dark = { style: 'glass_dark', wall: '#5a5852', glass: 'smoke', floor: 4.75, bay: 3 };
const halls = [
	[ [ 53.4, 56 ], [ 42.3, 64.6 ], [ 32, 58 ], [ 50, 42 ], [ 56, 52 ] ],
	[ [ - 52.4, - 45.9 ], [ - 38.7, - 57.9 ], [ - 28, - 51 ], [ - 41.1, - 43 ], [ - 47, - 35 ] ],
	[ [ - 40, 54.6 ], [ - 47.8, 56.8 ], [ - 58.7, 43.8 ], [ - 52, 34 ], [ - 36, 50 ] ],
	[ [ 56, - 27 ], [ 41, - 44 ], [ 51.5, - 50.4 ], [ 62, - 36.9 ] ],
];
const ribs = [];
for ( let i = 0; i < 48; i ++ ) {

	const a = ( i + 0.5 ) / 48 * 2 * Math.PI, c = Math.cos( a ), s = Math.sin( a ), at = ( r, w ) => [ X + c * r - s * w, Z + s * r + c * w ];
	ribs.push( { ring: [ at( 63.4, - 0.55 ), at( 65.2, - 0.55 ), at( 65.2, 0.55 ), at( 63.4, 0.55 ) ], y: [ 9, 41 ], ...tan, wall: '#c4b69f' } );

}

export default {
	id: 'madison-square-garden', at: [ 40.750518, - 73.993507 ], heading: 24.5, pieces: [
		{ ring: round( X, Z, 66, 66, 32 ), y: [ 0, 0.3 ], ...tan, wall: '#a8a294' },
		// Glass doors at the street, the ribbed drum, and its rim round a sunk roof.
		{ ring: round( X, Z, 62.8, 62.8, 32 ), y: [ 0, 9 ], style: 'glass_dark', wall: '#b9ab92', glass: 'smoke', floor: 4.5, bay: 3 },
		{ ring: round( X, Z, 64.4, 64.4, 32 ), y: [ 9, 41 ], ...tan, wall: '#a09079' },
		{ ring: round( X, Z, 65.8, 65.8, 32 ), y: [ 7.8, 9.6 ], ...tan },
		{ ring: round( X, Z, 65.8, 65.8, 32 ), y: [ 41, 43.2 ], ...tan },
		{ ring: round( X, Z, 66.2, 66.2, 32 ), y: [ 43.2, 45 ], ...tan, wall: '#dedcd6' },
		{ ring: round( X, Z, 61, 61, 24 ), y: [ 45, 45.2 ], finish: 'stone', wall: '#8d8a83' },
		{ ring: round( X, Z, 38, 38, 20 ), y: [ 45.2, 48 ], top: round( X, Z, 30, 30, 20 ), finish: 'metal', wall: '#b9bcbb' },
		...ribs,
		...halls.map( ring => ( { ring, y: [ 0, 38 ], ...dark } ) ),
		// The low fronts on Eighth Avenue and toward Seventh.
		{ ring: [ [ - 27.6, - 72.1 ], [ 4.5, - 71.6 ], [ 20.5, - 70.4 ], [ 42.4, - 66.7 ], [ 41.4, - 50 ], [ - 27.6, - 55 ] ], y: [ 0, 23 ], ...dark, wall: '#8b9294', glass: 'grey' },
		{ ring: [ [ - 28.3, 70.2 ], [ - 26, 58 ], [ 24, 60 ], [ 26.4, 72.6 ], [ 8.6, 74.8 ], [ - 4.9, 74.5 ] ], y: [ 0, 34 ], ...dark, wall: '#8b9294', glass: 'grey' },
	],
};
