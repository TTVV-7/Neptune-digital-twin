# Leaderboards by World Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give World Drive's stunt leaderboard a board for each world, with a world tag on every row and every record set before this a Legacy record, sorted into its world.

**Architecture:** The Worker reads the world from the place name the page already sends, and posts each score to a third board per period, `place_key` `'@<world>'`, beside the anywhere board (`''`) and the place's own. Migration 0025 adds `best_scores.legacy`, marks every existing row, and fills the world boards from the existing place rows. The page adds a row of world filters and two tags per row.

**Tech Stack:** Cloudflare Worker + D1 (SQLite), plain ES modules in the page, `node --test` with Playwright for the UI tests.

**Spec:** `docs/superpowers/specs/2026-12-01-leaderboards-by-world-design.md`

## Global Constraints

- World ids: `earth`, `moon`, `mars`, `vesta`, `ceres` (the keys of `WORLDS`, `src/drive-app/worlds.js`); names `Earth`, `Moon`, `Mars`, `Vesta`, `Ceres`.
- A world board's `place_key` is `'@' + id`, e.g. `'@vesta'`.
- No change to what the page sends with a score, and no change to scoring.
- Empty world board copy: `No one's posted on <Name> today yet. Be the first.` (this week: `this week`; all time: `No one's posted on <Name> yet. Be the first.`).
- The Legacy tag's text: `Legacy`.

## Review Focus

- An Earth place named like a world ("Mars, Pennsylvania", "Ceres, California") must stay on the Earth: only ` (World)` at the end or the exact pin shape count. (Task 1 test.)
- A legacy record beaten by its owner's new best loses the tag; a lower new score leaves the legacy row and its tag alone. (Task 2 test.)
- `world` that isn't one of the five returns 400, not an empty board; `place` with `world` answers the place's board. (Task 2 test.)
- The migration on a player with records on two worlds and ties on one gives exactly one row per player, period and world, the earliest of the ties. (Task 3 test.)
- "Only here" ticked hides the world filters and doesn't send `world`; unticked, the picked world comes back. (Task 4 test.)

---

### Task 1: The world of a place

