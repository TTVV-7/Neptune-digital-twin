// City Drive's stadiums and grandstands (stands-plan.js, stands.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { planStands, standZone } from '../src/drive-app/city/stands-plan.js';
import { buildStands, standFaces } from '../src/drive-app/city/stands.js';

const oval = ( a, b, n = 48, from = 0, to = 1 ) => Array.from( { length: n }, ( _, i ) => { const t = ( from + ( to - from ) * i / ( to - from < 1 ? n - 1 : n ) ) * Math.PI * 2; return [ Math.sin( t ) * a, Math.cos( t ) * b ]; } );
const soccer = [ 0, 0, 52, 34, 157, 'soccer' ], ames = standZone( 42, - 93.6 ), liverpool = standZone( 53.4, - 2.9 );
const box = ( x0, y0, x1, y1 ) => [ [ x0, y0 ], [ x1, y0 ], [ x1, y1 ], [ x0, y1 ] ];
const offPitch = ( x, y ) => Math.hypot( Math.max( 0, Math.abs( x ) - 52 ), Math.max( 0, Math.abs( y ) - 34 ) );

test( 'a stadium\'s outline over its pitch becomes seats all round it, off the grass', () => {

	const [ one ] = planStands( [ { ring: oval( 125, 100 ), kind: 'stadium', id: 1 } ], [ soccer ], ames );
	assert.ok( one.round && one.columns.length > 60 );
	assert.equal( one.roof, 0 );
	for ( const c of one.columns ) {

		assert.ok( offPitch( c[ 0 ], c[ 1 ] ) > 3, 'the front row is off the grass' );
		assert.ok( Math.hypot( c[ 2 ], c[ 3 ] ) > Math.hypot( c[ 0 ], c[ 1 ] ) + 10, 'the back is further out' );
		assert.ok( Math.hypot( c[ 2 ] / 125, c[ 3 ] / 100 ) < 1.01, 'and inside the outline' );

	}

	assert.equal( standZone( 53.43, - 2.96 ).seats( - 50, 90 ), 0xb51f2a, 'Anfield is red' );
	assert.equal( standZone( 53.43, - 2.96 ).seats( - 2000, 0 ), undefined );
	assert.ok( planStands( [ { ring: oval( 125, 100 ), kind: 'stadium' } ], [ soccer ], liverpool )[ 0 ].roof > 0, 'roofed in Europe' );

} );

test( 'an outline that only goes part of the way leaves the rest open', () => {

	const horseshoe = [ ...oval( 125, 100, 40, 0.1, 0.9 ), ...oval( 70, 52, 40, 0.1, 0.9 ).reverse() ], [ one ] = planStands( [ { ring: horseshoe, kind: 'stadium', id: 2 } ], [ soccer ], ames );
	assert.ok( ! one.round && one.columns.some( c => ! c ) && one.columns.filter( Boolean ).length > 30 );

} );

test( 'a stand by the side faces its pitch', () => {

	for ( const [ ring, near ] of [ [ box( - 40, 40, 40, 56 ), c => c[ 1 ] < c[ 3 ] ], [ box( - 40, - 56, 40, - 40 ), c => c[ 1 ] > c[ 3 ] ], [ box( 58, - 30, 70, 30 ), c => c[ 0 ] < c[ 2 ] ] ] ) {

		const [ one ] = planStands( [ { ring, kind: 'grandstand', id: 3 } ], [ soccer ], liverpool );
		assert.ok( one.columns.filter( Boolean ).every( near ) );
		assert.ok( one.high > 3 && one.high < 13 );

	}

} );

test( 'what isn\'t one is left alone', () => {

	const none = shape => assert.deepEqual( planStands( [ { id: 4, ...shape } ], [ soccer ], ames ), [] );
	none( { ring: box( 100, - 20, 130, 20 ), kind: 'stadium' } );
	none( { ring: oval( 125, 100 ), kind: 'retail' } );
	none( { ring: oval( 125, 100 ), kind: 'stadium', dome: true } );
	none( { ring: box( 60, - 10, 70, 10 ), kind: '' } );
	assert.deepEqual( planStands( [ { ring: oval( 125, 100 ), kind: 'stadium' } ], [], ames ), [] );

} );

test( 'it\'s built where it\'s planned, and not too heavy', () => {

	const [ one ] = planStands( [ { ring: oval( 125, 100 ), kind: 'stadium', id: 1 } ], [ soccer ], ames ), n = standFaces( one, () => 10 ).count();
	assert.ok( n > 4000 && n < 24000, `${ n } triangles` );
	const d = v => Math.round( v * 10 ), built = buildStands( { list: [ { ...one, columns: one.columns.map( c => c && [ ...c.slice( 0, 8 ).map( d ), c[ 8 ] ] ), middle: [ 0, 0 ], ground: [ 0, 0 ] } ] }, () => 10 );
	assert.equal( built.count, 1 );
	const mesh = built.group.children[ 0 ], p = mesh.geometry.attributes.position, normals = mesh.geometry.attributes.normal;
	let up = 0, down = 0, low = Infinity, high = - Infinity;
	for ( let i = 0; i < p.count; i ++ ) { if ( normals.getY( i ) > 0.9 ) up ++; if ( normals.getY( i ) < - 0.9 ) down ++; low = Math.min( low, p.getY( i ) ); high = Math.max( high, p.getY( i ) ); assert.ok( Number.isFinite( p.getX( i ) ) ); }
	assert.ok( up > 5000 && down < 50, 'its steps face the sky' );
	assert.ok( low > - 3 && high < one.high + 20 );
	built.update( { x: 0, z: 0 } ); assert.ok( mesh.visible );
	built.update( { x: 9000, z: 0 } ); assert.ok( ! mesh.visible );

} );
