// The Lions Gate Bridge of the ready-made Vancouver, put as own-bridges.js has it (its road's heights, its three lanes, a walk outside each cable), the same
// as in one built on demand. Run it after anything that remakes that city's roads or lanes. Safe to run again.
//   node scripts/patch-lions-gate.mjs [--dry]
import { readFileSync, writeFileSync } from 'node:fs';
import { OWN_BRIDGES, layBridge, roundLions, sectionOn } from '../src/drive-app/city/own-bridges.js';

const at = file => new URL( `../drive/public/cities/vancouver${ file }.json`, import.meta.url ), read = file => JSON.parse( readFileSync( at( file ) ) );
const city = read( '' ), lanes = read( '.lanes' ), names = read( '.names' ), entry = OWN_BRIDGES.find( b => b.own === 'lions-gate' );
const record = city.bridges.find( b => b.id === 'lions-gate' ), [ x0, y0, x1, y1 ] = record.line, long = Math.hypot( x1 - x0, y1 - y0 ), u = [ ( x1 - x0 ) / long, ( y1 - y0 ) / long ];
// (By where its towers stand along the road as this city has it.)
const towers = [ 187, 660 ], b = layBridge( { ...entry, side: [ towers[ 0 ], long - towers[ 1 ] ] }, ( lat ) => { const d = towers[ entry.at.findIndex( p => p[ 0 ] === lat ) ]; return [ x0 + u[ 0 ] * d, y0 + u[ 1 ] * d ]; } );
const pairs = line => Array.from( { length: line.length / 2 }, ( _, i ) => [ line[ i * 2 ] / 10, line[ i * 2 + 1 ] / 10 ] ), key = line => line.slice( 0, 4 ).join();
const { columns, spacing, west, north, file } = city.ground, bytes = readFileSync( new URL( `../drive/public/cities/${ file }`, import.meta.url ) ), raw = new Int16Array( bytes.buffer.slice( bytes.byteOffset, bytes.byteOffset + columns * city.ground.rows * 2 ) );
const ground = ( x, y ) => raw[ Math.round( ( north - y ) / spacing ) * columns + Math.round( ( x - west ) / spacing ) ] / 10;

// (Its own walks from another time taken out first.)
const walk = road => road[ 2 ] === 'path' && road[ 4 ] === 2 && pairs( road[ 0 ] ).some( p => { const [ d, s ] = b.spot( ...p ); return d > 60 && d < long - 60 && Math.abs( s ) < 11; } );
while ( walk( city.roads.at( - 1 ) ) ) city.roads.pop();
let on = 0, off = 0;
city.roads.forEach( ( road, i ) => {

	if ( road[ 0 ].length < 4 ) return;
	const [ line, , kind ] = road, points = pairs( line ), spots = points.map( p => b.spot( ...p ) );
	if ( kind === 'major' && spots.length > 20 && spots.every( ( [ d, s ] ) => d > - 1 && d < long + 1 && Math.abs( s ) < 1 ) ) {

		on ++;
		road[ 1 ] = entry.wide( {} );
		road[ 3 ] = spots.map( ( [ d ] ) => Math.round( b.road( d ) * 10 ) );
		road[ 4 ] = 2;

	} else {

		// (The way on from it at either end: the causeway through the park, the street down to Marine Drive. All of it on the ground.)
		const named = names.streets[ names.of[ i ] - 1 ] === 'Stanley Park Causeway' && kind === 'major', oneway = ( lanes[ key( line ) ]?.[ 3 ] ?? 0 ) & 16;
		const past = spots.every( ( [ d, s ] ) => Math.abs( s ) < 17 && ( d > - 80 && d < 1 || d > long - 1 && d < long + 150 ) );
		if ( past && road[ 3 ] ) { off ++; road.length = 3; }
		if ( kind !== 'major' || oneway || ! named && ! ( past && spots.every( ( [ d ] ) => d < long + 71 ) ) ) return;
		road[ 1 ] = entry.wide( {} );

	}

	lanes[ key( line ) ] = [ 0, 0, 0, 0, '', '', sectionOn( b, points ) ];

} );
for ( const side of [ - 1, 1 ] ) {

	const spots = side > 0 ? [ [ 23, 9.6 ], [ 27, 8.4 ] ] : [ [ 9, - 13.2 ], [ 20, - 10.4 ], [ 27, - 8.2 ] ];
	for ( let d = 32; d < long - 6; d += Math.min( Math.abs( d - b.t0 ), Math.abs( d - b.t1 ) ) < 22 ? 3 : 10 ) spots.push( [ d, side * roundLions( d, b ) ] );
	spots.push( [ long, side * 6.8 ] );
	city.roads.push( [ spots.flatMap( p => b.place( ...p ).map( v => Math.round( v * 10 ) ) ), 2.4, 'path', spots.map( ( [ d ] ) => Math.round( b.road( d ) * 10 + 1.5 ) ), 2 ] );

}

// (One name for every road, the walks having none.)
names.of = city.roads.map( ( road, i ) => names.of[ i ] ?? 0 );

// The bank its far end stands on, as the lidar has it (this city's own ground lies 2 m too low there, a step no car climbs): never lowered.
const bank = [ [ long - 14, b.road( long - 14 ) - 0.4 ], [ long - 1, b.road( long ) - 0.1 ], [ long + 4, 19 ], [ long + 13, 18.7 ], [ long + 29, 18 ], [ long + 45, 17.1 ], [ long + 61, 16.3 ], [ long + 69, 15.9 ], [ long + 86, 15 ] ];
let raised = 0;
raw.forEach( ( was, i ) => {

	const [ d, s ] = b.spot( west + i % columns * spacing, north - Math.floor( i / columns ) * spacing ), k = bank.findIndex( ( p, n ) => n && p[ 0 ] >= d );
	if ( d < bank[ 0 ][ 0 ] || k < 1 || Math.abs( s ) > 40 ) return;
	const [ [ d0, h0 ], [ d1, h1 ] ] = [ bank[ k - 1 ], bank[ k ] ], h = Math.round( ( h0 + ( h1 - h0 ) * ( d - d0 ) / ( d1 - d0 ) - Math.max( 0, Math.abs( s ) - 13 ) * 0.7 ) * 10 );
	if ( h > was ) { raw[ i ] = h; raised ++; }

} );

const deck = [];
for ( let d = 0; d <= long + 10; d += 10 ) deck.push( [ d, + b.road( d ).toFixed( 2 ) ] );
Object.assign( record, { code: true, own: entry.own, side: b.side, lead: 0, part: [ 0, Math.round( long ) ], wide: entry.half, towers, tower_top: entry.top, deck } );
console.log( `ground raised at ${ raised }; its road ${ on }, ways on from it ${ off }; ground at its ends ${ [ - 5, 5, long - 5, long + 5 ].map( d => ground( ...b.place( d, 0 ) ) ) }, its road there ${ [ 0, long ].map( d => b.road( d ).toFixed( 1 ) ) }` );
if ( ! process.argv.includes( '--dry' ) ) { writeFileSync( at( '' ), JSON.stringify( city ) ); writeFileSync( at( '.lanes' ), JSON.stringify( lanes ) ); writeFileSync( at( '.names' ), JSON.stringify( names ) ); writeFileSync( new URL( `../drive/public/cities/${ file }`, import.meta.url ), Buffer.concat( [ Buffer.from( raw.buffer ), bytes.subarray( raw.byteLength ) ] ) ); }
