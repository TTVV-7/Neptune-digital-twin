// The world's famous natural and ancient places: ones known for their land rather than their buildings. Each has its
// real country round it, shape and colours, out to the horizon (wonder-land.js), made ahead of time by
// scripts/wonders/bake.py from open elevation tiles and Copernicus Sentinel-2's measured colours; the squares
// built from the map (place.js) lie in it at one height for all of it and are coloured as it is.
// Plain data and sums only: the page, the background workers and node all read it.
//
//   at, level   its middle, and the real height (m) that's the game's 0: its water, or its lowest ground
//   reach       how far (m) from its middle a drive can start and have it
//   calm        nothing of a town's at its roadsides: no sidewalks, lamps, hydrants
//   kinds       what the map's kinds of ground are there instead (place.js's names)
//   trees       what grows there, as looks.js has it
//   strata      its cliffs' layers, from the lowest up: [ the height (m) each starts at, its colour, how steep it stands (0 to 1) ]
//   dip         how much (m to the metre) those rise to the east and to the north, from its middle
//   ledges      how much its slopes step (0 to 1)
//   rim         a drive starts at the edge, looking out over it
//   low         its buildings are no higher than this (m), whatever the map guesses
//   pads        level spots cut for a car to stand on: [ m east, m north, how far round ]
//   woods       the trees past the planted ones (wonder-woods.js)
//   water       its lake's or river's colours: deep, shallow, bed (water.js)
//   rapids      its high water isn't level: drawn with the land (wonder-ground.js), not as lakes
//   brush       how much low brush stipples its ground (0 to 1)
//   crowns      how much of its ground's dark green is trees, drawn each apart, rather than dark meadow (0 to 1; 1 where not said)
//   own         its built squares take its own heights (put right by scripts/wonders/mend.py), not the elevation tiles'
//   clears      where the map's buildings are left out, for its own (wonder-models.js): [ west, south, east, north ], m from its middle
//   views       lines kept clear of trees, so it's seen from its starts: [ from east, north, to east, north, m each side ], m from its middle
//   falls       (in <id>.json, from scripts/wonders/mend.py) its waterfalls: each the line of its lip ([ m east, m north ], the drop on its left), how thick the water is (0 to 1),
//               how far out it lands (m), how much mist, and its top and foot (m over the level) where the land's own aren't right
//   drive       a famous road runs through it, drawn whole (drive-build.js): `pass`, `coast` or `race`
//   slopes      how steeply the land's banked down from that road, and cut up over it (m to the metre; 1.05 and 1.25)
//   masonry     that road's bridges are of stone, on round arches; stone: the shade of it (times the walls' own)
//   sea         its land goes down under the sea, rather than ending at it
//   starts      or at the nearest of these within 1.2 km: [ latitude, longitude, heading ]
//   near        or within this (m)
//   towns       squares of the map this near these keep their sidewalks, their lamps and the map's own kinds of ground: [ latitude, longitude, m ]
export const WONDERS = [
	{
		id: 'grand-canyon', name: 'Grand Canyon', at: [ 36.0850, - 112.1250 ], level: 690, reach: 12000, calm: true,
		kinds: { land: 'bare', green: 'scrub', meadow: 'scrub', crop: 'scrub' },
		trees: {
			name: 'Canyon rim', street: [ [ 'fir', 0.2 ], [ 'juniper', 0.8 ] ], park: [ [ 'juniper', 0.9 ], [ 'fir', 0.1 ] ], forest: [ [ 'juniper', 0.84 ], [ 'fir', 0.16 ] ],
			bush: 'sage', cliffs: 0.75, stone: 0xb8a283, wild: { bare: { tree: 2600, mix: [ [ 'juniper', 1 ] ], shrub: 160, rock: 900 }, rock: { shrub: 500, rock: 500 }, scrub: { tree: 900, shrub: 60, grass: 200, rock: 2500 } },
			each: { park: 260, forest: 150, shrub: 90 }, forests: [], gap: 0, bare: 1, small: 0.7, under: 0.3, short: 0.5,
			ground: { yard: 0xa08a66, green: 0x7d7a4c, forest: 0x6a5f42, scrub: 0x94805a, bare: 0xb0946c, rock: 0xb59a78, dry: 1 },
		},
		// (Vishnu Schist, Tapeats, Bright Angel, Muav, Redwall, Supai, Hermit, Coconino, Toroweap, Kaibab.)
		strata: [ [ 0, 0x5a4a44, 0.5 ], [ 1075, 0x7d5f4a, 0.9 ], [ 1130, 0x8f8568, 0.1 ], [ 1230, 0xa08a6c, 0.5 ], [ 1330, 0xa85c3a, 1 ], [ 1490, 0x9e4c30, 0.6 ], [ 1770, 0x91402a, 0.2 ], [ 1860, 0xe0c898, 1 ], [ 1960, 0xba9f76, 0.4 ], [ 2030, 0xe0c696, 0.8 ], [ 2560, 0xe0c696, 0.8 ] ],
		dip: [ 0, 0.018 ], ledges: 1, rim: true, low: 9, brush: 1,
	},
	{
		id: 'niagara', name: 'Niagara Falls', at: [ 43.0795, - 79.0750 ], level: 94, reach: 6000, calm: false, own: true, rapids: true, water: [ 0x0a3634, 0x2c7a6c, 0x66745c ],
		woods: { shape: 'round', many: 26000, tall: [ 9, 17 ], wide: 6.5, reach: 6000, below: 900, colour: 0x3f5a2c }, brush: 0.2,
		trees: {
			name: 'Niagara', street: [ [ 'maple', 0.6 ], [ 'linden', 0.25 ], [ 'oak', 0.15 ] ], park: [ [ 'maple', 0.5 ], [ 'oak', 0.3 ], [ 'spruce', 0.2 ] ], forest: [ [ 'maple', 0.5 ], [ 'oak', 0.4 ], [ 'birch', 0.1 ] ],
			each: { park: 420, forest: 110 }, forests: [], gap: 0.25, bare: 0, small: 1, under: 0.2, cliffs: 0.9, stone: 0x8d8778,
			ground: { yard: 0x7f8f56, green: 0x6f8a45, forest: 0x4d6236, dry: 0 },
			wild: { bare: { tree: 0, shrub: 0, tuft: 0, rock: 0 } },
		},
		starts: [ [ 43.07970, - 79.07810, 124 ], [ 43.08427, - 79.07692, 84 ] ],
		pads: [ [ - 252, 22, 13 ] ],
		views: [ [ - 262, 32, 20, - 180, 90 ], [ - 262, 32, 440, 590, 60 ], [ - 160, 530, 440, 590, 80 ] ],
	},
	{
		id: 'yosemite', name: 'Yosemite Valley', at: [ 37.7350, - 119.5850 ], level: 550, reach: 12000, calm: true, low: 9,
		woods: { shape: 'fir', many: 60000, tall: [ 22, 42 ], wide: 5.5, reach: 7600, below: 620, colour: 0x2c4a2c },
		kinds: { land: 'meadow', green: 'meadow', crop: 'meadow' },
		trees: {
			name: 'Sierra valley', street: [ [ 'fir', 0.6 ], [ 'pine', 0.2 ], [ 'oak', 0.2 ] ], park: [ [ 'fir', 0.6 ], [ 'oak', 0.4 ] ], forest: [ [ 'fir', 0.62 ], [ 'spruce', 0.26 ], [ 'oak', 0.12 ] ],
			each: { park: 300, forest: 62, shrub: 260 }, forests: [], gap: 0, bare: 0.6, small: 1, under: 0.3, cliffs: 1.1, stone: 0xb3aea4,
			ground: { yard: 0x7c7a4e, green: 0x76824a, forest: 0x5a5138, scrub: 0x7d7a50, bare: 0xa8a294, rock: 0xb2ada3, dry: 0.4 },
		},
		starts: [ [ 37.74668, - 119.58954, 91 ], [ 37.71575, - 119.67710, 62 ], [ 37.72560, - 119.63060, 335 ] ],
		views: [ [ - 470, 1300, 500, 1285, 40 ], [ - 8110, - 2150, - 7700, - 1930, 60 ] ],
	},
	{
		id: 'giza', name: 'Pyramids of Giza', at: [ 29.9770, 31.1325 ], level: 16, reach: 3200, calm: true, own: true, brush: 0.06,
		kinds: { land: 'bare', green: 'bare', scrub: 'bare', rock: 'bare' },
		trees: {
			name: 'Giza', street: [ [ 'palm', 0.7 ], [ 'olive', 0.3 ] ], park: [ [ 'palm', 0.8 ], [ 'olive', 0.2 ] ], forest: [ [ 'palm', 1 ] ],
			each: { park: 900, forest: 400 }, forests: [], gap: 0.6, bare: 1, small: 0.8, under: 0, cliffs: 0.8, stone: 0xc4a87c,
			wild: { bare: { rock: 1400, shrub: 60000 } },
			ground: { yard: 0xc2a679, green: 0x9a915a, forest: 0x9a8a5c, scrub: 0xbfa277, bare: 0xcbab7b, rock: 0xc4a67a, dry: 1 },
		},
		// (Before the Sphinx; the rise to the south-west with all three in a row.)
		starts: [ [ 29.97530, 31.13880, 273 ], [ 29.96960, 31.12190, 44 ] ],
		clears: [ [ - 760, - 760, 610, 430 ], [ - 1020, 20, - 690, 220 ] ],
	},
	{
		id: 'machu-picchu', name: 'Machu Picchu', at: [ - 13.1631, - 72.5450 ], level: 1200, reach: 6000, calm: true, own: true, low: 12, brush: 0.12,
		woods: { shape: 'round', many: 50000, tall: [ 9, 17 ], wide: 7.5, reach: 5200, below: 1500, colour: 0x3a5428 },
		kinds: { land: 'meadow', green: 'meadow', crop: 'meadow' },
		trees: {
			name: 'Cloud forest', street: [ [ 'oak', 0.6 ], [ 'maple', 0.4 ] ], park: [ [ 'oak', 0.6 ], [ 'maple', 0.4 ] ], forest: [ [ 'oak', 0.5 ], [ 'maple', 0.35 ], [ 'banyan', 0.15 ] ],
			each: { park: 500, forest: 70, shrub: 60 }, forests: [], gap: 0, bare: 0.3, small: 0.8, under: 0.5, short: 0.75, stone: 0x9b978c,
			ground: { yard: 0x6f8a3c, green: 0x6f8a3c, forest: 0x46582c, scrub: 0x687a3c, bare: 0x8a8468, rock: 0x8f8c82, dry: 0 },
		},
		starts: [ [ - 13.16534, - 72.54465, 347 ] ],
		views: [ [ 36, - 256, 0, 200, 60 ] ],
		pads: [ [ 38, - 253, 19 ] ],
		clears: [ [ - 190, - 205, 190, 190 ] ],
	},
	// The famous drives (drive: `pass`, `coast` or `race`): each a road drawn whole from scripts/wonders/drives.py's file of it (drive-roads.js,
	// drive-build.js). top: what its highest point's called; arches: by the number of each of its bridges, how wide (m) an arch it stands on
	// and how high that is, and how far apart its columns are; bridges: what those are called.
	{
		id: 'stelvio', name: 'Stelvio Pass', at: [ 46.5400, 10.4700 ], level: 1200, reach: 5600, calm: true, own: true, low: 16, brush: 0.12, crowns: 0.12, drive: 'pass', top: 'Passo dello Stelvio',
		woods: { shape: 'fir', many: 40000, tall: [ 12, 24 ], wide: 4.5, reach: 6500, below: 960, colour: 0x2c4427 },
		kinds: { land: 'meadow', green: 'meadow', crop: 'meadow', snow: 'scrub', frost: 'forest', tundra: 'scrub' },
		trees: {
			name: 'High Alps', street: [ [ 'spruce', 0.7 ], [ 'fir', 0.3 ] ], park: [ [ 'spruce', 0.7 ], [ 'fir', 0.3 ] ], forest: [ [ 'spruce', 0.6 ], [ 'fir', 0.4 ] ],
			each: { park: 420, forest: 74, shrub: 260 }, forests: [], gap: 0.1, bare: 0.8, small: 0.9, under: 0.25, cliffs: 0.9, stone: 0x99958c,
			wild: { bare: { tree: 0, shrub: 3000, rock: 420 }, rock: { shrub: 4000, rock: 260 }, scrub: { tree: 0, shrub: 420, grass: 90, rock: 700 }, meadow: { tree: 0, rock: 1500 } },
			ground: { yard: 0x7d8450, green: 0x748048, forest: 0x4e5a34, scrub: 0x83825a, bare: 0x9a958a, rock: 0x9b968d, dry: 0.3 },
		},
		// (Below the great stack of hairpins, looking up it; the pass itself, looking down it.)
		starts: [ [ 46.533509, 10.481822, - 98 ], [ 46.529419, 10.450294, 74 ], [ 46.557526, 10.514574, - 150 ] ],
	},
	{
		id: 'big-sur', name: 'Big Sur', at: [ 36.3650, - 121.8950 ], level: 0, reach: 6000, calm: true, own: true, low: 9, brush: 0.45, crowns: 0.2, drive: 'coast', sea: true, water: [ 0x07303f, 0x2a7f86, 0x8f8b6c ],
		kinds: { land: 'scrub', green: 'scrub', crop: 'meadow', forest: 'scrub', snow: 'scrub' },
		trees: {
			name: 'Central Coast', street: [ [ 'cypress', 0.6 ], [ 'pine', 0.4 ] ], park: [ [ 'cypress', 0.5 ], [ 'pine', 0.3 ], [ 'oak', 0.2 ] ], forest: [ [ 'fir', 0.5 ], [ 'pine', 0.3 ], [ 'oak', 0.2 ] ],
			bush: 'sage', each: { park: 700, forest: 90, shrub: 70 }, forests: [], gap: 0.2, bare: 0.6, small: 0.9, under: 0.3, cliffs: 0.8, stone: 0x8c8374,
			wild: { bare: { tree: 0, shrub: 220, rock: 900 }, rock: { shrub: 500, rock: 500 }, scrub: { tree: 5200, mix: [ [ 'cypress', 0.5 ], [ 'pine', 0.3 ], [ 'oak', 0.2 ] ], shrub: 46, grass: 70, rock: 2600 }, meadow: { tree: 0, shrub: 300, grass: 60 } },
			ground: { yard: 0x8a8a52, green: 0x7a8248, forest: 0x4f5a34, scrub: 0x7f7f4c, bare: 0xa08f6c, rock: 0x8f8472, dry: 0.5 },
		},
		arches: { 1: { wide: 98, rise: 36, gap: 12 }, 2: { wide: 73, rise: 20, gap: 9.5 }, 3: { wide: 46, rise: 14, gap: 8 } },
		bridges: { 0: 'Little Sur River', 1: 'Bixby Creek', 2: 'Rocky Creek', 3: 'Garrapata Creek' },
		// (Coming up to Bixby Creek; Rocky Creek; Little Sur; Garrapata.)
		starts: [ [ 36.369475, - 121.90188, - 4 ], [ 36.37444, - 121.90487, 17 ], [ 36.331797, - 121.890859, 38 ], [ 36.415215, - 121.914365, 1 ] ],
	},
	{
		id: 'amalfi-coast', name: 'Amalfi Coast', at: [ 40.6215, 14.5430 ], level: 0, reach: 7000, near: 400, towns: [ [ 40.6290, 14.4850, 1000 ], [ 40.6345, 14.6030, 1000 ] ], calm: true, own: true, low: 16, brush: 0.8, crowns: 0.6, drive: 'pass', sea: true, water: [ 0x052a4a, 0x1f7f9c, 0x8f8b6c ],
		// (Its banks and its cuts stand steep; its bridges are stone arches; the stone's own shade.)
		slopes: [ 1.5, 2.2 ], masonry: true, stone: [ 1.5, 1.45, 1.35 ],
		kinds: { land: 'scrub', green: 'scrub', crop: 'meadow', snow: 'scrub' },
		trees: {
			name: 'Amalfi Coast', street: [ [ 'pine', 0.4 ], [ 'cypress', 0.3 ], [ 'olive', 0.3 ] ], park: [ [ 'olive', 0.4 ], [ 'pine', 0.3 ], [ 'cypress', 0.3 ] ], forest: [ [ 'pine', 0.5 ], [ 'oak', 0.4 ], [ 'cypress', 0.1 ] ],
			bush: 'sage', each: { park: 420, forest: 130, shrub: 60 }, forests: [], gap: 0.2, bare: 0.3, small: 0.8, under: 0.3, cliffs: 0.8, stone: 0xa39c8c,
			wild: { bare: { tree: 0, shrub: 220, rock: 700 }, rock: { shrub: 300, rock: 400 }, scrub: { tree: 420, mix: [ [ 'olive', 0.35 ], [ 'oak', 0.3 ], [ 'pine', 0.25 ], [ 'cypress', 0.1 ] ], shrub: 26, grass: 160, rock: 1400 }, meadow: { tree: 400, mix: [ [ 'olive', 1 ] ], shrub: 300, grass: 60 } },
			ground: { yard: 0x7f8250, green: 0x6f7a45, forest: 0x4b5834, scrub: 0x70753f, bare: 0xa39a86, rock: 0xa09a8c, dry: 0.4 },
		},
		arches: { 11: { wide: 24.4 } },
		bridges: { 11: 'Fiordo di Furore' },
		views: [ [ 940, - 1000, 965, - 780, 24 ] ],
		// (The fjord at Furore; the cliffs east of Positano; Praiano; coming down to Amalfi.)
		starts: [ [ 40.61394, 14.55366, 80 ], [ 40.62535, 14.49952, 300 ], [ 40.61491, 14.52252, 244 ], [ 40.62740, 14.59042, 60 ] ],
	},
	{
		id: 'nordschleife', name: 'Nordschleife', at: [ 50.3560, 6.9650 ], level: 280, reach: 5600, calm: true, own: true, low: 16, brush: 0.05, crowns: 0.25, drive: 'race',
		woods: { shape: 'round', many: 60000, tall: [ 13, 24 ], wide: 6.5, reach: 6500, below: 480, colour: 0x3a5528 },
		trees: {
			name: 'Eifel', street: [ [ 'birch', 0.4 ], [ 'maple', 0.6 ] ], park: [ [ 'oak', 0.4 ], [ 'birch', 0.3 ], [ 'spruce', 0.3 ] ], forest: [ [ 'spruce', 0.42 ], [ 'oak', 0.3 ], [ 'maple', 0.16 ], [ 'birch', 0.12 ] ],
			each: { park: 420, forest: 58, shrub: 160 }, forests: [], gap: 0.05, bare: 0, small: 1, under: 0.35, stone: 0x86827a,
			ground: { yard: 0x7a8f4a, green: 0x6d8a40, forest: 0x46592e, scrub: 0x768446, dry: 0 },
		},
		// (By the pits; the jumps at Flugplatz; coming up to the bend with the concrete gutter.)
		starts: [ [ 50.339892, 6.955393, - 148 ], [ 50.345211, 6.926386, - 39 ], [ 50.372860, 6.987264, - 130 ] ],
	},
	{
		id: 'spa', name: 'Spa-Francorchamps', at: [ 50.4372, 5.9714 ], level: 300, reach: 5600, calm: true, own: true, low: 18, brush: 0.05, crowns: 0.25, drive: 'race',
		woods: { shape: 'round', many: 50000, tall: [ 13, 25 ], wide: 6.5, reach: 6500, below: 480, colour: 0x37522a },
		trees: {
			name: 'Ardennes', street: [ [ 'birch', 0.4 ], [ 'maple', 0.6 ] ], park: [ [ 'oak', 0.4 ], [ 'birch', 0.3 ], [ 'spruce', 0.3 ] ], forest: [ [ 'spruce', 0.55 ], [ 'oak', 0.3 ], [ 'birch', 0.15 ] ],
			each: { park: 420, forest: 58, shrub: 160 }, forests: [], gap: 0.05, bare: 0, small: 1, under: 0.35, stone: 0x86827a,
			ground: { yard: 0x7a8f4a, green: 0x6d8a40, forest: 0x46592e, scrub: 0x768446, dry: 0 },
		},
		// (The line, before La Source; coming down to Eau Rouge.)
		starts: [ [ 50.44360, 5.96558, - 30 ], [ 50.444311, 5.968055, 139 ] ],
	},
];

