// Four more cities' parts of regions.js (fields as there): Montreal, Philadelphia, Honolulu and San Diego. Each one's
// neighbourhoods are in scripts/<city>/hoods.mjs; Montreal's street fronts are fronts-north.js's, Philadelphia's fronts-america.js's.

const RED = [ '#a4573f', '#96503c', '#8a4a3a', '#b0644a', '#9c4f3a', '#a35f4a' ], BROWN = [ '#8b6552', '#7a5a4a', '#9a7560', '#6e5145' ], TAN = [ '#c9ab84', '#b99a74', '#d3bc98', '#bfa58a' ];
const LIMESTONE = [ '#ddd2bd', '#d8ceba', '#e4dbc9', '#d0c5b0', '#e0d7c4' ], GREYSTONE = [ '#b9b6ae', '#aaa79f', '#c4c0b6', '#9d9b95', '#b3aca0' ], CONCRETE = [ '#d6d0c4', '#c8c1b4', '#dcd8ce', '#bfb8ab' ];
const ASPHALT = [ '#5a5651', '#6a635b', '#524d48', '#63564b', '#6d6964' ], TILE = [ '#b5654a', '#a85a42', '#c0785a', '#9c5440' ];

export const NORTHERN = {
	// Montreal: grey stone by the old port, flats one over another behind iron staircases for miles round the mountain, concrete and glass of the 1960s in the middle.
	montreal: {
		offices: [ 'glass_dark', 'concrete_office', 'glass_fins', 'granite', 'mies', 'glass_blue' ], towers: [ 'slabs', 'miami_condo', 'concrete_office', 'glass_fins' ], mid: [ 'loft', 'slabs', 'prewar', 'concrete_office', 'miami_condo' ],
		low: [ 'mtl_plex', 'mtl_plex', 'mtl_plex', 'loft' ], shop: [ 'mtl_plex', 'mtl_plex', 'loft' ], house: [ 'mtl_plex', 'mtl_plex', 'house_brick' ], brick: [ 'mtl_plex', 'loft' ], stone: [ 'heritage_stone' ], glass: [ 'glass_fins', 'glass_blue', 'glass_dark' ],
		also: [ 'ldn_trim', 'deco', 'industrial', 'miami_trim' ], without: [ 'metal_panel' ],
		paint: { mtl_plex: [ ...RED, ...RED, ...BROWN, ...GREYSTONE, ...GREYSTONE, ...TAN, '#8f4538', '#d8ccb4' ], house_brick: [ ...RED, ...BROWN, ...TAN ], loft: [ ...GREYSTONE, ...RED, ...BROWN, '#c9b99a' ], heritage_stone: GREYSTONE, prewar: [ ...RED, ...TAN, ...BROWN ], deco: [ ...LIMESTONE, ...GREYSTONE ],
			slabs: [ ...CONCRETE, '#b9a994', '#a9684e' ], concrete_office: CONCRETE, miami_condo: [ '#d9d6ce', '#b9b6ae', '#8f8b84', '#e6e4de' ], granite: [ '#6f6b66', '#8f8a86', '#b7b1a8' ], mies: [ '#26282a', '#33302c' ] },
		accents: [ '#1f3a34', '#6e2a26', '#24364d', '#e6e2d6', '#1b1c1e', '#7a3a2a', '#4a5a4a', '#8a5a2e', '#35586a' ], roof: { house: [ 0, 'gabled', 0.7, ASPHALT ], low: [ 3, 'mansard', 1, [ 'slate' ] ] }, typical: 9.5, houses: 9.6, even: 60, smooth: 12, gardens: true, rows: true, inTown: true, slates: true, fronts: [ 'mtl_plex', 'miami_condo' ], works: [ 'loft', 'industrial' ],
		shopStreets: /(sainte?-catherine|saint-laurent|saint-denis|mont-royal|saint-paul|notre-dame|sherbrooke|crescent|peel|bernard|laurier|saint-viateur|masson|beaubien|jean-talon|ontario|prince-arthur|duluth|wellington|mccord|fairmount|fleury|villeray|monkland|promenade|de la montagne|bishop|mackay|saint-hubert|rachel)/i,
	},
	// Philadelphia: miles of flat brick rows on narrow streets, marble steps and painted shutters; stone and brick towers of the 1920s round City Hall, glass over those.
	philadelphia: {
		offices: [ 'deco', 'glass_fins', 'glass_blue', 'ribbon', 'concrete_office', 'granite' ], towers: [ 'prewar', 'glass_fins', 'concrete_office', 'deco' ], mid: [ 'loft', 'prewar', 'deco', 'white_brick', 'loft', 'ribbon' ],
		low: [ 'phl_row', 'phl_row', 'phl_row', 'loft' ], shop: [ 'phl_row', 'tenement', 'loft' ], house: [ 'phl_row', 'phl_row', 'phl_row', 'house_brick' ], brick: [ 'phl_row', 'loft', 'tenement' ], stone: [ 'civic', 'loft' ], glass: [ 'glass_fins', 'glass_blue' ],
		also: [ 'ldn_trim', 'bos_hill', 'industrial', 'house_siding', 'dc_row' ], without: [ 'metal_panel' ],
		paint: { phl_row: [ ...RED, ...RED, ...RED, ...BROWN, ...TAN, '#8f4538', '#d9d2c2', '#a9b2b0' ], bos_hill: [ ...RED, ...RED, '#7e4236' ], dc_row: [ ...RED, ...BROWN, '#a9a08f' ], tenement: [ ...RED, ...RED, ...TAN ], loft: [ ...RED, ...RED, ...TAN, ...LIMESTONE ], prewar: [ ...TAN, ...RED, ...LIMESTONE ], white_brick: [ '#e2dccf', ...TAN ],
			deco: [ ...LIMESTONE, ...TAN ], ribbon: CONCRETE, concrete_office: CONCRETE, granite: [ '#b9b2a8', '#a8938a', '#8f8a86' ], civic: LIMESTONE, house_brick: [ ...RED, ...TAN ], house_siding: [ '#e6e3da', '#c9cfd0', '#d8d2c0', '#b9c2bb' ] },
		accents: [ '#efece2', '#efece2', '#1f3a34', '#24364d', '#6e1f22', '#1b1c1e', '#4a6a7a', '#7a3a2a' ], roof: { house: [ 0, 'gabled', 0.7, ASPHALT ], low: [ 0, 'gabled', 0.7, ASPHALT ] }, typical: 8.5, houses: 7.6, even: 60, smooth: 12, rows: true, inTown: true, fronts: [ 'phl_row', 'bos_hill', 'dc_row' ], works: [ 'loft', 'industrial' ],
		shopStreets: /^(south street|passyunk|east passyunk|market street|chestnut|walnut|sansom|south 9th|9th street|girard|frankford|fairmount|germantown avenue|baltimore avenue|broad street|3rd street|north 3rd|2nd street|arch street|race street|main street|lancaster|13th street|18th street|spring garden)/i,
	},
	// Honolulu: white and sand-coloured towers of flats with a long balcony to every floor, walk-ups in pastels under them, plastered shops of the 1900s in Chinatown, low wooden houses up the valleys.
	honolulu: {
		offices: [ 'glass_blue', 'concrete_office', 'glass_banded', 'glass_dark', 'ribbon' ], towers: [ 'miami_condo', 'miami_condo', 'balcony_bands', 'miami_condo', 'slabs' ], mid: [ 'miami_condo', 'balcony_bands', 'stucco_apartments', 'concrete_office' ],
		low: [ 'stucco_apartments', 'stucco_apartments', 'pale' ], shop: [ 'pale', 'shopfront', 'pale' ], house: [ 'house_siding', 'house_stucco', 'house_siding' ], brick: [ 'loft' ], stone: [ 'loft' ], glass: [ 'glass_blue', 'glass_banded', 'miami_condo' ],
		also: [ 'miami_trim', 'industrial', 'south_beach' ], without: [ 'metal_panel' ],
		paint: { miami_condo: [ '#f6f4ee', '#efeadf', '#e9e0cf', '#f7f6f2', '#e2d6c2', '#dcd8ce' ], balcony_bands: [ '#f2eee4', '#e6dccb', '#d9cdb8', '#eae6dc' ], slabs: [ '#e9e2d4', '#dccfb9', '#f0ece2' ], stucco_apartments: [ '#f3ead6', '#f2d9cc', '#d3e6e0', '#f6f2ea', '#efe2bc', '#d6e0e6', '#e9d5c0' ], pale: [ '#f0e6d2', '#e6d3b4', '#d9c1a0', '#cfd9cf', '#f2ddd0', '#e0c9b4' ],
			house_siding: [ '#eeeae0', '#cfd9cc', '#b9c9b4', '#d8cfb8', '#a9bbb0', '#e3d3b8', '#8fa08f', '#c9d3d6' ], house_stucco: [ '#f3ead8', '#e9dcc4', '#f1e0d0', '#dfe6dc' ], loft: [ '#c9b79c', '#b98a6c', '#a9684e', '#d9cbb0' ], concrete_office: [ '#e2dccf', '#d3c9b8', '#ece8de' ], south_beach: [ '#f3e6d2', '#f0d4c4', '#d6e6df' ] },
		panes: [ '#a9c8d2', '#9fc0cc', '#b3cfd6' ], accents: [ '#2f7f8c', '#24584a', '#a8433a', '#e9e7e0', '#2f5a8a', '#7a4a38', '#4f8f7a' ], roof: { house: [ 14, 'hipped', 0.42, [ '#6a6f6a', '#7a6a5a', '#8a5a48', '#5f7268', '#8f9490' ] ], low: [ 3, 'hipped', 0.35, [ '#6a6f6a', '#5f7268', '#8a5a48' ] ] }, eaves: 0.7, garages: 0.5, typical: 6.5, even: 60, hills: [ 25, 60 ], smooth: 12, pools: 700,
		fronts: [ 'miami_condo', 'south_beach' ], works: [ 'industrial', 'loft' ],
		shopStreets: /(kalakaua|kuhio|ala moana|kapahulu|hotel street|maunakea|king street|nuuanu|nuʻuanu|bethel|fort street|smith street|pauahi|merchant|bishop|waialae|kapiolani|kapiʻolani|beretania|auahi|lewers|seaside)/i,
	},
	// San Diego: glass and pale concrete along the bay, two-storey brick of the 1880s in the Gaslamp Quarter, stucco and red tiles on the mesas.
	sandiego: {
		offices: [ 'glass_blue', 'glass_banded', 'glass_fins', 'granite', 'concrete_office' ], towers: [ 'balcony_tower', 'glass_blue', 'balcony_tower', 'glass_banded' ], mid: [ 'balcony_tower', 'stucco_apartments', 'loft', 'glass_banded', 'concrete_office' ],
		low: [ 'stucco_apartments', 'la_spanish', 'la_dingbat', 'stucco_apartments' ], shop: [ 'la_strip', 'la_spanish', 'la_strip' ], house: [ 'house_stucco', 'la_spanish', 'house_stucco', 'house_siding' ], brick: [ 'loft' ], stone: [ 'chi_school' ], glass: [ 'glass_blue', 'glass_banded', 'balcony_tower' ],
		also: [ 'la_trim', 'sf_trim', 'deco', 'industrial' ], without: [ 'metal_panel' ], fronts: [ 'la_spanish', 'la_dingbat', 'la_strip', 'loft', 'chi_school', 'deco' ],
		paint: { la_spanish: [ '#f3ead8', '#efe2c8', '#f6f1e6', '#e9d3b4', '#f0dcc4', '#ecc9a4' ], la_dingbat: [ '#ece4d2', '#dfe6e2', '#f1e6c8', '#e8cdb6', '#cfdcdc', '#f3efe6' ], la_strip: [ '#efe9dc', '#e2d3ba', '#d9b48e', '#f4f1ea', '#c9d3d2', '#e6c4a6' ], loft: [ ...RED, '#c9b79c', '#ddd2bd', '#b8876a', '#a9b7b4', '#d9b48e' ],
			chi_school: [ '#e2dac8', '#d6cab2', '#ece5d6', '#b8876a' ], deco: [ '#e6dfd0', '#d3c7b0', '#c9b392' ], house_stucco: [ '#f3ead6', '#ecdfc6', '#f6f2ea', '#e6d3b4', '#e9e4da', '#efcfae' ], house_siding: [ '#eeeae0', '#b9c4c0', '#8fa09a', '#d8caa9', '#a4b0ae' ], stucco_apartments: [ '#efe4cc', '#e5cfae', '#f3efe6', '#d9c9b4' ],
			balcony_tower: [ '#efece4', '#dcd8ce', '#e6dccb', '#cfd3d3' ] },
		panes: [ '#9fbcc6', '#a9c2c8', '#8fb0b9' ], accents: [ '#2f5a5c', '#7a3a28', '#1f2a38', '#e9e4d8', '#3c5a44', '#2b2b2d', '#5a3a28', '#2f6f8a' ], roof: { house: [ 9, 'hipped', 0.38, [ ...TILE, ...TILE, '#7a6f64', '#8a7a68' ] ], low: [ 2, 'skirt', 0.4, TILE ] }, garages: 0.7, typical: 6, even: 60, hills: [ 20, 50 ], smooth: 12, pools: 600,
		signs: true, sheet: 'losangeles-signs', works: [ 'industrial', 'loft' ],
		shopStreets: /^(4th avenue|fourth avenue|5th avenue|fifth avenue|6th avenue|broadway|market street|university avenue|garnet|newport|orange avenue|india street|kettner|san diego avenue|adams|30th street|el cajon|mission boulevard|prospect|girard|j street|island avenue|harbor drive)/i,
	},
};

// Where they are ( [ latitude, longitude, km ] ).
export const NORTHERN_CITIES = [
	[ 'montreal', [ [ 45.515, - 73.585, 11 ] ] ],
	[ 'philadelphia', [ [ 39.955, - 75.165, 10 ] ] ],
	[ 'honolulu', [ [ 21.3, - 157.845, 10 ] ] ],
	[ 'sandiego', [ [ 32.74, - 117.15, 14 ] ] ],
];
