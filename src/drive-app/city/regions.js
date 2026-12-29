// What buildings look like where: which part of the world a latitude and longitude is in, and for
// each part its styles (scripts/make-walls.py) by what a building is and how tall, its wall, door and
// shutter colours, and its roofs. place.js picks each building's look from here (in the page, in the
// outskirts' worker and in node: plain data and sums only, no DOM and no three.js).
//
// A part's fields:
//   offices, towers   40 m and up: worked in, and lived in or unknown
//   mid, low, shop    22 to 40 m; under 22 m; low shops and stores
//   house             detached houses and rows
//   brick, stone, glass   what a building mapped as made of that gets
//   paint             wall colours by style ('*': any other)
//   accents           doors, shutters, shopfronts, signs: one to a building
//   roof              { house, low, mid }: [ how many of ten are pitched, shape, pitch, colours, tiled? ]
//   rows              houses sharing a wall look alike (a terrace), their ridges along the street
//   typical           height (m) where the map has none, for a building that isn't a house; broad: how many times that for one over 260 m2 on the ground
//   fronts            the styles whose street fronts are built out from the wall (fronts.js, fronts-paris.js); gables: { style: [ how many of ten, pitch, not only on houses? ] },
//                     gable end to the street; shopStreets: names of the streets with shops under the flats
//   surveyed          its buildings' heights are measured from the air, bridges over them and all
//   yards             whether what stands on a port's or a works' ground, and the map gives no use, is a shed (or, high up, a silo)
//   works, wharf      what garages and warehouses are, and the sheds on its piers ( [ styles, colours ] )
//   sheds             what small outbuildings are, in place of boarded ones
//   cottages          a village: the small buildings beside one of its landmarks are houses like the rest, not its lodges
//   fenced, wired     a village: a fence before every garden, and poles this far apart (m) down its streets where the map has none (village-plan.js)
//   schools           how tall its schools are (m), where the map doesn't say
//   crooked           a street that winds between flowerbeds (flowerbeds.js): its name, its box, how wide it is and how far they reach
//   red               names of the streets whose asphalt is red; wide: how wide some of its streets are that the map gives no more than their class ( [ name, m ] )
//   bank, even        a river city's ground: how high (m) it stands over the river, behind walls; how far round (m) its ups and downs are evened out (`smooth`: how many times what's left is smoothed after, 3 if not said)
//   lows              and how far up from the lowest heights round a spot its own is taken from (0.5, the middle one, otherwise): low where towers stand close and the elevation has their roofs
//   ramparts          the old town's walls, where the map has them: { high, stone, corbels, roof, quoin } (city-walls.js)
//   beach             its beaches lie flat along the sea, however steep the town behind (so much up for a metre in)
//   crag              how steep the ground between its houses may be and still be paved: any steeper is brush and rock
//   strand, sand      with `bank`: its beaches run down to the water from there; its beaches' colour, where they aren't golden
//   hills             [ from, to ]: m above the sea between which the ground's left more and more as it came, for hills beside a flat middle
//   sheen             by style, the names of its tall buildings' glass (walls-names.js's GLASSES)
//   also, without     styles only its real buildings and neighbourhoods have; common ones it hasn't got
// Weights are lists with repeats: picked by the building's own number.

import { AMERICAN, AMERICAN_CITIES } from './regions-america.js';
import { NORTHERN, NORTHERN_CITIES } from './regions-north.js';

const RED_BRICK = [ '#a4573f', '#96503c', '#8a4a3a', '#b0644a', '#7c4335', '#a35f4a' ];
const BROWN_BRICK = [ '#8b6552', '#7a5a4a', '#9a7560', '#6e5145' ];
const TAN_BRICK = [ '#c9ab84', '#b99a74', '#d3bc98', '#bfa58a' ];
const LIMESTONE = [ '#ddd2bd', '#d3c7b0', '#e4dbc9', '#cbbfa9', '#d9cdb9' ];
const CREAMS = [ '#efe6d3', '#e9dcc2', '#f2ece0', '#e2d5bd' ];
const PASTELS = [ '#ecd9b0', '#e6c9a0', '#dfe0cf', '#e8d0c0', '#cfd9d6', '#efe6cf', '#e3c4a4', '#d7dcc4' ];
const OCHRES = [ '#e8c48a', '#e2b077', '#dd9f78', '#eccf9e', '#e6b79a', '#f0dfbd', '#d98f6c', '#f1e4cb', '#e9c3ab', '#dfa565' ];
const SLATE = [ '#5f6164', '#535558', '#6a6b6e', '#5e5d5f' ];
const CLAY = [ '#a97459', '#9b6a53', '#b38064', '#a47a63', '#916350', '#b68b70' ];
const CLAY_OLD = [ '#b38c6c', '#a87c60', '#bd977a', '#a07762', '#b2917a' ];
const CLAY_DARK = [ '#8d4b3a', '#7e4538', '#9c5542', '#6d4038' ];
const ASPHALT = [ '#6a635b', '#5a5651', '#7a6d60', '#524d48', '#756d66', '#63564b', '#6d6964' ];
// (Sheet metal, painted or bare: build.js lays these as standing seams, not tiles.)
export const TIN = [ '#9aa3a6', '#8c9698', '#7d6a5c', '#a4543f', '#5f7f86', '#b0b4b2' ];
// (Chile's port houses: iron painted whatever was left over from the ships, weathered a little; and their roofs, mostly bare or rusting.)
const PORT_TIN = [ '#e1b95b', '#729eb8', '#c46d61', '#8cb5a1', '#e1996e', '#a5c5d0', '#d48d95', '#ede8d9', '#7b997d', '#e9d188', '#957fa1', '#d07965', '#bac6b6', '#60889e' ];
const PORT_ROOFS = [ '#9aa3a6', '#8c9698', '#8a6a55', '#a4604a', '#b0b4b2', '#7d6a5c', '#8a7f74' ];
const GLASS = [ 'glass_fins', 'glass_fins', 'glass_blue', 'glass_dark', 'glass_banded', 'metal_panel' ];
const SHUTTERS = [ '#3f6b57', '#4c7a86', '#6f7f6a', '#7a5a42', '#8ba3a0', '#3d5a72', '#93a58a', '#5b4436' ];
const DOORS = [ '#1f3a5a', '#7c1f24', '#1d1e20', '#2f5641', '#c9a23a', '#5a6f7a', '#e6e3da', '#4a2f52' ];
const SHOPS = [ '#23272b', '#5a2a26', '#25443a', '#24364d', '#6b5a48', '#8b8f91', '#3a3532', '#7d3b2c' ];
const SIGNS = [ '#c93a34', '#2f63a8', '#e0b13a', '#efeeea', '#2f8a5b', '#d9702e', '#444a50', '#e8e4da' ];

// India's, the same in every city of it.
const INDIAN = {
	paint: {
		india_flats: [ '#f2d48c', '#eaa85e', '#d2dab0', '#dd8a6a', '#93c4d2', '#f2dfb4', '#eca3a0', '#e6bb58', '#d2ab86', '#9ccba8', '#f4eee2', '#d6996e', '#f0cf9c', '#bfa3d0' ], rough_brick: [ '#a35a42', '#b56a4c' ], haveli: [ '#d9b08c', '#e6cfa8', '#c98d6e', '#ead9bc', '#d6c3a4', '#cfa58a' ],
		bombay_stone: [ '#c9b48c', '#b8a582', '#d6c6a4', '#a99a80', '#cdb794', '#b59a78' ], cp_white: [ '#f3f0e8', '#efeadf', '#f6f4ee' ], '*': [ '#efd9a8', '#e9bf98', '#d9e0c8', '#c9d9dc', '#f0e6d0', '#e8c5b8', '#d8cbb8', '#b9cfc0' ],
	},
	accents: [ '#2f7a8a', '#a8433a', '#d99a3a', '#3f7a55', '#5a3a62', '#e6dfd0', '#7a4a32', '#345a8a' ], roof: {}, typical: 10, dusty: true, signs: true, inTown: true, sheet: 'india-signs', also: [ 'india_trim', 'haveli' ], fronts: [ 'india_flats', 'haveli' ],
};

// What Shanghai's, Beijing's, Bangkok's and Cairo's streets have in common, and each one's colours (fronts-east.js builds their fronts out).
const CHINESE = {
	accents: [ '#7a2f2a', '#2f5a4a', '#8a5a2a', '#c9cdcd', '#33475a', '#b3231c', '#5a5f62', '#e6e1d4' ], signs: true, inTown: true, sheet: 'china-signs', also: [ 'east_trim' ],
	paint: { china_flats: [ '#e9e3d6', '#dcd2bf', '#e6d0b4', '#d9b79c', '#cfd3cf', '#e3c9b6', '#c9b8a2', '#efe9dc', '#d2a98f', '#bfc6c4', '#e8dcc0' ], lilong: [ '#8d8f8e', '#9a9a96', '#7f8385', '#a39d92', '#8a7f78', '#a4644e', '#96624f' ], hutong: [ '#8f9190', '#999b99', '#84888a', '#a09f9a', '#8b8d8a' ],
		slabs: [ '#e3dccd', '#d9cbb4', '#e6d3bb', '#d5d8d6', '#cfb9a2', '#efe8db', '#d8b9a0' ], point_tower: [ '#e6e0d4', '#d9d3c6', '#cfc4b4', '#dcd9d2' ], portland: [ '#d9cfbc', '#c9bfab', '#e0d6c3', '#beb4a2' ], deco: [ '#c9a27e', '#b98a6c', '#d6c7ab', '#a8715a', '#cdbfa6', '#8f6552' ], heritage_stone: [ '#cfc5b1', '#bdb29d', '#d9cfba' ], '*': [ '#e3ddd0', '#d6d0c4', '#cfd2d0', '#dcc9b2' ] },
};

