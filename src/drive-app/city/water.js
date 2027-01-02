import { seaHole } from './sea-hole.js';
import { createTrail, GLSL as SWELL, heightFor, POINTS, shoreShare, swellAt, TRAILS, wakeAt } from './swell.js';
import { BufferAttribute, BufferGeometry, Color, DataTexture, DoubleSide, FrontSide, LinearFilter, LinearMipmapLinearFilter, Matrix4, Mesh, MeshLambertMaterial, MeshStandardMaterial, NoColorSpace, RepeatWrapping, RGBAFormat, RGFormat, ShaderChunk, Uniform, UnsignedByteType, Vector2, Vector3, Vector4 } from 'three';
import { seaDistance } from './shore.js';

// City Drive's water: the sea (and the big lakes and rivers, which lie at its level), and the ponds.
// The sea rolls, higher the harder it blows, and boats leave wakes in it (swell.js).
// Ripples of several sizes from one small picture of a wind-blown surface, read at sizes that never
// line up so no pattern shows; what's mirrored strengthens the flatter it's seen, as water does; its
// own colour goes from the shore's shallows to the dark of the deep by how far off the shore it is;
// foam along the shore, and whitecaps when it blows. What's too small to see far off still counts:
// the picture's smaller copies keep how rough the ripples were, so the far sea's sheen is broad and soft.
//
// On a computer the finishing pass (look.js) then puts the shore, the skyline, bridges and boats into it
// (waterMirror below): the picture itself is searched along each mirrored ray, so nothing's drawn
// twice. A phone's water mirrors the sky alone. ?water=0 leaves the mirrored city out, for before and after.

const TOUCH = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;

// The sea's clock (s), which main.js winds on.
export const waterTime = { value: 0 };

// The surface: SIDE texels a tile. Red and green the slope either way, blue the slope squared (whose
// smaller copies, less the square of theirs, say how rough what's been blurred away was), alpha a web of foam.
const SIDE = 256;
// A slope of 1 in the picture is this many times its usual (r.m.s.) slope.
const STEEP = 3.5;

function surfaceTexture() {

	const n = SIDE * SIDE, sx = new Float32Array( n ), sy = new Float32Array( n );
	let seed = 9;
	const random = () => ( seed = ( seed * 16807 ) % 2147483647 ) / 2147483647;
	const wave = Float32Array.from( { length: SIDE }, ( _, i ) => Math.cos( i / SIDE * Math.PI * 2 ) );
	// Whole waves to the tile, so it repeats: mostly running one way, the small ones every way.
	for ( let k = 0; k < 72; k ++ ) {

		const size = 1.5 * Math.pow( 26, random() ), spread = 0.5 + size / 14;
		const angle = ( random() + random() - 1 ) * spread * 1.6;
		const kx = Math.round( Math.cos( angle ) * size ), ky = Math.round( Math.sin( angle ) * size ), long = Math.hypot( kx, ky );
		if ( long < 1 ) continue;
		const steep = 1 / Math.pow( long, 0.28 ), phase = Math.floor( random() * SIDE );
		for ( let y = 0, i = 0; y < SIDE; y ++ ) for ( let x = 0; x < SIDE; x ++, i ++ ) {

			const s = wave[ ( kx * x + ky * y + phase + 4096 * SIDE ) & ( SIDE - 1 ) ] * steep;
			sx[ i ] += s * kx / long;
			sy[ i ] += s * ky / long;

		}

	}

	let sum = 0;
	for ( let i = 0; i < n; i ++ ) sum += sx[ i ] * sx[ i ] + sy[ i ] * sy[ i ];
	const usual = Math.sqrt( sum / n );
	// The foam: a web, thin where a scatter of points' neighbourhoods meet.
	const CELLS = 14, points = Array.from( { length: CELLS * CELLS }, () => [ random(), random() ] );
	const data = new Uint8Array( n * 4 ), byte = v => Math.max( 0, Math.min( 255, Math.round( v * 255 ) ) );
	for ( let y = 0, i = 0; y < SIDE; y ++ ) for ( let x = 0; x < SIDE; x ++, i ++ ) {

		const u = x / SIDE * CELLS, v = y / SIDE * CELLS, cu = Math.floor( u ), cv = Math.floor( v );
		let a = 9, b = 9;
		for ( let dv = - 1; dv <= 1; dv ++ ) for ( let du = - 1; du <= 1; du ++ ) {

			const p = points[ ( ( cv + dv + CELLS ) % CELLS ) * CELLS + ( cu + du + CELLS ) % CELLS ];
			const d = Math.hypot( cu + du + p[ 0 ] - u, cv + dv + p[ 1 ] - v );
			if ( d < a ) { b = a; a = d; } else if ( d < b ) b = d;

		}

		const px = sx[ i ] / usual / STEEP, py = sy[ i ] / usual / STEEP;
		data[ i * 4 ] = byte( 0.5 + px * 0.5 );
		data[ i * 4 + 1 ] = byte( 0.5 + py * 0.5 );
		data[ i * 4 + 2 ] = byte( px * px + py * py );
		data[ i * 4 + 3 ] = byte( ( 1 - Math.min( 1, ( b - a ) * 2.2 ) ) * 0.75 + a * 0.25 );

	}

	const texture = new DataTexture( data, SIDE, SIDE, RGBAFormat, UnsignedByteType );
	texture.wrapS = texture.wrapT = RepeatWrapping;
	texture.magFilter = LinearFilter;
	texture.minFilter = LinearMipmapLinearFilter;
	texture.generateMipmaps = true;
	texture.anisotropy = TOUCH ? 2 : 8;
	texture.colorSpace = NoColorSpace;
	texture.needsUpdate = true;
	return texture;

}

// Where the shore is, round the camera: a point every STEP m. Red how far out from it (-16 to 112 m), green
// whether it's land nobody's built yet (past an inland place's square, where there's no water at all).
const STEP = 10, SPAN = 256, SHALLOW = 16, REACH = 128;
let surface = null, shoreMap = null, sea = null;
const shared = {
	waterTime,
	waterSurface: { value: null },
	waterShore: { value: null },
	// The shore map's corner (x, z), 1 / its width, and the wind (0 calm to 1 a gale).
	waterAt: { value: new Vector4( 0, 0, 1 / ( STEP * SPAN ), 0.2 ) },
	waterDeep: { value: new Color( 0x061c26 ) },
	waterShallow: { value: new Color( 0x2f4a3c ) },
	waterBed: { value: new Color( 0x6d6350 ) },
	waterGround: { value: new Color( 0x56663c ) },
	// The sky now against the one drawn for the reflections: the weather's darker clouds (and lightning) aren't in that.
	waterSkyNow: { value: new Color( 1, 1, 1 ) },
	// The waves' height (m) and their clock; the boats' wakes (swell.js).
	waterSwell: { value: new Vector2( 0.2, 0 ) },
	waterWake: { value: new Float32Array( TRAILS * POINTS * 4 ).fill( - 1 ) },
	waterWakeBox: { value: Array.from( { length: TRAILS }, () => new Vector4( 1, 1, - 1, - 1 ) ) },
};

