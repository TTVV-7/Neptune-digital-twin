// The rules of the Earth's live night sky (docs/world-drive.md, "The night sky: satellites and the
// aurora"), apart from drawing it (satellites.js, aurora.js), so node can test them
// (scripts/test-drive-sky.mjs): plain numbers, no three.js. Places are in the Earth's own frame
// (Earth-centred, Z through the North Pole, X through 0° longitude), in km, as satellite.js gives them.
// The Worker's answers are worker/drive/sky-feeds.js's.

const DEG = Math.PI / 180;
// The Earth's mean radius (km), near enough for shadows and horizons.
export const EARTH_KM = 6371;
// The aurora grid's characters (sky-feeds.js's AURORA_DIGITS): 0 to 63 for a chance of 0 to 100 %.
const DIGITS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_';
const VALUE = Object.fromEntries( [ ...DIGITS ].map( ( c, i ) => [ c, i ] ) );

// The Worker's grid (181 rows of 360 characters) as chances 0-100: a Uint8Array, 90° S first, each
// row from 0° E. Null if it isn't one.
export function auroraGrid( answer ) {

	const text = answer?.grid;
	if ( typeof text !== 'string' || text.length !== 181 * 360 ) return null;
	const cells = new Uint8Array( 181 * 360 );
	for ( let i = 0; i < cells.length; i ++ ) cells[ i ] = Math.round( ( VALUE[ text[ i ] ] ?? 0 ) * 100 / 63 );
	return cells;

}

// The aurora's chance (0-100 %) at ( lat, lon ) degrees, from the grid's four points round it.
export function auroraAt( cells, lat, lon ) {

	if ( ! cells ) return 0;
	const y = Math.min( 180, Math.max( 0, lat + 90 ) );
	const x = ( ( lon % 360 ) + 360 ) % 360;
	const [ y0, x0 ] = [ Math.min( 179, Math.floor( y ) ), Math.floor( x ) ];
	const [ fy, fx ] = [ y - y0, x - x0 ];
	const at = ( row, column ) => cells[ row * 360 + ( column % 360 ) ];
	return ( at( y0, x0 ) * ( 1 - fx ) + at( y0, x0 + 1 ) * fx ) * ( 1 - fy ) + ( at( y0 + 1, x0 ) * ( 1 - fx ) + at( y0 + 1, x0 + 1 ) * fx ) * fy;

}

// How far (km) along the ground from ( lat, lon ) to ( lat2, lon2 ), degrees, and the way to it
// (degrees clockwise from north).
export function along( lat, lon, lat2, lon2 ) {

	const [ a, b ] = [ lat * DEG, lat2 * DEG ];
	const d = ( lon2 - lon ) * DEG;
	const h = Math.sin( ( b - a ) / 2 ) ** 2 + Math.cos( a ) * Math.cos( b ) * Math.sin( d / 2 ) ** 2;
	const km = 2 * EARTH_KM * Math.asin( Math.min( 1, Math.sqrt( h ) ) );
	const way = Math.atan2( Math.sin( d ) * Math.cos( b ), Math.cos( a ) * Math.sin( b ) - Math.sin( a ) * Math.cos( b ) * Math.cos( d ) ) / DEG;
	return { km, way: ( way + 360 ) % 360 };

}

// How far (km) away an aurora can be and still show over the horizon: its lowest light is about
// 100 km up, which is over the horizon from about 1,100 km off.
export const AURORA_REACH = 1100;
// The least chance (%) that's drawn at all, and the chance it's at its brightest.
export const AURORA_CHANCE = [ 6, 45 ];

// The aurora as seen from ( lat, lon ): { chance (its best within AURORA_REACH, 0-100), way (degrees,
// to the best of it, weighted by nearness), km (how far to it) }, or null when there's none to see.
export function auroraSeen( cells, lat, lon ) {

	if ( ! cells ) return null;
	let best = null;
	const rows = Math.ceil( AURORA_REACH / 111 );
	for ( let dy = - rows; dy <= rows; dy ++ ) {

		const at = Math.round( lat ) + dy;
		if ( at < - 90 || at > 90 ) continue;
		const across = Math.min( 180, Math.ceil( rows / Math.max( 0.05, Math.cos( at * DEG ) ) ) );
		for ( let dx = - across; dx <= across; dx ++ ) {

			const lonAt = Math.round( lon ) + dx;
			const chance = cells[ ( at + 90 ) * 360 + ( ( ( lonAt % 360 ) + 360 ) % 360 ) ];
			if ( chance < AURORA_CHANCE[ 0 ] ) continue;
			const { km, way } = along( lat, lon, at, lonAt );
			if ( km > AURORA_REACH ) continue;
			// The brightest that's nearest: a near faint one is fainter than overhead, a far one lower.
			const seen = chance * ( 1 - 0.5 * km / AURORA_REACH );
			if ( ! best || seen > best.seen ) best = { seen, chance, way, km };

		}

	}

	return best && { chance: best.chance, way: best.way, km: best.km };

}

