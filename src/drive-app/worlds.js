// The worlds World Drive drives (docs/world-drive.md, "Worlds"): the Earth, on Google's tiles, and the
// worlds made in the page from NASA's maps (body.js): the Moon, Mars, the asteroids Vesta and
// Ceres (Ceres a dwarf planet too), Mercury and Venus, Mars's moons Phobos and Deimos, Pluto and its moon Charon, Saturn's moon Enceladus, and the little asteroid Bennu. Plain data and small
// functions, with no imports, so the page, its first script (boot.js), the Worker, the site's build
// and the tests all share the one list: which worlds there are, what each is called, its size, its
// gravity, its files, and how its ground is made up below what its heights show (body-height.js).
//
// A world's id is short (seven letters at most: a drop-in's cell is "<world>:<row>:<column>"), is
// its pages' path (/mars/), and never changes; nor does its radius once anything's been counted on it (dropin-cells.js's grid and
// the challenges' places are on a sphere of it). Every world but the Earth is free: its ground is
// our own files, so it costs nothing to stream and a visit there is never limited (worker/drive/
// index.js). A place on one carries `world`, its id; the Earth's carry none (worldOf).

export const EARTH = 'earth';
export const MOON = 'moon';
export const MARS = 'mars';
export const VESTA = 'vesta';
export const CERES = 'ceres';
export const MERCURY = 'mercury';
export const VENUS = 'venus';
export const PHOBOS = 'phobos';
export const PLUTO = 'pluto';
export const CHARON = 'charon';
export const ENCELADUS = 'enceladus';
export const DEIMOS = 'deimos';
export const BENNU = 'bennu';

// The Moon's made-up ground (body-height.js): craters of thirteen sizes, from 12.8 km across down to
// 3 m, as many of each as the Moon has, most old and worn, a few fresh and bright; and four layers of
// gentle rolling ground. These numbers are the Moon's ground as it has always been: changing any of
// them moves every height on it (and so the Worker's checks of its challenges' routes).
const MOON_GROUND = {
	// The craters' cubes (m), largest first, and the share of them holding a crater.
	cells: [ 32000, 16000, 8000, 4000, 2000, 1000, 500, 250, 125, 62.5, 31.25, 15.625, 7.8125 ],
	presence: [ 0.3, 0.4, 0.5, 0.65, 0.75, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8 ],
	// How fresh a crater is: fresh = a + b × u^p of an even u, so most are old.
	fresh: [ 0.2, 0.8, 2 ],
	// The fresh ones (fresher than `above`) are brighter (`by` > 0) or darker inside and out.
	bright: { above: 0.5, by: 0.7 },
	// A bowl `small` as deep as it's wide, `large` from `across` m across; a rim `lip` as high; big
	// ones' floors flat from `floor.across` m across.
	depth: { small: 0.19, large: 0.11, across: 3000 },
	lip: 0.034,
	floor: { across: 600, depth: - 0.7 },
	// The rolling ground: [ wavelength, height ] (m), finest last.
	rolls: [ [ 900, 9 ], [ 260, 2.2 ], [ 70, 0.45 ], [ 18, 0.08 ] ],
	// Which made-up ground this is: the cubes' turns and the hashes' salts (0 is the Moon's).
	seed: 0,
};

// Mars's: fewer small craters than the Moon's (its air stops the smallest bodies, and wind and dust
// fill and wear the rest), most of them old and soft, the fresh ones darker than their ground (they
// blast away the bright dust); shallower bowls, flat floors from smaller sizes (its gravity is more
// than twice the Moon's); and rougher rolling ground, wind-worn.
const MARS_GROUND = {
	cells: MOON_GROUND.cells,
	presence: [ 0.25, 0.3, 0.35, 0.4, 0.4, 0.36, 0.32, 0.28, 0.24, 0.2, 0.16, 0.12, 0.08 ],
	fresh: [ 0.12, 0.6, 2.5 ],
	bright: { above: 0.55, by: - 0.45 },
	depth: { small: 0.17, large: 0.08, across: 1500 },
	lip: 0.03,
	floor: { across: 300, depth: - 0.65 },
	rolls: [ [ 1500, 16 ], [ 420, 4 ], [ 95, 0.8 ], [ 22, 0.16 ] ],
	// Bumps felt driving over them (body-height.js): [ wavelength, height ] (m; no shorter than about 6,
	// what the mesh by the car holds: its points are 1.3 m apart), rough here and calm
	// there by a roughness `patch` m across. (Added 2026-12-06: the ground drove like a road.)
	bumps: { waves: [ [ 12, 0.3 ], [ 6, 0.12 ] ], patch: 1500 },
	seed: 1,
};

