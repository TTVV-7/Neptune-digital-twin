# World Drive Build's own Vancouver

Inside Vancouver, World Drive Build opens on **our own 3D model** rather than Google's photo map:
the ground, buildings, trees, streets, bridges and what's buried, for Vancouver, Burnaby, New
Westminster and the North Shore as far as the map goes (`BOUNDS` in `scripts/vancouver/frame.py`).
It's made from open data by `scripts/vancouver/` and drawn by `src/vancouver/`. (City Drive's
Vancouver, in the game, is a different one.)

**Which map:** the two buttons beside the site's name, **Our Vancouver** and **Google 3D**
(`src/map-choice.js`). `?map=own` or `?map=google` says it too, and it's remembered. Ours needs no
key, no sign-in and none of the month's 3D map views. Google's, when it can't be had (signed out, no
views left), gives way to ours with a notice saying so. Outside the model there's only Google's, as before.

**What it isn't:** a survey, or a locate. It's for planning. Everything assumed says so on screen.

## Where it comes from

| What | Source | Licence |
|---|---|---|
| Ground and heights | Natural Resources Canada HRDEM mosaic, 1 m lidar (DTM and DSM) | OGL Canada |
| Buildings | OpenStreetMap outlines, the City's 2015 outlines where the open map has none; height, roof shape and steps measured from the lidar | ODbL; OGL Vancouver |
| Trees | each found in the lidar; the City's street trees say what kind | OGL Canada, Vancouver |
| Roads as drawn, paths, rails, land use, power lines | OpenStreetMap | ODbL |
| Buried utilities, hydrants, lamps, signals | the four cities below | each city's OGL |
| Street classes, truck routes, pavement condition | each city (`roads.py`) | each city's OGL |

`CREDITS` in `src/vancouver/credits.js` are the names on screen, and on a print of our map.

## Buried utilities

**Utilities & roads** beside the map's buttons paints mains on the ground where a locator would, lists
them with a tick each, and tells what's under a click. They're real pipes underground: seen in a
pit, and through the ground (**I**). A click is of the pipe seen in a pit, else of the main under the
ground there; what's placed in the project, and buildings, are in the way as they look to be.

| City | Published | Not published, so assumed |
|---|---|---|
| Vancouver | where mains run; water mains' size, material, year; sewers' type and material | every depth; sewers' sizes |
| Burnaby | the same, and sewers' sizes and inverts (76 % of them) | water mains' depth; other inverts |
| New Westminster | the same, inverts for 33 % | the same |
| District of North Vancouver | the same, inverts for 55 % | the same |

The City of North Vancouver's, West Vancouver's and UBC's utilities aren't in it, nor New Westminster's
lighting ducts. **Nearly all gas and BC Hydro lines are missing** (only the few OpenStreetMap has are
drawn), **and all telecom and private ones.** The panel says so, says when there's no water or sewer
where you're looking, and says to call BC 1 Call.

The District marks what it estimated (a material, a year, a size, an invert): the panel says "estimated
by the city" of those. Vancouver lists nearly every Metro Vancouver trunk sewer among its own too:
each is drawn once, as a trunk.

An invert that would put a sewer in the air or more than 20 m down is dropped as a slip in the books
(`tiles.py`). New Westminster's published manhole rims match the lidar's ground within 1.2 cm in the
middle case.

## Street classes and what streets are built of

**Street classes** in the panel paints every street's class. Click a street for its class, truck route,
Vancouver's 2023 pavement condition, and what its city's standards ask such a street to be built of.
A pit, trench or manhole dug through a street shows those layers in its sides (`pavement.js`) and the
panel says about how much asphalt, base and subbase came out.

These are **minimums for new work on good ground, not what's there**. An old street can be thicker,
thinner or on concrete. `src/vancouver/road-specs.js` has them, each read from the document named:

