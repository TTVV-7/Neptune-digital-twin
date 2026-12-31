import { BoxGeometry, BufferAttribute, Color, DynamicDrawUsage, Group, InstancedMesh, Matrix4, MeshLambertMaterial, Quaternion, Sphere, Vector3 } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { riseAt, sideOf } from './skate-park.js';
import { KINDS, figures } from './skaters.js';
import { childrenOf, play } from './splash-pad.js';
import { runs } from './turning.js';
import { loadCrowd } from './walkers.js';

// The people on a skate park (skate-park.js): each rolls to and fro on a line of its own between the pipes, up one, round, and back; one goes
// round and round the bowl's side; a couple watch from the deck. The walkers' own shapes, as on the ice (skaters.js), and nothing's fetched until
// somebody's near enough to see them.

const TOUCH = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
const FAR = TOUCH ? 90 : 170, BOARDS = [ 0xc4472f, 0x2f6f9f, 0xd9a52b, 0x3c3c40, 0x5a9a62, 0x9a5fa8 ];

/** Who's there: on a line, in the bowl, or stood on the deck. */
export function ridersOf( plan, halfL, halfW, seed = 0 ) {

	const folk = [], add = who => folk.push( { id: folk.length, way: 1, yaw: 0, speed: 0, ...who } );
	plan.lanes.forEach( ( v, i ) => { if ( i < ( TOUCH ? 2 : 3 ) ) add( { kind: 'line', v, u: ( ( seed * 0.37 + i * 0.41 ) % 1 - 0.5 ) * halfL * 0.5, way: i % 2 ? 1 : - 1, yaw: i % 2 ? 0 : Math.PI, high: plan.high * ( 0.62 + 0.1 * ( ( seed + i ) % 3 ) ) } ); } );
	if ( plan.bowl ) add( { kind: 'bowl', a: seed, part: 0.45 } );
	for ( const f of halfW > 5 ? [ - 0.22, 0.31 ] : [ 0.2 ] ) add( { kind: 'deck', u: - halfL + 0.4 + plan.deck * 0.55, v: f * halfW, y: plan.high } );
	return folk;

}

/** One on by dt: where on the slab ( u, v, y ), which way it's going ( an angle from +u towards +v ), and the slope it's on ( up per metre along u and v ). */
export function ride( who, dt, plan, halfL, out = {} ) {

	out.su = out.sv = 0;
	if ( who.kind === 'line' ) {

		const [ y ] = riseAt( plan, halfL, who.u, who.v ), end = plan.street[ 1 ], open = who.way > 0 && ! plan.pipes.some( p => p.end > 0 && who.v >= p.from && who.v <= p.to );
		// (As fast as it takes to get so high up the pipe; where there's none, slower and slower to a turn on the flat.)
		who.speed = open ? Math.sqrt( Math.max( 0.3, Math.min( 5 * who.high, 2.6 * ( end - who.u ) ) ) ) : Math.sqrt( Math.max( 0.3, 5 * ( who.high - y ) ) );
		who.u += who.way * who.speed * dt;
		const [ now, slope ] = riseAt( plan, halfL, who.u, who.v );
		if ( now >= who.high && Math.sign( who.u ) === who.way ) who.way = - who.way;
		else if ( open && who.u >= end - 0.05 ) who.way = - 1;
		const want = who.way > 0 ? 0 : Math.PI;
		who.yaw += Math.sign( want - who.yaw ) * Math.min( Math.abs( want - who.yaw ), dt * 5 );
		out.u = who.u; out.v = who.v; out.y = now; out.su = slope; out.yaw = who.yaw;

	} else if ( who.kind === 'bowl' ) {

		who.speed = 3.6;
		who.a = ( who.a + who.speed / ( plan.bowl.r * 0.7 ) * dt ) % ( Math.PI * 2 );
		const part = who.part + 0.25 * Math.sin( who.a * 3 ), [ u, v, y, steep ] = sideOf( plan.bowl, who.a, part );
		out.u = u; out.v = v; out.y = y; out.su = Math.cos( who.a ) * steep; out.sv = Math.sin( who.a ) * steep; out.yaw = who.a + Math.PI / 2;

	} else { out.u = who.u; out.v = who.v; out.y = who.y; out.yaw = 0; }

	return out;

}

