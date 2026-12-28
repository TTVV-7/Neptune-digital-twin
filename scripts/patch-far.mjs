// The distant ground round a ready-made city, kept under the city's own along its edges: make-far.py sinks what's well
// inside the city, but its 150 m triangles still came down across the outermost streets, metres over them.
//   node scripts/patch-far.mjs <vancouver|losangeles>
// Run it after make-far.py or patch-level.mjs. It lowers no more than it has to, and run again it changes nothing.
import { readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { openLevel } from '../src/drive-app/city/level-file.js';

const id = process.argv[ 2 ];
if ( ! /^(vancouver|losangeles)$/.test( id ?? '' ) ) throw new Error( 'Which city? vancouver or losangeles' );
const at = name => new URL( `../drive/public/cities/${ id }.${ name }`, import.meta.url ), own = b => b.buffer.slice( b.byteOffset, b.byteOffset + b.length );
const { ground } = JSON.parse( readFileSync( at( 'json' ) ) ), far = JSON.parse( readFileSync( at( 'far.json' ) ) );
const given = new Int16Array( own( readFileSync( at( 'far.bin' ) ) ) ), heights = Float64Array.from( given );
const land = openLevel( own( gunzipSync( readFileSync( at( 'level.gz' ) ) ) ), ground ).heights;
const UNDER = 1.5;
let left = Infinity, passes = 0;
for ( ; left > 0.05 && passes < 400; passes ++ ) {

	left = 0;
	for ( let r = 0; r < ground.rows; r ++ ) for ( let c = 0; c < ground.columns; c ++ ) {

		// (The far ground's cells are cut from their north-east corner to their south-west one, as buildFar has them.)
		const x = ( ground.west + c * ground.spacing - far.west ) / far.spacing, y = ( far.north - ground.north + r * ground.spacing ) / far.spacing, i = Math.floor( x ), j = Math.floor( y ), u = x - i, v = y - j, k = j * far.columns + i;
		const corners = u + v <= 1 ? [ [ k, 1 - u - v ], [ k + 1, u ], [ k + far.columns, v ] ] : [ [ k + far.columns + 1, u + v - 1 ], [ k + far.columns, 1 - u ], [ k + 1, 1 - v ] ];
		// (Sunk under the sea it isn't seen.)
		const over = corners.reduce( ( sum, [ n, w ] ) => sum + heights[ n ] * w, 0 ) - Math.max( land[ r * ground.columns + c ] - UNDER, - 2 );
		if ( over <= 0 ) continue;
		left = Math.max( left, over );
		const all = corners.reduce( ( sum, [ , w ] ) => sum + w * w, 0 );
		for ( const [ n, w ] of corners ) heights[ n ] -= over * w / all;

	}

}

const out = Int16Array.from( heights, Math.floor );
let lowered = 0, most = 0;
out.forEach( ( h, i ) => { if ( h < given[ i ] ) { lowered ++; most = Math.max( most, given[ i ] - h ); } } );
writeFileSync( at( 'far.bin' ), Buffer.from( out.buffer ) );
console.log( `${ id }: ${ lowered } of the distant ground's points lowered, at most ${ most } m, in ${ passes } passes` );
