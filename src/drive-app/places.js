import { cleanPlace } from '../../worker/drive/names.js';
import { worldSpot } from './world-places.js';
import { playLink } from './play-links.js';
import { EARTH, isWorld, worldOf } from './worlds.js';
import { parseLatLon } from '../latlon.js';

export { parseLatLon };

export { worldOf };

// Where to drive: the starting spots on the globe's panel, typed coordinates, a place a link
// opens on, and the places you drove lately (kept in this browser).

// Spots worth a drive, each on its road as OpenStreetMap has it (Times Square on 7th Avenue, the
// Grand Canyon's on Hermit Road, Monaco's on Boulevard Albert 1er, the Strip on Las Vegas
// Boulevard), not on a roof or over a cliff beside it. `heading` (degrees from north) is the way
// along the road or bridge there: a hint the drop-in follows if the street really goes that way
// (see spawn.js). `deck`: the spot is on a bridge, so the drop-in looks round the pin for the deck
// rather than the water under it.
export const SPOTS = [
	{ id: 'neptune', name: 'Neptune Terminals', region: 'North Vancouver, Canada', lat: 49.30653, lon: - 123.04957, heading: 59 },
	{ id: 'sea-to-sky', name: 'Sea-to-Sky Highway', region: 'Howe Sound, Canada', lat: 49.55656, lon: - 123.23345, heading: 189 },
	{ id: 'lions-gate', name: 'Lions Gate Bridge', region: 'Vancouver, Canada', lat: 49.3151, lon: - 123.1389, heading: 25, deck: true },
	{ id: 'golden-gate', name: 'Golden Gate Bridge', region: 'San Francisco, USA', lat: 37.8199, lon: - 122.4783, heading: 352, deck: true },
	{ id: 'manhattan', name: 'Times Square', region: 'Manhattan, New York', lat: 40.75765, lon: - 73.98577, heading: 29 },
	{ id: 'monaco', name: 'Monaco harbour', region: 'Monte Carlo, Monaco', lat: 43.73658, lon: 7.42144, heading: 34 },
	{ id: 'shibuya', name: 'Shibuya Crossing', region: 'Tokyo, Japan', lat: 35.6595, lon: 139.7005 },
	{ id: 'furka', name: 'Furka Pass', region: 'Swiss Alps, 2,429 m up', lat: 46.5725, lon: 8.4153 },
	{ id: 'stelvio', name: 'Stelvio Pass', region: 'Italian Alps, 48 hairpins', lat: 46.533509, lon: 10.481822, heading: 262 },
	{ id: 'big-sur', name: 'Big Sur coast road', region: 'California, USA', lat: 36.369475, lon: - 121.90188, heading: 356 },
	{ id: 'nordschleife', name: 'Nordschleife', region: 'Nürburg, Germany', lat: 50.339892, lon: 6.955393, heading: 212 },
	{ id: 'spa', name: 'Spa', region: 'Ardennes, Belgium', lat: 50.4436, lon: 5.96558, heading: 330 },
	{ id: 'grand-canyon', name: 'Grand Canyon rim road', region: 'Arizona, USA', lat: 36.0708, lon: - 112.15374, heading: 159 },
	{ id: 'sydney', name: 'Sydney Harbour Bridge', region: 'Sydney, Australia', lat: - 33.8523, lon: 151.2108, heading: 15, deck: true },
	{ id: 'arc', name: 'Arc de Triomphe', region: 'Paris, France', lat: 48.8738, lon: 2.2962, heading: 0 },
	{ id: 'vegas', name: 'Las Vegas Strip', region: 'Nevada, USA', lat: 36.1129, lon: - 115.1728, heading: 1 },
];

// The Earth's quick row under Surprise me (panel.js): QUICK_SHOWN of these at a time, the next ones
// each time the page is opened (quickPlaces). Start spots by their ids, and places City Drive has
// ready (city/ready-spots.js), which have no id: they aren't start spots, so they count as none.
// Kept in runs of QUICK_SHOWN, each a mix of cities and roads, with no two names alike in a run.
export const QUICK_SHOWN = 6;

const spot = ( id, label ) => ( { label, place: SPOTS.find( s => s.id === id ) } );
const extra = ( label, name, region, lat, lon ) => ( { label, place: { name, region, lat, lon } } );

