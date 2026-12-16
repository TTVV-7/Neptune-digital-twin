// Survey coordinates for a site: where its points are on a survey grid, and back. Pure.
//
// The editor works in metres east and north of the site point (a plane tangent to the ellipsoid
// there, north true north). A survey grid is one of:
// - UTM (Universal Transverse Mercator, 6° zones, scale 0.9996, false easting 500 000 m);
// - MTM (Modified Transverse Mercator, Canada's 3° zones 1 to 17, scale 0.9999, false easting
//   304 800 m), as NAD83 / MTM zone n (EPSG 32181-32197) has them;
// - a site grid: the site point at an easting and northing of its own, its grid north turned from
//   true north (a plant grid, a building grid).
// UTM and MTM come from the site's latitude and longitude (WGS84, the map's). NAD83(CSRS) and WGS84
// differ by a metre or two in Canada today, so a projected grid can be tied to a surveyed control
// point: `at` gives the grid coordinates of the site point, shifting the whole grid to match.
//
// Projection: Krüger's series to the third order (as in Karney 2011), good to well under a
// millimetre within a zone.

const A = 6378137;
const F = 1 / 298.257223563;
const E2 = F * ( 2 - F );
const N_ = F / ( 2 - F );
const RECT = A / ( 1 + N_ ) * ( 1 + N_ ** 2 / 4 + N_ ** 4 / 64 );
const ALPHA = [ N_ / 2 - 2 * N_ ** 2 / 3 + 5 * N_ ** 3 / 16, 13 * N_ ** 2 / 48 - 3 * N_ ** 3 / 5, 61 * N_ ** 3 / 240 ];
const BETA = [ N_ / 2 - 2 * N_ ** 2 / 3 + 37 * N_ ** 3 / 96, N_ ** 2 / 48 + N_ ** 3 / 15, 17 * N_ ** 3 / 480 ];
const DELTA = [ 2 * N_ - 2 * N_ ** 2 / 3 - 2 * N_ ** 3, 7 * N_ ** 2 / 3 - 8 * N_ ** 3 / 5, 56 * N_ ** 3 / 15 ];
const RAD = Math.PI / 180;

export const MTM_MERIDIANS = [ - 53, - 56, - 58.5, - 61.5, - 64.5, - 67.5, - 70.5, - 73.5, - 76.5, - 79.5, - 82.5, - 81, - 84, - 87, - 90, - 93, - 96 ];

// A transverse Mercator projection: { lon0 (degrees), k0, fe, fn }.
export function tmForward( lat, lon, { lon0, k0, fe, fn } ) {

	const phi = lat * RAD;
	const lam = ( lon - lon0 ) * RAD;
	const s = Math.sin( phi );
	const c2 = 2 * Math.sqrt( N_ ) / ( 1 + N_ );
	const t = Math.sinh( Math.atanh( s ) - c2 * Math.atanh( c2 * s ) );
	const xi = Math.atan2( t, Math.cos( lam ) );
	const eta = Math.atanh( Math.sin( lam ) / Math.sqrt( 1 + t * t ) );
	let x = eta, y = xi;
	ALPHA.forEach( ( a, i ) => {

		const j = 2 * ( i + 1 );
		x += a * Math.cos( j * xi ) * Math.sinh( j * eta );
		y += a * Math.sin( j * xi ) * Math.cosh( j * eta );

	} );
	return [ fe + k0 * RECT * x, fn + k0 * RECT * y ];

}

export function tmInverse( east, north, { lon0, k0, fe, fn } ) {

	const xi = ( north - fn ) / ( k0 * RECT );
	const eta = ( east - fe ) / ( k0 * RECT );
	let xi1 = xi, eta1 = eta;
	BETA.forEach( ( b, i ) => {

		const j = 2 * ( i + 1 );
		xi1 -= b * Math.sin( j * xi ) * Math.cosh( j * eta );
		eta1 -= b * Math.cos( j * xi ) * Math.sinh( j * eta );

	} );
	const chi = Math.asin( Math.sin( xi1 ) / Math.cosh( eta1 ) );
	let phi = chi;
	DELTA.forEach( ( d, i ) => {

		phi += d * Math.sin( 2 * ( i + 1 ) * chi );

	} );
	return [ phi / RAD, lon0 + Math.atan2( Math.sinh( eta1 ), Math.cos( xi1 ) ) / RAD ];

}