function textures() {

	surface ??= shared.waterSurface.value = surfaceTexture();
	if ( ! shoreMap ) {

		shoreMap = shared.waterShore.value = new DataTexture( new Uint8Array( SPAN * SPAN * 2 ).fill( 255 ), SPAN, SPAN, RGFormat, UnsignedByteType );
		shoreMap.magFilter = shoreMap.minFilter = LinearFilter;
		shoreMap.unpackAlignment = 2;

	}

}

// The surface at p (scene metres): its slope either way, how rough what can't be seen of it is (the slopes'
// variance), and the wind just there. The same in the water's own shader and in the finishing pass.
const WAVES = /* glsl */`
uniform sampler2D waterSurface;
uniform float waterTime;
uniform vec4 waterAt;
void waterLayer( vec2 p, vec2 gx, vec2 gy, vec2 turn, float size, vec2 drift, float steep, inout vec2 slope, inout float rough ) {
	mat2 way = mat2( turn.x, - turn.y, turn.y, turn.x );
	vec3 s = textureGrad( waterSurface, way * p / size + drift * waterTime / size, way * gx / size, way * gy / size ).rgb;
	vec2 mean = ( s.rg * 2.0 - 1.0 ) * ${ STEEP.toFixed( 1 ) };
	slope += ( mean * way ) * steep;
	rough += max( s.b * ${ ( STEEP * STEEP ).toFixed( 2 ) } - dot( mean, mean ), 0.0 ) * steep * steep;
}
vec4 waterWaves( vec2 p, vec2 gx, vec2 gy ) {
	// Cat's paws: reaches the wind touches and reaches it doesn't, drifting.
	float gust = textureGrad( waterSurface, p / 830.0 + waterTime * vec2( 0.0011, 0.0004 ), vec2( 0.03, 0.0 ), vec2( 0.0, 0.03 ) ).r;
	gust = smoothstep( 0.36, 0.64, gust );
	float wind = waterAt.w * ( 0.45 + 0.9 * gust ) + 0.05 * gust;
	vec2 slope = vec2( 0.0 );
	float rough = 0.0002;
	float small = 0.024 + 0.13 * wind, big = 0.013 + 0.11 * wind;
	waterLayer( p, gx, gy, vec2( 0.921, 0.390 ), 7.3, vec2( 0.55, 0.12 ), small, slope, rough );
	waterLayer( p, gx, gy, vec2( 0.602, - 0.799 ), 23.7, vec2( 0.9, - 0.3 ), big, slope, rough );
#ifndef WATER_PLAIN
	waterLayer( p, gx, gy, vec2( 0.129, 0.992 ), 2.9, vec2( 0.32, 0.25 ), small * 0.9, slope, rough );
	waterLayer( p, gx, gy, vec2( 0.985, - 0.174 ), 91.0, vec2( 2.2, 0.5 ), big * 0.85, slope, rough );
#endif
	return vec4( slope, rough, wind );
}
// How much it mirrors, by how flat it's seen and how rough it is there.
float waterFresnel( float facing, float rough ) {
	float s = sqrt( rough );
	return 0.02 + 0.98 * pow( 1.0 - facing, 5.0 * exp( - 2.69 * s ) ) / ( 1.0 + 22.7 * s * sqrt( s ) );
}
// The way it's mirrored: off the slope, and off a rough far sea a little higher than off a flat one
// (it's the waves' near sides that show).
vec3 waterBounce( vec3 look, vec3 n, float rough ) {
	vec3 r = reflect( look, n );
	r.y = abs( r.y ) + sqrt( rough ) * 0.9 + 0.004;
	return normalize( r );
}
float waterBlur( float rough ) { return clamp( sqrt( 1.414 * sqrt( rough ) ), 0.08, 1.0 ); }
`;

