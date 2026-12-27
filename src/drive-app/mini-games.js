// The mini games' all-time boards (docs/world-drive.md, "The mini games' boards"): shared by the page
// (leaderboard.js, mini-scores.js) and the Worker (worker/drive/mini-boards.js); nothing is imported.

// id; name; unit: what a score counts; note: the board's line. `most`: the highest score the Worker
// takes from a page (the Ceres ball's two and the heists, which run in the browser; the others' scores
// are what the Worker already keeps, so nothing is posted for them). money: the score's in dollars.
// possible( seconds ): the most a run that long could have made, for a game posted with how long it took.
export const MINI_GAMES = [
	{ id: 'moon-base', name: 'Moon base', unit: 'coins built', note: 'Who has built the most on the Moon: the coins spent on each base.' },
	{ id: 'mars-colony', name: 'Mars colony', unit: 'colony value', note: 'Who has built the biggest colony on Mars: what has gone into its buildings.' },
	{ id: 'ball-streak', name: 'Ball wins', unit: 'wins in a row', most: 200, note: 'The most matches won in a row against the rival on Ceres.' },
	{ id: 'ball-kick', name: 'Longest kick', unit: 'metres', most: 400, note: 'The longest kick of the giant ball on Ceres.' },
	// (The biggest haul is 266,000, twice that far past the last job, x 3.85 in the best boot, a quarter more for a car
	// without a scratch; the rest is picked up on the way, up to 1,450,000 so far by a robot with quick hands.)
	{ id: 'highway-heist', name: 'Highway Heist', unit: 'in one getaway', money: true, most: 8000000, possible: s => s < 30 ? 0 : s * 80000, note: 'The biggest take from one getaway, from A to B: the haul and what was picked up on the way.' },
	// (Each bag's worth 500 more than the last, ten times that in a long combo: it goes up with the square.)
	{ id: 'hometown-heist', name: 'Hometown Heist', unit: 'in one run', money: true, most: 10000000, possible: s => 25000 + s * 1500 + s * s * 40, note: 'The most cash grabbed in one run before the police (or a wall) ended it.' },
	{ id: 'finds', name: 'Discoveries', unit: 'found', note: 'Who has found the most Discoveries across all the worlds.' },
];
export const miniGame = id => MINI_GAMES.find( game => game.id === id ) ?? null;

// A score as its board writes it.
export const miniScore = ( game, score ) => `${ game?.money ? '$' : '' }${ Math.round( score ).toLocaleString( 'en-US' ) }`;

// A whole match on Ceres takes at least this (s): ball-match.js's MATCH.length.
export const MATCH_SECONDS = 180;
