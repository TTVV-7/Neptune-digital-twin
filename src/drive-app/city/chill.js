import { DoubleSide, DynamicDrawUsage, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, MeshBasicMaterial, PlaneGeometry } from 'three';
import { profileOf } from '../engine-sound.js';
import { WIND } from './wind.js';
import { STEAM } from './steam.js';

// What a cold day shows of anything warm: exhaust curling out behind your car while its engine idles or
// pulls away (and behind the cars waiting in traffic), and the breath of the people on the sidewalks.
// How cold it is is steam.js's (the month and the latitude, or snow). One pool of puffs, one draw: each is
// written once, when it's let out, and the vertex shader moves it from there.

const TOUCH = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
export const POOL = TOUCH ? 110 : 320;
// How near the camera (m) a waiting car or a person has to be to be given any.
const CARS_TO = TOUCH ? 35 : 60;
const FOLK_TO = TOUCH ? 14 : 24;
// Slower than this (m/s) an exhaust hangs about; faster it's gone behind.
const HANGS = 11;

/** Whether a ride has a warm exhaust: anything that burns fuel. */
export const smokes = vehicle => { const { kind } = profileOf( vehicle ); return kind === 'petrol' || kind === 'diesel'; };

function material( time ) {

	const made = new MeshBasicMaterial( { color: 0xffffff, transparent: true, depthWrite: false, side: DoubleSide } );
	made.onBeforeCompile = shader => {

		Object.assign( shader.uniforms, { chillTime: time, chillPush: WIND.push, chillWind: WIND.speed, chillAmount: STEAM.amount, chillNight: STEAM.night } );
		shader.vertexShader = shader.vertexShader
			.replace( '#include <common>', `#include <common>
attribute vec4 born;	// where it was let out, and when
attribute vec4 going;	// which way it left (x, z), how long it lasts, how thick it is
attribute float big;	// how wide it gets
uniform float chillTime;
uniform vec2 chillPush;
uniform float chillWind;
varying vec2 vPuff;
varying float vFade;
varying float vThick;` )
			.replace( '#include <project_vertex>', `
float age = ( chillTime - born.w ) / going.z;
float live = step( 0.0, age ) * step( age, 1.0 );
float a = clamp( age, 0.0, 1.0 );
vec3 at = born.xyz;
at.xz += going.xy * going.z * ( a - 0.5 * a * a ) + chillPush * chillWind * a * a * 0.3;
at.y += a * a * 0.6 * big;
at.xz += vec2( sin( born.w * 37.0 + a * 4.0 ), cos( born.w * 23.0 + a * 3.0 ) ) * 0.14 * a;
vec4 mvPosition = viewMatrix * vec4( at, 1.0 );
mvPosition.xy += position.xy * big * ( 0.3 + 0.7 * a ) * live;
gl_Position = projectionMatrix * mvPosition;
vPuff = position.xy * 2.0;
vThick = going.w;
vFade = live * smoothstep( 0.0, 0.1, a ) * ( 1.0 - smoothstep( 0.3, 1.0, a ) ) * smoothstep( 1.0, 3.0, - mvPosition.z );` );
		shader.fragmentShader = shader.fragmentShader
			.replace( '#include <common>', `#include <common>
uniform float chillAmount;
uniform float chillNight;
varying vec2 vPuff;
varying float vFade;
varying float vThick;` )
			.replace( '#include <opaque_fragment>', `diffuseColor.a = ( 1.0 - smoothstep( 0.1, 1.0, length( vPuff ) ) ) * vFade * vThick * chillAmount;
outgoingLight = vec3( 0.86, 0.88, 0.9 ) * ( 1.0 - 0.7 * chillNight );
#include <opaque_fragment>` );

	};
	made.customProgramCacheKey = () => 'city-chill';
	return made;

}

