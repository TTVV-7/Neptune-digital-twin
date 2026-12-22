// City Drive's wildlife (src/drive-app/city/wildlife.js): animals from Sketchfab, all CC BY 4.0 and
// credited in drive/public/cities/kit/wild/wild.json, thinned and packed one small file each, so a
// place only fetches the ones that live there.
//
//   node scripts/make-city-wildlife.mjs <folder of downloads, <id>.glb each> [id ...]
//
// Each keeps only the movements the game plays, under its own names for them (graze, walk, run,
// swim, fly, stand), its colour picture (512 px at most) and its rig. How big each is and which way it
// faces in its file are in src/drive-app/city/wild-kinds.js, for the loader.

import { readFile, writeFile, stat, mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, meshopt, metalRough, prune, resample, simplify, textureCompress, unpartition, weld } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
import sharp from 'sharp';

// from: the download's name (its own, else the id). clips: the game's name for each movement and the
// file's. triangles: thinned to about this many. leave: materials (or meshes) left out.
const KINDS = {
	elk: { clips: { graze: 'Stand_Eating_01', stand: 'Stand_Breathing_01', walk: 'Walk', run: 'Sprint' }, triangles: 3200, uid: '787834f9caa2474d9f1814b807c072d7', by: 'WildMesh 3D', name: 'Realistic Animated Elk 3D Model' },
	bear: { clips: { graze: 'Stand_Eating_01', stand: 'Stand_Breathing_01', walk: 'Walk', run: 'Run' }, triangles: 3000, uid: 'bffc3c87d2d148ff8533e1cc8a11c9f1', by: 'WildMesh 3D', name: 'Realistic Animated Bear 3D Model' },
	cow: { clips: { stand: 'Armature|idle1', graze: 'Armature|idle2' }, triangles: 2600, uid: '0e780cb5ab6d457198ded7d4e191a03e', by: 'Rukh3D', name: 'Farm Cow Animated Dairy cattle' },
	elephant: { clips: { graze: 'TRS|eating', stand: 'TRS|idle', walk: 'TRS|walk', run: 'TRS|run' }, triangles: 1958, uid: '4ae161372d6a4219a87340339d1ffe03', by: 'Rukh3D', name: 'Elephant' },
	giraffe: { from: 'giraffe2', clips: { walk: 'ArmatureAction' }, triangles: 3000, uid: 'bcdf8a1419e74e6093df6ce21387cf74', by: 'Erina eka syaharani', name: 'girafe' },
	zebra: { clips: { graze: 'Eating', stand: 'Idle02', walk: 'Trot', run: 'Gallop' }, triangles: 3000, uid: '5d6ff2749afc438b9989f91ecb242574', by: 'Noa Seller', name: 'Zebra - Rigged' },
	camel: { clips: { graze: 'Armature|Idle_02', stand: 'Armature|Idle_01', walk: 'Armature|WalkCycle' }, triangles: 3600, leave: [ 'CamelHair', 'Camel_Coat' ], uid: '99af7daa5baf450ea7b809937937e6d5', by: 'eb78', name: 'Camel' },
	hare: { clips: { stand: 'Armature|Idle  ', walk: 'Armature|walk', run: 'Armature|run ' }, triangles: 1700, leave: [ 'puple' ], uid: '948938cd237d49a9868662213fa05543', by: 'bluekiwi.dog', name: 'Hare (animated)' },
	gull: { clips: { fly: 'ArmatureAction.006' }, triangles: 900, uid: 'dc42ffc81c86480e9e7f7752fa134174', by: 'Dayvable', name: 'Seagull' },
	pigeon: { clips: { fly: 'Take 001' }, triangles: 900, uid: '5884a0f5200c44ceaa7d0399bea577f9', by: 'FourthGreen', name: 'Pigeon' },
	goose: { clips: { stand: 'Head Turn' }, triangles: 1500, uid: 'd32e8f0c49a04dccbfdeb3593649197d', by: 'osuecampus', name: 'Canada Goose' },
	goosefly: { clips: { fly: 'Wings Flapping' }, triangles: 1300, uid: '25fbbb9e607a4bccb05ae05c08fd0039', by: 'osuecampus', name: 'Canada Goose - in Flight' },
	dolphin: { clips: { swim: 'Take 001' }, triangles: 1416, uid: 'b621ec8894734bc79c04338edff3cd0d', by: 'Allie2k', name: 'Game-Ready dolphin (Swimming)' },
	orca: { clips: {}, triangles: 2600, uid: 'db32f6164828462eaf8d3fe87c0aad85', by: 'Cenker Turhan', name: 'ORCA' },
	humpback: { clips: { swim: 'Take 001' }, triangles: 3400, uid: 'f4912be9163a4f45b2480df8ccb8b2c6', by: 'Connlan_Immure', name: 'Humpback Whale (Swimming)' },
	shark: { from: 'shark2', clips: { swim: 'Shark_Armature|Swim' }, triangles: 1800, uid: 'e4f107a6d87b424fb165aba9a53d0665', by: 'Mateus Schwaab', name: 'Great White Shark' },
	turtle: { clips: { swim: 'Armature|Tortue Anim' }, triangles: 1800, uid: '23dcb315dea44f5082b020b04710bd31', by: 'Eloi', name: 'Sea Turtle' },
	seal: { clips: {}, triangles: 1500, uid: '28d9c15e455b4bbca3843ca1a3629b76', by: 'igor-lir', name: 'Aniamted Seal' },
	tuna: { clips: { swim: 'Swim' }, triangles: 700, texture: 256, leave: [ 'Material.004' ], uid: '642c6515d893474a8fc8f129491efcac', by: 'GoldenZtuff', name: 'Tuna Fish' },
	// Four fish in one file: a pack's worth each by its materials.
	perch: { from: 'fishes', clips: { swim: 'FishSwimming' }, triangles: 900, only: [ 'BrownFish', 'RedPart' ], uid: '5a2b7976ef5c44658de22e98bf381277', by: 'rkuhlf', name: 'Fish' },
	clownfish: { from: 'fishes', clips: { swim: 'FishSwimming' }, triangles: 900, only: [ 'ClownFishOrange', 'ClownFishWhite', 'ClownFishBlack' ], uid: '5a2b7976ef5c44658de22e98bf381277', by: 'rkuhlf', name: 'Fish' },
	herring: { from: 'fishes', clips: { swim: 'FishSwimming' }, triangles: 900, only: [ 'Fish', 'FishUnderside' ], uid: '5a2b7976ef5c44658de22e98bf381277', by: 'rkuhlf', name: 'Fish' },
	tang: { from: 'fishes', clips: { swim: 'FishSwimming' }, triangles: 900, only: [ 'DoryBlue', 'DoryYellow', 'DoryBlack' ], uid: '5a2b7976ef5c44658de22e98bf381277', by: 'rkuhlf', name: 'Fish' },
};

