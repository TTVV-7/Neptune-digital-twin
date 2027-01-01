import { BackSide, Color, DataTexture, LinearFilter, LinearMipmapLinearFilter, Mesh, PMREMGenerator, RepeatWrapping, RGBAFormat, Scene, ShaderMaterial, SphereGeometry, Vector2, Vector3 } from 'three';
import { AIR_TINT, glow } from './haze.js';

// City Drive's sky: deep blue overhead, paler down toward the horizon, where it's exactly the
// haze's own colour (haze.js), so a street or the sea far off melts into it from any height. Heaps of
// fair-weather cloud drift over, flat grey undersides and bright tops, lit from where the sun is,
// with thin high streaks above them. Each cloud is a real shape: the view's followed through the
// layer a few steps (fewer on a phone), over a small tile of noise made here at the start.
// It's also drawn once into an environment map, so glass towers mirror a sky and the street rather
// than nothing. By the time of day (daytime.js) the sun goes down it in a red glow, and at night there
// are stars and a moon; refresh() draws what's reflected again.

const TOUCH = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
// Steps through the clouds; the layer's foot and thickness (m).
const STEPS = TOUCH ? 8 : 34, FOOT = 1100, THICK = 760;

// The noise the clouds are made from, a square that repeats. Red: soft heaps; green: finer
// billows; blue: long streaks; alpha: plain noise, for the ragged edges.
function cloudNoise( side = 256 ) {

	const rand = ( x, y, k ) => { let h = Math.imul( x, 374761393 ) ^ Math.imul( y, 668265263 ) ^ Math.imul( k, 2147483647 ); h = Math.imul( h ^ ( h >>> 13 ), 1274126177 ); return ( ( h ^ ( h >>> 16 ) ) >>> 0 ) / 4294967296; };
	const wrap = ( v, n ) => ( ( v % n ) + n ) % n;
	const smooth = t => t * t * t * ( t * ( t * 6 - 15 ) + 10 );
	const value = ( u, v, nx, ny, k ) => {

		const x = u * nx, y = v * ny, i = Math.floor( x ), j = Math.floor( y ), s = smooth( x - i ), t = smooth( y - j );
		const at = ( a, b ) => rand( wrap( i + a, nx ), wrap( j + b, ny ), k );
		return ( at( 0, 0 ) * ( 1 - s ) + at( 1, 0 ) * s ) * ( 1 - t ) + ( at( 0, 1 ) * ( 1 - s ) + at( 1, 1 ) * s ) * t;

	};
	// Round billows: 1 in the middle of each, 0 between them.
	const billow = ( u, v, n, k ) => {

		const x = u * n, y = v * n, i = Math.floor( x ), j = Math.floor( y );
		let best = 9;
		for ( let b = - 1; b <= 1; b ++ ) for ( let a = - 1; a <= 1; a ++ ) {

			const cx = wrap( i + a, n ), cy = wrap( j + b, n ), dx = i + a + rand( cx, cy, k ) - x, dy = j + b + rand( cx, cy, k + 1 ) - y;
			best = Math.min( best, dx * dx + dy * dy );

		}

		return Math.max( 0, 1 - Math.sqrt( best ) );

	};
	const channels = [ [], [], [], [] ];
	for ( let y = 0; y < side; y ++ ) for ( let x = 0; x < side; x ++ ) {

		const u = x / side, v = y / side;
		channels[ 0 ].push( value( u, v, 5, 5, 1 ) * 0.5 + value( u, v, 10, 10, 2 ) * 0.22 + billow( u, v, 11, 3 ) * 0.28 + value( u, v, 21, 21, 5 ) * 0.08 );
		channels[ 1 ].push( billow( u, v, 9, 11 ) * 0.5 + billow( u, v, 19, 13 ) * 0.3 + billow( u, v, 41, 15 ) * 0.2 );
		channels[ 2 ].push( value( u + 0.1 * value( u, v, 3, 3, 40 ), v, 3, 14, 21 ) * 0.5 + value( u, v + 0.06 * value( u, v, 4, 4, 41 ), 6, 37, 22 ) * 0.3 + value( u, v, 14, 90, 23 ) * 0.2 );
		channels[ 3 ].push( value( u, v, 32, 32, 31 ) * 0.5 + value( u, v, 64, 64, 32 ) * 0.3 + value( u, v, 128, 128, 33 ) * 0.2 );

	}

	// (Each spread over the whole of 0 to 1 by rank, so "0.6" always means the same share of the sky.)
	const data = new Uint8Array( side * side * 4 );
	channels.forEach( ( channel, c ) => {

		const sorted = Float32Array.from( channel ).sort(), n = sorted.length;
		const cuts = Array.from( { length: 257 }, ( _, i ) => sorted[ Math.min( n - 1, Math.floor( i / 256 * n ) ) ] );
		channel.forEach( ( v, i ) => {

			let lo = 0, hi = 256;
			while ( hi - lo > 1 ) { const mid = ( lo + hi ) >> 1; if ( cuts[ mid ] <= v ) lo = mid; else hi = mid; }
			data[ i * 4 + c ] = Math.min( 255, lo + ( v - cuts[ lo ] ) / Math.max( 1e-6, cuts[ lo + 1 ] - cuts[ lo ] ) );

		} );

	} );
	const texture = new DataTexture( data, side, side, RGBAFormat );
	texture.wrapS = texture.wrapT = RepeatWrapping;
	texture.magFilter = LinearFilter;
	texture.minFilter = LinearMipmapLinearFilter;
	texture.generateMipmaps = true;
	texture.needsUpdate = true;
	return texture;

}

