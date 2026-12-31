// npm run test:city-hold-up: what keeps City Drive on its feet: a frame's part that fails (hold-up.js),
// a page the browser killed coming back to its spot, City Drive's address, map tiles asked for again
// (place.js), how much of the next squares is held (outskirts.js), and walls packed small (tiles.js).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { BufferAttribute } from 'three';
import { carryOn } from '../src/drive-app/city/graphics-lost.js';
import { ARMS, LIGHT_STEPS, trialArm } from '../src/drive-app/city/trial.js';
import { OPEN_STAGES, livedBucket, systemOf } from '../src/drive-app/stats-protocol.js';
import { createGuard, keepSpot, keepStage, lastSpot, lastStage, watchWait } from '../src/drive-app/city/hold-up.js';
import { fetchAgain } from '../src/drive-app/fetch-again.js';
import { farAs, hasRoom, letGo, reachOf } from '../src/drive-app/city/outskirts.js';
import { steadily } from '../src/drive-app/city/place.js';
import { pack } from '../src/drive-app/city/tiles.js';
import { REGIONS } from '../src/drive-app/city/regions.js';
import { CITY_PROBLEMS, METRICS, whyFailed } from '../src/drive-app/stats-protocol.js';

const quietly = run => { const { error } = console; console.error = () => {}; try { return run(); } finally { console.error = error; } };
const store = () => { const kept = new Map(); return { kept, getItem: k => kept.get( k ) ?? null, setItem: ( k, v ) => kept.set( k, String( v ) ), removeItem: k => kept.delete( k ) }; };

test( 'a part of the frame that throws is told of once, and what comes after still runs', () => quietly( () => {

	const told = [], guard = createGuard( name => told.push( name ) );
	let drawn = 0;
	for ( let i = 0; i < 5; i ++ ) { guard( 'traffic', () => { throw new Error( 'no cars' ); } ); guard( 'picture', () => { drawn ++; } ); }
	assert.deepEqual( told, [ 'traffic' ] );
	assert.equal( drawn, 5 );
	assert.equal( guard.failed.get( 'traffic' ), 5 );
	assert.equal( guard( 'answer', () => 7 ), 7 );

} ) );

const HREF = 'https://worlddrive.app/city/?place=40.71278,-74.00597&name=New+York&go=1';
const HERE = { lat: 40.7, lon: - 74, heading: 90, east: 120.4, north: - 300, place: true, inside: true, ride: 'go-kart' };
function tab( { hidden = false, here = HERE } = {} ) {

	const doc = new EventTarget(), page = new EventTarget(), storage = store();
	Object.defineProperty( doc, 'hidden', { get: () => hidden } );
	page.location = { href: HREF };
	const stop = keepSpot( { storage, where: () => here, every: 1e6, now: () => 1000, page, doc } );
	doc.dispatchEvent( new Event( 'visibilitychange' ) );
	stop();
	return { storage, page };

}

test( 'a page killed mid-drive comes back to its spot, and is counted; one left the usual way isn\'t', () => {

	const { storage } = tab();
	assert.deepEqual( lastSpot( { storage, href: HREF, now: 5000 } ), { here: HERE, waiting: null, killed: true, kills: 1, opening: false, lived: 0 } );
	assert.deepEqual( lastSpot( { storage, href: HREF, now: 6000 } ), { here: null, waiting: null, killed: false, kills: 1, opening: false, lived: null } );
	const left = tab();
	left.page.dispatchEvent( new Event( 'pagehide' ) );
	assert.deepEqual( lastSpot( { storage: left.storage, href: HREF, now: 5000 } ), { here: null, waiting: null, killed: false, kills: 0, opening: false, lived: null } );
	// Let go of while another app was open: back to the spot, but no crash. Another place asked for: that one.
	assert.deepEqual( lastSpot( { storage: tab( { hidden: true } ).storage, href: HREF, now: 5000 } ), { here: HERE, waiting: null, killed: false, kills: 0, opening: false, lived: 0 } );
	assert.equal( lastSpot( { storage: tab().storage, href: 'https://worlddrive.app/city/', now: 5000 } ).here, null );
	assert.equal( lastSpot( { storage: tab().storage, href: HREF, now: 1e9 } ).here, null );
	// Closed while it was still opening: which city it was, and no spot to go back to.
	assert.deepEqual( lastSpot( { storage: tab( { here: { waiting: 'vancouver' } } ).storage, href: HREF, now: 5000 } ), { here: null, waiting: 'vancouver', killed: true, kills: 1, opening: true, lived: 0 } );
	// No storage at all (private mode).
	assert.deepEqual( lastSpot( { storage: null, href: HREF } ), { here: null, waiting: null, killed: false, kills: 0, opening: false, lived: null } );
	for ( const key of [ 'page_killed', 'script_failed', 'load_stuck' ] ) assert.ok( CITY_PROBLEMS.includes( key ), key );

} );

