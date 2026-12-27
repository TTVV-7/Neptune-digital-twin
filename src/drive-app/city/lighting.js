import { BufferAttribute, BufferGeometry, Color, CustomBlending, DataTexture, LinearFilter, OneFactor, Points, RGBAFormat, ShaderChunk, ShaderLib, ShaderMaterial, UnsignedByteType, Vector2, Vector3, Vector4, ZeroFactor } from 'three';

// City Drive's own lights after dark: the street lamps and shopfronts lighting what's round them, the
// ride's headlights, a police car's flashing, and all of it mirrored in a wet road. There are
// thousands of lamps, far too many for three.js's lights, so they're drawn as a map instead: the
// light on the ground for a few hundred metres round the camera, painted into one small texture as
// the ride moves, which every surface looks itself up in by where it stands (one texture read a
// pixel; a few in the wet). The headlights are a few sums a pixel. By day (NIGHT at 0) it's all skipped.
//
// It goes into three.js's own shader code, as haze.js's fog does, so everything lit that has fog gets
// it (the streets, walls, trees, cars, grass) without its material knowing. The values are shared by
// every material: three.js copies a material's uniforms, but each of these gives itself as its copy.

const shared = value => Object.assign( value, { clone: () => value } );

// How dark it is, 0 by day to 1 at night, for whatever has lamps or lit windows of its own
// (a uniform: { value }).
export const NIGHT = { value: 0 };
// The air's colour at the horizon just now (the far mountains fade into it).
export const AIR = new Color( 0xdde8ef );

const TOUCH = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
// The map of the lamps' light: metres across, and texels.
const ACROSS = TOUCH ? 256 : 384, SIDE = TOUCH ? 256 : 512;
// How high a lamp's head is over the ground (props.glb's lamp), and how far along its arm.
const HEAD = 8.25, ARM = 2.2;
// How many looks at the map a lamp's streak on a wet road takes.
const STREAK = TOUCH ? 3 : 6;
// A lamp's light reaches this far (m); a shopfront's spills this far over the sidewalk.
const POOL = 19, SPILL = 8;
// An airport's floodlight (airport.js, `flood`), over the planes at the gates: further, and whiter.
const FLOOD = 52;
// The heights the map's fourth channel can say, either side of the camera's ground (m).
export const RISE = 64;

const lampMap = shared( new DataTexture( new Uint8Array( SIDE * SIDE * 4 ), SIDE, SIDE, RGBAFormat, UnsignedByteType ) );
lampMap.magFilter = lampMap.minFilter = LinearFilter;
lampMap.needsUpdate = true;
export const VALUES = {
	cityLamps: lampMap,
	// The map's middle (x, z), the height its zero stands for, and 1 / its width.
	cityLampAt: shared( new Vector4( 0, 0, 0, 1 / ACROSS ) ),
	// x: how dark; y: how wet the ground is; z: the headlights; w: a police light's strength.
	cityNight: shared( new Vector4( 0, 0, 0, 0 ) ),
	cityBeamAt: shared( new Vector3() ),
	cityBeamTo: shared( new Vector3( 0, 0, 1 ) ),
	cityFlashAt: shared( new Vector3() ),
	cityFlashColour: shared( new Color( 0, 0, 0 ) ),
};

