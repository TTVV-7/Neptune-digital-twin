// Touches up library models in Blender, in one step for each item:
//
//   npm run touchup -- <id> [<id> ...] [--compare dir] [--dry] [--blender "--bevel-max 0.01"] [--force]
//
// An item built in code (src/procedural.js) is baked to .glb in headless Chromium
// (bake-procedural.mjs), touched up in headless Blender (blender-touchup.py: merge by distance,
// bevels sized to each part, weighted normals, PBR roughness by material), compressed as
// add-asset.mjs compresses (library-files.mjs: meshopt, WebP), given a thumbnail rendered as the
// sidebar renders built-in items, and listed in public/library/library.json under the same id,
// name, category, keywords and size, marked `baked` with the module it's built in (its builder
// stays, so it can be baked again: run this again for it). library.js then lists the .glb rather
// than building it, and layouts that placed the built item load the .glb (layout.js resolve).
//
// A downloaded model (a Sketchfab one, with a `source`) gets the light pass instead (--light:
// cleanup, normals, untextured materials; its textures and credit kept) and "touched up in
// Blender" added to the changes noted in its credit.
//
// --compare dir writes <dir>/<id>.png: before and after, from the front, the side and three-
// quarters, next to the 1.75 m worker. Look at them: keep what looks better or the same. --dry
// writes only those (and the files in --work), leaving the library alone. --blender passes options
// to blender-touchup.py (they're kept in the entry's `baked` for next time). Items in KEEP_IN_CODE
// are refused (--force to bake one anyway).
//
// Needs Playwright with Chromium, and Blender's Python module: `pip install bpy` (5.3.x wants
// Python 3.13) into a venv, named by BLENDER_PYTHON or found at ~/.venvs/bpy/bin/python.

import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { dequantize, getBounds } from '@gltf-transform/functions';
import sharp from 'sharp';
import { openBakery } from './bake-procedural.mjs';
import { compress, countTriangles, credits, libraryIO, sortCatalog } from './library-files.mjs';
import { ROOT } from './worker-harness.mjs';

// Built in code and staying that way: a row or run whose length is set where it's placed, or
// pieces that share joints in a row, which a fixed model would break.
export const KEEP_IN_CODE = {
	'acoustic-barrier-fence-3': 'a fence run placed as rows of panels sharing their feet (rowLength)',
	'cable-troughing-20m': 'a run of troughs laid out as a route; kept as code with the other runs',
	'trench-drain-10m': 'a channel run laid end to end as a row; kept as code with the other runs',
	// Tried and reverted: the touched-up copy looked worse than the code-built one.
	'waste-segregation-bays-4': 'touched up, its painted bay signs washed out and the block edges showed broken white lines; kept as code',
};

const LIBRARY = join( ROOT, 'public', 'library' );
const CATALOG = join( LIBRARY, 'library.json' );
const CREDITS = join( LIBRARY, 'CREDITS.md' );
const TOUCHED = 'touched up in Blender (normals, materials, cleanup)';

const { values: opts, positionals: ids } = parseArgs( {
	allowPositionals: true,
	options: {
		compare: { type: 'string' },
		dry: { type: 'boolean' },
		force: { type: 'boolean' },
		blender: { type: 'string' },
		work: { type: 'string' },
	},
} );
if ( ! ids.length ) fail( 'Usage: npm run touchup -- <id> [<id> ...] [--compare dir] [--dry] [--blender "<options>"] [--force]' );

const python = process.env.BLENDER_PYTHON ?? [ join( homedir(), '.venvs', 'bpy', 'bin', 'python' ) ].find( existsSync ) ?? 'python3';
const work = resolve( opts.work ?? join( tmpdir(), 'touchup' ) );
mkdirSync( work, { recursive: true } );
if ( opts.compare ) mkdirSync( resolve( opts.compare ), { recursive: true } );

const io = await libraryIO();
let catalog = JSON.parse( readFileSync( CATALOG, 'utf8' ) );
const bakery = await openBakery();
const results = [];
try {

	const built = new Map( ( await bakery.items() ).map( item => [ item.id, item ] ) );
	for ( const id of ids ) {

		try {

			const entry = catalog.find( item => item.id === id );
			if ( built.has( id ) && ( ! entry || entry.baked ) ) results.push( await fromCode( built.get( id ), entry ) );
			else if ( entry?.source ) results.push( await downloaded( entry ) );
			else throw new Error( entry ? 'is neither built in code nor downloaded (own models are touched up where they are drawn)' : 'is not in the library' );

		} catch ( error ) {

			console.error( `${ id }: ${ error.message }` );
			results.push( { id, error: error.message } );

		}

	}

} finally {

	await bakery.close();

}

