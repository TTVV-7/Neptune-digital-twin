import { DataTexture, FloatType, Matrix4, MeshDepthMaterial, MeshLambertMaterial, NearestFilter, RGBADepthPacking, RGBAFormat, SRGBColorSpace } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { packed } from './packed.js';

// The city's people, before anyone's told where to walk: two dozen of them out of Microsoft's Rocketbox (MIT), a dozen
// on a phone, each close up and far off, with moves caught from real people (scripts/make-city-crowd.mjs). What each
// bone does at each moment is worked out once, here, into a picture the graphics card reads, so a whole street of them
// costs no more than as many lampposts.

const TOUCH = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
// The moves everyone has, one under another in the picture: [ name, its moments ]. Those of STEPS are walked, those of
// LONG stood. `walk` is one of four, by who it is.
const STEPS = 32, LONG = 48;
const MOVES = [ [ 'walk', STEPS ], [ 'run', STEPS ], [ 'reading', STEPS ], [ 'idle', LONG ], [ 'look', LONG ], [ 'phone', LONG ], [ 'talk', LONG ] ];
const STYLES = 4;
/** Where each move starts, from its person's first row; and how many rows a person has. */
export const ROW = {};
export const ROWS = MOVES.reduce( ( row, [ name, moments ] ) => { ROW[ name ] = row; return row + moments; }, 0 );

const numbers = ( text, by ) => {

	const bytes = Uint8Array.from( atob( text ), c => c.charCodeAt( 0 ) );
	return Float32Array.from( new Int16Array( bytes.buffer ), x => x / by );

};

// out = a * b, both a turn and a place in twelve numbers, row by row.
function times( out, o, a, i, b, j ) {

	for ( let r = 0; r < 12; r += 4 ) for ( let c = 0; c < 4; c ++ ) out[ o + r + c ] = a[ i + r ] * b[ j + c ] + a[ i + r + 1 ] * b[ j + c + 4 ] + a[ i + r + 2 ] * b[ j + c + 8 ] + ( c === 3 ? a[ i + r + 3 ] : 0 );

}

/**
 * One person's bones at every moment of every move, twelve numbers a bone: [ ROWS, bones and the phone, 12 ], into `out`.
 * (The phone moves with the right hand, and where nobody's reading one it's all noughts: no size at all.) For the tests too.
 */
export function posesOf( person, { bones, ups, moves, turns, hips, walk }, out, at = 0 ) {

	const count = bones.length, hand = bones.indexOf( 'R Hand' ), { local, back, leg, sex } = person, now = new Float32Array( count * 12 ), step = new Float32Array( 12 );
	for ( const [ name, moments ] of MOVES ) {

		const { row } = moves[ sex ][ name === 'walk' ? `walk${ walk }` : name ];
		for ( let k = 0; k < moments; k ++, at += 12 ) {

			for ( let b = 0; b < count; b ++ ) {

				let q = ( ( row + k ) * count + b ) * 4;
				const x = turns[ q ], y = turns[ ++ q ], z = turns[ ++ q ], w = turns[ ++ q ], h = ( row + k ) * 3;
				step[ 0 ] = 1 - 2 * ( y * y + z * z ); step[ 1 ] = 2 * ( x * y - z * w ); step[ 2 ] = 2 * ( x * z + y * w );
				step[ 4 ] = 2 * ( x * y + z * w ); step[ 5 ] = 1 - 2 * ( x * x + z * z ); step[ 6 ] = 2 * ( y * z - x * w );
				step[ 8 ] = 2 * ( x * z - y * w ); step[ 9 ] = 2 * ( y * z + x * w ); step[ 10 ] = 1 - 2 * ( x * x + y * y );
				for ( let i = 0; i < 3; i ++ ) step[ i * 4 + 3 ] = b ? local[ b * 3 + i ] : hips[ h + i ] * leg;
				if ( b ) times( now, b * 12, now, ups[ b ] * 12, step, 0 );
				else now.set( step );
				times( out, at, now, b * 12, back, b * 16 );
				at += 12;

			}

			if ( name === 'phone' || name === 'reading' ) times( out, at, now, hand * 12, back, hand * 16 );
			else out.fill( 0, at, at + 12 );

		}

	}

	return out;

}

let loading = null;

/**
 * { kinds: [ geometry ], far: [ geometry ], bones (the picture), map, people: [ { sex, top, goes: how far (m) a round of each walk takes it, takes: how long (s) each stand lasts } ] }:
 * each standing on y = 0, facing +z.
 */
