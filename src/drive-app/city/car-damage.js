import { Box3, BufferAttribute, BufferGeometry, Group, Matrix3, Matrix4, Mesh, Quaternion, Vector3, Vector4 } from 'three';

// What a crash does to the car itself in City Drive, till it's mended: dents and bare metal where it was hit,
// soot once it's burnt, and its own parts coming off it. Those parts are cut out of the ride's own model as
// it's first driven, so what flies off is what the car's then missing:
// - its wheels (each ride has them as parts of their own), the car down on that corner without one;
// - the doors and tailgate a model has as parts of its own (the pickup);
// - on any other car, its doors, hood, trunk lid and bumpers: boxes of its bodywork (panelsOf()), the dark
//   metal under them showing where they were.
// A lighter hit only knocks one loose: it flaps, or drags along the road in sparks, and comes off later.
//
// It's drawn by the ride's own materials (wear() adds to their shaders, before anything's drawn with them), so
// a dent's only numbers to change, and works on any model. Ride coordinates here: metres, x to its right,
// y up off the road, z to its tail, from where it stands.

const DENTS = 6, PANELS = 6;
const PARTS = /wheel|door|tailgate|hood|bonnet|trunk|bumper/i;
// How long (s) it takes to be put back together, and how long a loose part hangs on.
const MEND = 0.55, LOOSE = [ 3, 8 ];

/** A dent's depth and reach (m) from a hit at `into` m/s on a car `wide` m across. */
export function dentOf( into, wide ) {

	const hard = Math.min( 1, Math.max( 0, ( into - 4 ) / 26 ) ), size = Math.min( 1.2, wide / 1.8 );
	return { deep: size * ( 0.05 + 0.33 * hard ), reach: size * ( 0.5 + 0.75 * hard ) };

}

/**
 * How a car stands on what's left of its wheels: how far it's down (m) at the middle, and its pitch and roll
 * (rad, as three.js turns them about x and z). `wheels`: [ { x, z, drop } ], drop 0 for one that's there.
 */
export function stanceOf( wheels ) {

	if ( ! wheels.length ) return { down: 0, pitch: 0, roll: 0 };
	const mean = list => list.length ? list.reduce( ( sum, w ) => sum + w.drop, 0 ) / list.length : 0;
	const along = wheels.map( w => w.z ), across = wheels.map( w => w.x );
	const mid = ( Math.min( ...along ) + Math.max( ...along ) ) / 2, long = Math.max( ...along ) - Math.min( ...along ), wide = Math.max( ...across ) - Math.min( ...across );
	const front = mean( wheels.filter( w => w.z < mid ) ), rear = mean( wheels.filter( w => w.z >= mid ) );
	const left = mean( wheels.filter( w => w.x < 0 ) ), right = mean( wheels.filter( w => w.x >= 0 ) );
	return { down: mean( wheels ), pitch: long > 0.3 ? Math.atan( ( rear - front ) / long ) : 0, roll: wide > 0.3 ? Math.atan( ( left - right ) / wide ) : 0 };

}

/**
 * Where a car's panels are, of bodywork filling `box`, its wheels at `wheels` ( [ { x, z, radius } ] ):
 * [ { kind, centre, half, axis } ], axis the way it faces (0 sideways, 1 up, 2 along). None on two wheels.
 */
export function panelsOf( box, wheels ) {

	if ( wheels.length < 4 ) return [];
	const size = box.getSize( new Vector3() ), { min, max } = box, side = size.x / 2, mid = ( min.x + max.x ) / 2;
	const fore = Math.min( ...wheels.map( w => w.z ) ), aft = Math.max( ...wheels.map( w => w.z ) ), r = Math.max( ...wheels.map( w => w.radius ) );
	const at = ( kind, x0, x1, y0, y1, z0, z1, axis ) => ( { kind, axis, centre: new Vector3( ( x0 + x1 ) / 2, min.y + size.y * ( y0 + y1 ) / 2, ( z0 + z1 ) / 2 ), half: new Vector3( ( x1 - x0 ) / 2, size.y * ( y1 - y0 ) / 2, ( z1 - z0 ) / 2 ) } );
	const list = [], from = fore + r * 1.3, to = aft - r * 1.3, room = to - from;
	if ( room > 0.5 ) for ( const way of [ - 1, 1 ] ) {

		const near = mid + way * side * 0.55, far = mid + way * side * 1.1;
		list.push( at( 'door', Math.min( near, far ), Math.max( near, far ), 0.16, 0.62, from + room * 0.1, from + room * 0.68, 0 ) );

	}

	if ( fore + r - min.z > 0.4 ) list.push( at( 'hood', mid - side * 0.72, mid + side * 0.72, 0.4, 0.8, min.z + size.z * 0.05, fore + r * 1.15, 1 ) );
	if ( max.z - aft > 0.35 ) list.push( at( 'trunk', mid - side * 0.7, mid + side * 0.7, 0.45, 0.95, aft + r * 0.25, max.z - size.z * 0.03, 1 ) );
	list.push( at( 'bumper', min.x - 0.05, max.x + 0.05, 0.02, 0.4, min.z - 0.05, min.z + size.z * 0.065, 2 ), at( 'bumper', min.x - 0.05, max.x + 0.05, 0.02, 0.42, max.z - size.z * 0.055, max.z + 0.05, 2 ) );
	return list;

}

// --- what's added to the ride's shaders ------------------------------------------------------------------

