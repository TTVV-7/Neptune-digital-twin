import { box, round } from '../shape.mjs';

// New York Marriott Marquis: two tall thin concrete slabs with their narrow ends to Broadway, blocks of
// rooms bridging the gap between them and stepping back as they climb, the round turning restaurant on
// top, and one screen the whole width of the block over the street.
const rooms = { style: 'ribbon', wall: '#cbc1b3', glass: 'smoke', floor: 3.25, bay: 5 }, ends = { style: 'glass_dark', wall: '#6d6963', glass: 'smoke', floor: 3.25, bay: 3 }, concrete = { finish: 'stone', wall: '#b9afa2' };
const front = [ [ 29.4, 36.8 ], [ - 29.8, 49.6 ] ];
// A ring with its long walls cut into stretches under 7 m: the game hangs its adverts on longer ones, and a thin band high up shouldn't get any.
const short = ring => ring.flatMap( ( a, i ) => { const b = ring[ ( i + 1 ) % ring.length ], n = Math.ceil( Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ) / 6.9 ); return Array.from( { length: n }, ( _, k ) => [ a[ 0 ] + ( b[ 0 ] - a[ 0 ] ) * k / n, a[ 1 ] + ( b[ 1 ] - a[ 1 ] ) * k / n ] ); } );
export default {
	id: 'new-york-marriott-marquis', at: [ 40.758599, - 73.986077 ], heading: 28.7, pieces: [
		{ ring: [ [ - 30.6, - 66.3 ], [ - 16.6, - 66.3 ], [ - 16.6, - 78.9 ], [ 0.4, - 78.9 ], [ 0.4, - 55 ], [ 29.4, - 55 ], ...front ], y: [ 0, 35 ], style: 'glass_dark', wall: '#8b857c', glass: 'smoke', floor: 5, bay: 4 },
		{ ring: [ [ 26, 34 ], [ 29.9, 34 ], [ 29.9, 37.7 ], [ - 30.4, 50.8 ], [ - 30.4, 46 ], [ - 26, 46 ] ], y: [ 7, 32 ], finish: 'glow', wall: '#5a78d8' },
		{ ring: [ [ 26, 34 ], [ 29.5, 34 ], [ 29.5, 36.9 ], [ - 30, 49.8 ], [ - 30, 46 ], [ - 26, 46 ] ], y: [ 32, 35.6 ], ...concrete },
		// The two slabs, with glass down their ends.
		{ ring: box( - 31, - 66.8, - 16.2, 40.6 ), y: [ 0, 160 ], ...rooms }, { ring: box( 15.2, - 49.4, 29.8, 33.6 ), y: [ 0, 160 ], ...rooms },
		{ ring: box( - 28, 30, - 19.2, 41 ), y: [ 35, 156 ], ...ends }, { ring: box( 18.2, 24, 26.8, 34 ), y: [ 35, 156 ], ...ends },
		{ ring: box( - 27, - 67.2, - 20.2, - 60 ), y: [ 35, 156 ], ...ends }, { ring: box( 18.2, - 49.8, 26.8, - 40 ), y: [ 35, 156 ], ...ends },
		{ ring: short( box( - 31.4, - 67.2, - 15.8, 41 ) ), y: [ 158.6, 161 ], ...concrete }, { ring: short( box( 14.8, - 49.8, 30.2, 34 ) ), y: [ 158.6, 161 ], ...concrete },
		// The bridges: each a block of five or so floors, further back the higher it is.
		{ ring: box( - 17, 8, 16, 32.4 ), y: [ 35, 67 ], ...rooms },
		{ ring: box( - 17, 5, 16, 23.4 ), y: [ 80, 107 ], ...rooms },
		{ ring: box( - 17, - 2, 16, 14.3 ), y: [ 130, 157 ], ...rooms },
		{ ring: box( - 17, - 30, 16, 4.6 ), y: [ 0, 168 ], ...ends },
		{ ring: box( - 17, - 41, 16, - 29 ), y: [ 0, 163 ], ...rooms },
		{ ring: round( - 0.6, - 12.4, 12, 12, 20 ), y: [ 168, 174.4 ], style: 'glass_dark', wall: '#c9c2b6', glass: 'smoke', floor: 3.2, bay: 3 },
		{ ring: round( - 0.6, - 12.4, 12.6, 12.6, 20 ), y: [ 174.4, 176 ], ...concrete },
	],
};
