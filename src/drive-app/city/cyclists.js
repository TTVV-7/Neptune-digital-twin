import { BufferAttribute, BufferGeometry, Color, DynamicDrawUsage, Euler, Group, InstancedBufferAttribute, InstancedMesh, Matrix4, MeshDepthMaterial, MeshLambertMaterial, Quaternion, RGBADepthPacking, Vector3 } from 'three';
import { TOP } from './pavement.js';
import { createRiders, cyclewaysOf } from './riders.js';

// The people on bicycles, only ever near the camera: riders.js rides them, and this draws them. One shape, bicycle and rider, drawn once for all of
// them: the graphics card turns the wheels, the cranks and the legs on them, so they cost the page next to nothing.

const TOUCH = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
const COUNT = TOUCH ? 9 : 26, REACH = TOUCH ? 95 : 160;
const WHEEL = 0.34, REAR = [ 0.34, - 0.5 ], FRONT = [ 0.34, 0.53 ], CRANK = [ 0.28, - 0.04 ], ARM = 0.17;	// [ up, on ] (m)

// What a point is part of (it's turned with it), and what it's coloured by.
const BODY = 0, WHEEL_REAR = 1, WHEEL_FRONT = 2, CRANKS = 3, THIGH = 4, SHIN = 5, SHOE = 6;
const AS_IS = 0, JACKET = 1, TROUSERS = 2, FRAME = 3, HELMET = 4, SKIN = 5;

