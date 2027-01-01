import { BufferAttribute, BufferGeometry, DoubleSide, DynamicDrawUsage, Group, InstancedBufferAttribute, InstancedBufferGeometry, InstancedMesh, Material, Mesh, MeshLambertMaterial, Quaternion, RepeatWrapping, Sphere, SRGBColorSpace, TextureLoader, Vector3 } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { packed } from './packed.js';
import { SNOW_COLOUR, SNOWFALL } from './snow.js';
import { SWAY_GLSL, WIND } from './wind.js';

// The city's trees and shrubs: real branches with cards of leaves on them (kit/foliage.glb, grown by
// scripts/make-city-foliage.mjs), drawn three ways by how far off each one stands:
//   near   every spray, about 1,700 triangles (a computer only; a phone starts with the next)
//   mid    fewer, bigger sprays, about 300; these throw the shadows too
//   far    one card facing the camera with the tree's own picture on it, taken from three heights
// From one to the next each tree fades over half a second by a fixed speckle, the one coming in where the
// other's going out, so nothing pops (and nothing's left half faded when you stop). The near and mid ones are short lists refilled as the camera moves;
// the far ones are still, one mesh to a square of the city whatever kinds are in it. All of them are cut
// from one picture of leaves and one of far trees.
//
// How the leaves take the light: a crown's normals point out from its middle, so it shades as one round
// soft thing; its inside is darker (worked out when it was grown); and looking toward the sun its light
// comes through the leaves. Shadows on them (a tower's, another tree's) are looked up a corner at a time,
// not a pixel at a time: cheap, and soft.

const TOUCH = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
const KIT = '/cities/kit/foliage';
// ?leaves=0: the plain trees and bushes there were before.
export const LEAVES = typeof location === 'undefined' || new URLSearchParams( location.search ).get( 'leaves' ) !== '0';
// Where near gives way to mid, and mid to far (m, for a tree about 9 m tall; a taller one's further out).
// (Two numbers: it changes coming in at the first and going out at the second, so it doesn't flicker between.)
const NEAR = [ 34, 38 ];
const MID = TOUCH ? [ 38, 42 ] : [ 100, 108 ];
const FADE = 0.5;
// How far off a tree's drawn at all: this many times its height, and no more than FAR (m).
const SPAN = 170, FAR = TOUCH ? 900 : 2100;
const GRID = 24, SQUARE = 400;
// By a road, a tree's boughs are kept this high (m), as cities prune theirs, so they don't hang in the windshield:
// held up by no more than LIFT, and nothing at LEVEL or above is moved.
const CLEAR = 4.6, LIFT = 5, LEVEL = 13;
// (How far they're drawn just now: less where a device can't keep up.)
const REACH = { value: FAR };

// What a kind of tree that's planted (props.js's, looks.js's) can be, with their shares.
export const SORTS = {
	maple: [ [ 'maple', 0.42 ], [ 'linden', 0.36 ], [ 'plane', 0.22 ] ],
	// (And how much of its own height, where it stands in for a kind of another.)
	zelkova: [ [ 'linden', 0.6, 1.12 ], [ 'maple', 0.4, 1.12 ] ],
	bonsai: [ [ 'umbrella', 1, 0.45 ] ],
	// (And its colour, where that's another's too.) Dry country's: junipers, a bush the size of a tree; sagebrush.
	juniper: [ [ 'shrub', 1, 2.1, [ 0.52, 0.5, 0.5 ] ] ],
	sage: [ [ 'shrub', 1, 0.75, [ 1.05, 0.86, 0.95 ] ] ],
	// City trees of the warm world (city-plants.js): glossy dark ones, a camphor, a clipped street fig, a great park fig, a magnolia; a neem.
	camphor: [ [ 'laurel', 1, 1.45, [ 1.14, 1.08, 0.86 ] ] ],
	ficus: [ [ 'laurel', 1, 0.85 ] ],
	fig: [ [ 'laurel', 0.6, 1.6, [ 0.9, 0.92, 0.9 ] ], [ 'banyan', 0.4, 1.15 ] ],
	magnolia: [ [ 'laurel', 1, 1.1, [ 0.88, 0.94, 0.92 ] ] ],
	neem: [ [ 'linden', 1, 1.2, [ 0.86, 0.96, 0.78 ] ] ],
	// The nearly white tree in flower in its colours: ipes yellow, lapachos (and orchid trees) pink, golden showers and tipas, crepe myrtles.
	ipe: [ [ 'trumpet', 1, 1.05, [ 1.35, 1.0, 0.08 ] ] ],
	lapacho: [ [ 'trumpet', 1, 1.05, [ 1.2, 0.4, 0.86 ] ] ],
	shower: [ [ 'trumpet', 1, 1.1, [ 1.15, 0.98, 0.26 ] ] ],
	myrtle: [ [ 'trumpet', 0.45, 0.62, [ 1.2, 0.34, 0.62 ] ], [ 'trumpet', 0.3, 0.6, [ 1.05, 1.0, 1.05 ] ], [ 'trumpet', 0.25, 0.62, [ 0.85, 0.55, 1.1 ] ] ],
	// And the bush in flower in its.
	bougainvillea: [ [ 'flowers', 0.75, 1.5, [ 1.25, 0.14, 0.72 ] ], [ 'flowers', 0.25, 1.4, [ 1.4, 0.42, 0.12 ] ] ],
	oleander: [ [ 'flowers', 0.6, 1.9, [ 1.2, 0.5, 0.72 ] ], [ 'flowers', 0.4, 1.9 ] ],
	hibiscus: [ [ 'flowers', 1, 1.3, [ 1.3, 0.12, 0.12 ] ] ],
	azalea: [ [ 'flowers', 0.5, 0.75, [ 1.25, 0.32, 0.66 ] ], [ 'flowers', 0.3, 0.75, [ 1.1, 1.02, 1.05 ] ], [ 'flowers', 0.2, 0.75, [ 1.3, 0.2, 0.24 ] ] ],
	hydrangea: [ [ 'flowers', 0.55, 0.95, [ 0.55, 0.72, 1.3 ] ], [ 'flowers', 0.25, 0.95, [ 1.15, 0.6, 0.86 ] ], [ 'flowers', 0.2, 0.95 ] ],
	rose: [ [ 'flowers', 0.5, 0.8, [ 1.25, 0.16, 0.22 ] ], [ 'flowers', 0.3, 0.8, [ 1.2, 0.72, 0.76 ] ], [ 'flowers', 0.2, 0.8, [ 1.2, 1.05, 0.7 ] ] ],
	lavender: [ [ 'flowers', 1, 0.55, [ 0.68, 0.5, 1.2 ] ] ],
};

