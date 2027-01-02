// The docks and doors of warehouses: node --test scripts/test-city-warehouse-doors.mjs
import assert from 'node:assert/strict';
import test from 'node:test';
import { BAY, beforeDoors, DOORS, isWarehouse, planWarehouseDoors } from '../src/drive-app/city/warehouse-doors-plan.js';
import { warehouseDoorParts, warehouseShapes } from '../src/drive-app/city/warehouse-doors.js';
import { worksSpots } from '../src/drive-app/city/works-yards.js';

const box = ( x, y, w, d, high = 9 ) => ( { ring: [ [ x, y ], [ x + w, y ], [ x + w, y + d ], [ x, y + d ] ], area: w * d, high } );
const run = steps => { let step; while ( ! ( step = steps.next() ).done ); return step.value; };
// (A street along n = 0, 4 m either side.)
const edge = ( e, n ) => Math.abs( n ) - 4, lie = () => 5;
const inside = ( { ring }, e, n ) => e > ring[ 0 ][ 0 ] && e < ring[ 2 ][ 0 ] && n > ring[ 0 ][ 1 ] && n < ring[ 2 ][ 1 ];
const plan = ( buildings, more ) => run( planWarehouseDoors( buildings, { edge, lie, free: ( e, n ) => Math.abs( n ) > 4.2 && ! buildings.some( b => inside( b, e, n ) ), ...more } ) );
const big = box( - 50, 14, 100, 60 );

test( 'a big one has a row of docks, an office toward the street and doors on its other walls, none over another', () => {

	const list = plan( [ big ] ), of = kind => list.filter( one => one.kind === kind );
	assert.ok( of( 'dock' ).length >= 8 && of( 'dock' ).length <= 26 );
	assert.equal( of( 'office' ).length, 1 );
	assert.deepEqual( of( 'office' )[ 0 ].out.map( v => Math.round( v ) + 0 ), [ 0, - 1 ] );
	assert.ok( of( 'roll' ).length > 2 && of( 'side' ).length > 2 );
	// (Too near the street to back a trailer in: the docks are round the back.)
	for ( const { out } of of( 'dock' ) ) assert.equal( Math.round( out[ 1 ] ), 1 );
	for ( const [ i, a ] of list.entries() ) for ( const b of list.slice( i + 1 ) ) if ( a.out[ 0 ] === b.out[ 0 ] && a.out[ 1 ] === b.out[ 1 ] ) assert.ok( Math.hypot( a.at[ 0 ] - b.at[ 0 ], a.at[ 1 ] - b.at[ 1 ] ) >= ( DOORS[ a.kind ].wide + DOORS[ b.kind ].wide ) / 2 - 0.01 );

} );

test( 'a small one is units side by side', () => {

	const list = plan( [ box( - 20, 12, 42, 18, 6 ) ] );
	assert.deepEqual( [ ...new Set( list.map( one => one.kind ) ) ], [ 'unit' ] );
	assert.equal( list.length, 5 );

} );

test( 'none where a shop has the wall, the ground falls away or something stands before it', () => {

	assert.equal( plan( [ big ], { shop: () => true } ).length, 0 );
	assert.equal( plan( [ big ], { lie: ( e, n ) => 5 + e * 0.4 + n * 0.4 } ).length, 0 );
	assert.equal( plan( [ big ], { free: () => false } ).length, 0 );
	assert.equal( plan( [ box( - 50, 14, 100, 60, 2.5 ) ] ).length, 0 );

} );

test( 'a trailer stands square before a dock, and no pallets before a door', () => {

	const list = plan( [ big ] ), before = beforeDoors( list ), footprints = [ { p: big.ring.map( ( [ x, y ] ) => ( { x, y } ) ), style: 'industrial', area: big.area } ];
	const spots = worksSpots( footprints, { at: lie, before, taken: ( e, n ) => Math.abs( n ) < 4.2 || inside( big, e, n ) } ), trailers = spots.filter( s => s[ 0 ] === 'trailer' );
	assert.ok( trailers.length );
	for ( const [ , e ] of trailers ) assert.ok( list.some( one => ( one.kind === 'dock' || one.kind === 'roll' ) && Math.abs( one.at[ 0 ] - e ) < 0.1 ), `${ e }` );
	for ( const [ name, e, n ] of spots ) if ( name !== 'trailer' ) assert.ok( ! before( e, n ) );
	assert.ok( BAY > DOORS.dock.wide );

} );

test( 'only warehouses and works sheds have them, and not one that is a business with its own front', () => {

	const shed = { style: 'industrial', area: 2000, foot: 0, top: 9 };
	assert.ok( isWarehouse( shed ) );
	for ( const more of [ { style: 'glass_teal' }, { trade: true }, { house: true }, { area: 50 }, { top: 2 } ] ) assert.ok( ! isWarehouse( { ...shed, ...more } ) );

} );

test( 'they are light: a few shapes, plain further off', () => {

	for ( const { near, far } of Object.values( warehouseShapes() ) ) { assert.ok( near.s.isBufferGeometry && near.lit.isBufferGeometry && near.triangles < 520 ); assert.ok( far.triangles <= 150 ); }
	const made = run( warehouseDoorParts( plan( [ big ] ) ) );
	assert.ok( made.count.dock > 7 && made.group.children.length <= 15 );
	// (An office's glass and a dock's lamp are drawn apart, lit after dark: a mesh near, one far, and that.)
	assert.equal( run( warehouseDoorParts( [ { kind: 'office', at: [ 0, 0 ], out: [ 0, - 1 ], y: 3, high: 8, seed: 0.4, paint: 0.3 } ] ) ).group.children.length, 3 );
	assert.equal( run( warehouseDoorParts( [] ) ), null );

} );
