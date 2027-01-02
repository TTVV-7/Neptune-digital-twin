import { AnimationMixer, LinearFilter, BufferAttribute, BufferGeometry, DataTexture, DoubleSide, DynamicDrawUsage, FloatType, FrontSide, InstancedBufferAttribute, InstancedMesh, Matrix4, MeshDepthMaterial, MeshLambertMaterial, NearestFilter, Quaternion, RGBADepthPacking, RGBAFormat, SRGBColorSpace, Vector3 } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { KINDS } from './wild-kinds.js';

// The animals' models (kit/wild/<id>.glb, each fetched the first time it's wanted) and how they're
// drawn: as the city's people are (walkers.js), every one of a kind in one draw, its movements worked
// out beforehand into a small picture of where each bone is at each moment, read by the graphics
// card. An animal can be part way from one movement to another.
//
// The sea's drawn as a sheet you can hardly see through, so what swims is drawn after it and tested
// against things in front as if it lay on the water's surface: a boat or a quay still hides it, the
// water doesn't, and it fades the deeper it is.

const STEP = 1 / 15, MOST = 72;
const loading = new Map();
// The sea's height, the clock, and the camera's height: shared by every swimmer's material.
export const SEA = { level: { value: 0 }, time: { value: 0 } };

const long = new Vector3(), v = new Vector3();

// The way a model lies: its long axis, by its points (the direction they spread the most).
function longAxis( points, hint ) {

	const mid = points.reduce( ( sum, p ) => sum.add( p ), new Vector3() ).divideScalar( points.length );
	long.copy( hint ).normalize();
	for ( let round = 0; round < 24; round ++ ) {

		const next = new Vector3();
		for ( const p of points ) next.addScaledVector( v.subVectors( p, mid ), v.dot( long ) );
		long.copy( next.normalize() );

	}

	return long.dot( hint ) < 0 ? long.negate().clone() : long.clone();

}

/**
 * { geometry, picture, maps, clips: { name: { first, frames, seconds } } }: facing +z, on y = 0 (a
 * land animal) or its middle there (one that swims or flies), at its real size.
 */
export function loadCreature( id ) {

	if ( ! loading.has( id ) ) loading.set( id, new GLTFLoader().setMeshoptDecoder( MeshoptDecoder ).loadAsync( `/cities/kit/wild/${ id }.glb` ).then( gltf => bake( gltf, KINDS[ id ] ) ) );
	return loading.get( id );

}

