// Your own character's walk (rides/figure-moves.js on rides/figure.js's walker): at every pace the foot that's down
// stays where it was put, no boot goes through the ground, and nothing jumps as it gets going, stops, turns or lands.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { FOLLOW } from '../src/drive-app/foot-follow.js';
import { createMotion, movesOf, strideRate } from '../src/drive-app/rides/figure-moves.js';
import { walker } from '../src/drive-app/rides/figure.js';

const file = name => readFileSync( new URL( `../drive/public/rides/${ name }`, import.meta.url ) );
const moves = movesOf( JSON.parse( file( 'figure-moves.json' ) ) );
globalThis.self ??= globalThis;
const glb = file( 'figure.glb' );
const art = ( await new GLTFLoader().setMeshoptDecoder( MeshoptDecoder ).parseAsync( glb.buffer.slice( glb.byteOffset, glb.byteOffset + glb.length ), '' ) ).scene;
const DT = 1 / 60;

// One walking: go( seconds, state, each ) plays it on, telling `each` where its boots' ankles, heels and toes are.
function someone() {

	const figure = walker( art, { moves } );
	let phase = 0;
	return {
		figure,
		go( seconds, state, each ) {

			for ( let t = 0; t < seconds; t += DT ) {

				phase += strideRate( moves, state.speed ?? 0 ) * DT * Math.PI * 2;
				figure.pose( { phase, ...state }, DT );
				figure.group.updateWorldMatrix( true, true );
				each?.( [ 'L', 'R' ].map( n => new Vector3().setFromMatrixPosition( figure.bone( `foot_${ n }` ).matrixWorld ) ), t );

			}

		},
	};

}

test( 'the strides are as long and as quick as people’s', () => {

	for ( const [ speed, least, most ] of [ [ FOLLOW.stroll, 0.5, 1.1 ], [ FOLLOW.walk, 0.8, 1.25 ], [ FOLLOW.jog, 1.1, 1.6 ], [ FOLLOW.run, 1.3, 2 ] ] ) {

		const rate = strideRate( moves, speed );
		assert.ok( rate > least && rate < most, `${ speed } m/s: ${ rate.toFixed( 2 ) } strides a second` );

	}

	assert.equal( strideRate( moves, 0 ), 0 );

} );

for ( const speed of [ FOLLOW.stroll, FOLLOW.walk, FOLLOW.jog, FOLLOW.run ] ) test( `at ${ speed } m/s the foot that's down stays put, and none goes under`, () => {

	const one = someone();
	one.go( 1.5, { speed } );
	let was = null, slid = 0, down = 0, low = 9;
	one.go( 3, { speed }, feet => {

		for ( let i = 0; i < 2; i ++ ) {

			low = Math.min( low, feet[ i ].y );
			// (Down: flat under it, its ankle as low as it is standing, and not swinging forward. The ground goes back, +z,
			// under it at its speed.)
			const back = was && ( feet[ i ].z - was[ i ].z ) / DT;
			if ( ! was || feet[ i ].y > 0.11 || back < 0 || Math.abs( feet[ i ].z ) > 0.22 ) continue;
			down ++;
			slid += Math.abs( back - speed );

		}

		was = feet;

	} );
	console.log( `# ${ speed }: slides ${ ( slid / down ).toFixed( 2 ) } m/s, down ${ ( down / 360 ).toFixed( 2 ) }, ankle ${ low.toFixed( 3 ) }` );
	assert.ok( down > 20, `down ${ down }` );
	assert.ok( slid / down < 0.2 * speed, `slides at ${ ( slid / down ).toFixed( 2 ) } m/s` );
	assert.ok( low > 0.03, `an ankle at ${ low.toFixed( 3 ) } m` );

} );

test( 'getting going, stopping, turning, jumping and landing: no bone jumps', () => {

	const one = someone(), names = [ 'head', 'hand_L', 'hand_R', 'foot_L', 'foot_R' ].filter( name => one.figure.bone( name ) );
	assert.ok( names.length >= 3 );
	let was = null, most = 0, when = '';
	const watch = what => () => {

		const now = names.map( name => new Vector3().setFromMatrixPosition( one.figure.bone( name ).matrixWorld ) );
		if ( was ) now.forEach( ( at, i ) => {

			const d = at.distanceTo( was[ i ] ) / DT;
			assert.ok( Number.isFinite( d ) );
			if ( d > most ) { most = d; when = `${ names[ i ] }, ${ what }`; }

		} );
		was = now;

	};
	one.go( 1, {}, watch( 'standing' ) );
	// (As quick as on-foot.js gets it going.)
	for ( let speed = 0; speed < 6.5; speed += 0.3 ) one.go( DT, { speed }, watch( 'into a run' ) );
	one.go( 1, { speed: 6.5 }, watch( 'running' ) );
	for ( let speed = 6.5; speed > 0; speed -= 0.5 ) one.go( DT, { speed }, watch( 'stopping' ) );
	one.go( 0.7, { turning: 400 }, watch( 'turning' ) );
	one.go( 0.9, { speed: 3.2, air: 0.7 }, watch( 'in the air' ) );
	one.go( 0.8, { speed: 3.2 }, watch( 'landing' ) );
	one.go( 0.8, { speed: 6.5, slide: 1 }, watch( 'sliding' ) );
	one.go( 0.8, {}, watch( 'up again' ) );
	one.go( 20, {}, watch( 'resting' ) );
	console.log( `# quickest: ${ most.toFixed( 1 ) } m/s, ${ when }` );
	assert.ok( most < 22, `${ most.toFixed( 1 ) } m/s: ${ when }` );

} );

test( 'left standing, it looks round or shakes a leg, and stops as soon as it is off', () => {

	const motion = createMotion( moves, () => 0.5 );
	let seen = 0;
	for ( let t = 0; t < 30; t += DT ) { motion.step( {}, DT ); if ( motion.resting ) seen ++; }
	assert.ok( seen > 60 );
	while ( ! motion.resting ) motion.step( {}, DT );
	for ( let t = 0; t < 0.5; t += DT ) motion.step( { speed: 3, phase: t * 8 }, DT );
	assert.equal( motion.resting, null );

} );

test( 'without the moves it still walks, by sums', () => {

	const plain = walker( art );
	plain.pose( { phase: 1, speed: 1.7 }, DT );
	assert.equal( plain.strideRate, null );

} );
