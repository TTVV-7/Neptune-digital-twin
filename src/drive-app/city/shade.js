import { DataTexture, DataUtils, DepthTexture, DoubleSide, HalfFloatType, LessEqualCompare, LinearFilter, Matrix4, Mesh, MeshBasicMaterial, NearestFilter, OrthographicCamera, RedFormat, RGBAFormat, Scene, ShaderChunk, ShaderLib, UnsignedIntType, Vector3, Vector4, WebGLRenderTarget } from 'three';

// City Drive's big shade: whole blocks lying in the shadow of a tower three streets away, and less of
// the sky's light at the bottom of a street of tall buildings than out on open ground. The sun's own
// shadow map (main.js) only covers the 130 m round the car. This adds to it, further and coarser:
//
// - The buildings and the ground drawn once from the sun into one wide shadow map (WIDE m across),
//   on a computer only. Nothing in it moves, so it's drawn again only when the sun has moved or the
//   view has gone far enough, not each frame.
// - A small map worked out here, a value every couple of metres round the camera: how much of the sky
//   can be seen from the street there, and where the trees' shade lies. A phone, which draws no
//   shadow maps at all, gets the buildings' shade from it too: for each spot the height the shade
//   reaches up to, found by carrying each building's height along the sun's way across the map.
//
// It goes into three.js's own light code, as lighting.js's lamps do, so everything lit gets it.
// ?shade=0 leaves it all out.

const shared = value => Object.assign( value, { clone: () => value } );

const TOUCH = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
// The worked-out map: texels across, and metres each.
const SIDE = TOUCH ? 320 : 512, METRES = TOUCH ? 2.4 : 2.5;
const ACROSS = SIDE * METRES;
// The wide shadow map: metres across, texels, and how far up the sun's way it looks.
const WIDE = 1536, WIDE_SIDE = 2048, WIDE_UP = 1400;

const data = new Uint16Array( SIDE * SIDE * 4 );
for ( let i = 0; i < SIDE * SIDE; i ++ ) data[ i * 4 + 3 ] = 0x3c00;
const shadeMap = shared( new DataTexture( data, SIDE, SIDE, RGBAFormat, HalfFloatType ) );
shadeMap.magFilter = shadeMap.minFilter = LinearFilter;
shadeMap.needsUpdate = true;
const depth = shared( new DepthTexture( TOUCH ? 1 : WIDE_SIDE, TOUCH ? 1 : WIDE_SIDE, UnsignedIntType ) );
depth.compareFunction = LessEqualCompare;
depth.magFilter = depth.minFilter = LinearFilter;

const VALUES = {
	// (red: the height the shade reaches; green: the ground's; both over cityShadeAt.z; blue: how
	// much of the sun the ground there loses; alpha: how much of the sky it sees.)
	cityShade: shadeMap,
	// The map's middle (x, z), what its heights count from, and 1 / its width.
	cityShadeAt: shared( new Vector4( 0, 0, 0, 1 / ACROSS ) ),
	// Toward the sun.
	citySunTo: shared( new Vector3( 0, 1, 0 ) ),
	// The middle of the sun's own near shadow map (x, z), and how much it counts (0: it's off).
	cityNear: shared( new Vector4( 0, 0, 0, 0 ) ),
};
if ( ! TOUCH ) Object.assign( VALUES, { cityWide: depth, cityWideTo: shared( new Matrix4() ), cityWideOn: shared( new Vector4( 0, 0, 0, 0 ) ) } );

// The picture's exposure in the open (grade.js).
const EXPOSURE = 0.96;

