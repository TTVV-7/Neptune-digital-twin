import { Box3, DoubleSide, Euler, Matrix4, Quaternion, Vector3 } from 'three';
import { computeBoundsTree } from 'three-mesh-bvh';
import { enuToLocal, localToEnu, yawToHeading } from './geo.js';

// Real physics (World Drive's pause-menu switch "Real physics", off unless turned on; never in a
// challenge's run): the car is a rigid body in Rapier (dimforge/rapier.js, Apache-2.0) on four
// sprung wheels (its ray-cast vehicle controller), so it has weight, leans and dives on its springs,
// skids when its tyres give up, and tumbles in a crash. The arcade drive.js hands it the car while
// it's on the ground or thrown about; flying and planes stay drive.js's own.
//
// Rapier is ~1.7 MB gzipped (its wasm inlined), so it's only fetched the first time the switch is on
// (loadPhysics). The world it drives in is the ground near the car: the triangles of what drive.js
// collides with (Google's tiles, the far worlds' ground, placed things) within PATCH.radius m,
// gathered through three-mesh-bvh into one fixed trimesh, gathered again as the car leaves the middle
// of it or as the tiles sharpen (PATCH.every s).
export const PATCH = { radius: 45, move: 15, every: 3, most: 120000 };
// The car: its weight from its box (kg per m³, between `mass`), its centre of mass lowered by `low`
// of its height (a car's is low, and it keeps it on its wheels), its springs and tyres.
export const CAR = {
	density: 160, mass: [ 250, 4000 ], low: 0.25,
	stiffness: 35, compression: 2.8, relaxation: 3.6, travel: 0.25, rest: 0.32, force: 1e6,
	slip: 1.25, side: 1, handbrake: 0.45, brakeForce: 1.2,
	lock: [ 32, 5 ], lockFade: 40, steer: 5, downforce: 0.4,
};
// Upside down or on its side (its up less than `up` above level) and slower than `speed` m/s for
// `time` s: put back on its wheels where it is.
// Its body leaning on its springs as it turns, speeds up and brakes, seen (radians per m/s² across and
// along, at most `most`, eased at `ease` 1/s): the controller keeps its own roll small, as games' do, so
// it doesn't fall over in every hard turn, and this shows what a real one's springs would.
const LEAN = { roll: 0.0045, pitch: 0.003, most: 0.09, ease: 8 };
const UPRIGHT = { up: 0.35, speed: 2, time: 2.5 };
// A hit this hard (m/s lost in a step, beyond what the ground's slope takes) is a crash.
const HIT = { crash: 4, wham: 12 };
const STEP = 1 / 60;
const MOST_STEPS = 6;
// Under the ground's skin (Google's tiles sharpen to a road up to metres over the coarse one it was
// on): nothing under it within `below` m, and ground within `look` m over it: stood on that.
const SKIN = { below: 3, look: 40 };

let loading = null;

// Rapier, loaded once (null if it can't be).
export function loadPhysics() {

	loading ??= import( '@dimforge/rapier3d-compat' ).then( async module => {

		const RAPIER = module.default ?? module;
		await RAPIER.init();
		return RAPIER;

	} ).catch( error => {

		console.warn( 'Real physics could not load', error );
		return null;

	} );
	return loading;

}

const _v = new Vector3();
const _w = new Vector3();
const _q = new Quaternion();
const _lean = new Quaternion();
const _euler = new Euler();
const _box = new Box3();
const _local = new Box3();
const _inverse = new Matrix4();
const _up = new Vector3();
const _fwd = new Vector3();

export class PhysicsCar {

	constructor( RAPIER, drive ) {

		this.RAPIER = RAPIER;
		this.drive = drive;
		this.world = null;
		this.entry = null;
		this.ground = null;
		this.patch = null;
		this.written = null;
		this.leftover = 0;
		this.upsideDown = 0;
		this.lastVel = new Vector3();
		this.steer = 0;
		this.triangles = 0;

	}

