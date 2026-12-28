// Rio de Janeiro, Toronto, Mexico City, Buenos Aires and São Paulo in City Drive: their landmarks' models and places (icon-places.js),
// their house fronts (fronts-americas.js), their neighbourhoods, trees and signs, and their street things (americas-plan.js,
// americas-kit.js).
// node --test scripts/test-city-americas.mjs
import assert from 'node:assert/strict';
import { existsSync, statSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { Color, Vector2 } from 'three';
import { CITY_HITS } from '../src/drive-app/city-board.js';
import { AMERICAS_SIGNS, BLADES, blade, BOARDS, board, mural, MURALS } from '../src/drive-app/city/americas-signs.js';
import '../src/drive-app/city/americas-kit.js';
import '../src/drive-app/city/london-kit.js';
import '../src/drive-app/city/miami-kit.js';
import { planAmericas } from '../src/drive-app/city/americas-plan.js';
import { raiseFront } from '../src/drive-app/city/fronts.js';
import { ICON_PLACES, partOf, standOf } from '../src/drive-app/city/icon-places.js';
import { ICONS } from '../src/drive-app/city/landmarks.js';
import { placeLook } from '../src/drive-app/city/looks.js';
import { KIT, shapeOf } from '../src/drive-app/city/new-york-kit.js';
import { PEAKS, peaked } from '../src/drive-app/city/peaks.js';
import { KERBS } from '../src/drive-app/city/new-york-plan.js';
import { realLooks } from '../src/drive-app/city/real-looks.js';
import { regionAt, REGIONS, regionStyles } from '../src/drive-app/city/regions.js';
import { layoutOf } from '../src/drive-app/city/walls.js';

const CITIES = {
	rio: { name: 'Rio de Janeiro', middle: [ - 22.945, - 43.195 ], least: 14, spots: [ [ - 22.9700, - 43.1835 ], [ - 22.9095, - 43.1790 ], [ - 23.0000, - 43.3600 ] ], hood: [ - 22.9880, - 43.2480, 'rough_brick' ] },
	toronto: { name: 'Toronto', middle: [ 43.655, - 79.385 ], least: 14, spots: [ [ 43.6680, - 79.4060 ], [ 43.6480, - 79.3800 ], [ 43.6900, - 79.3000 ] ], hood: [ 43.6670, - 79.3650, 'bay_gable' ] },
	mexico: { name: 'Mexico City', middle: [ 19.425, - 99.165 ], least: 14, spots: [ [ 19.4326, - 99.1332 ], [ 19.3500, - 99.1620 ], [ 19.4848, - 99.1178 ] ], hood: [ 19.4320, - 99.1350, 'casona' ] },
	buenosaires: { name: 'Buenos Aires', middle: [ - 34.6, - 58.395 ], least: 14, spots: [ [ - 34.6037, - 58.3816 ], [ - 34.6394, - 58.3628 ], [ - 34.5850, - 58.4300 ] ], hood: [ - 34.6394, - 58.3630, 'conventillo' ] },
	saopaulo: { name: 'São Paulo', middle: [ - 23.56, - 46.65 ], least: 18, spots: [ [ - 23.5505, - 46.6333 ], [ - 23.5614, - 46.6559 ], [ - 23.6100, - 46.6980 ] ], hood: [ - 23.5480, - 46.6370, 'casona' ] },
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
			assert.ok( existsSync( file( `icons/${ as }.glb` ) ), as );
			assert.ok( statSync( file( `icons/${ as }.glb` ) ).size < 700_000, `${ as }: ${ statSync( file( `icons/${ as }.glb` ) ).size }` );

		}

		const sheet = REGIONS[ region ].sheet;
		assert.ok( AMERICAS_SIGNS[ sheet ] );
		assert.ok( statSync( file( `${ sheet }.webp` ) ).size < 400_000 && statSync( file( `${ sheet }-small.webp` ) ).size < 200_000 );

	} );

	test( `${ name }: a drive to see a landmark begins facing it, and far enough off`, () => {

		for ( const { id, heading, stand } of icons.filter( i => i.stand ) ) {

			const { at: [ e, n ], heading: way } = standOf( { heading, stand }, 0, 0 ), [ , , tx = 0, tz = 0 ] = stand, a = heading * Math.PI / 180;
			const toward = Math.atan2( tx * Math.sin( a ) + tz * Math.cos( a ) - e, tx * Math.cos( a ) - tz * Math.sin( a ) - n ) * 180 / Math.PI;
			assert.ok( Math.abs( ( way - toward + 540 ) % 360 - 180 ) < 1, `${ id } looks ${ way }, it's at ${ toward }` );
			assert.ok( Math.hypot( e, n ) > 25, `${ id } from ${ Math.hypot( e, n ) } m` );

		}

		for ( const icon of icons ) assert.ok( ! partOf( icon, 500, 500, 500 ), icon.id );

	} );

	test( `${ name}: its own region, trees and neighbourhoods, in every style it loads a picture of`, async () => {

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

	test( `${ name }: its street things are light, plainer from far off, and score by names the board knows`, () => {

		const rules = KERBS[ region ];
		assert.equal( rules.plan, planAmericas );
		for ( const [ kind ] of [ ...rules.corner, ...rules.turning, ...rules.kerb ] ) {

			const near = shapeOf( kind ).attributes.position.count, far = KIT[ `${ kind }-far` ] ? shapeOf( `${ kind }-far` ).attributes.position.count : 0;
			assert.ok( far <= near && near < 6000, `${ kind }: ${ near }, ${ far }` );

		}

		const put = [], net = { edges: [ { id: 1, length: 900, width: 12, trim: [ 5, 5 ], middle: { p: [ 0, 0, 900, 0 ] } } ] };
		const steps = planAmericas( { net, corners: [], rules, put: ( kind, e, n ) => put.push( { kind, e, n } ), stand: () => null, clear: () => true, taken: { free: () => true }, roomFrom: () => 5, road: () => false, small: false } );
		while ( ! steps.next().done );
		assert.ok( put.length > 10, `${ put.length }` );
		for ( const { kind, n } of put ) assert.ok( Math.abs( n ) > 6 && Math.abs( n ) < 6 + 0.4 + 5, `${ kind } at ${ n }` );

	} );

}

test( 'the board knows what the new street things are called', () => {

	for ( const name of [ 'Coconut cart', 'Newsstand', 'Litter bin', 'Bollards', 'Taco stand', 'Shoeshine chair', 'Flower stall', 'Bike stand' ] ) assert.ok( CITY_HITS.has( name ), name );

} );

test( 'the places round them keep the looks they had', () => {

	assert.equal( regionAt( - 23.5505, - 46.6333 ), 'saopaulo' );
	assert.equal( regionAt( 20.6597, - 103.3496 ), 'latin' );
	assert.equal( regionAt( - 34.9011, - 56.1645 ), 'plata' );
	assert.equal( regionAt( 45.51, - 73.57 ), 'montreal' );
	assert.equal( regionAt( 46.813, - 71.21 ), 'brickcity' );
	assert.equal( regionAt( 43.25, - 79.87 ), 'us' );

} );

test( 'their signs are each a piece of the sheet of their own', () => {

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

// A mesh that keeps what's put in it.
const keeper = () => { const points = []; return { points, tri: ( a, b, c ) => points.push( a, b, c ), slab: ( a, b, c, d ) => points.push( a, b, c, d ), quad: ( a, b, c, d ) => points.push( a, b, c, d ) }; };
const kit = { base: () => 0, has: () => true };

test( 'a front built out from its wall stands over its own ground, and no further out than the sidewalk has room for', () => {

	for ( const name of [ 'latin_flats', 'casona', 'bay_gable', 'conventillo' ] ) for ( const sheet of [ 'rio-signs', 'miami-signs' ] ) for ( const shop of [ true, false ] ) for ( let index = 0; index < 12; index ++ ) {

		const walls = keeper(), plain = keeper(), iron = keeper(), signs = keeper(), storey = 3.2, floors = 1 + index % 6, L = 5 + index * 2;
		const ctx = { walls, plain, iron, signs, sheet, kit, name, tint: new Color( '#c0b090' ), at: () => 2, foot: 2, floors, storey, eave: 2 + floors * storey, seed: index * 37, index, facade: () => [ 256 * floors, index, layoutOf( name, floors ) ], roof: null, inside: () => false, deep: 9 };
		raiseFront( ctx, new Vector2( 0, 0 ), new Vector2( L, 0 ), { room: 2.5, shop } );
		assert.ok( walls.points.length > 0, name );
		if ( sheet === 'miami-signs' ) assert.equal( signs.points.length, 0, 'none of another city\'s signs' );
		for ( const [ x, y, z ] of [ ...walls.points, ...plain.points, ...signs.points ] ) {

			assert.ok( [ x, y, z ].every( Number.isFinite ), `${ name } ${ index }` );
			assert.ok( - x > - 1.5 && - x < L + 1.5, `${ name } ${ index }: ${ - x } along ${ L } m` );
			assert.ok( - z < 4.2 && - z > ( name === 'bay_gable' ? - 6 : - 1.6 ), `${ name } ${ index }: ${ - z } m out` );
			assert.ok( y > - 2 && y < ctx.eave + 6, `${ name } ${ index }: ${ y } m up` );

		}

	}

} );

test( 'made-up shops speak the city\'s language', async () => {

	const { regionOf: tongue } = await import( '../src/drive-app/city/shop-fronts.js' );
	assert.deepEqual( [ [ - 22.97, - 43.18 ], [ 43.65, - 79.4 ], [ 19.4, - 99.17 ], [ - 34.6, - 58.4 ], [ 25.79, - 80.13 ], [ 29.7, - 95.4 ] ].map( tongue ), [ 'br', 'us', 'es', 'es', 'us', 'us' ] );

} );

test( 'Santa Teresa has its yellow tram, downtown Rio the usual, Toronto red ones', async () => {

	const { streetcar, streetcarsOf } = await import( '../src/drive-app/city/streetcars.js' ), at = ( region, lat, lon ) => streetcarsOf( { region, origin: [ lat, lon ] } );
	assert.equal( at( 'rio', - 22.9205, - 43.1865 ).kindAt( 0, 0 ), 'bonde' );
	assert.equal( at( 'rio', - 22.9000, - 43.1800 ).kindAt( 0, 0 ), null );
	assert.deepEqual( at( 'toronto', 43.65, - 79.4 ).names, [] );
	const { geometry, length } = streetcar( 'bonde' );
	assert.ok( geometry.attributes.position.count / 3 < 4000 && length < 9 );

} );

test( "Rio's rocks have their real summits, and nothing else is moved", () => {

	const top = id => { const p = PEAKS.find( q => q.id === id ); return peaked( p.lat, p.lon, 100 ); };
	assert.equal( top( 'sugarloaf' ), 396 );
	assert.equal( top( 'corcovado' ), 704 );
	// Christ stands on his summit, over the road up behind him.
	const christ = ICON_PLACES.find( icon => icon.id === 'christ-the-redeemer' );
	assert.ok( peaked( christ.lat, christ.lon, 500 ) > 700 && peaked( christ.lat, christ.lon - 0.0008, 500 ) < 700 );
	// Botafogo's beach, and a hill higher than the shape given, stay as the map has them.
	assert.equal( peaked( - 22.947, - 43.182, 3 ), 3 );
	assert.equal( peaked( - 22.94945, - 43.15655, 500 ), 500 );

} );

test( "Chile's port hills wear painted iron, and only the city itself", () => {

	assert.equal( regionAt( -33.0425, -71.627 ), 'valparaiso' );
	assert.equal( regionAt( -53.163, -70.911 ), 'chilesouth' );
	assert.equal( regionAt( -42.48, -73.764 ), 'chilesouth' );
	assert.equal( regionAt( -33.45, -70.66 ), 'plata' );
	for ( const name of [ 'valparaiso', 'chilesouth' ] ) { assert.ok( regionStyles( name ).includes( 'conventillo' ) && regionStyles( name ).includes( 'americas_trim' ) ); assert.ok( REGIONS[ name ].paint.conventillo.length > 8 ); }

} );
