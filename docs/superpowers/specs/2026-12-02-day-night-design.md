# World Drive: real day and night, with headlights

Status: design, for the owner's approval (2026-12-02).

## Why

Live weather (docs/world-drive.md, "Live weather") made the Earth's sky real for Supporter Pass
holders, but the sky's time of day never changes: it is always midday. The owner wants the real
time of day wherever you're driving: drive Tokyo at your lunchtime and it's night in Tokyo. At night
the car's headlights light the road and the buildings ahead. Together with live weather it makes
"the real world, live", a reason to have the pass.

## What the owner decided

- **Real local time where you're driving** (the place under the car, not the player's own clock),
  from the date and the place: no outside service.
- **Headlights** at night.
- **Bundled with live weather**: a Supporter Pass (and owner) feature, under the same "Live weather"
  switch. Everyone else keeps the always-midday sky.
- **Approach: teach the city's surfaces about night and headlights.** Google's photo tiles are
  unlit (their daylight is baked into the photos), so three.js lights don't touch them. Each tile's
  material gets a small shader addition: dimmed and tinted by the real sun, and brightened inside
  the car's headlight beams.

## Approaches considered

1. **Shader addition on the tiles (picked).** The tiles' materials are patched (`onBeforeCompile`,
   as `src/underground.js` already does for its holes) with shared uniforms: a night share and tint,
   and the headlight beams (position, direction, reach, width). Beams light the road and the walls
   they hit; cheap on phones. Cost: it touches how the tiles draw, so it must coexist with the
   tiles' own shader changes (their fade-in rewrites `main`).
2. **A darkened screen and a glow decal on the road.** No tile changes, but walls never light up, a
   decal clips through bumpy photo ground, and the darkening dims the glow. Dropped.
3. **Swap the tiles to lit materials at night and use real lights.** Lit photos look blotchy (baked
   shadows lit again), and each light costs speed, worst on phones. Dropped.

## Goals

- **The sun's real place.** The sun's elevation and direction at the car's place now, from the date
  (UTC) and the latitude and longitude (a standard solar-position formula, accurate to well under a
  degree, which is plenty).
- **Day, dusk, night, dawn** follow from the sun's elevation:
  - Day (sun above about 6°): as now.
  - Golden hour (0° to 6°): warmer, lower light; the sun's light comes from its real direction.
  - Twilight (0° to −12°): the sky goes from orange-pink at the horizon to deep blue; the city dims.
  - Night (below −12°): a dark blue sky with stars; the city at its night floor.
  - All of it eased continuously by elevation, never stepped.
- **Never pitch black.** The city at night is dimmed to a moonlit floor (about a quarter of its
  daylight brightness, blue-grey tinted), so you can see where you're going without headlights.
- **Headlights.** Two beams from the car's front, lighting the tiles (and the test pad's ground and
  the sea) ahead: about 60 m reach and a cone of about 35°, brightest near and fading with distance
  and toward the edge, so the road ahead is close to daylight bright. Tail lamps glow red. They come
  on by themselves when it's dark: twilight and night, and in heavy cloud, storm or thick fog.
- **Our own models** (the cars, pads, hardware, boulders: lit three.js materials) follow too: the
  sun light takes the real sun's direction and colour and fades out below the horizon; the sky
  light dims to a moonlit blue; and the player's own car carries one real spot light so its beams
  also light our own models in front of it.
- **The rides' lamps glow.** The rides' existing lamp materials (`rides/parts.js`'s HEADLIGHT,
  TAILLIGHT) glow brighter when the lights are on, for every car seen, the player's and others'
  (ghosts, others driving live).
- **With live weather.** Night darkens the weather's look further (the weather's light share times
  the night's); cloud cover hides the stars; rain and snow still show, lit near the car by its beams.
  The weather chip gains the local time: "21:40 · 11°C · Moderate rain".
- **Changes are smooth.** Switching Live weather on or off, or leaving the Earth, eases in or out
  over the same 5 s as the weather's looks (the sun moves too slowly to need easing otherwise).
  Teleporting to a place on the other side of the world eases to its time over those 5 s.

## Non-goals

- City lights: lit windows, streetlights, glowing signs. The photos carry no data for them.
- Day and night on the Moon, Mars and the asteroids (they already have their own sun direction),
  and headlights there.
- A day-night line on the globe seen from space.
- Picking a time by hand, or a sped-up cycle.
- Real moonlight from the Moon's phase.
- Other cars' beams lighting the tiles (only the player's own car's beams light the city; others'
  lamps glow).

## Anti-goals (a failure even if it works)

- Night that's too dark to drive, or a screen that's mostly black.
- A visible pop or flicker in the tiles' brightness as tiles load, or a tile that loads in at
  daylight brightness at night.
- A drop in frame rate a phone player would notice.
- Any change for players without the pass, or with Live weather off: the same midday as today.
- Any change in a challenge's run (below).

## Constraints

- **Who sees it:** who sees live weather, with Live weather on, on the Earth. The page knows a
  supporter (`/api/me`'s `supporter`) but not the owner (the Worker alone knows, and answers the
  owner's weather lookups as a supporter's). So: a supporter always sees day and night, with or
  without a weather answer (a failed lookup or clear weather still has night); anyone else signed in
  sees it only while the Worker has answered them with weather (which is only ever the owner).
  Without either, nothing changes. *(Builder's-check answer, the designer's call: no owner flag is
  added to `/api/me`.)*
- **Challenges:** during a challenge's run (countdown and racing) the time is midday, as for
  everyone, so times stay fair; it eases back over the countdown's start and after the run, as the
  weather's switch does. (Weather's look stays in runs today; only its wind is left out. Night is
  left out because it changes how far ahead you can see.)
- **Altitude:** as the weather does, it fades out climbing from 2 km to 6 km over the ground, back
  to today's look (the globe view stays as it is).
- **The switch:** the pause menu's "Live weather" switch covers both; its label becomes "Live
  weather & time of day" (storage key unchanged: `world-drive.weather`).
- **Plain rules in node:** the sun's position and the look for an elevation are plain functions
  that import nothing needing a browser, tested in node, as `weather-rules.js` is.
- Keep the existing rule of thumb: rides' lamps stay meshes with emissive materials (no new
  per-ride light objects except the player's own one spot light).

## Builder's calls

- Where the rules live (e.g. `src/drive-app/daylight-rules.js`) and the drawing
  (`src/drive-app/daylight.js`, called beside `weather.update` in `main.js`'s loop), and how the
  weather and the daylight share the lights, sky colour and fog colour without fighting (one owner
  of the final values is simplest).
- The solar formula (NOAA's simplified one is enough) and the exact colours, provided they read as
  described above and the owner signs off on screenshots: day, golden hour, dusk, night with
  headlights, night in rain.
- The beams' exact falloff, how many tiles' materials are patched and how (every loaded tile model
  and every one loaded later; materials shared across tiles patched once), and how the patch
  coexists with the tiles' fade-in shader changes.
- The stars on the Earth at night: reuse `body.js`'s star picture or a cheaper one.
- Tests: node tests for the solar position (known sunrise, noon and sunset times for a few places
  and dates, the polar day and night), the look by elevation, and who sees it; a Playwright test on
  the dev server with a fixed clock for a night place: the tiles' night share and beams set, the
  lamps on, nothing for a non-supporter, midday in a challenge's run.
