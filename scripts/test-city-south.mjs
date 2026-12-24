// Melbourne and Cape Town in City Drive: their landmarks' models and places (icon-places.js), their neighbourhoods, trees and
// street character, and Bo-Kaap's houses built out from the wall (fronts-cape-town.js).
// node --test scripts/test-city-south.mjs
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
	melbourne: { name: 'Melbourne', middle: [ - 37.83, 144.97 ], least: 24, spots: [ [ - 37.8136, 144.9631 ], [ - 37.8676, 144.9767 ], [ - 37.7990, 144.9780 ] ], hood: [ - 37.8000, 144.9780, 'syd_terrace' ] },
	capetown: { name: 'Cape Town', middle: [ - 33.93, 18.43 ], least: 17, spots: [ [ - 33.9205, 18.4150 ], [ - 33.9512, 18.3776 ], [ - 34.1080, 18.4700 ] ], hood: [ - 33.9205, 18.4145, 'cape_row' ] },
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

		for ( const { id, heading, stand } of icons.filter( i => i.stand ) ) {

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
		assert.ok( [ ...here.low ?? [], ...here.house ?? [] ].includes( style ), `${ JSON.stringify( here ) }` );

	} );

}

test( 'the places round them keep the looks they had', () => {

	assert.equal( regionAt( - 33.87, 151.2 ), 'sydney' );
	for ( const spot of [ [ - 27.47, 153.03 ], [ - 26.2, 28.05 ], [ - 38.15, 144.36 ], [ - 36.85, 174.76 ] ] ) assert.equal( regionAt( ...spot ), 'austral', `${ spot }` );

} );

// A mesh that keeps what's put in it.
const keeper = () => { const points = []; return { points, tri: ( a, b, c ) => points.push( a, b, c ), slab: ( a, b, c, d ) => points.push( a, b, c, d ), quad: ( a, b, c, d ) => points.push( a, b, c, d ) }; };

test( "Bo-Kaap's houses stand over their own ground, and their steps stay off the sidewalk", () => {

	for ( const room of [ 0, 0.6, 1.2, 3 ] ) for ( const shop of [ true, false ] ) for ( let index = 0; index < 16; index ++ ) {

		const walls = keeper(), plain = keeper(), iron = keeper(), storey = 3.4, floors = 1 + index % 3, L = 2.5 + index * 1.7;
		// (On a street that climbs, as all of them do.)
		const ctx = { walls, plain, iron, kit: { base: () => 0, has: () => true }, name: 'cape_row', tint: new Color( '#e8457a' ), at: e => 2 + e * 0.08, foot: 2, floors, storey, eave: 2 + floors * storey, seed: index * 37, index, roof: null };
		raiseFront( ctx, new Vector2( 0, 0 ), new Vector2( L, 0 ), { room, shop } );
		assert.ok( walls.points.length > 0 );
		for ( const [ x, y, z ] of [ ...walls.points, ...plain.points ] ) {

			assert.ok( [ x, y, z ].every( Number.isFinite ), `${ index }` );
			assert.ok( - x > - 0.3 && - x < L + 0.3, `${ index }: ${ - x } along ${ L } m` );
			assert.ok( - z > - 1.2 && - z < Math.max( 0.35, room + 0.1 ) || z > - 0.35 && z < 1.2, `${ index }: ${ z } m out, room for ${ room }` );
			assert.ok( y > - 2 && y < ctx.eave + 1.6, `${ index }: ${ y } m up` );

		}

	}

} );