function bake( { scene, animations }, spec ) {

	const meshes = [], mixer = new AnimationMixer( scene ), m = new Matrix4();
	scene.traverse( node => { if ( node.isMesh ) meshes.push( node ); } );
	const pose = ( clip, time ) => {

		mixer.stopAllAction();
		if ( clip ) mixer.clipAction( clip ).play(), mixer.setTime( time );
		scene.updateMatrixWorld( true );
		for ( const mesh of meshes ) mesh.skeleton?.update();

	};

	const cloud = () => {

		const points = [];
		for ( const mesh of meshes ) for ( let i = 0, n = mesh.geometry.attributes.position.count; i < n; i += Math.max( 1, Math.floor( n / 260 ) ) ) points.push( mesh.getVertexPosition( i, new Vector3() ).applyMatrix4( mesh.matrixWorld ) );
		return points;

	};

	// How it stands, from the first moment: turned to face +z, sized, and put over 0, 0, 0.
	pose( animations.find( clip => clip.name === 'stand' ) ?? animations[ 0 ], 0 );
	const points = cloud(), turn = new Matrix4();
	if ( spec.lying ) {

		const head = longAxis( points, new Vector3( ...spec.lying ) ), up = new Vector3( 0, 1, 0 ).addScaledVector( head, - head.y ).normalize();
		turn.makeBasis( new Vector3().crossVectors( up, head ), up, head ).transpose();

	} else turn.makeRotationY( - spec.faces );
	if ( spec.over ) turn.premultiply( new Matrix4().makeRotationZ( Math.PI ) );
	const low = new Vector3( Infinity, Infinity, Infinity ), high = low.clone().negate();
	for ( const p of points ) p.applyMatrix4( turn ), low.min( p ), high.max( p );
	const size = spec.length / ( high.z - low.z ), land = spec.does === 'herd' || spec.does === 'flock';
	const stand = new Matrix4().makeScale( size, size, size ).multiply( new Matrix4().makeTranslation( - ( low.x + high.x ) / 2, land ? - low.y : - ( low.y + high.y ) / 2, - ( low.z + high.z ) / 2 ) ).multiply( turn );

	// The bones' picture: a row a moment, every mesh's bones side by side (a mesh with no bones is one).
	let middle = null;
	const clips = {}, bones = meshes.map( mesh => mesh.skeleton?.bones.length ?? 1 ), width = 3 * bones.reduce( ( a, b ) => a + b, 0 );
	let rows = 0;
	for ( const clip of animations.length ? animations : [ null ] ) {

		const frames = clip ? Math.max( 2, Math.min( MOST, Math.round( clip.duration / STEP ) ) ) : 1;
		clips[ clip?.name ?? 'still' ] = { first: rows, frames, seconds: clip?.duration ?? 1, clip };
		rows += frames;

	}

	const data = new Float32Array( width * rows * 4 );
	for ( const { first, frames, seconds, clip } of Object.values( clips ) ) for ( let frame = 0; frame < frames; frame ++ ) {

		pose( clip, seconds * frame / frames );
		// (A bird's movement carries it off in its file; here where it goes is the game's.)
		v.set( 0, 0, 0 );
		if ( spec.does === 'soar' || spec.does === 'skein' ) {

			const now = cloud();
			for ( const p of now ) v.add( p );
			v.divideScalar( now.length );
			middle ??= v.clone();
			v.sub( middle );

		}

		const shift = new Matrix4().makeTranslation( - v.x, 0, - v.z );
		let column = 0;
		for ( const mesh of meshes ) for ( let b = 0; b < ( mesh.skeleton?.bones.length ?? 1 ); b ++, column ++ ) {

			m.copy( stand ).multiply( shift );
			if ( mesh.skeleton ) m.multiply( mesh.skeleton.bones[ b ].matrixWorld ).multiply( mesh.skeleton.boneInverses[ b ] ).multiply( mesh.bindMatrix );
			else m.multiply( mesh.matrixWorld );
			const { elements: e } = m, at = ( ( first + frame ) * width + column * 3 ) * 4;
			for ( let row = 0; row < 3; row ++ ) data.set( [ e[ row ], e[ row + 4 ], e[ row + 8 ], e[ row + 12 ] ], at + row * 4 );

		}

	}

	const picture = new DataTexture( data, width, rows, RGBAFormat, FloatType );
	picture.minFilter = picture.magFilter = NearestFilter;
	picture.needsUpdate = true;

	// Its parts as one shape, or one for each picture (an elk's coat and its antlers); a part with none
	// (eyes, or a whole fish) keeps its plain colour on its points and goes with the first.
	const maps = [ ...new Set( meshes.map( mesh => mesh.material.map ).filter( Boolean ) ) ];
	// (A zebra's picture is never averaged down: its stripes were plain grey from across a field.)
	for ( const map of maps ) { map.anisotropy = 4; if ( spec.stripes ) map.minFilter = LinearFilter; }
	let offset = 0;
	const parts = meshes.map( ( mesh, k ) => {

		const { attributes: from, index } = mesh.geometry, n = from.position.count, same = !! mesh.material.map;
		const part = new BufferGeometry(), position = new Float32Array( n * 3 ), normal = new Float32Array( n * 3 ), uv = new Float32Array( n * 2 ), colour = new Float32Array( n * 3 ), joint = new Uint16Array( n * 4 ), weight = new Float32Array( n * 4 );
		const plain = mesh.material.color;
		for ( let i = 0; i < n; i ++ ) {

			v.fromBufferAttribute( from.position, i ).toArray( position, i * 3 );
			v.fromBufferAttribute( from.normal, i ).toArray( normal, i * 3 );
			uv[ i * 2 ] = same ? from.uv.getX( i ) : - 99;
			uv[ i * 2 + 1 ] = same ? from.uv.getY( i ) : - 99;
			plain.toArray( colour, i * 3 );
			for ( let c = 0; c < 4; c ++ ) {

				joint[ i * 4 + c ] = offset + ( mesh.skeleton ? from.skinIndex.getComponent( i, c ) : 0 );
				weight[ i * 4 + c ] = mesh.skeleton ? from.skinWeight.getComponent( i, c ) : c ? 0 : 1;

			}

		}

		offset += bones[ k ];
		part.setAttribute( 'position', new BufferAttribute( position, 3 ) );
		part.setAttribute( 'normal', new BufferAttribute( normal, 3 ) );
		part.setAttribute( 'uv', new BufferAttribute( uv, 2 ) );
		part.setAttribute( 'color', new BufferAttribute( colour, 3 ) );
		part.setAttribute( 'bones', new BufferAttribute( joint, 4 ) );
		part.setAttribute( 'weights', new BufferAttribute( weight, 4 ) );
		part.setIndex( index ? Array.from( index.array ) : Array.from( { length: n }, ( _, i ) => i ) );
		return { part, map: Math.max( 0, maps.indexOf( mesh.material.map ) ) };

	} );
	for ( const map of maps ) map.colorSpace = SRGBColorSpace;
	for ( const clip of Object.values( clips ) ) delete clip.clip;
	const shapes = ( maps.length ? maps : [ null ] ).map( ( _, k ) => mergeGeometries( parts.filter( one => one.map === k ).map( one => one.part ) ) );
	return { geometry: shapes.length > 1 ? mergeGeometries( shapes, true ) : shapes[ 0 ], picture, maps, clips, holes: meshes.some( mesh => mesh.material.alphaTest > 0 || mesh.material.transparent ) };

}

