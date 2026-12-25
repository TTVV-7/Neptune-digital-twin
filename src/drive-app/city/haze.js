import { ShaderChunk, ShaderLib, Vector2, Vector4 } from 'three';

// Toward the sun, and how warm the air is that way: shared by every material (each one's copy is
// itself), so the time of day (daytime.js) can move it.
export const glow = new Vector4( 0, 1, 0, 0 );
glow.clone = () => glow;
export function hazeSun( toward, warmth ) {

	glow.set( toward.x, toward.y, toward.z, warmth );

}

// A square of the city coming into view (outskirts.js): its middle (x, z in the scene), its half side, and how
// much of it's seen yet (0 to 1). Until all of it is, it's between its own colours and those of what
// was there before it: the bare land below the eye's level, the pale air above. Shared as `glow` is.
export const arriving = new Vector4( 0, 0, 0, 1 );
arriving.clone = () => arriving;

// How the haze closes: how much of what's at the fog's far distance is lost in it (1: all of it), and how many
// times further off all of it is. With something standing past there (skyline.js), it's not all at once.
// (0 for the first: clear air, as in a wonder's country (wonder-land.js). It thickens evenly with distance, a third of what's there
// left at the fog's far distance times itself times the second: so the weather's fog still shuts it.)
export const closing = new Vector2( 1, 1 );
closing.clone = () => closing;

// How much thinner the haze is up where only tall buildings stand ( x: 0 to 1 ), where a city has towers standing far past the
// fog's far distance (far-towers.js): their tops come out of it, near ones and far ones alike.
export const aloft = new Vector2( 0, 0 );
aloft.clone = () => aloft;

// The air's tint by how far off the sun one looks (`toSun`, `hazeSun`), here and at the sky's foot
// (sky.js), so the furthest street melts into the sky behind it.
export const AIR_TINT = 'mix( vec3( 0.97, 0.99, 1.03 ), vec3( 1.2, 1.06, 0.84 ), hazeSun.w * pow( toSun, 5.0 ) )';

// How far the fog has closed at a distance.
export const CLOSED = d => `( closing.x * smoothstep( fogNear, fogFar, ${ d } ) + ( 1.0 - closing.x ) * smoothstep( fogFar, fogFar * closing.y + 1.0, ${ d } ) )`;

// The air's colour toward a point, `air`, in a shader with fog (from `vFogRel` and `dist`, its way from the eye).
export const AIR_COLOUR = /* glsl */`
		float toSun = max( dot( vFogRel / max( dist, 1e-3 ), hazeSun.xyz ), 0.0 );
		vec3 air = fogColor * ${ AIR_TINT };
	#ifdef TONE_MAPPING
		// (A phone draws straight to the screen, and three.js adds fog after the picture's finish: so the
		// haze gets it here, as the sky's foot does, or the far ground ends in a paler band.)
		air = linearToOutputTexel( vec4( toneMapping( sRGBTransferEOTF( vec4( fogColor, 1.0 ) ).rgb * ${ AIR_TINT } ), 1.0 ) ).rgb;
	#endif
`;

// Height fog for City Drive: on top of the plain distance fog (which still ends the city at its
// draw range), a haze that lies thickest down low, by the water and in the valleys, and thins with
// height, so towers and hilltops stand out of it and a view from the air looks down through it.
// Toward the sun the haze takes on the sun's warmth. Done by changing three.js's own fog chunks, so
// every material that has fog gets it (a phone too: it's a few sums a pixel). How thick it is goes
// with the fog's far distance, so the weather's fog (weather.js), which brings that in, thickens it
// too.
//
// sun: toward the sun, world space; base: the height (m) it's thickest at (a built place's water
// lies at 0); falloff: m it takes to thin to a third; thickness: how much of the view it takes over
// a fog's far distance at the base.
export function heightHaze( { sun, base = 0, falloff = 70, thickness = 0.75, warmth = 0.75 } ) {

	const f = n => Number( n ).toFixed( 5 );
	hazeSun( sun, warmth );
	for ( const { uniforms } of Object.values( ShaderLib ) ) if ( uniforms?.fogColor ) { uniforms.hazeSun = { value: glow }; uniforms.arriving = { value: arriving }; uniforms.closing = { value: closing }; uniforms.aloft = { value: aloft }; }
	ShaderChunk.fog_pars_vertex = /* glsl */`
#ifdef USE_FOG
	varying float vFogDepth;
	varying vec3 vFogRel;
#endif
`;
	ShaderChunk.fog_vertex = /* glsl */`
#ifdef USE_FOG
	vFogDepth = - mvPosition.z;
	// (From the camera to the point, in world space: the view's turn undone.)
	vFogRel = ( vec4( mvPosition.xyz, 0.0 ) * viewMatrix ).xyz;
#endif
`;
	ShaderChunk.fog_pars_fragment = /* glsl */`
#ifdef USE_FOG
	uniform vec3 fogColor;
	uniform vec4 hazeSun;
	uniform vec4 arriving;
	uniform vec2 closing;
	uniform vec2 aloft;
	varying float vFogDepth;
	varying vec3 vFogRel;
	#ifdef FOG_EXP2
		uniform float fogDensity;
	#else
		uniform float fogNear;
		uniform float fogFar;
	#endif
#endif
`;
	ShaderChunk.fog_fragment = /* glsl */`
#ifdef USE_FOG
	#ifdef FOG_EXP2
		float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
		float hazeReach = 1.0 / max( fogDensity, 1e-5 ), fogFar = hazeReach;
	#else
		float fogFactor = ${ CLOSED( 'vFogDepth' ) };
		float hazeReach = fogFar;
	#endif
	{
		// The haze along the ray: its density, e^(-height/falloff), averaged from the camera's height
		// to the point's, times how far it is.
		float dist = length( vFogRel );
		float k = 1.0 / ${ f( falloff ) };
		float fromY = max( cameraPosition.y - ${ f( base ) }, - 40.0 ) * k;
		float dy = vFogRel.y * k;
		float start = exp( - fromY );
		// (Each end by itself: from 6 km up, e^(-dy) alone is past what a number holds, and the sea came out black.)
		float mean = abs( dy ) > 0.01 ? ( start - exp( - fromY - dy ) ) / dy : start;
		// (Past the fog's far distance it's thinner, where towers stand there; and it closes less on what's high up.)
		float haze = 1.0 - exp( - ${ f( thickness ) } * ( dist - 0.65 * aloft.x * max( 0.0, dist - fogFar ) ) / hazeReach * mean );
		fogFactor *= 1.0 - aloft.x * smoothstep( 60.0, 190.0, cameraPosition.y + vFogRel.y );
		fogFactor = closing.x > 0.0 ? 1.0 - ( 1.0 - fogFactor ) * ( 1.0 - haze ) : 1.0 - exp( - dist / ( fogFar * fogFar * closing.y ) );
		// Toward the sun the air glows warm (its light scattered forward); away from it, a little cooler.
		${ AIR_COLOUR }
		if ( arriving.w < 1.0 && closing.x > 0.0 ) {
			vec2 within = abs( cameraPosition.xz + vFogRel.xz - arriving.xy );
			if ( max( within.x, within.y ) < arriving.z ) {
				vec3 before = mix( air * vec3( 0.5, 0.55, 0.47 ), air, smoothstep( - 0.01, 0.01, vFogRel.y / max( dist, 1e-3 ) ) );
				gl_FragColor.rgb = mix( before, gl_FragColor.rgb, arriving.w );
			}
		}
		gl_FragColor.rgb = mix( gl_FragColor.rgb, air, fogFactor );
	}
#endif
`;

}
