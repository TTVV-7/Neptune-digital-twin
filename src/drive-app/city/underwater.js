import { AdditiveBlending, BackSide, BufferAttribute, BufferGeometry, Color, ConeGeometry, CylinderGeometry, DoubleSide, DynamicDrawUsage, Euler, FrontSide, Group, IcosahedronGeometry, InstancedBufferAttribute, InstancedMesh, Matrix4, Mesh, MeshLambertMaterial, NormalBlending, PlaneGeometry, Points, Quaternion, ShaderMaterial, Sphere, SphereGeometry, Vector2, Vector3 } from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { rolling } from './seabed.js';
import { closing } from './haze.js';
import { waterPicture, waterTime } from './water.js';

// What's seen from under City Drive's sea: the floor round the submarine (seabed.js says its height) with its
// rocks, kelp, eelgrass, anemones, sea pens and stars; the surface overhead; the light coming down through it; the water itself, which shuts the
// view in after 80 m or so; and bubbles. submarine.js moves the sub about in it and puts the wrecks there.
//
// It's all drawn round the camera only, and costs nothing till the first dive. No lights are added (a
// light more means every shader in the city made again): the sub's lamps, the sunlight's web on the floor and the
// colours lost with depth are sums in these materials' own shaders (soak()).

const SEE = 92, SEE_SMALL = 70;
// The floor: CHUNK m squares, STEPS cells a side, REACH of them each way from the one the camera's over.
const CHUNK = 56, STEPS = 26, REACH = 2;
const GREEN = new Color( 0x2e8f8c ), BLUE = new Color( 0x0b3b57 );
const clamp = ( v, a, b ) => Math.min( b, Math.max( a, v ) );

// Shared by everything under the water.
export const wet = {
	uwTime: waterTime,
	uwWeb: { value: null },
	uwTop: { value: 0 },
	// How bright the sun is on the water, 0 to 1; the lamps: where, which way, how strong.
	uwSun: { value: 1 },
	uwLamp: { value: new Vector3() },
	uwBeam: { value: new Vector3( 0, 0, 1 ) },
	uwLit: { value: 0 },
	uwWater: { value: new Color( 0x1b6a75 ) },
};

const SWAY = {
	// Kelp and grass: more the higher up it. (`position` is the plant's own, before it's put in place.)
	kelp: 'float bend = max( position.y, 0.0 ); transformed.x += sin( uwTime * 0.55 + seat.x * 0.13 + bend * 0.32 ) * bend * bend * 0.011; transformed.z += cos( uwTime * 0.43 + seat.z * 0.17 + bend * 0.27 ) * bend * bend * 0.008;',
	grass: 'float bend = max( position.y, 0.0 ); transformed.x += sin( uwTime * 1.1 + seat.x * 0.9 + seat.z * 0.5 ) * bend * bend * 0.32;',
	soft: 'float bend = max( position.y, 0.0 ); transformed.x += sin( uwTime * 0.8 + seat.x + position.z * 3.0 ) * bend * bend * 0.06; transformed.z += cos( uwTime * 0.7 + seat.z + position.x * 3.0 ) * bend * bend * 0.06;',
	// A school goes round and round its middle, each fish at its own distance and height (told by how its seat's
	// turned), nose first, its tail beating.
	fish: 'float own = atan( instanceMatrix[ 0 ].z, instanceMatrix[ 0 ].x ), size = length( instanceMatrix[ 0 ].xyz ); float a1 = fract( sin( own * 91.7 ) * 437.5 ), a2 = fract( a1 * 57.3 ), a3 = fract( a1 * 913.1 ); float out_ = 2.6 + 5.5 * a1; float round_ = uwTime * 1.5 / out_ + a2 * 6.283; vec2 ray = vec2( cos( round_ ), sin( round_ ) ); float beat = sin( uwTime * 9.0 + a3 * 6.283 + position.z * 5.0 ) * 0.07 * ( 0.35 - position.z ); float side_ = out_ / size + position.x + beat; transformed.xz = ray * side_ + vec2( - ray.y, ray.x ) * position.z; transformed.y += ( ( a3 - 0.5 ) * 4.5 + 0.4 * sin( uwTime * 0.5 + a2 * 9.0 ) ) / size;',
	// The octopus: its head breathes, its arms curl.
	octopus: 'float out_ = length( position.xz ); float arm = smoothstep( 1.0, 5.0, out_ ); transformed.y += arm * ( 0.35 + 0.4 * sin( uwTime * 0.9 + atan( position.z, position.x ) * 3.0 ) ); transformed.xz += vec2( - position.z, position.x ) * arm * 0.1 * sin( uwTime * 0.6 + out_ * 0.8 ); transformed.xz *= 1.0 + 0.05 * sin( uwTime * 1.3 ) * smoothstep( 1.2, 2.6, position.y );',
};

/**
 * A material as it is under water. sway: one of SWAY's; grown: how much weed and silt there's on it (0 to 1);
 * floor: it's the sea floor (ripples in the sand).
 */
