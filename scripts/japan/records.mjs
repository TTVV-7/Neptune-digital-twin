// A Japanese city's buildings as Japan's open 3D city records have them (Project PLATEAU), made into what the game reads: how high
// each one is, how high its floors are and what it's used for. (Three in four have no height on the open map.)
//   python3 scripts/japan/fetch-records.py <folder> <code>     the records, a list to a ward (a few minutes, 200 MB kept)
//   node scripts/japan/records.mjs <folder> <city>             drive/public/cities/records/<city>/<x>-<y>.bin, one to a map tile, and
//                                                              src/drive-app/city/looks/<city>-records.js, which tiles there are
// <city>: its part of regions.js (tokyo, osaka, kyoto).
// Licence: Public Data License 1.0, any use with the source named and that it's been worked on (RECORDS_CREDIT in records.js).
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { packRecords } from '../../src/drive-app/city/records.js';
import { heightOf } from '../../src/drive-app/city/place.js';
import { regionAt } from '../../src/drive-app/city/regions.js';
import { inside } from '../new-york/common.mjs';

const RAW = process.argv[ 2 ], CITY = process.argv[ 3 ] ?? 'tokyo', REPO = join( import.meta.dirname, '../..' ), OUT = join( REPO, 'drive/public/cities/records', CITY ), DRY = process.argv.includes( '--dry' );
const MAP = process.env.CITY_MAP ?? 'https://overturemaps-extras-us-west-2.s3.us-west-2.amazonaws.com/tiles/2026-12-16.0/buildings.pmtiles';
const Z = 14, ONLY = process.env.ONLY?.split( ',' );	// (ONLY=x-y,...: these tiles, to try things out)
const USES = { 住宅: 'home', 共同住宅: 'flats', 店舗等併用住宅: 'shop_home', 作業所併用住宅: 'shop_home', 店舗等併用共同住宅: 'shop_flats', 業務施設: 'office', 商業施設: 'shop', 宿泊施設: 'hotel', 文教厚生施設: 'civic', 官公庁施設: 'civic', 運輸倉庫施設: 'works', 工場: 'works', 供給処理施設: 'works', 農林漁業用施設: 'works' };

const tileX = lon => ( lon + 180 ) / 360 * 2 ** Z, tileY = lat => ( 1 - Math.asinh( Math.tan( lat * Math.PI / 180 ) ) / Math.PI ) / 2 * 2 ** Z;
const t0 = Date.now(), say = ( ...what ) => console.log( `${ ( ( Date.now() - t0 ) / 1000 ).toFixed( 0 ) } s`, ...what );
const tiles = new Map(), had = new Set();
let all = 0;
for ( const file of readdirSync( RAW ).filter( f => f.endsWith( '.tsv' ) ) ) for ( const line of readFileSync( join( RAW, file ), 'utf8' ).split( '\n' ) ) {

	const [ id, lon, lat, high, floors, use, made, area, box, most ] = line.split( '\t' );
	// (One on two wards' border is in both their lists.)
	if ( ! most || had.has( id ) || regionAt( + lat, + lon ) !== CITY ) continue;
	had.add( id );
	const x = tileX( + lon ), y = tileY( + lat ), key = `${ Math.floor( x ) }-${ Math.floor( y ) }`, [ wide, deep ] = box.split( 'x' ).map( Number );
	if ( ! tiles.has( key ) ) tiles.set( key, [] );
	tiles.get( key ).push( { x, y, lat: + lat, lon: + lon, highest: + high || 0, most: + most, floors: + floors || 0, use: USES[ use ] ?? null, wood: made === '木造' || made === 'その他', size: + area || wide * deep * 0.7 } );
	all ++;

}

say( all, 'buildings in', tiles.size, 'tiles' );

const require = createRequire( import.meta.url );
const { PMTiles } = await import( require.resolve( 'pmtiles' ).replace( /dist\/.*/, 'dist/esm/index.js' ) );
const { VectorTile } = await import( require.resolve( '@mapbox/vector-tile' ) );
const Pbf = ( await import( require.resolve( 'pbf' ) ) ).default;
const archive = new PMTiles( MAP );
const counts = { matched: 0, unsaid: 0, off: 0, close: 0, missing: 0, mapped: 0, alone: 0 }, uses = {}, off = [], doubted = [];

// A building's height: a house's to its ridge, a bigger one's to most of its roof (its highest point can be a mast, a
// tank or a tree over it). A tower on a wide foot has most of its roof far below its top: what the map says of it, then,
// or its top where its floors go up there. 0 where nothing here can be believed.
function trust( q, said ) {

	const { highest, most, floors, size } = q;
	if ( highest < 2.2 || most < 1.8 ) return 0;
	const body = most > 12 ? most + Math.min( 1.5, ( highest - most ) * 0.25 ) : Math.min( highest, most * 1.25 );
	// (Mapped by hand as high as its top is: a well-known tower, better left as it is.)
	if ( said > 40 && Math.abs( said - highest ) < highest * 0.08 ) return 0;
	if ( highest > body * 1.6 && highest > 30 ) return said > highest * 0.7 ? 0 : floors > highest / 6.5 ? highest : said !== null ? 0 : body;
	// (Newer than the survey: the map has a tower where there was a low house or a hole in the ground.)
	if ( said !== null && said > body * 1.5 && said > body + 9 ) return 0;
	if ( floors > 3 && body / floors < 1.9 || body > 30 && size < 60 ) return 0;
	return body;

}

