import './earth-tour.css';
import { Matrix4, Vector3 } from 'three';
import { createDeeds } from './city/deeds.js';
import { createGoals, progressText } from './city/goals.js';
import { createSights, makeBeam } from './city/sights.js';
import { between, layWay, middleOf, nearestStreet, prepareWay, someStreet, squareOf } from './earth-roads.js';

// Sights and goals on the real 3D Earth (docs/world-drive.md, "Sights and goals on the 3D Earth"), as in
// City Drive and by its own code: the real places round you from Wikipedia, with a fact, a look round
// and a pink line down the streets to each (city/sights.js); and one small thing to go for at a time
// (city/goals.js). What's here is what differs: the streets come from the open map's tiles
// (earth-roads.js), the ground from looks down at Google's 3D, and there's no map of either, as
// Google's terms allow no other map beside theirs. Fetched the first time the Earth's driven on.
//
// The stamps and how far each goal's got are the same as City Drive's, kept in this browser, and both
// count on the same boards. None of it during a challenge's run.

const GOALS_KEY = 'world-drive.city-goals', GOALS_ON_KEY = 'world-drive.city-goals-on';
const BLUE = 0x3ec1ff;
// What there is to do here first: somewhere to go, then what the 3D Earth has.
const FIRST = [ 'reach', 'traffic', 'fast', 'race', 'air', 'flip', 'drive' ];
const NEXT_GOAL = 3;
// The roads round the ride are asked for this far off (m), for goals to be picked on.
const ROADS_REACH = 1300;
// How far down the ground's looked for, under this far over the scene's middle (m).
const SKY = 4000, DEPTH = 9000;
const RAD = Math.PI / 180;

const storage = fn => { try { return fn(); } catch { return null; } };

const PIN = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.2"/></svg>';
const HTML = `
	<div id="earth-top">
		<div id="goal" hidden><i class="arrow" hidden aria-hidden="true"></i><span class="what"></span><b class="count"></b><button type="button" class="skip" title="Another goal" aria-label="Another goal">Skip</button></div>
		<div id="sight-way" hidden><i class="arrow" aria-hidden="true"></i><span class="what"></span><b class="count"></b><button type="button"></button></div>
	</div>
	<button type="button" class="sights-open" data-do="sights" hidden aria-label="Sights round here" title="The sights round here, and the way to them (I)">${ PIN }<span>Sights</span> <kbd>I</kbd></button>
	<section id="sight-card" hidden role="status">
		<b></b><span class="stamp" aria-hidden="true">Seen</span>
		<p class="fact"></p>
		<p class="tally"></p>
		<p class="from"><a target="_blank" rel="noopener">From Wikipedia</a> · CC BY-SA</p>
		<button type="button" class="shut" aria-label="Close">×</button>
	</section>
	<div id="sights" hidden>
		<div class="tags"></div>
		<header>
			<p class="place"></p>
			<p class="tally"></p>
		</header>
		<section class="card">
			<p class="which"></p>
			<h2></h2>
			<p class="fact"></p>
			<p class="from"><a target="_blank" rel="noopener">From Wikipedia</a> · CC BY-SA</p>
			<div class="buttons">
				<button type="button" class="prev" aria-label="The one before">‹</button>
				<button type="button" class="take">Take me there <kbd>Enter</kbd></button>
				<button type="button" class="jump">Jump there</button>
				<button type="button" class="next" aria-label="The next one">›</button>
			</div>
		</section>
		<button type="button" class="close">Keep driving <kbd>I</kbd></button>
	</div>`;

/**
 * @param scene, camera, driver, hud, ground (spawn.js's Ground), roads (earth-roads.js's), stats: the page's
 * @param earth, ellipsoid the Earth's group and shape
 * @param frame () => the scene's middle, { lat, lon, height }, another object each time it's moved; null off the Earth
 * @param mode () => 'driving', 'walking', 'paused'...; walker () => where the one on foot is (scene), or null
 * @param name () => what to call the place
 * @param quiet () => a challenge's run is on, or something else that wants the screen to itself
 * @param busy () => no goals just now (a real bike's ride)
 * @param pause () => void, resume () => void, for the look round
 * @param goTo ( { lat, lon, name } ) => void, a drop-in there; mayGo () => whether one's to be had (else it says why)
 * @param player () => the leaderboard's player, or null; visit () => this visit's token; place () => as the boards have it
 * @param traffic () => whether there's traffic to smash (traffic.js's switch)
 * @param toggle the pause menu's switch for the goals
 */