// How far boughs that hang down to `low` (m) are held up to be CLEAR of a car: the lower, the more.
export const heldUp = low => low >= CLEAR ? 0 : Math.min( LIFT, ( CLEAR - low ) / ( 1 - low / LEVEL ) );
// How low a shape hangs, further than r out from its trunk.
export function lowest( { attributes: { position } }, r ) {

	let low = Infinity;
	for ( let i = 0; i < position.count; i ++ ) if ( position.getY( i ) < low && Math.hypot( position.getX( i ), position.getZ( i ) ) > r ) low = position.getY( i );
	return low;

}

let loading = null;

// The kinds, their materials and pictures; null if they can't be had (?leaves=0, or the files don't load),
// and then props.js's plain ones stand instead.
export function loadFoliage() {

	if ( ! LEAVES ) return Promise.resolve( null );
	loading ??= Promise.all( [
		packed( new GLTFLoader().setMeshoptDecoder( MeshoptDecoder ), { small: TOUCH } ).loadAsync( `${ KIT }.glb` ),
		new TextureLoader().loadAsync( `${ KIT }${ TOUCH ? '-small' : '' }.webp` ),
		new TextureLoader().loadAsync( `${ KIT }-far${ TOUCH ? '-small' : '' }.webp` ),
	] ).then( ( [ gltf, leaves, far ] ) => {

		for ( const map of [ leaves, far ] ) {

			map.flipY = false;
			map.colorSpace = SRGBColorSpace;
			map.anisotropy = TOUCH ? 1 : 4;

		}
		leaves.wrapT = RepeatWrapping;
		const { order, sizes, columns, rows } = gltf.scene.userData;
		const kinds = {};
		gltf.scene.updateMatrixWorld( true );
		for ( const [ index, name ] of order.entries() ) {

			const shape = node => {

				// (The file's points are packed as whole numbers its nodes scale back: unpacked here.)
				let mesh = null;
				gltf.scene.getObjectByName( node ).traverse( o => { if ( o.isMesh ) mesh = o; } );
				const from = mesh.geometry, count = from.attributes.position.count, geometry = new BufferGeometry(), v = new Vector3();
				const position = new Float32Array( count * 3 ), normal = new Float32Array( count * 3 ), uv = new Float32Array( count * 2 );
				for ( let i = 0; i < count; i ++ ) {

					v.fromBufferAttribute( from.attributes.position, i ).applyMatrix4( mesh.matrixWorld ).toArray( position, i * 3 );
					v.fromBufferAttribute( from.attributes.normal, i ).normalize().toArray( normal, i * 3 );
					uv[ i * 2 ] = from.attributes.uv.getX( i );
					uv[ i * 2 + 1 ] = from.attributes.uv.getY( i ) * 8;

				}
				geometry.setAttribute( 'position', new BufferAttribute( position, 3 ) );
				geometry.setAttribute( 'normal', new BufferAttribute( normal, 3 ) );
				geometry.setAttribute( 'uv', new BufferAttribute( uv, 2 ) );
				geometry.setAttribute( 'shade', from.attributes._shade );
				geometry.setIndex( from.index );
				geometry.computeBoundingSphere();
				return geometry;

			};
			const mid = shape( `${ name }_mid` );
			kinds[ name ] = { index, ...sizes[ name ], near: TOUCH ? mid : shape( name ), mid };

		}
		const box = new Float32Array( order.length * 2 );
		for ( const { index, wide, top } of Object.values( kinds ) ) { box[ index * 2 ] = wide; box[ index * 2 + 1 ] = top; }
		return {
			kinds, leaves,
			leafy: leafMaterial( leaves ),
			far: farMaterial( far, { box, columns, rows } ),
		};

	} ).catch( err => {

		console.warn( 'City Drive: no leafy trees, the plain ones instead', err );
		return null;

	} );
	return loading;

}

