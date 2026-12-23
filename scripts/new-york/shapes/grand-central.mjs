import { box, round, loft } from '../shape.mjs';

// Grand Central Terminal: a low limestone palace. On the south front, above the street and its driveway, three
// round-topped windows as tall as a house between pairs of columns, the clock and its statues over the middle,
// and behind them the long green copper roof of the concourse.
const lime = '#cbbfa8', stone = { finish: 'stone', wall: lime }, pale = { finish: 'stone', wall: '#d2c7b2' }, copper = { finish: 'ribs', wall: '#92b5a4' };
const front = - 33.5;	// (The south front stands back from the street's edge: Park Avenue goes round it, on the terrace over the shops.)
const terrace = 7.3;
const glass = { style: 'glass_fins', wall: '#59625c', glass: 'smoke', floor: 3.6, bay: 1.5 };

// A round-topped panel on the front, `half` half its width, standing `out` in front of the wall.
const arch = ( z, half, from, top, out, n, look ) => {

	const steps = [ [ half, from ], ...Array.from( { length: n + 1 }, ( _, i ) => [ half * Math.max( 0.03, Math.cos( i / n * Math.PI / 2 ) ), top - half + half * Math.sin( i / n * Math.PI / 2 ) ] ) ];
	return loft( steps.map( ( [ w, y ] ) => [ box( front - out, z - w, front + 0.8, z + w ), y ] ), look );

};

export default {
	id: 'grand-central', at: [ 40.752648, - 73.977274 ], heading: 28.8, pieces: [
		// Shops and ways in at the street, with the driveway on top.
		{ ring: [ [ - 51.4, - 3 ], [ - 51, - 57.4 ], [ - 48.8, - 61.1 ], [ - 39.8, - 61.5 ], [ 52.3, - 59 ], [ 51.5, 59.6 ], [ - 52.2, 59.3 ] ], y: [ 0, terrace ], style: 'loft', wall: '#c4bba9', glass: 'smoke', floor: terrace, bay: 5.2, road: true },
		{ ring: box( front, - 46, 51, 46 ), y: [ 6.4, 28.8 ], style: 'civic', wall: lime, glass: 'smoke', floor: 5.6, bay: 5.1 },
		// (A cornice all round.)
		{ ring: box( front - 0.9, - 46.9, 51.6, 46.9 ), y: [ 28.8, 30 ], ...pale },
		{ ring: box( front + 2.5, - 43, 49, 43 ), y: [ 30, 33.5 ], ...stone },
		// The south front's middle, its three great windows and the columns.
		{ ring: box( front - 0.6, - 34.6, front + 1, 34.6 ), y: [ 6.4, 28.8 ], ...stone },
		...[ - 20, 0, 20 ].flatMap( z => [ ...arch( z, 6.1, 6.4, 25.3, 0.9, 5, pale ), ...arch( z, 5.1, 7.6, 24.2, 1.2, 5, glass ) ] ),
		...[ - 30, - 10, 10, 30 ].flatMap( z => [
			{ ring: box( front - 4.1, z - 3.5, front, z + 3.5 ), y: [ 6.4, 8.6 ], ...pale },
			...[ - 1.75, 1.75 ].map( d => ( { ring: round( front - 2.6, z + d, 1.15, 1.15, 10 ), y: [ 8.6, 24.6 ], top: round( front - 2.6, z + d, 0.98, 0.98, 10 ), ...pale } ) ),
			{ ring: box( front - 4, z - 3.3, front, z + 3.3 ), y: [ 24.6, 25.6 ], ...pale },
		] ),
		{ ring: box( front - 3.8, - 34, front, 34 ), y: [ 25.6, 28.8 ], ...stone },
		{ ring: box( front - 4.8, - 35, front + 0.4, 35 ), y: [ 28.8, 30.2 ], ...pale },
		{ ring: box( front - 2.6, - 32, front + 3, 32 ), y: [ 30.2, 33.4 ], ...stone },
		// The clock between its statues: a big soft pile of stone, the clock's face lit at night.
		{ ring: box( front - 3.6, - 10, front + 1.4, 10 ), y: [ 30.2, 32.6 ], ...pale },
		{ ring: box( front - 3.2, - 9.4, front + 0.8, - 2 ), y: [ 32.6, 37.6 ], top: box( front - 2, - 5.4, front + 0.2, - 2 ), ...pale },
		{ ring: box( front - 3.2, 2, front + 0.8, 9.4 ), y: [ 32.6, 37.6 ], top: box( front - 2, 2, front + 0.2, 5.4 ), ...pale },
		{ ring: box( front - 2.6, - 3, front + 0.6, 3 ), y: [ 32.6, 38.2 ], top: box( front - 2, - 2.2, front + 0.2, 2.2 ), ...stone },
		...loft( [ [ 1, 33 ], [ 2.2, 34.1 ], [ 2.2, 36.1 ], [ 1, 37.2 ] ].map( ( [ w, y ] ) => [ box( front - 3.4, - w, front - 1, w ), y ] ), { finish: 'glow', wall: '#a59a78' } ),
		...loft( [ [ box( front - 2.2, - 2.4, front, 2.4 ), 38.2 ], [ box( front - 1.8, - 1.3, front - 0.4, 1.3 ), 40.6 ], [ box( front - 1.7, - 1, front - 0.5, 1 ), 43.4 ], [ box( front - 1.4, - 0.4, front - 0.8, 0.4 ), 44.6 ] ], pale ),
		// The roofs, low and hipped: over the waiting room, and longer and higher over the concourse.
		{ ring: box( front + 6, - 38, - 14, 38 ), y: [ 33.5, 38 ], top: box( - 23, - 26, - 18.5, 26 ), ...copper },
		{ ring: box( - 14, - 42, 40, 42 ), y: [ 33.5, 37 ], style: 'civic', wall: lime, glass: 'smoke', floor: 3.6, bay: 5.1 },
		{ ring: box( - 15, - 43, 41, 43 ), y: [ 37, 45.8 ], top: box( 11, - 24, 15, 24 ), ...copper },
	],
};
