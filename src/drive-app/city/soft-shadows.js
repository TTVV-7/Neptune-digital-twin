import { ShaderChunk } from 'three';

// Soft shadows that harden where they touch (PCSS, percentage-closer soft shadows): a shadow's edge is
// sharp at a lamp post's foot and spreads into a soft blur along a tower's shadow far across the
// street, as the sun's own disc makes them. For each point, the shadow map is first searched round
// it for what's between it and the sun and how far up that is; the further, the wider the patch of
// map then sampled to say how much of the sun gets through. Used with BasicShadowMap (main.js),
// whose map can be read as depths (PCF's can only be compared), and only on a computer.
//
// width: the sun's shadow box across (m); depth: its near-to-far length (m); softness: how wide the
// blur grows per metre from the caster to the ground (0.5 degrees of real sun is about 0.009; a
// little more reads better on a screen); reach: the widest blur (m), and how far round is looked
// for what casts: enough for a lamp post or a tree (towers' long shadows are shade.js's), as looking
// much wider misses a thin post on most pixels and its shadow comes out as scattered specks.
export function softShadows( { width, depth, softness = 0.022, reach = 0.5, blockers = 12, taps = 16 } ) {

	const f = n => Number( n ).toFixed( 6 );
	const chunk = ShaderChunk.shadowmap_pars_fragment;
	// The plain (basic) getShadow: the #else after the VSM one, to its #endif. (Found by its code, not
	// its comments: three.js's build leaves those out.)
	const done = 'return mix( 1.0, shadow, shadowIntensity );';
	const vsm = chunk.indexOf( 'defined( SHADOWMAP_TYPE_VSM )' );
	const from = vsm < 0 ? - 1 : chunk.indexOf( '#else', chunk.indexOf( done, vsm ) );
	const to = from < 0 ? - 1 : chunk.indexOf( '#endif', chunk.indexOf( done, from ) );
	if ( from < 0 || to < 0 || ! chunk.slice( from, to ).includes( 'float getShadow( sampler2D shadowMap' ) ) {

		console.warn( 'City Drive: three.js\'s shadow code has changed; soft shadows left out' );
		return false;

	}

	ShaderChunk.shadowmap_pars_fragment = chunk.slice( 0, from ) + /* glsl */`#else

		float pcssNoise( vec2 p ) {

			return fract( 52.9829189 * fract( dot( p, vec2( 0.06711056, 0.00583715 ) ) ) );

		}

		vec2 pcssDisk( int i, int count, float phi ) {

			float r = sqrt( ( float( i ) + 0.5 ) / float( count ) );
			float theta = float( i ) * 2.39996323 + phi;
			return vec2( cos( theta ), sin( theta ) ) * r;

		}

		float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {

			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				shadowCoord.z = 1.0 - shadowCoord.z + shadowBias;
			#else
				shadowCoord.z += shadowBias;
			#endif
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			if ( inFrustum && shadowCoord.z <= 1.0 ) {

				float phi = pcssNoise( gl_FragCoord.xy ) * PI2;
				// What's between here and the sun, round about: how far up it is, on average.
				float search = ${ f( reach / width ) };
				float sum = 0.0, found = 0.0;
				for ( int i = 0; i < ${ blockers }; i ++ ) {

					float d = texture2D( shadowMap, shadowCoord.xy + pcssDisk( i, ${ blockers }, phi ) * search ).r;
					#ifdef USE_REVERSED_DEPTH_BUFFER
						d = 1.0 - d;
					#endif
					if ( d < shadowCoord.z ) { sum += d; found += 1.0; }

				}
				if ( found > 0.0 ) {

					// The blur: from the caster's height over the ground, at least the map's own texel or two.
					float apart = ( shadowCoord.z - sum / found ) * ${ f( depth ) };
					float blur = clamp( apart * ${ f( softness / width ) }, shadowRadius / shadowMapSize.x, search );
					float lit = 0.0;
					for ( int i = 0; i < ${ taps }; i ++ ) {

						float d = texture2D( shadowMap, shadowCoord.xy + pcssDisk( i, ${ taps }, phi + 1.7 ) * blur ).r;
						#ifdef USE_REVERSED_DEPTH_BUFFER
							d = 1.0 - d;
						#endif
						lit += step( shadowCoord.z, d );

					}
					shadow = lit / ${ f( taps ) };
					// (Fading out toward the box's edge: nothing's shadow pops in as the ride goes along.)
					vec2 rim = min( shadowCoord.xy, 1.0 - shadowCoord.xy );
					shadow = mix( 1.0, shadow, smoothstep( 0.0, 0.07, min( rim.x, rim.y ) ) );

				}

			}
			return mix( 1.0, shadow, shadowIntensity );

		}

	` + chunk.slice( to );
	return true;

}
