import { BoxGeometry, BufferAttribute, BufferGeometry, Color, CustomBlending, CylinderGeometry, Group, IcosahedronGeometry, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, OneFactor, OneMinusSrcAlphaFactor, Points, ShaderMaterial, Sphere, SrcAlphaFactor, Vector3, ZeroFactor } from 'three';
import { NIGHT } from './lighting.js';
import { runs } from './turning.js';

// The New Year's Eve ball over Times Square, on its pole on the roof of the tower at the bottom of the square, the year in
// bulbs under it. It's up there all year, its crystals changing colour. On the last day of the year it comes down the pole in
// the last minute of every hour, for it's midnight somewhere on each of them (and last of all where the player is), the bulbs
// counting the seconds; then fireworks and paper. `?newyear=20` in the address: as if the last minute of the year began 20 s on.

const TOUCH = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
const TOP = 133.5, LOW = 118.6, BALL = 3.1, PITCH = 0.56, NUMBERS = 112.2;
const PARTY = 210, MIDNIGHT = 600, CLIMB = 60;

/**
 * What the ball does at a moment (the player's own clock).
 * @returns high (1: at the top of its pole, 0: down), left (seconds to go, 0 when it isn't counting), party (0 to 1), said (what the bulbs say)
 */
export function dropAt( now = new Date() ) {

	const month = now.getMonth(), day = now.getDate(), last = month === 11 && day === 31, first = month === 0 && day === 1 && now.getHours() === 0;
	const year = now.getFullYear() + ( month === 11 && day >= 26 ? 1 : 0 ), s = now.getMinutes() * 60 + now.getSeconds() + now.getMilliseconds() / 1000;
	const still = { high: 1, left: 0, party: 0, said: `${ year }` };
	if ( last && s >= 3540 ) { const left = 3600 - s; return { high: left / 60, left, party: 0, said: `${ Math.ceil( left ) }` }; }
	// (The hour it's just come down for: the day's own first one began before the day did.)
	const long = first ? MIDNIGHT : last && now.getHours() > 0 ? PARTY : 0;
	if ( s >= long + CLIMB || ! long ) return still;
	return { ...still, high: Math.max( 0, ( s - long ) / CLIMB ), party: Math.min( 1, Math.max( 0, ( long - s ) / 20 ) ) };

}

// Figures of bulbs, five across and seven up, a row a number from the top.
const FIGURES = {
	0: [ 14, 17, 17, 17, 17, 17, 14 ], 1: [ 4, 12, 4, 4, 4, 4, 14 ], 2: [ 14, 17, 1, 6, 8, 16, 31 ], 3: [ 14, 17, 1, 6, 1, 17, 14 ], 4: [ 2, 6, 10, 18, 31, 2, 2 ],
	5: [ 31, 16, 30, 1, 1, 17, 14 ], 6: [ 6, 8, 16, 30, 17, 17, 14 ], 7: [ 31, 1, 2, 4, 8, 8, 8 ], 8: [ 14, 17, 17, 14, 17, 17, 14 ], 9: [ 14, 17, 17, 15, 1, 2, 12 ],
};

/** Which of the four figures' bulbs are lit (35 each, left to right, from the top), what's said in the middle of them. */
export function bulbsFor( said ) {

	const lit = new Uint8Array( 140 ), from = Math.floor( ( 4 - said.length ) / 2 );
	[ ...said ].forEach( ( c, i ) => FIGURES[ c ]?.forEach( ( row, y ) => { for ( let x = 0; x < 5; x ++ ) if ( row >> ( 4 - x ) & 1 ) lit[ ( from + i ) * 35 + y * 5 + x ] = 1; } ) );
	return lit;

}

export const HUE = 'vec3 hue( float h ) { return clamp( abs( mod( h * 6.0 + vec3( 0.0, 4.0, 2.0 ), 6.0 ) - 3.0 ) - 1.0, 0.0, 1.0 ); }\n';

