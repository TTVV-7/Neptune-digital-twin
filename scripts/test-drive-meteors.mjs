// npm run test:drive-meteors: meteor showers in the Earth's night sky (src/drive-app/meteor-rules.js;
// docs/world-drive.md, "Meteor showers"), in node.

import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { SHOWERS, awayFrom, inViewPerSecond, meteorWords, radiantSky, ratesAt, showersAt, solarLongitude, streakOf } from '../src/drive-app/meteor-rules.js';

const at = iso => Date.parse( iso );
const VANCOUVER = [ 49.28, - 123.12 ];
const SYDNEY = [ - 33.87, 151.21 ];

describe( 'The showers', () => {

	test( 'the sun\'s longitude: 0 at the March equinox, 90 at the June solstice', () => {

		const march = solarLongitude( at( '2027-03-20T20:25Z' ) );
		assert.ok( march < 0.05 || march > 359.95, String( march ) );
		assert.ok( Math.abs( solarLongitude( at( '2027-06-21T14:11Z' ) ) - 90 ) < 0.05 );

	} );

	test( 'the Geminids peak on 14 December 2026 (early, UTC), the Perseids on 12-13 August, the Quadrantids round 3-4 January; none in early March', () => {

		const geminids = showersAt( at( '2026-12-14T06:00Z' ) )[ 0 ];
		assert.equal( geminids.shower.name, 'Geminids' );
		assert.ok( geminids.level > 0.98 );
		assert.ok( showersAt( at( '2026-12-12T06:00Z' ) )[ 0 ].level < 0.5 );
		assert.equal( showersAt( at( '2027-08-12T18:00Z' ) )[ 0 ].shower.name, 'Perseids' );
		assert.equal( showersAt( at( '2027-01-04T00:00Z' ) )[ 0 ].shower.name, 'Quadrantids' );
		assert.deepEqual( showersAt( at( '2027-03-05T06:00Z' ) ), [] );

	} );

	test( 'every shower is in the table once with a radiant and a speed', () => {

		assert.equal( new Set( SHOWERS.map( s => s.id ) ).size, SHOWERS.length );
		for ( const s of SHOWERS ) assert.ok( s.ra >= 0 && s.ra < 360 && Math.abs( s.dec ) <= 90 && s.speed > 10 && s.zhr > 0 );

	} );

} );

describe( 'Where to look', () => {

	const geminids = SHOWERS.find( s => s.id === 'geminids' );

	test( 'from Vancouver the Geminids\' radiant rises in the east in the evening and is high in the south after midnight; it\'s down by day', () => {

		// 10 PM, 2 AM and 2 PM Vancouver time.
		const evening = radiantSky( geminids, ...VANCOUVER, at( '2026-12-14T06:00Z' ) );
		assert.ok( evening.height > 25 && evening.height < 55, JSON.stringify( evening ) );
		assert.ok( evening.way > 60 && evening.way < 110, JSON.stringify( evening ) );
		const late = radiantSky( geminids, ...VANCOUVER, at( '2026-12-14T10:00Z' ) );
		assert.ok( late.height > 65 && late.way > 150 && late.way < 210, JSON.stringify( late ) );
		assert.ok( radiantSky( geminids, ...VANCOUVER, at( '2026-12-14T22:00Z' ) ).height < 0 );

	} );

	test( 'the rate goes by the radiant\'s height and the dark: none by day, none with it down, more higher up', () => {

		const evening = ratesAt( ...VANCOUVER, at( '2026-12-14T06:00Z' ), 1 );
		const late = ratesAt( ...VANCOUVER, at( '2026-12-14T10:00Z' ), 1 );
		assert.ok( late.showers[ 0 ].rate > evening.showers[ 0 ].rate );
		assert.ok( late.showers[ 0 ].rate <= 150 );
		assert.equal( ratesAt( ...VANCOUVER, at( '2026-12-14T06:00Z' ), 0 ).total, 0 );
		assert.equal( ratesAt( ...VANCOUVER, at( '2026-12-14T22:00Z' ), 1 ).showers[ 0 ].rate, 0 );
		// A quiet night: the sporadic ones only.
		const quiet = ratesAt( ...VANCOUVER, at( '2027-03-05T08:00Z' ), 1 );
		assert.ok( quiet.total > 0 && quiet.showers.length === 0 );

	} );

	test( 'in view: a few a minute at the Geminids\' peak, one every few minutes on a quiet night', () => {

		const peak = inViewPerSecond( ratesAt( ...VANCOUVER, at( '2026-12-14T10:00Z' ), 1 ).total ) * 60;
		const quiet = inViewPerSecond( ratesAt( ...VANCOUVER, at( '2027-03-05T08:00Z' ), 1 ).total ) * 60;
		assert.ok( peak > 2 && peak < 8, String( peak ) );
		assert.ok( quiet > 0.1 && quiet < 0.5, String( quiet ) );

	} );

	test( 'the chip names the shower, its rate and the way to the radiant; nothing on a quiet night or by day', () => {

		assert.equal( meteorWords( ratesAt( ...VANCOUVER, at( '2026-12-14T06:00Z' ), 1 ) ), '☄️ Geminids at their peak: ~100 an hour, from the E' );
		assert.equal( meteorWords( ratesAt( ...VANCOUVER, at( '2027-03-05T08:00Z' ), 1 ) ), '' );
		assert.equal( meteorWords( ratesAt( ...VANCOUVER, at( '2026-12-14T06:00Z' ), 0 ) ), '' );
		// From Sydney the Geminids sit low in the north.
		const sydney = meteorWords( ratesAt( ...SYDNEY, at( '2026-12-14T15:00Z' ), 1 ) );
		assert.match( sydney, /^☄️ Geminids.*from the N/ );

	} );

} );

describe( 'Streaks', () => {

	test( 'a meteor runs away from its radiant, along the sky', () => {

		const r = [ 0, 0, 1 ];
		const p = [ Math.sin( 0.5 ), 0, Math.cos( 0.5 ) ];
		const d = awayFrom( p, r );
		assert.ok( Math.abs( Math.hypot( ...d ) - 1 ) < 1e-9 );
		assert.ok( Math.abs( d[ 0 ] * p[ 0 ] + d[ 2 ] * p[ 2 ] ) < 1e-9 );
		assert.ok( d[ 2 ] < 0 && d[ 0 ] > 0 );
		assert.equal( awayFrom( r, r ), null );

	} );

	test( 'short near the radiant, long 90° off; a fast shower\'s cross the sky faster', () => {

		assert.ok( streakOf( 5, 35, 0.5 ).length < streakOf( 90, 35, 0.5 ).length );
		const slow = streakOf( 60, 35, 0.5 ), fast = streakOf( 60, 70, 0.5 );
		assert.ok( fast.time < slow.time );
		assert.ok( slow.time > 0.2 && slow.time < 3 );

	} );

} );
