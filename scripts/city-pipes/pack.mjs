// Packs the real pipes under Vancouver and Surrey for City Drive's look under the street
// (src/drive-app/city/pipes.js), from World Drive Build's own maps of them (docs/surrey.md and
// docs/vancouver.md, PR 277: the cities' open data, put together there with the lidar's ground):
//
//   node scripts/city-pipes/pack.mjs <a folder with that branch's drive/public and src/vancouver>
//
// ( git archive origin/claude/nifty-clarke-wot5na drive/public/surrey drive/public/vancouver src/vancouver | tar x -C <folder> )
//
// Out: drive/public/cities/pipes/<city>/<i>_<j>.gz, one for each 500 m square of the city's, and
// index.json. What's left out is the pipes to each house and tunnels (tunnels.js has those). How deep a pipe
// is replaces how high: the game's ground isn't quite the lidar's, so a pipe's hung from the ground
// over it. The file: pipes-data.js's readPipes.
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { gunzipSync, gzipSync } from 'node:zlib';
import { KINDS } from '../../src/drive-app/city/pipes-data.js';

const from = resolve( process.argv[ 2 ] ), out = resolve( 'drive/public/cities/pipes' );
const { MAPS, TILE } = await import( pathToFileURL( join( from, 'src/vancouver/frame.js' ) ) );
const { groundOf, unpack } = await import( pathToFileURL( join( from, 'src/vancouver/tile-data.js' ) ) );
const read = file => { const b = gunzipSync( readFileSync( file ) ); return unpack( b.buffer.slice( b.byteOffset, b.byteOffset + b.byteLength ) ); };
const kind = Object.fromEntries( KINDS.map( ( k, i ) => [ k.id, i ] ) );
const SEWER = { Storm: 'storm', Culvert: 'storm', 'Storm force main': 'storm', 'Perforated drain': 'storm', 'Foundation drain': 'storm', 'Flood box': 'storm', 'Sea dam': 'storm', 'Irrigation line': 'storm', Combined: 'combined' };
// A level that's known is told this often along a pipe (m): the ground goes up and down over it.
const RUN = 30;
// The materials' names, as people say them.
const MATERIAL = [ [ /cast iron|^ci$|^cicl$/i, 'cast iron' ], [ /ductile|^di/i, 'ductile iron' ], [ /pvc|polyvinyl/i, 'plastic' ], [ /^(hd|md)?pe|polyeth/i, 'plastic' ], [ /reinforced|^rc/i, 'reinforced concrete' ], [ /asbestos|^ac$/i, 'asbestos cement' ], [ /^conc|concrete/i, 'concrete' ], [ /clay|^vc|^vit/i, 'clay' ], [ /brick|^br/i, 'brick' ], [ /steel|^st/i, 'steel' ], [ /copper|^cu/i, 'copper' ], [ /wood/i, 'wood' ], [ /cured|cipp/i, 'relined' ] ];
const plain = text => MATERIAL.find( ( [ test ] ) => test.test( text ?? '' ) )?.[ 1 ] ?? '';