let installed = false;
// Before anything's drawn, and after haze.js, whose way from the camera to each point it reads.
export function longShade() {

	if ( new URLSearchParams( location.search ).get( 'shade' ) === '0' || ! ShaderChunk.fog_pars_fragment.includes( 'vFogRel' ) ) return false;
	const sunLight = 'getDirectionalLightInfo( directionalLight, directLight );';
	if ( ! ShaderChunk.lights_fragment_begin.includes( sunLight ) ) return false;
	installed = true;
	for ( const name of [ 'lambert', 'phong', 'standard', 'physical' ] ) for ( const [ key, value ] of Object.entries( VALUES ) ) ShaderLib[ name ].uniforms[ key ] = { value };
	// No paint, brick or leaf out of doors is as pure a colour as a number can say: the purest are greyed a
	// little, more the purer, and none throws back more than fresh snow does.
	ShaderChunk.color_fragment += /* glsl */`
#if defined( USE_FOG ) && ( defined( LAMBERT ) || defined( PHONG ) || defined( STANDARD ) )
	{
		float most = max( diffuseColor.r, max( diffuseColor.g, diffuseColor.b ) ), least = min( diffuseColor.r, min( diffuseColor.g, diffuseColor.b ) );
		float pure = ( most - least ) / max( most, 1e-3 );
		diffuseColor.rgb = mix( diffuseColor.rgb, vec3( dot( diffuseColor.rgb, vec3( 0.25, 0.65, 0.1 ) ) * 0.7 + 0.01 ), 0.34 * smoothstep( 0.35, 1.0, pure ) ) * mix( 1.0, 0.82, smoothstep( 0.6, 1.0, most ) );
	}
#endif
`;
	ShaderChunk.fog_pars_fragment += /* glsl */`
#if defined( USE_FOG ) && ( defined( LAMBERT ) || defined( PHONG ) || defined( STANDARD ) )
	#define CITY_SHADE
	uniform highp sampler2D cityShade;
	uniform highp vec4 cityShadeAt;
	uniform vec3 citySunTo;
	uniform highp vec4 cityNear;
	${ TOUCH ? '' : /* glsl */`
	uniform highp sampler2DShadow cityWide;
	uniform highp mat4 cityWideTo;
	uniform vec4 cityWideOn;
	float cityWideTap( vec3 at ) { return textureLod( cityWide, at, 0.0 ); }` }
#endif
`;
	ShaderChunk.lights_fragment_begin = /* glsl */`
float citySunIn = 1.0;
float citySkyIn = 1.0;
vec3 cityBounce = vec3( 0.0 );
#ifdef CITY_SHADE
{
	highp vec3 shadeP = cameraPosition + vFogRel;
	vec3 shadeN = inverseTransformDirection( normal, viewMatrix );
	// (From a step off the surface: a wall reads the street in front of it, not itself.)
	highp vec2 shadeUv = ( shadeP.xz + shadeN.xz * ${ ( METRES * 1.1 ).toFixed( 2 ) } - cityShadeAt.xy ) * cityShadeAt.w + 0.5;
	vec2 shadeRim = min( shadeUv, 1.0 - shadeUv );
	float shadeInside = smoothstep( 0.0, 0.12, min( shadeRim.x, shadeRim.y ) );
	if ( shadeInside > 0.0 ) {
		highp vec4 shadeHere = textureLod( cityShade, shadeUv, 0.0 );
		float shadeUp = shadeP.y - cityShadeAt.z - shadeHere.g;
		// The sky: least at the foot of the walls, all of it again up where the roofs are.
		float shut = 1.0 - shadeHere.a;
		citySkyIn = 1.0 - shut * shadeInside * ( 1.0 - 0.85 * smoothstep( 0.0, 5.0 + 75.0 * shut * shut, shadeUp ) );
		// The shade on the ground, and (a phone's) up the walls.
		float onGround = shadeHere.b * ( 1.0 - smoothstep( 1.6, 4.0, shadeUp ) );
		${ TOUCH ? /* glsl */`float onWalls = smoothstep( - 0.4, 1.8, shadeHere.r - ( shadeP.y - cityShadeAt.z ) ) * smoothstep( 1.6, 4.0, shadeUp );
		citySunIn = 1.0 - max( onGround, onWalls ) * shadeInside;` : /* glsl */`// (Trees only: round the car the sun's own shadow map draws them properly.)
		vec2 fromCar = shadeP.xz - cityNear.xy;
		vec2 sunWay = citySunTo.xz / max( length( citySunTo.xz ), 1e-3 );
		float outside = smoothstep( 54.0, 62.0, max( abs( dot( fromCar, vec2( - sunWay.y, sunWay.x ) ) ), abs( dot( fromCar, sunWay ) ) * citySunTo.y ) );
		citySunIn = 1.0 - onGround * shadeInside * mix( 1.0, outside, cityNear.w );` }
	}
	${ TOUCH ? '' : /* glsl */`
	float wideFace = dot( shadeN, citySunTo );
	if ( cityWideOn.x > 0.0 && wideFace > 0.0 ) {
		highp vec3 wideAt = ( cityWideTo * vec4( shadeP + shadeN * mix( 1.3, 0.5, wideFace ), 1.0 ) ).xyz;
		vec2 wideRim = min( wideAt.xy, 1.0 - wideAt.xy );
		float wideInside = smoothstep( 0.0, 0.06, min( wideRim.x, wideRim.y ) ) * step( wideAt.z, 1.0 );
		if ( wideInside > 0.0 ) {
			// (Each tap is itself four texels blended: about a metre and a half of soft edge.)
			const float s = ${ ( 0.8 / WIDE_SIDE ).toFixed( 7 ) };
			float wideLit = 0.25 * ( cityWideTap( wideAt + vec3( s, 0.4 * s, 0.0 ) ) + cityWideTap( wideAt + vec3( - 0.4 * s, s, 0.0 ) ) + cityWideTap( wideAt + vec3( - s, - 0.4 * s, 0.0 ) ) + cityWideTap( wideAt + vec3( 0.4 * s, - s, 0.0 ) ) );
			citySunIn *= mix( 1.0, wideLit, wideInside * cityWideOn.x );
		}
	}` }
	// What the sunlit street throws back: on a wall, the light off the ground some way before it, where the sun
	// reaches that; under a ledge or a car, most of it; on the ground itself, a little off the walls round it.
	#if NUM_DIR_LIGHTS > 0
	{
		float low = 1.0 - smoothstep( 6.0, 60.0, shadeP.y - cityShadeAt.z - ( shadeInside > 0.0 ? textureLod( cityShade, clamp( shadeUv, 0.0, 1.0 ), 0.0 ).g : 0.0 ) );
		float streetLit = mix( 1.0, 0.45 + 0.55 * citySkyIn, shadeInside );
		${ TOUCH ? '' : /* glsl */`if ( cityWideOn.x > 0.0 && shadeInside > 0.0 ) {
			highp vec2 before = shadeP.xz + shadeN.xz * 6.0;
			highp vec3 streetAt = ( cityWideTo * vec4( before.x, cityShadeAt.z + textureLod( cityShade, ( before - cityShadeAt.xy ) * cityShadeAt.w + 0.5, 0.0 ).g + 1.0, before.y, 1.0 ) ).xyz;
			streetLit = mix( 0.32, 1.0, textureLod( cityWide, streetAt, 1.0 ) );
		}` }
		cityBounce = directionalLights[ 0 ].color * max( citySunTo.y, 0.0 ) * vec3( 0.235, 0.205, 0.165 ) * streetLit * ( 0.62 - 0.46 * shadeN.y ) * mix( 0.35, 1.0, low );
	}
	#endif
}
#endif
` + ShaderChunk.lights_fragment_begin.replace( sunLight, `${ sunLight }
		directLight.color *= citySunIn;` );
	// The sky's light where little of it is seen: less, and what's left off the shaded walls, cooler.
	ShaderChunk.lights_fragment_end += /* glsl */`
#ifdef CITY_SHADE
	reflectedLight.indirectDiffuse *= mix( vec3( 0.62, 0.60, 0.57 ), vec3( 1.0 ), citySkyIn );
	reflectedLight.indirectDiffuse += cityBounce * BRDF_Lambert( diffuseColor.rgb );
	reflectedLight.indirectSpecular *= mix( 0.6, 1.0, citySkyIn );
#endif
`;
	return true;

}

