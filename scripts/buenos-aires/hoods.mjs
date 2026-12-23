// What each part of Buenos Aires is built of: for all the buildings nothing else is known of, their height too, for next to
// none of them has one in the open map (`typical`). `look` is as a part of regions.js's, for what differs from the city as a
// whole; the first ring a building is in counts. Corners are [ latitude, longitude ]. CITY_LOOKS=buenos-aires node scripts/make-looks.mjs
// puts these in the game's file.

const box = ( south, north, west, east ) => [ [ north, west ], [ north, east ], [ south, east ], [ south, west ] ];
const stone = { homes: false, offices: [ 'concrete_office', 'glass_fins', 'haussmann' ], towers: [ 'latin_flats', 'concrete_office' ], mid: [ 'haussmann', 'haussmann', 'latin_flats' ], low: [ 'haussmann', 'casona' ], shop: [ 'haussmann', 'casona' ], roof: { mid: [ 5, 'mansard', 1, [ 'slate', 'slate', 'zinc' ] ], low: [ 2, 'mansard', 1, [ 'slate' ] ] } };
const PALERMO = [ '#efe8d8', '#2f3a3f', '#d9694a', '#e8b85a', '#5f9aa8', '#d9b48e', '#f2ede2', '#8fae86', '#c9707a', '#e6dcc6' ];

export default [
	{ name: 'Caminito', ring: box( - 34.6415, - 34.6365, - 58.3660, - 58.3590 ), look: { shops: true, busy: true, homes: false, mid: [ 'conventillo' ], low: [ 'conventillo' ], shop: [ 'conventillo' ], brick: [ 'conventillo' ], stone: [ 'conventillo' ], typical: 7.5 } },
	{ name: 'La Boca', ring: box( - 34.6470, - 34.6280, - 58.3750, - 58.3500 ), look: { homes: false, mid: [ 'latin_flats' ], low: [ 'conventillo', 'casona', 'casona' ], shop: [ 'conventillo', 'casona' ], works: [ 'brick_red' ], typical: 7 } },
	{ name: 'San Telmo', ring: box( - 34.6280, - 34.6135, - 58.3790, - 58.3660 ), look: { homes: false, shops: true, mid: [ 'latin_flats', 'haussmann' ], low: [ 'casona' ], shop: [ 'casona' ], paint: { casona: [ '#e6dcc6', '#dcc8a4', '#d9b48e', '#cf8f72', '#c9d0c4', '#efe8d8', '#b98a70' ] }, typical: 9.5 } },
	{ name: 'Puerto Madero', ring: box( - 34.6250, - 34.5950, - 58.3680, - 58.3480 ), look: { homes: false, offices: [ 'glass_fins', 'glass_blue' ], towers: [ 'glass_fins', 'glass_blue', 'latin_flats' ], mid: [ 'glass_fins', 'latin_flats' ], low: [ 'brick_red' ], shop: [ 'brick_red' ], works: [ 'brick_red' ], typical: 17 } },
	{ name: 'Avenida de Mayo and Congreso', ring: box( - 34.6115, - 34.6065, - 58.3930, - 58.3700 ), look: { ...stone, shops: true, mid: [ 'haussmann' ], low: [ 'haussmann' ], typical: 27 } },
	{ name: 'Corrientes and the theatres', ring: box( - 34.6048, - 34.6024, - 58.3950, - 58.3700 ), look: { ...stone, shops: true, busy: true, mid: [ 'latin_flats', 'haussmann' ], typical: 27 } },
	{ name: 'Microcentro and Retiro', ring: box( - 34.6080, - 34.5900, - 58.3850, - 58.3680 ), look: { ...stone, shops: true, typical: 30 } },
	{ name: 'Montserrat', ring: box( - 34.6200, - 34.6110, - 58.3930, - 58.3680 ), look: { homes: false, shops: true, mid: [ 'latin_flats', 'haussmann' ], low: [ 'casona', 'haussmann' ], typical: 19 } },
	{ name: 'Tribunales', ring: box( - 34.6080, - 34.5970, - 58.3950, - 58.3850 ), look: { ...stone, shops: true, mid: [ 'latin_flats', 'haussmann' ], typical: 27 } },
	{ name: 'Recoleta', ring: box( - 34.5985, - 34.5780, - 58.4060, - 58.3800 ), look: { ...stone, shops: true, offices: [ 'latin_flats' ], towers: [ 'latin_flats' ], mid: [ 'haussmann', 'latin_flats' ], paint: { haussmann: [ '#e2d9c6', '#d9cfba', '#e8e0d0', '#cfc4ae' ] }, typical: 28 } },
	{ name: 'Palermo Soho and Hollywood', ring: [ [ - 34.5790, - 58.4420 ], [ - 34.5790, - 58.4250 ], [ - 34.5880, - 58.4150 ], [ - 34.5980, - 58.4250 ], [ - 34.5900, - 58.4420 ] ], look: { homes: false, shops: true, low: [ 'casona', 'casona', 'latin_flats' ], shop: [ 'casona' ], paint: { casona: PALERMO }, typical: 8.5 } },
	{ name: 'Palermo and Belgrano', ring: box( - 34.5980, - 34.5450, - 58.4650, - 58.4030 ), look: { homes: false, shops: true, low: [ 'latin_flats', 'casona', 'latin_flats' ], typical: 24 } },
	{ name: 'Balvanera, Almagro and Caballito', ring: box( - 34.6300, - 34.5950, - 58.4500, - 58.3930 ), look: { homes: false, shops: true, low: [ 'latin_flats', 'casona', 'latin_flats' ], typical: 17 } },
	{ name: 'Constitucion and Barracas', ring: box( - 34.6550, - 34.6180, - 58.4000, - 58.3700 ), look: { homes: false, low: [ 'casona', 'latin_flats' ], works: [ 'brick_red' ], typical: 10 } },
];
