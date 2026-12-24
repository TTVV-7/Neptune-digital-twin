// Osaka and Kyoto in City Drive: their landmarks' models and places (icon-places.js), their regions (regions.js), their
// trees, and Kyoto's streets without wires (kyoto-plan.js).
// node --test scripts/test-city-kyoto-osaka.mjs
import assert from 'node:assert/strict';
import { existsSync, statSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { ICON_PLACES, standOf } from '../src/drive-app/city/icon-places.js';
import { QUIET } from '../src/drive-app/city/kyoto-quiet.js';
import { planKyoto } from '../src/drive-app/city/kyoto-plan.js';
import { placeLook } from '../src/drive-app/city/looks.js';
import { KERBS } from '../src/drive-app/city/new-york-plan.js';
import { japanese, lookOf, REGIONS, regionAt } from '../src/drive-app/city/regions.js';
import { BAYS, FLOORS } from '../src/drive-app/city/walls.js';

const at = ( lat, lon, reach ) => ICON_PLACES.filter( i => Math.abs( i.lat - lat ) < reach && Math.abs( i.lon - lon ) < reach );
const CITIES = { osaka: at( 34.67, 135.48, 0.09 ), kyoto: at( 35.0, 135.77, 0.06 ) };
const file = path => fileURLToPath( new URL( `../drive/public/cities/kit/${ path }`, import.meta.url ) );
const run = steps => { let step = steps.next(); while ( ! step.done ) step = steps.next(); return step.value; };

test( 'each landmark has its model, light enough to load, in its own city', () => {

	assert.deepEqual( [ CITIES.osaka.length, CITIES.kyoto.length ], [ 13, 21 ] );
	for ( const [ region, icons ] of Object.entries( CITIES ) ) for ( const { id, as = id, lat, lon } of icons ) {

		assert.equal( regionAt( lat, lon ), region, id );
		assert.ok( existsSync( file( `icons/${ as }.glb` ) ), id );
		assert.ok( statSync( file( `icons/${ as }.glb` ) ).size < 700_000, `${ id }: ${ statSync( file( `icons/${ as }.glb` ) ).size }` );

	}

} );

test( 'a drive to see one begins facing it, and clear of it', () => {

	for ( const { id, heading, stand, size } of [ ...CITIES.osaka, ...CITIES.kyoto ].filter( icon => ! icon.as ) ) {

		const { at: [ e, n ], heading: way } = standOf( { heading, stand }, 0, 0 ), [ x, z, tx = 0, tz = 0 ] = stand, a = heading * Math.PI / 180;
		const toward = Math.atan2( tx * Math.sin( a ) + tz * Math.cos( a ) - e, tx * Math.cos( a ) - tz * Math.sin( a ) - n ) * 180 / Math.PI;
		assert.ok( Math.abs( ( way - toward + 540 ) % 360 - 180 ) < 1, `${ id } looks ${ way }, it's at ${ toward }` );
		assert.ok( Math.abs( x ) > size[ 0 ] / 2 + 3 || Math.abs( z ) > size[ 1 ] / 2 + 3, `${ id } from ${ x }, ${ z }` );

	}

} );

test( 'both have their own region, trees and real heights, and Nagoya has neither', () => {

	assert.equal( regionAt( 35.1709, 136.8815 ), 'japan' );
	assert.ok( japanese( 'osaka' ) && japanese( 'kyoto' ) && ! japanese( 'japan' ) );
	for ( const [ lat, lon, name ] of [ [ 34.6687, 135.5013, 'Osaka' ], [ 35.0037, 135.7751, 'Kyoto' ] ] ) {

		const look = placeLook( lat, lon );
		assert.equal( look.name, name );
		for ( const list of [ look.street, look.park, look.forest ] ) assert.ok( Math.abs( list.reduce( ( sum, [ , share ] ) => sum + share, 0 ) - 1 ) < 0.011 );

	}

} );

test( 'only a small low building in Kyoto is a wooden townhouse', () => {

	const style = ( area, top, i ) => lookOf( 'kyoto', { made: 'plain', kind: '', subtype: '', material: '', h: i * 7919 * 131, area, top, floors: Math.round( top / 3 ) } ).style;
	const share = ( area, top ) => Array.from( { length: 80 }, ( _, i ) => style( area, top, i ) ).filter( s => s === 'machiya' ).length;
	assert.equal( share( 220, 16 ), 0 );
	assert.equal( share( 900, 7 ), 0 );

} );

test( 'no pole stands down the old streets of Kyoto that have none', () => {

	const [ [ a, b ] ] = QUIET, north = 111195, east = north * Math.cos( a[ 0 ] * Math.PI / 180 ), to = [ ( b[ 1 ] - a[ 1 ] ) * east, ( b[ 0 ] - a[ 0 ] ) * north ];
	const poles = origin => {

		const put = [], net = { edges: [ { id: 1, length: Math.hypot( ...to ), width: 5, trim: [ 4, 4 ], middle: { p: [ 0, 0, ...to ] } } ] };
		run( planKyoto( { city: { origin }, net, corners: [], rules: { ...KERBS.kyoto, poles: 1, walls: 0, banners: 0, cycles: 0 }, put: kind => put.push( kind ), stand: () => null, clear: () => true, taken: { free: () => true }, roomFrom: () => 1, road: () => false } ) );
		return put.length;

	};
	assert.equal( poles( a ), 0 );
	assert.ok( poles( [ a[ 0 ] + 0.02, a[ 1 ] - 0.03 ] ) > 1 );

} );

test( 'every wall with a width and a height of its own is one some region uses (two names run together in a merge are none)', () => {

	const used = JSON.stringify( REGIONS );
	for ( const name of Object.keys( { ...BAYS, ...FLOORS } ) ) assert.ok( used.includes( `"${ name }"` ), name );
	assert.ok( BAYS.machiya && FLOORS.machiya );

} );