if ( ! opts.dry ) {

	writeFileSync( CATALOG, JSON.stringify( sortCatalog( catalog ), null, '\t' ) + '\n' );
	writeFileSync( CREDITS, credits( catalog, readFileSync( CREDITS, 'utf8' ) ) );

}

writeFileSync( join( work, 'results.json' ), JSON.stringify( results, null, '\t' ) + '\n' );
const done = results.filter( r => ! r.error );
console.log( `\n${ done.length } touched up${ opts.dry ? ' (dry run: library not changed)' : '' }, ${ results.length - done.length } failed. ` +
	`Download added: ${ Math.round( done.reduce( ( s, r ) => s + r.afterKB - r.beforeKB, 0 ) ) } KB.` );
for ( const r of done ) if ( r.afterKB > 1024 ) console.log( `  ${ r.id } is ${ r.afterKB } KB, over 1 MB.` );
if ( results.length > done.length ) process.exitCode = 1;

// --- an item built in code ---------------------------------------------------------------------

async function fromCode( item, entry ) {

	if ( KEEP_IN_CODE[ item.id ] && ! opts.force ) throw new Error( `stays built in code: ${ KEEP_IN_CODE[ item.id ] } (--force to bake it anyway)` );
	if ( Number( item.rowLength ) > 0 && ! opts.force ) throw new Error( 'shares joints in a row (rowLength): stays built in code (--force to bake it anyway)' );
	const blenderArgs = opts.blender ?? entry?.baked?.blender ?? '';
	const { glb, size } = await bakery.bake( item.id );
	const raw = join( work, `${ item.id }.raw.glb` );
	writeFileSync( raw, glb );
	const touched = blender( item.id, raw, blenderArgs.split( /\s+/ ).filter( Boolean ) );
	const { bytes, triangles } = await compressFile( touched, size );
	const round = v => Math.round( v * 100 ) / 100;
	const result = { id: item.id, kind: 'code', beforeKB: 0, bakedKB: Math.round( glb.length / 1024 ), afterKB: Math.round( bytes.length / 1024 ), triangles };
	writeFileSync( join( work, `${ item.id }.glb` ), bytes );
	if ( opts.compare ) writeFileSync( join( resolve( opts.compare ), `${ item.id }.png` ), await bakery.compare( [ { procedural: item.id }, { glb: bytes, scale: 1, front: '-z' } ], [ 'before: built in code', 'after: baked, touched up in Blender' ] ) );
	report( result );
	if ( opts.dry ) return result;

	writeFileSync( join( LIBRARY, `${ item.id }.glb` ), bytes );
	mkdirSync( join( LIBRARY, 'thumbs' ), { recursive: true } );
	await sharp( await bakery.thumbnail( bytes ) ).webp( { quality: 80 } ).toFile( join( LIBRARY, 'thumbs', `${ item.id }.webp` ) );
	const module = moduleOf( item.id );
	const next = {
		id: item.id,
		name: item.name,
		category: item.category,
		...( item.keywords ? { keywords: item.keywords } : {} ),
		file: `${ item.id }.glb`,
		thumb: `thumbs/${ item.id }.webp`,
		front: '-z',
		scale: 1,
		// As the library measures a built item: its length along its front (z), width (x), height (y).
		dimensions: { length: round( size[ 2 ] ), width: round( size[ 0 ] ), height: round( size[ 1 ] ) },
		triangles,
		sizeKB: result.afterKB,
		own: `Built in code (src/${ module }), baked and touched up in Blender (npm run touchup)`,
		baked: { from: `src/${ module }`, ...( blenderArgs ? { blender: blenderArgs } : {} ) },
	};
	catalog = [ ...catalog.filter( i => i.id !== item.id ), { ...entry, ...next } ];
	return result;

}

// --- a downloaded model: the light pass --------------------------------------------------------