test( 'carrying on opens City Drive, never the globe, whatever the address had become', () => {

	const lost = 'https://worlddrive.app/?place=40.71278,-74.00597&name=New+York&go=1';
	const inside = new URL( carryOn( new URL( lost ), HERE ) );
	assert.equal( inside.pathname, '/city/' );
	assert.deepEqual( [ 'place', 'at', 'go', 'ride' ].map( k => inside.searchParams.get( k ) ), [ '40.71278,-74.00597', '120,-300,90', '1', 'go-kart' ] );
	// (Short of memory: a place built round the spot, not the whole square again.)
	const lighter = new URL( carryOn( new URL( lost ), HERE, { small: true } ) ).searchParams;
	assert.equal( lighter.get( 'place' ), `${ HERE.lat.toFixed( 5 ) },${ HERE.lon.toFixed( 5 ) }` );
	assert.equal( lighter.get( 'at' ).slice( 0, 4 ), '0,0,' );
	const past = new URL( carryOn( new URL( lost ), { ...HERE, inside: false } ) );
	assert.deepEqual( [ past.pathname, past.searchParams.get( 'place' ), past.searchParams.get( 'at' ) ], [ '/city/', '40.70000,-74.00000', '0,0,90' ] );
	assert.equal( new URL( carryOn( new URL( lost ), null ) ).pathname, '/city/' );
	assert.equal( carryOn( new URL( HREF ), null ), HREF );
	// A whole listed city: the same spot in it, or on a phone that couldn't hold it, a small place round there.
	const listed = new URL( 'https://worlddrive.app/city/?city=vancouver' ), downtown = { ...HERE, place: false, city: 'vancouver', name: 'Vancouver' };
	const whole = new URL( carryOn( new URL( listed ), downtown ) ).searchParams, small = new URL( carryOn( new URL( listed ), downtown, { small: true } ) ).searchParams;
	assert.deepEqual( [ whole.get( 'city' ), whole.get( 'at' ), whole.get( 'place' ) ], [ 'vancouver', '120,-300,90', null ] );
	assert.deepEqual( [ small.get( 'city' ), small.get( 'at' ), small.get( 'place' ), small.get( 'name' ), small.get( 'go' ) ], [ null, '0,0,90', '40.70000,-74.00000', 'Vancouver', '1' ] );
	assert.match( readFileSync( new URL( '../src/drive-app/city/main.js', import.meta.url ), 'utf8' ), /replaceState\( null, '', `\/city\/\?/ );

} );

test( 'a map tile that fails or hangs is asked for again, and given up on in the end', async () => {

	let asked = 0, opened = 0;
	assert.equal( await steadily( async () => { if ( ++ asked < 3 ) throw new Error( 'dropped' ); return 'tile'; }, { again: () => opened ++, pause: 1 } ), 'tile' );
	assert.deepEqual( [ asked, opened ], [ 3, 2 ] );
	let hung = 0;
	assert.equal( await steadily( () => ++ hung < 2 ? new Promise( () => {} ) : Promise.resolve( 'late' ), { patience: 20, pause: 1 } ), 'late' );
	await assert.rejects( steadily( async () => { throw new Error( 'gone' ); }, { pause: 1 } ), /gone/ );

} );

test( 'squares behind are let go, and over the room the furthest first, never what\'s near', () => {

	const at = ( far, bytes = 10 ) => ( { away: far, far, bytes } ), fars = squares => squares.map( s => s.far );
	assert.deepEqual( fars( letGo( [ at( 0 ), at( 1200 ), at( 1500 ) ], 1000, 100 ) ), [ 1500 ] );
	assert.deepEqual( fars( letGo( [ at( 0, 60 ), at( 900, 50 ), at( 400, 30 ) ], 1000, 100 ) ), [ 900 ] );
	assert.deepEqual( letGo( [ at( 0, 90 ), at( 200, 90 ) ], 1000, 100 ), [] );

} );

test( 'a square there\'s no room for isn\'t made, only to be let go of', () => {

	const at = ( far, bytes ) => ( { away: far, far, bytes } );
	const held = [ at( 0, 40 ), at( 300, 40 ) ];
	assert.equal( hasRoom( at( 900, 40 ), held, 100 ), false );
	assert.equal( hasRoom( at( 900, 15 ), held, 100 ), true );
	// (One well further off makes way, and what's at hand is made whatever it takes.)
	assert.equal( hasRoom( at( 300, 40 ), [ at( 0, 40 ), at( 900, 40 ) ], 100 ), true );
	assert.equal( hasRoom( at( 100, 40 ), held, 100 ), true );
	// Whatever's asked for is still there once it's made.
	for ( const far of [ 300, 600, 900 ] ) for ( const bytes of [ 10, 30, 50 ] ) {

		const all = [ at( 0, 40 ), at( 500, 30 ), at( 800, 20 ) ], next = at( far, bytes );
		if ( hasRoom( next, all, 100 ) ) assert.ok( ! letGo( [ ...all, next ], 1000, 100 ).includes( next ), `${ far } ${ bytes }` );

	}

} );

test( 'what\'s behind counts as further off than what\'s ahead, but not what\'s near', () => {

	assert.equal( farAs( 1000, 0, 1500, 0, 0.5 ), 1000 );
	assert.equal( farAs( 1000, 0, - 1500, 0, 0.5 ), 2000 );
	assert.equal( farAs( 1000, 1500, 0, 90, 0.5 ), 1000 );
	assert.equal( farAs( 200, 0, - 900, 0, 0.5 ), 200 );

} );

test( 'a wall\'s colour and facade are packed small, and read back the same', () => {

	const facade = [ 40000, 996, - 7, 64200, 3, 9, 512, 0, - 1 ], tint = [ 0, 0.5, 1, 0.2, 0.21, 0.22, 1, 1, 1 ];
	const packed = pack( { position: new BufferAttribute( new Float32Array( [ 0, 0, 0, 1, 0, 0, 0, 1, 0 ] ), 3 ), facade: new BufferAttribute( new Float32Array( facade ), 3 ), tint: new BufferAttribute( new Float32Array( tint ), 3 ) }, new Uint32Array( [ 0, 1, 2 ] ) );
	const { facade: f, tint: t } = packed.attributes;
	assert.ok( f.array instanceof Uint16Array && t.array instanceof Uint8Array && t.normalized && ! f.normalized );
	for ( let i = 0; i < 3; i ++ ) {

		// (As walls.js's shader turns the third back.)
		const z = f.getZ( i );
		assert.deepEqual( [ f.getX( i ), f.getY( i ), z > 32767.5 ? z - 65536 : z ], facade.slice( i * 3, i * 3 + 3 ) );
		for ( const [ k, v ] of [ t.getX( i ), t.getY( i ), t.getZ( i ) ].entries() ) assert.ok( Math.abs( v - tint[ i * 3 + k ] ) <= 0.5 / 255 + 1e-6 );

	}

	// A plain piece (no picture, its cell a share of 1) goes smaller still.
	const bare = pack( { position: packed.attributes.position, facade: new BufferAttribute( new Float32Array( [ 0, 0, 9, 0, 0, 9, 0, 0, 9 ] ), 3 ), cell: new BufferAttribute( new Float32Array( [ 0, 0, 0, 0.5, 1, 0.9 ] ), 2 ) }, new Uint32Array( [ 0, 1, 2 ] ) ).attributes;
	assert.ok( bare.facade.array instanceof Uint8Array && bare.cell.array instanceof Uint16Array && bare.cell.itemSize === 2 );
	assert.deepEqual( [ bare.facade.getX( 2 ), bare.facade.getY( 2 ), bare.facade.getZ( 2 ) ], [ 0, 0, 9 ] );
	for ( const [ i, v ] of [ 0, 0, 0, 0.5, 1, 0.9 ].entries() ) assert.ok( Math.abs( bare.cell.getComponent( i >> 1, i % 2 ) - v ) < 1e-5 );
	// (And one with a picture keeps its cell whole.)
	assert.ok( pack( { position: packed.attributes.position, cell: new BufferAttribute( new Float32Array( [ 0, 0, 3.02, 1, 0, 1 ] ), 2 ) }, new Uint32Array( [ 0, 1, 2 ] ) ).attributes.cell.array instanceof Float32Array );

	// Out of range, it's left as it was.
	assert.ok( pack( { position: packed.attributes.position, facade: new BufferAttribute( new Float32Array( [ 0.5, 0, 0, 0, 0, 0, 0, 0, 0 ] ), 3 ) }, new Uint32Array( [ 0, 1, 2 ] ) ).attributes.facade.array instanceof Float32Array );

} );

test( 'an opening that goes quiet says so, once told, and stops saying it when something\'s heard', async () => {

	const made = [], body = { append: el => made.push( el ) };
	const doc = { hidden: false, body, createElement: () => ( { setAttribute() {}, addEventListener( _, run ) { this.click = run; }, append( ...parts ) { this.parts = parts; }, remove() { made.splice( made.indexOf( this ), 1 ); } } ) };
	let told = 0, again = 0;
	const waiting = watchWait( { again: () => again ++, told: () => told ++, after: 3, every: 5, doc } );
	const rest = ms => new Promise( done => setTimeout( done, ms ) );
	await rest( 60 );
	assert.equal( made.length, 1 );
	made[ 0 ].parts[ 1 ].click();
	assert.equal( again, 1 );
	waiting.heard();
	assert.equal( made.length, 0 );
	await rest( 60 );
	assert.equal( made.length, 1 );
	assert.equal( told, 1 );
	waiting.stop();
	await rest( 60 );
	assert.equal( made.length, 0 );

} );

test( 'a file that never answers is asked for again, and given up on in the end', async () => {

	let asked = 0;
	const silent = ( url, { signal } ) => new Promise( ( _, reject ) => { asked ++; signal.addEventListener( 'abort', () => reject( new Error( 'aborted' ) ) ); } );
	await assert.rejects( fetchAgain( '/a', { patience: 5, fetcher: silent } ) );
	assert.equal( asked, 3 );
	asked = 0;
	assert.equal( await fetchAgain( '/a', { patience: 5, fetcher: ( url, options ) => asked ? 'here' : silent( url, options ) } ), 'here' );

} );

test( 'why a place didn\'t open, and where in the world something went wrong, are counted no nearer than that', () => {

	assert.equal( whyFailed( new Error( 'the map took too long' ) ), 'slow' );
	assert.equal( whyFailed( new TypeError( 'Load failed' ) ), 'connection' );
	assert.equal( whyFailed( new TypeError( 'Failed to fetch' ) ), 'connection' );
	assert.equal( whyFailed( new TypeError( 'Failed to fetch' ), false ), 'offline' );
	assert.equal( whyFailed( new Error( 'the city answered 404' ) ), 'server' );
	assert.equal( whyFailed( new Error( 'Bad response code: 503' ) ), 'server' );
	assert.equal( whyFailed( new TypeError( 'x is not a function' ) ), 'page' );
	assert.equal( whyFailed( new RangeError( 'Out of memory' ) ), 'memory' );
	assert.equal( whyFailed( new RangeError( 'Array buffer allocation failed' ) ), 'memory' );
	assert.equal( whyFailed( new RangeError( 'Invalid array length' ) ), 'memory' );
	assert.equal( whyFailed( new Error( 'stopped' ) ), 'stopped' );
	const { city_problem_on: on, city_problem_in: within, city_in: part } = METRICS;
	assert.equal( on.key( 'phone page_killed' ), 'phone page_killed' );
	assert.equal( on.key( 'phone' ), null );
	for ( const region of Object.keys( REGIONS ) ) { assert.equal( part.key( region ), region ); assert.equal( within.key( `page_killed ${ region }` ), `page_killed ${ region }` ); }
	for ( const bad of [ 'page_killed', 'page_killed 49.28,-123.12', 'other vancouver', 'page_killed vancouver 5', null ] ) assert.equal( within.key( bad ), null, String( bad ) );
	assert.equal( part.key( '49.28' ), null );

} );

test( 'a crash is counted by the kind of phone and how long the page had been open', () => {

	assert.equal( systemOf( { agent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)', touches: 5 } ), 'iphone' );
	assert.equal( systemOf( { agent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', touches: 5 } ), 'ipad' );
	assert.equal( systemOf( { agent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)' } ), 'other' );
	assert.equal( systemOf( { agent: 'Mozilla/5.0 (Linux; Android 14)' } ), 'android' );
	assert.deepEqual( [ 4, 30, 119, 600 ].map( livedBucket ), [ 'under 30 s', '30-120 s', '30-120 s', 'over 10 min' ] );
	assert.equal( METRICS.city_crash_after.key( 'iphone closed 30-120 s' ), 'iphone closed 30-120 s' );
	assert.equal( METRICS.city_crash_after.key( 'iphone closed 3 s' ), null );

} );

test( 'a phone builds no squares past the first till the ride is on its way to them', () => {

	const still = { flying: false, range: 1100, speed: 0 };
	// (The first square is 2,200 m at most on a phone: its edges 1,100 m from the middle.)
	assert.equal( reachOf( { ...still, small: true } ), 500 );
	assert.equal( reachOf( { ...still, small: true, speed: 60 } ), 1500 );
	assert.equal( reachOf( { ...still, small: false } ), 1300 );
	assert.equal( reachOf( { ...still, small: true, flying: true } ), 1800 );

} );

test( 'the step a closed page had got to is read once by the next one', () => {

	const kept = new Map(), storage = { getItem: key => kept.get( key ) ?? null, setItem: ( key, value ) => kept.set( key, value ), removeItem: key => kept.delete( key ) };
	assert.equal( lastStage( { storage } ), null );
	keepStage( { storage, stage: 'map' } );
	keepStage( { storage, stage: 'buildings' } );
	assert.equal( lastStage( { storage } ), 'buildings' );
	assert.equal( lastStage( { storage } ), null );
	assert.equal( lastStage( { storage: null } ), null );
	keepStage( { storage: null, stage: 'map' } );
	for ( const stage of OPEN_STAGES ) assert.equal( METRICS.city_killed_at.key( `iphone ${ stage }` ), `iphone ${ stage }` );
	assert.equal( METRICS.city_killed_at.key( 'iphone somewhere' ), null );

} );

test( 'every step of the loading bar is one the count takes', () => {

	const main = readFileSync( new URL( '../src/drive-app/city/main.js', import.meta.url ), 'utf8' );
	const steps = [ ...main.matchAll( /(?:await stage\( [\d.]+, '[^']*', |reached\( )'([^']*)'/g ) ].map( m => m[ 1 ] );
	assert.deepEqual( new Set( steps ), new Set( OPEN_STAGES ) );

} );

test( 'half of iPhones are picked for the lighter start, once', () => {

	const kept = new Map(), storage = { getItem: key => kept.get( key ) ?? null, setItem: ( key, value ) => kept.set( key, value ) };
	assert.equal( trialArm( { system: 'android', storage } ), null );
	assert.equal( kept.size, 0 );
	assert.equal( trialArm( { system: 'iphone', storage, random: () => 0.7 } ), 'light' );
	assert.equal( trialArm( { system: 'iphone', storage, random: () => 0.1 } ), 'light' );
	kept.clear();
	assert.equal( trialArm( { system: 'iphone', storage, random: () => 0.1 } ), 'usual' );
	assert.equal( trialArm( { system: 'iphone', storage: null } ), null );
	assert.ok( LIGHT_STEPS > 1 );
	for ( const arm of ARMS ) for ( const what of [ 'opened', 'closed', 'closed first look', 'lost' ] ) assert.equal( METRICS.city_trial.key( `${ arm } ${ what }` ), `${ arm } ${ what }` );

} );
