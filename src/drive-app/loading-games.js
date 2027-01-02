// The little games City Drive shows while a city loads (drive/public/city-warmup.js), as their
// all-time boards know them: shared by the page (city/loading-bests.js, leaderboard.js) and the
// Worker (worker/drive/loading-bests.js); nothing is imported. The game itself is a plain script in a
// worker or a frame of its own, so has its own list: scripts/test-loading-games.mjs checks they match.

// id; name; unit: what a score counts; rate: the most a second anyone could get (the Worker takes no
// score past it: a finger or two, or how soon the next thing comes); ask: a score worth asking a
// player with no name yet to put on the board.
export const LOADING_GAMES = [
	{ id: 'keepup', name: 'Keep it up', unit: 'in a row', rate: 12, ask: 10 },
	{ id: 'stack', name: 'Tower stack', unit: 'floors', rate: 6, ask: 5 },
	{ id: 'balloons', name: 'Balloon pop', unit: 'in a row', rate: 10, ask: 10 },
	{ id: 'lights', name: 'Traffic lights', unit: 'lights remembered', rate: 1.5, ask: 4 },
	{ id: 'targets', name: 'Quick tap', unit: 'in a row', rate: 10, ask: 10 },
	{ id: 'park', name: 'Park it', unit: 'parked', rate: 2, ask: 3 },
	{ id: 'odd', name: 'Odd one out', unit: 'in a row', rate: 6, ask: 5 },
	{ id: 'dodge', name: 'Rush hour', unit: 'rows passed', rate: 2, ask: 10 },
	{ id: 'jump', name: 'Road jump', unit: 'jumped', rate: 1.2, ask: 8 },
	{ id: 'gears', name: 'Shift up', unit: 'shifts', rate: 4, ask: 8 },
];
export const loadingGame = id => LOADING_GAMES.find( game => game.id === id ) ?? null;

// The longest run (s) and the highest score taken.
export const MAX_RUN = 3600;
export const MAX_LOADING_SCORE = 5000;

// Whether a run could have been played: a whole score, and no more than its time allows (and a few
// to start with, as the clock starts with the game).
export function runOk( { game, score, seconds } ) {

	const rules = loadingGame( game );
	return !! rules && Number.isSafeInteger( score ) && score >= 1 && score <= MAX_LOADING_SCORE
		&& typeof seconds === 'number' && seconds > 0 && seconds <= MAX_RUN && score <= rules.rate * seconds + 3;

}