// Its crystals: five hundred flat panes, each lit in its own colour, four ways of changing them one after another.
function crystals( clock ) {

	const geometry = new IcosahedronGeometry( BALL, TOUCH ? 3 : 4 ).toNonIndexed(), p = geometry.attributes.position, pane = new Float32Array( p.count * 4 );
	for ( let i = 0; i < p.count; i += 3 ) {

		const m = [ 0, 1, 2 ].map( a => ( p.array[ i * 3 + a ] + p.array[ i * 3 + 3 + a ] + p.array[ i * 3 + 6 + a ] ) / 3 / BALL ), own = Math.abs( Math.sin( i * 12.9898 + 4.1 ) * 43758.5453 ) % 1;
		for ( let k = 0; k < 3; k ++ ) pane.set( [ ...m, own ], ( i + k ) * 4 );

	}

	geometry.setAttribute( 'pane', new BufferAttribute( pane, 4 ) );
	geometry.computeVertexNormals();
	const material = new MeshStandardMaterial( { color: 0xb9c8d8, roughness: 0.16, metalness: 0.35, flatShading: true } );
	material.onBeforeCompile = shader => {

		Object.assign( shader.uniforms, { ballTime: clock, ballDark: NIGHT } );
		shader.vertexShader = 'attribute vec4 pane;\nvarying vec4 vPane;\n' + shader.vertexShader.replace( '#include <begin_vertex>', '#include <begin_vertex>\n\tvPane = pane;' );
		shader.fragmentShader = `uniform float ballTime, ballDark;\nvarying vec4 vPane;\n${ HUE }` + shader.fragmentShader.replace( '#include <emissivemap_fragment>', `#include <emissivemap_fragment>
	{
		float round_ = atan( vPane.z, vPane.x ) / 6.2832, part = mod( ballTime / 9.0, 4.0 ), own = fract( vPane.w * 7.0 + ballTime * 0.35 );
		vec3 a = hue( vPane.y * 0.45 + ballTime * 0.09 ), b = hue( round_ * 2.0 + vPane.y * 0.6 + ballTime * 0.12 );
		vec3 c = mix( vec3( 0.08, 0.22, 1.0 ), vec3( 0.9, 0.95, 1.0 ), step( 0.62, own ) ), d = mix( vec3( 1.0, 0.5, 0.06 ), vec3( 1.0, 0.92, 0.7 ), step( 0.55, fract( round_ * 6.0 + ballTime * 0.25 ) ) );
		vec3 now_ = part < 1.0 ? a : part < 2.0 ? c : part < 3.0 ? b : d, next_ = part < 1.0 ? c : part < 2.0 ? b : part < 3.0 ? d : a;
		vec3 pane_ = mix( now_, next_, smoothstep( 0.86, 1.0, fract( part ) ) ) * ( 0.55 + 0.45 * vPane.w );
		pane_ += vec3( 1.0 ) * step( 0.975, fract( sin( vPane.w * 91.7 + floor( ballTime * 7.0 ) * 3.17 ) * 437.5 ) ) * 1.6;
		totalEmissiveRadiance += pane_ * mix( 0.55, 1.35, ballDark );
	}` );

	};
	material.customProgramCacheKey = () => 'new-year-ball';
	return new Mesh( geometry, material );

}

// (`added`: light on top of the picture; else paint over it. Neither touches its alpha, which says where the water mirrors: water.js.)
export const points = ( name, attributes, uniforms, vertexShader, fragmentShader, added, count ) => {

	const geometry = new BufferGeometry();
	geometry.setAttribute( 'position', new BufferAttribute( new Float32Array( count * 3 ), 3 ) );
	for ( const [ key, size, array ] of attributes ) geometry.setAttribute( key, new BufferAttribute( array, size ) );
	const made = new Points( geometry, new ShaderMaterial( { uniforms, vertexShader, fragmentShader, transparent: true, depthWrite: false, blending: CustomBlending, blendSrc: SrcAlphaFactor, blendDst: added ? OneFactor : OneMinusSrcAlphaFactor, blendSrcAlpha: ZeroFactor, blendDstAlpha: OneFactor } ) );
	made.name = name;
	made.frustumCulled = false;
	made.raycast = () => {};
	return made;

};

export const RANDOM = 'float dice( float a, float b ) { return fract( sin( a * 127.1 + b * 311.7 ) * 43758.5453 ); }\n';

