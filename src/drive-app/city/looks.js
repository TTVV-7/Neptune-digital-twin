import { planted } from './city-plants.js';
import { REGIONS, regionAt } from './regions.js';
import { AMERICAN_LOOKS } from './looks-america.js';
import { NORTHERN_LOOKS } from './looks-north.js';
import { wonderAt, wonderLook } from './wonders.js';

// How a city's region looks: what the generator plants and paints where the map doesn't say. One
// entry per region, picked by a city's `look` in cities.js; add a region here, not an `if` in the
// code that draws. (Vancouver's own list of street trees and its lidar still win where they exist.)
//
// trees: [ kind, share ] lists for a street, a park and a forest (kinds are props.js's models);
// each: m² of park per tree, and per tree in a forest; forests: [ south, west, north, east ] boxes
// where the parks are woods; gap: metres between the street trees made up where the map has
// none; bare: how many of the streets have none at all (0.22 otherwise); small: how big a street's trees
// are beside the models' own size; avenues: streets with trees of their own ([ latitude, longitude, ... ] along the
// middle, metres to each side, a [ kind, share ] list), planted from end to end; lined: how wide a street has to be (m) to have its rows even where the map has trees, but none on it; ground: its own colours for a yard's lawn and a park (gravel: true, its yards are bare gravel) (build.js's otherwise).
export const LOOKS = {
	'pacific-northwest': {
		name: 'Pacific Northwest',
		street: [ [ 'maple', 0.82 ], [ 'cherry', 0.18 ] ],
		park: [ [ 'maple', 0.58 ], [ 'fir', 0.12 ], [ 'cherry', 0.15 ], [ 'oak', 0.08 ], [ 'birch', 0.07 ] ],
		forest: [ [ 'fir', 0.48 ], [ 'cedar', 0.3 ], [ 'spruce', 0.12 ], [ 'maple', 0.05 ], [ 'birch', 0.05 ] ],
		each: { park: 220, forest: 90 },
		forests: [ [ 49.2935, - 123.1615, 49.3165, - 123.1180 ] ],	// Stanley Park
		gap: 14,
		under: 0.4,
		bushes: [ [ 'shrub', 0.65 ], [ 'azalea', 0.35 ] ],
	},
	// Los Angeles and the coast south: fan palms along the streets and the beach, jacarandas,
	// broad shade trees in the parks, and far fewer trees to a park than a rain forest's edge has.
	'southern-california': {
		name: 'Southern California',
		street: [ [ 'palm', 0.5 ], [ 'jacaranda', 0.18 ], [ 'ficus', 0.18 ], [ 'magnolia', 0.06 ], [ 'myrtle', 0.08 ] ],
		park: [ [ 'palm', 0.26 ], [ 'gum', 0.2 ], [ 'oak', 0.2 ], [ 'jacaranda', 0.18 ], [ 'fig', 0.16 ] ],
		forest: [ [ 'oak', 0.55 ], [ 'gum', 0.35 ], [ 'palm', 0.1 ] ],
		bushes: [ [ 'shrub', 0.35 ], [ 'bougainvillea', 0.3 ], [ 'agave', 0.15 ], [ 'oleander', 0.2 ] ],
		each: { park: 380, forest: 200 },
		forests: [],
		gap: 17,
		under: 0.2,
		// Palms on the sand too, one per this many m² (a beach is otherwise bare).
		sand: { kind: 'palm', each: 2600 },
		// Lawns and parks a drier green than the rain coast's.
		ground: { yard: 0x9aa868, green: 0x7f9a55, dry: 0.8 },
	},
};

export const lookOf = spec => spec?.lookMade ?? LOOKS[ spec?.look ] ?? LOOKS[ 'pacific-northwest' ];

// A place built from the open map (place.js) has no region of its own in the list: its trees and
// greens are guessed from where it is, by its latitude and longitude and how high it lies (m).
// Rough climate bands, not a survey: the rain coast of north-west America as Vancouver; the far
// north and the high mountains conifers with a few birches; the middle latitudes a mixed wood,
// more conifers the higher; a place of mostly bare ground a desert town; the dry subtropics as Los Angeles; the tropics broadleaves and palms.
// (Then with each city's own kinds of trees and flowers, city-plants.js.)
export function placeLook( lat, lon, raised = 0, dry = 0 ) {

	const wonder = wonderAt( lat, lon );
	if ( wonder ) return wonderLook( wonder );
	// (A region's beaches in their own colour, where they aren't golden: regions.js's `sand`.)
	const look = planted( regionLook( lat, lon, raised, dry ), lat, lon ), sand = REGIONS[ regionAt( lat, lon ) ]?.sand;
	// (A village's trees stand in its gardens, not in rows down its streets.)
	const own = REGIONS[ regionAt( lat, lon ) ]?.fenced ? { ...look, gap: 26, bare: 0.8, fill: true, small: 0.6 } : look;
	return sand ? { ...own, ground: { ...own.ground, sand } } : own;

}

