// The hills and shores past a built place's square (far.js's placeFar), from pictures of heights.
// node --test scripts/test-city-far.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { placeFar } from '../src/drive-app/city/far.js';

const R = 6371008.8, lat0 = 49.28, lon0 = - 123.12;
// A world whose real height is heightAt( metres east, metres north ), as Terrarium pictures.
const world = heightAt => async url => {

	const [ z, x, y ] = url.match( /(\d+)\/(\d+)\/(\d+)\.png$/ ).slice( 1 ).map( Number ), n = 2 ** z, data = new Uint8Array( 256 * 256 * 4 );
	for ( let py = 0; py < 256; py ++ ) for ( let px = 0; px < 256; px ++ ) {

		const lon = ( x + ( px + 0.5 ) / 256 ) / n * 360 - 180, lat = Math.atan( Math.sinh( Math.PI * ( 1 - 2 * ( y + ( py + 0.5 ) / 256 ) / n ) ) ) * 180 / Math.PI;
		const v = Math.round( ( heightAt( ( lon - lon0 ) * Math.PI / 180 * R * Math.cos( lat0 * Math.PI / 180 ), ( lat - lat0 ) * Math.PI / 180 * R ) + 32768 ) * 256 ), i = ( py * 256 + px ) * 4;
		data.set( [ v >> 16, v >> 8 & 255, v & 255, 255 ], i );

	}

	return { width: 256, height: 256, data };

};
const place = ( height, moved = 0 ) => ( { origin: [ lat0, lon0 ], size: [ 2200, 2200 ], ground: { columns: 221, rows: 221, spacing: 10, kinds_names: [ 'land', 'sea' ], heights: new Float32Array( 221 * 221 ).fill( height ), kinds: new Uint8Array( 221 * 221 ), moved: new Float32Array( 221 * 221 ).fill( moved ) } } );
const at = ( far, east, north ) => far.heights[ Math.round( ( far.north - north ) / far.spacing ) * far.columns + Math.round( ( east - far.west ) / far.spacing ) ];

test( 'mountains to the north stand up, the sea to the west stays sea, and nothing shows in the square', async () => {

	const far = await placeFar( place( 20 ), { decode: world( ( e, n ) => n > 8000 ? 1200 : e < - 5000 ? 0 : 20 ) } );
	assert.ok( at( far, 0, 12000 ) > 1190, `${ at( far, 0, 12000 ) }` );
	assert.ok( at( far, - 9000, - 3000 ) < 0 );
	assert.ok( at( far, 0, 0 ) < - 50 );
	assert.ok( at( far, 3000, 0 ) > 15 && at( far, 3000, 0 ) < 20, 'just under the ground built over it' );

} );

test( 'a high town\'s country is let down as its own ground was', async () => {

	const far = await placeFar( place( 5, 1600 ), { decode: world( ( e, n ) => n > 8000 ? 2600 : 1605 ) } );
	assert.ok( Math.abs( at( far, 3000, 0 ) - 4 ) < 1 );
	assert.ok( Math.abs( at( far, 0, 12000 ) - 999 ) < 1 );

} );

test( 'land under the sea\'s level isn\'t sea where the town is too', async () => {

	const far = await placeFar( place( 1, - 3 ), { decode: world( () => - 2 ) } );
	assert.ok( at( far, 6000, 0 ) >= 0.25 );

} );

test( 'no pictures: no hills, and no error', async () => {

	assert.equal( await placeFar( place( 20 ), { decode: async () => { throw new Error( 'offline' ); } } ), null );

} );
