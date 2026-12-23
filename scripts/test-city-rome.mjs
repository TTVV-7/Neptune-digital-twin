// Rome in City Drive: its landmarks' models (icon-places.js), its palazzi's fronts (fronts-rome.js), its cobbles
// (laid-streets.js), its umbrella pines, and what stands on its sidewalks (rome-plan.js, rome-kit.js).
// node --test scripts/test-city-rome.mjs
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
const { KIT, WORDED } = await import( '../src/drive-app/city/new-york-kit.js' );
await import( '../src/drive-app/city/new-york-kerb.js' );
const { characterOf } = await import( '../src/drive-app/city/street-character.js' );
const { laidUniforms, setLaid } = await import( '../src/drive-app/city/laid-streets.js' );

const ROME = [ 'colosseum', 'st-peters', 'st-peters-square', 'rome-pantheon', 'castel-sant-angelo', 'vittoriano', 'trevi-fountain', 'arch-of-constantine', 'arch-of-severus', 'arch-of-titus', 'trajans-column', 'marcus-aurelius-column', 'santa-maria-maggiore', 'lateran', 'pyramid-of-cestius' ], HERE = [ 41.8990, 12.4750 ];

test( 'each of Rome\'s landmarks has its model, light enough to load', () => {

	const drawn = readFileSync( fileURLToPath( new URL( '../src/drive-app/city/landmarks.js', import.meta.url ) ), 'utf8' );
	for ( const id of ROME ) {

		const file = fileURLToPath( new URL( `../drive/public/cities/kit/icons/${ id }.glb`, import.meta.url ) ), place = ICON_PLACES.find( i => i.id === id );
		assert.ok( place && drawn.includes( `'${ id }'` ), id );
		assert.equal( regionAt( place.lat, place.lon ), 'rome', id );
		assert.ok( existsSync( file ) && statSync( file ).size < 700_000, file );

	}

} );

test( 'they keep right there, under umbrella pines', () => {

	assert.equal( drivesOn( HERE ), 1 );
	assert.notEqual( regionAt( 41.7359, 12.2900 ), 'rome', 'the airport' );
	assert.notEqual( regionAt( 45.4642, 9.19 ), 'rome', 'Milan' );
	const look = placeLook( ...HERE );
	assert.equal( look.name, 'Rome' );
	assert.equal( look.park[ 0 ][ 0 ], 'umbrella' );
	for ( const list of [ look.street, look.park, look.forest ] ) assert.ok( Math.abs( list.reduce( ( sum, [ , share ] ) => sum + share, 0 ) - 1 ) < 1e-6 );

} );

// A row of houses 25 m long and 16 m high, on a quiet street or one with shops.
const row = ( streets, style = 'roma' ) => {

	const seen = {};
	buildCity( { id: 'place', name: 'Trastevere', origin: [ 41.8895, 12.4700 ], size: [ 800, 800 ], region: 'rome', styles: [ style, 'roma_trim' ], props: {}, landmarks: [], bridges: [], crosswalks: [], rails: [], roads: [], lanes: {}, water: [], greens: [], under: { stairs: [] }, trees: [],
		buildings: [ [ [ 200, 200, 450, 200, 450, 300, 200, 300 ], 0, 160, '#efe6d0', 0, 0, - 1, null, streets ] ],
		ground: { columns: 81, rows: 81, spacing: 10, west: - 400, north: 400, kinds_names: [ 'land', 'sea', 'green', 'sand', 'lake' ], heights: new Float32Array( 81 * 81 ).fill( 20 ), kinds: new Uint8Array( 81 * 81 ) } } ).group.traverse( o => { if ( o.isMesh ) seen[ o.name ] = [ ...seen[ o.name ] ?? [], o.geometry ]; } );
	return seen;

};
const out = shapes => { let far = 0; for ( const list of Object.values( shapes ) ) for ( const { attributes: { position: p } } of list ) for ( let i = 0; i < p.count; i ++ ) if ( p.getY( i ) > 20.5 && p.getY( i ) < 30 && - p.getX( i ) > 20 && - p.getX( i ) < 45 && p.getZ( i ) > 10 ) far = Math.max( far, 20 - p.getZ( i ) ); return far; };

