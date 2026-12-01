# Build: trenches and manholes: implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** two new tools in the Build editor.
- **Trench:** a pipe or duct-bank trench drawn along a path. It's sized from what goes in it, and its
  floor runs on grade between the inverts at its ends.
- **Manhole:** a manhole, catch basin, vault or handhole, set in its own pit. Trench ends snap to it
  and link to it by id, take their inverts from it, and move with it.

Each trench has:
- a profile drawing;
- volumes: cut, bedding, backfill and spoil;
- trench boxes laid leg by leg;
- an MCP tool (`add_trench`). Manholes have one too (`add_manhole`).

**Architecture:** the same split as the excavation.
- **Pure design modules, no three.js, so Node tests and the Worker can import them:**
  - `src/trench-design.js`: params, pipe sizes, the path, levels, the cut surface, volumes, boxes,
    flags.
  - `src/manhole-design.js`: types, levels, the structure, its pit as excavation params,
    connections.
  - `src/trench-profile.js`: the profile drawing, as data.
- **Editor modules:**
  - `src/trenches.js`: the kind, the tool, the 3D drawing, the P panel.
  - `src/manholes.js`: likewise, and links.
  - `src/trench-profile-card.js` (+ `.css`): the profile card.
- **The terrain.** It still only needs `height(x, z)` and `bounds()`:
  - a trench is a few cut designs, one for each stretch of up to 50 m of its path, so the chunks
    made follow the path and don't fill the box round it;
  - a manhole's pit is `pitDesign` (earthworks.js) fed the excavation params that
    `manholePit()` makes.
- **earthworks.js.** It keeps the terrain designs for all four kinds through one map of design
  makers. `setUpTrenches` and `setUpManholes` are called from the end of `setUpEarthworks`, as
  `setUpShoring` and `setUpSection` are.

**Tech Stack:** vanilla JS modules, three.js, node:test, Playwright (`scripts/test-*.mjs`), the
Cloudflare Worker (`worker/drive/mcp.js`).

**Spec:** `docs/superpowers/specs/2026-11-29-build-excavations-trenches-manholes-design.md`
(Project 2: trenches; Project 3: manholes). Project 4 (flow and sizing) is out of scope: nothing
here works out flow, capacity or velocity, nor flags a pipe laid flat or uphill.

## Global Constraints

- **Old saves.** Every project saved before loads, digs and saves byte for byte. The only changes
  outside the new files are these:
  - exports added to `excavation-design.js`;
  - `boxRun` and `boxStack` moved to a pure module and re-exported from `shoring.js`;
  - `idOf` moved to `models.js`;
  - `mode: 'line'` tools in `sidebar.js`;
  - one map of design makers in `earthworks.js`.

  `npm run test:excavation`, `test:shoring`, `test:excavation-ui` (against
  `scripts/test-excavation-old.json`), `test:rows-ui`, `test:markups-ui` and `test:flatten-points-ui`
  must pass unchanged at every commit that touches those files.
- **Levels** are metres above the project's site point, the same datum as the editor's "up", the
  terrain's y and `state.up`. Depths are metres down from the ground. A grade is in %, positive
  falling from the first point to the last. Lengths are on plan, along the path, and from centre to
  centre where an end is linked to a manhole.
- **Points.** The path is `params.points` = `[[e, n], ...]`: metres from the item's origin as if it
  faced north, to the centimetre.
  - It's an open line, 2 to 50 points (`MIN_PATH = 2`, `MAX_POINTS` from `src/polygon.js`), no
    longer than `MAX_LENGTH = 1000` m.
  - The origin is the middle of the box round them, as handles.js keeps it (`withPoints`).
- **Saving.** `saveTrench` and `saveManhole` leave out every key at the value its absence means
  (`DEFAULTS`), as `saveExcavation` does. A new kind needs no byte-for-byte history, but this keeps
  layouts small and leaves room for later keys.
- **Planning aid.** Every trench and manhole P panel has the excavation's planning-aid note, plus one
  line: levels and cover are shown and checked against the ground, not designed. Nothing claims to be
  engineering.
- **Style.** Tabs, spaces inside parentheses and brackets, and plain-English comments saying what
  things are. Read the neighbouring code first, and match `excavation-design.js` and
  `earthworks.js`.
- **Tests:**
  - Run UI suites one at a time, never in parallel. Set `TEST_VITE_PORT`, `TEST_WORKER_PORT` and
    `TEST_BUILD_MCP_PORT` (and any other port a suite reads) to free ports in 7100-7199.
  - Stop every Vite, wrangler and Chromium started.
  - `node_modules` is a symlink to the main checkout's and is never committed.
- **Commits:**
  - One per task (or step where marked).
  - Each message ends with the session's two attribution lines.
  - Never push.

## Decisions (the spec's "left to the builder")

| What | Default | Where |
| --- | --- | --- |
| Side clearance, each side of the pipe or duct bank | **0.30 m** | `CLEARANCE` (trench-design.js), P panel `clearance` |
| Bedding under the pipe | **0.15 m** | `BEDDING`, P panel `bedding` |
| Minimum cover (a warning, not a rule) | **0.90 m** over the crown | `MIN_COVER`, P panel `minCover` |
| Auto trench width | pipe OD (or duct-bank width) + 2 × clearance, + 2 × the box's panel (0.12 m) with a trench box, rounded up to 5 cm | `trenchWidth()` |
| Depth to invert, new trench | **1.8 m** below the ground at each end | `DEFAULT_DEPTH` |
| New trench carries | **8 in PVC sewer** (SDR 35, OD 213 mm) | `DEFAULTS` |
| Sides, new trench | sloped for the soil (soil C), as a new pit; P for stepped, vertical or a trench box | same keys as the excavation |
| Room round a manhole to its pit's floor | **0.60 m** | `PIT_CLEARANCE` (manhole-design.js) |
| Base slab under a structure | type's own (0.15-0.25 m) | `TYPES` |
| Bedding under a structure | 0.15 m (same as pipe) | `manholePit()` |
| Snap reach, trench end to a manhole | the structure's outside half-size + **1.0 m**, on plan | `SNAP_REACH` |
| Terrain piece length along a trench | **50 m** | `PIECE` |
| Profile ground samples | every **1 m** along the centreline (at most 1000) | `GROUND_STEP` |

Why these:
- 300 mm a side and 150 mm of bedding are the common North American standard-drawing figures, and
  the spec names them.
- 0.9 m is the usual least cover for a gravity sewer outside the frost zone. It's a setting because
  local standards differ (frost, roads).
- 0.6 m round a structure is the working room a crew needs to set and grout the sections.

## Data shapes

### Trench params (`kind: 'trench'`)

