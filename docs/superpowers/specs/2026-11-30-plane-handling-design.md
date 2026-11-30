# The plane: harder, faster, more skilful (and a stick on phones)

World Drive's plane (T; `src/plane.js`). Piece 3 of 3, after the far worlds' driving feel and live weather.

## Why

Flying is too easy and a bit sluggish:
- Up and down are slow near the ground, so you slow down to drop into a crater for a hoop.
- Steering is pure point-and-go.
- Tricks are one key each.
- On a phone there's no analogue control, just buttons.

The owner wants it harder to control, because difficulty is fun. They also want quicker up and
down, a double-tap dash that feeds the trick score, and a touch stick or tilt on phones.

## Goals

1. **Momentum.** The plane carries its speed through turns and slides wide. You have to start a
   turn early and catch the slide. Gentle when slow, stronger when fast.
2. **Energy.**
   - Climbing bleeds speed and diving builds it, so a dive into a crater arrives fast at the bottom.
   - **Stall:** too slow while climbing steeply makes the nose drop and the plane sink until it has
     speed again. There's a short warning (a HUD flash and a wobble) first.
3. **Quicker up and down near the ground.** The climb and dive rate respond much faster and are
   higher low down, so hoops in craters can be flown without slowing.
4. **Double-tap dash.** Double-tap a direction for a short burst that way: left or right is a
   sideways dash, up or down a quick hop up or dip down.
   - Each dash is a trick: "Dash" (and "Dash ×2", …) scored through the plane's existing bounded
     trick rules (`plane-tricks.js`).
   - It has its own cap a pass and the repeat halving, so it can't be farmed.
   - A dash has a short cooldown (≈1 s).
5. **Hoop runs get the new feel too** (the owner's call). Their course mode uses the same flight
   rules with its own numbers.
6. **Hoop boards start fresh, hoop runs only** (the Earth's car challenges are untouched). The
   hoop challenges live when this ships are retired and replaced by new ones at the same places
   for the rest of their period. That gives fresh boards at once; the old rows stay stored, so it
   can be undone.
7. **Phones get a touch stick, and tilt as an option.**
   - **Stick:** a circle at the bottom left while flying. Drag left/right to bank and turn and
     up/down to dive and climb, more drag for more. A quick double-flick of the stick is the dash.
   - **Tilt:** a pause-menu switch "Tilt to fly". It asks iOS's motion permission when switched on,
     has a re-centre button, and is off by default.
   - The existing TRICK button stays. Keyboards keep their keys and get the double-tap dash.

## Non-goals

- No change to driving on the ground, the far worlds' handling, or live weather's wind (which still
  pushes the plane as now).
- No new trick kinds beyond the dash; rolls and loops stay as they are.
- No change to the parachute/drop, folding, or plane speeds' ceiling table (`SPEEDS`).

## Anti-goals

- **Unflyable.** A new player holding nothing must fly level and straight. Stalls only come from
  climbing steeply when slow, never from cruising.
- **Legit hoop runs rejected.** The Worker's cheat check (`challenge-rules.js`'s `fastestFor` /
  `checkPasses`, top speed `COURSES[ world ].boost`) must allow the new top speeds from dives and
  dashes. The new fastest speed is defined in one place and read by both the page and the check.
- **Farmed points.** Dashes go through the same caps and repeat rule as rolls and loops.
- **Stick in the way.** The stick shows only while flying, on touch screens, and never covers the
  TRICK button or the HUD's speed.

## Approaches considered

- **Flight model. Chosen: a separate module of plain rules, `src/plane-flight.js`** (the pattern of
  `drive-surface.js`): momentum (course lagging heading), energy (speed from climb or dive), stall,
  climb rate and dash. It's used by `plane.js` for free flight and the hoop course mode, each with
  its own numbers, and tested in node. Rejected: editing `plane.js` in place, which is ≈1,000 lines
  mixing flying and the folding animation and is hard to test.
- **Fresh boards. Chosen: tag the *challenge*, not the time** (*designer's call, after the builder
  check*). `challenges` gets `handling INTEGER NOT NULL DEFAULT 1`, and hoop challenges made from
  now on are 2.
  - Rejected: tagging each time. `challenge_times` keeps one row per player per challenge (primary
    key `( challenge_id, player_id )`, upserted only when faster, with ghosts, `drivers`,
    `final_rank`, achievements and the ghost budget all per row), so old and new times can't sit
    side by side.
  - Rejected: deleting old times, which can't be undone and wipes history.
- **Phone input. The one sensible way:** a new module, `src/drive-app/flight-stick.js`, gives an
  analogue `{ x, y }` in −1..1 from the stick or tilt. The plane reads it alongside the keys:
  keys give ±1, the stick gives fractions.

## Decided

- **Momentum:** the plane moves along its *course*, which follows its heading at a grip rate. The
  rate is lower at higher speed, so the plane slides wider fast. Today it moves along its heading
  (`PlaneMode.move`).
- **Energy:** speed changes by about `g × sin(pitch)`. Climbing takes speed and diving gives it.
  The free plane's existing top-speed-by-height table still caps speed, and diving may exceed it
  briefly, by a margin, and then bleeds back. Course mode already has a `dive` share; it moves into
  these rules.
- **Stall:**
  - Below a stall speed while climbing, after a ~0.5 s warning, the nose drops and the plane
    sinks until speed recovers.
  - Free flight's stall speed is under the plane's least speed, so cruising never stalls.
- **Climb:** in free flight, low down, the climb and dive rate is at least 3× today's
  (`planeClimbRate`), responding about 3× faster, and still scales up with height. Course mode
  keeps its flat 70 m/s climb, which is already quick (*designer's call*). It gets momentum,
  energy and the stall. The builder tunes the numbers so a crater hoop at cruise is reachable.
- **Dash:**
  - It triggers on two taps of the same **arrow key** within 0.3 s (*designer's call*: the owner
    asked for "double-tap the left arrow"), or two flicks of the stick past 0.8 within 0.3 s:
    ←/→ a sideways dash, ↑/↓ a hop or dip. The arrows already steer and throttle, and quick
    double-taps are rare in normal steering. A/D, W/S, Space and Shift never dash.
  - The burst is ≈ +40 % speed sideways or vertically for ≈0.4 s, then a 1 s cooldown.
  - It scores as a trick with its own cap a pass (2) and the repeat halving, a kind of its own
    (`dash`) separate from rolls and loops. Its names are "Dash" and "Dash ×2", which
    `worker/drive/scores.js`'s `TRICK` pattern must accept (*designer's call*), or the stunt
    board would refuse runs with dashes.
  - In a hoop run it's allowed, but doesn't score points (hoop runs are timed, not scored), and its
    speed is within the new fastest speed.
- **The anti-cheat's fastest speed** for hoops becomes `boost × HOOP_HEADROOM` (for dives and
  dashes), defined in `plane-flight.js` and imported by `challenge-rules.js`. The builder sets
  `HOOP_HEADROOM` from the model's real maximum (3D speed, climb or dive included) and tests it.
  It also feeds `ghost-rules.js`'s per-sample check (`ghostFault`) and the least possible time
  (`least_ms`), which decides whether a ghost is plausible enough to race by default, so those
  shift with it. The tests must cover them.