// Speckle: which pixels of a fading tree are drawn (the same for the one coming in and the one going out).
const SPECKLE = /* glsl */`
varying vec2 vKeep;
float speckle( vec2 p ) { return fract( 52.9829189 * fract( dot( p, vec2( 0.06711056, 0.00583715 ) ) ) ); }
`;

// How much of the sun reaches a corner of a crown: the shadow map looked up round a spot a little toward
// the sun from it (so a crown isn't blotched by its own nearest leaves: its own shade is its normals').
const SUNLIT_PARS = /* glsl */`
varying float vSunlit;
#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
	#ifdef SHADOWMAP_TYPE_PCF
		uniform sampler2DShadow directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];
	#else
		uniform sampler2D directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	float sunAt( vec3 world, vec3 outward ) {
		// (Which way the sun is, from the shadow map's own matrix: its depth's slope.)
		vec3 sunward = - normalize( vec3( directionalShadowMatrix[ 0 ][ 0 ].z, directionalShadowMatrix[ 0 ][ 1 ].z, directionalShadowMatrix[ 0 ][ 2 ].z ) );
		vec4 c = directionalShadowMatrix[ 0 ] * vec4( world + outward * 0.6 + sunward * 2.4, 1.0 );
		c.xyz /= c.w;
		c.z -= 0.0045;
		if ( c.x < 0.01 || c.x > 0.99 || c.y < 0.01 || c.y > 0.99 || c.z > 1.0 ) return 1.0;
		float lit = 0.0;
		for ( int i = 0; i < 5; i ++ ) {
			vec2 at = c.xy + vec2( i == 1 ? 1.0 : i == 2 ? - 1.0 : 0.0, i == 3 ? 1.0 : i == 4 ? - 1.0 : 0.0 ) * 0.0075;
			#ifdef SHADOWMAP_TYPE_PCF
				lit += textureLod( directionalShadowMap[ 0 ], vec3( at, c.z ), 0.0 );
			#else
				lit += step( c.z, textureLod( directionalShadowMap[ 0 ], at, 0.0 ).r );
			#endif
		}
		return lit / 5.0;
	}
#else
	float sunAt( vec3 world, vec3 outward ) { return 1.0; }
#endif
`;

// The light on leaves, for near, mid and far alike: the sun's share (vSunlit), and its light through them.
const LEAF_LIGHT = /* glsl */`
#if NUM_DIR_LIGHTS > 0
	{
		vec3 sunward = directionalLights[ 0 ].direction;
		float behind = max( dot( - geometryViewDir, sunward ), 0.0 );
		// (Through a leaf: from the far side of the crown, most when it's between you and the sun.)
		float through = 0.16 * max( 0.35 - dot( normal, sunward ), 0.0 ) + 0.5 * behind * behind * behind * ( 0.35 + 0.65 * leafShade );
		reflectedLight.directDiffuse *= vSunlit;
		reflectedLight.directDiffuse += directionalLights[ 0 ].color * vSunlit * leafy * through * diffuseColor.rgb * vec3( 1.25, 1.2, 0.55 ) * RECIPROCAL_PI;
	}
#endif
#include <lights_fragment_end>
`;
const CROWN_NORMAL = 'vec3 normal = normalize( vNormal );\nvec3 nonPerturbedNormal = normal;';

