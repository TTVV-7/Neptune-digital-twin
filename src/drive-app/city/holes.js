import { Vector4 } from 'three';
import { addHitFilter } from '../../walk.js';

// Holes knocked right through buildings' walls (the Workshop's wrecking ram): not drawn there (a test
// in the walls' shaders, as parkade.js has for its ramps) and not run into there (a hit filter). The
// walls themselves stay as built. Each hole is a box over the wall it goes through, lying along the
// way the car went: ragged at its edges as drawn, plain as driven.

const MAX = 8;
const KEPT = 60;
// What there is of a building to be holed. The ground under it never is.
const PARTS = new Set( [ 'buildings', 'parapets', 'roofs' ] );
// (What's felt on foot inside, insides.js: its walls are holed, its floors and ceilings aren't.)
const INNER = 'inside-shell';
let holes = [];

const within = ( hole, x, y, z, more = 0 ) => {

	if ( y > hole.top + more || y < hole.low - more ) return false;
	const dx = x - hole.x, dz = z - hole.z;
	return Math.abs( dx * hole.ux + dz * hole.uz ) < hole.long + more && Math.abs( dx * hole.uz - dz * hole.ux ) < hole.half + more;

};

addHitFilter( hit => {

	if ( holes.length === 0 || ! PARTS.has( hit.object.name ) && ( hit.object.name !== INNER || Math.abs( hit.face.normal.y ) > 0.5 ) ) return true;
	const { x, y, z } = hit.point;
	return ! holes.some( hole => within( hole, x, y, z ) );

} );

export const isBuilding = name => PARTS.has( name );

// A hole with its middle at `at` (the scene's), `long` each way along ( ux, uz ), `half` each side of
// it, up to `top` and (over the ground floor) down to `low`. neat: straight edged, as a doorway is.
// The oldest is made good once there are more than KEPT.
export function openHole( { at, ux, uz, long, half, top, low = - 1e5, neat = false, place = null } ) {

	const hole = { x: at.x, z: at.z, ux, uz, long, half, top, low, neat, place };
	holes.push( hole );
	if ( holes.length > KEPT ) holes.shift();
	looked = null;
	return hole;

}

export function shutHole( hole ) {

	holes = holes.filter( one => one !== hole );
	looked = null;

}

// Whether a spot of the scene is in one, or this near (m) to it.
export const inHole = ( { x, y, z }, more = 0 ) => holes.some( hole => within( hole, x, y, z, more ) );

export function clearHoles() {

	holes = [];
	looked = null;

}

/** What's behind the holes near a spot of the scene (insides.js's places), the nearest first. */
export const placesBehind = ( x, y, z, reach ) => holes.map( hole => [ hole.place && Math.hypot( hole.x - x, hole.top - 2 - y, hole.z - z ), hole.place ] ).filter( ( [ off, place ] ) => place && off < reach ).sort( ( a, b ) => a[ 0 ] - b[ 0 ] ).map( ( [ , place ] ) => place );
export const holeCount = () => holes.length;

// The holes the shaders look at: the MAX nearest the camera.
const held = { a: Array.from( { length: MAX }, () => new Vector4() ), b: Array.from( { length: MAX }, () => new Vector4() ), count: { value: 0 } };
let looked = null;
export function showHoles( { x, z } ) {

	if ( looked && Math.hypot( looked.x - x, looked.z - z ) < 5 ) return;
	looked = { x, z };
	const near = holes.length > MAX ? holes.slice().sort( ( p, q ) => Math.hypot( p.x - x, p.z - z ) - Math.hypot( q.x - x, q.z - z ) ) : holes;
	held.count.value = Math.min( MAX, near.length );
	for ( let i = 0; i < held.count.value; i ++ ) {

		const hole = near[ i ];
		held.a[ i ].set( hole.x, hole.z, hole.ux, hole.uz );
		// (A neat one's half is given as less than nothing.)
		held.b[ i ].set( hole.long, hole.neat ? - hole.half : hole.half, hole.top, hole.low );

	}

}

// Leaves a material undrawn in the holes.
export function breakable( material ) {

	if ( material.userData.breakable ) return;
	material.userData.breakable = true;
	const before = material.onBeforeCompile;
	material.onBeforeCompile = ( shader, renderer ) => {

		before?.call( material, shader, renderer );
		shader.uniforms.brokenA = { value: held.a };
		shader.uniforms.brokenB = { value: held.b };
		shader.uniforms.brokenCount = held.count;
		shader.vertexShader = shader.vertexShader
			.replace( '#include <common>', '#include <common>\nvarying vec3 vBrokenAt;' )
			.replace( '#include <begin_vertex>', '#include <begin_vertex>\nvBrokenAt = ( modelMatrix * vec4( position, 1.0 ) ).xyz;' );
		shader.fragmentShader = shader.fragmentShader
			.replace( '#include <common>', `#include <common>
varying vec3 vBrokenAt;
uniform vec4 brokenA[ ${ MAX } ];
uniform vec4 brokenB[ ${ MAX } ];
uniform int brokenCount;
` )
			// (Its edge in steps, as broken brick and block is.)
			.replace( '#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
for ( int i = 0; i < ${ MAX }; i ++ ) {
	if ( i >= brokenCount ) break;
	vec2 brokenD = vBrokenAt.xz - brokenA[ i ].xy;
	float brokenL = dot( brokenD, brokenA[ i ].zw ), brokenW = brokenD.x * brokenA[ i ].w - brokenD.y * brokenA[ i ].z;
	float brokenH = abs( brokenB[ i ].y );
	if ( abs( brokenL ) > brokenB[ i ].x || abs( brokenW ) > brokenH + 0.4 || vBrokenAt.y > brokenB[ i ].z + 0.4 || vBrokenAt.y < brokenB[ i ].w - 0.4 ) continue;
	vec2 brokenCell = floor( vec2( brokenW * 2.6, vBrokenAt.y * 4.2 ) );
	float brokenBit = fract( sin( dot( brokenCell, vec2( 12.9898, 78.233 ) ) ) * 43758.5453 ) * 0.7 - 0.3;
	if ( brokenB[ i ].y < 0.0 ) brokenBit = 0.0;
	if ( abs( brokenW ) < brokenH + brokenBit && vBrokenAt.y < brokenB[ i ].z + brokenBit && vBrokenAt.y > brokenB[ i ].w - brokenBit ) discard;
}
` );

	};

	// (A program of its own, as parkade.js's holed.)
	const key = material.customProgramCacheKey;
	material.customProgramCacheKey = () => `${ key.call( material ) }:breakable`;
	material.needsUpdate = true;

}
