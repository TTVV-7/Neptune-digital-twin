// Washington, Boston, Seattle and New Orleans in City Drive: their landmarks' models and places (icon-places-america.js), their
// regions, trees and neighbourhoods, their street things (american-plan.js, american-kit.js), New Orleans' streetcars.
// node --test scripts/test-city-america.mjs
import assert from 'node:assert/strict';
import { existsSync, statSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { CITY_HITS } from '../src/drive-app/city-board.js';
import '../src/drive-app/city/american-kit.js';
import { planAmerica } from '../src/drive-app/city/american-plan.js';
import { ICON_PLACES, partOf, standOf } from '../src/drive-app/city/icon-places.js';
import { AMERICAN_PLACES } from '../src/drive-app/city/icon-places-america.js';
import { ICONS } from '../src/drive-app/city/landmarks.js';
import { placeLook } from '../src/drive-app/city/looks.js';
import { shapeOf } from '../src/drive-app/city/new-york-kit.js';
import { KERBS } from '../src/drive-app/city/new-york-plan.js';
import { regionAt } from '../src/drive-app/city/regions.js';
import { streetcar, streetcarsOf } from '../src/drive-app/city/streetcars.js';

const CITIES = { washington: [ 38.8977, - 77.0365, 18 ], boston: [ 42.3584, - 71.0637, 16 ], seattle: [ 47.6062, - 122.3321, 14 ], neworleans: [ 29.958, - 90.0637, 15 ] };
const file = path => fileURLToPath( new URL( `../drive/public/cities/kit/${ path }`, import.meta.url ) );

test( 'each landmark has its model, light enough to load, its own name, and stands in its own city', () => {

	assert.equal( new Set( ICON_PLACES.map( i => i.id ) ).size, ICON_PLACES.length );
	const count = {};
	for ( const { id, as = id, lat, lon } of AMERICAN_PLACES ) {

		assert.ok( ICON_PLACES.some( i => i.id === id ), id );
		assert.ok( ICONS.includes( as ), as );
		assert.ok( existsSync( file( `icons/${ as }.glb` ) ), as );
		assert.ok( statSync( file( `icons/${ as }.glb` ) ).size < 700_000, as );
		const region = regionAt( lat, lon );
		assert.ok( region in CITIES, `${ id } in ${ region }` );
		count[ region ] = ( count[ region ] ?? 0 ) + 1;

	}

	for ( const [ name, [ , , least ] ] of Object.entries( CITIES ) ) assert.ok( count[ name ] >= least, `${ name }: ${ count[ name ] }` );

} );

test( 'a drive to see one begins facing it', () => {

	for ( const icon of AMERICAN_PLACES ) {

		const { id, heading, stand } = icon;
		assert.ok( stand, `${ id } has nowhere to start from` );
		const { at: [ e, n ], heading: way } = standOf( { heading, stand }, 0, 0 ), [ , , tx = 0, tz = 0 ] = stand, a = heading * Math.PI / 180;
		const toward = Math.atan2( tx * Math.sin( a ) + tz * Math.cos( a ) - e, tx * Math.cos( a ) - tz * Math.sin( a ) - n ) * 180 / Math.PI;
		assert.ok( Math.abs( ( way - toward + 540 ) % 360 - 180 ) < 1, `${ id } looks ${ way }, it's at ${ toward }` );
		assert.ok( ! partOf( icon, 900, 900, 500 ), id );

	}

} );

test( 'each has its own trees, and the towns next to it keep the country\'s', () => {

	for ( const [ name, [ lat, lon ] ] of Object.entries( CITIES ) ) {

		assert.equal( regionAt( lat, lon ), name );
		const look = placeLook( lat, lon );
		for ( const list of [ look.street, look.park, look.forest ] ) assert.ok( Math.abs( list.reduce( ( sum, [ , share ] ) => sum + share, 0 ) - 1 ) < 0.011, name );

	}

	for ( const [ lat, lon ] of [ [ 39.29, - 76.61 ], [ 42.27, - 71.8 ], [ 47.25, - 122.44 ], [ 30.45, - 91.15 ] ] ) assert.ok( ! ( regionAt( lat, lon ) in CITIES ), `${ lat },${ lon }` );

} );

test( 'café tables stand up against a front with room for them, bikes along the wider streets', () => {

	const run = ( wide, room, shop = null ) => {

		const put = [], net = { edges: [ { id: 1, length: 200, width: wide, trim: [ 5, 5 ], middle: { p: [ 0, 0, 200, 0 ] } } ] };
		const steps = planAmerica( { net, corners: [], rules: { ...KERBS.boston, cafes: 1, bikes: 1 }, put: ( kind, e, n ) => put.push( { kind, e, n } ), stand: () => null, clear: () => true, taken: { free: () => true }, roomFrom: () => room, road: () => false, shop } );
		while ( ! steps.next().done );
		return put;

	};

	const some = run( 12, 5 ), tables = some.filter( p => p.kind.startsWith( 'bistro' ) );
	assert.ok( tables.length > 20 && tables.every( ( { n } ) => Math.abs( n ) > 6 + 1.2 && Math.abs( n ) < 6 + 0.4 + 5 - 1.2 ), `${ tables.length }` );
	assert.ok( some.some( p => p.kind === 'chalkboard' ) );
	assert.equal( some.filter( p => p.kind.startsWith( 'dockbikes' ) ).length, 2 );
	for ( const none of [ run( 12, 2.5 ), run( 12, 9 ), run( 4, 5 ), run( 12, 5, () => false ) ] ) assert.equal( none.filter( p => p.kind.startsWith( 'bistro' ) ).length, 0 );

} );

test( 'the street things are light, plainer from far off, and score by names the board knows', () => {

	for ( const name of [ 'bistro0', 'bistro3', 'dockbikes0', 'dockbikes1', 'chalkboard' ] ) {

		const near = shapeOf( name ).attributes.position.count, far = shapeOf( `${ name }-far` ).attributes.position.count;
		assert.ok( far < near && near < 5200, `${ name }: ${ near }, ${ far }` );

	}

	for ( const name of [ 'Café table', 'Hire bikes', 'Chalkboard', 'Newspaper boxes' ] ) assert.ok( CITY_HITS.has( name ), name );

} );

test( 'green streetcars run up St Charles Avenue, red ones on Canal Street', () => {

	const cars = streetcarsOf( { region: 'neworleans', origin: [ 29.95, - 90.07 ] } ), at = ( lat, lon ) => cars.kindAt( ( lon + 90.07 ) * 111195 * Math.cos( 29.95 * Math.PI / 180 ), ( lat - 29.95 ) * 111195 );
	assert.equal( at( 29.9335, - 90.0790 ), 'perley' );
	assert.equal( at( 29.9262, - 90.0935 ), 'perley' );
	assert.equal( at( 29.9640, - 90.0880 ), 'canal' );
	assert.equal( at( 29.9560, - 90.0735 ), 'canal' );
	const { geometry, length, width } = streetcar( 'perley' );
	geometry.computeBoundingBox();
	const { min, max } = geometry.boundingBox;
	assert.ok( max.z - min.z >= length && max.z - min.z < length + 1.5 && max.x - min.x < width + 0.4 && min.y >= - 0.01 );

} );
