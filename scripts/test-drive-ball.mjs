// The ball arena on Ceres's points (src/drive-app/ball-rules.js): hits, big kicks, air touches and
// goals as tricks, kicks' lengths, and the frame's degrees. `npm run test:drive-ball` (its physics:
// `npm run test:drive-ball-arena`).

import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { POINTS, TRICKS, hitTricks, kickStep, latLonOf, localOf, newTally } from '../src/drive-app/ball-rules.js';
import { TRICK } from '../worker/drive/scores.js';

const resting = ( x = 0, y = 0 ) => ( { x, y, z: 2.6, vx: 0, vy: 0, vz: 0, grounded: true } );

describe( 'the frame', () => {

	test( 'metres to degrees and back', () => {

		const origin = { lat: 20, lon: 120 };
		const [ lat, lon ] = latLonOf( origin, 470000, 300, - 200 );
		const back = localOf( origin, 470000, lat, lon );
		assert.ok( Math.abs( back.x - 300 ) < 1e-6 && Math.abs( back.y + 200 ) < 1e-6 );

	} );

} );

describe( 'points', () => {

	test( 'a soft touch is worth nothing; a hit, a big kick and an air touch are tricks', () => {

		const tally = newTally();
		assert.deepEqual( hitTricks( tally, { speed: 2 }, false, 0 ), [] );
		assert.deepEqual( hitTricks( tally, { speed: 8 }, false, 0 ), [ { name: TRICKS.hit, points: POINTS.hit } ] );
		tally.time += 1;
		assert.deepEqual( hitTricks( tally, { speed: 25 }, false, 0 ), [ { name: TRICKS.big, points: POINTS.big } ] );
		tally.time += 1;
		assert.deepEqual( hitTricks( tally, { speed: 8 }, true, 3 ), [ { name: TRICKS.air, points: POINTS.air } ] );

	} );

	test( 'hits too close together are counted but paid once', () => {

		const tally = newTally();
		assert.equal( hitTricks( tally, { speed: 8 }, false, 0 ).length, 1 );
		tally.time += POINTS.gap / 2;
		assert.equal( hitTricks( tally, { speed: 8 }, false, 0 ).length, 0 );
		assert.equal( tally.touches, 2 );

	} );

	test( 'a kick ends where the ball rests or is hit again; the longest is kept', () => {

		const tally = newTally( 50 );
		const ball = resting();
		assert.equal( kickStep( tally, ball, true ), null );
		Object.assign( ball, { x: 30, vx: 0 } );
		assert.equal( kickStep( tally, ball, false ), 30 );
		assert.equal( tally.longest, 50 );
		kickStep( tally, ball, true );
		Object.assign( ball, { x: 130, vx: 5 } );
		assert.equal( kickStep( tally, ball, false ), null, 'still rolling' );
		assert.equal( kickStep( tally, ball, true ), 100, 'hit again' );
		assert.equal( tally.longest, 100 );

	} );

	test( 'the Worker lets every trick name through', () => {

		for ( const name of Object.values( TRICKS ) ) assert.match( name, TRICK );
		assert.doesNotMatch( 'Goal!', TRICK );

	} );

} );
