// What a harbour's tugs tow (tows.js): it's dragged behind them, never left behind nor pushed, and its shapes are light and lie on the water.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TOWS, buildTow, dragged, towAt } from '../src/drive-app/city/tows.js';

test( 'a tow follows round a corner and back the way it came, a line behind, without a jump', () => {

	let state = {}, e = 0, n = 0, heading = 0, last = null;
	for ( let t = 0; t < 600; t += 0.1 ) {

		const want = t < 200 ? 0 : t < 350 ? 1.4 : 1.4 + Math.PI;
		heading += Math.max( - 0.07, Math.min( 0.07, want - heading ) );
		e += Math.sin( want ) * 0.26; n += Math.cos( want ) * 0.26;
		state = dragged( state, { e, n }, heading, 60 );
		assert.ok( Math.hypot( state.from.e - e, state.from.n - n ) <= 34.001 );
		assert.ok( Math.abs( Math.hypot( state.from.e - state.tail.e, state.from.n - state.tail.n ) - 60 ) < 0.001 );
		if ( last ) assert.ok( Math.hypot( last.tail.e - state.tail.e, last.tail.n - state.tail.n ) < 0.6 );
		last = state;

	}

	assert.ok( Math.abs( Math.sin( state.heading - heading ) ) < 0.1, 'it has come round behind it in the end' );

} );

test( 'log booms and chip barges on the coast by Vancouver, gravel elsewhere', () => {

	assert.deepEqual( [ towAt( 49.3, - 123.1, 0 ), towAt( 49.3, - 123.1, 1 ), towAt( 51.9, 4.5, 0 ) ], [ 'logs', 'chips', 'gravel' ] );

} );

test( 'each is as long and as wide as it says, light to draw, and most of it over the water', () => {

	for ( const [ kind, { long, beam } ] of Object.entries( TOWS ) ) {

		const tow = buildTow( kind, 28 ), { geometry } = tow.group.children[ 0 ], count = ( geometry.index ?? geometry.attributes.position ).count / 3;
		geometry.computeBoundingBox();
		const { min, max } = geometry.boundingBox;
		assert.ok( count < 7000, `${ kind } has ${ count } triangles` );
		assert.ok( Math.abs( max.z - min.z - long ) < 2 && max.z < 1.5, `${ kind } ${ min.z } to ${ max.z }` );
		assert.ok( Math.abs( max.x - min.x - beam ) < 1.5 && max.y > 0.3 && min.y > - 1.2 );
		tow.update( { e: 10, n: 20, heading: 0.5 } );
		assert.ok( Number.isFinite( tow.group.children[ 1 ].scale.z ) && tow.group.children[ 1 ].scale.z > 30 );

	}

} );
