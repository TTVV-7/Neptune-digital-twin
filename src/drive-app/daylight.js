import { Color, LinearFilter, LinearMipmapLinearFilter, MathUtils, Matrix3, Matrix4, Vector3, Vector4 } from 'three';
import { loadPicture } from './pictures.js';
import { dayShare, goldenShare, sunDirection, TWILIGHT } from './sun-rules.js';
import { timeOf } from './sky-pick-rules.js';

// Day and night on the Earth, by the real sun (sun-rules.js) at this moment (2026-12-10). On the globe
// the side of the Earth facing the sun is lit and the far side is night, with its cities' lights on
// (NASA's Black Marble: drive/public/earth/lights.webp, scripts/make-earth-night.mjs) and a soft
// twilight band between; the atmosphere's glow follows the sun round (globe.js). Driving, the sky's
// colour, the sun's light on the cars (its way, strength and colour) and the map itself go by how high
// the sun is where the car is: a blue day, a golden low sun, dusk, then night, the ground dark under a
// little moonlight, glowing warm over a town (the same lights, blurred) and lit ahead by the car's
// headlights. The pause menu's "Real time of day" switch (kept in this browser) turns it all off: a
// day that never ends, as before.
//
// Google's tiles and our own Earth's picture are drawn unlit (as photographed), so the light is laid
// on in their shader (patchNight, from main.js as each tile loads and on our own Earth), going by each
// point's way from the Earth's middle to the sun: with nothing to do (switched off, or another world)
// it leaves the picture as it was.

// The texture's address, fetched the first time there's a night side to show.
const LIGHTS = '/earth/lights.webp';
// The sky's colours: the day's (main.js's SKY), the glow at sunrise and sunset, and the night's
// (main.js's SPACE: past it, the canvas shows the page's stars behind it).
const DAY_SKY = new Color( 0x9fcbee );
const DUSK_SKY = new Color( 0xe7a47e );
const NIGHT_SKY = new Color( 0x070c16 );
// How strongly the dusk colours the sky at its most.
const DUSK = 0.55;
// The ground at night: how bright (a share of the day's picture, in linear light: about a quarter as
// bright to the eye) under the moon near the ground and from space, its colour, and how much a
// town's glow adds at the most (its colour, sodium and LED street lights, is the shader's).
const MOON = [ 0.07, 0.03 ];
const MOON_COLOUR = new Vector3( 0.72, 0.82, 1.0 );
const GLOW = 0.35;
// A town's lights at night, near the ground (since 2026-12-10, Tom: "when you drop in the dark part of
// the world can there still be lights"): how much of a town (the lights' picture, blurred) there must
// be for them to start and to be all there; street lights, a warm pool every STREET m along the scene's
// ground, so bright at their middle, so wide (m); and lit windows on walls, a window every WINDOW m
// across and up, this share of them lit in a town's middle, and how bright.
const TOWN = [ 0.03, 0.3 ];
const STREET = 26;
const STREET_BRIGHT = 1.6;
const STREET_REACH = [ 1.5, 8 ];
const WINDOW = [ 3.2, 3.1 ];
const WINDOWS_LIT = 0.45;
const WINDOW_BRIGHT = 0.9;
// The cities' lights from space: how bright, and from how high (m) they show, all of them from the
// second height up; under the first, a town's glow on the ground instead.
const CITY = 1.6;
const CITY_FROM = [ 3000, 40000 ];
// The headlights: how far (m) they reach, how wide (their spread a share of the distance ahead) and
// how bright, on at night (off by day, faded in through dusk).
const BEAM = [ 3, 70 ];
const BEAM_WIDE = 0.32;
const BEAM_BRIGHT = 1.8;
// The light on the cars: the sun's at its brightest (main.js's addLights: 2) and the sky's (1.5), times
// these at night, where a dim bluish moon from the old fixed sun's way lights them.
const NIGHT_SUN = 0.22;
const NIGHT_SKY_LIGHT = 0.18;
const GOLD = new Color( 0xffb27a );
const MOONLIGHT = new Color( 0xa8c0ff );
const WHITE = new Color( 0xffffff );
const STORAGE = 'world-drive.daylight';
// Only the dev server: a test (scripts/test-drive-daylight.mjs, the PR's screenshots) can set the
// clock, { at } (anything Date takes), so a night can be seen at noon.
const TEST = import.meta.env?.DEV ? window.worldDriveDaylightTest ?? null : null;

