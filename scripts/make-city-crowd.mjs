// City Drive's people, packed from what scripts/blender/crowd.py makes of Microsoft's Rocketbox avatars (MIT):
//
//   git clone --depth 1 https://github.com/microsoft/microsoft-rocketbox <rocketbox>
//   ~/bl/bin/python scripts/blender/crowd.py <rocketbox> <made>
//   node scripts/make-city-crowd.mjs <made>
//
// Writes drive/public/cities/kit/people.glb (two dozen people, each close up and far off) and people-small.glb
// (a phone's: the first dozen, lighter). In each: a mesh `<kind>-near` and `<kind>-far` a person, their bones and the
// moves as plain numbers in the scene's extras (crowd.js works the poses out from them).
import { readFile, stat } from 'node:fs/promises';
import { join } from 'node:path';
import { Document, NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { meshopt } from '@gltf-transform/functions';
import { MeshoptEncoder } from 'meshoptimizer';
import sharp from 'sharp';

const [ made ] = process.argv.slice( 2 ), kit = new URL( '../drive/public/cities/kit/', import.meta.url ).pathname;
const told = JSON.parse( await readFile( join( made, 'crowd.json' ), 'utf8' ) ), blob = await readFile( join( made, 'crowd.bin' ) );
const KINDS = { float32: Float32Array, uint8: Uint8Array, uint32: Uint32Array };
const read = ( [ at, size, kind ] ) => new KINDS[ kind ]( blob.buffer.slice( blob.byteOffset + at, blob.byteOffset + at + size * KINDS[ kind ].BYTES_PER_ELEMENT ) );
// Blender's up (z) to the game's (y): x stays, and they face +z.
const turned = a => { for ( let i = 0; i < a.length; i += 3 ) { const y = a[ i + 1 ]; a[ i + 1 ] = a[ i + 2 ]; a[ i + 2 ] = - y; } return a; };
await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions( ALL_EXTENSIONS ).registerDependencies( { 'meshopt.encoder': MeshoptEncoder } );

async function pack( name, { people: count, levels, size, quality } ) {

	const doc = new Document(), buffer = doc.createBuffer(), scene = doc.createScene( 'crowd' ), people = told.people.slice( 0, count );
	const [ cellW, cellH ] = told.cell, across = told.sheet[ 0 ] / cellW, rows = Math.ceil( people.length / across ), w = across * cellW, h = rows * cellH;
	const image = await sharp( join( made, 'crowd.png' ) ).extract( { left: 0, top: 0, width: w, height: h } ).resize( Math.round( w * size ), Math.round( h * size ) ).webp( { quality, alphaQuality: 90, exact: true, effort: 6 } ).toBuffer();
	const material = doc.createMaterial( 'people' ).setBaseColorTexture( doc.createTexture( 'people' ).setMimeType( 'image/webp' ).setImage( image ) ).setAlphaMode( 'MASK' ).setAlphaCutoff( 0.3 ).setDoubleSided( true );
	const accessor = ( type, array, normalized = false ) => doc.createAccessor().setBuffer( buffer ).setType( type ).setArray( array ).setNormalized( normalized );
	people.forEach( ( person, kind ) => Object.entries( levels ).forEach( ( [ as, level ] ) => {

		const from = person.levels[ level ], uv = read( from.uv ), weights = read( from.w ), index = read( from.i ), n = uv.length / 2, share = new Uint8Array( n * 4 );
		for ( let i = 0; i < n; i ++ ) {

			uv[ i * 2 ] = ( uv[ i * 2 ] + kind % across * cellW ) / w;
			uv[ i * 2 + 1 ] = ( uv[ i * 2 + 1 ] + Math.floor( kind / across ) * cellH ) / h;
			let rest = 255;
			for ( let k = 3; k > 0; k -- ) rest -= share[ i * 4 + k ] = Math.round( weights[ i * 4 + k ] * 255 );
			share[ i * 4 ] = rest;

		}

		const prim = doc.createPrimitive().setMaterial( material ).setIndices( accessor( 'SCALAR', new Uint16Array( index ) ) )
			.setAttribute( 'POSITION', accessor( 'VEC3', turned( read( from.p ) ) ) ).setAttribute( 'NORMAL', accessor( 'VEC3', turned( read( from.n ) ) ) )
			.setAttribute( 'TEXCOORD_0', accessor( 'VEC2', uv ) ).setAttribute( 'JOINTS_0', accessor( 'VEC4', read( from.j ) ) ).setAttribute( 'WEIGHTS_0', accessor( 'VEC4', share, true ) );
		scene.addChild( doc.createNode( `${ kind }-${ as }` ).setMesh( doc.createMesh( `${ kind }-${ as }` ).addPrimitive( prim ) ) );

	} ) );

	// The moves: every row of turns one after another, and where the hips are in each.
	const turns = [], hips = [], moves = {};
	let row = 0;
	for ( const [ sex, list ] of Object.entries( told.moves ) ) for ( const [ move, { q, p, goes, takes } ] of Object.entries( list ) ) {

		const places = read( p ), frames = places.length / 3;
		turns.push( ...read( q ) );
		hips.push( ...places );
		( moves[ sex ] ??= {} )[ move ] = { row, frames, goes: + goes.toFixed( 4 ), takes: + takes.toFixed( 3 ) };
		row += frames;

	}

	scene.setExtras( {
		rows, bones: told.bones, ups: told.ups, moves, turns: packedNumbers( turns, 32767 ), hips: packedNumbers( hips, 16384 ),
		people: people.map( person => ( { sex: person.sex, leg: + person.leg.toFixed( 4 ), high: + person.high.toFixed( 3 ), top: + person.top.toFixed( 4 ), local: [ ...read( person.local ) ].map( x => + x.toFixed( 4 ) ), back: [ ...read( person.back ) ].map( x => + x.toFixed( 5 ) ) } ) ),
	} );
	await doc.transform( meshopt( { encoder: MeshoptEncoder, level: 'medium', quantizePosition: 12, quantizeNormal: 8, quantizeTexcoord: 13, quantizationVolume: 'scene' } ) );
	await io.write( join( kit, name ), doc );
	console.log( name, Math.round( ( await stat( join( kit, name ) ) ).size / 1024 ), 'KB, its picture', Math.round( image.length / 1024 ), 'KB', Math.round( w * size ), 'x', Math.round( h * size ), row, 'rows a pair' );

}

// As 16-bit whole numbers, in text.
function packedNumbers( list, by ) { return Buffer.from( Int16Array.from( list, x => Math.round( Math.max( - 32767, Math.min( 32767, x * by ) ) ) ).buffer ).toString( 'base64' ); }

await pack( 'people.glb', { people: 24, levels: { near: 'near', far: 'far' }, size: 1, quality: 82 } );
await pack( 'people-small.glb', { people: 12, levels: { near: 'mid', far: 'far' }, size: 0.5, quality: 72 } );