const index = {};
let all = 0;
for ( const [ city, map ] of Object.entries( MAPS ) ) {

	const folder = join( from, 'drive/public', city ), put = join( out, city );
	if ( existsSync( put ) ) rmSync( put, { recursive: true } );
	mkdirSync( put, { recursive: true } );
	const grounds = new Map();
	const ground = ( x, y ) => {

		const i = Math.floor( x / TILE ), j = Math.floor( y / TILE ), k = `${ i }_${ j }`;
		if ( ! grounds.has( k ) ) grounds.set( k, existsSync( join( folder, `${ k }.gz` ) ) ? groundOf( read( join( folder, `${ k }.gz` ) ) ) : null );
		return grounds.get( k )?.( x - i * TILE, y - j * TILE ) ?? null;

	};
	const squares = [], count = {};
	let bytes = 0;
	for ( const name of readdirSync( folder ).filter( f => f.endsWith( '.u.gz' ) ).sort() ) {

		const [ i, j ] = name.split( '.' )[ 0 ].split( '_' ).map( Number );
		const buried = read( join( folder, name ) ), things = existsSync( join( folder, `${ i }_${ j }.gz` ) ) ? read( join( folder, `${ i }_${ j }.gz` ) ).things ?? {} : {};
		const materials = [ '' ], pipes = [];
		const add = ( id, flat, mm, material, year, by, up = null, down = null ) => {

			const text = plain( material );
			if ( ! materials.includes( text ) ) materials.push( text );
			count[ id ] = ( count[ id ] ?? 0 ) + 1;
			const pipe = [ kind[ id ], Number( mm ) || 0, materials.indexOf( text ), year > 1850 && year < 2030 ? year : 0, by ?? 0 ];
			if ( up === null || down === null ) { pipes.push( [ ...pipe, flat ] ); return; }
			const { line, depths } = hung( flat, i, j, up / 100, down / 100 );
			pipes.push( depths ? [ ...pipe, line, depths ] : [ ...pipe, flat ] );

		};
		const main = id => ( [ flat, mm, material, year, by ] ) => add( id, flat, mm, material, year, by );
		for ( const [ list, id ] of [ [ 'water', 'water' ], [ 'transmission', 'water' ], [ 'fire', 'water' ], [ 'dead-water', 'dead' ] ] ) ( buried[ list ] ?? [] ).forEach( main( id ) );
		const sewer = to => ( [ flat, type, material, mm, year, up, down, by ] ) => add( to( type ), flat, mm, material, year, by, up, down );
		( buried.sewer ?? [] ).forEach( sewer( type => SEWER[ type ] ?? 'sanitary' ) );
		( buried.trunk ?? [] ).forEach( sewer( () => 'trunk' ) );
		( buried[ 'dead-sewer' ] ?? [] ).forEach( sewer( () => 'dead' ) );
		for ( const [ flat, , , by ] of buried.duct ?? [] ) add( 'cable', flat, 0, '', 0, by );
		for ( const [ flat, , by ] of buried.power ?? [] ) add( 'cable', flat, 200, '', 0, typeof by === 'number' ? by : 0 );
		for ( const [ flat, , by ] of buried.pipeline ?? [] ) add( 'pipeline', flat, 0, '', 0, typeof by === 'number' ? by : 0 );
		// A manhole's shaft: [ east, north, 1 storm's, how deep it's said to be (dm) or 0 ].
		const holes = ( things.manhole ?? [] ).map( ( [ x, y, type, , depth ] ) => [ x, y, type === 2 ? 1 : 0, depth > 50 && depth < 2500 ? Math.round( depth / 10 ) : 0 ] );
		if ( ! pipes.length ) continue;
		const file = gzipSync( JSON.stringify( { materials, pipes, holes } ), { level: 9 } );
		writeFileSync( join( put, `${ i }_${ j }.gz` ), file );
		bytes += file.length;
		squares.push( `${ i }_${ j }` );

	}

	index[ city ] = squares;
	all += bytes;
	console.log( city, squares.length, 'squares', ( bytes / 1e6 ).toFixed( 2 ), 'MB', JSON.stringify( count ) );

	// A pipe between two levels, as how deep its floor is (dm) every RUN of it. Null where the ground isn't known
	// or it'd be out of it.
	function hung( flat, i, j, up, down ) {

		const line = [], depths = [], points = [];
		let x = 0, y = 0, long = 0;
		for ( let k = 0; k < flat.length; k += 2 ) {

			const px = x, py = y;
			x += flat[ k ];
			y += flat[ k + 1 ];
			const l = k ? Math.hypot( x - px, y - py ) / 10 : 0, n = Math.max( 1, Math.ceil( l / RUN ) );
			if ( ! k ) points.push( [ x, y, 0 ] );
			else for ( let s = 1; s <= n; s ++ ) points.push( [ Math.round( px + ( x - px ) * s / n ), Math.round( py + ( y - py ) * s / n ), long + l * s / n ] );
			long += l;

		}

		let last = [ 0, 0 ];
		for ( const [ px, py, at ] of points ) {

			const top = ground( i * TILE + px / 10, j * TILE + py / 10 );
			if ( top === null ) return {};
			const deep = top - ( up + ( down - up ) * at / ( long || 1 ) );
			if ( deep > 40 ) return {};
			line.push( px - last[ 0 ], py - last[ 1 ] );
			depths.push( Math.max( 3, Math.round( deep * 10 ) ) );
			last = [ px, py ];

		}

		return { line, depths };

	}

}

writeFileSync( join( out, 'index.json' ), JSON.stringify( index ) );
console.log( ( all / 1e6 ).toFixed( 2 ), 'MB in all' );
