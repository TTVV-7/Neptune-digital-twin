import { box, loft, round, stack } from '../shape.mjs';

// The New York Stock Exchange: on Broad Street a marble temple front, six tall columns under a pediment with
// a wall of glass behind them, on a foot of doors; to its right the slim office tower on the corner of Wall Street.
// u: metres along Broad Street from the front's middle, v: out from it into the street.
const P = ( u, v ) => [ - 7.15 + u * 0.9614 + v * 0.2747, 25.5 - u * 0.2747 + v * 0.9614 ];
const quad = ( u0, v0, u1, v1 ) => [ P( u0, v0 ), P( u1, v0 ), P( u1, v1 ), P( u0, v1 ) ];
const marble = { finish: 'stone', wall: '#e2ddd0' }, wall = { style: 'civic', wall: '#ddd8ca', floor: 5, bay: 4.4 };
const tower = { style: 'granite', wall: '#d9d4c6', floor: 3.8, bay: 2.8 };
const gable = ( u, v0, v1, y0, y1, look ) => ( { ring: quad( - u, v0, u, v1 ), y: [ y0, y1 ], top: [ P( 0, v0 ), P( 0, v0 ), P( 0, v1 ), P( 0, v1 ) ], ...look } );
export default {
	id: 'nyse', at: [ 40.707025, - 74.01121 ], heading: 41.2, pieces: [
		// The halls behind.
		{ ring: [ P( - 20.4, - 4.2 ), P( 20.4, - 4.2 ), [ 5.6, - 12.5 ], [ 3.4, - 22.4 ], [ - 32.8, - 13.2 ], [ - 27.7, 9 ], [ - 31, 9.9 ] ], y: [ 0, 33 ], ...wall },
		{ ring: quad( - 20.8, - 5, 20.8, 0.6 ), y: [ 0, 7.4 ], style: 'granite', wall: '#cfc9bb', floor: 7.4, bay: 4.6 },
		{ ring: quad( - 15, - 4.6, 15, - 3.6 ), y: [ 7.4, 23.4 ], style: 'glass_dark', wall: '#8d9290', glass: 'smoke', floor: 3.2, bay: 5 },
		{ ring: quad( - 20.5, - 4.8, - 15.4, - 0.3 ), y: [ 7.4, 23.4 ], ...marble },
		{ ring: quad( 15.4, - 4.8, 20.5, - 0.3 ), y: [ 7.4, 23.4 ], ...marble },
		...[ - 12.8, - 7.7, - 2.6, 2.6, 7.7, 12.8 ].flatMap( u => { const c = P( u, - 1.4 ), r = k => round( ...c, k, k, 10 ); return loft( [ [ r( 0.92 ), 7.4 ], [ r( 0.74 ), 21.6 ], [ r( 1.15 ), 23.4 ] ], marble ); } ),
		{ ring: quad( - 20.9, - 5, 20.9, 0.2 ), y: [ 23.4, 26.4 ], ...marble },
		{ ring: quad( - 21.4, - 5, 21.4, 0.9 ), y: [ 26.4, 27.2 ], ...marble },
		{ ring: quad( - 20.6, - 4.6, 20.6, - 1.2 ), y: [ 27.2, 30.4 ], ...marble },
		gable( 17, - 4.4, 0.8, 27.2, 33.4, marble ),
		gable( 14, - 0.2, 1.1, 27.7, 32.7, { finish: 'stone', wall: '#a39b89' } ),
		// The tower at Wall Street.
		{ ring: [ [ 3.2, - 23.5 ], [ 28.6, - 29.5 ], [ 30.4, - 27.5 ], [ 30.3, 15.8 ], [ 12.9, 19.6 ], [ 5.4, - 12 ] ], y: [ 0, 38 ], ...tower },
		{ ring: [ [ 7.6, - 18.2 ], [ 26.8, - 23 ], [ 28.6, 12.5 ], [ 13.4, 16.3 ], [ 5.6, - 12.5 ] ], y: [ 38, 78 ], ...tower },
		{ ring: [ [ 26.1, - 16.6 ], [ 26, 9.5 ], [ 13.9, 12.8 ], [ 7.5, - 11.7 ] ], y: [ 78, 96 ], ...tower },
		{ ring: [ [ 25.4, - 15.8 ], [ 25.4, 9 ], [ 14.4, 12 ], [ 8.4, - 11.3 ] ], y: [ 96, 104 ], top: [ [ 20.2, - 9.5 ], [ 20.2, 5.5 ], [ 17.8, 6.4 ], [ 13.9, - 7.6 ] ], finish: 'ribs', wall: '#8b958f' },
	],
};
void box; void stack;
