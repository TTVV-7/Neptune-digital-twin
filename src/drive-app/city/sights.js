import { BufferAttribute, BufferGeometry, CanvasTexture, Color, CylinderGeometry, DoubleSide, Group, MathUtils, Mesh, MeshBasicMaterial, RepeatWrapping, RingGeometry, SRGBColorSpace, Vector3 } from 'three';
import './sights.css';
import { isTyping } from '../../walk.js';
import { BESIDE, FAR, NEAR, PAY, PAY_ALL, THERE, along, aroundUrl, awayText, createStamps, createWays, factsUrl, heightOver, pageUrl, pick, placeName, readAround, readFacts, stretch } from './sight-rules.js';

// City Drive's sights: the real places round you, wherever on Earth you are (sight-rules.js, from
// Wikipedia), each with a fact, and a way there.
//
// - I, or the Sights button: a look round from over the car, each sight's name where it stands, and a
//   card on the one you're looking at;
// - "Take me there": a pink line down the streets to it, a beam over it and how far there is to go;
// - reached (or just passed): a stamp, the fact, points, and the next one offered, so any city's a tour.
//
// Asked of Wikipedia once a drive has started, and again a few km on. With no answer there's a word to
// say so when it's opened, and nothing else is any different.

const STAMPS_KEY = 'world-drive.sights', JUMPED_KEY = 'world-drive.sights-jumped';
const PINK = 0xff3d81;
// After the drive's begun (s), and again this far from where it last asked (m).
const ASK_AFTER = 1.5, ASK_AGAIN = 2600;
// The line on the road: how far ahead (m), a spot every so many, half its width, and off the ground.
const AHEAD = 340, EVERY = 4, HALF = 1.15, LIFT = 0.16;
// Off the way by this much (m), it's found again, but no more often than this (s).
const OFF = 32, AGAIN = 1.6;
// How high over the ride the look round is from (m), and at most, over tall buildings.
const OVER = 42, OVER_MOST = 190;
const OFFER_FOR = 24, CARD_FOR = 13;

const storageOf = ( where, key ) => ( {
	get() { try { return globalThis[ where ].getItem( key ); } catch { return null; } },
	set( text ) { try { globalThis[ where ].setItem( key, text ); } catch { /* private mode */ } },
} );

/**
 * @param scene, camera, driver, hud, game the page's
 * @param city () => the city open, or null; outskirts () => the squares past it, or null
 * @param whereIs ( east, north ) => { lat, lon }; spotOf ( lat, lon ) => [ east, north ]
 * @param streetsAt ( east, north ) => { lines, east, north } the streets there (main.js), or null
 * @param afloat () => the ride's a boat now
 * @param goTo ( { lat, lon, name }, reach (m) ) => void, put down on a street there, or a new place built round it
 * @param named ( name ) => void, a place that had only its latitude and longitude for a name has one
 * @param resume () => void, on with the drive
 * @param stats the play stats
 * @param onGuide () => void: the player's asked to be taken to one
 * @param deeds deeds.js's: the landmarks' board
 * @param metric which of the play stats' it's counted under
 * @param ground how the real 3D Earth's differs (earth-tour.js), none of it the city's: overTop( here, way (°),
 *   least, most ) => how high to look round from; toward( sight, here ), as one's set off for; prepare( way ) =>
 *   the way as it's to be laid, and lay( way, piece, here ), each frame, looking for the ground under it
 * @param later () => whether the offer of them waits: a new player's first minute is the ram's (workshop.js)
 */