function material( { pond = false, pool = false, flood = null } = {} ) {

	const rolls = ! pond && ! pool && ! flood;

	textures();
	const made = new MeshStandardMaterial( { color: 0xffffff, roughness: 0.2, metalness: 0, side: pond || pool ? DoubleSide : FrontSide } );
	// How much of the mirrored sky the finishing pass may put the city in place of (it sets this while it runs).
	const mirrored = made.userData.mirrored = { value: 0 };
	made.defines = { ...made.defines, ...( TOUCH ? { WATER_PLAIN: 1 } : {} ), ...( pond || pool ? { WATER_POND: 1 } : {} ), ...( pool ? { WATER_POOL: 1 } : {} ), ...( flood ? { WATER_FLOOD: 1 } : {} ), ...( rolls ? { WATER_SWELL: 1 } : {} ) };
	made.onBeforeCompile = shader => {

		Object.assign( shader.uniforms, shared, { waterMirrored: mirrored, seaHoleAt: seaHole.at, seaHoleSize: seaHole.size }, flood );
		shader.vertexShader = 'varying vec3 vWater;\n' + shader.vertexShader.replace( '#include <project_vertex>', '#include <project_vertex>\n\tvWater = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;' );
		// (The sea lifted by its waves and the wakes, out to where its corners are too far apart to show them.)
		if ( rolls ) shader.vertexShader = 'uniform sampler2D waterShore;\nuniform vec4 waterAt;\n' + SWELL + shader.vertexShader.replace( '#include <begin_vertex>', /* glsl */`#include <begin_vertex>
	{
		vec2 at = ( modelMatrix * vec4( transformed, 1.0 ) ).xz;
		float near = 1.0 - smoothstep( 500.0, 900.0, distance( at, cameraPosition.xz ) );
		if ( near > 0.0 ) {
			vec2 uv = ( at - waterAt.xy ) * waterAt.z, shore = textureLod( waterShore, uv, 0.0 ).rg;
			vec2 inside = smoothstep( vec2( 0.0 ), vec2( 0.08 ), uv ) * smoothstep( vec2( 0.0 ), vec2( 0.08 ), 1.0 - uv );
			float off = mix( ${ ( REACH - SHALLOW ).toFixed( 1 ) }, shore.r * ${ REACH.toFixed( 1 ) } - ${ SHALLOW.toFixed( 1 ) }, inside.x * inside.y );
			float open = swellShare( off ) * ( 1.0 - smoothstep( 0.35, 0.65, shore.g ) );
			transformed.y += near * ( swellOf( at, 0.0 ).x * open + wakeOf( at ).x * smoothstep( 2.0, 16.0, off ) );
		}
	}` );
		// (A flood's surface: a picture of its heights, a texel a corner, flood.js.)
		if ( flood ) shader.vertexShader = 'uniform highp sampler2D floodMap;\nuniform float floodMix;\nuniform int floodSide;\nvarying vec2 vFlood;\n' + shader.vertexShader.replace( '#include <begin_vertex>', '#include <begin_vertex>\n\tvec4 flooded = texelFetch( floodMap, ivec2( gl_VertexID % floodSide, gl_VertexID / floodSide ), 0 );\n\ttransformed.y = mix( flooded.x, flooded.y, floodMix );\n\tvFlood = flooded.zw;' );
		shader.fragmentShader = shader.fragmentShader
			.replace( '#include <common>', /* glsl */`#include <common>
varying vec3 vWater;
uniform vec4 seaHoleAt;
uniform vec2 seaHoleSize;
#ifdef WATER_FLOOD
varying vec2 vFlood;
#endif
uniform sampler2D waterShore;
uniform vec3 waterDeep;
uniform vec3 waterShallow;
uniform vec3 waterBed;
uniform vec3 waterGround;
uniform vec3 waterSkyNow;
uniform float waterMirrored;
${ WAVES }
#ifdef WATER_SWELL
${ SWELL }
#endif` )
			.replace( '#include <color_fragment>', /* glsl */`
	vec2 waterP = vWater.xz;
	#if ! defined( WATER_POND ) && ! defined( WATER_POOL ) && ! defined( WATER_FLOOD )
	{ vec2 off = waterP - seaHoleAt.xy; if ( abs( dot( off, seaHoleAt.zw ) ) < seaHoleSize.x && abs( off.y * seaHoleAt.z - off.x * seaHoleAt.w ) < seaHoleSize.y ) discard; }
	#endif
	vec3 waterLook = normalize( vWater - cameraPosition );
	vec4 waves = waterWaves( waterP, dFdx( waterP ), dFdy( waterP ) );
	vec3 waterN = normalize( vec3( - waves.x, 1.0, - waves.y ) );
	float waterFar = distance( vWater, cameraPosition );
	#ifdef WATER_POND
		float offShore = 9.0, inland = 0.0;
	#else
		vec2 shoreUv = ( waterP - waterAt.xy ) * waterAt.z;
		vec2 shoreAt = texture2D( waterShore, shoreUv ).rg;
		vec2 shoreIn = smoothstep( vec2( 0.0 ), vec2( 0.08 ), shoreUv ) * smoothstep( vec2( 0.0 ), vec2( 0.08 ), 1.0 - shoreUv );
		float offShore = mix( ${ ( REACH - SHALLOW ).toFixed( 1 ) }, shoreAt.r * ${ REACH.toFixed( 1 ) } - ${ SHALLOW.toFixed( 1 ) }, shoreIn.x * shoreIn.y );
		float inland = smoothstep( 0.35, 0.65, shoreAt.g );
		#ifndef WATER_FLOOD
			// (It lies under the whole city: in a tunnel's ramp that goes down lower than the sea, well in from the shore, there's none.)
			if ( offShore < ${ ( 2 - SHALLOW ).toFixed( 1 ) } ) discard;
		#endif
	#endif
	// The waves' own slope and the wakes', on top of the ripples'.
	float waterCrest = 0.0, waterChurn = 0.0, waterHeave = 0.0;
	#ifdef WATER_SWELL
		{
			float open = swellShare( offShore ) * ( 1.0 - inland );
			vec3 rolling = swellOf( waterP, waterFar );
			vec4 wash = wakeOf( waterP ) * smoothstep( 2.0, 16.0, offShore );
			waterN = normalize( vec3( - waves.x - rolling.y * open - wash.y, 1.0, - waves.y - rolling.z * open - wash.z ) );
			// (A big sea breaks at its tops.)
			waterCrest = smoothstep( 0.25, 0.85, rolling.x / max( waterSwell.x, 0.01 ) ) * smoothstep( 0.6, 1.8, waterSwell.x ) * open;
			// (And stands out: the tops thin and green, the hollows dark.)
			waterHeave = clamp( rolling.x / max( waterSwell.x, 0.01 ), - 1.0, 1.0 ) * smoothstep( 0.4, 1.8, waterSwell.x ) * open;
			waterChurn = clamp( wash.w, 0.0, 1.0 );
		}
	#endif
	// Its own colour: the bed through the first metres, the shallows, then the deep; a wave's thin top is paler.
	float web = texture2D( waterSurface, waterP / 9.1 + waves.xy * 0.35 + waterTime * vec2( 0.011, 0.006 ) ).a;
	float shallows = exp( - max( offShore, 0.0 ) / 16.0 );
	diffuseColor.rgb = mix( waterDeep, waterShallow, shallows );
	diffuseColor.rgb = mix( diffuseColor.rgb, waterBed, 0.5 * exp( - max( offShore - 1.0, 0.0 ) / 3.0 ) );
	diffuseColor.rgb *= 1.0 + clamp( dot( waves.xy, waves.xy ) * 6.0, 0.0, 0.6 );
	diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb * 2.2 + vec3( 0.03, 0.11, 0.1 ), max( waterHeave, 0.0 ) ) * ( 1.0 + 0.55 * min( waterHeave, 0.0 ) );
	// Foam: a lace along the shore that comes and goes with the swash, and whitecaps where it blows.
	float swash = 0.5 + 0.5 * sin( waterTime * 0.9 - offShore * 0.55 + web * 2.0 + dot( waterP, vec2( 0.031, 0.043 ) ) );
	float lace = ( 1.0 - smoothstep( 1.2, 5.5, offShore ) ) * ( 0.35 + 0.65 * swash ) * ( 0.35 + waves.w );
	float caps = smoothstep( 0.42, 0.75, waves.w ) * smoothstep( 0.1, 0.24, waves.x * 0.8 + waves.y * 0.6 + web * 0.08 ) * 0.9;
	float waterFoam = clamp( smoothstep( 0.95 - lace, 1.3 - lace, web * 0.9 ) * smoothstep( 0.0, 0.15, lace ) + caps * smoothstep( 0.25, 0.7, web ), 0.0, 1.0 ) / ( 1.0 + waterFar * 0.002 );
	#ifdef WATER_SWELL
		float lacy = texture2D( waterSurface, waterP / 3.7 + waves.xy * 0.2 - waterTime * vec2( 0.017, 0.004 ) ).a;
		waterFoam = clamp( waterFoam + waterCrest * smoothstep( 0.3, 0.8, web * 0.6 + lacy * 0.55 ) + smoothstep( 0.9 - waterChurn, 1.55 - waterChurn, lacy * 0.55 + web * 0.4 + 0.25 ) * ( 0.4 + 0.6 * waterChurn ) + waterChurn * waterChurn * 0.3, 0.0, 1.0 );
	#endif
	#ifdef WATER_POND
		waterFoam = 0.0;
	#endif
	#ifdef WATER_POOL
		// (Clear over pale tiles, the light in a net over them.)
		vec2 tile = abs( fract( waterP / 0.3 + waves.xy * 0.6 ) - 0.5 );
		diffuseColor.rgb = vec3( 0.10, 0.44, 0.52 ) * ( 0.85 + 0.55 * smoothstep( 0.55, 0.95, web ) ) * ( 1.0 - 0.12 * smoothstep( 0.44, 0.48, max( tile.x, tile.y ) ) / ( 1.0 + waterFar * 0.06 ) );
		waterN = normalize( vec3( - waves.x * 0.6, 1.0, - waves.y * 0.6 ) );
	#endif
	#ifdef WATER_FLOOD
		// Over land it's brown with what it's picked up, paler where it's thin, with dirty foam at its edge and where it runs.
		float overLand = smoothstep( - 3.0, 0.2, vFlood.x ), floodDeep = max( vWater.y - vFlood.x, 0.0 );
		vec3 silt = mix( vec3( 0.23, 0.185, 0.125 ), vec3( 0.085, 0.078, 0.055 ), smoothstep( 0.0, 3.5, floodDeep ) ) * ( 0.88 + 0.3 * web );
		diffuseColor.rgb = mix( diffuseColor.rgb, silt, overLand );
		float floodFoam = clamp( 0.75 * ( 1.0 - smoothstep( 0.02, 0.3, floodDeep ) ) + 0.55 * smoothstep( 0.5, 2.2, vFlood.y ), 0.0, 0.85 );
		waterFoam = mix( waterFoam, smoothstep( 1.0 - floodFoam, 1.35 - floodFoam, web ) * 0.55 / ( 1.0 + waterFar * 0.004 ), overLand );
		inland = 0.0;
	#endif
	diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.82, 0.86, 0.87 ), waterFoam * 0.85 );
	diffuseColor.rgb = mix( diffuseColor.rgb, waterGround, inland );
	waterN = normalize( mix( waterN, vec3( 0.0, 1.0, 0.0 ), inland ) );` )
			.replace( '#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n\troughnessFactor = mix( waterBlur( waves.z + 0.0004 ), 1.0, max( waterFoam, inland ) );' )
			.replace( '#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n\tnormal = normalize( ( viewMatrix * vec4( waterN, 0.0 ) ).xyz );' )
			.replace( '#include <opaque_fragment>', /* glsl */`
	float waterFacing = max( dot( - waterLook, waterN ), 0.0 );
	float waterShine = waterFresnel( waterFacing, waves.z ) * ( 1.0 - waterFoam ) * ( 1.0 - inland );
	vec3 waterR = waterBounce( waterLook, waterN, waves.z );
	#ifdef ENVMAP_TYPE_CUBE_UV
		vec3 waterSky = textureCubeUV( envMap, waterR, waterBlur( waves.z ) ).rgb;
	#else
		vec3 waterSky = vec3( 0.6, 0.7, 0.8 );
	#endif
	waterSky *= waterSkyNow;
	vec3 waterGlints = min( reflectedLight.directSpecular * 0.35 * ( 1.0 - max( waterFoam, inland ) ), vec3( 6.0 ) );
	#ifdef CITY_LIGHTS
		if ( cityNight.x > 0.01 ) {
			// The lamps ashore, drawn out toward us in the ripples: where the mirrored ray comes to a lamp's
			// height, and a little nearer and further, as each slope throws it.
			float rise = max( waterR.y, 0.03 );
			vec3 lampsIn = vec3( 0.0 );
			for ( int i = 0; i < 3; i ++ ) {
				float reach = min( 8.0 / rise, 150.0 ) * ( 0.45 + 0.55 * float( i ) );
				vec2 lampUv = ( waterP + waterR.xz * reach - cityLampAt.xy ) * cityLampAt.w + 0.5;
				vec2 lampEdge = smoothstep( vec2( 0.0 ), vec2( 0.1 ), lampUv ) * smoothstep( vec2( 0.0 ), vec2( 0.1 ), 1.0 - lampUv );
				vec3 lamp = texture2D( cityLamps, lampUv ).rgb;
				lampsIn += lamp * lamp * lamp * lampEdge.x * lampEdge.y;
			}
			waterGlints += lampsIn * 1.3 * waterShine * cityNight.x;
		}
	#endif
	outgoingLight = ( reflectedLight.directDiffuse + reflectedLight.indirectDiffuse ) * ( 1.0 - waterShine ) + waterSky * waterShine + waterGlints;
	#include <opaque_fragment>` )
			// How far the air hides it: the fog run on black and on white, whatever its sums are.
			.replace( '#include <fog_fragment>', /* glsl */`
	vec3 waterLit = gl_FragColor.rgb, waterAir = vec3( 0.0 );
	float waterClear = 1.0;
	#ifdef USE_FOG
	{ gl_FragColor.rgb = vec3( 0.0 );
	#include <fog_fragment>
	waterAir = gl_FragColor.rgb; }
	{ gl_FragColor.rgb = vec3( 1.0 );
	#include <fog_fragment>
	waterClear = clamp( gl_FragColor.g - waterAir.g, 0.0, 1.0 ); }
	#endif
	gl_FragColor.rgb = waterLit * waterClear + waterAir;` )
			// (The picture's alpha says how much of a pixel is the sky mirrored: the finishing pass's. Everything else is 1.)
			.replace( '#include <dithering_fragment>', '#include <dithering_fragment>\n\tgl_FragColor.a = 1.0 - waterShine * waterClear * waterMirrored;' );

	};

	made.customProgramCacheKey = () => `city-water6${ TOUCH ? '-plain' : '' }${ pond ? '-pond' : '' }${ pool ? '-pool' : '' }${ flood ? '-flood' : '' }`;
	return made;

}