// `pose`: the movement it's in (its first row and how many), how far through it is (0 to 1), and how
// far over to the second; `next`: the second's the same, and how much of it shows (0 to 1).
const MOVE = /* glsl */`
attribute vec4 bones;
attribute vec4 weights;
attribute vec4 pose;
attribute vec4 next;
uniform highp sampler2D bonePicture;
mat4 boneAt( int bone, int row ) {
	vec4 a = texelFetch( bonePicture, ivec2( bone * 3, row ), 0 ), b = texelFetch( bonePicture, ivec2( bone * 3 + 1, row ), 0 ), c = texelFetch( bonePicture, ivec2( bone * 3 + 2, row ), 0 );
	return mat4( a.x, b.x, c.x, 0.0, a.y, b.y, c.y, 0.0, a.z, b.z, c.z, 0.0, a.w, b.w, c.w, 1.0 );
}
mat4 posedAt( int row ) {
	mat4 sum = boneAt( int( bones.x ), row ) * weights.x;
	if ( weights.y > 0.0 ) sum += boneAt( int( bones.y ), row ) * weights.y;
	if ( weights.z > 0.0 ) sum += boneAt( int( bones.z ), row ) * weights.z;
	if ( weights.w > 0.0 ) sum += boneAt( int( bones.w ), row ) * weights.w;
	return sum;
}
mat4 moment( vec3 of ) {
	float frame = of.z * of.y, whole = floor( frame );
	int first = int( of.x ), many = int( of.y ), at = int( whole ) % many;
	return posedAt( first + at ) * ( 1.0 - frame + whole ) + posedAt( first + ( at + 1 ) % many ) * ( frame - whole );
}
mat4 posed() {
	mat4 now = moment( pose.xyz );
	return pose.w > 0.001 ? now * ( 1.0 - pose.w ) + moment( next.xyz ) * pose.w : now;
}
`;

const WAVES = { up: 'y', side: 'x' };

