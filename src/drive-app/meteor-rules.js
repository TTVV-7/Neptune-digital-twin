// Meteor showers in the Earth's night sky (docs/world-drive.md, "Meteor showers"): plain numbers, no
// three.js, tested in node (scripts/test-drive-meteors.mjs); meteors.js draws them.
//
// What's real about it:
// - The year's major showers, from the International Meteor Organization's (IMO) working list: each
//   one's peak as the sun's ecliptic longitude (so it lands on the right day and hour every year, not
//   a fixed date), how fast its activity falls off either side, its ZHR (zenithal hourly rate: the
//   meteors one person would see in an hour under a perfectly dark sky with the radiant overhead), its
//   radiant (the point in the stars its meteors all seem to come from) and its speed.
// - The radiant is where it really is in the sky from the place and the time: a shower's meteors show
//   only while it's over the horizon (the Geminids from mid evening, the Perseids mostly after
//   midnight), more of them the higher it is (ZHR × sin(height)), and every streak runs straight away
//   from it, faster for a fast shower (the Leonids at 70 km/s, the Geminids at 35). Sporadic meteors
//   (not of any shower) come every night from every way.
// - Only in the dark: none by day, fewer in twilight.
// What's made up: how many land in front of the camera. A real eye sees the whole sky; a screen
// shows a slice of it, so meteors are put in view (where they'd really be going) and there are
// about GAME times as many as the true rate would give in that slice.

const DEG = Math.PI / 180;
const DAY = 86400000;
const J2000 = Date.UTC( 2000, 0, 1, 12 );

// The showers: peak at solar longitude `peak` (°, J2000), activity e^-(Δ/width)² for Δ degrees of
// solar longitude (about days) off the peak; ZHR at the peak; radiant (right ascension and
// declination, °) at the peak; speed (km/s, as it hits the air); `tint`: its meteors' colour
// (r, g, b; the fast ones' heads go green with magnesium and sodium burning).
export const SHOWERS = [
	{ id: 'quadrantids', name: 'Quadrantids', peak: 283.15, width: 0.45, zhr: 110, ra: 230, dec: 49, speed: 41, tint: [ 0.85, 0.9, 1 ] },
	{ id: 'lyrids', name: 'Lyrids', peak: 32.32, width: 0.9, zhr: 18, ra: 271, dec: 34, speed: 49, tint: [ 1, 0.97, 0.9 ] },
	{ id: 'eta-aquariids', name: 'Eta Aquariids', peak: 45.5, width: 2.5, zhr: 50, ra: 338, dec: - 1, speed: 66, tint: [ 0.8, 1, 0.85 ] },
	{ id: 'delta-aquariids', name: 'Southern Delta Aquariids', peak: 127, width: 3, zhr: 25, ra: 340, dec: - 16, speed: 41, tint: [ 1, 0.95, 0.85 ] },
	{ id: 'perseids', name: 'Perseids', peak: 140.0, width: 2, zhr: 100, ra: 48, dec: 58, speed: 59, tint: [ 0.85, 1, 0.88 ] },
	{ id: 'orionids', name: 'Orionids', peak: 208, width: 2.5, zhr: 20, ra: 95, dec: 16, speed: 66, tint: [ 0.8, 1, 0.85 ] },
	{ id: 'leonids', name: 'Leonids', peak: 235.27, width: 1, zhr: 15, ra: 152, dec: 22, speed: 70, tint: [ 0.75, 1, 0.8 ] },
	{ id: 'geminids', name: 'Geminids', peak: 262.2, width: 1.2, zhr: 150, ra: 112, dec: 33, speed: 35, tint: [ 1, 0.96, 0.82 ] },
	{ id: 'ursids', name: 'Ursids', peak: 270.7, width: 0.6, zhr: 10, ra: 217, dec: 76, speed: 33, tint: [ 1, 0.95, 0.9 ] },
];

// Sporadic meteors: an hourly rate, all night, from no one way; their speed (km/s) and colour.
export const SPORADIC = { zhr: 8, speed: 40, tint: [ 1, 0.97, 0.92 ] };

// How many times the real rate (for the slice of sky in view) are drawn in view; under this much ZHR
// × sin(height) a shower isn't told of in the chip. Fireballs (very bright meteors): `share` of a
// shower's meteors are one (none of the sporadics), at most one every `apart` s; seeing one while
// driving (outside a challenge's run) gives `rush` s of boost rush.
export const GAME = 1.8;
export const TOLD = 4;
export const FIREBALL = { share: 0.025, apart: 120, rush: 8 };

// The sun's ecliptic longitude (°, 0..360) at `ms`: the Astronomical Almanac's low-precision formula,
// as sun-rules.js uses.
export function solarLongitude( ms ) {

	const d = ( ms - J2000 ) / DAY;
	const g = ( 357.529 + 0.98560028 * d ) * DEG;
	const q = 280.459 + 0.98564736 * d;
	const L = q + 1.915 * Math.sin( g ) + 0.020 * Math.sin( 2 * g );
	return ( ( L % 360 ) + 360 ) % 360;

}

