# Far-world driving feel: slippery grip, sliding hits, rougher ground, tyre tracks

World Drive, Moon / Mars / Vesta / Ceres. Piece 1 of 3 (then live weather for Supporter Pass
holders, then plane handling and double-tap moves, each designed separately). Parked for piece 3:
the owner's idea that a double-tapped arrow gives a short boost (dash) that way and feeds the trick
score.

## Why

Driving on the Moon, Mars and the asteroids isn't fun yet. It handles exactly like the Earth
(only gravity differs) and the ground reads as one small texture copy-pasted thousands of times,
with no trace of the car on it. The owner wants these worlds to feel **loose and harder to control**,
because difficulty is part of the fun, and to look like dusty, rough ground you leave marks in.

## Goals

1. **Slippery, harder handling per world.** The car runs wide in corners. Too much steering at
   speed swings the tail out and you have to catch it by steering into the slide. Loosest on the
   lowest-gravity worlds.
2. **Hits that slide and spin on the ground.** Hitting something on these worlds sends the car
   skating and rotating along the ground. It stays on its wheels instead of stopping dead (walls
   `slide`, a hit more square-on than `SLIDE_STOP`) or launching into the air (walls `bounce`).
   Today the only things to hit there are the hardware pieces' collision boxes (world-hardware.js)
   and the ground. Others' cars can't be hit, and that stays so. **Owner's decision: add scattered boulders
   that are solid**, so sliding hits have something to happen on and something to steer round.
3. **Ground that doesn't look tiled.** Detail at several sizes: broad light and dark patches,
   pebbles and stones, and small bumps in the shading.
4. **Tyre tracks.** Marks behind each wheel that fade over time. They're darker and wider while
   sliding, and last longer where there's no air (Moon, Vesta, Ceres) than on Mars.
5. **Tyre dust all the time on these worlds** while moving, in the world's dust colour, thicker
   while sliding.

## Non-goals

- **The Earth is untouched:** handling, hits, ground and effects all stay as they are.
- **Challenge runs are untouched.** Code and boards stay as they are, because they are about to
  become flying challenges. During a challenge run the car handles as it does today (no world
  grip factor).
