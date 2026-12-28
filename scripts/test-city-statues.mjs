// The map's statues: node scripts/test-city-statues.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { Vector3 } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { figureOf, planStatues, ROOM, STATUES } from '../src/drive-app/city/statues-plan.js';
import { shapesOf } from '../src/drive-app/city/statues.js';
import { SMASH } from '../src/drive-app/city/smash.js';

const art = ( x, y, tags, name ) => [ 1, [ [ x, y ] ], { class: 'artwork', source_tags: JSON.stringify( tags ), ...name && { names: JSON.stringify( { primary: name } ) } } ];

test( 'what the map calls it says which figure it is', () => {

	assert.equal( figureOf( { artwork_type: 'statue', name: 'Equestrian statue of Someone' }, 0.9 ), 'rider' );
	assert.equal( figureOf( { artwork_type: 'statue', name: 'Queen Someone' }, 0.9 ), 'dress' );
	assert.equal( figureOf( { artwork_type: 'statue', name: 'Saint Someone' }, 0.9 ), 'saint' );
	assert.equal( figureOf( { artwork_type: 'bust' }, 0.9 ), 'bust' );
	assert.equal( figureOf( { artwork_type: 'sculpture', name: 'Waza' }, 0.9 ), 'urn' );
	for ( const [ name, ...ones ] of [ [ 'Lew II', 'lion', 'lionlies' ], [ 'Bayerischer Löwe', 'lion', 'lionlies' ], [ 'Hirsch', 'stag' ], [ 'Koń', 'horse' ], [ 'Éléphant', 'elephant' ], [ 'Bär', 'bear' ], [ 'Aufsteigendes Pferd mit Reiter', 'rider' ], [ 'Good News Bear Man', null ], [ 'Elch', null ], [ 'Buddy Bear', null ], [ 'Amazone zu Pferde', 'rider' ] ] ) for ( const roll of [ 0.2, 0.8 ] ) assert.ok( ones.includes( figureOf( { artwork_type: 'statue', name }, roll ) ), `${ name } ${ figureOf( { artwork_type: 'statue', name }, roll ) }` );
	for ( const tags of [ { artwork_type: 'mural' }, { artwork_type: 'installation' }, {}, { artwork_type: 'statue', indoor: 'yes' }, { artwork_type: 'statue', level: '1' } ] ) assert.equal( figureOf( tags, 0.5 ), null );
	for ( let roll = 0; roll < 1; roll += 0.05 ) for ( const kind of [ 'statue', 'sculpture' ] ) for ( const name of [ '', 'Someone' ] ) assert.ok( STATUES.includes( figureOf( { artwork_type: kind, name }, roll ) ) );

} );
test( 'each stands clear of what is there and of the others, looking the way the map says', () => {

	const list = planStatues( [ art( 0, 0, { artwork_type: 'statue', direction: 'E' }, 'Someone' ), art( 0.5, 0, { artwork_type: 'statue' } ), art( 40, 0, { artwork_type: 'bust' } ), art( 900, 0, { artwork_type: 'bust' } ) ], { half: 500, free: x => x < 30, way: () => ( { far: 9, turn: 0 } ) } );
	assert.equal( list.length, 12 );
	assert.equal( list[ 3 ], 157 );
	assert.ok( Math.hypot( list[ 7 ] - list[ 1 ], list[ 8 ] - list[ 2 ] ) > 15 );

	// (Two lions at a gate are a pair.)
	const pair = planStatues( [ 0, 8, 300, 308, 600, 608 ].map( x => art( x, 0, { artwork_type: 'statue' }, 'Lion' ) ) );
	assert.equal( pair.length, 36 );
	for ( let i = 0; i < 36; i += 12 ) assert.deepEqual( [ pair[ i ], pair[ i + 4 ] ], [ pair[ i + 6 ], pair[ i + 10 ] ] );

} );
test( 'every figure has its shape, stands on the ground and can be run into', async () => {

	await MeshoptDecoder.ready;
	const file = readFileSync( new URL( '../drive/public/cities/kit/statues.glb', import.meta.url ) );
	const { scene } = await new GLTFLoader().setMeshoptDecoder( MeshoptDecoder ).parseAsync( file.buffer.slice( file.byteOffset, file.byteOffset + file.length ), '' ), shapes = shapesOf( scene );
	for ( const name of STATUES ) {

		const g = shapes[ name ];
		assert.ok( g, name );
		g.computeBoundingBox();
		const { min, max } = g.boundingBox;
		assert.ok( min.y > - 0.4 && min.y < 0, `${ name } ${ min.y }` );
		assert.ok( max.y > 1.5 && max.y < 7.5 && Math.max( max.x, - min.x, max.z, - min.z ) < ROOM[ name ] + 0.7, name );
		assert.ok( SMASH[ `statue-${ name }` ], name );
		// (Its big flat tops are lit from above.)
		const p = g.attributes.position, n = g.attributes.normal, [ a, b, c, up ] = Array.from( { length: 4 }, () => new Vector3() );
		let tops = 0;
		for ( let i = 0; i < g.index.count; i += 3 ) {

			const [ x, y, z ] = [ 0, 1, 2 ].map( j => g.index.getX( i + j ) );
			a.fromBufferAttribute( p, x ), b.fromBufferAttribute( p, y ).sub( a ), c.fromBufferAttribute( p, z ).sub( a );
			b.cross( c );
			if ( Math.abs( b.y ) > 0.1 && Math.abs( b.y ) > 0.98 * b.length() && a.y > 0.05 && up.fromBufferAttribute( n, x ).y > 0.9 ) tops ++;

		}
		assert.ok( tops > 1, `${ name } ${ tops } tops` );
		const leaf = g.attributes.leaf.array;
		assert.ok( leaf.includes( 128 ) && leaf.some( ( v, i ) => i % 4 === 3 && ! v ), `${ name }: a figure to stain and a plinth not to` );

	}

} );
