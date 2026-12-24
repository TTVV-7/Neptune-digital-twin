// Central Park's little bridges that have a shape of their own (park-bridges.js), without a browser: what is taken for one, the walk
// over it, the room under it for a boat or a horse, and that it can be drawn.
//   npm run test:city-park-bridges
import assert from 'node:assert/strict';
import test from 'node:test';
import { MeshLambertMaterial } from 'three';
import { Solid } from '../src/drive-app/city/district.js';
import { PARK_BRIDGES, archHeight, parkSpan, parkWorks, walkHeight, walkLine } from '../src/drive-app/city/park-bridges.js';

const entry = id => PARK_BRIDGES.find( b => b.id === id ), straight = long => [ [ - long / 2, 0 ], [ 0, 0 ], [ long / 2, 0 ] ];
const bow = parkSpan( entry( 'bow-bridge' ), straight( 44 ), [ 0.6, 2, 0.6 ] ), dry = parkSpan( entry( 'bridge-28' ), straight( 30 ), [ 2.8, 4, 2.8 ] );

test( 'One is taken from the map where its path is straight and as long as a bridge', () => {

	assert.equal( bow.half, 22 );
	assert.equal( bow.span, 26.6 );
	assert.ok( bow.wet && ! dry.wet );
	assert.equal( parkSpan( entry( 'bow-bridge' ), [ [ - 20, 0 ], [ 0, 6 ], [ 20, 0 ] ], [ 0, 2, 0 ] ), null, 'not a bent path' );
	assert.equal( parkSpan( entry( 'bow-bridge' ), straight( 6 ), [ 0, 1, 0 ] ), null, 'nor a stub of one' );
	assert.deepEqual( JSON.parse( JSON.stringify( bow ) ), bow, 'plain numbers, to go from the worker to the page' );

} );

test( 'Its walk rises over the arch without a step and comes down to the path at either end', () => {

	for ( const b of [ bow, dry ] ) {

		for ( let s = - b.half; s < b.half; s += 0.5 ) assert.ok( Math.abs( walkHeight( b, s + 0.5 ) - walkHeight( b, s ) ) < 0.13, `no step at ${ s }` );
		assert.ok( Math.abs( walkHeight( b, - b.half ) - b.ends[ 0 ] ) < 0.01 && Math.abs( walkHeight( b, b.half ) - b.ends[ 1 ] ) < 0.01 );
		assert.ok( Math.abs( walkHeight( b, 0 ) - b.high - b.crown ) < 1e-6, 'highest in the middle' );

	}
	const { line, deck } = walkLine( bow );
	assert.equal( line.length, deck.length * 2 );
	assert.ok( line.concat( deck ).every( Number.isInteger ), 'in tenths of a metre, as the roads are' );
	assert.deepEqual( [ line[ 0 ], line[ line.length - 2 ] ], [ - 220, 220 ] );

} );

test( 'There is room under it, and its arch never comes up through the walk', () => {

	assert.ok( archHeight( bow, 0 ) > 1.6, 'a rowing boat goes under Bow Bridge' );
	for ( const b of [ bow, dry ] ) for ( let s = - b.span / 2; s <= b.span / 2; s += 0.25 ) assert.ok( archHeight( b, s ) < walkHeight( b, s ) - 0.3 );

} );

test( 'Each of them can be drawn, as one mesh, with nothing hanging over the middle of the walk', () => {

	for ( const e of PARK_BRIDGES ) {

		const long = ( e.span ?? 12 ) + 14, b = parkSpan( e, straight( long ), [ 0.6, 4, 0.6 ] ), solid = new Solid();
		parkWorks( b, solid, () => 0.4 );
		const mesh = solid.mesh( new MeshLambertMaterial( { vertexColors: true } ), 'park-bridges' ), at = mesh.geometry.attributes.position;
		assert.ok( at.count > 300 && at.count < 60000, `${ e.id }: ${ at.count } points` );
		for ( let i = 0; i < at.count; i ++ ) {

			const x = at.getX( i ), y = at.getY( i ), z = at.getZ( i );
			assert.ok( Number.isFinite( x + y + z ) );
			assert.ok( Math.abs( x ) < b.half + 1.5 && Math.abs( z ) < b.wide / 2 + 1.2, `${ e.id } keeps to its own ground` );
			if ( Math.abs( z ) < b.wide / 2 - 0.75 && Math.abs( x ) < b.half - 0.5 ) assert.ok( y < walkHeight( b, x ) + 0.12, `${ e.id }: the walk is clear at ${ x.toFixed( 1 ) }, ${ y.toFixed( 1 ) }` );

		}

	}

} );
