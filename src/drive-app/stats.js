import { CRASHES, FUNNEL, MAX_COUNTS, METRICS, SEEN_KEY, seenBucket, cameFrom, deviceOf, droveSteps, gameLinkOf, loadBucket, referrerOf, sourceOf } from './stats-protocol.js';
import { APP } from './in-app.js';
import { PLACES_PER_POST, cellOf } from './dropin-cells.js';
import { START_STEPS, readStored, writeStored } from './orrery-first.js';
import { leaveCounted } from './visit-counted.js';

// Play stats (docs/world-drive.md, "Play stats"): the page's counts for the owner's admin page,
// added up here and posted to /api/stats (worker/drive/stats.js) every POST_MS and as the page goes
// out of sight, with the visit's token. Only counts (stats-protocol.js says what may be counted):
// no cookie, nothing of who, and nothing kept in the browser but the day it last played (SEEN_KEY). Without a visit (the test pad, the dev
// server alone) it counts nothing. Each drop-in's place goes with them, as its cell about a
// kilometre each way (dropin-cells.js), never where in it: "Where people drop in".

const POST_MS = 3 * 60000;

// The address's query as the page opened, before anything takes its own parts out of it (a
// challenge's, a place's: main.js), for the load's link tag (sourceOf).
const OPENED_ON = typeof location === 'undefined' ? '' : location.search;