// Keeps both maps up with the city, the view and the sun. renderer: three.js's; toward: toward the
// sun (or the moon); night(): how dark it is, 0 to 1; sunny(): how much of the sun's not behind cloud; near(): the middle of the sun's own shadow map, or null while it's off.
export function startShade( { renderer, toward, near = () => null, night = () => 0, sunny = () => 1 } ) {

	renderer.toneMappingExposure = EXPOSURE;
	if ( ! installed ) return { update() {}, lighter() {}, richer() {}, counts: null };
	const wide = TOUCH ? null : wideMap( renderer, toward );
	const small = smallMap( toward );
	let eye = null, last = 0, widely = true;
	return {
		// (A slow computer's: without the wide shadow map.)
		lighter() { widely = false; if ( wide ) VALUES.cityWideOn.x = 0; },
		// (And with it again: the last one drawn serves till the next.)
		richer() { widely = true; if ( wide?.counts.redraws ) VALUES.cityWideOn.x = 1; },
		get counts() { return { ...wide?.counts, ...small.counts }; },
		wide,
		update( camera, city, outskirts ) {

			VALUES.citySunTo.copy( toward );
			const box = near();
			if ( box ) VALUES.cityNear.set( box.x, box.z, 0, 1 ); else VALUES.cityNear.w = 0;
			if ( ! city ) return;
			small.update( camera, city, outskirts );
			if ( widely ) wide?.update( camera, city, outskirts );
			// The eye gets used to it: down in the shade of a street of towers the picture's a little
			// longer exposed, as anyone taking it would, and eases back out in the open: slowly, so a gap
			// between two towers doesn't make it blink, and not under cloud, which leaves no such shade.
			const now = performance.now(), want = small.shaded( camera ) * ( 1 - night() ) * sunny();
			eye = eye === null ? want : eye + ( want - eye ) * Math.min( 1, ( now - last ) / 2500 );
			last = now;
			renderer.toneMappingExposure = EXPOSURE * ( 1 + 0.3 * eye );

		},
	};

}