export const QUICK_PLACES = [
	spot( 'manhattan', '🗽 New York' ),
	extra( '🏔️ Vancouver', 'Vancouver', 'British Columbia, Canada', 49.2827, - 123.1207 ),
	spot( 'golden-gate', '🌉 Golden Gate' ),
	spot( 'grand-canyon', '🏜️ Grand Canyon' ),
	spot( 'monaco', '🏎️ Monaco' ),
	spot( 'shibuya', '🏮 Tokyo' ),

	extra( '🎡 London', 'Westminster', 'London, England', 51.50074, - 0.12462 ),
	spot( 'arc', '🥐 Paris' ),
	spot( 'sydney', '🦘 Sydney' ),
	spot( 'vegas', '🎰 Las Vegas' ),
	extra( '💦 Niagara Falls', 'Niagara Falls', 'Ontario, Canada', 43.0797, - 79.0781 ),
	extra( '🏛️ Rome', 'Vatican City', 'Rome, Italy', 41.90224, 12.4568 ),

	extra( '🏖️ Rio', 'Ipanema', 'Rio de Janeiro, Brazil', - 22.98474, - 43.20496 ),
	extra( '🐪 Pyramids', 'Pyramids of Giza', 'Cairo, Egypt', 29.9753, 31.1388 ),
	spot( 'stelvio', '⛰️ Stelvio Pass' ),
	extra( '🎬 Hollywood', 'Hollywood', 'Los Angeles, USA', 34.10142, - 118.32604 ),
	spot( 'lions-gate', '🦁 Lions Gate' ),
	extra( '🦙 Machu Picchu', 'Machu Picchu', 'Peru', - 13.16534, - 72.54465 ),

	extra( '🌴 Miami', 'Miami Beach', 'Florida, USA', 25.77467, - 80.19307 ),
	extra( '🍁 Toronto', 'Toronto', 'Ontario, Canada', 43.65326, - 79.38318 ),
	spot( 'nordschleife', '🏁 Nürburgring' ),
	extra( '🌲 Yosemite', 'Yosemite Valley', 'California, USA', 37.74668, - 119.58954 ),
	spot( 'sea-to-sky', '🌊 Sea-to-Sky' ),
	spot( 'big-sur', '🛣️ Big Sur' ),

	extra( '🌮 Mexico City', 'Mexico City', 'Mexico', 19.4329, - 99.1354 ),
	extra( '💃 Buenos Aires', 'Buenos Aires', 'Argentina', - 34.6048, - 58.3816 ),
	spot( 'spa', '🏎️ Spa' ),
	spot( 'furka', '🏔️ Furka Pass' ),
	extra( '🗼 Eiffel Tower', 'Eiffel Tower', 'Paris, France', 48.85837, 2.29448 ),
	spot( 'neptune', '⚓ Neptune Terminals' ),
];

const QUICK_KEY = 'world-drive.quick-next';

// The quick row for this opening of the page; the one after gets the next run. Without storage, a
// run picked at random.
export function quickPlaces( random = Math.random ) {

	const count = QUICK_PLACES.length;
	const kept = storage( () => {

		const from = Number( localStorage.getItem( QUICK_KEY ) ?? 0 );
		const start = Number.isInteger( from ) && from >= 0 ? from % count : 0;
		localStorage.setItem( QUICK_KEY, String( ( start + QUICK_SHOWN ) % count ) );
		return start;

	} );
	const start = kept ?? Math.floor( random() * count / QUICK_SHOWN ) * QUICK_SHOWN;
	return Array.from( { length: QUICK_SHOWN }, ( _, i ) => QUICK_PLACES[ ( start + i ) % count ] );

}

// The Earth's recent places; each other world's are kept apart, six of its own
// ("world-drive.recent-moon", "world-drive.recent-mars").
const RECENT_KEY = 'world-drive.recent';
const recentKey = world => world === EARTH ? RECENT_KEY : `${ RECENT_KEY }-${ world }`;
const RECENT_MAX = 6;

// The place a link to the game pins on the globe, or null: ?spot=<a start spot's id>, or
// ?at=<lat>,<lon> with name=, region= and heading= (degrees from north) if it has them; on another
// world (world-places.js), one of its spots' ids ("moon-tycho", "mars-curiosity"), or ?at= with
// world=<its id> (world=moon, world=mars; a world that isn't one is the Earth's). The places'
// pages link here ("Drive here", drive/site/), and anyone can make such a link, so its name and
// region are only taken as the leaderboard takes a place's name (letters, numbers and an address's
// punctuation, nothing rude: cleanPlace), since the others driving there see it; else it's a
// dropped pin.
export function linkedPlace( search ) {

	const params = new URLSearchParams( search );
	const id = params.get( 'spot' );
	const spot = SPOTS.find( s => s.id === id ) ?? worldSpot( id );
	if ( spot ) return spot;
	// (A mini game's link, ?play=mars-tycoon: its spot, play-links.js.)
	const game = playLink( search );
	if ( game ) return worldSpot( game.spot );
	const at = parseLatLon( params.get( 'at' ) ?? '' );
	if ( ! at ) return null;
	const heading = Number( params.get( 'heading' ) ?? '' );
	return {
		name: cleanPlace( params.get( 'name' ) ?? '' ) ?? 'Dropped pin',
		region: cleanPlace( params.get( 'region' ) ?? '' ) ?? '',
		...at,
		...( params.get( 'heading' ) && Number.isFinite( heading ) ? { heading: ( heading % 360 + 360 ) % 360 } : {} ),
		...( isWorld( params.get( 'world' ) ) && params.get( 'world' ) !== EARTH ? { world: params.get( 'world' ) } : {} ),
	};

}

