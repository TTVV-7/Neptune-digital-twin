// Whether this page is open in World Drive's own app (android/, docs/android-app.md) rather than in a
// browser. The app is the same site in a full-screen Chrome, so everything's the same but two things:
// nothing is sold in it (Google Play takes only its own billing for what's bought in an app, so the
// pass's prices and Buy are left out; one bought on the website works once signed in), and there are
// no ads. Its visits are counted as the app's too (stats.js).
//
// The app opens the site with ?app=android on every address. That's kept for the tab here and taken
// out of the address, so a link shared from the app is the same as one from the website.
export const APPS = [ 'android' ];
const KEPT = 'world-drive.app';

// page: the browser's own things (the tests' stand-ins).
export function findApp( { location, history, tab } ) {

	let said = null;
	try {

		const url = new URL( location.href );
		said = url.searchParams.get( 'app' );
		if ( APPS.includes( said ) ) {

			tab?.setItem( KEPT, said );
			url.searchParams.delete( 'app' );
			history?.replaceState( history.state, '', url.pathname + url.search + url.hash );

		}

	} catch {

		// (No storage, or no address to change: what the address says is still known for this page.)

	}

	if ( APPS.includes( said ) ) return said;
	try {

		const kept = tab?.getItem( KEPT );
		return APPS.includes( kept ) ? kept : null;

	} catch {

		return null;

	}

}

// 'android', or null in a browser. Found once, as the page's code loads. (The Worker and the tests
// have no page: null.)
let tab = null;
try {

	tab = globalThis.sessionStorage ?? null;

} catch {

	// (Storage blocked.)

}

export const APP = globalThis.document && globalThis.location ? findApp( { location: globalThis.location, history: globalThis.history, tab } ) : null;
