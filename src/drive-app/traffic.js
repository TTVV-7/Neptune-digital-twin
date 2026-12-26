import { BoxGeometry, BufferAttribute, Color, CylinderGeometry, Euler, InstancedMesh, Matrix4, MeshStandardMaterial, Object3D, Quaternion, Vector3 } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createCrashFx } from './crash-fx.js';
import { createEarthRoads } from './earth-roads.js';
import { FLEET, dressed, rideOver } from './traffic-look.js';
import { ROADS, driveOn, drivesLeft, placeOn, roadNetwork, startEdge } from './traffic-rules.js';

// Made-up traffic on the Earth (docs/world-drive.md, "Made-up traffic"), for everyone: a few simple
// cars and the odd bus driving the roads round the car, within REACH m of it, on OpenStreetMap's road
// lines (earth-roads.js: OpenFreeMap's vector tiles, fetched by the page itself, the tiles under and
// near the car, once each), set down on Google's ground where they are (a ray down each, a few a
// frame). Bump one hard enough and it's knocked flying, tumbles, lies a few seconds and goes; a new one
// starts somewhere out of sight. They're City Drive's own models (traffic-look.js), and plain boxes till
// those have come. Not in a challenge's run. The pause menu's "Traffic" switch turns it
// off (kept in this browser).

const KEY = 'world-drive.traffic';
const TEST = import.meta.env?.DEV ? window.worldDriveTrafficTest ?? null : null;
// Cars within this far (m); new ones start between START m off (out of sight round about) and REACH.
const REACH = 320;
const START = [ 170, 300 ];
const FIRST = [ 20, 220 ];
// How many at most (on a phone or a slower machine, fewer: `detail()`).
const MOST = 24;
const BUSES = 0.08;
// The tiles round the car are looked for within this far (m) of it.
const TILES_REACH = 700;
// A car's ground is looked for down from this far over where it last was (m), this far down: low,
// so as to stay under bridges and trees over the road.
const LOOK_UP = 3;
const LOOK_DOWN = 40;
// Rays down a frame at most.
const RAYS = 8;
// Bumped at this speed (m/s) or more within KNOCK m (middles apart), it's knocked flying.
const KNOCK_SPEED = 4;
const KNOCK = 2.8;
const LIE = 6;
// Hit at this speed or more (m/s, about 50 km/h), a car bursts into a fireball and burns.
const HARD = 14;
const GRAVITY = 9.8;
const PAINTS = [ 0xf2f2ee, 0x1d1f24, 0x8a9099, 0xb8bcc2, 0xa51e22, 0x1f3f7a, 0x2c5e3f, 0xd9c7a0, 0x5a3b2a, 0x3b7dd8, 0xe3a21a ];
const BUS_PAINTS = [ 0xf1c40f, 0xe6e6e2, 0x1f5fa8, 0xc0392b ];
// (An instance not in use: shrunk to nothing.)
const HIDDEN = new Matrix4().makeScale( 0, 0, 0 );

const read = () => {

	try {

		return localStorage.getItem( KEY );

	} catch {

		return null;

	}

};
const write = value => {

	try {

		localStorage.setItem( KEY, value );

	} catch {

		// (Kept for this visit only.)

	}

};

