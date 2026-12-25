import { BoxGeometry, Color, CylinderGeometry, InstancedBufferAttribute, InstancedBufferGeometry, Float32BufferAttribute, Mesh, MeshLambertMaterial, Sphere, Vector3 } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Copies } from './district.js';
import { box, drum, part } from './rooftops.js';

// What holds the harbour's boats and ships where they lie (harbour.js has where that is):
// - a boat in a marina has a rope from each of its near corners to the float's cleats either side of it,
//   a yellow lead to the power post by it, if there's one, and white fenders down its sides;
// - a container ship at its quay has its bow, stern and spring lines out to bollards on the quay, and
//   a gangway down to it;
// - a freighter at anchor has its chain down into the water.
// A rope is one copy of a strip bent to its sag and turned to the camera as it's drawn, so a square's worth is one draw
// and a rope no more than its two ends. Its boat's end goes up and down with the tide. None of it is solid.

const TOUCH = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
const CELL = 100, BIG_CELL = 1500;
const SMALL_TO = TOUCH ? 45 : 90, FENDERS_TO = TOUCH ? 60 : 130, BIG_TO = TOUCH ? 350 : 800;
const DECK = 0.78;
const ROPES = [ 0xf0ede2, 0xe9e4d0, 0x2c3e5c, 0x33363a, 0xd9ceb0 ], LEAD = 0xe8c52a, HAWSER = 0xd6cba8, CHAIN = 0x3b3633;
const STEEL = 0xb9bec2;

export const rand = ( i, k ) => ( Math.sin( i * 12.9898 + k * 78.233 ) * 43758.5453 % 1 + 1 ) % 1;

/**
 * Where a rope's made fast on a boat: the widest of its model's side `share` of the way from its middle to its bow (1) or
 * its stern (-1), as [ half its width there, how high ] in the model's own metres.
 * @param position the model's vertices ([ x, y, z, ... ], the bow along +z)
 */
export function sideAt( position, share ) {

	let most = 0;
	for ( let i = 2; i < position.length; i += 3 ) most = Math.max( most, Math.abs( position[ i ] ) );
	const z = share * most, reach = most * 0.08;
	let wide = 0, high = 0;
	for ( let i = 0; i < position.length; i += 3 ) if ( Math.abs( position[ i + 2 ] - z ) < reach ) wide = Math.max( wide, Math.abs( position[ i ] ) );
	for ( let i = 0; i < position.length; i += 3 ) if ( Math.abs( position[ i + 2 ] - z ) < reach && Math.abs( position[ i ] ) > wide * 0.97 ) high = Math.max( high, position[ i + 1 ] );
	return [ wide, high, z ];

}

// The strip: `STEPS` long, two points across.
const STEPS = TOUCH ? 5 : 8;
function strip() {

	const spot = [], index = [];
	for ( let i = 0; i <= STEPS; i ++ ) {

		spot.push( i / STEPS, - 1, 0, i / STEPS, 1, 0 );
		if ( i < STEPS ) index.push( i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2 );

	}

	return { spot: new Float32BufferAttribute( spot, 3 ), index };

}

const dot = { value: 0.001 }, tideNow = { value: 0 };
let paint = null;
function ropePaint() {

	if ( paint ) return paint;
	paint = new MeshLambertMaterial( { color: 0xffffff, transparent: true, depthWrite: false } );
	paint.name = 'mooring-lines';
	paint.onBeforeCompile = shader => {

		shader.uniforms.dot_ = dot;
		shader.uniforms.tide_ = tideNow;
		shader.vertexShader = shader.vertexShader
			.replace( '#include <common>', `#include <common>
				attribute vec4 from;
				attribute vec4 to;
				attribute vec3 dye;
				uniform float dot_, tide_;
				varying vec3 vDye;
				varying vec3 vLay;
				// (from.w: how far it hangs at its middle; to.w: how thick it is.)
				vec3 along_( float t ) { return mix( from.xyz + vec3( 0.0, tide_, 0.0 ), to.xyz, t ) - vec3( 0.0, from.w * 4.0 * t * ( 1.0 - t ), 0.0 ); }
			` )
			.replace( '#include <beginnormal_vertex>', `
				vec3 mid_ = ( modelViewMatrix * vec4( along_( position.x ), 1.0 ) ).xyz;
				vec3 way_ = normalize( mat3( modelViewMatrix ) * ( along_( position.x + 0.02 ) - along_( position.x - 0.02 ) ) );
				vec3 out_ = normalize( cross( way_, normalize( - mid_ ) ) );
				vec3 objectNormal = vec3( 0.0, 1.0, 0.0 );` )
			// (Round, as the light has it.)
			.replace( '#include <defaultnormal_vertex>', 'vec3 transformedNormal = normalize( normalize( - mid_ ) + out_ * position.y * 1.3 );' )
			.replace( '#include <begin_vertex>', 'vec3 transformed = along_( position.x );' )
			.replace( '#include <project_vertex>', `#include <project_vertex>
				float wide_ = max( to.w, 1.1 * dot_ * - mvPosition.z );
				vDye = dye;
				vLay = vec3( position.x * distance( from.xyz, to.xyz ) / to.w, position.y, to.w / wide_ );
				mvPosition.xyz += out_ * position.y * wide_ * 0.5;
				gl_Position = projectionMatrix * mvPosition;` );
		shader.fragmentShader = shader.fragmentShader
			.replace( '#include <common>', '#include <common>\nvarying vec3 vDye;\nvarying vec3 vLay;' )
			// (The strands' lay, close up; drawn wider than it is, far off, it's so much the fainter.)
			.replace( '#include <color_fragment>', `#include <color_fragment>
				float turn_ = vLay.x * 0.7 + vLay.y * 0.5;
				diffuseColor.rgb = vDye * mix( 0.85, 0.72 + 0.28 * smoothstep( 0.0, 0.35, abs( fract( turn_ ) - 0.5 ) ), clamp( 1.0 - fwidth( turn_ ) * 1.6, 0.0, 1.0 ) );
				diffuseColor.a *= vLay.z;` );

	};
	paint.customProgramCacheKey = () => 'mooring-lines';
	return paint;

}

