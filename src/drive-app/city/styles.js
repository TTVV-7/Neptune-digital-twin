import { DepthTexture, HalfFloatType, Mesh, NearestFilter, LinearFilter, NoToneMapping, OrthographicCamera, PlaneGeometry, Scene, ShaderMaterial, UnsignedIntType, Vector2, Vector3, Vector4, Matrix4, WebGLRenderTarget } from 'three';
import { GRADE } from './grade.js';

// City Drive in another look: the city's drawn once into a picture with its depth, and one full-screen
// pass redraws that as a comic, a sunset poster, a toy town, neon, a sketch or an old console game.
// Nothing in the city changes: no new models, no new pictures to download. It takes the place of the
// finishing pass (look.js) on a computer, so it costs less than the usual look there; a phone
// draws the city into a picture first, which it otherwise doesn't.
//
// The lines come from the depth alone. The depth buffer's value goes evenly across the screen on any
// flat surface, so where it bends (its second difference isn't nought) there's an edge or a crease.
//
// Greys are what give the city away: most of it is asphalt, concrete and glass. So each look tints what
// has little colour of its own by how lit it is, and leaves what has some (signs, trees, cars) alone.

export const STYLES = [
	{ id: 'real', name: 'Real' },
	{ id: 'comic', name: 'Comic' },
	{ id: 'poster', name: 'Poster' },
	{ id: 'toy', name: 'Toy town' },
	{ id: 'neon', name: 'Neon' },
	{ id: 'sketch', name: 'Sketch' },
	{ id: 'retro', name: 'Retro' },
];
const STORAGE = 'city-style';
// The old console's lines down the screen.
const RETRO_LINES = 270;

// 1: the ground's stones and grain as they are; more: smoothed out to their own colour (ground-materials.js).
export const flatGround = { value: 1 };

