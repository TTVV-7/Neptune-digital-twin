// People skiing down a place's runs in winter (pistes-plan.js says which the runs are): each carves from side to side down one, then starts
// again at the top of another near by. One shape set out many times over, leaning as it turns.
import { BoxGeometry, CylinderGeometry, DynamicDrawUsage, Euler, Group, InstancedMesh, Matrix4, MeshLambertMaterial, Quaternion, SphereGeometry, Vector3 } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { box, part } from './rooftops.js';

const TOUCH = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
// How many there are at the most, how many metres of run each has, and how far off (m) they're seen.
const COUNT = TOUCH ? 24 : 60, ROOM = 45, REACH = TOUCH ? 260 : 450;
const COATS = [ 0xc8302c, 0x2463b8, 0xf0b428, 0x2c9a5a, 0xf2f2ee, 0x7a3a9a, 0xe8641e, 0x1fa0b8, 0x30343a ];
const hash = ( a, b ) => ( Math.sin( a * 12.9898 + b * 78.233 ) * 43758.5453 % 1 + 1 ) % 1;

let shape = null;
/** A skier, facing z, the skis' soles on y = 0. What's white takes the copy's colour. */
export function skier() {

	if ( shape ) return shape;
	const from = new Vector3(), way = new Vector3(), up = new Vector3( 0, 1, 0 ), turn = new Quaternion(), m = new Matrix4();
	const limb = ( a, b, r0, r1, hex, sides = 7 ) => {

		way.set( ...b ).sub( from.set( ...a ) );
		const long = way.length(), geometry = new CylinderGeometry( r1, r0, long, sides ).translate( 0, long / 2, 0 );
		return part( geometry.applyMatrix4( m.makeRotationFromQuaternion( turn.setFromUnitVectors( up, way.normalize() ) ).setPosition( from ) ), hex, 0, 0, 0 );

	};
	const DARK = 0x23262b, BOOT = 0x3a3d42, SKI = 0x4a4f58, WHITE = 0xffffff;
	return shape = mergeGeometries( [
		...[ - 1, 1 ].flatMap( s => [
			box( 0.09, 0.02, 1.5, SKI, s * 0.16, 0.01, 0.06 ), part( new BoxGeometry( 0.088, 0.02, 0.22 ).rotateX( - 0.4 ), SKI, s * 0.16, 0.06, 0.905 ),
			box( 0.11, 0.1, 0.31, BOOT, s * 0.16, 0.03, 0.02 ), limb( [ s * 0.16, 0.08, - 0.06 ], [ s * 0.155, 0.36, 0.03 ], 0.075, 0.08, BOOT ),
			// (Knees well bent and forward, hips back over the heels.)
			limb( [ s * 0.155, 0.34, 0.03 ], [ s * 0.15, 0.55, 0.15 ], 0.07, 0.08, DARK ), limb( [ s * 0.15, 0.54, 0.15 ], [ s * 0.1, 0.82, - 0.14 ], 0.085, 0.11, DARK ),
			limb( [ s * 0.2, 1.24, 0.16 ], [ s * 0.34, 1.02, 0.24 ], 0.065, 0.055, WHITE ), limb( [ s * 0.34, 1.02, 0.24 ], [ s * 0.31, 0.98, 0.5 ], 0.055, 0.045, WHITE ),
			part( new SphereGeometry( 0.055, 6, 5 ), DARK, s * 0.31, 0.98, 0.53 ), limb( [ s * 0.31, 1.03, 0.53 ], [ s * 0.44, 0.2, - 0.42 ], 0.011, 0.009, 0x9aa0a6, 4 ),
		] ),
		limb( [ 0, 0.78, - 0.15 ], [ 0, 0.92, - 0.08 ], 0.16, 0.165, DARK, 9 ), limb( [ 0, 0.9, - 0.09 ], [ 0, 1.3, 0.14 ], 0.17, 0.2, WHITE, 9 ), limb( [ 0, 1.3, 0.14 ], [ 0, 1.38, 0.19 ], 0.2, 0.08, WHITE, 9 ),
		limb( [ 0, 1.36, 0.18 ], [ 0, 1.46, 0.23 ], 0.07, 0.07, DARK ), part( new SphereGeometry( 0.125, 10, 8 ), DARK, 0, 1.55, 0.25 ), box( 0.19, 0.08, 0.05, 0xd08a2a, 0, 1.51, 0.355 ),
	] );

}

/** How a run's gone down: from its top (by the ground) in m, [ { e, n, d } ... ], how long and how wide. */
export function downhill( flat, wide, at ) {

	let line = Array.from( { length: flat.length / 2 }, ( _, i ) => [ flat[ i * 2 ] / 10, flat[ i * 2 + 1 ] / 10 ] );
	if ( at( ...line[ 0 ] ) < at( ...line.at( - 1 ) ) ) line = line.reverse();
	let d = 0;
	const steps = line.map( ( [ e, n ], i ) => { if ( i ) d += Math.hypot( e - line[ i - 1 ][ 0 ], n - line[ i - 1 ][ 1 ] ); return { e, n, d }; } );
	return { steps, long: d, wide, drop: at( ...line[ 0 ] ) - at( ...line.at( - 1 ) ) };

}

