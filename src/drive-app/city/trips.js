import './trips.css';
import { find as findOnGoogle } from './trip-google.js';
import { BESIDE, along, stretch } from './sight-rules.js';
import { makeBeam, makeTrail } from './sights.js';
import { FURTHEST, longText, metresApart, timeText, tripIn, turnText, turnsOn } from './trip-rules.js';

// City Drive's directions: from one place to another by road, both picked by the player (typed, or tapped
// on the big map), anywhere on Earth.
//
// - Directions, on the big map or beside the drive: From (where you are, unless it's changed) and To, the
//   way between them drawn on the map, how long it is, and Start;
// - where a road's no use (on the water, in the air, too far off, or none that goes there), no way: just
//   the point itself, a beam to fly or sail to, and by road again once it's near enough on the ground;
// - driven: a blue line down the streets, the next turn at the top with its street's name, a beam over the
//   end of it, and how far there is to go.
//
// The whole way is found from the map's own tiles (trip-find.js, in a worker). What's on the road follows
// the streets that are really built round the car (sight-rules.js's createWays()), as far along that way as
// they reach, and again as more of them come.

const BLUE = '#2f80ff';
const AHEAD = 340, EVERY = 4;
// Off the line by this much (m), the way's found again; and this far off the whole way, all of it.
const OFF = 32, LOST = 260;
// How far ahead the streets built are looked through (m), and with how much of that left they are again.
const LOOK = 1500, AGAIN = 700;
// How near the end is there (m).
const THERE = 45;
// And from a boat, or flown over at any height.
const THERE_BOAT = 120, THERE_AIR = 200;
// The beam's never put further off than this, but on the way to where it is (m).
const BEAM_FAR = 5000;

/**
 * @param scene, camera, driver, hud, game the page's
 * @param city () => the city open, or null; outskirts () => the squares past it, or null
 * @param streets () => the streets built now, as createWays()'s (sights.js has them too: held once)
 * @param whereIs ( east, north ) => { lat, lon }; spotOf ( lat, lon ) => [ east, north ]
 * @param afloat () => the ride's a boat now
 * @param goTo ( { lat, lon, name }, reach (m), more ) => void, put down there, or a new place built round it with `more` in its address
 * @param buildAt ( { lat, lon, name }, more ) => void, that new place, wherever it is
 * @param map () => the big map's (worldmap.js), or null; openMap( open ) => void
 * @param onStart () => void: a trip's begun
 * @param stats the play stats, counted as `metric`
 * @param ground how the real 3D Earth's differs (earth-tour.js), none of it the city's: no map to pick on, so only where
 *   to is asked for; lift, how far the line's laid over the ground (m); prepare( way ) => the way as it's to be laid;
 *   lay( way, piece, here ), each frame, looking for the ground under it. The line's the whole way itself, as the
 *   finder has it (its streets are to a couple of metres near the car), not one down streets that are built
 */