	// Built for drive.js's car (its entry and size): a new world.
	build() {

		this.dispose();
		const { RAPIER, drive } = this;
		this.entry = drive.entry;
		const world = this.world = new RAPIER.World( { x: 0, y: - drive.fall, z: 0 } );
		const { half, centre } = drive;
		const mass = Math.min( CAR.mass[ 1 ], Math.max( CAR.mass[ 0 ], CAR.density * 8 * half.x * half.y * half.z ) );
		this.mass = mass;
		// The body's frame is the pivot's (facing -Z, at ground level under where it stands).
		const body = this.body = world.createRigidBody( RAPIER.RigidBodyDesc.dynamic().setCcdEnabled( true ).setAngularDamping( 0.4 ).setLinearDamping( 0.02 ) );
		// The box rides above its wheels, from its springs' top up.
		const bottom = CAR.rest * 0.5;
		const top = Math.max( bottom + 0.2, centre.y + half.y );
		const hy = ( top - bottom ) / 2;
		const box = RAPIER.ColliderDesc.cuboid( half.x * 0.95, hy, half.z * 0.95 ).setTranslation( centre.x, bottom + hy, centre.z ).setFriction( 0.4 ).setRestitution( 0.15 ).setDensity( 0 );
		world.createCollider( box, body );
		body.setAdditionalMassProperties( mass, { x: centre.x, y: bottom + ( top - bottom ) * CAR.low, z: centre.z }, {
			x: mass * ( ( 2 * hy ) ** 2 + ( 2 * half.z ) ** 2 ) / 12,
			y: mass * ( ( 2 * half.x ) ** 2 + ( 2 * half.z ) ** 2 ) / 12,
			z: mass * ( ( 2 * half.x ) ** 2 + ( 2 * hy ) ** 2 ) / 12,
		}, { x: 0, y: 0, z: 0, w: 1 }, true );
		const vehicle = this.vehicle = world.createVehicleController( body );
		vehicle.indexUpAxis = 1;
		vehicle.setIndexForwardAxis = 2;
		// Wheels at the corners of its wheelbase and track, sized to its height.
		const radius = Math.min( 0.45, Math.max( 0.18, drive.height * 0.2 ) );
		this.radius = radius;
		const halfBase = drive.wheelbase / 2;
		const track = drive.width * 0.42;
		const mount = radius + CAR.rest - CAR.travel * 0.4;
		this.wheels = [];
		for ( const [ x, z, front ] of [ [ track, - halfBase, true ], [ - track, - halfBase, true ], [ track, halfBase, false ], [ - track, halfBase, false ] ] ) {

			const i = vehicle.numWheels();
			vehicle.addWheel( { x: centre.x + x, y: mount, z: centre.z + z }, { x: 0, y: - 1, z: 0 }, { x: - 1, y: 0, z: 0 }, CAR.rest, radius );
			vehicle.setWheelSuspensionStiffness( i, CAR.stiffness );
			vehicle.setWheelSuspensionCompression( i, CAR.compression );
			vehicle.setWheelSuspensionRelaxation( i, CAR.relaxation );
			vehicle.setWheelMaxSuspensionTravel( i, CAR.travel );
			vehicle.setWheelMaxSuspensionForce( i, CAR.force );
			vehicle.setWheelFrictionSlip( i, CAR.slip );
			vehicle.setWheelSideFrictionStiffness( i, CAR.side );
			this.wheels.push( { i, front } );

		}

		this.written = null;
		this.patch = null;
		this.upsideDown = 0;
		this.leftover = 0;

	}

	// Where drive.js has the car, and whether it moved it since this last did (a start, R, a respawn, a
	// frame's change, the arcade driving it in between): put there, at its speed, and the ground
	// gathered afresh.
	follow() {

		const { drive } = this;
		const w = this.written;
		if ( w && Math.abs( w.east - drive.east ) < 1e-4 && Math.abs( w.north - drive.north ) < 1e-4 && Math.abs( w.y - drive.y ) < 1e-4 && Math.abs( w.heading - drive.heading ) < 1e-3 ) return;
		this.place();

	}

	place() {

		const { drive, body } = this;
		const at = enuToLocal( drive.east, drive.north, drive.y + 0.15, _v );
		_q.setFromEuler( _euler.set( drive.pitch || 0, Math.PI - drive.heading * Math.PI / 180, drive.roll || 0, 'YXZ' ) );
		body.setTranslation( at, true );
		body.setRotation( _q, true );
		_fwd.set( 0, 0, - 1 ).applyQuaternion( _q ).multiplyScalar( drive.speed || 0 );
		_fwd.y += drive.vy || 0;
		body.setLinvel( _fwd, true );
		body.setAngvel( { x: 0, y: 0, z: 0 }, true );
		this.lastVel.copy( _fwd );
		this.patch = null;
		this.upsideDown = 0;

	}

