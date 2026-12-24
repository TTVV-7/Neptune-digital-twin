import { Color, Euler, Group, InstancedBufferAttribute, InstancedMesh, Matrix4, Quaternion, Vector3 } from 'three';
import { fleetFor, fleetPaint } from './fleet.js';
import { carless, eastern, european, indian } from './regions.js';
import { EAST_TRAFFIC } from './fleet-east.js';
import { SOUTHEAST_TRAFFIC } from './fleet-southeast.js';
import { PAINTS } from './extras.js';
import { createDrivers } from './drivers.js';
import { createCrashFx } from '../crash-fx.js';
import { smashing } from './smash.js';

// Cars driving round the city, only ever near the camera: drivers.js drives them (in their lanes, by
// the lights and the stop signs), and this draws them as fleet.js's models, wheels turning, brake
// lamps and indicators lit, close up on a computer in all their detail.
// Driven into at speed, one is knocked flying, as the world's traffic is (../traffic.js).

const TOUCH = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
const COUNT = TOUCH ? 38 : 150;
const REACH = TOUCH ? 150 : 230;
// Within this of the camera (m) a car is its close-up model.
const SHARP = 38;
const KNOCK_SPEED = 4;
const KNOCK = 2.8;
const LIE = 5;
const HARD = 14;
// A hit this fast (m/s) or more sets a car alight.
const BLAZE = 40;
// Of every forty: mostly cars, with the city's own among them.
const FLEET = [
	'sedan', 'suv', 'hatchback', 'taxi', 'compact', 'pickup', 'citybus', 'wagon', 'sedan', 'minivan',
	'hatchback', 'postvan', 'suv', 'coupe', 'sedan', 'compact', 'police', 'pickup', 'wagon', 'suv',
	'taxi', 'hatchback', 'sedan', 'offroad', 'garbage', 'minivan', 'compact', 'suv', 'citybus', 'sedan',
	'sport', 'hatchback', 'pickup', 'wagon', 'schoolbus', 'sedan', 'coupe', 'suv', 'ambulance', 'firetruck',
];
// (Europe's: smaller, and none of America's own. London's: its black cabs and its red buses, one in six of each.)
const EUROPE = [
	'hatchback', 'sedan', 'compact', 'citybus', 'suv', 'wagon', 'hatchback', 'compact', 'sedan', 'minivan',
	'hatchback', 'coupe', 'suv', 'compact', 'sedan', 'hatchback', 'wagon', 'garbage', 'compact', 'hatchback',
];
const LONDON = [ 'hatchback', 'blackcab', 'sedan', 'doubledecker', 'compact', 'suv', 'blackcab', 'hatchback', 'wagon', 'doubledecker', 'compact', 'sedan', 'minivan', 'hatchback', 'blackcab', 'suv', 'doubledecker', 'hatchback', 'coupe', 'compact' ];
// (India's: autos above all, small cars, and in Mumbai its taxis and its red buses.)
const INDIA = {
	mumbai: [ 'hatchback', 'auto', 'kaalipeeli', 'compact', 'auto', 'sedan', 'kaalipeeli', 'suv', 'auto', 'hatchback', 'doubledecker', 'kaalipeeli', 'compact', 'auto', 'sedan', 'citybus', 'kaalipeeli', 'hatchback', 'auto', 'suv' ],
	delhi: [ 'hatchback', 'auto', 'sedan', 'compact', 'auto', 'suv', 'hatchback', 'auto', 'citybus', 'compact', 'auto', 'sedan', 'kaalipeeli', 'hatchback', 'auto', 'suv', 'compact', 'auto', 'hatchback', 'minivan' ],
};
// (Rio's, Mexico City's and Buenos Aires's: small cars, buses and their own taxis. Toronto's: America's, with its orange ones.)
const LATIN = [ 'hatchback', 'hired', 'compact', 'citybus', 'sedan', 'hatchback', 'suv', 'hired', 'compact', 'hatchback', 'citybus', 'sedan', 'hired', 'wagon', 'hatchback', 'compact', 'garbage', 'hired', 'pickup', 'hatchback' ];
const TORONTO = [ 'sedan', 'suv', 'hired', 'hatchback', 'compact', 'pickup', 'suv', 'citybus', 'minivan', 'sedan', 'hired', 'hatchback', 'suv', 'wagon', 'compact', 'garbage', 'sedan', 'hired', 'suv', 'citybus' ];
const OWN = { rio: LATIN, mexico: LATIN, buenosaires: LATIN, toronto: TORONTO, saopaulo: LATIN };
// (Hong Kong's: red taxis and tall buses. Singapore's, Seoul's and Dubai's: their own taxis among the cars, two decks on Singapore's buses.)
const ASIA = {
	hongkong: [ 'sedan', 'taxi', 'doubledecker', 'hatchback', 'taxi', 'minivan', 'citybus', 'taxi', 'suv', 'doubledecker', 'postvan', 'taxi', 'sedan', 'compact', 'taxi', 'doubledecker', 'hatchback', 'minivan', 'taxi', 'sedan' ],
	singapore: [ 'sedan', 'hatchback', 'taxi', 'doubledecker', 'suv', 'sedan', 'citybus', 'compact', 'taxi', 'minivan', 'hatchback', 'suv', 'sedan', 'doubledecker', 'compact', 'taxi', 'postvan', 'sedan', 'coupe', 'hatchback' ],
	seoul: [ 'sedan', 'suv', 'taxi', 'sedan', 'citybus', 'hatchback', 'minivan', 'taxi', 'suv', 'compact', 'sedan', 'citybus', 'taxi', 'postvan', 'suv', 'sedan', 'hatchback', 'taxi', 'coupe', 'minivan' ],
	dubai: [ 'suv', 'offroad', 'taxi', 'sedan', 'suv', 'sport', 'taxi', 'suv', 'sedan', 'citybus', 'offroad', 'taxi', 'coupe', 'suv', 'pickup', 'sedan', 'taxi', 'minivan', 'suv', 'sport' ],
};
// (Midtown's: every third one a cab.)
const CABS = { nyc: 3 };
// Whether there's any: the menu's switch (#traffic), off until a player turns it on, and kept.
const KEY = 'city-traffic';
let wanted = false;
try { wanted = localStorage.getItem( KEY ) === 'on'; } catch { /* private mode, or no browser */ }
export const trafficOn = () => wanted;
export function switchTraffic( yes ) {

	wanted = yes;
	try { localStorage.setItem( KEY, yes ? 'on' : 'off' ); } catch { /* private mode */ }

}

