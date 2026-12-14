// Mars's weather (docs/world-drive.md, "Mars's dust devils and dust storms"): plain numbers, no
// three.js, so they're tested in node (scripts/test-drive-mars-weather.mjs); mars-weather.js draws
// them. Everything here comes from the time and the place alone, hashed, so everyone on Mars at the
// same moment sees the same storms and the same dust devils in the same places, with nothing asked of
// the Worker.
//
// What's real about it:
// - The season. Mars's season is its solar longitude, Ls (0° the northern spring equinox, 90° northern
//   summer, 180° autumn, 270° winter), worked out from the date by Allison & McEwen's Mars clock
//   (Planet. Space Sci. 48, 2000; NASA GISS's Mars24 uses the same), to well under a degree.
// - Dust storms come mostly in the dusty season, Ls 180° to 330°, round Mars's closest pass of the
//   sun (Ls 251°): regional storms then most years, the planet-wide ones (1971, 2001, 2007, 2018) all
//   started in it. Out of it, local storms still blow up here and there.
// - Dust devils are a spring and summer thing in each hemisphere (the afternoon ground hottest), so
//   the north's peak round Ls 120° and the south's round Ls 300°. Orbiters have seen them hundreds of
//   metres across and kilometres high; Spirit filmed them crossing Gusev crater at a few m/s.
// What's made up: where and when each storm and devil is (hashed), and how often.

const RAD = Math.PI / 180;

// Solar longitude Ls (degrees, 0 to 360) at `ms` (ms since 1970, UTC).
export function marsLs( ms ) {

	// Julian date (TT, close enough: TT - UTC is 69.184 s since 2017) and days from J2000.
	const d = ms / 86400000 + 2440587.5 + 69.184 / 86400 - 2451545;
	const M = ( 19.3871 + 0.52402073 * d ) * RAD;
	const fms = 270.3871 + 0.524038496 * d;
	const centre = ( 10.691 + 3e-7 * d ) * Math.sin( M ) + 0.623 * Math.sin( 2 * M ) + 0.050 * Math.sin( 3 * M ) + 0.005 * Math.sin( 4 * M ) + 0.0005 * Math.sin( 5 * M );
	return ( ( fms + centre ) % 360 + 360 ) % 360;

}

// What the season's called, for the chip: in the hemisphere the car is in.
export function seasonName( ls, lat ) {

	const north = [ 'spring', 'summer', 'autumn', 'winter' ][ Math.floor( ( ( ls % 360 ) + 360 ) % 360 / 90 ) ];
	if ( lat >= 0 ) return north;
	return { spring: 'autumn', summer: 'winter', autumn: 'spring', winter: 'summer' }[ north ];

}

// How dusty the season is, 0 to 1: 1 at perihelion (Ls 251°), 0 at aphelion.
export function dustSeason( ls ) {

	return 0.5 + 0.5 * Math.cos( ( ls - 251 ) * RAD );

}

// Dust storms: a region's storm comes and goes with a value noise over the planet (STORM.lat° by
// STORM.lon° between its points) and over time (STORM.hours h), so a storm is a patch some 1,000 km
// across that builds over hours, sits for a while, drifts and clears. `chance`: the share of Mars
// under a storm out of season and in it.
export const STORM = { lat: 18, lon: 24, hours: 6, chance: [ 0.15, 0.32 ], edge: 0.1 };
// In a full storm: the haze's half-distance (m; the clear sky's is body.js's 30 km), how much of the
// sun is lost, and the wind (m/s; real storms' winds are 20 to 30 m/s, but in air 1% of the Earth's,
// so they'd hardly push a car: here they only carry the dust).
export const STORM_LOOK = { half: 140, sunLost: 0.72, wind: 26 };

function mix( h ) {

	h = Math.imul( h ^ ( h >>> 16 ), 0x7feb352d );
	h = Math.imul( h ^ ( h >>> 15 ), 0x846ca68b );
	return ( h ^ ( h >>> 16 ) ) >>> 0;

}

