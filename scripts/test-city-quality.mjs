// npm run test:city-quality: City Drive's quality steps (src/drive-app/city/quality.js), fed made-up
// frame times: a slow phone steps down, a fast one up, one held to 30 frames a second stays sharp.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createQuality } from '../src/drive-app/city/quality.js';
import { createFloor, drawRatio, MOST_PIXELS } from '../src/drive-app/city/picture-size.js';

function phone( { drawn, bare = () => 1000 / 60, start = 1, best = 0, up = true, twoAtOnce = false, saved = null } ) {

	const on = [], kept = { value: saved };
	const names = [ 'sharp', 'crisp', 'grass', 'plain' ];
	const quality = createQuality( { steps: names.map( name => ( { name, down: () => on.push( name ), up: () => on.splice( on.indexOf( name ), 1 ) } ) ), start, best, up, twoAtOnce, fewest: up ? 50 : 45, store: { get: () => kept.value, set: v => { kept.value = v; } } } );
	let skipped = 0;
	return { quality, on, kept, get skipped() { return skipped; }, run( seconds, busy = false ) {

		for ( let t = 0; t < seconds; ) {

			if ( ! quality.drawing ) skipped ++;
			const ms = quality.drawing ? drawn( quality.level ) : bare();
			t += ms / 1000;
			quality.watch( ms / 1000, busy );

		}

	} };

}

test( 'a fast phone gets the sharper step, and keeps it for next time', () => {

	const p = phone( { drawn: () => 16.7 } );
	assert.equal( p.quality.level, 1 );
	p.run( 30 );
	assert.equal( p.quality.level, 0 );
	assert.deepEqual( p.on, [] );
	assert.equal( p.kept.value, 0 );

} );

test( 'a slow phone steps down till it\'s smooth, and stops there', () => {

	const p = phone( { drawn: level => level >= 3 ? 16.7 : 25 } );
	p.run( 40 );
	assert.equal( p.quality.level, 3 );
	assert.deepEqual( p.on, [ 'sharp', 'crisp', 'grass' ] );

} );

test( 'a step up that\'s too slow is tried less and less', () => {

	const p = phone( { drawn: level => level >= 1 ? 16.7 : 28 } );
	let tries = 0, was = 1;
	for ( let i = 0; i < 600; i ++ ) { p.run( 1 ); if ( p.quality.level < was ) tries ++; was = p.quality.level; }
	assert.ok( tries >= 2 && tries <= 6, `${ tries } tries in 10 minutes` );

} );

test( 'Low Power Mode: 30 a second whatever is drawn keeps its picture', () => {

	const p = phone( { drawn: () => 33.3, bare: () => 33.3 } );
	p.run( 300 );
	assert.equal( p.quality.heldTo30, true );
	assert.ok( p.quality.level <= 1, `level ${ p.quality.level }` );
	assert.ok( p.skipped < 60, `${ p.skipped } frames left undrawn in 5 minutes` );

} );

test( 'a phone that really needs 33 ms to draw still steps down', () => {

	const p = phone( { drawn: level => level >= 3 ? 16.7 : 33.3 } );
	p.run( 60 );
	assert.equal( p.quality.level, 3 );
	assert.equal( p.quality.heldTo30, false );

} );

test( 'out of Low Power Mode and too slow: noticed, and stepped down', () => {

	let capped = true;
	const p = phone( { drawn: () => capped ? 33.3 : 40, bare: () => capped ? 33.3 : 16.7 } );
	p.run( 30 );
	assert.equal( p.quality.heldTo30, true );
	capped = false;
	p.run( 30 );
	assert.ok( p.quality.level >= 2 );

} );

