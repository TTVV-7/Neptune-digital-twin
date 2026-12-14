import { MathUtils, Vector3 } from 'three';
import { now } from './daylight.js';
import {
	QUAKES_NAMED, QUAKE_GAP, QUAKE_PULSE, RUMBLE_SHAKE, SHAKE_FRESH, STORM_CHASE, STORM_CHASE_SECONDS, ago, markedQuakes, quakeNear, quakePlace, quakeSize, quakeWords, rumbleOf, shakeOf, stormHere, stormName, stormNear,
	stormPlace, stormWords, tremorAt, wobbleAt,
} from './events-rules.js';
import { along } from './sky-rules.js';
import { LIBRARY_FRESH, LL2_LAUNCHES, launchesOf, launchLabel, launchNear, launchPlace, launchWords, libraryKept, libraryWait, markedLaunches } from './launch-rules.js';

// What's happening on the Earth now (docs/world-drive.md, "Earthquakes, storms and wildfires"), for
// everyone: the past day's earthquakes and the tropical storms now, from the Worker's GET /api/events
// (earth-events.js: the USGS's and the National Hurricane Center's).
// - On the globe, each quake of magnitude 4.5 and up (5 on a phone) is a ring where it struck (bigger for a
//   bigger one, brighter for a fresher one), and each storm a turning 🌀 with its name; a tap flies
//   there and pins it, named ("M5.2 earthquake, 8 km NNW of Minto, Alaska"), to drive to.
// - Driving, a chip tells of the quake worth telling about round the car (how big, how far and which
//   way, how long ago), another of a storm within 1,000 km. And a quake that strikes while you're
//   driving near enough to feel it (it shows in the feed within minutes) shakes the camera, once.
// - Real rocket launches (GET /api/launches, launches.js: The Space Devs' Launch Library 2): on the
//   globe a 🚀 at each pad with a launch in the next two days, counting down; driving within 150 km of
//   one, a chip counting down to it (and launches.js flies it up the sky at its time).
// - Felt (docs/world-drive.md, "Quakes and storms you can feel"), never in a challenge's run: for three
//   hours after a quake the ground round it rumbles (the camera trembles and the car rocks on its
//   wheels, an aftershock rolling through every so often), more the bigger, nearer and fresher; and
//   inside a real tropical storm its wind, rain and sea (felt: weather.js, waves.js and drive.js take
//   it from here). Driving into a storm's eyewall is the Storm chaser Discovery (onChase).

// Asked again this often (s) on the Earth; after nothing came back, AGAIN_EMPTY.
const ASK = 5 * 60;
const AGAIN_EMPTY = 10 * 60;
// How often (s) the car's near quakes and storms are looked for.
const LOOK = 2;
const LAUNCH_ASK = 15 * 60;
// How long (s) a quake's shake lasts at most.
const SHAKE_TIME = 6;
const COVERS_MS = 500;
const TEST = import.meta.env?.DEV ? window.worldDriveEventsTest ?? null : null;
// This browser's own last answer from Launch Library 2 (askLibrary).
const LIBRARY_KEPT = 'world-drive.launches';

// Launch Library 2 asked from this browser, when the Worker has no launches (Tom, 2026-12-11: it
// throttles Cloudflare's shared addresses, so the Worker's lookups were always refused, while a
// player's own address has its own 15 calls an hour): { launches } or null. At most once every
// LIBRARY_FRESH a browser, or when it said to ask again; its last answer kept meanwhile.
async function askLibrary() {

	let kept = null;
	try {

		kept = JSON.parse( localStorage.getItem( LIBRARY_KEPT ) );

	} catch {

		kept = null;

	}

	const at = Date.now();
	const { launches, ask } = libraryKept( kept, at );
	if ( ! ask ) return launches ? { launches } : null;
	const keep = value => {

		try {

			localStorage.setItem( LIBRARY_KEPT, JSON.stringify( value ) );

		} catch {}

	};
	try {

		const res = await fetch( LL2_LAUNCHES, { headers: { Accept: 'application/json' } } );
		if ( ! res.ok ) {

			const wait = libraryWait( await res.text().catch( () => '' ) );
			keep( { ...kept, until: at + ( wait === null ? LIBRARY_FRESH : ( wait + 5 ) * 1000 ) } );
			return launches ? { launches } : null;

		}

		const got = launchesOf( await res.json() );
		if ( got ) keep( { launches: got, at, until: at + LIBRARY_FRESH } );
		return got ? { launches: got } : launches ? { launches } : null;

	} catch {

		return launches ? { launches } : null;

	}

}

