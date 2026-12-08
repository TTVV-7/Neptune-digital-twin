// Where to drive on Pluto (body.js, worlds.js): its start spots on the globe's panel, and the named
// places its search finds (no map service knows Pluto, so they're all here). Each is a place as
// places.js has them, with world: 'pluto'. Latitudes are planetocentric, north positive, and
// longitudes east positive, -180 to 180 (the Gazetteer gives Pluto's 0 to 360 east, so 233.09° E is
// -126.91 here), north as New Horizons's maps have it (the pole its spin turns round by the right
// hand); features by their middles as the USGS's Gazetteer of Planetary Nomenclature has them, their
// sizes its. The point under Charon and the poles are described, not named. Ids all start "pluto-".
//
// New Horizons saw one side of Pluto well as it flew past in 2015 (the heart's side), the rest from
// farther off, and south of about 35° S nothing at all (it was in winter's night). Every named place
// is on the side it saw; scripts/make-pluto.mjs fills the rest in smoothly.

import { PLUTO } from './worlds.js';

const pluto = ( id, name, region, lat, lon, extra = {} ) => ( { id: `pluto-${ id }`, name, region, lat, lon, world: PLUTO, ...extra } );

// The panel's dozen: the heart's ice plain and the heart itself, the mountains of ice on its edge and
// the great mountain with a hole in its top, the bladed ridges and the dark "whale", a crater, the
// north pole's region, the troughs, and the point where Charon hangs overhead.
export const PLUTO_SPOTS = [
	pluto( 'sputnik-planitia', 'Sputnik Planitia', 'The heart\'s plain of nitrogen ice', 19.51, 178.69, { also: [ 'Sputnik', 'The heart' ] } ),
	pluto( 'tombaugh-regio', 'Tombaugh Regio', 'Pluto\'s bright heart · 2,300 km across', 7.62, - 176.78, { also: [ 'Tombaugh', 'Heart' ] } ),
	pluto( 'wright-mons', 'Wright Mons', 'A mountain with a deep pit in its top', - 21.36, 173.24, { also: [ 'Wright' ] } ),
	pluto( 'tenzing-montes', 'Tenzing Montes', 'Mountains of water ice', - 15.61, 177.38, { also: [ 'Tenzing', 'Norgay Montes' ] } ),
	pluto( 'hillary-montes', 'Hillary Montes', 'Mountains of ice on the heart\'s edge', 3.26, 169.58, { also: [ 'Hillary' ] } ),
	pluto( 'al-idrisi-montes', 'Al-Idrisi Montes', 'Jumbled blocks of ice', 33.99, 156.01, { also: [ 'Al-Idrisi', 'Al Idrisi' ] } ),
	pluto( 'tartarus-dorsa', 'Tartarus Dorsa', 'Ridges of bladed methane ice', 8.5, - 126.91, { also: [ 'Tartarus', 'Bladed terrain' ] } ),
	pluto( 'belton-regio', 'Belton Regio', 'The long dark "whale", once called Cthulhu', - 9.21, 91.42, { also: [ 'Belton', 'Cthulhu', 'Cthulhu Macula', 'The whale' ] } ),
	pluto( 'burney', 'Burney', 'A 300 km crater', 45.68, 133.79 ),
	pluto( 'virgil-fossae', 'Virgil Fossae', 'Long troughs west of the heart', 5.23, 122.76, { also: [ 'Virgil' ] } ),
	pluto( 'lowell-regio', 'Lowell Regio', 'Pluto\'s north polar region', 86.0, - 22.0, { also: [ 'Lowell', 'North pole' ] } ),
	pluto( 'sub-charon', 'Under Charon', 'Charon overhead, for good', 0, 0, { also: [ 'Sub-Charon point', 'Charon overhead' ] } ),
];

