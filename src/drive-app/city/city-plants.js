// The trees and flowers that belong to each city, over what looks.js gives its region: which kinds stand
// along its streets and in its parks, and what flowers under them. One entry a place, the first that
// holds the spot; the rest of the world by its climate. (The kinds are foliage.js's.)
//
// swap: a kind of the region's own lists -> what really grows there: one kind, or [ kind, share ] lists;
// street, park, forest: a whole list instead; bushes: [ kind, share ] of what's planted under a park's
// trees; brush: the same for scrub and bare ground; wild: props.js's, for the open country.

const FLOWERY = [ [ 'shrub', 0.45 ], [ 'bougainvillea', 0.35 ], [ 'hibiscus', 0.2 ] ];
const DRY = [ [ 'shrub', 0.4 ], [ 'oleander', 0.25 ], [ 'bougainvillea', 0.2 ], [ 'lavender', 0.15 ] ];
const GARDEN = [ [ 'shrub', 0.62 ], [ 'rose', 0.2 ], [ 'hydrangea', 0.18 ] ];
const EASTERN = [ [ 'shrub', 0.5 ], [ 'azalea', 0.35 ], [ 'hydrangea', 0.15 ] ];

// [ name, latitude, longitude, km, its plants ]
const PLACES = [
	// (Date palms along every big road, neems and clipped figs behind them, flame trees in the parks.)
	[ 'dubai', 25.17, 55.24, 28, { swap: { palm: 'date', royal: 'date', olive: 'neem', maple: 'ficus', umbrella: 'flame' }, bushes: DRY } ],
	[ 'abu dhabi', 24.45, 54.4, 25, { street: [ [ 'date', 0.6 ], [ 'neem', 0.25 ], [ 'ficus', 0.15 ] ], park: [ [ 'date', 0.5 ], [ 'neem', 0.25 ], [ 'flame', 0.25 ] ], bushes: DRY } ],
	// (The Embarcadero's and Dolores Street's palms are Canary Island dates; gums and cypresses in the parks; magnolias and glossy figs on the hills.)
	[ 'san francisco', 37.76, - 122.44, 12, { swap: { palm: 'date', maple: [ [ 'ficus', 0.35 ], [ 'magnolia', 0.25 ], [ 'maple', 0.4 ] ], umbrella: [ [ 'umbrella', 0.55 ], [ 'gum', 0.45 ] ] }, bushes: [ [ 'shrub', 0.5 ], [ 'lavender', 0.2 ], [ 'agave', 0.1 ], [ 'bougainvillea', 0.2 ] ] } ],
	[ 'paris', 48.86, 2.34, 20, { bushes: GARDEN } ],
	// (BC's rainforest and mountain towns: firs and cedars, no blossom avenues.)
	[ 'tofino', 49.153, - 125.906, 30, { swap: { cherry: 'fir', maple: [ [ 'fir', 0.4 ], [ 'cedar', 0.4 ], [ 'maple', 0.2 ] ], oak: 'cedar' } } ],
	[ 'whistler', 50.116, - 122.955, 20, { swap: { cherry: 'fir', maple: [ [ 'fir', 0.45 ], [ 'cedar', 0.25 ], [ 'maple', 0.3 ] ], oak: 'fir' } } ],
	[ 'banff', 51.178, - 115.571, 25, { swap: { cherry: 'fir', maple: [ [ 'fir', 0.6 ], [ 'cedar', 0.25 ], [ 'maple', 0.15 ] ], oak: 'fir' } } ],
	// (Camphors in the parks and round the shrines, clipped azaleas along every other sidewalk, hydrangeas.)
	[ 'tokyo', 35.68, 139.75, 40, { swap: { olive: 'camphor', oak: 'camphor' }, bushes: EASTERN } ],
	// (Its own flower is an orchid tree's, purple-pink; flame trees; camphors and figs.)
	[ 'hong kong', 22.31, 114.17, 28, { swap: { oak: [ [ 'camphor', 0.6 ], [ 'ficus', 0.4 ] ], olive: [ [ 'lapacho', 0.6 ], [ 'ficus', 0.4 ] ], umbrella: 'flame', maple: 'ficus' }, bushes: [ [ 'shrub', 0.4 ], [ 'bougainvillea', 0.25 ], [ 'azalea', 0.2 ], [ 'hibiscus', 0.15 ] ] } ],
	// (Rain trees over the big roads; angsanas, yellow in flower; bougainvillea on every overpass.)
	[ 'singapore', 1.33, 103.83, 28, { swap: { umbrella: 'raintree', oak: [ [ 'fig', 0.5 ], [ 'ficus', 0.42 ], [ 'shower', 0.08 ] ], maple: 'ficus' }, bushes: [ [ 'shrub', 0.35 ], [ 'bougainvillea', 0.45 ], [ 'hibiscus', 0.2 ] ] } ],
	[ 'seoul', 37.55, 126.99, 30, { bushes: [ [ 'shrub', 0.5 ], [ 'azalea', 0.3 ], [ 'rose', 0.2 ] ] } ],
	// (Live oaks, clipped figs and flame trees between the palms.)
	[ 'miami', 25.79, - 80.2, 40, { swap: { oak: 'liveoak', maple: [ [ 'ficus', 0.5 ], [ 'flame', 0.35 ], [ 'lapacho', 0.15 ] ], umbrella: 'flame' }, bushes: FLOWERY } ],
	// (Glossy sea almonds by the beach, great figs, ipes in yellow and pink.)
	[ 'rio', - 22.95, - 43.25, 35, { swap: { oak: [ [ 'fig', 0.4 ], [ 'ficus', 0.25 ], [ 'ipe', 0.15 ], [ 'flame', 0.2 ] ], maple: 'ficus', jacaranda: [ [ 'jacaranda', 0.5 ], [ 'lapacho', 0.5 ] ] }, bushes: FLOWERY } ],
	[ 'sao paulo', - 23.56, - 46.65, 35, { street: [ [ 'ficus', 0.3 ], [ 'shower', 0.16 ], [ 'ipe', 0.14 ], [ 'lapacho', 0.16 ], [ 'jacaranda', 0.1 ], [ 'royal', 0.14 ] ], park: [ [ 'fig', 0.36 ], [ 'gum', 0.16 ], [ 'ipe', 0.12 ], [ 'lapacho', 0.14 ], [ 'royal', 0.12 ], [ 'jacaranda', 0.1 ] ], forest: [ [ 'fig', 0.4 ], [ 'ficus', 0.4 ], [ 'gum', 0.2 ] ], bushes: FLOWERY, swap: { oak: 'raintree', maple: 'ficus', cherry: 'lapacho' } } ],
	[ 'toronto', 43.66, - 79.39, 40, { bushes: [ [ 'shrub', 0.7 ], [ 'hydrangea', 0.3 ] ] } ],
	// (Ash trees and clipped figs under the jacarandas, date palms down the old avenues, agaves and bougainvillea.)
	[ 'mexico city', 19.4, - 99.17, 30, { swap: { olive: 'ficus', palm: 'date', oak: [ [ 'oak', 0.6 ], [ 'ficus', 0.4 ] ] }, bushes: [ [ 'shrub', 0.4 ], [ 'agave', 0.3 ], [ 'bougainvillea', 0.3 ] ] } ],
	// (Tipas yellow and lapachos pink in spring, great rubber figs in Recoleta.)
	[ 'buenos aires', - 34.6, - 58.43, 25, { swap: { oak: [ [ 'shower', 0.35 ], [ 'lapacho', 0.35 ], [ 'fig', 0.3 ] ], banyan: 'fig', palm: 'date' }, bushes: GARDEN } ],
	[ 'mumbai', 19.05, 72.86, 30, { swap: { oak: [ [ 'raintree', 0.5 ], [ 'flame', 0.3 ], [ 'shower', 0.2 ] ], olive: 'neem', maple: 'ficus' }, bushes: FLOWERY } ],
	// (Neems and jamuns in rows, golden showers and flame trees in the heat before the rains.)
	[ 'delhi', 28.61, 77.21, 30, { swap: { oak: [ [ 'neem', 0.45 ], [ 'camphor', 0.35 ], [ 'shower', 0.2 ] ], olive: 'neem', maple: 'flame', palm: 'date' }, bushes: DRY } ],
	[ 'shanghai', 31.22, 121.47, 35, { swap: { oak: 'camphor', zelkova: [ [ 'zelkova', 0.4 ], [ 'willow', 0.35 ], [ 'magnolia', 0.25 ] ] }, bushes: EASTERN } ],
	// (Willows round its lakes; its own flower's the rose.)
	[ 'beijing', 39.92, 116.4, 35, { park: [ [ 'cypress', 0.26 ], [ 'oak', 0.24 ], [ 'willow', 0.2 ], [ 'pine', 0.12 ], [ 'ginkgo', 0.12 ], [ 'cherry', 0.06 ] ], bushes: [ [ 'shrub', 0.65 ], [ 'rose', 0.35 ] ] } ],
	[ 'bangkok', 13.75, 100.52, 35, { swap: { oak: [ [ 'raintree', 0.4 ], [ 'shower', 0.35 ], [ 'flame', 0.25 ] ] }, bushes: FLOWERY } ],
	[ 'cairo', 30.04, 31.23, 30, { swap: { palm: 'date', olive: 'ficus', oak: 'flame' }, bushes: DRY } ],
	[ 'london', 51.5, - 0.12, 35, { bushes: [ [ 'shrub', 0.55 ], [ 'rose', 0.15 ], [ 'hydrangea', 0.15 ], [ 'azalea', 0.15 ] ] } ],
	// (Great figs in the parks; gums and paperbarks down the terraces, and nothing but gums in the bush.)
	[ 'sydney', - 33.87, 151.2, 40, { swap: { maple: 'gum', olive: 'gum', oak: 'fig', palm: 'date', umbrella: 'gum' }, forest: [ [ 'gum', 0.9 ], [ 'fig', 0.1 ] ], bushes: [ [ 'shrub', 0.5 ], [ 'hibiscus', 0.2 ], [ 'bougainvillea', 0.15 ], [ 'hydrangea', 0.15 ] ] } ],
	// (Planes and elms in its grid; date palms at St Kilda; river red gums along the Yarra.)
	[ 'melbourne', - 37.81, 144.96, 40, { street: [ [ 'plane', 0.55 ], [ 'gum', 0.25 ], [ 'linden', 0.14 ], [ 'date', 0.06 ] ], park: [ [ 'linden', 0.3 ], [ 'gum', 0.34 ], [ 'fig', 0.16 ], [ 'plane', 0.12 ], [ 'date', 0.08 ] ], forest: [ [ 'gum', 1 ] ], bushes: GARDEN } ],
	// (Orange trees and oleanders in the squares.)
	[ 'rome', 41.9, 12.48, 20, { swap: { olive: [ [ 'olive', 0.45 ], [ 'orange', 0.55 ] ], palm: 'date' }, bushes: DRY } ],
	// (Oranges down half the streets of Seville, Valencia and Athens.)
	...[ [ 'seville', 37.39, - 5.99 ], [ 'valencia', 39.47, - 0.38 ], [ 'cordoba', 37.89, - 4.78 ], [ 'malaga', 36.72, - 4.42 ], [ 'athens', 37.98, 23.73 ], [ 'palermo', 38.12, 13.36 ] ].map( ( [ name, lat, lon ] ) => [ name, lat, lon, 15, { street: [ [ 'orange', 0.52 ], [ 'plane', 0.12 ], [ 'jacaranda', name === 'athens' ? 0.04 : 0.14 ], [ 'date', 0.12 ], [ 'ficus', 0.1 ], [ 'olive', name === 'athens' ? 0.1 : 0 ] ], bushes: DRY } ] ),
	// (Planes over the Rambla and the Eixample, golden tipas, date palms by the sea.)
	[ 'barcelona', 41.39, 2.17, 12, { street: [ [ 'plane', 0.66 ], [ 'shower', 0.12 ], [ 'date', 0.1 ], [ 'jacaranda', 0.06 ], [ 'magnolia', 0.06 ] ], bushes: DRY } ],
	[ 'lisbon', 38.72, - 9.14, 15, { street: [ [ 'jacaranda', 0.34 ], [ 'plane', 0.32 ], [ 'linden', 0.2 ], [ 'olive', 0.08 ], [ 'date', 0.06 ] ], bushes: DRY } ],
	// (Live oaks with moss in them meeting over the avenues, magnolias, crepe myrtles, azaleas.)
	[ 'new orleans', 29.95, - 90.08, 25, { street: [ [ 'liveoak', 0.55 ], [ 'myrtle', 0.24 ], [ 'magnolia', 0.13 ], [ 'date', 0.08 ] ], park: [ [ 'liveoak', 0.66 ], [ 'magnolia', 0.14 ], [ 'myrtle', 0.12 ], [ 'palm', 0.08 ] ], forest: [ [ 'liveoak', 0.6 ], [ 'maple', 0.4 ] ], bushes: [ [ 'shrub', 0.45 ], [ 'azalea', 0.4 ], [ 'hydrangea', 0.15 ] ] } ],
	// (Its cherries round the water, and magnolias, crepe myrtles and azaleas.)
	[ 'washington', 38.9, - 77.03, 15, { street: [ [ 'oak', 0.3 ], [ 'linden', 0.24 ], [ 'maple', 0.22 ], [ 'cherry', 0.12 ], [ 'myrtle', 0.12 ] ], park: [ [ 'oak', 0.3 ], [ 'maple', 0.22 ], [ 'cherry', 0.26 ], [ 'magnolia', 0.12 ], [ 'linden', 0.1 ] ], bushes: [ [ 'shrub', 0.55 ], [ 'azalea', 0.45 ] ] } ],
	[ 'las vegas', 36.13, - 115.17, 25, { street: [ [ 'palm', 0.4 ], [ 'date', 0.35 ], [ 'olive', 0.25 ] ], park: [ [ 'date', 0.3 ], [ 'olive', 0.4 ], [ 'palm', 0.3 ] ], bushes: [ [ 'agave', 0.35 ], [ 'oleander', 0.35 ], [ 'shrub', 0.3 ] ] } ],
	// (Rain trees, shower trees and flame trees, coconuts along the sea.)
	[ 'honolulu', 21.31, - 157.83, 30, { street: [ [ 'raintree', 0.2 ], [ 'shower', 0.24 ], [ 'coconut', 0.28 ], [ 'flame', 0.12 ], [ 'royal', 0.16 ] ], park: [ [ 'raintree', 0.28 ], [ 'banyan', 0.18 ], [ 'coconut', 0.34 ], [ 'shower', 0.1 ], [ 'flame', 0.1 ] ], bushes: FLOWERY } ],
	// (Jacarandas over everything.)
	...[ [ 'pretoria', - 25.75, 28.2 ], [ 'johannesburg', - 26.17, 28.04 ] ].map( ( [ name, lat, lon ] ) => [ name, lat, lon, 25, { street: [ [ 'jacaranda', 0.66 ], [ 'plane', 0.2 ], [ 'gum', 0.14 ] ], park: [ [ 'jacaranda', 0.34 ], [ 'gum', 0.3 ], [ 'oak', 0.2 ], [ 'willow', 0.16 ] ], bushes: [ [ 'shrub', 0.5 ], [ 'agave', 0.25 ], [ 'bougainvillea', 0.25 ] ] } ] ),
	[ 'nairobi', - 1.29, 36.82, 25, { street: [ [ 'jacaranda', 0.4 ], [ 'gum', 0.2 ], [ 'flame', 0.15 ], [ 'royal', 0.1 ], [ 'ficus', 0.15 ] ], bushes: FLOWERY } ],
];

