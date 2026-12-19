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
import { dedup, flatten, join as joinMeshes, mergeDocuments, meshopt, palette, prune, simplify, textureCompress, unpartition, weld } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
import sharp from 'sharp';

// [ name, the library's id, triangles to thin it to, a car's paint material ('-': a vehicle in its
// own colours), triangles for the close-up model (street-near.glb), its pictures' size there ]
const MODELS = [
	[ 'sedan', 'car-sedan', 5000, 'Car_Paint', 16000 ],
	[ 'suv', 'suv-compact-crossover', 3500, 'Urban10_bodymat', 13696 ],
	[ 'service', 'pickup-service-body', 4000, 'UTLTRUCK90_Bodymat', 14000 ],
	[ 'tow', 'tow-truck-light-duty', 4000, '-', 14000 ],
	[ 'boxtruck', 'box-truck-16ft', 3500, '-', 14000 ],
	[ 'flatbed', 'flatbed-truck-1ton', 3000, '-', 12000 ],
	[ 'ambulance', 'ambulance-type-3', 3000, '-', 5394, 512 ],
	[ 'stepvan', 'step-van', 4000, '-', 14000 ],
	[ 'mixer', 'concrete-mixer-truck', 5000, '-', 16000 ],
	[ 'grabtruck', 'grab-truck-8x4', 5000, '-', 6573 ],
	[ 'motorcycle', 'motorcycle-standard', 2500, '-', 10000 ],
	[ 'bus', 'city-transit-bus', 9000, '-', 26000, 512 ],
	[ 'shelter', 'bus-shelter', 1500, null, 8000 ],
	[ 'bikerack', 'bike-rack-5', 700, null, 4000 ],
	[ 'bikeshare', 'bike-share-dock', 2500, null, 10000 ],
	[ 'scooters', 'e-scooter-parking-bay', 1200, null, 5634 ],
	[ 'meter', 'parking-meter-double', 200, null, 2654 ],
	[ 'planter', 'planter-precast-antiram', 400, null, 1588 ],
	[ 'cart', 'hot-dog-cart', 1200, null, 5978, 512 ],
	[ 'dumpster', 'frontload-4yd', 700, null, 5000 ],
	[ 'picnic', 'picnic-tables-pair', 800, null, 1924 ],
	[ 'transformer', 'transformer-pad-mount', 66, null, 66 ],
	[ 'walker1', 'pedestrian-man-suit', 1400, null, 8000, 512 ],
	[ 'walker2', 'pedestrian-woman-walking', 1400, null, 8000, 512 ],
	[ 'walker3', 'pedestrian-woman-walking-folder', 1400, null, 8000, 512 ],
	[ 'walker4', 'pedestrian-mother-child', 1800, null, 9000, 512 ],
	[ 'walker5', 'pedestrian-stroller', 1800, null, 9000, 512 ],
	[ 'walker6', 'pedestrian-man-dog', 1800, null, 9000, 512 ],
	[ 'handler', 'container-handler-empty', 5000, null, 14000 ],
	[ 'semi', 'semi-tractor-w900', 6000, '-', 16000 ],
	[ 'trailer', 'dry-van-trailer-45', 1500, null, 3868 ],
	[ 'forklift', 'forklift-5000lb', 3000, null, 10000 ],
	[ 'locomotive', 'locomotive-sw1500', 7000, null, 24000, 512 ],
	[ 'gondola', 'rail-gondola-coal', 3500, null, 12000 ],
	[ 'centerbeam', 'centerbeam-flatcar-lumber', 3500, null, 12000 ],
	// Building sites and road works.
	[ 'towercrane', 'tower-crane-luffing', 6000, null, 12199 ],
	[ 'excavator', 'excavator-short-tail-22t', 7000, null, 16000 ],
	[ 'roller', 'roller-smooth-drum', 4000, null, 14000 ],
	[ 'crawler', 'crane-crawler', 6000, null, 16000 ],
	[ 'miniex', 'mini-excavator-cad', 3000, null, 10000 ],
	[ 'loader', 'wheel-loader-3yd', 8000, null, 16000 ],
	[ 'skidsteer', 'skid-steer-loader-cad', 2500, null, 9000 ],
	[ 'telehandler', 'telehandler-10k-stowed', 3500, null, 11756 ],
	[ 'scissor', 'scissor-lift-26ft-raised', 3000, null, 10000 ],
	[ 'boomlift', 'boom-lift-45ft-raised', 3000, null, 8033 ],
	[ 'pump', 'concrete-boom-pump-deployed', 3500, null, 8568 ],
	[ 'cabins', 'cabin-stack-2-storey', 2500, null, 9000 ],
	[ 'potty', 'porta-potty', 400, null, 2137 ],
	[ 'barrier', 'jersey-barrier-cad', 200, null, 2000 ],
	[ 'frame', 'concrete-frame-under-construction', 6000, null, 10819 ],
	[ 'gravel', 'gravel-pile', 600, null, 4000 ],
	[ 'sand', 'sand-pile-small', 500, null, 2506 ],
	[ 'bricks', 'pallet-bricks', 400, null, 1538 ],
	[ 'plywood', 'pallet-plywood', 200, null, 724 ],
	[ 'lumber', 'lumber-units-2x6', 200, null, 464 ],
	[ 'pipes', 'rcp-pipe-stack-24in', 1500, null, 8000 ],
	[ 'rolloff', 'rolloff-20-detailed', 800, null, 4020 ],
	[ 'box20', 'container-20-iso', 600, null, 4000 ],
	[ 'lighttower', 'light-tower-led', 1500, null, 8000 ],
	[ 'worker1', 'worker-vest-drawings', 1400, null, 8000, 512 ],
	[ 'worker2', 'worker-pointing', 1400, null, 8000, 512 ],
	[ 'worker3', 'worker-walking-clipboard', 1400, null, 8000, 512 ],
	[ 'worker4', 'worker-orange-vest-belt', 1400, null, 8000, 512 ],
	[ 'cone', 'traffic-cone', 120, null, 700 ],
	[ 'drum', 'traffic-drum', 200, null, 1380 ],
	[ 'barricade', 'barricade-type-2-light', 300, null, 3192 ],
	[ 'worksign', 'sign-work-zone-stand', 300, null, 2298 ],
];
if ( process.env.TRY ) MODELS.splice( 0, MODELS.length, ...process.env.TRY.split( ',' ).map( id => [ id, id, 5000, null, 16000 ] ) );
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

