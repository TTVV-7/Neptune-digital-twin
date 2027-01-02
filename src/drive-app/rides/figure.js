import { BufferAttribute, BufferGeometry, Group, MathUtils, Matrix4, Mesh, Quaternion, Vector3 } from 'three';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { empty, loadArt } from './art.js';
import { footAt } from '../foot-follow.js';
import { createMotion, strideRate, wear } from './figure-moves.js';

// The rides' drivers in their Blender art (scripts/blender/figure.py): one smooth figure on a
// skeleton, posed for each ride as parts.js's driver() sat its own (hips at `at`, hands on the wheel,
// feet at the pedals, leaning), then set in that pose as plain meshes, so a ride's driver costs what
// the old one did to draw. The suit takes the ride's colour; a helmet and visor (or a bus driver's
// cap) go on the head. driver() tags its body group with how it sat (userData.figure); a ride's build
// keeps the old driver if the art can't be had.

const suits = new Map();
const helmets = new Map();
const skins = new Map();
let gilded = null;
const _a = new Vector3();
const _b = new Vector3();
const _c = new Vector3();
const _q = new Quaternion();
const _p = new Quaternion();
const _m = new Matrix4();
// A boot's heel and toe, behind and ahead of its ankle (m).
const SOLE = [ 0.05, - 0.17 ];

// A ride's build with its drivers dressed in the figure, once that's loaded.
export function withDrivers( build ) {

	return async () => {

		const model = await build();
		await dressDrivers( model );
		return model;

	};

}

export async function dressDrivers( model ) {

	const bodies = [];
	model?.traverse( o => {

		if ( o.userData.figure ) bodies.push( o );

	} );
	if ( ! bodies.length ) return;
	const art = await loadArt( 'figure' );
	if ( ! art ) return;
	for ( const body of bodies ) {

		try {

			sit( body, art, body.userData.figure );

		} catch ( error ) {

			console.warn( 'Couldn\'t sit the Blender driver', error );

		}

	}

}

