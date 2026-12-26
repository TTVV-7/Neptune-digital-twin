import { Group, MathUtils, Matrix4, Raycaster, Vector3 } from 'three';
import './others.css';
import { createLive, flagsOf, velocityOf, worldsOf } from '../live.js';
import { createGhosts } from '../ghosts.js';
import { setUpFriends } from '../friends.js';
import { CITY_AREA, EARTH, FLAGS, ONLINE_AREAS, cellOf, checkDot, cleanPartyCode, parseRoom, toEcef, toGeodetic } from '../live-protocol.js';
import { named, spotOfFriend, waitFor } from '../friend-list.js';
import { CITY_MEET, CITY_PARTY, readStored, writeStored } from '../orrery-first.js';
import { metresBetween, spotNear } from '../places.js';
import { loadTowns, phraseOf, placeNear, titleOf } from '../towns.js';
import { lookOf } from '../vehicles.js';

// The others driving in City Drive: the main game's own driving with others (live.js's rooms, ghosts.js's
// cars and friends.js's party and list), on this page's ground. Its rooms are City Drive's (CITY_AREA:
// live-protocol.js), an area of about 11 km each, so two pages whose squares are centred streets apart
// are together all the same.
//
// What goes to the room is Earth-centred, as the main game's: the spot's latitude and longitude, turned
// north up there. Its height, though, is over this page's own ground, and each page adds its own ground's
// back (settle): each counts heights from its own square's sea level, and Google's Earth has others again.
//
// Costs: nothing's sent while nobody else is there to see it (live.js), and the Worker's budget for the
// day (worker/drive/live.js) is the main game's, shared.

// How far off a car's drawn (m): past it there may be no ground built to stand it on.
const DRAWN_WITHIN = 2500;
// A car on the ground this near (m) is stood on what's really under it (a bridge's deck, a kerb), one ray a
// frame between them all; within STEP (m) of where its height said, else it's under or over something.
const STAND_WITHIN = 140;
const STEP = 4;
const STAND_EVERY = 120;
// Where others are driving, elsewhere in the world: asked this long (ms) after the first drive starts, and
// this often while you're on your own. (The answer's kept at Cloudflare's edge: worker/drive/live.js.)
const FIRST_ASK = 12000;
const ASK_EVERY = 180000;
const ASK_GAP = 20000;
const PLACES_MOST = 4;
// "By the ..." of a known spot this near (m).
const NAMED_WITHIN = 30000;
// Come to find someone: put beside them unless this near already (m), and only this long (ms) after setting off.
const BESIDE = 25;
const MEET_WITHIN = 5 * 60000;

const _carto = {};
const _v = new Vector3();
const _east = new Vector3();
const _north = new Vector3();
const _up = new Vector3();
const _at = new Vector3();
const _down = new Vector3( 0, - 1, 0 );
const _from = new Vector3();
const _move = new Matrix4();

