// Four American cities' parts of regions.js (fields as there): Washington, Boston, Seattle and New Orleans. Each one's
// neighbourhoods are in scripts/<city>/hoods.mjs; their street fronts are fronts-america.js's.

const RED = [ '#a4573f', '#96503c', '#8a4a3a', '#b0644a', '#9c4f3a', '#a35f4a' ], BROWN = [ '#8b6552', '#7a5a4a', '#9a7560', '#6e5145' ], TAN = [ '#c9ab84', '#b99a74', '#d3bc98', '#bfa58a' ];
const LIMESTONE = [ '#ddd2bd', '#d8ceba', '#e4dbc9', '#d0c5b0', '#e0d7c4' ], CONCRETE = [ '#d6d0c4', '#c8c1b4', '#dcd8ce', '#bfb8ab' ], ASPHALT = [ '#5a5651', '#6a635b', '#524d48', '#63564b', '#6d6964' ], SLATE = [ '#5f6164', '#535558', '#6a6b6e' ];
const DOORS = [ '#1f2f4a', '#6e1f22', '#1b1c1e', '#24433a', '#1b1c1e', '#5a3a26', '#e0dccf', '#35506a' ];

export const AMERICAN = {
	// Washington: nothing over thirteen floors, so its middle is blocks of pale stone, ribbons and egg-crates of concrete all of one height; rows of red
	// brick with a bay and a turret to each house round that; Georgetown's flat ones, older, some of them painted.
	washington: {
		offices: [ 'ribbon', 'eggcrate', 'glass_fins', 'granite', 'concrete_office', 'glass_banded' ], towers: [ 'white_brick', 'prewar', 'eggcrate', 'glass_fins' ], mid: [ 'ribbon', 'eggcrate', 'prewar', 'glass_fins', 'granite', 'white_brick', 'concrete_office' ],
		low: [ 'dc_row', 'dc_row', 'dc_row', 'prewar', 'dc_row' ], shop: [ 'dc_row', 'dc_row', 'loft' ], house: [ 'dc_row', 'dc_row', 'dc_row', 'house_brick' ], brick: [ 'dc_row', 'prewar' ], stone: [ 'civic', 'granite' ], glass: [ 'glass_fins', 'glass_banded' ],
		also: [ 'ldn_trim', 'bos_hill', 'rockefeller', 'house_siding', 'glass_blue' ], without: [ 'metal_panel' ],
		paint: { dc_row: [ ...RED, ...RED, ...RED, ...BROWN, '#d8cfba', '#b9c2c4', '#8f4538', '#c9b48e', '#8d9a94', '#e6e0d2', '#a9785f' ], bos_hill: [ ...RED, ...RED, '#e9e3d4', '#dcd2bb', '#b8c0be', '#d9c39a', '#f0ece2', '#c8a898' ], prewar: [ ...TAN, ...RED, ...TAN ], white_brick: [ '#e2dccf', ...TAN, ...RED ], loft: [ ...RED, ...TAN ],
			ribbon: [ ...LIMESTONE, '#c9c4ba', '#bfae98' ], eggcrate: [ ...LIMESTONE, ...CONCRETE ], granite: [ ...LIMESTONE, '#c9bba9', '#b9b2a8' ], civic: LIMESTONE, rockefeller: LIMESTONE, concrete_office: CONCRETE, house_brick: [ ...RED, ...TAN ], house_siding: [ '#eeeae0', '#dcd8cc', '#c9cfcc', '#b9c2c4', '#e3dac2' ] },
		accents: DOORS, roof: { house: [ 2, 'gabled', 0.7, SLATE ] }, typical: 11, gardens: true, rows: true, inTown: true, even: 60, fronts: [ 'dc_row', 'bos_hill' ], works: [ 'loft' ],
		shopStreets: /^(m street|wisconsin avenue|u street|14th street|18th street|7th street|h street|connecticut avenue|pennsylvania avenue southeast|8th street southeast|barracks row|p street|florida avenue|columbia road|king street)/i,
	},
	// Boston: bowed brick fronts under slate mansards, Beacon Hill's flat ones with black shutters, wooden three-deckers all round, granite and glass in the middle.
	boston: {
		offices: [ 'glass_fins', 'granite', 'mies', 'ribbon', 'piers_glass', 'glass_blue', 'deco' ], towers: [ 'glass_fins', 'concrete_office', 'balcony_bands', 'piers_glass' ], mid: [ 'loft', 'prewar', 'ribbon', 'loft', 'glass_fins', 'granite', 'concrete_office' ],
		low: [ 'bos_row', 'bos_row', 'tenement', 'bos_row', 'loft' ], shop: [ 'bos_row', 'tenement', 'loft' ], house: [ 'decker', 'decker', 'bos_row', 'house_siding' ], brick: [ 'bos_row', 'loft', 'tenement' ], stone: [ 'granite', 'loft' ], glass: [ 'glass_fins', 'glass_blue', 'mies' ],
		also: [ 'ldn_trim', 'bos_hill', 'decker', 'civic', 'house_brick' ], without: [ 'metal_panel' ],
		paint: { bos_row: [ ...RED, ...RED, ...RED, '#8f4a38', '#7e4236', '#a9604a' ], bos_hill: [ ...RED, ...RED, '#9a5642', '#7e4236' ], tenement: [ ...RED, ...RED, ...TAN, ...BROWN ], loft: [ ...RED, ...RED, ...LIMESTONE, ...TAN ], prewar: [ ...RED, ...TAN, ...RED ],
			decker: [ '#dcd9cd', '#b9c2c4', '#d9c9a4', '#a9b4a0', '#c9b9a0', '#9aa7b0', '#e6e2d6', '#c2a58c', '#8f9f92', '#d6c4b4', '#a5958a', '#cfd4cc' ], house_siding: [ '#e6e3da', '#c9cfd0', '#b8c2c4', '#e3dac2', '#a9b4ae', '#d8d2c0' ], granite: [ '#b9b2a8', '#a8a199', '#c9bba9', '#8f8a86', '#d2cabb' ],
			mies: [ '#2a2724', '#33302c', '#4a4642' ], ribbon: [ ...CONCRETE, '#b98a6c', '#c9b79c' ], piers_glass: [ '#e2dccf', '#cfc6b6', '#a89a8a' ], concrete_office: CONCRETE, civic: [ ...LIMESTONE, ...RED ], deco: [ ...LIMESTONE, ...TAN ], house_brick: RED, balcony_bands: [ '#d9d4ca', '#b98a6c', '#c9c2b6' ] },
		accents: DOORS, roof: { house: [ 2, 'gabled', 0.8, ASPHALT ], low: [ 3, 'mansard', 1, [ 'slate' ] ] }, typical: 11, gardens: true, rows: true, inTown: true, slates: true, even: 60, fronts: [ 'bos_row', 'bos_hill', 'decker' ], works: [ 'loft' ],
		shopStreets: /^(newbury|boylston|charles|hanover|salem|tremont|washington|summer|winter|cambridge|massachusetts avenue|harvard|brattle|columbus avenue|dartmouth|clarendon|broadway|west broadway|centre|beacon street|commonwealth ave|main street|prince|parmenter|beach|essex|huntington)/i,
	},
	// Seattle: glass and dark steel up the hill from the bay, slim towers of flats in Belltown, brick and stone where it began, bungalows with deep porches on every hill round it.
	seattle: {
		offices: [ 'glass_fins', 'glass_blue', 'glass_banded', 'mies', 'granite', 'glass_dark' ], towers: [ 'point_tower', 'balcony_bands', 'glass_fins', 'point_tower', 'glass_blue' ], mid: [ 'lowrise_wood', 'point_tower', 'prewar', 'glass_banded', 'concrete_office', 'lowrise_wood' ],
		low: [ 'prewar', 'lowrise_wood', 'loft', 'stucco_apartments', 'lowrise_wood' ], shop: [ 'loft', 'tenement', 'shopfront' ], house: [ 'bungalow', 'bungalow', 'bungalow', 'house_siding', 'bungalow' ], brick: [ 'loft', 'prewar', 'tenement' ], stone: [ 'loft', 'heritage_stone' ], glass: [ 'glass_fins', 'glass_blue', 'point_tower' ],
		also: [ 'ldn_trim', 'house_shingle' ],
		paint: { bungalow: [ '#7f8f86', '#5f7280', '#c9c2ac', '#a3ad98', '#8a6f5a', '#dcd6c6', '#6f7f6a', '#b7a48a', '#44525c', '#9aa9ae', '#7b4a3e', '#e6e1d4', '#59695a', '#b98f5e' ], house_siding: [ '#cfd4d0', '#8f9fa4', '#dcd4c0', '#6d7f78', '#b9a58a' ], prewar: [ ...RED, ...BROWN, ...TAN ], tenement: [ ...RED, ...BROWN ], loft: [ ...RED, ...BROWN, ...TAN, '#cdbfa6' ],
			point_tower: [ '#d9dcda', '#c2c8c8', '#e6e4dc', '#8f979a' ], balcony_bands: [ '#dcd9d0', '#c4c2ba', '#b3a690' ], lowrise_wood: [ '#c9b79c', '#8f8a80', '#b98a6c', '#dcd8cc', '#6d757a', '#a4573f' ], concrete_office: CONCRETE, mies: [ '#26282a', '#33302c', '#44423e' ], granite: [ '#a89a90', '#8f8a86', '#c2a795', '#b7b1a8' ], stucco_apartments: [ '#e2dccf', '#d9d3c6', '#cdbfa8', '#c4cbcb' ] },
		panes: [ '#a3b7c4', '#a9c2c2', '#9fb3bd', '#b3c6cc' ], accents: [ '#24352c', '#1d2f4d', '#6e2a26', '#e0dccf', '#2b2c2e', '#4c6b5a', '#8a5a2e', '#3f5a6a' ], roof: { house: [ 10, 'gabled', 0.55, ASPHALT ] }, garages: 0.1, porches: 0.2, typical: 9, gardens: true, fronts: [ 'bungalow' ], works: [ 'loft', 'industrial' ],
		eaves: 0.6, shopStreets: /^(pike|pine|broadway|1st avenue|first avenue|pike place|occidental|university way|ballard avenue|market street|fremont|queen anne avenue|mercer|2nd avenue|3rd avenue|4th avenue|5th avenue|jackson|king street|15th avenue|12th avenue|yesler|alaskan way)/i,
	},
	// New Orleans: plastered townhouses behind galleries of iron lace in the French Quarter, long narrow wooden houses in every colour for miles round, big white ones among oaks
	// in the Garden District; brick warehouses and a cluster of stone and concrete towers by the river.
	neworleans: {
		offices: [ 'ribbon', 'granite', 'concrete_office', 'deco', 'mies' ], towers: [ 'concrete_office', 'balcony_bands', 'ribbon' ], mid: [ 'loft', 'deco', 'ribbon', 'concrete_office', 'loft' ], low: [ 'creole', 'loft', 'creole', 'creole' ], shop: [ 'creole', 'creole', 'loft' ],
		house: [ 'shotgun', 'shotgun', 'shotgun', 'shotgun', 'house_siding' ], brick: [ 'loft', 'creole' ], stone: [ 'deco', 'civic' ], glass: [ 'mies', 'glass_blue' ], also: [ 'ldn_trim', 'stucco_apartments' ], without: [ 'metal_panel' ],
		paint: { creole: [ '#e9c9a0', '#d98f6e', '#f0e6d0', '#c9705a', '#e8d49a', '#b9c4ae', '#a4573f', '#e6b89a', '#dcd2bb', '#9fb3b4', '#c98a5e', '#f1ead9', '#96503c', '#d9a57a' ], shotgun: [ '#f1eee4', '#9fc4c4', '#f0d58e', '#e3a083', '#b4cfa4', '#d58a92', '#8fa9c9', '#f3efe4', '#c9b7d3', '#e9c48a', '#7fa79a', '#f4e4c4', '#c97f62', '#dfe6e0' ],
			house_siding: [ '#f1eee4', '#d3dcd8', '#e9d9b4', '#b9c9c4' ], loft: [ ...RED, ...RED, ...TAN, '#d9cbb0' ], deco: LIMESTONE, ribbon: [ ...CONCRETE, ...LIMESTONE ], concrete_office: CONCRETE, granite: [ '#cfc6b6', '#b9b2a8', '#d9d0c0' ], stucco_apartments: [ '#efe2c4', '#e2cdb0', '#dcd8cc' ], civic: LIMESTONE, mies: [ '#2a2724', '#4a4642' ], balcony_bands: [ '#dcd6c8', '#c9b79c' ] },
		accents: [ '#2f5a48', '#24433a', '#3a5a78', '#6e2a26', '#1d2a24', '#4f7f7a', '#7a3a4a', '#f0ece0', '#2f5a48' ], roof: { house: [ 10, 'gabled', 0.62, [ ...SLATE, ...ASPHALT, '#8f9598' ] ], low: [ 6, 'hipped', 0.55, [ ...SLATE, ...SLATE, '#8a5a48' ] ] }, typical: 7.5, gardens: true, inTown: true, slates: true, eaves: 0.45, even: 300, lows: 0.3, fronts: [ 'creole', 'shotgun' ], works: [ 'loft' ],
		shopStreets: /^(rue )?(royal|bourbon|decatur|chartres|canal|magazine|frenchmen|st\.? peter|toulouse|st\.? louis|conti|iberville|st\.? ann|st\.? philip|dauphine|oak street|freret|saint charles|st\.? charles|poydras|tchoupitoulas|julia)/i,
	},
};

// Where they are ( [ latitude, longitude, km ] ).
export const AMERICAN_CITIES = [
	[ 'washington', [ [ 38.905, - 77.035, 10.5 ] ] ],
	[ 'boston', [ [ 42.353, - 71.075, 9 ] ] ],
	[ 'seattle', [ [ 47.618, - 122.335, 13 ] ] ],
	[ 'neworleans', [ [ 29.955, - 90.075, 12 ] ] ],
];
