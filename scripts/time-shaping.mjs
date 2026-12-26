// How long a City Drive place's map, ground and streets, and buildings each take to shape, with no browser,
// and a mark of what came out: the same mark before and after a change is the same place, to the last point.
//   node scripts/time-shaping.mjs <lat,lon> [<lat,lon> or a drop-in cell, row:column, ...]
// PHONE=1 for a phone's. ONLY=map, ground or walls for one of them. TOP=30 lists the functions the time goes to.
// MOST=1500: no square wider than that each way from its middle (m). REPO=<folder> times another checkout. The map's tiles and each place's map are kept in CITY_TILE_CACHE
// (FRESH=1 makes the maps again), so the network isn't in it.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { Session } from 'node:inspector/promises';
import { registerHooks } from 'node:module';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { deserialize, serialize } from 'node:v8';
import sharp from 'sharp';

const REPO = resolve( process.env.REPO ?? join( dirname( fileURLToPath( import.meta.url ) ), '..' ) );
const CACHE = join( process.env.CITY_TILE_CACHE ?? join( homedir(), '.cache', 'city-tiles' ), 'node' );
const ONLY = process.env.ONLY, TOP = Number( process.env.TOP ) || 0;
mkdirSync( CACHE, { recursive: true } );

Object.defineProperty( globalThis.navigator, 'maxTouchPoints', { value: process.env.PHONE === '1' ? 5 : 0, configurable: true } );
registerHooks( { resolve: ( specifier, context, next ) => /\?(url|worker)$|\.(glb|webp|png|jpg|css)$/.test( specifier ) ? { url: 'data:text/javascript,export default ""', shortCircuit: true } : next( specifier, context ) } );
// (The page's textures are painted on canvases: these paint nothing.)
const ctx = new Proxy( {}, { get: ( t, k ) => k in t ? t[ k ] : /ImageData$/.test( String( k ) ) ? ( ...at ) => ( { data: new Uint8ClampedArray( at.at( - 2 ) * at.at( - 1 ) * 4 ) } ) : k === 'measureText' ? () => ( { width: 10 } ) : /Gradient$/.test( String( k ) ) ? () => ( { addColorStop() {} } ) : () => {}, set: ( t, k, v ) => { t[ k ] = v; return true; } } );
globalThis.document = { createElement: () => ( { getContext: () => ctx, style: {} } ), createElementNS: () => ( { addEventListener() {}, removeEventListener() {}, style: {} } ) };

// Every ask of the map's servers, answered from the last time.
const really = globalThis.fetch;
globalThis.fetch = async ( url, options = {} ) => {

	const range = new Headers( options.headers ?? {} ).get( 'range' ) ?? '', file = join( CACHE, createHash( 'sha1' ).update( `${ url } ${ range }` ).digest( 'hex' ) );
	if ( ! existsSync( `${ file }.json` ) ) {

		const res = await really( url, options );
		if ( res.status >= 500 ) return res;
		writeFileSync( file, Buffer.from( await res.arrayBuffer() ) );
		writeFileSync( `${ file }.json`, JSON.stringify( { status: res.status, headers: [ ...res.headers ].filter( ( [ k ] ) => k !== 'content-encoding' ) } ) );

	}

	const { status, headers } = JSON.parse( readFileSync( `${ file }.json` ) );
	return new Response( readFileSync( file ), { status, headers } );

};

const from = path => import( pathToFileURL( join( REPO, path ) ) );
const { buildPlace } = await from( 'src/drive-app/city/place.js' );
const { buildCity, openCityKit } = await from( 'src/drive-app/city/build.js' );
const { packSquare } = await from( 'src/drive-app/city/square-shapes.js' );
const { placeLook } = await from( 'src/drive-app/city/looks.js' );
const { cellMiddle } = await from( 'src/drive-app/dropin-cells.js' );
const { site } = await from( 'scripts/site-files.mjs' );

async function decodeElevation( url ) {

	const res = await fetch( url );
	if ( ! res.ok ) throw new Error( `elevation ${ res.status }` );
	const bytes = Buffer.from( await res.arrayBuffer() );
	const { data, info } = await sharp( bytes ).ensureAlpha().raw().toBuffer( { resolveWithObject: true } );
	return { width: info.width, height: info.height, data, bytes: bytes.length };

}