// Shared by every patched material.
const uniforms = {
	dnSun: { value: new Vector3( 0, 1, 0 ) },
	dnCentre: { value: new Vector3() },
	dnTurn: { value: new Matrix3() },
	dnLights: { value: null },
	// x on (0 or 1), y the cities' lights, z the ground's brightness at night, w a town's glow.
	dnLook: { value: new Vector4( 0, 0, MOON[ 0 ], 0 ) },
	// xyz the car (scene), w the headlights' strength; and the way it faces.
	dnBeam: { value: new Vector4() },
	dnAhead: { value: new Vector3( 0, 0, 1 ) },
};

const VERTEX = [ '#include <common>', '#include <common>\nvarying vec3 dnWorld;', '#include <project_vertex>', '#include <project_vertex>\ndnWorld = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;' ];
const DECLARE = `
	varying vec3 dnWorld;
	uniform vec3 dnSun;
	uniform vec3 dnCentre;
	uniform mat3 dnTurn;
	uniform sampler2D dnLights;
	uniform vec4 dnLook;
	uniform vec4 dnBeam;
	uniform vec3 dnAhead;
	float dnHash( vec2 p ) {
		return fract( sin( dot( p, vec2( 12.9898, 78.233 ) ) ) * 43758.5453 );
	}`;