// --- the wide shadow map ----------------------------------------------------------------

// The flat things that lie on the ground cast nothing; the parapets are too thin to show in it.
const LEFT_OUT = new Set( [ 'roads', 'sidewalks', 'plazas', 'lots', 'airfield', 'airfield lines', 'water', 'far', 'crossings', 'lines', 'gutters', 'pitches', 'beds', 'aprons', 'parapets', 'ironwork', 'front steps', 'tokyo signs', 'miami signs', 'india signs', 'rio signs', 'toronto signs', 'mexico signs', 'buenosaires signs', 'saopaulo signs', 'hk signs', 'seoul signs', 'sg signs', 'dubai signs', 'china signs', 'thai signs', 'cairo signs', 'chicago signs', 'losangeles signs', 'vegas signs', 'malay signs', 'jakarta signs', 'manila signs' ] );

function wideMap( renderer, toward ) {

	const target = new WebGLRenderTarget( WIDE_SIDE, WIDE_SIDE, { format: RedFormat, minFilter: NearestFilter, magFilter: NearestFilter, depthTexture: depth, generateMipmaps: false } );
	const camera = new OrthographicCamera( - WIDE / 2, WIDE / 2, WIDE / 2, - WIDE / 2, 0, WIDE_UP + 700 );
	const material = new MeshBasicMaterial( { side: DoubleSide, colorWrite: false, polygonOffset: true, polygonOffsetFactor: 1.5, polygonOffsetUnits: 4 } );
	const scene = new Scene();
	scene.matrixWorldAutoUpdate = false;
	const drawnSun = new Vector3(), drawnAt = new Vector3( Infinity, 0, 0 ), middle = new Vector3(), ahead = new Vector3();
	const bias = new Matrix4().set( 0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1 );
	const roots = [];
	// How many shapes the graphics card hasn't been sent yet (tiles.js, a few a frame): left out till it has.
	let missing = 0;
	const unsent = () => scene.children.reduce( ( sum, copy ) => sum + ( copy.userData.of.unsent ? 1 : 0 ), 0 );
	// (Cleared once at the start: a graphics card won't draw what reads a shadow map that's never been drawn.)
	{

		const before = renderer.getRenderTarget();
		renderer.setRenderTarget( target );
		renderer.clear();
		renderer.setRenderTarget( before );

	}

	let last = - Infinity;
	const counts = { redraws: 0, meshes: 0, calls: 0, triangles: 0 };

	// Copies (sharing the shapes) of what stands still and casts, in a scene of their own, so drawing
	// them touches nothing of the city's own.
	function gather( city, outskirts ) {

		const now = [ city.colliders, ...outskirts?.colliders() ?? [] ];
		if ( now.length === roots.length && now.every( ( root, i ) => root === roots[ i ] ) ) return false;
		roots.splice( 0, Infinity, ...now );
		scene.clear();
		for ( const root of roots ) {

			root.updateWorldMatrix( true, true );
			root.traverse( o => {

				if ( ! o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || LEFT_OUT.has( o.name ) || o.material?.transparent ) return;
				const copy = new Mesh( o.geometry, material );
				copy.matrixAutoUpdate = copy.matrixWorldAutoUpdate = false;
				copy.matrixWorld.copy( o.matrixWorld );
				copy.userData.of = o.userData;
				scene.add( copy );

			} );

		}

		counts.meshes = scene.children.length;
		return true;

	}

	return {
		counts, target,
		update( view, city, outskirts ) {

			const changed = gather( city, outskirts );
			// Most of it ahead of the view, a little behind.
			view.getWorldDirection( ahead ).setY( 0 ).normalize();
			middle.set( view.position.x, 0, view.position.z ).addScaledVector( ahead, WIDE * 0.3 );
			middle.y = city.heightAt( - view.position.x, view.position.z );
			const moved = Math.hypot( middle.x - drawnAt.x, middle.z - drawnAt.z ) > 140 || Math.abs( middle.y - drawnAt.y ) > 60;
			const turned = toward.dot( drawnSun ) < 0.9999992; // (0.07 degrees)
			const now = performance.now();
			const came = missing > 0 && now - last > 500 && unsent() < missing;
			if ( ! changed && ! came && ! ( ( moved || turned ) && now - last > 120 ) ) return;
			last = now;
			drawnSun.copy( toward );
			drawnAt.copy( middle );
			// (Its middle on whole texels, so the edges stay where they were when it moves.)
			camera.position.copy( toward );
			camera.up.set( 0, 1, 0 );
			camera.lookAt( 0, 0, 0 );
			camera.updateMatrixWorld();
			const texel = WIDE / WIDE_SIDE, inverse = camera.matrixWorld.clone().setPosition( 0, 0, 0 ).invert();
			middle.applyMatrix4( inverse );
			middle.x = Math.round( middle.x / texel ) * texel;
			middle.y = Math.round( middle.y / texel ) * texel;
			middle.applyMatrix4( inverse.invert() );
			camera.position.copy( middle ).addScaledVector( toward, WIDE_UP );
			camera.updateMatrixWorld();
			camera.updateProjectionMatrix();
			VALUES.cityWideTo.copy( bias ).multiply( camera.projectionMatrix ).multiply( camera.matrixWorldInverse );
			const before = renderer.getRenderTarget(), shadows = renderer.shadowMap.autoUpdate, clear = renderer.autoClear;
			renderer.shadowMap.autoUpdate = false;
			renderer.autoClear = true;
			renderer.setRenderTarget( target );
			const was = { calls: renderer.info.render.calls, triangles: renderer.info.render.triangles };
			for ( const copy of scene.children ) copy.visible = ! copy.userData.of.unsent;
			missing = unsent();
			renderer.render( scene, camera );
			if ( renderer.info.autoReset ) was.calls = was.triangles = 0;
			counts.calls = renderer.info.render.calls - was.calls;
			counts.triangles = renderer.info.render.triangles - was.triangles;
			counts.redraws ++;
			renderer.setRenderTarget( before );
			renderer.shadowMap.autoUpdate = shadows;
			renderer.autoClear = clear;
			VALUES.cityWideOn.x = 1;

		},
	};

}

