import { MathUtils } from 'three';
import { nearestIn, readCoarse, readTile, rising, tideAt, tideWords, tileOf, turnsAfter } from './tide-rules.js';

// Real tides on the Earth (docs/world-drive.md, "Real tides and sea ice"), for everyone: the sea's
// height over its mean where the vehicle is, now, from DGFI-TUM's EOT20 tide model (tide-rules.js),
// computed on the page from the model's constituents there (drive/public/tides: a 5° tile of its
// 1/8° grid by the coasts, fetched the first time it's wanted, else its 1° grid everywhere at sea).
// No feed and no Worker: a tide is the Moon's and the Sun's, known years ahead. main.js lifts sea.js's
// water by it (sea.setTide): on the open sea, and over Google's own water by a coast (watchSurf), so
// that a high tide comes up a beach and a low one goes out (as far as Google's water lets it: under
// its flat water there's no sea bed to see). The chip says how high it is, which way it's going and
// when it next turns.

const ROOT = '/tides/';
// The tide's looked at again this often (s); its turns once a FAR m move or this many minutes.
const EVERY = 1;
const TURNS_EVERY = 10 * 60;
// A move this far (degrees) looks for the place's constituents again.
const FAR = 0.05;
// A tide smaller than this (m, its range over the day) isn't worth a chip (the Mediterranean's, a lake).
const SMALL = 0.15;

// clock( ms ): the time as the player's clock has it ("3:12 PM").
const CLOCK = new Intl.DateTimeFormat( undefined, { hour: 'numeric', minute: '2-digit' } );
const clock = ms => CLOCK.format( new Date( ms ) );

export function createTides( { chip = null, fetch: get = ( ...args ) => fetch( ...args ) } = {} ) {

	let index = null;
	let indexing = null;
	let coarse = null;
	let coarsing = null;
	const tiles = new Map();
	// Where the constituents were looked for, and what was found: { lat, lon, point } (point null: no sea).
	let here = null;
	let looking = false;
	let height = 0;
	let up = false;
	let turns = [];
	let turnsAt = - Infinity;
	let range = 0;
	let wait = 0;

	const bytes = url => get( url ).then( res => res.ok ? res.arrayBuffer() : Promise.reject( new Error( `${ res.status }` ) ) );

	function loadIndex() {

		indexing ??= get( `${ ROOT }index.json` ).then( res => res.ok ? res.json() : null ).then( got => {

			index = got && Array.isArray( got.tiles ) ? { ...got, has: new Set( got.tiles ) } : { has: new Set() };

		} ).catch( () => {

			indexing = null;

		} );
		return indexing;

	}

	function loadCoarse() {

		coarsing ??= bytes( `${ ROOT }coarse.bin` ).then( buffer => {

			coarse = readCoarse( buffer );

		} ).catch( () => {

			coarsing = null;

		} );
		return coarsing;

	}

	async function tile( name ) {

		if ( ! tiles.has( name ) ) {

			tiles.set( name, bytes( `${ ROOT }${ name }.bin` ).then( buffer => readTile( name, buffer ) ).catch( () => {

				tiles.delete( name );
				return null;

			} ) );

		}

		return tiles.get( name );

	}

	// The constituents at ( lat, lon ): the nearest point of the fine grid by a coast, else the coarse.
	async function pointAt( lat, lon ) {

		await loadIndex();
		const name = tileOf( lat, lon );
		if ( index?.has.has( name ) ) {

			const point = nearestIn( await tile( name ), lat, lon );
			if ( point ) return point;

		}

		await loadCoarse();
		return coarse?.point( lat, lon ) ?? null;

	}

	function look( lat, lon ) {

		if ( looking ) return;
		looking = true;
		pointAt( lat, lon ).then( point => {

			here = { lat, lon, point };
			turnsAt = - Infinity;

		} ).catch( () => {} ).finally( () => {

			looking = false;

		} );

	}

	return {

		// Each frame on the Earth: where the vehicle is ({ lat, lon } degrees, or null off the Earth or
		// on the globe), now (ms), and whether the chip may show (driving, the HUD up).
		update( dt, { place, now = Date.now(), show = true } ) {

			if ( ! place ) {

				if ( chip && ! chip.hidden ) chip.hidden = true;
				return;

			}

			if ( ! here || Math.abs( here.lat - place.lat ) > FAR || Math.abs( here.lon - place.lon ) > FAR ) look( place.lat, place.lon );
			if ( ( wait -= dt ) > 0 ) return;
			wait = EVERY;
			const point = here?.point;
			if ( ! point ) {

				height = 0;
				range = 0;
				if ( chip && ! chip.hidden ) chip.hidden = true;
				return;

			}

			height = tideAt( point, now );
			up = rising( point, now );
			if ( now - turnsAt > TURNS_EVERY * 1000 || ( turns[ 0 ] && turns[ 0 ].at < now ) ) {

				turns = turnsAfter( point, now );
				turnsAt = now;
				const heights = turns.map( t => t.height );
				range = heights.length ? Math.max( ...heights, height ) - Math.min( ...heights, height ) : 0;

			}

			if ( chip ) {

				const words = show && range >= SMALL ? tideWords( height, up, turns[ 0 ], clock ) : '';
				if ( chip.textContent !== words ) chip.textContent = words;
				chip.hidden = ! words;

			}

		},

		// The tide where the vehicle is now (m over the sea's mean; 0 without one).
		get height() {

			return here?.point ? height : 0;

		},

		// Whether there's a tide worth seeing where the vehicle is (its range over the next day).
		get felt() {

			return !! here?.point && range >= SMALL;

		},

		// The next high and low waters (turnsAfter's), for tests and the pause menu.
		get turns() {

			return turns;

		},

		// The tide at ( lat, lon ) at `ms` (m), for tests: a promise.
		async at( lat, lon, ms ) {

			const point = await pointAt( lat, lon );
			return point ? tideAt( point, ms ) : null;

		},

		// A tide eased towards `target` (m) over `dt` s, for sea.js's water: never more than 0.5 m/s,
		// so a drop-in mid-tide or a jump in the shown height doesn't jolt the water.
		ease( current, target, dt ) {

			return current + MathUtils.clamp( target - current, - 0.5 * dt, 0.5 * dt );

		},

	};

}