export const REGIONS = {
	// Manhattan, Brooklyn and downtowns of the same age: masonry with cornices and setbacks, some glass.
	nyc: {
		offices: [ 'rockefeller', 'ribbon', 'piers_glass', 'mies', 'deco', 'glass_fins', 'granite', 'mies', 'glass_blue', 'gothic', 'rockefeller', 'ribbon', 'loft' ],
		towers: [ 'prewar', 'white_brick', 'deco', 'white_brick', 'prewar', 'glass_fins', 'eggcrate', 'white_brick', 'glass_blue', 'deco' ],
		mid: [ 'loft', 'prewar', 'deco', 'loft', 'tenement', 'white_brick', 'prewar', 'ribbon', 'tenement', 'gothic' ],
		low: [ 'tenement', 'tenement', 'tenement', 'loft', 'brownstone', 'prewar' ], shop: [ 'tenement', 'loft', 'tenement', 'ribbon' ],
		house: [ 'brownstone', 'brownstone', 'tenement', 'brownstone' ], brick: [ 'tenement', 'prewar', 'tenement', 'loft' ], stone: [ 'loft', 'rockefeller', 'civic' ], glass: [ 'glass_fins', 'mies', 'glass_fins', 'glass_blue', 'mies' ],
		// (A few kinds of building only real ones, some neighbourhoods and the city's records have: scripts/new-york/.)
		also: [ 'cast_iron', 'theatre', 'glass_dark', 'house_siding' ], without: [ 'metal_panel', 'concrete_office' ],
		paint: { deco: [ ...LIMESTONE, ...TAN_BRICK, ...RED_BRICK, ...BROWN_BRICK, '#c4b7a2' ], loft: [ ...LIMESTONE, '#c2a78a', '#b8876a', '#e6e0d4', '#a9775f' ], tenement: [ ...RED_BRICK, ...RED_BRICK, ...BROWN_BRICK, ...TAN_BRICK, '#e2d9c8' ],
			rockefeller: [ ...LIMESTONE, '#e6e2d8', '#d8cdb8', '#c9ab84' ], ribbon: [ '#e4e1da', '#d9d5cb', '#c9b79c', '#b98a6c', '#a4a7a8', '#e9e9e6', '#a9785f', '#cfcac0' ], piers_glass: [ '#d8d0c0', '#cfc6b6', '#b9a58f', '#a39a90', '#e1dacb' ],
			mies: [ '#2a2724', '#33302c', '#3a2e24', '#5b5f62', '#23262a', '#8d9295', '#1f2326' ], granite: [ '#b98f7f', '#a8938a', '#8f8a86', '#c2a795', '#9a7468', '#b7b1a8', '#77716e' ], prewar: [ ...RED_BRICK, ...TAN_BRICK, ...TAN_BRICK, ...BROWN_BRICK, '#d9cdb9' ],
			white_brick: [ '#efeee9', '#e8e6df', '#e3dfd5', '#cdb99b', '#a8634c', '#8e5a45', '#ebe9e3', '#b9a184' ], eggcrate: [ '#cfc8bb', '#d9d4c9', '#c2b9aa', '#e3dfd6' ], brownstone: [ '#6b4636', '#7a5140', '#5f4034', '#84604c', '#8c5a45', '#a4573f', '#7a4c3c', '#c4ad8c' ],
			cast_iron: [ '#e9e4d6', '#d9d3c3', '#cfd0c8', '#f0ede4', '#b9b8ae', '#c9bda2', '#98a19b' ], gothic: [ '#e6dcc6', '#ddd2bd', '#efe8d8', '#cdbfa4' ], theatre: [ '#c9a27e', '#b98a6c', '#d9c3a0', '#a4573f', '#e0d2b6' ] },
		accents: [ '#2b3a33', '#3a2a24', '#1f2124', '#59473a', '#6f2f28', '#77736a', '#2a3444', '#b9ab92' ], roof: {}, typical: 15, setback: true, tanks: 0.45, inTown: true, gardens: true,
	},
	// San Francisco: rows of painted wooden houses with bay windows, stucco ones over garages out west, apartment houses
	// with big cornices on the hills, stone and glass downtown. Its fronts are built out from the wall (fronts.js).
	sanfrancisco: {
		offices: [ 'glass_fins', 'ribbon', 'granite', 'mies', 'loft', 'deco', 'glass_blue', 'piers_glass', 'ribbon' ], towers: [ 'balcony_tower', 'glass_fins', 'concrete_office', 'glass_blue', 'deco', 'ribbon', 'balcony_tower' ],
		mid: [ 'sf_flats', 'loft', 'sf_flats', 'deco', 'ribbon', 'sf_flats' ], low: [ 'edwardian', 'sf_flats', 'edwardian', 'victorian', 'sf_flats', 'edwardian' ], shop: [ 'edwardian', 'sf_flats', 'loft', 'marina' ],
		house: [ 'victorian', 'edwardian', 'victorian', 'marina', 'edwardian' ], brick: [ 'loft', 'sf_flats' ], stone: [ 'loft', 'deco' ], glass: [ 'glass_fins', 'glass_blue', 'mies' ],
		also: [ 'sf_trim', 'house_stucco' ], without: [ 'metal_panel' ],
		paint: { victorian: [ '#a9bcc4', '#d8c48f', '#b5c4a8', '#e6d5b4', '#8ea3b4', '#c9a08c', '#e9e2d0', '#94a89a', '#d6b1a2', '#7f93a6', '#cfc7ae', '#b98f7a', '#dcd8cc', '#a7a0b4', '#e2c49c', '#6f8f94', '#c6b48e', '#8c9c84' ],
			edwardian: [ '#e4d9be', '#c9c0a8', '#d9c9a4', '#b9c0b4', '#e9e3d4', '#aeb8bb', '#d2b795', '#bfae94', '#ddd6c8', '#9fa9a4', '#cbb8a6', '#e6d2ac', '#a8a08e', '#c7cdc9', '#d8bfa8' ],
			marina: [ '#efe4cc', '#e9d6b2', '#f1ead9', '#e2c8a8', '#dfd5c2', '#e8c9b2', '#d5d9cb', '#cfdad9', '#f0dfb8', '#d9b9a0', '#e6e0d2', '#c9d2c0', '#ecd0a4', '#d8cfd2', '#f3efe4' ],
			sf_flats: [ '#e6dcc6', '#d9c8a8', '#c9a27e', '#ddd3c0', '#b98a6c', '#efe8d8', '#a9705a', '#cfc4b0', '#e2d2b0', '#d6b894', '#9c6650' ],
			loft: [ ...LIMESTONE, ...LIMESTONE, '#c2a78a', '#b8876a', '#e6e0d4', '#a9775f' ], deco: [ ...LIMESTONE, '#e9e2d2', '#d8ccb4', '#c9b79c', '#efe9dc' ], ribbon: [ '#e4e1da', '#d9d5cb', '#c9b79c', '#e9e9e6', '#cfcac0', '#a4a7a8' ],
			granite: [ '#8f6f64', '#a8938a', '#8f8a86', '#c2a795', '#b7b1a8', '#77716e' ], mies: [ '#2a2724', '#33302c', '#23262a', '#5b5f62' ], piers_glass: [ '#e8e2d6', '#d8d0c0', '#efeae0', '#cfc6b6' ], concrete_office: [ '#dad7d0', '#e6e2d9', '#c9c6be' ] },
		accents: [ '#7a2a26', '#24405a', '#2f4f40', '#3a2f2a', '#8a5a34', '#1f2226', '#5b6f7a', '#b98f3e' ], roof: {}, gables: { victorian: [ 4, 0.95 ] }, works: [ 'loft' ], wharf: [ [ 'loft' ], [ '#e9e4d6', '#ded8c8', '#efe9dc', '#d3cfc2', '#e6dcc4' ] ], typical: 10, eaves: 0.32, fronts: [ 'victorian', 'edwardian', 'marina', 'sf_flats' ],
		crooked: { name: 'Lombard Street', in: [ 37.8018, - 122.41975, 37.8025, - 122.41795 ], width: 4.6, deep: 8.5 },
		shopStreets: /^(grant|stockton|columbus|haight|castro|valencia|mission|24th|market|polk|union|chestnut|fillmore|clement|irving|geary|powell|broadway|hayes|divisadero|judah|taraval|noriega|west portal|balboa|kearny|sutter|post|bush|ocean|san bruno|3rd|third|18th|16th|jackson|washington|waverly|ellis|eddy|turk|larkin|hyde|van ness|lombard|beach|jefferson|bay|green|vallejo) /i,
	},
	// The rest of New York: rows of brick and brownstone, wooden houses, brick blocks of flats, a tower here and there.
	// (What each of its buildings is comes from the city's records: records.js. These are for the ones not in them.)
	boroughs: {
		offices: [ 'ribbon', 'glass_fins', 'loft', 'ribbon', 'granite' ], towers: [ 'white_brick', 'white_brick', 'prewar', 'glass_fins', 'white_brick', 'eggcrate' ], mid: [ 'white_brick', 'prewar', 'white_brick', 'loft', 'ribbon' ], low: [ 'tenement', 'terrace', 'tenement', 'prewar' ], shop: [ 'tenement', 'tenement', 'ribbon' ],
		house: [ 'house_siding', 'house_brick', 'house_siding', 'terrace', 'house_brick' ], brick: [ 'tenement', 'prewar', 'white_brick' ], stone: [ 'loft', 'civic' ], glass: [ 'glass_fins', 'glass_blue' ], also: [ 'brownstone', 'house_stucco' ], without: [ 'metal_panel', 'concrete_office' ],
		paint: { tenement: [ ...RED_BRICK, ...RED_BRICK, ...BROWN_BRICK, ...TAN_BRICK ], prewar: [ ...RED_BRICK, ...TAN_BRICK, ...BROWN_BRICK ], white_brick: [ ...RED_BRICK, ...RED_BRICK, '#e8e6df', '#cdb99b', '#8e5a45', '#b9a184' ], loft: [ ...RED_BRICK, ...BROWN_BRICK, '#c2a78a' ], terrace: [ ...RED_BRICK, ...TAN_BRICK, ...LIMESTONE ],
			house_brick: [ ...RED_BRICK, ...RED_BRICK, ...TAN_BRICK, ...BROWN_BRICK ], house_siding: [ '#e6e3da', '#d8d6cc', '#c9cfd0', '#b8c2c4', '#e3dac2', '#cfc3a4', '#a9b4ae', '#9aa7b0', '#dcd2c0', '#b7a98e' ], house_stucco: CREAMS, ribbon: [ '#d9d5cb', '#c9b79c', '#b98a6c', '#a4a7a8', '#a9785f' ], granite: [ '#a8938a', '#8f8a86', '#c2a795', '#b7b1a8' ],
			eggcrate: [ '#cfc8bb', '#d9d4c9', '#c2b9aa' ], brownstone: [ '#6b4636', '#7a5140', '#5f4034', '#84604c', '#a4573f' ] },
		accents: [ '#2b3a33', '#3a2a24', '#1f2124', '#59473a', '#6f2f28', '#e2dfd6', '#2a3444', '#77736a' ], roof: { house: [ 7, 'gabled', 0.62, ASPHALT ] }, typical: 9, setback: true, tanks: 0.12, rows: true, porches: 0.35, garages: 0.12, gardens: true,
	},
	// Chicago, Boston, Philadelphia, Toronto and other old brick cities of the north and east.
	brickcity: {
		offices: [ 'glass_fins', 'deco', 'glass_blue', 'glass_dark', 'deco', 'concrete_office', 'loft' ], towers: [ 'deco', 'glass_fins', 'concrete_office', 'balcony_tower', 'deco', 'glass_banded', 'tower_white' ],
		mid: [ 'loft', 'deco', 'brick_brown', 'loft', 'concrete_office', 'deco', 'glass_banded', 'brick_red' ], low: [ 'brick_red', 'tenement', 'brick_brown', 'loft', 'tenement', 'masonry_cream' ],
		shop: [ 'brick_red', 'tenement', 'shopfront', 'loft', 'brick_brown' ], house: [ 'tenement', 'house_brick', 'house_brick', 'house_siding' ], brick: [ 'brick_red', 'tenement', 'brick_brown' ], stone: [ 'loft', 'heritage_stone' ], glass: GLASS,
		paint: { deco: [ ...LIMESTONE, ...TAN_BRICK, ...RED_BRICK, ...BROWN_BRICK ], loft: [ ...LIMESTONE, ...RED_BRICK, '#c2a78a' ], tenement: [ ...RED_BRICK, ...RED_BRICK, ...BROWN_BRICK ], house_brick: [ ...RED_BRICK, ...BROWN_BRICK, ...TAN_BRICK ] },
		accents: [ '#1f3a34', '#1d1e20', '#6e2a26', '#2a3a52', '#e2dfd6', '#54606a', '#4a3a2e', '#7a7468' ], roof: { house: [ 6, 'gabled', 0.7, ASPHALT ] }, typical: 11, setback: true, tanks: 0.1, rows: true,
	},
	// Seattle, Victoria and the towns up the Fraser: slim towers of pale concrete, white balconies and green-grey glass,
	// brick warehouses, wooden houses in soft colours.
	northwest: {
		offices: [ 'glass_fins', 'concrete_office', 'glass_banded', 'glass_blue', 'tower_white', 'glass_banded', 'metal_panel', 'concrete_office' ], towers: [ 'balcony_tower', 'tower_white', 'balcony_tower', 'tower_rails', 'concrete_office', 'tower_white', 'balcony_tower', 'glass_green', 'tower_rails' ],
		mid: [ 'balcony_tower', 'stucco_apartments', 'concrete_office', 'lowrise_wood', 'tower_white', 'brick_brown', 'tower_rails' ], low: [ 'stucco_apartments', 'lowrise_wood', 'shopfront', 'concrete_office', 'stucco_apartments', 'brick_red' ],
		shop: [ 'shopfront', 'brick_red', 'shopfront', 'masonry_cream' ], house: [ 'house_siding', 'house_shingle', 'house_stucco', 'house_special', 'house_siding', 'house_stucco' ], brick: [ 'brick_red', 'brick_brown', 'loft' ], stone: [ 'heritage_stone', 'masonry_cream' ], glass: [ 'balcony_tower', 'glass_banded', 'tower_rails', 'glass_fins', 'balcony_tower', 'tower_rails', 'glass_blue', 'glass_green' ],	// (Nearly every condo tower here is mapped as glass: pale slabs and balconies between it.)
		paint: { balcony_tower: [ '#f4f4f1', '#eae9e4', '#dfe1df', '#efe9dd' ], tower_white: [ '#f2f1ec', '#e6e3da', '#d8d6cf', '#ede4d3', '#cfcfca' ], tower_rails: [ '#f1f1ee', '#e2e3e1', '#d5d8d8' ], concrete_office: [ '#dad7d0', '#c9c6be', '#e6e2d9', '#bcb9b1' ], loft: [ ...RED_BRICK, ...BROWN_BRICK, '#c9a98a' ],
			house_siding: [ '#eeece4', '#cfd8d8', '#9fb0b8', '#7d8f86', '#c9c09a', '#4f6070', '#b9a58a', '#e6dcc4', '#8a6f5a', '#6d8494', '#a8b59f' ], stucco_apartments: [ '#efe9dc', '#e2dccf', '#d9d3c6', '#f2efe8', '#cdbfa8', '#c4cbcb', '#e8d9bf' ] },
		panes: [ '#a9c2c2', '#b3c6cc', '#9fb9b4', '#a3b7c4', '#b9c5c6', '#8fa9ab' ],	// (Glass: pale sea green, grey and sky.)
		accents: [ '#1f3a34', '#24364d', '#6e2a26', '#e9e7e0', '#2b2c2e', '#4c6b5a', '#6a4a35', '#707a80' ], roof: { house: [ 9, 'gabled', 0.6, ASPHALT ] }, garages: 0.35, porches: 0.45,
	},
	// Vancouver and the towns round it (scripts/vancouver/ has its neighbourhoods, its real buildings and what each of the rest is):
	// slim towers of pale concrete and sea-green glass over low blocks, white balconies, wooden houses in soft colours, brick by the port.
	vancouver: {
		offices: [ 'glass_banded', 'concrete_office', 'glass_fins', 'glass_banded', 'ribbon', 'eggcrate', 'concrete_office', 'metal_panel' ], towers: [ 'point_tower', 'tower_rails', 'point_tower', 'tower_white', 'point_tower', 'balcony_tower', 'point_tower' ],
		mid: [ 'point_tower', 'stucco_apartments', 'balcony_bands', 'lowrise_wood', 'point_tower', 'tower_rails' ], low: [ 'stucco_apartments', 'lowrise_wood', 'shopfront', 'stucco_apartments', 'lowrise_wood', 'concrete_office' ],
		shop: [ 'shopfront', 'brick_brown', 'shopfront', 'shopfront' ], house: [ 'house_siding', 'house_stucco', 'house_special', 'house_siding', 'house_stucco' ], brick: [ 'brick_red', 'brick_brown', 'loft' ], stone: [ 'heritage_stone' ], glass: [ 'point_tower', 'tower_rails', 'point_tower', 'glass_banded', 'glass_fins', 'point_tower', 'balcony_tower' ],
		also: [ 'eggcrate', 'mies', 'house_shingle', 'balcony_bands' ],
		paint: { point_tower: [ '#f4f3ef', '#ecebe6', '#e6e7e5', '#f1ebdf', '#dfe2e0', '#ece4d6', '#f6f5f2' ], balcony_bands: [ '#f0ece3', '#e6e1d5', '#ebebe6', '#dcd5c6', '#f3f1ec' ], balcony_tower: [ '#f0f0ed', '#e6e8e6', '#dcdfdd', '#eee8dc' ], tower_white: [ '#f1eee6', '#e8e4da', '#dedacf', '#ece3d3', '#d9d7d0' ], tower_rails: [ '#eef0ee', '#e2e5e3', '#d6dada', '#c9cecf' ], concrete_office: [ '#d3cfc6', '#c2beb4', '#ddd8cd', '#b1ada3', '#a89f92' ],
			ribbon: [ '#dcd7cb', '#cbc6ba', '#e3dfd6', '#b8b3a8' ], loft: [ ...RED_BRICK, ...BROWN_BRICK, '#c9a98a', '#d8cbb2' ], eggcrate: [ '#cdc8bd', '#bdb8ac', '#dad6cc' ], mies: [ '#2b2d2f', '#3b3630', '#1f2326' ], heritage_stone: [ '#cfc3ab', '#d9cfba', '#b9ad97' ],
			house_siding: [ '#eeece4', '#cfd8d8', '#9fb0b8', '#7d8f86', '#c9c09a', '#4f6070', '#b9a58a', '#e6dcc4', '#8a6f5a', '#6d8494', '#a8b59f' ], house_stucco: [ '#ece5d6', '#e2d9c8', '#d8d2c6', '#efeae0', '#dccfc0', '#cfc9bd', '#e6d6c6' ], house_special: [ '#eae4d6', '#ded6c5', '#e9e6df', '#d6cdbb', '#cfd2cf' ], house_shingle: [ '#8a7159', '#7a6350', '#96806a', '#6b6f68', '#5f6a63' ],
			stucco_apartments: [ '#e6dfd0', '#d9d1c1', '#cfc7b8', '#ebe6dc', '#c7b8a0', '#bfc5c4', '#dfceb4' ], lowrise_wood: [ '#cfc9bd', '#b7b1a4', '#8f9893', '#a4543f', '#d8d4ca', '#6f7a80', '#c0a98a' ], shopfront: [ '#d8d2c6', '#c7c0b2', '#b9a994', '#e2ddd2', '#a79a88', '#8f9492' ] },
		panes: [ '#b4cfcf', '#bdd0d6', '#aecbc3', '#b3c6d2', '#c6d3d5', '#a2bdbf' ],
		sheen: { point_tower: [ 'aqua', 'mint', 'sky', 'aqua', 'clear', 'ice', 'teal' ], balcony_tower: [ 'aqua', 'sky', 'mint', 'clear' ], tower_rails: [ 'aqua', 'sky', 'clear', 'mint', 'ice', 'steel' ], glass_banded: [ 'sky', 'aqua', 'blue', 'deep', 'silver', 'steel' ], glass_fins: [ 'sky', 'silver', 'blue', 'aqua', 'deep' ] },
		accents: [ '#1f3a34', '#24364d', '#6e2a26', '#e9e7e0', '#2b2c2e', '#4c6b5a', '#6a4a35', '#707a80' ], roof: { house: [ 9, 'gabled', 0.6, ASPHALT ] }, garages: 0.1, porches: 0.45, yards: true, surveyed: true,
	},
	// The rest of the United States and Canada: siding and brick houses with shingle roofs, garages and porches.
	us: {
		offices: [ 'glass_fins', 'glass_blue', 'glass_dark', 'concrete_office', 'glass_banded', 'metal_panel' ], towers: [ 'glass_fins', 'concrete_office', 'balcony_tower', 'tower_white', 'glass_banded', 'deco' ],
		mid: [ 'concrete_office', 'glass_banded', 'brick_brown', 'metal_panel', 'lowrise_wood', 'stucco_apartments' ], low: [ 'brick_red', 'brick_brown', 'concrete_office', 'lowrise_wood', 'brick_red', 'shopfront', 'metal_panel' ],
		shop: [ 'shopfront', 'brick_red', 'brick_brown', 'shopfront' ], house: [ 'house_siding', 'house_brick', 'house_siding', 'house_siding', 'house_brick', 'house_shingle' ], brick: [ 'brick_red', 'brick_brown' ], stone: [ 'heritage_stone', 'masonry_cream' ], glass: GLASS,
		paint: { house_siding: [ '#eeece4', '#d9dcd6', '#a9b8be', '#8f9f93', '#cfc4a4', '#6b7885', '#c4b39a', '#e6dcc4', '#b3b9bb', '#efe9da', '#a7b39c', '#8a7768' ], house_brick: [ ...RED_BRICK, ...BROWN_BRICK, ...TAN_BRICK ] },
		accents: [ '#1c2530', '#24352c', '#5a1f22', '#e9e7e0', '#2b2c2e', '#33506b', '#6a4a35', '#707a80' ], roof: { house: [ 10, 'gabled', 0.68, ASPHALT ], low: [ 2, 'hipped', 0.5, ASPHALT ] }, garages: 0.75, porches: 0.5,
	},
	// California to Texas, and Florida: stucco, low tile roofs.
	sunbelt: {
		offices: [ 'glass_fins', 'glass_blue', 'concrete_office', 'glass_dark', 'glass_banded' ], towers: [ 'glass_fins', 'tower_white', 'concrete_office', 'balcony_tower', 'tower_rails' ], mid: [ 'concrete_office', 'stucco_apartments', 'glass_banded', 'tower_white', 'metal_panel' ],
		low: [ 'stucco_apartments', 'shopfront', 'concrete_office', 'stucco_apartments', 'masonry_cream' ], shop: [ 'shopfront', 'shopfront', 'pale' ], house: [ 'house_stucco', 'house_stucco', 'house_stucco', 'house_siding' ], brick: [ 'brick_red', 'masonry_cream' ], stone: [ 'heritage_stone' ], glass: GLASS,
		paint: { house_stucco: [ '#ecdfc6', '#e2cfae', '#efe7d8', '#d9c1a0', '#dcc9b3', '#e6d8c5', '#cfb597', '#f2ede2' ], stucco_apartments: [ '#ecdfc6', '#e5cfae', '#d9b490', '#f0e8da', '#cdb79b' ], house_siding: [ '#e9e5da', '#c9d0cb', '#d8caa9', '#a9b5b7' ] },
		accents: [ '#5a3a28', '#2d4a4a', '#1f2a38', '#7a3a28', '#e9e4d8', '#3c5a44', '#6b6258', '#2b2b2d' ], roof: { house: [ 9, 'hipped', 0.42, [ ...CLAY, ...CLAY_OLD, '#7a6f64', '#8a7a68' ] ], low: [ 3, 'skirt', 0.4, CLAY ] }, garages: 0.8,
	},
	// Paris inside its boulevards: cream stone, tall windows, iron balconies, mansards of zinc and slate.
	paris: {
		bank: 4.8, even: 50, zinc: true, wide: [ [ /^pont alexandre/i, 20 ], [ /^avenue des champs/i, 24 ], [ /^avenue winston.churchill/i, 20 ] ],
		offices: [ 'glass_fins', 'concrete_office', 'glass_banded' ], towers: [ 'slabs', 'concrete_office', 'tower_white' ], mid: [ 'haussmann', 'haussmann', 'haussmann', 'haussmann', 'haussmann', 'haussmann', 'haussmann', 'haussmann', 'haussmann', 'haussmann', 'haussmann', 'tower_white', 'haussmann' ],
		low: [ 'haussmann', 'haussmann', 'haussmann', 'haussmann', 'shuttered', 'haussmann' ], shop: [ 'haussmann', 'haussmann', 'shuttered' ], house: [ 'haussmann', 'shuttered' ], brick: [ 'deco' ], stone: [ 'haussmann' ], glass: [ 'glass_fins', 'glass_banded' ],
		paint: { haussmann: [ '#e8dcc3', '#e3d5b9', '#ece2ce', '#ddcfb3', '#e6dac6', '#efe6d4' ], shuttered: [ '#efe6d4', '#e6d9c0', '#ece5d8' ], deco: [ '#b8765a', '#c9a27e' ], slabs: [ '#dcd6ca', '#cfcac0' ], tower_white: [ '#ddd6c8', '#d3ccbe', '#e4ded1' ], concrete_office: [ '#d8d1c3', '#cbc5b9' ] },
		accents: [ '#22382f', '#1f2c44', '#5a1f24', '#1d1f22', '#3a4a3f', '#73563a', '#2a4a5a', '#6d6a64' ], roof: { house: [ 8, 'mansard', 1, [ 'zinc', 'slate' ] ], low: [ 9, 'mansard', 1, [ 'zinc', 'zinc', 'slate' ] ], mid: [ 9, 'mansard', 1, [ 'zinc', 'zinc', 'slate' ] ] }, typical: 18, palaces: 1.1, inTown: true, slates: true, also: [ 'paris_trim' ], fronts: [ 'haussmann' ], works: [ 'haussmann', 'haussmann', 'shuttered' ], sheds: [ 'shuttered' ],
	},
	// Provincial France north of the sun, Brussels, Luxembourg.
	france: {
		offices: GLASS, towers: [ 'slabs', 'tower_white', 'slabs', 'concrete_office' ], mid: [ 'haussmann', 'haussmann', 'haussmann', 'slabs', 'stucco_apartments', 'tower_white' ], low: [ 'shuttered', 'haussmann', 'haussmann', 'shuttered', 'haussmann', 'stucco_apartments' ], shop: [ 'shuttered', 'haussmann' ],
		house: [ 'shuttered', 'house_stucco', 'shuttered' ], brick: [ 'terrace' ], stone: [ 'haussmann' ], glass: GLASS, paint: { '*': [ ...CREAMS, ...PASTELS ], haussmann: LIMESTONE, terrace: RED_BRICK, slabs: [ '#e2ddd2', '#d5d0c5', '#e6d6bd' ] },
		accents: [ '#8ba3a8', '#5c7a86', '#e9e7e1', '#6d3b34', '#6f7f6a', '#7a8f93', '#7b5a42', '#a9b3ad' ], roof: { house: [ 10, 'gabled', 0.85, [ ...SLATE, ...CLAY_DARK, ...CLAY ] ], low: [ 9, 'skirt', 0.8, [ ...SLATE, ...CLAY_DARK, ...SLATE ] ], mid: [ 4, 'mansard', 1, [ 'slate', 'zinc' ] ] }, typical: 11, rows: true, slates: true, also: [ 'paris_trim' ], fronts: [ 'haussmann' ],
	},
	// London: white stucco out west, yellow brick terraces with black railings, rows of Victorian houses with bays, red mansion flats, Portland stone in the
	// middle. Its fronts are built out from the wall (fronts-london.js); each part's own mix is in scripts/london/hoods.mjs.
	london: {
		bank: 4.6, even: 50, clearance: 8.5, short: true, offices: [ 'glass_fins', 'glass_banded', 'glass_blue', 'concrete_office', 'glass_fins' ], towers: [ 'slabs', 'balcony_tower', 'slabs', 'tower_rails', 'concrete_office' ], mid: [ 'ldn_mansion', 'concrete_office', 'loft', 'slabs', 'ldn_mansion' ],
		low: [ 'ldn_villa', 'ldn_brick', 'ldn_villa', 'ldn_mansion', 'ldn_villa' ], shop: [ 'ldn_brick', 'ldn_villa', 'ldn_brick' ], house: [ 'ldn_villa', 'ldn_villa', 'ldn_villa', 'ldn_villa', 'house_stucco' ], brick: [ 'ldn_brick', 'ldn_villa' ], stone: [ 'portland' ], glass: [ 'glass_fins', 'glass_blue', 'glass_banded' ],
		also: [ 'ldn_trim', 'ldn_stucco', 'portland', 'granite', 'glass_dark', 'house_brick', 'castle' ], without: [ 'metal_panel' ],
		paint: { ldn_stucco: [ '#f4f0e6', '#f1ecdf', '#f6f3ea', '#ede7d8', '#f3eee2' ], ldn_brick: [ '#c0a273', '#b3956a', '#a98c66', '#c8ab7d', '#9f8763', '#b89a72', '#8a6a50', '#a4503a' ], ldn_villa: [ '#b3956a', '#a4503a', '#c0a273', '#97462f', '#a98c66', '#b05c43', '#b89a72', '#8f5a48' ],
			ldn_mansion: [ '#a4503a', '#97462f', '#b05c43', '#9c4a36', '#a85540', '#b3956a' ], portland: [ '#e6dfcf', '#ddd6c6', '#ece6d8', '#d6cebc', '#e2dac8' ], loft: [ '#b3956a', '#a98c66', '#a4503a', '#8a6a50', '#e2dac8', '#c0a273' ], house_stucco: [ '#efeae0', '#e6dfd0', '#dcd8d0', '#f2efe8' ], house_brick: [ '#a85f48', '#b3956a', '#9a5642' ],
			slabs: [ '#cdc8be', '#b9907a', '#d5d2ca', '#a98c72' ], concrete_office: [ '#d3cdc1', '#c4beb2', '#dcd8ce' ], granite: [ '#b7ab9a', '#a8938a', '#c9bfae', '#8f8a86' ] },
		accents: [ '#16181b', '#1d2f4d', '#6f1d21', '#1f4234', '#16181b', '#3c4a52', '#b88a2e', '#5b2f4a', '#24505e', '#dcd8cc' ], roof: { house: [ 10, 'gabled', 0.78, [ ...SLATE, ...SLATE, ...SLATE, ...CLAY_DARK ] ], low: [ 4, 'mansard', 1, [ 'slate' ] ], mid: [ 5, 'mansard', 1, [ 'slate' ] ] },
		typical: 11, rows: true, inTown: true, slates: true, fronts: [ 'ldn_stucco', 'ldn_brick', 'ldn_mansion', 'ldn_villa', 'portland' ], works: [ 'loft' ], sheds: [ 'ldn_brick' ],
		red: /^(the mall|constitution hill|spur road)$/i, wide: [ [ /^the mall$/i, 19 ], [ /^constitution hill$/i, 12 ] ],
		shopStreets: /(high (street|road)|broadway|upper street|king's road|kings road|portobello|oxford street|regent street|piccadilly|strand|charing cross|shaftesbury|tottenham court|bond street|carnaby|brick lane|kingsland|sloane street|fulham road|marylebone|baker street|edgware|old compton|long acre|neal street|knightsbridge|camden|essex road|wardour|dean street|frith|greek street|haymarket|borough|bethnal green road|commercial street|westbourne grove|queensway|lavender hill|northcote|exmouth|lamb's conduit|cheapside|fleet street) /i,
	},
	// Britain and Ireland: brick terraces, slate and clay roofs, chimneys.
	britain: {
		offices: [ 'glass_fins', 'glass_blue', 'concrete_office', 'glass_banded', 'metal_panel' ], towers: [ 'slabs', 'glass_fins', 'balcony_tower', 'tower_rails', 'slabs' ], mid: [ 'brick_brown', 'loft', 'concrete_office', 'glass_banded', 'georgian', 'deco' ],
		low: [ 'georgian', 'terrace', 'georgian', 'brick_brown', 'loft', 'terrace' ], shop: [ 'terrace', 'georgian', 'brick_brown', 'shopfront' ], house: [ 'terrace', 'terrace', 'terrace', 'house_stucco' ], brick: [ 'terrace', 'georgian' ], stone: [ 'georgian', 'heritage_stone' ], glass: GLASS,
		paint: { terrace: [ '#a85f48', '#9a5642', '#b8765a', '#8f5a48', '#b48f68', '#a98a68' ], georgian: [ '#b99e78', '#a98d6a', '#c4ab88', '#a06a52', '#efebe0', '#e9e4d6' ], house_stucco: [ '#efeae0', '#e6dfd0', '#dcd8d0', '#f2efe8' ], loft: [ ...LIMESTONE, '#efebe2' ], deco: [ ...RED_BRICK, ...TAN_BRICK ], slabs: [ '#cdc8be', '#b9907a', '#d5d2ca' ] },
		accents: DOORS, roof: { house: [ 10, 'gabled', 0.78, [ ...SLATE, ...SLATE, ...CLAY_DARK, '#85604e' ] ], low: [ 6, 'skirt', 0.8, SLATE ] }, typical: 10.5, rows: true, chimneys: 1, slates: true,
	},
	// The Low Countries, Denmark and the north of Germany: brick, big white windows, steep tiled roofs.
	northsea: {
		offices: GLASS, towers: [ 'slabs', 'glass_fins', 'balcony_tower', 'deco' ], mid: [ 'deco', 'brick_brown', 'slabs', 'glass_banded', 'loft', 'wien' ], low: [ 'gracht', 'gracht', 'gracht', 'terrace', 'gracht', 'gracht', 'wien' ], shop: [ 'gracht', 'gracht', 'wien', 'terrace' ],
		house: [ 'terrace', 'terrace', 'terrace', 'house_stucco' ], brick: [ 'gracht', 'terrace' ], stone: [ 'wien' ], glass: GLASS, paint: { terrace: [ ...RED_BRICK, ...BROWN_BRICK, '#5e4a44' ], gracht: [ '#6e4a3c', '#7a5040', '#5b423a', '#8a5a48', '#4f3f3a', '#94604c', '#6a5048', '#3f3a38', '#a06a52', '#e4ddcc', '#7d6050' ], deco: [ ...RED_BRICK, ...BROWN_BRICK ], wien: [ ...CREAMS, '#d9d2c2', '#cfc6b4', '#e6d9c0', '#b9836a' ], '*': CREAMS },
		accents: [ '#1f4a38', '#1d1e20', '#24405f', '#7c2a26', '#e6e3da', '#3a5a4a', '#5a4030', '#54626a' ], roof: { house: [ 10, 'gabled', 1, [ ...CLAY, ...CLAY_DARK, ...SLATE ] ], low: [ 8, 'skirt', 1, [ ...CLAY, ...SLATE ] ] }, typical: 12, rows: true, gables: { gracht: [ 7, 1.2, true ] }, also: [ 'roma_trim', 'ldn_trim' ], fronts: [ 'gracht', 'wien' ], chimneys: 0.6, slates: true,
	},
	// Germany, Austria, Bohemia, Poland, Hungary: ornamented plaster fronts, red tile, panel-built flats.
	central: {
		offices: GLASS, towers: [ 'slabs', 'slabs', 'glass_fins', 'tower_white' ], mid: [ 'wien', 'wien', 'wien', 'slabs', 'wien', 'stucco_apartments', 'glass_banded', 'wien' ], low: [ 'wien', 'wien', 'wien', 'stucco_apartments', 'wien', 'shuttered', 'wien' ], shop: [ 'wien', 'wien', 'shopfront' ],
		house: [ 'house_stucco', 'house_stucco', 'shuttered' ], brick: [ 'terrace' ], stone: [ 'wien' ], glass: GLASS, paint: { wien: [ '#e9d5a4', '#e3c98f', '#ece2cc', '#d9cdb4', '#cfd4c2', '#e6c6ae', '#dcdad0', '#e8dcc0', '#c9bda6', '#d8b79a', '#efe8d8', '#c8cfcf', '#d9b27a' ], '*': [ ...CREAMS, ...PASTELS ], terrace: RED_BRICK, slabs: [ '#dcd8cd', '#e3cfae', '#cfd6d2', '#e0c0a4', '#d5d3cb' ] },
		accents: [ '#5a4030', '#2f4a3a', '#3a3f44', '#6d3a2e', '#7a7468', '#2f4458', '#8a7a62', '#4a3630' ], roof: { house: [ 10, 'gabled', 0.95, [ ...CLAY, ...CLAY_DARK, ...CLAY ] ], low: [ 9, 'skirt', 0.95, [ ...CLAY, ...CLAY_DARK ] ], mid: [ 6, 'skirt', 0.9, [ ...CLAY, ...CLAY_DARK ] ] }, typical: 16, eaves: 0.7, also: [ 'roma_trim' ], fronts: [ 'wien' ],
	},
	alps: {
		offices: GLASS, towers: [ 'slabs', 'tower_white' ], mid: [ 'stucco_apartments', 'chalet', 'ornate' ], low: [ 'chalet', 'chalet', 'shuttered', 'chalet', 'ornate' ], shop: [ 'chalet', 'ornate' ], house: [ 'chalet', 'chalet', 'chalet', 'house_stucco' ], brick: [ 'ornate' ], stone: [ 'ornate' ], glass: GLASS,
		paint: { '*': [ '#f2eee4', '#efe7d8', '#ece4d2' ] }, accents: [ '#6e2a24', '#2f5a42', '#5a4030', '#e6e0d2', '#7a3a2a', '#3f6b57', '#4a3a2e', '#8a5a3a' ], roof: { house: [ 10, 'gabled', 0.5, [ '#6b5a4e', '#59524c', '#7a5444', '#5f6266' ] ], low: [ 10, 'gabled', 0.5, [ '#6b5a4e', '#59524c', '#7a5444', '#5f6266' ] ], mid: [ 6, 'skirt', 0.6, SLATE ] }, typical: 10, eaves: 1.1,
	},
	nordic: {
		offices: GLASS, towers: [ 'slabs', 'glass_fins', 'tower_white' ], mid: [ 'wien', 'wien', 'stucco_apartments', 'slabs', 'glass_banded' ], low: [ 'wien', 'wien', 'wien', 'stucco_apartments', 'house_timber' ], shop: [ 'wien', 'house_timber', 'shopfront' ], house: [ 'house_timber' ], brick: [ 'terrace' ], stone: [ 'wien' ], glass: GLASS,
		paint: { house_timber: [ '#9c3b30', '#a8443a', '#e9c987', '#f1efe8', '#c9d2d4', '#8b3a30', '#dfb873', '#7f9488', '#eceae2' ], wien: [ '#e6b98a', '#e9cfa0', '#dba88a', '#efe0c2', '#e3c08f', '#d9d6c8' ], '*': CREAMS, terrace: RED_BRICK },
		accents: DOORS, roof: { house: [ 10, 'gabled', 0.85, [ ...CLAY_DARK, ...SLATE, '#3f4347' ] ], low: [ 9, 'skirt', 0.7, [ ...SLATE, ...CLAY_DARK, '#4f7a6c' ] ], mid: [ 6, 'skirt', 0.6, [ ...SLATE, '#4f7a6c' ] ] }, typical: 12, chimneys: 0.6, also: [ 'roma_trim' ], fronts: [ 'wien' ],
	},
	// Russia and its neighbours, the Baltics, the Balkans inland.
	east: {
		offices: GLASS, towers: [ 'slabs', 'slabs', 'slabs', 'glass_fins', 'tower_white' ], mid: [ 'slabs', 'slabs', 'wien', 'slabs' ], low: [ 'wien', 'slabs', 'wien', 'slabs', 'wien', 'stucco_apartments' ], shop: [ 'wien', 'shopfront' ], house: [ 'house_stucco', 'house_timber', 'house_brick', 'house_stucco' ], brick: [ 'brick_red', 'masonry_cream' ], stone: [ 'wien' ], glass: GLASS,
		paint: { wien: [ '#e9c98a', '#e6d9b8', '#d9b9a0', '#cfd9c4', '#efe6cf', '#c9d5da' ], slabs: [ '#d5d1c7', '#c9c5bb', '#e0d6c0', '#cfd6da', '#d9c5ac', '#bfc3c1' ], '*': [ ...CREAMS, ...PASTELS ] }, accents: [ '#6f8f9a', '#a86a4a', '#5a7a5f', '#c9b27a', '#5a4a42', '#8a9a9f', '#7a3a32', '#d9d5ca' ],
		roof: { house: [ 10, 'gabled', 0.75, [ ...TIN, ...CLAY_DARK ] ], low: [ 5, 'skirt', 0.45, [ ...TIN, '#5f7a6a' ] ] }, typical: 14, also: [ 'roma_trim' ], fronts: [ 'wien' ],
	},
	// The Mediterranean from Lisbon to Dubrovnik, the south of France: ochres and pinks, shutters, clay tiles.
	med: {
		offices: [ 'glass_fins', 'concrete_office', 'glass_banded', 'tower_white' ], towers: [ 'tower_white', 'slabs', 'tower_white', 'balcony_tower' ], mid: [ 'shuttered', 'tower_white', 'shuttered', 'stucco_apartments', 'shuttered', 'haussmann' ], low: [ 'shuttered', 'shuttered', 'shuttered', 'stucco_apartments', 'shuttered' ],
		shop: [ 'shuttered', 'shuttered', 'shopfront' ], house: [ 'shuttered' ], brick: [ 'brick_red' ], stone: [ 'haussmann', 'shuttered' ], glass: GLASS, paint: { shuttered: OCHRES, stucco_apartments: OCHRES, haussmann: [ '#ecdcb8', '#e6cfa2', '#f0e6d0', '#e9c9a8' ], tower_white: [ '#f0ebe0', '#efe0c6', '#e9d2b4' ], '*': OCHRES }, accents: SHUTTERS,
		roof: { house: [ 10, 'hipped', 0.42, [ ...CLAY_OLD, ...CLAY ] ], low: [ 9, 'skirt', 0.42, [ ...CLAY_OLD, ...CLAY ] ], mid: [ 5, 'skirt', 0.4, [ ...CLAY_OLD, ...CLAY ] ] }, typical: 12, terraces: true, inTown: true,
	},
	// Spain, and Barcelona above all: an iron balcony at every tall door, patterns cut in the plaster, flat roofs lived on. (fronts-europe.js)
	iberia: {
		offices: [ 'glass_fins', 'concrete_office', 'glass_banded', 'tower_white' ], towers: [ 'tower_white', 'slabs', 'tower_white', 'balcony_tower' ], mid: [ 'eixample', 'eixample', 'eixample', 'eixample', 'tower_white', 'eixample', 'stucco_apartments' ], low: [ 'eixample', 'eixample', 'eixample', 'shuttered', 'eixample', 'stucco_apartments' ],
		shop: [ 'eixample', 'eixample', 'shuttered' ], house: [ 'shuttered', 'shuttered', 'pale' ], brick: [ 'brick_red' ], stone: [ 'eixample' ], glass: GLASS, paint: { eixample: [ '#e6cfa6', '#dcc096', '#e9dabd', '#d9b48c', '#e3bfa0', '#cfc2a8', '#d6c7a6', '#c9b08c', '#e8d6c4', '#cdbf9f', '#d8a98a', '#c4c4ae', '#ece2cc' ], shuttered: OCHRES, tower_white: [ '#efe6d6', '#e3cdb0', '#d9b99a', '#e9dcc6' ], stucco_apartments: [ '#e6cfae', '#d9b491', '#eee3cf', '#cf9f7e' ], brick_red: [ '#b06a4e', '#a4603f' ], slabs: [ '#e0cfb4', '#d3b99a', '#e6ddcc' ], '*': OCHRES },
		accents: [ '#3f5a48', '#5b4436', '#4c6b5a', '#6f5a42', '#2f4a44', '#7a5a42', '#55684f', '#3a3f3c' ], roof: { house: [ 10, 'hipped', 0.42, [ ...CLAY_OLD, ...CLAY ] ], low: [ 2, 'skirt', 0.4, [ ...CLAY_OLD, ...CLAY ] ] }, typical: 17, terraces: true, inTown: true, fronts: [ 'eixample' ],
	},
	// Italy: Rome's fronts in each town's own ochres and creams.
	italy: {
		offices: [ 'glass_fins', 'concrete_office', 'glass_banded', 'tower_white' ], towers: [ 'tower_white', 'slabs', 'tower_white', 'balcony_tower' ], mid: [ 'roma_grand', 'roma_grand', 'tower_white', 'roma_grand', 'stucco_apartments', 'roma_grand' ], low: [ 'roma', 'roma_grand', 'roma', 'roma', 'stucco_apartments', 'roma' ],
		shop: [ 'roma', 'roma', 'roma_grand' ], house: [ 'roma' ], brick: [ 'brick_red' ], stone: [ 'roma_grand' ], glass: GLASS, paint: { roma: [ '#e2b981', '#e9d0a2', '#dba873', '#eadcc0', '#d79a78', '#e6c79a', '#efe4cc', '#cf9068', '#e3c4ac' ], roma_grand: [ '#e6d6b8', '#dcc6a0', '#e9e0cc', '#d6b48c', '#e0cbb0', '#cfb592', '#e8d2ae' ], tower_white: [ '#f0ebe0', '#efe0c6', '#e9d2b4' ], '*': OCHRES }, accents: [ '#4f6a52', '#5f6f5e', '#6b5a47', '#3f5a48', '#7b6c57', '#5b4a3a', '#6d7b70', '#4c5f6a' ],
		roof: { house: [ 10, 'hipped', 0.4, [ ...CLAY_OLD, ...CLAY ] ], low: [ 9, 'skirt', 0.4, [ ...CLAY_OLD, ...CLAY ] ], mid: [ 7, 'skirt', 0.38, [ ...CLAY_OLD, ...CLAY ] ] }, eaves: 0.8, typical: 14, terraces: true, inTown: true, also: [ 'roma_trim' ], fronts: [ 'roma', 'roma_grand' ],
	},
	// Nice, Monaco, Cannes and Marseille: belle époque palaces in cream and pink, shutters, white blocks of flats stacked up the hill.
	riviera: {
		even: 50, offices: [ 'glass_fins', 'tower_white', 'concrete_office' ], towers: [ 'tower_white', 'balcony_tower', 'tower_white', 'balcony_bands', 'slabs' ], mid: [ 'roma_grand', 'roma_grand', 'tower_white', 'roma_grand', 'haussmann', 'tower_white' ], low: [ 'roma_grand', 'roma', 'roma_grand', 'stucco_apartments', 'roma', 'haussmann' ],
		shop: [ 'roma', 'roma_grand' ], house: [ 'roma', 'roma', 'shuttered' ], brick: [ 'brick_red' ], stone: [ 'haussmann', 'roma_grand' ], glass: GLASS, paint: { roma: [ '#e8c48a', '#dd9f78', '#eccf9e', '#e6b79a', '#f0dfbd', '#e9c3ab', '#d98f6c', '#f1e4cb' ], roma_grand: [ '#f0e6cf', '#ecd9b8', '#f1dccb', '#e9c9a8', '#f3ece0', '#e6cfae', '#efd0b8' ], haussmann: [ '#ecdcb8', '#f0e6d0', '#e9d8c0' ], tower_white: [ '#f3efe6', '#f0e6d4', '#eadbc4', '#f1e0cc' ], '*': OCHRES }, accents: [ '#6f8f86', '#4c7a86', '#8ba3a0', '#5f7f6a', '#93a58a', '#7a8f93', '#a8744a', '#5c7a86' ],
		roof: { house: [ 10, 'hipped', 0.4, [ ...CLAY, ...CLAY_OLD ] ], low: [ 7, 'skirt', 0.4, [ ...CLAY, ...CLAY_OLD ] ], mid: [ 4, 'skirt', 0.4, [ ...CLAY, ...CLAY_OLD ] ] }, eaves: 0.6, typical: 15, terraces: true, inTown: true, also: [ 'roma_trim', 'paris_trim' ], fronts: [ 'roma', 'roma_grand', 'haussmann' ],
	},
	// Rome: ochre houses with louvred shutters in the old middle, the capital's tall palazzi of the 1880s round it, under clay tiles on deep wooden eaves.
	// Its fronts are built out from the wall (fronts-rome.js); each part's own mix is in scripts/rome/hoods.mjs.
	rome: {
		bank: 9, even: 60, clearance: 8, short: true, offices: [ 'concrete_office', 'glass_banded', 'tower_white' ], towers: [ 'tower_white', 'slabs', 'tower_white' ], mid: [ 'roma_grand', 'roma_grand', 'roma_grand', 'roma_grand', 'stucco_apartments' ],
		low: [ 'roma', 'roma_grand', 'roma', 'stucco_apartments', 'roma' ], shop: [ 'roma', 'roma_grand' ], house: [ 'roma' ], brick: [ 'brick_red' ], stone: [ 'portland', 'roma_grand' ], glass: [ 'glass_banded', 'glass_fins' ],
		also: [ 'roma_trim', 'portland', 'shuttered', 'castle', 'deco' ], paint: {
			roma: [ '#dba765', '#d39b5a', '#cf8c5e', '#e2b97f', '#c9805c', '#e7cb9c', '#d8a585', '#c8794f', '#ead6b4', '#dcae7c', '#b96f50', '#e0a96f' ], roma_grand: [ '#ddb47e', '#d9a682', '#e3c89f', '#cf9a72', '#e7d4b6', '#dac1a2', '#c98d68', '#ead9c2', '#d3a56e' ],
			portland: [ '#e9dfcb', '#e3d8c2', '#efe7d6' ], tower_white: [ '#efe3cc', '#e6cfae', '#e9dcc8', '#dcc09c' ], stucco_apartments: [ '#e6c69a', '#ddb088', '#e9d7b8', '#d6a47a', '#ecdfc8' ], brick_red: [ '#b9795a', '#a96a4e' ], concrete_office: [ '#dccfb8', '#d2c6b2' ], slabs: [ '#e2d2b6', '#d9c3a2' ], '*': OCHRES },
		accents: [ '#5f6f5e', '#6b5a47', '#4d5f50', '#7b6c57', '#828879', '#584635', '#3f5547', '#6d7b70' ], roof: { house: [ 10, 'hipped', 0.36, [ ...CLAY_OLD, ...CLAY ] ], low: [ 8, 'skirt', 0.36, [ ...CLAY_OLD, ...CLAY ] ], mid: [ 6, 'skirt', 0.36, [ ...CLAY_OLD, ...CLAY ] ] }, eaves: 0.8,
		typical: 18, palaces: 1.15, terraces: true, inTown: true, fronts: [ 'roma', 'roma_grand' ], works: [ 'roma', 'stucco_apartments' ], sheds: [ 'roma' ],
		shopStreets: /(via del corso|condotti|borgognona|frattina|via nazionale|cola di rienzo|tritone|babuino|ottaviano|giubbonari|campo de|governo vecchio|coronari|via cavour|candia|lungaretta|vittorio veneto|torre argentina|pellegrino|via dei serpenti|del boschetto|urbana|due macelli|sistina|della croce|ripetta|scrofa|panisperna|leccosa|cestari|gesu|plebiscito|vittorio emanuele|arenula|trastevere|della scala|del moro|san francesco a ripa|marmorata|appia nuova|merulana|principe amedeo|giolitti|marsala|san marco|crescenzio|borgo pio|conciliazione|pastini|seminario|orfani|rotonda|navona|farnese|giulia|monserrato|cappellari|baullari|cancelleria|sant.eustachio)/i,
	},
	// Greece, Cyprus, Malta: white flats with balconies.
	aegean: {
		offices: [ 'glass_fins', 'concrete_office' ], towers: [ 'tower_white', 'slabs' ], mid: [ 'tower_white', 'stucco_apartments', 'pale' ], low: [ 'stucco_apartments', 'tower_white', 'pale', 'stucco_apartments' ], shop: [ 'pale', 'stucco_apartments' ], house: [ 'pale', 'pale', 'shuttered' ], brick: [ 'shuttered' ], stone: [ 'pale' ], glass: GLASS,
		paint: { '*': [ '#f6f4ee', '#f3efe6', '#f6f4ee', '#efe6d2', '#eee0c8' ] }, accents: [ '#2f6a9a', '#3a7fa8', '#7a5a42', '#e6e3da', '#4c7a86', '#5a7a5f', '#8a8f92', '#29557f' ], roof: { house: [ 4, 'hipped', 0.42, CLAY ], low: [ 2, 'skirt', 0.4, CLAY ] }, typical: 13, terraces: true, inTown: true,
	},
	turkey: {
		offices: GLASS, towers: [ 'slabs', 'balcony_tower', 'glass_fins' ], mid: [ 'slabs', 'stucco_apartments', 'shuttered' ], low: [ 'stucco_apartments', 'ornate', 'stucco_apartments', 'shuttered' ], shop: [ 'pale', 'ornate' ], house: [ 'house_stucco', 'shuttered', 'pale' ], brick: [ 'brick_red' ], stone: [ 'ornate' ], glass: GLASS,
		paint: { '*': [ '#efe0c4', '#e6c9a0', '#e9d9c2', '#dfb596', '#f0ebe0', '#d9c8a8', '#e8c6b4' ] }, accents: [ '#8a4a3a', '#5c7a86', '#e6e1d4', '#4a5a5f', '#7a5a42', '#3f6b57', '#a86a4a', '#2f3437' ], roof: { house: [ 9, 'hipped', 0.5, CLAY ], low: [ 7, 'skirt', 0.45, CLAY ] }, typical: 13, inTown: true,
	},
	// North Africa, Arabia, Persia: flat roofs, pale render.
	desert: {
		offices: [ 'glass_fins', 'glass_blue', 'glass_banded', 'pale' ], towers: [ 'pale', 'glass_fins', 'slabs', 'tower_white', 'glass_blue' ], mid: [ 'pale', 'pale', 'slabs', 'stucco_apartments' ], low: [ 'pale', 'pale', 'pale', 'stucco_apartments', 'rough_brick' ], shop: [ 'pale' ], house: [ 'pale', 'pale', 'pale', 'rough_brick' ], brick: [ 'rough_brick' ], stone: [ 'pale' ], glass: GLASS,
		paint: { '*': [ '#e6d5b5', '#d9c49e', '#ecdfc6', '#e2cba6', '#cfb893', '#efe6d4', '#dcc7ab', '#c4ab8c', '#d9b093', '#f3efe6', '#c9bfae', '#d2a582', '#e9e2d3' ], rough_brick: [ '#a8694e', '#9a6048' ] }, accents: [ '#4a6a72', '#7a4a32', '#3f6b57', '#a8864a', '#5a5a58', '#e0d6c0', '#6b3a2a', '#8a9a90' ], roof: {}, typical: 12, dusty: true, inTown: true,
	},
	africa: {
		offices: [ 'glass_blue', 'concrete_office', 'glass_banded' ], towers: [ 'slabs', 'concrete_office', 'pale', 'tower_white' ], mid: [ 'pale', 'slabs', 'concrete_office' ], low: [ 'pale', 'pale', 'stucco_apartments', 'rough_brick' ], shop: [ 'pale' ], house: [ 'pale', 'house_stucco', 'pale', 'rough_brick' ], brick: [ 'rough_brick' ], stone: [ 'pale' ], glass: GLASS,
		paint: { '*': [ '#e8d6b4', '#dfc19a', '#cfd9c9', '#e9c98f', '#d9a586', '#efe6d2', '#b9cdd2', '#d2b08c' ], rough_brick: [ '#a8694e', '#b87a5a' ] }, accents: [ '#2f6a8a', '#8a3a2a', '#3f7a4a', '#c99a3a', '#4a4a48', '#d9d2c0', '#6b4a32', '#5a8a90' ], roof: { house: [ 9, 'hipped', 0.42, TIN ], low: [ 3, 'skirt', 0.3, TIN ] }, typical: 7,
	},
	// India and its neighbours: painted concrete flats, balconies, flat roofs lived on.
	india: {
		offices: [ 'glass_blue', 'glass_banded', 'concrete_office' ], towers: [ 'india_flats', 'slabs', 'india_flats', 'tower_white' ], mid: [ 'india_flats', 'india_flats', 'slabs', 'stucco_apartments' ], low: [ 'india_flats', 'india_flats', 'india_flats', 'rough_brick' ], shop: [ 'india_flats' ], house: [ 'india_flats', 'india_flats', 'rough_brick' ], brick: [ 'rough_brick' ], stone: [ 'haveli', 'heritage_stone' ], glass: GLASS,
		...INDIAN,
	},
	// Mumbai's island: the English city's stone arcades, a mile and more of thirties flats along Marine Drive, old lanes of shops under
	// flats, and towers standing in all of it. What stands where: scripts/mumbai/hoods.mjs.
	mumbai: {
		offices: [ 'glass_fins', 'glass_blue', 'glass_banded', 'concrete_office' ], towers: [ 'tower_white', 'slabs', 'glass_fins', 'india_flats' ], mid: [ 'india_flats', 'india_flats', 'tower_white', 'slabs' ], low: [ 'india_flats' ], shop: [ 'india_flats' ], house: [ 'india_flats', 'india_flats', 'rough_brick' ], brick: [ 'rough_brick' ], stone: [ 'bombay_stone' ], glass: [ 'glass_fins', 'glass_blue', 'glass_banded' ],
		...INDIAN, typical: 14, even: 100, lows: 0.2, also: [ 'india_trim', 'bombay_stone', 'south_beach', 'miami_trim' ], fronts: [ 'india_flats', 'bombay_stone', 'south_beach' ],
	},
	// Delhi: the old walled city's stone balconies and shops, Connaught Place's white colonnades, the wide green streets south of it, and
	// flats of four floors for miles round. What stands where: scripts/delhi/hoods.mjs.
	delhi: {
		offices: [ 'glass_blue', 'glass_banded', 'concrete_office', 'concrete_office' ], towers: [ 'concrete_office', 'slabs', 'glass_banded', 'india_flats' ], mid: [ 'india_flats', 'concrete_office', 'india_flats' ], low: [ 'india_flats' ], shop: [ 'india_flats' ], house: [ 'india_flats' ], brick: [ 'rough_brick' ], stone: [ 'haveli' ], glass: [ 'glass_blue', 'glass_banded' ],
		...INDIAN, typical: 11, even: 80, lows: 0.25, pools: 6000, also: [ 'india_trim', 'haveli', 'cp_white' ], fronts: [ 'india_flats', 'haveli', 'cp_white' ],
	},
	// Shanghai: a mile of banks along the river, lane houses of grey and red brick behind them, flats of six floors with every balcony glazed in, towers
	// over all of it, and glass across the water. What stands where: scripts/shanghai/hoods.mjs.
	shanghai: {
		offices: [ 'glass_fins', 'glass_blue', 'piers_glass', 'glass_banded', 'glass_fins' ], towers: [ 'slabs', 'point_tower', 'china_flats', 'slabs', 'point_tower' ], mid: [ 'china_flats', 'slabs', 'china_flats' ], low: [ 'china_flats', 'china_flats', 'lilong' ], shop: [ 'china_flats', 'lilong' ], house: [ 'lilong' ], brick: [ 'lilong' ], stone: [ 'portland' ], glass: [ 'glass_fins', 'glass_blue', 'piers_glass' ],
		...CHINESE, roof: { house: [ 10, 'gabled', 0.6, [ '#8a4a38', '#7e4a3c', '#6a6664', '#94553f' ] ], low: [ 5, 'skirt', 0.4, [ '#8a4a38', '#6a6664', '#7a5a4c' ] ] }, bank: 3.6, even: 140, lows: 0.2, typical: 14, broad: 1.2, also: [ 'east_trim', 'portland', 'deco', 'heritage_stone', 'hutong' ], fronts: [ 'china_flats', 'lilong', 'hutong' ],
	},
	// Beijing: courtyard houses of grey brick under grey tiles, lane after lane, inside the old walls; flats of six floors, then slabs, in every ring round them.
	// What stands where: scripts/beijing/hoods.mjs.
	beijing: {
		offices: [ 'glass_blue', 'glass_banded', 'glass_fins', 'concrete_office' ], towers: [ 'slabs', 'slabs', 'china_flats', 'point_tower' ], mid: [ 'china_flats', 'slabs' ], low: [ 'china_flats' ], shop: [ 'china_flats' ], house: [ 'hutong' ], brick: [ 'hutong' ], stone: [ 'heritage_stone' ], glass: [ 'glass_blue', 'glass_banded', 'glass_fins' ],
		...CHINESE, roof: { house: [ 10, 'gabled', 0.62, [ '#66696a', '#5c5f61', '#707372', '#61605c' ] ] }, even: 140, lows: 0.25, typical: 15, broad: 1.15, also: [ 'east_trim', 'heritage_stone' ], fronts: [ 'china_flats', 'hutong' ],
	},
	// Bangkok: painted shophouses four and five floors high along every road, a crowd of signs over them, low houses down the lanes behind and towers standing
	// here and there in all of it. What stands where: scripts/bangkok/hoods.mjs.
	bangkok: {
		offices: [ 'glass_blue', 'glass_fins', 'glass_banded', 'glass_teal' ], towers: [ 'tower_white', 'balcony_tower', 'slabs', 'point_tower' ], mid: [ 'thai_shop', 'slabs', 'tower_white' ], low: [ 'thai_shop' ], shop: [ 'thai_shop' ], house: [ 'thai_shop', 'thai_shop', 'pale' ], brick: [ 'thai_shop' ], stone: [ 'pale' ], glass: [ 'glass_blue', 'glass_fins', 'glass_teal' ],
		paint: { thai_shop: [ '#e8e2d3', '#d9d2c0', '#efe2bd', '#c9d8d6', '#e6c9b0', '#dcdcd4', '#e9d49a', '#b9cfc0', '#e3bfb4', '#cfc6b6', '#f1ede2', '#c4cfd9', '#d6b98f' ], '*': [ '#efeadf', '#e3ddd0', '#dfe3e2', '#ecdcc0' ] }, accents: [ '#2f6a8a', '#a83a34', '#3f7a5a', '#8f9598', '#d99a35', '#e9e4d6', '#5a4a3a', '#2a5a4a' ],
		roof: { house: [ 8, 'hipped', 0.5, [ ...TIN, '#9a5a40', '#a4664a', '#7a8a8c' ] ] }, signs: true, inTown: true, rows: true, sheet: 'thai-signs', bank: 1.8, even: 160, lows: 0.2, typical: 13, also: [ 'east_trim' ], fronts: [ 'thai_shop' ],
	},
	// Cairo: flats of dusty paint and bare red brick as far as the desert, the khedives' cream stone downtown, the old city's striped mosques and wooden bays, the
	// Nile through the middle. What stands where: scripts/cairo/hoods.mjs.
	cairo: {
		offices: [ 'concrete_office', 'glass_banded', 'glass_blue' ], towers: [ 'cairo_flats', 'concrete_office', 'slabs' ], mid: [ 'cairo_flats', 'cairo_flats', 'cairo_brick' ], low: [ 'cairo_flats', 'cairo_brick', 'cairo_brick' ], shop: [ 'cairo_flats', 'cairo_brick' ], house: [ 'cairo_brick', 'cairo_flats' ], brick: [ 'cairo_brick' ], stone: [ 'cairo_old' ], glass: [ 'glass_blue', 'glass_banded' ],
		paint: { cairo_flats: [ '#d9c7a4', '#cdb893', '#e2d3b5', '#c4b190', '#d6bfa0', '#bfa98a', '#e6dac0', '#c9a988', '#b8ab98', '#dccba8' ], cairo_brick: [ '#c9b8a0', '#bfa890', '#d3bfa6' ], khedivial: [ '#dccdac', '#cfbe9c', '#e4d8bd', '#c4b393', '#d6c09a', '#b9aa8f' ], cairo_old: [ '#d9c091', '#cdb283', '#e2cda3', '#c4a878' ], '*': [ '#d9c9a9', '#cbb896', '#e0d2b6', '#bfae92' ] },
		accents: [ '#4a6a52', '#7a4a32', '#4a6a7a', '#8a6a44', '#5a4a3c', '#8a8a7c', '#d9ccb0', '#6a3a30' ], roof: {}, dusty: true, signs: true, inTown: true, sheet: 'cairo-signs', bank: 4, even: 120, lows: 0.25, typical: 17, broad: 1.2, also: [ 'east_trim', 'khedivial', 'cairo_old', 'deco' ], fronts: [ 'cairo_flats', 'cairo_brick', 'khedivial', 'cairo_old' ],
	},
	// Kuala Lumpur: shophouses of two and three floors in every colour over a covered walk, glass and white towers right behind them, villas in the green
	// hills, terraces under clay tiles for miles round. What stands where: scripts/kuala-lumpur/hoods.mjs.
	kualalumpur: {
		offices: [ 'glass_blue', 'glass_fins', 'glass_banded', 'concrete_office' ], towers: [ 'balcony_tower', 'tower_white', 'slabs', 'glass_blue' ], mid: [ 'tower_white', 'slabs', 'concrete_office' ], low: [ 'pale', 'sg_shophouse', 'pale' ], shop: [ 'sg_shophouse' ], house: [ 'pale', 'house_stucco' ], brick: [ 'sg_shophouse' ], stone: [ 'pale' ], glass: [ 'glass_blue', 'glass_fins', 'glass_banded' ],
		paint: { sg_shophouse: [ '#f2d27a', '#a9cfa8', '#e8a9a4', '#a8c6e0', '#f4ead0', '#efc08a', '#d3dfb4', '#f1e6cc', '#e6b7c8', '#9fc9c4', '#f6f1e4', '#d9a07a' ], slabs: [ '#ece4cf', '#e6dcc0', '#dfe0d8', '#ead9b4' ], '*': [ '#f1ece0', '#ebe0c8', '#e9d9b8', '#e2e4dc', '#f0e4d4' ] },
		accents: [ '#2f7a7a', '#a83a34', '#3f8a5a', '#d99a35', '#345a8a', '#e9e4d6', '#7a4a32', '#8a5a80' ], roof: { house: [ 10, 'hipped', 0.55, [ ...CLAY, ...CLAY_DARK, '#8a4a34' ] ], low: [ 4, 'hipped', 0.45, [ ...CLAY, '#8f8a84' ] ] }, storey: 6.6, bank: 2.2, even: 120, lows: 0.25, hills: [ 62, 85 ], typical: 9, broad: 2, signs: true, ownPaint: true, inTown: true, sheet: 'malay-signs', without: [ 'metal_panel' ], also: [ 'asia_trim', 'house_siding' ], fronts: [ 'sg_shophouse' ],
	},
	// Jakarta: low houses under red tiles, packed, for miles, streets of shops with roll-up shutters, and one long avenue of glass through the middle; the
	// Dutch town white by the old harbour. What stands where: scripts/jakarta/hoods.mjs.
	jakarta: {
		offices: [ 'glass_blue', 'glass_fins', 'glass_banded', 'glass_blue' ], towers: [ 'tower_white', 'balcony_tower', 'glass_blue', 'point_tower' ], mid: [ 'tower_white', 'concrete_office', 'glass_banded' ], low: [ 'thai_shop', 'pale', 'thai_shop' ], shop: [ 'thai_shop' ], house: [ 'pale' ], brick: [ 'thai_shop' ], stone: [ 'pale' ], glass: [ 'glass_blue', 'glass_fins', 'glass_banded' ],
		paint: { thai_shop: [ '#f0ece0', '#e6dfcf', '#f2e2b4', '#d3e0c8', '#e9c9b0', '#dfe2e2', '#f0d49a', '#c4d8dc', '#e8b9a4', '#d9d2c0' ], pale: [ '#f1ece0', '#e9dfc8', '#f2e0b0', '#cfe0c4', '#e9c4ac', '#c6dbe2', '#efd4d0', '#e2e2dc', '#f4e8cc', '#d6e2cf' ], '*': [ '#efeae0', '#e4e0d6', '#e9e0cc', '#dfe4e4' ] },
		accents: [ '#2f6a4a', '#a83a34', '#2f6a9a', '#8f9598', '#d99a35', '#e9e4d6', '#5a4a3a', '#2a7a7a' ], roof: { house: [ 10, 'hipped', 0.62, [ '#a85a3c', '#9b5038', '#b5694a', '#8a4632', '#a9705a', '#94604a', '#7a5a4c' ] ], low: [ 3, 'hipped', 0.5, [ '#a85a3c', '#9b5038', '#8a8a86' ] ] },
		signs: true, inTown: true, rows: true, sheet: 'jakarta-signs', bank: 1.6, even: 160, lows: 0.2, typical: 9, broad: 1.4, also: [ 'east_trim', 'shuttered' ], fronts: [ 'thai_shop' ],
	},
	// Manila: concrete of three to six floors with shops under it and air conditioners all over it, houses under painted iron, the walled city, and
	// four clumps of towers. What stands where: scripts/manila/hoods.mjs.
	manila: {
		offices: [ 'glass_blue', 'glass_fins', 'glass_banded', 'concrete_office' ], towers: [ 'balcony_tower', 'tower_white', 'slabs', 'glass_blue' ], mid: [ 'tower_white', 'thai_shop', 'concrete_office' ], low: [ 'thai_shop' ], shop: [ 'thai_shop' ], house: [ 'pale', 'thai_shop', 'pale' ], brick: [ 'thai_shop' ], stone: [ 'pale' ], glass: [ 'glass_blue', 'glass_fins', 'glass_teal' ],
		paint: { thai_shop: [ '#e3ddcd', '#efe2bd', '#d3cdbf', '#c9d8d0', '#e6c4aa', '#d9dcd8', '#ecd08f', '#b9cdd6', '#e0b0a2', '#cbc2b0', '#f0ebdc', '#d6b58c' ], pale: [ '#e9e2d2', '#dfd6c2', '#efd9a8', '#c4d6cf', '#e4bfa8', '#d3d6d4', '#c9d3e0', '#d9c8a4', '#bfb8aa' ], '*': [ '#ebe6da', '#e0dace', '#dfe2e0', '#e9dcc4' ] },
		accents: [ '#2f6a8a', '#a83a34', '#2f7a5a', '#8f9598', '#d99a35', '#e9e4d6', '#5a4a3a', '#3a5a9a' ], roof: { house: [ 10, 'gabled', 0.45, [ '#4f7f68', '#a4483a', '#3f7f86', '#8f9a9c', '#7a5648', '#b0b4b2', '#6f4a40', '#5a7f9a' ] ], low: [ 3, 'gabled', 0.36, [ ...TIN, '#a4483a', '#4f7f68' ] ] },
		signs: true, inTown: true, rows: true, sheet: 'manila-signs', bank: 1.8, even: 140, lows: 0.2, typical: 11, broad: 1.4, also: [ 'east_trim', 'shuttered', 'house_stucco' ], fronts: [ 'thai_shop' ],
	},
	// Thailand to the Philippines, Singapore, Indonesia: shophouses, slab flats, tiled and tin roofs.
	tropics: {
		offices: GLASS, towers: [ 'slabs', 'tower_white', 'glass_fins', 'balcony_tower' ], mid: [ 'slabs', 'pale', 'tower_white', 'concrete_office' ], low: [ 'shophouse', 'shophouse', 'pale', 'shophouse', 'stucco_apartments' ], shop: [ 'shophouse', 'shophouse', 'japan_office' ], house: [ 'pale', 'shophouse', 'house_stucco' ], brick: [ 'rough_brick' ], stone: [ 'pale' ], glass: GLASS,
		paint: { '*': [ '#efd79a', '#a9cdd0', '#e6a9a0', '#d7e0b8', '#f1e8d2', '#c0d4e0', '#e8c08a', '#b9d3b8', '#efe9dc', '#e3b7c0' ], slabs: [ '#e6e2d8', '#d9d5cb', '#e0cdb0', '#c9d5d6' ], rough_brick: [ '#a8604a' ] }, accents: [ '#2f7a7a', '#a83a34', '#3f8a5a', '#d99a35', '#345a8a', '#e9e4d6', '#7a4a32', '#8a5a80' ],
		roof: { house: [ 10, 'hipped', 0.6, [ ...CLAY, ...TIN, ...CLAY_DARK ] ], low: [ 7, 'skirt', 0.55, [ ...CLAY, ...CLAY_DARK, ...TIN ] ] }, typical: 9, signs: true, rows: true, ownPaint: true, inTown: true,
	},
	// China, Hong Kong: tower blocks, tiled mid-rises.
	china: {
		offices: [ 'glass_fins', 'glass_blue', 'glass_banded', 'glass_dark' ], towers: [ 'slabs', 'slabs', 'slabs', 'japan_flats', 'glass_fins' ], mid: [ 'slabs', 'slabs', 'japan_flats', 'japan_office', 'slabs' ], low: [ 'slabs', 'japan_flats', 'pale', 'japan_office' ], shop: [ 'japan_office', 'pale', 'shophouse' ], house: [ 'pale', 'house_stucco' ], brick: [ 'masonry_cream' ], stone: [ 'concrete_office' ], glass: GLASS,
		paint: { slabs: [ '#dcd6ca', '#cfc6b6', '#e0cdb0', '#d9b9a0', '#c9ccc8', '#e8e3d8', '#d5c0b0' ], japan_flats: [ '#e6e0d4', '#d9c9b0', '#cfd3d1', '#d8b8a4' ], '*': [ '#ece6da', '#ddd2bf', '#d3d5d2', '#e3cdb4' ] }, accents: SIGNS, roof: { house: [ 7, 'hipped', 0.6, [ ...SLATE, '#6f6a64' ] ], low: [ 2, 'skirt', 0.5, [ ...SLATE, '#8a4a3a' ] ] }, typical: 15, signs: true, inTown: true,
	},
	korea: {
		offices: GLASS, towers: [ 'slabs', 'slabs', 'slabs', 'glass_fins' ], mid: [ 'japan_office', 'slabs', 'concrete_office', 'metal_panel' ], low: [ 'japan_office', 'house_brick', 'brick_brown', 'japan_office', 'concrete_office' ], shop: [ 'japan_office' ], house: [ 'brick_red', 'house_brick', 'brick_brown' ], brick: [ 'brick_brown', 'brick_red' ], stone: [ 'concrete_office' ], glass: GLASS,
		paint: { slabs: [ '#efece4', '#e6e2d8', '#dfe3e4', '#e8dcc8' ], house_brick: [ ...RED_BRICK, ...BROWN_BRICK ], '*': [ '#e6e2da', '#d3d1cb', '#cbbfae', '#dcd8d0' ] }, accents: SIGNS, roof: { house: [ 3, 'hipped', 0.5, [ ...SLATE, '#4a6a86' ] ] }, typical: 12, signs: true, inTown: true,
	},
	// Japan and Taiwan: narrow tiled and concrete buildings, balconies, signs up their sides, tiled houses.
	japan: {
		offices: [ 'glass_fins', 'glass_banded', 'concrete_office', 'glass_blue', 'metal_panel' ], towers: [ 'japan_flats', 'glass_fins', 'japan_flats', 'concrete_office' ], mid: [ 'japan_office', 'japan_flats', 'japan_office', 'concrete_office', 'japan_flats', 'metal_panel' ], low: [ 'japan_office', 'japan_flats', 'japan_office', 'japan_flats', 'concrete_office' ],
		shop: [ 'japan_office', 'japan_office', 'japan_flats' ], house: [ 'house_japan' ], brick: [ 'japan_flats' ], stone: [ 'concrete_office' ], glass: GLASS, paint: { japan_flats: [ '#e6e1d6', '#cdbfa8', '#a8715a', '#d8d6d0', '#b7a48e', '#8f8a84', '#efece4', '#9a8272' ], japan_office: [ '#dcd9d2', '#c7c9c8', '#b9b0a2', '#e9e6df', '#8d9194', '#a99c8c' ], house_japan: [ '#ece6da', '#d9cfbd', '#c9c6be', '#b8a892', '#e3dccd', '#a39a8c', '#8a8580' ], '*': [ '#d6d4cf', '#c8c6c1', '#e0ddd6' ] },
		accents: SIGNS, roof: { house: [ 9, 'hipped', 0.55, [ '#5a6068', '#4d5257', '#6a6d70', '#55606c', '#7a5444', '#66686a' ] ] }, typical: 12, signs: true, inTown: true,
	},
	// Tokyo inside about 14 km: flats with a balcony to every floor, narrow buildings with a business and a lit sign to each, small tiled
	// houses behind them. What stands where is in scripts/tokyo/hoods.mjs. (`broad`: how much higher a big building of no known height is; `pools`: water smaller than
	// this, m², is left out; a neighbourhood's `busy`: signs all over it.)
	tokyo: {
		offices: [ 'glass_fins', 'glass_banded', 'concrete_office', 'glass_blue', 'tokyo_office' ], towers: [ 'japan_flats', 'japan_flats', 'glass_fins', 'japan_flats' ], mid: [ 'japan_flats', 'tokyo_office', 'japan_flats', 'concrete_office', 'japan_flats' ], low: [ 'japan_flats', 'japan_flats', 'tokyo_office', 'japan_flats' ],
		shop: [ 'tokyo_office', 'tokyo_office', 'japan_flats' ], house: [ 'house_japan' ], brick: [ 'japan_flats' ], stone: [ 'concrete_office' ], glass: [ 'glass_fins', 'glass_banded', 'glass_blue' ],
		paint: { japan_flats: [ '#e8e3d9', '#d9cdb8', '#a9745c', '#dcdad4', '#bfae98', '#928c86', '#f0ede5', '#9c8574', '#e3d6c3', '#c7c4be', '#8a5a48', '#efe9dc' ], tokyo_office: [ '#dedbd5', '#c9cbca', '#bdb4a7', '#ebe8e2', '#93979a', '#ab9f90', '#7d6a5e', '#e2ddd0', '#6e7377', '#d2cfc8' ], house_japan: [ '#ece6da', '#d9cfbd', '#c9c6be', '#b8a892', '#e3dccd', '#a39a8c', '#8a8580', '#f0ede6', '#6f665e' ], '*': [ '#d6d4cf', '#c8c6c1', '#e0ddd6' ] },
		accents: SIGNS, roof: { house: [ 7, 'hipped', 0.5, [ '#5a6068', '#4d5257', '#6a6d70', '#55606c', '#7a5444', '#66686a' ] ] }, even: 120, lows: 0.2, typical: 7.6, broad: 1.55, pools: 900, signs: true, inTown: true, without: [ 'metal_panel' ], also: [ 'tokyo_trim', 'piers_glass' ], fronts: [ 'japan_flats', 'tokyo_office' ],
	},
	// Osaka: Tokyo's streets with more tile and more signs, and older houses. What stands where: scripts/osaka/hoods.mjs.
	osaka: {
		offices: [ 'glass_fins', 'concrete_office', 'glass_banded', 'glass_blue', 'tokyo_office' ], towers: [ 'japan_flats', 'japan_flats', 'glass_fins', 'japan_flats' ], mid: [ 'japan_flats', 'tokyo_office', 'japan_flats', 'concrete_office', 'japan_flats' ], low: [ 'japan_flats', 'tokyo_office', 'tokyo_office', 'japan_flats' ],
		shop: [ 'tokyo_office', 'tokyo_office', 'japan_flats' ], house: [ 'house_japan', 'house_japan', 'house_japan', 'machiya' ], brick: [ 'japan_flats' ], stone: [ 'concrete_office' ], glass: [ 'glass_fins', 'glass_banded', 'glass_blue' ],
		paint: { japan_flats: [ '#e6dfd2', '#cdb9a0', '#a56a50', '#d9d4ca', '#b59c82', '#8a5f4c', '#efeae0', '#9c7f6a', '#dfcfb8', '#c4bdb2', '#7d4a3a', '#e9e0ce' ], tokyo_office: [ '#dcd8d0', '#c9c4ba', '#b9a893', '#ebe6dc', '#8f8c88', '#a98f78', '#7d6456', '#e0d7c6', '#6e6c6b', '#cfc6b8' ], house_japan: [ '#e6dcc8', '#d3c4aa', '#c4b9a6', '#a8937a', '#dcd2be', '#968a7a', '#857d74', '#ece6d8', '#6a5d52' ], machiya: [ '#ded2ba', '#cfc0a4', '#e8e0ce', '#b9a88c' ], '*': [ '#d6d1c7', '#c8c2b7', '#e0dbd0' ] },
		accents: SIGNS, roof: { house: [ 8, 'hipped', 0.5, [ '#565b60', '#4a4e52', '#66686a', '#5b6066', '#6e5548', '#505458' ] ] }, gables: { machiya: [ 10, 0.45 ] }, tiles: [ '#4d5155', '#565a5d', '#43474a' ], even: 120, lows: 0.2, typical: 8, broad: 1.5, pools: 900, signs: true, inTown: true, without: [ 'metal_panel' ], also: [ 'tokyo_trim', 'piers_glass' ], fronts: [ 'japan_flats', 'tokyo_office', 'machiya' ],
	},
	// Kyoto: nothing over 31 m but its tower and its station, brown and grey by its rules, few signs, and townhouses of dark timber
	// under grey tiles (machiya) between all of it. What stands where: scripts/kyoto/hoods.mjs.
	kyoto: {
		offices: [ 'concrete_office', 'glass_banded', 'tokyo_office' ], towers: [ 'japan_flats', 'concrete_office' ], mid: [ 'japan_flats', 'tokyo_office', 'japan_flats', 'concrete_office' ], low: [ 'japan_flats', 'machiya', 'tokyo_office', 'japan_flats' ],
		shop: [ 'machiya', 'tokyo_office', 'machiya' ], house: [ 'house_japan', 'machiya', 'house_japan', 'machiya', 'house_japan' ], brick: [ 'japan_flats' ], stone: [ 'concrete_office' ], glass: [ 'glass_banded', 'glass_fins' ],
		paint: { japan_flats: [ '#d8cfbe', '#b9a58a', '#8f6f58', '#cfc8ba', '#a89378', '#7a6252', '#e2dac9', '#9a8468', '#c4b8a2', '#6e5a4c' ], tokyo_office: [ '#d3cabb', '#b5a58e', '#8a7866', '#c8c0b2', '#9c8e7c', '#6f6258', '#ddd5c6' ], concrete_office: [ '#cfc6b6', '#b8ad9b', '#a4978a', '#d9d1c2' ], house_japan: [ '#e2d6bf', '#cfbf9f', '#c2b08e', '#ddd0b6', '#a8957a', '#8c7a66', '#e8dfcc', '#b5a68c' ], machiya: [ '#e2d4b4', '#d6c49e', '#ece3cf', '#c9b48c', '#dccba8' ], '*': [ '#d2c8b6', '#bfb39e', '#ddd4c3' ] },
		accents: [ '#4a3a2e', '#5e4a3a', '#3b4a3f', '#6b2f26', '#33383d' ], roof: { house: [ 10, 'gabled', 0.45, [ '#4d5155', '#565a5d', '#43474a', '#5f6366' ] ] }, gables: { machiya: [ 10, 0.45 ] }, tiles: [ '#4d5155', '#565a5d', '#43474a', '#505459' ], even: 120, lows: 0.2, typical: 7, broad: 1.4, pools: 900, inTown: true, without: [ 'metal_panel' ], also: [ 'tokyo_trim' ], fronts: [ 'japan_flats', 'tokyo_office', 'machiya' ],
	},
	// Miami, its beaches and its nearest suburbs: hotels of the thirties in ice-cream colours, white towers of balconies along the water,
	// warehouses covered in murals, small stucco houses under white or clay tiles. What stands where: scripts/miami/hoods.mjs. (`sheet`: whose signs its fronts wear.)
	miami: {
		offices: [ 'glass_fins', 'glass_blue', 'glass_banded', 'concrete_office' ], towers: [ 'miami_condo', 'miami_condo', 'miami_condo', 'glass_fins' ], mid: [ 'miami_condo', 'stucco_apartments', 'south_beach', 'concrete_office' ],
		low: [ 'stucco_apartments', 'south_beach', 'stucco_apartments' ], shop: [ 'south_beach', 'pale', 'shopfront' ], house: [ 'house_stucco' ], brick: [ 'stucco_apartments' ], stone: [ 'heritage_stone' ], glass: [ 'glass_fins', 'glass_blue', 'glass_banded' ],
		paint: { south_beach: [ '#f6f0e2', '#f5d9cc', '#cfe6dc', '#f3e6b8', '#f8f4ec', '#f0c9b6', '#d3e2ea', '#f4efe6', '#e9d6e0', '#f7e2c4' ], miami_condo: [ '#f7f6f2', '#f2efe8', '#f7f6f2', '#ebe6db', '#e4e6e6' ], stucco_apartments: [ '#f3ead6', '#f0d8c2', '#dce8e0', '#f6f2ea', '#efe0b8', '#e8cdb9', '#d8e2e6' ],
			house_stucco: [ '#f7f3ea', '#f1dfc2', '#f3cfb8', '#dcebe2', '#f4e7b4', '#efeae0', '#d5e4ea', '#ecc9b8', '#f8f6f1', '#e6dcc8' ], industrial: [ '#ecebe6', '#d9dcdc', '#e5d9c4', '#cfd6d6' ], '*': [ '#f4f0e6', '#ece4d4', '#f0dcc6' ] },
		accents: [ '#2f7f8c', '#e9e7e0', '#d9759a', '#3a5a78', '#e58a5a', '#4fb3ad', '#f4f1ea', '#7a4a38' ], roof: { house: [ 9, 'hipped', 0.36, [ '#e9e6de', '#d9d4c8', '#c98a68', '#b9704f', '#f0eee8', '#cbbfae', '#a86a4c' ] ], low: [ 1, 'skirt', 0.4, CLAY ] }, garages: 0.7, typical: 5.5,
		signs: true, sheet: 'miami-signs', without: [ 'metal_panel' ], also: [ 'miami_trim' ], fronts: [ 'south_beach', 'miami_condo', 'industrial' ],
	},
	// Rio: white and cream flats with a balcony to every floor over shops along the beaches, old Portuguese houses in the middle, and bare
	// brick up the hills. (These four: fronts-americas.js; what stands where is in scripts/rio, toronto, mexico and buenos-aires' hoods.mjs.)
	rio: {
		offices: [ 'glass_banded', 'concrete_office', 'glass_fins', 'concrete_office' ], towers: [ 'latin_flats', 'latin_flats', 'tower_rails', 'latin_flats' ], mid: [ 'latin_flats' ], low: [ 'latin_flats', 'casona', 'pale' ], shop: [ 'casona', 'pale' ], house: [ 'pale', 'house_stucco', 'casona' ],
		brick: [ 'latin_flats' ], stone: [ 'heritage_stone' ], glass: [ 'glass_banded', 'glass_fins' ],
		paint: { latin_flats: [ '#f4f1e8', '#efe7d6', '#e6e2da', '#f2e4cc', '#dfd6c6', '#e9d3bb', '#d6dcd8', '#f6f3ec' ], casona: [ '#e9c46f', '#d98f72', '#8fb8b4', '#f0e2c2', '#c96f5a', '#a9bf8e', '#e8b48c', '#8aa6c4', '#f2ede0' ], rough_brick: [ '#b5694a', '#a85c42', '#c07a58', '#9f5a44', '#b98a70' ],
			tower_rails: [ '#eeeae0', '#e2ddd2', '#d9dcda' ], industrial: [ '#d9d3c6', '#cfcac0', '#e2d6c0' ], '*': [ '#f0e4c8', '#e8cda0', '#dcb89a', '#cfdad2', '#f3eee2', '#e3a98c' ] },
		accents: [ '#2f6a8a', '#efece2', '#2f6f4f', '#8a3a2a', '#c98a2e', '#3a4a56', '#5a4030', '#e6dfd0' ], roof: { house: [ 8, 'hipped', 0.42, [ ...CLAY, ...CLAY_OLD ] ], low: [ 3, 'skirt', 0.4, CLAY ] }, typical: 13, even: 200, lows: 0.12, smooth: 12, hills: [ 45, 75 ], pools: 900, rows: true, ownPaint: true, inTown: true,
		signs: true, sheet: 'rio-signs', without: [ 'metal_panel' ], also: [ 'americas_trim', 'rough_brick' ], fronts: [ 'latin_flats', 'casona' ],
	},
	// Toronto: glass flats with a balcony all round every floor downtown, red brick warehouses, and streets of tall brick houses, a bay under each gable.
	toronto: {
		offices: [ 'glass_dark', 'glass_fins', 'glass_blue', 'concrete_office' ], towers: [ 'miami_condo', 'glass_fins', 'miami_condo', 'slabs', 'glass_blue' ], mid: [ 'miami_condo', 'slabs', 'loft', 'glass_fins' ], low: [ 'brick_red', 'shopfront', 'loft', 'brick_red' ], shop: [ 'shopfront', 'brick_red' ],
		house: [ 'bay_gable', 'bay_gable', 'house_brick' ], brick: [ 'brick_red', 'loft' ], stone: [ 'heritage_stone' ], glass: [ 'glass_fins', 'glass_blue', 'glass_dark' ],
		paint: { bay_gable: [ '#a4553d', '#94493a', '#b0654a', '#8a4538', '#a86a4c', '#c2a27a', '#9c5a46', '#b57a5c' ], house_brick: [ ...RED_BRICK, ...TAN_BRICK, ...BROWN_BRICK ], brick_red: [ '#a4573f', '#96503c', '#8a4a3a', '#b0644a', '#c2a27a' ], loft: [ '#9c5a44', '#8b5140', '#b07a5a', '#c9b08a', '#a4644a' ],
			miami_condo: [ '#e6e8e8', '#dadedf', '#c9cfd2', '#eceae6', '#b9c0c4' ], slabs: [ '#cfc7b8', '#d9d2c4', '#bfb6a6', '#c9b49a' ], '*': [ '#d9cfbd', '#cbb99c', '#b98a6c', '#e2dccf' ] },
		accents: [ '#2b3a33', '#5a2a26', '#1f2a38', '#e9e6de', '#3a3a3c', '#6b5a48', '#2f4a5a', '#7a2f2a' ], roof: { house: [ 10, 'gabled', 0.8, ASPHALT ] }, gables: { bay_gable: [ 10, 1 ] }, typical: 9.5, houses: 9.6, even: 80, lows: 0.25, smooth: 12, rows: true, porches: 0.5, gardens: true, inTown: true, short: true,
		signs: true, sheet: 'toronto-signs', without: [ 'metal_panel' ], also: [ 'americas_trim', 'miami_trim' ], fronts: [ 'bay_gable', 'miami_condo' ],
	},
	// Mexico City: dark red volcanic stone round the great square, painted houses of the 1900s and flats of the thirties west of it, glass along Reforma, and plain painted blocks for miles.
	mexico: {
		offices: [ 'glass_blue', 'glass_fins', 'glass_banded', 'concrete_office' ], towers: [ 'latin_flats', 'glass_fins', 'glass_banded' ], mid: [ 'latin_flats', 'latin_flats', 'concrete_office', 'glass_banded' ], low: [ 'latin_flats', 'casona', 'pale' ], shop: [ 'casona', 'pale' ], house: [ 'pale', 'casona', 'pale' ],
		brick: [ 'latin_flats' ], stone: [ 'casona' ], glass: [ 'glass_blue', 'glass_fins', 'glass_banded' ],
		paint: { latin_flats: [ '#eae2d2', '#e3cdae', '#d9b596', '#f0e9dc', '#cdbfae', '#d98f72', '#e6d8b8', '#c9c9c2' ], casona: [ '#d98a5a', '#e2b04a', '#b5533c', '#efe0c0', '#5a86a8', '#c96f7a', '#9fb48a', '#f0e6d2', '#a84a3a' ], pale: [ '#e8d6b4', '#d98f6a', '#cf6f52', '#e9b95a', '#8fb0b8', '#f0e8d8', '#c98a9a', '#b9b6ac', '#9db58c' ],
			rough_brick: [ '#9d8f84', '#a8745c', '#958a80' ], industrial: [ '#cfcac0', '#d9cfbd', '#bfc2c2' ], '*': [ '#e8d6b4', '#dfc19a', '#e9b98f', '#efe6d2' ] },
		accents: [ '#2f4f7a', '#8a2f2a', '#2f6a4a', '#c98a2e', '#3a322c', '#e6dfd0', '#7a3a6a', '#5a5a58' ], roof: { house: [ 1, 'hipped', 0.35, CLAY ] }, typical: 8.5, even: 140, lows: 0.25, smooth: 12, pools: 1200, rows: true, ownPaint: true, terraces: true, inTown: true,
		signs: true, sheet: 'mexico-signs', without: [ 'metal_panel' ], also: [ 'americas_trim', 'rough_brick' ], fronts: [ 'latin_flats', 'casona' ],
	},
	// Buenos Aires: Paris's stone fronts and slate roofs in the middle, flats with long balconies between plain party walls, low old houses in San Telmo and Palermo, and La Boca's painted tin.
	buenosaires: {
		offices: [ 'glass_fins', 'glass_blue', 'concrete_office' ], towers: [ 'latin_flats', 'latin_flats', 'tower_white', 'latin_flats' ], mid: [ 'latin_flats', 'haussmann', 'latin_flats' ], low: [ 'casona', 'latin_flats', 'casona', 'haussmann' ], shop: [ 'casona', 'haussmann' ], house: [ 'casona', 'pale', 'casona' ],
		brick: [ 'brick_red' ], stone: [ 'haussmann' ], glass: [ 'glass_fins', 'glass_blue' ],
		paint: { haussmann: [ '#d9cfba', '#cfc4ae', '#e2d9c6', '#c9bda6', '#ddd0b6' ], latin_flats: [ '#e9e3d6', '#d9d1c2', '#cbbfae', '#efeae0', '#c4b29c', '#dcd8d0', '#b9a48c' ], casona: [ '#e6dcc6', '#dcc8a4', '#e8d9b8', '#cfc6b4', '#d9b48e', '#c9d0c4', '#e2bfa6', '#efe8d8' ],
			conventillo: [ '#e8b52a', '#2f73b8', '#d8432f', '#2f9a62', '#ef8a3a', '#54b8d0', '#e87aa0', '#f2ead8' ], brick_red: [ '#a8593f', '#9a4f3a', '#b56a4c' ], '*': [ '#ece2cc', '#dfd2b8', '#e6cfae', '#d5cfc2' ] },
		accents: [ '#2f4a3f', '#3a3a3c', '#5a4030', '#1f3a4a', '#7a2f2a', '#e6dfd0', '#4a5a50', '#8a7a5a' ], roof: { mid: [ 3, 'mansard', 1, [ 'slate', 'zinc' ] ], house: [ 1, 'hipped', 0.4, [ ...CLAY, ...TIN ] ] }, typical: 12, even: 80, lows: 0.25, smooth: 12, rows: true, ownPaint: true, terraces: true, inTown: true,
		signs: true, sheet: 'buenosaires-signs', without: [ 'metal_panel' ], also: [ 'americas_trim', 'paris_trim', 'conventillo' ], fronts: [ 'latin_flats', 'casona', 'conventillo', 'haussmann' ],
	},
	// Dubai: towers of glass and white balconies along one road, sand-coloured flats over shops in Deira and Bur Dubai, white villas behind their walls.
	dubai: {
		offices: [ 'glass_fins', 'glass_blue', 'glass_banded', 'glass_dark' ], towers: [ 'miami_condo', 'glass_blue', 'miami_condo', 'glass_fins', 'dxb_flats' ], mid: [ 'dxb_flats', 'dxb_flats', 'miami_condo', 'dxb_flats' ], low: [ 'dxb_flats', 'dxb_flats', 'pale' ], shop: [ 'dxb_flats', 'pale' ], house: [ 'pale' ], brick: [ 'dxb_flats' ], stone: [ 'pale' ], glass: [ 'glass_fins', 'glass_blue', 'glass_banded' ],
		paint: { pale: [ '#f1ebdf', '#e8dcc6', '#f5f2ea', '#e2d2b6', '#ece3d3', '#d9c6a6', '#f3eee4' ], dxb_flats: [ '#e6d6ba', '#efe6d4', '#dcc7a4', '#f1ede4', '#d9c3a8', '#e9dcc8', '#e4c9ae', '#d6d2c8', '#f0e2c6', '#cfb797' ], miami_condo: [ '#ece4d4', '#f2eee6', '#e3d6bf', '#dfe2e2', '#d8c8ae', '#f4f1ea' ], '*': [ '#e8dcc6', '#efe6d4', '#dccbb0' ] },
		accents: [ '#2f6f7a', '#7a4a32', '#4a5a62', '#a8864a', '#5a5a58', '#e0d6c0', '#6b3a2a', '#8a9a90' ], roof: {}, clearance: 9, storey: 6.6, typical: 7.5, even: 90, lows: 0.35, dusty: true, inTown: true, signs: true, sheet: 'dubai-signs', without: [ 'metal_panel' ], also: [ 'asia_trim', 'miami_trim' ], fronts: [ 'dxb_flats', 'miami_condo' ],
	},
	// Hong Kong: old blocks of flats shoulder to shoulder over the shops, every window with its cage and its air conditioner, and thin towers of tiny flats by the dozen behind them.
	hongkong: {
		offices: [ 'glass_fins', 'glass_blue', 'glass_banded', 'glass_dark', 'concrete_office' ], towers: [ 'hk_estate', 'hk_estate', 'hk_estate', 'hk_flats' ], mid: [ 'hk_flats', 'hk_flats', 'hk_flats', 'hk_estate' ], low: [ 'hk_flats', 'hk_flats', 'concrete_office' ], shop: [ 'hk_flats' ], house: [ 'pale', 'hk_flats' ], brick: [ 'hk_flats' ], stone: [ 'concrete_office' ], glass: [ 'glass_fins', 'glass_blue', 'glass_banded' ],
		paint: { hk_flats: [ '#d8d0be', '#c9c3b6', '#dcc6b0', '#bfc6c0', '#e2dccb', '#c7b8a4', '#b9b4aa', '#d5b8a6', '#cfd3cd', '#a9a59b', '#e0d3b4', '#b7c3c6' ], hk_estate: [ '#e6ddcc', '#dcc3b2', '#d3dad6', '#e9e3d6', '#c9d3da', '#e3cfa8', '#d8b3a4', '#cfd6c6', '#efeae0' ], pale: [ '#ece6da', '#ddd2bf', '#e3cdb4' ], '*': [ '#d6d2c8', '#c8c4ba', '#e0dbd0' ] },
		accents: SIGNS, roof: {}, storey: 6.6, typical: 26, broad: 1.9, even: 90, lows: 0.25, signs: true, inTown: true, sheet: 'hk-signs', without: [ 'metal_panel' ], also: [ 'asia_trim' ], fronts: [ 'hk_flats' ],
	},
	// Singapore: painted shophouses with a covered way along their fronts, long white housing blocks on stilts in gardens, glass towers by the bay.
	singapore: {
		offices: [ 'glass_fins', 'glass_blue', 'glass_banded', 'concrete_office' ], towers: [ 'sg_hdb', 'sg_hdb', 'balcony_tower', 'glass_fins' ], mid: [ 'sg_hdb', 'sg_hdb', 'sg_hdb', 'concrete_office' ], low: [ 'pale', 'concrete_office', 'pale' ], shop: [ 'sg_shophouse', 'concrete_office' ], house: [ 'pale', 'house_stucco' ], brick: [ 'sg_shophouse' ], stone: [ 'pale' ], glass: [ 'glass_fins', 'glass_blue', 'glass_banded' ],
		paint: { sg_shophouse: [ '#f1e6cc', '#a9cdd0', '#e8b3a6', '#cfe0c0', '#f4d98f', '#f3efe6', '#b7cfe0', '#e6c79a', '#e9dfe6', '#9fc4b4', '#f0d2c4', '#f6f2ea' ], sg_hdb: [ '#f0eee8', '#ece6da', '#e6ddd0', '#eef0ee', '#e9e2d0', '#e3e8ea' ], '*': [ '#f1ede4', '#e6dfd0', '#ece4d2', '#dfe4e0' ] },
		accents: [ '#2f7a7a', '#a83a34', '#3f8a5a', '#d99a35', '#345a8a', '#e9e4d6', '#7a4a32', '#8a5a80' ], roof: { house: [ 10, 'hipped', 0.5, [ ...CLAY, ...CLAY_DARK, '#6a5a50' ] ], low: [ 3, 'hipped', 0.4, [ ...CLAY, '#8a8f90' ] ] }, storey: 6.6, typical: 9, broad: 2.4, signs: true, ownPaint: true, inTown: true, sheet: 'sg-signs', without: [ 'metal_panel' ], also: [ 'asia_trim' ], fronts: [ 'sg_shophouse' ],
	},
	// Seoul: narrow shop buildings hung with signs on every floor, red brick houses of four flats up the lanes, and rank on rank of white slabs with their numbers painted on.
	seoul: {
		offices: [ 'glass_fins', 'glass_blue', 'glass_banded', 'concrete_office', 'glass_dark' ], towers: [ 'seoul_flats', 'seoul_flats', 'seoul_flats', 'glass_fins' ], mid: [ 'seoul_flats', 'seoul_flats', 'tokyo_office', 'concrete_office' ], low: [ 'seoul_villa', 'seoul_villa', 'seoul_villa', 'tokyo_office' ], shop: [ 'tokyo_office', 'tokyo_office', 'seoul_villa' ], house: [ 'seoul_villa' ], brick: [ 'seoul_villa' ], stone: [ 'concrete_office' ], glass: [ 'glass_fins', 'glass_blue', 'glass_banded' ],
		paint: { seoul_villa: [ '#9a5540', '#a8634c', '#8a4c3c', '#b27a5e', '#c9b7a0', '#d8cdbb', '#7e4a3c', '#a35f4a', '#b9a48c', '#e0d9cc' ], seoul_flats: [ '#f0eee8', '#e9e4da', '#e4e8ea', '#eee6d8', '#dfe0dc' ], tokyo_office: [ '#dedbd5', '#c9cbca', '#a9745c', '#ebe8e2', '#93979a', '#ab9f90', '#e2ddd0', '#7d6a5e' ], house_japan: [ '#ece4d4', '#e2d8c4', '#d6c8ae', '#f0eae0' ], '*': [ '#d8d5ce', '#c9c6bf', '#e2ded6' ] },
		accents: SIGNS, roof: { house: [ 2, 'hipped', 0.45, [ ...SLATE, '#3f6f5a', '#7a4438' ] ] }, storey: 6.6, typical: 11, broad: 1.5, even: 90, lows: 0.3, signs: true, inTown: true, sheet: 'seoul-signs', without: [ 'metal_panel' ], also: [ 'asia_trim', 'tokyo_trim', 'house_japan' ], fronts: [ 'seoul_villa', 'tokyo_office' ],
	},
	// São Paulo: a forest of cream and grey flats, glass along Paulista and Faria Lima, sooty offices round the old middle, painted houses under clay tiles between.
	saopaulo: {
		offices: [ 'glass_banded', 'concrete_office', 'glass_fins', 'glass_blue' ], towers: [ 'latin_flats', 'latin_flats', 'tower_rails', 'latin_flats' ], mid: [ 'latin_flats' ], low: [ 'pale', 'casona', 'latin_flats' ], shop: [ 'casona', 'pale' ], house: [ 'pale', 'casona', 'house_stucco', 'pale' ],
		brick: [ 'loft' ], stone: [ 'heritage_stone' ], glass: [ 'glass_fins', 'glass_blue', 'glass_banded' ],
		paint: { latin_flats: [ '#efeae0', '#e2dbcd', '#d6cbb8', '#cbbda6', '#e9dcc4', '#c4a98c', '#d9d9d4', '#b98a70' ], casona: [ '#e6cf9a', '#d9a272', '#c9806a', '#efe4cc', '#b9c4b4', '#a9b8c4', '#e2bfa6' ], pale: [ '#efe8d8', '#e2d2b0', '#d9b48e', '#c9cfc8', '#e6c98a', '#cf9a7c', '#f2eee4', '#b9c9b0' ], rough_brick: [ '#b5694a', '#a85c42', '#c07a58', '#9f5a44' ],
			tower_rails: [ '#eeeae0', '#d9d4c8', '#cfc2ae' ], concrete_office: [ '#c9c2b4', '#b8b2a6', '#d6cfc0', '#a9a49a' ], industrial: [ '#d9d3c6', '#cfcac0', '#c9b49a' ], '*': [ '#e8dcc4', '#dcc8a4', '#d5cfc2', '#e6c9a8', '#f0eadc' ] },
		accents: [ '#2f5a7a', '#8a3a2a', '#2f6a4a', '#c98a2e', '#3a3a3c', '#e6dfd0', '#5a4030', '#7a3a5a' ], roof: { house: [ 8, 'hipped', 0.42, [ ...CLAY, ...CLAY_OLD, ...CLAY_DARK ] ], low: [ 2, 'skirt', 0.4, CLAY ] }, typical: 7.5, storey: 7, clearance: 6, even: 130, lows: 0.25, smooth: 12, pools: 900, rows: true, ownPaint: true, inTown: true,
		signs: true, sheet: 'saopaulo-signs', without: [ 'metal_panel' ], also: [ 'americas_trim', 'rough_brick', 'glass_dark' ], fronts: [ 'latin_flats', 'casona' ],
	},
	// Chicago: greystones and brick two-flats out in the neighbourhoods, bungalows beyond them, brick lofts round the middle, the first
	// skyscrapers in the Loop and black steel and glass between them. What stands where: scripts/chicago/hoods.mjs.
	chicago: {
		bank: 4.2, even: 50, clearance: 5.2,
		offices: [ 'mies', 'piers_glass', 'chi_school', 'glass_fins', 'deco', 'glass_blue', 'mies', 'granite', 'glass_dark', 'ribbon', 'gothic' ], towers: [ 'glass_fins', 'mies', 'prewar', 'white_brick', 'glass_banded', 'eggcrate', 'glass_blue', 'prewar', 'tower_white' ],
		mid: [ 'loft', 'chi_school', 'prewar', 'loft', 'brick_brown', 'glass_banded', 'white_brick' ], low: [ 'chi_brick', 'chi_brick', 'chi_greystone', 'tenement', 'chi_brick', 'loft' ], shop: [ 'chi_brick', 'tenement', 'chi_greystone', 'chi_brick' ],
		house: [ 'chi_brick', 'chi_greystone', 'house_brick', 'chi_brick', 'house_siding', 'chi_greystone' ], brick: [ 'chi_brick', 'tenement', 'chi_brick' ], stone: [ 'chi_greystone', 'chi_school' ], glass: [ 'glass_fins', 'mies', 'glass_blue', 'glass_banded' ],
		also: [ 'chi_trim', 'glass_dark', 'house_brick', 'heritage_stone', 'theatre', 'balcony_tower' ], without: [ 'metal_panel' ], fronts: [ 'chi_greystone', 'chi_brick', 'chi_school', 'loft', 'tenement' ],
		paint: { chi_greystone: [ '#c9c2b2', '#bdb6a8', '#d2cbbb', '#b0aa9e', '#c4bba6', '#a9a49a' ], chi_brick: [ '#9a4f3c', '#8a4635', '#a85a44', '#7a4032', '#b9785a', '#c2a074', '#6e3f34', '#a4664c' ], chi_school: [ '#ddd4c0', '#cfc4ae', '#b98f70', '#a86a4e', '#e6dfd0', '#8f5a44' ], loft: [ '#96503c', '#8a4a3a', '#a4573f', '#c2a78a', '#ddd2bd', '#7c4335' ],
			tenement: [ ...RED_BRICK, ...BROWN_BRICK, '#c9ab84' ], prewar: [ ...RED_BRICK, ...TAN_BRICK, '#d9cdb9' ], deco: [ ...LIMESTONE, '#c4b7a2' ], gothic: [ '#e6dcc6', '#ddd2bd' ], piers_glass: [ '#d8d0c0', '#8a857c', '#55514b', '#cfc6b6', '#b98a6c' ], mies: [ '#1f2224', '#26241f', '#2a2724', '#1b1e20', '#33302c' ], ribbon: [ '#e4e1da', '#c9b79c', '#a4a7a8', '#8d8f8f' ],
			granite: [ '#b98f7f', '#a8938a', '#8f8a86', '#c2a795' ], white_brick: [ '#e3dfd5', '#cdb99b', '#b9a184', '#d6d0c3' ], eggcrate: [ '#cfc8bb', '#d9d4c9', '#c2b9aa' ], house_brick: [ '#9a5a44', '#a4664c', '#8a4a3a', '#b98a66', '#c2a074' ], house_siding: [ '#e6e2d8', '#c9cfcf', '#b9b09a', '#8f9a9a', '#d8cdb4', '#a4564a' ] },
		accents: [ '#1f3a34', '#1d1e20', '#6e2a26', '#2a3a52', '#4a3a2e', '#2b2c2e', '#7a4a2a', '#54606a' ], roof: { house: [ 3, 'hipped', 0.55, ASPHALT ] }, gables: { house_brick: [ 6, 0.6 ], house_siding: [ 9, 0.9 ] }, typical: 9.5, setback: true, tanks: 0.3, inTown: true, rows: true, ownPaint: true,
		signs: true, sheet: 'chicago-signs', works: [ 'loft', 'industrial', 'loft' ], sheen: { mies: [ 'bronze', 'black', 'smoke' ] },
	},
	// Los Angeles: stucco boxes over their own parking, Spanish courts and tiled roofs, strip malls and studios, an old downtown of terracotta
	// theatres under a hill of glass. What stands where: scripts/los-angeles/hoods.mjs.
	losangeles: {
		offices: [ 'glass_blue', 'glass_fins', 'ribbon', 'glass_banded', 'granite', 'concrete_office', 'glass_dark' ], towers: [ 'glass_fins', 'balcony_tower', 'tower_white', 'glass_banded', 'glass_blue' ], mid: [ 'la_dingbat', 'glass_banded', 'concrete_office', 'stucco_apartments', 'ribbon', 'la_spanish' ],
		low: [ 'la_dingbat', 'la_strip', 'la_dingbat', 'la_spanish', 'stucco_apartments' ], shop: [ 'la_strip', 'la_strip', 'la_spanish' ], house: [ 'house_stucco', 'house_stucco', 'la_spanish', 'house_siding', 'house_stucco' ], brick: [ 'loft', 'brick_red' ], stone: [ 'chi_school', 'heritage_stone' ], glass: [ 'glass_blue', 'glass_fins', 'glass_banded' ],
		also: [ 'la_trim', 'sf_trim', 'mies', 'piers_glass', 'loft', 'chi_school', 'deco', 'theatre', 'industrial' ], without: [ 'metal_panel' ], fronts: [ 'la_spanish', 'la_dingbat', 'la_strip', 'loft', 'chi_school', 'deco' ],
		paint: { la_spanish: [ '#f3ead8', '#efe2c8', '#f6f1e6', '#e9d3b4', '#f0dcc4', '#e6c9ac' ], la_dingbat: [ '#ece4d2', '#dfe6e2', '#f1e6c8', '#d8d2c4', '#e8cdb6', '#cfdcdc', '#f3efe6', '#c9d2b8', '#e4c9a4' ], la_strip: [ '#efe9dc', '#e2d3ba', '#d9b48e', '#f4f1ea', '#c9d3d2', '#e6c4a6', '#b9c4bd' ], loft: [ '#c9b79c', '#a9684e', '#ddd2bd', '#b8876a', '#e2dac8' ],
			chi_school: [ '#e2dac8', '#d6cab2', '#ece5d6', '#c9b392' ], deco: [ '#7fb0a4', '#e6dfd0', '#d3c7b0', '#c9b392', '#dfe0d6' ], house_stucco: [ '#f3ead6', '#ecdfc6', '#f6f2ea', '#e6d3b4', '#dcc9b3', '#e9e4da', '#d9c1a0', '#c9d3cf' ], house_siding: [ '#eeeae0', '#b9c4c0', '#8fa09a', '#d8caa9', '#a4b0ae', '#6f7f7a', '#c9b08c' ],
			stucco_apartments: [ '#efe4cc', '#e5cfae', '#f3efe6', '#d9c9b4', '#dbe0da' ], '*': [ '#f0e9da', '#e6d8c0', '#dcd6ca' ] },
		accents: [ '#2f5a5c', '#7a3a28', '#1f2a38', '#e9e4d8', '#3c5a44', '#c98a3a', '#2b2b2d', '#5a3a28' ], roof: { house: [ 8, 'hipped', 0.38, [ '#b06a4c', '#a86048', '#c07a58', '#7a6f64', '#6a635b', '#8a7a68', '#756d66' ] ], low: [ 2, 'skirt', 0.4, [ '#b06a4c', '#c07a58', '#a86048' ] ] }, garages: 0.7, typical: 6,
		signs: true, sheet: 'losangeles-signs', works: [ 'industrial', 'la_strip' ], hills: 0.16,
	},
	// Las Vegas: the Strip's great gold and white hotels, casinos under a hundred thousand bulbs, motels, and beige stucco and tiles to the
	// foot of the hills. What stands where: scripts/las-vegas/hoods.mjs.
	vegas: {
		offices: [ 'lv_tower', 'glass_banded', 'concrete_office', 'glass_fins' ], towers: [ 'lv_tower', 'lv_tower', 'glass_fins', 'glass_banded' ], mid: [ 'lv_tower', 'concrete_office', 'stucco_apartments', 'glass_banded' ],
		low: [ 'stucco_apartments', 'la_strip', 'concrete_office', 'la_strip', 'stucco_apartments' ], shop: [ 'la_strip' ], house: [ 'house_stucco' ], brick: [ 'la_strip' ], stone: [ 'la_strip' ], glass: [ 'lv_tower', 'glass_fins', 'glass_blue' ],
		also: [ 'lv_casino', 'lv_trim', 'industrial' ], without: [ 'metal_panel' ], fronts: [ 'lv_tower', 'lv_casino', 'la_strip' ],
		paint: { lv_tower: [ '#efe6d4', '#e2c892', '#f4f0e6', '#d6b888', '#e9d9bc', '#c9a878' ], lv_casino: [ '#e9dcc0', '#d8b27a', '#f1e8d6', '#b98a5a', '#c9b7a0' ], la_strip: [ '#e6d8bf', '#d9c3a0', '#cfb28c', '#efe6d6', '#c4a07c', '#d8cdbb' ], house_stucco: [ '#e0cdae', '#d4bc98', '#e6d8c0', '#c9ae8a', '#dcc6a6', '#cbb79a' ], stucco_apartments: [ '#dcc8a8', '#cfb48e', '#e4d6bf', '#c4a582', '#d6c4ac' ], concrete_office: [ '#d9ccb6', '#c9b89e' ], '*': [ '#e0d2b8', '#d2bf9f' ] },
		accents: [ '#5a3a28', '#7a4a32', '#2d4a4a', '#6b6258', '#3a3a40', '#8a5a3a', '#e9e4d8', '#4a5a4a' ], roof: { house: [ 10, 'hipped', 0.38, [ '#b58a6c', '#a87a60', '#c09a7c', '#9a7a66', '#b08870', '#8f7564' ] ], low: [ 4, 'skirt', 0.38, [ '#b58a6c', '#a87a60' ] ] }, garages: 0.95, typical: 6,
		signs: true, sheet: 'vegas-signs', works: [ 'industrial', 'la_strip' ], sheen: { lv_tower: [ 'gold', 'copper', 'bronze', 'gold', 'blue' ] },
	},
	// Mexico to Brazil and Peru, the Caribbean: painted plaster, clay tiles and flat roofs, bare brick.
	latin: {
		offices: [ 'glass_fins', 'glass_blue', 'concrete_office', 'glass_banded' ], towers: [ 'tower_white', 'slabs', 'tower_white', 'balcony_tower' ], mid: [ 'stucco_apartments', 'tower_white', 'slabs', 'concrete_office' ], low: [ 'shuttered', 'pale', 'stucco_apartments', 'shuttered', 'pale' ], shop: [ 'shuttered', 'pale', 'shopfront' ],
		house: [ 'pale', 'shuttered', 'rough_brick', 'pale' ], brick: [ 'rough_brick' ], stone: [ 'shuttered', 'heritage_stone' ], glass: GLASS, paint: { '*': [ '#efc98a', '#e59a7a', '#a9c9c4', '#f0e6cf', '#d98a6a', '#e8d49a', '#b9cfa8', '#e6b7a8', '#f2eee4', '#c98a8a', '#d9b26a' ], rough_brick: [ '#a85c42', '#b56a4c', '#9a543e' ] },
		accents: [ '#2f6a8a', '#8a3a2a', '#3f7a55', '#c98a2e', '#4a3a32', '#e6dfd0', '#5a7a86', '#7a5a42' ], roof: { house: [ 5, 'hipped', 0.4, [ ...CLAY, ...CLAY_OLD, ...TIN ] ], low: [ 4, 'skirt', 0.4, CLAY ] }, typical: 8, rows: true, ownPaint: true, terraces: true, inTown: true,
	},
	plata: {
		offices: GLASS, towers: [ 'tower_white', 'balcony_tower', 'slabs', 'concrete_office' ], mid: [ 'tower_white', 'haussmann', 'stucco_apartments', 'ornate' ], low: [ 'ornate', 'shuttered', 'stucco_apartments', 'haussmann' ], shop: [ 'ornate', 'shuttered' ], house: [ 'shuttered', 'house_stucco', 'pale' ], brick: [ 'brick_red' ], stone: [ 'haussmann' ], glass: GLASS,
		paint: { '*': [ ...CREAMS, ...PASTELS, '#e6dfd0' ] }, accents: SHUTTERS, roof: { house: [ 5, 'hipped', 0.45, [ ...CLAY, ...TIN ] ] }, typical: 9, terraces: true, inTown: true,
	},
	// Cape Town: concrete and glass on the flat ground won from the sea, iron-railed verandahs down Long Street (fronts-sydney.js), Bo-Kaap's
	// bright houses up the hill (fronts-cape-town.js), Victorian cottages, white villas over the Atlantic, and low houses out on the Flats.
	capetown: {
		even: 90, lows: 0.3, hills: [ 25, 55 ], smooth: 12, offices: [ 'concrete_office', 'glass_banded', 'glass_blue', 'glass_fins', 'granite' ], towers: [ 'tower_rails', 'slabs', 'balcony_tower', 'concrete_office' ], mid: [ 'concrete_office', 'deco', 'tower_rails', 'glass_banded', 'pale' ],
		low: [ 'pale', 'syd_terrace', 'loft', 'pale', 'deco' ], shop: [ 'syd_terrace', 'pale', 'syd_terrace' ], house: [ 'house_stucco', 'house_stucco', 'pale', 'house_brick' ], brick: [ 'loft' ], stone: [ 'portland' ], glass: [ 'glass_fins', 'glass_blue', 'glass_banded' ],
		also: [ 'cape_row', 'ldn_trim' ], without: [ 'metal_panel' ],
		paint: { cape_row: [ '#e8457a', '#f4c21f', '#2f9fd0', '#7ac143', '#f07a2a', '#19a79b', '#8a5bb0', '#e23b34', '#f7e06a', '#5cc7d8', '#d63f8f', '#2f6fb8', '#b9d63a', '#f3a6bd' ], syd_terrace: [ '#f3efe6', '#efe6d0', '#e9d9b0', '#d9b48e', '#c9d3cc', '#a9bfc9', '#e6c4b0', '#d98f6a', '#f6f3ea', '#c96a52', '#e4c66a' ], pale: [ '#f4f1ea', '#efe9dc', '#e6dfd0', '#f6f4ee', '#ddd5c6', '#e9dcc4' ], house_stucco: [ '#f6f4ee', '#f0ece2', '#efe6d4', '#e6dccb', '#ddd9d0', '#ead8bc' ],
			house_brick: [ '#a4573f', '#b98a62', '#96503c', '#c9a274' ], loft: [ '#a4573f', '#e6dfd0', '#96503c', '#c9b99a', '#f0ece2', '#7f8a8c' ], portland: [ '#d9c49a', '#cfc0a4', '#c9b48c', '#b9b2a4' ], deco: [ '#efe9dc', '#e6d9bc', '#d9cbb0', '#cfd3cf', '#e9d0b4' ],
			concrete_office: [ '#d9d4c8', '#c9c2b4', '#b9b2a6', '#e4e0d6' ], slabs: [ '#e4ded0', '#d5cdbd', '#cfd3d0' ], tower_rails: [ '#f2f0ea', '#e4e0d8', '#d9d9d4' ], granite: [ '#8f8a86', '#b7a38f', '#a9a49a' ] },
		sheen: { glass_fins: [ 'sky', 'aqua', 'blue', 'smoke' ], glass_banded: [ 'sky', 'aqua', 'smoke' ], glass_blue: [ 'blue', 'sky' ], tower_rails: [ 'aqua', 'sky', 'clear' ] },
		accents: [ '#1f4234', '#1f2a38', '#6f1d21', '#16181b', '#7a4a2a', '#2f5f7a', '#e9e7e0', '#8a5a34' ], roof: { house: [ 8, 'hipped', 0.5, [ ...CLAY, ...CLAY_DARK, '#8d9698', '#5a5d60', '#a3a9a8' ] ], low: [ 0, 'hipped', 0.45, [ '#8d9698' ] ] },
		typical: 6.5, rows: true, garages: 0.35, pools: 900, ownPaint: true, fronts: [ 'syd_terrace', 'cape_row' ], works: [ 'loft' ],
		shopStreets: /(long|kloof|bree|loop|adderley|st georges|shortmarket|longmarket|church|strand|waterkant|darling|plein|hout|castle|buitengracht|victoria|albert|regent|main|lower main|roeland|buitenkant|wale|burg|greenmarket) (street|road|mall)|victoria road|beach road|main road/i,
	},
	// Melbourne: glass and bluestone in Hoddle's grid of streets, terraces with iron-lace balconies and awninged
	// shops all round it (fronts-sydney.js), brick warehouses, blocks of cream brick flats, and past those brick and
	// weatherboard villas under red tiles and tin.
	melbourne: {
		even: 120, lows: 0.2, offices: [ 'glass_fins', 'glass_blue', 'glass_banded', 'concrete_office', 'granite', 'glass_fins' ], towers: [ 'balcony_tower', 'glass_fins', 'tower_rails', 'slabs', 'balcony_tower' ], mid: [ 'loft', 'concrete_office', 'balcony_tower', 'glass_banded', 'brick_brown' ],
		low: [ 'syd_terrace', 'loft', 'syd_terrace', 'brick_brown', 'syd_terrace' ], shop: [ 'syd_terrace', 'syd_terrace', 'syd_terrace', 'loft' ], house: [ 'house_brick', 'house_siding', 'house_brick', 'syd_terrace', 'house_stucco' ], brick: [ 'loft', 'brick_brown' ], stone: [ 'portland' ], glass: [ 'glass_fins', 'glass_blue', 'glass_banded' ],
		also: [ 'portland', 'ldn_trim', 'granite', 'deco' ], without: [ 'metal_panel' ],
		paint: { syd_terrace: [ '#efe6d0', '#f3efe6', '#e6dfd0', '#d9cbb0', '#c9b99a', '#b98d76', '#a4573f', '#8b5c46', '#e3d3b8', '#cfd3cf', '#b9c3bd', '#f0e2c4', '#7f8a8c', '#e9dcc0' ], portland: [ '#d9ccb0', '#cdbf9f', '#e3d8c0', '#c4b592', '#b9ae98', '#8f9496', '#dfd0ae' ],
			house_brick: [ '#a4573f', '#96503c', '#8a4a3a', '#b98a62', '#c9a274', '#7c4335', '#a35f4a' ], house_stucco: [ '#f0ece2', '#e2dccf', '#d5d3cc', '#e9dfca' ], house_siding: [ '#f2efe8', '#e6e2d6', '#d8dcd8', '#c9d0cc', '#e9dfca', '#b9c0c0', '#9aa6a8' ],
			brick_brown: [ '#d6bd92', '#c9ab7a', '#8b5c46', '#9a6c52', '#cdb58c', '#a5805f' ], loft: [ '#96503c', '#8b5c46', '#a4573f', '#c9a274', '#e6dfd0', '#7f8a8c', '#b5745a' ], concrete_office: [ '#d3cdc1', '#c4beb2', '#b9a994', '#a9a49a', '#8f8a82' ], slabs: [ '#d5cdbd', '#c4b49c', '#dcd8ce', '#b9b2a6' ],
			granite: [ '#8f8a86', '#6f7478', '#b7a38f', '#a88a7a', '#5f666b' ], deco: [ '#d6bd92', '#8b5c46', '#e6d9bc', '#a65a42' ] },
		sheen: { glass_fins: [ 'sky', 'blue', 'aqua', 'deep', 'silver', 'smoke' ], glass_banded: [ 'sky', 'aqua', 'smoke', 'silver' ], balcony_tower: [ 'aqua', 'sky', 'smoke', 'clear' ], tower_rails: [ 'aqua', 'sky', 'clear' ] },
		accents: [ '#1f4234', '#1f2a38', '#6f1d21', '#16181b', '#5a2a26', '#3a4a56', '#e9e7e0', '#24505e', '#b88a2e' ], roof: { house: [ 10, 'hipped', 0.55, [ ...CLAY, ...CLAY_DARK, '#8d9698', '#a3a9a8', '#5a5d60', '#6a4a40' ] ], low: [ 2, 'hipped', 0.5, [ '#8d9698', ...CLAY_DARK ] ] },
		typical: 7.5, rows: true, garages: 0.35, fronts: [ 'syd_terrace', 'portland' ], works: [ 'loft' ],
		shopStreets: /(swanston|bourke|collins|elizabeth|flinders|lonsdale|russell|queen|little (bourke|collins|lonsdale)|lygon|brunswick|gertrude|smith|johnston|chapel|acland|fitzroy|barkly|carlisle|clarendon|coventry|swan|church|bridge|victoria|sydney|nicholson|errol|rathdowne|greville|high|bay|puckle|racecourse) (street|road)|glenferrie road|toorak road|burke road|hardware lane|degraves street/i,
	},
	// Sydney: golden sandstone and glass in the middle, rows of terrace houses with iron-lace balconies round it
	// (fronts-sydney.js), brick flats, and brick bungalows under red tiles past those.
	sydney: {
		even: 120, lows: 0.2, offices: [ 'glass_fins', 'glass_banded', 'glass_blue', 'concrete_office', 'eggcrate', 'glass_fins' ], towers: [ 'balcony_tower', 'tower_rails', 'slabs', 'balcony_bands', 'balcony_tower' ], mid: [ 'concrete_office', 'balcony_tower', 'loft', 'tower_rails', 'glass_banded', 'brick_brown' ],
		low: [ 'syd_terrace', 'brick_brown', 'syd_terrace', 'brick_red', 'stucco_apartments', 'masonry_cream' ], shop: [ 'syd_terrace', 'syd_terrace', 'masonry_cream' ], house: [ 'house_brick', 'house_brick', 'house_stucco', 'syd_terrace', 'house_brick' ], brick: [ 'brick_red', 'brick_brown' ], stone: [ 'portland' ], glass: [ 'glass_fins', 'glass_blue', 'glass_banded' ],
		also: [ 'portland', 'ldn_trim', 'loft', 'granite', 'glass_dark', 'deco', 'piers_glass', 'castle' ],
		paint: { syd_terrace: [ '#efe6d0', '#e9dcc0', '#f2ede0', '#d9cbb0', '#c9b99a', '#e3d3b8', '#b9c3bd', '#d5b89a', '#8f9ba0', '#f0e2c4', '#b98d76', '#a5b0a4', '#e6d9d0', '#f3efe6' ], portland: [ '#dcb985', '#d6ad75', '#cfa36c', '#e2c394', '#c99b66' ], house_brick: [ '#a4573f', '#96503c', '#8a4a3a', '#9a6a4e', '#7c4335', '#a35f4a' ], house_stucco: [ '#f0ece2', '#e2dccf', '#d5d3cc', '#e9dfca' ],
			brick_red: [ '#9a4f3a', '#8a4636', '#a65a42', '#7f4234' ], brick_brown: [ '#8b5c46', '#7a5040', '#9a6c52', '#a5805f', '#6e4a3c' ], stucco_apartments: [ '#efe9dc', '#e2d9c6', '#d8d3c8', '#e9dcc0' ], masonry_cream: [ '#e9ddc4', '#dfcfae', '#efe7d6', '#d6bd92' ], loft: [ '#96503c', '#8b5c46', '#a4573f', '#c9a274' ],
			concrete_office: [ '#d3cdc1', '#c4beb2', '#b9a994', '#dcd8ce' ], slabs: [ '#d5cdbd', '#b98a70', '#dcd8ce', '#c4b49c' ], granite: [ '#b7a38f', '#a88a7a', '#8f7a70', '#c9b9a4' ], deco: [ '#8b5c46', '#a65a42', '#c9a274', '#7a5040' ] },
		accents: [ '#24352c', '#1f2a38', '#5a2a26', '#2b2c2e', '#6b2f34', '#3a4a56', '#e9e7e0', '#4a5f4a', '#7a5a3a' ], roof: { house: [ 10, 'hipped', 0.55, [ ...CLAY, ...CLAY, ...CLAY_DARK, '#5a5d60', '#6a4a40' ] ], low: [ 2, 'hipped', 0.5, CLAY ] },
		typical: 8.5, rows: true, garages: 0.35, fronts: [ 'syd_terrace', 'portland' ], works: [ 'loft' ],
		shopStreets: /(king street|oxford street|crown street|darling street|glebe point road|george street|pitt street|castlereagh street|macleay street|victoria street|bourke street|campbell parade|hall street|enmore road|norton street|military road|miller street|argyle street|harris street|cleveland street|bondi road|campbell street|dixon street|liverpool street|goulburn street|sussex street|bayswater road|darlinghurst road|redfern street|william street)/i,
	},
	// Australia, New Zealand, South Africa: brick and render under tile and painted tin.
	austral: {
		offices: GLASS, towers: [ 'glass_fins', 'tower_rails', 'balcony_tower', 'tower_white' ], mid: [ 'tower_rails', 'brick_brown', 'glass_banded', 'concrete_office', 'metal_panel' ], low: [ 'brick_brown', 'shopfront', 'masonry_cream', 'stucco_apartments', 'brick_red' ], shop: [ 'shopfront', 'masonry_cream', 'heritage_stone' ],
		house: [ 'house_brick', 'house_stucco', 'house_brick', 'house_siding' ], brick: [ 'brick_red', 'brick_brown' ], stone: [ 'heritage_stone' ], glass: GLASS, paint: { house_brick: [ ...RED_BRICK, ...TAN_BRICK, ...BROWN_BRICK ], house_stucco: [ '#f0ece2', '#e2dccf', '#d5d3cc', '#e9dfca' ] },
		accents: [ '#24352c', '#1f2a38', '#e9e7e0', '#5a2a26', '#2b2c2e', '#6b6f70', '#8a9a90', '#3a4a56' ], roof: { house: [ 10, 'hipped', 0.5, [ ...CLAY, ...CLAY_DARK, ...TIN, '#5a5d60', '#6a4a40' ] ], low: [ 3, 'skirt', 0.45, TIN ] }, garages: 0.6,
	},
	// (Washington, Boston, Seattle and New Orleans.)
	...AMERICAN,
	...NORTHERN,
};

