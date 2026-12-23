// The frames our own cities' tiles are cut in (scripts/vancouver/frame.py has the same): metres east and
// north of a city's fixed point by the length of a degree there on the WGS84 ellipsoid, in squares of
// TILE m. Every site in a city uses the same tiles: the map is only slid to its own site point.

export const TILE = 500;

// Each city we have a map of: where its tiles are, its fixed point, what they cover ( south, west, north,
// east ), the city's own edge ( [ lon, lat ], within 100 m or so ) where they stop short of filling that,
// who its data is from, and what the
// warning over its pipes says is missing from it, and which kinds of pipe (utility-shapes.js's SYSTEMS)
// it has none of.
const LIDAR = { text: 'Lidar: Natural Resources Canada', href: 'https://open.canada.ca/en/open-government-licence-canada' };
const OPEN_MAP = { text: '© OpenStreetMap contributors', href: 'https://www.openstreetmap.org/copyright' };
export const MAPS = {
	vancouver: {
		// Still being worked on: only a page whose address says ?map=own opens on it. Drop this to turn it on.
		trial: true,
		name: 'Vancouver', base: '/vancouver/', lat0: 49.26, lon0: - 123.1, bounds: [ 49.195, - 123.28, 49.345, - 122.89 ],
		without: [ 'stormforced', 'service' ],
		credits: [
			{ text: 'City of Vancouver open data', href: 'https://opendata.vancouver.ca/pages/licence/' },
			{ text: 'Burnaby', href: 'https://data.burnaby.ca/pages/open-government-licence' },
			{ text: 'New Westminster', href: 'https://opendata.newwestcity.ca/' },
			{ text: 'District of North Vancouver', href: 'https://geoweb.dnv.org/data/' },
			OPEN_MAP, LIDAR,
		],
	},
	surrey: {
		name: 'Surrey', base: '/surrey/', lat0: 49.11, lon0: - 122.8, bounds: [ 49.0015, - 122.928, 49.2215, - 122.6745 ],
		missing: 'Nor are sanitary connections (the city lists them without where they run) or street lighting and signal ducts.',
		without: [ 'fire', 'combined', 'duct' ],
		// (Round White Rock, whose own pipes and streets aren't in Surrey's data.)
		edge: [ [ - 122.9569, 49.0021 ], [ - 122.9569, 49.0094 ], [ - 122.8904, 49.0625 ], [ - 122.8901, 49.1771 ], [ - 122.9228, 49.1771 ], [ - 122.9117, 49.1957 ], [ - 122.8956, 49.2059 ], [ - 122.8841, 49.2176 ], [ - 122.8668, 49.2208 ], [ - 122.8036, 49.2204 ], [ - 122.7955, 49.2169 ], [ - 122.7713, 49.2135 ], [ - 122.7509, 49.2153 ], [ - 122.7311, 49.2116 ], [ - 122.7264, 49.2018 ], [ - 122.7227, 49.1885 ], [ - 122.7204, 49.1866 ], [ - 122.7076, 49.1829 ], [ - 122.6794, 49.1871 ], [ - 122.6801, 49.0021 ], [ - 122.7903, 49.0021 ], [ - 122.7902, 49.0159 ], [ - 122.793, 49.0166 ], [ - 122.7793, 49.0166 ], [ - 122.7793, 49.031 ], [ - 122.8454, 49.0312 ], [ - 122.8454, 49.0021 ] ],
		credits: [ { text: 'City of Surrey open data', href: 'https://www.surrey.ca/services-payments/online-services/open-data' }, OPEN_MAP, LIDAR ],
	},
};
// The length of a degree ( m ) at each.
for ( const map of Object.values( MAPS ) ) {

	const p = map.lat0 * Math.PI / 180;
	map.my = 111132.954 - 559.822 * Math.cos( 2 * p ) + 1.175 * Math.cos( 4 * p );
	map.mx = 111412.84 * Math.cos( p ) - 93.5 * Math.cos( 3 * p ) + 0.118 * Math.cos( 5 * p );

}

// How far inside what's covered (degrees) a site has to be to open on our map rather than Google's.
const INSIDE = 0.003;

export const frameOf = ( lat, lon, map = MAPS.vancouver ) => ( { x: ( lon - map.lon0 ) * map.mx, y: ( lat - map.lat0 ) * map.my } );
export const latLonOf = ( x, y, map = MAPS.vancouver ) => ( { lat: map.lat0 + y / map.my, lon: map.lon0 + x / map.mx } );
export const tileOf = ( x, y ) => [ Math.floor( x / TILE ), Math.floor( y / TILE ) ];

// Which of our own maps has this site ({ lat, lon }), or null. One with an edge of its own is asked
// first: Surrey's corner across the Fraser is inside what Vancouver's covers too.
export function mapAt( site ) {

	if ( ! site || site.blank ) return null;
	const all = Object.values( MAPS );
	return [ ...all.filter( map => map.edge ), ...all.filter( map => ! map.edge ) ].find( ( { bounds: [ s, w, n, e ], edge } ) =>
		site.lat > s + INSIDE && site.lat < n - INSIDE && site.lon > w + INSIDE && site.lon < e - INSIDE && ( ! edge || within( edge, site ) ) ) ?? null;

}

export const covers = site => mapAt( site ) !== null;

function within( edge, { lat, lon } ) {

	let inside = false;
	for ( let k = 0, l = edge.length - 1; k < edge.length; l = k ++ ) {

		const [ ax, ay ] = edge[ k ], [ bx, by ] = edge[ l ];
		if ( ay > lat !== by > lat && lon < ( bx - ax ) * ( lat - ay ) / ( by - ay ) + ax ) inside = ! inside;

	}

	return inside;

}