export function soak( material, { sway = null, grown = 0, floor = false } = {} ) {

	material.onBeforeCompile = shader => {

		Object.assign( shader.uniforms, wet );
		shader.vertexShader = `uniform float uwTime;\nvarying vec3 vUw;\n${ shader.vertexShader }`
			.replace( '#include <begin_vertex>', `#include <begin_vertex>
	vec3 seat = modelMatrix[ 3 ].xyz;
	#ifdef USE_INSTANCING
		seat = ( modelMatrix * instanceMatrix )[ 3 ].xyz;
	#endif
	${ SWAY[ sway ] ?? '' }` )
			.replace( '#include <project_vertex>', `#include <project_vertex>
	vec4 uwAt = vec4( transformed, 1.0 );
	#ifdef USE_INSTANCING
		uwAt = instanceMatrix * uwAt;
	#endif
	vUw = ( modelMatrix * uwAt ).xyz;` );
		shader.fragmentShader = `uniform float uwTime;\nuniform sampler2D uwWeb;\nuniform float uwTop;\nuniform float uwSun;\nuniform vec3 uwLamp;\nuniform vec3 uwBeam;\nuniform float uwLit;\nvarying vec3 vUw;\n${ shader.fragmentShader }`
			.replace( '#include <color_fragment>', `#include <color_fragment>
	${ grown || floor ? 'vec3 uwSpots = texture2D( uwWeb, vUw.xz / 23.0 + vUw.y / 31.0 ).rgb;' : '' }
	${ floor ? `float uwFine = texture2D( uwWeb, vUw.xz / 5.3 ).r + texture2D( uwWeb, vUw.zx / 1.7 ).g - 1.0;
	diffuseColor.rgb *= 1.0 + 0.75 * uwFine + 0.5 * ( uwSpots.r - 0.5 );
	// (The sub's shade on it, softer the higher it is.)
	vec2 uwOff = vUw.xz - uwLamp.xz + uwBeam.xz * 1.7;
	float uwHigh = max( uwLamp.y - vUw.y, 0.0 );
	diffuseColor.rgb *= 1.0 - 0.6 * exp( - dot( uwOff, uwOff ) / ( 5.0 + uwHigh ) ) * exp( - uwHigh * 0.09 );` : '' }
	${ grown ? `float uwWeed = clamp( ( uwSpots.r + texture2D( uwWeb, vec2( vUw.x + vUw.z, vUw.y * 1.3 ) / 7.3 ).g - 1.0 ) * 3.0 + 0.55, 0.0, 1.0 ) * ${ grown.toFixed( 2 ) };
	diffuseColor.rgb = mix( diffuseColor.rgb * mix( vec3( 1.0 ), vec3( 0.62, 0.5, 0.4 ), ${ grown.toFixed( 2 ) } ), mix( vec3( 0.13, 0.15, 0.07 ), vec3( 0.26, 0.16, 0.08 ), uwSpots.g ), uwWeed );` : '' }` )
			// (Leaves and tufts: lit the same from both sides.)
			.replace( '#include <normal_fragment_begin>', sway && sway !== 'octopus' ? 'vec3 normal = normalize( vNormal );\n\tvec3 nonPerturbedNormal = normal;\n\tfloat faceDirection = 1.0;' : '#include <normal_fragment_begin>' )
			.replace( '#include <opaque_fragment>', `{
		float deep = max( uwTop - vUw.y, 0.0 );
		float up = clamp( dot( normal, ( viewMatrix * vec4( 0.0, 1.0, 0.0, 0.0 ) ).xyz ) * 0.7 + 0.3, 0.0, 1.0 );
		// (Red goes first.)
		outgoingLight *= exp( - deep * vec3( 0.045, 0.012, 0.009 ) );
		// The web of light the ripples throw on the floor.
		vec2 p = vUw.xz + vUw.y * vec2( 0.35, 0.2 );
		float web = min( texture2D( uwWeb, p / 34.0 + uwTime * vec2( 0.009, 0.004 ) ).a, texture2D( uwWeb, p.yx / 27.0 - uwTime * vec2( 0.006, 0.008 ) ).a );
		web = smoothstep( 0.4, 0.86, web );
		outgoingLight += diffuseColor.rgb * vec3( 0.75, 1.0, 0.9 ) * web * web * up * uwSun * 2.6 * exp( - deep * 0.045 );
		// The sub's lamps, and what of them the water sends back.
		outgoingLight += diffuseColor.rgb * vec3( 0.05, 0.1, 0.11 ) * uwLit;
		vec3 to = vUw - uwLamp;
		float far = length( to );
		float beam = smoothstep( 0.8, 0.965, dot( to / max( far, 0.01 ), uwBeam ) );
		vec3 toView = ( viewMatrix * vec4( to, 0.0 ) ).xyz;
		float facing = 0.35 + 0.65 * clamp( dot( normal, - toView / max( far, 0.01 ) ), 0.0, 1.0 );
		outgoingLight += diffuseColor.rgb * vec3( 1.0, 0.95, 0.82 ) * beam * facing * uwLit * 5.0 / ( 1.0 + far * far * 0.006 ) * exp( - far * vec3( 0.03, 0.012, 0.014 ) );
	}
	#include <opaque_fragment>` );

	};
	material.customProgramCacheKey = () => `under-water-${ sway }-${ grown }-${ floor }`;
	return material;

}

const FINISH = '#include <tonemapping_fragment>\n#include <colorspace_fragment>';

// --- the plants and the rest, each a small shape drawn many times ---------------------------------------

const painted = ( geometry, colour, shade = () => 1 ) => {

	const c = new Color( colour ), { position } = geometry.attributes, out = new Float32Array( position.count * 3 );
	for ( let i = 0; i < position.count; i ++ ) { const s = shade( position.getX( i ), position.getY( i ), position.getZ( i ) ); out[ i * 3 ] = c.r * s; out[ i * 3 + 1 ] = c.g * s; out[ i * 3 + 2 ] = c.b * s; }
	geometry.setAttribute( 'color', new BufferAttribute( out, 3 ) );
	geometry.deleteAttribute( 'uv' );
	return geometry.index ? geometry.toNonIndexed() : geometry;

};
// A ribbon along points, `wide( t )` across, facing about `side`.
function ribbon( points, wide, side, colour, shade ) {

	const place = [], index = [];
	for ( const [ i, p ] of points.entries() ) { const w = wide( i / ( points.length - 1 ) ) / 2; place.push( p[ 0 ] - side[ 0 ] * w, p[ 1 ] - side[ 1 ] * w, p[ 2 ] - side[ 2 ] * w, p[ 0 ] + side[ 0 ] * w, p[ 1 ] + side[ 1 ] * w, p[ 2 ] + side[ 2 ] * w ); }
	for ( let i = 0; i + 1 < points.length; i ++ ) index.push( i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2 );
	const g = new BufferGeometry();
	g.setAttribute( 'position', new BufferAttribute( new Float32Array( place ), 3 ) );
	g.setIndex( index );
	g.computeVertexNormals();
	return painted( g, colour, shade );

}

