import {
	Box3, Color, MeshDepthMaterial, NearestFilter, OrthographicCamera, RGBADepthPacking, Scene, Sphere, Vector3, Vector4,
	WebGLRenderTarget, Matrix4,
} from 'three';

// The vehicle's own shadow, cast by the sun (2026-12-14, Tom: "the shadow physics is kind of bad").
// Before, a soft dark patch the size of its box sat straight under it whatever the sun did: the wrong
// way at any time but noon, a box for a motorbike, and stuck under it on a jump. Now the sun casts it.
//
// Each frame the vehicle alone is drawn from the sun (an orthographic camera looking down the sun's
// way, just big enough round it) into a small depth picture. Whatever is drawn after looks itself up
// in that picture: a point of the ground with the vehicle between it and the sun is in its shadow.
// So it's the vehicle's real shape, lies where the sun puts it (long and off to one side at sunset,
// up a wall or a kerb, down a hill), and it's sharp where the wheels meet the road and softer the
// further the ground is from what casts it, as the sun is half a degree across (a plane's shadow on
// the ground far below is a blur). Google's tiles and the other worlds' ground take it
// (patchTileShadow, sunShadowGlsl); nothing else is drawn twice, and off the patch of ground round
// the vehicle the test is one comparison.

// The depth picture's size (texels): the vehicle fits in it with a margin, so a car is a centimetre
// or so a texel; less on a phone, which a car's shadow doesn't need.
const SIZE = { full: 1024, phone: 512 };
// Room round the vehicle in the picture (a share of its radius), so its softest edge isn't cut.
const MARGIN = 1.35;
// How far (m) from the vehicle along the sun's way the shadow is looked for (a plane's, on the ground
// far below and off to one side when the sun is low), and the share of that over which it fades out.
const REACH = 1600;
const REACH_FADE = 0.35;
// The sun's angular size (rad): the penumbra widens by this much per metre between the vehicle and
// the ground, and the softness it has even right at the wheels (m).
const SUN_SIZE = 0.0093;
const SOFT = 0.025;
// Past where the penumbra is as wide as what casts it, the sun shows round it and no shadow is left
// (a car's goes some 200 m off, a person's 70). Taken as this share of the picture's middle, which is
// its widest; the shadow fades out from FADE_FROM of the way there (2026-12-15: before, it was kept
// sharp and dark out to REACH, so at a low sun a car-shaped blot lay on a hillside or a building
// hundreds of metres off).
const THIN = 0.35;
const FADE_FROM = 0.3;
// How far (m) the ground must be behind the vehicle to be shaded by it (its own surface isn't).
const BIAS = 0.04;

// Shared by every material that takes the shadow. ssInfo: x how strong it is (0 for none, the test
// skipped), y the picture's width (m), z its depth range (m), w a texel (in the picture's 0..1).
export const sunShadowUniforms = {
	ssMap: { value: null },
	ssMatrix: { value: new Matrix4() },
	ssInfo: { value: new Vector4( 0, 1, 1, 1 / SIZE.full ) },
};

// How many looks at the picture each point takes: the search, then the filter (fewer on a phone).
const TAPS = { full: [ 12, 16 ], phone: [ 8, 12 ] };
let taps = TAPS.full;

