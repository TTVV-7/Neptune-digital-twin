// Where to drive on Charon (body.js, worlds.js): its start spots on the globe's panel, and the named
// places its search finds (no map service knows Charon, so they're all here). Each is a place as
// places.js has them, with world: 'charon'. Latitudes are planetocentric, north positive, and
// longitudes east positive, -180 to 180 (the Gazetteer gives Charon's 0 to 360 east, so 294.4° E is
// -65.6 here); features by their middles as the USGS's Gazetteer of Planetary Nomenclature has them,
// their sizes its. The IAU has named fifteen places on Charon, most after fictional travellers and
// their ships, and the people who wrote them. The points under Pluto and opposite it and the south
// pole are described, not named. Ids all start "charon-".
//
// New Horizons saw the side of Charon facing Pluto well as it flew past in 2015, the rest from
// farther off, and south of about 35° S nothing at all; scripts/make-pluto.mjs fills that in smoothly.

import { CHARON } from './worlds.js';

const charon = ( id, name, region, lat, lon, extra = {} ) => ( { id: `charon-${ id }`, name, region, lat, lon, world: CHARON, ...extra } );

// The panel's dozen: the point under Pluto, the mountains standing in moats, the great canyons, the
// biggest crater and the red north pole, a ridge and a few craters.
export const CHARON_SPOTS = [
	charon( 'sub-pluto', 'Under Pluto', 'Pluto overhead, 7° across, for good', 0, 0, { also: [ 'Sub-Pluto point', 'Pluto overhead' ] } ),
	charon( 'kubrick-mons', 'Kubrick Mons', 'A mountain standing in a moat', 3.6, 30.8, { also: [ 'Kubrick' ] } ),
	charon( 'butler-mons', 'Butler Mons', 'A mountain standing in a moat', - 9.48, 38.74, { also: [ 'Butler' ] } ),
	charon( 'clarke-montes', 'Clarke Montes', 'Mountains in the southern plains', - 5.12, 7.05, { also: [ 'Clarke' ] } ),
	charon( 'argo-chasma', 'Argo Chasma', 'A great canyon · 355 km long', 27.8, 80.4, { also: [ 'Argo' ] } ),
	charon( 'mandjet-chasma', 'Mandjet Chasma', 'A canyon 385 km long', 4.8, - 65.6, { also: [ 'Mandjet' ] } ),
	charon( 'caleuche-chasma', 'Caleuche Chasma', 'The deepest canyon, by the north pole', 72.5, - 118.2, { also: [ 'Caleuche' ] } ),
	charon( 'dorothy', 'Dorothy', 'The biggest crater · 260 km', 58.53, 40.58, { also: [ 'Dorothy Gale' ] } ),
	charon( 'neverland-regio', 'Neverland Regio', 'The red north pole', 85.0, 60.0, { also: [ 'Neverland', 'Mordor', 'Mordor Macula', 'North pole' ] } ),
	charon( 'mccaffrey-dorsum', 'McCaffrey Dorsum', 'A ridge 420 km long', 74.28, - 65.11, { also: [ 'McCaffrey' ] } ),
	charon( 'pirx', 'Pirx', 'A 90 km crater', 55.2, - 103.7 ),
	charon( 'nasreddin', 'Nasreddin', 'A 30 km crater', 25.5, - 51.4 ),
];

// What the search finds, besides the spots: the other named craters, the far side and the south pole.
export const CHARON_PLACES = [
	...CHARON_SPOTS,
	charon( 'revati', 'Revati', 'A 40 km crater', 20.7, 35.4 ),
	charon( 'nemo', 'Nemo', 'A 44 km crater', - 15.7, - 45.9 ),
	charon( 'sadko', 'Sadko', 'A 28 km crater', - 16.1, - 28.8 ),
	charon( 'cora', 'Cora', 'A 9 km crater', 17.09, - 8.28 ),
	charon( 'anti-pluto', 'The far side from Pluto', 'Where Pluto never rises', 0, 180, { also: [ 'Anti-Pluto point' ] } ),
	charon( 'south-pole', 'The south pole', 'Never seen: in winter\'s night in 2015', - 89.9, 0 ),
];