let shape = null;
// The bicycle and its rider, facing +z, its tyres on y = 0.
export function bicycle() {

	if ( shape ) return shape;
	const position = [], normal = [], color = [], bit = [], c = new Color();
	const point = ( at, face, hex, part, tint ) => { position.push( ...at ); normal.push( ...face ); c.setHex( hex ); color.push( c.r * 255, c.g * 255, c.b * 255 ); bit.push( part, tint ); };
	const quad = ( corners, faces, hex, part, tint ) => { for ( const k of [ 0, 1, 2, 0, 2, 3 ] ) point( corners[ k ], faces[ k ], hex, part, tint ); };
	const u = new Vector3(), v = new Vector3(), w = new Vector3();
	// A tube from a to b, r0 m thick at one end and r1 at the other.
	const tube = ( a, b, r0, r1, sides, hex, part = BODY, tint = AS_IS, flat = 1 ) => {

		u.set( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ], b[ 2 ] - a[ 2 ] ).normalize();
		v.set( Math.abs( u.x ) > 0.9 ? 0 : 1, Math.abs( u.x ) > 0.9 ? 1 : 0, 0 ).addScaledVector( u, - ( Math.abs( u.x ) > 0.9 ? u.y : u.x ) ).normalize();
		w.crossVectors( u, v );
		const ring = Array.from( { length: sides + 1 }, ( _, k ) => { const t = k / sides * Math.PI * 2, x = Math.cos( t ), y = Math.sin( t ) * flat; return [ v.x * x + w.x * y, v.y * x + w.y * y, v.z * x + w.z * y ]; } );
		for ( let k = 0; k < sides; k ++ ) { const p = ring[ k ], q = ring[ k + 1 ]; quad( [ a.map( ( s, i ) => s + p[ i ] * r0 ), a.map( ( s, i ) => s + q[ i ] * r0 ), b.map( ( s, i ) => s + q[ i ] * r1 ), b.map( ( s, i ) => s + p[ i ] * r1 ) ], [ p, q, q, p ], hex, part, tint ); }

	};
	const ball = ( at, rx, ry, rz, hex, tint, top = - 1 ) => {

		const spot = ( i, j ) => { const f = i / 4 * Math.PI, t = j / 8 * Math.PI * 2; return [ Math.sin( f ) * Math.cos( t ), Math.max( top, Math.cos( f ) ), Math.sin( f ) * Math.sin( t ) ]; };
		for ( let i = 0; i < 4; i ++ ) for ( let j = 0; j < 8; j ++ ) { const f = [ spot( i, j ), spot( i, j + 1 ), spot( i + 1, j + 1 ), spot( i + 1, j ) ]; quad( f.map( ( [ x, y, z ] ) => [ at[ 0 ] + x * rx, at[ 1 ] + y * ry, at[ 2 ] + z * rz ] ), f, hex, BODY, tint ); }

	};

	// The wheels, about their own axles.
	for ( const part of [ WHEEL_REAR, WHEEL_FRONT ] ) {

		const at = ( k, r, x ) => { const t = k / 14 * Math.PI * 2; return [ x, Math.cos( t ) * r, Math.sin( t ) * r ]; };
		for ( let k = 0; k < 14; k ++ ) {

			const o0 = at( k, 1, 0 ), o1 = at( k + 1, 1, 0 );
			quad( [ at( k, WHEEL, - 0.02 ), at( k + 1, WHEEL, - 0.02 ), at( k + 1, WHEEL, 0.02 ), at( k, WHEEL, 0.02 ) ], [ o0, o1, o1, o0 ], 0x1c1c1e, part, AS_IS );
			for ( const x of [ - 1, 1 ] ) quad( [ at( k, WHEEL - 0.045, x * 0.016 ), at( k + 1, WHEEL - 0.045, x * 0.016 ), at( k + 1, WHEEL, x * 0.02 ), at( k, WHEEL, x * 0.02 ) ], [ [ x, 0, 0 ], [ x, 0, 0 ], [ x, 0, 0 ], [ x, 0, 0 ] ], 0x232325, part, AS_IS );

		}

		for ( let k = 0; k < 4; k ++ ) { const t = k / 4 * Math.PI, a = [ 0, Math.cos( t ) * 0.31, Math.sin( t ) * 0.31 ]; tube( a, a.map( s => - s ), 0.006, 0.006, 3, 0xb9bcc0, part ); }

	}

	// Its frame, saddle and handlebar.
	const crank = [ 0, ...CRANK ], seat = [ 0, 0.8, - 0.2 ], head = [ 0, 0.86, 0.34 ], neck = [ 0, 0.68, 0.39 ], rear = [ 0, ...REAR ], front = [ 0, ...FRONT ];
	for ( const [ a, b, r ] of [ [ crank, seat, 0.02 ], [ seat, head, 0.02 ], [ crank, neck, 0.023 ], [ head, neck, 0.025 ] ] ) tube( a, b, r, r, 5, 0xffffff, BODY, FRAME );
	for ( const x of [ - 0.05, 0.05 ] ) { tube( [ x * 0.5, ...seat.slice( 1 ) ], [ x, ...REAR ], 0.011, 0.011, 4, 0xffffff, BODY, FRAME ); tube( [ x * 0.6, ...CRANK ], [ x, ...REAR ], 0.012, 0.012, 4, 0xffffff, BODY, FRAME ); tube( [ x * 0.6, 0.7, 0.385 ], [ x, ...FRONT ], 0.014, 0.012, 4, 0x2a2b2e ); }
	tube( seat, [ 0, 0.93, - 0.235 ], 0.014, 0.014, 4, 0x2a2b2e );
	tube( [ 0, 0.95, - 0.36 ], [ 0, 0.95, - 0.1 ], 0.075, 0.025, 6, 0x18181a, BODY, AS_IS, 0.45 );
	tube( head, [ 0, 1.0, 0.36 ], 0.014, 0.014, 4, 0x2a2b2e );
	tube( [ - 0.27, 1.02, 0.36 ], [ 0.27, 1.02, 0.36 ], 0.013, 0.013, 4, 0x2a2b2e );
	tube( [ 0, 0.72, - 0.33 ], [ 0, 0.75, - 0.37 ], 0.025, 0.025, 5, 0xb01818 );
	tube( [ 0, 0.94, 0.4 ], [ 0, 0.94, 0.45 ], 0.03, 0.035, 5, 0xe8e6da );
	// The cranks, about the middle one's axle.
	tube( [ 0.07, 0, 0 ], [ 0.07, ARM, 0 ], 0.012, 0.01, 4, 0x77797d, CRANKS );
	tube( [ - 0.07, 0, 0 ], [ - 0.07, - ARM, 0 ], 0.012, 0.01, 4, 0x77797d, CRANKS );
	tube( [ - 0.03, 0, 0 ], [ - 0.025, 0, 0 ], 0.09, 0.09, 10, 0x4a4b4e, CRANKS );

	// The rider: leaning a little to the bars.
	tube( [ 0, 0.94, - 0.26 ], [ 0, 1.2, - 0.12 ], 0.15, 0.155, 8, 0xffffff, BODY, JACKET, 0.72 );
	tube( [ 0, 1.2, - 0.12 ], [ 0, 1.44, 0.02 ], 0.155, 0.185, 8, 0xffffff, BODY, JACKET, 0.66 );
	tube( [ 0, 1.44, 0.02 ], [ 0, 1.51, 0.05 ], 0.185, 0.06, 8, 0xffffff, BODY, JACKET, 0.6 );
	tube( [ 0, 0.86, - 0.25 ], [ 0, 0.95, - 0.26 ], 0.12, 0.15, 8, 0xffffff, BODY, TROUSERS, 0.8 );
	tube( [ 0, 1.48, 0.04 ], [ 0, 1.6, 0.09 ], 0.052, 0.05, 6, 0xffffff, BODY, SKIN );
	ball( [ 0, 1.68, 0.11 ], 0.085, 0.125, 0.1, 0xffffff, SKIN );
	ball( [ 0, 1.725, 0.095 ], 0.108, 0.1, 0.135, 0xffffff, HELMET, - 0.05 );
	for ( const x of [ - 1, 1 ] ) {

		tube( [ x * 0.17, 1.42, 0.02 ], [ x * 0.25, 1.17, 0.14 ], 0.055, 0.045, 6, 0xffffff, BODY, JACKET );
		tube( [ x * 0.25, 1.17, 0.14 ], [ x * 0.24, 1.05, 0.34 ], 0.045, 0.035, 6, 0xffffff, BODY, JACKET );
		ball( [ x * 0.24, 1.045, 0.365 ], 0.035, 0.035, 0.045, 0xffffff, SKIN );
		// (Legs: how far along the bone in place of up, and how far out from it; the shader stands them up.)
		tube( [ x * 0.095, 0, 0 ], [ x * 0.095, 1, 0 ], 0.085, 0.06, 6, 0xffffff, THIGH, TROUSERS );
		tube( [ x * 0.095, 0, 0 ], [ x * 0.095, 1, 0 ], 0.06, 0.042, 6, 0xffffff, SHIN, TROUSERS );
		tube( [ x * 0.1, 0.0, - 0.1 ], [ x * 0.1, - 0.02, 0.15 ], 0.045, 0.035, 5, 0x222226, SHOE );

	}

	shape = new BufferGeometry();
	shape.setAttribute( 'position', new BufferAttribute( new Float32Array( position ), 3 ) );
	shape.setAttribute( 'normal', new BufferAttribute( new Float32Array( normal ), 3 ) );
	shape.setAttribute( 'color', new BufferAttribute( new Uint8Array( color ), 3, true ) );
	shape.setAttribute( 'bit', new BufferAttribute( new Uint8Array( bit ), 2 ) );
	return shape;

}