// --- the worked-out map -----------------------------------------------------------------

// A tree's crown as shares of its height: how far it reaches out, how high up its middle is, and half
// its depth. A broad crown, a cone, a tuft.
const CONE = [ 0.2, 0.45, 0.42 ], BROAD = [ 0.36, 0.62, 0.32 ];
const CROWNS = { fir: CONE, pine: CONE, spruce: CONE, cedar: CONE, palm: [ 0.2, 0.9, 0.06 ] };

// Where the light's looked at ahead of the camera (m ahead, m to the side).
const SPOTS = [ [ 8, 0 ], [ 22, - 6 ], [ 22, 6 ], [ 45, - 8 ], [ 45, 8 ], [ 80, 0 ] ];

function smallMap( toward ) {

	const N = SIDE, M = METRES, HALF = ACROSS / 2;
	const ground = new Float32Array( N * N ), high = new Float32Array( N * N ), open = new Float32Array( N * N ).fill( 1 );
	const reach = new Float32Array( N * N ), dark = new Float32Array( N * N ), soft = new Float32Array( N * N );
	const half = DataUtils.toHalfFloat;
	const sun = new Vector3(), facing = new Vector3();
	const middle = { x: 0, z: 0, base: 0 };
	let working = null, from = null, ways = '';
	const counts = { bakes: 0, bakeMs: 0 };

	// The squares' buildings with their boxes, each square's own [ list, dx, dy ].
	const boxed = new WeakMap();
	function boxes( footprints ) {

		let list = boxed.get( footprints );
		if ( list ) return list;
		list = footprints.map( f => {

			let x0 = Infinity, x1 = - Infinity, z0 = Infinity, z1 = - Infinity;
			for ( const v of f.p ) { x0 = Math.min( x0, - v.x ); x1 = Math.max( x1, - v.x ); z0 = Math.min( z0, v.y ); z1 = Math.max( z1, v.y ); }
			return { p: f.p, y: ( f.eave + f.top ) / 2, x0, x1, z0, z1 };

		} );
		boxed.set( footprints, list );
		return list;

	}

	// Fills a building's shape in `high`: a row at a time, between where its walls cross the row.
	const crossings = [];
	function raise( f, dx, dz ) {

		const j0 = Math.max( 0, Math.ceil( ( f.z0 + dz - middle.z + HALF ) / M - 0.5 ) ), j1 = Math.min( N - 1, Math.floor( ( f.z1 + dz - middle.z + HALF ) / M - 0.5 ) );
		const y = f.y - middle.base;
		for ( let j = j0; j <= j1; j ++ ) {

			const z = middle.z - HALF + ( j + 0.5 ) * M - dz;
			crossings.length = 0;
			for ( let k = 0, l = f.p.length - 1; k < f.p.length; l = k ++ ) {

				const a = f.p[ l ], b = f.p[ k ];
				if ( ( a.y > z ) !== ( b.y > z ) ) crossings.push( - a.x + ( a.x - b.x ) * ( z - a.y ) / ( b.y - a.y ) );

			}

			crossings.sort( ( a, b ) => a - b );
			for ( let k = 0; k + 1 < crossings.length; k += 2 ) {

				const i0 = Math.max( 0, Math.round( ( crossings[ k ] + dx - middle.x + HALF ) / M ) ), i1 = Math.min( N, Math.round( ( crossings[ k + 1 ] + dx - middle.x + HALF ) / M ) );
				for ( let i = i0; i < i1; i ++ ) if ( high[ j * N + i ] < y ) high[ j * N + i ] = y;

			}

		}

	}

	// All the work, a piece at a time (each yield is a frame's worth). `all`: the ground and buildings
	// too, for a new middle; else only what the sun's way changes.
	function* work( city, outskirts, all ) {

		const squares = [ [ city.footprints, 0, 0 ], ...( outskirts?.ready ?? [] ).filter( tile => tile.footprints ).map( tile => [ tile.footprints, - tile.dx, tile.dy ] ) ];
		if ( all ) {

			// The ground, every eighth texel and straight between.
			const S = 8, C = N / S + 1, coarse = new Float32Array( C * C );
			for ( let j = 0; j < C; j ++ ) for ( let i = 0; i < C; i ++ ) {

				const e = - ( middle.x - HALF + i * S * M ), n = middle.z - HALF + j * S * M;
				coarse[ j * C + i ] = ( outskirts?.heightAt( e, n ) ?? city.heightAt( e, n ) ) - middle.base;

			}

			for ( let j = 0; j < N; j ++ ) for ( let i = 0; i < N; i ++ ) {

				const u = ( i + 0.5 ) / S, v = ( j + 0.5 ) / S, a = Math.floor( u ), b = Math.floor( v ), k = b * C + a, s = u - a, t = v - b;
				ground[ j * N + i ] = ( coarse[ k ] * ( 1 - s ) + coarse[ k + 1 ] * s ) * ( 1 - t ) + ( coarse[ k + C ] * ( 1 - s ) + coarse[ k + C + 1 ] * s ) * t;

			}

			high.set( ground );
			yield;
			for ( const [ footprints, dx, dz ] of squares ) for ( const f of boxes( footprints ) ) if ( f.x1 + dx > middle.x - HALF && f.x0 + dx < middle.x + HALF && f.z1 + dz > middle.z - HALF && f.z0 + dz < middle.z + HALF ) raise( f, dx, dz );
			yield;
			yield* sky();

		}

		sun.copy( toward );
		const slope = sun.y / Math.max( Math.hypot( sun.x, sun.z ), 1e-3 );
		if ( TOUCH ) {

			// The buildings' shade: along each line of texels the way the sun shines, the highest edge
			// passed so far, coming down as the light does.
			const across = Math.abs( sun.x ) >= Math.abs( sun.z ), main = across ? sun.x : sun.z, side = across ? sun.z : sun.x;
			const lean = side / Math.abs( main ), drop = Math.hypot( 1, lean ) * M * slope;
			const span = Math.ceil( Math.abs( lean ) * N );
			for ( let line = - span; line < N + span; line ++ ) {

				let edge = - Infinity;
				for ( let k = 0; k < N; k ++ ) {

					// (k: from the sun's side in.)
					const b = line - Math.round( k * lean );
					if ( b < 0 || b >= N ) { edge -= drop; continue; }
					const a = main > 0 ? N - 1 - k : k, at = across ? b * N + a : a * N + b;
					edge -= drop;
					reach[ at ] = Math.max( edge, ground[ at ] - 40 );
					edge = Math.max( edge, high[ at ] );

				}

			}

			for ( let i = 0; i < N * N; i ++ ) dark[ i ] = Math.min( 1, Math.max( 0, ( reach[ i ] - ground[ i ] ) * 0.6 + 0.5 ) );
			yield;

		} else dark.fill( 0 );

		// The trees': each a soft oval on the ground, as far off down the sun's way as its crown is high.
		const inv = Math.min( 1 / slope, 9 ), hx = sun.x / Math.max( Math.hypot( sun.x, sun.z ), 1e-3 ), hz = sun.z / Math.max( Math.hypot( sun.x, sun.z ), 1e-3 );
		yield* trees( city.props?.trees ?? [], 0, 0, inv, hx, hz );
		for ( const tile of outskirts?.ready ?? [] ) yield* trees( tile.props?.trees ?? [], - tile.dx, tile.dy, inv, hx, hz );
		// Its edges a texel soft.
		for ( let j = 0; j < N; j ++ ) for ( let i = 0; i < N; i ++ ) {

			const k = j * N + i, l = i > 0 ? k - 1 : k, r = i < N - 1 ? k + 1 : k, u = j > 0 ? k - N : k, d = j < N - 1 ? k + N : k;
			soft[ k ] = dark[ k ] * 0.36 + ( dark[ l ] + dark[ r ] + dark[ u ] + dark[ d ] ) * 0.16;

		}

		yield;
		for ( let i = 0, k = 0; i < N * N; i ++, k += 4 ) {

			if ( TOUCH ) data[ k ] = half( Math.min( 2000, reach[ i ] ) );
			if ( all ) { data[ k + 1 ] = half( ground[ i ] ); data[ k + 3 ] = half( open[ i ] ); }
			data[ k + 2 ] = half( soft[ i ] );

		}

		shadeMap.needsUpdate = true;
		VALUES.cityShadeAt.set( middle.x, middle.z, middle.base, 1 / ACROSS );
		counts.bakes ++;

	}

	function* trees( list, dx, dz, inv, hx, hz ) {

		let done = 0;
		for ( const [ kind, e, , n, , size ] of list ) {

			if ( size < 2.5 ) continue;
			const [ wide, up, tall ] = CROWNS[ kind ] ?? BROAD;
			const x = - e + dx - middle.x + HALF, z = n + dz - middle.z + HALF;
			if ( x < - 30 || z < - 30 || x > ACROSS + 30 || z > ACROSS + 30 ) continue;
			const crown = up * size, r = wide * size, l = Math.hypot( r, tall * size * inv );
			const mx = ( x - hx * crown * inv ) / M - 0.5, mz = ( z - hz * crown * inv ) / M - 0.5, box = l / M + 1;
			for ( let j = Math.max( 0, Math.ceil( mz - box ) ); j <= Math.min( N - 1, mz + box ); j ++ ) for ( let i = Math.max( 0, Math.ceil( mx - box ) ); i <= Math.min( N - 1, mx + box ); i ++ ) {

				const ox = ( i - mx ) * M, oz = ( j - mz ) * M, along = ( ox * hx + oz * hz ) / l, off = ( - ox * hz + oz * hx ) / r;
				const d = along * along + off * off;
				if ( d < 1.4 ) { const k = j * N + i; dark[ k ] = 1 - ( 1 - dark[ k ] ) * ( 1 - 0.8 * Math.min( 1, ( 1.4 - d ) / 0.7 ) ); }

			}

			if ( ++ done % 3000 === 0 ) yield;

		}

		yield;

	}

	// How much of the sky a spot on the ground sees: looked for in twelve directions over a coarser
	// copy, how high the buildings stand against it each way.
	function* sky() {

		const S = 4, C = N / S, tops = new Float32Array( C * C ), low = new Float32Array( C * C ), seen = new Float32Array( C * C );
		for ( let j = 0; j < C; j ++ ) for ( let i = 0; i < C; i ++ ) {

			let sum = 0;
			for ( let b = 0; b < S; b ++ ) for ( let a = 0; a < S; a ++ ) sum += high[ ( j * S + b ) * N + i * S + a ];
			tops[ j * C + i ] = sum / ( S * S );
			low[ j * C + i ] = ground[ ( j * S + 2 ) * N + i * S + 2 ];

		}

		const steps = [ 1, 2, 3, 4.5, 6.5, 9.5, 14 ], ways = 12, turn = [];
		for ( let w = 0; w < ways; w ++ ) turn.push( [ Math.cos( w / ways * Math.PI * 2 + 0.2 ), Math.sin( w / ways * Math.PI * 2 + 0.2 ) ] );
		for ( let j = 0; j < C; j ++ ) {

			for ( let i = 0; i < C; i ++ ) {

				const y = low[ j * C + i ];
				let sum = 0;
				for ( const [ cx, cz ] of turn ) {

					let most = 0;
					for ( const s of steps ) {

						const a = Math.round( i + cx * s ), b = Math.round( j + cz * s );
						if ( a < 0 || b < 0 || a >= C || b >= C ) break;
						const t = ( tops[ b * C + a ] - y ) / ( s * S * M );
						if ( t > most ) most = t;

					}

					sum += 1 / ( 1 + most * most );

				}

				seen[ j * C + i ] = sum / ways;

			}

			if ( j === C >> 1 ) yield;

		}

		// (Smoothed: the few directions looked in would show as rays off a lone tower.)
		for ( let j = 0; j < C; j ++ ) for ( let i = 0; i < C; i ++ ) {

			let sum = 0;
			for ( let b = - 1; b <= 1; b ++ ) for ( let a = - 1; a <= 1; a ++ ) sum += seen[ Math.min( C - 1, Math.max( 0, j + b ) ) * C + Math.min( C - 1, Math.max( 0, i + a ) ) ];
			low[ j * C + i ] = sum / 9;

		}

		seen.set( low );
		for ( let j = 0; j < N; j ++ ) for ( let i = 0; i < N; i ++ ) {

			const u = Math.min( C - 1.001, Math.max( 0, ( i + 0.5 ) / S - 0.5 ) ), v = Math.min( C - 1.001, Math.max( 0, ( j + 0.5 ) / S - 0.5 ) ), a = Math.floor( u ), b = Math.floor( v ), k = b * C + a, s = u - a, t = v - b;
			open[ j * N + i ] = ( seen[ k ] * ( 1 - s ) + seen[ k + 1 ] * s ) * ( 1 - t ) + ( seen[ k + C ] * ( 1 - s ) + seen[ k + C + 1 ] * s ) * t;

		}

		yield;

	}

	return {
		counts,
		// How much of what's just ahead of the camera lies in a building's shade, 0 to 1: a few spots,
		// each followed toward the sun until something stands in the way.
		shaded( camera ) {

			if ( ! sun.y ) return 0;
			camera.getWorldDirection( facing ).setY( 0 ).normalize();
			const cot = Math.hypot( sun.x, sun.z ), step = M * 2, rise = step * sun.y / Math.max( cot, 1e-3 ), dx = sun.x / cot * step, dz = sun.z / cot * step;
			let dark = 0;
			for ( const [ ahead, side ] of SPOTS ) {

				let x = camera.position.x + facing.x * ahead - facing.z * side - middle.x + HALF, z = camera.position.z + facing.z * ahead + facing.x * side - middle.z + HALF, y = null;
				for ( let n = 0; n < 90; n ++, x += dx, z += dz, y += rise ) {

					const i = Math.floor( x / M ), j = Math.floor( z / M );
					if ( i < 0 || j < 0 || i >= N || j >= N ) break;
					y ??= Math.max( ground[ j * N + i ] + 1.5, camera.position.y - middle.base - 12 );
					if ( high[ j * N + i ] > y ) { dark ++; break; }

				}

			}

			return dark / SPOTS.length;

		},
		update( camera, city, outskirts ) {

			if ( ! city.footprints ) return;
			if ( working ) {

				const t = performance.now();
				if ( working.next().done ) working = null;
				counts.bakeMs = Math.max( counts.bakeMs, performance.now() - t );
				return;

			}

			// (What there is to work from: a new city, another square, or its trees come in.)
			const now = `${ city.footprints.length },${ city.props?.trees?.length ?? 0 },${ ( outskirts?.ready ?? [] ).map( tile => tile.key ).join( ';' ) }`;
			const fresh = from !== city;
			const all = fresh || now !== ways || Math.hypot( camera.position.x - middle.x, camera.position.z - middle.z ) > ACROSS / 9;
			if ( ! all && toward.dot( sun ) > 0.999985 ) return; // (0.3 degrees)
			from = city;
			ways = now;
			if ( all ) {

				middle.x = Math.round( camera.position.x / ( M * 8 ) ) * M * 8;
				middle.z = Math.round( camera.position.z / ( M * 8 ) ) * M * 8;
				middle.base = city.heightAt( - camera.position.x, camera.position.z );

			}

			working = work( city, outskirts, all );
			// (The first time all at once, so the city's never seen without it.)
			if ( fresh ) while ( working ) if ( working.next().done ) working = null;

		},
	};

}
