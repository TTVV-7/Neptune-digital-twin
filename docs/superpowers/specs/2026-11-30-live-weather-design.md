# Live weather on the Earth, for Supporter Pass holders

World Drive. Piece 2 of 3 (after the far worlds' driving feel; the plane's handling and
double-tap moves come later).

## Why

The Earth always looks like one bright, clear day. Real weather where you're driving (rain in
London, snow in the Alps, fog in San Francisco) makes the Earth feel live. It's a perk worth
paying for, so it's for Supporter Pass holders. The owner is wary of API cost, so the design is
built around never paying for it unless they choose to.

## Goals

1. A supporter driving on the Earth sees the weather that's really there now: a greyer sky when
   it's cloudy, fog or haze hiding the distance, falling rain or snow, and lightning flashes in a
   storm. The light on the vehicles is dimmer under cloud.
2. A small chip on screen while driving says what it is, e.g. "12°C · Light rain".
3. An on/off switch for weather in the pause menu, kept in this browser.
4. Cost: $0, always. OpenWeather's **Current Weather** API on its free plan is never billed (it
   has a rate limit, about 60 calls a minute and 1,000,000 a month, instead). The Worker also caps
   itself at `WEATHER_DAILY_CAP` lookups a day (1,000 by default), well inside that.

5. **Wind pushes you in the air** (the owner's call, 2026-11-30), with its own switch, "Weather
   effects", next to "Live weather":
   - **Car jumps:** a sideways push by the wind while airborne, a few metres off a big jump in a
     strong wind. Nothing on the ground.
   - **Plane:** a steady drift you correct for, bumps in gusts, and slower over the ground into a
     headwind and faster with a tailwind.
   - It scales with the real wind: barely a nudge when calm, something to fight in a gale.
   - It's horizontal only, so it never changes air time or trick turns, and the scores stay fair.
   - **Challenge runs ignore wind entirely**, as they ignore the far worlds' grip.

## Non-goals

- **Nothing else changes the driving.** Rain and snow don't change grip, and on the ground the wind
  doesn't push (*designer's call*: the owner didn't ask for it, so it's left for later). Leaderboards
  and challenges are unaffected.
- No weather on the Moon, Mars, Vesta or Ceres.
- No night or local time of day: Google's 3D tiles have daylight baked in.
- No forecasts, maps or radar, only "now".
- Nothing new over the live protocol. Others' cars see your weather, since it's per place, but
  nothing is sent between players.

## Anti-goals

- **A surprise bill.** The cap is enforced on the server, across every visitor, and counted before
  calling OpenWeather.
- **Hiding the road.** Fog and rain must never make driving unplayable: visibility never below
  about 250 m, rain streaks thin and see-through.
- **Phones slowing down.** Particles scale with `driver.effects.detail` and drop with
  `effects.calm`.
- **A broken page when weather fails.** Any failure (no key, cap reached, OpenWeather down, not a
  supporter) leaves today's clear look and no chip, with no error shown.
- **The key ever reaching the page.** Only the Worker holds it.

## Approaches considered

**Where the weather comes from**
- **Chosen: OpenWeather's Current Weather API** (`/data/2.5/weather`) behind the Worker. It's on
  OpenWeather's free plan, which has a rate limit but no billing and needs no card. The owner
  already has an account and key. *Designer's call, after the builder check:* One Call 3.0 bills
  per call past 1,000 a day and needs a card, and "now" is all this needs.
- Rejected for now: Open-Meteo. Its free tier is non-commercial only, the pass makes this
  commercial, and its paid prices couldn't be confirmed.
- The provider sits behind one small Worker module (`worker/drive/weather.js`, its one fetch and
  mapping), so switching later touches nothing else.

**Sharing lookups (what keeps calls down)**
- **Chosen:** the Worker rounds the car's position to a cell of 0.25° (about 25 km) and keeps each
  cell's answer for 15 minutes in D1 (the Worker's existing database, bound as `DB`), shared by
  everyone in that cell. The daily count also lives in D1, keyed by UTC day, checked and
  incremented in one statement (`UPDATE … WHERE count < cap RETURNING`). *Designer's call:* D1
  rather than the `DriveLimits` Durable Object the other caps use, because each call to that
  costs one of the Free plan's 100,000 Durable Object requests a day.
