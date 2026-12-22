// A listed city's bridges at the heights a place built in the browser gets (src/drive-app/city/decks.js):
// each clears what passes under it, and streets that meet up there meet at one height. Run it last,
// after patch-bridges.py, which decides which bridges carry their own sidewalks and where a street is
// dug under one. A bridge with cables of its own (city.bridges) keeps its shape. Safe to run again.
//   python scripts/extract-ways.py Vancouver.osm.pbf drive/public/cities/vancouver.json ways.json
//   node scripts/patch-decks.mjs drive/public/cities/vancouver.json ways.json
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { dense, deckHeights } from '../src/drive-app/city/decks.js';
import { riseOf } from '../src/drive-app/city/place.js';

const [ file, waysFile ] = process.argv.slice( 2 );
const city = JSON.parse( readFileSync( file ) ), { ground, roads } = city;
const lanesFile = file.replace( /\.json$/, '.lanes.json' ), lanes = existsSync( lanesFile ) ? JSON.parse( readFileSync( lanesFile ) ) : {};
const bin = readFileSync( join( dirname( file ), ground.file ) ), count = ground.columns * ground.rows;
const raw = new Int16Array( bin.buffer.slice( bin.byteOffset, bin.byteOffset + count * 2 ) ), kinds = bin.subarray( count * 2, count * 3 );
const sea = ( ground.kinds ?? [ 'land', 'sea' ] ).indexOf( 'sea' ), [ w, h ] = city.size, sp = ground.spacing;
const west = ground.west ?? - w / 2, north = ground.north ?? h / 2;
const at = ( x, y ) => {

	const c = Math.min( Math.max( ( x - west ) / sp, 0 ), ground.columns - 1.001 ), r = Math.min( Math.max( ( north - y ) / sp, 0 ), ground.rows - 1.001 );
	const c0 = Math.floor( c ), r0 = Math.floor( r ), fc = c - c0, fr = r - r0, i = r0 * ground.columns + c0;
	return ( ( raw[ i ] * ( 1 - fc ) + raw[ i + 1 ] * fc ) * ( 1 - fr ) + ( raw[ i + ground.columns ] * ( 1 - fc ) + raw[ i + ground.columns + 1 ] * fc ) * fr ) / 10;

};
const cell = ( x, y ) => Math.min( ground.rows - 1, Math.max( 0, Math.round( ( north - y ) / sp ) ) ) * ground.columns + Math.min( ground.columns - 1, Math.max( 0, Math.round( ( x - west ) / sp ) ) );

// What the map says of the ways through each point.
const known = new Map();
for ( const [ line, layer, name, bridge ] of JSON.parse( readFileSync( waysFile ) ) ) for ( let i = 0; i < line.length; i += 2 ) {

	const key = `${ line[ i ] },${ line[ i + 1 ] }`;
	if ( ! known.has( key ) ) known.set( key, [] );
	known.get( key ).push( { layer, name, bridge, line } );

}
const wayOf = ( line, bridge ) => {

	const seen = new Map();
	for ( let i = 0; i < line.length; i += 2 ) for ( const k of known.get( `${ line[ i ] },${ line[ i + 1 ] }` ) ?? [] ) if ( k.bridge === bridge ) seen.set( k, ( seen.get( k ) ?? 0 ) + 1 );
	return [ ...seen ].sort( ( a, b ) => b[ 1 ] - a[ 1 ] )[ 0 ]?.[ 0 ] ?? null;

};
const hung = ( x, y ) => ( city.bridges ?? [] ).some( ( { line: [ ax, ay, bx, by ] } ) => {

	const ex = bx - ax, ey = by - ay, t = ( ( x - ax ) * ex + ( y - ay ) * ey ) / ( ex * ex + ey * ey );
	return t > - 0.02 && t < 1.02 && Math.hypot( ax + ex * t - x, ay + ey * t - y ) < 14;

} );

