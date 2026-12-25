// The real trees of a part of the world that keeps no list of them: every fir, cedar and maple found in its lidar
// (scripts/vancouver/trees.py, trees.mjs), where it stands and as tall as it is. North of Burrard Inlet: the North Shore's
// streets run under them. A file to a map tile (zoom 14), as street-records.js's, with only trees in it; asked for as a
// place needs it, by place.js for one built on demand (in the page, its workers and node) and main.js for a city in the list.
//
// city.woods: { trees: [ e*4, n*4, kind (street-records.js's TREES), height (dm), ... ], ring: [ e, n, ... ] (m) }: inside the
// ring every tree is a real one, and props.js makes none up there but in the forest past the last houses.
import { readSite } from './records.js';
import { TREES, unpackStreets } from './street-records.js';

const Z = 14, DEGREE = 111195;
// (A region's places are apart from one another: a square takes the first whose ring it reaches.)
const PLACES = {
	vancouver: [ {
		tiles: () => import( './looks/vancouver-trees.js' ), path: '/cities/trees/vancouver/',
		// Up the middle of the inlet from the sea to Indian Arm, and round behind the mountains.
		ring: [ 49.3150, - 123.3000, 49.3170, - 123.1420, 49.3185, - 123.1360, 49.3075, - 123.1080, 49.3020, - 123.0850, 49.2990, - 123.0500, 49.2960, - 123.0255, 49.2985, - 122.9800, 49.3020, - 122.9420, 49.3150, - 122.9330, 49.3400, - 122.9200, 49.4200, - 122.8800, 49.4200, - 123.3000 ],
		credit: ' · North Shore, Burnaby, New Westminster and Surrey trees: from Natural Resources Canada\'s HRDEM lidar, Open Government Licence – Canada',
	}, {
		tiles: () => import( './looks/burnaby-trees.js' ), path: '/cities/trees/burnaby/',
		// Burnaby and New Westminster: from the inlet to the Fraser, Boundary Road to North Road, Queensborough included.
		ring: [ 49.2945, - 123.0236, 49.2900, - 122.9900, 49.2985, - 122.9800, 49.2990, - 122.9400, 49.2960, - 122.8920, 49.2350, - 122.8930, 49.2305, - 122.8880, 49.2175, - 122.8800, 49.2065, - 122.8950, 49.1975, - 122.9150, 49.1800, - 122.9550, 49.1900, - 122.9650, 49.2005, - 122.9600, 49.2000, - 123.0236 ],
		credit: ' · North Shore, Burnaby, New Westminster and Surrey trees: from Natural Resources Canada\'s HRDEM lidar, Open Government Licence – Canada',
	} ],
	northwest: [],
};
// Surrey (its own city boundary) with White Rock: it lies in two regions' reach.
const SURREY = {
	tiles: () => import( './looks/surrey-trees.js' ), path: '/cities/trees/surrey/',
	ring: [ 49.0021, - 122.9569, 49.0094, - 122.9569, 49.0628, - 122.8905, 49.1760, - 122.8902, 49.1771, - 122.9228, 49.1957, - 122.9117, 49.2176, - 122.8841, 49.2206, - 122.8557, 49.2204, - 122.8036, 49.2142, - 122.7788, 49.2134, - 122.7398, 49.2116, - 122.7311, 49.1865, - 122.7199, 49.1829, - 122.7074, 49.1871, - 122.6794, 49.0021, - 122.6801, 49.0021, - 122.7903, 49.0080, - 122.7918, 49.0080, - 122.8440, 49.0021, - 122.8454 ],
	credit: ' · Surrey and White Rock trees: from Natural Resources Canada\'s HRDEM lidar, Open Government Licence – Canada',
};
PLACES.vancouver.push( SURREY );
PLACES.northwest.push( SURREY );
export const TREES_CREDIT = Object.fromEntries( Object.entries( PLACES ).map( ( [ region, [ { credit } ] ] ) => [ region, credit ] ) );

