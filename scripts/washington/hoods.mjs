// What each part of Washington is built of: for all the buildings nothing else is known of. `look` is as a part of
// regions-america.js's, for what differs from the city as a whole; the first ring a building is in counts. Corners are
// [ latitude, longitude ]. CITY_LOOKS=washington node scripts/make-looks.mjs puts these in the game's file.

const RED = [ '#a4573f', '#96503c', '#8a4a3a', '#b0644a', '#9c4f3a', '#a35f4a' ];
const PALE = [ '#e4dbc9', '#ddd2bd', '#e9e2d3', '#d6ccb8' ];
const PAINTED = [ '#f0ece2', '#e9e3d4', '#dcd2bb', '#b8c0be', '#d9c39a', '#c8a898', '#8d9a94', '#a9b8bf', ...RED, ...RED, ...RED ];
const federal = { homes: false, offices: [ 'granite', 'rockefeller' ], towers: [ 'granite' ], mid: [ 'granite', 'civic', 'rockefeller' ], low: [ 'civic' ], shop: [ 'civic' ], brick: [ 'civic' ], stone: [ 'civic', 'granite' ], paint: { granite: PALE, civic: PALE, rockefeller: PALE } };
const blocks = { homes: false, offices: [ 'glass_fins', 'ribbon', 'eggcrate', 'granite', 'glass_banded', 'ribbon' ], mid: [ 'ribbon', 'eggcrate', 'glass_fins', 'granite', 'concrete_office', 'ribbon', 'glass_banded' ], low: [ 'loft', 'granite', 'dc_row' ], shops: true };
const rows = { mid: [ 'prewar', 'prewar', 'white_brick' ], low: [ 'dc_row' ], shop: [ 'dc_row' ], house: [ 'dc_row' ] };
const glassy = { homes: false, offices: [ 'glass_fins', 'glass_banded' ], towers: [ 'glass_fins', 'white_brick' ], mid: [ 'glass_fins', 'glass_banded', 'loft', 'ribbon' ], low: [ 'loft', 'glass_banded' ], shop: [ 'loft' ], shops: true };

