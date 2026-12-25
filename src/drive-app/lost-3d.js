// The browser taking the page's 3D graphics away (webglcontextlost): Safari on an iPhone does it when
// memory runs short, most often to a page left behind another tab or app. What to do of it, apart
// from the page so it can be tested.

const STORAGE = 'world-drive.lost-3d';
// Lost this soon (ms) after the page was back in sight, it went while it was away (Safari says so
// only once it's back).
export const JUST_BACK = 3000;
// Not started again by itself more than once in this long (ms): lost straight away again, it's for
// the notice to say what helps.
const AGAIN = 120000;

// Whether to start the page again by itself, rather than put up a notice: it was lost while nobody
// was looking. hidden: out of sight now; back: when it was last back in sight, now: both ms.
export function startsAgain( { hidden, back = - Infinity, now = Date.now(), store = globalThis.sessionStorage } ) {

	if ( ! hidden && now - back > JUST_BACK ) return false;
	try {

		if ( now - Number( store.getItem( STORAGE ) ?? - Infinity ) < AGAIN ) return false;
		store.setItem( STORAGE, String( now ) );
		return true;

	} catch {

		// (Nowhere to keep count: it might go round and round.)
		return false;

	}

}

// The page's address with where the drive was in it (places.js's linkedPlace: the globe opens with
// that spot pinned, one tap from driving on), or as it is with nothing being driven. at: { lat, lon,
// heading, world, name, region } or null; degrees.
export function addressAt( href, at ) {

	const url = new URL( href );
	if ( ! at || ! Number.isFinite( at.lat ) || ! Number.isFinite( at.lon ) ) return url.href;
	for ( const name of [ 'spot', 'at', 'name', 'region', 'heading', 'world', 'play' ] ) url.searchParams.delete( name );
	url.searchParams.set( 'at', `${ at.lat.toFixed( 5 ) },${ at.lon.toFixed( 5 ) }` );
	if ( Number.isFinite( at.heading ) ) url.searchParams.set( 'heading', String( Math.round( ( at.heading % 360 + 360 ) % 360 ) ) );
	if ( at.world && at.world !== 'earth' ) url.searchParams.set( 'world', at.world );
	if ( at.name && at.name !== 'Dropped pin' ) url.searchParams.set( 'name', at.name );
	if ( at.region ) url.searchParams.set( 'region', at.region );
	return url.href;

}