// Fireworks from the roofs round it: each shell climbs, bursts and falls, over and over from another place, all by the clock.
function fireworks( clock, power, tall ) {

	const SHELLS = TOUCH ? 7 : 12, SPARKS = TOUCH ? 70 : 130, count = SHELLS * SPARKS, shell = new Float32Array( count * 2 ), way = new Float32Array( count * 3 );
	for ( let i = 0; i < count; i ++ ) {

		const y = 1 - 2 * ( ( i % SPARKS ) + 0.5 ) / SPARKS, r = Math.sqrt( 1 - y * y ), a = i * 2.39996, own = Math.abs( Math.sin( i * 78.233 ) * 43758.5453 ) % 1;
		shell.set( [ Math.floor( i / SPARKS ), own ], i * 2 );
		way.set( [ Math.cos( a ) * r * ( 0.86 + own * 0.14 ), y * ( 0.86 + own * 0.14 ), Math.sin( a ) * r * ( 0.86 + own * 0.14 ) ], i * 3 );

	}

	return points( 'fireworks', [ [ 'shell', 2, shell ], [ 'way', 3, way ] ], { clock, power, tall }, `uniform float clock, power, tall;
attribute vec2 shell;
attribute vec3 way;
varying vec4 vShow;
${ HUE }${ RANDOM }void main() {
	float id = shell.x, period = 3.0 + 1.4 * dice( id, 1.0 ), turn = clock / period + dice( id, 2.0 ), n = floor( turn ), s = fract( turn ) * period;
	vec3 burst = vec3( ( dice( id, n + 3.0 ) - 0.5 ) * 150.0, 138.0 + 62.0 * dice( id, n + 4.0 ), ( dice( id, n + 5.0 ) - 0.5 ) * 150.0 );
	float b = s - 0.95, wide = 22.0 + 16.0 * dice( id, n + 6.0 ), kind = dice( id, n + 7.0 );
	vec3 at = b < 0.0
		? vec3( burst.x, mix( 60.0, burst.y, 1.0 - b * b / 0.9025 ) - shell.y * 7.0, burst.z )
		: burst + way * wide * ( 1.0 - exp( -2.4 * b ) ) - vec3( 0.0, 3.6 * b * b, 0.0 );
	vec3 paint = kind < 0.2 ? vec3( 1.0, 0.72, 0.28 ) : kind < 0.35 ? vec3( 0.95, 0.96, 1.0 ) : hue( dice( id, n + 8.0 ) );
	// (Two colours in some, and the ends of them crackling.)
	if ( kind > 0.7 && fract( shell.y * 5.0 ) > 0.5 ) paint = vec3( 1.0, 0.86, 0.5 );
	float left = b < 0.0 ? ( shell.y < 0.25 ? 0.8 : 0.0 ) : exp( -1.25 * b ) * ( b > 1.1 ? 0.35 + 1.3 * step( 0.5, dice( shell.y * 97.0, floor( clock * 17.0 ) ) ) : 1.0 );
	float up = step( dice( id, n + 9.0 ), power );
	vShow = vec4( mix( paint, vec3( 1.0 ), b >= 0.0 ? exp( -7.0 * b ) : 0.3 ), left * up * smoothstep( period - 0.95, period - 1.5, b ) );
	vec4 v = modelViewMatrix * vec4( at, 1.0 );
	gl_Position = projectionMatrix * v;
	gl_PointSize = vShow.a < 0.01 ? 0.0 : clamp( 1.25 * projectionMatrix[ 1 ][ 1 ] * tall * 0.5 / -v.z, 1.8, 26.0 );
}`, `varying vec4 vShow;
void main() {
	float r = length( gl_PointCoord - 0.5 ) * 2.0;
	if ( r > 1.0 || vShow.a < 0.01 ) discard;
	gl_FragColor = vec4( vShow.rgb * ( 0.7 + 1.5 * exp( -7.0 * r * r ) ), vShow.a * ( 1.0 - r * r ) );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`, true, count );

}

