import {
	AdditiveBlending, BufferAttribute, BufferGeometry, CanvasTexture, DynamicDrawUsage, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial,
	PlaneGeometry, Points, PointsMaterial, Quaternion, SRGBColorSpace, Vector3,
} from 'three';
import { loadArt, partOf } from './rides/art.js';
import { curve } from './base-layout.js';
import { takeShadow } from './base-ground.js';
import { box } from './hardware.js';

// The life of your Moon base (docs/world-drive.md, "The Moon base's look"; Tom, 2026-12-23): lamps
// along its paths, a parked rover, crates, tanks and a radio mast from the first day, astronauts
// loping between the buildings (they skip out of the car's way and wave when it stops by them) and
// robot carts carrying crates. More of them as the base grows. All for looks.
//
// Where everything is comes from base-layout.js. What stands still is joined into one mesh a material
// (a dozen draws for the lot); the people and the carts are instances of a few parts. The models:
// base-props.glb (Sculta, scripts/sculta/moon) and base-life.glb (Blender, moon-base.py life).

// What the car hits of it: [ width, height, depth ] (m), on its middle.
const SOLID = { rover: [ 2.9, 2, 4.8 ], crates: [ 3.6, 2, 3 ], tanks: [ 7.8, 3, 2.4 ], mast: [ 2.6, 3, 2.6 ], spool: [ 1.6, 1.8, 1.9 ] };
// The people: how fast they lope (m/s), how high, how near the car they skip aside, and wave from.
const PACE = 1.25;
const HOP = 0.13;
const SKIP = 5.2;
const WAVE = 20;
const TALL = 2.0;
const Y = new Vector3( 0, 1, 0 );
const X = new Vector3( 1, 0, 0 );
const _m = new Matrix4(), _n = new Matrix4(), _q = new Quaternion(), _p = new Vector3(), _s = new Vector3( 1, 1, 1 );

