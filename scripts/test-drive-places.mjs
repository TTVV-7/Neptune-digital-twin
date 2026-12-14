// The globe's search box: coordinates typed or pasted in go straight there (places.js, parseLatLon),
// never to the place search, which turns away the ′ and ″ of degrees, minutes and seconds.
// Run: node --test scripts/test-drive-places.mjs
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { parseLatLon } from '../src/drive-app/places.js';

const near = ( got, lat, lon ) => {

	assert.ok( got, 'parsed' );
	assert.ok( Math.abs( got.lat - lat ) < 1e-6 && Math.abs( got.lon - lon ) < 1e-6, `${ JSON.stringify( got ) } is ${ lat }, ${ lon }` );

};

describe( 'coordinates in the search box', () => {

	test( 'decimal degrees, as before', () => {

		near( parseLatLon( '49.3054, -123.0491' ), 49.3054, - 123.0491 );
		near( parseLatLon( '49.3054 -123.0491' ), 49.3054, - 123.0491 );
		near( parseLatLon( '49.3054° N, 123.0491° W' ), 49.3054, - 123.0491 );

	} );

	test( 'degrees, minutes and seconds, as Wikipedia and maps write them', () => {

		const area51 = [ 37 + 14 / 60, - ( 115 + 48 / 60 + 30 / 3600 ) ];
		near( parseLatLon( '37°14′0″N, 115°48′30″W' ), ...area51 );
		near( parseLatLon( '37°14′0″N 115°48′30″W' ), ...area51 );
		near( parseLatLon( '37° 14′ 0″ N 115° 48′ 30″ W' ), ...area51 );
		near( parseLatLon( '37°14\'0"N, 115°48\'30"W' ), ...area51 );
		near( parseLatLon( '37°14\'0\'\'N 115°48\'30\'\'W' ), ...area51 );
		near( parseLatLon( '115°48′30″W 37°14′0″N' ), ...area51 );
		near( parseLatLon( 'N 49° 18.3′, W 123° 2.9′' ), 49.305, - ( 123 + 2.9 / 60 ) );
		near( parseLatLon( '33°51′S 151°12′E' ), - 33.85, 151.2 );

	} );

	test( 'not coordinates: a place, out of range, or both numbers on the same side', () => {

		for ( const text of [ 'paris', '91°0′N 0°E', '37°61′N 1°E', '37°14′0″N 115°48′30″N', '10°E 20°W', 'N 37°14′N 115°W', '' ] ) {

			assert.equal( parseLatLon( text ), null, text );

		}

	} );

} );