// The leaves' and bark's own material, near and mid (and for one falling tree by itself).
function leafMaterial( map ) {

	const material = new MeshLambertMaterial( { map, side: DoubleSide, alphaTest: 0.42 } );
	// (A phone's own screen smooths edges by the picture's alpha; a computer's picture is smoothed after.)
	if ( TOUCH ) material.alphaToCoverage = true;
	material.name = 'foliage';
	material.onBeforeCompile = shader => {

		Object.assign( shader.uniforms, { windTime: WIND.time, windPush: WIND.push, windSpeed: WIND.speed }, SNOWFALL );
		shader.vertexShader = shader.vertexShader
			.replace( '#include <common>', `#include <common>
${ SWAY_GLSL }
uniform float snowLaid;
varying float vSnowed;
// (Its colour: how dark it is there, over the picture's; a: 1 a leaf, 0 bark.)
attribute vec4 shade;
#ifdef USE_INSTANCING
	// (The tree's own tint, half its value; and which share of the speckle it's drawn on, from and to, then how snowy it is.)
	attribute vec4 own;
	attribute vec4 keep;
#endif
varying vec4 vShade;
varying float vInside;
${ SPECKLE }` )
			.replace( '#include <shadowmap_pars_vertex>', `#include <shadowmap_pars_vertex>\n${ SUNLIT_PARS }` )
			.replace( '#include <begin_vertex>', `#include <begin_vertex>
mat4 leafWorld = modelMatrix;
vec3 ownTint = vec3( 1.0 );
vKeep = vec2( 0.0, 1.0 );
#ifdef USE_INSTANCING
	leafWorld = modelMatrix * instanceMatrix;
	ownTint = own.rgb * 2.0;
	vKeep = keep.xy;
#endif
#ifdef USE_INSTANCING
	// (By a road, the boughs that hang low are held up off the lanes: all of them away from the trunk, less the higher they are.)
	if ( own.a > 0.0 ) {
		float treeScale = length( leafWorld[ 1 ].xyz );
		transformed.y += own.a * ${ LIFT.toFixed( 1 ) } * smoothstep( 0.4, 2.0, length( transformed.xz ) * treeScale ) * max( 0.0, 1.0 - transformed.y * treeScale / ${ LEVEL.toFixed( 1 ) } ) / treeScale;
	}
#endif
transformed = windSway( transformed, leafWorld, 1.0, shade.a );
// (Its darks softer the further off it is, on the way to the far picture's, which has them mixed together.)
float softer = 0.42 * shade.a * smoothstep( 35.0, 105.0, distance( leafWorld[ 3 ].xyz, cameraPosition ) );
vShade = vec4( mix( shade.rgb, vec3( 0.95 ), softer ) * mix( vec3( 1.0 ), ownTint, shade.a ), shade.a );
vInside = shade.g;
// Snow lies on what faces up, and least deep in the crown.
float snowy = snowLaid;
#ifdef USE_INSTANCING
	snowy = max( snowy, keep.z );
#endif
vSnowed = snowy * smoothstep( -0.30, 0.55, normalize( mat3( leafWorld ) * objectNormal ).y ) * mix( 0.3, 1.0, smoothstep( 0.35, 0.8, shade.g ) ) * ( 0.35 + 0.65 * shade.a );` )
			.replace( '#include <project_vertex>', `#include <project_vertex>
vSunlit = sunAt( ( leafWorld * vec4( transformed, 1.0 ) ).xyz, normalize( mat3( leafWorld ) * objectNormal ) );` );
		shader.fragmentShader = shader.fragmentShader
			.replace( '#include <common>', `#include <common>
varying vec4 vShade;
varying float vInside;
varying float vSunlit;
varying float vSnowed;
${ SPECKLE }` )
			.replace( '#include <map_fragment>', `
{ float s = speckle( gl_FragCoord.xy ); if ( s < vKeep.x || s >= vKeep.y ) discard; }
vec4 leafTexel = texture2D( map, vMapUv );
// (Leaves shrink out of a picture's small copies: their edge is let out the smaller the copy, or a crown
// thins as it gets further off.)
vec2 mapSize = vec2( textureSize( map, 0 ) ), leafDx = dFdx( vMapUv ) * mapSize, leafDy = dFdy( vMapUv ) * mapSize;
float leafMip = max( 0.0, 0.5 * log2( max( dot( leafDx, leafDx ), dot( leafDy, leafDy ) ) ) );
diffuseColor.a = vShade.a > 0.5 ? min( 1.0, leafTexel.a * ( 1.0 + 0.28 * min( leafMip, 5.0 ) ) ) : 1.0;
// (A card seen nearly edge on is a smear of its picture: it fades out.)
vec3 cardFace = cross( dFdx( vViewPosition ), dFdy( vViewPosition ) );
float edgeOn = abs( dot( normalize( cardFace + vec3( 0.0, 0.0, 1e-12 ) ), normalize( vViewPosition ) ) );
diffuseColor.a *= mix( 1.0, smoothstep( 0.04, 0.22, edgeOn ), vShade.a );
// (Real leaves are a greyer green than the picture's.)
diffuseColor.rgb *= mix( leafTexel.rgb, vec3( dot( leafTexel.rgb, vec3( 0.3, 0.6, 0.1 ) ) ), 0.17 * vShade.a ) * vShade.rgb;
if ( vSnowed > 0.0 ) diffuseColor.rgb = mix( diffuseColor.rgb, ${ SNOW_COLOUR } * ( 0.55 + 0.45 * vInside ), smoothstep( 0.25, 0.75, vSnowed + ( leafTexel.g - 0.45 ) * 0.5 ) * 0.9 );
float leafy = vShade.a, leafShade = vInside;` )
			// (The normals are the crown's, whichever side of a card you see.)
			.replace( '#include <normal_fragment_begin>', CROWN_NORMAL )
			.replace( '#include <lights_fragment_end>', LEAF_LIGHT );

	};
	material.customProgramCacheKey = () => 'foliage2';
	// (A copy for one falling tree, impacts.js's: the same shader, not three.js's plain one.)
	material.clone = () => Object.assign( Material.prototype.clone.call( material ), { onBeforeCompile: material.onBeforeCompile, customProgramCacheKey: material.customProgramCacheKey } );
	return material;

}