// camera; earth: the Earth's group (its frame); ellipsoid: the globe's; layer: the globe's element for
// the marks; covers: elements no mark shows under; onPick( place ): fly there and pin it; driver: the
// Driver (its shake); chips: { quake, storm, launch } elements, or null; challengeRunning(): a
// challenge's run is on (nothing's felt); onChase( storm ): the car has driven into a storm's eyewall,
// once a storm a visit (worker/drive/storm-chase.js pays for it).
export function createEvents( { camera, earth, ellipsoid, layer, covers = [], onPick, driver, chips = {}, challengeRunning = () => false, onChase = null } ) {

	let quakes = [];
	let storms = [];
	let launches = [];
	let launchAsking = false;
	let nextLaunchAsk = 0;
	let asking = false;
	let nextAsk = 0;
	let clock = 0;
	let looked = - Infinity;
	let near = { quake: null, storm: null, launch: null };
	// Quakes already shaken for, and when the feed was first heard (only quakes it shows later shake).
	const shaken = new Set();
	let shaking = 0;
	let shakeStrength = 0;
	// What's felt: the rumble and the storm round the car (looked for every LOOK s), the rumble's
	// level now, and how long the car's been in a storm's eyewall (chased: the storms already told of).
	let felt = { rumble: null, storm: null };
	let level = 0;
	let chasing = { id: null, seconds: 0 };
	const chased = new Set();
	const marks = new Map();
	let covered = [];
	let coveredAt = 0;

	async function ask() {

		asking = true;
		let answer = null;
		try {

			answer = TEST?.answer ? TEST.answer() : await fetch( '/api/events', { credentials: 'same-origin' } ).then( res => res.status === 200 ? res.json() : null );

		} catch {

			answer = null;

		}

		if ( answer ) {

			quakes = Array.isArray( answer.quakes ) ? answer.quakes : [];
			storms = Array.isArray( answer.storms ) ? answer.storms : [];
			looked = - Infinity;

		}

		asking = false;
		nextAsk = clock + ( answer ? ASK : AGAIN_EMPTY );

	}

	async function askLaunches() {

		launchAsking = true;
		let answer = null;
		try {

			answer = TEST?.launches ? { launches: TEST.launches } : await fetch( '/api/launches', { credentials: 'same-origin' } ).then( res => res.status === 200 ? res.json() : null );
			// None from the Worker: from Launch Library 2 itself (askLibrary).
			if ( ! TEST?.launches && ! Array.isArray( answer?.launches ) ) answer = await askLibrary();

		} catch {

			answer = null;

		}

		if ( Array.isArray( answer?.launches ) ) launches = answer.launches;
		launchAsking = false;
		nextLaunchAsk = clock + ( answer ? LAUNCH_ASK : AGAIN_EMPTY );

	}

	function mark( key, make ) {

		let element = marks.get( key );
		if ( ! element ) {

			element = make();
			element.key = key;
			marks.set( key, element );
			layer?.append( element );

		}

		return element;

	}

	function button( className, label, place ) {

		const element = document.createElement( 'button' );
		element.type = 'button';
		element.className = className;
		element.setAttribute( 'aria-label', label );
		element.title = label;
		element.addEventListener( 'click', () => onPick?.( place ) );
		return element;

	}

	const _pos = new Vector3();
	const _up = new Vector3();
	const _cam = new Vector3();
	const _to = new Vector3();
	const DEG = MathUtils.DEG2RAD;

	// Each mark over where it is (not round the back of the Earth, off the screen, or under the panel).
	function placeMarks( ms ) {

		const t = performance.now();
		if ( t - coveredAt > COVERS_MS ) {

			coveredAt = t;
			covered = covers.filter( Boolean ).map( element => element.getBoundingClientRect() ).filter( rect => rect.width > 0 && rect.height > 0 );

		}

		earth.updateWorldMatrix( true, false );
		camera.getWorldPosition( _cam );
		const width = window.innerWidth;
		const height = window.innerHeight;
		const wanted = new Set();
		// (A phone's globe is small: only magnitude 5 and up, one named.)
		const narrow = width < 760;
		const placed = [];
		let named = 0;
		const items = [
			...markedQuakes( quakes, ms, narrow ? 5 : 4.5 ).map( quake => ( { key: `q:${ quake[ 0 ] }`, lat: quake[ 1 ], lon: quake[ 2 ], quake } ) ),
			...storms.map( storm => ( { key: `s:${ storm[ 0 ] }`, lat: storm[ 3 ], lon: storm[ 4 ], storm } ) ),
			...markedLaunches( launches, ms ).map( launch => ( { key: `l:${ launch[ 0 ] }`, lat: launch[ 6 ], lon: launch[ 7 ], launch } ) ),
		];
		// (Two launches from one pad: only the soonest is marked.)
		const pads = new Set();
		for ( const item of items ) {

			ellipsoid.getCartographicToPosition( item.lat * DEG, item.lon * DEG, 0, _pos );
			ellipsoid.getCartographicToNormal( item.lat * DEG, item.lon * DEG, _up );
			_pos.applyMatrix4( earth.matrixWorld );
			_up.transformDirection( earth.matrixWorld );
			if ( _up.dot( _to.subVectors( _cam, _pos ) ) <= 0 ) continue;
			_pos.project( camera );
			if ( Math.abs( _pos.x ) > 1 || Math.abs( _pos.y ) > 1 || _pos.z > 1 ) continue;
			const x = ( _pos.x + 1 ) / 2 * width;
			const y = ( 1 - _pos.y ) / 2 * height;
			if ( covered.some( rect => x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom ) ) continue;
			// Where quakes crowd (an island arc's day), only the biggest of them is marked.
			if ( item.quake ) {

				if ( placed.some( ( [ px, py ] ) => Math.hypot( px - x, py - y ) < QUAKE_GAP ) ) continue;
				placed.push( [ x, y ] );

			}

			if ( item.launch ) {

				const pad = `${ item.lat },${ item.lon }`;
				if ( pads.has( pad ) ) continue;
				pads.add( pad );

			}

			wanted.add( item.key );
			const element = item.launch
				? mark( item.key, () => {

					const place = launchPlace( item.launch );
					const made = button( 'event-mark launch-mark', place.name, place );
					made.innerHTML = `<span class="icon" aria-hidden="true">🚀</span><span class="name"></span>`;
					return made;

				} )
				: item.quake
				? mark( item.key, () => {

					const place = quakePlace( item.quake );
					const made = button( 'event-mark quake-mark', place.name, place );
					made.style.setProperty( '--size', `${ quakeSize( item.quake[ 4 ] ) }px` );
					// Its magnitude and how long ago, beside it.
					made.innerHTML = '<span class="name"></span>';
					return made;

				} )
				: mark( item.key, () => {

					const place = stormPlace( item.storm );
					const made = button( 'event-mark storm-mark', place.name, place );
					made.innerHTML = `<span class="swirl" aria-hidden="true">🌀</span><span class="name"></span>`;
					made.querySelector( '.name' ).textContent = stormName( item.storm );
					return made;

				} );
			if ( item.launch ) {

				const label = launchLabel( item.launch, ms );
				const name = element.querySelector( '.name' );
				if ( name.textContent !== label ) name.textContent = label;
				element.classList.toggle( 'soon', item.launch[ 2 ] - ms < 3600e3 );

			}

			if ( item.quake ) {

				const label = `M${ item.quake[ 4 ].toFixed( 1 ) } · ${ ago( item.quake[ 5 ], ms ) }`;
				const name = element.querySelector( '.name' );
				if ( name && name.textContent !== label ) name.textContent = label;
				// Named beside it: the biggest few in view; the rest on a hover or a focus.
				element.classList.toggle( 'named', named < ( narrow ? QUAKES_NAMED.narrow : QUAKES_NAMED.wide ) );
				named ++;
				element.classList.toggle( 'pulse', ms - item.quake[ 5 ] < QUAKE_PULSE );

			}

			if ( item.quake ) element.style.setProperty( '--fresh', ( 1 - Math.min( 1, ( ms - item.quake[ 5 ] ) / ( 24 * 3600e3 ) ) * 0.7 ).toFixed( 2 ) );
			element.style.transform = `translate( ${ x.toFixed( 1 ) }px, ${ y.toFixed( 1 ) }px )`;
			element.hidden = false;

		}

		for ( const [ key, element ] of marks ) {

			if ( wanted.has( key ) ) continue;
			// (Kept while it's in the feed, only hidden; gone with it.)
			const inFeed = key.startsWith( 'q:' ) ? quakes.some( q => `q:${ q[ 0 ] }` === key ) : key.startsWith( 's:' ) ? storms.some( s => `s:${ s[ 0 ] }` === key ) : markedLaunches( launches, ms ).some( l => `l:${ l[ 0 ] }` === key );
			if ( inFeed ) element.hidden = true;
			else {

				element.remove();
				marks.delete( key );

			}

		}

	}

	function hideMarks() {

		for ( const element of marks.values() ) element.hidden = true;

	}

	// Nothing felt (off the Earth, or not driving).
	function still() {

		felt = { rumble: null, storm: null };
		level = 0;
		chasing = { id: null, seconds: 0 };
		if ( driver ) {

			driver.quakeWobble = null;
			driver.rumble = 0;

		}

	}

	function setChip( element, words ) {

		if ( ! element ) return;
		if ( element.textContent !== words ) element.textContent = words;
		element.hidden = ! words;

	}

	return {

		// Every frame. dt (s); onEarth: on the Earth (the globe or driving); globe: whether the globe
		// shows (its marks); car: { lat, lon } while driving on the Earth, else null.
		update( dt, { onEarth, globe, car } ) {

			clock += dt;
			if ( ! onEarth ) {

				hideMarks();
				setChip( chips.quake, '' );
				setChip( chips.storm, '' );
				setChip( chips.launch, '' );
				still();
				return;

			}

			if ( ! asking && clock >= nextAsk ) ask();
			if ( ! launchAsking && clock >= nextLaunchAsk ) askLaunches();
			const ms = now();
			if ( globe && layer ) placeMarks( ms );
			else hideMarks();

			if ( ! car ) {

				setChip( chips.quake, '' );
				setChip( chips.storm, '' );
				setChip( chips.launch, '' );
				still();
				return;

			}

			const calm = challengeRunning() || !! TEST?.challenge;
			if ( clock - looked >= LOOK ) {

				looked = clock;
				near = { quake: quakeNear( quakes, car.lat, car.lon, ms ), storm: stormNear( storms, car.lat, car.lon ), launch: launchNear( launches, car.lat, car.lon, ms ) };
				felt = calm ? { rumble: null, storm: null } : { rumble: rumbleOf( quakes, car.lat, car.lon, ms ), storm: stormHere( storms, car.lat, car.lon ) };
				// A fresh quake felt here: shake, once for it.
				for ( const quake of quakes ) {

					if ( shaken.has( quake[ 0 ] ) || ms - quake[ 5 ] > SHAKE_FRESH * 1000 ) continue;
					const strength = shakeOf( quake[ 4 ], along( car.lat, car.lon, quake[ 1 ], quake[ 2 ] ).km, ( ms - quake[ 5 ] ) / 1000 );
					shaken.add( quake[ 0 ] );
					if ( strength > shakeStrength * ( shaking / SHAKE_TIME ) ) {

						shakeStrength = strength;
						shaking = SHAKE_TIME * ( 0.5 + 0.5 * strength );

					}

				}

			}

			setChip( chips.quake, quakeWords( near.quake, ms ) );
			setChip( chips.storm, stormWords( near.storm ) );
			// (Counting down: worked out each frame.)
			setChip( chips.launch, launchWords( near.launch && launchNear( launches, car.lat, car.lon, ms ), ms ) );
			if ( shaking > 0 ) {

				shaking = Math.max( 0, shaking - dt );
				if ( driver?.motion !== false && ! calm ) driver.shake = Math.max( driver.shake ?? 0, 0.25 * shakeStrength * Math.min( 1, shaking / 2 ) );

			}

			// The ground rumbling: the camera trembling (with Camera effects) and the car rocking.
			level = calm || ! felt.rumble ? 0 : felt.rumble.strength * tremorAt( clock );
			if ( driver ) {

				if ( level > 0 && driver.motion !== false ) driver.shake = Math.max( driver.shake ?? 0, RUMBLE_SHAKE * level );
				driver.quakeWobble = level > 0 ? wobbleAt( level, clock ) : null;
				// (Heard, too: engine-sound.js.)
				driver.rumble = level;

			}

			// Storm chaser: STORM_CHASE_SECONDS of driving (not stood still) in a storm's eyewall.
			const storm = felt.storm;
			if ( ! calm && storm && storm.km <= STORM_CHASE && ! chased.has( storm.storm[ 0 ] ) && Math.abs( driver?.speed ?? 0 ) > 2 ) {

				chasing = chasing.id === storm.storm[ 0 ] ? { id: chasing.id, seconds: chasing.seconds + dt } : { id: storm.storm[ 0 ], seconds: dt };
				if ( chasing.seconds >= STORM_CHASE_SECONDS ) {

					chased.add( chasing.id );
					onChase?.( storm.storm );

				}

			} else if ( ! storm || storm.km > STORM_CHASE ) chasing = { id: null, seconds: 0 };

		},

		// What's felt round the car now: { rumble: { quake, strength, km } | null, storm: stormHere's |
		// null, level (the rumble now, 0..1) }; nothing in a challenge's run or off the Earth.
		get felt() {

			return { ...felt, level };

		},
		// For tests: how long the car's been in a storm's eyewall, and the storms chased this visit.
		get chasing() {

			return { ...chasing, chased: [ ...chased ] };

		},

		// For tests: what's known and near, and the marks shown.
		get quakes() {

			return quakes;

		},
		get storms() {

			return storms;

		},
		get launches() {

			return launches;

		},
		get near() {

			return near;

		},
		get shaking() {

			return shaking;

		},
		get marks() {

			return [ ...marks.values() ].filter( element => ! element.hidden ).map( element => element.key );

		},

	};

}