const R = 6371008.8, RAD = Math.PI / 180;

/** The one a drive that starts at ( lat, lon ) is in, or null; by: how many times further out than that, for the squares joined on to it. */
export function wonderAt( lat, lon, by = 1 ) {

	for ( const wonder of WONDERS ) if ( Math.hypot( ( lon - wonder.at[ 1 ] ) * Math.cos( lat * RAD ), lat - wonder.at[ 0 ] ) * RAD * R < wonder.reach * by ) return wonder;
	return null;

}

/** Is a square with its middle at ( lat, lon ) one of a wonder's towns? */
export const inTown = ( wonder, lat, lon ) => !! wonder?.towns?.some( ( [ la, lo, reach ] ) => Math.hypot( ( lon - lo ) * Math.cos( lat * RAD ), lat - la ) * RAD * R < reach );

export const wonderOf = id => WONDERS.find( wonder => wonder.id === id ) ?? null;

/** Its look, in looks.js's own form. */
export const wonderLook = wonder => ( { ...wonder.trees, wonder: wonder.id, calm: !! wonder.calm, ground: { ...wonder.trees.ground, wonder: wonder.id } } );

/** Where a place's middle is from the wonder's own (m east and north, on the place's flat map), and how much wider the wonder's is drawn on that. */
export function offsetOf( wonder, [ lat, lon ], cos = Math.cos( lat * RAD ) ) {

	return { east: ( lon - wonder.at[ 1 ] ) * RAD * R * cos, north: ( lat - wonder.at[ 0 ] ) * RAD * R, wide: cos / Math.cos( wonder.at[ 0 ] * RAD ) };

}

