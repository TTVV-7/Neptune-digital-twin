// The old windmills, drawn, and their sails turned: windmills-plan.js says which stands where, scripts/blender/windmills.py made them.
import { Group, MeshLambertMaterial } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { paintedMaterial } from './bushes.js';
import { Copies } from './district.js';
import { shapesOf } from './statues.js';
import { KINDS, MILLS } from './windmills-plan.js';

const TOUCH = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
const FAR = TOUCH ? 900 : 2400, CELL = 500;
let loading = null, shapes = null, turning = null;
const clock = { value: 0 };

/** The models, fetched the first time a place has one: wait for it before buildWindmills. */
export function loadWindmills() {

	return loading ??= new GLTFLoader().setMeshoptDecoder( MeshoptDecoder ).loadAsync( '/cities/kit/windmills.glb' ).then( ( { scene } ) => shapes = shapesOf( scene ), err => { loading = null; console.warn( 'City Drive: no windmills', err?.message ?? err ); } );

}

// The sails' own paint: turned about their hub by the clock, anticlockwise as you face them, each from where it happens to be.
function turningMaterial() {

	if ( turning ) return turning;
	turning = new MeshLambertMaterial( { vertexColors: true } );
	turning.onBeforeCompile = shader => {

		shader.uniforms.millClock = clock;
		shader.vertexShader = shader.vertexShader
			.replace( '#include <common>', `#include <common>
uniform float millClock;
mat2 millTurn() {
	#ifdef USE_INSTANCING
	float from = instanceMatrix[ 3 ].x * 0.37 + instanceMatrix[ 3 ].z * 0.11;
	#else
	float from = 0.0;
	#endif
	float a = from + millClock * ( 0.8 + 0.25 * sin( from * 3.0 ) );
	return mat2( cos( a ), sin( a ), - sin( a ), cos( a ) );
}` )
			.replace( '#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nobjectNormal.xy = millTurn() * objectNormal.xy;' )
			.replace( '#include <begin_vertex>', '#include <begin_vertex>\ntransformed.xy = millTurn() * transformed.xy;' );

	};

	turning.customProgramCacheKey = () => 'mill sails';
	return turning;

}

/** @param list windmills-plan.js's millsRecord()'s; at( e, n ) the ground's height */
export function buildWindmills( list, at ) {

	const group = new Group(), cells = [], copies = {};
	group.name = 'windmills';
	const lay = ( name, material ) => copies[ name ] ??= new Copies( shapes[ name ], material, CELL );
	if ( shapes ) for ( let i = 0; i < list.length; i += 6 ) {

		const kind = KINDS[ list[ i ] ], x = list[ i + 1 ] / 10, y = list[ i + 2 ] / 10, turn = list[ i + 3 ] / 100, size = list[ i + 4 ] / 100, { r, hub, sails: [ whose, front, wide ] } = MILLS[ kind ];
		if ( ! shapes[ kind ] || ! shapes[ `sails-${ whose }` ] ) continue;
		// (On a slope its doorstep's near the lowest side: its foot goes some way down.)
		const around = [ [ 0, 0 ], [ r, 0 ], [ - r, 0 ], [ 0, r ], [ 0, - r ] ].map( ( [ a, b ] ) => at( x + a * size, y + b * size ) ), up = Math.max( Math.min( ...around ), Math.max( ...around ) - 1.2 * size );
		lay( kind, paintedMaterial() ).add( x, up, y, turn, 0, size, size, size, list[ i + 5 ] );
		lay( `sails-${ whose }`, turningMaterial() ).add( x + Math.sin( turn ) * front * size, up + hub * size, y + Math.cos( turn ) * front * size, turn, 0, size * wide, size * wide, size * wide, 0xffffff );

	}
	for ( const name in copies ) copies[ name ].build( group, cells, ! TOUCH && ! name.startsWith( 'sails' ), FAR );
	for ( const child of group.children ) if ( child.material === turning ) child.onBeforeRender = () => { clock.value = performance.now() / 1000 % 36000; };
	return { group, count: list.length / 6, update( camera ) { for ( const cell of cells ) cell.mesh.visible = Math.hypot( cell.x - camera.x, cell.z - camera.z ) < cell.range + cell.half; } };

}
