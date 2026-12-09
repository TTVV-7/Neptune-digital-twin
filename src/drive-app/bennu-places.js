// Where to drive on Bennu (body.js, worlds.js): its start spots on the globe's panel, and the named
// places its search finds (no map service knows Bennu, so they're all here). Each is a place as
// places.js has them, with world: 'bennu'. Latitudes are planetocentric, north positive, and
// longitudes east positive, -180 to 180 (the Gazetteer gives Bennu's 0 to 360 east, so Minokawa's
// 269.1° E is -90.9 here); features by their middles as the USGS's Gazetteer of Planetary Nomenclature
// has them, their sizes its. The IAU names Bennu's craters, boulders (saxa) and regions mostly after
// birds and bird-like beings of myth and legend (Bennu itself is the Egyptian one). Bennu's prime
// meridian runs through Simurgh Saxum. The poles are described, not named.
// Ids all start "bennu-".

import { BENNU } from './worlds.js';

const bennu = ( id, name, region, lat, lon, extra = {} ) => ( { id: `bennu-${ id }`, name, region, lat, lon, world: BENNU, ...extra } );

// The panel's dozen: where OSIRIS-REx took its sample, the biggest boulders and craters, and the
// boulder field of Tlanuwa Regio.
export const BENNU_SPOTS = [
	bennu( 'hokioi', 'Hokioi', 'Where OSIRIS-REx took its sample, in 2020', 55.07, 41.78, { also: [ 'Nightingale', 'Sample site', 'TAG site' ] } ),
	bennu( 'roc-saxum', 'Roc Saxum', 'Bennu\'s biggest boulder · 96 m', - 23.46, 25.36, { also: [ 'Roc' ] } ),
	bennu( 'benben-saxum', 'Benben Saxum', 'The tallest boulder', - 45.86, 127.59, { also: [ 'Benben' ] } ),
	bennu( 'simurgh-saxum', 'Simurgh Saxum', 'The boulder Bennu\'s maps start from', - 25.32, 4.05, { also: [ 'Simurgh', 'Prime meridian' ] } ),
	bennu( 'minokawa', 'Minokawa', 'Bennu\'s biggest crater · 181 m', - 8.79, - 90.9 ),
	bennu( 'tlanuwa-regio', 'Tlanuwa Regio', 'A field of big dark boulders', - 37.86, - 98.3, { also: [ 'Tlanuwa' ] } ),
	bennu( 'huhuk', 'Huhuk', 'A 75 m crater on the equator', - 1.12, 152.3 ),
	bennu( 'bralgah', 'Bralgah', 'A 69 m crater in the south', - 44.36, - 35.01 ),
	bennu( 'alicanto', 'Alicanto', 'A 61 m crater on the equator', - 0.08, 111.93 ),
	bennu( 'thorondor-saxum', 'Thorondor Saxum', 'A 61 m boulder', - 47.94, 45.1, { also: [ 'Thorondor' ] } ),
	bennu( 'gullinkambi-saxum', 'Gullinkambi Saxum', 'A 31 m boulder', 18.53, 17.96, { also: [ 'Gullinkambi' ] } ),
	bennu( 'wuchowsen', 'Wuchowsen', 'A 20 m crater', 11.78, 88.13 ),
];

// What the search finds, besides the spots: the rest of the named boulders and craters, and the poles.
export const BENNU_PLACES = [
	...BENNU_SPOTS,
	bennu( 'huginn-saxum', 'Huginn Saxum', 'A 46 m boulder, beside Muninn', - 29.77, 43.25, { also: [ 'Huginn' ] } ),
	bennu( 'muninn-saxum', 'Muninn Saxum', 'A 28 m boulder, beside Huginn', - 29.34, 48.68, { also: [ 'Muninn' ] } ),
	bennu( 'amihan-saxum', 'Amihan Saxum', 'A 33 m boulder', - 17.96, - 103.49, { also: [ 'Amihan' ] } ),
	bennu( 'boobrie-saxum', 'Boobrie Saxum', 'A 30 m boulder in the north', 48.08, - 145.72, { also: [ 'Boobrie' ] } ),
	bennu( 'dodo-saxum', 'Dodo Saxum', 'A 27 m boulder', - 32.68, 64.42, { also: [ 'Dodo' ] } ),
	bennu( 'odette-saxum', 'Odette Saxum', 'A boulder, beside Odile', - 44.86, - 68.92, { also: [ 'Odette' ] } ),
	bennu( 'odile-saxum', 'Odile Saxum', 'A boulder, beside Odette', - 42.74, - 65.92, { also: [ 'Odile' ] } ),
	bennu( 'gargoyle-saxum', 'Gargoyle Saxum', 'An 18 m boulder', 4.59, 92.48, { also: [ 'Gargoyle' ] } ),
	bennu( 'kongamato-saxum', 'Kongamato Saxum', 'A 19 m boulder', 5.03, 66.31, { also: [ 'Kongamato' ] } ),
	bennu( 'gamayun-saxum', 'Gamayun Saxum', 'A 19 m boulder', 9.86, 105.45, { also: [ 'Gamayun' ] } ),
	bennu( 'ohnivak', 'Ohnivak', 'A 41 m crater', - 4.23, 125.67 ),
	bennu( 'lilitu', 'Lilitu', 'A 28 m crater', - 26.13, 115.36 ),
	bennu( 'pegasus', 'Pegasus', 'A 14 m crater', 23.53, - 30.17 ),
	bennu( 'north-pole', 'The north pole', 'Bennu\'s north pole', 89.9, 0 ),
	bennu( 'south-pole', 'The south pole', 'Bennu\'s south pole', - 89.9, 0 ),
];