// A car's (or a bus's) shape: its body painted (white, so its instance's colour is its paint), its
// windows and wheels dark; the front along +z, up +y, its wheels on y 0.
function vehicleShape( { length: L, width: W, height: H, cabin, bus } ) {

	const parts = [];
	const add = ( geometry, shade ) => {

		const g = geometry.index ? geometry.toNonIndexed() : geometry;
		const colours = new Float32Array( g.attributes.position.count * 3 ).fill( shade );
		g.setAttribute( 'color', new BufferAttribute( colours, 3 ) );
		g.deleteAttribute( 'uv' );
		parts.push( g );

	};
	const wheel = 0.33;
	if ( bus ) {

		add( new BoxGeometry( W, H - wheel, L ).translate( 0, wheel + ( H - wheel ) / 2, 0 ), 1 );
		// Its windows down each side and across the front.
		add( new BoxGeometry( W + 0.04, H * 0.3, L * 0.86 ).translate( 0, H * 0.68, - L * 0.03 ), 0.12 );
		add( new BoxGeometry( W * 0.9, H * 0.35, 0.06 ).translate( 0, H * 0.65, L / 2 ), 0.12 );

	} else {

		const low = H * 0.48;
		add( new BoxGeometry( W, low - wheel * 0.6, L ).translate( 0, wheel * 0.6 + ( low - wheel * 0.6 ) / 2, 0 ), 1 );
		add( new BoxGeometry( W * 0.86, H - low, L * cabin ).translate( 0, low + ( H - low ) / 2, - L * 0.06 ), 1 );
		// The windows: a dark band round the cabin.
		add( new BoxGeometry( W * 0.88, ( H - low ) * 0.62, L * cabin * 1.02 ).translate( 0, low + ( H - low ) * 0.5, - L * 0.06 ), 0.1 );
		// Lights: white headlights, red tail lights.
		for ( const side of [ 1, - 1 ] ) {

			const head = new BoxGeometry( W * 0.2, 0.12, 0.04 ).translate( side * W * 0.32, low - 0.12, L / 2 );
			add( head, 1.6 );
			const tail = new BoxGeometry( W * 0.2, 0.12, 0.04 ).translate( side * W * 0.32, low - 0.1, - L / 2 );
			const g = tail.toNonIndexed();
			const c = new Float32Array( g.attributes.position.count * 3 );
			for ( let i = 0; i < c.length; i += 3 ) c.set( [ 0.8, 0.05, 0.05 ], i );
			g.setAttribute( 'color', new BufferAttribute( c, 3 ) );
			g.deleteAttribute( 'uv' );
			parts.push( g );

		}

	}

	for ( const z of bus ? [ L * 0.32, - L * 0.3 ] : [ L * 0.32, - L * 0.32 ] ) {

		for ( const side of [ 1, - 1 ] ) add( new CylinderGeometry( wheel, wheel, 0.25, 12 ).rotateZ( Math.PI / 2 ).translate( side * W * 0.46, wheel, z ), 0.06 );

	}

	return mergeGeometries( parts );

}

