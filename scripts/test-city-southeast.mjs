// Kuala Lumpur, Jakarta and Manila in City Drive: their landmarks' models and places (icon-places-southeast.js), their street things
// (southeast-kit.js, by east-plan.js), what's driven there (fleet-southeast.js), their regions, neighbourhoods, trees and signs.
// node --test scripts/test-city-southeast.mjs
import assert from 'node:assert/strict';
import { existsSync, statSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { CITY_HITS } from '../src/drive-app/city-board.js';
import '../src/drive-app/city/east-kit.js';
import { planEast } from '../src/drive-app/city/east-plan.js';
import { SOUTHEAST_PARKED, SOUTHEAST_TRAFFIC, southeasternKinds } from '../src/drive-app/city/fleet-southeast.js';
import { indianKinds } from '../src/drive-app/city/fleet-indian.js';
import { SOUTHEAST_PLACES } from '../src/drive-app/city/icon-places-southeast.js';
import { ICON_PLACES, partOf, standOf } from '../src/drive-app/city/icon-places.js';
import '../src/drive-app/city/india-kit.js';
import { ICONS } from '../src/drive-app/city/landmarks.js';
import { placeLook } from '../src/drive-app/city/looks.js';
import { shapeOf } from '../src/drive-app/city/new-york-kit.js';
import { KERBS } from '../src/drive-app/city/new-york-plan.js';
import { eastern, lookOf, regionAt, REGIONS, southeastern } from '../src/drive-app/city/regions.js';
import { SMASH } from '../src/drive-app/city/smash.js';
import '../src/drive-app/city/southeast-kit.js';

const CITIES = { kualalumpur: [ 3.148, 101.7, 'kuala-lumpur', 'malay-signs' ], jakarta: [ - 6.19, 106.822, 'jakarta', 'jakarta-signs' ], manila: [ 14.578, 120.99, 'manila', 'manila-signs' ] };
const file = path => fileURLToPath( new URL( `../drive/public/cities/kit/${ path }`, import.meta.url ) );

test( 'each landmark has its model, light enough to load, and a name and a city of its own', () => {

	assert.ok( SOUTHEAST_PLACES.length >= 55 );
	assert.equal( new Set( ICON_PLACES.map( i => i.id ) ).size, ICON_PLACES.length );
	for ( const { id, as = id, lat, lon } of SOUTHEAST_PLACES ) {

		assert.ok( ICONS.includes( as ) && existsSync( file( `icons/${ as }.glb` ) ), as );
		const size = statSync( file( `icons/${ as }.glb` ) ).size;
		assert.ok( size < 560_000, `${ as }: ${ size }` );
		assert.ok( southeastern( regionAt( lat, lon ) ), `${ id }: ${ regionAt( lat, lon ) }` );

	}

	for ( const [ , , , sheet ] of Object.values( CITIES ) ) assert.ok( statSync( file( `${ sheet }.webp` ) ).size < 400_000 && statSync( file( `${ sheet }-small.webp` ) ).size < 200_000, sheet );

} );

test( 'a drive to see one begins facing it, and far enough off', () => {

	for ( const { id, heading, stand } of SOUTHEAST_PLACES.filter( i => i.stand ) ) {

		const { at: [ e, n ], heading: way } = standOf( { heading, stand }, 0, 0 ), [ , , tx = 0, tz = 0 ] = stand, a = heading * Math.PI / 180;
		const toward = Math.atan2( tx * Math.sin( a ) + tz * Math.cos( a ) - e, tx * Math.cos( a ) - tz * Math.sin( a ) - n ) * 180 / Math.PI;
		assert.ok( Math.abs( ( way - toward + 540 ) % 360 - 180 ) < 1, `${ id } looks ${ way }, it's at ${ toward }` );
		assert.ok( Math.hypot( e, n ) > 20 && Math.hypot( e, n ) < 1050, `${ id } from ${ Math.hypot( e, n ) } m` );

	}

	for ( const icon of SOUTHEAST_PLACES ) assert.ok( ! partOf( icon, 900, 900, 500 ), icon.id );

} );

test( 'each city has its own region, neighbourhoods, trees and colours', async () => {

	for ( const [ name, [ lat, lon, folder, sheet ] ] of Object.entries( CITIES ) ) {

		assert.equal( regionAt( lat, lon ), name );
		assert.ok( eastern( name ) && southeastern( name ) );
		assert.ok( REGIONS[ name ].accents.length >= 8 && REGIONS[ name ].sheet === sheet, name );
		const { default: looks } = await import( `../src/drive-app/city/looks/${ folder }.js` );
		assert.ok( looks.hoods.length >= 11, `${ name }: ${ looks.hoods.length }` );
		for ( const { look } of looks.hoods ) for ( const top of [ 6, 14, 30, 120 ] ) assert.ok( lookOf( name, { made: 'low', kind: null, subtype: null, material: null, top, area: 500, h: top * 7, local: look } ).style, name );
		const look = placeLook( lat, lon );
		for ( const list of [ look.street, look.park, look.forest, ...( look.avenues ?? [] ).map( a => a.street ) ] ) {

			const sum = list.reduce( ( all, [ , share ] ) => all + share, 0 );
			assert.ok( Math.abs( sum - 1 ) < 0.02, `${ name }: ${ sum }` );

		}

	}

	assert.ok( ! southeastern( regionAt( 1.3, 103.83 ) ) && ! southeastern( regionAt( 13.75, 100.52 ) ) && ! southeastern( regionAt( - 7.8, 110.37 ) ) );

} );

test( 'the street things stand at the kerb, never in the road, only where there is room, and can be knocked over', () => {

	for ( const name of Object.keys( CITIES ) ) {

		const run = ( wide, room ) => {

			const put = [], net = { edges: Array.from( { length: 8 }, ( _, id ) => ( { id, length: 200, width: wide, trim: [ 5, 5 ], middle: { p: [ 0, id * 90, 200, id * 90 ] } } ) ) };
			const steps = planEast( { net, corners: [], rules: { ...KERBS[ name ], poles: 0 }, put: ( kind, e, n ) => put.push( { kind, off: Math.abs( n - Math.round( n / 90 ) * 90 ) } ), stand: () => null, clear: () => true, taken: { free: () => true, add() {} }, roomFrom: () => room, road: () => false, small: false } );
			while ( ! steps.next().done );
			return put;

		};

		const broad = run( 12, 4 );
		assert.ok( broad.length > 25, `${ name }: ${ broad.length }` );
		assert.ok( broad.every( ( { off } ) => off > 6.1 && off < 8 ), name );
		assert.equal( run( 12, 0.5 ).length, 0, name );
		for ( const [ kind, many ] of [ ...KERBS[ name ].corners, ...KERBS[ name ].kerbs ] ) {

			const hit = SMASH[ `ny-${ kind }` ];
			assert.ok( hit && CITY_HITS.has( hit[ 0 ] ), `${ kind }: ${ hit?.[ 0 ] }` );
			for ( let k = 0; k < many; k ++ ) {

				const id = many > 1 ? kind + k : kind, close = shapeOf( id ).attributes.position.count / 3, far = shapeOf( `${ id }-far` ).attributes.position.count / 3;
				assert.ok( far <= close && close < 1700, `${ id }: ${ close }, ${ far }` );

			}

		}

	}

} );

test( 'their taxis, three-wheelers, jeepneys and tricycles are drawn right, for these cities alone', () => {

	const car = indianKinds( 'delhi' ).kaalipeeli, plain = Object.fromEntries( [ 'sedan', 'compact', 'pickup', 'minivan', 'suv', 'hatchback', 'citybus' ].map( name => [ name, car ] ) );
	for ( const name of Object.keys( CITIES ) ) {

		const kinds = southeasternKinds( plain, name );
		assert.equal( SOUTHEAST_TRAFFIC[ name ].length, 20 );
		for ( const kind of [ ...SOUTHEAST_TRAFFIC[ name ], ...SOUTHEAST_PARKED[ name ].map( p => p[ 0 ] ) ] ) assert.ok( kinds[ kind ] ?? plain[ kind ], `${ name }: ${ kind }` );
		for ( const [ id, kind ] of Object.entries( kinds ) ) for ( const shape of [ kind.geometry, kind.close ] ) {

			const { position, normal, uv, part, wheel } = shape.attributes;
			assert.ok( [ normal, uv, part, wheel ].every( a => a.count === position.count && a.array.every( Number.isFinite ) ), `${ name }: ${ id }` );
			shape.computeBoundingBox();
			const { min, max } = shape.boundingBox;
			assert.ok( min.y > - 0.02 && max.x - min.x < kind.width + 0.5 && max.z - min.z < kind.length + 0.25, `${ id }: ${ JSON.stringify( shape.boundingBox ) }` );

		}

	}

	// (The hood that's yellow in Delhi and Bangkok is left so there.)
	const yellow = g => g.attributes.uv.array.filter( ( u, i ) => i % 2 === 0 && Math.abs( u - 12 / 2048 ) < 1e-4 ).length;
	assert.ok( yellow( indianKinds( 'delhi' ).auto.geometry ) > 0 );
	assert.equal( yellow( southeasternKinds( plain, 'jakarta' ).bajaj.geometry ), 0 );

} );
