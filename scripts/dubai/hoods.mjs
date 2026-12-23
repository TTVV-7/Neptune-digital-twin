// What each part of Dubai is built of, for all the buildings nothing else is known of (scripts/tokyo/hoods.mjs says how
// these are read). CITY_LOOKS=dubai node scripts/make-looks.mjs puts them in the game's file.

const SAND = [ '#e6d6ba', '#efe6d4', '#dcc7a4', '#d9c3a8', '#e9dcc8', '#cfb797', '#e4c9ae' ];
const OLD = [ '#cdb48e', '#c4a982', '#d8c4a2', '#bfa47e' ];
const villas = { shop: [ 'pale', 'dxb_flats' ], low: [ 'pale' ], mid: [ 'dxb_flats', 'miami_condo' ] };

export default [
	// The old town by the Creek: coral and plaster under wind towers, one or two floors high.
	{ name: 'Al Fahidi', ring: [ [ 25.2650, 55.2985 ], [ 25.2650, 55.3018 ], [ 25.2620, 55.3018 ], [ 25.2620, 55.2985 ] ], look: { homes: false, typical: 5.5, broad: 1.2, low: [ 'pale' ], shop: [ 'pale' ], paint: { pale: OLD } } },
	{ name: 'Al Shindagha and Al Seef', ring: [ [ 25.2705, 55.2890 ], [ 25.2705, 55.2960 ], [ 25.2655, 55.2960 ], [ 25.2650, 55.2890 ] ], look: { homes: false, typical: 5.5, broad: 1.2, low: [ 'pale' ], shop: [ 'pale' ], paint: { pale: OLD } } },
	{ name: 'The souks of Deira', ring: [ [ 25.2740, 55.2945 ], [ 25.2740, 55.3040 ], [ 25.2650, 55.3060 ], [ 25.2645, 55.2985 ] ], look: { shops: true, busy: true, homes: false, typical: 11, broad: 1.2, low: [ 'dxb_flats' ], shop: [ 'dxb_flats' ] } },
	{ name: 'Deira', ring: [ [ 25.2920, 55.3040 ], [ 25.2860, 55.3480 ], [ 25.2560, 55.3380 ], [ 25.2500, 55.3180 ], [ 25.2640, 55.3030 ] ], look: { shops: true, homes: false, typical: 19, broad: 1.2, low: [ 'dxb_flats' ], mid: [ 'dxb_flats' ], shop: [ 'dxb_flats' ], paint: { dxb_flats: [ ...SAND, '#d6d2c8', '#f1ede4' ] } } },
	{ name: 'Bur Dubai, Mankhool and Karama', ring: [ [ 25.2665, 55.2850 ], [ 25.2650, 55.3060 ], [ 25.2350, 55.3130 ], [ 25.2350, 55.2920 ], [ 25.2500, 55.2820 ] ], look: { shops: true, homes: false, typical: 18, broad: 1.25, low: [ 'dxb_flats' ], mid: [ 'dxb_flats', 'dxb_flats', 'miami_condo' ], shop: [ 'dxb_flats' ] } },
	// Glass and pale stone round the tall one; sand-coloured houses with wooden lattices over the lake.
	{ name: 'The Old Town by the Burj', ring: [ [ 25.1955, 55.2745 ], [ 25.1955, 55.2800 ], [ 25.1880, 55.2790 ], [ 25.1885, 55.2735 ] ], look: { homes: false, typical: 20, broad: 1.2, low: [ 'pale', 'dxb_flats' ], mid: [ 'dxb_flats', 'pale' ], towers: [ 'miami_condo' ], paint: { pale: OLD, dxb_flats: OLD, miami_condo: SAND } } },
	{ name: 'Downtown', ring: [ [ 25.2030, 55.2620 ], [ 25.2030, 55.2880 ], [ 25.1850, 55.2880 ], [ 25.1850, 55.2620 ] ], look: { homes: false, typical: 34, broad: 1.4, offices: [ 'glass_blue', 'glass_fins', 'glass_banded' ], towers: [ 'miami_condo', 'miami_condo', 'glass_blue', 'miami_condo' ], mid: [ 'miami_condo', 'glass_banded' ], low: [ 'pale', 'glass_banded' ], paint: { miami_condo: [ '#e2cfae', '#ead9bd', '#d9c29c', '#ece2cf', '#dcc7a4', '#efe6d4' ] } } },
	{ name: 'DIFC and the Trade Centre', ring: [ [ 25.2300, 55.2790 ], [ 25.2300, 55.2920 ], [ 25.2140, 55.2900 ], [ 25.2030, 55.2800 ], [ 25.2080, 55.2700 ] ], look: { homes: false, typical: 40, broad: 1.3, offices: [ 'glass_blue', 'glass_banded', 'glass_dark', 'glass_fins' ], towers: [ 'glass_blue', 'glass_banded', 'miami_condo' ], mid: [ 'glass_banded', 'concrete_office' ], low: [ 'concrete_office', 'pale' ] } },
	{ name: 'Business Bay', ring: [ [ 25.1960, 55.2500 ], [ 25.1880, 55.3000 ], [ 25.1720, 55.3000 ], [ 25.1720, 55.2500 ] ], look: { homes: false, typical: 45, broad: 1.4, towers: [ 'miami_condo', 'glass_blue', 'miami_condo', 'glass_fins' ], mid: [ 'glass_banded', 'miami_condo' ], paint: { miami_condo: [ '#e2cfae', '#ead9bd', '#d9c29c', '#ece2cf', '#dcc7a4', '#efe6d4' ] } } },
	{ name: 'Satwa', ring: [ [ 25.2350, 55.2640 ], [ 25.2350, 55.2850 ], [ 25.2180, 55.2800 ], [ 25.2200, 55.2640 ] ], look: { shops: true, typical: 7.5, broad: 1.4, low: [ 'dxb_flats', 'pale' ], shop: [ 'dxb_flats' ] } },
	// The Marina and across the road from it: white and cream towers of flats on parking floors.
	{ name: 'Dubai Marina and JBR', ring: [ [ 25.0960, 55.1380 ], [ 25.0960, 55.1530 ], [ 25.0780, 55.1470 ], [ 25.0620, 55.1360 ], [ 25.0660, 55.1180 ] ], look: { homes: false, typical: 50, broad: 1.6, towers: [ 'miami_condo', 'miami_condo', 'glass_blue', 'miami_condo', 'miami_condo' ], mid: [ 'miami_condo', 'dxb_flats' ], low: [ 'pale', 'glass_banded' ], paint: { miami_condo: [ '#e2cfae', '#ead9bd', '#d9c29c', '#ece2cf', '#dcc7a4', '#efe6d4' ] } } },
	{ name: 'Jumeirah Lakes Towers', ring: [ [ 25.0830, 55.1420 ], [ 25.0830, 55.1600 ], [ 25.0580, 55.1500 ], [ 25.0600, 55.1340 ] ], look: { homes: false, typical: 60, broad: 1.4, towers: [ 'miami_condo', 'glass_blue', 'miami_condo', 'glass_banded' ], mid: [ 'glass_banded', 'miami_condo' ] } },
	{ name: 'The Palm', ring: [ [ 25.1450, 55.1000 ], [ 25.1450, 55.1550 ], [ 25.1000, 55.1570 ], [ 25.1000, 55.1050 ] ], look: { typical: 8, broad: 1.1, ...villas, mid: [ 'miami_condo' ], towers: [ 'miami_condo', 'glass_blue' ], paint: { miami_condo: [ '#e6d6b8', '#ece0c8', '#dcc8a4' ] } } },
	{ name: 'Al Quoz', ring: [ [ 25.1650, 55.2150 ], [ 25.1500, 55.2500 ], [ 25.1100, 55.2300 ], [ 25.1250, 55.1950 ] ], look: { homes: false, typical: 8, broad: 1.1, low: [ 'industrial', 'pale' ], shop: [ 'pale', 'industrial' ] } },
	// White villas behind their garden walls, all the way down the shore.
	{ name: 'Jumeirah, Umm Suqeim and Al Safa', ring: [ [ 25.2420, 55.2500 ], [ 25.2340, 55.2720 ], [ 25.1650, 55.2350 ], [ 25.1150, 55.1950 ], [ 25.1350, 55.1750 ] ], look: { typical: 7.2, broad: 1, ...villas } },
];