// UTM's zone for a longitude (1-60), and its projection (south: false northing 10 000 000 m).
export const utmZone = lon => Math.min( 60, Math.max( 1, Math.floor( ( lon + 180 ) / 6 ) + 1 ) );
export const utmProjection = ( zone, south = false ) => ( { lon0: zone * 6 - 183, k0: 0.9996, fe: 500000, fn: south ? 10000000 : 0 } );
// MTM's zone for a longitude: the one whose central meridian is nearest (1-17), or null outside
// Canada's zones (east of 51.5° W or west of 97.5° W).
export function mtmZone( lon ) {

	if ( lon > - 51.5 || lon < - 97.5 ) return null;
	let best = 1;
	MTM_MERIDIANS.forEach( ( m, i ) => {

		if ( Math.abs( lon - m ) < Math.abs( lon - MTM_MERIDIANS[ best - 1 ] ) ) best = i + 1;

	} );
	return best;

}

export const mtmProjection = zone => ( { lon0: MTM_MERIDIANS[ zone - 1 ], k0: 0.9999, fe: 304800, fn: 0 } );

// --- the site's plane and the ellipsoid --------------------------------------------------------

function ecef( lat, lon, h = 0 ) {

	const phi = lat * RAD, lam = lon * RAD;
	const n = A / Math.sqrt( 1 - E2 * Math.sin( phi ) ** 2 );
	return [ ( n + h ) * Math.cos( phi ) * Math.cos( lam ), ( n + h ) * Math.cos( phi ) * Math.sin( lam ), ( n * ( 1 - E2 ) + h ) * Math.sin( phi ) ];

}

function geodetic( [ x, y, z ] ) {

	const lon = Math.atan2( y, x );
	const p = Math.hypot( x, y );
	let phi = Math.atan2( z, p * ( 1 - E2 ) );
	for ( let i = 0; i < 6; i ++ ) {

		const n = A / Math.sqrt( 1 - E2 * Math.sin( phi ) ** 2 );
		phi = Math.atan2( z + E2 * n * Math.sin( phi ), p );

	}

	return [ phi / RAD, lon / RAD ];

}

// The latitude and longitude of a point east and north (m) of the site point, on its plane.
export function siteToLatLon( site, east, north ) {

	const phi = site.lat * RAD, lam = site.lon * RAD;
	const [ x0, y0, z0 ] = ecef( site.lat, site.lon );
	const sl = Math.sin( lam ), cl = Math.cos( lam ), sp = Math.sin( phi ), cp = Math.cos( phi );
	return geodetic( [ x0 - sl * east - sp * cl * north, y0 + cl * east - sp * sl * north, z0 + cp * north ] );

}

// East and north (m) of the site point, on its plane, of a latitude and longitude.
export function latLonToSite( site, lat, lon ) {

	const phi = site.lat * RAD, lam = site.lon * RAD;
	const [ x0, y0, z0 ] = ecef( site.lat, site.lon );
	const [ x, y, z ] = ecef( lat, lon );
	const [ dx, dy, dz ] = [ x - x0, y - y0, z - z0 ];
	const sl = Math.sin( lam ), cl = Math.cos( lam ), sp = Math.sin( phi ), cp = Math.cos( phi );
	return [ - sl * dx + cl * dy, - sp * cl * dx - sp * sl * dy + cp * dz ];

}

// --- the grid ----------------------------------------------------------------------------------

// A survey setting as saved: { kind: 'utm' | 'mtm' | 'site', zone, south, at: [ E, N ] | null
// (the site point's grid coordinates: a control point's, or a site grid's origin), rotation
// (degrees: a site grid's north, clockwise from true north) }, or null (none).
export function normaliseSurvey( value ) {

	if ( ! value || typeof value !== 'object' ) return null;
	const kind = [ 'utm', 'mtm', 'site' ].includes( value.kind ) ? value.kind : null;
	if ( ! kind ) return null;
	const num = ( v, min, max ) => {

		const n = Number( v );
		return Number.isFinite( n ) && n >= min && n <= max ? n : null;

	};
	const at = Array.isArray( value.at ) && value.at.length === 2 && value.at.every( v => num( v, - 1e8, 1e8 ) !== null ) ? value.at.map( Number ) : null;
	const out = { kind };
	if ( kind === 'utm' ) {

		const zone = num( value.zone, 1, 60 );
		if ( zone !== null ) out.zone = Math.round( zone );
		if ( value.south === true ) out.south = true;

	}

	if ( kind === 'mtm' ) {

		const zone = num( value.zone, 1, 17 );
		if ( zone !== null ) out.zone = Math.round( zone );

	}

	if ( at ) out.at = at;
	if ( kind === 'site' ) {

		out.at = at ?? [ 0, 0 ];
		const rotation = num( value.rotation, - 360, 360 );
		if ( rotation ) out.rotation = rotation;

	}

	return out;

}