// The close-up model: the same, thinned far less and keeping its own materials and (small)
// pictures. A car's paint is one material, 'BODY', white, for models.js to colour.
const INSIDE = /interior|engine|suspension|seat|steering|staring|bottom|brake|dashboard|carpet|pedal|exhaust|chassis|under/i;
async function closeUp( item, name, budget, car, size = 256 ) {

	const doc = await io.read( join( root, 'public/library', item.file ) );
	const before = triangles( doc );
	await doc.transform( dedup(), flatten() );
	if ( typeof car === 'string' ) for ( const mesh of doc.getRoot().listMeshes() ) for ( const prim of mesh.listPrimitives() ) if ( INSIDE.test( prim.getMaterial()?.getName() ?? '' ) ) prim.dispose();
	for ( const material of doc.getRoot().listMaterials() ) {

		const glass = material.getAlphaMode() === 'BLEND' && material.getBaseColorFactor()[ 3 ] < 0.85 || !! material.getExtension( 'KHR_materials_transmission' ) || /glass|window/i.test( material.getName() );
		for ( const extension of material.listExtensions() ) material.setExtension( extension.extensionName, null );
		material.setNormalTexture( null ).setOcclusionTexture( null ).setMetallicRoughnessTexture( null ).setEmissiveTexture( null ).setEmissiveFactor( [ 0, 0, 0 ] );
		material.setMetallicFactor( Math.min( 0.25, material.getMetallicFactor() ) ).setRoughnessFactor( Math.max( 0.35, material.getRoughnessFactor() ) );
		if ( glass ) material.setBaseColorTexture( null ).setBaseColorFactor( [ 0.035, 0.05, 0.065, 1 ] ).setRoughnessFactor( 0.12 ).setAlphaMode( 'OPAQUE' ).setName( 'GLASS' );
		else if ( typeof car === 'string' && car !== '-' && material.getName().startsWith( car ) ) material.setBaseColorTexture( null ).setBaseColorFactor( [ 1, 1, 1, 1 ] ).setRoughnessFactor( 0.35 ).setAlphaMode( 'OPAQUE' ).setName( 'BODY' );
		else if ( material.getAlphaMode() === 'BLEND' ) material.setAlphaMode( material.getBaseColorTexture() ? 'MASK' : 'OPAQUE' ).setAlphaCutoff( 0.5 );

	}

	await doc.transform( prune(), dedup(), textureCompress( { encoder: sharp, targetFormat: 'webp', resize: [ size, size ], quality: 78 } ) );
	const steps = [ joinMeshes(), weld() ];
	if ( before > budget ) steps.push( simplify( { simplifier: MeshoptSimplifier, ratio: budget / before, error: 0.004, lockBorder: false } ) );
	steps.push( prune() );
	await doc.transform( ...steps );
	if ( triangles( doc ) > budget * 1.5 ) await doc.transform( simplify( { simplifier: MeshoptSimplifier, ratio: budget / triangles( doc ), error: 0.03, lockBorder: false } ), prune() );
	return doc;

}

