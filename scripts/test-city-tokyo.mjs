// Tokyo in City Drive: its landmarks' models and places (icon-places.js), its street things (tokyo-plan.js, tokyo-kit.js),
// its trees and its walls.
// node --test scripts/test-city-tokyo.mjs
import assert from 'node:assert/strict';
import { existsSync, statSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { ICON_PLACES, partOf, standOf } from '../src/drive-app/city/icon-places.js';
import { placeLook } from '../src/drive-app/city/looks.js';
import { kerbKinds, lampsOf } from '../src/drive-app/city/new-york-kerb.js';
import { shapeOf } from '../src/drive-app/city/new-york-kit.js';
import { KERBS } from '../src/drive-app/city/new-york-plan.js';
import { regionAt } from '../src/drive-app/city/regions.js';
import { BUNDLES, HANGS } from '../src/drive-app/city/tokyo-kit.js';
import { planTokyo } from '../src/drive-app/city/tokyo-plan.js';
import { cables } from '../src/drive-app/city/wires.js';

const TOKYO = ICON_PLACES.filter( i => Math.abs( i.lat - 35.68 ) < 0.15 && Math.abs( i.lon - 139.76 ) < 0.15 );
const file = path => fileURLToPath( new URL( `../drive/public/cities/kit/${ path }`, import.meta.url ) );

test( 'each of Tokyo\'s landmarks has its model, light enough to load', () => {

	assert.equal( TOKYO.length, 22 );
	for ( const { id } of TOKYO ) {

		assert.ok( existsSync( file( `icons/${ id }.glb` ) ), id );
		assert.ok( statSync( file( `icons/${ id }.glb` ) ).size < 500_000, `${ id }: ${ statSync( file( `icons/${ id }.glb` ) ).size }` );

	}

	assert.ok( statSync( file( 'tokyo-signs.webp' ) ).size < 400_000 && statSync( file( 'tokyo-signs-small.webp' ) ).size < 200_000 );

} );

test( 'a drive to see one begins facing it, and far enough off', () => {

	for ( const { id, heading, stand } of TOKYO.filter( i => i.stand ) ) {

		const { at: [ e, n ], heading: way } = standOf( { heading, stand }, 0, 0 ), [ , , tx = 0, tz = 0 ] = stand, a = heading * Math.PI / 180;
		const toward = Math.atan2( tx * Math.sin( a ) + tz * Math.cos( a ) - e, tx * Math.cos( a ) - tz * Math.sin( a ) - n ) * 180 / Math.PI;
		assert.ok( Math.abs( ( way - toward + 540 ) % 360 - 180 ) < 1, `${ id } looks ${ way }, it's at ${ toward }` );
		assert.ok( Math.hypot( e, n ) > 25, `${ id } from ${ Math.hypot( e, n ) } m` );

	}

	// (A landmark takes the place of its own building, not of a block the size of a district.)
	for ( const icon of TOKYO ) assert.ok( ! partOf( icon, 400, 400, 500 ), icon.id );

} );

test( 'Tokyo has its own region, trees and traffic lights, and its neighbours don\'t', () => {

	assert.equal( regionAt( 35.6595, 139.7005 ), 'tokyo' );
	assert.equal( regionAt( 35.1709, 136.8815 ), 'japan' );
	const look = placeLook( 35.6595, 139.7005 );
	assert.equal( look.name, 'Tokyo' );
	for ( const list of [ look.street, look.park, look.forest ] ) assert.ok( Math.abs( list.reduce( ( sum, [ , share ] ) => sum + share, 0 ) - 1 ) < 0.011 );
	const city = { region: 'tokyo', origin: [ 35.6595, 139.7005 ] };
	assert.ok( kerbKinds( city ).signal && kerbKinds( city ).signalleft );
	// Its lamps side by side, red nearest the middle of the road; the other way round on the left's.
	const [ [ along, , tall ] ] = lampsOf( city ).lamps, [ [ left ] ] = lampsOf( city, true ).lamps;
	assert.ok( along.red < along.amber && along.amber < along.green && tall.red === tall.green );
	assert.equal( left.red, - along.red );

} );

const run = steps => { let step = steps.next(); while ( ! step.done ) step = steps.next(); return step.value; };

test( 'poles stand down the narrow streets and none on an avenue, their wires strung from one to the next', () => {

	const put = [], line = ( id, p, width ) => { const length = Math.hypot( p[ 2 ] - p[ 0 ], p[ 3 ] - p[ 1 ] ); return { id, length, width, trim: [ 4, 4 ], middle: { p } }; };
	const net = { edges: [ line( 1, [ 0, 0, 120, 0 ], 5 ), line( 2, [ 120, 0, 240, 0 ], 5 ), line( 3, [ 120, 0, 120, 140 ], 5 ), line( 4, [ 0, 300, 400, 300 ], 22 ) ] };
	const { spans } = run( planTokyo( {
		net, corners: [], rules: { ...KERBS.tokyo, poles: 1, walls: 0, banners: 0, cycles: 0 }, put: ( kind, e, n, heading ) => put.push( { kind, e, n, heading } ), stand: () => null,
		clear: () => true, taken: { free: () => true }, roomFrom: () => 1, road: () => false,
	} ) );
	assert.ok( put.length >= 12 && put.every( ( { kind, n } ) => /^denchu/.test( kind ) && n < 200 ), `${ put.length } poles` );
	assert.ok( spans.length >= put.length - 3 );
	for ( const [ ae, an, , be, bn ] of spans ) assert.ok( Math.hypot( ae - be, an - bn ) < 62 );
	const meshes = cables( spans, HANGS, BUNDLES, () => 3 );
	assert.deepEqual( meshes.map( mesh => mesh.name ), [ 'street wires', 'street cables' ] );
	for ( const mesh of meshes ) {

		mesh.geometry.computeBoundingBox();
		// (Nothing hangs low enough for a truck to catch.)
		assert.ok( mesh.geometry.boundingBox.min.y > 3 + 4.6 && mesh.geometry.boundingBox.max.y < 3 + 11, `${ mesh.name }: ${ mesh.geometry.boundingBox.min.y }` );
		assert.ok( mesh.geometry.attributes.position.array.every( Number.isFinite ) );

	}

} );

test( 'the street things are light, and plainer from far off', () => {

	for ( const name of [ 'denchu0', 'denchu4', 'nobori2', 'mirror', 'tomare', 'chari', 'charib', 'chika', 'hei0', 'hei1', 'hei2', 'hachi' ] ) {

		const near = shapeOf( name ).attributes.position.count, far = shapeOf( `${ name }-far` ).attributes.position.count;
		assert.ok( far < near && near < 2400, `${ name }: ${ near }, ${ far }` );

	}

} );
