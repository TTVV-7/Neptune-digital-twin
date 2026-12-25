// Montreal, Philadelphia, Honolulu and San Diego in City Drive: their landmarks' models and places (icon-places-north.js), their
// neighbourhoods, trees and street character, and the houses built out from the wall (fronts-north.js, fronts-america.js).
// node --test scripts/test-city-north.mjs
import assert from 'node:assert/strict';
import { existsSync, statSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { Color, Vector2 } from 'three';
import { raiseFront } from '../src/drive-app/city/fronts.js';
import { ICON_PLACES, partOf, standOf } from '../src/drive-app/city/icon-places.js';
import { ICONS } from '../src/drive-app/city/landmarks.js';
import { placeLook } from '../src/drive-app/city/looks.js';
import { realLooks } from '../src/drive-app/city/real-looks.js';
import { regionAt, REGIONS, regionStyles } from '../src/drive-app/city/regions.js';

const CITIES = {
	montreal: { name: 'Montreal', middle: [ 45.51, - 73.57 ], least: 20, spots: [ [ 45.5046, - 73.5561 ], [ 45.5230, - 73.5810 ], [ 45.5577, - 73.5516 ] ], hood: [ 45.5250, - 73.5780, 'mtl_plex' ] },
	philadelphia: { name: 'Philadelphia', middle: [ 39.955, - 75.165 ], least: 20, spots: [ [ 39.9524, - 75.1636 ], [ 39.9300, - 75.1600 ], [ 39.9900, - 75.1500 ] ], hood: [ 39.9300, - 75.1600, 'phl_row' ] },
	honolulu: { name: 'Honolulu', middle: [ 21.3, - 157.845 ], least: 16, spots: [ [ 21.3069, - 157.8583 ], [ 21.2780, - 157.8290 ], [ 21.2550, - 157.8100 ] ], hood: [ 21.2800, - 157.8300, 'miami_condo' ] },
	sandiego: { name: 'San Diego', middle: [ 32.74, - 117.15 ], least: 18, spots: [ [ 32.7120, - 117.1600 ], [ 32.6810, - 117.1780 ], [ 32.7314, - 117.1500 ] ], hood: [ 32.7110, - 117.1600, 'loft' ] },
};
const near = ( [ lat, lon ] ) => ICON_PLACES.filter( i => Math.abs( i.lat - lat ) < 0.15 && Math.abs( i.lon - lon ) < 0.15 );
const file = path => fileURLToPath( new URL( `../drive/public/cities/kit/${ path }`, import.meta.url ) );

for ( const [ region, { name, middle, least, spots, hood } ] of Object.entries( CITIES ) ) {

	const icons = near( middle );
	test( `${ name }: each landmark has its model, light enough to load, and its own name`, () => {

		assert.ok( icons.length >= least, `${ icons.length }` );
		assert.equal( new Set( icons.map( i => i.id ) ).size, icons.length );
		for ( const { id, as = id } of icons ) {

			assert.ok( ICONS.includes( as ), as );
			assert.ok( statSync( file( `icons/${ as }.glb` ) ).size < 700_000, as );

		}

	} );

	test( `${ name }: a drive to see a landmark begins facing it, neither on top of it nor too far off`, () => {

		for ( const { id, heading, stand } of icons ) {

			assert.ok( stand, id );
			const { at: [ e, n ], heading: way } = standOf( { heading, stand }, 0, 0 ), [ , , tx = 0, tz = 0 ] = stand, a = heading * Math.PI / 180;
			const toward = Math.atan2( tx * Math.sin( a ) + tz * Math.cos( a ) - e, tx * Math.cos( a ) - tz * Math.sin( a ) - n ) * 180 / Math.PI;
			assert.ok( Math.abs( ( way - toward + 540 ) % 360 - 180 ) < 1, `${ id } looks ${ way }, it's at ${ toward }` );
			assert.ok( Math.hypot( e, n ) > 25 && Math.hypot( e, n ) < 450, `${ id } from ${ Math.hypot( e, n ) } m` );

		}

		for ( const icon of icons ) assert.ok( ! partOf( icon, 500, 500, 500 ), icon.id );

	} );

	test( `${ name }: its own region, trees and neighbourhoods, in every style it loads a picture of`, async () => {

		for ( const spot of spots ) assert.equal( regionAt( ...spot ), region, `${ spot }` );
		const look = placeLook( ...middle );
		assert.equal( look.name, name );
		for ( const list of [ look.street, look.park, look.forest ] ) assert.ok( Math.abs( list.reduce( ( sum, [ , share ] ) => sum + share, 0 ) - 1 ) < 0.011 );
		const styles = regionStyles( region );
		assert.ok( styles.length <= 20, `${ styles.length } styles` );
		for ( const style of [ ...styles, ...REGIONS[ region ].fronts ] ) assert.ok( existsSync( file( `walls/${ style }.webp` ) ) && existsSync( file( `walls-small/${ style }.webp` ) ), style );
		const [ lat, lon, style ] = hood, real = await realLooks( region, { south: lat - 0.01, north: lat + 0.01, west: lon - 0.01, east: lon + 0.01 } );
		const here = real.hoods.find( h => lat > h.s && lat < h.n && lon > h.w && lon < h.e )?.look ?? {};
		assert.ok( Object.values( here ).some( list => Array.isArray( list ) && list.includes( style ) ), `${ JSON.stringify( here ) }` );

	} );

}

test( 'the places round them keep the looks they had', () => {

	for ( const spot of [ [ 46.813, - 71.21 ], [ 39.29, - 76.612 ] ] ) assert.equal( regionAt( ...spot ), 'brickcity', `${ spot }` );
	assert.equal( regionAt( 40.75, - 73.98 ), 'nyc' );
	assert.equal( regionAt( 34.05, - 118.25 ), 'losangeles' );

} );

// A mesh that keeps what's put in it.
const keeper = () => { const points = []; return { points, tri: ( a, b, c ) => points.push( a, b, c ), slab: ( a, b, c, d ) => points.push( a, b, c, d ), quad: ( a, b, c, d ) => points.push( a, b, c, d ) }; };

for ( const [ name, whose, storey ] of [ [ 'mtl_plex', "Montreal's flats", 3.25 ], [ 'phl_row', "Philadelphia's rows", 3.1 ] ] ) test( `${ whose } stand over their own ground, and their steps and stairs stay off the sidewalk`, () => {

	for ( const room of [ 0, 0.6, 1.2, 3 ] ) for ( const shop of [ true, false ] ) for ( let index = 0; index < 16; index ++ ) {

		const walls = keeper(), plain = keeper(), iron = keeper(), floors = 1 + index % 3, L = 2.5 + index * 1.7;
		const ctx = { walls, plain, iron, kit: { base: () => 0, has: () => true }, name, tint: new Color( '#a4573f' ), at: e => 2 + e * 0.03, foot: 2, floors, storey, eave: 2 + floors * storey, seed: index * 37, index, roof: null };
		raiseFront( ctx, new Vector2( 0, 0 ), new Vector2( L, 0 ), { room, shop } );
		assert.ok( walls.points.length > 0 );
		for ( const [ x, y, z ] of [ ...walls.points, ...plain.points ] ) {

			assert.ok( [ x, y, z ].every( Number.isFinite ), `${ index }` );
			assert.ok( - x > - 0.35 && - x < L + 0.35, `${ index }: ${ - x } along ${ L } m` );
			// (Above the garden path, that runs on to the sidewalk, and below the balconies, that may hang a little over it.)
			if ( y > 2.2 + L * 0.03 && y < 2 + 2.2 ) assert.ok( Math.abs( z ) < Math.max( 0.45, room + 0.15 ) || Math.abs( z ) < 1.2 && z > 0, `${ index }: ${ z } m out, room for ${ room }` );
			assert.ok( y > - 2 && y < ctx.eave + 1.8, `${ index }: ${ y } m up` );

		}

	}

} );

test( "Montreal's made-up shops speak French, its neighbours' English", async () => {

	const { regionOf } = await import( '../src/drive-app/city/shop-fronts.js' );
	assert.deepEqual( [ [ 45.51, - 73.57 ], [ 46.81, - 71.21 ], [ 45.42, - 75.69 ], [ 44.48, - 73.21 ], [ 43.65, - 79.38 ] ].map( regionOf ), [ 'qc', 'qc', 'us', 'us', 'us' ] );

} );
