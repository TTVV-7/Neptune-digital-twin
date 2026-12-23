// What each part of Singapore is built of, for all the buildings nothing else is known of (scripts/tokyo/hoods.mjs says how
// these are read). A row of shophouses is often one outline on the map: `broad: 1` keeps it low.
// CITY_LOOKS=singapore node scripts/make-looks.mjs puts them in the game's file.

const TILES = [ '#a65f45', '#9b5a42', '#b36b4e', '#8f5240', '#a97459' ];
const shophouses = { shops: true, homes: false, typical: 10.5, broad: 1, low: [ 'sg_shophouse' ], shop: [ 'sg_shophouse' ], brick: [ 'sg_shophouse' ], roof: { low: [ 9, 'hipped', 0.5, TILES ] } };
const glass = { homes: false, offices: [ 'glass_fins', 'glass_blue', 'glass_banded', 'glass_blue' ], towers: [ 'glass_blue', 'glass_fins', 'balcony_tower' ] };
const estate = { typical: 11, broad: 3.4, mid: [ 'sg_hdb' ], towers: [ 'sg_hdb', 'sg_hdb', 'sg_hdb', 'balcony_tower' ] };

export default [
	{ name: 'The Raffles block', ring: [ [ 1.2966, 103.8542 ], [ 1.2956, 103.8558 ], [ 1.2936, 103.8545 ], [ 1.2946, 103.8529 ] ], look: { ...shophouses, shops: false, paint: { sg_shophouse: [ '#f8f5ee', '#f5f1e8' ] } } },
	{ name: 'Chinatown and Ann Siang Hill', ring: [ [ 1.2872, 103.8420 ], [ 1.2860, 103.8475 ], [ 1.2795, 103.8480 ], [ 1.2775, 103.8430 ], [ 1.2800, 103.8395 ] ], look: { ...shophouses, busy: true } },
	{ name: 'Tanjong Pagar and Duxton', ring: [ [ 1.2800, 103.8395 ], [ 1.2775, 103.8440 ], [ 1.2750, 103.8430 ], [ 1.2745, 103.8390 ] ], look: { ...shophouses, offices: glass.offices } },
	{ name: 'Little India', ring: [ [ 1.3130, 103.8480 ], [ 1.3130, 103.8590 ], [ 1.3040, 103.8570 ], [ 1.3040, 103.8480 ] ], look: { ...shophouses, busy: true, paint: { sg_shophouse: [ '#f4d98f', '#a9cdd0', '#e8a08e', '#cfe0a8', '#f2b46a', '#e6a9c0', '#9fc4e0', '#f1e6cc', '#d9b8dc' ] } } },
	{ name: 'Kampong Glam and Bugis', ring: [ [ 1.3050, 103.8545 ], [ 1.3050, 103.8630 ], [ 1.2985, 103.8630 ], [ 1.2985, 103.8545 ] ], look: { ...shophouses, busy: true } },
	{ name: 'Clarke Quay and Boat Quay', ring: [ [ 1.2920, 103.8440 ], [ 1.2920, 103.8500 ], [ 1.2850, 103.8505 ], [ 1.2865, 103.8440 ] ], look: { ...shophouses, busy: true } },
	{ name: 'Raffles Place and Marina Bay', ring: [ [ 1.2900, 103.8475 ], [ 1.2900, 103.8640 ], [ 1.2690, 103.8640 ], [ 1.2720, 103.8440 ], [ 1.2795, 103.8480 ] ], look: { ...glass, typical: 40, broad: 1.4, mid: [ 'glass_banded', 'concrete_office' ], low: [ 'concrete_office', 'pale' ] } },
	{ name: 'City Hall and Bras Basah', ring: [ [ 1.3010, 103.8460 ], [ 1.3010, 103.8620 ], [ 1.2890, 103.8620 ], [ 1.2890, 103.8460 ] ], look: { ...glass, typical: 15, broad: 1.3, low: [ 'pale', 'sg_shophouse' ], mid: [ 'concrete_office', 'pale' ], paint: { pale: [ '#f3f0e6', '#ece6d6', '#f6f3ea' ] } } },
	{ name: 'Orchard Road', ring: [ [ 1.3110, 103.8240 ], [ 1.3080, 103.8420 ], [ 1.2990, 103.8460 ], [ 1.2990, 103.8300 ], [ 1.3050, 103.8240 ] ], look: { ...glass, shops: true, typical: 26, broad: 1.4, mid: [ 'glass_banded', 'concrete_office', 'balcony_tower' ], low: [ 'concrete_office', 'glass_banded' ] } },
	{ name: 'Emerald Hill and Cairnhill', ring: [ [ 1.3090, 103.8370 ], [ 1.3090, 103.8410 ], [ 1.3020, 103.8410 ], [ 1.3020, 103.8370 ] ], look: { ...shophouses, shops: false } },
	{ name: 'River Valley and Robertson Quay', ring: [ [ 1.2990, 103.8300 ], [ 1.2990, 103.8460 ], [ 1.2880, 103.8440 ], [ 1.2880, 103.8300 ] ], look: { typical: 28, broad: 1.6, towers: [ 'balcony_tower', 'glass_blue' ], mid: [ 'balcony_tower', 'concrete_office' ] } },
	{ name: 'Joo Chiat and Katong', ring: [ [ 1.3190, 103.8960 ], [ 1.3190, 103.9080 ], [ 1.3010, 103.9110 ], [ 1.3010, 103.8960 ] ], look: { ...shophouses, homes: undefined, typical: 9, paint: { sg_shophouse: [ '#a9cdd0', '#f0b9c0', '#cfe0a8', '#f4d98f', '#f1e6cc', '#b7cfe0', '#e8b3a6', '#f6f2ea' ] } } },
	{ name: 'Geylang', ring: [ [ 1.3190, 103.8720 ], [ 1.3190, 103.8960 ], [ 1.3080, 103.8960 ], [ 1.3080, 103.8720 ] ], look: { ...shophouses, typical: 11, broad: 1.3 } },
	{ name: 'Tiong Bahru', ring: [ [ 1.2880, 103.8280 ], [ 1.2880, 103.8350 ], [ 1.2820, 103.8350 ], [ 1.2820, 103.8280 ] ], look: { shops: true, homes: false, typical: 12, broad: 1.1, low: [ 'pale' ], paint: { pale: [ '#f6f3ec', '#f1ede2' ] }, roof: { low: [ 3, 'hipped', 0.35, TILES ] } } },
	// Villas in gardens.
	{ name: 'Bukit Timah, Holland and Tanglin', ring: [ [ 1.3450, 103.7750 ], [ 1.3450, 103.8300 ], [ 1.3050, 103.8260 ], [ 1.3050, 103.7850 ] ], look: { typical: 8.5, broad: 1.2, low: [ 'pale' ] } },
	{ name: 'Sentosa', ring: [ [ 1.2620, 103.8050 ], [ 1.2620, 103.8450 ], [ 1.2380, 103.8500 ], [ 1.2380, 103.8050 ] ], look: { typical: 9, broad: 1.4, low: [ 'pale' ] } },
	// The housing estates: a dozen floors, white, in rows.
	{ name: 'Toa Payoh and Bishan', ring: [ [ 1.3600, 103.8350 ], [ 1.3600, 103.8640 ], [ 1.3270, 103.8640 ], [ 1.3270, 103.8400 ] ], look: { ...estate } },
	{ name: 'Queenstown and Bukit Merah', ring: [ [ 1.3080, 103.7850 ], [ 1.3080, 103.8050 ], [ 1.2880, 103.8280 ], [ 1.2700, 103.8380 ], [ 1.2720, 103.8000 ], [ 1.2900, 103.7850 ] ], look: { ...estate } },
	{ name: 'Kallang, Geylang Bahru and MacPherson', ring: [ [ 1.3350, 103.8590 ], [ 1.3350, 103.8950 ], [ 1.3130, 103.8950 ], [ 1.3130, 103.8590 ] ], look: { ...estate } },
	{ name: 'Marine Parade, Bedok and Tampines', ring: [ [ 1.3650, 103.9100 ], [ 1.3650, 103.9650 ], [ 1.2980, 103.9500 ], [ 1.2980, 103.9110 ] ], look: { ...estate } },
];