// Cities with a look of their own part of the world, and a river or canals between stone walls through the middle (`bank`, `even`, `clearance`: see London's).
// `square`: the most a place's half side may be, m: few but huge houses round courtyards, each with its lanes, make a square of the usual so many houses too heavy for a phone.
//   canals: at sea level, its canals the sea's own water; hump: how much higher (m) its little bridges are in the middle than at the banks; footway: how wide (m) the footways of its bridges are;
//   carless: nobody drives there (but you).
for ( const [ name, like, own ] of [
	[ 'amsterdam', 'northsea', { canals: true, bank: 1.6, even: 60, clearance: 3.4, hump: 0.75, footway: 1.7 } ],
	[ 'prague', 'central', { bank: 5, even: 60, clearance: 9 } ],
	[ 'budapest', 'central', { bank: 6, even: 60, clearance: 13 } ],
	[ 'vienna', 'central', { bank: 5, even: 60, clearance: 8 } ],
	[ 'berlin', 'central', { bank: 3, even: 60, clearance: 6 } ],
	[ 'florence', 'italy', { bank: 7, even: 60, clearance: 9.5 } ],
	[ 'milan', 'italy', { even: 60 } ],
	[ 'venice', 'italy', { canals: true, bank: 1, even: 60, clearance: 4.5, hump: 0.8, footway: 0.5, carless: true } ],
	// Cologne: small gabled houses in every colour by the Rhine, plain post-war fronts behind them.
	[ 'cologne', 'central', { inTown: true, typical: 15, bank: 6, even: 60, clearance: 11, gables: { gracht: [ 6, 1.1, true ] }, low: [ 'wien', 'gracht', 'wien', 'stucco_apartments', 'wien', 'gracht' ], shop: [ 'wien', 'gracht', 'wien', 'shopfront' ], fronts: [ 'wien', 'gracht' ], also: [ 'roma_trim', 'ldn_trim' ],
		paint: { ...REGIONS.central.paint, gracht: [ '#e8dcc2', '#d9a65e', '#b9554a', '#8fa9a4', '#efe8d8', '#d88a5e', '#7f8f6a', '#c9bda6' ] } } ],
	// Munich: yellow, cream and pale green plaster under steep red roofs.
	[ 'munich', 'central', { bank: 3, even: 60, clearance: 6, typical: 18, paint: { ...REGIONS.central.paint, wien: [ '#ecd08a', '#e9d9ae', '#f0e6cc', '#e3c27a', '#d5d8bd', '#e9e2d2', '#e6c9a4', '#dcd3bd', '#f1ead9', '#cfd6cc' ] } } ],
	// Hamburg: white plaster and dark red brick, copper gone green over it.
	[ 'hamburg', 'northsea', { bank: 3, even: 60, clearance: 6, mid: [ 'wien', 'brick_brown', 'wien', 'loft', 'deco', 'glass_banded', 'wien' ], low: [ 'wien', 'wien', 'brick_red', 'wien', 'gracht', 'loft' ], shop: [ 'wien', 'wien', 'brick_brown' ], typical: 17,
		paint: { ...REGIONS.northsea.paint, wien: [ '#efeadf', '#e6e0d2', '#f3efe6', '#ddd3c0', '#e9dfc9', '#d3d6d0' ], loft: [ '#7d3f30', '#8a4636', '#6e382c', '#94523e' ], brick_red: [ '#8a4636', '#7c3d30', '#96503c' ], brick_brown: [ '#6e4234', '#7a4a3a', '#5e3a30' ] },
		roof: { ...REGIONS.northsea.roof, low: [ 8, 'skirt', 0.9, [ ...CLAY_DARK, ...SLATE, '#74a08c' ] ], mid: [ 6, 'skirt', 0.8, [ ...SLATE, '#74a08c' ] ] } } ],
	// Brussels: tall narrow houses of brick and white stone, stepped gables in the old town, French fronts along the boulevards.
	[ 'brussels', 'france', { even: 60, low: [ 'gracht', 'haussmann', 'wien', 'gracht', 'haussmann', 'shuttered' ], shop: [ 'gracht', 'haussmann', 'wien' ], fronts: [ 'haussmann', 'gracht', 'wien' ], also: [ 'paris_trim', 'ldn_trim', 'roma_trim' ], gables: { gracht: [ 7, 1.2, true ] },
		paint: { ...REGIONS.france.paint, gracht: [ '#a8593f', '#9a4f3a', '#e6dcc6', '#d9cbb0', '#b56a4c', '#efe8da', '#c9a27a', '#8a4a38' ], wien: [ '#efe8da', '#e6dcc6', '#dcd3c0', '#f3efe4', '#d5c9b0' ] } } ],
	// Copenhagen: ochre, brick red and grey-blue plaster over canals the sea's own water.
	[ 'copenhagen', 'northsea', { inTown: true, canals: true, bank: 1.8, even: 60, clearance: 3.6, hump: 0.4, footway: 1.7, typical: 16, mid: [ 'wien', 'wien', 'brick_red', 'wien', 'loft', 'glass_banded' ], low: [ 'wien', 'gracht', 'wien', 'wien', 'brick_red', 'gracht' ], shop: [ 'wien', 'gracht', 'wien' ],
		paint: { ...REGIONS.northsea.paint, gracht: [ '#d9973f', '#b5483a', '#4f7f94', '#e9d9a8', '#e6b45a', '#7f9a8c', '#c96f4a', '#efe6d2', '#8a4a42' ], wien: [ '#e3b86a', '#dca45a', '#e9cf9a', '#c98066', '#e9e0cc', '#cfd3cc', '#d99a7a', '#b9c4c6' ], brick_red: [ '#9a4f3a', '#8a4636' ] } } ],
	// Stockholm: tall houses in ochre, rust and salmon over the harbour.
	[ 'stockholm', 'nordic', { bank: 2, even: 60, clearance: 5, typical: 17, mid: [ 'wien', 'wien', 'wien', 'stucco_apartments', 'glass_banded' ], low: [ 'wien', 'wien', 'wien', 'stucco_apartments' ], shop: [ 'wien' ], house: [ 'house_timber', 'house_stucco' ],
		paint: { ...REGIONS.nordic.paint, wien: [ '#e0a45e', '#d98f56', '#e6b872', '#c9764c', '#e9cfa0', '#dba88a', '#efdcb6', '#cf8a62' ] } } ],
	// Edinburgh: dark sandstone tenements up and down its hills, slate and chimneys over them.
	[ 'edinburgh', 'britain', { inTown: true, even: 60, lows: 0.2, low: [ 'georgian', 'georgian', 'portland', 'georgian', 'portland' ], mid: [ 'georgian', 'portland', 'georgian', 'concrete_office', 'georgian' ], shop: [ 'georgian', 'portland' ], house: [ 'georgian', 'terrace', 'terrace' ], brick: [ 'georgian' ], stone: [ 'georgian', 'portland' ], also: [ 'ldn_trim' ], fronts: [ 'portland' ], typical: 15,
		paint: { ...REGIONS.britain.paint, georgian: [ '#a3957e', '#8f836f', '#b3a48a', '#9a8a72', '#857a69', '#ad9c80' ], portland: [ '#a89a82', '#958a76', '#b8a98e', '#8a806f' ], terrace: [ '#a3957e', '#b3a48a', '#8f836f', '#c4b69c' ] } } ],
	// York: a walled town of red brick and black-and-white timber fronts leaning over its lanes, Georgian brick on the wider streets, red pantiles.
	[ 'york', 'britain', { ramparts: { high: 4.2, stone: 0xd2cab4 }, inTown: true, even: 60, lows: 0.3, bank: 2.4, clearance: 6, typical: 10, houses: 8, low: [ 'terrace', 'fachwerk', 'georgian', 'brick_brown', 'fachwerk', 'terrace' ], mid: [ 'georgian', 'brick_brown', 'georgian', 'terrace' ], shop: [ 'fachwerk', 'georgian', 'terrace', 'fachwerk', 'terrace' ], house: [ 'terrace', 'terrace', 'georgian' ], brick: [ 'terrace', 'georgian' ], stone: [ 'georgian', 'portland' ], also: [ 'ldn_trim' ], fronts: [ 'portland', 'fachwerk' ],
		roof: { house: [ 10, 'gabled', 0.95, [ '#a4553d', '#94503c', '#b0644a', '#8a5a48', ...SLATE ] ], low: [ 9, 'skirt', 0.95, [ '#a4553d', '#94503c', '#b0644a', '#7d5a4a', ...SLATE ] ] },
		paint: { ...REGIONS.britain.paint, fachwerk: [ '#f1ebdc', '#eee3c8', '#f4f1e8', '#e6d5b2', '#efe9dc' ], terrace: [ '#a4604a', '#96543f', '#b0705a', '#8c5745', '#a96a50' ], georgian: [ '#a4604a', '#9a5a46', '#b57a60', '#efe9dc', '#c2a989', '#8f5444' ], portland: [ '#d6c9a8', '#cbbd9b' ], brick_brown: [ '#96604a', '#8a5644' ] } } ],
	// Bath: one stone for everything, the colour of honey; terraces, crescents and circuses of it climbing the hills under slate.
	[ 'bath', 'britain', { inTown: true, even: 80, lows: 0.3, bank: 6, clearance: 5, typical: 13, houses: 10, low: [ 'georgian', 'portland', 'georgian', 'georgian', 'portland' ], mid: [ 'georgian', 'portland', 'georgian' ], shop: [ 'georgian', 'portland', 'georgian' ], house: [ 'georgian', 'georgian', 'terrace' ], brick: [ 'georgian' ], stone: [ 'georgian', 'portland' ], offices: [ 'portland', 'georgian' ], also: [ 'ldn_trim' ], fronts: [ 'portland' ],
		roof: { house: [ 10, 'gabled', 0.7, [ ...SLATE, ...SLATE, '#8d7a68' ] ], low: [ 7, 'mansard', 0.9, SLATE ], mid: [ 6, 'mansard', 0.9, SLATE ] },
		paint: { ...REGIONS.britain.paint, georgian: [ '#dcc597', '#d2b885', '#e2cfa6', '#cbb07c', '#d8c08f' ], portland: [ '#dec89c', '#d5bd8c', '#e4d2ab' ], terrace: [ '#d6bf92', '#cdb585', '#dcc79e' ], brick_brown: [ '#d2ba8a' ], '*': [ '#dcc597', '#d2b885', '#e2cfa6' ] } } ],
	// Oxford and Cambridge: colleges in honey stone, plastered and yellow-brick town houses between them, slate and clay over it all.
	[ 'oxford', 'britain', { inTown: true, houses: 9, even: 60, lows: 0.2, typical: 10, low: [ 'georgian', 'terrace', 'georgian', 'portland', 'terrace' ], mid: [ 'georgian', 'portland', 'georgian', 'terrace' ], shop: [ 'georgian', 'terrace', 'portland' ], house: [ 'terrace', 'terrace', 'georgian' ], brick: [ 'terrace' ], stone: [ 'georgian', 'portland' ], also: [ 'ldn_trim' ], fronts: [ 'portland' ],
		paint: { ...REGIONS.britain.paint, georgian: [ '#d8c190', '#cfb684', '#e2cfa4', '#d9c79c', '#efe6d0', '#c9b487' ], portland: [ '#d8c49a', '#cdb88a', '#e0cfa8', '#c9b68e' ], terrace: [ '#c9a878', '#b98a62', '#d9c39a', '#e9dfc8', '#a9694c' ] } } ],
	// Liverpool: merchants' offices in Portland stone and granite down to the river, Georgian brick up the hill, terraces round them.
	[ 'liverpool', 'britain', { even: 60, lows: 0.2, bank: 4, typical: 13, low: [ 'georgian', 'terrace', 'georgian', 'brick_red', 'portland' ], mid: [ 'portland', 'georgian', 'brick_red', 'glass_banded', 'portland', 'concrete_office' ], shop: [ 'georgian', 'portland', 'terrace' ], house: [ 'terrace', 'terrace', 'georgian' ], stone: [ 'portland' ], also: [ 'ldn_trim' ], fronts: [ 'portland' ],
		paint: { ...REGIONS.britain.paint, georgian: [ '#96523f', '#a8654c', '#8a4b3b', '#b07a5e', '#a05a45', '#e6dfcf' ], portland: [ '#cfc6b2', '#bfb39c', '#d8d0bf', '#b3a58c', '#c7bba4' ], terrace: [ '#a85f48', '#96523f', '#b8765a', '#8f4c3c', '#c9a27a' ] } } ],
	// Dublin: Georgian red brick with bright doors, granite and render by the Liffey.
	[ 'dublin', 'britain', { bank: 4, even: 60, clearance: 5, low: [ 'georgian', 'georgian', 'georgian', 'terrace', 'georgian', 'brick_brown' ], mid: [ 'georgian', 'glass_banded', 'georgian', 'concrete_office', 'brick_red' ], shop: [ 'georgian', 'georgian', 'terrace' ], also: [ 'ldn_trim' ], typical: 12,
		paint: { ...REGIONS.britain.paint, georgian: [ '#9a5642', '#a8654c', '#8f5040', '#b07a5e', '#a85f48', '#e6dfcf', '#c9b79a' ], terrace: [ '#a85f48', '#9a5642', '#b8765a', '#e0d3bc', '#c9a27a' ] } } ],
	// Strasbourg: half-timbered houses along the Ill, plaster in cream, ochre and rose beside them, tall roofs of brown tile.
	[ 'strasbourg', 'central', { inTown: true, bank: 3.6, even: 60, clearance: 5, typical: 14, houses: 11, low: [ 'fachwerk', 'wien', 'fachwerk', 'stucco_apartments', 'fachwerk', 'shuttered', 'wien' ], mid: [ 'wien', 'stucco_apartments', 'wien', 'fachwerk', 'glass_banded' ], shop: [ 'fachwerk', 'wien', 'stucco_apartments' ],
		house: [ 'fachwerk', 'house_stucco', 'fachwerk' ], also: [ 'roma_trim', 'ldn_trim' ], fronts: [ 'wien', 'fachwerk' ], roof: { house: [ 10, 'gabled', 1.15, [ '#7a4a38', '#6e4334', '#8a5440', '#5f4034' ] ], low: [ 10, 'skirt', 1.2, [ '#7a4a38', '#6e4334', '#8a5440', '#5f4034', '#94593f' ] ], mid: [ 7, 'skirt', 1, [ '#6e4334', '#7a4a38', ...SLATE ] ] },
		paint: { ...REGIONS.central.paint, fachwerk: [ '#f4efe4', '#f1e8d2', '#ecd9a8', '#e8c6a0', '#dba48a', '#d5ddd6', '#f3ecdc', '#e6c88a', '#c98f7a', '#f6f2ea' ], wien: [ '#efe6d2', '#e6c9a4', '#dcb49a', '#e9d8ae', '#d8cfc0', '#cf9f88', '#f1ebdd' ] } } ],
	// Krakow and Warsaw: painted fronts round the old squares.
	[ 'krakow', 'central', { houses: 12, bank: 3, even: 60, clearance: 6, paint: { ...REGIONS.central.paint, wien: [ '#e9cf9a', '#e0b98a', '#d9c4a8', '#cfd0bc', '#e6d9bd', '#c9a48a', '#efe6d0', '#dcb896', '#d3cbb8' ] } } ],
	[ 'warsaw', 'central', { square: 1600, houses: 13, bank: 3, even: 60, clearance: 8, gables: { gracht: [ 6, 1, true ] }, towers: [ 'glass_fins', 'slabs', 'glass_blue', 'slabs', 'tower_white' ], mid: [ 'wien', 'slabs', 'wien', 'stucco_apartments', 'slabs', 'glass_banded' ], paint: { ...REGIONS.central.paint, wien: [ '#e3b48a', '#d9a27a', '#e9cf9a', '#c98a6a', '#b9c0a4', '#efe2c6', '#d6b9a0', '#cfc9b8', '#dfc07a' ] } } ],
	// Porto: narrow houses in tiles and paint, stacked up from the river, an iron balcony at every door.
	[ 'porto', 'med', { houses: 11.5, bank: 4.4, even: 60, clearance: 8, low: [ 'eixample', 'shuttered', 'eixample', 'eixample', 'shuttered' ], mid: [ 'eixample', 'eixample', 'shuttered', 'stucco_apartments', 'eixample' ], shop: [ 'eixample', 'eixample', 'shuttered' ], stone: [ 'eixample' ], fronts: [ 'eixample' ],
		paint: { ...REGIONS.med.paint, eixample: [ '#e9dcc0', '#c9d3d6', '#8fa9bd', '#e0b45e', '#c9785a', '#d9e0d6', '#9fb39a', '#e9c9a0', '#b9554a', '#f0ebe0', '#a9bccb', '#d99a6a' ] } } ],
	// Seville: white and ochre walls, iron grilles, the river between low walls.
	// Granada: the Albaicín's low white houses up their hill, cream and ochre in the town below, shutters and iron balconies, tile roofs.
	// Segovia: ochre and rose plaster in scratched patterns, iron balconies, old tiles, on a rock behind its walls.
	[ 'segovia', 'iberia', { ramparts: { high: 8, stone: 0xc2a67c, stout: true }, even: 40, lows: 0.4, typical: 11.5, houses: 9, low: [ 'eixample', 'shuttered', 'eixample', 'shuttered' ], mid: [ 'eixample', 'eixample', 'shuttered' ], shop: [ 'eixample', 'shuttered' ], roof: { house: [ 10, 'hipped', 0.4, [ ...CLAY_OLD, '#a5836a', '#b08a6c' ] ], low: [ 9, 'skirt', 0.38, [ ...CLAY_OLD, '#a5836a' ] ], mid: [ 8, 'skirt', 0.36, [ ...CLAY_OLD, '#a5836a' ] ] }, paint: { ...REGIONS.iberia.paint, eixample: [ '#e3c79a', '#d9b27c', '#e8d6b4', '#cfa67c', '#dcb994', '#d3bd96', '#c98f68', '#e6cba6', '#d6a886' ], shuttered: [ '#e2c190', '#d7a878', '#ead9ba', '#cf9a72', '#e0c9a2', '#dcb488' ] }, accents: [ '#4a3a2c', '#5b4436', '#3a3f3c', '#6f5a42', '#54463a' ] } ],
	// Toledo: rough brown stone in boxes of brick, ochre and rust plaster, few windows, small balconies, old tiles, over the Tagus's gorge.
	[ 'avila', 'segovia', { ramparts: { high: 12, stone: 0xbca88c, stout: true }, typical: 10.5, houses: 8.5 } ],
	[ 'salamanca', 'segovia', { ramparts: undefined, typical: 13, houses: 9, paint: { ...REGIONS.iberia.paint, eixample: [ '#e8c688', '#dfb670', '#efd4a0', '#d9a864', '#e6c07e', '#f0dab0', '#cf9a5c', '#e2b976' ], shuttered: [ '#e8c688', '#dfb670', '#efd4a0', '#d9a864', '#e6c07e', '#f0dab0', '#cf9a5c', '#e2b976' ] } } ],
	// Sana'a's old town: tall houses of brown brick, their windows edged in white, flat roofs, no shop signs.
	[ 'sanaa', 'cairo', { signs: false, mid: [ 'gracht', 'gracht', 'wien' ], low: [ 'gracht', 'gracht', 'bos_row' ], shop: [ 'gracht' ], house: [ 'gracht' ], brick: [ 'gracht' ], stone: [ 'gracht' ], paint: { gracht: [ '#a06c4a', '#93603f', '#ae7a55', '#8a5a40', '#b4845c', '#9b6a4e', '#c09068' ], wien: [ '#a06c4a', '#93603f', '#ae7a55', '#8a5a40', '#b4845c', '#9b6a4e', '#c09068' ], bos_row: [ '#a06c4a', '#93603f', '#ae7a55', '#8a5a40', '#b4845c', '#9b6a4e', '#c09068' ], '*': [ '#a06c4a', '#93603f', '#ae7a55', '#8a5a40', '#b4845c', '#9b6a4e', '#c09068' ] }, accents: [ '#e8e2d4', '#d9d0bc', '#5a4a3a' ], roof: {}, typical: 16, houses: 14, bank: 3, even: 40, lows: 0.1, fronts: [ 'gracht', 'bos_row', 'wien' ], also: [] } ],
	// Whistler: a mountain village of stone and timber lodges under steep dark green, grey and rust roofs.
	[ 'whistler', 'alps', { lodges: true, even: 25, typical: 11, houses: 8.5, towers: [ 'chalet' ], mid: [ 'chalet', 'house_timber', 'chalet' ], low: [ 'chalet', 'house_timber', 'chalet', 'chalet' ], shop: [ 'chalet' ], house: [ 'chalet', 'house_timber', 'chalet' ], brick: [ 'chalet' ], stone: [ 'chalet' ], eaves: 1.1,
		paint: { house_timber: [ '#8a6244', '#a67c52', '#6f5a48', '#b5946a', '#79806c' ], '*': [ '#d9c8a8', '#c9b18a', '#b99c78', '#e6dcc4', '#a8b09a', '#c4a98a' ] }, accents: [ '#5a3a26', '#3c5a48', '#4a3a2e', '#7a3a2a' ],
		roof: { house: [ 11, 'gabled', 0.85, [ '#35594a', '#4a5258', '#7a4636', '#3f4a44' ] ], low: [ 30, 'skirt', 1, [ '#35594a', '#4a5258', '#7a4636', '#3f4a44', '#566a5c' ] ], mid: [ 30, 'skirt', 1, [ '#35594a', '#4a5258', '#7a4636', '#566a5c' ] ] } } ],
	// Tofino: low cedar-shingled and board houses among the firs, under grey, green and rust roofs.
	[ 'tofino', 'whistler', { typical: 7, houses: 6.5, low: [ 'house_timber', 'chalet', 'house_timber' ], shop: [ 'house_timber', 'chalet' ], mid: [ 'chalet', 'house_timber' ], house: [ 'house_timber', 'chalet' ], brick: [ 'house_timber' ], stone: [ 'house_timber' ],
		paint: { house_timber: [ '#8a6244', '#9a7a5a', '#6f7f78', '#7d868a', '#a67c52', '#5f6f62' ], '*': [ '#c9b18a', '#b99c78', '#a8b09a', '#d9d4c4' ] } } ],
	[ 'banff', 'whistler', {} ],
	// (Lhasa: whitewashed, flat-roofed, dark round the windows, three or four storeys.)
	[ 'lhasa', 'sanaa', { snow: 5000, typical: 11, houses: 8, towers: [ 'gracht' ], paint: { gracht: [ '#f0ece2', '#e8e2d4', '#f4f1ea', '#dfd8c8', '#ece4d2', '#d8b978', '#f0ece2' ], wien: [ '#f0ece2', '#e8e2d4', '#f4f1ea', '#dfd8c8', '#ece4d2', '#d8b978', '#f0ece2' ], bos_row: [ '#f0ece2', '#e8e2d4', '#f4f1ea', '#dfd8c8', '#ece4d2', '#d8b978', '#f0ece2' ], '*': [ '#f0ece2', '#e8e2d4', '#f4f1ea', '#dfd8c8', '#ece4d2', '#d8b978', '#f0ece2' ] }, accents: [ '#3a2a26', '#7a2f28', '#2a2624' ] } ],
	[ 'toledo', 'iberia', { ramparts: { high: 9, stone: 0xa58a68, stout: true }, crag: 0.5, typical: 9.5, houses: 8, low: [ 'shuttered', 'eixample', 'shuttered', 'shuttered' ], mid: [ 'eixample', 'shuttered', 'eixample' ], shop: [ 'eixample', 'shuttered' ], roof: { house: [ 10, 'hipped', 0.36, [ ...CLAY_OLD, '#a5836a', '#b39178' ] ], low: [ 10, 'skirt', 0.34, [ ...CLAY_OLD, '#a5836a', '#b39178' ] ], mid: [ 9, 'skirt', 0.32, [ ...CLAY_OLD, '#a5836a' ] ] }, paint: { ...REGIONS.iberia.paint, eixample: [ '#d9b58a', '#cf9d6c', '#e2cba4', '#c08a5e', '#d8a878', '#cbb08c', '#b98056', '#e6d6b8', '#c79a74' ], shuttered: [ '#c9a27a', '#b88c66', '#d9c09a', '#c4875a', '#e4d4b6', '#b4906e', '#cfae86' ] }, accents: [ '#4a3a2c', '#5b4436', '#3a3a38', '#6f5a42', '#4f4238' ] } ],
	[ 'granada', 'iberia', { ramparts: { high: 6.5, stone: 0xb08763 }, even: 60, typical: 9, low: [ 'shuttered', 'eixample', 'shuttered', 'shuttered', 'eixample' ], shop: [ 'eixample', 'shuttered' ], paint: { ...REGIONS.iberia.paint, eixample: [ '#f6f2ea', '#f1e8d8', '#f4efe6', '#ead3a6', '#f6f3ec', '#efe4cf', '#e6c793' ], shuttered: [ '#f7f4ee', '#f5f1ea', '#f8f5f0', '#f2eadc', '#f6f2ea', '#eed9b2' ] } } ],
	[ 'seville', 'iberia', { bank: 5, even: 60, clearance: 8, typical: 12, low: [ 'eixample', 'shuttered', 'eixample', 'shuttered', 'eixample' ], shop: [ 'eixample', 'shuttered' ], paint: { ...REGIONS.iberia.paint, eixample: [ '#f4efe4', '#efe6d2', '#e9c987', '#f2ede2', '#e0b064', '#f4f0e8', '#d9a06a', '#efe2c4', '#e9d5a6' ], shuttered: [ '#f4f0e8', '#f1e9da', '#e6bf74', '#f4efe4', '#e9d3a2' ] } } ],
	// Valencia: five and six floors with iron balconies in cream, ochre and rose, plain brick and white slabs round them.
	[ 'valencia', 'iberia', { even: 60, clearance: 6, typical: 17, low: [ 'eixample', 'eixample', 'shuttered', 'eixample' ], mid: [ 'eixample', 'eixample', 'stucco_apartments', 'eixample', 'brick_red' ], shop: [ 'eixample', 'shuttered' ], paint: { ...REGIONS.iberia.paint, eixample: [ '#efe0be', '#e9cf9a', '#e6c0a0', '#f1e9d6', '#dfb98a', '#ead9b2', '#d9a987', '#f2ecdf' ], shuttered: [ '#f1e6cc', '#e6cc96', '#e3b796', '#efe9da' ], brick_red: [ '#b06a4c', '#a86048', '#bb7a58' ] } } ],
	// Salzburg: tall narrow houses in ice-cream colours under hidden roofs, between the river and its two rocks.
	[ 'salzburg', 'central', { bank: 4, even: 40, clearance: 5, typical: 17, mid: [ 'wien', 'stucco_apartments', 'wien', 'shuttered' ], low: [ 'stucco_apartments', 'wien', 'shuttered', 'wien', 'stucco_apartments' ], shop: [ 'wien', 'stucco_apartments' ],
		paint: { ...REGIONS.central.paint, wien: [ '#efe6d0', '#e9d3a2', '#e3b9a0', '#d5dcc6', '#f1ede2', '#dfc394', '#cfd8d6', '#e8c8b4' ], '*': [ '#efe6d0', '#e6cf9e', '#dcae98', '#cdd6bd', '#f1ede2', '#c9d3d4', '#e6bfa8', '#d9c08c' ] } } ],
	// Lucerne: tall plastered fronts with shutters and painted ones among them, brown tiles, stone quays along the lake and the river.
	[ 'lucerne', 'central', { inTown: true, bank: 2.2, even: 50, lows: 0.3, clearance: 3.5, typical: 16, mid: [ 'shuttered', 'stucco_apartments', 'shuttered', 'wien' ], low: [ 'shuttered', 'stucco_apartments', 'shuttered', 'wien', 'shuttered' ], shop: [ 'wien', 'shuttered', 'stucco_apartments' ],
		paint: { ...REGIONS.central.paint, shuttered: [ '#efe8d6', '#e9dcc0', '#f2eee2', '#dfcfae', '#e6d3c0' ], wien: [ '#ece4d0', '#dcd3c0', '#e8d6b4', '#f0ebde' ], '*': [ '#efe8d6', '#e4d6b8', '#f1ede2', '#d9cdb8', '#e2c9b0', '#d5d3c6' ] } } ],
	// Bruges and Ghent: stepped brick gables, some of them whitewashed, red tiles, canals between.
	[ 'flanders', 'northsea', { inTown: true, canals: true, bank: 1.7, even: 60, clearance: 3, hump: 0.9, footway: 1.7, houses: 10, typical: 11, mid: [ 'gracht', 'wien', 'gracht', 'loft' ], low: [ 'gracht', 'gracht', 'gracht', 'wien', 'gracht' ], shop: [ 'gracht', 'gracht', 'gracht', 'wien' ],
		paint: { ...REGIONS.northsea.paint, gracht: [ '#a2573f', '#8f4a37', '#b06a4c', '#efe8da', '#c39a6c', '#9a5642', '#e6dcc6', '#7f4636', '#b98a62', '#f1ece0', '#a86248' ], wien: [ '#efe8da', '#f1ece0', '#e3d6bb', '#d9cbb0', '#e9dcc4', '#d8c3a0' ] }, accents: [ '#7c2a26', '#2e4a3c', '#8a2f2a', '#1f3f36', '#e6e3da', '#3a4a5a' ], roof: { house: [ 10, 'gabled', 1.05, [ ...CLAY, ...CLAY, ...CLAY_DARK, '#5f6266' ] ], low: [ 9, 'gabled', 1.05, [ ...CLAY, ...CLAY, ...CLAY_DARK, '#5f6266' ] ] } } ],
	// Antwerp: whitewashed and brown brick with stepped gables round the Grote Markt, tall pale 19th century fronts beyond it, slate over them; the Scheldt between quay walls.
	[ 'antwerp', 'brussels', { inTown: true, bank: 3.2, even: 60, lows: 0.3, typical: 15, houses: 12.5, mid: [ 'wien', 'haussmann', 'gracht', 'loft', 'wien' ], low: [ 'gracht', 'wien', 'gracht', 'wien', 'haussmann', 'gracht' ], shop: [ 'gracht', 'wien', 'gracht', 'haussmann' ],
		paint: { ...REGIONS.france.paint, gracht: [ '#efe8da', '#8f4a37', '#e6dcc6', '#a2573f', '#f1ece0', '#cfc2a8', '#7f4636', '#efe8da', '#b98a62', '#9a5642' ], wien: [ '#efe8da', '#e6dcc6', '#f3efe4', '#dcd3c0', '#d5c9b0', '#e9dcc4' ] }, accents: [ '#2e4a3c', '#7c2a26', '#1f3f36', '#e6e3da', '#5a4632', '#3a4a5a' ] } ],
	// Rotterdam: bombed flat in 1940 and built new: brick flats and shops, concrete and glass, towers by the river; old gabled houses only in Delfshaven; the Maas and its harbours between quay walls.
	[ 'rotterdam', 'northsea', { inTown: true, bank: 3.4, even: 60, lows: 0.3, clearance: 7, typical: 16, houses: 10, towers: [ 'glass_fins', 'glass_blue', 'slabs', 'tower_white', 'glass_banded', 'balcony_tower' ], offices: [ 'glass_fins', 'glass_banded', 'glass_blue', 'concrete_office' ], mid: [ 'brick_brown', 'glass_banded', 'slabs', 'loft', 'brick_red', 'concrete_office', 'deco' ], low: [ 'brick_brown', 'loft', 'brick_red', 'gracht', 'brick_brown', 'wien' ], shop: [ 'loft', 'brick_brown', 'glass_banded', 'brick_red' ],
		paint: { ...REGIONS.northsea.paint, brick_brown: [ '#8a6a54', '#7a5a48', '#9a7a60', '#6a4c3e', '#a58a6c' ], brick_red: [ '#9a5642', '#8a4a38', '#a8644c' ], loft: [ '#8f5a46', '#c8bca4', '#7a4a3a', '#b9ab92', '#9a6a52' ], slabs: [ '#d9d6cd', '#c9b79a', '#b98a6c', '#e3e0d8' ] }, gables: { gracht: [ 7, 1.1, true ] } } ],
	// The Amalfi coast: houses piled up a cliff in white, cream, yellow, pink and red plaster, terrace over terrace, flat roofs and a few of clay, over beaches of dark pebbles.
	[ 'amalfi', 'italy', { inTown: true, terraces: true, beach: 0.05, crag: 0.42, sand: 0x8d8474, typical: 9.5, houses: 7.5, mid: [ 'roma', 'stucco_apartments', 'shuttered', 'pale' ], low: [ 'shuttered', 'pale', 'shuttered', 'roma', 'stucco_apartments', 'shuttered', 'pale' ], shop: [ 'shuttered', 'roma', 'stucco_apartments' ], house: [ 'shuttered', 'stucco_apartments', 'pale' ],
		paint: { ...REGIONS.italy.paint, stucco_apartments: [ '#f3eee2', '#ecc983', '#e6a98c', '#f1ece0', '#e6b56a', '#d98f72', '#f4efe4', '#e8cf9c', '#c9705a' ], shuttered: [ '#f2ecdf', '#e6bd74', '#dd9576', '#f3eee4', '#c05a43', '#ebcf94', '#e6b094', '#e3a45c' ], pale: [ '#f5f2ea', '#f1ebde', '#f4efe4', '#efe3c8' ], roma: [ '#e6b45f', '#d98a6a', '#efd6a0', '#bf5742', '#f0e4cc', '#e9b99c' ] },
		accents: [ '#4f6f58', '#5f7f68', '#6f5a44', '#3f6f86', '#7a6248', '#f1ece0' ], roof: { house: [ 3, 'hipped', 0.38, [ ...CLAY, ...CLAY_OLD ] ], low: [ 2, 'hipped', 0.38, [ ...CLAY, ...CLAY_OLD ] ], mid: [ 1, 'hipped', 0.36, [ ...CLAY, ...CLAY_OLD ] ] } } ],
	// The Cinque Terre: tall narrow houses heaped up a gully in ochre, pink, red and yellow, green shutters, roofs of grey slabs, dark rock under them.
	[ 'liguria', 'italy', { inTown: true, terraces: true, beach: 0.05, crag: 0.42, sand: 0x8a8276, typical: 12, houses: 9.5, mid: [ 'shuttered', 'stucco_apartments', 'roma' ], low: [ 'shuttered', 'stucco_apartments', 'shuttered', 'roma' ], shop: [ 'shuttered', 'stucco_apartments' ], house: [ 'shuttered', 'stucco_apartments' ],
		paint: { ...REGIONS.italy.paint, stucco_apartments: [ '#e4b85f', '#dc9a48', '#e09c78', '#ead9b0', '#d98f84', '#ebd48c', '#c46f62' ], shuttered: [ '#e6bc63', '#e4a07c', '#dd968b', '#ecdcb6', '#c97468', '#ecd793', '#d98350', '#d0ba98' ], roma: [ '#e4a07c', '#db9c45', '#a94c40', '#ecdcb6' ] },
		accents: [ '#2c5a46', '#24523f', '#335f4c', '#7a4526' ], roof: { house: [ 8, 'hipped', 0.3, [ '#a79f90', '#968f82', '#b4ab9b', '#c06a4a' ] ], low: [ 7, 'hipped', 0.3, [ '#a79f90', '#968f82', '#b4ab9b', '#b5674a' ] ], mid: [ 6, 'hipped', 0.3, [ '#a79f90', '#968f82', '#b4ab9b' ] ] } } ],
	// Dubrovnik, Split, Kotor: pale stone from the ground to the eaves, green shutters, old clay over it.
	[ 'dalmatia', 'med', { houses: 10.5, low: [ 'shuttered', 'shuttered', 'roma', 'shuttered' ], shop: [ 'shuttered', 'roma' ], house: [ 'shuttered' ], also: [ 'roma_trim' ], accents: [ '#3f5f48', '#4a6a52', '#5a6a4a', '#6b5a44', '#4f6b60' ],
		paint: { ...REGIONS.med.paint, shuttered: [ '#e6dcc6', '#ddd0b5', '#e9e0cc', '#d6c8ac', '#e3d3b4', '#efe7d6' ], roma: [ '#e3d6bb', '#d9caab', '#e9dfc9' ], stucco_apartments: [ '#efe7d6', '#e6d9bd', '#e9cfa6', '#f0ebe0' ] } } ],
	// Kalambaka under Meteora: a mainland town's red tile and cream plaster, not the islands' whitewash.
	[ 'meteora', 'med', { inTown: true, houses: 7.5, typical: 8 } ],
	// Matera: houses of pale tufa stacked up the sides of the ravine, their roofs the same stone's colour.
	[ 'matera', 'med', { inTown: true, terraces: true, even: 40, typical: 8, houses: 6.5, low: [ 'pale', 'shuttered', 'roma', 'pale', 'shuttered' ], mid: [ 'stucco_apartments', 'shuttered', 'roma' ], shop: [ 'shuttered', 'pale' ], house: [ 'pale', 'shuttered' ], also: [ 'roma_trim' ], accents: [ '#5a4636', '#4f6048', '#6b5a48', '#3f5a48' ],
		paint: { ...REGIONS.med.paint, shuttered: [ '#d8c49a', '#cfba90', '#e2d0a8', '#c4ae84', '#d9c7a0' ], pale: [ '#ddcaa2', '#d3bd92', '#e5d4ae' ], roma: [ '#dcc79e', '#cdb488' ], stucco_apartments: [ '#e4d4b0', '#d8c59e' ] } } ],
	// Kotor and Perast: Dalmatia's pale stone and old clay, inside walls that climb the mountain behind.
	[ 'kotor', 'med', { ramparts: { high: 8, stone: 0xa89e8a }, inTown: true, even: 40, typical: 11, houses: 9, low: [ 'shuttered', 'shuttered', 'roma', 'shuttered' ], shop: [ 'shuttered', 'roma' ], house: [ 'shuttered' ], also: [ 'roma_trim' ], accents: [ '#3f5f48', '#4a6a52', '#5a6a4a', '#6b5a44', '#4f6b60' ],
		paint: { ...REGIONS.med.paint, shuttered: [ '#e0d5bd', '#d3c6a9', '#e6dcc6', '#cbbd9f', '#ddcfb2', '#e9e1d0', '#d9b99a' ], roma: [ '#e3d6bb', '#d9caab', '#d8b08c' ], stucco_apartments: [ '#efe7d6', '#e6d9bd', '#e9cfa6' ] } } ],
	// The Cyclades: white cubes, blue doors, flat roofs.
	[ 'cyclades', 'aegean', { houses: 6.2, low: [ 'pale', 'pale', 'stucco_apartments', 'pale' ], mid: [ 'pale', 'stucco_apartments' ], shop: [ 'pale' ], house: [ 'pale' ], brick: [ 'pale' ], paint: { '*': [ '#f8f6f1', '#f6f3ec', '#f8f6f1', '#f3efe6', '#f8f6f1', '#efe0c4' ] }, accents: [ '#2467b0', '#2f6fa6', '#1f5a9a', '#3a7fa8', '#f1eee6', '#29557f' ], roof: {}, typical: 6.5 } ],
	[ 'pisa', 'italy', { bank: 6, even: 60, clearance: 8, paint: { ...REGIONS.italy.paint, roma: [ '#e9c98a', '#e3b874', '#efdcae', '#dba062', '#e9d5a4', '#d9b98c', '#efe4c8' ] } } ],
	// Verona: faded ochre and rose plaster with green shutters, brick and pale stone among it, high quay walls along its fast green river.
	[ 'verona', 'italy', { ramparts: { high: 7, stone: 0xa8765a }, bank: 6.5, even: 60, clearance: 8, typical: 15, low: [ 'roma', 'roma_grand', 'roma', 'roma', 'stucco_apartments', 'brick_red' ], mid: [ 'roma_grand', 'roma', 'roma_grand', 'stucco_apartments' ], accents: [ '#4f6a52', '#3f5a48', '#5f6f5e', '#4c5f50', '#6b5a47', '#6d7b70' ],
		paint: { ...REGIONS.italy.paint, roma: [ '#e0b684', '#d9a07c', '#e9cda0', '#d28f6e', '#e6c7a8', '#dcb27a', '#efe0c4', '#d8a58c', '#e3c08e' ], roma_grand: [ '#e6d2b0', '#dfb794', '#ead9be', '#d9ad84', '#e3c7a6', '#efe4cd' ], brick_red: [ '#b5785a', '#a96a50', '#bd8464' ] } } ],
	// Bologna, la rossa: brick and plaster in every red and orange there is under low tiled roofs, green and brown shutters; its canals run under the streets.
	[ 'bologna', 'italy', { even: 60, typical: 16, fronts: [ 'roma', 'roma_grand', 'portici' ], also: [ 'roma_trim', 'ldn_trim' ], low: [ 'portici', 'portici', 'roma', 'portici', 'brick_red', 'portici', 'portici' ], mid: [ 'portici', 'portici', 'roma_grand', 'portici', 'portici', 'brick_red' ], shop: [ 'portici', 'portici', 'portici', 'portici', 'roma' ], stone: [ 'portici', 'roma_grand' ], accents: [ '#5a4638', '#4f6048', '#6b5040', '#59694f', '#7a4f3a', '#48584a' ],
		paint: { ...REGIONS.italy.paint, portici: [ '#cf7f52', '#c96a48', '#dc9a5e', '#e2b071', '#bf5a42', '#d98e63', '#e6c08a', '#c87650', '#d6a27a' ], roma: [ '#cf7f52', '#c96a48', '#dc9a5e', '#e2b071', '#bf5a42', '#d98e63', '#e6c08a', '#c87650', '#d6a27a' ], roma_grand: [ '#cc7a52', '#d99463', '#c4644a', '#e0b27e', '#d5a27a', '#b9583f' ], stucco_apartments: [ '#dca873', '#cf8a62', '#e3c39a', '#c97a58' ], brick_red: [ '#a65b41', '#b0664a', '#9c5440' ] } } ],
	// Siena: brick from top to bottom, tall and close together, plaster the colour of its own earth between, green shutters, low tile roofs.
	// Mostar: houses of grey rubble and white or faded rose and ochre plaster, low roofs of stone slabs in the old town and red tiles above it, the river far down between its banks.
	[ 'mostar', 'med', { inTown: true, bank: 13, strand: true, sand: 0xb9b3a4, even: 40, lows: 0.4, clearance: 6, typical: 9, houses: 7.5, low: [ 'shuttered', 'roma', 'shuttered', 'pale', 'stucco_apartments' ], mid: [ 'stucco_apartments', 'shuttered', 'slabs' ], shop: [ 'roma', 'shuttered' ], house: [ 'shuttered' ], also: [ 'roma_trim' ], accents: [ '#4f3f32', '#5a4636', '#6b4a3a', '#46584a', '#4a5a66' ],
		roof: { ...REGIONS.med.roof, low: [ 9, 'skirt', 1.0, [ '#9a948a', '#a49d92', '#8e897f', '#a5604a', '#b06a50', '#989287' ] ] },
		paint: { ...REGIONS.med.paint, shuttered: [ '#e4ded0', '#d9d0bd', '#efeadf', '#cfc5b0', '#d8b79c' ], roma: [ '#c9c0ae', '#bdb4a2', '#d5ccb9', '#c4a58c' ], pale: [ '#ece7db', '#e2dbcb' ], stucco_apartments: [ '#e6dfcf', '#d8cbb2', '#dcc3a4' ] } } ],
	// Carcassonne: small houses of rough golden stone and lime plaster, faded shutters in grey blue and green, wide low roofs of hollow tiles.
	[ 'carcassonne', 'med', { inTown: true, even: 60, lows: 0.5, typical: 8, houses: 7, low: [ 'shuttered', 'roma', 'shuttered', 'shuttered', 'stucco_apartments' ], mid: [ 'shuttered', 'stucco_apartments', 'roma' ], shop: [ 'shuttered', 'roma' ], house: [ 'shuttered' ], also: [ 'roma_trim' ], accents: [ '#7d8f98', '#8c9a8a', '#6b5a48', '#94a0a0', '#5f7480', '#7a4a3c' ],
		paint: { ...REGIONS.med.paint, shuttered: [ '#cdb68e', '#d8c49e', '#c4ab82', '#dccdb0', '#bfa680', '#d3bd97' ], roma: [ '#d6c096', '#ccb287', '#e0cfa9' ], stucco_apartments: [ '#dfd0b0', '#e6dac0', '#d3bf98' ] } } ],
	// Avignon: pale golden limestone and lime plaster, faded shutters, low roofs of old round tiles; walls all round on arched corbels.
	[ 'avignon', 'carcassonne', { ramparts: { high: 7.5, stone: 0xc9b78f, corbels: true }, even: 40, lows: 0.4, typical: 12.5, houses: 9.5, low: [ 'shuttered', 'stucco_apartments', 'shuttered', 'roma', 'shuttered' ], mid: [ 'stucco_apartments', 'shuttered', 'haussmann' ], shop: [ 'shuttered', 'stucco_apartments' ] } ],
	// Valletta: streets of honey limestone four floors high, painted wooden balconies closed in with glass, flat roofs, bastions down to the water. Half its blocks are empty on the map (city-infill.js).
	[ 'valletta', 'aegean', { ramparts: { high: 9, stone: 0xcdb486, quoin: 0xd9c59c, plain: true }, infill: { front: [ 6.5, 13 ], deep: 11 }, even: 40, bank: 3, typical: 16, houses: 14.5, fronts: [ 'gallarija' ], also: [ 'roma_trim' ],
		low: [ 'gallarija', 'gallarija', 'gallarija', 'gallarija', 'roma_grand' ], mid: [ 'gallarija', 'gallarija', 'roma_grand' ], shop: [ 'gallarija' ], house: [ 'gallarija' ], brick: [ 'gallarija' ], stone: [ 'gallarija' ], sheds: [ 'gallarija' ], works: [ 'gallarija' ],
		accents: [ '#1f6b48', '#8a1f24', '#4a83ad', '#1d3f33', '#7a5c4a', '#2a3442', '#2f7d5a', '#93505a' ], roof: {},
		paint: { '*': [ '#e3cb97', '#dcc18a', '#e9d5a8', '#d6b880', '#e6d2a6', '#dfc592' ], gallarija: [ '#e3cb97', '#dcc18a', '#ead7ac', '#d3b67e', '#e6d2a6', '#dfc592', '#e0c78f' ], roma_grand: [ '#e0c891', '#e9d5a8' ] } } ],
	// Rothenburg ob der Tauber: tall gables on the street, plaster and timber framing by turns, steep roofs of red-brown tiles; a covered walk along the walls.
	[ 'rothenburg', 'strasbourg', { ramparts: { high: 5.2, stone: 0xb7a98d, roof: 0x9a5038, quoin: 0xcdbf9f }, bank: undefined, even: undefined, typical: 12.5, houses: 11.5, attics: true, gables: { fachwerk: [ 10, 1.35, true ], shuttered: [ 10, 1.35, true ] }, house: [ 'shuttered', 'fachwerk', 'shuttered' ], low: [ 'fachwerk', 'shuttered', 'shuttered', 'fachwerk', 'shuttered' ], shop: [ 'fachwerk', 'shuttered', 'shuttered' ], mid: [ 'shuttered', 'fachwerk', 'stucco_apartments' ],
		roof: { house: [ 10, 'gabled', 1.3, [ '#94503a', '#8a4a36', '#a35c42', '#7c4434' ] ], low: [ 10, 'gabled', 1.35, [ '#94503a', '#8a4a36', '#a35c42', '#7c4434', '#a86448' ] ], mid: [ 9, 'gabled', 1.2, [ '#8a4a36', '#94503a' ] ] },
		paint: { ...REGIONS.central.paint, fachwerk: [ '#f4efe4', '#f1e4c4', '#ecd08c', '#e9b98a', '#dca48a', '#f6f2ea', '#e4d3a4' ], shuttered: [ '#f0e6cf', '#ecd6a0', '#e6b996', '#dca08c', '#c9d2c4', '#e8c884', '#f3eee2', '#b9c6cf', '#e9c9a6' ] } } ],
	// Nuremberg: red sandstone and plain plaster, tall steep roofs of dark red tile with rows of dormers, timbered houses here and there; the walls and their round towers in sandstone; the Pegnitz between its quays.
	[ 'nuremberg', 'strasbourg', { ramparts: { high: 7.5, stone: 0xa8846a, roof: 0x7e4334, quoin: 0xb89879 }, bank: 2.2, even: 40, clearance: 4.5, typical: 16, houses: 12, attics: true, gables: { fachwerk: [ 10, 1.35, true ], shuttered: [ 11, 1.3, true ] }, house: [ 'shuttered', 'fachwerk', 'stucco_apartments' ], low: [ 'stucco_apartments', 'fachwerk', 'shuttered', 'stucco_apartments', 'wien', 'fachwerk', 'shuttered' ], shop: [ 'stucco_apartments', 'fachwerk', 'shuttered', 'wien' ], mid: [ 'stucco_apartments', 'wien', 'stucco_apartments', 'shuttered' ], fronts: [ 'stucco_apartments', 'wien' ],
		roof: { house: [ 11, 'gabled', 1.3, [ '#8e4634', '#7e4032', '#9c5440', '#74402f' ] ], low: [ 12, 'gabled', 1.3, [ '#8e4634', '#7e4032', '#9c5440', '#74402f', '#a05a44' ] ], mid: [ 12, 'gabled', 1.05, [ '#8e4634', '#7e4032', '#9c5440' ] ] },
		paint: { ...REGIONS.central.paint, fachwerk: [ '#f4efe4', '#f1e8d2', '#efe0bd', '#f6f2ea' ], shuttered: [ '#e8dcc2', '#dcc3a0', '#cfa98a', '#ecdcb8', '#d8b79c', '#e6d8c0', '#c89a80' ], wien: [ '#c9a083', '#b98c70', '#d8bd9d', '#e2cfae', '#c4967c' ], stucco_apartments: [ '#e6d3b0', '#d9b48e', '#e9dfc8', '#c99d80', '#dfc8a8', '#efe6d2', '#d3a78c' ] }, accents: [ '#7a2f28', '#5a4034', '#6f4a3a', '#4f5d4c', '#8a3a30' ] } ],
	// Colmar: timbered houses in every colour, their gables to the street and to the canal.
	// Hallstatt: bright plaster and dark boards under grey shingles, packed between the lake and the rock.
	[ 'hallstatt', 'alps', { bank: 1.2, even: 30, typical: 9, houses: 9, house: [ 'chalet', 'shuttered', 'chalet', 'house_stucco' ], low: [ 'chalet', 'shuttered', 'chalet', 'shuttered' ], shop: [ 'chalet', 'shuttered' ], mid: [ 'chalet', 'shuttered' ], eaves: 1.2,
		paint: { '*': [ '#e3b04e', '#f1ede2', '#dca35f', '#e2b3a0', '#d5e2d2', '#efe2c0', '#c9d8dc', '#f3efe6', '#e0bd7a' ] }, accents: [ '#5a3a26', '#6b4128', '#2f5a42', '#4a3a2e', '#7a3a2a' ],
		roof: { house: [ 12, 'gabled', 0.75, [ '#57504a', '#4b4540', '#66625e', '#5f5750', '#73777a' ] ], low: [ 12, 'gabled', 0.75, [ '#57504a', '#4b4540', '#66625e', '#5f5750', '#73777a' ] ], mid: [ 9, 'gabled', 0.7, [ '#57504a', '#4b4540', '#66625e' ] ] } } ],
	// Lyon: tall plain houses of five and six floors in cream, ochre and rose, rows of high windows, low roofs of round red tiles; quays along two rivers.
	// Marseille: cream and ochre fronts with louvred shutters, tall stone blocks of the 1860s along the two great streets, all under pale tiles; white rock behind. ( Its blocks round the Old Port were built again in honey stone after the war. )
	[ 'marseille', 'riviera', { bank: 2, even: 55, lows: 0.5, clearance: 6, typical: 17, houses: 11, low: [ 'shuttered', 'stucco_apartments', 'shuttered', 'roma_grand', 'shuttered', 'haussmann' ], mid: [ 'haussmann', 'shuttered', 'stucco_apartments', 'tower_white', 'roma_grand' ], shop: [ 'shuttered', 'stucco_apartments', 'haussmann' ], house: [ 'shuttered', 'stucco_apartments', 'roma' ],
		paint: { ...REGIONS.riviera.paint, shuttered: [ '#efe1c5', '#ecd3a4', '#e8c79a', '#f2e8d4', '#e6bd97', '#eedcc0', '#dfb18c', '#f0e2b8', '#e9cdb0' ], stucco_apartments: [ '#f1e6d1', '#eadbbd', '#e8cfa9', '#efe0c8', '#e4c4a4' ], roma_grand: [ '#ecdcbc', '#e6cba2', '#f0e5d0' ], haussmann: [ '#e8dabb', '#e2d1ac', '#ece2cc', '#dccaa4' ], tower_white: [ '#f2ece0', '#eaddc6', '#e4d3b5' ] } } ],
	[ 'lyon', 'riviera', { bank: 5, even: 60, lows: 0.6, clearance: 5.5, typical: 18, houses: 14, terraces: false, low: [ 'shuttered', 'stucco_apartments', 'roma_grand', 'shuttered', 'haussmann', 'shuttered' ], mid: [ 'haussmann', 'shuttered', 'stucco_apartments', 'roma_grand', 'haussmann' ], shop: [ 'shuttered', 'stucco_apartments', 'haussmann' ], house: [ 'shuttered', 'stucco_apartments' ], brick: [ 'shuttered' ],
		paint: { ...REGIONS.riviera.paint, shuttered: [ '#ecdcb9', '#e3bd8f', '#d99f7e', '#f0e4cb', '#e6c9a0', '#d8ab8c', '#e9d3ae', '#cf9674', '#efe0c4' ], stucco_apartments: [ '#efe3cb', '#e4cba4', '#ddb294', '#ead9b8', '#e8c79c' ], roma_grand: [ '#eadabb', '#e1bf95', '#d9a784', '#eee2ca' ], haussmann: [ '#e6dac2', '#ddcdaf', '#ebe1cd', '#d9c8a9' ] },
		accents: [ '#8d9a94', '#a9aca3', '#6f7f7a', '#7b6a58', '#8a9aa3', '#a88a6c', '#5f6f6a' ] } ],
	// Lake Bled: villas and farmhouses in white and cream plaster with brown shutters, wide roofs of red and brown tile, wooded hills straight up behind.
	[ 'bled', 'alps', { even: 30, typical: 7.5, houses: 7.5, house: [ 'house_stucco', 'shuttered', 'house_stucco', 'chalet' ], low: [ 'house_stucco', 'shuttered', 'stucco_apartments', 'shuttered' ], shop: [ 'shuttered', 'stucco_apartments' ], mid: [ 'stucco_apartments', 'shuttered', 'tower_white' ], eaves: 0.8,
		paint: { ...REGIONS.central.paint, '*': [ '#f4f0e6', '#efe6d0', '#f1ead9', '#ead9b4', '#f3eee4', '#e6d2a6', '#e9e4da', '#efdcb8' ] }, accents: [ '#5a3e2a', '#6b4a32', '#4f5f48', '#7a4a34', '#5a4636' ],
		roof: { house: [ 11, 'gabled', 0.8, [ '#9c5540', '#8a4a38', '#74493a', '#a8644a', '#5f4a42' ] ], low: [ 10, 'gabled', 0.75, [ '#9c5540', '#8a4a38', '#74493a', '#a8644a' ] ], mid: [ 6, 'gabled', 0.6, [ '#8a4a38', '#74493a', '#6a625c' ] ] } } ],
	// Český Krumlov: narrow plaster houses in ochre, rose, green and cream, stepped and swept gables, steep roofs of orange tile full of dormers; the Vltava bends right round it.
	[ 'krumlov', 'central', { bank: 1.6, even: 40, clearance: 4.5, typical: 10.5, houses: 8.5, low: [ 'shuttered', 'wien', 'stucco_apartments', 'wien', 'shuttered', 'stucco_apartments' ], mid: [ 'wien', 'stucco_apartments', 'shuttered' ], shop: [ 'wien', 'stucco_apartments', 'shuttered' ], house: [ 'house_stucco', 'shuttered', 'house_stucco' ], fronts: [ 'wien', 'stucco_apartments' ],
		roof: { house: [ 11, 'gabled', 1.05, [ '#b5613f', '#a9563a', '#c06c46', '#9c5038', '#b0593c' ] ], low: [ 11, 'gabled', 1.1, [ '#b5613f', '#a9563a', '#c06c46', '#9c5038', '#b86542' ] ], mid: [ 9, 'skirt', 1, [ '#b5613f', '#a9563a', '#9c5038' ] ] },
		paint: { ...REGIONS.central.paint, shuttered: [ '#ecd9a8', '#e3b780', '#d9a08a', '#eee6d3', '#c9cfae', '#e6c487', '#dfc9a4', '#d7b3a2' ], wien: [ '#efe3c6', '#e5c48b', '#dba993', '#c8d2b6', '#ede8dc', '#d9b26a', '#cfd6d2' ], stucco_apartments: [ '#f0e8d6', '#e8d2a2', '#dcb39a', '#e9dfc4', '#ccd3bb' ], house_stucco: [ '#f1ead9', '#ead6a9', '#e2c0a4', '#dfe0cd' ] }, accents: [ '#6b4a34', '#4f5d4c', '#7d3f33', '#5b4a3e', '#6f7a72' ] } ],
	// Heidelberg: plaster in cream, ochre and rose with red sandstone round the windows, shutters, steep roofs of old red tile and slate, a few timbered; the Neckar's low quays.
	[ 'heidelberg', 'strasbourg', { bank: 2.2, even: 40, typical: 13, houses: 10, low: [ 'shuttered', 'wien', 'shuttered', 'stucco_apartments', 'shuttered', 'wien', 'fachwerk' ], mid: [ 'wien', 'shuttered', 'stucco_apartments', 'wien' ], shop: [ 'shuttered', 'wien', 'stucco_apartments' ], house: [ 'shuttered', 'house_stucco', 'shuttered' ], fronts: [ 'wien', 'shuttered' ],
		roof: { house: [ 10, 'gabled', 1, [ '#8a4f3c', '#9a5a44', '#7c4636', '#a0614a' ] ], low: [ 10, 'skirt', 1.1, [ '#8a4f3c', '#9a5a44', '#7c4636', '#a0614a', '#4a4e55' ] ], mid: [ 8, 'skirt', 1, [ '#8a4f3c', '#7c4636', ...SLATE ] ] },
		paint: { ...REGIONS.central.paint, fachwerk: [ '#f4efe4', '#f1e8d2', '#ecd9a8', '#e8c6a0' ], shuttered: [ '#efe3c8', '#e6cf9f', '#dcb894', '#f1eadb', '#d9a58a', '#e9d8b4', '#c9a07e', '#e3dccd', '#b85a44', '#dfc6a8' ], wien: [ '#ecdcb8', '#e2c08e', '#d8a78c', '#efe8da', '#cf9478', '#e5d3b0', '#d5c9b5' ] }, accents: [ '#4c6350', '#6f7f88', '#8a4a3a', '#5a6b5c', '#7b8a80', '#a65a48' ] } ],
	// Trier: plaster in pink, ochre, cream and white with sandstone round the windows, steep roofs of dark Moselle slate, a few timbered; flat, with the Moselle past the old town.
	[ 'trier', 'strasbourg', { bank: 2.2, even: 40, typical: 13.5, houses: 10, attics: true, gables: { shuttered: [ 11, 1.2, true ] }, low: [ 'shuttered', 'wien', 'stucco_apartments', 'shuttered', 'wien', 'shuttered', 'fachwerk' ], mid: [ 'wien', 'stucco_apartments', 'shuttered', 'wien' ], shop: [ 'wien', 'stucco_apartments', 'shuttered' ], house: [ 'shuttered', 'house_stucco', 'shuttered' ], fronts: [ 'wien', 'stucco_apartments' ],
		roof: { house: [ 11, 'gabled', 1.05, [ ...SLATE, '#7c4a3c' ] ], low: [ 11, 'skirt', 1.15, [ ...SLATE, '#4a4e55' ] ], mid: [ 9, 'skirt', 1, [ ...SLATE ] ] },
		paint: { ...REGIONS.central.paint, fachwerk: [ '#f4efe4', '#f1e8d2', '#ecd9a8' ], shuttered: [ '#efe3c8', '#e8cf98', '#dfa998', '#f1eadb', '#d5907c', '#e9d8b4', '#c96f5c', '#e3dccd', '#f0d5c4' ], wien: [ '#efe6d0', '#e6c58c', '#dca595', '#f2eee4', '#c98272', '#e8d6b2' ], stucco_apartments: [ '#f1e9d8', '#e9cf9e', '#e0b4a0', '#eee8da', '#d8c3a0' ] }, accents: [ '#8a4a3a', '#5a5048', '#4c6350', '#7a3f34', '#6f7a72' ] } ],
	[ 'colmar', 'rothenburg', { ramparts: undefined, canals: true, bank: 2.2, even: 40, typical: 12, houses: 11, house: [ 'fachwerk', 'shuttered', 'fachwerk' ], low: [ 'fachwerk', 'fachwerk', 'shuttered', 'fachwerk', 'shuttered' ], shop: [ 'fachwerk', 'fachwerk', 'shuttered' ], mid: [ 'fachwerk', 'shuttered', 'wien' ],
		paint: { ...REGIONS.central.paint, fachwerk: [ '#f1c55a', '#e8a94a', '#7fb0a8', '#e39a84', '#f3e6c4', '#6f9dba', '#d9775c', '#f4d98c', '#b9cf9c', '#efe4d2', '#e9b878', '#cf8f8f' ], shuttered: [ '#f0d08a', '#e7b48a', '#e9a694', '#c9d8cf', '#f3e8d0', '#9fbfc9', '#efc46e', '#d98f78' ], wien: [ '#efe0c0', '#e6c594', '#dcae94', '#e9d8ae' ] } } ],
	[ 'siena', 'italy', { ramparts: { high: 8, stone: 0xa86a50 }, even: 60, typical: 15, low: [ 'roma', 'roma_grand', 'roma', 'roma', 'roma_grand' ], mid: [ 'roma_grand', 'roma', 'roma_grand' ], brick: [ 'roma', 'roma_grand' ], shop: [ 'roma', 'roma_grand' ], accents: [ '#4f6048', '#5a4638', '#59694f', '#4c5f50', '#6b5040' ],
		paint: { ...REGIONS.italy.paint, roma: [ '#b9795a', '#b06a4c', '#cfa577', '#bd8060', '#d3ae7e', '#a9674a', '#c48a68' ], roma_grand: [ '#b67656', '#c99a72', '#ab6c4e', '#cda67c' ], stucco_apartments: [ '#d2a878', '#c08a62' ], brick_red: [ '#a4674a', '#ab6f50', '#98593f', '#b07a5a' ] } } ],
	// Turin: straight streets of tall plain palaces in cream, grey rose and a mild ochre, grey-green shutters and iron balconies, quay walls along the Po.
	[ 'turin', 'italy', { bank: 5.5, even: 60, clearance: 8, typical: 21, short: true, low: [ 'roma_grand', 'roma', 'roma_grand', 'stucco_apartments' ], mid: [ 'roma_grand', 'roma', 'roma_grand', 'haussmann' ], shop: [ 'roma_grand', 'roma' ], accents: [ '#6d7a6c', '#7d7f78', '#5f6f5e', '#8a8678', '#6b6a5e', '#54655a' ],
		paint: { ...REGIONS.italy.paint, roma: [ '#e6d3ae', '#e0c79a', '#dcc3a8', '#e9dcc0', '#d8b48c', '#dfcfb8', '#e4c39a' ], roma_grand: [ '#e8dbc0', '#dfcba6', '#d9bfa4', '#e6d2ae', '#ddd2bf', '#e2c08e' ], stucco_apartments: [ '#e4d6bb', '#d9c4a4', '#dccdb8' ], haussmann: [ '#ded0b6', '#d9c9ac', '#e2d6c0' ] } } ],
	// Sofia: plastered houses from round 1900 in cream, ochre and pale pink, grey stone ministries, and slabs of flats further out.
	[ 'sofia', 'east', { inTown: true, even: 60, typical: 16, short: true, low: [ 'wien', 'stucco_apartments', 'wien', 'haussmann', 'wien' ], mid: [ 'wien', 'slabs', 'haussmann', 'stucco_apartments', 'slabs' ], shop: [ 'wien', 'shopfront', 'haussmann' ], stone: [ 'haussmann', 'wien' ],
		paint: { ...REGIONS.east.paint, wien: [ '#ecd9ae', '#e6c98e', '#ead6c0', '#dfc3a4', '#efe5cf', '#d8cdb6', '#e3c9b4', '#d9dcc8' ], haussmann: [ '#dcd2bf', '#d3c9b6', '#e2d9c6' ], stucco_apartments: [ '#e6d6b4', '#dcc8a4', '#d9d2c4', '#e8dcc0' ], slabs: [ '#d6cfc2', '#cfc7b8', '#dccfb4', '#d9c8b0' ] } } ],
	// Bucharest: the plaster palaces of its Paris years in cream and grey, balconies and tin roofs, and the pale slabs of the boulevards after them.
	[ 'bucharest', 'east', { inTown: true, square: 1600, even: 60, typical: 17, short: true, low: [ 'wien', 'haussmann', 'wien', 'stucco_apartments', 'wien' ], mid: [ 'slabs', 'wien', 'haussmann', 'slabs', 'stucco_apartments' ], shop: [ 'wien', 'haussmann', 'shopfront' ], stone: [ 'haussmann', 'wien' ],
		paint: { ...REGIONS.east.paint, wien: [ '#e9dfc8', '#dccfb2', '#e3d3ae', '#d6cdbc', '#e8d6b8', '#d9c4a8', '#efe6d3' ], haussmann: [ '#e0d6c2', '#d8ccb4', '#e6dcc6', '#d3c8b6' ], stucco_apartments: [ '#e2d8c4', '#d9cbb0', '#d2ccc0', '#e6d2b0' ], slabs: [ '#d9d2c4', '#cfc8ba', '#dcd0b8', '#d2cec4' ] } } ],
	// The villages of the plain west of Bucharest (Bolintin-Deal): one floor of cream, white or grey plaster under a hipped roof of rust-red or brown tin, in a garden behind its fence; a few plain blocks by the main road.
	[ 'romanianplain', 'east', { inTown: true, cottages: true, fenced: true, wired: 38, schools: 4.8, even: 80, typical: 4.6, broad: 1.35, houses: 4.4, eaves: 0.7, chimneys: 1, towers: [ 'slabs' ], mid: [ 'stucco_apartments', 'slabs' ], low: [ 'house_stucco', 'stucco_apartments', 'house_stucco' ], shop: [ 'shopfront', 'house_stucco' ], house: [ 'house_stucco' ], stone: [ 'pale' ], fronts: [], also: [ 'house_stucco' ],
		paint: { house_stucco: [ '#f1ead9', '#f5f2ea', '#e9dcbf', '#dcd8ce', '#f0e2c4', '#e6d3b0', '#cfd6cf', '#efe9de', '#e8cfae' ], pale: [ '#f1ede2', '#e6dfce', '#eae0c8', '#d9d6cd' ], stucco_apartments: [ '#e9dfc8', '#e6d2ae', '#ddd8cb', '#ecdcc0' ], slabs: [ '#d9d2c4', '#dcd0b8' ], '*': [ '#efe8d8', '#e6dcc6', '#ddd8cb' ] }, accents: [ '#5a3524', '#6b4630', '#7a3a2c', '#e9e6de', '#3f5a48', '#4a4f55', '#8a5a34' ],
		roof: { house: [ 10, 'hipped', 0.62, [ '#a4543f', '#7d6a5c', '#6d4038', '#7e4538', '#a4543f', '#5f4438', '#8d4b3a', '#7d6a5c' ] ], low: [ 9, 'hipped', 0.5, [ '#a4543f', '#7d6a5c', '#6d4038', '#7e4538' ] ], mid: [ 8, 'skirt', 0.5, [ '#a5583c', '#96503c' ] ] } } ],
	// Bern: grey-green sandstone houses standing on arches over the sidewalk from one end of the old town to the other, brown tiles far out over the street.
	[ 'bern', 'central', { inTown: true, bank: 3, even: 60, clearance: 6, typical: 17, houses: 10, eaves: 1.25, low: [ 'lauben', 'lauben', 'lauben', 'shuttered', 'lauben' ], mid: [ 'wien', 'stucco_apartments', 'shuttered', 'slabs', 'glass_banded' ], shop: [ 'lauben' ], stone: [ 'lauben', 'haussmann' ],
		also: [ 'roma_trim', 'ldn_trim' ], fronts: [ 'wien', 'lauben' ], roof: { house: [ 10, 'gabled', 1.1, [ '#7f4d3c', '#74473a', '#8c5846', '#6a4438' ] ], low: [ 10, 'skirt', 1.15, [ '#7f4d3c', '#74473a', '#8c5846', '#6a4438', '#96604a' ] ], mid: [ 7, 'skirt', 0.9, [ '#74473a', '#7f4d3c', ...SLATE ] ] },
		paint: { ...REGIONS.central.paint, lauben: [ '#b9b7a2', '#c3bfa8', '#b3b19c', '#cbc5ad', '#aeb0a0', '#c9c2b0', '#bdb79e' ], shuttered: [ '#d9d2bc', '#c9c4ae', '#e3dcc8', '#d5c8ac' ], wien: [ '#d3ccb6', '#c5c0aa', '#ddd2b8', '#cfc7b4' ] } } ],
	// Zürich: plaster houses in cream, white, grey blue and rose with green or grey shutters under wide brown tile roofs, sandstone banks along the Bahnhofstrasse.
	[ 'zurich', 'central', { inTown: true, bank: 1.8, even: 50, lows: 0.3, clearance: 3.5, typical: 17, houses: 11, eaves: 1.0, low: [ 'shuttered', 'shuttered', 'stucco_apartments', 'shuttered', 'wien' ], mid: [ 'wien', 'shuttered', 'stucco_apartments', 'haussmann', 'slabs' ], shop: [ 'shuttered', 'wien', 'shuttered' ], stone: [ 'haussmann', 'wien' ],
		roof: { house: [ 9, 'gabled', 1.1, [ '#6e4a3a', '#7a5241', '#614335', '#845a47' ] ], low: [ 9, 'skirt', 1.1, [ '#6e4a3a', '#7a5241', '#614335', '#845a47', '#74503f' ] ], mid: [ 7, 'skirt', 0.9, [ '#6e4a3a', '#614335', ...SLATE ] ] },
		paint: { ...REGIONS.central.paint, shuttered: [ '#efe9da', '#f3f0e6', '#d6d9d2', '#e3cfc0', '#cdd5d8', '#e8dcc0', '#e9e4d6', '#d8c3b4' ], wien: [ '#e6dfcd', '#d8d0bd', '#ece6d8', '#d3cdbf', '#dcc9b4' ], '*': [ '#efe9da', '#e6dcc6', '#f1ede2', '#d5d3c6', '#e2cdbc', '#cfd5d3' ] } } ],
	// Geneva: grey-green and cream fronts six storeys high with grey shutters in the old town on its hill, white and cream hotels with slate mansards along the lake, quays of pale stone.
	[ 'geneva', 'central', { inTown: true, bank: 2, even: 60, lows: 0.3, clearance: 3.5, typical: 20, houses: 15, eaves: 0.8, low: [ 'shuttered', 'haussmann', 'shuttered', 'wien', 'shuttered', 'shuttered' ], mid: [ 'haussmann', 'wien', 'shuttered', 'haussmann', 'stucco_apartments', 'slabs' ], shop: [ 'shuttered', 'haussmann', 'wien', 'shuttered' ], stone: [ 'haussmann', 'wien' ],
		roof: { house: [ 9, 'gabled', 1.0, [ '#6e4a3a', '#7a5241', '#614335', '#74503f' ] ], low: [ 9, 'skirt', 1.0, [ '#6e4a3a', '#7a5241', '#614335', ...SLATE ] ], mid: [ 7, 'skirt', 0.9, [ ...SLATE, '#614335' ] ] },
		paint: { ...REGIONS.france.paint, shuttered: [ '#d8d3c0', '#e6e0d0', '#cfcbb9', '#e3d5bb', '#efeade', '#c9c6b4', '#dccdb2' ], haussmann: [ '#e6dfcf', '#ddd5c3', '#efeade', '#d3ccba' ], wien: [ '#e9e2d1', '#dad3c1', '#f0ebdf', '#d5cbb6' ], '*': [ '#e6e0d0', '#ddd5c3', '#efeade', '#d3ccba', '#e3d5bb' ] }, accents: [ '#6c7a78', '#8b9490', '#4d5f58', '#7c3530', '#5b6a72', '#e6e3da' ] } ],
	// Gdańsk: the tall narrow merchants' houses of a Hanseatic port, a gable each, painted in faded pinks, greens and ochres between bare brick; steep red tiles.
	[ 'gdansk', 'central', { inTown: true, bank: 1.8, even: 60, lows: 0.3, clearance: 3.5, typical: 15, houses: 13, gables: { gracht: [ 6, 1.1, true ] }, low: [ 'gracht', 'gracht', 'gracht', 'brick_red', 'gracht', 'stucco_apartments' ], mid: [ 'gracht', 'gracht', 'wien', 'gracht', 'slabs' ], shop: [ 'gracht', 'gracht', 'wien' ], brick: [ 'brick_red', 'gracht' ],
		paint: { ...REGIONS.central.paint, gracht: [ '#d9b58c', '#c98f74', '#b9c0a2', '#e6d3ac', '#a9614c', '#cfa6a0', '#9fb0ac', '#dcc07f', '#efe6d2', '#b87a5c', '#c7b9c4', '#8f9f86' ], wien: [ '#e0c79c', '#d3a88c', '#cfd0b8', '#e8dcc2', '#c58f78' ], stucco_apartments: [ '#e0cba4', '#d2b09a', '#c9cdb8', '#e9dfc9' ], brick_red: [ '#9c5140', '#a85b48', '#8f4a3b' ] } } ],
	// Zagreb: the lower town's plaster fronts of Austria's last years in butter yellow, cream, rose and pale green, low houses with tall tile roofs on the two hills.
	[ 'zagreb', 'central', { inTown: true, even: 60, typical: 16, houses: 9, low: [ 'wien', 'shuttered', 'wien', 'stucco_apartments', 'wien' ], mid: [ 'wien', 'stucco_apartments', 'wien', 'slabs', 'glass_banded' ], shop: [ 'wien', 'shopfront', 'wien' ], stone: [ 'wien', 'haussmann' ],
		roof: { house: [ 10, 'gabled', 1, [ '#a4553c', '#95492f', '#b0644a', '#8a4631' ] ], low: [ 10, 'skirt', 1, [ '#a4553c', '#95492f', '#b0644a', '#8a4631', '#9c5a44' ] ], mid: [ 7, 'skirt', 0.9, [ '#95492f', '#a4553c', '#8a4631', ...SLATE ] ] },
		paint: { ...REGIONS.central.paint, wien: [ '#ecd29a', '#e6c47e', '#efe3c6', '#e3c0a4', '#d5d9bf', '#e9d9b4', '#d9b48a', '#f0ead8', '#d8c4b4' ], shuttered: [ '#eeddb0', '#e6cfa0', '#f0e8d4', '#e3c8ac' ], stucco_apartments: [ '#e6d6b0', '#dcc8a0', '#e8dcc4', '#d9d0c0' ] } } ],
	// Naples: tall tenements in Pompeii's red, ochre and faded pink, a balcony and shutters to every window, washing over dark lava streets.
	[ 'naples', 'italy', { typical: 21, short: true, mid: [ 'roma_grand', 'roma', 'roma_grand', 'tower_white', 'roma_grand', 'stucco_apartments' ], low: [ 'roma', 'roma_grand', 'roma', 'roma', 'roma_grand' ], paint: { ...REGIONS.italy.paint, roma: [ '#c9694f', '#e0b26a', '#d98f6c', '#e9cf9a', '#b8553f', '#e6c9a0', '#dba58a', '#d9b98c', '#c98a58', '#ead9b8' ], roma_grand: [ '#d9785a', '#e6c07a', '#e3cba0', '#c4604a', '#dfae84', '#ead9bd', '#cf9a72', '#e2bfa8' ], stucco_apartments: [ '#e6c79a', '#d99a78', '#ead6b0', '#dcb48c' ], tower_white: [ '#efe3cc', '#e6cfae', '#ecdcc4', '#dcc0a4' ] } } ],
	// Dresden: the Neumarkt's pastel baroque houses put up again, pale sandstone, and the plain slabs of the years between.
	[ 'dresden', 'central', { bank: 4, even: 60, clearance: 9, typical: 19, low: [ 'wien', 'stucco_apartments', 'wien', 'wien', 'stucco_apartments' ], paint: { ...REGIONS.central.paint, wien: [ '#ecd9a6', '#f0e6d0', '#d9dcc6', '#e9c9a8', '#efe2c0', '#dfe2dd', '#e6d3b4', '#e4bfa6', '#f1ecdf', '#d3b98c' ], stucco_apartments: [ '#efe8d8', '#e2d6bd', '#dcd9cf', '#e8d6ae' ] } } ],
	// Frankfurt: plain plastered houses of the fifties and sandstone from before, in cream, grey and pale red, with the banks' glass rising straight out of them.
	[ 'frankfurt', 'central', { inTown: true, bank: 5, even: 60, clearance: 8, typical: 20, mid: [ 'wien', 'stucco_apartments', 'wien', 'glass_banded', 'stucco_apartments' ], low: [ 'wien', 'stucco_apartments', 'wien', 'stucco_apartments' ], shop: [ 'wien', 'shopfront', 'wien' ],
		paint: { ...REGIONS.central.paint, wien: [ '#ece3cf', '#e2cdaa', '#d9b8a0', '#e9e4da', '#d6d3c8', '#c98f78', '#efe6cf', '#cfc4b0', '#e3c69a' ], stucco_apartments: [ '#e6e0d3', '#d8d4ca', '#e2d3b8', '#cfcdc6', '#dcc3ae' ] } } ],
	// Tallinn: low merchants' houses in every pale colour under steep red tiles inside the old walls, timber and stone beyond.
	[ 'tallinn', 'central', { ramparts: { high: 7.5, stone: 0xb6ac98, roof: 0xa4573d }, inTown: true, houses: 11, even: 60, clearance: 5, typical: 15, mid: [ 'wien', 'wien', 'stucco_apartments', 'wien', 'glass_banded' ], low: [ 'wien', 'wien', 'wien', 'stucco_apartments' ], shop: [ 'wien' ],
		paint: { ...REGIONS.central.paint, wien: [ '#efe6c8', '#e9cf8e', '#d9e0d4', '#e6bfa6', '#f0ece0', '#c9d6d8', '#e3b48a', '#dcd8c8', '#cfdcc4', '#ead9b0' ], stucco_apartments: [ '#e9ddc2', '#dcd5c6', '#d6dcd8' ] } } ],
	// Riga: Jugendstil blocks five and six floors high in cream, grey-green, ochre and rose round an old town of merchants' houses under red tiles.
	[ 'riga', 'central', { inTown: true, bank: 3, even: 60, clearance: 8, typical: 19, mid: [ 'wien', 'wien', 'stucco_apartments', 'wien' ], low: [ 'wien', 'wien', 'stucco_apartments', 'wien', 'wien' ], shop: [ 'wien' ],
		paint: { ...REGIONS.central.paint, wien: [ '#e9dcbc', '#d9c49a', '#cdd3c4', '#e2b99a', '#efe7d6', '#c9ccca', '#dba98c', '#e6cf9c', '#d6d0c0', '#c4b7a0', '#e8d9c4' ], stucco_apartments: [ '#e6d8b8', '#d8cfbd', '#cfd4cb', '#ddb999' ] } } ],
	// Helsinki: Engel's empire fronts in cream and yellow, grey granite Jugend beside them. Oslo: plastered town houses in ochre, rose and stone, glass along the fjord.
	[ 'helsinki', 'nordic', { bank: 2, even: 60, clearance: 5, typical: 20, mid: [ 'wien', 'wien', 'stucco_apartments', 'wien', 'glass_banded' ], low: [ 'wien', 'wien', 'stucco_apartments', 'wien' ], shop: [ 'wien' ],
		paint: { ...REGIONS.nordic.paint, wien: [ '#efe0b4', '#ead08e', '#e6e0cf', '#dfc9a0', '#d8d2c4', '#f0e8d2', '#e3b98c', '#cfc6b6' ], stucco_apartments: [ '#e9ddc2', '#dcd5c6', '#e5cf9f' ] } } ],
	[ 'oslo', 'nordic', { bank: 2, even: 60, clearance: 5, typical: 17, mid: [ 'wien', 'wien', 'brick_red', 'wien', 'glass_banded' ], low: [ 'wien', 'wien', 'stucco_apartments', 'wien', 'brick_red' ], shop: [ 'wien' ],
		paint: { ...REGIONS.nordic.paint, wien: [ '#e4c28c', '#d9a07c', '#e9dcc0', '#cfae86', '#dcd6c8', '#e8cda2', '#c98e70', '#d5cbb4' ], brick_red: [ '#9c5540', '#a8644c', '#8a4a3a' ] } } ],
	// Reykjavik, and the rest of Iceland's towns: low houses clad in corrugated iron, white and red and blue and yellow, painted iron roofs over them; plain rendered blocks of the thirties.
	[ 'reykjavik', 'nordic', { bank: 1, even: 60, typical: 9, mid: [ 'stucco_apartments', 'stucco_apartments', 'concrete_office', 'glass_banded' ], low: [ 'stucco_apartments', 'house_timber', 'stucco_apartments', 'house_timber', 'stucco_apartments' ], shop: [ 'house_timber', 'stucco_apartments', 'shopfront' ], house: [ 'house_timber', 'house_timber', 'house_stucco' ],
		paint: { ...REGIONS.nordic.paint, house_timber: [ '#f1efe8', '#a8443a', '#4d7396', '#e6c766', '#f1efe8', '#7fa08a', '#dfe3e2', '#5b6f7c', '#c9d2d4', '#8b3a30' ], stucco_apartments: [ '#eeece4', '#dcd9cf', '#f2efe6', '#d3d6d4', '#e9dfc6', '#c9cdca' ], house_stucco: [ '#f1efe8', '#e2dfd4', '#d6dad8', '#eadfc2' ] },
		roof: { ...REGIONS.nordic.roof, house: [ 10, 'gabled', 0.8, [ '#a5382f', '#8f342c', '#3f6b52', '#3d5a78', '#44494c', '#b9bcb9', '#7c332c' ] ], low: [ 9, 'gabled', 0.6, [ '#a5382f', '#44494c', '#3f6b52', '#3d5a78', '#6b6f70' ] ] } } ],
	// Valparaiso, its hills over the port: houses of corrugated iron on timber, each its own colour, under flat-pitched iron roofs, stepped up one over the other; plastered
	// merchants' blocks down on the flat. And the painted iron and shingle houses of Chile's south, steep-roofed for the rain (Chiloe, Puerto Montt, Punta Arenas).
	[ 'valparaiso', 'plata', { typical: 7, towers: [ 'latin_flats', 'tower_white', 'latin_flats' ], mid: [ 'casona', 'latin_flats', 'conventillo', 'latin_flats' ], low: [ 'conventillo', 'conventillo', 'casona', 'conventillo' ], shop: [ 'casona', 'conventillo' ], house: [ 'conventillo', 'conventillo', 'house_stucco', 'conventillo' ],
		paint: { conventillo: PORT_TIN, casona: [ '#e8d6b0', '#d9a878', '#c9b48e', '#e6dfd0', '#b9c4bc', '#d8b46a', '#c98a72' ], latin_flats: [ '#e6dfd0', '#d8cbb4', '#cfd4d0', '#e3c9a6', '#d9b9a4' ], house_stucco: [ '#ead9b4', '#d99a78', '#a9c2c4', '#e6c25e', '#c7d2b4', '#efe9dc' ], '*': [ '#e8d6b0', '#d9b48e', '#cfd6d2', '#e9dcc2', '#c9d3bc' ] },
		roof: { house: [ 7, 'gabled', 0.3, PORT_ROOFS ], low: [ 9, 'gabled', 0.25, PORT_ROOFS ] }, also: [ 'americas_trim' ], fronts: [ 'casona', 'conventillo', 'latin_flats' ], ownPaint: true } ],
	[ 'chilesouth', 'plata', { typical: 6, towers: [ 'concrete_office', 'latin_flats' ], mid: [ 'latin_flats', 'concrete_office', 'conventillo' ], low: [ 'house_timber', 'conventillo', 'house_timber' ], shop: [ 'conventillo', 'house_timber' ], house: [ 'house_timber', 'conventillo', 'house_timber' ],
		paint: { conventillo: PORT_TIN, house_timber: PORT_TIN, latin_flats: [ '#e6dfd0', '#d8cbb4', '#cfd4d0', '#d9b9a4' ], '*': [ '#e8d6b0', '#cfd6d2', '#d9b48e', '#e9e4d8' ] },
		roof: { house: [ 9, 'gabled', 0.7, [ '#8f342c', '#5f7f86', '#9aa3a6', '#3f6b52', '#7d6a5c', '#a4543f' ] ], low: [ 9, 'gabled', 0.55, [ '#8f342c', '#9aa3a6', '#5f7f86', '#3f6b52' ] ] }, also: [ 'americas_trim' ], fronts: [ 'conventillo' ], ownPaint: true } ],
	// Moscow: wide streets of heavy cream and brick-red blocks. St Petersburg: long level fronts in yellow, rose and sea green, granite along every river.
	[ 'moscow', 'east', { square: 1500, bank: 4, even: 60, clearance: 8, towers: [ 'slabs', 'glass_fins', 'slabs', 'glass_blue', 'tower_white' ], mid: [ 'wien', 'slabs', 'wien', 'wien', 'glass_banded' ], low: [ 'wien', 'wien', 'stucco_apartments', 'wien' ], typical: 19, paint: { ...REGIONS.east.paint, wien: [ '#e6cf9e', '#e9dcbc', '#d9b27e', '#dcc3a4', '#efe6d0', '#cfae8a', '#d8d2c0', '#c9d0c0', '#b98a70' ] } } ],
	[ 'petersburg', 'east', { square: 1500, bank: 2.6, even: 60, clearance: 4, hump: 0.5, footway: 2.2, towers: [ 'slabs', 'slabs', 'glass_fins' ], mid: [ 'wien', 'wien', 'wien', 'wien', 'slabs' ], low: [ 'wien', 'wien', 'wien', 'wien', 'stucco_apartments' ], shop: [ 'wien' ], typical: 18, paint: { ...REGIONS.east.paint, wien: [ '#e6c47a', '#e0b06a', '#d9a890', '#c9d3c0', '#a9c4b6', '#efe2c0', '#dcb68e', '#e9d3a6', '#c98a78', '#d6d9d0' ] } } ],
] ) REGIONS[ name ] = { ...REGIONS[ like ], ...own };