```js
{
	points: [ [ e, n ], ... ],     // always saved; 2..50, open
	carries: 'pipe',               // 'pipe' | 'duct'
	material: 'pvc',               // 'pvc' | 'hdpe' | 'rcp' | 'custom'
	size: 8,                       // nominal inches, one of PIPES[ material ]; ignored for custom
	od: 0.2134,                    // m, for material 'custom' only (0.05..3)
	ductWidth: 0.5, ductHeight: 0.4,  // m, for carries 'duct' (0.1..3)
	invertBy: 'depth',             // 'depth' | 'level'
	depthStart: 1.8, depthEnd: 1.8,   // m, ground down to the invert, for 'depth' (0.3..20)
	invertStart: null, invertEnd: null, // m above the site point, for 'level'
	bedding: 0.15,                 // m (0..0.6)
	clearance: 0.3,                // m each side (0..1.5)
	width: 0,                      // m at the floor, 0 = auto (trenchWidth)
	minCover: 0.9,                 // m, the cover warning (0..5)
	method: 'slope',               // 'slope' | 'bench' | 'box'; slope 0 is vertical
	soil, slopeBy, slope, benchHeight, benchWidth,  // as excavation-design.js has them
	startManhole: '', endManhole: '',  // a manhole entry's id, or '' (not linked)
	startDrop: 0, endDrop: 0,      // m the pipe comes in above the manhole's base invert (0..5)
	spoil: 'right',                // 'right' | 'left' of the path, first point to last
}
```

- **Defaults.** `DEFAULTS` holds every key above except `points`. A new trench from the tool saves
  only `points` plus `slopeBy: 'soil'` (as `newExcavationParams` does for pits).
- **The other mode's levels.** `invertStart` and `invertEnd` are kept, not cleared, while `invertBy`
  is `'depth'`, and the depths likewise, so switching back and forth loses nothing.
- **Grade.** It isn't saved. The P panel works it out from the inverts, and setting it sets the
  other end's invert.

### Manhole params (`kind: 'manhole'`)

```js
{
	type: 'manhole',               // 'manhole' | 'catch-basin' | 'vault' | 'handhole'
	label: 'MH1',                  // shown in the scene and on profiles; the tool numbers them
	depth: 2.4,                    // m, rim down to the base invert (the channel / lowest pipe)
	rimBy: 'ground',               // 'ground' (follows it, as a pit's rim does) | 'level'
	rimLevel: null,                // m above the site point, for 'level'
	sump: 0,                       // m below the base invert (a catch basin's 0.3)
	clearance: 0.6,                // m round the structure to its pit's floor
	method: 'slope', soil, slopeBy, slope, benchHeight, benchWidth,  // the pit's sides
}
```

`depth` and `sump` default by type, so `DEFAULTS` is per type (`defaultsFor( type )`), and saving
drops what equals the type's default. The entry's `id` (models.js) is what trenches link to. It's
given on the first link and saved from then on.

### Types (manhole-design.js `TYPES`), from the library

| type | label | plan | inside | wall | base | depth | sump | drawn from |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `manhole` | 1200 mm manhole | round | Ø 1.219 (48 in) | 0.127 | 0.20 | 2.4 | 0 | `manhole-precast-48` (civil-pieces.js) |
| `catch-basin` | Catch basin | box | 0.61 × 0.91 (2 × 3 ft) | 0.152 | 0.15 | 1.2 | 0.3 | `catch-basin-2x3` |
| `vault` | Utility vault | box | 2.44 × 3.66 (8 × 12 ft) | 0.203 | 0.25 | 2.1 | 0 | `utility-vault-8x12` (utility-plant.js) |
| `handhole` | Handhole | box | 0.61 × 0.91 × 0.61 (24 × 36 × 24 in) | 0.076 | 0.10 | 0.6 | 0 | a plain box: the library's `handhole-24x36` stands on dunnage, as delivered |

The library also has `manhole-ring-precast` and `manhole-raised-frame` (glb, library.json). They
aren't needed: the assembled 48 in model has its rings, frame and cover.

### Pipe sizes (trench-design.js `PIPES`), with the library's own sizes

The table holds `{ size (in), od (m), id (m) }`. The inside diameter is kept for project 4 and
unused here. Sizes the library has a model for are marked `model`.

| material | sizes (in) | OD rule | library |
| --- | --- | --- | --- |
| `pvc` (SDR 35 sewer, ASTM D3034 / F679) | 4, 6, 8, 10, 12, 15, 18, 21, 24 | the standard's ODs: 107.1, 159.4, 213.4, 266.7, 317.5, 388.6, 475.0, 560.0, 630.0 mm | 8 in bundle (C900), 4 in conduit: stacks only, not laid |
| `hdpe` (dual-wall corrugated, AASHTO M294) | 12, 15, 18, 24, 30, 36 | 368, 457, 533, 711, 914, 1067 mm | 24 in: `hdpe-pipe-stack-24in` (OD 28 in: civil-pieces.js `hdpeStack` r = 14 in) |
| `rcp` (ASTM C76, B wall: wall = ID/12 + 1 in) | 12, 15, 18, 24, 30, 36 | 16, 19.5, 23, 30, 37, 44 in | 36 in: `rcp-pipe-36in`, laid by its `rowLength` (8 ft) |
| `custom` | – | `od` typed | – |

What's drawn in the trench:
- **36 in RCP** is drawn from `rcp-pipe-36in`, laid end to end along each leg (as rows.js lays
  pieces with a `rowLength`).
- **A 0.5 × 0.4 m duct bank** (within 5 cm of `duct-bank-6way`'s size) is drawn from that model,
  in 10 ft runs.
- **Anything else** is a plain cylinder, coloured by material: PVC sewer green, HDPE black, RCP
  concrete grey, custom grey. A plain box for a duct bank: lean-concrete grey.

## Review Focus

1. **Old saves are untouched:** the suites listed under Global Constraints pass at every commit.
   `boxRun` and `boxStack` move without changing a number, which `test:shoring-ui`'s `boxRun`
   checks prove.
2. **A straight trench digs exactly its design:**
   - a level trench with vertical sides digs w × D × L, within the end easing (1%);
   - a sloped one's cross-section away from the ends is `w·D + slope·D²` (to 1e-6 from the
     surface);
   - test in Task 3.
3. **Levels follow one rule everywhere:** invert(s) is linear along the plan length between the end
   inverts. The floor is invert − bedding. Cover is ground − (invert + OD). A linked end is the
   manhole's base invert + its drop. Tested in Tasks 2 and 9, and the profile (Task 7) draws exactly
   those numbers.
4. **Links survive everything:**
   - moving or turning a manhole carries its trench ends, and Undo carries them back;
   - dragging an end away unlinks it;
   - deleting a manhole leaves the link in params (ignored) so Undo restores it;
   - copy-paste drops links;
   - tested in Task 10.
5. **Overlaps count once:** where a trench meets a manhole's pit both are dug, and the terrain's
   volumes add up to the volume of the union. The terrain already counts each node once, for the
   design placed first. Tested in Task 10.
6. **Long or bent paths don't blow up the terrain:** a 1 km diagonal trench makes chunks only along
   its pieces (Task 4).

---

### Task 1: Shared pieces, moved or exported (no behaviour change)

**Files:**
- Create `src/box-run.js`: `boxRun`, `boxStack`, `BOX_LENGTHS`, `BASE_BOX`, `STACKER`, `FIT`, with
  `FT` and `SAFE_DEPTH` / `ABOVE` from `excavation-design.js`. Pure, no three.js.
- Modify `src/shoring.js`: import them from there, and `export { boxRun, boxStack } from './box-run.js'`
  so `scripts/test-shoring-ui.mjs` keeps importing them from `/src/shoring.js`.
- Modify `src/excavation-design.js`:
  - export `polygonProfile` as `cutProfile( params )`: the one profile, built as a polygon pit's
    is;
  - export `profileDepth( side, e, cap )` and `ease`.
  - Rename nothing else, and leave the rectangle paths alone.
