// Where the sun is over the Earth at a moment, for the day and night on the Earth (daylight.js): the
// point it's straight over (the subsolar point), the way to it from the Earth's middle in the Earth's
// own frame (Earth-centred, Z through the North Pole, X through 0° longitude), and how high it is in a
// place's sky. Plain numbers, no three.js, so the tests can check them (scripts/test-drive-daylight.mjs).
//
// The Astronomical Almanac's low-precision formulas for the sun (good to about 0.01° from 1950 to
// 2050) and Greenwich mean sidereal time: a game's sky needs nothing finer.

const DEG = Math.PI / 180;
// 2000 January 1, 12:00 UTC (J2000.0), in ms since 1970.
const J2000 = Date.UTC( 2000, 0, 1, 12 );
const DAY = 86400000;

const wrap = degrees => ( ( degrees + 180 ) % 360 + 360 ) % 360 - 180;

// The point the sun is straight over at `date` (a Date or ms): { lat, lon } in degrees.
export function subsolar( date = Date.now() ) {

	const d = ( + date - J2000 ) / DAY;
	const g = ( 357.529 + 0.98560028 * d ) * DEG;
	const q = 280.459 + 0.98564736 * d;
	const L = ( q + 1.915 * Math.sin( g ) + 0.020 * Math.sin( 2 * g ) ) * DEG;
	const e = ( 23.439 - 0.00000036 * d ) * DEG;
	const ra = Math.atan2( Math.cos( e ) * Math.sin( L ), Math.cos( L ) ) / DEG;
	const dec = Math.asin( Math.sin( e ) * Math.sin( L ) ) / DEG;
	const gmst = 280.46061837 + 360.98564736629 * d;
	return { lat: dec, lon: wrap( ra - gmst ) };

}

// The way to the sun from the Earth's middle at `date`, in the Earth's frame: [ x, y, z ], length 1.
export function sunDirection( date = Date.now() ) {

	const { lat, lon } = subsolar( date );
	return toVector( lat, lon );

}

// How high the sun is (degrees over the horizon; under it, less than 0) at ( lat, lon ) degrees at
// `date`, as seen from the ground (the Earth taken round: near enough for light and sky).
export function sunHeight( lat, lon, date = Date.now() ) {

	const [ x, y, z ] = sunDirection( date );
	const [ a, b, c ] = toVector( lat, lon );
	return Math.asin( Math.max( - 1, Math.min( 1, x * a + y * b + z * c ) ) ) / DEG;

}

// How much of the day's light there is for a sun `height` degrees up: 0 from 6° under the horizon
// (civil twilight's end) to 1 from 8° over it, eased between. The shader's twilight on the ground
// (daylight.js) goes by the same band.
export const TWILIGHT = [ - 6, 8 ];
export function dayShare( height ) {

	const t = Math.max( 0, Math.min( 1, ( height - TWILIGHT[ 0 ] ) / ( TWILIGHT[ 1 ] - TWILIGHT[ 0 ] ) ) );
	return t * t * ( 3 - 2 * t );

}

// How golden the light is for a sun `height` degrees up: 1 round the horizon (from 2° under it to 4°
// over), none by 15° up or 6° under.
export function goldenShare( height ) {

	if ( height <= - 6 || height >= 15 ) return 0;
	if ( height < - 2 ) return ( height + 6 ) / 4;
	if ( height <= 4 ) return 1;
	return 1 - ( height - 4 ) / 11;

}

function toVector( lat, lon ) {

	const p = lat * DEG, l = lon * DEG;
	return [ Math.cos( p ) * Math.cos( l ), Math.cos( p ) * Math.sin( l ), Math.sin( p ) ];

}
