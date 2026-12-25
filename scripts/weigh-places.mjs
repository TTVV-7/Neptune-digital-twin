// How much memory a City Drive place's ground, streets and walls take, and whether it can be built at all,
// with no browser (6 to 30 s a place):
//   node scripts/weigh-places.mjs <lat,lon> [<lat,lon> or a drop-in cell, row:column, ...]
// A phone's by default; COMPUTER=1 for a computer's. PARTS=20 lists the heaviest parts too. HALF=800 weighs a smaller square. It's the arrays'
// size, in MB: the graphics card holds as much again of what's near. What the page adds itself (trees, cars,
// shops, signs) isn't in it: soak-city.mjs with PHONE=1 PARTS=1 has all of it.
// A phone's page should stay under about 150 MB here, the middle of a big city under about 220.
import { registerHooks } from 'node:module';
import sharp from 'sharp';

Object.defineProperty( globalThis.navigator, 'maxTouchPoints', { value: process.env.COMPUTER === '1' ? 0 : 5, configurable: true } );
registerHooks( { resolve: ( specifier, context, next ) => /\?(url|worker)$|\.(glb|webp|png|jpg|css)$/.test( specifier ) ? { url: 'data:text/javascript,export default ""', shortCircuit: true } : next( specifier, context ) } );
// (The page's textures are painted on canvases: these paint nothing.)
const ctx = new Proxy( {}, { get: ( t, k ) => k in t ? t[ k ] : /ImageData$/.test( String( k ) ) ? ( ...at ) => ( { data: new Uint8ClampedArray( at.at( - 2 ) * at.at( - 1 ) * 4 ) } ) : k === 'measureText' ? () => ( { width: 10 } ) : /Gradient$/.test( String( k ) ) ? () => ( { addColorStop() {} } ) : () => {}, set: ( t, k, v ) => ( t[ k ] = v, true ) } );
globalThis.document = { createElement: () => ( { getContext: () => ctx, style: {} } ), createElementNS: () => ( { addEventListener() {}, removeEventListener() {}, style: {} } ) };
const { buildPlace } = await import( '../src/drive-app/city/place.js' );
const { buildCity, openCityKit } = await import( '../src/drive-app/city/build.js' );
const { packSquare } = await import( '../src/drive-app/city/square-shapes.js' );
const { placeLook } = await import( '../src/drive-app/city/looks.js' );
const { cellMiddle } = await import( '../src/drive-app/dropin-cells.js' );
const { site } = await import( './site-files.mjs' );

async function decodeElevation( url ) {

	const res = await fetch( url );
	if ( ! res.ok ) throw new Error( `elevation ${ res.status }` );
	const bytes = Buffer.from( await res.arrayBuffer() );
	const { data, info } = await sharp( bytes ).ensureAlpha().raw().toBuffer( { resolveWithObject: true } );
	return { width: info.width, height: info.height, data, bytes: bytes.length };

}

console.info = () => {};
let bad = 0;
for ( const place of process.argv.slice( 2 ) ) {

	const [ lat, lon ] = place.includes( ',' ) ? place.split( ',' ).map( Number ) : Object.values( cellMiddle( 'earth', ...place.split( ':' ).map( Number ) ) );
	let doing = 'its map';
	try {

		const { city } = await buildPlace( { lat, lon, half: Number( process.env.HALF ) || undefined, name: 'Here', decodeElevation, site } );
		doing = 'its shapes';
		openCityKit( city );
		const { made, buffers } = packSquare( buildCity( city, { look: placeLook( lat, lon, city.raised, city.dry ), bare: true } ) );
		console.log( `${ lat }, ${ lon }: ${ Math.round( buffers.reduce( ( sum, b ) => sum + b.byteLength, 0 ) / 1e6 ) } MB, ${ city.roads.length } streets, ${ city.buildings.length } buildings` );
		const parts = {}, add = ( name, bytes ) => { parts[ name ] = ( parts[ name ] ?? 0 ) + bytes / 1e6; };
		for ( const { name, shapes } of made.meshes ) for ( const { list, index } of shapes ) {

			for ( const [ key, array ] of list ) add( `${ name }.${ key }`, array.byteLength );
			if ( index ) add( `${ name }.index`, index.byteLength );

		}

		if ( process.env.PARTS ) console.log( `   ${ Object.entries( parts ).sort( ( a, b ) => b[ 1 ] - a[ 1 ] ).slice( 0, Number( process.env.PARTS ) ).map( ( [ name, mb ] ) => `${ name } ${ mb.toFixed( 1 ) }` ).join( ', ' ) }` );

	} catch ( err ) {

		bad ++;
		console.log( `${ lat }, ${ lon }: FAILED at ${ doing }: ${ err?.stack ?? err }` );

	}

}

process.exit( bad ? 1 : 0 );
