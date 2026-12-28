import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { FAIRWAY, GREEN, LIP, ROUGH, SAND, eased, mownRings, planGolf } from '../src/drive-app/city/golf-plan.js';
import { layGolf } from '../src/drive-app/city/car-park-shapes.js';
import { lotTest } from '../src/drive-app/city/car-parks.js';
import { Sheet } from '../src/drive-app/city/pavement.js';

const box = ( x, y, w, h ) => [ [ x, y ], [ x + w, y ], [ x + w, y + h ], [ x, y + h ] ];
const areas = [ [ 3, box( 0, 0, 30, 22 ), { class: 'green' } ], [ 3, box( - 20, - 200, 40, 180 ), { class: 'fairway' } ], [ 3, box( 34, 0, 9, 12 ), { class: 'bunker' } ], [ 3, box( - 300, - 300, 600, 600 ), { class: 'golf_course' } ], [ 3, box( 0, 0, 2, 2 ), { class: 'tee' } ] ];

test( 'A course is laid from the fairways up, with a flag on its green', () => {

	const golf = planGolf( areas );
	assert.deepEqual( golf.laid.map( one => one[ 0 ] ), [ FAIRWAY, GREEN, SAND ] );
	assert.equal( golf.pins.length, 1 );
	const [ e, n ] = golf.pins[ 0 ];
	assert.ok( e > 30 && e < 270 && n > 20 && n < 200, `${ e },${ n }` );
	// (Its fairway's mown along it.)
	assert.ok( Math.abs( Math.sin( golf.laid[ 0 ][ 1 ] / 100 ) ) < 0.02 );
	assert.equal( planGolf( [ areas[ 3 ] ] ), null );
	assert.equal( planGolf( areas, { free: () => false } ), null );

} );

test( 'Nothing is planted on it, and its corners are eased but kept', () => {

	const on = lotTest( mownRings( planGolf( areas ) ) );
	assert.ok( on( 15, 10 ) && on( 0, - 100 ) && ! on( 100, 100 ) );
	const ring = box( 0, 0, 20, 20 ), soft = eased( ring );
	assert.ok( soft.length > 12 && ring.every( ( [ x, y ] ) => soft.some( q => Math.hypot( q[ 0 ] - x, q[ 1 ] - y ) < 1e-9 ) ) );

} );

test( 'It lies over the ground, sand highest but for the turf lip round it', () => {

	const at = ( e, n ) => 3 + e * 0.02 + n * 0.01, sheet = layGolf( planGolf( areas ), { ground: { spacing: 8, west: - 320, north: 320 }, at, sheet: new Sheet( [ [ 'pave', 4 ] ] ), rough: true } );
	const { list } = sheet.position, pave = sheet.extra[ 0 ].list.list, over = {};
	for ( let i = 0; i < sheet.position.length / 3; i ++ ) { const made = pave[ i * 4 ], up = list[ i * 3 + 1 ] - at( - list[ i * 3 ], list[ i * 3 + 2 ] ); over[ made ] = [ Math.min( up, over[ made ]?.[ 0 ] ?? 9 ), Math.max( up, over[ made ]?.[ 1 ] ?? - 9 ) ]; }
	assert.deepEqual( Object.keys( over ).map( Number ), [ FAIRWAY, GREEN, SAND, LIP, ROUGH ] );
	assert.ok( over[ ROUGH ][ 1 ] < over[ FAIRWAY ][ 0 ] && over[ FAIRWAY ][ 0 ] > 0.05 && over[ GREEN ][ 0 ] > over[ FAIRWAY ][ 1 ] && over[ SAND ][ 0 ] > over[ GREEN ][ 1 ] && over[ LIP ][ 1 ] > 0.3 && over[ LIP ][ 1 ] < 0.4, JSON.stringify( over ) );

} );

test( 'the flags stand on the greens out past the first square too', async () => {

	const { buildPins } = await import( '../src/drive-app/city/features.js' );
	const { group, count } = buildPins( [ [ 100, 200 ], [ 3000, 200 ] ], () => 5 );
	assert.equal( count, 2 );
	assert.equal( group.children.length, 2 );

} );

test( 'Vancouver and Los Angeles have theirs, a flag on each green', () => {

	for ( const id of [ 'vancouver', 'losangeles' ] ) {

		const { golf, size } = JSON.parse( readFileSync( new URL( `../drive/public/cities/${ id }.json`, import.meta.url ) ) ), on = lotTest( mownRings( golf ) );
		assert.ok( golf.pins.length > 8, id );
		for ( const [ e, n ] of golf.pins ) assert.ok( on( e / 10, n / 10 ) && Math.abs( e / 5 ) < size[ 0 ] && Math.abs( n / 5 ) < size[ 1 ], `${ id } ${ e } ${ n }` );

	}

} );
