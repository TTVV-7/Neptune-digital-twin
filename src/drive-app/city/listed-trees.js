// The street trees of the cities that list every one and let anybody use the list (scripts/street-trees/make.mjs works them
// out ahead of time): where each stands, its kind as near as there's one to draw, and how tall. A file to a map tile (zoom 14),
// as street-records.js's, with only trees in it. New York's come with its streets (street-records.js); the North Shore's are
// from its lidar (real-trees.js). place.js asks as it reads the map, in the page, its workers and node.
//
// Not every street's in them (a borough that sent none, a private road): place.js keeps the map's own trees where none is listed.
import { readSite } from './records.js';
import { unpackStreets } from './street-records.js';

const Z = 14;
// box: [ south, west, north, east ].
export const LISTS = {
	london: { box: [ 51.28, - 0.52, 51.70, 0.34 ], tiles: () => import( './looks/london-trees.js' ), credit: ' · London\'s street trees: London Public Realm Trees, Greater London Authority, the boroughs and Transport for London, Open Government Licence v3.0, reworked for the game' },
	vienna: { box: [ 48.11, 16.17, 48.33, 16.59 ], tiles: () => import( './looks/vienna-trees.js' ), credit: ' · Vienna\'s street trees: Datenquelle: Stadt Wien – data.wien.gv.at, CC BY 4.0, reworked for the game' },
	montreal: { box: [ 45.40, - 73.98, 45.71, - 73.47 ], tiles: () => import( './looks/montreal-trees.js' ), credit: ' · Montréal\'s street trees: Ville de Montréal (Arbres publics), CC BY 4.0, reworked for the game' },
};

/**
 * The listed street trees of the tiles a square touches, or null (nobody lists any there, or they didn't come).
 * @param tiles [ [ z, x, y ] ] at zoom 14; `read( path )`: a site file's bytes, or null
 * @returns { trees: [ { x, y, kind, height } ], credit }, x and y in tiles
 */
export async function listedTrees( lat, lon, tiles, read = readSite ) {

	const city = Object.keys( LISTS ).find( id => { const [ s, w, n, e ] = LISTS[ id ].box; return lat > s && lat < n && lon > w && lon < e; } );
	if ( ! city || ! read ) return null;
	try {

		const has = ( await LISTS[ city ].tiles() ).default;
		const lists = await Promise.all( tiles.filter( ( [ z, x, y ] ) => z === Z && has[ x ]?.includes( y ) ).map( async ( [ , x, y ] ) => {

			const bytes = await read( `/cities/trees/${ city }/${ x }-${ y }.bin` );
			return bytes ? unpackStreets( bytes, x, y ).trees : [];

		} ) );
		const trees = lists.flat();
		return trees.length ? { trees, credit: LISTS[ city ].credit } : null;

	} catch ( err ) { console.warn( 'City Drive: no listed trees', err?.message ?? err ); return null; }

}