// Where the free height map is a radar's from orbit, roofs and all (elsewhere it's measured on the ground): the towns there are
// brought down to their streets (town-ground.js).
for ( const name of [ 'turkey', 'desert', 'africa', 'india', 'tropics', 'china', 'korea', 'japan', 'latin', 'plata', 'austral', 'iberia', 'med', 'aegean' ] ) REGIONS[ name ].roofs = true;
// So are these, in place of their own `even`: each one's streets were measured both ways, and came out smoother. (Those that aren't here
// came out no better, or worse: Shanghai, Jakarta, Kyoto, Prague, Siena, Valletta.)
for ( const name of [ 'mumbai', 'sanaa', 'rome', 'milan', 'turin', 'bologna', 'verona', 'pisa', 'valencia', 'seville', 'granada', 'segovia', 'porto', 'marseille', 'avignon', 'zagreb', 'sofia', 'bucharest', 'moscow',
	'petersburg', 'krakow', 'warsaw', 'riga', 'tallinn', 'helsinki', 'stockholm', 'oslo', 'berlin', 'dresden', 'frankfurt', 'nuremberg', 'munich', 'cologne', 'hamburg', 'trier', 'strasbourg', 'vienna', 'zurich', 'geneva', 'lucerne',
	'brussels', 'antwerp', 'rotterdam', 'edinburgh', 'dublin', 'liverpool', 'york', 'oxford' ] ) REGIONS[ name ].roofs = true;

