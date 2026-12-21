import { Color, Euler, Group, InstancedMesh, Matrix4, Quaternion, Vector3 } from 'three';
import { loadNearModels, paint } from './models.js';
import { PAINTS } from './extras.js';
import { createCrashFx } from '../crash-fx.js';
import { smashing } from './smash.js';

// Cars driving round the city: a few dozen, only ever near the camera, each following the streets'
// own lines in the right-hand lane, turning at junctions now and then, slowing for the car ahead
// and for the player's. They're the street models (models.js): the thinned ones on a phone, the
// close-up ones elsewhere.
// Where three or more streets' arms meet they stop and go: at a crossing of two big streets by its
// lights (one street's way, then the other's, by the clock), anywhere else as at stop signs, one
// car through at a time in the order they stopped.
// Driven into at speed, one is knocked flying, as the world's traffic is (../traffic.js).
// A car that falls behind is put back on a street ahead, out of sight if it can be.

const TOUCH = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
const COUNT = TOUCH ? 18 : 60;
const REACH = TOUCH ? 150 : 180;
// Within this of the camera (m) a car is its close-up model.
const SHARP = 45;
const CELL = 90;
// A crossing's lights: each way's green, and all red between (s).
const GREEN = 9;
const ALL_RED = 2;
const KNOCK_SPEED = 4;
const KNOCK = 2.8;
const LIE = 5;
const HARD = 14;
// A hit this fast (m/s) or more sets a car alight.
const BLAZE = 40;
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

		lines.push( { p, keys: ring, n: ring.length / 2, width: road[ 1 ], lane: Math.min( 1.75, Math.max( 0.95, road[ 1 ] / 2 - 3.05 ) ) } );

	}

	// The junctions: where three or more arms of streets meet. { light, back (m from its middle to
	// where a car stops), offset (its lights' own time), holder (the car going through), until }.
	const junctions = new Map(), clusters = new Map();
	for ( const [ key, list ] of joins ) {

		let arms = 0, widest = 0, big = 0;
		for ( let k = 0; k < list.length; k += 2 ) {

			const line = lines[ list[ k ] ];
			arms += ( list[ k + 1 ] > 0 ) + ( list[ k + 1 ] < line.n - 1 );
			widest = Math.max( widest, line.width );
			if ( line.width >= 11 ) big ++;

		}

		// (Its lights go by one street's own direction: streets needn't run north or east.)
		const first = lines[ list[ 0 ] ], at = list[ 1 ], to = at < first.n - 1 ? at + 1 : at - 1;
		const axis = Math.atan2( first.p[ to * 2 ] - first.p[ at * 2 ], first.p[ to * 2 + 1 ] - first.p[ at * 2 + 1 ] );
		if ( arms < 3 ) continue;
		// (Nodes a few metres apart are one crossing, as where a divided street's two lines cross
		// another: one set of lights, one turn at a time, for all of them.)
		const [ jx, jy ] = key.split( ',' ).map( v => v / 10 );
		let same = null;
		for ( let gx = - 1; gx <= 1 && ! same; gx ++ ) for ( let gy = - 1; gy <= 1 && ! same; gy ++ ) for ( const near of clusters.get( `${ Math.floor( jx / 16 ) + gx },${ Math.floor( jy / 16 ) + gy }` ) ?? [] ) if ( Math.hypot( near.x - jx, near.y - jy ) < 16 ) { same = near; break; }
		if ( same ) {

			same.back = Math.max( same.back, widest / 2 + 2.5 + Math.hypot( same.x - jx, same.y - jy ) / 2 );
			same.light ||= big >= 2 && arms >= 4;
			junctions.set( key, same );
			continue;

		}

		const made = { x: jx, y: jy, axis, light: big >= 2 && arms >= 4, back: widest / 2 + 2.5, offset: junctions.size * 7.3 % ( ( GREEN + ALL_RED ) * 2 ), holder: null, until: 0 };
		junctions.set( key, made );
		const ckey = `${ Math.floor( jx / 16 ) },${ Math.floor( jy / 16 ) }`;
		if ( ! clusters.has( ckey ) ) clusters.set( ckey, [] );
		clusters.get( ckey ).push( made );

	}

	// The junction a car comes to next along its street, within 45 m: found.at, and found.far m to
	// its middle.
	const found = { at: null, far: 0 };
	const span = ( line, i ) => Math.hypot( line.p[ i * 2 + 2 ] - line.p[ i * 2 ], line.p[ i * 2 + 3 ] - line.p[ i * 2 + 1 ] ) || 1;
	const junctionAhead = car => {

		const line = lines[ car.line ];
		let i = car.i, far = span( line, i ) - car.t;
		found.at = null;
		for ( let hops = 0; hops < 8 && far < 45; hops ++ ) {

			const j = car.dir > 0 ? i + 1 : i;
			const at = junctions.get( `${ line.keys[ j * 2 ] },${ line.keys[ j * 2 + 1 ] }` );
			if ( at ) {

				found.at = at;
				found.far = far;
				return;

			}

			i += car.dir;
			if ( i < 0 || i >= line.n - 1 ) return;
			far += span( line, i );

		}

	};

	const crash = createCrashFx( { parent: group } );
	const smash = smashing();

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
			cars.push( { name, slot: slots[ name ] - 1, hex: PAINTS[ ( i * 7 + 3 ) % PAINTS.length ], length: kinds[ name ].length, on: false, line: 0, i: 0, t: 0, dir: 1, speed: 0, cruise: 8 + ( i * 37 % 10 ) * 0.5, e: 0, n: 0, y: 0, heading: 0, pitch: 0, stuck: 0, through: null, out: 0, wait: 0, knocked: null } );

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
			car.wait = 0;
			car.knocked = null;
			if ( car.through?.holder === car ) car.through.holder = null;
			car.through = null;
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
	let started = false, clock = 0;
	const push = new Vector3(), axis = new Vector3(), turn = new Quaternion(), paintOf = new Color(), crumple = new Vector3();
	return {
		group,
		count: cars.length,
		cars,
		// `driver`: the player's car (its east, north), which the others slow for.
		update( camera, dt, driver = null ) {

			if ( ! cars.length ) return;
			clock += dt;
			crash.update( dt );
			const east = - camera.x, north = camera.z;
			let fresh = started ? 4 : cars.length;
			for ( const car of cars ) {

				if ( car.on && car.knocked ) {

					// Knocked flying: it falls, bounces once or twice, lies a while and is gone.
					const k = car.knocked;
					if ( ! k.lying ) {

						k.velocity.y -= 9.8 * dt;
						k.position.addScaledVector( k.velocity, dt );
						k.quaternion.premultiply( turn.setFromAxisAngle( axis.copy( k.spin ).normalize(), k.spin.length() * dt ) );
						if ( k.position.y <= k.floor && k.velocity.y < 0 ) {

							k.position.y = k.floor;
							if ( k.velocity.y < - 3 ) {

								crash.scrape( k.position, k.floor );
								k.velocity.y *= - 0.3;
								k.velocity.x *= 0.5;
								k.velocity.z *= 0.5;
								k.spin.multiplyScalar( 0.4 );

							} else k.lying = clock;

						}

					} else if ( clock - k.lying > LIE ) car.on = false, car.knocked = null;
					continue;

				}

				if ( ! car.on || Math.hypot( car.e - east, car.n - north ) > REACH || car.stuck > 20 ) {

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

				for ( const other of cars ) if ( other !== car && other.on && ! other.knocked ) {

					ahead( other.e, other.n, 16 + other.length / 2 );
					// (The one ahead on its own stretch of street, however this car's turned just now.)
					if ( other.line === car.line && other.i === car.i && other.dir === car.dir && other.t > car.t && other.t - car.t < 18 ) {

						want = Math.min( want, Math.max( 0, ( other.t - car.t - ( car.length + other.length ) / 2 - 2 ) * 0.9 ) );
						held = true;

					}

					// (And never into one that's right in front, whichever way it's going.)
					const dx = other.e - car.e, dy = other.n - car.n, forward = dx * fx + dy * fy;
					if ( forward > 0.5 && forward < car.length / 2 + other.length / 2 + 1.5 && Math.abs( dx * fy - dy * fx ) < 2.6 ) want = 0, held = true;

				}

				// The junction ahead: stopped for, till it's this car's turn.
				junctionAhead( car );
				const junction = found.at;
				if ( car.through && car.through !== junction ) {

					// (Past its middle: it's the next car's turn once this one is clear of it.)
					car.out += car.speed * dt;
					if ( car.out > car.through.back + car.length / 2 + 1 ) {

						if ( car.through.holder === car ) car.through.holder = null;
						car.through = null;
						car.out = 0;

					}

				}

				if ( junction && car.through !== junction ) {

					const d = found.far - junction.back - car.length / 2;
					let go = d < - 2;
					if ( ! go && junction.light ) {

						const phase = ( clock + junction.offset ) % ( ( GREEN + ALL_RED ) * 2 );
						go = Math.abs( Math.cos( car.heading - junction.axis ) ) < 0.707 ? phase > GREEN + ALL_RED && phase < GREEN * 2 + ALL_RED : phase < GREEN;

					} else if ( ! go ) {

						if ( d < 1.5 && car.speed < 0.4 ) car.wait += dt;
						go = car.wait > 0.7 && ( ! junction.holder || junction.holder === car || clock > junction.until );

					}

					if ( go && d < 2 ) {

						if ( car.through?.holder === car ) car.through.holder = null;
						car.through = junction;
						car.out = 0;
						car.wait = 0;
						if ( ! junction.light ) junction.holder = car, junction.until = clock + 7;

					} else if ( ! go ) want = Math.min( want, Math.max( 0, d ) * 0.9 );

				}

				// Driven into by the player: shoved and spun round, its body crumpled; lifted off its wheels
				// only by a really fast hit, and only a very fast one (144 km/h and up) sets it alight.
				if ( driver && driver.active && Math.abs( driver.speed ) >= KNOCK_SPEED && Math.hypot( driver.east - car.e, driver.north - car.n ) < KNOCK + ( car.length > 7 ? 2.5 : 0 ) && Math.abs( driver.y - car.y ) < 3 ) {

					const fast = Math.abs( driver.speed ), hard = fast >= HARD, heavy = car.length > 7, blaze = fast >= BLAZE;
					const rad = driver.heading * Math.PI / 180, sign = Math.sign( driver.speed ) || 1;
					const by = fast * ( heavy ? 0.22 : 0.6 ) + 1;
					push.set( - Math.sin( rad ) * sign, 0, Math.cos( rad ) * sign ).multiplyScalar( by );
					push.x += ( - car.e + driver.east ) / KNOCK * by * 0.4;
					push.z += ( car.n - driver.north ) / KNOCK * by * 0.4;
					car.knocked = {
						position: new Vector3( - car.e, car.y, car.n ),
						velocity: push.clone().setY( heavy ? 0.4 : fast > 25 ? 1 + ( fast - 25 ) * 0.2 : 0.4 ),
						// (Turned about its middle, mostly flat: a roll only from the fastest hits.)
						spin: new Vector3( ( random() - 0.5 ) * ( fast > 30 ? 2 : 0.3 ), ( random() < 0.5 ? - 1 : 1 ) * ( 0.8 + random() * 1.6 ), ( random() - 0.5 ) * ( fast > 30 ? 2 : 0.3 ) ).multiplyScalar( heavy ? 0.4 : 1 ),
						quaternion: new Quaternion().setFromEuler( euler.set( 0, - car.heading, 0 ) ),
						floor: car.y, lying: 0, hard,
					};
					if ( car.through?.holder === car ) car.through.holder = null;
					crash.burst( { at: car.knocked.position.clone().setY( car.y + 0.8 ), push: push.clone().setY( 0 ), paint: paintOf.setHex( car.hex ).clone(), floor: car.y, hard: blaze, bus: heavy } );
					if ( blaze ) crash.ignite( car.knocked.position, LIE + 2 );
					smash?.score( heavy ? 'bus' : 'traffic' );
					// (It costs the player some speed too.)
					if ( Number.isFinite( driver.speed ) ) driver.speed *= heavy ? 0.2 : 0.55;
					continue;

				}

				if ( driver && Number.isFinite( driver.east + driver.north ) ) ahead( driver.east, driver.north, 18 );
				car.speed += Math.max( - 9 * dt, Math.min( 2.5 * dt, want - car.speed ) );
				if ( car.speed < 0 ) car.speed = 0;
				car.stuck = held && car.speed < 0.3 ? car.stuck + dt : 0;

				car.t += car.speed * dt;
				let length = place( car );
				for ( let hops = 0; car.t >= length && hops < 4; hops ++ ) {

					const over = car.t - length;
					const was = [ car.line, car.i, car.dir ];
					onward( car );
					car.t = over;
					const next = place( car );
					// (Not onto a stretch where another car's standing right there: it waits where it is.)
					const sx = Math.sin( spot.heading ), sy = Math.cos( spot.heading );
					if ( cars.some( other => {

						if ( other === car || ! other.on || other.knocked ) return false;
						if ( other.line === car.line && other.i === car.i && other.dir === car.dir && Math.abs( other.t - car.t ) < ( other.length + car.length ) / 2 + 1 ) return true;
						const dx = other.e - spot.e, dy = other.n - spot.n;
						// (One in the same lane going the same way, where this car would be.)
						return Math.abs( dx * sx + dy * sy ) < ( other.length + car.length ) / 2 + 1 && Math.abs( dx * sy - dy * sx ) < 1.5 && Math.cos( other.heading - spot.heading ) > 0.5;

					} ) ) {

						[ car.line, car.i, car.dir ] = was;
						car.t = length - 0.05;
						car.speed = 0;
						car.stuck += dt;
						place( car );
						break;

					}

					length = next;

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
				if ( car.on && car.knocked ) {

					m.compose( car.knocked.position, car.knocked.quaternion, crumple.set( 1.04, car.knocked.hard ? 0.82 : 0.92, car.knocked.hard ? 0.74 : 0.88 ) );

				} else if ( car.on ) {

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
