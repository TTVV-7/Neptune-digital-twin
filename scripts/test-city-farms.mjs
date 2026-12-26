// Farms by what's grown (src/drive-app/city/farm-plan.js), and their shapes (farms.js).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Scene, Texture } from 'three';
import { cropAsk, cropTile, SIDE } from '../worker/drive/crops.js';
import { CLASSES, cropMap, cropMaps, cropSpot } from '../src/drive-app/city/crop-map.js';
import { FARMS, farmId, farmOf, rowsIn, sow, turnOf } from '../src/drive-app/city/farm-plan.js';
import { BESIDE, cropKind, cropShape, Trodden } from '../src/drive-app/city/crop-art.js';
import { farmKind, farmShape } from '../src/drive-app/city/farm-art.js';
import { createFarms } from '../src/drive-app/city/farms.js';
import { groundLook } from '../src/drive-app/city/pavement.js';

const use = ( cls, tags, subtype = 'agriculture' ) => ( { class: cls, subtype, ...tags && { source_tags: JSON.stringify( tags ) } } );

test( 'the map\'s words say which farm it is', () => {

	const is = ( p, id ) => assert.equal( FARMS[ farmOf( p ) ]?.id ?? null, id, JSON.stringify( p ) );
	is( use( 'vineyard', { crop: 'grape' } ), 'vineyard' );
	is( use( 'orchard' ), 'orchard' );
	is( use( 'orchard', { trees: 'olive_trees' } ), 'olives' );
	is( use( 'orchard', { trees: 'apple_trees' } ), 'apples' );
	is( use( 'orchard', { crop: 'grass' } ), 'orchard' );
	is( use( 'farmland' ), 'field' );
	is( use( 'farmland', { crop: 'rice' } ), 'rice' );
	is( use( 'farmland', { crop: 'flower_bulbs' } ), 'flowers' );
	is( use( 'farmland', { crop: 'wheat;corn' } ), 'grain' );
	is( use( 'farmland', { produce: 'blueberry' } ), 'berries' );
	is( use( 'greenhouse_horticulture' ), 'greenhouses' );
	is( use( 'farmyard' ), 'farmyard' );
	is( use( 'meadow' ), 'pasture' );
	is( use( 'meadow', null, 'park' ), null );
	is( use( 'garden', null, 'horticulture' ), null );
	is( { class: 'vineyard', source_tags: 'not json' }, 'vineyard' );

} );

test( 'rows run along a field\'s longest sides, not where a tile cut it', () => {

	// A field leaning 30 degrees, long and thin.
	const a = Math.PI / 6, at = ( u, v ) => [ u * Math.cos( a ) - v * Math.sin( a ), u * Math.sin( a ) + v * Math.cos( a ) ];
	assert.equal( turnOf( [ at( 0, 0 ), at( 300, 0 ), at( 300, 60 ), at( 0, 60 ) ] ) * 2, 30 );
	assert.equal( turnOf( [ [ 0, 0 ], [ 500, 0 ], [ 500, 100 ], [ 40, 141 ] ] ), turnOf( [ [ 500, 100 ], [ 40, 141 ] ] ) );
	// (A square one, dead on the compass, has rows all the same.)
	assert.equal( turnOf( [ [ 0, 0 ], [ 200, 0 ], [ 200, 50 ], [ 0, 50 ] ] ), 0 );

} );

const ground = ( farm, turn = 7 ) => ( { columns: 41, rows: 41, spacing: 10, west: - 200, north: 200, farm: new Uint8Array( 1681 ).fill( farm ), farmTurn: new Uint8Array( 1681 ).fill( turn ), heights: new Float32Array( 1681 ) } );

test( 'boxes side by side share the rows out, none twice and none missed', () => {

	const g = ground( farmId( 'vineyard' ) );
	const whole = rowsIn( g, [ - 96, - 96, 96, 96 ] );
	const parts = [ [ - 96, - 96, 0, 0 ], [ 0, - 96, 96, 0 ], [ - 96, 0, 0, 96 ], [ 0, 0, 96, 96 ] ].flatMap( box => rowsIn( g, box ) );
	const name = list => list.map( r => `${ r.e.toFixed( 2 ) },${ r.n.toFixed( 2 ) }` ).sort();
	assert.ok( whole.length > 2000 );
	assert.deepEqual( name( parts ), name( whole ) );
	assert.equal( rowsIn( ground( 0 ), [ - 96, - 96, 96, 96 ] ).length, 0 );

} );

