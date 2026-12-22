// Adds each building's ground height above the sea (g, m) to dump.mjs's file: photos.py needs it to line a photo up.
//   node scripts/new-york/ground.mjs
import { writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import sharp from 'sharp';
import { buildings } from './common.mjs';
const Z = 14, list = buildings(), tiles = new Map(), n = 2 ** Z * 256;
const X = lon => ( lon + 180 ) / 360 * n - 0.5, Y = lat => ( 1 - Math.asinh( Math.tan( lat * Math.PI / 180 ) ) / Math.PI ) / 2 * n - 0.5;
for ( const b of list ) for ( const [ dx, dy ] of [ [ 0, 0 ], [ 1, 1 ] ] ) tiles.set( `${ Math.floor( ( X( b.lon ) + dx ) / 256 ) }/${ Math.floor( ( Y( b.lat ) + dy ) / 256 ) }`, null );
await Promise.all( [ ...tiles.keys() ].map( async key => { const res = await fetch( `https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${ Z }/${ key }.png` ); if ( res.ok ) tiles.set( key, await sharp( Buffer.from( await res.arrayBuffer() ) ).removeAlpha().raw().toBuffer() ); } ) );
const at = ( x, y ) => { const t = tiles.get( `${ Math.floor( x / 256 ) }/${ Math.floor( y / 256 ) }` ); if ( ! t ) return 0; const i = ( ( y % 256 ) * 256 + x % 256 ) * 3, h = t[ i ] * 256 + t[ i + 1 ] + t[ i + 2 ] / 256 - 32768; return h < - 50 || h > 500 ? 0 : h; };
for ( const b of list ) { const x = X( b.lon ), y = Y( b.lat ), x0 = Math.floor( x ), y0 = Math.floor( y ), u = x - x0, v = y - y0; b.g = + ( ( at( x0, y0 ) * ( 1 - u ) + at( x0 + 1, y0 ) * u ) * ( 1 - v ) + ( at( x0, y0 + 1 ) * ( 1 - u ) + at( x0 + 1, y0 + 1 ) * u ) * v ).toFixed( 1 ); }
writeFileSync( join( process.env.CITY_NEW_YORK ?? join( homedir(), '.cache/new-york' ), 'buildings.json' ), JSON.stringify( list ) );
console.log( list.length, 'buildings', tiles.size, 'tiles', list.find( b => b.name === 'Empire State Building' )?.g );