// name(): the place's; whereIs( east, north ) and spotOf( lat, lon ) go between the page's
// metres and the Earth; groundAt( east, north ): its bare ground's height (m), and grounds() what's stood on
// (blocks: the hits that count); built( east, north ): whether that's ground to be put down on. ride(): { vehicle, entry }; mode(): 'driving' (on foot too) or 'paused'; shown(): whether the city's
// the picture now; drive( { at, heading } ): put down there; buildAt( { lat, lon, name } ): the page opened
// there; pickName( name, say ): a nickname made (leaderboard.js); ready( pivot ): a model dressed and its shaders made.
export function createOthers( { scene, camera, driver, loader, vehicles, small, name, whereIs, spotOf, groundAt, grounds, blocks, ride, mode, shown, built, drive, buildAt, ready, stats, pickName } ) {

	const $ = id => document.getElementById( id );
	const chip = $( 'others' ), list = $( 'players' );
	// The Earth, as this page's scene has it: its matrix takes Earth-centred metres into the scene, exact
	// where your car is and turning no more than the ground does between there and a car near it.
	const earth = new Group();
	earth.matrixAutoUpdate = false;
	const ellipsoid = {
		getPositionToCartographic( p, target ) {

			const { lat, lon, height } = toGeodetic( p.x, p.y, p.z );
			target.lat = lat * MathUtils.DEG2RAD;
			target.lon = lon * MathUtils.DEG2RAD;
			target.height = height;
			return target;

		},
	};
	const under = ( east, north ) => { const y = groundAt( east, north ); return Number.isFinite( y ) ? y : 0; };
	const ray = new Raycaster();
	let live = null, ghosts = null, friends = null;
	// Which car has the next ray down, and how many had one this frame.
	let turn = 0, standing = [];
	let put = false, ran = {};

	// --- the Earth in the scene --------------------------------------------------------------------

	// Put so that ( east, north ) at height y in the scene is that spot on the Earth, y over the ground there.
	// (The scene's x is west, its y up and its z north.)
	function turnEarth( x, y, z ) {

		const { lat, lon } = whereIs( - x, z );
		const spot = toEcef( lat, lon, y - under( - x, z ) );
		const p = lat * MathUtils.DEG2RAD, l = lon * MathUtils.DEG2RAD;
		_east.set( - Math.sin( l ), Math.cos( l ), 0 );
		_north.set( - Math.sin( p ) * Math.cos( l ), - Math.sin( p ) * Math.sin( l ), Math.cos( p ) );
		_up.set( Math.cos( p ) * Math.cos( l ), Math.cos( p ) * Math.sin( l ), Math.sin( p ) );
		earth.matrix.set(
			- _east.x, - _east.y, - _east.z, 0,
			_up.x, _up.y, _up.z, 0,
			_north.x, _north.y, _north.z, 0,
			0, 0, 0, 1,
		).multiply( _move.makeTranslation( - spot.x, - spot.y, - spot.z ) ).premultiply( _move.makeTranslation( x, y, z ) );
		earth.matrixWorld.copy( earth.matrix );

	}

	// A car put on this page's ground (ghosts.js's settle); false for one too far off to draw.
	function settle( ghost, dt ) {

		const { lat, lon, height } = toGeodetic( ghost.p.x, ghost.p.y, ghost.p.z );
		const [ east, north ] = spotOf( lat, lon );
		ghost.scene.set( - east, height + under( east, north ), north );
		const near = Math.hypot( ghost.scene.x - camera.position.x, ghost.scene.z - camera.position.z );
		if ( near > DRAWN_WITHIN ) return false;
		const grounded = !! ( ghost.flags & ( FLAGS.grounded | FLAGS.paused ) ) && ! ( ghost.flags & ( FLAGS.air | FLAGS.flying | FLAGS.spray ) );
		if ( grounded && near < STAND_WITHIN ) standing.push( ghost );
		else ghost.lift = 0;
		ghost.lifted = MathUtils.damp( ghost.lifted ?? ghost.lift ?? 0, ghost.lift ?? 0, 10, dt );
		ghost.scene.y += ghost.lifted;
		return true;

	}

	// The ray down of whichever of those on the ground near by is next. (Every car's is redone at least each
	// STAND_EVERY ms with a few about, and none costs a frame more than one.)
	function stand() {

		const now = performance.now();
		const due = standing.filter( ghost => now - ( ghost.stoodAt ?? - Infinity ) > STAND_EVERY );
		standing = [];
		if ( ! due.length ) return;
		const ghost = due[ turn ++ % due.length ];
		ghost.stoodAt = now;
		const said = ghost.scene.y - ghost.lifted;
		ray.set( _from.set( ghost.scene.x, said + STEP - 0.5, ghost.scene.z ), _down );
		ray.far = 2 * STEP;
		const hit = ray.intersectObjects( grounds(), true ).find( blocks );
		ghost.lift = hit ? hit.point.y - said : 0;

	}

	// --- where others are, elsewhere ----------------------------------------------------------------

	const away = document.createElement( 'div' );
	away.className = 'away';
	away.hidden = true;
	let spots = [], askedAt = - Infinity, askNext = Infinity, asking = false, told = false;

	async function ask() {

		if ( asking || ! live || performance.now() - askedAt < ASK_GAP ) return;
		asking = true;
		askedAt = performance.now();
		askNext = askedAt + ASK_EVERY;
		try {

			const res = await fetch( '/api/online', { headers: { Accept: 'application/json' } } );
			const answer = res.ok && /json/.test( res.headers.get( 'Content-Type' ) ?? '' ) ? await res.json() : null;
			const me = live.place;
			const mine = me && cellOf( me.lat, me.lon, EARTH, CITY_AREA );
			spots = ( answer?.on === true && Array.isArray( answer.areas ) ? answer.areas.slice( 0, ONLINE_AREAS ) : [] )
				.map( area => ( { ...checkDot( area ), city: Number.isInteger( area?.city ) ? area.city : 0 } ) )
				.filter( dot => dot.count && dot.city > 0 && cellOf( dot.lat, dot.lon, EARTH, CITY_AREA ) !== mine )
				.sort( ( a, b ) => b.city - a.city );
			showAway();
			if ( spots.length && ! told && alone() && mode() === 'driving' ) {

				// (Once a visit: that there's company, and the way to it.)
				told = true;
				const count = spots.reduce( ( sum, dot ) => sum + dot.city, 0 );
				if ( ! nameOf( spots[ 0 ] ) ) await loadTowns();
				toastTo( `${ count === 1 ? 'Someone else is' : `${ count } others are` } in City Drive now, ${ whereOf( spots[ 0 ] ) }.`, spots[ 0 ] );

			}

		} catch {

			// Not reached (offline): asked again later.

		} finally {

			asking = false;

		}

	}

	const alone = () => ! live.party && ! live.players.size;
	const nameOf = dot => spotNear( dot.lat, dot.lon, NAMED_WITHIN )?.name ?? null;
	const whereOf = dot => { const spot = nameOf( dot ); return spot ? `near ${ spot }` : phraseOf( placeNear( dot.lat, dot.lon ) ); };
	function toastTo( text, dot ) {

		import( '../screens.js' ).then( ( { toast } ) => toast( text, 9000, { label: 'Go there', onClick: () => goThere( dot ) } ) );

	}

	function goThere( dot ) {

		stats.add( 'city', 'meet' );
		const far = p => { const { lat, lon } = p.s ? toGeodetic( ...p.s ) : p.place; return metresBetween( lat, lon, dot.lat, dot.lon ); };
		return meet( {
			spot: { lat: dot.lat, lon: dot.lon, name: nameOf( dot ) ?? '' },
			find: players => players.filter( p => ! p.away && live.alike( p ) && ( p.s || p.place ) ).sort( ( a, b ) => far( a ) - far( b ) )[ 0 ],
			gone: 'They\'ve just left. Try somewhere else in the list.',
		} );

	}

	function showAway() {

		away.hidden = ! spots.length || !! live.party;
		if ( away.hidden ) return;
		const rows = spots.slice( 0, PLACES_MOST ).map( dot => {

			const row = document.createElement( 'li' ), who = Object.assign( document.createElement( 'div' ), { className: 'who' } );
			who.append(
				Object.assign( document.createElement( 'b' ), { textContent: nameOf( dot ) ?? titleOf( placeNear( dot.lat, dot.lon, showAway ) ) } ),
				Object.assign( document.createElement( 'span' ), { className: 'what', textContent: dot.city === 1 ? '1 driver' : `${ dot.city } drivers` } ),
			);
			const go = Object.assign( document.createElement( 'button' ), { type: 'button', className: 'go', textContent: 'Go there' } );
			go.addEventListener( 'click', () => goThere( dot ) );
			row.append( who, go );
			return row;

		} );
		const all = document.createElement( 'ul' );
		all.append( ...rows );
		away.replaceChildren( Object.assign( document.createElement( 'h3' ), { textContent: 'Driving elsewhere now' } ), all );

	}

	// --- getting to a driver ------------------------------------------------------------------------

	const say = ( text, ms = 7000 ) => import( '../screens.js' ).then( ( { toast } ) => toast( text, ms ) );

	// To someone not in this page's room: into theirs first, where you hear exactly where they are (or that
	// they've gone, before a place is built for nothing), then beside them. spot: about where; shard: which of
	// its area's rooms; party: or their party's code; find( players ): them; gone: what to say if they aren't.
	let meeting = false;
	async function meet( { spot = null, shard = 0, party = null, find, gone } ) {

		if ( meeting ) return;
		// (With nearby off this page is in no area's room, so there's nobody to ask: to about where they are.)
		if ( ! party && ! live.nearby ) return void ( spot && buildAt( spot ) );
		meeting = true;
		const was = live.party;
		say( 'Finding them…', 9000 );
		if ( party ) live.joinParty( party );
		else {

			live.leaveParty();
			live.setPlace( { name: spot.name, lat: spot.lat, lon: spot.lon, height: 0, city: true }, shard );

		}

		const p = await waitFor( live, find );
		meeting = false;
		if ( p && ! p.away && live.alike( p ) && p.world === EARTH ) return goTo( p.pid );
		if ( p ) say( `${ p.name } is ${ p.away ? 'on the globe just now' : 'not in City Drive just now' }.` );
		// (Not let in, as when it's full or the day's budget has gone: there all the same, to look for them.)
		else if ( p === undefined && spot ) return buildAt( spot );
		else say( gone );
		// Back where this page's car is, and in the party it was in (or the one just joined, with them in it).
		if ( ! p && was !== live.party ) if ( was ) live.joinParty( was ); else live.leaveParty();
		dropped();
		askedAt = - Infinity;
		ask();

	}

	function goToFriend( friend ) {

		const room = parseRoom( friend.room );
		if ( ! room || ! live ) return;
		const here = named( friend.name )( [ ...live.players.values() ] );
		if ( here && ! here.away && live.alike( here ) ) return goTo( here.pid );
		return meet( {
			spot: spotOfFriend( friend ), shard: room.shard, party: room.kind === 'party' ? room.code : null,
			find: named( friend.name ), gone: `${ friend.name } has just stopped driving.`,
		} );

	}

	// (Those on Google's Earth or another world aren't this page's to go to. A party's says where once in it.)
	function canGoToFriend( friend ) {

		const room = parseRoom( friend.room ), spot = spotOfFriend( friend );
		return !! room && ( spot ? spot.city && spot.world === EARTH : room.kind === 'party' && ! friend.at?.away );

	}

	// Come to find someone (goTo, or the main game's): beside them, once this place is built and they're
	// heard, wherever they've driven on to meanwhile.
	async function arrive() {

		const { name: whom, at } = JSON.parse( readStored( CITY_MEET, globalThis.sessionStorage ) ?? '{}' ) ?? {};
		if ( ! whom ) return;
		writeStored( CITY_MEET, null, globalThis.sessionStorage );
		if ( ! ( Date.now() - at < MEET_WITHIN ) ) return;
		const p = await waitFor( live, players => players.find( one => one.name === whom ), 15000 );
		if ( ! p || p.away || ! live.alike( p ) ) return void say( `${ whom } isn't here any more.` );
		const { lat, lon } = p.s ? toGeodetic( ...p.s ) : p.place, [ east, north ] = spotOf( lat, lon );
		if ( Math.hypot( east - driver.east, north - driver.north ) < BESIDE ) return;
		if ( built( east, north ) ) goTo( p.pid );
		else import( '../screens.js' ).then( ( { toast } ) => toast( `${ whom } has driven on.`, 12000, { label: 'Go to', onClick: () => goTo( p.pid ) } ) );

	}

	// Beside them, facing as they do, where the ground's already built; anywhere else, the place built there.
	function goTo( pid ) {

		const p = live.players.get( pid );
		if ( ! p || p.away || ! live.alike( p ) || p.world !== EARTH ) return;
		const { lat, lon } = p.s ? toGeodetic( ...p.s ) : p.place;
		const [ east, north ] = spotOf( lat, lon );
		if ( ! built( east, north ) ) {

			writeStored( CITY_MEET, JSON.stringify( { name: p.name, at: Date.now() } ), globalThis.sessionStorage );
			return buildAt( { lat, lon, name: p.place?.name ?? '' } );

		}

		let heading = driver.heading;
		if ( p.s ) {

			// (The way they face, out of the Earth's frame.)
			_at.set( 0, 0, - 1 ).applyQuaternion( ghostTurn( p.s ) ).transformDirection( earth.matrix );
			heading = Math.atan2( - _at.x, _at.z ) * MathUtils.RAD2DEG;

		}

		const right = ( heading + 90 ) * MathUtils.DEG2RAD;
		drive( { at: [ east + Math.sin( right ) * 3.5, north + Math.cos( right ) * 3.5 ], heading } );

	}

	// ------------------------------------------------------------------------------------------------

	// Once the visit's known (you.js): nothing's made without one, or with driving with others off today.
	function start( { visit, config, player } ) {

		if ( live || ! visit || ! config ) return;
		const open = worldsOf( config )[ EARTH ];
		if ( open !== 'open' && open !== 'unknown' ) return;
		const { vehicle } = ride();
		live = createLive( { earth, ellipsoid, liveWorlds: [ EARTH ], visit, player, ride: vehicle ? { vehicle: vehicle.id, look: lookOf( vehicle ) } : undefined, config, area: CITY_AREA } );
		ghosts = createGhosts( {
			scene, earth, camera, vehicles, loader, live, tags: $( 'live-tags' ), own: () => ride().entry?.pivot ?? null, effects: driver.effects,
			settle, ready, ...( small ? { most: 5, mostEffects: 2 } : {} ),
		} );
		if ( ! small ) $( 'side' ).prepend( chip );
		live.on( 'party', code => writeStored( CITY_PARTY, code ?? null, globalThis.sessionStorage ) );
		friends = setUpFriends( {
			live, ghosts, vehicles, mode, goTo, onInvite: () => stats.add( 'party', 'made' ),
			people: { player, pickName, stats, goTo: goToFriend, canGo: canGoToFriend },
			page: { chip, list, roots: [ [ document.querySelector( '#menu .friends' ), false ] ], link: partyLink, menu: 'the menu', onOpen: () => { showAway(); ask(); } },
		} );
		list.append( away );
		live.on( 'party', () => { if ( ! list.hidden ) showAway(); } );
		// A party's link, or the one you came here in (the globe, or another place here).
		const linked = cleanPartyCode( new URLSearchParams( location.search ).get( 'party' ) ), code = linked ?? cleanPartyCode( readStored( CITY_PARTY, globalThis.sessionStorage ) );
		if ( code ) {

			friends.joinParty( code );
			if ( linked ) stats.add( 'party', 'joined' );

		}

		if ( put ) dropped();

	}

	// A friend's way in: this place, and the party.
	function partyLink( code ) {

		const at = live.place;
		const query = new URLSearchParams( at ? { place: `${ at.lat.toFixed( 5 ) },${ at.lon.toFixed( 5 ) }`, name: at.name || 'Somewhere', go: '1' } : {} );
		query.set( 'party', code );
		return `${ location.origin }${ at ? '/city/' : '/' }?${ query }`;

	}

	// A ride put down: where, and what it is.
	function dropped() {

		put = true;
		const { vehicle } = ride();
		if ( ! live || ! vehicle ) return;
		live.setRide( vehicle.id, lookOf( vehicle ) );
		const { east, north } = driver;
		live.setPlace( { name: name() ?? '', ...whereIs( east, north ), height: 0, city: true } );
		if ( askNext === Infinity ) askNext = performance.now() + FIRST_ASK;
		arrive().catch( err => console.warn( 'City Drive: not met', err?.message ?? err ) );

	}

	return {
		start, dropped, goTo, goToFriend, ask,
		honk() {

			if ( live && mode() === 'driving' && live.honk() ) ghosts.honkSelf();

		},
		// The points won, with the run so far (the Driver's onScore): what they come to since the last, for the
		// others to see over your car.
		scored( { score } ) {

			const { entry } = ride();
			const gained = score - ( entry === ran.entry ? ran.score : 0 );
			ran = { entry, score };
			if ( gained >= 1 ) live?.trick( gained );

		},
		// Whether anyone else is driving in the room, on this ground: what levels count as together.
		get together() { return !! live && [ ...live.players.values() ].some( p => ! p.away && p.world === EARTH && live.alike( p ) ); },
		rehello: () => live?.rehello(),
		// Each frame, once the ride and the camera are where they'll be drawn.
		update( dt ) {

			if ( ! live ) return;
			const { entry } = ride(), on = shown();
			if ( ! entry ) return void ghosts.update( dt, false );
			const { pivot } = entry;
			turnEarth( pivot.position.x, pivot.position.y, pivot.position.z );
			const flags = flagsOf( driver, ! driver.active );
			velocityOf( driver, _v );
			// (Its height's over the ground, so a car on a hill goes neither up nor down.)
			if ( flags & FLAGS.grounded ) _v.y = 0;
			// (Not while it's off finding someone: it would be taken back to where the car is.)
			live.update( meeting ? null : { pivot, velocity: _v, flags } );
			camera.updateMatrixWorld();
			ghosts.update( dt, on );
			stand();
			$( 'live-tags' ).hidden = ! on;
			if ( performance.now() > askNext && document.visibilityState !== 'hidden' ) {

				if ( alone() && mode() === 'driving' ) ask();
				else askNext = performance.now() + ASK_GAP;

			}

		},
		get live() { return live; },
		get ghosts() { return ghosts; },
		get friends() { return friends; },
		get party() { return live?.party ?? null; },
		get spots() { return spots; },
		earth,
	};

}

const ghostTurn = s => ( { x: s[ 3 ], y: s[ 4 ], z: s[ 5 ], w: s[ 6 ] } );