// A gangway from ( the foot ) up to ( the ship's rail ), as boxes in the scene's own metres.
function gangway( foot, top ) {

	const long = foot.distanceTo( top ), flat = Math.hypot( top.x - foot.x, top.z - foot.z );
	const parts = [ box( 1.1, 0.12, long, STEEL, 0, 0, 0 ) ];
	for ( const x of [ - 0.52, 0.52 ] ) {

		parts.push( box( 0.05, 0.05, long, 0xe4e7e8, x, 1.02, 0 ), box( 0.04, 0.04, long, 0xe4e7e8, x, 0.56, 0 ) );
		for ( let z = - long / 2 + 0.1; z < long / 2; z += 1.5 ) parts.push( box( 0.05, 0.95, 0.05, 0xe4e7e8, x, 0.1, z ) );

	}

	for ( let z = - long / 2 + 0.3; z < long / 2; z += 0.42 ) parts.push( box( 1, 0.05, 0.07, 0x6f767b, 0, 0.12, z ) );
	return mergeGeometries( parts ).rotateX( - Math.atan2( top.y - foot.y, flat ) ).rotateY( Math.atan2( top.x - foot.x, top.z - foot.z ) )
		.translate( ( foot.x + top.x ) / 2, ( foot.y + top.y ) / 2, ( foot.z + top.z ) / 2 );

}

/**
 * @param group, cells harbour.js's: what's drawn, and the squares it shows by distance
 */