/** Heights packed by scripts/wonders/bake.py (each the step from the one west of it, low bytes then high): metres over the wonder's level. */
export function unpackHeights( buffer, { side, scale } ) {

	const n = side * side, bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array( buffer );
	if ( bytes.length !== n * 2 ) throw new Error( 'a wonder cut short' );
	const heights = new Float32Array( n );
	let down = 0;
	for ( let r = 0; r < side; r ++ ) {

		let at = 0;
		for ( let c = 0; c < side; c ++ ) {

			const i = r * side + c, step = ( bytes[ i ] | bytes[ n + i ] << 8 ) << 16 >> 16;
			at = c ? at + step : ( down += step );
			heights[ i ] = at * scale;

		}

	}

	return heights;

}

/** A grid's height at a spot, m east and north of its middle; beyond its edge, the edge's. */
export function heightIn( { heights, side, half }, east, north ) {

	const step = 2 * half / ( side - 1 ), x = Math.min( side - 1.001, Math.max( 0, ( east + half ) / step ) ), y = Math.min( side - 1.001, Math.max( 0, ( half - north ) / step ) );
	const c = Math.floor( x ), r = Math.floor( y ), fx = x - c, fy = y - r, i = r * side + c;
	return ( heights[ i ] * ( 1 - fx ) + heights[ i + 1 ] * fx ) * ( 1 - fy ) + ( heights[ i + side ] * ( 1 - fx ) + heights[ i + side + 1 ] * fx ) * fy;

}