- Modify `src/models.js`: `idOf( entry )` (an `i` + 8 base-36 characters id, given once and saved
  from then on: `layout.changed()`), moved out of `src/markups.js`. Markups calls `models.idOf`,
  and its `ids` cache is reset on the models' `id` event, which `idOf` dispatches.
- Modify `src/sidebar.js`:
  - `addTool( { mode: 'line', ... } )`: the card starts `startLine( { ...tool, card } )` instead of
    a rectangle.
  - `startLine` takes `closes: false`, which never closes the loop on the first point
    (`firstPointAt` returns null).

- [ ] **Step 1:** `npm run test:excavation`, `test:shoring`, then (one at a time, ports in 7100-7199)
  `test:shoring-ui`, `test:markups-ui`, `test:rows-ui`: all pass before the change, as the baseline.
- [ ] **Step 2:** Make the moves. Add to `scripts/test-excavation.mjs`:
  `test( 'cutProfile is a polygon pit\'s profile' )`. For slope 1, slope 0 and benches:
  `cutProfile( p )` deep-equals `excavationGeometry( { ...p, points: square } ).profile`.
- [ ] **Step 3:** Run the same suites → all pass unchanged.
- [ ] **Step 4:** Commit "Build: box runs and the excavation profile shared, ids given in one place
  (for trenches)".

### Task 2: trench-design.js: params, pipes, path and levels

**Files:** create `src/trench-design.js`; create `scripts/test-trench.mjs`; `package.json`
`"test:trench": "node --test scripts/test-trench.mjs"`.

**Interfaces (Produces):**
- Constants: `CLEARANCE`, `BEDDING`, `MIN_COVER`, `DEFAULT_DEPTH`, `MIN_PATH`, `MAX_LENGTH`,
  `PIECE`, `GROUND_STEP`, `PIPES`, `MATERIALS` (dropdown labels → ids), `DEFAULTS`.
- Params:
  - `newTrenchParams( points )` → `{ points, slopeBy: 'soil' }`.
  - `normaliseTrench( p )`: cheap and never throws (it runs on every handle move).
    - The path: rounded to the centimetre; a point the same as the one before is dropped; null
      under 2 points.
    - A `size` not in the material's table snaps to the nearest one.
    - Numbers are clamped as in the shapes above.
    - `method` is one of `slope`, `bench`, `box`.
    - The soil keys go through excavation-design's own rules.
  - `saveTrench( params )`: keys at `DEFAULTS` are left out; `points` is always kept.
- Sizes:
  - `pipeOf( params )` → `{ od, id, label }`. The label is "8 in PVC (213 mm OD)", or "duct bank
    0.50 × 0.40 m".
  - `outsideHeight( params )`: the OD, or the duct bank's height.
  - `outsideWidth( params )`: the OD, or the duct bank's width.
  - `trenchWidth( params )`: `width` if set, else outsideWidth + 2 × clearance (+ 2 × `PANEL` with a
    box), rounded up to 0.05 m.
- The path:
  - `pathOf( points )` → `{ points, legs: [ { a, b, s0, s1, dir: [ du, dv ], length } ], length }`.
  - `nearestOnPath( path, u, v )` → `{ s, d, side, past }`:
    - `s` is the distance along the path (clamped to 0..length);
    - `d` is the distance across it;
    - `side` is ±1, + to the right going first to last;
    - `past` is how far beyond an end, along its leg (0 inside).
  - `pointAt( path, s )` → `[ u, v ]`.
  - `pathPlacement( worldPoints, heading )` → `{ east, north, points }`: the middle of the box
    round them, and each point from there as if facing north. This is handles.js `withPoints`'s
    and mcp.js `areaShape`'s sum, written once, here.
- Levels:
  - `trenchLevels( params, { groundStart, groundEnd, start, end } )` → `{ invertStart, invertEnd,
    grade, length, from: { start: 'depth' | 'level' | 'manhole', end } }`.
    - `start` and `end` are `{ invert }` from a linked manhole (base invert + drop), or null.
    - `'depth'`: invert = ground − depth.
    - `'level'`: invert = the saved level. When it's null (just switched), it comes from the depth
      as a fallback.
  - `invertAt( levels, s )`: linear by plan length.
  - `floorAt( levels, params, s )` = invert − bedding.
  - `crownAt( levels, params, s )` = invert + outsideHeight.
  - `gradePatch( grade, params, levels )` → the invert patch for a typed grade:
    - one end linked: the free end moves;
    - neither linked: the end invert follows the start;
    - both linked: `{}` (the field hides then).