export function createChill( scene, random = Math.random ) {

	const time = { value: 0 };
	const quad = new PlaneGeometry( 1, 1 );
	const geometry = new InstancedBufferGeometry();
	geometry.index = quad.index;
	geometry.setAttribute( 'position', quad.attributes.position );
	geometry.setAttribute( 'uv', quad.attributes.uv );
	const attribute = ( name, size ) => {

		const made = new InstancedBufferAttribute( new Float32Array( POOL * size ), size ).setUsage( DynamicDrawUsage );
		geometry.setAttribute( name, made );
		return made;

	};
	const born = attribute( 'born', 4 ), going = attribute( 'going', 4 ), big = attribute( 'big', 1 );
	// (Every one long spent.)
	for ( let i = 0; i < POOL; i ++ ) born.array[ i * 4 + 3 ] = - 1e3, going.array[ i * 4 + 2 ] = 1;
	geometry.instanceCount = POOL;
	const mesh = new Mesh( geometry, material( time ) );
	mesh.name = 'chill';
	mesh.frustumCulled = false;
	mesh.userData.flat = mesh.userData.clear = true;
	scene.add( mesh );

	let next = 0, fresh = false, mine = 0;
	// (When each car or person next lets one out.)
	const due = new WeakMap();

	// One puff at (e, y, n), drifting (ve, vn) m/s for `life` seconds, `wide` m across at its biggest.
	const puff = ( e, y, n, ve, vn, life, wide, thick ) => {

		const i = next;
		next = ( next + 1 ) % POOL;
		born.array.set( [ - e, y, n, time.value ], i * 4 );
		going.array.set( [ - ve, vn, life, thick ], i * 4 );
		big.array[ i ] = wide;
		fresh = true;

	};

	// Whether it's `who`'s turn, every `every` seconds or so (and not all of them together).
	const turn = ( who, every ) => {

		let at = due.get( who );
		if ( at === undefined ) due.set( who, at = time.value + random() * every );
		if ( time.value < at ) return false;
		due.set( who, time.value + every * ( 0.8 + random() * 0.4 ) );
		return true;

	};

	// Out of the back of a car at (e, n) facing `h` (radians from north), `rear` m behind its middle.
	const exhaust = ( e, y, n, h, rear, width, speed, thick ) => {

		const fe = Math.sin( h ), fn = Math.cos( h ), side = width * 0.28;
		const back = 1.7 + random() * 0.8 - speed * 0.08;
		puff( e - fe * ( rear + 0.1 ) + fn * side, y + 0.34 + ( random() - 0.5 ) * 0.08, n - fn * ( rear + 0.1 ) - fe * side,
			- fe * back + ( random() - 0.5 ) * 0.3, - fn * back + ( random() - 0.5 ) * 0.3, 1.4 + random() * 0.6, 0.6 + random() * 0.6, thick );

	};

	return {
		mesh, born,
		// `driver`: your car, `vehicle` what it is; `cars`: traffic's; `folk`: walkers'; `drowned`: a flood's in the streets.
		update( dt, camera, { driver = null, vehicle = null, cars = null, folk = null, drowned = false } = {} ) {

			const cold = STEAM.amount.value > 0 && ! drowned;
			mesh.visible = cold;
			time.value += Math.min( dt, 0.1 );
			if ( ! cold ) return;
			const east = - camera.x, north = camera.z;

			if ( driver?.active && ! driver.aircraft?.on && ! driver.floats && smokes( vehicle ) ) {

				const speed = Math.abs( driver.speed );
				mine -= Math.min( dt, 0.1 );
				if ( speed < HANGS && mine <= 0 ) {

					// (Thicker and faster as it pulls away.)
					const pulling = driver.pedal > 0;
					mine = pulling ? 0.06 : 0.11;
					exhaust( driver.east, driver.y, driver.north, driver.heading * Math.PI / 180, driver.rear ?? 2, driver.width ?? 1.8, speed, ( pulling ? 0.5 : 0.36 ) * ( 1 - speed / HANGS ) );

				}

			}

			for ( const car of cars ?? [] ) {

				if ( ! car.on || car.knocked || car.speed > 3 || Math.abs( car.e - east ) > CARS_TO || Math.abs( car.n - north ) > CARS_TO || ! turn( car, 0.3 ) ) continue;
				exhaust( car.e, car.y, car.n, car.heading, car.length / 2, car.width, car.speed, 0.32 );

			}

			for ( const walker of folk ?? [] ) {

				if ( ! walker.on || walker.y === undefined || Math.abs( walker.e - east ) > FOLK_TO || Math.abs( walker.n - north ) > FOLK_TO || ! turn( walker, 3.4 ) ) continue;
				const fe = Math.sin( walker.heading ), fn = Math.cos( walker.heading ), out = walker.speed + 0.5;
				puff( walker.e + fe * 0.24, walker.y + 1.5, walker.n + fn * 0.24, fe * out, fn * out, 1.3, 0.38, 0.55 );

			}

			if ( fresh ) born.needsUpdate = going.needsUpdate = big.needsUpdate = true;
			fresh = false;

		},
	};

}