const spotOn = ( { steps }, d, out ) => {

	let i = 1;
	while ( i < steps.length - 1 && steps[ i ].d < d ) i ++;
	const a = steps[ i - 1 ], b = steps[ i ], long = b.d - a.d || 1, t = ( d - a.d ) / long;
	out.ux = ( b.e - a.e ) / long; out.uy = ( b.n - a.n ) / long;
	out.e = a.e + ( b.e - a.e ) * t; out.n = a.n + ( b.n - a.n ) * t;
	return out;

};

/**
 * @param runs [ [ line (dm, flat), how wide (m), how hard (0 to 4) ], ... ]
 * @param at the ground's height at (east, north)
 */
export function buildSkiers( runs, at ) {

	const slopes = runs.map( ( [ line, wide, level ] ) => ( { ...downhill( line, wide, at ), level } ) ).filter( run => run.long > 60 && run.drop > run.long * 0.03 );
	const total = slopes.reduce( ( sum, run ) => sum + run.long, 0 ), many = Math.min( COUNT, Math.round( total / ROOM ) );
	const group = new Group();
	group.name = 'skiers';
	if ( ! many ) return { group, count: 0, update() {}, dispose() {} };
	const mesh = new InstancedMesh( skier(), new MeshLambertMaterial( { vertexColors: true } ), many );
	mesh.name = 'skiers';
	mesh.instanceMatrix.setUsage( DynamicDrawUsage );
	mesh.castShadow = ! TOUCH;
	mesh.frustumCulled = false;
	mesh.raycast = () => {};
	group.add( mesh );
	const pick = k => { let left = hash( k, 3 ) * total; for ( const run of slopes ) { left -= run.long; if ( left <= 0 ) return run; } return slopes[ 0 ]; };
	const folk = Array.from( { length: many }, ( _, id ) => ( { id, run: pick( id ), d: 0, turn: hash( id, 5 ) * 6.28, speed: 7 + hash( id, 7 ) * 6, laps: 0 } ) );
	for ( const one of folk ) one.d = hash( one.id, 9 ) * one.run.long;
	const m = new Matrix4(), q = new Quaternion(), v = new Vector3(), euler = new Euler( 0, 0, 0, 'YXZ' ), size = new Vector3( 1, 1, 1 ), spot = {}, tone = mesh.instanceMatrix.constructor;
	mesh.instanceColor = new tone( new Float32Array( many * 3 ), 3 );
	const colours = folk.map( one => COATS[ Math.floor( hash( one.id, 11 ) * COATS.length ) ] ).map( hex => [ hex >> 16, hex >> 8 & 255, hex & 255 ].map( c => ( c / 255 ) ** 2.2 ) );
	return {
		group, folk, count: many,
		dispose() { mesh.material.dispose(); mesh.dispose(); },
		update( camera, dt, driver = null ) {

			const east = - camera.x, north = camera.z, car = driver && Number.isFinite( driver.east + driver.north ) ? driver : null, step = Math.min( dt, 0.1 );
			let i = 0;
			for ( const one of folk ) {

				const { run } = one;
				spotOn( run, one.d, spot );
				// (From side to side, a turn every 25 m or so, wider where the run is.)
				const wave = 0.13 + 0.05 * hash( one.id, 13 ), room = Math.max( 1.5, Math.min( 9, run.wide / 2 - 4 ) ) * ( 0.5 + 0.5 * hash( one.id, 15 ) ), lane = ( hash( one.id, 17 ) - 0.5 ) * Math.max( 0, run.wide - 8 - room * 2 );
				const phase = one.d * wave + one.turn, side = lane + Math.sin( phase ) * room, slant = Math.cos( phase ) * room * wave;
				const e = spot.e + spot.uy * side, n = spot.n - spot.ux * side;
				// (They pull up for a car on their run.)
				const near = car && Math.hypot( car.east - e, car.north - n ) < 14;
				one.now = ( one.now ?? one.speed ) + ( ( near ? 0 : one.speed ) - ( one.now ?? one.speed ) ) * Math.min( 1, step * 2 );
				one.d += one.now * step / Math.hypot( 1, slant );
				if ( one.d >= run.long ) { one.laps ++; one.run = pick( one.id + one.laps * 131 ); one.d = 0; }
				if ( Math.hypot( e - east, n - north ) > REACH ) continue;
				const heading = Math.atan2( spot.ux + spot.uy * slant, spot.uy - spot.ux * slant ), h = at( e, n ), ahead = at( e + Math.sin( heading ) * 1.5, n + Math.cos( heading ) * 1.5 );
				q.setFromEuler( euler.set( Math.max( - 0.2, Math.min( 0.7, ( h - ahead ) / 1.5 ) ), - heading, - Math.sin( phase ) * 0.32 * ( one.now / one.speed ) ) );
				mesh.setMatrixAt( i, m.compose( v.set( - e, h + 0.03, n ), q, size ) );
				mesh.instanceColor.setXYZ( i ++, ...colours[ one.id ] );

			}
			mesh.count = i;
			mesh.visible = i > 0;
			if ( i ) mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true;

		},
	};

}
