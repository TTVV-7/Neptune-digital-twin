// npm run test:sky-pick: the time of day and the weather picked on the real 3D Earth
// (src/drive-app/sky-pick-rules.js): the sun where it should be at each pick, all over the world and
// the year, and each weather one that can be drawn.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { TIMES, WEATHERS, timeOf } from '../src/drive-app/sky-pick-rules.js';
import { sunHeight } from '../src/drive-app/sun-rules.js';
import { lookOf } from '../src/drive-app/weather-rules.js';

const PLACES = { Vancouver: [ 49.28, - 123.12 ], Paris: [ 48.86, 2.35 ], Sydney: [ - 33.86, 151.21 ], Quito: [ - 0.18, - 78.47 ], Fiji: [ - 17.8, 178 ], Samoa: [ - 13.8, - 172 ], Tromsø: [ 69.65, 18.96 ], Longyearbyen: [ 78.22, 15.65 ] };
const MINUTE = 60e3;

test( 'the sun is where the pick says, everywhere, whatever the time and season', () => {

	for ( const [ name, [ lat, lon ] ] of Object.entries( PLACES ) ) for ( const month of [ 0, 3, 5, 8, 11 ] ) for ( const hour of [ 1, 9, 17, 23 ] ) {

		const now = Date.UTC( 2026, month, 21, hour ), height = id => sunHeight( lat, lon, timeOf( id, lat, lon, now ) ), what = `${ name } ${ month } ${ hour }`;
		assert.ok( height( 'day' ) > 8, `${ what } day ${ height( 'day' ) }` );
		assert.ok( height( 'night' ) < - 10, `${ what } night ${ height( 'night' ) }` );
		for ( const [ id, way ] of [ [ 'sunset', - 1 ], [ 'dawn', 1 ] ] ) {

			const at = timeOf( id, lat, lon, now );
			assert.ok( Math.abs( sunHeight( lat, lon, at ) - 4 ) < 2, `${ what } ${ id } ${ height( id ) }` );
			assert.ok( ( sunHeight( lat, lon, at + 10 * MINUTE ) - sunHeight( lat, lon, at ) ) * way > 0, `${ what } ${ id } the right way` );

		}

	}

} );

test( 'today\'s, where today has one', () => {

	const now = Date.UTC( 2026, 11, 26, 7 );
	for ( const { id } of TIMES.slice( 1 ) ) assert.ok( Math.abs( timeOf( id, 49.28, - 123.12, now ) - now ) <= 24 * 60 * MINUTE, id );

} );

test( 'each weather has a look; real and clear have no answer of their own', () => {

	for ( const { id, answer } of WEATHERS ) {

		if ( [ 'live', 'clear' ].includes( id ) ) assert.equal( answer, undefined );
		else assert.ok( lookOf( answer ).fog.far > 0, id );

	}

	assert.ok( lookOf( WEATHERS.find( w => w.id === 'rain' ).answer ).rain > 0 );
	assert.ok( lookOf( WEATHERS.find( w => w.id === 'snow' ).answer ).snow > 0 );
	assert.ok( lookOf( WEATHERS.find( w => w.id === 'fog' ).answer ).fog.far >= 250 );

} );
