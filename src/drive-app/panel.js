import { searchPlaces } from './api.js';
import { STREET_ONLY_DRIVE, rankedPlaces, searchCredit, streetOnly } from '../search-results.js';
import { DEFAULT_RIDE } from './catalog.js';
import { EARTH_ONCE } from './earth-free.js';
import { cityCan, cityUrl, formatLatLon, parseLatLon, quickPlaces, recentPlaces, SPOTS, storage } from './places.js';
import { searchWorld, SPOTS_ON } from './world-places.js';
import { pickSurprise } from './surprise-rules.js';
import { GAMES } from './play-links.js';
import { EARTH, OnWorld, TheWorld, WORLD_IDS, WORLDS } from './worlds.js';
import { openPass, proBadge } from './pass.js';
import { isPro, onProChange } from './pro.js';
import { getLevel, onLevelChange } from './progress.js';
import { onFeatsChange } from './feats.js';
import { rideLocked, rideUnlock, unlockChip } from './vehicles.js';
import { drivers } from './online.js';

// The globe's panel: which world it's on (the Earth or one made in the page) with its Worlds button,
// which opens the orrery to pick another (main.js, orrery.js), search, the starting spots, recent
// places, the vehicle picker and who's driving now (online.js), and the card under the pin with
// "Drive here".
// Choosing a spot, a search result or an area where people are driving flies the globe there and
// pins it; a tap on the globe pins the spot tapped. On another world (main.js, body.js) the search,
// spots and recent places are its own (world-places.js), and who's driving now is that world's.

const VEHICLE_KEY = 'world-drive.vehicle';

// What the panel says on each world: its tagline and the search's hint.
const WORDS = {
	earth: { tagline: 'Pick anywhere on Earth. Drop in. Drive.', placeholder: 'A place, an address, or lat, lon', label: 'Search for a place', none: 'Try a city, a landmark or an address.' },
	moon: { tagline: 'Pick anywhere on the Moon. Drop in. Drive.', placeholder: 'A crater, a sea, or lat, lon', label: 'Search the Moon', none: 'Try a crater, a sea or a landing site (Tycho, Apollo 11), or lat, lon.' },
	mars: { tagline: 'Pick anywhere on Mars. Drop in. Drive.', placeholder: 'A volcano, a crater, or lat, lon', label: 'Search Mars', none: 'Try a volcano, a canyon or a rover\'s landing site (Olympus Mons, Curiosity), or lat, lon.' },
	vesta: { tagline: 'Pick anywhere on Vesta. Drop in. Drive.', placeholder: 'A crater, a trough, or lat, lon', label: 'Search Vesta', none: 'Try a crater, a trough or a basin (Rheasilvia, Marcia, Divalia Fossae), or lat, lon.' },
	ceres: { tagline: 'Pick anywhere on Ceres. Drop in. Drive.', placeholder: 'A crater, a mountain, or lat, lon', label: 'Search Ceres', none: 'Try a crater or a mountain (Occator, Ahuna Mons, Kerwan), or lat, lon.' },
	mercury: { tagline: 'Pick anywhere on Mercury. Drop in. Drive.', placeholder: 'A crater, a cliff, or lat, lon', label: 'Search Mercury', none: 'Try a crater, a basin or a cliff (Caloris, Hokusai, Enterprise Rupes), or lat, lon.' },
	venus: { tagline: 'Pick anywhere on Venus. Drop in. Drive.', placeholder: 'A volcano, a mountain, or lat, lon', label: 'Search Venus', none: 'Try a volcano, a mountain or a crater (Maat Mons, Maxwell Montes, Mead), or lat, lon.' },
	phobos: { tagline: 'Pick anywhere on Phobos. Drop in. Drive.', placeholder: 'A crater, or lat, lon', label: 'Search Phobos', none: 'Try a crater (Stickney, Hall, Gulliver), Under Mars, or lat, lon.' },
	pluto: { tagline: 'Pick anywhere on Pluto. Drop in. Drive.', placeholder: 'A plain, mountain or crater, or lat, lon', label: 'Search Pluto', none: 'Try Sputnik Planitia, Wright Mons, Tartarus Dorsa, Under Charon, or lat, lon.' },
	charon: { tagline: 'Pick anywhere on Charon. Drop in. Drive.', placeholder: 'A canyon, mountain or crater, or lat, lon', label: 'Search Charon', none: 'Try Argo Chasma, Kubrick Mons, Dorothy, Under Pluto, or lat, lon.' },
	enceladus: { tagline: 'Pick anywhere on Enceladus. Drop in. Drive.', placeholder: 'A tiger stripe, groove or crater, or lat, lon', label: 'Search Enceladus', none: 'Try Baghdad Sulcus, Samarkand Sulci, Ali Baba, Under Saturn, or lat, lon.' },
	deimos: { tagline: 'Pick anywhere on Deimos. Drop in. Drive.', placeholder: 'A crater, or lat, lon', label: 'Search Deimos', none: 'Try Voltaire, Swift, Under Mars, the great hollow, or lat, lon.' },
	bennu: { tagline: 'Pick anywhere on Bennu. Drop in. Drive.', placeholder: 'A boulder or crater, or lat, lon', label: 'Search Bennu', none: 'Try Hokioi (the sample site), Roc Saxum, Benben Saxum, Minokawa, or lat, lon.' },
};

