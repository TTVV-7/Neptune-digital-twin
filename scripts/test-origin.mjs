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