export function createSights( { scene, camera, driver, hud, game, city, outskirts, whereIs, spotOf, streetsAt, afloat, goTo, named, resume, stats, later = () => false, onGuide = () => {}, deeds = { landmark() {}, counted: () => true }, metric = 'city', ground = null } ) {

	const $ = id => document.getElementById( id );
	const view = $( 'sights' ), line = $( 'sight-way' ), card = $( 'sight-card' );
	const stamps = createStamps( storageOf( 'localStorage', STAMPS_KEY ) );
	const jumps = storageOf( 'sessionStorage', JUMPED_KEY );
	// Jumped to, not driven to: a stamp, but no points.
	const jumped = new Set( ( jumps.get() ?? '' ).split( ',' ).map( Number ) );

	// --- the sights here -----------------------------------------------------------------------------

	let of = null, list = [], facts = new Map(), state = 'idle', asked = null, since = 0, turn = 0, check = 0;

	function reset() {

		of = city();
		list = [];
		facts = new Map();
		state = 'idle';
		asked = null;
		since = 0;
		turn ++;
		ways = null;
		stop();
		offer = 0;
		card.hidden = true;

	}

	async function read( url ) {

		const res = await fetch( url, { signal: AbortSignal.timeout( 15000 ), referrerPolicy: 'no-referrer', credentials: 'omit' } );
		if ( ! res.ok ) throw new Error( `Wikipedia ${ res.status }` );
		return res.json();

	}

	async function load( here ) {

		const mine = ++ turn, first = asked === null, spot = { east: here.east, north: here.north };
		asked = spot;
		if ( ! list.length ) state = 'asking';
		try {

			const { lat, lon } = whereIs( spot.east, spot.north );
			let found = readAround( await read( aroundUrl( lat, lon, NEAR ) ) );
			if ( mine !== turn ) return;
			let sights = pick( found, spotOf, spot, { reach: NEAR } );
			if ( sights.length < 4 ) {

				found = readAround( await read( aroundUrl( lat, lon, FAR ) ) );
				if ( mine !== turn ) return;
				sights = pick( found, spotOf, spot, { reach: FAR } );

			}

			list = sights;
			state = list.length ? 'ready' : 'none';
			const name = placeName( found );
			if ( first && name ) named( name );
			if ( first && list.some( sight => ! stamps.has( sight.id ) ) ) offer = OFFER_FOR;
			const wanted = list.map( sight => sight.id ).filter( id => ! facts.has( id ) );
			if ( wanted.length ) for ( const [ id, fact ] of readFacts( await read( factsUrl( wanted ) ) ) ) facts.set( id, fact );
			if ( mine === turn && looking.on ) fillCard();

		} catch ( err ) {

			// (Nothing to do with the drive: said when the sights are opened, and asked again then.)
			if ( mine !== turn ) return;
			if ( ! list.length ) { state = 'failed'; asked = first ? null : asked; since = - 60; }
			console.info( 'No sights', err?.message ?? err );

		}

	}

	const factFor = sight => facts.get( sight.id ) ?? ( sight.about ? `${ sight.about }.` : '' );
	const seenHere = () => list.filter( sight => stamps.has( sight.id ) ).length;
	const awayFrom = ( sight, here ) => Math.hypot( sight.east - here.east, sight.north - here.north );
	const flying = () => driver.active && ( !! driver.aircraft?.on || !! driver.flying );
	const rideName = () => game.walking ? 'walk' : 'drive';

	// The nearest one you've not been to, or null.
	function nextOne( here ) {

		return list.filter( sight => ! stamps.has( sight.id ) ).sort( ( a, b ) => awayFrom( a, here ) - awayFrom( b, here ) )[ 0 ] ?? null;

	}

	// There: near the place itself, or on the street beside it (a park's or a stadium's middle may be a
	// long way from any).
	function reached( sight, here ) {

		const away = awayFrom( sight, here );
		if ( away < THERE ) return true;
		if ( away > 420 ) return false;
		if ( sight.beside === undefined ) {

			const at = streetsAt( sight.east, sight.north ), street = at?.lines.around( at.east, at.north, 400 )[ 0 ];
			// (Kept once the square it's in has its streets.)
			if ( ! at ) return false;
			sight.beside = street ? { east: sight.east + street.east - at.east, north: sight.north + street.north - at.north } : null;

		}

		const by = spot => !! spot && Math.hypot( spot.east - here.east, spot.north - here.north ) < BESIDE;
		// (Or where the line down the streets ends: it goes as near as cars can, which isn't always the
		// street nearest by.)
		return by( sight.beside ) || ( guide?.sight === sight && by( guide.way?.at( - 1 ) ) );

	}

	// Not on the landmarks' board yet (a stamp may be from before there was one). Jumped to, it isn't found.
	const uncounted = sight => ! jumped.has( sight.id ) && ! deeds.counted( sight.id );

	function arrive( sight, here ) {

		if ( uncounted( sight ) ) deeds.landmark( sight );
		const guided = guide?.sight.id === sight.id;
		if ( guided ) stop();
		if ( ! stamps.add( sight.id, sight.name ) ) return void ( guided && hud.flash?.( `${ sight.name }: you're there` ) );
		stats.add( metric, 'sight' );
		game.sfx?.play( 'discovery' );
		offer = 0;
		const seen = seenHere(), all = seen === list.length && list.length >= 4, paid = ! jumped.has( sight.id ) && driver.active;
		if ( paid ) driver.payTricks( [ { name: 'Sight reached', points: PAY }, ...( all ? [ { name: 'Every sight here', points: PAY_ALL } ] : [] ) ], { boost: false } );
		const next = nextOne( here );
		showStamp( sight, seen, next );
		// On a tour: straight on to the next.
		if ( guided && next ) start( next, true );

	}

	// --- the stamp -----------------------------------------------------------------------------------

	let cardLeft = 0;
	function showStamp( sight, seen, next ) {

		card.querySelector( 'b' ).textContent = sight.name;
		card.querySelector( '.fact' ).textContent = factFor( sight );
		card.querySelector( 'a' ).href = pageUrl( sight.id );
		card.querySelector( '.tally' ).textContent = seen === list.length ? `Every sight here seen · ${ stamps.size } on Earth` : `${ seen } of ${ list.length } here · ${ stamps.size } on Earth`;
		card.hidden = false;
		// (Drawn afresh, for its stamp to land again.)
		card.classList.remove( 'new' );
		void card.offsetWidth;
		card.classList.add( 'new' );
		cardLeft = CARD_FOR;
		if ( next && ! guide ) offer = Math.max( offer, CARD_FOR );

	}

	card.querySelector( '.shut' ).addEventListener( 'click', e => { e.currentTarget.blur(); card.hidden = true; } );

	// --- the way there -------------------------------------------------------------------------------

	let ways = null, known = new Set(), guide = null, offer = 0;
	const trail = makeTrail( undefined, ground?.lift ), beam = makeBeam();
	scene.add( trail.mesh, beam );

	// The streets there are now: the city's own, and each square past it as it comes.
	function streets() {

		if ( ! ways || known.size > 40 ) {

			ways = createWays( [ { roads: of.data.roads, lanes: of.data.lanes, names: namesOf( of.data ) } ] );
			known = new Set();

		}

		for ( const tile of outskirts()?.ready ?? [] ) {

			const key = `${ tile.i },${ tile.j }`;
			if ( known.has( key ) ) continue;
			known.add( key );
			ways.add( { roads: tile.roads, dx: tile.dx, dy: tile.dy, lanes: tile.lanes, names: tile.names } );

		}

		return ways;

	}

	function plan( here ) {

		guide.wait = AGAIN;
		guide.at = null;
		guide.way = of?.data?.roads && ! afloat() ? streets().route( here, guide.sight.beside ?? guide.sight ) : null;
		guide.squares = outskirts()?.ready.length ?? 0;
		if ( ! guide.way ) return;
		if ( ground ) guide.way = ground.prepare( guide.way );
		const end = guide.way.at( - 1 );
		guide.gap = Math.hypot( end.east - guide.sight.east, end.north - guide.sight.north );
		guide.at = along( guide.way, here.east, here.north, 0, 1e9 );

	}

	function start( sight, quietly = false ) {

		const here = game.here() ?? driver;
		guide = { sight, way: null, at: null, gap: 0, squares: 0, wait: 0, off: 0, drawn: 0 };
		offer = 0;
		ground?.toward( sight, here );
		plan( here );
		if ( ! quietly ) { stats.add( metric, 'sight_go' ); onGuide(); }

	}

	function stop() {

		guide = null;
		trail.mesh.visible = beam.visible = false;

	}

	// The way's next stretch, as far as its ground's been found.
	function ahead() {

		const spots = stretch( guide.way, guide.at, AHEAD, EVERY );
		const end = ground ? spots.findIndex( spot => spot.h === null ) : - 1;
		return end < 0 ? spots : spots.slice( 0, end );

	}

	const facing = new Vector3();
	function follow( dt, here ) {

		const { sight } = guide, away = awayFrom( sight, here ), air = flying();
		guide.wait -= dt;
		if ( guide.way ) {

			guide.at = along( guide.way, here.east, here.north, guide.at.k );
			guide.off = guide.at.off > OFF && ! air ? guide.off + dt : 0;

		}

		// Off it, or a way that stopped short and there's more of the streets now: found again.
		const more = guide.squares !== ( outskirts()?.ready.length ?? 0 ) && ( ! guide.way || guide.gap > 160 );
		if ( guide.wait <= 0 && ! air && ( guide.off > 0.6 || more ) ) plan( here );
		if ( guide.way && ! air ) ground?.lay( guide.way, guide.at.k, here );
		if ( ( guide.drawn -= dt ) <= 0 ) {

			guide.drawn = 0.15;
			trail.mesh.visible = !! guide.way && ! air && ! afloat() && guide.at.left > 12;
			if ( trail.mesh.visible ) trail.draw( ahead(), guide.at.left, ( e, n ) => of.heightAt( e, n ) );
			beam.visible = true;
			beam.position.set( - sight.east, of.heightAt( sight.east, sight.north ) || 0, sight.north );

		}

		trail.flow( dt );
		const left = guide.way && ! air ? guide.at.left + guide.gap : away;
		// Which way to go next, from where you're looking: down the line, or straight there.
		const to = guide.way && ! air ? stretch( guide.way, guide.at, 60, 30 ).at( - 1 ) ?? sight : sight;
		camera.getWorldDirection( facing );
		const way = Math.atan2( to.east - here.east, to.north - here.north ) - Math.atan2( - facing.x, facing.z );
		say( 'guide', sight.name, awayText( Math.max( left, away ) ), way );

	}

	// --- the line at the top -------------------------------------------------------------------------

	let shown = '';
	function say( kind, what = '', count = '', way = 0 ) {

		if ( line.hidden === !! kind ) line.hidden = ! kind;
		if ( kind === 'guide' ) line.querySelector( '.arrow' ).style.rotate = `${ Math.round( way * 180 / Math.PI ) }deg`;
		const text = `${ kind }|${ what }|${ count }`;
		if ( text === shown ) return;
		shown = text;
		line.dataset.kind = kind ?? '';
		line.querySelector( '.what' ).textContent = what;
		line.querySelector( '.count' ).textContent = count;
		const button = line.querySelector( 'button' );
		button.textContent = kind !== 'guide' ? 'Show me' : document.body.classList.contains( 'touch' ) ? '✕' : 'Stop';
		button.setAttribute( 'aria-label', kind === 'guide' ? 'Stop taking me there' : 'The sights round here' );
		button.title = kind === 'guide' ? 'Stop taking me there' : 'The sights round here (I)';

	}

	line.querySelector( 'button' ).addEventListener( 'click', e => {

		e.currentTarget.blur();
		if ( guide ) stop();
		else open();

	} );

	// --- the look round ------------------------------------------------------------------------------

	const looking = { on: false, since: 0, yaw: 0, to: 0, pitch: 0, k: 0, order: [], labels: [], here: null, from: new Vector3(), ground: 0, held: false };
	const tags = view.querySelector( '.tags' );
	const bearing = ( sight, here ) => ( Math.atan2( sight.east - here.east, sight.north - here.north ) * 180 / Math.PI + 360 ) % 360;
	const turnTo = ( from, to ) => MathUtils.euclideanModulo( to - from + 180, 360 ) - 180;

	function open() {

		const here = game.here();
		if ( looking.on || ! here || ! of ) return;
		if ( state !== 'ready' ) {

			if ( state === 'failed' || state === 'idle' ) load( here );
			return void hud.flash?.( state === 'none' ? 'No sights on the map round here' : 'Looking up the sights…' );

		}

		// Round the compass, from the one being gone to, or else the best not been to.
		const best = guide?.sight ?? list.find( sight => ! stamps.has( sight.id ) ) ?? list[ 0 ];
		const order = list.some( sight => sight.id === best.id ) ? [ ...list ] : [ best, ...list ];
		order.sort( ( a, b ) => ( bearing( a, here ) - bearing( best, here ) + 360 ) % 360 - ( bearing( b, here ) - bearing( best, here ) + 360 ) % 360 );
		Object.assign( looking, { on: true, since: 0, order, k: Math.max( 0, order.findIndex( sight => sight.id === best.id ) ), here: { east: here.east, north: here.north }, held: false, ground: Math.max( here.y ?? - Infinity, of.heightAt( here.east, here.north ) ) } );
		camera.getWorldDirection( facing );
		looking.yaw = Math.atan2( - facing.x, facing.z ) * 180 / Math.PI;
		looking.pitch = looking.tall = 0;
		looking.from.copy( camera.position );
		game.pause();
		if ( $( 'menu' ) ) $( 'menu' ).hidden = true;
		document.body.classList.add( 'sighting' );
		view.hidden = false;
		view.querySelector( '.place' ).textContent = of.spec.name;
		view.querySelector( '.tally' ).textContent = `${ seenHere() } of ${ list.length } sights seen here · ${ stamps.size } on Earth`;
		looking.labels = order.map( ( sight, k ) => {

			const box = document.createElement( 'button' );
			box.type = 'button';
			box.tabIndex = - 1;
			box.append( Object.assign( document.createElement( 'b' ), { textContent: sight.name } ), Object.assign( document.createElement( 'span' ), { textContent: `${ awayText( awayFrom( sight, here ) ) }${ sight.door ? ' · drive in' : '' }${ stamps.has( sight.id ) ? ' · seen' : '' }` } ), document.createElement( 'i' ) );
			box.classList.toggle( 'seen', stamps.has( sight.id ) );
			box.addEventListener( 'click', () => choose( k ) );
			box.hidden = true;
			return { box, sight, y: Math.max( of.lowest ?? 0, of.heightAt( sight.east, sight.north ) || 0 ) + 30, at: null, wide: 0 };

		} );
		tags.replaceChildren( ...looking.labels.map( label => label.box ) );
		choose( looking.k );
		stats.add( metric, 'sights' );

	}

	function choose( k ) {

		looking.k = MathUtils.euclideanModulo( k, looking.order.length );
		looking.to = bearing( looking.order[ looking.k ], looking.here );
		looking.high = ( ground?.overTop ?? ( ( ...over ) => heightOver( [ of, ...outskirts()?.ready ?? [] ], ...over ) ) )( looking.here, looking.to, looking.ground + OVER, looking.ground + OVER_MOST );
		looking.held = false;
		looking.labels.forEach( ( label, i ) => label.box.classList.toggle( 'on', i === looking.k ) );
		fillCard();

	}

	function fillCard() {

		const sight = looking.order[ looking.k ];
		view.querySelector( '.which' ).textContent = `${ awayText( awayFrom( sight, looking.here ) ) } away${ sight.door ? ' · drive right in' : '' }${ stamps.has( sight.id ) ? ' · seen' : '' }`;
		view.querySelector( 'h2' ).textContent = sight.name;
		view.querySelector( '.fact' ).textContent = factFor( sight );
		view.querySelector( '.from a' ).href = pageUrl( sight.id );

	}

	function close( { on = true } = {} ) {

		if ( ! looking.on ) return;
		looking.on = false;
		view.hidden = true;
		tags.replaceChildren();
		looking.labels = [];
		document.body.classList.remove( 'sighting' );
		if ( on ) resume();

	}

	function take() {

		const sight = looking.order[ looking.k ];
		close();
		start( sight );
		hud.flash?.( afloat() || flying() ? `${ sight.name }: head for the pink beam` : `Follow the pink line to ${ sight.name }` );

	}

	function jump() {

		const sight = looking.order[ looking.k ];
		jumped.add( sight.id );
		jumps.set( [ ...jumped ].filter( Boolean ).slice( - 60 ).join( ',' ) );
		stats.add( metric, 'sight_go' );
		close();
		if ( guide ) stop();
		const { lat, lon } = sight.door ?? sight;
		goTo( { lat, lon, name: sight.name }, 450 );

	}

	const at = new Vector3(), aim = new Vector3();
	function look( dt ) {

		looking.since += dt;
		if ( ! looking.held ) {

			const off = turnTo( looking.yaw, looking.to );
			looking.yaw += off * ( 1 - Math.exp( - dt * 3.2 ) );
			looking.pitch *= Math.exp( - dt * 3 );

		}

		const up = MathUtils.smootherstep( looking.since, 0, 1.3 ), yaw = looking.yaw * Math.PI / 180, { east, north } = looking.here;
		// (Up over the buildings that way, and down again where there are none.)
		looking.tall = looking.tall ? looking.tall + ( looking.high - looking.tall ) * ( 1 - Math.exp( - dt * 3.2 ) ) : looking.high;
		camera.position.set( - east, looking.tall, north );
		if ( up < 1 ) camera.position.lerpVectors( looking.from, camera.position, up );
		aim.set( - ( east + Math.sin( yaw ) * 100 ), camera.position.y - 9 + looking.pitch, north + Math.cos( yaw ) * 100 );
		camera.up.set( 0, 1, 0 );
		camera.lookAt( aim );
		camera.updateMatrixWorld();
		place( dt );

	}

	// Each name over where it stands, its stem down to the spot; one that would lie over another goes up
	// a line. The one chosen is put first, then the nearest.
	function place( dt ) {

		const taken = [], top = 84, low = innerHeight * ( innerHeight < 480 ? 0.42 : 0.5 );
		const ranked = [ ...looking.labels ].sort( ( a, b ) => ( b.sight.id === looking.order[ looking.k ].id ) - ( a.sight.id === looking.order[ looking.k ].id ) || awayFrom( a.sight, looking.here ) - awayFrom( b.sight, looking.here ) );
		for ( const label of ranked ) {

			at.set( - label.sight.east, label.y, label.sight.north ).project( camera );
			const x = ( at.x + 1 ) / 2 * innerWidth, foot = MathUtils.clamp( ( 1 - at.y ) / 2 * innerHeight, top + 60, low + 30 );
			let seen = at.z < 1 && Math.abs( at.x ) < 1 && looking.since > 0.7;
			if ( seen ) {

				if ( label.box.hidden ) { label.box.hidden = false; label.wide = label.box.offsetWidth; label.at = null; }
				let y = Math.min( foot - 34, low );
				const half = label.wide / 2 + 6;
				while ( y > top && taken.some( box => Math.abs( box.x - x ) < box.half + half && Math.abs( box.y - y ) < 44 ) ) y -= 8;
				seen = y > top;
				if ( seen ) {

					taken.push( { x, y, half } );
					label.at = label.at === null ? y : label.at + ( y - label.at ) * ( 1 - Math.exp( - dt * 10 ) );
					label.box.style.transform = `translate( ${ x.toFixed( 1 ) }px, ${ label.at.toFixed( 1 ) }px ) translate( -50%, -100% )`;
					label.box.style.setProperty( '--stem', `${ Math.max( 6, foot - label.at ).toFixed( 0 ) }px` );

				}

			}

			if ( ! seen && ! label.box.hidden ) label.box.hidden = true;

		}

	}

	const press = ( name, act ) => view.querySelector( name ).addEventListener( 'click', e => { e.currentTarget.blur(); act(); } );
	press( '.close', () => close() );
	press( '.prev', () => choose( looking.k - 1 ) );
	press( '.next', () => choose( looking.k + 1 ) );
	press( '.take', take );
	press( '.jump', jump );
	const button = document.querySelector( '[data-do="sights"]' );
	button?.addEventListener( 'click', () => { button.blur(); open(); } );
	const KEYS = { KeyI: () => close(), Escape: () => close(), Enter: take, Space: take, ArrowLeft: () => choose( looking.k - 1 ), KeyA: () => choose( looking.k - 1 ), ArrowRight: () => choose( looking.k + 1 ), KeyD: () => choose( looking.k + 1 ) };
	addEventListener( 'keydown', e => {

		if ( e.metaKey || e.ctrlKey || e.altKey ) return;
		if ( looking.on ) {

			if ( ! KEYS[ e.code ] ) return;
			// (Its link, reached by Tab, is still a link.)
			if ( e.code === 'Enter' && e.target.closest?.( 'a, button' ) ) return;
			e.preventDefault();
			e.stopImmediatePropagation();
			if ( ! e.repeat ) KEYS[ e.code ]();

		} else if ( e.code === 'KeyI' && ! e.repeat && ! isTyping( e ) && game.here() && $( 'bigmap' )?.hidden !== false && ! document.querySelector( 'dialog[open]' ) ) open();

	}, true );

	// Turned by a drag; let go, it stays there till another's chosen.
	let finger = null;
	view.addEventListener( 'pointerdown', e => {

		if ( finger || e.target.closest( 'button, .card' ) ) return;
		view.setPointerCapture( e.pointerId );
		finger = { id: e.pointerId, x: e.clientX, y: e.clientY };
		looking.held = true;

	} );
	view.addEventListener( 'pointermove', e => {

		if ( e.pointerId !== finger?.id ) return;
		looking.yaw -= ( e.clientX - finger.x ) * 0.18;
		looking.pitch = MathUtils.clamp( looking.pitch + ( e.clientY - finger.y ) * 0.25, - 40, 45 );
		Object.assign( finger, { x: e.clientX, y: e.clientY } );

	} );
	for ( const type of [ 'pointerup', 'pointercancel' ] ) view.addEventListener( type, e => { if ( e.pointerId === finger?.id ) finger = null; } );

	return {
		open, close, look, start, stop,
		// The streets built now, as a graph (trips.js goes by them too).
		get ways() { return streets(); },
		get on() { return looking.on; },
		get list() { return list; },
		get state() { return state; },
		get guide() { return guide; },
		get stamps() { return stamps; },
		// While one's being gone to (or offered), the other goals wait their turn.
		get busy() { return !! guide || offer > 0 && ! later(); },
		// Every frame, driving or not.
		update( dt ) {

			if ( of !== city() ) reset();
			const here = game.here();
			if ( ! here || ! of?.data?.origin || looking.on ) {

				if ( ! line.hidden ) line.hidden = true;
				if ( ! card.hidden && ! looking.on ) card.hidden = true;
				return;

			}

			since += dt;
			if ( since > ASK_AFTER && ( ! asked || ( state !== 'asking' && Math.hypot( asked.east - here.east, asked.north - here.north ) > ASK_AGAIN ) ) ) { since = 0; load( here ); }
			if ( ! card.hidden && ( cardLeft -= dt ) <= 0 ) card.hidden = true;
			if ( ( check -= dt ) <= 0 ) {

				check = 0.4;
				// (Flown over isn't been to; nor is where you were put down till you've set off.)
				if ( ! flying() && Math.abs( here.speed ) > 1 ) {

					const all = guide && ! list.some( sight => sight.id === guide.sight.id ) ? [ guide.sight, ...list ] : list;
					const there = all.find( sight => ( ! stamps.has( sight.id ) || uncounted( sight ) || guide?.sight.id === sight.id ) && reached( sight, here ) );
					if ( there ) arrive( there, here );

				}

			}

			if ( guide ) follow( dt, here );
			else if ( offer > 0 && list.length && ! later() ) {

				offer -= dt;
				const left = list.length - seenHere();
				say( left ? 'offer' : null, `${ left } sight${ left === 1 ? '' : 's' } to ${ rideName() } to` );

			} else say( null );

		},
		// On the small map: the way as a line, and a dot for each sight. put( east, north ) -> [ x, y ] in
		// the canvas, side: its width (px).
		onMap( g, put, side ) {

			if ( ! list.length ) return;
			g.save();
			g.lineJoin = g.lineCap = 'round';
			if ( guide?.way ) {

				g.beginPath();
				g.moveTo( ...put( game.here()?.east ?? driver.east, game.here()?.north ?? driver.north ) );
				for ( const spot of guide.way.slice( guide.at.k + 1 ) ) g.lineTo( ...put( spot.east, spot.north ) );
				g.strokeStyle = '#ff3d81';
				g.lineWidth = 7;
				g.stroke();

			}

			g.strokeStyle = '#11161c';
			g.lineWidth = 2.5;
			for ( const sight of guide && ! list.includes( guide.sight ) ? [ ...list, guide.sight ] : list ) {

				let [ x, y ] = put( sight.east, sight.north );
				const mine = guide?.sight.id === sight.id, most = side / 2 - 12;
				if ( mine ) { const pull = Math.min( 1, most / Math.max( Math.abs( x - side / 2 ), Math.abs( y - side / 2 ), 1 ) ); x = side / 2 + ( x - side / 2 ) * pull; y = side / 2 + ( y - side / 2 ) * pull; }
				if ( x < 0 || y < 0 || x > side || y > side ) continue;
				g.beginPath();
				g.arc( x, y, mine ? 12 : 7, 0, Math.PI * 2 );
				g.fillStyle = stamps.has( sight.id ) && ! mine ? '#8b97a5' : '#ff3d81';
				g.fill();
				g.stroke();

			}

			g.restore();

		},
	};

}

