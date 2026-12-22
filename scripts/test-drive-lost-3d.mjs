// node --test scripts/test-drive-lost-3d.mjs: what the page does when the browser takes its 3D
// graphics away (src/drive-app/lost-3d.js), and which browsers' picture bitmaps it trusts (pictures.js).

import test from 'node:test';
import assert from 'node:assert/strict';
import { addressAt, startsAgain } from '../src/drive-app/lost-3d.js';
import { linkedPlace } from '../src/drive-app/places.js';

const storeOf = ( map = new Map() ) => ( { getItem: k => map.get( k ) ?? null, setItem: ( k, v ) => map.set( k, String( v ) ) } );

test( 'lost while out of sight or as it\'s back, it starts again by itself, once', () => {

	const store = storeOf();
	assert.equal( startsAgain( { hidden: false, back: 0, now: 60000, store } ), false, 'lost while playing: the notice' );
	assert.equal( startsAgain( { hidden: true, now: 60000, store } ), true );
	assert.equal( startsAgain( { hidden: true, now: 90000, store } ), false, 'again at once: the notice' );
	assert.equal( startsAgain( { hidden: false, back: 399000, now: 400000, store } ), true, 'just back' );
	assert.equal( startsAgain( { hidden: true, store: { getItem() { throw new Error(); } } } ), false, 'no storage' );

} );

test( 'where it was driving is in the address it starts again at', () => {

	assert.equal( addressAt( 'https://worlddrive.app/?party=ABC', null ), 'https://worlddrive.app/?party=ABC' );
	const url = addressAt( 'https://worlddrive.app/?party=ABC&spot=moon-tycho', { lat: - 43.31, lon: - 11.36, heading: - 90, world: 'moon', name: 'Tycho crater', region: 'The Moon' } );
	assert.equal( new URL( url ).searchParams.get( 'party' ), 'ABC' );
	assert.deepEqual( linkedPlace( new URL( url ).search ), { name: 'Tycho crater', region: 'The Moon', lat: - 43.31, lon: - 11.36, heading: 270, world: 'moon' } );
	const earth = linkedPlace( new URL( addressAt( 'https://worlddrive.app/', { lat: 48.8584, lon: 2.2945, name: 'Dropped pin' } ) ).search );
	assert.equal( earth.lat, 48.8584 );
	assert.equal( earth.world, undefined );

} );

test( 'picture bitmaps, where they come out right', async () => {

	globalThis.createImageBitmap ??= () => {};
	const { bitmapsWork } = await import( '../src/drive-app/pictures.js' );
	const ios = ( os, rest ) => `Mozilla/5.0 (iPhone; CPU iPhone OS ${ os } like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) ${ rest }`;
	assert.equal( bitmapsWork( ios( '16_6', 'Version/16.6 Mobile/15E148 Safari/604.1' ) ), false );
	assert.equal( bitmapsWork( ios( '18_1', 'Version/18.1 Mobile/15E148 Safari/604.1' ) ), true );
	assert.equal( bitmapsWork( ios( '16_6', 'CriOS/131.0 Mobile/15E148 Safari/604.1' ) ), false, 'Chrome on an old iPhone is Safari' );
	assert.equal( bitmapsWork( 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.1 Safari/605.1.15' ), false );
	assert.equal( bitmapsWork( 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36' ), true );
	assert.equal( bitmapsWork( 'Mozilla/5.0 (X11; Linux x86_64; rv:97.0) Gecko/20100101 Firefox/97.0' ), false );

} );
