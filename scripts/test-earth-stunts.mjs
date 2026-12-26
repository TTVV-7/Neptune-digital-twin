// npm run test:earth-stunts: where stunt ramps could stand on the real 3D Earth, from the open map
// (src/drive-app/earth-stunt-rules.js), against a real tile of downtown Vancouver and Stanley Park's
// end (scripts/fixtures/open-vancouver, its layers used here only); whether the ground's fit; and
// which ramp's been jumped (city/stunts.js, City Drive's too).

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, test } from 'node:test';
import { watchJumps } from '../src/drive-app/city/stunts.js';
import { rampSolid } from '../src/drive-app/earth-stunts.js';
import { CELLS, fill, findSpots, fits, LAND, LENGTH, LOOKS, RUN, spotsOf } from '../src/drive-app/earth-stunt-rules.js';
import { tileOf } from '../src/drive-app/traffic-rules.js';

const TILE = { z: 14, x: 2588, y: 5606 };
const bytes = readFileSync( new URL( './fixtures/open-vancouver/14-2588-5606.pbf', import.meta.url ) );
const cells = spotsOf( bytes, TILE ), spots = [ ...cells ].flatMap( ( [ key, tries ] ) => tries.map( spot => ( { key, ...spot } ) ) );

describe( 'where a ramp could stand', () => {

	test( 'in most neighbourhoods, each spot in its own', () => {

		assert.ok( cells.size >= 8 && cells.size <= CELLS ** 2, `${ cells.size }` );
		assert.ok( spots.some( s => s.where === 'park' ) );
		for ( const spot of spots ) {

			const { x, y, u, v } = tileOf( spot.lat, spot.lon );
			assert.deepEqual( [ x, y ], [ TILE.x, TILE.y ] );
			assert.equal( spot.key, `${ x * CELLS + Math.floor( u * CELLS ) }/${ y * CELLS + Math.floor( v * CELLS ) }` );

		}

	} );

	test( 'the same ones every time, read in steps or in one go', () => {

		const steps = findSpots( bytes, TILE );
		let count = 0, step;
		while ( ! ( step = steps.next() ).done ) count ++;
		assert.ok( count > 15, `${ count } steps` );
		assert.deepEqual( step.value, cells );

	} );

	test( 'a tile with nothing but roads has none', () => {

		assert.equal( spotsOf( readFileSync( new URL( './fixtures/traffic-vancouver/14-2588-5606.pbf', import.meta.url ) ), TILE ).size, 0 );

	} );

	test( 'a shape\'s filled, but not its hole', () => {

		const grid = new Uint8Array( 100 ), box = ( a, b ) => [ { x: a, y: a }, { x: b, y: a }, { x: b, y: b }, { x: a, y: b } ];
		fill( grid, [ box( 1, 9 ), box( 4, 6 ) ], 7, 10 );
		assert.equal( grid.reduce( ( sum, v ) => sum + ( v === 7 ), 0 ), 64 - 4 );
		assert.equal( grid[ 55 ], 0 );

	} );

} );

describe( 'whether the ground\'s fit', () => {

	const heights = shape => LOOKS.map( ( { along, across } ) => shape( along, across ) );

	test( 'flat, or a gentle slope', () => {

		assert.deepEqual( fits( heights( () => 12 ) ), { low: 12, high: 12 } );
		assert.ok( fits( heights( along => 5 - along * 0.05 ) ) );

	} );

	test( 'not with a wall beyond, a car in the way in, a tree over the ramp or a step up to it', () => {

		assert.equal( fits( heights( along => along > 20 ? 6 : 0 ) ), null );
		assert.equal( fits( heights( ( along, across ) => along === - 15 && across > 0 ? 1.6 : 0 ) ), null );
		assert.equal( fits( heights( ( along, across ) => along === 4 && across < 0 ? 5 : 0 ) ), null );
		assert.equal( fits( heights( along => along < - 5 ? - 1.5 : 0 ) ), null );
		assert.equal( fits( heights( along => along * 0.3 ) ), null );

	} );

	test( 'a drop to land in is fine, a cliff isn\'t', () => {

		assert.ok( fits( heights( along => along > 10 ? - 3 : 0 ) ) );
		assert.equal( fits( heights( along => along > 10 ? - 30 : 0 ) ), null );

	} );

	test( 'the whole run\'s looked at', () => assert.ok( LOOKS.some( l => l.along === - RUN ) && LOOKS.some( l => l.along === LAND ) ) );

} );

test( 'jumped: up it, off the end and down again; not driven past, nor up it backwards', () => {

	const ramp = { e: 100, n: 50, heading: Math.PI / 2 };
	const run = path => {

		const jumped = watchJumps( [ ramp ] );
		return path.map( ( [ clock, east, north, grounded, course = 90 ] ) => jumped( { active: true, clock, east, north, grounded, speed: 15, course } ) ).filter( Boolean );

	};

	const [ jump, ...more ] = run( [ [ 0, 95, 50, true ], [ 0.4, 100 + LENGTH, 50, true ], [ 0.5, 109, 50, false ], [ 1, 116, 50, false ], [ 1.4, 122, 50, true ] ] );
	assert.equal( jump.spot, ramp );
	assert.ok( Math.abs( jump.seconds - 0.9 ) < 1e-9 && ! more.length );
	assert.equal( run( [ [ 0.4, 107, 58, true ], [ 0.5, 109, 58, false ], [ 1.4, 122, 58, true ] ] ).length, 0 );
	assert.equal( run( [ [ 0.4, 101, 50, true, 270 ], [ 0.5, 99, 50, false, 270 ], [ 1.4, 85, 50, true, 270 ] ] ).length, 0 );

} );

test( 'the ramp\'s solid from outside only, on every side', () => {

	const p = rampSolid(), sides = { up: 0, left: 0, right: 0, back: 0 };
	for ( let i = 0; i < p.length; i += 9 ) {

		const [ ax, ay, az, bx, by, bz, cx, cy, cz ] = p.slice( i, i + 9 ), u = [ bx - ax, by - ay, bz - az ], v = [ cx - ax, cy - ay, cz - az ];
		const n = [ u[ 1 ] * v[ 2 ] - u[ 2 ] * v[ 1 ], u[ 2 ] * v[ 0 ] - u[ 0 ] * v[ 2 ], u[ 0 ] * v[ 1 ] - u[ 1 ] * v[ 0 ] ];
		if ( ax === bx && bx === cx ) { if ( Math.abs( n[ 0 ] ) > 1e-9 ) assert.equal( Math.sign( n[ 0 ] ), Math.sign( ax ) ), sides[ ax < 0 ? 'left' : 'right' ] ++; }
		else if ( az === bz && bz === cz ) assert.ok( n[ 2 ] > 0 ), sides.back ++;
		else assert.ok( n[ 1 ] > 0 ), sides.up ++;

	}

	assert.ok( Object.values( sides ).every( n => n >= 2 ), JSON.stringify( sides ) );

} );
