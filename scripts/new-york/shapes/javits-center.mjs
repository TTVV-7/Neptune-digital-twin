import { box } from '../shape.mjs';

// Jacob K. Javits Convention Center: five blocks of dark glass on a net of steel, square panes everywhere,
// going up in steps to the high glass hall over its Eleventh Avenue doors; meadows on its long flat roofs.
const glass = { style: 'glass_blue', wall: '#98a4a7', glass: 'smoke', floor: 3, bay: 3 }, meadow = { finish: 'stone', wall: '#8aa158' }, pale = { finish: 'metal', wall: '#c9cfd0' };
const step = [ [ - 37.9, - 58.6 ], [ - 38.2, 48.5 ], [ - 9.9, 48.3 ], [ - 10.2, 75.8 ], [ 17.7, 75.9 ], [ 17.5, 106.2 ], [ - 8.8, 106.2 ], [ - 8.8, 130.8 ], [ - 11.7, 133.6 ], [ - 92.6, 133.8 ], [ - 95.1, 131.5 ], [ - 95.4, 106.4 ], [ - 120.6, 106.4 ], [ - 120.6, 75.9 ], [ - 95, 75.7 ], [ - 94.7, 49.1 ], [ - 67.6, 48.7 ], [ - 66.5, - 58.8 ], [ - 93.6, - 59.3 ], [ - 93, - 88 ], [ - 9.5, - 88 ], [ - 9.8, - 58.1 ] ];
export default {
	id: 'javits-center', at: [ 40.757855, - 74.002608 ], heading: 28.9, pieces: [
		{ ring: [ [ - 125, - 88.6 ], [ 127.8, - 88.6 ], [ 129.7, - 34.4 ], [ 153.6, - 34.4 ], [ 153.2, 106 ], [ - 149.9, 106 ], [ - 148.9, - 20.1 ], [ - 149.1, - 75.7 ] ], y: [ 0, 15 ], ...glass },
		// The halls' roofs, a meadow with pale walks across it.
		{ ring: box( - 8, - 84, 122, 46 ), y: [ 15, 15.5 ], ...meadow },
		{ ring: box( 20, 50, 148, 101 ), y: [ 15, 15.5 ], ...meadow },
		{ ring: box( - 146, - 18, - 98, 46 ), y: [ 15, 15.5 ], ...meadow },
		...[ 24, 57, 90 ].map( x => ( { ring: box( x - 1.6, - 84.5, x + 1.6, 101.5 ), y: [ 15, 16.6 ], ...pale } ) ),
		{ ring: box( - 8.5, - 22, 122.5, - 18.5 ), y: [ 15, 16.4 ], ...pale },
		// The steps up to the glass hall.
		{ ring: step, y: [ 0, 24 ], ...glass },
		{ ring: [ [ - 38.8, 75.6 ], [ - 10.6, 75.8 ], [ - 10.6, 104.9 ], [ - 38.6, 104.9 ], [ - 38.7, 133 ], [ - 68.9, 133 ], [ - 68.5, 104.9 ], [ - 94.6, 104.9 ], [ - 94.6, 75.7 ], [ - 68.1, 75.8 ], [ - 67.2, 49 ], [ - 38.6, 49 ] ], y: [ 0, 33 ], ...glass },
		{ ring: box( - 66, - 87.6, - 38.4, - 59.5 ), y: [ 0, 33 ], ...glass },
		{ ring: box( - 68, 76.2, - 39.2, 104.4 ), y: [ 0, 45 ], ...glass },
		// The newer north hall and its truck yard.
		{ ring: [ [ 154.6, - 33.8 ], [ 165.4, - 33.8 ], [ 165.4, - 54.8 ], [ 291.6, - 54.8 ], [ 291.6, 101.4 ], [ 232.4, 101.8 ], [ 232.4, 90.2 ], [ 154.6, 90.4 ] ], y: [ 0, 27 ], ...glass, wall: '#9aa6a9' },
		{ ring: box( 192.4, - 101.4, 291.4, - 54 ), y: [ 0, 13 ], finish: 'metal', wall: '#8f979a' },
		{ ring: box( 151.2, 90, 179, 137.6 ), y: [ 0, 15 ], ...glass },
		{ ring: box( 176, - 46, 246, 82 ), y: [ 27, 27.5 ], ...meadow },
		{ ring: box( 252, - 38, 281, 60 ), y: [ 27, 34.5 ], ...glass, floor: 3.4 },
	],
};