// And paper coming down over the square: a box of it that goes with whoever's looking.
function confetti( clock, power, tall ) {

	const count = TOUCH ? 420 : 1100, own = new Float32Array( count * 4 );
	for ( let i = 0; i < count * 4; i ++ ) own[ i ] = Math.abs( Math.sin( i * 12.9898 + 1.7 ) * 43758.5453 ) % 1;
	return points( 'confetti', [ [ 'own', 4, own ] ], { clock, power, tall, dark: NIGHT }, `uniform float clock, power, tall, dark;
attribute vec4 own;
varying vec3 vPaint;
varying vec2 vTurn;
${ HUE }void main() {
	vec3 room = vec3( 56.0, 34.0, 56.0 ), at = own.xyz * room + vec3( sin( clock * 0.7 + own.w * 40.0 ) * 1.6, - clock * ( 1.5 + own.w * 1.3 ), cos( clock * 0.6 + own.x * 40.0 ) * 1.6 );
	at = mod( at - cameraPosition, room ) - room * 0.5 + cameraPosition + vec3( 0.0, 5.0, 0.0 );
	vTurn = vec2( 0.25 + 0.75 * abs( sin( clock * ( 3.0 + own.y * 4.0 ) + own.x * 30.0 ) ), clock * ( own.z - 0.5 ) * 6.0 + own.w * 6.0 );
	vPaint = mix( hue( floor( own.w * 7.0 ) / 7.0 ), vec3( 1.0 ), 0.12 + 0.3 * step( 0.8, own.y ) ) * mix( 0.9, 0.62, dark ) * ( 0.55 + 0.45 * vTurn.x );
	vec4 v = viewMatrix * vec4( at, 1.0 );
	gl_Position = projectionMatrix * v;
	gl_PointSize = own.x > power || v.z > -0.6 ? 0.0 : clamp( 0.17 * projectionMatrix[ 1 ][ 1 ] * tall * 0.5 / -v.z, 1.5, 34.0 );
}`, `varying vec3 vPaint;
varying vec2 vTurn;
void main() {
	vec2 q = gl_PointCoord - 0.5;
	q = mat2( cos( vTurn.y ), sin( vTurn.y ), - sin( vTurn.y ), cos( vTurn.y ) ) * q;
	if ( abs( q.x ) > 0.36 * vTurn.x || abs( q.y ) > 0.3 ) discard;
	gl_FragColor = vec4( vPaint, 1.0 );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`, false, count );

}

// (Asked for in the address, for a look at it on any day: how far this clock is ahead of the player's own.)
const asked = typeof location === 'undefined' ? NaN : parseFloat( new URLSearchParams( location.search ).get( 'newyear' ) );
let ahead = null;
export function clockOf() {

	if ( ! Number.isFinite( asked ) ) return new Date();
	ahead ??= new Date( new Date().getFullYear(), 11, 31, 23, 59, 0 ).getTime() - asked * 1000 - Date.now();
	return new Date( Date.now() + ahead );

}

/**
 * The ball, its pole and its year.
 * @param landmark { east, north, heading (radians), y: the ground's } of the tower
 * @param options now: another clock, for the tests
 */