// Everywhere else, by its climate: `look` is what looks.js made of it.
function climate( lat, lon, { name } ) {

	const americas = lon < - 30, west = lon < - 113, asia = lon > 95, australia = asia && lat < - 10 && lon > 112;
	const bush = [ [ 'gum', 0.92 ], [ 'umbrella', 0.08 ] ];
	if ( name === 'Tropics' ) {

		const flowering = americas ? [ [ 'flame', 0.45 ], [ 'lapacho', 0.25 ], [ 'ipe', 0.3 ] ] : [ [ 'flame', 0.55 ], [ 'shower', 0.45 ] ];
		if ( australia ) return { street: [ [ 'fig', 0.2 ], [ 'gum', 0.35 ], [ 'flame', 0.2 ], [ 'coconut', 0.25 ] ], park: [ [ 'fig', 0.3 ], [ 'gum', 0.4 ], [ 'coconut', 0.3 ] ], forest: bush, bushes: FLOWERY };
		return { street: [ [ 'coconut', 0.2 ], [ 'royal', 0.14 ], [ 'ficus', 0.24 ], [ 'raintree', 0.16 ], ...flowering.map( ( [ kind, share ] ) => [ kind, share * 0.26 ] ) ],
			park: [ [ 'raintree', 0.24 ], [ 'fig', 0.26 ], [ 'coconut', 0.26 ], [ 'banyan', 0.08 ], ...flowering.map( ( [ kind, share ] ) => [ kind, share * 0.16 ] ) ],
			forest: [ [ 'fig', 0.4 ], [ 'oak', 0.3 ], [ 'banyan', 0.1 ], [ 'coconut', 0.2 ] ], bushes: FLOWERY, sand: { kind: 'coconut', each: 1400 } };

	}

	// (Arizona, New Mexico and Sonora, too green on the map to be taken for the desert they are.)
	if ( ( name === 'Dry subtropics' || name === 'Dry-summer coast' ) && lat > 26 && lat < 36.6 && lon > - 116.5 && lon < - 104 ) return {
		street: [ [ 'palm', 0.34 ], [ 'olive', 0.4 ], [ 'date', 0.1 ], [ 'myrtle', 0.16 ] ], park: [ [ 'olive', 0.5 ], [ 'palm', 0.24 ], [ 'oak', 0.14 ], [ 'cactus', 0.12 ] ], forest: [ [ 'pine', 0.5 ], [ 'olive', 0.5 ] ], sand: null,
		bushes: [ [ 'agave', 0.4 ], [ 'shrub', 0.35 ], [ 'oleander', 0.25 ] ], brush: [ [ 'shrub', 0.4 ], [ 'sage', 0.35 ], [ 'agave', 0.25 ] ],
		...( lat < 34.8 && lon > - 115 && lon < - 109.3 ? { ground: { yard: 0xb4a780, green: 0x93a065, meadow: 0xa8936a, scrub: 0x9a875f, forest: 0x7a7350, dry: 1 }, wild: Object.fromEntries( [ [ 'meadow', 1500 ], [ 'scrub', 1300 ], [ 'bare', 3200 ] ].map( ( [ ground, tree ] ) => [ ground, { tree, sparse: true, mix: [ [ 'cactus', 0.66 ], [ 'olive', 0.34 ] ] } ] ) ) } : {} ),
	};
	if ( name === 'Dry subtropics' ) {

		if ( west ) return { street: [ [ 'palm', 0.46 ], [ 'jacaranda', 0.18 ], [ 'ficus', 0.18 ], [ 'magnolia', 0.08 ], [ 'myrtle', 0.1 ] ], park: [ [ 'palm', 0.24 ], [ 'gum', 0.22 ], [ 'oak', 0.2 ], [ 'jacaranda', 0.16 ], [ 'fig', 0.18 ] ], forest: [ [ 'oak', 0.6 ], [ 'gum', 0.4 ] ], bushes: [ [ 'shrub', 0.35 ], [ 'bougainvillea', 0.3 ], [ 'agave', 0.15 ], [ 'oleander', 0.2 ] ], brush: [ [ 'shrub', 0.6 ], [ 'sage', 0.4 ] ] };
		// (Texas and the Gulf round to the Carolinas.)
		if ( americas && lat > 0 ) return lon > - 106 ? { street: [ [ 'liveoak', 0.42 ], [ 'myrtle', 0.26 ], [ 'magnolia', 0.12 ], [ 'palm', 0.2 ] ], park: [ [ 'liveoak', 0.44 ], [ 'pine', 0.2 ], [ 'magnolia', 0.12 ], [ 'palm', 0.14 ], [ 'myrtle', 0.1 ] ], forest: [ [ 'pine', 0.55 ], [ 'liveoak', 0.45 ] ], sand: null, bushes: [ [ 'shrub', 0.5 ], [ 'azalea', 0.3 ], [ 'oleander', 0.2 ] ] } : { swap: { maple: 'olive' }, bushes: DRY };
		if ( americas ) return { street: [ [ 'jacaranda', 0.24 ], [ 'lapacho', 0.22 ], [ 'shower', 0.18 ], [ 'ficus', 0.22 ], [ 'palm', 0.14 ] ], park: [ [ 'fig', 0.3 ], [ 'lapacho', 0.2 ], [ 'jacaranda', 0.2 ], [ 'gum', 0.18 ], [ 'palm', 0.12 ] ], forest: [ [ 'fig', 0.5 ], [ 'gum', 0.5 ] ], bushes: FLOWERY };
		if ( australia ) return { street: [ [ 'jacaranda', 0.24 ], [ 'gum', 0.36 ], [ 'fig', 0.14 ], [ 'flame', 0.14 ], [ 'palm', 0.12 ] ], park: [ [ 'fig', 0.3 ], [ 'gum', 0.46 ], [ 'jacaranda', 0.14 ], [ 'palm', 0.1 ] ], forest: bush, sand: null, bushes: FLOWERY };
		// (Southern China, Taiwan and Japan's south.)
		if ( asia ) return { street: [ [ 'camphor', 0.36 ], [ 'ficus', 0.26 ], [ 'lapacho', 0.14 ], [ 'royal', 0.14 ], [ 'flame', 0.1 ] ], park: [ [ 'camphor', 0.36 ], [ 'banyan', 0.2 ], [ 'willow', 0.12 ], [ 'royal', 0.16 ], [ 'cherry', 0.16 ] ], forest: [ [ 'camphor', 0.6 ], [ 'pine', 0.4 ] ], sand: null, bushes: EASTERN };
		return lat > 0 ? { street: [ [ 'date', 0.5 ], [ 'ficus', 0.25 ], [ 'neem', 0.25 ] ], park: [ [ 'date', 0.4 ], [ 'neem', 0.3 ], [ 'gum', 0.15 ], [ 'flame', 0.15 ] ], forest: [ [ 'date', 0.5 ], [ 'olive', 0.5 ] ], sand: null, bushes: DRY }
			: { street: [ [ 'jacaranda', 0.5 ], [ 'gum', 0.2 ], [ 'ficus', 0.18 ], [ 'palm', 0.12 ] ], park: [ [ 'gum', 0.34 ], [ 'jacaranda', 0.26 ], [ 'fig', 0.24 ], [ 'palm', 0.16 ] ], forest: [ [ 'gum', 0.5 ], [ 'olive', 0.5 ] ], sand: null, bushes: FLOWERY };

	}

	if ( name === 'Desert' ) {

		// (The Sonoran Desert's cactuses, from Phoenix and Tucson down into Mexico; agaves and yuccas over the rest.)
		if ( americas && lat > 20 && lat < 38 ) return { swap: { maple: 'olive' }, bushes: [ [ 'agave', 0.4 ], [ 'shrub', 0.35 ], [ 'oleander', 0.25 ] ], brush: [ [ 'shrub', 0.4 ], [ 'sage', 0.35 ], [ 'agave', 0.25 ] ],
			...( lat < 34.8 && lat > 26 && lon > - 115 && lon < - 109.3 ? { wild: { scrub: { tree: 1300, mix: [ [ 'cactus', 0.62 ], [ 'olive', 0.38 ] ] }, bare: { tree: 3200, mix: [ [ 'cactus', 0.8 ], [ 'olive', 0.2 ] ] } } } : {} ) };
		if ( australia ) return { swap: { maple: 'gum', cedar: 'gum', pine: 'gum' }, bushes: DRY };
		if ( Math.abs( lat ) < 37 ) return { swap: { palm: 'date', maple: [ [ 'neem', 0.4 ], [ 'olive', 0.25 ], [ 'ficus', 0.35 ] ], pine: 'olive', cedar: 'olive' }, bushes: DRY };
		return {};

	}

	if ( name === 'Dry-summer coast' ) {

		if ( australia ) return { street: [ [ 'gum', 0.4 ], [ 'plane', 0.24 ], [ 'jacaranda', 0.24 ], [ 'date', 0.12 ] ], park: [ [ 'gum', 0.55 ], [ 'fig', 0.25 ], [ 'date', 0.2 ] ], forest: [ [ 'gum', 1 ] ], bushes: DRY };
		if ( west ) return { swap: { maple: [ [ 'plane', 0.3 ], [ 'magnolia', 0.2 ], [ 'myrtle', 0.2 ], [ 'maple', 0.3 ] ] }, bushes: [ [ 'shrub', 0.4 ], [ 'lavender', 0.2 ], [ 'oleander', 0.25 ], [ 'agave', 0.15 ] ] };
		if ( lat < 0 ) return { swap: { maple: [ [ 'gum', 0.45 ], [ 'plane', 0.35 ], [ 'jacaranda', 0.2 ] ], palm: 'date' }, bushes: DRY };
		return { swap: { palm: 'date', olive: lat < 40 ? [ [ 'olive', 0.45 ], [ 'orange', 0.55 ] ] : 'olive' }, bushes: DRY };

	}

	if ( name === 'Temperate' ) {

		if ( australia ) return { street: [ [ 'plane', 0.4 ], [ 'gum', 0.35 ], [ 'cherry', 0.1 ], [ 'maple', 0.15 ] ], park: [ [ 'gum', 0.4 ], [ 'linden', 0.24 ], [ 'maple', 0.2 ], [ 'willow', 0.16 ] ], ...( lon < 160 ? { forest: bush } : {} ), bushes: GARDEN };
		if ( asia ) return lat < 46 ? { street: [ [ 'ginkgo', 0.3 ], [ 'zelkova', 0.24 ], [ 'plane', 0.18 ], [ 'cherry', 0.18 ], [ 'linden', 0.1 ] ], park: [ [ 'zelkova', 0.26 ], [ 'cherry', 0.2 ], [ 'willow', 0.14 ], [ 'maple', 0.2 ], [ 'bonsai', 0.12 ], [ 'ginkgo', 0.08 ] ], bushes: EASTERN } : {};
		return { swap: { ...( lon > - 11 && lon < 32 ? {} : { maple: [ [ 'maple', 0.86 ], [ 'oak', 0.14 ] ] } ), birch: [ [ 'birch', 0.55 ], [ 'willow', 0.45 ] ] }, bushes: GARDEN };

	}

	if ( name === 'India' ) return { swap: { oak: [ [ 'neem', 0.4 ], [ 'raintree', 0.25 ], [ 'shower', 0.2 ], [ 'flame', 0.15 ] ], olive: 'neem' }, bushes: FLOWERY };
	if ( name === 'Rain coast' ) return { bushes: [ [ 'shrub', 0.65 ], [ 'azalea', 0.35 ] ] };
	return {};

}

