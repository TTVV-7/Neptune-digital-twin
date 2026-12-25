# World Drive Build on our own cities

Every site opens on **our own 3D model** of the place, anywhere on Earth: the same streets, buildings, trees and
ground City Drive builds (`src/drive-app/city/`), from OpenStreetMap, Overture Maps and open elevation tiles, in the browser.
Google's 3D map is an option beside the site's name, in place of ours, and the only one that costs a 3D map view.

- **`src/city-map/city-map.js`**, `CityMap`: builds the square round the site in the background, then the ones round
  it as the camera nears them. It answers to as much of `TilesRenderer` as the editor uses, like
  `vancouver/own-map.js`, so pits, flatten areas, sections and Below ground work on it unchanged.
- **`src/map-choice.js`**: which map a page opens on.
- **`src/city-map/dug.js`**: takes away trees and street things standing where it's dug or flattened, each whole.
- **`src/vancouver/buried.js`**: the pipes. Vancouver's and Surrey's real mains, sewers and streets (docs/vancouver.md),
  made for the lidar ground, each kept at its own depth under this one. Elsewhere there are none.

**Level 0** is the ground as drawn at the site point, a street's surface if it's in one. **The slopes are the elevation
model's own**: City Drive moves the ground so that lakes lie at the sea's level, which flattened hills
below them. `asItLies` (place.js) lowers all of it by one amount instead.

**How good it is:** the elevation is a world model, smoothed: out by a metre or more in places. Heights
of buildings are the maps', or guessed from their kind. Good to plan on, never to survey from. An item saved at a fixed level on
Google's ground can stand a little over or under this one; those that follow the ground still do.

**What's in the ground** (soils, drillers' logs, aquifers, flood plains) is docs/ground.md, in British Columbia.

**Below ground** hides the trees, street things and sea as well as fading the city.

**If the open maps can't be reached** there's flat ground, and a notice.

**Pictures:** `node scripts/shots-build-city.mjs <folder> <lat,lon> [name]`. **Test:** `npm run test:city-map`, and
`npm run test:build-ui`.
