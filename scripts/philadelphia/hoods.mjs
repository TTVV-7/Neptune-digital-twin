// What each part of Philadelphia is built of: for all the buildings there's nothing better to go by for. `look` is as a part of
// regions.js's (regions-north.js), for what differs from the city as a whole; the first ring a building is in counts.
// Corners are [ latitude, longitude ]. CITY_LOOKS=philadelphia node scripts/make-looks.mjs puts these in the game's file.

const box = ( south, north, west, east ) => [ [ north, west ], [ north, east ], [ south, east ], [ south, west ] ];
const RED = [ '#a4573f', '#96503c', '#8a4a3a', '#b0644a', '#9c4f3a', '#8f4538' ], BROWN = [ '#8b6552', '#7a5a4a', '#6e5145' ], TAN = [ '#c9ab84', '#d3bc98', '#b99a74' ], STONE = [ '#ddd2bd', '#d8ceba', '#c9c0ae', '#e4dbc9' ], SCHIST = [ '#8f8b82', '#7d7a72', '#a09a8e' ];
const row = { low: [ 'phl_row' ], shop: [ 'phl_row', 'tenement' ], house: [ 'phl_row' ], brick: [ 'phl_row' ], mid: [ 'loft', 'prewar' ] };
const PITCHED = { house: [ 4, 'gabled', 0.75, [ '#5a5651', '#6a635b', '#524d48' ] ], low: [ 3, 'gabled', 0.75, [ '#5a5651', '#6a635b' ] ] };

export default [
	// (The street people have lived on since 1703: small houses, no shops.)
	{ name: "Elfreth's Alley", ring: box( 39.9523, 39.9531, - 75.1434, - 75.1412 ), look: { ...row, shops: false, low: [ 'phl_row' ], shop: [ 'phl_row' ], house: [ 'phl_row' ], mid: [ 'phl_row' ], typical: 8, paint: { phl_row: [ ...RED, ...RED, '#8f4538' ] } } },
	{ name: 'Old City', ring: box( 39.9475, 39.9560, - 75.1500, - 75.1390 ), look: { ...row, shops: true, mid: [ 'loft' ], low: [ 'loft', 'phl_row', 'loft' ], shop: [ 'loft', 'phl_row' ], typical: 13, paint: { loft: [ ...RED, ...RED, ...STONE, ...TAN ], phl_row: RED } } },
	{ name: 'Society Hill', ring: box( 39.9410, 39.9475, - 75.1550, - 75.1420 ), look: { ...row, low: [ 'phl_row', 'bos_hill', 'phl_row' ], house: [ 'phl_row', 'bos_hill', 'phl_row' ], typical: 10, paint: { phl_row: RED, bos_hill: RED }, roof: PITCHED } },
	{ name: 'Washington Square West', ring: box( 39.9410, 39.9500, - 75.1650, - 75.1550 ), look: { ...row, low: [ 'phl_row', 'bos_hill', 'loft' ], mid: [ 'prewar', 'loft', 'white_brick' ], typical: 11, roof: PITCHED } },
	{ name: 'Market East and Chinatown', ring: box( 39.9500, 39.9590, - 75.1620, - 75.1500 ), look: { shops: true, homes: false, low: [ 'loft', 'tenement', 'loft' ], shop: [ 'loft', 'tenement' ], mid: [ 'loft', 'concrete_office', 'deco' ], typical: 14, paint: { loft: [ ...RED, ...STONE, ...TAN ] } } },
	{ name: 'Rittenhouse Square', ring: box( 39.9430, 39.9510, - 75.1830, - 75.1650 ), look: { ...row, low: [ 'phl_row', 'bos_hill', 'dc_row' ], house: [ 'phl_row', 'bos_hill' ], mid: [ 'prewar', 'white_brick', 'prewar' ], towers: [ 'prewar', 'concrete_office', 'white_brick' ], typical: 13, paint: { phl_row: [ ...RED, ...BROWN ], prewar: [ ...TAN, ...RED, ...STONE ] } } },
	{ name: 'Center City west', ring: box( 39.9510, 39.9590, - 75.1830, - 75.1620 ), look: { homes: false, offices: [ 'glass_fins', 'glass_blue', 'granite', 'deco' ], towers: [ 'glass_fins', 'glass_blue', 'concrete_office' ], mid: [ 'deco', 'concrete_office', 'loft' ], low: [ 'loft', 'deco' ], shop: [ 'loft' ], typical: 26 } },
	{ name: 'Logan Square and the Parkway', ring: box( 39.9590, 39.9660, - 75.1830, - 75.1650 ), look: { ...row, mid: [ 'white_brick', 'prewar', 'concrete_office' ], towers: [ 'white_brick', 'concrete_office' ], typical: 11 } },
	{ name: 'Fairmount and Spring Garden', ring: box( 39.9610, 39.9760, - 75.1880, - 75.1600 ), look: { ...row, low: [ 'phl_row', 'phl_row', 'dc_row' ], house: [ 'phl_row' ], typical: 10, paint: { phl_row: [ ...RED, ...RED, ...BROWN ] } } },
	{ name: 'Northern Liberties and Fishtown', ring: [ [ 39.9560, - 75.1530 ], [ 39.9800, - 75.1450 ], [ 39.9900, - 75.1200 ], [ 39.9750, - 75.1130 ], [ 39.9560, - 75.1390 ] ], look: { ...row, mid: [ 'loft', 'glass_fins', 'loft' ], works: [ 'loft' ], typical: 8.5, paint: { phl_row: [ ...RED, ...RED, ...TAN, '#5a5c5e', '#d9d6cc', '#a9b2b0', '#7d8a94' ] } } },
	{ name: 'Penn and Drexel', ring: box( 39.9470, 39.9600, - 75.2060, - 75.1850 ), look: { homes: false, mid: [ 'loft', 'prewar', 'concrete_office' ], low: [ 'loft', 'dc_row' ], shop: [ 'loft' ], typical: 16, paint: { loft: [ ...RED, ...RED, ...STONE ], dc_row: [ ...RED, ...SCHIST ] } } },
	{ name: 'West Philadelphia', ring: box( 39.9350, 39.9800, - 75.2500, - 75.1950 ), look: { ...row, low: [ 'dc_row', 'phl_row' ], house: [ 'dc_row', 'phl_row', 'house_brick' ], typical: 9, paint: { dc_row: [ ...RED, ...SCHIST, ...TAN, ...BROWN ], phl_row: [ ...RED, ...TAN ] } } },
	{ name: 'South Philadelphia', ring: box( 39.9050, 39.9410, - 75.1950, - 75.1400 ), look: { ...row, typical: 7, paint: { phl_row: [ ...RED, ...RED, ...RED, ...TAN, ...BROWN, '#d9cbb0', '#c9c4ba' ] } } },
	{ name: 'North Philadelphia', ring: box( 39.9760, 40.0200, - 75.1800, - 75.1200 ), look: { ...row, works: [ 'loft' ], typical: 8, paint: { phl_row: [ ...RED, ...RED, ...BROWN, ...TAN ] } } },
];
