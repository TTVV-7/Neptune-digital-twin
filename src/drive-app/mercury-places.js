// Where to drive on Mercury (body.js, worlds.js): its start spots on the globe's panel, and the named
// places its search finds (no map service knows Mercury, so they're all here). Each is a place as
// places.js has them, with world: 'mercury'. Latitudes are planetocentric, north positive, and
// longitudes east positive, -180 to 180 (the Gazetteer gives Mercury's 0 to 360 east, so 185.85° E is
// -174.15 here); features by their middles as the USGS's Gazetteer of Planetary Nomenclature has them,
// MESSENGER's impact where NASA's last fix put it, and the highest and lowest places where they are
// in the USGS's MESSENGER global DEM (the grid the ground is built from). Ids all start "mercury-".

import { MERCURY } from './worlds.js';

const mercury = ( id, name, region, lat, lon, extra = {} ) => ( { id: `mercury-${ id }`, name, region, lat, lon, world: MERCURY, ...extra } );

// The panel's dozen: the great basin's rim and floor, the long cliffs, bright rays, a peak-ring basin,
// the ice in the polar craters, a crater of hollows, MESSENGER's last stop and a young basin.
export const MERCURY_SPOTS = [
	mercury( 'caloris-montes', 'Caloris Montes', 'Caloris basin\'s rim · the great basin', 31.46, - 174.15, { also: [ 'Caloris rim' ] } ),
	mercury( 'pantheon-fossae', 'Pantheon Fossae', 'Caloris basin\'s floor · "the Spider"', 30.19, 162.83, { also: [ 'The Spider' ] } ),
	mercury( 'enterprise-rupes', 'Enterprise Rupes', 'Mercury\'s biggest cliff', - 36.54, 76.54 ),
	mercury( 'discovery-rupes', 'Discovery Rupes', 'A cliff 410 km long', - 54.70, - 37.24 ),
	mercury( 'beagle-rupes', 'Beagle Rupes', 'A cliff through Sveinsdóttir crater', - 3.22, 100.76 ),
	mercury( 'hokusai', 'Hokusai', 'Bright rays · 114 km across', 57.84, 16.65 ),
	mercury( 'rachmaninoff', 'Rachmaninoff', 'A double-ring basin · 305 km across', 27.66, 57.37 ),
	mercury( 'chao-meng-fu', 'Chao Meng-Fu', 'The south pole · ice in the shadows', - 88.42, - 156.36 ),
	mercury( 'prokofiev', 'Prokofiev', 'Near the north pole · ice in the shadows', 85.77, 62.92 ),
	mercury( 'kertesz', 'Kertész', 'Bright hollows · a crater in Caloris', 27.37, 146.08, { also: [ 'Kertesz' ] } ),
	mercury( 'messenger', 'MESSENGER impact site', 'MESSENGER, 2015 · near Janáček', 54.4398, - 149.8795, { also: [ 'MESSENGER' ] } ),
	mercury( 'raditladi', 'Raditladi', 'A young peak-ring basin · 258 km', 27.15, 119.06 ),
];

// What the search finds, besides the spots: basins, craters, plains, cliffs and the highest and
// lowest places.
export const MERCURY_PLACES = [
	...MERCURY_SPOTS,
	mercury( 'highest', 'Mercury\'s highest point', 'The highest place on Mercury, 4.5 km up', - 2.445, - 9.461, { also: [ 'Highest point' ] } ),
	mercury( 'lowest', 'Rachmaninoff\'s floor', 'The lowest place on Mercury, 5.4 km down', 27.602, 57.039, { also: [ 'Lowest point' ] } ),
	mercury( 'caloris', 'Caloris Planitia', 'The great basin\'s plains, about 1,500 km across', 31.65, 161.98, { also: [ 'Caloris basin', 'Caloris' ] } ),
	mercury( 'apollodorus', 'Apollodorus', 'A 41 km crater at the Spider\'s middle', 30.54, 163.28 ),
	mercury( 'praxiteles', 'Praxiteles', 'A crater 198 km across', 27.11, - 60.28 ),
	mercury( 'janacek', 'Janáček', '47 km across · by MESSENGER\'s impact', 55.72, - 154.85, { also: [ 'Janacek' ] } ),
	mercury( 'degas', 'Degas', 'Bright rays · 54 km across', 37.08, - 127.34 ),
	mercury( 'kuiper', 'Kuiper', 'A crater 62 km across', - 11.34, - 31.32 ),
	mercury( 'borealis', 'Borealis Planitia', 'The great northern plains', 67.30, 32.60 ),
	mercury( 'rembrandt', 'Rembrandt', 'A great basin, 716 km across', - 32.89, 87.87 ),
	mercury( 'beethoven', 'Beethoven', 'A basin 630 km across', - 20.86, - 124.21 ),
	mercury( 'tolstoj', 'Tolstoj', 'A basin 355 km across', - 16.23, - 164.64 ),
	mercury( 'mozart', 'Mozart', 'A basin 241 km across', 7.75, 169.41 ),
	mercury( 'shakespeare', 'Shakespeare', 'A basin 399 km across', 48.10, - 152.25 ),
	mercury( 'sveinsdottir', 'Sveinsdóttir', 'A 213 km crater cut by Beagle Rupes', - 2.83, 100.32, { also: [ 'Sveinsdottir' ] } ),
	mercury( 'stilbon', 'Stilbon Planitia', 'Northern plains, 1,550 km across', 57.54, 150.39 ),
	mercury( 'sobkou', 'Sobkou Planitia', 'Plains 1,128 km across', 39.00, - 128.02 ),
	mercury( 'suisei', 'Suisei Planitia', 'Plains by MESSENGER\'s impact', 60.88, - 147.81 ),
	mercury( 'budh', 'Budh Planitia', 'Plains 816 km across', 19.52, - 150.46 ),
	mercury( 'odin', 'Odin Planitia', 'Plains beside Caloris', 23.60, - 169.86 ),
	mercury( 'carnegie-rupes', 'Carnegie Rupes', 'A cliff 267 km long', 58.52, - 53.25 ),
	mercury( 'victoria-rupes', 'Victoria Rupes', 'A cliff 347 km long', 52.71, - 34.16 ),
	mercury( 'hero-rupes', 'Hero Rupes', 'A southern cliff, 456 km long', - 58.72, - 171.70 ),
	mercury( 'schiaparelli-dorsum', 'Schiaparelli Dorsum', 'A ridge 374 km long', 23.26, - 164.30 ),
	mercury( 'angkor-vallis', 'Angkor Vallis', 'A valley 95 km long', 57.28, 114.04 ),
	mercury( 'kandinsky', 'Kandinsky', 'By the north pole · 60 km across', 87.89, 78.78 ),
	mercury( 'tolkien', 'Tolkien', 'By the north pole · 50 km across', 88.82, 148.92 ),
	mercury( 'goethe', 'Goethe', 'A northern basin, 317 km across', 81.10, - 51.03 ),
	mercury( 'bach', 'Bach', 'A southern basin, 214 km across', - 69.86, - 103.01 ),
	mercury( 'hun-kal', 'Hun Kal', 'A 1.1 km crater · "20" in Mayan', - 0.46, - 20.01 ),
];
