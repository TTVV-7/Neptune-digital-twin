// What each part of Las Vegas is built of: for all the buildings nothing else is known of. `look` is as a part of
// regions.js's, for what differs from the city as a whole; the first ring a building is in counts. Corners are
// [ latitude, longitude ]. CITY_LOOKS=las-vegas node scripts/make-looks.mjs puts these in the game's file.

const box = ( south, north, west, east ) => [ [ north, west ], [ north, east ], [ south, east ], [ south, west ] ];
const PALE = [ '#f1e8d6', '#e9dcc0', '#e2c892', '#d8b27a', '#f4f0e6' ], LOUD = [ '#c9584a', '#e9b44a', '#4f9aa6', '#e6dcc6', '#b0507a', '#7fb09a', '#d98a4a' ];
const strip = { shops: true, busy: true, homes: false, offices: [ 'lv_tower' ], towers: [ 'lv_tower' ], mid: [ 'lv_tower', 'lv_casino' ], low: [ 'lv_casino' ], shop: [ 'lv_casino' ], works: [ 'lv_casino' ], brick: [ 'lv_casino' ], stone: [ 'lv_casino' ], roof: {}, paint: { lv_casino: PALE } };

export default [
	{ name: 'The Strip', ring: [ [ 36.1480, - 115.1620 ], [ 36.1480, - 115.1480 ], [ 36.1290, - 115.1580 ], [ 36.1000, - 115.1650 ], [ 36.0850, - 115.1680 ], [ 36.0850, - 115.1820 ], [ 36.1290, - 115.1740 ] ], look: strip },
	{ name: 'Fremont Street', ring: [ [ 36.1745, - 115.1490 ], [ 36.1745, - 115.1420 ], [ 36.1660, - 115.1330 ], [ 36.1630, - 115.1370 ], [ 36.1680, - 115.1490 ] ], look: { ...strip, paint: { lv_casino: [ ...PALE, ...LOUD ] } } },
	{ name: 'The Arts District', ring: box( 36.1530, 36.1680, - 115.1620, - 115.1440 ), look: { shops: true, busy: true, homes: false, mid: [ 'glass_banded', 'stucco_apartments' ], low: [ 'la_strip', 'industrial' ], shop: [ 'la_strip' ], works: [ 'la_strip' ], paint: { la_strip: [ ...LOUD, '#e6d8bf' ] } } },
	{ name: 'Las Vegas Boulevard North and the motels', ring: box( 36.1450, 36.1660, - 115.1560, - 115.1300 ), look: { shops: true, low: [ 'la_strip', 'stucco_apartments' ], shop: [ 'la_strip' ], paint: { la_strip: [ ...LOUD, ...PALE ], stucco_apartments: [ ...PALE, '#b9ccc4', '#d9a48a' ] } } },
	{ name: 'West of the freeway', ring: box( 36.0800, 36.1500, - 115.2200, - 115.1780 ), look: { shops: true, offices: [ 'lv_tower', 'glass_blue' ], towers: [ 'lv_tower', 'glass_fins', 'glass_banded' ], low: [ 'la_strip', 'industrial', 'la_strip' ], works: [ 'industrial' ] } },
];