test( 'its fronts have eaves over the street, and its shops their frames', () => {

	const plain = row( null ), homes = row( [ 0, 60, 0 ] ), shops = row( [ 0, 60, 1 ] ), grand = row( [ 0, 120, 1 ], 'roma_grand' );
	const points = shapes => Object.values( shapes ).flat().reduce( ( sum, g ) => sum + g.attributes.position.count, 0 );
	for ( const [ what, shapes ] of Object.entries( { plain, homes, shops, grand } ) ) for ( const list of Object.values( shapes ) ) for ( const { attributes } of list ) for ( const v of attributes.position.array ) assert.ok( Number.isFinite( v ), what );
	assert.ok( points( homes ) > points( plain ), 'nothing built out' );
	for ( const [ what, shapes ] of Object.entries( { homes, shops, grand } ) ) assert.ok( out( shapes ) > 0.3 && out( shapes ) < 1.6, `${ what }: ${ out( shapes ) } m out` );

} );

test( 'the old middle is laid with cobbles, and Prati isn\'t', () => {

	const [ lat, lon ] = HERE, cos = Math.cos( lat * Math.PI / 180 ), own = characterOf( { region: 'rome', origin: HERE, cos } );
	setLaid( own );
	const count = laidUniforms.laidCount.value, laidAt = ( a, b ) => {

		const x = - ( b - lon ) * 111195 * cos, z = ( a - lat ) * 111195;
		for ( let i = 0; i < count; i ++ ) {

			const { x: x0, y: z0, z: x1, w: z1 } = laidUniforms.laidWays.value[ i ], dx = x1 - x0, dz = z1 - z0, t = Math.max( 0, Math.min( 1, ( ( x - x0 ) * dx + ( z - z0 ) * dz ) / ( dx * dx + dz * dz ) ) );
			if ( Math.hypot( x - x0 - dx * t, z - z0 - dz * t ) < laidUniforms.laidHow.value[ i ].x ) return laidUniforms.laidHow.value[ i ].y;

		}

		return 0;

	};
	assert.ok( count > 0 && count <= 20 );
	for ( const [ what, a, b ] of [ [ 'the Pantheon', 41.8990, 12.4768 ], [ 'the Corso', 41.9040, 12.4790 ], [ 'Trastevere', 41.8895, 12.4695 ], [ 'St Peter\'s', 41.9022, 12.4600 ] ] ) assert.equal( laidAt( a, b ), 3, what );
	for ( const [ what, a, b ] of [ [ 'Prati', 41.9090, 12.4620 ], [ 'San Giovanni', 41.8840, 12.5100 ] ] ) assert.equal( laidAt( a, b ), 0, what );
	setLaid( null );
	assert.equal( laidUniforms.laidCount.value, 0 );

} );

test( 'its street things are light, sound, and stand on the ground', () => {

	for ( const [ name, most, least ] of [ [ 'nasone', 420, 80 ], [ 'edicola', 900, 120 ], [ 'motorini0', 3200, 400 ], [ 'motorini1', 3200, 400 ], [ 'motorini2', 3200, 400 ] ] ) {

		const near = KIT[ name ](), far = KIT[ `${ name }-far` ]();
		assert.ok( near.triangles <= most, `${ name }: ${ near.triangles }` );
		assert.ok( far.triangles < near.triangles && far.triangles <= least, `${ name } far: ${ far.triangles }` );
		for ( const making of [ near, far ] ) { assert.ok( making.at.every( Number.isFinite ), name ); let low = Infinity; for ( let i = 1; i < making.at.length; i += 3 ) low = Math.min( low, making.at[ i ] ); assert.ok( Math.abs( low ) < 0.06, `${ name } starts at ${ low }` ); }

	}

	for ( const [ kind, part ] of [ [ 'targa', 'R. IV' ], [ 'plaque', '8e Arr' ], [ 'plate', 'W1' ] ] ) { const it = WORDED[ kind ]( 'Via della Conciliazione', part ); assert.ok( it.triangles > 20 && it.at.every( Number.isFinite ), kind ); }

} );