function regionLook( lat, lon, raised, dry ) {

	const far = Math.abs( lat );
	// Dubai: date palms in rows down the big roads and round every hotel, neem and ficus in the back streets, lawns kept green in the sand.
	if ( regionAt( lat, lon ) === 'dubai' ) return {
		name: 'Dubai',
		street: [ [ 'palm', 0.52 ], [ 'royal', 0.12 ], [ 'olive', 0.22 ], [ 'maple', 0.14 ] ],
		park: [ [ 'palm', 0.5 ], [ 'olive', 0.25 ], [ 'umbrella', 0.15 ], [ 'maple', 0.1 ] ],
		forest: [ [ 'palm', 0.45 ], [ 'olive', 0.4 ], [ 'umbrella', 0.15 ] ],
		each: { park: 260, forest: 220, shrub: 90 }, forests: [], gap: 12, bare: 0.45, small: 0.7, under: 0.15,
		ground: { yard: 0xc9b48c, green: 0x6f9a48, dry: 0.75 },
	};
	// The Mojave along old Route 66 (Kingman, Oatman, Seligman): creosote and cactus, a juniper here and there, tan hills. No palms.
	if ( lat > 34.2 && lat < 36.6 && lon > - 115 && lon < - 112.5 && regionAt( lat, lon ) === 'sunbelt' ) return {
		name: 'Mojave',
		street: [ [ 'juniper', 0.45 ], [ 'olive', 0.3 ], [ 'cactus', 0.25 ] ],
		park: [ [ 'olive', 0.45 ], [ 'juniper', 0.35 ], [ 'maple', 0.2 ] ],
		forest: [ [ 'juniper', 1 ] ],
		bushes: [ [ 'shrub', 0.55 ], [ 'agave', 0.45 ] ],
		wild: { scrub: { trees: [ [ 'cactus', 0.4 ], [ 'juniper', 0.6 ] ], each: 900, sparse: true } },
		each: { park: 500, forest: 600, shrub: 120 }, forests: [], gap: 28, bare: 0.6, small: 0.8, under: 0.3,
		ground: { yard: 0xc2a77e, green: 0x96955f, forest: 0x8a7a54, scrub: 0xa88f66, meadow: 0xbfa374, dry: 1 },
	};
	// Mostly bare ground round it (place.js, from the land cover): a desert town, whatever its
	// latitude. Few trees, and yards of dust and dry grass, not lawn.
	if ( dry > 0.45 && ! [ 'vegas', 'losangeles', 'sandiego', 'honolulu' ].includes( regionAt( lat, lon ) ) ) return {
		name: 'Desert',
		street: far < 37 ? [ [ 'palm', 0.35 ], [ 'maple', 0.65 ] ] : [ [ 'maple', 1 ] ], park: [ [ 'maple', 0.8 ], [ 'palm', far < 37 ? 0.2 : 0 ], [ 'cedar', far < 37 ? 0 : 0.2 ] ],
		forest: [ [ 'maple', 0.4 ], [ 'pine', 0.3 ], [ 'cedar', 0.3 ] ],
		each: { park: 700, forest: 320 }, forests: [], gap: 30, under: 0.15,
		ground: { yard: 0xb4a780, green: 0x93a065, dry: 1 },
	};
	// Washington, Boston, Seattle and New Orleans have their own (looks-america.js).
	// So have Montreal, Philadelphia, Honolulu and San Diego (looks-north.js).
	const american = AMERICAN_LOOKS[ regionAt( lat, lon ) ] ?? NORTHERN_LOOKS[ regionAt( lat, lon ) ];
	if ( american ) return american;
	const rainCoast = lat > 42 && lat < 61 && lon > - 140 && lon < - 115;
	if ( rainCoast ) return { ...LOOKS[ 'pacific-northwest' ], name: 'Rain coast', forests: [] };
	// (The tree line comes lower the further from the equator.)
	const high = raised > Math.max( 600, 3000 - far * 50 );
	// Dry-summer coasts (northern and central California, round the Mediterranean, middle Chile,
	// the Cape, south-west and south Australia): what the land cover calls forest there is mostly
	// low oak and scrub woods with chaparral under them, and the grass goes gold by summer. Lower,
	// sparser trees, thick bushes, olive and straw greens. (Los Angeles keeps its palms, below.)
	// (Not the Po's plain, the lower Danube's and the Balkans' high basins, nor France's south-west and Spain's green north: warm, but no palms there.)
	const inland = ( lat > 44.46 && lon > 7.2 && lon < 12.2 ) || ( lat > 41.9 && lon > 19.6 && lon < 27.3 ) || ( lat > 43 && lon > - 9 && lon < - 1.7 ) || ( lat > 43.9 && lon > - 1.8 && lon < 3.4 );
	const drySummer = ( lat > 34.6 && lat < 42.5 && lon > - 125 && lon < - 117.5 ) || ( lat > 30 && lat < 45.5 && lon > - 10 && lon < 37 && ! inland )
		|| ( lat > - 38 && lat < - 30 && lon > - 75 && lon < - 70 ) || ( lat > - 35 && lat < - 32 && lon > 17 && lon < 21 )
		|| ( lat > - 36 && lat < - 30 && lon > 114 && lon < 119 ) || ( lat > - 36 && lat < - 33.5 && lon > 136 && lon < 140.5 );
	// San Francisco: small round trees well apart in the sidewalk (figs, bottlebrush, plums), half its streets
	// with none, palms here and there; dark cypresses, pines and gums in the parks, their grass green all year.
	if ( regionAt( lat, lon ) === 'sanfrancisco' ) return {
		name: 'San Francisco',
		street: [ [ 'maple', 0.54 ], [ 'olive', 0.31 ], [ 'cherry', 0.07 ], [ 'palm', 0.08 ] ],
		park: [ [ 'maple', 0.3 ], [ 'umbrella', 0.3 ], [ 'oak', 0.12 ], [ 'olive', 0.1 ], [ 'cedar', 0.1 ], [ 'palm', 0.08 ] ],
		forest: [ [ 'umbrella', 0.45 ], [ 'oak', 0.2 ], [ 'cedar', 0.15 ], [ 'pine', 0.1 ], [ 'maple', 0.1 ] ],
		each: { park: 340, forest: 170, shrub: 60 }, forests: [], gap: 13, bare: 0.5, small: 0.62, under: 0.2, short: 0.75,
		avenues: [
			// (The Embarcadero, Dolores Street and upper Market Street: palms. Market Street downtown: planes.)
			{ line: [ 37.7793, - 122.3900, 37.7835, - 122.3880, 37.7905, - 122.3886, 37.7950, - 122.3934, 37.7990, - 122.3975, 37.8035, - 122.4025, 37.8075, - 122.4066, 37.8086, - 122.4140 ], reach: 38, street: [ [ 'palm', 1 ] ] },
			{ line: [ 37.7694, - 122.4270, 37.7425, - 122.4243 ], reach: 20, street: [ [ 'palm', 0.8 ], [ 'olive', 0.2 ] ] },
			{ line: [ 37.7726, - 122.4232, 37.7624, - 122.4353 ], reach: 26, street: [ [ 'palm', 0.7 ], [ 'plane', 0.3 ] ] },
			{ line: [ 37.7943, - 122.3950, 37.7750, - 122.4190 ], reach: 26, street: [ [ 'plane', 1 ] ] },
		],
		ground: { yard: 0x8a9358, green: 0x6f9a4a, forest: 0x565c36, scrub: 0x77703f, meadow: 0x94804c, dry: 0.45 },
	};
	// Paris: planes and limes in rows, clipped all to a height, chestnuts and planes in the gardens; hardly a conifer, and cherries only in ones and twos.
	if ( regionAt( lat, lon ) === 'paris' ) return {
		name: 'Paris',
		street: [ [ 'plane', 0.56 ], [ 'linden', 0.3 ], [ 'maple', 0.12 ], [ 'cherry', 0.02 ] ],
		park: [ [ 'linden', 0.32 ], [ 'plane', 0.34 ], [ 'maple', 0.2 ], [ 'oak', 0.09 ], [ 'cherry', 0.02 ], [ 'cedar', 0.03 ] ],
		forest: [ [ 'oak', 0.42 ], [ 'linden', 0.22 ], [ 'maple', 0.26 ], [ 'birch', 0.1 ] ],
		each: { park: 230, forest: 110 }, forests: [], gap: 10, bare: 0.3, under: 0.2,
		ground: { yard: 0x7f9a55, green: 0x6f9f4c, dry: 0.15 },
	};
	// Tokyo: slim ginkgos and zelkovas along the avenues, cut hard and small; most of the back streets have no room for one. Cherries, camphors and pines in the parks.
	if ( regionAt( lat, lon ) === 'tokyo' ) return {
		name: 'Tokyo',
		street: [ [ 'ginkgo', 0.55 ], [ 'zelkova', 0.27 ], [ 'cherry', 0.08 ], [ 'olive', 0.1 ] ],
		park: [ [ 'zelkova', 0.3 ], [ 'oak', 0.22 ], [ 'cherry', 0.17 ], [ 'bonsai', 0.14 ], [ 'ginkgo', 0.1 ], [ 'maple', 0.07 ] ],
		forest: [ [ 'oak', 0.45 ], [ 'zelkova', 0.25 ], [ 'maple', 0.12 ], [ 'cedar', 0.08 ], [ 'cherry', 0.1 ] ],
		each: { park: 220, forest: 110 }, forests: [], gap: 11, bare: 0.72, small: 0.66, under: 0.3,
		avenues: [
			// (Omotesando's zelkovas; the ginkgos before the picture gallery; the pines round the palace's moat and its square.)
			{ line: [ 35.6697, 139.7027, 35.6647, 139.7125 ], reach: 24, street: [ [ 'zelkova', 1 ] ] },
			{ line: [ 35.6722, 139.7178, 35.6757, 139.7180 ], reach: 26, street: [ [ 'ginkgo', 1 ] ] },
			{ line: [ 35.6858, 139.7610, 35.6780, 139.7592 ], reach: 60, street: [ [ 'bonsai', 0.8 ], [ 'zelkova', 0.2 ] ] },
		],
		ground: { yard: 0x8f927a, green: 0x6f9a4c, dry: 0.12 },
	};
	// Osaka: ginkgos down Midosuji, zelkovas and camphors on the rest, hardly a tree in the back streets; cherries round the castle.
	if ( regionAt( lat, lon ) === 'osaka' ) return {
		name: 'Osaka',
		street: [ [ 'ginkgo', 0.5 ], [ 'zelkova', 0.26 ], [ 'oak', 0.12 ], [ 'cherry', 0.06 ], [ 'olive', 0.06 ] ],
		park: [ [ 'zelkova', 0.28 ], [ 'oak', 0.26 ], [ 'cherry', 0.22 ], [ 'bonsai', 0.1 ], [ 'ginkgo', 0.08 ], [ 'maple', 0.06 ] ],
		forest: [ [ 'oak', 0.5 ], [ 'zelkova', 0.24 ], [ 'maple', 0.1 ], [ 'cedar', 0.06 ], [ 'cherry', 0.1 ] ],
		each: { park: 200, forest: 110 }, forests: [], gap: 11, bare: 0.78, small: 0.66, under: 0.3,
		avenues: [ { line: [ 34.7008, 135.4985, 34.6650, 135.5012 ], reach: 30, street: [ [ 'ginkgo', 1 ] ] } ],
		ground: { yard: 0x939279, green: 0x6f984c, dry: 0.14 },
	};
	// Kyoto: cherries by its streams, maples and pines in its temples, cedars and oaks on the hills round it.
	if ( regionAt( lat, lon ) === 'kyoto' ) return {
		name: 'Kyoto',
		street: [ [ 'ginkgo', 0.36 ], [ 'zelkova', 0.26 ], [ 'cherry', 0.2 ], [ 'maple', 0.18 ] ],
		park: [ [ 'maple', 0.26 ], [ 'cherry', 0.2 ], [ 'bonsai', 0.24 ], [ 'oak', 0.14 ], [ 'zelkova', 0.1 ], [ 'cedar', 0.06 ] ],
		forest: [ [ 'oak', 0.36 ], [ 'cedar', 0.3 ], [ 'maple', 0.2 ], [ 'zelkova', 0.09 ], [ 'cherry', 0.05 ] ],
		each: { park: 170, forest: 95 }, forests: [], gap: 11, bare: 0.68, small: 0.6, under: 0.35,
		avenues: [
			// (The cherries of the Shirakawa and the Kiyamachi canal, and the cherries of the Philosopher's Path.)
			{ line: [ 35.0056, 135.7722, 35.0062, 135.7760 ], reach: 14, street: [ [ 'cherry', 0.7 ], [ 'zelkova', 0.3 ] ] },
			{ line: [ 35.0115, 135.7702, 34.9950, 135.7676 ], reach: 14, street: [ [ 'cherry', 0.75 ], [ 'zelkova', 0.25 ] ] },
			{ line: [ 35.0266, 135.7947, 35.0140, 135.7936 ], reach: 26, street: [ [ 'cherry', 1 ] ] },
		],
		ground: { yard: 0x9a9279, green: 0x6d9048, dry: 0.12 },
	};
	// Hong Kong: banyans on the old walls and in the parks, camphors and flame trees along the wider roads, hardly a tree in the old streets; thick green hills.
	if ( regionAt( lat, lon ) === 'hongkong' ) return {
		name: 'Hong Kong',
		street: [ [ 'oak', 0.4 ], [ 'banyan', 0.18 ], [ 'olive', 0.2 ], [ 'royal', 0.12 ], [ 'umbrella', 0.1 ] ],
		park: [ [ 'banyan', 0.28 ], [ 'oak', 0.34 ], [ 'royal', 0.14 ], [ 'umbrella', 0.14 ], [ 'maple', 0.1 ] ],
		forest: [ [ 'oak', 0.6 ], [ 'maple', 0.2 ], [ 'banyan', 0.08 ], [ 'pine', 0.12 ] ],
		each: { park: 200, forest: 80 }, forests: [], gap: 13, bare: 0.7, small: 0.68, under: 0.4,
		ground: { yard: 0x7d8a62, green: 0x5f9446, forest: 0x3f5a30, dry: 0.05 },
	};
	// Singapore: rain trees meeting over the big roads, palms between, everything green down to the verge.
	if ( regionAt( lat, lon ) === 'singapore' ) return {
		name: 'Singapore',
		street: [ [ 'umbrella', 0.42 ], [ 'oak', 0.26 ], [ 'royal', 0.12 ], [ 'coconut', 0.08 ], [ 'banyan', 0.12 ] ],
		park: [ [ 'umbrella', 0.34 ], [ 'oak', 0.22 ], [ 'banyan', 0.16 ], [ 'coconut', 0.16 ], [ 'royal', 0.12 ] ],
		forest: [ [ 'oak', 0.55 ], [ 'banyan', 0.15 ], [ 'umbrella', 0.15 ], [ 'maple', 0.15 ] ],
		each: { park: 170, forest: 85, shrub: 40 }, forests: [], gap: 10, bare: 0.18, under: 0.4,
		avenues: [
			// (Orchard Road and the East Coast Parkway: rain trees. Round Marina Bay: palms.)
			{ line: [ 1.3065, 103.8285, 1.3005, 103.8420, 1.2990, 103.8480 ], reach: 28, street: [ [ 'umbrella', 0.8 ], [ 'banyan', 0.2 ] ] },
			{ line: [ 1.2890, 103.8560, 1.2820, 103.8545, 1.2805, 103.8590, 1.2860, 103.8610 ], reach: 40, street: [ [ 'royal', 0.6 ], [ 'coconut', 0.4 ] ] },
		],
		ground: { yard: 0x7f9f52, green: 0x63a044, forest: 0x3c5c2c, dry: 0 },
	};
	// Seoul: ginkgos and planes in rows down the avenues, zelkovas and cherries in the newer parts, crooked red pines round the palaces and on the hills.
	if ( regionAt( lat, lon ) === 'seoul' ) return {
		name: 'Seoul',
		street: [ [ 'ginkgo', 0.44 ], [ 'plane', 0.2 ], [ 'zelkova', 0.22 ], [ 'cherry', 0.14 ] ],
		park: [ [ 'bonsai', 0.3 ], [ 'zelkova', 0.24 ], [ 'maple', 0.16 ], [ 'cherry', 0.14 ], [ 'ginkgo', 0.1 ], [ 'oak', 0.06 ] ],
		forest: [ [ 'oak', 0.5 ], [ 'pine', 0.24 ], [ 'maple', 0.16 ], [ 'cherry', 0.1 ] ],
		each: { park: 220, forest: 100 }, forests: [], gap: 11, bare: 0.5, small: 0.74, under: 0.3,
		avenues: [
			// (Sejong-daero and round Gwanghwamun: ginkgos. Yunjung-ro behind the National Assembly: cherries. Seokchon Lake: cherries.)
			{ line: [ 37.5760, 126.9769, 37.5665, 126.9772 ], reach: 60, street: [ [ 'ginkgo', 0.8 ], [ 'bonsai', 0.2 ] ] },
			{ line: [ 37.5335, 126.9130, 37.5350, 126.9170, 37.5310, 126.9230 ], reach: 40, street: [ [ 'cherry', 1 ] ] },
			{ line: [ 37.5110, 127.0980, 37.5075, 127.1010, 37.5100, 127.1060 ], reach: 45, street: [ [ 'cherry', 0.9 ], [ 'zelkova', 0.1 ] ] },
		],
		ground: { yard: 0x8f9574, green: 0x6f9a4c, dry: 0.12 },
	};
	// Miami: royal palms down its avenues and coconut palms along the sea, figs and live oaks between; banyans in Coconut Grove and Coral Gables.
	if ( regionAt( lat, lon ) === 'miami' ) return {
		name: 'Miami',
		street: [ [ 'royal', 0.34 ], [ 'coconut', 0.22 ], [ 'oak', 0.24 ], [ 'maple', 0.14 ], [ 'jacaranda', 0.06 ] ],
		park: [ [ 'coconut', 0.4 ], [ 'royal', 0.2 ], [ 'oak', 0.2 ], [ 'banyan', 0.1 ], [ 'umbrella', 0.1 ] ],
		forest: [ [ 'oak', 0.5 ], [ 'coconut', 0.2 ], [ 'banyan', 0.1 ], [ 'maple', 0.2 ] ],
		each: { park: 260, forest: 110, shrub: 60 }, forests: [], gap: 13, bare: 0.4, small: 0.74, under: 0.25,
		avenues: [
			// (Ocean Drive and Lummus Park: coconuts. Biscayne Boulevard, Brickell Avenue, Lincoln Road and Collins: royals.)
			{ line: [ 25.7690, - 80.1322, 25.7865, - 80.1296 ], reach: 70, street: [ [ 'coconut', 0.85 ], [ 'royal', 0.15 ] ] },
			{ line: [ 25.7735, - 80.1877, 25.7900, - 80.1880, 25.8160, - 80.1880 ], reach: 30, street: [ [ 'royal', 0.9 ], [ 'oak', 0.1 ] ] },
			{ line: [ 25.7690, - 80.1893, 25.7600, - 80.1925, 25.7510, - 80.2030 ], reach: 26, street: [ [ 'royal', 0.6 ], [ 'oak', 0.3 ], [ 'banyan', 0.1 ] ] },
			{ line: [ 25.7908, - 80.1420, 25.7908, - 80.1290 ], reach: 24, street: [ [ 'royal', 0.6 ], [ 'coconut', 0.4 ] ] },
			{ line: [ 25.7690, - 80.1340, 25.7950, - 80.1290, 25.8300, - 80.1210 ], reach: 22, street: [ [ 'coconut', 0.6 ], [ 'royal', 0.4 ] ] },
			{ line: [ 25.7500, - 80.2110, 25.7300, - 80.2370, 25.7160, - 80.2540 ], reach: 60, street: [ [ 'banyan', 0.5 ], [ 'oak', 0.3 ], [ 'royal', 0.2 ] ] },
			{ line: [ 25.7490, - 80.2850, 25.7490, - 80.2550 ], reach: 30, street: [ [ 'banyan', 0.7 ], [ 'oak', 0.3 ] ] },
			// (Wynwood: palms, so that its painted walls show.)
			{ line: [ 25.7955, - 80.1995, 25.8075, - 80.1995 ], reach: 550, street: [ [ 'coconut', 0.65 ], [ 'royal', 0.35 ] ] },
		],
		ground: { yard: 0x86a052, green: 0x6fa54a, dry: 0.12 },
	};
	// Rio: sea almonds and royal palms down the streets, coconut palms along the beaches, rain forest up every hill.
	if ( regionAt( lat, lon ) === 'rio' ) return {
		name: 'Rio de Janeiro',
		street: [ [ 'oak', 0.38 ], [ 'maple', 0.2 ], [ 'royal', 0.2 ], [ 'coconut', 0.1 ], [ 'jacaranda', 0.05 ], [ 'banyan', 0.07 ] ],
		park: [ [ 'royal', 0.24 ], [ 'coconut', 0.2 ], [ 'oak', 0.24 ], [ 'banyan', 0.16 ], [ 'maple', 0.16 ] ],
		forest: [ [ 'oak', 0.4 ], [ 'maple', 0.25 ], [ 'banyan', 0.2 ], [ 'coconut', 0.08 ], [ 'royal', 0.07 ] ],
		each: { park: 260, forest: 90, shrub: 50 }, forests: [], gap: 14, fill: true, bare: 0.36, small: 0.74, under: 0.4,
		avenues: [
			// (Copacabana, Ipanema and Leblon along the sea; the park at Flamengo; the canal down the Avenida Presidente Vargas; the Botanical Garden's avenue of royals.)
			{ line: [ - 22.96360, - 43.17080, - 22.96550, - 43.17450, - 22.96760, - 43.17850, - 22.96910, - 43.18080, - 22.97120, - 43.18380, - 22.97300, - 43.18560, - 22.97500, - 43.18720, - 22.97750, - 43.18860, - 22.98000, - 43.18950, - 22.98300, - 43.18975, - 22.98530, - 43.18920 ], reach: 46, street: [ [ 'coconut', 0.62 ], [ 'maple', 0.38 ] ] },
			{ line: [ - 22.9875, - 43.1935, - 22.9868, - 43.2060, - 22.9872, - 43.2230 ], reach: 50, street: [ [ 'coconut', 0.75 ], [ 'maple', 0.25 ] ] },
			{ line: [ - 22.9150, - 43.1710, - 22.9270, - 43.1705, - 22.9400, - 43.1745 ], reach: 130, street: [ [ 'coconut', 0.35 ], [ 'royal', 0.35 ], [ 'oak', 0.3 ] ] },
			{ line: [ - 22.9015, - 43.1780, - 22.9075, - 43.1960, - 22.9110, - 43.2080 ], reach: 45, street: [ [ 'royal', 0.8 ], [ 'oak', 0.2 ] ] },
			{ line: [ - 22.9665, - 43.2215, - 22.9705, - 43.2250 ], reach: 45, street: [ [ 'royal', 1 ] ] },
		],
		ground: { yard: 0x86985a, green: 0x5f9444, dry: 0.12 },
	};
	// Toronto: maples and honey locusts over the brick streets, oaks in High Park, few trees between the towers.
	if ( regionAt( lat, lon ) === 'toronto' ) return {
		name: 'Toronto',
		street: [ [ 'maple', 0.46 ], [ 'linden', 0.2 ], [ 'oak', 0.16 ], [ 'plane', 0.08 ], [ 'birch', 0.05 ], [ 'cherry', 0.05 ] ],
		park: [ [ 'maple', 0.36 ], [ 'oak', 0.3 ], [ 'linden', 0.12 ], [ 'pine', 0.1 ], [ 'birch', 0.07 ], [ 'cherry', 0.05 ] ],
		forest: [ [ 'maple', 0.4 ], [ 'oak', 0.35 ], [ 'pine', 0.15 ], [ 'birch', 0.1 ] ],
		each: { park: 230, forest: 100 }, forests: [], gap: 11, fill: true, bare: 0.14, small: 0.82, under: 0.25,
		avenues: [
			// (The banks: small trees and few of them.)
			{ line: [ 43.6445, - 79.3795, 43.6525, - 79.3825 ], reach: 260, street: [ [ 'linden', 0.6 ], [ 'birch', 0.4 ] ] },
			// (University Avenue and Queen's Park.)
			{ line: [ 43.6460, - 79.3860, 43.6610, - 79.3915 ], reach: 40, street: [ [ 'linden', 0.5 ], [ 'maple', 0.3 ], [ 'cherry', 0.2 ] ] },
		],
		ground: { yard: 0x7f9a58, green: 0x6d9a4c, dry: 0.12 },
	};
	// Mexico City: jacarandas above all, with ash trees, ficus clipped hard, and tall palms down the older avenues; ahuehuetes in Chapultepec. Dry ground.
	if ( regionAt( lat, lon ) === 'mexico' ) return {
		name: 'Mexico City',
		street: [ [ 'jacaranda', 0.34 ], [ 'oak', 0.26 ], [ 'olive', 0.16 ], [ 'palm', 0.1 ], [ 'maple', 0.14 ] ],
		park: [ [ 'oak', 0.34 ], [ 'jacaranda', 0.24 ], [ 'olive', 0.1 ], [ 'cypress', 0.12 ], [ 'palm', 0.08 ], [ 'maple', 0.12 ] ],
		forest: [ [ 'oak', 0.4 ], [ 'cypress', 0.25 ], [ 'pine', 0.2 ], [ 'maple', 0.15 ] ],
		each: { park: 240, forest: 100 }, forests: [], gap: 12, fill: true, bare: 0.34, small: 0.76, under: 0.25,
		avenues: [
			// (Along Reforma, both its walks; Amsterdam's ring in Condesa and Alvaro Obregon in Roma, under a roof of leaves; the old middle, with next to none.)
			{ line: [ 19.4205, - 99.1770, 19.4270, - 99.1677, 19.4345, - 99.1540 ], reach: 55, street: [ [ 'oak', 0.42 ], [ 'jacaranda', 0.38 ], [ 'palm', 0.2 ] ] },
			{ line: [ 19.4120, - 99.1720, 19.4120, - 99.1650 ], reach: 330, street: [ [ 'oak', 0.45 ], [ 'jacaranda', 0.3 ], [ 'maple', 0.15 ], [ 'palm', 0.1 ] ] },
			{ line: [ 19.4345, - 99.1410, 19.4335, - 99.1250 ], reach: 620, street: [ [ 'olive', 0.8 ], [ 'jacaranda', 0.2 ] ] },
		],
		ground: { yard: 0x9c9468, green: 0x7f9a50, dry: 0.4 },
	};
	// São Paulo: tipuanas arched over the streets of the Jardins, pink and yellow ipês and sibipirunas, palms round the old middle.
	if ( regionAt( lat, lon ) === 'saopaulo' ) return {
		name: 'São Paulo',
		street: [ [ 'oak', 0.4 ], [ 'maple', 0.24 ], [ 'jacaranda', 0.16 ], [ 'royal', 0.08 ], [ 'banyan', 0.07 ], [ 'cherry', 0.05 ] ],
		park: [ [ 'oak', 0.3 ], [ 'maple', 0.2 ], [ 'royal', 0.12 ], [ 'banyan', 0.16 ], [ 'jacaranda', 0.12 ], [ 'pine', 0.1 ] ],
		forest: [ [ 'oak', 0.42 ], [ 'maple', 0.28 ], [ 'banyan', 0.2 ], [ 'royal', 0.1 ] ],
		each: { park: 220, forest: 90 }, forests: [], gap: 13, fill: true, bare: 0.36, small: 0.76, under: 0.35,
		avenues: [
			// (The Jardins and Higienópolis under a roof of leaves; the old middle, with few; the palms of the Vale do Anhangabaú.)
			{ line: [ - 23.5600, - 46.6680, - 23.5780, - 46.6690 ], reach: 900, street: [ [ 'oak', 0.55 ], [ 'maple', 0.25 ], [ 'jacaranda', 0.2 ] ] },
			{ line: [ - 23.5440, - 46.6385, - 23.5490, - 46.6385 ], reach: 70, street: [ [ 'royal', 0.7 ], [ 'jacaranda', 0.3 ] ] },
		],
		ground: { yard: 0x84965a, green: 0x629246, dry: 0.12 },
	};
	// Buenos Aires: planes meeting over the streets, jacarandas and tipas along the avenues, silk floss trees and palms in Palermo's parks.
	if ( regionAt( lat, lon ) === 'buenosaires' ) return {
		name: 'Buenos Aires',
		street: [ [ 'plane', 0.44 ], [ 'jacaranda', 0.26 ], [ 'linden', 0.14 ], [ 'oak', 0.16 ] ],
		park: [ [ 'oak', 0.24 ], [ 'jacaranda', 0.26 ], [ 'palm', 0.16 ], [ 'plane', 0.14 ], [ 'banyan', 0.1 ], [ 'linden', 0.1 ] ],
		forest: [ [ 'plane', 0.35 ], [ 'oak', 0.35 ], [ 'jacaranda', 0.15 ], [ 'pine', 0.15 ] ],
		each: { park: 240, forest: 100 }, forests: [], gap: 11, fill: true, bare: 0.26, small: 0.78, under: 0.25,
		avenues: [
			// (9 de Julio's four rows of jacarandas and tipas; Avenida de Mayo's planes; Puerto Madero's docks; the short trees of the bank streets.)
			{ line: [ - 34.5930, - 58.3812, - 34.6180, - 58.3805 ], reach: 75, street: [ [ 'jacaranda', 0.6 ], [ 'oak', 0.4 ] ] },
			{ line: [ - 34.6085, - 58.3735, - 34.6095, - 58.3900 ], reach: 24, street: [ [ 'plane', 1 ] ] },
			{ line: [ - 34.6000, - 58.3660, - 34.6200, - 58.3640 ], reach: 110, street: [ [ 'jacaranda', 0.4 ], [ 'palm', 0.3 ], [ 'linden', 0.3 ] ] },
		],
		ground: { yard: 0x8c9a5c, green: 0x72984a, dry: 0.18 },
	};
	// Chicago: honey locusts, maples and elms down its streets, limes round the squares, crab apples in flower in the parks; next to none under the raised railway.
	if ( regionAt( lat, lon ) === 'chicago' ) return {
		name: 'Chicago',
		street: [ [ 'zelkova', 0.38 ], [ 'maple', 0.3 ], [ 'linden', 0.18 ], [ 'oak', 0.1 ], [ 'ginkgo', 0.04 ] ],
		park: [ [ 'maple', 0.32 ], [ 'zelkova', 0.24 ], [ 'oak', 0.2 ], [ 'linden', 0.14 ], [ 'cherry', 0.06 ], [ 'spruce', 0.04 ] ],
		forest: [ [ 'oak', 0.46 ], [ 'maple', 0.34 ], [ 'aspen', 0.12 ], [ 'birch', 0.08 ] ],
		each: { park: 260, forest: 110 }, forests: [], gap: 13, bare: 0.32, small: 0.74, under: 0.2,
		avenues: [
			// (State Street and the streets of the Loop's middle: small ones. The boulevards of Logan Square: elms.)
			{ line: [ 41.8755, - 87.6278, 41.8870, - 87.6279 ], reach: 22, street: [ [ 'zelkova', 0.7 ], [ 'ginkgo', 0.3 ] ] },
			{ line: [ 41.9285, - 87.7070, 41.9285, - 87.6930, 41.9180, - 87.7020 ], reach: 45, street: [ [ 'zelkova', 0.8 ], [ 'oak', 0.2 ] ] },
		],
		ground: { yard: 0x7a9650, green: 0x66994a, dry: 0.12 },
	};
	// Los Angeles: fan palms far over the roofs, jacarandas in flower, figs clipped dark before the shops, olives; downtown and the strip malls have few.
	if ( regionAt( lat, lon ) === 'losangeles' ) return {
		name: 'Los Angeles',
		street: [ [ 'palm', 0.44 ], [ 'jacaranda', 0.13 ], [ 'oak', 0.22 ], [ 'olive', 0.13 ], [ 'maple', 0.08 ] ],
		park: [ [ 'palm', 0.24 ], [ 'oak', 0.3 ], [ 'umbrella', 0.16 ], [ 'jacaranda', 0.14 ], [ 'olive', 0.16 ] ],
		forest: [ [ 'oak', 0.5 ], [ 'olive', 0.28 ], [ 'umbrella', 0.12 ], [ 'palm', 0.1 ] ], brush: [ [ 'oak', 0.55 ], [ 'olive', 0.45 ] ],
		each: { park: 380, forest: 260, shrub: 45 }, forests: [], gap: 16, bare: 0.38, small: 0.74, under: 0.2, short: 0.7,
		sand: { kind: 'palm', each: 3400 },
		avenues: [
			// (Hollywood and Sunset Boulevards, Beverly Drive and Canon Drive, Ocean Avenue in Santa Monica, Venice's front, Wilshire: palms and little else.)
			{ line: [ 34.1016, - 118.3560, 34.1016, - 118.3090 ], reach: 24, street: [ [ 'palm', 0.86 ], [ 'olive', 0.14 ] ] },
			{ line: [ 34.0905, - 118.3920, 34.0903, - 118.3850, 34.0953, - 118.3680, 34.0980, - 118.3560, 34.0980, - 118.3090 ], reach: 24, street: [ [ 'palm', 0.8 ], [ 'oak', 0.2 ] ] },
			{ line: [ 34.0660, - 118.3995, 34.0750, - 118.4060, 34.0830, - 118.4130 ], reach: 28, street: [ [ 'palm', 1 ] ] },
			{ line: [ 34.0660, - 118.4010, 34.0725, - 118.4050 ], reach: 24, street: [ [ 'palm', 0.7 ], [ 'olive', 0.3 ] ] },
			// (The narrow streets between them: palms and little ones, so that the shops show.)
			{ line: [ 34.0665, - 118.4000, 34.0722, - 118.4060 ], reach: 300, street: [ [ 'palm', 0.72 ], [ 'olive', 0.28 ] ] },
			{ line: [ 34.0060, - 118.4900, 34.0270, - 118.5120 ], reach: 60, street: [ [ 'palm', 0.95 ], [ 'umbrella', 0.05 ] ] },
			{ line: [ 33.9780, - 118.4660, 34.0060, - 118.4890 ], reach: 90, street: [ [ 'palm', 1 ] ] },
			{ line: [ 34.0500, - 118.2600, 34.0580, - 118.2780, 34.0618, - 118.3000, 34.0622, - 118.3600, 34.0670, - 118.4000 ], reach: 26, street: [ [ 'palm', 0.8 ], [ 'jacaranda', 0.2 ] ] },
			// (Broadway: small ones, so that its theatres' signs show.)
			{ line: [ 34.0545, - 118.2445, 34.0380, - 118.2570 ], reach: 18, street: [ [ 'olive', 0.8 ], [ 'palm', 0.2 ] ] },
		],
		ground: { yard: 0x9aa062, green: 0x83a052, forest: 0x6a6a40, scrub: 0x85794a, meadow: 0xa08a58, dry: 0.75 },
	};
	// Las Vegas: date and fan palms down the Strip, small desert trees (mesquites, acacias: olives here) everywhere else, pines round the golf; yards of gravel.
	if ( regionAt( lat, lon ) === 'vegas' ) return {
		name: 'Las Vegas',
		street: [ [ 'palm', 0.36 ], [ 'olive', 0.44 ], [ 'umbrella', 0.12 ], [ 'cypress', 0.08 ] ],
		park: [ [ 'umbrella', 0.34 ], [ 'olive', 0.3 ], [ 'palm', 0.26 ], [ 'cypress', 0.1 ] ],
		forest: [ [ 'olive', 0.7 ], [ 'umbrella', 0.3 ] ],
		each: { park: 620, forest: 420, shrub: 60 }, forests: [], gap: 19, bare: 0.4, small: 0.7, under: 0.12, short: 0.7,
		avenues: [
			{ line: [ 36.0800, - 115.1728, 36.1290, - 115.1660, 36.1500, - 115.1535 ], reach: 60, street: [ [ 'palm', 0.6 ], [ 'coconut', 0.4 ] ] },
			{ line: [ 36.1712, - 115.1465, 36.1660, - 115.1360 ], reach: 24, street: [ [ 'palm', 1 ] ] },
		],
		ground: { yard: 0xb39f7c, green: 0x86a050, forest: 0xa0906c, scrub: 0xa8956f, meadow: 0xb09c76, dry: 1, gravel: true },
	};
	// Mumbai: rain trees and banyans over the older streets, coconut palms along the sea, ashokas by the gates; dusty ground.
	if ( regionAt( lat, lon ) === 'mumbai' ) return {
		name: 'Mumbai',
		street: [ [ 'oak', 0.3 ], [ 'banyan', 0.2 ], [ 'ashoka', 0.2 ], [ 'coconut', 0.24 ], [ 'olive', 0.06 ] ],
		park: [ [ 'banyan', 0.24 ], [ 'oak', 0.26 ], [ 'coconut', 0.24 ], [ 'royal', 0.12 ], [ 'ashoka', 0.14 ] ],
		forest: [ [ 'oak', 0.3 ], [ 'banyan', 0.2 ], [ 'coconut', 0.25 ], [ 'maple', 0.25 ] ],
		each: { park: 300, forest: 120, shrub: 60 }, forests: [], gap: 16, bare: 0.42, small: 0.66, under: 0.25,
		avenues: [
			// (Marine Drive and Chowpatty: palms along the sea. The Oval: royal palms. D N Road: hardly a tree before its arcades.)
			{ line: [ 18.9270, 72.8222, 18.9340, 72.8232, 18.9430, 72.8234, 18.9510, 72.8195, 18.9548, 72.8140 ], reach: 34, street: [ [ 'coconut', 0.85 ], [ 'royal', 0.15 ] ] },
			{ line: [ 18.9345, 72.8296, 18.9262, 72.8283 ], reach: 60, street: [ [ 'royal', 0.8 ], [ 'oak', 0.2 ] ] },
			{ line: [ 18.9400, 72.8352, 18.9328, 72.8333, 18.9250, 72.8318 ], reach: 26, street: [ [ 'coconut', 0.6 ], [ 'ashoka', 0.4 ] ] },
			{ line: [ 19.0330, 72.8190, 19.0560, 72.8220, 19.1000, 72.8260 ], reach: 60, street: [ [ 'coconut', 0.8 ], [ 'oak', 0.2 ] ] },
		],
		ground: { yard: 0x9c9270, green: 0x86a052, dry: 0.4 },
	};
	// Delhi: neems and jamuns in rows along New Delhi's avenues, ashokas by the gates, a pipal here and there; none in the old city's lanes. Its earth is pale and its grass half dry.
	if ( regionAt( lat, lon ) === 'delhi' ) return {
		name: 'Delhi',
		street: [ [ 'oak', 0.3 ], [ 'olive', 0.26 ], [ 'ashoka', 0.24 ], [ 'banyan', 0.12 ], [ 'maple', 0.08 ] ],
		park: [ [ 'oak', 0.3 ], [ 'olive', 0.22 ], [ 'banyan', 0.18 ], [ 'ashoka', 0.2 ], [ 'palm', 0.1 ] ],
		forest: [ [ 'olive', 0.4 ], [ 'oak', 0.35 ], [ 'maple', 0.25 ] ],
		each: { park: 340, forest: 130, shrub: 60 }, forests: [], gap: 15, bare: 0.4, small: 0.68, under: 0.25,
		avenues: [
			// (Kartavya Path's jamuns, the roads round Raisina and the India Gate's circle; Chandni Chowk with next to none.)
			{ line: [ 28.6143, 77.2045, 28.6129, 77.2295 ], reach: 95, street: [ [ 'oak', 0.75 ], [ 'banyan', 0.25 ] ] },
			{ line: [ 28.6562, 77.2410, 28.6562, 77.2230 ], reach: 40, street: [ [ 'ashoka', 0.8 ], [ 'olive', 0.2 ] ] },
			{ line: [ 28.6350, 77.2150, 28.6350, 77.2240 ], reach: 330, street: [ [ 'ashoka', 0.5 ], [ 'oak', 0.5 ] ] },
		],
		ground: { yard: 0xa89a74, green: 0x8fa058, dry: 0.55 },
	};
	// Shanghai: planes over every street of the old city, cut to a cup; camphors and ginkgos by the new ones, camphors, willows' green and magnolias in the parks.
	if ( regionAt( lat, lon ) === 'shanghai' ) return {
		name: 'Shanghai',
		street: [ [ 'plane', 0.66 ], [ 'oak', 0.2 ], [ 'ginkgo', 0.1 ], [ 'cherry', 0.04 ] ],
		park: [ [ 'oak', 0.34 ], [ 'plane', 0.2 ], [ 'zelkova', 0.16 ], [ 'ginkgo', 0.1 ], [ 'cherry', 0.12 ], [ 'bonsai', 0.08 ] ],
		forest: [ [ 'oak', 0.45 ], [ 'zelkova', 0.2 ], [ 'maple', 0.2 ], [ 'cedar', 0.15 ] ],
		each: { park: 230, forest: 110, shrub: 60 }, forests: [], gap: 11, bare: 0.3, small: 0.8, under: 0.35,
		avenues: [
			// (The Bund's promenade and the gardens of Lujiazui: camphors and ginkgos. Century Avenue: ginkgos.)
			{ line: [ 31.2445, 121.4872, 31.2390, 121.4868, 31.2330, 121.4900 ], reach: 60, street: [ [ 'oak', 0.6 ], [ 'ginkgo', 0.4 ] ] },
			{ line: [ 31.2400, 121.5000, 31.2290, 121.5250 ], reach: 60, street: [ [ 'ginkgo', 0.6 ], [ 'oak', 0.4 ] ] },
		],
		ground: { yard: 0x8a9670, green: 0x6b9a4c, dry: 0.12 },
	};
	// Beijing: pagoda trees and poplars in rows, ginkgos in the east, dark old cypresses round the temples and the palace; its ground is dry and pale.
	if ( regionAt( lat, lon ) === 'beijing' ) return {
		name: 'Beijing',
		street: [ [ 'oak', 0.44 ], [ 'linden', 0.24 ], [ 'ginkgo', 0.2 ], [ 'maple', 0.12 ] ],
		park: [ [ 'cypress', 0.3 ], [ 'oak', 0.28 ], [ 'pine', 0.14 ], [ 'ginkgo', 0.12 ], [ 'linden', 0.1 ], [ 'cherry', 0.06 ] ],
		forest: [ [ 'cypress', 0.3 ], [ 'oak', 0.3 ], [ 'pine', 0.2 ], [ 'maple', 0.2 ] ],
		each: { park: 260, forest: 120, shrub: 60 }, forests: [], gap: 12, bare: 0.35, small: 0.8, under: 0.2,
		avenues: [
			{ line: [ 39.9235, 116.3909, 39.9080, 116.3912 ], reach: 130, street: [ [ 'cypress', 0.6 ], [ 'oak', 0.4 ] ] },
			{ line: [ 39.9460, 116.4600, 39.9330, 116.4600 ], reach: 500, street: [ [ 'ginkgo', 0.8 ], [ 'oak', 0.2 ] ] },
		],
		ground: { yard: 0x9c9678, green: 0x7f9c56, dry: 0.35 },
	};
	// Bangkok: rain trees and figs over the older roads, padauks and mast trees along the new, coconuts by the canals; hardly room for any in the shophouse streets.
	if ( regionAt( lat, lon ) === 'bangkok' ) return {
		name: 'Bangkok',
		street: [ [ 'oak', 0.4 ], [ 'banyan', 0.16 ], [ 'ashoka', 0.18 ], [ 'royal', 0.1 ], [ 'coconut', 0.16 ] ],
		park: [ [ 'banyan', 0.2 ], [ 'oak', 0.34 ], [ 'coconut', 0.24 ], [ 'royal', 0.12 ], [ 'ashoka', 0.1 ] ],
		forest: [ [ 'oak', 0.35 ], [ 'banyan', 0.25 ], [ 'coconut', 0.4 ] ],
		each: { park: 240, forest: 90, shrub: 45 }, forests: [], gap: 14, bare: 0.55, small: 0.66, under: 0.45,
		avenues: [ { line: [ 13.7570, 100.5000, 13.7590, 100.5060, 13.7700, 100.5120 ], reach: 40, street: [ [ 'oak', 0.8 ], [ 'royal', 0.2 ] ] } ],
		ground: { yard: 0x8a9c62, green: 0x67a04a, dry: 0.08 },
	};
	// Cairo: dusty figs clipped into boxes, date palms, flame trees in Zamalek and Garden City; none in the brick streets, and bare ground between.
	if ( regionAt( lat, lon ) === 'cairo' ) return {
		name: 'Cairo',
		street: [ [ 'olive', 0.4 ], [ 'banyan', 0.16 ], [ 'palm', 0.24 ], [ 'oak', 0.2 ] ],
		park: [ [ 'palm', 0.34 ], [ 'olive', 0.26 ], [ 'banyan', 0.16 ], [ 'oak', 0.14 ], [ 'royal', 0.1 ] ],
		forest: [ [ 'palm', 0.5 ], [ 'olive', 0.5 ] ],
		each: { park: 300, forest: 160, shrub: 80 }, forests: [], gap: 16, bare: 0.62, small: 0.68, under: 0.15,
		avenues: [
			// (The Corniche: palms and figs. Zamalek and Garden City: great figs and flame trees.)
			{ line: [ 30.0760, 31.2290, 30.0560, 31.2310, 30.0440, 31.2325, 30.0290, 31.2290 ], reach: 40, street: [ [ 'palm', 0.5 ], [ 'banyan', 0.5 ] ] },
			{ line: [ 30.0720, 31.2190, 30.0560, 31.2210 ], reach: 600, street: [ [ 'banyan', 0.45 ], [ 'oak', 0.35 ], [ 'palm', 0.2 ] ] },
		],
		ground: { yard: 0xb8a67e, green: 0x86975a, scrub: 0xb39d72, meadow: 0x9a9a60, dry: 0.7 },
	};
	// Kuala Lumpur: rain trees and figs over everything, palms down the boulevards; the forest on its hills is dark and tall.
	if ( regionAt( lat, lon ) === 'kualalumpur' ) return {
		name: 'Kuala Lumpur',
		street: [ [ 'umbrella', 0.34 ], [ 'oak', 0.24 ], [ 'royal', 0.16 ], [ 'banyan', 0.12 ], [ 'coconut', 0.14 ] ],
		park: [ [ 'umbrella', 0.3 ], [ 'oak', 0.24 ], [ 'banyan', 0.16 ], [ 'coconut', 0.16 ], [ 'royal', 0.14 ] ],
		forest: [ [ 'oak', 0.55 ], [ 'banyan', 0.2 ], [ 'umbrella', 0.15 ], [ 'coconut', 0.1 ] ],
		each: { park: 180, forest: 85, shrub: 40 }, forests: [], gap: 12, bare: 0.32, under: 0.45,
		avenues: [ { line: [ 3.1500, 101.6940, 3.1460, 101.6938 ], reach: 60, street: [ [ 'royal', 0.7 ], [ 'umbrella', 0.3 ] ] } ],
		ground: { yard: 0x7f9a55, green: 0x62a046, forest: 0x375728, dry: 0 },
	};
	// Jakarta: rain trees and mahoganies down Sudirman and all through Menteng, palms by the towers, bananas and mangoes over the kampungs' walls.
	if ( regionAt( lat, lon ) === 'jakarta' ) return {
		name: 'Jakarta',
		street: [ [ 'oak', 0.34 ], [ 'umbrella', 0.24 ], [ 'banyan', 0.12 ], [ 'royal', 0.14 ], [ 'coconut', 0.16 ] ],
		park: [ [ 'umbrella', 0.3 ], [ 'oak', 0.28 ], [ 'banyan', 0.16 ], [ 'coconut', 0.12 ], [ 'royal', 0.14 ] ],
		forest: [ [ 'oak', 0.4 ], [ 'banyan', 0.2 ], [ 'coconut', 0.4 ] ],
		each: { park: 200, forest: 90, shrub: 45 }, forests: [], gap: 13, bare: 0.42, small: 0.7, under: 0.45,
		avenues: [
			{ line: [ - 6.1830, 106.8230, - 6.2050, 106.8225, - 6.2260, 106.8030 ], reach: 45, street: [ [ 'umbrella', 0.55 ], [ 'royal', 0.45 ] ] },
			{ line: [ - 6.1900, 106.8350, - 6.2030, 106.8350 ], reach: 700, street: [ [ 'umbrella', 0.5 ], [ 'oak', 0.35 ], [ 'banyan', 0.15 ] ] },
		],
		ground: { yard: 0x8a9c62, green: 0x67a04a, dry: 0.08 },
	};
	// Manila: coconuts along the bay, rain trees and narras in the villages and the business districts, next to none in the old streets.
	if ( regionAt( lat, lon ) === 'manila' ) return {
		name: 'Manila',
		street: [ [ 'oak', 0.38 ], [ 'umbrella', 0.2 ], [ 'coconut', 0.18 ], [ 'royal', 0.12 ], [ 'banyan', 0.12 ] ],
		park: [ [ 'umbrella', 0.28 ], [ 'oak', 0.28 ], [ 'coconut', 0.2 ], [ 'banyan', 0.14 ], [ 'royal', 0.1 ] ],
		forest: [ [ 'oak', 0.45 ], [ 'banyan', 0.2 ], [ 'coconut', 0.35 ] ],
		each: { park: 220, forest: 95, shrub: 50 }, forests: [], gap: 14, bare: 0.58, small: 0.68, under: 0.35,
		avenues: [
			{ line: [ 14.5830, 120.9740, 14.5600, 120.9840, 14.5380, 120.9880 ], reach: 60, street: [ [ 'coconut', 0.7 ], [ 'royal', 0.3 ] ] },
			{ line: [ 14.5520, 121.0360, 14.5400, 121.0350 ], reach: 900, street: [ [ 'umbrella', 0.5 ], [ 'oak', 0.4 ], [ 'banyan', 0.1 ] ] },
		],
		ground: { yard: 0x8f9a66, green: 0x6a9c4a, dry: 0.12 },
	};
	// The rest of India's towns, from the Himalaya's foot to the south: figs, ashokas and neems, coconuts where it's wet.
	if ( regionAt( lat, lon ) === 'india' && ! high ) return {
		name: 'India',
		street: [ [ 'oak', 0.3 ], [ 'ashoka', 0.22 ], [ 'banyan', 0.16 ], [ 'olive', 0.12 ], [ 'coconut', lat < 20 ? 0.2 : 0.04 ], [ 'maple', lat < 20 ? 0 : 0.16 ] ],
		park: [ [ 'banyan', 0.22 ], [ 'oak', lat < 20 ? 0.25 : 0.4 ], [ 'ashoka', 0.2 ], [ 'coconut', lat < 20 ? 0.23 : 0.03 ], [ 'olive', lat < 20 ? 0.1 : 0.15 ] ],
		forest: [ [ 'oak', 0.35 ], [ 'banyan', 0.2 ], [ 'maple', 0.3 ], [ 'olive', 0.15 ] ],
		each: { park: 300, forest: 120 }, forests: [], gap: 16, bare: 0.55, small: 0.7, under: 0.25,
		ground: { yard: 0xa39872, green: 0x88a054, dry: 0.45 },
	};
	// London: planes above all, limes and maples, a cherry here and there; no conifers to speak of. Great planes line the Embankment and the Mall.
	if ( regionAt( lat, lon ) === 'london' ) return {
		name: 'London',
		street: [ [ 'plane', 0.56 ], [ 'linden', 0.22 ], [ 'maple', 0.12 ], [ 'birch', 0.06 ], [ 'cherry', 0.04 ] ],
		park: [ [ 'plane', 0.4 ], [ 'linden', 0.2 ], [ 'oak', 0.18 ], [ 'maple', 0.16 ], [ 'birch', 0.04 ], [ 'cherry', 0.02 ] ],
		forest: [ [ 'oak', 0.46 ], [ 'maple', 0.26 ], [ 'birch', 0.18 ], [ 'linden', 0.1 ] ],
		each: { park: 260, forest: 105 }, forests: [], gap: 15, bare: 0.42, under: 0.22,
		avenues: [
			{ line: [ 51.5016, - 0.1238, 51.5050, - 0.1233, 51.5077, - 0.1213, 51.5100, - 0.1172, 51.5108, - 0.1120, 51.5110, - 0.1052 ], reach: 24, street: [ [ 'plane', 1 ] ] },
			{ line: [ 51.5021, - 0.1396, 51.5064, - 0.1297 ], reach: 30, street: [ [ 'plane', 1 ] ] },
		],
		ground: { yard: 0x7f9a55, green: 0x6a9a48, dry: 0.1 },
	};
	// Cape Town: planes and oaks down the old streets, umbrella pines on the mountain's skirts, palms on the Grand Parade and along the sea at Camps Bay, gums, and low grey-green scrub up the slopes.
	if ( regionAt( lat, lon ) === 'capetown' ) return {
		name: 'Cape Town',
		street: [ [ 'plane', 0.34 ], [ 'olive', 0.28 ], [ 'oak', 0.16 ], [ 'palm', 0.14 ], [ 'umbrella', 0.08 ] ],
		park: [ [ 'oak', 0.38 ], [ 'umbrella', 0.24 ], [ 'olive', 0.2 ], [ 'palm', 0.1 ], [ 'plane', 0.08 ] ],
		forest: [ [ 'umbrella', 0.45 ], [ 'olive', 0.35 ], [ 'pine', 0.2 ] ],
		each: { park: 260, forest: 140, shrub: 45 }, forests: [], gap: 15, bare: 0.42, under: 0.3,
		avenues: [
			// (The Grand Parade; Camps Bay's and Sea Point's fronts; Company's Garden's avenue of oaks.)
			{ line: [ - 33.9238, 18.4232, - 33.9254, 18.4256 ], reach: 75, street: [ [ 'palm', 1 ] ] },
			{ line: [ - 33.9490, 18.3782, - 33.9560, 18.3765 ], reach: 60, street: [ [ 'palm', 1 ] ] },
			{ line: [ - 33.9040, 18.3990, - 33.9230, 18.3780 ], reach: 70, street: [ [ 'palm', 1 ] ] },
			{ line: [ - 33.9252, 18.4192, - 33.9305, 18.4130 ], reach: 30, street: [ [ 'oak', 1 ] ] },
		],
		ground: { yard: 0x8f9660, green: 0x7f9a54, forest: 0x55613f, scrub: 0x74774f, meadow: 0x9a925e, dry: 0.4 },
	};
	// Melbourne: planes and elms down its wide streets and through its gardens, gums along the river, cypresses up to the Shrine, palms by the bay.
	if ( regionAt( lat, lon ) === 'melbourne' ) return {
		name: 'Melbourne',
		street: [ [ 'plane', 0.56 ], [ 'maple', 0.14 ], [ 'linden', 0.12 ], [ 'olive', 0.12 ], [ 'palm', 0.03 ], [ 'jacaranda', 0.03 ] ],
		park: [ [ 'oak', 0.34 ], [ 'linden', 0.24 ], [ 'olive', 0.22 ], [ 'plane', 0.12 ], [ 'palm', 0.05 ], [ 'cypress', 0.03 ] ],
		forest: [ [ 'olive', 0.6 ], [ 'oak', 0.25 ], [ 'maple', 0.15 ] ],
		each: { park: 260, forest: 120, shrub: 55 }, forests: [], gap: 13, bare: 0.3, under: 0.25,
		avenues: [
			// (The way up to the Shrine; the gardens' avenues to the Exhibition Building; the Esplanade, Acland Street and Catani Gardens by the bay; St Kilda Road and Royal Parade.)
			{ line: [ - 37.8290, 144.9728, - 37.8318, 144.9740 ], reach: 45, street: [ [ 'cypress', 1 ] ] },
			{ line: [ - 37.8610, 144.9700, - 37.8685, 144.9790 ], reach: 170, street: [ [ 'palm', 1 ] ] },
			{ line: [ - 37.8215, 144.9695, - 37.8560, 144.9815 ], reach: 26, street: [ [ 'linden', 0.5 ], [ 'plane', 0.5 ] ] },
			{ line: [ - 37.8010, 144.9575, - 37.7800, 144.9605 ], reach: 30, street: [ [ 'linden', 1 ] ] },
		],
		ground: { yard: 0x86945a, green: 0x74994c, forest: 0x5a6440, scrub: 0x6f7446, meadow: 0x9a9458, dry: 0.35 },
	};
	// Sydney: planes in the city's streets, big figs in its parks, paperbarks, gums and jacarandas down the rows of terraces, palms by the harbour; gum woods with scrub under them.
	if ( regionAt( lat, lon ) === 'sydney' ) return {
		name: 'Sydney',
		street: [ [ 'plane', 0.42 ], [ 'maple', 0.2 ], [ 'olive', 0.2 ], [ 'jacaranda', 0.12 ], [ 'palm', 0.06 ] ],
		park: [ [ 'oak', 0.42 ], [ 'plane', 0.16 ], [ 'olive', 0.16 ], [ 'palm', 0.14 ], [ 'jacaranda', 0.08 ], [ 'umbrella', 0.04 ] ],
		forest: [ [ 'olive', 0.45 ], [ 'oak', 0.4 ], [ 'maple', 0.15 ] ],
		each: { park: 260, forest: 120, shrub: 55 }, forests: [], gap: 14, bare: 0.36, under: 0.25,
		avenues: [
			// (Hyde Park's great avenue of figs; Macquarie Street and Circular Quay's palms; planes the length of George and Elizabeth Streets.)
			{ line: [ - 33.8696, 151.2115, - 33.8756, 151.2108 ], reach: 26, street: [ [ 'oak', 1 ] ] },
			{ line: [ - 33.8586, 151.2137, - 33.8698, 151.2124 ], reach: 22, street: [ [ 'palm', 0.5 ], [ 'plane', 0.5 ] ] },
			{ line: [ - 33.8608, 151.2085, - 33.8835, 151.2045 ], reach: 24, street: [ [ 'plane', 1 ] ] },
		],
		ground: { yard: 0x86945a, green: 0x74994c, forest: 0x5a6440, scrub: 0x6f7446, meadow: 0x8a8a50, dry: 0.3 },
	};
	// Rome: planes along the Tiber and the avenues, umbrella pines over the ruins and in its parks, cypresses, orange trees and oleanders in the squares.
	if ( regionAt( lat, lon ) === 'rome' ) return {
		name: 'Rome',
		street: [ [ 'plane', 0.5 ], [ 'umbrella', 0.18 ], [ 'olive', 0.14 ], [ 'linden', 0.1 ], [ 'cypress', 0.04 ], [ 'palm', 0.04 ] ],
		park: [ [ 'umbrella', 0.46 ], [ 'cypress', 0.16 ], [ 'oak', 0.14 ], [ 'olive', 0.1 ], [ 'plane', 0.1 ], [ 'palm', 0.04 ] ],
		forest: [ [ 'umbrella', 0.4 ], [ 'oak', 0.36 ], [ 'cypress', 0.12 ], [ 'olive', 0.12 ] ],
		each: { park: 260, forest: 130, shrub: 45 }, forests: [], gap: 16, bare: 0.34, under: 0.18,
		avenues: [
			// (The Lungotevere's planes lean out over the river on both banks; pines line the road through the forums and round the Circus Maximus.)
			{ line: [ 41.9120, 12.4735, 41.9055, 12.4750, 41.9020, 12.4700, 41.9010, 12.4650, 41.8960, 12.4650, 41.8920, 12.4735, 41.8885, 12.4775, 41.8820, 12.4760 ], reach: 85, street: [ [ 'plane', 1 ] ] },
			{ line: [ 41.8955, 12.4830, 41.8905, 12.4910, 41.8840, 12.4900, 41.8780, 12.4940 ], reach: 60, street: [ [ 'umbrella', 1 ] ] },
			{ line: [ 41.8880, 12.4815, 41.8840, 12.4890 ], reach: 120, street: [ [ 'umbrella', 0.8 ], [ 'cypress', 0.2 ] ] },
		],
		ground: { yard: 0x8a8a52, green: 0x7f9448, forest: 0x5c6238, scrub: 0x77753f, meadow: 0x918a4c, dry: 0.45 },
	};
	// (Round the Mediterranean its own trees: planes along the streets, stone pines, cypresses, olives.)
	const olives = lat > 30 && lon > - 10 && lon < 37;
	// (A city's own lawns are watered: greener than the country round it. Pisa's round the tower are the greenest there are, with hardly a tree; Porto's get the ocean's rain.)
	const town = olives ? regionAt( lat, lon ) : null, lawns = town === 'pisa' ? { green: 0x5f9a3e, yard: 0x7f9450, dry: 0.08 } : town === 'porto' ? { green: 0x6c9a48, yard: 0x7f9458, dry: 0.15 } : town && town !== 'med' ? { green: 0x7c9148, dry: 0.42 } : null;
	// (Provence and the Languedoc back from the sea, Avignon and Carcassonne among them: planes, cypresses and umbrella pines, no palms.)
	const palms = ! ( lat > 43.15 && lat < 45.5 && lon > 1.8 && lon < 6.6 && ! ( lat < 43.42 && lon > 4.6 ) );
	if ( drySummer && ! high ) return {
		name: 'Dry-summer coast',
		street: olives ? [ [ 'plane', palms ? 0.62 : 0.76 ], [ 'umbrella', 0.1 ], [ 'cypress', 0.05 ], [ 'olive', 0.09 ], ...( palms ? [ [ 'palm', 0.14 ] ] : [] ) ] : [ [ 'maple', 0.72 ], [ 'palm', 0.15 ], [ 'cedar', 0.13 ] ],
		park: olives ? [ [ 'maple', 0.28 ], [ 'umbrella', 0.24 ], [ 'olive', 0.18 ], [ 'cypress', 0.14 ], [ 'oak', palms ? 0.08 : 0.16 ], ...( palms ? [ [ 'palm', 0.08 ] ] : [] ) ] : [ [ 'maple', 0.5 ], [ 'oak', 0.2 ], [ 'cedar', 0.14 ], [ 'palm', 0.12 ], [ 'pine', 0.04 ] ],
		forest: olives ? [ [ 'oak', 0.4 ], [ 'umbrella', 0.24 ], [ 'olive', 0.18 ], [ 'cypress', 0.08 ], [ 'pine', 0.1 ] ] : [ [ 'oak', 0.55 ], [ 'maple', 0.2 ], [ 'pine', 0.12 ], [ 'cedar', 0.13 ] ],
		each: { park: town === 'pisa' ? 2600 : 420, forest: 320, shrub: town === 'pisa' ? 400 : 40 }, forests: [], gap: 18, under: 0.2, short: 0.62, ...( olives ? { gap: 14, lined: 9 } : {} ),
		ground: { yard: 0x8a8150, green: 0x7f7b47, forest: 0x565c36, scrub: 0x77703f, meadow: 0x94804c, dry: 0.7, ...lawns },
	};
	if ( far > 56 || high ) return {
		name: 'Northern woods',
		street: [ [ 'maple', 0.9 ], [ 'cherry', 0.1 ] ], park: [ [ 'maple', 0.4 ], [ 'birch', 0.25 ], [ 'fir', 0.2 ], [ 'pine', 0.15 ] ],
		forest: [ [ 'fir', 0.45 ], [ 'spruce', 0.25 ], [ 'pine', 0.12 ], [ 'birch', 0.1 ], [ 'aspen', 0.05 ], [ 'cedar', 0.03 ] ],
		each: { park: 260, forest: 95 }, forests: [], gap: 16, under: 0.3,
	};
	if ( far > 35 ) return {
		name: 'Temperate',
		// (Europe's towns plant planes and limes.)
		...( lon > - 11 && lon < 32 ? { street: [ [ 'plane', 0.34 ], [ 'linden', 0.36 ], [ 'maple', 0.24 ], [ 'cherry', 0.06 ] ], park: [ [ 'linden', 0.26 ], [ 'maple', 0.3 ], [ 'oak', 0.2 ], [ 'plane', 0.1 ], [ 'birch', 0.08 ], [ 'cherry', 0.03 ], [ 'fir', 0.03 ] ], lined: 11 }
			: { street: [ [ 'maple', 0.85 ], [ 'cherry', 0.15 ] ], park: [ [ 'maple', 0.55 ], [ 'oak', 0.15 ], [ 'birch', 0.1 ], [ 'cherry', 0.1 ], [ 'fir', 0.1 ] ] } ),
		forest: raised > 900 ? [ [ 'fir', 0.35 ], [ 'spruce', 0.2 ], [ 'pine', 0.1 ], [ 'maple', 0.2 ], [ 'birch', 0.1 ], [ 'cedar', 0.05 ] ]
			: [ [ 'maple', 0.35 ], [ 'oak', 0.25 ], [ 'birch', 0.12 ], [ 'aspen', 0.06 ], [ 'fir', 0.12 ], [ 'pine', 0.08 ], [ 'cherry', 0.02 ] ],
		each: { park: 240, forest: 100 }, forests: [], gap: 15, under: 0.35,
	};
	if ( far > 23.5 ) return { ...LOOKS[ 'southern-california' ], name: 'Dry subtropics' };
	return {
		name: 'Tropics',
		street: [ [ 'palm', 0.35 ], [ 'maple', 0.5 ], [ 'jacaranda', 0.15 ] ], park: [ [ 'maple', 0.6 ], [ 'palm', 0.3 ], [ 'jacaranda', 0.1 ] ],
		forest: [ [ 'maple', 0.5 ], [ 'oak', 0.3 ], [ 'palm', 0.2 ] ],
		each: { park: 260, forest: 85 }, forests: [], gap: 15, under: 0.45,
		sand: { kind: 'palm', each: 1400 },
		ground: { yard: 0x7fae5c, green: 0x6fa655 },
	};

}