// How a slope steps: its ledges and the cliffs between, too small for the elevation's own 28 m. The same sums on the graphics card (STEPS), so that a built square meets the land round it.
const RISE = 38;
/** How much higher (m) a spot stands for its ledges: at a real height, on a slope (m to the metre), m east and north of the wonder's middle. */
export function ledge( height, slope, east, north ) {

	const k = Math.min( 1, Math.max( 0, ( slope - 0.4 ) / 0.45 ) );
	if ( ! k ) return 0;
	const wander = 9 * Math.sin( east / 61 + 1.9 * Math.sin( north / 47 ) ) + 6 * Math.sin( north / 29 + 1.3 * Math.sin( east / 23 ) );
	const t = ( height + wander ) / RISE, f = t - Math.floor( t ), g = f < 0.68 ? f * 0.36 : 0.2448 + ( f - 0.68 ) * 2.36;
	return ( g - f ) * RISE * k * k * ( 3 - 2 * k ) + wander * 0.35 * k;

}
export const STEPS = /* glsl */`
float wonderLedge( highp float height, float slope, highp vec2 spot ) {
	float k = clamp( ( slope - 0.4 ) / 0.45, 0.0, 1.0 );
	float wander = 9.0 * sin( spot.x / 61.0 + 1.9 * sin( spot.y / 47.0 ) ) + 6.0 * sin( spot.y / 29.0 + 1.3 * sin( spot.x / 23.0 ) );
	float f = fract( ( height + wander ) / ${ RISE.toFixed( 1 ) } ), g = f < 0.68 ? f * 0.36 : 0.2448 + ( f - 0.68 ) * 2.36;
	return ( g - f ) * ${ RISE.toFixed( 1 ) } * k * k * ( 3.0 - 2.0 * k ) + wander * 0.35 * k;
}
`;