// The far trees' material: a card facing the camera, its picture the two nearest of the three heights it
// was taken from, mixed.
function farMaterial( map, { box, columns, rows } ) {

	const material = new MeshLambertMaterial( { map, alphaTest: 0.4 } );
	if ( TOUCH ) material.alphaToCoverage = true;
	material.name = 'foliage-far';
	const f = n => Number( n ).toFixed( 4 );
	material.onBeforeCompile = shader => {

		Object.assign( shader.uniforms, { treeBox: { value: box }, treeReach: REACH }, SNOWFALL );
		shader.vertexShader = shader.vertexShader
			.replace( '#include <common>', `#include <common>
// (place: where it stands and its scale; look: its tint, half its value, and its kind.)
attribute vec4 place;
attribute vec4 look;
// (How far its nearer self has faded in, in its place.)
attribute float gone;
// (And how snowy it is.)
attribute float snow;
uniform float snowLaid;
varying float vSnowed;
uniform float treeReach;
uniform vec2 treeBox[ ${ box.length / 2 } ];
varying vec4 vFrames;
varying float vFrame;
varying vec3 vOwn;
${ SPECKLE }` )
			.replace( '#include <uv_vertex>', 'vMapUv = uv;' )
			.replace( '#include <beginnormal_vertex>', `
int treeKind = int( look.a * 255.0 + 0.5 );
vec2 treeSize = treeBox[ treeKind ] * place.w;
vec3 treeFoot = place.xyz + modelMatrix[ 3 ].xyz, treeMid = treeFoot + vec3( 0.0, treeSize.y * 0.5, 0.0 );
vec3 toEye = normalize( cameraPosition - treeMid + vec3( 0.0, 0.0, 0.001 ) );
vec3 treeRight = normalize( vec3( toEye.z, 0.0, - toEye.x ) + vec3( 1e-5, 0.0, 0.0 ) ), treeUp = cross( toEye, treeRight );
float rise = clamp( asin( clamp( toEye.y, - 1.0, 1.0 ) ), 0.0, 1.2217 );
float halfTall = cos( rise ) * treeSize.y * 0.5 + sin( rise ) * treeSize.x;
// Rounded like the crown it's a picture of, its middle a little above the tree's own.
vec3 objectNormal = normalize( treeRight * position.x * 1.15 + treeUp * ( position.y - 0.15 ) * 1.05 + toEye * 0.55 );` )
			.replace( '#include <begin_vertex>', `
vec3 transformed = treeMid + treeRight * position.x * treeSize.x + treeUp * position.y * halfTall - modelMatrix[ 3 ].xyz;
float lastSeen = min( treeReach, treeSize.y * ${ f( SPAN ) } );
vKeep = vec2( gone, 1.0 - smoothstep( lastSeen * 0.8, lastSeen, distance( treeFoot, cameraPosition ) ) );
// Which of its two sides, and whether it's turned round: its own, by where it stands.
float side = step( 0.5, fract( ( place.x + place.z ) * 0.37 ) ), turned = fract( ( place.x - place.z ) * 0.53 ) < 0.5 ? - 1.0 : 1.0;
float height3 = rise / 0.6109, lower = min( floor( height3 ), 1.0 ), first = float( treeKind * 6 ) + side * 3.0 + lower;
vFrame = clamp( height3 - lower, 0.0, 1.0 );
vec2 across = vec2( position.x * turned * 0.5 + 0.5, 0.5 - position.y * 0.5 ) * 0.985 + 0.0075;
vec2 cell = vec2( mod( first, ${ f( columns ) } ), floor( first / ${ f( columns ) } ) );
vFrames = vec4( cell + across, cell + vec2( 1.0, 0.0 ) + across ) / vec4( ${ f( columns ) }, ${ f( rows ) }, ${ f( columns ) }, ${ f( rows ) } );
vOwn = look.rgb * 2.0 * mix( 0.94, 0.8, rise / 1.2217 );
// (On the top of it seen from beside, all over from above: as the near ones have it.)
vSnowed = max( snow, snowLaid ) * mix( 0.55 + 0.4 * position.y, 0.86, smoothstep( 0.0, 0.9, rise ) );` )
			.replace( '#include <project_vertex>', `#include <project_vertex>
if ( vKeep.x >= vKeep.y || place.w <= 0.0 ) gl_Position = vec4( 2.0, 2.0, 2.0, 1.0 );` );
		shader.fragmentShader = shader.fragmentShader
			.replace( '#include <common>', `#include <common>
varying vec4 vFrames;
varying float vFrame;
varying vec3 vOwn;
varying float vSnowed;
${ SPECKLE }` )
			.replace( '#include <map_fragment>', `
float treeSpeckle = speckle( gl_FragCoord.xy );
if ( treeSpeckle < vKeep.x || treeSpeckle >= vKeep.y ) discard;
vec2 mapSize = vec2( textureSize( map, 0 ) ), treeDx = dFdx( vFrames.xy ) * mapSize, treeDy = dFdy( vFrames.xy ) * mapSize;
float treeMip = max( 0.0, 0.5 * log2( max( dot( treeDx, treeDx ), dot( treeDy, treeDy ) ) ) );
${ TOUCH ? 'vec4 treeTexel = textureGrad( map, vFrame > 0.5 ? vFrames.zw : vFrames.xy, dFdx( vFrames.xy ), dFdy( vFrames.xy ) );' : 'vec4 treeTexel = mix( texture2D( map, vFrames.xy ), texture2D( map, vFrames.zw ), vFrame );' }
diffuseColor.a = min( 1.0, treeTexel.a * ( 1.0 + 0.22 * min( treeMip, 4.0 ) ) );
diffuseColor.rgb *= mix( treeTexel.rgb, vec3( dot( treeTexel.rgb, vec3( 0.3, 0.6, 0.1 ) ) ), 0.17 ) * vOwn;
// (Snow on what stands out light in its picture, whatever green it is: against what it's like round there.)
if ( vSnowed > 0.0 ) {
	vec3 grey = vec3( 0.3, 0.6, 0.1 );
	float stands = smoothstep( 0.55, 1.35, dot( treeTexel.rgb, grey ) / max( 0.008, dot( textureLod( map, vFrames.xy, 4.5 ).rgb, grey ) ) );
	diffuseColor.rgb = mix( diffuseColor.rgb, ${ SNOW_COLOUR } * ( 0.62 + 0.38 * stands ), vSnowed * ( 0.3 + 0.7 * stands ) );
}
float leafy = 1.0, leafShade = 0.7, vSunlit = 1.0;` )
			.replace( '#include <normal_fragment_begin>', CROWN_NORMAL )
			.replace( '#include <lights_fragment_end>', LEAF_LIGHT );

	};
	material.customProgramCacheKey = () => 'foliage-far2';
	return material;

}