// Flat cities by the sea with towers all over: the lowest parts of a wide stretch round each spot, and the hills over them as they came.
for ( const name of [ 'seoul', 'tokyo', 'hongkong', 'dubai', 'buenosaires', 'melbourne', 'sydney', 'capetown' ] ) Object.assign( REGIONS[ name ], { even: 200, lows: 0.12, smooth: 12, hills: [ 45, 75 ] } );

// Every style a part's buildings can come out as: what walls.js loads for it.
export function regionStyles( name ) {

	const r = REGIONS[ name ];
	if ( ! r ) return [];
	const all = new Set( [ 'civic', 'industrial', 'shed', 'metal_panel', 'concrete_office' ] );
	for ( const key of [ 'offices', 'towers', 'mid', 'low', 'shop', 'house', 'brick', 'stone', 'glass' ] ) for ( const style of r[ key ] ) all.add( style );
	for ( const style of r.also ?? [] ) all.add( style );
	for ( const style of r.without ?? [] ) all.delete( style );
	if ( Object.values( r.roof ).some( roof => roof[ 1 ] === 'mansard' ) ) all.add( 'mansard' );
	return [ ...all ];

}

// Cities that aren't like the country round them: [ latitude, longitude, km ].
const CITIES = [
	...AMERICAN_CITIES,
	...NORTHERN_CITIES,
	// (Manhattan, and what faces it across the East River.)
	[ 'nyc', [ [ 40.755, - 73.975, 5.4 ], [ 40.71, - 74.005, 3.4 ], [ 40.8, - 73.955, 3 ], [ 40.832, - 73.945, 2.4 ], [ 40.858, - 73.932, 2 ] ] ],
	// (Toronto's old city, from High Park to the Beaches and up past Casa Loma. Rio, with Barra. Mexico City inside its outer ring. Buenos Aires inside General Paz.)
	[ 'toronto', [ [ 43.662, - 79.385, 9 ] ] ],
	[ 'rio', [ [ - 22.945, - 43.215, 16 ], [ - 23.0, - 43.36, 9 ] ] ],
	[ 'mexico', [ [ 19.4, - 99.17, 17 ] ] ],
	[ 'buenosaires', [ [ - 34.603, - 58.43, 12 ] ] ],
	[ 'saopaulo', [ [ - 23.565, - 46.655, 13 ] ] ],
	// (Valparaiso itself, not Viña's towers along the beach.)
	[ 'valparaiso', [ [ - 33.05, - 71.625, 5.2 ] ] ],
	// (Chicago to its edge, along the lake from Evanston to the South Side. Los Angeles from the river to the sea. Las Vegas and its suburbs.)
	[ 'chicago', [ [ 41.88, - 87.69, 18 ] ] ],
	[ 'losangeles', [ [ 34.05, - 118.355, 18 ] ] ],
	[ 'vegas', [ [ 36.13, - 115.17, 22 ] ] ],
	[ 'brickcity', [ [ 39.95, - 75.165, 9 ], [ 39.29, - 76.612, 7 ], [ 40.44, - 79.99, 5 ], [ 38.63, - 90.2, 6 ], [ 39.105, - 84.51, 5 ], [ 43.655, - 79.385, 7 ], [ 45.51, - 73.57, 9 ], [ 46.813, - 71.21, 5 ],
		[ 42.332, - 83.047, 4 ], [ 43.04, - 87.91, 4 ], [ 42.886, - 78.875, 5 ], [ 41.823, - 71.413, 4 ], [ 40.73, - 74.05, 6 ], [ 41.5, - 81.69, 4 ], [ 37.54, - 77.44, 4 ], [ 44.98, - 93.27, 3 ] ] ],
	[ 'paris', [ [ 48.8605, 2.336, 7.2 ] ] ],
	[ 'sanfrancisco', [ [ 37.76, - 122.44, 8.2 ] ] ],
	[ 'london', [ [ 51.5, - 0.115, 17 ] ] ],
	[ 'sydney', [ [ - 33.87, 151.2, 15 ] ] ],
	[ 'capetown', [ [ - 33.95, 18.46, 17 ], [ - 34.11, 18.47, 6 ] ] ],
	[ 'melbourne', [ [ - 37.825, 144.975, 13 ] ] ],
	[ 'rome', [ [ 41.8975, 12.482, 9 ] ] ],
	[ 'amsterdam', [ [ 52.37, 4.895, 8 ] ] ],
	[ 'prague', [ [ 50.083, 14.425, 8 ] ] ],
	[ 'budapest', [ [ 47.5, 19.05, 8 ] ] ],
	[ 'vienna', [ [ 48.21, 16.37, 8 ] ] ],
	[ 'berlin', [ [ 52.517, 13.38, 11 ] ] ],
	[ 'florence', [ [ 43.771, 11.254, 4 ] ] ],
	[ 'milan', [ [ 45.466, 9.187, 8 ] ] ],
	[ 'venice', [ [ 45.437, 12.333, 3.5 ] ] ],
	[ 'cologne', [ [ 50.938, 6.958, 7 ] ] ],
	[ 'munich', [ [ 48.14, 11.575, 9 ] ] ],
	[ 'hamburg', [ [ 53.555, 9.99, 9 ] ] ],
	[ 'brussels', [ [ 50.848, 4.355, 8 ] ] ],
	[ 'copenhagen', [ [ 55.68, 12.58, 7 ] ] ],
	[ 'stockholm', [ [ 59.325, 18.07, 8 ] ] ],
	[ 'edinburgh', [ [ 55.95, - 3.195, 7 ] ] ],
	[ 'dublin', [ [ 53.347, - 6.262, 8 ] ] ],
	[ 'krakow', [ [ 50.06, 19.94, 7 ] ] ],
	[ 'warsaw', [ [ 52.235, 21.01, 9 ] ] ],
	[ 'porto', [ [ 41.147, - 8.615, 6 ] ] ],
	[ 'granada', [ [ 37.177, - 3.595, 6 ] ] ], [ 'segovia', [ [ 40.9490, - 4.1200, 5 ] ] ], [ 'toledo', [ [ 39.8590, - 4.0240, 5 ] ] ], [ 'avila', [ [ 40.6565, - 4.7000, 5 ] ] ], [ 'salamanca', [ [ 40.9640, - 5.6650, 5 ] ] ], [ 'sanaa', [ [ 15.3547, 44.2090, 3 ] ] ], [ 'lhasa', [ [ 29.6520, 91.1300, 7 ] ] ],
	[ 'seville', [ [ 37.385, - 5.99, 7 ] ] ],
	[ 'valencia', [ [ 39.468, - 0.37, 7 ] ] ],
	[ 'liverpool', [ [ 53.405, - 2.98, 7 ] ] ],
	[ 'york', [ [ 53.960, - 1.082, 5 ] ] ],
	[ 'bath', [ [ 51.384, - 2.361, 5 ] ] ],
	[ 'oxford', [ [ 51.753, - 1.255, 4 ], [ 52.205, 0.12, 4 ] ] ],
	[ 'pisa', [ [ 43.717, 10.4, 4 ] ] ],
	[ 'verona', [ [ 45.4405, 10.995, 5 ] ] ],
	[ 'bologna', [ [ 44.494, 11.344, 5.5 ] ] ],
	[ 'bucharest', [ [ 44.440, 26.095, 10 ] ] ],
	[ 'romanianplain', [ [ 44.4530, 25.8000, 9 ] ] ],
	[ 'sofia', [ [ 42.697, 23.325, 8 ] ] ],
	[ 'zagreb', [ [ 45.810, 15.975, 9 ] ] ],
	[ 'bern', [ [ 46.9480, 7.4470, 6 ] ] ],
	[ 'zurich', [ [ 47.3720, 8.5410, 7 ] ] ],
	[ 'geneva', [ [ 46.2040, 6.1500, 6 ] ] ],
	[ 'gdansk', [ [ 54.3520, 18.6500, 7 ] ] ],
	[ 'turin', [ [ 45.070, 7.690, 9 ] ] ],
	[ 'siena', [ [ 43.3185, 11.331, 4 ] ] ],
	[ 'carcassonne', [ [ 43.2085, 2.358, 4 ] ] ], [ 'avignon', [ [ 43.9495, 4.808, 5 ] ] ], [ 'rothenburg', [ [ 49.3775, 10.179, 4 ] ] ], [ 'valletta', [ [ 35.8965, 14.511, 3.4 ] ] ],
	[ 'mostar', [ [ 43.341, 17.812, 5 ] ] ],
	[ 'matera', [ [ 40.666, 16.61, 3 ] ] ],
	[ 'meteora', [ [ 39.716, 21.632, 5 ] ] ],
	[ 'kotor', [ [ 42.425, 18.771, 4 ], [ 42.4868, 18.695, 3 ] ] ],
	[ 'salzburg', [ [ 47.8, 13.045, 6 ] ] ],
	[ 'lucerne', [ [ 47.052, 8.308, 5 ] ] ],
	[ 'naples', [ [ 40.85, 14.26, 11 ] ] ],
	[ 'dresden', [ [ 51.052, 13.74, 8 ] ] ],
	[ 'tallinn', [ [ 59.4375, 24.745, 5 ] ] ],
	[ 'riga', [ [ 56.9500, 24.1100, 8 ] ] ],
	[ 'strasbourg', [ [ 48.5820, 7.7480, 6 ] ] ], [ 'heidelberg', [ [ 49.4110, 8.7050, 6 ] ] ], [ 'trier', [ [ 49.7550, 6.6420, 5 ] ] ], [ 'krumlov', [ [ 48.8110, 14.3150, 4 ] ] ], [ 'nuremberg', [ [ 49.4530, 11.0770, 5 ] ] ], [ 'bled', [ [ 46.3665, 14.0980, 5 ] ] ], [ 'liguria', [ [ 44.1180, 9.7080, 5 ] ] ],
	[ 'colmar', [ [ 48.0765, 7.3580, 4 ] ] ], [ 'hallstatt', [ [ 47.5626, 13.6493, 4 ] ] ], [ 'lyon', [ [ 45.7600, 4.8350, 9 ] ] ], [ 'marseille', [ [ 43.2960, 5.3850, 9 ] ] ],
	[ 'frankfurt', [ [ 50.1120, 8.6720, 8 ] ] ],
	[ 'helsinki', [ [ 60.172, 24.94, 8 ] ] ],
	[ 'oslo', [ [ 59.915, 10.745, 8 ] ] ],
	[ 'reykjavik', [ [ 64.14, - 21.92, 9 ] ] ],
	[ 'flanders', [ [ 51.2085, 3.226, 2.4 ], [ 51.0535, 3.7225, 2 ] ] ],
	[ 'antwerp', [ [ 51.2140, 4.4100, 5 ] ] ],
	[ 'rotterdam', [ [ 51.9150, 4.4800, 7 ] ] ], [ 'amalfi', [ [ 40.6300, 14.5600, 13 ] ] ],
	[ 'dalmatia', [ [ 42.65, 18.095, 7 ], [ 43.508, 16.44, 6 ], [ 44.115, 15.225, 4 ] ] ],
	[ 'cyclades', [ [ 36.41, 25.42, 14 ], [ 37.445, 25.37, 12 ], [ 37.05, 25.4, 24 ], [ 36.72, 25.3, 14 ] ] ],
	[ 'moscow', [ [ 55.752, 37.62, 14 ] ] ],
	[ 'petersburg', [ [ 59.935, 30.32, 12 ] ] ],
	[ 'central', [ [ 47.375, 8.54, 9 ], [ 46.205, 6.145, 7 ], [ 46.948, 7.447, 6 ], [ 47.56, 7.59, 7 ], [ 47.8, 13.045, 6 ], [ 47.265, 11.395, 4 ] ] ],
	// (Hong Kong: the island's north side and Kowloon. Singapore, but for its north shore. Seoul inside its ring road. Dubai from the Creek to the Marina.)
	[ 'hongkong', [ [ 22.31, 114.17, 11 ] ] ],
	[ 'singapore', [ [ 1.3, 103.83, 14 ], [ 1.345, 103.93, 9 ], [ 1.34, 103.73, 9 ] ] ],
	[ 'seoul', [ [ 37.545, 126.99, 16 ] ] ],
	[ 'dubai', [ [ 25.22, 55.3, 13 ], [ 25.11, 55.17, 12 ] ] ],
	[ 'china', [ [ 22.32, 114.17, 28 ], [ 22.19, 113.55, 8 ] ] ],
	[ 'france', [ [ 50.848, 4.355, 9 ] ] ],
	[ 'vancouver', [ [ 49.27, - 123.08, 24 ] ] ],
	[ 'northwest', [ [ 49.2, - 123.0, 60 ], [ 47.6, - 122.3, 45 ], [ 48.43, - 123.37, 15 ] ] ],
	// (Tokyo's middle, out to Setagaya, Ikebukuro and the bay.)
	[ 'tokyo', [ [ 35.685, 139.745, 14 ] ] ],
	// (Osaka from the Yodo to Sumiyoshi and the bay; Kyoto's basin, from Arashiyama to Fushimi.)
	[ 'osaka', [ [ 34.675, 135.49, 9.5 ] ] ],
	[ 'kyoto', [ [ 35.005, 135.745, 8.6 ] ] ],
	// (Miami and Miami Beach, out to Coral Gables, Key Biscayne and Hialeah.)
	[ 'miami', [ [ 25.785, - 80.205, 15 ] ] ],
	// (Mumbai's island, up to Bandra and the airport; Delhi inside its ring roads, and out to Akshardham and the Qutub Minar.)
	[ 'mumbai', [ [ 18.98, 72.835, 14 ] ] ],
	[ 'delhi', [ [ 28.615, 77.22, 15 ] ] ],
	// (Shanghai inside its outer ring; Beijing out to the Fifth; Bangkok and Thonburi; Cairo and Giza's streets, short of the pyramids.)
	[ 'shanghai', [ [ 31.225, 121.475, 15 ] ] ],
	[ 'beijing', [ [ 39.92, 116.4, 16 ] ] ],
	[ 'bangkok', [ [ 13.75, 100.52, 15 ] ] ],
	[ 'cairo', [ [ 30.05, 31.25, 12 ] ] ],
	// (Kuala Lumpur, and Batu Caves north of it; Jakarta from the old harbour to Kebayoran; Manila to Quezon City, Ortigas and the bay.)
	[ 'kualalumpur', [ [ 3.145, 101.695, 14 ] ] ],
	[ 'jakarta', [ [ - 6.19, 106.83, 15 ] ] ],
	[ 'manila', [ [ 14.58, 121.01, 13 ] ] ],
	[ 'whistler', [ [ 50.1160, - 122.9550, 5 ] ] ],
	[ 'banff', [ [ 51.1780, - 115.5710, 6 ] ] ],
	[ 'tofino', [ [ 49.1525, - 125.9050, 5 ] ] ],
];

