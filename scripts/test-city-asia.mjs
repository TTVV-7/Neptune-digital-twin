// Dubai, Hong Kong, Singapore and Seoul in City Drive: their landmarks' models and places (icon-places.js), their
// regions, trees and ground, their street things (asia-plan.js, asia-kit.js) and what's driven there (fleet-asia.js).
// node --test scripts/test-city-asia.mjs
import assert from 'node:assert/strict';
import { existsSync, statSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { BoxGeometry, BufferAttribute } from 'three';
import { CITY_HITS } from '../src/drive-app/city-board.js';
import '../src/drive-app/city/asia-kit.js';
import { planAsia } from '../src/drive-app/city/asia-plan.js';
import { flatLand } from '../src/drive-app/city/flats.js';
import { fleetFor } from '../src/drive-app/city/fleet.js';
import { ICON_PLACES, partOf, standOf } from '../src/drive-app/city/icon-places.js';
import { ICONS } from '../src/drive-app/city/landmarks.js';
import { placeLook } from '../src/drive-app/city/looks.js';
import { shapeOf } from '../src/drive-app/city/new-york-kit.js';
import { KERBS } from '../src/drive-app/city/new-york-plan.js';
import { asian, regionAt } from '../src/drive-app/city/regions.js';

const near = ( lat, lon ) => ICON_PLACES.filter( i => Math.abs( i.lat - lat ) < 0.25 && Math.abs( i.lon - lon ) < 0.25 );
const CITIES = { dubai: near( 25.17, 55.24 ), hongkong: near( 22.29, 114.16 ), singapore: near( 1.29, 103.855 ), seoul: near( 37.55, 127 ) }, ALL = Object.values( CITIES ).flat();
const file = path => fileURLToPath( new URL( `../drive/public/cities/kit/${ path }`, import.meta.url ) );

test( 'each landmark has its model, light enough to load, and its own name', () => {

	assert.deepEqual( Object.values( CITIES ).map( list => list.length ), [ 13, 16, 15, 18 ] );
	assert.equal( new Set( ALL.map( i => i.id ) ).size, ALL.length );
	for ( const { id, as = id } of ALL ) {

		assert.ok( ICONS.includes( as ), as );
		assert.ok( existsSync( file( `icons/${ as }.glb` ) ), as );
		assert.ok( statSync( file( `icons/${ as }.glb` ) ).size < 400_000, `${ as }: ${ statSync( file( `icons/${ as }.glb` ) ).size }` );

	}

	for ( const sheet of [ 'dubai-signs', 'hk-signs', 'sg-signs', 'seoul-signs' ] ) assert.ok( statSync( file( `${ sheet }.webp` ) ).size < 400_000 && statSync( file( `${ sheet }-small.webp` ) ).size < 200_000, sheet );

} );

test( 'a drive to see one begins facing it, and far enough off', () => {

	for ( const { id, heading, stand } of ALL ) {

		assert.ok( stand && ( stand[ 0 ] || stand[ 1 ] ), `${ id } has a stand` );
		const { at: [ e, n ], heading: way } = standOf( { heading, stand }, 0, 0 ), [ , , tx = 0, tz = 0 ] = stand, a = heading * Math.PI / 180;
		const toward = Math.atan2( tx * Math.sin( a ) + tz * Math.cos( a ) - e, tx * Math.cos( a ) - tz * Math.sin( a ) - n ) * 180 / Math.PI;
		assert.ok( Math.abs( ( way - toward + 540 ) % 360 - 180 ) < 1, `${ id } looks ${ way }, it's at ${ toward }` );
		assert.ok( Math.hypot( e, n ) > 25, `${ id } from ${ Math.hypot( e, n ) } m` );

	}

	for ( const icon of ALL ) assert.ok( ! partOf( icon, 900, 900, 500 ), icon.id );

} );

test( 'the four have regions and trees of their own, and their neighbours don\'t', () => {

	for ( const [ lat, lon, region, name ] of [ [ 25.1972, 55.2744, 'dubai', 'Dubai' ], [ 22.2830, 114.1592, 'hongkong', 'Hong Kong' ], [ 1.2868, 103.8545, 'singapore', 'Singapore' ], [ 37.5759, 126.9768, 'seoul', 'Seoul' ] ] ) {

		assert.equal( regionAt( lat, lon ), region );
		assert.ok( asian( region ) );
		const look = placeLook( lat, lon );
		assert.equal( look.name, name );
		for ( const list of [ look.street, look.park, look.forest, ...( look.avenues ?? [] ).map( a => a.street ) ] ) {

			const sum = list.reduce( ( all, [ , share ] ) => all + share, 0 );
			assert.ok( Math.abs( sum - 1 ) < 0.12, `${ name }: ${ sum }` );

		}

	}

	assert.ok( [ [ 35.1796, 129.0756 ], [ 24.4539, 54.3773 ], [ 23.1291, 113.2644 ], [ 35.6586, 139.7454 ] ].every( at => ! asian( regionAt( ...at ) ) ) );

} );

test( 'the reclaimed shores lie flat, with the hills behind them as they were', () => {

	const hk = flatLand( 'hongkong' ), sg = flatLand( 'singapore' );
	assert.ok( hk( 22.2838, 114.1590, 40 ) < 8 );
	assert.equal( hk( 22.2711, 114.1500, 390 ), 390 );
	assert.ok( sg( 1.2838, 103.8591, 25 ) < 8 );
	assert.equal( hk( 22.2838, 114.1590, 2 ), 2 );
	assert.equal( flatLand( 'london' ), null );

} );

test( 'the stalls stand before a front, never in the road, and nothing on a street too wide or too narrow', () => {

	const run = ( wide, room ) => {

		const put = [], net = { edges: Array.from( { length: 12 }, ( _, id ) => ( { id, length: 200, width: wide, trim: [ 5, 5 ], middle: { p: [ 0, id * 100, 200, id * 100 ] } } ) ) };
		const steps = planAsia( { net, corners: [], rules: KERBS.hongkong, put: ( kind, e, n ) => put.push( { kind, e, n: n - Math.round( n / 100 ) * 100 } ), stand: () => null, clear: () => true, taken: { free: () => true }, roomFrom: () => room, road: () => false, small: false } );
		while ( ! steps.next().done );
		return put;

	};

	const stalls = run( 9, 3 );
	assert.ok( stalls.length > 15 && stalls.every( ( { kind, n } ) => kind.startsWith( 'hkstall' ) && Math.abs( n ) > 4.5 + 0.5 ), `${ stalls.length }` );
	assert.equal( run( 20, 3 ).length, 0 );
	assert.equal( run( 9, 0.6 ).length, 0 );
	assert.equal( run( 9, 20 ).length, 0 );

} );

test( 'the street things are light, plainer from far off, and score by names the board knows', () => {

	for ( const name of [ 'hkstall0', 'hkstall1', 'hkstall2', 'hkrail', 'hkbin', 'sgbin', 'kopi0', 'sgtrough', 'dxbtrough', 'pocha', 'bunsik', 'dxbstop' ] ) {

		const close = shapeOf( name ).attributes.position.count / 3, far = shapeOf( `${ name }-far` ).attributes.position.count / 3;
		assert.ok( far <= close && close < 1500, `${ name }: ${ close }, ${ far }` );

	}

	for ( const name of [ 'Market stall', 'Railing', 'Litter bin', 'Coffee table', 'Flower trough', 'Street-food tent', 'Snack cart', 'Bus shelter' ] ) assert.ok( CITY_HITS.has( name ), name );

} );

test( 'each has its own taxi with a sign on its roof, two of them two-decked buses, and nowhere else does', () => {

	// (A saloon as the fleet's are: every point knows what it's part of, 1 its paint.)
	const geometry = new BoxGeometry( 1.8, 1.5, 4.5 ).translate( 0, 0.75, 0 ), { count } = geometry.attributes.position;
	geometry.setAttribute( 'part', new BufferAttribute( new Float32Array( count ).fill( 1 ), 1 ) );
	geometry.setAttribute( 'wheel', new BufferAttribute( new Float32Array( count * 4 ), 4 ) );
	geometry.computeBoundingBox();
	const plain = { sedan: { geometry, length: 4.5, width: 1.8, height: 1.5 } }, colours = new Set();
	for ( const region of Object.keys( CITIES ) ) {

		const { taxi, doubledecker } = fleetFor( plain, region );
		colours.add( taxi.hex );
		assert.equal( !! doubledecker, region === 'hongkong' || region === 'singapore', region );
		assert.ok( Object.values( taxi.geometry.attributes ).every( a => a.count === taxi.geometry.attributes.position.count && a.array.every( Number.isFinite ) ), region );
		taxi.geometry.computeBoundingBox();
		assert.ok( taxi.geometry.boundingBox.max.y > 1.55 && taxi.geometry.boundingBox.max.y < 1.8, region );

	}

	assert.equal( colours.size, 4 );
	assert.equal( fleetFor( null, 'seoul' ), null );
	assert.deepEqual( Object.keys( fleetFor( plain, 'paris' ) ), [ 'sedan' ] );

} );
