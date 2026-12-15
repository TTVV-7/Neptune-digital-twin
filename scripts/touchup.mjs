// Touches up library models in Blender, in one step for each item:
//
//   npm run touchup -- <id> [<id> ...] [--compare dir] [--dry] [--blender "--bevel-max 0.01"] [--force]
//
// or, for an item modelled in Blender itself (scripts/blender/library/<id>.py):
//
//   npm run blender-model -- <id> [<id> ...] [--compare dir] [--dry]
//
// --model (what blender-model runs) runs each item's script in Blender's Python module: it builds
// the model on scripts/blender/lib.py in the game's frame (metres, y up, front -z, on y = 0),
// bakes its AO and writes <work>/model/<id>.glb and <id>.json, its ITEM block (id, name, category,
// keywords, size). That's compressed as below (finer normals), checked against ITEM's size, given a
// thumbnail and listed in library.json under ITEM's name, category and keywords (those it leaves out
// are kept from the item's entry, or from its builder in code), with `blender` naming its script
// and no `baked`. An item whose entry has `blender` is always remodelled from its script.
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
// Nothing is written into public/library until every item is done (it's staged in <work>/stage):
// the dev server the bakery renders with reloads its page when a file there changes.
//
// Needs Playwright with Chromium, and Blender's Python module: `pip install bpy` (5.3.x wants
// Python 3.13) into a venv, named by BLENDER_PYTHON or found at ~/.venvs/bpy/bin/python.

import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { dirname, join, relative, resolve } from 'node:path';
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
		model: { type: 'boolean' },
		blender: { type: 'string' },
		work: { type: 'string' },
	},
} );
if ( ! ids.length ) fail( opts.model ? 'Usage: npm run blender-model -- <id> [<id> ...] [--compare dir] [--dry]' : 'Usage: npm run touchup -- <id> [<id> ...] [--compare dir] [--dry] [--blender "<options>"] [--force]' );

const python = process.env.BLENDER_PYTHON ?? [ join( homedir(), '.venvs', 'bpy', 'bin', 'python' ) ].find( existsSync ) ?? 'python3';
const work = resolve( opts.work ?? join( tmpdir(), 'touchup' ) );
mkdirSync( work, { recursive: true } );
// What's for public/library, by its path there; copied in once the bakery (and its dev server) is shut.
const stage = join( work, 'stage' );
rmSync( stage, { recursive: true, force: true } );
const staged = [];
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
			if ( opts.model || entry?.blender ) results.push( await modelled( id, entry, built.get( id ) ) );
			else if ( built.has( id ) && ( ! entry || entry.baked ) ) results.push( await fromCode( built.get( id ), entry ) );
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

	for ( const path of staged ) {

		mkdirSync( dirname( join( LIBRARY, path ) ), { recursive: true } );
		copyFileSync( join( stage, path ), join( LIBRARY, path ) );

	}

	writeFileSync( CATALOG, JSON.stringify( sortCatalog( catalog ), null, '\t' ) + '\n' );
	writeFileSync( CREDITS, credits( catalog, readFileSync( CREDITS, 'utf8' ) ) );

}

writeFileSync( join( work, 'results.json' ), JSON.stringify( results, null, '\t' ) + '\n' );
const done = results.filter( r => ! r.error );
console.log( `\n${ done.length } ${ opts.model ? 'modelled' : 'touched up' }${ opts.dry ? ' (dry run: library not changed)' : '' }, ${ results.length - done.length } failed. ` +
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

	await publish( item.id, bytes );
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

	put( entry.file, bytes );
	const changes = entry.source.changes ?? 'Compressed and rescaled for this project';
	const next = { ...entry, triangles, sizeKB: result.afterKB, source: { ...entry.source, changes: changes.includes( 'Blender' ) ? changes : `${ changes }; ${ TOUCHED }` } };
	catalog = catalog.map( i => i.id === entry.id ? next : i );
	return result;

}

// --- an item modelled in Blender: scripts/blender/library/<id>.py --------------------------------