// What linkedPlace reads, for taking it out of the address once it's been used (a mini game's ?play= too).
export const LINK_PARAMS = [ 'spot', 'at', 'name', 'region', 'heading', 'world', 'play' ];

export function formatLatLon( lat, lon ) {

	return `${ Math.abs( lat ).toFixed( 4 ) }° ${ lat < 0 ? 'S' : 'N' }, ${ Math.abs( lon ).toFixed( 4 ) }° ${ lon < 0 ? 'W' : 'E' }`;

}

// The start spot nearest ( lat, lon ) if there's one within `within` metres, else null.
export function spotNear( lat, lon, within ) {

	let nearest = null;
	let gap = within;
	for ( const spot of SPOTS ) {

		const d = metresBetween( lat, lon, spot.lat, spot.lon );
		if ( d <= gap ) {

			nearest = spot;
			gap = d;

		}

	}

	return nearest;

}

// How far apart (m) two spots are along the ground: on a sphere, which is near enough.
export function metresBetween( latA, lonA, latB, lonB ) {

	const rad = Math.PI / 180;
	const a = Math.sin( ( latB - latA ) * rad / 2 ) ** 2 + Math.cos( latA * rad ) * Math.cos( latB * rad ) * Math.sin( ( lonB - lonA ) * rad / 2 ) ** 2;
	return 2 * 6371000 * Math.asin( Math.min( 1, Math.sqrt( a ) ) );

}

// Latest first, on `world` (worlds.js): [ { name, region, lat, lon, heading, deck } ], another
// world's with its world: { ..., world: 'moon' }.
// City Drive at `place` (/city/?place=, the free Earth: built on the spot from the open map), going
// straight to driving, or its own menu without a place or by the poles, where it can't build.
// (ride: the one to drive there, its id; else City Drive takes the one last picked in the game.)
export function cityUrl( place, ride = null ) {

	if ( ! cityCan( place ) ) return '/city/';
	const name = String( place.near || place.name || '' ).split( ',' )[ 0 ].replace( /^.*°.*$/, '' ).slice( 0, 40 );
	return `/city/?place=${ place.lat.toFixed( 5 ) },${ place.lon.toFixed( 5 ) }&name=${ encodeURIComponent( name ) }&go=1${ ride ? `&ride=${ encodeURIComponent( ride ) }` : '' }`;

}

export function cityCan( place ) {

	return !! place && ( ! place.world || place.world === EARTH ) && Math.abs( place.lat ) <= 85;

}

export function recentPlaces( world = EARTH ) {

	if ( ! isWorld( world ) ) return [];
	const list = storage( () => JSON.parse( localStorage.getItem( recentKey( world ) ) ) );
	if ( ! Array.isArray( list ) ) return [];
	return list
		.filter( place => typeof place?.name === 'string' && Number.isFinite( place.lat ) && Number.isFinite( place.lon ) )
		.slice( 0, RECENT_MAX )
		.map( place => world === EARTH ? place : { ...place, world } );

}

// (Which world a place is on: worlds.js's worldOf, the Earth for a place with none.)

export function rememberPlace( { name, region = '', lat, lon, heading, deck, world } ) {

	const on = worldOf( { world } );
	if ( ! on ) return [];
	const same = place => Math.abs( place.lat - lat ) < 1e-4 && Math.abs( place.lon - lon ) < 1e-4;
	const place = { name, region, lat, lon, ...( Number.isFinite( heading ) ? { heading } : {} ), ...( deck ? { deck: true } : {} ) };
	const list = [ place, ...recentPlaces( on ).filter( place => ! same( place ) ).map( ( { world, ...rest } ) => rest ) ].slice( 0, RECENT_MAX );
	storage( () => localStorage.setItem( recentKey( on ), JSON.stringify( list ) ) );
	return list;

}

// localStorage can throw (private windows, blocked site data); the app works without it.
export function storage( fn ) {

	try {

		return fn();

	} catch {

		return null;

	}

}
