// The far city's plain blocks of the ready-made places (src/drive-app/city/skyline-files.js), from the open
// map's building tiles, into drive/public/cities/skyline/:
//   node scripts/make-skylines.mjs [place ...]
// Run by hand when a place is added to ready-spots.js, or once in a long while for the map's new buildings.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { archiveOf, heightOf, layersOf, release, steadily } from '../src/drive-app/city/place.js';
import { READY_SPOTS } from '../src/drive-app/city/ready-spots.js';
import { AROUND, packSkyline, skylineFile } from '../src/drive-app/city/skyline-files.js';
import { PER, blocksIn } from '../src/drive-app/city/skyline.js';

const only = process.argv.slice( 2 ), spots = READY_SPOTS.filter( spot => ! only.length || only.includes( spot.id ) );
const version = await release( fetch );
let all = 0;
for ( const { id, lat, lon } of spots ) {

	const read = new Map();
	const tileOf = ( z, x, y ) => {

		const key = `${ x },${ y }`;
		if ( ! read.has( key ) ) read.set( key, steadily( () => archiveOf( version, 'buildings' ).getZxy( z, x, y ) ).then( tile => tile?.data ? { layers: layersOf( tile.data ), bytes: tile.data.byteLength } : null ) );
		return read.get( key );

	};
	for ( const small of [ true, false ] ) {

		const { blocks } = await blocksIn( { dx: 0, dy: 0, side: AROUND[ small ? 'small' : 'large' ] * 2, lat0: lat, lon0: lon, cos: Math.cos( lat * Math.PI / 180 ), small, heightOf }, tileOf, new Map() );
		const bytes = gzipSync( packSkyline( blocks ), { level: 9 } ), file = join( 'drive/public', skylineFile( id, small ) );
		mkdirSync( dirname( file ), { recursive: true } );
		writeFileSync( file, bytes );
		all += bytes.length;
		console.log( file, `${ blocks.length / PER } blocks, ${ ( bytes.length / 1000 ).toFixed( 0 ) } KB` );

	}

}

console.log( `${ spots.length } places from ${ version }, ${ ( all / 1e6 ).toFixed( 1 ) } MB` );
