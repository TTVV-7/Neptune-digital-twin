// What each part of Shanghai is built of: for all the buildings nothing else is known of. `look` is as a part of regions.js's,
// for what differs from the city as a whole; the first ring a building is in counts. `typical` is how high a building stands
// there where the open map doesn't say, which is nearly everywhere. Corners are [ latitude, longitude ].
// CITY_LOOKS=shanghai node scripts/make-looks.mjs puts these in the game's file.

const STONE = [ '#d6cbb6', '#c9bda6', '#dfd5c1', '#b9ae9a', '#cfc0a4' ];
const GREY = [ '#8d8f8e', '#9a9a96', '#7f8385', '#a39d92' ], BOTH = [ ...GREY, '#a4644e', '#96624f', '#b07a62' ];
const TILES = [ '#8a4a38', '#7e4a3c', '#94553f', '#6a6664' ];
const lanes = { low: [ 'lilong', 'lilong', 'china_flats' ], shop: [ 'lilong' ], house: [ 'lilong' ], brick: [ 'lilong' ], paint: { lilong: BOTH }, roof: { house: [ 10, 'gabled', 0.62, TILES ], low: [ 7, 'gabled', 0.55, TILES ] } };

export default [
	// The banks and hotels along the river: granite and Portland stone, 1910 to 1937.
	{ name: 'The Bund', ring: [ [ 31.2462, 121.4840 ], [ 31.2440, 121.4885 ], [ 31.2390, 121.4882 ], [ 31.2318, 121.4925 ], [ 31.2290, 121.4925 ], [ 31.2290, 121.4893 ], [ 31.2390, 121.4848 ] ], look: { homes: false, shops: false, typical: 27, towers: [ 'deco', 'portland' ], mid: [ 'portland', 'heritage_stone', 'deco' ], low: [ 'portland', 'heritage_stone' ], shop: [ 'portland' ], house: [ 'portland' ], paint: { portland: STONE, heritage_stone: STONE }, roof: {} } },
	{ name: 'Nanjing Road and the streets behind the Bund', ring: [ [ 31.2462, 121.4700 ], [ 31.2462, 121.4840 ], [ 31.2390, 121.4848 ], [ 31.2290, 121.4893 ], [ 31.2290, 121.4730 ], [ 31.2350, 121.4690 ] ], look: { shops: true, busy: true, typical: 18, towers: [ 'deco', 'glass_fins', 'piers_glass' ], mid: [ 'deco', 'portland', 'china_flats' ], low: [ 'deco', 'lilong', 'heritage_stone', 'china_flats' ], shop: [ 'deco', 'lilong' ], house: [ 'lilong' ], roof: { house: [ 9, 'gabled', 0.6, TILES ] } } },
	// Across the river: the towers of the last thirty years, with their gardens.
	{ name: 'Lujiazui', ring: [ [ 31.2500, 121.4930 ], [ 31.2460, 121.5190 ], [ 31.2290, 121.5160 ], [ 31.2290, 121.5020 ], [ 31.2380, 121.4905 ] ], look: { homes: false, typical: 30, towers: [ 'glass_fins', 'piers_glass', 'glass_blue' ], mid: [ 'glass_blue', 'piers_glass' ], low: [ 'glass_banded', 'concrete_office' ], shop: [ 'glass_banded' ], roof: {} } },
	// The bazaar by the Yu Garden: shops under black tiles, red timber.
	{ name: 'Yu Garden bazaar', ring: [ [ 31.2296, 121.4884 ], [ 31.2294, 121.4936 ], [ 31.2252, 121.4936 ], [ 31.2254, 121.4884 ] ], look: { homes: false, shops: true, busy: true, typical: 12, mid: [ 'hutong' ], low: [ 'hutong' ], shop: [ 'hutong' ], house: [ 'hutong' ], paint: { hutong: [ '#efe9dc', '#e6dfd0', '#b8b4ab' ] }, roof: { house: [ 10, 'hipped', 0.8, [ '#4a4d50', '#525558' ] ], low: [ 10, 'hipped', 0.8, [ '#4a4d50', '#525558' ] ], mid: [ 10, 'hipped', 0.8, [ '#4a4d50' ] ] } } },
	{ name: 'The old town', ring: [ [ 31.2290, 121.4800 ], [ 31.2318, 121.4925 ], [ 31.2220, 121.5010 ], [ 31.2120, 121.4960 ], [ 31.2140, 121.4800 ] ], look: { ...lanes, shops: true, typical: 8, mid: [ 'china_flats', 'lilong' ] } },
	{ name: 'Xintiandi and Huaihai Road', ring: [ [ 31.2290, 121.4690 ], [ 31.2290, 121.4800 ], [ 31.2140, 121.4800 ], [ 31.2150, 121.4650 ], [ 31.2240, 121.4640 ] ], look: { ...lanes, shops: true, busy: true, typical: 9.5, low: [ 'lilong' ], mid: [ 'deco', 'china_flats' ], towers: [ 'glass_fins', 'piers_glass', 'point_tower' ] } },
	// Under the plane trees: villas, garden houses, thirties flats.
	{ name: 'The French Concession', ring: [ [ 31.2255, 121.4330 ], [ 31.2255, 121.4660 ], [ 31.2150, 121.4660 ], [ 31.2030, 121.4680 ], [ 31.1960, 121.4400 ], [ 31.2080, 121.4270 ] ], look: { ...lanes, typical: 10.5, mid: [ 'deco', 'china_flats' ], low: [ 'lilong', 'deco', 'lilong' ], paint: { lilong: [ '#a4644e', '#96624f', '#b07a62', '#9a9a96', '#c9b08c' ], deco: [ '#c9a27e', '#d9c9a6', '#e3d6b8', '#a8715a' ] } } },
	{ name: 'Jing\'an', ring: [ [ 31.2350, 121.4400 ], [ 31.2400, 121.4700 ], [ 31.2290, 121.4700 ], [ 31.2255, 121.4400 ] ], look: { ...lanes, shops: true, typical: 14, mid: [ 'china_flats', 'deco' ], towers: [ 'glass_fins', 'piers_glass', 'slabs' ] } },
	{ name: 'Hongkou and Zhabei\'s lanes', ring: [ [ 31.2700, 121.4600 ], [ 31.2700, 121.5000 ], [ 31.2520, 121.5010 ], [ 31.2462, 121.4860 ], [ 31.2462, 121.4600 ] ], look: { ...lanes, typical: 11 } },
	{ name: 'Tilanqiao', ring: [ [ 31.2650, 121.5000 ], [ 31.2650, 121.5250 ], [ 31.2510, 121.5250 ], [ 31.2510, 121.5010 ] ], look: { ...lanes, typical: 10 } },
	{ name: 'Xujiahui', ring: [ [ 31.2000, 121.4280 ], [ 31.2000, 121.4420 ], [ 31.1880, 121.4420 ], [ 31.1880, 121.4280 ] ], look: { shops: true, busy: true, typical: 20, towers: [ 'glass_fins', 'piers_glass', 'slabs' ] } },
];
