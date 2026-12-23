import { SITE } from './config.js';
import { BUILD_APP } from './product.js';
import { mapAt } from './vancouver/frame.js';

// Which map World Drive Build opens on. Inside Vancouver or Surrey it's our own (src/vancouver/,
// docs/vancouver.md), or Google's 3D tiles for whoever turns them on beside the site's name; everywhere
// else only Google has one. Google's takes one of the month's 3D map views, ours takes none.
//
// ?map=own or ?map=google in the address says it for that page and from then on; otherwise it's
// what this browser chose last. Changing it opens the page again, looking from the same place.

const KEY = 'world-drive-build.map';
const POSE_KEY = 'world-drive-build.map-pose';

// Which of our own maps has this page's site (vancouver/frame.js's MAPS), and whether one does. One on
// trial is there only for a page whose address asks for it.
export const OWN_MAP = BUILD_APP ? offered( mapAt( SITE ) ) : null;
export const OWN_COVERS = OWN_MAP !== null;
// 'own' or 'google': what this page is to open on.
export const MAP = OWN_COVERS ? chosen() : 'google';
// What it did open on, once main.js has: ours, too, if Google's was wanted and couldn't be had.
export const inUse = { own: false };

function offered( map ) {

	return map?.trial && new URL( window.location.href ).searchParams.get( 'map' ) !== 'own' ? null : map;

}

function chosen() {

	const asked = new URL( window.location.href ).searchParams.get( 'map' );
	try {

		if ( asked === 'own' || asked === 'google' ) localStorage.setItem( KEY, asked );
		else return localStorage.getItem( KEY ) === 'google' ? 'google' : 'own';

	} catch {

		// No storage: the address alone says.

	}

	return asked === 'google' ? 'google' : 'own';

}

// How the map's ground was come by, for "Before: ...".
export const asMapped = () => inUse.own ? `the site as our map of ${ OWN_MAP.name } has it` : 'the site as Google captured it';

// The two maps beside the site's name (setUpSitePicker's bar), the one in use pressed.
// getPose(): { position: [ x, y, z ], heading, pitch }, where the camera is.
export function setUpMapChoice( { getPose, toast } ) {

	if ( ! OWN_COVERS ) return null;
	const root = document.createElement( 'div' );
	root.className = 'map-choice';
	root.setAttribute( 'role', 'group' );
	root.setAttribute( 'aria-label', 'Map' );
	const maps = [
		[ 'own', `Our ${ OWN_MAP.name }`, `Our own 3D model of ${ OWN_MAP.name }, with its water mains and sewers: uses none of your 3D map views` ],
		[ 'google', 'Google 3D', 'Google\'s 3D photo map: opening it uses one of the month\'s 3D map views' ],
	];
	for ( const [ map, name, title ] of maps ) {

		const button = Object.assign( document.createElement( 'button' ), { type: 'button', textContent: name, title } );
		button.dataset.map = map;
		const on = ( map === 'own' ) === inUse.own;
		button.setAttribute( 'aria-pressed', String( on ) );
		button.addEventListener( 'click', () => {

			if ( on ) return;
			toast?.( map === 'own' ? `Opening our own ${ OWN_MAP.name }…` : 'Opening Google\'s 3D map…' );
			try {

				localStorage.setItem( KEY, map );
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
