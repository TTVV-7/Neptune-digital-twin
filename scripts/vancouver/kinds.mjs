// What each kind of building in Vancouver looks like (facts.py says which each one is, from the year it was built, its
// zoning and its height): the names in facts.py's KINDS, in the same order. `look` as a neighbourhood's (hoods.mjs), and
// homes: true, one of a street's houses whatever its size; false, never one. roof as regions.js's, where its lidar doesn't say.
const DARK = [ '#4a4d50', '#5a5651', '#3f4347', '#63564b' ], BROWN = [ '#6a5a4c', '#7a6552', '#5c5148', '#6d6964' ];
const all = ( list, more = {} ) => ( { offices: list, towers: list, mid: list, low: list, shop: list, brick: list, stone: list, glass: list, ...more } );
const homes = ( list, roof, paint ) => ( { homes: true, house: list, low: list, shop: list, brick: list, stone: list, glass: list, roof: { house: roof, low: roof }, paint } );

// (Over 40 m it's none of the low kinds, whatever the records say of its lot: a tower of the same years.)
const POINT = [ 'point_tower', 'point_tower', 'tower_rails', 'point_tower', 'balcony_tower' ], CLEAR = [ 'tower_rails', 'point_tower', 'glass_fins', 'balcony_tower', 'point_tower' ], SLAB = [ 'balcony_bands', 'tower_white', 'balcony_bands', 'balcony_bands' ];
const high = list => ( { towers: list, offices: list, glass: list } );

