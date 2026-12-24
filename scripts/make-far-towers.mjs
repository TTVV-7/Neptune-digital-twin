// The tall buildings of a big city as plain blocks, seen from all round it (src/drive-app/city/far-towers.js), from the open
// map's building tiles, into drive/public/cities/skyline/<city>-towers.gz:
//   node scripts/make-far-towers.mjs [city ...]
// Run by hand when a city is added there, or once in a long while for the map's new buildings.
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { FAR_CITIES, TALL, towersFile } from '../src/drive-app/city/far-towers.js';
import { archiveOf, heightOf, layersOf, release, steadily } from '../src/drive-app/city/place.js';
import { packSkyline } from '../src/drive-app/city/skyline-files.js';
import { PER, blocksIn } from '../src/drive-app/city/skyline.js';

// How far (m) from a city's middle its towers are read, in squares of so much.
const AROUND = 14000, SIDE = 4000;
const only = process.argv.slice( 2 ), version = await release( fetch );
for ( const { id, lat, lon } of FAR_CITIES.filter( c => ! only.length || only.includes( c.id ) ) ) {

	const kept = new Map(), all = [], of = { lat0: lat, lon0: lon, cos: Math.cos( lat * Math.PI / 180 ), small: false, heightOf };
	const tileOf = ( z, x, y ) => steadily( () => archiveOf( version, 'buildings' ).getZxy( z, x, y ) ).then( tile => tile?.data ? { layers: layersOf( tile.data ), bytes: tile.data.byteLength } : null );
	for ( let dx = SIDE / 2 - AROUND; dx < AROUND; dx += SIDE ) for ( let dy = SIDE / 2 - AROUND; dy < AROUND; dy += SIDE ) {

		const { blocks } = await blocksIn( { dx, dy, side: SIDE, ...of }, tileOf, kept );
		for ( let i = 0; i < blocks.length; i += PER ) if ( blocks[ i + 5 ] >= TALL ) all.push( blocks.subarray( i, i + PER ) );

	}

	// (What stands wholly within a taller one of the same building adds nothing.)
	const inside = ( a, b ) => a !== b && b[ 5 ] >= a[ 5 ] && Math.hypot( a[ 0 ] - b[ 0 ], a[ 1 ] - b[ 1 ] ) + Math.hypot( a[ 2 ], a[ 3 ] ) / 2 < Math.min( b[ 2 ], b[ 3 ] ) / 2;
	const seen = all.filter( a => ! all.some( b => inside( a, b ) ) ), list = new Float32Array( seen.length * PER );
	seen.forEach( ( block, i ) => list.set( block, i * PER ) );
	const bytes = gzipSync( packSkyline( list ), { level: 9 } ), file = join( 'drive/public', towersFile( id ) );
	writeFileSync( file, bytes );
	console.log( file, `${ seen.length } blocks of ${ all.length }, ${ ( bytes.length / 1000 ).toFixed( 0 ) } KB, from ${ version }` );

}
