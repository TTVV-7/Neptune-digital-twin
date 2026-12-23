// The city as the game would draw it from where a photo was taken, beside that photo (photos.py line-up's
// <name>.pose.json says where, which way and how wide):
//   node scripts/new-york/beside.mjs <name>.pose.json <photo.jpg> out.jpg [--ahead 900] [--half 1100] [--wide 1200] [--sun 200] [--alone]
// Needs studio.mjs running and dump.mjs's file.
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import sharp from 'sharp';
import { FROM, keepFetches, metres, place } from './common.mjs';
import { compileLooks } from '../make-looks.mjs';
import { site } from '../site-files.mjs';

const words = process.argv.slice( 2 ), options = {}, files = [];
for ( let i = 0; i < words.length; i ++ ) if ( words[ i ] === '--alone' || words[ i ] === '--plain' ) options[ words[ i ].slice( 2 ) ] = true; else if ( words[ i ].startsWith( '--' ) ) options[ words[ i ].slice( 2 ) ] = Number( words[ ++ i ] ); else files.push( words[ i ] );
const [ poseFile, photo, out ] = files, pose = JSON.parse( readFileSync( poseFile ) ), { ahead = 900, half = 1100, wide = 1200, sun = 200 } = options;
const rad = Math.PI / 180, high = Math.round( wide * pose.size[ 1 ] / pose.size[ 0 ] );
keepFetches();
const { buildPlace } = await import( '../../src/drive-app/city/place.js' );
const elevation = async url => { const { data, info } = await sharp( Buffer.from( await ( await fetch( url ) ).arrayBuffer() ) ).ensureAlpha().raw().toBuffer( { resolveWithObject: true } ); return { width: info.width, height: info.height, data, bytes: 0 }; };
const h = pose.heading * rad, eye = place( FROM, pose.eye ), middle = place( FROM, [ pose.eye[ 0 ] + Math.sin( h ) * ahead, pose.eye[ 1 ] + Math.cos( h ) * ahead ] );
const { city } = await buildPlace( { lat: middle[ 0 ], lon: middle[ 1 ], half, name: 'studio', decodeElevation: elevation, site, looks: await compileLooks(), ...options.plain && { region: process.env.CITY_PLAIN ?? 'nyc', looks: { styles: [], hoods: [], looks: [], colours: [], shapes: [] } } } );
const [ x, y ] = metres( middle, eye ), distance = Math.hypot( x, y );
const record = { buildings: city.buildings, styles: city.styles, region: city.region, origin: city.origin }, fov = 2 * Math.atan( Math.tan( pose.fov * rad / 2 ) * high / wide ) / rad;
const shot = { size: [ wide, high ], sun, view: { from: ( pose.heading + 180 ) % 360, distance, up: pose.eye[ 2 ] - 12, at: [ 0, 0 ], look: pose.eye[ 2 ] - 12 + distance * Math.tan( pose.pitch * rad ), fov, reach: Math.min( 1200, half ) } };
const res = await fetch( `http://127.0.0.1:${ process.env.STUDIO_PORT ?? 5330 }/shot`, { method: 'POST', body: JSON.stringify( { key: createHash( 'sha1' ).update( JSON.stringify( record ) ).digest( 'hex' ), city: record, models: [], shots: [ shot ] } ) } );
const { pictures, said, error } = await res.json();
if ( error ) { console.log( 'FAILED', error, said ); process.exit( 1 ); }
for ( const line of new Set( said ) ) console.log( 'page:', line );
const ours = Buffer.from( pictures[ 0 ].png, 'base64' ), theirs = await sharp( photo ).resize( wide, high ).toBuffer();
writeFileSync( out, options.alone ? await sharp( ours ).jpeg( { quality: 88 } ).toBuffer() : await sharp( { create: { width: wide * 2 + 6, height: high, channels: 3, background: '#222' } } ).composite( [ { input: theirs, left: 0, top: 0 }, { input: ours, left: wide + 6, top: 0 } ] ).jpeg( { quality: 88 } ).toBuffer() );
console.log( out, city.buildings.length, 'buildings', pictures[ 0 ].triangles, 'triangles' );