// What the search finds, besides the spots: the rest of the named places, and the poles.
export const PLUTO_PLACES = [
	...PLUTO_SPOTS,
	pluto( 'piccard-mons', 'Piccard Mons', 'A great mountain with a pit in its top', - 35.26, 176.79, { also: [ 'Piccard' ] } ),
	pluto( 'tabei-montes', 'Tabei Montes', 'Mountains by the heart', - 11.73, 164.33, { also: [ 'Tabei' ] } ),
	pluto( 'pigafetta-montes', 'Pigafetta Montes', 'Mountains west of the heart', - 6.83, 146.44, { also: [ 'Pigafetta' ] } ),
	pluto( 'elcano-montes', 'Elcano Montes', 'Mountains south-west of the heart', - 26.04, 143.7, { also: [ 'Elcano' ] } ),
	pluto( 'baret-montes', 'Baret Montes', 'Mountains on the heart\'s west edge', 14.6, 157.8, { also: [ 'Baret' ] } ),
	pluto( 'zheng-he-montes', 'Zheng He Montes', 'Blocks of ice on the heart\'s edge', 19.01, 160.57, { also: [ 'Zheng He' ] } ),
	pluto( 'coleman-mons', 'Coleman Mons', 'A lone mountain in the south', - 24.17, 167.98, { also: [ 'Coleman' ] } ),
	pluto( 'hyecho-palus', 'Hyecho Palus', 'A plain by Wright Mons', - 17.43, 167.44, { also: [ 'Hyecho' ] } ),
	pluto( 'rosetta-planitia', 'Rosetta Planitia', 'A plain south-west of the heart', - 22.31, 157.22, { also: [ 'Rosetta' ] } ),
	pluto( 'ranger-planitia', 'Ranger Planitia', 'A plain in the west', 20.89, 127.91, { also: [ 'Ranger' ] } ),
	pluto( 'lunokhod-planitia', 'Lunokhod Planitia', 'A plain in the north-west', 30.75, 109.57, { also: [ 'Lunokhod' ] } ),
	pluto( 'elliot', 'Elliot', 'A 96 km crater', 12.04, 138.86 ),
	pluto( 'edgeworth', 'Edgeworth', 'A 150 km crater', 6.86, 109.42 ),
	pluto( 'oort', 'Oort', 'A 120 km crater', 7.86, 92.05 ),
	pluto( 'zagar', 'Zagar', 'A 93 km crater', - 5.74, 155.23 ),
	pluto( 'giclas', 'Giclas', 'A 49 km crater', 39.79, - 158.18 ),
	pluto( 'kiladze', 'Kiladze', 'A 44 km crater', 28.39, - 147.08 ),
	pluto( 'bower', 'Bower', 'A 72 km crater', 45.36, - 126.61 ),
	pluto( 'kowal', 'Kowal', 'A 66 km crater', 49.48, - 142.13 ),
	pluto( 'simonelli', 'Simonelli', 'A 290 km crater', 12.79, - 45.24 ),
	pluto( 'sleipnir-fossa', 'Sleipnir Fossa', 'A long trough in the east', 23.7, - 125.49, { also: [ 'Sleipnir' ] } ),
	pluto( 'piri-rupes', 'Piri Rupes', 'A long cliff in the west', 27.13, 108.9, { also: [ 'Piri' ] } ),
	pluto( 'hekla-cavus', 'Hekla Cavus', 'A deep pit by the heart', 6.86, 154.66, { also: [ 'Hekla' ] } ),
	pluto( 'alcyonia-lacus', 'Alcyonia Lacus', 'A frozen lake of nitrogen', 36.44, 151.95, { also: [ 'Alcyonia' ] } ),
	pluto( 'hunahpu-valles', 'Hunahpu Valles', 'Valleys in the north', 49.09, 154.41, { also: [ 'Hunahpu' ] } ),
	pluto( 'voyager-terra', 'Voyager Terra', 'Uplands in the north', 60.08, 153.52, { also: [ 'Voyager' ] } ),
	pluto( 'pioneer-terra', 'Pioneer Terra', 'Pitted uplands in the north', 56.58, - 167.6, { also: [ 'Pioneer' ] } ),
	pluto( 'hayabusa-terra', 'Hayabusa Terra', 'Uplands in the north-east', 46.07, - 130.12, { also: [ 'Hayabusa' ] } ),
	pluto( 'viking-terra', 'Viking Terra', 'Uplands west of the heart', 12.34, 150.97, { also: [ 'Viking' ] } ),
	pluto( 'vega-terra', 'Vega Terra', 'Uplands in the north-west', 33.96, 85.49, { also: [ 'Vega' ] } ),
	pluto( 'safronov-regio', 'Safronov Regio', 'Dark ground east of the heart', - 13.36, - 150.51, { also: [ 'Safronov' ] } ),
	pluto( 'harrington-regio', 'Harrington Regio', 'Dark ground in the south-west', - 7.05, - 77.46, { also: [ 'Harrington' ] } ),
	pluto( 'anti-charon', 'The far side from Charon', 'Where Charon never rises', 0, 180, { also: [ 'Anti-Charon point' ] } ),
	pluto( 'north-pole', 'The north pole', 'Pluto\'s north pole', 89.9, 0 ),
	pluto( 'south-pole', 'The south pole', 'Never seen: in winter\'s night in 2015', - 89.9, 0 ),
];
