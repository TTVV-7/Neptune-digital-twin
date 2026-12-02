// node scripts/drive-icons.mjs: World Drive's icons (src/drive-app/icons.js) from their hi3D originals.
// Each original, exports/icons-src/<group>/<id>.png (1024 px, the subject centred on dark navy; made
// with hi3D from exports/icons-src/manifest.json's prompts, task ids in tasks.tsv, fetched with
// fetch.sh; not kept in git, being 95 MB in all), is first kept smaller beside it as <id>.webp
// (MASTER px, which git keeps, and which this reads when the original isn't here), then cropped to
// its middle (the subject, with less of the empty background round it), scaled to SIZE px and kept as WebP in drive/public/icons/<group>/<id>.webp. The page rounds it into
// its circle (border-radius), so the corners don't matter.

import { existsSync, mkdirSync, readFileSync, statSync } from 'node:fs';
import sharp from 'sharp';

const SRC = new URL( '../exports/icons-src/', import.meta.url );
const OUT = new URL( '../drive/public/icons/', import.meta.url );
// The size the originals are kept at in git.
const MASTER = 384;
// Twice the 38-48 px circles they're shown in, for sharp edges on a phone.
const SIZE = 96;
// How much of the original's width (from its middle) is kept.
const KEEP = 0.84;
// The most one may weigh (bytes).
const MOST = 12 * 1024;

const { icons } = JSON.parse( readFileSync( new URL( 'manifest.json', SRC ), 'utf8' ) );
let heaviest = 0;
for ( const path of Object.keys( icons ) ) {

	const original = new URL( `${ path }.png`, SRC );
	const master = new URL( `${ path }.webp`, SRC );
	if ( existsSync( original ) ) await sharp( original.pathname ).resize( MASTER, MASTER ).webp( { quality: 88 } ).toFile( master.pathname );
	const image = sharp( master.pathname );
	const { width, height } = await image.metadata();
	const side = Math.round( Math.min( width, height ) * KEEP );
	const output = new URL( `${ path }.webp`, OUT );
	mkdirSync( new URL( '.', output ), { recursive: true } );
	await image
		.extract( { left: Math.round( ( width - side ) / 2 ), top: Math.round( ( height - side ) / 2 ), width: side, height: side } )
		.resize( SIZE, SIZE, { kernel: 'lanczos3' } )
		.webp( { quality: 82, effort: 6 } )
		.toFile( output.pathname );
	const size = statSync( output ).size;
	heaviest = Math.max( heaviest, size );
	if ( size > MOST ) throw new Error( `${ path }: ${ size } bytes, over ${ MOST }` );

}

console.log( `Made ${ Object.keys( icons ).length } icons in drive/public/icons/ (the heaviest ${ heaviest } bytes)` );