test( 'every kind has shapes, set out near the camera and let go of behind it', () => {

	for ( let id = 1; id < FARMS.length; id ++ ) {

		const scene = new Scene(), g = ground( id );
		const farms = createFarms( { scene, squares: () => [ { key: 'own', ground: g } ], heightIn: () => 0, clear: () => true } );
		for ( let i = 0; i < 40; i ++ ) farms.update( 0, 0 );
		assert.ok( farms.count > 0, FARMS[ id ].id );
		assert.equal( farms.at( 10, 10 ), id );
		farms.update( 5000, 5000 );
		assert.equal( farms.count, 0, FARMS[ id ].id );
		farms.dispose();
		assert.equal( scene.children.length, 0 );

	}

} );

const ask = at => cropAsk( new URLSearchParams( { at } ) );
const tileOf = ( lat, lon ) => cropSpot( lat, lon )[ 0 ];

test( 'only tiles on a government\'s own map are asked of it', () => {

	const iowa = ask( `us/${ tileOf( 42.03, - 93.62 ) }` );
	assert.match( iowa.url, /scinet\.usda\.gov.*Year/ );
	assert.match( ask( `ca/${ tileOf( 50.45, - 104 ) }` ).url, /annual_crop_inventory\/2025/ );
	for ( const at of [ `us/${ tileOf( 48.85, 2.35 ) }`, `ca/${ tileOf( 19.4, - 99.1 ) }`, 'us/12/1/1', 'us/13/9000/1', 'fr/13/1/1', '' ] ) assert.equal( ask( at ), null, at );
	assert.deepEqual( cropMaps( 48.9, - 122.4, 49.1, - 122.2 ), [ 'us', 'ca' ] );
	assert.deepEqual( cropMaps( 48.8, 2.3, 48.9, 2.4 ), [] );

} );

// A server's answer: the classes, then a bit a point for being on the map.
const picture = ( cls, on = () => true ) => {

	const all = new Uint8Array( SIDE * SIDE * 9 / 8 ).fill( cls, 0, SIDE * SIDE );
	for ( let i = 0; i < SIDE * SIDE; i ++ ) if ( on( i ) ) all[ SIDE * SIDE + ( i >> 3 ) ] |= 128 >> ( i & 7 );
	return async () => new Response( all );

};

test( 'at a map\'s edge only the tiles that are on it are asked for', async () => {

	// (A grid across the US map's western edge, 125 west.)
	const n = 41, grid = { columns: n, rows: n, latAt: r => 45.1 - r * 0.005, lonAt: c => - 125.1 + c * 0.005 }, asked = [];
	await cropMap( grid, { read: async path => ( asked.push( path ), null ) } );
	assert.ok( asked.some( p => p.includes( 'us/' ) ) );
	for ( const path of asked ) assert.ok( cropAsk( new URL( path, 'https://worlddrive.app' ).searchParams ), path );
	// (And gone round the world it's the same tiles.)
	assert.equal( cropSpot( 45, - 122 + 360 )[ 0 ], cropSpot( 45, - 122 )[ 0 ] );

} );

test( 'a tile off the map, or all nothing, is none; a broken answer is an error', async () => {

	const iowa = ask( `us/${ tileOf( 42.03, - 93.62 ) }` );
	assert.ok( await cropTile( iowa, { fetcher: picture( 1 ) } ) );
	assert.equal( await cropTile( iowa, { fetcher: picture( 1, () => false ) } ), null );
	assert.equal( await cropTile( iowa, { fetcher: picture( 0 ) } ), null );
	await assert.rejects( cropTile( iowa, { fetcher: async () => new Response( '{"error":{}}' ) } ) );
	await assert.rejects( cropTile( iowa, { fetcher: async () => new Response( '', { status: 500 } ) } ) );

} );

test( 'the maps\' class numbers come out as farms, over the border too', async () => {

	for ( const map of Object.values( CLASSES ) ) for ( const id of Object.values( map ) ) assert.ok( FARMS[ id ] );
	const grid = { columns: 11, rows: 11, latAt: r => 49.001 - r * 0.0002, lonAt: c => - 122.3 + c * 0.0002 };
	// The US says raspberries everywhere; Canada has nothing south of the border and corn north of it.
	const read = async path => cropTile( cropAsk( new URL( path, 'http://site' ).searchParams ), { fetcher: picture( path.includes( 'ca/' ) ? 147 : 55 ) } );
	const got = await cropMap( grid, { read } );
	assert.equal( got.farm[ 0 ], farmId( 'berries' ) );
	assert.match( got.credit, /USDA/ );
	assert.doesNotMatch( got.credit, /Canada,/ );
	assert.equal( await cropMap( grid, { read: async () => null } ), null );

} );

