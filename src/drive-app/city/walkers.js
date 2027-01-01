import { BufferGeometry, DynamicDrawUsage, Group, InstancedBufferAttribute, InstancedMesh, Matrix4, Quaternion, Vector3 } from 'three';
import { ROW, ROWS, crowdPaint } from './crowd.js';
import { createStrollers } from './strollers.js';

// The people walking the city's sidewalks, only ever near the camera: strollers.js walks them, and
// this draws them (crowd.js: who they are and how they move). Each has a walk of its own, run to get
// clear of a car, and stands about, looks round, talks or reads a phone where they stop. The ones near
// the camera are drawn finer than those further off.

const TOUCH = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
const COUNT = TOUCH ? 22 : 80;
const REACH = TOUCH ? 75 : 120;
// Where the sidewalks are never empty: more people, and closer together (m of sidewalk each).
const THRONGS = { nyc: { count: TOUCH ? 40 : 260, apart: 3.4, least: 0.55 } };
const OWN = [ 'walk', 'doing' ];
// How near (m) somebody's drawn close up, and the least they're past that before they're drawn plainly again.
const CLOSE = TOUCH ? 13 : 30, SLACK = 2;
// Faster than this (m/s) is a run.
const RUN = 2.6;

/** What somebody does standing still, by a number of their own, and by whether they're at a kerb or stopped for good. */
export function standing( id, settled, reading = false ) {

	if ( reading ) return 'phone';
	const pick = id * 0.7548 % 1;
	return settled ? pick < 0.34 ? 'idle' : pick < 0.5 ? 'look' : pick < 0.72 ? 'phone' : 'talk' : pick < 0.6 ? 'idle' : 'look';

}

/**
 * @param crowd loadCrowd()'s
 * @param net roadnet.js's streets
 * @param at the ground's height at (east, north)
 * @param onWalk whether a spot's on a raised sidewalk; built whether it's in a building; roadsNear
 *   whether it's on a road; region the place's (regions.js);
 *   stands where people stand about (plazas.js), past( e, n ) how far from the kerb they keep there, to get by what's in the way (new-york-kerb.js)
 */