// The compass point (8 of them) for a way in degrees.
export function compass8( way ) {

	return [ 'N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW' ][ Math.round( ( ( way % 360 ) + 360 ) % 360 / 45 ) % 8 ];

}

// The chip's words for the aurora seen ( auroraSeen's ), in a dark enough sky, else ''.
export function auroraWords( seen, dark ) {

	if ( ! seen || dark < 0.5 || seen.chance < AURORA_CHANCE[ 0 ] ) return '';
	if ( seen.km < 150 ) return '🌌 Aurora overhead';
	return `🌌 Aurora to the ${ compass8( seen.way ) }`;

}

// How dark the sky is for the night sky's lights (0 day .. 1 night), from how much day there is
// (daylight.js's sun.day) and how much of the sky's blue there still is up high (0 under it .. 1 in
// space): in space it's dark whatever the sun.
export function darkness( day, space = 0 ) {

	const light = day * ( 1 - space );
	return 1 - Math.min( 1, Math.max( 0, ( light - 0.02 ) / 0.15 ) );

}

// Whether a satellite at `p` ([ x, y, z ] km, Earth's frame) is in sunlight: outside the Earth's
// shadow, taken as a cylinder behind it (the sun's way `sun`, length 1).
export function sunlit( p, sun ) {

	const d = p[ 0 ] * sun[ 0 ] + p[ 1 ] * sun[ 1 ] + p[ 2 ] * sun[ 2 ];
	if ( d >= 0 ) return true;
	const off = Math.hypot( p[ 0 ] - d * sun[ 0 ], p[ 1 ] - d * sun[ 1 ], p[ 2 ] - d * sun[ 2 ] );
	return off > EARTH_KM;

}

// How high (degrees) `p` is in the sky from `from` (both [ x, y, z ] km, Earth's frame; `from` on or
// over the ground), and how far (km).
export function lookAt( from, p ) {

	const r = Math.hypot( ...from );
	const v = [ p[ 0 ] - from[ 0 ], p[ 1 ] - from[ 1 ], p[ 2 ] - from[ 2 ] ];
	const km = Math.hypot( ...v );
	const up = ( v[ 0 ] * from[ 0 ] + v[ 1 ] * from[ 1 ] + v[ 2 ] * from[ 2 ] ) / ( r * km );
	return { height: Math.asin( Math.max( - 1, Math.min( 1, up ) ) ) / DEG, km };

}

// How bright a sunlit satellite looks, 0..1 (1 for the ISS overhead), going by how big it is (`big`:
// 1 for the ISS, less for the others) and how far off it is: fading with distance (less steeply than
// its light does, as the eye's sense of brightness goes by its log: the ISS 1,000 km off is still one
// of the brightest things in the sky).
export function satelliteBright( big, km ) {

	return Math.min( 1, big * ( 700 / Math.max( 400, km ) ) ** 1.5 );

}

// How big a satellite is for its brightness: the space stations 1, Hubble and the big rocket bodies
// (the visual group's) 0.35.
export function bigness( name ) {

	if ( /^ISS\b/.test( name ) ) return 1;
	if ( /TIANHE|TIANGONG|^CSS\b/.test( name ) ) return 0.7;
	return 0.35;

}

// The station's short name for the chip: "ISS" or "Tiangong", else null.
export function stationName( name ) {

	if ( /^ISS\b/.test( name ) ) return 'ISS';
	if ( /TIANHE|TIANGONG|^CSS\b/.test( name ) ) return 'Tiangong';
	return null;

}

// The chip's words: the stations in view (sunlit, over 10° up, in a dark sky) by name, else how
// many satellites can be seen now; '' when none.
export function satelliteWords( { stations = [], count = 0 } ) {

	if ( stations.length ) return `🛰️ ${ stations.join( ' and ' ) } passing over now`;
	if ( count > 0 ) return `🛰️ ${ count } satellite${ count === 1 ? '' : 's' } in view`;
	return '';

}
