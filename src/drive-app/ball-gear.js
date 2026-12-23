import { AdditiveBlending, BufferAttribute, BufferGeometry, CanvasTexture, Color, CylinderGeometry, DoubleSide, EquirectangularReflectionMapping, Group, IcosahedronGeometry, InstancedMesh, Mesh, MeshBasicMaterial, MeshStandardMaterial, Object3D, PlaneGeometry, Points, PointsMaterial, SRGBColorSpace, Vector3 } from 'three';
import { newPads } from './ball-arena.js';

// The things in the ball hall that aren't the hall (ball-hall.js): what they shine with, the ball's
// glow, the rival's car, the boost pads and the ice the tyres throw up. Only their looks: where they
// are and what they do is ball-roll.js's and ball-arena.js's.

const NO_RAY = () => {};

// What the hall looks like to something shiny in the middle of it: lamps in two rows overhead, dark
// over the crowd, the boards' light, pale ice under it. Made once, kept.
let around = null;
export function hallLight() {

	if ( around ) return around;
	const canvas = document.createElement( 'canvas' );
	canvas.width = 256;
	canvas.height = 128;
	const g = canvas.getContext( '2d' );
	const sky = g.createLinearGradient( 0, 0, 0, 128 );
	for ( const [ at, colour ] of [ [ 0, '#2c3a4c' ], [ 0.3, '#18222f' ], [ 0.42, '#39434f' ], [ 0.5, '#5b6a76' ], [ 0.54, '#a9bfcc' ], [ 1, '#c9dbe4' ] ] ) sky.addColorStop( at, colour );
	g.fillStyle = sky;
	g.fillRect( 0, 0, 256, 128 );
	g.fillStyle = '#fffaf0';
	for ( let i = 0; i < 16; i ++ ) g.fillRect( i * 16 + 2, 22 + 9 * Math.cos( i / 16 * Math.PI * 4 ), 11, 6 );
	around = new CanvasTexture( canvas );
	around.mapping = EquirectangularReflectionMapping;
	around.colorSpace = SRGBColorSpace;
	return around;

}

// The ball's own look: brighter, shining with the hall, and its seams' light in one colour, set to
// whoever touched it last (glow: a Color it reads).
export function dressBall( model, glow ) {

	model.traverse( o => {

		if ( ! o.isMesh ) return;
		const look = o.material = o.material.clone();
		// (Its pictures are the loaded model's: kept for the next arena.)
		look.userData.shared = true;
		look.color.setScalar( 1.5 );
		look.envMap = hallLight();
		look.envMapIntensity = 1.8;
		look.emissive.set( 0xffffff );
		look.onBeforeCompile = shader => {

			shader.uniforms.glow = { value: glow };
			shader.fragmentShader = shader.fragmentShader
				.replace( '#include <common>', '#include <common>\nuniform vec3 glow;' )
				.replace( '#include <emissivemap_fragment>', `#ifdef USE_EMISSIVEMAP
					vec3 seam = texture2D( emissiveMap, vEmissiveMapUv ).rgb;
					totalEmissiveRadiance = glow * max( seam.r, max( seam.g, seam.b ) );
				#endif` );

		};

	} );

}

// The rival's car: one of the game's own (the cyber muscle, made light by
// scripts/pack-ceres-rival.mjs), in the rival's amber, a little bigger
// than life. Its wheels' groups are kept to turn (drive.js's rides tag them the same).
export function dressRival( scene ) {

	const model = scene.clone();
	const wheels = [];
	const looks = new Map();
	const paint = { body: [ 0xff8410, 0.35, 0.38 ], trim: [ 0x12161d, 0.5, 0.4 ] };
	model.traverse( o => {

		if ( o.name?.startsWith( 'wheel-' ) ) wheels.push( { spin: o, steers: o.name.includes( 'front' ), radius: 0.42 } );
		if ( ! o.isMesh ) return;
		o.raycast = NO_RAY;
		if ( ! looks.has( o.material ) ) {

			const look = o.material.clone();
			look.userData = { shared: true };
			look.envMap = hallLight();
			look.envMapIntensity = 1.3;
			const which = /_Mat_1$/.test( look.name ) && ! look.map ? paint.body : /_Mat_5$/.test( look.name ) ? paint.trim : null;
			if ( which ) {

				look.color.setHex( which[ 0 ] );
				look.metalness = which[ 1 ];
				look.roughness = which[ 2 ];

			}
			if ( /_Mat_6$/.test( look.name ) ) look.emissive.setHex( 0xffd9a0 ).multiplyScalar( 2.5 );
			looks.set( o.material, look );

		}
		o.material = looks.get( o.material );

	} );
	model.scale.setScalar( 1.12 );
	return { model, wheels };

}