// The sea's corners: rings close enough near the camera to carry the waves and wakes, then far apart out to the horizon.
function seaGeometry() {

	const around = TOUCH ? 96 : 160, least = TOUCH ? 2.4 : 1.6, grow = TOUCH ? 0.055 : 0.036;
	const rings = [ 0 ];
	for ( let r = least; r < 900; r += Math.max( least, r * grow ) ) rings.push( r );
	rings.push( 900, 1500, 6000, 28000 );
	const position = new Float32Array( rings.length * around * 3 ), normal = new Float32Array( position.length ), index = [];
	for ( let i = 0; i < rings.length; i ++ ) for ( let j = 0; j < around; j ++ ) {

		const angle = j / around * Math.PI * 2, k = ( i * around + j ) * 3;
		position[ k ] = Math.cos( angle ) * rings[ i ];
		position[ k + 2 ] = Math.sin( angle ) * rings[ i ];
		normal[ k + 1 ] = 1;
		if ( i === rings.length - 1 ) continue;
		const a = i * around + j, b = i * around + ( j + 1 ) % around;
		index.push( a, b, a + around, b, b + around, a + around );

	}

	const geometry = new BufferGeometry();
	geometry.setAttribute( 'position', new BufferAttribute( position, 3 ) );
	geometry.setAttribute( 'normal', new BufferAttribute( normal, 3 ) );
	geometry.setIndex( index );
	geometry.computeBoundingSphere();
	geometry.computeBoundingBox();
	return geometry;

}

