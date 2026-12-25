import { HttpError } from '../http.js';

// What the ground is made of in British Columbia, for World Drive Build (src/ground-layers/, docs/ground.md):
//
//   GET /api/ground?layer=<soil, wells, aquifers or flood>&cell=<i>_<j>   GeoJSON: what touches one cell of the map
//
// All four are the province's own maps, published openly (Open Government Licence - British Columbia) by its map server. The
// Worker asks it for one small cell at a time and keeps the answer for a month at Cloudflare, so the province is asked once for a
// place however many look at it. Nothing else can be asked for through here: a layer by name, a cell inside BC.
const SERVER = 'https://openmaps.gov.bc.ca/geo/pub';
export const LAYERS = {
	soil: { table: 'WHSE_TERRESTRIAL_ECOLOGY.STE_SOIL_SURVEYS_MVW', shape: 'SHAPE', fields: [ 1, 2, 3 ].flatMap( n => [ `SOILNAME_${ n }`, `TEXTURE_${ n }`, `PERCENT_${ n }`, `DRAIN_${ n }`, `COFRAG_${ n }`, `MDEP_${ n }`, `SOILSYM_${ n }` ] ).concat( 'PROJ_NAME', 'SIFT_ID' ) },
	wells: { table: 'WHSE_WATER_MANAGEMENT.GW_WATER_WELLS_LITHOLOGY_SP', shape: 'GEOMETRY', fields: [ 'WELL_TAG_NUMBER', 'LITHOLOGY_FROM', 'LITHOLOGY_TO', 'LITHOLOGY_RAW_DATA', 'LITHOLOGY_DESCRIPTION', 'LITHOLOGY_MATERIAL', 'LITHOLOGY_COLOUR', 'LITHOLOGY_HARDNESS', 'LITHOLOGY_OBSERVATION', 'FINISHED_WELL_DEPTH', 'BEDROCK_DEPTH', 'STATIC_WATER_LEVEL', 'WELL_DETAILS_URL' ] },
	aquifers: { table: 'WHSE_WATER_MANAGEMENT.GW_AQUIFERS_CLASSIFICATION_SVW', shape: 'GEOMETRY', fields: [ 'AQUIFER_ID', 'NAME', 'MATERIAL', 'SUBTYPE', 'VULNERABILITY', 'PRODUCTIVITY', 'AQUIFER_DETAILS_URL' ] },
	flood: { table: 'WHSE_BASEMAPPING.CWB_FLOODPLAINS_BC_AREA_SVW', shape: 'GEOMETRY', fields: [ 'FLOODPLAINS_BC_AREA_ID', 'FEATURE_NAME', 'FLOODPLAIN_NAME', 'DESIGNATION_DATE' ] },
};
// The cells: degrees across and up, counted from a corner past BC's. ( src/ground-layers/ground-data.js has the same.)
export const CELL = { lon: 0.03, lat: 0.02, west: - 140, south: 48 };
const ACROSS = 900, UP = 620;
const MOST = 3000, WAIT = 25000;
const KEEP = 'public, max-age=2592000';

// ?layer= and ?cell= as the address to ask the province, or null for one there can't be.
export function groundAsk( params ) {

	const layer = Object.hasOwn( LAYERS, params.get( 'layer' ) ?? '' ) ? LAYERS[ params.get( 'layer' ) ] : null;
	const cell = /^(\d{1,3})_(\d{1,3})$/.exec( params.get( 'cell' ) ?? '' );
	if ( ! layer || ! cell ) return null;
	const i = Number( cell[ 1 ] ), j = Number( cell[ 2 ] );
	if ( i >= ACROSS || j >= UP ) return null;
	const box = [ CELL.west + i * CELL.lon, CELL.south + j * CELL.lat, CELL.west + ( i + 1 ) * CELL.lon, CELL.south + ( j + 1 ) * CELL.lat ].map( v => v.toFixed( 4 ) );
	const query = new URLSearchParams( {
		service: 'WFS', version: '2.0.0', request: 'GetFeature', typeNames: `pub:${ layer.table }`, outputFormat: 'json', srsName: 'EPSG:4326', count: String( MOST ),
		propertyName: [ ...layer.fields, layer.shape ].join( ',' ), bbox: `${ box.join( ',' ) },EPSG:4326`,
	} );
	return `${ SERVER }/${ layer.table }/ows?${ query }`;

}

export async function groundCell( address, fetcher = fetch ) {

	const res = await fetcher( address, { signal: AbortSignal.timeout( WAIT ) } );
	// (It tells of a mistake in XML, with a 200.)
	if ( ! res.ok || ! /json/.test( res.headers.get( 'content-type' ) ?? '' ) ) throw new Error( `the province's map server answered ${ res.status }` );
	return res;

}

export async function getGround( { url, ctx } ) {

	const address = groundAsk( url.searchParams );
	if ( ! address ) throw new HttpError( 400, 'No such cell' );
	const cache = typeof caches === 'undefined' ? null : caches.default;
	const key = new Request( `${ url.origin }/api/ground?layer=${ url.searchParams.get( 'layer' ) }&cell=${ url.searchParams.get( 'cell' ) }` );
	const kept = await cache?.match( key );
	if ( kept ) return kept;
	try {

		const answer = new Response( ( await groundCell( address ) ).body, { headers: { 'Content-Type': 'application/json', 'Cache-Control': KEEP } } );
		if ( cache ) ctx.waitUntil( cache.put( key, answer.clone() ).catch( () => {} ) );
		return answer;

	} catch ( err ) {

		console.error( 'Ground', err?.name, err?.message );
		return new Response( null, { status: 502, headers: { 'Cache-Control': 'no-store' } } );

	}

}
