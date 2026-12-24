// The trees of four American cities, as looks.js has them (its placeLook asks this before its bands of climate): Washington's
// elms, cherries and willow oaks, Boston's maples and lindens, Seattle's planes, maples and firs, New Orleans's live oaks and palms.
// (Kinds are looks.js's: an elm is drawn as its zelkova, a live oak as its broad oak or, over the avenues, its banyan's wide crown.)
export const AMERICAN_LOOKS = {
	washington: {
		name: 'Washington',
		street: [ [ 'oak', 0.4 ], [ 'maple', 0.2 ], [ 'zelkova', 0.18 ], [ 'linden', 0.1 ], [ 'ginkgo', 0.06 ], [ 'cherry', 0.06 ] ],
		park: [ [ 'oak', 0.36 ], [ 'zelkova', 0.26 ], [ 'maple', 0.2 ], [ 'cherry', 0.12 ], [ 'cedar', 0.06 ] ],
		forest: [ [ 'oak', 0.45 ], [ 'maple', 0.35 ], [ 'linden', 0.1 ], [ 'pine', 0.1 ] ],
		each: { park: 270, forest: 85, shrub: 60 }, forests: [], gap: 12.5, bare: 0.2, small: 0.82, under: 0.2,
		avenues: [
			// The elms in rows along the Mall and the long pool; the cherries round the Tidal Basin; the willow oaks of Pennsylvania Avenue; ginkgos in Georgetown.
			{ line: [ 38.8897, - 77.0135, 38.8897, - 77.0330 ], reach: 150, street: [ [ 'zelkova', 1 ] ] },
			{ line: [ 38.8893, - 77.0370, 38.8893, - 77.0490 ], reach: 130, street: [ [ 'zelkova', 0.85 ], [ 'oak', 0.15 ] ] },
			{ line: [ 38.8868, - 77.0400, 38.8850, - 77.0425, 38.8818, - 77.0385, 38.8826, - 77.0345, 38.8860, - 77.0345, 38.8868, - 77.0400 ], reach: 80, street: [ [ 'cherry', 1 ] ] },
			{ line: [ 38.8760, - 77.0330, 38.8690, - 77.0250 ], reach: 130, street: [ [ 'cherry', 0.75 ], [ 'oak', 0.25 ] ] },
			{ line: [ 38.8915, - 77.0150, 38.8960, - 77.0320 ], reach: 32, street: [ [ 'oak', 1 ] ] },
			{ line: [ 38.9050, - 77.0560, 38.9052, - 77.0690 ], reach: 24, street: [ [ 'ginkgo', 0.4 ], [ 'maple', 0.6 ] ] },
		],
		ground: { yard: 0x86a254, green: 0x74a14a, dry: 0.08 },
	},
	boston: {
		name: 'Boston',
		street: [ [ 'maple', 0.34 ], [ 'linden', 0.26 ], [ 'zelkova', 0.14 ], [ 'plane', 0.12 ], [ 'cherry', 0.08 ], [ 'ginkgo', 0.06 ] ],
		park: [ [ 'maple', 0.34 ], [ 'oak', 0.24 ], [ 'zelkova', 0.2 ], [ 'linden', 0.12 ], [ 'cherry', 0.1 ] ],
		forest: [ [ 'oak', 0.4 ], [ 'maple', 0.35 ], [ 'pine', 0.15 ], [ 'birch', 0.1 ] ],
		each: { park: 290, forest: 95, shrub: 60 }, forests: [], gap: 15, bare: 0.34, small: 0.72, under: 0.2,
		avenues: [
			// The elms down the middle of Commonwealth Avenue; its magnolias and cherries by the doors of Marlborough Street; planes along the river.
			{ line: [ 42.3540, - 71.0715, 42.3490, - 71.0890 ], reach: 26, street: [ [ 'zelkova', 0.8 ], [ 'cherry', 0.2 ] ] },
			{ line: [ 42.3548, - 71.0735, 42.3505, - 71.0890 ], reach: 14, street: [ [ 'cherry', 0.6 ], [ 'maple', 0.4 ] ] },
			{ line: [ 42.3590, - 71.0735, 42.3545, - 71.0790, 42.3520, - 71.0900 ], reach: 60, street: [ [ 'plane', 0.4 ], [ 'maple', 0.3 ], [ 'cherry', 0.3 ] ] },
		],
		ground: { yard: 0x83a153, green: 0x73a04a, dry: 0.06 },
	},
	seattle: {
		name: 'Seattle',
		street: [ [ 'maple', 0.42 ], [ 'plane', 0.2 ], [ 'cherry', 0.16 ], [ 'linden', 0.12 ], [ 'birch', 0.05 ], [ 'pine', 0.05 ] ],
		park: [ [ 'fir', 0.28 ], [ 'maple', 0.34 ], [ 'cedar', 0.16 ], [ 'cherry', 0.12 ], [ 'oak', 0.1 ] ],
		forest: [ [ 'fir', 0.4 ], [ 'cedar', 0.25 ], [ 'maple', 0.35 ] ],
		each: { park: 260, forest: 70, shrub: 45 }, forests: [], gap: 14, bare: 0.3, small: 0.74, under: 0.4,
		avenues: [
			// The planes over First Avenue and Occidental Square in Pioneer Square, and along Fifth.
			{ line: [ 47.5985, - 122.3341, 47.6035, - 122.3355, 47.6075, - 122.3390 ], reach: 60, street: [ [ 'plane', 1 ] ] },
			{ line: [ 47.6055, - 122.3305, 47.6130, - 122.3375 ], reach: 26, street: [ [ 'plane', 0.6 ], [ 'maple', 0.4 ] ] },
		],
		ground: { yard: 0x7da04c, green: 0x6d9f48, dry: 0.04 },
	},
	neworleans: {
		name: 'New Orleans',
		street: [ [ 'oak', 0.62 ], [ 'maple', 0.12 ], [ 'palm', 0.14 ], [ 'jacaranda', 0.04 ], [ 'cherry', 0.08 ] ],
		park: [ [ 'oak', 0.5 ], [ 'banyan', 0.2 ], [ 'palm', 0.14 ], [ 'cypress', 0.06 ], [ 'maple', 0.1 ] ],
		forest: [ [ 'oak', 0.5 ], [ 'maple', 0.3 ], [ 'cypress', 0.2 ] ],
		each: { park: 300, forest: 95, shrub: 50 }, forests: [], gap: 15, bare: 0.3, small: 0.74, under: 0.3,
		avenues: [
			// The palms along Canal Street and the riverfront; the live oaks that meet over St Charles Avenue and Esplanade; and hardly a tree in the French Quarter but its courts' palms.
			{ line: [ 29.9497, - 90.0645, 29.9600, - 90.0790 ], reach: 32, street: [ [ 'palm', 1 ] ] },
			{ line: [ 29.9430, - 90.0715, 29.9340, - 90.0810, 29.9260, - 90.0960, 29.9200, - 90.1130, 29.9330, - 90.1310 ], reach: 34, street: [ [ 'banyan', 0.6 ], [ 'oak', 0.4 ] ] },
			{ line: [ 29.9610, - 90.0575, 29.9760, - 90.0760 ], reach: 30, street: [ [ 'banyan', 0.5 ], [ 'oak', 0.5 ] ] },
			{ line: [ 29.9500, - 90.0630, 29.9580, - 90.0600 ], reach: 60, street: [ [ 'palm', 0.7 ], [ 'oak', 0.3 ] ] },
			{ line: [ 29.9545, - 90.0690, 29.9620, - 90.0595 ], reach: 330, street: [ [ 'palm', 0.8 ], [ 'cherry', 0.2 ] ] },
		],
		ground: { yard: 0x7f9f4c, green: 0x70a248, dry: 0.06 },
	},
};