async function downloaded( entry ) {

	const file = join( LIBRARY, entry.file );
	const original = readFileSync( file );
	// Blender reads neither meshopt nor quantised geometry: unpack them first.
	const doc = await io.readBinary( original );
	await doc.transform( dequantize() );
	for ( const ext of doc.getRoot().listExtensionsUsed() ) if ( [ 'EXT_meshopt_compression', 'KHR_mesh_quantization' ].includes( ext.extensionName ) ) ext.dispose();
	const { min, max } = getBounds( doc.getRoot().getDefaultScene() ?? doc.getRoot().listScenes()[ 0 ] );
	const size = [ 0, 1, 2 ].map( i => max[ i ] - min[ i ] );
	const raw = join( work, `${ entry.id }.raw.glb` );
	writeFileSync( raw, await io.writeBinary( doc ) );
	const touched = blender( entry.id, raw, [ '--light', ...( opts.blender ?? '' ).split( /\s+/ ).filter( Boolean ) ] );
	const { bytes, triangles } = await compressFile( touched, size );
	const result = { id: entry.id, kind: 'downloaded', beforeKB: Math.round( original.length / 1024 ), afterKB: Math.round( bytes.length / 1024 ), triangles: [ entry.triangles, triangles ] };
	writeFileSync( join( work, `${ entry.id }.glb` ), bytes );
	if ( opts.compare ) {

		writeFileSync( join( resolve( opts.compare ), `${ entry.id }.png` ), await bakery.compare(
			[ { glb: original, scale: entry.scale, front: entry.front }, { glb: bytes, scale: entry.scale, front: entry.front } ],
			[ 'before: as downloaded', 'after: light pass in Blender' ] ) );

	}

	report( result );
	// Blender's own tangents for a normal map can split many more vertices than the file had: a
	// light pass isn't worth a bigger download.
	if ( result.afterKB > result.beforeKB * 1.05 && ! opts.force ) throw new Error( `came out bigger (${ result.beforeKB } KB -> ${ result.afterKB } KB): kept as downloaded (--force to take it)` );
	if ( opts.dry ) return result;

	writeFileSync( file, bytes );
	const changes = entry.source.changes ?? 'Compressed and rescaled for this project';
	const next = { ...entry, triangles, sizeKB: result.afterKB, source: { ...entry.source, changes: changes.includes( 'Blender' ) ? changes : `${ changes }; ${ TOUCHED }` } };
	catalog = catalog.map( i => i.id === entry.id ? next : i );
	return result;

}

// --- shared ------------------------------------------------------------------------------------

function blender( id, input, args ) {

	const output = join( work, `${ id }.blender.glb` );
	const run = spawnSync( python, [ join( ROOT, 'scripts', 'blender-touchup.py' ), input, output, '--report', join( work, `${ id }.blender.json` ), ...args ], { encoding: 'utf8' } );
	if ( run.status !== 0 ) throw new Error( `Blender failed (${ python }):\n${ ( run.stderr || run.stdout || run.error?.message || '' ).trim().split( '\n' ).slice( - 8 ).join( '\n' ) }` );
	return output;

}

// Compressed as add-asset.mjs does. Its size must still be the item's: Blender's bevels cut in from
// the corners, so the box is unchanged.
async function compressFile( path, size ) {

	const doc = await io.read( path );
	const { min, max } = getBounds( doc.getRoot().getDefaultScene() ?? doc.getRoot().listScenes()[ 0 ] );
	const got = [ 0, 1, 2 ].map( i => max[ i ] - min[ i ] );
	const off = Math.max( ...got.map( ( v, i ) => Math.abs( v - size[ i ] ) / Math.max( size[ i ], 0.05 ) ) );
	if ( off > 0.01 ) throw new Error( `its size changed in Blender: ${ fmt( size ) } before, ${ fmt( got ) } after` );
	await compress( doc );
	return { bytes: Buffer.from( await io.writeBinary( doc ) ), triangles: countTriangles( doc ) };

}

function moduleOf( id ) {

	const pattern = new RegExp( `id: '${ id.replace( /[-]/g, '\\-' ) }'` );
	return readdirSync( join( ROOT, 'src' ) ).filter( f => f.endsWith( '.js' ) ).find( f => pattern.test( readFileSync( join( ROOT, 'src', f ), 'utf8' ) ) ) ?? 'procedural.js';

}

function report( r ) {

	console.log( `${ r.id }: ${ r.beforeKB ? `${ r.beforeKB } KB -> ` : `baked ${ r.bakedKB } KB, ` }${ r.afterKB } KB, ${ [ r.triangles ].flat().join( ' -> ' ) } triangles` );

}

function fmt( v ) {

	return v.map( x => x.toFixed( 3 ) ).join( ' × ' );

}

function fail( message ) {

	console.error( message );
	process.exit( 1 );

}
