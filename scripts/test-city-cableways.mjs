// Cable cars, gondolas and chairlifts from the open map (cableways.js), and their cabins on the move (cable-cars.js), without a browser.
import assert from 'node:assert/strict';
import test from 'node:test';
import { Matrix4, Object3D, Quaternion, Vector3 } from 'three';
import { buildCableways } from '../src/drive-app/city/cable-cars.js';
import { LIFTS, hang, planCableways, swathOf } from '../src/drive-app/city/cableways.js';
import { turnThings, turningCount } from '../src/drive-app/city/turning.js';

const flat = () => 4, plan = ( pieces, towers = [], more = {} ) => planCableways( pieces, towers, { lie: flat, half: 500, ...more } );
const clears = ( { kind, stops }, lie ) => {

	const { sag, clear } = LIFTS[ kind ];
	for ( let i = 1; i < stops.length; i ++ ) for ( let t = 0.1; t < 0.95; t += 0.1 ) {

		const [ p, q ] = [ stops[ i - 1 ], stops[ i ] ], x = p[ 0 ] + ( q[ 0 ] - p[ 0 ] ) * t, y = p[ 1 ] + ( q[ 1 ] - p[ 1 ] ) * t, ends = Math.min( Math.hypot( x - stops[ 0 ][ 0 ], y - stops[ 0 ][ 1 ] ), Math.hypot( x - stops.at( - 1 )[ 0 ], y - stops.at( - 1 )[ 1 ] ) );
		assert.ok( hang( p, q, t, sag ) > lie( x, y ) + Math.min( clear, ends * 0.12 ) - 1.5, `${ kind } at ${ Math.round( x ) },${ Math.round( y ) }` );

	}

};

test( 'one cut where the map\'s tiles meet is one again, over the towers the map has', () => {

	const [ tram, ...rest ] = plan( [ { kind: 'cable_car', name: 'A', line: [ [ - 400, 0 ], [ 0, 0 ] ] }, { kind: 'cable_car', name: 'A', line: [ [ 400, 0 ], [ 0, 0 ] ] } ], [ [ 100, 2 ], [ - 150, - 3 ], [ 0, 90 ] ] );
	assert.equal( rest.length, 0 );
	assert.deepEqual( tram.stops.map( s => Math.round( s[ 0 ] ) ), [ - 400, - 150, 100, 400 ] );
	clears( tram, flat );

} );

test( 'only in the square its middle is in, the same whichever way it was drawn', () => {

	const line = [ [ 300, 10 ], [ 900, 40 ] ], here = plan( [ { kind: 'gondola', name: '', line } ] ), next = plan( [ { kind: 'gondola', name: '', line: line.map( ( [ x, y ] ) => [ x - 1000, y ] ) } ] );
	assert.equal( here.length, 0 );
	assert.equal( next.length, 1 );
	assert.deepEqual( plan( [ { kind: 'gondola', name: '', line: line.map( ( [ x, y ] ) => [ x - 1000, y ] ).reverse() } ] ), next );
	// (Towers of its own, where the map has none.)
	assert.ok( next[ 0 ].stops.length > 2 );

} );

test( 'its cable clears a hill between its towers', () => {

	const hill = ( x, y ) => 60 * Math.exp( - ( x * x + y * y ) / 9000 ) + Math.max( 0, x * 0.4 );
	for ( const kind of Object.keys( LIFTS ) ) {

		const [ lift ] = plan( [ { kind, name: '', line: [ [ - 420, 0 ], [ 420, 30 ] ] } ], kind === 'cable_car' ? [ [ - 120, 10 ], [ 90, 18 ] ] : [], { lie: hill } );
		clears( lift, hill );

	}

} );

test( 'known towers have their own heights', () => {

	const [ { stops, paint } ] = plan( [ { kind: 'cable_car', name: 'Roosevelt Island Tramway', line: [ [ 360, - 180 ], [ - 470, 240 ] ] } ], [ [ 288, - 144 ], [ - 36, 20 ], [ - 319, 164 ] ] );
	assert.deepEqual( stops.map( s => Math.round( s[ 3 ] - s[ 2 ] ) ), [ 15, 52, 72, 72, 9 ] );
	// (Its cables go on into its stations.)
	assert.ok( stops[ 0 ][ 0 ] < - 478 && stops.at( - 1 )[ 0 ] > 368 );
	assert.ok( paint );

} );

test( 'a zip line runs down from its higher end, clear of the ground, or not at all', () => {

	const lie = x => 40 + x / 10, [ one ] = planCableways( [ { kind: 'zip_line', name: 'Z', line: [ [ - 100, 0 ], [ 200, 0 ] ] } ], [], { lie, half: 1000 } );
	assert.equal( one.stops.length, 2 );
	assert.deepEqual( one.stops[ 0 ].slice( 0, 2 ), [ 200, 0 ] );
	assert.ok( one.stops[ 0 ][ 3 ] > one.stops[ 1 ][ 3 ] && one.stops[ 0 ][ 4 ] > 0 );
	for ( let t = 0.05; t < 1; t += 0.05 ) assert.ok( hang( one.stops[ 0 ], one.stops[ 1 ], t, one.stops[ 0 ][ 4 ] / 1000 ) - lie( 200 - 300 * t ) > 2.9 );
	const hill = x => 100 - Math.abs( x );
	assert.equal( planCableways( [ { kind: 'zip_line', name: 'Z', line: [ [ - 100, 0 ], [ 100, 0 ] ] } ], [], { lie: hill, half: 1000 } ).length, 0 );

} );

