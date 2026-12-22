// Real buildings' own looks and shapes (src/drive-app/city/real-looks.js, made by scripts/make-looks.mjs
// from scripts/new-york/), and that walls face the street whichever way round the map runs their corners.
// Run: npm run test:city-real-looks
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { registerHooks } from 'node:module';

registerHooks( { resolve: ( specifier, context, next ) => /\?(url|worker)$|\.(glb|webp|png|jpg|css)$/.test( specifier ) ? { url: 'data:text/javascript,export default ""', shortCircuit: true } : next( specifier, context ) } );
const ctx = new Proxy( {}, { get: ( t, k ) => k in t ? t[ k ] : /ImageData$/.test( String( k ) ) ? ( ...at ) => ( { data: new Uint8ClampedArray( at.at( - 2 ) * at.at( - 1 ) * 4 ) } ) : k === 'measureText' ? () => ( { width: 10 } ) : /Gradient$/.test( String( k ) ) ? () => ( { addColorStop() {} } ) : () => {}, set: ( t, k, v ) => ( t[ k ] = v, true ) } );
globalThis.document = { createElement: () => ( { getContext: () => ctx, style: {} } ), createElementNS: () => ( { addEventListener() {}, removeEventListener() {}, style: {} } ) };
const { buildCity } = await import( '../src/drive-app/city/build.js' );
const { matchLooks, realLooks } = await import( '../src/drive-app/city/real-looks.js' );
const { compileLooks } = await import( './make-looks.mjs' );
const made = ( await import( '../src/drive-app/city/looks/new-york.js' ) ).default;

const backwards = flat => { const out = []; for ( let i = flat.length - 2; i >= 0; i -= 2 ) out.push( flat[ i ], flat[ i + 1 ] ); return out; };
const town = buildings => ( {
	id: 'place', name: 'Town', origin: [ 40, - 74 ], size: [ 800, 800 ], region: 'nyc', styles: [ 'loft', 'metal_panel' ], props: {}, landmarks: [], bridges: [], crosswalks: [], rails: [], roads: [], lanes: {}, buildings,
	ground: { columns: 81, rows: 81, spacing: 10, west: - 400, north: 400, kinds_names: [ 'land', 'sea', 'green', 'sand', 'lake' ], heights: new Float32Array( 81 * 81 ).fill( 20 ), kinds: new Uint8Array( 81 * 81 ) },
} );

test( 'walls face out, so none is in its own shadow, whichever way round its corners run', () => {

	const square = [ 200, 200, 400, 200, 400, 360, 200, 360 ], small = [ 240, 240, 360, 240, 360, 320, 240, 320 ];
	for ( const [ what, own ] of [ [ 'plain', null ], [ 'leaning', { t: small } ], [ 'without windows', { m: 9 } ] ] ) for ( const ring of [ square, backwards( square ) ] ) {

		const turned = ring !== square, mine = own?.t ? { t: turned ? backwards( small ) : small } : own;
		const { group } = buildCity( town( [ [ ring, 0, 300, '#c8b8a0', 0, 0, - 1, mine ] ] ) );
		let walls = 0;
		group.traverse( o => {

			if ( ! o.isMesh || ! /^(buildings|walls|plain|parapets|facades)$/.test( o.name ) ) return;
			const { position: p, normal: n } = o.geometry.attributes;
			for ( let i = 0; i < p.count; i += 3 ) {

				// (The middle of the building is at 30 m east, 28 m north: the scene's x runs west.)
				const x = ( p.getX( i ) + p.getX( i + 1 ) + p.getX( i + 2 ) ) / 3 + 30, z = ( p.getZ( i ) + p.getZ( i + 1 ) + p.getZ( i + 2 ) ) / 3 - 28;
				const high = Math.max( p.getY( i ), p.getY( i + 1 ), p.getY( i + 2 ) ) - Math.min( p.getY( i ), p.getY( i + 1 ), p.getY( i + 2 ) );
				if ( high < 5 || Math.abs( n.getY( i ) ) > 0.5 ) continue;
				walls ++;
				assert.ok( n.getX( i ) * x + n.getZ( i ) * z > 0, `${ what }, ${ turned ? 'clockwise' : 'anticlockwise' }: a wall of ${ o.name } faces in` );

			}

		} );
		assert.ok( walls >= 8, `${ what }: ${ walls } triangles of wall` );

	}

} );