const unit = h => h / 0x100000000;
const hash3 = ( a, b, c, salt ) => unit( mix( mix( mix( salt ^ Math.imul( a, 0x27d4eb2d ) ) ^ Math.imul( b, 0x165667b1 ) ) ^ Math.imul( c, 0x9e3779b1 ) ) );
const smooth = t => t * t * ( 3 - 2 * t );

// A smooth value noise, 0 to 1, over lattice coordinates ( x, y, t ), its value at each lattice point
// hashed; x wraps every `wrap` points (round the planet).
function noise3( x, y, t, wrap, salt ) {

	const x0 = Math.floor( x ), y0 = Math.floor( y ), t0 = Math.floor( t );
	const fx = smooth( x - x0 ), fy = smooth( y - y0 ), ft = smooth( t - t0 );
	const at = ( i, j, k ) => hash3( ( ( i % wrap ) + wrap ) % wrap, j, k, salt );
	const lerp = ( a, b, f ) => a + ( b - a ) * f;
	const plane = k => lerp( lerp( at( x0, y0, k ), at( x0 + 1, y0, k ), fx ), lerp( at( x0, y0 + 1, k ), at( x0 + 1, y0 + 1, k ), fx ), fy );
	return lerp( plane( t0 ), plane( t0 + 1 ), ft );

}

// The share of a value noise's values (two octaves, averaged) over `level`, near enough: its values
// bunch in the middle, so a chance is turned into the level it's over by this table's lookup.
function levelFor( chance ) {

	// (Measured over 400,000 points: the noise below is over these levels these shares of the time.)
	const table = [ [ 0.05, 0.724 ], [ 0.1, 0.678 ], [ 0.2, 0.619 ], [ 0.3, 0.575 ], [ 0.4, 0.537 ], [ 0.5, 0.5 ] ];
	if ( chance <= table[ 0 ][ 0 ] ) return table[ 0 ][ 1 ];
	for ( let n = 1; n < table.length; n ++ ) {

		const [ c1, l1 ] = table[ n ], [ c0, l0 ] = table[ n - 1 ];
		if ( chance <= c1 ) return l0 + ( l1 - l0 ) * ( chance - c0 ) / ( c1 - c0 );

	}

	return 0.5;

}

// The storm's raw noise at ( lat, lon ) at `ms`: two octaves, the finer drifting east.
export function stormNoise( lat, lon, ms ) {

	const t = ms / 3600000 / STORM.hours;
	const wrapA = Math.round( 360 / STORM.lon ), wrapB = wrapA * 2;
	const a = noise3( ( lon + 180 ) / STORM.lon, ( lat + 90 ) / STORM.lat, t, wrapA, 0x51a7 );
	const b = noise3( ( lon + 180 + t * 4 ) / ( STORM.lon / 2 ), ( lat + 90 ) / ( STORM.lat / 2 ), t * 1.7, wrapB, 0x9e11 );
	return 0.65 * a + 0.35 * b;

}

// How stormy it is at ( lat, lon ) at `ms`: 0 clear to 1 the thick of a storm.
export function stormAt( lat, lon, ms, ls = marsLs( ms ) ) {

	const chance = STORM.chance[ 0 ] + ( STORM.chance[ 1 ] - STORM.chance[ 0 ] ) * dustSeason( ls ) ** 1.5;
	const level = levelFor( chance );
	const n = stormNoise( lat, lon, ms );
	const s = ( n - level ) / STORM.edge;
	return s <= 0 ? 0 : s >= 1 ? 1 : smooth( s );

}