// root: #globe-ui. vehicles: from loadVehicles(). flyTo( place ): fly the globe there and pin it.
// onDrive( place ): drop in at the pin. onWorlds( button ): the Worlds button pressed (main.js opens
// the orrery, whose Drive turns the globe: setWorld, which calls setWorld here once it's there).
// onSearch( kind ): a search made, for the play stats: 'earth' (the map asked), a world's id (its
// places: 'moon', 'mars' and so on), 'coordinates' (typed), and 'nothing' as well for one that
// found nothing; never what was typed.
// onQuick( kind ): the quick row used, for the play stats: 'surprise' or 'featured' (one of its spots).
// onPlay( game ): a mini game's picture tapped (play-links.js's GAMES).
// onAchievements(): open the Achievements grid (a locked construction ride's note links to it).
// realEarth(): how the real 3D Earth stands here: 'mine' (the pass, or the owner), 'try' (the free try
// not had), 'open' (being had on this page) or 'pass' (had). onCity(): off to City Drive from the pin.
// earthOut(): whether the Earth is shut for this whole visit (boot.js's usedUp):
// Surprise me sends to another world then. onSurprise( spot, { from, earthOut } ): its dice sent the
// globe to a spot on another world than the one it was on (`from`).
export function setUpPanel( { root, vehicles, flyTo, onDrive, onClearPin, onWorlds = () => {}, onSearch = () => {}, onQuick = () => {}, onPlay = () => {}, onAchievements = () => {}, earthOut = () => false, onSurprise = () => {}, realEarth = () => 'mine', onCity = () => {} } ) {

	const $ = selector => root.querySelector( selector );
	const form = $( '.search' );
	const input = form.elements.q;
	const status = $( '.search-status' );
	const results = $( '.results' );
	const card = $( '.pin-card' );
	let pinned = null;
	let searching = 0;
	let world = EARTH;
	// The other world while it's loading (main.js's setWorld), and how many are driving on this one
	// now (online.js's, null when that isn't known).
	let busy = null;
	let count = null;
	// The Earth's quick row for this opening of the page (places.js): the same however often the
	// globe turns to another world and back.
	const earthQuick = quickPlaces();

	// --- the Earth or another world ---

	// The Worlds button: this world's icon and name (and how many are driving on it), opening the
	// orrery; while another world loads, "Loading Mars…".
	const opener = $( '.worlds-open' );
	opener.addEventListener( 'click', () => onWorlds( opener ) );
	showOpener();

	function showOpener() {

		const name = WORLDS[ busy ?? world ].name;
		const loading = busy && `Loading ${ WORLDS[ busy ].the }…`;
		// (They're <svg>s, which have no hidden property: the attribute itself.)
		for ( const icon of opener.querySelectorAll( '[data-icon]' ) ) icon.toggleAttribute( 'hidden', icon.dataset.icon !== ( busy ?? world ) );
		opener.querySelector( '.worlds-name' ).textContent = loading || name;
		// A world only the Supporter Pass drives on: its name in gold, as a supporter's is.
		opener.querySelector( '.worlds-name' ).classList.toggle( 'gold-name', ! loading && !! WORLDS[ world ].pass );
		const driving = ! busy && count > 0 ? `${ count } driving` : '';
		opener.querySelector( '.worlds-count' ).textContent = driving;
		opener.dataset.world = world;
		opener.setAttribute( 'aria-label', loading ? `Change world. ${ loading }` : `Change world. ${ OnWorld( world ) } now${ driving ? `, ${ driving }` : '' }` );
		if ( busy ) opener.setAttribute( 'aria-busy', 'true' );
		else opener.removeAttribute( 'aria-busy' );

	}

	// How many are driving on this world now (null: not known, or none of it on), for its button.
	function setWorldCount( n ) {

		count = Number.isFinite( n ) ? n : null;
		showOpener();

	}

	// The panel for `which` world: its button, words, spots and recent places. While `busy` (another
	// world loading), its button says so.
	function setWorld( which, { busy: loading = null } = {} ) {

		busy = WORLD_IDS.includes( loading ) ? loading : null;
		const changed = ! busy && WORLD_IDS.includes( which ) && which !== world;
		if ( changed ) {

			world = which;
			count = null;

		}

		showOpener();
		if ( ! changed ) return;
		// (A search of the other world's still on its way is no use here.)
		searching ++;
		document.body.dataset.world = world;
		const words = WORDS[ world ];
		$( '.tagline' ).textContent = words.tagline;
		input.placeholder = words.placeholder;
		input.setAttribute( 'aria-label', words.label );
		input.value = '';
		showResults( [] );
		say( '' );
		showSpots();
		refreshRecent();

	}

	// --- search: only on Enter (or Go), never as you type, as OpenStreetMap asks ---

	form.addEventListener( 'submit', async e => {

		e.preventDefault();
		const text = input.value.trim();
		if ( ! text ) return;
		input.blur();
		const typed = parseLatLon( text );
		if ( typed ) {

			onSearch( 'coordinates' );
			showResults( [] );
			say( '' );
			flyTo( world === EARTH
				? { name: formatLatLon( typed.lat, typed.lon ), region: 'Coordinates', ...typed }
				: { name: formatLatLon( typed.lat, typed.lon ), region: `${ WORLDS[ world ].name } coordinates`, ...typed, world } );
			return;

		}

		// Another world's places are all here (world-places.js): no asking anyone.
		if ( world !== EARTH ) {

			searching ++;
			const found = searchWorld( world, text );
			onSearch( world );
			if ( ! found.length ) onSearch( 'nothing' );
			say( found.length ? '' : `Nothing found for "${ text }". ${ WORDS[ world ].none }` );
			results.replaceChildren( ...found.map( place => item( place.name, place.region, () => {

				showResults( [] );
				flyTo( place );

			} ) ) );
			results.hidden = found.length === 0;
			searchToTop();
			return;

		}

		const ask = ++ searching;
		say( 'Searching...' );
		showResults( [] );
		onSearch( 'earth' );
		try {

			const answer = await searchPlaces( text );
			if ( ask !== searching ) return;
			// Houses and numbered addresses first; when only the street was found, the line above the
			// results says so. The credit under them is whose search answered.
			const found = rankedPlaces( answer );
			if ( ! found.length ) onSearch( 'nothing' );
			say( ! found.length ? `Nothing found for "${ text }". ${ WORDS.earth.none }` : streetOnly( answer ) ? STREET_ONLY_DRIVE : '' );
			credit( answer );
			showResults( found );
			searchToTop();

		} catch ( err ) {

			if ( ask === searching ) say( err.message );

		}

	} );

	// "Search © OpenStreetMap contributors" (as the page starts), or Google's credit when it answered.
	const osm = $( '.osm' );
	const osmCredit = osm?.cloneNode( true );
	function credit( answer ) {

		if ( ! osm ) return;
		if ( answer?.provider === 'google' ) osm.textContent = searchCredit( answer );
		else osm.replaceChildren( ...osmCredit.cloneNode( true ).childNodes );

	}

	// What was found, in sight: on a phone the search is near the foot of the panel's short sheet, its
	// answers under the edge of it. (The panel's own scroll, never the page's.)
	function searchToTop() {

		const sheet = root.querySelector( '.panel' );
		const over = form.getBoundingClientRect().top - sheet.getBoundingClientRect().top - 12;
		if ( results.hidden || results.getBoundingClientRect().bottom <= sheet.getBoundingClientRect().bottom ) return;
		sheet.scrollTop += over;

	}

	function say( text ) {

		status.textContent = text;
		status.hidden = ! text;

	}

	function showResults( found ) {

		results.replaceChildren( ...found.map( result => {

			const [ name, ...rest ] = result.name.split( ', ' );
			return item( name, rest.slice( 0, 3 ).join( ', ' ) || result.type, () => {

				showResults( [] );
				// A bridge: start on its deck (see spawn.js).
				flyTo( { name, region: rest.slice( 0, 2 ).join( ', ' ), lat: result.lat, lon: result.lon, deck: result.type === 'bridge' } );

			} );

		} ) );
		results.hidden = found.length === 0;

	}

	// --- spots and recent places, the world's ---

	function showSpots() {

		const spots = SPOTS_ON[ world ] ?? SPOTS;
		$( '.spots' ).replaceChildren( ...spots.map( spot => item( spot.name, spot.region, () => flyTo( spot ) ) ) );
		// The quick row: this opening's run of the Earth's (places.js), another world's first three.
		const quick = world === EARTH ? earthQuick.map( ( { place, label } ) => [ place, label ] ) : spots.slice( 0, 3 ).map( spot => [ spot, spot.name ] );
		$( '.quick-spots' ).replaceChildren( ...quick.map( ( [ spot, label ] ) => {

			const li = document.createElement( 'li' );
			const button = Object.assign( document.createElement( 'button' ), { type: 'button', textContent: label, title: `${ spot.name }, ${ spot.region }` } );
			button.addEventListener( 'click', () => {

				onQuick( 'featured' );
				flyTo( spot );

			} );
			li.append( button );
			return li;

		} ) );

	}

	// The mini games, a picture each, on every world's globe (Tom, 2026-12-26: "just put it on the main
	// page"): the newest first, the rest a swipe away.
	const MINI = GAMES.filter( game => game.cover );
	$( '.mini-row' ).replaceChildren( ...MINI.map( game => {

		const li = document.createElement( 'li' );
		const button = Object.assign( document.createElement( 'button' ), { type: 'button', title: game.blurb } );
		button.dataset.game = game.id;
		button.setAttribute( 'aria-label', `Play ${ game.title }` );
		button.append( Object.assign( document.createElement( 'img' ), { src: game.cover, alt: '', decoding: 'async', draggable: false } ), Object.assign( document.createElement( 'span' ), { textContent: game.short } ) );
		if ( game.fresh ) button.append( Object.assign( document.createElement( 'b' ), { textContent: 'New' } ) );
		button.addEventListener( 'click', () => onPlay( game ) );
		li.append( button );
		return li;

	} ) );

	// Surprise me (surprise-rules.js): mostly one of this world's start spots, now and then one on
	// another world this player may drive on; once the Earth's out for the day, always another world.
	// Never the spot it gave last. While the Earth's out, the button says where it goes instead (once
	// main.js can say: earthChanged).
	let surprised = null;
	const surprise = $( '.surprise' );
	surprise.addEventListener( 'click', () => {

		const out = !! earthOut();
		const spot = pickSurprise( { here: world, spotsOf: id => SPOTS_ON[ id ] ?? ( id === EARTH ? SPOTS : [] ), pro: isPro(), earthOut: out, last: surprised } );
		if ( ! spot ) return;
		surprised = spot;
		onQuick( 'surprise' );
		const to = spot.world ?? EARTH;
		if ( to !== world ) onSurprise( spot, { from: world, earthOut: out } );
		flyTo( spot );

	} );

	function showSurprise() {

		const out = !! earthOut();
		surprise.textContent = out ? '🎲 Surprise me: another world' : '🎲 Surprise me';
		surprise.title = out ? 'The Earth\'s free drives are used up for today: the dice pick a spot on the Moon, Mars or another free world.' : 'A random spot, sometimes on another world';

	}

	// (Not till main.js has first said: earthOut can't be asked before then.)
	let surpriseReady = false;
	onProChange( () => surpriseReady && showSurprise() );

	function refreshRecent() {

		const recent = recentPlaces( world );
		$( '.recent' ).replaceChildren( ...recent.map( place => item( place.name, place.region || formatLatLon( place.lat, place.lon ), () => flyTo( place ) ) ) );
		$( '.recent-block' ).hidden = recent.length === 0;

	}

	showSpots();
	refreshRecent();

	// --- vehicles ---

	const saved = storage( () => localStorage.getItem( VEHICLE_KEY ) );
	// The ride picked until one is chosen (and while the one chosen is locked): catalog.js's
	// DEFAULT_RIDE, the pickup, or where the site hasn't got it (its model is the library's,
	// vehicles.js), the first ride, the kart.
	const fallback = vehicles.find( v => v.id === DEFAULT_RIDE ) ?? vehicles[ 0 ];
	let picked = vehicles.find( v => v.id === saved ) ?? fallback;
	const pickers = [];
	const notes = [];
	// A Supporter Pass ride (pro.js) is only driven with the pass, and a level's (levels.js) from
	// that level or with the pass (vehicles.js's rideLocked); while it's locked, the default one is.
	const usable = () => rideLocked( picked ) ? fallback : picked;
	// What's being driven, if it isn't the ride picked (the go-kart when the picked one's model didn't
	// load, main.js): shown picked meanwhile, without changing what's kept.
	let driven = null;
	const shown = () => driven ?? usable();
	onProChange( () => mark() );
	onLevelChange( () => mark() );
	onFeatsChange( () => mark() );

	// A row of vehicle cards in `parent` (the panel's, and the pause menu's); onPick( vehicle ).
	// Under it, what a locked level's ride needs, when it's picked.
	function vehiclePicker( parent, onPick = () => {} ) {

		const note = Object.assign( document.createElement( 'p' ), { className: 'ride-note small', hidden: true } );
		note.setAttribute( 'role', 'status' );
		parent.after( note );
		notes.push( note );
		// A construction ride's picture only as its card scrolls near (the row scrolls sideways, and a
		// browser's own lazy loading takes in a whole row): a new player can't drive them yet, so the
		// first load doesn't fetch them.
		const nearby = typeof IntersectionObserver === 'function' ? new IntersectionObserver( entries => {

			for ( const { target, isIntersecting } of entries ) {

				if ( ! isIntersecting ) continue;
				target.src = target.dataset.src;
				nearby.unobserve( target );

			}

		}, { root: parent, rootMargin: '0px 160px' } ) : null;

		const cards = vehicles.map( vehicle => {

			const button = document.createElement( 'button' );
			button.type = 'button';
			button.className = 'vehicle';
			button.setAttribute( 'role', 'radio' );
			button.dataset.id = vehicle.id;
			const picture = vehicle.thumb
				? Object.assign( document.createElement( 'img' ), { alt: '', loading: 'lazy' } )
				: vehicle.icon ? Object.assign( document.createElement( 'span' ), { className: 'ride-icon', innerHTML: vehicle.icon } ) : kartIcon();
			if ( vehicle.thumb && vehicle.works && nearby ) {

				picture.dataset.src = vehicle.thumb;
				nearby.observe( picture );

			} else if ( vehicle.thumb ) picture.src = vehicle.thumb;
			const name = Object.assign( document.createElement( 'b' ), { textContent: vehicle.name } );
			const blurb = Object.assign( document.createElement( 'span' ), { textContent: `${ vehicle.blurb } · ${ vehicle.topSpeed } km/h` } );
			button.append( picture, name, blurb );
			// A pass ride wears the pass's badge; a level's, while it's locked, the level (and "or Pass").
			const unlock = rideUnlock( vehicle );
			if ( vehicle.pro ) button.append( proBadge() );
			else if ( unlock ) button.append( Object.assign( document.createElement( 'span' ), { className: `pro-badge level-chip${ unlock.feat ? ' feat-chip' : '' }`, textContent: unlockChip( unlock ), title: unlock.unlock ?? '' } ) );
			button.addEventListener( 'click', () => {

				note.hidden = true;
				if ( rideLocked( vehicle ) ) {

					// Locked: what the pass is, or for a level's ride which level (and that the pass has it).
					if ( vehicle.pro ) return openPass();
					// A construction ride: the achievement that unlocks it (the pass doesn't), and the grid.
					if ( unlock.feat ) {

						const link = Object.assign( document.createElement( 'span' ), { className: 'pass-link' } );
						link.append( Object.assign( document.createElement( 'button' ), { type: 'button', className: 'link', textContent: 'Achievements', onclick: () => onAchievements() } ), '.' );
						note.replaceChildren( `${ unlock.unlock } the ${ vehicle.name.toLowerCase() }. See your `, link );
						note.hidden = false;
						note.scrollIntoView( { block: 'nearest' } );
						return;

					}

					// The link and its full stop kept together, so the stop never wraps onto a line of its own.
					const link = Object.assign( document.createElement( 'span' ), { className: 'pass-link' } );
					link.append( Object.assign( document.createElement( 'button' ), { type: 'button', className: 'link', textContent: 'Supporter Pass', onclick: () => openPass() } ), '.' );
					note.replaceChildren( `The ${ vehicle.name.toLowerCase() } comes at level ${ unlock.level }: you're level ${ getLevel() }. Drive on, or get it now with the `, link );
					note.hidden = false;
					// Under three rows of rides it can be below the panel's fold: brought into view.
					note.scrollIntoView( { block: 'nearest' } );
					return;

				}

				pick( vehicle );
				onPick( vehicle );

			} );
			return button;

		} );
		parent.replaceChildren( ...cards );
		pickers.push( parent );
		mark();
		// The rides scroll sideways: the one picked in view, without moving anything else.
		requestAnimationFrame( () => {

			const card = parent.querySelector( '.vehicle.picked' );
			if ( card ) parent.scrollLeft += card.getBoundingClientRect().left - parent.getBoundingClientRect().left - ( parent.clientWidth - card.offsetWidth ) / 2;

		} );

	}

	function pick( vehicle ) {

		picked = vehicle;
		driven = null;
		storage( () => localStorage.setItem( VEHICLE_KEY, vehicle.id ) );
		mark();

	}

	function mark() {

		for ( const parent of pickers ) {

			for ( const button of parent.querySelectorAll( '.vehicle' ) ) {

				const on = button.dataset.id === shown().id;
				const shut = rideLocked( vehicles.find( v => v.id === button.dataset.id ) );
				button.classList.toggle( 'picked', on );
				button.classList.toggle( 'locked', shut );
				button.setAttribute( 'aria-checked', String( on ) );
				const chip = button.querySelector( '.level-chip' );
				if ( chip ) chip.hidden = ! shut;

			}

		}

		// A ride picked, a level reached or the pass: what a note said may not hold now.
		for ( const note of notes ) note.hidden = true;

		// The library's models are other people's work, under licences that ask for credit.
		const credit = usable().credit;
		$( '.credit' ).textContent = credit ? `Model: "${ credit.title }" by ${ credit.author }, ${ credit.license.replace( 'CC Attribution', 'CC BY 4.0' ) }; ${ usable().changes ?? 'resized and compressed' }.` : '';

	}

	vehiclePicker( $( '.vehicles' ) );

	// --- who's driving now (online.js): how many, and the busiest areas, each like a spot ---

	// { summary, areas: [ { title, subtitle, place } ] }, or null for none of it. The list is made
	// again only when it changes, so a row being pressed isn't swapped for another under the finger.
	let onlineKey = null;
	function setOnline( online ) {

		const section = $( '.online' );
		section.hidden = ! online;
		if ( ! online ) return;
		section.querySelector( '.summary' ).textContent = online.summary;
		const key = JSON.stringify( online.areas.map( ( { title, subtitle, place, world: there } ) => [ title, subtitle, place?.lat, place?.lon, there ] ) );
		if ( key === onlineKey ) return;
		onlineKey = key;
		const list = section.querySelector( '.areas' );
		// (A row for those driving on the other world turns the globe there: onClick.)
		// (Its button to its onClick, for "On other worlds", whose orrery gives the focus back to it.)
		list.replaceChildren( ...online.areas.map( area => item( area.title, area.subtitle, e => area.onClick ? area.onClick( e ) : flyTo( area.place ) ) ) );
		list.hidden = online.areas.length === 0;

	}

	// --- the pin and its card ---

	// The pin's ways to drive there. On the Earth that's City Drive first (free, as often as you like)
	// and the real 3D Earth beside it (one free try, then the pass): realEarth() says how that stands.
	// City Drive's the big one for everyone there, the pass or not, others driving there or not (Tom, Dec
	// 22: it's the main game, Google's the premium one beside it). Off the Earth, Drive here is that world.
	function showWays() {

		const go = card.querySelector( '.go' );
		const city = card.querySelector( '.city-here' );
		const can = cityCan( pinned );
		const how = can ? realEarth() : 'mine';
		card.classList.toggle( 'city-first', can );
		go.textContent = ! can ? 'Drive here' : how === 'pass' || how === 'mine' ? '⭐ Real 3D Earth' : 'Real 3D Earth';
		if ( how === 'try' ) go.append( ' ', Object.assign( document.createElement( 'i' ), { textContent: EARTH_ONCE ? '1 free try' : '1 free today' } ) );
		go.title = how === 'try' ? `Google's 3D map of the real place: ${ EARTH_ONCE ? 'one free try, then with' : 'one free drive a day, or 30 with' } the Supporter Pass` : how === 'pass' ? 'Google\'s 3D map of the real place, with the Supporter Pass' : can ? 'Google\'s 3D map of the real place' + ( pinned.drivers ? ', where the others are driving' : '' ) : '';
		city.hidden = ! can;
		if ( ! can ) return;
		city.href = cityUrl( pinned );
		city.replaceChildren( 'Drive here', ' ', Object.assign( document.createElement( 'i' ), { textContent: 'free' } ) );

	}

	// A pin on an area where people are driving (online.js) says how many, place.drivers, and which
	// start spot it's near, place.near.
	function setPin( place ) {

		pinned = place;
		card.hidden = ! place;
		if ( ! place ) return;
		showWays();
		const where = formatLatLon( place.lat, place.lon );
		const count = place.drivers;
		if ( count ) {

			card.querySelector( '.name' ).textContent = `${ drivers( count ) } here`;
			card.querySelector( '.coords' ).textContent = place.near || where;
			return;

		}

		card.querySelector( '.name' ).textContent = place.near || place.name || 'Dropped pin';
		const region = place.region || ( WORLDS[ place.world ] && place.world !== EARTH ? TheWorld( place.world ) : '' );
		card.querySelector( '.coords' ).textContent = region ? `${ region } · ${ where }` : where;

	}

	card.querySelector( '.go' ).addEventListener( 'click', () => pinned && onDrive( pinned ) );
	card.querySelector( '.city-here' ).addEventListener( 'click', () => onCity() );
	onProChange( () => pinned && showWays() );
	card.querySelector( '.clear' ).addEventListener( 'click', () => onClearPin() );

	return {
		setPin,
		setOnline,
		refreshRecent,
		vehiclePicker,
		setWorld,
		setWorldCount,
		// The Earth's in or out for the day now (earthOut's answer changed): Surprise me's words.
		earthChanged() {

			surpriseReady = true;
			showSurprise();
			if ( pinned ) showWays();

		},
		// The ride being driven (null: off driving), for the pickers to show.
		setDriven( vehicle ) {

			driven = vehicle && vehicle !== usable() ? vehicle : null;
			mark();

		},
		get world() {

			return world;

		},
		get vehicle() {

			return usable();

		},
		get pinned() {

			return pinned;

		},
		closeResults() {

			const open = ! results.hidden || ! status.hidden;
			showResults( [] );
			say( '' );
			return open;

		},
		focusSearch() {

			input.focus();
			input.select();

		},
	};

}

