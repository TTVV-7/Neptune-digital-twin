import { BufferAttribute, BufferGeometry, Color, MeshDepthMaterial, MeshLambertMaterial, RGBADepthPacking, SRGBColorSpace, TextureLoader } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { packed } from './packed.js';
import { britishKinds } from './fleet-british.js';
import { indianKinds } from './fleet-indian.js';
import { asianKinds } from './fleet-asia.js';
import { easternKinds } from './fleet-east.js';
import { southeasternKinds } from './fleet-southeast.js';
import { asian, eastern, indian, southeastern } from './regions.js';

// The city's cars, driving (traffic.js) and parked (models.js): ten kinds of car, a taxi, a police
// car, vans, buses and trucks (scripts/make-city-traffic.mjs packs them), sharing one picture and
// one material, so each kind is one draw however many there are and whatever they're painted.
// Each point knows what it's part of, and the material does the rest: the body in the copy's own
// colour, wheels that roll and steer, brake lamps, indicators, headlamps, and the sky in the glass
// and the paint.

const KIT = '/cities/kit/';
const TOUCH = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;

let loading = null;

// { kinds: { name: { geometry (thinned), close (the whole model), length, width, height, radius
// (a wheel's), painted } }, map, credits }: each standing on y = 0, its front along +z.
export function loadFleet() {

	loading ??= Promise.all( [
		packed( new GLTFLoader().setMeshoptDecoder( MeshoptDecoder ), { small: TOUCH } ).loadAsync( `${ KIT }traffic.glb` ),
		new TextureLoader().loadAsync( `${ KIT }traffic${ TOUCH ? '-small' : '' }.webp` ),
		fetch( `${ KIT }traffic.json` ).then( res => ( res.ok ? res.json() : [] ) ).catch( () => [] ),
	] ).then( ( [ gltf, map, credits ] ) => {

		map.colorSpace = SRGBColorSpace;
		map.flipY = false;
		map.premultiplyAlpha = false;
		map.anisotropy = TOUCH ? 1 : 4;
		const kinds = {};
		gltf.scene.traverse( node => {

			if ( ! node.isMesh ) return;
			const thin = node.name.endsWith( '-thin' ), name = node.name.replace( /-thin$/, '' );
			const { wheels, size, painted } = node.userData;
			const kind = kinds[ name ] ??= { width: size[ 0 ], height: size[ 1 ], length: size[ 2 ], radius: wheels[ 0 ]?.[ 3 ] ?? 0.35, painted: !! painted };
			const from = node.geometry, count = from.attributes.position.count;
			const position = new Float32Array( count * 3 ), wheel = new Float32Array( count * 4 );
			for ( let i = 0; i < count; i ++ ) {

				// (Whole millimetres in the file.)
				position[ i * 3 ] = from.attributes.position.getX( i ) / 1000;
				position[ i * 3 + 1 ] = from.attributes.position.getY( i ) / 1000;
				position[ i * 3 + 2 ] = from.attributes.position.getZ( i ) / 1000;
				const w = wheels[ from.attributes._wheel.getX( i ) - 1 ];
				if ( w ) wheel.set( [ w[ 0 ], w[ 1 ], w[ 2 ], w[ 4 ] ? 2 : 1 ], i * 4 );

			}

			const geometry = new BufferGeometry();
			geometry.setAttribute( 'position', new BufferAttribute( position, 3 ) );
			geometry.setAttribute( 'normal', from.attributes.normal );
			geometry.setAttribute( 'uv', from.attributes.uv );
			geometry.setAttribute( 'part', from.attributes._part );
			geometry.setAttribute( 'wheel', new BufferAttribute( wheel, 4 ) );
			geometry.setIndex( from.index );
			kind[ thin ? 'geometry' : 'close' ] = geometry;

		} );
		return { kinds, map, credits };

	} );
	return loading;

}

