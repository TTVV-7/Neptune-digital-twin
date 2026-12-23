// What each part of Rio de Janeiro is built of: for all the buildings nothing else is known of. `look` is as a part of
// regions.js's, for what differs from the city as a whole; the first ring a building is in counts, so the favelas come
// first. Corners are [ latitude, longitude ]. CITY_LOOKS=rio node scripts/make-looks.mjs puts these in the game's file.

const box = ( south, north, west, east ) => [ [ north, west ], [ north, east ], [ south, east ], [ south, west ] ];
const BRICKS = [ '#b5694a', '#a85c42', '#c07a58', '#9f5a44', '#b98a70', '#c9a088' ];
const PAINTED = [ '#4f8fb8', '#e2b33a', '#d9694a', '#5fa878', '#e8a0a8', '#8fc4c8', '#f2ead8', '#c9527a' ];
const favela = { homes: true, house: [ 'rough_brick', 'rough_brick', 'pale', 'rough_brick' ], mid: [ 'rough_brick' ], low: [ 'rough_brick', 'pale' ], roof: { house: [ 1, 'hipped', 0.2, [ '#9aa3a6', '#7d6a5c' ] ] }, paint: { rough_brick: BRICKS, pale: PAINTED }, typical: 8 };
// (Santa Marta's houses round its little square, painted in stripes.)
const painted = { ...favela, house: [ 'pale', 'pale', 'rough_brick' ] };
const WHITE = [ '#f4f1e8', '#efe7d6', '#f6f3ec', '#e6e2da', '#f2e4cc', '#dcd3c4' ];
const beach = { homes: false, offices: [ 'latin_flats', 'glass_banded' ], towers: [ 'latin_flats' ], mid: [ 'latin_flats' ], low: [ 'latin_flats' ], shop: [ 'latin_flats' ], brick: [ 'latin_flats' ], paint: { latin_flats: WHITE } };
const old = { homes: false, offices: [ 'concrete_office', 'glass_banded', 'glass_fins' ], towers: [ 'concrete_office', 'glass_banded', 'glass_fins' ], mid: [ 'concrete_office', 'latin_flats' ], low: [ 'casona' ], shop: [ 'casona' ], brick: [ 'casona' ], stone: [ 'heritage_stone' ] };

