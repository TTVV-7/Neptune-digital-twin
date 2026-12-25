// City Drive's board of streets driven (docs/world-drive.md, "The leaderboard"): what a post of them
// may hold. Shared by the page (city/driven.js) and the Worker (worker/drive/streets.js); nothing is imported.

// The least time (s) between posts, and the most blocks and cells (uncover-rules.js's) in one.
export const GAP = 10;
export const BLOCKS = 6, CELLS = 400;
// The most street (m) a cell can stand for: a piece is 16 m at most, and two can share a cell.
export const CELL = 24;
// The most blocks asked for at once, to have back what was driven on another device.
export const ASKED = 16;

// How far (m) a post may go, `seconds` after the player's last one (or since the visit began): the
// fastest rides do about 100 m/s, and a crossing lights a few streets at once.
export const room = seconds => 3000 + 120 * Math.max( 0, seconds );

export const isBlock = name => typeof name === 'string' && /^\d{1,5}\.\d{1,5}$/.test( name );
// An area's id: the map's own for it, with a side for a big one's ("….n").
export const isArea = id => typeof id === 'string' && /^[\w.-]{1,60}$/.test( id );
// Its board's place_key. (No place's name starts so: names.js.)
export const areaKey = id => `@area:${ id }`;
