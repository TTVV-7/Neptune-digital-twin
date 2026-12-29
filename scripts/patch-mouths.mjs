// A ready-made city's raised roads brought level with the streets they come down to and the wider roads they join (src/drive-app/city/deck-mouths.js, which
// a place built on the spot has from place.js), written into its JSON
// (and its names and lanes, which go by where a street is in the list and by how its line begins). Safe to run again. After it: patch-level.mjs, then patch-far.mjs.
//   node scripts/patch-mouths.mjs vancouver losangeles
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { groundHeight } from '../src/drive-app/city/build.js';
import { levelEnds, levelMouths } from '../src/drive-app/city/deck-mouths.js';
import { openLevel } from '../src/drive-app/city/level-file.js';

const at = name => new URL( `../drive/public/cities/${ name }`, import.meta.url );
for ( const id of process.argv.slice( 2 ) ) {

	const text = readFileSync( at( `${ id }.json` ), 'utf8' ), city = JSON.parse( text ), bytes = gunzipSync( readFileSync( at( city.ground.level ) ) );
	const level = openLevel( bytes.buffer.slice( bytes.byteOffset, bytes.byteOffset + bytes.length ), city.ground ), ground = { ...city.ground, ...level };
	// (A named bridge stands on its own towers, as it was modelled.)
	const still = new Set( Object.values( city.named_roads ?? {} ).flat() );
	const beside = kind => at( `${ id }.${ kind }.json` ), names = existsSync( beside( 'names' ) ) ? JSON.parse( readFileSync( beside( 'names' ) ) ) : null, lanes = JSON.parse( readFileSync( beside( 'lanes' ) ) );
	const follow = ( from, line ) => { const said = lanes[ from.slice( 0, 4 ).join() ]; if ( said ) lanes[ line.slice( 0, 4 ).join() ] = said; }, high = ( x, y ) => Math.max( 0, groundHeight( ground, x, y ) );
	const ends = levelEnds( city.roads, { ground: high, still, follow } );
	const done = levelMouths( city.roads, { ground: high, half: Math.max( ...city.size ) / 2, still, follow,
		split( index, line ) { city.roads.push( [ line, ...city.roads[ index ].slice( 1 ) ] ); names?.of.push( names.of[ index ] ); },
	} );
	writeFileSync( at( `${ id }.json` ), JSON.stringify( city ) + ( text.endsWith( '\n' ) ? '\n' : '' ) );
	if ( names ) writeFileSync( beside( 'names' ), JSON.stringify( names ) );
	writeFileSync( beside( 'lanes' ), JSON.stringify( lanes ) );
	console.log( `${ id }: ${ ends } bridge ends and ${ done } joins levelled` );

}
