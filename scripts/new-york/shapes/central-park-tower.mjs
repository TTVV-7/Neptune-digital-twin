import { box, shrink } from '../shape.mjs';

// Central Park Tower: 472 m of pale glass and bright steel fins, stepping in as it goes up, with one side of it hung out
// from 89 m up over the old Art Students League next door (which is drawn here too: the map has that side as part of it).
const glass = { style: 'glass_fins', wall: '#ccd5da', glass: 'sky', floor: 4.6, bay: 3 }, dark = { finish: 'stone', wall: '#525c63' }, steel = { finish: 'ribs', wall: '#aebac1' };
const upright = ( ring, y, look = glass ) => ( { ring, y, top: ring, ...look } );
const shaft = [ [ - 3.9, 4.2 ], [ 16.4, 4.2 ], [ 16.4, 8.9 ], [ 21.4, 8.9 ], [ 21.4, 26.6 ], [ - 8, 26.6 ], [ - 8, 7.2 ], [ - 3.9, 7.2 ] ];
const hung = [ [ - 7.7, 26.4 ], [ 16.3, 26.4 ], [ 16.3, 34.9 ], [ - 0.8, 34.9 ], [ - 0.8, 30 ], [ - 7.7, 30 ] ];
const podium = [ [ - 17.1, - 32.8 ], [ 24.2, - 32.8 ], [ 24.2, 26.6 ], [ - 32.2, 26.6 ], [ - 32.2, - 19 ], [ - 17.1, - 19 ] ];

export default {
	id: 'central-park-tower', at: [ 40.766412, - 73.980984 ], heading: 28.9, over: [ [ 0, 40 ] ], pieces: [
		upright( podium, [ 0, 44 ], { ...glass, floor: 5.5 } ), upright( box( 24.2, - 32.8, 28.7, 26.6 ), [ 0, 23 ] ),
		upright( box( - 16.7, 4.4, - 8, 26.5 ), [ 44, 127 ] ), upright( box( 9.2, - 15, 21.3, 4.2 ), [ 44, 163 ] ),
		upright( box( - 8, 4.2, - 3.9, 7.2 ), [ 44, 237 ] ), upright( box( 16.4, 4.2, 21.4, 7.4 ), [ 44, 237 ] ), upright( box( 16.4, 7.4, 21.4, 8.9 ), [ 44, 332 ] ),
		upright( shaft, [ 44, 456 ] ), { ring: shrink( shaft, 0.985 ), y: [ 456, 458 ], ...dark }, upright( shaft, [ 458, 472 ], steel ),
		// The side hung out over the League.
		upright( hung, [ 89, 433 ] ), upright( box( - 7.8, 30, - 0.8, 34.9 ), [ 89, 342 ] ), upright( box( 16.3, 26.4, 18.3, 34.8 ), [ 89, 332 ] ), upright( box( 18.3, 26.4, 20.9, 34.8 ), [ 89, 237 ] ),
		{ ring: box( - 8.2, 26.8, 21.3, 35.3 ), y: [ 87.4, 90.4 ], ...dark },
		// Plant floors, dark across.
		...[ 192, 292, 382 ].flatMap( y => [ { ring: box( - 8.3, 3.9, 21.7, 26.6 ), y: [ y, y + 5 ], ...dark }, { ring: box( y > 342 ? - 1.1 : - 8, 26.4, 16.6 + ( y < 332 ) * 2, 35.2 ), y: [ y, y + 5 ], ...dark } ] ),
		// The Art Students League: five storeys of pale stone.
		{ ring: box( - 32.2, 26.8, 28.5, 49.7 ), y: [ 0, 27 ], style: 'civic', wall: '#d3c4a6', glass: 'smoke', floor: 5.4, bay: 4.8 },
	],
};
