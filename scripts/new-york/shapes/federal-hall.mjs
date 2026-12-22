import { box, loft, move, round } from '../shape.mjs';

// Federal Hall: a plain Doric temple of grey-white marble, eight columns under a low gable at each end, a
// broad flight of steps down to Wall Street and the bronze Washington standing in the middle of it. x ahead is away from Wall Street.
const marble = { finish: 'stone', wall: '#d6d1c4' }, bronze = { finish: 'metal', wall: '#4a4638' };
const post = ( x, z ) => loft( [ [ round( x, z, 0.92, 0.92, 10 ), 3 ], [ round( x, z, 0.72, 0.72, 10 ), 12.2 ], [ round( x, z, 1.12, 1.12, 10 ), 12.8 ] ], marble );
const gable = ( x0, z, x1, y0, y1, look ) => ( { ring: box( x0, - z, x1, z ), y: [ y0, y1 ], top: [ [ x0, 0 ], [ x1, 0 ], [ x1, 0 ], [ x0, 0 ] ], ...look } );
export default {
	id: 'federal-hall', at: [ 40.707328, - 74.010247 ], heading: 36.4, pieces: [
		{ ring: box( - 28, - 14.2, 27.8, 14.2 ), y: [ 0, 3 ], ...marble },
		...[ 0, 1, 2, 3, 4, 5 ].map( i => ( { ring: box( - 28.75 - i * 0.75, - 11.2, - 28 - i * 0.75, 11.2 ), y: [ 0, 2.55 - i * 0.42 ], ...marble } ) ),
		{ ring: box( - 32.2, - 14.2, - 28, - 11.2 ), y: [ 0, 2.9 ], ...marble },
		{ ring: box( - 32.2, 11.2, - 28, 14.2 ), y: [ 0, 2.9 ], ...marble },
		{ ring: box( - 32.7, - 1.3, - 29.8, 1.3 ), y: [ 0, 3.9 ], finish: 'stone', wall: '#b8b1a2' },
		...loft( [ [ 0.62, 0.7, 3.9 ], [ 0.4, 0.5, 5.6 ], [ 0.42, 0.78, 6.7 ], [ 0.16, 0.18, 7 ], [ 0.28, 0.28, 7.3 ], [ 0.12, 0.12, 7.7 ] ].map( ( [ rx, rz, y ] ) => [ round( - 31.3, 0, rx, rz, 6 ), y ] ), bronze ),
		{ ring: box( - 22.6, - 13.4, 22.4, 13.4 ), y: [ 3, 12.8 ], style: 'civic', wall: '#d6d1c4', floor: 4.9, bay: 4.5 },
		...[ - 1, 1 ].flatMap( s => Array.from( { length: 8 }, ( _, i ) => post( s < 0 ? - 26.6 : 26.4, - 12.9 + i * 25.8 / 7 ) ).flat() ),
		{ ring: box( - 27.9, - 14.1, 27.7, 14.1 ), y: [ 12.8, 15 ], ...marble },
		{ ring: box( - 28.5, - 14.7, 28.3, 14.7 ), y: [ 15, 15.6 ], ...marble },
		gable( - 28.4, 14.6, 28.2, 15.6, 20.2, { finish: 'stone', wall: '#c4bfb2' } ),
	],
};
void move;
