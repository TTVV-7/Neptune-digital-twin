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
// yard: the box (as `clear` is), or how far round it, of paved ground that's its own: no lawn, trees or street things there.
// flat: the ground in its `yard`, or its `clear`, is made level. open: no trees within this many metres of the line between that spot and it.
// Add one here and its builder in icons.js, or its model's file to landmarks.js's ICONS.
export const ICON_PLACES = [
	{ id: 'eiffel-tower', lat: 48.85826, lon: 2.29451, reach: 72, heading: 46 },
	{ id: 'arc-de-triomphe', lat: 48.87378, lon: 2.29504, reach: 28, heading: 116 },
	{ id: 'statue-of-liberty', lat: 40.68925, lon: - 74.04450, reach: 48, heading: 135 },
	{ id: 'london-eye', lat: 51.50330, lon: - 0.11953, reach: 66, heading: 10 },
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
];

// Whether a building whose middle is ( dx, dy ) m east and north of a landmark, of so much ground (m2), is part of it.
export function partOf( icon, dx, dy, area = 0 ) {

	if ( area > icon.most ) return false;
	if ( ! icon.clear ) return dx * dx + dy * dy < icon.reach ** 2;
	const a = icon.heading * Math.PI / 180, x = dx * Math.sin( a ) + dy * Math.cos( a ), z = dx * Math.cos( a ) - dy * Math.sin( a );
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
		landmarks.push( { id: icon.id, code: true, at: [ + e.toFixed( 1 ), + n.toFixed( 1 ) ], heading: icon.heading, size: icon.size ?? [ icon.reach * 2, icon.reach * 2 ], summit: icon.summit } );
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
