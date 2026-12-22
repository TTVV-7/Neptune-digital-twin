import { box, dome, round, shrink, stack } from '../shape.mjs';

// The Brooklyn Tower, 9 DeKalb Avenue: a very tall, very dark six-sided tower of bronze and black, ribbed from
// top to bottom, its ribs standing up past every setback like organ pipes; at its foot the old Dime Savings Bank,
// a white marble temple with a round dome.
const six = [ [ 19.7, - 16.2 ], [ 32.6, - 15.3 ], [ 40.5, - 2.1 ], [ 29.7, 17.2 ], [ 14.9, 17.5 ], [ 7.3, 4 ] ], C = [ 24.1, 0.8 ];
const dark = { style: 'piers_glass', wall: '#332b25', glass: 'bronze', floor: 3.5, bay: 1.7 }, rib = { finish: 'metal', wall: '#43362b' };
const marble = { finish: 'stone', wall: '#ded9cc' };
const levels = [ [ 1, 214 ], [ 0.87, 258 ], [ 0.73, 292 ], [ 0.56, 314 ], [ 0.38, 322 ] ];
// The ribs: at every corner and halfway between, up past the top of their own level.
const ribs = ( k, from, to, half ) => shrink( six, k, C ).flatMap( ( q, i, r ) => { const b = r[ ( i + 1 ) % 6 ]; return half ? [ q, [ ( q[ 0 ] + b[ 0 ] ) / 2, ( q[ 1 ] + b[ 1 ] ) / 2 ] ] : [ q ]; } ).map( ( [ x, z ] ) => ( { ring: round( x, z, 0.95, 0.95, 4 ), y: [ from, to ], ...rib } ) );
const bank = [ [ - 6.7, 21.7 ], [ - 2, 26.8 ], [ - 18.8, 37 ], [ - 48.6, - 12.2 ], [ - 40.6, - 24.4 ], [ 23, - 23.9 ], [ 9.6, - 4.6 ] ], D = [ - 18.2, 0.3 ];
export default {
	id: 'brooklyn-tower', at: [ 40.690377, - 73.982413 ], heading: 32.6, pieces: [
		{ ring: [ [ 23.6, - 23.2 ], [ 55.9, - 23.2 ], [ 59.8, - 17.1 ], [ 18, 39.2 ], [ 13.4, 30.2 ], [ 14.3, 24.9 ], [ 5.7, 25.1 ], [ - 1.4, 26.4 ], [ - 6, 21.8 ], [ 10.3, - 4.6 ] ], y: [ 0, 19.5 ], ...dark, floor: 4.9, bay: 2.6 },
		...stack( levels.map( ( [ k, to ] ) => [ shrink( six, k, C ), to ] ), dark, 19.5 ),
		...ribs( 1.01, 19.5, 222, true ), ...ribs( 0.88, 214, 265, true ), ...ribs( 0.74, 258, 298 ), ...ribs( 0.57, 292, 319 ), ...ribs( 0.39, 314, 326 ),
		// The bank.
		{ ring: bank, y: [ 0, 2.6 ], ...marble },
		{ ring: shrink( bank, 0.975 ), y: [ 2.6, 13 ], style: 'piers_glass', wall: '#ded9cc', glass: 'smoke', floor: 5.2, bay: 4.4 },
		{ ring: bank, y: [ 13, 16.6 ], ...marble },
		{ ring: round( ...D, 10.4, 10.4, 16 ), y: [ 16.6, 19.6 ], ...marble },
		...dome( round( ...D, 10, 10, 16 ), 19.6, 6.4, { finish: 'ribs', wall: '#b9b7ab' }, 4 ),
	],
};
void box;
