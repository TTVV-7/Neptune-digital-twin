import { SITE } from './config.js';
import { BUILD_APP } from './product.js';
import { mapAt } from './vancouver/frame.js';

// Which map World Drive Build opens on. Everywhere it's our own model of the city (src/city-map/,
// docs/city-map.md), made from the open maps, which costs nothing to open. Google's 3D tiles are there to
// turn on beside the site's name, in its place: they take one of the month's 3D map views, so
// they're never what a page opens on by itself. Surrey (and Vancouver, on trial) has a map made
// from the city's lidar too (src/vancouver/, docs/surrey.md).
//
// ?map=city, ?map=own (the lidar one) or ?map=google in the address says it, for that page alone; a
// browser that chose the lidar one keeps it. Changing it opens the page again, looking from the same place.

const KEY = 'world-drive-build.map';
const POSE_KEY = 'world-drive-build.map-pose';
const TOP = 80; // degrees: past it the open map's tiles are too stretched to build from

const asked = BUILD_APP ? new URL( window.location.href ).searchParams.get( 'map' ) : null;

// Which of our lidar maps has this page's site (vancouver/frame.js's MAPS), or null. One on trial is there
// only for a page whose address asks for it.
export const OWN_MAP = BUILD_APP ? offered( mapAt( SITE ) ) : null;
// Whether there's a city to be made here.
export const CITY_COVERS = BUILD_APP && ! SITE.blank && Math.abs( SITE.lat ) < TOP;
// 'city', 'own' (the lidar one) or 'google': what this page is to open on.
export const MAP = CITY_COVERS ? chosen() : OWN_MAP ? 'own' : 'google';
// What it did open on, once main.js has: ours, too, if Google's was wanted and couldn't be had.
// own: it's one of ours, not Google's.
export const inUse = { own: false, map: 'google' };

export function use( map ) {

	inUse.map = map;
	inUse.own = map !== 'google';

}

function offered( map ) {

	return map?.trial && asked !== 'own' ? null : map;

}

function chosen() {

	if ( asked === 'google' ) return 'google';
	try {

		if ( asked === 'city' || asked === 'own' ) localStorage.setItem( KEY, asked );
		else return OWN_MAP && localStorage.getItem( KEY ) === 'own' ? 'own' : 'city';

	} catch {

		// No storage: the address alone says.

	}

	return asked === 'own' && OWN_MAP ? 'own' : 'city';

}

// What the map in use is called in the Show panel, and in a sentence.
export const mapTitle = () => inUse.map === 'city' ? 'City model' : `${ OWN_MAP.name } map`;
export const mapName = () => inUse.map === 'city' ? 'The city model' : `The map of ${ OWN_MAP.name }`;

// How the map's ground was come by, for "Before: ...".
export const asMapped = () => inUse.map === 'city' ? 'the site as our city model has it' : inUse.own ? `the site as our map of ${ OWN_MAP.name } has it` : 'the site as Google captured it';

// The maps beside the site's name (setUpSitePicker's bar), the one in use pressed.
// getPose(): { position: [ x, y, z ], heading, pitch }, where the camera is.
export function setUpMapChoice( { getPose, toast } ) {

	if ( ! CITY_COVERS ) return null;
	const root = document.createElement( 'div' );
	root.className = 'map-choice';
	root.setAttribute( 'role', 'group' );
	root.setAttribute( 'aria-label', 'Map' );
	const maps = [
		[ 'city', 'City', 'Our own 3D model of the city, made from open maps: uses none of your 3D map views' ],
		OWN_MAP && [ 'own', `${ OWN_MAP.name } lidar`, `Our 3D model of ${ OWN_MAP.name } from its lidar survey: uses none of your 3D map views` ],
		[ 'google', 'Google 3D', 'Google\'s 3D photo map in place of ours: opening it uses one of the month\'s 3D map views' ],
	].filter( Boolean );
	for ( const [ map, name, title ] of maps ) {

		const button = Object.assign( document.createElement( 'button' ), { type: 'button', textContent: name, title } );
		button.dataset.map = map;
		const on = map === inUse.map;
		button.setAttribute( 'aria-pressed', String( on ) );
		button.addEventListener( 'click', () => {

			if ( on ) return;
			toast?.( map === 'google' ? 'Opening Google\'s 3D map…' : `Opening our ${ map === 'city' ? 'city model' : `map of ${ OWN_MAP.name }` }…` );
			try {

				if ( map !== 'google' ) localStorage.setItem( KEY, map );
				sessionStorage.setItem( POSE_KEY, JSON.stringify( { ...getPose(), at: Date.now() } ) );

			} catch {

				// No storage: the address says which, and the view starts where a new page's does.

			}

			const url = new URL( window.location.href );
			url.searchParams.set( 'map', map );
			window.location.href = url.href;

		} );
		root.append( button );

	}

	document.querySelector( '.site-picker .site-bar' )?.append( root );
	return root;

}

// Where the camera was when the map was changed, for the page that opens next, once.
export function takePose() {

	try {

		const pose = JSON.parse( sessionStorage.getItem( POSE_KEY ) );
		sessionStorage.removeItem( POSE_KEY );
		return pose && Date.now() - pose.at < 60000 && pose.position?.every( Number.isFinite ) ? pose : null;

	} catch {

		return null;

	}

}