	// The ground near the car, as one fixed trimesh.
	gather( around ) {

		const started = performance.now();
		const { RAPIER, world, drive } = this;
		const R = PATCH.radius;
		_box.setFromCenterAndSize( around, _v.set( R * 2, R * 2, R * 2 ) );
		const positions = [];
		const pivot = drive.entry.pivot;
		let count = 0;
		for ( const root of drive.getColliders() ) root.traverseVisible( object => {

			if ( count >= PATCH.most ) return;
			if ( ! object.isMesh || object.isInstancedMesh || object.isSkinnedMesh || object.userData.noCollide || ! object.geometry?.attributes.position ) return;
			if ( isInside( object, pivot ) ) return;
			const { geometry } = object;
			if ( geometry.boundingSphere === null ) geometry.computeBoundingSphere();
			const scale = object.matrixWorld.getMaxScaleOnAxis();
			_w.copy( geometry.boundingSphere.center ).applyMatrix4( object.matrixWorld );
			if ( _w.distanceTo( around ) > geometry.boundingSphere.radius * scale + R * 1.8 ) return;
			if ( ! geometry.boundsTree ) computeBoundsTree.call( geometry );
			_inverse.copy( object.matrixWorld ).invert();
			_local.copy( _box ).applyMatrix4( _inverse );
			const skirt = object.userData.skirt;
			const index = geometry.index;
			const matrix = object.matrixWorld;
			const twoSided = [ object.material ].flat().some( material => material?.side === DoubleSide );
			geometry.boundsTree.shapecast( {

				intersectsBounds: box => box.intersectsBox( _local ),
				intersectsTriangle: ( triangle, i ) => {

					if ( count >= PATCH.most ) return true;
					if ( skirt !== undefined ) {

						const a = index ? index.getX( i * 3 ) : i * 3, b = index ? index.getX( i * 3 + 1 ) : i * 3 + 1, c = index ? index.getX( i * 3 + 2 ) : i * 3 + 2;
						if ( Math.max( a, b, c ) >= skirt ) return;

					}

					if ( ! triangle.intersectsBox( _local ) ) return;
					for ( const p of [ triangle.a, triangle.b, triangle.c ] ) {

						_v.copy( p ).applyMatrix4( matrix );
						positions.push( _v.x - around.x, _v.y - around.y, _v.z - around.z );

					}

					// (Two-sided: its back too, so it's solid from both.)
					if ( twoSided ) {

						const n = positions.length;
						positions.push( positions[ n - 9 ], positions[ n - 8 ], positions[ n - 7 ], positions[ n - 3 ], positions[ n - 2 ], positions[ n - 1 ], positions[ n - 6 ], positions[ n - 5 ], positions[ n - 4 ] );

					}

					count ++;

				},

			} );

		} );

		if ( this.ground ) world.removeCollider( this.ground, false );
		this.ground = null;
		this.triangles = count;
		if ( positions.length >= 9 ) {

			const vertices = new Float32Array( positions );
			const indices = new Uint32Array( vertices.length / 3 );
			for ( let i = 0; i < indices.length; i ++ ) indices[ i ] = i;
			const desc = RAPIER.ColliderDesc.trimesh( vertices, indices, RAPIER.TriMeshFlags?.FIX_INTERNAL_EDGES ).setTranslation( around.x, around.y, around.z ).setFriction( 0.9 ).setRestitution( 0.1 );
			this.ground = world.createCollider( desc );

		}

		this.patch = { at: around.clone(), time: drive.clock };
		// (How long it took, ms: for tuning PATCH.)
		this.gatherMs = performance.now() - started;
		this.surface();

	}

	// Under the ground's skin (see SKIN): back up on it, going as it was.
	surface() {

		const { RAPIER, world, body, drive } = this;
		if ( ! this.ground ) return false;
		const t = body.translation();
		const down = world.castRay( new RAPIER.Ray( { x: t.x, y: t.y + 0.5, z: t.z }, { x: 0, y: - 1, z: 0 } ), SKIN.below + 0.5, true, undefined, undefined, undefined, body );
		if ( down ) return false;
		const top = world.castRay( new RAPIER.Ray( { x: t.x, y: t.y + SKIN.look, z: t.z }, { x: 0, y: - 1, z: 0 } ), SKIN.look, true, undefined, undefined, undefined, body );
		if ( ! top ) return false;
		const y = t.y + SKIN.look - top.timeOfImpact;
		body.setTranslation( { x: t.x, y: y + 0.15, z: t.z }, true );
		const v = body.linvel();
		body.setLinvel( { x: v.x, y: Math.max( 0, v.y ), z: v.z }, true );
		this.lastVel.set( v.x, Math.max( 0, v.y ), v.z );
		return true;

	}

