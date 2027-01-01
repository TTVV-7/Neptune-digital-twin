// The beaches' things (beach-plan.js, beach.js): node --test scripts/test-city-beach.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { beachZone, planBeach } from '../src/drive-app/city/beach-plan.js';
import { beachParts, beachShapes } from '../src/drive-app/city/beach.js';

// Sea to the south, 50 m of sand, then a park: 600 m of it.
const names = [ 'land', 'sea', 'green', 'sand', 'lake' ];
const shore = ( deep = 50, S = 10 ) => { const columns = 61, rows = 41, kinds = new Uint8Array( columns * rows ); for ( let r = 0; r < rows; r ++ ) for ( let c = 0; c < columns; c ++ ) { const n = 200 - r * S; kinds[ r * columns + c ] = n < 0 ? 1 : n < deep ? 3 : 2; } return { columns, rows, spacing: S, west: - 300, north: 200, kinds, kinds_names: names }; };
const counted = list => list.reduce( ( sum, one ) => ( { ...sum, [ one.kind ]: ( sum[ one.kind ] ?? 0 ) + 1 } ), {} );

test( 'each coast has its own sort of beach', () => {

	assert.deepEqual( [ [ 49.28, - 123.14 ], [ 34.01, - 118.5 ], [ 50.82, - 0.14 ], [ 54.4, 10.2 ], [ - 22.98, - 43.2 ], [ 43.66, 7.1 ], [ 45.5, - 73.5 ] ].map( at => beachZone( ...at ) ), [ 'logs', 'towers', 'huts', 'wicker', 'sun', 'sun', 'mild' ] );

} );

test( 'everything lies on the sand, facing the water, and nothing on anything else', () => {

	for ( const zone of [ 'logs', 'towers', 'sun', 'huts', 'wicker', 'mild' ] ) {

		const list = planBeach( shore(), { zone } );
		assert.ok( list.length > 20, `${ zone }: ${ list.length }` );
		for ( const one of list ) { const [ , n ] = one.at; assert.ok( n > - 1 && n < 48, `${ one.kind } ${ n }` ); assert.ok( Math.cos( one.heading - Math.PI ) > 0.6, one.kind ); }
		for ( const [ i, a ] of list.entries() ) for ( const b of list.slice( i + 1 ) ) assert.ok( Math.hypot( a.at[ 0 ] - b.at[ 0 ], a.at[ 1 ] - b.at[ 1 ] ) >= ( a.room + b.room ) * 0.98, `${ zone }: ${ a.kind } on ${ b.kind }` );

	}
	assert.ok( counted( planBeach( shore(), { zone: 'logs' } ) ).log > 60 );
	assert.ok( counted( planBeach( shore(), { zone: 'huts' } ) ).hut > 20 );

} );

test( 'a strip too thin for it, no sand, no water, and where something else is', () => {

	assert.ok( ! ( counted( planBeach( shore( 15 ), { zone: 'logs' } ) ).log > 0 ) );
	assert.deepEqual( planBeach( shore( 0 ), { zone: 'sun' } ), [] );
	const dry = shore(); dry.kinds = dry.kinds.map( k => k === 1 ? 0 : k );
	assert.deepEqual( planBeach( dry, { zone: 'sun' } ), [] );
	assert.ok( planBeach( shore(), { zone: 'sun', free: e => e > 0 } ).every( one => one.at[ 0 ] > 0 ) );
	assert.equal( planBeach( shore(), { zone: 'sun', most: 30 } ).length, 30 );

} );

test( 'the shapes are light, and drawn: logs and huts to run into, the rest to knock over', () => {

	for ( const [ kind, { triangles: [ near, far ] } ] of Object.entries( beachShapes() ) ) assert.ok( near <= 240 && far <= near, `${ kind } ${ near }` );
	for ( const zone of [ 'logs', 'sun', 'huts', 'wicker', 'towers' ] ) {

		const list = planBeach( shore(), { zone } ), parts = beachParts( list, ( e, n ) => 1 + n * 0.05, { zone, lat: 20 } );
		let made; while ( ! ( made = parts.next() ).done );
		made.value.update( { x: 0, y: 3, z: 20, distanceToSquared: () => 0 } );
		assert.equal( Object.values( made.value.count ).reduce( ( a, b ) => a + b ), list.length );
		assert.equal( !! made.value.solid, zone !== 'sun' );

	}
	assert.equal( beachParts( [], () => 0 ).next().value, null );

} );
