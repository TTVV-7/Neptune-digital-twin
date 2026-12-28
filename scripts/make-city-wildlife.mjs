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
import { Matrix3, Matrix4, Quaternion, Vector3 } from 'three';

// from: the download's name (its own, else the id). clips: the game's name for each movement and the
// file's. triangles: thinned to about this many. leave: materials (or meshes) left out.
// cut: movements that are lengths of one long one, { ours: [ from, to ] } in seconds. still: a movement
// that's one moment held: 'rest', as its rig was made, or [ the game's movement, how far through ].
// legs: it has no rig, so it's given one, four legs that swing. paint: its picture's colours done over.
// joints: only its bones' own movements kept (one of its file's turns the whole of it over).
// holes: black in its picture is nothing. plain: a material -> one colour in place of its picture.
// Pictures' colours done over, a point at a time: [ r, g, b ] in and out, 0 to 255.
const lightOf = ( r, g, b ) => ( r * 0.3 + g * 0.59 + b * 0.11 ), strong = ( r, g, b ) => Math.max( r, g, b ) - Math.min( r, g, b ) > 45;
const dark = ( r, g, b ) => { const l = Math.min( 90, lightOf( r, g, b ) ) * 0.62; return [ l, l, l * 1.06 ]; };
const tan = ( r, g, b ) => { const l = Math.min( 1.15, 0.62 + lightOf( r, g, b ) / 130 ); return [ 184 * l, 143 * l, 98 * l ]; };
// (A deer's own is nearly black in the game's light.)
const fawn = ( r, g, b ) => [ 14 + r * 1.55, 10 + g * 1.45, 8 + b * 1.35 ].map( v => Math.min( 245, v ) );
const green = ( r, g, b ) => { if ( ! strong( r, g, b ) ) return [ r, g, b ]; const l = 0.6 + Math.max( r, g, b ) / 400; return b > r ? [ 62 * l, 138 * l, 62 * l ] : g > 120 ? [ 158 * l, 205 * l, 84 * l ] : [ 112 * l, 186 * l, 62 * l ]; };
const white = ( r, g, b ) => { if ( ! strong( r, g, b ) ) return [ r, g, b ]; const l = 0.84 + Math.max( r, g, b ) / 1700; return r > 200 && g > 120 ? [ 250 * l, 236 * l, 160 * l ] : [ 246 * l, 245 * l, 238 * l ]; };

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
	// --- of the cities
	crow: { clips: { stand: 'Take 001' }, triangles: 1300, texture: 256, leave: [ 'AmericanCrow_v4texturedFeather' ], uid: '99ed138bb3d64d67bc9ddc1400b211a9', by: 'warrenblyth', name: 'American Crow V1' },
	crowfly: { from: 'blackbirdfly', clips: { fly: 'Wings Flapping' }, triangles: 900, texture: 256, paint: dark, uid: '6b4396a99de6411189d544a79689bbe9', by: 'osuecampus', name: 'Red-winged Blackbird - in Flight' },
	sparrow: { clips: { stand: 'Head Turn' }, triangles: 800, texture: 256, uid: '05d4e213db934c4eb8aba87316dee89e', by: 'osuecampus', name: 'Song Sparrow' },
	sparrowfly: { clips: { fly: 'Wings Flapping' }, triangles: 600, texture: 256, uid: '1617172435ed42cbbf2d410450398f85', by: 'osuecampus', name: 'Song Sparrow - in Flight' },
	duck: { clips: { stand: 'CINEMA_4D_Main' }, triangles: 1300, texture: 256, uid: '16c14682b3414f34b26bf4d558d40a0f', by: 'ucdavisterc', name: 'Mallard Duck (Male)' },
	duckfly: { clips: { fly: 'Wings Flapping' }, triangles: 900, texture: 256, uid: '12d5a7ba24024a9ea54bf3b6b00fa7ec', by: 'osuecampus', name: 'Wood Duck - in Flight' },
	kite: { from: 'hawk', clips: { fly: 'Wings Flapping' }, triangles: 1000, uid: '4abcab5af9044a939fb5a55bff9e5000', by: 'osuecampus', name: 'Red-tailed Hawk - in Flight' },
	macaw: { clips: { stand: 'Armature|Iddle', fly: 'Armature|Fly01' }, triangles: 1400, texture: 256, uid: '0bb61160866b4811bd79b6d11e3d8907', by: 'Mateus Schwaab', name: 'Scarlet Macaw' },
	parakeet: { from: 'macaw', clips: { stand: 'Armature|Iddle', fly: 'Armature|Fly01' }, triangles: 900, texture: 256, paint: green, uid: '0bb61160866b4811bd79b6d11e3d8907', by: 'Mateus Schwaab', name: 'Scarlet Macaw' },
	cockatoo: { from: 'macaw', clips: { stand: 'Armature|Iddle', fly: 'Armature|Fly01' }, triangles: 1200, texture: 256, paint: white, uid: '0bb61160866b4811bd79b6d11e3d8907', by: 'Mateus Schwaab', name: 'Scarlet Macaw' },
	dog: { clips: { walk: 'Take 001' }, still: { stand: 'rest' }, triangles: 1600, texture: 256, paint: tan, uid: '66843ae01ed74b50bb1613cc05758037', by: 'timesen', name: 'Lowpoly Dog Walk' },
	cat: { clips: { walk: 'Walking' }, still: { stand: 'rest' }, triangles: 1800, texture: 256, uid: 'fc6e597a81ce4dc291dcca6a9e6888ba', by: 'Erina eka syaharani', name: 'cat Walk' },
	fox: { cut: { stand: [ 0.4, 6 ], walk: [ 7.667, 9.1 ], run: [ 11.267, 12.533 ] }, clips: {}, triangles: 600, texture: 256, uid: '371dea88d7e04a76af5763f2a36866bc', by: 'tomkranis', name: 'Low poly fox by PixelMannen (Animated)' },
	raccoon: { clips: { run: 'Root|RunAnim' }, still: { stand: [ 'run', 0.62 ] }, triangles: 1100, texture: 64, uid: 'ee040f4719fa4b449176f860921a7655', by: 'avatrass', name: 'Low-poly Racoon Run Animation' },
	squirrel: { clips: {}, triangles: 1500, texture: 256, uid: '111eaa6a9868485bb2ae71a9b409fbb8', by: 'Fayer Wildlife 3D', name: 'Eastern gray squirrel' },
	macaque: { clips: { graze: 'Sitting', stand: 'Idling', walk: 'Walking' }, triangles: 1500, texture: 256, holes: true, uid: 'ab43f905bcc545808ff8b797ff92eda8', by: 'uosew', name: 'PS1 Japanese Macaque (Snow Monkey)' },
	zebu: { clips: { stand: 'Bull_game_rig|Bull_game_Idle', walk: 'Bull_game_rig|Bull_game_walk', run: 'Bull_game_rig|Bull_game_Trot' }, triangles: 2600, plain: { eyes: 0x0b0908, nose: 0x161314, hoofs: 0x1d1917, tail_hair: 0x141215 }, uid: 'd0f2ff31252a4c9cb084b1ac3a2e4d8b', by: 'stealth86', name: 'Bull' },
	deer: { clips: { graze: 'Stand_Eating_01', stand: 'Stand_Breathing_01', walk: 'Walk', run: 'Sprint' }, joints: true, triangles: 2600, paint: fawn, uid: 'b6172618aa304473a4cf7b9246c0a218', by: 'WildMesh 3D', name: 'Realistic Animated Doe 3D Model' },
	capybara: { clips: {}, legs: true, triangles: 700, texture: 256, uid: 'c5b78771af6a4099a7beb6dcbc120b07', by: 'Kabuum', name: 'Capybara PS1 style' },
	penguin: { clips: { stand: 'Idle', walk: 'Walk' }, triangles: 1300, texture: 256, uid: '9e59070815fe451d93398e2ebdb9bb92', by: 'Major', name: 'African penguin (Spheniscus demersus) Low poly' },
	kangaroo: { clips: {}, triangles: 1258, texture: 256, leave: [ 'Material_25' ], uid: '47df3b3f885a4c6c97b6044f7507d5b1', by: 'jetsu', name: 'Kangaroo' },
	iguana: { clips: {}, still: { stand: 'rest' }, triangles: 1700, uid: '62b11ace90d34e80af98c56441a058dd', by: 'ivi', name: 'Vertebrado - Reptil - Iguana' },
	// Made here (scripts/make-city-birds.mjs), all their movements in one file.
	...Object.fromEntries( [ 'ibis', 'whiteibis', 'egret', 'heron', 'flamingo', 'swan', 'pelican', 'brownpelican' ].map( id => [ id, { clips: { stand: 'stand', graze: 'graze', walk: 'walk', fly: 'fly' }, triangles: 1400, ours: true } ] ) ),
	tang: { from: 'fishes', clips: { swim: 'FishSwimming' }, triangles: 900, only: [ 'DoryBlue', 'DoryYellow', 'DoryBlack' ], uid: '5a2b7976ef5c44658de22e98bf381277', by: 'rkuhlf', name: 'Fish' },
};