const part = x => x - Math.floor( x );
const toward = ( x, to, step ) => x < to ? Math.min( to, x + step ) : Math.max( to, x - step );

const ROOTS = 5;

// The trees of one part of the map (the city's own square, or one joined on: outskirts.js): add each,
// build them, then update as the camera moves.
export class Planting {

	constructor( foliage ) {

		this.foliage = foliage;
		this.group = new Group();
		this.group.name = 'foliage';
		this.list = [];
		this.parts = {};
		this.lists = {};
		// (Those drawn near or mid just now.)
		this.close = new Set();
		// Whether there's a roadway within r m of (x, z): props.js says.
		this.byRoad = null;
		// How white with snow the ground is at (x, z), 0 to 1: props.js says, where there's any.
		this.snowAt = null;
		// (How low each kind and size of tree hangs: liftOf's.)
		this.lows = {};

	}

	static has( foliage, kind ) { return !! foliage?.kinds[ SORTS[ kind ]?.[ 0 ][ 0 ] ?? kind ]; }

	// A tree at (x, y, z) of the scene, turned by `turn`, `scale` times its kind's own height. The number it
	// gives back is the tree's, for `handle`.
	add( kind, x, y, z, turn, scale ) {

		// (The same tree the same sort, size and colour each time, by where it stands.)
		const a = part( Math.sin( x * 12.9898 + z * 78.233 ) * 43758.5453 ), b = part( Math.sin( x * 39.346 + z * 11.135 ) * 24634.6345 );
		let name = kind, as = 1, own = null;
		if ( SORTS[ kind ] ) { let r = b; for ( const [ sort, share, high = 1, colour = null ] of SORTS[ kind ] ) { name = sort; as = high; own = colour; if ( ( r -= share ) < 0 ) break; } }
		// (A banyan lets roots down from its boughs, up to 5 m out: by a road they stood in the lanes. There it's a fig kept trimmed.)
		if ( name === 'banyan' && this.byRoad?.( x, z, ROOTS * scale * as ) ) { name = 'laurel'; as *= 1.4; own = [ 0.9, 0.92, 0.9 ]; }
		// No two quite the same green: each a little lighter or darker, warmer or cooler.
		const light = 0.78 + a * 0.44, warm = ( part( b * 7.3 ) - 0.5 ) * 0.24;
		this.list.push( { name, x, y, z, turn, scale: scale * as, tint: [ light * ( 1 + warm ), light, light * ( 1 - warm ) ].map( ( c, k ) => own ? c * own[ k ] : c ), hidden: false, near: 0, mid: 0, nearTo: 0, midTo: 0 } );
		return this.list.length - 1;

	}

	// What a tree that's knocked over is drawn with while it falls (impacts.js).
	partsOf( i ) {

		const { name } = this.list[ i ];
		return this.parts[ name ] ??= [ { geometry: this.foliage.kinds[ name ].near, material: this.foliage.leafy } ];

	}

	build() {

		const { kinds, far } = this.foliage;
		this.grid = new Map();
		const squares = new Map();
		this.list.forEach( ( tree, i ) => {

			const key = `${ Math.floor( tree.x / GRID ) },${ Math.floor( tree.z / GRID ) }`;
			if ( ! this.grid.has( key ) ) this.grid.set( key, [] );
			this.grid.get( key ).push( i );
			const square = `${ Math.floor( tree.x / SQUARE ) },${ Math.floor( tree.z / SQUARE ) }`;
			if ( ! squares.has( square ) ) squares.set( square, [] );
			squares.get( square ).push( i );
			tree.big = Math.min( 1.7, Math.max( 0.5, kinds[ tree.name ].top * tree.scale / 9 ) );

		} );
		this.squares = [];
		for ( const list of squares.values() ) {

			const geometry = new InstancedBufferGeometry(), n = list.length;
			geometry.setAttribute( 'position', new BufferAttribute( new Float32Array( [ - 1, - 1, 0, 1, - 1, 0, - 1, 1, 0, 1, 1, 0 ] ), 3 ) );
			geometry.setAttribute( 'normal', new BufferAttribute( new Float32Array( [ 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1 ] ), 3 ) );
			geometry.setAttribute( 'uv', new BufferAttribute( new Float32Array( [ 0, 1, 1, 1, 0, 0, 1, 0 ] ), 2 ) );
			geometry.setIndex( [ 0, 1, 2, 2, 1, 3 ] );
			const place = new Float32Array( n * 4 ), look = new Uint8Array( n * 4 ), snow = new Uint8Array( n );
			let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = - 1e9, y1 = - 1e9, z1 = - 1e9, tallest = 0;
			list.forEach( ( id, i ) => {

				const tree = this.list[ id ], kind = kinds[ tree.name ], tall = kind.top * tree.scale;
				place.set( [ tree.x, tree.y, tree.z, tree.scale ], i * 4 );
				look.set( [ ...tree.tint.map( c => Math.min( 255, c * 127.5 ) ), kind.index ], i * 4 );
				tallest = Math.max( tallest, tall );
				x0 = Math.min( x0, tree.x ); x1 = Math.max( x1, tree.x ); z0 = Math.min( z0, tree.z ); z1 = Math.max( z1, tree.z ); y0 = Math.min( y0, tree.y ); y1 = Math.max( y1, tree.y + tall );
				snow[ i ] = tree.snow = 255 * ( this.snowAt?.( tree.x, tree.z ) ?? 0 );
				tree.in = geometry;
				tree.at = i;

			} );
			geometry.setAttribute( 'place', new InstancedBufferAttribute( place, 4 ) );
			geometry.setAttribute( 'look', new InstancedBufferAttribute( look, 4, true ) );
			geometry.setAttribute( 'gone', new InstancedBufferAttribute( new Uint8Array( n ), 1, true ) );
			geometry.setAttribute( 'snow', new InstancedBufferAttribute( snow, 1, true ) );
			geometry.instanceCount = n;
			const middle = new Vector3( ( x0 + x1 ) / 2, ( y0 + y1 ) / 2, ( z0 + z1 ) / 2 ), radius = Math.hypot( x1 - x0, y1 - y0, z1 - z0 ) / 2 + tallest * 0.6;
			geometry.boundingSphere = new Sphere( middle, radius );
			const mesh = new Mesh( geometry, far );
			mesh.raycast = () => {};
			this.group.add( mesh );
			this.squares.push( { mesh, middle, radius, seen: Math.min( FAR, tallest * SPAN ) } );

		}

	}

