// Mumbai and Delhi in City Drive: their landmarks' models and places (icon-places.js), their street things (india-plan.js,
// india-kit.js), what's driven there (fleet-indian.js), their trees and their signs.
// node --test scripts/test-city-india.mjs
import assert from 'node:assert/strict';
import { existsSync, statSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { CITY_HITS } from '../src/drive-app/city-board.js';
import { fleetFor } from '../src/drive-app/city/fleet.js';
import { indianKinds } from '../src/drive-app/city/fleet-indian.js';
import { ICON_PLACES, partOf, standOf } from '../src/drive-app/city/icon-places.js';
import '../src/drive-app/city/india-kit.js';
import { planIndia } from '../src/drive-app/city/india-plan.js';
import { ICONS } from '../src/drive-app/city/landmarks.js';
import { placeLook } from '../src/drive-app/city/looks.js';
import { shapeOf } from '../src/drive-app/city/new-york-kit.js';
import { KERBS } from '../src/drive-app/city/new-york-plan.js';
import { indian, regionAt } from '../src/drive-app/city/regions.js';

const near = ( lat, lon ) => i => Math.abs( i.lat - lat ) < 0.2 && Math.abs( i.lon - lon ) < 0.2;
const MUMBAI = ICON_PLACES.filter( near( 18.98, 72.835 ) ), DELHI = ICON_PLACES.filter( near( 28.6, 77.22 ) ), BOTH = [ ...MUMBAI, ...DELHI ];
const file = path => fileURLToPath( new URL( `../drive/public/cities/kit/${ path }`, import.meta.url ) );

test( 'each landmark has its model, light enough to load, and its own name', () => {

	assert.equal( MUMBAI.length, 8 );
	assert.equal( DELHI.length, 11 );
	assert.equal( new Set( BOTH.map( i => i.id ) ).size, BOTH.length );
	for ( const { id, as = id } of BOTH ) {

		assert.ok( ICONS.includes( as ), as );
		assert.ok( existsSync( file( `icons/${ as }.glb` ) ), as );
		assert.ok( statSync( file( `icons/${ as }.glb` ) ).size < 400_000, `${ as }: ${ statSync( file( `icons/${ as }.glb` ) ).size }` );

	}

	assert.ok( statSync( file( 'india-signs.webp' ) ).size < 400_000 && statSync( file( 'india-signs-small.webp' ) ).size < 200_000 );

} );

test( 'a drive to see one begins facing it, and far enough off', () => {

	for ( const { id, heading, stand } of BOTH.filter( i => i.stand ) ) {

		const { at: [ e, n ], heading: way } = standOf( { heading, stand }, 0, 0 ), [ , , tx = 0, tz = 0 ] = stand, a = heading * Math.PI / 180;
		const toward = Math.atan2( tx * Math.sin( a ) + tz * Math.cos( a ) - e, tx * Math.cos( a ) - tz * Math.sin( a ) - n ) * 180 / Math.PI;
		assert.ok( Math.abs( ( way - toward + 540 ) % 360 - 180 ) < 1, `${ id } looks ${ way }, it's at ${ toward }` );
		assert.ok( Math.hypot( e, n ) > 25, `${ id } from ${ Math.hypot( e, n ) } m` );

	}

	for ( const icon of BOTH ) assert.ok( ! partOf( icon, 600, 600, 500 ), icon.id );

} );

test( 'the two cities have their own regions and trees, the rest of India its own, and no pines or American maples line them', () => {

	assert.equal( regionAt( 18.9398, 72.8355 ), 'mumbai' );
	assert.equal( regionAt( 28.6562, 77.2320 ), 'delhi' );
	assert.equal( regionAt( 26.9124, 75.7873 ), 'india' );
	assert.ok( [ 'mumbai', 'delhi', 'india' ].every( indian ) && ! indian( 'london' ) && ! indian( undefined ) );
	for ( const [ lat, lon, name ] of [ [ 18.9398, 72.8355, 'Mumbai' ], [ 28.6562, 77.232, 'Delhi' ], [ 26.9124, 75.7873, 'India' ], [ 13.0827, 80.2707, 'India' ] ] ) {

		const look = placeLook( lat, lon );
		assert.equal( look.name, name );
		for ( const list of [ look.street, look.park, look.forest, ...( look.avenues ?? [] ).map( a => a.street ) ] ) {

			const sum = list.reduce( ( all, [ , share ] ) => all + share, 0 );
			assert.ok( Math.abs( sum - 1 ) < 0.12, `${ name }: ${ sum }` );
			assert.ok( ! list.some( ( [ kind ] ) => [ 'pine', 'cedar', 'umbrella', 'cherry' ].includes( kind ) ), name );

		}

	}

} );

test( 'the barrows stand before a front, never in the road, and nothing on a lane too narrow', () => {

	const run = ( wide, room, rules = {} ) => {

		const put = [], net = { edges: [ { id: 1, length: 200, width: wide, trim: [ 5, 5 ], middle: { p: [ 0, 0, 200, 0 ] } } ] };
		const steps = planIndia( { net, corners: [], rules: { ...KERBS.delhi, ...rules }, put: ( kind, e, n ) => put.push( { kind, e, n } ), stand: () => null, clear: () => true, taken: { free: () => true }, roomFrom: () => room, road: () => false, small: false } );
		while ( ! steps.next().done );
		return put;

	};

	const barrows = run( 9, 3, { bikes: 0, barrows: 1 } );
	assert.ok( barrows.length > 25 && barrows.every( ( { kind, n } ) => kind.startsWith( 'thela' ) && Math.abs( n ) > 4.5 + 0.55 ) );
	assert.equal( run( 9, 9, { bikes: 0, barrows: 1 } ).length, 0 );
	assert.equal( run( 9, 0.8, { bikes: 0, barrows: 1 } ).length, 0 );
	const bikes = run( 9, 3, { bikes: 1 } );
	assert.ok( bikes.length > 25 && bikes.every( ( { kind } ) => kind.startsWith( 'bikerow' ) ) );
	assert.equal( run( 4, 3, { bikes: 1 } ).length, 0 );

} );

test( 'the street things are light, plainer from far off, and score by names the board knows', () => {

	for ( const name of [ 'thela0', 'thela1', 'thela2', 'chai', 'paan', 'bikerow0', 'bikerow1', 'barricade', 'matka' ] ) {

		const close = shapeOf( name ).attributes.position.count / 3, far = shapeOf( `${ name }-far` ).attributes.position.count / 3;
		assert.ok( far < close && close < 1300, `${ name }: ${ close }, ${ far }` );

	}

	for ( const name of [ 'Fruit barrow', 'Tea stall', 'Paan shop', 'Parked motorcycles', 'Kerb blocks', 'Barrier', 'Water pots' ] ) assert.ok( CITY_HITS.has( name ), name );

} );

test( 'its auto-rickshaws and taxis are drawn right, in their own city\'s colours, for India alone', () => {

	const kinds = indianKinds( 'delhi' );
	for ( const [ name, kind ] of Object.entries( kinds ) ) for ( const shape of [ kind.geometry, kind.close ] ) {

		const { position, normal, uv, part, wheel } = shape.attributes;
		assert.ok( [ normal, uv, part, wheel ].every( a => a.count === position.count ), name );
		assert.ok( [ position, normal, uv, wheel ].every( a => a.array.every( Number.isFinite ) ), name );
		assert.ok( shape.index.count / 3 < 1500, `${ name }: ${ shape.index.count / 3 }` );
		assert.ok( [ 1, 3, 4 ].every( p => part.array.includes( p ) ), `${ name } has paint, glass and lamps` );
		shape.computeBoundingBox();
		const { min, max } = shape.boundingBox;
		assert.ok( Math.abs( min.y ) < 0.05 && Math.abs( max.y - kind.height ) < 0.1, `${ name }: from ${ min.y } to ${ max.y }` );
		assert.ok( Math.abs( max.z - min.z - kind.length ) < 0.15, `${ name }: ${ max.z - min.z } long` );

	}

	assert.notEqual( kinds.auto.hex, indianKinds( 'mumbai' ).auto.hex );
	const plain = { sedan: {} };
	assert.ok( fleetFor( plain, 'mumbai' ).doubledecker && fleetFor( plain, 'mumbai' ).auto && fleetFor( plain, 'delhi' ).auto && ! fleetFor( plain, 'delhi' ).doubledecker );
	assert.equal( fleetFor( plain, 'paris' ), plain );
	assert.equal( fleetFor( null, 'delhi' ), null );

} );