- [ ] **Step 1: Write the failing tests** in `scripts/test-trench.mjs`, in `test-excavation.mjs`'s
  style (header comment saying what's checked; `assert/strict`; `node:test`):
  - `test( 'params: defaults filled in, clamped, and saved without them' )`
    - `saveTrench( normaliseTrench( { points } ) )` deep-equals `{ points }`.
    - A round trip of every key keeps it.
    - A 7 in PVC snaps to 6 or 8, the nearer.
    - One point → null.
    - 51 points are clipped to 50.
  - `test( 'sizes: OD from the table, width from the OD and clearance' )`
    - 8 in PVC OD 0.2134 and width 0.85 (0.2134 + 0.6 rounded up to 5 cm).
    - With a box: 0.2134 + 0.6 + 0.24 → 1.10.
    - 36 in RCP OD 44 in = 1.1176.
    - `width: 1.2` wins.
    - A duct bank 0.5 × 0.4 → width 1.10.
  - `test( 'the path: lengths, nearest point, sides and past the ends' )`
    - An L `[[0,0],[30,0],[30,40]]` is 70 m long.
    - (15, 2) → s 15, d 2, side −1: going east (+u) the right is −v, so +2 v is on the left.
    - (35, 45) → past 5 at the end.
    - At the bend's outside, d is the distance to the corner.
  - `test( 'pathPlacement is handles.js\'s withPoints\' sum' )`: for headings 0, 30 and 245, the
    world points round-trip to within 0.005 m.
  - `test( 'levels: depth below the ground, fixed levels, or the start and a grade' )`
    - Depth mode on ground 10 / 9: inverts 8.2 / 7.2 over 40 m, grade 2.5 %.
    - Level mode 10.00 / 9.60 over 40 m → grade 1.00 %.
    - `gradePatch( 0.5 )` → `invertEnd` 9.80.
    - With the end linked at 9.0: `gradePatch( 2 )` moves the start to 9.8.
    - Both linked → `{}`.
  - `test( 'floor and crown: invert less bedding, invert plus OD' )`: at s = 20 of the 1 % run,
    the floor is 9.65, the invert 9.80 and the crown 10.0134.
- [ ] **Step 2:** `npm run test:trench` → FAIL (no module).
- [ ] **Step 3:** Implement. Use no three.js; import `polygon.js` and `excavation-design.js` only.
- [ ] **Step 4:** `npm run test:trench` → PASS.
- [ ] **Step 5:** Commit "Build: trenches: the design's params, pipe sizes, path and levels".

### Task 3: trench-design.js: the cut surface, cover, volumes, boxes and flags

**Files:** `src/trench-design.js`, `scripts/test-trench.mjs`.

**Interfaces (Produces):**
- `trenchGeometry( params, ground )`:
  - `ground` is `{ along: Float32Array, step }`: the original ground every `GROUND_STEP` along the
    centreline. `groundAlong( geom, s )` reads it linearly.
  - Returns `{ path, levels, width, profile, depthAt: s => D, maxDepth, pieces }`:
    - `profile` comes from `cutProfile( params )`, and with a trench box from `cutProfile( { ...params, method: 'slope', slopeBy: 'custom', slope: 0 } )` (vertical);
    - `D( s )` = max( 0, ground( s ) − floor( s ) );
    - `pieces` are `[ { s0, s1 } ]` of at most `PIECE`.
- `trenchDepthAt( geom, u, v, cap = Infinity )` → depth below the ground at (u, v), or `-Infinity`
  where it isn't cut:
  - `{ s, d, past } = nearestOnPath`, `D = min( D( s ), cap )`, `half = width / 2`;
  - the sides: `eSide = half + runAt( profile( D ), D ) − d`;
  - the square end: `eEnd = runAt( profile( D ), D ) − past`;
  - `depth = min( profileDepth( profile, eSide, D ), profileDepth( profile, eEnd, D ) )`;
  - so a sloped trench has sloped square ends, a vertical or boxed one eased vertical ends, as a
    pit's sides are.
  - `profile( D )` is the bench profile worked out for depth D (benches count to D), cached by D
    to the centimetre.
- `trenchBounds( geom, piece )`: the box round the piece's stretch of the path, out by
  `width / 2 + run( maxDepth ) + SLOPE_REACH + CELL`.
- `coverAlong( geom, params )` → `{ least, at, under: [ [ s0, s1 ], ... ] }`:
  - cover is ground − crown, sampled every `GROUND_STEP`;
  - `under` lists the stretches with less than `minCover`.
- `trenchVolumes( geom, params )` → `{ cut, bedding, pipe, backfill, loose, surplus }` (m³):
  - **cut:** the cross-section `w·D + side area( D )`, summed every 0.25 m along the path (a
    slope's side area is `slope·D²`, a bench's its steps), plus the ends' wedges;
  - **bedding:** w × bedding × L;
  - **pipe:** π/4 × OD² × L, or w × h × L for a duct bank;
  - **backfill:** cut − bedding − pipe;
  - **loose:** cut × SWELL;
  - **surplus:** (bedding + pipe) × SWELL, the spoil the backfill doesn't take.
  - The editor shows the terrain's grid cut and works bedding and backfill from that. This one is
    for the tests and the MCP summary.
- `trenchBoxes( geom )`: for a `box` method, per leg:
  `{ leg, lengths: boxRun( leg.length ), stack: boxStack( max D on the leg ), across: width }`.
  The run is centred on the leg; nothing for `slope` or `bench`.
- `trenchFlags( params, geom )` → `[ { id, level, text, source } ]`, as `excavationFlags` writes
  them:
  - deeper than `SAFE_DEPTH` with vertical sides and no box (WorkSafeBC 20.81);
  - cover under `minCover` (amber, with where);
  - a box too wide for its spreaders (> 4.5 m between panels, as shoring.js says);
  - deeper than `ENGINEERED_DEPTH`;
  - a box run leaving more than 0.05 m open at a leg's ends (open ends need sloping or end plates,
    20.81(2)).

- [ ] **Step 1: Write the failing tests:**
  - `test( 'a straight, level trench with vertical sides digs w × D × L' )`:
    - 40 m along +u, depth mode 1.8 / 1.8 on flat ground 0, bedding 0.15, slope 0, 8 in PVC;
    - D = 1.95, w = 0.85;
    - `trenchDepthAt` is 1.95 on the centreline at s = 20, and `-Infinity` at d = 0.425 + CELL;
    - summing `trenchDepthAt` over a 0.5 m grid × 0.25 m² is within 1 % of 0.85 × 1.95 × 40 =
      66.3 m³;
    - `trenchVolumes` gives cut 66.3 (±1 %), bedding 5.1, pipe 1.4307 (±0.001), backfill
      ≈ 59.77 and loose 82.9.
  - `test( 'sloped sides: the cross-section is w·D + slope·D² away from the ends' )`:
    - slope 1, the same trench;
    - integrate `trenchDepthAt` across at s = 20 (step 0.01) → 0.85 × 1.95 + 1.95² = 5.46 m²
      (±0.5 %);
    - at the square end, the depth along the centreline past the end falls 1 : 1.
  - `test( 'benches: steps from the profile for the depth there' )`: on a 3 m deep stretch and a
    1.2 m deep one, the step count is that of `cutProfile( { method: 'bench', depth } )`.
  - `test( 'on grade: the floor falls with the inverts, cover follows the ground' )`:
    - level mode 10.00 / 9.60 over 40 m;
    - ground at 11.8 for 0..20 then rising to 13.8 at 40;
    - D( 0 ) = 11.8 − 9.85 = 1.95, D( 40 ) = 13.8 − 9.45 = 4.35;
    - least cover is at s = 0: 11.8 − 10.2134 = 1.5866.
    - With minCover 2, `under` is [ 0, ~s where cover reaches 2 ].
  - `test( 'a bent path: the inside of the bend is dug once, the outside rounds' )`: on the L
    from Task 2, there's no `-Infinity` inside the bend's floor, and the depth at the outside corner
    is continuous (sampled across it).
  - `test( 'trench boxes: boxRun per leg, stacked for that leg\'s deepest' )`:
    - on the L with method `box` and D 1.95: `lengths` equal `boxRun( 30 )` and `boxRun( 40 )`
      (from `src/box-run.js`), and the stacks `boxStack( 1.95 )`;
    - the width includes the panels.
  - `test( 'flags: vertical and deep, thin cover, too wide for a box' )`: one each, with the text
    naming the depth or cover in metres.
  - `test( 'pieces: no longer than 50 m, covering the path' )`: a 130 m path → 3 pieces, 0..50,
    50..100, 100..130; each piece's bounds are inside the whole's, and every point of the path is
    in some piece's bounds.
- [ ] **Step 2:** `npm run test:trench` → the new tests FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** `npm run test:trench`, `npm run test:excavation` → PASS.
- [ ] **Step 5:** Commit "Build: trenches: the design's cut surface, cover, volumes, boxes and
  flags".

### Task 4: The Trench tool and kind: drawing a path and digging it

**Files:**
- Create `src/trenches.js`: `TRENCH`, `setUpTrenches( context )`, `trenchDesign( entry, ctx )`.
- Modify `src/earthworks.js`:
  - `isEarthwork` becomes `makers.has( entry.kind )`, with `makers` mapping each kind to its design
    maker (excavation → `pitDesign`, stockpile → `pileDesign`, the new kinds registering theirs).
  - A design may have `parts`, an array of terrain designs: `showInTerrain`, `remove`, `touch` and
    `volumeOf` go through `partsOf( design )` = `design.parts ?? [ design ]`, keyed by the part (or
    the entry for a single design). Pits and piles are unchanged.
  - Export `pitDesign`, which takes an optional `paramsOf( entry )` (default `entry.params`).
  - Call `setUpTrenches` and `setUpManholes` (Task 8) after `setUpSection`, passing `{ scene,
    camera, models, sidebar, panel, terrain, layers, labels, dig, spoilBeside, register:
    ( kind, maker ) => makers.set( kind, maker ), designs, toast }`.