const joined = parts => { const g = mergeGeometries( parts ); for ( const part of parts ) part.dispose(); return g; };

function shapes( small ) {

	const rock = new IcosahedronGeometry( 1, small ? 2 : 3 );
	const at = rock.attributes.position, v = new Vector3();
	for ( let i = 0; i < at.count; i ++ ) {

		v.fromBufferAttribute( at, i );
		const lump = 1 + 0.26 * rolling( v.x * 1.7 + 5, v.z * 1.7 + v.y * 1.3, 21 ) + 0.13 * rolling( v.x * 4 + 9, v.z * 4 - v.y * 3.7, 22 );
		at.setXYZ( i, v.x * lump, Math.max( - 0.4, v.y * lump * 0.8 ), v.z * lump );

	}

	rock.deleteAttribute( 'normal' );
	rock.deleteAttribute( 'uv' );
	const smooth = mergeVertices( rock, 1e-3 );
	smooth.computeVertexNormals();
	const boulder = painted( smooth, 0x6c6a62, ( x, y ) => 0.55 + 0.45 * clamp( y + 0.4, 0, 1 ) );

	// Bull kelp: one long stem to a float, and its ribbons streaming from that. 10 m tall, to be scaled.
	const kelp = [ painted( new CylinderGeometry( 0.075, 0.035, 9.4, 5, 7, true ).translate( 0, 4.7, 0 ), 0x7a6a24 ), painted( new SphereGeometry( 0.22, 8, 6 ).scale( 1, 1.35, 1 ).translate( 0, 9.55, 0 ), 0x94802c ) ];
	const blades = small ? 7 : 11;
	for ( let k = 0; k < blades; k ++ ) {

		const a = k / blades * 6.283 + 0.3 * Math.sin( k * 7 ), long = 2.6 + 1.5 * Math.abs( Math.sin( k * 3.3 ) ), points = [];
		for ( let i = 0; i <= 7; i ++ ) { const t = i / 7, out = 0.15 + long * ( t * 0.62 + 0.1 * Math.sin( t * 5 + k ) ); points.push( [ Math.cos( a ) * out * 0.8 + 2.4 * t * t, 9.75 + 0.5 * Math.sin( t * 3.1 + k ) - long * 0.26 * t * t, Math.sin( a ) * out * 0.8 + 1.1 * t * t ] ); }
		kelp.push( ribbon( points, t => 0.42 * Math.sin( Math.PI * ( 0.12 + 0.86 * t ) ) + 0.03, [ - Math.sin( a ), 0.25, Math.cos( a ) ], 0x8a7a22, ( x, y ) => 0.8 + 0.35 * clamp( ( y - 8 ) / 2, 0, 1 ) ) );

	}

	const grass = [];
	for ( let k = 0; k < 9; k ++ ) {

		const a = k * 2.4, r = 0.08 + 0.035 * k, high = 0.7 + 0.5 * Math.abs( Math.sin( k * 5.1 ) ), lean = 0.25 * Math.sin( k * 3 );
		grass.push( ribbon( [ 0, 0.35, 0.7, 1 ].map( t => [ Math.cos( a ) * r + lean * t * t, high * t, Math.sin( a ) * r + lean * 0.6 * t * t ] ), t => 0.055 * ( 1 - t * 0.85 ), [ - Math.sin( a ), 0, Math.cos( a ) ], 0x5f8f3a, ( x, y ) => 0.45 + 0.7 * y ) );

	}

	// A plumose anemone: a smooth trunk and a head like a cauliflower. White: each takes its own colour.
	const anemone = [ painted( new CylinderGeometry( 0.17, 0.24, 0.75, 9, 3, true ).translate( 0, 0.37, 0 ), 0xe8dfd2, ( x, y ) => 0.6 + 0.4 * y ) ];
	const tufts = small ? 12 : 22;
	for ( let k = 0; k < tufts; k ++ ) {

		const y = 1 - 1.25 * k / tufts, r = Math.sqrt( Math.max( 0, 1 - y * y ) ), a = k * 2.4;
		anemone.push( painted( new ConeGeometry( 0.12, 0.28, 5, 1, true ).rotateX( Math.PI ).translate( 0, 0.14, 0 ).rotateZ( - Math.acos( clamp( y, - 1, 1 ) ) ).rotateY( a ).translate( Math.cos( a ) * r * 0.2, 0.84 + y * 0.12, - Math.sin( a ) * r * 0.2 ), 0xffffff, () => 0.92 + 0.16 * Math.sin( k * 9 ) ) );

	}

	const pen = [ painted( new CylinderGeometry( 0.025, 0.045, 1.1, 5 ).translate( 0, 0.55, 0 ), 0xe88b3c ) ];
	for ( let k = 0; k < 9; k ++ ) for ( const s of [ - 1, 1 ] ) { const y = 0.35 + k * 0.085, w = 0.3 * Math.sin( Math.PI * ( 0.15 + 0.8 * k / 9 ) ); pen.push( ribbon( [ [ 0, y, 0 ], [ s * w * 0.6, y + 0.07, 0.04 ], [ s * w, y + 0.2, 0 ] ], t => 0.1 * ( 1 - t * 0.6 ), [ 0, 1, 0.3 ], 0xf0a255 ) ); }

	const star = new BufferGeometry(), sp = [ 0, 0.09, 0 ], si = [];
	for ( let k = 0; k < 10; k ++ ) { const a = k / 10 * 6.283, r = k % 2 ? 0.12 : 0.34; sp.push( Math.cos( a ) * r, 0.015, Math.sin( a ) * r ); si.push( 0, ( k + 1 ) % 10 + 1, k + 1 ); }
	star.setAttribute( 'position', new BufferAttribute( new Float32Array( sp ), 3 ) );
	star.setIndex( si );
	const stars = star.toNonIndexed();
	stars.computeVertexNormals();
	// (Lit as the round things they are, not blade by blade.)
	const round = ( geometry, y0 ) => { const { position: p, normal: n } = geometry.attributes; for ( let i = 0; i < p.count; i ++ ) { v.set( p.getX( i ), p.getY( i ) - y0 + 0.02, p.getZ( i ) ).normalize(); n.setXYZ( i, v.x, v.y, v.z ); } return geometry; };
	const fish = [
		painted( new SphereGeometry( 1, 8, 6 ).scale( 0.055, 0.12, 0.34 ), 0xc6d2d4, ( x, y ) => y > 0.02 ? 0.42 : 1.1 ),
		painted( new BufferGeometry().setAttribute( 'position', new BufferAttribute( new Float32Array( [ 0, 0, - 0.3, 0, 0.15, - 0.52, 0, - 0.15, - 0.52, 0, 0.1, 0.1, 0, 0.19, - 0.04, 0, 0.08, - 0.14 ] ), 3 ) ).setAttribute( 'normal', new BufferAttribute( new Float32Array( 18 ).fill( 0.577 ), 3 ) ), 0x8fa3a3 ),
	];
	return { fish: joined( fish ), rock: boulder, kelp: round( joined( kelp ), 3 ), grass: joined( grass ), anemone: round( joined( anemone ), 0.45 ), pen: joined( pen ), star: painted( stars, 0xffffff ) };

}

