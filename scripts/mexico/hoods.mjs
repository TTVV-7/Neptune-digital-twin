// What each part of Mexico City is built of: for all the buildings nothing else is known of, their height too, for next to
// none of them has one in the open map (`typical`). `look` is as a part of regions.js's, for what differs from the city as a
// whole; the first ring a building is in counts. Corners are [ latitude, longitude ]. CITY_LOOKS=mexico node scripts/make-looks.mjs
// puts these in the game's file.

const box = ( south, north, west, east ) => [ [ north, west ], [ north, east ], [ south, east ], [ south, west ] ];
// (Tezontle, the dark red volcanic stone, with pale chiluca round the windows; and grey stone and cream plaster between.)
const TEZONTLE = [ '#8f4638', '#9a5040', '#7f4036', '#a05c4a', '#cdbfa6', '#dccfb6', '#b8a88e', '#d9b98a' ];
const PORFIRIAN = [ '#e6d8bc', '#cf7f62', '#d9a35a', '#b9c4b0', '#efe6d4', '#c9695a', '#8fa8b4', '#e0c49a', '#d8c9b0' ];
const VIVID = [ '#2f6fa8', '#d9572f', '#e8b02a', '#b83a34', '#e0708a', '#5a9a5a', '#f0e6d2', '#e88a3a' ];
const old = { homes: false, offices: [ 'concrete_office', 'glass_banded' ], towers: [ 'concrete_office', 'latin_flats' ], mid: [ 'latin_flats', 'casona', 'concrete_office' ], low: [ 'casona' ], shop: [ 'casona' ], brick: [ 'casona' ], stone: [ 'casona' ] };
const glass = { homes: false, offices: [ 'glass_blue', 'glass_fins', 'glass_banded' ], towers: [ 'glass_blue', 'glass_fins', 'glass_banded', 'latin_flats' ], mid: [ 'glass_banded', 'latin_flats', 'concrete_office' ], low: [ 'latin_flats', 'casona' ], shop: [ 'casona', 'glass_banded' ] };
const plain = { low: [ 'pale', 'latin_flats' ], shop: [ 'pale' ], house: [ 'pale' ], mid: [ 'latin_flats' ], works: [ 'industrial' ] };

export default [
	{ name: 'Centro Historico', ring: box( 19.4240, 19.4420, - 99.1420, - 99.1250 ), look: { ...old, shops: true, paint: { casona: TEZONTLE }, typical: 14.5 } },
	{ name: 'Alameda and Bellas Artes', ring: box( 19.4270, 19.4400, - 99.1500, - 99.1420 ), look: { ...old, shops: true, offices: [ 'glass_banded', 'concrete_office' ], paint: { casona: [ ...TEZONTLE, '#e6d8bc' ] }, typical: 17 } },
	{ name: 'La Merced and Tepito', ring: box( 19.4150, 19.4550, - 99.1420, - 99.1100 ), look: { ...plain, homes: false, shops: true, busy: true, low: [ 'pale', 'casona', 'latin_flats' ], typical: 9.5 } },
	{ name: 'Along Reforma', ring: [ [ 19.4360, - 99.1520 ], [ 19.4345, - 99.1480 ], [ 19.4190, - 99.1720 ], [ 19.4215, - 99.1800 ], [ 19.4260, - 99.1780 ] ], look: { ...glass, shops: true, typical: 26 } },
	{ name: 'Zona Rosa and Juarez', ring: box( 19.4195, 19.4330, - 99.1720, - 99.1480 ), look: { homes: false, shops: true, mid: [ 'latin_flats', 'glass_banded' ], low: [ 'casona', 'latin_flats' ], shop: [ 'casona' ], paint: { casona: PORFIRIAN }, typical: 14 } },
	{ name: 'Roma', ring: box( 19.4030, 19.4240, - 99.1710, - 99.1540 ), look: { homes: false, shops: true, low: [ 'casona', 'latin_flats', 'casona' ], shop: [ 'casona' ], paint: { casona: PORFIRIAN }, typical: 12 } },
	{ name: 'Condesa', ring: box( 19.4020, 19.4215, - 99.1850, - 99.1710 ), look: { homes: false, shops: true, low: [ 'latin_flats', 'latin_flats', 'casona' ], shop: [ 'casona', 'latin_flats' ], paint: { latin_flats: [ '#f0e9dc', '#e6d8bc', '#dcc8a8', '#cfd4cc', '#e2b89a', '#f4f0e6', '#c9b8a4' ], casona: PORFIRIAN }, typical: 14 } },
	{ name: 'Cuauhtemoc and San Rafael', ring: box( 19.4240, 19.4460, - 99.1800, - 99.1500 ), look: { homes: false, low: [ 'casona', 'latin_flats' ], paint: { casona: PORFIRIAN }, typical: 13 } },
	{ name: 'New Polanco', ring: box( 19.4370, 19.4500, - 99.2120, - 99.1880 ), look: { ...glass, typical: 24 } },
	{ name: 'Polanco', ring: box( 19.4230, 19.4370, - 99.2150, - 99.1810 ), look: { homes: false, offices: [ 'glass_banded', 'glass_blue' ], mid: [ 'latin_flats', 'glass_banded' ], low: [ 'latin_flats', 'casona' ], shop: [ 'casona' ], paint: { casona: [ '#e6d8bc', '#dcc8a4', '#efe6d4', '#d9c4a0' ], latin_flats: [ '#f0e9dc', '#e6d8bc', '#d9d3c6', '#f4f0e6', '#c9b8a4' ] }, typical: 17 } },
	{ name: 'Lomas de Chapultepec', ring: box( 19.4050, 19.4400, - 99.2500, - 99.2100 ), look: { ...glass, homes: undefined, house: [ 'pale' ], low: [ 'pale', 'latin_flats' ], paint: { pale: [ '#f0e8d8', '#e6dcc8', '#e2cfae', '#d9d6ce' ] }, typical: 10 } },
	{ name: 'Santa Fe', ring: box( 19.3500, 19.3850, - 99.2900, - 99.2500 ), look: { ...glass, typical: 30 } },
	{ name: 'Coyoacan', ring: box( 19.3380, 19.3600, - 99.1750, - 99.1530 ), look: { mid: [ 'latin_flats' ], low: [ 'casona' ], shop: [ 'casona' ], house: [ 'casona' ], paint: { casona: VIVID }, typical: 6.5 } },
	{ name: 'San Angel', ring: box( 19.3380, 19.3560, - 99.2050, - 99.1750 ), look: { low: [ 'casona', 'pale' ], shop: [ 'casona' ], house: [ 'casona', 'pale' ], paint: { casona: VIVID }, typical: 8 } },
	{ name: 'Del Valle, Napoles and Narvarte', ring: box( 19.3700, 19.4040, - 99.1900, - 99.1450 ), look: { homes: false, low: [ 'latin_flats', 'latin_flats', 'pale' ], shop: [ 'pale' ], typical: 14 } },
	{ name: 'Doctores and Obrera', ring: box( 19.4000, 19.4240, - 99.1540, - 99.1250 ), look: { ...plain, homes: false, low: [ 'pale', 'latin_flats', 'casona' ], typical: 9.5 } },
	{ name: 'Villa de Guadalupe', ring: box( 19.4700, 19.5000, - 99.1350, - 99.1000 ), look: { ...plain, typical: 8 } },
	{ name: 'Iztapalapa', ring: box( 19.3000, 19.4000, - 99.1200, - 99.0000 ), look: { ...plain, house: [ 'pale', 'rough_brick', 'pale' ], low: [ 'pale', 'rough_brick' ], typical: 6.5 } },
];