// groundAt( east, north ): the ground's height there over the garage's (m). phone: fewer people.
// shaded( material ) → the material to use, given the shadows (the Mars colony, whose lamps and crates
// are these too, has its own of each).
export function createBaseLife( { groundAt, phone = false, shaded = material => ( takeShadow( material ), material ) } ) {

	const group = new Group();
	group.name = 'moon-base-life';
	const walls = new Group();
	walls.name = 'moon-base-life-walls';
	let still = [];
	let people = null;
	let carts = null;
	let blink = null;
	let wanted = 0;

	// Stood up as `layout` (base-layout.js) has it. onReady(): once its models are in.
	async function set( layout, onReady = () => {} ) {

		const mine = ++ wanted;
		const [ props, life ] = await Promise.all( [ loadArt( 'base-props' ), loadArt( 'base-life' ) ] );
		if ( mine !== wanted || ! props || ! life ) return;
		clear();
		const all = [ ...layout.props, ...layout.lamps.map( one => ( { ...one, kind: 'lamp' } ) ) ];
		still = joined( props, all );
		group.add( ...still );
		const halos = [];
		for ( const { kind, at: [ e, n ], heading } of all ) {

			const y = groundAt( e, n );
			const a = heading / 180 * Math.PI;
			// (Where its light is: over the way it faces.)
			const out = ( reach, up, size, colour ) => halos.push( { at: [ e + Math.sin( a ) * reach, y + up, - n - Math.cos( a ) * reach ], size, colour } );
			if ( kind === 'lamp' ) out( 1.75, 5.72, 1, [ 1, 0.72, 0.4 ] );
			else if ( kind === 'flood' ) out( 0.35, 4.7, 1.5, [ 0.75, 0.9, 1 ] );
			else if ( kind === 'marker' ) out( 0, 0.45, 0.35, [ 0.35, 0.8, 1 ] );
			else if ( kind === 'rover' ) out( 2.6, 1.42, 0.6, [ 0.75, 0.9, 1 ] );
			const size = SOLID[ kind ];
			if ( ! size ) continue;
			const wall = box( ...size, new MeshBasicMaterial( { visible: false } ), e, y + size[ 1 ] / 2, - n );
			wall.rotation.y = - a;
			walls.add( wall );

		}

		group.add( halosOf( halos ) );
		const mast = all.find( one => one.kind === 'mast' );
		if ( mast ) {

			blink = halosOf( [ { at: [ mast.at[ 0 ], groundAt( ...mast.at ) + 17.05, - mast.at[ 1 ] ], size: 1.6, colour: [ 1, 0.12, 0.08 ] } ] );
			group.add( blink );

		}

		people = crowd( life, layout.walks );
		carts = train( props, layout.carts );
		onReady();

	}

	function clear() {

		for ( const child of [ ...group.children ] ) {

			child.removeFromParent();
			child.traverse( o => {

				if ( ! o.userData.shared ) o.geometry?.dispose();
				if ( o.userData.own ) o.material.dispose();
				o.dispose?.();

			} );

		}

		for ( const wall of [ ...walls.children ] ) {

			wall.removeFromParent();
			wall.geometry.dispose();

		}

		still = [];
		people = carts = blink = null;

	}

	// Every frame: `car` its place in the base's frame (x east, y up, z south) or null, its speed (m/s).
	function update( dt, t, car, speed ) {

		if ( blink ) blink.visible = t % 1.6 < 0.7;
		people?.( Math.min( dt, 0.1 ), t, car, speed );
		carts?.( Math.min( dt, 0.1 ), car );

	}

	// The people on their walks.
	function crowd( art, walks ) {

		const list = [];
		for ( const { points, n } of walks ) {

			const way = lengthed( curve( points ) );
			for ( let i = 0; i < ( phone ? Math.ceil( n / 2 ) : n ); i ++ ) list.push( { way, along: way.length * ( i + 0.35 + list.length * 0.13 % 0.5 ) / n % way.length, dir: list.length % 2 ? - 1 : 1, step: list.length * 1.7, rest: 0, off: [ 0, 0 ], v: [ 0, 0 ], up: 0, rise: 0, turn: null, wave: 0, tall: 0.96 + list.length * 0.37 % 0.1 } );

		}

		const parts = [ [ 'astro_body', 0, 0, 0 ], [ 'astro_arm', 0.34, 1.44, 1 ], [ 'astro_arm', - 0.34, 1.44, - 1 ], [ 'astro_leg', 0.17, 0.92, - 1 ], [ 'astro_leg', - 0.17, 0.92, 1 ] ].map( ( [ name, x, y, side ] ) => ( { name, x, y, side, meshes: instanced( art, name, list.length ) } ) );
		const shade = shadows( list.length );
		return ( dt, t, car, speed ) => {

			list.forEach( ( one, i ) => {

				const [ x, z, a ] = at( one.way, one.along );
				const px = x + one.off[ 0 ], pz = z + one.off[ 1 ];
				const near = car ? Math.hypot( car.x - px, car.z - pz ) : Infinity;
				// The car nearly on them: a big slow Moon jump out of its way.
				if ( near < SKIP && Math.abs( speed ) > 1.5 && one.up <= 0 ) {

					const l = Math.max( near, 0.3 );
					one.v = [ ( px - car.x ) / l * 5.5, ( pz - car.z ) / l * 5.5 ];
					one.rise = 2.6;
					one.up = 0.001;

				}

				if ( one.up > 0 ) {

					one.rise -= 1.62 * 1.4 * dt;
					one.up = Math.max( 0, one.up + one.rise * dt );
					one.off = [ one.off[ 0 ] + one.v[ 0 ] * dt, one.off[ 1 ] + one.v[ 1 ] * dt ];

				} else {

					// (Back to the way, once the car's gone by.)
					const back = near > 14 ? Math.exp( - dt * 0.7 ) : 1;
					one.off = [ one.off[ 0 ] * back, one.off[ 1 ] * back ];

				}

				// The car stopped by: they stop, turn to it and wave.
				const hello = near < WAVE && Math.abs( speed ) < 1 && i % 3 !== 2;
				one.wave += ( ( hello ? 1 : 0 ) - one.wave ) * Math.min( 1, dt * 3 );
				one.rest -= dt;
				const walking = ! hello && one.rest < 0 && one.up <= 0;
				if ( walking ) {

					one.along += one.dir * PACE * dt;
					one.step += dt * 4.6;
					if ( one.along < 0 || one.along > one.way.length ) {

						one.dir *= - 1;
						one.along = Math.max( 0, Math.min( one.way.length, one.along ) );
						one.rest = 3 + ( i * 2.3 ) % 5;

					}

				}

				const face = hello || one.up > 0 && car ? Math.atan2( car.x - px, - ( car.z - pz ) ) : a + ( one.dir < 0 ? Math.PI : 0 );
				one.turn ??= face;
				one.turn += Math.atan2( Math.sin( face - one.turn ), Math.cos( face - one.turn ) ) * Math.min( 1, dt * 5 );
				const swing = walking ? Math.sin( one.step ) : one.up > 0 ? 0.9 : 0;
				const ground = groundAt( px, - pz );
				const y = ground + one.up + ( walking ? Math.abs( Math.sin( one.step ) ) * HOP : 0 );
				_m.compose( _p.set( px, y, pz ), _q.setFromAxisAngle( Y, - one.turn ), _s.setScalar( one.tall ) );
				for ( const part of parts ) {

					let bend = swing * 0.55 * part.side;
					const arm = part.name === 'astro_arm';
					// (The right arm, up and waving.)
					let lean = arm ? 0.16 * Math.sign( part.x ) : 0;
					if ( arm && part.x > 0 ) {

						bend *= 1 - one.wave;
						lean += one.wave * ( 2.55 + Math.sin( t * 9 + i ) * 0.35 );

					}

					_n.makeRotationFromQuaternion( _q.setFromAxisAngle( X, bend ) );
					if ( lean ) _n.premultiply( new Matrix4().makeRotationZ( lean ) );
					// (Modelled as a right arm: the left's its mirror, near enough turned about.)
					if ( arm && part.x < 0 ) _n.multiply( new Matrix4().makeScale( - 1, 1, 1 ) );
					_n.setPosition( part.x, part.y, 0 );
					_n.premultiply( _m );
					for ( const mesh of part.meshes ) mesh.setMatrixAt( i, _n.clone().multiply( mesh.userData.local ) );

				}

				shade.put( i, px, ground, pz, TALL * one.tall, 0.62, one.up );

			} );
			for ( const part of parts ) for ( const mesh of part.meshes ) mesh.instanceMatrix.needsUpdate = true;
			shade.done();

		};

	}

	// The robot carts, round and round; they stop for the car.
	function train( art, ways ) {

		const list = [];
		for ( const { points, n } of ways ) {

			const way = lengthed( curve( [ ...points, points[ 0 ] ] ) );
			for ( let i = 0; i < n; i ++ ) list.push( { way, along: way.length * ( i + 0.08 ) / n, pace: 0, turn: null } );

		}

		const meshes = instanced( art, 'cart', list.length );
		const shade = shadows( list.length );
		return ( dt, car ) => {

			list.forEach( ( one, i ) => {

				const [ x, z, a ] = at( one.way, one.along );
				const near = car ? Math.hypot( car.x - x, car.z - z ) : Infinity;
				one.pace += ( ( near < 7 ? 0 : 2.4 ) - one.pace ) * Math.min( 1, dt * 2 );
				one.along = ( one.along + one.pace * dt ) % one.way.length;
				one.turn ??= a;
				one.turn += Math.atan2( Math.sin( a - one.turn ), Math.cos( a - one.turn ) ) * Math.min( 1, dt * 4 );
				const y = groundAt( x, - z );
				_m.compose( _p.set( x, y, z ), _q.setFromAxisAngle( Y, - one.turn ), _s.setScalar( 1 ) );
				for ( const mesh of meshes ) mesh.setMatrixAt( i, _n.multiplyMatrices( _m, mesh.userData.local ) );
				shade.put( i, x, y, z, 1.35, 1.5, 0 );

			} );
			for ( const mesh of meshes ) mesh.instanceMatrix.needsUpdate = true;
			shade.done();

		};

	}

	// Instances of a part of the art, one mesh a material.
	function instanced( art, name, count ) {

		const part = partOf( art, name );
		part.updateMatrixWorld( true );
		const out = [];
		part.traverse( child => {

			if ( ! child.isMesh ) return;
			const mesh = new InstancedMesh( child.geometry, shaded( child.material ), Math.max( 1, count ) );
			mesh.count = count;
			mesh.instanceMatrix.setUsage( DynamicDrawUsage );
			mesh.frustumCulled = false;
			mesh.userData.local = child.matrixWorld.clone();
			mesh.userData.shared = true;
			// (They move: their shadow is their own, shadows().)
			mesh.userData.noShadow = true;
			group.add( mesh );
			out.push( mesh );

		} );
		return out;

	}

	// The shadows of what moves: a soft dark shape on the ground away from the sun, as long as it's tall.
	function shadows( count ) {

		const geometry = new PlaneGeometry( 1, 1 ).rotateX( - Math.PI / 2 ).translate( 0, 0, - 0.5 );
		const mesh = new InstancedMesh( geometry, new MeshBasicMaterial( { map: shadeTexture(), transparent: true, opacity: 0.82, depthWrite: false, polygonOffset: true, polygonOffsetFactor: - 2, polygonOffsetUnits: - 4 } ), Math.max( 1, count ) );
		mesh.count = count;
		mesh.frustumCulled = false;
		mesh.renderOrder = 1;
		mesh.userData.own = mesh.userData.noShadow = true;
		group.add( mesh );
		return {
			put( i, x, y, z, tall, wide, up ) {

				const { east, north, long } = sunAt;
				_n.compose( _p.set( x + east * long * up, y + 0.05, z - north * long * up ), _q.setFromAxisAngle( Y, - Math.atan2( east, north ) ), _s.set( wide * 1.5, 1, tall * long ) );
				mesh.setMatrixAt( i, _n );

			},
			done() {

				mesh.instanceMatrix.needsUpdate = true;

			},
		};

	}

	// Which way shadows fall, and how long one is of something 1 m tall.
	const sunAt = { east: 0.75, north: 0.66, long: 2.7 };
	return {
		group,
		walls,
		set,
		update,
		clear,
		// The sun's way in the base's frame.
		setSun( { x, y, z } ) {

			const flat = Math.hypot( x, z ) || 1;
			Object.assign( sunAt, { east: - x / flat, north: z / flat, long: Math.min( 5, flat / Math.max( y, 0.1 ) ) } );

		},
		get casters() {

			return still;

		},
	};

	// The things that stand still, joined by material.
	function joined( art, all ) {

		const byMaterial = new Map();
		for ( const { kind, at: [ e, n ], heading } of all ) {

			const part = partOf( art, kind );
			if ( ! part ) continue;
			part.position.set( e, groundAt( e, n ) - 0.03, - n );
			part.rotation.y = - heading / 180 * Math.PI;
			part.updateMatrixWorld( true );
			part.traverse( child => {

				if ( ! child.isMesh ) return;
				const list = byMaterial.get( child.material ) ?? [];
				byMaterial.set( child.material, list );
				list.push( child );

			} );

		}

		return [ ...byMaterial ].map( ( [ material, list ] ) => {

			const mesh = new Mesh( join( list ), shaded( material ) );
			mesh.name = `moon-base-props-${ material.name }`;
			return mesh;

		} );

	}

}

