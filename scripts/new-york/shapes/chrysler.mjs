import { box } from '../shape.mjs';

// The Chrysler Building: a pale brick shaft with dark bands round its corners and upright strips in the middle of each
// side. Its crown, its eagles and its way in are a model that stands on this ( scripts/blender/new_york_towers.py ).
const X = 5.2, Z = 3.75;	// (The tower's own middle.)
const white = '#e4dfd3';
const brick = { style: 'rockefeller', wall: white, glass: 'smoke', floor: 3.5, bay: 3.9 };
const strips = { style: 'piers_glass', wall: '#efebe1', glass: 'smoke', floor: 3.5, bay: 3.15 };
const bands = { style: 'ribbon', wall: '#dcd7cb', glass: 'black', floor: 3.5, bay: 4.1 };
const mid = ( lx, lz ) => box( X - lx, Z - lz, X + lx, Z + lz );

const foot = [ [ - 8.5, - 28.2 ], [ 35.8, - 28.5 ], [ 35.8, 35.6 ], [ 26.9, 35.4 ], [ - 1.3, 27.3 ], [ - 27.2, 23.6 ], [ - 27, - 28.2 ] ];
export default {
	id: 'chrysler', at: [ 40.751577, - 73.975402 ], heading: 29.1, pieces: [
		// The foot: dark granite round the shops, then the two wings either side of a court.
		{ ring: foot, y: [ 0, 7 ], style: 'piers_glass', wall: '#45474b', glass: 'smoke', floor: 7, bay: 4.6 },
		{ ring: foot, y: [ 7, 14 ], ...brick },
		{ ring: [ [ - 27, - 28.2 ], [ - 8.5, - 28.2 ], [ - 8.4, 26 ], [ - 27.2, 23.6 ] ], y: [ 14, 49 ], ...brick },
		{ ring: [ [ 17.2, - 28.5 ], [ 35.8, - 28.5 ], [ 35.8, 35.6 ], [ 26.9, 35.4 ], [ 17.1, 32.6 ] ], y: [ 14, 49 ], ...brick },
		{ ring: box( - 21, - 22.5, - 8.3, 24.8 ), y: [ 49, 70 ], ...brick },
		{ ring: box( 17.3, - 22.8, 30.1, 29.5 ), y: [ 49, 70 ], ...brick },
		{ ring: box( - 18.2, - 19.6, - 8.2, 23.4 ), y: [ 70, 80.5 ], ...brick },
		{ ring: box( 17.4, - 19.8, 27.4, 26.9 ), y: [ 70, 80.5 ], ...brick },
		{ ring: box( - 15.2, - 10.5, 24.5, 18.1 ), y: [ 14, 91 ], ...brick },
		// The shaft: banded corners, and the middle of each side standing out a little and higher.
		{ ring: mid( 17.6, 14.3 ), y: [ 91, 185.5 ], ...bands },
		{ ring: mid( 13.6, 12.2 ), y: [ 185.5, 199.5 ], ...bands },
		{ ring: mid( 18, 9.5 ), y: [ 91, 199.5 ], ...strips },
		{ ring: mid( 9.6, 14.8 ), y: [ 91, 199.5 ], ...strips },
		// (From the 61st floor up, the eagles, the winged caps and the way in: a model, new_york_towers.py.)
	],
};
