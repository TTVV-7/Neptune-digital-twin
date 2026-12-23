// A quick look down a street of the city's buildings alone, on flat ground (no trees, cars or roads), from where a car would be:
//   node scripts/new-york/studio.mjs &
//   node scripts/san-francisco/street.mjs --out x.jpg 37.7550,-122.4853,0 [lat,lon,turn ...] [--up 2.4] [--size 900x560] [--half 170]
// (scripts/new-york/look.mjs looks at one building; scripts/shots-city-looks.mjs takes the real game's pictures, slowly.)
import { writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import sharp from 'sharp';
import { keepFetches } from '../new-york/common.mjs';
import { site } from '../site-files.mjs';

const words = process.argv.slice( 2 ), options = {}, spots = [];
for ( let i = 0; i < words.length; i ++ ) if ( words[ i ].startsWith( '--' ) ) options[ words[ i ].slice( 2 ) ] = words[ ++ i ]; else spots.push( words[ i ].split( ',' ).map( Number ) );
const [ w, h ] = ( options.size ?? '900x560' ).split( 'x' ).map( Number ), PORT = process.env.STUDIO_PORT ?? 5330, half = Number( options.half ?? 170 ), up = Number( options.up ?? 2.6 );
keepFetches();
const { buildPlace } = await import( '../../src/drive-app/city/place.js' );
const elevation = async url => { const { data, info } = await sharp( Buffer.from( await ( await fetch( url ) ).arrayBuffer() ) ).ensureAlpha().raw().toBuffer( { resolveWithObject: true } ); return { width: info.width, height: info.height, data, bytes: 0 }; };
const pictures = await Promise.all( spots.map( async ( [ lat, lon, turn = 0 ] ) => {

	const { city } = await buildPlace( { lat, lon, half, name: 'studio', decodeElevation: elevation, site } );
	// (Where a drive there starts, turned by so many degrees.)
	const { at: [ e, n ], heading: way } = city.starts[ 0 ], heading = way + turn, a = heading * Math.PI / 180, far = 30, at = [ e + Math.sin( a ) * far, n + Math.cos( a ) * far ];
	const record = { buildings: city.buildings, styles: city.styles, region: city.region, origin: city.origin };
	const res = await fetch( `http://127.0.0.1:${ PORT }/shot`, { method: 'POST', body: JSON.stringify( { key: createHash( 'sha1' ).update( JSON.stringify( record ) ).digest( 'hex' ), city: record, models: [], shots: [ { size: [ w, h ], sun: options.sun === undefined ? null : + options.sun, view: { from: heading + 180, distance: far, up, at, look: up + far * 0.12, fov: Number( options.fov ?? 62 ) } } ] } ) } );
	const { pictures: made, said, error } = await res.json();
	console.log( lat, lon, city.buildings.length, 'buildings', city.buildings.filter( b => b[ 8 ] ).length, 'with street fronts', error ?? `${ made[ 0 ].triangles } triangles`, ...new Set( said ) );
	return error ? null : Buffer.from( made[ 0 ].png, 'base64' );

} ) );
const cols = Math.min( 3, Math.ceil( Math.sqrt( pictures.length ) ) ), rows = Math.ceil( pictures.length / cols );
writeFileSync( options.out ?? 'street.jpg', await sharp( { create: { width: cols * ( w + 6 ) - 6, height: rows * ( h + 6 ) - 6, channels: 3, background: '#222' } } ).composite( pictures.map( ( input, i ) => input && { input, left: i % cols * ( w + 6 ), top: Math.floor( i / cols ) * ( h + 6 ) } ).filter( Boolean ) ).jpeg( { quality: 88 } ).toBuffer() );
