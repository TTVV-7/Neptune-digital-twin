// The speed limits of a ready-made city's streets (Vancouver, Los Angeles), which a place built on the spot reads for itself (place.js):
// kept in its plan as `limits`, a road's first two points => its limit (road-signs-plan.js's limitOf: km/h, or under 0 for miles an hour).
//   node scripts/make-limits.mjs [vancouver|losangeles] [--dry]
// Run again after its streets are remade.
import { openCity } from './ready-map.mjs';
import { limitOf } from '../src/drive-app/city/road-signs-plan.js';

const id = process.argv.slice( 2 ).find( a => ! a.startsWith( '-' ) ) ?? 'vancouver', { city, mapped, save } = openCity( id );
const C = 12, cells = new Map(), key = ( x, y ) => `${ Math.floor( x / C ) },${ Math.floor( y / C ) }`;
// Points along a line, each with the way it runs there.
const along = function* ( line, step ) { for ( let i = 1; i < line.length; i ++ ) { const [ ax, ay ] = line[ i - 1 ], dx = line[ i ][ 0 ] - ax, dy = line[ i ][ 1 ] - ay, long = Math.hypot( dx, dy ), n = Math.max( 1, Math.round( long / step ) ); if ( long > 0.1 ) for ( let k = 0; k < n; k ++ ) yield [ ax + dx * ( k + 0.5 ) / n, ay + dy * ( k + 0.5 ) / n, dx / long, dy / long ]; } };
for ( const [ , line, p ] of await mapped( 'transportation', 'segment', 14, ( p, type ) => type === 2 && p.subtype === 'road' ) ) {

	const limit = /^(footway|path|steps|cycleway|pedestrian|bridleway|service)$/.test( p.class ?? '' ) ? 0 : limitOf( p );
	if ( limit ) for ( const q of along( line, 6 ) ) { const k = key( q[ 0 ], q[ 1 ] ), one = [ ...q, limit ]; if ( cells.has( k ) ) cells.get( k ).push( one ); else cells.set( k, [ one ] ); }

}
const limits = {}, count = {};
let streets = 0;
for ( const [ flat, , kind ] of city.roads ) {

	if ( kind === 'path' || kind === 'service' ) continue;
	streets ++;
	const line = [], votes = {}; for ( let i = 0; i < flat.length; i += 2 ) line.push( [ flat[ i ] / 10, flat[ i + 1 ] / 10 ] );
	let all = 0;
	for ( const [ x, y, ux, uy ] of along( line, 8 ) ) {

		all ++;
		let best = 7, said = 0;
		for ( let a = - 1; a <= 1; a ++ ) for ( let b = - 1; b <= 1; b ++ ) for ( const [ qx, qy, vx, vy, limit ] of cells.get( key( x + a * C, y + b * C ) ) ?? [] ) { const d = Math.hypot( qx - x, qy - y ); if ( d < best && Math.abs( ux * vx + uy * vy ) > 0.9 ) { best = d; said = limit; } }
		if ( said ) votes[ said ] = ( votes[ said ] ?? 0 ) + 1;

	}
	const [ limit, n ] = Object.entries( votes ).sort( ( a, b ) => b[ 1 ] - a[ 1 ] )[ 0 ] ?? [ 0, 0 ];
	if ( ! n || n < all * 0.6 ) continue;
	limits[ flat.slice( 0, 4 ).join() ] = Number( limit );
	count[ limit ] = ( count[ limit ] ?? 0 ) + 1;

}
console.log( `${ id }: ${ streets } streets, ${ Object.keys( limits ).length } with a limit`, JSON.stringify( count ), `${ JSON.stringify( limits ).length } bytes` );
if ( ! process.argv.includes( '--dry' ) ) { city.limits = limits; save(); }
process.exit( 0 );
