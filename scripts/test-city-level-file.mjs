// npm run test:city-level-file: a ready-made city's ground as the game loads it (level-file.js), and that the files
// there are fit the cities they're for (scripts/patch-level.mjs is run again after a city's roads or ground change).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gunzipSync } from 'node:zlib';
import { openLevel, packLevel } from '../src/drive-app/city/level-file.js';

const file = name => readFileSync( new URL( `../drive/public/cities/${ name }`, import.meta.url ) ), own = b => b.buffer.slice( b.byteOffset, b.byteOffset + b.length );

test( 'packed and opened again it is the same', () => {

	const columns = 7, rows = 5, n = columns * rows, heights = Float32Array.from( { length: n }, ( _, i ) => Math.round( Math.sin( i ) * 30000 ) / 100 ), kinds = Uint8Array.from( { length: n }, ( _, i ) => i % 5 );
	const beds = [ 3, - 45317, 100, 512, - 45300, 160, 530, 40, 28, 3, - 45300, 160, 530, - 45290, 200, 541, 40, 28, 3, 0, 0, - 5, 60, 10, 0, 40, 28, 9000, 45300, - 36001, 0, 45310, - 36050, 20000, 25, 3 ];
	const bytes = packLevel( { heights, kinds, columns, rows, beds } ), back = openLevel( bytes.buffer, { columns, rows } );
	for ( let i = 0; i < n; i ++ ) assert.ok( Math.abs( back.heights[ i ] - heights[ i ] ) < 0.006 );
	assert.deepEqual( [ ...back.kinds ], [ ...kinds ] );
	assert.deepEqual( [ ...back.beds ], beds );

} );

for ( const id of [ 'vancouver', 'losangeles' ] ) test( `${ id }'s is of the city as it is`, () => {

	const { ground, roads } = JSON.parse( file( `${ id }.json` ) ), { columns, rows } = ground, n = columns * rows, plain = own( file( ground.file ) );
	const { heights, kinds, beds } = openLevel( own( gunzipSync( file( ground.level ) ) ), ground ), before = new Int16Array( plain, 0, n );
	assert.deepEqual( Buffer.from( kinds ), Buffer.from( new Uint8Array( plain, n * 2, n ) ) );
	for ( let i = 0; i < n; i ++ ) if ( Math.abs( heights[ i ] - before[ i ] / 10 ) > 2.02 ) assert.fail( `the ground at ${ i } is ${ heights[ i ] }, and was made ${ before[ i ] / 10 }` );
	// (Every stretch with a height of its own begins and ends on its street.)
	for ( let i = 0; i < beds.length; i += 9 * 41 ) {

		const [ street, x, y ] = beds.slice( i, i + 3 ), [ line, width ] = roads[ street ];
		let least = Infinity;
		for ( let k = 2; k < line.length; k += 2 ) { const ex = line[ k ] - line[ k - 2 ], ey = line[ k + 1 ] - line[ k - 1 ], t = Math.max( 0, Math.min( 1, ( ( x - line[ k - 2 ] ) * ex + ( y - line[ k - 1 ] ) * ey ) / ( ex * ex + ey * ey || 1 ) ) ); least = Math.min( least, Math.hypot( line[ k - 2 ] + ex * t - x, line[ k - 1 ] + ey * t - y ) ); }
		assert.ok( least < 3, `street ${ street }` );
		assert.equal( beds[ i + 7 ], Math.round( width * 5 ) );

	}

} );

// (scripts/patch-far.mjs)
for ( const id of [ 'vancouver', 'losangeles' ] ) test( `${ id }'s distant ground stays under its streets`, () => {

	const { ground } = JSON.parse( file( `${ id }.json` ) ), far = JSON.parse( file( `${ id }.far.json` ) ), heights = new Int16Array( own( file( `${ id }.far.bin` ) ) );
	const land = openLevel( own( gunzipSync( file( ground.level ) ) ), ground ).heights;
	for ( let r = 0; r < ground.rows; r ++ ) for ( let c = 0; c < ground.columns; c ++ ) {

		const x = ( ground.west + c * ground.spacing - far.west ) / far.spacing, y = ( far.north - ground.north + r * ground.spacing ) / far.spacing, i = Math.floor( x ), j = Math.floor( y ), u = x - i, v = y - j, k = j * far.columns + i;
		const h = u + v <= 1 ? heights[ k ] * ( 1 - u - v ) + heights[ k + 1 ] * u + heights[ k + far.columns ] * v : heights[ k + far.columns + 1 ] * ( u + v - 1 ) + heights[ k + far.columns ] * ( 1 - u ) + heights[ k + 1 ] * ( 1 - v );
		if ( h > Math.max( land[ r * ground.columns + c ] - 1, - 1 ) ) assert.fail( `${ h.toFixed( 1 ) } m over ${ land[ r * ground.columns + c ].toFixed( 1 ) } m at ${ ground.west + c * ground.spacing }, ${ ground.north - r * ground.spacing }` );

	}

} );
