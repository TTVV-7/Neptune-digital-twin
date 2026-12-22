// Where the time goes shaping a place in the background worker (place-worker.js), by function.
//   node scripts/profile-shaping.mjs [ready place's id] [phone]   (after npm run build:drive, which makes those files)
import { readFileSync, readdirSync } from 'node:fs';
import { registerHooks } from 'node:module';
import inspector from 'node:inspector/promises';

registerHooks( { resolve: ( specifier, context, next ) => /\?(url|worker)$|\.(glb|webp|png|jpg|css)$/.test( specifier ) ? { url: 'data:text/javascript,export default ""', shortCircuit: true } : next( specifier, context ) } );
const [ , , id = 'manhattan', phone ] = process.argv;
Object.defineProperty( globalThis, 'navigator', { value: { maxTouchPoints: phone ? 5 : 0, hardwareConcurrency: 4 }, configurable: true } );
globalThis.location ??= { search: '', href: 'http://localhost/' };
const { buildCity, openCityKit } = await import( '../src/drive-app/city/build.js' );
const { packSquare } = await import( '../src/drive-app/city/square-shapes.js' );
const { placeLook } = await import( '../src/drive-app/city/looks.js' );
const { loadReady, READY_SPOTS } = await import( '../src/drive-app/city/ready-spots.js' );
const spot = READY_SPOTS.find( spot => spot.id === id );
const { city } = await loadReady( { lat: spot.lat, lon: spot.lon, name: id }, { fetcher: async url => new Response( readFileSync( `dist-drive${ url }` ) ) } );
const look = placeLook( spot.lat, spot.lon, city.raised, city.dry );
const session = new inspector.Session();
session.connect();
await session.post( 'Profiler.enable' );
await session.post( 'Profiler.start' );
const began = performance.now();
const built = buildCity( city, { look, bare: true } ), shaped = performance.now();
const { buffers } = packSquare( built ), packed = performance.now();
const { profile } = await session.post( 'Profiler.stop' );
console.log( `${ id }: shaped ${ Math.round( shaped - began ) } ms, packed ${ Math.round( packed - shaped ) } ms, ${ Math.round( buffers.reduce( ( s, b ) => s + b.byteLength, 0 ) / 1048576 ) } MB, ${ city.size[ 0 ] } m across, ${ city.buildings.length } buildings` );
const nodes = new Map( profile.nodes.map( n => [ n.id, n ] ) ), parent = new Map(), own = new Map(), whole = new Map();
for ( const n of profile.nodes ) for ( const c of n.children ?? [] ) parent.set( c, n.id );
const name = n => `${ n.callFrame.functionName || '(anon)' } ${ n.callFrame.url.split( '/' ).pop() }:${ n.callFrame.lineNumber + 1 }`;
profile.samples.forEach( ( id, i ) => {

	const ms = ( profile.timeDeltas[ i ] ?? 0 ) / 1000, seen = new Set();
	own.set( name( nodes.get( id ) ), ( own.get( name( nodes.get( id ) ) ) ?? 0 ) + ms );
	for ( let p = id; p; p = parent.get( p ) ) seen.add( name( nodes.get( p ) ) );
	for ( const n of seen ) whole.set( n, ( whole.get( n ) ?? 0 ) + ms );

} );
const top = ( map, n ) => [ ...map ].sort( ( a, b ) => b[ 1 ] - a[ 1 ] ).slice( 0, n ).map( ( [ k, v ] ) => `${ String( Math.round( v ) ).padStart( 6 ) } ${ k }` ).join( '\n' );
console.log( 'whole:\n' + top( whole, 45 ) + '\nown:\n' + top( own, 28 ) );
