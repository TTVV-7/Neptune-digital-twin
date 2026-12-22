// Pictures of buildings as the game draws them, beside photos of them, in a few seconds:
//   node scripts/new-york/look.mjs <building> [<building> ...] --out x.jpg [--photo a.jpg] ...
// <building>: its name, id or "lat,lon". Needs studio.mjs running and dump.mjs's file. For each, a picture (with several, a sheet of them).
//   --from 210     which side it's seen from: the compass direction from it to the camera (default 205, the south-southwest). --from 30,120: two pictures
//   --dist 150     metres away (default: as far as takes it all in); --up 2 the camera's height; --look 60 how high up it looks; --fov 40
//   --around 60    the buildings within so many metres of it too (default: only itself); --night; --sun 120 where the sun is
//   --photo f.jpg  put beside it (one for each building, or several for one); --size 900x900
//   --folder d     scripts/new-york/ in another place (looks/, shapes/, hoods.mjs)
import { existsSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import sharp from 'sharp';
import { buildings, find, inside, keepFetches, metres, cornersOf, spotOf } from './common.mjs';
import { compileLooks } from '../make-looks.mjs';

const words = process.argv.slice( 2 ), options = { photo: [] }, names = [];
for ( let i = 0; i < words.length; i ++ ) if ( words[ i ] === '--night' ) options.night = true; else if ( words[ i ] === '--photo' ) options.photo.push( words[ ++ i ] ); else if ( words[ i ].startsWith( '--' ) ) options[ words[ i ].slice( 2 ) ] = words[ ++ i ]; else names.push( words[ i ] );
const list = buildings(), PORT = process.env.STUDIO_PORT ?? 5330, [ w, h ] = ( options.size ?? '900x900' ).split( 'x' ).map( Number );
keepFetches();
const { buildPlace } = await import( '../../src/drive-app/city/place.js' );
const looks = await compileLooks( options.folder ? { folder: options.folder } : {} );
const elevation = async url => { const { data, info } = await sharp( Buffer.from( await ( await fetch( url ) ).arrayBuffer() ) ).ensureAlpha().raw().toBuffer( { resolveWithObject: true } ); return { width: info.width, height: info.height, data, bytes: 0 }; };
const cells = [];
console.log( 'look.mjs: the fault that put every sunny wall in shade is fixed in build.js since 18:58 (all clockwise rings are turned round there). Walls in the sun now come out about as light as their colour: check again any colour picked before then, and aim at the wall in full sun in the photo. For a last check, beside.mjs <name>.pose.json <photo> out.jpg --sun 225 draws the whole city from a skyline photo\'s spot (seen/ in the scratchpad: esb-000 to esb-330, wtc-gwb, wtc-hudson).' );	// TEMPORARY
for ( const [ k, name ] of names.entries() ) {

	const b = find( list, name );
	if ( ! b ) { console.log( `no building ${ name }` ); continue; }
	const at = spotOf( b ), ring = cornersOf( b ).map( q => metres( at, q ) ), around = Number( options.around ?? 0 );
	const wide = Math.max( ...ring.map( q => Math.hypot( ...q ) ) );
	const { city } = await buildPlace( { lat: at[ 0 ], lon: at[ 1 ], half: Math.ceil( wide + around + 60 ), name: 'studio', decodeElevation: elevation, looks } );
	// (Its own pieces: those whose middle is over it; or all within `around` of it.)
	const mine = city.buildings.filter( ( [ flat ] ) => { let x = 0, y = 0; for ( let i = 0; i < flat.length; i += 2 ) { x += flat[ i ] / 5 / flat.length; y += flat[ i + 1 ] / 5 / flat.length; } return inside( ring, x, y ) || ( around ? Math.hypot( x, y ) < wide + around : Math.hypot( x, y ) < 3 ); } );
	const own = mine.filter( ( [ flat ] ) => flat.some( ( v, i ) => i % 2 === 0 && inside( ring, v / 10, flat[ i + 1 ] / 10 ) ) ), top = Math.max( 8, ...own.map( e => e[ 2 ] / 10 ) );
	const models = ( city.landmarks ?? [] ).filter( l => l.code && Math.hypot( ...l.at ) < wide + around + 10 ).map( l => ( { ...! existsSync( join( import.meta.dirname, `../../drive/public/cities/kit/icons/${ l.id }.glb` ) ) ? { code: l.id } : { url: `/cities/kit/icons/${ l.id }.glb` }, at: l.at, heading: l.heading } ) );
	const fov = Number( options.fov ?? 40 ), high = Number( options.look ?? top * 0.5 ), span = Math.max( top, wide * 1.7 );
	const distance = Number( options.dist ?? wide * 0.6 + span * 0.56 / Math.tan( fov * Math.PI / 360 ) ), up = Number( options.up ?? Math.max( 2, top * 0.32 ) );
	const shots = String( options.from ?? 205 ).split( ',' ).map( from => ( { size: [ w, h ], sun: options.sun === undefined ? null : + options.sun, view: { from: + from, distance, up, at: [ 0, 0 ], look: high, fov, night: !! options.night, reach: Math.max( 80, Math.min( 700, Math.hypot( wide + around, top * 0.7 ) ) ) } } ) );
	const record = { buildings: mine, styles: city.styles, region: city.region, origin: city.origin };
	const res = await fetch( `http://127.0.0.1:${ PORT }/shot`, { method: 'POST', body: JSON.stringify( { key: createHash( 'sha1' ).update( JSON.stringify( [ record, models ] ) ).digest( 'hex' ), city: record, models, shots } ) } );
	const { pictures, said, error } = await res.json();
	if ( error ) { console.log( name, 'FAILED', error, said ); continue; }
	for ( const line of new Set( said ) ) console.log( 'page:', line );
	console.log( `${ b.name ?? b.id }: ${ mine.length } pieces, ${ top } m high, styles ${ [ ...new Set( own.map( e => city.styles[ e[ 4 ] ] ) ) ].join() }, ${ pictures[ 0 ].triangles } triangles` );
	const row = [], photos = names.length > 1 ? [ options.photo[ k ] ].filter( Boolean ) : options.photo;
	for ( const f of photos ) row.push( await sharp( f ).resize( w, h, { fit: 'inside' } ).extend( { background: '#222' } ).toBuffer() );
	for ( const p of pictures ) row.push( Buffer.from( p.png, 'base64' ) );
	cells.push( row );

}

if ( cells.length ) {

	const across = Math.max( ...cells.map( r => r.length ) ), per = cells.length > 1 && across === 1 ? Math.ceil( Math.sqrt( cells.length ) ) : 1;
	const all = cells.flatMap( ( row, i ) => row.map( ( input, j ) => ( { input, left: ( per > 1 ? i % per : j ) * ( w + 6 ), top: Math.floor( i / per ) * ( h + 6 ) } ) ) );
	const file = options.out ?? 'look.jpg';
	writeFileSync( file, await sharp( { create: { width: Math.max( across, per ) * ( w + 6 ) - 6, height: Math.ceil( cells.length / per ) * ( h + 6 ) - 6, channels: 3, background: '#222' } } ).composite( all ).jpeg( { quality: 88 } ).toBuffer() );
	console.log( file );

}
