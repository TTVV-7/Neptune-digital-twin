import { box, loft, round } from '../shape.mjs';

// Bank of America Tower, One Bryant Park: two slabs of pale banded glass side by side, their corners cut
// away in long slanting facets as they rise, each ending in a sloping blade of a crown (the southern one
// high toward Sixth Avenue, the northern one the other way), and a white spire out of the southern one.
const glass = { style: 'ribbon', wall: '#98a9ae', glass: 'silver', floor: 4.35, bay: 6 };
const crown = { ...glass, wall: '#b0bec1' };
// Each slab's corners at the foot, and where they end up. The southern: west, south and east sides ...
const south = [ [ 3.5, - 11 ], [ - 23.5, - 11.6 ], [ - 24.2, 27.4 ], [ - 24.5, 57.8 ], [ 2.6, 59.6 ] ], southTop = [ [ 3.3, 2.5 ], [ - 12.6, 1 ], [ - 24, 44.6 ], [ - 24, 44.6 ], [ 2.3, 58.4 ] ];
// ... the northern: west, east and north.
const north = [ [ 28.4, - 7.2 ], [ 1.5, - 7.3 ], [ 1.5, 63.3 ], [ 27.2, 63.8 ], [ 28, 5.3 ] ], northTop = [ [ 26.6, 4.6 ], [ 1.5, - 7.3 ], [ 1.5, 54 ], [ 17.4, 51.1 ], [ 26.5, 5.2 ] ];
export default {
	id: 'bank-of-america-tower', at: [ 40.755557, - 73.984715 ], heading: 29.1, pieces: [
		// The block's low part, glass over the shops; lower at the corner by the park.
		{ ring: box( - 30.8, - 65.3, 30.5, 27.4 ), y: [ 0, 27 ], style: 'glass_fins', wall: '#d3dddc', glass: 'silver', floor: 5.4, bay: 3 },
		{ ring: box( - 30.8, 27.4, 30.5, 65.4 ), y: [ 0, 15 ], style: 'glass_fins', wall: '#d3dddc', glass: 'silver', floor: 5, bay: 3 },
		{ ring: box( - 32.4, 40, - 20, 67 ), y: [ 15, 16.2 ], finish: 'metal', wall: '#d9dedd' },
		{ ring: south, y: [ 14, 258 ], top: southTop, ...glass },
		{ ring: southTop, y: [ 258, 290.5 ], top: [ southTop[ 4 ], southTop[ 2 ], southTop[ 2 ], southTop[ 2 ], southTop[ 4 ] ], ...crown },
		{ ring: north, y: [ 14, 232 ], top: northTop, ...glass },
		{ ring: northTop, y: [ 232, 258 ], top: [ northTop[ 0 ], northTop[ 1 ], northTop[ 1 ], northTop[ 0 ], northTop[ 0 ] ], ...crown },
		...loft( [ [ round( - 6.2, 27, 2.9, 2.9, 6 ), 250 ], [ round( - 6.2, 27, 2, 2, 6 ), 300 ], [ round( - 6.2, 27, 1.1, 1.1, 6 ), 340 ], [ round( - 6.2, 27, 0.25, 0.25, 6 ), 366 ] ], { finish: 'stone', wall: '#eef1f2' } ),
	],
};
