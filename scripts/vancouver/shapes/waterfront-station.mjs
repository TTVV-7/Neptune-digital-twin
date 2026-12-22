import { box, round } from '../../new-york/shape.mjs';

// Waterfront Station (1914), the Canadian Pacific's: red brick, a row of tall white columns along Cordova Street.
const brick = { style: 'brick_red', wall: '#a35a44', glass: 'smoke', floor: 4.2, bay: 3.6 }, white = { finish: 'stone', wall: '#efe7d6' };
const outline = [ [ - 20.7, 3.3 ], [ - 23.7, 2.9 ], [ - 21.5, - 8.6 ], [ - 20.4, - 8.5 ], [ - 11, - 50.9 ], [ - 12.1, - 51.2 ], [ - 9.4, - 63.5 ], [ - 5.9, - 63 ], [ - 1, - 87.3 ], [ 19.4, - 83.3 ], [ 20.1, - 62 ], [ 20.1, - 17.3 ], [ 18.4, 16.7 ], [ 14.3, 16.9 ], [ 14.1, 20.3 ], [ - 3.2, 21.2 ], [ - 5.6, 32 ], [ - 26, 27.5 ] ];
// (Along the street side, from one white bay to the other.)
const along = ( k, out ) => { const a = [ - 20.4, - 8.5 ], b = [ - 11, - 50.9 ], d = Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ); return [ a[ 0 ] + ( b[ 0 ] - a[ 0 ] ) * k + ( b[ 1 ] - a[ 1 ] ) / d * out, a[ 1 ] + ( b[ 1 ] - a[ 1 ] ) * k - ( b[ 0 ] - a[ 0 ] ) / d * out ]; };
const strip = ( out, wide ) => [ along( - 0.02, out ), along( - 0.02, out + wide ), along( 1.02, out + wide ), along( 1.02, out ) ];
export default {
	id: 'waterfront-station', at: [ 49.285585, - 123.111492 ], heading: 32.6, pieces: [
		{ ring: outline, y: [ 0, 18.5 ], ...brick }, { ring: outline, y: [ 18.5, 20.5 ], ...white }, { ring: box( - 6, - 40, 12, 0 ), y: [ 20.5, 25 ], ...brick },
		...Array.from( { length: 12 }, ( _, i ) => ( { ring: round( ...along( ( i + 0.5 ) / 12, 1.4 ), 0.75, 0.75, 10 ), y: [ 3.5, 15 ], ...white } ) ),
		{ ring: strip( 0, 2.4 ), y: [ 0, 3.5 ], ...white }, { ring: strip( 0, 2.6 ), y: [ 15, 18.7 ], ...white },
	],
};