- **Board version** (*designer's call*):
  - A migration adds `handling` to `challenges`, and every hoop challenge made from now on is
    `handling = 2`.
  - At deploy, each hoop challenge live in its period with `handling = 1` is retired: it's left
    out of the list and the boards, and a new one is made at the same place and route for the rest
    of the period. Its old rows stay stored.
  - A page still open from before that posts to a retired challenge is turned away ("That
    challenge is over", 403), as a post to any replaced challenge is; a reload picks up the new one.
  - A retired challenge isn't made final at deploy: the Worker finishes it at its period's end as
    any other (final ranks, placings, its ghosts let go). Hoop runs already ended (in their grace
    or finished) are left as they are.
  - The Earth's car challenges are untouched (`handling` 1, and nothing changes for them).
- **Stick and tilt:**
  - Stick: bottom left, ~120 px, translucent, only on touch screens while flying.
  - Tilt: the pause-menu switch "Tilt to fly", stored as `world-drive.tilt`, with a re-centre
    button.
  - The existing UP/DOWN/steer buttons are hidden while the stick is shown in the plane.

## Left to the builder

- All tuning numbers (grip by speed, stall speed, climb rates, dash size), judged by flying and by
  tests: level flight hands-off stays level, a steep slow climb stalls, a dive gains speed, and a
  crater hoop at cruise can be reached.
- The stall warning's look (HUD flash, wobble) and the stick's look, within the anti-goals.
- Tests:
  - node, for `plane-flight.js` and the plane rig in `test-drive-plane.mjs`
  - the Worker (version tag, the new fastest speed)
  - a UI test for the stick (`test-drive-ui.mjs` or a new file)
- Docs: `docs/world-drive.md` "Plane mode" and the hoop runs' section.