// The kinds there are in a place: London's with its own cab and bus (made the first time they're asked for), India's with its
// auto-rickshaws and taxis (and Mumbai's double-deckers, red as London's);
// and four cities of Asia's with their own (fleet-asia.js).
let british = null;
// (Taxis, `hired`: Rio's yellow, Toronto's orange, Mexico City's pink, Buenos Aires's black with a yellow roof, São Paulo's white, Melbourne's yellow.)
export const HIRED = { rio: { hex: 0xf0c019 }, toronto: { hex: 0xe4702a }, mexico: { hex: 0xd61f69 }, buenosaires: { black: true }, saopaulo: { hex: 0xf2f2ee }, melbourne: { hex: 0xf2c414 }, capetown: { hex: 0xf4f3ee } };
export function fleetFor( kinds, region ) {

	if ( ! kinds ) return kinds;
	if ( region === 'london' ) return { ...kinds, ...( british ??= britishKinds() ) };
	const own = HIRED[ region ];
	if ( own ) return { ...kinds, hired: own.black ? { ...indianKinds( region ).kaalipeeli } : { ...kinds.sedan, hex: own.hex } };
	if ( indian( region ) ) return { ...kinds, ...indianKinds( region ), ...( region === 'mumbai' ? { doubledecker: ( british ??= britishKinds() ).doubledecker } : {} ) };
	if ( southeastern( region ) ) return { ...kinds, ...southeasternKinds( kinds, region ) };
	if ( eastern( region ) ) return { ...kinds, ...easternKinds( kinds, region ) };
	return asian( region ) ? { ...kinds, ...asianKinds( kinds, region ) } : kinds;

}

// A copy's `drive` attribute: how far its wheels have rolled (rad), how far the front ones are
// turned (rad), 1 for its brake lamps, and its indicators (0 left, 1 none, 2 right). Copies without
// one (the parked) get the shader's own default for an attribute that isn't there, ( 0, 0, 0, 1 ):
// standing still, nothing lit.
const VERTEX = /* glsl */`
attribute float part;
attribute vec4 wheel;
attribute vec4 drive;
varying float vPart;
varying vec3 vTint;
varying vec3 vLamps;
uniform vec3 ownPaint;
#ifdef FLEET_HIDES
	uniform vec3 closeTo;
#endif
vec3 rolled( vec3 v ) {
	float c = cos( drive.x ), s = sin( drive.x );
	v = vec3( v.x, v.y * c - v.z * s, v.y * s + v.z * c );
	if ( wheel.w > 1.5 ) {
		c = cos( drive.y ); s = sin( drive.y );
		v = vec3( v.x * c - v.z * s, v.y, v.x * s + v.z * c );
	}
	return v;
}
`;
const HIDE = /* glsl */`#include <project_vertex>
	#if defined( FLEET_HIDES ) && defined( USE_INSTANCING )
		if ( distance( ( modelMatrix * instanceMatrix * vec4( 0.0, 0.0, 0.0, 1.0 ) ).xz, closeTo.xy ) < closeTo.z ) gl_Position = vec4( 2.0, 2.0, 2.0, 1.0 );
	#endif`;

/**
 * The fleet's material (and its shadow's).
 * @param close { value: ( x, z, reach ) }: copies within `reach` of it aren't drawn (their close-up
 *   models stand there instead), or null
 * @param hex the paint of a car drawn by itself (a set's copies have their own)
 */
