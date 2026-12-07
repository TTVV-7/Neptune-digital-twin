// Where to drive on Phobos (body.js, worlds.js): its start spots on the globe's panel, and the named
// places its search finds (no map service knows Phobos, so they're all here). Each is a place as
// places.js has them, with world: 'phobos'. Latitudes are planetocentric, north positive, and
// longitudes east positive, -180 to 180 (the Gazetteer gives Phobos's 0 to 360 east, so 311° E, the
// "49° W" of older papers, is -49 here); features by their middles as the USGS's Gazetteer of
// Planetary Nomenclature has them. The IAU has named only twenty places on Phobos: seventeen craters
// (most after people and places in Gulliver's Travels, whose Laputans knew of two moons of Mars in
// 1726), a ridge, a region and a plain. The rest here are described, not named: the points under and
// opposite Mars, the poles, and the highest and lowest ground in the shape model's grid
// (scripts/make-phobos.mjs). Ids all start "phobos-".

import { PHOBOS } from './worlds.js';

const phobos = ( id, name, region, lat, lon, extra = {} ) => ( { id: `phobos-${ id }`, name, region, lat, lon, world: PHOBOS, ...extra } );

// The panel's dozen: Stickney and the crater inside it, the biggest other craters, the ridge, the
// region and the plain, and the points straight under Mars and opposite it.
export const PHOBOS_SPOTS = [
	phobos( 'stickney', 'Stickney', 'The great crater · 9 km across', 1.0, - 49.0 ),
	phobos( 'sub-mars', 'Under Mars', 'Mars overhead, 42° across', 0, 0, { also: [ 'Sub-Mars point', 'Mars overhead' ] } ),
	phobos( 'limtoc', 'Limtoc', 'A crater inside Stickney', - 11.0, - 54.0 ),
	phobos( 'hall', 'Hall', 'A 5 km crater near the south pole', - 80.0, 150.0 ),
	phobos( 'kepler-dorsum', 'Kepler Dorsum', 'A ridge 15 km long', - 45.0, 4.0, { also: [ 'Kepler' ] } ),
	phobos( 'laputa-regio', 'Laputa Regio', 'A region named for the flying island', 0.0, 95.0, { also: [ 'Laputa' ] } ),
	phobos( 'lagado-planitia', 'Lagado Planitia', 'A small plain', 19.0, 129.0, { also: [ 'Lagado' ] } ),
	phobos( 'gulliver', 'Gulliver', 'A 5.5 km crater', 62.0, - 163.0 ),
	phobos( 'roche', 'Roche', 'A crater on the far side', 53.0, 177.0 ),
	phobos( 'drunlo', 'Drunlo', 'A 4 km crater', 36.5, - 92.0 ),
	phobos( 'grildrig', 'Grildrig', 'A crater by the north pole', 81.0, 165.0 ),
	phobos( 'anti-mars', 'The far side', 'Where Mars never rises', 0, 180, { also: [ 'Anti-Mars point' ] } ),
];

// What the search finds, besides the spots: the other named craters, the poles, the grooves, and the
// highest and lowest places.
export const PHOBOS_PLACES = [
	...PHOBOS_SPOTS,
	phobos( 'highest', 'Phobos\'s highest ground', 'The farthest from its middle, 14 km out', 1.44, - 150.44, { also: [ 'Highest point' ] } ),
	phobos( 'lowest', 'Phobos\'s lowest ground', 'The nearest its middle, 8.2 km out, by Hall', - 84.19, - 175.19, { also: [ 'Lowest point' ] } ),
	phobos( 'clustril', 'Clustril', 'A 3.4 km crater', 60.0, - 91.0 ),
	phobos( 'reldresal', 'Reldresal', 'A 2.9 km crater', 41.0, - 39.0 ),
	phobos( 'todd', 'Todd', 'A 2.6 km crater', - 9.0, - 153.0 ),
	phobos( 'd-arrest', 'D\'Arrest', 'A 2.1 km crater', - 39.0, - 179.0 ),
	phobos( 'opik', 'Öpik', 'A 2 km crater', - 7.0, 63.0, { also: [ 'Opik' ] } ),
	phobos( 'shklovsky', 'Shklovsky', 'A 2 km crater', 24.0, 112.0 ),
	phobos( 'sharpless', 'Sharpless', 'A 1.8 km crater', - 27.5, - 154.0 ),
	phobos( 'wendell', 'Wendell', 'A 1.7 km crater', - 1.0, - 132.0 ),
	phobos( 'skyresh', 'Skyresh', 'A 1.5 km crater', 52.5, 40.0 ),
	phobos( 'flimnap', 'Flimnap', 'A 1.5 km crater', 60.0, 10.0 ),
	phobos( 'grooves', 'The grooves', 'Long parallel grooves, perhaps stretch marks', 30.0, 30.0, { also: [ 'Grooves' ] } ),
	phobos( 'north-pole', 'The north pole', 'Phobos\'s north pole', 89.9, 0 ),
	phobos( 'south-pole', 'The south pole', 'Phobos\'s south pole', - 89.9, 0 ),
];
