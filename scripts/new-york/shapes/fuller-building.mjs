import { box, stack } from '../shape.mjs';

// The Fuller Building (41 East 57th Street): black granite at the street, a slim tower of cream stone, and a crown
// stepped back and patterned in black and white.
const cream = { style: 'deco', wall: '#d9cfb6', glass: 'smoke', floor: 3.65, bay: 4.2 }, black = '#33343a';
export default {
	id: 'fuller-building', at: [ 40.762296, - 73.971716 ], heading: 29.2, pieces: [
		{ ring: [ [ - 11.6, 11.2 ], [ - 11.5, - 34.6 ], [ 10.6, - 34.7 ], [ 10.7, - 4.4 ], [ 13.9, - 4.6 ], [ 13.8, 11 ] ], y: [ 0, 21.9 ], style: 'deco', wall: black, glass: 'smoke', floor: 5.5, bay: 4.2 },
		{ ring: box( - 11.4, - 34.4, 10.5, 11 ), y: [ 21.9, 40.2 ], ...cream },
		{ ring: box( - 11.3, - 24, 10.4, 10.9 ), y: [ 40.2, 65.7 ], ...cream },
		{ ring: box( - 11.2, - 16.5, 10.3, 10.8 ), y: [ 0, 127.8 ], ...cream },
		// The crown.
		...stack( [ [ box( - 11.3, - 16.6, 10.4, 10.9 ), 129.4, { finish: 'stone', wall: black } ], [ box( - 9.2, - 14.4, 8.3, 8.6 ), 138, { style: 'deco', wall: '#a9a698', floor: 4.3 } ], [ box( - 9.5, - 14.7, 8.6, 8.9 ), 139.4, { finish: 'stone', wall: black } ], [ box( - 6.4, - 11.6, 5.5, 5.8 ), 145.4, { style: 'deco', wall: '#8e8d84', floor: 6 } ], [ box( - 6.8, - 12, 5.9, 6.2 ), 146.6, { finish: 'stone', wall: black } ] ], cream, 127.8 ),
		{ ring: box( - 4, - 9.2, 3.1, 3.4 ), y: [ 146.6, 150.5 ], finish: 'stone', wall: '#6d6d68' },
	],
};