export function createEarthTour( { scene, camera, driver, hud, ground, roads, stats, earth, ellipsoid, frame, mode, walker, name, quiet, busy = () => false, pause, resume, goTo, mayGo, player, visit, place, traffic = () => true, toggle } ) {

	const root = Object.assign( document.createElement( 'div' ), { id: 'earth-tour', innerHTML: HTML } );
	document.body.append( root );
	const line = root.querySelector( '#goal' ), opener = root.querySelector( '.sights-open' );

	// --- where things are ----------------------------------------------------------------------------

	// Metres east and north of the scene's middle, as the ride's own (driver.east, driver.north): the
	// scene's x is west and its z north (geo.js).
	const _p = new Vector3(), _inverse = new Matrix4(), carto = {};
	function whereIs( east, north, y = driver.y ?? 0 ) {

		_p.set( - east, y, north ).applyMatrix4( _inverse.copy( earth.matrixWorld ).invert() );
		ellipsoid.getPositionToCartographic( _p, carto );
		return { lat: carto.lat / RAD, lon: carto.lon / RAD };

	}

	function spotOf( lat, lon ) {

		ellipsoid.getCartographicToPosition( lat * RAD, lon * RAD, ( frame()?.height ?? 0 ) + ( driver.y ?? 0 ), _p ).applyMatrix4( earth.matrixWorld );
		return [ - _p.x, _p.z ];

	}

	// The ground's (or the roof's) height at a spot, from the sky; kept a while, as the same few are
	// asked for over and over.
	const heights = new Map();
	let clock = 0;
	function heightAt( east, north ) {

		const key = `${ Math.round( east ) },${ Math.round( north ) }`, kept = heights.get( key );
		if ( kept && clock - kept.at < 3 ) return kept.y;
		if ( heights.size > 200 ) heights.clear();
		const y = ground.heightAt( - east, north, SKY, DEPTH ) ?? kept?.y ?? driver.y;
		heights.set( key, { y, at: clock } );
		return y;

	}

	// The place driven, as the sights take a city: a new one whenever the scene's moved to a new place;
	// its streets come in squares, a tile at a time.
	let of = null, from = null, squares = [], came = - 1;
	const known = new Set();
	function here() {

		const now = [ 'driving', 'walking', 'paused' ].includes( mode() ) ? frame() : null;
		if ( ! now ) return from = of = null;
		if ( from !== now ) {

			from = now;
			earth.updateWorldMatrix( true, false );
			squares = [];
			known.clear();
			heights.clear();
			came = - 1;
			of = { data: { origin: [ now.lat, now.lon ], roads: [] }, spec: { get name() { return name(); } }, heightAt, lowest: - Infinity };

		}

		return of;

	}

	// The tiles there are now near enough to matter: a visit's earlier places are left out.
	function ready() {

		if ( came === roads.came || ! from ) return squares;
		came = roads.came;
		for ( const [ key, lines ] of roads.tiles ) {

			if ( ! lines?.length || known.has( key ) ) continue;
			const middle = middleOf( key ), [ east, north ] = spotOf( middle.lat, middle.lon );
			if ( Math.hypot( east - driver.east, north - driver.north ) > 14000 ) continue;
			known.add( key );
			squares.push( squareOf( lines, key, middle, spotOf ) );

		}

		return squares;

	}

	const streetsAt = ( east, north ) => {

		const { lat, lon } = whereIs( east, north );
		roads.want( lat, lon, 420 );
		// (Not known till its own tile's come.)
		if ( ! roads.has( lat, lon ) ) return null;
		return { east, north, lines: { around: ( e, n, reach ) => { const spot = nearestStreet( ready(), e, n, reach ); return spot ? [ spot ] : []; } } };

	};

	// The one driving, or on foot; null when neither (paused, on the globe).
	let still = null;
	function at() {

		if ( mode() === 'driving' && driver.active ) return { east: driver.east, north: driver.north, y: driver.y, speed: driver.speed };
		const feet = mode() === 'walking' ? walker() : null;
		if ( ! feet ) return null;
		// (Walked a step from where they got out.)
		still ??= feet.clone();
		return { east: - feet.x, north: feet.z, y: feet.y, speed: still.distanceTo( feet ) > 3 ? 2 : 0 };

	}

	// --- the sights ----------------------------------------------------------------------------------

	const deeds = createDeeds( { player, visit, place } );
	const sights = createSights( {
		scene, camera, driver, hud, stats, metric: 'earth', deeds,
		game: { here: () => quiet() ? null : at(), get walking() { return mode() === 'walking'; }, pause },
		city: here, outskirts: () => ( { ready: ready() } ), whereIs, spotOf, streetsAt, afloat: () => false, resume,
		goTo: spot => mayGo() && goTo( spot ), named: () => {},
		ground: {
			lift: 0.3,
			// (Over the roofs that way: looked for from the sky, further apart the further off.)
			overTop( spot, way, least, most ) {

				let high = least;
				for ( const aside of [ - 0.12, 0, 0.12 ] ) for ( const off of [ 15, 35, 60, 100, 160, 240 ] ) {

					const a = way * RAD + aside, top = heightAt( spot.east + Math.sin( a ) * off, spot.north + Math.cos( a ) * off );
					high = Math.max( high, top + 10 - Math.max( 0, off - 60 ) * 0.12 );

				}

				return Math.min( high, Math.max( least, most ) );

			},
			toward( sight, spot ) {

				const to = { lat: sight.lat, lon: sight.lon };
				for ( const stop of between( whereIs( spot.east, spot.north ), to ) ) roads.want( stop.lat, stop.lon, 500 );

			},
			prepare: prepareWay,
			lay: ( way, k, spot ) => layWay( way, k, { y: spot.y, now: clock, look: ( east, north, top, depth ) => ground.heightAt( - east, north, top, depth ) } ),
		},
	} );

	// --- the goals -----------------------------------------------------------------------------------

	const beam = makeBeam( BLUE );
	beam.name = 'goal-beam';
	scene.add( beam );
	const goals = createGoals( { has, pickPlace, first: FIRST, saved: storage( () => JSON.parse( localStorage.getItem( GOALS_KEY ) ) ) } );
	if ( toggle ) {

		toggle.checked = storage( () => localStorage.getItem( GOALS_ON_KEY ) ) !== 'off';
		toggle.addEventListener( 'change', () => storage( () => localStorage.setItem( GOALS_ON_KEY, toggle.checked ? 'on' : 'off' ) ) );

	}

	const wanted = () => toggle?.checked ?? true;
	line.querySelector( '.skip' ).addEventListener( 'click', e => {

		e.currentTarget.blur();
		goals.skip();
		showGoal();

	} );

	function has( need ) {

		if ( need === 'places' ) return ready().length > 0;
		return need === 'traffic' && traffic();

	}

	// Somewhere to go: a sight near by that's not been to, by the street beside it; else a street.
	let been = [];
	function pickPlace( { timed } ) {

		const spot = driver;
		if ( ! timed ) for ( const sight of sights.list ) {

			const off = Math.hypot( sight.east - spot.east, sight.north - spot.north );
			if ( sights.stamps.has( sight.id ) || been.includes( sight.name ) || off < 350 || off > 1600 ) continue;
			const street = nearestStreet( ready(), sight.east, sight.north, 120 );
			if ( ! street ) continue;
			been = [ sight.name, ...been ].slice( 0, 3 );
			return { name: sight.name, east: street.east, north: street.north, away: Math.hypot( street.east - spot.east, street.north - spot.north ) };

		}

		const street = someStreet( ready(), spot.east, spot.north, 350, timed ? 1300 : 1000 );
		return street && { name: '', ...street };

	}

	const facing = new Vector3();
	let shown = '';
	function showGoal( on = true ) {

		const goal = on ? goals.goal : null, spot = goal && at();
		if ( line.hidden === !! spot ) line.hidden = ! spot;
		const to = spot ? goal.place : null;
		beam.visible = !! to;
		if ( ! spot ) return void ( shown = '' );
		const away = to ? Math.hypot( to.east - spot.east, to.north - spot.north ) : null, arrow = line.querySelector( '.arrow' );
		if ( arrow.hidden === !! to ) arrow.hidden = ! to;
		if ( to ) {

			beam.position.set( - to.east, heightAt( to.east, to.north ), to.north );
			camera.getWorldDirection( facing );
			arrow.style.rotate = `${ Math.round( ( Math.atan2( to.east - spot.east, to.north - spot.north ) - Math.atan2( - facing.x, facing.z ) ) / RAD ) }deg`;

		}

		const count = progressText( goal, away ), text = `${ goal.text }|${ count }`;
		if ( text === shown ) return;
		shown = text;
		line.querySelector( '.what' ).textContent = goal.text;
		line.querySelector( '.count' ).textContent = count;
		line.classList.toggle( 'late', goal.left !== null && goal.left < 10 );

	}

	// What's happened since the last frame: told outside the driver's own update, which a goal's points
	// go through too.
	const events = [], last = { east: 0, north: 0 };
	let wait = 0, air = 0, goalsOf = null;
	const { tricks } = hud;
	if ( tricks ) hud.tricks = ( told, ...rest ) => {

		// (Points lost aren't tricks landed.)
		if ( ! told?.lost ) for ( const trick of told?.lines ?? [] ) events.push( { kind: 'trick', name: trick } );
		return tricks.call( hud, told, ...rest );

	};

	function finish( result ) {

		if ( ! result ) return;
		wait = NEXT_GOAL;
		if ( result.missed ) return void hud.flash?.( 'Out of time' );
		hud.flash?.( 'Goal done!' );
		stats.add( 'earth', 'goal' );
		deeds.task();
		storage( () => localStorage.setItem( GOALS_KEY, JSON.stringify( goals.save() ) ) );
		driver.payTricks( [ { name: 'Goal done', points: result.done.pay } ] );

	}

	function goalFrame( dt ) {

		if ( goalsOf !== of ) {

			// Another place: its own goals, once the sights have had a moment to say what there is.
			goalsOf = of;
			been = [];
			wait = 4;
			goals.clear();

		}

		if ( ! of || ! wanted() || ! driver.active || mode() !== 'driving' || quiet() || busy() || sights.on || sights.busy ) {

			events.length = 0;
			return showGoal( false );

		}

		// Put down somewhere else is no way to reach a place: another goal.
		if ( goals.goal?.place && Math.hypot( driver.east - last.east, driver.north - last.north ) > 90 ) goals.clear();
		last.east = driver.east;
		last.north = driver.north;
		if ( ! goals.goal && ( wait -= dt ) <= 0 ) {

			goals.next();
			wait = NEXT_GOAL;

		}

		// (As a plane nothing counts.)
		const plane = !! driver.aircraft?.on || !! driver.flying, speed = Math.abs( driver.speed );
		air = plane || driver.grounded ? 0 : air + dt;
		if ( ! plane ) {

			events.push( { kind: 'speed', kmh: speed * 3.6 }, { kind: 'drove', km: Math.min( speed, 200 ) * dt / 1000 } );
			if ( air > 0 ) events.push( { kind: 'air', seconds: air } );

		}

		for ( const event of events.splice( 0 ) ) finish( goals.tell( event ) );
		finish( goals.drive( dt, plane ? { east: Infinity, north: Infinity } : driver ) );
		showGoal();

	}

	// --- each frame ----------------------------------------------------------------------------------

	let asked = 0;
	return {
		sights, goals, deeds,
		get beam() { return beam; },
		get squares() { return ready(); },
		// A car or a bus knocked flying (traffic.js).
		smashed: () => events.push( { kind: 'smashed' } ),
		// Every frame, whatever's going on, before the camera's place is read for the frame.
		update( dt ) {

			clock += dt;
			here();
			if ( mode() !== 'walking' ) still = null;
			if ( of && ( asked -= dt ) <= 0 && at() ) {

				asked = 2;
				const { lat, lon } = whereIs( driver.east, driver.north );
				roads.want( lat, lon, ROADS_REACH );

			}

			// A run begun: nothing in its way.
			if ( quiet() && sights.guide ) sights.stop();
			// (Paused to look round, then off the Earth or into a new ride: down again.)
			if ( sights.on && mode() !== 'paused' ) sights.close( { on: false } );
			sights.update( dt );
			if ( sights.on ) sights.look( dt );
			goalFrame( dt );
			const free = !! of && ! quiet() && !! at();
			if ( opener.hidden === free ) opener.hidden = ! free;
			const talking = ! line.hidden || ! root.querySelector( '#sight-way' ).hidden;
			if ( document.body.classList.contains( 'touring' ) !== talking ) document.body.classList.toggle( 'touring', talking );

		},
	};

}
