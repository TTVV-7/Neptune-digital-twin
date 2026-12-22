// What the orrery (orrery.js) shows: the Sun's family, out from it, each with where it's drawn and
// what its sheet says. Plain data, from the prototype's (docs/world-drive.md, "The orrery"). The
// worlds you can drive on carry the game's id (`world`), and take their names, radius and gravity
// from worlds.js, so there's one of each; the rest are here only.
//
// Orbits and sizes are squeezed so the whole family fits one screen (scene units, not to scale);
// distances from the Sun (AU), gravity, radius and the length of a day are the real ones. `ground`:
// 'drive' (a world in the game), 'later' (solid ground, not in the game yet: the giants' other moons) or 'none' (a giant, no
// ground). `start`: where along its orbit it is when the orrery opens (°). `spin`: how fast it turns,
// for show. `parent`: what it goes round, if not the Sun (the Moon's the Earth, Phobos's Mars). A
// world's picture is under /orrery/ (scripts/make-orrery.mjs), Vesta's, Ceres's and Phobos's
// shapes too (`shape`: 360 × 180 heights, in their worlds.js `heights.step`); the giants' and
// their moons' too (scripts/make-orrery-detail.mjs). `gas`: its cloud bands blow round it; `tilt`: how
// far its pole leans (°); `rings`: from and to (its radii); `gain`: its picture this many times as bright.
//
// Orbits are ellipses, the Sun at a focus: `e` (eccentricity), `i` (tilt to the ecliptic), `node`
// (where it crosses the ecliptic northwards) and `peri` (from there to its nearest the Sun), the
// real ones (J2000, °), on the squeezed size; a moon's about its planet, in the ecliptic's frame.

import { WORLDS, WORLD_IDS, TheWorld } from './worlds.js';

export const EARTH_GRAVITY = 9.81;
// Where its files are.
export const ORRERY_FILES = '/orrery/';