- **Per-person limit** (*designer's call*): an account may cause at most `WEATHER_PER_ACCOUNT`
  (100) uncached lookups a day, also in D1. The Worker can't check that the position is the car's,
  so one supporter sending made-up positions can't use up the day for everyone.
- Rejected: the Workers Cache API. It's per data centre, so a global daily cap can't be enforced.

## The pieces

**Worker: `GET /api/weather?lat=&lon=`**
- Only for a signed-in supporter (`currentAccount`, then `isSupporter( env, account, now )`) or
  the owner's admin account (*designer's call*: the owner sees what supporters see). Anyone else
  gets `204 No Content` (a new pattern here, chosen on purpose: "no weather" isn't an error). Only
  for the Earth: the page doesn't ask elsewhere. The page's `send()` reads a 204 as ok with an
  empty body, so the page checks for the body, not `ok`.
- Rounds to the cell; returns the cached answer if under 15 minutes old.
- Otherwise, if today's count < `WEATHER_DAILY_CAP` and `OPENWEATHER_API_KEY` is set: counts first,
  then calls OpenWeather, maps the answer, stores it and returns it. A failed call is stored as "no
  weather" for 5 minutes, so an outage isn't hammered.
- Cap reached or no key: `204`.
- Answer: `{ kind, strength, temp, text, wind, windFrom, cloud, visibility, until }`.
  - `kind` is one of `clear`, `clouds`, `fog`, `rain`, `snow`, `storm`.
  - `strength` is `light`, `moderate` or `heavy` (from the code), `windFrom` is degrees (`wind.deg`).
  - `temp` is °C, `text` is OpenWeather's short description ("light rain"), `wind` is m/s,
    `cloud` is 0–1, `visibility` is m.
  - `until` is when to ask again (ms).
- Read from the response's `weather[0].id`, `main.temp` (asked in metric), `wind.speed`,
  `clouds.all` and `visibility`.
- Mapping from OpenWeather's condition codes: 2xx → storm, 3xx/5xx → rain, 6xx → snow, 7xx → fog
  (haze, mist, smoke, dust, fog), 800 → clear, 801–804 → clouds. Intensity comes from the code
  (light, moderate, heavy).

**Page: `src/drive-app/weather.js`**
- While driving on the Earth with weather on and a supporter signed in, it asks for the weather
  where the car is: on starting, every 15 minutes, and on moving into another cell. It eases from
  one look to the next over about 5 s.
- The looks, as the owner saw them in the mock-up (2026-11-30, throwaway) and asked for:
  - **Strengths:** rain and snow each come light, moderate or heavy (from OpenWeather's code).
    Each step brings more drops or flakes, closer fog and darker light.
  - **Snowflakes:** a six-armed flake sprite with a soft glow, in three sizes, drifting.
  - **Rain** (the owner picked version B of the mock-up's third round): bold thin streaks, a darker
    wet road with small faint splash rings near the car, and small drops on the screen running
    down in thin trails, in moderate and heavy rain only. No large round "bubble" drops: the
    owner rejected those.
  - **Wind** (look only): rain and snow slant and drift with the real wind's speed and direction,
    relative to the camera. Snow blows sideways in swirls in strong wind. Above 10 m/s the slant
    comes and goes in gusts. Clouds drift at a speed matched to the wind. The chip adds the wind
    when it's strong (≥ 8 m/s), e.g. "11°C · Heavy rain · 45 km/h wind". (Its push in the air is
    goal 5.)
  - **Cloud skies:** a dome of procedural clouds instead of a flat colour. Coverage follows
    OpenWeather's cloud %, from broken clouds to full overcast, and storms get dark clouds.
    Lightning brightens the whole sky and the light for a moment.
- Draws:
  - sky tint and darkening
  - `scene.fog` (distance from `visibility`, clamped to ≥ 250 m)
  - lights dimmed by `cloud`
  - rain streaks or snowflakes as one instanced batch around the camera, slanted by `wind`
  - lightning as a brief sky flash every 8–20 s in a storm
- The chip shows in the HUD near the place name; on a phone, as small as the other chips.
- The pause menu has two switches: "Live weather" (the looks and the chip, kept as
  `world-drive.weather`) and "Weather effects" (wind's push in the air, kept as
  `world-drive.weather-effects`, only while live weather is on). For non-supporters it
  shows a ⭐ and opens the pass's sheet: the moment someone wants it is the moment to offer it.

## Setup the owner does once

```
npx wrangler secret put OPENWEATHER_API_KEY --config wrangler.drive.jsonc
```

Then paste the key when asked. Optional: set `WEATHER_DAILY_CAP` and `WEATHER_PER_ACCOUNT` in `vars`
(default 1000 and 100). Any key from the owner's OpenWeather account works for Current Weather on
the free plan, with no subscription to add.

## Left to the builder

- The exact look of each kind (colours, fog density per visibility, particle counts and sizes),
  judged on screenshots.
- The D1 migration's shape (one table for cells, one for the daily count, or a single table).
- Tests:
  - Worker (in `scripts/test-drive-worker.mjs` style): supporters only, cell rounding, the
    15-minute cache, the cap counted before the call and enforced, failures cached 5 min, code →
    kind mapping. OpenWeather is stubbed, so tests never call it.
  - Page: the switch, the chip, fog never under 250 m, and nothing off the Earth or for
    non-supporters, using the existing UI test harness and a stubbed `/api/weather`.
- Docs: a "Live weather" section in `docs/world-drive.md` and a line under "What the Supporter Pass
  gives".
