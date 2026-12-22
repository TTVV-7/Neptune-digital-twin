// The page's end of place-worker.js: asks it for places and the squares beside them. One worker, kept from the
// first place to the squares round it (it's quicker the second time). Any ask can fail (a browser without
// module workers, one out of memory): the one asking then builds on the page, as before there was a worker.
import { GROUND } from './ground-materials.js';

const TOUCH = navigator.maxTouchPoints;

let worker = null, dead = ! GROUND, id = 0;
const asked = new Map();

function ask( message, heard = {} ) {

	return new Promise( ( resolve, reject ) => {

		if ( ! worker && ! dead ) try {

			worker = new Worker( new URL( './place-worker.js', import.meta.url ), { type: 'module' } );
			worker.onmessage = ( { data } ) => {

				const waiting = asked.get( data.id );
				if ( ! waiting ) return;
				if ( data.progress ) { waiting.heard.progress?.( ...data.progress ); return; }
				if ( data.city && ! data.made ) { waiting.heard.city?.( data ); return; }
				asked.delete( data.id );
				if ( data.error ) waiting.reject( new Error( data.error ) ); else waiting.resolve( data );

			};
			worker.onerror = event => {

				console.warn( 'City Drive: building on the page', event.message ?? '' );
				dead = true;
				stopMaking();

			};
			worker.postMessage( { page: { touch: TOUCH } } );

		} catch { dead = true; worker = null; }

		if ( dead ) { reject( Object.assign( new Error( 'no worker' ), { noWorker: true } ) ); return; }
		asked.set( ++ id, { resolve, reject, heard } );
		worker.postMessage( { id, ...message } );

	} );

}

// Lets go of the worker, and all it holds. (The next ask starts another.)
export function stopMaking() {

	worker?.terminate();
	worker = null;
	const waiting = [ ...asked.values() ];
	asked.clear();
	// (noWorker: there's none to be had, so build on the page.)
	for ( const { reject } of waiting ) reject( Object.assign( new Error( 'stopped' ), { noWorker: dead } ) );

}

/**
 * A place, its map and its shapes: { map, shapes }, promises of place.js's answer and of what raiseSquare takes.
 * @param place { lat, lon, name }
 */
export function makePlace( place, progress ) {

	// (A square still being made beside the last place isn't wanted any more.)
	if ( asked.size ) stopMaking();
	let hear, refuse;
	const map = new Promise( ( resolve, reject ) => { hear = resolve; refuse = reject; } );
	const shapes = ask( { open: place }, { progress, city: hear } ).then( ( { made } ) => made );
	shapes.catch( refuse );
	return { map, shapes };

}

// The shapes alone, of a place whose map there is already.
export function shapePlace( city, { lat, lon } ) {

	if ( asked.size ) stopMaking();
	return ask( { shape: { city, lat, lon } } ).then( ( { made } ) => made );

}

// A square beside the first: { city, made }.
export const makeBeside = ( beside, core ) => ask( { beside, core } );