export function loadCrowd() {

	loading ??= packed( new GLTFLoader().setMeshoptDecoder( MeshoptDecoder ), { small: TOUCH } ).loadAsync( '/cities/kit/people.glb' ).then( ( { scene } ) => {

		const told = scene.userData, near = [], far = [], count = told.bones.length + 1;
		let map = null, size = null;
		scene.updateMatrixWorld( true );
		scene.traverse( node => {

			if ( ! node.isMesh ) return;
			const [ kind, level ] = node.name.split( '-' );
			( level === 'far' ? far : near )[ kind ] = node.geometry;
			map = node.material.map;
			size = node.matrixWorld;

		} );
		const turns = numbers( told.turns, 32767 ), hips = numbers( told.hips, 16384 ), people = [], seen = { f: 0, m: 0 };
		// (Two columns of them, so that it's never taller than a graphics card will have.)
		const half = Math.ceil( told.people.length / 2 ), wide = count * 3, data = new Float32Array( wide * 2 * half * ROWS * 4 ), poses = new Float32Array( ROWS * count * 12 );
		// From the way the moves were caught (z up) to the game's (y up), and from the file's small whole numbers to metres.
		const up = new Matrix4().set( 1, 0, 0, 0, 0, 0, 1, 0, 0, - 1, 0, 0, 0, 0, 0, 1 ), down = up.clone().transpose().multiply( size ), m = new Matrix4();
		told.people.forEach( ( person, kind ) => {

			const walk = seen[ person.sex ] ++ % STYLES, moves = told.moves[ person.sex ];
			posesOf( person, { ...told, turns, hips, walk }, poses );
			const own = new Float32Array( ROWS * count * 12 );
			for ( let i = 0; i < own.length; i += 12 ) {

				const p = poses;
				const { elements: e } = m.set( p[ i ], p[ i + 1 ], p[ i + 2 ], p[ i + 3 ], p[ i + 4 ], p[ i + 5 ], p[ i + 6 ], p[ i + 7 ], p[ i + 8 ], p[ i + 9 ], p[ i + 10 ], p[ i + 11 ], 0, 0, 0, 1 ).premultiply( up ).multiply( down );
				for ( let r = 0; r < 3; r ++ ) for ( let c = 0; c < 4; c ++ ) own[ i + r * 4 + c ] = e[ c * 4 + r ];

			}

			// (Its soles on the ground, whatever shoes it has on.)
			const lift = - lowest( far[ kind ] ?? near[ kind ], own, ROW.idle * count * 12 );
			for ( let i = 7; i < own.length; i += 12 ) own[ i ] += lift;
			for ( let row = 0; row < ROWS; row ++ ) data.set( own.subarray( row * wide * 4, ( row + 1 ) * wide * 4 ), ( ( kind % half * ROWS + row ) * 2 + Math.floor( kind / half ) ) * wide * 4 );
			const style = moves[ `walk${ walk }` ];
			people.push( { sex: person.sex, top: person.top, goes: { walk: style.goes * person.leg, run: moves.run.goes * person.leg, reading: moves.reading.goes * person.leg }, takes: Object.fromEntries( [ 'idle', 'look', 'phone', 'talk' ].map( name => [ name, moves[ name ].takes ] ) ) } );

		} );
		const picture = new DataTexture( data, wide * 2, half * ROWS, RGBAFormat, FloatType );
		picture.minFilter = picture.magFilter = NearestFilter;
		picture.needsUpdate = true;
		map.colorSpace = SRGBColorSpace;
		map.anisotropy = TOUCH ? 1 : 4;
		return { kinds: near, far, bones: picture, map, people, wide, tall: half * ROWS, cells: Math.ceil( told.people.length / 8 ) };

	} );
	return loading;

}

// How low a shape's lowest point is, its bones as they are at one moment.
function lowest( { attributes: { position, skinIndex, skinWeight } }, poses, at ) {

	let low = Infinity;
	for ( let i = 0; i < position.count; i ++ ) {

		let y = 0;
		for ( let k = 0; k < 4; k ++ ) {

			const weight = skinWeight.getComponent( i, k ), b = at + skinIndex.getComponent( i, k ) * 12 + 4;
			if ( weight ) y += weight * ( poses[ b ] * position.getX( i ) + poses[ b + 1 ] * position.getY( i ) + poses[ b + 2 ] * position.getZ( i ) + poses[ b + 3 ] );

		}

		low = Math.min( low, y );

	}

	return low;

}

// `walk`: the row its walk starts at, how far through its step it is (0 to 1), how much it's walking (0 standing still),
// and a number of its own. `doing`: the row of how it stands, how far through that it is, and how bright its top is in
// its picture (0: not to be dyed). Without a `doing` (a rink's skaters, a hall's people), it just stands.
const SKIN = ( { wide, tall } ) => /* glsl */`
attribute vec4 skinIndex;
attribute vec4 skinWeight;
attribute vec4 walk;
attribute vec4 doing;
varying vec4 worn;
uniform highp sampler2D bonePicture;
mat4 boneAt( int bone, int row ) {
	ivec2 at = ivec2( bone * 3 + row / ${ tall } * ${ wide }, row % ${ tall } );
	vec4 a = texelFetch( bonePicture, at, 0 ), b = texelFetch( bonePicture, at + ivec2( 1, 0 ), 0 ), c = texelFetch( bonePicture, at + ivec2( 2, 0 ), 0 );
	return mat4( a.x, b.x, c.x, 0.0, a.y, b.y, c.y, 0.0, a.z, b.z, c.z, 0.0, a.w, b.w, c.w, 1.0 );
}
mat4 posed( int row ) {
	mat4 all = boneAt( int( skinIndex.x ), row ) * skinWeight.x;
	if ( skinWeight.y > 0.0 ) all += boneAt( int( skinIndex.y ), row ) * skinWeight.y;
	if ( skinWeight.z > 0.0 ) all += boneAt( int( skinIndex.z ), row ) * skinWeight.z;
	if ( skinWeight.w > 0.0 ) all += boneAt( int( skinIndex.w ), row ) * skinWeight.w;
	return all;
}
mat4 during( int first, float part, int moments ) {
	float frame = fract( part ) * float( moments ), whole = floor( frame );
	int at = int( whole ) % moments;
	return posed( first + at ) * ( 1.0 - frame + whole ) + posed( first + ( at + 1 ) % moments ) * ( frame - whole );
}
mat4 pose() {
	int first = int( walk.x + 0.5 ), stood = doing.x > 0.5 ? int( doing.x + 0.5 ) : first / ${ ROWS } * ${ ROWS } + ${ ROW.idle };
	if ( walk.z <= 0.002 ) return during( stood, doing.y, ${ LONG } );
	if ( walk.z >= 0.998 ) return during( first, walk.y, ${ STEPS } );
	return during( stood, doing.y, ${ LONG } ) * ( 1.0 - walk.z ) + during( first, walk.y, ${ STEPS } ) * walk.z;
}
`;

