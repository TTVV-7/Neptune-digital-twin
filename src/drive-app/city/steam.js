import { DoubleSide, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, MeshBasicMaterial, PlaneGeometry, Sphere, Vector3 } from 'three';
import { WIND } from './wind.js';

// Steam off the roofs on a cold day: soft white puffs rising from the big air handlers and some vents, thinner
// ones from a few chimney stacks, leaning with the wind. Where they rise from is rooftops.js's; how cold it is
// is worked out from the month and how far from the equator the place is. Every puff moves in the vertex
// shader (the CPU does nothing for it), a square of the city to a draw, and only near.

const TOUCH = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
const PUFFS = TOUCH ? 4 : 7;
const STEAM_TO = TOUCH ? 110 : 240;
const CELL = 120;

// Shared by every square: how much steam there is (0 none) and how dark it's got.
export const STEAM = { amount: { value: 0 }, night: { value: 0 } };

/** 0 (a warm month or place: none) to 1, for a latitude and a Date. */
export function coldness( lat, date = new Date() ) {

	const month = date.getMonth() + date.getDate() / 31;	// 0 (1 January) to 12
	// (Coldest round mid January in the north, mid July in the south.)
	const winter = Math.cos( ( month - 0.6 ) / 12 * 2 * Math.PI ) * ( lat < 0 ? - 1 : 1 );
	const far = Math.min( 1, Math.max( 0, ( Math.abs( lat ) - 32 ) / 14 ) );
	return far * Math.min( 1, Math.max( 0, ( winter - 0.25 ) / 0.5 ) );

}

let made = null;
function material() {

	if ( made ) return made;
	made = new MeshBasicMaterial( { color: 0xeef1f4, transparent: true, depthWrite: false, side: DoubleSide } );
	made.onBeforeCompile = shader => {

		Object.assign( shader.uniforms, { steamTime: WIND.time, steamPush: WIND.push, steamWind: WIND.speed, steamAmount: STEAM.amount, steamNight: STEAM.night } );
		shader.vertexShader = shader.vertexShader
			.replace( '#include <common>', `#include <common>
attribute vec4 from;	// where it rises from, and its own moment (0 to 1)
attribute vec2 puff;	// which of its source's puffs (0 to 1), and how big
uniform float steamTime;
uniform vec2 steamPush;
uniform float steamWind;
varying vec2 vPuff;
varying float vFade;` )
			.replace( '#include <project_vertex>', `
float age = fract( steamTime * 0.22 + from.w + puff.x );
vec3 at = from.xyz;
float wob = from.w * 40.0 + puff.x * 17.0;
at.y += ( 1.0 - ( 1.0 - age ) * ( 1.0 - age ) ) * 2.8 * puff.y;
at.xz += steamPush * steamWind * age * age * 0.75 + vec2( sin( steamTime * 0.9 + wob ), cos( steamTime * 0.7 + wob ) ) * 0.3 * age;
float wide = ( 0.9 + 2.3 * age ) * puff.y;
vec4 mvPosition = viewMatrix * vec4( at, 1.0 );
mvPosition.xy += position.xy * wide;
gl_Position = projectionMatrix * mvPosition;
vPuff = position.xy * 2.0;
vFade = smoothstep( 0.0, 0.12, age ) * ( 1.0 - smoothstep( 0.35, 1.0, age ) )
	// (None of it across the windscreen.)
	* smoothstep( 1.5, 6.0, - mvPosition.z );` );
		shader.fragmentShader = shader.fragmentShader
			.replace( '#include <common>', `#include <common>
uniform float steamAmount;
uniform float steamNight;
varying vec2 vPuff;
varying float vFade;` )
			.replace( '#include <opaque_fragment>', `diffuseColor.a = ( 1.0 - smoothstep( 0.0, 1.0, length( vPuff ) ) ) * vFade * 0.4 * steamAmount;
outgoingLight *= 1.0 - 0.72 * steamNight;
#include <opaque_fragment>` );

	};
	made.customProgramCacheKey = () => 'city-steam';
	return made;

}

/** Gathers the sources, then builds a square's puffs as one mesh each. */
export class Steam {

	constructor() {

		this.cells = new Map();
		this.sources = 0;

	}

	/** A source at (e, n), its mouth `y` up; `size` 1 is an air handler's, less a chimney's. */
	add( e, y, n, size, moment ) {

		const key = `${ Math.floor( e / CELL ) },${ Math.floor( n / CELL ) }`;
		let list = this.cells.get( key );
		if ( ! list ) this.cells.set( key, list = [] );
		list.push( [ - e, y, n, moment, size ] );
		this.sources ++;

	}

	/** Adds the meshes to `group` and their squares to `cells` (rooftops.js's, shown and hidden by it). */
	build( group, cells ) {

		const quad = new PlaneGeometry( 1, 1 );
		for ( const [ key, list ] of this.cells ) {

			const geometry = new InstancedBufferGeometry();
			geometry.index = quad.index;
			geometry.setAttribute( 'position', quad.attributes.position );
			geometry.setAttribute( 'uv', quad.attributes.uv );
			const from = new Float32Array( list.length * PUFFS * 4 ), puff = new Float32Array( list.length * PUFFS * 2 );
			let low = Infinity, high = - Infinity;
			list.forEach( ( [ x, y, z, moment, size ], i ) => {

				low = Math.min( low, y ); high = Math.max( high, y );
				for ( let k = 0; k < PUFFS; k ++ ) {

					const j = i * PUFFS + k;
					from.set( [ x, y, z, moment ], j * 4 );
					puff.set( [ k / PUFFS, size ], j * 2 );

				}

			} );
			geometry.setAttribute( 'from', new InstancedBufferAttribute( from, 4 ) );
			geometry.setAttribute( 'puff', new InstancedBufferAttribute( puff, 2 ) );
			geometry.instanceCount = list.length * PUFFS;
			const [ cx, cz ] = key.split( ',' ).map( k => ( Number( k ) + 0.5 ) * CELL );
			// (With room for a strong wind's lean.)
			geometry.boundingSphere = new Sphere( new Vector3( - cx, ( low + high ) / 2, cz ), CELL * 0.75 + ( high - low ) / 2 + 15 );
			const mesh = new Mesh( geometry, material() );
			mesh.name = 'steam';
			// (No shadow of its own, and no tunnel's way cut through it.)
			mesh.userData.flat = mesh.userData.clear = true;
			mesh.visible = false;
			group.add( mesh );
			cells.push( { mesh, x: - cx, z: cz, range: STEAM_TO, half: CELL * 0.71, steam: true } );

		}

	}

}