const SIN = x => Math.sin( x * MathUtils.DEG2RAD ).toFixed( 4 );
const FRAGMENT = `
	if ( dnLook.x > 0.5 ) {
		vec3 up = normalize( dnWorld - dnCentre );
		float s = dot( up, dnSun );
		float day = smoothstep( ${ SIN( TWILIGHT[ 0 ] ) }, ${ SIN( TWILIGHT[ 1 ] ) }, s );
		// Where on the Earth: its longitude and latitude, for the lights' picture (2:1, from 180° W),
		// the step across the date line taken out of the slopes so no seam shows there.
		vec3 e = dnTurn * up;
		vec2 uv = vec2( atan( e.y, e.x ) / ( 2.0 * PI ) + 0.5, asin( clamp( e.z, - 1.0, 1.0 ) ) / PI + 0.5 );
		vec2 ux = dFdx( uv ), uy = dFdy( uv );
		ux.x -= floor( ux.x + 0.5 );
		uy.x -= floor( uy.x + 0.5 );
		float city = textureGrad( dnLights, uv, ux, uy ).r;
		float glow = textureLod( dnLights, uv, 2.0 ).r;
		vec3 lit = outgoingLight;
		// Low sun: warmer, then the day.
		float gold = 1.0 - smoothstep( 0.0, 0.3, s );
		vec3 dayLight = lit * mix( vec3( 1.0 ), vec3( 1.08, 0.86, 0.68 ), gold * day );
		// Night: dim and blue, a town's glow warm, the headlights ahead.
		vec3 night = lit * ( dnLook.z * MOON_COLOUR + dnLook.w * glow * vec3( 1.0, 0.72, 0.42 ) );
		if ( dnBeam.w > 0.0 ) {
			vec3 d = dnWorld - dnBeam.xyz;
			float along = dot( d, dnAhead );
			float side = length( d - dnAhead * along );
			float beam = smoothstep( ${ BEAM[ 0 ].toFixed( 1 ) }, ${ ( BEAM[ 0 ] + 5 ).toFixed( 1 ) }, along ) * ( 1.0 - smoothstep( ${ ( BEAM[ 1 ] * 0.4 ).toFixed( 1 ) }, ${ BEAM[ 1 ].toFixed( 1 ) }, along ) );
			beam *= 1.0 - smoothstep( along * ${ ( BEAM_WIDE * 0.35 ).toFixed( 3 ) } + 0.5, along * ${ BEAM_WIDE.toFixed( 3 ) } + 2.0, side );
			// (Not up a wall far over the road, nor on the road behind a rise.)
			beam *= 1.0 - smoothstep( 2.5, 6.0, abs( dot( d, up ) ) );
			night += lit * vec3( 1.0, 0.95, 0.85 ) * beam * dnBeam.w;
		}
		night += city * dnLook.y * vec3( 1.0, 0.78, 0.48 );
		// A town's own lights, near the ground (none from space: dnLook.w): street lights' pools on the
		// ground and lit windows up the walls, by how much town there is here. The surface's way from
		// its triangle (Google's mesh has no normals of use).
		float town = smoothstep( ${ TOWN[ 0 ].toFixed( 3 ) }, ${ TOWN[ 1 ].toFixed( 3 ) }, glow ) * step( 0.001, dnLook.w );
		if ( town > 0.0 ) {
			vec3 n = normalize( cross( dFdx( dnWorld ), dFdy( dnWorld ) ) );
			float facing = dot( n, up );
			float level = abs( facing );
			float far = length( dnWorld - cameraPosition );
			// Street lights: a warm pool round each, on level ground.
			vec2 g = dnWorld.xz / ${ STREET.toFixed( 1 ) };
			vec2 cellG = floor( g );
			vec2 at = ( g - cellG - 0.5 - 0.3 * ( vec2( dnHash( cellG ), dnHash( cellG + 17.0 ) ) - 0.5 ) ) * ${ STREET.toFixed( 1 ) };
			float pool = 1.0 - smoothstep( ${ STREET_REACH[ 0 ].toFixed( 1 ) }, ${ STREET_REACH[ 1 ].toFixed( 1 ) }, length( at ) );
			// (Facing up, and not far off, where they'd be a pattern of dots over the hills.)
			pool *= smoothstep( 0.8, 0.95, facing ) * ( 1.0 - smoothstep( 150.0, 450.0, far ) );
			night += lit * vec3( 1.0, 0.74, 0.42 ) * pool * town * ${ STREET_BRIGHT.toFixed( 2 ) };
			// Windows: a grid across each wall and up it, some lit, warm or cool.
			// (Upright: a hillside isn't a wall.)
			float wall = ( 1.0 - smoothstep( 0.1, 0.22, level ) ) * ( 1.0 - smoothstep( 1200.0, 2500.0, far ) );
			if ( wall > 0.0 ) {
				vec3 across = normalize( cross( up, n ) );
				vec2 w = vec2( dot( dnWorld, across ) / ${ WINDOW[ 0 ].toFixed( 2 ) }, dot( dnWorld, up ) / ${ WINDOW[ 1 ].toFixed( 2 ) } );
				vec2 cellW = floor( w );
				vec2 f = w - cellW;
				float pane = step( 0.2, f.x ) * step( f.x, 0.8 ) * step( 0.3, f.y ) * step( f.y, 0.8 );
				float on = step( dnHash( cellW + floor( dot( n.xz, vec2( 7.0, 13.0 ) ) ) ), ${ WINDOWS_LIT.toFixed( 2 ) } * town );
				vec3 tint = mix( vec3( 1.0, 0.78, 0.45 ), vec3( 0.75, 0.85, 1.0 ), step( 0.7, dnHash( cellW + 31.0 ) ) );
				night += ( lit + 0.06 ) * tint * pane * on * wall * ${ WINDOW_BRIGHT.toFixed( 2 ) };
			}
		}
		outgoingLight = mix( night, dayLight, day );
	}
	#include <opaque_fragment>`.replace( 'MOON_COLOUR', `vec3( ${ MOON_COLOUR.toArray().map( v => v.toFixed( 2 ) ).join( ', ' ) } )` );

// A material of the Earth's ground (a tile's, our own Earth's picture), given the day and night
// (once; after whatever else changed its shader: the tiles' fade, the weather's shading).
// The headlights' uniforms (dnBeam, dnAhead), for a material drawn its own way at night (waves.js's
// sea), shared so they move with the car.
export const beamUniforms = { dnBeam: uniforms.dnBeam, dnAhead: uniforms.dnAhead };

