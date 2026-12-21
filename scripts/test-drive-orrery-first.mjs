// node --test scripts/test-drive-orrery-first.mjs: which loads open World Drive on the orrery
// (src/drive-app/orrery-first.js, docs/world-drive.md, "Opening it"), and the address every way to
// the Earth from such a page reloads at. Plain functions, so no browser: the page's own behaviour is
// test-drive-orrery-ui.mjs's (a plain load opening on it) and test-drive-seo.mjs's (the built site).

import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { ARMS, EARTH_USED_UP, FAST_SPOTS, FAST_START, fastStartFor, LAST_WORLD, ORRERY_FIRST, START_ARM, START_TAB, START_TEST, earthTarget, earthUrl, orreryFirstFor, plainLoad, readStored, startArm, startTestOf, usedUpToday, utcDay, writeStored } from '../src/drive-app/orrery-first.js';
import { SPOTS } from '../src/drive-app/places.js';

const BASE = 'https://worlddrive.app';
// A plain address's way to the Earth: with ?worlds=0 only while a plain load opens on the orrery
// (ORRERY_FIRST), to keep it shut; since 2026-11-22 a plain load is the Earth's anyway.
const plain = ( path = '/', query = '' ) => ORRERY_FIRST || START_TEST ? `${ path }?${ query ? `${ query }&` : '' }worlds=0` : `${ path }${ query ? `?${ query }` : '' }`;

describe( 'orreryFirstFor: which loads open on the orrery', () => {

	test( 'a plain load opens on the Earth\'s globe since 2026-11-22 (ORRERY_FIRST off); were it on, a plain load would open on the orrery, whatever else is in the address', () => {

		assert.equal( ORRERY_FIRST, false );
		assert.equal( orreryFirstFor( '' ), false );

		assert.equal( orreryFirstFor( '' ), ORRERY_FIRST );
		assert.equal( orreryFirstFor( '?pro=1' ), ORRERY_FIRST );
		assert.equal( orreryFirstFor( '?feats=1&utm_source=x' ), ORRERY_FIRST );

	} );

	test( 'a link to a place, a challenge, a party, or the way back from paying, does not', () => {

		for ( const search of [ '?spot=moon-tycho', '?spot=neptune', '?at=10,20', '?at=1,2&world=mars', '?challenge=12', '?challenge=12&vs=abc', '?vs=abc', '?party=ABCD', '?supporter=thanks', '?supporter=' ] ) {

			assert.equal( orreryFirstFor( search ), false, search );

		}

	} );

	test( 'nor a challenge link\'s own path', () => {

		assert.equal( orreryFirstFor( '', { path: '/c' } ), false );
		assert.equal( orreryFirstFor( '', { path: '/c/' } ), false );
		assert.equal( orreryFirstFor( '', { path: '/c/12' } ), false );
		assert.equal( orreryFirstFor( '', { path: '/cars' } ), ORRERY_FIRST );

	} );

	test( '?worlds=0 is the Earth as before; ?worlds=1 opens it over an Earth visit (main.js), not this way', () => {

		assert.equal( orreryFirstFor( '?worlds=0' ), false );
		assert.equal( orreryFirstFor( '?worlds=1' ), false );
		assert.equal( orreryFirstFor( '?worlds=2' ), ORRERY_FIRST );

	} );

	test( 'a test\'s browser on the dev server gets the plain Earth load unless its seam asks', () => {

		assert.equal( orreryFirstFor( '', { dev: true, webdriver: true } ), false );
		assert.equal( orreryFirstFor( '', { dev: true, webdriver: true, seam: { onLoad: true } } ), false );
		assert.equal( orreryFirstFor( '', { dev: true, webdriver: true, seam: { first: true } } ), true );
		assert.equal( orreryFirstFor( '?spot=neptune', { dev: true, webdriver: true, seam: { first: true } } ), false );
		// A person on the dev server, and any browser on a built page (where webdriver isn't read).
		assert.equal( orreryFirstFor( '', { dev: true, webdriver: false } ), ORRERY_FIRST );
		assert.equal( orreryFirstFor( '', { dev: false, webdriver: true } ), ORRERY_FIRST );

	} );

} );