// Meshes' geometry in one, where each stands (their packed attributes opened out to floats).
export function join( list ) {

	const count = list.reduce( ( n, mesh ) => n + ( mesh.geometry.index?.count ?? mesh.geometry.attributes.position.count ), 0 );
	const position = new Float32Array( count * 3 ), normal = new Float32Array( count * 3 );
	let k = 0;
	for ( const mesh of list ) {

		const { position: from, normal: facing } = mesh.geometry.attributes;
		const index = mesh.geometry.index;
		const n = index?.count ?? from.count;
		for ( let i = 0; i < n; i ++, k += 3 ) {

			const v = index ? index.getX( i ) : i;
			_p.fromBufferAttribute( from, v ).applyMatrix4( mesh.matrixWorld ).toArray( position, k );
			_p.fromBufferAttribute( facing, v ).transformDirection( mesh.matrixWorld ).toArray( normal, k );

		}

	}

	const geometry = new BufferGeometry();
	geometry.setAttribute( 'position', new BufferAttribute( position, 3 ) );
	geometry.setAttribute( 'normal', new BufferAttribute( normal, 3 ) );
	return geometry;

}

// A way with its length: points as [ x, z ] of the base's frame, and how far along each is.
function lengthed( points ) {

	const list = points.map( ( [ e, n ] ) => [ e, - n ] );
	const far = [ 0 ];
	for ( let i = 1; i < list.length; i ++ ) far.push( far[ i - 1 ] + Math.hypot( list[ i ][ 0 ] - list[ i - 1 ][ 0 ], list[ i ][ 1 ] - list[ i - 1 ][ 1 ] ) );
	return { list, far, length: far.at( - 1 ) };

}