const DRIVABLE = {
	earth: {
		orbit: 9.6, size: 0.82, tilt: 23.4, gain: 1.35, au: 1, spin: 1, start: 60, day: '24 h', e: 0.0167, i: 0, node: 0, peri: 102.9,
		lede: 'Pick almost any street on Earth and drive it free in City Drive, built in 3D from the open map. Google\'s real 3D Earth is the premium one, part of the Supporter Pass.',
		credit: 'In the game: City Drive from © OpenStreetMap contributors and Overture Maps; the real 3D Earth is Google\'s photorealistic 3D tiles. Here: NASA Blue Marble (NASA Visible Earth).',
	},
	moon: {
		parent: 'earth', orbit: 1.62, size: 0.23, tilt: 6.7, au: 1, spin: 0.04, start: 30, day: '29.5 days', e: 0.055, i: 5.1, node: 125, peri: 318, pace: 0.6,
		lede: 'Every crater and mare, from NASA\'s Lunar Reconnaissance Orbiter. The Earth hangs in the sky where it really is.',
	},
	mars: {
		orbit: 12.9, size: 0.56, tilt: 25.2, gain: 1.15, au: 1.52, spin: 0.97, start: 150, day: '24 h 37 min', e: 0.0934, i: 1.85, node: 49.6, peri: 286.5,
		lede: 'Olympus Mons, Valles Marineris and the rovers\' landing sites, from the Mars Global Surveyor\'s laser altimeter.',
	},
	vesta: {
		orbit: 15.6, size: 0.26, tilt: 29, au: 2.36, spin: 4.5, start: 215, day: '5 h 20 min', belt: true, shape: true, e: 0.089, i: 7.14, node: 103.8, peri: 151.2,
		lede: 'A lumpy protoplanet in the asteroid belt. Rheasilvia\'s central peak is one of the tallest mountains in the Solar System.',
	},
	ceres: {
		orbit: 17.6, size: 0.31, tilt: 4, au: 2.77, spin: 2.6, start: 95, day: '9 h 4 min', belt: true, shape: true, e: 0.0785, i: 10.59, node: 80.3, peri: 73.6,
		lede: 'The biggest thing in the asteroid belt, a dwarf planet. Occator crater holds its famous bright spots of salt.',
	},
	mercury: {
		orbit: 5, size: 0.42, au: 0.39, spin: 0.2, start: 200, day: '176 days', e: 0.2056, i: 7.0, node: 48.3, peri: 29.1,
		lede: 'The closest planet to the Sun, mapped by NASA\'s MESSENGER: the giant Caloris basin, cliffs a mile high and ice in craters at the poles.',
	},
	venus: {
		orbit: 7, size: 0.76, tilt: 2.6, au: 0.72, spin: 0.15, start: 125, day: '117 days', e: 0.0068, i: 3.39, node: 76.7, peri: 54.9,
		lede: 'Under its thick clouds, mapped by NASA\'s Magellan radar: Maxwell Montes, the great volcano Maat Mons and the Venera landers\' sites, in orange light.',
	},
	// A moon of Mars, as the Moon is the Earth's: round it, far bigger than it is (it's 26 km long, Mars
	// 6,780 km across), and far from round, as Vesta is (its shape: make-orrery.mjs).
	phobos: {
		parent: 'mars', orbit: 0.98, size: 0.115, au: 1.52, spin: 0.3, start: 250, day: '7 h 39 min', shape: true, e: 0.0151, i: 26, node: 80, peri: 0, pace: 1.4,
		lede: 'The bigger of Mars\'s two moons, a lumpy rock 26 km long, its shape from ESA\'s Mars Express: the giant crater Stickney, long grooves, and Mars filling the sky.',
	},
	// The dwarf planet past Neptune, its orbit tilted and stretched (it comes nearer the Sun than
	// Neptune for 20 of its 248 years), and Charon, which goes round it as the Moon goes round the Earth.
	pluto: {
		orbit: 40.5, size: 0.24, tilt: 57, au: 39.5, spin: 0.16, start: 15, day: '6 days 9 h', e: 0.2488, i: 17.16, node: 110.3, peri: 113.8,
		lede: 'The dwarf planet past Neptune, seen up close once, by NASA\'s New Horizons in 2015: its bright heart of nitrogen ice, mountains of ice, and Charon in its sky.',
	},
	charon: {
		parent: 'pluto', orbit: 0.86, size: 0.13, au: 39.5, spin: 0.16, start: 200, day: '6 days 9 h', e: 0, i: 112.9, node: 0, peri: 0, pace: 0.5,
		lede: 'Pluto\'s biggest moon, half its width, from New Horizons: a belt of great canyons, mountains in moats, a red north pole, and Pluto hanging in its sky.',
	},
	// A small moon of Saturn's, inside Titan's orbit, in the rings' plane (as Titan's is drawn).
	enceladus: {
		parent: 'saturn', orbit: 3.4, size: 0.12, au: 9.54, spin: 0.5, start: 120, day: '1 day 9 h', e: 0.0047, i: 27, node: 0, peri: 0, pace: 1.5,
		lede: 'Saturn\'s brightest moon, 500 km across, from NASA\'s Cassini: fresh white ice, the tiger stripes at its south pole that spray an ocean into space, and Saturn filling its sky.',
	},
	// Mars's other moon, farther out and smaller than Phobos, and as lumpy (its shape: make-orrery.mjs).
	deimos: {
		parent: 'mars', orbit: 1.4, size: 0.08, au: 1.52, spin: 0.2, start: 40, day: '30 h 18 min', shape: true, e: 0.0003, i: 27, node: 80, peri: 0, pace: 0.55,
		lede: 'The smaller, farther moon of Mars, about 15 km long, its craters half-buried in dust, from NASA\'s Mars Reconnaissance Orbiter and Viking. Mars hangs big in its sky.',
	},
	// A near-Earth asteroid, half a kilometre across: its orbit crosses the Earth's, between the Sun and
	// Mars, tilted 6°. Drawn far bigger than it is (its shape: make-orrery.mjs).
	bennu: {
		orbit: 10.6, size: 0.075, au: 1.13, spin: 6, start: 330, day: '4 h 18 min', shape: true, e: 0.2037, i: 6.03, node: 2.06, peri: 66.2,
		lede: 'A pile of rubble half a kilometre across, shaped like a spinning top, mapped by NASA\'s OSIRIS-REx before it touched down in 2020 and brought a sample home.',
	},
};