let board = null;
function skateboard() {

	if ( board ) return board;
	const part = ( w, h, l, x, y, z, tilt, tone ) => {

		const g = new BoxGeometry( w, h, l ).rotateX( tilt ).translate( x, y, z ), n = g.attributes.position.count;
		g.setAttribute( 'color', new BufferAttribute( new Float32Array( n * 3 ).fill( tone ), 3 ) );
		return g;

	};
	board = mergeGeometries( [ part( 0.2, 0.018, 0.56, 0, 0.1, 0, 0, 1 ), part( 0.19, 0.018, 0.15, 0, 0.12, 0.345, - 0.32, 1 ), part( 0.19, 0.018, 0.15, 0, 0.12, - 0.345, 0.32, 1 ), ...[ - 0.21, 0.21 ].flatMap( z => [ part( 0.04, 0.05, 0.055, - 0.09, 0.028, z, 0, 0.12 ), part( 0.04, 0.05, 0.055, 0.09, 0.028, z, 0, 0.12 ), part( 0.14, 0.04, 0.03, 0, 0.055, z, 0, 0.25 ) ] ) ] );
	return board;

}

/** @param to( [ u, v, y ] ) a spot on the slab in its square's own frame */
export function ridersOn( plan, halfL, halfW, { to, seed = 0 } ) {

	const group = new Group(), folk = ridersOf( plan, halfL, halfW, seed );
	group.name = 'riders';
	const middle = new Vector3( ...to( [ 0, 0, 1 ] ) ), reach = Math.hypot( halfL, halfW ) + 2, meshes = [];
	const o = new Vector3( ...to( [ 0, 0, 0 ] ) ), U = new Vector3( ...to( [ 1, 0, 0 ] ) ).sub( o ), V = new Vector3( ...to( [ 0, 1, 0 ] ) ).sub( o );
	const m = new Matrix4(), up = new Vector3(), ahead = new Vector3(), side = new Vector3(), at = new Vector3(), one = new Vector3( 1, 1, 1 ), q = new Quaternion(), now = {}, sky = new Vector3( 0, 1, 0 );
	let asked = false, boards = null;

	const make = crowd => {

		meshes.push( ...figures( crowd, folk, seed, middle, reach ) );
		boards = new InstancedMesh( skateboard().clone(), new MeshLambertMaterial( { vertexColors: true } ), folk.length );
		boards.instanceMatrix.setUsage( DynamicDrawUsage );
		boards.boundingSphere = new Sphere( middle.clone(), reach );
		folk.forEach( who => boards.setColorAt( who.id, new Color( BOARDS[ ( who.id * 2 + seed ) % BOARDS.length ] ) ) );
		group.add( ...meshes, boards );

	};

	runs( group, ( dt, camera ) => {

		const near = ! camera || camera.position.distanceTo( at.copy( middle ).applyMatrix4( group.matrixWorld ) ) < FAR;
		group.visible = near;
		if ( ! near ) return;
		if ( ! asked ) { asked = true; loadCrowd().then( make, () => {} ); }
		if ( ! boards ) return;
		for ( const mesh of meshes ) mesh.count = 0;
		for ( const who of folk ) {

			ride( who, Math.min( dt, 0.1 ), plan, halfL, now );
			const mesh = meshes[ who.id % KINDS ], i = mesh.count ++, moving = who.kind !== 'deck';
			// The board flat on the slope, the rider somewhere between that and upright.
			const cos = Math.cos( now.yaw ), sin = Math.sin( now.yaw );
			up.copy( sky ).addScaledVector( U, - now.su ).addScaledVector( V, - now.sv ).normalize();
			at.set( ...to( [ now.u, now.v, now.y ] ) );
			const facing = turn => {

				ahead.set( 0, 0, 0 ).addScaledVector( U, Math.cos( turn ) ).addScaledVector( V, Math.sin( turn ) );
				side.crossVectors( up, ahead ).normalize();
				ahead.crossVectors( side, up );
				return q.setFromRotationMatrix( m.makeBasis( side, up, ahead ) );

			};
			if ( moving ) boards.setMatrixAt( who.id, m.compose( at, facing( Math.atan2( sin, cos ) ), one ) );
			else { const deck = at.clone().addScaledVector( V, 0.45 ); boards.setMatrixAt( who.id, m.compose( deck, facing( 0.4 ), one ) ); }
			up.lerp( sky, 0.3 ).normalize();
			if ( moving ) at.addScaledVector( up, 0.11 );
			mesh.setMatrixAt( i, m.compose( at, facing( now.yaw + ( moving ? 0.6 : 0 ) ), one ) );
			mesh.geometry.attributes.walk.setXYZW( i, mesh.userData.row, moving ? 0.02 : 0, moving ? 0.75 : 0, ( who.id * 0.618 + seed * 0.17 ) % 1 );

		}

		boards.instanceMatrix.needsUpdate = true;
		for ( const mesh of meshes ) mesh.instanceMatrix.needsUpdate = mesh.geometry.attributes.walk.needsUpdate = true;

	} );
	return group;

}