let installed = false;
// Before anything's drawn (it changes three.js's shader code), and after haze.js, whose way from the
// camera to each point (vFogRel) it reads.
export function nightLights() {

	if ( installed || ! ShaderChunk.fog_pars_fragment.includes( 'vFogRel' ) ) return installed;
	installed = true;
	for ( const name of [ 'lambert', 'phong', 'standard', 'physical' ] ) for ( const [ key, value ] of Object.entries( VALUES ) ) ShaderLib[ name ].uniforms[ key ] = { value };
	ShaderChunk.fog_pars_fragment += /* glsl */`
#if defined( USE_FOG ) && ( defined( LAMBERT ) || defined( PHONG ) || defined( STANDARD ) )
	#define CITY_LIGHTS
	uniform sampler2D cityLamps;
	uniform vec4 cityLampAt;
	uniform vec4 cityNight;
	uniform vec3 cityBeamAt;
	uniform vec3 cityBeamTo;
	uniform vec3 cityFlashAt;
	uniform vec3 cityFlashColour;
#endif
`;
	ShaderChunk.lights_fragment_end += /* glsl */`
#ifdef CITY_LIGHTS
	if ( cityNight.x > 0.01 || cityNight.w > 0.01 ) {

		vec3 cityP = cameraPosition + vFogRel;
		vec3 cityN = inverseTransformDirection( normal, viewMatrix );
		vec3 cityGlow = vec3( 0.0 );

		// The lamps and shopfronts, off the map: full on the ground, half on a wall, none above the
		// lamps' own heads.
		vec2 lampUv = ( cityP.xz - cityLampAt.xy ) * cityLampAt.w + 0.5;
		vec2 lampEdge = smoothstep( vec2( 0.0 ), vec2( 0.06 ), lampUv ) * smoothstep( vec2( 0.0 ), vec2( 0.06 ), 1.0 - lampUv );
		vec4 lamps = texture2D( cityLamps, lampUv );
		float lampGround = cityLampAt.z + ( lamps.a - 0.5 ) * ${ ( RISE * 2 ).toFixed( 1 ) };
		float inPool = lampEdge.x * lampEdge.y;
		// (Coming on with the dark, as the headlights do: all at once, the street jumped a third brighter at sunset.)
		cityGlow += lamps.rgb * lamps.rgb * 5.0 * min( 1.0, cityNight.x * 1.6 ) * inPool * ( 0.42 + 0.58 * max( cityN.y, 0.0 ) ) * ( 1.0 - smoothstep( 5.5, 10.5, cityP.y - lampGround ) );

		// The headlights: two beams' worth in one, wide and flat, dipped a little.
		if ( cityNight.z > 0.01 ) {

			vec3 toP = cityP - cityBeamAt;
			float far = length( toP );
			vec3 ray = toP / max( far, 0.01 );
			vec3 side = normalize( vec3( - cityBeamTo.z, 0.0, cityBeamTo.x ) );
			float ahead = dot( ray, cityBeamTo );
			float across = dot( ray, side ), upward = ray.y - cityBeamTo.y;
			float beam = smoothstep( 0.0, 0.35, ahead ) * exp( - across * across * 7.0 ) * exp( - upward * upward * ( upward > 0.0 ? 60.0 : 14.0 ) );
			float facing = max( dot( cityN, - ray ), 0.0 );
			// (A road's seen by its headlights at a graze: more than the plain cosine gives it.)
			facing = mix( facing, sqrt( facing ), 0.75 );
			cityGlow += vec3( 1.0, 0.95, 0.84 ) * beam * facing * cityNight.z * 9.0 / ( 1.0 + far * far / 150.0 ) * ( 1.0 - smoothstep( 45.0, 90.0, far ) );

		}

		// A police car's lamps, red and blue by turns.
		if ( cityNight.w > 0.01 ) {

			vec3 toFlash = cityFlashAt - cityP;
			float away = length( toFlash );
			cityGlow += cityFlashColour * cityNight.w * ( 0.25 + 0.75 * max( dot( cityN, toFlash / max( away, 0.01 ) ), 0.0 ) ) * 14.0 / ( 6.0 + away * away * 0.16 );

		}

		reflectedLight.directDiffuse += cityGlow * BRDF_Lambert( material.diffuseColor ) * PI * 0.32;

		// Wet ground: the lamps mirrored in it, where the view bounced off the road meets their heads.
		if ( cityNight.y > 0.02 && cityN.y > 0.85 ) {

			vec3 look = normalize( vFogRel );
			float rise = max( - look.y, 0.012 );
			vec2 meets = cityP.xz + look.xz * min( ${ HEAD.toFixed( 2 ) } / rise, 160.0 );
			vec2 meetUv = ( meets - cityLampAt.xy ) * cityLampAt.w + 0.5;
			vec2 meetEdge = smoothstep( vec2( 0.0 ), vec2( 0.1 ), meetUv ) * smoothstep( vec2( 0.0 ), vec2( 0.1 ), 1.0 - meetUv );
			// (And a little nearer and further, as the wet stones' own slopes throw it: a lamp's drawn out toward us.)
			vec3 mirrored = vec3( 0.0 );
			for ( int i = 0; i < ${ STREAK }; i ++ ) {
				vec3 lampIn = texture2D( cityLamps, mix( lampUv, meetUv, 0.55 + 0.75 * float( i ) / ${ ( STREAK - 1 ).toFixed( 1 ) } ) ).rgb;
				lampIn *= lampIn;
				mirrored += lampIn * lampIn / ${ STREAK.toFixed( 1 ) };
			}
			float shine = 0.05 + 0.95 * pow( 1.0 - rise, 5.0 );
			#ifdef GROUND_MIRROR
				// (Brightest in the puddles.)
				shine *= 0.4 + 1.2 * groundMirror;
			#endif
			mirrored *= 8.0 * shine * cityNight.y * cityNight.x * meetEdge.x * meetEdge.y;
			#ifdef LAMBERT
				reflectedLight.directDiffuse += mirrored;
			#else
				reflectedLight.directSpecular += mirrored;
			#endif

		}

	}
#endif
`;
	return true;

}

