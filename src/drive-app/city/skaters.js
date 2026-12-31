import { BufferGeometry, DynamicDrawUsage, Group, InstancedBufferAttribute, InstancedMesh, Matrix4, Quaternion, Sphere, Vector3 } from 'three';
import { upNow } from './icon-places.js';
import { NIGHT } from './lighting.js';
import { runs } from './turning.js';
import { FRAMES, crowdPaint, loadCrowd } from './walkers.js';

// The people skating on a city's rinks (icon-places.js's `skaters`): the walkers' own shapes and clothes, gliding round
// and round, the good ones out wide, the ones still learning along the boards, a few stood in the middle. Nothing's
// fetched but the walkers' file, and that not until the rink's on the map and it's winter.

const TOUCH = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
const TAU = Math.PI * 2;
export const KINDS = TOUCH ? 5 : 9;
const FAR = TOUCH ? 140 : 280;
const WINTER = { season: [ 1010, 331 ] };

/** Who's on the ice: `count` of them, each its own way round. dice() 0 to 1. For the tests too: no drawing. */
export function skatersOf( count, dice = Math.random ) {

	return Array.from( { length: count }, ( _, i ) => {

		const learning = i % 5 === 4, stood = i % 9 === 8;
		return {
			id: i, turn: i / count * TAU + dice() * 0.5, lane: stood ? 0.12 + dice() * 0.25 : learning ? 0.93 : 0.42 + dice() * 0.44, sway: dice() * TAU, phase: dice(),
			speed: stood ? 0 : learning ? 0.7 + dice() * 0.4 : 1.9 + dice() * 1.9, face: dice() * TAU,
		};

	} );

}

/** One on by dt: where in the rink's own oval ( halves a and b ), which way it looks there, how far it leans in. Against the clock, as rinks go. */
export function skate( who, dt, a, b, out = {} ) {

	who.sway += dt * 0.7;
	const lane = who.lane + ( who.speed > 1.5 ? 0.035 * Math.sin( who.sway ) : 0 );
	// (As fast along the ends of the oval as down its sides.)
	who.turn = ( who.turn + who.speed * dt / ( Math.hypot( Math.sin( who.turn ) * a, Math.cos( who.turn ) * b ) * lane ) ) % TAU;
	const c = Math.cos( who.turn ), s = Math.sin( who.turn ), dx = - s * a * lane, dz = c * b * lane, along = Math.hypot( dx, dz );
	who.phase = ( who.phase + dt * ( 0.22 + who.speed * 0.13 ) ) % 1;
	out.x = c * a * lane;
	out.z = s * b * lane;
	out.dx = who.speed ? dx / along : Math.cos( who.face );
	out.dz = who.speed ? dz / along : Math.sin( who.face );
	out.lean = Math.min( 0.2, who.speed ** 2 / ( Math.min( a, b ) * lane * 9.8 ) );
	return out;

}

/** The walkers' shapes to draw `folk` with, each `who` in the mesh of its `id`: nobody's placed yet. */
export function figures( crowd, folk, seed, middle, reach ) {

	const { material } = paint ??= crowdPaint( crowd, NIGHT ), meshes = [];
	for ( let kind = 0; kind < Math.min( KINDS, crowd.kinds.length ); kind ++ ) {

		// (One for every kind, whether any of these are of it or not: `who.id % KINDS` finds its own.)
		const total = folk.filter( who => who.id % KINDS === kind ).length, row = ( kind * 2 + seed ) % crowd.kinds.length, from = crowd.kinds[ row ];
		// (The walkers' own points, shared: let go of before this rink's are thrown away, which would take theirs too.)
		const geometry = new BufferGeometry();
		for ( const [ name, attribute ] of Object.entries( from.attributes ) ) geometry.setAttribute( name, attribute );
		geometry.setIndex( from.index );
		geometry.setAttribute( 'walk', new InstancedBufferAttribute( new Float32Array( Math.max( 1, total ) * 4 ), 4 ).setUsage( DynamicDrawUsage ) );
		geometry.boundingSphere = new Sphere( new Vector3(), 2 );
		geometry.dispose = function () {

			for ( const name of Object.keys( this.attributes ) ) if ( name !== 'walk' ) this.deleteAttribute( name );
			this.setIndex( null );
			BufferGeometry.prototype.dispose.call( this );

		};
		const mesh = new InstancedMesh( geometry, material, Math.max( 1, total ) );
		mesh.boundingSphere = new Sphere( middle.clone(), reach );
		mesh.receiveShadow = true;
		mesh.userData = { kind, row: row * FRAMES };
		meshes.push( mesh );

	}

	return meshes;

}

/**
 * A rink's.
 * @param rink [ x, z (its middle, from the landmark's), a, b (half its ice each way), how high the ice is over y, how many ]
 * @param landmark { east, north, heading (radians), y }
 */
export function skatersOn( [ x0, z0, a, b, high, count ], { east, north, heading, y } ) {

	const group = new Group();
	group.name = 'skaters';
	if ( ! upNow( WINTER ) ) return group;
	const folk = skatersOf( TOUCH ? Math.ceil( count / 2 ) : count ), sin = Math.sin( heading ), cos = Math.cos( heading );
	const meshes = [], m = new Matrix4(), q = new Quaternion(), tilt = new Quaternion(), v = new Vector3(), one = new Vector3( 1, 1, 1 ), up = new Vector3( 0, 1, 0 ), side = new Vector3( 1, 0, 0 ), ahead = new Vector3( 0, 0, 1 ), at = {};
	const middle = new Vector3( - ( east + x0 * sin + z0 * cos ), y + high, north + x0 * cos - z0 * sin );

	const make = crowd => { meshes.push( ...figures( crowd, folk, count, middle, Math.max( a, b ) + 3 ) ); if ( meshes.length ) group.add( ...meshes ); };

	let asked = false;
	runs( group, ( dt, camera ) => {

		const near = ! camera || camera.position.distanceTo( middle ) < FAR;
		group.visible = near;
		if ( ! near ) return;
		if ( ! asked ) { asked = true; loadCrowd().then( make, () => {} ); }
		if ( ! meshes.length ) return;
		for ( const mesh of meshes ) mesh.count = 0;
		for ( const who of folk ) {

			const mesh = meshes[ who.id % KINDS ];
			skate( who, Math.min( dt, 0.1 ), a, b, at );
			const x = x0 + at.x, z = z0 + at.z, e = at.dx * sin + at.dz * cos, n = at.dx * cos - at.dz * sin, i = mesh.count ++;
			q.setFromAxisAngle( up, - Math.atan2( e, n ) );
			q.multiply( tilt.setFromAxisAngle( ahead, - at.lean ) ).multiply( tilt.setFromAxisAngle( side, who.speed > 1.5 ? 0.12 : 0.03 ) );
			mesh.setMatrixAt( i, m.compose( v.set( - ( east + x * sin + z * cos ), y + high, north + x * cos - z * sin ), q, one ) );
			mesh.geometry.attributes.walk.setXYZW( i, mesh.userData.row, who.phase, who.speed ? 0.6 : 0, who.id * 0.618 % 1 );

		}

		for ( const mesh of meshes ) mesh.instanceMatrix.needsUpdate = mesh.geometry.attributes.walk.needsUpdate = true;

	} );
	return group;

}

let paint = null;
