import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bulkGrounds, bulkRings, conveyorsOf, heapedOn, planHeaps, planQuays } from '../src/drive-app/city/bulk-plan.js';
import { buildBulk } from '../src/drive-app/city/bulk.js';
import { ICONS } from '../src/drive-app/city/landmarks.js';

const ground = ( tags, name = '', kind = 'industrial', id = 'a' ) => ( { id, class: kind, '@name': name, source_tags: JSON.stringify( tags ) } );
const box = ( x0, y0, x1, y1 ) => [ [ x0, y0 ], [ x1, y0 ], [ x1, y1 ], [ x0, y1 ] ];
// (The sea is all of the north, past a quay at y = 200.)
const wet = ( x, y ) => y > 200, dock = [ 3, box( - 400, - 200, 400, 200 ), ground( { industrial: 'port', cargo: 'dry_bulk' }, 'Coal Terminal' ) ];

test( 'what\'s heaped there, by the map\'s word', () => {

	assert.equal( heapedOn( ground( { industrial: 'port', cargo: 'dry_bulk', operator: 'BHP Billiton' } ) ), 'iron' );
	assert.equal( heapedOn( ground( {}, 'Richards Bay Coal Terminal' ) ), 'coal' );
	assert.equal( heapedOn( ground( { industrial: 'stockpile', resource: 'salt' } ) ), 'salt' );
	assert.equal( heapedOn( ground( { industrial: 'port', cargo: 'dry_bulk;wood' } ) ), 'mixed' );
	assert.equal( heapedOn( ground( { industrial: 'port', cargo: 'dry_bulk' }, 'Impact Fertilisers' ) ), 'indoors' );
	// Not a power station, an oil or a container dock, or a works.
	for ( const [ tags, name ] of [ [ { cargo: 'dry_bulk', operator: 'Uniper' }, 'Centrale Maasvlakte' ], [ { industrial: 'port', cargo: 'liquid_bulk' }, 'Orica' ], [ { industrial: 'port', cargo: 'break_bulk' }, '' ], [ { industrial: 'port', cargo: 'container' }, 'Terminal' ], [ { industrial: 'factory' }, 'Steel and Iron Works' ], [ {}, 'Stone Warehouse' ] ] ) assert.equal( heapedOn( ground( tags, name ) ), null, name );

} );

test( 'one that doesn\'t say is as the one beside it', () => {

	const all = bulkGrounds( [ dock, [ 3, box( 450, - 200, 700, 100 ), ground( { industrial: 'port', cargo: 'dry_bulk' }, '', 'industrial', 'b' ) ] ] );
	assert.deepEqual( all.map( one => one.stuff ), [ 'coal', 'coal' ] );

} );

test( 'ships lie on the water, their loaders on the quay', () => {

	const { docks, loaders, ways } = planQuays( bulkGrounds( [ dock ] ), { half: 1000, wet } );
	assert.equal( docks.length, 1 );
	assert.ok( ways[ 0 ].long > 600 );
	assert.ok( loaders.length >= 2 );
	for ( const { at: [ x, y ] } of loaders ) assert.ok( ! wet( x, y ) && y > 150 && Math.abs( x ) < 400 );
	for ( const [ id, , out ] of docks[ 0 ].parts ) { assert.ok( ICONS.includes( id ), id ); assert.ok( out < - 15 ); }
	assert.equal( planQuays( bulkGrounds( [ dock ] ), { half: 1000, wet: () => false } ).docks.length, 0 );

} );

test( 'heaps in rows, off the road, the quay and one another', () => {

	const grounds = bulkGrounds( [ dock ] ), { ways } = planQuays( grounds, { half: 1000, wet } ), open = ( x, y ) => Math.abs( x - 50 ) > 8 && ! wet( x, y ), { heaps, machines } = planHeaps( grounds, { half: 1000, open, ways } );
	assert.ok( heaps.length >= 8 );
	assert.ok( machines.length >= 1 );
	const rings = bulkRings( { heaps, machines: [] } );
	for ( const ring of rings ) { const xs = ring.map( q => q[ 0 ] ), ys = ring.map( q => q[ 1 ] ); assert.ok( Math.min( ...xs ) > - 402 && Math.max( ...xs ) < 402 && Math.max( ...ys ) < 175 ); assert.ok( Math.max( ...xs ) < 50 || Math.min( ...xs ) > 50 ); }
	for ( const [ i, a ] of heaps.entries() ) for ( const b of heaps.slice( i + 1 ) ) assert.ok( Math.abs( a.at[ 0 ] - b.at[ 0 ] ) > ( a.long + b.long ) / 2 - 1 || Math.abs( a.at[ 1 ] - b.at[ 1 ] ) > a.wide, 'apart' );
	for ( const h of heaps ) for ( const m of machines ) assert.ok( Math.abs( h.at[ 1 ] - m.at[ 1 ] ) > h.wide / 2 + 3 );

} );

test( 'all of it drawn, every kind', () => {

	const line = [ 2, [ [ 0, 0 ], [ 60, 0 ], [ 120, 40 ] ], { class: 'bridge', source_tags: '{"man_made":"goods_conveyor"}' } ];
	assert.equal( conveyorsOf( [ line, line ], { half: 500 } ).length, 1 );
	for ( const stuff of [ 'coal', 'iron', 'salt', 'sulphur', 'bauxite', 'stone', 'mixed' ] ) {

		const grounds = bulkGrounds( [ dock ] ).map( one => ( { ...one, stuff } ) ), quays = planQuays( grounds, { half: 1000, wet } ), { heaps, machines } = planHeaps( grounds, { half: 1000, open: ( x, y ) => ! wet( x, y ), ways: quays.ways } ), up = list => list.map( one => ( { ...one, y: 3.5 } ) );
		const { solid, count } = buildBulk( { heaps: up( heaps ), machines: up( machines ), loaders: up( quays.loaders ), conveyors: [ { high: 7.5, spots: Array.from( { length: 9 }, ( _, i ) => [ i * 12, 0, 3.5 ] ) } ] } );
		assert.ok( count.heaps && count.machines && count.loaders && count.conveyors );
		let points = 0;
		for ( const { geometry } of solid.children ) { points += geometry.attributes.position.count; for ( const v of geometry.attributes.position.array ) assert.ok( Number.isFinite( v ) ); }
		assert.ok( points < 90000, String( points ) );

	}

} );
