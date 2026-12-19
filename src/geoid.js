// The geoid: where mean sea level would be, as a height over the WGS84 ellipsoid (m). Google's 3D
// tiles, and so a map site's level 0 (origin-height.js, the ground at the site point), are placed
// by heights over the ellipsoid, while drawings give elevations over mean sea level (CGVD2013,
// NAVD88, ODN...), which follow the geoid to within a metre or so. At Neptune the geoid is about
// 17 m under the ellipsoid, so the ground there, 15 m under it, is about EL +2.
//
// NGA's EGM96, every degree (drive/public/sea/egm96.bin, made by scripts/make-sea-level.mjs: 181 rows
// from 90° N to 90° S, 360 columns from 180° W, one signed byte of whole metres each), read
// bilinearly: within 0.5 m of the full model on average (sea.js says where it's furthest out). No
// scene, no DOM: the editor, the sea (drive-app/sea.js), the MCP server and the tests use the same.

export const GEOID_TABLE = '/sea/egm96.bin';
export const GEOID_ROWS = 181;
export const GEOID_COLUMNS = 360;

// How far a map estimate of an EL can be out (m), said wherever one's shown: Google's photogrammetry
// ground (a metre or so), the geoid table (half a metre or so) and the local datum's own offset from
// the geoid.
export const ESTIMATE_WITHIN = 2;

// Whether a table is one.
export const isGeoidTable = table => !! table && table.length === GEOID_ROWS * GEOID_COLUMNS;

// The geoid's height over the ellipsoid at ( lat, lon ) in degrees (m), from the table (an
// Int8Array); 0 without one.
export function geoidHeight( table, lat, lon ) {

	if ( ! isGeoidTable( table ) || ! Number.isFinite( lat ) || ! Number.isFinite( lon ) ) return 0;
	const y = Math.min( GEOID_ROWS - 1.000001, Math.max( 0, 90 - lat ) );
	const x = ( ( lon + 180 ) % 360 + 360 ) % 360;
	const row = Math.floor( y );
	const column = Math.floor( x );
	const fy = y - row;
	const fx = x - column;
	const at = ( r, c ) => table[ r * GEOID_COLUMNS + c % GEOID_COLUMNS ];
	return ( at( row, column ) * ( 1 - fx ) + at( row, column + 1 ) * fx ) * ( 1 - fy ) + ( at( row + 1, column ) * ( 1 - fx ) + at( row + 1, column + 1 ) * fx ) * fy;

}

// The table, fetched once with `get` (a fetch: ( path ) => Response); null if it couldn't be.
export async function loadGeoid( get ) {

	try {

		const response = await get( GEOID_TABLE );
		if ( ! response?.ok ) return null;
		const table = new Int8Array( await response.arrayBuffer() );
		return isGeoidTable( table ) ? table : null;

	} catch {

		return null;

	}

}

// A map site's estimate of its site point's EL (m, to the decimetre: it's no finer than that): its
// level 0's height over the ellipsoid (the measured ground there) less the geoid's. null without
// either.
export function mapElevation( height, geoid ) {

	if ( ! Number.isFinite( height ) || ! Number.isFinite( geoid ) ) return null;
	const el = Math.round( ( height - geoid ) * 10 ) / 10;
	return Math.abs( el ) < 0.05 ? 0 : el;

}

// The same in words: "about EL 2.0 (from the map: within 2 m)".
export function estimateText( el ) {

	return el === null || el === undefined ? '' : `about EL ${ el.toFixed( 1 ) } (from the map: within ${ ESTIMATE_WITHIN } m)`;

}
