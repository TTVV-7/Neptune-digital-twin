// npm run test:earth-gold: the gold streets of the real 3D Earth (src/drive-app/earth-gold-rules.js), in
// node, in no time: what City Drive lit is known here though its map is cut up another way, the strip on
// the ground, and the chip's words.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createLit, createStreets } from '../src/drive-app/city/uncover-rules.js';
import { besideLit, chipText, flatMap, goldStrip } from '../src/drive-app/earth-gold-rules.js';

const LAT = 49.28, LON = - 123.12, M = 111320;
const whereIs = ( e, n ) => ( { lat: LAT + n / M, lon: LON + e / ( M * Math.cos( LAT * Math.PI / 180 ) ) } );
const store = () => { const kept = new Map(); return { get: key => kept.get( key ) ?? null, set: ( key, text ) => { kept.set( key, text ); return true; } }; };
const street = ( ...flat ) => [ flat.map( v => v * 10 ), 8, 'street' ];
const square = ( lit, roads ) => createStreets( { roads, whereIs, lit, areaOf: () => '' } );

test( 'a street driven in City Drive is gold here, though it\'s cut up another way; the one across it isn\'t', () => {

	const lit = createLit( store() ), city = square( lit, [ street( 0, 0, 0, 300 ) ] );
	for ( let n = 0; n <= 300; n += 4 ) city.drive( 0, n, 0 );
	const here = square( { has: piece => besideLit( lit, piece ), add: piece => lit.add( piece ) }, [ street( 3, - 7, 3, 293 ), street( - 200, 150, 200, 150 ) ] );
	const along = here.pieces.filter( p => p.ax === 3 && p.bx === 3 ), across = here.pieces.filter( p => p.ay === 150 && p.by === 150 );
	assert.ok( along.every( p => p.on ) );
	assert.ok( across.every( p => ! p.on ) );

} );

test( 'driving a street here lights it a piece at a time to its end, and it\'s kept', () => {

	const kept = store(), lit = createLit( kept ), mine = { has: piece => besideLit( lit, piece ), add: piece => lit.add( piece ) };
	const here = square( mine, [ street( 0, 0, 400, 0 ) ] );
	for ( let e = 0; e <= 200; e += 4 ) here.drive( e, 1, 90 );
	const on = here.pieces.filter( p => p.on ).length;
	assert.ok( on >= 12 && on <= 14, `${ on } of ${ here.pieces.length }` );
	lit.save();
	const again = createLit( kept );
	assert.ok( besideLit( again, here.pieces[ 5 ] ) );
	assert.ok( ! besideLit( again, here.pieces.at( - 1 ) ) );

} );

test( 'a square\'s own flat map is right to well under a metre, over the date line too', () => {

	const flat = flatMap( whereIs, 500, - 300 );
	for ( const [ e, n ] of [ [ 0, 0 ], [ 900, 900 ], [ - 900, 400 ] ] ) {

		const a = flat( e, n ), b = whereIs( 500 + e, - 300 + n );
		assert.ok( Math.abs( a.lat - b.lat ) * M < 0.1 && Math.abs( a.lon - b.lon ) * M < 0.1 );

	}

	const fiji = flatMap( ( e, n ) => ( { lat: - 17 + n / M, lon: ( 179.999 + e / M + 540 ) % 360 - 180 } ), 0, 0 );
	assert.ok( Math.abs( fiji( 800, 0 ).lon - ( - 179.9938 ) ) < 0.001 );

} );

test( 'the strip lies on the ground, on the middle of its street, soft at the edges; none where it isn\'t known', () => {

	const { pieces } = square( createLit( store() ), [ street( 0, 0, 0, 32 ) ] );
	const { position, alpha, index } = goldStrip( [ { pieces, dx: 100, dy: 50 } ], piece => piece.ay > 10 ? null : [ 5, 6 ] );
	assert.equal( position.length, 24 );
	assert.equal( index.length, 18 );
	assert.deepEqual( alpha, [ 0, 1, 1, 0, 0, 1, 1, 0 ] );
	// (x is west.)
	assert.ok( Math.abs( ( position[ 3 ] + position[ 6 ] ) / 2 + 100 ) < 1e-9 );
	assert.equal( position[ 1 ], 5 );
	assert.equal( position[ 13 ], 6 );
	assert.equal( position[ 2 ], 50 );
	assert.equal( position[ 14 ], 66 );

} );

test( 'the chip: the area\'s percent, new street just now, and nothing where nothing\'s known', () => {

	assert.deepEqual( chipText( { area: { name: 'Yaletown' }, share: 0.123, lit: 0, fresh: 0 } ), { figure: '12%', words: 'of Yaletown driven', fresh: false } );
	assert.deepEqual( chipText( { area: null, share: null, lit: 0, fresh: 87 } ), { figure: '+80 m', words: 'new street', fresh: true } );
	assert.equal( chipText( { area: null, share: null, lit: 0, fresh: 0 } ), null );

} );
