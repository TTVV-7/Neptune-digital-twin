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
const PLACES = {
	vancouver: {
		tiles: () => import( './looks/vancouver-trees.js' ), path: '/cities/trees/vancouver/',
		// Up the middle of the inlet from the sea to Indian Arm, and round behind the mountains.
		ring: [ 49.3150, - 123.3000, 49.3170, - 123.1420, 49.3185, - 123.1360, 49.3075, - 123.1080, 49.3020, - 123.0850, 49.2990, - 123.0500, 49.2960, - 123.0255, 49.2985, - 122.9800, 49.3020, - 122.9420, 49.3150, - 122.9330, 49.3400, - 122.9200, 49.4200, - 122.8800, 49.4200, - 123.3000 ],
		credit: ' · North Shore trees: from Natural Resources Canada\'s HRDEM lidar, Open Government Licence – Canada',
	},
};
export const TREES_CREDIT = Object.fromEntries( Object.entries( PLACES ).map( ( [ region, { credit } ] ) => [ region, credit ] ) );

// Where they're known: [ lat, lon, ... ], and whether a spot is inside a ring.
export const realRing = region => PLACES[ region ]?.ring ?? null;
export const within = ( ring, x, y ) => { let hit = false; for ( let i = 0, j = ring.length - 2; i < ring.length; j = i, i += 2 ) if ( ( ring[ i + 1 ] > y ) !== ( ring[ j + 1 ] > y ) && x < ( ring[ j ] - ring[ i ] ) * ( y - ring[ i + 1 ] ) / ( ring[ j + 1 ] - ring[ i + 1 ] ) + ring[ i ] ) hit = ! hit; return hit; };

/**
 * The real trees of a square, or null where there are none known (or they don't come: it's planted as anywhere is).
 * @param region regions.js's; `origin` [ lat, lon ] and `cos` its metres' own; `size` [ m, m ]; `read( path )`: a site file's bytes, or null
 */
export async function realTrees( region, { origin: [ lat0, lon0 ], cos = Math.cos( lat0 * Math.PI / 180 ), size: [ wide, tall ] }, read = readSite ) {

	const place = PLACES[ region ];
	if ( ! place ) return null;
	const ring = [];
	for ( let i = 0; i < place.ring.length; i += 2 ) ring.push( Math.round( ( place.ring[ i + 1 ] - lon0 ) * DEGREE * cos ), Math.round( ( place.ring[ i ] - lat0 ) * DEGREE ) );
	const w = wide / 2, h = tall / 2, last = 2 ** Z;
	// (None of it over there.)
	if ( Math.max( ...ring.filter( ( _, i ) => i % 2 ) ) < - h || Math.min( ...ring.filter( ( _, i ) => i % 2 ) ) > h ) return null;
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
