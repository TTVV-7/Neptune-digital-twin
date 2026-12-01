# Plane Handling Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The plane carries momentum, trades height for speed, stalls when slow and steep, climbs
and dives quicker near the ground, and dashes on a double-tapped arrow (scored as a trick). Hoop
runs get the same feel on fresh boards, and phones get a touch stick and optional tilt.

**Architecture:**
- **Flight rules:** plain functions in `src/plane-flight.js`, tested in node, cover momentum, energy,
  stall, climb, the dash detector and hoop headroom.
- **Plane:** `src/plane.js` uses them in free flight and course mode, and reads an analogue
  `driver.stick` alongside the keys.
- **Hoop boards:** a `handling` column on `challenges`. A migration retires the live hoop challenges
  (`replaced_at`), and `liveChallenges` then fixes new ones, tagged 2.
- **Phones:** `src/drive-app/flight-stick.js` draws the stick and reads tilt.

**Tech Stack:** three.js, Cloudflare Workers + D1, `node --test`, Playwright (Vite dev server).

**Spec:** `docs/superpowers/specs/2026-11-30-plane-handling-design.md`

## Global Constraints

- Hands off (no key, stick centred), the plane flies level and straight in free flight and in course mode. It never stalls cruising.
- Free flight's stall speed is under the plane's least speed. Stalls only happen climbing (vy > 0) below stall speed, after a 0.5 s warning (`hud.flash( 'Stall!' )`).
- Free flight low down: climb and dive rate ≥ 3× today's `planeClimbRate( height )`, eased ≥ 3× faster (today `dt * 2.5`). Course mode keeps `COURSE_MODE.climb` = 70 m/s.
- Dash:
  - Trigger: two presses of the same arrow key within 0.3 s, or two stick flicks past 0.8 within 0.3 s. ←/→ sideways, ↑/↓ hop or dip.
  - A/D, W/S, Space and Shift never dash.
  - Burst: +40 % of speed for 0.4 s, then a 1 s cooldown.
  - Scored as kind `dash`, at most 2 a pass, repeats halved. Names `Dash!` and `Dash ×2`. No points in a hoop run.
- Hoop anti-cheat: the fastest speed is `COURSES[ world ].boost / 3.6 × HOOP_HEADROOM`, with `HOOP_HEADROOM` exported by `src/plane-flight.js` and imported by `challenge-rules.js`.
- Boards:
  - Only hoop challenges change. Earth car challenges are untouched (`handling` stays 1).
  - New hoop challenges get `handling = 2`. Live `handling = 1` hoop challenges are retired with `replaced_at`, and old rows are kept.
- Stick and tilt:
  - The stick shows only on touch screens while in the plane, at the bottom left, ≈120 px, never over TRICK or the speed. It hides the left, right, UP and DOWN buttons while shown.
  - Tilt is the pause-menu switch "Tilt to fly", stored as `world-drive.tilt`, off by default, with a re-centre button. It asks iOS permission when switched on.
