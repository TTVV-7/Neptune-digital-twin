// Miami in City Drive: its landmarks' models and places (icon-places.js), its street things (miami-plan.js, miami-kit.js),
// its trees, its walls and its signs.
// node --test scripts/test-city-miami.mjs
import assert from 'node:assert/strict';
import { existsSync, statSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { CITY_HITS } from '../src/drive-app/city-board.js';
import { ICON_PLACES, partOf, standOf } from '../src/drive-app/city/icon-places.js';
import { ICONS } from '../src/drive-app/city/landmarks.js';
import { placeLook } from '../src/drive-app/city/looks.js';
import '../src/drive-app/city/miami-kit.js';
import { planMiami } from '../src/drive-app/city/miami-plan.js';
import { BLADES, blade, BOARDS, board, mural, MURALS } from '../src/drive-app/city/miami-signs.js';
import { shapeOf } from '../src/drive-app/city/new-york-kit.js';
import { KERBS } from '../src/drive-app/city/new-york-plan.js';
import { regionAt } from '../src/drive-app/city/regions.js';

const MIAMI = ICON_PLACES.filter( i => Math.abs( i.lat - 25.78 ) < 0.15 && Math.abs( i.lon + 80.2 ) < 0.15 );
const file = path => fileURLToPath( new URL( `../drive/public/cities/kit/${ path }`, import.meta.url ) );

test( 'each of Miami\'s landmarks has its model, light enough to load, and its own name', () => {

	assert.ok( MIAMI.length > 30 );
	assert.equal( new Set( MIAMI.map( i => i.id ) ).size, MIAMI.length );
	for ( const { id, as = id } of MIAMI ) {

		assert.ok( ICONS.includes( as ), as );
		assert.ok( existsSync( file( `icons/${ as }.glb` ) ), as );
		assert.ok( statSync( file( `icons/${ as }.glb` ) ).size < 400_000, `${ as }: ${ statSync( file( `icons/${ as }.glb` ) ).size }` );

	}

	assert.ok( statSync( file( 'miami-signs.webp' ) ).size < 400_000 && statSync( file( 'miami-signs-small.webp' ) ).size < 200_000 );

} );

test( 'a drive to see one begins facing it, and far enough off', () => {

	for ( const { id, heading, stand } of MIAMI.filter( i => i.stand ) ) {

		const { at: [ e, n ], heading: way } = standOf( { heading, stand }, 0, 0 ), [ , , tx = 0, tz = 0 ] = stand, a = heading * Math.PI / 180;
		const toward = Math.atan2( tx * Math.sin( a ) + tz * Math.cos( a ) - e, tx * Math.cos( a ) - tz * Math.sin( a ) - n ) * 180 / Math.PI;
		assert.ok( Math.abs( ( way - toward + 540 ) % 360 - 180 ) < 1, `${ id } looks ${ way }, it's at ${ toward }` );
		assert.ok( Math.hypot( e, n ) > 25, `${ id } from ${ Math.hypot( e, n ) } m` );

	}

	for ( const icon of MIAMI ) assert.ok( ! partOf( icon, 400, 400, 500 ), icon.id );

} );

test( 'Miami has its own region and trees, Miami Beach with it, and Orlando doesn\'t', () => {

	assert.equal( regionAt( 25.7747, - 80.1931 ), 'miami' );
	assert.equal( regionAt( 25.7803, - 80.1306 ), 'miami' );
	assert.notEqual( regionAt( 28.5384, - 81.3789 ), 'miami' );
	const look = placeLook( 25.7803, - 80.1306 );
	assert.equal( look.name, 'Miami' );
	for ( const list of [ look.street, look.park, look.forest ] ) assert.ok( Math.abs( list.reduce( ( sum, [ , share ] ) => sum + share, 0 ) - 1 ) < 0.011 );

} );

test( 'its signs are each a piece of the sheet of their own', () => {

	for ( const [ many, piece ] of [ [ BLADES, blade ], [ BOARDS, board ], [ MURALS, mural ] ] ) {

		const seen = new Set();
		for ( let i = 0; i < many; i ++ ) {

			const [ u0, v0, u1, v1 ] = piece( i );
			assert.ok( u0 >= 0 && v0 >= 0 && u1 <= 1 && v1 <= 1 && u1 > u0 && v1 > v0, `${ piece.name } ${ i }: ${ piece( i ) }` );
			seen.add( `${ u0.toFixed( 3 ) },${ v0.toFixed( 3 ) }` );

		}

		assert.equal( seen.size, many );

	}

} );

test( 'café tables stand up against a front where the sidewalk is wide, and nowhere else', () => {

	const run = ( wide, room ) => {

		const put = [], net = { edges: [ { id: 1, length: 200, width: wide, trim: [ 5, 5 ], middle: { p: [ 0, 0, 200, 0 ] } } ] };
		const steps = planMiami( { net, corners: [], rules: { ...KERBS.miami, cafes: 1, scooters: 1, valets: 1 }, put: ( kind, e, n ) => put.push( { kind, e, n } ), stand: () => null, clear: () => true, taken: { free: () => true }, roomFrom: () => room, road: () => false } );
		while ( ! steps.next().done );
		return put;

	};

	const tables = run( 12, 5 ).filter( p => p.kind.startsWith( 'parasol' ) );
	assert.ok( tables.length > 20 && tables.every( ( { n } ) => Math.abs( n ) > 6 + 1.45 && Math.abs( n ) < 6 + 0.4 + 5 - 1.45 ), `${ tables.length }` );
	assert.equal( run( 12, 2.5 ).filter( p => p.kind.startsWith( 'parasol' ) ).length, 0 );
	assert.equal( run( 12, 9 ).filter( p => p.kind.startsWith( 'parasol' ) ).length, 0 );
	assert.equal( run( 4, 5 ).length, 0 );

} );

test( 'the street things are light, plainer from far off, and score by names the board knows', () => {

	for ( const name of [ 'parasol0', 'parasol3', 'racks', 'vespas0', 'vespas1', 'valet' ] ) {

		const near = shapeOf( name ).attributes.position.count, far = shapeOf( `${ name }-far` ).attributes.position.count;
		assert.ok( far < near && near < 5200, `${ name }: ${ near }, ${ far }` );

	}

	for ( const name of [ 'Café table', 'Newspaper boxes', 'Parked scooters', 'Valet stand' ] ) assert.ok( CITY_HITS.has( name ), name );

} );