function paintOf( { picture, maps, holes }, spec, swims, onPhone ) {

	const paint = map => new MeshLambertMaterial( { map, vertexColors: true, color: spec.tint ?? 0xffffff, transparent: swims, alphaTest: holes ? 0.4 : 0, side: holes ? DoubleSide : FrontSide } );
	const wave = WAVES[ spec.wave ];
	const move = ( shader, inDepth ) => {

		shader.uniforms.bonePicture = { value: picture };
		// (A body with no rig: bent along its length, the tail most.)
		const bend = wave ? `{ float back = clamp( 0.5 - transformed.z / ${ spec.length.toFixed( 2 ) }, 0.0, 1.0 ); transformed.${ wave } += sin( next.z * 6.2832 - back * 2.6 ) * back * back * ${ ( spec.length * 0.075 ).toFixed( 3 ) }; }` : '';
		shader.vertexShader = MOVE + shader.vertexShader
			.replace( '#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n\tmat4 body = posed();\n\tobjectNormal = normalize( mat3( body ) * objectNormal );' )
			.replace( '#include <begin_vertex>', `#include <begin_vertex>\n\ttransformed = ( ${ inDepth ? 'posed()' : 'body' } * vec4( transformed, 1.0 ) ).xyz;\n\t${ bend }` );

	};

	const dress = shader => {

		move( shader, false );
		// (A point with no place in the picture keeps its own colour.)
		shader.fragmentShader = shader.fragmentShader.replace( '#include <map_fragment>', '#ifdef USE_MAP\n\tif ( vMapUv.x > - 50.0 ) {\n\t#include <map_fragment>\n\t}\n#endif' );
		if ( ! swims ) return;
		shader.uniforms.seaLevel = SEA.level;
		shader.uniforms.seaTime = SEA.time;
		shader.vertexShader = 'uniform float seaLevel;\nuniform float seaTime;\nvarying float vUnder;\nvarying float vShown;\nvarying vec3 vSwim;\n' + shader.vertexShader
			.replace( '#include <project_vertex>', /* glsl */`
				vec4 swim = modelMatrix * instanceMatrix * vec4( transformed, 1.0 );
				float under = max( 0.0, seaLevel - swim.y );
				// The water's ripples bend what's under them.
				swim.x += sin( seaTime * 2.1 + swim.z * 1.7 ) * min( under, 1.5 ) * 0.035;
				swim.z += sin( seaTime * 1.7 + swim.x * 1.9 ) * min( under, 1.5 ) * 0.035;
				vSwim = swim.xyz;
				vShown = next.w;
				vec4 mvPosition = viewMatrix * swim;
				gl_Position = projectionMatrix * mvPosition;
				vUnder = 0.0;
				if ( under > 0.0 && cameraPosition.y > seaLevel ) {
					// Seen through the surface: how far through the water, and its depth in the picture
					// brought up to where the line of sight goes in (a hair nearer, the nearest of it nearest).
					float down = cameraPosition.y - swim.y, whole = distance( cameraPosition, swim.xyz );
					float share = ( cameraPosition.y - seaLevel ) / down, to = whole * share;
					vUnder = min( whole - to, under * 3.2 );
					float near = max( to - max( to * 0.012, 0.25 ), to * 0.5 ) + min( ( whole - to ) * 0.02, to * 0.004 );
					vec4 lifted = projectionMatrix * viewMatrix * vec4( mix( cameraPosition, swim.xyz, near / whole ), 1.0 );
					gl_Position.z = lifted.z / lifted.w * gl_Position.w;
				}` );
		shader.fragmentShader = 'uniform float seaTime;\nvarying float vUnder;\nvarying float vShown;\nvarying vec3 vSwim;\n' + shader.fragmentShader
			.replace( '#include <opaque_fragment>', /* glsl */`
				if ( vUnder > 0.0 ) {
					// The light that dances on a back near the surface, and the water's own colour over it.
					float dance = sin( vSwim.x * 3.1 + seaTime * 1.9 ) * sin( vSwim.z * 2.7 - seaTime * 1.6 ) + sin( ( vSwim.x + vSwim.z ) * 1.9 + seaTime * 2.3 ) * 0.5;
					outgoingLight *= 1.0 + 0.22 * dance * exp( - vUnder * 0.5 );
					outgoingLight = mix( outgoingLight, outgoingLight * vec3( 0.42, 0.78, 0.86 ), 1.0 - exp( - vUnder * 0.7 ) );
					diffuseColor.a *= 0.94 * exp( - vUnder * 0.17 );
				}
				diffuseColor.a *= vShown;
				#include <opaque_fragment>` );

	};

	const materials = ( maps.length ? maps : [ null ] ).map( paint );
	for ( const material of materials ) material.onBeforeCompile = dress, material.customProgramCacheKey = () => `wild-${ swims }-${ wave ?? '' }-${ wave ? spec.length : 0 }`;
	let depth = null;
	if ( ! swims && ! onPhone ) {

		depth = new MeshDepthMaterial( { depthPacking: RGBADepthPacking } );
		depth.onBeforeCompile = shader => move( shader, true ); // (it has no normals)
		depth.customProgramCacheKey = () => 'wild-depth';

	}

	return { material: materials.length > 1 ? materials : materials[ 0 ], depth };

}

