# World Drive: more vehicles and hi3D icons, implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add about 29 library vehicles as drivable rides (most free with levels, the showpieces with the
Supporter Pass), and replace the emoji on achievements, Discovery kinds, level titles and upgrades with
hi3D icons.

**Architecture:** The new rides go through the existing construction-ride path (`works.js` tuning, a
`catalog.js` id list, a library model, a `drive/public/works/<id>.webp` thumbnail). Each is unlocked by a
level reward (`levels.js` `ride()`) or by the pass (`pro: true` on its `works.js` entry), instead of an
achievement. The icons are pre-made WebP files in `drive/public/icons/`, shown by one helper that falls
back to the emoji when a picture fails to load.

**Tech Stack:** Vanilla JS modules, three.js, Vite, Cloudflare Worker, node:test with Playwright.

**Spec:** `docs/superpowers/specs/2026-11-29-drive-vehicles-and-icons-design.md`

## Global Constraints

- No maker's name in any in-game name. Drop any model with a visible logo or decal. The credit line stays.
- Only models whose licence (in `public/library/CREDITS.md`) is CC BY, CC0, or the project's own CAD.
- Level vehicles are free at their level and unlocked at once by the pass (`ride()` rewards already carry
  `pass: true`). Pass vehicles are pass only.
- Discoveries get one icon per **kind**, never per place.
- Icons: 96 × 96 WebP, ≤ 12 KB each, in `drive/public/icons/<group>/<id>.webp`, `loading="lazy"`. The
  emoji or SVG shows if the picture fails.
- Badge frames keep their CSS-drawn `level-badge` (the reward shows the real frame people get). This
  narrows the spec: the 6 badge icons are dropped.
- Free Earth drives and the Worker's limits don't change.

## Review Focus

1. **A works ride with no achievement** (a level or pass one): `RIDE_FEATS[id]` is undefined. Every
   `RIDE_FEATS[ ... ].x` lookup (vehicles.js:75, :134, worker/drive/achievements.js:187, live.js) must
   treat it as "no feat", not crash. Test: Task 1's Worker test posts a score with a level works ride and
   gets 200, not 500.
2. **Ride reward pictures:** `profile.js` `icon()` loads `cars/thumbs/<id>.webp` for every ride reward. A
   works ride's picture is `works/<id>.webp`. Test: Task 2 checks the level-3 reward's img src.
3. **The pass sheet's ride count and pictures:** `pass.js` counts `PASS_CARS` and `PRO_RIDES` only, and
   loads car thumbnails. The pass works rides have to be counted and shown with `works/` pictures.
   Test: Task 2.
4. **An icon that fails to load** (offline, blocked, a missing file) has to show the old emoji, not an
   empty circle. Test: Task 4 routes `/icons/**` to 404 and checks the emoji text.
5. **The published site:** `vite.drive.config.js` publishes only `LIBRARY_VEHICLES` + `WORKS_RIDES`
   models, and the new icons folder has to be copied too. Test: Task 2 and Task 4 build and check `dist`
   for one new model and one icon.

---

### Task 0: Setup and the vehicle check

**Files:**
- Modify: `docs/superpowers/specs/2026-11-29-drive-vehicles-and-icons-design.md` (the final list)

- [ ] **Step 1:** `npm ci`, then `npm run test:drive-levels` → passes (the baseline).
- [ ] **Step 2: Licence check.** For each candidate, read its line in `public/library/CREDITS.md`. Drop any
  that isn't CC BY or CC0 (own CAD models have no line and are fine).
- [ ] **Step 3: Logo check.** Render each remaining candidate with `node scripts/drive-car-thumbs.mjs --works <id>`
  (after Task 1 adds it to `WORKS_RIDES`; until then, render it from `public/library/<id>.webp` and the
  library viewer) and look at it. Drop any with a readable maker's badge or logo.
- [ ] **Step 4:** Write the final list into the spec's line-up table. The candidates:

| Level | id → in-game name |
|---|---|
| 2 | `car-sedan` → Sedan |
| 3 | `mini-excavator-cad` → Mini excavator |
| 7 | `cargo-van` → Cargo van |
| 10 | `forklift-5000lb` → Forklift |
| 12 | `water-truck-4000gal` → Water truck |
| 14 | `flatbed-truck-loaded` → Flatbed truck |
| 18 | `backhoe-loader-cad` → Backhoe |
| 20 | `step-van` → Delivery van |
| 23 | `roller-tandem` → Tandem roller |
| 25 | `dump-truck-tandem` → Dump truck |
| 27 | `box-truck-16ft` → Box truck |
| 28 | `excavator-wheeled-13t` → Wheeled excavator |
| 31 | `semi-tractor-t800` → Semi truck |
| 33 | `fuel-lube-truck` → Fuel truck |
| 35 | `scissor-lift-32ft` → Scissor lift |
| 37 | `motor-grader` → Grader |
| 38 | `container-handler-empty` → Container handler |
| 43 | `excavator-20t-detailed` → Excavator |
| 46 | `compact-track-loader` → Track loader |
| 48 | `railcar-mover` → Railcar mover |

