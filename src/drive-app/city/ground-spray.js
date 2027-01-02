import { DoubleSide, DynamicDrawUsage, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, MeshBasicMaterial, PlaneGeometry } from 'three';
import { WIND } from './wind.js';
import { STEAM } from './steam.js';

// What a ride throws up off open ground, each its own: snow a plume of powder that hangs and glitters, with lumps
// in it; sod clods of turf and blades of grass, torn out as the wheels slip; dirt a long cloud of dust and small
// stones. And a burst of it all round coming down out of a jump. One pool, one draw: each piece is written once, when it's
// thrown, and the vertex shader flies it from there.

const TOUCH = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
export const POOL = TOUCH ? 170 : 520;
const SHARE = TOUCH ? 0.4 : 1;
// What a piece is, for the shader: soft and hanging in the air, or solid and falling.
const PUFF = 0, LUMP = 1, BLADE = 2;
// Rolling slower than this (m/s) throws nothing; all of it by FULL.
const STILL = 1.5, FULL = 20;

// (Lighter than the ground it's from: it's the sun in it you see.)
const SNOW = [ 1.35, 1.40, 1.48 ], EARTH = [ 0.20, 0.135, 0.085 ], GRASS = [ 0.23, 0.35, 0.10 ], STRAW = [ 0.50, 0.44, 0.20 ];
// A loose ground's own dust ( linear ), by its kind; and how dry it is, 0 to 1: a wood's floor or a marsh hardly makes any.
const DUSTS = { sand: [ 1.05, 0.86, 0.58 ], gravel: [ 0.84, 0.72, 0.54 ], bare: [ 0.86, 0.67, 0.45 ], rock: [ 0.74, 0.70, 0.63 ], crop: [ 0.58, 0.43, 0.28 ] };

/** What's thrown each second off one wheel at a speed (m/s), slipping by `slide` (0 to 1): { puffs, lumps, blades }. */
export function thrown( family, speed, slide = 0 ) {

	const v = Math.abs( speed );
	if ( ! family || v < STILL && slide < 0.3 ) return { puffs: 0, lumps: 0, blades: 0 };
	const go = Math.min( 1, v / FULL );
	if ( family === 'snow' ) return { puffs: 8 + 34 * go + 26 * slide, lumps: 7 * go + 26 * slide, blades: 0 };
	if ( family === 'sod' ) return { puffs: 7 * slide, lumps: 5 * go + 30 * slide, blades: 10 * go + 28 * slide };
	return { puffs: 6 + 24 * go + 16 * slide, lumps: 10 * go + 26 * slide, blades: 0 };

}

function material( time ) {

	const made = new MeshBasicMaterial( { color: 0xffffff, transparent: true, depthWrite: false, side: DoubleSide } );
	made.onBeforeCompile = shader => {

		Object.assign( shader.uniforms, { sprayTime: time, sprayPush: WIND.push, sprayWind: WIND.speed, sprayNight: STEAM.night } );
		shader.vertexShader = shader.vertexShader
			.replace( '#include <common>', `#include <common>
attribute vec4 born;	// where it was thrown from, and when
attribute vec4 going;	// how fast, each way, and how long it lasts
attribute vec3 look;	// what it is, how big it gets, its own number
attribute vec3 tint;
uniform float sprayTime;
uniform vec2 sprayPush;
uniform float sprayWind;
varying vec2 vPiece;
varying float vFade;
flat varying vec3 vLook;
varying vec3 vTint;` )
			.replace( '#include <project_vertex>', `
float t = sprayTime - born.w, age = t / going.w;
float live = step( 0.0, age ) * step( age, 1.0 );
float a = clamp( age, 0.0, 1.0 );
vec3 at = born.xyz;
vec2 corner = position.xy;
float turn = look.z * 6.283;
if ( look.x < 0.5 ) {
	// (The air stops it at once, and then it hangs, spreads and goes with the wind.)
	at += going.xyz * ( 1.0 - exp( - 2.6 * t ) ) / 2.6;
	at.y += 0.25 * t - 0.16 * t * t;
	at.xz += sprayPush * sprayWind * t * a * 0.25;
	turn += t * ( look.z - 0.5 );
	corner *= look.y * ( 0.34 + 0.66 * sqrt( a ) );
} else {
	at += going.xyz * t;
	at.y = max( at.y - 4.905 * t * t, born.y - 0.12 );
	turn += t * ( 6.0 + 14.0 * look.z );
	corner *= look.y * ( look.x > 1.5 ? vec2( 0.16, 1.0 ) : vec2( 1.0, 0.72 ) );
}
corner = mat2( cos( turn ), sin( turn ), - sin( turn ), cos( turn ) ) * corner;
vec4 mvPosition = viewMatrix * vec4( at, 1.0 );
mvPosition.xy += corner * live;
gl_Position = projectionMatrix * mvPosition;
vPiece = position.xy * 2.0;
vLook = look;
vTint = tint;
// (None right at the eye, which would be as wide as the picture.)
vFade = live * smoothstep( 0.8, 2.5, - mvPosition.z ) * ( look.x < 0.5 ? smoothstep( 0.0, 0.08, a ) * ( 1.0 - a ) * ( 1.0 - a * 0.4 ) : 1.0 - smoothstep( 0.75, 1.0, a ) );` );
		shader.fragmentShader = shader.fragmentShader
			.replace( '#include <common>', `#include <common>
uniform float sprayNight;
varying vec2 vPiece;
varying float vFade;
flat varying vec3 vLook;
varying vec3 vTint;
float sprayHash( vec2 p ) { return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 ); }
float sprayNoise( vec2 p ) {
	vec2 i = floor( p ), f = fract( p );
	f = f * f * ( 3.0 - 2.0 * f );
	return mix( mix( sprayHash( i ), sprayHash( i + vec2( 1.0, 0.0 ) ), f.x ), mix( sprayHash( i + vec2( 0.0, 1.0 ) ), sprayHash( i + vec2( 1.0, 1.0 ) ), f.x ), f.y );
}` )
			.replace( '#include <opaque_fragment>', `
float r = length( vPiece );
if ( vLook.x < 0.5 ) {
	float torn = sprayNoise( vPiece * 2.3 + vLook.z * 41.0 ) * 0.65 + sprayNoise( vPiece * 5.5 + vLook.z * 73.0 ) * 0.35;
	diffuseColor.a = ( 1.0 - smoothstep( 0.15, 1.0, r + ( torn - 0.5 ) * 0.55 ) ) * vFade * 0.85;
	outgoingLight = vTint * ( 0.84 + 0.22 * vPiece.y + 0.16 * ( torn - 0.5 ) );
} else {
	float edge = vLook.x > 1.5 ? 1.0 : 0.72 + 0.28 * sprayNoise( vec2( atan( vPiece.y, vPiece.x ) * 1.6 + vLook.z * 50.0, vLook.z * 9.0 ) );
	diffuseColor.a = ( 1.0 - smoothstep( edge - 0.18, edge, vLook.x > 1.5 ? abs( vPiece.y ) : r ) ) * vFade;
	outgoingLight = vTint * ( 0.72 + 0.5 * sprayNoise( vPiece * 2.0 + vLook.z * 31.0 ) );
}
outgoingLight *= 1.0 - 0.8 * sprayNight;
#include <opaque_fragment>` );

	};
	made.customProgramCacheKey = () => 'city-ground-spray';
	return made;

}