const at = new Vector3(), turned = new Quaternion(), sized = new Vector3(), matrix = new Matrix4();
const yaw = new Quaternion(), lean = new Quaternion(), nod = new Quaternion(), X = new Vector3( 1, 0, 0 ), Y = new Vector3( 0, 1, 0 ), Z = new Vector3( 0, 0, 1 );

// Every animal of a kind, up to `most`: { mesh, begin(), put( animal ), end(), clips }.
export function buildCreatures( id, creature, most, { small = false } = {} ) {

	const spec = KINDS[ id ], swims = spec.does === 'shoal' || spec.does === 'pod', { clips } = creature;
	const { material, depth } = paintOf( creature, spec, swims, small );
	const geometry = creature.geometry.clone();
	const pose = new InstancedBufferAttribute( new Float32Array( most * 4 ), 4 ).setUsage( DynamicDrawUsage ), next = new InstancedBufferAttribute( new Float32Array( most * 4 ), 4 ).setUsage( DynamicDrawUsage );
	geometry.setAttribute( 'pose', pose );
	geometry.setAttribute( 'next', next );
	const mesh = new InstancedMesh( geometry, material, most );
	mesh.name = `wild-${ id }`;
	mesh.instanceMatrix.setUsage( DynamicDrawUsage );
	if ( depth ) mesh.customDepthMaterial = depth;
	mesh.castShadow = !! depth;
	mesh.receiveShadow = ! swims;
	mesh.frustumCulled = false;
	// (After the sea, which is drawn with the see-through things.)
	if ( swims ) mesh.renderOrder = 1;
	mesh.count = 0;
	const first = clips[ Object.keys( clips )[ 0 ] ], still = name => name === 'graze' ? clips.stand : name === 'run' ? clips.walk : null;
	return {
		id, mesh, clips,
		begin() { mesh.count = 0; },
		// animal: { e, n, y, heading, pitch, roll (radians), size, clip, phase, over, clip2, phase2, shown }
		put( animal ) {

			if ( mesh.count >= most ) return;
			const i = mesh.count ++, a = clips[ animal.clip ] ?? still( animal.clip ) ?? first, b = clips[ animal.clip2 ] ?? ( animal.clip2 ? still( animal.clip2 ) ?? first : a );
			yaw.setFromAxisAngle( Y, - animal.heading );
			nod.setFromAxisAngle( X, - ( animal.pitch ?? 0 ) );
			lean.setFromAxisAngle( Z, animal.roll ?? 0 );
			turned.copy( yaw ).multiply( nod ).multiply( lean );
			mesh.setMatrixAt( i, matrix.compose( at.set( - animal.e, animal.y, animal.n ), turned, sized.setScalar( animal.size ?? 1 ) ) );
			pose.setXYZW( i, a.first, a.frames, animal.phase, animal.over ?? 0 );
			next.setXYZW( i, b.first, b.frames, animal.phase2 ?? animal.phase, animal.shown ?? 1 );

		},
		end() {

			mesh.visible = mesh.count > 0;
			if ( ! mesh.count ) return;
			mesh.instanceMatrix.needsUpdate = pose.needsUpdate = next.needsUpdate = true;

		},
		dispose() { mesh.removeFromParent(); geometry.dispose(); for ( const one of [ material ].flat() ) one.dispose(); depth?.dispose(); mesh.dispose(); },
	};

}
