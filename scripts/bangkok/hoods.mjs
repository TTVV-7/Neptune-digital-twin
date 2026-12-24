// What each part of Bangkok is built of (see ../shanghai/hoods.mjs for how this list goes).
// CITY_LOOKS=bangkok node scripts/make-looks.mjs puts these in the game's file.

const CREAM = [ '#efe2bd', '#e9d49a', '#f1ede2', '#e6d9b8', '#dfe0cf', '#e8d0b4' ], FADED = [ '#d9d2c0', '#cfc6b6', '#c9d8d6', '#e3bfb4', '#dcdcd4', '#d6b98f', '#b9cfc0' ];
const ORANGE = [ '#b8582f', '#a84f2a', '#c4663a' ], TEMPLE = { homes: false, shops: false, mid: [ 'pale' ], low: [ 'pale' ], shop: [ 'pale' ], house: [ 'pale' ], paint: { pale: [ '#f4f1e8', '#efeadd' ] }, roof: { house: [ 10, 'gabled', 1.15, ORANGE ], low: [ 10, 'gabled', 1.15, ORANGE ] } };

export default [
	{ name: 'The Grand Palace', ring: [ [ 13.7527, 100.4895 ], [ 13.7527, 100.4943 ], [ 13.7482, 100.4943 ], [ 13.7482, 100.4893 ] ], look: { ...TEMPLE, typical: 9 } },
	{ name: 'Wat Pho', ring: [ [ 13.7482, 100.4910 ], [ 13.7482, 100.4945 ], [ 13.7443, 100.4945 ], [ 13.7443, 100.4910 ] ], look: { ...TEMPLE, typical: 8 } },
	{ name: 'Wat Arun', ring: [ [ 13.7455, 100.4860 ], [ 13.7455, 100.4900 ], [ 13.7425, 100.4900 ], [ 13.7425, 100.4860 ] ], look: { ...TEMPLE, typical: 7 } },
	{ name: 'Wat Suthat', ring: [ [ 13.7517, 100.5000 ], [ 13.7517, 100.5023 ], [ 13.7497, 100.5023 ], [ 13.7497, 100.5000 ] ], look: { ...TEMPLE, typical: 8 } },
	// Rama V's shophouses of two and three floors round the palace.
	{ name: 'Rattanakosin', ring: [ [ 13.7660, 100.4920 ], [ 13.7600, 100.5080 ], [ 13.7480, 100.5060 ], [ 13.7400, 100.4980 ], [ 13.7430, 100.4930 ], [ 13.7580, 100.4880 ] ], look: { shops: true, typical: 9.5, paint: { thai_shop: CREAM } } },
	{ name: 'Khao San and Banglamphu', ring: [ [ 13.7660, 100.4920 ], [ 13.7660, 100.5030 ], [ 13.7570, 100.5030 ], [ 13.7570, 100.4930 ] ], look: { shops: true, busy: true, typical: 11 } },
	{ name: 'Chinatown', ring: [ [ 13.7480, 100.4980 ], [ 13.7480, 100.5120 ], [ 13.7400, 100.5180 ], [ 13.7330, 100.5140 ], [ 13.7390, 100.4990 ] ], look: { shops: true, busy: true, typical: 16, paint: { thai_shop: FADED } } },
	{ name: 'Bang Rak and Silom', ring: [ [ 13.7330, 100.5140 ], [ 13.7330, 100.5400 ], [ 13.7170, 100.5400 ], [ 13.7170, 100.5120 ] ], look: { shops: true, busy: true, typical: 17, towers: [ 'glass_blue', 'tower_white', 'glass_fins' ], mid: [ 'thai_shop', 'glass_banded', 'tower_white' ] } },
	{ name: 'Siam and Ratchaprasong', ring: [ [ 13.7540, 100.5260 ], [ 13.7540, 100.5480 ], [ 13.7400, 100.5480 ], [ 13.7400, 100.5260 ] ], look: { shops: true, busy: true, typical: 20, towers: [ 'glass_blue', 'tower_white', 'glass_fins' ], mid: [ 'glass_banded', 'thai_shop' ] } },
	{ name: 'Sukhumvit', ring: [ [ 13.7450, 100.5480 ], [ 13.7450, 100.5900 ], [ 13.7200, 100.5900 ], [ 13.7200, 100.5480 ] ], look: { typical: 15, towers: [ 'balcony_tower', 'tower_white', 'point_tower', 'glass_blue' ], mid: [ 'tower_white', 'balcony_tower', 'thai_shop' ] } },
	{ name: 'Dusit', ring: [ [ 13.7850, 100.4980 ], [ 13.7850, 100.5250 ], [ 13.7660, 100.5250 ], [ 13.7660, 100.4980 ] ], look: { typical: 9, paint: { thai_shop: CREAM } } },
	// Thonburi, over the river: low houses along the canals.
	{ name: 'Thonburi', ring: [ [ 13.7850, 100.4400 ], [ 13.7850, 100.4900 ], [ 13.7580, 100.4870 ], [ 13.7430, 100.4880 ], [ 13.7380, 100.4960 ], [ 13.7200, 100.5080 ], [ 13.7000, 100.4900 ], [ 13.7000, 100.4400 ] ], look: { typical: 8.5 } },
];
