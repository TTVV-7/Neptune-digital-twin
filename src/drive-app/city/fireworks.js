import { clockOf, dropAt, HUE, points, RANDOM } from './new-year.js';

// New Year's Eve in every city: fireworks high over the roofs all round, at the same moments Times Square's ball
// has its own (new-year.js: ten minutes from midnight, and a few after each hour of the last day, for it's midnight
// somewhere), by the player's own clock. `?newyear=-70` in the address: as if it were ten seconds past midnight.
// One draw of points, moved by the vertex shader, and made only while they're going off.

const TOUCH = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
// Each shell's sparks, each of them drawn again TAIL - 1 times a moment behind itself, for its streak.
export const SHELLS = TOUCH ? 22 : 44, SPARKS = TOUCH ? 56 : 100, TAIL = 4;
const ROOM = 900;	// m: the square of sky they're spread over, which goes with whoever's looking

function show( clock, power, tall, base ) {

	const count = SHELLS * SPARKS * TAIL, shell = new Float32Array( count * 3 ), way = new Float32Array( count * 3 );
	for ( let i = 0; i < count; i ++ ) {

		const spark = Math.floor( i / TAIL ), y = 1 - 2 * ( ( spark % SPARKS ) + 0.5 ) / SPARKS, r = Math.sqrt( 1 - y * y ), a = spark * 2.39996, own = Math.abs( Math.sin( spark * 78.233 ) * 43758.5453 ) % 1, out = 0.86 + own * 0.14;
		shell.set( [ Math.floor( spark / SPARKS ), own, i % TAIL ], i * 3 );
		way.set( [ Math.cos( a ) * r * out, y * out, Math.sin( a ) * r * out ], i * 3 );

	}

	return points( 'city fireworks', [ [ 'shell', 3, shell ], [ 'way', 3, way ] ], { clock, power, tall, base }, `uniform float clock, power, tall, base;
attribute vec3 shell;
attribute vec3 way;
varying vec4 vShow;
${ HUE }${ RANDOM }void main() {
	float id = shell.x, period = 2.9 + 1.5 * dice( id, 1.0 ), turn = clock / period + dice( id, 2.0 ), n = floor( turn ), s = fract( turn ) * period;
	// (Where this one goes up: a fixed place on the ground, the nearest of its copies every ${ ROOM } m.)
	vec2 spot = vec2( dice( id, n + 3.0 ), dice( id, n + 5.0 ) ) * ${ ROOM }.0;
	vec2 off = mod( spot - cameraPosition.xz, ${ ROOM }.0 ) - ${ ROOM / 2 }.0;
	// (Never right overhead, where nobody driving could see it.)
	off *= max( 1.0, 220.0 / max( length( off ), 1.0 ) );
	spot = off + cameraPosition.xz;
	float top = base + 65.0 + 100.0 * dice( id, n + 4.0 ), wide = 38.0 + 34.0 * dice( id, n + 6.0 ), kind = dice( id, n + 7.0 );
	// (shell.z: how far back along its streak this point is.)
	float b = s - 1.1 - shell.z * 0.07;
	vec3 at = b < 0.0
		? vec3( spot.x, mix( base + 20.0, top, 1.0 - b * b / 1.21 ) - shell.y * 9.0, spot.y )
		: vec3( spot.x, top, spot.y ) + way * wide * ( 1.0 - exp( -2.4 * b ) ) - vec3( 0.0, 3.6 * b * b, 0.0 );
	vec3 paint = kind < 0.2 ? vec3( 1.0, 0.72, 0.28 ) : kind < 0.35 ? vec3( 0.95, 0.96, 1.0 ) : hue( dice( id, n + 8.0 ) );
	if ( kind > 0.7 && fract( shell.y * 5.0 ) > 0.5 ) paint = vec3( 1.0, 0.86, 0.5 );
	float left = ( 1.0 - 0.22 * shell.z ) * ( b < 0.0 ? ( shell.y < 0.25 ? 0.8 : 0.0 ) : exp( -1.0 * b ) * ( b > 1.1 ? 0.35 + 1.3 * step( 0.5, dice( shell.y * 97.0, floor( clock * 17.0 ) ) ) : 1.0 ) );
	// (Fewer of them as it dies down.)
	float up = step( dice( id, 9.0 ), power );
	vShow = vec4( mix( paint, vec3( 1.0 ), b >= 0.0 ? exp( -7.0 * b ) : 0.3 ), left * up * smoothstep( period - 1.1, period - 1.7, b ) );
	vec4 v = viewMatrix * vec4( at, 1.0 );
	gl_Position = projectionMatrix * v;
	gl_PointSize = vShow.a < 0.01 ? 0.0 : clamp( 3.2 * projectionMatrix[ 1 ][ 1 ] * tall * 0.5 / -v.z, 3.0, 22.0 ) * ( 1.0 - 0.17 * shell.z );
}`, `varying vec4 vShow;
void main() {
	float r = length( gl_PointCoord - 0.5 ) * 2.0;
	if ( r > 1.0 || vShow.a < 0.01 ) discard;
	gl_FragColor = vec4( vShow.rgb * ( 0.7 + 1.5 * exp( -7.0 * r * r ) ), vShow.a * ( 1.0 - r * r ) );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`, true, count );

}

/** @param now another clock, for the tests */
export function createFireworks( scene, { now = clockOf } = {} ) {

	const clock = { value: 0 }, power = { value: 0 }, tall = { value: 900 }, base = { value: 0 };
	let works = null;
	return {
		get on() { return !! works; },
		/** @param ground the height under whoever's looking; off: somewhere with no show (no city, or a natural wonder) */
		update( dt, ground = 0, off = false ) {

			const party = off ? 0 : dropAt( now() ).party;
			if ( party <= 0 ) {

				if ( works ) { scene.remove( works ); works.geometry.dispose(); works.material.dispose(); works = null; }
				return;

			}

			// (Eased, so a hill driven up doesn't jerk the whole sky; but not after a jump across the map, or
			// down from a drop-in high up.)
			base.value = works && Math.abs( ground - base.value ) < 60 ? base.value + ( ground - base.value ) * Math.min( 1, dt * 0.3 ) : ground;
			if ( ! works ) scene.add( works = show( clock, power, tall, base ) );
			clock.value = ( clock.value + dt ) % 3600;
			power.value = party;
			if ( typeof innerHeight !== 'undefined' ) tall.value = innerHeight * Math.min( 2, globalThis.devicePixelRatio ?? 1 );

		},
	};

}
