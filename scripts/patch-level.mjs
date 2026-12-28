// A ready-made city's streets evened out (src/drive-app/city/road-profiles.js) and its ground written for the game to
// load (level-file.js): <id>.level.gz, named in the city's JSON. The plain ground file stays as it was made.
// Run it last, and again after anything that changes the city's roads or ground.
//   node scripts/patch-level.mjs vancouver
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { packLevel } from '../src/drive-app/city/level-file.js';
import { bedHeight, bedsOf, roadProfiles } from '../src/drive-app/city/road-profiles.js';

const MOST = 1.5;	// m a street's moved at most: the city's buildings and bridges stand at the heights they were made for
const LIFT = 2;	// m the land's moved at most, for streets close together at different heights
const WALK = Number( process.env.WALK ?? 2.8 );	// m past a street's edge that its sidewalk takes
const id = process.argv[ 2 ], at = name => new URL( `../drive/public/cities/${ name }`, import.meta.url );
const text = readFileSync( at( `${ id }.json` ), 'utf8' ), city = JSON.parse( text ), { ground, roads } = city, { columns, rows, spacing, west, north } = ground, n = columns * rows;
const bytes = readFileSync( at( ground.file ) ), buffer = bytes.buffer.slice( bytes.byteOffset, bytes.byteOffset + bytes.length );
const before = Float32Array.from( new Int16Array( buffer, 0, n ), v => v / 10 ), kinds = new Uint8Array( buffer, n * 2, n );
// (Water, and the shore beside it: the quays and beaches stay where they are.)
const water = new Set( [ 'sea', 'lake' ].map( kind => ground.kinds.indexOf( kind ) ) ), still = new Uint8Array( n );
for ( let i = 0; i < n; i ++ ) if ( water.has( kinds[ i ] ) ) for ( const d of [ 0, 1, - 1, columns, - columns, columns + 1, columns - 1, - columns + 1, - columns - 1 ] ) if ( i + d >= 0 && i + d < n ) still[ i + d ] = 1;
const heightAt = heights => ( x, y ) => {

	const c = Math.min( Math.max( ( x - west ) / spacing, 0 ), columns - 1.001 ), r = Math.min( Math.max( ( north - y ) / spacing, 0 ), rows - 1.001 ), c0 = Math.floor( c ), r0 = Math.floor( r ), fc = c - c0, fr = r - r0, i = r0 * columns + c0;
	const a = heights[ i ], b = heights[ i + 1 ], d = heights[ i + columns ], e = heights[ i + columns + 1 ];
	return fc + fr <= 1 ? a + ( b - a ) * fc + ( d - a ) * fr : e + ( d - e ) * ( 1 - fc ) + ( b - e ) * ( 1 - fr );

};

// Where a bridge or a tunnel begins, the street keeps the height it meets it at.
const ends = new Set(), key = ( x, y ) => `${ Math.round( x * 10 ) },${ Math.round( y * 10 ) }`;
for ( const [ line, , , deck, , , tunnel ] of roads ) if ( deck || tunnel ) for ( const k of [ 0, line.length - 2 ] ) ends.add( key( line[ k ] / 10, line[ k + 1 ] / 10 ) );
const said = at( `${ id }.names.json` ), names = existsSync( said ) ? JSON.parse( readFileSync( said ) ) : null;
const streets = roads.flatMap( ( [ flat, width, kind, deck, , , tunnel, highway ], id ) => {

	if ( kind === 'path' || deck || tunnel || flat.length < 4 ) return [];
	const line = [];
	for ( let i = 0; i < flat.length; i += 2 ) line.push( [ flat[ i ] / 10, flat[ i + 1 ] / 10 ] );
	// (Its sidewalks level with it, as place.js has them.)
	return [ { id, line, wide: width / 2, highway, name: highway === 1 ? 'highway' : names?.of[ id ], ...( width >= 6 && ! highway ? { shelf: WALK } : {} ) } ];

} );
const edge = ( x, y ) => ends.has( key( x, y ) ) || x < west + 12 || y > north - 12 || x > west + ( columns - 1 ) * spacing - 12 || y < north - ( rows - 1 ) * spacing + 12;
const was = heightAt( before ), profiles = roadProfiles( streets, was, 0, { most: MOST, edge } ), heights = Float64Array.from( before );
const beds = bedsOf( streets.map( one => ( { ...one, profile: profiles.get( one.id ) } ) ), { heights, columns, rows, spacing, west, north, still: i => still[ i ] === 1, off: Number( process.env.OFF ?? 0.3 ), lift: LIFT } );
for ( let i = 0; i < n; i ++ ) heights[ i ] = Math.round( heights[ i ] * 100 ) / 100;

