// The listed Vancouver's ground made level where a landmark says so (icon-places.js's `level`): Neptune Terminals, whose coal and
// sheds the lidar's ground still has in it; and a port's own ground (`works`) bare, where the map had it as grass. listed.mjs leaves the ground alone, so this is run by itself; it can be run again.
//   node scripts/vancouver/level-listed.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { ICON_PLACES, evenGround, ownAxes } from '../../src/drive-app/city/icon-places.js';

const file = name => new URL( `../../drive/public/cities/${ name }`, import.meta.url ), RAD = Math.PI / 180, R = 6371008.8;
const { origin: [ lat, lon ], size, ground } = JSON.parse( readFileSync( file( 'vancouver.json' ) ) ), bin = readFileSync( file( 'vancouver.ground.bin' ) );
const cells = ground.columns * ground.rows, dm = new Int16Array( bin.buffer.slice( bin.byteOffset, bin.byteOffset + cells * 2 ) ), kinds = bin.subarray( cells * 2 );
const heights = Float32Array.from( dm, v => v / 10 ), sea = ground.kinds.indexOf( 'sea' );
for ( const icon of ICON_PLACES ) if ( icon.level !== undefined && icon.flat ) {

	const e = ( icon.lon - lon ) * RAD * R * Math.cos( lat * RAD ), n = ( icon.lat - lat ) * RAD * R;
	if ( Math.abs( e ) > size[ 0 ] / 2 || Math.abs( n ) > size[ 1 ] / 2 ) continue;
	console.log( icon.id, evenGround( { ...icon, e, n }, { ...ground, heights }, i => kinds[ i ] === sea ) );

}

// (`works`: gravel, asphalt and rails, not lawn.)
const land = ground.kinds.indexOf( 'land' ), green = ground.kinds.indexOf( 'green' );
let bared = 0;
for ( const icon of ICON_PLACES ) if ( icon.works ) {

	const e = ( icon.lon - lon ) * RAD * R * Math.cos( lat * RAD ), n = ( icon.lat - lat ) * RAD * R;
	if ( Math.abs( e ) > size[ 0 ] / 2 || Math.abs( n ) > size[ 1 ] / 2 ) continue;
	for ( let i = 0; i < cells; i ++ ) if ( kinds[ i ] === green ) {

		const [ x, z ] = ownAxes( icon, ground.west + i % ground.columns * ground.spacing - e, ground.north - Math.floor( i / ground.columns ) * ground.spacing - n );
		if ( icon.works.some( ( [ x0, z0, x1, z1 ] ) => x > x0 && x < x1 && z > z0 && z < z1 ) ) { kinds[ i ] = land; bared ++; }

	}

}

let changed = 0;
for ( let i = 0; i < cells; i ++ ) { const v = Math.round( heights[ i ] * 10 ); if ( v !== dm[ i ] ) { dm[ i ] = v; changed ++; } }
Buffer.from( dm.buffer ).copy( bin );
writeFileSync( file( 'vancouver.ground.bin' ), bin );
console.log( `${ changed } of ${ cells } spots moved, ${ bared } made bare` );