// Vesta's: battered all over, its craters deep for their size in its weak gravity; Dawn's map has
// those bigger than a kilometre or so (its heights every 570 m), so the made-up ones start at 2 km
// cubes. Shorter rolling ground, for a world whose horizon is a kilometre or two away.
const VESTA_GROUND = {
	cells: MOON_GROUND.cells,
	presence: [ 0, 0, 0, 0, 0.6, 0.7, 0.75, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8 ],
	fresh: [ 0.18, 0.8, 2 ],
	bright: { above: 0.5, by: 0.6 },
	depth: { small: 0.2, large: 0.14, across: 3000 },
	lip: 0.036,
	floor: { across: 800, depth: - 0.7 },
	rolls: [ [ 600, 6 ], [ 180, 1.6 ], [ 50, 0.35 ], [ 14, 0.06 ] ],
	// Lower than Mars's: in a fortieth of the Earth's gravity a 25 cm bump at speed throws the car
	// metres into the sky.
	bumps: { waves: [ [ 12, 0.1 ], [ 6, 0.04 ] ], patch: 900 },
	seed: 2,
};

// Phobos's: a rubble pile 22 km across, its craters crowded and fresh-edged (in so little gravity
// nothing slumps), its grooves a few hundred metres wide; the shape model's 100 m pixels show the
// biggest craters, so from 250 m cubes down, and gentle rolls under them.
const PHOBOS_GROUND = {
	cells: MOON_GROUND.cells,
	presence: [ 0, 0, 0, 0, 0, 0, 0, 0.55, 0.7, 0.8, 0.8, 0.8, 0.8 ],
	fresh: [ 0.2, 0.8, 2 ],
	bright: { above: 0.55, by: 0.4 },
	depth: { small: 0.2, large: 0.16, across: 400 },
	lip: 0.03,
	floor: { across: 150, depth: - 0.7 },
	rolls: [ [ 300, 4 ], [ 90, 1 ], [ 30, 0.25 ], [ 10, 0.05 ] ],
	bumps: { waves: [ [ 12, 0.1 ], [ 6, 0.04 ] ], patch: 600 },
	seed: 6,
};

// Ceres's: icier and softer, fewer small craters and gentler bowls (its ice creeps and fills them);
// Dawn's map has those bigger than about two kilometres (every kilometre), so from 1 km cubes.
const CERES_GROUND = {
	cells: MOON_GROUND.cells,
	presence: [ 0, 0, 0, 0, 0, 0.5, 0.6, 0.6, 0.6, 0.55, 0.5, 0.45, 0.4 ],
	fresh: [ 0.15, 0.7, 2.2 ],
	bright: { above: 0.55, by: 0.8 },
	depth: { small: 0.16, large: 0.09, across: 2000 },
	lip: 0.028,
	floor: { across: 500, depth: - 0.65 },
	rolls: [ [ 800, 7 ], [ 220, 1.8 ], [ 60, 0.4 ], [ 16, 0.07 ] ],
	bumps: { waves: [ [ 12, 0.1 ], [ 6, 0.04 ] ], patch: 1100 },
	seed: 3,
};

// Mercury's: cratered like the Moon, but with wide smooth plains between the craters (old lava), so
// fewer small ones; its gravity is Mars's, so shallower bowls and flat floors from smaller sizes than
// the Moon's; fresh craters bright, with rays, as the Moon's.
const MERCURY_GROUND = {
	cells: MOON_GROUND.cells,
	presence: [ 0.3, 0.35, 0.45, 0.55, 0.6, 0.65, 0.65, 0.65, 0.65, 0.65, 0.6, 0.6, 0.6 ],
	fresh: [ 0.18, 0.8, 2 ],
	bright: { above: 0.5, by: 0.75 },
	depth: { small: 0.18, large: 0.09, across: 2000 },
	lip: 0.032,
	floor: { across: 400, depth: - 0.7 },
	rolls: [ [ 1100, 11 ], [ 300, 2.6 ], [ 80, 0.5 ], [ 20, 0.1 ] ],
	bumps: { waves: [ [ 12, 0.25 ], [ 6, 0.1 ] ], patch: 1300 },
	seed: 4,
};

// Venus's: hardly any craters (its thick air breaks up anything smaller than a kilometre or two before
// it lands, and lava has covered all but about a thousand of the rest), so only a few, all big, fresh
// and sharp (Venus's craters are young) and darker inside; Magellan's heights every 5 km, so from 4 km
// cubes. Wide lava plains, rough at the small scale (the radar sees them rough), wrinkled.
const VENUS_GROUND = {
	cells: MOON_GROUND.cells,
	presence: [ 0, 0, 0, 0.04, 0.03, 0.02, 0, 0, 0, 0, 0, 0, 0 ],
	fresh: [ 0.6, 0.4, 1 ],
	bright: { above: 0.5, by: - 0.3 },
	depth: { small: 0.12, large: 0.05, across: 1000 },
	lip: 0.03,
	floor: { across: 200, depth: - 0.6 },
	rolls: [ [ 1800, 20 ], [ 500, 5 ], [ 110, 1 ], [ 25, 0.2 ] ],
	bumps: { waves: [ [ 12, 0.3 ], [ 6, 0.14 ] ], patch: 1200 },
	seed: 5,
};