/** The ledges cut into a square's own heights (rows from the north, over the wonder's level), `spacing` m apart from `east`, `north` of its middle. */
export function cutLedges( wonder, heights, { columns, rows, spacing, east, north, wide = 1 } ) {

	// (Level spots to stop on, the slope easing into them.)
	for ( const [ e, n, reach ] of wonder.pads ?? [] ) {

		const c0 = ( e * wide - east ) / spacing, r0 = ( north - n ) / spacing, far = reach * 2 / spacing;
		if ( c0 < 0 || r0 < 0 || c0 > columns - 1 || r0 > rows - 1 ) continue;
		const level = heights[ Math.round( r0 ) * columns + Math.round( c0 ) ];
		for ( let r = Math.max( 0, Math.ceil( r0 - far ) ); r <= Math.min( rows - 1, r0 + far ); r ++ ) for ( let c = Math.max( 0, Math.ceil( c0 - far ) ); c <= Math.min( columns - 1, c0 + far ); c ++ ) {

			const k = Math.min( 1, Math.max( 0, 2 - Math.hypot( c - c0, r - r0 ) * spacing / reach ) );
			heights[ r * columns + c ] += ( level - heights[ r * columns + c ] ) * k * k * ( 3 - 2 * k );

		}

	}
	if ( ! wonder.ledges ) return;
	const from = heights.slice(), at = ( c, r ) => from[ Math.min( rows - 1, Math.max( 0, r ) ) * columns + Math.min( columns - 1, Math.max( 0, c ) ) ];
	const d = Math.max( 1, Math.round( 14 / spacing ) );
	for ( let r = 0; r < rows; r ++ ) for ( let c = 0; c < columns; c ++ ) {

		const slope = Math.hypot( at( c + d, r ) - at( c - d, r ), at( c, r + d ) - at( c, r - d ) ) / ( 2 * d * spacing );
		if ( slope > 0.4 ) heights[ r * columns + c ] += wonder.ledges * ledge( from[ r * columns + c ] + wonder.level, slope, ( east + c * spacing ) / wide, north - r * spacing );

	}

}

