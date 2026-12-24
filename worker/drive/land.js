import { HttpError } from '../http.js';

// What grows on the ground, from space, for City Drive's countryside (src/drive-app/city/land-cover.js):
//
//   GET /api/land?canopy=<12 or 13>/<x>/<y>   how tall the trees are: a map tile (512 points across, 19 m a point at zoom
//       12 and 10 at 13, on the equator), a byte a point, metres. Canopy Height Maps v2, Meta and World Resources Institute (CC BY 4.0).
//   GET /api/land?cover=<1 or 16>/<N48W120>/<tile>   what covers it: a tile (1,024 points across) of a 3 degree square's
//       map, 10 m a point or 16 times that, a byte a point, ESA's classes. ESA WorldCover 2021 v200 (CC BY 4.0).
//
// Both are open files on Amazon's open data shelves, hundreds of MB each, made to be read a tile at a time; but neither
// shelf lets another site's page read it. So the Worker looks up where a tile is in its file and passes its bytes on as they
// are, zlib and all (the page opens them): next to no work, 10 to 110 KB each. A tile never changes, so it's kept by the
// browser and by Cloudflare. 204 where there's none (the open sea). Nothing's asked of anybody but these two shelves.
const CANOPY = 'https://dataforgood-fb-data.s3.amazonaws.com/forests/v2/global/dinov3_global_chm_v2_ml3/chm';
const COVER = 'https://esa-worldcover.s3.eu-central-1.amazonaws.com/v200/2021/map';
// (Each file starts with where everything in it is.)
const HEAD = 200000, WAIT = 12000;
const KEEP = 'public, max-age=31536000, immutable', NONE_KEPT = 'public, max-age=604800';

// ?canopy= or ?cover= as { url, across (points, the file's whole width at that detail), index }, or null for one there can't be.
export function landAsk( params ) {

	const canopy = /^(1[23])\/(\d{1,4})\/(\d{1,4})$/.exec( params.get( 'canopy' ) ?? '' );
	if ( canopy ) {

		// (A file is a tile of zoom 10.)
		const deep = Number( canopy[ 1 ] ) - 10, x = Number( canopy[ 2 ] ), y = Number( canopy[ 3 ] ), side = 2 ** deep;
		if ( x >= 1024 * side || y >= 1024 * side ) return null;
		let key = '';
		for ( let i = 9; i >= 0; i -- ) key += ( x >> deep + i & 1 ) + 2 * ( y >> deep + i & 1 );
		return { url: `${ CANOPY }/${ key }.tif`, across: 512 * side, index: ( y % side ) * side + x % side };

	}

	const cover = /^(1|16)\/([NS])(\d\d)([EW])(\d{3})\/(\d{1,4})$/.exec( params.get( 'cover' ) ?? '' );
	if ( ! cover ) return null;
	const across = 36000 / Number( cover[ 1 ] ), index = Number( cover[ 6 ] ), lat = Number( cover[ 3 ] ), lon = Number( cover[ 5 ] );
	if ( lat % 3 || lon % 3 || lat > 90 || lon > 180 || index >= Math.ceil( across / 1024 ) ** 2 ) return null;
	return { url: `${ COVER }/ESA_WorldCover_10m_2021_v200_${ cover[ 2 ] }${ cover[ 3 ] }${ cover[ 4 ] }${ cover[ 5 ] }_Map.tif`, across, index };

}

// Where tile `index` of the picture `across` points wide is in a TIFF, by the file's first bytes: [ from, bytes ], or null.
export function tileSpot( head, across, index ) {

	const view = new DataView( head.buffer, head.byteOffset, head.byteLength );
	if ( view.getUint32( 0, true ) !== 0x002a4949 ) throw new Error( 'not a file we can read' );
	const word = ( type, at ) => type === 3 ? view.getUint16( at, true ) : view.getUint32( at, true );
	for ( let at = view.getUint32( 4, true ); at; ) {

		const count = view.getUint16( at, true ), tags = new Map();
		for ( let i = 0, p = at + 2; i < count; i ++, p += 12 ) tags.set( view.getUint16( p, true ), { type: view.getUint16( p + 2, true ), many: view.getUint32( p + 4, true ), at: p + 8 } );
		const pick = ( tag, i ) => {

			const t = tags.get( tag );
			if ( ! t || i >= t.many ) return null;
			const size = t.type === 3 ? 2 : 4;
			return word( t.type, ( t.many * size <= 4 ? t.at : view.getUint32( t.at, true ) ) + i * size );

		};
		// (Bit 4 of its kind: a mask, as wide as the picture it's for.)
		if ( pick( 256, 0 ) === across && ! ( ( pick( 254, 0 ) ?? 0 ) & 4 ) ) {

			const from = pick( 324, index ), bytes = pick( 325, index );
			return from && bytes ? [ from, bytes ] : null;

		}

		at = view.getUint32( at + 2 + count * 12, true );

	}

	return null;

}

// A tile's bytes, as they lie in the file; null where there's none. `keep( key, make )` keeps the files' first bytes.
export async function landTile( ask, { fetcher = fetch, keep = ( _, make ) => make() } = {} ) {

	const part = async ( from, bytes ) => {

		const res = await fetcher( ask.url, { headers: { Range: `bytes=${ from }-${ from + bytes - 1 }` }, signal: AbortSignal.timeout( WAIT ) } );
		// (No such file: sea, or past the map's end.)
		if ( res.status === 404 || res.status === 403 ) return null;
		// (Only ever a part: the whole one would be hundreds of MB.)
		if ( res.status !== 206 ) { await res.body?.cancel(); throw new Error( `land ${ res.status }` ); }
		return new Uint8Array( await res.arrayBuffer() );

	};
	const head = await keep( ask.url, () => part( 0, HEAD ) );
	const spot = head && tileSpot( head, ask.across, ask.index );
	return spot ? part( ...spot ) : null;

}

export async function getLand( { url, ctx } ) {

	const ask = landAsk( url.searchParams );
	if ( ! ask ) throw new HttpError( 400, 'No such tile' );
	const cache = typeof caches === 'undefined' ? null : caches.default;
	const key = new Request( `${ url.origin }/api/land/tile?${ ask.across }-${ ask.index }-${ encodeURIComponent( ask.url ) }` );
	const kept = await cache?.match( key );
	if ( kept ) return kept;
	const store = ( where, res ) => { if ( cache ) ctx.waitUntil( cache.put( where, res ).catch( () => {} ) ); };
	const answer = body => new Response( body, { status: body ? 200 : 204, headers: { 'Content-Type': 'application/octet-stream', 'Cache-Control': body ? KEEP : NONE_KEPT } } );
	let bytes;
	try {

		bytes = await landTile( ask, { keep: async ( file, make ) => {

			const where = new Request( `${ url.origin }/api/land/head?${ encodeURIComponent( file ) }` ), had = await cache?.match( where );
			if ( had ) return new Uint8Array( await had.arrayBuffer() );
			const head = await make();
			if ( head ) store( where, new Response( head, { headers: { 'Cache-Control': KEEP } } ) );
			return head;

		} } );

	} catch ( err ) {

		// (Not kept: the next to ask may do better. The page plants by the open map meanwhile.)
		console.error( 'Land', err?.name, err?.message );
		return new Response( null, { status: 502, headers: { 'Cache-Control': 'no-store' } } );

	}

	// (Cache.put turns a 204 down.)
	if ( bytes ) store( key, answer( bytes ) );
	return answer( bytes );

}
