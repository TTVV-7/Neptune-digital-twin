// What each part of San Diego is built of: for all the buildings there's nothing better to go by for. `look` is as a part of
// regions.js's (regions-north.js), for what differs from the city as a whole; the first ring a building is in counts.
// Corners are [ latitude, longitude ]. CITY_LOOKS=san-diego node scripts/make-looks.mjs puts these in the game's file.

const box = ( south, north, west, east ) => [ [ north, west ], [ north, east ], [ south, east ], [ south, west ] ];
const BRICK = [ '#a4573f', '#96503c', '#b0644a', '#8a4a3a' ], OLD = [ ...BRICK, ...BRICK, '#c9b79c', '#ddd2bd', '#a9b7b4', '#d9b48e', '#b8876a', '#e6dfd0', '#6f7f7a' ], CREAM = [ '#f3ead8', '#efe2c8', '#f6f1e6', '#e9d3b4', '#f0dcc4' ];
const TILED = { house: [ 12, 'hipped', 0.4, [ '#b5654a', '#a85a42', '#c0785a' ] ], low: [ 6, 'skirt', 0.4, [ '#b5654a', '#a85a42' ] ] };
const spanish = { low: [ 'la_spanish', 'stucco_apartments' ], shop: [ 'la_spanish', 'la_strip' ], house: [ 'la_spanish', 'house_stucco' ], roof: TILED, paint: { la_spanish: CREAM, house_stucco: CREAM } };

export default [
	{ name: 'The Gaslamp Quarter', ring: box( 32.7065, 32.7155, - 117.1622, - 117.1575 ), look: { shops: true, homes: false, offices: [ 'loft' ], towers: [ 'balcony_tower' ], mid: [ 'loft', 'chi_school' ], low: [ 'loft' ], shop: [ 'loft' ], brick: [ 'loft' ], stone: [ 'loft' ], works: [ 'loft' ], typical: 9.5, paint: { loft: OLD } } },
	{ name: 'East Village', ring: box( 32.7050, 32.7200, - 117.1575, - 117.1430 ), look: { homes: false, towers: [ 'balcony_tower', 'balcony_tower', 'glass_blue' ], mid: [ 'balcony_tower', 'loft', 'balcony_tower' ], low: [ 'loft', 'industrial', 'stucco_apartments' ], shop: [ 'loft', 'la_strip' ], works: [ 'loft', 'industrial' ], typical: 9 } },
	{ name: 'The Marina and the Columbia district', ring: box( 32.7060, 32.7200, - 117.1740, - 117.1622 ), look: { homes: false, offices: [ 'glass_blue', 'glass_banded', 'granite', 'glass_fins' ], towers: [ 'balcony_tower', 'glass_blue', 'balcony_tower', 'glass_banded' ], mid: [ 'balcony_tower', 'glass_banded' ], low: [ 'stucco_apartments', 'loft' ], shop: [ 'loft', 'la_strip' ], typical: 16 } },
	{ name: 'Cortez Hill and Core', ring: box( 32.7155, 32.7260, - 117.1622, - 117.1530 ), look: { homes: false, offices: [ 'concrete_office', 'glass_banded', 'glass_blue', 'chi_school' ], mid: [ 'concrete_office', 'balcony_tower', 'chi_school' ], low: [ 'chi_school', 'loft', 'stucco_apartments' ], shop: [ 'chi_school', 'loft' ], typical: 13 } },
	{ name: 'Little Italy', ring: box( 32.7200, 32.7320, - 117.1760, - 117.1622 ), look: { mid: [ 'balcony_tower', 'stucco_apartments', 'balcony_tower' ], low: [ 'stucco_apartments', 'la_strip', 'loft' ], shop: [ 'la_strip', 'loft' ], house: [ 'house_siding', 'house_stucco' ], typical: 9 } },
	{ name: 'Old Town', ring: box( 32.7490, 32.7570, - 117.2010, - 117.1900 ), look: { ...spanish, typical: 5.5, shops: true, low: [ 'la_spanish' ], mid: [ 'la_spanish' ] } },
	{ name: 'Hillcrest, North Park and University Heights', ring: box( 32.7400, 32.7630, - 117.1750, - 117.1150 ), look: { low: [ 'la_dingbat', 'stucco_apartments', 'la_spanish' ], shop: [ 'la_strip', 'la_spanish' ], house: [ 'house_siding', 'house_stucco', 'la_spanish' ], typical: 6 } },
	{ name: 'Mission Hills and Kensington', ring: box( 32.7400, 32.7580, - 117.1900, - 117.1700 ), look: { ...spanish, typical: 6.5 } },
	{ name: 'Golden Hill, South Park and Barrio Logan', ring: box( 32.6850, 32.7300, - 117.1530, - 117.1150 ), look: { house: [ 'house_siding', 'house_stucco', 'house_siding' ], low: [ 'stucco_apartments', 'la_dingbat' ], shop: [ 'la_strip' ], works: [ 'industrial' ], typical: 5.5 } },
	{ name: 'Coronado', ring: box( 32.6650, 32.7050, - 117.1990, - 117.1570 ), look: { ...spanish, house: [ 'house_stucco', 'house_siding', 'la_spanish' ], low: [ 'stucco_apartments', 'la_spanish' ], typical: 7 } },
	{ name: 'Point Loma and Ocean Beach', ring: box( 32.6650, 32.7560, - 117.2600, - 117.2100 ), look: { house: [ 'house_stucco', 'la_spanish', 'house_siding' ], low: [ 'la_dingbat', 'stucco_apartments' ], shop: [ 'la_strip' ], typical: 6, paint: { house_stucco: CREAM } } },
];
