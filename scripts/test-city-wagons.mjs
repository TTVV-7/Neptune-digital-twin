// The freight cars standing in City Drive's rail yards (wagons-plan.js, wagons.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { planWagons } from '../src/drive-app/city/wagons-plan.js';
import { track } from '../src/drive-app/city/roadnet.js';

globalThis.navigator ??= { maxTouchPoints: 0 };
const line = ( x, y0 = - 300, y1 = 300 ) => { const out = []; for ( let y = y0; y <= y1; y += 60 ) out.push( x * 10, y * 10 ); return out; };
const yard = Array.from( { length: 7 }, ( _, k ) => line( k * 4.4 ) );
const ends = ( { e, n, heading, long } ) => [ - 1, 0, 1 ].map( s => [ e + Math.sin( heading ) * long / 2 * s, n + Math.cos( heading ) * long / 2 * s ] );

test( 'strings of cars stand on a yard\'s tracks, end to end and never into each other', () => {

	const list = planWagons( yard );
	assert.ok( list.length > 60, `${ list.length }` );
	assert.ok( new Set( list.map( w => w.kind ) ).size >= 4 );
	for ( const w of list ) assert.ok( Math.abs( w.e / 4.4 - Math.round( w.e / 4.4 ) ) < 0.01 && Math.abs( w.n ) < 290 );
	for ( const a of list ) for ( const b of list ) if ( a !== b && Math.abs( a.e - b.e ) < 1 ) assert.ok( Math.abs( a.n - b.n ) >= ( a.long + b.long ) / 2 + 0.8 );
	assert.deepEqual( planWagons( yard ), list );

} );

test( 'none on a main line by itself, a double track, one a train runs on, a street, or where another track joins', () => {

	assert.equal( planWagons( [ line( 0 ) ] ).length, 0 );
	assert.equal( planWagons( [ line( 0 ), line( 4.4 ), line( 8.8 ) ] ).length, 0 );
	const busy = [ { way: track( Float32Array.from( line( 8.8 ), v => v / 10 ) ) } ];
	assert.ok( ! planWagons( yard, { busy } ).some( w => Math.abs( w.e - 8.8 ) < 1 ) );
	for ( const w of planWagons( yard, { free: ( e, n ) => Math.abs( n - 20 ) > 8 } ) ) for ( const [ , n ] of ends( w ) ) assert.ok( Math.abs( n - 20 ) > 8 );
	// (A track that swings over from one to the next: nothing stands where they're close.)
	const joined = [ ...yard, [ 0, 0, 44, 500 ] ];
	for ( const w of planWagons( joined ) ) for ( const [ e, n ] of ends( w ) ) if ( n > 2 && n < 48 && ( e < 6 && e > - 2 ) ) { const at = n / 50 * 4.4, off = Math.abs( e - at ); assert.ok( off < 0.6 || off >= 3.3, `${ e } ${ n }` ); }

} );

test( 'their shapes: sound, plain ones far lighter, and every one drawn and solid', async () => {

	const { wagonShapes, wagonParts } = await import( '../src/drive-app/city/wagons.js' ), shapes = wagonShapes();
	for ( const [ kind, { near, far, triangles: [ a, b ] } ] of Object.entries( shapes ) ) {

		for ( const g of [ near, far ] ) { for ( const v of g.attributes.position.array ) assert.ok( Number.isFinite( v ) ); g.computeBoundingBox(); assert.ok( g.boundingBox.min.y >= - 0.01 && g.boundingBox.max.y < 6.6 && g.boundingBox.max.x < 1.75, kind ); }
		assert.ok( a < 1700 && b < 300 && b < a / 3, `${ kind } ${ a } ${ b }` );

	}
	const list = planWagons( yard ), parts = wagonParts( list, ( e, n ) => 4 + n * 0.01 );
	let step; do step = parts.next(); while ( ! step.done );
	const { group, solid, count, update } = step.value;
	assert.equal( Object.values( count ).reduce( ( a, b ) => a + b ), list.length );
	update( { x: - 10, y: 6, z: 0 } );
	assert.ok( group.children.some( mesh => mesh.visible && mesh.count ) && solid.children[ 0 ].geometry.attributes.position.count >= list.length * 30 );

} );