export function createGroundSpray( scene, random = Math.random ) {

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
	const born = attribute( 'born', 4 ), going = attribute( 'going', 4 ), look = attribute( 'look', 3 ), tint = attribute( 'tint', 3 ), all = [ born, going, look, tint ];
	// (Every one long spent.)
	for ( let i = 0; i < POOL; i ++ ) born.array[ i * 4 + 3 ] = - 1e3, going.array[ i * 4 + 3 ] = 1;
	geometry.instanceCount = POOL;
	const mesh = new Mesh( geometry, material( time ) );
	mesh.name = 'ground spray';
	mesh.frustumCulled = false;
	mesh.renderOrder = 2;
	mesh.userData.flat = mesh.userData.clear = true;
	scene.add( mesh );

	let next = 0, fresh = false, until = 0.5, up = true, fall = 0;
	const due = { puffs: 0, lumps: 0, blades: 0 };
	const near = ( a, b ) => a + ( b - a ) * random(), about = by => ( random() - 0.5 ) * by;

	// One piece at ( e, y, n ), going ( ve, vy, vn ) m/s for `life` seconds.
	const piece = ( what, e, y, n, ve, vy, vn, life, size, [ r, g, b ], shade = 1 ) => {

		const i = next;
		next = ( next + 1 ) % POOL;
		born.array.set( [ - e, y, n, time.value ], i * 4 );
		going.array.set( [ - ve, vy, vn, life ], i * 4 );
		look.array.set( [ what, size, random() ], i * 3 );
		tint.array.set( [ r * shade, g * shade, b * shade ], i * 3 );
		until = Math.max( until, time.value + life );
		fresh = true;

	};

	// Thrown off at ( e, y, n ): back along ( be, bn ) and up, on top of some of the ride's own way ( ve, vn ).
	const puff = ( family, kind, e, y, n, be, bn, ve, vn, force ) => {

		const snow = family === 'snow', colour = snow ? SNOW : family === 'sod' ? EARTH : DUSTS[ kind ] ?? DUSTS.bare;
		const back = near( 0.5, 2.5 ) * force, keep = snow ? 0.45 : 0.3;
		piece( PUFF, e + about( 0.25 ), y + near( 0.05, 0.25 ), n + about( 0.25 ), ve * keep + be * back + about( 1.6 ), near( 0.9, snow ? 4.6 : 3.3 ) * force, vn * keep + bn * back + about( 1.6 ),
			snow ? near( 0.7, 1.4 ) : near( 1.1, 2.3 ), ( snow ? near( 1.0, 2.5 ) : family === 'sod' ? near( 0.5, 1 ) : near( 1.4, 3.3 ) ) * ( 0.6 + 0.4 * force ), colour, near( 0.92, 1.06 ) );

	};
	const lump = ( family, kind, e, y, n, be, bn, ve, vn, force ) => {

		const snow = family === 'snow', sod = family === 'sod', back = near( 1, 5 ) * force;
		// (A clod's earth on one side and grass on the other.)
		const colour = snow ? SNOW : sod ? random() < 0.3 ? GRASS : EARTH : DUSTS[ kind ] ?? DUSTS.bare;
		piece( LUMP, e, y + 0.06, n, ve * 0.5 + be * back + about( 2.4 ), near( 1.4, 4.6 ) * force, vn * 0.5 + bn * back + about( 2.4 ), near( 0.6, 1.1 ), snow ? near( 0.05, 0.16 ) : sod ? near( 0.06, 0.2 ) : near( 0.03, 0.085 ), colour, snow ? near( 0.7, 1 ) : sod ? near( 0.6, 1.15 ) : near( 0.3, 0.6 ) );

	};
	const blade = ( kind, e, y, n, be, bn, ve, vn, force ) => {

		const back = near( 0.5, 4 ) * force;
		piece( BLADE, e + about( 0.3 ), y + 0.08, n + about( 0.3 ), ve * 0.5 + be * back + about( 2.6 ), near( 1.5, 4.2 ) * force, vn * 0.5 + bn * back + about( 2.6 ), near( 0.7, 1.2 ), near( 0.1, 0.22 ), /scrub|crop|tundra/.test( kind ) || random() < 0.15 ? STRAW : GRASS, near( 0.7, 1.3 ) );

	};

	return {
		mesh, born,
		// `driver`: the ride, null when there's none on the ground to throw any; `family`, `kind`: what it's on (gravel.js's familyOf), null on a street.
		update( dt, { driver = null, family = null, kind = null } = {} ) {

			const step = Math.min( dt, 0.1 );
			time.value += step;
			if ( driver && family ) {

				const h = ( driver.course ?? driver.heading ) * Math.PI / 180, speed = driver.speed || 0, v = Math.abs( speed ), sign = speed < 0 ? - 1 : 1;
				const ve = Math.sin( h ) * speed, vn = Math.cos( h ) * speed, be = - Math.sin( h ) * sign, bn = - Math.cos( h ) * sign;
				const f = driver.heading * Math.PI / 180, fe = Math.sin( f ), fn = Math.cos( f ), calm = SHARE * ( driver.effects?.calm ? 0.5 : 1 );
				const wheels = driver.spec?.bike ? [ 0 ] : [ - 1, 1 ], width = ( driver.width ?? 1.8 ) * 0.4, rear = ( driver.rear ?? 2 ) - ( driver.length ?? 4 ) * 0.2, low = driver.y - Math.sin( driver.pitch || 0 ) * rear;
				if ( driver.grounded ) {

					const slide = Math.min( 1, Math.max( driver.sliding || 0, driver.drifting ? 0.9 : 0, driver.wheelspin || 0, ( driver.overGrip || 0 ) * 0.7 ) );
					const rate = thrown( family, speed, slide ), force = 0.45 + 0.4 * Math.min( 1, v / FULL ) + 0.35 * slide;
					for ( const [ what, throws ] of [ [ 'puffs', puff ], [ 'lumps', lump ], [ 'blades', null ] ] ) {

						due[ what ] = rate[ what ] ? due[ what ] + rate[ what ] * step * calm : 0;
						for ( ; due[ what ] >= 1; due[ what ] -- ) for ( const side of wheels ) {

							const s = side * width + about( 0.2 ), e = driver.east - fe * rear + fn * s, n = driver.north - fn * rear - fe * s;
							if ( throws ) throws( family, kind, e, low, n, be, bn, ve, vn, force );
							else blade( kind ?? '', e, low, n, be, bn, ve, vn, force );

						}

					}

					// Down out of a jump: a ring of it, out from under.
					if ( ! up && fall < - 3 ) {

						const hard = Math.min( 1, - fall / 14 ), many = Math.round( ( 14 + 26 * hard ) * calm );
						for ( let i = 0; i < many; i ++ ) {

							const a = i / many * Math.PI * 2, oe = Math.sin( a ), on = Math.cos( a ), e = driver.east + oe * width * 2, n = driver.north + on * width * 2, out = 0.9 + 0.8 * hard;
							puff( family, kind, e, driver.y, n, oe * 2.2, on * 2.2, ve, vn, out );
							if ( i % 2 ) lump( family, kind, e, driver.y, n, oe, on, ve, vn, out );
							else if ( family === 'sod' ) blade( kind ?? '', e, driver.y, n, oe, on, ve, vn, out );

						}

					}

				}

			} else due.puffs = due.lumps = due.blades = 0;
			if ( driver ) { up = driver.grounded; fall = driver.grounded ? 0 : driver.vy ?? 0; } else up = true;
			if ( fresh ) { for ( const a of all ) a.needsUpdate = true; fresh = false; }
			// (Nothing of it in the air: not drawn. At first it is, so that it's ready.)
			mesh.visible = time.value <= until;

		},
		dispose() {

			mesh.removeFromParent();
			geometry.dispose();
			mesh.material.dispose();

		},
	};

}
