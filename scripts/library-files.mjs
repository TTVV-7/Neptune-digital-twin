// What scripts that write to the asset library (public/library) share: how a model is compressed,
// and how CREDITS.md is written from library.json. add-asset.mjs and touchup.mjs use these, so a
// model touched up in Blender is compressed exactly as a downloaded one is.

import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, meshopt, metalRough, prune, simplify, textureCompress, weld } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
import sharp from 'sharp';

export async function libraryIO() {

	await MeshoptEncoder.ready;
	await MeshoptDecoder.ready;
	await MeshoptSimplifier.ready;
	return new NodeIO()
		.registerExtensions( ALL_EXTENSIONS )
		.registerDependencies( { 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder } );

}

// Meshopt geometry and WebP textures no bigger than maxTexture. Older spec/gloss materials are
// converted, since three.js no longer reads them. simplifyRatio keeps that fraction of the triangles.
// quantize passes meshopt's quantize options (a model shaded smooth over bevels wants finer
// normals than the 8 bits it otherwise gets: { quantizeNormal: 12 }).
export async function compress( doc, { maxTexture = 1024, simplifyRatio = null, quantize = {} } = {} ) {

	const usesSpecGloss = doc.getRoot().listExtensionsUsed().some( e => e.extensionName === 'KHR_materials_pbrSpecularGlossiness' );
	await doc.transform(
		...( usesSpecGloss ? [ metalRough() ] : [] ),
		dedup(),
		prune(),
		weld(),
		...( simplifyRatio ? [ simplify( { simplifier: MeshoptSimplifier, ratio: simplifyRatio, error: 0.002 } ) ] : [] ),
		textureCompress( { encoder: sharp, targetFormat: 'webp', resize: [ maxTexture, maxTexture ] } ),
		meshopt( { encoder: MeshoptEncoder, level: 'medium', ...quantize } ),
	);
	return doc;

}

export function countTriangles( doc ) {

	return doc.getRoot().listMeshes().reduce( ( sum, mesh ) => sum + mesh.listPrimitives().reduce( ( s, p ) => {

		const count = p.getIndices()?.getCount() ?? p.getAttribute( 'POSITION' )?.getCount() ?? 0;
		return s + Math.round( count / 3 );

	}, 0 ), 0 );

}

// Sorted as the library lists them: by category, then name.
export function sortCatalog( list ) {

	return list.sort( ( a, b ) => a.category.localeCompare( b.category ) || a.name.localeCompare( b.name ) );

}

export function credits( list, before = '' ) {

	// Our own models (add-own-asset.mjs, touchup.mjs) have no source and need no credit. Each credit
	// ends with what was changed in the model (source.changes), compressing and rescaling if nothing more.
	const lines = list.filter( item => item.source ).map( item => `- **${ item.name }** (\`${ item.file }\`): "[${ item.source.title }](${ item.source.url })" by ` +
		`${ item.source.authorUrl ? `[${ item.source.author }](${ item.source.authorUrl })` : item.source.author } on ${ item.source.site }, ` +
		`licensed [${ item.source.license }](${ item.source.licenseUrl }).${ item.source.extraCredit ? ` ${ item.source.extraCredit }.` : '' } ${ item.source.changes ?? 'Compressed and rescaled for this project' }.` );
	// The file's opening, up to its list, is kept as it is: notes written into it by hand stay.
	const start = before.search( /^- \*\*/m );
	const head = start > 0 ? before.slice( 0, start ) : '# Asset library credits\n\nThese models come from Sketchfab and Poly Haven under the licences listed. ' +
		'Keep this file with them. Items generated in code (src/procedural.js) and our own models (marked `own` in library.json) are part of this project.\n\n';
	return `${ head }${ lines.join( '\n' ) }\n`;

}
