// The animals City Drive has (wildlife.js), what each does, and where in the world it lives. No drawing
// here, so scripts/test-city-wildlife.mjs can check it by itself.
//
// Each kind's file is kit/wild/<id>.glb (scripts/make-city-wildlife.mjs). length: nose to tail, or
// for a bird beak to tail (m). faces: which way it faces in its file, as a turn from +z about y
// (radians); lying: it's posed at some angle there, so its long axis is found and `faces` (x, y, z)
// says only which end's the head. tint: its colour times this.
//
// Swimmers: deep: how far under its middle keeps (m); pace (m/s); breath: [ seconds between, seconds
// up, how high its middle comes ]; leap: the same for jumping clear, with the chance a breath is one;
// spout: it blows. beat: its movement's rate at its own pace. wave: no rig in its file, so its body's
// bent in the shader: 'up' as whales swim, 'side' as seals and fish do.
// Land animals: walk, run (m/s); wary: how near the car comes before they run (m).

const { PI } = Math;

export const KINDS = {
	// --- shoals
	herring: { name: 'Fish', does: 'shoal', length: 0.42, lying: [ 0.4, 0, 1 ], many: 34, pace: 1.3, deep: 0.55 },
	perch: { name: 'Fish', does: 'shoal', length: 0.4, lying: [ 0, - 0.9, - 0.4 ], many: 16, pace: 0.8, deep: 0.5 },
	tuna: { name: 'Tuna', does: 'shoal', length: 1.5, faces: 0, many: 9, pace: 3.2, deep: 0.8 },
	clownfish: { name: 'Clownfish', does: 'shoal', length: 0.32, lying: [ 0.4, 0, - 1 ], many: 18, pace: 0.8, deep: 0.4 },
	tang: { name: 'Blue tang', does: 'shoal', length: 0.42, lying: [ 0, 0.4, - 1 ], many: 20, pace: 0.9, deep: 0.45 },
	// --- pods, and those that swim alone
	dolphin: { name: 'Dolphins', does: 'pod', length: 2.6, faces: 0, many: 5, pace: 4.5, deep: 0.9, breath: [ 4, 1.5, 0.05 ], leap: [ 0.6, 1.25, 1.5 ], beat: 1.6, friendly: true },
	orca: { name: 'Orcas', does: 'pod', length: 7, faces: 0, many: 4, pace: 3.6, deep: 2.2, breath: [ 7, 3.4, - 0.35 ], leap: [ 0.12, 2.3, 2.4 ], spout: 1, wave: 'up' },
	humpback: { name: 'Humpback whale', does: 'pod', length: 13.5, faces: - PI / 2, many: 2, pace: 2.6, deep: 4.2, breath: [ 13, 7, - 0.7 ], leap: [ 0.22, 3.4, 3.6 ], spout: 1.7, beat: 1 },
	shark: { name: 'Shark', does: 'pod', length: 4, faces: PI, many: 1, pace: 1.7, deep: 0.5, circles: true, beat: 1 },
	turtle: { name: 'Sea turtle', does: 'pod', length: 1.15, faces: PI, many: 2, pace: 0.6, deep: 0.55, breath: [ 14, 4, - 0.08 ], beat: 1 },
	seal: { name: 'Seals', does: 'pod', length: 1.75, faces: PI / 2, many: 3, pace: 1.1, deep: 0.9, breath: [ 6, 6, - 0.02 ], nose: 0.35, wave: 'side' },
	// --- birds
	gull: { name: 'Gulls', does: 'soar', length: 0.62, faces: - PI / 2, many: 9, pace: 8.5, high: [ 7, 24 ] },
	pigeon: { name: 'Pigeons', does: 'flock', length: 0.36, faces: 0, many: 12, pace: 9, wary: 9, tint: 0x8d949e },
	goose: { name: 'Canada geese', does: 'flock', length: 0.92, faces: 0, many: 7, pace: 11, wary: 11, flies: 'goosefly', floats: true },
	goosefly: { name: 'Canada geese', does: 'skein', length: 1, faces: 0, many: 9, pace: 14, high: [ 30, 48 ] },
	// --- on land
	elk: { name: 'Elk', does: 'herd', length: 2.5, faces: 0, many: 6, walk: 1.35, run: 12, wary: 30 },
	bear: { name: 'Bear', does: 'herd', length: 2.15, faces: 0, many: 1, walk: 1.2, run: 10, wary: 20 },
	cow: { name: 'Cows', does: 'herd', length: 2.5, faces: 0, many: 7, walk: 0, run: 0, wary: 7 },
	hare: { name: 'Hares', does: 'herd', length: 0.55, faces: 0, many: 3, walk: 0.7, run: 11, wary: 15 },
	elephant: { name: 'Elephants', does: 'herd', length: 6, faces: 0, many: 5, walk: 1.5, run: 7, wary: 22 },
	giraffe: { name: 'Giraffes', does: 'herd', length: 3.7, faces: 0, many: 4, walk: 1.5, run: 9, wary: 28 },
	zebra: { name: 'Zebras', does: 'herd', length: 2.4, faces: 0, many: 8, walk: 1.6, run: 12, wary: 28 },
	camel: { name: 'Camels', does: 'herd', length: 3, faces: PI, many: 4, walk: 1.3, run: 6, wary: 14 },
};