const BIG = new Set( [ 'doubledecker', 'citybus', 'garbage', 'schoolbus', 'ambulance', 'firetruck' ] );

/**
 * @param fleet loadFleet()'s, or null
 * @param net roadnet.js's streets
 * @param at the ground's height at (east, north)
 * @param region the place's (regions.js): what's driven there
 * @param standing what stands in the road that isn't traffic's own: the buses in at their stops (models.js)
 */
export function buildTraffic( fleet, net, at, { region = null, standing = [] } = {} ) {

	const group = new Group();
	group.name = 'traffic';
	const kinds = fleetFor( fleet?.kinds, region ) ?? {};
	const names = carless( region ) ? [] : ( region === 'london' ? LONDON : OWN[ region ] ?? ( indian( region ) ? INDIA[ region ] ?? INDIA.delhi : eastern( region ) ? EAST_TRAFFIC[ region ] ?? SOUTHEAST_TRAFFIC[ region ] : ASIA[ region ] ?? ( european( region ) ? EUROPE : FLEET ) ) ).filter( name => kinds[ name ] );
	const list = names.length && net.edges.length ? Array.from( { length: COUNT }, ( _, i ) => {

		const name = kinds.taxi && i % CABS[ region ] === 1 ? 'taxi' : names[ i * 7 % names.length ], { length, width, radius, painted, hex } = kinds[ name ];
		return { name, length, width, radius, hex: hex ?? ( painted ? PAINTS[ ( i * 7 + 3 ) % PAINTS.length ] : 0xffffff ), big: BIG.has( name ), bus: name === 'citybus' || name === 'doubledecker' };

	} ) : [];
	let seed = 12345;
	const random = () => ( ( seed = ( seed * 1664525 + 1013904223 ) >>> 0 ) / 4294967296 );
	const drivers = createDrivers( net, list, REACH, random );
	const { cars } = drivers;
	const crash = createCrashFx( { parent: group } );
	const smash = smashing();

	// A mesh a kind (and its close-up one), as many copies each frame as there are of it to draw.
	const meshes = {};
	if ( cars.length ) {

		const { material } = fleetPaint( fleet.map );
		for ( const name of new Set( list.map( car => car.name ) ) ) {

			const total = list.filter( car => car.name === name ).length;
			meshes[ name ] = [ kinds[ name ].geometry, TOUCH ? null : kinds[ name ].close ].map( from => {

				if ( ! from ) return null;
				const geometry = from.clone();
				geometry.setAttribute( 'drive', new InstancedBufferAttribute( new Float32Array( total * 4 ), 4 ) );
				const mesh = new InstancedMesh( geometry, material, total );
				mesh.setColorAt( 0, new Color() );
				mesh.castShadow = ! TOUCH;
				mesh.receiveShadow = true;
				mesh.frustumCulled = false;
				mesh.count = 0;
				group.add( mesh );
				return mesh;

			} );

		}

	}

	const m = new Matrix4(), q = new Quaternion(), v = new Vector3(), one = new Vector3( 1, 1, 1 ), euler = new Euler( 0, 0, 0, 'YXZ' );
	const push = new Vector3(), axis = new Vector3(), turn = new Quaternion(), crumple = new Vector3(), colour = new Color();
	let clock = 0;

	// Knocked flying: it falls, bounces once or twice, lies a while and is gone.
	const fall = ( car, dt ) => {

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

	};

	// Driven into by the player: shoved and spun round, its body crumpled; lifted off its wheels only by
	// a really fast hit, and only a very fast one (144 km/h and up) sets it alight.
	const hit = ( car, driver ) => {

		const fast = Math.abs( driver.speed ), hard = fast >= HARD, heavy = car.length > 6, blaze = fast >= BLAZE;
		const rad = driver.heading * Math.PI / 180, sign = Math.sign( driver.speed ) || 1;
		const by = fast * ( heavy ? 0.22 : 0.6 ) + 1;
		push.set( - Math.sin( rad ) * sign, 0, Math.cos( rad ) * sign ).multiplyScalar( by );
		push.x += ( - car.e + driver.east ) / KNOCK * by * 0.4;
		push.z += ( car.n - driver.north ) / KNOCK * by * 0.4;
		drivers.leave( car );
		car.knocked = {
			position: new Vector3( - car.e, car.y, car.n ),
			velocity: push.clone().setY( heavy ? 0.4 : fast > 25 ? 1 + ( fast - 25 ) * 0.2 : 0.4 ),
			// (Turned about its middle, mostly flat: a roll only from the fastest hits.)
			spin: new Vector3( ( random() - 0.5 ) * ( fast > 30 ? 2 : 0.3 ), ( random() < 0.5 ? - 1 : 1 ) * ( 0.8 + random() * 1.6 ), ( random() - 0.5 ) * ( fast > 30 ? 2 : 0.3 ) ).multiplyScalar( heavy ? 0.4 : 1 ),
			quaternion: new Quaternion().setFromEuler( euler.set( - car.pitch, - car.heading, 0 ) ),
			floor: car.y, lying: 0, hard,
		};
		crash.burst( { at: car.knocked.position.clone().setY( car.y + 0.8 ), push: push.clone().setY( 0 ), paint: colour.setHex( car.hex ).clone(), floor: car.y, hard: blaze, bus: heavy } );
		if ( blaze ) crash.ignite( car.knocked.position, LIE + 2 );
		smash?.score( heavy ? 'bus' : 'traffic' );
		// (It costs the player some speed too.)
		if ( Number.isFinite( driver.speed ) ) driver.speed *= 1 - ( heavy ? 0.8 : 0.45 ) * ( driver.power?.loss ?? 1 );

	};

	// Whether the player's car touches one: the one's length and width, turned as it stands.
	const touches = ( car, driver ) => {

		const de = driver.east - car.e, dn = driver.north - car.n, ue = Math.sin( car.heading ), un = Math.cos( car.heading );
		return Math.abs( de * ue + dn * un ) < car.length / 2 + 1.5 && Math.abs( de * un - dn * ue ) < car.width / 2 + 1.1;

	};

	return {
		group, cars, net, drivers,
		count: cars.length,
		get clock() { return drivers.clock; },
		// `driver`: the player's car (its east, north), which the others stop for; `walkers`: walkers.js's; `trains`:
		// trains.js's; `afoot`: you, out of the car and walking ({ east, north }), whom they stop for too.
		update( camera, dt, driver = null, walkers = null, trains = null, afoot = null ) {

			if ( ! cars.length ) return;
			clock += dt;
			crash.update( dt );
			// (drowned: main.js's, while the streets are deep under a flood.)
			if ( ! wanted || this.drowned ) {

				// (Still ticking: the signals, the walkers and the streetcars go by its clock.)
				drivers.rest( Math.min( dt, 0.1 ) );
				for ( const name in meshes ) for ( const mesh of meshes[ name ] ) if ( mesh ) mesh.visible = false;
				return;

			}

			const east = - camera.x, north = camera.z, player = driver && Number.isFinite( driver.east + driver.north ) ? driver : null;
			drivers.update( Math.min( dt, 0.1 ), { standing, ground: at, east, north, player, people: walkers?.crossing, folk: afoot ? [ ...walkers?.near ?? [], { e: afoot.east, n: afoot.north } ] : walkers?.near, rails: trains?.rails } );
			for ( const name in meshes ) for ( const mesh of meshes[ name ] ) if ( mesh ) mesh.count = 0;
			for ( const car of cars ) {

				if ( ! car.on ) continue;
				if ( car.knocked ) {

					fall( car, dt );
					if ( ! car.on ) continue;
					m.compose( car.knocked.position, car.knocked.quaternion, crumple.set( 1.04, car.knocked.hard ? 0.82 : 0.92, car.knocked.hard ? 0.74 : 0.88 ) );

				} else {

					if ( player?.active && Math.abs( player.speed ) >= KNOCK_SPEED && Math.abs( player.y - car.y ) < 3 && touches( car, player ) ) hit( car, player );
					m.compose( v.set( - car.e, car.y, car.n ), q.setFromEuler( euler.set( - car.pitch, - car.heading, 0 ) ), one );

				}

				const [ plain, sharp ] = meshes[ car.name ];
				const mesh = sharp && Math.hypot( car.e - east, car.n - north ) < SHARP ? sharp : plain, i = mesh.count ++;
				mesh.setMatrixAt( i, m );
				mesh.setColorAt( i, colour.setHex( car.hex ) );
				// (Indicators blink, all of them a little out of step.)
				const blink = car.signal && ( clock * 1.5 + car.id * 0.37 ) % 1 < 0.55 ? car.signal : 0;
				mesh.geometry.attributes.drive.setXYZW( i, car.roll, car.steer, car.brake && ! car.knocked ? 1 : 0, 1 + blink );

			}

			for ( const name in meshes ) for ( const mesh of meshes[ name ] ) {

				if ( ! mesh ) continue;
				mesh.visible = mesh.count > 0;
				if ( ! mesh.count ) continue;
				mesh.instanceMatrix.needsUpdate = true;
				mesh.instanceColor.needsUpdate = true;
				mesh.geometry.attributes.drive.needsUpdate = true;

			}

		},
	};

}
