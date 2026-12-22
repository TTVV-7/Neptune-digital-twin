import { InstancedMesh, ConeGeometry, Matrix4, MeshBasicMaterial, Quaternion, Vector3 } from 'three';
import { SMASH } from './smash.js';
import { givenBy } from './workshop-rules.js';

// What a goal can be done on, pointed out: a yellow arrow bobbing over each of the nearest things to
// smash for it (parked cars, bins and benches, whatever the Workshop is short of). Before them a new
// player was asked for five parked cars on a street with none in sight.

// How far off (m) a thing's looked for, how many are pointed out, and how far above or below the car
// it may be (a car on a roof's no use to anybody).
export const REACH = 130;
const MOST = 6;
const LEVEL = 3;
const LOOK_EVERY = 0.5;

const label = item => SMASH[ item.name ]?.[ 0 ] ?? '';
const parked = item => item.name === 'car' || item.name === 'truck';
// Bushes and beds count, but there's a hundred of them to a street and little to hitting one.
const dull = new Set( [ 'shrub', 'shrubs', 'flowerbed', 'hedge', 'wall', 'sandbox', 'pin' ] );

// Which things ( smash.js's near() ) do for a goal: null for a goal that's not about any.
// short: the materials the Workshop's next fitting still wants, for the goal to build it.
export function wantedBy( goal, short = [] ) {

	if ( goal?.id === 'parked' ) return parked;
	if ( goal?.id === 'street' ) return item => !! label( item ) && ! dull.has( item.name );
	if ( goal?.id === 'build' ) return item => short.includes( givenBy( label( item ) )?.[ 0 ] );
	return null;

}

// The nearest `most` of them on the car's own level, nearest first: [ { e, n, y, away } ].
export function nearest( items, wanted, { east, north, y }, most = MOST ) {

	return items.filter( item => ! item.down && Math.abs( item.y - y ) < LEVEL && wanted( item ) )
		.map( item => ( { ...item, away: Math.hypot( item.e - east, item.n - north ) } ) )
		.sort( ( a, b ) => a.away - b.away ).slice( 0, most );

}

// How far up its arrow hangs (m).
const above = item => item.name === 'truck' ? 4.4 : item.name === 'car' ? 2.6 : [ 'lamp', 'pole', 'flagpole', 'billboard', 'priceSign' ].includes( item.name ) ? 5.5 : 2.4;

export function createTargets( { scene, driver } ) {

	const mesh = new InstancedMesh( new ConeGeometry( 0.42, 0.95, 4 ).rotateX( Math.PI ), new MeshBasicMaterial( { color: 0xffd60a, fog: false } ), MOST );
	mesh.name = 'goal-targets';
	mesh.frustumCulled = false;
	mesh.visible = false;
	scene.add( mesh );
	const matrix = new Matrix4(), at = new Vector3(), turn = new Quaternion(), up = new Vector3( 0, 1, 0 ), size = new Vector3();
	let found = [], wait = 0, time = 0;

	return {
		// The nearest one, or null: { e, n, away }.
		get first() { return found[ 0 ] ?? null; },
		get found() { return found; },
		// wanted: wantedBy's answer, or null for none.
		update( dt, smash, wanted ) {

			time += dt;
			wait -= dt;
			if ( ! wanted || ! smash ) {

				found = [];
				wait = 0;
				mesh.visible = false;
				return;

			}

			if ( wait <= 0 ) {

				wait = LOOK_EVERY;
				found = nearest( smash.near( driver.east, driver.north, REACH ), wanted, driver );

			}

			mesh.count = found.length;
			mesh.visible = found.length > 0;
			turn.setFromAxisAngle( up, time * 2 );
			for ( const [ i, item ] of found.entries() ) {

				// (Bigger far off, to be seen down the street.)
				size.setScalar( 1 + Math.min( 2, Math.hypot( item.e - driver.east, item.n - driver.north ) / 45 ) );
				at.set( - item.e, item.y + above( item ) + size.x * 0.4 + Math.sin( time * 4 + i ) * 0.18, item.n );
				mesh.setMatrixAt( i, matrix.compose( at, turn, size ) );

			}

			mesh.instanceMatrix.needsUpdate = true;

		},
	};

}