// The boost pads, in ball-arena.js's order (PADS): a ring and a bolt lit in the ice; a big one wider,
// with a column of light up from it and a gem turning in it. All of a kind in one instanced mesh, so
// the lot is three draws. { group, step( there( i ), time, dt ) }: one that's away is a small dim
// mark; coming back, it pops up a little too big and settles.
export function dressPads() {

	const group = new Group();
	group.name = 'ball-pads';
	const pads = newPads();
	const big = pads.map( ( pad, i ) => ( pad.big ? i : - 1 ) ).filter( i => i >= 0 );
	const flat = new PlaneGeometry( 1, 1 ).rotateX( - Math.PI / 2 );
	const tube = new CylinderGeometry( 1, 1, 1, 24, 1, true ).translate( 0, 0.5, 0 );
	const gem = new IcosahedronGeometry( 1, 0 ).scale( 0.85, 1.35, 0.85 );
	const discs = new InstancedMesh( flat, new MeshBasicMaterial( { map: padPicture(), transparent: true, depthWrite: false } ), pads.length );
	const lights = new InstancedMesh( tube, new MeshBasicMaterial( { alphaMap: columnPicture(), color: new Color( 0xff9a1a ).multiplyScalar( 1.3 ), opacity: 0.36, transparent: true, depthWrite: false, side: DoubleSide } ), big.length );
	const gems = new InstancedMesh( gem, new MeshStandardMaterial( { color: 0xffc24a, emissive: 0xff7a10, emissiveIntensity: 1.6, roughness: 0.15, metalness: 0.4, flatShading: true, envMap: hallLight(), envMapIntensity: 2 } ), big.length );
	for ( const mesh of [ discs, lights, gems ] ) {

		mesh.raycast = NO_RAY;
		mesh.frustumCulled = false;
		group.add( mesh );

	}
	const gold = new Color( 0xffb52e ).multiplyScalar( 1.7 );
	const dim = new Color( 0xffb52e ).multiplyScalar( 0.35 );
	const shown = pads.map( () => 1 );
	const place = new Object3D();
	const put = ( mesh, i, x, y, z, turn, sx, sy, sz ) => {

		place.position.set( x, y, z );
		place.rotation.y = turn;
		place.scale.set( sx, sy, sz );
		place.updateMatrix();
		mesh.setMatrixAt( i, place.matrix );

	};
	return {
		group,
		step( there, time, dt ) {

			pads.forEach( ( pad, i ) => {

				shown[ i ] = there( i ) ? Math.min( 1, shown[ i ] + dt * 3 ) : 0;
				const pop = shown[ i ] < 1 ? shown[ i ] * ( 1 + 0.5 * Math.sin( shown[ i ] * Math.PI ) ) : 1;
				const wide = ( pad.big ? 8.4 : 4.2 ) * ( 0.45 + 0.55 * pop );
				put( discs, i, pad.x, 0.09, - pad.y, 0, wide, 1, wide );
				discs.setColorAt( i, shown[ i ] ? gold : dim );
				const n = big.indexOf( i );
				if ( n < 0 ) return;
				put( lights, n, pad.x, 0.09, - pad.y, 0, 2.9, Math.max( 0.001, 7 * pop ), 2.9 );
				const size = Math.max( 0.001, pop );
				put( gems, n, pad.x, 2.7 + Math.sin( time * 2.2 + i ) * 0.3, - pad.y, time * 1.6 + i, size, size, size );

			} );
			for ( const mesh of [ discs, lights, gems ] ) mesh.instanceMatrix.needsUpdate = true;
			discs.instanceColor.needsUpdate = true;

		},
	};

}