	// What impacts.js hides and stands up again, as if it were an instanced mesh of one kind.
	get handle() {

		const { list } = this, q = new Quaternion(), s = new Vector3(), p = new Vector3(), up = new Vector3( 0, 1, 0 );
		return this.asMesh ??= {
			getMatrixAt: ( i, matrix ) => matrix.compose( p.set( list[ i ].x, list[ i ].y, list[ i ].z ), q.setFromAxisAngle( up, list[ i ].turn ), s.setScalar( list[ i ].scale ) ),
			setMatrixAt: ( i, matrix ) => this.hide( i, Math.abs( matrix.elements[ 0 ] ) + Math.abs( matrix.elements[ 2 ] ) < 1e-6 ),
			tintAt: i => list[ i ].tint,
			instanceMatrix: { addUpdateRange() {}, needsUpdate: false },
		};

	}

	hide( i, hidden ) {

		const tree = this.list[ i ];
		if ( tree.hidden === hidden ) return;
		tree.hidden = hidden;
		const { place } = tree.in.attributes;
		place.setW( tree.at, hidden ? 0 : tree.scale );
		place.addUpdateRange( tree.at * 4, 4 );
		place.needsUpdate = true;
		this.stale = true;

	}

	// Which trees are drawn near and mid, round the camera (its place in this square's own frame), looked
	// over again when it's moved a little; then each fading toward how it should be; and the lists filled.
	update( camera, reach = FAR ) {

		// (Squares joined on don't say: the city's own does for them all.)
		if ( Number.isFinite( reach ) ) REACH.value = Math.min( FAR, reach );
		const eye = camera.position, e = camera.matrixWorld?.elements, now = performance.now();
		const dt = Math.min( 0.1, ( now - ( this.at ?? now ) ) / 1000 );
		this.at = now;
		for ( const { mesh, middle, radius, seen } of this.squares ) mesh.visible = middle.distanceTo( eye ) - radius < Math.min( seen, REACH.value );
		const fx = e ? - e[ 8 ] : 0, fz = e ? - e[ 10 ] : 0, flat = Math.hypot( fx, fz );
		const moved = this.was ? this.was.distanceTo( eye ) : Infinity;
		let changed = this.stale || fx * this.fx + fz * this.fz < 0.985 * flat * Math.hypot( this.fx, this.fz ) - 1e-6;
		this.stale = false;
		if ( moved > 1.5 ) {

			( this.was ??= new Vector3() ).copy( eye );
			changed = true;
			const cells = Math.ceil( ( MID[ 0 ] * 1.7 + 3 ) / GRID ), cx = Math.floor( eye.x / GRID ), cz = Math.floor( eye.z / GRID );
			for ( let i = - cells; i <= cells; i ++ ) for ( let k = - cells; k <= cells; k ++ ) for ( const id of this.grid.get( `${ cx + i },${ cz + k }` ) ?? [] ) {

				const tree = this.list[ id ];
				if ( ! tree.midTo && Math.hypot( tree.x - eye.x, tree.y - eye.y, tree.z - eye.z ) < MID[ 0 ] * tree.big ) { tree.midTo = 1; this.close.add( tree ); }

			}
			for ( const tree of this.close ) {

				const away = Math.hypot( tree.x - eye.x, tree.y - eye.y, tree.z - eye.z ) / tree.big;
				if ( away > MID[ 1 ] ) tree.midTo = 0;
				tree.nearTo = ! TOUCH && away < NEAR[ tree.nearTo ? 1 : 0 ] ? 1 : 0;

			}

		}
		// (Straight there, not faded, at the start or after a jump across town.)
		const step = moved > 60 ? 1 : dt / FADE;
		for ( const tree of this.close ) {

			if ( tree.near !== tree.nearTo ) { tree.near = toward( tree.near, tree.nearTo, step ); changed = true; }
			if ( tree.mid === tree.midTo ) continue;
			tree.mid = toward( tree.mid, tree.midTo, step );
			changed = true;
			const { gone } = tree.in.attributes;
			gone.array[ tree.at ] = tree.mid * 255;
			gone.addUpdateRange( tree.at, 1 );
			gone.needsUpdate = true;
			if ( ! tree.mid && ! tree.midTo ) { tree.near = tree.nearTo = 0; this.close.delete( tree ); }

		}
		if ( ! changed ) return;
		this.fx = fx;
		this.fz = fz;
		for ( const l of Object.values( this.lists ) ) l.count = 0;
		for ( const tree of this.close ) {

			if ( tree.hidden ) continue;
			// (All of them for the shadows; the near ones only where they could be seen.)
			this.put( 'mid', tree, tree.near, tree.mid );
			const dx = tree.x - eye.x, dz = tree.z - eye.z, d = Math.hypot( dx, dz );
			if ( tree.near && ( d < 16 || flat < 0.5 || dx * fx + dz * fz > - 0.15 * d * flat ) ) this.put( 'near', tree, 0, Math.min( tree.near, tree.mid ) );

		}
		for ( const l of Object.values( this.lists ) ) {

			l.mesh.visible = l.count > 0;
			l.mesh.count = l.count;
			if ( ! l.count ) continue;
			for ( const [ attribute, each ] of [ [ l.mesh.instanceMatrix, 16 ], [ l.own, 4 ], [ l.keep, 4 ] ] ) {

				attribute.clearUpdateRanges();
				attribute.addUpdateRange( 0, l.count * each );
				attribute.needsUpdate = true;

			}

		}

	}