describe( 'earthUrl: the Earth from a page that opened on the orrery or another world', () => {

	test( 'nothing in particular: ?worlds=0 at /', () => {

		assert.equal( earthUrl( {}, `${ BASE }/` ), plain() );
		assert.equal( earthUrl( {}, `${ BASE }/?worlds=1` ), plain() );

	} );

	test( 'a link to another world loses its link; a party and anything else stays', () => {

		assert.equal( earthUrl( {}, `${ BASE }/?spot=mars-curiosity` ), plain() );
		assert.equal( earthUrl( {}, `${ BASE }/?at=1,2&world=vesta&name=X&region=Y&heading=4` ), plain() );
		assert.equal( earthUrl( {}, `${ BASE }/c?challenge=9&vs=abc` ), plain() );
		// (A party keeps the orrery shut by itself, so no worlds=0.)
		assert.equal( earthUrl( {}, `${ BASE }/?spot=moon-tycho&party=ABCD` ), '/?party=ABCD' );
		assert.equal( earthUrl( {}, `${ BASE }/?pro=1` ), plain( '/', 'pro=1' ) );

	} );

	test( 'an Earth spot or place picked: its link, which needs no worlds=0', () => {

		assert.equal( earthUrl( { spot: 'golden-gate' }, `${ BASE }/` ), '/?spot=golden-gate' );
		const url = new URL( earthUrl( { at: { lat: 48.858370123, lon: 2.294481, name: 'Eiffel Tower', region: 'Paris', heading: 12.4 } }, `${ BASE }/` ), BASE );
		assert.equal( url.searchParams.get( 'at' ), '48.85837,2.294481' );
		assert.equal( url.searchParams.get( 'name' ), 'Eiffel Tower' );
		assert.equal( url.searchParams.get( 'region' ), 'Paris' );
		assert.equal( url.searchParams.get( 'heading' ), '12' );
		assert.equal( url.searchParams.has( 'worlds' ), false );

	} );

	test( 'a challenge picked: its card opens there, with the friend\'s handle', () => {

		assert.equal( earthUrl( { challenge: 42 }, `${ BASE }/` ), '/?challenge=42' );
		assert.equal( earthUrl( { challenge: 42, vs: 'ab-c' }, `${ BASE }/` ), '/?challenge=42&vs=ab-c' );
		// Not a challenge's id: nothing opens, the plain Earth.
		assert.equal( earthUrl( { challenge: 'x' }, `${ BASE }/` ), plain() );
		assert.equal( earthUrl( { challenge: 0 }, `${ BASE }/` ), plain() );

	} );

	test( 'null: this page as it is, the Earth asked for again (never the orrery)', () => {

		assert.equal( earthUrl( null, `${ BASE }/` ), plain() );
		assert.equal( earthUrl( null, `${ BASE }/?spot=neptune` ), '/?spot=neptune' );
		assert.equal( earthUrl( null, `${ BASE }/c?challenge=3&vs=q` ), '/c?challenge=3&vs=q' );

	} );

	test( 'whatever it makes is a load that does not open the orrery', () => {

		for ( const [ target, href ] of [ [ {}, '/' ], [ null, '/?pro=1' ], [ { spot: 'x' }, '/' ], [ { challenge: 5 }, '/?worlds=1' ], [ {}, '/c?challenge=1' ] ] ) {

			const url = new URL( earthUrl( target, `${ BASE }${ href }` ), BASE );
			assert.equal( orreryFirstFor( url.search, { path: url.pathname } ), false, `${ JSON.stringify( target ) } ${ href }` );

		}

	} );

} );

describe( 'earthTarget: what was picked, as earthUrl takes it', () => {

	test( 'an Earth start spot by its id (and where it is, should the id not be one)', () => {

		const spot = SPOTS[ 0 ];
		const target = earthTarget( spot );
		assert.equal( target.spot, spot.id );
		assert.equal( target.at, spot );
		const url = new URL( earthUrl( target, `${ BASE }/` ), BASE );
		assert.equal( url.searchParams.get( 'spot' ), spot.id );

	} );

	test( 'a dropped pin by where it is; a challenge; nothing', () => {

		assert.deepEqual( earthTarget( { lat: 1, lon: 2, name: 'Dropped pin' } ), { at: { lat: 1, lon: 2, name: 'Dropped pin' } } );
		assert.deepEqual( earthTarget( { challenge: 7, vs: 'h' } ), { challenge: 7, vs: 'h' } );
		assert.deepEqual( earthTarget( { challenge: 7 } ), { challenge: 7, vs: null } );
		assert.deepEqual( earthTarget( null ), {} );
		assert.deepEqual( earthTarget( undefined ), {} );
		assert.deepEqual( earthTarget( 'earth' ), {} );

	} );

} );

describe( 'what\'s kept in the browser', () => {

	const memory = () => {

		const map = new Map();
		return { getItem: key => map.get( key ) ?? null, setItem: ( key, value ) => map.set( key, String( value ) ), removeItem: key => map.delete( key ) };

	};

	test( 'the used-up word is today\'s only, and cleared', () => {

		const storage = memory();
		const now = Date.UTC( 2026, 10, 20, 12 );
		assert.equal( usedUpToday( storage, now ), false );
		writeStored( EARTH_USED_UP, utcDay( now ), storage );
		assert.equal( usedUpToday( storage, now ), true );
		assert.equal( usedUpToday( storage, now + 24 * 3600e3 ), false );
		writeStored( EARTH_USED_UP, null, storage );
		assert.equal( readStored( EARTH_USED_UP, storage ), null );

	} );

	test( 'storage that throws (a private window) is no storage, never an error', () => {

		const broken = { getItem() { throw new Error( 'no' ); }, setItem() { throw new Error( 'no' ); }, removeItem() { throw new Error( 'no' ); } };
		assert.equal( readStored( LAST_WORLD, broken ), null );
		assert.doesNotThrow( () => writeStored( LAST_WORLD, 'mars', broken ) );
		assert.equal( usedUpToday( broken ), false );
		// And none at all (node's, here).
		assert.equal( readStored( LAST_WORLD, undefined ), null );

	} );

} );

