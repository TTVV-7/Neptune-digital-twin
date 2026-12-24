// What each part of São Paulo is built of: for all the buildings nothing else is known of. `look` is as a part of
// regions.js's, for what differs from the city as a whole; the first ring a building is in counts. Corners are
// [ latitude, longitude ]. CITY_LOOKS=sao-paulo node scripts/make-looks.mjs puts these in the game's file.

const box = ( south, north, west, east ) => [ [ north, west ], [ north, east ], [ south, east ], [ south, west ] ];
const favela = { homes: true, house: [ 'rough_brick', 'rough_brick', 'pale', 'rough_brick' ], mid: [ 'rough_brick' ], low: [ 'rough_brick', 'pale' ], roof: { house: [ 1, 'hipped', 0.2, [ '#9aa3a6', '#7d6a5c' ] ] }, paint: { rough_brick: [ '#b5694a', '#a85c42', '#c07a58', '#9f5a44', '#b98a70' ], pale: [ '#cfd3cf', '#e2b33a', '#d9694a', '#8fb4c8', '#f2ead8', '#9db58c' ] }, typical: 8 };
// (The old middle: offices of the 1920s to 1960s in grey and sand, shops under them, all in need of a wash.)
const GREY = [ '#c9c2b4', '#b8b2a6', '#d6cfc0', '#a9a49a', '#c4b59c', '#d9cdb4' ];
const middle = { homes: false, shops: true, busy: true, offices: [ 'concrete_office', 'glass_banded', 'heritage_stone', 'concrete_office' ], towers: [ 'concrete_office', 'latin_flats', 'glass_banded' ], mid: [ 'concrete_office', 'latin_flats', 'heritage_stone' ], low: [ 'casona' ], shop: [ 'casona' ], brick: [ 'casona' ], paint: { concrete_office: GREY, latin_flats: GREY, heritage_stone: [ '#cfc2a8', '#bfb39c', '#d9ccb2' ], casona: [ '#e6d2a4', '#d9b48e', '#cfc6b4', '#e9d9c0', '#c98a6a', '#b9c0b4' ] } };
const glassy = { homes: false, offices: [ 'glass_fins', 'glass_blue', 'glass_banded' ], towers: [ 'glass_fins', 'glass_blue', 'latin_flats' ], mid: [ 'glass_banded', 'concrete_office' ] };
const CLEAN = [ '#f1eee6', '#e6e0d3', '#d9d2c4', '#ece6da', '#cdbfa9', '#e2d0b4', '#b9937a' ];
const flats = { offices: [ 'latin_flats', 'glass_banded' ], towers: [ 'latin_flats', 'latin_flats', 'tower_rails' ], mid: [ 'latin_flats' ], low: [ 'latin_flats', 'pale' ], paint: { latin_flats: CLEAN } };
const garden = { house: [ 'house_stucco', 'pale', 'house_stucco' ], low: [ 'house_stucco', 'pale' ], roof: { house: [ 10, 'hipped', 0.42, [ '#a97459', '#9b6a53', '#b38064', '#916350' ] ] }, typical: 7.5 };
const works = { low: [ 'industrial', 'loft', 'casona' ], works: [ 'industrial', 'loft' ], paint: { loft: [ '#a4604a', '#96543f', '#b5745a', '#c9a88a' ] }, typical: 8 };

