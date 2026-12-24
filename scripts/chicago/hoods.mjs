// What each part of Chicago is built of: for all the buildings nothing else is known of. `look` is as a part of
// regions.js's, for what differs from the city as a whole; the first ring a building is in counts. Corners are
// [ latitude, longitude ]. CITY_LOOKS=chicago node scripts/make-looks.mjs puts these in the game's file.

const box = ( south, north, west, east ) => [ [ north, west ], [ north, east ], [ south, east ], [ south, west ] ];
const RED = [ '#9a4f3c', '#8a4635', '#a85a44', '#7a4032', '#6e3f34', '#a4664c' ], BUFF = [ '#c2a074', '#b98f66', '#cdae84', '#a88a68' ], GREY = [ '#c9c2b2', '#bdb6a8', '#d2cbbb', '#b0aa9e' ];
const TERRA = [ '#e6dfd0', '#ddd4c0', '#ece6d8', '#cfc4ae' ], OLD = [ '#b98f70', '#a86a4e', '#8f5a44', '#cfc4ae', '#ddd4c0' ];
const loop = { shops: true, homes: false, offices: [ 'chi_school', 'mies', 'deco', 'piers_glass', 'chi_school', 'granite', 'glass_blue' ], towers: [ 'chi_school', 'glass_fins', 'prewar', 'mies' ], mid: [ 'chi_school', 'chi_school', 'loft', 'chi_school' ], low: [ 'chi_school', 'loft', 'tenement' ], shop: [ 'chi_school', 'loft' ], brick: [ 'chi_school', 'loft' ], stone: [ 'chi_school' ], paint: { chi_school: [ ...TERRA, ...OLD ] } };
const lofts = { shops: true, homes: false, offices: [ 'glass_banded', 'loft', 'glass_dark' ], towers: [ 'glass_banded', 'glass_fins', 'balcony_tower' ], mid: [ 'loft', 'loft', 'chi_school', 'glass_banded' ], low: [ 'loft', 'loft', 'chi_brick' ], shop: [ 'loft', 'chi_brick' ], works: [ 'loft' ], brick: [ 'loft' ], paint: { loft: [ ...RED, ...RED, ...BUFF, '#ddd2bd' ] } };
const flats = { mid: [ 'loft', 'prewar', 'chi_brick' ], low: [ 'chi_brick', 'chi_greystone', 'chi_brick' ], shop: [ 'chi_brick', 'tenement' ], house: [ 'chi_brick', 'chi_greystone', 'chi_brick' ] };
const street = { ...flats, shops: true, busy: true };

