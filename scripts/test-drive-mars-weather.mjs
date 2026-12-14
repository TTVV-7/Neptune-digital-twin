// npm run test:drive-mars-weather: Mars's dust devils and dust storms' rules (src/drive-app/mars-weather-rules.js;
// docs/world-drive.md, "Mars's dust devils and dust storms"), in node.

import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { DEVIL, chipOf, devilSeason, devilsNear, dustSeason, inDevil, marsLs, seasonName, stormAt } from '../src/drive-app/mars-weather-rules.js';

const MARS = 3389500;
const at = iso => Date.parse( iso );

describe( 'Mars\'s season', () => {

	test( 'Ls from the date, against known dates', () => {

		// Mars year 38 began (Ls 0) on 2024-11-12; the 2018 planet-wide storm began at Ls ~186 on 2018-05-30.
		const near = ( a, b, within ) => Math.min( Math.abs( a - b ), 360 - Math.abs( a - b ) ) <= within;
		assert.ok( near( marsLs( at( '2024-11-12T12:00Z' ) ), 0, 1 ), marsLs( at( '2024-11-12T12:00Z' ) ) );
		assert.ok( near( marsLs( at( '2018-05-30T12:00Z' ) ), 185, 2 ), marsLs( at( '2018-05-30T12:00Z' ) ) );
		// And Mars year 37's start, one Mars year (686.97 days) before 38's: 2022-12-26.
		assert.ok( near( marsLs( at( '2022-12-26T00:00Z' ) ), 0, 1 ), marsLs( at( '2022-12-26T00:00Z' ) ) );

	} );

	test( 'season names by hemisphere; dusty season round perihelion; devils in each hemisphere\'s summer', () => {

		assert.equal( seasonName( 35, 18 ), 'spring' );
		assert.equal( seasonName( 35, - 4 ), 'autumn' );
		assert.equal( seasonName( 270, - 40 ), 'summer' );
		assert.ok( dustSeason( 251 ) > 0.99 && dustSeason( 71 ) < 0.01 );
		assert.ok( devilSeason( 120, 40 ) > 0.95 && devilSeason( 300, 40 ) < 0.2 );
		assert.ok( devilSeason( 300, - 40 ) > 0.95 && devilSeason( 120, - 40 ) < 0.2 );

	} );

} );

describe( 'Dust storms', () => {

	test( 'more of Mars under a storm in the dusty season than out of it, never most of it', () => {

		const share = ms => {

			let stormy = 0, all = 0;
			for ( let lat = - 80; lat <= 80; lat += 5 ) for ( let lon = - 180; lon < 180; lon += 5 ) {

				all ++;
				if ( stormAt( lat, lon, ms ) > 0.25 ) stormy ++;

			}

			return stormy / all;

		};
		// Several days each, to average out.
		const mean = days => days.reduce( ( a, d ) => a + share( d ), 0 ) / days.length;
		const out = mean( [ 0, 1, 2, 3, 4 ].map( n => at( '2026-12-13T00:00Z' ) + n * 86400000 * 3 ) );
		const in_ = mean( [ 0, 1, 2, 3, 4 ].map( n => at( '2028-03-01T00:00Z' ) + n * 86400000 * 3 ) );
		assert.ok( marsLs( at( '2028-03-01T00:00Z' ) ) > 230 && marsLs( at( '2028-03-01T00:00Z' ) ) < 270 );
		assert.ok( out > 0.03 && out < 0.2, `out of season ${ out }` );
		assert.ok( in_ > out * 1.4 && in_ < 0.4, `in season ${ in_ }, out ${ out }` );

	} );

	test( 'the same for everyone, and it comes and goes smoothly', () => {

		const ms = at( '2026-12-13T05:00Z' );
		assert.equal( stormAt( 10, 20, ms ), stormAt( 10, 20, ms ) );
		// Over a minute and 1 km, it hardly changes.
		for ( let lat = - 60; lat <= 60; lat += 7 ) for ( let lon = - 170; lon < 180; lon += 13 ) {

			assert.ok( Math.abs( stormAt( lat, lon, ms ) - stormAt( lat, lon, ms + 60000 ) ) < 0.05 );
			assert.ok( Math.abs( stormAt( lat, lon, ms ) - stormAt( lat + 0.017, lon, ms ) ) < 0.05 );

		}

	} );

} );