	// A frame: the inputs as drive.js read them. Leaves drive.js's east, north, y, heading, pitch,
	// roll, speed, vy and grounded where the body is, and the pivot posed.
	step( dt, { throttle, brake, handbrake, steer, boosting, top, accel, brakeRate, reverse } ) {

		const started = performance.now();
		if ( this.drive.entry !== this.entry ) this.build();
		const { drive, body, vehicle, world } = this;
		this.follow();
		world.gravity = { x: 0, y: - drive.fall, z: 0 };

		const at = body.translation();
		_v.set( at.x, at.y, at.z );
		if ( ! this.patch || _v.distanceTo( this.patch.at ) > PATCH.move || drive.clock - this.patch.time > PATCH.every ) this.gather( _v.clone() );

		const speed = vehicle.currentVehicleSpeed();
		// Its own forward speed is along -Z: the controller's is along +Z.
		const forward = - speed;
		const lock = MathUtilsLerp( CAR.lock[ 0 ], CAR.lock[ 1 ], Math.min( 1, Math.abs( forward ) / CAR.lockFade ) ) * Math.PI / 180;
		this.steer += ( steer - this.steer ) * Math.min( 1, dt * CAR.steer );
		const force = this.mass * accel * ( boosting ? 2 : 1 );
		let engine = 0;
		let braking = 0;
		if ( throttle && forward > - 0.5 ) engine = forward < top || boosting ? force : 0;
		else if ( brake && forward > 0.5 ) braking = this.mass * brakeRate * CAR.brakeForce;
		else if ( brake ) engine = forward > - reverse ? - force * 0.6 : 0;
		else if ( throttle ) braking = this.mass * brakeRate * CAR.brakeForce;
		else braking = this.mass * 0.4;
		for ( const { i, front } of this.wheels ) {

			// Driven at all four (karts and trucks alike), steered at the front.
			vehicle.setWheelEngineForce( i, - engine / 4 );
			vehicle.setWheelSteering( i, front ? - this.steer * lock : 0 );
			const hand = handbrake && ! front;
			vehicle.setWheelBrake( i, ( braking / 4 + ( hand ? this.mass * 3 : 0 ) ) * STEP );
			vehicle.setWheelFrictionSlip( i, CAR.slip * ( hand ? CAR.handbrake : 1 ) * ( drive.surfaceOf?.()?.grip ?? 1 ) );

		}

		this.leftover = Math.min( this.leftover + dt, STEP * MOST_STEPS );
		let hit = 0;
		while ( this.leftover >= STEP ) {

			// A little downforce with speed, as a car's shape gives it, so it holds the road at speed.
			const down = CAR.downforce * this.mass * Math.min( 1, Math.abs( forward ) / 40 ) * drive.fall;
			if ( this.wheels.some( ( { i } ) => vehicle.wheelIsInContact( i ) ) ) body.applyImpulse( _w.set( 0, - down * STEP, 0 ).applyQuaternion( body.rotation() ), true );
			vehicle.updateVehicle( STEP );
			world.step();
			this.leftover -= STEP;
			const v = body.linvel();
			_w.set( v.x, v.y, v.z );
			// What it lost along the ground in the step (a landing's drop isn't a crash).
			hit = Math.max( hit, Math.hypot( _w.x - this.lastVel.x, _w.z - this.lastVel.z ) );
			this.lastVel.copy( _w );

		}

		this.read();
		this.lean( dt );
		this.air = drive.grounded ? 0 : ( this.air || 0 ) + dt;
		if ( this.air > 0.3 && this.surface() ) this.read();
		// How much its tyres are sliding (0 to 1), for the squeal and the skid marks.
		const v = body.linvel();
		const along = Math.abs( _fwd.set( 0, 0, - 1 ).applyQuaternion( _q ).dot( _w.set( v.x, v.y, v.z ) ) );
		const across = Math.abs( _fwd.set( 1, 0, 0 ).applyQuaternion( _q ).dot( _w ) );
		this.sliding = drive.grounded ? Math.min( 1, Math.max( 0, ( across - 1.5 ) / 4 ) + ( handbrake && along > 3 ? 0.6 : 0 ) ) : 0;
		// (How long a frame's physics takes, ms, smoothed: for checking its cost.)
		this.ms = ( this.ms ?? 0 ) * 0.9 + ( performance.now() - started ) * 0.1;
		if ( this.rightIfOver( dt ) ) return 0;
		return hit;

	}

