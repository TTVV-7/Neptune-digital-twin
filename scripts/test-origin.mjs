// The map site's level 0 (origin-design.js): the ground at the site point, kept with the project
// for the place it was measured at.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { setUpOriginHeight } from '../src/origin-height.js';
import { fromGround, isOnGround, onGround, originHeight, originOf, sameOrigin } from '../src/origin-design.js';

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

test( 'one laid out on our own Vancouver says its level 0 is the ground there, at its own place only', () => {

	const kept = onGround( SITE );
	assert.ok( isOnGround( kept, SITE ) );
	assert.equal( isOnGround( kept, { ...SITE, lat: SITE.lat + 0.001 } ), false );
	assert.equal( isOnGround( kept, { ...SITE, blank: { slope: 0 } } ), false );
	assert.equal( isOnGround( originOf( SITE, - 15 ), SITE ), false );
	// It gives no height to stand Google's map on.
	assert.equal( originHeight( { extras: { origin: kept } }, SITE ), null );

} );

test( 'on our own Vancouver a project keeps its origin, one moved there is on the ground, an old one is left as it was', async () => {

	let extra, replaced;
	const models = { entries: [] };
	const layout = { loading: false, registerExtra: ( name, spec ) => extra = spec, onReplace: fn => replaced = fn };
	setUpOriginHeight( { site: SITE, tiles: {}, own: true, layout, models } );
	const opened = async ( data, entries ) => {

		extra.clear();
		models.entries = entries;
		if ( data ) extra.load( data );
		replaced();
		await new Promise( resolve => setTimeout( resolve ) );
		return extra.save();

	};
	const pour = { kind: 'concrete', params: { bottom: 1.2, on: '' }, state: { up: 1.2 } };
	const kept = originOf( SITE, - 15.14 );
	assert.deepEqual( await opened( kept, [ pour ] ), kept );
	assert.deepEqual( await opened( originOf( { lat: 49.2, lon: - 123 }, 20 ), [ pour ] ), onGround( SITE ) );
	assert.deepEqual( await opened( onGround( { lat: 49.2, lon: - 123 } ), [ pour ] ), onGround( SITE ) );
	assert.deepEqual( await opened( null, [] ), onGround( SITE ) );
	assert.ok( fromGround( kept ) && fromGround( onGround( SITE ) ) && ! fromGround( null ) && ! fromGround( {} ) );

} );
