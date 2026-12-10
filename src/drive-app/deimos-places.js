// Where to drive on Deimos (body.js, worlds.js): its start spots on the globe's panel, and the named
// places its search finds (no map service knows Deimos, so they're all here). Each is a place as
// places.js has them, with world: 'deimos'. Latitudes are planetocentric, north positive, and
// longitudes east positive, -180 to 180 (the Gazetteer gives Deimos's 0 to 360 east, so Voltaire's
// 356.5° E is -3.5 here); features by their middles as the USGS's Gazetteer of Planetary Nomenclature
// has them. The IAU has named only two places on Deimos, the craters Voltaire and Swift, after two
// writers who wrote of two moons of Mars long before they were found (in 1877). The rest are
// described, not named: the points under and opposite Mars, the sides that lead and trail it round
// Mars, the poles, the great hollow by the south pole, and the highest and lowest ground in the shape
// model's grid (scripts/make-deimos.mjs). Ids all start "deimos-".

import { DEIMOS } from './worlds.js';

const deimos = ( id, name, region, lat, lon, extra = {} ) => ( { id: `deimos-${ id }`, name, region, lat, lon, world: DEIMOS, ...extra } );

// The panel's: its two named craters, the point straight under Mars and the one opposite it, the
// leading and trailing sides, the poles and the great southern hollow.
export const DEIMOS_SPOTS = [
	deimos( 'sub-mars', 'Under Mars', 'Mars overhead, 17° across', 0, 0, { also: [ 'Sub-Mars point', 'Mars overhead' ] } ),
	deimos( 'voltaire', 'Voltaire', 'A 1.9 km crater', 22, - 3.5 ),
	deimos( 'swift', 'Swift', 'A 1 km crater', 12.5, 1.8 ),
	deimos( 'leading', 'The leading side', 'Facing the way Deimos goes round Mars', 0, - 90, { also: [ 'Leading hemisphere', 'Apex' ] } ),
	deimos( 'trailing', 'The trailing side', 'Facing back along its orbit', 0, 90, { also: [ 'Trailing hemisphere' ] } ),
	deimos( 'anti-mars', 'The far side', 'Where Mars never rises', 0, 180, { also: [ 'Anti-Mars point' ] } ),
	deimos( 'south-hollow', 'The great hollow', 'A basin 11 km across by the south pole', [ - 51, 108 ][ 0 ], [ - 51, 108 ][ 1 ], { also: [ 'South polar depression', 'Basin' ] } ),
	deimos( 'north-pole', 'The north pole', 'Deimos\'s north pole', 89.9, 0 ),
];

// What the search finds, besides the spots: the south pole and the highest and lowest places.
export const DEIMOS_PLACES = [
	...DEIMOS_SPOTS,
	deimos( 'south-pole', 'The south pole', 'Deimos\'s south pole', - 89.9, 0 ),
	deimos( 'highest', 'Deimos\'s highest ground', 'The farthest from its middle, 8.6 km out', [ - 18.31, 171.31 ][ 0 ], [ - 18.31, 171.31 ][ 1 ], { also: [ 'Highest point' ] } ),
	deimos( 'lowest', 'Deimos\'s lowest ground', 'The nearest its middle, 4.1 km out, in the great hollow', [ - 65.81, 124.81 ][ 0 ], [ - 65.81, 124.81 ][ 1 ], { also: [ 'Lowest point' ] } ),
];