/**
 * Where a drive starts in a wonder: one of its own spots, or on level ground at the edge nearest the middle, looking out over the drop.
 * grid: the square's heights ({ columns, rows, spacing, half, heights }); roads: spots on its roads ([ east, north ]), to be near. Null if there's none.
 */
export function wonderStart( wonder, { lat, lon, cos }, { columns, rows, spacing, half, heights }, roads ) {

	const m = RAD * R, own = ( wonder.starts ?? [] ).map( ( [ la, lo, heading ] ) => ( { at: [ ( lo - lon ) * m * cos, ( la - lat ) * m ], heading } ) ).map( s => ( { ...s, d: Math.hypot( ...s.at ) } ) ).filter( s => s.d < ( wonder.near ?? 1200 ) && Math.max( ...s.at.map( Math.abs ) ) < half - 60 ).sort( ( a, b ) => a.d - b.d )[ 0 ];
	if ( own ) return { d: - 1, at: own.at.map( v => + v.toFixed( 1 ) ), heading: own.heading };
	if ( ! wonder.rim ) return null;
	const high = ( e, n ) => heights[ Math.min( rows - 1, Math.max( 0, Math.round( ( half - n ) / spacing ) ) ) * columns + Math.min( columns - 1, Math.max( 0, Math.round( ( e + half ) / spacing ) ) ) ];
	const reach = Math.min( half - 80, 1000 );
	let best = null;
	for ( const [ re, rn ] of roads ) for ( let k = 0; k < 8; k ++ ) for ( const off of [ 12, 40, 80, 130 ] ) {

		const e = Math.round( ( re + off * Math.sin( k * Math.PI / 4 ) ) / spacing ) * spacing, n = Math.round( ( rn + off * Math.cos( k * Math.PI / 4 ) ) / spacing ) * spacing, from = Math.hypot( e, n );
		if ( from > reach ) continue;
		const h = high( e, n );
		if ( [ [ 1, 0 ], [ - 1, 0 ], [ 0, 1 ], [ 0, - 1 ] ].some( ( [ a, b ] ) => Math.abs( high( e + a * 12, n + b * 12 ) - h ) > 2.2 ) ) continue;
		for ( let a = 0; a < 360; a += 15 ) {

			const s = Math.sin( a * RAD ), c = Math.cos( a * RAD ), drop = t => h - high( e + s * t, n + c * t );
			if ( Math.abs( drop( 14 ) ) > 2.5 || drop( 70 ) < 25 ) continue;
			// (Far down, and staying down: over the canyon, not across a gully; and to either side.)
			let open = 0;
			for ( const t of [ 150, 300, 500 ] ) for ( const w of [ - 0.5, 0, 0.5 ] ) open += Math.min( 200, h - high( e + ( s + c * w ) * t, n + ( c - s * w ) * t ) );
			const score = Math.min( 70, drop( 70 ) ) + open / 12 - from * 0.06 - off * 0.1;
			if ( ! best || score > best.score ) best = { score, d: - 1, at: [ + e.toFixed( 1 ), + n.toFixed( 1 ) ], heading: a > 180 ? a - 360 : a };

		}

	}
	return best && { d: - 1, at: best.at, heading: best.heading };

}