test( 'a crop map names plain fields and tilled ground, and leaves the open map\'s farms', () => {

	const corn = farmId( 'corn' ), field = farmId( 'field' ), vines = farmId( 'vineyard' ), pasture = farmId( 'pasture' );
	const farm = Uint8Array.from( [ field, vines, 0, 0, 0, 0 ] ), turn = new Uint8Array( 6 );
	const n = sow( farm, turn, Uint8Array.from( [ corn, corn, corn, corn, pasture, pasture ] ), i => [ 2, 2, 2, 0, 1, 2 ][ i ] );
	assert.deepEqual( [ ...farm ], [ corn, vines, corn, 0, 0, pasture ] );
	assert.equal( n, 3 );
	assert.equal( turn[ 2 ], 45 );

} );

// (A stand-in for the plants from Blender: one upright leaf.)
const art = () => ( { map: new Texture(), plants: [ { position: [ 0, 0, 0, 0.1, 1, 0, 0, 2.3, 0 ], color: [ 0, 1, 0, 0, 1, 0, 0, 1, 0 ], index: [ 0, 1, 2 ] } ] } );
const triangles = shape => shape.index.count / 3;

test( 'corn, wheat and what flowers are drawn from the pictures, and get plainer further off', () => {

	const kind = id => cropKind( FARMS[ farmId( id ) ] )?.kind ?? null;
	assert.deepEqual( [ 'corn', 'sugarcane', 'grain', 'canola', 'flowers', 'vineyard', 'field' ].map( kind ), [ 'corn', 'corn', 'wheat', 'flower', 'flower', null, null ] );
	assert.equal( cropKind( null ), null );
	for ( const id of [ 'corn', 'grain', 'canola' ] ) {

		const farm = FARMS[ farmId( id ) ], [ beside, near, far ] = [ 'beside', 'near', 'far' ].map( level => cropShape( cropKind( farm ), farm, level, art().plants, false ) );
		assert.ok( triangles( far ) <= 12, `${ id } far ${ triangles( far ) }` );
		assert.ok( triangles( near ) > triangles( far ) && triangles( near ) < 130, `${ id } near ${ triangles( near ) }` );
		assert.ok( triangles( beside ) > 0 );
		for ( const shape of [ beside, near, far ] ) {

			for ( const x of shape.attributes.position.array ) assert.ok( Number.isFinite( x ) );
			for ( const u of shape.attributes.uv.array ) assert.ok( u >= 0 && u <= 1 );
			shape.computeBoundingBox();
			assert.ok( shape.boundingBox.min.y >= 0 && shape.boundingBox.max.y < 3 );

		}

	}

} );

test( 'every other farm is drawn from its own pictures, plainer further off, and all of them have some', () => {

	const drawn = [ 'bale', 'stack', 'silo' ].map( name => [ name, FARMS[ farmId( 'pasture' ) ] ] );
	for ( const farm of FARMS.slice( 1 ) ) {

		if ( farm.shape === 'yard' ) continue;
		assert.ok( cropKind( farm ) ?? farmKind( farm ), farm.id );
		if ( ! cropKind( farm ) ) drawn.push( [ farm.shape, farm ] );

	}

	assert.equal( farmKind( FARMS[ farmId( 'rice' ) ], 'water' ), null );
	for ( const [ name, farm ] of drawn ) for ( const sparse of [ false, true ] ) {

		const kind = farmKind( farm, name ), levels = [ ...kind.beside ? [ 'beside' ] : [], 'near', 'far' ], shapes = levels.map( level => farmShape( kind, farm, level, sparse ) );
		const [ near, far ] = shapes.slice( - 2 ), what = `${ farm.id } ${ name }`;
		assert.ok( triangles( far ) <= ( kind.still ? 100 : 16 ) && triangles( near ) >= triangles( far ) && triangles( near ) < 260, `${ what } ${ triangles( near ) } ${ triangles( far ) }` );
		for ( const shape of shapes ) {

			for ( const x of shape.attributes.position.array ) assert.ok( Number.isFinite( x ), what );
			for ( const u of shape.attributes.uv.array ) assert.ok( u >= 0 && u <= 1, what );
			shape.computeBoundingBox();
			assert.ok( shape.boundingBox.min.y > - 0.3 && shape.boundingBox.max.y < 9, `${ what } ${ shape.boundingBox.min.y } ${ shape.boundingBox.max.y }` );

		}

	}

} );