export function newYearsBall( { east, north, heading, y }, { now = clockOf } = {} ) {

	const group = new Group(), clock = { value: 0 }, power = { value: 0 }, tall = { value: 900 };
	group.name = 'new year';
	group.position.set( - east, y, north );
	// (+x up the square, as the tower's own drawing has it.)
	group.rotation.y = Math.PI + Math.atan2( Math.cos( heading ), Math.sin( heading ) );
	const steel = new MeshStandardMaterial( { color: 0xaab1b6, roughness: 0.4, metalness: 0.6 } ), dark = new MeshStandardMaterial( { color: 0x1b1d20, roughness: 0.7 } );
	const put = ( geometry, material, x, h, z ) => { const mesh = new Mesh( geometry, material ); mesh.position.set( x, h, z ); group.add( mesh ); return mesh; };
	put( new CylinderGeometry( 0.2, 0.34, TOP + 5 - 110, 8 ), steel, - 1, ( TOP + 5 + 110 ) / 2, 0 );
	put( new CylinderGeometry( 2.6, 2.2, 1.2, 12 ), steel, - 1, 114, 0 );
	for ( const [ x, z ] of [ [ 1.6, 0 ], [ - 2.3, 2.25 ], [ - 2.3, - 2.25 ] ] ) { const leg = put( new CylinderGeometry( 0.1, 0.14, 7.4, 6 ), steel, - 1 + x * 0.55, 117.2, z * 0.55 ); leg.rotation.set( - z * 0.13, 0, x * 0.13 ); }

	const ball = crystals( clock );
	ball.position.set( - 1, TOP, 0 );
	group.add( ball );
	const halo = points( 'halo', [], { clock, tall, dark: NIGHT }, `uniform float clock, tall, dark;
varying vec3 vPaint;
${ HUE }void main() { vec4 v = modelViewMatrix * vec4( position, 1.0 ); gl_Position = projectionMatrix * v; vPaint = mix( hue( clock * 0.09 ), vec3( 1.0, 0.9, 0.75 ), 0.45 ) * dark; gl_PointSize = dark < 0.02 ? 0.0 : clamp( 21.0 * projectionMatrix[ 1 ][ 1 ] * tall * 0.5 / -v.z, 4.0, 240.0 ); }`, `varying vec3 vPaint;
void main() { float r = length( gl_PointCoord - 0.5 ) * 2.0; if ( r > 1.0 ) discard; gl_FragColor = vec4( vPaint, 0.42 * pow( 1.0 - r, 2.2 ) );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`, true, 1 );
	ball.add( halo );

	// The year in bulbs: up the square from the front of the roof, down it from the back.
	const wide = 23 * PITCH, bulb = new IcosahedronGeometry( PITCH * 0.4, 0 ), bulbs = new InstancedMesh( bulb, new MeshBasicMaterial( { color: 0xffffff } ), 280 ), m = new Matrix4(), on = new Color( 1.7, 1.5, 1.1 ), off = new Color( 0.05, 0.055, 0.065 ), paint = new Color();
	for ( const [ side, x, z ] of [ [ 1, 9.2, 1.7 ], [ - 1, - 11.2, - 0.8 ] ] ) {

		put( new BoxGeometry( 0.18, 7 * PITCH + 0.7, wide + 0.5 ), dark, x - side * 0.3, NUMBERS + 3.5 * PITCH, z );
		for ( const e of [ - 1, 0, 1 ] ) put( new BoxGeometry( 0.2, 2.4, 0.2 ), steel, x - side * 0.5, NUMBERS - 1.3, z + e * wide * 0.4 );
		// (Read from outside: the first figure's on the reader's left, which is to +z for whoever looks back down the square.)
		for ( let i = 0; i < 140; i ++ ) bulbs.setMatrixAt( ( side < 0 ? 140 : 0 ) + i, m.makeTranslation( x, NUMBERS + ( 6.5 - Math.floor( i % 35 / 5 ) ) * PITCH, z + side * ( wide / 2 - ( Math.floor( i / 35 ) * 6 + i % 5 + 0.5 ) * PITCH ) ) );

	}

	bulbs.name = 'bulbs';
	bulbs.boundingSphere = new Sphere( new Vector3( - 1, NUMBERS + 2, 0 ), 16 );
	group.add( bulbs );
	const show = said => { const lit = bulbsFor( said ); for ( let i = 0; i < 280; i ++ ) bulbs.setColorAt( i, lit[ i % 140 ] ? on : off ); bulbs.instanceColor.needsUpdate = true; };

	let said = '', works = null, paper = null;
	const middle = new Vector3( - east, y + 60, north );
	runs( group, ( dt, camera ) => {

		clock.value = ( clock.value + dt ) % 3600;
		const at = dropAt( now() );
		if ( ball.position.y !== LOW + ( TOP - LOW ) * at.high ) { ball.position.y = LOW + ( TOP - LOW ) * at.high; ball.updateMatrixWorld( true ); }
		if ( said !== at.said ) show( said = at.said );
		if ( typeof innerHeight !== 'undefined' ) tall.value = innerHeight * Math.min( 2, globalThis.devicePixelRatio ?? 1 );
		// (Made when there's something to fire them for, gone again after.)
		power.value = at.party;
		if ( at.party > 0 && ! works ) { group.add( works = fireworks( clock, power, tall ), paper = confetti( clock, power, tall ) ); works.updateMatrixWorld( true ); }
		if ( ! works ) return;
		works.visible = at.party > 0;
		paper.visible = at.party > 0 && !! camera && camera.position.distanceTo( middle ) < 420;
		// (The bulbs run through every colour while it lasts.)
		if ( at.party > 0 ) { const lit = bulbsFor( said ); for ( let i = 0; i < 280; i ++ ) if ( lit[ i % 140 ] ) bulbs.setColorAt( i, paint.setHSL( ( i % 140 / 140 + clock.value * 0.4 ) % 1, 0.75, 0.62 ).multiplyScalar( 1.7 ) ); bulbs.instanceColor.needsUpdate = true; } else show( said );

	} );
	show( said = dropAt( now() ).said );
	return group;

}
