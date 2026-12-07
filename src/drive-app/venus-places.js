// Where to drive on Venus (body.js, worlds.js): its start spots on the globe's panel, and the named
// places its search finds (no map service knows Venus, so they're all here). Each is a place as
// places.js has them, with world: 'venus'. Latitudes are planetocentric, north positive, and
// longitudes east positive, -180 to 180 (the Gazetteer gives Venus's 0 to 360 east, so 303° E is -57
// here); features by their middles as the USGS's Gazetteer of Planetary Nomenclature has them, the
// landers where NASA's catalogue (NSSDCA) puts them, and the highest and lowest places where they are
// in the grid the ground is built from (scripts/make-venus.mjs, from Magellan's altimetry). Ids all
// start "venus-". Nearly every name on Venus is a woman's: Maxwell Montes, Alpha Regio and Beta Regio
// are the only exceptions.

import { VENUS } from './worlds.js';

const venus = ( id, name, region, lat, lon, extra = {} ) => ( { id: `venus-${ id }`, name, region, lat, lon, world: VENUS, ...extra } );

// The panel's dozen: the highest mountains, the great volcanoes, a high plateau, the biggest corona
// and crater, the lowest trough, the longest channel, pancake domes and the Venera landers' sites.
export const VENUS_SPOTS = [
	venus( 'maxwell-montes', 'Maxwell Montes', 'The highest mountains on Venus · 11 km', 65.20, 3.30, { also: [ 'Maxwell' ] } ),
	venus( 'maat-mons', 'Maat Mons', 'The highest volcano on Venus', 0.50, - 165.40 ),
	venus( 'sapas-mons', 'Sapas Mons', 'A volcano 400 km across', 8.50, - 171.70 ),
	venus( 'lakshmi-planum', 'Lakshmi Planum', 'A high plateau ringed by mountains', 68.60, - 20.70, { also: [ 'Lakshmi' ] } ),
	venus( 'cleopatra', 'Cleopatra', 'A 105 km crater on Maxwell\'s slope', 65.80, 7.10 ),
	venus( 'artemis-corona', 'Artemis Corona', 'The biggest corona · 2,600 km', - 35.00, 135.00, { also: [ 'Artemis' ] } ),
	venus( 'diana-chasma', 'Diana Chasma', 'A deep rift, often named Venus\'s lowest', - 14.80, 154.80, { also: [ 'Diana' ] } ),
	venus( 'baltis-vallis', 'Baltis Vallis', 'The longest channel known · ~6,800 km', 37.30, 161.40, { also: [ 'Baltis' ] } ),
	venus( 'mead', 'Mead', 'The biggest crater on Venus · 270 km', 12.50, 57.20 ),
	venus( 'seoritsu-farra', 'Seoritsu Farra', 'Pancake domes · flat lava domes', - 30.00, 11.00, { also: [ 'Pancake domes' ] } ),
	venus( 'venera-13', 'Venera 13 landing site', 'Venera 13, 1982 · the first colour photos', - 7.50, - 57.00, { also: [ 'Venera 13' ] } ),
	venus( 'venera-9', 'Venera 9 landing site', 'Venera 9, 1975 · the first photo from another planet', 31.01, - 68.36, { also: [ 'Venera 9' ] } ),
];