const [ folder, ...picked ] = process.argv.slice( 2 );
if ( ! folder ) throw new Error( 'node scripts/make-city-wildlife.mjs <folder of downloads> [id ...]' );
const OUT = join( import.meta.dirname, '../drive/public/cities/kit/wild' );
await mkdir( OUT, { recursive: true } );
await Promise.all( [ MeshoptEncoder.ready, MeshoptDecoder.ready, MeshoptSimplifier.ready ] );
const io = new NodeIO().registerExtensions( ALL_EXTENSIONS ).registerDependencies( { 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder } );

await Promise.all( ( picked.length ? picked : Object.keys( KINDS ) ).map( async id => {

	const kind = KINDS[ id ];
	const doc = await io.readBinary( new Uint8Array( await readFile( join( folder, `${ kind.from ?? id }.glb` ) ) ) );
	const root = doc.getRoot();
	// (Older files keep their colour in the specular-glossiness extension, which three.js no longer reads.)
	await doc.transform( metalRough() );
	const wanted = new Map( Object.entries( kind.clips ).map( ( [ ours, theirs ] ) => [ theirs, ours ] ) );
	for ( const clip of root.listAnimations() ) {

		const ours = wanted.get( clip.getName() );
		if ( ours ) clip.setName( ours );
		else { clip.listChannels().forEach( c => c.dispose() ); clip.listSamplers().forEach( s => s.dispose() ); clip.dispose(); }

	}

	const missing = [ ...wanted.values() ].filter( name => ! root.listAnimations().some( clip => clip.getName() === name ) );
	if ( missing.length ) throw new Error( `${ id }: no ${ missing.join() }` );
	for ( const mesh of root.listMeshes() ) {

		for ( const prim of mesh.listPrimitives() ) {

			const called = prim.getMaterial()?.getName() ?? '';
			if ( kind.leave?.includes( called ) || kind.only && ! kind.only.includes( called ) ) { mesh.removePrimitive( prim ); prim.dispose(); continue; }
			for ( const target of prim.listTargets() ) prim.removeTarget( target );
			for ( const semantic of prim.listSemantics() ) if ( ! [ 'POSITION', 'NORMAL', 'TEXCOORD_0', 'JOINTS_0', 'WEIGHTS_0' ].includes( semantic ) ) prim.setAttribute( semantic, null );

		}

		mesh.setWeights( [] );
		if ( ! mesh.listPrimitives().length ) mesh.dispose();

	}

	for ( const material of root.listMaterials() ) {

		// (One painted to glow, black otherwise: that's its coat.)
		if ( material.getEmissiveTexture() && ! material.getBaseColorTexture() ) material.setBaseColorTexture( material.getEmissiveTexture() ).setBaseColorFactor( [ 1, 1, 1, 1 ] );
		material.setNormalTexture( null ).setOcclusionTexture( null ).setMetallicRoughnessTexture( null ).setEmissiveTexture( null ).setEmissiveFactor( [ 0, 0, 0 ] );
		for ( const extension of material.listExtensions() ) material.setExtension( extension.extensionName, null );

	}

	const count = () => root.listMeshes().reduce( ( sum, mesh ) => sum + mesh.listPrimitives().reduce( ( n, prim ) => n + ( prim.getIndices() ?? prim.getAttribute( 'POSITION' ) ).getCount() / 3, 0 ), 0 );
	await doc.transform( dedup(), prune( { keepLeaves: false } ), weld() );
	const before = count();
	if ( before > kind.triangles * 1.05 ) await doc.transform( simplify( { simplifier: MeshoptSimplifier, ratio: kind.triangles / before, error: 0.03 } ) );
	const size = kind.texture ?? 512;
	await doc.transform( resample(), textureCompress( { encoder: sharp, targetFormat: 'webp', resize: [ size, size ], quality: 82 } ), unpartition(), prune(), meshopt( { encoder: MeshoptEncoder, level: 'medium' } ) );
	const file = join( OUT, `${ id }.glb` );
	await writeFile( file, await io.writeBinary( doc ) );
	console.log( id.padEnd( 10 ), Math.round( before ), '->', Math.round( count() ), 'triangles,', Math.round( ( await stat( file ) ).size / 1024 ), 'KB', root.listAnimations().map( clip => clip.getName() ).join() );

} ) );

await writeFile( join( OUT, 'wild.json' ), JSON.stringify( { licence: 'CC BY 4.0, https://creativecommons.org/licenses/by/4.0/', changes: 'thinned, their pictures made smaller, and only some movements kept', models: Object.entries( KINDS ).map( ( [ id, { uid, by, name } ] ) => ( { id, name, author: by, url: `https://sketchfab.com/3d-models/${ uid }` } ) ) }, null, '\t' ) + '\n' );
