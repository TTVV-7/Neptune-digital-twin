// City Drive's railway platforms (platforms-plan.js, platforms.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import { GAP, middleOf, planPlatforms, platformZone, ringOf } from '../src/drive-app/city/platforms-plan.js';
import { buildPlatforms, layPlatform } from '../src/drive-app/city/platforms.js';
import { Parts } from '../src/drive-app/city/bridge-parts.js';

const p = tags => ( { source_tags: JSON.stringify( tags ) } ), track = ( y, kind = 'rail' ) => ( { line: [ [ - 300, y ], [ 0, y ], [ 300, y ] ], kind } );
const base = { lie: () => 20, half: 500, zone: platformZone( 47.99, 7.84 ), stations: [ { x: 20, y: 30, name: 'Freiburg' } ] };
const island = [ [ - 100, - 4 ], [ 100, - 4 ], [ 100, 4 ], [ - 100, 4 ], [ - 100, - 4 ] ];

test( 'an island between two tracks: its edges as far off as a train needs, a roof over its middle, the station\'s name', () => {

	const [ one, more ] = planPlatforms( [ { ring: island, p: p( { train: 'yes' } ) } ], { ...base, tracks: [ track( 5 ), track( - 5 ) ] } );
	assert.equal( more, undefined );
	for ( const [ , y, left, right, top, a, b ] of one.spots ) { assert.ok( Math.abs( left + y * 1 - 0 - ( 5 - GAP.rail ) ) < 0.4 || Math.abs( left - y - ( 5 - GAP.rail ) ) < 0.4, `${ y } ${ left }` ); assert.ok( Math.abs( left + right - 2 * ( 5 - GAP.rail ) ) < 0.05 ); assert.ok( a && b ); assert.ok( Math.abs( top - 20.62 ) < 1e-6 ); }
	assert.ok( Math.abs( one.spots[ one.spots.length - 1 ][ 0 ] - one.spots[ 0 ][ 0 ] ) > 185, 'from end to end' );
	assert.ok( one.roof && one.roof[ 1 ] - one.roof[ 0 ] > 10 );
	assert.equal( one.name, 'Freiburg' );
	assert.equal( ringOf( one ).length, one.spots.length * 2 );

} );

test( 'a plain line beside a track is one too, a bus stop or one with no track isn\'t, nor one under a station hall', () => {

	const line = [ [ - 40, 3 ], [ 40, 3 ] ];
	assert.equal( planPlatforms( [ { line, p: p( { train: 'yes' } ) } ], { ...base, tracks: [ track( 0 ) ] } ).length, 1 );
	assert.equal( planPlatforms( [ { line, p: p( { bus: 'yes' } ) } ], { ...base, tracks: [ track( 0 ) ] } ).length, 0 );
	assert.equal( planPlatforms( [ { line, p: p( {} ) } ], { ...base, tracks: [ track( 60 ) ] } ).length, 0 );
	assert.equal( planPlatforms( [ { line, p: p( {} ) } ], { ...base, tracks: [ track( 0 ) ], covered: () => true } ).length, 0 );
	assert.equal( planPlatforms( [ { line, p: p( { level: '-1' } ) } ], { ...base, tracks: [ track( 0 ) ] } ).length, 0 );

} );

test( 'mapped twice, it stands once; a tram\'s is low; a height the map gives counts', () => {

	const line = [ [ - 90, 0 ], [ 90, 0 ] ];
	assert.equal( planPlatforms( [ { line, p: p( {} ) }, { ring: island, p: p( {} ) } ], { ...base, tracks: [ track( 5 ) ] } ).length, 1 );
	const [ tram ] = planPlatforms( [ { line: [ [ - 15, 3 ], [ 15, 3 ] ], p: p( {} ) } ], { ...base, tracks: [ track( 0, 'tram' ) ] } );
	assert.ok( tram.rise < 0.35 && tram.kind === 'tram' );
	assert.ok( Math.abs( planPlatforms( [ { ring: island, p: p( { height: '4\'' } ) } ], { ...base, tracks: [ track( 5 ) ] } )[ 0 ].rise - 1.22 ) < 0.01 );

} );

test( 'a curved outline keeps its middle', () => {

	const arc = ( r, back ) => Array.from( { length: 25 }, ( _, i ) => { const t = ( back ? 24 - i : i ) / 24 * 0.8; return [ Math.sin( t ) * r, Math.cos( t ) * r ]; } );
	for ( const [ x, y ] of middleOf( [ ...arc( 200 ), ...arc( 208, true ) ] ).slice( 1, - 1 ) ) assert.ok( Math.abs( Math.hypot( x, y ) - 204 ) < 1, `${ Math.hypot( x, y ) }` );

} );

test( 'drawn, no part of it is over the rails\' own room, and every shape is a real one', () => {

	for ( const [ lat, lon ] of [ [ 48, 8 ], [ 53.9, - 1.1 ], [ 34.7, 135.8 ], [ 41, - 73.5 ], [ 45, - 93 ] ] ) {

		const list = planPlatforms( [ { ring: island, p: p( {} ) }, { line: [ [ - 30, 13 ], [ 30, 13 ] ], p: p( {} ) } ], { ...base, zone: platformZone( lat, lon ), tracks: [ track( 5 ), track( - 5 ), track( 10 ) ] } );
		assert.equal( list.length, 2 );
		const parts = new Parts( ( [ e, y, n ] ) => new Vector3( - e, y, n ), 200 ), made = list.map( one => layPlatform( parts, one ) );
		assert.ok( made[ 0 ].count.posts > 5 && made[ 0 ].count.benches > 2 && made[ 0 ].signs.length > 2 && made[ 1 ].count.benches === 1 );
		for ( const { position, size } of parts.pieces.values() ) for ( let i = 0; i < size; i += 3 ) { assert.ok( Number.isFinite( position[ i ] + position[ i + 1 ] + position[ i + 2 ] ) ); for ( const y of [ 5, - 5, 10 ] ) assert.ok( Math.abs( position[ i + 2 ] - y ) > 1.5, `clear of the track at ${ y }: ${ position[ i + 2 ] }` ); }

	}
	const built = buildPlatforms( { list: planPlatforms( [ { ring: island, p: p( {} ) } ], { ...base, tracks: [ track( 5 ) ] } ) } );
	assert.ok( built.solid && built.count.platforms === 1 );
	built.update( { x: 0, z: 0 } );

} );