- Wind from live weather still applies (`plane.js`'s `move`).

## Review Focus

1. **Holding a full climb from a cruise for 10 s in free flight.** The speed drops but stays above stall (cruise climbs don't stall); only a slow steep climb stalls. Pinned in Task 2 (`a cruise climb doesn't stall`).
2. **Steering hard at top speed and letting go.** The slide recovers to course = heading within ~2 s, and doesn't oscillate. Pinned in Task 1 (`momentum settles`).
3. **Normal arrow steering (taps 0.5 s apart).** Never a dash. Pinned in Task 1 (`slow taps never dash`).
4. **A real hoop run flown flat out with dives and dashes.** It passes `checkPasses` and `ghostFault`. Pinned in Task 4 (`fastest real run is accepted`).
5. **A page opened before the deploy, posting to a retired challenge.** It gets an answer and the page doesn't break: the existing replaced-challenge path. Pinned in Task 4 (`a retired challenge's post is answered`).

---

### Task 1: Flight rules

**Files:**
- Create: `src/plane-flight.js`
- Create: `scripts/test-drive-flight.mjs`
- Modify: `package.json`: add `"test:drive-flight": "node --test scripts/test-drive-flight.mjs"`.

**Interfaces:**
- Produces:
  - `FLIGHT`, with per-mode numbers `{ free: {…}, course: {…} }`:
    - `grip: [ slow, fast ]` (1/s, course→heading rate, lerped by speed share)
    - `stall` (m/s): free must be < the plane's least speed
    - `warn = 0.5`
    - `energy` (share of `9.81 × sin(pitch)`)
  - `DASH = { window: 0.3, boost: 0.4, time: 0.4, cooldown: 1, flick: 0.8 }`.
  - `HOOP_HEADROOM: number`, measured in Task 4 and set here.
  - `courseStep( course, heading, speedShare, dt, mode ) → course`: degrees, eased toward heading by grip.
  - `energyStep( speed, vy, dt, mode ) → speed`: m/s. Loses speed climbing, gains it diving, never < 0.
  - `stallStep( state, { speed, vy, dt, mode } ) → { timer, stalled, warn }`: `warn` is true on the frame the warning starts. Once `stalled`, it stays so until `speed > stall × 1.2`.
  - `climbRate( height ) → m/s`: free flight's new rate, ≥ 3× `planeClimbRate( height )` at 0–200 m.
  - `CLIMB_EASE`: the free-flight vy easing rate (1/s), ≥ 7.5.
  - `createDashes() → { press( dir, t ) → dir | null, ready( t ) → bool }`, where `dir` is `'left' | 'right' | 'up' | 'down'`.

- [ ] **Step 1: Write the failing tests:**
  - `hands off flies straight`: `courseStep` with course = heading stays equal.
  - `momentum settles`: from a 40° gap at full speed, it closes within 2 s, never overshoots, and slides more fast than slow (gap after 0.3 s is larger at speedShare 1 than 0.2).
  - `climbing costs speed, diving gives it`: 1 s at vy = +20 from 60 m/s gives < 60, and vy = −20 gives > 60.
  - `a cruise climb doesn't stall`: speed = least, vy > 0 for 10 s → `stalled` false.
  - `slow and steep stalls, after a warning`: speed < stall with vy > 0 → `warn` true at the start, `stalled` false before 0.5 s and true after. It recovers only past stall × 1.2.
  - `quicker climb low down`: `climbRate( h ) >= 3 * planeClimbRate( h )` for h in 0, 50, 200, and `CLIMB_EASE >= 7.5`.
  - `double tap dashes`: `press( 'left', 0 )` gives null, then `press( 'left', 0.2 )` gives `'left'`.
  - `slow taps never dash`: presses 0.5 s apart give null.
  - `two directions don't dash`: left then right within 0.2 s gives null.
  - `cooldown`: a second double-tap at 0.6 s gives null, and at 1.5 s gives a dash.
- [ ] **Step 2: Run** `npm run test:drive-flight`. Expected: FAIL (module missing).
- [ ] **Step 3: Implement** `src/plane-flight.js`. It's pure, with no browser imports, and imports `planeClimbRate` from `plane.js` only if that is browser-free; otherwise it copies the base formula and checks it against `plane.js` in the test.
- [ ] **Step 4: Run** `npm run test:drive-flight`. Expected: PASS.
- [ ] **Step 5: Commit** `World Drive: the plane's flight rules (momentum, energy, stall, climb, dash)`.

### Task 2: The plane flies by them; stick input

**Files:**
- Modify: `src/plane.js`
  - `update`:
    - `d.course = courseStep( … )`, no longer equal to `d.heading`.
    - Speed from `energyStep` (free: still capped back to `top` after a dive, easing; course: replaces `COURSE_MODE.dive` use).
    - Stall: nose down, vy toward −stall sink, warning flash.
    - Free climb uses `climbRate` and `CLIMB_EASE`.
  - `move`: travels along `d.course`, not `d.heading`.
  - Analogue input: `driver.stick` (`{ x, y }` in −1..1, or null) adds to the keys. Steer is `clamp( keys + stick.x )`, and climb is a share `stick.y` of the rate.
  - Dash: arrow-key rising edges, read from `keys` frame to frame, and stick flicks go to `createDashes`. A dash adds a 0.4 s burst along the side or vertical, and counts `air.dashes += 1` when a trick pass is open (Task 3 scores it).
- Test: `scripts/test-drive-plane.mjs` (a new `describe( 'Handling' )`, using its `rig()`/`flying()`/`run()`)

**Interfaces:**
- Consumes: Task 1 exports.
- Produces: `driver.stick` (read by the plane). `plane.stalled`, a boolean (for the HUD and tests). `air.dashes`, a number.

- [ ] **Step 1: Write the failing tests:**
  - `hands off: level and straight`: 10 s flying, no keys. The heading change is < 0.5°, |vy| < 0.5, and course = heading.
  - `a hard turn slides wide`: 1 s of `KeyD` at speed. `|heading − course| > 5°`. After letting go 2 s, < 1°.
  - `a cruise climb doesn't stall`: 10 s of Space from cruise. `plane.stalled` stays false.
  - `slow and steep stalls`: speed set below stall and vy > 0 for 1 s. `plane.stalled` is true, a flash says `Stall!`, and vy < 0.
  - `quicker climb near the ground`: from 30 m, 1 s of Space climbs ≥ 3× what today's code would (`planeClimbRate`-based, computed in the test).
  - `the stick steers and climbs by its share`: `d.stick = { x: 0.5, y: 0 }` turns about half as fast as `KeyD`. `{ x: 0, y: 1 }` climbs.
  - `double-tapped arrow dashes`: keys `ArrowLeft` on/off/on within 0.2 s. The plane moves sideways (left of its heading) > 1 m more than without, and `air.dashes === 1` with stunts on.
  - `A/D never dash`: the same with `KeyA`, no dash.
  - `wind still drifts it`: the existing wind tests pass unchanged.
- [ ] **Step 2: Run** `npm run test:drive-plane`. Expected: the new tests FAIL.
- [ ] **Step 3: Implement** in `plane.js`.
- [ ] **Step 4: Run** `npm run test:drive-plane && npm run test:drive-flight && npm run test:drive-surface`. Expected: PASS. Existing plane tests that pinned the old point-and-go behaviour (course = heading, the old climb rate) are updated to the new rules; ledger each one.
- [ ] **Step 5: Commit** `World Drive: the plane carries momentum, trades height for speed, stalls, climbs quicker, dashes`.

### Task 3: Dash scoring

**Files:**
- Modify: `src/plane-tricks.js`
  - `planeTricksOf` adds `Dash!` / `Dash ×2` (kind `dash`) from `air.dashes`.
  - `PLANE_TRICKS.dashes = 2` is the cap a pass.
  - The repeat halving goes through `counts.dash`.
  - `PLANE_POINTS.dash = 400`.
- Modify: `worker/drive/scores.js`: `TRICK` also accepts `Dash(?:!| ×2)`.
- Modify: `src/plane.js`: no dash scoring in a hoop run (`this.course` set), where `air.dashes` isn't counted.
- Test: `scripts/test-drive-plane.mjs`

- [ ] **Step 1: Write the failing tests:**
  - `a dash scores`: `planeTricksOf( { turned: {…0}, dashes: 1 } )` gives a trick named `Dash!` worth `PLANE_POINTS.dash`, kind `dash`.
  - `two at most a pass`: `dashes: 5` gives the name `Dash ×2` and points 2 × 400. Its lines read `Dash ×5`.
  - `repeats halve`: `counts: { dash: 1 }` gives half.
  - `the leaderboard takes them`: `TRICK.test( 'Dash!' )`, `TRICK.test( 'Dash ×2' )`, and `! TRICK.test( 'Dash ×3' )`.
  - `no dash points in a hoop run`: in course mode, a double-tap moves the plane but `air` gains no dashes.
- [ ] **Step 2: Run** `npm run test:drive-plane`. Expected: the new tests FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** `npm run test:drive-plane`. Expected: PASS.
- [ ] **Step 5: Commit** `World Drive: the plane's dash is a trick (capped, repeats halved, on the boards)`.

### Task 4: Hoop runs: headroom and fresh boards

**Files:**
- Modify: `src/drive-app/challenge-rules.js`: `fastestFor( 'hoops', world )` returns `COURSES[ world ].boost / 3.6 × HOOP_HEADROOM`, and `COURSE_FASTEST` likewise.
- Modify: `src/plane-flight.js`: set `HOOP_HEADROOM` from the measured maximum, plus 5 %.
- Create: `worker/drive/migrations/0025_hoop_handling.sql`:
  - `ALTER TABLE challenges ADD COLUMN handling INTEGER NOT NULL DEFAULT 1;`
  - `UPDATE challenges SET replaced_at = CAST( unixepoch( 'subsec' ) * 1000 AS INTEGER ) WHERE kind = 'hoops' AND handling = 1 AND replaced_at IS NULL AND final_at IS NULL;`
  - The `replaced_at` column must exist (check 0006; it's used by `challenges_live`).
- Modify: `worker/drive/challenges.js`: `insertQuery` writes `handling` (2 for `kind === 'hoops'`, else 1), and `challengeFor` sets it.
- Test:
  - `scripts/test-drive-plane.mjs` (headroom measure)
  - `scripts/test-drive-hoops.mjs` (new, node, `sqliteD1()` copied from `test-drive-weather.mjs`, calling `liveChallenges` with a context like `postOver`'s)
  - `package.json`: add `"test:drive-hoops"`.

- [ ] **Step 1: Write the failing tests:**
  - `fastest real run is accepted` (`test-drive-plane.mjs`):
    - Fly the rig in course mode on each world with boost held, diving 50 m and dashing every 1.1 s for 20 s.
    - Record the 3D speed's maximum.
    - Assert `max < COURSES[ world ].boost / 3.6 * HOOP_HEADROOM` and `HOOP_HEADROOM <= 1.6`.
    - A ghost built from those samples passes `ghostFault` (use `packGhost` from `ghost-rules.js`, as `test-drive-moon-ui.mjs` imports it).
  - `fresh hoop boards` (`test-drive-hoops.mjs`):
    - Apply migrations through 0024, insert a live hoop challenge and a live Earth sprint challenge (`handling` default), then apply 0025.
    - The hoop row has `replaced_at` set and the Earth row doesn't.
    - `liveChallenges` then fixes a new hoop challenge for that period and world with `handling = 2`, at the place the rotation picks.
  - `a retired challenge's post is answered`: `postTime` to the retired id gives a JSON answer (whatever the current replaced path answers: 4xx JSON or stored), not a 500.
- [ ] **Step 2: Run** `npm run test:drive-plane && npm run test:drive-hoops`. Expected: the new tests FAIL.
- [ ] **Step 3: Implement.** Measure, then set `HOOP_HEADROOM`.
- [ ] **Step 4: Run** `npm run test:drive-plane && npm run test:drive-hoops && npm run test:drive-worker`. Expected: PASS.
- [ ] **Step 5: Commit** `World Drive: hoop runs with the new plane — the cheat check's headroom, and fresh boards`.

### Task 5: Phone stick and tilt

**Files:**
- Create: `src/drive-app/flight-stick.js`: `createFlightStick( { root, driver, pause, isPlane } ) → { update(), get value }`.
  - It draws the stick (`#drive-ui .flight-stick`) when `body.touch` is on and `isPlane()`.
  - Pointer events set `driver.stick = { x, y }`.
  - Tilt (DeviceOrientation, `gamma`/`beta` relative to a centre captured on re-centre, ±30° full) is used when the switch is on.
  - It hides `.left`, `.right`, `.fly` and `.booster` while shown.
- Modify: `drive/index.html`: in the pause menu, `<label class="setting"><input type="checkbox" class="tilt-toggle" /> Tilt to fly</label>` and a `<button type="button" class="tilt-centre" hidden>Re-centre tilt</button>`.
- Modify: `src/drive-app/main.js`: create it and call `update()` each frame. `isPlane = () => !! driver.aircraft?.on`.
- Modify: `src/drive-app/style.css`: the stick, translucent, bottom left, ≈120 px.
- Test: `scripts/test-drive-flight-ui.mjs` (new); `package.json` `"test:drive-flight-ui"`.

- [ ] **Step 1: Write the failing UI tests** (a touch context, `hasTouch: true, isMobile: true`, at the Golden Gate test pad, press ✈):
  - `the stick shows only in the plane`: hidden driving, visible as a plane, and `.left` hidden while it shows.
  - `dragging steers and climbs`: dispatch pointer events dragging right-and-up 60 % of the radius. `window.drive.driver.stick.x > 0.4` and `y > 0.4`, and the heading changes over 1 s.
  - `let go: centred`: after pointerup, `driver.stick` is `{ x: 0, y: 0 }` or null.
  - `two flicks dash`: two quick drags past 0.8 left. The plane's dash fires (`plane.dashes` or a position test).
  - `tilt switch`: off by default; turning it on shows Re-centre; with a faked `deviceorientation` event (gamma 15) and re-centre at gamma 0, `driver.stick.x ≈ 0.5`.
- [ ] **Step 2: Run** `npm run test:drive-flight-ui`. Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** `npm run test:drive-flight-ui`. Expected: PASS. Take one screenshot of the stick for the owner.
- [ ] **Step 5: Commit** `World Drive: a touch stick for the plane on phones, and tilt to fly`.

### Task 6: Docs and whole check

**Files:** `docs/world-drive.md`: "Plane mode" (momentum, energy, stall, climb, dash, stick and tilt) and the hoop runs' section (new feel, fresh boards, headroom).

- [ ] **Step 1: Write the docs.**
- [ ] **Step 2: Run** `npm run test:drive-flight && npm run test:drive-plane && npm run test:drive-hoops && npm run test:drive-surface && npm run test:drive-weather && npm run test:drive-worker && npm run test:drive-flight-ui && npm run build:drive`. Expected: all PASS.
- [ ] **Step 3: Run** `npm run test:drive-moon-ui && npm run test:drive-ui` (hoop runs and the Earth; long). Expected: PASS, with tests pinned to the old plane updated and ledgered.
- [ ] **Step 4: Commit** `World Drive docs: the plane's handling, the stick, fresh hoop boards`.
