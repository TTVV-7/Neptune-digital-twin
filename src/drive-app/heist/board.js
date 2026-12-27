import { createPlayer, getConfig, getMiniBoard, postMiniBest, postVisit, robotCheck } from '../api.js';
import { miniGame, miniScore } from '../mini-games.js';
import { CITY_VISIT, readStored, writeStored } from '../orrery-first.js';

// The heists' all-time boards (mini-games.js), in the games themselves: what a run came to on the end
// panel (`end-board`), and the top 20 behind the BOARD buttons. It goes up under the same nickname and
// account as all of World Drive's (leaderboard.js keeps them, in this browser). The visit is the main
// page's, left in the tab; somebody who opened the heist straight gets one of their own (a robot check,
// nearly always unseen) only once there's a score to put up. With no Worker, no name or no answer, the
// game goes on as if there were no board, and the best run waits here for the next time.

const PLAYER = 'world-drive.player', BESTS = 'world-drive.heist-bests';
// { [ game ]: { score, seconds, by } }: this browser's best run at each; by: the player it's gone up for.
const read = key => { try { return JSON.parse( readStored( key ) ); } catch { return null; } };
const readBests = () => { const all = read( BESTS ); return all && typeof all === 'object' ? all : {}; };
const readPlayer = () => { const p = read( PLAYER ); return typeof p?.id === 'string' && typeof p.secret === 'string' ? p : null; };
const NAME = /^[\p{L}\p{M}\p{N} _-]{3,16}$/u, RULE = 'Use 3 to 16 letters, numbers, spaces, _ or -.';
const lasts = token => typeof token === 'string' && Number( token.split( '.' )[ 2 ] ) * 1000 > Date.now() + 60000;
const el = ( tag, props = {}, ...kids ) => { const e = Object.assign( document.createElement( tag ), props ); e.append( ...kids ); return e; };

/**
 * @param id the game's, in mini-games.js
 * @param place where the end panel says how it went
 * @param buttons those that open the board
 */