export default [
	null,
	// Before 1941: steep roofs, front porches, clapboard and shingle in strong painted colours with white trim.
	{ name: 'old-house', look: homes( [ 'house_siding', 'house_shingle', 'house_siding', 'house_siding', 'house_stucco' ], [ 10, 'gabled', 0.95, [ ...DARK, ...BROWN ] ], {
		house_siding: [ '#5f7a86', '#7d8f86', '#c9b98a', '#e9e5da', '#8c4a3c', '#4f6070', '#b7a07e', '#6b7f5f', '#d8caa9', '#3f5563', '#a8b59f', '#e2d3b4', '#7a4f45', '#9fb0b8' ], house_shingle: [ '#6b5a48', '#7a6350', '#55665c', '#8a7159', '#4f5a5f', '#746a5c' ], house_stucco: [ '#e2d9c8', '#d6cbb6', '#ebe4d6', '#c9bfae' ] } ) },
	// 1941 to 1963: low stucco bungalows, pale, a hipped roof.
	{ name: 'bungalow', look: homes( [ 'house_stucco', 'house_stucco', 'house_siding' ], [ 10, 'hipped', 0.5, [ ...BROWN, ...DARK, '#7d6a5c' ] ], {
		house_stucco: [ '#e6dfd0', '#ddd6c8', '#e9e2d6', '#d3cfc6', '#dfd2be', '#cfd2cb', '#e8dcc9' ], house_siding: [ '#e9e6dd', '#c8d0d0', '#d9d0b8', '#b5bfb5' ] } ) },
	// 1964 to 1986: the Vancouver Special: a long box, a shallow roof, a balcony across the front, brick or stone below and stucco above.
	{ name: 'special', look: homes( [ 'house_special' ], [ 10, 'gabled', 0.24, [ '#6a635b', '#7a6d60', '#5a5651', '#8a7a68' ] ], { house_special: [ '#eae4d6', '#e2dac9', '#ece9e2', '#d9cfba', '#d8dad4', '#e6d8c2', '#dfd9cc' ] } ) },
	// 1987 to 2008: big stucco houses in cream and pink-grey, hipped roofs.
	{ name: 'nineties-house', look: homes( [ 'house_stucco', 'house_stucco', 'house_stucco', 'house_siding' ], [ 10, 'hipped', 0.62, [ '#7a6a5c', '#6a635b', '#8d6f5c', '#5a5f62', '#75655a' ] ], {
		house_stucco: [ '#e2d5c3', '#ddcdbd', '#e8dfd0', '#d9cbbd', '#d0c6b8', '#e4d3c4', '#cbbfae' ], house_siding: [ '#d9d2c2', '#b9b2a0', '#c9cdc6', '#a89c86' ] } ) },
	// Since: craftsman fronts in deep colours, and modern ones in white, grey and black.
	{ name: 'new-house', look: homes( [ 'house_siding', 'house_siding', 'house_stucco', 'house_siding' ], [ 10, 'gabled', 0.7, [ '#4a4d50', '#3f4347', '#55585a', '#5a5651' ] ], {
		house_siding: [ '#4f5a62', '#6b7378', '#8b9286', '#3f4a52', '#e9e8e3', '#7b6f60', '#59685f', '#c4beb0', '#5b4a42', '#39424a' ], house_stucco: [ '#e6e4de', '#c9c7c0', '#8f918f', '#ddd6c9' ] } ) },
	// Three and four floors over parking, 1945 to 1980: stucco, flat roofs, strips of balcony.
	{ name: 'walk-up', look: { homes: false, ...all( [ 'stucco_apartments' ] ), ...high( SLAB ), mid: [ 'stucco_apartments', 'balcony_bands' ], roof: {}, paint: { stucco_apartments: [ '#e2dac9', '#d5cbb9', '#c9c2b4', '#e9e3d8', '#cdbb9f', '#b9b4a8', '#d8c3a6', '#bcc4c2', '#a89a86' ] } } },
	// Before 1946: brick and stucco blocks of three to eight floors, with cornices.
	{ name: 'old-apartments', look: { homes: false, ...all( [ 'brick_brown', 'brick_red', 'stucco_apartments', 'brick_brown' ] ), ...high( [ 'brick_brown', 'heritage_stone' ] ), roof: {}, paint: { brick_red: [ '#8e4a3a', '#7e4335', '#a05a45' ], brick_brown: [ '#8b6552', '#a07a5f', '#7a5a4a', '#b0906e', '#6e5145' ], stucco_apartments: [ '#e2d6bd', '#d9c9a8', '#c7b493', '#e9dfca' ], heritage_stone: [ '#cdb893', '#c2a985' ] } } },
	// 1980 to 2004: wooden condos of three and four floors: stucco and siding, some with pitched roofs.
	{ name: 'wood-condo', look: { homes: false, ...all( [ 'stucco_apartments', 'lowrise_wood', 'stucco_apartments', 'brick_brown' ] ), ...high( POINT ), mid: [ 'point_tower', 'stucco_apartments', 'tower_white' ], roof: { low: [ 4, 'skirt', 0.5, [ '#6a635b', '#5a6a66', '#7a6d60' ] ] }, paint: { stucco_apartments: [ '#dccdb8', '#e4d8c6', '#cfc0ab', '#d8c4b4', '#c8c6bd', '#e8e0d0' ], lowrise_wood: [ '#b9a58a', '#a8917a', '#8c9a94', '#c7bfae', '#9f5a48' ], brick_brown: [ '#8d5a47', '#9a6a54', '#7f5547' ] } } },
	// Since: four to eight floors in panels: charcoal, wood, white and brick.
	{ name: 'new-lowrise', look: { homes: false, ...all( [ 'lowrise_wood', 'metal_panel', 'lowrise_wood', 'brick_brown' ] ), ...high( CLEAR ), mid: [ 'tower_rails', 'metal_panel', 'point_tower', 'lowrise_wood' ], roof: {}, paint: { lowrise_wood: [ '#5b6064', '#c9c4b8', '#8a7560', '#3f4448', '#e2dfd8', '#96503c', '#a59c8c', '#6f7f7a' ], metal_panel: [ '#53585b', '#e4e2dc', '#8d9193', '#3c4144', '#b9b2a4' ], brick_brown: [ '#5a4a42', '#7a4a3c', '#3f3b39', '#8e5a47' ], tower_rails: [ '#e2e3e1', '#8f9698', '#c9cbc9' ] } } },
	// 1946 to 1983: concrete slabs of flats, in bands of balcony and window. The West End.
	{ name: 'slab-tower', look: { homes: false, ...all( [ 'balcony_bands', 'tower_white', 'balcony_bands', 'ribbon', 'balcony_bands', 'concrete_office' ] ), roof: {}, paint: { balcony_bands: [ '#f0ece3', '#e6e0d3', '#dad2c2', '#efeeea', '#e3d6c0', '#dfe1dd', '#d3c4ab' ], tower_white: [ '#ece8dd', '#e0dacd', '#d3ccbd', '#f0ede5', '#dccdb4' ], ribbon: [ '#eae5da', '#dcd5c7', '#cec5b4', '#e4e4df', '#c9b397' ], concrete_office: [ '#c6bfb1', '#b3aa9a', '#d6d0c4', '#9f9584' ], balcony_tower: [ '#d6d0c2', '#e2ddd2', '#c4bcac' ] } } },
	// 1984 to 2010: the slim point tower: sea-green and grey glass, pale concrete, a balcony at each corner.
	{ name: 'green-tower', look: { homes: false, ...all( [ 'point_tower', 'point_tower', 'tower_rails', 'point_tower', 'point_tower', 'balcony_tower', 'point_tower' ] ), roof: {}, paint: { point_tower: [ '#f3f2ee', '#e9e8e3', '#eee7da', '#dfe3e0', '#e6dccb', '#f5f4f1', '#d9dbd7' ], tower_rails: [ '#eceeeb', '#dfe3e1', '#e6e0d3' ], balcony_tower: [ '#eeede8', '#e2e5e2' ] } } },
	// Since 2011: clearer and darker glass, white and charcoal edges.
	{ name: 'glass-tower', look: { homes: false, ...all( [ 'tower_rails', 'point_tower', 'tower_rails', 'glass_fins', 'balcony_tower', 'point_tower' ] ), roof: {}, paint: { tower_rails: [ '#f2f3f1', '#e2e5e5', '#8d9497', '#d3d7d7', '#ece8de' ], balcony_tower: [ '#f3f3f0', '#e6e8e7', '#a9afb0' ], point_tower: [ '#f4f4f1', '#e6e8e6', '#dcdcd8', '#a9adad' ] }, sheen: { tower_rails: [ 'sky', 'ice', 'clear', 'blue', 'steel' ], glass_fins: [ 'sky', 'silver', 'blue', 'steel' ], balcony_tower: [ 'clear', 'sky', 'ice' ], point_tower: [ 'sky', 'clear', 'ice', 'steel' ] } } },
	{ name: 'old-office', look: { homes: false, ...all( [ 'heritage_stone', 'brick_brown', 'loft', 'heritage_stone' ] ), roof: {}, paint: { heritage_stone: [ '#cfc0a2', '#d9cdb4', '#bfae8f', '#c9b593' ], brick_brown: [ '#a07a5a', '#8b6552', '#b8926b' ], loft: [ '#c9b08a', '#b08a68', '#d3c4a6' ] } } },
	{ name: 'modern-office', look: { homes: false, ...all( [ 'concrete_office', 'ribbon', 'eggcrate', 'mies', 'concrete_office', 'ribbon' ] ), low: [ 'concrete_office', 'ribbon', 'stucco_apartments' ], roof: {}, paint: { concrete_office: [ '#c9c3b6', '#b5ada0', '#a3998a', '#d6d1c6', '#8f8578' ], ribbon: [ '#d6cfc0', '#bfb7a8', '#a89c8a', '#e0dcd2' ], eggcrate: [ '#cdc8bd', '#b8b1a3' ], mies: [ '#2b2d2f', '#3b3630', '#4a423a' ] } } },
	{ name: 'glass-office', look: { homes: false, ...all( [ 'glass_banded', 'glass_fins', 'glass_banded', 'ribbon', 'metal_panel' ] ), low: [ 'glass_banded', 'metal_panel', 'glass_fins' ], roof: {} } },
	// Gastown, Yaletown, Railtown: brick and timber lofts.
	{ name: 'warehouse', look: { homes: false, ...all( [ 'loft', 'brick_red', 'brick_brown', 'loft' ] ), ...high( CLEAR ), roof: {}, paint: { loft: [ '#9a5a44', '#8a4a3a', '#a86a50', '#b8876a', '#7c4a3c', '#c4a27e' ], brick_red: [ '#8e4636', '#9c5240', '#7e4032' ], brick_brown: [ '#8b6552', '#7a5a4a', '#9a7560' ] } } },
	// The old shopping streets: one to three floors, brick or stucco over shop windows.
	{ name: 'old-shops', look: { homes: false, ...all( [ 'shopfront', 'brick_brown', 'shopfront', 'brick_red', 'shopfront' ] ), ...high( POINT ), roof: {}, paint: { shopfront: [ '#d8cdb8', '#c4b59c', '#a88f76', '#e2dccf', '#8f9a94', '#b98a6c', '#dcc9a4' ], brick_red: [ '#8e4a3a', '#a05a45' ], brick_brown: [ '#8b6552', '#a07a5f' ] } } },
	{ name: 'plain-shops', look: { homes: false, ...all( [ 'shopfront', 'shopfront', 'stucco_apartments', 'concrete_office' ] ), ...high( SLAB ), roof: {}, paint: { shopfront: [ '#ddd6c8', '#cbc4b6', '#e6e1d6', '#b8b2a6', '#c9d0ce', '#a89d8d' ], stucco_apartments: [ '#d8d1c3', '#c6bfb1', '#e2dcd0' ], concrete_office: [ '#c2bcb0', '#d3cec4' ] } } },
	// Flats over shops, 1980 to 2005: brick bases, stucco and green glass above.
	{ name: 'shops-and-homes', look: { homes: false, ...all( [ 'brick_brown', 'stucco_apartments', 'brick_red', 'lowrise_wood' ] ), ...high( POINT ), mid: [ 'point_tower', 'brick_brown', 'tower_white' ], roof: {}, paint: { brick_brown: [ '#8d5a47', '#a06a54', '#7a5145' ], stucco_apartments: [ '#dccdb8', '#e4d8c6', '#cfc0ab', '#c8c6bd' ], brick_red: [ '#96503c', '#a4573f' ], lowrise_wood: [ '#b9a58a', '#c7bfae', '#8c9a94' ] } } },
	{ name: 'works', look: { homes: false, ...all( [ 'industrial', 'concrete_office', 'shopfront', 'industrial', 'metal_panel' ] ), ...high( POINT ), roof: {}, paint: { industrial: [ '#b9bdbd', '#d0cdc4', '#8f9ba0', '#c9c1ae', '#a3aaa6' ], concrete_office: [ '#cfc9bd', '#bdb7ab', '#d9d5cc' ], shopfront: [ '#cbc4b6', '#b8b2a6' ] } } },
	// Chinatown: narrow brick, recessed balconies, painted.
	{ name: 'chinatown', look: { homes: false, ...all( [ 'brick_red', 'brick_brown', 'loft', 'shopfront' ] ), ...high( POINT ), roof: {}, paint: { brick_red: [ '#8e3f34', '#a04a3a', '#b0644a' ], brick_brown: [ '#a07a5a', '#8b6552', '#c4a27e' ], loft: [ '#c9a27e', '#b8765a', '#7f9a86', '#d8c08a' ], shopfront: [ '#c9b08a', '#b04a3a', '#d8cdb8', '#6f8f7f' ] } } },
	// The North Shore's houses (shore.py), under tall firs: before 1962, low stucco and siding bungalows.
	{ name: 'shore-bungalow', look: homes( [ 'house_siding', 'house_stucco', 'house_siding', 'house_stucco' ], [ 10, 'gabled', 0.4, [ ...BROWN, ...DARK, '#4d5a52' ] ], {
		house_siding: [ '#dcd8cd', '#c9c2b2', '#8f9c98', '#a89a84', '#6e7a80', '#b7ad98', '#e6e3da', '#7f8b7c' ], house_stucco: [ '#e6e1d5', '#d3cec2', '#cfd2cb', '#e2d8c4' ] } ) },
	// 1962 to 1985: long low cedar houses on the slope, stained brown and grey, wide eaves.
	{ name: 'shore-cedar', look: homes( [ 'house_siding', 'house_shingle', 'house_siding', 'house_siding' ], [ 10, 'gabled', 0.3, [ '#5a5651', '#4a4d50', '#63564b', '#55504a' ] ], {
		house_siding: [ '#7a6a58', '#8a7a66', '#6b5a48', '#5f6a63', '#8c5f48', '#7d7468', '#a08c70', '#59685f', '#6d6257' ], house_shingle: [ '#7a6350', '#6b5a48', '#8a7159', '#76685a' ] } ) },
	// 1986 to 2008: big hipped houses in cream stucco, stone and shingle.
	{ name: 'shore-big', look: homes( [ 'house_stucco', 'house_shingle', 'house_siding', 'house_stucco' ], [ 9, 'hipped', 0.55, [ '#4a4d50', '#5a5651', '#6a5a4c', '#55585a' ] ], {
		house_stucco: [ '#e2d9c8', '#ddd2c0', '#e9e4d8', '#cfc6b6', '#d6cfc4' ], house_shingle: [ '#8a7a66', '#6f7470', '#7a6350', '#94866f' ], house_siding: [ '#b9b2a0', '#8f9a94', '#c9c2b0', '#77705f' ] } ) },
	// Since: flat roofs, white and charcoal, wood and glass.
	{ name: 'shore-modern', look: homes( [ 'house_stucco', 'house_siding', 'metal_panel', 'house_siding' ], [ 10, 'gabled', 0.5, [ '#3f4347', '#4a4d50', '#55585a' ] ], {
		house_stucco: [ '#efeee9', '#e2e0da', '#c9c7c0', '#6f7275' ], house_siding: [ '#4a4f53', '#8a6a4e', '#3f4448', '#a5805e', '#6b7074', '#e6e4de' ], metal_panel: [ '#53585b', '#e4e2dc', '#7a5f48', '#3c4144' ] } ) },
	// Rows of townhouses among the trees, 1965 to 2000: cedar and stucco.
	{ name: 'shore-rows', look: { homes: false, ...all( [ 'house_siding', 'lowrise_wood', 'house_shingle', 'stucco_apartments' ] ), ...high( POINT ), mid: [ 'lowrise_wood', 'stucco_apartments' ], house: [ 'house_siding', 'house_shingle' ], roof: { low: [ 8, 'gabled', 0.4, [ '#5a5651', '#63564b', '#4a4d50' ] ], house: [ 8, 'gabled', 0.4, [ '#5a5651', '#63564b', '#4a4d50' ] ] }, paint: { house_siding: [ '#7a6a58', '#8a7a66', '#6e7a80', '#a89a84', '#8c5f48' ], house_shingle: [ '#7a6350', '#6b5a48' ], lowrise_wood: [ '#8a7560', '#a8917a', '#6f7f7a', '#b9a58a' ], stucco_apartments: [ '#dccdb8', '#d5cbb9', '#c9c2b4' ] } } },
];
