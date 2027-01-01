// The booms of logs and barges tied up along City Drive's working waterfronts (booms-plan.js, tows.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { planBooms } from '../src/drive-app/city/booms-plan.js';
import { buildMoored } from '../src/drive-app/city/tows.js';

// A kilometre of works on a river's north bank, the water 150 m wide to the south of it.
const wet = ( e, n ) => n < 0 && n > - 150, works = [ [ - 6000, 80, 6000, 80, 6000, 3000, - 6000, 3000 ] ];
const corners = ( { at: [ e, n ], heading, size: [ w, l ] } ) => { const a = heading * Math.PI / 180, s = Math.sin( a ), c = Math.cos( a ); return [ [ 1, 1 ], [ 1, - 1 ], [ - 1, 1 ], [ - 1, - 1 ], [ 0, 0 ] ].map( ( [ p, q ] ) => [ e + s * l / 2 * p + c * w / 2 * q, n + c * l / 2 * p - s * w / 2 * q ] ); };

test( 'booms and barges lie along the bank, in the water, off each other and off the piers', () => {

	const list = planBooms( works, { wet } );
	assert.ok( list.length >= 8 && list.length <= 30, `${ list.length }` );
	assert.ok( list.some( one => one.kind === 'logs' ) );
	for ( const one of list ) { for ( const [ e, n ] of corners( one ) ) assert.ok( wet( e, n ) && n > - 90, `${ e } ${ n }` ); for ( const [ e, n ] of one.piles ) assert.ok( wet( e, n ) ); }
	for ( const a of list ) for ( const b of list ) if ( a !== b ) { const dx = Math.abs( a.at[ 0 ] - b.at[ 0 ] ), dy = Math.abs( a.at[ 1 ] - b.at[ 1 ] ); assert.ok( dx >= ( a.size[ 1 ] + b.size[ 1 ] ) / 2 || dy >= ( a.size[ 0 ] + b.size[ 0 ] ) / 2 ); }
	const clear = e => Math.abs( e ) > 200;
	for ( const one of planBooms( works, { wet, clear } ) ) for ( const [ e ] of corners( one ) ) assert.ok( clear( e ) );
	assert.ok( planBooms( works, { wet, logs: false } ).every( one => one.kind === 'gravel' ) );

} );

test( 'none in a narrow creek or inland', () => {

	assert.equal( planBooms( works, { wet: ( e, n ) => n < 0 && n > - 40 } ).length, 0 );
	assert.equal( planBooms( works, { wet: () => false } ).length, 0 );

} );

test( 'they\'re drawn where they were put', () => {

	const list = planBooms( works, { wet } ), group = buildMoored( list ), mesh = group.children.find( o => o.isInstancedMesh ), kind = [ 'logs', 'chips', 'gravel' ].find( k => list.some( one => one.kind === k ) ), first = list.find( one => one.kind === kind );
	mesh.geometry.computeBoundingBox();
	const middle = mesh.geometry.boundingBox.getCenter( mesh.geometry.boundingBox.min.clone() ), m = mesh.instanceMatrix.array;
	const x = m[ 0 ] * middle.x + m[ 8 ] * middle.z + m[ 12 ], z = m[ 2 ] * middle.x + m[ 10 ] * middle.z + m[ 14 ];
	assert.ok( Math.hypot( - x - first.at[ 0 ], z - first.at[ 1 ] ) < 1.5, `${ - x } ${ z } ${ first.at }` );

} );
