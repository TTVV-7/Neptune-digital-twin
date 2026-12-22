// A map site's origin (origin-height.js): the height of its level 0 over the WGS84 ellipsoid, the
// ground at the site point, kept with the project as the `origin` extra { height, lat, lon } so
// it's only taken for the place it was measured at. Pure: the editor, the MCP server and the tests
// use the same.

// Read off the tiles over a square this many cells each way of the site point, this far apart (m):
// 120 m across, wide enough for bare-ground.js to take a building off the ground under it.
export const MEASURE = { cells: 20, spacing: 3 };

// The most an origin can be over or under the ellipsoid (m): the Dead Sea to Everest, and the
// geoid's 107 m either way, with room.
const RANGE = 9000;

const near = ( a, b ) => Number.isFinite( a ) && Number.isFinite( b ) && Math.abs( a - b ) < 1e-6;

// As kept: { height (m, to the centimetre), lat, lon }.
export function originOf( site, height ) {

	return { height: Math.round( height * 100 ) / 100, lat: site.lat, lon: site.lon };

}

// Laid out on our own Vancouver, whose level 0 is the ground at the site point: said without its
// height over the ellipsoid, which that map has no use for.
export function onGround( site ) {

	return { ground: true, lat: site.lat, lon: site.lon };

}

export function isOnGround( data, site ) {

	return data?.ground === true && ! site?.blank && near( Number( data.lat ), site?.lat ) && near( Number( data.lon ), site?.lon );

}

// Whether a project's levels were laid out from the ground at its site point, wherever that was: one
// moved to another place still is, there.
export function fromGround( data ) {

	return !! data && typeof data === 'object' && ( data.ground === true || Number.isFinite( data.height ) );

}

// Whether a kept origin is for this site (its place, not moved since) and usable.
export function sameOrigin( data, site ) {

	return !! data && typeof data === 'object' && Number.isFinite( data.height ) && Math.abs( data.height ) <= RANGE
		&& ! site?.blank && near( Number( data.lat ), site?.lat ) && near( Number( data.lon ), site?.lon );

}

// The origin's height kept for this site in a layout's extras, or null.
export function originHeight( layout, site ) {

	const data = layout?.extras?.origin;
	return sameOrigin( data, site ) ? Math.round( data.height * 100 ) / 100 : null;

}
