// node --test scripts/test-drive-search-fallback.mjs: World Drive's search (worker/drive/search.js)
// when OpenStreetMap's Nominatim doesn't answer. A place's name (no digits) is asked of Nominatim
// first; with it down, Google's Geocoding (when the server has a key) answers instead, not kept
// (Google's terms); without a key, or with Google finding nothing, the search is still a 502. Nothing leaves
// this computer: Google and Nominatim are stand-ins (GEOCODING_UPSTREAM, SEARCH_UPSTREAM).

import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { after, before, test } from 'node:test';
import { search } from '../worker/drive/search.js';

const KEY = 'AIzaTestGeocodingKey000000000000000000';
const BUDAPEST = { formatted_address: 'Budapest, Hungary', geometry: { location: { lat: 47.4979, lng: 19.0402 } }, types: [ 'locality', 'political' ] };

let stand;
let base;
let nobody;
const google = [];
let googleAnswer = () => ( { status: 'OK', results: [ BUDAPEST ] } );

before( async () => {

	stand = createServer( ( req, res ) => {

		google.push( Object.fromEntries( new URL( req.url, 'http://stand' ).searchParams ) );
		res.writeHead( 200, { 'Content-Type': 'application/json' } );
		res.end( JSON.stringify( googleAnswer() ) );

	} );
	await new Promise( resolve => stand.listen( 0, '127.0.0.1', resolve ) );
	base = `http://127.0.0.1:${ stand.address().port }`;
	// Nominatim: an address nothing listens at.
	const closed = createServer();
	await new Promise( resolve => closed.listen( 0, '127.0.0.1', resolve ) );
	nobody = `http://127.0.0.1:${ closed.address().port }/search`;
	await new Promise( resolve => closed.close( resolve ) );

} );

after( () => stand?.close() );

async function ask( q, env ) {

	const kept = new Map();
	const was = globalThis.caches;
	globalThis.caches = { default: { match: async () => undefined, put: async ( request, response ) => kept.set( request.url, response ) } };
	const waits = [];
	try {

		const res = await search( {
			env: { SEARCH_UPSTREAM: nobody, ...env },
			url: new URL( `https://worlddrive.app/api/search?q=${ encodeURIComponent( q ) }` ),
			request: new Request( 'https://worlddrive.app/api/search', { headers: { 'CF-Connecting-IP': '203.0.113.7' } } ),
			ctx: { waitUntil: promise => waits.push( promise ) },
			limits: { searchSlot: () => ( { wait: 0 } ), geocodeTurn: () => ( { ok: true } ) },
			now: Date.UTC( 2030, 2, 4, 12 ),
		} );
		await Promise.all( waits );
		return { status: res.status, json: await res.json(), noStore: /no-store/.test( res.headers.get( 'Cache-Control' ) ?? '' ), kept: kept.size, maxAge: Number( /max-age=(\d+)/.exec( res.headers.get( 'Cache-Control' ) ?? '' )?.[ 1 ] ) };

	} finally {

		globalThis.caches = was;

	}

}

test( 'OpenStreetMap not answering: a place\'s name goes to Google instead, not kept', async () => {

	google.length = 0;
	googleAnswer = () => ( { status: 'OK', results: [ BUDAPEST ] } );
	const res = await ask( 'Budapest', { GOOGLE_GEOCODING_KEY: KEY, GEOCODING_UPSTREAM: `${ base }/geocode` } );
	assert.equal( res.status, 200 );
	assert.equal( res.json.provider, 'google' );
	assert.deepEqual( res.json.results[ 0 ], { name: 'Budapest, Hungary', lat: 47.4979, lon: 19.0402, type: 'locality', house: false } );
	assert.deepEqual( [ res.noStore, res.kept ], [ true, 0 ] );
	assert.equal( google.length, 1 );

} );

test( 'OpenStreetMap not answering, without Google or with Google finding nothing: still a 502', async () => {

	await assert.rejects( ask( 'Budapest', {} ), err => err.status === 502 );
	googleAnswer = () => ( { status: 'ZERO_RESULTS', results: [] } );
	await assert.rejects( ask( 'Budapest', { GOOGLE_GEOCODING_KEY: KEY, GEOCODING_UPSTREAM: `${ base }/geocode` } ), err => err.status === 502 );

} );