// (What only grows in the sea.)
const SALT = [ 'kelp', 'anemone', 'pen', 'star' ];
const MOST = { fish: 360, rock: 460, kelp: 520, grass: 1300, anemone: 700, pen: 320, star: 220 };
const SWAYS = { fish: 'fish', kelp: 'kelp', grass: 'grass', anemone: 'soft', pen: 'soft' };
const COLOURS = { fish: [ 0xffffff ], anemone: [ 0xfffaf0, 0xf6f1e6, 0xff9a58, 0xffc68a ], star: [ 0x7a3f8f, 0xd9742c, 0xb23a3a ], rock: [ 0xffffff, 0xd8d2c0, 0xb9c0b4 ], kelp: [ 0xffffff, 0xd6c97a ], grass: [ 0xffffff, 0xc9d690 ], pen: [ 0xffffff ] };

// (A small square's own dice: the same rocks each time it's come back to.)
const dice = ( a, b ) => {

	let s = ( Math.imul( a, 73856093 ) ^ Math.imul( b, 19349663 ) ^ 0x5bd1e995 ) >>> 0;
	return () => { s = ( s + 0x6d2b79f5 ) >>> 0; let t = Math.imul( s ^ s >>> 15, 1 | s ); t = t + Math.imul( t ^ t >>> 7, 61 | t ) ^ t; return ( ( t ^ t >>> 14 ) >>> 0 ) / 4294967296; };

};

/**
 * @param bed seabed.js's; places: where something grows thick or nothing should: { e, n, r, what: 'kelp' | 'garden' | 'clear' }
 * @param scene, camera; sky: the city's sky; small: a phone
 */
