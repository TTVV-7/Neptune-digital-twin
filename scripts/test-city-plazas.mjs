// The squares made out of street, New York's along Broadway and the rest (src/drive-app/city/plazas.js).
// Run: npm run test:city-plazas
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Matrix4, Vector2, Vector3 } from 'three';
import { buildDistrict, squareTest } from '../src/drive-app/city/district.js';
import { cityStreets } from '../src/drive-app/city/street-records.js';
import { Sheet, keep, streetField } from '../src/drive-app/city/pavement.js';
import { layPlazas, planPlazas, plazaKit, plazaTest } from '../src/drive-app/city/plazas.js';
import { SMASH } from '../src/drive-app/city/smash.js';
import { createStrollers } from '../src/drive-app/city/strollers.js';
import { buildNet } from '../src/drive-app/city/roadnet.js';
import tiles from '../src/drive-app/city/looks/new-york-streets.js';
import { site } from './site-files.mjs';

// An avenue 14 m wide with a square 60 m long along its east side, from 3 m over the kerb (as the city draws them) to 22 m out.
const avenue = [ [ 0, - 2000, 0, 2000 ], 14, 'major' ];
const plaza = laid => [ laid, 40, - 300, 220, - 300, 220, 300, 40, 300 ];
const city = laid => ( { size: [ 400, 400 ], roads: [ avenue ], lanes: {}, street: { plazas: [ plaza( laid ) ] } } );
const area = sheet => { const p = sheet.position.list, q = sheet.index.list; let sum = 0; for ( let t = 0; t < sheet.index.length; t += 3 ) { const [ a, b, c ] = [ q[ t ] * 3, q[ t + 1 ] * 3, q[ t + 2 ] * 3 ]; if ( ! sheet.side.list[ q[ t ] ] ) sum += Math.abs( ( p[ b ] - p[ a ] ) * ( p[ c + 2 ] - p[ a + 2 ] ) - ( p[ c ] - p[ a ] ) * ( p[ b + 2 ] - p[ a + 2 ] ) ) / 2; } return sum; };

test( 'it\'s paved from the sidewalk\'s edge out, and not over the street', () => {

	for ( const at of [ () => 0, ( e, n ) => e * 0.02 + n * 0.03 ] ) {

		const field = streetField( [ avenue ], at ), sheet = layPlazas( [ plaza( 0 ) ], { field, at, keep, sheet: new Sheet( [ [ 'uv', 2 ], [ 'laid', 1 ] ] ) } );
		// (From 7 + 1.72 m out to 22, 60 m long.)
		assert.ok( Math.abs( area( sheet ) - ( 22 - 8.72 ) * 60 ) < 8, `${ area( sheet ) } sq m` );
		const p = sheet.position.list;
		for ( let i = 0; i < sheet.position.length; i += 3 ) {

			const e = - p[ i ], n = p[ i + 2 ];
			assert.ok( e > 8.6 && e < 22.01 && Math.abs( n ) < 30.01, `${ e }, ${ n }` );
			assert.ok( p[ i + 1 ] < at( e, n ) + 0.75 && p[ i + 1 ] > at( e, n ) - 0.4 );

		}

	}

	const on = plazaTest( city( 0 ) );
	assert.ok( on( 15, 0 ) && ! on( 0, 0 ) && ! on( 15, 31 ) );
	assert.equal( plazaTest( { roads: [] } ), null );

} );

test( 'what stands on it keeps off the street and out of buildings, and can be knocked over', () => {

	const roadsNear = ( e, n, more = 0 ) => Math.abs( e ) < 7 + more, built = ( e, n ) => n > 10 && e > 15;
	for ( const laid of [ 0, 1 ] ) {

		const { things, stands } = planPlazas( city( laid ), { roadsNear, built } );
		assert.ok( things.length > 8 && stands.length > ( laid ? 2 : 12 ), `${ things.length } things, ${ stands.length } people` );
		for ( const [ name, e, n ] of [ ...things, ...stands.map( s => [ 'someone', ...s ] ) ] ) {

			assert.ok( ! roadsNear( e, n, 0.6 ) && ! built( e, n ), `${ name } at ${ e.toFixed( 1 ) }, ${ n.toFixed( 1 ) }` );
			if ( ! /someone|sitter/.test( name ) ) assert.ok( SMASH[ name ], name );

		}

		assert.deepEqual( planPlazas( city( laid ), { roadsNear, built } ), { things, stands }, 'the same each time' );

	}

	assert.deepEqual( planPlazas( { roads: [] } ), { things: [], stands: [] } );
	for ( const [ name, shape ] of Object.entries( plazaKit() ) ) assert.ok( shape && shape.attributes.position.count / 3 < 700, name );

} );

test( 'people stand about where they\'re told to, get out of the way of a car and come back', () => {

	const net = buildNet( city( 0 ) ), stands = [ [ 14, 0, 1 ], [ 16, 8, 2 ], [ 18, - 9, 3 ], [ 160, 160, 0 ] ];
	const strollers = createStrollers( net, 0, 100, () => false, Math.random, 11, { stands, most: 10 } );
	const run = ( seconds, player ) => { for ( let t = 0; t < seconds; t += 0.05 ) strollers.update( 0.05, { east: 10, north: 0, player: player?.( t ) } ); };
	run( 1 );
	const here = strollers.folk.filter( walker => walker.on );
	assert.equal( here.length, 3, 'only those near' );
	for ( const walker of here ) assert.ok( Math.hypot( walker.e - walker.stand[ 0 ], walker.n - walker.stand[ 1 ] ) < 0.05 && walker.speed < 0.1 );
	const one = here.find( walker => walker.stand[ 0 ] === 14 );
	let far = 0, nearest = 9;
	run( 3, t => { const north = - 30 + t * 20; far = Math.max( far, Math.hypot( one.e - 14, one.n ) ); nearest = Math.min( nearest, Math.hypot( one.e - 14.2, one.n - north ) ); return { east: 14.2, north, heading: 0, speed: 20, width: 2, length: 4.6 }; } );
	assert.ok( far > 1, `stepped ${ far.toFixed( 1 ) } m aside` );
	assert.ok( nearest > 0.9, `${ nearest.toFixed( 2 ) } m from the car's middle` );
	run( 6 );
	assert.ok( Math.hypot( one.e - 14, one.n ) < 0.1, 'and back' );

} );

