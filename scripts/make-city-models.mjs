// City Drive's street and site models: a few of the construction library's (public/library/, the
// same models World Drive Build places and the construction rides drive) thinned right down and
// packed into one small file, drive/public/cities/kit/street.glb, for models.js to put about the
// city in their thousands: parked cars and trucks, buses and shelters, people, the street's
// furniture, the port's machines and the railway's cars.
// Each comes out at its real size, its front along +z, as a node named by its short name.
//
//   node scripts/make-city-models.mjs
//
// The credits (the library's CREDITS.md has each model's) are written beside it, street.json.

import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { Document, NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, flatten, join as joinMeshes, mergeDocuments, meshopt, prune, simplify, unpartition, weld } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
import sharp from 'sharp';

// [ name, the library's id, triangles to thin it to ]
const MODELS = [
	[ 'sedan', 'car-sedan', 4000, 'Car_Paint' ],
	[ 'suv', 'suv-compact-crossover', 1800, 'Urban10_bodymat' ],
	[ 'service', 'pickup-service-body', 3500, 'UTLTRUCK90_Bodymat' ],
	[ 'tow', 'tow-truck-light-duty', 3500, '-' ],
	[ 'boxtruck', 'box-truck-16ft', 1800, '-' ],
	[ 'flatbed', 'flatbed-truck-1ton', 2000, '-' ],
	[ 'ambulance', 'ambulance-type-3', 2500, '-' ],
	[ 'bus', 'city-transit-bus', 4500, '-' ],
	[ 'schoolbus', 'school-bus', 3000, '-' ],
	[ 'shelter', 'bus-shelter', 1500 ],
	[ 'bikerack', 'bike-rack-5', 700 ],
	[ 'bikeshare', 'bike-share-dock', 2500 ],
	[ 'meter', 'parking-meter-double', 200 ],
	[ 'planter', 'planter-precast-antiram', 400 ],
	[ 'cart', 'hot-dog-cart', 1200 ],
	[ 'dumpster', 'frontload-4yd', 700 ],
	[ 'picnic', 'picnic-tables-pair', 800 ],
	[ 'transformer', 'transformer-pad-mount', 66 ],
	[ 'walker1', 'pedestrian-man-suit', 900 ],
	[ 'walker2', 'pedestrian-woman-walking', 900 ],
	[ 'walker3', 'pedestrian-woman-walking-folder', 900 ],
	[ 'walker4', 'pedestrian-mother-child', 1200 ],
	[ 'walker5', 'pedestrian-stroller', 1200 ],
	[ 'walker6', 'pedestrian-man-dog', 1200 ],
	[ 'handler', 'container-handler-empty', 5000 ],
	[ 'semi', 'semi-tractor-t800', 5000 ],
	[ 'trailer', 'dry-van-trailer-45', 1500 ],
	[ 'forklift', 'forklift-5000lb', 3000 ],
	[ 'locomotive', 'locomotive-sw1500', 7000 ],
	[ 'gondola', 'rail-gondola-coal', 3500 ],
	[ 'centerbeam', 'centerbeam-flatcar-lumber', 3500 ],
];
// The turn about the vertical that brings a model's front (as the library names it) round to +z.
const TURN = { '+z': 0, '-z': Math.PI, '+x': - Math.PI / 2, '-x': Math.PI / 2 };

const root = join( import.meta.dirname, '..' );
const library = JSON.parse( await readFile( join( root, 'public/library/library.json' ), 'utf8' ) );
await Promise.all( [ MeshoptEncoder.ready, MeshoptDecoder.ready, MeshoptSimplifier.ready ] );
const io = new NodeIO().registerExtensions( ALL_EXTENSIONS ).registerDependencies( { 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder } );
const triangles = doc => doc.getRoot().listMeshes().flatMap( mesh => mesh.listPrimitives() )
	.reduce( ( sum, prim ) => sum + ( prim.getIndices() ?? prim.getAttribute( 'POSITION' ) ).getCount() / 3, 0 );