export default [
	{ name: 'The Mall and Federal Triangle', ring: [ [ 38.8960, - 77.0400 ], [ 38.8960, - 77.0325 ], [ 38.8958, - 77.0260 ], [ 38.8935, - 77.0165 ], [ 38.8955, - 77.0040 ], [ 38.8845, - 77.0040 ], [ 38.8850, - 77.0400 ] ], look: federal },
	{ name: 'Foggy Bottom, State', ring: [ [ 38.8965, - 77.0520 ], [ 38.8965, - 77.0400 ], [ 38.8895, - 77.0400 ], [ 38.8895, - 77.0520 ] ], look: federal },
	{ name: 'Southwest, Federal', ring: [ [ 38.8885, - 77.0270 ], [ 38.8885, - 77.0100 ], [ 38.8825, - 77.0100 ], [ 38.8825, - 77.0270 ] ], look: { ...federal, mid: [ 'eggcrate', 'concrete_office', 'granite', 'ribbon' ], offices: [ 'eggcrate', 'concrete_office' ] } },
	{ name: 'The Wharf and the Navy Yard', ring: [ [ 38.8825, - 77.0290 ], [ 38.8825, - 77.0000 ], [ 38.8690, - 77.0000 ], [ 38.8690, - 77.0160 ] ], look: glassy },
	{ name: 'Downtown', ring: [ [ 38.9055, - 77.0500 ], [ 38.9055, - 77.0220 ], [ 38.9045, - 77.0090 ], [ 38.8935, - 77.0090 ], [ 38.8945, - 77.0325 ], [ 38.8965, - 77.0325 ], [ 38.8965, - 77.0500 ] ], look: blocks },
	{ name: 'Georgetown', ring: [ [ 38.9180, - 77.0760 ], [ 38.9150, - 77.0550 ], [ 38.9045, - 77.0520 ], [ 38.9010, - 77.0570 ], [ 38.9045, - 77.0760 ] ], look: { mid: [ 'loft', 'prewar' ], low: [ 'bos_hill', 'bos_hill', 'bos_hill', 'dc_row' ], shop: [ 'bos_hill', 'bos_hill', 'dc_row' ], house: [ 'bos_hill', 'bos_hill', 'bos_hill', 'dc_row' ], brick: [ 'bos_hill' ], paint: { bos_hill: PAINTED } } },
	{ name: 'Embassy Row', ring: [ [ 38.9200, - 77.0560 ], [ 38.9200, - 77.0460 ], [ 38.9095, - 77.0440 ], [ 38.9095, - 77.0530 ] ], look: { mid: [ 'prewar', 'civic' ], low: [ 'civic', 'dc_row', 'bos_hill', 'civic' ], shop: [ 'dc_row' ], house: [ 'civic', 'dc_row', 'bos_hill' ], paint: { civic: [ ...PALE, '#c9b79c' ] } } },
	{ name: 'Dupont, Logan and Shaw', ring: [ [ 38.9175, - 77.0465 ], [ 38.9175, - 77.0130 ], [ 38.9045, - 77.0130 ], [ 38.9055, - 77.0465 ] ], look: rows },
	{ name: 'U Street and Columbia Heights', ring: [ [ 38.9350, - 77.0480 ], [ 38.9350, - 77.0150 ], [ 38.9175, - 77.0130 ], [ 38.9175, - 77.0480 ] ], look: rows },
	{ name: 'NoMa and Union Market', ring: [ [ 38.9120, - 77.0095 ], [ 38.9120, - 76.9960 ], [ 38.8985, - 77.0010 ], [ 38.8985, - 77.0095 ] ], look: glassy },
	{ name: 'Capitol Hill and H Street', ring: [ [ 38.9045, - 77.0060 ], [ 38.9045, - 76.9740 ], [ 38.8770, - 76.9740 ], [ 38.8770, - 77.0060 ] ], look: { ...rows, low: [ 'dc_row', 'dc_row', 'dc_row', 'bos_hill' ], house: [ 'dc_row', 'dc_row', 'dc_row', 'bos_hill' ] } },
	{ name: 'Rosslyn to Ballston', ring: [ [ 38.9000, - 77.0780 ], [ 38.9000, - 77.0660 ], [ 38.8860, - 77.0660 ], [ 38.8760, - 77.1150 ], [ 38.8860, - 77.1150 ] ], look: { ...glassy, towers: [ 'white_brick', 'prewar', 'glass_fins' ], house: [ 'house_brick', 'house_siding' ], homes: undefined } },
	{ name: 'Crystal City', ring: [ [ 38.8680, - 77.0640 ], [ 38.8680, - 77.0460 ], [ 38.8450, - 77.0460 ], [ 38.8450, - 77.0640 ] ], look: { ...glassy, offices: [ 'ribbon', 'concrete_office', 'glass_fins' ], towers: [ 'white_brick', 'eggcrate' ] } },
	{ name: 'Northwest, over the park', ring: [ [ 38.9900, - 77.1200 ], [ 38.9900, - 77.0450 ], [ 38.9200, - 77.0480 ], [ 38.9200, - 77.1200 ] ], look: { mid: [ 'prewar', 'white_brick' ], low: [ 'prewar', 'house_brick' ], house: [ 'house_brick', 'house_siding', 'house_brick' ], roof: { house: [ 9, 'gabled', 0.72, [ '#5f6164', '#535558', '#6a635b' ] ] } } },
	{ name: 'Virginia', ring: [ [ 38.9400, - 77.1700 ], [ 38.9010, - 77.0720 ], [ 38.8400, - 77.0400 ], [ 38.8000, - 77.0600 ], [ 38.8000, - 77.1700 ] ], look: { low: [ 'prewar' ], house: [ 'house_brick', 'house_brick', 'house_siding' ], roof: { house: [ 9, 'gabled', 0.6, [ '#5a5651', '#6a635b', '#524d48' ] ] } } },
];