const ways = roads.map( road => {

	const [ flat, width, kind, y, , ramp ] = road, line = [];
	for ( let i = 0; i < flat.length; i += 2 ) line.push( [ flat[ i ] / 10, flat[ i + 1 ] / 10 ] );
	const deck = line.length > 1 && !! y && ! ramp && ! road[ 6 ], way = deck ? wayOf( flat, true ) : null, level = parseInt( way?.layer, 10 );
	return { line, deck, level: Number.isFinite( level ) ? level : deck ? 1 : 0, path: kind === 'path', rail: false, width, rise: deck && way ? riseOf( way.name ) : 0 };

} );
const made = deckHeights( ways, { ground: at, wet: ( x, y ) => kinds[ cell( x, y ) ] === sea, open: ( x, y ) => Math.max( Math.abs( x ) - w / 2, Math.abs( y ) - h / 2 ) > - 5 } );
const still = [];
let kept = 0, ramps = 0, changed = 0;
roads.forEach( ( road, i ) => {

	const whole = made.heights[ i ], { line, deck } = ways[ i ];
	if ( road[ 6 ] || road[ 0 ].length < 4 ) return;
	if ( deck && line.filter( p => hung( ...p ) ).length > line.length / 2 ) { kept ++; still.push( i ); return; }
	if ( ! whole ) {

		// (A ramp nothing up there needs any more is a street on the ground again.)
		if ( road[ 5 ] ) road.length = 3;
		return;

	}

	const heightAt = ( [ x, y ] ) => {

		let best = Infinity, up = 0;
		for ( let k = 1; k < whole.line.length; k ++ ) {

			const [ ax, ay ] = whole.line[ k - 1 ], [ bx, by ] = whole.line[ k ], ex = bx - ax, ey = by - ay;
			const t = Math.max( 0, Math.min( 1, ( ( x - ax ) * ex + ( y - ay ) * ey ) / ( ex * ex + ey * ey || 1 ) ) ), d = Math.hypot( ax + ex * t - x, ay + ey * t - y );
			if ( d < best ) { best = d; up = whole.y[ k - 1 ] + ( whole.y[ k ] - whole.y[ k - 1 ] ) * t; }

		}

		return up;

	};
	const points = dense( line, 10 ), y = points.map( heightAt );
	if ( ! deck && ! points.some( ( p, k ) => y[ k ] > Math.max( 0, at( ...p ) ) + 0.3 ) ) { if ( road[ 5 ] ) road.length = 3; return; }
	const was = road[ 0 ].slice( 0, 4 ).join();
	road[ 0 ] = points.flatMap( p => p.map( v => Math.round( v * 10 ) ) );
	road[ 3 ] = y.map( v => Math.round( v * 10 ) );
	const now = road[ 0 ].slice( 0, 4 ).join();
	if ( lanes[ was ] ) lanes[ now ] = lanes[ was ];
	if ( ! deck ) { road[ 4 ] ??= 0; road[ 5 ] = 1; ramps ++; }
	changed ++;

} );
// What meets a hung bridge's end comes to its height there, as steeply as a street may climb.
for ( const i of still ) for ( const [ at0, up ] of [ [ roads[ i ][ 0 ].slice( 0, 2 ), roads[ i ][ 3 ][ 0 ] ], [ roads[ i ][ 0 ].slice( - 2 ), roads[ i ][ 3 ].at( - 1 ) ] ] ) roads.forEach( ( road, j ) => {

	const flat = road[ 0 ], from = flat.findIndex( ( v, k ) => k % 2 === 0 && v === at0[ 0 ] && flat[ k + 1 ] === at0[ 1 ] );
	if ( j === i || from < 0 || road[ 6 ] ) return;
	const line = [];
	for ( let k = 0; k < flat.length; k += 2 ) line.push( [ flat[ k ] / 10, flat[ k + 1 ] / 10 ] );
	const points = road[ 3 ] ? line : dense( line, 10 ), start = points.findIndex( p => p[ 0 ] === at0[ 0 ] / 10 && p[ 1 ] === at0[ 1 ] / 10 );
	const y = road[ 3 ] ?? points.map( p => Math.round( Math.max( 0, at( ...p ) ) * 10 ) ), short = up - y[ start ];
	if ( Math.abs( short ) < 3 ) return;
	const far = points.map( () => 0 );
	for ( let k = start + 1; k < points.length; k ++ ) far[ k ] = far[ k - 1 ] + Math.hypot( points[ k ][ 0 ] - points[ k - 1 ][ 0 ], points[ k ][ 1 ] - points[ k - 1 ][ 1 ] );
	for ( let k = start - 1; k >= 0; k -- ) far[ k ] = far[ k + 1 ] + Math.hypot( points[ k ][ 0 ] - points[ k + 1 ][ 0 ], points[ k ][ 1 ] - points[ k + 1 ][ 1 ] );
	const was = flat.slice( 0, 4 ).join();
	road[ 0 ] = points.flatMap( p => p.map( v => Math.round( v * 10 ) ) );
	if ( lanes[ was ] ) lanes[ road[ 0 ].slice( 0, 4 ).join() ] = lanes[ was ];
	if ( ! road[ 3 ] ) { road[ 4 ] = 0; road[ 5 ] = 1; }
	road[ 3 ] = y.map( ( v, k ) => Math.round( v + Math.sign( short ) * Math.max( 0, Math.abs( short ) - far[ k ] * 0.8 ) ) );

} );
writeFileSync( file, JSON.stringify( city ) );
if ( existsSync( lanesFile ) ) writeFileSync( lanesFile, JSON.stringify( lanes ) );
console.log( JSON.stringify( { bridges: ways.filter( v => v.deck ).length, crossings: made.crossings, tight: made.tight, changed, ramps, kept } ) );
