import { Group, Matrix4, Quaternion, Sphere, Vector3 } from 'three';
import { race, racersOf } from './bmx-track.js';
import { cyclistsMesh } from './cyclists.js';
import { runs } from './turning.js';

// The riders on a BMX track (bmx-track.js), on the city's own bicycles, made smaller. Only there when somebody's near enough to see them.

const TOUCH = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0, FAR = TOUCH ? 110 : 200, SMALL = 0.86;

/** @param to( [ u, v, y ] ) a spot on the track in its square's own frame */
export function racersOn( plan, halfL, halfW, { to, seed = 0 } ) {

	const group = new Group(), folk = racersOf( plan, TOUCH ), middle = new Vector3( ...to( [ 0, 0, 1 ] ) );
	group.name = 'racers';
	if ( ! folk.length ) return group;
	const o = new Vector3( ...to( [ 0, 0, 0 ] ) ), U = new Vector3( ...to( [ 1, 0, 0 ] ) ).sub( o ), V = new Vector3( ...to( [ 0, 1, 0 ] ) ).sub( o );
	const m = new Matrix4(), q = new Quaternion(), roll = new Quaternion(), at = new Vector3(), on = new Vector3(), up = new Vector3(), side = new Vector3(), Z = new Vector3( 0, 0, 1 ), size = new Vector3( SMALL, SMALL, SMALL ), now = {};
	let cast = null;
	runs( group, ( dt, camera ) => {

		const near = ! camera || camera.position.distanceTo( at.copy( middle ).applyMatrix4( group.matrixWorld ) ) < FAR;
		group.visible = near;
		if ( ! near ) return;
		if ( ! cast ) { cast = cyclistsMesh( folk.length ); cast.mesh.boundingSphere = new Sphere( middle.clone(), Math.hypot( halfL, halfW ) + 4 ); group.add( cast.mesh ); }
		folk.forEach( ( who, i ) => {

			race( who, folk, Math.min( dt, 0.05 ), plan, now );
			who.turn ??= { u: now.du, v: now.dv };
			const ease = Math.min( 1, dt * 8 );
			who.turn.u += ( now.du - who.turn.u ) * ease; who.turn.v += ( now.dv - who.turn.v ) * ease;
			on.set( 0, 0, 0 ).addScaledVector( U, who.turn.u ).addScaledVector( V, who.turn.v );
			if ( on.lengthSq() < 0.01 ) on.copy( U );
			on.normalize().multiplyScalar( Math.cos( now.pitch ) ).setY( Math.sin( now.pitch ) );
			side.set( 0, 1, 0 ).cross( on ).normalize();
			up.crossVectors( on, side );
			q.setFromRotationMatrix( m.makeBasis( side, up, on ) ).multiply( roll.setFromAxisAngle( Z, now.lean ) );
			cast.mesh.setMatrixAt( i, m.compose( at.set( ...to( [ now.u, now.v, now.y ] ) ), q, size ) );
			who.wheel = ( ( who.wheel ?? 0 ) + who.rolled / cast.wheel / SMALL ) % ( Math.PI * 2 );
			// (Pedalling on the flat and up to the gate, the cranks held level over the jumps.)
			if ( Math.abs( now.pitch ) < 0.12 || who.state === 'up' ) who.crank = ( ( who.crank ?? who.id ) + who.rolled / 0.8 ) % ( Math.PI * 2 );
			cast.ride.setXYZ( i, who.crank ?? 0, who.wheel, ( who.id * 0.618 + seed * 0.29 + 0.07 ) % 1 );

		} );
		cast.mesh.instanceMatrix.needsUpdate = cast.ride.needsUpdate = true;

	} );
	return group;

}