// Boxes of [ south, north, west, east ], the first that holds the spot; `under` a line drawn between
// [ longitude, latitude ] points where a box won't do.
const BOXES = [
	[ 'sunbelt', [ 18.5, 22.6, - 161, - 154 ] ],
	[ 'latin', [ 7, 32.6, - 118, - 80 ], [ [ - 118, 32.53 ], [ - 114.8, 32.5 ], [ - 111, 31.33 ], [ - 108.2, 31.4 ], [ - 106.5, 31.76 ], [ - 104.5, 29.6 ], [ - 102.7, 29.7 ], [ - 101, 29.4 ], [ - 99.5, 27.5 ], [ - 97.1, 25.9 ], [ - 82, 24.2 ], [ - 80, 24.2 ] ] ],
	[ 'latin', [ 7, 24, - 90, - 59 ] ],
	[ 'chilesouth', [ - 56, - 39.5, - 76, - 71.6 ] ], [ 'chilesouth', [ - 55.2, - 52.4, - 71.6, - 67 ] ],
	[ 'plata', [ - 56, - 29.5, - 76, - 53 ] ],
	[ 'latin', [ - 34, 13, - 93, - 34 ] ],
	[ 'sunbelt', [ 24, 30.6, - 88, - 79.8 ] ],
	[ 'sunbelt', [ 24.5, 38.2, - 123.2, - 103 ] ], [ 'sunbelt', [ 25.8, 33.2, - 103, - 95 ] ],
	[ 'us', [ 24, 84, - 170, - 50 ] ],
	[ 'reykjavik', [ 62.8, 67, - 25, - 13 ] ], [ 'nordic', [ 59.5, 84, - 57, - 12 ] ],
	[ 'britain', [ 50.55, 61, - 11, 1.45 ] ], [ 'britain', [ 49.8, 50.6, - 7, - 1.2 ] ],
	[ 'northsea', [ 54.5, 57.8, 7.9, 12.72 ] ],
	[ 'east', [ 53.9, 59.6, 20.6, 29 ] ],
	[ 'nordic', [ 55.2, 72, 4, 31.4 ] ],
	[ 'france', [ 48.1, 50.75, 2.6, 6.4 ] ],
	[ 'northsea', [ 50.72, 53.7, 2.5, 7.3 ] ], [ 'northsea', [ 52.1, 55.1, 6.5, 11 ] ],
	[ 'riviera', [ 43.05, 43.95, 5.2, 7.62 ] ],
	[ 'med', [ 42.36, 44.3, 2.4, 7.5 ] ],
	[ 'alps', [ 45.75, 47.75, 6.1, 13.6 ] ], [ 'alps', [ 44.2, 45.8, 5.9, 7.1 ] ],
	[ 'italy', [ 44.15, 45.76, 7.05, 9 ] ],
	[ 'france', [ 43.3, 51.2, - 5.2, 7.7 ] ],
	[ 'med', [ 36.9, 42.2, - 9.6, - 6.9 ] ], [ 'iberia', [ 35.9, 43.9, - 9.6, 4.5 ] ], [ 'med', [ 27.5, 33.2, - 18.3, - 13.4 ] ],
	[ 'med', [ 41.2, 43.1, 8.4, 9.65 ] ], [ 'italy', [ 37.9, 46.7, 6.6, 13.5 ] ], [ 'italy', [ 37.9, 43.4, 13.4, 14 ] ], [ 'italy', [ 36.5, 42.2, 11.8, 18.7 ] ], [ 'med', [ 43.4, 46.7, 13.4, 14 ] ], [ 'med', [ 42.2, 45.6, 13.4, 17.4 ] ], [ 'med', [ 41.8, 43.4, 16.5, 18.9 ] ],
	[ 'aegean', [ 34.7, 41.2, 19.3, 26.6 ] ], [ 'aegean', [ 35.8, 38.2, 26.4, 28.3 ] ], [ 'aegean', [ 34.5, 35.75, 32.2, 34.7 ] ], [ 'aegean', [ 35.75, 36.15, 14.1, 14.65 ] ],
	[ 'turkey', [ 35.9, 42.2, 26, 44.8 ] ],
	[ 'central', [ 45.4, 55, 5.8, 24.2 ] ],
	[ 'desert', [ 15.5, 37.6, - 17.5, 44 ] ], [ 'desert', [ 12.4, 39.8, 42, 61.5 ] ],
	[ 'austral', [ - 35.2, - 22, 16, 33 ] ],
	[ 'africa', [ - 35.5, 15.6, - 26, 52 ] ],
	[ 'india', [ 5.5, 37.2, 60.5, 92.4 ] ],
	[ 'japan', [ 21.7, 25.5, 119.9, 122.2 ] ],
	[ 'korea', [ 34.0, 43, 124.2, 129.65 ] ], [ 'korea', [ 33, 34, 126, 127.1 ] ],
	[ 'japan', [ 24, 45.7, 122.8, 146.5 ] ],
	[ 'tropics', [ 5, 19.6, 116.8, 127 ] ], [ 'tropics', [ 5, 21.4, 92.4, 108.2 ] ], [ 'tropics', [ 8, 16.5, 105, 110 ] ], [ 'tropics', [ - 11.5, 8, 94, 141 ] ],
	[ 'china', [ 18, 53.6, 73.5, 124.5 ] ], [ 'china', [ 41, 53.6, 119, 131.5 ] ],
	[ 'austral', [ - 48, - 10, 112, 180 ] ],
	[ 'east', [ 36, 82, 17, 180 ] ],
	[ 'tropics', [ - 25, 25, 110, 180 ] ], [ 'tropics', [ - 30, 25, - 180, - 100 ] ],
];