const COMMON = /* glsl */`
precision highp float;
uniform sampler2D picture;
uniform highp sampler2D depths;
uniform vec2 size;
uniform vec2 span;
uniform mat4 toWorld;
uniform vec3 toSun;
uniform float exposure;
uniform float dark;
varying vec2 vUv;
${ GRADE }
const vec3 LUMA = vec3( 0.2126, 0.7152, 0.0722 );
float lum( vec3 c ) { return dot( c, LUMA ); }
vec3 squash( vec3 c ) { c = min( max( c, 0.0 ), vec3( 60.0 ) ); return c / ( 1.0 + max( c.r, max( c.g, c.b ) ) ); }
vec3 unsquash( vec3 c ) { return c / max( 1.0 - max( c.r, max( c.g, c.b ) ), 0.004 ); }
vec3 shown( vec3 c ) {
	// (A night as dark as the real look's is only murk once it's flat colours.)
	c = cityGrade( c * exposure * ( 1.0 + 1.6 * dark ) );
	return mix( c * 12.92, 1.055 * pow( max( c, vec3( 0.0031308 ) ), vec3( 1.0 / 2.4 ) ) - 0.055, step( vec3( 0.0031308 ), c ) );
}
vec3 plain( vec2 uv ) { return shown( texture2D( picture, uv ).rgb ); }
float depthAt( vec2 uv ) { return texture2D( depths, uv ).r; }
// How far ahead (m) a depth is; the camera's near and far.
uniform vec2 reach;
uniform vec4 ride;
float ahead( float d ) { return reach.x * reach.y / ( reach.y - d * ( reach.y - reach.x ) ); }
// Where in the world a spot on the screen is.
vec3 viewAt( vec2 uv, float d ) { float z = ahead( d ); return vec3( ( uv * 2.0 - 1.0 ) * span * z, - z ); }
// Pixels as if the picture were 720 lines high.
#define PX ( vec2( size.y / 720.0 ) / size )
// Small detail painted over: of the four corners round a pixel, the evenest one's colour (Kuwahara's way).
vec3 painted( vec2 uv, float r ) {
	vec3 best = vec3( 0.0 );
	float least = 1e9;
	for ( int q = 0; q < 4; q ++ ) {
		vec2 way = vec2( q == 0 || q == 3 ? 1.0 : -1.0, q < 2 ? 1.0 : -1.0 );
		vec3 sum = vec3( 0.0 ), square = vec3( 0.0 );
		for ( int i = 0; i < 3; i ++ ) for ( int j = 0; j < 3; j ++ ) {
			vec3 c = squash( texture2D( picture, uv + way * vec2( float( i ), float( j ) ) * 0.5 * r * PX ).rgb );
			sum += c; square += c * c;
		}
		sum /= 9.0;
		float spread = dot( square / 9.0 - sum * sum, vec3( 1.0 ) );
		if ( spread < least ) { least = spread; best = sum; }
	}
	return shown( unsquash( best ) );
}
// 0 to 1: how much of an edge is here, for a line w pixels wide. (Read at whole pixels: between them
// the depth jumps, and rings show where nothing is.)
float edge( vec2 uv, float w ) {
	ivec2 at = ivec2( uv * size ), most = ivec2( size ) - 1;
	int p = max( 1, int( w * 0.5 * size.y / 720.0 + 0.5 ) );
	#define AT( x, y ) texelFetch( depths, clamp( at + ivec2( x, y ), ivec2( 0 ), most ), 0 ).r
	float d = AT( 0, 0 ), l = AT( - p, 0 ), r = AT( p, 0 ), u = AT( 0, p ), b = AT( 0, - p );
	float z = ahead( d );
	// (1 - depth goes as one over the distance: times the distance, the same crease counts the same far off.)
	float bend = ( abs( l + r - 2.0 * d ) + abs( u + b - 2.0 * d ) ) * z / reach.x;
	// A step of a few centimetres in the ground is paint, not an edge. (Ground: what's above and below on
	// the screen lies further off and nearer, hardly higher or lower.)
	vec2 x = vec2( float( p ), 0.0 ) / size, y = vec2( 0.0, float( p ) ) / size;
	mat3 turn = mat3( toWorld );
	vec3 c = viewAt( uv, d ), over = turn * ( viewAt( uv + y, u ) - c ), under = turn * ( viewAt( uv - y, b ) - c );
	// (Paint's drawn a little nearer than it is, so it isn't lost in the street: more so far off.)
	float paint = 0.09 + z * 0.007, rise = max( abs( over.y ), abs( under.y ) );
	if ( rise < paint && min( length( over.xz ), length( under.xz ) ) > rise * 1.5 && max( abs( ( turn * ( viewAt( uv - x, l ) - c ) ).y ), abs( ( turn * ( viewAt( uv + x, r ) - c ) ).y ) ) < paint ) return 0.0;
	return smoothstep( 0.0035, 0.011, bend / max( w * 0.5, 1.0 ) ) * ( 1.0 - smoothstep( 500.0, 1500.0, z ) );
}
// Where something's drawn on a flat wall: window frames, joints.
float drawn( vec2 uv, float w ) {
	vec2 p = PX * w * 0.5;
	#define TONE( o ) lum( squash( texture2D( picture, uv + o ).rgb ) )
	float a = TONE( vec2( 0.0 ) ), l = TONE( - vec2( p.x, 0.0 ) ), r = TONE( vec2( p.x, 0.0 ) ), u = TONE( vec2( 0.0, p.y ) ), b = TONE( - vec2( 0.0, p.y ) );
	return smoothstep( 0.05, 0.22, ( abs( l - r ) + abs( u - b ) ) / ( a + 0.12 ) );
}
// Which way what's here faces, in the world.
vec3 facing( vec2 uv, float d ) {
	vec2 p = 1.0 / size;
	vec3 c = viewAt( uv, d );
	vec2 e = vec2( p.x, 0.0 ), n = vec2( 0.0, p.y );
	vec3 r = viewAt( uv + e, depthAt( uv + e ) ) - c, l = c - viewAt( uv - e, depthAt( uv - e ) );
	vec3 u = viewAt( uv + n, depthAt( uv + n ) ) - c, b = c - viewAt( uv - n, depthAt( uv - n ) );
	vec3 dx = abs( r.z ) < abs( l.z ) ? r : l, dy = abs( u.z ) < abs( b.z ) ? u : b;
	return normalize( ( toWorld * vec4( cross( dx, dy ), 0.0 ) ).xyz );
}
float colourful( vec3 c ) { float hi = max( c.r, max( c.g, c.b ) ), lo = min( c.r, min( c.g, c.b ) ); return ( hi - lo ) / max( hi, 0.3 ); }
float leafy( vec3 c ) { return smoothstep( 0.02, 0.10, c.g - max( c.r * 1.02, c.b ) ); }
// A soft colour that changes slowly across town, so one block isn't the next one's.
vec3 block( vec2 at ) { float h = sin( at.x / 47.0 ) + sin( at.y / 61.0 + 1.3 ) + sin( ( at.x + at.y ) / 83.0 ); return 0.5 + 0.5 * cos( h * 1.9 + vec3( 0.0, 1.7, 3.6 ) ); }
vec3 vivid( vec3 c, float k ) { return clamp( mix( vec3( lum( c ) ), c, k ), 0.0, 1.0 ); }
// A run of colours by how light it is.
vec3 ramp( float t, vec3 a, vec3 b, vec3 c, vec3 d ) { t = clamp( t, 0.0, 1.0 ) * 3.0; return t < 1.0 ? mix( a, b, t ) : t < 2.0 ? mix( b, c, t - 1.0 ) : mix( c, d, t - 2.0 ); }
float dither4( vec2 p ) {
	ivec2 q = ivec2( mod( p, 4.0 ) );
	int i = q.x + q.y * 4;
	float m[ 16 ] = float[ 16 ]( 0.0, 8.0, 2.0, 10.0, 12.0, 4.0, 14.0, 6.0, 3.0, 11.0, 1.0, 9.0, 15.0, 7.0, 13.0, 5.0 );
	return ( m[ i ] + 0.5 ) / 16.0 - 0.5;
}
`;

