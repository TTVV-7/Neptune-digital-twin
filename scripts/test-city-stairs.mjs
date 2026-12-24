import assert from 'node:assert/strict';
import test from 'node:test';
import { Group, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { RISER, flightOf, rockOn, stairWatch, stairWidth, stairsOf, stairsUnder, streetUnder } from '../src/drive-app/city/stairs-plan.js';
import { buildStairs } from '../src/drive-app/city/stairs.js';

// Run with `npm run test:city-stairs`: the world's outdoor stairs (stairs-plan.js, stairs.js).

// A hill going up to the north: 1 in `k`, from n = 0 to n = `top`.
const hill = ( k, top = 60 ) => ( e, n ) => Math.max( 0, Math.min( top, n ) ) * k;
const LONG = [ [ [ 0, 0 ], [ 0, 40 ] ] ];

test( 'what is a flight of stairs: high enough, steep enough, its foot first and only once', () => {

	const found = [
		{ line: [ [ 0, 40 ], [ 0, 0 ] ], wide: 5.6, named: true },	// (mapped from its top)
		{ line: [ [ 0, 0 ], [ 0, 40 ] ], wide: 5.6, named: true },	// the same again
		{ line: [ [ 0, 0 ], [ 40, 0 ] ], wide: 3, named: false },	// along the hill: flat
		{ line: [ [ 0, 0 ], [ 0, 2 ] ], wide: 3, named: false },	// too short
	];
	assert.deepEqual( stairsOf( found, hill( 0.3 ) ), [ [ [ 0, 0, 0, 400 ], 56, 1 ] ] );
	assert.deepEqual( stairsOf( found, () => 12 ), [] );
	assert.deepEqual( stairsOf( [], hill( 0.3 ) ), [] );
	// (Mapped to the middle of the street at its foot, it begins behind the sidewalk.)
	const [ [ short ] ] = stairsOf( found, hill( 0.3 ), streetUnder( [ [ [ - 300, 0, 300, 0 ], 8 ] ] ) );
	assert.ok( short[ 1 ] >= 66 && short[ 1 ] <= 72 && short.at( - 1 ) === 400, JSON.stringify( short ) );
	// (A street of stairs is as wide as there's room for, up to a point; a plain one is a path.)
	assert.equal( stairWidth( 9, true ), 5.6 );
	assert.equal( stairWidth( 9, false ), 3 );
	assert.equal( stairWidth( 0.5, true ), 2.2 );

} );

test( 'steps go up the hill without a gap, a jump or a step under the ground', () => {

	for ( const k of [ 0.12, 0.28, 0.5, 0.8 ] ) {

		const at = hill( k ), { treads, sides, long } = flightOf( [ [ 0, 0, 0, 400 ], 40, 1 ], at );
		assert.ok( Math.abs( long - 40 ) < 0.01 );
		assert.ok( treads.length > 20, `${ k }: ${ treads.length } treads` );
		for ( let i = 0; i < treads.length; i ++ ) {

			const { a, b, y, from } = treads[ i ];
			assert.ok( y >= at( ...a ) && y >= at( ...b ), `${ k }: a step under the ground` );
			assert.ok( y - at( ...b ) < 0.7, `${ k }: a step ${ ( y - at( ...b ) ).toFixed( 2 ) } m up in the air` );
			if ( ! i ) continue;
			assert.ok( Math.hypot( a[ 0 ] - treads[ i - 1 ].b[ 0 ], a[ 1 ] - treads[ i - 1 ].b[ 1 ] ) < 0.02, `${ k }: a gap` );
			assert.equal( from, treads[ i - 1 ].y );
			assert.ok( y - from < 0.45 && y >= from - 0.02, `${ k }: a riser of ${ ( y - from ).toFixed( 2 ) }` );

		}

		// (What a car goes up is all along it too, and as high as the steps.)
		assert.ok( sides[ 0 ].a[ 1 ] < 0.01 && sides.at( - 1 ).b[ 1 ] > 39.9 );
		for ( let i = 1; i < sides.length; i ++ ) assert.ok( Math.abs( sides[ i ].a[ 1 ] - sides[ i - 1 ].b[ 1 ] ) < 0.02 );

	}

	const mid = flightOf( [ [ 0, 0, 0, 400 ], 40, 1 ], hill( 0.28 ) ).treads.map( t => t.y - t.from ).sort( ( a, b ) => a - b );
	assert.ok( Math.abs( mid[ mid.length >> 1 ] - RISER ) < 0.05, `a step's ${ mid[ mid.length >> 1 ].toFixed( 2 ) } m high` );

} );

test( 'none is built through a house, and only streets of stairs have lamps', () => {

	const at = hill( 0.3 ), open = flightOf( [ [ 0, 0, 0, 400 ], 40, 1 ], at ), cut = flightOf( [ [ 0, 0, 0, 400 ], 40, 1 ], at, { built: ( e, n ) => n > 10 && n < 20 } );
	assert.ok( cut.treads.length < open.treads.length );
	assert.ok( cut.treads.every( ( { a, b } ) => ( a[ 1 ] + b[ 1 ] ) / 2 <= 10 || ( a[ 1 ] + b[ 1 ] ) / 2 >= 20 ) );
	assert.ok( open.lamps.length >= 2 );
	assert.equal( flightOf( [ [ 0, 0, 0, 400 ], 40, 0 ], at ).lamps.length, 0 );

} );

test( 'a car stands on their slope, all the way up', () => {

	const at = hill( 0.3 ), group = new Group(), squares = [];
	const { count, solid } = buildStairs( { stairs: [ [ [ 0, 0, 0, 400 ], 40, 1 ] ], region: 'nyc' }, at, group, squares, { material: new MeshBasicMaterial() } );
	assert.equal( count.stairs, 1 );
	assert.ok( squares.length >= 1 && group.children.length === squares.length );
	solid.updateMatrixWorld( true );
	for ( let n = 0.5; n < 39.6; n += 0.5 ) for ( const e of [ - 1.6, 0, 1.6 ] ) {

		const [ hit ] = new Raycaster( new Vector3( - e, 40, n ), new Vector3( 0, - 1, 0 ) ).intersectObject( solid );
		assert.ok( hit, `nothing to stand on at ${ e }, ${ n }` );
		assert.ok( hit.point.y > at( e, n ) - 0.02 && hit.point.y < at( e, n ) + 0.7, `${ ( hit.point.y - at( e, n ) ).toFixed( 2 ) } m over the ground at ${ n }` );

	}

	assert.deepEqual( buildStairs( { stairs: [] }, at, group, squares, {} ), {} );
	assert.deepEqual( buildStairs( {}, at, group, squares, {} ), {} );

} );

test( 'the car knows which stair it is on, rocks on it, and is paid once for a whole one down', () => {

	const flights = [ [ [ 0, 0, 0, 400 ], 40, 1 ], [ [ 1000, 0, 1000, 100, 1100, 200 ], 30, 0 ] ], near = stairsUnder( flights );
	assert.equal( near( 3, 10 ), null );
	assert.equal( near( 0, - 1 ), null );
	assert.equal( near( 0.5, 10 ).flight, 0 );
	assert.ok( Math.abs( near( 0.5, 10 ).up - 10 ) < 0.01 && Math.abs( near( 0.5, 10 ).long - 40 ) < 0.01 );
	assert.equal( near( 105, 15 ).flight, 1 );
	assert.ok( Math.abs( near( 105, 15 ).up - 17.07 ) < 0.1 );
	assert.equal( stairsUnder( undefined )( 0, 0 ), null );
	assert.deepEqual( rockOn( 3, 0 ), { pitch: 0, roll: 0 } );
	for ( let s = 0; s < 40; s += 0.05 ) for ( const v of [ 1, 6, 20, - 5 ] ) { const { pitch, roll } = rockOn( s, v ); assert.ok( Math.abs( pitch ) < 0.03 && Math.abs( roll ) < 0.02 ); }
	const ride = from => { const watch = stairWatch(); let paid = 0; for ( const n of from ) paid += watch( near( 0, n ), - 6 ).down ? 1 : 0; return paid; };
	const down = Array.from( { length: 90 }, ( _, i ) => 42 - i * 0.5 );
	assert.equal( ride( down ), 1 );
	assert.equal( ride( [ ...down, ...down ] ), 2 );
	assert.equal( ride( [ ...down ].reverse() ), 0, 'up is not down' );
	assert.equal( ride( down.filter( n => n < 20 ) ), 0, 'half of it is not all of it' );
	const off = stairWatch()( null, 9 );
	assert.deepEqual( off, { pitch: 0, roll: 0, rumble: 0, down: false } );

} );