async function modelled( id, entry, built ) {

	const script = join( ROOT, 'scripts', 'blender', 'library', `${ id }.py` );
	if ( ! existsSync( script ) ) throw new Error( `has no Blender script: write ${ relative( ROOT, script ) } (see docs/build.md, "Modelling library items in Blender")` );
	const out = join( work, 'model' );
	mkdirSync( out, { recursive: true } );
	for ( const ext of [ 'glb', 'json' ] ) rmSync( join( out, `${ id }.${ ext }` ), { force: true } );
	const run = spawnSync( python, [ script, out ], { encoding: 'utf8', maxBuffer: 64 << 20 } );
	if ( run.status !== 0 || ! existsSync( join( out, `${ id }.glb` ) ) ) throw new Error( `its script failed (${ python }):\n${ ( run.stderr || run.stdout || run.error?.message || '' ).trim().split( '\n' ).slice( - 12 ).join( '\n' ) }` );
	const item = JSON.parse( readFileSync( join( out, `${ id }.json` ), 'utf8' ) );
	if ( item.id !== id ) throw new Error( `its script's ITEM says id '${ item.id }'` );
	// ITEM's name, category and keywords; what it leaves out kept from the entry, or the builder.
	const meta = key => item[ key ] ?? entry?.[ key ] ?? built?.[ key ];
	if ( ! meta( 'name' ) || ! meta( 'category' ) ) throw new Error( 'needs a name and a category: give them in its ITEM block' );
	const known = new Set( catalog.map( i => i.category ) );
	if ( ! known.has( meta( 'category' ) ) ) console.warn( `${ id }: category '${ meta( 'category' ) }' is new to the library (check its spelling)` );

	const { bytes, triangles, size, min } = await compressFile( join( out, `${ id }.glb` ), null, { modelled: true } );
	// As the item says it is (ITEM.size: x across, y up, z along its front, in metres), standing on y = 0.
	if ( item.size ) {

		const off = Math.max( ...size.map( ( v, i ) => Math.abs( v - item.size[ i ] ) / Math.max( item.size[ i ], 0.05 ) ) );
		if ( off > 0.03 ) throw new Error( `is ${ fmt( size ) } m, not the ${ fmt( item.size ) } its ITEM says (x, y, z)` );

	}

	if ( Math.abs( min[ 1 ] ) > 0.01 ) throw new Error( `doesn't stand on y = 0 (its bottom is at ${ min[ 1 ].toFixed( 3 ) })` );
	const result = { id, kind: 'blender', beforeKB: entry?.sizeKB ?? 0, afterKB: Math.round( bytes.length / 1024 ), triangles: [ entry?.triangles, triangles ].filter( Boolean ) };
	writeFileSync( join( work, `${ id }.glb` ), bytes );
	if ( opts.compare ) {

		const before = entry?.file && existsSync( join( LIBRARY, entry.file ) ) ? [ { glb: readFileSync( join( LIBRARY, entry.file ) ), scale: entry.scale ?? 1, front: entry.front ?? '-z' }, entry.baked ? 'before: built in code, baked' : 'before: the library\'s copy' ]
			: built ? [ { procedural: id }, 'before: built in code' ] : null;
		const versions = [ ...( before ? [ before[ 0 ] ] : [] ), { glb: bytes, scale: 1, front: '-z' } ];
		writeFileSync( join( resolve( opts.compare ), `${ id }.png` ), await bakery.compare( versions, [ ...( before ? [ before[ 1 ] ] : [] ), 'after: modelled in Blender' ] ) );

	}

	report( result );
	if ( result.afterKB > 400 ) console.warn( `${ id }: ${ result.afterKB } KB is over the 400 KB a library model should keep to` );
	if ( opts.dry ) return result;

	await publish( id, bytes );
	const round = v => Math.round( v * 100 ) / 100;
	const next = {
		...entry,
		id,
		name: meta( 'name' ),
		category: meta( 'category' ),
		...( meta( 'keywords' ) ? { keywords: meta( 'keywords' ) } : {} ),
		file: `${ id }.glb`,
		thumb: `thumbs/${ id }.webp`,
		front: '-z',
		scale: 1,
		dimensions: { length: round( size[ 2 ] ), width: round( size[ 0 ] ), height: round( size[ 1 ] ) },
		triangles,
		sizeKB: result.afterKB,
		own: `Modelled in Blender (scripts/blender/library/${ id }.py, npm run blender-model)`,
		blender: `scripts/blender/library/${ id }.py`,
	};
	delete next.baked;
	delete next.source;
	catalog = [ ...catalog.filter( i => i.id !== id ), next ];
	return result;

}

// --- shared ------------------------------------------------------------------------------------

// A file for public/library (its path there), staged until the run is done.
function put( path, bytes ) {

	mkdirSync( dirname( join( stage, path ) ), { recursive: true } );
	writeFileSync( join( stage, path ), bytes );
	staged.push( path );

}

// The model and its thumbnail, drawn as the sidebar draws built-in items.
async function publish( id, bytes ) {

	const thumb = await sharp( await bakery.thumbnail( bytes ) ).webp( { quality: 80 } ).toBuffer();
	put( `${ id }.glb`, bytes );
	put( `thumbs/${ id }.webp`, thumb );

}

function blender( id, input, args ) {

	const output = join( work, `${ id }.blender.glb` );
	const run = spawnSync( python, [ join( ROOT, 'scripts', 'blender-touchup.py' ), input, output, '--report', join( work, `${ id }.blender.json` ), ...args ], { encoding: 'utf8' } );
	if ( run.status !== 0 ) throw new Error( `Blender failed (${ python }):\n${ ( run.stderr || run.stdout || run.error?.message || '' ).trim().split( '\n' ).slice( - 8 ).join( '\n' ) }` );
	return output;

}

// Compressed as add-asset.mjs does. Its size must still be the item's: Blender's bevels cut in from
// the corners, so the box is unchanged. (size null: not checked.) A model made in Blender keeps its
// shade in its vertex colours: its unused UVs go, and its normals keep 12 bits, so smooth bevels
// don't band.
async function compressFile( path, size, { modelled = false } = {} ) {

	const doc = await io.read( path );
	const { min, max } = getBounds( doc.getRoot().getDefaultScene() ?? doc.getRoot().listScenes()[ 0 ] );
	const got = [ 0, 1, 2 ].map( i => max[ i ] - min[ i ] );
	const off = size ? Math.max( ...got.map( ( v, i ) => Math.abs( v - size[ i ] ) / Math.max( size[ i ], 0.05 ) ) ) : 0;
	if ( off > 0.01 ) throw new Error( `its size changed in Blender: ${ fmt( size ) } before, ${ fmt( got ) } after` );
	if ( modelled ) {

		for ( const mesh of doc.getRoot().listMeshes() ) for ( const prim of mesh.listPrimitives() ) {

			if ( ! prim.getMaterial()?.getBaseColorTexture() ) prim.setAttribute( 'TEXCOORD_0', null );

		}

	}

	await compress( doc, modelled ? { quantize: { quantizeNormal: 12, quantizePosition: 14 } } : {} );
	return { bytes: Buffer.from( await io.writeBinary( doc ) ), triangles: countTriangles( doc ), size: got, min };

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
