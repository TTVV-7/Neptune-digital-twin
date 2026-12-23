// What each part of Hong Kong is built of, for all the buildings nothing else is known of (scripts/tokyo/hoods.mjs says how
// these are read). The open map has the height of one building in twenty there: `typical` and `broad` are what the rest go by.
// CITY_LOOKS=hong-kong node scripts/make-looks.mjs puts them in the game's file.

const GLASSY = { homes: false, offices: [ 'glass_fins', 'glass_blue', 'glass_banded', 'glass_dark' ], towers: [ 'glass_blue', 'glass_banded', 'hk_estate', 'glass_fins' ] };
const old = { shops: true, homes: false, low: [ 'hk_flats' ], shop: [ 'hk_flats' ], mid: [ 'hk_flats' ], towers: [ 'hk_flats', 'hk_estate' ] };
const FADED = [ '#c9c3b6', '#b9b4aa', '#dcc6b0', '#a9a59b', '#bfc6c0', '#d5b8a6', '#c2b08e', '#d8d0be' ];
const PINKS = [ '#e6ddcc', '#dcc3b2', '#d8b3a4', '#e9d2c0', '#d3dad6', '#c9d3da', '#e3cfa8' ];

export default [
	{ name: 'Central and Admiralty', ring: [ [ 22.2885, 114.1545 ], [ 22.2830, 114.1680 ], [ 22.2765, 114.1680 ], [ 22.2790, 114.1560 ], [ 22.2840, 114.1520 ] ], look: { ...GLASSY, shops: true, typical: 48, broad: 1.6, mid: [ 'glass_banded', 'concrete_office', 'hk_flats' ], low: [ 'concrete_office', 'hk_flats' ], shop: [ 'hk_flats', 'concrete_office' ] } },
	{ name: 'Sheung Wan and Sai Ying Pun', ring: [ [ 22.2900, 114.1350 ], [ 22.2885, 114.1545 ], [ 22.2820, 114.1540 ], [ 22.2835, 114.1350 ] ], look: { ...old, typical: 34, broad: 2 } },
	{ name: 'Kennedy Town', ring: [ [ 22.2890, 114.1200 ], [ 22.2890, 114.1350 ], [ 22.2800, 114.1350 ], [ 22.2790, 114.1200 ] ], look: { ...old, typical: 36, broad: 2.2 } },
	{ name: 'The Peak', ring: [ [ 22.2745, 114.1380 ], [ 22.2720, 114.1650 ], [ 22.2600, 114.1650 ], [ 22.2600, 114.1380 ] ], look: { typical: 8, broad: 1.2, low: [ 'pale' ], mid: [ 'hk_estate' ], shop: [ 'pale' ] } },
	{ name: 'The Mid-Levels', ring: [ [ 22.2835, 114.1350 ], [ 22.2820, 114.1540 ], [ 22.2765, 114.1660 ], [ 22.2720, 114.1650 ], [ 22.2745, 114.1380 ] ], look: { homes: false, typical: 72, broad: 1.4, mid: [ 'hk_estate' ], low: [ 'hk_estate', 'hk_flats' ], paint: { hk_estate: PINKS } } },
	{ name: 'Wan Chai', ring: [ [ 22.2845, 114.1680 ], [ 22.2830, 114.1800 ], [ 22.2740, 114.1800 ], [ 22.2745, 114.1660 ] ], look: { ...old, busy: true, typical: 38, broad: 2, offices: GLASSY.offices } },
	{ name: 'Causeway Bay', ring: [ [ 22.2845, 114.1800 ], [ 22.2845, 114.1905 ], [ 22.2760, 114.1905 ], [ 22.2750, 114.1800 ] ], look: { ...old, busy: true, typical: 38, broad: 2, offices: GLASSY.offices } },
	{ name: 'Happy Valley and Tai Hang', ring: [ [ 22.2760, 114.1780 ], [ 22.2800, 114.1980 ], [ 22.2620, 114.1950 ], [ 22.2620, 114.1780 ] ], look: { typical: 42, broad: 1.8, homes: false, low: [ 'hk_flats' ], mid: [ 'hk_estate', 'hk_flats' ] } },
	{ name: 'North Point, Quarry Bay and Tai Koo', ring: [ [ 22.2960, 114.1890 ], [ 22.2910, 114.2250 ], [ 22.2790, 114.2250 ], [ 22.2800, 114.1890 ] ], look: { ...old, typical: 42, broad: 2.1 } },
	{ name: 'Shau Kei Wan and Chai Wan', ring: [ [ 22.2900, 114.2200 ], [ 22.2800, 114.2500 ], [ 22.2560, 114.2500 ], [ 22.2700, 114.2200 ] ], look: { ...old, typical: 38, broad: 2.2 } },
	{ name: 'Aberdeen and Ap Lei Chau', ring: [ [ 22.2550, 114.1450 ], [ 22.2550, 114.1750 ], [ 22.2380, 114.1750 ], [ 22.2380, 114.1450 ] ], look: { typical: 40, broad: 2.2, homes: false } },
	// Kowloon.
	{ name: 'Tsim Sha Tsui', ring: [ [ 22.3045, 114.1650 ], [ 22.3045, 114.1810 ], [ 22.2920, 114.1810 ], [ 22.2920, 114.1660 ] ], look: { ...old, busy: true, typical: 34, broad: 1.6, offices: GLASSY.offices } },
	{ name: 'West Kowloon', ring: [ [ 22.3090, 114.1520 ], [ 22.3090, 114.1645 ], [ 22.2990, 114.1660 ], [ 22.2990, 114.1520 ] ], look: { ...GLASSY, typical: 24, broad: 1.4 } },
	{ name: 'Jordan, Yau Ma Tei and Mong Kok', ring: [ [ 22.3265, 114.1640 ], [ 22.3240, 114.1755 ], [ 22.3040, 114.1755 ], [ 22.3040, 114.1650 ] ], look: { ...old, busy: true, typical: 28, broad: 1.7, paint: { hk_flats: FADED } } },
	{ name: 'Tai Kok Tsui and Olympic', ring: [ [ 22.3270, 114.1560 ], [ 22.3265, 114.1645 ], [ 22.3090, 114.1650 ], [ 22.3090, 114.1560 ] ], look: { ...old, typical: 34, broad: 2.5, paint: { hk_flats: FADED } } },
	{ name: 'Sham Shui Po and Cheung Sha Wan', ring: [ [ 22.3420, 114.1480 ], [ 22.3380, 114.1700 ], [ 22.3265, 114.1680 ], [ 22.3265, 114.1520 ] ], look: { ...old, busy: true, typical: 24, broad: 2.2, paint: { hk_flats: FADED } } },
	{ name: 'Kowloon Tong and Ho Man Tin', ring: [ [ 22.3420, 114.1700 ], [ 22.3420, 114.1860 ], [ 22.3240, 114.1860 ], [ 22.3240, 114.1755 ] ], look: { typical: 9, broad: 1.4, low: [ 'pale', 'hk_flats' ], mid: [ 'hk_estate' ] } },
	{ name: 'Hung Hom, To Kwa Wan and Kowloon City', ring: [ [ 22.3340, 114.1800 ], [ 22.3340, 114.1980 ], [ 22.3010, 114.1950 ], [ 22.3010, 114.1810 ] ], look: { ...old, typical: 25, broad: 2.2, paint: { hk_flats: FADED } } },
	{ name: 'Kwun Tong and Kowloon Bay', ring: [ [ 22.3260, 114.2020 ], [ 22.3200, 114.2320 ], [ 22.3020, 114.2320 ], [ 22.3080, 114.2020 ] ], look: { homes: false, typical: 40, broad: 1.4, low: [ 'concrete_office', 'hk_flats' ], mid: [ 'concrete_office', 'hk_flats' ], towers: [ 'hk_estate', 'concrete_office' ], offices: [ 'glass_banded', 'concrete_office', 'glass_fins' ] } },
	{ name: 'The estates of the north and east', ring: [ [ 22.3800, 114.1000 ], [ 22.3800, 114.2400 ], [ 22.3200, 114.2400 ], [ 22.3260, 114.2000 ], [ 22.3420, 114.1860 ], [ 22.3420, 114.1000 ] ], look: { typical: 24, broad: 3, mid: [ 'hk_estate' ], low: [ 'hk_flats', 'concrete_office' ], paint: { hk_estate: PINKS } } },
];