const SHARED = /* glsl */`
uniform vec4 uDents[ ${ DENTS } ];
uniform vec4 uPush[ ${ DENTS } ];
uniform vec4 uWear;
varying vec3 vRide;
float wornHash( vec3 p ) { p = fract( p * 0.3183099 + 0.1 ); p *= 17.0; return fract( p.x * p.y * p.z * ( p.x + p.y + p.z ) ); }
float wornNoise( vec3 x ) {
	vec3 i = floor( x ), f = fract( x ); f = f * f * ( 3.0 - 2.0 * f );
	return mix( mix( mix( wornHash( i ), wornHash( i + vec3( 1, 0, 0 ) ), f.x ), mix( wornHash( i + vec3( 0, 1, 0 ) ), wornHash( i + vec3( 1, 1, 0 ) ), f.x ), f.y ),
		mix( mix( wornHash( i + vec3( 0, 0, 1 ) ), wornHash( i + vec3( 1, 0, 1 ) ), f.x ), mix( wornHash( i + vec3( 0, 1, 1 ) ), wornHash( i + vec3( 1, 1, 1 ) ), f.x ), f.y ), f.z );
}`;
const VERTEX = /* glsl */`
uniform mat4 uFrame;
uniform mat3 uBack;
`;
// (Pushed in round each hit, creased, and a little out to the sides, as metal goes.)
const PUSHED = /* glsl */`
vRide = ( uFrame * modelMatrix * vec4( transformed, 1.0 ) ).xyz;
if ( uWear.w > 0.0 ) {
	vec3 wornBy = vec3( 0.0 );
	for ( int i = 0; i < ${ DENTS }; i ++ ) {
		float near = 1.0 - min( 1.0, distance( vRide, uDents[ i ].xyz ) / max( 0.01, uDents[ i ].w ) );
		if ( near <= 0.0 || uPush[ i ].w <= 0.0 ) continue;
		near = near * near * ( 3.0 - 2.0 * near );
		float crease = wornNoise( vRide * 5.0 );
		wornBy += near * uPush[ i ].w * uWear.w * ( uPush[ i ].xyz * ( 0.55 + 0.8 * crease ) + vec3( 0.0, 0.5 * ( wornNoise( vRide * 7.0 + 9.0 ) - 0.6 ), 0.0 ) );
	}
	mvPosition.xyz += mat3( viewMatrix ) * ( uBack * wornBy );
	gl_Position = projectionMatrix * mvPosition;
}`;
const FRAGMENT = /* glsl */`
uniform vec4 uGone[ ${ PANELS } ];
uniform vec4 uHalf[ ${ PANELS } ];
uniform float uPart;
uniform float uGlass;
float wornDent = 0.0;
float wornGone = 0.0;
float wornBare = 0.0;
float wornEdge = 1.0;
bool wornIn( int i, vec3 face ) {
	vec3 off = abs( vRide - uGone[ i ].xyz ) - uHalf[ i ].xyz;
	if ( max( off.x, max( off.y, off.z ) ) > 0.0 ) return false;
	// (How far in from its edge, across the way it faces.)
	wornEdge = uHalf[ i ].w > 1.5 ? - off.y : uHalf[ i ].w > 0.5 ? - max( off.x, off.z ) : - max( off.y, off.z );
	return uHalf[ i ].w > 1.5 || ( uHalf[ i ].w > 0.5 ? abs( face.y ) > 0.5 : abs( face.x ) > 0.5 );
}`;
// uWear: how scraped it is, how burnt, a seed, and how much of its dents show (none: whole, and none of this runs).
const WORN = /* glsl */`
if ( uWear.w > 0.0 || uPart >= 0.0 ) {
	vec3 wornFace = normalize( cross( dFdx( vRide ), dFdy( vRide ) ) );
	for ( int i = 0; i < ${ PANELS }; i ++ ) {
		if ( uPart >= 0.0 ? float( i ) != uPart : uGone[ i ].w < 0.5 ) continue;
		if ( wornIn( i, wornFace ) ) wornGone = 1.0;
	}
	if ( uPart >= 0.0 ) { if ( wornGone < 0.5 && uPart < 90.0 ) discard; wornGone = 0.0; }
	else if ( wornGone > 0.5 && uGlass > 0.5 ) discard;
	for ( int i = 0; i < ${ DENTS }; i ++ ) wornDent = max( wornDent, smoothstep( 0.0, 0.7, 1.0 - distance( vRide, uDents[ i ].xyz ) / max( 0.01, uDents[ i ].w * 1.1 ) ) * step( 0.001, uPush[ i ].w ) * min( 1.0, 0.45 + uPush[ i ].w * 3.0 ) );
	wornDent *= min( 1.0, uWear.w );
}`;
const COLOURED = /* glsl */`
if ( uWear.w > 0.0 ) {
	// Long scratches, and paint knocked off in patches, most where it was hit.
	float streak = wornNoise( vec3( vRide.x * 3.0, vRide.y * 75.0, vRide.z * 3.0 ) + uWear.z ), patchy = wornNoise( vRide * 4.5 + uWear.z );
	float much = max( wornDent * 0.95, uWear.x * 0.4 ) * uWear.w;
	wornBare = smoothstep( 0.86 - 0.5 * much, 0.94 - 0.5 * much, streak * 0.55 + patchy * 0.5 ) * step( 0.02, much );
	if ( uGlass > 0.5 ) {
		// Crazed glass.
		vec3 cell = vRide * 9.0 + 2.5 * wornNoise( vRide * 5.0 );
		float crack = 1.0 - smoothstep( 0.0, 0.09, min( abs( fract( cell.x + cell.y * 0.6 ) - 0.5 ), abs( fract( cell.z - cell.y * 0.8 ) - 0.5 ) ) );
		float broken = smoothstep( 0.25, 0.6, max( wornDent, uWear.x * 0.9 ) );
		diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.75, 0.8, 0.82 ), crack * broken * 0.8 );
		diffuseColor.a = mix( diffuseColor.a, 0.95, crack * broken * 0.7 );
		wornBare = 0.0;
	} else {
		diffuseColor.rgb = mix( diffuseColor.rgb, mix( vec3( 0.035, 0.033, 0.031 ), vec3( 0.34, 0.34, 0.35 ), smoothstep( 0.35, 0.6, patchy ) ), wornBare * 0.75 );
		// (Dirt and shadow down in the creases.)
		diffuseColor.rgb *= 1.0 - 0.5 * wornDent * smoothstep( 0.35, 0.75, wornNoise( vRide * 7.0 ) );
	}
	if ( wornGone > 0.5 ) {
		// What was under the panel: dark and deep, with lumps of works and a brace or two in it, and a torn bright edge.
		float lump = smoothstep( 0.52, 0.72, wornNoise( vRide * vec3( 6.0, 7.0, 6.0 ) + 3.0 ) ), brace = smoothstep( 0.05, 0.03, abs( fract( vRide.z * 0.9 + vRide.x * 0.7 + vRide.y * 0.8 ) - 0.5 ) );
		diffuseColor.rgb = vec3( 0.008 ) + ( vec3( 0.05, 0.048, 0.046 ) * lump + vec3( 0.07 ) * brace ) * smoothstep( 0.02, 0.16, wornEdge );
		diffuseColor.rgb = mix( vec3( 0.3 ), diffuseColor.rgb, smoothstep( 0.008, 0.02, wornEdge + 0.012 * wornNoise( vRide * 30.0 ) ) );
	}
	float soot = clamp( uWear.y * 1.3 - 0.75 + wornNoise( vRide * 2.2 + 4.0 ) * 0.9 + 0.35 * wornNoise( vRide * 11.0 ), 0.0, 1.0 ) * min( 1.0, uWear.y * 4.0 );
	// (Burnt black, with ash and rust through it.)
	diffuseColor.rgb = mix( diffuseColor.rgb, mix( vec3( 0.014, 0.012, 0.011 ), vec3( 0.13, 0.085, 0.06 ), smoothstep( 0.5, 0.85, wornNoise( vRide * 5.0 + 20.0 ) ) ), soot * 0.92 );
	wornBare = max( max( wornBare * 0.6, wornGone ), soot );
}`;
const ROUGH = 'roughnessFactor = mix( roughnessFactor, 0.72, max( wornBare, wornDent * 0.4 ) );';
const METAL = 'metalnessFactor = mix( metalnessFactor, 0.25, wornBare );';
const COATED = `#ifdef USE_CLEARCOAT
	material.clearcoat *= 1.0 - max( wornBare, wornDent * 0.5 );
#endif`;
// Crumpled: the light catches it in facets, whatever corners the model has to bend.
const BENT = /* glsl */`
if ( wornDent > 0.01 && uGlass < 0.5 ) {
	vec3 flat3 = normalize( cross( dFdx( vViewPosition ), dFdy( vViewPosition ) ) );
	vec3 crumple = vec3( wornNoise( vRide * 6.0 ), wornNoise( vRide * 6.0 + 31.0 ), wornNoise( vRide * 6.0 + 67.0 ) ) - 0.5;
	normal = normalize( mix( normal, flat3, wornDent * 0.45 ) + crumple * wornDent * 1.5 );
}`;

