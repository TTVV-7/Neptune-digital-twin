// The trees of Montreal, Philadelphia, Honolulu and San Diego, as looks-america.js has four others' (looks.js asks both).
// (Kinds are looks.js's: a honey locust is drawn as its linden, a monkeypod as its banyan or its broad umbrella, a gum as its olive.)
export const NORTHERN_LOOKS = {
	montreal: {
		name: 'Montreal',
		street: [ [ 'maple', 0.46 ], [ 'linden', 0.24 ], [ 'zelkova', 0.14 ], [ 'ginkgo', 0.06 ], [ 'cherry', 0.06 ], [ 'birch', 0.04 ] ],
		park: [ [ 'maple', 0.5 ], [ 'linden', 0.16 ], [ 'oak', 0.16 ], [ 'spruce', 0.1 ], [ 'birch', 0.08 ] ],
		forest: [ [ 'maple', 0.55 ], [ 'oak', 0.25 ], [ 'birch', 0.1 ], [ 'pine', 0.1 ] ],
		each: { park: 260, forest: 80, shrub: 55 }, forests: [], gap: 11, bare: 0.24, small: 0.8, under: 0.3,
		ground: { yard: 0x7fa04f, green: 0x6e9e48, dry: 0.05 },
	},
	philadelphia: {
		name: 'Philadelphia',
		street: [ [ 'plane', 0.24 ], [ 'maple', 0.26 ], [ 'linden', 0.2 ], [ 'cherry', 0.12 ], [ 'ginkgo', 0.1 ], [ 'zelkova', 0.08 ] ],
		park: [ [ 'oak', 0.34 ], [ 'plane', 0.24 ], [ 'maple', 0.24 ], [ 'cherry', 0.12 ], [ 'linden', 0.06 ] ],
		forest: [ [ 'oak', 0.45 ], [ 'maple', 0.35 ], [ 'plane', 0.1 ], [ 'pine', 0.1 ] ],
		each: { park: 270, forest: 85, shrub: 60 }, forests: [], gap: 15, bare: 0.5, small: 0.68, under: 0.25,
		avenues: [
			// The Parkway's oaks and planes in four rows; the cherries by the river; Rittenhouse Square and Independence Mall.
			{ line: [ 39.9560, - 75.1680, 39.9640, - 75.1790 ], reach: 60, street: [ [ 'plane', 0.5 ], [ 'oak', 0.5 ] ] },
			{ line: [ 39.9690, - 75.1880, 39.9840, - 75.2000 ], reach: 70, street: [ [ 'cherry', 0.6 ], [ 'plane', 0.4 ] ] },
		],
		ground: { yard: 0x86a254, green: 0x74a14a, dry: 0.08 },
	},
	honolulu: {
		name: 'Honolulu',
		street: [ [ 'coconut', 0.36 ], [ 'umbrella', 0.2 ], [ 'oak', 0.18 ], [ 'royal', 0.14 ], [ 'jacaranda', 0.06 ], [ 'banyan', 0.06 ] ],
		park: [ [ 'banyan', 0.26 ], [ 'umbrella', 0.24 ], [ 'coconut', 0.32 ], [ 'oak', 0.1 ], [ 'royal', 0.08 ] ],
		forest: [ [ 'oak', 0.5 ], [ 'banyan', 0.2 ], [ 'umbrella', 0.2 ], [ 'coconut', 0.1 ] ],
		each: { park: 260, forest: 85, shrub: 40 }, forests: [], gap: 14, bare: 0.4, small: 0.76, under: 0.4,
		avenues: [
			// Kalākaua Avenue and the beach, Ala Moana Park: coconut palms. The palace's grounds: monkeypods and banyans. Royal palms up Royal Palm Drive's kind of street, by the capitol.
			{ line: [ 21.2850, - 157.8370, 21.2770, - 157.8270, 21.2705, - 157.8225 ], reach: 60, street: [ [ 'coconut', 0.85 ], [ 'banyan', 0.15 ] ] },
			{ line: [ 21.2915, - 157.8540, 21.2895, - 157.8440 ], reach: 120, street: [ [ 'coconut', 0.6 ], [ 'umbrella', 0.4 ] ] },
			{ line: [ 21.3080, - 157.8600, 21.3060, - 157.8575 ], reach: 110, street: [ [ 'umbrella', 0.5 ], [ 'banyan', 0.2 ], [ 'royal', 0.3 ] ] },
		],
		ground: { yard: 0x86a052, green: 0x6fa548, forest: 0x4a6a34, scrub: 0x7d8248, dry: 0.18 },
	},
	sandiego: {
		name: 'San Diego',
		street: [ [ 'palm', 0.36 ], [ 'jacaranda', 0.2 ], [ 'olive', 0.22 ], [ 'maple', 0.12 ], [ 'umbrella', 0.1 ] ],
		park: [ [ 'olive', 0.34 ], [ 'palm', 0.24 ], [ 'umbrella', 0.16 ], [ 'oak', 0.16 ], [ 'jacaranda', 0.1 ] ],
		forest: [ [ 'olive', 0.55 ], [ 'oak', 0.25 ], [ 'umbrella', 0.2 ] ],
		each: { park: 300, forest: 180, shrub: 60 }, forests: [], gap: 16, bare: 0.45, small: 0.72, under: 0.2,
		avenues: [
			// Harbor Drive and the convention center: tall fan palms. Fifth Avenue's small ficus. El Prado's trees. Orange Avenue's palms and pines.
			{ line: [ 32.7260, - 117.1720, 32.7130, - 117.1725, 32.7050, - 117.1610 ], reach: 60, street: [ [ 'palm', 1 ] ] },
			{ line: [ 32.7065, - 117.1602, 32.7160, - 117.1602 ], reach: 24, street: [ [ 'maple', 0.6 ], [ 'jacaranda', 0.4 ] ] },
			{ line: [ 32.6980, - 117.1730, 32.6810, - 117.1790 ], reach: 30, street: [ [ 'palm', 0.6 ], [ 'umbrella', 0.4 ] ] },
		],
		ground: { yard: 0xa09a62, green: 0x74994c, forest: 0x666c40, scrub: 0x857e4e, meadow: 0xa8985c, dry: 0.5 },
	},
};