**Pass:** `fire-engine-pumper` Fire engine, `ambulance-type-3` Ambulance, `school-bus` School bus,
`crane-truck-50t` Crane truck, `crane-all-terrain` All-terrain crane, `crane-crawler` Crawler crane,
`concrete-boom-pump-38m` Boom pump, `boom-lift-40ft` Boom lift, `excavator-40t` Big excavator.

- [ ] **Step 5:** Commit the spec update.

### Task 1: The rides' data and unlocks

**Files:**
- Modify: `src/drive-app/works.js` (entries: `{ id, name, blurb, pro?, drive }`)
- Modify: `src/drive-app/catalog.js` (`WORKS_RIDES` gets the new ids)
- Modify: `src/drive-app/levels.js` `REWARDS` (a `ride( level, id, name )` for each level vehicle)
- Modify: `src/drive-app/vehicles.js:66-80, 127-145`
- Modify: `worker/drive/achievements.js:150-190`, `worker/drive/live.js` (feat lookups by `rideFeat()` only)
- Test: `scripts/test-drive-levels.mjs`

**Interfaces:**
- Produces: works entry field `pro: boolean` (default false). A vehicle object from `loadVehicles()` for a
  works ride has `feat: string | null`, `pro: boolean`, `thumb: works/<id>.webp`.
- `rideLocked(vehicle, who)` and `rideUnlock(vehicle)` in vehicles.js go to the feat path only when
  `vehicle.feat` is truthy. Otherwise they fall through to levels.js's `rideLocked` and `rideUnlock`, which
  already handle `pro` and level rewards.

- [ ] **Step 1: Write the failing tests** in `scripts/test-drive-levels.mjs`:
  - `test( 'new works rides: each is a level reward or a pass ride, never both, never a feat' )`: for every
    id in `WORKS_RIDES` not in `RIDE_FEATS`, assert exactly one of `rideLevel(id) !== null` or
    `WORKS.find(w => w.id === id).pro === true`. Assert `rideLevel('mini-excavator-cad') === 3`, and that
    `lockedFor({ id: 'fire-engine-pumper', pro: true }, { pro: false, level: 50 })` is true and is false with
    `{ pro: true }`.
  - `test( 'level works ride scores like any car' )`: in the existing Worker harness (next to line 1115),
    post a score with `vehicle: 'mini-excavator-cad'` → status 200, not 403 or 500.
  - Every new id is in `RIDE_IDS` and live-protocol's `VEHICLES` (export it if needed).
- [ ] **Step 2:** `npm run test:drive-levels` → the new tests FAIL.
- [ ] **Step 3: Implement.**
  - Add the works entries with handling. Use the existing 8 as the scale: cranes and the boom pump have a
    top speed of 30–45 and wide turns (`turn` ~[70, 35]). The forklift is 25 and twitchy (`turn` [170, 110]).
    Excavators on tracks are 18–25 with `pivot` 60–80. Vans and the sedan are 110–140 with car-like grip.
    The semi and buses are 100.
  - Add the ids to `WORKS_RIDES`, and a `ride()` reward for each level vehicle.
  - In vehicles.js, set `feat: RIDE_FEATS[ work.id ]?.feat ?? null` and `pro: !! work.pro`.
  - In the Worker, guard `RIDE_FEATS[ vehicle ].unlock` with `rideFeat( vehicle )` first.
- [ ] **Step 4:** `npm run test:drive-levels` → PASS (fix any existing count assertions that move with the
  new rewards, and say why in the commit).
- [ ] **Step 5:** Commit "World Drive: N more drivable vehicles, free with levels or with the pass".

### Task 2: Pictures, the Garage, the pass sheet and the published site

**Files:**
- Create: `drive/public/works/<id>.webp` for each new ride (`node scripts/drive-car-thumbs.mjs --works`)
- Modify: `src/drive-app/profile.js:389` (ride reward picture)
- Modify: `src/drive-app/pass.js` (count and show the pass works rides)
- Modify: `public/library/CREDITS.md` only if a credit is missing; the credits under the picker already read
  `item.source`
- Test: `scripts/test-drive-levels-ui.mjs`

**Interfaces:**
- Consumes: Task 1's `WORKS` (`pro`), `WORKS_RIDES`, `RIDES` from levels.js.
- Produces: `rideThumb( id ): string` in `src/drive-app/vehicles.js`, which returns `works/<id>.webp` for a
  `WORKS_RIDES` id and `cars/thumbs/<id>.webp` otherwise. profile.js and pass.js both use it.

- [ ] **Step 1: Write the failing UI tests:**
  - At level 1, the Garage card `[data-id="mini-excavator-cad"]` is `.locked` with the chip `Lv 3 · or Pass`.
    `[data-id="fire-engine-pumper"]` shows `Pass`. With the pass set, both are unlocked.
  - The profile's level-3 reward `img.ride-thumb` src ends in `/works/mini-excavator-cad.webp`.
  - The pass sheet's `.ride-icons` holds an icon labelled `Fire engine`, its img src under `/works/`, and
    the `.rides b` count includes the pass works rides.
  - Driving `mini-excavator-cad` (pass on) loads its model, as the existing works-ride drive test does at
    line ~1291 (extend that loop: it iterates `WORKS_RIDES`).
