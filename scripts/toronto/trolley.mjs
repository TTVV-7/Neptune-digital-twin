// Toronto's streets with the streetcars' wires over them (street-character.js's `trolley`), from the open map's tram lines as
// the game itself reads them: node scripts/toronto/trolley.mjs  → src/drive-app/city/looks/toronto-trolley.js. (Needs the net.)
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildPlace } from '../../src/drive-app/city/place.js';

const { default: sharp } = await import( 'sharp' );
// (node scripts/toronto/trolley.mjs melbourne: another city's.)
const TOWNS = { toronto: [ 'Toronto', [ 43.6530, - 79.3850 ], [ 43.6500, - 79.4200 ], [ 43.6620, - 79.3450 ] ], melbourne: [ 'Melbourne', [ - 37.8150, 144.9640 ], [ - 37.8000, 144.9760 ], [ - 37.8350, 144.9760 ], [ - 37.8620, 144.9800 ] ] };
const M = 111195, town = process.argv[ 2 ] ?? 'toronto', [ called, ...SPOTS ] = TOWNS[ town ];
const decodeElevation = async url => { const { data, info } = await sharp( Buffer.from( await ( await fetch( url ) ).arrayBuffer() ) ).ensureAlpha().raw().toBuffer( { resolveWithObject: true } ); return { width: info.width, height: info.height, data, bytes: 0 }; };
const [ lat0, lon0 ] = town === 'toronto' ? [ 43.655, - 79.385 ] : SPOTS[ 0 ], cos0 = Math.cos( lat0 * Math.PI / 180 );
let lines = [];
for ( const [ lat, lon ] of SPOTS ) {

	const { city } = await buildPlace( { lat, lon, half: 1600, name: called, decodeElevation } ), cos = Math.cos( lat * Math.PI / 180 );
	for ( const line of city.trams ?? [] ) { const own = []; for ( let i = 0; i < line.length; i += 2 ) own.push( [ ( lon + line[ i ] / 10 / M / cos - lon0 ) * M * cos0, ( lat + line[ i + 1 ] / 10 / M - lat0 ) * M ] ); lines.push( own ); }

}

const long = l => l.reduce( ( s, p, i ) => i ? s + Math.hypot( p[ 0 ] - l[ i - 1 ][ 0 ], p[ 1 ] - l[ i - 1 ][ 1 ] ) : 0, 0 );
// A point near enough a straight between its neighbours goes; and a track within 7 m of one already kept all along (the other way's, or the next square's).
const thin = l => { if ( l.length < 3 ) return l; const [ a, b ] = [ l[ 0 ], l.at( - 1 ) ], L = Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ) || 1; let k = 0, most = 2; l.forEach( ( p, i ) => { const d = Math.abs( ( b[ 0 ] - a[ 0 ] ) * ( p[ 1 ] - a[ 1 ] ) - ( b[ 1 ] - a[ 1 ] ) * ( p[ 0 ] - a[ 0 ] ) ) / L; if ( d > most ) { most = d; k = i; } } ); return k ? [ ...thin( l.slice( 0, k + 1 ) ).slice( 0, - 1 ), ...thin( l.slice( k ) ) ] : [ a, b ]; };
const off = ( p, l ) => Math.min( ...l.slice( 1 ).map( ( b, i ) => { const a = l[ i ], u = b[ 0 ] - a[ 0 ], v = b[ 1 ] - a[ 1 ], t = Math.max( 0, Math.min( 1, ( ( p[ 0 ] - a[ 0 ] ) * u + ( p[ 1 ] - a[ 1 ] ) * v ) / ( u * u + v * v || 1 ) ) ); return Math.hypot( p[ 0 ] - a[ 0 ] - u * t, p[ 1 ] - a[ 1 ] - v * t ); } ) );
lines = lines.map( thin ).filter( l => long( l ) > 25 ).sort( ( a, b ) => long( b ) - long( a ) );
const kept = [];
for ( const l of lines ) {

	const probe = l.flatMap( ( p, i ) => i ? [ 0.25, 0.5, 0.75, 1 ].map( t => [ l[ i - 1 ][ 0 ] + ( p[ 0 ] - l[ i - 1 ][ 0 ] ) * t, l[ i - 1 ][ 1 ] + ( p[ 1 ] - l[ i - 1 ][ 1 ] ) * t ] ) : [ p ] );
	if ( ! probe.every( p => kept.some( k => off( p, k ) < 7 ) ) ) kept.push( l );

}

const text = kept.map( l => `\t[${ l.flatMap( ( [ x, y ] ) => [ + ( lat0 + y / M ).toFixed( 5 ), + ( lon0 + x / M / cos0 ).toFixed( 5 ) ] ).join() }],` ).join( '\n' );
writeFileSync( join( import.meta.dirname, `../../src/drive-app/city/looks/${ town }-trolley.js` ), `// Made by scripts/toronto/trolley.mjs${ town === 'toronto' ? '' : ` ${ town }` }: the streets with the streetcars' wires over them, [ lat, lon, ... ] (street-character.js).\nexport default [\n${ text }\n];\n` );
console.log( `${ kept.length } lines, ${ Math.round( kept.reduce( ( s, l ) => s + long( l ), 0 ) / 1000 ) } km, ${ Math.round( text.length / 1024 ) } KB` );