**Files:**
- Modify: `worker/drive/names.js` (beside `cleanPlace`, `placeKey`)
- Test: `scripts/test-drive-worker.mjs` (a new `describe( 'A place\'s world' )` near the leaderboard's)

**Interfaces:**
- Produces: `export function worldOfPlace( place: string ): 'earth'|'moon'|'mars'|'vesta'|'ceres'` and `export const BOARD_WORLDS = [ 'earth', 'moon', 'mars', 'vesta', 'ceres' ]` in `worker/drive/names.js`.

- [ ] **Step 1: Write the failing test** `a place's world: its " (World)" ending or the exact pin, else the Earth`

```js
const { worldOfPlace } = await import( '../worker/drive/names.js' );
assert.equal( worldOfPlace( 'Tycho crater (Moon)' ), 'moon' );
assert.equal( worldOfPlace( 'Marcia crater (Vesta)' ), 'vesta' );
assert.equal( worldOfPlace( 'Mars, 4.59° S, 137.44° E' ), 'mars' );
assert.equal( worldOfPlace( 'Ceres, 12° N, 3.5° W' ), 'ceres' );
assert.equal( worldOfPlace( 'Mars, Pennsylvania' ), 'earth' );
assert.equal( worldOfPlace( 'Ceres, California' ), 'earth' );
assert.equal( worldOfPlace( 'Moonbeam Café' ), 'earth' );
assert.equal( worldOfPlace( 'Furka Pass' ), 'earth' );
```

- [ ] **Step 2: Run it and see it fail**

Run: `npm run test:drive-worker -- --test-name-pattern="a place's world"`
Expected: FAIL, `worldOfPlace` is not a function.

- [ ] **Step 3: Implement `worldOfPlace` and `BOARD_WORLDS`**

Off-Earth names are the four above (no import from the page; the test in Step 1 pins them). Pin shape: `^<Name>, \d+(\.\d+)?° [NS], \d+(\.\d+)?° [EW]$`.

- [ ] **Step 4: Run it and see it pass** (same command, PASS)

- [ ] **Step 5: Commit** `World Drive: the world of a leaderboard place, from its name`

### Task 2: Boards by world in the Worker, and migration 0025's column

**Files:**
- Create: `worker/drive/migrations/0025_boards_by_world.sql` (this task: only the column; Task 3 adds the fill to the same file)
- Modify: `worker/drive/scores.js` (`postScore`, `leaderboard`, `entry`)
- Test: `scripts/test-drive-worker.mjs`, `describe( 'World Drive leaderboard' )`

**Interfaces:**
- Consumes: `worldOfPlace`, `BOARD_WORLDS` (Task 1).
- Produces: `GET /api/leaderboard?period=…&world=<id>` → same shape as now; each row has `world: <id>` and `legacy: true` only when legacy (absent otherwise). `me` likewise.

- [ ] **Step 1: Write the failing tests**

`a score goes on its world's board too, and each row says its world`: post 1,000 at `Furka Pass` and 5,000 at `Marcia crater (Vesta)` from two players; `board( { period: 'all', world: 'earth' } )` rows are only the Furka one with `world: 'earth'`; `world: 'vesta'` only the Vesta one with `world: 'vesta'`; `period: 'all'` with no world has both, Vesta first; no row has `legacy`.

`a world that isn't one is turned away, and a place wins over a world`: `world: 'pluto'` → 400; `{ period: 'all', world: 'vesta', place: 'Furka Pass' }` → 200 with the Furka row only.

`a legacy record stays legacy until its owner beats it`: set `legacy = 1` on a player's rows directly in D1 (the suite's `server` D1 helper the owner's-SQL tests use), post a lower score → the row still has `legacy: true`; post a higher one → no `legacy`, new score.

- [ ] **Step 2: Run them and see them fail**

Run: `npm run test:drive-worker -- --test-name-pattern="world|legacy"`
Expected: FAIL (no `world` on rows; `pluto` gives 200).

- [ ] **Step 3: Write `0025_boards_by_world.sql`'s column**

`ALTER TABLE best_scores ADD COLUMN legacy INTEGER NOT NULL DEFAULT 0;` then `UPDATE best_scores SET legacy = 1;` with a header comment in the style of `0024_weather.sql`.

- [ ] **Step 4: Change `scores.js`**

- `postScore`: boards become, for each period, `''`, `run.placeKey` and `'@' + worldOfPlace( run.place )`. The upsert's `DO UPDATE SET` adds `legacy = 0`.
- The standing query keeps reading `place_key = ''` only (it filters with `! place`; keep it to the `''` boards).
- `leaderboard`: read `world` from the query; if present and not in `BOARD_WORLDS`, `throw bad()`. `where` is the place's key if `place`, else `'@' + world` if `world`, else `''`. Select `b.legacy` in both queries. The answer gains `world: world ?? null`.
- `entry`: add `world: worldOfPlace( row.place )`, and `legacy: true` when `row.legacy`.

- [ ] **Step 5: Run them and see them pass**, then the whole worker suite

Run: `npm run test:drive-worker`
Expected: all PASS.

- [ ] **Step 6: Commit** `World Drive: a leaderboard for each world, and the legacy mark`

### Task 3: The old records sorted into their worlds

**Files:**
- Modify: `worker/drive/migrations/0025_boards_by_world.sql`
- Test: `scripts/test-drive-worker.mjs`, a new `migration 0025 …` test beside the `migration 0009 …` one

**Interfaces:**
- Consumes: the column from Task 2; the pin and ending rules from Task 1 (repeated in SQL).

- [ ] **Step 1: Write the failing test** `migration 0025 sorts every kept record into its world as a legacy record`

Apply migrations up to 0024 on `node:sqlite`, insert a player `p` with `best_scores` rows for period `all`: `''` 9,000 at `Marcia crater (Vesta)`; place rows `furka pass` 2,000 (`Furka Pass`), `marcia crater (vesta)` 9,000, `vesta, 1° n, 2° e` 9,000 created later (`Vesta, 1° N, 2° E`), `mars, pennsylvania` 500; and `day:2026-11-30` `tycho crater (moon)` 300. Apply 0025. Then:

```js
const rows = db.prepare( "SELECT period, place_key, score, place, legacy FROM best_scores WHERE place_key LIKE '@%' ORDER BY period, place_key" ).all().map( r => ( { ...r } ) );
assert.deepEqual( rows, [
	{ period: 'all', place_key: '@earth', score: 2000, place: 'Furka Pass', legacy: 1 },
	{ period: 'all', place_key: '@vesta', score: 9000, place: 'Marcia crater (Vesta)', legacy: 1 },
	{ period: 'day:2026-11-30', place_key: '@moon', score: 300, place: 'Tycho crater (Moon)', legacy: 1 },
] );
assert.equal( db.prepare( 'SELECT COUNT(*) AS n FROM best_scores WHERE legacy = 0' ).get().n, 0 );
```

- [ ] **Step 2: Run it and see it fail**

Run: `npm run test:drive-worker -- --test-name-pattern="migration 0025"`
Expected: FAIL, no `@` rows.

- [ ] **Step 3: Add the fill to 0025**

One `INSERT INTO best_scores ( … , legacy ) SELECT …` from `best_scores` where `place_key <> ''`, with the world worked out in a `CASE` (ending `' (Moon)'` etc. by `LIKE`, pin by `GLOB '<Name>, *° [NS], *° [EW]'`, else `'earth'`), ranked with `ROW_NUMBER() OVER ( PARTITION BY player_id, period, world ORDER BY score DESC, created_at )` and keeping rank 1, `place_key` `'@' || world`, `legacy` 1. It runs after the `UPDATE … SET legacy = 1`.

- [ ] **Step 4: Run it and see it pass**, then the whole worker suite (PASS)

- [ ] **Step 5: Commit** `World Drive: the leaderboard's old records sorted into their worlds, as Legacy`

### Task 4: The world filters and tags on the page

**Files:**
- Modify: `drive/index.html` (the `#leaderboard` dialog, under `.tabs`)
- Modify: `src/drive-app/leaderboard.js` (`open`, `load`, `rowItem`, listeners)
- Modify: `src/drive-app/api.js` (`getBoard`)
- Modify: `src/drive-app/style.css` (beside `dialog#leaderboard .tabs`)
- Modify: `README.md`, `docs/world-drive.md` (the leaderboard sections: a few lines on boards by world and Legacy)
- Test: `scripts/test-drive-ui.mjs`, `describe( 'World Drive leaderboard' )`

**Interfaces:**
- Consumes: `GET /api/leaderboard` with `world`, rows with `world` and `legacy` (Task 2).
- Produces: `getBoard( { period, place = null, world = null, id = null } )`; markup `<div class="worlds" role="group" aria-label="Which world">` with `<button type="button" aria-pressed>` for `''` (All worlds) and each id in `data-world`; tags `<span class="world-tag">` and `<span class="legacy-tag">Legacy</span>` inside `.who` after the name.

- [ ] **Step 1: Write the failing tests**

Give `leaderboardPage`'s route `world` awareness: answer `rows: []` for `query.world === 'vesta'`, else `rows`. Add `world: 'earth'` to the `ROWS` and `legacy: true, world: 'vesta', place: 'Marcia crater (Vesta)'` to a fourth row.

`world filters: all worlds first, each world asked for, tags on each row`:
- Opening asks `{ period: 'today' }` (no `world`) and `.worlds [aria-pressed="true"]` reads `All worlds`.
- The Vesta row's `.world-tag` reads `Vesta`, it has `.legacy-tag` `Legacy`, and its `.what` shows `Marcia crater` without ` (Vesta)`; Earth rows have `.world-tag` `Earth` and no `.legacy-tag`.
- Clicking `Vesta` asks `{ period: 'today', world: 'vesta' }` and the status reads `No one's posted on Vesta today yet. Be the first.`; then `All time` reads `No one's posted on Vesta yet. Be the first.`
- With "Only here" ticked (drive the test pad to a place, as the existing "only here" tests do), `.worlds` is hidden and the request has `place` and no `world`; unticked, the next request has `world: 'vesta'` again.

- [ ] **Step 2: Run them and see them fail**

Run: `npm run test:drive-ui -- --test-name-pattern="world filters"`
Expected: FAIL, no `.worlds`.

- [ ] **Step 3: Build it**

Markup: six buttons, `All worlds` first. Style `.worlds` like `.tabs` but as a wrapping row of small chips; `.world-tag` and `.legacy-tag` as small pills (`.legacy-tag` muted). `load()` sends `world` when one is picked and "only here" is off, and uses the empty copy from Global Constraints. `rowItem` strips `` ` (${ name })` `` from the end of the place when the row has a world tag. The picked world lives in a variable like `period`.

- [ ] **Step 4: Run them and see them pass**, then the whole leaderboard UI block

Run: `npm run test:drive-ui -- --test-name-pattern="leaderboard"`
Expected: all PASS. Look at `board-*` screenshots the suite saves to check the chips at phone width.

- [ ] **Step 5: Docs** in `README.md` and `docs/world-drive.md`'s leaderboard sections: each world has its board, picked under the tabs; every score's world comes from its place; records from before are tagged Legacy and sorted into their worlds; migration 0025 is applied by the deploy.

- [ ] **Step 6: Commit** `World Drive: world filters and tags on the leaderboard; docs`