// What runs into the sea (the ride's ground) meets it flat, at its level: the waves are for the eye and
// the boats, and this way the thousands of corners aren't searched.
function flatHit( raycaster, hits ) {

	const { origin, direction } = raycaster.ray;
	if ( direction.y > - 1e-6 ) return;
	const t = ( this.position.y - origin.y ) / direction.y;
	if ( t < 0 ) return;
	const point = raycaster.ray.at( t, new Vector3() ), distance = origin.distanceTo( point );
	if ( distance < raycaster.near || distance > raycaster.far || Math.hypot( point.x - this.position.x, point.z - this.position.z ) > 28000 ) return;
	hits.push( { distance, point, object: this, face: { a: 0, b: 0, c: 0, normal: new Vector3( 0, 1, 0 ), materialIndex: 0 }, faceIndex: 0 } );

}

// The sea: out to the horizon, going along with the camera (seaMoves), so no edge of it is ever in sight.
export function buildSea() {

	sea = new Mesh( seaGeometry(), material() );
	sea.name = 'water';
	sea.raycast = flatHit;
	return sea;

}

// The boats going: a trail each, the ride's own first (swell.js).
const trails = new Map();
let mine = createTrail();

// How high (m) the water stands over the sea's level at a spot: its waves and other boats' wakes, less
// toward the shore. `skip`: whose wake is left out (a boat doesn't ride its own).
export function seaLift( x, z, skip = null ) {

	if ( ! shoreMap || ! painted ) return 0;
	const data = shoreMap.image.data, { x: x0, y: z0, z: scale } = shared.waterAt.value;
	const u = ( x - x0 ) * scale * SPAN - 0.5, v = ( z - z0 ) * scale * SPAN - 0.5;
	let off = REACH - SHALLOW, inland = 0;
	if ( u >= 0 && v >= 0 && u < SPAN - 1 && v < SPAN - 1 ) {

		const c = Math.floor( u ), r = Math.floor( v ), fc = u - c, fr = v - r, i = ( r * SPAN + c ) * 2, j = i + SPAN * 2;
		const read = k => ( ( data[ i + k ] * ( 1 - fc ) + data[ i + 2 + k ] * fc ) * ( 1 - fr ) + ( data[ j + k ] * ( 1 - fc ) + data[ j + 2 + k ] * fc ) * fr ) / 255;
		off = read( 0 ) * REACH - SHALLOW;
		inland = read( 1 );

	}

	const [ height, time ] = [ shared.waterSwell.value.x, shared.waterSwell.value.y ];
	const ashore = Math.min( 1, Math.max( 0, ( off - 2 ) / 14 ) );
	return ( inland > 0.5 ? 0 : swellAt( x, z, time, height ) * shoreShare( off ) ) + wakeAt( x, z, shared.waterWake.value, slots.indexOf( skip ) ) * ashore;

}

// Whose trail is drawn in which place.
let slots = [ 'ride', null, null ];

// Each frame: the ride (null unless it's a boat on the sea) and the other boats going ( { key, x, z,
// speed, beam } ), each { x, z, speed, beam }. The nearest two of the others leave wakes that show.
export function seaWakes( ride, boats, camera ) {

	const time = shared.waterSwell.value.y;
	if ( ride ) mine.update( time, ride.x, ride.z, ride.speed, ride.beam );
	else mine.update( time, mine.head?.x ?? 0, mine.head?.z ?? 0, 0, 2 );
	const seen = new Set();
	const near = [];
	for ( const boat of boats ) {

		const far = Math.hypot( boat.x - camera.x, boat.z - camera.z );
		if ( far > 600 ) continue;
		let trail = trails.get( boat.key );
		if ( ! trail ) trails.set( boat.key, trail = createTrail() );
		trail.update( time, boat.x, boat.z, boat.speed, boat.beam );
		seen.add( boat.key );
		near.push( [ far, boat.key ] );

	}

	for ( const key of trails.keys() ) if ( ! seen.has( key ) ) trails.delete( key );
	near.sort( ( a, b ) => a[ 0 ] - b[ 0 ] );
	slots = [ 'ride', near[ 0 ]?.[ 1 ] ?? null, near[ 1 ]?.[ 1 ] ?? null ];
	const packed = shared.waterWake.value;
	slots.forEach( ( key, i ) => {

		const trail = i ? trails.get( key ) : mine, at = i * POINTS * 4;
		let box = null;
		if ( trail ) box = trail.pack( time, packed, at );
		else for ( let k = at + 3; k < at + POINTS * 4; k += 4 ) packed[ k ] = - 1;
		shared.waterWakeBox.value[ i ].set( ...( box ?? [ 1, 1, - 1, - 1 ] ) );

	} );
	// Which boats' wakes are in the water itself (their flat foam isn't wanted).
	return new Set( slots.slice( 1 ).filter( Boolean ) );

}

// A flood's water (flood.js's: `uniforms` say where it lies): the sea's own where there's sea, brown over the land.
let floodPaint = null, floodTop = null;
export function floodMaterial( uniforms ) {

	return floodPaint = material( { flood: uniforms } );

}