// Each part's colour (its material's, times its picture's average) painted onto its points, and one
// plain material for the lot: a model is then one mesh, drawn in one go however many copies.
async function paint( doc, car ) {

	const plain = doc.createMaterial( 'paint' ).setRoughnessFactor( 0.75 ).setMetallicFactor( 0 );
	const average = new Map();
	const linear = v => ( v <= 0.04045 ? v / 12.92 : ( ( v + 0.055 ) / 1.055 ) ** 2.4 );
	// A car's paint (the material covering most of it that isn't glass or near black) goes pure
	// white: models.js paints white in each copy's own colour.
	let body = null;
	if ( car ) {

		const cover = new Map();
		for ( const mesh of doc.getRoot().listMeshes() ) for ( const prim of mesh.listPrimitives() ) {

			const material = prim.getMaterial();
			if ( ! material || material.getAlphaMode() === 'BLEND' ) continue;
			const f = material.getBaseColorFactor();
			if ( ! material.getBaseColorTexture() && Math.max( f[ 0 ], f[ 1 ], f[ 2 ] ) < 0.03 ) continue;
			const p = prim.getAttribute( 'POSITION' ), index = prim.getIndices();
			let area = 0;
			const a = [], b = [], c = [];
			for ( let t = 0; t < ( index ? index.getCount() : p.getCount() ) / 3; t ++ ) {

				const at = k => ( index ? index.getScalar( t * 3 + k ) : t * 3 + k );
				p.getElement( at( 0 ), a ); p.getElement( at( 1 ), b ); p.getElement( at( 2 ), c );
				const u = [ b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ], b[ 2 ] - a[ 2 ] ], v = [ c[ 0 ] - a[ 0 ], c[ 1 ] - a[ 1 ], c[ 2 ] - a[ 2 ] ];
				area += Math.hypot( u[ 1 ] * v[ 2 ] - u[ 2 ] * v[ 1 ], u[ 2 ] * v[ 0 ] - u[ 0 ] * v[ 2 ], u[ 0 ] * v[ 1 ] - u[ 1 ] * v[ 0 ] );

			}

			cover.set( material, ( cover.get( material ) ?? 0 ) + area );

		}

		if ( process.env.LIST ) console.log( [ ...cover ].sort( ( x, y ) => y[ 1 ] - x[ 1 ] ).slice( 0, 9 ).map( ( [ m, v ] ) => `    ${ m.getName() } ${ v.toFixed( 1 ) } ${ m.getBaseColorFactor().map( c => c.toFixed( 2 ) ).join( ' ' ) } ${ m.getBaseColorTexture() ? 'tex' : '' }` ).join( '\n' ) );
		body = new Set( [ ...cover.keys() ].filter( m => m.getName().startsWith( car ) ) );

	}

	for ( const mesh of doc.getRoot().listMeshes() ) for ( const prim of mesh.listPrimitives() ) {

		const material = prim.getMaterial();
		let colour = material ? material.getBaseColorFactor().slice( 0, 3 ) : [ 0.6, 0.6, 0.6 ];
		const texture = material?.getBaseColorTexture();
		let pixels = null;
		if ( texture?.getImage() ) {

			if ( ! average.has( texture ) ) average.set( texture, ( await sharp( Buffer.from( texture.getImage() ) ).removeAlpha().resize( 128, 128, { fit: 'fill' } ).raw().toBuffer( { resolveWithObject: true } ) ).data );
			pixels = average.get( texture );

		}

		// Glass: dark.
		const glass = !! material && ( material.getAlphaMode() === 'BLEND' && material.getBaseColorFactor()[ 3 ] < 0.85 || !! material.getExtension( 'KHR_materials_transmission' ) || /glass|window/i.test( material.getName() ) );
		if ( glass ) colour = [ 0.03, 0.045, 0.06 ];
		if ( body?.has( material ) ) colour = [ 1, 1, 1 ];
		else colour = colour.map( v => Math.min( v, 0.9 ) );
		const count = prim.getAttribute( 'POSITION' ).getCount();
		const colours = new Float32Array( count * 3 );
		const uv = prim.getAttribute( 'TEXCOORD_0' ), st = [];
		const fixed = ( body?.has( material ) || ! pixels || ! uv || glass );
		for ( let i = 0; i < count; i ++ ) {

			if ( fixed ) {

				colours.set( colour, i * 3 );
				continue;

			}

			// (Its picture's colour at this point.)
			uv.getElement( i, st );
			const x = Math.floor( ( ( st[ 0 ] % 1 ) + 1 ) % 1 * 128 ), y = Math.floor( ( ( st[ 1 ] % 1 ) + 1 ) % 1 * 128 ), at = ( y * 128 + x ) * 3;
			for ( let k = 0; k < 3; k ++ ) colours[ i * 3 + k ] = Math.min( 0.9, colour[ k ] * linear( pixels[ at + k ] / 255 ) );

		}

		for ( const name of prim.listSemantics() ) if ( name !== 'POSITION' && name !== 'NORMAL' ) prim.setAttribute( name, null );
		prim.setAttribute( 'COLOR_0', doc.createAccessor().setType( 'VEC3' ).setArray( colours ).setBuffer( doc.getRoot().listBuffers()[ 0 ] ) );
		prim.setMaterial( plain );

	}

}