const line = ( points, x ) => {

	for ( let i = 1; i < points.length; i ++ ) if ( x <= points[ i ][ 0 ] ) return points[ i - 1 ][ 1 ] + ( points[ i ][ 1 ] - points[ i - 1 ][ 1 ] ) * ( x - points[ i - 1 ][ 0 ] ) / ( points[ i ][ 0 ] - points[ i - 1 ][ 0 ] );
	return points[ points.length - 1 ][ 1 ];

};

// The five boroughs' own edge, near enough: [ latitude, longitude ].
const NEW_YORK = [ [ 40.49, - 74.26 ], [ 40.555, - 74.22 ], [ 40.6, - 74.205 ], [ 40.645, - 74.19 ], [ 40.645, - 74.1 ], [ 40.66, - 74.052 ], [ 40.7, - 74.03 ], [ 40.76, - 74.01 ], [ 40.83, - 73.963 ], [ 40.915, - 73.918 ], [ 40.904, - 73.845 ], [ 40.887, - 73.82 ], [ 40.882, - 73.78 ],
	[ 40.8, - 73.76 ], [ 40.772, - 73.7 ], [ 40.74, - 73.699 ], [ 40.722, - 73.727 ], [ 40.65, - 73.723 ], [ 40.61, - 73.735 ], [ 40.585, - 73.735 ], [ 40.53, - 73.94 ], [ 40.56, - 74.03 ] ];