test( 'New York\'s are where they are', async () => {

	const { plazas } = await cityStreets( 'nyc', Object.entries( tiles ).flatMap( ( [ x, ys ] ) => ys.map( y => [ 14, + x, y ] ) ).slice( 0, 40 ), site );
	assert.ok( plazas.length > 120 );
	for ( const ring of plazas ) { assert.ok( ring.length >= 3 ); for ( const [ lat, lon ] of ring ) assert.ok( lat > 40.49 && lat < 40.92 && lon > - 74.26 && lon < - 73.7 ); }
	// Father Duffy Square, under the red steps.
	const inside = ( [ y, x ], ring ) => { let hit = false; for ( let i = 0, j = ring.length - 1; i < ring.length; j = i ++ ) if ( ( ring[ i ][ 0 ] > y ) !== ( ring[ j ][ 0 ] > y ) && x < ( ring[ j ][ 1 ] - ring[ i ][ 1 ] ) * ( y - ring[ i ][ 0 ] ) / ( ring[ j ][ 0 ] - ring[ i ][ 0 ] ) + ring[ i ][ 1 ] ) hit = ! hit; return hit; };
	assert.ok( plazas.some( ring => inside( [ 40.7588, - 73.9852 ], ring ) ) );

} );

test( 'corners that meet are one point, lit by what\'s round it, and a kerb\'s face keeps its edge', () => {

	const sheet = new Sheet( [ [ 'uv', 2 ] ] ), N = 20, at = ( x, y ) => [ x, x * 0.1, y, x, y ];
	for ( let x = 0; x < N; x ++ ) for ( let y = 0; y < N; y ++ ) sheet.fan( [ at( x, y ), at( x + 1, y ), at( x + 1, y + 1 ), at( x, y + 1 ) ] );
	assert.equal( sheet.position.length / 3, ( N + 1 ) ** 2 );
	// (The face down from its edge: points of its own there.)
	for ( let y = 0; y < N; y ++ ) sheet.fan( [ at( 0, y ), at( 0, y + 1 ), [ 0, - 1, y + 1, 0, y + 1 ], [ 0, - 1, y, 0, y ] ], [ - 1, 0 ] );
	assert.equal( sheet.position.length / 3, ( N + 1 ) ** 2 + ( N + 1 ) * 2 );
	// Nothing alike in place but not in the rest is joined.
	sheet.tri( [ 5, 0.5, 5, 90, 90 ], at( 6, 5 ), at( 6, 6 ) );
	assert.equal( sheet.position.length / 3, ( N + 1 ) ** 2 + ( N + 1 ) * 2 + 1 );
	const { attributes, index } = sheet.mesh( null, 'x' ).geometry;
	assert.equal( index.count, ( N * N * 2 + N * 2 + 1 ) * 3 );
	for ( let i = 0; i < attributes.normal.count; i ++ ) {

		const flat = i < ( N + 1 ) ** 2 || i === attributes.normal.count - 1;
		assert.ok( flat ? attributes.normal.getY( i ) > 0.98 : attributes.normal.getX( i ) < - 0.99, `point ${ i }` );

	}

} );

test( 'a house on a paved square has no garden out on it', () => {

	const on = squareTest( [ [ - 300, - 200, 300, - 200, 300, 200, - 300, 200 ], [ 1000, 1000, 1200, 1000, 1100, 1300 ] ] );
	assert.ok( on( 0, 0 ) && on( 29, - 19 ) && on( 110, 110 ) );
	assert.ok( ! on( 31, 0 ) && ! on( 0, 21 ) && ! on( 101, 128 ) && ! squareTest( undefined )( 0, 0 ) );

	// Forty small houses, each 15 m back from the middle of its street: drives, paths and fences before them, but none where that's a square.
	const p = [ [ - 5, 5 ], [ 5, 5 ], [ 5, 15 ], [ - 5, 15 ] ].map( q => new Vector2( ...q ) ), near = x => [ x, - 10, 7, 1, 0 ], houses = Array.from( { length: 40 }, ( _, index ) => ( { p, index, house: true, base: 0, top: 7, height: 7, area: 100 } ) );
	const before = skip => {

		const { group, paving } = buildDistrict( { containers: [], cranes: [], silos: [], rails: [], lots: [] }, () => 2, houses, { skip, nearestRoad: near, nearestStreet: near } ), m = new Matrix4(), at = new Vector3();
		let n = paving.filter( q => q[ 1 ] < 4 ).length;
		group.traverse( o => { for ( let i = 0; i < ( o.isInstancedMesh ? o.count : 0 ); i ++ ) { o.getMatrixAt( i, m ); at.setFromMatrixPosition( m ).applyMatrix4( o.matrix ); if ( Math.abs( at.x ) < 15 && at.z < 4 && at.z > - 9 ) n ++; } } );
		return n;

	};
	const plain = before( null ), square = before( ( e, n ) => n < 4 );
	assert.ok( plain > 100 && square === 0, `${ plain } and ${ square }` );

} );
