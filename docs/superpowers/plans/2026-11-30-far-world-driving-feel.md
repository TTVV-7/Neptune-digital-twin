# Far-world driving feel Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** On the Moon, Mars, Vesta and Ceres, the car handles loose and harder to control, spins out
off solid boulders, and drives over rougher ground leaving fading tyre tracks and dust.

**Architecture:** A per-world `surface` (in `worlds.js`) feeds small pure rules
(`src/drive-surface.js`) that the Driver applies in `kartSteer` and `crash`. It's read live through a
`driver.surfaceOf()` hook that World Drive's `main.js` sets, returning `null` on Earth and during
challenge runs. Boulders follow the `world-hardware.js` pattern: they're built near the car only, and
their hidden boxes are added to what the Driver raycasts. Tracks are a new pooled-strip module fed
from `Driver.updateFx`. Ground detail is a shader change in `body.js`.

**Tech Stack:** three.js, plain ES modules, `node --test` (node tests over a Driver made with
`Object.create`, as in `scripts/test-drive-plane.mjs`), Playwright UI tests (`scripts/test-drive-*-ui.mjs`).

**Spec:** `docs/superpowers/specs/2026-11-30-far-world-driving-feel-design.md`

## Global Constraints

- The Earth is untouched: with `surfaceOf()` returning `null`, every handling, hit, effect and shader path behaves exactly as before.
- Challenge runs are untouched: `surfaceOf()` returns `null` while `challenges.run` is in `countdown` or `racing`.
- Nothing new goes over the live protocol (`live-protocol.js` unchanged).
- Everything scales with `driver.effects.detail` (touch: screen-fx.js's `TOUCH_DETAIL`), and with `effects.calm`, which means fewer and quieter particles.
- Starting values (tune by feel later; keep them as named constants in one place, `worlds.js`):
  Mars `{ grip: 0.6, oversteer: 0.6, trackLife: 15 }`, Moon `{ grip: 0.35, oversteer: 1, trackLife: 40 }`,
  Vesta and Ceres `{ grip: 0.25, oversteer: 1, trackLife: 40 }`.
- Grip floor after scaling: `GRIP_FLOOR = 1.2` (1/s), so the hovercraft (1.4) stays drivable.
- Boulders: 0.5 to 3 m across; none within 30 m of a start spot (places), a hardware site (`hardware-sites.js`), or a boost pad.
- House style: the repo's comment voice (full sentences, "why" comments), tabs, spaces inside parens, as in the surrounding code.

## Review Focus

1. **Holding straight at top speed on the Moon with no steering.** The car must track straight, with no slide building from nothing. Pinned in Task 2 (`straight line stays straight`).
2. **Pressing on into a boulder or lander at walking pace.** It must settle against it, not spin or jitter (`BUMP_MIN`). Pinned in Task 3 (`a nudge doesn't spin`).
3. **Switching worlds or ride mid-slide** (Moon → Earth through the orrery, or R respawn). The slip and spin must reset, and tracks must clear. Pinned in Task 2 (`start resets slide`) and Task 5 (`clear empties`).
4. **Turning into the plane while sliding or spinning.** The plane must not inherit the spin. Pinned in Task 3 (`flying ignores spin`).
5. **Boulders under the car when it's dropped in.** None near start spots, and none at a respawn either: a respawn is at a start spot or where the car last stood, which was clear. Pinned in Task 4 (`blocked spots stay clear`).

---

### Task 1: Surfaces and their rules

**Files:**
- Create: `src/drive-surface.js`
- Modify: `src/drive-app/worlds.js` (add `surface` to `moon`, `mars`, `vesta`, `ceres`, with the values from Global Constraints)
- Create: `scripts/test-drive-surface.mjs`; Modify: `package.json` (add `"test:drive-surface": "node --test scripts/test-drive-surface.mjs"`)

**Interfaces:**
- Produces:
  - `WORLDS[ id ].surface: { grip: number, oversteer: number, trackLife: number } | undefined` (undefined on Earth).
  - `GRIP_FLOOR = 1.2`
  - `surfaceHandling( handling, surface ) → handling`: a new object. With `surface` null it returns `handling` itself (same object). Otherwise `grip = max( GRIP_FLOOR, handling.grip * surface.grip )` and the rest is copied.
  - `OVERSTEER = { after: 0.5, from: 0.4, most: 30, build: 40, recover: 120, fade: 25 }`: steering held over `after` s above `from` × top speed builds extra slip at `build` °/s × `surface.oversteer`, up to `most`°. Counter-steering (steer opposite the slip) removes it at `recover` °/s, and no steering lets it fade at `fade` °/s.
  - `oversteer( state, { steer, speedShare, dt, surface } ) → state`, where `state = { held: number, extra: number }` (s, signed degrees: + is the tail out to the right). It's pure and returns a new state. With `surface` null it returns `{ held: 0, extra: 0 }`.
  - `HIT_SPIN = { per: 0.25, most: 4, decay: 1.5 }`
  - `spinFromHit( into, offCentre ) → number`: rad/s, `clamp( into * HIT_SPIN.per * offCentre, -most, most )`, where `offCentre` is in −1…1.

- [ ] **Step 1: Write the failing tests** in `scripts/test-drive-surface.mjs`:
  - `earth has no surface`: `WORLDS.earth.surface === undefined`, and for each of moon/mars/vesta/ceres, `surface.grip < 1`. Also `moon.grip < mars.grip` and `vesta.grip <= moon.grip`.
  - `null surface returns the same handling`: `surfaceHandling( h, null ) === h`.
  - `grip scales and floors`: `surfaceHandling( { grip: 12 }, { grip: 0.35 } ).grip ≈ 4.2`, and `surfaceHandling( { grip: 1.4 }, { grip: 0.25 } ).grip === 1.2`.
  - `no steering, no oversteer`: run `oversteer` for 5 s at `speedShare: 1, steer: 0` from `{ held: 0, extra: 0 }`. `extra` stays 0.
  - `held turn builds then caps`: `steer: 1, speedShare: 0.8` (Moon surface) for 0.4 s gives `extra === 0`. For 3 s it reaches `30` and doesn't exceed it.
  - `slow speed doesn't oversteer`: `speedShare: 0.3, steer: 1` for 3 s gives `extra === 0`.
  - `counter-steer recovers faster than it fades`: from `{ held: 0, extra: 30 }`, 0.2 s of opposite steer leaves less than 0.2 s of no steer does.
  - `spin is capped and signed`: `spinFromHit( 100, 1 ) === 4`, `spinFromHit( 100, -1 ) === -4`, and `spinFromHit( 4, 0 ) === 0`.
- [ ] **Step 2: Run** `npm run test:drive-surface`. Expected: FAIL (module not found).
- [ ] **Step 3: Implement** `src/drive-surface.js` and the `worlds.js` entries as in Interfaces. It imports nothing that needs a browser.
- [ ] **Step 4: Run** `npm run test:drive-surface`. Expected: PASS.
- [ ] **Step 5: Commit** `World Drive: far worlds' surfaces (grip, oversteer, track life) and their rules`.

### Task 2: Loose handling in the Driver

**Files:**
- Modify: `src/drive.js` (constructor: `surfaceOf = null` option and property. `start()`: reset slide state. `kartSteer()`: apply surface. `updatePose` area at the `lean`/`wheels` lines ~1142–1156: natural slide leans the body and counter-steers the wheels)
- Modify: `src/drive-app/main.js` (pass `surfaceOf` to `new Driver`, ~line 591)
- Test: `scripts/test-drive-surface.mjs` (add a `describe( 'Driver' )`, with a rig like `test-drive-plane.mjs`'s `rig()`)

**Interfaces:**
- Consumes: `surfaceHandling`, `oversteer`, `OVERSTEER` (Task 1).
- Produces:
  - `driver.surfaceOf: () => surface | null` (default `() => null`).
  - `driver.slip: { held, extra }` (reset to `{ held: 0, extra: 0 }` in `start()`).
  - `driver.sliding: number`, 0..1 (`|slip.extra| / OVERSTEER.most`, or the share of course-vs-heading gap over 35°, whichever is larger). It's read by Task 5 for track darkness and dust.
- In `kartSteer`, when not `drifting`, compute `const surface = this.surfaceOf?.() ?? null`, then `const h = surfaceHandling( this.handling, surface )`, and use `h.grip` in place of `handling.grip` in the slip line. For wheeled rides only (`! this.floats && ! this.handling.pivot`), update `this.slip = oversteer( this.slip, { steer: this.steer sign, speedShare: |speed| / topSpeed, dt, surface } )` and add `this.slip.extra` to `heading` growth: heading turns `extra` further than the course, so the tail swings. Space-drift code is untouched, and a natural slide never touches `driftLevel` or boosts.
- `main.js`: `surfaceOf: () => offEarth() && ! ( challenges?.run && [ 'countdown', 'racing' ].includes( challenges.run.phase ) ) ? WORLDS[ world ].surface ?? null : null`.

- [ ] **Step 1: Write the failing tests:**
  - `earth unchanged`: two rigs, one with no `surfaceOf` and one with `surfaceOf: () => null`. Run 3 s of the same steering sequence through `kartSteer`. `heading` and `course` are identical step by step.
  - `moon runs wider`: same 2 s of `steer: 1` at 25 m/s. With the Moon surface, `|heading − course|` is larger than on Earth.
  - `straight line stays straight`: Moon surface, 30 m/s, no steering for 10 s. `|heading − course| < 0.01°` and `slip.extra === 0`.
  - `hovercraft gets grip, not oversteer`: rig with `floats: true`, Moon surface, held steer for 3 s. `slip.extra === 0`.
  - `space-drift still pays`: Moon surface, hold Space + steer for 1 s at 25 m/s, release. `boost` is set, as on Earth.
  - `start resets slide`: set `slip = { held: 2, extra: 20 }`, call the reset path. `slip` is `{ held: 0, extra: 0 }` and `sliding === 0`.
- [ ] **Step 2: Run** `npm run test:drive-surface`. Expected: the new tests FAIL.
- [ ] **Step 3: Implement** as in Interfaces, including the `main.js` hook.
- [ ] **Step 4: Run** `npm run test:drive-surface && npm run test:drive-plane`. Expected: PASS (plane suite unchanged).
- [ ] **Step 5: Commit** `World Drive: loose, oversteering handling on the far worlds (not the Earth, not challenge runs)`.

### Task 3: Spin-out hits

**Files:**
- Modify: `src/drive.js` (`crash()` at ~2015: a branch before the `bounce`/`slide` choice, a new method `spinOut( ve, vn, wall, into )`, and yaw spin applied each grounded step in `kartSteer`)
- Test: `scripts/test-drive-surface.mjs`

**Interfaces:**
- Consumes: `spinFromHit`, `HIT_SPIN` (Task 1). `this.contact( wall )`, `this.setVelocity`, `this.payTricks( [ { name, points } ] )`, `POINTS.bounce`, `BOUNCE_SCORE`, `BUMP_MIN` (all existing in drive.js).
- Produces: `driver.spin: number` (rad/s about the upright, decays at `HIT_SPIN.decay` per s, and is reset in `start()`).
- In `crash()`: if `this.launch && this.surfaceOf?.() && ! this.flying && ! ( this.air && ! this.air.flight )`, call `spinOut` and return. `spinOut`:
  - If `into < BUMP_MIN`, stop as today.
  - Otherwise keep `TANGENT_KEEP` of the along-wall velocity plus `RESTITUTION` × `into` away from it, capped at `BOUNCE_MAX`. That's the same maths as `bounce()`'s ground branch, but with `vy` untouched (no launch).
  - Set `this.spin += spinFromHit( into, offCentre )`, where `offCentre` is where `contact( wall ).point` sits across the car's nose (−1 left corner … 1 right).
  - End any drift, and flash `WORDS` by `into` as `bounce` does.
  - If `into >= BOUNCE_SCORE`, `payTricks( [ { name: 'Wall bounce', points: POINTS.bounce } ] )`.
- While `spin` ≠ 0 on the ground, `heading += spin * RAD2DEG * dt`, and `course` follows at the surface grip, so the car rotates while skating. It decays by `HIT_SPIN.decay` per s, and below 0.05 rad/s it's zeroed.

- [ ] **Step 1: Write the failing tests** (rig whose `wallAhead` returns a fixed wall facing −north, with `contact()` stubbed to return a point at a given side):
  - `moon hit skates and spins`: Moon surface, 20 m/s square-on but hitting the right corner. Afterwards `vy === 0`, `spin !== 0`, and `speed > 0` away from the wall.
  - `earth hit unchanged`: no surface. `bounce()` runs as before (spy on `bounce`).
  - `a nudge doesn't spin`: Moon, `into = 2` m/s. `speed === 0` and `spin === 0`. Repeat 60 frames of pressing on: `spin` stays 0 and `heading` doesn't change.
  - `hard hit scores`: Moon, `into = 12`. `payTricks` was called once with `Wall bounce` worth `POINTS.bounce`. With `into = 6` it isn't called.
  - `spin decays`: `spin = 4`, 4 s of grounded steps. `spin === 0`.
  - `flying ignores spin`: rig `flying: true` with `spin = 3`. After the step, `heading` changes only by the plane's own turn (spin isn't applied), and `crash()` takes the existing path.
- [ ] **Step 2: Run** `npm run test:drive-surface`. Expected: the new tests FAIL.
- [ ] **Step 3: Implement** as in Interfaces.
- [ ] **Step 4: Run** `npm run test:drive-surface && npm run test:drive-plane`. Expected: PASS.
- [ ] **Step 5: Commit** `World Drive: hits on the far worlds skate and spin the car along the ground`.

### Task 4: Boulders

**Files:**
- Create: `src/drive-app/boulders.js`
- Modify: `src/drive-app/main.js` (create it next to `createWorldHardware`. Add `boulders.colliders` to `grounds()` for off-Earth, as `hardware.colliders` is. Call its `update` where hardware's is, and `setWorld` on world change)
- Test: `scripts/test-drive-boulders.mjs`; `package.json` (`"test:drive-boulders"`)

**Interfaces:**
- Produces:
  - `BOULDERS = { cell: 200, near: 600, far: 900, size: [ 0.5, 3 ], clear: 30, rimBoost: 4 }`: one placement cell is `cell` m. Only cells within `near` m of the car are built, and those past `far` are let go. `clear` m is kept free round blocked spots.
  - `bouldersIn( world, i, j, { freshness } ) → [ { east, north, size, yaw } ]`: pure and deterministic. Cell (i, j) is on a world-fixed grid in the frame `body-height.js` uses for its made-up craters (seeded the same way: an integer hash of world id, i, j). The count is drawn from the hash, 0–3 on plains, up to ×`rimBoost` where `freshness( east, north )` is high (near fresh crater rims: use `createGround`'s freshness or rim term if exposed; otherwise derive it from local slope via `heightAt`). Sizes are skewed small (`size[0] + (size[1]-size[0]) * r³`).
  - `createBoulders( { bodyOf, blocked } )` → `{ group, colliders, update( carLat, carLon ), setWorld( id ), dispose() }`. `blocked( lat, lon ) → boolean`, supplied by main.js from start spots (places.js), `hardware-sites.js` and active boost pads (pads.js), each with radius `BOULDERS.clear`.
  - One `InstancedMesh` per world (a low-poly lumpy icosahedron, ~40 tris, MeshStandardMaterial tinted from the world's dust/ground colour. Mars is reddish). Each boulder gets a hidden `Box3`-sized collider `Mesh` in `colliders`, as world-hardware.js builds its boxes. The box needs steep sides so `wallAhead` takes it as a wall.
  - Count scales with `driver.effects.detail`. Meshes and colliders are thinned together, so nothing invisible is ever hit.

- [ ] **Step 1: Write the failing tests:**
  - `same every time`: `bouldersIn( 'moon', 5, -3, … )` deep-equals a second call.
  - `sizes in range`: across 500 cells every size is in [0.5, 3], and the median is under 1.5.
  - `rims are rockier`: the mean count with `freshness: () => 1` is at least 2× the mean with `() => 0`.
  - `blocked spots stay clear`: run the filter `createBoulders` uses (exported as `keepBoulder( boulder, blocked )`) with a `blocked` that blocks a 30 m disc. No kept boulder is inside it.
  - `worlds differ`: moon cell (1, 1) ≠ mars cell (1, 1).
- [ ] **Step 2: Run** `npm run test:drive-boulders`. Expected: FAIL.
- [ ] **Step 3: Implement** `boulders.js` and wire it in `main.js`.
- [ ] **Step 4: Run** `npm run test:drive-boulders && npm run test:drive-moon-ui`. Expected: PASS. Then take one screenshot on the Moon (deviceScaleFactor 1) and look at it: boulders sit on the ground, not floating or buried.
- [ ] **Step 5: Commit** `World Drive: solid boulders on the far worlds, thickest round fresh craters`.

### Task 5: Tyre tracks and tyre dust

**Files:**
- Create: `src/drive-tracks.js`
- Modify: `src/drive.js` (`updateFx` at ~1892: pass `sliding`. Own a tracks instance made in `start()` when `surfaceOf()` is non-null, cleared in `start()`. Feed it each grounded frame with both rear-wheel world points)
- Modify: `src/drive-fx.js` (`update()` takes `dusty: 0..1`. While grounded and moving on a dusty world, emit tyre dust from `wheels` in the world dust colour (`tyres`), at a rate ∝ speed × (0.3 + 0.7 × dusty) × `effects.detail`, halved with `effects.calm`)
- Test: `scripts/test-drive-surface.mjs` (tracks are pure enough to test in node with three's BufferGeometry)

**Interfaces:**
- Consumes: `driver.sliding` (Task 2), `WORLDS[ id ].surface.trackLife` (Task 1), `driver.dust` colour (existing).
- Produces: `createTyreTracks( root, { life, colour, detail = 1 } )` → `{ add( left: Vector3, right: Vector3, up: Vector3, width: number, dark: number ), update( dt ), clear(), dispose(), count }`.
  - One ring-buffered `BufferGeometry` per wheel (max `Math.round( 600 * detail )` segments). A new segment is added when the wheel has moved ≥ 0.4 m from the last one.
  - Width = tyre width × (1 + `dark`). Alpha = (0.35 + 0.4 × `dark`) × (1 − age / `life`). Lifted 2 cm along `up` to avoid z-fighting, with `depthWrite: false` and `polygonOffset`.
  - Since the far worlds' frame moves with the car (`follow`), `root` must be the group that moves with the ground (`body.group`), not the scene, so tracks stay where they were laid.
- `driver.sliding` drives `dark` and `dusty` (`max( sliding, drifting ? 1 : 0 )`).

- [ ] **Step 1: Write the failing tests:**
  - `segments every 0.4 m`: add points 0.1 m apart for 4 m. `count` is 10 ± 1 per wheel.
  - `fades and drops`: `life: 2`. After `update( 2.1 )`, `count === 0`.
  - `ring buffer caps`: `detail: 0.5`, add 1000 segments. `count <= 300`.
  - `clear empties`: after `clear()`, `count === 0`.
  - `earth makes no tracks`: a Driver rig with `surfaceOf: () => null` → `this.tracks` is null after `start()`.
- [ ] **Step 2: Run** `npm run test:drive-surface`. Expected: the new tests FAIL.
- [ ] **Step 3: Implement** `drive-tracks.js`, the Driver wiring and the drive-fx dust.
- [ ] **Step 4: Run** `npm run test:drive-surface && npm run test:drive-moon-ui && npm run test:drive-mars-ui`. Expected: PASS. Add to `test-drive-moon-ui.mjs` a check that after driving forward ~3 s, the tracks' `count > 0` (expose it on `window.__drive` the way that test already reads driver state).
- [ ] **Step 5: Commit** `World Drive: tyre tracks and tyre dust on the far worlds`.

### Task 6: Rougher ground

**Files:**
- Modify: `src/drive-app/body.js` (`makeMaterial` fragment shader around `triplanar`, ~line 888. Optionally `gritTexture`)

**Interfaces:**
- No new exports. The `grit` sample becomes a mix of three scales (×1, ×0.23, ×0.051 of the current UV scale, so the three never line up), plus a broad patchiness term from the lowest scale that modulates albedo ±12%. A normal-ish shading wobble comes from the grit's screen-space derivative (`dFdx/dFdy` of the mixed value), giving small bumps, faded with distance as the existing grit already fades.
- Earth doesn't use this shader, so it's unaffected by construction.

- [ ] **Step 1: Take a "before" screenshot** on the Moon and Mars from the chase camera at a fixed start spot (deviceScaleFactor 1), using the existing UI test harness's drop-in.
- [ ] **Step 2: Implement** the shader change.
- [ ] **Step 3: Take "after" screenshots** from the same spots and compare: no visible tiling repeat across the near 100 m, patchiness visible, nothing too bright or noisy at a distance (no shimmer when moving). Check one frame at deviceScaleFactor 2 for the user.
- [ ] **Step 4: Run** `npm run test:drive-moon-ui && npm run test:drive-mars-ui && npm run test:drive-asteroids-ui && npm run test:drive-lens-ui`. Expected: PASS (the lens recolours the same shader).
- [ ] **Step 5: Commit** `World Drive: far worlds' ground detail at several scales, so it stops looking tiled`.

### Task 7: Docs and whole check

**Files:**
- Modify: `docs/world-drive.md` (a "Driving on the far worlds" section: surfaces, oversteer, spin-out hits, boulders, tracks. Say that the Earth and challenge runs are unchanged)

- [ ] **Step 1: Write the section.**
- [ ] **Step 2: Run** every drive suite: `npm run test:drive-surface && npm run test:drive-boulders && npm run test:drive-plane && npm run test:drive-levels && npm run test:drive-finds && npm run test:drive-live && npm run test:drive-ui && npm run test:drive-moon-ui && npm run test:drive-mars-ui && npm run test:drive-asteroids-ui`. Expected: all PASS.
- [ ] **Step 3: Run** `npm run build:drive`. Expected: builds with no errors.
- [ ] **Step 4: Commit** `World Drive docs: driving on the far worlds`.