// The grid for a setting at a site ({ lat, lon }, or null for a blank site): { name, short,
// at( east, north ) -> [ E, N ], from( E, N ) -> [ east, north ], convergence (degrees: grid north
// from true north at the site point, clockwise), scale (the point scale factor there) }, or null
// (none, or a projected grid on a site with no latitude and longitude).
export function gridOf( setting, site ) {

	const s = normaliseSurvey( setting );
	if ( ! s ) return null;
	if ( s.kind === 'site' ) {

		const r = ( s.rotation ?? 0 ) * RAD;
		const [ e0, n0 ] = s.at;
		return {
			name: `site grid (site point E ${ e0 }, N ${ n0 }${ s.rotation ? `, grid north ${ s.rotation }° from true` : '' })`,
			short: 'site grid',
			at: ( east, north ) => [ e0 + east * Math.cos( r ) - north * Math.sin( r ), n0 + east * Math.sin( r ) + north * Math.cos( r ) ],
			from: ( E, N ) => {

				const [ de, dn ] = [ E - e0, N - n0 ];
				return [ de * Math.cos( r ) + dn * Math.sin( r ), - de * Math.sin( r ) + dn * Math.cos( r ) ];

			},
			convergence: s.rotation ?? 0,
			scale: 1,
		};

	}

	if ( ! site || ! Number.isFinite( site.lat ) || ! Number.isFinite( site.lon ) ) return null;
	const zone = s.zone ?? ( s.kind === 'utm' ? utmZone( site.lon ) : mtmZone( site.lon ) );
	if ( ! zone ) return null;
	const projection = s.kind === 'utm' ? utmProjection( zone, s.south ?? site.lat < 0 ) : mtmProjection( zone );
	const project = ( east, north ) => tmForward( ...siteToLatLon( site, east, north ), projection );
	// Tied to a control point: shifted so the site point is where it was surveyed.
	const origin = project( 0, 0 );
	const shift = s.at ? [ s.at[ 0 ] - origin[ 0 ], s.at[ 1 ] - origin[ 1 ] ] : [ 0, 0 ];
	const north1 = project( 0, 1 );
	const east1 = project( 1, 0 );
	const name = s.kind === 'utm' ? `UTM zone ${ zone }${ projection.fn ? 'S' : 'N' }` : `MTM zone ${ zone }`;
	return {
		name: `${ name }${ s.at ? ', tied to the site point' : ' (from the map, WGS84)' }`,
		short: name,
		at: ( east, north ) => {

			const [ E, N ] = project( east, north );
			return [ E + shift[ 0 ], N + shift[ 1 ] ];

		},
		from: ( E, N ) => latLonToSite( site, ...tmInverse( E - shift[ 0 ], N - shift[ 1 ], projection ) ),
		convergence: Math.atan2( north1[ 0 ] - origin[ 0 ], north1[ 1 ] - origin[ 1 ] ) / RAD * - 1,
		scale: Math.hypot( east1[ 0 ] - origin[ 0 ], east1[ 1 ] - origin[ 1 ] ),
	};

}

// Grid coordinates as shown: "E 496 430.711  N 5 461 407.712".
export function gridText( [ E, N ], places = 3 ) {

	const fmt = v => {

		const [ whole, frac ] = v.toFixed( places ).split( '.' );
		return `${ whole.replace( /\B(?=(\d{3})+$)/g, ' ' ) }${ frac ? `.${ frac }` : '' }`;

	};
	return `E ${ fmt( E ) }  N ${ fmt( N ) }`;

}
