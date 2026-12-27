import { CustomBlending, CylinderGeometry, DoubleSide, InstancedBufferAttribute, InstancedBufferGeometry, MathUtils, Mesh, OneFactor, ShaderMaterial, ZeroFactor } from 'three';

// The light seen in the air itself, when rain, snow or fog fills it after dark: a cone under each street
// lamp near the camera and one ahead of each car's headlights, all in one draw. Each cone's worked out
// a pixel at a time: where the way from the eye goes into it and out of it (or into the road), and how much
// lit air lies between. So it's as soft from inside as from outside, with no picture and no noise, and
// costs a phone little. On a clear night there are none.

const TOUCH = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
// How many cones at once, and how far off a lamp still has one (m).
export const MOST = TOUCH ? 22 : 56, REACH = TOUCH ? 75 : 130;
// Lamps get what the cars leave of them.
const CARS = TOUCH ? 6 : 16;
// How many spots of the lit air each pixel adds up.
const SPOTS = TOUCH ? 3 : 6;

function beamMaterial() {

	return new ShaderMaterial( {
		uniforms: { strength: { value: 0 } },
		vertexShader: /* glsl */`
attribute vec4 from;
attribute vec4 to;
attribute vec4 tint;
attribute vec2 foot;
varying vec3 vAt;
flat varying vec4 vFrom;
flat varying vec4 vTo;
flat varying vec4 vTint;
flat varying vec2 vFoot;
flat varying float vInside;
void main() {
	vec3 way = to.xyz - from.xyz;
	float along = length( way );
	way /= along;
	vec3 side = normalize( abs( way.y ) > 0.9 ? cross( way, vec3( 0.0, 0.0, 1.0 ) ) : cross( way, vec3( 0.0, 1.0, 0.0 ) ) ), up = cross( side, way );
	// (A little wider than the cone, whose sides are flat here.)
	float t = position.y + 0.5, wide = mix( from.w, to.w, t ) * 1.05;
	vAt = from.xyz + way * along * t + ( side * position.x + up * position.z ) * wide;
	// The eye in it (or as good as): its far side's drawn instead, over whatever's there.
	vec3 eye = cameraPosition - from.xyz;
	float s = dot( eye, way );
	vInside = s > - 1.5 && s < along + 1.5 && length( eye - way * s ) < mix( from.w, to.w, clamp( s / along, 0.0, 1.0 ) ) * 1.05 + 1.5 ? 1.0 : 0.0;
	vFrom = from; vTo = to; vTint = tint; vFoot = foot;
	gl_Position = projectionMatrix * viewMatrix * vec4( vAt, 1.0 );
	if ( vInside > 0.5 ) gl_Position.z = - gl_Position.w * 0.9999;
}`,
		fragmentShader: /* glsl */`
uniform float strength;
varying vec3 vAt;
flat varying vec4 vFrom;
flat varying vec4 vTo;
flat varying vec4 vTint;
flat varying vec2 vFoot;
flat varying float vInside;
void main() {
	// (Its near side alone, or from inside its far side: once a pixel.)
	if ( gl_FrontFacing == ( vInside > 0.5 ) ) discard;
	vec3 axis = vTo.xyz - vFrom.xyz;
	float along = length( axis );
	axis /= along;
	vec3 look = normalize( vAt - cameraPosition ), w = cameraPosition - vFrom.xyz;
	float k = ( vTo.w - vFrom.w ) / along, dv = dot( look, axis ), dw = dot( w, axis ), r0 = vFrom.w + k * dw;
	// Between its two ends...
	float near = 0.0, far = 1e4;
	if ( abs( dv ) > 1e-4 ) {
		float a = - dw / dv, b = ( along - dw ) / dv;
		near = max( near, min( a, b ) );
		far = min( far, max( a, b ) );
	} else if ( dw < 0.0 || dw > along ) discard;
	// ...over the road...
	float over = cameraPosition.y - vFoot.x - vFoot.y * dw, falls = look.y - vFoot.y * dv;
	if ( falls < - 1e-5 ) far = min( far, - over / falls );
	else if ( falls > 1e-5 ) near = max( near, - over / falls );
	// ...and within its sides.
	float a = 1.0 - dv * dv - k * k * dv * dv, b = dot( w, look ) - dw * dv - r0 * k * dv, c = dot( w, w ) - dw * dw - r0 * r0;
	float root = b * b - a * c;
	if ( abs( a ) < 1e-5 ) a = 1e-5;
	if ( root >= 0.0 ) {
		root = sqrt( root );
		float one = ( - b - root ) / a, two = ( - b + root ) / a, first = min( one, two ), last = max( one, two );
		if ( a > 0.0 ) { near = max( near, first ); far = min( far, last ); }
		// (Looking along it, steeper than its sides: in it for good once in, or until out.)
		else if ( dv > 0.0 ) near = max( near, last );
		else far = min( far, first );
	} else if ( a > 0.0 ) discard;
	if ( far <= near ) discard;
	float lit = 0.0;
	for ( int i = 0; i < ${ SPOTS }; i ++ ) {
		float t = mix( near, far, ( float( i ) + 0.5 ) / ${ SPOTS.toFixed( 1 ) } );
		vec3 p = w + look * t;
		float s = dot( p, axis ), off = length( p - axis * s ) / ( vFrom.w + k * s ), end = s / along;
		float across = max( 1.0 - off * off, 0.0 );
		// Brightest at the lamp, gone by the far end.
		lit += across * across * ( 1.0 - end ) * ( 1.0 - end ) * smoothstep( 0.0, 0.03, end ) / ( 0.12 + end );
	}
	lit *= ( far - near ) / ${ SPOTS.toFixed( 1 ) };
	// (Long ways through it don't go on getting brighter.)
	lit = 1.0 - exp( - lit * vTint.a * strength );
	gl_FragColor = vec4( vTint.rgb * lit, 1.0 );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,
		// (Added to the picture's colour, not to its alpha, which says where the streets and the water mirror.)
		side: DoubleSide, transparent: true, depthWrite: false, blending: CustomBlending, blendSrc: OneFactor, blendDst: OneFactor, blendSrcAlpha: ZeroFactor, blendDstAlpha: OneFactor,
	} );

}

const WHITE = [ 1, 0.95, 0.84 ];
// begin(), then lamps( ... ) and car( ... ) for what's lit this frame, then end().
export function lightBeams() {

	const shape = new CylinderGeometry( 1, 1, 1, TOUCH ? 14 : 22, 1 ), geometry = new InstancedBufferGeometry();
	geometry.index = shape.index;
	geometry.setAttribute( 'position', shape.attributes.position );
	for ( const [ key, size ] of [ [ 'from', 4 ], [ 'to', 4 ], [ 'tint', 4 ], [ 'foot', 2 ] ] ) geometry.setAttribute( key, new InstancedBufferAttribute( new Float32Array( MOST * size ), size ) );
	geometry.instanceCount = 0;
	const { from, to, tint, foot } = geometry.attributes, material = beamMaterial(), mesh = new Mesh( geometry, material );
	mesh.name = 'light-beams';
	mesh.frustumCulled = false;
	mesh.renderOrder = 4;
	mesh.raycast = () => {};
	let n = 0, thick = 0, eye = null, wait = 0, lights = null;
	const lamps = [];
	const add = ( x, y, z, r0, tx, ty, tz, r1, colour, strength, floor, slope = 0 ) => {

		if ( n >= MOST || strength < 0.004 ) return;
		from.setXYZW( n, x, y, z, r0 );
		to.setXYZW( n, tx, ty, tz, r1 );
		tint.setXYZW( n, colour[ 0 ], colour[ 1 ], colour[ 2 ], strength );
		foot.setXY( n, floor, slope );
		n ++;

	};

	return {
		mesh,
		get count() { return n; },
		// How thick the air is with rain or fog (0 to 1), and how dark it is.
		begin( camera, air, night, dt ) {

			n = 0;
			eye = camera.position;
			thick = air * Math.min( 1, Math.max( 0, night - 0.05 ) * 1.6 );
			material.uniforms.strength.value = thick;
			wait -= dt;
			return thick > 0.01;

		},
		// A car's: (east, north, y) its middle on the road, heading and pitch in radians, front, wide, up as in
		// lighting.js's car(). Two for one near by, one for the rest.
		car( east, north, y, heading, pitch, front, wide, up = 0.7, share = 1, two = false ) {

			if ( thick <= 0.01 ) return;
			const x = - east, z = north, away = Math.hypot( eye.x - x, eye.z - z );
			if ( ! two && ( away > REACH * 0.7 || n >= CARS ) ) return;
			const dx = - Math.sin( heading ), dz = Math.cos( heading ), rises = Math.tan( pitch ), long = two ? 24 : 15;
			const strength = 0.2 * share * ( two ? 1 : 1 - away / ( REACH * 0.7 ) );
			for ( const side of two ? [ - 1, 1 ] : [ 0 ] ) {

				const sx = - dz * side * wide * 0.36, sz = dx * side * wide * 0.36, lx = x + dx * front + sx, lz = z + dz * front + sz, ly = y + rises * front + up;
				// (The road goes on as steep as the car stands.)
				add( lx, ly, lz, two ? 0.1 : wide * 0.3, lx + dx * long + sx, ly + ( rises - 0.035 ) * long, lz + dz * long + sz, long * 0.14, WHITE, strength, y + rises * front + 0.03, rises );

			}

		},
		// The street lamps' round the camera; from: cityLights()'s.
		lamps( from ) {

			if ( thick <= 0.01 || ! from ) return;
			if ( wait <= 0 || lights !== from ) { wait = 0.3; lights = from; from.closest( eye.x, eye.z, MOST - CARS, REACH, lamps ); }
			for ( const lamp of lamps ) {

				const away = Math.hypot( lamp.x - eye.x, lamp.z - eye.z ), share = 1 - away / lamps.reach, tall = lamp.top - lamp.foot;
				// (Right under one, only a little of it: it's over the whole picture, and greyed what's behind.)
				const clear = 0.15 + 0.85 * MathUtils.smoothstep( away, tall * 0.4, tall * 1.7 );
				if ( share > 0 ) add( lamp.x, lamp.top, lamp.z, 0.16, lamp.x, lamp.foot, lamp.z, tall * 0.52, lamp.tint, 0.34 * clear * lamp.strength * Math.min( 1, share * 2.5 ), lamp.foot + 0.03 );

			}

		},
		end() {

			geometry.instanceCount = n;
			mesh.visible = n > 0;
			if ( n ) from.needsUpdate = to.needsUpdate = tint.needsUpdate = foot.needsUpdate = true;

		},
	};

}