export function skyEnvironment( renderer, { zenith = 0x5b8fc7, horizon = 0xdde8ef, ground = 0x6c6f68, sun = [ - 0.35, 0.6, - 0.7 ] } = {} ) {

	const scene = new Scene();
	const material = new ShaderMaterial( {
		side: BackSide,
		depthWrite: false,
		uniforms: {
			zenith: { value: new Color( zenith ) },
			horizon: { value: new Color( horizon ) },
			ground: { value: new Color( ground ) },
			sunDir: { value: new Vector3( ...sun ) },
			moonDir: { value: new Vector3( 0, 1, 0 ) },
			// How much of the stars and moon shows, and of the glow round a low sun.
			night: { value: 0 },
			glow: { value: 0 },
			// The weather's (weather.js): how far the clouds have closed over, their colours, and how much of
			// the sun's disc shows.
			cover: { value: 0 },
			cloudLight: { value: new Color( 0xffffff ) },
			cloudDark: { value: new Color( 0xc7ccd6 ) },
			sunShare: { value: 1 },
			noise: { value: cloudNoise() },
			// How far the clouds have drifted from over the camera (m).
			drift: { value: new Vector2() },
			hazeSun: { value: glow },
			// 1 while it's drawn for what's mirrored: ground under the horizon, not haze, and a bigger, softer sun.
			mirrored: { value: 0 },
		},
		vertexShader: `varying vec3 vDir;
void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); gl_Position.z = gl_Position.w; }`,
		fragmentShader: /* glsl */`
uniform vec3 zenith; uniform vec3 horizon; uniform vec3 ground; uniform vec3 sunDir; uniform vec3 moonDir;
uniform float night; uniform float glow; uniform float cover; uniform vec3 cloudLight; uniform vec3 cloudDark; uniform float sunShare;
uniform highp sampler2D noise; uniform highp vec2 drift; uniform vec4 hazeSun; uniform float mirrored;
varying highp vec3 vDir;

float starHash( vec2 p ) { p = mod( p, 289.0 ); return fract( sin( dot( p, vec2( 12.9898, 4.1414 ) ) ) * 43758.5453 ); }

// How far through the layer's height the cloud over a spot reaches: 0 for none, 1 for a tall one.
float heap( highp vec2 p, float lod ) {
	float n = textureLod( noise, p / 9200.0, lod ).r * 0.72 + textureLod( noise, p.yx / 23000.0 + 0.37, lod ).r * 0.28;
	float from = mix( 0.62, - 0.5, cover );
	return smoothstep( from, from + mix( 0.34, 0.5, cover ), n );
}
// How far along the way (up, how steep) something h metres up is met, over a round earth: toward
// the horizon the layer comes down to meet it.
float reaches( float up, float h ) {
	const float R = 420000.0;
	return sqrt( R * R * up * up + 2.0 * R * h ) - R * up;
}

void main() {
	highp vec3 d = normalize( vDir );
	vec3 sunTo = normalize( sunDir );
	float up = max( d.y, 0.0 );
	float toSun = max( dot( d, hazeSun.xyz ), 0.0 );
	vec3 air = horizon * ${ AIR_TINT };
	// The clear sky: the deep blue thinning to a lighter one, then the haze's own colour at its foot.
	vec3 pale = mix( zenith * 1.35, horizon, 0.42 );
	vec3 sky = mix( zenith, pale, exp( - up * 3.4 ) );
	// (Deepest a quarter of the way round from the sun, as a camera sees it.)
	float across = dot( d, sunTo );
	sky *= 1.0 - 0.2 * ( 1.0 - across * across ) * smoothstep( 0.0, 0.5, up ) * ( 1.0 - cover );
	// A low sun's glow: a red and gold band along the horizon, widest under the sun.
	float toward = 0.5 + 0.5 * dot( normalize( d.xz + 1e-5 ), normalize( sunTo.xz + 1e-5 ) );
	float band = glow * ( 1.0 - cover ) * pow( toward, 3.0 );
	sky = mix( sky, vec3( 1.0, 0.36, 0.1 ), band * 0.7 * exp( - up * 7.0 ) );
	sky = mix( sky, vec3( 1.0, 0.62, 0.28 ), band * 0.55 * exp( - abs( d.y - 0.05 ) * 16.0 ) );
	// (Last of all the haze itself: the sky's foot is just its colour.)
	sky = mix( sky, air, exp( - up * mix( mix( 11.0, 5.0, cover ), 34.0, glow * ( 1.0 - cover ) ) ) );
	vec3 sunColour = mix( vec3( 1.0, 0.93, 0.82 ), vec3( 1.0, 0.55, 0.26 ), glow );
	float s = max( across, 0.0 );
	float sunUp = smoothstep( - 0.12, 0.0, sunTo.y ) * sunShare;
	// The bright air round the sun, and its disc.
	vec3 round_ = sunColour * sunUp * ( pow( s, 6.0 ) * 0.10 + pow( s, 60.0 ) * 0.22 + pow( s, 900.0 ) * 0.9 );
	vec3 disc = sunColour * sunUp * mix( smoothstep( 0.99992, 0.99997, s ) * 60.0 + pow( s, 9000.0 ) * 5.0, pow( s, 400.0 ) * 6.0, mirrored );
	sky += round_;

	if ( night > 0.01 && d.y > 0.0 ) {
		// Stars: a point here and there in a grid over the sky, each its own brightness.
		vec2 grid = d.xz / ( 1.0 + d.y ) * 90.0;
		vec2 cell = floor( grid ), in_ = fract( grid ) - 0.5;
		float pick = starHash( cell + 0.5 );
		vec2 off = ( vec2( starHash( cell + 3.7 ), starHash( cell + 9.2 ) ) - 0.5 ) * 0.6;
		float star = step( 0.84, pick ) * ( 1.0 - smoothstep( 0.02, 0.09, length( in_ - off ) ) ) * ( 0.12 + 1.6 * pow( starHash( cell + 1.9 ), 6.0 ) );
		sky += vec3( 0.85, 0.92, 1.0 ) * star * night * ( 1.0 - cover ) * smoothstep( 0.02, 0.3, d.y );
		// The moon, a little rough, and its light in the air round it.
		float m = dot( d, moonDir );
		float moon = smoothstep( 0.99955, 0.99968, m );
		sky += ( vec3( 0.95, 0.97, 1.0 ) * moon * ( 1.15 + 0.6 * textureLod( noise, d.xz * 3.0, 0.0 ).g ) + vec3( 0.32, 0.4, 0.62 ) * ( 0.35 * pow( max( m, 0.0 ), 900.0 ) + 0.12 * pow( max( m, 0.0 ), 40.0 ) ) ) * night * ( 1.0 - cover );
	}
	vec3 c = sky;
	float open = 1.0;

	if ( d.y > 0.004 ) {

		// High thin streaks, a long way over the heaps.
		highp vec2 high = d.xz * reaches( d.y, 8500.0 ) + drift * 0.6;
		float streak = texture2D( noise, high / 52000.0 ).b * 0.65 + texture2D( noise, high.yx / 21000.0 ).b * 0.35;
		float patches = smoothstep( 0.35, 0.8, textureLod( noise, high / 90000.0, 0.0 ).r );
		float thin = smoothstep( 0.45, 1.0, streak ) * patches * 0.5 * ( 1.0 - cover ) * smoothstep( 0.02, 0.25, d.y );
		c = mix( c, cloudLight * ( 0.95 + 0.5 * pow( s, 12.0 ) * sunUp ), thin );

		// The heaps: along the view from the layer's foot to its top, how much cloud there is at each
		// step, how bright it is there, and how much of what's behind still shows.
		float near = reaches( d.y, ${ FOOT.toFixed( 1 ) } ), far = min( reaches( d.y, ${ ( FOOT + THICK ).toFixed( 1 ) } ), near + ${ TOUCH ? '3000.0' : '5200.0' } );
		float left = 1.0;
		vec3 cloud = vec3( 0.0 );
		vec2 sunStep = normalize( sunTo.xz + 1e-4 ) * 260.0;
		float lod = clamp( log2( near / 9000.0 ), 0.0, 3.0 );
		float grain = fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( 0.06711056, 0.00583715 ) ) ) );
		for ( int i = 0; i < ${ STEPS }; i ++ ) {
			float share = ( float( i ) + 0.42 + 0.16 * grain ) / ${ STEPS.toFixed( 1 ) };
			float t = mix( near, far, share );
			highp vec2 p = d.xz * t + drift;
			float h = clamp( ( t * d.y + t * t / 840000.0 - ${ FOOT.toFixed( 1 ) } ) / ${ THICK.toFixed( 1 ) }, 0.0, 1.0 );
			float tall = heap( p, lod );
			if ( tall < 0.02 ) continue;
			// The billows eat into it, more toward its top and its edge: a cauliflower, not a cushion.
			float bite = textureLod( noise, p / 3100.0 + h * 0.16, lod ).g * 0.62 + textureLod( noise, p / 1150.0 - h * 0.27, lod ).g * 0.38;
			float dense = tall * 1.35 - ( 1.0 - bite ) * 0.55 - h * 0.85;
			// (Thin at first, so an edge frays out into the sky.)
			dense = clamp( dense * 1.7, 0.0, 1.0 );
			dense *= ( 0.25 + 0.75 * dense ) * smoothstep( 0.0, 0.12, h );
			if ( dense < 0.01 ) continue;
			// What stands between it and the sun: the heap's own height a way toward it.
			float shade = max( heap( p + sunStep, lod + 1.0 ) * 1.1 - h, 0.0 ) + max( heap( p + sunStep * 2.4, lod + 1.0 ) - h - 0.25, 0.0 ) * 0.6;
			float lit = exp( - shade * 2.0 ) * ( 0.1 + 0.9 * smoothstep( 0.02, 0.6, h ) ) * ( 0.35 + 0.8 * bite ) + 0.12 * h;
			// (A closed deck: no sun on it, only thicker and thinner places.)
			lit = mix( lit, 0.05 + 0.55 * bite + 0.35 * textureLod( noise, p / 6100.0, 1.0 ).r, cover * 0.85 );
			// (Thin edges between the eye and the sun shine.)
			vec3 there = mix( cloudDark, cloudLight, lit ) + sunColour * sunUp * pow( s, 10.0 ) * ( 1.0 - dense * 0.7 ) * 0.55;
			float held = 1.0 - exp( - dense * ( far - near ) / ${ STEPS.toFixed( 1 ) } * 0.02 );
			cloud += there * held * left;
			left *= 1.0 - held;
			if ( left < 0.03 ) break;
		}
		// (Far off they're seen through as much air as anything.)
		float clear = exp( - near / mix( 15000.0, 30000.0, cover ) );
		float covered = ( 1.0 - left ) * mix( clear, 1.0, cover * 0.6 ) * smoothstep( 0.004, 0.05, d.y );
		cloud /= max( 1.0 - left, 1e-3 );
		c = mix( c, mix( sky, cloud, mix( 0.55, 1.0, clear ) ), covered );
		open = left * left;
	}
	// (The sun's disc: gone behind a cloud's thick, a white glare through its edge.)
	c += disc * open;
	// Under the horizon: the same haze (the ground's end lies in it); mirrored, the ground itself.
	if ( d.y < 0.0 ) c = mix( air + round_, mix( horizon * 0.8, ground, clamp( - d.y * 6.0, 0.0, 1.0 ) ), mirrored );
	gl_FragColor = vec4( c, 1.0 );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,
	} );
	const uniforms = material.uniforms;
	const dome = new Mesh( new SphereGeometry( 10, 32, 16 ), material );
	scene.add( dome );
	// (Each frame it's drawn: the wind's carried the clouds on, and flying carries one under them.)
	dome.onBeforeRender = ( _, __, camera ) => {

		if ( ! uniforms.mirrored.value ) uniforms.drift.value.set( camera.position.x + performance.now() * 0.009, camera.position.z + performance.now() * 0.004 );

	};
	// What's mirrored: the sky as it is now, prefiltered. One generator is kept for good, so its shaders
	// are only made once: a new one each time the hour's changed held the picture up a moment. (128 across
	// is plenty for what's mirrored, and a quarter of 256's work.)
	const pmrem = new PMREMGenerator( renderer );
	const mirrored = () => {

		uniforms.mirrored.value = 1;
		const made = pmrem.fromScene( scene, 0, 0.1, 100, { size: 128 } );
		uniforms.mirrored.value = 0;
		return made;

	};
	let target = mirrored();
	// Draw at far depth after opaque objects so only open sky needs shading.
	dome.renderOrder = 1000;
	return {
		get texture() { return target.texture; },
		dome,
		// Drawn again for a sky that's changed (some milliseconds of the graphics card's): the texture to use now.
		refresh() {

			const old = target, home = dome.parent, at = dome.position.clone();
			dome.position.set( 0, 0, 0 );
			scene.add( dome );
			target = mirrored();
			home?.add( dome );
			dome.position.copy( at );
			old.dispose();
			return target.texture;

		},
	};

}
