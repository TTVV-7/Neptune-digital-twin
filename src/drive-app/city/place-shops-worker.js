// Finds a built place's shops (place-shops.js) off the page's own thread: asked { lat, lon, ... },
// answers { shops, fuel, trades } or { error }.
import { findShops } from './place-shops.js';

self.onmessage = async ( { data } ) => {

	try {

		const shops = await findShops( data );
		self.postMessage( { shops, fuel: shops?.fuel, trades: shops?.trades } );

	} catch ( err ) {

		self.postMessage( { error: String( err?.message ?? err ) } );

	}

};