export function createTrips( { scene, camera, driver, hud, game, city, outskirts, streets, whereIs, spotOf, afloat, goTo, buildAt, map, openMap, onStart = () => {}, stats, visit = () => null, metric = 'city', ground = null } ) {

	const $ = id => document.getElementById( id );
	const panel = $( 'trip' ), line = $( 'trip-way' ), sum = panel.querySelector( '.sum' ), found = panel.querySelector( '.found' ), begin = panel.querySelector( '.begin' ), jump = panel.querySelector( '.jump' );
	const boxes = { from: $( 'trip-from' ), to: $( 'trip-to' ) };

	// --- the way, worked out --------------------------------------------------------------------------

	let worker = null, asked = 0;
	const waiting = new Map();
	function find( from, to ) {

		const id = ++ asked, ask = { id, from: { lat: from.lat, lon: from.lon }, to: { lat: to.lat, lon: to.lon } };
		// (On the page itself where a worker can't be had.)
		const here = () => import( './trip-find.js' ).then( m => m.findTrip( ask ) );
		if ( worker === false ) return here();
		if ( ! worker ) {

			try { worker = new Worker( new URL( './trip-worker.js', import.meta.url ), { type: 'module' } ); } catch { worker = false; return here(); }
			worker.onmessage = ( { data } ) => { const { done, fail } = waiting.get( data.id ) ?? {}; waiting.delete( data.id ); if ( data.error ) fail?.( new Error( data.error ) ); else done?.( data.found ); };
			worker.onerror = () => { worker.terminate(); worker = false; for ( const { again, done, fail } of waiting.values() ) again().then( done, fail ); waiting.clear(); };

		}

		return new Promise( ( done, fail ) => { waiting.set( id, { done, fail, again: here } ); worker.postMessage( ask ); } );

	}

	// --- picking the two ends -------------------------------------------------------------------------

	const ends = { from: null, to: null };
	let picking = 'to', plan = null, turn = 0, looked = 0;
	const hereNow = () => { const here = game.here() ?? driver; return { ...whereIs( here.east, here.north ), name: 'Your location' }; };
	const fromNow = () => ends.from ?? hereNow();

	function say( text, bad = false ) {

		sum.textContent = text;
		sum.classList.toggle( 'bad', bad );

	}

	function draw() {

		boxes.from.value = ends.from?.name ?? '';
		boxes.to.value = ends.to?.name ?? '';
		const going = !! trip && ends.to === trip.to && ! ends.from;
		begin.textContent = going ? 'Stop' : ends.from ? 'Go there and start' : 'Start';
		begin.classList.toggle( 'stop', going );
		begin.disabled = ! going && ! plan;
		// (A long way to fly: or straight there.)
		jump.hidden = going || plan?.why !== 'far';
		map()?.trip( ends.from || ends.to ? { from: ends.from, to: ends.to, line: going ? lineLeft() : plan?.line ?? null, point: going ? ! trip.far : !! plan?.point } : null );

	}

	async function work() {

		const mine = ++ turn;
		plan = null;
		draw();
		if ( ! ends.to ) return say( ends.from ? 'Now where to?' : ground ? 'Type a place or an address' : 'Type a place, or tap it on the map' );
		const from = fromNow();
		// No road, just the point: why is what the finder said of it, if it was asked.
		const point = ( words, why = null ) => {

			const metres = metresApart( from, ends.to );
			plan = { point: true, why, line: [ from, ends.to ], metres, from, to: ends.to };
			say( `${ longText( metres ) } in a straight line. ${ words }` );
			draw();

		};
		if ( ! ends.from && flying() ) return point( 'A blue beam marks it: fly there.' );
		if ( ! ends.from && afloat() ) return point( 'A blue beam marks it: sail or fly there.' );
		say( 'Finding the way…' );
		try {

			const way = await find( from, ends.to );
			if ( mine !== turn ) return;
			if ( way.why ) return point( `${ { far: 'Too far to drive', from: `No road near ${ ends.from ? 'the start' : 'you' }`, to: 'No road goes near it', way: 'No road goes all the way' }[ way.why ] }: fly or sail to the blue beam.`, way.why );
			plan = { ...way, from, to: ends.to };
			say( `${ longText( way.metres ) } · about ${ timeText( way.seconds ) } at the speed limits` );
			draw();

		} catch ( err ) {

			if ( mine !== turn ) return;
			console.info( 'City Drive: no way found', err?.message ?? err );
			point( 'The road map isn\'t answering, so here\'s a point to head for.', 'map' );

		}

	}

	function set( which, place ) {

		ends[ which ] = place;
		found.replaceChildren();
		looked ++;
		// (On to the other one, where it's still to be picked.)
		picking = which === 'from' && ! ends.to ? 'to' : which;
		mark();
		work();

	}

	const mark = () => { for ( const which in boxes ) boxes[ which ].closest( 'label' ).classList.toggle( 'on', which === picking ); };

	async function look( which ) {

		const text = boxes[ which ].value.trim(), mine = ++ looked;
		if ( text === ( ends[ which ]?.name ?? '' ) ) return;
		if ( ! text ) return set( which, null );
		const pair = text.match( /^(-?\d+(?:\.\d+)?)\s*[, ]\s*(-?\d+(?:\.\d+)?)$/ );
		if ( pair && Math.abs( + pair[ 1 ] ) <= 85 && Math.abs( + pair[ 2 ] ) <= 180 ) return set( which, { lat: + pair[ 1 ], lon: + pair[ 2 ], name: text } );
		const note = words => found.replaceChildren( Object.assign( document.createElement( 'p' ), { textContent: words } ) );
		// Google's own search box first (trip-google.js); where it can't be had, OpenStreetMap's answers.
		// (Not Google's from /api/search: those may not be used with a map that isn't Google's.)
		const near = hereNow();
		note( 'Looking…' );
		// (Named by what was typed: nothing of Google's is copied out but where it is.)
		const google = await findOnGoogle( { holder: found, text, near, visit: visit(), current: () => mine === looked, pick: ( lat, lon ) => set( which, { lat, lon, name: text.slice( 0, 60 ) } ) } );
		if ( google || mine !== looked ) return;
		note( 'Looking…' );
		const res = await fetch( `/api/search?${ new URLSearchParams( { q: text, open: '1', near: `${ near.lat.toFixed( 1 ) },${ near.lon.toFixed( 1 ) }` } ) }`, { headers: { Accept: 'application/json' } } ).catch( () => null );
		const body = res && /json/.test( res.headers.get( 'Content-Type' ) ?? '' ) ? await res.json().catch( () => null ) : null;
		if ( mine !== looked ) return;
		if ( res?.status === 429 ) return note( 'Lots of people are searching. Try again in a moment.' );
		if ( ! res?.ok || ! Array.isArray( body?.results ) ) return note( ground ? 'Search isn\'t answering. Try again in a moment.' : 'Search isn\'t answering. Tap the place on the map instead.' );
		if ( ! body.results.length ) return note( 'Nothing found by that name. Try it with its city' + ( ground ? '.' : ', or tap it on the map.' ) );
		found.replaceChildren( ...body.results.slice( 0, 5 ).map( ( { lat, lon, name } ) => {

			const button = Object.assign( document.createElement( 'button' ), { type: 'button', textContent: name } );
			button.addEventListener( 'click', () => set( which, { lat, lon, name: String( name ).split( ',' ).slice( 0, /^\d+\w?$/.test( String( name ).split( ',' )[ 0 ].trim() ) ? 2 : 1 ).join( '' ).slice( 0, 60 ) } ) );
			return button;

		} ), Object.assign( document.createElement( 'p' ), { textContent: 'Search © OpenStreetMap contributors' } ) );

	}

	panel.addEventListener( 'submit', e => { e.preventDefault(); const which = document.activeElement === boxes.from ? 'from' : document.activeElement === boxes.to ? 'to' : picking; look( which ); } );
	// (Typing here isn't driving.)
	for ( const type of [ 'keydown', 'keyup' ] ) panel.addEventListener( type, e => {

		// (A key held from the drive and let go of here, the drive's to know of.)
		if ( type === 'keydown' || ! ground ) e.stopPropagation();
		if ( type === 'keydown' && e.key === 'Escape' ) { document.activeElement?.blur(); show( false ); }

	} );
	for ( const which in boxes ) {

		boxes[ which ].addEventListener( 'focus', () => { picking = which; mark(); boxes[ which ].select(); } );
		// (Emptied: back to where you are, or to nowhere.)
		boxes[ which ].addEventListener( 'change', () => { if ( ! boxes[ which ].value.trim() && ends[ which ] ) set( which, null ); } );

	}

	// Back to starting from where you are.
	panel.querySelector( '.mine' ).addEventListener( 'click', e => { e.currentTarget.blur(); boxes.from.value = ''; set( 'from', null ); } );
	jump.addEventListener( 'click', () => {

		const { to } = ends;
		jump.blur();
		openMap( false );
		stats.add( metric, 'route_go' );
		goTo( to, 450 );

	} );
	panel.querySelector( '.swap' ).addEventListener( 'click', () => {

		const { from, to } = ends;
		ends.from = to;
		ends.to = from ?? hereNow();
		if ( ! from ) ends.to.name = 'Where you were';
		found.replaceChildren();
		work();

	} );
	panel.querySelector( '.shut' ).addEventListener( 'click', () => show( false ) );
	begin.addEventListener( 'click', () => {

		begin.blur();
		if ( trip && begin.classList.contains( 'stop' ) ) { stop(); ends.to = null; return void work(); }
		if ( ! plan ) return;
		const { from } = ends, chosen = plan;
		openMap( false );
		stats.add( metric, 'route_go' );
		ends.from = null;
		const more = { to: `${ chosen.to.lat.toFixed( 5 ) },${ chosen.to.lon.toFixed( 5 ) }`, toname: chosen.to.name };
		// (A city of its own file, Vancouver's or Los Angeles', ends at its edge: a way that goes past it is
		// driven in the same streets built as a place, which carry on.)
		if ( of.data.id !== 'place' && placed( chosen.line ).some( ( { east, north } ) => ! built( east, north ) ) ) return buildAt( { lat: chosen.from.lat, lon: chosen.from.lon, name: from?.name ?? of.spec?.name }, more );
		// (Too far off to be put down there: a new place, and the trip begins once it's built.)
		if ( from ) goTo( from, 450, more );

		start( chosen.to, chosen );

	} );

	// The panel on the map: with a spot already picked there, that's where to.
	function show( open = panel.hidden, to = null ) {

		panel.hidden = ! open;
		$( 'bigmap' )?.classList.toggle( 'tripping', open );
		found.replaceChildren();
		looked ++;
		if ( ! open ) { turn ++; map()?.trip( trip ? { to: trip.to, line: lineLeft(), point: ! trip.far } : null ); return; }
		stats.add( metric, 'route' );
		ends.from = null;
		ends.to = to ?? trip?.to ?? null;
		picking = 'to';
		mark();
		if ( trip && ! to ) { plan = null; draw(); say( `${ longText( trip.left ) } to go` ); } else work();

	}

	// --- driving it -----------------------------------------------------------------------------------

	let trip = null, of = null, pending = ground ? null : tripIn( location.search );
	const trail = makeTrail( BLUE, ground?.lift ), beam = makeBeam( BLUE );
	trail.mesh.name = 'trip-trail';
	beam.name = 'trip-beam';
	scene.add( trail.mesh, beam );

	const placed = spots => spots.map( ( { lat, lon } ) => { const [ east, north ] = spotOf( lat, lon ); return { east, north, h: null, name: '', fork: true }; } );
	const lineLeft = () => {

		if ( ! trip ) return null;
		const here = game.here() ?? driver, rest = trip.far && trip.on ? trip.far.slice( trip.on.k + 1 ) : [ trip.spot ];
		return [ here, ...rest ].map( ( { east, north } ) => whereIs( east, north ) );

	};

	function start( to, way = null ) {

		const [ east, north ] = spotOf( to.lat, to.lon );
		trip = { to, spot: { east, north }, far: null, on: null, seconds: 0, metres: 0, sure: Infinity, driven: 0, way: null, at: null, near: null, whole: false, point: !! way?.point, turns: [], next: null, left: metresApart( hereNow(), to ), rest: 0, wait: 0, off: 0, drawn: 0, asking: false, askAgain: 0, squares: - 1 };
		// (No road to it, looked for a moment ago: not at once again. On the water it wasn't, so on landing it is.)
		if ( way?.point ) trip.askAgain = way.why ? 40 : 0; else if ( way ) lay( way );
		onStart();

	}

	function lay( { line: spots, metres, seconds, sure } ) {

		const here = game.here() ?? driver;
		// (From street to street: not over the lawn to the door.)
		const far = placed( ground && spots.length > 3 ? spots.slice( 1, - 1 ) : spots );
		Object.assign( trip, { far, farTurns: [], metres, seconds, sure, wait: 0, way: null, near: null } );
		if ( trip.far.length < 2 ) trip.far = null;
		if ( trip.far ) trip.farTurns = turnsOn( trip.far );
		trip.on = trip.far && along( trip.far, here.east, here.north, 0, 1e9 );
		trip.whole = false;
		trip.point = ! trip.far;

	}

	// All of it again, from where the car is now.
	async function again() {

		const mine = trip;
		mine.asking = true;
		mine.askAgain = 12;
		try {

			const way = await find( hereNow(), mine.to );
			if ( mine !== trip ) return;
			if ( way.why ) { mine.askAgain = 40; mine.point ||= ! mine.far; } else lay( way );

		} catch ( err ) {

			console.info( 'City Drive: no way found', err?.message ?? err );
			mine.askAgain = 30;
			mine.point ||= ! mine.far;

		} finally { mine.asking = false; }

	}

	function stop() {

		trip = null;
		line.hidden = true;
		trail.mesh.visible = beam.visible = false;
		if ( ! panel.hidden ) draw(); else map()?.trip( null );
		// (Opened again, or passed on, the address isn't a trip any more.)
		const query = new URLSearchParams( location.search );
		if ( ! query.has( 'to' ) ) return;
		query.delete( 'to' );
		query.delete( 'toname' );
		history.replaceState( null, '', `${ location.pathname }?${ query }` );

	}

	const built = ( east, north ) => { const half = ( of.data.size?.[ 0 ] ?? 0 ) / 2; return ( Math.abs( east ) < half && Math.abs( north ) < half ) || !! outskirts()?.under( east, north ); };

	// Down the streets that are there: to the end of it, or else to where the whole way leaves them.
	function local( here ) {

		trip.wait = 1.6;
		trip.off = 0;
		trip.squares = outskirts()?.ready.length ?? 0;
		trip.way = null;
		trip.whole = false;
		if ( ground || ! of.data.roads || afloat() ) return;
		const ways = streets(), { spot, far } = trip;
		let goal = null;
		// (Near enough the end to look for a way all along the streets that are built.)
		if ( built( spot.east, spot.north ) && Math.hypot( spot.east - here.east, spot.north - here.north ) < LOOK * 1.5 && ( ! far || leftOn( trip.on ) < LOOK * 1.6 ) ) goal = { spot, whole: true };
		else if ( far ) for ( const at of stretch( far, trip.on, LOOK, 40 ) ) {

			if ( ! built( at.east, at.north ) ) break;
			if ( at.s >= 60 && ways.off( at.east, at.north, 45 ) < 45 ) goal = { spot: at, whole: false };

		}

		// (By the same streets as the whole way, where it's as good as another.)
		const way = goal && ways.route( here, goal.spot, far && ( ( x, y ) => along( far, x, y, trip.on.k, 200 ).off > 25 ? 3 : 1 ) );
		if ( ! way ) return;
		// (Short of the end where a wall or the water's in the way of the last of it; short of anywhere else, no good.)
		const end = way.at( - 1 ), gap = Math.hypot( end.east - goal.spot.east, end.north - goal.spot.north );
		if ( gap > ( goal.whole ? 400 : 60 ) ) return;
		// (Off round by other streets, where one doesn't join up here: the map's own line, then.)
		if ( ! goal.whole && strays( way ) ) return;
		Object.assign( trip, { way, whole: goal.whole, turns: turnsOn( way ).filter( ( { k } ) => goal.whole || Math.hypot( way[ k ].east - end.east, way[ k ].north - end.north ) > 60 ), at: along( way, here.east, here.north, 0, 1e9 ), rest: goal.whole ? 0 : Math.max( 0, leftOn( trip.on ) - goal.spot.s ) } );

	}

	// Whether a way down the streets leaves the whole one, once it's on it.
	function strays( way ) {

		let on = false, k = trip.on.k;
		return way.some( ( { east, north } ) => {

			const at = along( trip.far, east, north, k, 200 );
			k = at.k;
			on ||= at.off < 40;
			return on && at.off > 75;

		} );

	}

	// (Made again only once it's further off than the way itself: a car in a field is far from both.)
	// The whole way's next stretch, its ground looked for a few spots a frame, as far as it's been found.
	function laid( here ) {

		if ( ! trip.near || trip.near.at.off > Math.max( OFF, trip.on.off + 8 ) || trip.near.at.left < AHEAD && trip.on.left > trip.near.at.left + 60 ) {

			const next = ground.prepare( stretch( trip.far, trip.on, AHEAD * 2, 6 ) );
			if ( next.length < 2 ) return [];
			trip.near = { way: next, at: along( next, here.east, here.north, 0, 1e9 ) };

		} else trip.near.at = along( trip.near.way, here.east, here.north, trip.near.at.k );

		ground.lay( trip.near.way, trip.near.at.k, here );
		const spots = stretch( trip.near.way, trip.near.at, AHEAD, EVERY ), end = spots.findIndex( spot => spot.h === null );
		return end < 0 ? spots : spots.slice( 0, end );

	}

	const leftOn = on => on?.left ?? 0;
	const flying = () => driver.active && ( !! driver.aircraft?.on || !! driver.flying );

	function follow( dt, here ) {

		const { spot } = trip, air = flying(), away = Math.hypot( spot.east - here.east, spot.north - here.north );
		trip.wait -= dt;
		trip.askAgain -= dt;
		if ( trip.far ) {

			trip.on = along( trip.far, here.east, here.north, trip.on.k, 200 );
			trip.driven = trip.metres - trip.on.left;

		}

		// The whole of it: none yet, well off it, or on to where only the bigger roads were looked at.
		if ( ! air && ! afloat() && ! trip.asking && trip.askAgain <= 0 && away < FURTHEST && ( ! trip.far || ( trip.on.off > ( ground ? OFF : LOST ) && ! trip.whole ) || ( trip.driven > trip.sure - LOOK - 500 && trip.on.left > LOOK * 2 ) ) ) again();
		if ( trip.way ) {

			trip.at = along( trip.way, here.east, here.north, trip.at.k );
			trip.off = trip.at.off > OFF && ! air ? trip.off + dt : 0;

		}

		const more = ( outskirts()?.ready.length ?? 0 ) !== trip.squares;
		if ( trip.wait <= 0 && ! air && ! trip.point && ( ! trip.way || trip.off > 0.6 || ( ! trip.whole && trip.at.left < AGAIN && ( more || trip.at.left < AGAIN / 2 ) ) ) ) local( here );

		// What's drawn on the road: that, or where there's none the whole way as the map has it.
		const way = trip.way ?? trip.far, at = trip.way ? trip.at : trip.on;
		trip.left = air || ! at ? away : Math.max( away, at.left + ( trip.way ? trip.rest : 0 ) );
		const spots = ground && trip.far && ! air ? laid( here ) : null;
		if ( ( trip.drawn -= dt ) <= 0 ) {

			trip.drawn = 0.15;
			trail.mesh.visible = !! way && ! air && ! afloat() && at.left > 8;
			if ( trail.mesh.visible ) trail.draw( spots ?? stretch( way, at, AHEAD, EVERY ), at.left, ( e, n ) => of.heightAt( e, n ) );
			// (Further off than can be seen, it stands on the way there; and it's as wide as it needs to be to show.)
			const near = Math.min( 1, BEAM_FAR / Math.max( away, 1 ) ), east = here.east + ( spot.east - here.east ) * near, north = here.north + ( spot.north - here.north ) * near;
			beam.visible = true;
			beam.position.set( - east, of.heightAt( east, north ) || 0, north );
			beam.scale.set( Math.max( 1, away * near / 700 ), 1, Math.max( 1, away * near / 700 ) );

		}

		trail.flow( dt );
		tell( here, air, way, at );
		const end = ( ground && trip.far?.at( - 1 ) ) || ( trip.whole && trip.way?.at( - 1 ) );
		if ( air ? away < THERE_AIR : Math.abs( here.speed ?? 0 ) < 60 && ( away < ( afloat() ? THERE_BOAT : THERE ) || ( end && Math.hypot( end.east - here.east, end.north - here.north ) < BESIDE ) ) ) {

			const { name } = trip.to;
			stop();
			stats.add( metric, 'route_done' );
			hud.flash?.( `You're there: ${ name }` );

		}

	}

	// --- the line at the top --------------------------------------------------------------------------

	const awayFrom = here => Math.hypot( trip.spot.east - here.east, trip.spot.north - here.north );
	let shown = '';
	function tell( here, air, way, at ) {

		let icon = 'on', text = '', count = '', aim = 0;
		if ( air || afloat() || ! way ) {

			text = air ? 'Fly to the blue beam' : afloat() ? 'Go to the blue beam' : trip.point || awayFrom( here ) > FURTHEST ? `Fly there: ${ document.body.classList.contains( 'touch' ) ? 'tap ✈' : 'press T' }` : 'Finding the way…';
			// (The arrow points at it.)
			aim = Math.round( ( Math.atan2( trip.spot.east - here.east, trip.spot.north - here.north ) * 180 / Math.PI - ( here.heading ?? 0 ) ) / 5 ) * 5;

		}
		else {

			const next = ( trip.way ? trip.turns : trip.farTurns ).find( t => t.k > at.k );
			let to = 0;
			if ( next ) { to = Math.hypot( way[ at.k + 1 ].east - way[ at.k ].east, way[ at.k + 1 ].north - way[ at.k ].north ) - at.s; for ( let k = at.k + 1; k < next.k; k ++ ) to += Math.hypot( way[ k + 1 ].east - way[ k ].east, way[ k + 1 ].north - way[ k ].north ); }
			const a = way[ at.k ], b = way[ at.k + 1 ], heading = Math.atan2( b.east - a.east, b.north - a.north ) * 180 / Math.PI - ( here.heading ?? 0 );
			// (Set off, or gone past it, facing the wrong way.)
			if ( Math.cos( heading * Math.PI / 180 ) < - 0.6 && at.off < OFF ) { icon = 'back'; text = 'Turn round'; }
			else if ( next ) { icon = `${ next.how }-${ next.side }`; text = turnText( next ); count = longText( Math.max( 10, to ) ); }
			else if ( trip.whole || ground ) text = 'Straight on to the end';
			else text = way[ at.k + 1 ].name ? `Stay on ${ way[ at.k + 1 ].name }` : 'Follow the blue line';

		}

		const all = `${ longText( trip.left ) }${ trip.far && ! air && trip.metres ? ` · ${ timeText( trip.seconds * trip.left / trip.metres ) }` : '' } · ${ trip.to.name }`;
		if ( line.hidden ) line.hidden = false;
		const said = `${ icon }|${ text }|${ count }|${ all }|${ aim }`;
		if ( said === shown ) return;
		shown = said;
		line.dataset.turn = icon;
		line.style.setProperty( '--aim', `${ aim }deg` );
		line.querySelector( '.what' ).textContent = text;
		line.querySelector( '.count' ).textContent = count;
		line.querySelector( '.all' ).textContent = all;

	}

	// --- on the small map, and the plain chart --------------------------------------------------------

	function stroke( g, put, spots, point = false ) {

		g.save();
		if ( point ) g.setLineDash( [ 2, 16 ] );
		g.lineJoin = g.lineCap = 'round';
		for ( const [ colour, wide ] of [ [ '#0b2f6b', 10 ], [ BLUE, 7 ] ] ) {

			g.beginPath();
			spots.forEach( ( { east, north }, i ) => g[ i ? 'lineTo' : 'moveTo' ]( ...put( east, north ) ) );
			g.strokeStyle = colour;
			g.lineWidth = wide;
			g.stroke();

		}

		g.restore();

	}

	function dot( g, x, y ) {

		g.save();
		g.beginPath();
		g.arc( x, y, 12, 0, Math.PI * 2 );
		g.fillStyle = BLUE;
		g.strokeStyle = '#ffffff';
		g.lineWidth = 3;
		g.fill();
		g.stroke();
		g.restore();

	}

	line.querySelector( 'button' ).addEventListener( 'click', e => { e.currentTarget.blur(); stop(); } );
	for ( const button of document.querySelectorAll( '[data-do="route"]' ) ) button.addEventListener( 'click', () => { button.blur(); openMap( true ); show( ground ? undefined : true ); } );

	return {
		start, stop, show, find,
		get on() { return !! trip; },
		get trip() { return trip; },
		get ends() { return ends; },
		get plan() { return plan; },
		get afloat() { return !! afloat(); },
		// Whether a tap on the map is one of the two ends, and that tap.
		get picking() { return ! panel.hidden; },
		pick( { lat, lon, name } ) { set( picking, { lat, lon, name: name ? `Spot ${ name.startsWith( 'near ' ) ? name : `in ${ name }` }` : 'Spot on the map' } ); },
		// The map's opened (or its real one has come): what's on it.
		onOpen() { if ( panel.hidden ) map()?.trip( trip ? { to: trip.to, line: lineLeft(), point: ! trip.far } : null ); else draw(); },
		// Every frame, driving or not.
		update( dt ) {

			const here = game.here();
			if ( of !== city() ) { of = city(); if ( trip ) stop(); }
			if ( ! here || ! of?.data?.origin ) { if ( ! line.hidden ) line.hidden = true; return; }
			if ( pending ) { const to = pending; pending = null; start( to ); }
			if ( trip ) follow( dt, here );

		},
		// On the small map: the way, and where it ends. put( east, north ) -> [ x, y ], side: its width (px).
		onMap( g, put, side ) {

			// (Being picked, on the plain chart: the two ends and the way between them.)
			if ( ! panel.hidden && ( plan || ends.from || ends.to ) && ! ( trip && ends.to === trip.to ) ) {

				stroke( g, put, plan ? placed( plan.line ) : [], plan?.point );
				for ( const end of [ ends.from, ends.to ] ) if ( end ) dot( g, ...put( ...spotOf( end.lat, end.lon ) ) );
				return;

			}

			if ( ! trip ) return;
			const here = game.here() ?? driver, rest = trip.on && trip.far ? stretch( trip.far, trip.on, trip.way ? 4000 : 6000, 25 ) : [];
			const near = trip.way ? trip.way.slice( trip.at.k + 1 ) : [];
			// (From where the streets' own line ends.)
			const spots = [ here, ...near, ...trip.way ? trip.whole ? [] : rest.filter( spot => spot.s > trip.at.left ) : rest ];
			stroke( g, put, spots );
			const [ x, y ] = put( trip.spot.east, trip.spot.north ), pull = Math.min( 1, ( side / 2 - 12 ) / Math.max( Math.abs( x - side / 2 ), Math.abs( y - side / 2 ), 1 ) );
			dot( g, side / 2 + ( x - side / 2 ) * pull, side / 2 + ( y - side / 2 ) * pull );

		},
	};

}