// Pluto's: New Horizons's heights are 300 m apart where it flew past (2.6 km apart in our grid), so
// from 2 km cubes; a young surface, few craters for its size (Sputnik Planitia's ice has none at
// all, its glaciers churning and resurfacing it), most of them old and soft (nitrogen frost fills
// and rounds them), the fresh ones bright (fresh ice). Rolling ground of icy hills, and bumps a car
// feels on its rougher uplands.
const PLUTO_GROUND = {
	cells: MOON_GROUND.cells,
	presence: [ 0, 0, 0, 0, 0.18, 0.22, 0.25, 0.28, 0.3, 0.3, 0.28, 0.25, 0.2 ],
	fresh: [ 0.15, 0.7, 2.2 ],
	bright: { above: 0.55, by: 0.5 },
	depth: { small: 0.16, large: 0.08, across: 2000 },
	lip: 0.028,
	floor: { across: 500, depth: - 0.65 },
	rolls: [ [ 1200, 14 ], [ 340, 3.5 ], [ 90, 0.7 ], [ 22, 0.12 ] ],
	bumps: { waves: [ [ 12, 0.14 ], [ 6, 0.05 ] ], patch: 1400 },
	seed: 7,
};

// Charon's: an old, cratered face over the side New Horizons saw (its heights 1.3 km apart in our
// grid, so from 1 km cubes), Vulcan Planitia's smoother plains below its great canyons; water ice,
// harder than Pluto's nitrogen, so sharper bowls; the fresh craters bright with their rays.
const CHARON_GROUND = {
	cells: MOON_GROUND.cells,
	presence: [ 0, 0, 0, 0, 0, 0.5, 0.55, 0.6, 0.6, 0.6, 0.55, 0.5, 0.45 ],
	fresh: [ 0.18, 0.8, 2 ],
	bright: { above: 0.5, by: 0.7 },
	depth: { small: 0.19, large: 0.11, across: 2500 },
	lip: 0.032,
	floor: { across: 600, depth: - 0.7 },
	rolls: [ [ 900, 8 ], [ 260, 2 ], [ 70, 0.4 ], [ 18, 0.07 ] ],
	bumps: { waves: [ [ 12, 0.12 ], [ 6, 0.05 ] ], patch: 1100 },
	seed: 8,
};

// Enceladus's: Cassini's shape model is 2.2 km a cell, so from 2 km cubes. Its north is old and
// cratered, its south young and fractured (the tiger stripes, with no craters at all), between them
// grooved ice; one ground for it all, so fewer craters than Charon's, softened (its ice creeps), and
// ridged rolling ground. Fresh craters bright (fresh snow from its plumes settles everywhere).
const ENCELADUS_GROUND = {
	cells: MOON_GROUND.cells,
	presence: [ 0, 0, 0, 0, 0.2, 0.3, 0.35, 0.4, 0.4, 0.38, 0.35, 0.3, 0.25 ],
	fresh: [ 0.15, 0.7, 2 ],
	bright: { above: 0.5, by: 0.6 },
	depth: { small: 0.17, large: 0.09, across: 2000 },
	lip: 0.03,
	floor: { across: 500, depth: - 0.65 },
	rolls: [ [ 1000, 12 ], [ 300, 3 ], [ 80, 0.6 ], [ 20, 0.1 ] ],
	bumps: { waves: [ [ 12, 0.12 ], [ 6, 0.05 ] ], patch: 1200 },
	seed: 9,
};

// Deimos's: smoother than Phobos (a deep blanket of dust fills its craters and softens its rims); the
// shape model's 83 m facets are 13.5 m apart in our grid, so it shows craters from 200 m or so, and
// the made-up ones start at 125 m cubes, few, shallow and soft, under gentle rolls of dust.
const DEIMOS_GROUND = {
	cells: MOON_GROUND.cells,
	presence: [ 0, 0, 0, 0, 0, 0, 0, 0, 0.4, 0.5, 0.5, 0.45, 0.4 ],
	fresh: [ 0.1, 0.5, 2.5 ],
	bright: { above: 0.6, by: 0.3 },
	depth: { small: 0.12, large: 0.08, across: 200 },
	lip: 0.02,
	floor: { across: 100, depth: - 0.6 },
	rolls: [ [ 200, 2 ], [ 60, 0.4 ], [ 20, 0.1 ], [ 8, 0.03 ] ],
	bumps: { waves: [ [ 12, 0.06 ], [ 6, 0.03 ] ], patch: 400 },
	seed: 10,
};

