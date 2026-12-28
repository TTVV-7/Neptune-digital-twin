// The map's old windmills: node scripts/test-city-windmills.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { Box3, Vector3 } from 'three';
import { shapesOf } from '../src/drive-app/city/statues.js';
import { KINDS, millOf, MILLS, millsRecord, outlineOf } from '../src/drive-app/city/windmills-plan.js';

const round = ( r, n = 8, x = 30, y = - 20 ) => Array.from( { length: n + 1 }, ( _, i ) => [ x + Math.cos( i % n / n * Math.PI * 2 ) * r, y + Math.sin( i % n / n * Math.PI * 2 ) * r ] );
const box = ( w, d, x = 0, y = 0 ) => [ [ x, y ], [ x + w, y ], [ x + w, y + d ], [ x, y + d ], [ x, y ] ];
const DUTCH = { lat: 51.88, lon: 4.64 }, SPAIN = { lat: 39.455, lon: - 3.608 }, CHORA = { lat: 37.4445, lon: 25.3256 }, BRUGES = { lat: 51.219, lon: 3.234 }, ENGLAND = { lat: 51.45, lon: - 0.124 }, BERLIN = { lat: 52.495, lon: 13.376 }, ZAAN = { lat: 52.475, lon: 4.817 };
const kind = ( name, ring, where, more = {} ) => millOf( ring, { '@name': name, ...more }, where )?.kind ?? null;

test( 'an outline knows its middle, its size and how round it is, wherever on the map it is', () => {

	const o = outlineOf( round( 5, 8, 4000, - 3000 ) );
	assert.ok( Math.hypot( o.x - 4000, o.y + 3000 ) < 1e-6 && o.corners === 8 && o.fill > 0.88 && o.fill < 0.92 );
	assert.ok( Math.abs( outlineOf( box( 6, 4 ) ).area - 24 ) < 1e-9 );

} );

test( 'each land has its own kind', () => {

	assert.equal( kind( 'Nederwaard Molen No.5', round( 5 ), DUTCH ), 'brick' );
	assert.equal( kind( 'Overwaard Molen No.5', round( 5 ), DUTCH ), 'polder' );
	assert.equal( millOf( round( 8 ), { '@name': 'Noletmolen' }, { ...DUTCH, high: 42 } ).kind, 'stage' );
	assert.equal( kind( 'Molino Infanto', round( 3.2 ), SPAIN, { subtype: 'entertainment' } ), 'mancha' );
	assert.equal( kind( "Boni's Windmill", round( 3 ), CHORA, { subtype: 'entertainment' } ), 'greek' );
	assert.equal( kind( 'The Brixton Windmill', round( 3.1 ), ENGLAND, { subtype: 'entertainment' } ), 'tower' );
	assert.equal( kind( 'Sint Janshuismolen', box( 5, 5.5 ), BRUGES, { subtype: 'entertainment' } ), 'post' );
	assert.equal( kind( 'Koeleweimolen', round( 3.9 ), BRUGES ), 'post' );
	assert.equal( kind( 'Bohnsdorfer Bockwindmühle', box( 7, 8 ), BERLIN ), 'post' );
	assert.equal( kind( 'Holländermühle Foline', round( 6.4 ), BERLIN ), 'stage' );

} );

test( 'the white rows with no name to them are mills, but only there and only the round ones', () => {

	assert.equal( kind( '', round( 3.1 ), CHORA ), 'greek' );
	assert.equal( kind( 'Sancho', round( 3.1 ), SPAIN ), 'mancha' );
	assert.equal( kind( '', box( 6, 5 ), CHORA ), null );
	assert.equal( kind( '', round( 3.1 ), ENGLAND ), null );
	assert.equal( kind( '', round( 3.1 ), CHORA, { subtype: 'residential', class: 'house' } ), null );

} );

test( 'the Zaan\'s stand on their workshops, which stay', () => {

	const mill = millOf( box( 20, 16 ), { '@name': 'De Kat' }, ZAAN );
	assert.ok( mill.kind === 'zaan' && mill.keeps );
	assert.equal( kind( 'De Kat', box( 20, 16 ), DUTCH ), null );

} );

test( 'what\'s only called after one is left alone, and so are watermills', () => {

	for ( const name of [ 'The Windmill Tearoom', 'Ye Olde Windmill Public House', 'Watermolen', 'Moulin à eau', 'Wassermühle', 'Sawmill', 'Mill House', 'Hotel Windmühle', 'Millénaire 1', 'Tate Modern' ] ) for ( const ring of [ round( 5 ), box( 9, 8 ) ] ) assert.equal( kind( name, ring, name.startsWith( 'W' ) ? BERLIN : ENGLAND ), null, name );
	assert.equal( kind( 'De Windmolen', box( 6, 10 ), BRUGES, { subtype: 'residential', class: 'house' } ), null );

} );

test( 'the record is six whole numbers a mill', () => {

	const list = millsRecord( [ millOf( round( 5 ), { '@name': 'Overwaard Molen No.1' }, DUTCH ), millOf( round( 3 ), {}, CHORA ) ] );
	assert.ok( list.length === 12 && list.every( Number.isInteger ) && KINDS[ list[ 0 ] ] === 'polder' && KINDS[ list[ 6 ] ] === 'greek' );

} );

test( 'every kind has its model, standing on the ground, and sails that go round their hub', async () => {

	const file = readFileSync( new URL( '../drive/public/cities/kit/windmills.glb', import.meta.url ) );
	assert.ok( file.length < 330000 );
	const { scene } = await new GLTFLoader().setMeshoptDecoder( MeshoptDecoder ).parseAsync( file.buffer.slice( file.byteOffset, file.byteOffset + file.length ), '' ), shapes = shapesOf( scene );
	for ( const [ name, { r, hub, solid, sails: [ whose, front, wide ] } ] of Object.entries( MILLS ) ) {

		const size = new Box3().setFromBufferAttribute( shapes[ name ].attributes.position ), sails = new Box3().setFromBufferAttribute( shapes[ `sails-${ whose }` ].attributes.position ), mid = sails.getCenter( new Vector3() ), reach = sails.max.y * wide;
		assert.ok( size.min.y < - 0.5 && size.max.y > hub && size.max.x > r * 0.8, name );
		assert.ok( Math.abs( mid.x ) < 0.6 && Math.abs( mid.y ) < 0.6, `${ whose } isn't round its hub` );
		assert.ok( hub - reach > 0.3, `${ name }'s sails are in the ground` );
		assert.ok( front > 3, name );
		// (What's hidden in it stays hidden: at the column's head the wall's further out.)
		const p = shapes[ name ].attributes.position, wall = []; for ( let i = 0; i < p.count; i ++ ) if ( p.getY( i ) > solid[ 1 ] - 0.2 && p.getY( i ) < solid[ 1 ] + 2.5 ) wall.push( Math.hypot( p.getX( i ), p.getZ( i ) ) );
		assert.ok( name === 'zaan' || Math.max( ...wall ) > solid[ 0 ], `${ name }'s column shows` );

	}

} );