const LOOKS = {

	// Ink lines, a few flat tones, warm light and blue-violet shade, dots printed in the darkest.
	comic: /* glsl */`
	vec3 c = painted( vUv, sky ? 5.0 : 3.5 );
	float l = pow( lum( c ), 0.72 );
	float steps = 5.0, at = l * steps, tone = ( floor( at ) + smoothstep( 0.42, 0.58, fract( at ) ) ) / steps;
	float own = smoothstep( 0.12, 0.36, colourful( c ) ), leaf = leafy( c );
	if ( sky ) c = mix( mix( vec3( 0.10, 0.56, 0.93 ), vec3( 0.58, 0.88, 0.98 ), smoothstep( 0.35, 0.75, tone ) ), vec3( 1.0, 0.99, 0.94 ), smoothstep( 0.76, 0.84, tone ) ) * mix( 1.0, 0.35, dark );
	else {
		vec3 where = ( toWorld * vec4( viewAt( vUv, d ), 1.0 ) ).xyz;
		float up = step( 0.85, facing( vUv, d ).y ), wall = ( 1.0 - up ) * smoothstep( 2.0, 7.0, where.y - ride.y );
		vec3 grey = ramp( tone, vec3( 0.13, 0.11, 0.34 ), vec3( 0.36, 0.43, 0.70 ), vec3( 0.86, 0.80, 0.76 ), vec3( 1.0, 0.96, 0.84 ) );
		grey = mix( grey, grey * ( 0.72 + 0.5 * block( where.xz ) ), wall * 0.8 );
		vec3 bold = vivid( c / max( l, 0.05 ) * max( tone, 0.24 ), 1.5 ) * 1.12;
		c = mix( grey, bold, own );
		vec2 dots = mat2( 0.7071, 0.7071, -0.7071, 0.7071 ) * ( vUv / PX ) / 5.0;
		float dot_ = length( fract( dots ) - 0.5 );
		c *= 1.0 - 0.28 * smoothstep( 0.36, 0.28, dot_ ) * smoothstep( 0.5, 0.36, l );
		c = mix( c, vec3( 0.06, 0.04, 0.14 ), edge( vUv, 2.6 ) * ( 1.0 - 0.7 * leaf ) );
	}`,

	// A travel poster at sunset: flat layers of colour that go from plum to gold with distance.
	poster: /* glsl */`
	vec3 c = painted( vUv, 4.0 );
	float l = lum( c );
	float own = smoothstep( 0.22, 0.6, colourful( c ) );
	vec3 near = ramp( l * 1.15, vec3( 0.13, 0.07, 0.24 ), vec3( 0.45, 0.19, 0.42 ), vec3( 0.93, 0.47, 0.38 ), vec3( 1.0, 0.86, 0.60 ) );
	c = mix( near, vivid( c, 1.3 ) * vec3( 1.12, 0.92, 0.86 ), own * 0.75 );
	float layer = 1.0 - exp( - z / 420.0 );
	layer = ( floor( layer * 7.0 ) + smoothstep( 0.35, 0.65, fract( layer * 7.0 ) ) ) / 7.0;
	vec3 up = normalize( ( toWorld * vec4( viewAt( vUv, 0.5 ), 0.0 ) ).xyz );
	float rise = clamp( up.y * 1.7, 0.0, 1.0 );
	vec3 air = mix( vec3( 1.0, 0.74, 0.46 ), vec3( 0.98, 0.46, 0.42 ), smoothstep( 0.0, 0.28, rise ) );
	air = mix( air, vec3( 0.42, 0.24, 0.50 ), smoothstep( 0.22, 0.95, rise ) );
	if ( sky ) {
		float cloud = smoothstep( 0.52, 0.72, l );
		c = mix( air, mix( vec3( 1.0, 0.80, 0.62 ), air, 0.35 ), cloud * 0.7 );
		float sun = length( up - normalize( vec3( toSun.x, 0.0, toSun.z ) + vec3( 0.0, 0.16, 0.0 ) ) );
		c = mix( c, vec3( 1.0, 0.95, 0.76 ), smoothstep( 0.085, 0.08, sun ) );
	} else c = mix( c, mix( vec3( 1.0, 0.70, 0.45 ), air, 0.5 ), layer * 0.85 );
	c *= mix( vec3( 1.0 ), vec3( 0.80, 0.80, 1.0 ), dark );`,

	// A model on a table: sunny sweet colours, and a lens that only holds the ride's stretch sharp.
	toy: /* glsl */`
	float at = ahead( depthAt( vec2( 0.5, 0.3 ) ) );
	float off = sky ? 1.0 : smoothstep( 14.0, 130.0, z ) + smoothstep( 5.5, 2.5, z );
	float tilt = smoothstep( 0.18, 0.46, abs( vUv.y - 0.40 ) );
	float r = 9.0 * clamp( max( off * 0.8, tilt * off ), 0.0, 1.0 );
	vec3 sum = squash( texture2D( picture, vUv ).rgb );
	float weight = 1.0;
	for ( int i = 1; i <= 28; i ++ ) {
		float a = float( i ) * 2.39996, far = sqrt( float( i ) / 28.0 );
		vec2 at_ = vUv + vec2( cos( a ), sin( a ) ) * far * r * PX;
		// (Nothing sharp and near is smeared into what's behind it.)
		float w = ahead( depthAt( at_ ) ) < z * 0.6 && z > 20.0 ? 0.08 : 1.0;
		sum += squash( texture2D( picture, at_ ).rgb ) * w;
		weight += w;
	}
	vec3 c = shown( unsquash( sum / weight ) );
	float l = lum( c );
	float own = smoothstep( 0.14, 0.4, colourful( c ) );
	vec3 n = sky ? vec3( 0.0, 1.0, 0.0 ) : facing( vUv, d );
	float ground = smoothstep( 0.7, 0.9, n.y );
	vec3 where = ( toWorld * vec4( viewAt( vUv, d ), 1.0 ) ).xyz;
	vec3 candy = mix( vec3( 1.0 ), 0.66 + 0.5 * block( where.xz ), 0.85 * smoothstep( 2.0, 7.0, where.y - ride.y ) );
	vec3 walls = ramp( pow( l, 0.8 ), vec3( 0.20, 0.18, 0.42 ), vec3( 0.50, 0.52, 0.74 ), vec3( 0.98, 0.86, 0.78 ), vec3( 1.0, 0.98, 0.92 ) ) * candy;
	vec3 floor_ = ramp( pow( l, 0.95 ), vec3( 0.20, 0.23, 0.40 ), vec3( 0.40, 0.50, 0.62 ), vec3( 0.93, 0.80, 0.66 ), vec3( 1.0, 0.95, 0.84 ) );
	vec3 sweet = vivid( pow( c, vec3( 0.76 ) ), 1.6 );
	c = mix( mix( walls, floor_, ground ), sweet, own );
	if ( sky ) c = mix( vec3( 0.42, 0.78, 0.97 ), vec3( 1.0, 0.97, 0.93 ), smoothstep( 0.45, 0.85, l ) );
	c *= mix( vec3( 1.0 ), vec3( 0.72, 0.76, 1.0 ), dark );`,

	// The city as light: black glass, glowing edges, a grid on the ground. Signs and lamps stay lit.
	neon: /* glsl */`
	vec3 c = plain( vUv );
	float l = lum( c ), own = colourful( c );
	vec3 night = mix( vec3( 0.015, 0.012, 0.05 ), vec3( 0.07, 0.05, 0.17 ), l );
	if ( sky ) {
		float rise = clamp( normalize( ( toWorld * vec4( viewAt( vUv, 0.5 ), 0.0 ) ).xyz ).y * 2.2, 0.0, 1.0 );
		c = mix( vec3( 0.62, 0.10, 0.48 ), vec3( 0.03, 0.02, 0.12 ), pow( rise, 0.45 ) );
	} else {
		vec3 n = facing( vUv, d );
		vec3 where = ( toWorld * vec4( viewAt( vUv, d ), 1.0 ) ).xyz;
		float ground = smoothstep( 0.8, 0.95, n.y );
		float calm = 1.0 - 0.72 * leafy( c );
		float line = ( edge( vUv, 1.6 ) + drawn( vUv, 1.6 ) * mix( 0.42, 0.6, ground ) * smoothstep( 260.0, 40.0, z ) ) * calm, glow = ( edge( vUv, 6.0 ) * 0.30 + edge( vUv, 14.0 ) * 0.17 ) * calm;
		vec3 tube = mix( vec3( 0.10, 0.92, 1.0 ), vec3( 1.0, 0.16, 0.74 ), smoothstep( 6.0, 70.0, where.y ) );
		if ( ground < 0.5 && length( where - ride.xyz ) < ride.w ) tube = vec3( 1.0, 0.72, 0.18 );
		// Floors up the towers, 10 m to a line, and a 5 m grid on the ground.
		float px = z * span.y * 2.0 / size.y;
		float level = abs( fract( where.y / 10.0 + 0.5 ) - 0.5 ) * 10.0;
		float floors = ( 1.0 - ground ) * smoothstep( px * 1.6, 0.0, level ) * smoothstep( 300.0, 60.0, z ) * 0.35;
		vec2 cell = abs( fract( where.xz / 5.0 + 0.5 ) - 0.5 ) * 5.0;
		float graze = px / max( abs( dot( normalize( viewAt( vUv, d ) ), ( vec4( n, 0.0 ) * toWorld ).xyz ) ), 0.04 );
		float grid = ground * smoothstep( graze * 1.3, 0.0, min( cell.x, cell.y ) ) * smoothstep( 130.0, 20.0, z ) * 0.55;
		vec3 lit = vivid( c, 1.5 ) * smoothstep( 0.35, 0.75, own ) * smoothstep( 0.12, 0.4, max( c.r, max( c.g, c.b ) ) ) * 0.95;
		c = night + lit + tube * ( line + glow + floors ) + vec3( 0.42, 0.22, 1.0 ) * grid;
		c = mix( c, vec3( 0.40, 0.07, 0.38 ), 1.0 - exp( - z / 900.0 ) );
	}`,

	// Pencil and wash on paper: hatched where it's dark, and only what's really coloured has colour.
	sketch: /* glsl */`
	vec3 wash = painted( vUv, 6.0 );
	float l = lum( painted( vUv, 2.5 ) );
	vec2 p = vUv / PX;
	float grain = fract( sin( dot( floor( p * 0.9 ), vec2( 12.9, 78.2 ) ) ) * 4375.5 );
	vec3 paper = vec3( 0.975, 0.955, 0.91 ) - 0.025 * grain;
	float own = smoothstep( 0.2, 0.5, colourful( wash ) );
	vec3 c = paper * mix( vec3( 1.0 ), mix( vec3( 0.80, 0.84, 0.93 ), vec3( 1.0 ), smoothstep( 0.1, 0.55, l ) ), 1.0 );
	c = mix( c, paper * mix( vec3( 1.0 ), vivid( pow( wash, vec3( 0.6 ) ), 1.6 ), 0.88 ), own );
	vec3 ink = vec3( 0.16, 0.17, 0.25 );
	if ( sky ) c = mix( paper, vec3( 0.66, 0.84, 0.93 ), ( 1.0 - smoothstep( 0.45, 0.8, l ) ) * 0.75 );
	else {
		float wave = sin( p.x * 0.05 ) * 0.6 + sin( p.y * 0.037 ) * 0.6;
		float one = abs( fract( ( p.x + p.y + wave ) / 6.0 ) - 0.5 ) * 2.0, two = abs( fract( ( p.x - p.y + wave ) / 6.0 ) - 0.5 ) * 2.0;
		float k = smoothstep( 0.42, 0.12, l ), k2 = smoothstep( 0.20, 0.05, l );
		c = mix( c, ink, 0.42 * smoothstep( 1.0 - 0.45 * k, 1.15 - 0.45 * k, one ) * k );
		c = mix( c, ink, 0.42 * smoothstep( 1.0 - 0.45 * k2, 1.15 - 0.45 * k2, two ) * k2 );
		vec2 shake = vec2( sin( p.y * 0.11 ) + sin( p.x * 0.07 ), sin( p.x * 0.13 ) + sin( p.y * 0.05 ) ) * 0.45 * PX;
		vec2 at = vUv + shake;
		c = mix( c, ink, edge( at, 1.9 ) * ( 0.75 + 0.25 * grain ) * ( 1.0 - 0.6 * leafy( wash ) ) );
		c = mix( c, paper, 0.75 * ( 1.0 - exp( - z / 900.0 ) ) );
	}`,

	// A 32-bit console: big pixels, few colours, dithered.
	retro: /* glsl */`
	vec3 c = plain( vUv );
	float l = lum( c );
	float own = smoothstep( 0.12, 0.4, colourful( c ) );
	vec3 grey = ramp( pow( l, 0.8 ), vec3( 0.06, 0.07, 0.20 ), vec3( 0.24, 0.33, 0.50 ), vec3( 0.80, 0.70, 0.58 ), vec3( 1.0, 0.95, 0.78 ) );
	c = mix( grey, vivid( pow( c, vec3( 0.85 ) ), 1.5 ), own );
	if ( sky ) c = mix( vec3( 0.20, 0.42, 0.90 ), vec3( 0.86, 0.94, 1.0 ), smoothstep( 0.35, 0.9, l ) ) * mix( 1.0, 0.3, dark );
	else c = mix( c, vec3( 0.62, 0.74, 0.93 ) * mix( 1.0, 0.25, dark ), smoothstep( 120.0, 900.0, z ) * 0.85 );
	c = floor( clamp( c + dither4( gl_FragCoord.xy ) / 15.0, 0.0, 1.0 ) * 15.0 + 0.5 ) / 15.0;`,

};

