// The map site's level 0 (origin-design.js): the ground at the site point, kept with the project
// for the place it was measured at.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { originHeight, originOf, sameOrigin } from '../src/origin-design.js';

const SITE = { name: 'Neptune', lat: 49.3027, lon: - 123.0244 };

test( 'an origin is kept to the centimetre with the place it was measured at', () => {

	assert.deepEqual( originOf( SITE, - 15.1449 ), { height: - 15.14, lat: SITE.lat, lon: SITE.lon } );

} );

test( 'an origin counts only at its own place, and only on a map site', () => {

	const kept = originOf( SITE, - 15.14 );
	assert.ok( sameOrigin( kept, SITE ) );
	assert.equal( originHeight( { extras: { origin: kept } }, SITE ), - 15.14 );
	// Moved to another place: measured again there.
	assert.equal( sameOrigin( kept, { ...SITE, lat: SITE.lat + 0.001 } ), false );
	// A blank site has no map under it.
	assert.equal( sameOrigin( kept, { ...SITE, blank: { slope: 0 } } ), false );
	// Nothing kept, or nonsense.
	assert.equal( originHeight( { extras: {} }, SITE ), null );
	assert.equal( originHeight( null, SITE ), null );
	assert.equal( sameOrigin( { ...kept, height: 'x' }, SITE ), false );
	assert.equal( sameOrigin( { ...kept, height: 20000 }, SITE ), false );

} );

// The map's estimate of the site point's EL (geoid.js): level 0's height over the ellipsoid less
// the geoid's, from EGM96 (drive/public/sea/egm96.bin).
import { readFileSync } from 'node:fs';
import { ESTIMATE_WITHIN, estimateText, geoidHeight, isGeoidTable, loadGeoid, mapElevation } from '../src/geoid.js';

const TABLE = new Int8Array( readFileSync( new URL( '../drive/public/sea/egm96.bin', import.meta.url ) ) );

test( 'the geoid table reads as EGM96 does: under the ellipsoid at Vancouver and south of India, over it by New Guinea', () => {

	assert.ok( isGeoidTable( TABLE ) );
	// Vancouver: about 17 to 20 m under (EGM96 there, read off a degree's grid).
	const vancouver = geoidHeight( TABLE, SITE.lat, SITE.lon );
	assert.ok( vancouver < - 16 && vancouver > - 21, `${ vancouver }` );
	// The model's low south of India, and its high by New Guinea.
	assert.ok( geoidHeight( TABLE, 5, 78 ) < - 95 );
	assert.ok( geoidHeight( TABLE, - 5, 147 ) > 65 );
	// Bilinear: between two grid points, between their heights.
	const a = geoidHeight( TABLE, 49, - 123 ), b = geoidHeight( TABLE, 49, - 124 ), mid = geoidHeight( TABLE, 49, - 123.5 );
	assert.ok( mid >= Math.min( a, b ) - 1e-9 && mid <= Math.max( a, b ) + 1e-9 );
	// Round the date line and at the poles without falling off the table.
	assert.ok( Number.isFinite( geoidHeight( TABLE, 0, 180 ) ) && Number.isFinite( geoidHeight( TABLE, 0, - 180 ) ) );
	assert.ok( Number.isFinite( geoidHeight( TABLE, 90, 0 ) ) && Number.isFinite( geoidHeight( TABLE, - 90, 0 ) ) );
	// No table, or no place: 0.
	assert.equal( geoidHeight( null, 49, - 123 ), 0 );
	assert.equal( geoidHeight( new Int8Array( 10 ), 49, - 123 ), 0 );
	assert.equal( geoidHeight( TABLE, NaN, - 123 ), 0 );

} );

test( 'the site point\'s EL from the map: the measured ground less the geoid, to the decimetre', () => {

	const geoid = geoidHeight( TABLE, SITE.lat, SITE.lon );
	// Neptune's ground about 15 m under the ellipsoid: a few metres above sea level, as the yard is.
	const el = mapElevation( - 15.14, geoid );
	assert.ok( el > 0 && el < 8, `${ el }` );
	assert.equal( el, Math.round( ( - 15.14 - geoid ) * 10 ) / 10 );
	assert.equal( mapElevation( - 17.04, - 17 ), 0 );
	assert.equal( mapElevation( null, geoid ), null );
	assert.equal( mapElevation( - 15, NaN ), null );
	assert.equal( estimateText( 4.6 ), `about EL 4.6 (from the map: within ${ ESTIMATE_WITHIN } m)` );
	assert.equal( estimateText( null ), '' );

} );

test( 'the table loads through any fetch, or is null', async () => {

	const ok = await loadGeoid( async () => new Response( TABLE ) );
	assert.ok( isGeoidTable( ok ) );
	assert.equal( await loadGeoid( async () => new Response( 'no', { status: 404 } ) ), null );
	assert.equal( await loadGeoid( async () => new Response( new Uint8Array( 7 ) ) ), null );
	assert.equal( await loadGeoid( async () => {

		throw new Error( 'offline' );

	} ), null );

} );