// Where the city's railways run over its streets on a steel structure, and which kind (elevated.js's STYLES).
export function elevatedAt( lat, lon ) {

	const region = regionAt( lat, lon );
	return region === 'nyc' || region === 'boroughs' ? 'newyork' : Math.abs( lat - 41.88 ) < 0.24 && Math.abs( lon + 87.72 ) < 0.24 ? 'chicago' : null;

}

// Whether that's a city of its own, not a country's or the world's part.
// (France's streets do for Brussels too.)
export const ownCity = region => region === 'boroughs' || CITIES.some( ( [ name ] ) => name === region ) && ! BOXES.some( ( [ name ] ) => name === region );

// The part of the world a spot's in (a name in REGIONS).
export function regionAt( lat, lon ) {

	for ( const [ name, spots ] of CITIES ) for ( const [ la, lo, km ] of spots ) if ( Math.hypot( ( lat - la ) * 111.2, ( lon - lo ) * 111.2 * Math.cos( la * Math.PI / 180 ) ) < km ) return name;
	if ( Math.abs( lat - 40.7 ) < 0.23 && Math.abs( lon + 73.98 ) < 0.3 && NEW_YORK.reduce( ( hit, [ a, b ], i ) => { const [ c, d ] = NEW_YORK.at( i - 1 ); return ( b > lon ) !== ( d > lon ) && lat < a + ( lon - b ) / ( d - b ) * ( c - a ) ? ! hit : hit; }, false ) ) return 'boroughs';
	for ( const [ name, [ s, n, w, e ], under ] of BOXES ) if ( lat >= s && lat <= n && lon >= w && lon <= e && ( ! under || lat < line( under, lon ) ) ) return name;
	return 'us';

}

const HOUSE_KINDS = new Set( [ 'house', 'detached', 'semidetached_house', 'terrace', 'townhouse', 'bungalow', 'cabin', 'houseboat', 'static_caravan', 'farm' ] );
const WORKS = new Set( [ 'office', 'commercial', 'hotel' ] );
const SHOP_KINDS = new Set( [ 'retail', 'supermarket', 'kiosk' ] );
const FIXED = new Set( [ 'shed', 'industrial', 'civic' ] );
const pick = ( list, h ) => list[ h % list.length ];

// One building's look: { style, colour, house, pitched: [ shape, pitch, colour ] or null, sheen: its glass's name }.
//   made: what place.js's own rules call it (sheds, works and civic buildings stay as they say);
//   h: its number; row: the number it shares with the houses it's joined to.
//   (`halls`: a temple's, whose high ones have roofs too.)
//   local: what its neighbourhood does otherwise, or its own kind (real-looks.js; `homes`: whether it's a house, where that's known).
//   record: the city's own word on it (records.js): its style, colour and roof, or what it's used for (`use`).
export function lookOf( region, { made, kind, subtype, material, top, area, h, row = h, colour = null, joined = false, local = null, seen = null, record = null } ) {

	const r = local ? localRules( region, local ) : REGIONS[ region ];
	const share = r.rows ? row : h;
	const small = ( ! kind || kind === 'residential' ) && top <= 11 && area < 260;
	const used = record?.use ?? null;
	const house = used ? used === 'home' && top <= 13 && area < 420 : r.homes ?? ( HOUSE_KINDS.has( kind ) || ( small && ! ( r.inTown && joined ) ) );
	// (`seen`: its walls' colour in a photo. Of what it could be, the kind that comes nearest that colour.)
	const likely = ( list, n ) => ! seen ? pick( list, n ) : [ ...new Set( list ) ].map( ( name, i ) => [ apart( seen, r.paint[ name ] ?? r.paint[ '*' ] ) + ( ( n >>> i % 7 ) % 8 ) * 0.01, name ] ).sort( ( a, b ) => a[ 0 ] - b[ 0 ] )[ 0 ][ 1 ];
	let style, use;
	if ( record?.style ) {

		style = standIn( region, record.style );
		const home = /^(house_|terrace|brownstone)/.test( style ), [ , , pitch, roofs ] = r.roof.house ?? [ 0, 0, 0.62, ASPHALT ];
		return { style, colour: seen ?? colour ?? record.colour, house: home, pitched: record.roof > 1 ? [ record.roof === 3 ? 'hipped' : 'gabled', pitch, pick( roofs, h >>> 7 ) ] : null };

	}
	// (A town whose yards are built in stone and plaster, not boards: `sheds`. A kiosk on its street is a green cabin.)
	if ( made === 'shed' && r.sheds && kind === 'kiosk' ) return { style: made, colour: '#24473a', house: false, pitched: null };
	if ( made === 'shed' && r.sheds && ( area < 90 || ! r.works ) ) { const style = pick( r.sheds, h >>> 3 ); return { style, colour: pick( r.paint[ style ] ?? r.paint[ '*' ], h >>> 5 ), house: false, pitched: null }; }
	if ( made === 'shed' && area < 90 ) return { style: made, colour: null, house: false, pitched: null };
	// (Flats look like flats and offices don't, where it's known which it is. Over a shop there can be either.
	// Past three floors none is a wooden house drawn out, nor has a house's roof; a townhouse is never bigger than one.)
	const lived = /flats|^house_/, timber = /^(house_|machiya)/, tall = ( !! used || japanese( region ) ) && top > 12 && ! r.halls, drawn = japanese( region ) && ! r.halls && ( top > 8.9 || area > 480 ), fit = list => { if ( drawn ) list = list.filter( name => name !== 'machiya' ); if ( tall && list.some( name => ! timber.test( name ) ) ) list = list.filter( name => ! timber.test( name ) ); if ( ! list.length ) list = REGIONS[ region ].mid; if ( ! used || /^shop_/.test( used ) ) return list; const own = list.filter( name => lived.test( name ) === /^(home|flats)$/.test( used ) ); return own.length ? own : ( /^(home|flats)$/.test( used ) ? REGIONS[ region ].mid : r.shop ).filter( name => lived.test( name ) === /^(home|flats)$/.test( used ) ); };
	if ( house ) { style = likely( r.house, share >>> 3 ); use = 'house'; }
	// (Among offices and shops it's a station or a depot under one, not a tin shed.)
	else if ( used === 'works' && r.homes !== false && top < 18 && area > 150 ) style = r.works ? pick( r.works, h >>> 3 ) : 'industrial';
	else if ( material === 'brick' && top < 60 ) style = likely( drawn ? fit( r.brick ) : r.brick, share >>> 3 );
	else if ( material === 'stone' && top < 60 ) style = likely( drawn ? fit( r.stone ) : r.stone, share >>> 3 );
	else if ( material === 'glass' ) style = likely( r.glass, h >>> 3 );
	// (`works`: what a city's garages and warehouses are in its streets, in place of tin sheds.)
	else if ( ( made === 'industrial' || made === 'shed' && r.sheds ) && r.works ) style = pick( r.works, h >>> 3 );
	else if ( FIXED.has( made ) && r.homes === undefined ) return { style: made, colour: null, house: false, pitched: null };
	else if ( top >= 40 ) style = likely( fit( WORKS.has( kind ) || subtype === 'commercial' || /^(office|shop|hotel)$/.test( used ) ? r.offices : r.towers ), h >>> 3 );
	else if ( top >= 22 ) style = likely( fit( r.mid ), h >>> 3 );
	else if ( SHOP_KINDS.has( kind ) || ( subtype === 'commercial' && top <= 16 ) || used === 'shop' ) style = likely( fit( r.shop ), h >>> 3 );
	else style = likely( fit( r.low ), h >>> 3 );
	use ??= top >= 40 ? 'tall' : top >= 22 ? 'mid' : 'low';
	const paints = r.paint[ style ] ?? ( /^(house_|stucco|pale|shuttered|ornate|shophouse|slabs|tower_white|concrete|shopfront|japan|loft|deco|haussmann|georgian|terrace|tenement|rough)/.test( style ) ? r.paint[ '*' ] : null );
	const own = r.ownPaint || ! r.rows ? h : ( row + ( h % 5 === 0 ? h : 0 ) );
	const roof = r.roof[ use ];
	let pitched = null;
	if ( roof && ! ( tall && ! house ) && ( share >>> 11 ) % 10 < roof[ 0 ] && ! /^(glass|tower|balcony|metal)/.test( style ) ) pitched = [ roof[ 1 ], roof[ 2 ], pick( roof[ 3 ], ( r.ownPaint ? h : share ) >>> 7 ) ];
	const gable = r.gables?.[ style ];
	if ( gable && ( house || style === 'machiya' || gable[ 2 ] && use !== 'tall' && area < 340 ) && ( h >>> 11 ) % 10 < gable[ 0 ] ) pitched = [ 'gabled', gable[ 1 ], pick( r.tiles ?? ( gable[ 2 ] ? r.roof.house[ 3 ] : ASPHALT ), h >>> 7 ) ];
	const sheen = ! house && top >= 14 && r.sheen?.[ style ];
	return { style, colour: seen ?? colour ?? ( paints ? pick( paints, own >>> 5 ) : null ), house, pitched, ...sheen && { sheen: pick( sheen, h >>> 9 ) } };

}

// A style, or in a part of the world that doesn't load it the nearest thing it has.
const STANDS = { house_brick: 'brownstone', terrace: 'brownstone', house_stucco: 'house_siding', deco: 'prewar', cast_iron: 'loft', gothic: 'loft', theatre: 'loft', rockefeller: 'prewar', piers_glass: 'ribbon', mies: 'glass_fins', glass_dark: 'glass_fins' };
const loaded = new Map();
export function standIn( region, style ) {

	if ( ! loaded.has( region ) ) loaded.set( region, new Set( regionStyles( region ) ) );
	const has = loaded.get( region );
	return has.has( style ) || ! has.has( STANDS[ style ] ) ? style : STANDS[ style ];

}

// How far a colour is from the nearest of a list (0 the same, 1 black from white).
function apart( hex, list ) {

	const rgb = c => [ 1, 3, 5 ].map( i => parseInt( c.slice( i, i + 2 ), 16 ) / 255 ), a = rgb( hex );
	return Math.min( 0.6, ...( list ?? [] ).map( c => Math.hypot( ...rgb( c ).map( ( v, i ) => v - a[ i ] ) ) / 1.732 ) );

}

const locals = new Map();
function localRules( region, local ) {

	if ( ! locals.has( local ) ) locals.set( local, { ...REGIONS[ region ], ...local, paint: { ...REGIONS[ region ].paint, ...local.paint } } );
	return locals.get( local );

}

// Setbacks: a tall old block steps in toward its top, as New York's 1916 rules had it. Answers the
// pieces as [ how far in (m), from (share of its height), to ].
export function setbacks( region, style, top, area, h ) {

	if ( ! REGIONS[ region ]?.setback || ! /^(deco|loft|tenement|rockefeller|gothic|prewar|ribbon)$/.test( style ) || top < 48 || area < 420 ) return null;
	if ( h % 4 === 0 ) return null;
	const a = 0.52 + ( h >>> 4 ) % 5 * 0.04, b = a + 0.16 + ( h >>> 7 ) % 3 * 0.03;
	return top > 85 ? [ [ 0, 0, a ], [ 3.2, a, b ], [ 6.6, b, 1 ] ] : [ [ 0, 0, a + 0.12 ], [ 3.2, a + 0.12, 1 ] ];

}

// A ring pulled in by `by` m all round (its corners kept square), or null where it's too thin for it.
export function pullIn( ring, by ) {

	const n = ring.length;
	let area = 0;
	for ( let i = 0; i < n; i ++ ) { const a = ring[ i ], b = ring[ ( i + 1 ) % n ]; area += a[ 0 ] * b[ 1 ] - b[ 0 ] * a[ 1 ]; }
	const sign = area > 0 ? 1 : - 1, out = [];
	for ( let i = 0; i < n; i ++ ) {

		const p = ring[ ( i + n - 1 ) % n ], q = ring[ i ], r = ring[ ( i + 1 ) % n ];
		const l1 = Math.hypot( q[ 0 ] - p[ 0 ], q[ 1 ] - p[ 1 ] ) || 1, l2 = Math.hypot( r[ 0 ] - q[ 0 ], r[ 1 ] - q[ 1 ] ) || 1;
		const n1 = [ - ( q[ 1 ] - p[ 1 ] ) / l1 * sign, ( q[ 0 ] - p[ 0 ] ) / l1 * sign ], n2 = [ - ( r[ 1 ] - q[ 1 ] ) / l2 * sign, ( r[ 0 ] - q[ 0 ] ) / l2 * sign ];
		const k = 1 + n1[ 0 ] * n2[ 0 ] + n1[ 1 ] * n2[ 1 ];
		if ( k < 0.12 ) return null;
		out.push( [ q[ 0 ] + ( n1[ 0 ] + n2[ 0 ] ) * by / k, q[ 1 ] + ( n1[ 1 ] + n2[ 1 ] ) * by / k ] );

	}

	if ( by <= 0 ) return out;
	for ( let i = 0; i < n; i ++ ) {

		const a = ring[ i ], b = ring[ ( i + 1 ) % n ], c = out[ i ], d = out[ ( i + 1 ) % n ];
		const was = Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] );
		if ( was < 0.6 ) continue;
		if ( ( b[ 0 ] - a[ 0 ] ) * ( d[ 0 ] - c[ 0 ] ) + ( b[ 1 ] - a[ 1 ] ) * ( d[ 1 ] - c[ 1 ] ) <= 0.05 * was ) return null;

	}

	let left = 0;
	for ( let i = 0; i < n; i ++ ) { const a = out[ i ], b = out[ ( i + 1 ) % n ]; left += a[ 0 ] * b[ 1 ] - b[ 0 ] * a[ 1 ]; }
	return left * sign > 0 ? out : null;

}

// Europe's own, whose cars and roofs aren't America's (models.js, traffic.js, rooftops.js).
const EUROPE = /^(paris|france|london|britain|northsea|central|alps|nordic|east|med|rome|aegean|iberia|italy|milan|turkey|riviera|amsterdam|prague|budapest|vienna|berlin|florence|venice|cologne|munich|hamburg|brussels|copenhagen|stockholm|edinburgh|dublin|krakow|warsaw|porto|seville|pisa|verona|bologna|naples|dresden|tallinn|riga|strasbourg|colmar|krumlov|nuremberg|hallstatt|lyon|marseille|siena|turin|bucharest|romanianplain|sofia|zagreb|bern|zurich|geneva|rotterdam|amalfi|gdansk|york|bath|carcassonne|avignon|rothenburg|valletta|mostar|granada|segovia|toledo|avila|salamanca|heidelberg|trier|kotor|matera|meteora|bled|liguria|frankfurt|helsinki|oslo|reykjavik|valencia|oxford|liverpool|salzburg|lucerne|flanders|antwerp|dalmatia|cyclades|moscow|petersburg)$/;
// Where nobody drives: no traffic, nothing parked, no meters or bollards.
export const carless = region => !! REGIONS[ region ]?.carless;
/** One of India's: the country's own look, or one of its cities'. */
/** Shanghai, Beijing, Bangkok and Cairo: what they share is in fronts-east.js, east-kit.js and fleet-east.js. */
export const eastern = region => region === 'shanghai' || region === 'beijing' || region === 'bangkok' || region === 'cairo' || southeastern( region );
/** Kuala Lumpur, Jakarta and Manila: as those four, with kerbs, traffic and signs of their own (southeast-kit.js, fleet-southeast.js, southeast-signs.js). */
export const southeastern = region => region === 'kualalumpur' || region === 'jakarta' || region === 'manila';
export const indian = region => region === 'india' || region === 'mumbai' || region === 'delhi';
/** Hong Kong, Singapore, Seoul and Dubai: kerbs, taxis and signs of their own (asia-kit.js, fleet-asia.js, asia-signs.js). */
export const asian = region => region === 'hongkong' || region === 'singapore' || region === 'seoul' || region === 'dubai';
/** Tokyo, Osaka and Kyoto: traffic lights on their side, poles and wires, no meters or hot dogs (tokyo-kit.js). */
export const japanese = region => region === 'tokyo' || region === 'osaka' || region === 'kyoto';
export const european = region => EUROPE.test( region ?? '' );