export function createBoard( { id, place, buttons } ) {

	const game = miniGame( id ), money = n => miniScore( game, n );
	let bests = readBests(), config, sending = null, asking = 0, filling = 0;
	const keep = () => writeStored( BESTS, JSON.stringify( bests ) );
	// The best run that isn't on the board yet for whoever's playing, or null.
	const waiting = () => { const best = bests[ id ]; return best && best.score > 0 && ! ( best.by && ( ! readPlayer() || best.by === readPlayer().id ) ) ? best : null; };

	// --- a visit, and putting a run up ---

	async function visit( fresh = false ) {

		const kept = readStored( CITY_VISIT, globalThis.sessionStorage );
		if ( ! fresh && lasts( kept ) ) return kept;
		config ??= await getConfig();
		if ( ! config?.turnstileSiteKey ) return null;
		const box = el( 'div', { id: 'robot' } );
		// (In the dialog when it's open, or it'd be under it.)
		( dialog.open ? dialog : document.body ).append( box );
		try {

			const got = await postVisit( await robotCheck( config.turnstileSiteKey, box ), { globe: true, start: 'heist' } );
			if ( got.visit ) writeStored( CITY_VISIT, got.visit, globalThis.sessionStorage );
			return got.visit ?? null;

		} catch { return null; } finally { box.remove(); }

	}

	// With a visit, and once more with a new one if that one's no good (run out, or another player's).
	async function withVisit( ask ) {

		let token = await visit(), answer = token ? await ask( token ) : { ok: false, status: 0, body: {} };
		if ( answer.status === 403 && answer.body?.reason === 'visit' && ( token = await visit( true ) ) ) answer = await ask( token );
		return answer;

	}

	// The waiting run, up: { rank, total, best, isNewBest }, or { sorry } to say.
	function send() {

		return sending ??= ( async () => {

			const run = waiting(), player = readPlayer();
			if ( ! run || ! player ) return null;
			const answer = await withVisit( token => postMiniBest( { id: player.id, secret: player.secret, visit: token, game: id, score: run.score, seconds: run.seconds } ) );
			if ( answer.ok || answer.status === 400 ) { bests = readBests(); if ( bests[ id ]?.score === run.score ) { bests[ id ].by = player.id; keep(); } }
			if ( answer.ok ) return answer.body;
			if ( answer.status === 403 && answer.body?.reason === 'player' ) { if ( readPlayer()?.id === player.id ) writeStored( PLAYER, null ); return { nameless: true }; }
			if ( answer.status === 400 ) return { sorry: 'The board wouldn\'t take that one.' };
			return { sorry: 'The board isn\'t answering. Your best is kept, and goes up after your next run.' };

		} )().finally( () => { sending = null; } );

	}

	// A new player: null once there is one, or what's wrong.
	async function join( value ) {

		const name = value.replace( /\s+/g, ' ' ).trim();
		if ( ! NAME.test( name ) ) return RULE;
		const answer = await withVisit( token => createPlayer( name, token ) );
		if ( answer.ok ) { writeStored( PLAYER, JSON.stringify( { id: answer.body.id, secret: answer.body.secret, name: answer.body.name } ) ); return null; }
		if ( answer.status === 409 ) return 'That name\'s taken. Try another.';
		if ( answer.status === 400 ) return /allowed/.test( answer.body?.error ) ? 'That name isn\'t allowed. Try another.' : RULE;
		if ( answer.status === 429 ) return 'That\'s all the new names for today. Try again tomorrow.';
		return 'The board isn\'t answering. Try again in a moment.';

	}

	// The line that asks for a name, for the run that's waiting for one.
	function nameForm( done ) {

		const input = el( 'input', { name: 'name', maxLength: 16, placeholder: 'Your name', autocomplete: 'nickname', enterKeyHint: 'send' } ), go = el( 'button', { type: 'submit', textContent: 'PUT IT UP' } ), status = el( 'p', { className: 'say' } );
		input.setAttribute( 'aria-label', 'Your name on the board' ); status.setAttribute( 'role', 'status' );
		const form = el( 'form', { className: 'name' }, el( 'p', { textContent: `Put ${ money( waiting().score ) } on the all-time board?` } ), el( 'div', {}, input, go ), status );
		form.addEventListener( 'submit', async e => {

			e.preventDefault();
			go.disabled = true; status.textContent = 'One moment…';
			const wrong = await join( input.value );
			go.disabled = false; status.textContent = wrong ?? '';
			if ( ! wrong ) { input.blur(); done(); }

		} );
		// (Typing isn't driving.)
		for ( const type of [ 'keydown', 'keyup' ] ) form.addEventListener( type, e => { if ( e.key !== 'Escape' ) e.stopPropagation(); } );
		return form;

	}

	// --- the end panel's line ---

	const line = text => place.replaceChildren( el( 'p', { textContent: text } ) );
	const placed = ( { rank, total, best } ) => `${ best > ( bests[ id ]?.score ?? 0 ) ? `Your best is ${ money( best ) }: ` : '' }#${ rank } of ${ total.toLocaleString( 'en-US' ) } all time`;
	async function told() {

		if ( ! waiting() ) return place.replaceChildren();
		if ( ! readPlayer() ) return place.replaceChildren( nameForm( told ) );
		const mark = ++ asking;
		line( 'Putting it on the all-time board…' );
		const was = await send();
		if ( mark !== asking ) return;
		if ( ! was ) place.replaceChildren(); else if ( was.nameless ) told(); else if ( was.sorry ) line( was.sorry ); else line( was.rank ? placed( was ) : 'On the all-time board.' );

	}

	// --- the board ---

	const title = el( 'h2', { textContent: 'ALL TIME' } ), note = el( 'p', { className: 'note', textContent: game.note } ), list = el( 'ol' ), mine = el( 'p', { className: 'mine' } ), spot = el( 'div' ), close = el( 'button', { type: 'button', className: 'close', textContent: 'BACK' } );
	const dialog = el( 'dialog', { id: 'board' }, title, note, spot, list, mine, el( 'div', { className: 'row' }, close ) );
	title.id = 'board-title'; dialog.setAttribute( 'aria-labelledby', 'board-title' ); mine.setAttribute( 'role', 'status' );
	document.body.append( dialog );
	close.addEventListener( 'click', () => dialog.close() );
	dialog.addEventListener( 'click', e => { if ( e.target === dialog ) dialog.close(); } );
	// (Its keys are its own: Esc puts it away and nothing more.)
	for ( const type of [ 'keydown', 'keyup' ] ) dialog.addEventListener( type, e => e.stopPropagation() );

	async function fill() {

		const mark = ++ filling;
		spot.replaceChildren(); mine.textContent = 'One moment…';
		if ( waiting() && ! readPlayer() ) spot.replaceChildren( nameForm( () => { fill(); told(); } ) );
		else if ( waiting() ) await send();
		const answer = await getMiniBoard( id, readPlayer()?.id ?? null );
		if ( mark !== filling ) return;
		if ( ! answer.ok || ! Array.isArray( answer.body?.rows ) ) { list.replaceChildren(); mine.textContent = 'The board isn\'t answering. Try again soon.'; return; }
		const { rows, me, total } = answer.body, item = ( row, own ) => el( 'li', { className: own ? 'me' : '' }, el( 'span', { textContent: row.rank } ), el( 'b', { textContent: row.name, className: row.supporter ? 'gold' : '' } ), el( 'i', { textContent: money( row.score ) } ) );
		list.replaceChildren( ...rows.map( row => item( row, row.rank === me?.rank ) ), ...me && me.rank > rows.length ? [ item( me, true ) ] : [] );
		mine.textContent = ! rows.length ? 'Nobody\'s on it yet. It could be you.' : me ? `You're #${ me.rank } of ${ total.toLocaleString( 'en-US' ) }.` : `${ total.toLocaleString( 'en-US' ) } ${ total === 1 ? 'driver' : 'drivers' } so far.`;

	}
	for ( const button of buttons ) button.addEventListener( 'click', () => { dialog.showModal(); dialog.scrollTop = 0; fill(); } );

	return {
		// A run's end: what it came to, and how long it took (s).
		ran( score, seconds ) {

			bests = readBests();
			const was = bests[ id ], by = readPlayer()?.id;
			// (One another player here has put up doesn't stand in this one's way.)
			if ( score > 0 && ( ! was || score > was.score || was.by && by && was.by !== by ) ) { bests[ id ] = { score: Math.round( score ), seconds: Math.max( 1, Math.round( seconds * 10 ) / 10 ) }; keep(); }
			told();

		},
		get open() { return dialog.open; },
	};

}
