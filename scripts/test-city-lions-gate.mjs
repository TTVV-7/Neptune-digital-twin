// The Lions Gate Bridge's own shapes (lions-gate.js) and how the ready-made Vancouver has it: three lanes, its walks level with its road, the way on at both ends.
//   npm run test:city-lions-gate        (a city remade since: node scripts/patch-lions-gate.mjs first)
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { lionsGate } from '../src/drive-app/city/lions-gate.js';

const read = file => JSON.parse( readFileSync( new URL( `../drive/public/cities/${ file }`, import.meta.url ) ) );
const city = read( 'vancouver.json' ), lanes = read( 'vancouver.lanes.json' ), listed = city.bridges.find( b => b.id === 'lions-gate' ), LONG = listed.length ?? 1554;
const level = d => { const { deck } = listed, i = Math.max( 0, Math.min( deck.length - 2, Math.floor( d / 10 ) ) ); return deck[ i ][ 1 ] + ( deck[ i + 1 ][ 1 ] - deck[ i ][ 1 ] ) * ( d - deck[ i ][ 0 ] ) / 10; };
const shapes = part => { const group = lionsGate( { ...listed, line: [ 0, 0, 0, LONG ], length: LONG, part }, {}, { at: () => 0 } ); group.updateMatrixWorld( true ); return group; };
const spots = group => { const all = []; group.traverse( o => { if ( ! o.isMesh ) return; const p = o.geometry.attributes.position; for ( let i = 0; i < p.count; i ++ ) all.push( [ p.getX( i ), p.getY( i ), p.getZ( i ), o.name ] ); } ); return all; };
const whole = spots( shapes( [ 0, LONG ] ) );

test( 'its towers stand 111 m high, and every corner is somewhere', () => {

	assert.ok( whole.every( p => p.slice( 0, 3 ).every( Number.isFinite ) ) );
	const top = whole.reduce( ( m, p ) => Math.max( m, p[ 1 ] ), 0 );
	assert.ok( top > 108 && top < 116, `its top is ${ top } m up` );

} );

test( 'its three lanes are clear from end to end', () => {

	for ( const [ x, y, z, name ] of whole ) if ( Math.abs( x ) < 5.2 && z > 0 && z < LONG ) { const over = y - level( z ); assert.ok( over < 0.3 || over > 4.8, `${ name } in the way ${ over.toFixed( 1 ) } m over the road at ${ z.toFixed() }` ); }

} );

test( 'two squares have it between them', () => {

	const count = part => spots( shapes( part ) ).length;
	assert.ok( Math.abs( count( [ 0, 800 ] ) + count( [ 800, LONG ] ) - whole.length ) < whole.length * 0.04 );

} );

const [ x0, y0, x1, y1 ] = listed.line, long = Math.hypot( x1 - x0, y1 - y0 ), u = [ ( x1 - x0 ) / long, ( y1 - y0 ) / long ];
const along = line => Array.from( { length: line.length / 2 }, ( _, i ) => { const x = line[ i * 2 ] / 10 - x0, y = line[ i * 2 + 1 ] / 10 - y0; return [ x * u[ 0 ] + y * u[ 1 ], y * u[ 0 ] - x * u[ 1 ] ]; } );
const own = city.roads.filter( road => road[ 4 ] === 2 && road[ 0 ].length > 40 && along( road[ 0 ] ).every( ( [ d, s ] ) => d > - 5 && d < long + 5 && Math.abs( s ) < 15 ) );

test( 'the ready-made city has one road over it, of three lanes with the middle one either way\'s, and a walk each side', () => {

	const roads = own.filter( road => road[ 2 ] === 'major' ), walks = own.filter( road => road[ 2 ] === 'path' );
	assert.equal( roads.length, 1 );
	assert.equal( walks.length, 2 );
	assert.match( lanes[ roads[ 0 ][ 0 ].slice( 0, 4 ).join() ][ 6 ], /S36/ );
	for ( const walk of walks ) along( walk[ 0 ] ).forEach( ( [ d ], i ) => assert.ok( Math.abs( walk[ 3 ][ i ] / 10 - level( Math.max( 0, d ) ) ) < 0.4, `a walk is off its road's level at ${ d.toFixed() }` ) );

} );

test( 'nothing steps where it meets the ground at either end', () => {

	const { columns, spacing, west, north, file, rows } = city.ground, bytes = readFileSync( new URL( `../drive/public/cities/${ file }`, import.meta.url ) ), raw = new Int16Array( bytes.buffer.slice( bytes.byteOffset, bytes.byteOffset + columns * rows * 2 ) );
	const ground = ( d, s ) => {

		const x = ( x0 + u[ 0 ] * d - u[ 1 ] * s - west ) / spacing, y = ( north - y0 - u[ 1 ] * d - u[ 0 ] * s ) / spacing, i = Math.floor( x ), j = Math.floor( y ), f = x - i, k = y - j, h = ( a, b ) => raw[ b * columns + a ] / 10;
		return ( h( i, j ) * ( 1 - f ) + h( i + 1, j ) * f ) * ( 1 - k ) + ( h( i, j + 1 ) * ( 1 - f ) + h( i + 1, j + 1 ) * f ) * k;

	};
	for ( const s of [ - 5, 0, 5 ] ) {

		for ( const d of [ - 1, long + 1 ] ) assert.ok( Math.abs( ground( d, s ) - level( Math.max( 0, d ) ) ) < 0.45, `a step of ${ ( ground( d, s ) - level( Math.max( 0, d ) ) ).toFixed( 2 ) } m at ${ d.toFixed() }` );
		for ( let d = long; d < long + 66; d += 3 ) assert.ok( Math.abs( ground( d + 3, s ) - ground( d, s ) ) < 0.6, `the way on is steep at ${ d.toFixed() }` );
		for ( let d = long - 40; d < long - 2; d += 2 ) assert.ok( ground( d, s ) < level( d ) - 0.02, `the ground comes up through the road at ${ d.toFixed() }` );

	}

} );