// A city's street names: its own signs' where it has them (new-york-kerb.js), or its corners'.
const namesOf = ( { names, street } ) => names ?? street?.names ?? null;

// The line on the road: a strip along the street with arrow heads down it, clear at both ends.
export function makeTrail( colour = '#ff3d81', lift = LIFT ) {

	const most = Math.ceil( AHEAD / EVERY ) + 2, places = new Float32Array( most * 6 ), colors = new Float32Array( most * 8 ).fill( 1 ), uvs = new Float32Array( most * 4 ), index = [];
	for ( let i = 0; i + 1 < most; i ++ ) index.push( i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2 );
	const geometry = new BufferGeometry();
	geometry.setAttribute( 'position', new BufferAttribute( places, 3 ) );
	geometry.setAttribute( 'color', new BufferAttribute( colors, 4 ) );
	geometry.setAttribute( 'uv', new BufferAttribute( uvs, 2 ) );
	geometry.setIndex( index );
	const canvas = Object.assign( document.createElement( 'canvas' ), { width: 64, height: 128 } ), g = canvas.getContext( '2d' );
	g.fillStyle = colour;
	g.fillRect( 0, 0, 64, 128 );
	g.strokeStyle = '#ffffff';
	g.lineWidth = 13;
	g.lineJoin = 'round';
	g.beginPath();
	g.moveTo( 13, 82 );
	g.lineTo( 32, 50 );
	g.lineTo( 51, 82 );
	g.stroke();
	const map = new CanvasTexture( canvas );
	map.colorSpace = SRGBColorSpace;
	map.wrapT = RepeatWrapping;
	map.anisotropy = 8;
	const material = new MeshBasicMaterial( { map, transparent: true, vertexColors: true, depthWrite: false, side: DoubleSide, fog: false, polygonOffset: true, polygonOffsetFactor: - 2, polygonOffsetUnits: - 2 } );
	const mesh = new Mesh( geometry, material );
	mesh.name = 'sight-trail';
	mesh.frustumCulled = false;
	mesh.visible = false;
	mesh.renderOrder = 3;
	const step = 7;
	return {
		mesh,
		// spots: stretch()'s; left: how far there is to go from the first of them.
		draw( spots, left, heightAt ) {

			const n = Math.min( spots.length, most );
			// (Whole arrow heads, however long the way: they're laid from its far end.)
			const from = left % step;
			for ( let i = 0; i < n; i ++ ) {

				const spot = spots[ i ], a = spots[ Math.max( 0, i - 1 ) ], b = spots[ Math.min( n - 1, i + 1 ) ];
				const long = Math.hypot( b.east - a.east, b.north - a.north ) || 1, right = [ ( b.north - a.north ) / long * HALF, - ( b.east - a.east ) / long * HALF ];
				for ( const [ k, side ] of [ [ 0, - 1 ], [ 1, 1 ] ] ) {

					const e = spot.east + right[ 0 ] * side, m = spot.north + right[ 1 ] * side, v = i * 2 + k;
					places.set( [ - e, ( spot.h ?? heightAt( e, m ) ) + lift, m ], v * 3 );
					uvs.set( [ k, ( spot.s - from ) / step ], v * 2 );
					colors[ v * 4 + 3 ] = 0.92 * MathUtils.smoothstep( spot.s, 5, 16 ) * ( 1 - MathUtils.smoothstep( spot.s, AHEAD * 0.55, AHEAD ) );

				}

			}

			geometry.setDrawRange( 0, Math.max( 0, n - 1 ) * 6 );
			for ( const attribute of Object.values( geometry.attributes ) ) attribute.needsUpdate = true;

		},
		// The arrow heads go the way you're to.
		flow( dt ) {

			map.offset.y = ( map.offset.y - dt * 0.55 ) % 1;

		},
	};

}

// Over the sight being gone to: a tall beam, seen over the roofs, and a ring on the ground.
export function makeBeam( colour = PINK ) {

	const group = new Group();
	group.name = 'sight-beam';
	group.visible = false;
	const paint = opacity => new MeshBasicMaterial( { color: new Color( colour ), transparent: true, opacity, depthWrite: false, side: DoubleSide, fog: false } );
	group.add( new Mesh( new CylinderGeometry( 3, 3, 700, 16, 1, true ).translate( 0, 350, 0 ), paint( 0.42 ) ), new Mesh( new RingGeometry( 9, 12, 48 ).rotateX( - Math.PI / 2 ).translate( 0, 0.5, 0 ), paint( 0.7 ) ) );
	return group;

}