export function buildWalkers( crowd, net, at, { onWalk = () => false, built = () => false, roadsNear = () => false, region = null, stands = [], past = null } = {} ) {

	const { count: most, apart, least = 0.18 } = THRONGS[ region ] ?? { count: COUNT };

	const group = new Group();
	group.name = 'walkers';
	const { material, depth } = crowdPaint( crowd );
	const strollers = createStrollers( net, most, REACH, ( e, n, leaping ) => built( e, n ) || ! leaping && roadsNear( e, n ), Math.random, apart, { stands, most: TOUCH ? 28 : 170, past } );
	const { folk } = strollers, { people } = crowd, kinds = crowd.kinds.length;
	const drawn = shapes => shapes.map( ( shape, kind ) => {

		const total = folk.filter( walker => walker.id % kinds === kind ).length;
		// (The person's own points, shared: only who walks how is this crowd's.)
		const geometry = Object.assign( new BufferGeometry(), { boundingSphere: shape.boundingSphere } );
		for ( const [ name, attribute ] of Object.entries( shape.attributes ) ) geometry.setAttribute( name, attribute );
		geometry.setIndex( shape.index );
		for ( const name of OWN ) geometry.setAttribute( name, new InstancedBufferAttribute( new Float32Array( total * 4 ), 4 ).setUsage( DynamicDrawUsage ) );
		const mesh = new InstancedMesh( geometry, material, total );
		mesh.customDepthMaterial = depth;
		mesh.castShadow = ! TOUCH;
		mesh.receiveShadow = true;
		mesh.frustumCulled = false;
		mesh.count = 0;
		group.add( mesh );
		return mesh;

	} );
	const near = drawn( crowd.kinds ), far = drawn( crowd.far ), meshes = [ ...near, ...far ];
	const m = new Matrix4(), q = new Quaternion(), v = new Vector3(), up = new Vector3( 0, 1, 0 ), size = new Vector3();

	// How busy it is here, 0 to 1: by the lights and the big streets around.
	let busy = 0.5, asked = 0;
	const bustle = ( east, north ) => {

		let found = 0;
		for ( const edge of net.near( east, north, 130 ) ) found += ( edge.a.junction?.control === 'signal' ? 0.05 : 0 ) + ( edge.width >= 11 ? 0.025 : 0.01 );
		return Math.min( 1, least + found );

	};

	return {
		// Who walks how let go of, and not the people's own shapes, which other crowds share.
		dispose() {

			for ( const { geometry } of meshes ) {

				for ( const name of Object.keys( geometry.attributes ) ) if ( ! OWN.includes( name ) ) geometry.deleteAttribute( name );
				geometry.setIndex( null );
				geometry.dispose();

			}

		},
		group, folk, strollers, crossing: strollers.crossing, near: strollers.near, count: folk.length,
		update( camera, dt, driver = null, traffic = null, trains = null ) {

			// (drowned: main.js's, while the streets are deep under a flood.)
			for ( const mesh of meshes ) mesh.visible = ! this.drowned;
			if ( this.drowned ) return;
			const east = - camera.x, north = camera.z;
			asked -= dt;
			if ( asked <= 0 ) busy = bustle( east, north ), asked = 2;
			const player = driver?.active && ! driver.aircraft?.on && Number.isFinite( driver.east + driver.north ) ? driver : null;
			strollers.update( Math.min( dt, 0.1 ), { east, north, player, cars: traffic?.cars, clock: traffic?.clock ?? 0, busy, rails: trains?.rails } );
			for ( const mesh of meshes ) mesh.count = 0;
			for ( const walker of folk ) {

				if ( ! walker.on ) continue;
				// Up onto the sidewalk and down off it, not all at once.
				if ( ! ( Math.hypot( walker.e - walker.fe, walker.n - walker.fn ) < 0.3 ) ) {

					walker.fe = walker.e;
					walker.fn = walker.n;
					walker.lift = onWalk( walker.e, walker.n ) ? 0.36 : roadsNear( walker.e, walker.n ) ? 0.2 : 0.15;

				}

				const ground = walker.high ?? at( walker.e, walker.n ) + walker.lift;
				walker.y = walker.y === undefined || Math.abs( walker.y - ground ) > 1.5 ? ground : walker.y + ( ground - walker.y ) * Math.min( 1, dt * 9 );
				const kind = walker.id % kinds, { goes, takes, top } = people[ kind ], base = kind * ROWS;
				// (Exactly as many steps as the way they've come, or their feet would slide.)
				const run = walker.speed > ( walker.running ? RUN * 0.75 : RUN ), reading = walker.id % 8 === 3, move = run ? 'run' : reading ? 'reading' : 'walk';
				walker.running = run;
				walker.phase = ( ( walker.phase ?? walker.id * 0.37 % 1 ) + walker.speed * dt / goes[ move ] ) % 1;
				walker.stir = ( walker.stir ?? 1 ) + ( ( walker.speed > 0.25 ? 1 : 0 ) - ( walker.stir ?? 1 ) ) * Math.min( 1, dt * 5 );
				if ( walker.stir < 0.002 ) walker.stir = 0;
				else if ( walker.stir > 0.998 ) walker.stir = 1;
				// (What they'll stand doing's settled as they set off, never changed halfway.)
				if ( walker.stir === 1 || ! walker.stand !== ! walker.stood || ! walker.does ) walker.does = standing( walker.id, walker.mode === 'stand', reading ), walker.stood = walker.stand;
				walker.rest = ( ( walker.rest ?? walker.id * 0.618 % 1 ) + dt * ( 0.9 + walker.id % 5 * 0.05 ) / takes[ walker.does ] ) % 1;
				const away = Math.hypot( walker.e - east, walker.n - north, walker.y - camera.y );
				walker.close = away < CLOSE + ( walker.close ? SLACK : 0 );
				const mesh = ( walker.close ? near : far )[ kind ], i = mesh.count ++, { walk, doing } = mesh.geometry.attributes;
				// (Nobody's quite as tall as the next.)
				mesh.setMatrixAt( i, m.compose( v.set( - walker.e, walker.y, walker.n ), q.setFromAxisAngle( up, - walker.heading ), size.setScalar( 0.96 + walker.id * 0.381 % 1 * 0.08 ) ) );
				walk.setXYZW( i, base + ROW[ move ], walker.phase, walker.stir, walker.id * 0.618 % 1 );
				doing.setXYZW( i, base + ROW[ walker.does ], walker.rest, top, 0 );

			}

			for ( const mesh of meshes ) {

				mesh.visible = mesh.count > 0;
				if ( ! mesh.count ) continue;
				mesh.instanceMatrix.needsUpdate = true;
				for ( const name of OWN ) mesh.geometry.attributes[ name ].needsUpdate = true;

			}

		},
	};

}