// How active `shower` is at `ms`: 0..1 (1 at its peak).
export function activity( shower, ms ) {

	let off = Math.abs( solarLongitude( ms ) - shower.peak ) % 360;
	if ( off > 180 ) off = 360 - off;
	return Math.exp( - ( ( off / shower.width ) ** 2 ) );

}

// The showers on at `ms` (activity over 5%), strongest first: [ { shower, level, zhr } ].
export function showersAt( ms ) {

	return SHOWERS.map( shower => {

		const level = activity( shower, ms );
		return { shower, level, zhr: shower.zhr * level };

	} ).filter( on => on.level > 0.05 ).sort( ( a, b ) => b.zhr - a.zhr );

}

// Greenwich mean sidereal time (°) at `ms`.
export function gmst( ms ) {

	const d = ( ms - J2000 ) / DAY;
	return ( ( ( 280.46061837 + 360.98564736629 * d ) % 360 ) + 360 ) % 360;

}

// The way to a point in the stars (right ascension, declination °) at `ms`, in the Earth's own frame
// (Earth-centred, Z through the North Pole, X through 0° longitude): [ x, y, z ], length 1.
export function starWay( ra, dec, ms ) {

	const h = ( ra - gmst( ms ) ) * DEG;
	return [ Math.cos( dec * DEG ) * Math.cos( h ), Math.cos( dec * DEG ) * Math.sin( h ), Math.sin( dec * DEG ) ];

}

// Up, east and north at ( lat, lon ) °, in the Earth's frame.
export function localAxes( lat, lon ) {

	const a = lat * DEG, b = lon * DEG;
	return {
		up: [ Math.cos( a ) * Math.cos( b ), Math.cos( a ) * Math.sin( b ), Math.sin( a ) ],
		east: [ - Math.sin( b ), Math.cos( b ), 0 ],
		north: [ - Math.sin( a ) * Math.cos( b ), - Math.sin( a ) * Math.sin( b ), Math.cos( a ) ],
	};

}

const dot = ( a, b ) => a[ 0 ] * b[ 0 ] + a[ 1 ] * b[ 1 ] + a[ 2 ] * b[ 2 ];

// Where `shower`'s radiant is in the sky from ( lat, lon ) at `ms`: { height, way } in degrees (way:
// clockwise from north).
export function radiantSky( shower, lat, lon, ms ) {

	const r = starWay( shower.ra, shower.dec, ms );
	const { up, east, north } = localAxes( lat, lon );
	const height = Math.asin( Math.max( - 1, Math.min( 1, dot( r, up ) ) ) ) / DEG;
	const way = ( ( Math.atan2( dot( r, east ), dot( r, north ) ) / DEG ) + 360 ) % 360;
	return { height, way };

}

// The meteors an hour one would see from ( lat, lon ) at `ms` in a sky `dark` (0 day .. 1 night),
// all told, and of each shower: { total, sporadic, showers: [ { shower, level, zhr, rate, height, way } ] }.
// A shower's rate goes by its radiant's height (none under the horizon).
export function ratesAt( lat, lon, ms, dark = 1 ) {

	const showers = showersAt( ms ).map( on => {

		const { height, way } = radiantSky( on.shower, lat, lon, ms );
		const rate = height > 0 ? on.zhr * Math.sin( height * DEG ) * dark : 0;
		return { ...on, rate, height, way };

	} );
	const sporadic = SPORADIC.zhr * dark;
	return { total: sporadic + showers.reduce( ( n, s ) => n + s.rate, 0 ), sporadic, showers };

}

// Meteors a second to draw in view, from the hourly rate.
export function inViewPerSecond( perHour ) {

	return perHour * GAME / 3600;

}

// Its chip: the strongest shower worth telling of, its rate and where to look; else nothing.
export function meteorWords( rates ) {

	const best = rates?.showers?.find( s => s.rate >= TOLD );
	if ( ! best ) return '';
	const way = [ 'N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW' ][ Math.round( best.way / 45 ) % 8 ];
	const peak = best.level > 0.8 ? ' at their peak' : '';
	return `☄️ ${ best.shower.name }${ peak }: ~${ Math.round( best.rate ) } an hour, from the ${ way }`;

}

// The way a meteor at `p` (a way in the sky, length 1, any frame) runs, coming from radiant `r` (same
// frame): along the great circle through both, away from r. [ x, y, z ], length 1, or null right at it.
export function awayFrom( p, r ) {

	const c = dot( p, r );
	const v = [ p[ 0 ] * c - r[ 0 ], p[ 1 ] * c - r[ 1 ], p[ 2 ] * c - r[ 2 ] ];
	const n = Math.hypot( ...v );
	return n < 1e-6 ? null : [ v[ 0 ] / n, v[ 1 ] / n, v[ 2 ] / n ];

}

// How far a meteor's streak runs (°) and how long it takes (s), for one `away` degrees from its
// radiant at `speed` km/s, `u` (0..1) its own luck: near the radiant they're short (coming at you),
// 90° off they're longest; faster ones cross the sky faster.
export function streakOf( away, speed, u ) {

	const foreshorten = Math.max( 0.15, Math.sin( Math.min( 90, away ) * DEG ) );
	const length = ( 6 + 16 * u ) * foreshorten;
	const rate = speed * 0.5 * foreshorten;
	return { length, time: Math.max( 0.2, length / rate ) };

}