// In place of what's in `body` (a group at the hips, scaled to the driver's size), the figure as it
// sits there: hands at `hands` ([ x, y, z ] the right's, mirrored for the left), feet at z `feet`
// (and height `feetY`, the ankles, if not below the knees), all in the body's parent's frame, as
// driver() takes them.
export function sit( body, art, { at, hands, feet, feetY, suit, helmet, visor, cap, lean = 0.25, size = 1 } ) {

	const figure = clone( art.getObjectByName( 'figure' ) );
	for ( const name of [ 'kit', 'shoes' ] ) figure.getObjectByName( name )?.removeFromParent();
	empty( body );
	// How it's dressed, for walking out of the ride in the same (on-foot.js's dressOf).
	body.userData.dress = { suit, helmet, visor, cap };
	body.add( figure );
	const bone = name => figure.getObjectByName( name );
	// The headgear on the head's bone, as it was modelled on the head.
	const head = bone( 'head' );
	const gear = cap ? [ 'cap' ] : [ 'helmet', 'visor' ];
	body.updateWorldMatrix( true, true );
	for ( const name of gear ) {

		const part = art.getObjectByName( name ).clone( true );
		figure.add( part );
		part.updateWorldMatrix( true, true );
		head.attach( part );

	}

	// Leaning forward from the waist, the head kept up to look ahead.
	turn( bone( 'spine' ), body, 1, 0, 0, - lean * 0.55 );
	turn( bone( 'chest' ), body, 1, 0, 0, - lean * 0.45 );
	turn( bone( 'neck' ), body, 1, 0, 0, lean * 0.7 );
	// Arms to the wheel and legs to the pedals, each bending at its middle joint.
	const local = ( [ x, y, z ] ) => [ ( x - at[ 0 ] ) / size, ( y - at[ 1 ] ) / size, ( z - at[ 2 ] ) / size ];
	const [ hx, hy, hz ] = local( hands );
	const footZ = ( feet - at[ 2 ] ) / size;
	const ankleY = feetY === undefined ? - 0.36 : ( feetY - at[ 1 ] ) / size;
	for ( const [ s, n ] of [ [ - 1, 'L' ], [ 1, 'R' ] ] ) {

		reach( body, bone( `upperarm_${ n }` ), bone( `forearm_${ n }` ), bone( `hand_${ n }` ), [ s * Math.abs( hx ), hy, hz + 0.05 ], [ s, - 0.7, 0.45 ] );
		aim( bone( `hand_${ n }` ), body, [ s * Math.abs( hx ) * 0.9, hy - 0.01, hz - 0.1 ] );
		reach( body, bone( `thigh_${ n }` ), bone( `shin_${ n }` ), bone( `foot_${ n }` ), [ s * 0.12, ankleY, footZ + 0.08 ], [ s * 0.15, 0.4, - 1 ] );
		const ankle = bone( `foot_${ n }` ).getWorldPosition( _c );
		body.worldToLocal( ankle );
		aim( bone( `foot_${ n }` ), body, [ ankle.x, ankle.y - 0.06, ankle.z - 0.16 ] );

	}

	// Set in that pose: each skinned mesh's vertices where its bones put them, as plain meshes. (Its
	// own updateMatrixWorld keeps a skinned mesh's bind matrix's inverse up to date with where it is.)
	body.updateWorldMatrix( true, false );
	body.updateMatrixWorld( true );
	const meshes = [];
	figure.traverse( o => {

		if ( o.isSkinnedMesh ) meshes.push( set( o, body ) );
		else if ( o.isMesh ) {

			const m = new Mesh( o.geometry, o.material );
			_m.copy( body.matrixWorld ).invert().multiply( o.matrixWorld );
			m.applyMatrix4( _m );
			m.userData.hideInCab = true;
			meshes.push( m );

		}

	} );
	body.remove( figure );
	for ( const m of meshes ) {

		m.castShadow = true;
		m.receiveShadow = true;
		const name = m.material.name.replace( /\.\d+$/, '' );
		if ( name === 'suit' ) m.material = shade( suits, m.material, suit );
		else if ( name === 'helmet' ) m.material = shade( helmets, m.material, helmet );
		else if ( name === 'visor' ) m.material = shade( helmets, m.material, visor );
		else if ( name === 'cap' ) m.material = shade( suits, m.material, suit );
		if ( [ 'skin', 'eye', 'helmet', 'visor', 'cap', 'peak' ].includes( name ) ) m.userData.hideInCab = true;
		body.add( m );

	}

}