- [ ] **Step 2:** `npm run test:drive-levels-ui` → FAIL.
- [ ] **Step 3: Implement** `rideThumb`, use it in profile.js and pass.js, and add the pass works rides to
  the sheet's count and icons ("N cars, N work vehicles and N built rides"). Render the thumbnails.
- [ ] **Step 4:** `npm run test:drive-levels-ui` → PASS. `npm run build:drive` (or whichever script builds
  `vite.drive.config.js`) → `dist` holds `library/mini-excavator-cad.glb` and `works/fire-engine-pumper.webp`.
- [ ] **Step 5:** Look at the rendered Garage at phone and desktop width (a screenshot each). Commit.

### Task 3: Generate the icons with hi3D

**Files:**
- Create: `exports/icons-src/<group>/<id>.png` (hi3D originals, kept for redos)
- Create: `drive/public/icons/{achievements,finds,titles,upgrades}/<id>.webp`
- Create: `scripts/drive-icons.mjs` (originals → 96 px WebP; Playwright canvas or sharp, whichever is
  already installed; no new dependency)

- [ ] **Step 1: Write one style prompt** and test it on 3 icons with Nano-Banana 2 at 1:1: "Glossy stylised
  3D game icon of {subject}, a single object, centred, soft studio light from the top left, rich saturated
  colours, on a flat solid #10141f background, no text, no letters, no border." Look at all three. Adjust once
  if needed.
- [ ] **Step 2: Generate.** That's 46 achievements (subject from each `ACHIEVEMENTS` entry's `goal`), 13
  Discovery `KINDS` (by `label`), 25 titles (by name) and 4 upgrades (by `UPGRADES[part].name` and `does`):
  88 in all, at about 4 points each. Submit in batches. Download each output to `exports/icons-src/`.
- [ ] **Step 3: Review every picture.** Regenerate any with text in it, an off style, or the wrong subject.
- [ ] **Step 4:** `node scripts/drive-icons.mjs` crops each to a circle, scales it to 96 px and writes
  WebP. Check that every file is ≤ 12 KB and that there's one per id (a node:test check in
  `scripts/test-drive-levels.mjs`: each `ACHIEVEMENTS` id, `KINDS` key, title id and `UPGRADES` key has a file).
- [ ] **Step 5:** Commit.

### Task 4: Show the icons

**Files:**
- Create: `src/drive-app/icons.js`
- Modify: `src/drive-app/achievements.js:139`, `src/drive-app/finds.js:352, :490`, `src/drive-app/profile.js:387-388`
- Modify: `vite.drive.config.js` if `drive/public/icons/` isn't already copied (drive/public is the site's
  public dir, so it probably is: check `dist`)
- Test: `scripts/test-drive-levels-ui.mjs`, `scripts/test-drive-finds-ui.mjs`

**Interfaces:**
- Produces: `iconPicture( group: 'achievements'|'finds'|'titles'|'upgrades', id: string, fallback: string, { html = false } = {} ): HTMLElement`.
  It returns a span holding an `<img src="icons/<group>/<id>.webp" alt="" loading="lazy" decoding="async">`.
  On the img's `error`, it replaces itself with the fallback (text, or HTML when `html: true` for the SVG
  icons in profile.js).

- [ ] **Step 1: Write the failing tests:**
  - The achievements dialog's `km-10` row `.icon img` src ends `/icons/achievements/km-10.webp`.
  - A Discovery card's `.finds-card-icon img` src is under `/icons/finds/crater.webp` for a crater.
  - The profile's title reward icon img is under `/icons/titles/`.
  - With `page.route('**/icons/**', r => r.fulfill({ status: 404 }))`, the `km-10` icon's text is `🛣️`.
- [ ] **Step 2:** Run them → FAIL.
- [ ] **Step 3: Implement** `iconPicture` and use it in the four places. Size the img to fill the existing
  38 px circle (`width: 100%; height: 100%; border-radius: 50%`). The locked-achievement grayscale filter
  carries on working.
- [ ] **Step 4:** Run `npm run test:drive-levels-ui` and `npm run test:drive-finds-ui` → PASS. Build, and
  check that `dist/icons/achievements/km-10.webp` exists.
- [ ] **Step 5:** Screenshot the achievements dialog, a Discovery card and the levels screen. Look at them.
  Commit.

### Task 5: Docs and the pull request

- [ ] **Step 1:** Update docs/world-drive.md ("Achievements and rewards", "Levels", "Supporter Pass") with
  the new rides and icons. Update the catalog.js comment on the brand rule.
- [ ] **Step 2:** Run every `test:drive-*` script touched → PASS.
- [ ] **Step 3:** Push and open the pull request (the user asked for one at the end).