- Create `scripts/test-trench-ui.mjs`: modelled on `test-excavation-ui.mjs`, with its harness,
  `TEST_VITE_PORT` and no tiles. Add `package.json` `"test:trench-ui"`.

**The kind:**
- **`registerKind( TRENCH, { ... } )`:**
  - `label: 'Trench'`, `layer: 'Trenches'`, `snap: 'lowest-original'`, `solid: false`,
    `buildOnly: true`;
  - `normalize: normaliseTrench`, `save: saveTrench`;
  - `contains( entry, point )`: within width/2 + 1 m of the path;
  - `pasted: p => ( { ...p, startManhole: '', endManhole: '' } )`.
- **`resize`:**
  - `shape: 'points'`, `points: p => p.points`;
  - `withPoints: ( p, points ) => points.length > MAX_POINTS ? p : { ...p, points }`;
  - `valid: p => pathOf( p.points ).length <= MAX_LENGTH`;
  - `label`: "70.0 m · 2 bends · 1.00 % · 8 in PVC". The levels come from the design's last
    resolved ones, as working the ground out on each move is too slow.
- **`build( params )`:** a group with:
  - a build-only cap: a translucent ribbon `width` wide along the path, so it can be clicked;
  - a placeholder `'Trench pipe and lines'` that `fitTrench` (Task 5) fills.
- **The tool:**
  - `sidebar.addTool( { name: 'Trench', mode: 'line', closes: false, icon: TRENCH_ICON, ... } )`;
  - `onChange` draws the path so far and the cursor's next leg, with a label of the length (as
    rows.js previews);
  - `onDone( points )`: `pathPlacement` → `models.load( { kind: TRENCH, params:
    newTrenchParams( points ), east, north, heading: 0, up: null } )`, then `dig( entry )`.
  - Its title: "Click along the trench's path, double-click to end: a pipe trench, 1.8 m to the
    invert at each end, its sides sloped for the soil. Press P for the pipe, levels, a trench box
    and the profile."
- **`trenchDesign( entry, { order, progress, groundAt } )`:** `{ type: 'cut', top: CUT, order,
  parts, refresh(), geom, levels }`.
  - `refresh()`:
    - reads the ground along the centreline (`terrain.groundAt( x, z ) ??
      models.originalHeight( x, z ) ?? state.up`, every `GROUND_STEP`) and the linked manholes'
      inverts (Task 10; null till then);
    - then `trenchGeometry`;
    - then one part per piece: `{ type: 'cut', top: CUT, order, bounds: () => rectBounds-like box
      of trenchBounds, height( x, z ), heightFinal( x, z ) }`;
    - `height = ground( s ) − trenchDepthAt( geom, u, v, D( s ) × progress )`, Infinity where
      `-Infinity`.
  - It refreshes on the entry's `change` (the snap brings one when sharper ground arrives), and on
    the terrain's `zones` event, as pits do.
- **Dig:** the P panel's Dig and the tool's dig run `dig( entry )`, earthworks.js's, which animates
  every part through `progress( entry )`.

- [ ] **Step 1: Write the failing UI tests:**
  - `test( 'the Trench tool: click a path, double-click, and it digs on grade' )`:
    - click the Trench card, then three points on the stand-in ground, then double-click;
    - one trench entry with 3 points;
    - after the dig, `terrain.surfaceAt` on its centreline at the middle is 1.95 below the ground
      (±0.05);
    - the cut readout is within 2 % of `trenchVolumes`' cut.
  - `test( 'its points: a dot on each, a plus on each leg, double-click takes one out, never fewer
    than 2' )`.
  - `test( 'a 1 km diagonal trench makes chunks only along its path' )`: `terrain.chunks.size` is
    under a third of the box round it would need.
  - `test( 'hidden, it isn\'t dug; shown again, it is' )`.
  - `test( 'saved and reloaded: the same params and the same ground' )`: the saved JSON is exactly
    `{ points, slopeBy: 'soil' }` plus the item's placement.
- [ ] **Step 2:** Run `npm run test:trench-ui` (one suite, ports in 7100-7199) → FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run `test:trench-ui`, then `test:excavation-ui` and `test:earthworks-slope-ui`
  (earthworks.js changed) → PASS.
- [ ] **Step 5:** Commit "Build: a Trench tool: drawn point by point, dug on grade".

### Task 5: The pipe, bedding, trench boxes and labels in the scene

**Files:** `src/trenches.js`, `scripts/test-trench-ui.mjs`.

- **`fitTrench( entry, content, design )`**, called from earthworks.js's `placeMarker` for a trench.
  It works as `fitExtras` does:
  - the content is placed at `state.up`;
  - the fitted group is rebuilt when the key (levels, width, pipe, method and path, to 2 cm)
    changes.
- **What it draws, in the content's frame (y = level − state.up):**
  - **The pipe:**
    - along each leg from invert(s) + OD/2;
    - trimmed at a linked end by the structure's outside half-size along the leg's direction
      (`structureReach( manhole, dir )`, Task 8);
    - drawn from the library models, or as cylinders and boxes, per the pipe table above. Library
      pieces come from `buildProcedural( id )` (procedural.js), turned and pitched to the leg's
      grade.
  - **The bedding:** a box `width` × bedding under each leg, sand coloured.
  - **Trench boxes:** with method `box`, `trenchBox( parts, ... )` (shoring-models.js) along each
    leg as `trenchBoxes` lays them, from the leg's floor. Shown all the time: it's a real thing on
    site, as a pit's shoring is.
  - **Build-only lines:** the centreline dashed on the ground, the floor's edges, and the top of
    the cut's edges (`width / 2 + run( D( s ) )` out, at the ground), in the pit's orange.
- **Its label:** "Trench · 70 m · 8 in PVC · 1.00 % · 132 m³ cut", over the middle of the path,
  1.2 m above the ground. Through `labels.set`, as pits.

- [ ] **Step 1: Failing UI tests:**
  - `test( 'the pipe lies on its invert, the bedding under it, the boxes along each leg' )`:
    - read the fitted group's meshes' world bounds;
    - the pipe's bottom at the middle is the invert (±0.02);
    - the bedding's top is the invert;
    - with method `box`, there are `sum( boxRun( leg ) × stack )` trench boxes.
  - `test( 'a 36 in RCP is laid from the library\'s pipe; a 0.5 × 0.4 duct bank from its model;
    others are cylinders' )`: by the meshes' names.
  - `test( 'its label says length, pipe, grade and cut' )`.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement. **Step 4:** Run `test:trench-ui` → PASS.
- [ ] **Step 5:** Commit "Build: trenches: the pipe, bedding and trench boxes drawn in the trench".

### Task 6: The trench's P panel: fields, readouts, spoil pile

**Files:** `src/trenches.js`, `scripts/test-trench-ui.mjs`.

