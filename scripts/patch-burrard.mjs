// The Burrard Bridge of the ready-made Vancouver: its road as high as its model has it (icon-places.js's `deck`), all the way over. Run it after
// anything that remakes that city's roads or ground. The street its south end comes down to lies 3 m too low there: raised to it. Safe to run again.
//   node scripts/patch-burrard.mjs [--dry]
import { readFileSync, writeFileSync } from 'node:fs';
import { ICON_PLACES, deckLevel, ownAxes } from '../src/drive-app/city/icon-places.js';

const file = new URL( '../drive/public/cities/vancouver.json', import.meta.url ), city = JSON.parse( readFileSync( file ) );
const icon = ICON_PLACES.find( p => p.id === 'burrard-bridge' ), level = deckLevel( icon.deck ), [ reach, , side ] = icon.deck;
const rad = Math.PI / 180, R = 6371008.8 * rad, [ lat0, lon0 ] = city.origin, middle = [ ( icon.lon - lon0 ) * R * Math.cos( lat0 * rad ), ( icon.lat - lat0 ) * R ];
const own = ( x, y ) => ownAxes( icon, x / 10 - middle[ 0 ], y / 10 - middle[ 1 ] );
// The street from its south end on, by the lidar.
const street = x => 15.8 + 1.8 * Math.max( - 1, ( x + reach ) / 66 );
// (Where it comes off the bridge at its north end, evenly on to where the map's own street has it again.)
const ON = 60;
city.roads.forEach( ( road, i ) => {

	const [ line, , kind, deck ] = road;
	if ( ! deck || kind === 'path' ) return;
	const spots = deck.map( ( _, k ) => own( line[ k * 2 ], line[ k * 2 + 1 ] ) );
	if ( ! spots.some( ( [ x, z ] ) => Math.abs( z ) < 4 && Math.abs( x ) < reach + 8 ) || ! spots.every( ( [ x, z ] ) => Math.abs( z ) < side || Math.abs( x ) > reach ) ) return;
	const last = deck.at( - 1 );
	road[ 3 ] = deck.map( ( h, k ) => {

		const x = spots[ k ][ 0 ];
		if ( x < - reach ) return Math.round( street( x ) * 10 + 1 );
		if ( x <= reach ) return Math.round( level( x ) * 10 );
		return Math.round( level( reach ) * 10 + ( last - level( reach ) * 10 ) * Math.min( 1, ( x - reach ) / ON ) );

	} );
	if ( spots.every( ( [ x ] ) => Math.abs( x ) < reach + 6 ) ) road.length = 4, road.push( 2 );
	console.log( i, road[ 1 ], road.slice( 4 ), spots.map( ( [ x, z ], k ) => `${ Math.round( x ) },${ z.toFixed( 1 ) }:${ deck[ k ] / 10 }>${ road[ 3 ][ k ] / 10 }` ).filter( ( _, k ) => k % 6 === 0 || k > deck.length - 8 ).join( ' ' ) );

} );

const { columns, rows, spacing, west, north, file: heights } = city.ground, bin = new URL( `../drive/public/cities/${ heights }`, import.meta.url ), bytes = readFileSync( bin ), raw = new DataView( bytes.buffer, bytes.byteOffset );
let raised = 0;
for ( let i = 0; i < columns * rows; i ++ ) {

	const [ x, z ] = own( ( west + i % columns * spacing ) * 10, ( north - Math.floor( i / columns ) * spacing ) * 10 );
	if ( x > 6 - reach || x < - reach - 66 || Math.abs( z ) > 40 ) continue;
	const h = Math.round( ( street( x ) - Math.max( 0, Math.abs( z ) - 17 ) * 0.16 ) * 10 );
	if ( h > raw.getInt16( i * 2, true ) ) { raw.setInt16( i * 2, h, true ); raised ++; }

}

console.log( `ground raised at ${ raised }` );
if ( ! process.argv.includes( '--dry' ) ) { writeFileSync( file, JSON.stringify( city ) ); writeFileSync( bin, bytes ); }