// Bennu's: OSIRIS-REx's map has it every half metre, every big boulder and crater in it, so no made-up
// craters at all; only the rubble under the wheels, as bumps (no shorter than the mesh by the car
// holds) and the faintest rolls.
const BENNU_GROUND = {
	cells: MOON_GROUND.cells,
	presence: [ 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0 ],
	fresh: [ 0.2, 0.8, 2 ],
	bright: { above: 0.5, by: 0 },
	depth: { small: 0.2, large: 0.15, across: 100 },
	lip: 0.03,
	floor: { across: 50, depth: - 0.7 },
	rolls: [ [ 30, 0.15 ], [ 12, 0.05 ] ],
	bumps: { waves: [ [ 8, 0.12 ], [ 6, 0.05 ] ], patch: 60 },
	seed: 11,
};

// Each world: its id; its name (as a heading, "Mars"), in a sentence ("the Moon", "Mars"); its
// radius (m: the sphere its heights are over); whether it's free (never limited); the prefix of its
// start spots' ids (places.js); its gravity (a share of the Earth's 9.81 m/s²); its heights (Int16
// metres over the sphere, `columns` × `rows` from 90° N and 180° W, each the middle of its cell);
// its picture (the whole world, 2:1, from 180° W); the heights its ground can be at (m, made-up
// craters in); its credit; its made-up ground; and where its globe first looks. A small world far
// from round has two more: its heights' `step` (m: Vesta's are in steps of 2 m) and its `level`, the
// spheroid [ equatorial, polar radius ] (m) whose surface is level there, its up along that
// spheroid's normal rather than out from the middle (level.js); and `recentre`, how far (m) the car
// goes before the scene's frame is moved to it while driving, so the ground's curve, a few metres a
// kilometre there, never tilts the flat frame the car drives in (main.js). Mars has a `recentre` too,
// for its plane (below), and a `planeReach`: how many times faster than the Earth's the plane may go
// at its ceiling (src/plane.js's planeTopSpeed), its sights being thousands of km apart.
export const WORLDS = {
	earth: {
		id: EARTH,
		name: 'Earth',
		the: 'the Earth',
		radius: 6371008.8,
		free: false,
	},
	moon: {
		id: MOON,
		name: 'Moon',
		the: 'the Moon',
		radius: 1737400,
		free: true,
		prefix: 'moon-',
		gravity: 1.62 / 9.81,
		heights: { url: '/moon/height.bin', columns: 1440, rows: 720 },
		picture: '/moon/colour.webp',
		lowest: - 12000,
		highest: 12000,
		credit: 'Moon: NASA LRO (LROC, LOLA)',
		ground: MOON_GROUND,
		// Loose regolith (drive-surface.js): a third of the Earth's grip, the tail out on a long hold, and
		// tracks that stay for good (till the ring of them comes round: drive-tracks.js), with no air to
		// blow them away.
		surface: { grip: 0.35, oversteer: 1, trackLife: Infinity },
		// By the Apollo sites, on the side facing the Earth.
		first: { lat: 12, lon: 18 },
	},
	mars: {
		id: MARS,
		name: 'Mars',
		the: 'Mars',
		// Mars's mean radius: its heights are over the areoid (its "sea level"), laid on this sphere.
		radius: 3389500,
		free: true,
		prefix: 'mars-',
		gravity: 3.71 / 9.81,
		heights: { url: '/mars/height.bin', columns: 2880, rows: 1440 },
		picture: '/mars/colour.webp',
		// Hellas's floor is 8.2 km under the areoid, Olympus Mons 21.2 km over it.
		lowest: - 9500,
		highest: 22500,
		credit: 'Mars: NASA MGS MOLA, Viking (USGS)',
		ground: MARS_GROUND,
		// Dust over firmer soil: the most grip of the far worlds, and its thin wind fills tracks in, slowly.
		surface: { grip: 0.6, oversteer: 0.6, trackLife: 90 },
		// Its sights are thousands of km apart (Olympus Mons to Valles Marineris is 4,400 km), so its
		// plane goes up to 4.5 times the Earth's top speed (54,000 km/h at the ceiling: about 5 minutes
		// between them, not 22), and the scene follows it (every 10 km, a sixth of a degree of Mars's
		// curve; till 2026-11-29 the frame stayed where it was dropped in, and a long flight climbed away
		// from the ground as Mars curved off under it). 10 km is GO_NEAR's too (main.js), so going to a
		// friend is as it was.
		planeReach: 4.5,
		recentre: 10000,
		// Facing Jezero, so the Mars colony's pin (colony-pin.js) is in sight the moment Mars opens (Tom,
		// 2026-12-18: "even if you click Mars and are on the world view, you won't even be able to see the
		// game"); till then over Valles Marineris (-5, -80), which kept Jezero round the far side.
		first: { lat: 12, lon: 70 },
	},
	vesta: {
		id: VESTA,
		name: 'Vesta',
		the: 'Vesta',
		// Its mean radius (it's 572 × 557 × 446 km): its heights, radii from Dawn's map, over this.
		radius: 262700,
		free: true,
		prefix: 'vesta-',
		gravity: 0.25 / 9.81,
		heights: { url: '/vesta/height.bin', columns: 2880, rows: 1440, step: 2 },
		picture: '/vesta/colour.webp',
		// From 212 to 293 km out: 50.7 km under the sphere (Rheasilvia's floor) to 30.3 over it.
		lowest: - 52000,
		highest: 32000,
		level: [ 285000, 229000 ],
		recentre: 1000,
		credit: 'Vesta: NASA Dawn (DLR, USGS)',
		ground: VESTA_GROUND,
		// Hardly any gravity holding the tyres down: the loosest.
		surface: { grip: 0.25, oversteer: 1, trackLife: Infinity },
		// Over the Snowman's craters and the equator's troughs, Rheasilvia's rim to the south.
		first: { lat: - 20, lon: 0 },
	},
	ceres: {
		id: CERES,
		name: 'Ceres',
		the: 'Ceres',
		// The sphere Dawn's map gives its heights over (its mean radius is 469.7 km).
		radius: 470000,
		free: true,
		prefix: 'ceres-',
		gravity: 0.284 / 9.81,
		heights: { url: '/ceres/height.bin', columns: 2880, rows: 1440 },
		picture: '/ceres/colour.webp',
		// 27.9 km under the sphere (its poles, it's flattened) to 17.0 over it.
		lowest: - 29000,
		highest: 18500,
		level: [ 482000, 446000 ],
		recentre: 1500,
		credit: 'Ceres: NASA Dawn (DLR, USGS)',
		ground: CERES_GROUND,
		// As loose as Vesta, its gravity hardly more.
		surface: { grip: 0.25, oversteer: 1, trackLife: Infinity },
		// Over Occator and its bright spots.
		first: { lat: 20, lon: - 120 },
	},
	mercury: {
		id: MERCURY,
		// Only with the Supporter Pass (PASS_WORLDS): free to stream, but kept for supporters.
		pass: true,
		blurb: 'Mercury, its Caloris basin and cliffs 3 km high',
		name: 'Mercury',
		the: 'Mercury',
		// The sphere MESSENGER's map (the USGS's global DEM) gives its heights over.
		radius: 2439400,
		free: true,
		prefix: 'mercury-',
		gravity: 3.7 / 9.81,
		heights: { url: '/mercury/height.bin', columns: 2880, rows: 1440 },
		picture: '/mercury/colour.webp',
		// The DEM's lowest is 5.4 km under the sphere (Rachmaninoff's floor), its highest 4.5 km over it.
		lowest: - 7000,
		highest: 6500,
		credit: 'Mercury: NASA MESSENGER (USGS)',
		ground: MERCURY_GROUND,
		// Baked, loose dust like the Moon's, a little firmer in Mars's gravity; no air, tracks for good.
		surface: { grip: 0.45, oversteer: 0.9, trackLife: Infinity },
		// Its sights are a few thousand km apart (Caloris to the south pole is 4,000 km).
		planeReach: 3,
		recentre: 10000,
		// Over Caloris, the great basin.
		first: { lat: 30, lon: 160 },
	},
	venus: {
		id: VENUS,
		// Only with the Supporter Pass (PASS_WORLDS): free to stream, but kept for supporters.
		pass: true,
		blurb: 'Venus, Maxwell Montes and its volcanoes under an orange sky',
		name: 'Venus',
		the: 'Venus',
		// Its mean radius, the IAU's (Magellan's heights, over 6,051.0 km, are taken down to it).
		radius: 6051800,
		free: true,
		prefix: 'venus-',
		gravity: 8.87 / 9.81,
		heights: { url: '/venus/height.bin', columns: 2880, rows: 1440 },
		picture: '/venus/colour.webp',
		// Its lowest ground in the map is 3.1 km under the mean radius, Maxwell Montes 10.6 km over it.
		lowest: - 5000,
		highest: 12500,
		credit: 'Venus: NASA Magellan (USGS)',
		ground: VENUS_GROUND,
		// Bare, rough lava rock under air ninety times as thick as ours: the most grip of the far worlds;
		// its winds at the ground are a slow walk, so tracks stay a long while.
		surface: { grip: 0.75, oversteer: 0.5, trackLife: 600 },
		// Its sights are thousands of km apart (Maxwell to Maat Mons is 7,000 km).
		planeReach: 4.5,
		recentre: 10000,
		// Over Aphrodite Terra and Atla Regio's volcanoes, Maat Mons among them.
		first: { lat: 0, lon: - 170 },
	},
	phobos: {
		id: PHOBOS,
		// Only with the Supporter Pass (PASS_WORLDS): free to stream, but kept for supporters.
		pass: true,
		blurb: 'Phobos, the moon of Mars, with Mars filling its sky',
		name: 'Phobos',
		the: 'Phobos',
		// The sphere DLR's shape model gives its heights over (its mean radius is 11.08 km).
		radius: 11100,
		free: true,
		prefix: 'phobos-',
		// Not its own: Phobos's real pull is 0.0057 m/s², a 1,700th of the Earth's, and anything going
		// faster than about 41 km/h would leave it for good. It's driven with the Moon's (1.62 m/s²),
		// and says so (realGravity, for the orrery's sheet and its pages).
		gravity: 1.62 / 9.81,
		realGravity: 0.0057,
		heights: { url: '/phobos/height.bin', columns: 2880, rows: 1440 },
		picture: '/phobos/colour.webp',
		// From 8.2 to 14.0 km out: 2.9 km under the sphere (by Hall, near the south pole) to 2.9 over it.
		lowest: - 3500,
		highest: 3500,
		// It's 26 × 22.8 × 18.2 km, its long axis toward Mars; this spheroid, its equator the mean of
		// those two, is the level it's driven over (out by up to 0.8 km at its ends).
		level: [ 12200, 9100 ],
		// Driven up ground as steep as 75° before it's a wall (60° elsewhere): so lumpy a rock leans far
		// from any spheroid, and by Hall and at its far end a quarter of the ground leans more than 45°
		// from its level, a sixth more than 60°. Taken as walls, they stopped the car dead on a climb,
		// propped on them and skated off them (2026-12-08).
		steepest: 75,
		recentre: 150,
		// Its plane (src/plane.js), capped: the Earth's climbs to 12 km and 12,000 km/h, round Phobos in
		// 20 s and twice as high as Phobos is wide. Here it goes up to 3 km over the ground at 400 km/h at
		// most, under the 480 km/h that would put a car in orbit round it in the game's gravity
		// (√(1.62 × 11,100) m/s), so a lap of it takes about ten minutes.
		plane: { ceiling: 3000, top: 400 },
		credit: 'Phobos: ESA Mars Express (DLR), NASA Viking (P. Stooke, USGS)',
		ground: PHOBOS_GROUND,
		// Loose dust over rubble.
		surface: { grip: 0.35, oversteer: 0.9, trackLife: Infinity },
		// On Stickney's east rim, on the side that always faces Mars.
		first: { lat: 0, lon: - 30 },
	},
	pluto: {
		id: PLUTO,
		// Only with the Supporter Pass (PASS_WORLDS): free to stream, but kept for supporters.
		pass: true,
		blurb: 'Pluto, its icy heart and mountains of ice, with Charon in its sky',
		name: 'Pluto',
		the: 'Pluto',
		// The sphere New Horizons's map (the USGS's global DEM) gives its heights over: its mean radius.
		radius: 1188300,
		free: true,
		prefix: 'pluto-',
		gravity: 0.62 / 9.81,
		heights: { url: '/pluto/height.bin', columns: 2880, rows: 1440 },
		picture: '/pluto/colour.webp',
		// The DEM's lowest (clipped of its spikes) is 3.0 km under the sphere, its highest 4.3 km over
		// it (scripts/make-pluto.mjs).
		lowest: - 4500,
		highest: 5500,
		credit: 'Pluto: NASA New Horizons (JHUAPL, SwRI, USGS)',
		ground: PLUTO_GROUND,
		// Nitrogen and methane ice: the slipperiest ground of all, the tail out on a long hold; its thin
		// air and frost cover tracks over, slowly.
		surface: { grip: 0.28, oversteer: 1, trackLife: 900 },
		// Over Sputnik Planitia, the heart's smooth ice, with the mountains on its edge to the south-west.
		first: { lat: 18, lon: 172 },
	},
	charon: {
		id: CHARON,
		// Only with the Supporter Pass (PASS_WORLDS): free to stream, but kept for supporters.
		pass: true,
		blurb: 'Charon, its great canyons and red pole, with Pluto hanging in its sky',
		name: 'Charon',
		the: 'Charon',
		// The sphere New Horizons's map gives its heights over (its mean radius is 606 km).
		radius: 606000,
		free: true,
		prefix: 'charon-',
		gravity: 0.288 / 9.81,
		heights: { url: '/charon/height.bin', columns: 2880, rows: 1440 },
		picture: '/charon/colour.webp',
		// The DEM's lowest (clipped of its spikes) is 12.8 km under the sphere, in a canyon by the north
		// pole, its highest 5.5 km over it.
		lowest: - 14500,
		highest: 7000,
		// Its curve is half Mercury's again: the frame follows the car every 2 km, as Ceres's does.
		recentre: 2000,
		credit: 'Charon: NASA New Horizons (JHUAPL, SwRI, USGS)',
		ground: CHARON_GROUND,
		// Hard water ice under loose frost, in a thirty-fourth of the Earth's gravity: as loose as Ceres.
		surface: { grip: 0.27, oversteer: 1, trackLife: Infinity },
		// By Kubrick Mons, on the side that always faces Pluto, with Pluto overhead.
		first: { lat: 5, lon: 20 },
	},
	enceladus: {
		id: ENCELADUS,
		// Only with the Supporter Pass (PASS_WORLDS): free to stream, but kept for supporters.
		pass: true,
		blurb: 'Enceladus, Saturn\'s icy moon, its tiger stripes spraying geysers, with Saturn in its sky',
		name: 'Enceladus',
		the: 'Enceladus',
		// The sphere Cassini's shape model gives its heights over (its mean radius, 251.5 km).
		radius: 251500,
		free: true,
		prefix: 'enceladus-',
		gravity: 0.113 / 9.81,
		heights: { url: '/enceladus/height.bin', columns: 2880, rows: 1440 },
		picture: '/enceladus/colour.webp',
		// From 247.7 to 256.8 km out: 3.8 km under the sphere (by the south pole) to 5.3 km over it (the
		// ends of its long axis, toward Saturn and away).
		lowest: - 5000,
		highest: 6500,
		// It's 513.2 × 502.8 × 496.6 km, its long axis toward Saturn; this spheroid, its equator the mean
		// of those two, is the level it's driven over.
		level: [ 254000, 248300 ],
		recentre: 1000,
		credit: 'Enceladus: NASA/ESA/ASI Cassini (Bland et al. 2019, USGS)',
		ground: ENCELADUS_GROUND,
		// Hard water ice under fresh snow from its plumes, in a ninetieth of the Earth's gravity: looser
		// than Vesta.
		surface: { grip: 0.22, oversteer: 1, trackLife: Infinity },
		// On Samarkand Sulci's grooves, Saturn high in the sky to the west.
		first: { lat: 30, lon: 33 },
	},
	deimos: {
		id: DEIMOS,
		// Only with the Supporter Pass (PASS_WORLDS): free to stream, but kept for supporters.
		pass: true,
		blurb: 'Deimos, the smaller, farther moon of Mars, with Mars hanging in its sky',
		name: 'Deimos',
		the: 'Deimos',
		// The sphere its heights are over: its mean radius from the shape model (scripts/make-deimos.mjs).
		radius: 6164,
		free: true,
		prefix: 'deimos-',
		// Not its own: Deimos's real pull is 0.003 m/s², a 3,300th of the Earth's, and anything going
		// faster than about 20 km/h would leave it for good. It's driven with the Moon's (1.62 m/s²), as
		// Phobos is, and says so (realGravity).
		gravity: 1.62 / 9.81,
		realGravity: 0.003,
		heights: { url: '/deimos/height.bin', columns: 2880, rows: 1440 },
		picture: '/deimos/colour.webp',
		// From 4.1 to 8.6 km out: 2.0 km under the sphere (in the great hollow by the south pole) to 2.5
		// over it (by the far end of its long axis).
		lowest: - 2500,
		highest: 3000,
		// It's about 15 × 12 × 10 km, its long axis toward Mars; this spheroid (its mean radius at the
		// equator, and near the poles) is the level it's driven over.
		level: [ 6800, 5200 ],
		// As Phobos's: so lumpy a rock leans far from any spheroid.
		steepest: 75,
		recentre: 100,
		// Its plane, capped as Phobos's is, under the 360 km/h that would put a car in orbit round it in
		// the game's gravity (√(1.62 × 6,200) m/s): up to 2 km over the ground at 300 km/h.
		plane: { ceiling: 2000, top: 300 },
		credit: 'Deimos: NASA MRO, Viking (Ernst et al. 2023, JHU APL; P. Stooke, USGS)',
		ground: DEIMOS_GROUND,
		// Fine dust, metres deep: as loose as Phobos's.
		surface: { grip: 0.33, oversteer: 0.9, trackLife: Infinity },
		// Under Mars, with Voltaire and Swift, its only named craters, just to the north.
		first: { lat: 5, lon: 0 },
	},
	bennu: {
		id: BENNU,
		// Only with the Supporter Pass (PASS_WORLDS): free to stream, but kept for supporters.
		pass: true,
		blurb: 'Bennu, the boulder-strewn asteroid NASA\'s OSIRIS-REx touched and brought home a piece of',
		name: 'Bennu',
		the: 'Bennu',
		// The sphere its heights are over: its mean radius, from OSIRIS-REx's map (scripts/make-bennu.mjs).
		radius: 244.17,
		free: true,
		prefix: 'bennu-',
		// Not its own: Bennu's pull is 0.00006 m/s², a 160,000th of the Earth's, and a car rolling at
		// walking pace would leave it for good. It's driven with the Moon's, as Phobos and Deimos are.
		gravity: 1.62 / 9.81,
		realGravity: 0.00006,
		// Its heights in centimetres: its whole relief is ±40 m, and it's mapped every half metre.
		heights: { url: '/bennu/height.bin', columns: 2880, rows: 1440, step: 0.01 },
		picture: '/bennu/colour.webp',
		// From 214 to 290 m out: 29.8 m under the sphere (in a hollow at 46° N, 55° E) to 46.1 m over it
		// (its equatorial ridge, at 10° E).
		lowest: - 35,
		highest: 50,
		// It's shaped like a spinning top: a ridge round its equator 270 m out, its flanks 230 m out at
		// 45°, its poles 245 m. This spheroid, the nearest to that, is the level it's driven over (its
		// up leans with the flanks, as a top's does).
		level: [ 254, 236 ],
		steepest: 75,
		recentre: 10,
		// Its plane: round a world 1.5 km round, low and slow.
		plane: { ceiling: 150, top: 80 },
		credit: 'Bennu: NASA OSIRIS-REx (University of Arizona, USGS)',
		ground: BENNU_GROUND,
		// Loose rubble, packed like a ball pit (the sampler sank right in).
		surface: { grip: 0.3, oversteer: 1, trackLife: Infinity },
		// By Hokioi crater, where OSIRIS-REx took its sample (Nightingale).
		first: { lat: 50, lon: 40 },
	},
};

