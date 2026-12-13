import { CapsuleGeometry, Group, Mesh, SphereGeometry, TorusGeometry, Vector3 } from 'three';
import { BLACK, DARK, block, mat, merge, paint, rod, tube } from './parts.js';

// A road bike and its rider, drawn for World Drive: the ride of ride mode (ride-mode.js), where real
// legs on a smart trainer or a power meter make it go. 1.7 m long on 700c wheels, on y = 0, facing -Z.
// Its wheels spin with the speed, the bars turn with the steering, and the rider's legs go round with
// the cranks at the cadence their sensor says (userData.cadence, set by ride-mode.js), or a steady
// 85 rpm while it's moving without one.
//
// Ridden without sensors (picked from the rides like any other), W pedals as a strong amateur would.

const WHEEL = 0.34;
const FRONT_AXLE = - 0.5;
const REAR_AXLE = 0.5;
const BB = new Vector3( 0, 0.28, 0.04 );
const CRANK = 0.17;
const HIP = new Vector3( 0, 1.0, 0.22 );
// Thigh and shin: the same length, so the knee's found from the hip and foot alone.
const LEG = 0.45;
const SHOULDER = new Vector3( 0, 1.38, - 0.22 );
const HANDS = [ 0.2, 0.9, - 0.56 ];
const FRAME_COLOUR = 0xe6262e;
const KIT = 0x1d2b44;

// Keys pedal as a strong amateur would (about 250 W on the flat holds near 36 km/h); ride mode's own
// speed comes from the watts (ride-rules.js).
export const BIKE_DRIVE = {
	topSpeed: 45, accel: 2.2, brake: 6, reverse: 4,
	cab: { ahead: 0.35, right: 0, up: 1.62 },
	handling: { grip: 10, slip: 1.2, turn: [ 90, 35 ], lock: 30, drag: 1.4, air: 0.6, launch: 0.4 },
};