export default [
	{ name: 'Paraisopolis', ring: box( - 23.6230, - 23.6120, - 46.7340, - 46.7180 ), look: favela },
	{ name: 'Heliopolis', ring: box( - 23.6200, - 23.6060, - 46.6020, - 46.5830 ), look: favela },
	{ name: 'Real Parque', ring: box( - 23.6125, - 23.6085, - 46.7060, - 46.7030 ), look: favela },
	{ name: 'Moinho', ring: box( - 23.5275, - 23.5240, - 46.6510, - 46.6470 ), look: favela },
	// The middle.
	{ name: 'Se, the old triangle and Anhangabau', ring: box( - 23.5530, - 23.5420, - 46.6385, - 46.6290 ), look: { ...middle, typical: 34 } },
	{ name: 'Republica', ring: box( - 23.5520, - 23.5390, - 46.6480, - 46.6385 ), look: { ...middle, typical: 36 } },
	{ name: '25 de Marco and the market', ring: box( - 23.5480, - 23.5360, - 46.6325, - 46.6260 ), look: { ...middle, typical: 13 } },
	{ name: 'Santa Ifigenia and Luz', ring: box( - 23.5420, - 23.5330, - 46.6430, - 46.6325 ), look: { ...middle, typical: 13 } },
	{ name: 'Bom Retiro', ring: box( - 23.5335, - 23.5180, - 46.6480, - 46.6310 ), look: { shops: true, low: [ 'casona', 'pale', 'latin_flats' ], house: [ 'casona', 'pale' ], typical: 9 } },
	{ name: 'Liberdade', ring: box( - 23.5700, - 23.5530, - 46.6390, - 46.6290 ), look: { homes: false, shops: true, busy: true, offices: [ 'latin_flats', 'concrete_office' ], towers: [ 'latin_flats' ], mid: [ 'latin_flats' ], low: [ 'casona', 'latin_flats' ], shop: [ 'latin_flats', 'casona' ], paint: { latin_flats: [ ...CLEAN, '#c9c2b4' ] }, typical: 14 } },
	{ name: 'Bixiga', ring: [ [ - 23.5520, - 46.6520 ], [ - 23.5520, - 46.6390 ], [ - 23.5660, - 46.6390 ], [ - 23.5640, - 46.6470 ], [ - 23.5580, - 46.6530 ] ], look: { shops: true, low: [ 'casona' ], shop: [ 'casona' ], house: [ 'casona' ], paint: { casona: [ '#e2b04a', '#c96f5a', '#8fb09a', '#efe0c0', '#d98f72', '#8aa6c4', '#e6d2a4' ] }, typical: 8.5 } },
	// The ridge, and the gardens under it.
	{ name: 'Avenida Paulista', ring: [ [ - 23.5540, - 46.6640 ], [ - 23.5520, - 46.6600 ], [ - 23.5690, - 46.6430 ], [ - 23.5725, - 46.6450 ] ], look: { ...glassy, shops: true, offices: [ 'glass_dark', 'concrete_office', 'glass_banded', 'glass_blue', 'glass_fins' ], towers: [ 'glass_banded', 'latin_flats', 'concrete_office' ], paint: { latin_flats: CLEAN, concrete_office: GREY }, typical: 46 } },
	{ name: 'Jardins and Cerqueira Cesar', ring: [ [ - 23.5545, - 46.6720 ], [ - 23.5540, - 46.6640 ], [ - 23.5725, - 46.6450 ], [ - 23.5800, - 46.6530 ], [ - 23.5660, - 46.6700 ] ], look: { ...flats, homes: false, shops: true, low: [ 'latin_flats', 'pale' ], typical: 20 } },
	{ name: 'Jardim Europa and Jardim America', ring: [ [ - 23.5620, - 46.6760 ], [ - 23.5660, - 46.6700 ], [ - 23.5800, - 46.6610 ], [ - 23.5870, - 46.6740 ], [ - 23.5760, - 46.6850 ], [ - 23.5690, - 46.6830 ] ], look: garden },
	{ name: 'Higienopolis and Santa Cecilia', ring: box( - 23.5530, - 23.5330, - 46.6640, - 46.6480 ), look: { ...flats, homes: false, shops: true, low: [ 'casona', 'latin_flats' ], typical: 26 } },
	{ name: 'Pacaembu', ring: box( - 23.5540, - 23.5330, - 46.6760, - 46.6640 ), look: garden },
	{ name: 'Perdizes and Sumare', ring: box( - 23.5520, - 23.5290, - 46.6950, - 46.6760 ), look: { ...flats, house: [ 'pale', 'house_stucco' ], typical: 13 } },
	{ name: 'Vila Madalena', ring: box( - 23.5630, - 23.5430, - 46.7000, - 46.6830 ), look: { ...flats, shops: true, busy: true, low: [ 'pale', 'casona' ], house: [ 'pale', 'casona', 'pale' ], paint: { latin_flats: CLEAN, pale: [ '#e2b33a', '#3f9aa8', '#d9527a', '#7a58a8', '#f0e6d2', '#d9694a', '#5fa878', '#2f73b8', '#ef8a3a' ], casona: [ '#e2b04a', '#c96f5a', '#5a86a8', '#9fb48a', '#efe0c0' ] }, typical: 7.5 } },
	{ name: 'Pinheiros', ring: box( - 23.5760, - 23.5570, - 46.7050, - 46.6780 ), look: { ...glassy, shops: true, towers: [ 'glass_fins', 'latin_flats', 'latin_flats' ], low: [ 'pale', 'casona', 'latin_flats' ], paint: { latin_flats: CLEAN }, typical: 12 } },
	{ name: 'Faria Lima, Itaim and Vila Olimpia', ring: box( - 23.6010, - 23.5720, - 46.6950, - 46.6690 ), look: { ...glassy, shops: true, low: [ 'latin_flats', 'pale' ], paint: { latin_flats: CLEAN }, typical: 24 } },
	{ name: 'Berrini and Brooklin', ring: box( - 23.6260, - 23.6010, - 46.7000, - 46.6830 ), look: { ...glassy, low: [ 'pale', 'latin_flats' ], house: [ 'house_stucco', 'pale' ], paint: { latin_flats: CLEAN }, typical: 14 } },
	{ name: 'Moema and Vila Nova Conceicao', ring: box( - 23.6110, - 23.5840, - 46.6780, - 46.6540 ), look: { ...flats, shops: true, house: [ 'house_stucco', 'pale' ], typical: 20 } },
	{ name: 'Vila Mariana and Paraiso', ring: box( - 23.6000, - 23.5690, - 46.6540, - 46.6250 ), look: { ...flats, shops: true, house: [ 'pale', 'casona', 'house_stucco' ], typical: 13 } },
	{ name: 'Morumbi', ring: box( - 23.6200, - 23.5800, - 46.7400, - 46.7050 ), look: { ...flats, ...garden, low: [ 'house_stucco', 'latin_flats' ] } },
	// The old works along the railways, and the east.
	{ name: 'Bras and Mooca', ring: box( - 23.5700, - 23.5290, - 46.6260, - 46.5900 ), look: works },
	{ name: 'Barra Funda and Lapa', ring: box( - 23.5330, - 23.5130, - 46.7100, - 46.6480 ), look: works },
	{ name: 'Ipiranga and Cambuci', ring: box( - 23.6050, - 23.5600, - 46.6260, - 46.5900 ), look: { ...works, low: [ 'casona', 'pale', 'loft' ], house: [ 'pale', 'casona' ] } },
];
