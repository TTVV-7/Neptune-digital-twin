// What's up in the air on a fair day, by what's under it: hot-air balloons over open country (a sky full of them where they're known for
// it), paragliders along steep hills, kites over the beach. Which, where and how high; aloft.js draws them and moves them. Plain sums.
const luckOf = seed => { let n = 0; return () => { const v = Math.sin( ++ n * 91.7 + seed * 47.3 ) * 43758.5453; return v - Math.floor( v ); }; };

// Where people go for the balloons: [ lat, lon, how many ].
const BALLOONS = [ [ 38.643, 34.830, 26 ], [ 21.170, 94.860, 14 ], [ 35.195, - 106.598, 20 ], [ 38.430, - 122.380, 8 ], [ 25.720, 32.610, 14 ], [ 19.692, - 98.844, 12 ], [ 47.330, 0.780, 7 ], [ 51.447, - 2.640, 9 ], [ - 2.333, 34.833, 8 ], [ - 1.490, 35.140, 8 ], [ - 37.660, 145.440, 7 ],
	[ 34.869, - 111.761, 7 ], [ 46.474, 7.130, 12 ], [ 33.518, - 117.090, 7 ], [ 18.920, 102.448, 8 ], [ 33.690, - 111.890, 8 ], [ 48.970, 5.880, 9 ], [ 45.300, - 73.250, 8 ] ];
const apart = ( lat, lon, a, b ) => Math.hypot( ( lat - a ) * 111.3, ( lon - b ) * 111.3 * Math.cos( lat * Math.PI / 180 ) );

// How far out they go (m from the middle), and where one that's drifted off comes back in.
export const ROUND = 2600;

/**
 * @param ground { columns, rows, spacing, west, north, kinds, kinds_names, heights }
 * @param sea seaDistance( ground ) · lat, lon · buildings how many there are · flying whether there's an airfield (nothing floats about over one)
 * @param room( e, n ) whether a kite may be flown from there
 * @returns { balloons: [ { at, up (over the ground), look, hex: 0-7, seed } ], gliders: [ { at, up (its height), r, seed } ], kites: [ { at, long, kind, seed } ] }
 */
export function planAloft( ground, { sea = null, lat = 0, lon = 0, buildings = 0, flying = false, small = false, room = () => true } = {} ) {

	const { columns, rows, spacing, west, north, kinds, heights, kinds_names: names = [ 'land', 'sea', 'green', 'sand', 'lake' ] } = ground, count = names.map( () => 0 ), luck = luckOf( Math.abs( lat * 7.1 + lon * 3.3 ) + 2 );
	let low = Infinity, high = - Infinity, top = 0;
	for ( let i = 0; i < kinds.length; i ++ ) { count[ kinds[ i ] ] ++; const h = heights?.[ i ] ?? 0; if ( h < low ) low = h; if ( h > high ) { high = h; top = i; } }
	const share = ( ...all ) => all.reduce( ( sum, name ) => sum + ( count[ names.indexOf( name ) ] ?? 0 ), 0 ) / kinds.length, wide = columns * rows * spacing * spacing / 1e6, balloons = [], gliders = [], kites = [];
	const known = Math.max( 0, ...BALLOONS.map( ( [ a, b, n ] ) => apart( lat, lon, a, b ) < 14 ? n : 0 ) );
	// Open country: fields and meadows, with few houses, no great hills and no airfield.
	const open = share( 'crop', 'meadow' ) > 0.38 && buildings / wide < 420 && Math.abs( lat ) < 58 && high - low < 260;
	if ( ! flying ) for ( let i = 0, most = Math.round( ( known || ( open ? 4 : 0 ) ) * ( small ? 0.6 : 1 ) ); i < most; i ++ ) {

		const a = luck() * 6.283, r = ( 0.12 + 0.8 * Math.sqrt( luck() ) ) * ROUND * ( known ? 0.8 : 0.7 );
		balloons.push( { at: [ Math.sin( a ) * r, Math.cos( a ) * r ], up: 70 + 330 * luck() ** 1.4, look: i % 4, hex: Math.floor( luck() * 8 ), seed: luck() } );

	}
	// Steep hills: they go round over the highest ground, where the air goes up it.
	if ( ! flying && high - low > 230 && Math.abs( lat ) < 62 ) for ( let i = 0; i < ( small ? 2 : 4 ); i ++ ) {

		const e = west + ( top % columns ) * spacing, n = north - Math.floor( top / columns ) * spacing, a = luck() * 6.283, far = 60 + 260 * luck();
		gliders.push( { at: [ e + Math.sin( a ) * far, n + Math.cos( a ) * far ], up: high + 25 + 130 * luck(), r: 38 + 30 * luck(), seed: luck() } );

	}
	// A beach: flown from the sand, a good way apart, and not by every beach.
	const sand = names.indexOf( 'sand' ), most = small ? 3 : 7;
	if ( sea && sand >= 0 && share( 'sand' ) > 0.002 ) for ( let tries = 0; tries < 900 && kites.length < most; tries ++ ) {

		const i = Math.floor( luck() * kinds.length ), e = west + ( i % columns ) * spacing, n = north - Math.floor( i / columns ) * spacing;
		if ( kinds[ i ] !== sand || ! ( Math.abs( sea[ i ] ) < 70 ) || ! room( e, n ) || kites.some( k => Math.hypot( k.at[ 0 ] - e, k.at[ 1 ] - n ) < 45 ) ) continue;
		kites.push( { at: [ e, n ], long: 32 + 40 * luck(), kind: kites.length % 3, seed: luck() } );

	}
	return { balloons, gliders, kites };

}

/** Where a balloon is at `t` seconds, the wind carrying it: [ e, n, how much of it's there (0 to 1: one far out comes back in on the other side) ]. */
export function balloonAt( { at: [ e, n ], seed }, wind, t ) {

	const far = Math.hypot( ...wind ) || 1, [ ux, uy ] = [ wind[ 0 ] / far, wind[ 1 ] / far ], across = - e * uy + n * ux, half = Math.sqrt( Math.max( 1, ROUND * ROUND - across * across ) ), speed = far * ( 0.8 + 0.4 * seed );
	const along = ( ( e * ux + n * uy + speed * t + half ) % ( 2 * half ) + 2 * half ) % ( 2 * half ) - half;
	return [ along * ux - across * uy, along * uy + across * ux, Math.min( 1, ( half - Math.abs( along ) ) / 120 ) ];

}
