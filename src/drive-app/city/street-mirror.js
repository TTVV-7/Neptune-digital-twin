import { Matrix4, Uniform } from 'three';
import { groundMirrored } from './ground-materials.js';

// The city in its wet streets, on a computer (look.js's finishing pass): shopfronts, tail lamps, towers and
// cars mirrored in the road. As for the water (water.js's waterMirror), nothing's drawn twice: for each pixel of
// wet ground the mirrored way is followed across the finished picture until it meets something standing there,
// by its depth. The ground's own shader says how much of each pixel is mirror (ground-materials.js, MIRRORED:
// the picture's alpha, over 1): nearly all of it looking far along a flooded street, little at one's feet.
// Unlike water it isn't at one height: where each pixel is, and how its road leans, come from the depth.
// Puddles show things sharp; the wet stones between draw them out up and down, as they do.
//
// What's off the screen or hidden behind something can't be found: there the sky's shine stays.
// Skipped altogether when it's dry. ?mirror=0 leaves it out, for before and after.
//
// Returns { pass, update( wet, first ) } or null.
export function streetMirror( pp, camera ) {

	if ( new URLSearchParams( location.search ).get( 'mirror' ) === '0' ) return null;
	const STEPS = 40, TAPS = 9;
	const uniforms = new Map( [
		[ 'streetWorld', new Uniform( new Matrix4() ) ],
		[ 'streetView', new Uniform( new Matrix4() ) ],
		[ 'streetLens', new Uniform( new Matrix4() ) ],
		[ 'streetRays', new Uniform( new Matrix4() ) ],
	] );
	const effect = new pp.Effect( 'StreetMirror', /* glsl */`
uniform mat4 streetWorld;
uniform mat4 streetView;
uniform mat4 streetLens;
uniform mat4 streetRays;
float streetHash( vec2 p ) {
	vec3 q = fract( vec3( p.xyx ) * 0.1031 );
	q += dot( q, q.yzx + 33.33 );
	return fract( ( q.x + q.y ) * q.z );
}
float streetNoise( vec2 p ) {
	vec2 i = floor( p ), f = fract( p );
	f = f * f * ( 3.0 - 2.0 * f );
	return mix( mix( streetHash( i ), streetHash( i + vec2( 1.0, 0.0 ) ), f.x ), mix( streetHash( i + vec2( 0.0, 1.0 ) ), streetHash( i + vec2( 1.0, 1.0 ) ), f.x ), f.y );
}
float streetDeepAt( const in vec2 uv ) {
	float z = readDepth( uv );
	return z >= 1.0 ? 1e9 : - getViewZ( z );
}
void mainImage( const in vec4 inputColor, const in vec2 uv, const in float depth, out vec4 outputColor ) {
	// (Under 1 is the water's own, for the pass after this.)
	outputColor = vec4( inputColor.rgb, min( inputColor.a, 1.0 ) );
	vec4 lens = streetRays * vec4( uv * 2.0 - 1.0, depth * 2.0 - 1.0, 1.0 );
	vec3 from = lens.xyz / lens.w;
	vec3 n = cross( dFdx( from ), dFdy( from ) );
	float share = inputColor.a - 1.0;
	if ( share < 0.012 || depth >= 1.0 ) return;
	// How the road leans (level, where a neighbouring pixel is of something else).
	vec3 level = normalize( ( streetView * vec4( 0.0, 1.0, 0.0, 0.0 ) ).xyz );
	n = length( n ) > 0.0 ? normalize( n ) : level;
	if ( dot( n, level ) < 0.0 ) n = - n;
	n = normalize( mix( level, n, smoothstep( 0.93, 0.96, dot( n, level ) ) * ( 1.0 - smoothstep( 120.0, 300.0, - from.z ) ) ) );
	// (Where it is on the ground, for its puddles: the same as ground-materials.js's.)
	vec2 at = ( streetWorld * vec4( from, 1.0 ) ).xz;
	float pool = smoothstep( 0.56, 0.66, streetNoise( at * 0.33 ) * 0.7 + streetNoise( at * 1.3 + 7.0 ) * 0.2 + 0.05 );
	vec3 look = normalize( from ), way = reflect( look, n );
	// (Never down into the road.)
	way = normalize( way + n * max( 0.0, 0.004 - dot( way, n ) ) );
	from += n * 0.02;
	float reach = 600.0;
	if ( way.z > 0.0 ) reach = min( reach, ( - cameraNear - from.z ) / way.z * 0.9 );
	if ( reach < 0.3 ) return;
	vec4 a = streetLens * vec4( from, 1.0 ), b = streetLens * vec4( from + way * reach, 1.0 );
	vec3 near = vec3( a.xy / a.w * 0.5 + 0.5, 1.0 / a.w ), far = vec3( b.xy / b.w * 0.5 + 0.5, 1.0 / b.w );
	vec3 run = far - near;
	vec2 edge = max( ( vec2( 1.0 ) - near.xy ) / ( abs( run.xy ) + 1e-6 ) * step( 0.0, run.xy ), near.xy / ( abs( run.xy ) + 1e-6 ) * step( run.xy, vec2( 0.0 ) ) );
	run *= min( 1.0, min( edge.x, edge.y ) );
	float jitter = fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( 0.06711056, 0.00583715 ) ) ) );
	float start = 1.0 / near.z, last = start, found = - 1.0, before = 0.0;
	for ( int i = 0; i < ${ STEPS }; i ++ ) {
		float s = ( float( i ) + 0.65 + 0.35 * jitter ) / ${ STEPS.toFixed( 1 ) };
		s *= 0.3 + 0.7 * s;
		vec3 q = near + run * s;
		float ray = 1.0 / q.z, seen = streetDeepAt( q.xy );
		if ( seen < ray - 0.03 - ray * 0.002 && seen > last * 0.94 - 1.0 && seen > start * 0.97 ) { found = s; break; }
		before = s;
		last = min( ray, 700.0 );
	}
	if ( found < 0.0 ) return;
	for ( int i = 0; i < 5; i ++ ) {
		float s = ( before + found ) * 0.5;
		vec3 q = near + run * s;
		if ( streetDeepAt( q.xy ) < 1.0 / q.z ) found = s; else before = s;
	}
	vec3 hit = near + run * found;
	// Drawn out by the stones' own slopes, more the higher up it is over its foot; hardly in a puddle.
	float high = abs( hit.y - near.y );
	float smear = mix( 0.012 + 0.34 * high, 0.002 + 0.03 * high, pool );
	vec3 mirrored = vec3( 0.0 );
	float whole = 0.0;
	for ( int i = 0; i < ${ TAPS }; i ++ ) {
		float k = ( float( i ) - ${ ( ( TAPS - 1 ) / 2 ).toFixed( 1 ) } + 0.5 * jitter - 0.25 ) / ${ ( TAPS / 2 ).toFixed( 1 ) }, w = 1.0 - 0.7 * k * k;
		vec2 spot = clamp( hit.xy + vec2( ( fract( jitter * 7.0 + float( i ) * 0.618 ) - 0.5 ) * smear * 0.12, k * smear ), vec2( 0.002 ), vec2( 0.998 ) );
		mirrored += min( texture2D( inputBuffer, spot ).rgb, vec3( 6.0 ) ) * w;
		whole += w;
	}
	mirrored /= whole;
	float sure = smoothstep( 0.0, 0.06, hit.x ) * smoothstep( 0.0, 0.06, 1.0 - hit.x ) * smoothstep( 0.0, 0.1, 1.0 - hit.y );
	outputColor.rgb = mix( inputColor.rgb, mirrored, min( share, 0.92 ) * sure );
}
`, {
		blendFunction: pp.BlendFunction.NORMAL,
		attributes: pp.EffectAttribute.DEPTH | pp.EffectAttribute.CONVOLUTION,
		uniforms,
	} );
	const pass = new pp.EffectPass( camera, effect );
	return {
		pass, effect,
		// Given up for good on a slow computer (main.js).
		off: false,
		// Each frame, before the scene's drawn. first: run it dry too, so it's ready before the rain.
		update( wet, first = false ) {

			pass.enabled = first || ! this.off && wet > 0.02;
			groundMirrored.value = pass.enabled ? Math.min( 1, wet * 1.2 ) : 0;
			if ( ! pass.enabled ) return;
			camera.updateMatrixWorld();
			uniforms.get( 'streetWorld' ).value.copy( camera.matrixWorld );
			uniforms.get( 'streetView' ).value.copy( camera.matrixWorldInverse );
			uniforms.get( 'streetLens' ).value.copy( camera.projectionMatrix );
			uniforms.get( 'streetRays' ).value.copy( camera.projectionMatrixInverse );

		},
	};

}