// A model's all under one node named for it, at its real size, front to +z, added to a file.
function place( doc, item, name, into, scene ) {

	const from = doc.getRoot().listScenes()[ 0 ];
	const holder = doc.createNode( name ).setScale( [ item.scale ?? 1, item.scale ?? 1, item.scale ?? 1 ] ).setRotation( [ 0, Math.sin( TURN[ item.front ?? '-z' ] / 2 ), 0, Math.cos( TURN[ item.front ?? '-z' ] / 2 ) ] );
	for ( const child of from.listChildren() ) {

		from.removeChild( child );
		holder.addChild( child );

	}

	from.addChild( holder );
	const map = mergeDocuments( into, doc );
	scene.addChild( map.get( holder ) );
	for ( const extra of into.getRoot().listScenes() ) if ( extra !== scene ) extra.dispose();

}

const near = new Document();
near.createBuffer();
const nearScene = near.createScene( 'street-near' );
const out = new Document();
out.createBuffer();
const scene = out.createScene( 'street' );
const credits = [];
for ( const [ name, id, budget, car, close, size ] of MODELS ) {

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
	place( doc, item, name, out, scene );
	const detailed = await closeUp( item, name, close, car, size );
	const closeAfter = triangles( detailed ), parts = detailed.getRoot().listMaterials().length;
	place( detailed, item, name, near, nearScene );
	credits.push( { name, id, title: item.name, own: ! item.source, author: item.source?.author, url: item.source?.url, license: item.source?.license } );
	console.log( `${ name }: ${ before } -> ${ after } triangles; close up ${ closeAfter }, ${ parts } materials` );

}

if ( process.env.TRY ) process.exit( 0 );
await out.transform( unpartition(), dedup(), prune(), meshopt( { encoder: MeshoptEncoder, level: 'medium' } ) );
const bytes = await io.writeBinary( out );
await writeFile( join( root, 'drive/public/cities/kit/street.glb' ), bytes );
// (Keeping make-city-trees.mjs's trees' credits, marked tree.)
const trees = JSON.parse( await readFile( join( root, 'drive/public/cities/kit/street.json' ), 'utf8' ).catch( () => '[]' ) ).filter( c => c.tree );
await writeFile( join( root, 'drive/public/cities/kit/street.json' ), JSON.stringify( [ ...credits, ...trees ] ) );
console.log( `street.glb: ${ Math.round( bytes.length / 1024 ) } KB, ${ triangles( out ) } triangles` );
await near.transform( unpartition(), dedup(), prune(), meshopt( { encoder: MeshoptEncoder, level: 'medium' } ) );
const nearBytes = await io.writeBinary( near );
await writeFile( join( root, 'drive/public/cities/kit/street-near.glb' ), nearBytes );
console.log( `street-near.glb: ${ Math.round( nearBytes.length / 1024 ) } KB, ${ triangles( near ) } triangles, ${ near.getRoot().listMaterials().length } materials, ${ near.getRoot().listTextures().length } pictures` );