// The road bike's rider (bike.js): the figure in cycling kit (its jersey in `jersey`) and a road
// helmet, hips at `at` (in the body's parent's frame, as the body is), bent over to the bars with
// hands at `hands` (the right's, mirrored for the left), and left skinned, so its legs can go round
// with the pedals: returns pedal( left, right ), each foot's pedal [ x, y, z ] and its crank's angle.
export function ride( body, art, { at, hands, jersey, lean = 1.3 } ) {

	const figure = clone( art.getObjectByName( 'figure' ) );
	for ( const name of [ 'suit', 'boots' ] ) figure.getObjectByName( name )?.removeFromParent();
	empty( body );
	body.userData.dress = { suit: jersey };
	body.add( figure );
	const bone = name => figure.getObjectByName( name );
	body.updateWorldMatrix( true, true );
	const helmet = art.getObjectByName( 'road_helmet' ).clone( true );
	figure.add( helmet );
	helmet.updateWorldMatrix( true, true );
	bone( 'head' ).attach( helmet );
	turn( bone( 'spine' ), body, 1, 0, 0, - lean * 0.55 );
	turn( bone( 'chest' ), body, 1, 0, 0, - lean * 0.45 );
	turn( bone( 'neck' ), body, 1, 0, 0, lean * 0.75 );
	// Shoulders rolled forward, reaching for the hoods.
	for ( const n of [ 'L', 'R' ] ) turn( bone( `shoulder_${ n }` ), body, 1, 0, 0, - 0.35 );
	const [ hx, hy, hz ] = [ hands[ 0 ] - at[ 0 ], hands[ 1 ] - at[ 1 ], hands[ 2 ] - at[ 2 ] ];
	for ( const [ s, n ] of [ [ - 1, 'L' ], [ 1, 'R' ] ] ) {

		reach( body, bone( `upperarm_${ n }` ), bone( `forearm_${ n }` ), bone( `hand_${ n }` ), [ s * Math.abs( hx ), hy, hz + 0.04 ], [ s * 0.6, - 0.3, 0.6 ] );
		aim( bone( `hand_${ n }` ), body, [ s * Math.abs( hx ), hy + 0.01, hz - 0.1 ] );

	}

	figure.traverse( o => {

		if ( ! o.isMesh ) return;
		o.castShadow = true;
		o.receiveShadow = true;
		// (Bent over and pedalling, it's far from where it was bound: always drawn.)
		o.frustumCulled = false;
		const name = o.material.name.replace( /\.\d+$/, '' );
		if ( name === 'jersey' ) o.material = shade( suits, o.material, jersey );
		if ( [ 'skin', 'eye', 'road_helmet', 'vent', 'glasses' ].includes( name ) ) o.userData.hideInCab = true;

	} );
	// The legs' bones as they are now, to start from each time they're posed.
	const legs = [ [ - 1, 'L' ], [ 1, 'R' ] ].map( ( [ s, n ] ) => {

		const bones = [ 'thigh', 'shin', 'foot' ].map( b => bone( `${ b }_${ n }` ) );
		return { s, bones, rest: bones.map( b => b.quaternion.clone() ) };

	} );
	const target = [ 0, 0, 0 ];
	return ( ...feet ) => {

		for ( const [ i, { s, bones, rest } ] of legs.entries() ) {

			const [ [ x, y, z ], angle ] = feet[ i ];
			bones.forEach( ( b, k ) => b.quaternion.copy( rest[ k ] ) );
			bones[ 0 ].updateWorldMatrix( true, true );
			// The ankle a little above and behind the pedal's spindle, the knee forward and a little out.
			target[ 0 ] = x - at[ 0 ];
			target[ 1 ] = y - at[ 1 ] + 0.075;
			target[ 2 ] = z - at[ 2 ] + 0.045;
			reach( body, bones[ 0 ], bones[ 1 ], bones[ 2 ], target, [ s * 0.12, 0.25, - 1 ] );
			const heel = Math.sin( angle ) * 0.05;
			aim( bones[ 2 ], body, [ target[ 0 ], target[ 1 ] - 0.05 + heel, target[ 2 ] - 0.16 ] );

		}

	};

}

