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
	for ( let i = 0; i < 1000; i ++ ) quality.frame( ( 22 + 5 * ( i % 4 ) ) / 1000, true );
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

// A browser held to 30 frames a second (an iPhone's Low Power Mode), its frames a little early or late.
const held = ( quality, seconds, ms = 33.3 ) => {

	for ( let t = 0, i = 0; t < seconds; t += ms / 1000, i ++ ) quality.frame( ( ms + [ 0, 1.2, - 0.8, 0.4, - 1.1 ][ i % 5 ] ) / 1000, true );

};

test( 'a phone with no glow or contact shading steps down only in pixels', () => {

	store.clear();
	const quality = createQuality( { renderer: fakeRenderer( 1.5 ), top: 1.5, effects: false } );
	assert.deepEqual( quality.steps.map( s => s.ratio ), [ 1.5, 1.25, 1 ] );

} );

test( 'held to 30 a second whatever is drawn, it goes back to the sharpness it had and stays there', () => {

	store.clear();
	const renderer = fakeRenderer( 1.5 );
	const quality = createQuality( { renderer, top: 1.5, effects: false } );
	held( quality, 12 );
	assert.equal( quality.level, 0 );
	assert.equal( renderer.ratio, 1.5 );
	assert.ok( Math.abs( quality.held - 33.3 ) < 1.5 );
	assert.equal( store.get( 'world-drive.quality' ), '0' );
	const steps = new Set();
	for ( let i = 0; i < 60; i ++ ) {

		held( quality, 1 );
		steps.add( quality.level );

	}
	assert.deepEqual( [ ...steps ], [ 0 ] );
	// Out of Low Power Mode, 60 a second is what's wanted again.
	run( quality, 16.7, 10 );
	assert.equal( quality.held, null );
	assert.equal( quality.level, 0 );
	slowTillDown( quality );
	assert.equal( quality.level, 1 );

} );

test( 'a phone kept at the bottom by an earlier visit held to 30 a second comes back up', () => {

	store.clear();
	store.set( 'world-drive.quality', '2' );
	const quality = createQuality( { renderer: fakeRenderer( 1.5 ), top: 1.5, effects: false } );
	assert.equal( quality.step.ratio, 1 );
	held( quality, 5 );
	assert.equal( quality.level, 0 );
	held( quality, 30 );
	assert.equal( quality.level, 0 );

} );

test( 'a GPU that fewer pixels do help keeps the step that is smooth', () => {

	store.clear();
	const renderer = fakeRenderer( 1.5 );
	const quality = createQuality( { renderer, top: 1.5, effects: false } );
	// 25 ms a frame at 1.5 pixels a point, by how many pixels there are, shown at the screen's next turn.
	const draw = seconds => {

		for ( let t = 0; t < seconds; ) {

			const ms = Math.ceil( 25 * ( renderer.ratio / 1.5 ) ** 2 / 16.7 ) * 16.7;
			quality.frame( ms / 1000, true );
			t += ms / 1000;

		}

	};
	draw( 10 );
	assert.equal( quality.held, null );
	// (17.4 ms at 1.25, still two turns; 11.1 at 1.)
	assert.equal( quality.step.ratio, 1 );

} );

test( 'held to 30 a second and too slow even for that at the top, it settles where it keeps the pace', () => {

	store.clear();
	const renderer = fakeRenderer( 1.5 );
	const quality = createQuality( { renderer, top: 1.5, effects: false } );
	const draw = seconds => {

		for ( let t = 0; t < seconds; ) {

			const ms = renderer.ratio > 1.3 ? 50 : 33.3;
			quality.frame( ms / 1000, true );
			t += ms / 1000;

		}

	};
	// (Down to the bottom, back up, and down one again; the next try of the top is later.)
	draw( 25 );
	assert.equal( quality.step.ratio, 1.25 );
	assert.ok( quality.held );

} );

test( 'slow frames of every length are not a pace the browser holds to', () => {

	store.clear();
	const quality = createQuality( { renderer: fakeRenderer( 1.5 ), top: 1.5, effects: false } );
	for ( let i = 0; i < 1500; i ++ ) quality.frame( ( 20 + 7 * ( i % 5 ) ) / 1000, true );
	assert.equal( quality.held, null );
	assert.equal( quality.step.ratio, 1 );

} );
