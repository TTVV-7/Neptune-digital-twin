import './leaderboard.css';
import { createPlayer, getBoard, getDeedsBoard, getLoadingBoard, getMiniBoard, postScore, renamePlayer } from './api.js';
import { goldName } from './gold-name.js';
import { LEVEL_MAX, levelLine } from './levels.js';
import { storage } from './places.js';
import { WORLDS, isWorld } from './worlds.js';
import { CITY_BOARD, CITY_ENDING } from './city-board.js';
import { MINI_GAMES, miniGame, miniScore } from './mini-games.js';
import { DEEDS, deedWords } from './city-deeds.js';
import { LOADING_GAMES, loadingGame } from './loading-games.js';
import { ORE_TRUCK } from './colony-rules.js';
import { kmText } from './city/uncover-rules.js';

// The leaderboard (docs/world-drive.md): each player's best stunt score today, this week and all
// time, kept by the Worker (worker/drive/scores.js). There's no sign-up: the first time you post,
// or pick a name in the panel, you choose a nickname and the Worker makes you a player, whose id and
// secret stay in this browser (lose them and you pick a new name). Like a score, a new name needs
// this visit's token, so there's none to pick on the test pad. A run's score goes up as a landed
// jump beats your best today, anywhere or at that place (so the boards of one place have everyone's
// best there, not only the runs that were their best of the day), at most one every POST_GAP, with
// this visit's token; the first time, a small card asks, and never stops the game. Nothing here
// may get in the way of driving: every call to the Worker is allowed to fail.

const PLAYER_KEY = 'world-drive.player';
const POSTED_KEY = 'world-drive.posted';
// At most one score every POST_GAP ms (the Worker takes one every 10 s); the latest goes once it's up.
const POST_GAP = 15000;
// After a post that didn't get through, the next waits RETRY ms; after TRIES in a row, no more.
const RETRY = 30000;
const TRIES = 3;
// How long (ms) the card stays up, unless a name is being typed into it.
const CARD_TIME = 6000;
const NAME = /^[\p{L}\p{M}\p{N} _-]{3,16}$/u;
const NAME_RULE = 'Use 3 to 16 letters, numbers, spaces, _ or -.';
const NO_VISIT = 'Names are picked on drives on the real 3D map.';

