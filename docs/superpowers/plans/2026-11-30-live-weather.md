# Live Weather Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Supporter Pass holders driving on the Earth see the real current weather (sky, clouds,
fog, rain, snow, storms, wind). With "Weather effects" on, the wind pushes them sideways in the
air.

**Architecture:**
- **Server.** A Worker route `GET /api/weather` serves supporters and the owner only. It looks up
  OpenWeather's free Current Weather API per 0.25° cell and caches each answer for 15 minutes in
  D1, under a global daily cap and a per-account cap, both counted in D1.
- **Page rules.** Plain rules in `src/drive-app/weather-rules.js` (tested in node) turn an answer
  into a "look", a chip text and a wind vector.
- **Page drawing.** `src/drive-app/weather.js` draws the look and feeds `driver.wind`.
- **The push.** `Driver.move` adds the wind's push in the air.

**Tech Stack:** Cloudflare Workers + D1, three.js, `node --test` (with `scripts/test-drive-worker.mjs`'s `sqliteD1()` pattern for D1), Playwright UI tests on the Vite dev server.

**Spec:** `docs/superpowers/specs/2026-11-30-live-weather-design.md`

## Global Constraints

- Cost is always $0. Use OpenWeather Current Weather `https://api.openweathermap.org/data/2.5/weather?lat=&lon=&units=metric&appid=KEY`, never One Call.
- Caps, read from env with these defaults:
  - `WEATHER_DAILY_CAP`: 1000 uncached lookups a UTC day across everyone.
  - `WEATHER_PER_ACCOUNT`: 100 a UTC day per account.
  - Both are counted *before* calling OpenWeather.
- Caching: a cell is 0.25°, an answer is cached 15 minutes, and a failed lookup is cached as "none" for 5 minutes.
- Who gets it: only a signed-in supporter (`isSupporter`) or an admin (`isAdmin`). Everyone else, and every failure, gets `204`.
- The key `OPENWEATHER_API_KEY` is a Worker secret and never reaches the page.
- Fog distance is never under 250 m.
- Particles scale with `driver.effects.detail`, are halved by `effects.calm`, and are never drawn off the Earth.
- Wind push:
  - Horizontal only.
  - In the air only: a car jump, or the plane. Nothing on the ground.
  - Never during a challenge run (`countdown`/`racing`).
  - Only when both switches are on.
  - Push is `AIR_DRIFT` = 0.3 × the wind (m/s) for car jumps and `PLANE_DRIFT` = 0.7 × the wind for the plane, added to the movement each step.
- Rain is version B: thin bold streaks, a wet darker road with small faint splash rings, small running drops on the screen in moderate and heavy rain only, and no round "bubble" drops.
- Snow: six-armed flake sprite, three sizes.
- Strengths: light, moderate or heavy.
- The chip shows the wind when it's ≥ 8 m/s, as km/h. Gusts start above 10 m/s.
- Switches, kept in the browser:
  - "Live weather": `world-drive.weather`, default on.
  - "Weather effects": `world-drive.weather-effects`, default on, and only acts while Live weather is on.
- Nothing is sent over the live protocol.

## Review Focus

1. **The page asks while signed out or after the pass lapses.** It must get no weather and no chip, and the page must not show an error. Pinned in Task 1 (`non-supporter gets 204`) and Task 4 (`signed out: no chip`).
2. **Leaving the Earth (orrery → Moon) with rain falling.** Rain, fog, the sky dome and the screen drops all go at once, and `driver.wind` becomes null. Pinned in Task 4 (`off the Earth it all goes`).
3. **A challenge run in a gale.** `driver.wind` is null for the whole run. Pinned in Task 4 (`challenge: no wind`).
4. **The cap reached mid-day.** Answers already cached keep being served until they expire. Pinned in Task 1 (`cap reached: cached still served`).
5. **OpenWeather returns 401 (bad key) or garbage JSON.** The server returns 204 and caches "none" for 5 minutes, so it doesn't hammer OpenWeather. Pinned in Task 1 (`bad answer cached as none`).

---

### Task 1: Worker weather (lookup, caches, caps, route)

**Files:**
- Create: `worker/drive/migrations/0024_weather.sql`
- Create: `worker/drive/weather.js`
- Modify: `worker/drive/index.js`
  - Add the route `{ method: 'GET', path: '/api/weather', handler: getWeatherRoute }` to `ROUTES`.
  - `getWeatherRoute = context => getWeather( context, whoIsVisiting )`.
  - Document the env names in the header comment block next to `GEOCODE_PER_VISITOR`.
- Create: `scripts/test-drive-weather.mjs`
- Modify: `package.json`: add `"test:drive-weather": "node --test scripts/test-drive-weather.mjs"`.

**Interfaces:**
- Produces:
  - `CELL = 0.25`, `FRESH = 15 * 60e3`, `FAILED = 5 * 60e3`.
  - `cellOf( lat, lon ) → string`: `"${ floor( lat / CELL ) },${ floor( lon / CELL ) }"`.
  - `conditionOf( id: number ) → { kind, strength }`:
    - `kind` is `clear | clouds | fog | rain | snow | storm`.
    - `strength` is `light | moderate | heavy`.
    - Codes:
      - 2xx → storm (heavy for 202, 212, 221, 232; light for 200, 210, 230; else moderate).
      - 3xx → rain light.
      - 500, 520 → rain light; 501, 521, 531 → rain moderate; 502–504, 522 → rain heavy; 511 → rain moderate.
      - 600, 612, 615, 620 → snow light; 601, 611, 613, 616, 621 → snow moderate; 602, 622 → snow heavy.
      - 7xx → fog moderate.
      - 800 → clear light.
      - 801–802 → clouds light; 803 → clouds moderate; 804 → clouds heavy.
      - Unknown codes → clear light.
  - `answerOf( owm ) → { kind, strength, temp, text, wind, windFrom, cloud, visibility }`, from `weather[0].id`, `weather[0].description`, `main.temp`, `wind.speed`, `wind.deg`, `clouds.all / 100`, and `visibility` (default 10000). It returns null when `weather[0].id` isn't a number.
  - `weatherFor( { env, now, account, lat, lon, fetch } ) → answer | null`. `account` is the id string, and `answer.until` is set.
  - `getWeather( context, who ) → Response`:
    - `who( context )` returns `{ supporter: account|null, admin: bool }`.
    - Account for an admin: `( await currentAccount( context ) )`. Check `whoIsVisiting`'s shape; if it doesn't return the admin's account, call `currentAccount` here.
    - It validates `lat` in [-90, 90] and `lon` in [-180, 180] (else 400).
    - It answers `json( answer )` or `new Response( null, { status: 204 } )`.
- Migration tables:
  - `weather_cells( cell TEXT PRIMARY KEY, body TEXT, until INTEGER NOT NULL )`, where `body` is NULL for "none".
  - `weather_days( day TEXT PRIMARY KEY, count INTEGER NOT NULL )`.
  - `weather_accounts( day TEXT NOT NULL, account TEXT NOT NULL, count INTEGER NOT NULL, PRIMARY KEY ( day, account ) )`.
  - Counting is one statement each:
    - Insert the row at 0 if missing.
    - Then `UPDATE … SET count = count + 1 WHERE … AND count < ?cap RETURNING count`.
    - No row back means over the cap.
    - Count the account before the day.
  - Rows for earlier days are deleted on the first count of a new day.

- [ ] **Step 1: Write the failing tests** in `scripts/test-drive-weather.mjs`. Copy `sqliteD1()` from `scripts/test-drive-worker.mjs` (it loads every migration). Use a stub `fetch` that records calls and returns a canned OpenWeather body (`{ weather: [ { id: 501, description: 'moderate rain' } ], main: { temp: 11.2 }, wind: { speed: 12.5, deg: 270 }, clouds: { all: 90 }, visibility: 6000 }`). Tests:
  - `cells`:
    - `cellOf( 51.51, -0.13 ) === '206,-1'`.
    - `cellOf( -33.9, 151.2 ) === '-136,604'`.
  - `conditions`:
    - 501 → rain moderate, 502 → rain heavy, 600 → snow light, 602 → snow heavy, 741 → fog.
    - 211 → storm, 800 → clear, 804 → clouds heavy, 999 → clear light.
  - `answer`: `answerOf( canned )` deep-equals `{ kind: 'rain', strength: 'moderate', temp: 11.2, text: 'moderate rain', wind: 12.5, windFrom: 270, cloud: 0.9, visibility: 6000 }`.
  - `one lookup shared for 15 minutes`:
    - Two accounts in the same cell within 14 minutes make 1 fetch.
    - At +16 minutes, 2 fetches.
    - `until` equals the cache time + 15 minutes.
  - `the key stays on the server`: the fetched URL has `/data/2.5/weather`, `units=metric` and `appid=KEY`. The answer JSON doesn't contain `KEY`.
  - `no key: null and no fetch`.
  - `daily cap`: with `WEATHER_DAILY_CAP: '2'`, three different cells give answers for 2 and null for the third, and fetch runs twice.
  - `cap reached: cached still served`: after the cap, the first cell again (within 15 minutes) still returns its answer.
  - `per-account cap`: `WEATHER_PER_ACCOUNT: '1'` lets one account through 1 uncached lookup. Another account still gets through.
  - `counted before the call`: a fetch that throws still uses up a count.
  - `bad answer cached as none`:
    - Fetch returns 401 → null.
    - A second ask within 5 minutes makes no fetch.
    - After 6 minutes it fetches again.
  - `new day starts afresh`: after the cap is reached, the next UTC day allows lookups again and the old day rows are gone.
  - `non-supporter gets 204`: `getWeather` with `who → { supporter: null, admin: false }` gives status 204, and fetch isn't called.
  - `admin gets weather`: `who → { supporter: null, admin: true }` gives 200 with a body.
  - `bad coordinates`: `lat=95` gives 400.
- [ ] **Step 2: Run** `npm run test:drive-weather`. Expected: FAIL (module not found).
- [ ] **Step 3: Implement** the migration and `worker/drive/weather.js` as in Interfaces, and wire the route in `index.js`. `fetch` defaults to `globalThis.fetch`. Use the same `json()` helper the other worker modules use.
- [ ] **Step 4: Run** `npm run test:drive-weather && npm run test:drive-worker`. Expected: PASS. The worker suite proves the new migration applies with the others.
- [ ] **Step 5: Commit** `World Drive Worker: live weather for supporters (OpenWeather's free Current Weather, cached by cell, capped)`.

### Task 2: Page rules (look, chip, wind)

**Files:**
- Create: `src/drive-app/weather-rules.js`
- Test: `scripts/test-drive-weather.mjs` (a second `describe`)

**Interfaces:**
- Consumes: the answer shape from Task 1.
- Produces:
  - `lookOf( answer ) → look`, where look is `{ sky: [ top, horizon ], clouds: { cover, light, dark }, fog: { colour, near, far }, light, rain, snow, drops, splash, flash }`.
    - `sky` colours are hex numbers. `light` is the share of the normal light.
    - `rain` and `snow` are particle counts at detail 1. `drops` is the count of drops on the screen. `splash` is a boolean. `flash` is true for storms.
    - Take the values from the mock-up's `LOOKS` (rain light/moderate/heavy = 700/2500/6000 streaks, snow 500/1800/4500 flakes, drops 0/16/34, storm rain 5000 with flash).
    - Rain version B: no drops in light rain.
    - `fog.far` is `max( 250, min( fog.far, answer.visibility ) )`, and `fog.near` is `< fog.far`.
    - `clouds.cover` is from `answer.cloud`.
    - `null` → `null`.
  - `chipOf( answer ) → string`: for example `"11°C · Moderate rain · 45 km/h wind"`.
    - Temp is rounded, with a typographic minus.
    - The text's first letter is capitalised.
    - The wind part only shows when `wind ≥ 8`, as `round( wind * 3.6 )`.
  - `windOf( answer, t ) → { east, north } | null` (m/s, the way the air moves, i.e. from `windFrom` + 180°).
    - Above 10 m/s it's scaled by a smooth gust factor in [0.6, 1.4] varying over a few seconds of `t`.
    - At or below 10 m/s it's steady.
    - `null` → `null`.
  - `cellOf( lat, lon )`: the same as the Worker's. Import or duplicate it, and test that both agree.

- [ ] **Step 1: Write the failing tests:**
  - `look: heavy rain is darker, foggier and busier than light`: compares light, fog.far and rain between the light and heavy answers.
  - `look: rain B has no screen drops in light rain`.
  - `look: fog never under 250 m`: `visibility: 50` → `fog.far >= 250` and `fog.near < fog.far`.
  - `look: snow has flakes and no rain`; `look: clear has none`.
  - `look: storm flashes`.
  - `chip`:
    - `chipOf( moderate rain at 11.2°C, wind 12.5 )` === `'11°C · Moderate rain · 45 km/h wind'`.
    - `−3°C · Snow` for −2.6°C with wind 3.
  - `wind`:
    - `windOf( { wind: 5, windFrom: 270 }, 0 )` gives east ≈ 5 and north ≈ 0 (from the west, blowing east).
    - From 0° (north) gives north ≈ −5.
    - At 15 m/s, magnitudes over 0–20 s vary within 15×[0.6, 1.4] and aren't all equal.
    - At 8 m/s, steady.
  - `cells agree`: `weather-rules.js` `cellOf` equals the Worker's on 50 random points.
- [ ] **Step 2: Run** `npm run test:drive-weather`. Expected: the new tests FAIL.
- [ ] **Step 3: Implement** `src/drive-app/weather-rules.js`. It's pure, with no browser imports.
- [ ] **Step 4: Run** `npm run test:drive-weather`. Expected: PASS.
- [ ] **Step 5: Commit** `World Drive: live weather's looks, chip and wind (rules)`.

### Task 3: Wind push in the Driver

**Files:**
- Modify: `src/drive.js`
  - A `wind = null` property, `{ east, north }` in m/s.
  - In `move( dt )`, add the push to the movement before `wallAhead`: `AIR_DRIFT = 0.3` when airborne and not flying (`! this.grounded && ! this.flying`), `PLANE_DRIFT = 0.7` when `this.flying`, nothing on the ground.
  - It's added to `ve`/`vn` for this step only. `this.speed` and `this.course` are never changed, so turns and air time are untouched.
- Test: `scripts/test-drive-surface.mjs` (a `describe( 'Wind' )`, reusing its Driver rig with `wallAhead: () => null`)

**Interfaces:**
- Produces: `driver.wind: { east, north } | null`, set by the page each frame.

- [ ] **Step 1: Write the failing tests:**
  - `on the ground: no push`: grounded, speed 0, wind east 10, `move( 1 )`. East is unchanged.
  - `a jump is pushed`: `grounded: false`, speed 0, wind east 10, `move( 1 )`. East changes by 3 (east is the scene's −x: assert through `east`, the Driver's own coordinate).
  - `the plane drifts, more`: `flying: true`. East changes by 7.
  - `a headwind slows the plane over the ground`: flying north at 20 m/s with wind north −10. North gain over 1 s is 13.
  - `no wind, as before`: `wind: null`. Identical to a rig without the property.
  - `turns untouched`: after pushed moves, `speed`, `course` and `heading` are unchanged.
  - `a wall still stops it`: `wallAhead` returns a wall at 0.5 m. The push doesn't carry it through.
- [ ] **Step 2: Run** `npm run test:drive-surface`. Expected: the new tests FAIL.
- [ ] **Step 3: Implement** in `move()`.
- [ ] **Step 4: Run** `npm run test:drive-surface && npm run test:drive-plane`. Expected: PASS.
- [ ] **Step 5: Commit** `World Drive: the wind pushes you in the air (jumps and the plane)`.

### Task 4: Drawing the weather, the chip, the switches, the wiring

**Files:**
- Create: `src/drive-app/weather.js`
- Modify: `src/drive-app/main.js`
  - Create the weather after the driver and `supporter`.
  - Call `weather.update( dt, … )` in the animation loop near `boulders?.update`.
  - Earth only. Expose `weather` on `window.drive`.
- Modify: `drive/index.html`. Two pause-menu switches after "Camera effects":
  - `<label class="setting"><input type="checkbox" class="weather-toggle" checked /> Live weather <span class="pass-star" hidden>⭐</span></label>`
  - `<label class="setting"><input type="checkbox" class="weather-effects-toggle" checked /> Weather effects (wind in the air)</label>`
- Modify: `src/drive-app/style.css`: the chip (`#weather-chip`) styled as the HUD's other pills, under the place name, smaller on `.touch`.
- Create: `scripts/test-drive-weather-ui.mjs`
- Modify: `package.json`: add `"test:drive-weather-ui"`.

**Interfaces:**
- Consumes: `lookOf`, `chipOf`, `windOf`, `cellOf` (Task 2), `driver.wind` (Task 3), `GET /api/weather` (Task 1).
- Produces: `createWeather( { scene, camera, renderer, driver, supporter, onEarth, challengeRunning, toggles, chipEl, lensRoot } ) → { update( dt, car ), clear(), get answer, get look, get drawn }`.
  - `car` is `{ lat, lon }` or null. `supporter` is the `setUpSupporter` handle (`supporter.me?.supporter`, or the admin flag if it carries one; otherwise rely on the 204).
  - `onEarth()` and `challengeRunning()` are booleans.
  - `drawn` is `{ rain, snow, drops, fog, dome }` (counts and flags, for tests).
- Behaviour:
  - **Asking:** it asks when driving on the Earth with the switch on: on starting, when `answer.until` passes, and on entering another cell. One request at a time. A 204 or a failure means no weather.
  - **Easing:** looks ease over 5 s.
  - **Drawing:**
    - Sky dome: procedural clouds painted to a canvas once per look, drifting with the wind.
    - `scene.fog`.
    - Lights dimmed: the Earth's `lights.sun` and `lights.hemisphere`, restored exactly when cleared.
    - Rain: an instanced streak batch around the camera, slanted by the wind relative to the camera.
    - Splash rings near the car.
    - Snow: three `Points` sizes with the flake sprite, drifting by the wind.
    - Screen drops: a canvas over the game, with drops running down.
    - Lightning: sky and light flash every 8–20 s in a storm.
  - **Counts:** particle counts are × `driver.effects.detail`, and halved with `calm`.
  - **Wind:** `driver.wind` is `windOf( answer, t )` only while both switches are on, on the Earth, not in a challenge run. Otherwise null.
  - **Non-supporters:** the Live weather switch shows ⭐ and opens `openPass()` instead of turning on.
  - **Clearing:** `clear()` removes everything and restores fog, background and lights. It runs on leaving the Earth, switching off, a 204, and leaving drive mode.
- UI tests use the Vite dev server (Earth placeholder), `page.route( '**/api/weather**' )` stubbed, and `supporterPage`-style `/api/me` stubbing copied from `test-drive-ui.mjs`:
  - `supporter in moderate rain`: the chip reads `11°C · Moderate rain · 45 km/h wind`, `drawn.rain > 0`, `drawn.drops > 0`, `scene.fog.far >= 250`, and `driver.wind` is not null.
  - `switch off`: everything goes, `scene.fog` is restored, and `driver.wind` is null.
  - `effects off`: the looks stay and `driver.wind` is null.
  - `signed out: no chip`: the stub isn't even asked, or answers 204. No chip and no error in `page.errors`.
  - `off the Earth it all goes`: pick the Moon with weather showing. `drawn` is all zero/false, `driver.wind` is null, no chip.
  - `challenge: no wind`: set `window.drive.challenges.run = { phase: 'racing', challenge: {} }`. `driver.wind` is null.
  - Screenshots with `TEST_SCREENSHOTS`: one of rain and one of snow, for the owner.

- [ ] **Step 1: Write the failing UI tests** as listed.
- [ ] **Step 2: Run** `npm run test:drive-weather-ui`. Expected: FAIL (no chip / `window.drive.weather` undefined).
- [ ] **Step 3: Implement** `weather.js`, the main.js wiring, the HTML switches and the CSS.
- [ ] **Step 4: Run** `npm run test:drive-weather-ui && npm run test:drive-weather && npm run test:drive-surface`. Expected: PASS. Look at the rain and snow screenshots: they should match the mock-up's version B rain and v2 snow.
- [ ] **Step 5: Commit** `World Drive: live weather on the Earth for supporters — clouds, fog, rain, snow, storms, wind`.

### Task 5: Docs and whole check

**Files:**
- Modify: `docs/world-drive.md`
  - A "Live weather" section: what it shows, who gets it, the two switches, caps and cost, and the setup command.
  - A line under "What the Supporter Pass gives".
- Modify: `worker/drive/index.js` header comment: the env names, if not done in Task 1.

- [ ] **Step 1: Write the docs.**
- [ ] **Step 2: Run** `npm run test:drive-weather && npm run test:drive-surface && npm run test:drive-plane && npm run test:drive-worker && npm run test:drive-weather-ui && npm run build:drive`. Expected: all PASS.
- [ ] **Step 3: Run** `npm run test:drive-ui` (Earth, long). Expected: PASS. This is the Earth path with weather off for the signed-out test pages.
- [ ] **Step 4: Commit** `World Drive docs: live weather`.