test( 'a house has its front door on the same wall, turned or not', () => {

	const ring = [ 200, 200, 280, 200, 280, 320, 200, 320 ], shapes = ( r, front ) => {

		const out = {};
		buildCity( { ...town( [ [ r, 0, 90, '#8d5a48', 0, 0, front ] ] ), styles: [ 'house_brick' ] } ).group.traverse( o => { if ( o.isMesh && ! /water|land/.test( o.name ) ) for ( const [ k, a ] of Object.entries( o.geometry.attributes ) ) out[ `${ o.name } ${ k }` ] = [ ...a.array ]; } );
		return JSON.stringify( out );

	};
	// (Corner to corner: the first wall of a ring is the third of the same one backwards.)
	for ( const [ one, other ] of [ [ 0, 2 ], [ 1, 1 ], [ 2, 0 ], [ 3, 3 ] ] ) assert.equal( shapes( backwards( ring ), other ), shapes( ring, one ), `front ${ one }` );
	assert.notEqual( shapes( ring, 0 ), shapes( ring, 1 ), 'and it matters which' );

} );

test( 'New York\'s file is what make-looks.mjs makes, with nothing left out', async () => {

	const left = [], fresh = await compileLooks( { warn: line => left.push( line ) } );
	assert.deepEqual( left, [] );
	assert.deepEqual( JSON.parse( JSON.stringify( fresh ) ), JSON.parse( JSON.stringify( made ) ), 'run node scripts/make-looks.mjs' );
	assert.ok( made.looks.length > 600 && made.shapes.length > 40 && made.hoods.length > 30 );

} );

test( 'a building gets its own look, its colour or its shape by where it stands', async () => {

	const real = await realLooks( 'nyc', { south: 40.7, north: 40.71, west: - 74.02, east: - 74 }, { styles: [ 'deco' ], hoods: [ { ring: [ 40.69, - 74.03, 40.72, - 74.03, 40.72, - 73.99, 40.69, - 73.99 ], look: { low: [ 'tenement' ] } } ], looks: [ [ 40.705, - 74.01, 0, '#c8b8a0', 0, 0, 0 ], [ 41, - 74.01, 0, '#ffffff', 0, 0, 0 ] ], colours: [ [ 40.706, - 74.01, '#80604a' ] ], shapes: [ { at: [ 40.704, - 74.01 ], pieces: [] } ] } );
	assert.equal( real.looks.length, 1, 'only what is in the square' );
	const project = ( lat, lon ) => [ ( lon + 74.01 ) * 84000, ( lat - 40.705 ) * 111000 ], box = y => [ [ - 10, y - 10 ], [ 10, y - 10 ], [ 10, y + 10 ], [ - 10, y + 10 ] ];
	const found = matchLooks( real, [ [ box( 0 ), 'look' ], [ box( 111 ), 'colour' ], [ box( - 111 ), 'shape' ], [ box( 300 ), 'none' ] ], project );
	assert.equal( found.lookOf( 'look' )?.[ 3 ], '#c8b8a0' );
	assert.equal( found.colourOf( 'colour' ), '#80604a' );
	assert.ok( found.replaced( 'shape' ) && ! found.replaced( 'look' ) );
	assert.ok( ! found.lookOf( 'none' ) && ! found.colourOf( 'none' ) );
	assert.deepEqual( found.hoodAt( 0, 0 ), { low: [ 'tenement' ] } );
	assert.equal( await realLooks( 'no such part', { south: 0, north: 1, west: 0, east: 1 } ), null );

} );