describe( 'Dust devils', () => {

	const ms = at( '2026-12-13T05:00Z' );

	test( 'found round the car, nearest first, sized as Mars\'s are, the same for everyone', () => {

		const devils = devilsNear( 18.44, 77.45, ms, { radius: MARS } );
		assert.ok( devils.length > 3, devils.length );
		assert.deepEqual( devils, devilsNear( 18.44, 77.45, ms, { radius: MARS } ) );
		for ( let n = 1; n < devils.length; n ++ ) assert.ok( devils[ n ].away >= devils[ n - 1 ].away );
		for ( const d of devils ) {

			assert.ok( d.away <= DEVIL.within );
			assert.ok( d.radius >= DEVIL.radius[ 0 ] && d.radius <= DEVIL.radius[ 1 ] );
			assert.ok( d.height >= DEVIL.height[ 0 ] && d.height <= DEVIL.height[ 1 ] );
			assert.ok( d.strength >= 0 && d.strength <= 1 );

		}

	} );

	test( 'each moves smoothly downwind, and grows in and dies away', () => {

		const [ first ] = devilsNear( 18.44, 77.45, ms, { radius: MARS } );
		const later = devilsNear( 18.44, 77.45, ms + 1000, { radius: MARS } ).find( d => d.id === first.id );
		if ( later ) {

			const moved = Math.hypot( ( later.lat - first.lat ) * MARS * Math.PI / 180, ( later.lon - first.lon ) * MARS * Math.PI / 180 * Math.cos( first.lat * Math.PI / 180 ) );
			assert.ok( moved < 15, `moved ${ moved } m in a second` );

		}

		// Over its life: faint at the start and the end, strong in the middle.
		const grow = [];
		for ( let s = 0; s < DEVIL.life * 3; s += 5 ) {

			const d = devilsNear( 18.44, 77.45, ms + s * 1000, { radius: MARS } ).find( d => d.id === first.id );
			if ( d ) grow.push( d.strength );

		}

		assert.ok( Math.max( ...grow ) > 0.9 );

	} );

	test( 'none under a storm', () => {

		// Find a stormy place, then look for devils born there.
		let place = null;
		for ( let lat = - 60; lat <= 60 && ! place; lat += 3 ) for ( let lon = - 180; lon < 180 && ! place; lon += 3 ) if ( stormAt( lat, lon, ms ) > 0.9 ) place = [ lat, lon ];
		assert.ok( place, 'a storm somewhere' );
		const devils = devilsNear( ...place, ms, { radius: MARS, within: 1500 } );
		assert.equal( devils.length, 0, JSON.stringify( devils ) );

	} );

	test( 'driven into: in its core, it strong enough, not high over it', () => {

		const devil = { radius: 20, height: 800, strength: 1 };
		assert.equal( inDevil( devil, 5, 5 ), true );
		assert.equal( inDevil( devil, 40, 0 ), false );
		assert.equal( inDevil( { ...devil, strength: 0.2 }, 0, 0 ), false );
		assert.equal( inDevil( devil, 0, 0, 600 ), false );

	} );

	test( 'the chip: a storm first, else the nearest devil\'s way and distance', () => {

		assert.equal( chipOf( { storm: 0.9, devil: null, ls: 35, lat: - 4 } ), '🌪️ Dust storm · thick · Mars autumn, Ls 35°' );
		assert.equal( chipOf( { storm: 0, devil: { away: 640, bearing: 50 }, ls: 35, lat: 18 } ), '🌪️ Dust devil 640 m NE · drive into it for a boost' );
		assert.equal( chipOf( { storm: 0, devil: { away: 1530, bearing: 182 }, ls: 35, lat: 18 } ), '🌪️ Dust devil 1.5 km S · drive into it for a boost' );
		assert.equal( chipOf( { storm: 0.1, devil: null, ls: 35, lat: 18 } ), null );

	} );

} );
