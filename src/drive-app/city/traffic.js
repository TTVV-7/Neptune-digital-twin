import { Color, Euler, Group, InstancedMesh, Matrix4, Quaternion, Vector3 } from 'three';
import { loadNearModels, paint } from './models.js';
import { PAINTS } from './extras.js';

// Cars driving round the city: a few dozen, only ever near the camera, each following the streets'
// own lines in the right-hand lane, turning at junctions now and then, slowing for the car ahead
// and for the player's. They're the street models (models.js): the thinned ones on a phone, the
// close-up ones elsewhere. Not solid: driving into one goes through it.
// A car that falls behind is put back on a street ahead, out of sight if it can be.

const TOUCH = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
const COUNT = TOUCH ? 18 : 60;
const REACH = TOUCH ? 150 : 180;
// Within this of the camera (m) a car is its close-up model.
const SHARP = 45;
const CELL = 90;
const FLEET = [ 'sedan', 'suv', 'sedan', 'suv', 'service', 'suv', 'sedan', 'suv', 'sedan', 'suv', 'boxtruck', 'sedan', 'suv', 'stepvan', 'sedan', 'bus', 'suv', 'motorcycle', 'sedan', 'flatbed' ];

const turnTo = ( from, to, by ) => {

	let d = ( to - from ) % ( Math.PI * 2 );
	if ( d > Math.PI ) d -= Math.PI * 2;
	if ( d < - Math.PI ) d += Math.PI * 2;
	return from + d * Math.min( 1, by );

};

/**
 * @param models loadModels()'s
 * @param roads the city file's
 * @param at the ground's height at (east, north)
 */
