// Builds a place with City Drive's on-demand builder (src/drive-app/city/place.js) in node, the same
// code the page runs, and says what it made and how long it took:
//   node scripts/make-place.mjs 38.7139,-9.1394 [half side in m] [out.json]
import sharp from 'sharp';
import { writeFileSync } from 'node:fs';
import { buildPlace } from '../src/drive-app/city/place.js';
import { site } from './site-files.mjs';

const [ at = '38.7139,-9.1394', half = 'auto', out ] = process.argv.slice( 2 );
const [ lat, lon ] = at.split( ',' ).map( Number );
const decodeElevation = async url => {

	const res = await fetch( url );
	if ( ! res.ok ) throw new Error( `elevation ${ res.status }` );
	const bytes = Buffer.from( await res.arrayBuffer() );
	const { data, info } = await sharp( bytes ).ensureAlpha().raw().toBuffer( { resolveWithObject: true } );
	return { width: info.width, height: info.height, data, bytes: bytes.length };

};

const { city, took, counts } = await buildPlace( { lat, lon, half: Number( half ) || undefined, decodeElevation, site } );
const h = city.ground.heights;
let low = Infinity, high = - Infinity;
for ( const v of h ) { low = Math.min( low, v ); high = Math.max( high, v ); }
const kinds = [ 0, 0, 0, 0, 0 ];
for ( const k of city.ground.kinds ) kinds[ k ] ++;
console.log( JSON.stringify( { size: city.size, took, counts, ground: { low: + low.toFixed( 1 ), high: + high.toFixed( 1 ), kinds: Object.fromEntries( city.ground.kinds_names.map( ( n, i ) => [ n, kinds[ i ] ] ) ) }, start: city.starts[ 0 ], props: Object.fromEntries( Object.entries( city.props ).map( ( [ k, v ] ) => [ k, v.length / 2 ] ) ) } ) );
if ( out ) writeFileSync( out, JSON.stringify( { ...city, ground: { ...city.ground, heights: undefined, kinds: undefined } } ) );
