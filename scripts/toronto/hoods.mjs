// What each part of Toronto is built of: for all the buildings nothing else is known of. `look` is as a part of
// regions.js's, for what differs from the city as a whole; the first ring a building is in counts. Corners are
// [ latitude, longitude ]. CITY_LOOKS=toronto node scripts/make-looks.mjs puts these in the game's file.

const box = ( south, north, west, east ) => [ [ north, west ], [ north, east ], [ south, east ], [ south, west ] ];
const PAINTED = [ '#4f7fa8', '#c9523f', '#e2b84a', '#5f8f6a', '#8a5a8a', '#a4553d', '#d98a4a', '#e8e0cc', '#3f6f7a' ];
const RED = [ '#a4553d', '#94493a', '#b0654a', '#8a4538', '#a86a4c', '#9c5a46' ];
const BUFF = [ '#c2a27a', '#cbb088', '#b8966c', '#a4553d', '#d2bb98' ];
const condos = { homes: false, offices: [ 'glass_fins', 'glass_blue', 'miami_condo' ], towers: [ 'miami_condo', 'glass_fins', 'miami_condo', 'miami_condo', 'glass_blue' ], mid: [ 'miami_condo', 'glass_fins' ], low: [ 'glass_fins', 'loft', 'brick_red' ], shop: [ 'shopfront', 'glass_fins' ] };
const houses = { mid: [ 'miami_condo', 'slabs' ], low: [ 'bay_gable', 'house_brick' ], brick: [ 'bay_gable', 'house_brick' ], shop: [ 'shopfront', 'brick_red' ], house: [ 'bay_gable' ], paint: { bay_gable: RED }, typical: 10 };