test( 'the odd long frame costs a computer nothing: only slow drawing does', () => {

	let n = 0;
	const hitching = phone( { up: false, start: 0, drawn: () => ++ n % 40 ? 16.7 : 380 } );
	hitching.run( 120 );
	assert.equal( hitching.quality.level, 0 );
	const slow = phone( { up: false, start: 0, drawn: level => level >= 2 ? 16.7 : ++ n % 20 ? 27 : 200 } );
	slow.run( 60 );
	assert.equal( slow.quality.level, 2 );

} );

test( 'loading isn\'t held against it', () => {

	const p = phone( { drawn: () => 60 } );
	p.run( 60, true );
	assert.equal( p.quality.level, 1 );

} );

test( 'a computer steps back up once it\'s smooth again', () => {

	let slow = true;
	const p = phone( { drawn: () => slow ? 30 : 16.7, start: 0 } );
	p.run( 7 );
	assert.ok( p.quality.level >= 1 );
	slow = false;
	p.run( 120 );
	assert.equal( p.quality.level, 0 );
	assert.deepEqual( p.on, [] );
	assert.equal( p.kept.value, 0 );

} );

test( 'a computer that starts from a kept step climbs all the way back', () => {

	const p = phone( { drawn: () => 16.7, start: 4 } );
	p.run( 90 );
	assert.equal( p.quality.level, 0 );

} );

test( 'a computer far too slow takes two steps at once', () => {

	const slow = phone( { drawn: level => level >= 4 ? 16.7 : 50, start: 0, twoAtOnce: true } ), little = phone( { drawn: level => level >= 1 ? 16.7 : 24, start: 0, twoAtOnce: true } );
	slow.run( 13 );
	assert.equal( slow.quality.level, 4 );
	little.run( 30 );
	assert.equal( little.quality.level, 1 );

} );

test( 'a picture that didn\'t fit in memory isn\'t gone back up to, however smooth it is', () => {

	const p = phone( { drawn: () => 16.7, best: 2, saved: 1 } );
	assert.equal( p.quality.level, 2 );
	p.run( 120 );
	assert.equal( p.quality.level, 2 );
	const held = phone( { drawn: () => 33.3, bare: () => 33.3, best: 2 } );
	held.run( 300 );
	assert.equal( held.quality.level, 2, 'nor in Low Power Mode' );

} );

test( 'out of memory again, two steps further down, for a week', () => {

	const map = new Map(), store = { getItem: k => map.get( k ) ?? null, setItem: ( k, v ) => map.set( k, v ) };
	let now = 1e12;
	const floor = createFloor( { store, steps: 6, now: () => now } );
	assert.equal( floor.get(), 0 );
	assert.deepEqual( [ floor.lower(), floor.lower(), floor.lower(), floor.lower() ], [ 2, 4, 6, 6 ] );
	assert.equal( floor.get(), 6 );
	now += 8 * 86400000;
	assert.equal( floor.get(), 0, 'a week on, from the top' );
	const shut = createFloor( { store: { getItem() { throw new Error(); }, setItem() { throw new Error(); } }, steps: 6 } );
	assert.equal( shut.get(), 0 );
	assert.equal( shut.lower(), 2, 'nowhere kept' );

} );

test( 'a tablet\'s picture is held to a size, a phone\'s and a computer\'s left as they were', () => {

	const at = ( width, height, device, ratio, most = MOST_PIXELS ) => drawRatio( ratio, { device, width, height, most } );
	assert.equal( at( 430, 932, 3, 2 ), 2, 'the biggest iPhone' );
	assert.equal( at( 834, 1194, 2, 1.5 ), 1.5, 'an 11 inch iPad as it starts' );
	for ( const [ width, height ] of [ [ 834, 1194 ], [ 1024, 1366 ], [ 1366, 1024 ] ] ) assert.ok( width * height * at( width, height, 2, 2 ) ** 2 <= MOST_PIXELS + 1 );
	assert.equal( at( 1920, 1080, 2, 1.5, Infinity ), 1.5, 'a computer' );
	assert.equal( at( 1440, 900, 1, 1.5 ), 1 );

} );