// dialog: #leaderboard; card: #best-card, the new-best card shown while driving; vehicles: from
// loadVehicles(), for their names; worker: whether there's a Worker to ask (not on the Vite dev
// server on its own); getPlace(): the place being driven or pinned, for "only here", or null;
// onPlayer(): a new player was made here (to link it to the account signed in, supporter.js, and
// to claim the XP driven before, progress.js); onName(): a player made or renamed here (driving
// with others says hello again with it, live.js); onOpen(): the boards opened (for the play stats);
// onPosted(): a score went up (City Drive's board on the screen looks again, city/top-board.js);
// getAreas(): in City Drive, the area being driven, { id, name, town: { id, name } | null }, or null;
// world: the board shown first ('' for all the worlds' together).
export function setUpLeaderboard( { dialog, card, vehicles, worker, getPlace, onPlayer = () => {}, onName = () => {}, onOpen = () => {}, onPosted = () => {}, getAreas = () => null, world: firstWorld = '' } ) {

	const $ = selector => dialog.querySelector( selector );
	const tabs = [ ...dialog.querySelectorAll( '.tabs button' ) ];
	const worlds = $( '.worlds' );
	const worldButtons = [ ...worlds.querySelectorAll( 'button' ) ];
	const here = $( '.here' );
	const status = $( '.status' );
	const list = $( '.rows' );
	const mine = $( '.mine' );
	const named = $( '.named' );
	const form = $( '.name-form' );
	const formStatus = $( '.form-status' );
	const cardForm = card.querySelector( '.name-form' );
	const cardButtons = card.querySelector( '.buttons' );
	const cardStatus = card.querySelector( '.form-status' );

	let player = loadPlayer();
	let visit = null;
	// The best posted today: { day, best, places: { [ place's key ]: best there } }.
	let posted = storage( () => JSON.parse( localStorage.getItem( POSTED_KEY ) ) ) ?? {};
	// The runs waiting to go up, the best at each place (by its key), the place that's waited
	// longest first; and the post that's on its way.
	const waiting = new Map();
	let timer = 0;
	let sending = false;
	let lastPost = - Infinity;
	let failures = 0;
	// Ranks last posted to, to say so when they get better.
	let ranks = { today: Infinity, all: Infinity };
	// Whether the card has asked a player with no name yet, this visit: it asks once.
	let asked = false;
	let cardTimer = 0;
	let period = 'today';
	let onlyHere = false;
	// The world whose board is shown ('earth', 'moon'...), 'city' (City Drive's), or '' for all of the worlds; kept as picked
	// while the page is open.
	let world = firstWorld;
	// What's counted: 'runs' (the best run's points), City Drive's 'tasks' or 'landmarks' or 'streets'
	// (city-deeds.js), on its page 'games', its loading games, or on the game's 'mini', the mini
	// games (mini-games.js). Streets, games and mini each have a row to pick from.
	const kindButtons = [ ...dialog.querySelectorAll( '.kinds button' ) ];
	let kind = 'runs';
	const onDeeds = () => Object.hasOwn( DEEDS, kind );
	const gameRow = $( '.games' );
	const note = $( '.note' ), noted = note?.textContent;
	let game = LOADING_GAMES[ 0 ].id;
	const onGames = () => !! gameRow && kind === 'games';
	const miniRow = $( '.minis' );
	let mini = MINI_GAMES[ 0 ].id;
	const onMini = () => !! miniRow && kind === 'mini';
	// The streets' boards to pick from: the whole world's, the town's and the area's being driven, and the
	// one picked, { id, name } or null for the world's.
	const streetRow = $( '.streets' );
	const onStreets = () => !! streetRow && kind === 'streets';
	let area = null;
	// The place "only here" would show: tasks and landmarks are City Drive's alone.
	const herePlace = () => {

		const place = onGames() || onStreets() || onMini() ? null : getPlace();
		return onDeeds() && ! place?.endsWith( CITY_ENDING ) ? null : place;

	};
	// What the card's asking a name for, if not a run (offer, below): its heading.
	let offered = '';
	let renaming = false;
	let loads = 0;

	// --- posting scores ---

	// From the driver (drive.js onScore), with the place and the vehicle: each landed jump. It's
	// called in the middle of driving, so nothing may go wrong here.
	function onScore( run ) {

		try {

			if ( ! worker || ! visit || ! beats( run ) ) return;
			wait( run );
			if ( player ) schedule();
			else if ( ! asked ) ask( run );
			else if ( ! card.hidden && card.dataset.kind === 'ask' ) card.querySelector( '.title' ).textContent = title( run );

		} catch ( err ) {

			console.warn( 'Leaderboard:', err?.message );

		}

	}

	function schedule() {

		if ( timer || sending ) return;
		timer = setTimeout( () => {

			timer = 0;
			send();

		}, Math.max( 0, lastPost + POST_GAP - Date.now() ) );

	}

	// The best run at a place, to go up when its turn comes (a better one already waiting stays).
	function wait( run ) {

		const key = placeKey( run.place );
		if ( ! ( waiting.get( key )?.score >= run.score ) ) waiting.set( key, run );

	}

	// The best run waiting, or null.
	function pending() {

		let best = null;
		for ( const run of waiting.values() ) if ( ! best || run.score > best.score ) best = run;
		return best;

	}

	async function send() {

		if ( ! player || ! visit || sending ) return;
		// The place that's waited longest, unless a post since has beaten it.
		let run = null;
		for ( const [ key, waited ] of waiting ) {

			waiting.delete( key );
			if ( beats( waited ) ) {

				run = waited;
				break;

			}

		}

		if ( ! run ) return;
		sending = true;
		lastPost = Date.now();
		const { id, secret } = player;
		const { score, tricks, place, vehicle, airTime, runSeconds } = run;
		const answer = await postScore( { id, secret, visit, score, tricks, place, vehicle, airTime, runSeconds } );
		sending = false;

		if ( answer.ok ) {

			failures = 0;
			const { today: day, rank, isNewBest } = answer.body;
			remember( day?.best ?? score, place, score );
			// Only when it's news: a best ever, or higher up today's board than before.
			if ( isNewBest || day?.rank < ranks.today ) showCard( 'posted', isNewBest ? `New best! ${ points( score ) }` : `Today's best: ${ points( score ) }`, standing( answer.body ) );
			ranks = { today: day?.rank ?? Infinity, all: rank ?? Infinity };
			onPosted();
			// Named with the board open: there it is on it.
			if ( dialog.open ) load();

		} else if ( answer.status === 429 ) {

			// Too soon (or today's scores are used up): wait as long as the Worker says.
			wait( run );
			lastPost = Date.now() + answer.retryAfter * 1000 - POST_GAP;

		} else if ( answer.status === 403 && answer.body.reason === 'player' ) {

			// This player is gone (the owner removed it): pick a new name to post again.
			forgetPlayer();
			wait( run );
			asked = false;

		} else if ( answer.status === 403 && answer.body.reason === 'ride' ) {

			// A construction ride the Worker doesn't have as unlocked (achievements.js): that run isn't
			// posted, and the visit goes on posting the others.
			showCard( 'ride', 'Not posted', `${ answer.body.unlock ?? 'That ride isn\'t unlocked yet' }: scores in it go on the board once it is.` );

		} else if ( answer.status === 403 ) {

			visit = null;
			showCard( 'ended', 'Scores are paused', 'This visit has run out. Reload the page to post scores again.' );

		} else if ( answer.status !== 400 && ++ failures < TRIES ) {

			// No connection, or the Worker had trouble: try again in a while. (A 400 is a score the
			// leaderboard won't take; there's nothing to try again.)
			wait( run );
			lastPost = Date.now() + RETRY - POST_GAP;

		}

		if ( waiting.size && player ) schedule();

	}

	// Whether a run would change a board: better than the best posted today, anywhere or at its place.
	function beats( run ) {

		return run.score > todayBest() || run.score > placeBest( run.place );

	}

	function todayBest() {

		return posted?.day === today() ? Number( posted.best ) || 0 : 0;

	}

	function placeBest( place ) {

		return posted?.day === today() && place ? Number( posted.places?.[ placeKey( place ) ] ) || 0 : 0;

	}

	// After a post of `score` at `place`: today's best is `best` (the Worker's word for it).
	function remember( best, place, score ) {

		const places = posted?.day === today() && typeof posted.places === 'object' && posted.places ? { ...posted.places } : {};
		if ( place ) places[ placeKey( place ) ] = Math.max( score, placeBest( place ) );
		posted = { day: today(), best: Math.max( best, todayBest() ), places };
		storage( () => localStorage.setItem( POSTED_KEY, JSON.stringify( posted ) ) );

	}

	function standing( { rank, today: day } ) {

		const parts = [];
		if ( day?.rank ) parts.push( `#${ day.rank } today` );
		if ( rank ) parts.push( `#${ rank } all time` );
		return parts.length ? parts.join( ' · ' ) : 'On the leaderboard';

	}

	// --- the card: "New best! Post it?", and what came of a post ---

	function ask( run ) {

		asked = true;
		showCard( 'ask', title( run ), 'Post it to the leaderboard?' );
		cardButtons.hidden = false;

	}

	// kind: 'ask', 'posted' or 'ended'.
	function showCard( kind, heading, message ) {

		if ( kind !== 'posted' ) offered = '';
		card.dataset.kind = kind;
		card.querySelector( '.title' ).textContent = heading;
		card.querySelector( '.message' ).textContent = message;
		cardButtons.hidden = true;
		cardForm.hidden = true;
		cardStatus.textContent = '';
		card.hidden = false;
		holdCard( false );

	}

	// Up for CARD_TIME, or for as long as it's being typed in.
	function holdCard( hold ) {

		clearTimeout( cardTimer );
		if ( ! hold ) cardTimer = setTimeout( hideCard, CARD_TIME );

	}

	function hideCard() {

		clearTimeout( cardTimer );
		if ( card.contains( document.activeElement ) ) document.activeElement.blur();
		card.hidden = true;

	}

	card.querySelector( '.post' ).addEventListener( 'click', () => {

		cardButtons.hidden = true;
		cardForm.hidden = false;
		card.querySelector( '.message' ).textContent = 'Your name on the leaderboard:';
		holdCard( true );
		cardForm.elements.name.focus();

	} );
	card.querySelector( '.later' ).addEventListener( 'click', hideCard );
	cardForm.addEventListener( 'submit', async e => {

		e.preventDefault();
		const input = cardForm.elements.name;
		if ( await pickName( input.value, text => cardStatus.textContent = text ) ) {

			input.blur();
			showCard( 'posted', offered || title( pending() ?? { score: todayBest() } ), `Driving as ${ player.name }. Posting your score...` );

		}

	} );
	// Esc puts the card away, and so does driving on for a few seconds: the name can wait for the
	// pause menu.
	cardForm.elements.name.addEventListener( 'keydown', e => {

		if ( e.key === 'Escape' ) hideCard();

	} );
	cardForm.elements.name.addEventListener( 'blur', () => holdCard( cardForm.contains( document.activeElement ) ) );

	function title( run ) {

		return run?.newBest ? `New best! ${ points( run.score ) }` : `Your best today: ${ points( run?.score ?? 0 ) }`;

	}

	// --- names ---

	// A new player, or a new name for this one: true if it worked; say( text ) tells how it went.
	async function pickName( value, say ) {

		const name = value.replace( /\s+/g, ' ' ).trim();
		if ( ! NAME.test( name ) ) {

			say( NAME_RULE );
			return false;

		}

		if ( ! player && ! visit ) {

			say( NO_VISIT );
			return false;

		}

		say( 'Saving...' );
		const answer = player ? await renamePlayer( player, name ) : await createPlayer( name, visit );
		if ( ! answer.ok ) {

			// A visit that's run out, or has made its player already, makes no more.
			if ( answer.status === 403 && answer.body.reason === 'visit' ) visit = null;
			else if ( answer.status === 403 ) forgetPlayer();
			say( nameError( answer ) );
			return false;

		}

		const made = ! player;
		player = { id: answer.body.id, secret: answer.body.secret ?? player.secret, name: answer.body.name };
		storage( () => localStorage.setItem( PLAYER_KEY, JSON.stringify( player ) ) );
		if ( made ) onPlayer();
		onName();
		say( '' );
		if ( waiting.size ) schedule();
		return true;

	}

	function nameError( { status, body } ) {

		if ( status === 409 ) return 'That name\'s taken. Try another.';
		if ( status === 400 && /allowed/.test( body.error ) ) return 'That name isn\'t allowed. Try another.';
		if ( status === 400 ) return NAME_RULE;
		if ( status === 403 && body.reason === 'visit' ) return 'This visit has run out. Reload the page to pick a name.';
		if ( status === 403 ) return 'This browser\'s name was removed. Pick a new one.';
		if ( status === 429 ) return 'That\'s all the new names for today. Try again tomorrow.';
		return 'Couldn\'t reach World Drive. Try again.';

	}

	// The Worker no longer takes this player. Another tab may have moved this browser on to another
	// (signed in: the account's player, the old one folded into it): then that one, and what's kept
	// is left as it is.
	function forgetPlayer() {

		const saved = loadPlayer();
		if ( saved && saved.id !== player?.id ) {

			player = saved;
			onName();
			return;

		}

		player = null;
		storage( () => localStorage.removeItem( PLAYER_KEY ) );

	}

	// Another tab's player (made, renamed or handed over there) is this one's too.
	window.addEventListener( 'storage', event => {

		if ( event.key !== PLAYER_KEY ) return;
		const saved = loadPlayer();
		if ( saved?.id === player?.id && saved?.name === player?.name ) return;
		player = saved;
		onName();
		if ( dialog.open ) showYou();

	} );

	// --- the panel ---

	// first: { period, world, kind, area: { id, name } } to show, or as it was left.
	function open( first = {} ) {

		period = first.period ?? period;
		world = first.world ?? world;
		kind = first.kind ?? kind;
		if ( first.area !== undefined ) area = first.area;
		mini = first.mini ?? mini;
		if ( first.world !== undefined ) onlyHere = false;

		if ( ! dialog.open ) {

			dialog.showModal();
			onOpen();

		}

		renaming = false;
		const place = getPlace();
		if ( ! place ) onlyHere = false;
		here.querySelector( 'input' ).checked = onlyHere;
		here.querySelector( '.here-name' ).textContent = place ?? '';
		showYou();
		load();

	}

	async function load() {

		const asking = ++ loads;
		for ( const tab of tabs ) tab.setAttribute( 'aria-selected', String( tab.dataset.period === period ) );
		for ( const button of worldButtons ) button.setAttribute( 'aria-pressed', String( button.dataset.world === world ) );
		for ( const button of kindButtons ) button.setAttribute( 'aria-pressed', String( button.dataset.kind === kind ) );
		const place = onlyHere ? herePlace() : null;
		// A place is on one world already.
		worlds.hidden = kind !== 'runs' || !! place;
		here.hidden = ! herePlace();
		$( '.tabs' ).hidden = onGames() || onMini();
		if ( note ) note.textContent = onMini() ? miniGame( mini ).note : onGames() ? 'Each player\'s best ever at the games that come up while a city loads.' : onDeeds() ? DEEDS[ kind ].note : noted;
		if ( gameRow ) {

			gameRow.hidden = ! onGames();
			for ( const button of gameRow.children ) button.setAttribute( 'aria-pressed', String( button.dataset.game === game ) );

		}

		if ( miniRow ) {

			miniRow.hidden = ! onMini();
			for ( const button of miniRow.children ) button.setAttribute( 'aria-pressed', String( button.dataset.mini === mini ) );

		}

		if ( streetRow ) {

			streetRow.hidden = ! onStreets();
			if ( onStreets() ) {

				const near = getAreas(), all = [ null, near?.town, near, area ].filter( ( one, i, list ) => one !== undefined && ( i === 0 || one ) && list.findIndex( other => other?.id === one?.id ) === i );
				streetRow.replaceChildren( ...all.map( one => {

					const button = Object.assign( document.createElement( 'button' ), { type: 'button', textContent: one?.name ?? 'Whole world' } );
					button.setAttribute( 'aria-pressed', String( one?.id === area?.id ) );
					button.addEventListener( 'click', () => {

						area = one && { id: one.id, name: one.name };
						load();

					} );
					return button;

				} ) );

			}

		}

		say( 'Loading...' );
		list.setAttribute( 'aria-busy', 'true' );
		const answer = ! worker ? { ok: false, status: 0 }
			: onMini() ? await getMiniBoard( mini, player?.id )
			: onGames() ? await getLoadingBoard( game, player?.id )
				: onDeeds() ? await getDeedsBoard( { kind, period, place, area: onStreets() ? area?.id : null, id: player?.id } )
					: await getBoard( { period, place, world: place ? null : world || null, id: player?.id } );
		if ( asking !== loads ) return;
		list.removeAttribute( 'aria-busy' );
		if ( ! answer.ok ) {

			list.replaceChildren();
			mine.hidden = true;
			say( worker ? 'The leaderboard isn\'t answering. Try again soon.' : 'The leaderboard isn\'t on here: it needs World Drive\'s Worker.' );
			return;

		}

		const { rows, total, me } = answer.body;
		say( rows.length ? '' : empty() );
		list.replaceChildren( ...rows.map( row => rowItem( row, !! me && row.rank === me.rank ) ) );
		mine.hidden = ! total;
		if ( me && me.rank > rows.length ) mine.textContent = `You're #${ me.rank } of ${ total }, with ${ scoreOf( me ) }`;
		else if ( me ) mine.textContent = `You're #${ me.rank } of ${ total }`;
		else mine.textContent = `${ total } ${ onGames() || onMini() ? 'player' : 'driver' }${ total === 1 ? '' : 's' } on this board`;

	}

	const scoreOf = row => onMini() ? miniScore( miniGame( mini ), row.score ) : points( row.score, kind );

	// What an empty board says.
	function empty() {

		if ( onMini() ) return `No one's on the ${ miniGame( mini ).name } board yet. Be the first!`;
		if ( onStreets() ) return `No one's driven ${ area ? `in ${ area.name }` : 'any streets' } ${ { today: 'today', week: 'this week', all: 'yet' }[ period ] }. Be the first!`;
		if ( onDeeds() ) return kind === 'tasks' ? 'No one\'s done a task here yet. Be the first!' : 'No one\'s found a landmark here yet. Be the first!';
		if ( onlyHere && ! onGames() ) return 'No scores here yet. Be the first!';
		if ( onGames() ) return `No one's on ${ loadingGame( game ).name }'s board yet. It comes up while a city loads.`;
		if ( ! world ) return 'No scores yet. Be the first!';
		const when = { today: ' today', week: ' this week', all: '' }[ period ];
		return `No one's posted on ${ boardName( world ) }${ when } yet. Be the first.`;

	}

	function say( text ) {

		status.textContent = text;
		status.hidden = ! text;

	}

	function rowItem( row, own ) {

		const li = document.createElement( 'li' );
		li.classList.toggle( 'me', own );
		const vehicle = [ ...vehicles, ORE_TRUCK ].find( v => v.id === row.vehicle )?.name;
		const when = ( period === 'today' && ! onGames() && ! onMini() ) || ! row.date ? '' : new Date( `${ row.date }T12:00:00Z` ).toLocaleDateString( 'en-CA', { month: 'short', day: 'numeric', timeZone: 'UTC' } );
		// The world the record was set on (the Worker's, from its place), so its place needn't say it
		// again: "Tycho crater (Moon)" shows as "Tycho crater".
		const on = boardName( row.world ), ending = ` (${ on ?? boardName( CITY_BOARD ) })`;
		const place = typeof row.place === 'string' && row.place.endsWith( ending ) ? row.place.slice( 0, - ending.length ) : row.place;
		const what = onMini() ? [ miniGame( mini ).unit, when ].filter( Boolean ).join( ' · ' ) : onDeeds() ? [ deedWords( kind, row.score ), `last: ${ [ row.latest, place ].filter( Boolean ).join( ', ' ) }`, when ].filter( Boolean ).join( ' · ' ) : [ onGames() ? loadingGame( game ).unit : row.tricks, place, vehicle, when ].filter( Boolean ).join( ' · ' );
		const who = Object.assign( document.createElement( 'span' ), { className: 'who' } );
		// A Supporter Pass holder's in gold (gold-name.js; supporter.js).
		const name = goldName( row.name, row.supporter === true, { said: true } );

		// Their level and title, as the Worker has them now.
		const level = Number.isInteger( row.level ) && row.level >= 1 && row.level <= LEVEL_MAX ? levelLine( row.level, row.title ) : '';
		// Its world. (The Worker marks a record from before the boards by world, row.legacy, but it isn't
		// shown: the owner's call, 2026-12-01.)
		const tags = on ? [ Object.assign( document.createElement( 'span' ), { className: `world-tag world-${ row.world }`, textContent: on } ) ] : [];
		const line = Object.assign( document.createElement( 'span' ), { className: 'name-line' } );
		line.append( name, ...tags );
		who.append( line, ...( level ? [ Object.assign( document.createElement( 'span' ), { className: 'lvl', textContent: level } ) ] : [] ), Object.assign( document.createElement( 'span' ), { className: 'what', textContent: what } ) );
		li.append( Object.assign( document.createElement( 'span' ), { className: 'rank', textContent: String( row.rank ) } ), who, Object.assign( document.createElement( 'span' ), { className: 'score', textContent: scoreOf( row ) } ) );
		return li;

	}

	// Who you are on the board, and the name form (to pick one, or rename).
	function showYou() {

		named.hidden = ! player || renaming;
		if ( player ) named.querySelector( '.name' ).textContent = player.name;
		// A new name needs a visit; a rename doesn't.
		form.hidden = player ? ! renaming : ! visit;
		form.elements.name.value = renaming ? player.name : '';
		form.querySelector( 'button[type=submit]' ).textContent = renaming ? 'Rename' : 'Save';
		formStatus.textContent = '';
		const next = ! player && visit ? pending() : null;
		$( '.form-hint' ).textContent = next ? `Pick a name and your ${ points( next.score ) } goes up.` : NAME_RULE;
		$( '.offline' ).hidden = ! worker || !! visit;

	}

	for ( const tab of tabs ) {

		tab.addEventListener( 'click', () => {

			period = tab.dataset.period;
			load();

		} );

	}

	for ( const button of kindButtons ) {

		button.addEventListener( 'click', () => {

			kind = button.dataset.kind;
			load();

		} );

	}

	for ( const button of worldButtons ) {

		button.addEventListener( 'click', () => {

			world = button.dataset.world;
			load();

		} );

	}

	if ( miniRow ) for ( const { id, name } of MINI_GAMES ) {

		const button = Object.assign( document.createElement( 'button' ), { type: 'button', textContent: name } );
		button.dataset.mini = id;
		button.addEventListener( 'click', () => {

			mini = id;
			load();

		} );
		miniRow.append( button );

	}

	if ( gameRow ) for ( const { id, name } of LOADING_GAMES ) {

		const button = Object.assign( document.createElement( 'button' ), { type: 'button', textContent: name } );
		button.dataset.game = id;
		button.addEventListener( 'click', () => {

			game = id;
			load();

		} );
		gameRow.append( button );

	}

	here.querySelector( 'input' ).addEventListener( 'change', e => {

		onlyHere = e.target.checked;
		load();

	} );
	named.querySelector( '.rename' ).addEventListener( 'click', () => {

		renaming = true;
		showYou();
		form.elements.name.focus();
		form.elements.name.select();

	} );
	form.addEventListener( 'submit', async e => {

		e.preventDefault();
		if ( ! await pickName( form.elements.name.value, text => formStatus.textContent = text ) ) return;
		renaming = false;
		showYou();
		load();

	} );
	$( '.close' ).addEventListener( 'click', () => dialog.close() );
	// A click on the backdrop closes it too (the backdrop's clicks are the dialog's own, outside its box).
	dialog.addEventListener( 'click', e => {

		const box = dialog.getBoundingClientRect();
		const outside = e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom;
		if ( e.target === dialog && outside ) dialog.close();

	} );

	return {
		open,
		onScore,
		// This visit's token, from /api/visit: without one (the test pad, the dev server) scores
		// aren't posted.
		setVisit( token ) {

			visit = token || null;
			if ( dialog.open ) showYou();

		},
		// Tasks, landmarks or streets have gone up (city/deeds.js, city/driven.js).
		counted() {

			if ( dialog.open && onDeeds() ) load();

		},
		get isOpen() {

			return dialog.open;

		},
		// The card, for something else than a run's score (city/loading-bests.js): what came of it, or a
		// name asked for (onName tells when there's one).
		tell( heading, message ) {

			if ( card.hidden || card.dataset.kind === 'posted' ) showCard( 'posted', heading, message );

		},
		offer( heading, message ) {

			if ( ! worker || ! visit || player || ! card.hidden ) return;
			showCard( 'offer', heading, message );
			offered = heading;
			cardButtons.hidden = false;

		},
		// A new player, or a new name for this one, as the panel's form picks it (true if it worked;
		// say( text ) tells how it went): a challenge's finish card asks for a name with it.
		pickName,
		// The signed-in account's player ({ id, secret, name }), in place of this browser's own
		// (supporter.js's linkPlayer): kept here from now on, and posted for.
		// With null, none: the one handed over goes (signed out), and a nickname is picked again.
		adopt( next ) {

			if ( ! next ) {

				player = null;
				storage( () => localStorage.removeItem( PLAYER_KEY ) );
				asked = false;
				onName();
				if ( dialog.open ) showYou();
				return;

			}

			player = { id: next.id, secret: next.secret, name: next.name, ...next.handed ? { handed: true } : {} };
			storage( () => localStorage.setItem( PLAYER_KEY, JSON.stringify( player ) ) );
			// Today's bests were the old player's: the new one's go up as they're beaten.
			posted = {};
			storage( () => localStorage.removeItem( POSTED_KEY ) );
			onName();
			if ( dialog.open ) showYou();
			if ( waiting.size ) schedule();

		},
		get player() {

			return player;

		},
		// The best run waiting to go up, or null.
		get pending() {

			return pending();

		},
	};

}

// { id, secret, name } as this browser keeps it, or null.
function loadPlayer() {

	const saved = storage( () => JSON.parse( localStorage.getItem( PLAYER_KEY ) ) );
	return typeof saved?.id === 'string' && typeof saved.secret === 'string' && typeof saved.name === 'string' ? saved : null;

}

// A place as the Worker matches places for its boards: whatever their case.
function placeKey( place ) {

	return String( place ?? '' ).normalize( 'NFKC' ).toLowerCase();

}

// A board's world by name: one of the worlds, or City Drive's; null for neither.
function boardName( id ) {

	return id === CITY_BOARD ? 'City Drive' : isWorld( id ) ? WORLDS[ id ].name : null;

}

// The UTC date, as the Worker's days go.
function today() {

	return new Date().toISOString().slice( 0, 10 );

}

// (Streets are counted in metres.)
function points( score, kind = 'runs' ) {

	return kind === 'streets' ? kmText( score ) : score.toLocaleString( 'en-CA' );

}