// How it did: the share of road that throws a car up or down harder than 4 m/s2 at 20 m/s, and any road the land comes up through.
const land = heightAt( heights ), now = ( x, y ) => bedHeight( beds, x, y, land( x, y ) );
const rough = height => {

	let hard = 0, all = 0;
	for ( const { line } of streets ) {

		const pts = [];
		for ( let k = 1; k < line.length; k ++ ) { const [ ax, ay ] = line[ k - 1 ], [ bx, by ] = line[ k ], m = Math.max( 1, Math.round( Math.hypot( bx - ax, by - ay ) / 2.5 ) ); for ( let s = 0; s < m; s ++ ) pts.push( height( ax + ( bx - ax ) * s / m, ay + ( by - ay ) * s / m ) ); }
		for ( let i = 2; i + 2 < pts.length; i ++ ) { all ++; if ( Math.abs( pts[ i - 2 ] - 2 * pts[ i ] + pts[ i + 2 ] ) / 25 * 400 > 4 ) hard ++; }

	}

	return `${ ( hard / all * 100 ).toFixed( 2 ) }%`;

};
let through = 0, spots = 0, buried = 0, walks = 0, moved = 0, most = 0;
for ( const { line, wide, highway } of streets ) for ( let k = 1; k < line.length; k ++ ) {

	const [ ax, ay ] = line[ k - 1 ], [ bx, by ] = line[ k ], long = Math.hypot( bx - ax, by - ay ), m = Math.ceil( long / 2 );
	for ( let s = 0; s < m; s ++ ) for ( const o of [ - wide, - wide / 2, 0, wide / 2, wide ] ) { const x = ax + ( bx - ax ) * s / m - ( by - ay ) / long * o, y = ay + ( by - ay ) * s / m + ( bx - ax ) / long * o; spots ++; if ( land( x, y ) > now( x, y ) + 0.15 ) through ++; }
	// (And how much of the sidewalks isn't as high as the street beside it.)
	if ( wide >= 3 && ! highway ) for ( let s = 0; s < m; s ++ ) for ( const o of [ - wide - 2.5, - wide - 1.2, wide + 1.2, wide + 2.5 ] ) { const x = ax + ( bx - ax ) * s / m, y = ay + ( by - ay ) * s / m, nx = - ( by - ay ) / long * o, ny = ( bx - ax ) / long * o; walks ++; if ( land( x + nx, y + ny ) > now( x, y ) + 0.2 ) buried ++; }

}
for ( let i = 0; i < n; i ++ ) { const d = Math.abs( heights[ i ] - before[ i ] ); if ( d > 0.1 ) moved ++; most = Math.max( most, d ); }

const packed = gzipSync( packLevel( { heights, kinds, columns, rows, beds } ), { level: 9 } ), file = `${ id }.level.gz`;
writeFileSync( at( file ), packed );
if ( ground.level !== file ) { ground.level = file; writeFileSync( at( `${ id }.json` ), JSON.stringify( city ) + ( text.endsWith( '\n' ) ? '\n' : '' ) ); }
console.log( `${ id }: rough road ${ rough( was ) } -> ${ rough( now ) }; ${ new Set( beds.filter( ( _, i ) => i % 9 === 0 ) ).size } of ${ streets.length } streets with heights of their own, ${ beds.length / 9 } stretches; land up through ${ ( through / spots * 100 ).toFixed( 2 ) }%, over ${ ( buried / walks * 100 ).toFixed( 2 ) }% of sidewalks; ${ moved } points moved over 0.1 m, ${ most.toFixed( 1 ) } at most; ${ Math.round( bytes.length / 1000 ) } KB -> ${ Math.round( packed.length / 1000 ) } KB` );