const numbers = () => ( {
	uFrame: { value: new Matrix4() }, uBack: { value: new Matrix3() },
	uDents: { value: Array.from( { length: DENTS }, () => new Vector4( 0, 0, 0, 0.01 ) ) }, uPush: { value: Array.from( { length: DENTS }, () => new Vector4() ) },
	uGone: { value: Array.from( { length: PANELS }, () => new Vector4() ) }, uHalf: { value: Array.from( { length: PANELS }, () => new Vector4() ) },
	uWear: { value: new Vector4() }, uPart: { value: - 1 },
} );

// A material's shader with the above in it, going by `uniforms`. Returns it.
function adding( material, uniforms, before, key ) {

	const glass = { value: material.transparent && material.opacity < 0.95 ? 1 : 0 };
	material.onBeforeCompile = function ( shader, renderer ) {

		before?.call( this, shader, renderer );
		Object.assign( shader.uniforms, uniforms, { uGlass: glass } );
		const after = ( code, chunk, more ) => code.replace( `#include <${ chunk }>`, `#include <${ chunk }>\n${ more }` );
		shader.vertexShader = after( after( shader.vertexShader, 'common', SHARED + VERTEX ), 'project_vertex', PUSHED );
		let code = after( shader.fragmentShader, 'common', SHARED + FRAGMENT );
		for ( const [ chunk, more ] of [ [ 'clipping_planes_fragment', WORN ], [ 'color_fragment', COLOURED ], [ 'roughnessmap_fragment', ROUGH ], [ 'metalnessmap_fragment', METAL ], [ 'normal_fragment_maps', BENT ], [ 'lights_physical_fragment', COATED ], [ 'emissivemap_fragment', 'totalEmissiveRadiance *= 1.0 - wornBare;' ] ] ) code = after( code, chunk, more );
		shader.fragmentShader = code;

	};
	material.customProgramCacheKey = () => `${ key }|worn`;
	return material;

}

/**
 * @param small a phone
 * @param ready ( object ) => makes the shaders an object needs, ahead of time
 */
