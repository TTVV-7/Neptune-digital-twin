// npm run test:drive-quick: the globe's quick row (places.js's quickPlaces): six places, the next
// six each time the page is opened, and round again.
import test from 'node:test';
import assert from 'node:assert/strict';
import { QUICK_PLACES, QUICK_SHOWN, quickPlaces } from '../src/drive-app/places.js';

const kept = new Map();
const store = { getItem: key => kept.get( key ) ?? null, setItem: ( key, value ) => kept.set( key, value ) };
const labels = run => run.map( one => one.label );

test( 'every quick place has somewhere to fly to and its own label', () => {

	assert.equal( QUICK_PLACES.length % QUICK_SHOWN, 0 );
	assert.equal( new Set( labels( QUICK_PLACES ) ).size, QUICK_PLACES.length );
	for ( const { label, place } of QUICK_PLACES ) assert.ok( place?.name && place.region && Number.isFinite( place.lat ) && Number.isFinite( place.lon ), label );

} );

test( 'each opening shows the next run, and round again', () => {

	globalThis.localStorage = store;
	kept.clear();
	const runs = QUICK_PLACES.length / QUICK_SHOWN;
	const seen = [];
	for ( let i = 0; i < runs; i ++ ) seen.push( ...labels( quickPlaces() ) );
	assert.deepEqual( seen, labels( QUICK_PLACES ) );
	assert.deepEqual( labels( quickPlaces() ), labels( QUICK_PLACES ).slice( 0, QUICK_SHOWN ) );
	kept.set( 'world-drive.quick-next', 'nonsense' );
	assert.deepEqual( labels( quickPlaces() ), labels( QUICK_PLACES ).slice( 0, QUICK_SHOWN ) );

} );

test( 'without storage, a run at random', () => {

	delete globalThis.localStorage;
	assert.deepEqual( labels( quickPlaces( () => 0.999 ) ), labels( QUICK_PLACES ).slice( - QUICK_SHOWN ) );

} );