// The worlds you can drive on, in worlds.js's order (the radios' order).
const DRIVE = WORLD_IDS.map( id => {

	const world = WORLDS[ id ];
	const extra = DRIVABLE[ id ];
	return {
		...extra,
		id,
		world: id,
		ground: 'drive',
		name: world.name,
		heading: TheWorld( id ),
		// Its own gravity (m/s²), and the game's where it's driven in another's (Phobos's, too weak to
		// drive in, is driven in the Moon's: worlds.js's realGravity).
		gravity: world.realGravity ?? ( world.gravity ?? 1 ) * EARTH_GRAVITY,
		gameGravity: ( world.gravity ?? 1 ) * EARTH_GRAVITY,
		radius: Math.round( world.radius / 1000 ),
		picture: `${ ORRERY_FILES }${ id }.webp`,
		shape: extra.shape ? { url: `${ ORRERY_FILES }${ id }-height.bin`, step: world.heights?.step ?? 1, radius: world.radius } : null,
		credit: extra.credit ?? world.credit.replace( /^[^:]*:\s*/, '' ),
	};

} );

const OTHERS = [
	{ id: 'jupiter', name: 'Jupiter', ground: 'none', orbit: 22.5, size: 1.7, tilt: 3.1, gas: true, colour: '#c9b08f', picture: `${ ORRERY_FILES }jupiter.webp`, au: 5.2, start: 40, e: 0.0489, i: 1.3, node: 100.5, peri: 273.9, gravity: 24.8, radius: 69911, day: '9 h 56 min',
		lede: 'A giant ball of gas. There\'s no ground to drive on, only deeper and denser cloud.' },
	{ id: 'saturn', name: 'Saturn', ground: 'none', orbit: 28.5, size: 1.4, tilt: 26.7, gas: true, colour: '#d8c49a', bands: [ '#d8c49a', '#eadbb6', '#c7ad7f', '#f0e5c8', '#bfa273' ], picture: `${ ORRERY_FILES }saturn-map.webp`, rings: { inner: 1.18, outer: 2.32 }, au: 9.54, start: 170, e: 0.0565, i: 2.49, node: 113.7, peri: 339.4, gravity: 10.4, radius: 58232, day: '10 h 33 min',
		lede: 'Gas all the way down, so nowhere to drive. The rings are ice and rock, in pieces from dust to house-sized.' },
	{ id: 'uranus', name: 'Uranus', ground: 'none', orbit: 33.5, size: 0.95, tilt: 97.8, gas: true, colour: '#a9dbe0', picture: `${ ORRERY_FILES }uranus.webp`, rings: { inner: 1.6, outer: 2.02, faint: true }, au: 19.2, start: 120, e: 0.0457, i: 0.77, node: 74, peri: 96.9, gravity: 8.87, radius: 25362, day: '17 h 14 min',
		lede: 'An ice giant: gas over a hot, slushy mantle. No ground to drive on.' },
	{ id: 'neptune', name: 'Neptune', ground: 'none', orbit: 38, size: 0.92, tilt: 28.3, gas: true, colour: '#3f63c9', picture: `${ ORRERY_FILES }neptune.webp`, gain: 1.3, au: 30.1, start: 20, e: 0.0113, i: 1.77, node: 131.8, peri: 273.2, gravity: 11.15, radius: 24622, day: '16 h 6 min',
		lede: 'The windiest planet, and another ice giant. No ground to drive on.' },
].map( body => ( { heading: body.name, spin: 0.6, credit: 'Picture: Solar System Scope (CC BY 4.0), from NASA\'s.', ...body } ) );


