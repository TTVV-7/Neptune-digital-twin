// What's under a listed city, for City Drive to load beside it (<city>.under.json): its road tunnels,
// its subway and stations, and the ramps down, worked out by src/drive-app/city/underground.js from
// the open map's tunnels (Overture Maps, as place.js reads them) and the city's own ground, buildings
// and streets.
//   node scripts/make-under.mjs vancouver
import { readFileSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';
import { buildPlace } from '../src/drive-app/city/place.js';
import { HIGH, SLAB, planUnderground, underRecord } from '../src/drive-app/city/underground.js';

const name = process.argv[ 2 ] ?? 'vancouver', folder = 'drive/public/cities/';
const read = file => JSON.parse( readFileSync( `${ folder }${ name }.${ file }json` ) );
const optional = file => { try { return read( file ); } catch { return []; } };
const city = read( '' ), [ wide, tall ] = city.size;

// Its ground, as build.js reads it.
const { columns, rows, spacing, west, north, file, kinds: names } = city.ground;
const bytes = readFileSync( folder + file ), raw = new Int16Array( bytes.buffer.slice( bytes.byteOffset, bytes.byteOffset + columns * rows * 2 ) );
const kinds = bytes.subarray( columns * rows * 2, columns * rows * 3 ), SEA = names.indexOf( 'sea' );
const ground = ( x, y ) => {

	const c = Math.min( Math.max( ( x - west ) / spacing, 0 ), columns - 1.001 ), r = Math.min( Math.max( ( north - y ) / spacing, 0 ), rows - 1.001 ), c0 = c | 0, r0 = r | 0, i = r0 * columns + c0;
	const top = raw[ i ] + ( raw[ i + 1 ] - raw[ i ] ) * ( c - c0 ), low = raw[ i + columns ] + ( raw[ i + columns + 1 ] - raw[ i + columns ] ) * ( c - c0 );
	return ( top + ( low - top ) * ( r - r0 ) ) / 10;

};
const wet = ( x, y ) => Math.abs( x ) <= wide / 2 && Math.abs( y ) <= tall / 2 && kinds[ Math.round( Math.min( rows - 1, Math.max( 0, ( north - y ) / spacing ) ) ) * columns + Math.round( Math.min( columns - 1, Math.max( 0, ( x - west ) / spacing ) ) ) ] === SEA;
const inside = ( x, y ) => Math.abs( x ) <= wide / 2 && Math.abs( y ) <= tall / 2;

const decodeElevation = async url => {

	const { data, info } = await sharp( Buffer.from( await ( await fetch( url ) ).arrayBuffer() ) ).ensureAlpha().raw().toBuffer( { resolveWithObject: true } );
	return { width: info.width, height: info.height, data, bytes: data.length };

};
const { tunnels, stations, streets } = await buildPlace( { lat: city.origin[ 0 ], lon: city.origin[ 1 ], half: Math.max( wide, tall ) / 2, decodeElevation, mapped: found => found } );

// The city's own streets on decks, by where they are: a ramp can't begin on one.
const high = new Map(), C = 20, key = ( x, y ) => `${ Math.round( x / C ) },${ Math.round( y / C ) }`;
for ( const [ line, , , heights ] of city.roads ) if ( heights ) for ( let i = 0; i < heights.length; i ++ ) {

	const x = line[ i * 2 ] / 10, y = line[ i * 2 + 1 ] / 10, up = heights[ i ] / 10 - ground( x, y );
	if ( up > 0.8 ) { const k = key( x, y ); if ( ! high.has( k ) ) high.set( k, [] ); high.get( k ).push( [ x, y, up ] ); }

}

const raised = ( x, y ) => { for ( const [ a, b, up ] of high.get( key( x, y ) ) ?? [] ) if ( Math.hypot( a - x, b - y ) < 6 ) return up; return 0; };
const buildings = [ ...city.buildings, ...optional( 'infill.' ), ...optional( 'more.' ) ];
const plan = planUnderground( { tunnels, stations, streets: streets.map( s => ( { ...s, raised } ) ), buildings, ground, wet, inside } );
const record = underRecord( plan, tunnels, wide / 2 - 2, tall / 2 - 2 );

// The streets make-passages.py lays across the ground in a tunnel's place, now there's the tunnel.
const passages = optional( 'passages.' ), spots = [];
for ( const [ line, , , , , , bored ] of record.roads ) if ( bored === 1 ) for ( let i = 2; i < line.length; i += 2 ) spots.push( [ line[ i - 2 ], line[ i - 1 ], line[ i ], line[ i + 1 ] ] );
const by = ( x, y ) => spots.some( ( [ ax, ay, bx, by ] ) => { const ex = bx - ax, ey = by - ay, t = Math.max( 0, Math.min( 1, ( ( x - ax ) * ex + ( y - ay ) * ey ) / ( ex * ex + ey * ey || 1 ) ) ); return Math.hypot( ax + ex * t - x, ay + ey * t - y ) < 40; } );
record.instead = passages.flatMap( ( [ line, , kind ], i ) => { let on = 0; for ( let k = 0; k < line.length; k += 2 ) on += by( line[ k ], line[ k + 1 ] ) ? 1 : 0; return kind === 0 && on > line.length / 2 * 0.7 ? [ i ] : []; } );
delete record.shut;

// Two more places to start from: on the street before the longest road tunnel's ramp, and before a
// station's way down, facing it.
const long = ( [ line ] ) => { let l = 0; for ( let i = 2; i < line.length; i += 2 ) l += Math.hypot( line[ i ] - line[ i - 2 ], line[ i + 1 ] - line[ i - 1 ] ) / 10; return l; };
const before = ( [ ax, ay ], [ bx, by ], back ) => { const l = Math.hypot( bx - ax, by - ay ); return { at: [ ax + ( ax - bx ) / l * back, ay + ( ay - by ) / l * back ].map( v => Math.round( v * 10 ) / 10 ), heading: Math.round( ( Math.atan2( bx - ax, by - ay ) * 180 / Math.PI + 360 ) % 360 ) }; };
const longest = record.roads.filter( r => r[ 6 ] === 1 && r[ 2 ] !== 'path' ).sort( ( a, b ) => long( b ) - long( a ) )[ 0 ];
const ramp = longest && record.ramps.filter( r => r.kind === 'road' ).find( ( { line: [ [ x, y ] ] } ) => Math.hypot( x - longest[ 0 ][ 0 ] / 10, y - longest[ 0 ][ 1 ] / 10 ) < 2 );
record.starts = [];
if ( ramp ) record.starts.push( { name: `${ ( record.named.find( ( [ x, y ] ) => Math.hypot( x - longest[ 0 ][ 0 ], y - longest[ 0 ][ 1 ] ) < 200 )?.[ 2 ] ?? 'Road' ).replace( /^(West|East|North|South) | (Road|Street|Avenue)$/g, '' ) } Tunnel`, ...before( ramp.line.at( - 1 ), ramp.line.at( - 4 ), 14 ) } );
const { line: down, name: station } = record.stairs[ 0 ] ?? {};
if ( down ) record.starts.push( { name: `${ station } Station`, ...before( down.slice( - 2 ).map( v => v / 10 ), down.slice( - 8, - 6 ).map( v => v / 10 ), 12 ) } );
console.log( JSON.stringify( record.starts ) );
writeFileSync( `${ folder }${ name }.under.json`, JSON.stringify( record ) );

const length = line => { let l = 0; for ( let i = 2; i < line.length; i += 2 ) l += Math.hypot( line[ i ] - line[ i - 2 ], line[ i + 1 ] - line[ i - 1 ] ) / 10; return Math.round( l ); };
console.log( JSON.stringify( { ...plan.count, instead: record.instead.length, bytes: JSON.stringify( record ).length } ) );
for ( const r of record.roads ) if ( r[ 6 ] === 1 && length( r[ 0 ] ) > 25 ) { const deep = r[ 3 ].map( ( y, i ) => ground( r[ 0 ][ i * 2 ] / 10, r[ 0 ][ i * 2 + 1 ] / 10 ) - y / 10 ); console.log( r[ 2 ], `${ length( r[ 0 ] ) } m at ${ r[ 0 ][ 0 ] / 10 | 0 },${ r[ 0 ][ 1 ] / 10 | 0 }`, `roofed ${ Math.round( deep.filter( d => d >= HIGH[ r[ 2 ] === 'path' ? 'path' : 'road' ] + SLAB ).length / deep.length * 100 ) }%`, `deepest ${ Math.max( ...deep ).toFixed( 1 ) }` ); }
for ( const t of record.tracks ) console.log( 'track', `${ length( t[ 0 ] ) } m from ${ t[ 0 ].slice( 0, 2 ).map( v => v / 10 | 0 ) } to ${ t[ 0 ].slice( - 2 ).map( v => v / 10 | 0 ) }`, `caps ${ t[ 3 ] }${ t[ 4 ] }`, t[ 5 ] ? 'metro' : 'rail', `${ t[ 1 ][ 0 ] / 10 } to ${ t[ 1 ].at( - 1 ) / 10 }` );
for ( const h of record.halls ) console.log( 'station', h.name, h.line.slice( 0, 2 ).map( v => v / 10 | 0 ).join(), `${ h.tracks.length } tracks, floor ${ h.y[ 0 ] / 10 }`, h.stair ? 'with a way down' : 'no way down' );
console.log( 'ramps', record.ramps.length, record.ramps.filter( r => r.kind === 'road' ).map( r => `${ r.line[ 0 ].map( Math.round ) }` ).join( ' | ' ) );