test( 'no tree grows into a lift or a zip line, but a wood stays under one that hangs far over it', () => {

	const low = swathOf( [ { kind: 'chair_lift', stops: [ [ 0, 0, 0, 10 ], [ 100, 0, 0, 10 ] ] }, { kind: 'zip_line', stops: [ [ 0, 50, 0, 10, 22 ], [ 100, 50, 0, 6 ] ] } ], () => 0 );
	assert.ok( low( 50, 5 ) && low( 50, 53 ) && ! low( 50, 9 ) && ! low( 50, 25 ) && ! low( 130, 0 ) );
	assert.ok( ! swathOf( [ { kind: 'cable_car', stops: [ [ 0, 0, 0, 80 ], [ 100, 0, 0, 80 ] ] } ], () => 0 )( 50, 0 ) );
	assert.ok( ! swathOf( null, () => 0 )( 0, 0 ) );

} );

test( 'the people on a zip line stay on its wire, all the way down', () => {

	const list = planCableways( [ { kind: 'zip_line', name: 'Z', line: [ [ - 100, 0 ], [ 200, 50 ] ] } ], [], { lie: x => 40 - x / 10, half: 1000 } ), group = buildCableways( list ), scene = new Object3D(), matrix = new Matrix4(), at = new Vector3(), turn = new Quaternion(), size = new Vector3();
	scene.add( group );
	const mesh = group.children.find( m => m.isInstancedMesh && m.name === 'cableway-zip_line' );
	let far = 0, near = 1e9;
	for ( let k = 0; k < 600; k ++ ) {

		turnThings( 0.1, scene );
		for ( let i = 0; i < mesh.count; i ++ ) {

			mesh.getMatrixAt( i, matrix );
			matrix.decompose( at, turn, size );
			if ( size.x < 0.5 ) continue;
			const t = ( - at.x + 100 ) / 300;
			assert.ok( t > 0 && t < 1 && Math.abs( at.z - 50 * t ) < 0.2 );
			assert.ok( Math.abs( at.y - hang( list[ 0 ].stops[ 0 ], list[ 0 ].stops[ 1 ], t, list[ 0 ].stops[ 0 ][ 4 ] / 1000 ) ) < 0.4 );
			far = Math.max( far, t ), near = Math.min( near, t );

		}

	}

	assert.ok( far > 0.97 && near < 0.03 );
	scene.remove( group );
	turnThings( 0.1, scene );

} );

test( 'its cabins keep to the cables, and stop when their square is let go', () => {

	const list = [ ...plan( [ { kind: 'cable_car', name: 'A', line: [ [ - 400, 100 ], [ 400, - 100 ] ] } ], [ [ 0, 0 ] ] ), ...plan( [ { kind: 'gondola', name: 'B', line: [ [ - 300, 50 ], [ 300, 250 ] ] }, { kind: 'chair_lift', name: 'C', line: [ [ - 300, - 50 ], [ 300, - 250 ] ] } ] ) ];
	const before = turningCount(), group = buildCableways( list ), scene = new Object3D();
	scene.add( group );
	assert.equal( turningCount() - before, 3 );
	const cabins = group.children.filter( mesh => mesh.isInstancedMesh ), matrix = new Matrix4(), at = new Vector3(), turn = new Quaternion(), size = new Vector3();
	assert.equal( cabins.length, 3 );
	const was = new Map();
	for ( let k = 0; k < 400; k ++ ) {

		turnThings( 0.25, scene );
		cabins.forEach( ( mesh, which ) => {

			const { stops, kind } = list[ which ], a = stops[ 0 ], b = stops.at( - 1 ), l = Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] );
			for ( let i = 0; i < mesh.count; i ++ ) {

				mesh.getMatrixAt( i, matrix );
				matrix.decompose( at, turn, size );
				const x = - at.x - a[ 0 ], y = at.z - a[ 1 ], along = ( x * ( b[ 0 ] - a[ 0 ] ) + y * ( b[ 1 ] - a[ 1 ] ) ) / l, off = Math.abs( x * ( b[ 1 ] - a[ 1 ] ) - y * ( b[ 0 ] - a[ 0 ] ) ) / l;
				assert.ok( along > - 1 && along < l + 1 && off < LIFTS[ kind ].wide / 2 + 0.1 && at.y > 4, `${ kind } ${ i }` );
				const last = was.get( `${ which } ${ i }` );
				if ( last ) assert.ok( last.distanceTo( at ) < 4.5, `${ kind } ${ i } jumps` );
				was.set( `${ which } ${ i }`, at.clone() );

			}

		} );

	}

	scene.remove( group );
	turnThings( 0.1, scene );
	assert.equal( turningCount(), before );

} );