	// How far up its low boughs are held (m): none where it doesn't reach over a road.
	liftOf( { name, x, z, scale } ) {

		const { wide, mid } = this.foliage.kinds[ name ];
		if ( wide * scale < 2 || ! this.byRoad?.( x, z, wide * scale ) ) return 0;
		// (Looked up once for each size of a kind, to the nearest fifth.)
		const size = Math.max( 1, Math.round( scale * 5 ) ), key = `${ name }:${ size }`;
		return heldUp( ( this.lows[ key ] ??= lowest( mid, 10 / size ) ) * scale );

	}

	put( level, tree, from, to ) {

		const key = `${ tree.name }:${ level }`;
		let l = this.lists[ key ];
		if ( ! l || l.count >= l.room ) l = this.grow( key, tree.name, level, l );
		const i = l.count ++, c = Math.cos( tree.turn ) * tree.scale, s = Math.sin( tree.turn ) * tree.scale;
		const m = l.mesh.instanceMatrix.array, o = i * 16;
		m[ o ] = m[ o + 10 ] = c;
		m[ o + 2 ] = - s;
		m[ o + 8 ] = s;
		m[ o + 5 ] = tree.scale;
		m[ o + 12 ] = tree.x;
		m[ o + 13 ] = tree.y;
		m[ o + 14 ] = tree.z;
		m[ o + 15 ] = 1;
		for ( let k = 0; k < 3; k ++ ) l.own.array[ i * 4 + k ] = Math.min( 255, tree.tint[ k ] * 127.5 );
		l.own.array[ i * 4 + 3 ] = 255 * ( tree.lift ??= this.liftOf( tree ) ) / LIFT;
		l.keep.array[ i * 4 ] = from * 255;
		l.keep.array[ i * 4 + 1 ] = to * 255;
		l.keep.array[ i * 4 + 2 ] = tree.snow;

	}

	// Room for twice as many of a kind (what's already in it copied over).
	grow( key, name, level, from ) {

		const room = from ? from.room * 2 : 32, shape = this.foliage.kinds[ name ][ level ];
		const geometry = new BufferGeometry();
		for ( const [ k, attribute ] of Object.entries( shape.attributes ) ) geometry.setAttribute( k, attribute );
		geometry.setIndex( shape.index );
		const own = new InstancedBufferAttribute( new Uint8Array( room * 4 ), 4, true ).setUsage( DynamicDrawUsage );
		const keep = new InstancedBufferAttribute( new Uint8Array( room * 4 ), 4, true ).setUsage( DynamicDrawUsage );
		geometry.setAttribute( 'own', own );
		geometry.setAttribute( 'keep', keep );
		const mesh = new InstancedMesh( geometry, this.foliage.leafy, room );
		mesh.instanceMatrix.array.fill( 0 );
		mesh.instanceMatrix.setUsage( DynamicDrawUsage );
		mesh.frustumCulled = false;
		mesh.raycast = () => {};
		mesh.castShadow = level === 'mid' && ! TOUCH;
		if ( from ) {

			mesh.instanceMatrix.array.set( from.mesh.instanceMatrix.array );
			own.array.set( from.own.array );
			keep.array.set( from.keep.array );
			this.group.remove( from.mesh );
			from.mesh.dispose();

		}
		this.group.add( mesh );
		return this.lists[ key ] = { mesh, own, keep, room, count: from?.count ?? 0 };

	}

}
