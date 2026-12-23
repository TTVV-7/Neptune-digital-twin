// The world's best-known landmarks that the open map can't draw (it has the Eiffel Tower as a stack
// of solid floors), where they stand. A place built round one (place.js) leaves out the mapped
// buildings within `reach` m of it and lists it in city.landmarks with `code: true`, and icons.js
// draws it. heading: degrees from north that its front (the model's +x) faces. summit: it stands on
// the ground at its middle, not on the lowest round it. clear: [ x0, z0, x1, z1 ], in place of `reach`,
// the box ( m along its heading, m to the right of that ) in which a mapped building's middle makes it
// part of the landmark: for one among others in a city's middle. most: the largest (m2) that can be. size: how long and wide it is. far: how
// far off (m) a drive to see it begins, where `reach` doesn't say (one much taller, or wider, than most).
// stand: [ x, z ] or [ x, z, to x, to z ], m along its heading and to the right of that: where a drive to see it
// begins, and the spot it faces (its middle, if not said), for one with a view of it that everybody knows.
// as: another's model, for one of several alike.
// deck: [ how far either way from its middle (m) it carries the road, how high over the water ], for a bridge: the road there is level,
// and everything beside it is the model's (place.js's layAcross).
// yard: the box (as `clear` is), or how far round it, of paved ground that's its own: no lawn, trees or street things there.
// flat: the ground in its `yard`, or its `clear`, is made level. open: no trees within this many metres of the line between that spot and it.
// Add one here and its builder in icons.js, or its model's file to landmarks.js's ICONS.
export const ICON_PLACES = [
	{ id: 'eiffel-tower', lat: 48.85826, lon: 2.29451, reach: 72, heading: 46 },
	{ id: 'arc-de-triomphe', lat: 48.87378, lon: 2.29504, reach: 28, heading: 116 },
	{ id: 'statue-of-liberty', lat: 40.68925, lon: - 74.04450, reach: 48, heading: 135 },
	// (Seen whole from the far bank, or from Westminster Bridge, driving east: the start.)
	{ id: 'london-eye', lat: 51.50330, lon: - 0.11953, reach: 66, heading: 10, size: [ 135, 90 ], clear: [ - 70, - 24, 70, 25 ], stand: [ - 309, - 236, - 130, - 40 ] },
	{ id: 'space-needle', lat: 47.62051, lon: - 122.34928, reach: 26, heading: 0 },
	{ id: 'cn-tower', lat: 43.64256, lon: - 79.38706, reach: 34, heading: 0 },
	{ id: 'colosseum', lat: 41.89021, lon: 12.49223, reach: 98, heading: 70 },
	{ id: 'leaning-tower', lat: 43.72299, lon: 10.39659, reach: 11, heading: 180 },
	{ id: 'gateway-arch', lat: 38.62470, lon: - 90.18478, reach: 20, heading: 110 },
	{ id: 'red-steps', lat: 40.75897, lon: - 73.98513, reach: 6, heading: 209 },
	// Coney Island (coney-island.js).
	{ id: 'wonder-wheel', lat: 40.574158, lon: - 73.979124, far: 110, reach: 24, heading: 187, size: [ 14, 43 ], clear: [ - 7, - 7, 7, 7 ], flat: true },
	{ id: 'parachute-jump', lat: 40.572978, lon: - 73.984396, far: 170, reach: 12, heading: 7, size: [ 28, 28 ], clear: [ - 6, - 6, 6, 6 ] },
	// New York (models: scripts/blender/new-york.py).
	{ id: 'the-met', lat: 40.779104, lon: - 73.962662, far: 170, reach: 60, heading: 118.9, size: [ 30, 305 ], clear: [ 0, 0, 0, 0 ], yard: [ - 1, - 153, 23, 153 ], stand: [ 36, - 62, 0, 6 ], flat: true },
	{ id: 'columbus-circle', lat: 40.76807, lon: - 73.981901, far: 110, reach: 24, heading: 209, size: [ 46, 46 ], clear: [ - 8, - 8, 8, 8 ], yard: 30, flat: true },
	{ id: 'rockefeller-rink', lat: 40.758653, lon: - 73.978451, far: 60, reach: 20, heading: 119, size: [ 30, 48 ], clear: [ 0, 0, 0, 0 ], yard: [ - 16, - 24, 14, 24 ], flat: true },
	{ id: 'atlas', lat: 40.758944, lon: - 73.977181, far: 60, reach: 8, heading: 119, size: [ 7, 7 ], clear: [ 0, 0, 0, 0 ], yard: [ - 4, - 15, 15, 15 ] },
	{ id: 'charging-bull', lat: 40.705563, lon: - 74.013444, far: 40, reach: 5, heading: 14, size: [ 4.9, 2.4 ], clear: [ 0, 0, 0, 0 ], yard: [ - 5, - 4, 5, 4 ] },
	{ id: 'pulitzer-fountain', lat: 40.764088, lon: - 73.973576, far: 70, reach: 15, heading: 29, size: [ 25, 23 ], clear: [ - 6, - 6, 6, 6 ], yard: [ - 14, - 14, 14, 14 ] },
	{ id: 'sherman-monument', lat: 40.764621, lon: - 73.973202, far: 70, reach: 8, heading: 209, size: [ 11, 8 ], clear: [ - 5, - 4, 5, 4 ], yard: [ - 8, - 5, 8, 5 ] },
	{ id: 'george-washington', lat: 40.735172, lon: - 73.990698, far: 60, reach: 8, heading: 183, size: [ 12, 12 ], clear: [ - 5, - 5, 5, 5 ], yard: [ - 8, - 8, 8, 8 ] },
	{ id: 'washington-square-fountain', lat: 40.73082, lon: - 73.997447, far: 90, reach: 14, heading: 29, size: [ 25, 25 ], clear: [ - 8, - 8, 8, 8 ], yard: [ - 14, - 14, 14, 14 ], flat: true },
	{ id: 'bethesda-fountain', lat: 40.774314, lon: - 73.970835, far: 90, reach: 16, heading: 209, size: [ 30, 30 ], clear: [ - 10, - 10, 10, 10 ], yard: [ - 17, - 17, 17, 17 ], flat: true },
	{ id: 'unisphere', lat: 40.746395, lon: - 73.845077, far: 200, reach: 48, heading: 0, size: [ 94, 94 ], clear: [ - 20, - 20, 20, 20 ], yard: [ - 48, - 48, 48, 48 ], stand: [ 20, - 108 ], open: 22, flat: true },
	{ id: 'christ-the-redeemer', lat: - 22.95192, lon: - 43.21049, reach: 14, heading: 90, summit: true },
	// Vancouver (models: scripts/blender/vancouver.py, and city-landmarks.py's, `kit`).
	{ id: 'bc-place', lat: 49.276701, lon: - 123.112005, reach: 100, heading: 51.2, size: [ 232, 193 ], clear: [ - 70, - 60, 70, 60 ], kit: true },
	{ id: 'canada-place', lat: 49.288632, lon: - 123.111035, reach: 70, heading: 61.5, size: [ 522, 109 ], clear: [ - 255, - 42, 262, 42 ], kit: true },
	{ id: 'harbour-centre', lat: 49.284693, lon: - 123.111932, reach: 40, heading: 134.3, size: [ 83, 81 ], clear: [ - 34, - 34, 34, 34 ], kit: true },
	{ id: 'science-world', lat: 49.273373, lon: - 123.103654, reach: 50, heading: 65.3, size: [ 100, 81 ], clear: [ - 42, - 38, 42, 38 ], kit: true },
	{ id: 'steam-clock', lat: 49.284384, lon: - 123.108889, reach: 3, heading: 30, size: [ 2, 2 ], clear: [ - 2, - 2, 2, 2 ], kit: true },
	{ id: 'public-library', lat: 49.279725, lon: - 123.115577, reach: 55, heading: 44.8, size: [ 148, 78 ], clear: [ - 76, - 42, 33, 42 ] },
	{ id: 'rogers-arena', lat: 49.277786, lon: - 123.108774, reach: 70, heading: 127.2, size: [ 140, 115 ], clear: [ - 25, - 25, 40, 20 ] },
	{ id: 'convention-centre', lat: 49.28909, lon: - 123.116013, reach: 100, heading: 113.1, size: [ 202, 141 ], clear: [ - 95, - 72, 95, 72 ] },
	{ id: 'marine-building', lat: 49.287452, lon: - 123.117143, reach: 20, heading: 43.8, size: [ 26, 26 ], clear: [ - 10, - 10, 10, 10 ] },
	{ id: 'sun-tower', lat: 49.281, lon: - 123.108474, reach: 20, heading: 36.5, size: [ 36, 23 ], clear: [ - 18, - 11, 18, 11 ] },
	{ id: 'dominion-building', lat: 49.28298, lon: - 123.109698, reach: 20, heading: 15.4, size: [ 38, 27 ], clear: [ - 20, - 5, 3, 14 ] },
	{ id: 'vancouver-city-hall', lat: 49.260888, lon: - 123.113957, reach: 38, heading: 91.3, size: [ 77, 38 ], clear: [ - 36, - 20, 36, 20 ] },
	{ id: 'vancouver-house', lat: 49.274937, lon: - 123.131021, reach: 26, heading: 18.3, size: [ 52, 45 ], clear: [ - 12, - 6, 10, 4 ] },
	{ id: 'planetarium', lat: 49.276256, lon: - 123.144447, reach: 24, heading: 154.7, size: [ 44, 44 ], clear: [ - 5, - 5, 5, 5 ] },
	{ id: 'bloedel-conservatory', lat: 49.242065, lon: - 123.113768, reach: 23, heading: 0, size: [ 46, 46 ], clear: [ - 5, - 5, 5, 5 ] },
	{ id: 'burrard-bridge', lat: 49.27552, lon: - 123.136816, reach: 0, heading: 63.7, size: [ 105, 40 ] },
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
	{ id: 'st-pauls', lat: 51.51378, lon: - 0.09843, far: 190, reach: 80, heading: 266, size: [ 164, 80 ], clear: [ - 82, - 44, 82, 44 ], stand: [ 210, 39 ], flat: true },
	{ id: 'buckingham-palace', lat: 51.500889, lon: - 0.142515, far: 260, reach: 80, heading: 56, size: [ 150, 122 ], clear: [ - 60, - 76, 78, 48 ], stand: [ 300, - 13, 70, - 15 ], open: 14, flat: true },
	{ id: 'victoria-memorial', lat: 51.501838, lon: - 0.140587, far: 120, reach: 18, heading: 54, size: [ 34, 34 ], clear: [ - 17, - 17, 17, 17 ], stand: [ 120, 0 ] },
	{ id: 'westminster-abbey', lat: 51.499403, lon: - 0.127389, far: 170, reach: 80, heading: 276, size: [ 166, 92 ], clear: [ - 95, - 56, 82, 42 ], stand: [ 170, 12 ], flat: true },
	{ id: 'nelsons-column', lat: 51.507757, lon: - 0.127926, far: 130, reach: 14, heading: 164, size: [ 24, 24 ], clear: [ - 14, - 14, 14, 14 ], stand: [ 120, 4 ] },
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
	// Chicago (models: scripts/blender/chicago.py).
	{ id: 'willis-tower', lat: 41.878734, lon: - 87.635961, far: 420, reach: 74, heading: 89, size: [ 92, 119 ], clear: [ - 40, - 54, 40, 54 ], stand: [ - 39, 298 ] },
	{ id: 'hancock-tower', lat: 41.898817, lon: - 87.623094, far: 380, reach: 51, heading: 89, size: [ 82, 52 ], clear: [ - 34, - 22, 34, 22 ], stand: [ - 269, 59 ] },
	{ id: 'marina-city', lat: 41.888208, lon: - 87.628489, far: 240, reach: 24, heading: 9.5, size: [ 39, 39 ], clear: [ - 15, - 15, 15, 15 ], open: 12, open: 12, stand: [ - 168, 78 ] },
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
	{ id: 'cloud-gate', lat: 41.882688, lon: - 87.623332, far: 90, reach: 16, heading: 0, size: [ 26, 18 ], clear: [ - 42, - 24, 42, 24 ], open: 16, open: 16, stand: [ 0, - 85 ] },
	{ id: 'pritzker-pavilion', lat: 41.883508, lon: - 87.621891, far: 190, reach: 93, heading: 89, size: [ 93, 150 ], clear: [ - 44, - 26, 44, 110 ], stand: [ 74, 186 ] },
	{ id: 'chicago-water-tower', lat: 41.89717, lon: - 87.624437, far: 110, reach: 10, heading: 88.5, size: [ 15, 16 ], clear: [ - 10, - 10, 10, 10 ], stand: [ 4, 143 ] },
	{ id: 'wrigley-field', lat: 41.94815, lon: - 87.655572, far: 190, reach: 118, heading: 89, size: [ 190, 186 ], clear: [ - 90, - 88, 90, 88 ], open: 14, stand: [ - 95, 78 ] },
	{ id: 'aqua-tower', lat: 41.886325, lon: - 87.619906, far: 330, reach: 61, heading: 89, size: [ 98, 95 ], clear: [ - 44, - 42, 44, 42 ], stand: [ - 187, 213 ] },
	{ id: 'wabash-tower', lat: 41.888874, lon: - 87.626458, far: 400, reach: 67, heading: 46.5, size: [ 108, 43 ], clear: [ - 48, - 20, 48, 20 ], stand: [ - 257, 292 ] },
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
	{ id: 'light-canopy', lat: 36.170709, lon: - 115.14406, far: 280, reach: 283, heading: 118, size: [ 457, 30 ], clear: [ - 1, - 1, 1, 1 ], stand: [ - 144, 0 ] },
	{ id: 'neon-cowboy', lat: 36.171094, lon: - 115.145169, far: 60, reach: 5, heading: 298, size: [ 2, 8 ], clear: [ - 1, - 1, 1, 1 ], stand: [ 34, 10 ] },
	{ id: 'pink-dome', lat: 36.138184, lon: - 115.166392, far: 240, reach: 99, heading: 0, size: [ 131, 159 ], clear: [ - 60, - 74, 60, 74 ], stand: [ 104, 38 ] },
	// Los Angeles (models: scripts/blender/los_angeles.py).
	{ id: 'la-city-hall', lat: 34.053695, lon: - 118.242771, far: 330, reach: 100, heading: 308, size: [ 150, 132 ], clear: [ - 70, - 62, 70, 62 ], stand: [ 315, - 61 ] },
	{ id: 'beverly-hills-city-hall', lat: 34.072898, lon: - 118.400432, far: 200, reach: 145, heading: 320, size: [ 200, 210 ], clear: [ - 90, - 70, 60, 140 ], stand: [ 187, 47 ] },
	{ id: 'griffith-observatory', lat: 34.118253, lon: - 118.300348, far: 180, reach: 77, heading: 0, size: [ 132, 80 ], clear: [ - 40, - 42, 40, 42 ], flat: true, stand: [ 77, 12 ] },
	{ id: 'capitol-records', lat: 34.103158, lon: - 118.326365, far: 170, reach: 39, heading: 270, size: [ 46, 64 ], clear: [ - 20, - 36, 20, 28 ], open: 12, stand: [ 162, 1 ] },
	{ id: 'eastern-columbia', lat: 34.042745, lon: - 118.256208, far: 190, reach: 33, heading: 128, size: [ 40, 52 ], clear: [ - 19, - 24, 19, 24 ], stand: [ - 123, 32 ] },
	{ id: 'wiltern', lat: 34.061276, lon: - 118.308509, far: 170, reach: 64, heading: 315, size: [ 90, 90 ], clear: [ - 42, - 42, 42, 42 ], open: 14, stand: [ - 66, 137 ] },
	{ id: 'hollywood-sign', lat: 34.1341, lon: - 118.3215, far: 260, reach: 59, heading: 170, size: [ 20, 116 ], clear: [ - 4, - 4, 4, 4 ], summit: true, stand: [ 464, 635 ] },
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
	{ id: 'cinema-dome', lat: 34.097625, lon: - 118.3281, far: 130, reach: 37, heading: 180, size: [ 60, 44 ], clear: [ - 22, - 22, 30, 22 ], stand: [ 56, 6 ] },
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

// ( dx, dy ) m east and north of a landmark's middle, as m along its heading and to the right of that.
export function ownAxes( icon, dx, dy ) {

	const a = icon.heading * Math.PI / 180;
	return [ dx * Math.sin( a ) + dy * Math.cos( a ), dx * Math.cos( a ) - dy * Math.sin( a ) ];

}

// Whether a building whose middle is ( dx, dy ) m east and north of a landmark, of so much ground (m2), is part of it.
export function partOf( icon, dx, dy, area = 0 ) {

	if ( area > icon.most ) return false;
	if ( ! icon.clear ) return dx * dx + dy * dy < icon.reach ** 2;
	const [ x, z ] = ownAxes( icon, dx, dy );
	const [ x0, z0, x1, z1 ] = icon.clear;
	return x > x0 && x < x1 && z > z0 && z < z1;

}

// The corners (m east and north, flat) of a landmark's own paved ground.
export function yardOf( icon, e, n ) {

	const { yard } = icon;
	if ( ! Array.isArray( yard ) ) return Array.from( { length: 24 }, ( _, i ) => [ e + Math.sin( i / 12 * Math.PI ) * yard, n + Math.cos( i / 12 * Math.PI ) * yard ] );
	const a = icon.heading * Math.PI / 180, sin = Math.sin( a ), cos = Math.cos( a ), [ x0, z0, x1, z1 ] = yard;
	return [ [ x0, z0 ], [ x0, z1 ], [ x1, z1 ], [ x1, z0 ] ].map( ( [ x, z ] ) => [ e + x * sin + z * cos, n + x * cos - z * sin ] );

}

// Whether a spot is in one of a city's landmarks' yards.
export function inYard( landmarks, east, north ) {

	for ( const { yard, at, heading } of landmarks ?? [] ) if ( yard ) {

		const dx = east - at[ 0 ], dy = north - at[ 1 ], a = heading * Math.PI / 180;
		if ( Math.abs( dx ) > 200 || Math.abs( dy ) > 200 ) continue;
		if ( ! Array.isArray( yard ) ) { if ( Math.hypot( dx, dy ) < yard ) return true; continue; }
		const x = dx * Math.sin( a ) + dy * Math.cos( a ), z = dx * Math.cos( a ) - dy * Math.sin( a );
		if ( x > yard[ 0 ] && x < yard[ 2 ] && z > yard[ 1 ] && z < yard[ 3 ] ) return true;

	}
	return false;

}

// Where a drive to see a landmark at ( e, n ) begins, if it says: what openStart (under-roof.js) wants of a spot, the best of them.
export function standOf( icon, e, n ) {

	if ( ! icon.stand ) return null;
	const a = icon.heading * Math.PI / 180, [ x, z, tx = 0, tz = 0 ] = icon.stand;
	const at = [ + ( e + x * Math.sin( a ) + z * Math.cos( a ) ).toFixed( 1 ), + ( n + x * Math.cos( a ) - z * Math.sin( a ) ).toFixed( 1 ) ];
	return { d: - 1, at, heading: Math.round( icon.heading + Math.atan2( tz - z, tx - x ) * 180 / Math.PI + 540 ) % 360 - 180 };

}

// The line a landmark's own view is kept open along ( `open`): [ from east, north, to east, north, m each side ] or null.
export function viewOf( icon, e, n ) {

	const from = icon.open && standOf( icon, e, n );
	return from ? [ ...from.at, + e.toFixed( 1 ), + n.toFixed( 1 ), icon.open ] : null;

}

// Whether a spot is in the way of one of a city's landmarks' views.
export function inView( landmarks, east, north ) {

	for ( const { view } of landmarks ?? [] ) if ( view ) {

		const [ e0, n0, e1, n1, wide ] = view, dx = e1 - e0, dy = n1 - n0, length = Math.hypot( dx, dy ) || 1;
		const along = ( ( east - e0 ) * dx + ( north - n0 ) * dy ) / length;
		if ( along > - 10 && along < length && Math.abs( ( east - e0 ) * dy - ( north - n0 ) * dx ) / length < wide ) return true;

	}
	return false;

}

// The famous ones in a city from the list (cities.js) that its own file hasn't got: what to add to its
// `landmarks`, and which of its buildings (by index) stand where they do. Changes nothing itself.
export function iconsIn( city ) {

	const [ lat0, lon0 ] = city.origin, [ w, h ] = city.size, cos = Math.cos( lat0 * Math.PI / 180 ), had = new Set( ( city.landmarks ?? [] ).map( l => l.id ) );
	const landmarks = [], replaced = new Set();
	for ( const icon of ICON_PLACES ) {

		const e = ( icon.lon - lon0 ) * Math.PI / 180 * 6371008.8 * cos, n = ( icon.lat - lat0 ) * Math.PI / 180 * 6371008.8;
		if ( had.has( icon.id ) || icon.kit || Math.abs( e ) > w / 2 - icon.reach || Math.abs( n ) > h / 2 - icon.reach ) continue;
		landmarks.push( { id: icon.id, ...( icon.as ? { as: icon.as } : {} ), code: true, at: [ + e.toFixed( 1 ), + n.toFixed( 1 ) ], heading: icon.heading, size: icon.size ?? [ icon.reach * 2, icon.reach * 2 ], summit: icon.summit, ...( icon.deck ? { deck: true } : {} ) } );
		city.buildings.forEach( ( [ ring ], index ) => {

			if ( Math.abs( ring[ 0 ] / 10 - e ) > 400 || Math.abs( ring[ 1 ] / 10 - n ) > 400 ) return;
			const [ x, y, area ] = middleOf( ring );
			if ( partOf( icon, x - e, y - n, area ) ) replaced.add( index );

		} );

	}

	return { landmarks, replaced };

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