// One kind from a [ kind, share ] list, by a number from 0 to 1.
export function pickKind( list, pick ) {

	let sum = 0;
	for ( const [ kind, share ] of list ) if ( ( sum += share ) > pick ) return kind;
	return list[ list.length - 1 ][ 0 ];

}

// Which of a look's avenues a spot is on: ( east, north ) => its trees, or null.
export function avenueTest( { avenues = [] } = {}, { origin, cos } = {} ) {

	if ( ! avenues.length || ! origin ) return () => null;
	const D = 111195, across = cos ?? Math.cos( origin[ 0 ] * Math.PI / 180 );
	const near = avenues.map( ( { line, reach, street } ) => ( { reach, street, p: line.map( ( v, i ) => ( i % 2 ? ( v - origin[ 1 ] ) * D * across : ( v - origin[ 0 ] ) * D ) ) } ) );
	return ( e, n ) => near.find( ( { p, reach } ) => {

		for ( let i = 0; i + 3 < p.length; i += 2 ) {

			const [ n0, e0, n1, e1 ] = p.slice( i, i + 4 ), de = e1 - e0, dn = n1 - n0, t = Math.max( 0, Math.min( 1, ( ( e - e0 ) * de + ( n - n0 ) * dn ) / ( de * de + dn * dn || 1 ) ) );
			if ( Math.hypot( e0 + de * t - e, n0 + dn * t - n ) < reach ) return true;

		}

		return false;

	} )?.street ?? null;

}