// The place `along` a way: [ x, z, the way it goes (radians from north, clockwise) ].
function at( { list, far, length }, along ) {

	const d = Math.max( 0, Math.min( length - 1e-3, along ) );
	let i = 1;
	while ( i < far.length - 1 && far[ i ] < d ) i ++;
	const [ x0, z0 ] = list[ i - 1 ], [ x1, z1 ] = list[ i ];
	const k = ( d - far[ i - 1 ] ) / Math.max( 1e-6, far[ i ] - far[ i - 1 ] );
	return [ x0 + ( x1 - x0 ) * k, z0 + ( z1 - z0 ) * k, Math.atan2( x1 - x0, - ( z1 - z0 ) ) ];

}

// Soft round glows (lamp heads): one draw for the lot. The size of each is how strong its colour is.
function halosOf( list ) {

	const geometry = new BufferGeometry();
	geometry.setAttribute( 'position', new BufferAttribute( new Float32Array( list.flatMap( one => one.at ) ), 3 ) );
	geometry.setAttribute( 'color', new BufferAttribute( new Float32Array( list.flatMap( ( { colour, size } ) => colour.map( c => c * Math.min( 1, size ) ) ) ), 3 ) );
	const points = new Points( geometry, new PointsMaterial( { map: glowTexture(), size: 3.4, vertexColors: true, transparent: true, opacity: 0.75, blending: AdditiveBlending, depthWrite: false, sizeAttenuation: true } ) );
	points.userData.own = true;
	points.renderOrder = 3;
	return points;

}