// A round soft glow, drawn as points: seen from near and far, through the haze, over the picture.
// `soft`: pixels it never goes under, so a far lamp is still a spark.
function glowMaterial( size ) {

	return new ShaderMaterial( {
		uniforms: { night: NIGHT, tall: { value: 720 }, reach: { value: 2000 }, size: { value: size } },
		vertexShader: /* glsl */`
attribute vec3 tint;
attribute float shine;
uniform float night; uniform float tall; uniform float reach; uniform float size;
varying vec3 vTint;
void main() {
	vec4 mv = modelViewMatrix * vec4( position, 1.0 );
	gl_Position = projectionMatrix * mv;
	float far = max( - mv.z, 0.1 );
	float wide = size * tall * projectionMatrix[ 1 ][ 1 ] * 0.5 / far;
	gl_PointSize = clamp( wide, 1.6, 180.0 );
	// (Smaller than a pixel or two, it's dimmer instead.)
	vTint = tint * shine * night * min( 1.0, 0.35 + wide / 3.0 ) * exp( - far / reach * 1.6 ) * smoothstep( 0.6, 3.0, far );
	if ( shine * night < 0.01 || far > reach ) gl_Position = vec4( 0.0, 0.0, 2.0, 1.0 );
}`,
		fragmentShader: /* glsl */`
varying vec3 vTint;
void main() {
	float r = length( gl_PointCoord - 0.5 ) * 2.0;
	if ( r > 1.0 ) discard;
	float core = 1.0 - smoothstep( 0.05, 0.22, r ), halo = ( 1.0 - r ) * ( 1.0 - r );
	gl_FragColor = vec4( vTint * ( core * 1.6 + halo * 0.4 ), 1.0 );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,
		// (Added to the picture's colour, not to its alpha, which says where the water mirrors: water.js.)
		transparent: true, depthWrite: false, blending: CustomBlending, blendSrc: OneFactor, blendDst: OneFactor, blendSrcAlpha: ZeroFactor, blendDstAlpha: OneFactor,
	} );

}

export function glows( most, size ) {

	const geometry = new BufferGeometry();
	geometry.setAttribute( 'position', new BufferAttribute( new Float32Array( most * 3 ), 3 ) );
	geometry.setAttribute( 'tint', new BufferAttribute( new Float32Array( most * 3 ), 3 ) );
	geometry.setAttribute( 'shine', new BufferAttribute( new Float32Array( most ), 1 ) );
	const points = new Points( geometry, glowMaterial( size ) );
	points.frustumCulled = false;
	points.raycast = () => {};
	points.renderOrder = 5;
	points.count = most;
	return points;

}

// Lamps are mostly a warm white, a few the old orange sodium and a few a cool white, a street alike.
const WARM = [ 1, 0.76, 0.46 ], SODIUM = [ 1, 0.56, 0.2 ], COOL = [ 0.8, 0.9, 1 ];
const lampTint = ( e, n ) => {

	const h = Math.abs( Math.sin( Math.floor( e / 260 ) * 12.9898 + Math.floor( n / 260 ) * 78.233 ) * 43758.5453 ) % 1;
	return h < 0.62 ? WARM : h < 0.82 ? SODIUM : COOL;

};

// The lights of a city: group, to add to the scene.
//
// lamps: [ { e, n, heading, down } ] (props.js's, `heading` the way the arm reaches, down when it's
// been knocked over; `unseen`: only its light, no glow where it hangs; `strength`, 1 if not said; `reach` (m) and `tint`, a car park's); shops: [ [ east, north, metres wide ] ]; at( east, north ): the ground's height.
export function cityLights( { lamps = [], shops = [], at } ) {

	const CELL = 64, grid = new Map(), joined = new Set();
	let middle = null, near = [];
	// More lamps and shops: the city's own, and each square's past a built place's first (dress.js), in
	// that square's own metres, its middle dx east and dy north. Answers { heads (their glows, to stand in
	// the square's group), leave() }.
	function join( { lamps = [], shops = [], at, dx = 0, dy = 0 } ) {

	const head = lamp => [ lamp.e + Math.cos( lamp.heading ) * ARM, lamp.n + Math.sin( lamp.heading ) * ARM ];
	// Every lamp's glow, in one draw.
	const heads = lamps.length ? glows( lamps.length, 2.6 ) : null;
	if ( heads ) heads.fixed = true;
	const list = lamps.map( ( lamp, i ) => {

		// (One with a height of its own, on a bridge, or a head's own, `top`: its head's place already.)
		const [ e, n ] = lamp.y === undefined && lamp.top === undefined ? head( lamp ) : [ lamp.e, lamp.n ], y = lamp.y ?? at( lamp.e, lamp.n ), tint = lamp.tint ?? ( lamp.flood ? [ 1, 0.93, 0.8 ] : lamp.top === undefined ? lampTint( e, n ) : [ 1, 0.74, 0.42 ] );
		heads.geometry.attributes.position.setXYZ( i, - e, lamp.top ?? y + HEAD, n );
		heads.geometry.attributes.tint.setXYZ( i, ...tint );
		heads.geometry.attributes.shine.setX( i, lamp.unseen ? 0 : 1 );
		return { e: e + dx, n: n + dy, y, tint, reach: lamp.reach ?? ( lamp.flood ? FLOOD : POOL ), strength: lamp.strength ?? ( lamp.flood || lamp.top === undefined ? 1 : 0.6 ), lamp, i, heads, out: false };

	} );
	for ( const [ e, n, wide ] of shops ) list.push( { e: e + dx, n: n + dy, y: at( e, n ), tint: [ 1, 0.84, 0.6 ], reach: SPILL + Math.min( 5, wide / 2 ), strength: 0.55 } );
	for ( const light of list ) {

		const key = `${ Math.floor( light.e / CELL ) },${ Math.floor( light.n / CELL ) }`;
		if ( ! grid.has( key ) ) grid.set( key, [] );
		grid.get( key ).push( light );

	}

	const part = { heads, leave() {

		const gone = new Set( list );
		for ( const [ key, lights ] of grid ) { const left = lights.filter( light => ! gone.has( light ) ); if ( left.length ) grid.set( key, left ); else grid.delete( key ); }
		joined.delete( part );
		middle = null;
		heads?.geometry.dispose();
		heads?.material.dispose();

	} };
	joined.add( part );
	// (The map's painted afresh, with them on it.)
	middle = null;
	return part;

	}

	const metre = SIDE / ACROSS;
	const sum = new Float32Array( SIDE * SIDE * 3 ), high = new Float32Array( SIDE * SIDE ), weight = new Float32Array( SIDE * SIDE );

	// Paints the map round (x, z) (scene metres, on whole texels so nothing swims as it moves).
	function paint( x, z, ground ) {

		const cx = Math.round( x * metre ) / metre, cz = Math.round( z * metre ) / metre;
		sum.fill( 0 ); high.fill( 0 ); weight.fill( 0 );
		near = [];
		const half = ACROSS / 2 + FLOOD;
		for ( let gx = Math.floor( ( - cx - half ) / CELL ); gx <= Math.floor( ( - cx + half ) / CELL ); gx ++ ) for ( let gy = Math.floor( ( cz - half ) / CELL ); gy <= Math.floor( ( cz + half ) / CELL ); gy ++ ) near.push( ...grid.get( `${ gx },${ gy }` ) ?? [] );
		for ( const light of near ) {

			if ( light.lamp?.down ) continue;
			const px = ( - light.e - cx + ACROSS / 2 ) * metre - 0.5, py = ( light.n - cz + ACROSS / 2 ) * metre - 0.5, r = light.reach * metre;
			const x0 = Math.max( 0, Math.ceil( px - r ) ), x1 = Math.min( SIDE - 1, Math.floor( px + r ) ), y0 = Math.max( 0, Math.ceil( py - r ) ), y1 = Math.min( SIDE - 1, Math.floor( py + r ) );
			// (As a lamp overhead lights the ground: by its height over the slant, cubed; to nothing at its reach.)
			const h2 = light.lamp?.flood ? 900 : light.lamp?.reach ? 95 : light.lamp ? 42 : 9;
			for ( let yy = y0; yy <= y1; yy ++ ) for ( let xx = x0; xx <= x1; xx ++ ) {

				const d2 = ( ( xx - px ) ** 2 + ( yy - py ) ** 2 ) / ( metre * metre ), edge = 1 - d2 / ( light.reach * light.reach );
				if ( edge <= 0 ) continue;
				const w = Math.pow( h2 / ( h2 + d2 ), 1.5 ) * edge * light.strength, k = yy * SIDE + xx;
				sum[ k * 3 ] += w * light.tint[ 0 ]; sum[ k * 3 + 1 ] += w * light.tint[ 1 ]; sum[ k * 3 + 2 ] += w * light.tint[ 2 ];
				high[ k ] += w * light.y; weight[ k ] += w;

			}

		}

		// (Kept as square roots: finer steps in the dim.)
		const { data } = lampMap.image;
		for ( let k = 0; k < SIDE * SIDE; k ++ ) {

			for ( let c = 0; c < 3; c ++ ) data[ k * 4 + c ] = Math.min( 255, Math.sqrt( sum[ k * 3 + c ] ) * 255 );
			const y = weight[ k ] > 0 ? high[ k ] / weight[ k ] - ground : 0;
			data[ k * 4 + 3 ] = Math.max( 0, Math.min( 255, ( y / ( RISE * 2 ) + 0.5 ) * 255 ) );

		}

		lampMap.needsUpdate = true;
		VALUES.cityLampAt.set( cx, cz, ground, 1 / ACROSS );
		middle = { x: cx, z: cz };

	}

	let check = 0;
	const own = join( { lamps, shops, at } );
	return {
		heads: own.heads, join,
		// The lamps nearest (x, z), at most `most` of them within `reach` m, for their beams in the rain (beams.js):
		// into `out`, nearest first. (Of the ones on the map just now: update() keeps it.)
		closest( x, z, most, reach, out = [] ) {

			out.length = 0;
			for ( const light of near ) {

				const { lamp } = light;
				if ( ! lamp || lamp.unseen || lamp.flood || lamp.down ) continue;
				const top = lamp.top ?? light.y + HEAD, away = Math.hypot( - light.e - x, light.n - z );
				if ( away < reach && top - light.y > 2.5 && top - light.y < 16 ) out.push( { x: - light.e, z: light.n, top, foot: light.y, tint: light.tint, strength: light.strength, away } );

			}

			out.sort( ( a, b ) => a.away - b.away );
			// (How far the last of them is: they fade out toward it, so none goes in one step.)
			out.reach = out.length > most ? out[ most ].away : reach;
			out.length = Math.min( out.length, most );
			return out;

		},
		// Every one's glows, for setNight().
		get glowing() { return [ ...joined ].map( part => part.heads ); },
		count: { lamps: lamps.length, shops: shops.length },
		// Each frame it's dark: the map kept round the camera's place, and a lamp knocked over out.
		update( camera, dt ) {

			if ( NIGHT.value < 0.01 ) return;
			// (A lamp on its side gives no light; stood up again, it does.)
			let changed = false;
			if ( ( check -= dt ) < 0 ) {

				check = 0.15;
				for ( const light of near ) if ( light.lamp && !! light.lamp.down !== light.out ) {

					light.out = !! light.lamp.down;
					light.heads.geometry.attributes.shine.setX( light.i, light.out ? 0 : 1 );
					light.heads.geometry.attributes.shine.needsUpdate = true;
					changed = true;

				}

			}

			if ( ! changed && middle && Math.hypot( camera.position.x - middle.x, camera.position.z - middle.z ) < ACROSS / 12 ) return;
			paint( camera.position.x, camera.position.z, at( - camera.position.x, camera.position.z ) );

		},
		dispose() {

			for ( const part of joined ) { part.heads?.geometry.dispose(); part.heads?.material.dispose(); }
			lampMap.image.data.fill( 0 );
			lampMap.needsUpdate = true;

		},
	};

}

// The lights that move: the ride's own headlights and tail lamps, and the other cars'.
// `add( ... )` a glow for this frame, between begin() and end().
export function movingLights( most = TOUCH ? 120 : 320 ) {

	const points = glows( most, 1.15 );
	const { position, tint, shine } = points.geometry.attributes;
	const eye = new Vector3(), beam = new Vector3();
	let n = 0;
	const add = ( x, y, z, colour, strength ) => {

		if ( n >= most ) return;
		position.setXYZ( n, x, y, z ); tint.setXYZ( n, ...colour ); shine.setX( n, strength ); n ++;

	};
	const WHITE = [ 1, 0.95, 0.85 ], RED = [ 1, 0.06, 0.03 ];
	// A car's lamps, as they show from where the camera is: white from ahead of it, red from behind.
	// (east, north, y: its middle on the road; heading in radians; front, rear, wide, up (its lamps): m.)
	const car = ( east, north, y, heading, front, rear, wide, braking = false, share = 1, up = 0.74 ) => {

		const dx = - Math.sin( heading ), dz = Math.cos( heading ), x = - east, z = north;
		eye.set( points.eye.x - x, 0, points.eye.z - z ).normalize();
		const facing = eye.x * dx + eye.z * dz;
		for ( const side of [ - 1, 1 ] ) {

			const ox = - dz * side * wide * 0.36, oz = dx * side * wide * 0.36;
			if ( facing > - 0.15 ) add( x + dx * front + ox, y + up * 0.92, z + dz * front + oz, WHITE, share * ( 0.25 + 1.4 * Math.max( 0, facing ) ** 3 ) );
			if ( facing < 0.15 ) add( x - dx * rear + ox, y + up, z - dz * rear + oz, RED, share * ( braking ? 1.2 : 0.55 ) * ( 0.5 + 0.5 * Math.max( 0, - facing ) ) );

		}

	};

	return {
		points, add, car,
		begin( camera ) {

			n = 0;
			points.eye = camera.position;

		},
		end() {

			for ( let i = n; i < ( this.last ?? most ); i ++ ) shine.setX( i, 0 );
			this.last = n;
			points.geometry.setDrawRange( 0, n );
			position.needsUpdate = tint.needsUpdate = shine.needsUpdate = true;
			points.visible = n > 0;

		},
		// The ride's beams: from its nose, along its heading and pitch; `on` 0 to 1.
		beams( driver, on ) {

			const h = driver.heading * Math.PI / 180, up = Math.sin( driver.pitch ?? 0 );
			beam.set( - Math.sin( h ), up - 0.07, Math.cos( h ) ).normalize();
			VALUES.cityBeamTo.copy( beam );
			VALUES.cityBeamAt.set( - driver.east - Math.sin( h ) * ( driver.front ?? 1.5 ), driver.y + 0.85, driver.north + Math.cos( h ) * ( driver.front ?? 1.5 ) );
			VALUES.cityNight.z = on;

		},
		// A police light at (x, y, z); strength 0 for none.
		flash( x, y, z, colour, strength ) {

			VALUES.cityFlashAt.set( x, y, z );
			VALUES.cityFlashColour.setRGB( ...colour );
			VALUES.cityNight.w = strength;

		},
	};

}

// Each frame, before drawing: how dark, how wet, and the picture's height in pixels for the glows.
const _size = new Vector2();
export function setNight( { night, wet = 0, renderer, reach = 2000, glowing = [] } ) {

	NIGHT.value = VALUES.cityNight.x = night;
	VALUES.cityNight.y = wet;
	renderer.getDrawingBufferSize( _size );
	for ( const points of glowing ) if ( points ) { points.material.uniforms.tall.value = _size.y; points.material.uniforms.reach.value = reach; if ( night < 0.01 ) points.visible = false; else if ( points.fixed ) points.visible = true; }

}