// visit: the visit's token, or null. fetch: the browser's (the tests' stand-in). startTest: the start
// test's { arm, first } for this page (orrery-first.js's startTestOf), or null: what this page counts
// is counted for its half too (start_test_...), the half's visit once on its first page. tab: where
// the test's funnel steps already counted in this tab are kept (sessionStorage: a galaxy half's page
// and its Earth reload are one visit). later: the token's still to come (City Drive's page opened
// straight, till its robot check's done): what's counted meanwhile is kept for setVisit's. inCity:
// City Drive's page's, what its visit has counted there already (visit-counted.js's countedHere): its
// once-a-visit counts are once over all the places it drives at, each a page. app: World Drive's own app
// this page is open in ('android', in-app.js), its visits counted as the app's as well, or null.
export function createStats( { visit, fetch: send = ( ...args ) => fetch( ...args ), startTest = null, tab = globalThis.sessionStorage, later = false, inCity = null, store = globalThis.localStorage, app = APP } ) {

	const arm = startTest?.arm ?? null;

	// 'metric:key' => how many (times can be fractions of a second until posted).
	const counts = new Map();
	// What's counted once a visit (once), and the seconds driven this visit (drove), for the funnel.
	const counted = new Set();
	let driven = 0;
	// The cells of the drop-ins counted since the last post (at most PLACES_PER_POST: one more waits
	// for nothing, its drop-in is still counted), and those already posted this visit, which the
	// Worker would only count once a day anyway.
	const places = [];
	const placed = new Set();
	let off = ! later && ( typeof visit !== 'string' || ! visit );
	let posting = false;
	// What to count as the page goes out of sight (onLeave's), before that post.
	let leaving = null;
	const leave = () => {

		try {

			leaving?.();

		} catch {

			// (A count, never worth the post.)

		}

		post();

	};

	function add( metric, key, n = 1 ) {

		if ( off || ! Object.hasOwn( METRICS, metric ) || ! METRICS[ metric ].key( key ) || ! ( n > 0 ) ) return;
		const name = `${ metric }:${ key }`;
		if ( ! counts.has( name ) && counts.size >= MAX_COUNTS ) return;
		counts.set( name, ( counts.get( name ) ?? 0 ) + n );
		if ( app ) {

			if ( metric === 'play' || ( metric === 'city' && key === 'play' ) ) add( 'app_play', app, n );
			if ( metric === 'crash' || ( metric === 'city_problem' && CRASHES.some( crash => key.endsWith( crash ) ) ) ) add( 'app', `${ app } crash`, n );

		}
		// The start test's half: the pass's Buy followed to Stripe (any of its buttons), and the funnel's
		// steps once for the tab (a reload's first minute isn't the visit's second).
		if ( ! arm ) return;
		if ( metric === 'pass' && key.startsWith( 'buy' ) ) add( 'start_test_buy', arm, n );
		// (City Drive's are the half's too: opening it is the drop-in, and its driving is driving.)
		if ( metric === 'city' && key === 'play' ) add( 'start_test_play', arm, n );
		const step = metric === 'funnel' ? key : metric !== 'city' ? null : key === 'open' ? 'dropin' : key;
		if ( FUNNEL.includes( step ) && step !== 'globe' ) {

			const done = ( readStored( START_STEPS, tab ) ?? '' ).split( ',' );
			if ( done.includes( step ) ) return;
			writeStored( START_STEPS, [ ...done.filter( Boolean ), step ].join( ',' ), tab );
			add( 'start_test_step', `${ arm }_${ step }` );

		}

	}

	// One of `metric:key` the first time this visit, and never again (the funnel's steps, the device,
	// a problem that would otherwise be counted at every tile).
	function once( metric, key ) {

		const name = `${ metric }:${ key }`;
		if ( counted.has( name ) ) return;
		counted.add( name );
		let both = false;
		if ( metric === 'city' && inCity ) {

			if ( ! inCity.first( key ) ) {

				if ( key === 'driving' ) add( 'city', 'again' );
				return;

			}

			both = inCity.inGame( key );
			if ( both ) add( 'city', `both_${ key }` );

		}

		add( metric, key );
		// The app's: the visit, and how far it got, once whether it drove in the game, City Drive or both.
		if ( ! app || both ) return;
		if ( metric === 'device' ) add( 'app', `${ app } visit` );
		else if ( metric === 'seen' && key === 'new' ) add( 'app', `${ app } new` );
		else if ( metric === 'funnel' || metric === 'city' ) add( 'app', `${ app } ${ key }` );

	}

	// Whether this browser has played before (seenBucket), once a page, and today kept for next time.
	// Nothing counted where nothing can be kept, or every visit there would count as new.
	let looked = false;
	function seen() {

		if ( off || looked ) return;
		looked = true;
		const today = new Date().toISOString().slice( 0, 10 );
		const last = readStored( SEEN_KEY, store );
		writeStored( SEEN_KEY, today, store );
		if ( readStored( SEEN_KEY, store ) === today ) once( 'seen', seenBucket( last, today ) );

	}

	// Where the visit came from and what it's on, once: its referring site, its link's tag, the device.
	function arrived( referrer = document.referrer, search = OPENED_ON ) {

		const from = referrerOf( referrer, location.hostname );
		if ( from ) add( 'load', from );
		const tag = sourceOf( search );
		if ( tag ) add( 'source', tag );
		const came = cameFrom( referrer, location.hostname, search );
		if ( came ) add( 'from', came );
		seen();
		once( 'device', deviceOf( { coarse: matchMedia( '(pointer: coarse)' ).matches, width: screen.width, height: screen.height } ) );

	}

	// Posts the whole numbers counted, keeping the fractions; what didn't go (an answer other than
	// 204 that may go later) is added back.
	async function post() {

		if ( off || posting || ! visit ) return;
		const sent = {};
		for ( const [ name, n ] of counts ) {

			const whole = Math.floor( n );
			if ( whole < 1 ) continue;
			sent[ name ] = whole;
			if ( n > whole ) counts.set( name, n - whole );
			else counts.delete( name );

		}

		if ( ! Object.keys( sent ).length ) return;
		const going = places.splice( 0 );
		posting = true;
		let status = 0;
		try {

			status = ( await send( '/api/stats', {
				method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify( { visit, counts: sent, ...( going.length ? { places: going } : {} ) } ), keepalive: true,
			} ) ).status;

		} catch {

			// Unreachable: tried again with the next post.

		} finally {

			posting = false;

		}

		// Turned away for good (the visit's run out, or no such route): nothing more this visit.
		if ( status === 403 || status === 404 || status === 400 ) {

			off = true;
			counts.clear();
			places.length = 0;
			return;

		}

		if ( status === 204 ) for ( const cell of going ) placed.add( cell );
		else {

			for ( const [ name, n ] of Object.entries( sent ) ) counts.set( name, ( counts.get( name ) ?? 0 ) + n );
			// Back in front of any counted since, with their drop-ins (the Worker takes a place only
			// with its drop-in in the same post), as many as a post carries.
			places.unshift( ...going );
			places.length = Math.min( places.length, PLACES_PER_POST );

		}

	}

	let listening = false;
	function listen() {

		if ( off || listening ) return;
		listening = true;
		setInterval( post, POST_MS );
		document.addEventListener( 'visibilitychange', () => document.visibilityState === 'hidden' && leave() );
		addEventListener( 'pagehide', leave );

	}

	listen();

	return {

		add,
		once,
		post,

		// `fn` called as the page goes out of sight (hidden, or its pagehide), what it counts posted
		// with the rest then (main.js: how the visit ended).
		onLeave( fn ) {

			leaving = fn;

		},

		// The seconds driven this visit (drove's).
		get driven() {

			return driven;

		},

		// Another visit's token for this page's posts from now on (main.js: the Earth visit's, once the
		// page has its Earth drive, in place of the globe's). What's counted and not posted yet goes with
		// it; the once-a-visit steps stay counted (it's the same page).
		setVisit( next ) {

			if ( typeof next !== 'string' || ! next ) return;
			visit = next;
			off = false;
			listen();

		},

		// The page opened `ms` after it was asked for (the globe showing: the funnel's first step),
		// from `referrer`, on a link tagged `search`'s ?ref= or ?utm_source= (sourceOf), on this device
		// (deviceOf: the main pointer and the screen's size).
		loaded( ms, referrer = document.referrer, search = OPENED_ON ) {

			arrived( referrer, search );
			const game = gameLinkOf( search );
			if ( game ) add( 'game_link', game );
			add( 'load_time', loadBucket( ms ) );
			add( 'load_ms', 'total', Math.min( Math.round( ms ), METRICS.load_ms.most ) );
			once( 'funnel', 'globe' );
			// The start test's visit, once, on the page it was decided on (a fresh tab's steps with it).
			if ( arm && startTest.first ) {

				writeStored( START_STEPS, null, tab );
				once( 'start_test', arm );

			}

		},

		// The same for a visit that opened City Drive straight (city/you.js), with no globe to load.
		arrived,

		// Off to City Drive from the game: counted, with the steps this visit has got to here left for
		// its page (visit-counted.js), so a visit that drove in both is known for one.
		openedCity() {

			if ( counted.has( 'funnel:dropin' ) || counted.has( 'city:open' ) ) add( 'city', 'both_dropin' );
			counted.add( 'city:open' );
			add( 'city', 'open' );
			if ( visit ) leaveCounted( visit, FUNNEL.filter( step => counted.has( `funnel:${ step }` ) ), tab );

		},

		// `dt` seconds driven (not paused) in `ride` on `world` (worlds.js's id: 'earth', 'moon',
		// 'mars'), `together` with others in the room: the play time, and the funnel's steps as this
		// visit's driving passes 1, 10 and 30 minutes.
		drove( ride, world, dt, together ) {

			add( 'play', ride, dt );
			if ( arm ) add( 'start_test_play', arm, dt );
			add( 'play_world', world, dt );
			if ( together ) add( 'play_with_others', 'all', dt );
			const before = driven;
			driven += dt;
			for ( const step of droveSteps( before, driven ) ) once( 'funnel', step );

		},

		// Google's 3D tiles asked for on this page (main.js's useTiles: one billed session), for the
		// start test's half.
		earthOpened() {

			if ( arm ) once( 'start_test_earth', arm );

		},

		// A drop-in arrived (driving) at ( lat, lon ) on `world` (worlds.js's id): its place, as its
		// cell, posted with its drop-in's count (the dropin metric, counted beside this). Once a visit
		// for each cell, and no more than PLACES_PER_POST between posts.
		dropped( world, lat, lon ) {

			const cell = cellOf( world, lat, lon );
			if ( off || ! cell || placed.has( cell ) || places.includes( cell ) || places.length >= PLACES_PER_POST ) return;
			places.push( cell );

		},

		get counts() {

			return Object.fromEntries( counts );

		},

		// The places waiting for the next post.
		get places() {

			return [ ...places ];

		},

	};

}