// ssShadow( world ): how much of the sun the vehicle hides at that point of the scene, 0..1. A search
// round the point for what's between it and the sun (how far off that is sets the penumbra), then a
// filter that wide; only on the patch of ground the picture covers. (A function: a material made
// after createSunShadow takes a phone's fewer looks.)
export const sunShadowGlsl = () => /* glsl */ `
	uniform sampler2D ssMap;
	uniform mat4 ssMatrix;
	uniform vec4 ssInfo;
	float ssDepth( vec2 uv ) {
		return dot( texture2D( ssMap, uv ), vec4( 255.0 / 256.0, 255.0 / 65536.0, 255.0 / 16777216.0, 1.0 / 16777216.0 ) );
	}
	const vec2 ssDisk[ 16 ] = vec2[](
		vec2( -0.942, -0.399 ), vec2( 0.946, -0.769 ), vec2( -0.094, -0.929 ), vec2( 0.345, 0.294 ),
		vec2( -0.916, 0.458 ), vec2( -0.815, -0.879 ), vec2( -0.383, 0.277 ), vec2( 0.975, 0.756 ),
		vec2( 0.443, -0.975 ), vec2( 0.537, -0.474 ), vec2( -0.265, -0.419 ), vec2( 0.792, 0.191 ),
		vec2( -0.242, 0.997 ), vec2( -0.814, 0.914 ), vec2( 0.200, 0.786 ), vec2( 0.144, -0.141 )
	);
	float ssShadow( vec3 world ) {
		if ( ssInfo.x <= 0.0 ) return 0.0;
		vec3 c = ( ssMatrix * vec4( world, 1.0 ) ).xyz;
		if ( c.x <= 0.0 || c.x >= 1.0 || c.y <= 0.0 || c.y >= 1.0 || c.z <= 0.0 || c.z >= 1.0 ) return 0.0;
		float bias = ${ BIAS.toFixed( 3 ) } / ssInfo.z;
		// What's between here and the sun, and how far off (on average) it is.
		float reach = min( c.z * ssInfo.z * ${ SUN_SIZE } + ${ SOFT }, ssInfo.y * 0.12 ) / ssInfo.y;
		float sum = 0.0;
		float found = 0.0;
		for ( int i = 0; i < ${ taps[ 0 ] }; i ++ ) {
			float d = ssDepth( c.xy + ssDisk[ i ] * reach );
			if ( d < c.z - bias ) {
				sum += d;
				found += 1.0;
			}
		}
		if ( found == 0.0 ) return 0.0;
		float gap = ( c.z - sum / found ) * ssInfo.z;
		float soft = min( ( gap * ${ SUN_SIZE } + ${ SOFT } ) / ssInfo.y, reach );
		soft = max( soft, ssInfo.w * 1.5 );
		float shade = 0.0;
		for ( int i = 0; i < ${ taps[ 1 ] }; i ++ ) shade += step( ssDepth( c.xy + ssDisk[ i ] * soft ), c.z - bias );
		// (Fading out as the sun shows round it, and toward the far end of its reach.)
		float thin = ssInfo.y / ${ MARGIN.toFixed( 2 ) } * ${ THIN.toFixed( 2 ) };
		float fade = 1.0 - smoothstep( ${ FADE_FROM.toFixed( 2 ) } * thin, thin, gap * ${ SUN_SIZE } );
		return shade / ${ taps[ 1 ].toFixed( 1 ) } * fade * ( 1.0 - smoothstep( ${ 1 - REACH_FADE }, 1.0, c.z ) );
	}
`;

// Google's tiles are drawn as photographed (unlit): in the shadow the picture is darkened and a
// little bluer, as ground lit only by the sky is.
const SHADE = new Color( 0.36, 0.4, 0.5 );
const VERTEX = [ '#include <common>', '#include <common>\nvarying vec3 ssWorld;', '#include <project_vertex>', '#include <project_vertex>\nssWorld = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;' ];

// A tile's material, given the vehicle's shadow (once; after whatever else changed its shader: the
// tiles' fade, the weather's shading, the day and night).
export function patchTileShadow( material ) {

	if ( ! material || material.userData.sunShadow ) return;
	material.userData.sunShadow = true;
	const before = material.onBeforeCompile;
	material.onBeforeCompile = function ( shader, renderer ) {

		before?.call( this, shader, renderer );
		Object.assign( shader.uniforms, sunShadowUniforms );
		shader.vertexShader = shader.vertexShader.replace( VERTEX[ 0 ], VERTEX[ 1 ] ).replace( VERTEX[ 2 ], VERTEX[ 3 ] );
		shader.fragmentShader = shader.fragmentShader
			.replace( '#include <common>', `#include <common>\nvarying vec3 ssWorld;\n${ sunShadowGlsl() }` )
			.replace( '#include <opaque_fragment>', `outgoingLight *= mix( vec3( 1.0 ), vec3( ${ SHADE.toArray().map( v => v.toFixed( 3 ) ).join( ', ' ) } ), ssShadow( ssWorld ) * ssInfo.x );\n#include <opaque_fragment>` );

	};
	const key = material.customProgramCacheKey;
	material.customProgramCacheKey = function () {

		return `${ key?.call( this ) ?? '' }|sunshadow`;

	};
	material.needsUpdate = true;

}

const _box = new Box3();
const _one = new Box3();
const _centre = new Vector3();
// Casters further apart than this (m) aren't drawn together (the first kept).
const FAR_APART = 25;
const _sphere = new Sphere();
const _sun = new Vector3();
const _up = new Vector3();
const _bias = new Matrix4().set(
	0.5, 0, 0, 0.5,
	0, 0.5, 0, 0.5,
	0, 0, 0.5, 0.5,
	0, 0, 0, 1,
);
const WHITE = new Color( 0xffffff );
const _clear = new Color();

// What of a vehicle casts no shadow: its own soft patches (a hovercraft's, a saucer's), glows, beams,
// flames and sprays (see-through and not written to the depth, or added on as light).
function casts( mesh ) {

	if ( mesh.userData.noShadow || mesh.name === 'drive-shadow' ) return false;
	const material = Array.isArray( mesh.material ) ? mesh.material[ 0 ] : mesh.material;
	if ( ! material ) return false;
	if ( material.blending === 2 ) return false;
	return ! ( material.transparent && ( material.depthWrite === false || material.opacity < 0.5 ) );

}

