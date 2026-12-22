import { ShaderChunk, ShaderLib, Vector4 } from 'three';

// Toward the sun, and how warm the air is that way: shared by every material (each one's copy is
// itself), so the time of day (daytime.js) can move it.
export const glow = new Vector4( 0, 1, 0, 0 );
glow.clone = () => glow;
export function hazeSun( toward, warmth ) {

	glow.set( toward.x, toward.y, toward.z, warmth );

}

// The air's tint by how far off the sun one looks (`toSun`, `hazeSun`), here and at the sky's foot
// (sky.js), so the furthest street melts into the sky behind it.
export const AIR_TINT = 'mix( vec3( 0.97, 0.99, 1.03 ), vec3( 1.2, 1.06, 0.84 ), hazeSun.w * pow( toSun, 5.0 ) )';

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
	for ( const { uniforms } of Object.values( ShaderLib ) ) if ( uniforms?.fogColor ) uniforms.hazeSun = { value: glow };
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
		float hazeReach = 1.0 / max( fogDensity, 1e-5 );
	#else
		float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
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
		float mean = abs( dy ) > 0.01 ? start * ( 1.0 - exp( - dy ) ) / dy : start;
		float haze = 1.0 - exp( - ${ f( thickness ) } * dist / hazeReach * mean );
		fogFactor = 1.0 - ( 1.0 - fogFactor ) * ( 1.0 - haze );
		// Toward the sun the air glows warm (its light scattered forward); away from it, a little cooler.
		float toSun = max( dot( vFogRel / max( dist, 1e-3 ), hazeSun.xyz ), 0.0 );
		vec3 air = fogColor * ${ AIR_TINT };
	#ifdef TONE_MAPPING
		// (A phone draws straight to the screen, and three.js adds fog after the picture's finish: so the
		// haze gets it here, as the sky's foot does, or the far ground ends in a paler band.)
		air = linearToOutputTexel( vec4( toneMapping( sRGBTransferEOTF( vec4( fogColor, 1.0 ) ).rgb * ${ AIR_TINT } ), 1.0 ) ).rgb;
	#endif
		gl_FragColor.rgb = mix( gl_FragColor.rgb, air, fogFactor );
	}
#endif
`;

}