// What the search finds, besides the spots: highlands, mountains, volcanoes, coronae, rifts, plains,
// craters, the other landers and the highest and lowest places.
export const VENUS_PLACES = [
	...VENUS_SPOTS,
	venus( 'highest', 'Venus\'s highest point', 'The highest place on Venus, 10.6 km up', 64.81, 0.81, { also: [ 'Highest point' ] } ),
	venus( 'lowest', 'Venus\'s lowest ground', 'The lowest in Magellan\'s map, 3 km down', 11.44, - 161.56, { also: [ 'Lowest point' ] } ),
	venus( 'ishtar-terra', 'Ishtar Terra', 'A northern highland the size of Australia', 70.40, 27.50, { also: [ 'Ishtar' ] } ),
	venus( 'aphrodite-terra', 'Aphrodite Terra', 'The great highland along the equator', - 5.80, 104.80, { also: [ 'Aphrodite' ] } ),
	venus( 'lada-terra', 'Lada Terra', 'A southern highland', - 62.50, 20.00 ),
	venus( 'ovda-regio', 'Ovda Regio', 'Folded highlands, 5,280 km across', - 2.80, 85.60 ),
	venus( 'thetis-regio', 'Thetis Regio', 'Highlands in Aphrodite', - 11.40, 129.90 ),
	venus( 'beta-regio', 'Beta Regio', 'A great volcanic rise', 25.30, - 77.20 ),
	venus( 'atla-regio', 'Atla Regio', 'A volcanic rise where rifts meet', 9.20, - 159.90 ),
	venus( 'alpha-regio', 'Alpha Regio', 'Folded highlands, 1,900 km across', - 25.50, 0.30 ),
	venus( 'phoebe-regio', 'Phoebe Regio', 'Highlands 2,850 km across', - 6.00, - 77.20 ),
	venus( 'eistla-regio', 'Eistla Regio', 'A rise of great volcanoes', 10.50, 21.50 ),
	venus( 'tellus-tessera', 'Tellus Tessera', 'Crumpled highlands', 42.60, 76.80 ),
	venus( 'fortuna-tessera', 'Fortuna Tessera', 'Crumpled highlands east of Maxwell', 69.90, 45.10 ),
	venus( 'akna-montes', 'Akna Montes', 'Mountains on Lakshmi\'s west', 68.90, - 41.80 ),
	venus( 'freyja-montes', 'Freyja Montes', 'Mountains on Lakshmi\'s north', 74.10, - 26.20 ),
	venus( 'danu-montes', 'Danu Montes', 'Mountains on Lakshmi\'s south', 58.50, - 26.00 ),
	venus( 'rhea-mons', 'Rhea Mons', 'A volcano in Beta Regio', 32.40, - 77.80 ),
	venus( 'theia-mons', 'Theia Mons', 'A volcano in Beta Regio', 22.70, - 79.00 ),
	venus( 'ozza-mons', 'Ozza Mons', 'A volcano 500 km across', 4.50, - 159.00 ),
	venus( 'gula-mons', 'Gula Mons', 'A volcano in Eistla Regio', 21.90, - 0.90 ),
	venus( 'sif-mons', 'Sif Mons', 'A volcano in Eistla Regio', 22.00, - 7.60 ),
	venus( 'idunn-mons', 'Idunn Mons', 'A volcano 250 km across', - 46.50, - 145.50 ),
	venus( 'sacajawea-patera', 'Sacajawea Patera', 'A caldera on Lakshmi', 64.30, - 24.60 ),
	venus( 'colette-patera', 'Colette Patera', 'A caldera on Lakshmi', 66.30, - 37.20 ),
	venus( 'sappho-patera', 'Sappho Patera', 'A caldera 225 km across', 14.10, 16.50 ),
	venus( 'eve-corona', 'Eve Corona', 'A corona 330 km across', - 32.00, - 0.20 ),
	venus( 'heng-o-corona', 'Heng-o Corona', 'A corona 1,060 km across', 2.00, - 5.00 ),
	venus( 'pavlova-corona', 'Pavlova Corona', 'A corona 440 km across', 14.50, 40.00 ),
	venus( 'quetzalpetlatl-corona', 'Quetzalpetlatl Corona', 'A southern corona, 780 km across', - 68.00, - 3.00 ),
	venus( 'artemis-chasma', 'Artemis Chasma', 'The rift round Artemis Corona', - 41.20, 138.50 ),
	venus( 'dali-chasma', 'Dali Chasma', 'A rift 2,000 km long', - 17.60, 167.00 ),
	venus( 'ganis-chasma', 'Ganis Chasma', 'A rift in Atla Regio', 18.00, - 171.00 ),
	venus( 'devana-chasma', 'Devana Chasma', 'A rift through Beta Regio', 22.00, - 76.50 ),
	venus( 'hecate-chasma', 'Hecate Chasma', 'A rift 3,100 km long', 18.20, - 105.70 ),
	venus( 'guinevere-planitia', 'Guinevere Planitia', 'Plains 7,500 km across', 21.90, - 35.00, { also: [ 'Guinevere' ] } ),
	venus( 'sedna-planitia', 'Sedna Planitia', 'Northern plains', 42.70, - 19.30 ),
	venus( 'lavinia-planitia', 'Lavinia Planitia', 'Southern plains', - 47.30, - 12.50 ),
	venus( 'aino-planitia', 'Aino Planitia', 'Southern plains', - 40.50, 94.50 ),
	venus( 'atalanta-planitia', 'Atalanta Planitia', 'Low northern plains', 45.60, 165.80 ),
	venus( 'isabella', 'Isabella', 'A crater 175 km across', - 29.80, - 155.80 ),
	venus( 'golubkina', 'Golubkina', 'A crater 28 km across', 60.30, - 73.50 ),
	venus( 'aurelia', 'Aurelia', 'A crater 31 km across', 20.30, - 28.20 ),
	venus( 'stanton', 'Stanton', 'A crater 107 km across', - 23.30, - 160.70 ),
	venus( 'venera-10', 'Venera 10 landing site', 'Venera 10, 1975', 15.42, - 68.49, { also: [ 'Venera 10' ] } ),
	venus( 'venera-14', 'Venera 14 landing site', 'Venera 14, 1982', - 13.25, - 50.00, { also: [ 'Venera 14' ] } ),
	venus( 'pioneer-large-probe', 'Pioneer Venus Large Probe', 'Where NASA\'s probe came down, 1978', 4.40, - 56.00 ),
	venus( 'pioneer-north-probe', 'Pioneer Venus North Probe', 'Where NASA\'s probe came down, 1978', 59.30, 4.80 ),
];