- **`fields`** (each with a `section`, as `PIT_SECTIONS` does):
  - **Pipe:**
    - `carries`;
    - `material` (when pipe);
    - `size`: options from `PIPES[ material ]`, labelled "8 in (213 mm OD)", when not custom;
    - `od` (custom);
    - `ductWidth`, `ductHeight` (duct);
    - `width`: label "width at the floor (0 = 0.85 m)", through `autoLabel` as pits have it;
    - `clearance`, `bedding`.
  - **Levels:**
    - `invertBy` ("depth below the ground" / "fixed levels");
    - `depthStart` and `depthEnd` (depth mode, each only while that end isn't linked);
    - `invertStart` and `invertEnd` (level mode, likewise). Their `get` gives the resolved invert
      when the saved one is null.
    - `grade` (%): `get` from the levels, `patch` through `gradePatch`, hidden when both ends are
      linked;
    - `startDrop` and `endDrop`: "drop into MH1 (m)", only while linked;
    - `minCover`.
  - **Switching `invertBy`** patches the resolved values in, through `patch( value, params, entry )`
    and the entry's design. Switching to levels writes the current inverts; switching to depth
    writes the current depths. So nothing jumps.
  - **Sides & support:** `method` ("sloped", "stepped (benched)", "trench box"), `soil`, `slopeBy`,
    `slope`, `benchHeight`, `benchWidth`: the same `when` rules as the pit's.
  - **Site:** `spoil` (which side the spoil pile goes).
- **`readouts`** (section Quantities):
  - length;
  - grade;
  - inverts ("start 10.00 (fixed) → end 9.60 (from MH2, drop 0.30)");
  - width;
  - depth to the floor (least, most);
  - cover (least and where; a `note` warning when under minCover);
  - cut (bank, the terrain's), loose, truck loads;
  - bedding, pipe, backfill (from the terrain's cut);
  - surplus to haul;
  - trench boxes (per leg: "leg 1, 30.0 m: 4 boxes, 8 × 24 ft …", `planTrenchBoxes`' wording);
  - Notes: the flags, then the planning aid.
- **`actions`:**
  - **Dig.**
  - **Spoil pile:** a ridge stockpile of `loose` beside the longest leg, on the `spoil` side,
    `SPOIL_TRENCH` + 2 m back from the top of the cut. It goes through earthworks.js's ridge
    sizing, factored out of `spoil()` as `spoilBeside( { loose, along, out, heading } )`, with its
    toast when one pile can't hold it.
  - **Profile** (Task 7).

- [ ] **Step 1: Failing UI tests:**
  - `test( 'P panel: the fields for a pipe, a custom pipe and a duct bank' )`.
  - `test( 'levels: typing a grade moves the end invert; switching to fixed levels keeps them where
    they were' )`.
  - `test( 'cover under the minimum is a warning, with where' )`.
  - `test( 'spoil pile: a ridge beside the longest leg on the chosen side, holding the loose cut' )`.
  - `test( 'quantities: bedding + pipe + backfill = cut' )` (to 0.1 m³).
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement. **Step 4:** Run `test:trench-ui` and
  `test:excavation-ui` (spoil was factored) → PASS.
- [ ] **Step 5:** Commit "Build: trenches: the P panel: pipe, levels, sides, quantities, spoil".

### Task 7: The profile drawing

**Files:** create `src/trench-profile.js` (pure), `src/trench-profile-card.js`,
`src/trench-profile.css`; `scripts/test-trench.mjs`, `scripts/test-trench-ui.mjs`.

**Interfaces:**
- `profileDrawing( runs, { unit } )`:
  - `runs` is `[ { geom, params, ground, start: structure | null, end: structure | null, name } ]`,
    one or more trenches end to end, where `structure = { label, rim, invert, sump, width }`.
  - Returns plain data, in run frame (s along from the first start, y the level): `{ ground, floor,
    pipeBottom, pipeTop, coverLine, structures, labels, ticks, box: { s0, s1, y0, y1 } }`. The
    card turns it into an SVG.
  - **Vertical exaggeration** is 5 : 1 by default (`unit` scales), said on the drawing.
  - **Labels:**
    - each end's invert ("INV 9.60");
    - each leg's grade and length ("40.0 m @ 1.00 %");
    - each structure's "MH1 RIM 12.00 / INV 9.60", with a drop as "IN 9.90 (drop 0.30)";
    - the least cover where it is, red when under the minimum;
    - ticks: chainage every 10 m ("0+020").
- **`profileRun( trench, network )`** (Task 11 fills in manholes; till then the run is the one
  trench).
- **The card** opens from the trench's **Profile** action:
  - It's a fixed card like the section's (excavation-section.css's look, its own class names): the
    SVG, a close button, and Esc to close.
  - It redraws when the trench or a linked manhole changes while open.
  - No 3D cut-away: the profile runs along a bent path.

- [ ] **Step 1: Failing tests:**
  - (pure) `test( 'profile: the floor, pipe and cover lines are the levels\' own numbers' )`:
    - every vertex of `floor` equals `floorAt( levels, s )`, and of `pipeTop` equals `crownAt`;
    - the labels include "INV 10.00", "INV 9.60" and "40.0 m @ 1.00 %";
    - the least-cover label is at s = 0.
  - (UI) `test( 'Profile opens a card with the drawing; Esc closes it' )`: the SVG has a ground
    path and a pipe path, and the labels' text.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement. **Step 4:** Run `test:trench` and
  `test:trench-ui` → PASS.
- [ ] **Step 5:** Commit "Build: trenches: the profile drawing".

### Task 8: manhole-design.js: types, levels, the structure and its pit

**Files:** create `src/manhole-design.js`; create `scripts/test-manhole.mjs`; `package.json`
`"test:manhole"`.

**Interfaces (Produces):**
- Types and params:
  - `TYPES` (the table above), `TYPE_OPTIONS`, `PIT_CLEARANCE`, `SNAP_REACH`;
  - `defaultsFor( type )`;
  - `normaliseManhole( p )`, `saveManhole( params )`: drops what equals the type's defaults; `type`
    is always kept;
  - `newManholeParams( type, label )`.
- `nextLabel( type, labels )`: "MH1", "CB1", "VLT1", "HH1": the next number not taken by that
  prefix.
- `manholeLevels( params, ground )` → `{ rim, invert, bottom, pitFloor }`:
  - `rim`: `rimLevel` (level), else the ground;
  - `invert = rim − depth`;
  - `bottom = invert − sump − base`;
  - `pitFloor = bottom − BEDDING`.
- `structureSize( params )` → `{ round, inside, outside: [ w, l ], height }`.
- `structureReach( params, heading, dir )`: how far from the centre, along a plan direction, to the
  outside wall. That's the radius for a round one, the box's for the others.
- `manholePit( params, ground )`: the excavation params of its pit, for `planExcavation`:
  - `{ width: outside w + 2 × clearance, length: outside l + 2 × clearance, depth: rim − pitFloor,
    outline: 'floor', method, soil, slopeBy, slope, benchHeight, benchWidth, bracing: 'auto' }`;
  - a round manhole's pit is the square round it.
- `connectionInvert( levels, drop )` = invert + drop (drop ≥ 0).
- `manholeFlags( params, levels, connections )`:
  - a connection whose crown is above the rim;
  - a depth under the type's least (the cone or frame doesn't fit);
  - the pit deeper than `SAFE_DEPTH` with vertical sides.

- [ ] **Step 1: Failing tests** in `scripts/test-manhole.mjs`:
  - `test( 'types: the library\'s sizes, outside = inside + 2 walls' )`: a manhole's outside is
    1.473 (= civil-pieces.js's 29 in radius × 2), the vault's 2.85 × 4.07.
  - `test( 'levels: rim from the ground or a level, invert, bottom, pit floor' )`: rim 10, depth 2.4
    → invert 7.60, bottom 7.40, pit floor 7.25. A catch basin (rim 10, its defaults) → invert 8.8,
    sump 0.3, bottom 8.35.
  - `test( 'its pit: excavation params round the structure, dug like any pit' )`:
    - a manhole at clearance 0.6 → a 2.673 m square floor, depth 2.75;
    - `planExcavation` of it has that floor (`outlines`).
  - `test( 'saved without the type\'s defaults, and labels numbered by type' )`.
  - `test( 'reach: round, and a box at an angle' )`.
- [ ] **Step 2:** `npm run test:manhole` → FAIL. **Step 3:** Implement. **Step 4:** PASS.
- [ ] **Step 5:** Commit "Build: manholes: the design: types, levels, structure and pit".

### Task 9: The Manhole tool and kind: the structure and its pit

**Files:** create `src/manholes.js` (`MANHOLE`, `setUpManholes`, `manholeDesign`); `src/earthworks.js`
(the call, and `placeMarker` for a manhole); `scripts/test-trench-ui.mjs` (a "manholes" part).

- **`registerKind( MANHOLE, { ... } )`:**
  - `label: 'Manhole'`, `layer: 'Manholes & basins'`;
  - `snap: 'median-original'` (the rim follows the ground at the structure), `solid: false`;
  - `normalize`, `save`;
  - `pasted`: as is (a copy has no id, clipboard.js, so nothing links to it);
  - `resize: null`: it's turned, not resized.
- **`build( params )`:**
  - The library model with its cover at y = 0 (the rim): `buildProcedural( TYPES[ type ].model )`,
    or the plain box for a handhole.
  - A structure deeper than the model gets a plain concrete barrel or box below it, down to
    `bottom`.
  - A shallower one has the model's height scaled to fit, down to half; past that, it's a plain
    barrel with the model's frame height.
  - It's shown all the time: it's a real thing on site. A build-only ring marks the pit's floor.
- **`manholeDesign( entry, ctx )`:** a `pitDesign( entry, { ...ctx, paramsOf: e => manholePit(
  e.params, rimOf( e ) ) } )`. With `rimBy: 'level'`, the pit's rim is that level. Otherwise it's
  `rimUnder` as a pit's.
- **The tool:** `sidebar.addTool( { name: 'Manhole', mode: 'point', ... } )`:
  - `onDone`: `models.load( { kind: MANHOLE, params: newManholeParams( 'manhole', nextLabel( ... )
    ), east, north, heading, up: null } )`, then `dig`;
  - title: "Click to set a 1200 mm manhole there, 2.4 m to its invert, in its own pit. Press P for
    a catch basin, vault or handhole, and its levels. Trench ends dropped near it join it."
- **Fields:**
  - `type`: changing it sets the new type's depth and sump unless they were changed by hand;
  - `label`, `depth`, `rimBy`, `rimLevel`, `sump`, `clearance`;
  - the pit's `method` (slope / bench), `soil`, `slopeBy`, `slope`, benches.
- **Readouts:**
  - rim, invert, bottom;
  - structure ("1200 mm inside, 1.47 m outside, 2.6 m high");
  - pit floor size and cut (the terrain's);
  - connections (Task 10);
  - flags, planning aid.
- **Label:** "MH1 · rim 12.00 · inv 9.60".

- [ ] **Step 1: Failing UI tests:**
  - `test( 'the Manhole tool: click, and a 1200 mm manhole stands in its dug pit' )`:
    - the pit's floor is 2.75 below the rim (±0.05);
    - the model's cover is at the rim;
    - it's labelled MH1, the next MH2.
  - `test( 'a catch basin, a vault and a handhole: their models or box, their pits' )`.
  - `test( 'a fixed rim level: the structure and its pit go to it' )`.
  - `test( 'saved and reloaded the same' )`.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement. **Step 4:** Run `test:trench-ui` and
  `test:excavation-ui` → PASS.
- [ ] **Step 5:** Commit "Build: a Manhole tool: a manhole, catch basin, vault or handhole in its pit".

### Task 10: Links: snapping, inverts from the manhole, moving carries the ends

**Files:** `src/manholes.js`, `src/trenches.js`, `src/manhole-design.js` (`snapEnd`),
`scripts/test-manhole.mjs`, `scripts/test-trench-ui.mjs`.

**Interfaces:**
- `snapEnd( point, manholes )` (pure): `manholes` is `[ { id, east, north, reach } ]`. Returns the
  nearest within its `reach + 1 m` on plan, or null.
- **In the editor, one reconcile, run on every models `change`:**
  - **A trench changed** (drawn, an end dragged, loaded): for each end:
    - near a manhole → that end point moves onto the manhole's centre (`pathPlacement` with the
      other points as they are), and `startManhole` / `endManhole` is set to `models.idOf( manhole
      )`;
    - linked but now further than the reach → the link is cleared.
    - This runs inside the same change, before handles.js's `onEnd` records the step, so the snap
      is in the step.
  - **A manhole changed** (moved, turned, re-levelled): every trench linked to its id has that end
    point set to its centre, and its design refreshed (new inverts). Its `seen` key (east, north,
    heading, params) tells a real move from a refresh, as markups.js's `followPins` does.
  - **A manhole placed** with a trench end within reach links that end, the same way.
  - **A manhole deleted:** its links stay in the trenches' params, ignored while there's no such id
    (the end falls back to its own depth or level), so Undo brings everything back.
- **The trench design's levels:** for a linked end, `{ invert: connectionInvert( manholeLevels( mh
  ), drop ) }`.
- **The manhole's readouts** list its connections:
  - "Trench 4 (8 in PVC) at 9.60";
  - "Trench 5 (8 in PVC) at 9.90, drop 0.30";
  - and its flags check them.
- **Overlap.** Nothing new. The trench's parts and the manhole's pit are cut designs. The terrain
  digs the lower of them, and counts each node's cut once, for the design placed first. Both P
  panels say so in a note when they overlap: "Where it meets MH1's pit, the cut is counted once,
  with whichever was placed first."

- [ ] **Step 1: Failing tests:**
  - (pure) `test( 'snapEnd: the nearest manhole within its reach, else none' )`.
  - (UI) `test( 'a trench drawn to a manhole snaps to its middle and takes its invert' )`:
    - MH at rim 12, depth 2.4;
    - the trench's end point is at the manhole's centre, `endManhole` is its id, and the end invert
      is 9.60;
    - with `endDrop` 0.3 it's 9.90;
    - the pipe is drawn up to the manhole's wall, not into it.
  - (UI) `test( 'moving or turning the manhole carries the end; Undo carries it back' )`.
  - (UI) `test( 'dragging the end away lets go; deleting the manhole keeps the link for Undo' )`.
  - (UI) `test( 'copy and paste a linked trench: the copy isn\'t linked' )`.
  - (UI) `test( 'where the trench meets the pit, the cut counts once' )`: the trench's and the
    manhole's terrain volumes added equal one cut design's over the union (sampled from
    `terrain.surfaceAt` against the ground, ±1 %).
  - (UI) `test( 'old layouts with no trenches or manholes save byte for byte' )`: load
    `test-excavation-old.json`'s layout and save it; the JSON is identical.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement. **Step 4:** Run `test:manhole`, `test:trench-ui`,
  then `test:markups-ui` (ids) → PASS.
- [ ] **Step 5:** Commit "Build: trenches link to manholes: snap, inverts from the manhole, moved with it".

### Task 11: The profile from manhole to manhole

**Files:** `src/trench-profile.js` (`profileRun`), `src/trench-profile-card.js`, `src/manholes.js`.

- **`profileRun( trench, network )`** (pure; `network` is `{ trenches, manholes }` by id):
  - It starts from the trench.
  - It walks back through its start manhole while that manhole joins exactly two trenches (one in,
    one out), and forward through its end manhole likewise. A trench whose end is linked counts as
    coming in at that manhole.
  - It returns the trenches end to end, each turned to run first to last (its levels and ground
    reversed where needed), with the structures between them.
  - It stops at a manhole with three or more trenches, or at an unlinked end.
- **The profile** draws each structure as a box from its rim to its bottom, its width to scale, and
  each one's rim and invert labelled ("MH2 RIM 12.00 / INV 9.60"). Each trench's drop into it
  shows as the pipe meeting the wall above the invert.
- **A manhole's P panel** has a **Profile** action too: the run through it, along the first
  trench linked to it.

- [ ] **Step 1: Failing tests:**
  - (pure) `test( 'a run: MH1 – trench – MH2 – trench – MH3, one drawing, each rim and invert
    labelled' )`: given two trenches, one reversed, the run is 2 trenches and 3 structures, in
    order, chainage running on through MH2.
  - (pure) `test( 'the run stops at a junction of three' )`.
  - (UI) `test( 'a manhole\'s Profile draws the run through it' )`.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement. **Step 4:** Run `test:trench`, `test:trench-ui`
  → PASS.
- [ ] **Step 5:** Commit "Build: the profile runs from manhole to manhole".

### Task 12: MCP: add_trench and add_manhole

**Files:** `worker/drive/mcp.js`; `scripts/test-build-mcp.mjs`.

- **Imports.** It imports `normaliseTrench`, `saveTrench`, `pathPlacement`, `PIPES`, `pathOf`,
  `trenchWidth` and `trenchVolumes` from `src/trench-design.js` (the volumes on level ground, for the reply's estimate), and
  `TYPES`, `normaliseManhole`, `saveManhole`, `nextLabel` from `src/manhole-design.js`. Both are
  pure; check that `npm run build:server` / wrangler bundles them without three.js.
- **`add_manhole`:**
  - `{ project_id, east, north, heading?, type: manhole | catch-basin | vault | handhole, label?,
    depth?, rim? (m above the site point; omitted: follows the ground), sump?, clearance?, sides?:
    sloped | stepped | vertical, soil? }`;
  - it pushes `{ name: label, kind: 'manhole', params: saveManhole( normaliseManhole( ... ) ),
    east, north, up: null, heading, scale: 1 }`;
  - its text: "Set MH3 (1200 mm manhole), 2.4 m to its invert, following the ground."
- **`add_trench`:**
  - `{ project_id, version? (needed with a manhole index), points: 2..50 { east, north }, carries:
    pipe | duct, material: pvc | hdpe | rcp | custom, size (in), od (mm, custom), duct_width,
    duct_height (m), depth_start, depth_end (m, ground to invert; default 1.8) | invert_start,
    invert_end (m above the site point) | invert_start + grade (%), bedding, clearance, width, sides:
    sloped | stepped | vertical | box, soil, min_cover, from_manhole, to_manhole (get_project
    indexes), drop_start, drop_end }`.
  - It's refused:
    - over 1000 m;
    - with a manhole index that isn't a manhole;
    - with both levels and depths.
  - Linking:
    - gives the manhole an id if it has none (the same `i` + 8 form as `models.idOf`);
    - puts that end of the path on the manhole's east and north;
    - with a stale `version`, refused as `move_item` refuses it.
  - Its text: "Dug a 70.0 m trench for 8 in PVC (213 mm OD), 0.85 m wide, from MH1 to MH2, 1.8 m
    to the invert at the start …"
- **`get_project` (`describe`):** a trench lists its `points` on the site (east, north, as
  `pointsOut` does), its `length` and what it carries; a manhole its `type` and `label`.
- **`view_site` (`shapeOf`):**
  - a trench is a `line` through its points, orange, labelled with its index;
  - a manhole is a `circle` (round) or `box` of its outside size, grey.

- [ ] **Step 1: Failing tests** in `scripts/test-build-mcp.mjs` (`TEST_BUILD_MCP_PORT` in
  7100-7199):
  - the tool list (the `assert.deepEqual` at the top) gains `add_trench` and `add_manhole` after
    `add_stockpile`;
  - `add_manhole` → the stored config and its text;
  - `add_trench` with `points` and depths → stored `params` exactly as `saveTrench` gives them,
    with the middle and points as `pathPlacement` makes them;
  - with `from_manhole` / `to_manhole` → the end points on the manholes, ids given, saved once;
  - `invert_start` + `grade` → `invertEnd`;
  - refusals: one point, 51 points, 1.2 km, both levels and depths, an index that isn't a manhole;
  - `get_project` lists the trench's points and the manhole's label;
  - `view_site` draws them (the existing picture test's shape list).
- [ ] **Step 2:** `npm run test:build-mcp` → FAIL. **Step 3:** Implement. **Step 4:** `test:build-mcp`
  → PASS; then `test:build-worker` (unchanged).
- [ ] **Step 5:** Commit "Build MCP: add_trench and add_manhole".

### Task 13: Docs, a full run, and the branch

- [ ] `docs/earthworks.md`: new sections "## Trenches" and "## Manholes":
  - **Trenches:**
    - drawing one;
    - what goes in it and the sizes;
    - levels (depth or fixed, grade, drops);
    - the width rule and the defaults with why;
    - sides and trench boxes;
    - cover and its warning;
    - quantities;
    - the spoil pile;
    - the profile.
  - **Manholes:**
    - the four types and their models;
    - rim and invert;
    - the pit and its clearance;
    - snapping and links;
    - moving;
    - the profile run;
    - the overlap counted once.
  - "Limits" gains: no flow or sizing yet (project 4); shoring of manhole pits is by sloping or
    benching only; trench boxes are laid per straight leg.
  - "For developers": the design modules, and window.twin's `trenches` and `manholes`.
- [ ] `docs/build.md`: the MCP bullets for `add_trench` and `add_manhole`, in the style of
  `add_flatten_area`'s.
- [ ] The help, if it lists tools: Trench and Manhole.
- [ ] **Run every suite this touched, one at a time, ports in 7100-7199:**
  - `test:trench`, `test:manhole`, `test:excavation`, `test:shoring`;
  - `test:trench-ui`, `test:excavation-ui`, `test:excavation-section-ui`, `test:shoring-ui`,
    `test:earthworks-slope-ui`, `test:flatten-points-ui`, `test:rows-ui`, `test:markups-ui`;
  - `test:build-mcp`.
  - Then stop every server and browser.
- [ ] Commit "Build: trenches and manholes: docs". Don't push; the owner opens the pull request.

## Out of scope

- Project 4: flow direction, flows in, Manning's capacity, velocity, fullness, sizing, the network
  table and CSV.
- Utility locates and conflicts with existing services.
- Shoring a manhole's pit: a placed Excavation can be shored meanwhile.
- Per-leg methods, curved paths, and pipes that aren't in a trench (bored or jacked).
