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
// middle, metres to each side, a [ kind, share ] list), planted from end to end; lined: how wide a street has to be (m) to have its rows even where the map has trees, but none on it; ground: its own colours for a yard's lawn and a park (build.js's otherwise).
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
	if ( dry > 0.45 ) return {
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
	if ( drySummer && ! high ) return {
		name: 'Dry-summer coast',
		street: olives ? [ [ 'plane', 0.62 ], [ 'umbrella', 0.1 ], [ 'cypress', 0.05 ], [ 'olive', 0.09 ], [ 'palm', 0.14 ] ] : [ [ 'maple', 0.72 ], [ 'palm', 0.15 ], [ 'cedar', 0.13 ] ],
		park: olives ? [ [ 'maple', 0.28 ], [ 'umbrella', 0.24 ], [ 'olive', 0.18 ], [ 'cypress', 0.14 ], [ 'oak', 0.08 ], [ 'palm', 0.08 ] ] : [ [ 'maple', 0.5 ], [ 'oak', 0.2 ], [ 'cedar', 0.14 ], [ 'palm', 0.12 ], [ 'pine', 0.04 ] ],
		forest: olives ? [ [ 'oak', 0.4 ], [ 'umbrella', 0.24 ], [ 'olive', 0.18 ], [ 'cypress', 0.08 ], [ 'pine', 0.1 ] ] : [ [ 'oak', 0.55 ], [ 'maple', 0.2 ], [ 'pine', 0.12 ], [ 'cedar', 0.13 ] ],
		each: { park: 420, forest: 320, shrub: 40 }, forests: [], gap: 18, under: 0.2, short: 0.62, ...( olives ? { gap: 14, lined: 9 } : {} ),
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
