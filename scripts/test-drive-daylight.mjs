// npm run test:drive-daylight: where the sun is for World Drive's day and night on the Earth
// (src/drive-app/sun-rules.js): the point it's over at a few known moments, how high it is in a few
// places' skies (sunrise and sunset times checked against NOAA's solar calculator, to a few minutes),
// and the share of the day's light and the golden hour through twilight.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { dayShare, goldenShare, subsolar, sunDirection, sunHeight } from '../src/drive-app/sun-rules.js';

const near = ( a, b, within, what ) => assert.ok( Math.abs( a - b ) <= within, `${ what }: ${ a } is not within ${ within } of ${ b }` );

test( 'the sun is over the Tropic of Capricorn at the December solstice and the equator at the equinox', () => {

	near( subsolar( Date.UTC( 2026, 11, 21, 12 ) ).lat, - 23.44, 0.05, 'December solstice' );
	near( subsolar( Date.UTC( 2026, 5, 21, 12 ) ).lat, 23.44, 0.05, 'June solstice' );
	near( subsolar( Date.UTC( 2026, 2, 20, 14, 46 ) ).lat, 0, 0.05, 'March equinox' );

} );

test( 'at 12:00 UTC the sun is over Greenwich, give or take the equation of time', () => {

	// Early November the sun runs ~16 min fast (east of 0°: lon −4°); mid-February ~14 min slow (+3.5°).
	near( subsolar( Date.UTC( 2026, 10, 3, 12 ) ).lon, - 4.1, 0.3, 'November 3' );
	near( subsolar( Date.UTC( 2026, 1, 11, 12 ) ).lon, 3.55, 0.3, 'February 11' );

} );

test( 'its way is a unit vector, toward the point it is over', () => {

	const at = Date.UTC( 2026, 11, 10, 21 );
	const [ x, y, z ] = sunDirection( at );
	near( Math.hypot( x, y, z ), 1, 1e-9, 'length' );
	const { lat, lon } = subsolar( at );
	near( sunHeight( lat, lon, at ), 90, 1e-6, 'straight overhead' );
	near( sunHeight( - lat, lon + 180, at ), - 90, 1e-6, 'straight under' );

} );

test( 'sunrise and sunset come when NOAA says', () => {

	// Vancouver, 2026-12-10: sunrise 07:57, sunset 16:15 PST (UTC−8).
	near( sunHeight( 49.28, - 123.12, Date.UTC( 2026, 11, 10, 15, 57 ) ), - 0.83, 0.5, 'Vancouver sunrise' );
	near( sunHeight( 49.28, - 123.12, Date.UTC( 2026, 11, 11, 0, 15 ) ), - 0.83, 0.5, 'Vancouver sunset' );
	// London, 2026-06-21: sunrise 04:43 BST (03:43 UTC).
	near( sunHeight( 51.5, - 0.13, Date.UTC( 2026, 5, 21, 3, 43 ) ), - 0.83, 0.5, 'London midsummer sunrise' );
	// Sydney midday in its summer: high up.
	assert.ok( sunHeight( - 33.87, 151.21, Date.UTC( 2026, 11, 21, 2 ) ) > 75 );

} );

test( 'the day\'s light eases through twilight, and the golden hour is round the horizon', () => {

	assert.equal( dayShare( - 10 ), 0 );
	assert.equal( dayShare( - 6 ), 0 );
	assert.equal( dayShare( 8 ), 1 );
	assert.equal( dayShare( 45 ), 1 );
	near( dayShare( 1 ), 0.5, 1e-9, 'halfway' );
	for ( let h = - 7; h < 9; h += 0.5 ) assert.ok( dayShare( h + 0.5 ) >= dayShare( h ) );
	assert.equal( goldenShare( 0 ), 1 );
	assert.equal( goldenShare( 20 ), 0 );
	assert.equal( goldenShare( - 8 ), 0 );
	assert.ok( goldenShare( 10 ) > 0 && goldenShare( 10 ) < 1 );

} );