function padPicture() {

	const canvas = document.createElement( 'canvas' );
	canvas.width = canvas.height = 256;
	const g = canvas.getContext( '2d' );
	g.translate( 128, 128 );
	const glow = g.createRadialGradient( 0, 0, 30, 0, 0, 126 );
	glow.addColorStop( 0, 'rgba( 255, 255, 255, 0.35 )' );
	glow.addColorStop( 0.7, 'rgba( 255, 255, 255, 0.22 )' );
	glow.addColorStop( 1, 'rgba( 255, 255, 255, 0 )' );
	g.fillStyle = glow;
	g.fillRect( - 128, - 128, 256, 256 );
	g.strokeStyle = g.fillStyle = '#fff';
	g.lineWidth = 11;
	// (A ring in four pieces, a thin one inside it.)
	for ( let i = 0; i < 4; i ++ ) {

		g.beginPath();
		g.arc( 0, 0, 92, i * Math.PI / 2 + 0.16, ( i + 1 ) * Math.PI / 2 - 0.16 );
		g.stroke();

	}
	g.lineWidth = 3;
	g.beginPath();
	g.arc( 0, 0, 72, 0, Math.PI * 2 );
	g.stroke();
	g.beginPath();
	for ( const [ x, y ] of [ [ 14, - 58 ], [ - 32, 10 ], [ - 4, 10 ], [ - 14, 58 ], [ 32, - 12 ], [ 4, - 12 ] ] ) g.lineTo( x, y );
	g.fill();
	const texture = new CanvasTexture( canvas );
	texture.colorSpace = SRGBColorSpace;
	texture.anisotropy = 8;
	return texture;

}

function columnPicture() {

	const canvas = document.createElement( 'canvas' );
	canvas.width = 4;
	canvas.height = 64;
	const g = canvas.getContext( '2d' );
	const up = g.createLinearGradient( 0, 64, 0, 0 );
	up.addColorStop( 0, '#c0c0c0' );
	up.addColorStop( 0.35, '#505050' );
	up.addColorStop( 1, '#000000' );
	g.fillStyle = up;
	g.fillRect( 0, 0, 4, 64 );
	const texture = new CanvasTexture( canvas );
	return texture;

}

// Ice shaved off by tyres sliding across it: a low spray of white behind a car. throwUp( at, way,
// power ): a frame's worth from `at` (Vector3, the group's frame) going `way` (m/s).
export function createShavings( map ) {

	const MOST = 160;
	const at = new Float32Array( MOST * 3 ).fill( - 1000 );
	const lit = new Float32Array( MOST * 3 );
	const speed = new Float32Array( MOST * 3 );
	const left = new Float32Array( MOST );
	const geometry = new BufferGeometry();
	geometry.setAttribute( 'position', new BufferAttribute( at, 3 ) );
	geometry.setAttribute( 'color', new BufferAttribute( lit, 3 ) );
	const points = new Points( geometry, new PointsMaterial( { map, size: 0.75, vertexColors: true, transparent: true, opacity: 0.8, blending: AdditiveBlending, depthWrite: false } ) );
	points.name = 'ball-shavings';
	points.frustumCulled = false;
	points.raycast = NO_RAY;
	points.visible = false;
	let next = 0;
	let due = 0;
	let live = 0;
	const _p = new Vector3();
	return {
		points,
		throwUp( from, way, power, dt ) {

			due += dt * 130 * power;
			for ( ; due >= 1; due -- ) {

				const i = next;
				next = ( next + 1 ) % MOST;
				left[ i ] = 1;
				_p.set( Math.random() - 0.5, 0, Math.random() - 0.5 ).multiplyScalar( 2 ).add( from ).toArray( at, i * 3 );
				speed.set( [ way.x * 0.55 + ( Math.random() - 0.5 ) * 7, way.y * 0.55 + 1.5 + Math.random() * 4.5 * power, way.z * 0.55 + ( Math.random() - 0.5 ) * 7 ], i * 3 );

			}
			live = 1;

		},
		step( dt ) {

			points.visible = live > 0;
			if ( ! live ) return;
			live = 0;
			for ( let i = 0; i < MOST; i ++ ) {

				if ( left[ i ] <= 0 ) continue;
				left[ i ] = Math.max( 0, left[ i ] - dt * 1.7 );
				live = 1;
				speed[ i * 3 + 1 ] -= 12 * dt;
				for ( let k = 0; k < 3; k ++ ) at[ i * 3 + k ] += speed[ i * 3 + k ] * dt;
				lit.fill( left[ i ] * 0.65, i * 3, i * 3 + 3 );

			}
			geometry.attributes.position.needsUpdate = geometry.attributes.color.needsUpdate = true;

		},
	};

}
