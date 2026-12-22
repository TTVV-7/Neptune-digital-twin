// New York's own records of every building, made into what the game reads for the ones no photo here shows: its walls,
// their colour, its roof and its floors' height (kinds.mjs), its height where the open map's is out of date, and the
// buildings the open map hasn't got yet.
//   node scripts/new-york/records.mjs fetch     the records, into <CITY_NEW_YORK>/records (some 250 MB, a few minutes)
//   node scripts/new-york/records.mjs           drive/public/cities/records/new-york/<x>-<y>.bin, one to a map tile, and
//                                               src/drive-app/city/looks/new-york-records.js, which tiles there are
// (NYC Open Data, free for any use by the city's Local Law 11 of 2012, its source named: the Office of Technology and
// Innovation's building footprints, City Planning's PLUTO, the Landmarks Preservation Commission's buildings.)
// Owners' names are in there too: they're not asked for.
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { packRecords } from '../../src/drive-app/city/records.js';
import { heightOf } from '../../src/drive-app/city/place.js';
import { CACHE, R, inside, innerSpot } from './common.mjs';
import hoods from './hoods.mjs';
import { kindOf, hash } from './kinds.mjs';

const RAW = join( CACHE, 'records' ), REPO = join( import.meta.dirname, '../..' ), OUT = join( REPO, 'drive/public/cities/records/new-york' );
const SETS = {
	points: [ 'u9wf-3gbt', 'the_geom,bin,mappluto_bbl,construction_year,feature_code,height_roof,last_status_type', 100000 ],
	pluto: [ '64uk-42ks', 'bbl,bldgclass,yearbuilt,numfloors,unitsres,numbldgs,proxcode', 100000 ],
	lpc: [ 'gpmc-yuvp', 'bin,date_low,mat_prim,build_type', 50000 ],
};
const OUTLINES = '5zhs-2jue';	// (the footprints themselves: only the missing ones' are asked for)
const MAP = process.env.CITY_MAP ?? 'https://overturemaps-extras-us-west-2.s3.us-west-2.amazonaws.com/tiles/2026-12-16.0/buildings.pmtiles';
const Z = 14;

async function ask( id, query, as = 'csv' ) {

	for ( let tries = 1; ; tries ++ ) try {

		const res = await fetch( `https://data.cityofnewyork.us/resource/${ id }.${ as }?${ new URLSearchParams( query ) }`, { signal: AbortSignal.timeout( 180000 ) } );
		if ( ! res.ok ) throw new Error( `${ id }: ${ res.status }` );
		return await res.text();

	} catch ( err ) { if ( tries === 5 ) throw err; await new Promise( done => setTimeout( done, 4000 * tries ) ); }

}

if ( process.argv[ 2 ] === 'fetch' ) {

	await Promise.all( Object.entries( SETS ).map( async ( [ name, [ id, columns, most ] ] ) => {

		rmSync( join( RAW, name ), { recursive: true, force: true } );
		mkdirSync( join( RAW, name ), { recursive: true } );
		for ( let page = 0; ; page ++ ) {

			const text = await ask( id, { $select: columns, $order: ':id', $limit: most, $offset: page * most } );
			writeFileSync( join( RAW, name, `${ String( page ).padStart( 3, '0' ) }.csv` ), text );
			const rows = text.split( '\n' ).length - 2;
			console.log( name, page, rows );
			if ( rows < most * 0.98 ) break;

		}

	} ) );
	process.exit();

}