// So that a street with two of the same person on it doesn't look it, two in three have their top dyed: the cloth's
// marked in the picture's see-through channel (crowd.py), everywhere but in the hair, where that's what it says.
const WEAR = /* glsl */`
varying vec4 worn;
vec3 dye( float pick ) {
	pick = fract( pick ) * 11.0;
	return pick < 1.0 ? vec3( 0.50, 0.46, 0.38 ) : pick < 2.0 ? vec3( 0.045, 0.075, 0.17 ) : pick < 3.0 ? vec3( 0.32, 0.045, 0.04 ) : pick < 4.0 ? vec3( 0.085, 0.13, 0.06 )
		: pick < 5.0 ? vec3( 0.42, 0.24, 0.06 ) : pick < 6.0 ? vec3( 0.66, 0.66, 0.64 ) : pick < 7.0 ? vec3( 0.13, 0.27, 0.40 ) : pick < 8.0 ? vec3( 0.14, 0.145, 0.155 ) : pick < 9.0 ? vec3( 0.42, 0.20, 0.22 ) : pick < 10.0 ? vec3( 0.03, 0.03, 0.034 ) : vec3( 0.04, 0.20, 0.17 );
}
`;

/** dark: how dark it is ( { value: 0 to 1 } ), for people who stand under lamps of their own, a lit rink's. */
export function crowdPaint( crowd, dark = null ) {

	const { bones, map, cells } = crowd, material = new MeshLambertMaterial( { map, alphaTest: 0.3 } ), skin = SKIN( crowd );
	const dress = shader => {

		shader.uniforms.bonePicture = { value: bones };
		shader.vertexShader = skin + shader.vertexShader
			.replace( '#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n\tmat4 posing = pose();\n\tobjectNormal = normalize( mat3( posing ) * objectNormal );' )
			.replace( '#include <begin_vertex>', `#include <begin_vertex>\n\ttransformed = ( ${ shader.vertexShader.includes( '#ifdef USE_DISPLACEMENTMAP' ) ? 'pose()' : 'posing' } * vec4( transformed, 1.0 ) ).xyz;\n\tworn = vec4( transformed.y, walk.w, doing.z, 0.0 );` );

	};

	material.onBeforeCompile = shader => {

		dress( shader );
		shader.fragmentShader = WEAR + shader.fragmentShader.replace( '#include <map_fragment>', `#include <map_fragment>
	if ( fract( vMapUv.y * ${ cells }.0 ) < 0.6667 ) {
		float cloth = ( 1.0 - smoothstep( 0.8, 0.92, diffuseColor.a ) ) * step( 0.001, worn.z ) * step( 0.34, fract( worn.y * 5.77 ) );
		float light = dot( diffuseColor.rgb, vec3( 0.2126, 0.7152, 0.0722 ) ) / max( worn.z, 0.001 );
		diffuseColor.rgb = mix( diffuseColor.rgb, dye( worn.y * 7.13 ) * min( light, 1.9 ), cloth );
		diffuseColor.a = 1.0;
	}
	// (Their pictures were made for a brighter light than a street's.)
	diffuseColor.rgb *= 1.22;` );
		if ( ! dark ) return;
		shader.uniforms.cityDark = dark;
		shader.fragmentShader = 'uniform float cityDark;\n' + shader.fragmentShader.replace( '#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n\ttotalEmissiveRadiance += diffuseColor.rgb * vec3( 1.0, 0.95, 0.86 ) * ( 0.34 + 0.2 * worn.x ) * cityDark;' );

	};

	material.customProgramCacheKey = () => dark ? 'crowd-lit' : 'crowd';
	const depth = new MeshDepthMaterial( { depthPacking: RGBADepthPacking, map, alphaTest: 0.3 } );
	depth.onBeforeCompile = dress;
	depth.customProgramCacheKey = () => 'crowd-depth';
	return { material, depth };

}