	// The body's lean (see LEAN), from how its speed changed across and along it this frame.
	lean( dt ) {

		const { body, drive } = this;
		const v = body.linvel();
		_w.set( v.x, v.y, v.z );
		const was = this.leanVel ?? _w.clone();
		this.leanVel = _w.clone();
		this.leaning ??= { roll: 0, pitch: 0 };
		if ( dt <= 0 ) return;
		const accel = _v.copy( _w ).sub( was ).divideScalar( dt );
		const across = drive.grounded ? accel.dot( _fwd.set( 1, 0, 0 ).applyQuaternion( _q ) ) : 0;
		const along = drive.grounded ? accel.dot( _fwd.set( 0, 0, - 1 ).applyQuaternion( _q ) ) : 0;
		const k = Math.min( 1, dt * LEAN.ease );
		const clamp = x => Math.max( - LEAN.most, Math.min( LEAN.most, x ) );
		this.leaning.roll += ( clamp( across * LEAN.roll ) - this.leaning.roll ) * k;
		this.leaning.pitch += ( clamp( along * LEAN.pitch ) - this.leaning.pitch ) * k;
		drive.entry.pivot.quaternion.multiply( _lean.setFromEuler( _euler.set( this.leaning.pitch, 0, this.leaning.roll, 'YXZ' ) ) );

	}

	// drive.js's state from the body.
	read() {

		const { drive, body, vehicle } = this;
		const t = body.translation();
		const r = body.rotation();
		_q.set( r.x, r.y, r.z, r.w );
		const { pivot } = drive.entry;
		pivot.position.set( t.x, t.y, t.z );
		pivot.quaternion.copy( _q );
		const enu = localToEnu( _v.set( t.x, t.y, t.z ) );
		_euler.setFromQuaternion( _q, 'YXZ' );
		drive.east = enu.east;
		drive.north = enu.north;
		drive.y = enu.up;
		drive.heading = yawToHeading( _euler.y );
		drive.course = drive.heading;
		drive.pitch = _euler.x;
		drive.roll = _euler.z;
		drive.steer = this.steer;
		drive.speed = - vehicle.currentVehicleSpeed();
		drive.vy = body.linvel().y;
		const contacts = this.wheels.filter( ( { i } ) => vehicle.wheelIsInContact( i ) ).length;
		drive.grounded = contacts > 0;
		drive.airTime = drive.grounded ? 0 : ( drive.airTime || 0 );
		_up.set( 0, 1, 0 ).applyQuaternion( _q );
		this.up = _up.y;
		if ( contacts >= 3 && _up.y > 0.8 ) drive.lastSafe = drive.recentGood = { east: drive.east, north: drive.north, y: drive.y };
		this.written = { east: drive.east, north: drive.north, y: drive.y, heading: drive.heading };

	}

	// On its roof or side, nearly stopped: back on its wheels where it is (as a marshal would). Fallen
	// out of the world: put back where it last stood.
	rightIfOver( dt ) {

		const { drive, body } = this;
		const slow = body.linvel();
		if ( this.up < UPRIGHT.up && Math.hypot( slow.x, slow.y, slow.z ) < UPRIGHT.speed ) this.upsideDown += dt;
		else this.upsideDown = 0;
		const fell = drive.lastSafe && drive.y < drive.lastSafe.y - drive.fallReset;
		if ( this.upsideDown < UPRIGHT.time && ! fell ) return false;
		if ( fell ) Object.assign( drive, drive.lastSafe );
		Object.assign( drive, { speed: 0, vy: 0, pitch: 0, roll: 0, y: drive.y + 0.6 } );
		this.place();
		this.read();
		drive.hud.flash( 'Back on its wheels' );
		return true;

	}

	// How each wheel sits: steered, and how far its spring is out (m), for the wheels' models.
	wheelState( i ) {

		const { vehicle } = this;
		return { contact: vehicle.wheelIsInContact( i ), length: vehicle.wheelSuspensionLength( i ) ?? CAR.rest };

	}

	dispose() {

		if ( this.world ) this.world.free();
		this.world = null;
		this.ground = null;
		this.vehicle = null;
		this.body = null;
		this.entry = null;

	}

}

function MathUtilsLerp( a, b, t ) {

	return a + ( b - a ) * t;

}

function isInside( object, root ) {

	for ( let o = object; o; o = o.parent ) if ( o === root ) return true;
	return false;

}