export function fleetPaint( map, close = null, hex = 0xffffff ) {

	const material = new MeshLambertMaterial( { map } );
	const ownPaint = new Color( hex );
	const defines = close ? { FLEET_HIDES: 1 } : {};
	material.defines = { ...defines };
	material.onBeforeCompile = shader => {

		if ( close ) shader.uniforms.closeTo = close;
		shader.uniforms.ownPaint = { value: ownPaint };
		shader.vertexShader = VERTEX + shader.vertexShader
			.replace( '#include <beginnormal_vertex>', /* glsl */`#include <beginnormal_vertex>
				if ( wheel.w > 0.5 ) objectNormal = rolled( objectNormal );` )
			.replace( '#include <begin_vertex>', /* glsl */`#include <begin_vertex>
				if ( wheel.w > 0.5 ) transformed = rolled( transformed - wheel.xyz ) + wheel.xyz;
				vPart = part;
				vTint = ownPaint;
				#ifdef USE_INSTANCING_COLOR
					vTint = instanceColor.rgb;
				#endif
				// (Its right is -x. An indicator's on the side it's turning to.)
				vLamps = vec3( drive.z, abs( drive.w - 1.0 ) * step( 0.0, ( 1.0 - drive.w ) * position.x ), position.z );` )
			.replace( '#include <project_vertex>', HIDE );
		shader.fragmentShader = /* glsl */`
			varying float vPart;
			varying vec3 vTint;
			varying vec3 vLamps;
		` + shader.fragmentShader
			.replace( '#include <map_fragment>', /* glsl */`
				vec4 skin = texture2D( map, vMapUv );
				float shine = 0.0;
				vec3 lampGlow = vec3( 0.0 );
				if ( vPart > 3.5 ) {
					// A lamp: the red ones lit by the brakes, the amber by the indicator, the clear ones
					// at the front always a little (as day lights are).
					float red = step( 0.12, skin.r ) * step( skin.g * 3.0, skin.r );
					float amber = step( 0.2, skin.r ) * step( skin.b * 2.5, skin.g ) * ( 1.0 - red );
					lampGlow = skin.rgb * red * vLamps.x * vec3( 5.0, 0.6, 0.4 )
						+ vec3( 1.6, 0.62, 0.05 ) * max( amber, step( 0.5, vLamps.y ) * 0.35 ) * vLamps.y
						+ skin.rgb * ( 1.0 - red ) * ( 1.0 - amber ) * step( 0.0, vLamps.z ) * 0.5;
					shine = 0.5;
				} else if ( vPart > 2.5 ) {
					skin.rgb = vec3( 0.012, 0.016, 0.02 );
					shine = 1.0;
				} else if ( vPart > 1.5 ) {
					if ( skin.a < 0.5 ) discard;
				} else if ( vPart > 0.5 ) {
					skin.rgb *= mix( vec3( 1.0 ), vTint, skin.a );
					shine = 0.45 * skin.a;
				} else shine = 0.12;
				diffuseColor.rgb *= skin.rgb;
				totalEmissiveRadiance += lampGlow;` )
			// (Only the paint takes the copy's colour, above.)
			.replace( '#include <color_fragment>', '' )
			.replace( '#include <opaque_fragment>', /* glsl */`
				{
					// The sky and the street in its shine, stronger the flatter it's seen.
					vec3 toEye = normalize( vViewPosition );
					vec3 bounce = inverseTransformDirection( reflect( - toEye, normal ), viewMatrix );
					float edge = pow( 1.0 - clamp( dot( toEye, normal ), 0.0, 1.0 ), 4.0 );
					vec3 around = bounce.y > 0.0
						? mix( vec3( 0.62, 0.7, 0.78 ), vec3( 0.24, 0.42, 0.68 ), smoothstep( 0.0, 0.7, bounce.y ) )
						: mix( vec3( 0.34, 0.35, 0.36 ), vec3( 0.07, 0.07, 0.075 ), smoothstep( 0.0, 0.25, - bounce.y ) );
					// (In a street, the fronts along it stand between the road and the sky: some taller, some lit.)
					#ifdef CITY_SHADE
						float way = floor( atan( bounce.x, bounce.z ) * 3.5 ), tall = fract( sin( way * 12.9898 ) * 43758.5453 );
						float fronts = ( 1.0 - citySkyIn ) * smoothstep( - 0.02, 0.02, bounce.y ) * ( 1.0 - smoothstep( 0.0, 0.09, bounce.y - 0.14 - 0.5 * tall ) );
						around = mix( around, mix( vec3( 0.10, 0.10, 0.11 ), vec3( 0.34, 0.31, 0.27 ), fract( tall * 7.3 ) ), min( 1.0, 1.6 * fronts ) );
						#if NUM_DIR_LIGHTS > 0
							outgoingLight += directionalLights[ 0 ].color * citySunIn * shine * 0.9 * pow( max( dot( bounce, citySunTo ), 0.0 ), 420.0 );
						#endif
					#endif
					outgoingLight = mix( outgoingLight, around, shine * ( 0.13 + 0.6 * edge ) );
				}
				#include <opaque_fragment>` );

	};

	material.customProgramCacheKey = () => `fleet${ close ? '-hides' : '' }`;
	let depth;
	if ( close ) {

		depth = new MeshDepthMaterial( { depthPacking: RGBADepthPacking } );
		depth.defines = { ...depth.defines, ...defines };
		depth.onBeforeCompile = shader => {

			shader.uniforms.closeTo = close;
			shader.vertexShader = 'uniform vec3 closeTo;\n' + shader.vertexShader.replace( '#include <project_vertex>', HIDE );

		};
		depth.customProgramCacheKey = () => 'fleet-depth';

	}

	return { material, depth };

}
