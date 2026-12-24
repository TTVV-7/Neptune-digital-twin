// What Chicago's, Los Angeles's and Las Vegas's tests have in common (scripts/test-city-<city>.mjs each run it for their own).
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { CITY_HITS } from '../../src/drive-app/city-board.js';
import { ICON_PLACES, partOf, standOf } from '../../src/drive-app/city/icon-places.js';
import { ICONS } from '../../src/drive-app/city/landmarks.js';
import { placeLook } from '../../src/drive-app/city/looks.js';
import { shapeOf } from '../../src/drive-app/city/new-york-kit.js';
import { KERBS } from '../../src/drive-app/city/new-york-plan.js';
import { regionAt } from '../../src/drive-app/city/regions.js';
import '../../src/drive-app/city/miami-kit.js';
import '../../src/drive-app/city/usa-kit.js';
import { planUsa } from '../../src/drive-app/city/usa-plan.js';

const file = path => fileURLToPath( new URL( `../../drive/public/cities/kit/${ path }`, import.meta.url ) );

/**
 * @param city its region's name
 * @param box [ south, west, north, east ], that holds its landmarks
 * @param least how many of those it has
 * @param inside, outside [ lat, lon ] each: spots in its region, and spots that aren't
 */
export function testCity( { city, name, box: [ s, w, n, e ], least, inside, outside } ) {

	const here = ICON_PLACES.filter( i => i.lat > s && i.lat < n && i.lon > w && i.lon < e );

	test( `each of ${ name }'s landmarks has its model, light enough to load, and its own name`, () => {

		assert.ok( here.length >= least, `${ here.length }` );
		assert.equal( new Set( here.map( i => i.id ) ).size, here.length );
		for ( const { id, as = id } of here ) {

			assert.ok( ICONS.includes( as ), as );
			assert.ok( existsSync( file( `icons/${ as }.glb` ) ), as );
			assert.ok( statSync( file( `icons/${ as }.glb` ) ).size < 400_000, `${ as }: ${ statSync( file( `icons/${ as }.glb` ) ).size }` );

		}

		assert.ok( statSync( file( `${ city }-signs.webp` ) ).size < 400_000 && statSync( file( `${ city }-signs-small.webp` ) ).size < 200_000 );

	} );

	test( 'a drive to see one begins facing it, and far enough off', () => {

		for ( const { id, heading, stand } of here.filter( i => i.stand ) ) {

			const { at: [ x, y ], heading: way } = standOf( { heading, stand }, 0, 0 ), [ , , tx = 0, tz = 0 ] = stand, a = heading * Math.PI / 180;
			const toward = Math.atan2( tx * Math.sin( a ) + tz * Math.cos( a ) - x, tx * Math.cos( a ) - tz * Math.sin( a ) - y ) * 180 / Math.PI;
			assert.ok( Math.abs( ( way - toward + 540 ) % 360 - 180 ) < 1, `${ id } looks ${ way }, it's at ${ toward }` );
			assert.ok( Math.hypot( x, y ) > 20, `${ id } from ${ Math.hypot( x, y ) } m` );

		}

		for ( const icon of here ) assert.ok( ! partOf( icon, 500, 500, 500 ), icon.id );

	} );

	test( `${ name } has its own region and trees, and its neighbours don't have them`, () => {

		for ( const at of inside ) assert.equal( regionAt( ...at ), city, `${ at }` );
		for ( const at of outside ) assert.notEqual( regionAt( ...at ), city, `${ at }` );
		const look = placeLook( ...inside[ 0 ] );
		assert.equal( look.name, name );
		for ( const list of [ look.street, look.park, look.forest ] ) assert.ok( Math.abs( list.reduce( ( sum, [ , share ] ) => sum + share, 0 ) - 1 ) < 0.011, JSON.stringify( list ) );

	} );

	const rules = KERBS[ city ], kinds = [ ...new Set( rules.things.flatMap( t => t.kinds ) ) ];

	test( 'its street things are light, plainer from far off, and score by names the board knows', () => {

		for ( const kind of kinds ) {

			const near = shapeOf( kind ).attributes.position.count, far = shapeOf( `${ kind }-far` ).attributes.position.count;
			assert.ok( far < near && near < 5200, `${ kind }: ${ near }, ${ far }` );

		}

		const words = readFileSync( new URL( '../../src/drive-app/city/smash.js', import.meta.url ), 'utf8' );
		for ( const hit of [ 'Metro entrance', 'Drinking fountain', 'Litter bin', 'Cactus bed', 'Potted palm', 'Wheelie bins' ] ) assert.ok( CITY_HITS.has( hit ) && words.includes( hit ), hit );

	} );

	test( 'they stand along the kerb or against the fronts, off the road, only where the sidewalk has room', () => {

		const run = ( wide, room ) => {

			const put = [], net = { edges: [ { id: 1, length: 400, width: wide, trim: [ 5, 5 ], middle: { p: [ 0, 0, 400, 0 ] } } ] };
			const all = { things: rules.things.filter( t => ! t.corner ).map( t => ( { ...t, share: 1, near: null } ) ) };
			const steps = planUsa( { city: { origin: inside[ 0 ] }, net, corners: [], rules: all, put: ( kind, x, y ) => put.push( { kind, x, y } ), stand: () => null, clear: () => true, taken: { free: () => true }, roomFrom: () => room, road: () => false } );
			while ( ! steps.next().done );
			return put;

		};

		const put = run( 12, 5 );
		assert.ok( put.length > 10, `${ put.length }` );
		for ( const { kind, y } of put ) assert.ok( Math.abs( y ) > 6.2 && Math.abs( y ) < 11, `${ kind } ${ y }` );
		assert.equal( run( 12, 0.5 ).length, 0 );
		assert.equal( run( 4, 5 ).length, 0 );

	} );

}