const drop = clip => { clip.listChannels().forEach( c => c.dispose() ); clip.listSamplers().forEach( s => s.dispose() ); clip.dispose(); };

// A sampler's value at a time (between two of its moments, the nearer: these files have 30 a second or more).
function valueAt( sampler, time ) {

	const times = sampler.getInput().getArray(), output = sampler.getOutput(), n = output.getElementSize(), triple = sampler.getInterpolation() === 'CUBICSPLINE';
	let k = 0;
	while ( k < times.length - 1 && Math.abs( times[ k + 1 ] - time ) <= Math.abs( times[ k ] - time ) ) k ++;
	return output.getElement( triple ? k * 3 + 1 : k, new Array( n ) );

}

// A movement made from { node, path, values: a list for each moment }.
function movement( doc, name, seconds, tracks ) {

	const buffer = doc.getRoot().listBuffers()[ 0 ], clip = doc.createAnimation( name ), inputs = new Map();
	for ( const { node, path, values } of tracks ) {

		const n = values.length;
		if ( ! inputs.has( n ) ) inputs.set( n, doc.createAccessor().setType( 'SCALAR' ).setBuffer( buffer ).setArray( new Float32Array( Array.from( { length: n }, ( _, k ) => k / ( n - 1 ) * seconds ) ) ) );
		const sampler = doc.createAnimationSampler().setInput( inputs.get( n ) ).setOutput( doc.createAccessor().setType( path === 'rotation' ? 'VEC4' : 'VEC3' ).setBuffer( buffer ).setArray( new Float32Array( values.flat() ) ) );
		clip.addSampler( sampler ).addChannel( doc.createAnimationChannel().setTargetNode( node ).setTargetPath( path ).setSampler( sampler ) );

	}

}