// ride(): where the ride is (world space), for its own colour. sun: toward the sun (world space); night(): how dark it is (0 to 1); touch: a phone or tablet.
export function createStyles( { renderer, scene, camera, sun, night = () => 0, ride = () => null, touch = false } ) {

	let id = 'real', target = null, small = null, mesh = null;
	const materials = {}, stage = new Scene(), eye = new OrthographicCamera( - 1, 1, 1, - 1, 0, 1 ), drawn = new Vector2();
	const uniforms = {
		picture: { value: null }, depths: { value: null }, size: { value: new Vector2() }, span: { value: new Vector2() }, reach: { value: new Vector2() },
		toWorld: { value: new Matrix4() }, toSun: { value: sun ?? new Vector3( 0, 1, 0 ) }, ride: { value: new Vector4() }, exposure: { value: 1 }, dark: { value: 0 },
	};
	const pass = body => new ShaderMaterial( {
		uniforms, depthTest: false, depthWrite: false, toneMapped: false,
		vertexShader: 'varying vec2 vUv;\nvoid main() { vUv = uv; gl_Position = vec4( position.xy, 0.0, 1.0 ); }',
		fragmentShader: `${ COMMON }
void main() {
	float d = depthAt( vUv ), z = ahead( d );
	bool sky = d > 0.99999;
	${ body }
	gl_FragColor = vec4( clamp( c, 0.0, 1.0 ), 1.0 );
}`,
	} );

	function fit() {

		renderer.getDrawingBufferSize( drawn );
		if ( id === 'retro' ) drawn.set( Math.round( drawn.x / drawn.y * RETRO_LINES ), RETRO_LINES );
		// (The old console's edges are meant to be rough; a phone's many small pixels hide most of them.)
		const samples = id === 'retro' ? 0 : touch ? 0 : 4;
		if ( target && ( target.width !== drawn.x || target.height !== drawn.y || target.samples !== samples ) ) drop();
		if ( target ) return;
		target = new WebGLRenderTarget( drawn.x, drawn.y, { type: HalfFloatType, samples, depthTexture: new DepthTexture( drawn.x, drawn.y, UnsignedIntType ) } );
		target.texture.minFilter = target.texture.magFilter = LinearFilter;
		target.depthTexture.minFilter = target.depthTexture.magFilter = NearestFilter;
		if ( id === 'retro' ) {

			small = new WebGLRenderTarget( drawn.x, drawn.y, { depthBuffer: false } );
			small.texture.magFilter = small.texture.minFilter = NearestFilter;

		}

	}

	function drop() {

		target?.depthTexture?.dispose();
		target?.dispose();
		small?.dispose();
		target = small = null;

	}

	const copy = new ShaderMaterial( { uniforms: { from: { value: null } }, depthTest: false, depthWrite: false, toneMapped: false,
		vertexShader: 'varying vec2 vUv;\nvoid main() { vUv = uv; gl_Position = vec4( position.xy, 0.0, 1.0 ); }',
		fragmentShader: 'uniform sampler2D from;\nvarying vec2 vUv;\nvoid main() { gl_FragColor = texture2D( from, vUv ); }' } );

	const styles = {
		get id() { return id; },
		get on() { return id !== 'real'; },
		get name() { return STYLES.find( s => s.id === id ).name; },
		pick( to, keep = true ) {

			id = STYLES.some( s => s.id === to ) ? to : 'real';
			flatGround.value = id === 'real' ? 1 : 40;
			drop();
			if ( keep ) try { localStorage.setItem( STORAGE, id ); } catch { /* private mode */ }

		},
		next() { styles.pick( STYLES[ ( STYLES.findIndex( s => s.id === id ) + 1 ) % STYLES.length ].id ); },
		render() {

			fit();
			mesh ??= stage.add( new Mesh( new PlaneGeometry( 2, 2 ) ) ).children[ 0 ];
			mesh.frustumCulled = false;
			const tone = renderer.toneMapping;
			renderer.toneMapping = NoToneMapping;
			try {

				renderer.setRenderTarget( target );
				renderer.render( scene, camera );
				uniforms.picture.value = target.texture;
				uniforms.depths.value = target.depthTexture;
				uniforms.size.value.copy( drawn );
				const up = Math.tan( camera.fov * Math.PI / 360 ) / camera.zoom;
				uniforms.span.value.set( up * camera.aspect, up );
				uniforms.reach.value.set( camera.near, camera.far );
				uniforms.toWorld.value.copy( camera.matrixWorld );
				uniforms.exposure.value = renderer.toneMappingExposure;
				uniforms.dark.value = night();
				const at = ride();
				uniforms.ride.value.set( at?.x ?? 0, at?.y ?? 1, at?.z ?? 0, at ? 3.6 : 0 );
				mesh.material = materials[ id ] ??= pass( LOOKS[ id ] );
				renderer.setRenderTarget( small );
				renderer.render( stage, eye );
				if ( small ) {

					copy.uniforms.from.value = small.texture;
					mesh.material = copy;
					renderer.setRenderTarget( null );
					renderer.render( stage, eye );

				}

			} finally {

				renderer.setRenderTarget( null );
				renderer.toneMapping = tone;

			}

		},
	};
	let kept = null;
	try { kept = localStorage.getItem( STORAGE ); } catch { /* private mode */ }
	const asked = new URLSearchParams( location.search ).get( 'style' );
	styles.pick( asked ?? kept ?? 'real', false );
	return styles;

}
