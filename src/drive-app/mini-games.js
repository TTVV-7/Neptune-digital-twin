// The mini games' all-time boards (docs/world-drive.md, "The mini games' boards"): shared by the page
// (leaderboard.js, mini-scores.js) and the Worker (worker/drive/mini-boards.js); nothing is imported.

// id; name; unit: what a score counts; note: the board's line. `most`: the highest score the Worker
// takes from a page (the Ceres ball's two, which run in the browser; the others' scores are what the
// Worker already keeps, so nothing is posted for them).
export const MINI_GAMES = [
	{ id: 'moon-base', name: 'Moon base', unit: 'coins built', note: 'Who has built the most on the Moon: the coins spent on each base.' },
	{ id: 'mars-colony', name: 'Mars colony', unit: 'colony value', note: 'Who has built the biggest colony on Mars: what has gone into its buildings.' },
	{ id: 'ball-streak', name: 'Ball wins', unit: 'wins in a row', most: 200, note: 'The most matches won in a row against the rival on Ceres.' },
	{ id: 'ball-kick', name: 'Longest kick', unit: 'metres', most: 400, note: 'The longest kick of the giant ball on Ceres.' },
	{ id: 'finds', name: 'Discoveries', unit: 'found', note: 'Who has found the most Discoveries across all the worlds.' },
];
export const miniGame = id => MINI_GAMES.find( game => game.id === id ) ?? null;

// A whole match on Ceres takes at least this (s): ball-match.js's MATCH.length.
export const MATCH_SECONDS = 180;