const tracksOf = clip => clip.listChannels().filter( channel => channel.getTargetNode() && channel.getTargetPath() !== 'weights' );
function cutOut( doc, name, [ from, to ] ) {

	const n = Math.round( ( to - from ) * 30 ) + 1;
	movement( doc, name, to - from, tracksOf( doc.getRoot().listAnimations()[ 0 ] ).map( channel => ( { node: channel.getTargetNode(), path: channel.getTargetPath(), values: Array.from( { length: n }, ( _, k ) => valueAt( channel.getSampler(), from + k / 30 ) ) } ) ) );

}

function hold( doc, name, of ) {

	const root = doc.getRoot();
	if ( of !== 'rest' ) {

		const clip = root.listAnimations().find( one => one.getName() === of[ 0 ] );
		return movement( doc, name, 1, tracksOf( clip ).map( channel => { const times = channel.getSampler().getInput(), value = valueAt( channel.getSampler(), times.getMax( [] )[ 0 ] * of[ 1 ] ); return { node: channel.getTargetNode(), path: channel.getTargetPath(), values: [ value, value ] }; } ) );

	}

	// (As its rig was bound: each bone's place worked back from the skin's own.)
	const skin = root.listSkins()[ 0 ], joints = skin.listJoints(), undo = skin.getInverseBindMatrices(), bound = new Map(), tracks = [];
	const top = joints.findIndex( joint => ! joints.includes( joint.getParentNode() ) );
	const base = new Matrix4().fromArray( joints[ top ].getWorldMatrix() ).multiply( new Matrix4().fromArray( undo.getElement( top, new Array( 16 ) ) ) );
	for ( const [ k, joint ] of joints.entries() ) bound.set( joint, base.clone().multiply( new Matrix4().fromArray( undo.getElement( k, new Array( 16 ) ) ).invert() ) );
	for ( const joint of joints ) {

		const parent = joint.getParentNode(), local = ( bound.get( parent ) ?? new Matrix4().fromArray( parent.getWorldMatrix() ) ).clone().invert().multiply( bound.get( joint ) );
		const at = new Vector3(), turn = new Quaternion(), size = new Vector3();
		local.decompose( at, turn, size );
		// (Only how it's turned: its bones keep their lengths.)
		for ( const [ path, value ] of [ [ 'translation', joint.getTranslation() ], [ 'rotation', joint === joints[ top ] ? joint.getRotation() : turn.toArray() ], [ 'scale', joint.getScale() ] ] ) tracks.push( { node: joint, path, values: [ value, value ] } );

	}

	movement( doc, name, 1, tracks );

}

