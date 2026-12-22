import { box, dome, loft, round } from '../shape.mjs';

// Brooklyn Borough Hall: a white marble temple of a town hall, a wide flight of steps up to six tall columns
// under a pediment, and in the middle of its roof a round belfry with a green dome and a figure of Justice. x ahead is north, its front.
const marble = { finish: 'stone', wall: '#dcd7ca' }, copper = { finish: 'ribs', wall: '#8fb5a2' }, Z = - 2.85;
export default {
	id: 'brooklyn-borough-hall', at: [ 40.692772, - 73.990268 ], heading: 4.9, pieces: [
		{ ring: [ [ 13.8, 21.8 ], [ - 17.6, 21.8 ], [ - 17.5, - 28.1 ], [ 13.8, - 28.2 ] ], y: [ 0, 4 ], style: 'granite', wall: '#cfcabc', floor: 4, bay: 4.2 },
		{ ring: [ [ 13.4, 21.4 ], [ - 17.2, 21.4 ], [ - 17.1, - 27.7 ], [ 13.4, - 27.8 ] ], y: [ 4, 14.6 ], style: 'civic', wall: '#dcd7ca', floor: 5.3, bay: 4.2 },
		{ ring: [ [ 13.9, 21.9 ], [ - 17.7, 21.9 ], [ - 17.6, - 28.2 ], [ 13.9, - 28.3 ] ], y: [ 14.6, 17 ], ...marble },
		{ ring: [ [ 13.5, 21.5 ], [ - 17.3, 21.5 ], [ - 17.2, - 27.8 ], [ 13.5, - 27.9 ] ], y: [ 17, 19.4 ], top: [ [ 2, 10 ], [ - 6, 10 ], [ - 6, - 16 ], [ 2, - 16 ] ], finish: 'ribs', wall: '#a9b0a8' },
		// The porch: its floor, the steps, six columns, the pediment.
		{ ring: box( 13, - 12.4, 18.6, 6.7 ), y: [ 0, 4 ], ...marble },
		...[ 0, 1, 2, 3, 4, 5, 6 ].map( i => ( { ring: box( 18.6 + i * 0.75, - 11.8, 19.35 + i * 0.75, 6.1 ), y: [ 0, 3.5 - i * 0.5 ], ...marble } ) ),
		...Array.from( { length: 6 }, ( _, i ) => - 11.3 + i * 3.38 ).flatMap( z => loft( [ [ round( 17.4, z, 0.68, 0.68, 10 ), 4 ], [ round( 17.4, z, 0.55, 0.55, 10 ), 13.6 ], [ round( 17.4, z, 0.85, 0.85, 10 ), 14.4 ] ], marble ) ),
		{ ring: box( 12, - 12.6, 18.8, 6.9 ), y: [ 14.4, 17.2 ], ...marble },
		{ ring: box( 0, - 12.9, 19.1, 7.2 ), y: [ 17.2, 21.6 ], top: [ [ 0, Z ], [ 19.1, Z ], [ 19.1, Z ], [ 0, Z ] ], ...marble },
		// The belfry.
		{ ring: box( - 6.4, Z - 4.4, 2.4, Z + 4.4 ), y: [ 18, 23.4 ], ...marble },
		{ ring: round( - 2, Z, 3.5, 3.5, 12 ), y: [ 23.4, 30 ], style: 'piers_glass', wall: '#dcd7ca', floor: 6.6, bay: 1.8 },
		{ ring: round( - 2, Z, 4.1, 4.1, 12 ), y: [ 30, 31 ], ...marble },
		...dome( round( - 2, Z, 3.5, 3.5, 12 ), 31, 4, copper, 3 ),
		...loft( [ [ round( - 2, Z, 0.9, 0.9, 6 ), 34.8 ], [ round( - 2, Z, 0.6, 0.6, 6 ), 37 ], [ round( - 2, Z, 0.75, 0.75, 6 ), 39 ], [ round( - 2, Z, 0.15, 0.15, 6 ), 41.3 ] ], { finish: 'metal', wall: '#8a7a4c' } ),
	],
};