const packs = new Map();
/** Where the best view near [ lat, lon ] is had from, if one of a wonder's own starts is that near. */
export function bestStart( [ lat, lon ] ) {

	const wonder = wonderAt( lat, lon ), m = RAD * R, off = ( [ la, lo ] ) => Math.hypot( ( lo - lon ) * m * Math.cos( lat * RAD ), ( la - lat ) * m );
	const best = [ ...wonder?.starts ?? [] ].sort( ( a, b ) => off( a ) - off( b ) )[ 0 ];
	return best && off( best ) < ( wonder.near ?? 1500 ) ? best.slice( 0, 2 ) : null;

}

/** The lines kept clear of trees (`views`), as a place's own landmarks have them (icon-places.js's viewOf). */
export function viewsOf( wonder, at, cos ) {

	const { east, north, wide } = offsetOf( wonder, at, cos );
	return ( wonder.views ?? [] ).map( ( [ e, n, toE, toN, each ] ) => ( { view: [ e * wide - east, n - north, toE * wide - east, toN - north, each ].map( Math.round ) } ) );

}

/** Its near country's heights, for a built square: { at( lat, lon ) } the real height there. read( path ): a site file's bytes. */
export function wonderHeights( wonder, read ) {

	if ( ! packs.has( wonder.id ) ) packs.set( wonder.id, ( async () => {

		const meta = JSON.parse( new TextDecoder().decode( await read( `/cities/wonders/${ wonder.id }.json` ) ) ).near, grid = { ...meta, heights: await openHeights( await read( `/cities/wonders/${ wonder.id }-near.gz` ), meta ) };
		const m = RAD * R, wide = Math.cos( wonder.at[ 0 ] * RAD );
		return { at: ( lat, lon ) => heightIn( grid, ( lon - wonder.at[ 1 ] ) * m * wide, ( lat - wonder.at[ 0 ] ) * m ) + wonder.level };

	} )().catch( err => { packs.delete( wonder.id ); throw err; } ) );
	return packs.get( wonder.id );

}

/** Packed heights as a file has them, gzipped or already opened on the way here. */
export async function openHeights( bytes, meta ) {

	return unpackHeights( await opened( bytes ), meta );

}
export async function opened( bytes ) {

	const view = bytes instanceof Uint8Array ? bytes : new Uint8Array( bytes );
	return view[ 0 ] === 0x1f && view[ 1 ] === 0x8b ? new Response( new Blob( [ view ] ).stream().pipeThrough( new DecompressionStream( 'gzip' ) ) ).arrayBuffer() : view.slice().buffer;

}