// The wind's way (degrees it blows FROM, clockwise from north) and its strength (0 to 1, of a
// storm's), turning slowly over the day, the same everywhere on a region's scale.
export function windAt( lat, lon, ms ) {

	const t = ms / 3600000 / 3;
	const from = noise3( ( lon + 180 ) / 40, ( lat + 90 ) / 30, t, 9, 0x77d1 ) * 720 % 360;
	return { from, strength: 0.3 + 0.7 * noise3( ( lon + 180 ) / 40, ( lat + 90 ) / 30, t, 9, 0x3c19 ) };

}

// How busy with dust devils it is at `lat` in season `ls`, 0 to 1: each hemisphere's spring and
// summer (peaks Ls 120° north, 300° south), both halves near the equator; never quite none.
export function devilSeason( ls, lat ) {

	const north = 0.5 + 0.5 * Math.cos( ( ls - 120 ) * RAD );
	const south = 0.5 + 0.5 * Math.cos( ( ls - 300 ) * RAD );
	const w = smooth( Math.min( 1, Math.max( 0, ( lat + 15 ) / 30 ) ) );
	return 0.15 + 0.85 * ( south + ( north - south ) * w );

}

// Dust devils: Mars cut into cells DEVIL.cell m square; in each, each DEVIL.life s (each cell's own
// offset in that, so they don't all start together) there may be one, drawn from a hash of the cell
// and the slot: where it starts, how wide and high, and it's carried by the wind at `drift` m/s,
// wandering, growing in, then dying away. `chance`: a cell's chance of one, in its season's peak.
// `within`: how far (m) from the car they're looked for. `rush`: s of boost rush for driving into one.
export const DEVIL = { cell: 700, life: 150, chance: 0.3, radius: [ 6, 34 ], height: [ 250, 1600 ], drift: [ 2, 9 ], within: 4000, rush: 8, reach: 1.1 };

// The dust devils within `within` m of ( lat, lon ) on a world of `radius` m at `ms`: [ { id, lat,
// lon, radius (m, at the ground), height (m), strength (0 to 1: growing in and dying away), spin (+1
// anticlockwise, -1 clockwise), age (0 to 1) } ]. None where it's stormy (a storm hides the sun that
// stirs them).
export function devilsNear( lat, lon, ms, { radius, ls = marsLs( ms ), within = DEVIL.within } = {} ) {

	const out = [];
	const mPerLat = radius * RAD;
	const dLat = DEVIL.cell / mPerLat;
	const ci = Math.floor( lat / dLat );
	const rows = Math.ceil( ( within + DEVIL.drift[ 1 ] * DEVIL.life ) / DEVIL.cell );
	for ( let i = ci - rows; i <= ci + rows; i ++ ) {

		const rowLat = ( i + 0.5 ) * dLat;
		if ( Math.abs( rowLat ) > 88 ) continue;
		const mPerLon = mPerLat * Math.cos( rowLat * RAD );
		const dLon = DEVIL.cell / mPerLon;
		const cj = Math.floor( lon / dLon );
		// (Each cell is DEVIL.cell m across in longitude too, so as many either way as rows.)
		const across = rows;
		for ( let j = cj - across; j <= cj + across; j ++ ) {

			const devil = devilIn( i, j, dLat, dLon, ms, ls, mPerLat );
			if ( ! devil ) continue;
			const away = Math.hypot( ( devil.lat - lat ) * mPerLat, ( devil.lon - lon ) * mPerLat * Math.cos( lat * RAD ) );
			if ( away > within ) continue;
			devil.away = away;
			out.push( devil );

		}

	}

	return out.sort( ( a, b ) => a.away - b.away );

}