// The figure on its feet, for walking (on-foot.js): a group with its feet at its origin, facing -z
// (as a ride does), in the suit and headgear of the ride it got out of ({ suit, helmet, visor, cap },
// as driver() dressed its seat), left skinned so it can walk. Returns { group, pose( state ) }: pose
// sets its legs and arms each frame from state = { phase (the stride's, radians), speed (m/s over
// the ground), air (0 on the ground to 1 well up), jet (0 to 1, the jetpack firing), slide (0 to 1),
// climb (0 to 1, pulling up onto a ledge), wall (-1 left, 0, 1 right: running along a wall) }.
// `head`: what's on it ('helmet' with its visor, 'road' a bike helmet, 'cap', or 'none', which
// character.js's hats sit on); `cap` (a bus driver's) the same as head 'cap'. `skin`: its colour;
// `gold`: the suit in shining gold (character.js's coin extras). `moves` (figure-moves.js's
// loadMoves()): it walks, runs and stands as real people were caught doing, and pose( state, dt ) then
// also takes `turning` (°/s, it turning round) and `grounded`; the air, the jetpack and the climbing
// stay pose's own sums, as does all of it without them.
export function walker( art, { suit, helmet, visor, cap, head = cap ? 'cap' : 'helmet', skin, gold = false, moves = null } = {} ) {

	const group = new Group();
	const body = new Group();
	group.add( body );
	const figure = clone( art.getObjectByName( 'figure' ) );
	for ( const name of [ 'kit', 'shoes' ] ) figure.getObjectByName( name )?.removeFromParent();
	body.add( figure );
	const bone = name => figure.getObjectByName( name );
	group.updateWorldMatrix( true, true );
	for ( const name of { cap: [ 'cap' ], road: [ 'road_helmet' ], none: [] }[ head ] ?? [ 'helmet', 'visor' ] ) {

		const part = art.getObjectByName( name )?.clone( true );
		if ( ! part ) continue;
		figure.add( part );
		part.updateWorldMatrix( true, true );
		bone( 'head' ).attach( part );

	}

	figure.traverse( o => {

		if ( ! o.isMesh ) return;
		o.castShadow = true;
		o.receiveShadow = true;
		// (Posed far from where it was bound: always drawn.)
		o.frustumCulled = false;
		const name = o.material.name.replace( /\.\d+$/, '' );
		if ( name === 'suit' && gold ) o.material = goldSuit( o.material );
		else if ( name === 'suit' || name === 'cap' ) o.material = shade( suits, o.material, suit );
		else if ( name === 'helmet' || name === 'road_helmet' ) o.material = shade( helmets, o.material, helmet );
		else if ( name === 'visor' ) o.material = shade( helmets, o.material, visor );
		else if ( name === 'skin' ) o.material = shade( skins, o.material, skin );

	} );
	// Every bone as it was bound, to start each pose from.
	const bones = [];
	figure.traverse( o => o.isBone && bones.push( [ o, o.quaternion.clone() ] ) );
	// How high the hips stand: the legs straight but for a slight bend, over the ankles' height.
	const at = name => bone( name ).getWorldPosition( new Vector3() );
	const thigh = at( 'thigh_L' ).distanceTo( at( 'shin_L' ) );
	const shin = at( 'shin_L' ).distanceTo( at( 'foot_L' ) );
	const upper = at( 'upperarm_L' ).distanceTo( at( 'forearm_L' ) );
	const fore = at( 'forearm_L' ).distanceTo( at( 'hand_L' ) );
	const ANKLE = 0.085;
	const hip = ( thigh + shin ) * 0.97 + ANKLE;
	// Where the shoulders are, over the hips, in the body's frame.
	body.position.y = hip;
	group.updateWorldMatrix( true, true );
	const shoulder = body.worldToLocal( at( 'upperarm_L' ) );
	const arm = upper + fore;
	const target = [ 0, 0, 0 ];

	// fly: flying flat on the jetpack (character.js tips the whole body), legs straight out behind
	// and arms back along the sides; tuck: curled up in a flip, knees to the chest.
	// gait: the feet's stride at this speed ({ half, stance }: foot-follow.js's gaitOf), planted while
	// they're on the ground; without it, the plain swing back and forth.
	const made = ( { phase = 0, speed = 0, air = 0, jet = 0, slide = 0, climb = 0, wall = 0, fly = 0, tuck = 0, gait = null } = {} ) => {

		for ( const [ b, q ] of bones ) b.quaternion.copy( q );
		const run = Math.min( 1, speed / 4 );
		// The stride's half-length and the foot's lift, longer and higher running (and then kicked up
		// behind as it comes through).
		const stride = gait ? gait.half : Math.min( 0.55, 0.08 + speed * 0.13 );
		const fast = MathUtils.clamp( ( speed - 1.7 ) / 4.8, 0, 1 );
		const lift = speed > 0.1 ? 0.06 + 0.16 * run + 0.14 * fast : 0;
		// The shoulders turning against the hips.
		const twist = speed > 0.1 && ! air && ! slide ? Math.sin( phase ) * ( 0.05 + 0.1 * run ) * ( 1 - fly ) : 0;
		const down = slide ? 0.45 * slide : 0;
		// A bob at each step, and a lean into the run (back on a slide, forward on a climb).
		const bob = speed > 0.1 && ! air ? Math.abs( Math.cos( phase ) ) * 0.03 * ( 0.5 + run ) : 0;
		body.position.set( 0, hip - bob - down - climb * 0.15, 0 );
		body.rotation.set( 0, 0, 0 );
		body.rotation.z = - wall * 0.25;
		group.updateWorldMatrix( true, true );
		const lean = ( 0.06 + 0.28 * run * ( 1 - air ) - slide * 0.9 + climb * 0.5 + jet * 0.1 ) * ( 1 - fly ) + tuck * 0.5;
		turn( bone( 'spine' ), body, 1, 0, 0, - lean * 0.55 );
		turn( bone( 'chest' ), body, 1, 0, 0, - lean * 0.45 );
		turn( bone( 'neck' ), body, 1, 0, 0, lean * 0.6 );
		turn( bone( 'chest' ), body, 0, 1, 0, twist );
		turn( bone( 'neck' ), body, 0, 1, 0, - twist );
		for ( const [ s, n, offset ] of [ [ - 1, 'L', 0 ], [ 1, 'R', Math.PI ] ] ) {

			const p = phase + offset;
			// Legs: on the ground a stride, the foot forward and back, up as it swings through; in the
			// air tucked, one ahead of the other; sliding, one out in front and the other folded.
			let y = - hip + ANKLE, z = 0;
			if ( slide ) {

				y = s < 0 ? - hip + ANKLE + down * 0.9 : - hip + ANKLE + down * 0.3;
				z = s < 0 ? - 0.55 * slide : 0.05;

			} else if ( air ) {

				y = - hip + ANKLE + air * ( s < 0 ? 0.4 : 0.22 );
				z = air * ( s < 0 ? - 0.25 : 0.15 ) + ( 1 - air ) * - Math.sin( p ) * stride;

			} else if ( gait ) {

				const foot = footAt( p, gait.stance );
				z = foot.z * stride;
				// (Off the ground, the heel comes up early and behind, the knee then forward.)
				const through = Math.acos( MathUtils.clamp( foot.z, - 1, 1 ) ) / Math.PI;
				const up = foot.up ? Math.sin( Math.PI * through ** 0.7 ) : 0;
				y += up * lift + bob;
				z += up * fast * 0.14;

			} else {

				z = - Math.sin( p ) * stride;
				y += Math.max( 0, Math.cos( p ) ) * lift + bob;

			}

			if ( climb ) y += climb * ( s < 0 ? 0.55 : 0.2 );
			if ( fly ) {

				y = MathUtils.lerp( y, - hip + ANKLE + 0.02, fly );
				z = MathUtils.lerp( z, 0.06 + s * 0.02, fly );

			}

			if ( tuck ) {

				y = MathUtils.lerp( y, - hip * 0.35, tuck );
				z = MathUtils.lerp( z, - 0.32, tuck );

			}

			target[ 0 ] = s * 0.1;
			target[ 1 ] = y + down;
			target[ 2 ] = z;
			reach( body, bone( `thigh_${ n }` ), bone( `shin_${ n }` ), bone( `foot_${ n }` ), target, [ s * 0.1, 0, - 1 ] );
			aim( bone( `foot_${ n }` ), body, [ target[ 0 ], target[ 1 ] - 0.07, target[ 2 ] - 0.16 ] );
			// Arms: swung from the shoulder against the legs, the elbow bent in front (hanging at a
			// stand, near square running); out for balance in the air and up to a ledge climbing; on a
			// jetpack, hands forward on its straps.
			const moving = Math.min( 1, speed / 1.2 ) * ( 1 - air );
			const step = gait && ! slide && ! air ? footAt( p, gait.stance ).z : - Math.sin( p );
			const swing = step * ( 0.34 + 0.5 * run ) * moving;
			const bend = 0.18 + moving * ( 0.3 + 1.15 * MathUtils.clamp( ( speed - 1.2 ) / 2.2, 0, 1 ) );
			const elbow = - Math.cos( swing ) * upper;
			let hx = s * ( Math.abs( shoulder.x ) + 0.05 + air * 0.3 + wall * s * 0.1 );
			let hy = shoulder.y + elbow - Math.cos( swing + bend ) * fore + air * 0.4;
			let hz = - Math.sin( swing ) * upper - Math.sin( swing + bend ) * fore;

			if ( jet ) {

				hx = s * ( Math.abs( shoulder.x ) - 0.02 );
				hy = shoulder.y - arm * 0.6;
				hz = - 0.25;

			}

			if ( climb ) {

				hy = shoulder.y + arm * 0.6 * ( 1 - climb ) - arm * 0.3 * climb;
				hz = - 0.3;

			}

			if ( fly ) {

				hx = MathUtils.lerp( hx, s * ( Math.abs( shoulder.x ) + 0.1 ), fly );
				hy = MathUtils.lerp( hy, shoulder.y - arm * 0.92, fly );
				hz = MathUtils.lerp( hz, 0.16, fly );

			}

			if ( tuck ) {

				hx = MathUtils.lerp( hx, s * ( Math.abs( shoulder.x ) - 0.04 ), tuck );
				hy = MathUtils.lerp( hy, - hip * 0.2, tuck );
				hz = MathUtils.lerp( hz, - 0.36, tuck );

			}

			target[ 0 ] = hx;
			target[ 1 ] = hy;
			target[ 2 ] = hz;
			reach( body, bone( `upperarm_${ n }` ), bone( `forearm_${ n }` ), bone( `hand_${ n }` ), target, [ s * 0.3, - 0.2, 1 ] );
			aim( bone( `hand_${ n }` ), body, [ hx, hy - 0.12, hz - 0.02 ] );

		}

	};

	const pose = moves ? caught() : made;
	pose();
	return { group, pose, height: hip + shoulder.y + 0.3, head: bone( 'head' ), chest: bone( 'chest' ), bone, hip, strideRate: moves ? speed => strideRate( moves, speed ) : null };

	// The pose from real people's moves, `made`'s eased in over it for what they've none of.
	function caught() {

		for ( const [ b, q ] of bones ) b.quaternion.copy( q );
		group.updateWorldMatrix( true, true );
		const frame = body.getWorldQuaternion( new Quaternion() ).invert();
		const turned = o => o.getWorldQuaternion( new Quaternion() ).premultiply( frame );
		const worn = moves.bones.map( name => ( { bone: bone( name ), bind: turned( bone( name ) ), up: moves.bones.indexOf( bone( name ).parent.name ), frame: turned( bone( name ).parent ) } ) );
		const feet = [ [ - 1, 'L' ], [ 1, 'R' ] ].map( ( [ s, n ] ) => ( { s, thigh: bone( `thigh_${ n }` ), shin: bone( `shin_${ n }` ), foot: bone( `foot_${ n }` ), index: moves.bones.indexOf( `foot_${ n }` ), at: new Vector3(), turn: new Quaternion() } ) );
		const motion = createMotion( moves );
		const keep = bones.map( () => new Quaternion() ), place = new Vector3(), tip = new Quaternion(), sum = new Vector3();
		// How much of `made` is in it; a landing's give at the knees; how it leans into getting going and round a bend.
		let other = 0, give = 0, up = 0, was = 0, push = 0, bank = 0;
		return ( state = {}, dt = 0 ) => {

			const { speed = 0, air = 0, jet = 0, slide = 0, climb = 0, fly = 0, tuck = 0, wall = 0, turning = 0 } = state;
			const want = Math.min( 1, Math.max( air * 1.4, jet, slide, climb * 1.6, fly, tuck ) );
			other += ( want - other ) * ( dt ? 1 - Math.exp( - dt * 15 ) : 1 );
			if ( other < 0.004 ) other = 0;
			// (Down from a jump: the longer it was up, the more the knees give.)
			if ( air > 0 ) up = Math.min( 1, up + dt );
			else if ( up ) { give = jet || fly ? 0 : Math.min( 0.17, 0.05 + up * 0.16 ); up = 0; }
			if ( dt ) {

				push += ( MathUtils.clamp( ( speed - was ) / dt * 0.011, - 0.16, 0.2 ) - push ) * ( 1 - Math.exp( - dt * 9 ) );
				bank += ( MathUtils.clamp( turning * MathUtils.DEG2RAD * speed / 9.8 * 0.45, - 0.3, 0.3 ) - bank ) * ( 1 - Math.exp( - dt * 8 ) );

			}

			was = speed;
			// (Once it's over, the last of it is what it's eased out of.)
			if ( want > 0 ) {

				made( state );
				bones.forEach( ( [ b ], i ) => keep[ i ].copy( b.quaternion ) );
				place.copy( body.position );
				tip.copy( body.quaternion );

			}

			const hips = wear( motion.step( state, dt ), worn );
			// Leaning as one from the feet.
			body.rotation.set( - push, 0, - bank - wall * 0.25 );
			body.position.copy( hips ).applyQuaternion( body.quaternion );
			if ( other > 0 ) {

				bones.forEach( ( [ b ], i ) => b.quaternion.slerp( keep[ i ], other ) );
				body.position.lerp( place, other );
				body.quaternion.slerp( tip, other );

			}

			if ( other > 0.5 ) return;
			// No boot under the ground (two paces mixed can put one there), and the knees giving as it lands.
			group.updateWorldMatrix( true, true );
			let low = 0;
			for ( const foot of feet ) {

				foot.at.setFromMatrixPosition( foot.foot.matrixWorld );
				group.worldToLocal( foot.at );
				foot.foot.getWorldQuaternion( foot.turn );
				_q.fromArray( motion.pose.turns, foot.index * 4 ).premultiply( body.quaternion );
				for ( const z of SOLE ) low = Math.min( low, sum.set( 0, - ANKLE + 0.003, z ).applyQuaternion( _q ).y + foot.at.y );

			}

			give *= Math.exp( - dt * 7.5 );
			if ( give < 0.003 ) give = 0;
			body.position.y -= give;
			if ( ! give && low > - 0.002 ) return;
			group.updateWorldMatrix( true, true );
			for ( const { s, thigh: a, shin: b, foot, at, turn: way } of feet ) {

				// (Each boot back up to where it was, or over the ground, the knee bending for it.)
				body.worldToLocal( group.localToWorld( sum.copy( at ).setY( at.y - low ) ) );
				reach( body, a, b, foot, sum.toArray( target ), [ s * 0.1, 0.1, - 1 ] );
				foot.parent.getWorldQuaternion( _p );
				foot.quaternion.copy( _p.invert() ).multiply( way );

			}

		};

	}

}