async function one( key ) {

	const [ tx, ty ] = key.split( '-' ).map( Number ), points = tiles.get( key ), data = ( await archive.getZxy( Z, tx, ty ) )?.data;
	const L = data ? new VectorTile( new Pbf( new Uint8Array( data ) ) ).layers.building : null, cells = new Map(), N = 48, seen = new Set();
	for ( let i = 0; i < ( L?.length ?? 0 ); i ++ ) {

		const f = L.feature( i ), p = f.properties;
		if ( p.is_underground ) continue;
		seen.add( p.id );
		for ( const ring of f.loadGeometry() ) {

			const own = ring.map( q => [ q.x / L.extent, q.y / L.extent ] ), xs = own.map( q => q[ 0 ] ), ys = own.map( q => q[ 1 ] );
			for ( let cx = Math.floor( Math.min( ...xs ) * N ); cx <= Math.floor( Math.max( ...xs ) * N ); cx ++ ) for ( let cy = Math.floor( Math.min( ...ys ) * N ); cy <= Math.floor( Math.max( ...ys ) * N ); cy ++ ) {

				const at = cx * 4096 + cy;
				if ( ! cells.has( at ) ) cells.set( at, [] );
				cells.get( at ).push( [ own, p ] );

			}

		}

	}

	const found = ( x, y ) => ( cells.get( Math.floor( x * N ) * 4096 + Math.floor( y * N ) ) ?? [] ).filter( ( [ ring ] ) => inside( ring, x, y ) );
	const records = [], had = new Set();
	// (The biggest of several in one outline speaks for it.)
	for ( const q of points.sort( ( a, b ) => b.size - a.size ) ) {

		const x = q.x - tx, y = q.y - ty, at = found( x, y );
		if ( ! at.length ) { if ( q.size > 25 && q.highest > 2.5 ) counts.missing ++; continue; }
		if ( at.every( ( [ , p ] ) => had.has( p.id ) ) ) continue;
		for ( const [ , p ] of at ) had.add( p.id );
		counts.matched ++;
		const p = at[ 0 ][ 1 ], said = heightOf( p ), high = p.has_parts ? 0 : trust( q, said );
		if ( ! high && q.highest && ! p.has_parts ) doubted.push( [ q.highest, q.most, said && Math.round( said ), q.floors, Math.round( q.size ), q.lat, q.lon ] );
		if ( high ) { counts[ said === null ? 'unsaid' : Math.abs( said - high ) > Math.max( 2, high * 0.2 ) ? 'off' : 'close' ] ++; if ( said !== null ) off.push( [ Math.round( high ), Math.round( said ), q.lat, q.lon, p.names ?? '' ] ); }
		// (A floor's height: its walls to its roof's edge, less what's on top of it.)
		const floor = q.floors > 1 && high ? ( f => f < 2.3 || f > 6 ? 0 : Math.max( 2.6, Math.min( 4.6, f ) ) )( ( high - 0.6 ) / q.floors ) : 0;
		if ( q.use ) uses[ q.use ] = ( uses[ q.use ] ?? 0 ) + 1;
		if ( high || q.use ) records.push( { x, y, height: high, floor, use: q.use } );

	}

	counts.mapped += seen.size;
	counts.alone += [ ...seen ].filter( id => ! had.has( id ) ).length;
	return { key, records };

}

const made = [], queue = [ ...tiles.keys() ].filter( k => ! ONLY || ONLY.includes( k ) ).sort();
await Promise.all( Array.from( { length: 8 }, async () => { while ( queue.length ) made.push( await one( queue.shift() ) ); } ) );
say( JSON.stringify( counts ), JSON.stringify( uses ) );
console.log( 'most off:', off.sort( ( a, b ) => Math.abs( b[ 0 ] - b[ 1 ] ) - Math.abs( a[ 0 ] - a[ 1 ] ) ).slice( 0, 30 ).map( t => t.join( ' ' ) ).join( ' | ' ) );
console.log( 'not believed:', doubted.length, doubted.sort( ( a, b ) => b[ 0 ] - a[ 0 ] ).slice( 0, 25 ).map( t => t.join( ' ' ) ).join( ' | ' ) );
if ( DRY ) process.exit();

rmSync( OUT, { recursive: true, force: true } );
mkdirSync( OUT, { recursive: true } );
let bytes = 0;
const rowsOf = {};
for ( const { key, records } of made.sort( ( a, b ) => a.key < b.key ? - 1 : 1 ) ) if ( records.length ) {

	const file = packRecords( records ), [ x, y ] = key.split( '-' );
	writeFileSync( join( OUT, `${ key }.bin` ), file );
	bytes += file.length;
	( rowsOf[ x ] ??= [] ).push( + y );

}

writeFileSync( join( REPO, `src/drive-app/city/looks/${ CITY }-records.js` ), `// Made by scripts/japan/records.mjs: the map tiles (zoom ${ Z }: column, its rows) there's a file of the city's records for, cities/records/${ CITY }/<column>-<row>.bin (records.js).\nexport default ${ JSON.stringify( rowsOf ) };\n` );
say( Math.round( bytes / 1024 ), 'KB in', made.length, 'files' );
