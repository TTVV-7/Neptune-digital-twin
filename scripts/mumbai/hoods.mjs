// What each part of Mumbai is built of: for all the buildings nothing else is known of. `look` is as a part of regions.js's,
// for what differs from the city as a whole; the first ring a building is in counts. `typical` is how high a building stands
// there where the open map doesn't say, which is nearly everywhere. Corners are [ latitude, longitude ].
// CITY_LOOKS=mumbai node scripts/make-looks.mjs puts these in the game's file.

const DECO = [ '#f3e6c8', '#f6efe0', '#ecd3b4', '#dbe4dc', '#f1dcc0', '#e6ddc8', '#f5e9d6', '#d6dfe2' ];
const STONE = [ '#c9b48c', '#b8a582', '#d6c6a4', '#a99a80', '#b59a78', '#cdb794' ];
const WORN = [ '#e2cfa6', '#d9b795', '#c9d1c0', '#d8a98f', '#b9c9cc', '#e4d8c0', '#cfae9c', '#d3bd84', '#c4b6a2', '#b2c0b4' ];
const stone = { mid: [ 'bombay_stone', 'bombay_stone', 'concrete_office' ], low: [ 'bombay_stone' ], shop: [ 'bombay_stone' ], house: [ 'bombay_stone' ], paint: { bombay_stone: STONE } };
const deco = { mid: [ 'south_beach' ], low: [ 'south_beach' ], shop: [ 'south_beach' ], house: [ 'south_beach' ], homes: false, paint: { south_beach: DECO } };

export default [
	// The English city: arcades of brown and yellow stone.
	{ name: 'Fort and Ballard Estate', ring: [ [ 18.9430, 72.8310 ], [ 18.9430, 72.8440 ], [ 18.9250, 72.8370 ], [ 18.9250, 72.8300 ] ], look: { ...stone, homes: false, shops: true, typical: 17 } },
	{ name: 'Colaba and Apollo Bunder', ring: [ [ 18.9265, 72.8290 ], [ 18.9250, 72.8370 ], [ 18.9130, 72.8330 ], [ 18.9130, 72.8230 ] ], look: { mid: [ 'bombay_stone', 'india_flats' ], low: [ 'bombay_stone', 'india_flats', 'bombay_stone' ], shop: [ 'bombay_stone' ], house: [ 'india_flats' ], shops: true, typical: 16 } },
	// The thirties: the sea front's flats, all of a height, rounded at their corners, and the two rows of them behind the Oval.
	{ name: 'Marine Drive', ring: [ [ 18.9545, 72.8130 ], [ 18.9545, 72.8190 ], [ 18.9400, 72.8265 ], [ 18.9310, 72.8262 ], [ 18.9300, 72.8210 ], [ 18.9430, 72.8215 ] ], look: { ...deco, typical: 19 } },
	{ name: 'Oval Maidan and Churchgate', ring: [ [ 18.9400, 72.8255 ], [ 18.9400, 72.8300 ], [ 18.9255, 72.8290 ], [ 18.9255, 72.8250 ] ], look: { ...deco, typical: 19 } },
	{ name: 'Nariman Point and Cuffe Parade', ring: [ [ 18.9310, 72.8180 ], [ 18.9300, 72.8250 ], [ 18.9080, 72.8245 ], [ 18.9080, 72.8130 ] ], look: { homes: false, typical: 34, mid: [ 'concrete_office', 'slabs', 'tower_white', 'concrete_office' ], low: [ 'concrete_office', 'india_flats' ] } },
	// The bazaars.
	{ name: 'Kalbadevi and Crawford Market', ring: [ [ 18.9600, 72.8210 ], [ 18.9600, 72.8400 ], [ 18.9430, 72.8400 ], [ 18.9410, 72.8265 ], [ 18.9500, 72.8230 ] ], look: { shops: true, homes: false, typical: 17, mid: [ 'india_flats' ], paint: { india_flats: WORN } } },
	{ name: 'Mohammed Ali Road and Mazgaon', ring: [ [ 18.9760, 72.8250 ], [ 18.9760, 72.8480 ], [ 18.9430, 72.8480 ], [ 18.9600, 72.8210 ] ], look: { shops: true, homes: false, typical: 18, paint: { india_flats: WORN } } },
	{ name: 'Girgaon and Grant Road', ring: [ [ 18.9720, 72.8120 ], [ 18.9720, 72.8260 ], [ 18.9500, 72.8230 ], [ 18.9545, 72.8160 ] ], look: { shops: true, typical: 16, paint: { india_flats: WORN } } },
	// The hills: white towers in the trees.
	{ name: 'Malabar Hill, Cumballa Hill and Breach Candy', ring: [ [ 18.9790, 72.8030 ], [ 18.9760, 72.8130 ], [ 18.9545, 72.8130 ], [ 18.9380, 72.7980 ], [ 18.9480, 72.7920 ] ], look: { typical: 25, towers: [ 'tower_white', 'slabs', 'tower_white' ], mid: [ 'tower_white', 'india_flats', 'slabs' ], paint: { tower_white: [ '#f3f0e8', '#ece6da', '#e6ddcc', '#e9e9e6' ] } } },
	// The mills and what stands in their place.
	{ name: 'Lower Parel and Worli', ring: [ [ 19.0190, 72.8080 ], [ 19.0150, 72.8390 ], [ 18.9850, 72.8360 ], [ 18.9850, 72.8110 ] ], look: { typical: 19, offices: [ 'glass_fins', 'glass_blue', 'glass_banded' ], towers: [ 'glass_fins', 'tower_white', 'glass_blue', 'tower_white' ], works: [ 'industrial', 'rough_brick' ] } },
	{ name: 'Byculla', ring: [ [ 18.9880, 72.8230 ], [ 18.9880, 72.8480 ], [ 18.9760, 72.8480 ], [ 18.9720, 72.8210 ] ], look: { typical: 15, shops: true, paint: { india_flats: WORN } } },
	{ name: 'Dadar, Matunga and Shivaji Park', ring: [ [ 19.0350, 72.8330 ], [ 19.0350, 72.8620 ], [ 19.0060, 72.8560 ], [ 19.0150, 72.8330 ] ], look: { typical: 14, mid: [ 'india_flats', 'tower_white' ], low: [ 'india_flats', 'south_beach', 'india_flats' ], paint: { south_beach: DECO } } },
	{ name: 'Dharavi', ring: [ [ 19.0520, 72.8420 ], [ 19.0480, 72.8620 ], [ 19.0350, 72.8620 ], [ 19.0350, 72.8420 ] ], look: { typical: 6.5, shops: true, low: [ 'india_flats', 'rough_brick', 'india_flats' ], house: [ 'india_flats', 'rough_brick' ], paint: { india_flats: WORN } } },
];