export const WORLD_IDS = Object.keys( WORLDS );
// The worlds made in the page, the free ones.
export const OFF_EARTH = WORLD_IDS.filter( id => id !== EARTH );
// The worlds only the Supporter Pass drives on (main.js's setWorld asks for it; the orrery shows a lock),
// and those free for everyone, pass or not: what the free player's notices name.
export const PASS_WORLDS = OFF_EARTH.filter( id => WORLDS[ id ].pass );
export const FREE_OFF_EARTH = OFF_EARTH.filter( id => ! WORLDS[ id ].pass );
// How many drop-ins on the Earth a page with a free Earth drive has (main.js): the Supporter Pass
// drops in as often as it likes.
export const FREE_EARTH_DROPS = 3;
// Where a visit with no Earth drive left opens (boot.js).
export const FALLBACK = MOON;

export function isWorld( id ) {

	return typeof id === 'string' && Object.hasOwn( WORLDS, id );

}

// Which world a place is on: its `world`, or the Earth for a place with none (the Earth's places
// carry none); null for a world that isn't one of these.
export function worldOf( place ) {

	const world = place?.world;
	if ( world === undefined || world === null || world === EARTH ) return EARTH;
	return isWorld( world ) ? world : null;

}

// The world whose start spots' ids begin like `id` ("moon-tycho", "mars-gale"), or null.
export function spotWorld( id ) {

	if ( typeof id !== 'string' ) return null;
	return OFF_EARTH.find( world => id.startsWith( WORLDS[ world ].prefix ) ) ?? null;

}

// "on the Moon", "on Mars"; "On the Moon", "On Mars".
export function onWorld( id ) {

	return `on ${ WORLDS[ id ].the }`;

}

export function OnWorld( id ) {

	const words = onWorld( id );
	return words[ 0 ].toUpperCase() + words.slice( 1 );

}

// "the Moon", "Mars", with a capital first letter: "The Moon", "Mars".
export function TheWorld( id ) {

	const words = WORLDS[ id ].the;
	return words[ 0 ].toUpperCase() + words.slice( 1 );

}

// The worlds `ids` in a sentence: "the Moon", "the Moon and Mars", "the Moon, Mars, Vesta and Ceres"
// (or `joiner` "or": "the Moon, Mars, Vesta or Ceres"), so every list of the free worlds keeps up
// as worlds are added.
export function listOf( ids, joiner = 'and' ) {

	const words = ids.map( id => WORLDS[ id ].the );
	return words.length < 2 ? words.join( '' ) : `${ words.slice( 0, - 1 ).join( ', ' ) } ${ joiner } ${ words.at( - 1 ) }`;

}