- No new realistic tyre model, and no new vehicles.
- No change to the plane (that's piece 3).
- No change to the live protocol: others see your car's position and heading as now. Their tracks
  and dust may be drawn from what they're sent, but nothing new gets sent.

## Anti-goals (failure even if it "works")

- **Uncontrollable rather than hard.** A player who steers smoothly must be able to drive in a
  straight line and take a gentle corner without spinning. Losing it should come from overdoing
  it, not at random.
- Hits that pin the car spinning against a wall or jitter. Pressing on into a wall still has to
  settle (see `BUMP_MIN` today).
- Visibly slower frame rate on phones. Tracks, dust and ground detail all scale down with
  screen-fx.js's effects detail, and with "calm" for people who ask for less motion.
- Kart drift (Space) breaking or becoming pointless. It should still work and still pay boosts.
  Low grip is the ground under it, not a replacement.

## Approaches considered

**Handling**
- **Chosen: per-world surface factors on the existing handling.** Each world in
  `src/drive-app/worlds.js` gets a `surface` (e.g. `{ grip, slip, ... }`) that scales the
  vehicle's `HANDLING` in `src/drive.js`. With kart handling (`kartSteer`), the travel direction
  already follows the heading at `handling.grip` (1/s: `GRIP` 12 by default, 8 to 21 across the
  cars in cars.js), so lowering it makes the car slide. The world's factor multiplies each ride's
  own grip, so a grippy car stays grippier than a loose one. Cheap, tunable by feel, and the Earth is unaffected.
- Rejected: a new slip-angle tyre model for all vehicles. It's far more work and puts Earth's feel
  at risk.

**Tracks**
- **Chosen: fading strip meshes laid behind each wheel** (pooled, ring-buffered geometry draped
  on the ground at each wheel's contact point).
- Rejected: drawing tracks into the ground shader's texture. They'd persist, but these worlds'
  frame moves with the car (`follow` in main.js), which makes this much more complex.

**Ground**
- **The one sensible way:** extend the existing triplanar `grit` layer in
  `src/drive-app/body.js` (`makeMaterial`, `gritTexture`). Mix the grit at two or three scales
  with a broad low-frequency variation so no repeat is visible, and add a scatter of small stone
  instances around the car.

## Decided

- Order: grip and hits first, then ground, then tracks and dust. Each lands on its own and can be
  felt separately.
- **Grip by world (starting points, to be tuned by feel):** Mars slightly below Earth, the Moon
  well below, Vesta and Ceres lowest. Mars has the most grip of the four.
- **Oversteer:** beyond plain low grip (which makes the car understeer and run wide), steering
  hard at speed should build up slip that grows if you don't counter-steer, with a limit. Steering
  into the slide recovers it. This is what makes it "harder to control" rather than just floaty.
- **Hits on these worlds:** whatever the walls setting (slide or bounce), a hit turns into
  sliding plus a spin about the upright, scaled by how hard and how off-centre it was. No launch
  into the air. Scoring for wall bounces is left as is (a hit there just won't launch).
- **Controls are on/off keys** (`steerInput()` is -1, 0 or 1; touch buttons the same). *Builder's
  call, by the designer:* oversteer builds up from how long steering is held at speed. "Smooth"
  means tapping and short holds, and a long hold at speed swings the tail out.
- **A natural slide isn't a drift.** *Designer's call:* it doesn't light drift tiers or pay boosts.
  Space-drift is still the only way to earn a boost, and Space-drift on loose ground is how you
  take a corner fast on purpose. A natural slide can still lean the body and counter-steer the
  wheels for looks. A hit ends a Space-drift as today.
- **Scoring.** *Designer's call:* a sliding hit at `BOUNCE_SCORE` m/s or more still scores the
  wall bounce's points (`POINTS.bounce`), so trick mode doesn't lose them on these worlds. This
  needs a scoring path outside the jump-only `air.hits`.
- **Rides.** *Designer's call:* the grip factor applies to every ride, clamped to a floor (the
  hovercraft's 1.4 must stay drivable). The oversteer build-up applies only to wheeled rides, not
  the hovercraft (it already slides) or tracked rides with `pivot`.
- **Tracks are new work**, not an extension: drive-fx.js has no tyre-mark system today.
- **Tracks last longer** on worlds without air (body.js `LOOKS[ world ].air` is false) than on
  Mars.
- **Dust colour** comes from the world (`LOOKS[ world ].dust`, already passed as `driver.dust`).

- **Boulders** are real on all four worlds. On the Moon they're thrown out round young craters,
  Mars has boulder fields, and Vesta and Ceres have blocks round their craters. They're metres
  across, too small for the height data, so they're placed procedurally and the same way every
  time (seeded by position, like the made-up craters in body-height.js), thickest round crater
  rims and sparse on open plains. Mars's are reddish, and the others take the ground's grey.
  Only boulders near the car exist as colliders and meshes (instanced, streamed as it drives) to
  stay cheap on phones. They're big enough to see and steer round (roughly 0.5 to 3 m), with small
  stones as decoration only (Goal 3). Boulders must never be placed on a start spot, a hardware
  piece or a boost pad.

## Left to the builder

- Exact numbers: grip and slip per world, oversteer build-up and limit, hit slide and spin
  amounts, track lifetime and width, stone density.
- How the surface factor combines with a ride's own handling (e.g. the hovercraft, already at grip
  1.4, shouldn't become undriveable. Clamping to a floor is fine).
- Whether tracks and dust are also drawn for others' cars (ghosts.js) or only your own. Your own
  is required.
- Small decorative stones as geometry or as shading only, whichever holds the frame rate on
  phones. Boulder density, size mix and streaming radius.
- Tests: extend the node tests (scripts/test-drive-*.mjs) to check that Earth handling is
  unchanged, that a challenge run uses Earth grip, and that the far worlds' factors apply. Add a
  UI check on the Moon (scripts/test-drive-moon-ui.mjs) that tracks appear.
- Document the change in docs/world-drive.md.