let glow = null;
export function glowTexture() {

	if ( glow ) return glow;
	const canvas = document.createElement( 'canvas' );
	canvas.width = canvas.height = 128;
	const ctx = canvas.getContext( '2d' );
	const g = ctx.createRadialGradient( 64, 64, 0, 64, 64, 64 );
	for ( const [ stop, a ] of [ [ 0, 1 ], [ 0.08, 0.8 ], [ 0.2, 0.32 ], [ 0.45, 0.09 ], [ 1, 0 ] ] ) g.addColorStop( stop, `rgba( 255, 255, 255, ${ a } )` );
	ctx.fillStyle = g;
	ctx.fillRect( 0, 0, 128, 128 );
	glow = new CanvasTexture( canvas );
	glow.colorSpace = SRGBColorSpace;
	return glow;

}

// A long shadow, sharp at the feet (the bottom) and softer to its far end.
let shadeMap = null;
export function shadeTexture() {

	if ( shadeMap ) return shadeMap;
	const canvas = document.createElement( 'canvas' );
	canvas.width = 64;
	canvas.height = 256;
	const ctx = canvas.getContext( '2d' );
	for ( let y = 0; y < 256; y ++ ) {

		const k = 1 - y / 256;
		// (Two legs, a body, a round head.)
		const wide = k < 0.42 ? 0.25 : k < 0.82 ? 0.32 : 0.32 * Math.sqrt( Math.max( 0, 1 - ( ( k - 0.82 ) / 0.16 ) ** 2 ) );
		if ( wide <= 0 ) continue;
		const soft = 0.03 + 0.12 * k;
		const g = ctx.createLinearGradient( 0, 0, 64, 0 );
		const a = 0.95 - 0.35 * k;
		g.addColorStop( Math.max( 0, 0.5 - wide - soft ), 'rgba( 0, 0, 0, 0 )' );
		g.addColorStop( Math.max( 0, 0.5 - wide + soft ), `rgba( 0, 0, 0, ${ a } )` );
		g.addColorStop( Math.min( 1, 0.5 + wide - soft ), `rgba( 0, 0, 0, ${ a } )` );
		g.addColorStop( Math.min( 1, 0.5 + wide + soft ), 'rgba( 0, 0, 0, 0 )' );
		ctx.fillStyle = g;
		ctx.fillRect( 0, y, 64, 1 );

	}

	shadeMap = new CanvasTexture( canvas );
	return shadeMap;

}
