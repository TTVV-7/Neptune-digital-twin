// Finds a built place's shops (place-shops.js) off the page's own thread: asked { lat, lon, ... },
// answers { shops } or { error }.
import { findShops } from './place-shops.js';

self.onmessage = async ( { data } ) => {

	try {

		self.postMessage( { shops: await findShops( data ) } );

	} catch ( err ) {

		self.postMessage( { error: String( err?.message ?? err ) } );

	}

};
