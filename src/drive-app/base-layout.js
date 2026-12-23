// How your Moon base is laid out on the ground (docs/world-drive.md, "The Moon base's look"): the
// paved yard in front of the garage, the paths from it to each building that's there, the wheel
// tracks across the dust, where the lamps and the clutter stand, and the light they all throw. All of
// it for looks: nothing here decides where a building is (moon-base.js's SPOTS, never moved) or what
// the car can do. base-ground.js paints it and base-life.js stands the lamps and people on it.
//
// Places are [ east, north ] of the garage's middle, in metres.

const WARM = 0xffbd78;
const COOL = 0x8fc8ff;
const GROW = 0xff63d2;
const ICE = 0x6fdcff;

// What each building stands on, how it's reached, and the light it throws on the ground.
// disc / box: its paving; from: where its path leaves the main one (null: no path); edge: how far
// from its middle the path stops.
const SITES = {
	'base-greenhouse': { disc: 15.5, from: [ 0, - 62 ], edge: 14, pools: [ { r: 27, colour: GROW, strength: 0.85 }, { off: [ 0, - 12 ], r: 11, colour: WARM, strength: 0.7 } ] },
	'base-helium': { box: [ - 9, - 12, 9, 12 ], from: [ 0, - 40 ], edge: 9, pools: [ { r: 24, colour: ICE, strength: 0.7 } ] },
	'base-solar': { from: [ 0, - 96 ], edge: 10, pools: [] },
	'base-observatory': { disc: 10, from: [ 0, - 70 ], edge: 9, pools: [ { r: 17, colour: COOL, strength: 0.5 } ] },
	'base-refinery': { disc: 13, from: [ 0, - 80 ], edge: 11, pools: [ { r: 25, colour: WARM, strength: 0.8 } ] },
	'base-habitat': { disc: 17, from: [ 0, - 34 ], edge: 14, pools: [ { r: 32, colour: WARM, strength: 0.8 } ] },
	'base-hauler': { box: [ - 11, - 11, 11, 11 ], from: [ 0, - 30 ], edge: 10, pools: [ { r: 20, colour: WARM, strength: 0.7 } ] },
	'base-lander': { disc: 21, from: [ 0, - 112 ], edge: 19, pools: [ { r: 34, colour: COOL, strength: 0.7 } ] },
	'base-mass-driver': { box: [ - 9, - 8, 9, 8 ], from: [ 0, - 40 ], edge: 8, pools: [ { r: 24, colour: COOL, strength: 0.6 } ] },
	'base-dome-city': { disc: 66, from: [ 0, - 205 ], edge: 64, pools: [ { r: 95, colour: WARM, strength: 0.75 } ] },
	'base-trade-port': { box: [ - 30, - 24, 30, 24 ], from: [ 0, - 190 ], edge: 28, pools: [ { r: 48, colour: WARM, strength: 0.7 } ] },
	'base-launch': { disc: 32, from: [ 0, - 215 ], edge: 30, pools: [ { r: 60, colour: COOL, strength: 0.8 } ] },
};

// The yard's paving (west, south, east, north), and the main path south from it.
const YARD = [ - 19, - 33, 19, - 5.5 ];
const WIDE = 8.5;

// A bent way from a to b, leaving a square to the main path.
function bend( a, b, steps = 14 ) {

	const mid = [ a[ 0 ] + ( b[ 0 ] - a[ 0 ] ) * 0.55, a[ 1 ] ];
	return Array.from( { length: steps + 1 }, ( _, i ) => {

		const t = i / steps, k = 1 - t;
		return [ 0, 1 ].map( c => k * k * a[ c ] + 2 * k * t * mid[ c ] + t * t * b[ c ] );

	} );

}

// The same every time (no Math.random: a base looks the same each visit).
function seeded( seed ) {

	return () => ( seed = seed * 16807 % 2147483647 ) / 2147483647;

}