export function buildTraffic( models, roads, at ) {

	const group = new Group();
	group.name = 'traffic';
	const { kinds } = models;

	// The streets a car follows: not paths or lanes, nor bridges (their decks aren't the ground).
	const lines = [];
	const joins = new Map();   // a point's key -> [ line, index, ... ] of every street through it
	const cells = new Map();   // a square's key -> [ line, segment, ... ]
	for ( const road of roads ) {

		if ( road[ 2 ] === 'path' || road[ 1 ] < 6.5 || road[ 3 ] || road[ 0 ].length < 4 ) continue;
		const ring = road[ 0 ], id = lines.length, p = new Float32Array( ring.length );
		for ( let i = 0; i < ring.length; i += 2 ) {

			p[ i ] = ring[ i ] / 10;
			p[ i + 1 ] = ring[ i + 1 ] / 10;
			const key = `${ ring[ i ] },${ ring[ i + 1 ] }`;
			let list = joins.get( key );
			if ( ! list ) joins.set( key, list = [] );
			list.push( id, i / 2 );
			if ( i + 2 < ring.length ) {

				const ckey = `${ Math.floor( p[ i ] / CELL ) },${ Math.floor( p[ i + 1 ] / CELL ) }`;
				let cell = cells.get( ckey );
				if ( ! cell ) cells.set( ckey, cell = [] );
				cell.push( id, i / 2 );

			}

		}

		lines.push( { p, keys: ring, n: ring.length / 2, lane: Math.min( 1.75, Math.max( 0.95, road[ 1 ] / 2 - 3.05 ) ) } );

	}

	// The fleet, and a mesh (or a close-up model's several) per kind of car.
	const names = FLEET.filter( name => kinds[ name ] );
	const cars = [];
	const meshes = {};
	const { material, depth } = paint( { value: new Vector3( 0, 0, 0 ) } );
	const colour = new Color();
	const sharp = {};
	const dress = ( name, parts, into = meshes ) => {

		const total = cars.filter( car => car.name === name ).length;
		into[ name ] = parts.map( part => {

			const mesh = new InstancedMesh( part.geometry, part.material, total );
			mesh.customDepthMaterial = part.depth ?? undefined;
			mesh.paints = part.body;
			mesh.castShadow = ! TOUCH;
			mesh.receiveShadow = true;
			mesh.frustumCulled = false;
			for ( const car of cars ) if ( car.name === name && part.body ) mesh.setColorAt( car.slot, colour.setHex( car.hex ) );
			group.add( mesh );
			return mesh;

		} );

	};

	if ( names.length && lines.length ) {

		const slots = {};
		for ( let i = 0; i < COUNT; i ++ ) {

			const name = names[ i % names.length ];
			slots[ name ] = ( slots[ name ] ?? 0 ) + 1;
			cars.push( { name, slot: slots[ name ] - 1, hex: PAINTS[ ( i * 7 + 3 ) % PAINTS.length ], length: kinds[ name ].length, on: false, line: 0, i: 0, t: 0, dir: 1, speed: 0, cruise: 8 + ( i * 37 % 10 ) * 0.5, e: 0, n: 0, y: 0, heading: 0, pitch: 0, stuck: 0 } );

		}

		for ( const name of Object.keys( slots ) ) dress( name, [ { geometry: kinds[ name ].geometry, material, depth, body: true } ] );
		if ( ! TOUCH ) loadNearModels().then( near => {

			for ( const name of Object.keys( slots ) ) if ( near[ name ] ) dress( name, near[ name ], sharp );

		} ).catch( () => {} );

	}

	// Where a car is on its street: the lane's middle, right of the line the way it's going.
	const spot = { e: 0, n: 0, heading: 0 };
	const place = car => {

		const { p, lane } = lines[ car.line ];
		const a = car.i * 2, ax = p[ a ], ay = p[ a + 1 ], bx = p[ a + 2 ], by = p[ a + 3 ];
		const length = Math.hypot( bx - ax, by - ay ) || 1;
		const dx = ( bx - ax ) / length * car.dir, dy = ( by - ay ) / length * car.dir;
		const along = car.dir > 0 ? car.t : length - car.t;
		spot.e = ax + ( bx - ax ) * along / length + dy * lane;
		spot.n = ay + ( by - ay ) * along / length - dx * lane;
		spot.heading = Math.atan2( dx, dy );
		return length;

	};

	let seed = 12345;
	const random = () => ( ( seed = ( seed * 1664525 + 1013904223 ) >>> 0 ) / 4294967296 );

	// Onto a street between `from` and REACH m of (east, north).
	const spawn = ( car, east, north, from ) => {

		for ( let tries = 0; tries < 16; tries ++ ) {

			const angle = random() * Math.PI * 2, far = from + random() * ( REACH - 30 - from );
			const cell = cells.get( `${ Math.floor( ( east + Math.sin( angle ) * far ) / CELL ) },${ Math.floor( ( north + Math.cos( angle ) * far ) / CELL ) }` );
			if ( ! cell ) continue;
			const pick = Math.floor( random() * cell.length / 2 ) * 2;
			car.line = cell[ pick ];
			car.i = cell[ pick + 1 ];
			car.dir = random() < 0.5 ? 1 : - 1;
			car.t = 0;
			const length = place( car );
			car.t = random() * length;
			place( car );
			const away = Math.hypot( spot.e - east, spot.n - north );
			if ( away < from || away > REACH - 10 ) continue;
			if ( cars.some( other => other !== car && other.on && Math.hypot( other.e - spot.e, other.n - spot.n ) < 14 ) ) continue;
			car.e = spot.e;
			car.n = spot.n;
			car.heading = spot.heading;
			car.y = at( car.e, car.n );
			car.speed = car.cruise;
			car.stuck = 0;
			car.on = true;
			return true;

		}

		car.on = false;
		return false;

	};

	// At the end of its stretch: on along its street, or off down another that meets it there.
	const onward = car => {

		const line = lines[ car.line ];
		const j = car.dir > 0 ? car.i + 1 : car.i;
		const straight = car.dir > 0 ? j < line.n - 1 : j > 0;
		const list = joins.get( `${ line.keys[ j * 2 ] },${ line.keys[ j * 2 + 1 ] }` ) ?? [];
		const ways = [];
		for ( let k = 0; k < list.length; k += 2 ) {

			if ( list[ k ] === car.line ) continue;
			const other = lines[ list[ k ] ];
			if ( list[ k + 1 ] < other.n - 1 ) ways.push( list[ k ], list[ k + 1 ], 1 );
			if ( list[ k + 1 ] > 0 ) ways.push( list[ k ], list[ k + 1 ] - 1, - 1 );

		}

		if ( straight && ( ! ways.length || random() < 0.72 ) ) {

			car.i += car.dir;

		} else if ( ways.length ) {

			const k = Math.floor( random() * ways.length / 3 ) * 3;
			car.line = ways[ k ];
			car.i = ways[ k + 1 ];
			car.dir = ways[ k + 2 ];

		} else {

			// A dead end: back the way it came.
			car.dir = - car.dir;

		}

		car.t = 0;

	};

	const m = new Matrix4(), gone = new Matrix4(), q = new Quaternion(), v = new Vector3(), one = new Vector3( 1, 1, 1 ), none = new Vector3( 0, 0, 0 ), euler = new Euler( 0, 0, 0, 'YXZ' );
	let started = false;
	return {
		group,
		count: cars.length,
		cars,
		// `driver`: the player's car (its east, north), which the others slow for.
		update( camera, dt, driver = null ) {

			if ( ! cars.length ) return;
			const east = - camera.x, north = camera.z;
			let fresh = started ? 4 : cars.length;
			for ( const car of cars ) {

				if ( ! car.on || Math.hypot( car.e - east, car.n - north ) > REACH || car.stuck > 7 ) {

					car.on = false;
					if ( fresh > 0 ) {

						fresh --;
						spawn( car, east, north, started ? 80 : 20 );

					}

					continue;

				}

				// What's in the way ahead: another car, or the player's.
				const fx = Math.sin( car.heading ), fy = Math.cos( car.heading );
				let want = car.cruise, held = false;
				const ahead = ( e, n, gap ) => {

					const dx = e - car.e, dy = n - car.n, forward = dx * fx + dy * fy;
					if ( forward < 0.5 || forward > gap ) return;
					if ( Math.abs( dx * fy - dy * fx ) > 2.2 ) return;
					want = Math.min( want, Math.max( 0, ( forward - car.length - 2.5 ) * 0.9 ) );
					held = true;

				};

				for ( const other of cars ) if ( other !== car && other.on ) ahead( other.e, other.n, 16 + other.length / 2 );
				if ( driver && Number.isFinite( driver.east + driver.north ) ) ahead( driver.east, driver.north, 18 );
				car.speed += Math.max( - 9 * dt, Math.min( 2.5 * dt, want - car.speed ) );
				if ( car.speed < 0 ) car.speed = 0;
				car.stuck = held && car.speed < 0.3 ? car.stuck + dt : 0;

				car.t += car.speed * dt;
				let length = place( car );
				for ( let hops = 0; car.t >= length && hops < 4; hops ++ ) {

					const over = car.t - length;
					onward( car );
					car.t = over;
					length = place( car );

				}

				// It's eased onto its lane and heading, which rounds the corners off.
				const ease = Math.min( 1, dt * ( 1.5 + car.speed * 0.35 ) );
				car.e += ( spot.e - car.e ) * ease;
				car.n += ( spot.n - car.n ) * ease;
				car.heading = turnTo( car.heading, spot.heading, dt * 4 );
				const y = at( car.e, car.n );
				const rise = at( car.e + fx * 1.5, car.n + fy * 1.5 ) - at( car.e - fx * 1.5, car.n - fy * 1.5 );
				car.y += ( y - car.y ) * Math.min( 1, dt * 10 );
				car.pitch += ( Math.atan2( rise, 3 ) - car.pitch ) * Math.min( 1, dt * 6 );

			}

			started = true;
			for ( const car of cars ) {

				gone.compose( v.set( 0, - 500, 0 ), q.identity(), none );
				if ( car.on ) {

					q.setFromEuler( euler.set( - car.pitch, - car.heading, 0 ) );
					m.compose( v.set( - car.e, car.y + 0.03, car.n ), q, one );

				} else m.copy( gone );
				const close = car.on && sharp[ car.name ] && Math.hypot( car.e - east, car.n - north ) < SHARP;
				for ( const mesh of meshes[ car.name ] ) mesh.setMatrixAt( car.slot, close ? gone : m );
				for ( const mesh of sharp[ car.name ] ?? [] ) mesh.setMatrixAt( car.slot, close ? m : gone );

			}

			for ( const set of [ meshes, sharp ] ) for ( const list of Object.values( set ) ) for ( const mesh of list ) mesh.instanceMatrix.needsUpdate = true;

		},
	};

}
