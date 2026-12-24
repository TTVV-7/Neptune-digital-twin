// The listed Vancouver (/city/?city=vancouver) as its buildings really are: what place.js makes of the same ground, with
// the city's records, its lidar and the photos, put in place of make-city.py's, make-more-buildings.py's and make-infill.py's.
//   . ~/.cache/vancouver/env.sh; node scripts/vancouver/listed.mjs [--dry]
// Rewrites drive/public/cities/vancouver.json, .more.json, .infill.json and the pools in .features.json. A building place.js has and the city's files
// haven't is left out (they had it moved off a street, or cut for a passage); one they have and place.js hasn't stays, in its
// neighbourhood's look. Can be run again on what it wrote.
import { readFileSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import sharp from 'sharp';
import { keepFetches } from '../new-york/common.mjs';
import { compileLooks } from '../make-looks.mjs';
import { LOOKS_CREDIT, matchLooks, realLooks } from '../../src/drive-app/city/real-looks.js';
import { lookOf } from '../../src/drive-app/city/regions.js';
import { GLASSES } from '../../src/drive-app/city/walls-names.js';
import { site } from '../site-files.mjs';

const DRY = process.argv.includes( '--dry' ), REGION = 'vancouver', R = 6371008.8, RAD = Math.PI / 180;
const file = name => new URL( `../../drive/public/cities/${ name }`, import.meta.url );
const read = name => JSON.parse( readFileSync( file( name ) ) );
const city = read( 'vancouver.json' ), more = read( 'vancouver.more.json' ), infill = read( 'vancouver.infill.json' );
const [ lat, lon ] = city.origin, half = Math.ceil( Math.max( ...city.size ) / 2 );

keepFetches();
const { buildPlace } = await import( '../../src/drive-app/city/place.js' );
const elevation = async url => { const { data, info } = await sharp( Buffer.from( await ( await fetch( url ) ).arrayBuffer() ) ).ensureAlpha().raw().toBuffer( { resolveWithObject: true } ); return { width: info.width, height: info.height, data, bytes: 0 }; };
const looks = await compileLooks();
const { city: made } = await buildPlace( { lat, lon, half, name: 'Vancouver', decodeElevation: elevation, site, looks } );
console.log( `place.js: ${ made.buildings.length } buildings, ${ made.styles.length } styles (${ made.region })` );

// Buildings by 40 m squares, and spots spread over one.
const C = 400;
const boundsOf = ring => { let x0 = Infinity, y0 = Infinity, x1 = - Infinity, y1 = - Infinity; for ( let i = 0; i < ring.length; i += 2 ) { x0 = Math.min( x0, ring[ i ] ); x1 = Math.max( x1, ring[ i ] ); y0 = Math.min( y0, ring[ i + 1 ] ); y1 = Math.max( y1, ring[ i + 1 ] ); } return [ x0, y0, x1, y1 ]; };
const inside = ( ring, x, y ) => { let hit = false; for ( let i = 0, j = ring.length - 2; i < ring.length; j = i, i += 2 ) if ( ( ring[ i + 1 ] > y ) !== ( ring[ j + 1 ] > y ) && x < ( ring[ j ] - ring[ i ] ) * ( y - ring[ i + 1 ] ) / ( ring[ j + 1 ] - ring[ i + 1 ] ) + ring[ i ] ) hit = ! hit; return hit; };
const areaOf = ring => { let a = 0; for ( let i = 0, j = ring.length - 2; i < ring.length; j = i, i += 2 ) a += ring[ j ] * ring[ i + 1 ] - ring[ i ] * ring[ j + 1 ]; return Math.abs( a ) / 200; };
function index( list ) {

	const cells = new Map();
	for ( const b of list ) {

		const [ x0, y0, x1, y1 ] = boundsOf( b[ 0 ] );
		for ( let x = Math.floor( x0 / C ); x <= Math.floor( x1 / C ); x ++ ) for ( let y = Math.floor( y0 / C ); y <= Math.floor( y1 / C ); y ++ ) {

			const key = x * 65536 + y;
			if ( ! cells.has( key ) ) cells.set( key, [] );
			cells.get( key ).push( b );

		}

	}

	return ( x, y ) => ( cells.get( Math.floor( x / C ) * 65536 + Math.floor( y / C ) ) ?? [] ).some( b => inside( b[ 0 ], x, y ) );

}

const spots = ring => {

	const [ x0, y0, x1, y1 ] = boundsOf( ring ), out = [];
	for ( let i = 0; i < 9; i ++ ) for ( let j = 0; j < 9; j ++ ) { const x = x0 + ( i + 0.5 ) / 9 * ( x1 - x0 ), y = y0 + ( j + 0.5 ) / 9 * ( y1 - y0 ); if ( inside( ring, x, y ) ) out.push( [ x, y ] ); }
	return out.length ? out : [ [ ring[ 0 ], ring[ 1 ] ] ];

};
const covered = ( ring, has ) => { const s = spots( ring ); return s.filter( ( [ x, y ] ) => has( x, y ) ).length / s.length; };

const listed = [ ...city.buildings, ...more, ...infill ], there = index( listed );
const [ halfW, halfH ] = city.size.map( v => v * 5 );
const standing = made.buildings.filter( b => Math.abs( b[ 0 ][ 0 ] ) < halfW && Math.abs( b[ 0 ][ 1 ] ) < halfH && ( b[ 7 ]?.n || covered( b[ 0 ], there ) >= 0.5 ) );

// One that would stand in a street the city's files leave open is left out too (they had moved or cut theirs), and theirs
// put back; not one with its own shape, which may reach a metre or two into a lane.
const low = index( listed.filter( b => b[ 1 ] < 42 ) ), streets = [];
for ( const [ line, , kind, heights ] of city.roads ) if ( kind !== 'path' && ! Array.isArray( heights ) ) for ( let i = 0; i + 3 < line.length; i += 2 ) {

	const long = Math.hypot( line[ i + 2 ] - line[ i ], line[ i + 3 ] - line[ i + 1 ] ), n = Math.max( 1, Math.round( long / 30 ) );
	for ( let k = 0; k < n; k ++ ) {

		const t = ( k + 0.5 ) / n, x = line[ i ] + t * ( line[ i + 2 ] - line[ i ] ), y = line[ i + 1 ] + t * ( line[ i + 3 ] - line[ i + 1 ] );
		if ( ! low( x, y ) ) streets.push( [ x, y ] );

	}

}

const spotsBy = new Map();
for ( const at of streets ) { const key = Math.floor( at[ 0 ] / C ) * 65536 + Math.floor( at[ 1 ] / C ); if ( ! spotsBy.has( key ) ) spotsBy.set( key, [] ); spotsBy.get( key ).push( at ); }
const inStreet = ring => {

	const [ x0, y0, x1, y1 ] = boundsOf( ring );
	for ( let x = Math.floor( x0 / C ); x <= Math.floor( x1 / C ); x ++ ) for ( let y = Math.floor( y0 / C ); y <= Math.floor( y1 / C ); y ++ ) if ( ( spotsBy.get( x * 65536 + y ) ?? [] ).some( at => inside( ring, ...at ) ) ) return true;
	return false;

};
const kept = standing.filter( b => b[ 7 ]?.n || b[ 1 ] >= 42 || ! inStreet( b[ 0 ] ) );
console.log( `${ standing.length - kept.length } left out of streets` );
const ours = index( kept.filter( b => b[ 1 ] < 30 ) ), any = index( kept );

// What's left of the city's own files, in its neighbourhood's look.
const styles = made.styles.slice(), styleIndex = name => { let i = styles.indexOf( name ); if ( i < 0 ) i = styles.push( name ) - 1; return i; };
const cos = Math.cos( lat * RAD ), project = ( la, lo ) => [ ( lo - lon ) * RAD * R * cos, ( la - lat ) * RAD * R ];
const known = matchLooks( await realLooks( REGION, { south: lat - 0.05, north: lat + 0.05, west: lon - 0.08, east: lon + 0.08 }, looks, site ), () => [], project );
const hash = ( x, y ) => { let h = Math.imul( Math.round( x ), 374761393 ) ^ Math.imul( Math.round( y ), 668265263 ); h = Math.imul( h ^ h >>> 13, 1274126177 ); return ( h ^ h >>> 16 ) >>> 0; };
const old = city.styles;
const dressed = ( [ ring, base, top, colour, style, roof, front = - 1, own ] ) => {

	const name = old[ style ], home = /^house_/.test( name ), h = hash( ring[ 0 ], ring[ 1 ] );
	if ( city.region ) return [ ring, base, top, colour, styleIndex( name ), roof, front, ...own ? [ own ] : [] ];
	const look = lookOf( REGION, { local: known.hoodAt( ring[ 0 ] / 10, ring[ 1 ] / 10 ), made: name, kind: home ? 'house' : /apartments|balcony/.test( name ) ? 'apartments' : '', subtype: /glass|office/.test( name ) ? 'commercial' : '', material: null, top: top / 10, area: areaOf( ring ), h } );
	const own_ = look.sheen ? { g: Object.keys( GLASSES ).indexOf( look.sheen ) + 1 } : null;
	return [ ring, base, top, look.colour ?? colour, styleIndex( look.style ), roof, front, ...own_ ? [ own_ ] : [] ];

};
const left = list => list.filter( b => covered( b[ 0 ], b[ 1 ] < 30 ? ours : any ) < 0.35 ).map( dressed );
const rest = left( city.buildings ), more_ = left( more ), infill_ = left( infill );
for ( const b of [ ...kept, ...rest, ...more_, ...infill_ ] ) if ( b.length === 7 && b[ 6 ] < 0 ) b.length = 6;
const here = made.buildings.filter( b => Math.abs( b[ 0 ][ 0 ] ) < halfW && Math.abs( b[ 0 ][ 1 ] ) < halfH ).length;
console.log( `kept ${ kept.length } of ${ here } of place.js's, ${ rest.length } of ${ city.buildings.length } of the city's, ${ more_.length } of ${ more.length } more, ${ infill_.length } of ${ infill.length } infill` );
const count = {};
for ( const b of [ ...kept, ...rest, ...more_, ...infill_ ] ) count[ styles[ b[ 4 ] ] ] = ( count[ styles[ b[ 4 ] ] ] ?? 0 ) + 1;
console.log( `${ styles.length } styles: ${ Object.entries( count ).sort( ( a, b ) => b[ 1 ] - a[ 1 ] ).map( e => e.join( ' ' ) ).join( ', ' ) }` );
const credit = LOOKS_CREDIT[ REGION ];
const out = { ...city, region: REGION, credit: city.credit.replace( / · Buildings: contains .*$/, '' ) + credit, styles, buildings: [ ...kept, ...rest ] };
// (The pools the city's features haven't, make-features.py having left out the biggest, Kitsilano's of 137 m.)
const features = read( 'vancouver.features.json' ), middle = ring => { const n = ring.length / 2; let x = 0, y = 0; for ( let i = 0; i < ring.length; i += 2 ) { x += ring[ i ] / n; y += ring[ i + 1 ] / n; } return [ x, y ]; };
const had = features.pools.map( middle ), fresh = made.pools.filter( ring => { const [ x, y ] = middle( ring ); return Math.abs( x ) < halfW - 200 && Math.abs( y ) < halfH - 200 && ! had.some( ( [ px, py ] ) => Math.hypot( px - x, py - y ) < 150 ); } );
features.pools.push( ...fresh );
console.log( `${ fresh.length } more pools` );
for ( const [ name, data ] of [ [ 'vancouver.features.json', features ], [ 'vancouver.json', out ], [ 'vancouver.more.json', more_ ], [ 'vancouver.infill.json', infill_ ] ] ) {

	const text = JSON.stringify( data );
	console.log( name, `${ Math.round( text.length / 1024 ) } KB, ${ Math.round( gzipSync( text ).length / 1024 ) } KB packed (was ${ Math.round( gzipSync( readFileSync( file( name ) ) ).length / 1024 ) })` );
	if ( ! DRY ) writeFileSync( file( name ), text );

}
