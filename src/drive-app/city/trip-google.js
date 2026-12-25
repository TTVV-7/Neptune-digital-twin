// Google's own place search for City Drive's directions: the Places UI Kit (gmp-place-search), drawn
// and credited by Google. It's the one way Google Maps Platform's terms let Google's places be used
// with a map that isn't Google's (Service Specific Terms 16.1); the Places and Geocoding APIs'
// answers may not be. Only where the chosen place is (lat, lon) is read from it: nothing of what it
// shows is copied out, kept or restyled.
//
// Uses the Worker's Maps key (or GOOGLE_PLACES_UI_KEY, a second one, if set), which Google Cloud must
// allow the Maps JavaScript API and Places UI Kit. Without that, or if Google won't answer, find()
// gives false and the directions use OpenStreetMap as before.

const SLOW = 8000;
// How far round where you are Google looks first (m).
const NEAR = 50000;

let library = null;

async function load( visit ) {

	// (The Worker hands the key to a visit that passed its robot check, you.js's. One turned away
	// throws, so the next search asks again, with a visit by then perhaps.)
	const res = await fetch( '/api/places-key', { method: 'POST', headers: { Accept: 'application/json', 'Content-Type': 'application/json' }, body: JSON.stringify( { visit: visit ?? '' } ) } );
	if ( ! res.ok ) throw new Error( `no key (${ res.status })` );
	const { key } = await res.json();
	if ( ! key ) return null;
	await new Promise( ( done, fail ) => {

		window.cityPlacesReady = done;
		// (A key Google turns down: said on the window, not by the script failing.)
		window.gm_authFailure = () => { library = Promise.resolve( null ); };
		const script = document.createElement( 'script' );
		script.src = `https://maps.googleapis.com/maps/api/js?${ new URLSearchParams( { key, v: 'weekly', loading: 'async', callback: 'cityPlacesReady' } ) }`;
		script.onerror = () => { script.remove(); fail( new Error( 'Google Maps didn\'t load' ) ); };
		document.head.append( script );
		setTimeout( () => fail( new Error( 'Google Maps took too long' ) ), SLOW );

	} );
	return window.google.maps.importLibrary( 'places' );

}

/**
 * @param holder where the results go; text what was typed; near { lat, lon }; visit the visit's token
 * @param pick ( lat, lon ) => void, one of them chosen
 * @param current () => false once a later search has taken its place
 * @returns whether Google showed anything (false: ask elsewhere)
 */
export async function find( { holder, text, near, pick, current, visit } ) {

	try {

		library ??= load( visit );
		const places = await library;
		if ( ! places ) return false;
		if ( ! current() ) return true;
		const { PlaceSearchElement, PlaceTextSearchRequestElement, PlaceContentConfigElement, PlaceAddressElement } = places;
		const list = new PlaceSearchElement( { selectable: true, truncationPreferred: true } );
		const config = new PlaceContentConfigElement();
		config.append( new PlaceAddressElement() );
		list.append( new PlaceTextSearchRequestElement( { textQuery: text, maxResultCount: 5, locationBias: { center: { lat: near.lat, lng: near.lon }, radius: NEAR } } ), config );
		list.addEventListener( 'gmp-select', ( { place } ) => {

			const at = place?.location;
			if ( at ) pick( at.lat(), at.lng() );

		} );
		return await new Promise( done => {

			const end = shown => { clearTimeout( late ); if ( ! shown ) list.remove(); done( shown ); };
			const late = setTimeout( () => end( false ), SLOW );
			list.addEventListener( 'gmp-load', () => end( !! list.places?.length ) );
			list.addEventListener( 'gmp-error', () => end( false ) );
			// (It has to be on the page to search.)
			holder.replaceChildren( list );

		} );

	} catch ( err ) {

		console.info( 'City Drive: no Google search', err?.message ?? err );
		library = null;
		return false;

	}

}
