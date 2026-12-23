// Sydney in City Drive: its landmarks' models (icon-places.js), its rows of terrace houses (fronts-sydney.js), its side
// of the road, and its named buildings' own heights (scripts/sydney/looks).
// node --test scripts/test-city-sydney.mjs
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

registerHooks( { resolve: ( specifier, context, next ) => /\?(url|worker)$|\.(glb|webp|png|jpg|css)$/.test( specifier ) ? { url: 'data:text/javascript,export default ""', shortCircuit: true } : next( specifier, context ) } );
const ctx = new Proxy( {}, { get: ( t, k ) => k in t ? t[ k ] : /ImageData$/.test( String( k ) ) ? ( ...at ) => ( { data: new Uint8ClampedArray( at.at( - 2 ) * at.at( - 1 ) * 4 ) } ) : k === 'measureText' ? () => ( { width: 10 } ) : /Gradient$/.test( String( k ) ) ? () => ( { addColorStop() {} } ) : () => {}, set: ( t, k, v ) => ( t[ k ] = v, true ) } );
globalThis.document = { createElement: () => ( { getContext: () => ctx, style: {} } ), createElementNS: () => ( { addEventListener() {}, removeEventListener() {}, style: {} } ) };
const { buildCity } = await import( '../src/drive-app/city/build.js' );
const { drivesOn } = await import( '../src/drive-app/city/driving-side.js' );
const { ICON_PLACES } = await import( '../src/drive-app/city/icon-places.js' );
const { placeLook } = await import( '../src/drive-app/city/looks.js' );
const { regionAt } = await import( '../src/drive-app/city/regions.js' );
const made = ( await import( '../src/drive-app/city/looks/sydney.js' ) ).default;

const SYDNEY = [ 'opera-house', 'queen-victoria-building', 'sydney-tower', 'sydney-town-hall', 'st-marys-cathedral' ], HERE = [ - 33.8700, 151.2090 ];

test( 'each of Sydney\'s landmarks has its model, light enough to load', () => {

	const drawn = readFileSync( fileURLToPath( new URL( '../src/drive-app/city/landmarks.js', import.meta.url ) ), 'utf8' );
	for ( const id of SYDNEY ) {

		const file = fileURLToPath( new URL( `../drive/public/cities/kit/icons/${ id }.glb`, import.meta.url ) ), place = ICON_PLACES.find( i => i.id === id );
		assert.ok( place && drawn.includes( `'${ id }'` ), id );
		assert.equal( regionAt( place.lat, place.lon ), 'sydney', id );
		assert.ok( place.stand, `${ id }: nowhere to start from` );
		assert.ok( existsSync( file ) && statSync( file ).size < 700_000, file );

	}

} );

test( 'they keep left there, under its own trees', () => {

	assert.equal( drivesOn( HERE ), - 1 );
	assert.equal( regionAt( - 33.8845, 151.2270 ), 'sydney' );
	assert.notEqual( regionAt( - 37.8136, 144.9631 ), 'sydney', 'Melbourne' );
	const look = placeLook( ...HERE );
	assert.equal( look.name, 'Sydney' );
	for ( const list of [ look.street, look.park, look.forest ] ) assert.ok( Math.abs( list.reduce( ( sum, [ , share ] ) => sum + share, 0 ) - 1 ) < 1e-6 );

} );

// A row of terrace houses 25 m long and two floors high, 3 m of front garden before it, or a sidewalk with shops.
const row = ( streets, style = 'syd_terrace' ) => {

	const seen = {};
	buildCity( { id: 'place', name: 'Paddington', origin: [ - 33.8845, 151.2270 ], size: [ 800, 800 ], region: 'sydney', styles: [ style, 'ldn_trim' ], props: {}, landmarks: [], bridges: [], crosswalks: [], rails: [], roads: [], lanes: {}, water: [], greens: [], under: { stairs: [] }, trees: [],
		buildings: [ [ [ 200, 200, 450, 200, 450, 300, 200, 300 ], 0, 75, '#efe6d0', 0, 0, - 1, null, streets ] ],
		ground: { columns: 81, rows: 81, spacing: 10, west: - 400, north: 400, kinds_names: [ 'land', 'sea', 'green', 'sand', 'lake' ], heights: new Float32Array( 81 * 81 ).fill( 20 ), kinds: new Uint8Array( 81 * 81 ) } } ).group.traverse( o => { if ( o.isMesh ) seen[ o.name ] = [ ...seen[ o.name ] ?? [], o.geometry ]; } );
	return seen;

};
const out = shapes => { let far = 0; for ( const list of Object.values( shapes ) ) for ( const { attributes: { position: p } } of list ) for ( let i = 0; i < p.count; i ++ ) if ( p.getY( i ) > 20.5 && p.getY( i ) < 30 && - p.getX( i ) > 20 && - p.getX( i ) < 45 && p.getZ( i ) > 10 ) far = Math.max( far, 20 - p.getZ( i ) ); return far; };

test( 'a terrace has verandahs over its gardens, iron lace on them, and none over its shops', () => {

	const plain = row( null ), homes = row( [ 0, 30, 0 ] ), shops = row( [ 0, 30, 1 ] );
	for ( const [ what, shapes ] of Object.entries( { plain, homes, shops } ) ) for ( const list of Object.values( shapes ) ) for ( const { attributes } of list ) for ( const v of attributes.position.array ) assert.ok( Number.isFinite( v ), what );
	const lace = shapes => Object.entries( shapes ).filter( ( [ name ] ) => /iron/.test( name ) ).flatMap( ( [ , list ] ) => list ).reduce( ( sum, g ) => sum + g.attributes.position.count, 0 );
	assert.ok( lace( homes ) > 100, `${ lace( homes ) } points of iron` );
	assert.equal( lace( plain ), 0 );
	assert.ok( out( homes ) > 1.4 && out( homes ) <= 3.3, `${ out( homes ) } m out` );
	assert.ok( out( shops ) < 0.9, `${ out( shops ) } m out over the shops` );

} );

test( 'a named tower the map has no height for has its own', () => {

	const high = made.looks.filter( b => b[ 9 ] );
	assert.ok( high.length > 0, 'none has a height' );
	for ( const b of high ) assert.ok( b[ 9 ] > 20 && b[ 9 ] < 300, `${ b }` );

} );
