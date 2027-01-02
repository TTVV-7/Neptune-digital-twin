import { AMERICAN_PLACES } from './icon-places-america.js';
import { SOUTHEAST_PLACES } from './icon-places-southeast.js';
import { NORTHERN_PLACES } from './icon-places-north.js';

// The world's best-known landmarks that the open map can't draw (it has the Eiffel Tower as a stack
// of solid floors), where they stand. A place built round one (place.js) leaves out the mapped
// buildings within `reach` m of it and lists it in city.landmarks with `code: true`, and icons.js
// draws it. heading: degrees from north that its front (the model's +x) faces. summit: it stands on
// the ground at its middle, not on the lowest round it. afloat: its own 0 is the water's level (floats: in a place
// built from the open map too). clear: [ x0, z0, x1, z1 ], in place of `reach`,
// the box ( m along its heading, m to the right of that ) in which a mapped building's middle makes it
// part of the landmark: for one among others in a city's middle (or a list of such boxes: one with a `yard`; also: more of them beside it). most: the largest (m2) that can be. size: how long and wide it is. far: how
// far off (m) a drive to see it begins, where `reach` doesn't say (one much taller, or wider, than most).
// stand: [ x, z ] or [ x, z, to x, to z ], m along its heading and to the right of that: where a drive to see it
// begins, and the spot it faces (its middle, if not said), for one with a view of it that everybody knows.
// low: [ within so many metres of it, a building whose height isn't mapped is no higher than this ]: the close round a temple or a mosque.
// below: [ x0, z0, x1, z1, no building in it is higher than this (m) ]: the roofs under a viewpoint, which must not stand in the view.
// cabins: those buildings are timber lodges, whatever the map calls them.
// as: another's model, for one of several alike.
// deck: [ how far either way from its middle (m) it carries the road, how high over the water, how far to either side is its own (12 m
// if not said), how high at the end behind it and the end before it (as high as in the middle) ], for a bridge: the road there runs so,
// and everything beside it is the model's (place.js's layAcross). How high may be a list of [ m along, how high ] too, for one that isn't an even curve.
// upper: [ from, to (m along), how high ], for one with a second road over the first: where that one runs, level (which is which is the map's own numbers).
// lift: [ m along, m to the right, how far round it's whole, how far round it reaches, how high ], hills to put back where the height map has worn them down.
// sink: the same, for ground to let down: a shore road under a cliff that the height map has smeared out over it.
// asl: true: those heights are over the sea, not over the water there (for a town with none: rothenburg-rathaus).
// grit: [ [ x0, z0, x1, z1 ], ... ], gravel or dust there, whatever park the map has: a palace garden's walks, a bare hilltop (its lawns stay).
// fleet: the floats within so many metres have a fishing fleet along them. marina: true: it stands on the water, and the marina's floats round it are the map's own.
// ramps: { own: [ [ x0, z0, x1, z1 ], ... ], wide, lines: [ [ x, z, high, x, z, high, ... ], ... ] }: a ferry terminal's roads up in the air run along those lines, so
// high over the water and so wide (m); the footways within its `own` boxes are the model's. off: [ [ x, z ], ... ], where a street on the ground, under them, that ends there is left out; dug: true, the lanes under the deck, mapped as tunnels, are too. piers: true, a road the map has as a pier, not a bridge, is up in the air too. split: [x, z], where such a road leaves the ground. gone: as `off`, for a bridge that's the model's.
// way: the footpath over such a bridge is a road this wide (m), since you'd want to drive it.
// boards: the footways the map has as bridges within this many metres are boardwalks on the forest floor, not decks up in the air (those it gives a layer of their own are up there).
// yard: the box (as `clear` is; or a list of them), or how far round it, of paved ground that's its own: no lawn, trees or street things there.
// parts: [ [ another's model, x, z, turned from its heading by (degrees), its height over the sea (one afloat: 0; on the ground there, if not said) ], ... ]: what stands round it, a dock's cranes and ships.
// placed: only in a place built on demand, not a listed city (which draws it itself).
// works: boxes (as `clear` is) of a port's or a works' own ground: paved, with no trees, street things, parked cars, containers or moored
// boats, but with the railway's tracks as the map has them; `reach` says how far they go, for a place whose edge runs through it.
// level: how high (m over the water) the ground in its `flat` box lies, where models side by side stand on it.
// season: [ from, to ], the weeks it's up, each a month and a day (1125: November 25th), over New Year's when `to` is the earlier.
// bare: a box of ground (or a list of them) left as it is, but with no trees, street things or shopfronts on it: under a model whose mapped outline isn't its own,
// or that's the front of a mapped building.
// pits: boxes [ x0, z0, x1, z1, how deep (m) ] of ground let open for what its model has below the street.
// wharf: boxes (as `clear` is) of a port's quay that the open map has as a pier over the water: solid ground to its edge, as high as its `flat`. Its `works`' buildings of no known use are sheds.
// isle: { ring: [ x, z ... ], high, hills: [ [ x, z, how far round, how much higher (m) ] ] }: ground of its own standing `high` m out of the water,
// for an island the open map has only as a pier (isleHeight below; scripts/blender/ has the same sum).
// ride: [ kind, seed, x, z, size ] of a fairground ride (fair.js) turning in the middle of it (or at x, z of its own; size 1: the fair's own).
// skaters: [ x, z (the ice's middle), half its size each way, how high it lies (m), how many ]: people skating on it in winter (skaters.js).
// floods: [ x, z, how strong (1: an airport's) ], floodlights up on the buildings round it that light its ground after dark.
// ball: New York's New Year's Eve ball on its pole, and the year in bulbs (new-year.js).
// grove: [ kind, how tall (m), x0, z0, x1, z1, how far apart (m) ] of trees in rows on its square (only where the city lists its street trees).
// flat: the ground in its `yard`, or its `clear`, is made level (a number: and that many metres round it); or in a box of its own (as `clear` is), where a pond or a garden is to stay as it is. (A fifth number: so much higher or lower than the middle of it, for a terrace cut into a hill.)
// A list of boxes: all of them, at the level of the first ( ruins spread over a wide site, on one model ).
// walls: it has the city walls of its own, so none of the map's (city-walls.js) are drawn within this many metres.
// evened: its `flat` box is made level in a city from the list too, whose ground is otherwise as its file has it.
// hollow: [ x0, z0, x1, z1, how deep ], ground that falls away beside it, below its own level (a ravine full of trees is a slope on the height map).
// shut: the map takes streets through it, as tunnels: an avenue goes on through its model, on the ground, but a lane isn't there (no way in).
// foot: [ x, z ], the spot whose ground it stands on, not the lowest round its middle: where the height map has a building there as a hill.
// open: no trees within this many metres of the line between that spot and it.
// Add one here and its builder in icons.js, or its model's file to landmarks.js's ICONS.
export const ICON_PLACES = [
	{ id: 'eiffel-tower', lat: 48.85826, lon: 2.29451, reach: 72, heading: 46 },
	{ id: 'arc-de-triomphe', lat: 48.87378, lon: 2.29504, reach: 28, heading: 116 },
	{ id: 'statue-of-liberty', lat: 40.68925, lon: - 74.04450, reach: 48, heading: 135 },
	// (Seen whole from the far bank, or from Westminster Bridge, driving east: the start.)
	{ id: 'london-eye', lat: 51.50330, lon: - 0.11953, reach: 66, heading: 10, size: [ 135, 90 ], clear: [ - 70, - 24, 70, 25 ], stand: [ - 309, - 236, - 130, - 40 ] },
	{ id: 'space-needle', lat: 47.62051, lon: - 122.34928, reach: 26, heading: 0 },
	{ id: 'cn-tower', lat: 43.64256, lon: - 79.38706, reach: 34, heading: 0, stand: [ - 370, 27 ], open: 16 },
	{ id: 'leaning-tower', lat: 43.72299, lon: 10.39659, reach: 11, heading: 180 },
	{ id: 'gateway-arch', lat: 38.62470, lon: - 90.18478, reach: 20, heading: 110 },
	{ id: 'red-steps', lat: 40.75897, lon: - 73.98513, reach: 6, heading: 209 },
	// Coney Island (coney-island.js).
	{ id: 'wonder-wheel', lat: 40.574158, lon: - 73.979124, far: 110, reach: 24, heading: 187, size: [ 14, 43 ], clear: [ - 7, - 7, 7, 7 ], flat: true },
	{ id: 'parachute-jump', lat: 40.572978, lon: - 73.984396, far: 170, reach: 12, heading: 7, size: [ 28, 28 ], clear: [ - 6, - 6, 6, 6 ] },
	// New York (models: scripts/blender/new-york.py).
	{ id: 'the-met', lat: 40.779104, lon: - 73.962662, far: 170, reach: 60, heading: 118.9, size: [ 30, 305 ], clear: [ 0, 0, 0, 0 ], yard: [ - 1, - 153, 23, 153 ], stand: [ 36, - 62, 0, 6 ], flat: true },
	// (Its halls to drive through: in by the front steps, out by the temple's glass, onto a lawn as high as their floor.)
	{ id: 'met-hall', lat: 40.779104, lon: - 73.962662, far: 170, reach: 60, heading: 118.9, size: [ 30, 305 ], clear: [ 0, 0, 0, 0 ], bare: [ [ - 56, - 32, 1, 32 ], [ - 19, 30, - 4, 65 ], [ 0, - 24, 26, 24 ] ], stand: [ 36, - 62, 0, 6 ] },
	{ id: 'dendur-hall', lat: 40.779104, lon: - 73.962662, far: 170, reach: 110, heading: 118.9, size: [ 30, 305 ], clear: [ 0, 0, 0, 0 ], bare: [ [ - 21, - 102, - 2, - 27 ], [ - 36, - 120, - 2, - 101 ], [ - 99, - 150, - 35, - 100 ], [ - 52, - 176, - 28, - 146 ] ], stand: [ 36, - 62, 0, 6 ], flat: [ - 92, - 160, - 46, - 157, 3.9 ] },
	{ id: 'glass-cube', lat: 40.763842, lon: - 73.972965, far: 90, reach: 12, heading: 29.3, size: [ 16, 16 ], floods: [ [ 0, 0, 0.42 ] ], clear: [ - 6, - 6, 6, 6 ], yard: [ - 24, - 14, 24, 14 ], flat: true, pits: [ [ - 3.6, - 3.6, 3.6, 3.6, 6 ] ], stand: [ 40, - 27, 0, 0 ], open: 12 },
	{ id: 'harlem-theater', lat: 40.809895, lon: - 73.950136, far: 80, reach: 12, heading: 211.6, size: [ 10, 16 ], clear: [ 0, 0, 0, 0 ], bare: [ - 2, - 8, 8, 8 ], stand: [ 14, - 42, 0, 0 ], open: 12 },
	{ id: 'plaza-hotel', lat: 40.76446, lon: - 73.974415, far: 260, reach: 48, heading: 28.5, size: [ 66, 90 ], clear: [ 0, 0, 0, 0 ], bare: [ - 35, - 46, 35, 46 ], stand: [ 39, 104, 0, 28 ], open: 10 },
	{ id: 'st-bartholomews-church', lat: 40.757257, lon: - 73.972968, far: 180, reach: 50, heading: 29.3, size: [ 62, 64 ], clear: [ - 18, - 30, 14, 12 ], stand: [ - 40, - 62, - 2, - 34 ], open: 8 },
	{ id: 'bryant-fountain', lat: 40.753597, lon: - 73.983233, far: 110, reach: 60, heading: 29, size: [ 60, 40 ], clear: [ 0, 0, 0, 0 ], yard: [ - 7, - 94, 13, - 76 ], flat: [ - 36, - 112, 40, 16 ], stand: [ 3, - 128, 3, - 84 ], open: 7, ride: [ 'carousel', 5, - 41.5, - 39, 0.46 ] },
	{ id: 'bryant-rink', lat: 40.753597, lon: - 73.983233, far: 110, reach: 60, heading: 29, season: [ 1024, 301 ], size: [ 60, 40 ], clear: [ 0, 0, 0, 0 ], yard: [ - 17, - 74, 29, 11 ], skaters: [ 2.5, - 32, 14.2, 25, 0.35, 44 ], floods: [ [ 2, - 32, 0.4 ] ] },
	{ id: 'bryant-tree', lat: 40.753597, lon: - 73.983233, far: 200, reach: 60, heading: 29, season: [ 1124, 106 ], size: [ 60, 40 ], clear: [ 0, 0, 0, 0 ] },
	{ id: 'wollman-rink', lat: 40.7679, lon: - 73.97445, far: 130, reach: 60, heading: 29, size: [ 60, 60 ], clear: [ 10, - 52, 46, 33 ], yard: [ - 26, - 45, 46, 33 ], flat: 6, stand: [ - 38, 40, 4, - 4 ], open: 14 },
	{ id: 'wollman-ice', lat: 40.7679, lon: - 73.97445, far: 130, reach: 60, heading: 29, season: [ 1018, 322 ], size: [ 60, 60 ], clear: [ 0, 0, 0, 0 ], skaters: [ 3, - 6, 23.4, 32.4, 0.17, 60 ], floods: [ [ 3, - 6, 0.4 ] ] },
	{ id: 'maine-monument', lat: 40.768243, lon: - 73.980991, far: 60, reach: 12, heading: 255, size: [ 26, 20 ], clear: [ - 4, - 9, 11, 9 ], yard: 13, flat: true, stand: [ 44.6, - 25.7 ], open: 12 },
	{ id: 'columbus-circle', lat: 40.76807, lon: - 73.981901, far: 110, reach: 24, heading: 209, size: [ 46, 46 ], floods: [ [ 0, 0, 0.3 ] ], clear: [ - 8, - 8, 8, 8 ], yard: 30, flat: true },
	{ id: 'rockefeller-rink', lat: 40.758653, lon: - 73.978451, far: 60, reach: 20, heading: 119, size: [ 30, 48 ], clear: [ 0, 0, 0, 0 ], yard: [ - 16, - 24, 14, 24 ], flat: true, stand: [ 84, 0, - 18, 0 ], open: 9, skaters: [ 0, 0, 8.6, 17.6, 0.09, 24 ], floods: [ [ 0, 0, 0.42 ] ] },
	{ id: 'rockefeller-tree', lat: 40.758653, lon: - 73.978451, far: 160, reach: 56, heading: 119, size: [ 80, 14 ], clear: [ 0, 0, 0, 0 ], yard: [ - 25, - 7, - 12, 7 ], stand: [ 84, 0, - 18, 0 ], open: 9, season: [ 1125, 110 ] },
	{ id: 'channel-gardens', lat: 40.758653, lon: - 73.978451, far: 90, reach: 76, heading: 119, size: [ 56, 6 ], clear: [ 0, 0, 0, 0 ], yard: [ 16, - 8, 82, 8 ] },
	{ id: 'atlas', lat: 40.758944, lon: - 73.977181, far: 60, reach: 8, heading: 119, size: [ 7, 7 ], clear: [ 0, 0, 0, 0 ], yard: [ - 4, - 15, 15, 15 ] },
	{ id: 'charging-bull', lat: 40.705563, lon: - 74.013444, far: 40, reach: 5, heading: 14, size: [ 4.9, 2.4 ], clear: [ 0, 0, 0, 0 ], yard: [ - 5, - 4, 5, 4 ] },
	{ id: 'pulitzer-fountain', lat: 40.764088, lon: - 73.973576, far: 70, reach: 15, heading: 29, size: [ 25, 23 ], clear: [ - 6, - 6, 6, 6 ], yard: [ - 14, - 14, 14, 14 ] },
	{ id: 'sherman-monument', lat: 40.764621, lon: - 73.973202, far: 70, reach: 8, heading: 209, size: [ 11, 8 ], clear: [ - 5, - 4, 5, 4 ], yard: [ - 8, - 5, 8, 5 ] },
	{ id: 'george-washington', lat: 40.735172, lon: - 73.990698, far: 60, reach: 8, heading: 183, size: [ 12, 12 ], clear: [ - 5, - 5, 5, 5 ], yard: [ - 8, - 8, 8, 8 ] },
	{ id: 'washington-square-fountain', lat: 40.73082, lon: - 73.997447, far: 90, reach: 14, heading: 29, size: [ 25, 25 ], clear: [ - 8, - 8, 8, 8 ], yard: [ - 14, - 14, 14, 14 ], flat: true },
	{ id: 'bethesda-fountain', lat: 40.774314, lon: - 73.970835, far: 90, reach: 16, heading: 209, size: [ 30, 30 ], clear: [ - 10, - 10, 10, 10 ], yard: [ - 17, - 17, 17, 17 ], flat: true },
	// (The science museum's hall of 1964 and its two real rockets, in the park with the Unisphere: x north, z east.)
	// (The liners at the passenger ship terminal on Twelfth Avenue, and at Red Hook's; no line's own.)
	{ id: 'midtown-ship', as: 'cruise-ship', lat: 40.766773, lon: - 73.999703, far: 300, reach: 0, heading: 119.1, size: [ 300, 38 ], clear: [ - 150, - 12, 150, 12 ] },
	{ id: 'midtown-ship-2', as: 'cruise-ship', lat: 40.768047, lon: - 73.998835, far: 300, reach: 0, heading: 119.1, size: [ 300, 38 ], clear: [ - 150, - 12, 150, 12 ] },
	{ id: 'red-hook-ship', as: 'cruise-ship', lat: 40.682960, lon: - 74.014362, far: 300, reach: 0, heading: 50, size: [ 300, 38 ], clear: [ - 150, - 12, 150, 12 ] },
	{ id: 'new-museum', lat: 40.722403, lon: - 73.99301, far: 260, reach: 30, heading: 16.2, size: [ 38, 32 ], clear: [ - 26.5, - 1, 12, 32 ], flat: true, stand: [ - 5, - 44, - 6, 4 ], open: 14 },
	{ id: 'cleopatras-needle', lat: 40.77965, lon: - 73.9654, far: 200, reach: 14, heading: 28.9, size: [ 26, 26 ], clear: [ - 13, - 13, 13, 13 ], bare: [ - 14, - 14, 14, 14 ], flat: true, stand: [ 40, 31, 0, 0 ], open: 16 },
	{ id: 'kingsbridge-armory', lat: 40.867906, lon: - 73.898525, far: 260, reach: 110, heading: 210, size: [ 132, 180 ], clear: [ - 122, - 92, 8, 94 ], most: 30000, flat: true, stand: [ 43, 84, 0, 4 ], open: 16 },
	{ id: 'newtown-creek-eggs', lat: 40.733278, lon: - 73.944343, far: 420, reach: 90, heading: 353.8, size: [ 180, 68 ], clear: [ - 92, - 34, 76, 33 ], most: 6000, flat: true, stand: [ - 158, - 35.6, - 40, 4 ], open: 14 },
	{ id: 'hall-of-science', lat: 40.747531, lon: - 73.851963, far: 220, reach: 90, heading: 0, size: [ 150, 126 ], clear: [ - 86, - 28, 64, 75 ], most: 20000, foot: [ 44, - 36 ], yard: [ 19, - 51, 69, - 21 ], flat: [ 18, - 53, 70, - 19 ], stand: [ 81, 18, 44, - 34 ], open: 14, floods: [ [ 42, - 42, 0.45 ] ] },
	{ id: 'unisphere', lat: 40.746395, lon: - 73.845077, far: 200, reach: 48, heading: 0, size: [ 94, 94 ], floods: [ [ 0, 0, 0.4 ] ], clear: [ - 20, - 20, 20, 20 ], yard: [ - 48, - 48, 48, 48 ], stand: [ 20, - 108 ], open: 22, flat: true },
	// (The two ballparks: x is north, z east. A car can go in through the outfield.)
	// (The World's Fair's state pavilion, south of it: the great tent, and its three towers.)
	{ id: 'state-pavilion', lat: 40.743519, lon: - 73.844348, far: 150, reach: 60, heading: 157.2, size: [ 106, 82 ], clear: [ - 54, - 42, 54, 42 ], yard: [ - 56, - 44, 56, 44 ], stand: [ 126, - 50, - 10, 8 ], open: 30, flat: true },
	{ id: 'pavilion-towers', lat: 40.743952, lon: - 73.844922, far: 150, reach: 16, heading: 0, size: [ 32, 32 ], clear: [ - 16, - 16, 16, 16 ], yard: [ - 17, - 17, 17, 17 ], stand: [ 165, - 62, 0, 0 ], open: 20, flat: true },
	{ id: 'tennis-stadium', lat: 40.749891, lon: - 73.847044, far: 200, reach: 100, heading: 156, size: [ 162, 162 ], clear: [ - 60, - 60, 60, 60 ], yard: [ - 88, - 88, 88, 88 ], stand: [ - 105, 123, 0, 0 ], open: 30, flat: true },
	// (The railway's arch over Hell Gate: x along it, from Wards Island to Queens. Its tracks are rail-bridges.js's.)
	// (Its roads are the map's own.)
	{ id: 'kosciuszko-bridge', lat: 40.72829, lon: - 73.928206, far: 420, reach: 60, heading: 41.2, size: [ 290, 70 ], clear: [ 0, 0, 0, 0 ], stand: [ - 215, 16, 0, 8 ], open: 20 },
	{ id: 'hell-gate', lat: 40.78255, lon: - 73.92199, far: 420, reach: 60, heading: 135.1, size: [ 356, 40 ], clear: [ - 178, - 19, 178, 19 ], stand: [ 135, - 299, - 20, 0 ], open: 30 },
	// (The apartments with the curling steel bands beside the High Line: x is uptown, z toward 10th Avenue.)
	{ id: 'chevron-house', lat: 40.750958, lon: - 74.00301, far: 90, reach: 40, heading: 28.75, size: [ 62, 56 ], clear: [ [ - 8, - 22, 23, 28 ], [ - 34, - 22, - 4, - 10 ] ], stand: [ 34, 78, 18, 6 ], open: 9 },
	{ id: 'sugar-refinery', lat: 40.714417, lon: - 73.967302, far: 220, reach: 60, heading: 289.6, size: [ 90, 100 ], clear: [ [ - 23, - 40, 29, 40 ], [ 57, - 67, 67, - 48 ] ], flat: [ - 23, - 40, 29, 40 ], stand: [ 86, - 14, 8, 0 ], open: 24 },
	// (The old fort at the Battery, its gate open to the city; and the ships at the foot of Fulton Street: x is the square-rigger's bow.)
	{ id: 'castle-clinton', lat: 40.70346, lon: - 74.01677, far: 110, reach: 34, heading: 63.9, size: [ 64, 64 ], clear: [ - 32, - 32, 25, 32 ], yard: [ - 21, - 21, 21, 21 ], flat: true, stand: [ 52, - 3, 0, 0 ], open: 14 },
	{ id: 'seaport-ships', lat: 40.705258, lon: - 74.003031, far: 150, reach: 60, heading: 318.4, size: [ 104, 90 ], clear: [ [ - 46, - 9, 46, 9 ], [ - 50, 32, - 5, 50 ] ], yard: [ - 110, - 30, 78, 62 ], stand: [ 62, 22, 0, 6 ], open: 20 },
	{ id: 'prospect-park-boathouse', lat: 40.660823, lon: - 73.96528, far: 90, reach: 30, heading: 276.6, size: [ 36, 44 ], clear: [ - 7, - 16, 7, 16 ], yard: [ - 7, - 21, 14, 21 ], flat: [ - 9, - 22, 13, 22 ], stand: [ 47, - 28, 4, 0 ], open: 16 },
	{ id: 'soldiers-sailors-monument', lat: 40.792101, lon: - 73.978938, far: 120, reach: 34, heading: 209, size: [ 58, 30 ], clear: [ - 12, - 12, 12, 12 ], yard: [ - 16, - 16, 44, 16 ], stand: [ 66, - 5, 0, 0 ], open: 16, flat: [ - 16, - 16, 44, 16 ] },
	// Midtown and Wall Street up close (new_york_midtown.py, new_york_cathedral.py, new_york_wall_street.py). Grand Central's street floor, with the terrace the viaduct
	// runs on, and the halls and tower behind the Stock Exchange's front are still shapes (scripts/new-york/shapes/).
	{ id: 'ny-public-library', lat: 40.753142, lon: - 73.982288, far: 130, reach: 70, heading: 28.9, size: [ 138, 106 ], clear: [ - 62, - 42, 67, 46 ], yard: [ - 60, 36, 78, 63 ], flat: [ - 62, - 42, 78, 63 ], stand: [ 8, 114, 6, 40 ], open: 24 },
	{ id: 'grand-central', lat: 40.752648, lon: - 73.977274, far: 130, reach: 60, heading: 28.8, size: [ 102, 116 ], clear: [ 0, 0, 0, 0 ], yard: [ - 62, - 18, - 26, 18 ], stand: [ - 205, - 9, - 40, 0 ] },
	// (Its inside, to drive through, halls.js: in from 42nd Street, out on Vanderbilt Avenue.)
	{ id: 'grand-central-hall', lat: 40.752648, lon: - 73.977274, far: 130, reach: 60, heading: 28.8, size: [ 102, 116 ], clear: [ 0, 0, 0, 0 ], flat: [ - 50, - 43, 34, 43, 0.15 ], bare: [ [ - 72, - 6, - 40, 6 ], [ 8, - 78, 19, - 50 ] ], stand: [ - 205, - 9, - 40, 0 ] },
	{ id: 'st-patricks', lat: 40.758591, lon: - 73.976364, far: 170, reach: 70, heading: 28.8, size: [ 52, 128 ], clear: [ - 20, - 40, 20, 62 ], yard: [ - 26, - 44, 26, 82 ], flat: true, stand: [ 67, - 63, 0, - 34 ], open: 20 },
	{ id: 'bridge-bus-station', lat: 40.8489, lon: - 73.9383, far: 260, reach: 74, heading: 104.2, size: [ 146, 58 ], clear: [ - 84, - 26, 66, 37 ], shut: true, most: 12000, foot: [ 66, 6 ], stand: [ 64, 92, 18, 8 ], open: 14 },
	{ id: 'st-nicholas-shrine', lat: 40.710134, lon: - 74.013199, far: 200, reach: 30, heading: 28.9, size: [ 34, 68 ], clear: [ - 34, - 47, 16, 19 ], yard: [ - 15, - 46, 15, 17 ], flat: [ 15.5, - 46, 20, 18 ], foot: [ 18, 0 ], stand: [ 26, - 74, 0, - 8 ], open: 14 },
	{ id: 'st-pauls-chapel', lat: 40.711315, lon: - 74.009196, far: 180, reach: 34, heading: 32.9, size: [ 50, 90 ], clear: [ - 13, - 26, 13, 21 ], yard: [ - 14, 14, 15, 24 ], flat: [ - 14, - 27, 15, 23 ], stand: [ 36, 33, 2, 10 ], open: 16, grove: [ [ 'oak', 5, 15, - 22, 22, 8, 14 ], [ 'oak', 6, - 24, - 22, - 14.5, 9, 14 ], [ 'oak', 9, - 23, - 64, 21, - 29, 17 ] ] },
	{ id: 'trinity-church', lat: 40.708056, lon: - 74.01232, far: 140, reach: 40, heading: 31.5, size: [ 54, 68 ], clear: [ - 24, - 18, 24, 46 ], yard: [ - 14, 31, 20, 48 ], flat: [ - 47, - 29, 84, 50 ], stand: [ - 3, 98, 3, 38 ], open: 20, grove: [ [ 'oak', 12, 33, - 15, 66, 36, 16 ], [ 'oak', 11, - 41, - 6, - 30, 36, 14 ] ] },
	{ id: 'stock-exchange', lat: 40.706826, lon: - 74.011039, far: 90, reach: 24, heading: 25.26, size: [ 46, 12 ], clear: [ 0, 0, 0, 0 ], yard: [ - 23, - 4, 23, 6 ], stand: [ 38, 14, - 2, 0 ], open: 14 },
	{ id: 'federal-hall', lat: 40.707328, lon: - 74.010247, far: 90, reach: 30, heading: 36.4, size: [ 64, 30 ], clear: [ - 20, - 10, 20, 10 ], yard: [ - 36, - 15, - 28, 15 ], flat: [ - 35, - 15, 29, 15 ], stand: [ - 83, - 6, - 28, 0 ], open: 14 },
	{ id: 'washington-square-arch', lat: 40.731235, lon: - 73.997104, far: 100, reach: 14, heading: 32.7, size: [ 11, 22 ], clear: [ - 5, - 5, 5, 5 ], yard: [ - 34, - 20, 22, 20 ], flat: [ - 8, - 14, 8, 14 ], stand: [ 73, - 8, 0, 0 ], open: 16 },
	{ id: 'new-york-city-hall', lat: 40.71277, lon: - 74.006006, far: 120, reach: 40, heading: 33.5, size: [ 56, 70 ], clear: [ - 20, - 32, 16, 36 ], yard: [ - 62, - 34, - 14, 38 ], flat: [ - 28, - 33, 16, 37 ], stand: [ - 108, 15, - 14, 0 ], open: 16 },
	// (The tops and doorways of two towers whose shafts are light shapes, scripts/new-york/shapes: nothing mapped is cleared for them.)
	{ id: 'woolworth', lat: 40.712341, lon: - 74.008227, far: 220, reach: 44, heading: 31.4, size: [ 60, 60 ], clear: [ 0, 0, 0, 0 ], bare: [ - 18, 13.6, 30, 19 ], stand: [ 98, 31, 6, 15 ], open: 14 },
	{ id: 'municipal-building', lat: 40.713033, lon: - 74.003589, far: 200, reach: 64, heading: 35.8, size: [ 122, 58 ], clear: [ 0, 0, 0, 0 ], bare: [ - 72, - 30, 54, - 12 ], stand: [ - 24, - 165, - 9, - 26 ], open: 16 },
	// (Times Square's ball on its pole, new-year.js: drawn in code, on the roof of its tower's light shape.)
	{ id: 'times-square-ball', lat: 40.756135, lon: - 73.986575, far: 500, reach: 12, heading: 14.4, size: [ 10, 14 ], clear: [ 0, 0, 0, 0 ], ball: true },
	// (The clock tower on Madison Square: its top and its clocks on a light shape; and the post office's front, before its mapped building.)
	{ id: 'met-life-tower', lat: 40.741268, lon: - 73.98736, far: 420, reach: 20, heading: 29, size: [ 28, 32 ], clear: [ 0, 0, 0, 0 ], bare: [ - 8, - 18, 8, - 12 ], stand: [ - 62, - 185, 0, - 10 ], open: 12 },
	{ id: 'post-office', lat: 40.751292, lon: - 73.99532, far: 200, reach: 76, heading: 28.9, size: [ 118, 150 ], clear: [ 0, 0, 0, 0 ], yard: [ - 45.4, 58, 45.4, 75 ], bare: [ - 60, 56, 60, 78 ], stand: [ - 95, 88, 0, 72 ], open: 14 },
	// (The train hall in its court, to drive through, halls.js: in from 33rd Street, out to 31st.)
	{ id: 'moynihan-hall', lat: 40.751292, lon: - 73.99532, far: 200, reach: 76, heading: 28.9, size: [ 118, 150 ], clear: [ 0, 0, 0, 0 ], flat: [ - 60, - 22, 60, 35 ], bare: [ - 74, - 2, 74, 14.4 ], stand: [ 79, - 40, 40, 6 ],
		pits: [ [ - 30.2, - 7.95, - 20.6, - 5.25, 5 ], [ - 30.2, 17.85, - 20.6, 20.55, 5 ], [ - 12.9, - 7.95, - 3.3, - 5.25, 5 ], [ - 12.9, 17.85, - 3.3, 20.55, 5 ], [ 4.3, - 7.95, 13.9, - 5.25, 5 ], [ 4.3, 17.85, 13.9, 20.55, 5 ], [ 21.6, - 7.95, 31.2, - 5.25, 5 ], [ 21.6, 17.85, 31.2, 20.55, 5 ] ] },
	// (The round arena over the station: in from Eighth Avenue, 33rd or 31st Street, under the stands and out on its court.)
	{ id: 'garden-hall', lat: 40.750516, lon: - 73.993465, far: 200, reach: 80, heading: 24.5, size: [ 130, 150 ], clear: [ 0, 0, 0, 0 ], flat: [ - 68, - 78, 72, 66 ], bare: [ [ - 64, - 76, 66, 64 ], [ 60, - 8, 76, 8 ], [ - 75, - 8, - 60, 8 ], [ - 17, - 86, 17, - 70 ] ], stand: [ - 62, - 92, - 4, - 78 ] },
	{ id: 'carnegie-hall', lat: 40.765041, lon: - 73.979914, far: 220, reach: 42, heading: 29.2, size: [ 72, 52 ], clear: [ 0, 0, 0, 0 ], bare: [ - 38, - 27, 36, 27 ], stand: [ 42, - 80, 18, - 12 ], open: 12 },
	// The terminal of the orange ferries, its name in blue neon (its front is where the map has it, the canopy out over the plaza).
	{ id: 'pier-17', lat: 40.705522, lon: - 74.001573, far: 170, reach: 62, heading: 320, size: [ 112, 72 ], floods: [ [ 62, - 48, 0.35 ] ], clear: [ - 54, - 33, 54, 33 ], bare: [ - 53, - 42, 72, 33 ], stand: [ 92, - 62, 24, - 12 ], open: 14 },
	{ id: 'smallpox-hospital', lat: 40.751607, lon: - 73.959595, far: 130, reach: 24, heading: 307.3, size: [ 48, 58 ], clear: [ - 22, - 27, 15, 27 ], bare: [ - 22, - 28, 23, 29 ], stand: [ 29, 41, 4, 2 ], open: 16 },
	{ id: 'whitehall-terminal', lat: 40.701431, lon: - 74.013106, far: 170, reach: 62, heading: 6, size: [ 125, 105 ], floods: [ [ 32, 0, 0.4 ] ], clear: [ - 96, - 34, 1, 72 ], bare: [ - 2, - 34, 22, 34 ], foot: [ 10, 0 ], stand: [ 58, - 6, 0, 0 ], open: 14 },
	{ id: 'restaurant-corner', lat: 40.8054866, lon: - 73.9652368, far: 160, reach: 24, heading: 28.6, size: [ 31, 29 ], clear: [ - 12, - 11, 12, 12 ], bare: [ - 16, - 18, 3, - 14 ], stand: [ - 45, - 26.5, - 14, - 13 ], open: 6 },
	{ id: 'bedford-corner', lat: 40.732297, lon: - 74.00524, far: 140, reach: 22, heading: 337, size: [ 29, 9 ], clear: [ - 6, - 3, 6, 3 ], bare: [ 2, - 10, 20, 7 ], stand: [ 48, - 10.8, 12, - 3 ], open: 6 },
	{ id: 'herald-square-store', lat: 40.750419, lon: - 73.988004, far: 220, reach: 80, heading: 98.1, size: [ 148, 62 ], clear: [ [ - 26, 18, 3, 45 ], [ - 4, - 2, 6, 10 ] ], bare: [ - 30, - 34, 6, 46 ], stand: [ 24, 82, - 4, 16 ], open: 9 },
	{ id: 'herald-square-lights', lat: 40.750419, lon: - 73.988004, far: 220, reach: 80, heading: 98.1, size: [ 148, 62 ], clear: [ 0, 0, 0, 0 ], season: [ 1120, 106 ] },
	{ id: 'bennett-clock', lat: 40.750396, lon: - 73.987598, far: 90, reach: 8, heading: 199, size: [ 6, 7 ], clear: [ - 5, - 5, 5, 5 ], most: 80, yard: [ - 5, - 6, 8, 6 ], floods: [ [ 9, 0, 0.12 ] ] },
	{ id: 'firehouse', lat: 40.71956, lon: - 74.00665, far: 140, reach: 16, heading: 8, size: [ 27, 10 ], clear: [ - 9, 0, 9, 5 ], bare: [ - 14, - 8, 20, 7 ], stand: [ 52, - 18, 10, 0 ], open: 6 },
	{ id: 'court-house', lat: 40.714275, lon: - 74.001491, far: 240, reach: 66, heading: 45.7, size: [ 100, 120 ], clear: [ 0, 0, 0, 0 ], bare: [ - 54, - 72, - 8, - 36 ], foot: [ - 35.7, - 62 ], stand: [ 24, - 104, - 26, - 46 ], open: 14 },
	{ id: 'helmsley', lat: 40.754453, lon: - 73.97628, far: 300, reach: 56, heading: 29.6, size: [ 62, 106 ], clear: [ 0, 0, 0, 0 ], bare: [ 24, 0, 36, 49 ], stand: [ 170, 12, 28, 23 ], open: 14 },
	{ id: 'chrysler', lat: 40.751577, lon: - 73.975402, far: 260, reach: 40, heading: 29.1, size: [ 63, 64 ], clear: [ 0, 0, 0, 0 ], bare: [ - 9, - 33, 18, - 27 ], stand: [ - 300, - 40.5, 0, - 10 ], open: 12 },
	{ id: 'empire-state', lat: 40.748443, lon: - 73.985657, far: 300, reach: 66, heading: 29.1, size: [ 60, 130 ], clear: [ 0, 0, 0, 0 ], bare: [ - 9.5, 63, 9.5, 69 ], stand: [ 270, 80, 0, 20 ], open: 12 },
	{ id: 'music-hall', lat: 40.760054, lon: - 73.979836, far: 150, reach: 40, heading: 28.9, size: [ 66, 96 ], clear: [ 0, 0, 0, 0 ], bare: [ - 36, - 24.4, 32, 28 ], stand: [ - 62, - 36, - 26, - 18 ], open: 16 },
	{ id: 'music-hall-tree', lat: 40.760054, lon: - 73.979836, far: 150, reach: 30, heading: 28.9, size: [ 6, 6 ], clear: [ 0, 0, 0, 0 ], season: [ 1115, 105 ] },
	// Bowling Green's great customs house, the four continents sitting before it.
	{ id: 'custom-house-new-york', lat: 40.70406, lon: - 74.013748, far: 190, reach: 80, heading: 82.9, size: [ 84, 106 ], clear: [ - 46, - 48, 37, 50 ], flat: true, stand: [ - 9, - 103, - 4, - 44 ], open: 14 },
	{ id: 'flatiron', lat: 40.74093, lon: - 73.989688, far: 190, reach: 60, heading: 6.2, size: [ 68, 30 ], clear: [ - 16, - 13, 40, 10 ], flat: true, stand: [ 118, 14, 20, 0 ], open: 14 },
	{ id: 'fifth-avenue-clock', lat: 40.742154, lon: - 73.98926, far: 40, reach: 3, heading: 119, size: [ 2, 2 ], clear: [ - 1, - 1, 1, 1 ], bare: [ - 1.5, - 3, 1.5, 3 ] },
	{ id: 'cooper-union', lat: 40.7293658, lon: - 73.9904315, far: 150, reach: 34, heading: 29.1, size: [ 60, 44 ], clear: [ - 26, - 22, 26, 12 ], flat: true, stand: [ - 82, 31, - 28, 0 ], open: 14 },
	{ id: 'jefferson-market', lat: 40.734578, lon: - 73.999193, far: 130, reach: 30, heading: 29.4, size: [ 46, 25 ], clear: [ - 19, - 13, 26, 10 ], flat: true, stand: [ 62, 24, 14, 4 ], open: 14 },
	{ id: 'grace-church', lat: 40.731986, lon: - 73.99091, far: 160, reach: 40, heading: 282.1, size: [ 50, 32 ], clear: [ - 26, - 16, 26, 16 ], flat: true, stand: [ 58, - 104, 14, 0 ], open: 12 },
	{ id: 'brooklyn-borough-hall', lat: 40.692778, lon: - 73.990305, far: 120, reach: 40, heading: 5, size: [ 54, 52 ], clear: [ - 19, - 26, 19, 26 ], yard: [ 17, - 18, 30, 18 ], flat: [ - 19, - 26, 30, 26 ], stand: [ 78, - 14, 0, 0 ], open: 20 },
	{ id: 'long-island-gantries', lat: 40.744779, lon: - 73.958755, far: 90, reach: 26, heading: 283.6, size: [ 14, 42 ], clear: [ - 5, - 21, 7, 21 ], yard: [ - 7, - 21, 6.5, 21 ], flat: true, stand: [ - 58, 3, 0, 0 ], open: 18 },
	{ id: 'high-bridge-tower', lat: 40.842548, lon: - 73.932626, far: 150, reach: 14, heading: 105.9, size: [ 13, 13 ], clear: [ - 7, - 7, 7, 7 ], yard: [ - 8, - 8, 8, 8 ], flat: true, stand: [ 0, 52, 0, 0 ], open: 14 },
	{ id: 'greenwood-gate', lat: 40.658117, lon: - 73.994704, far: 70, reach: 32, heading: 350, size: [ 14, 56 ], clear: [ - 11, - 26, 5, 32 ], flat: true, stand: [ 40, 4, 0, 0 ], open: 14 },
	{ id: 'haupt-conservatory', lat: 40.863934, lon: - 73.881937, far: 150, reach: 80, heading: 57.9, size: [ 72, 154 ], clear: [ - 53, - 77, 17, 77 ], yard: [ - 40, - 61, - 3, 61 ], bare: [ - 53, - 77, 17, 77 ], flat: [ - 53, - 77, 17, 77 ], stand: [ - 36, - 24, 2, 8 ], open: 20 },
	{ id: 'cloisters', lat: 40.8649, lon: - 73.9319, far: 120, reach: 50, heading: 109.3, size: [ 74, 96 ], clear: [ - 28, - 46, 46, 49 ], yard: [ - 31, - 45, 38, 47 ], summit: true, stand: [ 50, - 65, 18, - 16 ], open: 13 },
	{ id: 'ellis-island', lat: 40.699112, lon: - 74.039523, far: 200, reach: 66, heading: 223.9, size: [ 84, 122 ], clear: [ [ - 24, - 58, 24, 58 ], [ - 46, 102, - 36, 112 ] ], stand: [ 142, - 14, 0, 2 ], open: 34, flat: [ - 24, - 58, 24, 58 ] },
	{ id: 'meadowlands-stadium', lat: 40.813528, lon: - 74.074361, far: 260, reach: 170, heading: 349.5, size: [ 286, 232 ], clear: [ - 168, - 176, 168, 150 ], yard: [ - 150, - 122, 150, 122 ], stand: [ 196, 49, 100, 25 ], flat: true, floods: [ [ - 40, 0, 1.6 ], [ 40, 0, 1.6 ] ] },
	{ id: 'liberty-terminal', lat: 40.707218, lon: - 74.034816, far: 200, reach: 72, heading: 98.6, size: [ 64, 114 ], clear: [ - 62, - 50, 3, 68 ], stand: [ 12, - 80, - 2, - 4 ], open: 14 },
	{ id: 'hoboken-terminal', lat: 40.7349, lon: - 74.0275, far: 260, reach: 175, heading: 90, size: [ 444, 246 ], most: 40000, clear: [ [ - 200, - 60, 34, 45 ], [ 6, - 96, 36, - 60 ] ], bare: [ - 226, - 68, 118, 54 ], stand: [ - 12, - 112, 18, - 62 ], open: true, flat: [ - 226, - 66, 40, 50 ], floods: [ [ - 2, - 72, 0.5 ] ] },
	{ id: 'yankee-stadium', lat: 40.8296, lon: - 73.9262, far: 200, reach: 150, heading: 0, size: [ 262, 270 ], clear: [ - 60, - 80, 60, 40 ], yard: [ - 118, - 128, 112, 66 ], stand: [ - 165, - 90, - 30, - 60 ], flat: true },
	{ id: 'citi-field', lat: 40.7571, lon: - 73.8458, far: 200, reach: 160, heading: 0, size: [ 290, 270 ], clear: [ - 150, - 130, 90, 125 ], yard: [ - 150, - 120, 100, 110 ], stand: [ - 208, - 72, - 140, - 34 ], open: 24, flat: true },
	{ id: 'guggenheim', lat: 40.782991, lon: - 73.958888, far: 120, reach: 40, heading: 299, size: [ 42, 66 ], clear: [ - 20, - 20, 10, 20 ], yard: [ - 29, - 34, 24, 36 ], stand: [ 36, 62, - 2, 0 ], open: 14, flat: true },
	{ id: 'lincoln-center', lat: 40.7725, lon: - 73.9835, far: 160, reach: 110, heading: 119, size: [ 230, 212 ], floods: [ [ 5, 14, 0.42 ] ], clear: [ [ - 130, - 6, - 90, 40 ], [ 0, 55, 40, 100 ], [ 0, - 75, 40, - 30 ] ], yard: [ - 38, - 11, 60, 40 ], stand: [ 86, 14, - 38, 14 ], open: 26, flat: true },
	{ id: 'brooklyn-library', lat: 40.6724353, lon: - 73.9683132, far: 190, reach: 50, heading: 303.1, size: [ 114, 128 ], clear: [ - 82, - 71, 21, 59 ], most: 12000, foot: [ 26, 0 ], yard: [ 19, - 27, 42, 29 ], stand: [ 82, - 4, 10, - 4 ], open: 20, floods: [ [ 34, 0, 0.5 ] ], grove: [ [ 'cherry', 5, 22, 15, 31, 24, 5 ], [ 'cherry', 5, 22, - 24, 31, - 15, 5 ] ] },
	{ id: 'grand-army-arch', lat: 40.672989, lon: - 73.969902, far: 80, reach: 16, heading: 170.5, size: [ 10, 26 ], clear: [ - 6, - 13, 6, 13 ], yard: [ - 12, - 16, 12, 16 ], stand: [ 93, 7 ], open: 16, flat: true },
	{ id: 'saint-john', lat: 40.803753, lon: - 73.961648, far: 170, reach: 95, heading: 299, size: [ 182, 80 ], clear: [ - 40, - 24, 40, 24 ], yard: [ 86, - 42, 110, 42 ], stand: [ 160, - 4, 90, - 4 ], open: 20, flat: [ - 40, - 24, 40, 24 ] },
	{ id: 'low-library', lat: 40.808223, lon: - 73.961836, far: 140, reach: 40, heading: 209, size: [ 62, 62 ], floods: [ [ 40, 0, 0.4 ] ], clear: [ [ - 12, - 12, 12, 12 ], [ 45, - 10, 70, 34 ] ], yard: [ - 31, - 31, 78, 34 ], stand: [ 118, 0, 20, 0 ], open: 26, flat: true },
	{ id: 'riverside-church', lat: 40.811829, lon: - 73.963177, far: 260, reach: 74, heading: 29.5, size: [ 98, 34 ], clear: [ 0, 0, 0, 0 ], stand: [ - 46, - 40, - 6, 0 ], open: 20 },
	{ id: 'grants-tomb', lat: 40.813453, lon: - 73.963051, far: 90, reach: 24, heading: 200.8, size: [ 46, 30 ], clear: [ - 6, - 6, 6, 6 ], yard: [ - 16, - 18, 26, 18 ], stand: [ 80, 0 ], open: 18, flat: true },
	{ id: 'natural-history', lat: 40.781212, lon: - 73.97408, far: 210, reach: 110, heading: 119, size: [ 215, 205 ], clear: [ - 85, - 90, 95, 95 ], stand: [ 150, - 14, 103, - 14 ], open: 24, flat: [ - 85, - 98, 104, 101 ], shut: true, yard: [ [ - 58, - 97, 103, 100 ], [ 102, - 33, 121, 4 ], [ 24, - 126, 56, - 96 ], [ - 13, 99, 0, 141 ] ] },
	// (Its halls, to drive through, halls.js: up the front steps past the bones and the elephants, out by the planets or under the whale.)
	{ id: 'dinosaur-hall', lat: 40.781212, lon: - 73.97408, far: 210, reach: 110, heading: 119, size: [ 215, 205 ], clear: [ 0, 0, 0, 0 ], bare: [ [ - 60, - 98, 104, 101 ], [ 98, - 33, 126, 4 ], [ 24, - 126, 56, - 88 ], [ - 17, 88, 4, 142 ] ], stand: [ 150, - 14, 103, - 14 ] },
	{ id: 'whale-hall', lat: 40.781212, lon: - 73.97408, far: 210, reach: 110, heading: 119, size: [ 215, 205 ], clear: [ 0, 0, 0, 0 ], stand: [ 150, - 14, 103, - 14 ] },
	{ id: 'intrepid', lat: 40.764774, lon: - 74.00088, far: 240, reach: 150, heading: 119, size: [ 278, 130 ], clear: [ [ - 135, - 28, 135, 28 ], [ 20, - 82, 110, - 62 ] ], stand: [ 190, 40, 110, 0 ], open: 26 },
	{ id: 'vessel', lat: 40.753806, lon: - 74.002172, far: 90, reach: 24, heading: 29, size: [ 84, 84 ], floods: [ [ 0, 0, 0.4 ] ], clear: [ - 12, - 12, 12, 12 ], yard: 41, stand: [ 98, - 13 ], open: 9, flat: true },
	{ id: 'the-shed', lat: 40.753283, lon: - 74.002666, far: 120, reach: 45, heading: 29, size: [ 48, 86 ], clear: [ - 15, - 20, 15, 20 ] },
	{ id: 'oculus', lat: 40.711533, lon: - 74.011430, far: 150, reach: 56, heading: 307, size: [ 116, 66 ], clear: [ - 20, - 12, 20, 12 ], stand: [ 112, 0 ], open: 16, flat: [ - 54, - 20, 54, 20 ] },
	// (Its inside, to drive through, halls.js: from Church Street or Greenwich Street onto a balcony, and down a ramp to the marble floor.)
	{ id: 'oculus-hall', lat: 40.711533, lon: - 74.011430, far: 150, reach: 56, heading: 307, size: [ 116, 66 ], clear: [ 0, 0, 0, 0 ], stand: [ 112, 0 ], open: 16, bare: [ - 82, - 7.5, 82, 7.5 ], flat: [ - 54, - 20, 54, 20 ],
		pits: [ [ - 21.5, - 15.6, 21.5, 15.6, 8.5 ], [ 21.5, - 15.4, 29.8, 15.4, 8.5 ], [ - 29.8, - 15.4, - 21.5, 15.4, 8.5 ], [ 29.8, - 14.3, 35.7, 14.3, 8.5 ], [ - 35.7, - 14.3, - 29.8, 14.3, 8.5 ], [ 35.7, - 13.2, 40.2, 13.2, 8.5 ], [ - 40.2, - 13.2, - 35.7, 13.2, 8.5 ], [ 40.2, - 12.1, 41, 12.1, 8.5 ], [ - 41, - 12.1, - 40.2, 12.1, 8.5 ] ] },
	{ id: 'world-trade-memorial', lat: 40.7115, lon: - 74.0131, far: 110, reach: 100, heading: 29, size: [ 250, 160 ], floods: [ [ 0, - 5, 0.32 ], [ 60, 24, 0.3 ] ], clear: [ [ 0, - 6, 40, 60 ], [ 125, - 20, 160, 15 ] ], pits: [ [ - 72.4, - 0.6, - 17.6, 54.2, 12 ], [ 31.6, - 67.4, 86.4, - 12.6, 12 ] ], stand: [ 13, - 66, 59, - 38 ], open: 10, flat: [ - 80, - 76, 95, 62 ],
		grove: [ [ 'oak', 9, - 82, - 72, - 8, - 10, 7.6 ], [ 'oak', 9, - 82, - 2, - 81, 60, 7.6 ], [ 'oak', 9, - 74, 63, - 14, 64, 7.6 ], [ 'oak', 9, 50, - 3, 90, 56, 8.4 ], [ 'oak', 9, 96, - 72, 97, - 8, 8.4 ] ] },
	{ id: 'brooklyn-arena', lat: 40.6826, lon: - 73.9754, far: 170, reach: 110, heading: 299, size: [ 206, 164 ], floods: [ [ 85, 10, 0.4 ] ], clear: [ [ - 25, - 15, 25, 30 ], [ - 45, - 72, - 25, - 55 ], [ 124, 28, 144, 44 ] ], stand: [ 165, 20, 60, 10 ], open: 20, flat: [ - 90, - 60, 100, 70 ] },
	{ id: 'brooklyn-museum', lat: 40.671242, lon: - 73.963744, far: 170, reach: 95, heading: 15.1, size: [ 126, 166 ], clear: [ - 50, - 15, 0, 30 ], stand: [ 88, - 14, 0, 3 ], open: 22, flat: [ - 60, - 70, 44, 75 ] },
	{ id: 'red-lighthouse', lat: 40.850255, lon: - 73.946961, far: 60, reach: 6, heading: 0, size: [ 9, 9 ], summit: true, stand: [ - 46, 34 ], open: 9 },
	{ id: 'little-island', lat: 40.742, lon: - 74.0104, far: 120, reach: 85, heading: 0, size: [ 140, 140 ], clear: [ - 50, - 60, 45, 40 ], summit: true, stand: [ - 75, 92 ], open: 18,
		isle: { ring: [ 66.6, - 36.8, 61.2, - 26, 57.6, - 22.4, 53.1, - 10.6, 48.6, - 7, 45, 3.9, 39.5, 8.4, 36.8, 19.2, 32.3, 22.8, 31.4, 28.3, 19.6, 48.1, 11.5, 42.7, 1.6, 39.1, - 2.9, 34.6, - 13.8, 30.1, - 18.3, 26.4, - 37.3, 18.3, - 49, 9.3, - 66.2, 1.1, - 35.5, - 54, - 30.1, - 59.4, - 27.4, - 69.4, - 22.8, - 73.9, - 19.2, - 83.8, - 0.2, - 73.9, 4.3, - 69.4, 16, - 66.7, 19.6, - 62.1, 25.1, - 62.1, 40.4, - 54 ],
			high: 4.4, hills: [ [ - 22, - 76, 50, 14 ], [ 62, - 34, 44, 7.5 ], [ - 58, 2, 42, 8 ] ] },
		grove: [ [ 'maple', 6, - 60, - 78, 62, 40, 11 ], [ 'birch', 6, - 53, - 72, 60, 40, 17 ], [ 'cherry', 4.5, - 57, - 66, 60, 40, 19 ] ] },
	// (The tram's two stations, their mouths to the river: cableways.js ends its cables in them.)
	{ id: 'tram-station', lat: 40.757312, lon: - 73.9541, far: 110, reach: 20, heading: 296.1, size: [ 40, 30 ], clear: [ - 12, - 10, 12, 10 ], stand: [ 66, 40, 0, 0 ], open: 12 },
	{ id: 'tram-station-uptown', lat: 40.761212, lon: - 73.964221, far: 110, reach: 20, heading: 116.7, size: [ 36, 30 ], clear: [ - 12, - 10, 12, 10 ], stand: [ 48, 9.7, 0, 0 ], open: 12 },
	{ id: 'carousel-house', lat: 40.704433, lon: - 73.992384, far: 70, reach: 20, heading: 270, size: [ 44, 40 ], floods: [ [ 0, 0, 0.5 ] ], clear: [ - 10, - 10, 10, 10 ], stand: [ - 8, 62, 0, 0 ], open: 12, ride: [ 'carousel', 2 ] },
	{ id: 'flight-center', lat: 40.645755, lon: - 73.777746, far: 200, reach: 120, heading: 265, size: [ 150, 215 ], clear: [ - 62, - 92, 15, 96 ], stand: [ 92, - 34, 0, 5 ], open: 30, flat: [ - 80, - 100, 48, 110 ] },
	{ id: 'belvedere', lat: 40.779327, lon: - 73.968887, far: 90, reach: 36, heading: 29, size: [ 64, 64 ], clear: [ - 8, - 34, 20, 9 ], summit: true, stand: [ 100, 22, 0, - 8 ], open: 22 },
	{ id: 'christ-the-redeemer', lat: - 22.95192, lon: - 43.21049, reach: 14, heading: 90, size: [ 28, 28 ], clear: [ - 110, - 70, 60, 70 ], most: 3000, summit: true, stand: [ - 80, - 3, 0, 0 ], open: 14 },
	// Vancouver (models: scripts/blender/vancouver.py, and city-landmarks.py's, `kit`).
	{ id: 'bc-place', lat: 49.276701, lon: - 123.112005, reach: 100, heading: 51.2, size: [ 232, 193 ], clear: [ - 70, - 60, 70, 60 ], kit: true },
	{ id: 'canada-place', lat: 49.288632, lon: - 123.111035, reach: 70, heading: 61.5, size: [ 522, 109 ], clear: [ - 255, - 42, 262, 42 ], kit: true },
	{ id: 'harbour-centre', lat: 49.284693, lon: - 123.111932, reach: 40, heading: 134.3, size: [ 83, 81 ], clear: [ - 38, - 42, 40, 40 ] },
	{ id: 'science-world', lat: 49.273373, lon: - 123.103654, reach: 50, heading: 65.3, size: [ 100, 81 ], clear: [ - 42, - 38, 42, 38 ], kit: true },
	{ id: 'steam-clock', lat: 49.284384, lon: - 123.108889, reach: 3, heading: 30, size: [ 2, 2 ], clear: [ - 2, - 2, 2, 2 ], kit: true },
	{ id: 'public-library', lat: 49.279725, lon: - 123.115577, reach: 55, heading: 44.8, size: [ 150, 80 ], clear: [ - 76, - 42, 75, 42 ] },
	{ id: 'rogers-arena', lat: 49.277786, lon: - 123.108774, reach: 70, heading: 127.2, size: [ 168, 125 ], clear: [ [ - 72, - 48, 72, 24 ], [ - 30, 44, - 14, 56 ] ] },
	// (The ground falls six metres under it from the street on its west: that's what it stands by.)
	{ id: 'pacific-coliseum', lat: 49.285913, lon: - 123.042752, far: 260, reach: 66, heading: 90, size: [ 120, 132 ], clear: [ - 64, - 60, 56, 72 ], yard: [ [ - 64, 9, 56, 90 ], [ - 46, - 46, 46, 46 ] ], foot: [ - 76, 8 ] },
	{ id: 'ladner-clock-tower', lat: 49.267353, lon: - 123.253683, reach: 12, heading: 156, size: [ 7, 7 ], clear: [ - 4, - 4, 4, 4 ] },
	{ id: 'convention-centre', lat: 49.28909, lon: - 123.116013, reach: 100, heading: 113.1, size: [ 214, 173 ], afloat: true, floats: true, clear: [ [ - 97, 22, 73, 72 ], [ - 80, - 28, 88, 22 ], [ - 54, - 86, 112, - 28 ] ] },
	{ id: 'marine-building', lat: 49.287452, lon: - 123.117143, reach: 20, heading: 43.8, size: [ 65, 45 ], clear: [ [ - 26, - 11, 5, 15 ], [ 5, - 14, 41, 17 ] ] },
	{ id: 'sun-tower', lat: 49.281, lon: - 123.108474, reach: 20, heading: 36.5, size: [ 37, 24 ], clear: [ [ - 17, - 11, 11, 11 ], [ 10, - 4, 15, 11 ] ] },
	{ id: 'hotel-europe', lat: 49.283417, lon: - 123.103451, reach: 20, heading: 90, size: [ 50, 22 ], clear: [ - 23, - 5, 18, 6 ], foot: [ - 25, 4 ] },
	{ id: 'queen-elizabeth-theatre', lat: 49.280365, lon: - 123.112559, reach: 60, heading: 44.7, size: [ 98, 62 ], clear: [ - 48, - 36, 47, 26 ], foot: [ - 54, 4 ] },
	{ id: 'hudsons-bay-vancouver', lat: 49.282511, lon: - 123.116935, reach: 75, heading: 44.8, size: [ 112, 84 ], clear: [ [ - 46, - 47, 29, 31 ], [ 27, 0, 61, 31 ] ], foot: [ - 52, - 8 ] },
	{ id: 'sinclair-centre', lat: 49.285497, lon: - 123.113874, far: 260, reach: 48, heading: 44.8, size: [ 38, 50 ], clear: [ 0.5, - 47, 35.5, - 0.5 ], foot: [ - 5, - 12 ] },
	{ id: 'dominion-building', lat: 49.28298, lon: - 123.109698, reach: 20, heading: 15.4, size: [ 53, 27 ], clear: [ [ - 20, - 4, 3, 12 ], [ 13, - 2, 22, 9 ] ] },
	{ id: 'hotel-vancouver', lat: 49.28389, lon: - 123.12095, reach: 45, heading: 44.8, size: [ 82, 80 ], clear: [ - 58, - 34, 22, 42 ] },
	{ id: 'cathedral-place', lat: 49.284153, lon: - 123.119966, reach: 45, heading: 44.8, size: [ 54, 34 ], clear: [ - 25, - 21, 31, 15 ] },
	{ id: 'waterfront-station', lat: 49.285717, lon: - 123.111793, reach: 70, heading: 44.8, size: [ 46, 120 ], clear: [ [ - 20, - 62, 11, 60 ], [ 9, - 12, 28, 48 ] ], foot: [ - 23, 0 ] },
	{ id: 'hotel-georgia', lat: 49.283583, lon: - 123.118997, reach: 45, heading: 44.8, size: [ 47, 36 ], clear: [ - 28, - 18, 16, 19 ], foot: [ - 36, 0 ] },
	{ id: 'vancouver-christ-church', lat: 49.284507, lon: - 123.120388, reach: 32, heading: 44.8, size: [ 52, 32 ], clear: [ - 26, - 11, 26, 17 ], foot: [ - 36, 0 ] },
	{ id: 'vancouver-block', lat: 49.281916, lon: - 123.118659, reach: 40, heading: 44.1, size: [ 25, 62 ], clear: [ - 13, - 9, 13, 32 ], foot: [ 0, - 14 ] },
	{ id: 'holy-rosary', lat: 49.281941, lon: - 123.114553, reach: 40, heading: 43.7, size: [ 52, 34 ], clear: [ - 24, - 17, 24, 16 ], foot: [ 30, 0 ] },
	{ id: 'law-courts', lat: 49.280698, lon: - 123.123672, reach: 75, heading: 44.5, size: [ 146, 77 ], clear: [ - 72, - 37, 69, 37 ], foot: [ 0, 39 ] },
	{ id: 'robson-square', lat: 49.281699, lon: - 123.122165, reach: 92, heading: 44.5, size: [ 182, 72 ], clear: [ - 88, - 38, 91, 34 ], foot: [ - 22, 39 ], yard: [ - 54, - 36, 89, 33 ], bare: [ - 56, - 37, 89, 33 ], flat: [ [ - 54, - 36, 36, 28 ], [ 36, - 36, 84, 28 ] ], evened: true, level: 29.6, pits: [ [ 48.3, - 1.4, 81.9, 24.9, 6 ] ] },
	{ id: 'paradox', lat: 49.286878, lon: - 123.124253, reach: 45, heading: 44.2, size: [ 42, 66 ], clear: [ - 20, - 24, 21, 38 ], foot: [ 23, 8 ] },
	{ id: 'wall-centre', lat: 49.280288, lon: - 123.125894, reach: 92, heading: 43.6, size: [ 138, 80 ], clear: [ - 86, - 48, 51, 12 ], foot: [ 53, 0 ] },
	{ id: 'electra', lat: 49.281099, lon: - 123.124959, reach: 55, heading: 45, size: [ 58, 80 ], clear: [ - 22, - 28, 22, 20 ], foot: [ 0, 34 ] },
	{ id: 'telus-garden', lat: 49.281158, lon: - 123.116835, reach: 74, heading: 44.4, size: [ 68, 98 ], clear: [ - 38.5, - 66, 26, 23 ], foot: [ 28, 0 ] },
	{ id: 'parq', lat: 49.275407, lon: - 123.113046, reach: 105, heading: 44.9, size: [ 100, 158 ], clear: [ - 29, - 105, 50, 46 ], foot: [ - 32, 20 ] },
	{ id: 'the-butterfly', lat: 49.281925, lon: - 123.126475, reach: 62, heading: 44.5, size: [ 40, 84 ], clear: [ - 17, - 53, 13, 17 ], foot: [ - 27, - 5 ], bare: [ - 26, - 56, 18, 20 ] },
	{ id: 'first-baptist', lat: 49.281613, lon: - 123.126057, reach: 32, heading: 44.5, size: [ 40, 40 ], clear: [ - 20, - 14, 14, 16 ], foot: [ - 23, - 7 ], bare: [ - 21, - 20, 21, 22 ] },
	{ id: 'st-andrews-wesley', lat: 49.2813, lon: - 123.126739, reach: 36, heading: 44.5, size: [ 34, 52 ], clear: [ - 3, - 5, 9, 23 ], foot: [ - 1, 27 ], bare: [ - 18, - 26, 18, 27 ] },
	{ id: 'woodwards-w43', lat: 49.282938, lon: - 123.108039, reach: 38, heading: 16.3, size: [ 34, 52 ], clear: [ - 6, - 11, 3, 1 ], foot: [ 16, - 10 ] },
	{ id: 'shangri-la', lat: 49.285697, lon: - 123.123729, reach: 40, heading: 44.3, size: [ 38, 50 ], clear: [ - 17, - 19, 12, 17 ], foot: [ 21, - 6 ] },
	{ id: 'macmillan-bloedel', lat: 49.286022, lon: - 123.122095, reach: 55, heading: 44.4, size: [ 74, 66 ], clear: [ - 38, - 3, 14, 18 ], foot: [ - 14, - 30 ] },
	{ id: 'park-place', lat: 49.284996, lon: - 123.119123, reach: 48, heading: 44.8, size: [ 46, 76 ], clear: [ - 18, - 32, 16, 24 ], foot: [ - 23, - 10 ], bare: [ - 23, - 40, 23, 35 ] },
	{ id: 'td-tower', lat: 49.282678, lon: - 123.119178, reach: 38, heading: 44.5, size: [ 50, 48 ], clear: [ - 23, - 14, 17, 14 ], foot: [ 5, - 24 ], bare: [ - 25, - 24, 25, 25 ] },
	{ id: 'mnp-tower', lat: 49.287622, lon: - 123.117646, reach: 38, heading: 23.7, size: [ 44, 38 ], clear: [ - 14, - 8, 14, 16 ], foot: [ - 3, - 15 ], bare: [ - 18, - 15, 24, 20 ] },
	{ id: 'shaw-tower', lat: 49.288443, lon: - 123.11798, reach: 58, heading: 44.5, size: [ 66, 92 ], clear: [ - 24, - 24, 26, 34 ], foot: [ - 12, - 28 ], bare: [ - 34, - 28, 32, 46 ] },
	{ id: 'guinness-tower', lat: 49.287764, lon: - 123.118269, reach: 34, heading: 23.7, size: [ 30, 46 ], clear: [ - 12, - 19, 12, 19 ], foot: [ 0, - 24 ], bare: [ - 15, - 23, 15, 23 ] },
	{ id: 'hastings-1177', lat: 49.288756, lon: - 123.12164, reach: 48, heading: 23.7, size: [ 32, 84 ], clear: [ - 13, - 18, 13, 39 ], foot: [ 0, - 22 ], bare: [ - 16, - 20, 16, 42 ] },
	{ id: 'canaccord-place', lat: 49.283603, lon: - 123.117044, reach: 32, heading: 44.5, size: [ 40, 38 ], clear: [ - 12, - 10, 12, 14 ], foot: [ 0, 0 ] },
	{ id: 'fortisbc-centre', lat: 49.286251, lon: - 123.123262, reach: 68, heading: 44.5, size: [ 44, 128 ], clear: [ - 20, - 60, 18, 29 ], foot: [ - 17, 28 ], bare: [ - 21, - 63, 19, 30 ] },
	{ id: 'scotia-tower', lat: 49.281821, lon: - 123.117797, reach: 34, heading: 44.5, size: [ 45, 45 ], clear: [ - 12, - 12, 12, 12 ], foot: [ 0, 0 ] },
	{ id: 'oceanic-plaza', lat: 49.287422, lon: - 123.119041, reach: 32, heading: 23.7, size: [ 38, 41 ], clear: [ - 16, - 17, 16, 17 ], foot: [ 0, - 22 ], bare: [ - 19, - 20, 19, 20 ] },
	{ id: 'georgia-885', lat: 49.28405, lon: - 123.11915, reach: 64, heading: 44.5, size: [ 112, 40 ], clear: [ - 54, - 16, 60, 20 ], foot: [ - 58, 3 ], bare: [ - 56, - 18, 56, 22 ] },
	{ id: 'pacific-rim', lat: 49.28817, lon: - 123.11685, reach: 72, heading: 23.7, size: [ 52, 96 ], clear: [ - 26, - 28, 26, 60 ], foot: [ - 34, 30 ], bare: [ - 25, - 28, 26, 69 ] },
	{ id: 'vancouver-club', lat: 49.286995, lon: - 123.115731, reach: 34, heading: 44.5, size: [ 56, 30 ], clear: [ - 22, - 9, 27, 13 ], foot: [ - 30, 2 ], bare: [ - 27, - 10, 28, 14 ] },
	{ id: 'bentall-one', lat: 49.286601, lon: - 123.118533, reach: 30, heading: 44.5, size: [ 40, 40 ], clear: [ - 17, - 17, 17, 17 ], foot: [ 24, 0 ], bare: [ - 20, - 20, 20, 20 ] },
	{ id: 'bentall-five', lat: 49.285793, lon: - 123.11818, reach: 58, heading: 44.5, size: [ 60, 78 ], clear: [ - 26, - 24, 26, 46 ], foot: [ 12, - 31 ], bare: [ - 30, - 28, 29, 49 ] },
	{ id: 'burrard-510', lat: 49.286249, lon: - 123.117564, reach: 58, heading: 44.5, size: [ 40, 74 ], clear: [ - 32, - 18, 0, 48 ], foot: [ - 10, - 24 ], bare: [ - 35, - 23, 2, 51 ] },
	{ id: 'hyatt-vancouver', lat: 49.285404, lon: - 123.120968, reach: 66, heading: 44.5, size: [ 48, 106 ], clear: [ - 13, - 48, 15, 50 ], foot: [ 8, 57 ], bare: [ - 27, - 53, 20, 54 ] },
	{ id: 'royal-centre-hall', lat: 49.284925, lon: - 123.121175, reach: 34, heading: 44.5, size: [ 42, 42 ], clear: [ - 16, - 16, 16, 16 ], foot: [ 0, 25 ], bare: [ - 21, - 21, 21, 21 ] },
	{ id: 'auberge-vancouver', lat: 49.28657, lon: - 123.11526, reach: 46, heading: 44.5, size: [ 58, 30 ], clear: [ - 14, - 10, 40, 16 ], foot: [ 10, - 18 ], bare: [ - 16, - 12, 42, 18 ] },
	{ id: 'polygon-gallery', lat: 49.310343, lon: - 123.080803, reach: 24, heading: 124.3, size: [ 40, 38 ], clear: [ - 19, - 15, 22.5, 24 ], foot: [ 0, 26 ] },
	{ id: 'lonsdale-quay-market', lat: 49.310195, lon: - 123.081945, reach: 78, heading: 33.6, size: [ 126, 56 ], clear: [ - 45, - 46, 80, 16 ], foot: [ 20, 17 ], flat: [ [ 60, 20, 90, 45 ], [ - 48, - 36, 80, 20 ] ], evened: true },
	{ id: 'art-gallery', lat: 49.28295, lon: - 123.12047, reach: 45, heading: 44.8, size: [ 98, 64 ], clear: [ [ - 70, - 28, - 28, 0 ], [ - 30, - 28, 24, 37 ] ], yard: [ [ - 72, - 4, - 8, 42 ], [ 16, - 28, 66, 40 ] ] },
	{ id: 'vancouver-city-hall', lat: 49.260888, lon: - 123.113957, reach: 38, heading: 91.3, size: [ 77, 38 ], clear: [ - 36, - 20, 36, 20 ] },
	{ id: 'vancouver-house', lat: 49.274937, lon: - 123.131021, reach: 26, heading: 18.3, size: [ 134, 54 ], clear: [ - 14, - 8, 12, 14 ] },
	{ id: 'planetarium', lat: 49.276256, lon: - 123.144447, reach: 62, heading: 90, size: [ 160, 160 ], clear: [ - 54, - 54, 54, 33 ], also: [ [ 58, 75, 72, 100 ] ], summit: 0.47, flat: [ - 57, - 57, 57, 36 ], evened: true, bare: [ - 57, - 57, 57, 36 ], stand: [ - 16, 52, 0, 0 ], open: 8 },
	{ id: 'bloedel-conservatory', lat: 49.242084, lon: - 123.113852, reach: 23, heading: 0, size: [ 46, 46 ], clear: [ - 20, - 20, 20, 20 ] },
	// The Burrard Bridge, end to end (scripts/blender/burrard.py): its road as steep as the lidar has it, up to the middle of its arch.
	{ id: 'burrard-bridge', lat: 49.274965, lon: - 123.138531, afloat: true, far: 1500, reach: 0, heading: 63.7, size: [ 864, 36 ], clear: [ 0, 0, 0, 0 ], deck: [ 434, [ [ - 434, 16 ], [ 79, 31.2 ], [ 99, 31.75 ], [ 139, 32.2 ], [ 179, 31.8 ], [ 199, 31.2 ], [ 434, 24.3 ] ], 15 ], lift: [ [ - 455, 0, 22, 62, 15.6 ] ], stand: [ 150, 330, 139, 0 ], open: 10 },
	// The Capilano Suspension Bridge: the open map's footpath over the canyon, wide enough here to drive.
	{ id: 'capilano-bridge', lat: 49.342901, lon: - 123.115105, far: 300, reach: 80, heading: 107.4, size: [ 156, 8 ], clear: [ - 76, - 5, 76, 5 ], deck: [ 72, 44.4, 3.2, 49.2, 47.6, 2 ], way: 3.2, boards: 190, below: [ 30, - 75, 128, 105, 5 ], cabins: true, bare: [ - 76, - 7, 76, 7 ], stand: [ 84, 0, 0, 0 ], open: 6 },
	// The cement works on Granville Island, its six silos painted all round (patterns of our own; measured off lidar).
	{ id: 'cement-silos', lat: 49.27137, lon: - 123.1328, far: 260, reach: 60, heading: 142, size: [ 92, 50 ], clear: [ - 46, - 13, 46, 39 ], yard: [ - 48, - 14, 46, 42 ], flat: [ - 46, - 1, 46, 40 ], stand: [ - 20, 62, 0, 0 ], open: 8 },
	// Neptune Terminals on the North Shore (models: scripts/blender/neptune.py): the coal yard, the potash sheds, the berths, and the ships in at them.
	{ id: 'neptune-coal', lat: 49.305580, lon: - 123.051169, far: 230, reach: 420, heading: 90, size: [ 560, 300 ], clear: [ [ - 330, - 22, - 230, 138 ], [ - 252, - 172, - 120, - 22 ], [ - 230, - 196, 373, 262 ], [ 373, - 112, 442, 17 ], [ 450, - 132, 542, - 44 ] ], works: [ [ - 500, 80, - 230, 280 ], [ - 330, - 20, - 230, 140 ], [ - 330, - 226, 210, - 170 ], [ - 252, - 196, 210, 330 ], [ 210, - 196, 382, 255 ], [ 382, - 132, 550, 17 ] ], flat: [ - 290, - 130, 170, 138 ], level: 4, stand: [ - 218, 10, - 100, - 4 ], open: 10 },
	{ id: 'neptune-potash', lat: 49.305400, lon: - 123.048135, reach: 9, heading: 90, size: [ 330, 300 ], clear: [ 0, 0, 0, 0 ], flat: [ - 50, - 150, 155, 125 ], level: 4 },
	{ id: 'neptune-berths', lat: 49.303377, lon: - 123.052548, reach: 9, heading: 90, size: [ 700, 260 ], clear: [ 0, 0, 0, 0 ] },
	{ id: 'bulk-carrier', lat: 49.304078, lon: - 123.055824, reach: 9, heading: 116, size: [ 228, 32 ], clear: [ 0, 0, 0, 0 ] },
	{ id: 'bulk-carrier-geared', lat: 49.303071, lon: - 123.052148, reach: 9, heading: 294, size: [ 198, 31 ], clear: [ 0, 0, 0, 0 ] },
	{ id: 'bulk-carrier-east', as: 'bulk-carrier-geared', lat: 49.303493, lon: - 123.048355, reach: 9, heading: 56.1, size: [ 198, 31 ], clear: [ 0, 0, 0, 0 ] },
	// San Francisco (models: scripts/blender/san-francisco.py).
	{ id: 'transamerica-pyramid', lat: 37.795167, lon: - 122.402786, far: 330, reach: 34, heading: 261, size: [ 55, 55 ], clear: [ - 24, - 24, 24, 24 ] },
	{ id: 'coit-tower', lat: 37.802373, lon: - 122.405833, reach: 14, heading: 166, size: [ 22, 22 ], clear: [ - 8, - 8, 8, 8 ], summit: true },
	{ id: 'ferry-building', lat: 37.795538, lon: - 122.393431, far: 200, reach: 105, heading: 233.7, size: [ 57, 202 ], clear: [ - 30, - 70, 36, 70 ] },
	{ id: 'palace-of-fine-arts', lat: 37.802919, lon: - 122.448403, far: 120, reach: 80, heading: 82, size: [ 100, 160 ], clear: [ - 32, - 85, 40, 85 ] },
	{ id: 'sf-city-hall', lat: 37.779273, lon: - 122.419257, reach: 66, heading: 80.9, size: [ 98, 128 ], clear: [ - 40, - 40, 40, 40 ] },
	{ id: 'grace-cathedral', lat: 37.791851, lon: - 122.413503, far: 100, reach: 50, heading: 81.2, size: [ 100, 46 ], clear: [ - 44, - 20, 44, 20 ] },
	{ id: 'saints-peter-and-paul', lat: 37.801589, lon: - 122.410272, reach: 27, heading: 171, size: [ 49, 42 ], clear: [ - 18, - 12, 18, 12 ] },
	{ id: 'salesforce-tower', lat: 37.789771, lon: - 122.396915, far: 330, reach: 32, heading: 128.5, size: [ 58, 55 ], clear: [ - 20, - 20, 20, 20 ] },
	{ id: 'sutro-tower', lat: 37.755205, lon: - 122.452826, reach: 26, heading: 90, size: [ 46, 46 ], clear: [ - 18, - 18, 18, 18 ], summit: true },
	{ id: 'dragon-gate', lat: 37.79072, lon: - 122.40556, reach: 11, heading: 171, size: [ 3, 21 ], clear: [ 0, 0, 0, 0 ] },
	{ id: 'sentinel-building', lat: 37.796542, lon: - 122.405046, reach: 13, heading: 0, size: [ 17, 18 ], clear: [ - 7, - 7, 7, 8 ] },
	// Paris (models: scripts/blender/paris.py).
	{ id: 'notre-dame', lat: 48.853131, lon: 2.349529, far: 150, reach: 70, heading: 296, size: [ 140, 54 ], clear: [ - 100, - 55, 40, 28 ], stand: [ 250, - 97, 30, 0 ], flat: true },
	{ id: 'sacre-coeur', lat: 48.886687, lon: 2.343027, far: 170, reach: 60, heading: 175.7, size: [ 100, 50 ], clear: [ - 60, - 26, 38, 26 ], summit: true, stand: [ 268, - 3 ], open: 24 },
	{ id: 'opera-garnier', lat: 48.872029, lon: 2.331727, far: 170, reach: 80, heading: 163.8, size: [ 148, 100 ], clear: [ - 76, - 50, 76, 50 ], stand: [ 270, 3 ], flat: true },
	{ id: 'louvre-pyramid', lat: 48.861013, lon: 2.335856, far: 90, reach: 50, heading: 20.6, size: [ 100, 90 ], clear: [ - 54, - 22, 54, 54 ], most: 3000, stand: [ 0, - 100 ], flat: true },
	{ id: 'vendome-column', lat: 48.867473, lon: 2.329437, far: 90, reach: 8, heading: 33.2, size: [ 10, 10 ], clear: [ - 6, - 6, 6, 6 ], stand: [ - 118, 0 ] },
	{ id: 'luxor-obelisk', lat: 48.865477, lon: 2.32113, far: 90, reach: 9, heading: 29.1, size: [ 13, 13 ], clear: [ - 8, - 8, 8, 8 ], stand: [ - 105, 0 ] },
	{ id: 'july-column', lat: 48.85318, lon: 2.36915, far: 100, reach: 10, heading: 17, size: [ 20, 20 ], clear: [ - 10, - 10, 10, 10 ], stand: [ - 80, - 87 ] },
	{ id: 'paris-pantheon', lat: 48.84622, lon: 2.34611, far: 160, reach: 62, heading: 287.5, size: [ 116, 88 ], clear: [ - 50, - 45, 60, 42 ], stand: [ 190, 0 ], flat: true },
	{ id: 'invalides-dome', lat: 48.85504, lon: 2.31255, far: 190, reach: 40, heading: 184.5, size: [ 66, 56 ], clear: [ - 26, - 27, 36, 28 ], stand: [ 330, - 28 ], open: 16, flat: true },
	{ id: 'madeleine', lat: 48.87005, lon: 2.32455, far: 150, reach: 66, heading: 206, size: [ 130, 46 ], clear: [ - 62, - 20, 72, 28 ], flat: true },
	{ id: 'grand-palais', lat: 48.86612, lon: 2.31252, far: 190, reach: 115, heading: 94.5, size: [ 160, 226 ], clear: [ - 140, - 110, 60, 110 ], stand: [ 96, 165, 52, 10 ], flat: true },
	// (And scripts/blender/paris_more.py.)
	{ id: 'centre-pompidou', lat: 48.860536, lon: 2.352412, far: 150, reach: 86, heading: 19.5, size: [ 170, 66 ], clear: [ - 85, - 31, 85, 33 ], stand: [ 78, - 90, 0, - 30 ], open: 22, flat: true },
	{ id: 'moulin-rouge', lat: 48.884092, lon: 2.332280, far: 70, reach: 40, heading: 198.4, size: [ 180, 90 ], clear: [ - 57, - 2, - 47, 10 ], stand: [ 58, - 28, 4, - 2 ], open: 10 },
	{ id: 'sainte-chapelle', lat: 48.855385, lon: 2.345028, far: 110, reach: 24, heading: 30, size: [ 20, 46 ], clear: [ - 10, - 22, 10, 22 ], stand: [ 33, 97, 0, 0 ], open: 10 },
	{ id: 'tour-saint-jacques', lat: 48.857999, lon: 2.348914, far: 110, reach: 9, heading: 22, size: [ 16, 16 ], clear: [ - 7, - 7, 7, 7 ], stand: [ 136, 8 ], open: 10 },
	{ id: 'tour-montparnasse', lat: 48.842113, lon: 2.321979, far: 330, reach: 33, heading: 39, size: [ 62, 39 ], clear: [ - 31, - 20, 31, 20 ], stand: [ 513, - 49 ] },
	{ id: 'arc-du-carrousel', lat: 48.861747, lon: 2.332906, far: 70, reach: 11, heading: 296, size: [ 9, 22 ], clear: [ - 5, - 11, 5, 11 ], stand: [ - 62, 5, 0, 0 ], open: 12, grit: [ [ 175, - 155, 850, 150 ] ] },
	{ id: 'hotel-de-ville', lat: 48.856426, lon: 2.35253, far: 140, reach: 80, heading: 20, size: [ 146, 92 ], clear: [ - 73, - 46, 73, 46 ], stand: [ 4, - 159 ], open: 12, flat: true },
	{ id: 'musee-dorsay', lat: 48.859947, lon: 2.3265, far: 170, reach: 95, heading: 24.5, size: [ 80, 190 ], clear: [ - 40, - 95, 40, 95 ], stand: [ 51, - 120, 38, 10 ], open: 10, flat: true },
	{ id: 'saint-sulpice', lat: 48.851006, lon: 2.334886, far: 150, reach: 62, heading: 83.5, size: [ 124, 60 ], clear: [ - 62, - 30, 62, 30 ], stand: [ - 161, - 51 ], open: 10, flat: true },
	{ id: 'palais-de-chaillot', lat: 48.86236, lon: 2.288145, far: 220, reach: 190, heading: 133.4, size: [ 135, 440 ], clear: [ - 26, - 110, 30, 110 ], stand: [ - 85, - 8, 0, 0 ], open: 16, summit: true },
	{ id: 'luxembourg', lat: 48.848558, lon: 2.337109, far: 200, reach: 80, heading: 2, size: [ 152, 120 ], clear: [ - 77, - 62, 77, 61 ], stand: [ - 165, - 30, - 60, 14 ], open: 26, flat: true, grit: [ [ - 330, - 80, - 62, 85 ] ] },
	{ id: 'institut-de-france', lat: 48.857264, lon: 2.336992, far: 150, reach: 100, heading: 19.2, size: [ 175, 180 ], clear: [ - 20, 21, - 14, 33 ], stand: [ 62, 80, 5, 0 ], open: 12, summit: true },
	{ id: 'pont-alexandre-iii', lat: 48.863699, lon: 2.313552, far: 200, reach: 30, heading: 4.5, size: [ 156, 54 ], clear: [ - 78, - 30, 70, 30 ], stand: [ - 108, 4, 0, 4 ], deck: [ 74, 9.8, 20, 8.2, 7.8 ] },
	// Tokyo (models: scripts/blender/tokyo.py).
	{ id: 'tokyo-tower', lat: 35.658591, lon: 139.745446, far: 300, reach: 60, heading: 34, size: [ 96, 96 ], clear: [ - 46, - 46, 46, 46 ], flat: true },
	{ id: 'tokyo-skytree', lat: 35.710045, lon: 139.810714, far: 420, reach: 36, heading: 0, size: [ 66, 66 ], clear: [ - 24, - 24, 24, 24 ] },
	{ id: 'sensoji', lat: 35.714736, lon: 139.79675, far: 100, reach: 40, heading: 185.8, size: [ 56, 46 ], clear: [ - 24, - 24, 30, 24 ], stand: [ 75, 0 ], open: 14, flat: true },
	{ id: 'sensoji-pagoda', lat: 35.714102, lon: 139.796035, far: 90, reach: 14, heading: 96.2, size: [ 18, 18 ], clear: [ - 9, - 9, 9, 9 ] },
	{ id: 'hozomon', lat: 35.713934, lon: 139.796656, far: 80, reach: 19, heading: 184.4, size: [ 14, 26 ], clear: [ - 9, - 14, 9, 14 ] },
	{ id: 'kaminarimon', lat: 35.711133, lon: 139.796369, far: 60, reach: 12, heading: 184.9, size: [ 9, 15 ], clear: [ - 7, - 9, 7, 24 ], stand: [ 34, - 4 ], open: 12 },
	{ id: 'tokyo-station', lat: 35.681245, lon: 139.765976, far: 200, reach: 160, heading: 287.1, size: [ 50, 320 ], clear: [ - 20, - 150, 20, 150 ], stand: [ 165, 6 ], open: 30, flat: true },
	{ id: 'tocho', lat: 35.689502, lon: 139.691711, far: 260, reach: 62, heading: 78.9, size: [ 54, 118 ], clear: [ - 26, - 58, 26, 58 ] },
	{ id: 'cocoon-tower', lat: 35.691594, lon: 139.696941, far: 240, reach: 26, heading: 0, size: [ 48, 48 ], clear: [ - 16, - 16, 16, 16 ] },
	{ id: 'docomo-yoyogi', lat: 35.684397, lon: 139.703118, far: 280, reach: 26, heading: 168.5, size: [ 42, 36 ], clear: [ - 14, - 14, 14, 14 ] },
	{ id: 'shibuya-109', lat: 35.65959, lon: 139.698716, far: 90, reach: 32, heading: 72.4, size: [ 58, 48 ], clear: [ - 18, - 20, 30, 18 ] },
	{ id: 'wako', lat: 35.671645, lon: 139.765023, far: 70, reach: 22, heading: 131.4, size: [ 34, 30 ], clear: [ - 12, - 12, 14, 12 ], stand: [ 33, 82, 6, 0 ], open: 14 },
	{ id: 'kabukiza', lat: 35.669632, lon: 139.767979, far: 90, reach: 56, heading: 135.3, size: [ 84, 82 ], clear: [ - 34, - 42, 36, 30 ] },
	{ id: 'diet', lat: 35.675892, lon: 139.744859, far: 190, reach: 110, heading: 77.3, size: [ 92, 208 ], clear: [ - 46, - 100, 46, 100 ], stand: [ 230, 0 ], open: 24 },
	{ id: 'budokan', lat: 35.693358, lon: 139.749869, far: 150, reach: 56, heading: 0, size: [ 108, 108 ], clear: [ - 40, - 40, 40, 40 ], flat: true },
	{ id: 'zojoji-gate', lat: 35.657262, lon: 139.75, far: 70, reach: 28, heading: 96.9, size: [ 18, 52 ], clear: [ - 10, - 27, 10, 27 ], stand: [ 60, 0 ], open: 12 },
	{ id: 'yoyogi-gym', lat: 35.667645, lon: 139.700157, far: 190, reach: 90, heading: 45, size: [ 184, 140 ], clear: [ - 40, - 40, 40, 40 ], flat: true },
	{ id: 'tokyo-dome', lat: 35.705524, lon: 139.751966, far: 210, reach: 105, heading: 0, size: [ 200, 200 ], clear: [ - 50, - 50, 50, 50 ], flat: true },
	{ id: 'kokugikan', lat: 35.696926, lon: 139.793483, far: 140, reach: 62, heading: 340, size: [ 98, 98 ], clear: [ - 30, - 30, 30, 30 ] },
	{ id: 'super-dry-hall', lat: 35.709834, lon: 139.800321, far: 150, reach: 22, heading: 34.9, size: [ 40, 26 ], clear: [ - 10, - 8, 10, 8 ] },
	{ id: 'fuji-tv', lat: 35.626767, lon: 139.774408, far: 280, reach: 125, heading: 56.5, size: [ 216, 66 ], clear: [ - 126, - 34, 106, 30 ] },
	{ id: 'big-sight', lat: 35.629785, lon: 139.794071, far: 170, reach: 68, heading: 0, size: [ 130, 130 ], clear: [ - 44, - 44, 44, 44 ], flat: true },
	// Osaka (models: scripts/blender/osaka.py).
	{ id: 'osaka-castle', lat: 34.687373, lon: 135.525855, far: 170, reach: 24, heading: 183.75, size: [ 46, 43 ], clear: [ - 23, - 21, 40, 21 ], flat: true, stand: [ - 78, 207 ], open: 16 },
	{ id: 'tsutenkaku', lat: 34.652538, lon: 135.50631, far: 120, reach: 16, heading: 14.5, size: [ 26, 26 ], clear: [ - 13, - 13, 13, 13 ], stand: [ 351, - 7 ], open: 16 },
	{ id: 'umeda-sky', lat: 34.705295, lon: 135.490139, far: 260, reach: 62, heading: 182.5, size: [ 57, 110 ], clear: [ - 30, - 56, 30, 56 ], stand: [ - 402, 91 ], open: 16 },
	{ id: 'abeno-harukas', lat: 34.645749, lon: 135.514474, far: 380, reach: 140, heading: 13.5, size: [ 98, 272 ], clear: [ - 42, - 137, 51, 90 ], stand: [ - 130, 430, 0, - 92 ], open: 16 },
	{ id: 'dotonbori-crab', lat: 34.668848, lon: 135.501504, far: 44, reach: 9, heading: 181, size: [ 19, 16 ], clear: [ - 6, - 6, 6, 6 ], stand: [ 13.5, 42 ], open: 16 },
	{ id: 'shitennoji', lat: 34.65362, lon: 135.516467, far: 90, reach: 45, heading: 176.5, size: [ 80, 52 ], clear: [ - 44, - 27, 35, 27 ], flat: true, stand: [ 69, 44 ], open: 16 },
	{ id: 'sumiyoshi-bridge', lat: 34.612505, lon: 135.492233, far: 40, reach: 12, heading: 278.5, size: [ 24, 7 ], clear: [ 0, 0, 0, 0 ], stand: [ 48, 0 ], open: 16 },
	{ id: 'tempozan-wheel', lat: 34.656124, lon: 135.430847, far: 190, reach: 30, heading: 48.75, size: [ 24, 100 ], clear: [ - 13, - 30, 13, 30 ], stand: [ 317, - 35 ], open: 16 },
	{ id: 'kaiyukan', lat: 34.654548, lon: 135.428923, far: 130, reach: 36, heading: 46.75, size: [ 66, 74 ], clear: [ - 32, - 32, 32, 32 ], stand: [ 185, 67 ], open: 16 },
	{ id: 'osaka-public-hall', lat: 34.693533, lon: 135.504008, far: 100, reach: 34, heading: 91.75, size: [ 63, 57 ], clear: [ - 32, - 30, 32, 30 ], stand: [ 179, 58 ], open: 16 },
	{ id: 'kyocera-dome', lat: 34.669341, lon: 135.476091, far: 240, reach: 108, heading: 358.25, size: [ 216, 216 ], clear: [ - 80, - 30, 60, 30 ], stand: [ 21, 284 ], open: 16 },
	{ id: 'hep-five-wheel', lat: 34.704073, lon: 135.500289, far: 140, reach: 6, heading: 84.75, size: [ 14, 75 ], clear: [ 0, 0, 0, 0 ], stand: [ 224, - 134 ], open: 16 },
	{ id: 'yasaka-lion', lat: 34.661366, lon: 135.496556, far: 40, reach: 8, heading: 181.5, size: [ 12, 12 ], clear: [ - 5, - 5, 5, 5 ], stand: [ - 9, - 32 ], open: 16 },
	// Kyoto (models: scripts/blender/kyoto.py).
	{ id: 'kiyomizu-stage', lat: 34.994823, lon: 135.78497, far: 100, reach: 24, heading: 170.25, size: [ 37, 44 ], clear: [ - 18, - 22, 26, 22 ], summit: true, flat: [ - 18, - 24, 10, 24 ], hollow: [ 13, - 24, 62, 62, 12.5 ], stand: [ 54, 28 ], open: 16 },
	{ id: 'kiyomizu-gate', lat: 34.995428, lon: 135.783339, far: 50, reach: 10, heading: 293.5, size: [ 22, 16 ], clear: [ - 6, - 8, 6, 8 ], stand: [ 41, - 6 ], open: 16 },
	{ id: 'kiyomizu-pagoda', lat: 34.995063, lon: 135.783838, far: 60, reach: 8, heading: 198.25, size: [ 13, 13 ], clear: [ - 6, - 6, 6, 6 ], stand: [ 39, 104 ], open: 16 },
	{ id: 'yasaka-pagoda', lat: 34.998556, lon: 135.77925, far: 80, reach: 8, heading: 178.25, size: [ 12, 12 ], clear: [ - 7, - 7, 7, 7 ], stand: [ - 11, 109 ], open: 16 },
	{ id: 'toji-pagoda', lat: 34.979872, lon: 135.748723, far: 110, reach: 11, heading: 180, size: [ 17, 17 ], clear: [ - 9, - 9, 9, 9 ], stand: [ - 212, 37 ], open: 16 },
	{ id: 'fushimi-inari', lat: 34.967131, lon: 135.77265, far: 90, reach: 16, heading: 268.25, size: [ 24, 30 ], clear: [ - 6, - 15, 6, 15 ], stand: [ 64, - 3 ], open: 16 },
	{ id: 'kinkaku', lat: 35.039512, lon: 135.728456, far: 70, reach: 9, heading: 182.25, size: [ 14, 20 ], clear: [ - 7, - 8, 7, 12 ], flat: [ - 15, - 45, 85, 65 ], stand: [ 80, - 3 ], open: 16 },
	{ id: 'ginkaku', lat: 35.02654, lon: 135.798043, far: 50, reach: 6, heading: 90, size: [ 11, 12 ], clear: [ - 5, - 5, 5, 5 ], flat: [ - 10, - 34, 56, 18 ], stand: [ 22, - 13 ], open: 16 },
	{ id: 'kyoto-tower', lat: 34.987519, lon: 135.759325, far: 170, reach: 30, heading: 180, size: [ 44, 54 ], clear: [ - 22, - 27, 22, 27 ], stand: [ 33, - 432 ], open: 16 },
	{ id: 'kyoto-station', lat: 34.985242, lon: 135.758596, far: 240, reach: 130, heading: 0, size: [ 232, 476 ], clear: [ - 112, - 252, 112, 225 ], stand: [ 150, 60 ], open: 16 },
	{ id: 'heian-gate', lat: 35.015433, lon: 135.782446, far: 90, reach: 14, heading: 180, size: [ 11, 76 ], clear: [ - 8, - 30, 8, 30 ], flat: true, stand: [ 80, 0 ], open: 16 },
	{ id: 'heian-hall', lat: 35.016523, lon: 135.782422, far: 90, reach: 24, heading: 180, size: [ 27, 42 ], clear: [ - 12, - 22, 12, 22 ], flat: true, stand: [ 80, 0 ], open: 16 },
	{ id: 'heian-torii', lat: 35.012315, lon: 135.782707, far: 110, reach: 12, heading: 176, size: [ 5, 27 ], clear: [ 0, 0, 0, 0 ], stand: [ 86, 5 ], open: 16 },
	{ id: 'nijo-gate', lat: 35.012888, lon: 135.751056, far: 70, reach: 16, heading: 91.5, size: [ 10, 68 ], clear: [ - 5, - 16, 6, 16 ], stand: [ 45, 22 ], open: 16 },
	{ id: 'chionin-gate', lat: 35.004788, lon: 135.781812, far: 90, reach: 26, heading: 281.75, size: [ 24, 74 ], clear: [ - 13, - 28, 13, 28 ], stand: [ 85, - 13 ], open: 16 },
	{ id: 'nanzenji-gate', lat: 35.011295, lon: 135.792603, far: 90, reach: 24, heading: 271.75, size: [ 20, 48 ], clear: [ - 11, - 25, 11, 25 ], stand: [ 80, 14 ], open: 16 },
	{ id: 'higashi-honganji', lat: 34.991004, lon: 135.758499, far: 140, reach: 40, heading: 90, size: [ 74, 76 ], clear: [ - 34, - 38, 34, 38 ], flat: true, stand: [ 132, - 44 ], open: 16 },
	// (Its own great gate on the street, much the same as Nanzenji's.)
	{ id: 'higashi-honganji-gate', as: 'nanzenji-gate', lat: 34.991, lon: 135.759425, far: 90, reach: 20, heading: 90, size: [ 20, 48 ], clear: [ - 11, - 20, 11, 20 ] },
	{ id: 'yasaka-gate', lat: 35.003729, lon: 135.777532, far: 60, reach: 13, heading: 275.5, size: [ 20, 26 ], clear: [ - 6, - 7, 6, 7 ], stand: [ 62, 2 ], open: 16 },
	{ id: 'minamiza', lat: 35.003494, lon: 135.772413, far: 70, reach: 24, heading: 6.25, size: [ 46, 34 ], clear: [ - 24, - 12, 24, 11 ], stand: [ 44, 44 ], open: 16 },
	{ id: 'sanjusangendo', lat: 34.987851, lon: 135.771766, far: 110, reach: 60, heading: 90.75, size: [ 30, 126 ], clear: [ - 16, - 64, 16, 64 ], flat: true, stand: [ 32, 32 ], open: 16 },
	// Mumbai and Delhi (models: scripts/blender/india.py).
	{ id: 'gateway-of-india', lat: 18.921963, lon: 72.83456, reach: 26, heading: 322, size: [ 28, 52 ], clear: [ - 14, - 26, 14, 26 ], stand: [ 82, - 57 ], open: 14, flat: true },
	{ id: 'taj-mahal-palace', lat: 18.921907, lon: 72.833086, reach: 79, heading: 23, size: [ 158, 78 ], clear: [ - 78, - 39, 78, 39 ], stand: [ 72, 92, - 10, 10 ], open: 14 },
	{ id: 'csmt', lat: 18.939956, lon: 72.836319, reach: 60, heading: 263, size: [ 100, 120 ], clear: [ - 60, - 58, 40, 58 ], stand: [ 62, - 136, 12, 8 ], open: 14 },
	{ id: 'bmc-building', lat: 18.940598, lon: 72.834306, far: 110, reach: 48, heading: 148, size: [ 90, 96 ], clear: [ - 50, - 46, 36, 46 ], stand: [ 110, 8 ] },
	{ id: 'rajabai-tower', lat: 18.929661, lon: 72.830037, far: 95, reach: 24, heading: 270, size: [ 40, 48 ], clear: [ - 34, - 17, 7, 32 ], stand: [ 37, - 95, 0, 0 ] },
	{ id: 'csmvs-museum', lat: 18.926879, lon: 72.832658, reach: 40, heading: 39, size: [ 48, 80 ], clear: [ - 22, - 40, 24, 40 ], stand: [ 62, 103, 6, 0 ], open: 14 },
	{ id: 'antilia', lat: 18.968091, lon: 72.809582, far: 110, reach: 30, heading: 29, size: [ 60, 56 ], clear: [ - 30, - 28, 30, 28 ], stand: [ - 100, 48 ] },
	{ id: 'haji-ali', lat: 18.982749, lon: 72.808878, reach: 43, heading: 0, size: [ 86, 64 ], clear: [ - 44, - 33, 44, 33 ], stand: [ - 262, 82 ], open: 14 },
	{ id: 'india-gate', lat: 28.612932, lon: 77.229491, reach: 17, heading: 271, size: [ 19, 34 ], clear: [ - 12, - 17, 12, 17 ], stand: [ 150, 5 ], open: 16, flat: true },
	{ id: 'red-fort', lat: 28.656216, lon: 77.240151, reach: 59, heading: 273, size: [ 26, 118 ], clear: [ - 14, - 60, 16, 60 ], stand: [ 100, 0 ], open: 16 },
	{ id: 'jama-masjid', lat: 28.65069, lon: 77.233473, reach: 62, heading: 88, size: [ 124, 124 ], clear: [ - 64, - 62, 64, 62 ], stand: [ 128, 0, - 20, 0 ], open: 14, flat: true },
	{ id: 'qutub-minar', lat: 28.52449, lon: 77.18552, reach: 10, heading: 273, size: [ 20, 20 ], clear: [ - 110, - 110, 105, 110 ], stand: [ 124, 20, 0, 0 ], open: 12, flat: true },
	{ id: 'humayuns-tomb', lat: 28.593288, lon: 77.250645, reach: 49, heading: 269, size: [ 98, 98 ], clear: [ - 50, - 50, 50, 50 ], stand: [ 130, 0 ], open: 14, flat: true },
	{ id: 'lotus-temple', lat: 28.553369, lon: 77.258634, reach: 58, heading: 66, size: [ 116, 116 ], clear: [ - 36, - 36, 36, 36 ], stand: [ 10, 158, 0, 0 ], open: 20, flat: true },
	{ id: 'rashtrapati-bhavan', lat: 28.614382, lon: 77.199528, reach: 99, heading: 92, size: [ 199, 198 ], clear: [ - 100, - 99, 100, 99 ], stand: [ 190, 0 ], open: 20, flat: true },
	{ id: 'north-block', lat: 28.615131, lon: 77.205775, reach: 170, heading: 183, size: [ 142, 340 ], clear: [ - 76, - 178, 76, 178 ], stand: [ 114, - 225, 30, - 60 ], open: 16 },
	{ id: 'south-block', lat: 28.612985, lon: 77.205638, reach: 170, heading: 3, size: [ 142, 340 ], clear: [ - 76, - 182, 76, 182 ], stand: [ 115, 150, 30, 20 ], open: 16 },
	{ id: 'parliament-house', lat: 28.6172, lon: 77.208106, reach: 94, heading: 65, size: [ 188, 188 ], clear: [ - 94, - 94, 94, 94 ], stand: [ 148, - 85, 0, 0 ], open: 14, flat: true },
	{ id: 'akshardham', lat: 28.612536, lon: 77.277358, reach: 39, heading: 60, size: [ 78, 68 ], clear: [ - 38, - 34, 38, 34 ], stand: [ 125, 0 ], open: 14, flat: true },
	// Miami (models: scripts/blender/miami.py).
	{ id: 'colony-hotel', lat: 25.77747, lon: - 80.131593, reach: 24, heading: 101, size: [ 46, 14 ], clear: [ - 14, - 5, 16, 5 ], stand: [ 31, - 34, 17, 0 ], open: 6 },
	{ id: 'breakwater-hotel', lat: 25.779962, lon: - 80.131053, reach: 24, heading: 101, size: [ 46, 26 ], clear: [ - 14, - 9, 16, 9 ], stand: [ 31, - 36, 17, 0 ], open: 6 },
	{ id: 'villa-casuarina', lat: 25.782009, lon: - 80.130632, reach: 24, heading: 101, size: [ 42, 26 ], clear: [ - 15, - 11, 17, 11 ], stand: [ 33, - 38, 14, 0 ], open: 6 },
	{ id: 'carlyle-hotel', lat: 25.783775, lon: - 80.130278, reach: 26, heading: 97, size: [ 48, 24 ], clear: [ - 14, - 10, 16, 10 ], stand: [ 31, 50, 17, 0 ], open: 6 },
	{ id: 'fontainebleau', lat: 25.817987, lon: - 80.12205, reach: 120, heading: 98, size: [ 150, 180 ], clear: [ - 80, - 112, 84, 76 ], stand: [ - 107, - 100, - 45, 0 ], open: 14, flat: true },
	{ id: 'freedom-tower', lat: 25.780292, lon: - 80.189713, far: 150, reach: 34, heading: 88, size: [ 54, 36 ], clear: [ - 26, - 17, 27, 17 ], stand: [ 29, - 84, 15, 0 ], open: 14 },
	{ id: 'miami-tower', lat: 25.77227, lon: - 80.191526, far: 280, reach: 34, heading: 87, size: [ 56, 56 ], clear: [ - 24, - 24, 24, 24 ] },
	{ id: 'kaseya-center', lat: 25.781362, lon: - 80.187945, reach: 80, heading: 58, size: [ 150, 140 ], clear: [ - 60, - 56, 60, 56 ], stand: [ - 150, - 90 ], open: 14, flat: true },
	{ id: 'one-thousand-museum', lat: 25.784225, lon: - 80.190147, far: 300, reach: 38, heading: 87, size: [ 64, 50 ], clear: [ - 28, - 22, 28, 22 ] },
	{ id: 'miami-courthouse', lat: 25.774586, lon: - 80.195136, far: 200, reach: 38, heading: 179, size: [ 60, 54 ], clear: [ - 22, - 22, 22, 22 ], stand: [ 54, - 100, 0, 0 ] },
	{ id: 'perez-museum', lat: 25.786026, lon: - 80.186261, far: 130, reach: 60, heading: 65, size: [ 114, 72 ], clear: [ - 200, - 46, 60, 46 ], flat: true },
	{ id: 'bayside-wheel', lat: 25.77807, lon: - 80.1839, reach: 26, heading: 60, size: [ 22, 30 ], clear: [ - 12, - 20, 12, 20 ], stand: [ - 60, 55 ], open: 14, flat: true },
	{ id: 'lincoln-road-garage', lat: 25.790809, lon: - 80.140819, reach: 34, heading: 0, size: [ 46, 52 ], clear: [ - 20, - 22, 20, 22 ], stand: [ - 38, - 56, 0, 0 ], open: 8 },
	{ id: 'loandepot-park', lat: 25.778064, lon: - 80.219789, reach: 130, heading: 0, size: [ 200, 240 ], clear: [ - 90, - 100, 90, 100 ], stand: [ 20, 165 ], open: 16, flat: true },
	{ id: 'vizcaya', lat: 25.744378, lon: - 80.210489, reach: 34, heading: 143, size: [ 44, 52 ], clear: [ - 22, - 24, 22, 24 ], stand: [ 46, - 14, 8, 0 ], open: 14, flat: true },
	{ id: 'biltmore-hotel', lat: 25.740705, lon: - 80.278531, reach: 85, heading: 0, size: [ 70, 156 ], clear: [ - 44, - 60, 40, 74 ], stand: [ 120, - 29, 0, 0 ], open: 16 },
	{ id: 'cruise-ship', lat: 25.778783, lon: - 80.173796, reach: 0, heading: 115.5, size: [ 300, 38 ], clear: [ - 150, - 12, 150, 12 ] },
	{ id: 'cruise-ship-2', as: 'cruise-ship', lat: 25.77623, lon: - 80.16791, reach: 0, heading: 115.5, size: [ 300, 38 ], clear: [ - 150, - 12, 150, 12 ] },
	// (The lifeguards' huts along the beach.)
	{ id: 'lifeguard-tower', lat: 25.783829, lon: - 80.127878, reach: 5, heading: 100, size: [ 7, 6 ] },
	{ id: 'lifeguard-tower-2', as: 'lifeguard-tower', lat: 25.776098, lon: - 80.129321, reach: 5, heading: 100, size: [ 7, 6 ] },
	{ id: 'lifeguard-tower-3', as: 'lifeguard-tower', lat: 25.777975, lon: - 80.128741, reach: 5, heading: 100, size: [ 7, 6 ] },
	{ id: 'lifeguard-tower-4', as: 'lifeguard-tower', lat: 25.780151, lon: - 80.128328, reach: 5, heading: 100, size: [ 7, 6 ] },
	{ id: 'lifeguard-tower-5', as: 'lifeguard-tower', lat: 25.782252, lon: - 80.128092, reach: 5, heading: 100, size: [ 7, 6 ] },
	{ id: 'lifeguard-tower-6', as: 'lifeguard-tower', lat: 25.785604, lon: - 80.127561, reach: 5, heading: 100, size: [ 7, 6 ] },
	{ id: 'lifeguard-tower-7', as: 'lifeguard-tower', lat: 25.787686, lon: - 80.127363, reach: 5, heading: 100, size: [ 7, 6 ] },
	{ id: 'lifeguard-tower-8', as: 'lifeguard-tower', lat: 25.790754, lon: - 80.12676, reach: 5, heading: 100, size: [ 7, 6 ] },
	{ id: 'lifeguard-tower-9', as: 'lifeguard-tower', lat: 25.792392, lon: - 80.126532, reach: 5, heading: 100, size: [ 7, 6 ] },
	{ id: 'lifeguard-tower-10', as: 'lifeguard-tower', lat: 25.795814, lon: - 80.125892, reach: 5, heading: 100, size: [ 7, 6 ] },
	{ id: 'lifeguard-tower-11', as: 'lifeguard-tower', lat: 25.799488, lon: - 80.125102, reach: 5, heading: 100, size: [ 7, 6 ] },
	{ id: 'lifeguard-tower-12', as: 'lifeguard-tower', lat: 25.802322, lon: - 80.124619, reach: 5, heading: 100, size: [ 7, 6 ] },
	{ id: 'lifeguard-tower-13', as: 'lifeguard-tower', lat: 25.80538, lon: - 80.122623, reach: 5, heading: 100, size: [ 7, 6 ] },
	{ id: 'lifeguard-tower-14', as: 'lifeguard-tower', lat: 25.812896, lon: - 80.121374, reach: 5, heading: 100, size: [ 7, 6 ] },
	{ id: 'lifeguard-tower-15', as: 'lifeguard-tower', lat: 25.815615, lon: - 80.12116, reach: 5, heading: 100, size: [ 7, 6 ] },
	{ id: 'lifeguard-tower-16', as: 'lifeguard-tower', lat: 25.819937, lon: - 80.1208, reach: 5, heading: 100, size: [ 7, 6 ] },
	// London (models: scripts/blender/london.py).
	{ id: 'big-ben', lat: 51.500703, lon: - 0.124572, far: 190, reach: 14, heading: 7, size: [ 15, 15 ], clear: [ - 9, - 9, 9, 9 ], stand: [ 36, 190 ], flat: true },
	{ id: 'parliament', lat: 51.499399, lon: - 0.124567, far: 200, reach: 140, heading: 9, size: [ 276, 140 ], clear: [ - 142, - 92, 138, 56 ], stand: [ 190.5, 205, 100, 0 ], flat: true },
	{ id: 'st-pauls', lat: 51.51378, lon: - 0.09843, far: 190, reach: 80, heading: 266, size: [ 164, 80 ], clear: [ - 82, - 44, 82, 44 ], stand: [ 200, 18 ], flat: true },
	{ id: 'buckingham-palace', lat: 51.500889, lon: - 0.142515, far: 260, reach: 80, heading: 56, size: [ 150, 122 ], clear: [ - 60, - 76, 78, 48 ], stand: [ 300, - 13, 70, - 15 ], open: 14, flat: true },
	{ id: 'victoria-memorial', lat: 51.501838, lon: - 0.140587, far: 120, reach: 18, heading: 54, size: [ 34, 34 ], clear: [ - 17, - 17, 17, 17 ], stand: [ 120, 0 ] },
	{ id: 'westminster-abbey', lat: 51.499403, lon: - 0.127389, far: 170, reach: 80, heading: 276, size: [ 166, 92 ], clear: [ - 95, - 56, 82, 42 ], stand: [ 170, 12 ], flat: true },
	{ id: 'nelsons-column', lat: 51.507757, lon: - 0.127926, far: 130, reach: 14, heading: 164, size: [ 24, 24 ], clear: [ - 14, - 14, 14, 14 ], stand: [ 104, - 6 ] },
	{ id: 'national-gallery', lat: 51.50895, lon: - 0.128557, far: 150, reach: 70, heading: 164, size: [ 92, 142 ], clear: [ - 40, - 66, 50, 66 ], stand: [ 150, - 20, 46, - 7 ] },
	{ id: 'st-martins', lat: 51.508831, lon: - 0.126679, far: 90, reach: 27, heading: 270, size: [ 50, 26 ], clear: [ - 24, - 11, 24, 11 ], stand: [ 160, - 52 ] },
	{ id: 'royal-exchange', lat: 51.513623, lon: - 0.087196, far: 110, reach: 45, heading: 259, size: [ 84, 54 ], clear: [ - 30, - 20, 30, 20 ], stand: [ 105, - 6 ] },
	{ id: 'gherkin', lat: 51.514476, lon: - 0.080333, far: 220, reach: 28, heading: 0, size: [ 57, 57 ], clear: [ - 14, - 14, 14, 14 ], stand: [ 589, 84 ] },
	{ id: 'shard', lat: 51.504389, lon: - 0.086347, far: 330, reach: 44, heading: 40, size: [ 62, 88 ], clear: [ - 32, - 45, 32, 45 ], stand: [ 330, - 368, 160, - 262 ] },
	{ id: 'walkie-talkie', lat: 51.511252, lon: - 0.083541, far: 230, reach: 38, heading: 4, size: [ 73, 60 ], clear: [ - 37, - 31, 37, 31 ], stand: [ 8, - 461 ] },
	{ id: 'cheesegrater', lat: 51.51388, lon: - 0.082293, far: 260, reach: 32, heading: 0, size: [ 58, 49 ], clear: [ - 30, - 25, 30, 25 ], stand: [ - 59, - 337 ] },
	{ id: 'bt-tower', lat: 51.521443, lon: - 0.138806, far: 220, reach: 14, heading: 0, size: [ 26, 22 ], clear: [ - 6, - 6, 6, 6 ], stand: [ - 517, 162 ] },
	{ id: 'albert-hall', lat: 51.501012, lon: - 0.177408, far: 130, reach: 52, heading: 352, size: [ 101, 92 ], clear: [ - 52, - 47, 52, 47 ], stand: [ 105, 30 ], flat: true },
	{ id: 'battersea', lat: 51.481813, lon: - 0.144563, far: 260, reach: 90, heading: 13, size: [ 164, 114 ], clear: [ - 90, - 60, 90, 60 ], stand: [ - 73, 296 ] },
	{ id: 'white-tower', lat: 51.508083, lon: - 0.076053, far: 150, reach: 24, heading: 6, size: [ 40, 38 ], clear: [ - 22, - 21, 22, 21 ] },
	{ id: 'marble-arch', lat: 51.513185, lon: - 0.158905, far: 80, reach: 12, heading: 347, size: [ 10, 18 ], clear: [ - 7, - 10, 7, 10 ], stand: [ 68, 2 ] },
	{ id: 'tower-bridge', lat: 51.505516, lon: - 0.075366, far: 190, reach: 32, heading: 22.8, size: [ 286, 58 ], clear: [ - 146, - 26, 146, 23 ], stand: [ - 187, - 3, 0, - 3 ], deck: [ 143, 9 ] },
	{ id: 'eros', lat: 51.50985, lon: - 0.13455, far: 70, reach: 8, heading: 240, size: [ 15, 15 ], clear: [ - 7, - 7, 7, 7 ], stand: [ 68, 1 ] },
	{ id: 'monument', lat: 51.510143, lon: - 0.08595, far: 80, reach: 8, heading: 22.5, size: [ 9, 9 ], clear: [ - 6, - 6, 6, 6 ], stand: [ 181, - 19 ] },
	{ id: 'wellington-arch', lat: 51.502535, lon: - 0.150818, far: 120, reach: 14, heading: 181.5, size: [ 21, 17 ], clear: [ - 11, - 9, 11, 9 ], stand: [ 9, - 118 ] },
	{ id: 'horse-guards', lat: 51.504801, lon: - 0.127052, far: 160, reach: 52, heading: 78, size: [ 50, 94 ], clear: [ - 26, - 48, 26, 48 ], stand: [ - 154, 30, - 18, 0 ], flat: true },
	{ id: 'tate-modern', lat: 51.5074, lon: - 0.099398, far: 150, reach: 95, heading: 5, size: [ 124, 164 ], clear: [ - 63, - 83, 62, 83 ], stand: [ 69, - 242 ] },
	{ id: 'st-pancras', lat: 51.530062, lon: - 0.125607, far: 130, reach: 75, heading: 63, size: [ 150, 120 ], clear: [ - 78, - 60, 77, 60 ], stand: [ 125, 58.5, 20, 35 ] },
	{ id: 'natural-history-museum', lat: 51.496469, lon: - 0.176688, far: 130, reach: 100, heading: 173, size: [ 120, 178 ], clear: [ - 62, - 88, 64, 88 ], stand: [ 103, 78, 63, - 13 ], flat: true },
	// Washington, Boston, Seattle and New Orleans.
	...AMERICAN_PLACES,
	...NORTHERN_PLACES,
	// Sydney.
	{ id: 'opera-house', lat: - 33.8571, lon: 151.2151, far: 330, reach: 100, heading: 0, size: [ 172, 136 ], clear: [ - 76, - 64, 90, 75 ], stand: [ - 7, - 456 ], open: 14, flat: true },
	{ id: 'queen-victoria-building', lat: - 33.871771, lon: 151.206689, far: 150, reach: 95, heading: 87.5, size: [ 34, 190 ], clear: [ - 17, - 95, 17, 95 ], stand: [ 29, 117, 14, 40 ] },
	{ id: 'sydney-tower', lat: - 33.870495, lon: 151.208937, far: 420, reach: 14, heading: 0, size: [ 32, 32 ], clear: [ - 13, - 13, 13, 13 ], most: 900, stand: [ - 178, 723 ] },
	{ id: 'sydney-town-hall', lat: - 33.873209, lon: 151.206177, far: 120, reach: 50, heading: 6.5, size: [ 58, 98 ], clear: [ - 29, - 49, 29, 49 ], stand: [ 32, 130 ] },
	{ id: 'st-marys-cathedral', lat: - 33.871243, lon: 151.213406, far: 150, reach: 56, heading: 6.5, size: [ 110, 52 ], clear: [ - 55, - 27, 55, 27 ], stand: [ - 285, 120 ] },
	// Rome's (scripts/blender/rome.py, but the Colosseum, which is icons.py's).
	{ id: 'colosseum', lat: 41.890257, lon: 12.492357, reach: 98, heading: 113.8, stand: [ - 134, 18 ] },
	{ id: 'st-peters', lat: 41.90220, lon: 12.453714, reach: 105, heading: 90, size: [ 246, 164 ], clear: [ - 114, - 84, 112, 84 ], flat: true, stand: [ 390, - 7 ] },
	{ id: 'st-peters-square', lat: 41.90224, lon: 12.457259, reach: 100, heading: 90, size: [ 176, 236 ], clear: [ - 92, - 122, 90, 122 ], most: 5200, flat: true, stand: [ 152, - 8 ] },
	{ id: 'rome-pantheon', lat: 41.898629, lon: 12.476829, reach: 42, heading: 356, size: [ 88, 64 ], clear: [ - 40, - 32, 46, 32 ], stand: [ 91, - 13 ], open: 11 },
	{ id: 'castel-sant-angelo', lat: 41.903072, lon: 12.466364, reach: 62, heading: 176, size: [ 126, 122 ], clear: [ - 66, - 64, 66, 64 ], stand: [ 213, 28 ] },
	{ id: 'vittoriano', lat: 41.89469, lon: 12.483015, reach: 70, heading: 341.6, size: [ 150, 136 ], clear: [ - 62, - 70, 84, 70 ], flat: true, stand: [ 265, 5 ] },
	{ id: 'trevi-fountain', lat: 41.901221, lon: 12.483194, reach: 26, heading: 160, size: [ 72, 54 ], clear: [ - 19, - 27, 19, 27 ], stand: [ 44, 8, 0, 0 ] },
	{ id: 'arch-of-constantine', lat: 41.889763, lon: 12.490666, reach: 13, heading: 193, size: [ 10, 28 ], clear: [ - 6, - 14, 6, 14 ], stand: [ 67, 0 ] },
	{ id: 'arch-of-severus', lat: 41.892834, lon: 12.484738, reach: 12, heading: 126.5, size: [ 14, 25 ], clear: [ - 7, - 13, 7, 13 ] },
	{ id: 'arch-of-titus', lat: 41.890673, lon: 12.488585, reach: 8, heading: 112, size: [ 8, 15 ], clear: [ - 5, - 9, 5, 9 ] },
	{ id: 'trajans-column', lat: 41.895809, lon: 12.484272, reach: 5, heading: 126, size: [ 9, 9 ], clear: [ - 5, - 5, 5, 5 ], far: 90, stand: [ - 104, 123 ] },
	{ id: 'marcus-aurelius-column', lat: 41.90088, lon: 12.48000, reach: 5, heading: 90, size: [ 9, 9 ], clear: [ - 5, - 5, 5, 5 ], far: 90, stand: [ - 144, - 12 ] },
	{ id: 'santa-maria-maggiore', lat: 41.897613, lon: 12.498437, reach: 52, heading: 130.5, size: [ 106, 86 ], clear: [ - 55, - 45, 55, 45 ], stand: [ - 179, 15 ] },
	{ id: 'lateran', lat: 41.885727, lon: 12.505623, reach: 70, heading: 77, size: [ 152, 118 ], clear: [ - 77, - 62, 77, 62 ], stand: [ 166, - 12 ] },
	{ id: 'pyramid-of-cestius', lat: 41.876449, lon: 12.480853, reach: 17, heading: 24.5, size: [ 32, 32 ], clear: [ - 17, - 17, 17, 17 ], stand: [ - 134, 43 ] },
	// Barcelona (models: scripts/blender/europe.py and europe_south.py).
	{ id: 'sagrada-familia', lat: 41.403569, lon: 2.174342, reach: 54, heading: 45, size: [ 84, 108 ], clear: [ - 46, - 56, 44, 56 ], stand: [ 190, - 173 ], open: 13 },
	{ id: 'arc-de-triomf', lat: 41.39104, lon: 2.180646, reach: 14, heading: 45, size: [ 28, 13 ], clear: [ - 15, - 8, 15, 8 ], stand: [ 1, 78 ] },
	{ id: 'torre-glories', lat: 41.403516, lon: 2.189521, reach: 20, heading: 0, size: [ 40, 40 ], clear: [ - 14, - 14, 14, 14 ], stand: [ 309, 310 ], open: 10 },
	{ id: 'casa-batllo', lat: 41.39153, lon: 2.16475, reach: 26, heading: 45.5, size: [ 53, 15 ], clear: [ - 28, - 8, 28, 8 ], stand: [ 74, - 6, 20, 0 ], open: 14 },
	{ id: 'casa-mila', lat: 41.395375, lon: 2.161881, reach: 29, heading: 46.5, size: [ 58, 35 ], clear: [ - 31, - 19, 31, 19 ], stand: [ - 110, 32 ], open: 10 },
	{ id: 'almudena', lat: 40.415806, lon: - 3.714526, far: 1200, reach: 30, heading: 4.85, size: [ 105, 134 ], clear: [ - 66, - 68, 43, 68 ], flat: true, stand: [ 150, 0, 0, 0 ], open: 14 },
	{ id: 'las-ventas', lat: 40.432118, lon: - 3.663288, far: 900, reach: 40, heading: 148.4, size: [ 130, 130 ], clear: [ - 68, - 68, 72, 68 ], flat: true, stand: [ 158, 0, 0, 0 ], open: 14 },
	{ id: 'atocha', lat: 40.407054, lon: - 3.691382, far: 900, reach: 40, heading: 330.8, size: [ 168, 90 ], clear: [ - 85, - 46, 86, 46 ], flat: true, stand: [ 162, - 12, 60, 0 ], open: 14 },
	{ id: 'barcelona-cathedral', lat: 41.384115, lon: 2.176385, far: 900, reach: 40, heading: 311.5, size: [ 110, 90 ], clear: [ - 69, - 64.5, 41, 21 ], flat: true, stand: [ 90, 3, 10, 1 ], open: 14 },
	{ id: 'palau-nacional', lat: 41.368271, lon: 2.153691, far: 1500, reach: 60, heading: 333.2, size: [ 150, 172 ], clear: [ - 76, - 98, 76, 98 ], also: [ [ 100, - 16, 216, 16 ] ], flat: true, stand: [ 285, 0, 0, 0 ], open: 24 },
	{ id: 'quatre-columnes', lat: 41.37079, lon: 2.15204, reach: 10, heading: 333.2, size: [ 8, 34 ], clear: [ - 6, - 18, 6, 18 ], flat: true, stand: [ 40, 24, 0, 0 ], open: 10 },
	{ id: 'font-magica', lat: 41.371216, lon: 2.151706, reach: 20, heading: 333.2, size: [ 50, 60 ], clear: [ - 34, - 34, 34, 34 ], yard: 33, flat: true, stand: [ 85, 0, 0, 0 ], open: 14 },
	{ id: 'torre-veneciana', lat: 41.374103, lon: 2.149971, far: 700, reach: 5, heading: 333.2, size: [ 10, 10 ], clear: [ - 6, - 6, 6, 6 ], flat: true, stand: [ 150, - 60, 0, - 16 ], open: 14 },
	{ id: 'torre-veneciana-2', as: 'torre-veneciana', lat: 41.373969, lon: 2.149618, far: 700, reach: 5, heading: 333.2, size: [ 10, 10 ], clear: [ - 6, - 6, 6, 6 ], flat: true },
	{ id: 'columbus-monument', lat: 41.375801, lon: 2.177774, reach: 14, heading: 18.5, size: [ 28, 28 ], clear: [ - 14, - 14, 14, 14 ], stand: [ 115, - 133 ] },
	// Berlin (europe.py, europe_south.py).
	{ id: 'brandenburg-gate', lat: 52.516275, lon: 13.377703, reach: 17, heading: 83.5, size: [ 13, 34 ], clear: [ - 8, - 18, 8, 18 ], stand: [ 84, 14 ] },
	{ id: 'berlin-tv-tower', lat: 52.520819, lon: 13.409423, reach: 17, heading: 0, size: [ 34, 34 ], clear: [ - 17, - 17, 17, 17 ], most: 3000, stand: [ 351, - 857 ], open: 12 },
	{ id: 'reichstag', lat: 52.518595, lon: 13.376101, reach: 69, heading: 0, size: [ 138, 104 ], clear: [ - 60, - 45, 60, 45 ], stand: [ 32, - 112, 0, - 40 ], open: 14 },
	// (The Gendarmenmarkt: the French dome to the north, the German one to the south, the concert house between them.)
	{ id: 'franzosischer-dom', lat: 52.514398, lon: 13.392394, far: 700, reach: 26, heading: 85, size: [ 66, 40 ], clear: [ - 53, - 23, 19, 23 ], flat: true, stand: [ 24, 158, 0, 0 ], open: 16 },
	{ id: 'deutscher-dom', lat: 52.512745, lon: 13.39267, far: 700, reach: 26, heading: 85, size: [ 62, 40 ], clear: [ - 46, - 21, 19, 21 ], flat: true, stand: [ 24, - 158, 0, 0 ], open: 16 },
	// (The palace in the west of the town, its two long wings with it; from over the road, through the gate.)
	{ id: 'charlottenburg', lat: 52.5209, lon: 13.2957, far: 900, reach: 60, heading: 174.2, size: [ 106, 446 ], clear: [ - 21, - 71.5, 75, 70 ], also: [ [ 1, - 224, 17, - 70 ], [ 2, 69, 17, 222 ] ], flat: [ - 24, - 226, 90, 224 ], yard: [ 2, - 37, 84, 36 ], stand: [ 150, - 0.8, 10, - 0.8 ], open: 18 },
	{ id: 'konzerthaus', lat: 52.513584, lon: 13.391816, far: 500, reach: 40, heading: 85, size: [ 74, 80 ], clear: [ - 27, - 40, 33, 40 ], also: [ [ 56, - 32, 80, - 4 ] ], flat: [ - 26, - 40, 62, 40 ], yard: [ 32, - 16, 62, 16 ], stand: [ 98, 6, 20, 0 ], open: 14 },
	{ id: 'berliner-dom', lat: 52.519099, lon: 13.401084, reach: 44, heading: 60.5, size: [ 75, 88 ], clear: [ - 40, - 45, 40, 45 ], stand: [ 91, - 215 ], open: 14 },
	// Vienna and Amsterdam (europe_more.py).
	{ id: 'stephansdom', lat: 48.208463, lon: 16.373191, reach: 55, heading: 35.5, size: [ 72, 110 ], clear: [ - 38, - 56, 38, 56 ], stand: [ - 124, - 101, - 10, - 20 ] },
	{ id: 'karlskirche', lat: 48.198276, lon: 16.371884, reach: 34, heading: 63, size: [ 67, 64 ], clear: [ - 32, - 32, 32, 32 ], stand: [ 5, - 169 ], open: 14 },
	{ id: 'westerkerk', lat: 52.374563, lon: 4.883912, reach: 30, heading: 3, size: [ 44, 61 ], clear: [ - 23, - 32, 16, 31 ], stand: [ - 107, 185 ] },
	{ id: 'rijksmuseum', lat: 52.359865, lon: 4.885065, reach: 69, heading: 39.5, size: [ 121, 138 ], clear: [ - 60, - 68, 60, 69 ], stand: [ 167, - 24 ] },
	// Prague (europe_more.py).
	{ id: 'tyn-church', lat: 50.087698, lon: 14.422747, reach: 30, heading: 72, size: [ 61, 41 ], clear: [ - 28, - 17, 30, 17 ], stand: [ - 172, 42 ] },
	{ id: 'prague-clock', lat: 50.087046, lon: 14.420669, reach: 6, heading: 65.5, size: [ 12, 11 ], clear: [ - 6, - 6, 6, 6 ], stand: [ 121, - 112, 0, 0 ], open: 8 },
	{ id: 'charles-bridge-tower', lat: 50.086159, lon: 14.413601, reach: 7, heading: 16, size: [ 14, 12 ], clear: [ - 6, - 6, 6, 6 ], stand: [ - 5, - 110, 0, 0 ], open: 12 },
	// Budapest, Istanbul and Athens (europe_south.py, europe_more.py).
	{ id: 'budapest-parliament', lat: 47.507071, lon: 19.045922, reach: 133, heading: 6.5, size: [ 266, 119 ], clear: [ - 130, - 60, 130, 56 ], stand: [ - 137, 173, 0, 40 ], open: 14 },
	{ id: 'galata-tower', lat: 41.025635, lon: 28.974213, reach: 9, heading: 0, size: [ 18, 18 ], clear: [ - 7, - 7, 7, 7 ], stand: [ - 123, 117 ] },
	{ id: 'hagia-sophia', lat: 41.00856, lon: 28.98017, reach: 55, heading: 123, size: [ 122, 90 ], clear: [ - 66, - 46, 57, 108 ], low: [ 150, 6 ], stand: [ - 64, 170, 0, 0 ], open: 16 },
	{ id: 'blue-mosque', lat: 41.005409, lon: 28.976655, reach: 58, heading: 44, size: [ 66, 115 ], clear: [ - 38, - 62, 36, 60 ], stand: [ - 3, 149 ] },
	{ id: 'suleymaniye', lat: 41.016241, lon: 28.963825, far: 700, reach: 40, heading: 137.8, size: [ 172, 66 ], clear: [ - 60, - 36, 60, 36 ], also: [ [ 74, - 11, 95, 10 ], [ 97, - 29, 116, - 11 ] ], flat: [ - 64, - 38, 64, 38 ], stand: [ - 93, 80, 0, 0 ], open: 30 },
	{ id: 'ortakoy', lat: 41.047222, lon: 29.026892, far: 300, reach: 40, heading: 141, size: [ 43, 38 ], clear: [ - 32, - 20, 13, 20 ], flat: [ - 86, - 24, 22, 62 ], yard: [ - 38, - 24, 22, 23 ], summit: 0.1, stand: [ - 91, 56, - 8, 2 ], open: 30 },
	{ id: 'maidens-tower', lat: 41.021107, lon: 29.004078, far: 500, reach: 9, heading: 82, size: [ 40, 40 ], clear: [ - 12, - 11, 12, 11 ], stand: [ 222, - 20, 0, 0 ], open: 12 },
	{ id: 'parthenon', lat: 37.971503, lon: 23.726616, reach: 36, heading: 77, size: [ 73, 35 ], clear: [ - 38, - 19, 40, 19 ], also: [ [ - 32, - 60, 6, - 41 ], [ - 40, 20, 42, 41 ], [ - 42, - 105, - 10, - 88 ], [ - 62, - 104, - 38, - 86 ] ], low: [ 260, 5 ], stand: [ - 70, - 37, - 6, 0 ], open: 12, grit: [ [ - 140, - 95, 130, 34 ] ] },
	{ id: 'erechtheion', lat: 37.97209, lon: 23.726478, far: 60, reach: 14, heading: 85.5, size: [ 28, 26 ], clear: [ - 17, - 18, 15, 11 ], summit: true, stand: [ - 34, 40, - 3, 4 ], open: 12 },
	{ id: 'propylaea', lat: 37.971729, lon: 23.72517, far: 80, reach: 20, heading: 77, size: [ 32, 48 ], clear: [ - 40, - 38, 25, 24 ], summit: true, stand: [ 52, 12, 10, 0 ], open: 10 },
	{ id: 'odeon', lat: 37.97072, lon: 23.724552, far: 100, reach: 42, heading: 186.6, size: [ 64, 80 ], clear: [ - 45, - 47, 36, 47 ], summit: true, stand: [ 79, 2, 12, 0 ], open: 16 },
	{ id: 'dionysus', lat: 37.970313, lon: 23.727794, far: 80, reach: 30, heading: 167, size: [ 52, 78 ], clear: [ - 42, - 34, 12, 30 ], summit: true, flat: [ - 20, - 18, 13, 18 ], stand: [ 46, 0, 0, 0 ], open: 10 },
	// Italy, Spain and Portugal (europe_south.py).
	{ id: 'florence-duomo', lat: 43.773123, lon: 11.256576, reach: 78, heading: 1.5, size: [ 97, 156 ], clear: [ - 46, - 74, 46, 76 ], stand: [ - 46, - 203 ] },
	{ id: 'giottos-campanile', lat: 43.772851, lon: 11.255697, reach: 8, heading: 2, size: [ 16, 16 ], clear: [ - 8, - 8, 8, 8 ], stand: [ - 19, - 199 ] },
	{ id: 'florence-baptistery', lat: 43.773148, lon: 11.255032, reach: 18, heading: 0, size: [ 36, 36 ], clear: [ - 16, - 16, 16, 16 ], stand: [ 64, 33 ] },
	{ id: 'san-marco-campanile', lat: 45.434039, lon: 12.339045, reach: 7, heading: 70.5, size: [ 13, 14 ], clear: [ - 7, - 7, 7, 7 ], stand: [ - 145, 92 ] },
	{ id: 'milan-duomo', lat: 45.464186, lon: 9.191612, reach: 78, heading: 0.5, size: [ 90, 157 ], clear: [ - 46, - 80, 46, 80 ], stand: [ 36, - 188, - 2, - 76 ], flat: 150 },
	{ id: 'puerta-de-alcala', lat: 40.419985, lon: - 3.688727, reach: 22, heading: 80, size: [ 13, 44 ], clear: [ - 7, - 22, 7, 22 ], stand: [ - 70, - 3, 0, 0 ], open: 18 },
	{ id: 'cibeles', lat: 40.418836, lon: - 3.691952, reach: 85, heading: 309.5, size: [ 132, 170 ], clear: [ - 72, - 62, 42, 72 ], far: 240, stand: [ 158, - 22, 0, 0 ], open: 18 },
	{ id: 'rua-augusta-arch', lat: 38.708434, lon: - 9.136814, reach: 10, heading: 72.5, size: [ 21, 17 ], clear: [ - 9, - 8, 9, 8 ], stand: [ 0, 74 ] },
	// More of them (europe_west.py).
	{ id: 'san-marco', lat: 45.434573, lon: 12.339884, reach: 46, heading: 73, size: [ 92, 64 ], clear: [ - 46, - 27, 30, 33 ], stand: [ - 150, 0 ] },
	{ id: 'doges-palace', lat: 45.434211, lon: 12.340244, reach: 74, heading: 76.5, size: [ 79, 148 ], clear: [ - 40, - 74, 41, 74 ], stand: [ - 67, - 5, - 34, 36 ] },
	{ id: 'monte-carlo-casino', lat: 43.739236, lon: 7.428466, reach: 64, heading: 37, size: [ 128, 62 ], clear: [ - 66, - 32, 66, 32 ], stand: [ - 27, - 90, - 4, - 30 ], open: 24 },
	{ id: 'st-stephens-basilica', lat: 47.500814, lon: 19.054025, reach: 46, heading: 81, size: [ 90, 62 ], clear: [ - 45, - 32, 46, 32 ], stand: [ - 189, - 2 ] },
	{ id: 'wien-rathaus', lat: 48.210833, lon: 16.357377, far: 300, reach: 95, heading: 101, size: [ 144, 158 ], clear: [ - 74, - 80, 71, 80 ], stand: [ 250, 0, 60, 0 ], open: 30 },
	{ id: 'schonbrunn', lat: 48.184905, lon: 16.312255, far: 700, reach: 60, heading: 200, size: [ 62, 182 ], clear: [ - 42, - 94, 24, 91 ], grit: [ [ - 176, - 78, - 40, 80 ], [ 22, - 94, 60, 92 ], [ 60, - 12, 365, 12 ], [ 60, - 74, 365, - 54 ], [ 60, 50, 365, 70 ] ], stand: [ 170, 0, 19, 0 ], open: 14 },
	{ id: 'gloriette', lat: 48.17828, lon: 16.308724, far: 900, reach: 40, heading: 20, size: [ 22, 108 ], clear: [ - 12, - 67, 14, 68 ], summit: true, stand: [ 165, 0, 0, 0 ], open: 14 },
	{ id: 'upper-belvedere', lat: 48.19155, lon: 16.38092, far: 500, reach: 30, heading: 351.6, size: [ 40, 124 ], clear: [ - 22, - 65, 18, 62 ], grit: [ [ - 62, - 66, - 20, 62 ], [ 16, - 64, 38, 62 ], [ 38, - 12, 320, 12 ] ], stand: [ - 228, 0, - 18, - 1 ], open: 14 },
	{ id: 'vienna-opera', lat: 48.203248, lon: 16.369108, reach: 61, heading: 18.5, size: [ 122, 100 ], clear: [ - 61, - 50, 61, 50 ], stand: [ - 95, 62 ] },
	{ id: 'riesenrad', lat: 48.216682, lon: 16.395865, reach: 36, heading: 12.5, size: [ 74, 30 ], clear: [ - 34, - 16, 40, 20 ], stand: [ 77, - 155 ], open: 20 },
	{ id: 'metropolis-madrid', lat: 40.418826, lon: - 3.697487, reach: 22, heading: 66.5, size: [ 43, 30 ], clear: [ - 22, - 15, 22, 15 ], stand: [ 119, 36 ], open: 14 },
	{ id: 'santa-justa-lift', lat: 38.712118, lon: - 9.139376, reach: 28, heading: 254, size: [ 56, 12 ], clear: [ - 9, - 6, 9, 6 ], stand: [ - 93, 2 ] },
	{ id: 'dancing-house', lat: 50.075422, lon: 14.414168, reach: 19, heading: 89, size: [ 22, 38 ], clear: [ - 12, - 19, 12, 19 ], stand: [ 2, - 98 ] },
	{ id: 'st-vitus', lat: 50.090848, lon: 14.400597, reach: 64, heading: 69.5, size: [ 128, 58 ], clear: [ - 64, - 31, 62, 29 ], stand: [ 201, - 336 ], open: 18 },
	{ id: 'amsterdam-centraal', lat: 52.378837, lon: 4.901166, reach: 185, heading: 30, size: [ 184, 370 ], clear: [ - 93, - 190, 93, 180 ], stand: [ - 163, - 48 ], most: 45000 },
	{ id: 'dam-palace', lat: 52.373145, lon: 4.891335, reach: 41, heading: 1.5, size: [ 82, 68 ], clear: [ - 41, - 35, 41, 35 ], stand: [ - 51, 139 ] },
	{ id: 'siegessaeule', lat: 52.514543, lon: 13.350119, reach: 15, heading: 265, size: [ 30, 30 ], clear: [ - 16, - 16, 16, 16 ], stand: [ 232, - 6 ] },
	// Its bridges (europe_bridges.py).
	{ id: 'matthias-church', lat: 47.501998, lon: 19.03429, far: 220, reach: 36, heading: 68.1, size: [ 62, 42 ], clear: [ - 31, - 21, 33, 21 ], stand: [ - 109, 41, - 6, 0 ], open: 12 },
	{ id: 'fishermans-bastion', lat: 47.502266, lon: 19.034776, far: 200, reach: 60, heading: 62.5, size: [ 50, 100 ], clear: [ - 8, - 82, 37, 17 ], also: [ [ - 24, 14, 22, 72 ], [ - 52, 55, - 28, 66 ] ], summit: true, yard: [ - 85, - 85, 2, 62 ], flat: true, stand: [ - 4, 46, 12, - 40 ], open: 12 },
	// (The palace over the Danube: seen whole from the Pest bank. x to the river, the dome a little downstream of the middle.)
	{ id: 'buda-castle', lat: 47.4962, lon: 19.0396, far: 1000, reach: 30, heading: 50, size: [ 165, 340 ], clear: [ - 118, - 154, 32, 188 ], flat: [ - 118, - 156, 47, 190 ], summit: 0.1, stand: [ 536, 192, 4, 4 ], open: 30 },
	{ id: 'heroes-square', lat: 47.515181, lon: 19.078184, far: 260, reach: 30, heading: 225, size: [ 40, 90 ], clear: [ - 30, - 47, 18, 47 ], yard: [ - 40, - 60, 60, 60 ], flat: [ - 40, - 60, 110, 60 ], summit: 0.1, stand: [ 92, 3, 0, 0 ], open: 14 },
	{ id: 'mucsarnok', lat: 47.513919, lon: 19.078828, far: 260, reach: 30, heading: 316.7, size: [ 112, 56 ], clear: [ - 60, - 28, 55, 30 ], yard: [ 26, - 27, 64, 29 ], flat: [ - 60, - 28, 64, 30 ], stand: [ 100, 0, 40, 0 ], open: 14 },
	{ id: 'szepmuveszeti', lat: 47.516124, lon: 19.076469, far: 300, reach: 40, heading: 142.4, size: [ 112, 132 ], clear: [ - 57, - 72, 60, 61 ], yard: [ 30, - 58, 80, 54 ], flat: [ - 57, - 72, 80, 61 ], stand: [ 110, - 3, 50, - 3 ], open: 14 },
	// Riga: the House of the Blackheads (Roland's in its model, out in the square), the Freedom Monument, the Nativity Cathedral in its park, the two old churches.
	{ id: 'blackheads', lat: 56.947134, lon: 24.106902, far: 420, reach: 20, heading: 336, size: [ 64, 36 ], clear: [ - 18, - 17, 24, 20 ], flat: true, stand: [ 56, - 30, 10, 2 ], open: 40 },
	{ id: 'freedom-monument', lat: 56.951514, lon: 24.113356, far: 700, reach: 16, heading: 221.8, size: [ 34, 34 ], clear: [ - 17, - 17, 17, 17 ], flat: true, stand: [ 96, 0, 4, 0 ], open: 30 },
	{ id: 'nativity-riga', lat: 56.953966, lon: 24.115499, far: 500, reach: 34, heading: 221.1, size: [ 48, 70 ], clear: [ - 26, - 45, 27, 27 ], flat: true, stand: [ 88, - 4, 0, - 10 ], open: 30 },
	{ id: 'st-peters-riga', lat: 56.94751, lon: 24.109302, far: 900, reach: 36, heading: 264.8, size: [ 88, 38 ], clear: [ - 47, - 19, 42, 24 ], flat: true, stand: [ 279, - 63, 34, 0 ], open: 20 },
	{ id: 'riga-dom', lat: 56.949095, lon: 24.104774, far: 800, reach: 36, heading: 101.3, size: [ 90, 46 ], clear: [ - 40, - 24, 50, 23 ], flat: true, stand: [ 60, - 70, 0, - 6 ], open: 30 },
	// Ghent: the castle of the counts by its moat, the Belfry over the cloth hall, St Nicholas' and St Bavo's.
	{ id: 'antwerp-cathedral', lat: 51.220295, lon: 4.401302, far: 3500, reach: 40, heading: 98.5, size: [ 126, 82 ], clear: [ - 60, - 24, 66, 24 ], flat: true, stand: [ - 820, 0, - 40, 0 ], open: 20 },
	{ id: 'antwerp-town-hall', lat: 51.221305, lon: 4.399159, far: 500, reach: 30, heading: 110.4, size: [ 29, 70 ], clear: [ - 13, - 34, 13, 34 ], flat: true, stand: [ 68, - 20, 0, 0 ], open: 30 },
	{ id: 'grote-markt-antwerp', lat: 51.2213, lon: 4.3998, far: 400, reach: 30, heading: 90, size: [ 52, 40 ], clear: [ - 16, - 60, 34, - 24 ], flat: true, stand: [ 0, 40, 6, - 26 ], open: 20 },
	{ id: 'brabo', lat: 51.221166, lon: 4.399550, far: 260, reach: 6, heading: 110.4, size: [ 17, 17 ], clear: [ - 8.5, - 8.5, 8.5, 8.5 ], stand: [ 42, - 8, 0, 0 ], open: 16 },
	{ id: 'het-steen', lat: 51.222762, lon: 4.39738, far: 400, reach: 24, heading: 90, size: [ 54, 72 ], clear: [ - 26, - 26, 27, 22 ], flat: true, stand: [ - 4, 92, 4, 0 ], open: 20 },
	{ id: 'antwerp-central', lat: 51.21722, lon: 4.42115, far: 900, reach: 36, heading: 2.5, size: [ 80, 80 ], clear: [ - 47, - 40, 33, 40 ], flat: true, stand: [ 195, 0, 27, 0 ], open: 30 },
	{ id: 'antwerp-train-shed', lat: 51.216017, lon: 4.421066, far: 600, reach: 60, heading: 2.5, size: [ 176, 76 ], clear: [ - 88, - 38, 88, 38 ], flat: true, stand: [ 40, 80, 0, 36 ], open: 10 },
	{ id: 'gravensteen', lat: 51.057196, lon: 3.72066, far: 460, reach: 36, heading: 30, size: [ 86, 92 ], clear: [ - 44, - 31, 32, 58 ], flat: true, stand: [ - 64, - 4, - 20, 0 ], open: 40 },
	{ id: 'belfort-ghent', lat: 51.053661, lon: 3.724791, far: 900, reach: 24, heading: 128.4, size: [ 32, 48 ], clear: [ - 9, - 37, 21, 11 ], flat: true, also: [ [ 66, - 43, 95, - 9 ], [ 36, - 14, 43, - 3 ] ], stand: [ 116, - 22, 8, - 6 ], open: 30 },
	{ id: 'st-nicholas-ghent', lat: 51.053966, lon: 3.722902, far: 800, reach: 40, heading: 278.7, size: [ 96, 40 ], clear: [ - 52, - 20, 44, 20 ], flat: true, stand: [ 160, - 37, 20, - 4 ], open: 30 },
	{ id: 'st-bavo', lat: 51.052986, lon: 3.727186, far: 900, reach: 46, heading: 280.1, size: [ 124, 54 ], clear: [ - 62, - 27, 62, 27 ], flat: true, stand: [ 146, 24, 50, 0 ], open: 30 },
	// Siena: the Torre del Mangia and the town hall it stands on, the striped cathedral up its steps.
	{ id: 'torre-del-mangia', lat: 43.31829, lon: 11.332197, far: 900, reach: 30, heading: 309.2, size: [ 94, 66 ], clear: [ - 82, - 58, 12, 7 ], flat: [ - 8, - 55, 13, 6 ], stand: [ 92, - 28, 6, - 14 ], open: 30 },
	{ id: 'duomo-siena', lat: 43.317801, lon: 11.329006, far: 900, reach: 40, heading: 217, size: [ 104, 56 ], clear: [ - 46, - 29, 50, 17 ], also: [ [ 44, - 32, 64, 22 ] ], flat: [ - 46, - 46, 88, 18 ], stand: [ 71, - 41, 45, 0 ], open: 30 },
	// Granada: the Alcazaba on its spur, Charles V's palace with the round court (its west door is open), the palaces of the Alhambra over the Darro, seen from the church square across the valley.
	// Segovia (models: scripts/blender/europe_segovia.py): the aqueduct over the Azoguejo and on up the hill, the cathedral, the Alcázar on its rock, two of its Romanesque churches.
	{ id: 'acueducto-segovia', lat: 40.947787, lon: - 4.117717, far: 1500, reach: 142, heading: 148.6, size: [ 284, 6 ], clear: [ - 146, - 3.5, 142, 3.5 ], also: [ [ - 153, 2, - 138, 46 ], [ 25, - 56, 35, - 44 ], [ 341, - 185, 348, - 176 ] ], summit: 0.1, below: [ - 140, 3, 138, 70, 11 ], stand: [ 26, - 68, - 6, 0 ], open: 16 },
	{ id: 'acueducto-segovia-este', lat: 40.946282, lon: - 4.113527, far: 900, reach: 60, heading: 90, size: [ 560, 6 ], clear: [ - 24, 28, - 13, 37 ], summit: 0 },
	{ id: 'catedral-segovia', lat: 40.95008, lon: - 4.125556, far: 3000, reach: 60, heading: 45, size: [ 98, 112 ], clear: [ - 53, - 53, 48, 64 ], flat: [ - 12, - 66, 62, 64 ], foot: [ 26, 0 ], stand: [ 80, 74, 20, 12 ], open: 14 },
	{ id: 'alcazar-segovia', lat: 40.95251, lon: - 4.132527, far: 3000, reach: 80, heading: 121.5, size: [ 130, 68 ], clear: [ - 77, - 34, 53, 34 ], summit: 10, walls: 62, stand: [ 112, 0, 0, 0 ], open: 20 },
	{ id: 'san-esteban-segovia', lat: 40.952001, lon: - 4.124832, far: 1500, reach: 26, heading: 184.2, size: [ 32, 44 ], clear: [ - 17, - 23, 15, 22 ], foot: [ 17, 5 ], stand: [ 47, - 8, 0, - 3 ], open: 12 },
	{ id: 'san-martin-segovia', lat: 40.94898, lon: - 4.121867, far: 900, reach: 26, heading: 193.1, size: [ 32, 50 ], clear: [ - 16, - 27, 17, 24 ], foot: [ 4, 0 ], stand: [ 28, - 34, 0, - 4 ], open: 12 },
	// Heidelberg (models: scripts/blender/europe_heidelberg.py): the castle's ruins in two parts (the side over the town; the courtyard and the moat), the Old Bridge with its gate, the church on the market, the east gate.
	{ id: 'schloss-heidelberg', lat: 49.41070, lon: 8.71515, far: 3600, reach: 70, heading: 61.7, size: [ 160, 60 ], clear: [ - 110, - 75, 80, 86 ], also: [ [ 84, 28, 106, 46 ], [ - 86, 66, - 40, 88 ] ], flat: [ - 30, - 52, 66, 70 ], summit: 0.1, walls: 90, stand: [ 175, 62, 50, 10 ], open: 30 },
	{ id: 'schloss-heidelberg-hof', lat: 49.41070, lon: 8.71515, far: 3600, reach: 70, heading: 61.7, size: [ 110, 100 ], clear: [ - 40, 0, 80, 86 ], summit: 0.1 },
	{ id: 'alte-bruecke-heidelberg', lat: 49.414236, lon: 8.709552, far: 1600, reach: 112, heading: 358.1, size: [ 222, 16 ], clear: [ - 106, - 9, - 96, 9 ], also: [ [ 98, - 16, 114, 14 ] ], deck: [ 110, 10.4, 5, 6.4, 7.6, 1.8 ], stand: [ 104, - 88, - 70, 24 ], open: 20 },
	{ id: 'heiliggeistkirche', lat: 49.412104, lon: 8.709661, far: 3600, reach: 34, heading: 90, size: [ 68, 26 ], clear: [ - 36, - 18, 37, 17 ], stand: [ 70, - 12, 0, 0 ], open: 10 },
	{ id: 'karlstor', lat: 49.414141, lon: 8.718077, far: 1200, reach: 12, heading: 61.9, size: [ 14, 24 ], clear: [ - 10, - 13, 10, 13 ], sink: [ [ 0, 0, 32, 56, 5 ], [ 45, 0, 28, 50, 5 ], [ 85, - 4, 24, 46, 5 ], [ - 48, 2, 26, 48, 5 ], [ - 95, 0, 22, 44, 5 ] ], stand: [ 60, 0, 0, 0 ], open: 14 },
	// Split (models: scripts/blender/europe_split.py): the emperor's tomb with the cathedral's tower, seen from the pier over the harbour; the Peristyle beside it; the red arcades of Republic Square.
	{ id: 'sveti-duje', lat: 43.508034, lon: 16.440455, far: 3200, reach: 40, heading: 293.2, size: [ 58, 32 ], clear: [ - 15, - 14, 21.8, 14 ], also: [ [ - 36, - 17.5, - 14, 3 ] ], foot: [ 30, 5 ], lift: [ [ 40, - 192, 8, 14, 1.7 ], [ 58, - 200, 8, 14, 1.7 ], [ 76, - 209, 8, 14, 1.7 ], [ 92, - 218, 9, 15, 1.7 ] ], stand: [ 84, - 213, 10, 0 ], open: 12 },
	{ id: 'peristil', lat: 43.507963, lon: 16.440009, far: 900, reach: 30, heading: 293.2, size: [ 16, 32 ], clear: [ - 8.4, - 10, 6.6, 13.2 ], also: [ [ - 8.6, 13.2, - 5.9, 44 ], [ - 15, 43.4, - 6, 49.2 ] ], flat: [ - 7, 12, 7, 45 ], foot: [ 0, 28 ], stand: [ 0, 41, 0, 0 ], open: 8 },
	{ id: 'prokurative', lat: 43.50905, lon: 16.4364, far: 1200, reach: 64, heading: 293.2, size: [ 60, 106 ], clear: [ - 33, - 49.4, 28.4, 57 ], flat: [ - 34, - 50, 29, 58 ], stand: [ - 3, - 88, - 2, 20 ], open: 14 },
	// Germany's two castles (models: scripts/blender/castles_de.py): Hohenzollern on its hilltop, Eltz on its rock.
	{ id: 'hohenzollern-castle', lat: 48.3232, lon: 8.9673, far: 3200, reach: 90, heading: 90, size: [ 150, 100 ], clear: [ - 62, - 90, 92, 2 ], summit: true, stand: [ 20, 120, 0, - 45 ], open: 16 },
	{ id: 'eltz-castle', lat: 50.2052, lon: 7.3366, far: 1600, reach: 70, heading: 90, size: [ 50, 110 ], clear: [ - 24, - 50, 30, 62 ], summit: true, stand: [ - 40, - 150, 0, 0 ], open: 16 },
	// Le Havre's church of Saint Joseph and its lantern tower (model: scripts/blender/havre.py).
	{ id: 'saint-joseph-havre', lat: 49.49099, lon: 0.10103, far: 3200, reach: 40, heading: 90, size: [ 70, 46 ], clear: [ - 20, - 24, 49, 25 ], stand: [ - 80, 60, 10, 0 ], open: 14 },
	// Richmond's Number Five Road, where temples stand in a row: a Chinese Buddhist one round its yard and a Tibetan monastery (scripts/blender/highway.py).
	{ id: 'lingyen-temple', lat: 49.132902, lon: - 123.090178, far: 1500, reach: 50, heading: 90, size: [ 90, 82 ], clear: [ - 38, - 34, 46, 49 ], flat: true, stand: [ - 70, 8, 0, 8 ], open: 14 },
	{ id: 'thrangu-monastery', lat: 49.154152, lon: - 123.090702, far: 1500, reach: 34, heading: 90, size: [ 62, 30 ], clear: [ - 24, - 11, 35, 14 ], flat: true, stand: [ - 66, 2, 0, 2 ], open: 14 },
	{ id: 'victoria-empress', lat: 48.4217, lon: - 123.3674, far: 2400, reach: 60, heading: 99, size: [ 104, 154 ], clear: [ - 50, - 91, 54, 64 ], stand: [ - 120, 6, - 30, 4 ], open: 16 },
	// Fisherman's Wharf, Victoria (scripts/blender/fishwharf.py): the float homes along their three docks, and the food stands.
	{ id: 'victoria-float-homes', lat: 48.4229375, lon: - 123.382329, afloat: true, floats: true, far: 1800, reach: 60, heading: 34, size: [ 144, 112 ], clear: [ - 70, - 75, 74, 55 ], stand: [ - 71.5, 31, 0, - 5 ], open: 4 },
	// The Parliament Buildings, Victoria (scripts/blender/legislature.py): domes gone green over the harbour.
	{ id: 'victoria-parliament', lat: 48.419598, lon: - 123.3702296, far: 3000, reach: 90, heading: 102.5, size: [ 154, 116 ], clear: [ - 77, - 26, 77, 90 ], stand: [ 0, - 75, 0, 0 ], open: 12 },
	{ id: 'ubc-museum', lat: 49.2694, lon: - 123.2593, far: 1800, reach: 50, heading: 112, size: [ 100, 142 ], clear: [ - 64, - 84, 37, 61 ], also: [ [ - 90, 66, - 63, 90 ] ], bare: [ [ - 112, - 40, 37, 61 ], [ - 95, 58, - 58, 92 ] ], flat: [ [ - 64, - 84, 37, 61 ], [ - 92, 62, - 60, 92 ] ], stand: [ - 118, 30, - 40, 28 ], open: 14 },
	// Fort Langley (scripts/blender/langley.py): the palisade and all the old fort's houses.
	{ id: 'langley-fort', lat: 49.1678, lon: - 122.5718, far: 900, reach: 60, heading: 90, size: [ 190, 190 ], flat: [ - 111, - 92, 72, 92 ], clear: [ [ - 34.5, 48.7, - 24.5, 58.7 ], [ - 42.5, 55.5, - 32.5, 65.5 ], [ - 76, 68, - 66, 78 ], [ - 62.5, - 6, - 52.5, 4 ], [ - 60.5, - 14.7, - 50.5, - 4.7 ], [ - 64.3, 2, - 54.3, 12 ], [ - 77, 55, - 67, 65 ], [ - 107, 47, - 97, 57 ], [ - 60, 41.5, - 48, 53.5 ], [ 18, - 15.7, 30, - 3.7 ], [ - 36.5, - 22.7, - 24.5, - 10.7 ], [ 23.3, - 59.2, 35.3, - 47.2 ], [ 44.7, - 47.5, 56.7, - 35.5 ], [ 34.5, - 34.7, 46.5, - 22.7 ], [ 10.5, - 66.5, 22.5, - 54.5 ], [ 5.5, - 88, 17.5, - 76 ], [ 58, - 53.5, 70, - 41.5 ], [ - 19.5, 31, - 7.5, 43 ], [ - 1.5, 7.5, 10.5, 19.5 ] ], stand: [ 41, 4, - 40, 30 ], open: 14, summit: 0.47 },
	{ id: 'quebec-chateau', lat: 46.81195, lon: - 71.2053, far: 3000, reach: 60, heading: 90, size: [ 148, 132 ], summit: true, clear: [ - 88, - 53, 62, 82 ], stand: [ - 140, 40, - 30, 5 ], open: 16 },
	{ id: 'banff-springs', lat: 51.1645, lon: - 115.562, far: 3200, reach: 60, heading: 90, size: [ 218, 260 ], clear: [ - 75, - 76, 150, 190 ], stand: [ 190, - 20, 70, 100 ], open: 16 },
	{ id: 'nanaimo-bastion', lat: 49.167068, lon: - 123.935645, far: 800, reach: 9, heading: 90, size: [ 12, 12 ], clear: [ - 6, - 6, 6, 6 ], bare: [ - 14, - 14, 14, 14 ], summit: true, stand: [ 24, 24, 0, 0 ] },
	{ id: 'fisgard-light', lat: 48.430419, lon: - 123.447557, far: 900, reach: 12, heading: 90, size: [ 14, 16 ], clear: [ - 26, - 9, 8, 24 ], bare: [ - 18, - 18, 18, 18 ], summit: true, stand: [ 30, 24, 0, 0 ] },
	{ id: 'craigdarroch-castle', lat: 48.422618, lon: - 123.343733, far: 1100, reach: 30, heading: 101, size: [ 38, 36 ], clear: [ - 21, - 18, 20, 20 ], bare: [ - 24, - 20, 22, 26 ], flat: [ - 20, - 17, 20, 20 ], summit: true, stand: [ - 12, 48, 0, 0 ] },
	{ id: 'potala-palace', lat: 29.657981, lon: 91.11731, far: 2500, reach: 120, heading: 90, size: [ 320, 100 ], clear: [ - 160, - 60, 215, 70 ], bare: [ - 160, - 60, 215, 70 ], summit: true, stand: [ - 10, 260, 0, 0 ] },
	{ id: 'teo-sun', lat: 19.69241, lon: - 98.843542, far: 2500, reach: 160, heading: 90, size: [ 300, 300 ], clear: [ [ - 160, - 150, 150, 150 ], [ - 480, - 900, 70, 560 ] ], bare: [ - 170, - 160, 160, 160 ], flat: [ - 185, - 185, 185, 185 ], stand: [ - 290, 60, 0, 0 ], open: 30 },
	{ id: 'teo-moon', lat: 19.699647, lon: - 98.843962, far: 2500, reach: 110, heading: 90, size: [ 180, 220 ], clear: [ [ - 100, - 80, 90, 100 ], [ - 420, 90, 130, 750 ] ], bare: [ - 110, - 90, 100, 270 ], flat: [ - 130, - 130, 130, 140 ], stand: [ 60, 240, 0, 0 ], open: 22 },
	{ id: 'teo-platform', lat: 19.698833, lon: - 98.845069, far: 900, reach: 0, heading: 105.5, size: [ 28, 28 ], clear: [ - 16, - 16, 16, 16 ], bare: [ - 18, - 18, 18, 18 ], summit: true },
	{ id: 'teo-platform-2', lat: 19.698073, lon: - 98.845298, as: 'teo-platform', far: 900, reach: 0, heading: 105.5, size: [ 28, 28 ], clear: [ - 16, - 16, 16, 16 ], bare: [ - 18, - 18, 18, 18 ], summit: true },
	{ id: 'teo-platform-3', lat: 19.698407, lon: - 98.843457, as: 'teo-platform', far: 900, reach: 0, heading: 285.5, size: [ 28, 28 ], clear: [ - 16, - 16, 16, 16 ], bare: [ - 18, - 18, 18, 18 ], summit: true },
	{ id: 'teo-platform-4', lat: 19.697647, lon: - 98.843676, as: 'teo-platform', far: 900, reach: 0, heading: 285.5, size: [ 28, 28 ], clear: [ - 16, - 16, 16, 16 ], bare: [ - 18, - 18, 18, 18 ], summit: true },
	{ id: 'teo-platform-5', lat: 19.697231, lon: - 98.845145, as: 'teo-platform', far: 900, reach: 0, heading: 105.5, size: [ 28, 28 ], clear: [ - 16, - 16, 16, 16 ], bare: [ - 18, - 18, 18, 18 ], summit: true },
	{ id: 'teo-platform-6', lat: 19.696101, lon: - 98.84547, as: 'teo-platform', far: 900, reach: 0, heading: 105.5, size: [ 28, 28 ], clear: [ - 16, - 16, 16, 16 ], bare: [ - 18, - 18, 18, 18 ], summit: true },
	{ id: 'teo-platform-7', lat: 19.694879, lon: - 98.845832, as: 'teo-platform', far: 900, reach: 0, heading: 105.5, size: [ 28, 28 ], clear: [ - 16, - 16, 16, 16 ], bare: [ - 18, - 18, 18, 18 ], summit: true },
	{ id: 'teo-platform-8', lat: 19.691044, lon: - 98.846949, as: 'teo-platform', far: 900, reach: 0, heading: 105.5, size: [ 28, 28 ], clear: [ - 16, - 16, 16, 16 ], bare: [ - 18, - 18, 18, 18 ], summit: true },
	{ id: 'teo-platform-9', lat: 19.689822, lon: - 98.847311, as: 'teo-platform', far: 900, reach: 0, heading: 105.5, size: [ 28, 28 ], clear: [ - 16, - 16, 16, 16 ], bare: [ - 18, - 18, 18, 18 ], summit: true },
	{ id: 'teo-platform-10', lat: 19.688601, lon: - 98.847664, as: 'teo-platform', far: 900, reach: 0, heading: 105.5, size: [ 28, 28 ], clear: [ - 16, - 16, 16, 16 ], bare: [ - 18, - 18, 18, 18 ], summit: true },
	{ id: 'teo-platform-11', lat: 19.697005, lon: - 98.844258, as: 'teo-platform', far: 900, reach: 0, heading: 285.5, size: [ 28, 28 ], clear: [ - 16, - 16, 16, 16 ], bare: [ - 18, - 18, 18, 18 ], summit: true },
	{ id: 'teo-platform-12', lat: 19.695865, lon: - 98.844592, as: 'teo-platform', far: 900, reach: 0, heading: 285.5, size: [ 28, 28 ], clear: [ - 16, - 16, 16, 16 ], bare: [ - 18, - 18, 18, 18 ], summit: true },
	{ id: 'teo-platform-13', lat: 19.694653, lon: - 98.844945, as: 'teo-platform', far: 900, reach: 0, heading: 285.5, size: [ 28, 28 ], clear: [ - 16, - 16, 16, 16 ], bare: [ - 18, - 18, 18, 18 ], summit: true },
	{ id: 'teo-platform-14', lat: 19.690817, lon: - 98.846071, as: 'teo-platform', far: 900, reach: 0, heading: 285.5, size: [ 28, 28 ], clear: [ - 16, - 16, 16, 16 ], bare: [ - 18, - 18, 18, 18 ], summit: true },
	{ id: 'teo-platform-15', lat: 19.689596, lon: - 98.846424, as: 'teo-platform', far: 900, reach: 0, heading: 285.5, size: [ 28, 28 ], clear: [ - 16, - 16, 16, 16 ], bare: [ - 18, - 18, 18, 18 ], summit: true },
	{ id: 'teo-platform-16', lat: 19.688375, lon: - 98.846786, as: 'teo-platform', far: 900, reach: 0, heading: 285.5, size: [ 28, 28 ], clear: [ - 16, - 16, 16, 16 ], bare: [ - 18, - 18, 18, 18 ], summit: true },
	{ id: 'tikal-temples', lat: 17.2223, lon: - 89.6235, far: 1200, reach: 60, heading: 90, size: [ 360, 400 ], clear: [ [ - 110, - 110, 170, 190 ], [ - 305, 0, - 235, 70 ], [ - 160, 220, - 90, 300 ], [ - 60, 250, 10, 320 ] ], bare: [ [ - 130, - 110, 130, 100 ], [ - 310, - 5, - 230, 75 ], [ - 70, 225, 20, 325 ] ], flat: [ [ - 105, - 100, 120, 105 ], [ - 305, 0, - 235, 70 ], [ - 60, 250, 10, 325 ], [ 80, 112, 150, 140 ], [ - 145, 236, - 95, 285 ] ], stand: [ - 8, 48, 46, 27 ] },
	{ id: 'golden-temple', lat: 31.61998, lon: 74.8765, far: 900, reach: 160, heading: 124.4, size: [ 270, 220 ], clear: [ - 146, - 118, 118, 112 ], yard: [ - 146, - 118, 118, 112 ], flat: [ - 148, - 118, 118, 112 ], low: [ 190, 11 ], summit: true, stand: [ - 34, 82, 0, 0 ] },
	{ id: 'ahu-tongariki', lat: - 27.125791, lon: - 109.276981, far: 900, reach: 40, heading: 90, size: [ 70, 100 ], clear: [ - 35, - 55, 35, 55 ], bare: [ - 90, - 90, 60, 80 ], summit: true, flat: [ - 34, - 60, 34, 60 ], stand: [ - 60, - 40, 0, 0 ] },
	{ id: 'abu-simbel', lat: 22.336891, lon: 31.62545, far: 1500, reach: 70, heading: 90, size: [ 200, 330 ], clear: [ - 170, - 240, 210, 100 ], summit: true, bare: [ - 165, - 240, 120, 100 ], flat: [ - 165, - 235, 100, 95 ], works: [ [ - 20, - 20, 38, 62 ], [ 0, - 70, 48, - 20 ], [ 18, - 125, 62, - 70 ], [ 38, - 205, 96, - 125 ] ], stand: [ 60, 17, 0, 0 ] },
	{ id: 'digital-orca', lat: 49.289817, lon: - 123.116714, far: 300, reach: 6, heading: 90, size: [ 8, 3 ], clear: [ 0, 0, 0.1, 0.1 ], flat: [ - 5, - 4, 5, 4 ], summit: true, bare: [ - 6, - 4, 6, 12 ], stand: [ 0, 40, 0, 0 ] },
	{ id: 'olympic-cauldron', lat: 49.289364, lon: - 123.117664, far: 500, reach: 9, heading: 90, size: [ 15, 15 ], clear: [ - 12, - 85, 60, - 4 ], summit: true, bare: [ - 9, - 9, 9, 16 ], stand: [ 0, 55, 0, 0 ] },
	{ id: 'english-bay-inukshuk', lat: 49.284308, lon: - 123.14373, far: 300, reach: 4, heading: 135, size: [ 6, 5 ], clear: [ 0, 0, 0.1, 0.1 ], summit: true, bare: [ - 4, - 4, 4, 10 ], stand: [ 0, 40, 0, 0 ] },
	{ id: 'laughing-men', lat: 49.287592, lon: - 123.14194, far: 300, reach: 9, heading: 135, size: [ 17, 9 ], clear: [ 0, 0, 0.1, 0.1 ], flat: [ - 10, - 7, 10, 7 ], summit: true, bare: [ - 9, - 7, 9, 16 ], stand: [ 0, 40, 0, 0 ] },
	{ id: 'peace-arch', lat: 49.002091, lon: - 122.756532, far: 900, reach: 12, heading: 90, size: [ 14, 6 ], bare: [ - 14, - 30, 14, 30 ], stand: [ 0, 80, 0, 0 ], open: 8 },
	{ id: 'hatley-castle', lat: 48.434491, lon: - 123.472707, far: 700, reach: 36, heading: 73, size: [ 60, 16 ], clear: [ - 34, - 20, 33, 17 ], summit: true, bare: [ - 38, - 48, 38, 40 ], stand: [ - 2, - 52, 0, 0 ], open: 12 },
	{ id: 'totem-poles', lat: 49.299255, lon: - 123.120800, far: 600, reach: 3, heading: 180, size: [ 20, 14 ], clear: [ 0, 0, 0.1, 0.1 ], summit: true, bare: [ - 6, - 8, 18, 42 ], stand: [ 0, 45, 0, 0 ] },
	{ id: 'totem-poles-north', lat: 49.299328, lon: - 123.120800, far: 600, reach: 3, heading: 180, size: [ 14, 14 ], clear: [ 0, 0, 0.1, 0.1 ], summit: true, bare: [ - 10, - 8, 4, 42 ], stand: [ 0, 45, 0, 0 ] },
	{ id: 'yelton-pole', lat: 49.299092, lon: - 123.121255, far: 600, reach: 3, heading: 180, size: [ 3, 3 ], clear: [ 0, 0, 0.1, 0.1 ], summit: true, bare: [ - 6, - 5, 6, 12 ], stand: [ 0, 45, 0, 0 ] },
	{ id: 'girl-in-a-wetsuit', lat: 49.30261, lon: - 123.125931, far: 250, reach: 3, heading: 90, size: [ 6, 5 ], clear: [ 0, 0, 0.1, 0.1 ], bare: [ - 4, - 4, 4, 10 ], floats: true, stand: [ 0, 40, 0, 0 ] },
	{ id: 'nine-oclock-gun', lat: 49.298042, lon: - 123.117541, far: 250, reach: 4, heading: 180, size: [ 5, 5 ], clear: [ - 5, - 5, 5, 5 ], bare: [ - 4, - 4, 4, 12 ], stand: [ 0, 40, 0, 0 ] },
	{ id: 'bird-him', lat: 49.271392, lon: - 123.106221, far: 400, reach: 3, heading: 125, size: [ 3, 8 ], clear: [ 0, 0, 0.1, 0.1 ], bare: [ - 4, - 6, 4, 9 ], works: [ [ - 9, - 9, 9, 9 ] ], stand: [ 0, 40, 0, 0 ] },
	{ id: 'bird-her', lat: 49.271401, lon: - 123.106483, far: 400, reach: 3, heading: 330, size: [ 3, 8 ], clear: [ 0, 0, 0.1, 0.1 ], bare: [ - 4, - 6, 4, 9 ], works: [ [ - 9, - 9, 9, 9 ] ], stand: [ 0, 40, 0, 0 ] },
	{ id: 'atomium', lat: 50.894941, lon: 4.341547, far: 2500, reach: 55, heading: 90, size: [ 90, 90 ], clear: [ - 85, - 85, 85, 85 ], bare: [ - 52, - 52, 52, 60 ], stand: [ 0, 150, 0, 0 ], open: 20 },
	{ id: 'angel-of-the-north', lat: 54.914118, lon: - 1.589523, far: 1500, reach: 30, heading: 90, size: [ 56, 6 ], clear: [ 0, 0, 0.1, 0.1 ], bare: [ - 30, - 12, 30, 50 ], stand: [ 0, 75, 0, 0 ], open: 12 },
	{ id: 'petra-treasury', lat: 30.322085, lon: 35.451536, far: 700, reach: 45, heading: 0, size: [ 76, 70 ], clear: [ - 40, - 36, 40, 45 ], summit: true, works: [ [ - 18, - 2, 18, 46 ] ], bare: [ - 40, - 36, 40, 60 ], flat: [ - 45, - 45, 45, 60 ], stand: [ 0, 55, 0, 0 ] },
	{ id: 'mount-rushmore', lat: 43.878939, lon: - 103.458943, far: 2500, reach: 70, heading: 10, size: [ 120, 90 ], clear: [ - 65, - 55, 65, 40 ], summit: true, bare: [ - 62, - 55, 60, 40 ], flat: [ - 75, - 70, 75, 110 ], stand: [ 0, 130, 0, 0 ], open: 20 },
	{ id: 'ogopogo', lat: 49.886518, lon: - 119.499003, far: 250, reach: 6, heading: 90, size: [ 10, 5 ], clear: [ 0, 0, 0.1, 0.1 ], summit: true, flat: [ - 6, - 2.5, 6, 2.5 ], bare: [ - 10, - 14, 10, 14 ], stand: [ 0, 40, 0, 0 ] },
	{ id: 'kelowna-sails', lat: 49.886319, lon: - 119.499365, far: 400, reach: 7, heading: 90, size: [ 10, 10 ], clear: [ 0, 0, 0.1, 0.1 ], bare: [ - 6, - 6, 6, 14 ], stand: [ 0, 40, 0, 0 ] },
	{ id: 'houston-fly-rod', lat: 54.400027, lon: - 126.649707, far: 500, reach: 10, heading: 90, size: [ 18, 4 ], clear: [ 0, 0, 0.1, 0.1 ], bare: [ - 10, - 4, 12, 16 ], stand: [ 0, 40, 0, 0 ] },
	// (Seen from the open corner of its platform where pilgrims gather; the halls round it are low.)
	{ id: 'shwedagon', lat: 16.79834, lon: 96.14965, far: 2500, reach: 64, heading: 90, size: [ 128, 128 ], clear: [ - 78, - 86, 64, 64 ], yard: [ - 105, - 112, 74, 82 ], flat: true, low: [ 180, 7 ], summit: true, stand: [ - 62, - 95, 0, 0 ], open: 24 },
	// (The height map wears its cliff down to a slope: the ground is let down in front of it, and the model brings its own rock.)
	{ id: 'tigers-nest', lat: 27.49195, lon: 89.36341, far: 3000, reach: 70, heading: 195, size: [ 110, 100 ], clear: [ - 78, - 60, 34, 40 ], bare: [ - 82, - 64, 40, 34 ], flat: [ - 34, - 24, 24, 34, - 27 ], summit: true, stand: [ - 4, 126, 0, 0 ], open: 24 },
	{ id: 'borobudur', lat: - 7.607977, lon: 110.20385, far: 1500, reach: 40, heading: 90, size: [ 120, 120 ], clear: [ - 66, - 66, 66, 66 ], bare: [ - 135, - 120, 120, 120 ], flat: [ - 66, - 66, 66, 66, - 9 ], stand: [ - 100, 6, 0, 0 ] },
	{ id: 'himeji-castle', lat: 34.839328, lon: 134.69402, far: 1800, reach: 90, heading: 95.3, size: [ 130, 150 ], clear: [ - 110, - 90, 100, 110 ], bare: [ [ - 40, - 34, 36, 16 ], [ - 64, 12, 34, 66 ] ], flat: [ - 38, - 31, 22, 14, - 0.3 ], summit: true, stand: [ - 40, 190, - 5, 0 ], open: 20 },
	{ id: 'britannia-mill', lat: 49.622669, lon: - 123.203746, far: 1800, reach: 60, heading: 139.1, size: [ 90, 100 ], clear: [ - 44, - 52, 46, 47 ], bare: [ [ - 54, - 54, 48, 50 ], [ 32, - 88, 46, - 50 ] ], summit: true, stand: [ - 170, - 60, - 10, 5 ], open: 34 },
	{ id: 'kinsol-trestle', lat: 48.66872, lon: - 123.69404, far: 1500, reach: 20, heading: 90, size: [ 60, 180 ], clear: [ 0, 0, 0.1, 0.1 ], bare: [ [ - 30, - 90, 40, 90 ] ], stand: [ - 2, - 115, 0, 0 ] },
	{ id: 'angkor-wat', lat: 13.412452, lon: 103.86694, far: 2400, reach: 40, heading: 90, size: [ 1400, 820 ], clear: [ [ - 135, - 100, 100, 100 ], [ - 240, - 30, - 135, 30 ], [ - 600, - 130, - 530, 130 ], [ - 30, - 430, 30, - 390 ], [ - 30, 390, 30, 430 ], [ 460, - 40, 520, 40 ] ], bare: [ [ - 910, - 65, - 122, 65 ], [ - 122, - 135, 130, 135 ] ], flat: [ [ - 135, - 100, 100, 100, - 1 ], [ - 620, - 20, - 135, 20 ], [ - 290, - 62, - 180, 62 ], [ - 575, - 130, - 545, 130 ], [ - 565, - 412, - 556, 412 ], [ 474, - 412, 482, 412 ], [ - 560, - 408, 480, - 400 ], [ - 560, 400, 480, 408 ] ], stand: [ - 230, 3, - 4, 0 ], open: 14 },
	{ id: 'chichen-itza', lat: 20.683, lon: - 88.5686, far: 1800, reach: 40, heading: 90, size: [ 600, 800 ], clear: [ [ - 41, - 37, 34, 40 ], [ 125, - 45, 182, 12 ], [ 45, - 54, 285, 134 ], [ - 207, - 265, - 96, - 88 ], [ - 192, - 221, - 112, - 128 ], [ - 268, 367, - 176, 468 ], [ - 249, 158, - 211, 196 ], [ - 100, - 178, - 60, - 122 ], [ - 83, - 124, - 68, - 108 ], [ 18, - 124, 42, - 98 ], [ - 318, 494, - 244, 568 ], [ - 164, - 250, - 100, - 226 ], [ - 202, - 104, - 160, - 79 ], [ 132, - 115, 180, - 53 ], [ 128, - 50, 190, 20 ] ], bare: [ [ - 50, - 50, 50, 50 ], [ 110, - 62, 260, 140 ], [ - 215, - 270, - 90, - 75 ], [ - 285, 360, - 175, 480 ] ], flat: [ [ - 45, - 45, 45, 45 ], [ 45, - 54, 285, 134 ], [ - 207, - 265, - 96, - 88 ], [ - 268, 367, - 176, 468 ], [ - 255, 155, - 208, 200 ], [ - 100, - 178, - 60, - 108 ], [ 15, - 126, 45, - 95 ], [ - 318, 494, - 244, 568 ] ], stand: [ - 10, - 130, - 4, 0 ], open: 14 },
	{ id: 'eye-of-the-wind', lat: 49.387497, lon: - 123.074036, far: 7000, reach: 12, heading: 90, size: [ 80, 80 ], clear: [ - 7, - 7, 7, 7 ], stand: [ 90, 90, 0, 0 ], open: 8 },
	{ id: 'coal-floatplanes', lat: 49.29085, lon: - 123.11735, afloat: true, floats: true, far: 2000, reach: 1, heading: 9.8, size: [ 200, 180 ], clear: [ - 62, - 62, - 38, - 46 ], stand: [ - 131, 36, - 7, - 6 ], open: 4 },
	{ id: 'coal-fuel', lat: 49.289901, lon: - 123.118, afloat: true, floats: true, far: 1500, reach: 1, heading: 90, size: [ 60, 40 ], clear: [ 0, 0, 0.1, 0.1 ], stand: [ 30, - 520, - 20, - 520 ], open: 4 },
	{ id: 'canada-place-ship', lat: 49.289701, lon: - 123.110275, afloat: true, floats: true, far: 3000, reach: 1, heading: 62, size: [ 260, 40 ], clear: [ 0, 0, 0.1, 0.1 ], stand: [ 190, - 200, 0, 0 ], open: 4 },
	// The Cinque Terre (models: scripts/blender/europe_liguria.py): Manarola on its rock seen across the harbour, Vernazza on its headland, its church by the water.
	{ id: 'manarola', afloat: true, lat: 44.10629, lon: 9.72754, far: 1200, reach: 80, heading: 0, size: [ 150, 130 ], clear: [ - 65, - 55, 85, 63 ], lift: [ [ - 50, - 37, 6, 14, 28 ], [ - 30, - 27, 9, 20, 30.5 ], [ - 15, - 17, 9, 18, 31 ], [ - 26, 3, 11, 22, 31 ], [ - 5, 3, 8, 18, 30.5 ], [ - 5, 30, 10, 20, 31.5 ], [ - 10, 50, 10, 22, 34.5 ], [ 7, - 33, 5, 13, 19 ], [ 7, - 15, 6, 14, 24 ], [ 12, 2, 6, 14, 26 ], [ 43, - 41, 8, 12, 9.2 ], [ 123, - 120, 8, 18, 19 ], [ 121, - 141, 7, 16, 17 ], [ 123, - 95, 8, 18, 20 ], [ 118, - 77, 8, 16, 19 ] ], sink: [ [ 38, - 15, 7, 16, 13 ], [ 43, 5, 8, 18, 18.5 ], [ 48, 25, 8, 20, 24.5 ], [ 52, 50, 8, 20, 31 ], [ 12, - 130, 16, 20, - 2 ], [ - 10, - 114, 14, 18, - 2 ], [ - 30, - 98, 12, 16, - 2 ] ], stand: [ 123, - 120, - 6, - 14 ], open: 24 },
	{ id: 'vernazza', afloat: true, lat: 44.134725, lon: 9.682399, far: 1200, reach: 80, heading: 0, size: [ 150, 170 ], clear: [ - 57, - 76, 72, 82 ], lift: [ [ - 30, - 35, 10, 20, 36 ], [ - 19, - 8, 6, 14, 28 ], [ - 30, 20, 10, 18, 25.5 ], [ - 30, 45, 10, 18, 23.5 ], [ - 33, 66, 10, 18, 22.5 ], [ - 8, - 30, 5, 11, 22 ], [ - 10, - 49, 6, 12, 20 ], [ - 13, 30, 6, 12, 15 ], [ 154, 2, 13, 22, 16 ], [ 38, - 65, 6, 9, 1.7 ], [ 52, - 71, 6, 9, 1.7 ], [ 66, - 77, 6, 9, 1.7 ], [ 82, - 84, 6, 9, 1.7 ] ], sink: [ [ 23, - 25, 7, 16, 2.6 ], [ 27, 5, 10, 18, 3.2 ], [ 13, 30, 6, 14, 5.8 ], [ 7, 50, 6, 14, 8.8 ], [ 1, 70, 8, 16, 12 ], [ 45, 25, 10, 20, 4.5 ], [ 55, 40, 8, 18, 8.5 ], [ 33, 52, 8, 18, 8 ], [ 154, 2, 13, 22, 16 ] ], also: [ [ 112, 2, 144, 34 ] ], stand: [ 153, 0, - 10, - 22 ], open: 24 },
	{ id: 'santa-margherita-vernazza', afloat: true, lat: 44.135454, lon: 9.6826, far: 1200, reach: 20, heading: 0, size: [ 40, 24 ], clear: [ - 18, - 12, 27, 14 ], sink: [ [ 0, 0, 14, 24, 4.6 ], [ 17, 5, 8, 14, 4.6 ] ], stand: [ - 16, - 91, 0, 0 ], open: 16 },
	// Lake Bled. The height map has the island flat and the castle's crag a gentle hill: both put back.
	{ id: 'bled-island', afloat: true, lat: 46.362461, lon: 14.090157, far: 3200, reach: 60, heading: 0, size: [ 130, 50 ], clear: [ - 76, - 31, 23, 16 ], also: [ [ - 87, - 16, - 79, - 8 ], [ 3, - 41, 22, - 30 ] ], lift: [ [ 0, 0, 22, 40, 14.3 ], [ - 25, - 6, 18, 38, 14.3 ], [ - 45, - 11, 14, 32, 14 ], [ - 58, - 12, 8, 28, 13.6 ] ], stand: [ - 294, 240, - 30, 0 ], open: 14 },
	{ id: 'bled-castle', lat: 46.369959, lon: 14.100584, far: 3200, reach: 40, heading: 0, size: [ 96, 60 ], clear: [ - 56, - 50, 1, 40 ], bare: [ - 104, - 62, 14, 60 ], summit: 0, lift: [ [ - 22, - 4, 46, 104, 118 ] ], sink: [ [ - 90, - 30, 14, 36, 42 ], [ - 88, - 4, 14, 36, 40 ], [ - 84, 18, 12, 32, 50 ] ], stand: [ - 105, 528, - 30, 0 ], open: 14 },
	{ id: 'st-martin-bled', lat: 46.370481, lon: 14.104403, far: 2400, reach: 20, heading: 350.3, size: [ 42, 28 ], clear: [ - 13.5, - 21, 13.5, 22 ], stand: [ - 70, - 40, 0, 0 ], open: 12 },
	// Český Krumlov (models: scripts/blender/europe_krumlov.py): the castle on its rock over the Vltava (the height map has next to nothing of it, so the hill is put back), and two churches.
	{ id: 'hradek-krumlov', lat: 48.812417, lon: 14.315806, far: 1400, reach: 60, heading: 0, afloat: true, size: [ 62, 100 ], clear: [ - 22, - 70, 32, 14 ],
		lift: [ [ - 8, 4, 14, 26, 22.5 ], [ 22, - 8, 12, 26, 22.5 ], [ 30, - 40, 10, 24, 23 ], [ 35, - 62, 8, 22, 26 ], [ 45, 30, 30, 52, 22 ], [ 20, 40, 18, 34, 20 ], [ 85, 20, 16, 34, 20 ], [ 75, 55, 20, 40, 18 ], [ 58, - 35, 14, 30, 26 ] ], stand: [ - 48, - 240, - 8, 6 ], open: 18 },
	{ id: 'horni-hrad-krumlov', lat: 48.812741, lon: 14.313896, far: 1400, reach: 90, heading: 0, afloat: true, size: [ 80, 176 ], clear: [ - 26, - 40, 42, 62 ],
		lift: [ [ - 3, - 30, 14, 26, 42 ], [ 6, 0, 14, 30, 42 ], [ 16, 25, 14, 30, 42 ], [ 24, 48, 14, 30, 42 ], [ - 31, - 122, 22, 36, 44 ], [ - 18, - 106, 14, 34, 44 ] ], stand: [ - 165, - 120, - 20, - 95 ], open: 18 },
	{ id: 'svaty-jost-krumlov', lat: 48.811897, lon: 14.316279, far: 600, reach: 16, heading: 0, size: [ 24, 28 ], clear: [ - 10, - 10, 10, 10 ], stand: [ - 30, - 60, 0, 0 ], open: 12 },
	{ id: 'svaty-vit-krumlov', lat: 48.810152, lon: 14.316125, far: 1200, reach: 28, heading: 0, size: [ 24, 56 ], clear: [ - 14, - 24, 14, 24 ], stand: [ - 112, 20, 0, 0 ], open: 18 },
	// Nuremberg (models: scripts/blender/europe_nuremberg.py, europe_nuremberg_churches.py): the castle over the town, the square at its foot with Dürer's house, the great market with its fountain, the old houses over the Pegnitz, the two big churches.
	{ id: 'sinwellturm', lat: 49.457782, lon: 11.076563, far: 3200, reach: 40, heading: 0, size: [ 28, 50 ], clear: [ - 9, - 9, 9, 9 ], also: [ [ 3, - 38, 14, - 21 ] ], summit: 0.5, stand: [ 114, 87, 0, 0 ], open: 14 },
	{ id: 'kaiserburg-nurnberg', lat: 49.4577, lon: 11.0758, far: 3200, reach: 70, heading: 0, size: [ 54, 72 ], clear: [ - 8, - 68, 54, 4 ], summit: 0.5,
		lift: [ [ 14, - 4, 16, 27, 34 ], [ 16, - 30, 15, 26, 34 ], [ 34, - 48, 17, 30, 34 ], [ 26, 12, 24, 44, 34 ], [ 17, 28, 18, 38, 34 ], [ 9, 55, 14, 34, 34 ] ], stand: [ - 2, 40.5, 6, - 8 ], open: 8 },
	{ id: 'kaiserstallung-nurnberg', lat: 49.458258, lon: 11.077817, far: 2800, reach: 55, heading: 65.4, size: [ 74, 40 ], clear: [ - 38, - 32, 37, 12 ], stand: [ - 62, - 106, - 14, - 12 ], open: 16 },
	{ id: 'duerer-haus', lat: 49.457180, lon: 11.073867, far: 900, reach: 16, heading: 352.4, size: [ 13, 24 ], clear: [ - 7, - 17, 7, 8 ], stand: [ 20, 50, 1, 0 ], open: 8 },
	{ id: 'tiergaertnertor', lat: 49.457540, lon: 11.074194, far: 2400, reach: 30, heading: 144, size: [ 22, 60 ], clear: [ - 9, - 32, 14, 20 ], stand: [ 88, - 18, 0, 0 ], open: 8 },
	{ id: 'heilig-geist-spital', lat: 49.452837, lon: 11.079096, far: 1400, reach: 34, heading: 257, afloat: true, size: [ 54, 40 ], clear: [ - 54, - 21, 2, 21 ], stand: [ 87.8, 1.8, 0, 0 ], open: 16 },
	{ id: 'weinstadel', lat: 49.4535, lon: 11.0732, far: 1400, reach: 50, heading: 0, afloat: true, size: [ 96, 24 ], clear: [ - 34, - 12, 64, 18 ], stand: [ - 26, - 57, 2, 4 ], open: 14 },
	{ id: 'frauenkirche-nurnberg', lat: 49.4540, lon: 11.0781, far: 2400, reach: 34, heading: 260, size: [ 48, 28 ], clear: [ - 33, - 10, 17, 19 ], stand: [ 75, 4, 0, 4 ], open: 12 },
	{ id: 'schoener-brunnen', lat: 49.454233, lon: 11.07704, far: 1400, reach: 9, heading: 100, size: [ 12, 12 ], clear: [ - 7, - 7, 7, 7 ], stand: [ 44, 14, 0, 0 ], open: 8 },
	{ id: 'st-lorenz', lat: 49.450997, lon: 11.078655, far: 3600, reach: 56, heading: 265.5, size: [ 94, 40 ], clear: [ - 50, - 22, 48, 22 ], stand: [ 215, 17, 0, - 2 ], open: 12 },
	{ id: 'st-sebald', lat: 49.455273, lon: 11.076439, far: 3600, reach: 52, heading: 267.6, size: [ 84, 40 ], clear: [ - 45, - 20, 44, 20 ], stand: [ 194, 31, 0, 0 ], open: 12 },
	// Trier (models: scripts/blender/europe_trier.py): the Roman north gate, the cathedral and Our Lady's side by side, Constantine's hall with the Electors' pink palace, and the market with its two show houses and fountain.
	{ id: 'porta-nigra', lat: 49.759645, lon: 6.644023, far: 2800, reach: 30, heading: 33, size: [ 22, 44 ], clear: [ - 11, - 21, 13, 25 ], stand: [ 46, 21, 0, 2 ], open: 14 },
	{ id: 'trierer-dom', lat: 49.756203, lon: 6.64358, far: 3600, reach: 60, heading: 107.5, size: [ 110, 54 ], clear: [ - 46, - 27, 64, 27 ], stand: [ - 84, - 9, - 30, 2 ], open: 16 },
	{ id: 'liebfrauenkirche-trier', lat: 49.755821, lon: 6.643125, far: 2400, reach: 30, heading: 107.5, size: [ 52, 42 ], clear: [ - 22, - 19, 31, 22 ], stand: [ - 82, 18, 0, 0 ], open: 14 },
	{ id: 'konstantin-basilika', lat: 49.753514, lon: 6.64343, far: 3200, reach: 45, heading: 17, size: [ 76, 36 ], clear: [ - 37, - 18, 41, 18 ], stand: [ 30, - 80, - 4, 0 ], open: 16 },
	{ id: 'kurfuerstliches-palais', lat: 49.753075, lon: 6.643746, far: 2400, reach: 60, heading: 17, size: [ 84, 84 ], clear: [ - 16, - 40, 70, 44 ], stand: [ - 80, 0, - 8, - 12 ], open: 20 },
	{ id: 'steipe', lat: 49.756814, lon: 6.64091, far: 700, reach: 14, heading: 30, size: [ 13, 19 ], clear: [ - 7, - 13, 7, 6 ], stand: [ - 40, - 12, 0, - 3 ], open: 8 },
	{ id: 'petrusbrunnen', lat: 49.756625, lon: 6.641342, far: 600, reach: 6, heading: 30, size: [ 8, 8 ], clear: [ - 4, - 4, 4, 4 ], stand: [ - 22, 10, 0, 0 ], open: 6 },
	// Meteora: the monasteries on their pillars of rock over Kalambaka, and a stand of bare pillars between them.
	{ id: 'great-meteoron', lat: 39.72636, lon: 21.6266, far: 3200, reach: 40, heading: 90, size: [ 60, 40 ], clear: [ - 36, - 24, 32, 26 ], stand: [ 100, - 37, 0, 0 ], open: 24 },
	{ id: 'varlaam-meteora', lat: 39.7251, lon: 21.63, far: 3200, reach: 34, heading: 90, size: [ 44, 30 ], clear: [ - 30, - 16, 30, 20 ], stand: [ 8, - 135, 0, 0 ], open: 24 },
	{ id: 'roussanou-meteora', lat: 39.72155, lon: 21.632, far: 3200, reach: 26, heading: 90, size: [ 30, 24 ], clear: [ - 20, - 14, 30, 18 ], stand: [ 128, - 82, 0, 0 ], open: 20 },
	{ id: 'holy-trinity-meteora', lat: 39.7133, lon: 21.6358, far: 3200, reach: 30, heading: 90, size: [ 34, 26 ], clear: [ - 24, - 14, 20, 16 ], stand: [ 190, 55, 0, 0 ], open: 20 },
	{ id: 'st-stephen-meteora', lat: 39.70932, lon: 21.63861, far: 3200, reach: 36, heading: 90, size: [ 50, 30 ], clear: [ - 36, - 18, 30, 18 ], stand: [ 0, - 145, 0, 0 ], open: 24 },
	{ id: 'spires-meteora', lat: 39.7184, lon: 21.6326, far: 3200, reach: 30, heading: 90, size: [ 70, 36 ], clear: [ - 40, - 30, 40, 22 ], stand: [ 62, - 128, 0, 0 ], open: 20 },
	// New Westminster's quay: the tin soldier facing the river, and the sternwheeler at her berth.
	{ id: 'newwest-soldier', lat: 49.200312, lon: - 122.910618, reach: 4, heading: 200, size: [ 4, 4 ], clear: [ - 3, - 3, 3, 3 ], stand: [ 24, 6, 0, 0 ], open: 6 },
	{ id: 'newwest-samson', lat: 49.19957, lon: - 122.91176, reach: 18, heading: 331, afloat: true, size: [ 36, 10 ], clear: [ - 19, - 5, 17, 5 ] },
	// White Rock's waterfront: the pier's arches and bents along its mapped walk, the rock, and the old station.
	{ id: 'whiterock-pier', lat: 49.018803, lon: - 122.805701, reach: 8, heading: 180, afloat: true, size: [ 400, 5 ], clear: [ - 2, - 2, 2, 2 ], stand: [ - 206, 0, 0, 0 ] },
	{ id: 'whiterock-sign', lat: 49.020557, lon: - 122.805701, reach: 3, heading: 180, afloat: true, size: [ 1, 5 ], clear: [ - 1, - 2, 1, 2 ] },
	{ id: 'whiterock-rock', lat: 49.019894, lon: - 122.80249, reach: 8, heading: 100, size: [ 7, 7 ], clear: [ - 4, - 4, 4, 4 ] },
	{ id: 'whiterock-station', lat: 49.021706, lon: - 122.807434, flat: true, reach: 30, heading: 114, size: [ 46, 12 ], clear: [ - 24, - 7, 24, 9 ] },
	// Burnaby Mountain: SFU's Academic Quadrangle, on the open map's own corners.
	{ id: 'sfu-quadrangle', lat: 49.278927, lon: - 122.916537, flat: true, reach: 95, heading: 90, size: [ 162, 162 ], clear: [ - 45, - 45, 45, 45 ], stand: [ 20, 38, - 20, - 40 ] },
	// Surrey City Centre: the library, City Hall and Central City's tower, on their mapped corners.
	{ id: 'surrey-library', lat: 49.190655, lon: - 122.849395, flat: [ - 30, - 42, 30, 43 ], reach: 50, heading: 90, size: [ 58, 84 ], clear: [ - 20, - 34, 48, 46 ], stand: [ - 55, 25, 0, 0 ] },
	{ id: 'surrey-hall', lat: 49.19124, lon: - 122.849282, flat: [ - 60, - 32, 60, 32 ], reach: 66, heading: 90, size: [ 120, 62 ], clear: [ - 50, - 26, 56, 32 ], yard: [ [ - 38, 4, 62, 50 ], [ 18, 50, 62, 104 ] ] },
	// (All of Central City: the tower, its hall and offices, and the galleria, each a mapped building of its own; the mall round them stays the map's.)
	{ id: 'surrey-tower', lat: 49.187827, lon: - 122.849676, flat: [ - 40, - 50, 40, 60 ], reach: 130, far: 500, heading: 90, size: [ 170, 250 ], clear: [ [ - 34, - 16, - 18, 0 ], [ 10, - 32, 68, 50 ], [ 36, 98, 66, 132 ], [ - 6, - 8, 9, 6 ] ] },
	// The container docks (scripts/blender/portstacks.py, portkit.py): their stacks, cranes and ships stand where Canada's lidar found them. Each lies along its own quay.
	{ id: 'vanterm', lat: 49.288, lon: - 123.0715, far: 1400, reach: 60, heading: 107.8, size: [ 700, 420 ], clear: [ 0, 0, 0, 0 ], foot: [ - 120, 85 ], works: [ [ - 500, - 45, 150, 90 ], [ - 402, 90, 120, 152 ], [ - 345, 150, 20, 235 ], [ - 330, 235, - 130, 302 ] ], stand: [ - 60, 78, - 230, - 20 ],
		parts: [ [ 'port-crane', - 273, - 24, - 90 ], [ 'port-crane', - 230, - 24, - 90 ], [ 'port-crane', - 145, - 24, - 90 ], [ 'port-crane-up', - 472, - 24, - 90 ], [ 'port-crane-up', - 442, - 24, - 90 ], [ 'port-crane-up', 93, - 24, - 90 ], [ 'port-ship-pale', - 222, - 58, 0, 0 ], [ 'port-yard-crane', - 363, 36, 0 ], [ 'port-yard-crane', - 363, 69, 0 ], [ 'port-yard-crane', - 352, 69, 0 ], [ 'port-yard-crane', - 349, 100, 0 ], [ 'port-yard-crane', - 334, 100, 0 ], [ 'port-yard-crane', - 317, 100, 0 ], [ 'port-yard-crane', - 349, 131, 0 ], [ 'port-yard-crane', - 335, 169, 0 ], [ 'port-yard-crane', - 320, 169, 0 ], [ 'port-yard-crane', - 326, 202, 0 ], [ 'port-yard-crane', - 274, 234, 0 ], [ 'port-yard-crane', - 113, 37, 0 ], [ 'port-yard-crane', - 40, 37, 0 ], [ 'port-yard-crane', - 8, 68, 0 ], [ 'port-yard-crane', - 33, 131, 0 ], [ 'port-yard-crane', - 161, 169, 0 ], [ 'port-yard-crane', - 18, 169, 0 ], [ 'port-yard-crane', - 34, 202, 0 ], [ 'port-yard-crane', 33, 170, 0 ] ] },
	{ id: 'centerm', lat: 49.2885, lon: - 123.0935, far: 1400, reach: 60, heading: 113, size: [ 940, 480 ], clear: [ 0, 0, 0, 0 ], foot: [ - 30, 90 ], works: [ [ - 500, 0, 235, 238 ], [ 235, - 80, 400, 200 ] ], stand: [ 20, 84, - 150, 20 ],
		parts: [ [ 'port-crane', - 183, 23, - 90 ], [ 'port-crane', - 78, 23, - 90 ], [ 'port-crane-up', - 398, 23, - 90 ], [ 'port-crane-up', - 365, 23, - 90 ], [ 'port-crane-up', - 331, 23, - 90 ], [ 'port-crane-up', 86, 23, - 90 ], [ 'port-crane-up', 113, 23, - 90 ], [ 'port-ship-black', - 87, - 15, 0, 0 ], [ 'port-yard-crane', - 437, 68, 0 ], [ 'port-yard-crane', - 7, 68, 0 ], [ 'port-yard-crane', 165, 68, 0 ], [ 'port-yard-crane', - 430, 105, 0 ], [ 'port-yard-crane', 112, 105, 0 ], [ 'port-yard-crane', - 395, 145, 0 ], [ 'port-yard-crane', - 375, 145, 0 ], [ 'port-yard-crane', - 172, 145, 0 ], [ 'port-yard-crane', - 390, 180, 0 ], [ 'port-yard-crane', - 242, 180, 0 ], [ 'port-yard-crane', 177, 180, 0 ], [ 'port-yard-crane', 216, 180, 0 ], [ 'port-yard-crane', - 365, 215, 0 ], [ 'port-yard-crane', - 17, 215, 0 ], [ 'port-yard-crane', - 1, 215, 0 ], [ 'port-yard-crane', - 46, 245, 0 ], [ 'port-yard-crane', 202, 107, 90 ], [ 'port-yard-crane', - 420, 142, 90 ] ] },
	{ id: 'deltaport', lat: 49.0215, lon: - 123.1590, reach: 60, far: 2500, heading: 121.6, size: [ 1300, 1100 ], clear: [ 0, 0, 0, 0 ], works: [ [ - 620, - 80, - 125, 300 ], [ 40, - 480, 590, 335 ], [ 495, - 760, 590, - 480 ], [ - 600, 335, 480, 780 ] ], flat: [ [ - 620, - 100, 577, 335 ], [ 40, - 480, 577, - 100 ], [ 460, - 762, 577, - 480 ] ], level: 4.2, wharf: [ [ 470, - 764, 578, 335 ] ], stand: [ 505, - 50, 570, - 260 ],
		parts: [ [ 'port-yard-crane', - 387, 213, 0 ], [ 'port-yard-crane', - 272, 213, 0 ], [ 'port-yard-crane', - 488, 246, 0 ], [ 'port-yard-crane', - 313, 246, 0 ], [ 'port-yard-crane', - 252, 246, 0 ], [ 'port-yard-crane', - 355, 278, 0 ] ] },
	{ id: 'deltaport-east', lat: 49.021501, lon: - 123.1590, reach: 9, far: 2500, heading: 121.6, size: [ 1300, 1500 ], clear: [ 0, 0, 0, 0 ], flat: [ 480, - 60, 560, 20 ], level: 4.2,
		parts: [ [ 'port-crane-white', 556, - 740, 0 ], [ 'port-crane-white', 556, - 664, 0 ], [ 'port-crane-white', 556, - 576, 0 ], [ 'port-crane-white', 556, - 528, 0 ], [ 'port-crane-white-up', 556, - 305, 0 ], [ 'port-crane-white', 556, - 208, 0 ], [ 'port-crane-white-up', 556, 18, 0 ], [ 'port-crane-white', 556, 102, 0 ], [ 'port-crane-white', 556, 195, 0 ], [ 'port-crane-white-up', 556, - 702, 0 ], [ 'port-ship-black', 598, - 580, - 90, 0 ], [ 'port-ship-pale', 597, - 203, - 90, 0 ], [ 'port-ship-black', 598, 142, - 90, 0 ], [ 'port-yard-crane', 50, - 420, 0 ], [ 'port-yard-crane', 115, - 420, 0 ], [ 'port-yard-crane', 180, - 453, 0 ], [ 'port-yard-crane', 298, - 453, 0 ], [ 'port-yard-crane', 346, - 453, 0 ], [ 'port-yard-crane', 398, - 453, 0 ], [ 'port-yard-crane', 345, - 420, 0 ], [ 'port-yard-crane', 288, - 387, 0 ], [ 'port-yard-crane', 485, - 353, 0 ], [ 'port-yard-crane', 52, - 320, 0 ], [ 'port-yard-crane', 57, - 288, 0 ], [ 'port-yard-crane', 72, - 288, 0 ], [ 'port-yard-crane', 130, - 16, 0 ], [ 'port-yard-crane', 347, - 16, 0 ], [ 'port-yard-crane', 347, 17, 0 ], [ 'port-yard-crane', 143, 48, 0 ], [ 'port-yard-crane', 465, 50, 0 ], [ 'port-yard-crane', 61, 82, 0 ], [ 'port-yard-crane', 56, 115, 0 ], [ 'port-yard-crane', 152, 148, 0 ], [ 'port-yard-crane', 310, 181, 0 ], [ 'port-yard-crane', 56, 215, 0 ] ] },
	// Roberts Bank's coal (scripts/blender/coalport.py): the yard with its heaps and machines; the surge tower, the jetty and both berths, with a ship at each.
	{ id: 'deltaport-bulk', lat: 49.012627, lon: - 123.16056, afloat: true, floats: true, reach: 9, far: 2500, heading: 121.6, size: [ 900, 1100 ], clear: [ 0, 0, 0, 0 ],
		parts: [ [ 'port-collier', 178, - 352, 90, 0 ], [ 'port-collier-red', - 217, 442, - 13.1, 0 ] ] },
	{ id: 'fraser', lat: 49.182, lon: - 122.915, far: 1100, reach: 60, heading: 24.5, size: [ 1000, 500 ], clear: [ 0, 0, 0, 0 ], works: [ [ 300, 90, 770, 370 ], [ 430, - 135, 980, 0 ], [ 540, 0, 760, 90 ] ], flat: [ [ 300, 90, 770, 360 ], [ 440, - 125, 970, 90 ] ], level: 4.2, stand: [ 500, - 45, 590, - 130 ],
		parts: [ [ 'port-crane', 638, - 114, - 90 ], [ 'port-crane', 548, - 114, - 90 ], [ 'port-crane-up', 488, - 114, - 90 ], [ 'port-crane-up', 944, - 114, - 90 ], [ 'port-ship-pale', 612, - 147, 0, 0 ] ] },
	{ id: 'deltaport-coal', lat: 49.017216, lon: - 123.163818, reach: 60, far: 2500, heading: 121.6, size: [ 1060, 480 ], clear: [ - 236, 194, - 179, 228 ], works: [ [ - 600, - 240, 545, 275 ] ], flat: [ - 560, - 245, 535, 245 ], level: 4, stand: [ - 60, - 215, - 20, - 60 ] },
	// Tsawwassen (scripts/blender/bcferries.py): the big car ferries at their berths, and the queue waiting in the lanes.
	// Tsawwassen (scripts/blender/tsawwassen.py, bcships.py): the terminal's walkways, halls, fenders and breakwater, and the big car ferries at their berths, where the lidar found them.
	{ id: 'tsawwassen-berths', lat: 49.0068, lon: - 123.1315, afloat: true, floats: true, far: 900, reach: 240, heading: 90, size: [ 600, 420 ], clear: [ - 130, - 60, 110, 110 ], works: [ [ - 130, - 110, 210, 110 ] ], grit: [ [ - 90, 60, 45, 255 ] ], flat: [ - 130, - 120, 215, 75 ], level: 5.2, lift: [ [ - 60, - 84, 5, 9, 4.6 ], [ - 52, - 91, 4, 9, 3.4 ], [ - 43, - 99, 3, 9, 1 ] ], stand: [ 60, - 70, - 60, 40 ],
		ramps: { own: [ [ - 200, - 95, 118, 260 ], [ 118, 20, 220, 210 ] ], off: [ [ 33, 31 ], [ - 125, - 15 ], [ - 67, 32 ], [ - 13, 82 ] ], wide: 8, lines: [ [ - 59, - 85, 10.1, - 74, - 69, 11.7, - 45, - 41, 12.5, - 21, - 19, 13.2, 34, 32, 13.1, 40, 37, 12.9 ], [ - 74, - 69, 11.7, - 98, - 45, 12.2, - 120, - 21, 10.3, - 125, - 15, 10 ], [ - 21, - 19, 13.2, - 38, - 1, 13.2, - 56, 18, 11.8, - 67, 32, 11.5 ], [ 34, 32, 13.1, 22, 45, 13.4, 16, 52, 13.2, 5, 64, 11.4, - 13, 82, 9 ], [ 40, 37, 12.9, 60, 32, 11.6, 97, 31, 8.4 ], [ 43, 10, 6, 26, - 6, 8.6, 3, - 28, 11.8, - 5, - 31, 12, - 21, - 19, 13.2 ], [ 5, - 38, 5.6, 0, - 30, 5.6, 39, 12, 5.6 ] ] } },
	{ id: 'ferry-spirit', lat: 49.0062964, lon: - 123.1340609, afloat: true, floats: true, far: 1500, reach: 1, heading: 42.3, size: [ 168, 34 ], clear: [ 0, 0, 0, 0 ], open: 4 },
	{ id: 'ferry-queen', lat: 49.0060985, lon: - 123.1329242, afloat: true, floats: true, far: 1500, reach: 1, heading: 34.8, size: [ 142, 26 ], clear: [ 0, 0, 0, 0 ], open: 4 },
	{ id: 'ferry-coastal', lat: 49.005532, lon: - 123.1324038, afloat: true, floats: true, far: 1500, reach: 1, heading: 37.4, size: [ 162, 30 ], clear: [ 0, 0, 0, 0 ], open: 4 },
	{ id: 'ferry-salish', lat: 49.005784, lon: - 123.128953, afloat: true, floats: true, far: 900, reach: 1, heading: 0, size: [ 108, 26 ], clear: [ 0, 0, 0, 0 ], open: 4 },
	{ id: 'tsawwassen-queue', lat: 49.006801, lon: - 123.1315, reach: 9, heading: 90, size: [ 700, 700 ], clear: [ 0, 0, 0, 0 ], flat: [ - 20, - 480, 360, - 115 ], level: 5.2 },
	// Prince Rupert (scripts/blender/rupert.py, portkit.py): the ferry's ramp, its gallery and dolphins; the container dock along its quay, cranes where the open map has them.
	{ id: 'rupert-berth', lat: 54.297806, lon: - 130.354085, afloat: true, floats: true, far: 1200, reach: 90, heading: 336, size: [ 460, 140 ], clear: [ 0, 0, 0, 0 ], stand: [ - 150, 75, - 60, 5 ],
		parts: [ [ 'ferry-northern', 81.2, 0, 0, 0 ] ],
		ramps: { split: [ - 183, 36.4 ], own: [ [ - 184.5, - 14, 6, 38 ], [ - 40, - 6, 146, 26 ], [ - 290, - 43, - 222, - 33 ] ], piers: true, gone: [ [ 140.6, 21 ] ], wide: 9, lines: [ [ - 183, 36.4, 8.2, - 94.2, 5.1, 7.6, - 33.5, 1.5, 6.4, 0, 0, 4.6 ], [ - 288, - 39.5, 6.6, - 273, - 37, 6.2, - 224, - 35, 5.8 ] ] } },
	{ id: 'rupert-hall', lat: 54.295953, lon: - 130.351699, far: 900, reach: 24, heading: 108.3, size: [ 34, 22 ], clear: [ - 16, - 9.5, 16, 9.5 ], flat: [ - 17, - 10, 18, 13 ], stand: [ - 8, 44, 0, 0 ] },
	{ id: 'rupert-dock', lat: 54.286505, lon: - 130.36075, far: 2200, reach: 60, heading: 4.5, size: [ 820, 260 ], clear: [ 0, 0, 0, 0 ], works: [ [ - 402, 0, 398, 262 ] ], flat: [ - 400, 1, 397, 205 ], level: 8, foot: [ 0, 60 ], stand: [ 60, 52, - 60, 0 ],
		parts: [ [ 'port-crane-blue', 341, 17, - 90 ], [ 'port-crane-blue', 211, 17, - 90 ], [ 'port-crane-blue', 164, 17, - 90 ], [ 'port-crane-blue', - 17, 17, - 90 ], [ 'port-crane-blue', - 78, 17, - 90 ], [ 'port-crane-blue', - 140, 17, - 90 ], [ 'port-crane-blue', - 194, 17, - 90 ], [ 'port-crane-blue', - 247, 17, - 90 ], [ 'port-ship-blue', - 120, - 21, 0, 0 ], [ 'port-ship-pale', 250, - 21, 0, 0 ] ] },
	// St John's, Newfoundland (scripts/blender/jellybean.py): the painted wooden rows on Gower, Victoria, Bond and Prescott Streets, each house on its own plot.
	{ id: 'st-johns-rows', lat: 47.56669, lon: - 52.70715, summit: true, far: 900, reach: 90, heading: 40.5, size: [ 200, 170 ], clear: [ - 92, - 18, 57, - 6 ], also: [ [ 7, 9, 54, 21 ], [ 86, 8, 101, 22 ], [ 0, - 66, 16, - 20 ], [ - 33, - 65, - 12, - 24 ], [ 8, 15, 30, 88 ], [ 15, - 73, 79, - 58 ], [ 44, - 48, 58, - 19 ], [ 42, 24, 57, 48 ], [ 72, 8, 83, 58 ] ], yard: [ [ - 90, - 9, 100, - 4 ], [ 8, 4, 100, 12 ], [ - 16, - 68, - 6, - 9 ], [ 2, - 66, 9, - 16 ], [ 5, 10, 14, 88 ] ], bare: [ [ - 95, - 12, 110, 13 ], [ - 20, - 80, 14, 95 ], [ 10, - 84, 85, - 60 ], [ 54, - 50, 80, 60 ] ], stand: [ - 48, 0, 0, 0 ] },
	// Bergen's Bryggen (scripts/blender/bryggen.py): the wharf's seventeen painted gables, the wooden lanes and warehouses behind, the hotel's brick gables.
	{ id: 'bryggen', lat: 60.3975, lon: 5.3238, foot: [ 0, - 48 ], far: 1500, reach: 90, heading: 315, size: [ 180, 130 ], clear: [ - 63, - 57, 92, 35 ], also: [ [ - 63, 30, 30, 62 ] ], flat: [ - 62, - 60, 90, 7 ], yard: [ - 110, - 93, 140, - 56 ], bare: [ - 66, - 60, 94, 36 ], stand: [ 5, - 72, - 5, - 30 ] },
	// The Battery: its little houses up the rock at the harbour's mouth, sheds on stages at its edge.
	{ id: 'st-johns-battery', lat: 47.5681, lon: - 52.6890, summit: true, foot: [ 60, 30 ], far: 1500, reach: 60, heading: 0, size: [ 260, 330 ], clear: [ - 75, - 135, 145, 140 ], bare: [ - 90, - 140, 150, 145 ], stand: [ 60, - 128, 20, 0 ] },
	// Cabot Tower on Signal Hill, over the harbour's mouth (scripts/blender/cabot.py).
	{ id: 'cabot-tower', lat: 47.570114, lon: - 52.682053, summit: true, far: 1800, reach: 14, heading: 12.7, size: [ 28, 28 ], clear: [ - 9, - 7, 7, 8 ], flat: [ - 9, - 7, 7, 8 ], bare: [ - 16, - 14, 16, 18 ], stand: [ 36, 22, 0, 0 ], open: 30 },
	// St John's courthouse on its steep hill, and two supply ships at the harbour's quays (scripts/blender/courthouse.py, supplyship.py).
	{ id: 'st-johns-courthouse', lat: 47.5646156, lon: - 52.7072337, foot: [ 15, 0 ], far: 1500, reach: 24, heading: 121.6, size: [ 34, 34 ], clear: [ - 17, - 16, 15, 15 ], bare: [ - 18, - 17, 34, 17 ], stand: [ 52, 10, 0, 0 ], open: 40 },
	{ id: 'supply-ship', lat: 47.567764, lon: - 52.701243, afloat: true, floats: true, far: 1500, reach: 1, heading: 40.5, size: [ 80, 20 ], clear: [ 0, 0, 0.1, 0.1 ], yard: [ - 90, - 84, 92, - 9 ], stand: [ 0, - 60, 0, 0 ], open: 4 },
	{ id: 'supply-ship-2', as: 'supply-ship', lat: 47.5686495, lon: - 52.6999232, afloat: true, floats: true, far: 1500, reach: 1, heading: 53.4, size: [ 80, 20 ], clear: [ 0, 0, 0.1, 0.1 ], yard: [ - 62, - 90, 58, - 9 ], stand: [ 0, - 60, 0, 0 ], open: 4 },
	// Valparaiso's old clock building, the thin end of the bank streets' wedge (scripts/blender/turri.py).
	{ id: 'valparaiso-clock', lat: - 33.040594, lon: - 71.626329, foot: [ 9, 0 ], far: 2200, reach: 50, heading: 129.3, size: [ 60, 30 ], clear: [ - 48, - 3, - 1, 13 ], flat: [ - 52, - 6, 6, 17 ], bare: [ - 52, - 5, 7, 16 ], stand: [ 60, 6, 0, 0 ], open: 50 },
	// Halifax's Town Clock under Citadel Hill, facing down Carmichael Street to the harbour (scripts/blender/townclock.py).
	{ id: 'halifax-town-clock', lat: 44.647456, lon: - 63.577621, foot: [ 7, 0 ], far: 1500, reach: 12, heading: 68.6, size: [ 14, 16 ], clear: [ - 6, - 8, 6, 8 ], bare: [ - 9, - 12, 34, 12 ], stand: [ 60, 8, 0, 0 ], open: 40 },
	// St Paul's church on the Grand Parade (scripts/blender/stpauls.py).
	{ id: 'halifax-st-pauls', lat: 44.6474524, lon: - 63.5745864, foot: [ 19, 0 ], far: 1500, reach: 24, heading: 341, size: [ 46, 34 ], clear: [ - 26, - 16, 18, 16 ], bare: [ - 28, - 17, 34, 17 ], stand: [ 52, 6, 0, 0 ], open: 40 },
	// West Vancouver (scripts/blender/westvan.py): Point Atkinson's lighthouse, and Horseshoe Bay's ferries and marina.
	{ id: 'point-atkinson', lat: 49.330385, lon: - 123.264589, summit: true, far: 900, reach: 24, heading: 90, size: [ 124, 180 ], clear: [ - 8, - 8, 24, 8 ], bare: [ - 58, - 12, 40, 92 ], flat: [ - 6, - 7, 7, 5 ] },
	// Horseshoe Bay (scripts/blender/horseshoe.py, bcships.py): the terminal's deck, halls, ramps' frames and fenders, and the two ferries the lidar found in.
	{ id: 'horseshoe-berths', lat: 49.3760, lon: - 123.2730, afloat: true, floats: true, marina: true, far: 900, reach: 200, heading: 90, size: [ 440, 520 ], clear: [ [ 68, - 6, 130, 64 ], [ 143, 0, 160, 42 ], [ 24, 196, 68, 246 ], [ 108, 156, 121, 170 ] ], stand: [ 20, 140, 60, 60 ],
		ramps: { own: [ [ 40, - 60, 165, 172 ], [ 40, 56, 82, 205 ] ], dug: true, wide: 5, lines: [ [ 67, 29, 10.8, 66, 52, 12.4, 66, 63, 12.7, 67, 81, 12.6, 76, 92, 12.7, 81, 102, 12.7, 84, 122, 12.3, 87, 143, 10.5, 90, 163, 9.3 ], [ 101, 4, 10.6, 100, 23, 11.3, 98, 42, 12.3, 97, 52, 12.8, 90, 70, 12.7, 83, 89, 12.6, 81, 102, 12.7 ], [ 143, - 30, 9.6, 135, 2, 11.4, 130, 32, 12.6, 122, 48, 12.6, 126, 76, 13, 131, 105, 13.4, 129, 132, 14.2, 121, 164, 15.7 ], [ 98, 69, 12.9, 102, 105, 13.4, 108, 132, 14.2, 121, 164, 15.7 ], [ 98, 69, 12.9, 109, 60, 12.8, 118, 51, 12.65 ], [ 107, 61, 12.8, 97, 52, 12.8 ] ] } },
	{ id: 'ferry-coastal-2', as: 'ferry-coastal', lat: 49.376431, lon: - 123.272145, afloat: true, floats: true, far: 900, reach: 1, heading: 0, size: [ 160, 30 ], clear: [ 0, 0, 0, 0 ], open: 4 },
	{ id: 'ferry-cowichan', lat: 49.376629, lon: - 123.271544, afloat: true, floats: true, far: 900, reach: 1, heading: 3.4, size: [ 140, 28 ], clear: [ 0, 0, 0, 0 ], open: 4 },
	// The North Shore's port: the sulphur terminal with a ship at its berth (scripts/blender/sulphur.py), and the shipyard's gantry (northshore.py).
	{ id: 'vancouver-sulphur', lat: 49.3115, lon: - 123.1130, far: 1500, reach: 60, heading: 90, size: [ 480, 640 ], clear: [ [ - 445, - 160, - 335, 100 ], [ - 215, 95, - 95, 325 ], [ - 300, 90, - 262, 185 ] ], foot: [ - 300, 60 ], flat: [ - 196, 108, - 119, 292 ], evened: true, level: 3.6, works: [ [ - 215, 95, - 95, 325 ], [ - 300, 90, - 215, 300 ], [ - 432, - 155, - 335, 80 ] ], stand: [ - 215, 60, - 145, 230 ],
		parts: [ [ 'port-bulker', - 416, 239, - 151, 0 ] ] },
	// Its west half (scripts/blender/wharves.py): the great steep sheds, the blue shiploader and the travelling one, the grain tanks, the long blue warehouse.
	{ id: 'vancouver-wharves', lat: 49.3130, lon: - 123.1238, far: 1800, reach: 90, heading: 118, size: [ 560, 330 ], clear: [ [ - 125, - 215, 240, 116 ], [ 285, - 95, 325, - 45 ] ], foot: [ 90, 60 ], works: [ [ - 125, - 190, 340, 130 ] ], stand: [ 60, - 30, 40, 130 ],
		parts: [ [ 'port-bulker', - 97, 153.5, - 178, 0 ] ] },
	// Second Narrows (scripts/blender/grain.py, narrows.py): the grain elevator and its berth, the road bridge, and the railway's with the span that lifts (rail-bridges.js has its rails).
	{ id: 'vancouver-grain', lat: 49.291409, lon: - 123.030685, far: 1800, reach: 90, heading: 50.5, size: [ 520, 460 ], clear: [ [ - 270, - 5, 285, 112 ], [ - 270, - 200, - 20, - 70 ], [ - 70, - 95, - 20, 5 ] ], flat: [ - 262, 14, 268, 104 ], evened: true, level: 3, works: [ [ - 265, 0, 275, 110 ] ], stand: [ - 235, - 20, - 120, - 90 ],
		parts: [ [ 'port-bulker', - 128.6, - 153, - 158.7, 0 ] ] },
	// Port Moody's old power station (scripts/blender/thermal.py): six boilers in their steel frames and the hall behind them, on the shore.
	{ id: 'vancouver-thermal', lat: 49.29898, lon: - 122.89025, far: 900, reach: 150, heading: 49.9, size: [ 284, 170 ], clear: [ - 168, - 73, 120, 44 ], foot: [ - 70, 22 ], flat: [ - 168, - 73, 120, 24 ], works: [ [ - 168, - 73, 120, 42 ], [ - 60, 42, 40, 104 ] ], stand: [ - 130, 24, - 30, 4 ] },
	// The old sugar refinery on the south shore (scripts/blender/sugar.py): the brick works on the street, the silos, the raw sugar's shed.
	{ id: 'vancouver-sugar', lat: 49.2844, lon: - 123.0813, far: 1500, reach: 90, heading: 90, size: [ 190, 380 ], clear: [ [ - 100, - 45, 90, 152 ], [ 0, - 145, 48, - 30 ], [ - 36, - 92, 6, - 34 ], [ 40, - 56, 88, 32 ] ], stand: [ - 118, 160, - 60, 90 ], open: 10 },
	// The old shipyard at the foot of Lonsdale (scripts/blender/shipyards.py): its yellow crane, red-roofed shops and steel frame, the restaurant on the point; the white hotel behind.
	{ id: 'lonsdale-shipyards', lat: 49.3100, lon: - 123.0785, far: 1100, reach: 90, heading: 123.2, size: [ 64, 130 ], clear: [ [ - 113, 10, - 94, 81 ], [ - 92, - 3, - 66, 48 ], [ - 92, 86, - 71, 128 ], [ - 43.5, 14, - 33, 56 ], [ - 64, 0, - 47, 52 ] ], foot: [ - 93, 60 ], open: 8 },
	{ id: 'lonsdale-hotel', lat: 49.3100, lon: - 123.0785, far: 1100, reach: 90, heading: 123.2, size: [ 92, 42 ], clear: [ - 106, - 46, - 14, - 5 ], foot: [ - 60, - 8 ], open: 8 },
	// Lower Lonsdale's old blocks up the hill (scripts/blender/lonsdaleold.py), each on its own corner: brick, stucco and clapboard of 1903 to 1912.
	{ id: 'lonsdale-blocks', lat: 49.311745, lon: - 123.07881, far: 1000, reach: 90, heading: 123.2, size: [ 100, 100 ], clear: [ [ 12.5, 8, 42, 31.5 ], [ 19, - 3, 26, 1 ], [ 51, 7, 57, 13 ], [ 108, - 106, 112, - 100 ] ], foot: [ 0, 10 ], open: 8 },
	{ id: 'lonsdale-corners', lat: 49.311745, lon: - 123.07881, far: 1000, reach: 90, heading: 123.2, size: [ 100, 100 ], clear: [ [ - 41, 0, - 25, 11 ], [ - 43, 114, - 37, 118 ], [ - 41, 40, - 21, 66 ] ], foot: [ 0, 10 ], open: 8 },
	{ id: 'second-narrows-bridge', lat: 49.296964, lon: - 123.026324, afloat: true, floats: true, far: 2600, reach: 0, heading: 359.1, size: [ 1196, 28 ], clear: [ 0, 0, 0, 0 ], deck: [ 598, [ [ - 598, 48 ], [ - 420, 56.9 ], [ - 340, 60.6 ], [ - 300, 61.7 ], [ - 250, 62.4 ], [ - 215, 62.2 ], [ - 172, 61.1 ], [ - 120, 58.7 ], [ 598, 22.8 ] ], 15, 1 ], open: 12 },
	{ id: 'second-narrows-rail', lat: 49.295754, lon: - 123.024463, afloat: true, floats: true, far: 2200, reach: 0, heading: 1.56, size: [ 664, 16 ], clear: [ 0, 0, 0, 0 ], open: 12 },
	{ id: 'vancouver-shipyard', lat: 49.311501, lon: - 123.1130, far: 1500, reach: 9, heading: 90, size: [ 1400, 1000 ], clear: [ 600, - 470, 710, - 280 ] },
	// Stanley Park's shore (scripts/blender/stanley.py).
	{ id: 'brockton-lighthouse', lat: 49.300894, lon: - 123.116995, afloat: 0, far: 500, reach: 4, heading: 160, size: [ 6, 6 ], clear: [ - 3, - 3, 3, 3 ] },
	{ id: 'prospect-lighthouse', lat: 49.314003, lon: - 123.141448, afloat: 0, far: 500, reach: 4, heading: 0, size: [ 7, 7 ], clear: [ - 3, - 3, 3, 3 ] },
	{ id: 'siwash-rock', lat: 49.308753, lon: - 123.156019, afloat: 0, far: 900, reach: 9, heading: 60, size: [ 20, 18 ], clear: [ - 6, - 6, 6, 6 ] },
	// Burrard Inlet's shore (scripts/blender/inlet.py): Port Moody, Westridge and Kitsilano.
	{ id: 'moody-pier', lat: 49.2823, lon: - 122.85, afloat: 0, far: 500, reach: 6, heading: 90, size: [ 30, 150 ], clear: [ 0, 0, 0, 0 ] },
	{ id: 'moody-sulphur', lat: 49.284, lon: - 122.864, far: 1100, reach: 20, heading: 90, size: [ 110, 400 ], clear: [ - 75, - 170, 24, 235 ], works: [ [ - 75, - 170, 24, 235 ] ] },
	{ id: 'moody-tanker', as: 'port-tanker-small', lat: 49.289353, lon: - 122.866967, afloat: 0, far: 1100, reach: 40, heading: 141, size: [ 174, 30 ], clear: [ 0, 0, 0, 0 ] },
	{ id: 'westridge-tankers', lat: 49.2905, lon: - 122.955, afloat: 0, far: 1400, reach: 60, heading: 90, size: [ 520, 260 ], clear: [ 0, 0, 0, 0 ], works: [ [ - 210, - 250, 390, - 40 ] ],
		parts: [ [ 'port-tanker', 9.5, - 174.1, 17.1, 0 ], [ 'port-tanker', - 29.4, - 81.5, 17.1, 0 ] ] },
	{ id: 'maritime-museum', lat: 49.277491, lon: - 123.147194, far: 800, reach: 10, heading: 90, size: [ 75, 42 ], clear: [ - 66, - 22, 11, 22 ], stand: [ 10, 45 ] },
	// Buildings like nowhere else (scripts/blender/unique.py).
	{ id: 'chinatown-gate', lat: 49.280675, lon: - 123.10531, far: 500, reach: 3, heading: 195.6, size: [ 23, 7 ], clear: [ 0, 0, 0, 0 ], stand: [ 0, 44 ] },
	{ id: 'richmond-oval', lat: 49.174859, lon: - 123.151722, far: 1200, reach: 20, heading: 90, size: [ 230, 150 ], clear: [ - 108, - 55, 116, 92 ], stand: [ 0, 120 ] },
	// Steveston (scripts/blender/steveston.py): the Gulf of Georgia Cannery on its wharf, and the fishing fleet tied along the floats.
	{ id: 'steveston-cannery', fleet: 260, lat: 49.124617, lon: - 123.186789, reach: 40, far: 400, heading: 90, size: [ 75, 100 ], clear: [ - 40, - 68, 39, 33 ], flat: [ - 41, - 69, 42, 32 ] },
	// Kingman, on Route 66: the locomotive in its park, the old powerhouse, and the shield a car drives through.
	{ id: 'kingman-steam', lat: 35.189645, lon: - 114.05798, flat: true, reach: 24, heading: 15, size: [ 46, 8 ], clear: [ - 26, - 6, 24, 6 ], stand: [ - 41, - 26, 0, 0 ], open: 12 },
	{ id: 'kingman-powerhouse', lat: 35.189103, lon: - 114.05893, reach: 30, heading: 102, size: [ 52, 36 ], clear: [ - 28, - 20, 30, 20 ] },
	{ id: 'kingman-shield', lat: 35.188698, lon: - 114.058875, reach: 6, heading: 100, size: [ 10, 9 ], clear: [ - 6, - 6, 6, 6 ], stand: [ - 24, 0, 0, 0 ], open: 8 },
	// Matera: the pale tufa churches of the Sassi, and the unfinished castle above the new town.
	{ id: 'cathedral-matera', lat: 40.666807, lon: 16.611332, far: 1800, reach: 24, heading: 90, size: [ 46, 22 ], clear: [ - 23, - 11.5, 23, 11.5 ], stand: [ - 44, 16, - 10, 0 ], open: 10 },
	{ id: 'san-francesco-matera', lat: 40.665516, lon: 16.609311, far: 1000, reach: 20, heading: 13.5, size: [ 36, 20 ], clear: [ - 19, - 11, 18, 11 ], stand: [ - 48, 0, - 18, 0 ], open: 12 },
	{ id: 'idris-matera', lat: 40.664079, lon: 16.61209, far: 1600, reach: 16, heading: 82, size: [ 13, 12 ], clear: [ - 13, - 12, 18, 12 ], stand: [ - 28, 0, 0, 0 ], open: 16, also: [ [ - 36, - 12, - 13, 12 ] ] },
	{ id: 'caveoso-matera', lat: 40.664343, lon: 16.612696, far: 1200, reach: 18, heading: 107.5, size: [ 18, 16 ], clear: [ - 17, - 9, 17, 14 ], stand: [ - 40, 0, 0, 0 ], open: 14, flat: true, also: [ [ - 36, - 9, - 17, 9 ] ] },
	{ id: 'tramontano-matera', lat: 40.66391, lon: 16.605907, far: 1600, reach: 32, heading: 154.5, size: [ 62, 18 ], clear: [ - 32, - 10, 32, 10 ], stand: [ 0, - 58, 0, 0 ], open: 16 },
	// Kotor and Perast (models: scripts/blender/europe_kotor.py): the cathedral, the Sea Gate in the Rector's palace, the clock tower behind it, the two churches of St Luke's square, Our Lady of Health up the mountain; across the bay the island church and Perast's bell tower.
	{ id: 'cathedral-kotor', lat: 42.424167, lon: 18.771559, far: 1400, reach: 22, heading: 104.5, size: [ 34, 18 ], clear: [ - 18, - 10, 18, 10 ], stand: [ - 42, 12, - 10, 0 ], open: 10 },
	{ id: 'sea-gate-kotor', lat: 42.425044, lon: 18.769635, far: 1200, reach: 34, heading: 341.5, size: [ 64, 12 ], clear: [ - 32, - 6.5, 32, 6.5 ], stand: [ - 20, - 40, - 20, 0 ], open: 8, walls: 34, also: [ [ - 24, - 15, - 13, - 7 ], [ - 7, - 31, 5, - 20 ] ] },
	{ id: 'clock-tower-kotor', lat: 42.424841, lon: 18.770058, far: 700, reach: 6, heading: 76.5, size: [ 6, 6 ], clear: [ - 5, - 3.5, 3.5, 3.5 ], stand: [ - 12, - 2, 0, 0 ], open: 6 },
	{ id: 'st-nicholas-kotor', lat: 42.425794, lon: 18.770882, far: 1000, reach: 18, heading: 333.5, size: [ 15, 12 ], clear: [ - 16, - 9, 16, 9 ], stand: [ - 32, 0, 0, 0 ], open: 10 },
	{ id: 'st-luke-kotor', lat: 42.425487, lon: 18.77121, far: 500, reach: 8, heading: 109, size: [ 7, 7 ], clear: [ - 7, - 4, 7, 4 ], stand: [ - 14, - 3, 0, 0 ], open: 6 },
	{ id: 'remedy-kotor', lat: 42.42427, lon: 18.77326, far: 2400, reach: 12, heading: 22.5, size: [ 18, 6 ], clear: [ - 7, - 3.5, 9.5, 3.5 ], open: 8 },
	{ id: 'rocks-perast', lat: 42.486699, lon: 18.688741, far: 3200, reach: 32, heading: 119, size: [ 60, 24 ], clear: [ - 31, - 13, 29, 12 ], stand: [ 103, - 508, 0, 0 ], afloat: true, open: 24 },
	{ id: 'perast-tower', lat: 42.486276, lon: 18.698554, far: 3200, reach: 8, heading: 60, size: [ 8, 8 ], clear: [ - 5, - 5, 5, 5 ], stand: [ 142, 63, 0, 0 ], open: 10 },
	// Toledo (models: scripts/blender/europe_toledo.py): its two old bridges over the Tagus, the Alcázar, the cathedral and its cloister, the north gate.
	{ id: 'puente-alcantara', lat: 39.860391, lon: - 4.017408, far: 1200, reach: 48, heading: 80.9, size: [ 96, 18 ], clear: [ - 48, - 9, 47, 9 ], deck: [ 45, 14.2, 5, 13.4, 12.8 ], way: 4.6, stand: [ 60, - 60, - 10, 0 ], open: 14 },
	{ id: 'puente-san-martin-toledo', lat: 39.85668, lon: - 4.034095, far: 1200, reach: 78, heading: 43, size: [ 154, 18 ], clear: [ - 81, - 11, 79, 11 ], deck: [ 64, 18, 5, 15.4, 16, 1.7 ], way: 4.6, stand: [ - 70, 75, 30, 0 ], open: 14 },
	{ id: 'alcazar-toledo', lat: 39.857965, lon: - 4.020518, far: 4000, reach: 50, heading: 0, size: [ 102, 84 ], clear: [ - 48, - 42, 57, 43 ], summit: - 1.5, stand: [ - 800, 60, - 40, - 140 ], open: 16 },
	{ id: 'catedral-toledo', lat: 39.8573, lon: - 4.0238, far: 4000, reach: 76, heading: 0, size: [ 118, 146 ], clear: [ - 59, - 58, 62, 90 ], summit: 2, bare: [ - 100, - 106, - 4, - 60 ], yard: [ - 98, - 104, - 6, - 60 ], stand: [ - 80, - 80, - 10, - 45 ], open: 14 },
	{ id: 'puerta-bisagra', lat: 39.862461, lon: - 4.025142, far: 1200, reach: 24, heading: 6.4, size: [ 46, 30 ], clear: [ - 24, - 18, 24, 14 ], walls: 26, stand: [ 74, 16, 12, 0 ], open: 14 },
	{ id: 'alcazaba', lat: 37.177076, lon: - 3.59176, far: 900, reach: 60, heading: 0, size: [ 108, 132 ], clear: [ - 30, - 70, 45, 52 ], also: [ [ 42, 46, 56, 63 ] ], summit: 6, grit: [ [ - 60, 62, 40, 160 ] ], stand: [ - 6, 118, 10, 44 ], open: 30 },
	{ id: 'carlos-v', lat: 37.17676, lon: - 3.589938, far: 500, reach: 50, heading: 280.7, size: [ 70, 72 ], clear: [ - 33, - 33, 33, 42 ], also: [ [ - 87, - 40, - 49, - 13 ] ], flat: [ - 33, - 33, 44, 40, - 5.5 ], summit: 0.1, grit: [ [ 34, - 45, 125, 60 ] ], stand: [ 88, 6, 30, 0 ], open: 30 },
	{ id: 'alhambra', lat: 37.177175, lon: - 3.589682, far: 900, reach: 60, heading: 0, size: [ 96, 260 ], clear: [ - 36, - 90, 55, 62 ], also: [ [ 5, 76, 38, 126 ] ], flat: [ - 9, - 12, 9, 40 ], hollow: [ - 23, - 18, 23, 62, 0 ], summit: 0.1, below: [ 330, - 300, 433, - 160, 4.2 ], stand: [ 437, - 266, 52, 0 ], open: 40 },
	// Nice: Place Massena's red arcades round the chessboard square and its fountain, the Hotel Negresco on the Promenade, the Russian cathedral.
	{ id: 'place-massena', lat: 43.6972, lon: 7.2706, far: 500, reach: 60, heading: 335, size: [ 330, 180 ], clear: [ 42, - 94, 113, - 57 ], also: [ [ 42, - 6, 111, 26 ], [ 124, - 80, 157, - 36 ], [ 124, - 27, 203, 32 ], [ - 127, - 95, - 76, - 43 ], [ - 126, - 28, - 87, 27 ], [ - 101, 12, - 71, 76 ], [ - 86, - 47, - 54, - 15 ] ], flat: [ - 125, - 100, 160, 60 ], summit: 0.1, stand: [ 16, - 37, 90, - 31 ], open: 40 },
	{ id: 'negresco', lat: 43.694711, lon: 7.258017, far: 500, reach: 50, heading: 180, size: [ 90, 72 ], clear: [ - 46, - 40, 46, 40 ], flat: [ - 50, - 45, 60, 45, - 5.5 ], summit: 0.1, stand: [ 34, - 118, 18, - 25 ], open: 40 },
	{ id: 'st-nicholas-nice', lat: 43.703835, lon: 7.253896, far: 400, reach: 30, heading: 239, size: [ 40, 32 ], clear: [ - 20, - 17, 20, 17 ], flat: 12, summit: 0.6, stand: [ 66, - 72, 6, - 3 ], open: 40 },
	// Turin: the Mole and its spire, the castle with the baroque front, the round church over the river from the bridge, the basilica on its hilltop.
	{ id: 'mole', lat: 45.06901, lon: 7.693223, far: 2600, reach: 28, heading: 118, size: [ 48, 56 ], clear: [ - 25, - 28, 23, 28 ], flat: [ - 27, - 30, 27, 30 ], summit: 0.1, stand: [ - 300, - 258, 0, 0 ], open: 14 },
	{ id: 'palazzo-madama', lat: 45.070958, lon: 7.6858, far: 420, reach: 42, heading: 296, size: [ 64, 66 ], clear: [ - 37, - 34, 29, 36 ], flat: [ - 48, - 46, 46, 48 ], summit: 0.1, stand: [ 96, - 34, 20, - 2 ], open: 30 },
	{ id: 'gran-madre', lat: 45.062342, lon: 7.699183, far: 600, reach: 30, heading: 310.3, size: [ 74, 42 ], clear: [ - 30, - 23, 46, 23 ], flat: [ - 30, - 24, 60, 24 ], summit: 0.1, stand: [ 150, 6, 0, 1 ], open: 20 },
	{ id: 'superga', lat: 45.080703, lon: 7.767514, far: 2600, reach: 90, heading: 252.4, size: [ 140, 70 ], clear: [ - 110, - 38, 44, 40 ], flat: [ - 112, - 46, 62, 46 ], summit: 0.1, stand: [ 52, - 170, - 4, 0 ], open: 26 },
	// Bucharest: the Palace of the Parliament from its square, the Athenaeum behind its garden, the Arch of Triumph on its round.
	// (The height map has the palace itself for a hill: its ground is brought down.)
	{ id: 'alexander-nevsky', lat: 42.695802, lon: 23.332931, far: 2200, reach: 50, heading: 281.5, size: [ 72, 54 ], clear: [ - 25, - 28, 47, 28 ], flat: true, summit: 0.1, stand: [ 150, - 1, 0, 0 ], open: 24 },
	{ id: 'vazov-theatre', lat: 42.694206, lon: 23.326513, far: 1600, reach: 50, heading: 309.4, size: [ 98, 48 ], clear: [ - 50, - 24, 46, 24 ], also: [ [ 68, - 26, 82, - 8 ] ], flat: true, summit: 0.1, stand: [ 139, - 1, 0, 0 ], open: 14 },
	// Lyon (scripts/blender/europe_lyon.py): the basilica and the metal tower on their hill, St John's below, the law courts' columns on the Saône, the town hall, the king on Bellecour.
	{ id: 'fourviere', lat: 45.762289, lon: 4.82256, far: 6000, reach: 45, heading: 95.9, size: [ 78, 52 ], clear: [ - 38, - 15, 41, 14 ], also: [ [ - 16, 14, 28, 36 ], [ - 47, - 5, - 41, 3 ], [ - 71, - 18, - 65, - 11 ], [ - 71, 9, - 65, 15 ] ], summit: 0.4, stand: [ 686, - 28, 0, 0 ], open: 14 },
	{ id: 'tour-metallique', lat: 45.763904, lon: 4.822347, far: 7000, reach: 12, heading: 9.5, size: [ 20, 20 ], clear: [ - 11, - 11, 11, 11 ], flat: true, summit: 0.1, stand: [ - 174, - 84, 0, 0 ], open: 8 },
	{ id: 'saint-jean-lyon', lat: 45.76078, lon: 4.8273, far: 2500, reach: 45, heading: 113, size: [ 90, 50 ], clear: [ - 31, - 20, 59, 18 ], also: [ [ 21, - 26, 42, 26 ] ], summit: 0.1, stand: [ 244, - 24, 40, 0 ], open: 40 },
	{ id: 'palais-justice-lyon', lat: 45.761904, lon: 4.827936, far: 1600, reach: 45, heading: 106, size: [ 74, 88 ], clear: [ - 36, - 44, 38, 44 ], summit: 0.1, stand: [ 238, 45, 0, 10 ], open: 34 },
	{ id: 'hotel-de-ville-lyon', lat: 45.7675, lon: 4.8353, far: 1600, reach: 45, heading: 262.7, size: [ 118, 50 ], clear: [ - 42, - 8, 77, 42 ], summit: 0.1, stand: [ 150, 17, 75, 17 ], open: 12 },
	{ id: 'bartholdi-lyon', lat: 45.767633, lon: 4.833445, far: 400, reach: 9, heading: 262.7, size: [ 18, 14 ], clear: [ - 9, - 7, 9, 7 ], flat: true, summit: 0.1, stand: [ 38, - 14, 0, 0 ], open: 12 },
	// Rotterdam. The Erasmus Bridge's bent white mast, the cube houses and the pencil tower beside them, the arched market hall, the White House, St Lawrence's, the Euromast, the shipping line's old head office, the lift bridge, the three glass towers.
	{ id: 'erasmus-bridge', lat: 51.908898, lon: 4.48722, far: 5000, reach: 30, heading: 123, size: [ 60, 40 ], clear: [ - 14, - 36, 14, 36 ], also: [ [ 82, - 42, 116, 42 ], [ 156, - 34, 180, 34 ], [ - 292, - 24, - 270, 24 ] ], stand: [ - 12, - 396, - 20, 0 ], open: 20 },
	{ id: 'cube-houses', lat: 51.920192, lon: 4.490581, far: 700, reach: 60, heading: 117, size: [ 134, 88 ], clear: [ - 76, - 50, 60, 36 ], stand: [ - 20, 66, - 20, 0 ], open: 20 },
	{ id: 'blaaktoren', lat: 51.920546, lon: 4.489517, far: 1800, reach: 18, heading: 117, size: [ 35, 22 ], clear: [ - 17, - 11, 17, 11 ], stand: [ - 130, 30, 0, 0 ], open: 14 },
	{ id: 'markthal', lat: 51.920108, lon: 4.486958, far: 1400, reach: 60, heading: 163, size: [ 72, 120 ], clear: [ - 34, - 58, 34, 58 ], stand: [ - 35, - 138, 0, - 40 ], open: 30 },
	{ id: 'witte-huis', lat: 51.918822, lon: 4.491707, far: 1200, reach: 12, heading: 74.2, size: [ 22, 24 ], clear: [ - 9, - 9, 9, 9 ], stand: [ 94, - 50, 0, 0 ], open: 16 },
	{ id: 'laurenskerk', lat: 51.921564, lon: 4.485445, far: 1800, reach: 45, heading: 254.3, size: [ 100, 56 ], clear: [ - 50, - 28, 45, 26 ], flat: true, stand: [ 157, 33, 36, 0 ], open: 20 },
	{ id: 'euromast', lat: 51.905398, lon: 4.46661, far: 5000, reach: 16, heading: 180, size: [ 30, 30 ], clear: [ - 14, - 14, 14, 14 ], stand: [ 110, - 475, 0, 0 ], open: 24 },
	{ id: 'hotel-new-york', lat: 51.904209, lon: 4.484613, far: 1200, reach: 34, heading: 229, size: [ 60, 44 ], clear: [ - 24, - 26, 37, 17 ], flat: true, stand: [ 84, 56, 24, - 4 ], open: 24 },
	{ id: 'de-hef', lat: 51.913309, lon: 4.498864, far: 2500, reach: 34, heading: 135, size: [ 190, 16 ], clear: [ - 98, - 10, 98, 10 ], stand: [ - 88, 172, 0, 0 ], open: 14 },
	{ id: 'de-rotterdam', lat: 51.906663, lon: 4.488196, far: 5000, reach: 50, heading: 50, size: [ 106, 50 ], clear: [ - 53, - 25, 53, 25 ], stand: [ 280, - 240, 0, 0 ], open: 14 },
	// The Amalfi coast. Positano's church under its tiled dome, the white-domed one up the hill, the round watchtower on the cliff; Amalfi's striped cathedral over its stairs with the tiled bell tower.
	{ id: 'positano-church', lat: 40.628323, lon: 14.486999, far: 3000, reach: 16, heading: 273.2, size: [ 46, 42 ], clear: [ - 25, - 17, 20, 24 ], stand: [ - 150, - 90, 20, 30 ], open: 14 },
	{ id: 'positano-chiesa-nuova', lat: 40.629828, lon: 14.481736, far: 3000, reach: 8, heading: 150, size: [ 20, 18 ], clear: [ - 9, - 9, 10, 11 ], stand: [ - 42, - 31, 0, 0 ], open: 10 },
	{ id: 'torre-trasita', lat: 40.626725, lon: 14.484229, far: 2500, reach: 4, heading: 180, summit: 6, size: [ 12, 12 ], clear: [ - 6, - 6, 6, 6 ], stand: [ - 38, - 122, 0, 0 ], open: 10 },
	{ id: 'amalfi-cathedral', lat: 40.634454, lon: 14.603410, far: 3000, reach: 57, heading: 257.2, size: [ 92, 68 ], clear: [ - 38, - 14, 43, 54 ], also: [ [ 42, - 4, 60, 13 ] ], stand: [ 86, - 14, 30, 8 ], open: 14 },
	// Geneva. The jet of water at the end of its jetty, the cathedral on its hill, the Duke of Brunswick's tomb, the lighthouse, the Russian church, the opera.
	{ id: 'jet-deau', lat: 46.20743, lon: 6.15598, far: 5000, reach: 12, heading: 325.6, size: [ 60, 40 ], clear: [ - 4, - 4, 4, 4 ], stand: [ 408, - 156, 0, 0 ] },
	{ id: 'saint-pierre-geneva', lat: 46.201105, lon: 6.148509, far: 2500, reach: 34, heading: 292.3, size: [ 76, 46 ], clear: [ - 39, - 22, 38, 24 ], flat: true, stand: [ 62, - 10, 0, 0 ], open: 8 },
	{ id: 'brunswick-monument', lat: 46.208458, lon: 6.148962, far: 900, reach: 12, heading: 129, size: [ 30, 26 ], clear: [ - 9, - 12, 16, 12 ], stand: [ 31, 43, 0, 0 ], open: 16 },
	{ id: 'phare-des-paquis', lat: 46.209998, lon: 6.156927, far: 2500, reach: 8, heading: 90, size: [ 18, 18 ], clear: [ - 6, - 6, 6, 6 ], stand: [ - 72, 4, 0, 0 ] },
	{ id: 'russian-church-geneva', lat: 46.198875, lon: 6.153795, far: 1200, reach: 16, heading: 225, size: [ 32, 26 ], clear: [ - 13, - 10, 13, 10 ], flat: true, stand: [ 48, 24, 0, 0 ], open: 6 },
	{ id: 'grand-theatre-geneva', lat: 46.20178, lon: 6.142646, far: 1200, reach: 36, heading: 153.4, size: [ 78, 52 ], clear: [ - 38, - 26, 42, 26 ], flat: true, stand: [ 130, - 20, 38, 0 ], open: 12 },
	// Marseille. The basilica on its rock over the whole town, the striped cathedral by the docks, the fort at the harbour's mouth, and the water palace at the end of its avenue.
	{ id: 'notre-dame-de-la-garde', lat: 43.28397, lon: 5.37125, far: 7000, reach: 46, heading: 313.5, size: [ 86, 68 ], clear: [ - 47, - 37, 41, 33 ], summit: 8, stand: [ 427, 121, 0, 0 ], open: 6 },
	{ id: 'la-major', lat: 43.2997, lon: 5.3650, far: 2500, reach: 84, heading: 192, size: [ 143, 56 ], clear: [ - 84, - 15, 61, 42 ], summit: 0.3, stand: [ 210, 20, 30, 6 ], open: 10 },
	{ id: 'fort-saint-jean', lat: 43.2955, lon: 5.3622, far: 2500, reach: 105, heading: 90, size: [ 175, 199 ], clear: [ - 106, - 102, 71, 99 ], summit: - 9.3, stand: [ 20, 190, 0, 60 ], open: 6 },
	{ id: 'palais-longchamp', lat: 43.30433, lon: 5.39459, far: 1500, reach: 60, heading: 235.4, size: [ 112, 136 ], clear: [ - 7, - 69, 62, 69 ], also: [ [ 60, - 42, 132, 42 ] ], bare: [ - 8, - 42, 126, 42 ], summit: 0.1, stand: [ 134, 0, 0, 0 ], open: 10 },
	{ id: 'louis-xiv-lyon', lat: 45.75775, lon: 4.83216, far: 700, reach: 9, heading: 18, size: [ 16, 13 ], clear: [ - 8, - 6, 8, 6 ], flat: true, summit: 0.1, stand: [ - 13, 43, 0, 0 ], open: 14 },
	// Hallstatt (scripts/blender/europe_hallstatt.py): the needle spire by the lake, the parish church on its ledge, the boat sheds, the market's column.
	{ id: 'christuskirche-hallstatt', lat: 47.562703, lon: 13.649541, far: 900, reach: 18, heading: 343.2, size: [ 26, 19 ], clear: [ - 13, - 9, 14, 11 ], summit: 0.1, stand: [ 63.5, 12.4, 0, - 1 ], open: 10,
		sink: [ [ 36, - 8, 14, 26, 3 ], [ 56, 0, 16, 30, 3 ], [ 78, 2, 11, 24, 3.2 ], [ 98, 10, 10, 24, 3.4 ], [ 118, 17, 10, 24, 3.6 ], [ 138, 24, 10, 24, 3.8 ], [ 156, 32, 10, 24, 4 ], [ 172, 44, 10, 24, 4.2 ], [ 184, 60, 10, 24, 4.4 ], [ 190, 78, 10, 24, 4.6 ], [ 198, 96, 10, 26, 5 ] ] },
	{ id: 'maria-am-berg', lat: 47.563424, lon: 13.648822, far: 900, reach: 26, heading: 9.5, size: [ 34, 34 ], clear: [ - 15, - 17, 13, 16 ], also: [ [ 16, - 20, 28, - 8 ] ], flat: [ - 17, - 18, 30, 20, - 6 ], bare: [ - 18, - 18, 31, 21 ], summit: 0.1, stand: [ 146.6, 63.2, 0, 0 ], open: 8 },
	{ id: 'boathouses-hallstatt', lat: 47.561068, lon: 13.648941, far: 300, reach: 26, heading: 180, size: [ 18, 47 ], clear: [ - 15, - 26, 10, 26 ], bare: [ - 12, - 25, 14, 25 ], stand: [ 8, - 41, 8, 10 ], open: 6 },
	{ id: 'trinity-hallstatt', lat: 47.56238, lon: 13.64926, far: 120, reach: 6, heading: 0, size: [ 9, 9 ], clear: [ 0, 0, 0, 0 ], yard: [ - 5, - 5, 10, 5 ], flat: true, stand: [ - 4, - 19, 0, 0 ], open: 6 },
	// (Colmar: St Martin's under its diamond-patterned roofs, the old customs house on its square, the Pfister house on its corner.)
	{ id: 'st-martin-colmar', lat: 48.077319, lon: 7.358228, far: 3000, reach: 45, heading: 112, size: [ 80, 42 ], clear: [ - 38, - 20, 41, 19 ], summit: 0.1, stand: [ 60, - 54, - 6, 0 ], open: 10 },
	{ id: 'koifhus', lat: 48.075847, lon: 7.35903, far: 900, reach: 28, heading: 123.7, size: [ 34, 44 ], clear: [ - 16.5, - 26.5, 17.5, 15.5 ], summit: 0.1, stand: [ 44, - 16, 5, - 6 ], open: 8 },
	{ id: 'maison-pfister', lat: 48.076739, lon: 7.358147, far: 700, reach: 12, heading: 110, size: [ 10, 13 ], clear: [ - 5, - 6.3, 5, 7 ], summit: 0.1, stand: [ 26, 31, 4, 9 ], open: 6 },
	// (Strasbourg: the cathedral's one spire over its island of half-timbered houses; the four towers of the Ponts Couverts and the lock of arches behind them.)
	{ id: 'strasbourg-cathedral', lat: 48.581873, lon: 7.751022, far: 9000, reach: 62, heading: 240.5, size: [ 122, 72 ], clear: [ - 51.5, - 37, 62, 37 ], flat: true, summit: 0.1, stand: [ 205, 2, 40, 4 ], open: 12 },
	{ id: 'strasbourg-tower', lat: 48.580286, lon: 7.739053, far: 1400, reach: 6, heading: 65.5, size: [ 10, 10 ], clear: [ - 5.5, - 5.5, 5.5, 5.5 ], summit: 0.1, stand: [ - 60, 108, 0, 20 ], open: 14 },
	{ id: 'ponts-couverts-2', as: 'strasbourg-tower', lat: 48.579818, lon: 7.739376, far: 1400, reach: 6, heading: 65, size: [ 10, 10 ], clear: [ - 5.5, - 5.5, 5.5, 5.5 ], summit: 0.5 },
	{ id: 'ponts-couverts-3', as: 'strasbourg-tower', lat: 48.579399, lon: 7.739684, far: 1400, reach: 6, heading: 65, size: [ 10, 10 ], clear: [ - 5.5, - 5.5, 5.5, 5.5 ], summit: 0.1 },
	{ id: 'ponts-couverts-4', as: 'strasbourg-tower', lat: 48.581453, lon: 7.738734, far: 1400, reach: 6, heading: 3, size: [ 10, 10 ], clear: [ - 5.5, - 5.5, 5.5, 5.5 ], summit: 0.1 },
	{ id: 'barrage-vauban', lat: 48.579611, lon: 7.737987, far: 1600, reach: 62, heading: 44.2, size: [ 16, 122 ], clear: [ - 8, - 61, 8, 61 ], summit: 7.5, stand: [ 82, 99, 0, 0 ], open: 14 },
	// Zagreb: St Mark's under its coats of arms, the National Theatre, the cathedral and the golden Virgin before it, the Art Pavilion.
	{ id: 'marko-zagreb', lat: 45.816394, lon: 15.973683, far: 2200, reach: 21, heading: 187.25, size: [ 30, 41 ], clear: [ - 15, - 20.5, 15, 20.5 ], flat: [ - 30, - 28, 50, 30 ], summit: 0.1, stand: [ 84, 4, 0, 1 ], open: 10 },
	{ id: 'hnk-zagreb', lat: 45.809415, lon: 15.970027, far: 2600, reach: 38, heading: 358.25, size: [ 72, 46 ], clear: [ - 36, - 23, 37, 23 ], flat: true, summit: 0.1, stand: [ 104, - 2, 0, 0 ], open: 14 },
	{ id: 'zagreb-cathedral', lat: 45.814490, lon: 15.979876, far: 9000, reach: 42, heading: 282, size: [ 84, 50 ], clear: [ - 43, - 25.5, 43, 25.5 ], flat: true, summit: 0.1, stand: [ 411, - 84, 30, 0 ], open: 12 },
	{ id: 'marian-column-zagreb', lat: 45.814623, lon: 15.978860, far: 900, reach: 10, heading: 282, size: [ 20, 20 ], clear: [ - 10, - 10, 10, 10 ], yard: [ - 12, - 11, 21, 11 ], flat: true, summit: 0.1, stand: [ 40, - 6, 0, 0 ], open: 10 },
	{ id: 'art-pavilion-zagreb', lat: 45.807083, lon: 15.978627, far: 2400, reach: 28, heading: 178.25, size: [ 38, 56 ], clear: [ - 21, - 28, 17, 28 ], flat: true, summit: 0.1, stand: [ 104, 0, 0, 0 ], open: 16 },
	// Bern: the Swiss parliament on its square, the clock tower over the Kramgasse, the minster's openwork spire, the painted fountains down the middle of the old streets.
	{ id: 'york-minster', lat: 53.962340, lon: - 1.082086, far: 1500, reach: 78, heading: 268.25, size: [ 164, 98 ], clear: [ - 82, - 48, 82, 29 ], also: [ [ - 47, 20, - 5, 48 ] ], flat: true, summit: 0.1, stand: [ 190, - 98, 72, - 12 ], open: 16 },
	{ id: 'cliffords-tower', lat: 53.955822, lon: - 1.080006, far: 500, reach: 13, heading: 144.75, size: [ 50, 28 ], clear: [ - 14, - 14, 15, 14 ], summit: 0.1, lift: [ [ 0, 0, 15, 37, 19 ] ], stand: [ 66, 0, 0, 0 ], open: 12 },
	{ id: 'bootham-bar', lat: 53.962720, lon: - 1.085050, far: 300, reach: 6, heading: 310.5, size: [ 12, 13 ], clear: [ - 6, - 6, 6, 6 ], flat: true, summit: 0, stand: [ 44, 3, 0, 0 ], open: 8 },
	{ id: 'micklegate-bar', lat: 53.955861, lon: - 1.090882, far: 320, reach: 6, heading: 214.5, size: [ 11, 13 ], clear: [ - 6, - 6, 6, 6 ], flat: true, summit: 0, stand: [ 50, 4, 0, 0 ], open: 8 },
	// Carcassonne: the whole walled city in one piece (its ground and towers from the map), the count's castle, the basilica.
	{ id: 'carcassonne', walls: 330, lat: 43.2066, lon: 2.3640, far: 1500, reach: 260, heading: 90, size: [ 380, 460 ], clear: [ - 88, - 146, - 44, - 29 ], also: [ [ 153, 13, 170, 26 ], [ - 72, 169, 31, 234 ], [ - 194, 166, - 129, 245 ], [ - 178, 59, - 124, 141 ], [ 30, - 204, 106, - 163 ], [ - 109, - 101, - 90, 14 ], [ 127, - 142, 150, - 57 ], [ 66, 80, 83, 165 ], [ - 55, - 105, - 33, - 22 ], [ 82, - 163, 100, - 129 ], [ - 55, - 192, - 12, - 161 ], [ 96, 0, 112, 40 ], [ 46, 145, 88, 193 ], [ - 100, 178, - 84, 209 ], [ 88, 55, 119, 63 ], [ 9, - 196, 25, - 185 ], [ 115, - 111, 157, - 82 ], [ 120, - 31, 145, - 24 ], [ - 131, 35, - 106, 55 ], [ - 197, 234, - 107, 245 ], [ 41, 162, 43, 164 ], [ - 39, - 152, - 37, - 150 ], [ 83, 69, 85, 71 ], [ - 8, - 171, - 6, - 169 ], [ - 80, 202, - 78, 204 ], [ - 171, 141, - 169, 143 ], [ - 6, - 40, - 4, - 38 ], [ 97, 102, 99, 104 ], [ 129, 2, 131, 4 ], [ 142, - 26, 145, - 10 ], [ - 125, - 110, - 117, - 89 ], [ 54, 143, 58, 146 ] ], summit: - 53, stand: [ 173, 12, 122, - 30 ], open: 8 },
	{ id: 'chateau-comtal', lat: 43.207185, lon: 2.363321, far: 600, reach: 60, heading: 90, size: [ 90, 100 ], clear: [ - 50, - 15, - 20, 27 ], also: [ [ 54, 30, 60, 39 ] ], summit: - 41, bare: [ 12, 0, 58, 49 ], stand: [ 46, 27.5, 8, 16 ], open: 8 },
	{ id: 'saint-nazaire-carcassonne', lat: 43.205251, lon: 2.362951, far: 500, reach: 32, heading: 90, size: [ 60, 52 ], clear: [ - 5, - 4, 5, 6 ], summit: - 49, stand: [ 36, 28, - 10, 2 ], open: 8 },
	// Mostar's Old Bridge with its two towers (its y 0 the river's).
	{ id: 'stari-most', lat: 43.337269, lon: 17.815036, far: 700, reach: 30, heading: 90, size: [ 90, 30 ], clear: [ - 39, - 11, - 16, 12 ], also: [ [ 13, - 0.5, 50, 12 ] ], deck: [ 14.6, 16.9, 4, 13.3, 13.3, 1.2 ], way: 4.4, stand: [ - 20, 66, 1, 2 ], open: 16 },
	{ id: 'koski-mosque', lat: 43.338637, lon: 17.814833, far: 420, reach: 12, heading: 324.5, size: [ 28, 20 ], clear: [ - 9, - 9, 9, 9 ], flat: true, summit: 0.1, stand: [ 44, - 3, 2, - 1 ], open: 10 },
	{ id: 'palais-des-papes', lat: 43.950732, lon: 4.807549, far: 900, reach: 70, heading: 0, size: [ 150, 140 ], clear: [ - 50, - 52, 50, 50 ], bare: [ - 80, - 70, 78, 73 ], summit: - 3.5, stand: [ 100, - 82, - 5, - 48 ], open: 14 },
	{ id: 'notre-dame-des-doms', lat: 43.951551, lon: 4.807649, far: 800, reach: 36, heading: 0, size: [ 40, 92 ], clear: [ - 19, - 39, 23, 44 ], bare: [ - 22, - 44, 26, 58 ], flat: [ 68, - 16, 134, 20 ], summit: - 1, stand: [ 111, - 30, 0, - 25 ], open: 10 },
	{ id: 'pont-saint-benezet', lat: 43.953651, lon: 4.805076, far: 900, reach: 60, heading: 325.24, size: [ 186, 24 ], clear: [ - 84, - 9, - 69, 9 ], also: [ [ 0, - 3, 14, 12 ] ], deck: [ 90.5, 13.6, 2.45, 12, 13.6, 1 ], way: 5, stand: [ 196, - 60, - 20, 10 ], open: 14 },
	{ id: 'ploenlein', lat: 49.37434, lon: 10.180038, far: 500, reach: 26, heading: 0, size: [ 58, 40 ], clear: [ - 13, - 3, 6, 7 ], also: [ [ 5, - 20, 19, - 11 ] ], bare: [ 5, - 8, 40, 9 ], summit: 3.8, stand: [ 40.2, 1.5, 0, - 4 ], open: 8 },
	{ id: 'siebersturm', lat: 49.373954, lon: 10.180259, far: 600, reach: 10, heading: 352, size: [ 10, 10 ], clear: [ - 5, - 5, 5, 5 ], summit: 0.3, stand: [ 52, - 2.2 ], open: 8 },
	{ id: 'kobolzeller-tor', walls: 9, lat: 49.373884, lon: 10.179863, far: 500, reach: 8, heading: 13.2, size: [ 8, 8 ], clear: [ - 4, - 4, 4, 4 ], summit: 0.1, stand: [ 44, - 4 ], open: 8 },
	{ id: 'markusturm', lat: 49.37712, lon: 10.1812, far: 600, reach: 20, heading: 0, size: [ 24, 30 ], clear: [ - 9, - 7, 5, 15 ], summit: 0.1, stand: [ - 4, 54, - 3, 0 ], open: 8 },
	{ id: 'rothenburg-rathaus', lat: 49.37724, lon: 10.178565, far: 900, reach: 40, heading: 353.7, size: [ 60, 62 ], clear: [ - 28, - 25, 28, 22 ], also: [ [ 13, 26, 32, 39 ] ], bare: [ - 38, 14, 16, 50 ], summit: 2.5, asl: true, lift: [ [ - 32, 42, 14, 36, 429.8 ], [ - 62, 32, 10, 40, 427.8 ], [ - 96, 25, 12, 48, 424.8 ], [ - 134, 20, 12, 54, 421.4 ] ], stand: [ - 30, 42, - 2, 8 ], open: 10 },
	{ id: 'st-jakob', lat: 49.377912, lon: 10.177675, far: 900, reach: 46, heading: 80.9, size: [ 90, 34 ], clear: [ - 24, - 10, 24, 10 ], bare: [ - 44, - 17, 46, 18 ], summit: 0.1, stand: [ 98, 22.5, 16, 3 ], open: 10 },
	{ id: 'rodertor', walls: 26, lat: 49.376671, lon: 10.184345, far: 700, reach: 40, heading: 0, size: [ 70, 80 ], clear: [ - 20, 8, 8, 34 ], also: [ [ - 30, 22, - 20, 29 ], [ 14, - 30, 27, - 14 ], [ - 26, - 2, - 19, 6 ] ], bare: [ - 34, - 2, 12, 60 ], summit: 0.1, stand: [ - 37, 53.5, - 4, 0 ], open: 12 },
	{ id: 'weisser-turm', lat: 49.378182, lon: 10.180302, far: 600, reach: 8, heading: 58, size: [ 8, 8 ], clear: [ - 4, - 4, 4, 4 ], summit: 0.1, stand: [ 58, 1 ], open: 8 },
	{ id: 'carmelite-dome', lat: 35.900201, lon: 14.512301, far: 1600, reach: 24, heading: 52.4, size: [ 48, 26 ], clear: [ - 24, - 12.5, 24, 12.5 ], summit: 0.9, below: [ - 108, - 40, - 25, 12.5, 10.5 ], stand: [ - 100, 17.5, 0, 3 ], open: 6 },
	{ id: 'st-pauls-valletta', lat: 35.900697, lon: 14.512012, far: 1600, reach: 26, heading: 53.6, size: [ 56, 34 ], clear: [ - 27, - 17, 25, 17 ], bare: [ - 26, - 17, 50, 17 ], flat: [ - 26, - 17, 50, 17, 2 ], summit: 0.1, stand: [ 290, - 455, - 10, 14 ], open: 4 },
	{ id: 'st-johns-valletta', lat: 35.897709, lon: 14.512628, far: 900, reach: 34, heading: 52.1, size: [ 66, 42 ], clear: [ - 33, - 20, 33, 23 ], bare: [ - 45, - 20, 33, 23 ], flat: [ - 46, - 20, 33, 23 ], summit: 0.1, stand: [ - 70, 5, - 31, 0 ], open: 8 },
	{ id: 'royal-crescent', lat: 51.3868007, lon: - 2.3683818, far: 900, reach: 95, heading: 195.94, size: [ 170, 194 ], clear: [ - 79, - 92, - 4, 93 ], flat: [ - 84, - 100, 8, 100 ], bare: [ - 84, - 96, 16, 96 ], summit: 0.1, stand: [ 0, - 64, - 44, 14 ], open: 10 },
	{ id: 'bath-circus', lat: 51.385944, lon: - 2.364047, far: 700, reach: 60, heading: 0, size: [ 124, 124 ], clear: [ 25, - 51, 56, 34 ], also: [ [ - 58, - 60, 6, 58 ], [ 12, 43, 31, 56 ] ], flat: [ - 64, - 64, 64, 64 ], bare: [ - 64, 26, 64, 64 ], summit: 0.1, stand: [ - 33, 25, 26, 41 ], open: 4 },
	{ id: 'bath-abbey', lat: 51.381417, lon: - 2.358847, far: 1200, reach: 34, heading: 261.5, size: [ 72, 48 ], clear: [ - 36, - 23, 36, 23 ], flat: true, summit: 0.1, stand: [ 92, - 8, 30, - 1 ], open: 14 },
	{ id: 'pulteney-bridge', lat: 51.3830323, lon: - 2.3579204, far: 400, reach: 30, heading: 58.3, size: [ 48, 86 ], clear: [ - 25, - 11, 24, 11 ], deck: [ 23, 7.5, 9.2, 6.3, 6.3 ], stand: [ - 17, 72, 2, 4 ], open: 14 },
	{ id: 'roman-baths', lat: 51.381040, lon: - 2.359718, far: 500, reach: 30, heading: 343.5, size: [ 50, 64 ], clear: [ - 25, - 32, 25, 32 ], flat: true, summit: 0.1, stand: [ 38, - 34, 26, 16 ], open: 10 },
	{ id: 'zuraw-gdansk', lat: 54.350563, lon: 18.657487, far: 700, reach: 15, heading: 111.5, size: [ 22, 32 ], clear: [ - 8, - 16, 9, 16 ], flat: true, summit: 0, stand: [ 70, - 38, 0, 0 ], open: 14 },
	{ id: 'gdansk-town-hall', lat: 54.348906, lon: 18.652733, far: 1100, reach: 21, heading: 118.75, size: [ 42, 38 ], clear: [ - 21, - 18, 21, 19 ], flat: true, summit: 0.1, stand: [ 190, 5, 10, 4 ], open: 14 },
	{ id: 'artus-court', lat: 54.348810, lon: 18.653397, far: 420, reach: 14, heading: 200, size: [ 52, 22 ], clear: [ - 13, - 9, 15, 9.5 ], flat: true, yard: [ 14, - 7, 36, 8 ], summit: 0.1, stand: [ 48, - 32, 8, 0 ], open: 14 },
	{ id: 'st-marys-gdansk', lat: 54.349836, lon: 18.652996, far: 1400, reach: 52, heading: 279.5, size: [ 110, 68 ], clear: [ - 54, - 34, 52, 33 ], flat: true, summit: 0.1, stand: [ 238, 37, 44, 0 ], open: 14 },
	{ id: 'great-armoury', lat: 54.350692, lon: 18.649056, far: 600, reach: 27, heading: 115.75, size: [ 58, 41 ], clear: [ - 29, - 20.5, 30, 20.5 ], flat: true, summit: 0.1, stand: [ 100, 0, 0, 0 ], open: 14 },
	{ id: 'grossmunster', lat: 47.370095, lon: 8.544015, far: 900, reach: 28, heading: 307, size: [ 57, 31 ], clear: [ - 29, - 15, 29, 12.5 ], flat: true, summit: 0.2, stand: [ 128, - 130, 20, - 4 ], open: 18 },
	{ id: 'fraumunster', lat: 47.369715, lon: 8.541204, far: 1100, reach: 31, heading: 91.25, size: [ 62, 31 ], clear: [ - 31, - 15, 31, 15 ], flat: true, summit: 0.2, stand: [ 180, 75, 14, - 4 ], open: 18 },
	{ id: 'st-peter-zurich', lat: 47.371107, lon: 8.540752, far: 900, reach: 22, heading: 79.25, size: [ 45, 29 ], clear: [ - 23, - 14, 23, 15 ], flat: true, summit: 0.2, stand: [ 156, 84, 17, 1 ], open: 12 },
	{ id: 'opernhaus-zurich', lat: 47.364972, lon: 8.546829, far: 520, reach: 34, heading: 334.25, size: [ 67, 37 ], clear: [ - 34, - 19, 34, 19 ], flat: true, summit: 0.1, stand: [ 112, 0, 0, 0 ], open: 16 },
	{ id: 'bundeshaus', lat: 46.946504, lon: 7.444239, far: 3400, reach: 41, heading: 351.3, size: [ 72, 84 ], clear: [ - 37, - 31, 35, 31.5 ], also: [ [ - 12, - 41, 24, - 28 ], [ - 12, 28, 24, 41 ] ], flat: [ - 44, - 36, 90, 36 ], summit: 0.1, stand: [ 165, - 24, 0, 0 ], open: 22 },
	{ id: 'zytglogge', lat: 46.947955, lon: 7.447811, far: 2200, reach: 8, heading: 88.25, size: [ 15, 12 ], clear: [ - 7, - 6, 7.5, 5.6 ], summit: 0.1, stand: [ 84, 0, 0, 0 ], open: 8 },
	{ id: 'bern-minster', lat: 46.947260, lon: 7.451595, far: 9000, reach: 45, heading: 264.5, size: [ 88, 36 ], clear: [ - 45, - 18, 45, 18 ], flat: true, summit: 0.1, stand: [ - 28, - 353, 0, 0 ], open: 22 },
	{ id: 'bern-fountain', lat: 46.947919, lon: 7.448471, far: 420, reach: 4, heading: 88, size: [ 7, 7 ], clear: [ - 3.6, - 3.6, 3.6, 3.6 ], yard: [ - 3.4, - 3.4, 3.4, 3.4 ], summit: 0.05 },
	{ id: 'bern-fountain-2', as: 'bern-fountain', lat: 46.947976, lon: 7.449809, far: 420, reach: 4, heading: 88, size: [ 7, 7 ], clear: [ - 3.6, - 3.6, 3.6, 3.6 ], yard: [ - 3.4, - 3.4, 3.4, 3.4 ], summit: 0.05 },
	{ id: 'bern-fountain-3', as: 'bern-fountain', lat: 46.948281, lon: 7.454061, far: 420, reach: 4, heading: 85, size: [ 7, 7 ], clear: [ - 3.6, - 3.6, 3.6, 3.6 ], yard: [ - 3.4, - 3.4, 3.4, 3.4 ], summit: 0.05 },
	{ id: 'bern-fountain-4', as: 'bern-fountain', lat: 46.948440, lon: 7.452451, far: 420, reach: 4, heading: 175, size: [ 7, 7 ], clear: [ - 3.6, - 3.6, 3.6, 3.6 ], yard: [ - 3.4, - 3.4, 3.4, 3.4 ], summit: 0.05 },
	{ id: 'bern-fountain-5', as: 'bern-fountain', lat: 46.948465, lon: 7.447494, far: 420, reach: 4, heading: 180, size: [ 7, 7 ], clear: [ - 3.6, - 3.6, 3.6, 3.6 ], yard: [ - 3.4, - 3.4, 3.4, 3.4 ], summit: 0.05 },
	{ id: 'bern-fountain-6', as: 'bern-fountain', lat: 46.946785, lon: 7.450893, far: 420, reach: 4, heading: 0, size: [ 7, 7 ], clear: [ - 3.6, - 3.6, 3.6, 3.6 ], yard: [ - 3.4, - 3.4, 3.4, 3.4 ], summit: 0.05 },
	{ id: 'parliament-bucharest', lat: 44.42747, lon: 26.087327, far: 2600, reach: 140, heading: 93.4, size: [ 232, 276 ], clear: [ - 112, - 142, 120, 142 ], flat: [ - 170, - 210, 370, 215, - 12 ], summit: 0.1, stand: [ 402, - 4, 100, 0 ], open: 40 },
	{ id: 'athenaeum', lat: 44.441301, lon: 26.097284, far: 600, reach: 34, heading: 235.5, size: [ 64, 52 ], clear: [ - 44, - 27, 27, 27 ], flat: [ - 44, - 27, 44, 27 ], summit: 0.1, stand: [ 104, 6, 10, 0 ], open: 16 },
	{ id: 'arcul-de-triumf', lat: 44.467189, lon: 26.078128, far: 500, reach: 16, heading: 340, size: [ 16, 34 ], clear: [ - 8, - 15, 8, 15 ], flat: 20, summit: 0.1, stand: [ - 78, - 2, 0, 0 ], open: 16 },
	// Bolintin-Deal, a village on the plain west of Bucharest: its church with the parish house by the walk, its town hall, and the house with battlements by the roundabout.
	{ id: 'bolintin-biserica', lat: 44.453735, lon: 25.824154, far: 260, reach: 30, heading: 260, size: [ 66, 40 ], clear: [ [ - 16, - 8, 20, 14 ], [ 21, 8, 50, 19 ] ], bare: [ [ - 16, - 9, 20, 9 ], [ 16, - 15, 52, 19 ] ], yard: [ 15.5, - 1.8, 48, 1.8 ], flat: [ - 16, - 15, 50, 19 ], summit: 0.5, stand: [ 53, 1, 0, 0 ], open: 14 },
	{ id: 'bolintin-primaria', lat: 44.451951, lon: 25.824991, far: 220, reach: 26, heading: 19.6, size: [ 56, 30 ], clear: [ - 20, - 12, 19, 12 ], bare: [ - 19, - 15, 38, 12 ], yard: [ 18, - 10.3, 36.8, 10.3 ], flat: [ - 19, - 15, 37, 12 ], summit: 0.5, stand: [ 45, 1, 0, 0 ], open: 12 },
	{ id: 'bolintin-castel', lat: 44.452799, lon: 25.824136, far: 240, reach: 24, heading: 87.8, size: [ 24, 40 ], clear: [ [ - 5.5, - 20, 6, 19 ], [ 10, - 1, 18, 13 ] ], bare: [ - 5, - 20, 18, 19 ], yard: [ 4.5, - 12, 26, 14 ], flat: [ - 5, - 19, 18, 18 ], summit: 0.5, stand: [ 41, - 14, 0, 0 ], open: 14 },
	{ id: 'chain-bridge', lat: 47.498976, lon: 19.043668, far: 220, reach: 30, heading: 74.1, size: [ 372, 28 ], clear: [ - 186, - 13, 186, 13 ], stand: [ - 206, 2, 0, 2 ], deck: [ 180, 12.4, 14, 11.8, 9.9 ] },
	{ id: 'liberty-bridge', lat: 47.485721, lon: 19.054901, far: 200, reach: 30, heading: 52.8, size: [ 306, 42 ], clear: [ - 154, - 20, 154, 20 ], stand: [ 186, - 4, 0, - 4 ], deck: [ 150, 14, 15, 11.6, 11.3 ] },
	{ id: 'elisabeth-bridge', lat: 47.490889, lon: 19.049176, far: 200, reach: 30, heading: 62.8, size: [ 384, 36 ], clear: [ - 146, - 14, 146, 14 ], stand: [ 192, - 4, 0, - 4 ], deck: [ 144, 14.6, 15, 12, 13 ] },
	// (Seen from the next one down the river, Santa Trinita.)
	{ id: 'rialto', lat: 45.438059, lon: 12.335941, far: 140, reach: 24, heading: 130.7, size: [ 50, 24 ], clear: [ - 25, - 12.5, 25, 12.5 ], stand: [ - 25, 62, 0, 4 ], open: 12, deck: [ 24, 7.2, 11.2, 1.7, 1.7, 1.25 ], way: 6 },
	{ id: 'salute', lat: 45.4306, lon: 12.3347, far: 220, reach: 34, heading: 0, size: [ 74, 48 ], clear: [ - 42, - 22, 34, 26 ], stand: [ 92, 88, 0, 0 ], low: [ 140, 9 ], open: 14 },
	{ id: 'ecole-militaire', lat: 48.852576, lon: 2.30337, far: 170, reach: 52, heading: 45, size: [ 102, 28 ], clear: [ - 50, - 13, 50, 118 ], stand: [ 22, - 119, 0, - 8 ], open: 14, flat: true },
	{ id: 'palacio-real', lat: 40.417834, lon: - 3.714304, far: 260, reach: 150, heading: 4.5, size: [ 268, 166 ], clear: [ - 138, - 83, 138, 83 ], stand: [ - 104, 14, 4, 0 ], flat: true },
	// (With the Loggia dei Lanzi, the Neptune and the duke on his horse: the square is its own.)
	{ id: 'palazzo-vecchio', lat: 43.76933, lon: 11.25602, far: 700, reach: 60, heading: 281, size: [ 166, 100 ], clear: [ - 100, - 32, 54, 26 ], flat: [ 4, - 20, 62, 58 ], yard: [ 5, - 20, 50, 46 ], stand: [ 62, 46, 4, 6 ], open: 14 },
	{ id: 'santa-croce', lat: 43.768377, lon: 11.262899, far: 400, reach: 70, heading: 299.7, size: [ 128, 64 ], clear: [ - 60, - 33, 68, 30 ], stand: [ 180, 2, 60, 0 ], open: 14 },
	{ id: 'santa-maria-novella', lat: 43.774698, lon: 11.249388, far: 400, reach: 60, heading: 182, size: [ 108, 60 ], clear: [ - 50, - 34, 56, 28 ], stand: [ 150, 9, 54, 2 ], open: 14 },
	{ id: 'ponte-vecchio', lat: 43.768049, lon: 11.253169, far: 160, reach: 30, heading: 27.9, size: [ 96, 28 ], clear: [ - 47, - 13, 47, 13 ], stand: [ 46.3, - 128, 16, - 6 ], open: 14, deck: [ 47, 8.9, 13, 7.8, 7.3 ] },
	{ id: 'oberbaum-bridge', lat: 52.501749, lon: 13.445630, far: 130, reach: 30, heading: 38, size: [ 154, 42 ], clear: [ - 76, - 14, 76, 21 ], stand: [ - 118, 4, 0, 12 ], open: 18, deck: [ 75, 5.6, 20, 3.6, 3.6 ] },
	{ id: 'magere-brug', lat: 52.363582, lon: 4.902357, far: 90, reach: 16, heading: 72.8, size: [ 78, 8 ], clear: [ - 38, - 5, 38, 5 ], stand: [ - 68, 0 ], open: 10, deck: [ 38, 4.2, 6, 1.8, 1.8 ], way: 4.8 },
	// The next cities (europe_north.py, europe_east.py, europe_sun.py, europe_halls.py).
	{ id: 'cologne-cathedral', lat: 50.941305, lon: 6.958117, far: 260, reach: 74, heading: 88.5, size: [ 146, 78 ], clear: [ - 75, - 44, 74, 44 ], stand: [ - 357, - 34 ], open: 14 },
	{ id: 'frauenkirche', lat: 48.138603, lon: 11.573601, far: 200, reach: 56, heading: 89, size: [ 112, 48 ], clear: [ - 57, - 26, 57, 26 ], stand: [ 279, - 25 ] },
	{ id: 'theatinerkirche', lat: 48.142097, lon: 11.576571, far: 300, reach: 40, heading: 105.5, size: [ 78, 54 ], clear: [ - 40, - 27, 40, 27 ], most: 3200, stand: [ 62, - 150, 50, 4 ], open: 14 },
	{ id: 'feldherrnhalle', lat: 48.141678, lon: 11.577315, far: 250, reach: 18, heading: 17, size: [ 17, 37 ], clear: [ - 8, - 19, 12, 19 ], most: 700, flat: true, stand: [ 112, 6, 0, 0 ], open: 14 },
	{ id: 'old-peter', lat: 48.136476, lon: 11.576032, far: 300, reach: 40, heading: 284.25, size: [ 82, 34 ], clear: [ - 42, - 17, 40, 17 ], stand: [ 170, - 131, 20, 0 ], open: 14 },
	{ id: 'munich-rathaus', lat: 48.137767, lon: 11.575946, far: 150, reach: 55, heading: 18, size: [ 96, 106 ], clear: [ - 49, - 56, 49, 52 ], stand: [ - 163, - 103 ], open: 18 },
	{ id: 'elbphilharmonie', lat: 53.541213, lon: 9.984104, far: 300, reach: 58, heading: 85.5, size: [ 114, 98 ], clear: [ - 57, - 57, 60, 44 ], stand: [ - 177, 332 ] },
	{ id: 'hamburg-rathaus', lat: 53.550411, lon: 9.992406, far: 170, reach: 56, heading: 48.5, size: [ 54, 114 ], clear: [ - 30, - 58, 30, 58 ], stand: [ 180, 127 ], open: 18 },
	{ id: 'st-michaelis', lat: 53.5484, lon: 9.9788, far: 260, reach: 45, heading: 87, size: [ 74, 54 ], clear: [ - 31, - 29, 46, 29 ], stand: [ - 63, 367 ], open: 20 },
	{ id: 'brussels-town-hall', lat: 50.8465, lon: 4.3518, far: 110, reach: 38, heading: 50.5, size: [ 56, 72 ], clear: [ - 31, - 38, 26, 34 ], stand: [ 71, 44, 0, 0 ], open: 16 },
	// (All the houses round the Grand-Place.)
	{ id: 'guild-houses', lat: 50.84675, lon: 4.35245, far: 150, reach: 34, heading: 41, size: [ 106, 160 ], clear: [ - 24, - 73, 26, - 46 ], also: [ [ 27, - 53, 47, - 18 ], [ 26, - 17, 50, 18 ], [ 24, 20, 45, 63 ], [ - 8, 60, 12, 86 ], [ 22.5, 66, 28.5, 95 ], [ - 38, 60, - 26.5, 84 ], [ - 47, 19, - 32, 60 ] ], stand: [ - 2, 41, - 2, - 60 ], open: 14 },
	{ id: 'brussels-cathedral', lat: 50.847837, lon: 4.360048, far: 170, reach: 60, heading: 88, size: [ 118, 58 ], clear: [ - 68, - 30, 50, 30 ], stand: [ - 196, 6, - 40, 0 ], open: 18 },
	{ id: 'marmorkirken', lat: 55.684966, lon: 12.589589, far: 260, reach: 32, heading: 25.5, size: [ 48, 62 ], clear: [ - 26, - 30, 26, 34 ], stand: [ 1, 213 ], open: 14 },
	{ id: 'copenhagen-city-hall', lat: 55.675275, lon: 12.570327, far: 190, reach: 67, heading: 41.5, size: [ 80, 134 ], clear: [ - 41, - 69, 41, 68 ], stand: [ 49, - 263 ], open: 18 },
	{ id: 'christiansborg', lat: 55.675631, lon: 12.578943, far: 240, reach: 138, heading: 57.5, size: [ 282, 184 ], clear: [ - 142, - 92, 142, 92 ], stand: [ - 185, - 5 ], open: 20 },
	{ id: 'rosenborg', lat: 55.685686, lon: 12.577433, reach: 30, heading: 40.5, size: [ 26, 48 ], clear: [ - 13, - 24, 12, 24 ], far: 130, stand: [ 74, 38 ], open: 14 },
	{ id: 'stockholm-city-hall', lat: 59.327472, lon: 18.054875, far: 300, reach: 68, heading: 82.5, size: [ 136, 78 ], clear: [ - 70, - 41, 70, 41 ], stand: [ 346, 320, 40, 20 ], open: 14 },
	{ id: 'stockholm-palace', lat: 59.326883, lon: 18.071603, far: 220, reach: 108, heading: 58.5, size: [ 214, 142 ], clear: [ - 96, - 73, 96, 73 ], stand: [ - 1, - 133 ] },
	{ id: 'scott-monument', lat: 55.952363, lon: - 3.193255, far: 140, reach: 10, heading: 74.5, size: [ 20, 20 ], stand: [ - 4, - 126 ], open: 12 },
	{ id: 'balmoral', lat: 55.952836, lon: - 3.189513, far: 200, reach: 30, heading: 74, size: [ 58, 60 ], clear: [ - 31, - 32, 31, 32 ], stand: [ 146, - 118, 0, - 24 ], open: 12 },
	{ id: 'st-giles', lat: 55.949479, lon: - 3.190867, far: 130, reach: 34, heading: 81.5, size: [ 68, 46 ], clear: [ - 34, - 24, 34, 24 ], stand: [ - 92, - 11 ] },
	// (With its rock, which the height map has 30 m too low.)
	{ id: 'edinburgh-castle', lat: 55.9486, lon: - 3.2005, far: 320, reach: 150, heading: 90, size: [ 330, 250 ], clear: [ - 131, - 97, 123, 78 ], stand: [ 222, - 8, 90, 10 ], summit: true, open: 20 },
	{ id: 'st-marys-krakow', lat: 50.061659, lon: 19.939315, far: 150, reach: 48, heading: 92, size: [ 80, 38 ], clear: [ - 36, - 21, 56, 21 ], stand: [ - 164, - 102 ], open: 16 },
	{ id: 'cloth-hall', lat: 50.061699, lon: 19.937351, far: 130, reach: 56, heading: 27.5, size: [ 112, 37 ], clear: [ - 57, - 20, 57, 20 ], stand: [ - 48, - 61 ], open: 14 },
	{ id: 'krakow-tower', lat: 50.061475, lon: 19.936407, far: 110, reach: 9, heading: 27.5, size: [ 16, 15 ], stand: [ - 33, 86 ], open: 14 },
	{ id: 'wawel', lat: 50.054664, lon: 19.935495, reach: 48, heading: 75, size: [ 80, 52 ], clear: [ - 40, - 32, 40, 21 ], far: 200, stand: [ - 6, 84 ], open: 14 },
	{ id: 'palace-of-culture', lat: 52.231768, lon: 21.00619, far: 420, reach: 126, heading: 70, size: [ 207, 252 ], clear: [ - 106, - 137, 106, 137 ], stand: [ 252, 350 ], open: 18, most: 40000 },
	{ id: 'warsaw-castle', lat: 52.247913, lon: 21.014820, reach: 82, heading: 5.5, size: [ 154, 98 ], clear: [ - 62, - 42, 58, 46 ], far: 200, stand: [ - 62, - 118, - 23, - 43 ], open: 16 },
	{ id: 'sigismund-column', lat: 52.247276, lon: 21.013323, reach: 7, heading: 3, size: [ 11.4, 11.4 ], clear: [ - 6, - 6, 6, 6 ], yard: 8, far: 70, stand: [ - 38, 6 ], open: 10 },
	{ id: 'dom-luis-bridge', lat: 41.139875, lon: - 8.609418, far: 200, reach: 30, heading: 166.7, size: [ 424, 24 ], clear: [ - 100, - 14, 100, 14 ], stand: [ - 120.5, 203, 20, 0 ], deck: [ 89.4, 10, 12, 9.9, 6 ], upper: [ - 234, 178, 48.2 ], lift: [ [ 214, 6, 34, 86, 47.8 ], [ 112, 0, 20, 56, 4.4 ] ] },
	{ id: 'clerigos', lat: 41.145761, lon: - 8.614261, far: 170, reach: 41, heading: 71.5, size: [ 81, 22 ], clear: [ - 40, - 12, 43, 12 ], stand: [ 157, 27, - 33, 0 ], open: 12 },
	{ id: 'plaza-de-espana', lat: 37.377286, lon: - 5.98636, far: 260, reach: 172, heading: 64.5, size: [ 210, 344 ], clear: [ - 122, - 175, 94, 175 ], stand: [ - 183, 0 ], flat: true, yard: [ - 175, - 140, 40, 140 ], most: 30000, open: 18 },
	{ id: 'seville-cathedral', lat: 37.385917, lon: - 5.993149, far: 170, reach: 82, heading: 85, size: [ 138, 163 ], clear: [ - 70, - 84, 73, 83 ], stand: [ 60, 173, - 30, 0 ], most: 30000 },
	{ id: 'torre-del-oro', lat: 37.382404, lon: - 5.996313, far: 130, reach: 9, heading: 60, size: [ 16, 16 ], stand: [ 87, 60 ], open: 12 },
	// (From the road by the Marienbrücke, over the gorge, its trees kept low.)
	{ id: 'neuschwanstein', lat: 47.5576, lon: 10.7498, far: 420, reach: 80, heading: 66, size: [ 138, 48 ], clear: [ - 97, - 30, 46, 30 ], summit: true, stand: [ - 103, 209, - 20, 0 ], open: 30 },
	// (The whole island is its model's, from the sand up. From the causeway.)
	{ id: 'mont-saint-michel', lat: 48.6361, lon: - 1.5115, far: 620, reach: 190, heading: 90, size: [ 330, 330 ], clear: [ - 170, - 170, 170, 135 ], flat: 14, stand: [ 187, 425, 0, 0 ] },
	// (The palace, its courts and gates; from between the two gates, both open.)
	{ id: 'versailles', lat: 48.80457, lon: 2.121167, far: 420, reach: 260, heading: 112, size: [ 270, 520 ], clear: [ - 78, - 55, 74, 54 ], also: [ [ 6, - 316, 73, - 52 ], [ 6, 52, 73, 215 ], [ 84, - 84, 186, - 56 ], [ 84, 63, 186, 88 ] ], yard: [ - 20, - 57, 186, 66 ], flat: [ - 78, - 315, 186, 215 ], stand: [ 152, 2, 40, 0 ] },
	{ id: 'salzburg-cathedral', lat: 47.797865, lon: 13.046617, far: 320, reach: 50, heading: 275.5, size: [ 104, 70 ], clear: [ - 50, - 34, 50, 34 ], stand: [ - 51, 135, 0, 0 ], open: 14 },
	{ id: 'salzburg-fortress', lat: 47.7950, lon: 13.0477, far: 900, reach: 115, heading: 90, size: [ 236, 144 ], clear: [ - 118, - 45, 118, 54 ], also: [ [ 70, - 95, 108, - 45 ] ], summit: true, stand: [ - 2, - 629, 0, 0 ], open: 26 },
	// Naples: the castle by the port, the great square with the king's church on one side and his palace on the other, the castle in the bay.
	{ id: 'castel-nuovo', lat: 40.838294, lon: 14.253251, far: 260, reach: 62, heading: 286.25, size: [ 122, 112 ], clear: [ - 60, - 56, 62, 56 ], stand: [ 150, 30, 40, 0 ] },
	{ id: 'san-francesco-di-paola', lat: 40.835336, lon: 14.247566, far: 260, reach: 75, heading: 58, size: [ 127, 154 ], clear: [ - 60, - 40, 12, 40 ], also: [ [ 6, - 80, 72, - 18 ], [ 6, 18, 72, 80 ] ], yard: [ 6, - 66, 160, 66 ], summit: 0.2, flat: [ 2, - 70, 130, 66 ], stand: [ 140, 14, 0, 0 ], open: 30 },
	{ id: 'palazzo-reale-naples', lat: 40.836154, lon: 14.249390, far: 260, reach: 70, heading: 239, size: [ 232, 138 ], clear: [ - 232, - 70, 1, 70 ], summit: 0.2, flat: [ - 26, - 70, 14, 70 ], stand: [ 60, - 40, 0, 0 ], open: 20 },
	{ id: 'castel-dell-ovo', lat: 40.827721, lon: 14.248038, far: 420, reach: 60, heading: 329, size: [ 214, 56 ], clear: [ - 108, - 28, 108, 28 ], stand: [ 276, 17, 20, 0 ], open: 20 },
	// Dresden: the Frauenkirche on the Neumarkt, the opera on its square by the Elbe, the Zwinger's court, the court church.
	{ id: 'frauenkirche-dresden', lat: 51.051945, lon: 13.741633, far: 180, reach: 26, heading: 283.25, size: [ 51, 44 ], clear: [ - 27, - 24, 25, 24 ], stand: [ 72, - 116, 0, 0 ], open: 20 },
	{ id: 'semperoper', lat: 51.054513, lon: 13.735180, far: 200, reach: 46, heading: 147.25, size: [ 90, 82 ], clear: [ - 46, - 43, 47, 43 ], stand: [ 128, 44, 0, 0 ], open: 24 },
	{ id: 'zwinger', lat: 51.053022, lon: 13.733853, far: 200, reach: 110, heading: 327, size: [ 224, 166 ], clear: [ - 112, - 80, 112, 86 ], yard: [ - 110, - 76, 110, 82 ], flat: true, stand: [ 14, 39, 1, - 70 ], open: 40 },
	{ id: 'hofkirche-dresden', lat: 51.053503, lon: 13.737352, far: 200, reach: 46, heading: 61.75, size: [ 95, 56 ], clear: [ - 50, - 30, 48, 30 ], stand: [ 230, - 101, 20, 0 ], open: 20 },
	// Helsinki: the white cathedral at the head of its great stair, the red one on its rock.
	{ id: 'helsinki-cathedral', lat: 60.170380, lon: 24.952182, far: 200, reach: 36, heading: 176.5, size: [ 62, 62 ], clear: [ - 32, - 32, 32, 32 ], yard: [ - 40, - 32, 60, 32 ], flat: [ - 42, - 34, 22, 34 ], summit: 0.2, stand: [ 146, 66, 0, 0 ], open: 20 },
	{ id: 'uspenski-cathedral', lat: 60.168458, lon: 24.959954, far: 200, reach: 30, heading: 268.25, size: [ 34, 50 ], clear: [ - 20, - 24, 20, 24 ], yard: [ - 24, - 14, 32, 27 ], flat: [ - 24, - 22, 26, 27 ], summit: 0.2, stand: [ 160, - 30, 0, 0 ], open: 20 },
	// Oslo: the opera that comes up out of the fjord, the palace at the top of Karl Johans gate, the City Hall's two towers.
	{ id: 'oslo-opera', lat: 59.907476, lon: 10.752647, far: 260, reach: 90, heading: 197.5, size: [ 125, 226 ], clear: [ - 64, - 115, 64, 115 ], stand: [ 20, 214, 0, 20 ], open: 30 },
	{ id: 'oslo-palace', lat: 59.917178, lon: 10.727288, far: 220, reach: 54, heading: 120.25, size: [ 76, 101 ], clear: [ - 38, - 52, 40, 52 ], yard: [ 30, - 50, 130, 50 ], flat: [ - 38, - 52, 60, 52 ], summit: 0.2, stand: [ 150, 26, 10, - 4 ], open: 30 },
	{ id: 'oslo-city-hall', lat: 59.912045, lon: 10.733689, far: 240, reach: 44, heading: 204, size: [ 84, 64 ], clear: [ - 43, - 34, 44, 34 ], stand: [ 128, - 128, 0, 0 ], open: 24 },
	// Reykjavik: the church on the hill, looked up at from its own street; the concert hall on the harbour.
	{ id: 'hallgrimskirkja', lat: 64.141747, lon: - 21.926631, far: 260, reach: 40, heading: 327.75, size: [ 120, 50 ], clear: [ - 36, - 27, 35, 27 ], yard: [ 34, - 30, 100, 30 ], flat: [ - 36, - 27, 60, 27 ], summit: 0.2, stand: [ 192, 4, 26, 0 ], open: 20 },
	{ id: 'harpa', lat: 64.150390, lon: - 21.932826, far: 240, reach: 54, heading: 74.5, size: [ 104, 87 ], clear: [ - 53, - 44, 54, 44 ], stand: [ 112, 130, 6, 10 ], open: 30 },
	// Valencia: the City of Arts and Sciences in the old river bed, seen over its pools, and the Serranos gate.
	{ id: 'hemisferic', lat: 39.456681, lon: - 0.353882, far: 160, reach: 52, heading: 128.8, size: [ 104, 52 ], clear: [ - 52, - 25, 52, 25 ], flat: true, stand: [ 24, 71, - 4, 0 ], open: 30 },
	{ id: 'palau-arts', lat: 39.458045, lon: - 0.355915, far: 260, reach: 100, heading: 130, size: [ 212, 90 ], clear: [ - 92, - 46, 92, 46 ], flat: true, stand: [ 175, 92, 0, 0 ], open: 30 },
	{ id: 'museu-ciencies', lat: 39.455632, lon: - 0.351836, far: 220, reach: 104, heading: 131, size: [ 222, 142 ], clear: [ - 104, - 72, 104, 72 ], flat: [ - 104, - 72, 104, 34 ], stand: [ - 60, - 160, 0, - 30 ], open: 30 },
	{ id: 'umbracle', lat: 39.455332, lon: - 0.353759, far: 180, reach: 136, heading: 130.9, size: [ 270, 40 ], clear: [ - 136, - 20, 136, 20 ], yard: [ - 136, - 20, 136, 21 ], flat: true, stand: [ - 178, 26, 0, 6 ], open: 16 },
	{ id: 'agora', lat: 39.453921, lon: - 0.349733, far: 240, reach: 54, heading: 36.8, size: [ 118, 72 ], clear: [ - 54, - 36, 54, 36 ], flat: true, stand: [ - 150, - 130, 0, 0 ], open: 24 },
	{ id: 'assut-or', lat: 39.453878, lon: - 0.351004, far: 260, reach: 30, heading: 49.4, size: [ 196, 8 ], clear: [ 0, 0, 0, 0 ], summit: 0.1, stand: [ 210, - 13, 0, 0 ], open: 14 },
	{ id: 'serranos', lat: 39.479258, lon: - 0.375998, far: 110, reach: 26, heading: 111.75, size: [ 57, 30 ], clear: [ - 29, - 16, 29, 16 ], stand: [ - 5, - 106, 0, 0 ], open: 18 },
	// Oxford: the Radcliffe Camera on its lawn, the bridge over New College Lane (the lane goes on under it). Cambridge: King's.
	{ id: 'radcliffe-camera', lat: 51.753442, lon: - 1.254003, far: 90, reach: 20, heading: 167, size: [ 36, 36 ], clear: [ - 19, - 19, 19, 19 ], stand: [ 44, - 22 ], open: 14 },
	{ id: 'bridge-of-sighs-oxford', lat: 51.754487, lon: - 1.253780, far: 50, reach: 7, heading: 83, size: [ 5, 12 ], clear: [ - 2.5, - 5, 2.5, 5 ], stand: [ - 34, - 1, 0, 0 ], open: 8 },
	{ id: 'kings-chapel', lat: 52.204781, lon: 0.116543, far: 150, reach: 50, heading: 83, size: [ 100, 26 ], clear: [ - 50, - 13, 50, 13 ], stand: [ 60, 92, 20, 0 ], open: 14 },
	{ id: 'kings-gate', lat: 52.204345, lon: 0.117244, far: 70, reach: 20, heading: 84, size: [ 11, 88 ], clear: [ - 9, - 45, 9, 45 ], also: [ [ 9, - 58, 30, - 18 ] ], stand: [ 37, - 44, 0, 0 ], open: 12 },
	// Liverpool: the Three Graces, seen from the Pier Head; the Albert Dock (its boxes stand round the water: 116 m, 48 m from here is its middle); the two cathedrals and St George's Hall.
	{ id: 'royal-liver', lat: 53.405832, lon: - 2.995887, far: 300, reach: 50, heading: 239, size: [ 98, 56 ], clear: [ - 49, - 28, 49, 28 ], flat: true, stand: [ 140, - 205, 10, - 20 ], open: 20 },
	{ id: 'cunard', lat: 53.405185, lon: - 2.995308, far: 170, reach: 46, heading: 241.75, size: [ 93, 57 ], clear: [ - 47, - 29, 47, 29 ], flat: true, stand: [ 112, 38, 20, - 2 ], open: 14 },
	{ id: 'port-of-liverpool', lat: 53.404391, lon: - 2.994883, far: 240, reach: 40, heading: 243.5, size: [ 65, 80 ], clear: [ - 33, - 40, 33, 40 ], flat: true, stand: [ 120, 20, 10, 0 ], open: 20 },
	{ id: 'albert-dock', lat: 53.399913, lon: - 2.993852, far: 200, reach: 130, heading: 67.5, size: [ 216, 274 ], clear: [ - 20, - 136, 196, 138 ], yard: [ 62, - 137, 84, - 98 ], bare: [ - 22, - 150, 198, 140 ], summit: 0.1, stand: [ 60, - 140, 40, 60 ], open: 20 },
	{ id: 'metropolitan-cathedral', lat: 53.404726, lon: - 2.968732, far: 260, reach: 60, heading: 198.25, size: [ 170, 95 ], clear: [ - 108, - 48, 62, 48 ], flat: [ 64, - 18, 128, 22 ], summit: 0.1, stand: [ 196, - 5, 20, 0 ], open: 24 },
	{ id: 'liverpool-cathedral', lat: 53.397385, lon: - 2.973261, far: 320, reach: 95, heading: 268.25, size: [ 72, 186 ], clear: [ - 37, - 93, 37, 93 ], summit: 0.1, stand: [ 8, - 247, 0, - 90 ], open: 40 },
	{ id: 'st-georges-hall', lat: 53.408639, lon: - 2.980171, far: 220, reach: 80, heading: 105.75, size: [ 52, 156 ], clear: [ - 26, - 78, 26, 78 ], flat: true, stand: [ 80, 72, 10, - 20 ], open: 20 },
	// Windsor Castle, in three pieces: its Round Tower on the mound (which the height map has worn down), the state rooms' court from the Long Walk, the Lower Ward with St George's Chapel from the High Street.
	{ id: 'windsor-round-tower', lat: 51.483926, lon: - 0.604386, far: 260, reach: 30, heading: 90, size: [ 42, 42 ], clear: [ - 25, - 26, 24, 26 ], also: [ [ - 61, 29, 2, 62 ], [ - 42, - 61, 6, - 46 ] ], summit: 0.1, lift: [ [ 0, 0, 17, 42, 44 ] ], stand: [ - 99.5, 111, 0, 0 ], open: 14 },
	{ id: 'windsor-castle', lat: 51.483773, lon: - 0.603028, far: 320, reach: 105, heading: 90, size: [ 210, 160 ], clear: [ - 90, - 93, 106, 68 ], summit: 0.1, stand: [ - 28, 229, - 9, 47 ], open: 16 },
	{ id: 'windsor-lower-ward', lat: 51.483395, lon: - 0.606711, far: 260, reach: 110, heading: 90, size: [ 220, 170 ], clear: [ - 114, - 46, 98, 62 ], also: [ [ - 78, - 107, 98, - 46 ] ], summit: 0.1, stand: [ - 62, 87, - 12, 43 ], open: 14 },
	// Lucerne: the Chapel Bridge slantwise over the Reuss with its Water Tower, seen from where it starts; the Spreuer Bridge by the mills; two churches with two towers each.
	{ id: 'chapel-bridge', lat: 47.052, lon: 8.3075, far: 220, reach: 90, heading: 90, size: [ 140, 170 ], clear: [ - 26, 70, - 6, 92 ], also: [ [ - 45, 15, 30, 70 ] ], stand: [ 90, - 72, 0, 50 ], open: 24 },
	{ id: 'spreuer-bridge', lat: 47.051984, lon: 8.301804, far: 110, reach: 40, heading: 90, size: [ 80, 60 ], clear: [ - 34, - 6, 38, 52 ], most: 520, stand: [ - 40, - 59, - 6, 10 ], open: 14 },
	{ id: 'jesuit-church-lucerne', lat: 47.050431, lon: 8.305133, far: 180, reach: 32, heading: 348.1, size: [ 58, 32 ], clear: [ - 29, - 17, 30, 17 ], flat: true, stand: [ 123, 84, 10, 0 ], open: 20 },
	{ id: 'hofkirche-lucerne', lat: 47.055608, lon: 8.31411, far: 260, reach: 38, heading: 239, size: [ 76, 30 ], clear: [ - 38, - 16, 38, 16 ], summit: 0.2, stand: [ 120, 0, 0, 0 ], open: 16 },
	// (Verona: the arena on its big square, the castle and its bridge, the bridge the Romans began, the old gate and the tower over the market.)
	{ id: 'arena-verona', lat: 45.438987, lon: 10.994402, far: 380, reach: 72, heading: 144.3, size: [ 142, 114 ], clear: [ - 71, - 56, 71, 56 ], flat: [ - 74, - 60, 74, 60 ], stand: [ - 80, 96, - 6, 0 ], open: 40 },
	{ id: 'ponte-scaligero', lat: 45.440461, lon: 10.987255, far: 260, reach: 60, heading: 354.4, size: [ 126, 14 ], clear: [ - 62, - 6, 62, 6 ], deck: [ 62, 10.0, 12, 7.4, 6.6 ], way: 6, stand: [ 80, 68, - 10, 0 ], open: 30 },
	{ id: 'castelvecchio', lat: 45.4398, lon: 10.9878, far: 260, reach: 60, heading: 354.4, size: [ 104, 170 ], clear: [ - 58, - 104, 46, 66 ], flat: true, stand: [ - 92, - 80, - 45, - 14 ], open: 20 },
	{ id: 'ponte-pietra', lat: 45.447785, lon: 11.000003, far: 240, reach: 50, heading: 45.7, size: [ 106, 14 ], clear: [ - 57, - 5, - 46, 5 ], deck: [ 47.5, 9.4, 12, 6.8, 6.8 ], way: 6, stand: [ 45, 88, - 12, 0 ], open: 24 },
	{ id: 'torre-lamberti', lat: 45.44297, lon: 10.997725, far: 420, reach: 7, heading: 244.6, size: [ 12, 12 ], clear: [ - 5, - 5, 5, 5 ], summit: true, stand: [ - 8, - 274, 0, 0 ], open: 8 },
	{ id: 'sant-anastasia', lat: 45.445352, lon: 11.000107, far: 520, reach: 26, heading: 236, size: [ 98, 52 ], clear: [ - 42, - 22, 49, 26 ], flat: true, stand: [ 115, - 7, 30, - 1 ], open: 16 },
	{ id: 'verona-duomo', lat: 45.447251, lon: 10.997074, far: 560, reach: 24, heading: 233, size: [ 90, 48 ], clear: [ - 43, - 26, 39, 24 ], flat: true, stand: [ 75, - 7, 20, - 1 ], open: 20 },
	{ id: 'portoni-bra', lat: 45.438111, lon: 10.991467, far: 160, reach: 16, heading: 20.2, size: [ 14, 40 ], clear: [ - 6, - 17, 6, 21 ], flat: true, stand: [ 64, 14, 0, 0 ], open: 14 },
	// (The Asinelli and, beside it, the short one that leans the more: from down the Via Rizzoli.)
	{ id: 'due-torri', lat: 44.494199, lon: 11.346767, far: 520, reach: 9, heading: 19.9, size: [ 30, 22 ], clear: [ - 10, - 10, 22, 10 ], flat: true, stand: [ - 34, - 262, 3, 0 ], open: 8 },
	{ id: 'san-petronio', lat: 44.492743, lon: 11.343037, far: 420, reach: 66, heading: 12.5, size: [ 138, 72 ], clear: [ - 73, - 36, 64, 34 ], also: [ [ 95, 11, 122, 23 ] ], flat: true, stand: [ 126, - 16, 50, 0 ], open: 40 },
	// (With the notaries' palace across the corner of the square.)
	{ id: 'palazzo-accursio', lat: 44.493956, lon: 11.342379, far: 300, reach: 40, heading: 99.3, size: [ 56, 110 ], clear: [ - 21, - 43, 3, 43 ], also: [ [ 4, 42, 34, 68 ], [ 28, 9, 36, 17 ] ], flat: true, stand: [ 82, - 6, 0, - 4 ], open: 20 },
	{ id: 'palazzo-re-enzo', lat: 44.4943, lon: 11.3433, far: 260, reach: 34, heading: 12.5, size: [ 66, 84 ], clear: [ - 34, - 34, 32, 33 ], also: [ [ - 20, - 54, - 11, - 45 ] ], flat: true, stand: [ - 78, - 50, - 20, - 20 ], open: 30 },
	// (On its hill over the city.)
	{ id: 'san-luca', lat: 44.479138, lon: 11.2981385, far: 900, reach: 30, heading: 270, size: [ 80, 60 ], clear: [ - 39, - 33, 40, 24 ], flat: [ - 42, - 34, 42, 28 ], stand: [ 112, 24, 0, 0 ], open: 40 },
	{ id: 'nevsky-tallinn', lat: 59.435735, lon: 24.73932, far: 420, reach: 24, heading: 251, size: [ 56, 40 ], clear: [ - 27, - 20, 28, 20 ], flat: true, stand: [ 42, - 74, 4, 0 ], open: 30 },
	{ id: 'raekoda', lat: 59.437005, lon: 24.745318, far: 420, reach: 18, heading: 108.5, size: [ 42, 18 ], clear: [ - 20, - 8, 20, 8 ], flat: true, stand: [ - 36, - 46, 3, 0 ], open: 40 },
	{ id: 'oleviste', lat: 59.44132, lon: 24.747881, far: 700, reach: 30, heading: 0, size: [ 46, 68 ], clear: [ - 25, - 33, 21, 35 ], flat: true, stand: [ - 270, - 180, 2, - 25 ], open: 10 },
	{ id: 'viru-gate', lat: 59.436585, lon: 24.7502703, far: 220, reach: 12, heading: 0, size: [ 36, 12 ], clear: [ - 23, - 6, 9, 5 ], flat: true, stand: [ 5, 62, - 1, 0 ], open: 14 },
	// (With the Maiden's Tower up the wall from it.)
	{ id: 'kiek-in-de-kok', lat: 59.434701, lon: 24.741267, far: 380, reach: 10, heading: 0, size: [ 70, 48 ], clear: [ - 10, - 10, 10, 10 ], also: [ [ 43, - 32, 61, - 15 ] ], stand: [ - 56, 63, 6, - 4 ], open: 12 },
	// (Frankfurt: the town hall's three stepped gables with Justice's fountain before them, and the timbered houses across the square from it.)
	{ id: 'romer', lat: 50.110464, lon: 8.681567, far: 320, reach: 32, heading: 112, size: [ 60, 65 ], clear: [ - 9, - 41, 16, 23 ], flat: [ - 10, - 42, 66, 42 ], yard: [ 34, - 20, 50, - 3 ], stand: [ 56, 8, 11, - 7 ], open: 30 },
	{ id: 'ostzeile', lat: 50.1104607, lon: 8.6826576, far: 240, reach: 20, heading: 266, size: [ 10, 42 ], clear: [ - 5, - 25, 5, 16 ], flat: true, stand: [ 46, 0, 4, - 4 ], open: 30 },
	{ id: 'nikolai-frankfurt', lat: 50.109978, lon: 8.682343, far: 260, reach: 14, heading: 77.5, size: [ 28, 20 ], clear: [ - 12, - 9, 15, 9 ], flat: true, stand: [ - 26, - 40, 0, - 4 ], open: 14 },
	{ id: 'dom-frankfurt', lat: 50.110668, lon: 8.685351, far: 700, reach: 36, heading: 81.5, size: [ 78, 66 ], clear: [ - 40, - 34, 39, 33 ], flat: true, stand: [ - 120, 342, - 28, 0 ], open: 16 },
	{ id: 'paulskirche', lat: 50.111193, lon: 8.680756, far: 280, reach: 24, heading: 167, size: [ 62, 40 ], clear: [ - 20, - 20, 28, 20 ], flat: true, stand: [ 40, - 50, 8, 0 ], open: 16 },
	{ id: 'alte-oper', lat: 50.116035, lon: 8.671981, far: 420, reach: 46, heading: 200.3, size: [ 98, 52 ], clear: [ - 48, - 26, 50, 26 ], flat: true, stand: [ 105, 6, 46, 0 ], open: 40 },
	{ id: 'eschenheimer-turm', lat: 50.116947, lon: 8.679693, far: 340, reach: 7, heading: 0, size: [ 18, 18 ], clear: [ - 8, - 8, 8, 8 ], flat: true, stand: [ 130, - 57, 0, 0 ], open: 14 },
	// (The tower by the river, and the old customs hall and the palace on its right.)
	{ id: 'rententurm', lat: 50.109421, lon: 8.682702, far: 360, reach: 28, heading: 165.3, size: [ 14, 56 ], clear: [ 5, - 24, 18, 31 ], flat: true, stand: [ 26, 106, 12, 16 ], open: 20 },
	{ id: 'eiserner-steg', lat: 50.1080826, lon: 8.6821314, far: 320, reach: 87, heading: 167, size: [ 176, 8 ], clear: [ - 87, - 4, 87, 4 ], also: [ [ - 94, - 28, - 82, - 11 ] ], deck: [ 87, 8.4, 6, 5.6, 5.6 ], way: 5, stand: [ 92, - 58, - 20, 30 ], open: 24 },
	{ id: 'commerzbank-tower', lat: 50.111178, lon: 8.674362, far: 1600, reach: 28, heading: 0, size: [ 62, 60 ], clear: [ - 28, - 28, 28, 28 ], flat: true, stand: [ - 700, 76, 0, 0 ], open: 6 },
	{ id: 'messeturm', lat: 50.112376, lon: 8.652718, far: 1600, reach: 20, heading: 35, size: [ 42, 42 ], clear: [ - 21, - 21, 21, 21 ], flat: true, stand: [ 36, - 711, 0, 0 ], open: 6 },
	{ id: 'main-tower', lat: 50.112521, lon: 8.67219, far: 1400, reach: 20, heading: 0, size: [ 50, 40 ], clear: [ - 12, - 8, 4, 8 ], flat: true, stand: [ - 306, - 546, 0, 0 ], open: 6 },
	// (Monaco: the palace on its rock, the museum at the cliff's edge whose other face goes on down it, the cathedral between them.)
	{ id: 'monaco-palace', lat: 43.73125, lon: 7.42055, far: 600, reach: 60, heading: 135, size: [ 104, 108 ], clear: [ - 90, - 36, 17, 76 ], flat: [ - 20, - 32, 64, 42 ], yard: [ 18, - 50, 66, 44 ], summit: 0.1, stand: [ 60, 8, 14, 2 ], open: 40 },
	{ id: 'oceano-monaco', lat: 43.7307, lon: 7.4255, far: 600, reach: 40, heading: 322, size: [ 36, 104 ], clear: [ - 16, - 54, 18, 52 ], flat: [ - 3, - 53, 30, 52 ], summit: 0.1, stand: [ 33, - 98, 14, - 20 ], open: 20 },
	{ id: 'cathedral-monaco', lat: 43.730345, lon: 7.42267, far: 400, reach: 40, heading: 183.5, size: [ 78, 44 ], clear: [ - 40, - 23, 40, 21 ], flat: [ - 42, - 24, 84, 24 ], stand: [ 76, 5, 30, 0 ], open: 14 },
	{ id: 'bruges-our-lady', lat: 51.204658, lon: 3.224482, far: 400, reach: 42, heading: 245.75, size: [ 82, 70 ], clear: [ - 40, - 35, 41, 34 ], stand: [ - 239, 141, 0, 22 ], open: 14 },
	{ id: 'bruges-belfry', lat: 51.207967, lon: 3.225075, far: 320, reach: 45, heading: 324.75, size: [ 87, 44 ], clear: [ - 43, - 21, 43, 21 ], stand: [ 150, 4, 34, 0 ] },
	// (The Historium beside the court, and its tower.)
	{ id: 'bruges-court', lat: 51.208928, lon: 3.225257, far: 200, reach: 40, heading: 256.25, size: [ 42, 72 ], clear: [ - 20, - 20, 21, 21 ], also: [ [ - 13, 23, 20, 49 ] ], stand: [ 66, 14, 18, 18 ] },
	// (With the old civil registry on its left and the Holy Blood's basilica on its right.)
	{ id: 'bruges-town-hall', lat: 51.208119, lon: 3.227117, far: 160, reach: 35, heading: 322.25, size: [ 52, 90 ], clear: [ - 24, - 22, 24, 22 ], also: [ [ 3, 24, 20, 41 ], [ 5, - 44, 34, - 4 ] ], stand: [ 68, 6, 22, 4 ] },
	// (From the west, where the ones still standing stand thickest.)
	{ id: 'stonehenge', lat: 51.178882, lon: - 1.826215, far: 80, reach: 30, heading: 49.9, size: [ 60, 60 ], clear: [ - 24, - 24, 24, 24 ], flat: [ - 30, - 32, 36, 32 ], stand: [ - 43, - 24, 0, 0 ], yard: [ - 24, - 24, 24, 24 ] },
	// (White houses down the crater's wall, which the open map draws as a few great blocks: scripts/blender/europe_isles.py has the ground they stand on.)
	{ id: 'oia', lat: 36.4612, lon: 25.3753, far: 200, reach: 180, heading: 90, size: [ 400, 110 ], clear: [ - 20, - 6, 215, 100 ], also: [ [ 105, - 62, 190, - 6 ], [ - 172, - 10, - 90, 90 ] ], summit: true, stand: [ - 30, 31, 74, 42 ] },
	{ id: 'oia-windmill', as: 'aegean-windmill', lat: 36.461498, lon: 25.372336, reach: 5, heading: 255, size: [ 9, 12 ], far: 50 },
	{ id: 'oia-windmill-2', as: 'aegean-windmill', lat: 36.461641, lon: 25.372293, reach: 5, heading: 255, size: [ 9, 12 ], far: 50 },
	// (The town's walls and all that stands on them, its bell towers and two churches. y is over the sea there.)
	{ id: 'dubrovnik', lat: 42.6410, lon: 18.1095, far: 420, walls: 340, reach: 290, heading: 90, size: [ 560, 500 ], clear: [ 56, 26, 71, 41 ], also: [ [ 68, 115, 83, 129 ], [ - 104, - 238, - 70, - 203 ], [ - 58, - 204, - 42, - 190 ], [ - 27, - 186, - 11, - 172 ], [ 8, - 160, 24, - 144 ], [ 45, - 139, 60, - 125 ], [ 98, - 133, 112, - 127 ], [ 225, 76, 256, 145 ], [ - 291, - 3, - 262, 20 ], [ 178, 178, 200, 197 ], [ 88, 212, 122, 228 ], [ - 13, 235, 13, 247 ], [ - 166, 188, - 155, 197 ], [ 190, - 72, 199, - 58 ], [ 175, - 119, 183, - 109 ], [ - 249, - 38, - 235, - 24 ], [ - 222, - 88, - 212, - 75 ], [ - 184, - 66, - 175, - 57 ], [ 97, - 14, 110, 0 ] ], stand: [ - 120, - 53, 100, - 8 ] },
	{ id: 'lovrijenac', lat: 42.640784, lon: 18.104297, far: 260, reach: 60, heading: 90, size: [ 80, 80 ], clear: [ - 40, - 30, 40, 40 ] },
	// Milan's great arcade: the streets under its glass can be driven. Its own floor is the ground, and the city's stays level below it.
	{ id: 'galleria-milano', lat: 45.465607, lon: 9.190012, far: 500, reach: 100, heading: 180, size: [ 206, 174 ], clear: [ - 95, - 30, 95, 55 ], also: [ [ - 9, - 66, 97, - 7 ], [ 57, 40, 92, 109 ] ], yard: [ - 100, - 52, 96, 54 ], flat: [ - 100, - 66, 96, 109 ], stand: [ 165, 8, 60, 0 ], open: 14 },
	{ id: 'la-scala', lat: 45.467565, lon: 9.189104, far: 400, reach: 60, heading: 133.6, size: [ 108, 68 ], clear: [ - 54, - 34, 52, 47 ], flat: [ - 54, - 34, 66, 47 ], stand: [ 112, - 14, 50, - 1 ], open: 14 },
	{ id: 'castello-sforzesco', lat: 45.470326, lon: 9.179613, far: 300, reach: 110, heading: 137.1, size: [ 206, 224 ], clear: [ - 102, - 112, 103, 112 ], stand: [ 190, 6, 90, 6 ], flat: true, open: 30 },
	{ id: 'setas', lat: 37.39312, lon: - 5.991727, far: 200, reach: 45, heading: 82, size: [ 86, 106 ], clear: [ - 47, - 77, 40, 30 ], stand: [ 21, - 86, - 2, 0 ], flat: true, open: 24 },
	{ id: 'se-lisboa', lat: 38.7098, lon: - 9.1326, far: 300, reach: 60, heading: 274, size: [ 120, 46 ], clear: [ - 61, - 24, 61, 33 ], also: [ [ 88, - 25, 94, - 18 ] ], summit: 0.1, stand: [ 98, - 18, 40, 2 ], open: 20 },
	// (On its hill, sixteen metres higher than the height map has it: seen over the roofs from the squares below.)
	{ id: 'castelo-sao-jorge', lat: 38.7139, lon: - 9.1335, far: 460, reach: 60, heading: 90, size: [ 80, 80 ], clear: [ - 41, - 44, 41, 37 ], also: [ [ - 4, 68, 8, 78 ] ], flat: true, summit: 0.1, lift: [ [ 0, - 4, 52, 98, 16 ] ], stand: [ - 10, 80, 2, 10 ], open: 20 },
	{ id: 'jeronimos', lat: 38.697773, lon: - 9.205425, far: 700, reach: 60, heading: 73, size: [ 90, 60 ], clear: [ - 248, - 100, 52, 28 ], flat: true, stand: [ - 60, 118, - 60, 0 ], open: 22 },
	{ id: 'padrao', lat: 38.693612, lon: - 9.205698, far: 700, reach: 20, heading: 165, size: [ 46, 22 ], clear: [ - 24, - 14, 27, 14 ], flat: [ - 88, - 44, 27, 44 ], stand: [ - 100, - 26, 4, 0 ], open: 16 },
	{ id: 'belem-tower', lat: 38.6916, lon: - 9.215908, far: 220, reach: 18, heading: 9.3, size: [ 42, 26 ], clear: [ - 22, - 15, 23, 12 ], stand: [ 61, 112, 0, 0 ], open: 16 },
	{ id: 'pisa-cathedral', lat: 43.723287, lon: 10.395709, far: 150, reach: 51, heading: 91, size: [ 102, 73 ], clear: [ - 53, - 39, 51, 39 ], stand: [ - 90, 4 ], open: 14 },
	{ id: 'pisa-baptistery', lat: 43.723267, lon: 10.394197, far: 120, reach: 21, heading: 91, size: [ 41, 41 ], stand: [ 148, 86 ], open: 14 },
	{ id: 'st-basils', lat: 55.752519, lon: 37.62308, far: 220, reach: 26, heading: 55.5, size: [ 48, 48 ], clear: [ - 27, - 26, 27, 27 ], stand: [ - 54, - 197 ], open: 20 },
	{ id: 'spasskaya-tower', lat: 55.752539, lon: 37.621404, far: 170, reach: 15, heading: 42.5, size: [ 26, 18 ], stand: [ 95, - 70 ], open: 16 },
	{ id: 'christ-the-saviour', lat: 55.744588, lon: 37.605461, far: 330, reach: 85, heading: 124.7, size: [ 210, 190 ], clear: [ - 116, - 100, 125, 106 ], stand: [ 107, - 279, 0, 0 ], open: 26 },
	{ id: 'gum', lat: 55.754671, lon: 37.621431, reach: 145, heading: 41.5, size: [ 100, 266 ], clear: [ - 50, - 134, 50, 134 ], far: 300, stand: [ - 118, 34 ], most: 26000, open: 18 },
	{ id: 'historical-museum', lat: 55.755328, lon: 37.617733, reach: 72, heading: 45, size: [ 54, 121 ], clear: [ - 27.5, - 60.5, 27.5, 60.5 ], far: 260, stand: [ 0, 160 ], open: 18 },
	{ id: 'kremlin-wall', lat: 55.7539, lon: 37.6190, reach: 165, heading: 42.5, size: [ 60, 314 ], clear: [ - 21, - 116, 41, 206 ], far: 320, stand: [ 74, 112, 6, 44 ], open: 18 },
	{ id: 'st-isaacs', lat: 59.934093, lon: 30.306143, far: 280, reach: 50, heading: 53.5, size: [ 100, 96 ], clear: [ - 53, - 50, 51, 52 ], stand: [ 3, 268 ], open: 16 },
	{ id: 'saviour-on-blood', lat: 59.940054, lon: 30.328857, far: 230, reach: 30, heading: 102, size: [ 56, 40 ], clear: [ - 33, - 22, 27, 22 ], stand: [ - 18, 151 ], open: 12 },
	{ id: 'winter-palace', lat: 59.940449, lon: 30.313885, far: 260, reach: 114, heading: 53.5, size: [ 228, 186 ], clear: [ - 116, - 95, 116, 95 ], stand: [ - 40, 185 ], most: 40000, flat: true, open: 18 },
	{ id: 'admiralty', lat: 59.938004, lon: 30.307811, reach: 215, heading: 52.5, size: [ 416, 178 ], clear: [ - 160, - 6, 160, 88 ], far: 300, stand: [ 4, 214, 0, 72 ], open: 18 },
	{ id: 'kazan-cathedral', lat: 59.934404, lon: 30.324683, reach: 72, heading: 16.5, size: [ 116, 122 ], clear: [ - 58, - 61, 58, 61 ], far: 220, stand: [ 88, 0 ], open: 34 },
	{ id: 'peter-and-paul', lat: 59.950187, lon: 30.316465, reach: 40, heading: 64.5, size: [ 590, 434 ], clear: [ - 34, - 28, 34, 14 ], far: 260, stand: [ - 24, - 299, 0, 0 ], open: 18 },
	{ id: 'custom-house', lat: 53.34868, lon: - 6.253191, far: 200, reach: 60, heading: 0, size: [ 68, 119 ], clear: [ - 37, - 61, 33, 61 ], stand: [ - 157, - 2 ], open: 14 },
	{ id: 'dublin-spire', lat: 53.349811, lon: - 6.260270, far: 200, reach: 4, heading: 76, size: [ 7, 7 ], clear: [ - 3, - 3, 3, 3 ], stand: [ 4, 190 ], open: 16 },
	{ id: 'dublin-gpo', lat: 53.349286, lon: - 6.261226, far: 120, reach: 34, heading: 76, size: [ 122, 68 ], clear: [ - 34, - 22, 60, 22 ], stand: [ 78, 74 ], open: 14 },
	{ id: 'beckett-bridge', lat: 53.346913, lon: - 6.241330, far: 180, reach: 30, heading: 6.2, size: [ 136, 42 ], clear: [ - 60, - 18, 60, 18 ], stand: [ - 80, 166, 0, 0 ], open: 16, deck: [ 58, 5, 20, 4.3, 4.4 ] },
	{ id: 'four-courts', lat: 53.346151, lon: - 6.273435, far: 200, reach: 67, heading: 7, size: [ 101, 134 ], clear: [ - 57, - 68, 53, 68 ], stand: [ - 137, 113 ], open: 14 },
	// Rio de Janeiro (models: scripts/blender/rio.py).
	{ id: 'theatro-municipal', lat: - 22.909048, lon: - 43.176668, reach: 47, heading: 158.5, size: [ 86, 60 ], clear: [ - 43, - 30, 38, 30 ], stand: [ 111, 6, 0, 0 ], open: 13 },
	{ id: 'arcos-da-lapa', lat: - 22.913026, lon: - 43.179955, reach: 133, heading: 15, size: [ 296, 6 ], clear: [ - 156, - 4, 156, 4 ], stand: [ 88, - 17, 0, 0 ], open: 13 },
	{ id: 'museu-do-amanha', lat: - 22.894032, lon: - 43.179411, reach: 139, heading: 17, size: [ 304, 52 ], clear: [ - 168, - 24, 168, 24 ], flat: true, stand: [ - 218, 34, - 70, 0 ], open: 13 },
	{ id: 'catedral-rio', lat: - 22.910799, lon: - 43.180692, reach: 70, heading: 71.5, size: [ 112, 108 ], clear: [ - 54, - 54, 56, 54 ], stand: [ 291, - 6, 0, 0 ], open: 13 },
	{ id: 'candelaria', lat: - 22.900853, lon: - 43.177792, reach: 42, heading: 70, size: [ 84, 40 ], clear: [ - 37, - 20, 42, 20 ], stand: [ 145, 29, 0, 0 ], open: 16 },
	{ id: 'maracana', lat: - 22.912157, lon: - 43.230187, reach: 231, heading: 63, size: [ 318, 404 ], clear: [ - 160, - 200, 160, 200 ], flat: true, stand: [ 238, - 69, 0, 0 ], open: 13 },
	{ id: 'copacabana-palace', lat: - 22.967042, lon: - 43.178871, reach: 40, heading: 150, size: [ 44, 78 ], clear: [ - 18, - 39, 24, 60 ], stand: [ 80, - 55, 0, 0 ], open: 13 },
	{ id: 'central-do-brasil', lat: - 22.903784, lon: - 43.191360, reach: 118, heading: 168.5, size: [ 244, 94 ], clear: [ - 121, - 46, 45, 46 ], stand: [ 323, - 87, 0, 0 ], open: 13 },
	{ id: 'petrobras', lat: - 22.909599, lon: - 43.179352, reach: 48, heading: 70.5, size: [ 76, 76 ], clear: [ - 38, - 38, 38, 38 ], stand: [ - 84, 439, 0, 0 ], open: 13 },
	{ id: 'biblioteca-nacional', lat: - 22.909673, lon: - 43.175383, reach: 52, heading: 250.5, size: [ 66, 94 ], clear: [ - 30, - 47, 33, 47 ], stand: [ 109, - 22, 0, 0 ], open: 13 },
	{ id: 'sambadromo', lat: - 22.9138, lon: - 43.1961, reach: 26, heading: 345, size: [ 36, 44 ], clear: [ - 16, - 27, 16, 29 ], stand: [ 238, 0, 0, 0 ], open: 13 },
	{ id: 'sambadromo-praca', lat: - 22.913166, lon: - 43.196284, reach: 90, heading: 345, size: [ 118, 146 ], clear: [ - 60, - 76, 62, 74 ] },
	{ id: 'sambadromo-setor', lat: - 22.912262, lon: - 43.196547, reach: 49, heading: 345, size: [ 58, 78 ], clear: [ - 31, - 48, 31, 45 ] },
	{ id: 'sambadromo-setor-2', as: 'sambadromo-setor', lat: - 22.911741, lon: - 43.196699, reach: 49, heading: 345, size: [ 58, 78 ], clear: [ - 31, - 48, 31, 45 ] },
	{ id: 'sambadromo-setor-3', as: 'sambadromo-setor', lat: - 22.910899, lon: - 43.196944, reach: 49, heading: 345, size: [ 58, 78 ], clear: [ - 31, - 48, 31, 45 ] },
	{ id: 'sambadromo-setor-4', as: 'sambadromo-setor', lat: - 22.910377, lon: - 43.197096, reach: 49, heading: 345, size: [ 58, 78 ], clear: [ - 31, - 48, 31, 45 ] },
	{ id: 'sambadromo-setor-5', as: 'sambadromo-setor', lat: - 22.909856, lon: - 43.197247, reach: 49, heading: 345, size: [ 58, 78 ], clear: [ - 31, - 48, 31, 45 ] },
	{ id: 'sambadromo-setor-6', as: 'sambadromo-setor', lat: - 22.909335, lon: - 43.197399, reach: 49, heading: 345, size: [ 58, 78 ], clear: [ - 31, - 48, 31, 45 ] },
	{ id: 'sambadromo-setor-7', as: 'sambadromo-setor', lat: - 22.908814, lon: - 43.197551, reach: 49, heading: 345, size: [ 58, 78 ], clear: [ - 31, - 48, 31, 45 ] },
	{ id: 'sambadromo-setor-8', as: 'sambadromo-setor', lat: - 22.908032, lon: - 43.197778, reach: 49, heading: 345, size: [ 58, 78 ], clear: [ - 31, - 48, 31, 45 ] },
	{ id: 'rio-star', lat: - 22.8931, lon: - 43.1961, reach: 38, heading: 0, size: [ 82, 24 ], clear: [ 0, 0, 0, 0 ], stand: [ - 123, - 306, 0, 0 ], open: 13 },
	{ id: 'mac-niteroi', lat: - 22.907933, lon: - 43.125872, reach: 43, heading: 27, size: [ 68, 66 ], clear: [ - 34, - 30, 30, 33 ], stand: [ 90, - 64, 0, 0 ], open: 13 },
	{ id: 'ilha-fiscal', lat: - 22.896905, lon: - 43.166363, reach: 38, heading: 163, size: [ 36, 76 ], clear: [ - 18, - 38, 18, 38 ], stand: [ 106, 105, 0, 0 ], open: 13 },
	{ id: 'sugarloaf-cable', lat: - 22.951515, lon: - 43.164435, reach: 21, heading: 69, size: [ 40, 24 ], clear: [ - 20, - 28, 12, 8 ], summit: true, stand: [ - 177, 262, 844, 53 ], open: 13 },
	// (Copacabana's lifeguard posts, on the sand.)
	{ id: 'posto', lat: - 22.964896, lon: - 43.172441, reach: 6, heading: 61, size: [ 28, 12 ] },
	{ id: 'posto-2', as: 'posto', lat: - 22.968673, lon: - 43.179402, reach: 6, heading: 55, size: [ 28, 12 ] },
	{ id: 'posto-3', as: 'posto', lat: - 22.972188, lon: - 43.184204, reach: 6, heading: 43, size: [ 28, 12 ] },
	{ id: 'posto-4', as: 'posto', lat: - 22.976181, lon: - 43.187378, reach: 6, heading: 27, size: [ 28, 12 ] },
	{ id: 'posto-5', as: 'posto', lat: - 22.981530, lon: - 43.189196, reach: 6, heading: 4, size: [ 28, 12 ] },
	// Toronto (models: scripts/blender/toronto.py).
	{ id: 'toronto-stadium', lat: 43.641539, lon: - 79.389149, reach: 135, heading: 163.5, size: [ 214, 210 ], clear: [ - 111, - 111, 111, 111 ], flat: true, stand: [ 314, - 25, 0, 0 ], open: 13 },
	{ id: 'toronto-city-hall', lat: 43.653427, lon: - 79.383931, reach: 134, heading: 163.5, size: [ 274, 116 ], clear: [ - 66, - 57, 66, 57 ], flat: true, stand: [ 214, 20, 0, 0 ], open: 13 },
	{ id: 'old-city-hall', lat: 43.652620, lon: - 79.381756, reach: 60, heading: 163.5, size: [ 98, 92 ], clear: [ - 47, - 46, 49, 46 ], stand: [ 82, 396, 0, 0 ], open: 13 },
	{ id: 'union-station', lat: 43.644823, lon: - 79.380436, reach: 172, heading: 343.5, size: [ 150, 352 ], clear: [ - 77, - 178, 78, 178 ], flat: true, stand: [ 98, 95, 70, - 5 ], open: 13 },
	{ id: 'royal-york', lat: 43.645905, lon: - 79.381517, reach: 74, heading: 164, size: [ 68, 150 ], clear: [ - 30, - 75, 34, 74 ], stand: [ 42, 230, 0, 0 ], open: 13 },
	{ id: 'gooderham-building', lat: 43.648412, lon: - 79.374304, reach: 19, heading: 57.5, size: [ 38, 18 ], clear: [ - 19, - 9, 19, 9 ], stand: [ 109, 11, 0, 0 ], open: 13 },
	{ id: 'royal-ontario-museum', lat: 43.667759, lon: - 79.394704, reach: 89, heading: 343.5, size: [ 158, 118 ], clear: [ - 79, - 59, 79, 51 ], stand: [ 88, 112, 45, - 5 ], open: 13 },
	{ id: 'casa-loma', lat: 43.678133, lon: - 79.409382, reach: 42, heading: 161, size: [ 54, 76 ], clear: [ - 22, - 36, 27, 38 ], flat: true, stand: [ 133, 25, 0, 0 ], open: 13 },
	{ id: 'ontario-legislature', lat: 43.662632, lon: - 79.391687, reach: 86, heading: 163, size: [ 120, 150 ], clear: [ - 58, - 75, 64, 75 ], stand: [ 115, 76, 0, 0 ], open: 13 },
	{ id: 'st-james-cathedral', lat: 43.650523, lon: - 79.373995, reach: 34, heading: 164.5, size: [ 68, 32 ], clear: [ - 34, - 16, 36, 16 ], stand: [ 57, 82, 0, 0 ], open: 13 },
	{ id: 'roy-thomson-hall', lat: 43.646629, lon: - 79.386368, reach: 52, heading: 162.5, size: [ 88, 76 ], clear: [ - 38, - 38, 44, 38 ], stand: [ 72, - 2, 0, 0 ], open: 13 },
	{ id: 'ocad', lat: 43.652956, lon: - 79.391182, reach: 40, heading: 73.5, size: [ 32, 84 ], clear: [ - 16, - 42, 16, 42 ], stand: [ 28, 145, 0, 0 ], open: 13 },
	{ id: 'princes-gates', lat: 43.634775, lon: - 79.409500, reach: 44, heading: 69.5, size: [ 14, 96 ], clear: [ - 7, - 48, 6, 48 ], stand: [ 91, - 2, 0, 0 ], open: 13 },
	{ id: 'toronto-arena', lat: 43.643490, lon: - 79.379137, reach: 88, heading: 163, size: [ 136, 140 ], clear: [ - 71, - 70, 70, 70 ], stand: [ 136, - 29, 0, 0 ], open: 13 },
	{ id: 'st-lawrence-market', lat: 43.64869, lon: - 79.371555, reach: 55, heading: 343.5, size: [ 114, 44 ], clear: [ - 53, - 22, 57, 22 ], stand: [ 92, 29, 0, 0 ], open: 13 },
	// Mexico City (models: scripts/blender/mexico.py).
	{ id: 'bellas-artes', lat: 19.435409, lon: - 99.141289, reach: 63, heading: 182.5, size: [ 116, 78 ], clear: [ - 49, - 39, 58, 39 ], stand: [ 136, 54, 0, 0 ], open: 13 },
	{ id: 'torre-latinoamericana', lat: 19.433867, lon: - 99.140611, reach: 23, heading: 278.5, size: [ 34, 38 ], clear: [ - 17, - 19, 17, 19 ], stand: [ 35, 440, 0, 0 ], open: 13 },
	{ id: 'catedral-mexico', lat: 19.434393, lon: - 99.133131, reach: 99, heading: 187.5, size: [ 138, 172 ], clear: [ - 66, - 90, 92, 45 ], stand: [ 282, - 4, 0, 0 ], open: 13 },
	{ id: 'palacio-nacional', lat: 19.432533, lon: - 99.131073, reach: 134, heading: 276.5, size: [ 216, 206 ], clear: [ - 22, - 100, 102, 100 ], flat: true, stand: [ 252, 69, 0, 0 ], open: 13 },
	{ id: 'palacio-postal', lat: 19.435629, lon: - 99.140295, reach: 42, heading: 279, size: [ 50, 80 ], clear: [ - 23, - 40, 25, 38 ], stand: [ 88, 31, 0, 0 ], open: 13 },
	{ id: 'angel-independencia', lat: 19.427002, lon: - 99.167669, reach: 32, heading: 63, size: [ 50, 50 ], clear: [ - 9, - 9, 9, 9 ], stand: [ 167, 6, 0, 0 ], open: 13 },
	{ id: 'monumento-revolucion', lat: 19.436174, lon: - 99.154621, reach: 34, heading: 9.5, size: [ 54, 54 ], clear: [ - 27, - 27, 27, 27 ], stand: [ 243, 76, 0, 0 ], open: 13 },
	{ id: 'museo-soumaya', lat: 19.440829, lon: - 99.204626, reach: 46, heading: 43, size: [ 62, 80 ], clear: [ - 31, - 39, 31, 40 ], stand: [ - 90, - 3, 0, 0 ], open: 13 },
	{ id: 'castillo-chapultepec', lat: 19.420486, lon: - 99.181797, reach: 85, heading: 72, size: [ 178, 60 ], clear: [ - 88, - 31, 88, 30 ], summit: true, stand: [ 223, - 14, 0, 0 ], open: 13 },
	{ id: 'torre-mayor', lat: 19.424327, lon: - 99.175285, reach: 47, heading: 153.5, size: [ 68, 78 ], clear: [ - 40, - 41, 40, 41 ], stand: [ 84, - 260, 0, 0 ], open: 13 },
	{ id: 'torre-reforma', lat: 19.424746, lon: - 99.174410, reach: 38, heading: 153, size: [ 74, 42 ], clear: [ - 20, - 19, 37, 21 ], stand: [ 86, - 210, 0, 0 ], open: 13 },
	{ id: 'torre-reforma-510', lat: 19.422819, lon: - 99.174800, reach: 31, heading: 327, size: [ 48, 50 ], clear: [ - 26, - 26, 26, 27 ], stand: [ 59, 262, 0, 0 ], open: 13 },
	{ id: 'basilica-guadalupe', lat: 19.484847, lon: - 99.117855, reach: 64, heading: 180, size: [ 100, 100 ], clear: [ - 50, - 50, 50, 50 ], flat: true, stand: [ 157, - 166, 0, 0 ], open: 13 },
	{ id: 'caballito', lat: 19.43640, lon: - 99.14930, reach: 10, heading: 200, size: [ 16, 16 ], clear: [ 0, 0, 0, 0 ], stand: [ 74, 14, 0, 0 ], open: 13 },
	{ id: 'bandera-zocalo', lat: 19.432617, lon: - 99.133209, reach: 27, heading: 60, size: [ 26, 9 ], clear: [ 0, 0, 0, 0 ] },
	{ id: 'diana-cazadora', lat: 19.425127, lon: - 99.171629, reach: 19, heading: 63, size: [ 30, 30 ], clear: [ 0, 0, 0, 0 ], stand: [ 85, 3, 0, 0 ], open: 13 },
	{ id: 'estela-de-luz', lat: 19.422941, lon: - 99.175853, reach: 16, heading: 63, size: [ 20, 30 ], clear: [ - 10, - 15, 10, 15 ], stand: [ 401, - 12, 0, 0 ], open: 13 },
	// Cape Town (models: scripts/blender/cape-town.py).
	{ id: 'city-hall-cape-town', lat: - 33.925396, lon: 18.42374, reach: 50, heading: 41.25, size: [ 55, 88 ], clear: [ - 28, - 44, 28, 44 ], stand: [ 134, 33 ], open: 16 },
	{ id: 'castle-of-good-hope', lat: - 33.925835, lon: 18.427833, reach: 130, heading: 328, size: [ 232, 223 ], clear: [ - 116, - 112, 116, 112 ], flat: true, stand: [ 138, - 41, 72, - 25 ], open: 16 },
	{ id: 'clock-tower-cape-town', lat: - 33.906479, lon: 18.422162, reach: 9, heading: 331, size: [ 10, 10 ], clear: [ - 7, - 7, 7, 7 ], stand: [ - 74, - 32 ], open: 16 },
	{ id: 'zeitz-mocaa', lat: - 33.908412, lon: 18.423004, reach: 40, heading: 353, size: [ 37, 62 ], clear: [ - 18, - 31, 18, 31 ], stand: [ 74, 202 ], open: 16 },
	{ id: 'green-point-lighthouse', lat: - 33.901424, lon: 18.399919, reach: 16, heading: 323.75, size: [ 21, 9 ], clear: [ - 10, - 4, 10, 4 ], stand: [ 63, - 9 ], open: 16 },
	{ id: 'cape-town-stadium', lat: - 33.903445, lon: 18.411148, reach: 150, heading: 340.25, size: [ 278, 266 ], clear: [ - 139, - 133, 139, 133 ], flat: true, stand: [ - 271, 60 ], open: 16 },
	{ id: 'cape-wheel', lat: - 33.90457, lon: 18.42062, reach: 20, heading: 100, size: [ 15, 40 ], clear: [ - 8, - 10, 8, 10 ], stand: [ 82, - 39 ], open: 16 },
	{ id: 'parliament-cape-town', lat: - 33.926615, lon: 18.418871, reach: 60, heading: 41, size: [ 84, 74 ], clear: [ - 42, - 37, 42, 37 ], flat: true, stand: [ - 118, - 20 ], open: 16 },
	{ id: 'south-african-museum', lat: - 33.928884, lon: 18.414986, reach: 60, heading: 41.5, size: [ 81, 80 ], clear: [ - 40, - 40, 40, 40 ], flat: true, stand: [ 85, - 30 ], open: 16 },
	{ id: 'groote-kerk', lat: - 33.924747, lon: 18.420944, reach: 30, heading: 39, size: [ 35, 45 ], clear: [ - 18, - 22, 18, 22 ], stand: [ - 42, 75 ], open: 16 },
	{ id: 'civic-centre-cape-town', lat: - 33.921208, lon: 18.429671, reach: 95, heading: 40, size: [ 183, 28 ], clear: [ - 92, - 14, 92, 14 ], stand: [ 14, 249 ], open: 16 },
	{ id: 'portside-tower', lat: - 33.916783, lon: 18.422142, reach: 55, heading: 42, size: [ 84, 73 ], clear: [ - 42, - 36, 42, 36 ], stand: [ - 280, - 67 ], open: 16 },
	{ id: 'mount-nelson', lat: - 33.931782, lon: 18.411395, reach: 90, heading: 37.25, size: [ 65, 170 ], clear: [ - 32, - 85, 32, 85 ], stand: [ 53, - 56 ], open: 16 },
	{ id: 'good-hope-centre', lat: - 33.926679, lon: 18.431438, reach: 85, heading: 4, size: [ 79, 144 ], clear: [ - 40, - 72, 40, 72 ], stand: [ - 18, 130 ], open: 16 },
	{ id: 'table-mountain-station', lat: - 33.957650, lon: 18.402961, reach: 20, heading: 180, size: [ 29, 16 ], clear: [ - 45, - 12, 16, 12 ], stand: [ 45, - 70 ], open: 16 },
	{ id: 'table-mountain-lower-station', lat: - 33.948388, lon: 18.40321, reach: 25, heading: 0, size: [ 24, 39 ], clear: [ - 12, - 20, 12, 20 ], stand: [ - 42, 104 ], open: 16 },
	{ id: 'rhodes-memorial', lat: - 33.952366, lon: 18.45907, reach: 40, heading: 96, size: [ 62, 34 ], clear: [ - 30, - 16, 4, 16 ], stand: [ 55, 14, 0, 0 ], open: 16 },
	// Melbourne (models: scripts/blender/melbourne.py).
	{ id: 'flinders-street-station', lat: - 37.818231, lon: 144.965675, reach: 190, heading: 340, size: [ 110, 322 ], clear: [ - 100, - 162, 16, 162 ], flat: true, stand: [ 17, 212, 0, 140 ], open: 16 },
	{ id: 'st-pauls-melbourne', lat: - 37.816783, lon: 144.967617, reach: 46, heading: 160.5, size: [ 83, 32 ], clear: [ - 42, - 16, 42, 16 ], stand: [ 380, 46 ], open: 16 },
	{ id: 'st-patricks-melbourne', lat: - 37.810133, lon: 144.976361, reach: 56, heading: 225.5, size: [ 99, 51 ], clear: [ - 50, - 26, 50, 26 ], stand: [ 235, - 34 ], open: 16 },
	{ id: 'royal-exhibition-building', lat: - 37.80463, lon: 144.97152, reach: 98, heading: 188, size: [ 96, 169 ], clear: [ - 48, - 84, 48, 84 ], flat: true, stand: [ 260, - 11 ], open: 16 },
	{ id: 'parliament-melbourne', lat: - 37.811124, lon: 144.973815, reach: 64, heading: 251, size: [ 82, 96 ], clear: [ - 41, - 48, 41, 48 ], flat: true, stand: [ 128, 6 ], open: 16 },
	{ id: 'shrine-of-remembrance', lat: - 37.830534, lon: 144.973447, reach: 46, heading: 340.5, size: [ 67, 57 ], clear: [ - 34, - 28, 34, 28 ], flat: true, stand: [ 156, - 1 ], open: 16 },
	{ id: 'mcg', lat: - 37.819982, lon: 144.983457, reach: 205, heading: 90, size: [ 300, 276 ], clear: [ - 150, - 138, 150, 138 ], flat: true, stand: [ 238, 157 ], open: 16 },
	{ id: 'state-library-victoria', lat: - 37.809711, lon: 144.965479, reach: 98, heading: 249.5, size: [ 169, 95 ], clear: [ - 84, - 48, 84, 48 ], flat: true, stand: [ 131, 59 ], open: 16 },
	{ id: 'melbourne-town-hall', lat: - 37.814995, lon: 144.966841, reach: 44, heading: 248, size: [ 65, 57 ], clear: [ - 32, - 28, 32, 28 ], stand: [ 50, - 138 ], open: 16 },
	{ id: 'ngv-international', lat: - 37.822605, lon: 144.968854, reach: 79, heading: 68.75, size: [ 74, 138 ], clear: [ - 37, - 69, 37, 69 ], flat: true, stand: [ 147, 138 ], open: 16 },
	{ id: 'federation-square', lat: - 37.817764, lon: 144.969273, reach: 147, heading: 90, size: [ 193, 173 ], clear: [ - 75, - 86, 118, 87 ], flat: true, stand: [ - 116, 28 ], open: 16 },
	{ id: 'arts-centre-melbourne', lat: - 37.821471, lon: 144.968432, reach: 61, heading: 90, size: [ 60, 105 ], clear: [ - 30, - 52, 30, 52 ], stand: [ 175, 339 ], open: 16 },
	{ id: 'hamer-hall', lat: - 37.820132, lon: 144.967982, reach: 45, heading: 40.75, size: [ 63, 63 ], clear: [ - 32, - 32, 32, 32 ], stand: [ 108, 120 ], open: 16 },
	{ id: 'eureka-tower', lat: - 37.821654, lon: 144.964708, reach: 66, heading: 320.25, size: [ 107, 76 ], clear: [ - 54, - 38, 54, 38 ], stand: [ - 78, - 348 ], open: 16 },
	{ id: 'australia-108', lat: - 37.823176, lon: 144.963935, reach: 42, heading: 43.25, size: [ 61, 56 ], clear: [ - 30, - 28, 30, 28 ], stand: [ 224, 327 ], open: 16 },
	{ id: 'rialto-towers', lat: - 37.818713, lon: 144.957478, reach: 64, heading: 160.25, size: [ 98, 82 ], clear: [ - 49, - 41, 49, 41 ], stand: [ 284, 45 ], open: 16 },
	{ id: 'southern-cross-station', lat: - 37.818449, lon: 144.952396, reach: 152, heading: 68.5, size: [ 218, 211 ], clear: [ - 100, - 104, 105, 104 ], stand: [ 140, 6 ], open: 16 },
	{ id: 'luna-park-melbourne', lat: - 37.867537, lon: 144.976711, reach: 106, heading: 22.6, size: [ 110, 90 ], clear: [ - 45, - 16, 27, 14 ], stand: [ 91, 31 ], open: 16 },
	{ id: 'palais-theatre', lat: - 37.86759, lon: 144.975986, reach: 44, heading: 22, size: [ 79, 37 ], clear: [ - 40, - 18, 40, 18 ], stand: [ 95, 25 ], open: 16 },
	{ id: 'forum-melbourne', lat: - 37.816471, lon: 144.969388, reach: 36, heading: 158.75, size: [ 59, 39 ], clear: [ - 30, - 20, 30, 20 ], stand: [ 80, - 34 ], open: 16 },
	{ id: 'brighton-boxes', lat: - 37.918250, lon: 144.986969, reach: 30, heading: 242.5, size: [ 6, 56 ], summit: 0.6, clear: [ - 6, - 30, 6, 30 ], stand: [ 13, - 38, 0, 8 ], open: 16 },
	{ id: 'brighton-boxes-2', as: 'brighton-boxes', lat: - 37.917781, lon: 144.986659, reach: 30, heading: 242.5, size: [ 6, 56 ], summit: 0.6, clear: [ - 6, - 30, 6, 30 ] },
	{ id: 'brighton-boxes-3', as: 'brighton-boxes', lat: - 37.918712, lon: 144.987252, reach: 30, heading: 246, size: [ 6, 56 ], summit: 0.6, clear: [ - 6, - 30, 6, 30 ] },
	{ id: 'brighton-boxes-4', as: 'brighton-boxes', lat: - 37.919283, lon: 144.987440, reach: 30, heading: 260.4, size: [ 6, 56 ], summit: 0.6, clear: [ - 6, - 30, 6, 30 ] },
	{ id: 'brighton-boxes-5', as: 'brighton-boxes', lat: - 37.919796, lon: 144.987529, reach: 30, heading: 265.8, size: [ 6, 56 ], summit: 0.6, clear: [ - 6, - 30, 6, 30 ] },
	{ id: 'brighton-boxes-6', as: 'brighton-boxes', lat: - 37.920304, lon: 144.987563, reach: 30, heading: 267.3, size: [ 6, 56 ], summit: 0.6, clear: [ - 6, - 30, 6, 30 ] },
	// São Paulo (models: scripts/blender/sao-paulo.py).
	{ id: 'masp', lat: - 23.561499, lon: - 46.655961, reach: 42, heading: 224.75, size: [ 31, 78 ], clear: [ - 16, - 39, 16, 39 ], flat: true, stand: [ 29, 97 ], open: 16 },
	{ id: 'copan', lat: - 23.546596, lon: - 46.644497, reach: 70, heading: 43.25, size: [ 125, 64 ], clear: [ - 62, - 32, 62, 32 ], stand: [ 129, - 134 ], open: 16 },
	{ id: 'catedral-da-se', lat: - 23.551284, lon: - 46.634376, reach: 61, heading: 23, size: [ 112, 48 ], clear: [ - 56, - 24, 56, 24 ], stand: [ 253, - 32 ], open: 16 },
	{ id: 'estacao-da-luz', lat: - 23.535098, lon: - 46.635318, reach: 87, heading: 15.5, size: [ 65, 162 ], clear: [ - 32, - 81, 32, 81 ], flat: true, stand: [ 54, - 111 ], open: 16 },
	{ id: 'theatro-municipal-sp', lat: - 23.545273, lon: - 46.638634, reach: 52, heading: 215.75, size: [ 89, 54 ], clear: [ - 44, - 27, 44, 27 ], stand: [ 105, - 32 ], open: 16 },
	{ id: 'altino-arantes', lat: - 23.545809, lon: - 46.634123, reach: 25, heading: 43.25, size: [ 46, 17 ], clear: [ - 23, - 8, 23, 8 ], stand: [ - 58, - 273 ], open: 16 },
	{ id: 'martinelli', lat: - 23.545526, lon: - 46.635244, reach: 40, heading: 30.25, size: [ 32, 73 ], clear: [ - 16, - 36, 16, 36 ], stand: [ 38, - 231 ], open: 16 },
	{ id: 'mercado-municipal-sp', lat: - 23.541741, lon: - 46.629421, reach: 93, heading: 291, size: [ 104, 154 ], clear: [ - 52, - 77, 52, 77 ], stand: [ - 47, 157 ], open: 16 },
	{ id: 'edificio-italia', lat: - 23.545515, lon: - 46.643616, reach: 35, heading: 347, size: [ 54, 45 ], clear: [ - 27, - 22, 27, 22 ], stand: [ 88, - 347 ], open: 16 },
	{ id: 'museu-paulista', lat: - 23.585577, lon: - 46.609717, reach: 64, heading: 354.25, size: [ 38, 123 ], clear: [ - 19, - 62, 19, 62 ], flat: true, stand: [ 125, - 30 ], open: 16 },
	{ id: 'pinacoteca', lat: - 23.534285, lon: - 46.633912, reach: 49, heading: 105.75, size: [ 59, 79 ], clear: [ - 30, - 40, 30, 40 ], stand: [ 99, - 3 ], open: 16 },
	{ id: 'auditorio-ibirapuera', lat: - 23.585644, lon: - 46.656586, reach: 52, heading: 328.75, size: [ 90, 52 ], clear: [ - 45, - 26, 45, 26 ], flat: true, stand: [ - 91, 118 ], open: 16 },
	{ id: 'oca', lat: - 23.586882, lon: - 46.655425, reach: 54, heading: 322, size: [ 76, 76 ], clear: [ - 38, - 38, 38, 38 ], flat: true, stand: [ 77, 7 ], open: 16 },
	{ id: 'obelisco-ibirapuera', lat: - 23.584741, lon: - 46.654738, reach: 16, heading: 20, size: [ 22, 22 ], clear: [ - 11, - 11, 11, 11 ], flat: true, stand: [ 187, 85 ], open: 16 },
	{ id: 'monumento-bandeiras', lat: - 23.58005, lon: - 46.660687, reach: 26, heading: 313.75, size: [ 50, 15 ], clear: [ - 25, - 8, 25, 8 ], flat: true, stand: [ 96, 46 ], open: 16 },
	{ id: 'hotel-unique', lat: - 23.581688, lon: - 46.666902, reach: 48, heading: 56.25, size: [ 95, 18 ], clear: [ - 48, - 9, 48, 9 ], stand: [ - 124, 50 ], open: 16 },
	{ id: 'ponte-estaiada', lat: - 23.6127995, lon: - 46.6989706, reach: 130, heading: 103, size: [ 240, 90 ], clear: [ - 8, - 40, 8, 40 ], stand: [ 57, 345 ], open: 16 },
	{ id: 'torii-liberdade', lat: - 23.557804, lon: - 46.635098, reach: 8, heading: 356.5, size: [ 3, 16 ], clear: [ 0, 0, 0, 0 ], stand: [ - 69, 1 ], open: 16 },
	// Buenos Aires (models: scripts/blender/buenos-aires.py).
	{ id: 'obelisco', lat: - 34.603709, lon: - 58.381629, reach: 19, heading: 0, size: [ 30, 30 ], clear: [ - 15, - 15, 15, 15 ], stand: [ 252, - 2, 0, 0 ], open: 13 },
	{ id: 'casa-rosada', lat: - 34.608168, lon: - 58.370273, reach: 67, heading: 268, size: [ 100, 110 ], clear: [ - 41, - 55, 50, 55 ], stand: [ 59, 55, 0, 0 ], open: 13 },
	{ id: 'congreso', lat: - 34.609826, lon: - 58.392678, reach: 69, heading: 85, size: [ 104, 112 ], clear: [ - 51, - 55, 48, 53 ], stand: [ 306, - 53, 0, 0 ], open: 13 },
	{ id: 'teatro-colon', lat: - 34.601093, lon: - 58.383186, reach: 60, heading: 267, size: [ 116, 64 ], clear: [ - 57, - 32, 58, 32 ], stand: [ 111, - 45, 0, 0 ], open: 13 },
	{ id: 'palacio-barolo', lat: - 34.609661, lon: - 58.385725, reach: 36, heading: 355, size: [ 66, 44 ], clear: [ - 33, - 22, 33, 22 ], stand: [ 83, - 244, 0, 0 ], open: 13 },
	{ id: 'kavanagh', lat: - 34.595412, lon: - 58.374699, reach: 36, heading: 86.5, size: [ 46, 66 ], clear: [ - 22, - 33, 23, 32 ], stand: [ 211, - 370, 0, 0 ], open: 13 },
	{ id: 'cabildo', lat: - 34.608804, lon: - 58.373677, reach: 21, heading: 87, size: [ 26, 38 ], clear: [ - 10, - 19, 13, 19 ], stand: [ 146, 20, 0, 0 ], open: 13 },
	{ id: 'catedral-buenos-aires', lat: - 34.607473, lon: - 58.373221, reach: 49, heading: 175.5, size: [ 96, 52 ], clear: [ - 47, - 30, 47, 30 ], stand: [ 146, 28, 0, 0 ], open: 13 },
	{ id: 'aguas-corrientes', lat: - 34.600331, lon: - 58.394982, reach: 64, heading: 358, size: [ 102, 100 ], clear: [ - 50, - 50, 51, 50 ], stand: [ 131, 48, 0, 0 ], open: 13 },
	{ id: 'facultad-derecho', lat: - 34.582483, lon: - 58.391851, reach: 80, heading: 209, size: [ 122, 130 ], clear: [ - 47, - 65, 61, 65 ], stand: [ 60, 59, 0, 0 ], open: 13 },
	{ id: 'bombonera', lat: - 34.635692, lon: - 58.364889, reach: 105, heading: 63, size: [ 136, 190 ], clear: [ - 57, - 94, 68, 94 ], flat: true, stand: [ 81, 3, 0, 0 ], open: 13 },
	{ id: 'floralis-generica', lat: - 34.58165, lon: - 58.39385, reach: 28, heading: 0, size: [ 44, 44 ], clear: [ 0, 0, 0, 0 ], stand: [ 108, - 58, 0, 0 ], open: 13 },
	{ id: 'planetario', lat: - 34.569648, lon: - 58.411724, reach: 32, heading: 0, size: [ 52, 50 ], clear: [ - 25, - 25, 26, 25 ], stand: [ 64, - 105, 0, 0 ], open: 13 },
	{ id: 'torre-monumental', lat: - 34.592182, lon: - 58.373740, reach: 10, heading: 33.5, size: [ 16, 16 ], clear: [ - 8, - 8, 8, 8 ], stand: [ 159, - 88, 0, 0 ], open: 13 },
	{ id: 'palacio-libertad', lat: - 34.603588, lon: - 58.369482, reach: 63, heading: 85, size: [ 82, 114 ], clear: [ - 40, - 58, 46, 58 ], stand: [ 127, 189, 0, 0 ], open: 24 },
	{ id: 'puente-de-la-mujer', lat: - 34.6079, lon: - 58.3651, reach: 72, heading: 80, size: [ 160, 8 ], clear: [ 0, 0, 0, 0 ], stand: [ 98, 52, - 10, 0 ], open: 20 },
	{ id: 'caminito', lat: - 34.6394, lon: - 58.3628, reach: 15, heading: 13, size: [ 12, 30 ], clear: [ - 6, - 15, 6, 15 ], stand: [ 16, - 38, 6, 0 ], open: 16 },
	// Dubai (models: scripts/blender/dubai.py).
	{ id: 'burj-khalifa', lat: 25.197213, lon: 55.274158, far: 900, reach: 90, heading: 7, size: [ 150, 160 ], clear: [ - 62, - 62, 40, 62 ], flat: true, stand: [ - 710, 246 ], open: 15 },
	{ id: 'burj-al-arab', lat: 25.141398, lon: 55.185212, far: 420, reach: 60, heading: 128, size: [ 110, 100 ], clear: [ - 48, - 45, 48, 45 ], flat: true, stand: [ 307, - 379 ], open: 15 },
	{ id: 'emirates-towers', lat: 25.217651, lon: 55.282974, far: 460, reach: 90, heading: 90, size: [ 180, 80 ], clear: [ - 85, - 54, 85, 52 ], flat: true, stand: [ 178, - 420 ], open: 15 },
	{ id: 'dubai-frame', lat: 25.235472, lon: 55.300374, far: 260, reach: 50, heading: 21.5, size: [ 22, 96 ], clear: [ - 10, - 46, 10, 46 ], flat: true, stand: [ - 410, - 185 ], open: 15 },
	{ id: 'museum-of-the-future', lat: 25.219081, lon: 55.2818, far: 190, reach: 70, heading: 39.5, size: [ 140, 60 ], clear: [ - 50, - 24, 50, 24 ], flat: true, stand: [ - 41, - 276 ], open: 15 },
	{ id: 'cayan-tower', lat: 25.086845, lon: 55.145171, far: 420, reach: 30, heading: 39.5, size: [ 46, 44 ], clear: [ - 18, - 18, 18, 18 ], stand: [ - 353, 81 ], open: 15 },
	{ id: 'atlantis', lat: 25.130453, lon: 55.117028, far: 330, reach: 150, heading: 38.5, size: [ 270, 126 ], clear: [ - 130, - 60, 130, 60 ], flat: true, stand: [ - 344, 54 ], open: 15 },
	{ id: 'ain-dubai', lat: 25.080052, lon: 55.123792, far: 420, reach: 130, heading: 78.5, size: [ 90, 260 ], clear: [ - 45, - 125, 45, 125 ], flat: true, stand: [ 487, 736 ], open: 15 },
	{ id: 'dubai-opera', lat: 25.195606, lon: 55.271982, far: 150, reach: 70, heading: 19.5, size: [ 80, 134 ], clear: [ - 36, - 60, 36, 60 ], flat: true, stand: [ - 102, 63 ], open: 15 },
	{ id: 'marriott-marquis', lat: 25.185705, lon: 55.258108, far: 520, reach: 80, heading: 39.5, size: [ 152, 60 ], clear: [ - 74, - 40, 74, 24 ], flat: true, stand: [ 615, 10 ], open: 15 },
	{ id: 'one-zaabeel', lat: 25.227438, lon: 55.291424, far: 420, reach: 140, heading: 96.8, size: [ 260, 80 ], clear: [ - 26, - 26, 134, 26 ], stand: [ - 22, 369 ], open: 15 },
	{ id: 'difc-gate', lat: 25.214557, lon: 55.281158, far: 130, reach: 40, heading: 28, size: [ 72, 72 ], clear: [ - 30, - 30, 30, 30 ], flat: true, stand: [ 170, 11 ], open: 15 },
	{ id: 'jumeirah-mosque', lat: 25.233931, lon: 55.265535, far: 80, reach: 34, heading: 83, size: [ 36, 52 ], clear: [ - 16, - 22, 16, 22 ], flat: true, stand: [ - 106, 97 ], open: 15 },
	// Hong Kong: scripts/blender/hong-kong.py.
	{ id: 'bank-of-china', lat: 22.279268, lon: 114.161569, far: 420, reach: 40, heading: 16, size: [ 54, 54 ], clear: [ - 25, - 25, 25, 25 ], flat: true, stand: [ - 264, 316 ], open: 15 },
	{ id: 'ifc2', lat: 22.285298, lon: 114.159277, far: 480, reach: 40, heading: 28.5, size: [ 58, 58 ], clear: [ - 27, - 27, 27, 27 ], stand: [ 96, 620 ], open: 15 },
	{ id: 'icc', lat: 22.303379, lon: 114.160226, far: 560, reach: 45, heading: 42, size: [ 74, 74 ], clear: [ - 40, - 40, 40, 40 ], stand: [ - 590, - 72 ], open: 15 },
	{ id: 'central-plaza', lat: 22.280007, lon: 114.173639, far: 420, reach: 40, heading: 85.5, size: [ 64, 56 ], clear: [ - 27, - 24, 27, 24 ], stand: [ - 145, - 329 ], open: 15 },
	{ id: 'hk-convention-centre', lat: 22.283459, lon: 114.173037, far: 260, reach: 140, heading: 5.5, size: [ 274, 174 ], clear: [ - 120, - 78, 126, 78 ], stand: [ - 137, - 218 ], open: 15 },
	{ id: 'the-center', lat: 22.284613, lon: 114.154728, far: 380, reach: 40, heading: 10.5, size: [ 56, 56 ], clear: [ - 26, - 26, 26, 26 ], stand: [ 260, 107 ], open: 15 },
	{ id: 'jardine-house', lat: 22.282999, lon: 114.159154, far: 240, reach: 32, heading: 32, size: [ 36, 54 ], clear: [ - 16, - 25, 16, 25 ], stand: [ - 155, 415 ], open: 15 },
	{ id: 'hopewell-centre', lat: 22.27467, lon: 114.171587, far: 280, reach: 30, heading: 81.5, size: [ 46, 46 ], clear: [ - 20, - 20, 20, 20 ], stand: [ - 482, 317 ], open: 15 },
	{ id: 'lippo-centre', lat: 22.279345, lon: 114.1635, far: 260, reach: 55, heading: 38, size: [ 52, 98 ], clear: [ - 24, - 46, 24, 46 ], stand: [ - 427, 119 ], open: 15 },
	{ id: 'hsbc-building', lat: 22.280288, lon: 114.159533, far: 240, reach: 40, heading: 14.5, size: [ 58, 68 ], clear: [ - 27, - 31, 27, 31 ], flat: true, stand: [ 226, 2 ], open: 15 },
	{ id: 'old-supreme-court', lat: 22.280911, lon: 114.160357, far: 130, reach: 40, heading: 16, size: [ 72, 40 ], clear: [ - 33, - 18, 33, 18 ], flat: true, stand: [ 154, - 21 ], open: 15 },
	{ id: 'hk-wheel', lat: 22.28535, lon: 114.16185, far: 160, reach: 34, heading: 28.5, size: [ 24, 56 ], clear: [ - 12, - 17, 12, 17 ], flat: true, stand: [ - 26, 147 ], open: 15 },
	{ id: 'tst-clock-tower', lat: 22.293592, lon: 114.169537, far: 110, reach: 10, heading: 42.5, size: [ 9, 9 ], clear: [ - 4, - 4, 4, 4 ], flat: true, stand: [ 116, - 110 ], open: 15 },
	{ id: 'hk-cultural-centre', lat: 22.293701, lon: 114.17021, far: 170, reach: 75, heading: 85.5, size: [ 126, 116 ], clear: [ - 58, - 54, 58, 54 ], flat: true, stand: [ - 55, - 111 ], open: 15 },
	{ id: 'hk-space-museum', lat: 22.294268, lon: 114.172025, far: 100, reach: 26, heading: 85.5, size: [ 44, 44 ], clear: [ - 19, - 19, 19, 19 ], flat: true, stand: [ 80, - 33 ], open: 15 },
	{ id: 'peak-tower', lat: 22.271256, lon: 114.149985, far: 120, reach: 36, heading: 5.5, size: [ 28, 70 ], clear: [ - 13, - 32, 13, 32 ], flat: true, stand: [ 107, 41 ], open: 15 },
	// Singapore: scripts/blender/singapore.py.
	{ id: 'marina-bay-sands', lat: 1.28369, lon: 103.860667, far: 700, reach: 180, heading: 25.5, size: [ 344, 80 ], clear: [ - 150, - 34, 125, 40 ], flat: true, stand: [ - 451, - 545 ], open: 15 },
	{ id: 'artscience-museum', lat: 1.286316, lon: 103.859375, far: 240, reach: 45, heading: 87, size: [ 80, 80 ], clear: [ - 28, - 28, 28, 28 ], flat: true, stand: [ - 68, 158 ], open: 15 },
	{ id: 'merlion', lat: 1.28681, lon: 103.854535, far: 90, reach: 12, heading: 110, size: [ 14, 14 ], clear: [ - 4, - 4, 4, 4 ], flat: true, stand: [ 4, 71 ], open: 15 },
	{ id: 'esplanade', lat: 1.28979, lon: 103.85537, far: 260, reach: 90, heading: 68, size: [ 150, 130 ], clear: [ - 68, - 62, 68, 62 ], stand: [ 100, - 115 ], open: 15 },
	{ id: 'singapore-flyer', lat: 1.289313, lon: 103.863242, far: 420, reach: 85, heading: 52, size: [ 150, 100 ], clear: [ - 82, - 50, 82, 50 ], flat: true, stand: [ 361, - 285 ], open: 15 },
	{ id: 'supertree-grove', lat: 1.28194, lon: 103.863933, far: 260, reach: 85, heading: 0, size: [ 140, 150 ], clear: [ - 80, - 65, 62, 75 ], flat: true, stand: [ - 234, - 23 ], open: 15 },
	{ id: 'flower-dome', lat: 1.284526, lon: 103.864526, far: 260, reach: 70, heading: 0, size: [ 106, 126 ], clear: [ - 48, - 60, 48, 66 ], flat: true, stand: [ - 183, - 116 ], open: 15 },
	{ id: 'cloud-forest', lat: 1.283883, lon: 103.866036, far: 280, reach: 60, heading: 85.5, size: [ 100, 94 ], clear: [ - 46, - 43, 46, 43 ], flat: true, stand: [ - 188, 49 ], open: 15 },
	{ id: 'fullerton-hotel', lat: 1.286219, lon: 103.853051, far: 220, reach: 65, heading: 26, size: [ 124, 82 ], clear: [ - 56, - 37, 56, 37 ], flat: true, stand: [ - 87, 21 ], open: 15 },
	{ id: 'sg-national-gallery', lat: 1.29023, lon: 103.85147, far: 260, reach: 120, heading: 29.5, size: [ 222, 76 ], clear: [ - 105, - 32, 105, 34 ], flat: true, stand: [ 105, - 32 ], open: 15 },
	{ id: 'raffles-hotel', lat: 1.294965, lon: 103.854248, far: 200, reach: 64, heading: 34.5, size: [ 46, 126 ], clear: [ - 18, - 55, 18, 55 ], flat: true, stand: [ - 6, 88 ], open: 15 },
	{ id: 'sultan-mosque', lat: 1.302235, lon: 103.858982, far: 190, reach: 34, heading: 24.5, size: [ 56, 62 ], clear: [ - 26, - 31, 26, 31 ], flat: true, stand: [ - 194, - 81 ], open: 15 },
	{ id: 'buddha-tooth-temple', lat: 1.281486, lon: 103.844235, far: 180, reach: 44, heading: 28.5, size: [ 34, 80 ], clear: [ - 15, - 37, 15, 37 ], flat: true, stand: [ - 113, - 25 ], open: 15 },
	{ id: 'st-andrews-cathedral', lat: 1.292322, lon: 103.852223, far: 230, reach: 42, heading: 35, size: [ 76, 64 ], clear: [ - 38, - 28, 34, 28 ], flat: true, stand: [ - 123, - 75 ], open: 15 },
	{ id: 'old-hill-street', lat: 1.290779, lon: 103.848033, far: 220, reach: 62, heading: 28, size: [ 104, 100 ], clear: [ - 48, - 46, 48, 46 ], flat: true, stand: [ 58, 67 ], open: 15 },
	// Seoul: scripts/blender/seoul.py.
	{ id: 'lotte-world-tower', lat: 37.512545, lon: 127.10266, far: 700, reach: 60, heading: 68.5, size: [ 76, 76 ], clear: [ - 36, - 36, 36, 36 ], flat: true, stand: [ 499, 28 ], open: 15 },
	{ id: 'n-seoul-tower', lat: 37.551274, lon: 126.98819, far: 500, reach: 40, heading: 74.5, size: [ 70, 64 ], clear: [ - 31, - 28, 31, 28 ], flat: true, stand: [ 443, - 369 ], open: 15 },
	{ id: '63-building', lat: 37.519848, lon: 126.940248, far: 420, reach: 40, heading: 51.5, size: [ 66, 46 ], clear: [ - 30, - 20, 30, 20 ], flat: true, stand: [ - 18, - 382 ], open: 15 },
	{ id: 'trade-tower', lat: 37.510327, lon: 127.061021, far: 420, reach: 42, heading: 67, size: [ 70, 52 ], clear: [ - 30, - 21, 30, 21 ], flat: true, stand: [ 443, 34 ], open: 15 },
	{ id: 'gwanghwamun', lat: 37.575928, lon: 126.976817, far: 220, reach: 30, heading: 1, size: [ 26, 54 ], clear: [ - 7, - 24, 7, 24 ], flat: true, stand: [ - 106, - 3 ], open: 15 },
	{ id: 'geunjeongjeon', lat: 37.578545, lon: 126.97699, far: 220, reach: 34, heading: 2, size: [ 44, 50 ], clear: [ - 15, - 20, 15, 20 ], flat: true, stand: [ - 22, 234 ], open: 15 },
	{ id: 'sungnyemun', lat: 37.559989, lon: 126.975362, far: 220, reach: 24, heading: 43, size: [ 24, 38 ], clear: [ - 10, - 17, 10, 17 ], flat: true, stand: [ 93, - 40 ], open: 15 },
	{ id: 'heunginjimun', lat: 37.571129, lon: 127.009754, far: 220, reach: 36, heading: 80.5, size: [ 46, 56 ], clear: [ - 21, - 26, 21, 26 ], flat: true, stand: [ - 58, - 26 ], open: 15 },
	{ id: 'ddp', lat: 37.56702, lon: 127.009439, far: 300, reach: 150, heading: 75.5, size: [ 186, 258 ], clear: [ - 88, - 124, 88, 124 ], flat: true, stand: [ - 89, 142 ], open: 15 },
	{ id: 'seoul-library', lat: 37.566364, lon: 126.977877, far: 220, reach: 48, heading: 0.5, size: [ 46, 84 ], clear: [ - 19, - 39, 19, 39 ], flat: true, stand: [ - 31, 119 ], open: 15 },
	{ id: 'seoul-city-hall', lat: 37.566692, lon: 126.978422, far: 260, reach: 60, heading: 89.5, size: [ 110, 52 ], clear: [ - 51, - 23, 51, 23 ], flat: true, stand: [ 11, 179 ], open: 15 },
	{ id: 'old-seoul-station', lat: 37.555991, lon: 126.97161, far: 240, reach: 75, heading: 89.5, size: [ 34, 142 ], clear: [ - 12, - 67, 12, 67 ], flat: true, stand: [ 47, 150 ], open: 15 },
	{ id: 'blue-house', lat: 37.58649, lon: 126.97484, far: 240, reach: 70, heading: 83, size: [ 118, 84 ], clear: [ - 54, - 36, 54, 36 ], flat: true, stand: [ 6, 155 ], open: 15 },
	{ id: 'jongno-tower', lat: 37.570746, lon: 126.983619, far: 300, reach: 40, heading: 26.5, size: [ 50, 72 ], clear: [ - 20, - 32, 20, 32 ], flat: true, stand: [ 195, 284 ], open: 15 },
	{ id: 'myeongdong-cathedral', lat: 37.563274, lon: 126.98733, far: 220, reach: 38, heading: 60, size: [ 34, 64 ], clear: [ - 13, - 28, 13, 28 ], flat: true, stand: [ 43, - 227 ], open: 15 },
	{ id: 'national-assembly', lat: 37.531873, lon: 126.914308, far: 320, reach: 100, heading: 145.5, size: [ 100, 136 ], clear: [ - 46, - 66, 46, 66 ], flat: true, stand: [ 197, 118 ], open: 15 },
	{ id: 'king-sejong', lat: 37.5726, lon: 126.9769, far: 90, reach: 8, heading: 1, size: [ 10, 10 ], clear: [ - 4, - 4, 4, 4 ], flat: true, stand: [ - 66, 15 ], open: 15 },
	{ id: 'admiral-yi', lat: 37.57103, lon: 126.97695, far: 100, reach: 8, heading: 1, size: [ 14, 10 ], clear: [ - 5, - 4, 5, 4 ], flat: true, stand: [ - 66, 30 ], open: 15 },
	// Shanghai (models: scripts/blender/shanghai.py).
	{ id: 'shanghai-tower', lat: 31.235533, lon: 121.501215, reach: 48, heading: 61.5, size: [ 96, 94 ], clear: [ - 46, - 48, 49, 46 ], stand: [ - 18, 993 ], open: 14, flat: true },
	{ id: 'swfc', lat: 31.236578, lon: 121.503041, reach: 45, heading: 40, size: [ 89, 89 ], clear: [ - 45, - 45, 45, 45 ], stand: [ - 403, 781 ], open: 14, flat: true },
	{ id: 'jin-mao', lat: 31.23725, lon: 121.501401, reach: 39, heading: 44, size: [ 78, 78 ], clear: [ - 40, - 40, 40, 40 ], stand: [ - 51, 583 ], open: 14, flat: true },
	{ id: 'oriental-pearl', lat: 31.241899, lon: 121.495259, reach: 56, heading: 110, size: [ 99, 112 ], clear: [ - 49, - 57, 51, 38 ], stand: [ 554, 134 ], open: 14, flat: true },
	{ id: 'bund-dome', lat: 31.237953, lon: 121.485367, reach: 45, heading: 80, size: [ 63, 89 ], clear: [ - 32, - 45, 32, 45 ], stand: [ 116, 57 ], open: 14, flat: true },
	{ id: 'bund-customs-house', lat: 31.238614, lon: 121.485435, reach: 48, heading: 83.5, size: [ 95, 40 ], clear: [ - 48, - 21, 16, 21 ], stand: [ 114, 279 ], open: 14, flat: true },
	{ id: 'bund-green-pyramid', lat: 31.241216, lon: 121.484555, reach: 71, heading: 78.5, size: [ 141, 77 ], clear: [ - 72, - 40, 72, 39 ], stand: [ 158, 44, 30, 20 ], open: 14, flat: true },
	{ id: 'yu-garden-bazaar', lat: 31.227434, lon: 121.492551, reach: 17, heading: 74, size: [ 29, 33 ], clear: [ - 15, - 17, 15, 17 ], stand: [ 15, - 111 ], open: 14, flat: true },
	{ id: 'jingan-temple', lat: 31.223266, lon: 121.445757, reach: 35, heading: 159, size: [ 69, 49 ], clear: [ - 40, - 70, 100, 30 ], stand: [ 86, 0 ], open: 14, flat: true },
	{ id: 'longhua-pagoda', lat: 31.175616, lon: 121.447346, reach: 9, heading: 180, size: [ 18, 18 ], clear: [ - 10, - 10, 10, 10 ], stand: [ 4, - 148 ], open: 14, flat: true },
	{ id: 'xujiahui-cathedral', lat: 31.192974, lon: 121.431497, reach: 41, heading: 93.5, size: [ 82, 49 ], clear: [ - 38, - 25, 42, 25 ], stand: [ 75, 112, 20, 0 ], open: 14, flat: true },
	{ id: 'shanghai-museum', lat: 31.230259, lon: 121.470927, reach: 47, heading: 53, size: [ 94, 82 ], clear: [ - 43, - 42, 48, 42 ], stand: [ 95, 107 ], open: 14, flat: true },
	{ id: 'tomorrow-square', lat: 31.232475, lon: 121.46501, reach: 56, heading: 60, size: [ 79, 111 ], clear: [ - 40, - 25, 39, 56 ], stand: [ - 387, - 262 ], open: 14, flat: true },
	{ id: 'great-world', lat: 31.230381, lon: 121.47433, reach: 76, heading: 275, size: [ 108, 152 ], clear: [ - 55, - 77, 15, 50 ], stand: [ 173, - 104 ], open: 14, flat: true },
	{ id: 'exhibition-centre', lat: 31.226145, lon: 121.448466, reach: 109, heading: 156.5, size: [ 134, 218 ], clear: [ - 60, - 112, 70, 112 ], stand: [ 92, 12 ], open: 14, flat: true },
	// Beijing (models: scripts/blender/beijing.py).
	{ id: 'tiananmen', lat: 39.907337, lon: 116.391265, reach: 59, heading: 178, size: [ 69, 118 ], clear: [ - 21, - 262, 85, 262 ], stand: [ 131, 33 ], open: 14, flat: true },
	{ id: 'meridian-gate', lat: 39.91212, lon: 116.391011, reach: 65, heading: 178, size: [ 112, 129 ], clear: [ - 57, - 65, 56, 65 ], stand: [ 252, 13 ], open: 14, flat: true },
	{ id: 'hall-of-supreme-harmony', lat: 39.915896, lon: 116.390812, reach: 57, heading: 178, size: [ 88, 113 ], clear: [ - 33, - 66, 92, 66 ], stand: [ 130, - 3 ], open: 14, flat: true },
	{ id: 'gate-of-divine-might', lat: 39.920924, lon: 116.390574, reach: 58, heading: 178, size: [ 27, 115 ], clear: [ - 14, - 58, 15, 59 ], stand: [ - 119, - 36 ], open: 14, flat: true },
	{ id: 'palace-corner-tower', lat: 39.920749, lon: 116.386372, reach: 11, heading: 178, size: [ 21, 21 ], clear: [ - 11, - 11, 11, 11 ], stand: [ - 118, 17 ], open: 14, flat: true },
	{ id: 'zhengyangmen', lat: 39.899185, lon: 116.391617, reach: 48, heading: 178, size: [ 32, 95 ], clear: [ - 24, - 80, 82, 99 ], stand: [ 59, 135 ], open: 14, flat: true },
	{ id: 'zhengyangmen-arrow-tower', lat: 39.89797, lon: 116.39166, reach: 28, heading: 178, size: [ 32, 55 ], clear: [ - 17, - 28, 17, 29 ], stand: [ 99, - 6 ], open: 14, flat: true },
	{ id: 'beijing-drum-tower', lat: 39.93935, lon: 116.389744, reach: 29, heading: 178, size: [ 40, 57 ], clear: [ - 21, - 29, 21, 30 ], stand: [ 169, 2 ], open: 14, flat: true },
	{ id: 'beijing-bell-tower', lat: 39.941022, lon: 116.38964, reach: 16, heading: 178, size: [ 32, 32 ], clear: [ - 17, - 17, 17, 17 ], stand: [ 126, - 10 ], open: 14, flat: true },
	{ id: 'hall-of-prayer', lat: 39.88225, lon: 116.406622, reach: 48, heading: 178, size: [ 96, 96 ], clear: [ - 49, - 49, 49, 49 ], stand: [ 82, 0 ], open: 14, flat: true },
	{ id: 'white-dagoba', lat: 39.924423, lon: 116.383024, reach: 10, heading: 177, size: [ 19, 19 ], clear: [ - 11, - 11, 11, 11 ], stand: [ 100, 40 ], open: 14, summit: true },
	{ id: 'great-hall-of-the-people', lat: 39.903455, lon: 116.387283, reach: 167, heading: 88, size: [ 216, 334 ], clear: [ - 103, - 168, 109, 168 ], stand: [ 190, - 20, 60, 0 ], open: 14, flat: true },
	{ id: 'national-museum-of-china', lat: 39.903717, lon: 116.39545, reach: 166, heading: 268, size: [ 200, 332 ], clear: [ - 101, - 167, 122, 167 ], stand: [ 156, 1 ], open: 14, flat: true },
	{ id: 'mausoleum-of-mao-zedong', lat: 39.901116, lon: 116.391542, reach: 59, heading: 358, size: [ 118, 104 ], clear: [ - 60, - 53, 60, 53 ], stand: [ 140, 1 ], open: 14, flat: true },
	{ id: 'peoples-heroes-monument', lat: 39.903197, lon: 116.391424, reach: 31, heading: 358, size: [ 61, 54 ], clear: [ - 32, - 28, 32, 28 ], stand: [ 110, 30 ], open: 14, flat: true },
	{ id: 'beijing-egg', lat: 39.903345, lon: 116.383551, reach: 107, heading: 88.5, size: [ 213, 143 ], clear: [ - 107, - 72, 107, 72 ], stand: [ 0, 119 ], open: 14, flat: true },
	{ id: 'cctv-headquarters', lat: 39.913812, lon: 116.457967, reach: 85, heading: 0, size: [ 169, 169 ], clear: [ - 85, - 85, 85, 85 ], stand: [ 411, 200 ], open: 14, flat: true },
	{ id: 'citic-tower', lat: 39.911499, lon: 116.460236, reach: 40, heading: 89.5, size: [ 79, 79 ], clear: [ - 41, - 41, 41, 41 ], stand: [ - 61, 698 ], open: 14, flat: true },
	{ id: 'birds-nest', lat: 39.991416, lon: 116.39044, reach: 164, heading: 0, size: [ 327, 275 ], clear: [ - 164, - 138, 164, 138 ], stand: [ 35, 258 ], open: 14, flat: true },
	{ id: 'water-cube', lat: 39.991578, lon: 116.384172, reach: 90, heading: 87.5, size: [ 180, 180 ], clear: [ - 91, - 91, 91, 91 ], stand: [ - 194, 14 ], open: 14, flat: true },
	{ id: 'galaxy-soho', lat: 39.91927, lon: 116.426872, reach: 113, heading: 90, size: [ 130, 225 ], clear: [ - 65, - 111, 66, 113 ], stand: [ - 143, - 2 ], open: 14, flat: true },
	{ id: 'beijing-railway-station', lat: 39.90229, lon: 116.421034, reach: 114, heading: 359, size: [ 89, 228 ], clear: [ - 42, - 115, 46, 115 ], stand: [ 163, - 2 ], open: 14, flat: true },
	{ id: 'palace-corner-tower-sw', as: 'palace-corner-tower', lat: 39.912344, lon: 116.386763, reach: 11, heading: 178, size: [ 21, 21 ], clear: [ - 11, - 11, 11, 11 ], stand: [ 22, - 107 ], open: 14, flat: true },
	{ id: 'palace-corner-tower-se', as: 'palace-corner-tower', lat: 39.912628, lon: 116.395249, reach: 11, heading: 178, size: [ 21, 21 ], clear: [ - 11, - 11, 11, 11 ], stand: [ 23, 79 ], open: 14, flat: true },
	{ id: 'palace-corner-tower-ne', as: 'palace-corner-tower', lat: 39.921097, lon: 116.394844, reach: 11, heading: 178, size: [ 21, 21 ], clear: [ - 11, - 11, 11, 11 ], stand: [ 25, - 89 ], open: 14, flat: true },
	{ id: 'palace-wall-n1', as: 'palace-wall', lat: 39.920823, lon: 116.388175, reach: 10, heading: 356.9, size: [ 10, 300 ], clear: [ - 6, - 151, 16, 151 ], summit: true, most: 4000 },
	{ id: 'palace-wall-n2', as: 'palace-wall', lat: 39.921021, lon: 116.392999, reach: 10, heading: 356.9, size: [ 10, 300 ], clear: [ - 6, - 151, 16, 151 ], summit: true, most: 4000 },
	{ id: 'palace-wall-s1', as: 'palace-wall', lat: 39.912568, lon: 116.393468, reach: 10, heading: 177.5, size: [ 10, 300 ], clear: [ - 6, - 151, 16, 151 ], summit: true, most: 4000 },
	{ id: 'palace-wall-s2', as: 'palace-wall', lat: 39.912404, lon: 116.388544, reach: 10, heading: 177.5, size: [ 10, 300 ], clear: [ - 6, - 151, 16, 151 ], summit: true, most: 4000 },
	{ id: 'palace-west-gate', as: 'palace-side-gate', lat: 39.913431, lon: 116.386712, reach: 26, heading: 268, size: [ 24, 51 ], clear: [ - 13, - 27, 13, 27 ], stand: [ 125, - 5 ], open: 14, flat: true },
	{ id: 'palace-wall-w1', as: 'palace-wall-short', lat: 39.912811, lon: 116.386741, reach: 10, heading: 268, size: [ 10, 100 ], clear: [ - 6, - 51, 16, 51 ], summit: true, most: 4000 },
	{ id: 'palace-wall-w2', as: 'palace-wall', lat: 39.914959, lon: 116.386641, reach: 10, heading: 268, size: [ 10, 300 ], clear: [ - 6, - 151, 16, 151 ], summit: true, most: 4000 },
	{ id: 'palace-wall-w3', as: 'palace-wall', lat: 39.917656, lon: 116.386516, reach: 10, heading: 268, size: [ 10, 300 ], clear: [ - 6, - 151, 16, 151 ], summit: true, most: 4000 },
	{ id: 'palace-wall-w4', as: 'palace-wall-short', lat: 39.919435, lon: 116.386433, reach: 10, heading: 268, size: [ 10, 100 ], clear: [ - 6, - 51, 16, 51 ], summit: true, most: 4000 },
	{ id: 'palace-wall-w5', as: 'palace-wall-short', lat: 39.920228, lon: 116.386396, reach: 10, heading: 268, size: [ 10, 100 ], clear: [ - 6, - 51, 16, 51 ], summit: true, most: 4000 },
	{ id: 'palace-east-gate', as: 'palace-side-gate', lat: 39.913697, lon: 116.395198, reach: 26, heading: 87.9, size: [ 24, 51 ], clear: [ - 13, - 27, 13, 27 ], stand: [ 111, - 5 ], open: 14, flat: true },
	{ id: 'palace-wall-e1', as: 'palace-wall-short', lat: 39.913095, lon: 116.395227, reach: 10, heading: 87.9, size: [ 10, 100 ], clear: [ - 6, - 51, 16, 51 ], summit: true, most: 4000 },
	{ id: 'palace-wall-e2', as: 'palace-wall', lat: 39.915225, lon: 116.395125, reach: 10, heading: 87.9, size: [ 10, 300 ], clear: [ - 6, - 151, 16, 151 ], summit: true, most: 4000 },
	{ id: 'palace-wall-e3', as: 'palace-wall', lat: 39.917921, lon: 116.394996, reach: 10, heading: 87.9, size: [ 10, 300 ], clear: [ - 6, - 151, 16, 151 ], summit: true, most: 4000 },
	{ id: 'palace-wall-e4', as: 'palace-wall-short', lat: 39.919701, lon: 116.394911, reach: 10, heading: 87.9, size: [ 10, 100 ], clear: [ - 6, - 51, 16, 51 ], summit: true, most: 4000 },
	{ id: 'palace-wall-e5', as: 'palace-wall-short', lat: 39.920576, lon: 116.394869, reach: 10, heading: 87.9, size: [ 10, 100 ], clear: [ - 6, - 51, 16, 51 ], summit: true, most: 4000 },
	// Bangkok (models: scripts/blender/bangkok.py).
	{ id: 'wat-arun', lat: 13.743697, lon: 100.488904, reach: 33, heading: 26.5, size: [ 66, 66 ], clear: [ - 34, - 66, 132, 34 ], stand: [ 100, - 30 ], open: 14, flat: true },
	{ id: 'chakri-maha-prasat', lat: 13.750052, lon: 100.491277, reach: 47, heading: 86.5, size: [ 93, 36 ], clear: [ - 47, - 17, 47, 19 ], stand: [ 12, - 58 ], open: 14, flat: true },
	{ id: 'wat-phra-kaew', lat: 13.751514, lon: 100.492624, reach: 74, heading: 85, size: [ 143, 148 ], clear: [ - 72, - 75, 72, 75 ], stand: [ 52, - 110 ], open: 14, flat: true },
	{ id: 'loha-prasat', lat: 13.754838, lon: 100.504207, reach: 21, heading: 14.5, size: [ 42, 42 ], clear: [ - 22, - 22, 30, 58 ], stand: [ 2, 74 ], open: 14, flat: true },
	{ id: 'phra-sumen-fort', lat: 13.76399, lon: 100.495764, reach: 19, heading: 0, size: [ 38, 38 ], clear: [ - 20, - 20, 20, 20 ], stand: [ - 57, - 53 ], open: 14, flat: true },
	{ id: 'giant-swing', lat: 13.7519, lon: 100.5013, reach: 9, heading: 7, size: [ 18, 18 ], clear: [ - 10, - 10, 10, 10 ], stand: [ 121, - 37 ], open: 14, flat: true },
	{ id: 'golden-mount', lat: 13.753853, lon: 100.506698, reach: 42, heading: 86.5, size: [ 84, 81 ], clear: [ - 45, - 45, 45, 45 ], stand: [ 171, - 38 ], open: 14, flat: true },
	{ id: 'marble-temple', lat: 13.766528, lon: 100.51415, reach: 35, heading: 113, size: [ 69, 40 ], clear: [ - 35, - 21, 62, 37 ], stand: [ 66, 0 ], open: 14, flat: true },
	{ id: 'wat-suthat', lat: 13.75106, lon: 100.501056, reach: 57, heading: 7, size: [ 114, 93 ], clear: [ - 58, - 47, 58, 48 ], stand: [ 126, - 24 ], open: 14, flat: true },
	{ id: 'golden-buddha-temple', lat: 13.7377, lon: 100.513471, reach: 31, heading: 81, size: [ 62, 36 ], clear: [ - 19, - 19, 32, 19 ], stand: [ 57, 21 ], open: 14, flat: true },
	{ id: 'ananta-samakhom', lat: 13.771701, lon: 100.5131, reach: 52, heading: 203.5, size: [ 71, 104 ], clear: [ - 26, - 53, 36, 53 ], stand: [ 192, 27 ], open: 14, flat: true },
	{ id: 'democracy-monument', lat: 13.756683, lon: 100.50184, reach: 20, heading: 12, size: [ 40, 40 ], clear: [ - 21, - 21, 21, 21 ], stand: [ 81, 4 ], open: 14, flat: true },
	{ id: 'victory-monument', lat: 13.76493, lon: 100.538284, reach: 17, heading: 0, size: [ 34, 34 ], clear: [ - 18, - 18, 18, 18 ], stand: [ 167, 85 ], open: 14, flat: true },
	{ id: 'hua-lamphong-station', lat: 13.739165, lon: 100.516679, reach: 74, heading: 188, size: [ 148, 81 ], clear: [ - 215, - 40, 64, 40 ], stand: [ 99, 15 ], open: 14, flat: true },
	{ id: 'bangkok-chinatown-gate', lat: 13.7375, lon: 100.513, reach: 13, heading: 0, size: [ 9, 25 ], clear: [ - 5, - 13, 6, 14 ], stand: [ 71, - 6 ], open: 14, flat: true },
	{ id: 'mahanakhon', lat: 13.723363, lon: 100.528238, reach: 41, heading: 70, size: [ 67, 81 ], clear: [ - 34, - 41, 21, 31 ], stand: [ - 8, - 396 ], open: 14, flat: true },
	{ id: 'baiyoke-tower', lat: 13.754541, lon: 100.540393, reach: 45, heading: 22.5, size: [ 89, 55 ], clear: [ - 45, - 28, 45, 28 ], stand: [ - 50, - 480 ], open: 14, flat: true },
	{ id: 'state-tower', lat: 13.721557, lon: 100.517047, reach: 63, heading: 18.5, size: [ 125, 67 ], clear: [ - 58, - 34, 63, 25 ], stand: [ 135, 278 ], open: 14, flat: true },
	{ id: 'mahakan-fort', as: 'phra-sumen-fort', lat: 13.755619, lon: 100.50552, reach: 19, heading: 0, size: [ 38, 38 ], clear: [ - 20, - 20, 20, 20 ], stand: [ 52, - 44 ], open: 14, flat: true },
	// Cairo (models: scripts/blender/cairo.py).
	{ id: 'cairo-tower', lat: 30.04603, lon: 31.224314, reach: 14, heading: 0, size: [ 28, 28 ], clear: [ - 15, - 15, 15, 15 ], stand: [ - 219, 178 ], open: 14, flat: true },
	{ id: 'egyptian-museum', lat: 30.047847, lon: 31.233597, reach: 65, heading: 89.5, size: [ 127, 130 ], clear: [ - 64, - 64, 64, 66 ], stand: [ 31, 85 ], open: 14, flat: true },
	{ id: 'mogamma', lat: 30.042766, lon: 31.234947, reach: 70, heading: 13.5, size: [ 62, 139 ], clear: [ - 15, - 70, 90, 71 ], stand: [ 139, - 22 ], open: 14, flat: true },
	{ id: 'abdeen-palace', lat: 30.04237, lon: 31.246868, reach: 156, heading: 29, size: [ 312, 157 ], clear: [ - 157, - 79, 157, 54 ], stand: [ - 26, - 106 ], open: 14, flat: true },
	{ id: 'ramses-station', lat: 30.063236, lon: 31.246931, reach: 94, heading: 62.5, size: [ 188, 60 ], clear: [ - 95, - 25, 95, 31 ], stand: [ - 147, 68 ], open: 14, flat: true },
	{ id: 'maspero', lat: 30.053484, lon: 31.23113, reach: 90, heading: 47, size: [ 180, 92 ], clear: [ - 91, - 47, 91, 45 ], stand: [ - 383, - 286 ], open: 14, flat: true },
	{ id: 'cairo-foreign-ministry', lat: 30.055466, lon: 31.2299, reach: 24, heading: 69.5, size: [ 47, 47 ], clear: [ - 25, - 25, 25, 25 ], stand: [ 297, 266 ], open: 14, flat: true },
	{ id: 'baron-palace', lat: 30.08672, lon: 31.33022, reach: 27, heading: 0, size: [ 54, 51 ], clear: [ - 27, - 27, 28, 27 ], stand: [ - 71, 54 ], open: 14, flat: true },
	{ id: 'mosque-of-muhammad-ali', lat: 30.02905, lon: 31.259646, reach: 57, heading: 43, size: [ 55, 114 ], clear: [ - 29, - 58, 29, 53 ], stand: [ 100, - 3 ], open: 14, flat: true },
	{ id: 'mosque-of-sultan-hassan', lat: 30.03227, lon: 31.256292, reach: 78, heading: 46.5, size: [ 99, 156 ], clear: [ - 38, - 78, 50, 79 ], stand: [ 114, - 195 ], open: 14, flat: true },
	{ id: 'al-rifai-mosque', lat: 30.032841, lon: 31.257098, reach: 45, heading: 42, size: [ 86, 89 ], clear: [ - 44, - 45, 39, 46 ], stand: [ - 85, 109 ], open: 14, flat: true },
	{ id: 'al-azhar-mosque', lat: 30.045758, lon: 31.262713, reach: 62, heading: 34.5, size: [ 100, 124 ], clear: [ - 51, - 63, 51, 62 ], stand: [ 22, - 105 ], open: 14, flat: true },
	{ id: 'al-hussein-mosque', lat: 30.047844, lon: 31.263229, reach: 51, heading: 21.5, size: [ 102, 55 ], clear: [ - 52, - 28, 52, 29 ], stand: [ - 110, - 30 ], open: 14, flat: true },
	{ id: 'mosque-of-ibn-tulun', lat: 30.028658, lon: 31.249609, reach: 77, heading: 51.5, size: [ 120, 154 ], clear: [ - 61, - 78, 61, 71 ], stand: [ - 58, - 84 ], open: 14, flat: true },
	{ id: 'al-hakim-mosque', lat: 30.054516, lon: 31.263687, reach: 66, heading: 41.5, size: [ 121, 131 ], clear: [ - 62, - 67, 62, 65 ], stand: [ 24, - 166 ], open: 14, flat: true },
	{ id: 'bab-zuweila', lat: 30.04279, lon: 31.25778, reach: 14, heading: 203.5, size: [ 18, 27 ], clear: [ - 9, - 45, 45, 15 ], stand: [ 30, - 34 ], open: 14, flat: true },
	{ id: 'mosque-of-al-nasir-muhammad', lat: 30.029332, lon: 31.26071, reach: 34, heading: 36, size: [ 68, 63 ], clear: [ - 35, - 32, 34, 31 ], stand: [ 49, 165 ], open: 14, flat: true },
	{ id: 'mosque-of-al-muayyad', lat: 30.043349, lon: 31.257507, reach: 42, heading: 24.5, size: [ 77, 84 ], clear: [ - 38, - 43, 39, 43 ], stand: [ 114, 16 ], open: 14, flat: true },
	// Kuala Lumpur, Jakarta and Manila (icon-places-southeast.js).
	...SOUTHEAST_PLACES,
	// Chicago (models: scripts/blender/chicago.py).
	{ id: 'willis-tower', lat: 41.878734, lon: - 87.635961, far: 420, reach: 74, heading: 89, size: [ 92, 119 ], clear: [ - 40, - 54, 40, 54 ], stand: [ - 663, 465 ] },
	{ id: 'hancock-tower', lat: 41.898817, lon: - 87.623094, far: 380, reach: 51, heading: 89, size: [ 82, 52 ], clear: [ - 34, - 22, 34, 22 ], stand: [ 566, 311 ] },
	{ id: 'marina-city', lat: 41.888208, lon: - 87.628489, far: 240, reach: 24, heading: 9.5, size: [ 39, 39 ], clear: [ - 15, - 15, 15, 15 ], open: 12, stand: [ - 168, 78 ] },
	{ id: 'marina-city-west', as: 'marina-city', lat: 41.887957, lon: - 87.62914, far: 240, reach: 24, heading: 9.5, size: [ 39, 39 ], clear: [ - 15, - 15, 15, 15 ] },
	{ id: 'tribune-tower', lat: 41.890553, lon: - 87.623331, far: 240, reach: 56, heading: 88.5, size: [ 91, 67 ], clear: [ - 42, - 30, 42, 30 ], stand: [ - 249, 360 ] },
	{ id: 'wrigley-building', lat: 41.889859, lon: - 87.624791, far: 240, reach: 50, heading: 88, size: [ 50, 81 ], clear: [ - 24, - 20, 24, 64 ], stand: [ 17, 450 ] },
	{ id: 'merchandise-mart', lat: 41.888526, lon: - 87.635485, far: 260, reach: 136, heading: 89, size: [ 220, 100 ], clear: [ - 105, - 46, 105, 46 ], stand: [ 3, 247 ] },
	{ id: 'board-of-trade', lat: 41.877508, lon: - 87.631783, far: 330, reach: 89, heading: 89.5, size: [ 144, 121 ], clear: [ - 68, - 56, 68, 56 ], stand: [ - 44, - 292, - 14, 0 ] },
	{ id: 'lake-point-tower', lat: 41.891533, lon: - 87.612778, far: 330, reach: 102, heading: 88.5, size: [ 165, 66 ], clear: [ - 78, - 30, 78, 30 ], stand: [ - 304, - 583 ] },
	{ id: 'art-institute', lat: 41.879554, lon: - 87.62257, far: 200, reach: 153, heading: 89.5, size: [ 246, 246 ], clear: [ - 118, - 120, 118, 120 ], stand: [ - 149, 1 ] },
	{ id: 'field-museum', lat: 41.866212, lon: - 87.616891, far: 260, reach: 148, heading: 89, size: [ 239, 136 ], clear: [ - 110, - 60, 110, 60 ], open: 14, stand: [ - 116, - 190 ] },
	{ id: 'shedd-aquarium', lat: 41.867662, lon: - 87.613674, far: 220, reach: 100, heading: 12.5, size: [ 137, 162 ], clear: [ - 62, - 74, 62, 74 ], open: 14, stand: [ 10, - 190 ] },
	{ id: 'adler-planetarium', lat: 41.866361, lon: - 87.606802, far: 160, reach: 50, heading: 0, size: [ 60, 80 ], clear: [ - 30, - 30, 30, 48 ], stand: [ 14, - 72 ] },
	{ id: 'soldier-field', lat: 41.862288, lon: - 87.616689, far: 260, reach: 133, heading: 86, size: [ 196, 214 ], clear: [ - 95, - 105, 95, 105 ], open: 14, stand: [ - 95, 282 ] },
	{ id: 'chicago-theatre', lat: 41.885416, lon: - 87.627305, far: 110, reach: 43, heading: 0, size: [ 52, 69 ], clear: [ - 24, - 12, 24, 32 ], stand: [ 20, - 58, - 16, - 34 ] },
	{ id: 'cloud-gate', lat: 41.882688, lon: - 87.623332, far: 90, reach: 16, heading: 0, size: [ 26, 18 ], clear: [ - 42, - 24, 42, 24 ], open: 16, stand: [ 63, - 99 ] },
	{ id: 'pritzker-pavilion', lat: 41.883508, lon: - 87.621891, far: 190, reach: 93, heading: 89, size: [ 93, 150 ], clear: [ - 44, - 26, 44, 110 ], stand: [ 74, 186 ] },
	{ id: 'chicago-water-tower', lat: 41.89717, lon: - 87.624437, far: 110, reach: 10, heading: 88.5, size: [ 15, 16 ], clear: [ - 10, - 10, 10, 10 ], stand: [ 4, 143 ] },
	{ id: 'wrigley-field', lat: 41.94815, lon: - 87.655572, far: 190, reach: 118, heading: 89, size: [ 190, 186 ], clear: [ - 90, - 88, 90, 88 ], open: 14, stand: [ - 95, 78 ] },
	{ id: 'aqua-tower', lat: 41.886325, lon: - 87.619906, far: 330, reach: 61, heading: 89, size: [ 98, 95 ], clear: [ - 44, - 42, 44, 42 ], stand: [ - 80, 838 ] },
	{ id: 'wabash-tower', lat: 41.888874, lon: - 87.626458, far: 400, reach: 67, heading: 46.5, size: [ 108, 43 ], clear: [ - 48, - 20, 48, 20 ], stand: [ - 297, 32 ] },
	{ id: 'carbide-building', lat: 41.884827, lon: - 87.624972, far: 240, reach: 29, heading: 89, size: [ 39, 46 ], clear: [ - 17, - 20, 17, 20 ], stand: [ 336, 436 ] },
	{ id: 'aon-center', lat: 41.885282, lon: - 87.621549, far: 400, reach: 37, heading: 89, size: [ 59, 60 ], clear: [ - 26, - 26, 26, 26 ], stand: [ 59, 835 ] },
	{ id: 'two-prudential', lat: 41.885419, lon: - 87.622721, far: 380, reach: 35, heading: 89, size: [ 41, 56 ], clear: [ - 18, - 25, 18, 25 ], stand: [ 521, 483 ] },
	{ id: 'harold-washington-library', lat: 41.876322, lon: - 87.628213, far: 180, reach: 67, heading: 89.5, size: [ 62, 108 ], clear: [ - 28, - 50, 28, 50 ], stand: [ 50, 78 ] },
	{ id: 'wacker-333', lat: 41.886091, lon: - 87.635915, far: 280, reach: 58, heading: 44, size: [ 94, 40 ], clear: [ - 42, - 18, 42, 18 ], open: 14, stand: [ 125, - 173 ] },
	{ id: 'navy-pier-wheel', lat: 41.891703, lon: - 87.607475, far: 190, reach: 37, heading: 0, size: [ 59, 20 ], clear: [ - 26, - 12, 26, 12 ], stand: [ 212, 22 ] },
	{ id: 'buckingham-fountain', lat: 41.8758, lon: - 87.6189, far: 130, reach: 54, heading: 0, size: [ 87, 87 ], clear: [ - 4, - 4, 4, 4 ] },
	// Las Vegas (models: scripts/blender/las_vegas.py).
	{ id: 'strat-tower', lat: 36.147409, lon: - 115.155522, far: 520, reach: 32, heading: 26.5, size: [ 51, 51 ], clear: [ - 20, - 20, 20, 20 ], stand: [ 398, 733 ] },
	{ id: 'vegas-eiffel', lat: 36.112471, lon: - 115.17217, far: 260, reach: 35, heading: 44, size: [ 57, 57 ], clear: [ - 24, - 24, 24, 24 ] },
	{ id: 'paris-balloon', lat: 36.111403, lon: - 115.172535, far: 110, reach: 14, heading: 38, size: [ 22, 22 ], clear: [ - 10, - 10, 10, 10 ] },
	{ id: 'paris-hotel', lat: 36.112461, lon: - 115.170469, far: 330, reach: 78, heading: 0, size: [ 125, 125 ], clear: [ - 56, - 56, 56, 56 ], stand: [ - 125, - 258 ] },
	{ id: 'bellagio-hotel', lat: 36.113114, lon: - 115.176877, far: 480, reach: 146, heading: 0, size: [ 236, 161 ], clear: [ - 100, - 70, 100, 76 ], most: 30000, stand: [ 0, 401 ] },
	{ id: 'bellagio-fountains', lat: 36.1127, lon: - 115.1742, far: 230, reach: 139, heading: 90, size: [ 40, 224 ], clear: [ - 4, - 4, 4, 4 ], stand: [ 128, - 60 ] },
	{ id: 'new-york-hotel', lat: 36.101895, lon: - 115.174591, far: 330, reach: 161, heading: 0, size: [ 180, 260 ], clear: [ - 84, - 104, 140, 104 ], stand: [ - 177, 157 ] },
	{ id: 'campanile', lat: 36.12151, lon: - 115.171338, far: 220, reach: 11, heading: 81.5, size: [ 17, 17 ], clear: [ - 9, - 9, 9, 9 ], stand: [ 99, - 201 ] },
	{ id: 'caesars-tower', lat: 36.116756, lon: - 115.176936, far: 360, reach: 101, heading: 2.5, size: [ 30, 163 ], clear: [ - 14, - 76, 14, 76 ], stand: [ 16, - 447 ] },
	{ id: 'caesars-augustus', lat: 36.115261, lon: - 115.175378, far: 360, reach: 87, heading: 2, size: [ 42, 141 ], clear: [ - 18, - 64, 18, 64 ], stand: [ 381, 231 ] },
	{ id: 'caesars-octavius', lat: 36.115359, lon: - 115.176982, far: 360, reach: 71, heading: 2, size: [ 37, 115 ], clear: [ - 16, - 52, 16, 52 ], stand: [ 240, - 420 ] },
	{ id: 'wynn-tower', lat: 36.12666, lon: - 115.16556, far: 420, reach: 143, heading: 80.5, size: [ 49, 231 ], clear: [ - 22, - 105, 22, 105 ], stand: [ - 338, - 286 ] },
	{ id: 'encore-tower', lat: 36.129424, lon: - 115.164746, far: 420, reach: 110, heading: 37.5, size: [ 43, 177 ], clear: [ - 20, - 80, 20, 80 ], stand: [ - 256, - 378 ] },
	{ id: 'mandalay-bay', lat: 36.091697, lon: - 115.175033, far: 420, reach: 115, heading: 59.5, size: [ 161, 185 ], clear: [ - 74, - 84, 74, 84 ], most: 20000, stand: [ - 8, 421 ] },
	{ id: 'light-sphere', lat: 36.121244, lon: - 115.162067, far: 360, reach: 99, heading: 32, size: [ 160, 160 ], clear: [ - 74, - 74, 74, 74 ], stand: [ 151, 398 ] },
	{ id: 'luxor-pyramid', lat: 36.095469, lon: - 115.175804, far: 400, reach: 158, heading: 89.5, size: [ 255, 184 ], clear: [ - 88, - 88, 165, 88 ], stand: [ 307, 47 ] },
	{ id: 'excalibur-castle', lat: 36.098863, lon: - 115.175517, far: 330, reach: 143, heading: 83.5, size: [ 230, 226 ], clear: [ - 108, - 108, 130, 108 ], stand: [ 276, - 183 ] },
	{ id: 'bronze-lion', lat: 36.1015, lon: - 115.17241, far: 90, reach: 11, heading: 225, size: [ 17, 17 ], clear: [ - 9, - 9, 9, 9 ] },
	{ id: 'black-stadium', lat: 36.090735, lon: - 115.183332, far: 360, reach: 182, heading: 17, size: [ 293, 248 ], clear: [ - 138, - 116, 138, 116 ], stand: [ 199, - 74 ] },
	{ id: 'strip-wheel', lat: 36.117421, lon: - 115.168366, far: 300, reach: 99, heading: 0, size: [ 160, 70 ], clear: [ - 26, - 16, 26, 16 ], stand: [ 82, - 500 ] },
	{ id: 'welcome-sign', lat: 36.08218, lon: - 115.17277, far: 45, reach: 5, heading: 180, size: [ 4, 8 ], clear: [ - 3, - 5, 3, 5 ], stand: [ 42, - 13 ] },
	{ id: 'light-canopy', lat: 36.170709, lon: - 115.14406, far: 280, reach: 283, heading: 118, size: [ 457, 30 ], clear: [ - 1, - 1, 1, 1 ], stand: [ - 144, 0 ], through: 15 },
	{ id: 'neon-cowboy', lat: 36.171094, lon: - 115.145169, far: 60, reach: 5, heading: 298, size: [ 2, 8 ], clear: [ - 1, - 1, 1, 1 ], stand: [ 34, 10 ] },
	{ id: 'pink-dome', lat: 36.138184, lon: - 115.166392, far: 240, reach: 99, heading: 0, size: [ 131, 159 ], clear: [ - 60, - 74, 60, 74 ], stand: [ 104, 38 ] },
	// Los Angeles (models: scripts/blender/los_angeles.py).
	{ id: 'la-city-hall', lat: 34.053695, lon: - 118.242771, far: 330, reach: 100, heading: 308, size: [ 150, 132 ], clear: [ - 70, - 62, 70, 62 ], stand: [ 315, - 61 ] },
	{ id: 'beverly-hills-city-hall', lat: 34.072898, lon: - 118.400432, far: 200, reach: 145, heading: 320, size: [ 200, 210 ], clear: [ - 90, - 70, 60, 140 ], stand: [ 187, 47 ] },
	{ id: 'griffith-observatory', lat: 34.118253, lon: - 118.300348, far: 180, reach: 77, heading: 0, size: [ 132, 80 ], clear: [ - 40, - 42, 40, 42 ], flat: true, stand: [ 77, 12 ] },
	{ id: 'capitol-records', lat: 34.103158, lon: - 118.326365, far: 170, reach: 39, heading: 270, size: [ 46, 64 ], clear: [ - 20, - 36, 20, 28 ], open: 12, stand: [ 162, 1 ] },
	{ id: 'eastern-columbia', lat: 34.042745, lon: - 118.256208, far: 190, reach: 33, heading: 128, size: [ 40, 52 ], clear: [ - 19, - 24, 19, 24 ], stand: [ - 123, 32 ] },
	{ id: 'wiltern', lat: 34.061276, lon: - 118.308509, far: 170, reach: 64, heading: 315, size: [ 90, 90 ], clear: [ - 42, - 42, 42, 42 ], open: 14, stand: [ - 66, 137 ] },
	{ id: 'hollywood-sign', lat: 34.1341, lon: - 118.3215, far: 260, reach: 59, heading: 170, size: [ 20, 116 ], clear: [ - 4, - 4, 4, 4 ], summit: true, stand: [ 463, 640 ], open: 14 },
	{ id: 'watts-towers', lat: 33.93882, lon: - 118.24108, far: 90, reach: 27, heading: 90, size: [ 46, 30 ], clear: [ - 6, - 6, 6, 6 ], stand: [ 94, - 20 ] },
	{ id: 'theme-building', lat: 33.944137, lon: - 118.402478, far: 200, reach: 74, heading: 0, size: [ 104, 104 ], clear: [ - 40, - 40, 40, 40 ], stand: [ - 104, - 19 ] },
	{ id: 'century-tower', lat: 34.058674, lon: - 118.413127, far: 330, reach: 64, heading: 50.5, size: [ 90, 90 ], clear: [ - 42, - 42, 42, 42 ], stand: [ - 36, 576 ] },
	{ id: 'century-tower-one', lat: 34.059449, lon: - 118.413871, far: 330, reach: 64, heading: 113.7, size: [ 90, 90 ], clear: [ - 42, - 42, 42, 42 ], as: 'century-tower', stand: [ 267, - 349 ] },
	{ id: 'blue-whale', lat: 34.08237, lon: - 118.382418, far: 280, reach: 92, heading: 63, size: [ 165, 80 ], clear: [ - 78, - 38, 78, 38 ], stand: [ 65, 87 ] },
	{ id: 'disney-hall', lat: 34.055397, lon: - 118.249951, far: 170, reach: 89, heading: 128, size: [ 108, 142 ], clear: [ - 51, - 67, 51, 67 ], stand: [ 63, - 108 ] },
	{ id: 'the-broad', lat: 34.054458, lon: - 118.250593, far: 150, reach: 42, heading: 127.4, size: [ 60, 60 ], clear: [ - 28, - 28, 28, 28 ], stand: [ 51, - 73 ] },
	{ id: 'library-tower', lat: 34.051065, lon: - 118.254423, far: 500, reach: 42, heading: 37, size: [ 60, 60 ], clear: [ - 28, - 28, 28, 28 ], stand: [ 440, - 21 ] },
	{ id: 'sail-tower', lat: 34.050159, lon: - 118.260425, far: 500, reach: 76, heading: 37, size: [ 100, 114 ], clear: [ - 47, - 54, 47, 54 ], stand: [ - 77, - 482 ] },
	{ id: 'mirror-hotel', lat: 34.052783, lon: - 118.255853, far: 280, reach: 68, heading: 38, size: [ 96, 96 ], clear: [ - 45, - 45, 45, 45 ], stand: [ 157, - 322 ] },
	{ id: 'la-union-station', lat: 34.056075, lon: - 118.2358, far: 200, reach: 142, heading: 279.4, size: [ 210, 190 ], clear: [ - 70, - 66, 86, 86 ], stand: [ 133, 16 ] },
	{ id: 'chinese-theatre', lat: 34.102085, lon: - 118.340952, far: 110, reach: 48, heading: 180, size: [ 82, 48 ], clear: [ - 34, - 24, 46, 24 ], open: 10, stand: [ 66, 0 ] },
	{ id: 'cinema-dome', lat: 34.097625, lon: - 118.3281, far: 130, reach: 37, heading: 180, size: [ 60, 44 ], clear: [ - 22, - 22, 30, 22 ], stand: [ - 41, - 33 ] },
	{ id: 'la-ballpark', lat: 34.07334, lon: - 118.24028, far: 330, reach: 181, heading: 26, size: [ 250, 262 ], clear: [ - 90, - 128, 158, 130 ], flat: true, stand: [ 187, 241 ] },
	{ id: 'la-coliseum', lat: 34.013926, lon: - 118.28729, far: 330, reach: 202, heading: 90, size: [ 330, 232 ], clear: [ - 226, - 128, 96, 106 ], flat: true, open: 20, stand: [ 175, 24 ] },
	{ id: 'car-museum', lat: 34.062373, lon: - 118.361127, far: 150, reach: 58, heading: 8, size: [ 96, 64 ], clear: [ - 45, - 30, 45, 30 ], open: 12, stand: [ 98, - 42 ] },
	{ id: 'movie-museum', lat: 34.063891, lon: - 118.360769, far: 150, reach: 33, heading: 180, size: [ 46, 46 ], clear: [ - 20, - 20, 20, 20 ], stand: [ - 17, 92 ] },
	{ id: 'street-lights', lat: 34.06298, lon: - 118.35925, far: 60, reach: 18, heading: 180, size: [ 24, 27 ], clear: [ - 10, - 11, 10, 11 ], open: 14, stand: [ 30, - 55 ] },
	{ id: 'pier-gate', lat: 34.01135, lon: - 118.49501, far: 50, reach: 11, heading: 45, size: [ 3, 22 ], clear: [ - 1, - 1, 1, 1 ], stand: [ 40, 0 ] },
	{ id: 'pier-wheel', lat: 34.0082, lon: - 118.4977, far: 200, reach: 32, heading: 45, size: [ 50, 40 ], clear: [ - 14, - 34, 32, 8 ], open: 14, stand: [ 277, - 15 ] },
	{ id: 'royce-hall', lat: 34.072853, lon: - 118.442209, far: 170, reach: 65, heading: 180, size: [ 92, 92 ], clear: [ - 53, - 48, 42, 45 ], open: 20, stand: [ 95, 0 ] },
	{ id: 'venice-sign', lat: 33.98757, lon: - 118.47245, far: 50, reach: 11, heading: 48, size: [ 2, 22 ], clear: [ - 1, - 1, 1, 1 ], stand: [ 45, 0 ] },
	{ id: 'big-donut', lat: 33.96185, lon: - 118.37038, far: 70, reach: 11, heading: 0, size: [ 16, 14 ], clear: [ - 9, - 9, 9, 9 ], stand: [ 67, - 8 ] },
	{ id: 'light-pylons', lat: 33.9455, lon: - 118.396, far: 170, reach: 42, heading: 90, size: [ 60, 60 ], clear: [ - 1, - 1, 1, 1 ], stand: [ 114, - 14 ] },
];

// How high a bridge's road runs over the water, s m along from its middle (`deck`): from one end's height to the other's, humped to its own in the middle
// (`bow`: 2 a smooth hump, nearer 1 two straight ramps, as the Rialto's).
export function deckLevel( [ reach, high, , from = high, to = high, bow = 2 ] ) {

	if ( Array.isArray( high ) ) return s => { const i = high.findIndex( ( [ at ] ) => at >= s ); if ( i < 1 ) return high.at( i ? - 1 : 0 )[ 1 ]; const [ a, b ] = high.slice( i - 1, i + 1 ); return a[ 1 ] + ( b[ 1 ] - a[ 1 ] ) * ( s - a[ 0 ] ) / ( b[ 0 ] - a[ 0 ] ); };
	return s => { const t = Math.min( 1, Math.max( 0, ( s + reach ) / ( 2 * reach ) ) ); return from + ( to - from ) * t + ( high - ( from + to ) / 2 ) * ( 1 - Math.abs( 2 * t - 1 ) ** bow ); };

}

// ( dx, dy ) m east and north of a landmark's middle, as m along its heading and to the right of that.
export function ownAxes( icon, dx, dy ) {

	const a = icon.heading * Math.PI / 180;
	return [ dx * Math.sin( a ) + dy * Math.cos( a ), dx * Math.cos( a ) - dy * Math.sin( a ) ];

}

// Whether a spot on a landmark's own axes is among the roads and walks that are its `ramps`.
export const onOwn = ( ramps, [ x, z ] ) => ramps.own.some( ( [ x0, z0, x1, z1 ] ) => x > x0 && x < x1 && z > z0 && z < z1 );

// How high (m over the water) its `ramps` are at a spot ( m east and north, as the landmark's own e and n are ): as the nearest of their lines is.
export function rampAt( icon ) {

	return ( e, n ) => {

		const [ x, z ] = ownAxes( icon, e - icon.e, n - icon.n );
		let least = Infinity, high = 0;
		for ( const line of icon.ramps.lines ) for ( let i = 3; i < line.length; i += 3 ) {

			const [ x0, z0, h0, x1, z1, h1 ] = line.slice( i - 3, i + 3 ), long = ( x1 - x0 ) ** 2 + ( z1 - z0 ) ** 2;
			const t = Math.max( 0, Math.min( 1, ( ( x - x0 ) * ( x1 - x0 ) + ( z - z0 ) * ( z1 - z0 ) ) / long ) ), d = Math.hypot( x - x0 - t * ( x1 - x0 ), z - z0 - t * ( z1 - z0 ) );
			if ( d < least ) { least = d; high = h0 + ( h1 - h0 ) * t; }

		}

		return high;

	};

}

// Whether a building whose middle is ( dx, dy ) m east and north of a landmark, of so much ground (m2), is part of it.
export function partOf( icon, dx, dy, area = 0 ) {

	if ( area > icon.most ) return false;
	if ( ! icon.clear ) return dx * dx + dy * dy < icon.reach ** 2;
	const [ x, z ] = ownAxes( icon, dx, dy );
	return [ ...( Array.isArray( icon.clear[ 0 ] ) ? icon.clear : [ icon.clear ] ), ...icon.also ?? [] ].some( ( [ x0, z0, x1, z1 ] ) => x > x0 && x < x1 && z > z0 && z < z1 );

}

// Whether a line ([ [ east, north ] from the landmark, ... ]) lies all within the landmark's own place: under its arch.
export function throughArch( icon, line ) {

	if ( ! icon.clear ) return false;
	const [ x0, z0, x1, z1 ] = icon.clear;
	return line.every( q => { const [ x, z ] = ownAxes( icon, ...q ); return x > x0 - 3 && x < x1 + 3 && z > z0 - 3 && z < z1 + 3; } );

}

// Whether a street the map takes underground (spots along it, m) is one through a landmark that's `shut`: nearly all of it on that one's ground.
export function throughShut( spots, icons ) {

	return icons.some( icon => icon.shut && spots.filter( ( [ x, y ] ) => partOf( icon, x - icon.e, y - icon.n ) ).length > spots.length * 0.7 );

}

// The corners (m east and north, flat) of a landmark's own paved ground.
export function yardOf( icon, e, n ) {

	const { yard } = icon;
	if ( ! Array.isArray( yard ) ) return Array.from( { length: 24 }, ( _, i ) => [ e + Math.sin( i / 12 * Math.PI ) * yard, n + Math.cos( i / 12 * Math.PI ) * yard ] );
	const a = icon.heading * Math.PI / 180, sin = Math.sin( a ), cos = Math.cos( a ), [ x0, z0, x1, z1 ] = yard;
	return [ [ x0, z0 ], [ x0, z1 ], [ x1, z1 ], [ x1, z0 ] ].map( ( [ x, z ] ) => [ e + x * sin + z * cos, n + x * cos - z * sin ] );

}

// Whether a landmark is up at this time of year.
export function upNow( { season }, now = new Date() ) {

	if ( ! season ) return true;
	const day = ( now.getMonth() + 1 ) * 100 + now.getDate(), [ from, to ] = season;
	return from <= to ? day >= from && day <= to : day >= from || day <= to;

}

// Whether a spot is in one of a city's landmarks' yards (or where it's `bare`), or only whether it's `bare`.
// ( `tracks`: whether a railway's kept off it, which it isn't in a port's `works`.)
export const onBare = ( landmarks, east, north ) => inYard( landmarks, east, north, true );
// A landmark's paved ground in a ready-made city, whose map may have it as a park: its lawn (`green`, by its number) made plain land, which is paved
// among buildings. The city's own `ground` is changed.
export function paveYards( landmarks, { columns, rows, spacing, west, north, kinds }, green, land = 0 ) {

	for ( const { yard, at, heading } of landmarks ) if ( yard && kinds ) {

		const [ c, r ] = [ ( at[ 0 ] - west ) / spacing, ( north - at[ 1 ] ) / spacing ], reach = 200 / spacing;
		for ( let y = Math.max( 0, Math.ceil( r - reach ) ); y < Math.min( rows, r + reach ); y ++ ) for ( let x = Math.max( 0, Math.ceil( c - reach ) ); x < Math.min( columns, c + reach ); x ++ ) {

			if ( kinds[ y * columns + x ] === green && inYard( [ { yard, at, heading } ], west + x * spacing, north - y * spacing ) ) kinds[ y * columns + x ] = land;

		}

	}

}

export function inYard( landmarks, east, north, bareOnly = false, tracks = false ) {

	for ( const { yard: paved, bare, works, at, heading } of landmarks ?? [] ) if ( bare || ! bareOnly && ( paved || works ) ) {

		const boxes = v => Array.isArray( v?.[ 0 ] ) ? v : [ v ], yard = bareOnly ? null : paved, dx = east - at[ 0 ], dy = north - at[ 1 ], a = heading * Math.PI / 180;
		if ( works && ! bareOnly && ! tracks ) {

			const x = dx * Math.sin( a ) + dy * Math.cos( a ), z = dx * Math.cos( a ) - dy * Math.sin( a );
			if ( works.some( box => x > box[ 0 ] && x < box[ 2 ] && z > box[ 1 ] && z < box[ 3 ] ) ) return true;

		}
		if ( Math.abs( dx ) > 200 || Math.abs( dy ) > 200 ) continue;
		if ( yard && ! Array.isArray( yard ) && Math.hypot( dx, dy ) < yard ) return true;
		const x = dx * Math.sin( a ) + dy * Math.cos( a ), z = dx * Math.cos( a ) - dy * Math.sin( a );
		for ( const box of [ ...Array.isArray( yard ) ? boxes( yard ) : [], ...boxes( bare ) ] ) if ( box && x > box[ 0 ] && x < box[ 2 ] && z > box[ 1 ] && z < box[ 3 ] ) return true;

	}
	return false;

}

// Whether a spot (m east and north, flat) is in one of these landmarks' pits.
export function inPit( icons, east, north ) {

	return icons.some( icon => { if ( ! icon.pits ) return false; const [ x, z ] = ownAxes( icon, east - icon.e, north - icon.n ); return icon.pits.some( ( [ x0, z0, x1, z1 ] ) => x > x0 && x < x1 && z > z0 && z < z1 ); } );

}


// Where a drive to see a landmark at ( e, n ) begins, if it says: what openStart (under-roof.js) wants of a spot, the best of them.
export function standOf( icon, e, n ) {

	if ( ! icon.stand ) return null;
	const a = icon.heading * Math.PI / 180, [ x, z, tx = 0, tz = 0 ] = icon.stand;
	const at = [ + ( e + x * Math.sin( a ) + z * Math.cos( a ) ).toFixed( 1 ), + ( n + x * Math.cos( a ) - z * Math.sin( a ) ).toFixed( 1 ) ];
	return { d: - 1, at, heading: Math.round( icon.heading + Math.atan2( tz - z, tx - x ) * 180 / Math.PI + 540 ) % 360 - 180 };

}

// The line a landmark's own view is kept open along ( `open`): [ from east, north, to east, north, m each side ] or null.
// ( `through`: a roof over a street, open from end to end: no trees grow under it.)
export function viewOf( icon, e, n ) {

	if ( icon.through ) {

		const [ x, y ] = standOf( icon, e, n ).at, half = icon.size[ 0 ] / 2 / ( Math.hypot( e - x, n - y ) || 1 ), dx = ( e - x ) * half, dy = ( n - y ) * half;
		return [ e - dx, n - dy, e + dx, n + dy, icon.through ].map( v => + v.toFixed( 1 ) );

	}

	const from = icon.open && standOf( icon, e, n );
	return from ? [ ...from.at, + e.toFixed( 1 ), + n.toFixed( 1 ), icon.open ] : null;

}

// Whether a spot is in the way of one of a city's landmarks' views.
export function inView( landmarks, east, north ) {

	for ( const { view } of landmarks ?? [] ) if ( view ) {

		const [ e0, n0, e1, n1, wide ] = view, dx = e1 - e0, dy = n1 - n0, length = Math.hypot( dx, dy ) || 1;
		const along = ( ( east - e0 ) * dx + ( north - n0 ) * dy ) / length;
		if ( along > - 17 && along < length && Math.abs( ( east - e0 ) * dy - ( north - n0 ) * dx ) / length < wide ) return true;

	}
	return false;

}

// The floodlights over a city's squares ( `floods` ), as lighting.js wants lamps: with nothing to see of them but their light.
export function squareLights( landmarks, at ) {

	return ( landmarks ?? [] ).flatMap( ( { id, at: [ e, n ], heading } ) => ( ICON_PLACES.find( icon => icon.id === id )?.floods ?? [] ).map( ( [ x, z, strength ] ) => {

		const a = heading * Math.PI / 180, east = e + x * Math.sin( a ) + z * Math.cos( a ), north = n + x * Math.cos( a ) - z * Math.sin( a ), y = at( east, north );
		return { e: east, n: north, y, top: y + 20, heading: 0, flood: true, strength, unseen: true };

	} ) );

}

// Whether a post there would stand in the middle of the picture a landmark's drive begins with.
export function atStart( landmarks, east, north ) {

	return ( landmarks ?? [] ).some( ( { view } ) => {

		if ( ! view ) return false;
		const [ e0, n0, e1, n1 ] = view, dx = e1 - e0, dy = n1 - n0, length = Math.hypot( dx, dy ) || 1, along = ( ( east - e0 ) * dx + ( north - n0 ) * dy ) / length;
		return along > - 10 && along < 16 && Math.abs( ( east - e0 ) * dy - ( north - n0 ) * dx ) / length < 2.6;

	} );

}

// An island's ground ends a few metres in from its edge ( `isle` ): the model has what's over the water beside it.
export function isleGround( { ring }, inside = 5 ) {

	const n = ring.length / 2, at = i => [ ring[ ( i + n ) % n * 2 ], ring[ ( i + n ) % n * 2 + 1 ] ], all = [ ...Array( n ).keys() ];
	const way = Math.sign( all.reduce( ( sum, i ) => sum + at( i - 1 )[ 0 ] * at( i )[ 1 ] - at( i )[ 0 ] * at( i - 1 )[ 1 ], 0 ) ) * inside;
	return all.map( i => { const [ a, b ] = at( i - 1 ), [ c, d ] = at( i + 1 ), long = Math.hypot( c - a, d - b ) || 1, [ x, z ] = at( i ); return [ x - ( d - b ) / long * way, z + ( c - a ) / long * way ]; } );

}

// How high over the water an island's ground is ( `isle` ) at a spot in its own axes, or null off it.
export function isleHeight( { ring, high, hills = [] }, x, z ) {

	let is = false;
	for ( let i = 0, j = ring.length - 2; i < ring.length; j = i, i += 2 ) if ( ( ring[ i + 1 ] > z ) !== ( ring[ j + 1 ] > z ) && x < ( ring[ j ] - ring[ i ] ) * ( z - ring[ i + 1 ] ) / ( ring[ j + 1 ] - ring[ i + 1 ] ) + ring[ i ] ) is = ! is;
	if ( ! is ) return null;
	return hills.reduce( ( h, [ u, v, round, more ] ) => { const d = Math.hypot( x - u, z - v ) / round; return d < 1 ? h + more * ( 0.5 + 0.5 * Math.cos( Math.PI * d ) ) : h; }, high );

}

const LOWEST = 0.8; // m over the water: build.js's SHORE

// The ground in a landmark's `flat` box ( [ x0, z0, x1, z1, so much higher or lower ] ), brought to the height of its middle (or to its own `level`),
// and eased back to the lie of the land over 30 m; `out`: that many metres round it too, at the height of their lower parts.
export function evenGround( icon, { heights, columns, rows, spacing, west, north }, isSea, out = 10 ) {

	const a = icon.heading * Math.PI / 180, own = Array.isArray( icon.flat ) ? icon.flat : Array.isArray( icon.yard ) ? icon.yard : icon.yard ? [ - icon.yard, - icon.yard, icon.yard, icon.yard ] : icon.clear, boxes = Array.isArray( own[ 0 ] ) ? own : [ own ], under = [];
	const wide = Math.max( ...boxes.map( ( [ x0, z0, x1, z1 ] ) => Math.max( Math.hypot( x1 - x0, z1 - z0 ) + 50, Math.hypot( Math.max( - x0, x1 ), Math.max( - z0, z1 ) ) + 40 ) ) ) + out;
	const c0 = Math.max( 0, Math.floor( ( icon.e - wide - west ) / spacing ) ), c1 = Math.min( columns - 1, Math.ceil( ( icon.e + wide - west ) / spacing ) );
	const r0 = Math.max( 0, Math.floor( ( north - icon.n - wide ) / spacing ) ), r1 = Math.min( rows - 1, Math.ceil( ( north - icon.n + wide ) / spacing ) );
	const all = [];
	for ( let r = r0; r <= r1; r ++ ) for ( let c = c0; c <= c1; c ++ ) {

		const i = r * columns + c, dx = west + c * spacing - icon.e, dy = north - r * spacing - icon.n;
		if ( isSea( i ) ) continue;
		const x = dx * Math.sin( a ) + dy * Math.cos( a ), z = dx * Math.cos( a ) - dy * Math.sin( a );
		const away = boxes.map( ( [ x0, z0, x1, z1 ] ) => Math.hypot( Math.max( x0 - x, 0, x - x1 ), Math.max( z0 - z, 0, z - z1 ) ) ), off = Math.min( ...away );
		if ( out > 10 ? away[ 0 ] < out : away[ 0 ] === 0 ) under.push( heights[ i ] );
		if ( off < out + 30 ) all.push( [ i, off ] );

	}

	// (A box so small that no point of the grid's in it: those close by.)
	if ( ! under.length ) for ( const [ i, off ] of all ) if ( off < out ) under.push( heights[ i ] );
	if ( ! under.length ) return null;
	// (Never lower than the streets and the models stand where it's all by the water, or beside a pond the ground's lowered to: build.js.)
	const y = icon.level ?? Math.max( LOWEST, under.sort( ( p, q ) => p - q )[ under.length >> ( out > 10 ? 2 : 1 ) ] ) + ( Array.isArray( icon.flat ) && boxes[ 0 ][ 4 ] || 0 );
	for ( const [ i, off ] of all ) { const k = Math.max( 0, Math.min( 1, ( off - out ) / 30 ) ); heights[ i ] = y + ( Math.max( heights[ i ], 0.4 ) - y ) * k * k * ( 3 - 2 * k ); }
	return y;

}

// The famous ones in a city from the list (cities.js) that its own file hasn't got: what to add to its
// `landmarks`, and which of its buildings (by index) stand where they do. Changes nothing itself.
export function iconsIn( city ) {

	const [ lat0, lon0 ] = city.origin, [ w, h ] = city.size, cos = Math.cos( lat0 * Math.PI / 180 ), had = new Set( ( city.landmarks ?? [] ).map( l => l.id ) );
	const landmarks = [], replaced = new Set(), grounds = [];
	for ( const icon of ICON_PLACES ) {

		const e = ( icon.lon - lon0 ) * Math.PI / 180 * 6371008.8 * cos, n = ( icon.lat - lat0 ) * Math.PI / 180 * 6371008.8;
		if ( had.has( icon.id ) || icon.kit || icon.placed || ! upNow( icon ) || Math.abs( e ) > w / 2 - icon.reach || Math.abs( n ) > h / 2 - icon.reach ) continue;
		landmarks.push( { id: icon.id, ...( icon.as ? { as: icon.as } : {} ), code: true, at: [ + e.toFixed( 1 ), + n.toFixed( 1 ) ], heading: icon.heading, size: icon.size ?? [ icon.reach * 2, icon.reach * 2 ], summit: icon.summit, ...( icon.afloat ? { afloat: true } : {} ), ...( icon.deck ? { deck: true } : {} ), ...( icon.foot ? { foot: icon.foot } : {} ), ...( icon.yard ? { yard: icon.yard } : {} ), ...( icon.evened ? { evened: icon.flat, level: icon.level } : {} ), ...( icon.pits ? { pits: icon.pits } : {} ), ...( icon.bare ? { bare: icon.bare } : {} ), ...( icon.works ? { works: icon.works } : {} ), ...( icon.parts ? { parts: icon.parts } : {} ), view: viewOf( icon, e, n ) ?? undefined } );
		grounds.push( [ icon, e, n ] );
		city.buildings.forEach( ( [ ring ], index ) => {

			const far = Math.max( 400, icon.reach + 100 );
			if ( Math.abs( ring[ 0 ] / 10 - e ) > far || Math.abs( ring[ 1 ] / 10 - n ) > far ) return;
			const [ x, y, area ] = middleOf( ring );
			if ( partOf( icon, x - e, y - n, area ) ) replaced.add( index );

		} );

	}

	// (`within`: whether a spot is on one's own ground, for what a city has apart from its buildings: tanks and silos.)
	return { landmarks, replaced, within: ( x, y ) => grounds.some( ( [ icon, e, n ] ) => partOf( icon, x - e, y - n ) ) };

}

// The middle (m) of a ring's area (dm, flat), and that area (m2).
function middleOf( ring ) {

	let area = 0, x = 0, y = 0;
	for ( let i = 0, j = ring.length - 2; i < ring.length; j = i, i += 2 ) {

		const cross = ( ring[ j ] - ring[ 0 ] ) * ( ring[ i + 1 ] - ring[ 1 ] ) - ( ring[ i ] - ring[ 0 ] ) * ( ring[ j + 1 ] - ring[ 1 ] );
		area += cross; x += ( ring[ j ] + ring[ i ] - 2 * ring[ 0 ] ) * cross; y += ( ring[ j + 1 ] + ring[ i + 1 ] - 2 * ring[ 1 ] ) * cross;

	}

	return area ? [ ( ring[ 0 ] + x / area / 3 ) / 10, ( ring[ 1 ] + y / area / 3 ) / 10, Math.abs( area ) / 200 ] : [ ring[ 0 ] / 10, ring[ 1 ] / 10, 0 ];

}
