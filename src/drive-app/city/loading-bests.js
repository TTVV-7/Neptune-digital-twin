import { getLoadingBoards, postLoadingBest } from '../api.js';
import { loadingGame } from '../loading-games.js';
import { storage } from '../places.js';

// The loading games' all-time boards, on the page's side: the game (public/city-warmup.js, shown by
// window.cityLoad in city/index.html) is sent the boards to draw, and each run that beats this
// player's best is posted under their nickname, the same one (and account) as all of World Drive's.
// With no nickname yet, the run's kept in this browser: the Enter box has a line to put a name to it,
// or a card asks once the city's up, and it goes on the board then. Nothing here may get in the way of
// loading or driving: every call to the Worker is allowed to fail.

// { [ game ]: { score, seconds, by } }: this browser's best run at each; by: the player it's gone up
// for (their id), once it has.
const RUNS_KEY = 'world-drive.loading-runs';
// The day a name was last asked for (a card once a day at most).
const ASKED_KEY = 'world-drive.loading-asked';

/**
 * @param board leaderboard.js's: player, pickName(), tell(), offer()
 * @param visit () => this visit's token, or null
 * @param load window.cityLoad, or a stand-in
 */
export function createLoadingBests( { board, visit, load = window.cityLoad } ) {

	const runs = storage( () => JSON.parse( localStorage.getItem( RUNS_KEY ) ) ) ?? {};
	let boards = null, sending = false, timer = 0, wait = 0, stopped = false, offered = false;
	// What this page's runs came to, to say once the city's up: { game, best, rank }.
	let news = null;

	const keep = () => storage( () => localStorage.setItem( RUNS_KEY, JSON.stringify( runs ) ) );
	// Still to go up: never posted, and for whoever's driving.
	const waiting = () => Object.entries( runs ).filter( ( [ game, run ] ) => run && ! run.by && loadingGame( game ) );

	function noted( { game, score, seconds } ) {

		if ( ! loadingGame( game ) ) return;
		const kept = runs[ game ], player = board.player;
		// (One another player here has posted doesn't stand in this one's way.)
		if ( kept && score <= kept.score && ! ( kept.by && kept.by !== player?.id ) ) return;
		runs[ game ] = { score, seconds };
		keep();
		showForm();

	}

	async function fetchBoards() {

		const answer = await getLoadingBoards( board.player?.id );
		if ( ! answer.ok || ! answer.body.games ) return;
		boards = answer.body.games;
		load?.boards( boards );

	}

	const again = ms => { wait = Date.now() + ms; timer = setTimeout( () => { wait = 0; flush(); }, ms ); };

	// The runs waiting, one after another.
	async function flush() {

		// (Told to wait: a game ending or being picked meanwhile doesn't ask again before then.)
		if ( sending || stopped || Date.now() < wait || ! board.player || ! visit() ) return;
		clearTimeout( timer );
		timer = 0;
		sending = true;
		let posted = false;
		for ( const [ game, run ] of waiting() ) {

			const { id, secret } = board.player ?? {};
			if ( ! id ) break;
			// (Not one the board has better of already: set on another device.)
			if ( boards?.[ game ]?.me?.score >= run.score ) { run.by = id; continue; }
			const answer = await postLoadingBest( { id, secret, visit: visit(), game, score: run.score, seconds: run.seconds } );
			if ( answer.ok ) {

				posted = true;
				run.by = id;
				if ( answer.body.isNewBest && ( ! news || answer.body.rank <= news.rank ) ) news = answer.body;

			} else if ( answer.status === 400 ) run.by = id;	// (one the board won't take: not tried again)
			else if ( answer.status === 429 && answer.retryAfter <= 60 ) { again( answer.retryAfter * 1000 ); break; }
			else if ( answer.status === 403 || answer.status === 429 ) { stopped = true; break; }
			else { again( 30000 ); break; }

		}

		keep();
		sending = false;
		if ( ! posted ) return;
		showForm();
		if ( ! load?.active ) tellNews();
		fetchBoards();
		// (One that came in while these went up.)
		if ( ! timer && waiting().length ) timer = setTimeout( flush, 5500 );

	}

	// The best run with no name to it that's worth asking about.
	function nameless() {

		if ( board.player || ! visit() ) return null;
		return waiting().map( ( [ game, run ] ) => ( { ...loadingGame( game ), score: run.score } ) ).filter( run => run.score >= run.ask ).sort( ( a, b ) => b.score / b.ask - a.score / a.ask )[ 0 ] ?? null;

	}

	// The line under the Enter button: your name, for the run that's waiting for one.
	function showForm() {

		const box = load?.box;
		if ( ! box ) return;
		const run = nameless();
		let form = box.querySelector( 'form' );
		if ( ! run ) { form?.remove(); return; }
		if ( ! form ) {

			form = document.createElement( 'form' );
			form.className = 'loading-name';
			const say = Object.assign( document.createElement( 'p' ), { className: 'say' } );
			const input = Object.assign( document.createElement( 'input' ), { name: 'name', maxLength: 16, placeholder: 'Your name', autocomplete: 'nickname', enterKeyHint: 'send' } );
			input.setAttribute( 'aria-label', 'Your name on the all-time board' );
			const button = Object.assign( document.createElement( 'button' ), { type: 'submit', textContent: 'Post it' } );
			const status = Object.assign( document.createElement( 'p' ), { className: 'status' } );
			status.setAttribute( 'role', 'status' );
			form.append( say, input, button, status );
			form.addEventListener( 'submit', async event => {

				event.preventDefault();
				button.disabled = true;
				// (board's onName flushes, and takes this form away once there's a player.)
				await board.pickName( input.value, text => { status.textContent = text; } );
				button.disabled = false;
				showForm();

			} );
			box.append( form );
			offered = true;

		}

		form.querySelector( '.say' ).textContent = `${ run.name }: ${ run.score } ${ run.unit }. Put it on the all-time board?`;

	}

	function tellNews() {

		if ( ! news ) return;
		const { game, best, rank } = news;
		news = null;
		board.tell( `${ loadingGame( game ).name }: ${ best }`, rank ? `Your best yet · #${ rank } all time` : 'Your best yet' );

	}

	// The cover's lifted: how it went, or a name asked for if there was no time to.
	function left() {

		flush();
		if ( ! sending ) tellNews();
		const run = nameless(), today = new Date().toISOString().slice( 0, 10 );
		if ( ! run || offered || storage( () => localStorage.getItem( ASKED_KEY ) ) === today ) return;
		offered = true;
		storage( () => localStorage.setItem( ASKED_KEY, today ) );
		board.offer( `${ run.name }: ${ run.score }`, 'Put it on the all-time board?' );

	}

	if ( load ) {

		load.told = message => {

			if ( message.run ) noted( message.run );
			if ( message.over || message.game ) flush();

		};
		load.readied = showForm;
		load.left = left;
		// (Runs from before this script was here.)
		for ( const run of load.runs?.splice( 0 ) ?? [] ) noted( run );

	}

	fetchBoards();
	return {
		// There's a visit now, or a player (or another one).
		changed() { stopped = false; wait = 0; showForm(); flush(); fetchBoards(); },
		get runs() { return runs; },
	};

}