export function makeBike() {

	const bike = new Group();
	bike.name = 'Road bike';
	bike.userData.cadence = null;
	const frame = new Group();
	bike.add( frame );
	const paintwork = mat( FRAME_COLOUR, { roughness: 0.3, metalness: 0.3 } );
	const alloy = mat( 0x9aa1a8, { roughness: 0.3, metalness: 0.85 } );
	const tape = mat( 0x15171a, { roughness: 0.8 } );

	// The frame: top, down and seat tubes, the stays to the rear axle, and the head tube.
	const seatCluster = [ 0, 0.86, 0.17 ];
	const headTop = [ 0, 0.9, - 0.38 ];
	const headBottom = [ 0, 0.72, - 0.43 ];
	const bb = BB.toArray();
	paint( tube( frame, seatCluster, headTop, 0.022, paintwork, 8 ) );
	paint( tube( frame, headBottom, bb, 0.028, paintwork, 8 ) );
	paint( tube( frame, bb, [ 0, 0.9, 0.18 ], 0.024, paintwork, 8 ) );
	paint( tube( frame, headTop, headBottom, 0.026, paintwork, 8 ) );
	for ( const side of [ - 1, 1 ] ) {

		paint( tube( frame, [ side * 0.03, BB.y, BB.z ], [ side * 0.06, WHEEL, REAR_AXLE ], 0.012, paintwork, 6 ) );
		paint( tube( frame, [ side * 0.02, seatCluster[ 1 ] - 0.02, seatCluster[ 2 ] ], [ side * 0.06, WHEEL, REAR_AXLE ], 0.011, paintwork, 6 ) );

	}

	// The seatpost and saddle, a chainring and the rear cogs.
	tube( frame, [ 0, 0.9, 0.18 ], [ 0, 0.98, 0.2 ], 0.014, alloy, 6 );
	block( frame, BLACK(), [ 0.13, 0.04, 0.27 ], [ 0, 1.0, 0.18 ] );
	const ring = new Mesh( new TorusGeometry( 0.1, 0.008, 4, 24 ).rotateY( Math.PI / 2 ), alloy );
	ring.position.set( 0.06, BB.y, BB.z );
	frame.add( ring );
	rod( frame, alloy, 0.045, 0.03, 'x', [ 0.07, WHEEL, REAR_AXLE ], 12 );
	// A bottle on the down tube.
	tube( frame, [ 0, 0.5, - 0.22 ], [ 0, 0.68, - 0.32 ], 0.035, mat( 0x2ec4b6, { roughness: 0.5 } ), 8 );
	merge( frame );

	// The front end turns with the bars: the fork, the stem and the drop bars, the front wheel.
	const steering = new Group();
	steering.position.set( 0, 0.81, - 0.405 );
	// (Turned about the head tube, leaning back 17° from upright.)
	steering.rotation.x = - 0.3;
	bike.add( steering );
	const fork = new Group();
	fork.rotation.x = 0.3;
	steering.add( fork );
	const axleFromHead = new Vector3( 0, WHEEL - 0.81, FRONT_AXLE + 0.405 );
	for ( const side of [ - 1, 1 ] ) paint( tube( fork, [ side * 0.03, - 0.08, - 0.02 ], [ side * 0.05, axleFromHead.y, axleFromHead.z ], 0.013, paintwork, 6 ) );
	tube( fork, [ 0, 0.09, 0.02 ], [ 0, 0.1, - 0.12 ], 0.016, alloy, 6 );
	// Drop bars: across the top, then down and back to the hoods and drops.
	const bars = [ [ - 0.2, 0.1, - 0.13 ], [ 0.2, 0.1, - 0.13 ] ];
	tube( fork, ...bars, 0.013, tape, 6 );
	for ( const side of [ - 1, 1 ] ) {

		tube( fork, [ side * 0.2, 0.1, - 0.13 ], [ side * 0.2, 0.08, - 0.22 ], 0.013, tape, 6 );
		tube( fork, [ side * 0.2, 0.08, - 0.22 ], [ side * 0.2, - 0.04, - 0.2 ], 0.013, tape, 6 );
		tube( fork, [ side * 0.2, - 0.04, - 0.2 ], [ side * 0.2, - 0.06, - 0.12 ], 0.013, tape, 6 );
		// Brake hoods.
		block( fork, DARK(), [ 0.03, 0.05, 0.06 ], [ side * 0.2, 0.11, - 0.22 ] );

	}

	const spinners = [];
	const frontHub = new Group();
	frontHub.position.copy( axleFromHead );
	fork.add( frontHub );
	spinners.push( wheel( frontHub, alloy ) );
	const rearHub = new Group();
	rearHub.position.set( 0, WHEEL, REAR_AXLE );
	bike.add( rearHub );
	spinners.push( wheel( rearHub, alloy ) );

	// The cranks and pedals, turned about the bottom bracket.
	const cranks = new Group();
	cranks.position.copy( BB );
	bike.add( cranks );
	for ( const side of [ - 1, 1 ] ) {

		const arm = block( cranks, alloy, [ 0.015, CRANK, 0.025 ], [ side * 0.085, side * - CRANK / 2, 0 ] );
		arm.userData.side = side;
		block( cranks, BLACK(), [ 0.08, 0.015, 0.05 ], [ side * 0.12, side * - CRANK, 0 ] );

	}

	// The rider: a torso leaning to the bars, arms to the hoods, a helmeted head, legs that pedal.
	const rider = new Group();
	bike.add( rider );
	const kit = mat( KIT, { roughness: 0.7 } );
	const skin = mat( 0xe0ac86, { roughness: 0.7 } );
	limb( rider, HIP.clone().setY( HIP.y + 0.05 ), SHOULDER, 0.15, kit );
	const head = new Group();
	head.position.set( 0, SHOULDER.y + 0.16, SHOULDER.z - 0.12 );
	rider.add( head );
	head.add( new Mesh( new SphereGeometry( 0.1, 12, 8 ), skin ) );
	const helmet = new Mesh( new SphereGeometry( 0.125, 12, 6, 0, Math.PI * 2, 0, Math.PI * 0.5 ), mat( 0xf4f6f8, { roughness: 0.3 } ) );
	helmet.scale.set( 1, 0.9, 1.25 );
	helmet.position.y = 0.02;
	head.add( helmet );
	head.add( Object.assign( new Mesh( new SphereGeometry( 0.103, 12, 4, Math.PI * 1.2, Math.PI * 0.6, Math.PI * 0.42, Math.PI * 0.12 ), mat( 0x10161f, { roughness: 0.05, metalness: 0.9 } ) ) ) );
	limb( head, [ 0, - 0.17, 0.06 ], [ 0, - 0.06, 0.02 ], 0.045, skin );
	head.userData.hideInCab = true;
	for ( const side of [ - 1, 1 ] ) {

		const shoulder = [ side * 0.18, SHOULDER.y - 0.02, SHOULDER.z + 0.02 ];
		const hand = [ side * HANDS[ 0 ], HANDS[ 1 ], HANDS[ 2 ] ];
		const elbow = [ side * 0.21, ( shoulder[ 1 ] + hand[ 1 ] ) / 2 - 0.02, ( shoulder[ 2 ] + hand[ 2 ] ) / 2 + 0.06 ];
		limb( rider, shoulder, elbow, 0.045, kit );
		limb( rider, elbow, hand, 0.04, skin );

	}

	// The legs, posed each frame (pose below): thigh and shin, a shoe on each.
	const legs = [ - 1, 1 ].map( side => {

		const thigh = new Mesh( new CapsuleGeometry( 0.07, LEG - 0.1, 2, 7 ), kit );
		const shin = new Mesh( new CapsuleGeometry( 0.05, LEG - 0.08, 2, 7 ), skin );
		const shoe = new Mesh( new CapsuleGeometry( 0.035, 0.12, 2, 6 ).rotateX( Math.PI / 2 ), BLACK() );
		rider.add( thigh, shin, shoe );
		return { side, thigh, shin, shoe };

	} );

	let crank = 0;
	let roll = 0;
	const hip = new Vector3();
	const foot = new Vector3();
	const knee = new Vector3();
	const pose = () => {

		cranks.rotation.x = - crank;
		for ( const { side, thigh, shin, shoe } of legs ) {

			// Each foot on its pedal, half a turn from the other's.
			const a = crank + ( side > 0 ? 0 : Math.PI );
			foot.set( side * 0.12, BB.y - Math.cos( a ) * CRANK, BB.z - Math.sin( a ) * CRANK );
			hip.set( side * 0.1, HIP.y, HIP.z );
			kneeOf( hip, foot, knee );
			place( thigh, hip, knee );
			place( shin, knee, foot );
			shoe.position.copy( foot ).setY( foot.y + 0.03 ).setZ( foot.z - 0.03 );

		}

	};

	pose();
	bike.userData.onDrive = ( { steer, speed, dt } ) => {

		steering.rotation.y = - steer * 0.35;
		roll = ( roll + speed * dt / WHEEL ) % ( Math.PI * 2 );
		for ( const spinner of spinners ) spinner.rotation.x = - roll;
		const cadence = Number.isFinite( bike.userData.cadence ) ? bike.userData.cadence : Math.abs( speed ) > 0.6 ? 85 : 0;
		crank = ( crank + cadence / 60 * Math.PI * 2 * dt ) % ( Math.PI * 2 );
		pose();

	};

	return bike;

}

