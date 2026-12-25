import { postMiniBest } from './api.js';
import { miniGame } from './mini-games.js';
import { storage } from './places.js';

// The Ceres ball's bests (wins in a row, longest kick: mini-games.js), on their way to the all-time
// boards under the player's nickname, the same one as all of World Drive's (the other mini games'
// boards need nothing from here: the Worker keeps their scores already). With no nickname or visit
// yet, a best waits in this browser. Nothing here may get in the way of the game: every call to the
// Worker is allowed to fail.

// { [ game ]: { score, by } }: this browser's best at each; by: the player it's gone up for (their
// id), once it has.
const KEY = 'world-drive.mini-bests';

/**
 * @param board leaderboard.js's: player, tell(), offer()
 * @param visit () => this visit's token, or null
 */
export function createMiniScores( { board, visit } ) {

	const bests = storage( () => JSON.parse( localStorage.getItem( KEY ) ) ) ?? {};
	const keep = () => storage( () => localStorage.setItem( KEY, JSON.stringify( bests ) ) );
	let sending = false, again = false, timer = 0, asked = false;

	const waiting = () => Object.entries( bests ).filter( ( [ game, best ] ) => best && ! best.by && miniGame( game )?.most );

	async function flush() {

		if ( sending ) { again = true; return; }
		if ( ! board.player || ! visit() ) return;
		clearTimeout( timer );
		sending = true;
		for ( const [ game, best ] of waiting() ) {

			const { id, secret } = board.player ?? {};
			if ( ! id ) break;
			const answer = await postMiniBest( { id, secret, visit: visit(), game, score: best.score } );
			if ( answer.ok ) {

				best.by = id;
				const { rank, isNewBest } = answer.body;
				if ( isNewBest && rank ) board.tell( `${ miniGame( game ).name }: ${ best.score }`, `#${ rank } all time` );

			} else if ( answer.status === 400 ) best.by = id;	// (one the board won't take: not tried again)
			else {

				// (Once more in a moment; else at the next best, or the next visit.)
				if ( answer.status === 429 && answer.retryAfter <= 60 ) timer = setTimeout( flush, answer.retryAfter * 1000 );
				break;

			}

		}

		keep();
		sending = false;
		if ( again ) { again = false; flush(); }

	}

	return {
		// A best in the game (ball-roll.js).
		noted( game, score ) {

			if ( ! miniGame( game )?.most || ! ( score >= 1 ) ) return;
			const kept = bests[ game ];
			// (One another player here has posted doesn't stand in this one's way.)
			if ( kept && score <= kept.score && ! ( kept.by && kept.by !== board.player?.id ) ) return;
			bests[ game ] = { score };
			keep();
			// A win with no name to it yet: asked once.
			if ( game === 'ball-streak' && ! board.player && visit() && ! asked ) {

				asked = true;
				board.offer( `${ miniGame( game ).name }: ${ score }`, 'Put it on the all-time board?' );

			}
			flush();

		},
		// There's a visit now, or a player (or another one).
		changed: flush,
	};

}
