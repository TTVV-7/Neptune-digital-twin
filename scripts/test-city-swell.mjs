// The sea's waves and the boats' wakes, as numbers (src/drive-app/city/swell.js).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createTrail, heightFor, POINTS, shoreShare, swellAt, TRAILS, wakeAt } from '../src/drive-app/city/swell.js';

// The highest and lowest the water comes over a stretch of sea and a while.
const range = height => {

	let low = Infinity, high = - Infinity;
	for ( let t = 0; t < 30; t += 1.7 ) for ( let x = - 200; x < 200; x += 5 ) for ( let z = - 200; z < 200; z += 5 ) {

		const h = swellAt( x, z, t, height );
		low = Math.min( low, h );
		high = Math.max( high, h );

	}

	return [ low, high ];

};

test( 'a calm sea rolls a little, a storm throws up big waves', () => {

	const [ calmLow, calmHigh ] = range( heightFor( 0 ) ), [ low, high ] = range( heightFor( 15 ) );
	assert.ok( calmHigh > 0.08 && calmHigh < 0.4, `calm ${ calmHigh }` );
	assert.ok( high > 3 && high < 4.3, `storm ${ high }` );
	assert.ok( calmLow < 0 && low < - 2, 'troughs as well as crests' );
	assert.ok( heightFor( 60 ) <= 3.4, 'no higher than a storm' );

} );

test( 'none of it at the shore, all of it out in the open', () => {

	assert.equal( shoreShare( - 5 ), 0 );
	assert.equal( shoreShare( 3 ), 0 );
	assert.equal( shoreShare( 96 ), 1 );

} );

test( 'a boat leaves two ridges that open out behind it', () => {

	const trail = createTrail(), packed = new Float32Array( TRAILS * POINTS * 4 ).fill( - 1 );
	let t = 0;
	for ( ; t < 8; t += 1 / 60 ) trail.update( t, 12 * t, 0, 12, 2.4 );
	assert.ok( trail.pack( t, packed ) );
	// Across the wake 40 m back: where the water stands highest is well off its line, and further off further back.
	const ridge = back => {

		let best = 0, at = 0;
		for ( let z = 0; z < 40; z += 0.25 ) {

			const h = wakeAt( 12 * t - back, z, packed );
			if ( h > best ) best = h, at = z;
			assert.ok( Math.abs( h - wakeAt( 12 * t - back, - z, packed ) ) < 1e-6, 'alike both sides' );

		}

		return [ at, best ];

	};

	const [ near, tall ] = ridge( 20 ), [ far, low ] = ridge( 60 );
	assert.ok( near > 4 && far > near + 5, `ridge at ${ near } m, then ${ far } m` );
	assert.ok( tall > 0.08 && tall < 0.7 && low < tall, `heights ${ tall }, ${ low }` );
	assert.equal( wakeAt( 12 * t - 20, near, packed, 0 ), 0, 'left out for the boat that made it' );
	assert.ok( Math.abs( wakeAt( 12 * t + 30, 0, packed ) ) < 0.01, 'nothing ahead of it' );

} );

test( 'a wake dies away once the boat stops, and a jump joins nothing', () => {

	const trail = createTrail(), packed = new Float32Array( TRAILS * POINTS * 4 ).fill( - 1 );
	let t = 0;
	for ( ; t < 5; t += 0.1 ) trail.update( t, 10 * t, 0, 10, 2.4 );
	for ( ; t < 16; t += 0.1 ) trail.update( t, 50, 0, 0, 2.4 );
	assert.equal( trail.pack( t, packed ), null );
	for ( let u = t; u < t + 2; u += 0.1 ) trail.update( u, 10 * ( u - t ), 0, 10, 2.4 );
	for ( let u = t + 2; u < t + 4; u += 0.1 ) trail.update( u, 5000 + 10 * ( u - t ), 0, 10, 2.4 );
	trail.pack( t + 4, packed );
	assert.ok( Math.abs( wakeAt( 2500, 0, packed ) ) < 1e-6 );

} );
