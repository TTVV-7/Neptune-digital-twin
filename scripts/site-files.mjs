// The site's own files for place.js in node: what the page asks its server for, read from drive/public.
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

export const site = path => readFile( join( import.meta.dirname, '../drive/public', path ) ).then( bytes => new Uint8Array( bytes ), () => null );
