// npm run test:drive-moon-strikes: meteorite strikes on the Moon's rules (src/drive-app/moon-strikes-rules.js;
// docs/world-drive.md, "Meteorite strikes on the Moon"), in node.

import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { STRIKE, chipOf, reached, showerAt, strikesNear } from '../src/drive-app/moon-strikes-rules.js';

const MOON = 1737400;
const at = iso => Date.parse( iso );

describe( 'Meteor showers', () => {

	test( 'the Geminids peak on 14 December, the Perseids on 12 August; none in early March', () => {

		assert.equal( showerAt( at( '2026-12-14T12:00Z' ) ).name, 'Geminids' );
		assert.ok( showerAt( at( '2026-12-14T12:00Z' ) ).factor > 3.9 );
		assert.ok( showerAt( at( '2026-12-13T02:00Z' ) ).factor > 1.5 && showerAt( at( '2026-12-13T02:00Z' ) ).factor < showerAt( at( '2026-12-14T12:00Z' ) ).factor );
		assert.equal( showerAt( at( '2027-08-12T12:00Z' ) ).name, 'Perseids' );
		assert.deepEqual( showerAt( at( '2027-03-05T12:00Z' ) ), { name: null, factor: 1 } );
		// Across New Year: the Quadrantids.
		assert.equal( showerAt( at( '2027-01-03T12:00Z' ) ).name, 'Quadrantids' );

	} );

} );

describe( 'Strikes', () => {

	// A spread of times, for the averages.
	const times = Array.from( { length: 60 }, ( _, n ) => at( '2027-03-05T00:00Z' ) + n * 37000 );

	test( 'found round the car, nearest first, only fresh ones, the same for everyone', () => {

		const ms = times[ 7 ];
		const strikes = strikesNear( 0.67, 23.47, ms, { radius: MOON } );
		assert.deepEqual( strikes, strikesNear( 0.67, 23.47, ms, { radius: MOON } ) );
		for ( let n = 1; n < strikes.length; n ++ ) assert.ok( strikes[ n ].away >= strikes[ n - 1 ].away );
		for ( const s of strikes ) {

			assert.ok( s.away <= STRIKE.within );
			assert.ok( s.age >= 0 && s.age <= Math.max( STRIKE.fresh, STRIKE.lasts ) );
			assert.ok( s.size >= STRIKE.size[ 0 ] && s.size <= STRIKE.size[ 1 ] );

		}

	} );

	test( 'about one fresh strike in reach at a time on a quiet day; several times as many in a shower', () => {

		const mean = ( factor ) => times.reduce( ( n, ms ) => n + strikesNear( 10, - 20, ms, { radius: MOON, factor } ).length, 0 ) / times.length;
		const quiet = mean( 1 ), shower = mean( 4 );
		assert.ok( quiet > 0.4 && quiet < 3, `quiet ${ quiet }` );
		assert.ok( shower > quiet * 2.5, `shower ${ shower }, quiet ${ quiet }` );

	} );

	test( 'a strike keeps its place and its time as the clock goes on, and is gone once it\'s cold', () => {

		let first = null;
		for ( const ms of times ) {

			first = strikesNear( 10, - 20, ms, { radius: MOON } ).find( s => s.age < 10 );
			if ( first ) break;

		}

		assert.ok( first, 'a new strike' );
		const later = strikesNear( 10, - 20, first.at + 40000, { radius: MOON } ).find( s => s.id === first.id );
		assert.ok( later );
		assert.equal( later.lat, first.lat );
		assert.equal( later.at, first.at );
		assert.equal( strikesNear( 10, - 20, first.at + ( Math.max( STRIKE.fresh, STRIKE.lasts ) + 5 ) * 1000, { radius: MOON } ).find( s => s.id === first.id ), undefined );

	} );

	test( 'reached: on its crater, while it\'s fresh, not in its first second', () => {

		const strike = { age: 20, size: 1 };
		assert.equal( reached( strike, 10, 10 ), true );
		assert.equal( reached( strike, 40, 0 ), false );
		assert.equal( reached( { ...strike, age: 0.5 }, 0, 0 ), false );
		assert.equal( reached( { ...strike, age: STRIKE.fresh + 1 }, 0, 0 ), false );

	} );

	test( 'the chip: the nearest fresh crater, its time left, and the shower', () => {

		assert.equal( chipOf( { strike: { away: 640, bearing: 200, age: 30 }, shower: { name: null, factor: 1 } } ), '☄️ Fresh meteorite crater 640 m S · 60 s to reach it for a boost' );
		assert.equal( chipOf( { strike: { away: 1240, bearing: 90, age: 10 }, shower: { name: 'Geminids', factor: 3.6 } } ), '☄️ Fresh meteorite crater 1.2 km E · 80 s to reach it for a boost · Geminids on: 4× the strikes' );
		assert.equal( chipOf( { strike: null, shower: { name: 'Geminids', factor: 1.76 } } ), '☄️ Geminids on: 1.8× the strikes on the Moon' );
		assert.equal( chipOf( { strike: null, shower: { name: null, factor: 1 } } ), null );

	} );

} );