const out = new Document();
out.createBuffer();
const scene = out.createScene( 'street' );
const credits = [];
for ( const [ name, id, budget, car ] of MODELS ) {

	const item = library.find( entry => entry.id === id );
	if ( ! item ) throw new Error( `${ id } isn't in the library` );
	const doc = await io.read( join( root, 'public/library', item.file ) );
	const before = triangles( doc );
	await doc.transform( dedup(), flatten() );
	// A car's insides and underside aren't seen from the street: left out, so the triangles it
	// keeps go to its body.
	if ( typeof car === 'string' ) {

		for ( const mesh of doc.getRoot().listMeshes() ) for ( const prim of mesh.listPrimitives() ) {

			if ( /interior|engine|suspension|seat|steering|staring|bottom|brake|dashboard|carpet|pedal|exhaust|chassis|under/i.test( prim.getMaterial()?.getName() ?? '' ) ) prim.dispose();

		}

		await doc.transform( prune() );

	}

	await paint( doc, typeof car === 'string' ? car : null );
	const steps = [ joinMeshes(), weld() ];
	if ( before > budget ) steps.push( simplify( { simplifier: MeshoptSimplifier, ratio: budget / before, error: 0.02, lockBorder: false } ) );
	steps.push( prune() );
	await doc.transform( ...steps );
	// What won't thin that far (a model of many loose parts): thinned again, not minding its seams.
	if ( triangles( doc ) > budget * 1.6 ) await doc.transform( weld( { overwrite: true } ), simplify( { simplifier: MeshoptSimplifier, ratio: budget / triangles( doc ), error: 0.4, lockBorder: false } ), prune() );
	const after = triangles( doc );
	// Everything it has under one node, at its real size, front to +z.
	const from = doc.getRoot().listScenes()[ 0 ];
	const holder = doc.createNode( name ).setScale( [ item.scale ?? 1, item.scale ?? 1, item.scale ?? 1 ] ).setRotation( [ 0, Math.sin( TURN[ item.front ?? '-z' ] / 2 ), 0, Math.cos( TURN[ item.front ?? '-z' ] / 2 ) ] );
	for ( const child of from.listChildren() ) {

		from.removeChild( child );
		holder.addChild( child );

	}

	from.addChild( holder );
	const map = mergeDocuments( out, doc );
	scene.addChild( map.get( holder ) );
	for ( const extra of out.getRoot().listScenes() ) if ( extra !== scene ) extra.dispose();
	credits.push( { name, id, title: item.name, own: ! item.source, author: item.source?.author, url: item.source?.url, license: item.source?.license } );
	console.log( `${ name }: ${ before } -> ${ after } triangles, ${ doc.getRoot().listMaterials().length } materials` );

}

await out.transform( unpartition(), dedup(), prune(), meshopt( { encoder: MeshoptEncoder, level: 'medium' } ) );
const bytes = await io.writeBinary( out );
await writeFile( join( root, 'drive/public/cities/kit/street.glb' ), bytes );
await writeFile( join( root, 'drive/public/cities/kit/street.json' ), JSON.stringify( credits ) );
console.log( `street.glb: ${ Math.round( bytes.length / 1024 ) } KB, ${ triangles( out ) } triangles` );
