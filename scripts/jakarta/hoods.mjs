// What each part of Jakarta is built of (see ../singapore/hoods.mjs for how this list goes).
// CITY_LOOKS=jakarta node scripts/make-looks.mjs puts these in the game's file.

const TILES = [ '#a85a3c', '#9b5038', '#b5694a', '#8a4632', '#a9705a' ], WHITE = [ '#f3efe4', '#ece6d6', '#f6f3ea', '#e6dcc6' ];
const glass = { homes: false, offices: [ 'glass_blue', 'glass_fins', 'glass_banded', 'glass_blue' ], towers: [ 'glass_blue', 'glass_fins', 'tower_white', 'glass_banded' ], mid: [ 'glass_banded', 'concrete_office' ], low: [ 'concrete_office', 'pale' ] };
const villas = { typical: 8, broad: 1.2, low: [ 'pale' ], house: [ 'pale' ], paint: { pale: WHITE }, roof: { house: [ 10, 'hipped', 0.65, TILES ], low: [ 9, 'hipped', 0.6, TILES ] } };

export default [
	// Batavia: white walls, green shutters, steep tiled roofs round the old town hall's square.
	{ name: 'Kota Tua', ring: [ [ - 6.1260, 106.8060 ], [ - 6.1260, 106.8170 ], [ - 6.1395, 106.8170 ], [ - 6.1395, 106.8060 ] ], look: { homes: false, typical: 11, broad: 1.1, low: [ 'shuttered' ], mid: [ 'shuttered', 'concrete_office' ], shop: [ 'shuttered', 'thai_shop' ], house: [ 'shuttered' ], paint: { shuttered: [ '#f3efe4', '#ebe3d0', '#e9dcc0', '#f6f3ea' ] }, roof: { house: [ 10, 'hipped', 0.85, TILES ], low: [ 9, 'hipped', 0.75, TILES ] } } },
	{ name: 'Glodok', ring: [ [ - 6.1395, 106.8080 ], [ - 6.1395, 106.8200 ], [ - 6.1530, 106.8220 ], [ - 6.1530, 106.8080 ] ], look: { shops: true, busy: true, homes: false, typical: 12.5, low: [ 'thai_shop' ], mid: [ 'thai_shop', 'concrete_office' ] } },
	{ name: 'Pasar Baru', ring: [ [ - 6.1580, 106.8290 ], [ - 6.1580, 106.8430 ], [ - 6.1690, 106.8430 ], [ - 6.1690, 106.8290 ] ], look: { shops: true, busy: true, typical: 11.5 } },
	{ name: 'Merdeka Square', ring: [ [ - 6.1660, 106.8180 ], [ - 6.1660, 106.8290 ], [ - 6.1690, 106.8380 ], [ - 6.1840, 106.8350 ], [ - 6.1840, 106.8180 ] ], look: { homes: false, typical: 20, broad: 1.3, offices: [ 'concrete_office', 'glass_banded', 'glass_blue' ], mid: [ 'concrete_office', 'glass_banded' ], low: [ 'pale', 'concrete_office' ], paint: { pale: WHITE }, roof: { low: [ 6, 'hipped', 0.5, TILES ] } } },
	// The spine: glass on both sides of Thamrin and Sudirman, from the fountain to the stadium's gate.
	{ name: 'Thamrin and Sudirman', ring: [ [ - 6.1840, 106.8195 ], [ - 6.1840, 106.8265 ], [ - 6.2030, 106.8265 ], [ - 6.2160, 106.8230 ], [ - 6.2330, 106.8135 ], [ - 6.2400, 106.8010 ], [ - 6.2270, 106.7985 ], [ - 6.2110, 106.8140 ], [ - 6.2000, 106.8190 ] ], look: { ...glass, typical: 60, broad: 1.2 } },
	{ name: 'Kuningan', ring: [ [ - 6.2080, 106.8255 ], [ - 6.2080, 106.8370 ], [ - 6.2420, 106.8370 ], [ - 6.2420, 106.8200 ] ], look: { ...glass, typical: 26, broad: 2, low: [ 'pale', 'concrete_office' ] } },
	{ name: 'Menteng', ring: [ [ - 6.1870, 106.8265 ], [ - 6.1870, 106.8480 ], [ - 6.2080, 106.8480 ], [ - 6.2080, 106.8265 ] ], look: { ...villas } },
	{ name: 'Kebayoran Baru', ring: [ [ - 6.2350, 106.7880 ], [ - 6.2350, 106.8010 ], [ - 6.2400, 106.8130 ], [ - 6.2620, 106.8130 ], [ - 6.2620, 106.7880 ] ], look: { ...villas } },
	{ name: 'Kemayoran', ring: [ [ - 6.1400, 106.8420 ], [ - 6.1400, 106.8620 ], [ - 6.1620, 106.8580 ], [ - 6.1620, 106.8420 ] ], look: { typical: 16, broad: 2, towers: [ 'balcony_tower', 'tower_white', 'point_tower' ], mid: [ 'tower_white', 'concrete_office' ] } },
	{ name: 'Tanah Abang', ring: [ [ - 6.1840, 106.8070 ], [ - 6.1840, 106.8195 ], [ - 6.2000, 106.8190 ], [ - 6.2070, 106.8070 ] ], look: { shops: true, busy: true, typical: 10 } },
	{ name: 'Ancol and the harbours', ring: [ [ - 6.1050, 106.7950 ], [ - 6.1050, 106.8900 ], [ - 6.1260, 106.8900 ], [ - 6.1260, 106.7950 ] ], look: { typical: 8.5, broad: 1.2 } },
];
