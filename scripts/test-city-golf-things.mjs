import assert from 'node:assert/strict';
import test from 'node:test';
import { FAIRWAY, GREEN, SAND, TEE } from '../src/drive-app/city/golf-plan.js';
import { planGolfThings } from '../src/drive-app/city/golf-things-plan.js';
import { golfShapes, golfThingParts } from '../src/drive-app/city/golf-things.js';
import { settlerTest } from '../src/drive-app/city/settlers-plan.js';
import { SMASH } from '../src/drive-app/city/smash.js';

const run = steps => { let r; while ( ! ( r = steps.next() ).done ); return r.value; };
const box = ( x, y, a, b ) => [ [ x - a, y - b ], [ x + a, y - b ], [ x + a, y + b ], [ x - a, y + b ] ].flatMap( p => p.map( v => Math.round( v * 10 ) ) );
// Six holes side by side, each 300 m to the north.
const laid = Array.from( { length: 6 }, ( _, i ) => i * 60 - 150 ).flatMap( x => [ [ FAIRWAY, 0, box( x, 0, 14, 110 ) ], [ TEE, 0, box( x, - 150, 3, 7 ) ], [ TEE, 0, box( x, - 132, 3, 5 ) ], [ GREEN, 0, box( x, 150, 11, 11 ) ], [ SAND, 0, box( x + 18, 150, 4, 5 ) ] ] );
const golf = { laid, pins: [], rings: [ box( 0, 0, 250, 250 ) ] }, house = [ [ 190, - 200 ], [ 225, - 200 ], [ 225, - 180 ], [ 190, - 180 ] ];

test( 'a sign to a hole, markers to each tee, carts off what is mown and a row at the clubhouse', () => {

	const plan = planGolfThings( golf, { buildings: [ house ], free: ( x, y ) => ! ( x > 189 && x < 226 && y > - 201 && y < - 179 ) } );
	assert.equal( plan.markers.length, 12 );
	assert.equal( plan.tees.length, 6 );
	assert.equal( plan.rakes.length, 6 );
	for ( const { heading } of plan.markers ) assert.ok( Math.cos( heading ) > 0.9 );
	for ( const { at: [ x, y ] } of [ ...plan.tees, ...plan.carts ] ) for ( const [ made, , r ] of laid ) if ( made !== FAIRWAY ) assert.ok( ! ( x * 10 > r[ 0 ] && x * 10 < r[ 2 ] && y * 10 > r[ 1 ] && y * 10 < r[ 5 ] ) );
	assert.ok( plan.carts.filter( c => Math.hypot( c.at[ 0 ] - 207, c.at[ 1 ] + 190 ) < 32 ).length >= 8 );
	assert.equal( planGolfThings( golf, { free: () => false } ).carts.length, 0 );
	assert.equal( planGolfThings( undefined ).tees.length, 0 );

} );

test( 'drawn in few pieces, and can be knocked over', () => {

	const { cart, tee } = golfShapes(), made = run( golfThingParts( planGolfThings( golf ), () => 0 ) );
	assert.ok( cart.triangles[ 0 ] < 900 && cart.triangles[ 1 ] < 320 && tee.triangles[ 0 ] < 420, [ cart.triangles, tee.triangles ].join() );
	assert.ok( made.group.children.length <= 5 && SMASH[ 'golf-cart' ] && SMASH[ 'golf-tee' ] );
	assert.equal( run( golfThingParts( planGolfThings( null ), () => 0 ) ), null );

} );

test( 'nothing is stood in a sewage tank', () => {

	const on = settlerTest( [ [ 0, 0, 200 ], [ 1000, 0, 300, 100, 157 ] ] );
	assert.ok( on( 15, 10 ) && on( 125, 5 ) && ! on( 100, 20 ) && ! on( 25, 0 ) );
	assert.equal( settlerTest( undefined ), null );

} );