/** The children running about on a splash pad (splash-pad.js), in the same way: the walkers' shapes, smaller. */
export function childrenOn( plan, { to, seed = 0 } ) {

	const group = new Group(), folk = plan.folk ?? childrenOf( plan, TOUCH ), middle = new Vector3( ...to( [ 0, 0, 1 ] ) ), meshes = [], now = {};
	group.name = 'children';
	const o = new Vector3( ...to( [ 0, 0, 0 ] ) ), U = new Vector3( ...to( [ 1, 0, 0 ] ) ).sub( o ), V = new Vector3( ...to( [ 0, 1, 0 ] ) ).sub( o );
	const m = new Matrix4(), q = new Quaternion(), at = new Vector3(), size = new Vector3(), sky = new Vector3( 0, 1, 0 );
	let asked = false;
	runs( group, ( dt, camera ) => {

		const near = ! camera || camera.position.distanceTo( at.copy( middle ).applyMatrix4( group.matrixWorld ) ) < FAR;
		group.visible = near;
		if ( ! near ) return;
		if ( ! asked ) { asked = true; loadCrowd().then( crowd => { meshes.push( ...figures( crowd, folk, seed + 3, middle, plan.folk ? 30 : Math.hypot( plan.halfL, plan.halfW ) + 2 ) ); group.add( ...meshes ); }, () => {} ); }
		if ( ! meshes.length ) return;
		for ( const mesh of meshes ) mesh.count = 0;
		for ( const who of folk ) {

			play( who, Math.min( dt, 0.1 ), plan, now );
			const mesh = meshes[ who.id % KINDS ], i = mesh.count ++, c = Math.cos( now.yaw ), s = Math.sin( now.yaw );
			q.setFromAxisAngle( sky, Math.atan2( U.x * c + V.x * s, U.z * c + V.z * s ) );
			mesh.setMatrixAt( i, m.compose( at.set( ...to( [ now.u, now.v, now.y ?? 0 ] ) ), q, size.setScalar( ( plan.folk ? 0.85 : 0.62 ) + 0.06 * ( ( who.id + seed ) % 3 ) ) ) );
			mesh.geometry.attributes.walk.setXYZW( i, mesh.userData.row, who.phase, who.speed ? 0.9 : 0, who.id * 0.618 % 1 );

		}

		for ( const mesh of meshes ) mesh.instanceMatrix.needsUpdate = mesh.geometry.attributes.walk.needsUpdate = true;

	} );
	return group;

}