test( 'a crop lies down where it is driven over, and only there', () => {

	const trodden = new Trodden( 64, 400 ), at = ( x, z ) => { const { x: i, y: j } = trodden.window.value; return trodden.data[ ( ( Math.floor( z * 2 ) - j ) * 64 + Math.floor( x * 2 ) - i ) * 4 + 2 ]; };
	trodden.update( 0, 0 );
	trodden.press( 0, 0, 1, 0 );
	trodden.update( 0, 0 );
	assert.equal( at( 0.2, 0.2 ), 255 );
	assert.equal( at( 0.2, 3 ), 0 );
	// (Still there once the picture has moved along with the car.)
	trodden.update( 8, 0 );
	assert.equal( at( 0.2, 0.2 ), 255 );
	// (And no more's kept than there's room for.)
	for ( let i = 0; i < 200; i ++ ) trodden.press( i * 3, 40, 1, 0 );
	assert.ok( trodden.cells.size <= 400 );
	trodden.clear();
	trodden.update( 8, 0 );
	assert.equal( at( 0.2, 0.2 ), 0 );

} );

test( 'the plants stand round a camera low in the corn, and it lies where the car went', async () => {

	const side = 41, corn = farmId( 'corn' ), scene = new Scene();
	const ground = { columns: side, rows: side, spacing: 10, west: - 200, north: 200, farm: new Uint8Array( side * side ).fill( corn ), farmTurn: new Uint8Array( side * side ), heights: new Float32Array( side * side ) };
	let warmed = 0;
	const farms = createFarms( { scene, squares: () => [ { key: 'a', ground } ], heightIn: () => 0, clear: () => true, crops: async () => art(), ready: async () => { warmed ++; } } );
	farms.update( 0, 0, { high: 2 } );
	await new Promise( r => setTimeout( r, 10 ) );
	assert.equal( warmed, 1 );
	for ( let i = 0; i < 40; i ++ ) farms.update( 0, 0, { high: 2, ride: { east: 5, north: 0, heading: 90 } } );
	const beside = () => farms.group.children.find( mesh => mesh.name === 'farm corn beside' );
	assert.ok( beside().visible && beside().count > Math.PI * BESIDE ** 2 / ( 3 * 2.4 ) * 0.8, `${ beside().count }` );
	assert.ok( beside().material.name === 'crops' );
	farms.update( 0, 0, { high: 80 } );
	assert.equal( beside().visible, false );
	farms.dispose();
	assert.equal( scene.children.length, 0 );

} );

test( 'only the pictures a place\'s farms are on are asked for, and its trees stand by themselves near the camera', async () => {

	const side = 41, scene = new Scene(), asked = [];
	const ground = { columns: side, rows: side, spacing: 10, west: - 200, north: 200, farm: new Uint8Array( side * side ).fill( farmId( 'olives' ) ), farmTurn: new Uint8Array( side * side ), heights: new Float32Array( side * side ) };
	const farms = createFarms( { scene, squares: () => [ { key: 'a', ground } ], heightIn: () => 0, clear: () => true, crops: async sheet => { asked.push( sheet ); return { ...art(), plants: [] }; } } );
	farms.update( 0, 0, { high: 2 } );
	await new Promise( r => setTimeout( r, 10 ) );
	for ( let i = 0; i < 40; i ++ ) farms.update( 0, 0, { high: 2 } );
	assert.deepEqual( asked, [ 'farm-trees' ] );
	const beside = farms.group.children.find( mesh => mesh.name === 'farm olives beside' );
	assert.ok( beside.count > 30, `${ beside.count }` );
	// (None so close that it's all there is to see.)
	for ( let k = 0; k < beside.count; k ++ ) assert.ok( Math.hypot( beside.instanceMatrix.array[ k * 16 + 12 ], beside.instanceMatrix.array[ k * 16 + 14 ] ) >= 2.6 );
	farms.dispose();
	assert.equal( scene.children.length, 0 );

} );

test( 'the ground under a standing crop knows it', () => {

	const n = 4, ground = { columns: 2, rows: 2, spacing: 10, west: - 5, north: 5, kinds: new Uint8Array( n ), farm: Uint8Array.from( [ 0, farmId( 'corn' ), farmId( 'soybeans' ), farmId( 'vineyard' ) ] ) };
	const { lay } = groundLook( ground, [ 'crop' ], [], { paving: new Float32Array( n ) } );
	assert.deepEqual( [ 0, 1, 2, 3 ].map( i => Math.round( lay[ i * 3 + 2 ] * 10 ) / 10 ), [ 0.7, 2, 1.5, 0.7 ] );

} );