export function createMooringLines( group, cells ) {

	const squares = new Map(), material = new MeshLambertMaterial( { vertexColors: true } );
	const fenders = new Copies( mergeGeometries( [
		part( new CylinderGeometry( 0.1, 0.1, 0.5, 8 ), 0xf4f4f0, 0, - 0.42, 0 ), part( new CylinderGeometry( 0.1, 0.03, 0.09, 8 ).rotateX( Math.PI ), 0x274b7a, 0, - 0.125, 0 ),
		part( new CylinderGeometry( 0.1, 0.03, 0.09, 8 ), 0x274b7a, 0, - 0.715, 0 ), box( 0.02, 0.16, 0.02, 0xe9e4d0, 0, - 0.09, 0 ),
	] ), material, CELL );
	const bollards = new Copies( mergeGeometries( [ drum( 0.55, 0.08, 0x2c2f33, 0, 0, 0, 12 ), drum( 0.27, 0.6, 0x2c2f33, 0, 0.06, 0, 12 ), drum( 0.42, 0.2, 0xd9a520, 0, 0.6, 0, 12 ) ] ), material, BIG_CELL );
	const ways = [], gangways = [], count = { ropes: 0, leads: 0, fenders: 0, hawsers: 0, chains: 0 };
	const floats = [];
	const sides = new Map();
	let level = 0;

	// Its model's side, looked up once a kind and paint.
	const side = ( { look }, share ) => {

		let of = sides.get( look );
		if ( ! of ) sides.set( look, of = new Map() );
		if ( ! of.has( share ) ) {

			const found = sideAt( look.full.geometry.attributes.position.array, share );
			// (A ship's rail, not the top of the containers over it: its deck's a metre under its stern light.)
			if ( look.length > 100 && Math.abs( share ) < 0.85 ) found[ 1 ] = Math.min( found[ 1 ], look.full.lights.stern[ 1 ] );
			of.set( share, found );

		}

		return of.get( share );

	};
	// A spot on a boat, in the scene.
	const aboard = ( boat, share, which, out = 1, up = 0 ) => {

		const [ wide, high, z ] = side( boat, share );
		return new Vector3( wide * out * which, high + up, z ).applyMatrix4( boat.matrix );

	};
	const rope = ( from, to, { sag, thick, hex, big = false } ) => {

		const size = big ? BIG_CELL : CELL, cx = Math.floor( - to.x / size ), cy = Math.floor( to.z / size ), key = `${ big },${ cx },${ cy }`;
		let square = squares.get( key );
		if ( ! square ) squares.set( key, square = { big, size, cx, cy, list: [] } );
		square.list.push( { from, to, sag, thick, hex } );

	};

	return {

		count,
		// (Where each foot and top is, for a look at them.)
		gangways,

		/**
		 * A boat at a float, its bow or its stern to it.
		 * @param boat moorings.js's
		 * @param cleats the two cleats it's made fast to: [ east, north ]
		 * @param post the power post by it, or null
		 * @param seed which rope it has, and whether it's plugged in
		 * @param fenced whether to hang fenders down its sides
		 */
		berth( boat, cleats, post, seed, fenced = true ) {

			// (Which of its ends is by the float: the one nearer its first cleat.)
			const cleat = ( [ e, n ] ) => new Vector3( - e, DECK + 0.12, n );
			const to = cleats.map( cleat ), mid = to[ 0 ].clone().add( to[ 1 ] ).multiplyScalar( 0.5 );
			const end = aboard( boat, 0.9, 0 ).distanceTo( mid ) < aboard( boat, - 0.9, 0 ).distanceTo( mid ) ? 0.8 : - 0.88;
			const hex = ROPES[ Math.floor( rand( seed, 41 ) * ROPES.length ) ];
			const corners = [ - 1, 1 ].map( which => aboard( boat, end, which, 0.96, 0.03 ) );
			// (Each corner to the cleat on its own side.)
			if ( corners[ 0 ].distanceTo( to[ 0 ] ) + corners[ 1 ].distanceTo( to[ 1 ] ) > corners[ 0 ].distanceTo( to[ 1 ] ) + corners[ 1 ].distanceTo( to[ 0 ] ) ) to.reverse();
			corners.forEach( ( from, i ) => {

				const long = from.distanceTo( to[ i ] );
				if ( long > 6 ) return;
				rope( from, to[ i ], { sag: long * ( 0.05 + rand( seed, 42 + i ) * 0.07 ), thick: 0.03, hex } );
				count.ropes ++;

			} );
			if ( post && rand( seed, 44 ) < 0.6 ) {

				const at = new Vector3( - post[ 0 ], DECK + 0.46, post[ 1 ] ), from = corners[ corners[ 0 ].distanceTo( at ) < corners[ 1 ].distanceTo( at ) ? 0 : 1 ];
				if ( from.distanceTo( at ) < 5 ) rope( from.clone(), at, { sag: 0.16, thick: 0.024, hex: LEAD } ), count.leads ++;

			}

			// (A sailing boat's model has its own, and an inflatable's nothing else.)
			if ( ! fenced ) return;
			for ( const which of [ - 1, 1 ] ) for ( const share of [ - 0.35, 0.12 ] ) {

				if ( rand( seed, 50 + which * 3 + share * 10 ) > 0.8 ) continue;
				const [ wide ] = side( boat, share ), hung = aboard( boat, share, which, 1 + 0.1 / wide );
				fenders.add( - hung.x, hung.y, hung.z, 0, 0, 1, 1, 1, 0xffffff );
				count.fenders ++;

			}

		},

		/**
		 * A ship alongside a quay.
		 * @param quay( along, inland ) the quay's top `along` m from the ship's middle toward its bow and `inland` m in from its edge:
		 *   [ east, up, north ], or null where there's no quay
		 */
		alongside( boat, quay ) {

			const { length } = boat.look, near = quay( 0, 1.4 );
			if ( ! near ) return;
			const middle = new Vector3( - near[ 0 ], near[ 1 ], near[ 2 ] );
			const which = aboard( boat, 0, 1 ).distanceTo( middle ) < aboard( boat, 0, - 1 ).distanceTo( middle ) ? 1 : - 1;
			// The lines, from the ship's bow back: where on the ship, how far along the quay from there (of its length).
			for ( const [ share, away ] of [ [ 0.93, 0.1 ], [ 0.93, 0.07 ], [ 0.7, - 0.16 ], [ - 0.8, 0.16 ], [ - 0.95, - 0.07 ], [ - 0.95, - 0.1 ] ] ) {

				const foot = quay( share * length / 2 + away * length, 1.4 );
				if ( ! foot ) continue;
				const to = new Vector3( - foot[ 0 ], foot[ 1 ] + 0.5, foot[ 2 ] );
				// (Two at a time, through one chock at the rail.)
				const chock = aboard( boat, share, which, 0.995, - 0.35 ), way = new Vector3( 0, 0, 1 ).transformDirection( boat.matrix );
				ways.push( box( 0.5, 0.55, 1.5, 0x2c2f33, 0, - 0.28, 0 ).rotateY( Math.atan2( way.x, way.z ) ).translate( chock.x, chock.y, chock.z ) );
				for ( const apart of [ - 0.4, 0.4 ] ) {

					const from = chock.clone().addScaledVector( way, apart );
					rope( from, to, { sag: from.distanceTo( to ) * 0.035, thick: 0.1, hex: HAWSER, big: true } );
					count.hawsers ++;

				}

				bollards.add( foot[ 0 ], foot[ 1 ], foot[ 2 ], 0, 0, 1, 1, 1, 0xffffff );

			}

			// (By the house, aft.)
			const top = aboard( boat, - 0.62, which, 1, 0 ), foot = quay( - 0.31 * length + ( top.y - middle.y ) * 1.5, 2.2 );
			if ( ! foot ) return;
			ways.push( gangway( new Vector3( - foot[ 0 ], foot[ 1 ], foot[ 2 ] ), top ) );
			gangways.push( { foot, top: [ - top.x, top.y, top.z ] } );

		},

		// A ship at anchor: its chain, out ahead of it.
		anchored( boat ) {

			const from = aboard( boat, 0.93, 1, 0.8, 0 ), ahead = new Vector3( 0, 0, 1 ).transformDirection( boat.matrix );
			from.y *= 0.72;
			rope( from, new Vector3( from.x + ahead.x * 16, - 2, from.z + ahead.z * 16 ), { sag: 1.2, thick: 0.24, hex: CHAIN, big: true } );
			count.chains ++;

		},

		build() {

			const { spot, index } = strip(), colour = new Color();
			for ( const { big, size, cx, cy, list } of squares.values() ) {

				const from = new Float32Array( list.length * 4 ), to = new Float32Array( list.length * 4 ), dye = new Float32Array( list.length * 3 );
				const middle = new Vector3(), geometry = new InstancedBufferGeometry();
				list.forEach( ( r, i ) => {

					from.set( [ r.from.x, r.from.y, r.from.z, r.sag ], i * 4 );
					to.set( [ r.to.x, r.to.y, r.to.z, r.thick ], i * 4 );
					colour.setHex( r.hex ).toArray( dye, i * 3 );
					middle.add( r.from );

				} );
				middle.divideScalar( list.length );
				geometry.setIndex( index );
				geometry.setAttribute( 'position', spot );
				geometry.setAttribute( 'from', new InstancedBufferAttribute( from, 4 ) );
				geometry.setAttribute( 'to', new InstancedBufferAttribute( to, 4 ) );
				geometry.setAttribute( 'dye', new InstancedBufferAttribute( dye, 3 ) );
				geometry.instanceCount = list.length;
				geometry.boundingSphere = new Sphere( middle, Math.max( ...list.flatMap( r => [ r.from.distanceTo( middle ), r.to.distanceTo( middle ) ] ) ) + 3 );
				const mesh = new Mesh( geometry, ropePaint() );
				mesh.name = 'mooring-lines';
				mesh.receiveShadow = true;
				mesh.visible = false;
				mesh.onBeforeRender = ( renderer, scene, camera ) => {

					const tall = renderer.getRenderTarget()?.height ?? renderer.domElement.height;
					if ( camera.isPerspectiveCamera ) dot.value = 2 / camera.projectionMatrix.elements[ 5 ] / tall;

				};
				cells.push( { mesh, range: big ? BIG_TO : SMALL_TO, half: size * 0.7, x: - ( cx + 0.5 ) * size, z: ( cy + 0.5 ) * size } );
				group.add( mesh );

			}

			const before = cells.length;
			fenders.build( group, cells, false, FENDERS_TO );
			for ( const { mesh } of cells.slice( before ) ) floats.push( mesh );
			bollards.build( group, cells, false, BIG_TO );
			if ( ways.length ) {

				const mesh = new Mesh( mergeGeometries( ways ), material );
				mesh.name = 'gangways';
				mesh.castShadow = mesh.receiveShadow = true;
				mesh.visible = false;
				mesh.geometry.computeBoundingSphere();
				const { center, radius } = mesh.geometry.boundingSphere;
				cells.push( { mesh, range: BIG_TO, half: radius, x: center.x, z: center.z } );
				group.add( mesh );

			}

		},

		// They ride the tide, as the boats do.
		update( tide ) {

			tideNow.value = tide;
			if ( Math.abs( tide - level ) < 0.004 ) return;
			level = tide;
			for ( const mesh of floats ) mesh.matrixWorld.elements[ 13 ] = tide;

		},

	};

}