export function patchNight( material ) {

	if ( ! material || material.userData.daylight ) return;
	material.userData.daylight = true;
	const before = material.onBeforeCompile;
	material.onBeforeCompile = function ( shader, renderer ) {

		before?.call( this, shader, renderer );
		Object.assign( shader.uniforms, uniforms );
		shader.vertexShader = shader.vertexShader.replace( VERTEX[ 0 ], VERTEX[ 1 ] ).replace( VERTEX[ 2 ], VERTEX[ 3 ] );
		shader.fragmentShader = shader.fragmentShader
			.replace( '#include <common>', `#include <common>\n${ DECLARE }` )
			.replace( '#include <opaque_fragment>', FRAGMENT );

	};
	// (A different program from the unpatched material's.)
	const key = material.customProgramCacheKey;
	material.customProgramCacheKey = function () {

		return `${ key?.call( this ) ?? '' }|daylight`;

	};
	material.needsUpdate = true;

}

const _m = new Matrix4();
const _sun = new Vector3();
const _up = new Vector3();
const _moon = new Vector3();
const _pos = new Vector3();
const _q = new Vector3();

// earth: the object whose world matrix is the Earth's frame (main.js's); lights ({ sun, hemisphere });
// base: their Earth strengths ({ sun, sky }), which the weather scales (weather.js): set here to the
// time of day's, with `shade`, how bright the day is (0..1), for the weather's sky; earthLight: the
// Earth's lights as addLights made them (main.js); toggle: the pause menu's switch; thrifty (a phone):
// the lights' picture is let go of while another world is up.
export function createDaylight( { earth, lights, base, earthLight, toggle, thrifty = false } ) {

	let on = read() !== 'off';
	if ( toggle ) {

		toggle.checked = on;
		toggle.addEventListener( 'change', () => {

			on = toggle.checked;
			write( on ? 'on' : 'off' );

		} );

	}

	let asked = null;
	// The time picked (sky-pick.js), worked out once for a place: { key, at }.
	let set = null, lit = on;
	const sky = new Color();
	const state = { height: 90, day: 1 };

	// Every frame on the Earth. mode: main.js's; camera; altitude (m over the ground); car: { position,
	// ahead } in the scene while driving, else null. Returns the sky's colour for under the sky's
	// height (main.js fades it to space above), or null for a night sky (the page's stars). pick: a time
	// of day picked over the real one ({ id, lat, lon }), or null: the sun's where it is there then,
	// with the switch off too.
	function update( { camera, altitude, car, pick = null } ) {

		const key = pick && `${ pick.id } ${ pick.lat.toFixed( 1 ) } ${ pick.lon.toFixed( 1 ) }`;
		if ( set?.key !== key ) set = pick ? { key, at: timeOf( pick.id, pick.lat, pick.lon, now() ) } : null;
		lit = on || !! set;
		uniforms.dnLook.value.x = lit ? 1 : 0;
		if ( ! lit ) {

			state.height = 90;
			state.day = 1;
			uniforms.dnBeam.value.w = 0;
			light( 1, 0, null );
			return DAY_SKY;

		}

		// (Not for an Earth out of sight, behind a plain load's orrery.)
		if ( ! asked && earth.visible ) {

			const mine = asked = {};
			// (Only its red is read, dnLights in the shader: a quarter of the memory.)
			loadPicture( LIGHTS, { grey: true } ).then( map => {

				if ( asked !== mine ) return map.dispose();
				map.minFilter = LinearMipmapLinearFilter;
				map.magFilter = LinearFilter;
				uniforms.dnLights.value = map;

			}, err => console.warn( 'City lights', err?.message ) );

		}

		// The sun's way in the scene, the Earth's middle, and the turn back to the Earth's frame.
		earth.updateMatrixWorld();
		_sun.fromArray( sunDirection( set?.at ?? now() ) ).transformDirection( earth.matrixWorld );
		uniforms.dnSun.value.copy( _sun );
		uniforms.dnCentre.value.setFromMatrixPosition( earth.matrixWorld );
		uniforms.dnTurn.value.setFromMatrix4( _m.copy( earth.matrixWorld ).invert() );
		// How high the sun is where the camera is.
		_up.setFromMatrixPosition( camera.matrixWorld ).sub( uniforms.dnCentre.value ).normalize();
		const height = Math.asin( MathUtils.clamp( _up.dot( _sun ), - 1, 1 ) ) * MathUtils.RAD2DEG;
		const day = dayShare( height );
		state.height = height;
		state.day = day;
		// From space the cities; near the ground, a town's glow over it.
		const high = MathUtils.smoothstep( altitude, ...CITY_FROM );
		uniforms.dnLook.value.y = CITY * high;
		uniforms.dnLook.value.z = MathUtils.lerp( MOON[ 0 ], MOON[ 1 ], high );
		uniforms.dnLook.value.w = GLOW * ( 1 - high );
		// The headlights, at night, while driving.
		const beam = car ? ( 1 - day ) * BEAM_BRIGHT : 0;
		uniforms.dnBeam.value.w = beam;
		if ( car ) {

			uniforms.dnBeam.value.x = car.position.x;
			uniforms.dnBeam.value.y = car.position.y;
			uniforms.dnBeam.value.z = car.position.z;
			// Level with the ground (the car's up taken out), so a nose up a ramp lights the road beyond.
			_q.copy( car.ahead ).addScaledVector( _up, - car.ahead.dot( _up ) );
			if ( _q.lengthSq() > 1e-6 ) uniforms.dnAhead.value.copy( _q.normalize() );

		}

		light( day, goldenShare( height ), _sun );
		// The sky: night, then dusk's glow, then day; null in the dark (the page's stars).
		if ( day <= 0.002 ) return null;
		sky.lerpColors( NIGHT_SKY, DAY_SKY, day );
		return sky.lerp( DUSK_SKY, DUSK * goldenShare( height ) * Math.min( 1, day * 3 ) );

	}

	// The light on the cars: the sun's from its way (a moon's from the old fixed way at night), golden
	// low down; the sky's dimmer at night.
	function light( day, gold, sun ) {

		base.sun = earthLight.intensity * MathUtils.lerp( NIGHT_SUN, 1, day );
		base.sky = earthLight.sky * MathUtils.lerp( NIGHT_SKY_LIGHT, 1, day );
		base.shade = MathUtils.lerp( 0.12, 1, day );
		lights.sun.intensity = base.sun;
		lights.hemisphere.intensity = base.sky;
		_moon.copy( earthLight.sun ).normalize();
		if ( sun ) {

			// Over the horizon, the sun's own way (lifted a little: it lights the cars' sides, never
			// from under the road); under it, the moon's.
			_pos.copy( sun );
			const rise = _pos.dot( _up );
			if ( rise < 0.08 ) _pos.addScaledVector( _up, 0.08 - rise ).normalize();
			_pos.lerp( _moon, 1 - MathUtils.smoothstep( day, 0.05, 0.35 ) ).normalize();
			lights.sun.position.copy( _pos ).multiplyScalar( earthLight.sun.length() );

		} else lights.sun.position.copy( earthLight.sun );

		lights.sun.color.copy( WHITE ).lerp( GOLD, gold * day ).lerp( MOONLIGHT, 1 - day );

	}

	// Leaving the Earth: nothing drawn differently on its ground (hidden anyway), and the sun's colour
	// back to white for another world's light.
	function off() {

		uniforms.dnLook.value.x = 0;
		uniforms.dnBeam.value.w = 0;
		lights.sun.color.copy( WHITE );
		base.shade = 1;
		if ( thrifty && asked ) {

			asked = null;
			uniforms.dnLights.value?.dispose();
			uniforms.dnLights.value = null;

		}

	}

	return {
		update,
		off,
		// The way to the sun in the scene (for the atmosphere's glow, globe.js), and whether the day and
		// night is on.
		get way() {

			return uniforms.dnSun.value;

		},
		get on() {

			return lit;

		},
		// How high the sun is (degrees) where the camera was last, and how much day that is (0..1).
		get sun() {

			return { ...state, on: lit };

		},
	};

}

// The time now (ms), as the day and night goes by: a test's clock if it set one.
export function now() {

	return TEST?.at !== undefined ? new Date( TEST.at ).getTime() : Date.now();

}

function read() {

	try {

		return localStorage.getItem( STORAGE );

	} catch {

		return null;

	}

}

function write( value ) {

	try {

		localStorage.setItem( STORAGE, value );

	} catch {

		// (Kept for this visit only.)

	}

}