function item( title, subtitle, onClick ) {

	const li = document.createElement( 'li' );
	const button = document.createElement( 'button' );
	button.type = 'button';
	button.append( Object.assign( document.createElement( 'b' ), { textContent: title } ) );
	if ( subtitle ) button.append( Object.assign( document.createElement( 'span' ), { textContent: subtitle } ) );
	button.addEventListener( 'click', onClick );
	li.append( button );
	return li;

}

// The kart has no photo: a little drawing instead.
function kartIcon() {

	const span = document.createElement( 'span' );
	span.className = 'kart-icon';
	span.innerHTML = `<svg viewBox="0 0 64 40" aria-hidden="true">
		<path d="M8 26h42l6-6h-9l-4-6H26l-6 6H10z" fill="#ffd23f"/>
		<path d="M27 14h14l3 6H24z" fill="#1d2633"/>
		<circle cx="35" cy="9" r="5" fill="#f4f6f8"/><rect x="33" y="8" width="7" height="2.4" rx="1" fill="#12161c"/>
		<circle cx="15" cy="29" r="6" fill="#111317"/><circle cx="47" cy="29" r="7" fill="#111317"/>
		<circle cx="15" cy="29" r="2" fill="#6b7686"/><circle cx="47" cy="29" r="2.4" fill="#6b7686"/>
	</svg>`;
	return span;

}