// The suit in gold: shiny, with a little glow of its own so it shines in shade too (no reflections
// to give metal its light here).
function goldSuit( material ) {

	if ( ! gilded ) {

		gilded = material.clone();
		gilded.color.setHex( 0xe8b030 );
		gilded.metalness = 0.55;
		gilded.roughness = 0.28;
		gilded.emissive?.setHex( 0x3a2600 );
		gilded.userData.shared = true;

	}

	return gilded;

}

// The art's material in a ride's colour, one per colour.
function shade( cache, material, color ) {

	if ( color === undefined ) return material;
	const key = `${ material.name } ${ color }`;
	if ( ! cache.has( key ) ) {

		const copy = material.clone();
		copy.color.setHex( color );
		copy.userData.shared = true;
		cache.set( key, copy );

	}

	return cache.get( key );

}

// A plain mesh of a skinned one as posed, in `frame`'s space, its normals made again.
function set( skinned, frame ) {

	const from = skinned.geometry;
	const count = from.attributes.position.count;
	const positions = new Float32Array( count * 3 );
	_m.copy( frame.matrixWorld ).invert().multiply( skinned.matrixWorld );
	for ( let i = 0; i < count; i ++ ) {

		_a.fromBufferAttribute( from.attributes.position, i );
		skinned.applyBoneTransform( i, _a );
		_a.applyMatrix4( _m ).toArray( positions, i * 3 );

	}

	const geometry = new BufferGeometry();
	geometry.setAttribute( 'position', new BufferAttribute( positions, 3 ) );
	if ( from.attributes.color ) geometry.setAttribute( 'color', from.attributes.color );
	if ( from.index ) geometry.setIndex( from.index );
	geometry.computeVertexNormals();
	const mesh = new Mesh( geometry, skinned.material );
	mesh.name = skinned.name;
	return mesh;

}