// has: the ids owned; level: the base's (1 to 5); spots: moon-base.js's SPOTS ({ id: { east, north } }).
// → { paving, tracks, lines, pools } for base-ground.js, and { lamps, props, walks } for base-life.js.
export function layoutOf( has, level, spots ) {

	const paving = [ { box: YARD, round: 5 }, { at: [ 0, - 45 ], r: 9.5 } ];
	const tracks = [], lines = [], pools = [], lamps = [], props = [], walks = [];
	const random = seeded( 7 );
	const sites = Object.keys( SITES ).filter( id => has.has( id ) );
	// The main path, as far south as there's something to reach.
	const south = Math.min( - 72, ...sites.map( id => SITES[ id ].from[ 1 ] ) );
	paving.push( { points: [ [ 0, - 28 ], [ 0, south ] ], width: WIDE } );
	lines.push( { points: [ [ 0, - 58 ], [ 0, south + 2 ] ], width: 0.35, dash: [ 3, 3 ] } );
	// The yard: the garage's lane, its two bays, and the ring the car's put down on.
	for ( const x of [ - 4.2, 4.2 ] ) lines.push( { points: [ [ x, - 8 ], [ x, - 31 ] ], width: 0.32 } );
	for ( const s of [ - 1, 1 ] ) {

		lines.push( { points: [ [ s * 17, - 11 ], [ s * 17, - 30 ], [ s * 7, - 30 ] ], width: 0.28 } );
		for ( const n of [ - 17, - 23.5 ] ) lines.push( { points: [ [ s * 17, n ], [ s * 9, n ] ], width: 0.28 } );

	}
	lines.push( { at: [ 0, - 45 ], r: 8.2, ring: 0.35 }, { at: [ 0, - 45 ], r: 1.1, ring: 0.3 } );
	pools.push(
		// Out of the garage's open door, and the floods over it.
		{ at: [ 0, - 11 ], r: 15, colour: WARM, strength: 1 },
		{ at: [ 0, - 19 ], r: 26, colour: WARM, strength: 0.45 },
	);

	for ( const id of sites ) {

		const { east, north } = spots[ id ];
		const site = SITES[ id ];
		if ( site.disc ) paving.push( { at: [ east, north ], r: site.disc } );
		if ( site.box ) paving.push( { box: [ east + site.box[ 0 ], north + site.box[ 1 ], east + site.box[ 2 ], north + site.box[ 3 ] ], round: 3 } );
		const [ x, n ] = site.from;
		const l = Math.hypot( east - x, north - n ) || 1;
		const end = [ east - ( east - x ) / l * site.edge * 0.8, north - ( north - n ) / l * site.edge * 0.8 ];
		const way = bend( [ x, n ], end );
		paving.push( { points: way, width: 5.5 } );
		for ( const pool of site.pools ) pools.push( { ...pool, at: [ east + ( pool.off?.[ 0 ] ?? 0 ), north + ( pool.off?.[ 1 ] ?? 0 ) ] } );
		// A lamp part way along a long one.
		if ( l > 40 ) for ( let i = 5; i < way.length - 1; i += 5 ) lamps.push( { at: [ way[ i ][ 0 ], way[ i ][ 1 ] + 4.2 ], heading: 180 } );
		tracks.push( { points: loop( [ east, north ], ( site.disc ?? 13 ) + 6, random ), width: 0.7, twin: 2.4, strength: 0.75 } );
		walks.push( { points: way.map( ( [ a, b ] ) => [ a + 1.6, b - 1.6 ] ), n: 1 } );

	}

	// The farm ring's two more domes.
	if ( has.has( 'base-ring' ) ) for ( const at of [ [ - 28, - 81 ], [ - 46, - 82 ] ] ) {

		paving.push( { at, r: 9.5 } );
		pools.push( { at, r: 19, colour: GROW, strength: 0.7 } );

	}

	if ( has.has( 'base-statue' ) ) {

		paving.push( { at: [ - 18, - 26 ], r: 7 } );
		pools.push( { at: [ - 18, - 26 ], r: 13, colour: WARM, strength: 0.8 } );

	}

	if ( has.has( 'base-road' ) ) paving.push( { points: bend( [ 0, - 24 ], [ 24, - 30 ] ), width: 6.5 } );

	// Lamps down both sides of the main path.
	for ( let n = - 36, i = 0; n > south + 4; n -= 19, i ++ ) {

		if ( Math.abs( n + 45 ) > 8 ) for ( const s of [ - 1, 1 ] ) lamps.push( { at: [ s * 6.4, n ], heading: s > 0 ? 270 : 90 } );
		else for ( const s of [ - 1, 1 ] ) lamps.push( { at: [ s * 10.8, n ], heading: s > 0 ? 270 : 90 } );

	}

	for ( const { at, heading } of lamps ) {

		// (Its head hangs over the way it faces.)
		const a = heading / 180 * Math.PI;
		pools.push( { at: [ at[ 0 ] + Math.sin( a ) * 1.8, at[ 1 ] + Math.cos( a ) * 1.8 ], r: 12.5, colour: WARM, strength: 0.95 } );

	}

	// What's lying about from the first day (an outpost somebody lives at), on the yard's edges.
	props.push(
		{ kind: 'mast', at: [ - 27, - 9 ], heading: 0 },
		{ kind: 'rover', at: [ 13, - 20.5 ], heading: 262 },
		{ kind: 'crates', at: [ - 14.2, - 9.5 ], heading: 8 },
		{ kind: 'crates', at: [ 23.5, - 31 ], heading: 118 },
		{ kind: 'tanks', at: [ 24, - 13 ], heading: 0 },
		{ kind: 'crate', at: [ - 10.8, - 10.5 ], heading: 31 },
		{ kind: 'crate', at: [ 21, - 34.5 ], heading: 75 },
		{ kind: 'spool', at: [ - 22.5, - 18.5 ], heading: 40 },
		{ kind: 'flood', at: [ - 20.5, - 7.5 ], heading: 142 },
		{ kind: 'flood', at: [ 20.5, - 7.5 ], heading: 218 },
	);
	for ( const [ x, a ] of [ [ - 20.5, 142 ], [ 20.5, 218 ] ] ) pools.push( { at: [ x + Math.sin( a / 180 * Math.PI ) * 8, - 7.5 + Math.cos( a / 180 * Math.PI ) * 8 ], r: 17, colour: COOL, strength: 0.65 } );
	pools.push( { at: [ - 27, - 9 ], r: 6, colour: 0xff5a4a, strength: 0.5 }, { at: [ 24, - 13 ], r: 8, colour: ICE, strength: 0.55 } );
	// Low lights along the edges of the yard and round the ring.
	for ( let i = 0; i < 12; i ++ ) {

		const a = ( i + 0.5 ) / 12 * Math.PI * 2;
		// (None across the path.)
		if ( Math.abs( Math.sin( a ) ) > 0.5 ) props.push( { kind: 'marker', at: [ Math.sin( a ) * 9.9, - 45 + Math.cos( a ) * 9.9 ], heading: 0 } );

	}
	for ( const s of [ - 1, 1 ] ) for ( const n of [ - 13, - 19, - 25, - 31 ] ) props.push( { kind: 'marker', at: [ s * 19.6, n ], heading: 0 } );

	// The people: about the yard, and up and down the main path. More as the base grows.
	walks.push(
		{ points: [ [ - 9, - 13 ], [ - 13, - 24 ], [ - 7, - 33 ], [ - 5.2, - 60 ], [ - 5.2, south ] ], n: 1 + Math.min( 3, level ) },
		{ points: [ [ 9, - 11 ], [ 16, - 16 ], [ 15.5, - 27 ], [ 5.4, - 36 ], [ 5.4, south ] ], n: 1 + Math.min( 2, level ) },
	);
	// The robots: round and round the yard, carrying a crate.
	const carts = [ { points: [ [ - 16, - 14 ], [ - 16, - 30 ], [ 3.2, - 33 ], [ 3.2, south ], [ 1.4, south ], [ 1.4, - 34 ], [ 10, - 28 ], [ 9, - 14 ], [ - 4, - 24 ] ], n: 1 + Math.floor( level / 2 ) } ];

	// Where it's been driven: in off the plain, round the yard, out toward the craters.
	for ( const points of [
		[ [ - 7, - 62 ], [ - 14, - 84 ], [ - 40, - 104 ], [ - 90, - 112 ], [ - 160, - 98 ] ],
		[ [ 3, - 70 ], [ 9, - 100 ], [ 4, - 150 ], [ 22, - 220 ], [ 12, - 330 ] ],
		[ [ 19, - 27 ], [ 44, - 22 ], [ 90, - 30 ], [ 150, - 34 ], [ 215, - 50 ] ],
		[ [ - 19, - 20 ], [ - 44, - 24 ], [ - 78, - 14 ], [ - 130, - 22 ], [ - 190, 4 ] ],
		[ [ 19, - 14 ], [ 30, - 26 ], [ 28, - 50 ], [ 8, - 57 ] ],
		[ [ - 18, - 30 ], [ - 28, - 44 ], [ - 16, - 55 ], [ - 5, - 54 ] ],
	] ) tracks.push( { points: curve( points, random ), width: 0.75, twin: 2.5, strength: 0.7 } );
	// Boot-worn ground round the yard and the lamps.
	tracks.push( { points: [ [ - 24, - 8 ], [ - 27, - 12 ], [ - 22, - 20 ], [ - 19, - 34 ], [ - 8, - 38 ] ], width: 5, strength: 0.4 }, { points: [ [ 22, - 9 ], [ 25, - 18 ], [ 22, - 33 ], [ 8, - 38 ] ], width: 5, strength: 0.4 }, { points: [ [ 0, - 34 ], [ 0, south - 6 ] ], width: WIDE + 5, strength: 0.4 } );
	return { paving, tracks, lines, pools, lamps, props, walks, carts };

}