export function createUnderwater( { bed, places = [], scene, camera, sky, small = false, fresh = false } ) {

	wet.uwWeb.value = waterPicture().value;
	const group = new Group();
	group.name = 'under water';
	group.visible = false;
	const see = small ? SEE_SMALL : SEE;

	// --- the floor ---
	const material = soak( new MeshLambertMaterial( { vertexColors: true } ), { floor: true } );
	const side = STEPS + 1, index = [];
	for ( let r = 0; r < STEPS; r ++ ) for ( let c = 0; c < STEPS; c ++ ) { const i = r * side + c; index.push( i, i + 1, i + side, i + 1, i + side + 1, i + side ); }
	const cells = new Map(), spare = [], wanted = [], shared = new BufferAttribute( new Uint16Array( index ), 1 );
	const edge = side + 2, heights = new Float32Array( edge * edge ), cell = CHUNK / STEPS;
	const SAND = new Color( 0xa89a74 ), MUD = new Color( 0x6b6a55 ), STONE = new Color( 0x55544d ), WEED = new Color( 0x56683a ), mixed = new Color();

	function lay( cx, cn ) {

		const mesh = spare.pop() ?? ( () => {

			const g = new BufferGeometry();
			g.setAttribute( 'position', new BufferAttribute( new Float32Array( side * side * 3 ), 3 ).setUsage( DynamicDrawUsage ) );
			g.setAttribute( 'normal', new BufferAttribute( new Int8Array( side * side * 4 ), 4, true ).setUsage( DynamicDrawUsage ) );
			g.setAttribute( 'color', new BufferAttribute( new Uint8Array( side * side * 4 ), 4, true ).setUsage( DynamicDrawUsage ) );
			g.setIndex( shared );
			g.boundingSphere = new Sphere( new Vector3(), CHUNK );
			const made = new Mesh( g, material );
			group.add( made );
			return made;

		} )();
		const e0 = cx * CHUNK, n0 = cn * CHUNK, { position, normal, color } = mesh.geometry.attributes;
		for ( let r = 0; r < edge; r ++ ) for ( let c = 0; c < edge; c ++ ) heights[ r * edge + c ] = bed.floor( e0 + ( c - 1 ) * cell, n0 + ( r - 1 ) * cell );
		let low = Infinity, high = - Infinity;
		for ( let r = 0, i = 0; r < side; r ++ ) for ( let c = 0; c < side; c ++, i ++ ) {

			const k = ( r + 1 ) * edge + c + 1, y = heights[ k ], de = ( heights[ k + 1 ] - heights[ k - 1 ] ) / ( 2 * cell ), dn = ( heights[ k + edge ] - heights[ k - edge ] ) / ( 2 * cell ), l = 127 / Math.hypot( de, 1, dn );
			position.setXYZ( i, - ( e0 + c * cell ), y, n0 + r * cell );
			// (x is minus east.)
			normal.array[ i * 4 ] = de * l; normal.array[ i * 4 + 1 ] = l; normal.array[ i * 4 + 2 ] = - dn * l;
			const steep = clamp( ( Math.hypot( de, dn ) - 0.22 ) * 3.2, 0, 1 ), patch = 0.5 + 0.5 * rolling( ( e0 + c * cell ) / 21, ( n0 + r * cell ) / 21, 31 );
			mixed.copy( SAND ).lerp( MUD, clamp( - y / 34, 0, 1 ) * 0.8 ).lerp( WEED, clamp( 1 + y / 16, 0, 1 ) * patch * 0.8 ).lerp( STONE, steep );
			color.array[ i * 4 ] = mixed.r * 255; color.array[ i * 4 + 1 ] = mixed.g * 255; color.array[ i * 4 + 2 ] = mixed.b * 255; color.array[ i * 4 + 3 ] = 255;
			low = Math.min( low, y ); high = Math.max( high, y );

		}

		for ( const a of [ position, normal, color ] ) a.needsUpdate = true;
		mesh.geometry.boundingSphere.center.set( - ( e0 + CHUNK / 2 ), ( low + high ) / 2, n0 + CHUNK / 2 );
		mesh.geometry.boundingSphere.radius = Math.hypot( CHUNK * 0.71, ( high - low ) / 2 );
		mesh.visible = low < 1;
		return { mesh, life: grow( cx, cn ) };

	}

	// What's on a square of it: { rock: [ x, y, z, turn, scale, tall, colour ] ... }.
	function grow( cx, cn ) {

		const roll = dice( cx, cn ), life = { fish: [], rock: [], kelp: [], grass: [], anemone: [], pen: [], star: [] }, thin = small ? 0.55 : 1;
		const spot = () => { const e = ( cx + roll() ) * CHUNK, n = ( cn + roll() ) * CHUNK; return { e, n, y: bed.floor( e, n ), out: bed.inWater( e, n ) }; };
		const near = ( what, e, n ) => places.some( p => p.what === what && Math.hypot( p.e - e, p.n - n ) < p.r );
		const add = ( kind, s, scale, tall = scale, sink = 0 ) => { if ( s.out > 6 && s.y < - 2.6 && ! near( 'clear', s.e, s.n ) && ! ( fresh && SALT.includes( kind ) ) ) life[ kind ].push( [ - s.e, s.y - sink, s.n, roll() * 6.283, scale, tall, COLOURS[ kind ][ Math.floor( roll() * COLOURS[ kind ].length ) ] ] ); };
		const middle = [ ( cx + 0.5 ) * CHUNK, ( cn + 0.5 ) * CHUNK ], stony = rolling( middle[ 0 ] / 130, middle[ 1 ] / 130, 41 );
		const garden = near( 'garden', ...middle ) || places.some( p => p.what === 'garden' && Math.hypot( p.e - middle[ 0 ], p.n - middle[ 1 ] ) < p.r + CHUNK * 0.7 );
		for ( let i = 0, most = ( 5 + 9 * clamp( stony + 0.3, 0, 1 ) + ( garden ? 16 : 0 ) ) * thin; i < most; i ++ ) {

			const s = spot(), size = 0.35 + 2.6 * roll() ** 3;
			if ( garden && i > 6 && ! near( 'garden', s.e, s.n ) ) continue;
			add( 'rock', s, size, size * ( 0.6 + 0.5 * roll() ), size * 0.18 );
			// (Anemones and stars like something to hold on to.)
			if ( s.y < - 7 && ( garden || roll() < 0.4 ) ) for ( let k = 0, many = ( garden ? 9 : 4 ) * thin; k < many; k ++ ) {

				const a = roll() * 6.283, r = size * ( 0.2 + 1.1 * roll() ), e = s.e + Math.cos( a ) * r, n = s.n + Math.sin( a ) * r;
				add( 'anemone', { e, n, out: s.out, y: Math.max( bed.floor( e, n ), s.y + size * ( r < size * 0.75 ? 0.52 : - 9 ) ) }, 0.5 + 1.1 * roll() );

			}

			if ( roll() < 0.6 ) { const a = roll() * 6.283, e = s.e + Math.cos( a ) * size * 1.5, n = s.n + Math.sin( a ) * size * 1.5; add( 'star', { e, n, out: s.out, y: bed.floor( e, n ) + 0.03 }, 0.8 + 0.9 * roll() ); }

		}

		// Kelp where it's 5 to 17 m deep, in stands; thick where there's a forest.
		for ( let i = 0; i < 95 * thin; i ++ ) {

			const s = spot(), forest = near( 'kelp', s.e, s.n );
			if ( ! forest && ( i > 26 * thin || rolling( s.e / 47, s.n / 47, 43 ) < 0.18 ) || s.y > - 4.5 || s.y < ( forest ? - 24 : - 16 ) ) continue;
			const high = Math.min( - s.y * ( 0.72 + 0.24 * roll() ), 17 ) / 10;
			add( 'kelp', s, Math.max( 0.6, high * 0.8 ), high );

		}

		for ( let i = 0; i < 90 * thin; i ++ ) { const s = spot(); if ( s.y > - 13 && rolling( s.e / 19, s.n / 19, 45 ) > - 0.15 ) add( 'grass', s, 0.8 + roll(), 0.7 + 0.9 * roll() ); }
		if ( rolling( middle[ 0 ] / 90, middle[ 1 ] / 90, 47 ) > - 0.1 ) for ( let i = 0; i < 16 * thin; i ++ ) { const s = spot(); if ( s.y < - 13 ) add( 'pen', s, 0.7 + 0.8 * roll() ); }
		// Schools: round the wrecks and the like, and here and there over open floor.
		const schools = places.filter( p => p.fish && Math.floor( p.e / CHUNK ) === cx && Math.floor( p.n / CHUNK ) === cn ).map( p => ( { e: p.e, n: p.n, y: bed.floor( p.e, p.n ) + p.fish, big: true } ) );
		if ( roll() < 0.3 ) { const s = spot(); if ( s.out > 12 && s.y < - 9 ) schools.push( { ...s, y: s.y + 3.5 + 3 * roll() } ); }
		for ( const { e, n, y, big } of schools ) { const size = 0.6 + 0.7 * roll(), warm = roll() < 0.3 ? 0xffb07a : roll() < 0.4 ? 0xb9d7ff : 0xffffff; for ( let i = 0, many = ( big ? 46 : 30 ) * thin; i < many; i ++ ) { const each = size * ( 0.8 + 0.4 * roll() ); life.fish.push( [ - e, Math.min( - 4, y ), n, roll() * 6.283, each, each, warm ] ); } }
		return life;

	}

	const forms = shapes( small ), plants = {}, m = new Matrix4(), q = new Quaternion(), turned = new Euler(), p = new Vector3(), s = new Vector3(), tint = new Color();
	for ( const [ kind, geometry ] of Object.entries( forms ) ) {

		const mesh = new InstancedMesh( geometry, soak( new MeshLambertMaterial( { vertexColors: true, side: kind === 'rock' || kind === 'star' ? FrontSide : DoubleSide } ), { sway: SWAYS[ kind ] ?? null, grown: kind === 'rock' ? 0.55 : 0 } ), MOST[ kind ] );
		mesh.instanceMatrix.setUsage( DynamicDrawUsage );
		mesh.instanceColor = new InstancedBufferAttribute( new Float32Array( MOST[ kind ] * 3 ).fill( 1 ), 3 );
		mesh.frustumCulled = false;
		mesh.count = 0;
		plants[ kind ] = mesh;
		group.add( mesh );

	}

	// (The nearest first, where there's more than there's room for.)
	function plant( east, north ) {

		const list = [ ...cells ].sort( ( [ , a ], [ , b ] ) => a.far - b.far );
		for ( const [ kind, mesh ] of Object.entries( plants ) ) {

			let i = 0;
			for ( const [ , { life } ] of list ) for ( const [ x, y, z, turn, scale, tall, colour ] of life[ kind ] ) {

				if ( i >= MOST[ kind ] ) break;
				mesh.setMatrixAt( i, m.compose( p.set( x, y, z ), q.setFromEuler( turned.set( 0, turn, 0 ) ), s.set( scale, tall, scale ) ) );
				mesh.setColorAt( i ++, tint.set( colour ) );

			}

			mesh.count = i;
			mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true;

		}

	}

	let replant = false;
	// The floor round (east, north): a square or two of it a frame; `all`: the whole of it now.
	function floorRound( east, north, all = false ) {

		const cx = Math.floor( east / CHUNK ), cn = Math.floor( north / CHUNK );
		for ( const [ key, { mesh, x, n } ] of cells ) if ( Math.abs( x - cx ) > REACH || Math.abs( n - cn ) > REACH ) { cells.delete( key ); mesh.visible = false; spare.push( mesh ); replant = true; }
		wanted.length = 0;
		for ( let x = cx - REACH; x <= cx + REACH; x ++ ) for ( let n = cn - REACH; n <= cn + REACH; n ++ ) if ( ! cells.has( `${ x },${ n }` ) ) wanted.push( [ x, n, Math.hypot( ( x + 0.5 ) * CHUNK - east, ( n + 0.5 ) * CHUNK - north ) ] );
		wanted.sort( ( a, b ) => a[ 2 ] - b[ 2 ] );
		for ( const [ x, n ] of all ? wanted : wanted.slice( 0, 1 ) ) { cells.set( `${ x },${ n }`, { x, n, ...lay( x, n ) } ); replant = true; }
		if ( ! replant || wanted.length > 1 && ! all ) return;
		replant = false;
		for ( const one of cells.values() ) one.far = Math.hypot( ( one.x + 0.5 ) * CHUNK - east, ( one.n + 0.5 ) * CHUNK - north );
		plant( east, north );

	}

	// --- the water, the surface over it and the light through it ---
	const waters = { ...wet, sunWay: { value: new Vector3( 0.3, 0.9, 0.2 ) }, skyNow: { value: new Color( 1, 1, 1 ) }, see: { value: see } };
	const dome = new Mesh( new SphereGeometry( see * 1.12, 24, 16 ), new ShaderMaterial( {
		uniforms: waters, side: BackSide, depthWrite: false, depthTest: false,
		vertexShader: 'varying vec3 way;\nvoid main() {\n\tway = position;\n\tgl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );\n}',
		fragmentShader: `uniform vec3 uwWater;\nuniform vec3 sunWay;\nuniform float uwSun;\nvarying vec3 way;\nvoid main() {\n\tvec3 d = normalize( way );\n\tfloat sun = max( dot( d, sunWay ), 0.0 );\n\tvec3 c = uwWater * ( 1.0 + 0.9 * max( d.y, 0.0 ) + 0.8 * uwSun * pow( sun, 5.0 ) );\n\tgl_FragColor = vec4( c, 1.0 );\n\t${ FINISH }\n}`,
	} ) );
	dome.renderOrder = - 20;
	dome.frustumCulled = false;
	const surface = new Mesh( new PlaneGeometry( see * 2.3, see * 2.3 ).rotateX( Math.PI / 2 ), new ShaderMaterial( {
		uniforms: waters, side: DoubleSide, transparent: true, depthWrite: false,
		vertexShader: 'varying vec3 at;\nvoid main() {\n\tvec4 w = modelMatrix * vec4( position, 1.0 );\n\tat = w.xyz;\n\tgl_Position = projectionMatrix * viewMatrix * w;\n}',
		fragmentShader: `uniform sampler2D uwWeb;
uniform float uwTime;
uniform float uwSun;
uniform float see;
uniform vec3 uwWater;
uniform vec3 skyNow;
uniform vec3 sunWay;
varying vec3 at;
void main() {
	vec3 to = at - cameraPosition;
	float far = length( to );
	vec2 a = texture2D( uwWeb, at.xz / 11.0 + uwTime * vec2( 0.03, 0.012 ) ).rg, b = texture2D( uwWeb, at.zx / 4.3 - uwTime * vec2( 0.05, 0.03 ) ).rg, c = texture2D( uwWeb, at.xz / 37.0 + uwTime * 0.008 ).rg;
	vec2 slope = ( a + b * 0.6 + c * 1.2 - 1.4 ) * 0.62;
	vec3 n = normalize( vec3( slope.x, - 1.0, slope.y ) ), d = to / far;
	// The sky's all in one bright round overhead; past it the surface is a mirror of the deep.
	float up = - dot( n, d );
	float through = smoothstep( 0.6, 0.76, up );
	vec3 bent = normalize( d + n * -0.35 );
	float sun = pow( max( dot( bent, sunWay ), 0.0 ), 24.0 );
	vec3 seen = mix( uwWater * ( 1.25 + 0.5 * a.x ), skyNow * vec3( 0.62, 0.95, 0.92 ) + vec3( 1.0, 0.96, 0.8 ) * sun * uwSun * 2.4, through );
	float lost = smoothstep( see * 0.12, see, far );
	gl_FragColor = vec4( mix( seen, uwWater, lost ), 1.0 - smoothstep( see * 0.8, see * 1.05, far ) );
	${ FINISH }
}`,
	} ) );
	surface.renderOrder = 1;
	surface.frustumCulled = false;

	// Shafts of light, leaning as the sun does, always round the camera.
	const SHAFTS = small ? 9 : 20, WIDE = 74;
	const shafts = new InstancedMesh( new PlaneGeometry( 1, 1, 1, 6 ).translate( 0, - 0.5, 0 ), new ShaderMaterial( {
		uniforms: waters, transparent: true, depthWrite: false, blending: AdditiveBlending, side: DoubleSide,
		vertexShader: `uniform float uwTop;
uniform float uwTime;
uniform vec3 sunWay;
attribute vec3 seat;
varying vec2 vAt;
varying float vShow;
void main() {
	vec2 home = seat.xy * ${ WIDE.toFixed( 1 ) };
	vec2 off = mod( home - cameraPosition.xz + ${ ( WIDE / 2 ).toFixed( 1 ) }, ${ WIDE.toFixed( 1 ) } ) - ${ ( WIDE / 2 ).toFixed( 1 ) };
	float wide = 3.0 + 6.0 * seat.z, tall = 26.0 + 10.0 * seat.z;
	vec3 top = vec3( cameraPosition.x + off.x, uwTop, cameraPosition.z + off.y );
	vec3 lean = normalize( vec3( sunWay.x, max( sunWay.y, 0.55 ), sunWay.z ) );
	vec3 axis = top + lean * position.y * tall;
	vec3 across = normalize( cross( axis - cameraPosition, lean ) );
	gl_Position = projectionMatrix * viewMatrix * vec4( axis + across * position.x * wide * ( 1.0 - position.y * 0.7 ), 1.0 );
	vAt = vec2( position.x + 0.5, - position.y );
	float r = length( off );
	vShow = smoothstep( 4.0, 14.0, r ) * ( 1.0 - smoothstep( 24.0, ${ ( WIDE / 2 ).toFixed( 1 ) }, r ) ) * ( 0.45 + 0.55 * sin( uwTime * ( 0.25 + 0.3 * seat.z ) + seat.x * 40.0 ) );
}`,
		fragmentShader: `uniform sampler2D uwWeb;
uniform float uwTime;
uniform float uwSun;
uniform vec3 uwWater;
varying vec2 vAt;
varying float vShow;
void main() {
	float soft = sin( vAt.x * 3.14159 );
	float streak = 0.5 + texture2D( uwWeb, vec2( vAt.x * 0.22 + uwTime * 0.006, 0.3 ) ).r;
	float a = soft * soft * soft * streak * ( 1.0 - vAt.y ) * smoothstep( 0.0, 0.3, vAt.y ) * max( vShow, 0.0 );
	gl_FragColor = vec4( vec3( 0.55, 0.95, 0.85 ) * a * uwSun * 0.12, 1.0 );
	${ FINISH }
}`,
	} ), SHAFTS );
	const seats = new Float32Array( SHAFTS * 3 ), deal = dice( 5, 9 );
	for ( let i = 0; i < SHAFTS; i ++ ) { shafts.setMatrixAt( i, m.identity() ); seats.set( [ deal(), deal(), deal() ], i * 3 ); }
	shafts.geometry.setAttribute( 'seat', new InstancedBufferAttribute( seats, 3 ) );
	shafts.frustumCulled = false;
	shafts.renderOrder = 4;

	// Specks hanging in the water, and bubbles.
	const SPECKS = small ? 260 : 700, BUBBLES = small ? 90 : 220, BOX = 34;
	const dots = ( count, vertex, more = {} ) => {

		const g = new BufferGeometry();
		g.setAttribute( 'position', new BufferAttribute( new Float32Array( count * 3 ), 3 ).setUsage( DynamicDrawUsage ) );
		g.setAttribute( 'size', new BufferAttribute( new Float32Array( count ), 1 ).setUsage( DynamicDrawUsage ) );
		const points = new Points( g, new ShaderMaterial( { uniforms: { ...waters, tall: { value: 800 } }, transparent: true, depthWrite: false, blending: NormalBlending, ...more, vertexShader: vertex } ) );
		points.frustumCulled = false;
		points.renderOrder = 5;
		return points;

	};

	const specks = dots( SPECKS, `uniform float uwTime;\nuniform float tall;\nattribute float size;\nvarying float vShow;\nvoid main() {\n\tvec3 at = position + vec3( sin( uwTime * 0.21 + position.y ) * 0.6, - uwTime * 0.12 * size, cos( uwTime * 0.17 + position.x ) * 0.6 );\n\tvec3 off = mod( at - cameraPosition + ${ ( BOX / 2 ).toFixed( 1 ) }, ${ BOX.toFixed( 1 ) } ) - ${ ( BOX / 2 ).toFixed( 1 ) };\n\tvec4 v = viewMatrix * vec4( cameraPosition + off, 1.0 );\n\tgl_Position = projectionMatrix * v;\n\tgl_PointSize = clamp( size * 0.03 * tall / - v.z, 1.0, 9.0 );\n\tfloat r = length( off );\n\tvShow = smoothstep( 1.0, 3.0, r ) * ( 1.0 - smoothstep( 9.0, ${ ( BOX / 2 ).toFixed( 1 ) }, r ) );\n}`, {
		fragmentShader: `uniform vec3 uwWater;\nuniform float uwSun;\nvarying float vShow;\nvoid main() {\n\tfloat r = length( gl_PointCoord - 0.5 );\n\tgl_FragColor = vec4( uwWater * 1.6 + vec3( 0.25, 0.3, 0.27 ) * ( 0.25 + 0.75 * uwSun ), vShow * 0.5 * smoothstep( 0.5, 0.1, r ) );\n\t${ FINISH }\n}` } );
	for ( let i = 0; i < SPECKS; i ++ ) { specks.geometry.attributes.position.setXYZ( i, deal() * BOX, deal() * BOX, deal() * BOX ); specks.geometry.attributes.size.setX( i, 0.5 + deal() ); }
	const bubbles = dots( BUBBLES, 'uniform float tall;\nattribute float size;\nvoid main() {\n\tvec4 v = modelViewMatrix * vec4( position, 1.0 );\n\tgl_Position = projectionMatrix * v;\n\tgl_PointSize = min( size * tall / max( - v.z, 0.1 ), 90.0 );\n}', {
		fragmentShader: `uniform vec3 uwWater;\nuniform float uwSun;\nvoid main() {\n\tvec2 p = gl_PointCoord - 0.5;\n\tfloat r = length( p ) * 2.0;\n\tif ( r > 1.0 ) discard;\n\tfloat rim = smoothstep( 0.55, 0.95, r ) * ( 1.0 - smoothstep( 0.93, 1.0, r ) );\n\tfloat glint = smoothstep( 0.24, 0.1, length( p + vec2( 0.16, 0.2 ) ) );\n\tgl_FragColor = vec4( uwWater * 1.4 + vec3( 0.6, 0.75, 0.72 ) * ( 0.3 + 0.7 * uwSun ), 0.1 + 0.6 * rim + 0.75 * glint );\n\t${ FINISH }\n}` } );
	const blown = Array.from( { length: BUBBLES }, () => ( { left: 0, x: 0, y: - 999, z: 0, vx: 0, vy: 0, vz: 0, size: 0, seed: 0 } ) );
	let nextBubble = 0;

	group.add( dome, surface, shafts, specks, bubbles );

	const was = { on: false, far: 0, closing: new Vector2() }, sunny = new Color();
	return {
		group, bed, plants, see,
		floorRound,
		// A bubble at (x, y, z) of the scene, with a push.
		bubble( x, y, z, vx = 0, vy = 0, vz = 0, size = 0.06 + Math.random() * 0.1 ) {

			Object.assign( blown[ nextBubble ], { x, y, z, vx, vy, vz, size, left: 5, seed: Math.random() * 9 } );
			nextBubble = ( nextBubble + 1 ) % BUBBLES;

		},
		get on() { return was.on; },
		// Seen from above, only what's put in it (the sub): the sea hides the rest.
		above() { for ( const each of [ dome, surface, shafts, specks, bubbles ] ) each.visible = false; },
		// In or out of it (the camera, that is): the city's own sky and far view give way to the water.
		show( on ) {

			if ( on === was.on ) return;
			was.on = group.visible = on;
			for ( const each of [ dome, surface, shafts, specks, bubbles ] ) each.visible = true;
			if ( on ) {

				was.far = camera.far;
				was.closing.copy( closing );
				camera.far = see * 1.6;

			} else {

				camera.far = was.far;
				closing.copy( was.closing );
				sky.dome.visible = true;

			}

			camera.updateProjectionMatrix();

		},
		/**
		 * Each frame the camera's under, after the weather has set the air's fog. deep: how far down (m) the sub is;
		 * day: 0 at night to 1; toSun: toward the sun; tide: the sea's height; tall: the picture's height (px).
		 */
		update( dt, { deep, day, toSun, tide, tall, level = 0 } ) {

			const { x, z } = camera.position;
			floorRound( - x, z );
			const bright = 0.14 + 0.86 * day, down = clamp( deep / 42, 0, 1 );
			wet.uwWater.value.copy( GREEN ).lerp( BLUE, Math.sqrt( down ) ).multiplyScalar( bright * ( 1.05 - 0.55 * down ) );
			wet.uwTop.value = level + tide;
			wet.uwSun.value = day * clamp( toSun.y * 3, 0.15, 1 );
			waters.sunWay.value.copy( toSun );
			waters.skyNow.value.copy( sunny.set( 0xcfeef5 ) ).multiplyScalar( 0.06 + 1.05 * day );
			scene.fog.color.copy( wet.uwWater.value );
			scene.fog.near = 1;
			scene.fog.far = see;
			closing.set( 1, 1 );
			sky.dome.visible = false;
			dome.position.copy( camera.position ).y -= level;
			surface.position.set( x, tide, z );
			specks.material.uniforms.tall.value = bubbles.material.uniforms.tall.value = tall;
			const { position, size } = bubbles.geometry.attributes;
			for ( const [ i, b ] of blown.entries() ) {

				if ( b.left > 0 ) {

					b.left -= dt;
					const slow = Math.exp( - 2.2 * dt );
					b.vx *= slow; b.vz *= slow; b.vy += ( 1.6 + b.size * 6 - b.vy ) * ( 1 - slow );
					b.x += ( b.vx + Math.sin( b.left * 7 + b.seed ) * 0.25 ) * dt; b.y += b.vy * dt; b.z += ( b.vz + Math.cos( b.left * 6 + b.seed ) * 0.25 ) * dt;
					if ( b.y > tide - 0.1 ) b.left = 0;

				}

				position.setXYZ( i, b.x, b.left > 0 ? b.y : - 999, b.z );
				size.setX( i, b.left > 0 ? b.size * Math.min( 1, b.left * 2 ) : 0 );

			}

			position.needsUpdate = size.needsUpdate = true;

		},
		dispose() {

			this.show( false );
			group.removeFromParent();
			group.traverse( o => { o.geometry?.dispose(); for ( const each of [ o.material ].flat() ) each?.dispose(); o.dispose?.(); } );

		},
	};

}