// Cell ( i, j )'s dust devil at `ms`, or null.
function devilIn( i, j, dLat, dLon, ms, ls, mPerLat ) {

	const cellSalt = mix( Math.imul( i, 0x27d4eb2d ) ^ mix( j ^ 0x6d2b79f5 ) );
	const offset = unit( mix( cellSalt ^ 0x1b873593 ) ) * DEVIL.life;
	const s = ms / 1000 + offset;
	const slot = Math.floor( s / DEVIL.life );
	const age = s / DEVIL.life - slot;
	let h = mix( cellSalt ^ Math.imul( slot, 0x85ebca6b ) );
	const roll = unit( h = mix( h ) );
	const startLat = ( i + unit( h = mix( h ) ) ) * dLat;
	const startLon = ( j + unit( h = mix( h ) ) ) * dLon;
	const season = devilSeason( ls, startLat );
	if ( roll >= DEVIL.chance * season ) return null;
	const slotMs = ( slot * DEVIL.life - offset ) * 1000;
	if ( stormAt( startLat, startLon, slotMs, ls ) > 0.05 ) return null;
	const size = unit( h = mix( h ) );
	const tall = unit( h = mix( h ) );
	const speed = DEVIL.drift[ 0 ] + ( DEVIL.drift[ 1 ] - DEVIL.drift[ 0 ] ) * unit( h = mix( h ) );
	const wobble = unit( h = mix( h ) ) * Math.PI * 2;
	const spin = unit( h = mix( h ) ) < 0.5 ? 1 : - 1;
	// Carried downwind (the wind blowing from `from`), wandering either side of it.
	const wind = windAt( startLat, startLon, slotMs );
	const t = age * DEVIL.life;
	const way = ( wind.from + 180 ) * RAD + 0.35 * Math.sin( wobble + t / 23 );
	const along = speed * t;
	const north = along * Math.cos( way ) + 18 * Math.sin( wobble * 3 + t / 9 );
	const east = along * Math.sin( way ) + 18 * Math.cos( wobble * 2 + t / 11 );
	const lat = startLat + north / mPerLat;
	const lon = startLon + east / ( mPerLat * Math.cos( startLat * RAD ) );
	// Grows in over the first 15% of its life and dies away over the last 25%.
	const strength = Math.min( smooth( Math.min( 1, age / 0.15 ) ), smooth( Math.min( 1, ( 1 - age ) / 0.25 ) ) );
	return {
		id: `${ i },${ j },${ slot }`,
		lat, lon, age, strength, spin,
		// Most small, a few big.
		radius: DEVIL.radius[ 0 ] + ( DEVIL.radius[ 1 ] - DEVIL.radius[ 0 ] ) * size ** 2.2,
		height: DEVIL.height[ 0 ] + ( DEVIL.height[ 1 ] - DEVIL.height[ 0 ] ) * ( 0.6 * size + 0.4 * tall ) ** 1.6,
	};

}

// Whether a car at ( east, north ) m from a devil's foot, `up` m over the ground, is in it: within its
// core (`reach` times its radius at the ground), it strong enough to see, not high over it.
export function inDevil( devil, east, north, up = 0 ) {

	if ( devil.strength < 0.35 ) return false;
	if ( up > devil.height * 0.6 ) return false;
	return Math.hypot( east, north ) <= devil.radius * DEVIL.reach + 3;

}

// Its chip: a storm round the car, or the nearest dust devil's way and distance, or none.
// `storm` 0 to 1; `devil`: the nearest { away (m), bearing (degrees clockwise from north) } or null.
export function chipOf( { storm, devil, ls, lat } ) {

	if ( storm >= 0.25 ) return `🌪️ Dust storm · ${ storm >= 0.8 ? 'thick' : storm >= 0.5 ? 'heavy' : 'blowing in' } · Mars ${ seasonName( ls, lat ) }, Ls ${ Math.round( ls ) }°`;
	if ( devil && devil.away < 3000 ) {

		const way = [ 'N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW' ][ Math.round( ( ( devil.bearing % 360 ) + 360 ) % 360 / 45 ) % 8 ];
		const far = devil.away < 1000 ? `${ Math.round( devil.away / 10 ) * 10 } m` : `${ ( devil.away / 1000 ).toFixed( 1 ) } km`;
		return `🌪️ Dust devil ${ far } ${ way } · drive into it for a boost`;

	}

	return null;

}