// How high the flood lies round the camera, for what's mirrored in it, or null when there's none.
export function floodLies( y ) { floodTop = y; }

let pondPaint = null;
// The ponds' and small lakes' water (shore.js's shapes), where the map has any.
export function pondMaterial() {

	return pondPaint ??= material( { pond: true } );

}

let poolPaint = null;
// A swimming pool's water (features.js).
export function poolMaterial() {

	return poolPaint ??= material( { pool: true } );

}

// The picture of the surface, for a shader of its own (streams.js's).
export function waterPicture() {

	textures();
	return shared.waterSurface;

}

// A boat's wake, on a flat square from its stern (z 0) back to z -1: the two arms of its bow wave opening out behind
// it and the churned water between them, in a lace of foam that stays with the sea as the boat leaves it. Lit as the
// rest is, so it's no brighter than the night.
export function wakeMaterial() {

	textures();
	const made = new MeshLambertMaterial( { color: 0xf2f6f7, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: - 2, polygonOffsetUnits: - 2 } );
	made.onBeforeCompile = shader => {

		Object.assign( shader.uniforms, { waterSurface: shared.waterSurface, waterTime } );
		shader.vertexShader = 'varying vec4 vWake;\n' + shader.vertexShader.replace( '#include <project_vertex>', '#include <project_vertex>\n\tvWake = vec4( position.x * 2.0, - position.z, ( modelMatrix * vec4( transformed, 1.0 ) ).xz );' );
		shader.fragmentShader = 'varying vec4 vWake;\nuniform sampler2D waterSurface;\nuniform float waterTime;\n' + shader.fragmentShader.replace( '#include <color_fragment>', /* glsl */`#include <color_fragment>
			{
				float back = clamp( vWake.y, 0.0, 1.0 ), wide = 0.2 + 0.76 * pow( back, 0.75 ), d = abs( vWake.x ) / wide;
				float web = texture2D( waterSurface, vWake.zw / 6.1 + waterTime * 0.01 ).a * 0.6 + texture2D( waterSurface, vWake.wz / 2.3 ).a * 0.4;
				float arms = smoothstep( 0.55, 0.88, d ) * ( 1.0 - smoothstep( 0.9, 1.0, d ) ) * pow( 1.0 - back, 1.3 );
				float churn = ( 1.0 - smoothstep( 0.15, 0.6, d * wide * 2.6 ) ) * pow( 1.0 - back, 1.7 );
				float foam = arms * 0.8 + churn;
				diffuseColor.a *= clamp( smoothstep( 1.0 - foam, 1.45 - foam, web + 0.28 ) + churn * churn * 0.35, 0.0, 0.92 ) * smoothstep( 1.0, 0.8, back );
			}` );

	};

	made.customProgramCacheKey = () => 'city-wake';
	return made;

}

// The water's colours by where in the world it is: green and dark in the north, blue and clear round
// the Mediterranean, turquoise over the sand in the tropics; a river or a lake browner.
function waterLook( lat, lon, fresh ) {

	const north = Math.abs( lat );
	if ( fresh ) return north < 24 ? [ 0x1b2a20, 0x4a4a2e, 0x6e5f42 ] : [ 0x0d1f20, 0x31402c, 0x625a42 ];
	if ( north < 27 ) return [ 0x04304a, 0x1f8f90, 0xb8a981 ];
	if ( lat > 30 && lat < 46 && lon > - 6 && lon < 37 ) return [ 0x04273f, 0x1c6f7c, 0x9a9074 ];
	if ( north < 38 ) return [ 0x062a3a, 0x24655f, 0x9b8c6a ];
	return [ 0x0a2026, 0x2f4a40, 0x6f6650 ];

}

const _look = new Vector3();
let painted = null;

// How the sky's colours have changed since its reflection was drawn (sky.js's refresh).
const drawnWith = { texture: null, zenith: new Color(), horizon: new Color() };
function skyNow( sky ) {

	const { zenith, horizon } = sky.dome.material.uniforms, then = drawnWith;
	if ( then.texture !== sky.texture ) {

		then.texture = sky.texture;
		then.zenith.copy( zenith.value );
		then.horizon.copy( horizon.value );

	}

	const now = c => Math.min( 2, Math.max( 0.08, ( zenith.value[ c ] + horizon.value[ c ] ) / Math.max( 0.004, then.zenith[ c ] + then.horizon[ c ] ) ) );
	shared.waterSkyNow.value.setRGB( now( 'r' ), now( 'g' ), now( 'b' ) );

}

// Each frame: the sea kept under the camera at the tide's height, the wind on it (weather.js's:
// { east, north } or null), and the shore round about painted again as the camera moves on.
// outskirts: the squares past a built place's own (outskirts.js), or null.
// Whether the country past the square is drawn as itself (far.js): its water is all sea then, where
// without it what lies past an edge of land is painted as land.
let beyondDrawn = false;
export function drawnBeyond( on ) { beyondDrawn = on; painted = null; }

export function seaMoves( camera, tide, city, outskirts = null, wind = null, dt = 0.016, sky = null ) {

	if ( ! sea ) return;
	if ( sky ) skyNow( sky );
	sea.position.set( Math.round( camera.position.x / 50 ) * 50, tide, Math.round( camera.position.z / 50 ) * 50 );
	sea.updateMatrixWorld();
	// (The finishing pass turns this on again, each frame it's run.)
	sea.material.userData.mirrored.value = 0;
	if ( floodPaint ) floodPaint.userData.mirrored.value = 0;
	const blows = wind ? Math.hypot( wind.east, wind.north ) : 0;
	const blowing = Math.min( 1, 0.16 + blows / 15 );
	// (A sea takes a while to get up, and to go down.)
	shared.waterSwell.value.x += ( heightFor( blows ) - shared.waterSwell.value.x ) * Math.min( 1, dt * 0.25 );
	shared.waterSwell.value.y = waterTime.value;
	shared.waterAt.value.w += ( blowing - shared.waterAt.value.w ) * Math.min( 1, dt * 0.5 );
	const ground = city.data?.ground;
	if ( ! ground ) return;
	const ready = outskirts?.ready ?? [];
	const { x, z } = camera.position;
	if ( painted && painted.ground === ground && painted.tiles === ready && Math.hypot( x - painted.x, z - painted.z ) < STEP * SPAN * 0.12 ) return;
	if ( painted?.ground !== ground ) {

		// (Fresh water: no sea nor its bed anywhere far from land.)
		const out = seaDistance( ground );
		let widest = 0;
		for ( let i = 0; i < out.length; i += 7 ) if ( out[ i ] > widest ) widest = out[ i ];
		const [ lat, lon ] = city.data.origin ?? [ 49, 0 ];
		[ 'waterDeep', 'waterShallow', 'waterBed' ].forEach( ( key, i ) => shared[ key ].value.setHex( ( city.data.water ?? waterLook( lat, lon, widest < 160 ) )[ i ] ) );

	}

	painted = { ground, tiles: ready, x, z };
	paintShore( ground, ready );

}

