// What each part of Miami is built of: for all the buildings nothing else is known of. `look` is as a part of
// regions.js's, for what differs from the city as a whole; the first ring a building is in counts. (Nearly every building's
// height is in the open map here.) Corners are [ latitude, longitude ]. CITY_LOOKS=miami node scripts/make-looks.mjs puts these in the game's file.

const ICE = [ '#f6f0e2', '#f5cfc0', '#bfe3d6', '#f6e3a4', '#f8f4ec', '#f2b9a6', '#c6dcec', '#f4efe6', '#e8c6d8', '#fadcb4', '#d8e8c4', '#ffffff' ];
const WHITES = [ '#fbfaf6', '#f2f0ea', '#e8e6e0', '#f6f2e8', '#d9d8d4' ];
const HOT = [ '#f2c25a', '#e98a6a', '#7cc2b8', '#f4e7c4', '#e8a0a0', '#8fb8d8', '#f7efe0', '#d8c46a', '#c98a9a' ];
const deco = { offices: [ 'south_beach' ], towers: [ 'south_beach', 'miami_condo' ], mid: [ 'south_beach' ], low: [ 'south_beach' ], shop: [ 'south_beach' ], brick: [ 'south_beach' ], stone: [ 'south_beach' ], homes: false, paint: { south_beach: ICE } };
const condos = { offices: [ 'miami_condo', 'glass_fins' ], towers: [ 'miami_condo' ], mid: [ 'miami_condo', 'miami_condo', 'stucco_apartments' ], brick: [ 'miami_condo' ] };
const glass = { offices: [ 'glass_fins', 'glass_blue', 'glass_banded' ], towers: [ 'miami_condo', 'miami_condo', 'glass_fins', 'miami_condo', 'glass_blue' ], mid: [ 'miami_condo', 'glass_banded', 'concrete_office' ] };
const painted = { shops: true, homes: false, offices: [ 'glass_banded' ], towers: [ 'miami_condo', 'glass_banded' ], mid: [ 'industrial', 'glass_banded' ], low: [ 'industrial' ], shop: [ 'industrial' ], brick: [ 'industrial' ], stone: [ 'industrial' ], works: [ 'industrial' ] };