export default [
	// The middle.
	{ name: 'Michigan Avenue before the park', ring: box( 41.8690, 41.8868, - 87.6262, - 87.6240 ), look: { ...loop, offices: [ 'chi_school', 'deco', 'gothic', 'chi_school' ], towers: [ 'chi_school', 'prewar' ], paint: { chi_school: TERRA } } },
	{ name: 'The east Loop', ring: box( 41.8820, 41.8888, - 87.6242, - 87.6120 ), look: { homes: false, offices: [ 'mies', 'glass_blue', 'piers_glass', 'glass_fins' ], towers: [ 'glass_fins', 'glass_banded', 'glass_blue', 'balcony_tower' ], mid: [ 'glass_banded', 'glass_blue' ], low: [ 'glass_banded' ] } },
	{ name: 'Wacker Drive', ring: box( 41.8760, 41.8885, - 87.6390, - 87.6345 ), look: { homes: false, offices: [ 'glass_blue', 'mies', 'granite', 'glass_fins', 'piers_glass' ], towers: [ 'glass_fins', 'glass_blue' ], mid: [ 'glass_banded', 'chi_school', 'granite' ], low: [ 'chi_school' ] } },
	{ name: 'State Street', ring: box( 41.8755, 41.8870, - 87.6292, - 87.6262 ), look: { ...loop, busy: true, paint: { chi_school: TERRA } } },
	{ name: 'The Loop', ring: [ [ 41.8878, - 87.6370 ], [ 41.8885, - 87.6240 ], [ 41.8745, - 87.6240 ], [ 41.8745, - 87.6370 ] ], look: loop },
	{ name: 'Printers Row and the South Loop', ring: box( 41.8570, 41.8745, - 87.6360, - 87.6180 ), look: { ...lofts, towers: [ 'glass_banded', 'balcony_tower', 'glass_fins', 'white_brick' ] } },
	{ name: 'River North', ring: box( 41.8885, 41.8990, - 87.6420, - 87.6262 ), look: { ...lofts, offices: [ 'glass_fins', 'mies', 'loft' ], towers: [ 'glass_fins', 'glass_banded', 'balcony_tower', 'glass_blue', 'tower_white' ] } },
	{ name: 'Streeterville and the Magnificent Mile', ring: box( 41.8880, 41.9008, - 87.6262, - 87.6080 ), look: { shops: true, homes: false, offices: [ 'granite', 'mies', 'piers_glass', 'deco', 'glass_fins' ], towers: [ 'prewar', 'glass_fins', 'mies', 'eggcrate', 'glass_blue', 'granite' ], mid: [ 'chi_school', 'prewar', 'granite', 'glass_banded' ], low: [ 'chi_school', 'granite' ], shop: [ 'chi_school' ], paint: { chi_school: TERRA } } },
	{ name: 'Gold Coast', ring: box( 41.9008, 41.9135, - 87.6330, - 87.6200 ), look: { towers: [ 'prewar', 'white_brick', 'mies', 'eggcrate', 'prewar' ], mid: [ 'prewar', 'chi_greystone' ], low: [ 'chi_greystone', 'chi_greystone', 'chi_brick' ], shop: [ 'chi_greystone' ], house: [ 'chi_greystone', 'chi_greystone', 'chi_brick' ], shops: true } },
	{ name: 'West Loop and Fulton Market', ring: box( 41.8740, 41.8900, - 87.6680, - 87.6390 ), look: { ...lofts, busy: true } },
	// North.
	{ name: 'Old Town', ring: box( 41.9030, 41.9170, - 87.6470, - 87.6330 ), look: { ...street, paint: { chi_brick: [ ...RED, ...RED, ...BUFF ] } } },
	{ name: 'Lincoln Park', ring: box( 41.9135, 41.9330, - 87.6700, - 87.6300 ), look: { ...flats, towers: [ 'prewar', 'white_brick', 'eggcrate', 'prewar' ], low: [ 'chi_greystone', 'chi_brick', 'chi_greystone' ], house: [ 'chi_greystone', 'chi_brick', 'chi_greystone' ] } },
	{ name: 'Wrigleyville and Lakeview', ring: box( 41.9330, 41.9545, - 87.6720, - 87.6360 ), look: { ...street, towers: [ 'prewar', 'white_brick', 'eggcrate' ] } },
	{ name: 'Uptown and Edgewater', ring: box( 41.9545, 42.0230, - 87.6780, - 87.6440 ), look: { ...flats, towers: [ 'prewar', 'white_brick', 'eggcrate', 'mies' ], mid: [ 'prewar', 'chi_school', 'prewar' ], paint: { chi_brick: [ ...RED, ...BUFF, ...BUFF ] } } },
	{ name: 'Wicker Park and Bucktown', ring: box( 41.9000, 41.9230, - 87.6880, - 87.6620 ), look: street },
	{ name: 'Logan Square and Ukrainian Village', ring: box( 41.8900, 41.9400, - 87.7250, - 87.6680 ), look: { ...flats, low: [ 'chi_greystone', 'chi_brick', 'chi_brick' ], house: [ 'chi_greystone', 'chi_brick', 'house_siding' ] } },
	// South and west.
	{ name: 'Pilsen', ring: box( 41.8480, 41.8620, - 87.6800, - 87.6410 ), look: { ...street, paint: { chi_brick: [ ...RED, '#4f7f86', '#c98a4a', '#7a4032', '#b9785a', '#5f7a5a' ] } } },
	{ name: 'Chinatown and Bridgeport', ring: box( 41.8290, 41.8570, - 87.6700, - 87.6290 ), look: { ...flats, low: [ 'chi_brick', 'tenement' ], house: [ 'chi_brick', 'house_siding', 'house_brick' ], works: [ 'loft', 'industrial' ] } },
	{ name: 'University of Chicago', ring: box( 41.7860, 41.7930, - 87.6070, - 87.5930 ), look: { homes: false, offices: [ 'gothic' ], towers: [ 'gothic' ], mid: [ 'gothic' ], low: [ 'gothic' ], shop: [ 'gothic' ], brick: [ 'gothic' ], stone: [ 'gothic' ], paint: { gothic: [ '#c4bcab', '#b9b1a0', '#cdc5b4' ] } } },
	{ name: 'Bronzeville and Hyde Park', ring: box( 41.7790, 41.8570, - 87.6290, - 87.5760 ), look: { towers: [ 'white_brick', 'prewar', 'eggcrate', 'mies' ], mid: [ 'prewar', 'chi_brick' ], low: [ 'chi_greystone', 'chi_brick', 'chi_greystone' ], house: [ 'chi_greystone', 'chi_greystone', 'chi_brick' ], paint: { chi_greystone: GREY } } },
	{ name: 'The near West Side', ring: box( 41.8620, 41.8900, - 87.7000, - 87.6400 ), look: { ...flats, offices: [ 'concrete_office', 'glass_banded' ], low: [ 'chi_greystone', 'chi_brick' ] } },
	// The belt of bungalows round all that: yellow and red brick under low hipped roofs.
	{ name: 'The bungalow belt, west and north', ring: [ [ 42.0500, - 87.9200 ], [ 42.0500, - 87.6780 ], [ 41.9400, - 87.6780 ], [ 41.9400, - 87.7250 ], [ 41.7000, - 87.7250 ], [ 41.7000, - 87.9200 ] ], look: { mid: [ 'prewar', 'chi_brick', 'concrete_office' ], low: [ 'chi_brick', 'chi_brick', 'brick_brown' ], house: [ 'house_brick', 'house_brick', 'house_brick', 'house_siding' ], roof: { house: [ 10, 'hipped', 0.5, [ '#6a635b', '#5a5651', '#7a6d60', '#63564b' ] ] }, paint: { house_brick: [ ...BUFF, ...RED, '#b98a66' ], chi_brick: [ ...BUFF, ...RED ] } } },
	{ name: 'The South Side', ring: box( 41.7000, 41.8290, - 87.7250, - 87.5200 ), look: { mid: [ 'prewar', 'chi_brick' ], low: [ 'chi_brick', 'chi_greystone', 'chi_brick' ], house: [ 'house_brick', 'chi_brick', 'house_brick', 'house_siding' ], roof: { house: [ 6, 'hipped', 0.5, [ '#6a635b', '#5a5651', '#7a6d60' ] ] } } },
];
