import { MathUtils, Vector3 } from 'three';
import { now } from './daylight.js';
import { SHAKE_FRESH, markedQuakes, quakeNear, quakePlace, quakeSize, quakeWords, shakeOf, stormName, stormNear, stormPlace, stormWords } from './events-rules.js';
import { along } from './sky-rules.js';

// What's happening on the Earth now (docs/world-drive.md, "Earthquakes, storms and wildfires"), for
// everyone: the past day's earthquakes and the tropical storms now, from the Worker's GET /api/events
// (earth-events.js: the USGS's and the National Hurricane Center's).
// - On the globe, each quake of magnitude 4 and up is a ring pulsing where it struck (bigger for a
//   bigger one, brighter for a fresher one), and each storm a turning 🌀 with its name; a tap flies
//   there and pins it, named ("M5.2 earthquake, 8 km NNW of Minto, Alaska"), to drive to.
// - Driving, a chip tells of the quake worth telling about round the car (how big, how far and which
//   way, how long ago), another of a storm within 1,000 km. And a quake that strikes while you're
//   driving near enough to feel it (it shows in the feed within minutes) shakes the camera, once.

// Asked again this often (s) on the Earth; after nothing came back, AGAIN_EMPTY.
const ASK = 5 * 60;
const AGAIN_EMPTY = 10 * 60;
// How often (s) the car's near quakes and storms are looked for.
const LOOK = 2;
// How long (s) a quake's shake lasts at most.
const SHAKE_TIME = 6;
const COVERS_MS = 500;
const TEST = import.meta.env?.DEV ? window.worldDriveEventsTest ?? null : null;

// camera; earth: the Earth's group (its frame); ellipsoid: the globe's; layer: the globe's element for
// the marks; covers: elements no mark shows under; onPick( place ): fly there and pin it; driver: the
// Driver (its shake); chips: { quake, storm } elements, or null.
export function createEvents( { camera, earth, ellipsoid, layer, covers = [], onPick, driver, chips = {} } ) {

	let quakes = [];
	let storms = [];
	let asking = false;
	let nextAsk = 0;
	let clock = 0;
	let looked = - Infinity;
	let near = { quake: null, storm: null };
	// Quakes already shaken for, and when the feed was first heard (only quakes it shows later shake).
	const shaken = new Set();
	let shaking = 0;
	let shakeStrength = 0;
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
		const items = [
			...markedQuakes( quakes, ms ).map( quake => ( { key: `q:${ quake[ 0 ] }`, lat: quake[ 1 ], lon: quake[ 2 ], quake } ) ),
			...storms.map( storm => ( { key: `s:${ storm[ 0 ] }`, lat: storm[ 3 ], lon: storm[ 4 ], storm } ) ),
		];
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
			wanted.add( item.key );
			const element = item.quake
				? mark( item.key, () => {

					const place = quakePlace( item.quake );
					const made = button( 'event-mark quake-mark', place.name, place );
					made.style.setProperty( '--size', `${ quakeSize( item.quake[ 4 ] ) }px` );
					return made;

				} )
				: mark( item.key, () => {

					const place = stormPlace( item.storm );
					const made = button( 'event-mark storm-mark', place.name, place );
					made.innerHTML = `<span class="swirl" aria-hidden="true">🌀</span><span class="name"></span>`;
					made.querySelector( '.name' ).textContent = stormName( item.storm );
					return made;

				} );
			if ( item.quake ) element.style.setProperty( '--fresh', ( 1 - Math.min( 1, ( ms - item.quake[ 5 ] ) / ( 24 * 3600e3 ) ) * 0.7 ).toFixed( 2 ) );
			element.style.transform = `translate( ${ x.toFixed( 1 ) }px, ${ y.toFixed( 1 ) }px )`;
			element.hidden = false;

		}

		for ( const [ key, element ] of marks ) {

			if ( wanted.has( key ) ) continue;
			// (Kept while it's in the feed, only hidden; gone with it.)
			const inFeed = key.startsWith( 'q:' ) ? quakes.some( q => `q:${ q[ 0 ] }` === key ) : storms.some( s => `s:${ s[ 0 ] }` === key );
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
				return;

			}

			if ( ! asking && clock >= nextAsk ) ask();
			const ms = now();
			if ( globe && layer ) placeMarks( ms );
			else hideMarks();

			if ( ! car ) {

				setChip( chips.quake, '' );
				setChip( chips.storm, '' );
				return;

			}

			if ( clock - looked >= LOOK ) {

				looked = clock;
				near = { quake: quakeNear( quakes, car.lat, car.lon, ms ), storm: stormNear( storms, car.lat, car.lon ) };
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
			if ( shaking > 0 ) {

				shaking = Math.max( 0, shaking - dt );
				if ( driver?.motion !== false ) driver.shake = Math.max( driver.shake ?? 0, 0.25 * shakeStrength * Math.min( 1, shaking / 2 ) );

			}

		},

		// For tests: what's known and near, and the marks shown.
		get quakes() {

			return quakes;

		},
		get storms() {

			return storms;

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
