import { box } from '../shape.mjs';

// Steinway Tower, 111 West 57th Street: hardly wider than a house and 435 m high, glass to the north and south, ribs of
// cream terracotta and bronze up the two sides, and a south face that steps back in ever shorter steps to nothing.
const STEPS = [ [ - 7.1, 200 ], [ - 5.2, 248 ], [ - 3.6, 283 ], [ - 1.8, 308 ], [ 0, 328 ], [ 1.7, 343 ], [ 3.4, 358 ], [ 5, 373 ], [ 6.7, 383 ], [ 8.6, 393 ], [ 10.4, 405 ], [ 11.9, 417 ], [ 13.5, 435 ] ];
const NORTH = 18, HALF = 9;
const glass = { style: 'glass_fins', wall: '#a9a294', glass: 'smoke', floor: 4.6, bay: 3 };
const ribs = { style: 'piers_glass', wall: '#ddd0ba', glass: 'bronze', floor: 4.6, bay: 1.65 }, bronze = { finish: 'metal', wall: '#8a6a43' };
const upright = ( ring, y, look ) => ( { ring, y, top: ring, ...look } );

export default {
	id: 'steinway-tower', at: [ 40.764874, - 73.977526 ], heading: 28.5, pieces: [
		upright( box( - 24.7, - 5.3, - 6.9, 9 ), [ 0, 26 ], { ...glass, wall: '#5a5c5e' } ),
		...STEPS.flatMap( ( [ x, top ], i ) => {

			const y = [ i ? STEPS[ i - 1 ][ 1 ] : 0, top ];
			return [
				upright( box( x + 0.3, - HALF + 0.6, NORTH - 0.3, HALF - 0.6 ), y, glass ),
				upright( box( x, - HALF, NORTH, - HALF + 0.9 ), y, ribs ), upright( box( x, HALF - 0.9, NORTH, HALF ), y, ribs ),
				// (A bronze lip on each step.)
				{ ring: box( x - 0.15, - HALF - 0.15, x + 2, HALF + 0.15 ), y: [ top - 1.2, top + 0.6 ], ...bronze },
			];

		} ),
	],
};