function paintShore( ground, tiles ) {

	const data = shoreMap.image.data, half = SPAN / 2;
	// (Its points on the ground's own: x is west.)
	const c0 = Math.round( painted.x / STEP ) - half, r0 = Math.round( painted.z / STEP ) - half;
	const write = ( { columns, rows, spacing, west, north }, out, dx, dy, beyond ) => {

		for ( let r = 0; r < SPAN; r ++ ) {

			const row = ( north + dy - ( r0 + r ) * STEP ) / spacing;
			if ( ! beyond && ( row < 0 || row > rows - 1 ) ) continue;
			const rr = Math.max( 0, Math.min( rows - 1, row ) ), ri = Math.min( rows - 2, Math.floor( rr ) ), fr = rr - ri;
			for ( let c = 0; c < SPAN; c ++ ) {

				const column = ( - ( c0 + c ) * STEP - west - dx ) / spacing;
				const off = row < 0 || row > rows - 1 || column < 0 || column > columns - 1;
				if ( off && ! beyond ) continue;
				const cc = Math.max( 0, Math.min( columns - 1, column ) ), ci = Math.min( columns - 2, Math.floor( cc ) ), fc = cc - ci, i = ri * columns + ci;
				const d = ( out[ i ] * ( 1 - fc ) + out[ i + 1 ] * fc ) * ( 1 - fr ) + ( out[ i + columns ] * ( 1 - fc ) + out[ i + columns + 1 ] * fc ) * fr;
				const k = ( r * SPAN + c ) * 2;
				data[ k ] = Math.max( 0, Math.min( 255, ( ( off ? REACH : d ) + SHALLOW ) / REACH * 255 ) );
				data[ k + 1 ] = off && d < 0 && ! beyondDrawn ? 255 : 0;

			}

		}

	};

	write( ground, seaDistance( ground ), 0, 0, true );
	for ( const tile of tiles ) if ( tile.ground ) write( tile.ground, seaDistance( tile.ground ), tile.dx, tile.dy, false );
	shoreMap.needsUpdate = true;
	shared.waterAt.value.set( ( c0 - 0.5 ) * STEP, ( r0 - 0.5 ) * STEP, 1 / ( STEP * SPAN ), shared.waterAt.value.w );

}

// Whether there's water in front of the camera, near enough to show anything mirrored: any of the shore
// map's points (a few hundred of them) within REACHES m, in view.
const REACHES = 1200;
function waterAhead( camera ) {

	if ( ! shoreMap || ! painted ) return false;
	camera.getWorldDirection( _look );
	const data = shoreMap.image.data, x0 = shared.waterAt.value.x, z0 = shared.waterAt.value.y, wide = Math.cos( Math.min( 1.4, camera.fov * Math.PI / 360 * Math.max( 1, camera.aspect ) * 1.25 ) );
	for ( let r = 4; r < SPAN; r += 8 ) for ( let c = 4; c < SPAN; c += 8 ) {

		if ( data[ ( r * SPAN + c ) * 2 ] < 255 * ( SHALLOW + 1 ) / REACH || data[ ( r * SPAN + c ) * 2 + 1 ] ) continue;
		const dx = x0 + c * STEP - camera.position.x, dz = z0 + r * STEP - camera.position.z, dy = - camera.position.y, d = Math.hypot( dx, dy, dz );
		if ( d < 90 || ( d < REACHES + camera.position.y && ( dx * _look.x + dy * _look.y + dz * _look.z ) / d > wide ) ) return true;

	}

	return false;

}

