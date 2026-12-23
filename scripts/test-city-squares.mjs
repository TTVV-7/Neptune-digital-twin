// A square shaped in the background and raised on the page (src/drive-app/city/square-shapes.js) is the
// same as one built on the page, and the slow builders give the same done a little at a time (slices.js).
// Run: npm run test:city-squares
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { registerHooks } from 'node:module';

registerHooks( { resolve: ( specifier, context, next ) => /\?(url|worker)$|\.(glb|webp|png|jpg|css)$/.test( specifier ) ? { url: 'data:text/javascript,export default ""', shortCircuit: true } : next( specifier, context ) } );
// (The page's textures are painted on canvases: these paint nothing.)
const ctx = new Proxy( {}, { get: ( t, k ) => k in t ? t[ k ] : /ImageData$/.test( String( k ) ) ? ( ...at ) => ( { data: new Uint8ClampedArray( at.at( - 2 ) * at.at( - 1 ) * 4 ) } ) : k === 'measureText' ? () => ( { width: 10 } ) : /Gradient$/.test( String( k ) ) ? () => ( { addColorStop() {} } ) : () => {}, set: ( t, k, v ) => ( t[ k ] = v, true ) } );
const page = { createElement: () => ( { getContext: () => ctx, style: {} } ), createElementNS: () => ( { addEventListener() {}, removeEventListener() {}, style: {} } ) };
globalThis.document = page;
const { buildCity, openUp } = await import( '../src/drive-app/city/build.js' );
const { tileCity } = await import( '../src/drive-app/city/tiles.js' );
const { joined, packSquare, raiseSquare } = await import( '../src/drive-app/city/square-shapes.js' );
const { letUnder, planUnderground, underRecord } = await import( '../src/drive-app/city/underground.js' );
const { slowly, whole } = await import( '../src/drive-app/city/slices.js' );

// A small town on flat ground: a street over a tunnel's, and a house in each corner.
function town() {

	const n = 81, streets = [ { line: [ [ - 300, 0 ], [ - 60, 0 ] ], width: 10 }, { line: [ [ 60, 0 ], [ 300, 0 ] ], width: 10 }, { line: [ [ 0, - 200 ], [ 0, 200 ] ], width: 10 } ];
	const tunnels = [ { line: [ [ - 60, 0 ], [ 60, 0 ] ], kind: 'road', level: 1, half: 6.2, width: 10, cls: 'minor', oneway: 0, name: 'Test Tunnel' } ];
	const record = underRecord( planUnderground( { tunnels, streets, ground: () => 20 } ), tunnels, 500, 500 );
	const roads = streets.map( ( { line, width } ) => [ line.flat().map( v => v * 10 ), width, 'minor' ] );
	roads.push( ...record.roads );
	const lanes = {};
	const house = ( x, y ) => [ [ x, y, x + 150, y, x + 150, y + 120, x, y + 120 ], 0, 9, '#ecdfc6', 1, 0 ];
	return {
		id: 'place', name: 'Town', origin: [ 40, - 74 ], size: [ 800, 800 ], region: null, styles: [], props: {}, landmarks: [], bridges: [], crosswalks: [], rails: [],
		ground: { columns: n, rows: n, spacing: 10, west: - 400, north: 400, kinds_names: [ 'land', 'sea', 'green', 'sand', 'lake' ], heights: new Float32Array( n * n ).fill( 20 ), kinds: new Uint8Array( n * n ) },
		buildings: [ house( 200, 200 ), house( - 400, 200 ), house( 200, - 400 ), house( - 400, - 400 ) ],
		under: letUnder( record, roads, [], lanes ), roads, lanes,
	};

}

const finish = built => {

	openUp( built.group, built.under.openings );
	tileCity( built.group, { skip: new Set( [ 'far', 'water' ] ) } );
	const shapes = {};
	built.group.traverse( o => {

		if ( ! o.isMesh || o.name === 'water' ) return;
		const { attributes, index } = o.geometry;
		( shapes[ o.name ] ??= [] ).push( { material: [ o.material ].flat().map( m => m.type ), index: index ? [ ...index.array ] : null, ...Object.fromEntries( Object.entries( attributes ).map( ( [ k, a ] ) => [ k, [ a.array.constructor.name, ...a.array ] ] ) ) } );

	} );
	return shapes;

};

test( 'what comes from the background is what the page would build', () => {

	same( packSquare( buildCity( town(), { bare: true } ) ) );

} );

test( 'and so is what comes in two halves', () => {

	const half = only => packSquare( buildCity( town(), { bare: true, only } ) ), ground = half( 'ground' ), walls = half( 'walls' );
	same( { made: joined( ground, walls ), buffers: [ ...ground.buffers, ...walls.buffers ] } );

} );

function same( { made, buffers } ) {

	const here = buildCity( town() ), city = town();
	// (Sent as a worker sends it: the arrays handed over.)
	const there = raiseSquare( city, structuredClone( made, { transfer: buffers } ), { sea: true } );
	const a = finish( here ), b = finish( there );
	assert.ok( here.under.openings.length, 'the tunnel has ramps' );
	assert.deepEqual( Object.keys( b ).sort(), Object.keys( a ).sort() );
	assert.ok( [ 'land', 'roads', 'lines', 'buildings' ].every( name => a[ name ]?.length ), Object.keys( a ).join() );
	for ( const name of Object.keys( a ) ) assert.deepEqual( b[ name ], a[ name ], name );
	assert.equal( there.footprints.length, here.footprints.length );
	assert.deepEqual( there.footprints.map( f => f.p.map( v => [ v.x, v.y ] ) ), here.footprints.map( f => f.p.map( v => [ v.x, v.y ] ) ) );
	for ( let e = - 200; e < 200; e += 3.7 ) for ( const n of [ - 9, 7, 60 ] ) {

		assert.equal( !! there.onWalk?.( e, n ), !! here.onWalk?.( e, n ), `sidewalk at ${ e }, ${ n }` );
		assert.equal( there.heightAt( e, n ), here.heightAt( e, n ) );

	}

}

test( 'work in slices ends the same, breathes between, and stops when it\'s told to', async () => {

	const parts = function* () { let sum = 0; for ( let i = 0; i < 6; i ++ ) { const until = performance.now() + 4; while ( performance.now() < until ); sum += i; yield; } return sum; };
	let breaths = 0;
	assert.equal( whole( parts() ), 15 );
	assert.equal( await slowly( parts(), { pause: async () => { breaths ++; return true; } } ), 15 );
	assert.ok( breaths >= 2, `${ breaths } breaths` );
	assert.equal( await slowly( parts(), { pause: async () => false } ), null );

} );

test( 'what the ground\'s made of has a name of its own, a square\'s paving too: other squares and the paving before the houses are given it by name', () => {

	const parts = new Map(), city = { ...town(), graded: true, street: { plazas: [ [ 0, 80, 200, 250, 200, 250, 600, 80, 600 ] ] } };
	buildCity( city, { bare: true } ).colliders.traverse( o => { const part = o.isMesh && ! Array.isArray( o.material ) && o.material.userData.part; if ( part ) parts.set( o.name, ( parts.get( o.name ) ?? new Set() ).add( part ) ); } );
	assert.deepEqual( [ ...parts.get( 'plazas' ) ], [ 'plaza' ] );
	assert.ok( ! parts.get( 'sidewalks' )?.has( 'plaza' ) );
	assert.ok( [ ...parts.get( 'sidewalks' ) ].every( part => part.startsWith( 'walk-' ) ), [ ...parts.get( 'sidewalks' ) ].join() );

} );
