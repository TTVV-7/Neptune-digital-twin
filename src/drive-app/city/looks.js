import { regionAt } from './regions.js';

// How a city's region looks: what the generator plants and paints where the map doesn't say. One
// entry per region, picked by a city's `look` in cities.js; add a region here, not an `if` in the
// code that draws. (Vancouver's own list of street trees and its lidar still win where they exist.)
//
// trees: [ kind, share ] lists for a street, a park and a forest (kinds are props.js's models);
// each: m² of park per tree, and per tree in a forest; forests: [ south, west, north, east ] boxes
// where the parks are woods; gap: metres between the street trees made up where the map has
// none; bare: how many of the streets have none at all (0.22 otherwise); small: how big a street's trees
// are beside the models' own size; avenues: streets with trees of their own ([ latitude, longitude, ... ] along the
// middle, metres to each side, a [ kind, share ] list), planted from end to end; ground: its own colours for a yard's lawn and a park (gravel: true, its yards are bare gravel) (build.js's otherwise).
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
	},
	// Los Angeles and the coast south: fan palms along the streets and the beach, jacarandas,
	// broad shade trees in the parks, and far fewer trees to a park than a rain forest's edge has.
	'southern-california': {
		name: 'Southern California',
		street: [ [ 'palm', 0.5 ], [ 'jacaranda', 0.18 ], [ 'maple', 0.32 ] ],
		park: [ [ 'palm', 0.3 ], [ 'maple', 0.33 ], [ 'oak', 0.15 ], [ 'jacaranda', 0.22 ] ],
		forest: [ [ 'oak', 0.4 ], [ 'maple', 0.3 ], [ 'palm', 0.3 ] ],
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
export function placeLook( lat, lon, raised = 0, dry = 0 ) {

	const far = Math.abs( lat );
	// Mostly bare ground round it (place.js, from the land cover): a desert town, whatever its
	// latitude. Few trees, and yards of dust and dry grass, not lawn.
	if ( dry > 0.45 && ! [ 'vegas', 'losangeles' ].includes( regionAt( lat, lon ) ) ) return {
		name: 'Desert',
		street: far < 37 ? [ [ 'palm', 0.35 ], [ 'maple', 0.65 ] ] : [ [ 'maple', 1 ] ], park: [ [ 'maple', 0.8 ], [ 'palm', far < 37 ? 0.2 : 0 ], [ 'cedar', far < 37 ? 0 : 0.2 ] ],
		forest: [ [ 'maple', 0.4 ], [ 'pine', 0.3 ], [ 'cedar', 0.3 ] ],
		each: { park: 700, forest: 320 }, forests: [], gap: 30, under: 0.15,
		ground: { yard: 0xb4a780, green: 0x93a065, dry: 1 },
	};
	const rainCoast = lat > 42 && lat < 61 && lon > - 140 && lon < - 115;
	if ( rainCoast ) return { ...LOOKS[ 'pacific-northwest' ], name: 'Rain coast', forests: [] };
	// (The tree line comes lower the further from the equator.)
	const high = raised > Math.max( 600, 3000 - far * 50 );
	// Dry-summer coasts (northern and central California, round the Mediterranean, middle Chile,
	// the Cape, south-west and south Australia): what the land cover calls forest there is mostly
	// low oak and scrub woods with chaparral under them, and the grass goes gold by summer. Lower,
	// sparser trees, thick bushes, olive and straw greens. (Los Angeles keeps its palms, below.)
	const drySummer = ( lat > 34.6 && lat < 42.5 && lon > - 125 && lon < - 117.5 ) || ( lat > 30 && lat < 45.5 && lon > - 10 && lon < 37 )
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
	// (Round the Mediterranean its own trees: planes along the streets, stone pines, cypresses, olives.)
	const olives = lat > 30 && lon > - 10 && lon < 37;
	if ( drySummer && ! high ) return {
		name: 'Dry-summer coast',
		street: olives ? [ [ 'maple', 0.6 ], [ 'umbrella', 0.12 ], [ 'cypress', 0.08 ], [ 'olive', 0.08 ], [ 'palm', 0.12 ] ] : [ [ 'maple', 0.72 ], [ 'palm', 0.15 ], [ 'cedar', 0.13 ] ],
		park: olives ? [ [ 'maple', 0.28 ], [ 'umbrella', 0.24 ], [ 'olive', 0.18 ], [ 'cypress', 0.14 ], [ 'oak', 0.08 ], [ 'palm', 0.08 ] ] : [ [ 'maple', 0.5 ], [ 'oak', 0.2 ], [ 'cedar', 0.14 ], [ 'palm', 0.12 ], [ 'pine', 0.04 ] ],
		forest: olives ? [ [ 'oak', 0.4 ], [ 'umbrella', 0.24 ], [ 'olive', 0.18 ], [ 'cypress', 0.08 ], [ 'pine', 0.1 ] ] : [ [ 'oak', 0.55 ], [ 'maple', 0.2 ], [ 'pine', 0.12 ], [ 'cedar', 0.13 ] ],
		each: { park: 420, forest: 320, shrub: 40 }, forests: [], gap: 18, under: 0.2, short: 0.62,
		ground: { yard: 0x8a8150, green: 0x7f7b47, forest: 0x565c36, scrub: 0x77703f, meadow: 0x94804c, dry: 0.7 },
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
		...( lon > - 11 && lon < 32 ? { street: [ [ 'plane', 0.34 ], [ 'linden', 0.36 ], [ 'maple', 0.24 ], [ 'cherry', 0.06 ] ], park: [ [ 'linden', 0.26 ], [ 'maple', 0.3 ], [ 'oak', 0.2 ], [ 'plane', 0.1 ], [ 'birch', 0.08 ], [ 'cherry', 0.03 ], [ 'fir', 0.03 ] ] }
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