// The finishing pass's part (look.js), on a computer: the city in the water. For each pixel of it, the
// way its ripple throws the view is followed across the picture until it meets something standing there
// (its depth says where), and that takes the place of the sky mirrored in the water's own shader. What's off the
// screen or hidden can't be found: there the sky stays, eased in. Costs a few dozen reads of the depth a
// water pixel and nothing for the rest, and draws nothing again; not run with no water about.
//
// Returns { pass, update() } or null (?water=0).
export function waterMirror( pp, camera, scene ) {

	if ( new URLSearchParams( location.search ).get( 'water' ) === '0' ) return null;
	textures();
	const uniforms = new Map( [
		...[ 'waterTime', 'waterSurface', 'waterAt', 'waterSkyNow' ].map( key => [ key, shared[ key ] ] ),
		[ 'waterSkyMap', new Uniform( null ) ],
		[ 'waterEye', new Uniform( new Vector4() ) ],
		[ 'waterRays', new Uniform( new Matrix4() ) ],
		[ 'waterView', new Uniform( new Matrix4() ) ],
		[ 'waterLens', new Uniform( new Matrix4() ) ],
	] );
	const STEPS = 44;
	const effect = new pp.Effect( 'WaterMirror', /* glsl */`
uniform sampler2D waterSkyMap;
uniform vec3 waterSkyNow;
uniform vec4 waterEye;
uniform mat4 waterRays;
uniform mat4 waterView;
uniform mat4 waterLens;
#define envMap waterSkyMap
#define ENVMAP_TYPE_CUBE_UV
${ ShaderChunk.cube_uv_reflection_fragment }
${ WAVES }
float waterDeepAt( const in vec2 uv ) {
	// How far ahead of the camera what's drawn there is (m); the open sky, nothing.
	float z = readDepth( uv );
	return z >= 1.0 ? 1e9 : - getViewZ( z );
}
void mainImage( const in vec4 inputColor, const in vec2 uv, const in float depth, out vec4 outputColor ) {
	outputColor = vec4( inputColor.rgb, 1.0 );
	vec4 lens = waterRays * vec4( uv * 2.0 - 1.0, 0.5, 1.0 );
	vec3 look = normalize( lens.xyz / lens.w - waterEye.xyz );
	float away = ( waterEye.w - waterEye.y ) / min( look.y, - 1e-4 );
	vec2 p = waterEye.xz + look.xz * away;
	vec2 gx = dFdx( p ), gy = dFdy( p );
	float share = 1.0 - inputColor.a;
	if ( share < 0.012 || look.y > - 1e-4 ) return;
	// (Read a little smoother than the water's own shine: ripples of a pixel or two only speckle the edges of what's mirrored.)
	vec4 waves = waterWaves( p, gx * ( 1.6 + 2.2 * waterAt.w ), gy * ( 1.6 + 2.2 * waterAt.w ) );
	vec3 r = waterBounce( look, normalize( vec3( - waves.x, 1.0, - waves.y ) ), waves.z );
	vec3 from = ( waterView * vec4( p.x, waterEye.w, p.y, 1.0 ) ).xyz, way = mat3( waterView ) * r;
	// The mirrored ray across the picture: to 2.5 km off, or where it'd pass the camera.
	float reach = 2500.0;
	if ( way.z > 0.0 ) reach = min( reach, ( - cameraNear - from.z ) / way.z * 0.9 );
	if ( reach < 0.5 ) return;
	vec4 a = waterLens * vec4( from, 1.0 ), b = waterLens * vec4( from + way * reach, 1.0 );
	vec3 near = vec3( a.xy / a.w * 0.5 + 0.5, 1.0 / a.w ), far = vec3( b.xy / b.w * 0.5 + 0.5, 1.0 / b.w );
	vec3 run = far - near;
	// (Only as far as the picture's edge.)
	vec2 edge = max( ( vec2( 1.0 ) - near.xy ) / ( abs( run.xy ) + 1e-6 ) * step( 0.0, run.xy ), near.xy / ( abs( run.xy ) + 1e-6 ) * step( run.xy, vec2( 0.0 ) ) );
	run *= min( 1.0, min( edge.x, edge.y ) );
	float jitter = fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( 0.06711056, 0.00583715 ) ) ) );
	float start = 1.0 / near.z, last = start, found = - 1.0, before = 0.0;
	for ( int i = 0; i < ${ STEPS }; i ++ ) {
		float s = ( float( i ) + 0.5 + 0.45 * jitter ) / ${ STEPS.toFixed( 1 ) };
		// (Finer steps near the water's edge, where what's mirrored starts.)
		s *= 0.35 + 0.65 * s;
		vec3 q = near + run * s;
		float ray = 1.0 / q.z, seen = waterDeepAt( q.xy );
		// Met: the ray's gone behind what's there, which stands beyond where the step began (not
		// something nearer to us than the water, which the ray passes behind).
		if ( seen < ray - 0.02 - ray * 0.0006 && seen > last * 0.9 - 2.0 && seen > start * 0.9 ) { found = s; break; }
		before = s;
		last = min( ray, 3000.0 );
	}
	if ( found < 0.0 ) return;
	for ( int i = 0; i < 5; i ++ ) {
		float s = ( before + found ) * 0.5;
		vec3 q = near + run * s;
		if ( waterDeepAt( q.xy ) < 1.0 / q.z ) found = s; else before = s;
	}
	vec3 hit = near + run * found;
	// What's there, drawn out up and down by the ripples too small to see: further, the further it's come.
	float gone = max( 1.0 / hit.z - start, 0.0 );
	float smear = clamp( sqrt( waves.z ) * 1.5 * gone / ( gone + start ) + 0.0025, 0.0, 0.1 );
	vec3 mirrored = vec3( 0.0 );
	for ( int i = 0; i < 5; i ++ ) {
		vec2 at = hit.xy + vec2( 0.0, ( float( i ) - 2.0 + ( jitter - 0.5 ) ) * 0.5 * smear );
		mirrored += min( texture2D( inputBuffer, clamp( at, vec2( 0.002 ), vec2( 0.998 ) ) ).rgb, vec3( 8.0 ) );
	}
	mirrored *= 0.2;
	float sure = smoothstep( 0.0, 0.05, hit.x ) * smoothstep( 0.0, 0.05, 1.0 - hit.x ) * smoothstep( 0.0, 0.07, 1.0 - hit.y );
	vec3 sky = textureCubeUV( waterSkyMap, r, waterBlur( waves.z ) ).rgb * waterSkyNow;
	outputColor.rgb = max( inputColor.rgb + ( mirrored - sky ) * share * sure, vec3( 0.0 ) );
}
`, {
		blendFunction: pp.BlendFunction.NORMAL,
		attributes: pp.EffectAttribute.DEPTH | pp.EffectAttribute.CONVOLUTION,
		uniforms,
	} );
	const pass = new pp.EffectPass( camera, effect );
	let tall = 0, wait = 0, ahead = false;
	return {
		pass,
		effect,
		// Given up for good on a slow computer (main.js).
		off: false,
		// Each frame, before the scene's drawn. first: run it whatever's in view, so it's ready before the shore.
		update( first = false ) {

			const sky = scene.environment;
			if ( wait -- <= 0 ) { wait = 12; ahead = floodTop !== null || waterAhead( camera ); }
			pass.enabled = ! this.off && ( ahead || first ) && !! sky?.image?.height && camera.position.y > ( floodTop ?? sea?.position.y ?? 0 ) + 0.05;
			// (One height of water can be mirrored in: the flood's, while there's one.)
			// (A rough sea mirrors no shore.)
			if ( sea ) sea.material.userData.mirrored.value = pass.enabled && floodTop === null ? 1 - Math.min( 1, Math.max( 0, ( shared.waterSwell.value.x - 0.35 ) / 0.65 ) ) : 0;
			if ( floodPaint ) floodPaint.userData.mirrored.value = pass.enabled && floodTop !== null ? 1 : 0;
			if ( ! pass.enabled ) return;
			if ( sky.image.height !== tall ) {

				// (three.js's own numbers for reading a prefiltered sky.)
				tall = sky.image.height;
				const mip = Math.log2( tall ) - 2;
				effect.defines.set( 'CUBEUV_TEXEL_WIDTH', String( 1 / ( 3 * Math.max( 2 ** mip, 7 * 16 ) ) ) );
				effect.defines.set( 'CUBEUV_TEXEL_HEIGHT', String( 1 / tall ) );
				effect.defines.set( 'CUBEUV_MAX_MIP', `${ mip }.0` );
				effect.setChanged();

			}

			camera.updateMatrixWorld();
			uniforms.get( 'waterSkyMap' ).value = sky;
			uniforms.get( 'waterEye' ).value.set( camera.position.x, camera.position.y, camera.position.z, floodTop ?? sea?.position.y ?? 0 );
			uniforms.get( 'waterView' ).value.copy( camera.matrixWorldInverse );
			uniforms.get( 'waterLens' ).value.copy( camera.projectionMatrix );
			uniforms.get( 'waterRays' ).value.multiplyMatrices( camera.matrixWorld, camera.projectionMatrixInverse );

		},
	};

}