// A loose loop round a building.
function loop( [ x, n ], r, random ) {

	const points = [];
	for ( let i = 0; i <= 40; i ++ ) {

		const a = i / 40 * Math.PI * 2;
		const w = 1 + 0.08 * Math.sin( a * 2 + x ) + 0.05 * Math.sin( a * 3 + n ) + ( random() - 0.5 ) * 0.01;
		points.push( [ x + Math.sin( a ) * r * w, n + Math.cos( a ) * r * w ] );

	}

	return points;

}

// A smooth way through points (Catmull-Rom), a little unsteady, as a driver is.
export function curve( points, random = () => 0.5, steps = 12 ) {

	const out = [];
	for ( let i = 0; i < points.length - 1; i ++ ) {

		const p = [ points[ Math.max( 0, i - 1 ) ], points[ i ], points[ i + 1 ], points[ Math.min( points.length - 1, i + 2 ) ] ];
		for ( let k = 0; k < steps; k ++ ) {

			const t = k / steps;
			out.push( [ 0, 1 ].map( c => 0.5 * ( 2 * p[ 1 ][ c ] + ( p[ 2 ][ c ] - p[ 0 ][ c ] ) * t + ( 2 * p[ 0 ][ c ] - 5 * p[ 1 ][ c ] + 4 * p[ 2 ][ c ] - p[ 3 ][ c ] ) * t * t + ( 3 * p[ 1 ][ c ] - p[ 0 ][ c ] - 3 * p[ 2 ][ c ] + p[ 3 ][ c ] ) * t ** 3 ) + ( random() - 0.5 ) * 0.2 ) );

		}

	}

	out.push( points.at( - 1 ) );
	return out;

}
