// The site's own files for place.js in node: what the page asks its server for, read from drive/public (and what
// it asks the Worker for of the land, straight from where the Worker gets it).
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { cropAsk, cropTile } from '../worker/drive/crops.js';
import { landAsk, landTile } from '../worker/drive/land.js';

const heads = new Map();
const keep = ( key, make ) => { if ( ! heads.has( key ) ) heads.set( key, make().catch( err => { heads.delete( key ); throw err; } ) ); return heads.get( key ); };
export const land = path => landTile( landAsk( new URL( path, 'http://site' ).searchParams ), { keep } );

export const crops = path => cropTile( cropAsk( new URL( path, 'http://site' ).searchParams ) );

export const site = path => path.startsWith( '/api/land?' ) ? land( path ).catch( () => null )
	: path.startsWith( '/api/crops?' ) ? crops( path ).catch( () => null )
	: readFile( join( import.meta.dirname, '../drive/public', path ) ).then( bytes => new Uint8Array( bytes ), () => null );
