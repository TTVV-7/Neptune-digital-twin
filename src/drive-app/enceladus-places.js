// Where to drive on Enceladus (body.js, worlds.js): its start spots on the globe's panel, and the
// named places its search finds (no map service knows Enceladus, so they're all here). Each is a
// place as places.js has them, with world: 'enceladus'. Latitudes are north positive, and longitudes
// east positive, -180 to 180 (the Gazetteer gives Enceladus's 0 to 360 west, so 326.8° W is 33.2° E
// here; on a moon this round, its planetographic latitudes are its planetocentric ones to a tenth of a
// degree); features by their middles as the USGS's Gazetteer of Planetary Nomenclature has them,
// their sizes its. The IAU names Enceladus's places after people and places in Burton's Arabian
// Nights. The points under Saturn and opposite it and the poles are described, not named. Ids all
// start "enceladus-".

import { ENCELADUS } from './worlds.js';

const enceladus = ( id, name, region, lat, lon, extra = {} ) => ( { id: `enceladus-${ id }`, name, region, lat, lon, world: ENCELADUS, ...extra } );

// The panel's dozen: the point under Saturn, the tiger stripes at the south pole, the grooved belts,
// the smooth plains, and the old cratered north.
export const ENCELADUS_SPOTS = [
	enceladus( 'sub-saturn', 'Under Saturn', 'Saturn overhead, 29° across, for good', 0, 0, { also: [ 'Sub-Saturn point', 'Saturn overhead' ] } ),
	enceladus( 'baghdad-sulcus', 'Baghdad Sulcus', 'A tiger stripe, where the geysers spray', - 86.9, 129.5, { also: [ 'Baghdad', 'Tiger stripes' ] } ),
	enceladus( 'damascus-sulcus', 'Damascus Sulcus', 'A tiger stripe · 125 km', - 80.6, 74.1, { also: [ 'Damascus' ] } ),
	enceladus( 'south-pole', 'The south pole', 'The tiger stripes\' warm ice', - 89.9, 0, { also: [ 'South polar terrain' ] } ),
	enceladus( 'samarkand-sulci', 'Samarkand Sulci', 'Grooves 383 km long', 30.5, 33.2, { also: [ 'Samarkand' ] } ),
	enceladus( 'harran-sulci', 'Harran Sulci', 'Grooves 276 km long', 26.7, 122.4, { also: [ 'Harran' ] } ),
	enceladus( 'labtayt-sulci', 'Labtayt Sulci', 'A canyon a kilometre deep', - 28, 76, { also: [ 'Labtayt' ] } ),
	enceladus( 'sarandib-planitia', 'Sarandib Planitia', 'A smooth plain · 200 km', 4.4, 62, { also: [ 'Sarandib' ] } ),
	enceladus( 'diyar-planitia', 'Diyar Planitia', 'A smooth plain · 311 km', 0.5, 120.3, { also: [ 'Diyar' ] } ),
	enceladus( 'ali-baba', 'Ali Baba', 'A 39 km crater in the old north', 55.1, - 22.3 ),
	enceladus( 'aladdin', 'Aladdin', 'A 37 km crater', 60.7, - 26.7 ),
	enceladus( 'dunyazad', 'Dunyazad', 'A 31 km crater, Shahrazad\'s sister', 41.9, 159.4 ),
];

// What the search finds, besides the spots: more of the north's craters, the far side and the north pole.
export const ENCELADUS_PLACES = [
	...ENCELADUS_SPOTS,
	enceladus( 'shahrazad', 'Shahrazad', 'A 20 km crater', 47.3, 160.3 ),
	enceladus( 'sindbad', 'Sindbad', 'A crater by the north pole', 67, 147.9 ),
	enceladus( 'gharib', 'Gharib', 'A crater by the north pole', 81.1, 118.9 ),
	enceladus( 'anti-saturn', 'The far side from Saturn', 'Where Saturn never rises', 0, 180, { also: [ 'Anti-Saturn point' ] } ),
	enceladus( 'north-pole', 'The north pole', 'Old, cratered ice', 89.9, 0 ),
];