// What the spotting counts: one for each name.
export const NAMES = [ ...new Set( Object.values( KINDS ).map( kind => kind.name ) ) ];

const WOODS = [ 'forest', 'meadow', 'scrub', 'tundra' ], OPEN = [ 'meadow', 'scrub', 'bare', 'crop' ];

/**
 * What lives at a place: { sea, lake, land, sky }, each a list of { id, share, on } (on: the kinds of
 * ground it keeps to; a sea or lake one's in the water). Rough ranges, not a survey.
 * @param raised how high the place lies (m); dry: how much of it is bare ground (0 to 1); river: its water's a river, with no whales in it
 */
export function livesAt( lat, lon, { raised = 0, dry = 0, river = false, farms = true } = {} ) {

	const far = Math.abs( lat ), north = lat > 0;
	const america = lon > - 170 && lon < - 30;
	const africa = lat > - 35.5 && lat < 16 && lon > - 18 && lon < 52;
	const mediterranean = lat > 30 && lat < 46 && lon > - 5.5 && lon < 42;
	const desert = dry > 0.45;
	const list = ( ...all ) => all.filter( Boolean ).map( ( [ id, share, on ] ) => ( { id, share, on } ) );

	// (Warm water: coral fish and turtles. Whales pass everywhere but the closed seas.)
	const shoals = far < 27 ? list( [ 'clownfish', 2 ], [ 'tang', 2 ], [ 'herring', 1 ], [ 'tuna', 1 ] ) : far < 40 || mediterranean ? list( [ 'herring', 3 ], [ 'tuna', 1.5 ] ) : list( [ 'herring', 1 ] );
	const pods = river ? [] : mediterranean ? list( [ 'dolphin', 4 ], [ 'turtle', 1 ] )
		: far < 27 ? list( [ 'dolphin', 3 ], [ 'turtle', 3 ], [ 'shark', 2 ], [ 'humpback', 1 ] )
			: far < 38 ? list( [ 'dolphin', 3 ], [ 'shark', 1.5 ], [ 'humpback', 1.5 ], [ 'turtle', 0.7 ], america && [ 'seal', 1 ] )
				: far < 47 ? list( [ 'dolphin', 2.5 ], [ 'seal', 2 ], [ 'humpback', 1.5 ], [ 'shark', 0.7 ], [ 'orca', 0.8 ] )
					: list( [ 'orca', 3 ], [ 'seal', 2.5 ], [ 'humpback', 1.7 ], [ 'dolphin', 1 ] );

	const geese = ( america && lat > 25 && lat < 70 ) || ( lat > 48 && lat < 63 && lon > - 11 && lon < 25 );
	const park = [ 'green', 'meadow' ];
	const land = africa ? list( [ 'zebra', 3, OPEN ], [ 'giraffe', 2, OPEN ], [ 'elephant', 2, [ ...OPEN, 'forest' ] ], [ 'cow', 1, [ 'crop' ] ] )
		: desert ? list( ( ( lat > 10 && lat < 46 && lon > - 17 && lon < 110 ) || ( lat < - 18 && lon > 112 && lon < 154 ) ) && [ 'camel', 2, [ 'bare', 'scrub', 'sand' ] ], [ 'hare', 1, [ 'scrub', 'meadow' ] ] )
			: list(
				north && far > 34 && far < 66 && ! mediterranean && [ 'elk', 3, WOODS ],
				( ( lat > 36 && lat < 70 && lon > - 170 && lon < - 100 ) || ( lat > 43 && lat < 70 && lon > 13 && lon < 180 ) ) && [ 'bear', 1.2, [ 'forest', 'tundra' ] ],
				farms && far < 63 && raised < 2200 && [ 'cow', 2.5, [ 'meadow', 'crop' ] ],
				far > 28 && far < 68 && [ 'hare', 1.2, [ ...park, 'scrub', 'crop' ] ],
			);
	const sky = list( [ 'gull', 3, [ 'sea' ] ], ! desert && far < 62 && [ 'pigeon', 3, [ 'land' ] ], geese && [ 'goose', 2, [ 'lake', 'green', 'sea' ] ], geese && [ 'goosefly', 0.6, null ] );
	return { sea: { shoals: river ? list( [ 'perch', 1 ] ) : shoals, pods }, lake: { shoals: list( [ 'perch', 1 ] ), pods: [] }, land, sky };

}

// One from a list by its share, by a number from 0 to 1.
export function pickOne( list, pick ) {

	let sum = 0;
	for ( const one of list ) sum += one.share;
	pick *= sum;
	for ( const one of list ) if ( ( pick -= one.share ) <= 0 ) return one;
	return list[ list.length - 1 ] ?? null;

}