// `ride`: how far round its cranks and its wheels are (rad), and a number of its own (0 to 1) for its colours.
const TURN = /* glsl */`
attribute vec2 bit;
attribute vec3 ride;
vec2 round2( vec2 p, float a ) { float s = sin( a ), c = cos( a ); return vec2( p.x * c - p.y * s, p.y * c + p.x * s ); }
// (y is up and z on: turned forward, up goes to on.)
void pedalled( inout vec3 at, inout vec3 face ) {
	int part = int( bit.x + 0.5 );
	if ( part == 0 ) return;
	if ( part < 4 ) {
		float a = part == 3 ? ride.x : ride.y;
		vec2 hub = part == 1 ? vec2( ${ REAR.join( ', ' ) } ) : part == 2 ? vec2( ${ FRONT.join( ', ' ) } ) : vec2( ${ CRANK.join( ', ' ) } );
		at.yz = round2( at.yz, a ) + hub;
		face.yz = round2( face.yz, a );
		return;
	}
	// Hip to knee to ankle, the ankle over its pedal.
	float sideways = sign( at.x );
	vec2 pedal = vec2( ${ CRANK.join( ', ' ) } ) + round2( vec2( ${ ARM } * sideways, 0.0 ), ride.x );
	if ( part == 6 ) { at.yz += pedal + vec2( 0.05, 0.0 ); return; }
	vec2 hip = vec2( 0.93, -0.24 ), ankle = pedal + vec2( 0.1, -0.07 ), reach = ankle - hip;
	float far = min( length( reach ), 0.885 ), a = ( 0.45 * 0.45 - 0.44 * 0.44 + far * far ) / ( 2.0 * far );
	vec2 on = normalize( reach ), knee = hip + on * a + vec2( -on.y, on.x ) * -sqrt( max( 0.0, 0.45 * 0.45 - a * a ) ) * sign( on.x );
	vec2 from = part == 4 ? hip : knee, to = part == 4 ? knee : ankle, bone = normalize( to - from ), beside = vec2( -bone.y, bone.x );
	at.yz = mix( from, to, at.y ) + beside * at.z;
	face = normalize( vec3( face.x, beside * face.z ) );
}`;