// scene; earth: the Earth's group (its frame, the ellipsoid's); ellipsoid: the globe's; ground:
// spawn.js's Ground (rays down on Google's tiles); toggle: the pause menu's switch (or null);
// detail(): how much the machine can take (screen-fx.js's, 0 to 1); challengeRunning(); onSmash(): a
// car knocked flying; roads: earth-roads.js's, shared with the sights.
export function createTraffic( { scene, earth, ellipsoid, ground, roads = createEarthRoads(), toggle = null, detail = () => 1, challengeRunning = () => false, onSmash = () => {} } ) {

	let wanted = read() !== 'off';
	if ( toggle ) {

		toggle.checked = wanted;
		toggle.addEventListener( 'change', () => {

			wanted = toggle.checked;
			write( wanted ? 'on' : 'off' );

		} );

	}

	const KINDS = {
		car: { length: 4.5, width: 1.85, height: 1.45, cabin: 0.5, count: MOST, paints: PAINTS },
		bus: { length: 12, width: 2.55, height: 3.1, bus: true, count: 4, paints: BUS_PAINTS },
	};
	// City Drive's models, once there's traffic to draw: null till they've come.
	let look = null, asked = false;
	const material = new MeshStandardMaterial( { vertexColors: true, roughness: 0.45, metalness: 0.3 } );
	const meshes = {};
	for ( const [ kind, spec ] of Object.entries( KINDS ) ) {

		const mesh = new InstancedMesh( vehicleShape( spec ), material, spec.count );
		mesh.name = `traffic-${ kind }`;
		mesh.frustumCulled = false;
		for ( let i = 0; i < spec.count; i ++ ) mesh.setMatrixAt( i, HIDDEN );
		for ( let i = 0; i < spec.count; i ++ ) mesh.setColorAt( i, new Color( spec.paints[ i % spec.paints.length ] ) );
		meshes[ kind ] = mesh;

	}

	const group = new Object3D();
	const fx = createCrashFx( { parent: group, detail } );
	const _paint = new Color();
	const _burnt = new Color( 0x1d1a18 );
	group.name = 'traffic';
	group.add( meshes.car, meshes.bus );

	// The roads: each tile's (by "z/x/y"), as they came, or null while it's being fetched or if it
	// didn't come; and the network made from them (around `origin`).
	const { tiles } = roads;
	// (The ones it asked for: the sights ask for others.)
	const mine = new Set();
	let network = null;
	let networkKey = '';
	let origin = null;
	let parkedYet = false;
	let left = false;
	// The cars: { kind, edge, s, speed, length, pace, slot, y (its ground, scene), yAt (when looked
	// for), knocked: { position, velocity, spin, quaternion, lying } | null }.
	const cars = [];
	let rayTurn = 0;
	let clock = 0;

	function clear() {

		cars.length = 0;
		fx.clear();
		look?.clear();
		for ( const [ kind, mesh ] of Object.entries( meshes ) ) {

			for ( let i = 0; i < KINDS[ kind ].count; i ++ ) {

				mesh.setMatrixAt( i, HIDDEN );
				mesh.setColorAt( i, _paint.set( KINDS[ kind ].paints[ i % KINDS[ kind ].paints.length ] ) );

			}

			mesh.instanceColor.needsUpdate = true;
			mesh.instanceMatrix.needsUpdate = true;

		}

		network = null;
		networkKey = '';
		mine.clear();
		origin = null;

	}

	const _world = new Vector3();
	const _local = new Vector3();
	const _inverse = new Matrix4();
	const _matrix = new Matrix4();
	const _q = new Quaternion();
	const _turn = new Euler( 0, 0, 0, 'YXZ' );
	const paintOf = car => KINDS[ car.kind ].paints[ car.slot % KINDS[ car.kind ].paints.length ];
	const _scale = new Vector3( 1, 1, 1 );
	const _axis = new Vector3();
	const RAD = Math.PI / 180;
	const carto = { lat: 0, lon: 0, height: 0 };

	// Where ( lat, lon ) is in the scene, at `height` over the ellipsoid.
	const sceneAt = ( lat, lon, height, target ) => ellipsoid.getCartographicToPosition( lat * RAD, lon * RAD, height, target ).applyMatrix4( earth.matrixWorld );

	function start( car, near, far, player ) {

		const spot = startEdge( network, player.e, player.n, near, far );
		if ( ! spot ) return false;
		car.edge = spot.edge;
		car.s = spot.s;
		car.pace = 0.85 + Math.random() * 0.3;
		// (Already going: it was driving there before it was seen.)
		car.speed = ROADS[ spot.edge.kind ].speed * car.pace * 0.8;
		car.y = null;
		car.yAt = - Infinity;
		car.knocked = null;
		car.ride = null;
		car.burnt = false;
		// (Another car than went.)
		car.model = ( car.kind === 'bus' ? FLEET.bus : FLEET.car )[ Math.floor( Math.random() * ( car.kind === 'bus' ? FLEET.bus : FLEET.car ).length ) ];
		return true;

	}

	return {

		group,
		clear,

		// Every frame. dt (s); player: { position (scene), speed (m/s), heading (° from north) } while
		// driving on the Earth (paused: with speed 0), else null.
		update( dt, { player } ) {

			dt = Math.max( 0, dt );
			clock += dt;
			const on = !! player && wanted && ! challengeRunning();
			if ( ! on ) {

				if ( group.parent ) group.removeFromParent();
				if ( cars.length || network ) clear();
				return;

			}

			if ( ! group.parent ) scene.add( group );
			if ( ! asked ) {

				asked = true;
				dressed( group ).then( made => {

					look = made;
					// (The boxes away for good.)
					for ( const mesh of Object.values( meshes ) ) mesh.visible = false;

				} ).catch( err => console.warn( 'The traffic\'s cars didn\'t load: plain ones', err?.message ?? err ) );

			}

			look?.begin();
			fx.update( dt );
			earth.updateMatrixWorld();
			_inverse.copy( earth.matrixWorld ).invert();
			_world.copy( player.position ).applyMatrix4( _inverse );
			ellipsoid.getPositionToCartographic( _world, carto );
			const lat = carto.lat / RAD, lon = carto.lon / RAD;
			const height = carto.height;

			// A long way from where the roads were laid out (a new drop-in): start again.
			if ( origin && Math.hypot( ( lat - origin.lat ) * 111320, ( lon - origin.lon ) * 111320 * Math.cos( lat * RAD ) ) > 5000 ) clear();
			origin ??= { lat, lon };
			left = drivesLeft( lat, lon );

			// The tiles round the car, fetched once each; the network again when there are more.
			for ( const key of roads.want( lat, lon, TILES_REACH ) ) mine.add( key );
			const ready = [ ...mine ].filter( key => tiles.get( key )?.length ).sort();
			if ( ready.join() !== networkKey ) {

				networkKey = ready.join();
				const old = network;
				network = roadNetwork( ready.flatMap( key => tiles.get( key ) ), origin );
				// (The cars start again on the new network: few enough that it's not seen, as it
				// happens out of sight or on the first tile's coming.)
				if ( old ) for ( const car of cars ) car.edge = null;

			}

			if ( ! network?.edges.length ) return;
			const cos = Math.cos( origin.lat * RAD );
			const me = { e: ( lon - origin.lon ) * 111320 * cos, n: ( lat - origin.lat ) * 111320 };

			// As many as the machine can take; new ones where cars went (too far, knocked and gone, or
			// a road that ended in nothing).
			const most = Math.max( 6, Math.round( MOST * Math.min( 1, detail() ) ) );
			// (Each keeps its kind's instance, `slot`, and so its paint, while it's about.)
			while ( cars.length < most ) {

				let kind = Math.random() < BUSES ? 'bus' : 'car';
				const free = k => [ ...Array( KINDS[ k ].count ).keys() ].find( i => ! cars.some( c => c.kind === k && c.slot === i ) );
				if ( free( kind ) === undefined ) kind = 'car';
				cars.push( { kind, slot: free( kind ), edge: null, s: 0, speed: 0, length: 4.5, first: true } );

			}

			// (Tests and clips: cars stopped dead in the player's way, `TEST.ahead` m on.)
			if ( TEST?.ahead && ! parkedYet ) {

				parkedYet = true;
				const fwd = [ Math.sin( player.heading * RAD ), Math.cos( player.heading * RAD ) ];
				const used = new Set();
				TEST.ahead.forEach( spec => {

					// ( "b40": a bus 40 m on.)
					const bus = String( spec ).startsWith( 'b' ), d = Number( String( spec ).replace( 'b', '' ) );
					const car = cars.find( c => ! used.has( c ) && c.kind === ( bus ? 'bus' : 'car' ) );
					if ( ! car ) return;
					used.add( car );
					car.edge = network.edges[ 0 ];
					car.speed = 0;
					car.y = null;
					car.parked = { e: me.e + fwd[ 0 ] * d, n: me.n + fwd[ 1 ] * d, heading: player.heading };
					car.parked.lat = origin.lat + car.parked.n / 111320;
					car.parked.lon = origin.lon + car.parked.e / ( 111320 * cos );

				} );

			}

			while ( cars.length > most ) meshes[ cars[ cars.length - 1 ].kind ].setMatrixAt( cars.pop().slot, HIDDEN );
			for ( const car of cars ) {

				car.length = look?.sizeOf( car )?.length ?? KINDS[ car.kind ].length;
				if ( car.knocked ) continue;
				let gone = ! car.edge;
				if ( ! gone ) {

					const at = car.parked ?? placeOn( network, car.edge, car.s, left );
					gone = Math.hypot( at.e - me.e, at.n - me.n ) > REACH + 40;

				}

				if ( gone && ! start( car, ...( car.first ? TEST?.first ?? FIRST : START ), me ) ) car.edge = null;
				car.first = false;

			}

			driveOn( network, cars.filter( c => ! c.knocked && ! c.parked ), dt, me );

			// Each one where it is: on its road (its ground looked for, a few a frame), or knocked.
			const forward = new Vector3( - Math.sin( player.heading * RAD ), 0, Math.cos( player.heading * RAD ) );
			for ( let i = 0; i < cars.length; i ++ ) {

				const car = cars[ i ];
				const mesh = meshes[ car.kind ];
				// (Its ground's looked for this frame if it's among the next RAYS in turn.)
				const turn = ( i - rayTurn + cars.length ) % cars.length < RAYS;
				mesh.setMatrixAt( car.slot, HIDDEN );
				if ( car.knocked ) {

					const k = car.knocked;
					if ( ! k.lying ) {

						k.velocity.y -= GRAVITY * dt;
						k.position.addScaledVector( k.velocity, dt );
						_axis.copy( k.spin ).normalize();
						k.quaternion.premultiply( _q.setFromAxisAngle( _axis, k.spin.length() * dt ) );
						if ( k.position.y <= k.floor && k.velocity.y < 0 ) {

							k.position.y = k.floor;
							if ( k.velocity.y < - 3 ) {

								fx.scrape( k.position, k.floor );
								k.velocity.y *= - 0.3;
								k.velocity.x *= 0.5;
								k.velocity.z *= 0.5;
								k.spin.multiplyScalar( 0.4 );

							} else {

								k.lying = clock;

							}

						}

					}

					if ( k.lying && clock - k.lying > LIE ) {

						// (Its own paint again, for the next time it's about.)
						mesh.setColorAt( car.slot, _paint.set( KINDS[ car.kind ].paints[ car.slot % KINDS[ car.kind ].paints.length ] ) );
						mesh.instanceColor.needsUpdate = true;
						car.knocked = null;
						car.parked = null;
						car.edge = null;
						car.ride = null;
						car.burnt = false;
						continue;

					}

					_matrix.compose( k.position, k.quaternion, k.crumple );
					mesh.setMatrixAt( car.slot, _matrix );
					look?.put( car, _matrix, paintOf( car ), false );
					continue;

				}

				if ( ! car.edge ) continue;
				const at = car.parked ?? placeOn( network, car.edge, car.s, left );
				sceneAt( at.lat, at.lon, height, _local );
				if ( car.y === null || turn && clock - car.yAt > 0.2 ) {

					const y = ground.heightAt( _local.x, _local.z, ( car.y ?? player.position.y + 25 ) + LOOK_UP, car.y === null ? 80 : LOOK_DOWN );
					// (A first look that lands on a roof or a bridge far over or under the car's ground is
					// a spot to start somewhere else.)
					if ( y === null || ( car.y === null && Math.abs( y - player.position.y ) > 30 ) ) {

						if ( car.y === null ) { car.edge = null; continue; }

					} else car.y = y;

					car.yAt = clock;

				}

				if ( car.y === null ) continue;
				// Eased over the ground its looks have found, tipped as the road is, and round the road's bends.
				const ride = car.ride = rideOver( car.ride, { x: _local.x, z: _local.z, y: car.y, looked: car.yAt, heading: at.heading, speed: car.speed }, dt );
				_local.y = ride.y;

				// Bumped by the player's car: knocked flying.
				const dx = _local.x - player.position.x, dz = _local.z - player.position.z;
				if ( player.speed >= KNOCK_SPEED && Math.hypot( dx, dz ) < KNOCK + ( car.kind === 'bus' ? 3 : 0 ) && Math.abs( car.y - player.position.y ) < 3 ) {

					const hard = player.speed >= HARD;
					const push = player.speed * ( car.kind === 'bus' ? 0.35 : 0.85 ) + 3;
					const away = new Vector3( dx, 0, dz ).normalize();
					car.knocked = {
						position: _local.clone(),
						velocity: forward.clone().multiplyScalar( push ).addScaledVector( away, push * 0.4 ).setY( car.kind === 'bus' ? 2 : 3 + player.speed * 0.3 ),
						spin: new Vector3( Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5 ).normalize().multiplyScalar( car.kind === 'bus' ? 1 : 3 + Math.random() * 4 ),
						quaternion: new Quaternion().setFromEuler( _turn.set( - ride.pitch, - ride.heading, 0 ) ),
						floor: car.y,
						lying: 0,
						// Crumpled: shorter (its front stoved in) and a little squashed.
						crumple: new Vector3( 1.04, hard ? 0.82 : 0.92, hard ? 0.74 : 0.88 ),
					};
					_paint.set( paintOf( car ) );
					fx.burst( { at: _local.clone().setY( car.y + 0.8 ), push: car.knocked.velocity.clone().setY( 0 ), paint: _paint.clone(), floor: car.y, hard, bus: car.kind === 'bus' } );
					if ( hard ) {

						// Burnt black, burning till it's gone.
						car.burnt = true;
						mesh.setColorAt( car.slot, _paint.lerp( _burnt, 0.8 ) );
						mesh.instanceColor.needsUpdate = true;
						fx.ignite( car.knocked.position, LIE + 2 );

					}

					onSmash( car.kind, hard );

				}

				// Facing its way.
				_q.setFromEuler( _turn.set( - ride.pitch, - ride.heading, 0 ) );
				( car.position ??= new Vector3() ).copy( _local );
				_matrix.compose( _local, _q, _scale );
				mesh.setMatrixAt( car.slot, _matrix );
				look?.put( car, _matrix, paintOf( car ), true );

			}

			rayTurn = ( rayTurn + RAYS ) % Math.max( 1, cars.length );
			for ( const mesh of Object.values( meshes ) ) mesh.instanceMatrix.needsUpdate = true;
			look?.end();

		},

		// Those on the road, in metres east and north of the scene's middle: [ { e, n, on } ] (the
		// police steer round them: earth-tour.js).
		get near() {

			return cars.map( c => ( { on: !! c.position && ! c.knocked && !! c.edge && c.y !== null, e: - ( c.position?.x ?? 0 ), n: c.position?.z ?? 0 } ) );

		},

		get look() { return look; },

		// The cars drawn now (for tests): [ { kind, knocked, speed, position (scene) } ].
		get shown() {

			return cars.filter( c => c.edge && c.y !== null || c.knocked ).map( c => ( { kind: c.kind, knocked: !! c.knocked, speed: c.speed, position: ( c.knocked?.position ?? c.position )?.toArray() } ) );

		},

	};

}