export default [
	// Along the lake and downtown.
	{ name: 'The banks', ring: box( 43.6440, 43.6525, - 79.3872, - 79.3745 ), look: { shops: true, homes: false, offices: [ 'glass_dark', 'glass_dark', 'glass_blue', 'glass_fins', 'concrete_office' ], towers: [ 'glass_dark', 'glass_blue', 'glass_fins' ], mid: [ 'heritage_stone', 'glass_dark', 'concrete_office' ], low: [ 'heritage_stone', 'brick_red' ], shop: [ 'heritage_stone', 'shopfront' ], typical: 30 } },
	{ name: 'Harbourfront', ring: box( 43.6340, 43.6440, - 79.4100, - 79.3600 ), look: condos },
	{ name: 'CityPlace and the Entertainment District', ring: box( 43.6360, 43.6480, - 79.4000, - 79.3872 ), look: { ...condos, shops: true, low: [ 'loft', 'brick_red', 'loft' ], brick: [ 'loft' ], typical: 14 } },
	{ name: 'King West', ring: box( 43.6400, 43.6480, - 79.4130, - 79.4000 ), look: { ...condos, shops: true, low: [ 'loft', 'loft', 'brick_red' ], brick: [ 'loft' ], works: [ 'loft' ], typical: 13 } },
	{ name: 'Liberty Village', ring: box( 43.6345, 43.6430, - 79.4300, - 79.4130 ), look: { ...condos, low: [ 'loft' ], brick: [ 'loft' ], works: [ 'loft' ], typical: 11 } },
	{ name: 'St Lawrence and the Distillery', ring: box( 43.6470, 43.6535, - 79.3745, - 79.3540 ), look: { ...condos, shops: true, low: [ 'loft', 'brick_red' ], shop: [ 'brick_red' ], brick: [ 'loft', 'brick_red' ], works: [ 'loft' ], typical: 12 } },
	{ name: 'Yonge and Dundas', ring: box( 43.6525, 43.6605, - 79.3850, - 79.3770 ), look: { ...condos, shops: true, busy: true, low: [ 'brick_red', 'shopfront' ], typical: 16 } },
	{ name: 'Kensington Market', ring: box( 43.6525, 43.6580, - 79.4050, - 79.3985 ), look: { shops: true, busy: true, low: [ 'brick_red', 'shopfront' ], house: [ 'bay_gable' ], paint: { bay_gable: PAINTED, brick_red: PAINTED, shopfront: PAINTED }, typical: 8 } },
	{ name: 'Chinatown', ring: box( 43.6495, 43.6585, - 79.4000, - 79.3920 ), look: { shops: true, busy: true, low: [ 'brick_red', 'shopfront' ], house: [ 'bay_gable' ], typical: 10 } },
	{ name: 'The university and the hospitals', ring: box( 43.6565, 43.6680, - 79.4030, - 79.3860 ), look: { homes: false, offices: [ 'concrete_office', 'glass_fins' ], mid: [ 'concrete_office', 'heritage_stone', 'glass_fins' ], low: [ 'heritage_stone', 'brick_red' ], stone: [ 'heritage_stone' ], typical: 14 } },
	{ name: 'Yorkville and Bloor', ring: box( 43.6665, 43.6760, - 79.3970, - 79.3800 ), look: { ...condos, homes: undefined, shops: true, low: [ 'heritage_stone', 'brick_red' ], shop: [ 'heritage_stone', 'shopfront' ], house: [ 'bay_gable' ], paint: { bay_gable: BUFF }, typical: 12 } },
	{ name: 'Church and Wellesley', ring: box( 43.6535, 43.6720, - 79.3900, - 79.3735 ), look: { ...condos, homes: undefined, low: [ 'brick_red', 'slabs' ], house: [ 'bay_gable' ], typical: 13 } },
	{ name: 'St James Town', ring: box( 43.6665, 43.6735, - 79.3790, - 79.3690 ), look: { offices: [ 'slabs' ], towers: [ 'slabs' ], mid: [ 'slabs' ], typical: 40 } },
	// The brick streets round it.
	{ name: 'Cabbagetown', ring: box( 43.6600, 43.6735, - 79.3735, - 79.3570 ), look: { ...houses, paint: { bay_gable: [ ...RED, '#c2a27a' ] } } },
	{ name: 'Regent Park and Corktown', ring: box( 43.6500, 43.6600, - 79.3735, - 79.3500 ), look: { ...houses, mid: [ 'miami_condo', 'glass_fins' ], low: [ 'loft', 'brick_red' ], works: [ 'loft' ] } },
	{ name: 'The Annex', ring: box( 43.6620, 43.6765, - 79.4200, - 79.3950 ), look: { ...houses, paint: { bay_gable: [ '#a4553d', '#8a4538', '#94493a', '#b0654a' ] } } },
	{ name: 'Queen West, Trinity Bellwoods and Little Italy', ring: box( 43.6430, 43.6620, - 79.4300, - 79.3920 ), look: { ...houses, shops: true, low: [ 'brick_red', 'shopfront', 'bay_gable' ], paint: { bay_gable: [ ...RED, ...BUFF, '#d9d2c4' ] } } },
	{ name: 'Rosedale and Forest Hill', ring: box( 43.6735, 43.7050, - 79.4250, - 79.3600 ), look: { ...houses, house: [ 'house_brick', 'house_brick', 'bay_gable' ], gables: {}, paint: { house_brick: [ ...RED, '#7a5a4a', '#8b6552' ] } } },
	{ name: 'Riverdale, Leslieville and the Beaches', ring: box( 43.6540, 43.7000, - 79.3570, - 79.2700 ), look: { ...houses, works: [ 'loft' ] } },
	{ name: 'Parkdale, Dufferin and High Park', ring: box( 43.6300, 43.6800, - 79.4900, - 79.4200 ), look: { ...houses, towers: [ 'slabs', 'miami_condo' ], mid: [ 'slabs', 'brick_red' ], house: [ 'bay_gable', 'house_brick' ], works: [ 'loft' ] } },
];