// All there is in it, in order, numbers to the last bit.
const markOf = made => createHash( 'sha1' ).update( serialize( made ) ).digest( 'hex' ).slice( 0, 12 );

const session = new Session();
session.connect();
async function timed( name, make ) {

	if ( TOP ) { await session.post( 'Profiler.enable' ); await session.post( 'Profiler.setSamplingInterval', { interval: 500 } ); await session.post( 'Profiler.start' ); }
	const began = performance.now(), made = await make(), ms = Math.round( performance.now() - began );
	if ( TOP ) {

		const { profile } = await session.post( 'Profiler.stop' );
		const nodes = new Map( profile.nodes.map( n => [ n.id, n ] ) ), parent = new Map(), own = new Map(), whole = new Map();
		for ( const n of profile.nodes ) for ( const c of n.children ?? [] ) parent.set( c, n.id );
		const lines = new Map();
		for ( const n of profile.nodes ) for ( const { line, ticks } of n.positionTicks ?? [] ) { const l = `${ n.callFrame.url.split( '/' ).pop() }:${ line }`; lines.set( l, ( lines.get( l ) ?? 0 ) + ticks / 2 ); }
		const label = n => `${ n.callFrame.functionName || '(anon)' } ${ n.callFrame.url.split( '/' ).pop() }:${ n.callFrame.lineNumber + 1 }`;
		profile.samples.forEach( ( id, i ) => {

			const took = ( profile.timeDeltas[ i + 1 ] ?? 0 ) / 1000, seen = new Set();
			own.set( label( nodes.get( id ) ), ( own.get( label( nodes.get( id ) ) ) ?? 0 ) + took );
			for ( let p = id; p; p = parent.get( p ) ) seen.add( label( nodes.get( p ) ) );
			for ( const l of seen ) whole.set( l, ( whole.get( l ) ?? 0 ) + took );

		} );
		for ( const [ title, map ] of [ [ 'own', own ], [ 'with what it calls', whole ], [ 'by line', lines ] ] ) console.log( `  ${ name }, ${ title }:\n${ [ ...map ].sort( ( a, b ) => b[ 1 ] - a[ 1 ] ).slice( 0, TOP ).map( ( [ l, t ] ) => `    ${ String( Math.round( t ) ).padStart( 6 ) } ${ l }` ).join( '\n' ) }` );

	}

	return [ made, ms ];

}

console.info = () => {};
for ( const at of process.argv.slice( 2 ) ) {

	const [ lat, lon ] = at.includes( ',' ) ? at.split( ',' ).map( Number ) : Object.values( cellMiddle( 'earth', ...at.split( ':' ).map( Number ) ) );
	const MOST = Number( process.env.MOST ) || undefined, kept = join( CACHE, `map-${ at }${ MOST ? `-${ MOST }` : '' }.bin` ), took = [];
	let city;
	if ( ONLY === 'map' || process.env.FRESH || ! existsSync( kept ) ) {

		const ask = () => buildPlace( { lat, lon, most: MOST, name: 'Here', decodeElevation, site } );
		if ( ! existsSync( kept ) ) await ask();	// (Once untimed, for the tiles.)
		const [ made, ms ] = await timed( 'map', ask );
		city = made.city;
		took.push( `map ${ ms } ms ${ markOf( city ) }` );
		if ( ! process.env.REPO ) writeFileSync( kept, serialize( city ) );

	}

	for ( const only of [ 'ground', 'walls' ].filter( part => ! ONLY || ONLY === part ) ) {

		// (Each shaping gets a map of its own, as a worker does.)
		const own = deserialize( readFileSync( kept ) );
		openCityKit( own );
		if ( only !== 'walls' ) took.unshift( `${ own.size[ 0 ] / 2 } m` );
		const [ { made, buffers }, ms ] = await timed( only, () => packSquare( buildCity( own, { look: placeLook( lat, lon, own.raised, own.dry ), bare: true, only } ) ) );
		took.push( `${ only } ${ ms } ms ${ markOf( made ) } ${ Math.round( buffers.reduce( ( sum, b ) => sum + b.byteLength, 0 ) / 1e6 ) } MB` );

	}

	console.log( `${ at }: ${ took.join( ', ' ) }` );

}

process.exit( 0 );