// Turn a bone about an axis of `frame` (its x, y, z), by `angle`.
function turn( bone, frame, x, y, z, angle ) {

	frame.getWorldQuaternion( _p );
	_a.set( x, y, z ).applyQuaternion( _p ).normalize();
	_q.setFromAxisAngle( _a, angle );
	rotate( bone, _q );

}

// Rotate a bone by a world rotation `q` about its head.
function rotate( bone, q ) {

	bone.parent.getWorldQuaternion( _p );
	const local = _p.clone().invert().multiply( q ).multiply( _p );
	bone.quaternion.premultiply( local );
	bone.updateWorldMatrix( false, true );

}

// Point a bone (its head to its child's) at `target`, a point in `frame`.
function aim( bone, frame, target ) {

	const child = bone.children.find( c => c.isBone );
	const head = bone.getWorldPosition( new Vector3() );
	const from = child ? child.getWorldPosition( new Vector3() ).sub( head ) : new Vector3( 0, 1, 0 ).applyQuaternion( bone.getWorldQuaternion( new Quaternion() ) );
	const to = frame.localToWorld( new Vector3( ...target ) ).sub( head );
	if ( from.lengthSq() < 1e-10 || to.lengthSq() < 1e-10 ) return;
	rotate( bone, new Quaternion().setFromUnitVectors( from.normalize(), to.normalize() ) );

}

// Two bones (upper, lower, then the end's bone) reaching the end to `target`, bent toward `pole`
// (a direction in `frame`); straight at it if it's out of reach.
function reach( frame, upper, lower, end, target, pole ) {

	const root = upper.getWorldPosition( new Vector3() );
	const a = lower.getWorldPosition( new Vector3() ).distanceTo( root );
	const b = end.getWorldPosition( new Vector3() ).distanceTo( lower.getWorldPosition( new Vector3() ) );
	const goal = frame.localToWorld( new Vector3( ...target ) );
	const along = goal.clone().sub( root );
	const d = Math.min( along.length(), ( a + b ) * 0.999 );
	along.normalize();
	const bend = new Vector3( ...pole ).transformDirection( frame.matrixWorld );
	bend.sub( along.clone().multiplyScalar( bend.dot( along ) ) ).normalize();
	const x = ( a * a - b * b + d * d ) / ( 2 * d );
	const h = Math.sqrt( Math.max( 0, a * a - x * x ) );
	const joint = root.clone().addScaledVector( along, x ).addScaledVector( bend, h );
	aim( upper, frame, frame.worldToLocal( joint ).toArray() );
	aim( lower, frame, frame.worldToLocal( goal.clone() ).toArray() );

}