const PAINT = /* glsl */`
vec3 wears( float tint, float own ) {
	float pick = fract( own * 7.31 ) * 8.0;
	if ( tint < 1.5 ) return pick < 1.0 ? vec3( 0.55, 0.09, 0.06 ) : pick < 2.0 ? vec3( 0.07, 0.16, 0.36 ) : pick < 3.0 ? vec3( 0.62, 0.66, 0.08 ) : pick < 4.0 ? vec3( 0.10, 0.10, 0.12 ) : pick < 5.0 ? vec3( 0.60, 0.59, 0.56 ) : pick < 6.0 ? vec3( 0.08, 0.27, 0.22 ) : pick < 7.0 ? vec3( 0.62, 0.27, 0.05 ) : vec3( 0.26, 0.30, 0.36 );
	pick = fract( own * 13.7 ) * 4.0;
	if ( tint < 2.5 ) return pick < 1.0 ? vec3( 0.05, 0.05, 0.06 ) : pick < 2.0 ? vec3( 0.08, 0.13, 0.24 ) : pick < 3.0 ? vec3( 0.30, 0.25, 0.17 ) : vec3( 0.12, 0.12, 0.13 );
	pick = fract( own * 23.1 ) * 5.0;
	if ( tint < 3.5 ) return pick < 1.0 ? vec3( 0.04 ) : pick < 2.0 ? vec3( 0.50, 0.05, 0.04 ) : pick < 3.0 ? vec3( 0.05, 0.20, 0.42 ) : pick < 4.0 ? vec3( 0.62 ) : vec3( 0.10, 0.30, 0.16 );
	pick = fract( own * 31.7 ) * 4.0;
	if ( tint < 4.5 ) return pick < 1.0 ? vec3( 0.65 ) : pick < 2.0 ? vec3( 0.04 ) : pick < 3.0 ? vec3( 0.09, 0.05, 0.03 ) : vec3( 0.45, 0.06, 0.05 );
	return mix( vec3( 0.13, 0.065, 0.035 ), vec3( 0.62, 0.38, 0.27 ), fract( own * 41.3 ) );
}`;

let paint = null;
export function paints() {

	if ( paint ) return paint;
	const turned = shader => {

		shader.vertexShader = `${ TURN }\n${ PAINT }\n` + shader.vertexShader
			.replace( '#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n\tvec3 pedalAt = position;\n\tpedalled( pedalAt, objectNormal );' )
			.replace( '#include <begin_vertex>', '#include <begin_vertex>\n\t{ vec3 face = vec3( 0.0, 1.0, 0.0 ); pedalled( transformed, face ); }' )
			.replace( '#include <color_vertex>', '#include <color_vertex>\n\tif ( bit.y > 0.5 ) vColor.rgb = wears( bit.y, ride.z );' );

	};
	const material = new MeshLambertMaterial( { vertexColors: true, side: 2 } ), depth = new MeshDepthMaterial( { depthPacking: RGBADepthPacking } );
	material.onBeforeCompile = depth.onBeforeCompile = turned;
	material.customProgramCacheKey = () => 'cyclist';
	depth.customProgramCacheKey = () => 'cyclist-depth';
	return paint = { material, depth };

}

/** So many cyclists of somebody else's, where they put them (bmx-riders.js): one mesh, and each one's cranks, wheels and own number in `ride`. */
export function cyclistsMesh( count ) {

	const geometry = bicycle().clone(), { material, depth } = paints(), ride = new InstancedBufferAttribute( new Float32Array( count * 3 ), 3 ).setUsage( DynamicDrawUsage );
	geometry.setAttribute( 'ride', ride );
	const mesh = new InstancedMesh( geometry, material, count );
	mesh.name = 'cyclists';
	mesh.customDepthMaterial = depth;
	mesh.castShadow = ! TOUCH;
	mesh.receiveShadow = true;
	mesh.raycast = () => {};
	mesh.instanceMatrix.setUsage( DynamicDrawUsage );
	return { mesh, ride, wheel: WHEEL };

}

