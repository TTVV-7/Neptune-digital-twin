// The Convention Centre's quay in the ready-made Vancouver: its walks at the height the model has them (scripts/blender/convention.py), the ground under
// it brought up to it, and the pier's outline that the map gives as a street taken off it. Run it after anything that remakes that city's roads or
// ground. Safe to run again.
//   node scripts/patch-convention.mjs [--dry]
import { readFileSync, writeFileSync } from 'node:fs';
import { ICON_PLACES, ownAxes } from '../src/drive-app/city/icon-places.js';

const file = new URL( '../drive/public/cities/vancouver.json', import.meta.url ), city = JSON.parse( readFileSync( file ) );
const icon = ICON_PLACES.find( p => p.id === 'convention-centre' );
const rad = Math.PI / 180, R = 6371008.8 * rad, [ lat0, lon0 ] = city.origin, middle = [ ( icon.lon - lon0 ) * R * Math.cos( lat0 * rad ), ( icon.lat - lat0 ) * R ];
const own = ( x, y ) => ownAxes( icon, x / 10 - middle[ 0 ], y / 10 - middle[ 1 ] );
// The deck: its outline, and how high it is by how far it lies toward the street.
const OUTLINE = [ [ - 97, - 89.5 ], [ - 81, - 89 ], [ - 53, - 85 ], [ 26, - 86 ], [ 94, - 91 ], [ 123, - 95 ], [ 121.5, - 70 ], [ 111.5, - 22 ], [ 104.5, 11 ], [ 100.5, 40 ], [ 70, 38 ], [ 84, - 20 ], [ 95, - 60 ], [ 38, - 60 ], [ - 50, - 58 ], [ - 93, - 67 ] ];
const QUAY = [ [ - 95, 9.35 ], [ - 35, 9.6 ], [ 0, 11 ], [ 21, 12 ], [ 42, 13.1 ], [ 56, 13.4 ] ];
const high = z => { const i = Math.max( 1, QUAY.findIndex( ( [ q ] ) => q >= z ) ), [ a, b ] = [ QUAY[ i - 1 ], QUAY[ i ] ]; return z >= 56 ? 13.4 : a[ 1 ] + ( b[ 1 ] - a[ 1 ] ) * Math.max( 0, ( z - a[ 0 ] ) / ( b[ 0 ] - a[ 0 ] ) ); };
const inside = ( x, z ) => { let odd = false; OUTLINE.forEach( ( [ x0, z0 ], i ) => { const [ x1, z1 ] = OUTLINE[ ( i + 1 ) % OUTLINE.length ]; if ( ( z0 > z ) !== ( z1 > z ) && x < x0 + ( x1 - x0 ) * ( z - z0 ) / ( z1 - z0 ) ) odd = ! odd; } ); return odd; };
// (How far inside its edge.)
const deep = ( x, z ) => Math.min( ...OUTLINE.map( ( [ x0, z0 ], i ) => { const [ x1, z1 ] = OUTLINE[ ( i + 1 ) % OUTLINE.length ], dx = x1 - x0, dz = z1 - z0, t = Math.min( 1, Math.max( 0, ( ( x - x0 ) * dx + ( z - z0 ) * dz ) / ( dx * dx + dz * dz ) ) ); return Math.hypot( x - x0 - dx * t, z - z0 - dz * t ); } ) );

