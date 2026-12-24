import { round } from '../shape.mjs';

// Madison Square Garden: a great round drum of tan concrete with upright ribs all round it, a white rim,
// and dark glass stair halls at its four corners. Its inside's a model of its own to drive through (scripts/blender/new_york_arena.py), so
// the drum's open at the foot where that has its ways in: from 33rd and 31st Streets, and through a lobby on Eighth Avenue.
const X = 1.2, Z = 3.3, tan = { finish: 'stone', wall: '#bdae96' }, dark = { style: 'glass_dark', wall: '#5a5852', glass: 'smoke', floor: 4.75, bay: 3 };
const halls = [
	[ [ 53.4, 56 ], [ 42.3, 64.6 ], [ 32, 58 ], [ 50, 42 ], [ 56, 52 ] ],
	[ [ - 52.4, - 45.9 ], [ - 38.7, - 57.9 ], [ - 28, - 51 ], [ - 41.1, - 43 ], [ - 47, - 35 ] ],
	[ [ - 40, 54.6 ], [ - 47.8, 56.8 ], [ - 58.7, 43.8 ], [ - 52, 34 ], [ - 36, 50 ] ],
	[ [ 56, - 27 ], [ 41, - 44 ], [ 51.5, - 50.4 ], [ 62, - 36.9 ] ],
];
const DEGREE = Math.PI / 180, on = ( r, a ) => [ X + Math.cos( a * DEGREE ) * r, Z + Math.sin( a * DEGREE ) * r ];
// Part of a ring, from one angle to another ( degrees; 0 toward 33rd Street, 90 toward Seventh Avenue ), and one all round but for the ways in.
const part = ( out, in_, from, to ) => { const n = Math.max( 1, Math.round( ( to - from ) / 11 ) ), at = [ ...Array( n + 1 ).keys() ].map( i => from + ( to - from ) * i / n ); return [ ...at.map( a => on( out, a ) ), ...at.reverse().map( a => on( in_, a ) ) ]; };
const open = ( out, in_, side, front = 13.5 ) => [ part( out, in_, side, 180 - side ), part( out, in_, 180 + side, 270 - front ), part( out, in_, 270 + front, 360 - side ) ];
// The ribs, and between them the lights that are switched on after dark.
const ribs = [], lights = [], HUES = [ '#ff6a1c', '#2f6bff', '#ff6a1c', '#8fb6ff' ];
for ( let i = 0; i < 48; i ++ ) {

	const bar = ( turn, r0, r1, w ) => { const a = turn / 48 * 2 * Math.PI, c = Math.cos( a ), s = Math.sin( a ), at = ( r, k ) => [ X + c * r - s * k, Z + s * r + c * k ]; return [ at( r0, - w ), at( r1, - w ), at( r1, w ), at( r0, w ) ]; };
	ribs.push( { ring: bar( i + 0.5, 63.4, 65.2, 0.55 ), y: [ 10.4, 41 ], ...tan, wall: '#c4b69f', hang: true } );
	lights.push( { ring: bar( i, 64.2, 64.62, 0.4 ), y: [ 11.6, 39.6 ], finish: 'glow', wall: HUES[ i % 4 ], hang: true } );

}

export default {
	id: 'madison-square-garden', at: [ 40.750518, - 73.993507 ], heading: 24.5, pieces: [
		// Glass doors at the street, the ribbed drum, and its rim round a sunk roof.
		...open( 62.8, 61.6, 5 ).map( ring => ( { ring, y: [ 0, 10 ], style: 'glass_dark', wall: '#b9ab92', glass: 'smoke', floor: 5, bay: 3 } ) ),
		...[ 0, 180 ].map( a => ( { ring: part( 62.8, 61.6, a - 5, a + 5 ), y: [ 8.3, 10 ], ...tan, hang: true } ) ),
		...open( 65.8, 62.6, 5.8 ).map( ring => ( { ring, y: [ 7.8, 9.6 ], ...tan, hang: true } ) ),
		{ ring: round( X, Z, 64.4, 64.4, 32 ), y: [ 10, 41 ], ...tan, wall: '#a09079', hang: true },
		{ ring: round( X, Z, 65.8, 65.8, 32 ), y: [ 41, 43.2 ], ...tan, hang: true },
		{ ring: round( X, Z, 66.2, 66.2, 32 ), y: [ 43.2, 45 ], ...tan, wall: '#dedcd6', hang: true },
		{ ring: round( X, Z, 61, 61, 24 ), y: [ 45, 45.2 ], finish: 'stone', wall: '#8d8a83', hang: true },
		{ ring: round( X, Z, 38, 38, 20 ), y: [ 45.2, 48 ], top: round( X, Z, 30, 30, 20 ), finish: 'metal', wall: '#b9bcbb', hang: true },
		...ribs, ...lights,
		...halls.map( ring => ( { ring, y: [ 0, 38 ], ...dark } ) ),
		// The low front on Eighth Avenue, either side of the lobby and over it; and the one toward Seventh.
		{ ring: [ [ - 27.6, - 72.1 ], [ - 13.3, - 71.9 ], [ - 13.3, - 55 ], [ - 27.6, - 55 ] ], y: [ 0, 23 ], ...dark, wall: '#8b9294', glass: 'grey' },
		{ ring: [ [ 15.7, - 70.8 ], [ 20.5, - 70.4 ], [ 42.4, - 66.7 ], [ 41.4, - 50 ], [ 15.7, - 53 ] ], y: [ 0, 23 ], ...dark, wall: '#8b9294', glass: 'grey' },
		{ ring: [ [ - 13.3, - 72.3 ], [ 15.7, - 72.3 ], [ 15.7, - 55 ], [ - 13.3, - 55 ] ], y: [ 9.9, 23 ], ...dark, wall: '#8b9294', glass: 'grey', hang: true },
		{ ring: [ [ - 28.3, 70.2 ], [ - 26, 58 ], [ 24, 60 ], [ 26.4, 72.6 ], [ 8.6, 74.8 ], [ - 4.9, 74.5 ] ], y: [ 0, 34 ], ...dark, wall: '#8b9294', glass: 'grey' },
	],
};