export function createCarDamage( { small = false, ready = () => {} } = {} ) {

	const u = numbers(), base = new WeakMap();
	const _m = new Matrix4(), _n = new Matrix3(), _v = new Vector3(), _w = new Vector3(), _q = new Quaternion(), _q2 = new Quaternion(), _up = new Vector3( 0, 1, 0 );
	// The ride as it is: its content (what leans on a lost wheel), what its bodywork's in, and its parts.
	let car = null;
	const state = {
		get ready() { return !! car?.warmed; },
		get lost() { return car ? car.parts.filter( p => p.off ).map( p => p.kind ) : []; },
		get loose() { return car ? car.parts.filter( p => p.hung ).map( p => p.kind ) : []; },
		get parts() { return car ? car.parts.map( p => p.kind ) : []; },
		get wheels() { return car ? car.parts.filter( p => p.wheel && p.off ).length : 0; },
		get dents() { return u.uPush.value.filter( p => p.w > 0 ).length; },
		get shown() { return u.uWear.value.w; }, get mending() { return mending > 0; }, get burnt() { return u.uWear.value.y; },
	};
	const between = ( a, b ) => a + Math.random() * ( b - a );

	// --- a ride's parts ------------------------------------------------------------------------------------

	const inside = ( o, test ) => { for ( ; o && o !== car?.pivot; o = o.parent ) if ( test( o ) ) return true; return false; };
	// A corner of a mesh, where it is in the ride (its bones and all).
	const corner = ( mesh, i, to, target ) => mesh.getVertexPosition( i, target ).applyMatrix4( to );
	const toRide = mesh => new Matrix4().multiplyMatrices( car.toRide, mesh.matrixWorld );
	// The bone a corner goes with most.
	function boneOf( mesh, i ) {

		const { skinIndex, skinWeight } = mesh.geometry.attributes;
		let best = 0;
		for ( let k = 1; k < 4; k ++ ) if ( skinWeight.getComponent( i, k ) > skinWeight.getComponent( i, best ) ) best = k;
		return skinIndex.getComponent( i, best );

	}

	// The triangles of `meshes` that `wanted( mesh, a, b, c, corners )`, cut out as shapes of their own about
	// `centre`, seen from both sides: [ { geometry, source } ].
	function cut( meshes, wanted, centre ) {

		const out = [], p = [ new Vector3(), new Vector3(), new Vector3() ];
		for ( const mesh of meshes ) {

			const { geometry } = mesh, { index, attributes } = geometry, to = toRide( mesh ), turn = new Matrix3().getNormalMatrix( to ), used = new Map(), corners = [];
			for ( let t = 0, many = ( index ?? attributes.position ).count; t + 2 < many; t += 3 ) {

				const at = [ t, t + 1, t + 2 ].map( i => index ? index.getX( i ) : i );
				for ( let k = 0; k < 3; k ++ ) corner( mesh, at[ k ], to, p[ k ] );
				if ( ! wanted( mesh, at, p ) ) continue;
				for ( const i of at ) { if ( ! used.has( i ) ) used.set( i, used.size ); corners.push( used.get( i ) ); }

			}

			if ( ! corners.length ) continue;
			const made = new BufferGeometry(), many = used.size;
			for ( const name of [ 'position', 'normal', 'uv', 'uv1', 'uv2', 'color', 'tangent' ] ) {

				const from = attributes[ name ];
				if ( ! from ) continue;
				const size = from.itemSize, list = new Float32Array( many * 2 * size );
				for ( const [ i, own ] of used ) {

					if ( name === 'position' ) { corner( mesh, i, to, _v ).sub( centre ); for ( const k of [ own, own + many ] ) _v.toArray( list, k * 3 ); } else if ( name === 'normal' ) {

						_v.fromBufferAttribute( from, i );
						if ( mesh.isSkinnedMesh ) _v.transformDirection( _m.multiplyMatrices( mesh.skeleton.bones[ boneOf( mesh, i ) ].matrixWorld, mesh.skeleton.boneInverses[ boneOf( mesh, i ) ] ).premultiply( mesh.bindMatrixInverse ) );
						_v.applyMatrix3( turn ).normalize().toArray( list, own * 3 );
						_v.negate().toArray( list, ( own + many ) * 3 );

					} else for ( let k = 0; k < size; k ++ ) list[ own * size + k ] = list[ ( own + many ) * size + k ] = from.getComponent( i, k );

				}

				made.setAttribute( name, new BufferAttribute( list, size ) );

			}

			const both = [ ...corners ];
			for ( let i = 0; i < corners.length; i += 3 ) both.push( corners[ i ] + many, corners[ i + 2 ] + many, corners[ i + 1 ] + many );
			made.setIndex( both );
			out.push( { geometry: made, source: mesh } );

		}

		return out;

	}

	function wheelsOf( content ) {

		const { parts } = content.userData, list = [];
		content.traverse( o => { if ( o.userData.wheel && / hub$/.test( o.name ) ) list.push( o ); } );
		if ( ! list.length ) for ( const one of parts?.spinners ?? [] ) if ( one.spinner?.isObject3D ) list.push( one.spinner );
		return list;

	}

	// A new ride, or the same one started again: what it's made of. To be asked before its materials are copied
	// (ride-shine.js), which then asks worn() of each of its meshes, and hands wear() their copies.
	function take( pivot ) {

		reset();
		for ( const part of car?.parts ?? [] ) for ( const { geometry } of part.shapes ?? [] ) geometry.dispose();
		car = null;
		const content = pivot.children[ 0 ];
		if ( ! content ) return;
		pivot.updateMatrixWorld( true );
		let body = null;
		content.traverse( o => { if ( ! body && o.userData.leans ) body = o; } );
		body ??= content;
		const scale = pivot.scale.x, metres = new Matrix4().makeScale( scale, scale, scale );
		car = { pivot, content, body, scale, parts: [], meshes: [], warmed: false, rest: { position: content.position.clone(), quaternion: content.quaternion.clone() } };
		// (From the world to the ride, now; and from its bodywork's own frame to it, for good.)
		car.toRide = metres.multiply( new Matrix4().copy( pivot.matrixWorld ).invert() );
		car.fromBody = new Matrix4().multiplyMatrices( car.toRide, body.matrixWorld );
		const hubs = wheelsOf( content );
		content.traverse( o => {

			if ( ! o.isMesh || ! o.geometry?.attributes.position || ! o.visible ) return;
			if ( inside( o, n => hubs.includes( n ) || n.userData.figure || n.userData.dress || n.userData.hideInCab ) ) return;
			if ( [ o.material ].flat().some( m => ! m || m.blending !== 1 || m.isShaderMaterial ) ) return;
			car.meshes.push( o );

		} );
		car.worn = new Set( car.meshes );
		const box = car.box = new Box3(), skins = car.meshes.filter( m => m.isSkinnedMesh ), bones = new Map();
		for ( const mesh of car.meshes ) {

			const to = toRide( mesh );
			for ( let i = 0, { count } = mesh.geometry.attributes.position; i < count; i ++ ) {

				corner( mesh, i, to, _v );
				const bone = mesh.isSkinnedMesh ? mesh.skeleton.bones[ boneOf( mesh, i ) ] : null;
				if ( ! bone || ! PARTS.test( bone.name ) ) { box.expandByPoint( _v ); continue; }
				if ( ! bones.has( bone ) ) bones.set( bone, new Box3() );
				bones.get( bone ).expandByPoint( _v );

			}

		}

		if ( box.isEmpty() ) { car = null; return; }
		for ( const hub of hubs ) {

			const own = new Box3().setFromObject( hub ).applyMatrix4( car.toRide );
			if ( own.isEmpty() ) continue;
			const size = own.getSize( new Vector3() );
			car.parts.push( { kind: 'wheel', wheel: true, hub, centre: own.getCenter( new Vector3() ), radius: Math.max( size.y, size.z ) / 2, half: size.x / 2 } );

		}

		for ( const [ bone, own ] of bones ) {

			const centre = own.getCenter( new Vector3() ), size = own.getSize( new Vector3() ), kind = /wheel/i.test( bone.name ) ? 'wheel' : /door/i.test( bone.name ) ? 'door' : 'trunk';
			const shapes = cut( skins, ( mesh, at ) => mesh.skeleton.bones[ boneOf( mesh, at[ 0 ] ) ] === bone, centre );
			if ( ! shapes.length ) continue;
			car.parts.push( { kind, wheel: kind === 'wheel', bone, shapes, centre, size, radius: Math.max( size.y, size.z ) / 2, half: kind === 'trunk' ? size.z / 2 : size.x / 2, axis: kind === 'trunk' ? 2 : 0 } );

		}

		const wheels = car.parts.filter( p => p.wheel ), have = new Set( car.parts.map( p => p.kind ) );
		for ( const panel of panelsOf( box, wheels.map( ( { centre: { x, z }, radius } ) => ( { x, z, radius } ) ) ) ) {

			if ( have.has( panel.kind ) ) continue;
			const { centre, half, axis } = panel, lo = centre.clone().sub( half ), hi = centre.clone().add( half ), own = new Box3( lo, hi ), part = new Box3();
			let area = 0;
			const shapes = cut( car.meshes, ( mesh, at, [ a, b, c ] ) => {

				if ( ! own.intersectsBox( part.setFromPoints( [ a, b, c ] ) ) ) return false;
				_v.subVectors( b, a ).cross( _w.subVectors( c, a ) );
				const big = _v.length();
				if ( axis < 2 && Math.abs( _v.getComponent( axis ) ) < big * 0.5 ) return false;
				area += Math.min( big / 2, half.x * half.y * 4 );
				return true;

			}, centre );
			// (Next to nothing there: a pickup's bed, an open-wheeler's side.)
			if ( area < 0.12 ) { for ( const { geometry } of shapes ) geometry.dispose(); continue; }
			const i = car.parts.filter( p => p.slot !== undefined ).length;
			if ( i >= PANELS ) break;
			car.parts.push( { ...panel, slot: i, shapes, size: half.clone().multiplyScalar( 2 ), radius: 0, half: 0.06 } );
			u.uGone.value[ i ].set( ...centre, 0 );
			u.uHalf.value[ i ].set( ...half, axis );

		}

		place();

	}

	// Once its surroundings are set (ride-shine.js's update), its parts' own materials, and their shaders.
	function warm() {

		if ( car.warmed || car.meshes.some( m => [ m.material ].flat().some( one => one.isMeshStandardMaterial && base.has( one ) && ! one.envMap ) ) ) return;
		car.warmed = true;
		const all = new Group();
		for ( const part of car.parts ) {

			if ( ! part.shapes ) continue;
			part.own = numbers();
			part.own.uGone = u.uGone;
			part.own.uHalf = u.uHalf;
			part.own.uPart.value = part.slot ?? 99;
			part.group = new Group();
			part.group.name = `off-${ part.kind }`;
			const copies = new Map();
			for ( const { geometry, source } of part.shapes ) {

				const copy = one => {

					if ( copies.has( one ) ) return copies.get( one );
					const from = base.get( one ), made = one.clone();
					if ( from ) adding( made, part.own, from.before, from.key );
					made.userData.from = one;
					copies.set( one, made );
					return made;

				};
				// (Cut by corners, not by what's drawn with what: a mesh of several materials keeps its first.)
				const mesh = new Mesh( geometry, copy( [ source.material ].flat()[ 0 ] ) );
				mesh.castShadow = source.castShadow;
				mesh.receiveShadow = source.receiveShadow;
				part.group.add( mesh );

			}

			part.materials = [ ...copies.values() ];
			all.add( part.group );

		}

		Promise.resolve( ready( all ) ).catch( () => {} ).then( () => { for ( const o of [ ...all.children ] ) if ( o.parent === all ) all.remove( o ); } );

	}

	// --- off, and back on ----------------------------------------------------------------------------------

	const _place = new Matrix4();
	// Where the ride's drawn just now: for its shaders, and to find a spot of it in the world.
	function place() {

		if ( ! car ) return;
		car.body.updateWorldMatrix( true, false );
		u.uFrame.value.multiplyMatrices( car.fromBody, _m.copy( car.body.matrixWorld ).invert() );
		_place.copy( u.uFrame.value ).invert();
		u.uBack.value.setFromMatrix4( _place );

	}

	const hide = part => { if ( part.hub ) part.hub.visible = false; else if ( part.bone ) part.bone.scale.setScalar( 1e-4 ); else u.uGone.value[ part.slot ].w = 1; };
	function show( part, size = 1 ) {

		if ( part.hub ) { part.hub.visible = true; part.hub.scale.setScalar( size ); } else if ( part.bone ) part.bone.scale.setScalar( size ); else if ( size >= 0.5 ) u.uGone.value[ part.slot ].w = 0;

	}

	// A part as a thing of its own, where it was on the car (in the world), bent as it was.
	function free( part ) {

		let object;
		if ( part.hub ) {

			part.hub.updateWorldMatrix( true, true );
			object = part.hub.clone( true );
			object.traverse( o => { o.userData = {}; } );
			part.hub.matrixWorld.decompose( object.position, object.quaternion, object.scale );

		} else {

			object = part.group;
			if ( part.hung ) { object.updateWorldMatrix( true, false ); object.matrixWorld.decompose( object.position, object.quaternion, object.scale ); } else _m.multiplyMatrices( _place, _n4.makeTranslation( part.centre ) ).decompose( object.position, object.quaternion, object.scale );
			object.removeFromParent();
			for ( let i = 0; i < DENTS; i ++ ) { part.own.uDents.value[ i ].copy( u.uDents.value[ i ] ); part.own.uPush.value[ i ].copy( u.uPush.value[ i ] ); }
			part.own.uWear.value.copy( u.uWear.value );

		}

		hide( part );
		part.off = true;
		part.hung = null;
		return object;

	}

	const _n4 = new Matrix4();
	// A part that's off but still about: its shader's told where it is, and keeps the ride's surroundings.
	function follow( part, object ) {

		if ( ! part.own ) return;
		object.updateWorldMatrix( true, false );
		part.own.uFrame.value.makeTranslation( part.centre ).multiply( _m.copy( object.matrixWorld ).invert() );
		part.own.uBack.value.setFromMatrix4( object.matrixWorld );
		for ( const made of part.materials ) {

			const { from } = made.userData;
			if ( from?.envMap ) { made.envMap = from.envMap; made.envMapIntensity = from.envMapIntensity; }

		}

	}

	// The parts still on it, the likeliest to go from a hit at `at` (ride coordinates) first.
	const nearest = at => car.parts.filter( p => ! p.off && ( p.hub || p.group ) ).map( part => ( { part, far: part.centre.distanceTo( at ) * ( part.hung ? 0.6 : part.wheel ? 1.25 : 1 ) * between( 0.75, 1.3 ) } ) ).sort( ( a, b ) => a.far - b.far ).map( ( { part } ) => part );

	/**
	 * Parts off it, near `at` (the scene's): up to `many`, `wheels` of them wheels at most.
	 * [ { object, kind, half, radius, flat, axle, out, part } ]: object where it was, flat the way through it (its own),
	 * out the way off the car (the scene's).
	 */
	function tear( at, many, wheels ) {

		if ( ! car || many <= 0 ) return [];
		// (A motorbike keeps its wheels but in a wreck, and then one of them.)
		if ( car.parts.filter( p => p.wheel ).length < 4 ) wheels = wheels > 2 ? 1 : 0;
		place();
		_w.copy( at ).applyMatrix4( u.uFrame.value );
		const list = [];
		let round = 0;
		// (If a wheel's to go, and not all it loses is that, one does.)
		const order = nearest( _w.clone() ), first = order.findIndex( p => p.wheel );
		if ( wheels > 0 && many > 1 && first >= many ) order.splice( many - 1, 0, ...order.splice( first, 1 ) );
		for ( const part of order ) {

			if ( list.length >= many ) break;
			if ( part.wheel && round >= wheels ) continue;
			if ( part.wheel ) round ++;
			const object = free( part ), middle = car.box.getCenter( new Vector3() );
			const out = part.wheel || part.axis === 0 ? _v.set( Math.sign( part.centre.x - middle.x ) || 1, 0, 0 ) : part.axis === 1 ? _v.set( 0, 1, 0.2 ) : _v.set( 0, 0, Math.sign( part.centre.z - middle.z ) );
			list.push( { object, kind: part.kind, half: part.half, radius: part.wheel ? part.radius : 0, flat: new Vector3( part.wheel || part.axis === 0 ? 1 : 0, part.axis === 1 && ! part.wheel ? 1 : 0, part.axis === 2 ? 1 : 0 ), out: out.clone().applyMatrix3( u.uBack.value ).normalize(), part } );

		}

		want();
		return list;

	}

	// The nearest panel knocked loose (one of `kind`, if there is one): still on by its hinge. True if there was one.
	function loosen( at, kind = null ) {

		if ( ! car ) return false;
		place();
		const list = nearest( _w.copy( at ).applyMatrix4( u.uFrame.value ).clone() ).filter( p => ! p.wheel && ! p.hung ), part = list.find( p => p.kind === kind ) ?? list[ 0 ];
		if ( ! part || part.centre.distanceTo( _w ) > car.box.getSize( _v ).z * 0.75 ) return false;
		const object = free( part ), { size } = part, side = Math.sign( part.centre.x ) || 1;
		part.off = false;
		// Hinged: a door at its front, a hood at its back, a trunk lid at its front, a bumper by one end, a tailgate along its foot.
		const gate = part.kind === 'trunk' && part.axis === 2, end = Math.random() < 0.5 ? - 1 : 1;
		const [ hinge, axis ] = part.kind === 'door' ? [ [ 0, 0, - size.z / 2 ], [ 0, side, 0 ] ] : part.kind === 'hood' ? [ [ 0, 0, size.z / 2 ], [ 1, 0, 0 ] ] : gate ? [ [ 0, - size.y / 2, 0 ], [ 1, 0, 0 ] ] : part.kind === 'trunk' ? [ [ 0, 0, - size.z / 2 ], [ - 1, 0, 0 ] ] : [ [ end * size.x / 2, 0, 0 ], [ 0, 0, end ] ];
		part.hung = { hinge: new Vector3( ...hinge ), axis: new Vector3( ...axis ), open: 0, speed: 3, left: between( ...LOOSE ), end };
		car.body.add( object );
		swing( part, 0, 0 );
		return true;

	}

	// A loose part flapping as it goes along at `speed` m/s.
	function swing( part, dt, speed ) {

		const { hung, group } = part, fast = Math.min( 1, Math.abs( speed ) / 22 );
		// How far (rad) it hangs open: a hood's blown up, a door's blown shut, a bumper hangs to the road.
		const want = part.kind === 'hood' ? 0.25 + fast * 0.85 : part.kind === 'door' ? 0.95 - fast * 0.6 : part.kind === 'bumper' ? Math.asin( Math.min( 0.9, Math.max( 0, part.centre.y - 0.1 ) / part.size.x ) ) : part.axis === 2 ? 1.5 : 0.5 + fast * 0.3;
		hung.speed += ( ( want - hung.open ) * 60 - hung.speed * 5 + ( Math.random() - 0.5 ) * 130 * fast ) * dt;
		hung.open = Math.max( 0, Math.min( 2, hung.open + hung.speed * dt ) );
		_q.setFromAxisAngle( hung.axis, hung.open );
		_v.copy( hung.hinge ).applyQuaternion( _q ).negate().add( hung.hinge ).add( part.centre );
		_m.copy( car.fromBody ).invert().multiply( _n4.compose( _v, _q, _w.setScalar( 1 ) ) ).decompose( group.position, group.quaternion, group.scale );
		follow( part, group );

	}

	// --- how it's hurt ---------------------------------------------------------------------------------------

	const stand = { down: 0, pitch: 0, roll: 0, want: { down: 0, pitch: 0, roll: 0 }, far: 0 };
	// (A car's down on its hub; on two wheels, most of the way.)
	function want() { stand.want = stanceOf( car.parts.filter( p => p.wheel ).map( p => ( { x: p.centre.x, z: p.centre.z, drop: p.off ? p.radius * 0.62 : 0 } ) ) ); }

	// A dent where it's hit, at `at` (the scene's), pushed along `way` ( the scene's, a unit ) at `into` m/s.
	function dent( at, way, into ) {

		if ( ! car ) return;
		place();
		const { deep, reach } = dentOf( into, car.box.max.x - car.box.min.x );
		const spot = at.clone().applyMatrix4( u.uFrame.value ), push = way.clone().applyMatrix3( _n.setFromMatrix4( u.uFrame.value ) ).normalize();
		// (On its bodywork: a wall's met a little off it, and a bumper's height up.)
		car.box.clampPoint( spot, spot );
		const dents = u.uDents.value, pushes = u.uPush.value;
		let i = dents.findIndex( ( d, k ) => pushes[ k ].w > 0 && _v.set( d.x, d.y, d.z ).distanceTo( spot ) < reach * 0.5 );
		if ( i < 0 ) i = pushes.reduce( ( best, p, k ) => p.w < pushes[ best ].w ? k : best, 0 );
		else push.multiplyScalar( 2 ).add( _v.copy( pushes[ i ] ) ).normalize();
		const most = Math.min( 0.55, ( car.box.max.x - car.box.min.x ) * 0.24 );
		dents[ i ].set( ...spot, Math.max( reach, pushes[ i ].w > 0 ? dents[ i ].w : 0 ) );
		pushes[ i ].set( ...push, Math.min( most, deep + pushes[ i ].w * 0.5 ) );
		u.uWear.value.w = Math.max( 0.35, u.uWear.value.w );
		mending = 0;

	}

	let mending = 0, burning = 0;
	// Put back together, in a moment.
	function mend() {

		if ( ! car || mending > 0 || ! ( u.uWear.value.w > 0 || car.parts.some( p => p.off || p.hung ) ) ) return false;
		mending = MEND;
		burning = 0;
		for ( const part of car.parts ) if ( part.hung ) { part.hung = null; part.group.removeFromParent(); part.off = true; }
		Object.assign( stand.want, { down: 0, pitch: 0, roll: 0 } );
		return true;

	}

	// As it came, at once.
	function reset() {

		mending = burning = 0;
		for ( const p of u.uPush.value ) p.w = 0;
		u.uWear.value.set( 0, 0, Math.random() * 20, 0 );
		Object.assign( stand, { down: 0, pitch: 0, roll: 0, want: { down: 0, pitch: 0, roll: 0 } } );
		if ( ! car ) { for ( const g of u.uGone.value ) g.w = 0; return; }
		for ( const part of car.parts ) {

			if ( part.off || part.hung ) show( part );
			if ( part.hung ) part.group.removeFromParent();
			part.off = false;
			part.hung = null;

		}

		car.content.position.copy( car.rest.position );
		car.content.quaternion.copy( car.rest.quaternion );

	}

	// Whole for a moment, to be measured: returns what puts it back as it is.
	function whole() {

		if ( ! car ) return () => {};
		const { content, rest } = car, hung = car.parts.filter( p => p.hung ).map( p => [ p.group, p.group.parent ] ), at = content.position.clone(), turned = content.quaternion.clone();
		for ( const [ group ] of hung ) group.removeFromParent();
		for ( const part of car.parts ) if ( part.off && part.bone ) part.bone.scale.setScalar( 1 );
		content.position.copy( rest.position );
		content.quaternion.copy( rest.quaternion );
		return () => {

			for ( const [ group, parent ] of hung ) parent.add( group );
			for ( const part of car.parts ) if ( part.off ) hide( part );
			content.position.copy( at );
			content.quaternion.copy( turned );

		};

	}

	return {
		state, whole, take, dent, tear, loosen, mend, reset, follow,
		// For ride-shine.js: whether a mesh takes damage, and its copied material made to.
		worn: mesh => !! car?.worn.has( mesh ),
		wear( material ) {

			if ( base.has( material ) ) return;
			const from = { before: material.onBeforeCompile, key: material.customProgramCacheKey() };
			base.set( material, from );
			adding( material, u, from.before, from.key );

		},
		burn( much ) { burning = Math.max( burning, much ); },
		// Where its bare hubs and dragging bumpers touch the road (the scene's): each into `found`.
		grinding( found ) {

			found.length = 0;
			if ( ! car ) return found;
			for ( const part of car.parts ) {

				if ( part.wheel && part.off ) found.push( new Vector3( part.centre.x, 0.04, part.centre.z ).applyMatrix4( _place ) );
				else if ( part.hung && part.kind === 'bumper' ) found.push( new Vector3( - part.hung.end * part.size.x * 0.45, 0.04, part.centre.z ).applyMatrix4( _place ) );

			}

			return found;

		},
		/**
		 * Each frame, before it's drawn. hurt: how hurt it is, 0 to 1. Returns the parts that have worked themselves off.
		 */
		update( dt, { hurt = 0, speed = 0, grounded = true } = {} ) {

			if ( ! car ) return [];
			const wear = u.uWear.value, off = [];
			warm();
			if ( mending > 0 ) {

				mending = Math.max( 0, mending - dt );
				const t = 1 - mending / MEND, size = t < 0.35 ? 0 : 1 + 0.35 * Math.sin( Math.min( 1, ( t - 0.35 ) / 0.65 ) * Math.PI ) * ( 1 - t );
				wear.w = Math.min( wear.w, 1 - t );
				wear.y *= Math.max( 0, 1 - dt * 9 );
				for ( const part of car.parts ) if ( part.off && size > 0 ) show( part, size );
				if ( mending === 0 ) reset();

			} else if ( hurt > 0.01 || wear.w > 0 ) {

				wear.x += ( hurt - wear.x ) * Math.min( 1, dt * 6 );
				wear.y += ( Math.max( burning, 0 ) - wear.y ) * Math.min( 1, dt * 2.5 );
				wear.w = Math.min( 1, wear.w + dt * 9 );

			}

			for ( const part of car.parts ) {

				if ( ! part.hung ) continue;
				if ( Math.abs( speed ) > 6 ) part.hung.left -= dt * ( grounded ? 1 : 2 );
				if ( part.hung.left <= 0 ) off.push( part ); else swing( part, dt, speed );

			}

			// Down on a hub, jolting along on it.
			stand.far += Math.abs( speed ) * dt;
			const ease = Math.min( 1, dt * 10 ), rough = stand.want.down > 0 && grounded ? Math.min( 1, Math.abs( speed ) / 15 ) : 0;
			for ( const k of [ 'down', 'pitch', 'roll' ] ) stand[ k ] += ( ( grounded || ! stand.want.down ? stand.want[ k ] : 0 ) - stand[ k ] ) * ease;
			if ( stand.want.down > 0 || Math.abs( stand.down ) + Math.abs( stand.pitch ) + Math.abs( stand.roll ) > 1e-4 ) {

				const { content, rest, scale } = car, jolt = Math.abs( Math.sin( stand.far * 2.1 ) ) * 0.03 * rough, hop = mending > 0 ? Math.sin( ( 1 - mending / MEND ) * Math.PI ) * 0.12 : 0;
				_q.setFromAxisAngle( _v.set( 1, 0, 0 ), stand.pitch + jolt * 0.4 ).multiply( _q2.setFromAxisAngle( _v.set( 0, 0, 1 ), stand.roll + jolt * Math.sin( stand.far * 0.7 ) * 0.5 ) );
				content.quaternion.copy( _q ).multiply( rest.quaternion );
				content.position.copy( rest.position ).applyQuaternion( _q ).addScaledVector( _up, ( hop + jolt - stand.down ) / scale );

			}

			place();
			return off;

		},
	};

}