export default [
	// Up the hills.
	{ name: 'Santa Marta', ring: box( - 22.9512, - 22.9455, - 43.1960, - 43.1918 ), look: painted },
	{ name: 'Rocinha', ring: box( - 22.9930, - 22.9830, - 43.2550, - 43.2415 ), look: favela },
	{ name: 'Vidigal', ring: box( - 22.9975, - 22.9905, - 43.2450, - 43.2345 ), look: favela },
	{ name: 'Cantagalo and Pavao', ring: [ [ - 22.9782, - 43.2010 ], [ - 22.9782, - 43.1945 ], [ - 22.9835, - 43.1945 ], [ - 22.9835, - 43.1985 ] ], look: favela },
	{ name: 'Babilonia and Chapeu Mangueira', ring: box( - 22.9618, - 22.9585, - 43.1735, - 43.1660 ), look: favela },
	{ name: 'Tabajaras', ring: box( - 22.9655, - 22.9610, - 43.1930, - 43.1885 ), look: favela },
	{ name: 'Providencia', ring: box( - 22.9012, - 22.8965, - 43.2000, - 43.1945 ), look: favela },
	{ name: 'Mangueira', ring: box( - 22.9080, - 22.9000, - 43.2450, - 43.2350 ), look: favela },
	{ name: 'Jacarezinho', ring: box( - 22.8930, - 22.8830, - 43.2630, - 43.2520 ), look: favela },
	{ name: 'Complexo do Alemao', ring: box( - 22.8720, - 22.8480, - 43.2850, - 43.2580 ), look: favela },
	{ name: 'Mare', ring: box( - 22.8700, - 22.8400, - 43.2520, - 43.2350 ), look: favela },
	// The beaches.
	{ name: 'Copacabana and Leme', ring: [ [ - 22.9600, - 43.1800 ], [ - 22.9600, - 43.1600 ], [ - 22.9900, - 43.1850 ], [ - 22.9900, - 43.1950 ], [ - 22.9770, - 43.1950 ], [ - 22.9640, - 43.1900 ] ], look: { ...beach, shops: true, typical: 34 } },
	{ name: 'Ipanema and Leblon', ring: box( - 22.9905, - 22.9770, - 43.2320, - 43.1930 ), look: { ...beach, shops: true, typical: 26 } },
	{ name: 'Barra', ring: box( - 23.0200, - 22.9800, - 43.4400, - 43.2900 ), look: { ...beach, offices: [ 'glass_banded', 'glass_fins' ], typical: 20 } },
	{ name: 'Sao Conrado', ring: box( - 23.0050, - 22.9900, - 43.2900, - 43.2550 ), look: { ...beach, typical: 30 } },
	// Round the bay.
	{ name: 'Urca', ring: box( - 22.9565, - 22.9425, - 43.1720, - 43.1590 ), look: { mid: [ 'latin_flats' ], low: [ 'pale', 'latin_flats' ], house: [ 'house_stucco', 'pale' ], typical: 9 } },
	{ name: 'Botafogo and Humaita', ring: box( - 22.9600, - 22.9420, - 43.2050, - 43.1750 ), look: { homes: false, shops: true, offices: [ 'glass_banded', 'latin_flats' ], low: [ 'casona', 'latin_flats' ], paint: { latin_flats: WHITE }, typical: 22 } },
	{ name: 'Flamengo, Laranjeiras and Catete', ring: box( - 22.9420, - 22.9190, - 43.1950, - 43.1690 ), look: { homes: false, shops: true, low: [ 'casona', 'casona', 'latin_flats' ], paint: { latin_flats: [ ...WHITE, '#d9b596', '#c9a88a' ] }, typical: 24 } },
	{ name: 'Lagoa, Jardim Botanico and Gavea', ring: box( - 22.9790, - 22.9550, - 43.2400, - 43.1950 ), look: { ...beach, homes: undefined, house: [ 'house_stucco', 'pale' ], low: [ 'pale', 'latin_flats' ], typical: 14 } },
	// The middle.
	{ name: 'Santa Teresa', ring: [ [ - 22.9155, - 43.1950 ], [ - 22.9155, - 43.1830 ], [ - 22.9190, - 43.1790 ], [ - 22.9330, - 43.1850 ], [ - 22.9330, - 43.2050 ], [ - 22.9200, - 43.2050 ] ], look: { mid: [ 'latin_flats' ], low: [ 'casona' ], shop: [ 'casona' ], house: [ 'casona', 'pale' ], typical: 8 } },
	{ name: 'Lapa', ring: box( - 22.9190, - 22.9095, - 43.1900, - 43.1765 ), look: { ...old, shops: true, busy: true, typical: 11 } },
	{ name: 'Saara and Praca Tiradentes', ring: box( - 22.9095, - 22.9010, - 43.1910, - 43.1800 ), look: { ...old, shops: true, busy: true, typical: 11 } },
	{ name: 'Centro', ring: box( - 22.9170, - 22.8980, - 43.1810, - 43.1650 ), look: { ...old, shops: true, typical: 32 } },
	{ name: 'Saude, Gamboa and the port', ring: box( - 22.9010, - 22.8880, - 43.2200, - 43.1760 ), look: { homes: false, offices: [ 'glass_banded', 'glass_fins' ], towers: [ 'glass_banded', 'glass_fins' ], mid: [ 'glass_banded', 'concrete_office' ], low: [ 'casona', 'casona', 'pale' ], shop: [ 'casona' ], typical: 8 } },
	{ name: 'Cidade Nova and Estacio', ring: box( - 22.9200, - 22.9000, - 43.2150, - 43.1900 ), look: { offices: [ 'glass_banded', 'glass_fins' ], low: [ 'casona', 'pale' ], house: [ 'casona', 'pale' ], typical: 9 } },
	{ name: 'Tijuca', ring: box( - 22.9450, - 22.9130, - 43.2550, - 43.2150 ), look: { homes: false, low: [ 'latin_flats', 'casona' ], paint: { latin_flats: [ ...WHITE, '#d9b596', '#cfd6d2' ] }, typical: 17 } },
	// The north, low and plain.
	{ name: 'North side', ring: box( - 22.9130, - 22.8000, - 43.3700, - 43.2100 ), look: { low: [ 'pale', 'casona', 'latin_flats' ], house: [ 'pale', 'casona', 'pale' ], works: [ 'industrial' ], typical: 8 } },
];
