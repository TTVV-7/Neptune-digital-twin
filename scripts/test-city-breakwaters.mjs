import assert from 'node:assert/strict';
import test from 'node:test';
import { ROCK, WALL, GROYNE, heapRings, moundHeight, planBreakwaters, shapeOf } from '../src/drive-app/city/breakwaters-plan.js';
import { buildBreakwaters } from '../src/drive-app/city/breakwaters.js';
import { groundHeight, landHeight } from '../src/drive-app/city/build.js';

const box = ( x0, y0, x1, y1 ) => [ [ x0, y0 ], [ x1, y0 ], [ x1, y1 ], [ x0, y1 ], [ x0, y0 ] ], sea = ( x, y ) => y > 0;
const of = ( points, tags = '', kind = 'breakwater', type = 3 ) => [ type, points, { class: kind, source_tags: tags } ];
const ground = mounds => ( { columns: 101, rows: 101, spacing: 10, west: -500, north: 500, heights: new Float32Array( 101 * 101 ).fill( -3 ), kinds: new Uint8Array( 101 * 101 ).fill( 1 ), mounds } );

test( 'a rock breakwater has a flat top well over the sea and slopes into it', () => {

	const { mounds } = planBreakwaters( [ of( box( -100, 100, 100, 116 ) ) ], { sea, half: 500 } );
	assert.equal( mounds.length, 1 );
	assert.equal( mounds[ 0 ].made, ROCK );
	const g = ground( mounds ), up = y => groundHeight( g, 0, y );
	assert.ok( up( 108 ) > 2.5 && up( 108 ) < 3, `its top is at ${ up( 108 ) }` );
	assert.ok( up( 102 ) > 0.4 && up( 102 ) < 2, `its side is at ${ up( 102 ) }` );
	assert.ok( up( 96.5 ) < 0 );
	assert.equal( up( 60 ), -3 );
	assert.equal( landHeight( g, 0, 108 ), -3 );

} );

test( 'one in pieces across a tile edge is one heap with no dip where they meet', () => {

	const { mounds } = planBreakwaters( [ of( box( -100, 100, 4, 116 ) ), of( box( -4, 100, 100, 116 ) ), of( box( -100, 100, 4, 116 ) ) ], { sea, half: 500 } );
	assert.equal( mounds.length, 1 );
	for ( let x = -80; x <= 80; x += 1 ) assert.ok( moundHeight( mounds, x, 108 ) > 2.5, `${ moundHeight( mounds, x, 108 ) } m at ${ x }` );
	assert.equal( heapRings( { mounds } ).length, 2 );

} );

test( 'what each is made of, and what is left out', () => {

	const plan = planBreakwaters( [
		of( box( 0, 50, 100, 60 ), '{"man_made":"breakwater","material":"concrete"}' ), of( [ [ 200, 0 ], [ 200, 60 ] ], '', 'groyne', 2 ), of( [ [ 250, -10 ], [ 250, 60 ] ], '{\\"man_made\\":\\"groyne\\",\\"material\\":\\"wood\\"}', 'groyne', 2 ),
		of( box( -200, 50, -100, 55 ), '{"floating":"yes"}' ), of( box( -400, 200, -100, 400 ) ), of( box( 0, -300, 100, -290 ) ), of( box( 0, 900, 100, 910 ) ), of( box( 300, 100, 400, 112 ) ),
	], { sea, half: 500, free: x => x < 290 } );
	assert.deepEqual( plan.mounds.map( m => m.made ), [ WALL, GROYNE ] );
	assert.equal( plan.fences.length, 1 );
	assert.equal( plan.floats.length, 1 );
	assert.ok( plan.mounds.every( m => shapeOf( m ).high.some( v => v > 1 ) ) );

} );

test( 'drawn: solid heaps with boulders on their sides only, off the path over them', () => {

	const { mounds, fences, floats } = planBreakwaters( [ of( box( -100, 100, 100, 120 ) ), of( [ [ 250, -10 ], [ 250, 60 ] ], '"material":"wood"', 'groyne', 2 ), of( box( -200, 50, -100, 55 ), '"floating":"yes"' ) ], { sea, half: 500 } );
	const city = { ground: ground( mounds ), breakwaters: { fences, floats }, roads: [ [ [ 0, 0, 0, 1090 ], 3, 'path' ] ] }, made = buildBreakwaters( city, { ground: ( e, n ) => landHeight( city.ground, e, n ), half: 500 } );
	assert.ok( made.solid.children.length > 0 );
	assert.ok( made.count.rocks > 150 && made.count.rocks < 2000, `${ made.count.rocks } boulders` );
	assert.deepEqual( [ made.count.fences, made.count.floats ], [ 1, 1 ] );
	let points = 0;
	for ( const m of made.solid.children ) points += m.geometry.getAttribute( 'position' ).count;
	assert.ok( points < 30000, `${ points } points` );
	made.update( { x: 0, z: 0 } );
	assert.ok( made.group.children.some( m => m.isInstancedMesh && m.visible ) );

} );