// Four legs that swing, for one with no rig: what's under its belly, by which corner it's at.
function giveLegs( doc ) {

	const root = doc.getRoot(), buffer = root.listBuffers()[ 0 ], scene = root.listScenes()[ 0 ], nodes = root.listNodes().filter( node => node.getMesh() ), all = [];
	for ( const node of nodes ) for ( const prim of node.getMesh().listPrimitives() ) {

		const position = prim.getAttribute( 'POSITION' ), normal = prim.getAttribute( 'NORMAL' ), world = new Matrix4().fromArray( node.getWorldMatrix() ), turn = new Matrix3().getNormalMatrix( world ), v = new Vector3(), at = new Float32Array( position.getCount() * 3 ), up = new Float32Array( at.length );
		for ( let i = 0; i < position.getCount(); i ++ ) v.fromArray( position.getElement( i, [] ) ).applyMatrix4( world ).toArray( at, i * 3 ), v.fromArray( normal.getElement( i, [] ) ).applyMatrix3( turn ).normalize().toArray( up, i * 3 );
		prim.setAttribute( 'POSITION', doc.createAccessor().setType( 'VEC3' ).setBuffer( buffer ).setArray( at ) ).setAttribute( 'NORMAL', doc.createAccessor().setType( 'VEC3' ).setBuffer( buffer ).setArray( up ) );
		all.push( { prim, at } );

	}

	const low = [ 0, 1, 2 ].map( c => all.reduce( ( m, { at } ) => at.reduce( ( n, x, i ) => i % 3 === c ? Math.min( n, x ) : n, m ), Infinity ) ), high = [ 0, 1, 2 ].map( c => all.reduce( ( m, { at } ) => at.reduce( ( n, x, i ) => i % 3 === c ? Math.max( n, x ) : n, m ), - Infinity ) );
	const longX = high[ 0 ] - low[ 0 ] > high[ 2 ] - low[ 2 ], [ L, W ] = longX ? [ 0, 2 ] : [ 2, 0 ], mid = low.map( ( x, c ) => ( x + high[ c ] ) / 2 ), tall = high[ 1 ] - low[ 1 ], hip = low[ 1 ] + tall * 0.44;
	const body = doc.createNode( 'body' ), bones = [ body ], where = [ [ 0, 0, 0 ] ];
	for ( const l of [ - 1, 1 ] ) for ( const w of [ - 1, 1 ] ) {

		const at = [ 0, hip, 0 ];
		at[ L ] = mid[ L ] + l * ( high[ L ] - low[ L ] ) * 0.27; at[ W ] = mid[ W ] + w * ( high[ W ] - low[ W ] ) * 0.25;
		const leg = doc.createNode( `leg${ l }${ w }` ).setTranslation( at );
		body.addChild( leg ); bones.push( leg ); where.push( at );

	}

	for ( const { prim, at } of all ) {

		const n = at.length / 3, joints = new Uint16Array( n * 4 ), weights = new Float32Array( n * 4 );
		for ( let i = 0; i < n; i ++ ) {

			const share = Math.max( 0, Math.min( 1, ( hip - at[ i * 3 + 1 ] ) / ( tall * 0.16 ) + 0.1 ) );
			joints.set( [ 0, 1 + ( at[ i * 3 + L ] > mid[ L ] ? 2 : 0 ) + ( at[ i * 3 + W ] > mid[ W ] ? 1 : 0 ), 0, 0 ], i * 4 );
			weights.set( [ 1 - share, share, 0, 0 ], i * 4 );

		}

		prim.setAttribute( 'JOINTS_0', doc.createAccessor().setType( 'VEC4' ).setBuffer( buffer ).setArray( joints ) ).setAttribute( 'WEIGHTS_0', doc.createAccessor().setType( 'VEC4' ).setBuffer( buffer ).setArray( weights ) );

	}

	const undo = doc.createAccessor().setType( 'MAT4' ).setBuffer( buffer ).setArray( new Float32Array( where.flatMap( ( [ x, y, z ] ) => [ 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, - x, - y, - z, 1 ] ) ) );
	const skin = doc.createSkin( 'legs' ).setInverseBindMatrices( undo ).setSkeleton( body );
	for ( const bone of bones ) skin.addJoint( bone );
	scene.addChild( body );
	for ( const node of nodes ) scene.addChild( doc.createNode( 'skinned' ).setMesh( node.getMesh() ).setSkin( skin ) ), node.setMesh( null );
	const axis = longX ? [ 0, 0, 1 ] : [ 1, 0, 0 ], turn = a => [ ...axis.map( x => x * Math.sin( a / 2 ) ), Math.cos( a / 2 ) ];
	movement( doc, 'stand', 1, bones.map( node => ( { node, path: 'rotation', values: [ [ 0, 0, 0, 1 ], [ 0, 0, 0, 1 ] ] } ) ) );
	// (Corner to corner, as walking goes.)
	movement( doc, 'walk', 0.9, bones.slice( 1 ).map( ( node, k ) => ( { node, path: 'rotation', values: Array.from( { length: 13 }, ( _, t ) => turn( Math.sin( ( t / 12 + ( k === 0 || k === 3 ? 0 : 0.5 ) ) * 2 * Math.PI ) * 0.42 ) ) } ) ) );

}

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
		else if ( ! kind.cut ) drop( clip );

	}

	if ( kind.joints ) for ( const clip of root.listAnimations() ) for ( const channel of clip.listChannels() ) if ( ! root.listSkins().some( skin => skin.listJoints().includes( channel.getTargetNode() ) ) ) channel.dispose();
	for ( const [ name, span ] of Object.entries( kind.cut ?? {} ) ) cutOut( doc, name, span );
	if ( kind.cut ) for ( const clip of root.listAnimations() ) if ( ! ( clip.getName() in kind.cut ) ) drop( clip );
	for ( const [ name, of ] of Object.entries( kind.still ?? {} ) ) hold( doc, name, of );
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

	for ( const material of root.listMaterials() ) if ( kind.plain && material.getName() in kind.plain ) {

		const colour = kind.plain[ material.getName() ];
		material.setBaseColorTexture( null ).setBaseColorFactor( [ ...[ 16, 8, 0 ].map( shift => ( ( colour >> shift & 255 ) / 255 ) ** 2.2 ), 1 ] );

	}

	if ( kind.paint || kind.holes ) for ( const texture of new Set( root.listMaterials().map( material => material.getBaseColorTexture() ).filter( Boolean ) ) ) {

		const { data, info } = await sharp( texture.getImage() ).ensureAlpha().raw().toBuffer( { resolveWithObject: true } );
		for ( let i = 0; i < data.length; i += 4 ) {

			if ( kind.holes && data[ i ] + data[ i + 1 ] + data[ i + 2 ] < 24 ) data[ i + 3 ] = 0;
			if ( kind.paint ) data.set( kind.paint( data[ i ], data[ i + 1 ], data[ i + 2 ] ).map( x => Math.max( 0, Math.min( 255, Math.round( x ) ) ) ), i );

		}

		texture.setImage( await sharp( data, { raw: info } ).png().toBuffer() ).setMimeType( 'image/png' );

	}

	if ( kind.holes ) for ( const material of root.listMaterials() ) material.setAlphaMode( 'MASK' ).setAlphaCutoff( 0.5 );
	if ( kind.legs ) giveLegs( doc );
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

await writeFile( join( OUT, 'wild.json' ), JSON.stringify( { licence: 'CC BY 4.0, https://creativecommons.org/licenses/by/4.0/', changes: 'thinned, their pictures made smaller, and only some movements kept; the bear, the elk and the elephant also stand still as statues', models: Object.entries( KINDS ).filter( ( [ , kind ] ) => ! kind.ours ).map( ( [ id, { uid, by, name } ] ) => ( { id, name, author: by, url: `https://sketchfab.com/3d-models/${ uid }` } ) ), ours: Object.keys( KINDS ).filter( id => KINDS[ id ].ours ) }, null, '\t' ) + '\n' );
