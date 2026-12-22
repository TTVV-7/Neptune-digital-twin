import { box, round } from '../shape.mjs';

// 5 Times Square: nearly black blue glass in thin lines, its walls turned a little to each other, under a
// plain grey metal top that slants up toward Seventh Avenue; a blue fin up the south side, a round screen at the corner.
const glass = { style: 'glass_dark', wall: '#8b979f', glass: 'black', floor: 4.1, bay: 3 }, metal = { finish: 'metal', wall: '#a4a9ab' }, blue = { finish: 'metal', wall: '#33539c' };
const shaft = [ [ - 39, - 17.5 ], [ - 37.9, - 7.8 ], [ - 34.9, 14.8 ], [ 19.4, 16.1 ], [ 20.7, 0 ], [ 20.5, - 17 ], [ 15.3, - 17 ], [ 15.5, - 23.9 ], [ - 9.4, - 21.6 ], [ - 9.1, - 17.4 ] ];
// (The top's far corners drawn over to its avenue side: a slant.)
const roof = [ [ - 38, - 16.6 ], [ - 37, - 7.8 ], [ - 34, 14 ], [ 18.6, 15.2 ], [ 19.8, 0 ], [ 19.6, - 16.1 ] ], ridge = [ roof[ 2 ], roof[ 2 ], roof[ 2 ], roof[ 3 ], roof[ 3 ], roof[ 3 ] ];
// A ring with its long walls cut into stretches under 7 m: the game hangs its adverts on longer ones, and a thin band high up shouldn't get any.
const short = ring => ring.flatMap( ( a, i ) => { const b = ring[ ( i + 1 ) % ring.length ], n = Math.ceil( Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ) / 6.9 ); return Array.from( { length: n }, ( _, k ) => [ a[ 0 ] + ( b[ 0 ] - a[ 0 ] ) * k / n, a[ 1 ] + ( b[ 1 ] - a[ 1 ] ) * k / n ] ); } );
export default {
	id: '5-times-square', at: [ 40.755906, - 73.987527 ], heading: 28.6, pieces: [
		{ ring: shaft, y: [ 0, 158 ], ...glass },
		{ ring: roof, y: [ 158, 165 ], ...metal }, { ring: roof, y: [ 165, 175.5 ], top: ridge, ...metal },
		{ ring: [ [ - 39.3, - 7.4 ], [ - 39.3, 18.7 ], [ 14.6, 18.7 ], [ 14.8, 10 ], [ - 30, 8 ], [ - 30, - 7.4 ] ], y: [ 0, 99 ], ...glass },
		{ ring: short( [ [ - 39.7, - 7.4 ], [ - 39.7, 19.1 ], [ 15, 19.1 ], [ 15, 10 ], [ - 30, 8 ], [ - 30, - 7.4 ] ] ), y: [ 99, 100.2 ], ...blue },
		{ ring: box( - 40, - 8.6, - 33, - 7.6 ), y: [ 5, 168 ], ...blue },
		{ ring: round( 17.6, 14.9, 4.2, 4.2, 12 ), y: [ 0, 6 ], style: 'glass_dark', wall: '#8b979f', floor: 6, bay: 2 },
		{ ring: round( 17.6, 14.9, 5, 5, 12 ), y: [ 6, 30 ], finish: 'glow', wall: '#e0a13c' },
	],
};