/**
 * @param city the place's file; net roadnet.js's streets of it
 * @param at the ground's height at (east, north)
 * @param built whether a spot's in a building; onWalk whether it's on a sidewalk, as many a cycleway is
 */
export function buildCyclists( city, net, at, { built = () => false, onWalk = null } = {} ) {

	const riding = createRiders( net, cyclewaysOf( city ), COUNT, REACH, built ), { riders } = riding, { material, depth } = paints();
	const geometry = new BufferGeometry(), own = bicycle();
	for ( const name of Object.keys( own.attributes ) ) geometry.setAttribute( name, own.attributes[ name ] );
	const ride = new InstancedBufferAttribute( new Float32Array( COUNT * 3 ), 3 ).setUsage( DynamicDrawUsage );
	geometry.setAttribute( 'ride', ride );
	const mesh = new InstancedMesh( geometry, material, COUNT ), group = new Group();
	mesh.name = group.name = 'cyclists';
	mesh.customDepthMaterial = depth;
	mesh.castShadow = ! TOUCH;
	mesh.receiveShadow = true;
	mesh.frustumCulled = false;
	mesh.raycast = () => {};
	mesh.count = 0;
	group.add( mesh );
	const m = new Matrix4(), q = new Quaternion(), v = new Vector3(), turn = new Euler( 0, 0, 0, 'YXZ' ), one = new Vector3( 1, 1, 1 );
	return {
		group, riders, riding,
		// (Those riding among the cars, for traffic.js: in walkers.js's list.)
		near: riding.near,
		dispose() {

			for ( const name of Object.keys( geometry.attributes ) ) if ( name !== 'ride' ) geometry.deleteAttribute( name );
			geometry.dispose();
			mesh.dispose();

		},
		update( camera, dt, driver = null, clock = 0 ) {

			const player = driver?.active && ! driver.aircraft?.on && Number.isFinite( driver.east + driver.north ) ? driver : null;
			riding.update( Math.min( dt, 0.1 ), { east: - camera.x, north: camera.z, player, clock } );
			let i = 0;
			for ( const rider of riders ) {

				if ( ! rider.on ) continue;
				const h = heightOf( rider, rider.e, rider.n ), ahead = heightOf( rider, rider.e + Math.sin( rider.heading ), rider.n + Math.cos( rider.heading ) );
				rider.up = rider.up === undefined || Math.abs( rider.up - h ) > 1.5 ? h : rider.up + ( h - rider.up ) * Math.min( 1, dt * 10 );
				rider.wheel = ( ( rider.wheel ?? 0 ) + rider.rolled / WHEEL ) % ( Math.PI * 2 );
				rider.crank = ( ( rider.crank ?? rider.id ) + rider.rolled / 0.85 ) % ( Math.PI * 2 );
				// (Standing at a light it leans on the foot it has down.)
				rider.tilt = ( rider.tilt ?? 0 ) + ( ( rider.still > 0.3 ? 0.13 : 0 ) - ( rider.tilt ?? 0 ) ) * Math.min( 1, dt * 4 );
				q.setFromEuler( turn.set( Math.max( - 0.3, Math.min( 0.3, - ( ahead - h ) ) ), - rider.heading, rider.lean + rider.tilt ) );
				mesh.setMatrixAt( i, m.compose( v.set( - rider.e, rider.up, rider.n ), q, one ) );
				ride.setXYZ( i ++, rider.crank, rider.wheel, ( rider.id * 0.618 + 0.13 ) % 1 );

			}

			mesh.count = i;
			mesh.visible = i > 0;
			if ( i ) mesh.instanceMatrix.needsUpdate = ride.needsUpdate = true;

		},
	};

	function heightOf( rider, e, n ) { return rider.y ?? at( e, n ) + ( rider.leg?.kind === 'path' && onWalk?.( e, n ) ? TOP : rider.leg?.lift ?? 0.2 ) + 0.02; }

}
