// The page's end of place-worker.js: asks it for cities and the squares beside them. One worker, kept from the
// first place to the squares round it (it's quicker the second time), and another to halve the first one's wait. Any ask can fail (a browser without
// module workers, one out of memory): the one asking then builds on the page, as before there was a worker.
import { GROUND } from './ground-materials.js';
import { joined } from './square-shapes.js';

const TOUCH = navigator.maxTouchPoints;
// Whether a first place's shaped by two workers at once, its ground and streets in one and its buildings in
// the other (not on a phone, which hasn't the memory, nor a computer with few cores).
const TWO = ! TOUCH && ( navigator.hardwareConcurrency ?? 4 ) >= 4;

// How long a worker's files may take to come (ms).
const COMING = 25000;

let dead = ! GROUND, id = 0;

function maker() {

	let worker = null, coming = 0;
	const asked = new Map();

	const own = {
		get busy() { return asked.size > 0; },
		start() {

			if ( ! worker && ! dead ) try {

				worker = new Worker( new URL( './place-worker.js', import.meta.url ), { type: 'module' } );
				const none = why => {

					console.warn( 'City Drive: building on the page', why ?? '' );
					dead = true;
					own.stop();

				};
				// (Its files may never come, or be gone: a new version out since the page was opened.)
				coming = setTimeout( () => none( 'the worker never came' ), COMING );
				worker.onmessage = ( { data } ) => {

					if ( data.up !== undefined ) { clearTimeout( coming ); if ( ! data.up ) none( data.error ); return; }
					const waiting = asked.get( data.id );
					if ( ! waiting ) return;
					if ( data.progress ) { waiting.heard.progress?.( ...data.progress ); return; }
					if ( data.city && ! data.made ) { waiting.heard.city?.( data ); return; }
					asked.delete( data.id );
					if ( data.error ) waiting.reject( new Error( data.error ) ); else waiting.resolve( data );

				};
				worker.onerror = event => none( event.message );
				worker.postMessage( { page: { touch: TOUCH, noLand: /[?&]land=0/.test( globalThis.location?.search ?? '' ) } } );

			} catch { dead = true; worker = null; }

		},
		// Lets go of the worker, and all it holds. (The next ask starts another.)
		stop() {

			clearTimeout( coming );
			worker?.terminate();
			worker = null;
			const waiting = [ ...asked.values() ];
			asked.clear();
			// (noWorker: there's none to be had, so build on the page.)
			for ( const { reject } of waiting ) reject( Object.assign( new Error( 'stopped' ), { noWorker: dead } ) );

		},
		ask: ( message, heard = {} ) => new Promise( ( resolve, reject ) => {

			own.start();
			if ( dead ) { reject( Object.assign( new Error( 'no worker' ), { noWorker: true } ) ); return; }
			asked.set( ++ id, { resolve, reject, heard } );
			worker.postMessage( { id, ...message } );

		} ),
	};
	return own;

}

const main = maker(), helper = maker();

export function stopMaking() {

	main.stop();
	helper.stop();

}

// The worker and its code fetched before there's anything to ask it, so they aren't waited for in the crowd
// of everything else the page fetches.
export const warmUp = () => main.start();

// (What's still being made beside the last place isn't wanted any more.)
const afresh = () => { if ( main.busy || helper.busy ) stopMaking(); };

// A city's buildings, by the second worker (by the first, if that one fails), which is let go of after.
const wallsOf = shape => helper.ask( { shape: { ...shape, only: 'walls' } } ).finally( () => helper.stop() ).catch( err => { if ( err.noWorker ) throw err; return main.ask( { shape: { ...shape, only: 'walls' } } ); } );

// On a phone, one thing at a time, and each by a worker of its own: the map read, the ground and streets shaped, then
// the buildings. A worker let go gives back all it took at once, where one kept on held the leavings of all three
// (over 500 MB, for a city of 100), and a phone's browser closed the page before the place was open.
let turn = 0;
async function halfByHalf( shape ) {

	const mine = ++ turn, halves = [];
	for ( const only of [ 'ground', 'walls' ] ) {

		halves.push( await main.ask( { shape: { ...shape, only } } ) );
		// (Another place asked for meanwhile: the worker's that one's.)
		if ( mine !== turn ) throw new Error( 'stopped' );
		main.stop();

	}

	return joined( ...halves );

}

/**
 * A place, its map and its shapes: { map, shapes }, promises of place.js's answer and of what raiseSquare takes.
 * @param place { lat, lon, name }; lookFor( city ) => its look (looks.js)
 */
export function makePlace( place, progress, lookFor ) {

	afresh();
	let hear, refuse;
	const map = new Promise( ( resolve, reject ) => { hear = resolve; refuse = reject; } );
	if ( TOUCH ) {

		const mine = ++ turn;
		main.ask( { open: { ...place, only: 'map' } }, { progress, city( made ) { if ( mine === turn ) main.stop(); hear( made ); } } ).catch( refuse );
		const shapes = map.then( ( { city } ) => { if ( mine !== turn ) throw new Error( 'stopped' ); return halfByHalf( { city, look: lookFor( city ) } ); } );
		shapes.catch( () => {} );
		return { map, shapes };

	}

	const first = main.ask( { open: { ...place, only: TWO ? 'ground' : null } }, { progress, city: hear } );
	first.catch( refuse );
	const shapes = TWO ? Promise.all( [ first, map.then( ( { city } ) => wallsOf( { city, look: lookFor( city ) } ) ) ] ).then( halves => joined( ...halves ) ) : first.then( ( { made } ) => made );
	// (Where the map fails too, that's the one heard of.)
	shapes.catch( () => {} );
	return { map, shapes };

}

/**
 * The shapes alone, of a city whose map there is already.
 * @param shape { city, look, exclude, extras }: as buildCity takes them
 */
export async function shapeCity( shape ) {

	afresh();
	if ( TOUCH ) return halfByHalf( shape );
	if ( ! TWO ) return ( await main.ask( { shape } ) ).made;
	return joined( ...await Promise.all( [ main.ask( { shape: { ...shape, only: 'ground' } } ), wallsOf( shape ) ] ) );

}

// The plain blocks of a square far off (skyline.js): { blocks, bytes }.
export const askBlocks = blocks => main.ask( { blocks } );

// How many squares beside the first may be made at once.
export const BESIDE = TWO ? 2 : 1;
// A square beside the first: { city, made }, by whichever worker's free.
export const makeBeside = ( beside, core ) => ( TWO && main.busy && ! helper.busy ? helper : main ).ask( { beside, core } );