// A 700c wheel: tyre, deep rim, spokes and hub, spinning about x.
function wheel( parent, alloy ) {

	const spinner = new Group();
	parent.add( spinner );
	spinner.add( new Mesh( new TorusGeometry( WHEEL - 0.014, 0.014, 6, 32 ).rotateY( Math.PI / 2 ), mat( 0x17181a, { roughness: 0.9 } ) ) );
	spinner.add( paint( new Mesh( new TorusGeometry( WHEEL - 0.045, 0.02, 4, 32 ).rotateY( Math.PI / 2 ), mat( 0x1c1e22, { roughness: 0.35, metalness: 0.5 } ) ), 'rim' ) );
	for ( let i = 0; i < 12; i ++ ) {

		const angle = i / 12 * Math.PI * 2;
		const side = i % 2 ? 1 : - 1;
		tube( spinner, [ side * 0.025, 0, 0 ], [ 0, Math.cos( angle ) * ( WHEEL - 0.06 ), Math.sin( angle ) * ( WHEEL - 0.06 ) ], 0.002, alloy, 3 );

	}

	rod( spinner, alloy, 0.02, 0.07, 'x', [ 0, 0, 0 ], 8 );
	return spinner;

}

// The knee for a hip and a foot (legs of two LEGs): forward of the line between them, so it bends
// as a knee does.
function kneeOf( hip, foot, out ) {

	const dy = foot.y - hip.y;
	const dz = foot.z - hip.z;
	const d = Math.min( Math.hypot( dy, dz ), LEG * 2 - 1e-3 );
	const h = Math.sqrt( Math.max( 0, LEG * LEG - ( d / 2 ) ** 2 ) );
	// The perpendicular to hip-to-foot, in the bike's side plane, turned toward the front (-z).
	let ny = - dz / ( d || 1 );
	let nz = dy / ( d || 1 );
	if ( nz > 0 ) {

		ny = - ny;
		nz = - nz;

	}

	out.set( ( hip.x + foot.x ) / 2, ( hip.y + foot.y ) / 2 + ny * h, ( hip.z + foot.z ) / 2 + nz * h );
	return out;

}

const _up = new Vector3( 0, 1, 0 );
const _dir = new Vector3();
function place( mesh, a, b ) {

	mesh.position.copy( a ).add( b ).multiplyScalar( 0.5 );
	mesh.quaternion.setFromUnitVectors( _up, _dir.copy( b ).sub( a ).normalize() );

}

function limb( parent, a, b, radius, material ) {

	const start = new Vector3( ...( a.isVector3 ? a.toArray() : a ) );
	const end = new Vector3( ...( b.isVector3 ? b.toArray() : b ) );
	const mesh = new Mesh( new CapsuleGeometry( radius, Math.max( 0.01, start.distanceTo( end ) - radius ), 2, 8 ), material );
	place( mesh, start, end );
	parent.add( mesh );
	return mesh;

}