// Where they're known: [ lat, lon, ... ], and whether a spot is inside a ring.
export const realRing = ( region, at = 0 ) => PLACES[ region ]?.[ at ]?.ring ?? null;
export const within = ( ring, x, y ) => { let hit = false; for ( let i = 0, j = ring.length - 2; i < ring.length; j = i, i += 2 ) if ( ( ring[ i + 1 ] > y ) !== ( ring[ j + 1 ] > y ) && x < ( ring[ j ] - ring[ i ] ) * ( y - ring[ i + 1 ] ) / ( ring[ j + 1 ] - ring[ i + 1 ] ) + ring[ i ] ) hit = ! hit; return hit; };

/**
 * The real trees of a square, or null where there are none known (or they don't come: it's planted as anywhere is).
 * @param region regions.js's; `origin` [ lat, lon ] and `cos` its metres' own; `size` [ m, m ]; `read( path )`: a site file's bytes, or null
 */
export async function realTrees( region, { origin: [ lat0, lon0 ], cos = Math.cos( lat0 * Math.PI / 180 ), size: [ wide, tall ] }, read = readSite ) {

	const w = wide / 2, h = tall / 2, last = 2 ** Z;
	let place = null, ring = null;
	for ( const one of [ ...PLACES[ region ] ?? [] ].sort( ( a, b ) => within( b.ring, lat0, lon0 ) - within( a.ring, lat0, lon0 ) ) ) {

		const m = [];
		for ( let i = 0; i < one.ring.length; i += 2 ) m.push( Math.round( ( one.ring[ i + 1 ] - lon0 ) * DEGREE * cos ), Math.round( ( one.ring[ i ] - lat0 ) * DEGREE ) );
		const east = m.filter( ( _, i ) => i % 2 === 0 ), north = m.filter( ( _, i ) => i % 2 );
		// (None of it over there.)
		if ( Math.max( ...north ) < - h || Math.min( ...north ) > h || Math.max( ...east ) < - w || Math.min( ...east ) > w ) continue;
		[ place, ring ] = [ one, m ];
		break;

	}

	if ( ! place ) return null;
	const across = lon => ( lon + 180 ) / 360 * last, down = lat => ( 1 - Math.asinh( Math.tan( lat * Math.PI / 180 ) ) / Math.PI ) / 2 * last;
	try {

		const has = ( await place.tiles() ).default, asked = [], trees = [];
		for ( let x = Math.floor( across( lon0 - w / DEGREE / cos ) ); x <= Math.floor( across( lon0 + w / DEGREE / cos ) ); x ++ ) for ( let y = Math.floor( down( lat0 + h / DEGREE ) ); y <= Math.floor( down( lat0 - h / DEGREE ) ); y ++ ) if ( has[ x ]?.includes( y ) ) asked.push( Promise.resolve( read( `${ place.path }${ x }-${ y }.bin` ) ).then( bytes => {

			// (One that doesn't come leaves its part to the made-up ones: no ring then.)
			if ( ! bytes ) throw new Error( `no ${ x }-${ y }` );
			for ( const tree of unpackStreets( bytes, x, y ).trees ) {

				const e = ( tree.x / last * 360 - 180 - lon0 ) * DEGREE * cos, n = ( Math.atan( Math.sinh( Math.PI * ( 1 - 2 * tree.y / last ) ) ) * 180 / Math.PI - lat0 ) * DEGREE;
				if ( Math.abs( e ) < w && Math.abs( n ) < h ) trees.push( Math.round( e * 4 ), Math.round( n * 4 ), TREES.indexOf( tree.kind ), Math.round( tree.height * 10 ) );

			}

		} ) );
		await Promise.all( asked );
		return trees.length ? { trees, ring } : null;

	} catch ( err ) { console.warn( 'City Drive: no real trees', err?.message ?? err ); return null; }

}
