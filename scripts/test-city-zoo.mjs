import test from 'node:test';
import assert from 'node:assert/strict';
import { animalOf, pennedIn, planZoo, zooOf, zooPens, zooTest } from '../src/drive-app/city/zoo-plan.js';
import { zooParts, zooShapes } from '../src/drive-app/city/zoo.js';
import { KINDS } from '../src/drive-app/city/wild-kinds.js';
import { createWild } from '../src/drive-app/city/wild-sim.js';

const box = ( x, y, w, h ) => [ [ x - w, y - h ], [ x + w, y - h ], [ x + w, y + h ], [ x - w, y + h ] ];
const done = parts => { let one; do one = parts.next(); while ( ! one.done ); return one.value; };

test( 'an animal is known by its name, and one the game has none like is left out', () => {

	for ( const [ text, who ] of [ [ 'Bactrian Camel', 'camel' ], [ 'European Reindeer', 'elk' ], [ 'Elefantenhaus', 'elephant' ], [ 'Wood Bison', 'zebu' ], [ 'Girafes', 'giraffe' ], [ 'シマウマ', 'zebra' ], [ 'en:Brown bear', 'bear' ], [ 'Polar Bear', null ], [ 'Red Panda', null ], [ 'Lion Exhibit', null ], [ 'Western Lowland Gorilla', null ], [ 'Sea Lion Pool', null ] ] ) assert.equal( animalOf( text ), who, text );
	assert.equal( pennedIn( { '@name': 'Bison', source_tags: '{"attraction":"animal","barrier":"fence"}' } ), 'zebu' );
	assert.equal( pennedIn( { '@name': 'Elephant and Castle', source_tags: '{"barrier":"fence"}' } ), null );
	assert.equal( zooOf( { class: 'zoo', '@name': 'London Zoo' } ), 'zoo' );
	assert.equal( zooOf( { class: 'zoo', '@name': 'Maplewood Farm' } ), 'farm' );
	assert.equal( zooOf( { class: 'zoo', '@name': 'Vancouver Aquarium' } ), null );
	assert.equal( zooOf( { class: 'park', '@name': 'Zoo Park' } ), null );

} );

test( 'the map\'s pens are kept; a zoo with none is given its own, fenced all round and apart from each other', () => {

	const mapped = planZoo( [ { ring: box( 0, 0, 300, 300 ), kind: 'zoo' } ], [ 0, 1, 2 ].map( k => ( { ring: box( k * 80, 0, 20, 20 ), who: 'camel' } ) ) );
	assert.equal( mapped.pens.length, 3 );
	assert.equal( mapped.fences.length, 0 );
	const made = planZoo( [ { ring: box( 0, 0, 200, 200 ), kind: 'zoo' } ], [], { free: x => Math.abs( x ) > 5 } ), { all, at } = zooPens( made );
	assert.ok( made.pens.length >= 8 && made.boards.length === made.pens.length && made.sheds.length === made.pens.length && made.fences.length > 150 );
	assert.equal( new Set( made.pens.map( pen => pen[ 0 ] ) ).size, made.pens.length );
	for ( const pen of all ) { assert.ok( KINDS[ pen.who ], pen.who ); assert.equal( at( ...pen.mid ), pen ); assert.ok( pen.ring.every( ( [ x, y ] ) => all.every( other => other === pen || ! at( x, y ) || at( x, y ) === pen ) ) ); }
	assert.ok( made.fences.every( f => Math.abs( f[ 0 ] ) > 50 ) );
	const on = zooTest( made );
	assert.ok( on( made.fences[ 0 ][ 0 ] / 10, made.fences[ 0 ][ 1 ] / 10 ) && ! on( 1000, 0 ) && zooTest( null ) === null );
	assert.equal( planZoo( [ { ring: box( 0, 0, 20, 20 ), kind: 'zoo' } ], [] ), null );
	assert.equal( planZoo( [ { ring: box( 0, 0, 40, 40 ), kind: 'farm' } ], [] ).pens[ 0 ][ 0 ], 'cow' );

} );

test( 'fences and boards are drawn on the ground, light, and stop a car', () => {

	const made = planZoo( [ { ring: box( 0, 0, 150, 150 ), kind: 'zoo' } ], [] ), { group, solid, count } = done( zooParts( made, ( e, n ) => e * 0.02 ) );
	assert.equal( count.fences, made.fences.length );
	assert.ok( solid.children[ 0 ].geometry.attributes.position.count > 0 && ! solid.children[ 0 ].visible && group.children.length );
	for ( const { near, far } of Object.values( zooShapes() ) ) assert.ok( near.userData.triangles < 400 && far.userData.triangles <= near.userData.triangles, `${ near.userData.triangles }` );
	assert.equal( done( zooParts( null, () => 0 ) ), null );

} );

test( 'the animals stay in their pens, even with a car tearing past', () => {

	const { all, at } = zooPens( planZoo( [ { ring: box( 0, 0, 150, 150 ), kind: 'zoo' } ], [] ) );
	let seed = 7;
	const wild = createWild( { lives: { sea: { shoals: [], pods: [] }, lake: { shoals: [], pods: [] }, land: [], sky: [] }, random: () => ( seed = ( seed * 16807 ) % 2147483647 ) / 2147483647, land: { waterAt: () => null, kindAt: ( e, n ) => at( e, n )?.name ?? 'green', heightAt: () => 0, blocked: () => false, roadAt: () => false, zoo: ( e, n, reach ) => all.map( pen => ( { who: pen.who, name: pen.name, area: pen.area, e: pen.mid[ 0 ], n: pen.mid[ 1 ] } ) ).filter( pen => Math.hypot( pen.e - e, pen.n - n ) < reach ) } } );
	for ( let t = 0; t < 2400; t ++ ) {

		wild.update( 1 / 30, { east: Math.sin( t / 90 ) * 60, north: Math.cos( t / 90 ) * 60, heading: t / 90, speed: 12, long: 4.5, wide: 1.9, low: true, afloat: false, active: true } );
		for ( const group of wild.groups ) for ( const beast of group.folk ) assert.equal( at( beast.e, beast.n )?.name, group.zoo, `${ group.id } out at ${ t }` );

	}
	assert.ok( wild.groups.length >= 4, `${ wild.groups.length }` );

} );