describe( 'the start test: half of plain loads on the orrery, half on the Earth\'s globe', () => {

	const store = ( entries = {} ) => {

		const map = new Map( Object.entries( entries ) );
		return { getItem: k => map.get( k ) ?? null, setItem: ( k, v ) => map.set( k, String( v ) ), removeItem: k => map.delete( k ), map };

	};

	test( 'it is on, with two halves', () => {

		assert.equal( START_TEST, true );
		assert.deepEqual( ARMS, [ 'globe', 'galaxy' ] );

	} );

	test( 'a browser\'s half is picked once and kept', () => {

		const storage = store();
		assert.equal( startArm( storage, () => 0.7 ), 'galaxy' );
		assert.equal( storage.map.get( START_ARM ), 'galaxy' );
		assert.equal( startArm( storage, () => 0.1 ), 'galaxy' );
		assert.equal( startArm( store(), () => 0.1 ), 'globe' );
		// (A value that isn't a half is picked again.)
		assert.equal( startArm( store( { [ START_ARM ]: 'moon' } ), () => 0.1 ), 'globe' );

	} );

	test( 'only the galaxy half opens on the orrery, and only on a plain load', () => {

		assert.equal( orreryFirstFor( '', { arm: 'galaxy' } ), true );
		assert.equal( orreryFirstFor( '?ref=instagram', { arm: 'galaxy' } ), true );
		assert.equal( orreryFirstFor( '', { arm: 'globe' } ), false );
		assert.equal( orreryFirstFor( '?spot=golden-gate', { arm: 'galaxy' } ), false );
		assert.equal( orreryFirstFor( '?worlds=0', { arm: 'galaxy' } ), false );
		assert.equal( orreryFirstFor( '', { path: '/c/3', arm: 'galaxy' } ), false );
		// (A dev server's test browser goes by its seam alone.)
		assert.equal( orreryFirstFor( '', { dev: true, webdriver: true, arm: 'galaxy' } ), false );

	} );

	test( 'plainLoad', () => {

		assert.equal( plainLoad( '' ), true );
		assert.equal( plainLoad( '?ref=instagram' ), true );
		assert.equal( plainLoad( '?party=AB' ), false );
		assert.equal( plainLoad( '?worlds=1' ), false );
		assert.equal( plainLoad( '', '/c' ), false );

	} );

	test( 'startTestOf: a plain load is in the test and marks its tab; the galaxy half\'s Earth reload stays in it; a link isn\'t', () => {

		const storage = store();
		const tab = store();
		assert.deepEqual( startTestOf( '?ref=instagram', { storage, tab, random: () => 0.9 } ), { arm: 'galaxy', first: true } );
		assert.equal( tab.map.get( START_TAB ), 'galaxy' );
		// Picking the Earth reloads at earthUrl's address, which says worlds=0.
		const reload = earthUrl( {}, `${ BASE }/?ref=instagram` );
		assert.match( reload, /worlds=0/ );
		assert.deepEqual( startTestOf( reload.slice( 1 ), { storage, tab } ), { arm: 'galaxy', first: false } );
		// A link opened in that tab later is outside the test, and clears the tab's mark.
		assert.equal( startTestOf( '?spot=golden-gate', { storage, tab } ), null );
		assert.equal( tab.map.has( START_TAB ), false );
		assert.equal( startTestOf( '?worlds=0', { storage, tab } ), null );
		// A returning browser keeps its half.
		assert.deepEqual( startTestOf( '', { storage, tab: store(), random: () => 0 } ), { arm: 'galaxy', first: true } );
		// Never a dev server test browser's.
		assert.equal( startTestOf( '', { skip: true, storage: store(), tab: store() } ), null );

	} );

} );

describe( 'fastStartFor: the globe half opens with a place pinned, one tap from driving', () => {

	test( 'a plain load on the Earth\'s globe, not the orrery, nor a link', () => {

		assert.equal( FAST_START, true );
		assert.equal( fastStartFor( '' ), true );
		assert.equal( fastStartFor( '?ref=instagram' ), true );
		assert.equal( fastStartFor( '', { orreryFirst: true } ), false );
		for ( const search of [ '?spot=monaco', '?at=1,2', '?challenge=x', '?party=abc', '?play=mars-tycoon', '?worlds=0', '?worlds=1', '?supporter=thanks' ] ) assert.equal( fastStartFor( search ), false, search );
		assert.equal( fastStartFor( '', { path: '/c/abc' } ), false );

	} );

	test( 'a test\'s browser on the dev server only by its seam', () => {

		assert.equal( fastStartFor( '', { dev: true, webdriver: true } ), false );
		assert.equal( fastStartFor( '', { dev: true, webdriver: true, seam: { on: true } } ), true );

	} );

	test( 'its spots are start spots', () => {

		for ( const id of FAST_SPOTS ) assert.ok( SPOTS.some( spot => spot.id === id ), id );

	} );

} );
