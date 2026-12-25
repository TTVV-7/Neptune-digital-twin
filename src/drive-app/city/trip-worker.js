// The way by road (trip-find.js), found off the page's own thread: asked { id, from, to }, answers
// { id, found } or { id, error }.
import { findTrip } from './trip-find.js';

self.onmessage = async ( { data: { id, from, to } } ) => {

	try {

		self.postMessage( { id, found: await findTrip( { from, to } ) } );

	} catch ( err ) {

		self.postMessage( { id, error: String( err?.message ?? err ) } );

	}

};