// The giants' biggest moons: solid ground, not in the game (yet). Each goes
// round its planet (`parent`) as the Moon goes round the Earth: its orbit squeezed and its size
// swollen as theirs are, its orbit's tilt to the ecliptic (`i`, `node`, °) about the real one (Titan's
// in Saturn's rings' plane, Triton's backwards), and `pace` how fast round, for show (the nearer, the
// faster). They're tidally locked, so a day is a trip round.
const MOONS = [
	{ id: 'io', parent: 'jupiter', name: 'Io', orbit: 2.5, size: 0.17, au: 5.2, start: 20, e: 0.004, i: 2.2, node: 100, peri: 0, pace: 1.6, gravity: 1.796, radius: 1822, day: '1 day 18 h', colour: '#d8c25e',
		lede: 'The most volcanic world known: hundreds of volcanoes, lakes of lava and plumes of sulphur, kneaded hot by Jupiter\'s pull.' },
	{ id: 'europa', parent: 'jupiter', name: 'Europa', orbit: 3.2, size: 0.15, au: 5.2, start: 140, e: 0.009, i: 2.2, node: 100, peri: 0, pace: 1.0, gravity: 1.315, radius: 1561, day: '3 days 13 h', colour: '#d6cbb6',
		lede: 'A shell of ice over a salty ocean, crossed by cracks and ridges: one of the likeliest places for life beyond the Earth.' },
	{ id: 'ganymede', parent: 'jupiter', name: 'Ganymede', orbit: 4.0, size: 0.24, au: 5.2, start: 260, e: 0.0013, i: 2.2, node: 100, peri: 0, pace: 0.62, gravity: 1.428, radius: 2634, day: '7 days 4 h', colour: '#8f877a',
		lede: 'The biggest moon in the Solar System, bigger than Mercury: grooved ice and dark old ground, with a magnetic field of its own.' },
	{ id: 'callisto', parent: 'jupiter', name: 'Callisto', orbit: 4.9, size: 0.21, au: 5.2, start: 75, e: 0.0074, i: 2.2, node: 100, peri: 0, pace: 0.36, gravity: 1.235, radius: 2410, day: '16 days 17 h', colour: '#5f594f',
		lede: 'Ice and rock with more craters than anywhere else known: ground that has hardly changed in four billion years.' },
	{ id: 'titan', parent: 'saturn', name: 'Titan', orbit: 4.6, size: 0.23, au: 9.54, start: 300, e: 0.0288, i: 27, node: 0, peri: 0, pace: 0.4, gravity: 1.352, radius: 2575, day: '15 days 22 h', colour: '#d19a4a',
		lede: 'Saturn\'s biggest moon, under a thick orange haze: methane rain, rivers and seas, on ground of ice as hard as rock.' },
	{ id: 'triton', parent: 'neptune', name: 'Triton', orbit: 2.1, size: 0.15, au: 30.1, start: 200, e: 0.00002, i: 130, node: 0, peri: 0, pace: 0.5, gravity: 0.779, radius: 1353, day: '5 days 21 h', colour: '#c9b5ad',
		lede: 'Neptune\'s biggest moon goes round it backwards, a world captured long ago, with geysers of nitrogen and a pink polar cap.' },
].map( body => ( { heading: body.name, ground: 'later', spin: 0, credit: 'Picture: NASA\'s spacecraft, put together by the USGS.', picture: `${ ORRERY_FILES }${ body.id }.webp`, ...body } ) );

// Every body but the Sun, out from it (the Moon after the Earth: the sort keeps their order); and the
// others' buttons' order.
export const BODIES = [ ...DRIVE, ...OTHERS, ...MOONS ].sort( ( a, b ) => a.au - b.au );
export const MOON_BODIES = MOONS;
// A body's moons (the Moon the Earth's; Phobos and Deimos Mars's…), in their order out from it.
export const moonsOf = id => BODIES.filter( body => body.parent === id ).sort( ( a, b ) => a.orbit - b.orbit );
export const DRIVE_BODIES = DRIVE;
export const OTHER_BODIES = OTHERS;
export const bodyById = Object.fromEntries( BODIES.map( body => [ body.id, body ] ) );

// The Sun, and the asteroid belt (between Mars and Jupiter: scene units, from the middle).
export const SUN = { size: 2.2, glow: 15 };
export const BELT = { inner: 14.4, depth: 4.8, count: 4200 };
// The Kuiper belt, past Neptune; and a made-up comet, for show, on a long thin orbit.
export const KUIPER = { inner: 40, depth: 13, count: 1800 };
export const COMET = { orbit: 27, e: 0.84, i: 24, node: 200, peri: 120, start: 14, pace: 0.9 };
