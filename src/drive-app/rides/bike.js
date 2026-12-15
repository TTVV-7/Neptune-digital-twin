import { CapsuleGeometry, CylinderGeometry, Group, LatheGeometry, Mesh, RingGeometry, SphereGeometry, TorusGeometry, Vector2, Vector3 } from 'three';
import { BLACK, bent, block, mat, merge, paint, rod, tube } from './parts.js';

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
const HANDS = [ 0.205, 0.93, - 0.6 ];
const FRAME_COLOUR = 0xe6262e;
// The jersey's colour (its band is white; the shorts black).
const JERSEY = 0x1767d6;

// Keys pedal as a strong amateur would (about 250 W on the flat holds near 36 km/h); ride mode's own
// speed comes from the watts (ride-rules.js).
export const BIKE_DRIVE = {
	topSpeed: 45, accel: 2.2, brake: 6, reverse: 4,
	cab: { ahead: 0.35, right: 0, up: 1.62 },
	handling: { grip: 10, slip: 1.2, turn: [ 90, 35 ], lock: 30, drag: 1.4, air: 0.6 },
	// A two-wheeler, for drive.js: one tyre track behind it, not two. (It leans its own way, in
	// ride mode, rather than as cars.js's bikes do.)
	bike: {},
};

export function makeBike() {

	const bike = new Group();
	bike.name = 'Road bike';
	bike.userData.cadence = null;
	const frame = new Group();
	bike.add( frame );
	const paintwork = mat( FRAME_COLOUR, { roughness: 0.28, metalness: 0.35 } );
	const alloy = mat( 0x9aa1a8, { roughness: 0.3, metalness: 0.85 } );
	const carbon = mat( 0x141518, { roughness: 0.35, metalness: 0.4 } );
	const tape = mat( 0x15171a, { roughness: 0.8 } );

	// The frame: aero tubes (narrower side to side than front to back), a sloping top tube, the stays
	// to the rear axle, and the head tube.
	const seatCluster = [ 0, 0.86, 0.17 ];
	const headTop = [ 0, 0.9, - 0.38 ];
	const headBottom = [ 0, 0.72, - 0.43 ];
	const bb = BB.toArray();
	const aero = ( mesh, width = 0.65 ) => {

		mesh.scale.x = width;
		return paint( mesh );

	};
	aero( tube( frame, seatCluster, headTop, 0.021, paintwork, 10 ), 0.8 );
	aero( tube( frame, headBottom, bb, 0.03, paintwork, 10 ) );
	aero( tube( frame, bb, [ 0, 0.9, 0.18 ], 0.024, paintwork, 10 ) );
	aero( tube( frame, headTop, headBottom, 0.027, paintwork, 10 ), 0.8 );
	for ( const side of [ - 1, 1 ] ) {

		paint( tube( frame, [ side * 0.03, BB.y, BB.z ], [ side * 0.06, WHEEL, REAR_AXLE ], 0.012, paintwork, 6 ) );
		paint( tube( frame, [ side * 0.02, seatCluster[ 1 ] - 0.02, seatCluster[ 2 ] ], [ side * 0.06, WHEEL, REAR_AXLE ], 0.011, paintwork, 6 ) );

	}

	// A white band round the seat tube and the down tube's logo stripe.
	const white = mat( 0xf4f6f8, { roughness: 0.4 } );
	tube( frame, [ 0, 0.74, 0.135 ], [ 0, 0.78, 0.147 ], 0.0245, white, 10 ).scale.x = 0.67;
	tube( frame, [ 0, 0.6, - 0.31 ], [ 0, 0.47, - 0.2 ], 0.0305, white, 10 ).scale.x = 0.66;

	// The seatpost and a racing saddle: a narrow nose, a wider back.
	tube( frame, [ 0, 0.9, 0.18 ], [ 0, 0.985, 0.2 ], 0.014, carbon, 8 );
	const saddleMat = mat( 0x101114, { roughness: 0.55 } );
	const back = new Mesh( new SphereGeometry( 1, 14, 6 ), saddleMat );
	back.scale.set( 0.07, 0.022, 0.065 );
	back.position.set( 0, 1.0, 0.23 );
	frame.add( back );
	const nose = new Mesh( new CapsuleGeometry( 0.022, 0.15, 3, 8 ).rotateX( Math.PI / 2 ), saddleMat );
	nose.scale.y = 0.8;
	nose.position.set( 0, 1.0, 0.13 );
	frame.add( nose );

	// The drivetrain: a chainring and its spider, the cassette, the chain between them, the
	// derailleurs; the brake calipers.
	const ring = new Mesh( new TorusGeometry( 0.1, 0.007, 4, 32 ).rotateY( Math.PI / 2 ), alloy );
	ring.position.set( 0.065, BB.y, BB.z );
	frame.add( ring );
	const inner = new Mesh( new TorusGeometry( 0.078, 0.005, 4, 28 ).rotateY( Math.PI / 2 ), alloy );
	inner.position.set( 0.058, BB.y, BB.z );
	frame.add( inner );
	for ( let i = 0; i < 4; i ++ ) {

		const a = i / 4 * Math.PI * 2 + 0.4;
		tube( frame, [ 0.066, BB.y, BB.z ], [ 0.066, BB.y + Math.cos( a ) * 0.095, BB.z + Math.sin( a ) * 0.095 ], 0.008, carbon, 4 );

	}

	rod( frame, alloy, 0.045, 0.035, 'x', [ 0.075, WHEEL, REAR_AXLE ], 14 );
	const chain = mat( 0x55595e, { roughness: 0.4, metalness: 0.7 } );
	tube( frame, [ 0.065, BB.y + 0.1, BB.z ], [ 0.07, WHEEL + 0.045, REAR_AXLE ], 0.005, chain, 4 );
	tube( frame, [ 0.065, BB.y - 0.1, BB.z ], [ 0.07, WHEEL - 0.08, REAR_AXLE + 0.02 ], 0.005, chain, 4 );
	block( frame, carbon, [ 0.02, 0.1, 0.04 ], [ 0.08, WHEEL - 0.07, REAR_AXLE + 0.01 ], [ 0.3, 0, 0 ] );
	block( frame, carbon, [ 0.02, 0.03, 0.06 ], [ 0.045, 0.43, 0.09 ] );
	block( frame, carbon, [ 0.06, 0.03, 0.03 ], [ 0, 0.6, 0.34 ] );
	// A bottle in its cage on the down tube.
	tube( frame, [ 0, 0.5, - 0.22 ], [ 0, 0.68, - 0.32 ], 0.034, mat( 0x2ec4b6, { roughness: 0.5 } ), 10 );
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
	for ( const side of [ - 1, 1 ] ) aero( tube( fork, [ side * 0.03, - 0.08, - 0.02 ], [ side * 0.05, axleFromHead.y, axleFromHead.z ], 0.014, paintwork, 8 ), 0.75 );
	block( fork, carbon, [ 0.07, 0.025, 0.04 ], [ 0, - 0.1, - 0.03 ] );
	tube( fork, [ 0, 0.09, 0.02 ], [ 0, 0.1, - 0.12 ], 0.017, carbon, 8 );
	// A bike computer on its mount, ahead of the stem.
	block( fork, carbon, [ 0.05, 0.015, 0.075 ], [ 0, 0.125, - 0.16 ], [ - 0.2, 0, 0 ] );
	block( fork, mat( 0x7fb7a5, { roughness: 0.15, metalness: 0.3 } ), [ 0.04, 0.003, 0.055 ], [ 0, 0.134, - 0.162 ], [ - 0.2, 0, 0 ] );
	// Drop bars: across the top, forward to the hoods, then curving down and back to the drops.
	tube( fork, [ - 0.2, 0.1, - 0.12 ], [ 0.2, 0.1, - 0.12 ], 0.013, tape, 8 );
	for ( const side of [ - 1, 1 ] ) {

		bent( fork, [ [ side * 0.2, 0.1, - 0.12 ], [ side * 0.205, 0.1, - 0.19 ], [ side * 0.21, 0.07, - 0.245 ], [ side * 0.21, 0.0, - 0.245 ], [ side * 0.21, - 0.045, - 0.2 ], [ side * 0.21, - 0.05, - 0.13 ] ], 0.012, tape, 14 );
		// The brake hoods and their levers.
		const hood = new Mesh( new CapsuleGeometry( 0.018, 0.05, 3, 8 ).rotateX( Math.PI / 2 ), carbon );
		hood.position.set( side * 0.205, 0.115, - 0.21 );
		hood.rotation.x = - 0.25;
		fork.add( hood );
		tube( fork, [ side * 0.205, 0.1, - 0.235 ], [ side * 0.205, - 0.02, - 0.25 ], 0.006, alloy, 4 );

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

		const arm = block( cranks, carbon, [ 0.016, CRANK, 0.028 ], [ side * 0.085, side * - CRANK / 2, 0 ] );
		arm.userData.side = side;
		block( cranks, BLACK(), [ 0.07, 0.014, 0.06 ], [ side * 0.12, side * - CRANK, 0 ] );

	}

	// The rider, in kit: jersey, bib shorts, gloves, socks and shoes, a helmet and glasses, low over
	// the bars, hands on the hoods, legs going round with the cranks.
	const rider = new Group();
	bike.add( rider );
	const jersey = mat( JERSEY, { roughness: 0.65 } );
	const trim = mat( 0xf4f6f8, { roughness: 0.6 } );
	const shorts = mat( 0x111317, { roughness: 0.6 } );
	const skin = mat( 0xe0ac86, { roughness: 0.7 } );

	// Hips in the bib shorts on the saddle, a torso narrowing to the waist and flat front to back, a
	// white band across the chest.
	const pelvis = new Mesh( new SphereGeometry( 1, 14, 10 ), shorts );
	pelvis.scale.set( 0.13, 0.085, 0.115 );
	pelvis.position.set( 0, 1.065, 0.19 );
	rider.add( pelvis );
	const waist = new Vector3( 0, 1.08, 0.16 );
	const neck = new Vector3( 0, 1.39, - 0.25 );
	const torsoShape = [ [ 0.001, 0 ], [ 0.11, 0.01 ], [ 0.12, 0.1 ], [ 0.135, 0.24 ], [ 0.145, 0.36 ], [ 0.13, 0.45 ], [ 0.07, 0.52 ], [ 0.001, 0.53 ] ].map( ( [ r, y ] ) => new Vector2( r, y ) );
	const torso = new Mesh( new LatheGeometry( torsoShape, 14 ), jersey );
	torso.scale.set( 1.3, waist.distanceTo( neck ) / 0.53, 0.72 );
	torso.position.copy( waist );
	torso.quaternion.setFromUnitVectors( _up, neck.clone().sub( waist ).normalize() );
	rider.add( torso );
	const band = new Mesh( new LatheGeometry( [ [ 0.139, 0.27 ], [ 0.143, 0.3 ], [ 0.146, 0.33 ] ].map( ( [ r, y ] ) => new Vector2( r + 0.004, y ) ), 14 ), trim );
	band.scale.copy( torso.scale );
	band.position.copy( torso.position );
	band.quaternion.copy( torso.quaternion );
	rider.add( band );

	// The head, looking up the road from low over the bars: neck, helmet with its vents, glasses.
	limb( rider, neck.clone().add( new Vector3( 0, - 0.03, 0.03 ) ), [ 0, 1.45, - 0.33 ], 0.045, skin );
	const head = new Group();
	head.position.set( 0, 1.49, - 0.37 );
	rider.add( head );
	const face = new Mesh( new SphereGeometry( 0.09, 14, 10 ), skin );
	face.scale.set( 0.92, 1.05, 1 );
	head.add( face );
	const helmet = new Mesh( new SphereGeometry( 0.115, 18, 9, 0, Math.PI * 2, 0, Math.PI * 0.58 ), mat( 0xf4f6f8, { roughness: 0.3 } ) );
	helmet.scale.set( 0.98, 0.85, 1.28 );
	helmet.position.set( 0, 0.01, 0.015 );
	helmet.rotation.x = - 0.12;
	head.add( helmet );
	// Its vents: dark slots along the shell.
	const vent = mat( 0x1a1c20, { roughness: 0.6 } );
	for ( const x of [ - 0.04, 0, 0.04 ] ) {

		const slot = new Mesh( new SphereGeometry( 0.1165, 6, 6, Math.PI / 2 - 0.09 + x * 2.2, 0.18, 0.25, 0.55 ), vent );
		slot.scale.copy( helmet.scale );
		slot.position.copy( helmet.position );
		slot.rotation.copy( helmet.rotation );
		head.add( slot );

	}
	head.add( new Mesh( new SphereGeometry( 0.093, 14, 4, Math.PI * 1.15, Math.PI * 0.7, Math.PI * 0.4, Math.PI * 0.14 ), mat( 0x10161f, { roughness: 0.05, metalness: 0.9 } ) ) );
	head.userData.hideInCab = true;

	// Arms, bent at the elbow to the hoods: short sleeves, bare forearms, gloves.
	for ( const side of [ - 1, 1 ] ) {

		const shoulder = new Vector3( side * 0.17, 1.37, - 0.2 );
		const hand = new Vector3( side * HANDS[ 0 ], HANDS[ 1 ], HANDS[ 2 ] );
		const elbow = new Vector3( side * 0.215, 1.14, - 0.37 );
		const sleeveEnd = shoulder.clone().lerp( elbow, 0.55 );
		const ball = new Mesh( new SphereGeometry( 0.053, 10, 8 ), jersey );
		ball.position.copy( shoulder );
		rider.add( ball );
		limb( rider, shoulder, sleeveEnd, 0.052, jersey );
		limb( rider, sleeveEnd, elbow, 0.042, skin );
		limb( rider, elbow, hand, 0.036, skin );
		const glove = new Mesh( new SphereGeometry( 0.038, 10, 8 ), BLACK() );
		glove.scale.set( 0.9, 0.8, 1.25 );
		glove.position.copy( hand );
		rider.add( glove );

	}

	// The legs, posed each frame (pose below): thigh in the shorts to above the knee, a shin with a
	// calf and a white sock, and a white shoe on each pedal.
	const shoeMat = mat( 0xf2f3f5, { roughness: 0.4 } );
	const legs = [ - 1, 1 ].map( side => {

		const thigh = new Group();
		const upper = new Mesh( new CylinderGeometry( 0.058, 0.078, LEG * 0.78, 12 ), shorts );
		upper.position.y = - LEG / 2 + LEG * 0.39;
		const above = new Mesh( new CylinderGeometry( 0.046, 0.057, LEG * 0.24, 12 ), skin );
		above.position.y = LEG / 2 - LEG * 0.12;
		const kneecap = new Mesh( new SphereGeometry( 0.047, 10, 8 ), skin );
		kneecap.position.y = LEG / 2;
		thigh.add( upper, above, kneecap );
		const shin = new Group();
		const calf = new Mesh( new LatheGeometry( [ [ 0.044, 0 ], [ 0.054, 0.08 ], [ 0.055, 0.15 ], [ 0.045, 0.25 ], [ 0.034, 0.34 ], [ 0.03, LEG ] ].map( ( [ r, y ] ) => new Vector2( r, y ) ), 12 ), skin );
		calf.position.y = - LEG / 2;
		const sock = new Mesh( new CylinderGeometry( 0.033, 0.036, 0.08, 12 ), trim );
		sock.position.y = LEG / 2 - 0.05;
		shin.add( calf, sock );
		const shoe = new Group();
		const sole = new Mesh( new CapsuleGeometry( 0.037, 0.16, 3, 10 ).rotateX( Math.PI / 2 ), shoeMat );
		sole.scale.set( 0.95, 0.7, 1 );
		sole.position.set( 0, 0, - 0.02 );
		shoe.add( sole );
		rider.add( thigh, shin, shoe );
		return { side, thigh, shin, shoe };

	} );

	// Its parts, for its Blender art to go into (bike-art.js).
	bike.userData.parts = { frame, rider, spinners: spinners.map( ( spinner, i ) => ( { spinner, front: i === 0, side: 1 } ) ), hips: HIP.toArray(), hands: HANDS, jersey: JERSEY, pedal: null, pose: () => pose() };
	let crank = 0;
	let roll = 0;
	const hip = new Vector3();
	const foot = new Vector3();
	const knee = new Vector3();
	const pose = () => {

		cranks.rotation.x = - crank;
		// Dressed in its Blender art (bike-art.js), the rider's own legs go round.
		const { pedal } = bike.userData.parts;
		if ( pedal ) {

			pedal( ...[ - 1, 1 ].map( side => {

				const a = crank + ( side > 0 ? 0 : Math.PI );
				return [ [ side * 0.12, BB.y - Math.cos( a ) * CRANK, BB.z - Math.sin( a ) * CRANK ], a ];

			} ) );
			return;

		}

		for ( const { side, thigh, shin, shoe } of legs ) {

			// Each foot on its pedal, half a turn from the other's.
			const a = crank + ( side > 0 ? 0 : Math.PI );
			foot.set( side * 0.12, BB.y - Math.cos( a ) * CRANK, BB.z - Math.sin( a ) * CRANK );
			hip.set( side * 0.095, HIP.y, HIP.z );
			kneeOf( hip, foot, knee );
			place( thigh, hip, knee );
			place( shin, knee, foot );
			// The shoe on the pedal, its heel dropping a little at the top of the stroke.
			shoe.position.copy( foot ).setY( foot.y + 0.035 );
			shoe.rotation.x = 0.1 + Math.sin( a ) * 0.12;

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

// A 700c wheel: a thin tyre, a deep carbon rim with its white logo band, 20 bladed spokes laced to
// both sides of the hub; spinning about x.
function wheel( parent, alloy ) {

	const spinner = new Group();
	parent.add( spinner );
	spinner.add( new Mesh( new TorusGeometry( WHEEL - 0.012, 0.012, 8, 40 ).rotateY( Math.PI / 2 ), mat( 0x17181a, { roughness: 0.9 } ) ) );
	const rim = new Mesh( new CylinderGeometry( WHEEL - 0.022, WHEEL - 0.022, 0.022, 40, 1, true ).rotateZ( Math.PI / 2 ), mat( 0x1c1e22, { roughness: 0.35, metalness: 0.5 } ) );
	spinner.add( rim );
	const inside = new Mesh( new CylinderGeometry( WHEEL - 0.07, WHEEL - 0.07, 0.018, 40, 1, true ).rotateZ( Math.PI / 2 ), rim.material );
	spinner.add( inside );
	for ( const side of [ - 1, 1 ] ) {

		const face = new Mesh( new RingGeometry( WHEEL - 0.07, WHEEL - 0.022, 40 ).rotateY( side * Math.PI / 2 ), rim.material );
		face.position.x = side * 0.011;
		spinner.add( face );
		const logo = new Mesh( new RingGeometry( WHEEL - 0.05, WHEEL - 0.04, 40, 1, 0.3, 1.2 ).rotateY( side * Math.PI / 2 ), mat( 0xf4f6f8, { roughness: 0.4 } ) );
		logo.position.x = side * 0.0115;
		spinner.add( logo );

	}

	for ( let i = 0; i < 20; i ++ ) {

		const angle = i / 20 * Math.PI * 2;
		const side = i % 2 ? 1 : - 1;
		const spoke = tube( spinner, [ side * 0.024, Math.cos( angle ) * 0.02, Math.sin( angle ) * 0.02 ], [ side * 0.004, Math.cos( angle ) * ( WHEEL - 0.07 ), Math.sin( angle ) * ( WHEEL - 0.07 ) ], 0.0022, alloy, 3 );
		spoke.scale.z = 0.5;

	}

	rod( spinner, alloy, 0.018, 0.075, 'x', [ 0, 0, 0 ], 10 );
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
