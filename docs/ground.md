# What's in the ground (World Drive Build, British Columbia)

The **Ground** button beside the map's opens a card that tells **everything known under the spot pointed at, together**:

- the soil survey's soil, layer by layer to about 1.5 m, with how it drains, its water table and how it was laid down;
- the mains passing within 4 m, at their depth (Vancouver and Surrey, docs/vancouver.md and docs/surrey.md);
- below the survey, what the nearest driller within 1 km went through, with the water and the bedrock they met;
- the aquifer below and the flood plain, if it's in one.

The first three are one column from the grass down. A click holds the card on a spot; on a phone each tap moves it. The soils
are also painted on the ground, by what most of their depth is, and the drilled wells stand in it as columns of what was met, seen
with **See through the ground** (I). On Google's map there's the card alone: nothing is drawn from or over Google's ground.

It is **a guide and never a site investigation**, and the card always says so, with BC 1 Call's number: keep that. A soil area is
a broad survey (1:20,000 to 1:100,000), and cities are mostly "built over, so not surveyed" (the middle of Vancouver is). A well's place
can be hundreds of metres out, and its log is in the driller's own words.

## Where it comes from

| | | licence |
|---|---|---|
| soil areas | Soil Survey Spatial View | Open Government Licence - British Columbia |
| soil layers | Soil Name and Layer Files (CanSIS) | Open Government Licence - Canada |
| drillers' logs | Lithology of Ground Water Wells (GWELLS) | Open Government Licence - British Columbia |
| aquifers | Ground Water Aquifers | Open Government Licence - British Columbia |
| flood plains | Mapped Floodplains in BC (Historical) | Open Government Licence - British Columbia |

All but the soil layers are asked of the province's map server as they're needed, one cell (0.03° by 0.02°, about 2 km) of
one layer at a time: `GET /api/ground?layer=soil&cell=575_55` (`worker/drive/ground.js`). The server lets no other site's page
read it (no CORS), so the Worker passes it on, and keeps each answer for 30 days at Cloudflare. A cell is 1 to 900 KB
before it's packed.

The soil layers are one file, `drive/public/ground/soils.json` (680 KB, 130 KB sent), made by
`node scripts/ground/soils.mjs <work folder>`.

Not used, though the catalogue lists them: contaminated sites and the borehole logs, which are "Access Only".

## The code

- `src/ground-layers/ground-data.js`: asks for the cells, and says what's at a place. `coreOf` makes the one column. No page needed.
- `src/ground-layers/words.js`: the survey's codes and the drillers' words, in plain ones, and the colours.
- `src/ground-layers/ground-layers.js`: the button, the card, the paint and the wells.
- `src/vancouver/utilities.js`, `passing( point, most )`: the mains near a spot.

In dev both servers answer `/api/ground` themselves (`answerGround`, vite.config.js); behind a proxy, run them with `NODE_USE_ENV_PROXY=1`.

**Test:** `npm run test:ground`. **Pictures:** `scripts/shots-build-city.mjs` with a scene file that clicks `.ground-toggle`;
`window.twin.groundLayers.hold( point )` holds the card on a place.
