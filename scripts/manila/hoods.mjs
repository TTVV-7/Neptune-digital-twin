// What each part of Metro Manila is built of (see ../singapore/hoods.mjs for how this list goes).
// CITY_LOOKS=manila node scripts/make-looks.mjs puts these in the game's file.

const TILES = [ '#a4553c', '#94503a', '#b0644a', '#8a4836' ], SHEETS = [ '#8f9a9c', '#a4543f', '#7d6a5c', '#4f7a72', '#9a8f84', '#6d5a4e' ];
const glass = { homes: false, offices: [ 'glass_blue', 'glass_fins', 'glass_banded', 'glass_teal' ], towers: [ 'balcony_tower', 'glass_blue', 'tower_white', 'glass_fins' ], mid: [ 'glass_banded', 'tower_white', 'concrete_office' ], low: [ 'concrete_office', 'glass_banded' ] };
const villas = { typical: 8, broad: 1.2, low: [ 'pale' ], house: [ 'pale', 'house_stucco' ], paint: { pale: [ '#f1ece0', '#e9dfc9', '#efe6d2', '#ddd2bd' ] }, roof: { house: [ 10, 'hipped', 0.6, TILES ], low: [ 7, 'hipped', 0.5, TILES ] } };

export default [
	// The walled city: stone below, shuttered windows above, roofs of tile.
	{ name: 'Intramuros', ring: [ [ 14.5960, 120.9690 ], [ 14.5940, 120.9775 ], [ 14.5868, 120.9800 ], [ 14.5840, 120.9760 ], [ 14.5895, 120.9705 ] ], look: { homes: false, typical: 10, broad: 1.2, low: [ 'shuttered' ], mid: [ 'shuttered', 'pale' ], shop: [ 'shuttered' ], house: [ 'shuttered' ], paint: { shuttered: [ '#e6d6b8', '#d9c4a0', '#efe6d4', '#dfc9b0', '#cfc0a4' ] }, roof: { house: [ 10, 'hipped', 0.6, TILES ], low: [ 9, 'hipped', 0.55, TILES ] } } },
	{ name: 'Rizal Park', ring: [ [ 14.5868, 120.9750 ], [ 14.5868, 120.9860 ], [ 14.5790, 120.9860 ], [ 14.5790, 120.9730 ] ], look: { homes: false, typical: 13, broad: 1.2, low: [ 'pale' ], mid: [ 'pale', 'concrete_office' ], paint: { pale: [ '#efe9dc', '#e6dfcf', '#dcd5c6' ] } } },
	{ name: 'Binondo', ring: [ [ 14.6075, 120.9690 ], [ 14.6075, 120.9790 ], [ 14.5960, 120.9790 ], [ 14.5960, 120.9690 ] ], look: { shops: true, busy: true, homes: false, typical: 15, mid: [ 'thai_shop', 'concrete_office', 'tower_white' ] } },
	{ name: 'Quiapo and Santa Cruz', ring: [ [ 14.6100, 120.9790 ], [ 14.6060, 120.9920 ], [ 14.5950, 120.9920 ], [ 14.5950, 120.9790 ] ], look: { shops: true, busy: true, typical: 12.5 } },
	{ name: 'Tondo', ring: [ [ 14.6350, 120.9550 ], [ 14.6350, 120.9800 ], [ 14.6075, 120.9790 ], [ 14.6040, 120.9580 ] ], look: { typical: 7, broad: 1.3, roof: { house: [ 9, 'gabled', 0.42, SHEETS ] } } },
	{ name: 'Ermita and Malate', ring: [ [ 14.5790, 120.9750 ], [ 14.5790, 120.9905 ], [ 14.5600, 120.9950 ], [ 14.5600, 120.9830 ] ], look: { shops: true, busy: true, typical: 17, broad: 1.4, towers: [ 'balcony_tower', 'tower_white', 'slabs' ], mid: [ 'tower_white', 'concrete_office', 'thai_shop' ] } },
	{ name: 'The bayfront', ring: [ [ 14.5600, 120.9700 ], [ 14.5600, 120.9890 ], [ 14.5250, 120.9920 ], [ 14.5250, 120.9700 ] ], look: { ...glass, typical: 24, broad: 1 } },
	{ name: 'Rockwell', ring: [ [ 14.5690, 121.0330 ], [ 14.5690, 121.0400 ], [ 14.5610, 121.0400 ], [ 14.5610, 121.0330 ] ], look: { ...glass, typical: 50, broad: 1.1 } },
	{ name: 'Makati', ring: [ [ 14.5660, 121.0110 ], [ 14.5640, 121.0290 ], [ 14.5530, 121.0300 ], [ 14.5470, 121.0240 ], [ 14.5480, 121.0110 ] ], look: { ...glass, typical: 55, broad: 1.2 } },
	{ name: 'Bonifacio Global City', ring: [ [ 14.5600, 121.0430 ], [ 14.5600, 121.0590 ], [ 14.5400, 121.0590 ], [ 14.5400, 121.0430 ] ], look: { ...glass, typical: 50, broad: 1.1 } },
	{ name: 'Forbes Park and the walled villages', ring: [ [ 14.5560, 121.0290 ], [ 14.5600, 121.0430 ], [ 14.5330, 121.0430 ], [ 14.5330, 121.0130 ], [ 14.5470, 121.0130 ], [ 14.5470, 121.0240 ] ], look: { ...villas } },
	{ name: 'Ortigas', ring: [ [ 14.5930, 121.0520 ], [ 14.5930, 121.0680 ], [ 14.5740, 121.0680 ], [ 14.5740, 121.0520 ] ], look: { ...glass, typical: 45, broad: 1.2 } },
];