export default [
	// The beach.
	{ name: 'South of Fifth', ring: [ [ 25.7742, - 80.1430 ], [ 25.7742, - 80.1290 ], [ 25.7600, - 80.1290 ], [ 25.7600, - 80.1430 ] ], look: { ...deco, offices: [ 'miami_condo' ], towers: [ 'miami_condo' ] } },
	{ name: 'Ocean Drive and Collins Avenue', ring: [ [ 25.7950, - 80.1335 ], [ 25.7950, - 80.1260 ], [ 25.7742, - 80.1290 ], [ 25.7742, - 80.1345 ] ], look: { ...deco, shops: true } },
	{ name: 'Lincoln Road', ring: [ [ 25.7925, - 80.1430 ], [ 25.7925, - 80.1290 ], [ 25.7890, - 80.1290 ], [ 25.7890, - 80.1430 ] ], look: { ...deco, shops: true } },
	{ name: 'Flamingo and Espanola Way', ring: [ [ 25.7950, - 80.1445 ], [ 25.7950, - 80.1290 ], [ 25.7742, - 80.1290 ], [ 25.7742, - 80.1430 ] ], look: { ...deco, low: [ 'south_beach', 'south_beach', 'stucco_apartments' ], paint: { south_beach: ICE, stucco_apartments: ICE } } },
	{ name: 'Collins Avenue, Mid-Beach to North Beach', ring: [ [ 25.8800, - 80.1240 ], [ 25.8800, - 80.1170 ], [ 25.7950, - 80.1240 ], [ 25.7950, - 80.1300 ], [ 25.8250, - 80.1240 ] ], look: { ...condos, homes: false, offices: [ 'miami_condo' ], low: [ 'south_beach' ], shop: [ 'south_beach' ] } },
	{ name: 'North Beach', ring: [ [ 25.8800, - 80.1420 ], [ 25.8800, - 80.1170 ], [ 25.8480, - 80.1170 ], [ 25.8480, - 80.1420 ] ], look: { mid: [ 'south_beach', 'miami_condo' ], low: [ 'south_beach', 'stucco_apartments' ], shop: [ 'south_beach' ], paint: { south_beach: ICE } } },
	{ name: 'The islands and the beach\'s bay side', ring: [ [ 25.8480, - 80.1800 ], [ 25.8480, - 80.1200 ], [ 25.7740, - 80.1430 ], [ 25.7740, - 80.1800 ] ], look: { ...condos, paint: { house_stucco: WHITES } } },
	{ name: 'Key Biscayne', ring: [ [ 25.7480, - 80.1950 ], [ 25.7480, - 80.1400 ], [ 25.6600, - 80.1400 ], [ 25.6600, - 80.1950 ] ], look: { ...condos, paint: { house_stucco: WHITES } } },
	// The mainland's shore, south to north.
	{ name: 'Brickell', ring: [ [ 25.7702, - 80.1990 ], [ 25.7702, - 80.1830 ], [ 25.7530, - 80.1890 ], [ 25.7480, - 80.2060 ], [ 25.7530, - 80.2060 ] ], look: { ...glass, homes: false, low: [ 'miami_condo', 'stucco_apartments' ], shop: [ 'glass_banded', 'miami_condo' ] } },
	{ name: 'Downtown', ring: [ [ 25.7840, - 80.1985 ], [ 25.7840, - 80.1820 ], [ 25.7702, - 80.1830 ], [ 25.7702, - 80.1985 ] ], look: { shops: true, homes: false, offices: [ 'glass_blue', 'concrete_office', 'glass_fins', 'glass_banded' ], towers: [ 'miami_condo', 'glass_fins', 'concrete_office' ], mid: [ 'concrete_office', 'south_beach', 'stucco_apartments' ], low: [ 'south_beach', 'pale' ], shop: [ 'south_beach', 'pale' ], paint: { south_beach: [ '#f4efe6', '#efe0c4', '#e9d3b8', '#dfe6e2', '#f7f3ea' ] } } },
	{ name: 'Wynwood', ring: [ [ 25.8080, - 80.2065 ], [ 25.8080, - 80.1935 ], [ 25.7950, - 80.1935 ], [ 25.7950, - 80.2065 ] ], look: { ...painted, busy: true } },
	{ name: 'Design District', ring: [ [ 25.8165, - 80.1985 ], [ 25.8165, - 80.1895 ], [ 25.8080, - 80.1895 ], [ 25.8080, - 80.1985 ] ], look: { shops: true, homes: false, offices: [ 'glass_banded' ], mid: [ 'glass_banded', 'pale', 'concrete_office' ], low: [ 'pale', 'glass_banded', 'pale' ], shop: [ 'pale', 'glass_banded' ], paint: { pale: WHITES } } },
	{ name: 'Edgewater and Midtown', ring: [ [ 25.8165, - 80.1945 ], [ 25.8165, - 80.1830 ], [ 25.7840, - 80.1830 ], [ 25.7840, - 80.1945 ] ], look: { ...glass } },
	// Inland.
	{ name: 'Little Havana', ring: [ [ 25.7790, - 80.2480 ], [ 25.7790, - 80.2030 ], [ 25.7600, - 80.2030 ], [ 25.7600, - 80.2480 ] ], look: { mid: [ 'stucco_apartments', 'south_beach' ], low: [ 'stucco_apartments', 'pale', 'stucco_apartments' ], shop: [ 'pale', 'south_beach' ], paint: { pale: HOT, south_beach: HOT, stucco_apartments: [ ...HOT, '#f6f2ea' ], house_stucco: [ ...HOT, '#f7f3ea', '#f1dfc2' ] } } },
	{ name: 'Allapattah and Overtown', ring: [ [ 25.8200, - 80.2400 ], [ 25.8200, - 80.1985 ], [ 25.7790, - 80.1985 ], [ 25.7790, - 80.2400 ] ], look: { low: [ 'stucco_apartments', 'pale' ], shop: [ 'pale' ], mid: [ 'stucco_apartments', 'concrete_office' ], works: [ 'industrial' ], paint: { pale: HOT, stucco_apartments: HOT } } },
	{ name: 'Little Haiti and Little River', ring: [ [ 25.8600, - 80.2100 ], [ 25.8600, - 80.1850 ], [ 25.8165, - 80.1850 ], [ 25.8165, - 80.2100 ] ], look: { low: [ 'pale', 'stucco_apartments' ], shop: [ 'pale' ], works: [ 'industrial' ], paint: { pale: HOT, house_stucco: [ ...HOT, '#f7f3ea' ] } } },
	{ name: 'Coconut Grove', ring: [ [ 25.7500, - 80.2160 ], [ 25.7270, - 80.2270 ], [ 25.7100, - 80.2560 ], [ 25.7360, - 80.2560 ], [ 25.7500, - 80.2300 ] ], look: { ...condos, low: [ 'stucco_apartments', 'pale' ], shop: [ 'pale', 'shopfront' ], paint: { house_stucco: [ ...WHITES, '#e6dcc8' ] } } },
	{ name: 'Coral Gables', ring: [ [ 25.7650, - 80.2950 ], [ 25.7650, - 80.2530 ], [ 25.6900, - 80.2500 ], [ 25.6900, - 80.2950 ] ], look: { offices: [ 'concrete_office', 'glass_banded' ], mid: [ 'stucco_apartments', 'concrete_office' ], low: [ 'stucco_apartments', 'pale' ], shop: [ 'pale' ], roof: { house: [ 9, 'hipped', 0.45, [ '#c07a55', '#b56a48', '#a86a4c', '#c98a68' ] ], low: [ 6, 'skirt', 0.4, [ '#c07a55', '#b56a48' ] ] }, paint: { house_stucco: [ '#f3e6cc', '#f0d6b4', '#f7f0e0', '#eccfb2' ], pale: [ '#f3e6cc', '#f0d6b4', '#f7f0e0' ] } } },
];