// A set's rows, as objects.
function* rows( name ) {

	for ( const file of readdirSync( join( RAW, name ) ).filter( f => f.endsWith( '.csv' ) ).sort() ) {

		let head = null;
		for ( const line of readFileSync( join( RAW, name, file ), 'utf8' ).split( /\r?\n(?=")/ ) ) {

			if ( ! line.trim() ) continue;
			const cells = [];
			for ( const [ , quoted, bare ] of line.trim().matchAll( /(?:^|,)(?:"((?:[^"]|"")*)"|([^,]*))/g ) ) cells.push( quoted?.replaceAll( '""', '"' ) ?? bare );
			if ( ! head ) { head = cells; continue; }
			yield Object.fromEntries( head.map( ( key, i ) => [ key, cells[ i ] ?? '' ] ) );

		}

	}

}

const t0 = Date.now(), say = ( ...what ) => console.log( `${ ( ( Date.now() - t0 ) / 1000 ).toFixed( 0 ) } s`, ...what );
const BOROUGHS = { 1: 'MN', 2: 'BX', 3: 'BK', 4: 'QN', 5: 'SI' };
const lots = new Map(), wood = new Map(), landmarks = new Map();
for ( const r of rows( 'pluto' ) ) lots.set( r.bbl.split( '.' )[ 0 ], { cls: r.bldgclass, year: + r.yearbuilt, floors: + r.numfloors, homes: + r.unitsres, many: + r.numbldgs, alone: + r.proxcode } );
for ( const r of rows( 'lpc' ) ) if ( + r.bin % 1000000 ) landmarks.set( r.bin, { year: + r.date_low, said: r.mat_prim, type: r.build_type } );
// How many of a block's two-family houses are of wood, and of the blocks' round it.
for ( const [ bbl, { cls } ] of lots ) if ( cls === 'B1' || cls === 'B2' ) for ( const key of [ bbl.slice( 0, 6 ), bbl.slice( 0, 5 ) ] ) {

	const n = wood.get( key ) ?? [ 0, 0 ];
	n[ cls === 'B2' ? 1 : 0 ] ++;
	wood.set( key, n );

}

const woodNear = bbl => {

	const [ b, w ] = wood.get( bbl.slice( 0, 6 ) ) ?? [ 0, 0 ], [ B, W ] = wood.get( bbl.slice( 0, 5 ) ) ?? [ 1, 0 ];
	return ( w + 4 * W / ( B + W ) ) / ( b + w + 4 );

};

say( lots.size, 'lots,', landmarks.size, 'in the landmark districts' );

// What photos say of each style's walls. (The darkest are a neighbour's shadow.)
const photos = {}, light = c => 0.3 * parseInt( c.slice( 1, 3 ), 16 ) + 0.59 * parseInt( c.slice( 3, 5 ), 16 ) + 0.11 * parseInt( c.slice( 5 ), 16 );
for ( const r of JSON.parse( readFileSync( join( import.meta.dirname, 'looks/seen.json' ) ) ) ) if ( r.style && r.wall && ( light( r.wall ) > 105 || /mies|dark/.test( r.style ) ) ) ( photos[ r.style ] ??= [] ).push( r.wall.toLowerCase() );
for ( const style in photos ) if ( photos[ style ].length < 7 ) delete photos[ style ];
const hoodAt = ( lat, lon ) => hoods.find( h => inside( h.ring, lat, lon ) )?.look.paint ?? null;

const tileX = lon => ( lon + 180 ) / 360 * 2 ** Z, tileY = lat => ( 1 - Math.asinh( Math.tan( lat * Math.PI / 180 ) ) / Math.PI ) / 2 * 2 ** Z;
const tiles = new Map();
let all = 0;
for ( const r of rows( 'points' ) ) {

	// (Whole buildings: not garages, sheds, ones still going up, or skybridges.)
	const at = /^POINT \((\S+) (\S+)\)/.exec( r.the_geom );
	if ( ! at || r.feature_code !== '2100' ) continue;
	const lon = + at[ 1 ], lat = + at[ 2 ], x = tileX( lon ), y = tileY( lat ), key = `${ Math.floor( x ) }-${ Math.floor( y ) }`;
	if ( ! tiles.has( key ) ) tiles.set( key, [] );
	tiles.get( key ).push( { lat, lon, x, y, bin: r.bin, bbl: r.mappluto_bbl, year: + r.construction_year, height: + r.height_roof * 0.3048, standing: r.last_status_type === 'Constructed' || r.last_status_type === 'Alteration' || ! r.last_status_type } );
	all ++;

}

say( all, 'buildings in', tiles.size, 'tiles' );

const require = createRequire( import.meta.url );
const { PMTiles } = await import( require.resolve( 'pmtiles' ).replace( /dist\/.*/, 'dist/esm/index.js' ) );
const { VectorTile } = await import( require.resolve( '@mapbox/vector-tile' ) );
const Pbf = ( await import( require.resolve( 'pbf' ) ) ).default;
const archive = new PMTiles( MAP );
const counts = { matched: 0, dressed: 0, taller: 0, missing: 0 }, by = {}, taller = [], doubted = [];

// Each building with its lot, its landmark district and its neighbours put together, as kindOf wants it.
function lookFor( q ) {

	const lot = lots.get( q.bbl ), landmark = landmarks.get( q.bin );
	if ( ! lot ) return null;
	const year = landmark?.year > 1600 ? landmark.year : q.year || lot.year, height = q.height;
	// (A lot's floors are its tallest building's: another on it has as many as its height makes them.)
	const floors = lot.many < 2 || ! lot.floors || Math.abs( height / lot.floors - 3.3 ) < 0.9 ? lot.floors : 0;
	const b = { bin: q.bin, lot: q.bbl, run: `${ q.bbl.slice( 0, 6 ) }:${ year }:${ lot.cls }:${ Math.floor( + q.bbl.slice( 6 ) / 14 ) }`, borough: BOROUGHS[ q.bbl[ 0 ] ], cls: lot.cls, year, floors, height, alone: lot.alone, many: lot.many, homes: lot.homes, wood: woodNear( q.bbl ), said: landmark?.said, type: landmark?.type };
	return kindOf( b, { photos, local: hoodAt( q.lat, q.lon ) } );

}

// Whether a building's height can be right: it goes with its lot's floors, or the building's newer than what's said of its
// lot. (A few are a crane's, or a slip of the pen.)
function likely( q ) {

	const floors = lots.get( q.bbl )?.floors, each = floors ? q.height / floors : 0;
	return each > 2.2 && each < ( floors > 3 ? 6.5 : 13 ) || ! floors && q.height < 25 || q.year >= 2005 && ! ( floors < 4 );

}

async function one( key ) {

	const [ tx, ty ] = key.split( '-' ).map( Number ), points = tiles.get( key ), data = ( await archive.getZxy( Z, tx, ty ) )?.data;
	const L = data ? new VectorTile( new Pbf( new Uint8Array( data ) ) ).layers.building : null, cells = new Map(), N = 48;
	for ( let i = 0; i < ( L?.length ?? 0 ); i ++ ) {

		const f = L.feature( i ), p = f.properties;
		if ( p.is_underground ) continue;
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
	const records = [], missing = [], had = new Set();
	// (The biggest of several in one outline speaks for it.)
	for ( const q of points.sort( ( a, b ) => b.height - a.height ) ) {

		const x = q.x - tx, y = q.y - ty, at = found( x, y );
		if ( ! at.length ) { if ( q.standing && q.height > 2.5 && likely( q ) ) missing.push( { ...q, found } ); continue; }
		counts.matched ++;
		if ( at.every( ( [ , p ] ) => had.has( p.id ) ) ) continue;
		for ( const [ , p ] of at ) had.add( p.id );
		const look = lookFor( q ), p = at[ 0 ][ 1 ], said = heightOf( p );
		// (Its height, where the map's was measured before it was there, or it has none.)
		const height = ! p.has_parts && q.height > 3 && ( said === null || q.height > said * 1.5 && q.height > said + 6 ) && likely( q ) ? q.height : 0;
		if ( ! height && ! p.has_parts && said !== null && q.height > said * 1.5 && q.height > said + 6 ) doubted.push( [ Math.round( q.height ), Math.round( said ), lots.get( q.bbl )?.floors, q.year, q.lat, q.lon ] );
		if ( ! look && ! height ) continue;
		if ( height && said !== null ) { counts.taller ++; taller.push( [ Math.round( q.height ), Math.round( said ), q.year, q.lat, q.lon ] ); }
		if ( look ) { counts.dressed ++; by[ look.style ] = ( by[ look.style ] ?? 0 ) + 1; }
		records.push( { x, y, height, ...look } );

	}

	return { key, records, missing };

}

const made = [], queue = [ ...tiles.keys() ].sort();
await Promise.all( Array.from( { length: 8 }, async () => { while ( queue.length ) made.push( await one( queue.shift() ) ); } ) );
say( counts.matched, 'on the map,', counts.dressed, 'with a look,', counts.taller, 'taller than mapped' );

// The ones the map hasn't got: their outlines, unless they'd stand on something it has.
const lost = made.flatMap( m => m.missing ), shapes = new Map();
for ( let i = 0; i < lost.length; i += 150 ) {

	const file = join( RAW, 'outlines', `${ hash( lost.slice( i, i + 150 ).map( q => q.bin ).join() ) }.json` );
	if ( ! existsSync( file ) ) { mkdirSync( join( file, '..' ), { recursive: true } ); writeFileSync( file, await ask( OUTLINES, { $select: 'bin,the_geom', $where: `bin in(${ lost.slice( i, i + 150 ).map( q => `'${ q.bin }'` ).join() })`, $limit: 1000 }, 'json' ) ); }
	for ( const { bin, the_geom } of JSON.parse( readFileSync( file ) ) ) if ( the_geom ) shapes.set( bin, the_geom.coordinates.map( p => p[ 0 ] ).sort( ( a, b ) => b.length - a.length )[ 0 ] );

}

for ( const { key, records, missing } of made ) {

	const [ tx, ty ] = key.split( '-' ).map( Number );
	for ( const q of missing ) {

		const ring = shapes.get( q.bin )?.slice( 0, - 1 ).map( ( [ lon, lat ] ) => [ tileX( lon ) - tx, tileY( lat ) - ty ] );
		if ( ! ring || ring.length > 60 ) continue;
		const xs = ring.map( p => p[ 0 ] ), ys = ring.map( p => p[ 1 ] ), x0 = Math.min( ...xs ), x1 = Math.max( ...xs ), y0 = Math.min( ...ys ), y1 = Math.max( ...ys );
		let on = 0, over = 0;
		for ( let i = 0; i < 9; i ++ ) for ( let j = 0; j < 9; j ++ ) { const x = x0 + ( x1 - x0 ) * ( i + 0.5 ) / 9, y = y0 + ( y1 - y0 ) * ( j + 0.5 ) / 9; if ( inside( ring, x, y ) ) { on ++; if ( q.found( x, y ).length ) over ++; } }
		if ( on < 8 || over / on > 0.04 ) continue;
		const [ x, y ] = innerSpot( ring );
		records.push( { x, y, height: q.height, ring, ...lookFor( q ) } );
		counts.missing ++;

	}

}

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

writeFileSync( join( REPO, 'src/drive-app/city/looks/new-york-records.js' ), `// Made by scripts/new-york/records.mjs: the map tiles (zoom ${ Z }: column, its rows) there's a file of the city's records for, cities/records/new-york/<column>-<row>.bin (records.js).\nexport default ${ JSON.stringify( rowsOf ) };\n` );
say( counts.missing, 'the map has not got,', Math.round( bytes / 1024 ), 'KB in', made.length, 'files' );
console.log( Object.entries( by ).sort( ( a, b ) => b[ 1 ] - a[ 1 ] ).map( ( [ k, v ] ) => `${ k } ${ v }` ).join( ', ' ) );
console.log( 'taller, not believed:', doubted.sort( ( a, b ) => b[ 0 ] - a[ 0 ] ).slice( 0, 25 ).map( t => t.join( ' ' ) ).join( ' | ' ) );
console.log( 'taller, the most:', taller.sort( ( a, b ) => b[ 0 ] - b[ 1 ] - a[ 0 ] + a[ 1 ] ).slice( 0, 25 ).map( t => t.join( ' ' ) ).join( ' | ' ) );