// renderer: the page's. phone: a smaller picture.
export function createSunShadow( { renderer, phone = false } ) {

	const size = phone ? SIZE.phone : SIZE.full;
	taps = phone ? TAPS.phone : TAPS.full;
	const target = new WebGLRenderTarget( size, size, { minFilter: NearestFilter, magFilter: NearestFilter, depthBuffer: true } );
	sunShadowUniforms.ssMap.value = target.texture;
	sunShadowUniforms.ssInfo.value.w = 1 / size;
	const camera = new OrthographicCamera( - 1, 1, 1, - 1, 0, 1 );
	// Drawn with the vehicle alone in it (its meshes where they already are: see draw).
	const holder = new Scene();
	holder.matrixWorldAutoUpdate = false;
	holder.overrideMaterial = new MeshDepthMaterial( { depthPacking: RGBADepthPacking } );
	const hidden = [];
	const casting = [];
	let strength = 0;

	return {

		// Every frame before the scene's drawn. casters: what casts it (the ride; on foot the figure and
		// the ride parked by it; none: nothing to draw); sun: the way to the sun in the scene; on: how
		// strong (0..1: the time of day, the clouds).
		update( { casters = [], sun, on } ) {

			casting.length = 0;
			strength = on > 0.002 ? on : 0;
			_box.makeEmpty();
			if ( strength ) for ( const caster of casters ) {

				if ( ! caster?.visible ) continue;
				caster.updateWorldMatrix( true, true );
				_one.setFromObject( caster );
				if ( _one.isEmpty() ) continue;
				// (One that's walked off far from the first is left out: the picture would be too coarse.)
				if ( casting.length && _one.distanceToPoint( _box.getCenter( _centre ) ) > FAR_APART ) continue;
				_box.union( _one );
				casting.push( caster );

			}

			if ( ! casting.length ) strength = 0;
			sunShadowUniforms.ssInfo.value.x = strength;
			if ( ! strength ) return;
			_box.getBoundingSphere( _sphere );
			const half = _sphere.radius * MARGIN;
			_sun.copy( sun ).normalize();
			// Looking down the sun's way from just past it, out to where its shadow's gone.
			camera.position.copy( _sphere.center ).addScaledVector( _sun, half + 1 );
			// (Its "up" anything not along the sun's way.)
			_up.set( 0, 1, 0 );
			if ( Math.abs( _up.dot( _sun ) ) > 0.99 ) _up.set( 0, 0, 1 );
			camera.up.copy( _up );
			camera.lookAt( _sphere.center );
			camera.left = camera.bottom = - half;
			camera.right = camera.top = half;
			camera.near = 0;
			camera.far = half + 1 + Math.min( REACH, half * 2 / MARGIN * THIN / SUN_SIZE * 1.05 );
			camera.updateProjectionMatrix();
			camera.updateMatrixWorld();
			sunShadowUniforms.ssMatrix.value.multiplyMatrices( _bias, camera.projectionMatrix ).multiply( camera.matrixWorldInverse );
			sunShadowUniforms.ssInfo.value.y = half * 2;
			sunShadowUniforms.ssInfo.value.z = camera.far - camera.near;

		},

		// The depth picture, from the sun: what casts it only (already placed: its world matrices as
		// they are, which the holder doesn't touch), what casts nothing hidden for the moment.
		draw() {

			if ( ! strength ) return;
			for ( const caster of casting ) caster.traverseVisible( object => {

				if ( object.isMesh && ! casts( object ) ) hidden.push( object );

			} );
			for ( const object of hidden ) object.visible = false;
			const parents = casting.map( caster => caster.parent );
			holder.children.length = 0;
			holder.children.push( ...casting );
			const before = renderer.getRenderTarget();
			renderer.getClearColor( _clear );
			const alpha = renderer.getClearAlpha();
			renderer.setRenderTarget( target );
			renderer.setClearColor( WHITE, 1 );
			renderer.clear();
			renderer.render( holder, camera );
			renderer.setRenderTarget( before );
			renderer.setClearColor( _clear, alpha );
			holder.children.length = 0;
			casting.forEach( ( caster, i ) => caster.parent = parents[ i ] );
			for ( const object of hidden ) object.visible = true;
			hidden.length = 0;

		},

		get strength() {

			return strength;

		},

		dispose() {

			target.dispose();
			holder.overrideMaterial.dispose();
			sunShadowUniforms.ssMap.value = null;
			sunShadowUniforms.ssInfo.value.x = 0;

		},

	};

}