// (The streets' names go by their place in the list, the lanes by where each starts: both kept in step.)
const beside = kind => new URL( `../drive/public/cities/vancouver.${ kind }.json`, import.meta.url ), names = JSON.parse( readFileSync( beside( 'names' ) ) ), lanes = JSON.parse( readFileSync( beside( 'lanes' ) ) );
const lane = line => line.slice( 0, 4 ).join(), follow = ( from, line ) => { const its = ( lanes.roads ?? lanes )[ from ]; if ( its && ! ( lanes.roads ?? lanes )[ lane( line ) ] ) ( lanes.roads ?? lanes )[ lane( line ) ] = its; };
const more = [];
city.roads.forEach( ( road, i ) => {

	const [ line, , kind, deck ] = road, n = line.length / 2, spots = Array.from( { length: n }, ( _, k ) => own( line[ k * 2 ], line[ k * 2 + 1 ] ) );
	if ( kind === 'minor' && ! deck && spots.some( ( [ x, z ] ) => x > 15 && x < 17 && z < - 65 && z > - 72 ) && line[ 0 ] === line.at( - 2 ) && line[ 1 ] === line.at( - 1 ) ) {

		// The pier's outline: from the building's south-east corner on round, and no further than the street's other end of it.
		const near = ( [ x, z ] ) => x < 107 && z < 73, from = spots.findIndex( near ), to = spots.findLastIndex( near ), kept = [];
		for ( let k = to + 1; k < n - 1; k ++ ) kept.push( line[ k * 2 ], line[ k * 2 + 1 ] );
		for ( let k = 0; k < from; k ++ ) kept.push( line[ k * 2 ], line[ k * 2 + 1 ] );
		follow( lane( line ), kept );
		road[ 0 ] = kept;
		console.log( i, 'pier outline', n, '>', kept.length / 2 );
		return;

	}

	if ( kind !== 'path' || deck || ! spots.some( ( [ x, z ] ) => inside( x, z ) ) ) return;
	const on = spots.map( ( [ x, z ] ) => inside( x, z ) ), first = on.indexOf( true ), last = on.lastIndexOf( true );
	if ( last - first < 2 ) return;
	const cut = ( a, b ) => line.slice( a * 2, b * 2 + 2 ), rest = road.slice( 1, 3 );
	for ( const [ a, b ] of [ [ 0, first ], [ last, n - 1 ] ] ) if ( b > a ) { more.push( [ cut( a, b ), ...rest ] ); names.of.push( names.of[ i ] ); follow( lane( line ), cut( a, b ) ); }
	follow( lane( line ), cut( first, last ) );
	road[ 0 ] = cut( first, last );
	road[ 3 ] = spots.slice( first, last + 1 ).map( ( [ , z ] ) => Math.round( high( z ) * 10 ) );
	road.length = 4;
	road.push( 2 );
	console.log( i, 'walk', first, last, 'of', n, road[ 3 ].join( ' ' ) );

} );
city.roads.push( ...more );

const { columns, rows, spacing, west, north, file: heights } = city.ground, bin = new URL( `../drive/public/cities/${ heights }`, import.meta.url ), bytes = readFileSync( bin ), raw = new DataView( bytes.buffer, bytes.byteOffset );
let raised = 0, sunk = 0;
for ( let i = 0; i < columns * rows; i ++ ) {

	const [ x, z ] = own( ( west + i % columns * spacing ) * 10, ( north - Math.floor( i / columns ) * spacing ) * 10 ), was = raw.getInt16( i * 2, true );
	if ( x < - 130 || x > 150 || z < - 125 || z > 45 ) continue;
	if ( inside( x, z ) ) {

		const h = Math.round( ( deep( x, z ) > 7 ? high( z ) - 0.3 : 0.8 ) * 10 );
		if ( h !== was ) { raw.setInt16( i * 2, h, true ); raised ++; }

	} else if ( ( z < - 88 || x > 107 && z < 20 ) && was > - 30 && x > - 80 ) { raw.setInt16( i * 2, - 30, true ); sunk ++; }

}

console.log( `ground: ${ raised } set under the deck, ${ sunk } let down beside it` );
if ( ! process.argv.includes( '--dry' ) ) { writeFileSync( file, JSON.stringify( city ) ); writeFileSync( bin, bytes ); writeFileSync( beside( 'names' ), JSON.stringify( names ) ); writeFileSync( beside( 'lanes' ), JSON.stringify( lanes ) ); }