| mm: asphalt (top + lower) / base / subbase | Arterial | Collector | Local | Lane |
|---|---|---|---|---|
| Burnaby (Design Criteria Manual, July 2026, Table 6-11, p. 160) | 60+100 / 100 / 300 | 50+75 / 100 / 250; commercial, industrial 50+100 / 100 / 300 | 40+45 / 100 / 250; multi-family and commercial as collectors | 40+45 / 100 / 250 |
| New Westminster (Design Criteria, June 2023, Table 7.11, p. 7-21) | 50+75 / 150 / 400; major 50+100 / 150 / 500 | 40+60 / 125 / 300 | 40+45 / 100 / 300 | 40+45 / 100 / 300 |
| District of North Vancouver (Bylaw 8145, Table 5d, p. 83) | 65+85 / 150 / 300 | 50+80 / 150 / 300 | 40+60 / 150 / 200; commercial subbase 300 | as local |
| City of North Vancouver (drawing R2S, May 2019) | 50+75 / 100 / 200 | 40+60 / 100 / 200; truck route as arterial | 40+40 / 100 / 200; truck route as arterial | 35+40 / 100 / 100; commercial 40+60 |
| Highways (BC MoTI circular T-01/15), typical ones rather than minimums | 75 to 150 or more / 300 / 300 | | | |

**Two gaps:**

- **Vancouver's own thicknesses aren't here.** vancouver.ca refuses automated readers, so its Standard
  Detail Drawings (roadworks) and Engineering Design Manual haven't been read. Burnaby's for the same
  kind of street stand in, and the panel says they're assumed. With the drawings in hand, add a
  `vancouver` entry to `DOCUMENTS` and `SPECS` and change the first line of `BY`.
- **West Vancouver's weren't looked up.** The District of North Vancouver's stand in, said the same way.

## Cuts

On this map a pit is cut out of the ground along its true edge (`terrain.js` `cleanEdges`,
`excavation-design.js` `insideAt`): each design tells how far inside its edge a place is, the ground's
shader drops what's inside, and a face is drawn straight down the line. Google's mesh keeps its lip of
earth, as its ground is too rough to cut to. So does ground by a flatten area, and the whole of any
cut that reaches one (`findLips`).

The ground is on a half-metre grid, so a trench narrower than 0.72 m is drawn that wide
(`trench-design.js` `NARROWEST`); its volumes are of its real width.

A tree standing where it's dug or levelled is taken down whole (on a graded area's batters too, and even once filled back in), and one beside it left whole
(`clear-trees.js`).

## Making it again

    sh scripts/vancouver/fetch.sh <work folder>

downloads a few GB and writes `drive/public/vancouver/` (about 80 MB in 1,972 tiles). One tile:
`python3 scripts/vancouver/tiles.py <work> --only i,j`. `fetch.sh` lists what Python needs.

Each source is moved to sit on the lidar, by matching building outlines to it: Vancouver 1.0 m west and
0.6 m north, New Westminster 1.0 west and 0.5 north, the District 1.0 west and 0.15 north,
OpenStreetMap 0.7 west and 0.2 north, Burnaby not at all.

### The files

`index.json` lists the tiles (`[ i, j, lowest, highest, has a .u.gz ]`) and the frame: metres east and
north of a fixed point (`frame.py` and `src/vancouver/frame.js`, which must agree). A `.gz` is a gzip of
a uint32 length, that much JSON, zeros to a multiple of 4, then the arrays `bin` names. Positions are
decimetres from the tile's south-west corner, each point after the first as a difference. Levels are
decimetres above sea level (CGVD2013), inverts and rims centimetres.

- `i_j.gz`: `ground` (2 m heights), `trees` (x, y, height, crown + 256 × kind), `buildings`
  (`[ kind, ground, parts, about ]`), `areas`, `lots`, `sea`, `paths`, `rails`, `decks`, `wires`, `things`, and `roads`:
  `[ kind, line, width m, lanes, oneway, name, link, surface ]`.
- `i_j.u.gz`: a list for each kind of pipe. Water: `[ line, mm, material, year, by, guessed ]`. Sewers:
  `[ line, type, material, mm, year, invert up, invert down, by, guessed ]`, Vancouver's stopping after the
  material. Ducts: `[ line, material, mm, by, guessed ]`.
  `by` is 1 Burnaby, 2 New Westminster, 3 the District; none is Vancouver. `guessed` is
  left out unless the city estimated something: 1 the material, 2 the year, 4 the size, 8 the inverts.
- `roads.gz`: every street's class (`roads.py` says each field).
- `far.gz`: the whole country at 20 m, with the tall buildings as blocks.

**Tests:** `npm run test:vancouver` (the files, lookups, the standards against the documents, the cut's
edge) and the first test in `npm run test:build-ui` (the editor opening on it signed out).
