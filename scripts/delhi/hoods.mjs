// What each part of Delhi is built of: for all the buildings nothing else is known of. `look` is as a part of regions.js's,
// for what differs from the city as a whole; the first ring a building is in counts. `typical` is how high a building stands
// there where the open map doesn't say, which is nearly everywhere. Corners are [ latitude, longitude ].
// CITY_LOOKS=delhi node scripts/make-looks.mjs puts these in the game's file.

const WHITE = [ '#f3f0e8', '#efeadf', '#f6f4ee' ];
const SAND = [ '#d9b08c', '#e6cfa8', '#c98d6e', '#ead9bc', '#d6c3a4', '#cfa58a' ];
const PALE = [ '#f0e6d0', '#e8dcc4', '#efe9dc', '#e3d3b8', '#ded6c6', '#f2ede2', '#e6cbb0', '#d9c4a8' ];
const old = { shops: true, homes: false, mid: [ 'haveli', 'india_flats' ], low: [ 'haveli', 'india_flats', 'haveli', 'india_flats' ], shop: [ 'haveli', 'india_flats' ], house: [ 'haveli', 'india_flats' ], paint: { haveli: SAND } };
const bungalows = { homes: false, mid: [ 'concrete_office' ], low: [ 'cp_white' ], shop: [ 'cp_white' ], house: [ 'cp_white' ], paint: { cp_white: WHITE } };

export default [
	// The three rings of Connaught Place, and the offices that look over them.
	{ name: 'Connaught Place', ring: [ [ 28.6362, 77.2192 ], [ 28.6354, 77.2219 ], [ 28.6331, 77.2231 ], [ 28.6306, 77.2222 ], [ 28.6294, 77.2196 ], [ 28.6303, 77.2168 ], [ 28.6326, 77.2155 ], [ 28.6352, 77.2165 ] ], look: { shops: true, homes: false, typical: 10.5, mid: [ 'cp_white' ], low: [ 'cp_white' ], shop: [ 'cp_white' ], house: [ 'cp_white' ], paint: { cp_white: WHITE } } },
	{ name: 'Barakhamba Road and Janpath', ring: [ [ 28.6385, 77.2130 ], [ 28.6370, 77.2330 ], [ 28.6240, 77.2360 ], [ 28.6230, 77.2150 ] ], look: { homes: false, typical: 24, mid: [ 'concrete_office', 'glass_banded', 'concrete_office' ], low: [ 'concrete_office', 'cp_white', 'india_flats' ] } },
	// Shahjahanabad: a shop to every door, stone balconies over them.
	// (What's in front of the Red Fort's gate and behind it: ticket halls and old barracks, all low.)
	{ name: 'The Red Fort', ring: [ [ 28.6615, 77.2372 ], [ 28.6615, 77.2445 ], [ 28.6525, 77.2445 ], [ 28.6525, 77.2372 ] ], look: { homes: false, shops: false, typical: 4.6, mid: [ 'haveli' ], low: [ 'haveli' ], shop: [ 'haveli' ], house: [ 'haveli' ], paint: { haveli: [ '#c98d6e', '#e2c9a4', '#b8755a' ] } } },
	{ name: 'Chandni Chowk', ring: [ [ 28.6640, 77.2150 ], [ 28.6640, 77.2370 ], [ 28.6530, 77.2380 ], [ 28.6530, 77.2130 ] ], look: { ...old, typical: 12 } },
	{ name: 'Jama Masjid, Chawri Bazar and Daryaganj', ring: [ [ 28.6530, 77.2130 ], [ 28.6530, 77.2430 ], [ 28.6390, 77.2430 ], [ 28.6410, 77.2200 ] ], look: { ...old, typical: 11.5 } },
	{ name: 'Paharganj and Sadar Bazar', ring: [ [ 28.6640, 77.2000 ], [ 28.6640, 77.2150 ], [ 28.6410, 77.2190 ], [ 28.6385, 77.2060 ] ], look: { shops: true, homes: false, typical: 12.5 } },
	{ name: 'Karol Bagh', ring: [ [ 28.6640, 77.1800 ], [ 28.6640, 77.2000 ], [ 28.6400, 77.2060 ], [ 28.6400, 77.1800 ] ], look: { shops: true, homes: false, typical: 13 } },
	// New Delhi: white bungalows deep in their gardens.
	{ name: 'Lutyens\' bungalows', ring: [ [ 28.6240, 77.1980 ], [ 28.6240, 77.2360 ], [ 28.6080, 77.2420 ], [ 28.5930, 77.2350 ], [ 28.5900, 77.2050 ], [ 28.6050, 77.1880 ] ], look: { ...bungalows, typical: 5.5 } },
	{ name: 'Chanakyapuri', ring: [ [ 28.6100, 77.1700 ], [ 28.6050, 77.1880 ], [ 28.5900, 77.2050 ], [ 28.5780, 77.2000 ], [ 28.5820, 77.1720 ] ], look: { ...bungalows, typical: 8, low: [ 'cp_white', 'concrete_office' ] } },
	{ name: 'Nehru Place', ring: [ [ 28.5520, 77.2480 ], [ 28.5520, 77.2560 ], [ 28.5450, 77.2560 ], [ 28.5450, 77.2480 ] ], look: { homes: false, typical: 24, mid: [ 'concrete_office', 'glass_banded' ], low: [ 'concrete_office' ] } },
	// South: flats of four floors, one to a floor.
	{ name: 'South Delhi', ring: [ [ 28.5930, 77.1950 ], [ 28.5930, 77.2700 ], [ 28.5150, 77.2700 ], [ 28.5150, 77.1800 ] ], look: { typical: 12, paint: { india_flats: PALE } } },
];
