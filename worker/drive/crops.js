import { HttpError } from '../http.js';

// Which crop grows where, for City Drive's farms (src/drive-app/city/crop-map.js), from two governments' maps of each
// year's fields, made from satellite pictures, 30 m a point:
//
//   GET /api/crops?at=us/13/<x>/<y>   USDA NASS Cropland Data Layer, 2023 (the lower 48 states; public domain)
//   GET /api/crops?at=ca/13/<x>/<y>   AAFC Annual Crop Inventory, 2025 (Canada; Open Government Licence - Canada)
//
// x, y: a web map tile at zoom 13. Answers 128 x 128 of the map's own class numbers, a byte a point, zlib (0: none).
// 204 where the map has nothing. A tile never changes, so it's kept by the browser and by Cloudflare, and each is asked
// of the government's server once. (2023 for the US: the 2024 and 2025 pictures that server holds read as two classes
// everywhere, Dec 2026.)
const MAPS = {
	us: { url: 'https://pdi.scinet.usda.gov/image/rest/services/CDL_WM/ImageServer/exportImage', box: [ 24, - 125, 49.5, - 66.5 ], rule: { mosaicMethod: 'esriMosaicNone', where: 'Year=2023' } },
	ca: { url: 'https://agriculture.canada.ca/imagery-images/rest/services/annual_crop_inventory/2025/ImageServer/exportImage', box: [ 41.6, - 141.1, 70, - 52.5 ] },
};
export const SIDE = 128;
const ZOOM = 13, WAIT = 10000, HALF = 20037508.342789244;
const KEEP = 'public, max-age=31536000, immutable', NONE_KEPT = 'public, max-age=604800';

// ?at= as { map, x, y, url }, or null for one there can't be (off its map too: nothing's asked of them for the rest of the world).
export function cropAsk( params ) {

	const at = /^(us|ca)\/13\/(\d{1,4})\/(\d{1,4})$/.exec( params.get( 'at' ) ?? '' );
	if ( ! at ) return null;
	const map = MAPS[ at[ 1 ] ], x = Number( at[ 2 ] ), y = Number( at[ 3 ] ), n = 2 ** ZOOM;
	if ( x >= n || y >= n ) return null;
	const latOf = row => Math.atan( Math.sinh( Math.PI * ( 1 - 2 * row / n ) ) ) * 180 / Math.PI, lonOf = column => column / n * 360 - 180;
	const [ south, west, north, east ] = map.box;
	if ( latOf( y ) < south || latOf( y + 1 ) > north || lonOf( x + 1 ) < west || lonOf( x ) > east ) return null;
	const size = 2 * HALF / n;
	const query = new URLSearchParams( {
		bbox: [ - HALF + x * size, HALF - ( y + 1 ) * size, - HALF + ( x + 1 ) * size, HALF - y * size ].join(), bboxSR: '3857', imageSR: '3857', size: `${ SIDE },${ SIDE }`,
		format: 'bsq', pixelType: 'U8', interpolation: 'RSP_NearestNeighbor', renderingRule: '{"rasterFunction":"None"}', f: 'image', ...map.rule && { mosaicRule: JSON.stringify( map.rule ) },
	} );
	return { map: at[ 1 ], x, y, url: `${ map.url }?${ query }` };

}

// The tile's classes, deflated, or null where it has none. The server answers the points, then a bit for each saying
// whether it's on the map at all.
export async function cropTile( ask, { fetcher = fetch } = {} ) {

	const res = await fetcher( ask.url, { signal: AbortSignal.timeout( WAIT ) } );
	if ( ! res.ok ) throw new Error( `crops ${ res.status }` );
	const all = new Uint8Array( await res.arrayBuffer() ), points = SIDE * SIDE;
	// (An error comes as a few words with a 200.)
	if ( all.length < points || all[ 0 ] === 0x7b && all.length !== points && all.length !== points + points / 8 ) throw new Error( 'crops: not a picture' );
	const classes = all.slice( 0, points );
	if ( all.length === points + points / 8 ) for ( let i = 0; i < points; i ++ ) if ( ! ( all[ points + ( i >> 3 ) ] & 128 >> ( i & 7 ) ) ) classes[ i ] = 0;
	if ( ! classes.some( Boolean ) ) return null;
	return new Uint8Array( await new Response( new Blob( [ classes ] ).stream().pipeThrough( new CompressionStream( 'deflate' ) ) ).arrayBuffer() );

}

export async function getCrops( { url, ctx } ) {

	const ask = cropAsk( url.searchParams );
	if ( ! ask ) throw new HttpError( 400, 'No such tile' );
	const cache = typeof caches === 'undefined' ? null : caches.default;
	const key = new Request( `${ url.origin }/api/crops/tile?${ ask.map }-${ ask.x }-${ ask.y }` );
	const kept = await cache?.match( key );
	if ( kept ) return kept;
	const answer = body => new Response( body, { status: body ? 200 : 204, headers: { 'Content-Type': 'application/octet-stream', 'Cache-Control': body ? KEEP : NONE_KEPT } } );
	let bytes;
	try {

		bytes = await cropTile( ask );

	} catch ( err ) {

		// (Not kept: the next to ask may do better. The fields are plain meanwhile.)
		console.error( 'Crops', err?.name, err?.message );
		return new Response( null, { status: 502, headers: { 'Cache-Control': 'no-store' } } );

	}

	// (Cache.put turns a 204 down.)
	if ( cache && bytes ) ctx.waitUntil( cache.put( key, answer( bytes ) ).catch( () => {} ) );
	return answer( bytes );

}
