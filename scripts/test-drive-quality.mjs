// quality.js: the steps a slow computer is taken down, and back up.
import test from 'node:test';
import assert from 'node:assert/strict';

const store = new Map();
globalThis.localStorage = { getItem: k => store.get( k ) ?? null, setItem: ( k, v ) => store.set( k, String( v ) ) };
globalThis.document = { hidden: false };
const { createQuality, glowSamples, multisample } = await import( '../src/drive-app/quality.js' );

function fakeRenderer( ratio ) {

	return { ratio, getPixelRatio() { return this.ratio; }, setPixelRatio( r ) { this.ratio = r; }, getContext() { return {}; } };

}

// Slow frames (30 ms) till it steps down, for at most 10 s.
function slowTillDown( quality ) {

	const from = quality.level;
	for ( let t = 0; t < 10 && quality.level === from; t += 0.03 ) quality.frame( 0.03, true );

}

// Frames at `ms` each for `seconds`.
function run( quality, ms, seconds ) {

	for ( let t = 0; t < seconds; t += ms / 1000 ) quality.frame( ms / 1000, true );

}

test( 'a Retina screen takes no multisampling; a 1.5 one 2 samples; a plain one its own', () => {

	assert.equal( multisample( 2 ), false );
	assert.equal( multisample( 1 ), true );
	assert.equal( glowSamples( 2, 4 ), 0 );
	assert.equal( glowSamples( 1.5, 4 ), 2 );
	assert.equal( glowSamples( 1, 4 ), 4 );
	assert.equal( glowSamples( 1, 2 ), 2 );

} );

test( 'smooth frames keep the top step; slow ones step down, fewer pixels first', () => {

	store.clear();
	const steps = [];
	const renderer = fakeRenderer( 2 );
	const quality = createQuality( { renderer, top: 2, apply: step => steps.push( step ) } );
	run( quality, 16.7, 30 );
	assert.equal( quality.level, 0 );
	assert.equal( renderer.ratio, 2 );
	slowTillDown( quality );
	assert.equal( quality.level, 1 );
	assert.equal( renderer.ratio, 1.75 );
	assert.equal( quality.step.ao, true );
	// Kept for the next visit.
	assert.equal( store.get( 'world-drive.quality' ), '1' );
	run( quality, 30, 30 );
	assert.equal( quality.step.ratio, 1 );
	assert.equal( quality.step.glow, false );

} );

test( 'a loading hitch now and then is not slow', () => {

	store.clear();
	const quality = createQuality( { renderer: fakeRenderer( 2 ), top: 2 } );
	for ( let i = 0; i < 1200; i ++ ) quality.frame( i % 40 === 0 ? 0.2 : 0.0167, true );
	assert.equal( quality.level, 0 );

} );

test( 'smooth again, a step back up is tried, and waits longer after it proved slow', () => {

	store.clear();
	const quality = createQuality( { renderer: fakeRenderer( 2 ), top: 2 } );
	slowTillDown( quality );
	assert.equal( quality.level, 1 );
	run( quality, 16.7, 30 );
	assert.equal( quality.level, 0 );
	// Slow there again: down, and now twice as long smooth before trying again.
	slowTillDown( quality );
	assert.equal( quality.level, 1 );
	run( quality, 16.7, 40 );
	assert.equal( quality.level, 1 );
	run( quality, 16.7, 12 );
	assert.equal( quality.level, 0 );

} );

test( 'a phone at 1.5 has only its own steps; the globe and a hidden tab are not watched', () => {

	store.clear();
	const quality = createQuality( { renderer: fakeRenderer( 1.5 ), top: 1.5 } );
	assert.deepEqual( quality.steps.map( s => s.ratio ), [ 1.5, 1.5, 1.25, 1.25, 1 ] );
	for ( let i = 0; i < 600; i ++ ) quality.frame( 0.05, false );
	assert.equal( quality.level, 0 );

} );

test( "'high' in this browser turns the watching off", () => {

	store.clear();
	store.set( 'world-drive.quality', 'high' );
	const quality = createQuality( { renderer: fakeRenderer( 2 ), top: 2 } );
	run( quality, 40, 20 );
	assert.equal( quality.level, 0 );
	assert.equal( quality.watching, false );

} );
