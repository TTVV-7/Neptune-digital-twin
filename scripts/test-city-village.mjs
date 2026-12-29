import test from 'node:test';
import assert from 'node:assert/strict';
import { FENCE_STYLES } from '../src/drive-app/city/fences.js';
import { planPoles, WOOD } from '../src/drive-app/city/poles-plan.js';
import { KINDS, STYLES, planVillagePoles, planYardFences, twins } from '../src/drive-app/city/village-plan.js';

// A street 200 m long running east, 8 m wide, with houses 20 m back on its north side and none on its south.
const street = [ [ - 1000, 0, 1000, 0 ], 8, 'minor' ], homes = [ - 75, - 45, - 15, 15, 45, 75 ].map( x => [ x, 20 ] );
const fencesOf = ( { fences } ) => Array.from( { length: fences.length / 7 }, ( _, i ) => fences.slice( i * 7, i * 7 + 7 ) );

test( 'every garden has its fence along the street, past the walk, on the houses\' side only', () => {

	const list = fencesOf( planYardFences( [ street ], homes ) ), long = list.reduce( ( sum, f ) => sum + f[ 5 ] / 10, 0 );
	assert.ok( long > 185 && long < 209, `${ long } m` );
	assert.ok( list.every( f => Math.abs( f[ 3 ] - 73 ) < 2 ) );
	assert.ok( list.every( f => Math.abs( Math.abs( Math.sin( f[ 4 ] / 100 ) ) - 1 ) < 0.01 ) );
	assert.ok( list.some( f => STYLES[ f[ 0 ] ] === 'iron' ) );
	assert.equal( KINDS.reduce( ( sum, k ) => sum + k.share, 0 ), 100 );
	assert.ok( STYLES.every( s => FENCE_STYLES[ s ] ) );

} );

test( 'none where it cannot stand, on a path, on a bridge or by an empty field', () => {

	const free = x => x < 0, list = fencesOf( planYardFences( [ street ], homes, { free } ) );
	assert.ok( list.length && list.every( f => f[ 2 ] < 0 ) );
	assert.equal( planYardFences( [ street ], [] ).fences.length, 0 );
	assert.equal( planYardFences( [ [ street[ 0 ], 3, 'path' ], [ street[ 0 ], 8, 'minor', 6 ] ], homes ).fences.length, 0 );

} );

test( 'wooden poles down one side of the street, off its carriageway, joined by a wire', () => {

	const plan = planPoles( planVillagePoles( [ street ], homes, { apart: 38, free: ( x, y ) => Math.abs( y ) > 4 } ), { free: ( x, y ) => Math.abs( y ) > 4 } ), n = plan.poles.length / 4;
	assert.ok( n >= 4 && n <= 6, `${ n }` );
	const poles = Array.from( { length: n }, ( _, i ) => plan.poles.slice( i * 4, i * 4 + 4 ) );
	assert.ok( poles.every( p => p[ 3 ] === WOOD && Math.sign( p[ 1 ] ) === Math.sign( poles[ 0 ][ 1 ] ) && Math.abs( p[ 1 ] ) > 40 ) );
	assert.equal( plan.spans.length / 2, n - 1 );
	assert.equal( planVillagePoles( [ street ], [] ).length, 0 );

} );

test( 'a church mapped twice is one church; two churches side by side stay two', () => {

	const box = ( x, y, l, w ) => [ [ x, y ], [ x + l, y ], [ x + l, y + w ], [ x, y + w ] ], church = ( ring, source, name ) => ( { ring, area: ( ring[ 1 ][ 0 ] - ring[ 0 ][ 0 ] ) * ( ring[ 2 ][ 1 ] - ring[ 1 ][ 1 ] ), p: { '@geometry_source': source, '@name': name } } );
	const osm = church( box( 0, 14, 26, 10 ), 'OpenStreetMap', 'biserica' ), measured = church( box( 1, 0, 24, 9 ), 'Esri Community Maps' );
	assert.deepEqual( twins( [ osm, measured ] ), [ [ 1, 0 ] ] );
	assert.deepEqual( twins( [ osm, church( box( 1, 0, 24, 9 ), 'OpenStreetMap' ) ] ), [] );
	assert.deepEqual( twins( [ osm, church( box( 1, 0, 24, 9 ), 'Esri Community Maps', 'capela' ) ] ), [] );
	assert.deepEqual( twins( [ osm, church( box( 1, - 40, 24, 9 ), 'Esri Community Maps' ) ] ), [] );
	assert.deepEqual( twins( [ osm, church( box( 1, 0, 10, 8 ), 'Esri Community Maps' ) ] ), [] );

} );