// A [ kind, share ] list with some of its kinds swapped for others.
function swapped( list, swap ) {

	const sum = new Map();
	for ( const [ kind, share ] of list ) for ( const [ to, part ] of [ swap[ kind ] ?? kind ].flatMap( one => Array.isArray( one ) ? one : [ [ one, 1 ] ] ) ) if ( share * part > 0 ) sum.set( to, ( sum.get( to ) ?? 0 ) + share * part );
	return [ ...sum ];

}

// Which place's plants a spot has, by name; null where it's by the climate.
export const plantsNamed = ( lat, lon ) => PLACES.find( ( [ , la, lo, km ] ) => Math.hypot( ( lat - la ) * 111.2, ( lon - lo ) * 111.2 * Math.cos( la * Math.PI / 180 ) ) < km ) ?? null;

/** looks.js's look with what really grows there. (A wonder's country has its own: not given here.) */
export function planted( look, lat, lon ) {

	const { swap = {}, ...own } = plantsNamed( lat, lon )?.[ 4 ] ?? climate( lat, lon, look ), made = { ...look };
	for ( const where of [ 'street', 'park', 'forest' ] ) made[ where ] = own[ where ]?.filter( ( [ , share ] ) => share > 0 ) ?? swapped( look[ where ], swap );
	if ( look.avenues ) made.avenues = look.avenues.map( avenue => ( { ...avenue, street: swapped( avenue.street, swap ) } ) );
	for ( const part of [ 'bushes', 'brush', 'wild', 'sand', 'ground' ] ) if ( own[ part ] !== undefined ) made[ part ] = own[ part ];
	// (And in the houses' back yards, where district.js would have maples and birches the world over.)
	if ( own.park || own.street || Object.keys( swap ).length ) made.yard = made.park;
	return made;

}
