// Hill railways from the open map (inclines-plan.js), and their two cars on the move (inclines.js), without a browser.
import assert from 'node:assert/strict';
import test from 'node:test';
import { Matrix4, Vector3 } from 'three';
import { buildInclines, wayOf } from '../src/drive-app/city/inclines.js';
import { apart, isIncline, planInclines, stripRound } from '../src/drive-app/city/inclines-plan.js';
import { turnThings } from '../src/drive-app/city/turning.js';

const hill = x => Math.max( 0, Math.min( 40, x * 0.6 ) ), plan = ( pieces, more = {} ) => planInclines( pieces.map( p => ( { name: '', tunnel: false, bridge: false, ...p } ) ), { lie: hill, half: 500, ...more } );
const line = ( ...p ) => ( { line: p } );

test( 'only funiculars in use', () => {

	assert.ok( isIncline( { subtype: 'rail', class: 'funicular' } ) );
	assert.ok( ! isIncline( { subtype: 'rail', class: 'funicular', rail_flags: '[{"values":["is_disused"]}]' } ) );
	assert.ok( ! isIncline( { subtype: 'rail', class: 'tram' } ) );

} );

test( 'cut where tiles meet it\'s one, from its foot up, whichever way it was drawn', () => {

	const [ one, ...rest ] = plan( [ line( [ 60, 0 ], [ 30, 0 ] ), line( [ 30, 0 ], [ 0, 0 ] ) ] );
	assert.equal( rest.length, 0 );
	assert.deepEqual( one.spots[ 0 ].slice( 0, 2 ), [ 0, 0 ] );
	assert.ok( one.spots.at( - 1 )[ 2 ] > 35 );
	for ( const s of one.spots ) assert.ok( s[ 2 ] >= s[ 3 ] + 0.25, 'over the ground' );
	assert.equal( plan( [ line( [ 700, 0 ], [ 760, 0 ] ) ] ).length, 0 );

} );

test( 'two tracks side by side are one railway, down the middle of them', () => {

	const [ one, ...rest ] = plan( [ line( [ 0, 0 ], [ 60, 0 ] ), line( [ 60, 4 ], [ 0, 4 ] ) ] );
	assert.equal( rest.length, 0 );
	assert.ok( Math.abs( one.span - 4 ) < 0.01 && Math.abs( one.spots[ 3 ][ 1 ] - 2 ) < 0.01 && ! one.loop );

} );

test( 'a long one is single but where the cars pass', () => {

	const [ one ] = plan( [ line( [ - 400, 0 ], [ 60, 0 ] ) ] ), { all } = wayOf( one.spots );
	assert.ok( one.loop );
	assert.equal( apart( one, 20, all ), 0 );
	assert.equal( apart( one, all / 2, all ), one.span / 2 );

} );

test( 'its track runs straight through a tunnel, with nothing drawn there', () => {

	const bump = x => x * 0.2 + ( x > 100 && x < 200 ? 30 : 0 ), [ one ] = planInclines( [ [ 0, 100, false ], [ 100, 200, true ], [ 200, 300, false ] ].map( ( [ a, b, tunnel ] ) => ( { name: 'T', line: [ [ a, 0 ], [ b, 0 ] ], tunnel, bridge: false } ) ), { lie: bump, half: 500 } );
	const inside = one.spots.filter( s => s[ 4 ] && s[ 0 ] > 110 && s[ 0 ] < 190 );
	assert.ok( inside.length > 5 && inside.every( s => s[ 2 ] < s[ 3 ] - 5 ) );

} );

test( 'no station where a building or a road is, nor along a street', () => {

	assert.deepEqual( plan( [ line( [ 0, 0 ], [ 60, 0 ] ) ], { taken: x => x > 60 } )[ 0 ].ends, [ true, false ] );
	const [ street ] = plan( [ line( [ 0, 0 ], [ 60, 0 ] ) ], { onStreet: () => true } );
	assert.ok( street.street && ! street.ends[ 0 ] && street.spots.every( s => Math.abs( s[ 2 ] - s[ 3 ] - 0.04 ) < 0.001 ) );

} );

test( 'one car goes up as the other comes down, both on the track, and they change places', () => {

	const list = plan( [ line( [ 0, 0 ], [ 60, 0 ] ) ] ), group = buildInclines( list ), cars = group.children.find( m => m.name === 'incline-cars' ), at = i => { const m = new Matrix4(); cars.getMatrixAt( i, m ); return new Vector3().setFromMatrixPosition( m ); };
	const first = at( 0 ).x, seen = [];
	for ( let t = 0; t < 120; t += 0.5 ) { turnThings( 0.5, group ); const [ p, q ] = [ at( 0 ), at( 1 ) ]; seen.push( p.x ); assert.ok( Math.abs( - p.x - q.x - 60 ) < 0.5, 'as far from the head as the other from the foot' ); assert.ok( Math.abs( p.z - q.z ) > 3 ); assert.ok( - p.x > 1 && - p.x < 59 ); }
	assert.ok( Math.max( ...seen ) - Math.min( ...seen ) > 50, `${ first }` );
	assert.ok( group.children.filter( m => m.name === 'incline' ).every( m => ! m.geometry.attributes.position.array.some( Number.isNaN ) ) );

} );

test( 'its strip of ground covers the track and the stations', () => {

	const ring = stripRound( [ [ 0, 0 ], [ 60, 0 ] ], 5, [ true, false ] );
	assert.deepEqual( [ Math.min( ...ring.map( p => p[ 0 ] ) ), Math.max( ...ring.map( p => p[ 0 ] ) ), Math.max( ...ring.map( p => p[ 1 ] ) ) ], [ - 8, 60, 5 ] );

} );
