# Build: shoring for trenches and manholes: implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**The ask** (the site superintendent): "shoring for manholes and piping would be awesome".

**Goal:** a pipe trench and a manhole's pit can be shored with the systems a pipe crew actually
uses, drawn to scale with the members the excavation's shoring already draws, counted in the
readout, and checked honestly where a system can't do what's asked.

- **Trenches** (`kind: 'trench'`). The P panel's *Sides & support* gets three more systems besides
  the trench box (which stays as it is):
  - **aluminium hydraulic shores**, with or without plywood or FinForm sheeting;
  - **slide rail**, posts and panels in bays along the run;
  - **sheet piles with walers and struts**, for deep or wet runs.

  Each is laid leg by leg along a bent path, handles the bends, steps down where the ground or the
  grade needs a deeper stack, and checks the clear height under its lowest spreader, cylinder or
  strut against the pipe. The trench's width and cut follow the system's wall, as the box's do now.
- **Manholes** (`kind: 'manhole'`). The pit can be shored instead of sloped or stepped:
  - a **manhole box** (a four-sided steel shield sized to the structure plus clearance);
  - a **four-sided slide rail pit**, on corner posts or linear posts;
  - **sheet piles** round the pit with a waler frame;
  - a **hydraulic manhole brace**, for small pits.

  Where a linked trench comes in, the two shorings meet: the trench's stops at the manhole's face,
  the pipe goes through a cut-out or an opening, and the overlap of the two cuts is still counted
  once.
- **MCP:** `add_trench` and `add_manhole` take the new choices, and `get_project` reports them.
- **Docs:** `docs/earthworks.md` and `docs/shoring.md`.

**Architecture:** as before, design in pure modules and drawing in the editor's.
- **Pure: no three.js, no DOM.** The Worker and the Node tests import these.
  - `src/shoring-sizes.js` (new, a leaf): the members' sizes as sold and the tables behind them.
    That's the hydraulic shores' spacing and spans, sheeting thicknesses, slide rail posts and
    panels, manhole box sizes, pipe laying lengths, the weights per metre, and `cylinderRows`
    (moved here from `shoring.js`, and re-exported there unchanged).
  - `src/trench-design.js`: the new methods, the `sheeting` key, the width with each system's wall,
    and boxes laid box by box (step-downs and bends).
  - `src/trench-shoring.js` (new): the trench's shoring plan for every system, leg by leg. It
    covers bends, step-downs, ends, the lowest member against the pipe, quantities, a summary and
    flags.
  - `src/manhole-design.js`: the new pit methods and keys, the pit sized for the system's wall,
    `pitReach`.
  - `src/manhole-shoring.js` (new): the pit's shoring plan for every system, and the junction with
    each linked trench.
  - `src/trench-profile.js`: the shoring band and the lowest member's line on the profile.
- **Editor (three.js):**
  - `src/shoring-models.js`: a few member builders added, at the sizes `shoring.js` already draws.
  - `src/shoring-runs.js` (new): builds a trench's or a manhole's shoring plan into `Parts`.
  - `src/trenches.js`, `src/manholes.js`: the fields, the readouts and the drawing.
  - `src/shoring.js`: re-exports `cylinderRows` and imports `KG`. It also lets other kinds hand
    their shored pits to the ground-straightening shader (`addGroundSource`).
  - `src/earthworks.js`: passes that hook to `setUpManholes`.
- **Worker:** `worker/drive/mcp.js`.

**Tech Stack:** vanilla JS modules, three.js, node:test, Playwright (`scripts/test-*.mjs`), the
Cloudflare Worker (`worker/drive/mcp.js`).

**Out of scope:**
- No new library pieces.
- No shoring design (loads, member checks).
- No dewatering design.
- No shoring for excavations: they're unchanged.
- No tiebacks or rakers in trenches: a trench is narrow enough to strut, always.

## Global Constraints

- **Old saves.** Every project saved before loads and saves byte for byte: the trench and
  manhole keys added here (`sheeting`, `railPosts`, the new `method` values) are saved only when
  they differ from what their absence means (`DEFAULTS`, `defaultsFor`). Excavations are
  untouched.
  - These suites must pass unchanged at every commit that touches the files they cover:
    - `npm run test:excavation` and `test:shoring` (Node);
    - `test:shoring-ui`, `test:bracing-ui` and `test:excavation-ui` (against
      `scripts/test-excavation-old.json`);
    - `test:manhole`.
  - `test:trench` and `test:trench-ui` change only where a task says so, and the task says why.
- **Drawings of old saves.** Only one may change: a trench in boxes round a bend. Its boxes now stop
  clear of each other at the bend (Task 3), where before they were centred on each leg and clashed
  on the inside of it. That is a fix. Say so in the commit message, and update the one UI assertion
  it moves. A straight trench in boxes draws exactly as before, and every excavation does too.
- **Levels, frames, points:** as `docs/superpowers/plans/2026-11-30-build-trenches-manholes.md`
  has them.
  - A trench's frame is (u, v) from its origin as if it faced north. s is along the path, and
    levels are metres above the site point.
  - A manhole's frame is u across, v along. Its pit's sides are 1 front (+v), 2 right (+u), 3 back
    and 4 left, as an excavation's are.
- **Sources, as `excavation-design.js` writes them:**
  - `[P20]` is WorkSafeBC OHS Regulation Part 20 and `[G20]` its guidelines.
  - `[OSHA-D]` is 29 CFR 1926 Subpart P Appendix D (aluminium hydraulic shoring). It's for
    comparison only, where WorkSafeBC gives no number.
  - `makers' data` for figures from suppliers' catalogues.
  - **tool default** for every value no source sets.

  Every new constant carries one of these in its comment, and the docs' tables say which.
- **Planning aid:** every new P panel note and MCP reply says so, as the trench's and the
  excavation's do. Systems used to the maker's tabulated data say so ([P20] 20.81(1)(f), [G20]
  G20.81). Sheet piles say a professional engineer designs them ([P20] 20.78).
- **Style:**
  - Tabs, spaces inside parentheses and brackets, and plain-English comments that say what things
    are.
  - Read the neighbouring code first: match `trench-design.js` for the pure modules and
    `trenches.js` for the editor.
  - Units in names only where the codebase has them (`FT`).
- **Tests:**
  - Node suites run freely. Run UI suites one at a time, never in parallel.
  - Set `TEST_VITE_PORT`, `TEST_WORKER_PORT`, `TEST_BUILD_MCP_PORT`, `TEST_BUILD_MCP_SALES_PORT`,
    `TEST_BUILD_UI_PORT` (and any other port a suite reads) to free ports in **7500-7599**.
  - Stop every Vite, wrangler and Chromium started.
  - Chromium: launch with `--use-gl=angle --use-angle=swiftshader --enable-unsafe-swiftshader`. The
    app runs without Google tiles, on flat placeholder ground.
  - `TEST_SCREENSHOTS=<folder>` saves pictures (as `test-trench-ui.mjs` does).
- **Repo hygiene:**
  - `node_modules` is a symlink to the main checkout's
    (`ln -s /home/user/Neptune-digital-twin/node_modules node_modules`), untracked, never committed.
- **Commits:**
  - One per task, or per step where marked.
  - Every message ends with the session's two attribution lines.
  - Never push.
  - Commit before any long test run: the container can restart.

## Decisions (left to the builder)

Real members at the sizes the code already draws, and the tables behind the limits. "Verify" means:
before coding the constant, read the source's own table, and use its figure if it differs from the
one here (note it in the comment).

### Trench systems

| What | Value | Source | Where |
| --- | --- | --- | --- |
| Trench box panel | 120 mm, as now | makers' data (`PANEL`) | `box-run.js` |
| Trench box spreaders | the lower pair 1.2 m up in a base box, as drawn now (about 1.1 m clear); raised for a bigger pipe up to **2.0 m** ("high-clearance" boxes), past that flagged | makers' data (boxes sold with 0.5 to 2 m under the spreaders, as `docs/shoring.md` says) | `SPREADER_AT`, `HIGH_SPREADER` |
| Room over the pipe, to lower it in and drag the box over it | **0.15 m** | tool default | `PIPE_ROOM` |
| Hydraulic shore rails | 60 mm off the wall, 90 mm wide, as `shoring.js` draws them | makers' data | `HYDRAULIC.rail` |
| Hydraulic shore spacing along the trench, by soil and depth (verify) | soil A: 2.44 m (8 ft) to 4.6 m deep, 2.13 m (7 ft) to 6.1 m. Soil B: 2.44 m to 3 m deep, 1.98 m (6.5 ft) to 4.6 m, 1.68 m (5.5 ft) to 6.1 m | [OSHA-D] Tables D-1.1, D-1.2 (vertical shores), for comparison; makers' tabulated data rule | `shoreSpacing( soil, depth )` |
| Cylinder rows | the top 0.45 m under the rim, the rest at most 1.2 m (4 ft) apart, the lowest 0.75 m above the floor: `cylinderRows`, moved unchanged | [OSHA-D] (4 ft vertical spacing) | `cylinderRows` |
| Lowest cylinder raised for the pipe | up to **1.2 m** above the floor (no more than a row's spacing); past that flagged | tool default after [OSHA-D]'s 4 ft | `HYDRAULIC.lowestMax` |
| Cylinder sizes and spans (verify) | 2 in cylinders up to 2.44 m (8 ft) across, 3 in up to 3.66 m (12 ft). Wider: flagged as beyond what such shores are made for | [OSHA-D] table notes | `HYDRAULIC.span2`, `HYDRAULIC.span3` |
| Hydraulic shore depth | tables stop at **6.1 m (20 ft)**: deeper flagged | [OSHA-D] | `HYDRAULIC.maxDepth` |
| Soil C or wet | vertical shores aren't tabulated there (App. D uses hydraulic waler systems with sheeting): warn, as the excavation's `hydraulic-soil` flag says | [OSHA-D] Tables D-1.3, D-1.4 | flag `shore-soil` |
| Sheeting behind the rails | plywood **28.6 mm** (1 1/8 in softwood), or FinForm **19 mm** (3/4 in, 14-ply birch), in 1.22 × 2.44 m sheets | [OSHA-D] (its sheeting materials) | `SHEETING` |
| Slide rail posts and panels | posts 0.3 × 0.25 m, panels 0.12 m with a lip, as `shoring.js` draws them; panels 2.4 m tall with 1.2 m on top (`boxStack`) | makers' data | `SLIDE_RAIL` |
| Slide rail bays | at most **4 m** between posts, at least **2 m** (the shortest panel), as `excavation-design.js` has them | tool default (common catalogues) | `SLIDE_RAIL.bay`, `.minBay` |
| Slide rail struts (roller carriages between facing posts) | one 0.9 m under the rim. Deeper than 4 m, a second one just over the pipe's clear height. Spans to 6 m | tool default (as `shoring.js`) | `SLIDE_RAIL.strutSpan` |
| Slide rail depth | about **7.5 m**: deeper flagged (as now) | makers' data | `SLIDE_RAIL.maxDepth` |
| Slide rail at a bend | as a shaped pit's edges: a line post for a kink of 5° or less, an adjustable corner post on the outside for 5° to 85° of deflection (95° to 175° inside), sharper flagged; on the inside of the bend, the panels stop against each other | tool default (common catalogues), as `excavation-design.js` | `RAIL_LINE`, `RAIL_ADJUSTABLE` (exported) |
| Sheet piles | Z-sheets 0.6 m wide, 0.38 m deep, centred on the cut line; stick-up 1 m; toe as a braced pit's (`max( 1.5, 0.5 D )`) | as `SYSTEMS[ 'sheet-piles' ]`, `TOE_BRACED`, `MIN_TOE` | exported from `excavation-design.js` |
| Sheet pile support | always strutted in a trench: levels by `suggestedLevels( D )`, at least one; W360 walers both sides; 324 mm pipe struts at most **4.5 m** apart along the run | `FIRST_LEVEL`, `LEVEL_SPACING`, `STRUT_SPACING`; tool default (a narrow trench is rarely left cantilevered) | `trench-shoring.js` |
| Sheet piles at a bend | interlocks swing about 5°; a standard corner pile within 5° of a right angle, else fabricated; sharper than 45° inside flagged | as `CORNER_TOLERANCE`, `SHARPEST_CORNER` (exported) | |
| Width with sheet piles | the larger of the pipe + 2 × clearance between the sheets' inner faces, and the pipe + **0.1 m** between the walers | tool default (room to lower the pipe past the walers) | `trenchWidth` |
| Pipe laying lengths (pipe threaded between struts and spreaders) | PVC sewer 4.27 m (14 ft), HDPE 6.1 m (20 ft), RCP 2.44 m (8 ft), custom and duct none | tool default (common laying lengths) | `PIPE_LENGTHS` |
| Trench ends not joined to a manhole | box and hydraulic: open, flagged as now. Slide rail: closed with an end panel between corner posts. Sheet piles: closed with sheets across | [P20] 20.81(2); tool default | `trench-shoring.js` |

### Wall room: how much the cut grows for each system

The cut grows by this much each side; `trenchWidth` adds it twice.

| Method | Each side | Notes |
| --- | --- | --- |
| `box` | 0.12 (`PANEL`) | as now |
| `hydraulic` | 0.06 rail + the sheeting (0, 0.0286 or 0.019) | |
| `slide-rail` | 0.25 (the posts; the panels stand 0.14 in) | |
| `sheet-piles` | 0.19, to the sheets' inner flanges (the cut line runs down their middle, as a pit's does); the waler rule above, if larger | |

### Manhole pits

| What | Value | Source |
| --- | --- | --- |
| Manhole box | a four-sided steel shield: panels 120 mm (`PANEL`), 2.4 m tall, with 1.2 m stackers (`boxStack`), pinned at the corners, no spreaders across (the structure goes in from above) | makers' data |
| Manhole box inside sizes | 1.8 to 4.9 m (6 to 16 ft) a side, in 0.61 m (2 ft) steps: the smallest that holds the structure plus the clearance each side; bigger flagged | tool default (common rental fleets); check the supplier |
| Pipe cut-out in a box panel | an arch up from the panel's foot, the pipe's OD + 0.3 wide and bedding + OD + 0.15 high. At most **1.5 m wide and 1.2 m high** in a base panel; bigger flagged | tool default (makers' cut-out panels) |
| Slide rail pit | **corner posts** where every side is one bay (4 m or less); else **linear posts**: posts along the two long sides with struts across, the short sides closed by end panels in the end posts. `railPosts` can force either. Forced corner posts with a side over 4 m are flagged | makers' data (four-sided corner-post pits, linear rail with end panels); tool default for the choice |
| Sheet pile pit | sheets round the pit on standard corner piles; a waler frame at each level (`suggestedLevels`, at least one): W360 walers mitred and joined at the corners, so the frame holds without struts under 6 m across (`CORNER_WIDTH`). 6 m and over: corner braces as a pit's | as the excavation's; a professional engineer designs it ([P20] 20.78) |
| Hydraulic manhole brace | a square frame of aluminium walers (0.1 m deep) at each cylinder row, pressed out by cylinders across both ways (rows 0.15 m apart, so they don't clash), sheeting on all four walls (plywood by default). Only for pits up to **3.66 m** a side and **6.1 m** deep; soil C or wet warned | tool default after makers' manhole braces and [OSHA-D]; check the maker's tabulated data |
| Pit size | the structure's outside + 2 × clearance, + 2 × the system's wall: box `PANEL` (and rounded up to a box size), slide rail 0.25, sheet piles 0.19 + 0.36 (the waler inside), hydraulic 0.1 + the sheeting | tool default |
| Stack height | from the pit's floor to the rim, or to the ground at the pit's highest corner if that's higher, + 0.3 m ([P20] 20.81(5)) | |

### Junction (a linked trench meets a shored pit)

| What | Rule (tool default) |
| --- | --- |
| Where the trench's shoring stops | At the manhole shoring's outside face along the trench's line (`pitReach`, the pit's outline plus its wall). With one end linked, a box or bay run is laid from that face outward, so the odd length is left at the other end (or at the bend). |
| Gap | Between the trench's last box or bay and the manhole's face: up to 0.3 m, a note. More, and deeper than 1.2 m, a warning: a short box, end plates, or sheet it ([P20] 20.81(2)). |
| Box into a box | Butted. The manhole panel facing the trench gets a pipe cut-out. |
| Box or slide rail into a slide rail pit | An opening in the pit's wall between two posts, set either side of the trench's cut. The trench box runs into it as far as the posts' inner faces. A bottom panel goes under the opening where the pit's floor is deeper than the trench's (the height between them), flagged if over 1.2 m. |
| Sheet piles into a sheet pile pit | T-junction piles where the trench's walls meet the pit's (fabricated, noted). The pit's sheets are burned out for the pipe. |
| Anything into sheet piles | The pit's sheets are cut out for the pipe (OD + 0.3 wide). |
| Hydraulic shores into any pit | The trench end is open against the pit's face: the last shore at most 0.6 m from it, else flagged. |
| Into a hydraulic brace | The frame's waler on that side is cut for the trench. Flagged: a brace with an opening is outside makers' tables. |
| Skew | A trench meeting a pit's side more than 30° off square: the opening is width / cos(angle), and it's noted. |
| Overlap of the cuts | Unchanged: the terrain counts each node once, for the design placed first. Tested again with both shored. |

## Data shapes

### Trench params: additions only

```js
{
	method: 'slope',     // 'slope' | 'bench' | 'box' | 'hydraulic' | 'slide-rail' | 'sheet-piles'
	sheeting: 'none',    // 'none' | 'plywood' | 'finform'; read only with method 'hydraulic'
}
```

- **The method's dropdown** (`TRENCH_METHODS`), in this order:
  - `'sloped (0 = vertical)'`
  - `'stepped (benched)'`
  - `'trench box'`
  - `'aluminium hydraulic shores'`
  - `'slide rail'`
  - `'sheet piles, walers and struts'`
- **Defaults.** `DEFAULTS.sheeting = 'none'`.
- **Saving.** A trench saved before has no `sheeting`, and `saveTrench` leaves it out again. Its
  `method` is one of the three old values.
- **Switching away.** Moving from hydraulic to another method keeps `sheeting` as it was (it's
  ignored), so switching back loses nothing. `saveTrench` saves it only when it's not `'none'`.

### Manhole params: additions only

```js
{
	method: 'slope',     // 'slope' | 'bench' | 'box' | 'slide-rail' | 'sheet-piles' | 'hydraulic'
	railPosts: 'auto',   // 'auto' | 'corner' | 'linear'; read only with 'slide-rail'
	sheeting: 'plywood', // 'none' | 'plywood' | 'finform'; read only with 'hydraulic'
}
```

- **Defaults.** `defaultsFor( type )` gains `railPosts: 'auto'` and `sheeting: 'plywood'`. A pit has
  four walls to sheet, so a brace comes sheeted unless set otherwise.
- **The method's dropdown** (`PIT_METHODS`), in this order:
  - `'sloped (0 = vertical)'`
  - `'stepped (benched)'`
  - `'manhole box'`
  - `'slide rail'`
  - `'sheet piles + waler frame'`
  - `'hydraulic manhole brace'`
- `RAIL_POSTS`: `{ 'as the size suits': 'auto', 'corner posts': 'corner', 'linear posts + end panels': 'linear' }`.
- `SHEETINGS` (shared, in `shoring-sizes.js`): `{ 'none': 'none', 'plywood (28.6 mm)': 'plywood', 'FinForm (19 mm)': 'finform' }`.

### `trenchShoring( geom, params, links )` (trench-shoring.js)

```js
{
	system: 'hydraulic',                  // params.method, or null for slope / bench
	label: 'aluminium hydraulic shores',
	legs: [ {
		index, s0, s1,                     // the stretch of the path it lines, after setbacks and trims
		bays: [ {                           // box: one box; slide rail: one bay; hydraulic: one shore (s0 === s1);
		                                    // sheet piles: one strut bay
			s0, s1, depth,                   // the deepest under it, from its own floor to the highest ground over it
			stack: [ 8, 4 ],                 // ft, box / slide rail panel heights; [] for shores and sheet piles
			floor,                           // level it stands on (the floor at its middle)
		} ],
	} ],
	bends: [ { point, s, deflection, setback, open, overlap, kind } ],
	                                       // kind: 'continue' | 'setback' | 'line-post' | 'corner-post' |
	                                       //       'corner-pile' | 'fabricated' | 'too-sharp'
	ends: { start: { kind, s, gap }, end: { ... } },
	                                       // kind: 'open' | 'closed' | 'manhole'; gap: m left at a linked end
	lowest: { height, need, clear },       // the lowest spreader / cylinder / strut above the floor,
	                                       // what the pipe needs, clear true when height - radius >= need
	levels: [ 1.5, 4.5 ],                  // sheet piles: support levels, m below the ground at each strut
	members: [ ... ],                      // what shoring-runs.js draws, see Task 5
	quantities: { ... },                   // by system, see Task 4
	summary: '…',                          // one line for the readout and the MCP reply
	flags: [ { id, level, text, source } ],
}
```

### `manholeShoring( params, { levels, groundHigh, connections } )` (manhole-shoring.js)

```js
{
	system: 'box',
	inside: [ w, l ],                      // m between the walls' inner faces
	outline: [ w, l ],                     // the pit's cut (what manholePit digs)
	depth, stack: [ 8, 4 ],                // from the pit's floor to the highest ground + 0.3
	sides: [ {
		n, length, posts: [ t ], panels: [ { t0, t1, stack } ],
		openings: [ {
			t0, t1, kind: 'cut-out' | 'opening', name, bottom, top,
			toePanel,                          // the bottom panel's height under an opening
		} ],
	} ],
	frames: [ depth ],                     // waler frames, or brace rows
	members: [ ... ], quantities: { ... }, summary, flags,
}
```

`connections`: one per linked trench, in the manhole's frame:

```js
{
	name, dir: [ du, dv ],                 // the way the trench leaves the pit, in its frame
	width,                                 // the trench's cut width
	method, od, height, invert, floor,     // height: the pipe or duct bank's outside height
	sheeting,
}
```

## Review Focus

1. **Old saves are untouched.** A fixture of trenches and manholes saved before (every key a
   pre-change save could have, as literal JSON in `scripts/test-trench-shoring.mjs`) normalises and
   saves to the same JSON. The suites under Global Constraints pass at every commit.
2. **The width and the cut follow the wall.** For each system,
   `trenchWidth = round5( OD + 2 × clearance + 2 × room )`, or the waler rule for sheet piles. The
   terrain digs that width, and the tests check the cut cross-section equals `width × D` for a
   vertical trench in each system.
3. **The pipe gets through.**
   - For every system, `lowest.height` is the member's own level in `members`: the same number is
     checked and drawn.
   - A 36 in RCP in a trench box raises the spreaders to clear it.
   - A 36 in RCP under hydraulic shores is flagged (it needs 1.42 m, and a cylinder can't go above
     1.2 m).
4. **Bends and step-downs.**
   - Boxes and bays never overlap round a bend: their ends are set back by
     `( W / 2 ) × tan( θ / 2 )`.
   - The open wedge on the outside is reported and flagged.
   - Stacks change box by box with the depth under each box, and each box stands 0.3 m out of the
     highest ground over it.
5. **The junction is consistent from both sides.**
   - The trench's run stops where the manhole's plan says its face is.
   - The manhole's opening is where the trench's plan says it comes in.
   - The cut's union is counted once with both shored (the terrain's own volumes, as Task 10 of the
     trenches plan tested).
6. **Real members, honest limits.**
   - Every limit flag names its source, or says "tool default".
   - No system is drawn doing what it can't: a hydraulic shore wider than 3.66 m is still drawn
     (as the excavation's is) but flagged as a stop, with no number in the readout pretending
     otherwise.

---

### Task 0: Baseline

- [ ] `ln -s /home/user/Neptune-digital-twin/node_modules node_modules` (if missing; untracked).
- [ ] Run `npm run test:trench`, `test:manhole`, `test:excavation` and `test:shoring` (Node).
- [ ] Then, one at a time, ports in 7500-7599: `test:trench-ui`, `test:shoring-ui`,
  `test:excavation-ui`, `test:build-mcp`.
- [ ] Note any that fail before the change, so they aren't blamed on it. No commit.

### Task 1: shoring-sizes.js, and the exports it needs (no behaviour change)

**Files:**
- Create `src/shoring-sizes.js`, pure, importing only `box-run.js` and `excavation-design.js`.
- Modify `src/shoring.js`:
  - `export { cylinderRows } from './shoring-sizes.js'`, deleting its own copy;
  - import `KG` from there instead of declaring it;
  - leave its own `SHORE_SPACING`, `MAX_SHORE_SPAN` and `MAX_SHORE_DEPTH` alone, so the excavation
    draws as before.
- Modify `src/excavation-design.js`: export (nothing renamed, no number changed) `SYSTEMS` (already
  exported), `pileLength`, `TOE_BRACED`, `MIN_TOE`, `SLIDE_RAIL_BAY`, `SLIDE_RAIL_MIN`,
  `RAIL_CORNER`, `RAIL_ADJUSTABLE`, `RAIL_LINE`, `CORNER_TOLERANCE`, `SHARPEST_CORNER` and
  `CORNER_WIDTH`.
- `package.json`: `"test:trench-shoring": "node --test scripts/test-trench-shoring.mjs"`.
- Create `scripts/test-trench-shoring.mjs`, with its header comment in the style of
  `test-trench.mjs`'s.

**Interfaces (Produces), `shoring-sizes.js`:**
- **Pipe room and spreaders:** `PIPE_ROOM = 0.15`; `SPREADER_AT = 1.2`; `HIGH_SPREADER = 2.0`;
  `SPREADER_RADIUS = 0.084` (a 6 in pipe, as `shoring-models.js` `SPREADER`).
- **Hydraulic shores:**
  - `HYDRAULIC = { rail: 0.06, railWide: 0.09, span2: 2.44, span3: 3.66, maxDepth: 20 * FT, lowestMax: 1.2, cylinder: 0.045 }`.
    The cylinder figure is the body radius `hydraulicCylinder` draws.
  - `shoreSpacing( soil, depth )` → m along the trench, or `null` for soil C or wet (not
    tabulated).
- **Sheeting:** `SHEETING = { none: 0, plywood: 0.0286, finform: 0.019 }`;
  `SHEET_SIZE = [ 1.22, 2.44 ]`; `SHEETINGS` (dropdown).
- **Slide rail:**
  `SLIDE_RAIL = { post: 0.25, postWide: 0.3, panel: 0.12, panelIn: 0.14, bay: 4, minBay: 2, strutSpan: 6, strutRadius: 0.11, topStrut: 0.9, maxDepth: 7.5, deepStruts: 4 }`.
- **Sheet piles:** `WALER_ROOM = 0.1` (room between the walers to lower the pipe);
  `STRUT_RADIUS = 0.162` (324 mm pipe).
- **Manhole box:** `MANHOLE_BOX = { step: 2 * FT, least: 6 * FT, most: 16 * FT, cutWide: 1.5, cutHigh: 1.2 }`.
- **Hydraulic manhole brace:** `BRACE = { waler: 0.1, most: 3.66, offset: 0.15 }`.
- **Pipe laying lengths:** `PIPE_LENGTHS = { pvc: 14 * FT, hdpe: 20 * FT, rcp: 8 * FT }`.
- **Weights:**
  `KG = { sheet: 65, waler: 100, strut: [ [ 12, 97 ], [ 20, 150 ], [ Infinity, 200 ] ], strand: 5, head: 30, railPanel: 120, railPost: 200, railStrut: 90, boxPanel: 105, shoreRail: 5, cylinder: 12, plywood: 20, finform: 15, braceWaler: 8 }`.
  The first five are `shoring.js`'s own values, moved; the rest are its inline figures given
  names, plus the sheeting's per sheet and the brace's walers per metre (tool default).
- **Wall room:**
  - `wallRoom( method, sheeting )` → m each side, as the table in Decisions has it:
    - `box`: `PANEL`;
    - `hydraulic`: `HYDRAULIC.rail + SHEETING[ sheeting ]`;
    - `slide-rail`: `SLIDE_RAIL.post`;
    - `sheet-piles`: `SYSTEMS[ 'sheet-piles' ].inner`;
    - otherwise 0.
  - `pipeNeed( { bedding, height } )` → `bedding + height + PIPE_ROOM`.
- **Cylinders:** `cylinderRows( depth )`, moved byte for byte.

- [ ] **Step 1: Failing tests** in `scripts/test-trench-shoring.mjs`:
  - `test( 'sizes: cylinderRows is the excavation\'s, and shoring.js still exports it' )`:
    - 1.65 m → one row;
    - 2.4 m → two rows;
    - 3 m → three rows;
    - and the same numbers from `src/shoring.js`'s export, imported through a dynamic import that's
      skipped in Node if three can't load (check how `test-shoring.mjs` imports `shoring.js`, and do
      the same).
  - `test( 'sizes: shore spacing by soil and depth, none tabulated in C' )`:
    - A at 4 m → 2.44, at 5.5 m → 2.13;
    - B at 2 m → 2.44, at 4 m → 1.98, at 5 m → 1.68;
    - C → null, wet → null.
  - `test( 'sizes: wall room for each system' )`:
    - box 0.12;
    - hydraulic 0.06, with plywood 0.0886, with FinForm 0.079;
    - slide rail 0.25;
    - sheet piles 0.19;
    - slope 0.
- [ ] **Step 2:** `npm run test:trench-shoring` → FAIL.
- [ ] **Step 3:** Implement. Every constant gets its source comment.
- [ ] **Step 4:** `test:trench-shoring`, `test:excavation` and `test:shoring` → PASS. Then
  `test:shoring-ui` (one suite, ports in 7500-7599) → PASS unchanged.
- [ ] **Step 5:** Commit "Build: shoring sizes in one pure module, for trenches and manholes".

### Task 2: trench-design.js: the new methods, sheeting, and the width with the wall

**Files:** `src/trench-design.js`, `scripts/test-trench-shoring.mjs`.

**Interfaces:**
- `TRENCH_METHODS`, extended as in Data shapes. Add `SHORED = [ 'box', 'hydraulic', 'slide-rail', 'sheet-piles' ]`
  and `isShored( params )`.
- `DEFAULTS.sheeting = 'none'`. `normaliseTrench` adds
  `sheeting: Object.hasOwn( SHEETING, p.sheeting ) ? p.sheeting : 'none'`. Place it after `method`
  in the returned object, so `saveTrench`'s key order for old trenches is unchanged: their
  `sheeting` is dropped.
- `trenchWidth( params )`:
  - auto width = `OD + 2 × clearance + 2 × wallRoom( method, sheeting )`, rounded up to 5 cm;
  - for `sheet-piles`, the larger of that and
    `OD + WALER_ROOM + 2 × ( SYSTEMS[ 'sheet-piles' ].inner + WALER_DEPTH )`;
  - the box's figure is unchanged (`wallRoom( 'box' ) === PANEL`);
  - a width set by hand stays as set.
- `trenchGeometry`:
  - `geom.shored = isShored( params )`;
  - `geom.boxed` stays `method === 'box'`;
  - vertical sides for any shored method (the `sides` override keys off `geom.shored`).
- `trenchFlags`:
  - the "vertical and no trench box" stop is now `! geom.shored`;
  - `too-narrow` measures between the system's walls (`width − 2 × wallRoom`), saying "between the
    rails", "between the posts" or "between the sheets";
  - the box-only flags stay box-only;
  - everything else about the shoring comes from `trench-shoring.js`'s flags (Task 4), which the
    editor and the MCP server add to these.

- [ ] **Step 1: Failing tests:**
  - `test( 'old trenches save byte for byte' )`: a fixture of eight saved params, with these keys:
    - points only;
    - `slopeBy: 'soil'`;
    - `method: 'box'` with RCP 36;
    - `method: 'bench'`;
    - `invertBy: 'level'` with levels;
    - linked ends with drops;
    - a duct bank;
    - custom OD and width.

    `JSON.stringify( saveTrench( normaliseTrench( saved ) ) ) === JSON.stringify( saved )` for
    each.
  - `test( 'the new methods save only what they change' )`:
    - `{ points, method: 'hydraulic' }` round-trips;
    - `{ points, method: 'hydraulic', sheeting: 'plywood' }` round-trips;
    - `sheeting: 'junk'` normalises to `'none'`;
    - switching to `box` keeps `sheeting` in params, and it's saved only while it isn't `'none'`.
  - `test( 'width follows the wall' )`, 8 in PVC (OD 0.2134), clearance 0.3:
    - slope 0.85;
    - box 1.10 (as now: 0.2134 + 0.6 + 0.24 = 1.0534, rounded up to 5 cm);
    - hydraulic 0.95;
    - hydraulic with plywood 1.00;
    - slide rail 1.35;
    - sheet piles: max( 0.2134 + 0.6 + 0.38, 0.2134 + 0.1 + 1.1 ) = 1.4134 → 1.45.
  - `test( 'shored trenches are dug vertical and not flagged for it' )`:
    - every shored method at 3 m has `profileAt( 3 ).profile === 'vertical'`;
    - none has the `vertical` stop;
    - slope 0 still has it.
- [ ] **Step 2:** `npm run test:trench-shoring` → FAIL. **Step 3:** Implement.
- [ ] **Step 4:** `test:trench-shoring` and `test:trench` → PASS. Nothing in `test:trench` changes:
  the box's width and flags are as before.
- [ ] **Step 5:** Commit "Build: trenches: hydraulic shores, slide rail and sheet piles as methods, the width with each system's wall".

### Task 3: Boxes box by box: step-downs, bends and linked ends

**Files:** `src/trench-design.js`, `scripts/test-trench.mjs` (one test changed on purpose),
`scripts/test-trench-shoring.mjs`.

**Interfaces:**
- `bendsOf( path, width )` → `[ { point (1-based index of the bend's point), s, deflection (deg, 0
  straight), setback, open, overlap } ]` for each inner point.
  - `setback = ( width / 2 ) × tan( deflection / 2 )`: how far each leg's shoring stops short of the
    bend point so the inside corners don't clash.
  - `open = 2 × setback`: the outside wall left bare between them.
  - `overlap`: what the inside walls would overlap if the runs went to the point (also
    `2 × setback`).
  - Deflection of 5° or less (`RAIL_LINE`): setback 0. The runs carry on; a box's ends can stagger
    that much.
- `trenchBoxes( geom, trim = { start: 0, end: 0 } )`:
  - **Per leg, as before** (`leg`, `index`, `lengths`, `stack`, `across`, `run`, `open`, `depth`),
    laid in the leg's length less its setbacks at bends and `trim` at a linked end.
  - **Anchored.** With a linked end on that leg, the run is laid from the linked end; otherwise it's
    centred as before.
  - **`boxes: [ { s0, s1, ft, stack, depth, floor } ]` added.** Each box's own stack is
    `boxStack( depth )`. Its depth is the highest ground over `[ s0, s1 ]` less the floor at its
    middle (where it stands).
  - **`stack`** stays the leg's deepest, for the readout's old wording.
  - **Spreaders.** The lower spreaders' height is
    `max( SPREADER_AT, pipeNeed + SPREADER_RADIUS )` up to `HIGH_SPREADER`; it's returned as
    `spreaderAt`.
- `trenchFlags` (box), added:
  - `box-bend-<k>`, warn when the bend is deeper than 1.2 m and open by more than 0.3 m:
    > Bend at point k (θ°): the boxes stop X m short each side, leaving X m of the outside wall bare:
    > a short box across the corner, end plates, or slope the corner back.

    Source: [P20] 20.81(2).
  - `box-step`, a note when the stack changes along a leg:
    > Leg 2 steps down from 8 + 4 ft to 2 × 8 ft at 0+034.

    Source: tool default.
  - `box-spreaders`, a note when they're raised:
    > Spreaders 1.45 m up, to clear the 36 in RCP: a high-clearance box.

    Source: makers' data.
  - `box-spreaders`, a stop when even 2.0 m isn't enough:
    > No box's spreaders clear a 2.6 m pipe: slide rail, or sheet piles with the struts above it.

  - `pipe-length`, a note when the pipe's laying length is longer than the clear space between a
    box's spreader pairs (`length − 2 × inset`):
    > 4.27 m PVC lengths are longer than the 3.7 m between the spreaders of a 16 ft box: lower them
    > at an angle, or use 24 ft boxes.

    Source: tool default.
- **Drawing.** `trenches.js` draws from `boxes` (each its own stack) instead of the leg's stack.
  `shoring-models.js` `trenchBox( parts, { …, spreaderAt = 1.2 } )`: the default draws exactly
  as now.

- [ ] **Step 1: Failing tests:**
  - `test( 'bends: setbacks from the width and the deflection' )`:
    - an L (90°) 1.05 m wide → setback 0.525, open 1.05;
    - a 30° bend → 0.525 × tan 15° = 0.1407;
    - 4° → 0.
  - `test( 'boxes: no overlap round a bend' )`: on an L with legs 30 and 40 m (box, 2.5 m deep),
    leg 1's last box ends at most at `s = 30 − setback`, and leg 2's first starts at
    `30 + setback` or later.
  - `test( 'boxes: step-downs where the ground rises' )`:
    - a 40 m level-invert trench, ground flat for 20 m then rising 2 m by 40 m;
    - the first box's stack is `boxStack( D( 0..7.3 ) )`, and the last's is the deeper one;
    - every box's top (floor + stack) is ≥ 0.3 m above the highest ground over it.
  - `test( 'boxes: anchored at a linked end' )`: with `trim.start = 2.2` on a straight 20 m leg,
    the first box starts at s = 2.2 exactly, and the odd length is at the far end.
  - `test( 'boxes: spreaders raised for a big pipe, flagged past 2 m' )`:
    - 36 in RCP (OD 1.118, bedding 0.15) → `spreaderAt` ≥ 0.15 + 1.118 + 0.15 + 0.084 = 1.502;
    - a 2.6 m custom pipe → the `box-spreaders` stop.
  - In `scripts/test-trench.mjs`, change only `'trench boxes: boxRun per leg…'`: on the L, expect
    `boxRun( 30 − setback )` and `boxRun( 30 − setback )`. The comment says why: boxes now stop
    clear at a bend.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement.
- [ ] **Step 4:** `test:trench`, `test:trench-shoring` and `test:shoring` (Node: `trenchBox`'s
  default is unchanged) → PASS. Then `test:trench-ui`. Update the one assertion that counts boxes
  on the L (`'the pipe lies on its invert, the bedding under it, the boxes along each leg'`) to the
  box-by-box count. Then `test:shoring-ui` → PASS unchanged.
- [ ] **Step 5:** Commit "Build: trench boxes box by box: step-downs, set back at bends, spreaders
  over the pipe (boxes round a bend no longer clash)".

### Task 4: trench-shoring.js: hydraulic shores, slide rail and sheet piles along the run

**Files:** create `src/trench-shoring.js`; `scripts/test-trench-shoring.mjs`.

**Interfaces:** `trenchShoring( geom, params, links = {} )`, as in Data shapes.
- `links`: `{ start: { face, label, system }, end: … }`.
  - `face` is how far in from that end of the path the manhole shoring's outside face is
    (`pitReach`, Task 7). Until Task 7 it's given by the tests.
- Each planner returns `legs`, `members`, `quantities`, `lowest`, `summary` and `flags`.
  - **Common to all:**
    - `bends` (from `bendsOf`);
    - `ends` (open, closed, or `manhole` with the gap left);
    - the makers'-data note, or the engineer's;
    - `[P20] 20.78` over 6 m;
    - a spoil note: spoil beside a shored trench is a surcharge the shoring must be chosen for
      ([P20] 20.86).

**Box (`box`).** `trenchBoxes` wrapped in this shape: the members are the boxes, and `lowest`
comes from `spreaderAt`. Its flags are Task 3's.

**Hydraulic (`hydraulic`):**
- **Shores.**
  - Along each leg, every `shoreSpacing( soil, D )` or less. For soil C or wet, use 2.44 m for the
    drawing, and flag it.
  - The first and last are 0.6 m in from the leg's ends, setbacks or trims.
  - Each shore has two rails, from 0.3 m off the floor to 0.3 m out of the ground (as
    `shoring.js` has them), and `cylinderRows( D at that shore )`.
  - If the pipe needs the lowest row higher, it's raised to `min( pipeNeed + cylinder, lowestMax )`.
- **Sheeting.** With plywood or FinForm, sheets 1.22 m wide behind the rails, both walls, the whole
  run's length, from the floor to the rim. The count is the area over `1.22 × 2.44`, rounded up.
- **`quantities`:**
  `{ shores, cylinders: { '2 in': n, '3 in': n }, rails: { count, metres }, sheets, wall, kg }`.
  - 2 in cylinders where the span between the rails is 2.44 m or less, else 3 in.
- **Flags:**
  - `shore-wide`: over 2.44 m, a note that 3 in cylinders are needed ([OSHA-D]); over 3.66 m, a
    stop that it's wider than hydraulic shores are made for ([OSHA-D]).
  - `shore-deep`: over 6.1 m, a stop that it's past the tables ([OSHA-D]).
  - `shore-soil`: soil C or wet, a warn (as the excavation's `hydraulic-soil`), naming hydraulic
    waler systems with sheeting, a box or slide rail.
  - `shore-sheeting`: soil B with no sheeting, a note that the faces between the shores can ravel:
    plywood or FinForm behind the rails ([OSHA-D], tool default).
  - `pipe-clear`: a stop if the pipe can't pass even with the lowest row at 1.2 m:
    > the 36 in RCP needs 1.42 m under the lowest cylinder, and hydraulic shores put it no more
    > than 1.2 m above the floor: a trench box or slide rail.
  - `bend-open-<k>`: a warn for any bend over 5° deeper than 1.2 m: the outside of the bend between
    the last shores is bare.
  - `ends-open`: as the box's.

**Slide rail (`slide-rail`):**
- **Bays.** Per leg, `ceil( length / 4 )` bays, each at least 2 m.
  - A leg shorter than 2 m: no bays, flagged as the shaped pit's `edge-too-short-rail` is.
  - Each bay's panel stack is `boxStack` of the deepest under it, which gives the step-downs: the
    posts are as tall as the deeper bay beside them, plus 0.6 m.
- **Posts** at each bay boundary, both walls, in facing pairs.
- **At a bend:**
  - 5° or less: a line post;
  - 5° to 85° of deflection: an adjustable corner post on the outside wall, and the inside wall's
    panels stopped against each other (a post each side of the point, set back by `setback`);
  - sharper: `rail-bend-<k>` warn, with no post drawn there (as the shaped pit's `corner-too-sharp`).
- **Struts** (roller carriages) between each facing pair, one `topStrut` under the rim. Deeper
  than 4 m, a second set at `pipeNeed + strutRadius` above the floor, if that's below the top one;
  else a stop, as for hydraulic. `lowest` is the lower one.
- **Ends.** An end not linked is closed: a corner post each side and an end panel across.
- **`quantities`:**
  `{ bays, posts: { line, corner, end }, panels: { '2.4 m': n, '1.2 m': n }, endPanels, struts, wall, kg }`.
- **Flags:**
  - `rail-deep` (over 7.5 m);
  - `rail-wide`: between the posts over 6 m, the roller struts don't span it (makers' data);
  - `rail-bend-<k>`;
  - `rail-step`: a note listing the step-downs.

**Sheet piles (`sheet-piles`):**
- **Walls.**
  - Both walls along the path, sheets 0.6 m wide, centred on the cut's edges.
  - Their length is `pileLength( 1, D, max( MIN_TOE, TOE_BRACED × D ) )`, from the deepest D on
    each leg. The count is the length along each wall over 0.6.
  - Bends use corner piles: standard within 5° of 90°, fabricated otherwise; under 5° of deflection
    the interlocks take it; sharper than 45° inside, the `sheets-bend-<k>` warn.
- **Ends** not linked: closed with sheets across.
- **Levels.** `suggestedLevels( D )` at the deepest, at least one. If the lowest level is less than
  `pipeNeed + WALER_DEPTH` above the floor, the levels are spread again with the last at that
  height. If that leaves a span over `LEVEL_SPACING` to the floor, a note: span X m under the last
  level, over 3 m: the engineer's call.
- **Struts.** W360 walers both walls at each level. 324 mm struts across every `STRUT_SPACING` or
  less, the first and last 1 m in. At bends, the walers are mitred with a strut on the bisector.
- **`quantities`:**
  `{ sheets, cornerPiles: { standard, fabricated }, sheetLength, walers (m), struts, levels, wall, kg }`.
- **Flags:**
  - the engineer's note ([P20] 20.78);
  - `pipe-length`: the pipe's laying length against the clear space between struts
    (`spacing − 2 × STRUT_RADIUS`);
  - `sheets-bend-<k>`;
  - watertight interlocks noted, as `SYSTEMS[ 'sheet-piles' ].watertight` says: much of the water
    held, but interlocks leak.

**`members`** (all in the trench frame: `u`, `v`, levels absolute; drawn by Task 5):

| type | fields |
| --- | --- |
| `box` | at, yaw, length, height, width, y0, spreaderAt |
| `shore` | at, yaw, across, y0, y1, rows: [ y ] |
| `sheeting` | a, b (wall line), side, y0, y1, thick |
| `post` | at, yaw, y0, y1, kind: 'line' / 'corner' / 'end' |
| `panel` | a, b, side, y0, y1 (one per panel in the stack) |
| `strut` | a, b, y, radius |
| `waler` | a, b, side, y |
| `sheets` | line: [ [ u, v ] ], y0, y1 (one corrugated polyline a wall) |
| `corner-pile` | at, y0, y1 |

- [ ] **Step 1: Failing tests:**
  - `test( 'hydraulic: shores at the spacing for the soil, cylinders by depth' )`:
    - 30 m straight, soil B, 3 m deep → spacing 2.44: shores at 0.6 … 29.4, `ceil( 28.8 / 2.44 ) + 1 = 13`, evenly 2.40 m apart;
    - rows `cylinderRows( 3 )`, so 3 each and 39 cylinders, all 2 in (0.95 m wide);
    - soil B at 4 m → 1.98 m apart.
  - `test( 'hydraulic: the limits flagged' )`:
    - `width: 3` → the 3 in note;
    - `width: 4` → the `shore-wide` stop;
    - 6.5 m deep → `shore-deep`;
    - soil C → `shore-soil`;
    - soil B without sheeting → `shore-sheeting`, and with plywood not;
    - 36 in RCP → `pipe-clear` stop, and 8 in PVC none.
  - `test( 'hydraulic: sheeting counted in 1.22 × 2.44 sheets' )`: 30 m × 3 m deep, both walls,
    plywood → `ceil( 2 × 30 × 3 / 2.9768 ) = 61`.
  - `test( 'slide rail: bays, posts, step-downs and the struts over the pipe' )`:
    - 20 m straight, 3 m deep → 5 bays of 4 m, 8 line posts (4 a wall), 4 corner posts (both ends
      closed), 2 end panel stacks, 4 roller struts (one per facing pair of line posts, one row at
      3 m);
    - panels `boxStack( 3 )` each bay, so 10 × 2.4 m and 10 × 1.2 m over both walls;
    - on rising ground the later bays are deeper stacks;
    - 5 m deep: two struts per pair, the lower at `pipeNeed + 0.11`.
  - `test( 'slide rail: corner posts at a 60° bend, flagged at 100°' )`.
  - `test( 'sheet piles: levels clear the pipe, struts every 4.5 m' )`:
    - 6 m deep, 24 in PVC → levels `suggestedLevels( 6 )` = [ 1.5, 3.75 ];
    - the pipe needs 0.15 + 0.63 + 0.15 = 0.93, plus WALER_DEPTH 0.36 = 1.29 under the last level;
      3.75 ≤ 6 − 1.29, so they're unchanged;
    - for a 2 m custom pipe (needs 2.66), re-spread from 1.5 with the last at 6 − 2.66 = 3.34;
    - struts `ceil( ( L − 2 ) / 4.5 ) + 1` per level;
    - sheet length `pileLength( 1, 6, 3 ) = 10`.
  - `test( 'sheet piles: corner piles standard at 90°, fabricated at 60°' )`.
  - `test( 'members carry the levels the checks use' )`: for every system, `lowest.height` equals
    the lowest member's `y − floor` (cylinder row, spreader or strut).
  - `test( 'a linked end: shoring stops at the face, the gap reported' )`:
    - `links.start.face = 2.2` → the first box, bay or shore starts at 2.2 (the shore at 2.2 + 0.6
      clamped to 2.8 m from the end, flagged when that's past 0.6 m from the face);
    - `ends.start.gap` is 0 for box (anchored);
    - for sheet piles, `ends.start.kind === 'manhole'` and no closing sheets.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement.
- [ ] **Step 4:** `test:trench-shoring` → PASS.
- [ ] **Step 5:** Commit "Build: trenches: hydraulic shores, slide rail and sheet piles planned leg by leg".

### Task 5: Drawing a trench's shoring

**Files:**
- `src/shoring-models.js`: add, at the sizes `shoring.js` draws them:
  - `slideRailPost( parts, { x, z, y0, height, yaw } )`: 0.3 × 0.25 m, `PAINT.railPost`.
  - `slideRailPanel( parts, { a, b, side, y0, height } )`: 0.12 m thick, with the 0.04 × 0.08 lip
    on top, `PAINT.railPanel`.
  - `rollerStrut( parts, a, b )`: a rod of radius 0.11, `PAINT.railPost`.
  - `hydraulicShore( parts, { x, z, yaw, across, y0, y1, rows } )`: rails 0.06 × 0.09,
    `PAINT.aluminium`, with a `hydraulicCylinder` per row.
  - `sheetingPanel( parts, { a, b, side, y0, y1, thick } )`: `PAINT.timber`.
  - `walerRun( parts, a, b, inward, y )`: the W360 three plates as `planSheetPiles` builds them.
  - `strutPipe( parts, a, b, y, radius )`: `PAINT.strut`.
  - `trenchBox` takes `spreaderAt`, from Task 3.
  - Don't change `shoring.js`'s inline drawing (Task 12 may switch it later, separately).
- Create `src/shoring-runs.js` (three.js). `buildTrenchShoring( parts, plan, frame )` draws each
  `members` entry with those builders. `frame( u, v, y )` maps to the trench group's local frame
  (`x = u`, `z = −v`, `y` relative to `state.up`, as `buildFitted`'s `y()` does).
- `src/trenches.js`: `buildFitted` calls `buildTrenchShoring` for any shored method, replacing the
  box loop. The design is `trenchShoring( geom, params, links )`, cached on the design like
  `geom`.
  - **Mesh names:** `'trench box'`, `'hydraulic shores'`, `'sheeting'`, `'slide rail'`,
    `'sheet piles'`, `'walers'` and `'struts'`, from a paint → name map, as now.
  - **`group.userData.shoring`:** `{ system, boxes, shores, posts, panels, sheets, struts }`.
    `boxes` keeps today's meaning: box and stacker units.
  - **Sheet walls.** `sheetWall` for each `sheets` line, `PAINT.sheet`, from the toe to 1 m out.

- [ ] **Step 1: Failing UI tests** in `scripts/test-trench-ui.mjs` (one suite, ports in 7500-7599):
  - `test( 'each system is drawn along the trench, counted as planned' )`: place a 30 m trench with
    each of `hydraulic`, `slide-rail` and `sheet-piles` at 3 m. For each:
    - the meshes named for the system exist;
    - `userData.shoring` equals the counts from `window.tr.shoring.trenchShoring(…)` (add
      `shoring: await import( '/src/trench-shoring.js' )` to `window.tr`);
    - the bounding box of the shoring meshes is within the trench's width + 0.05 across, and stands
      at least 0.3 m above the ground (except the sheets, which stand 1 m out).
  - `test( 'round a bend: corner posts, mitred walers, no boxes overlapping' )`: an L in each system;
    the boxes' world bounding boxes don't intersect.
  - With `TEST_SCREENSHOTS`, save
    `trench-hydraulic.png`, `trench-slide-rail.png`, `trench-sheet-piles.png` and
    `trench-box-bend.png`, looking along the trench.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement.
- [ ] **Step 4:** `test:trench-ui` → PASS. Look at the pictures: the members sit on the walls, the
  cylinders span between the rails, and the posts stand proud. Then `test:shoring-ui` → PASS
  unchanged.
- [ ] **Step 5:** Commit "Build: trenches: hydraulic shores, slide rail and sheet piles drawn along the run".

### Task 6: The trench's P panel: choosing a system, quantities, flags

**Files:** `src/trenches.js`, `scripts/test-trench-ui.mjs`.

- **Fields** (section *Sides & support*):
  - `method` (the longer `TRENCH_METHODS`);
  - `soil`, as now, kept for shored methods since the limits read it;
  - `sheeting` (`SHEETINGS`), `when: params => params.method === 'hydraulic'`;
  - `slopeBy`, `slope` and the bench fields stay `when` slope or bench.
- **Readouts** (section *Quantities*):
  - `'trench boxes'` stays, for `box` (now with the step-downs: "Leg 1, 30.0 m: 3 × 8 × 24 ft +
    2 stackers; boxes 3-4 step down to 2 × 8 ft");
  - a new `'shoring'` note row for the other systems: the plan's `summary`, then its quantities:
    - **hydraulic** (30 m, soil B, 3 m deep, plywood): "13 shores 2.40 m apart, 39 × 2 in
      cylinders on 26 rails (3.0 m), 61 plywood sheets; about 0.9 t of aluminium" (13 × ( 2 × 3.0
      × 5 + 3 × 12 ) kg);
    - **slide rail** (20 m, 3 m deep): "5 bays: 8 line posts, 4 corner posts, 10 panels 2.4 m +
      10 × 1.2 m, 2 end panel stacks, 4 roller struts; about N t of steel" (N from `KG`);
    - **sheet piles** (30 m straight, 6 m deep, 1.45 m wide): "106 sheets 10.0 m long (50 a wall,
      3 across each end), 2 levels: 120 m of W360 waler, 16 struts; about N t of steel";
  - `'clear under the lowest strut'`: "1.20 m over the floor; the pipe needs 0.51 m";
  - `'checks'` now joins `trenchFlags` with `trenchShoring(…).flags`.
- **Planning aid.** The note gains: "The shoring is laid out from typical sizes and tables; real
  shoring is used to its maker's tabulated data, or a professional engineer's design for sheet piles
  (WorkSafeBC 20.81(1)(f), 20.78)."

- [ ] **Step 1: Failing UI tests:**
  - choose each system from the P panel's `sides` dropdown: the trench is redug wider (the width
    readout changes to Task 2's figure);
  - the `shoring` row matches `/^13 shores/` for the hydraulic case above;
  - the `sheeting` field appears only for hydraulic;
  - save, reload: params are as saved, `sheeting` saved only when set;
  - an old layout with a `box` trench loads with the same params and the same `trench boxes` text
    prefix.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement. **Step 4:** `test:trench-ui` → PASS.
- [ ] **Step 5:** Commit "Build: trenches: choose hydraulic shores, slide rail or sheet piles; their quantities and checks".

### Task 7: manhole-design.js: shored pit methods, the pit sized for the wall, pitReach

**Files:** `src/manhole-design.js`, `scripts/test-manhole.mjs`, `scripts/test-trench-shoring.mjs`.

**Interfaces:**
- `PIT_METHODS`, extended. Add `PIT_SHORED = [ 'box', 'slide-rail', 'sheet-piles', 'hydraulic' ]`,
  `RAIL_POSTS`, and `isShoredPit( params )`.
- `defaultsFor` gains `railPosts: 'auto'` and `sheeting: 'plywood'`. `normaliseManhole` reads them,
  and `method` from `PIT_METHODS`' values (else `'slope'`).
- `pitWall( params )` → m each side:
  - `box`: `PANEL`;
  - `slide-rail`: `SLIDE_RAIL.post`;
  - `sheet-piles`: `SYSTEMS[ 'sheet-piles' ].inner + WALER_DEPTH`;
  - `hydraulic`: `BRACE.waler + SHEETING[ sheeting ]`;
  - else 0.
- `boxInside( params )` → `[ w, l ]`: for `box`, each of outside + 2 × clearance rounded up to
  `MANHOLE_BOX.step` from `least`; else outside + 2 × clearance.
- `manholePit( params, ground )`:
  - **Sloped or stepped:** unchanged, the same object byte for byte.
  - **Shored:**
    - `width`, `length` = `boxInside` + 2 × `pitWall`, rounded to the mm;
    - `method: 'slope'`, `slopeBy: 'custom'`, `slope: 0` (dug vertical: the terrain digs the
      shored pit straight down, and the excavation's own shoring never draws in it);
    - `depth` as now.
- `pitReach( params, heading, dir )`: as `structureReach`, but to the pit outline's half sizes (a
  round structure's pit is square).
- `manholeFlags`: the `vertical` stop only when the pit isn't shored.

- [ ] **Step 1: Failing tests:**
  - `test( 'old manholes save byte for byte' )`: fixture of saved params, one per type, plus:
    - `method: 'bench'`;
    - `rimBy: 'level'`;
    - custom clearance;
    - custom sump.

    Each round-trips to identical JSON.
  - `test( 'shored pits are sized for the wall' )`. A 1200 mm manhole (outside 1.473), clearance 0.6:
    - box: inside 2.673 rounded up to 10 ft (6, 8, 10 ft) = 3.048, pit 3.288;
    - slide rail: 2.673 + 0.5 = 3.173;
    - sheet piles: 2.673 + 1.1 = 3.773;
    - hydraulic with plywood: 2.673 + 2 × 0.1286 = 2.930.
  - `test( 'a shored pit is dug vertical and not flagged for it' )`.
  - `test( 'pitReach: round and at an angle, to the pit\'s outline' )`.
- [ ] **Step 2:** `test:manhole`, `test:trench-shoring` → FAIL. **Step 3:** Implement.
- [ ] **Step 4:** PASS. `test:trench-ui` → PASS: an existing manhole's pit is unchanged.
- [ ] **Step 5:** Commit "Build: manholes: the pit shored with a box, slide rail, sheet piles or a hydraulic brace, sized for its wall".

### Task 8: manhole-shoring.js: the four systems round the pit

**Files:** create `src/manhole-shoring.js`; `scripts/test-trench-shoring.mjs`.

**Interfaces:** `manholeShoring( params, { levels, groundHigh = levels.ground, connections = [] } )`,
as in Data shapes.
- **Depth and stack.** `depth = max( levels.rim, groundHigh ) − levels.pitFloor`, and
  `stack = boxStack( depth )`: the rim and invert drive the stack.
- **Manhole box:**
  - four panels of the box's inside size plus the panel, each stacked `stack`;
  - corner posts 0.15 m square (`PAINT.boxTrim`) pinned through the stack;
  - no spreaders;
  - **`quantities`:** `{ panels: { '2.4 m': n, '1.2 m': n }, size: '10 × 10 ft', cutOuts, kg }`.
    The weight is `KG.boxPanel` per m² plus 50 kg per corner per stack, tool default.
  - **Flags:**
    - `mbox-big`: inside over 16 ft: bigger than common manhole boxes: slide rail or sheet piles;
    - the makers'-data note.
- **Slide rail:**
  - `railPosts` auto → `'corner'` when both sides are 4 m or less, else `'linear'`.
  - **Corner:** 4 corner posts, one panel stack per side.
  - **Linear:** posts along the long sides every 4 m or less (as the bays rule), end posts at the
    corners with end panels across the short sides, and roller struts between the facing posts
    (none across the short way).
  - `quantities`, as the trench's slide rail.
  - **Flags:**
    - `rail-corner-long`: forced corner with a side over 4 m;
    - `rail-deep`.
- **Sheet piles:**
  - sheets round the outline on four standard corner piles;
  - frames at `suggestedLevels( depth )`, at least one: four W360 walers mitred at the corners;
  - with the pit 6 m or more across, corner braces at each frame (legs as a pit's: a quarter of the
    shorter side, at most 3.5 m);
  - sheet length `pileLength( 1, depth, max( MIN_TOE, TOE_BRACED × depth ) )`;
  - **`quantities`:** `{ sheets, cornerPiles: 4, frames, walers (m), braces, kg }`;
  - the engineer's note.
- **Hydraulic brace:**
  - frames at `cylinderRows( depth )`;
  - each frame is four aluminium walers (0.1 m deep) with a cylinder across each way, through the
    middle, the second way 0.15 m lower (`BRACE.offset`);
  - sheeting on all four walls unless `'none'`;
  - **`quantities`:** `{ frames, cylinders, walers (m), sheets, kg }`;
  - **Flags:**
    - `brace-big`: a side over 3.66 m, a stop: bigger than a brace spans;
    - `shore-deep`;
    - `shore-soil`;
    - `brace-sheeting`: none, a warn: four walls of bare soil between the frames.
- **Openings,** one per connection. Find the side the trench's `dir` leaves through. Then:
  - `t0`, `t1` along that side: the trench's cut width / cos(skew), centred where its centreline
    crosses;
  - `bottom` is the pit's floor; `top` is the trench's floor, for an opening into a slide rail pit,
    or `floor + bedding + height + 0.15` for a cut-out;
  - `kind` by the Decisions' junction table (`cut-out` for a box, sheets or brace; `opening` for
    slide rail);
  - `toePanel = trench floor − pit floor` for slide rail openings;
  - linear slide rail into an end side: the end panel is replaced by the opening only where the
    end posts are at least the trench's cut apart; else `junction-narrow`.
  - **Flags:**
    - `cutout-big`: over 1.5 × 1.2 m in a box panel;
    - `toe-panel`: over 1.2 m, a note;
    - `skew-<name>`: over 30°;
    - `brace-opening`.
- **`junctionFace( manholeEntry, trenchEnd )`** → `{ face, system, label }`: the `links` entry
  `trenchShoring` takes (Task 4), from `pitReach` along the trench's end leg. Exported, so both
  editor modules use the same face.

- [ ] **Step 1: Failing tests:**
  - `test( 'manhole box: sized to the structure, stacked from the rim and invert' )`:
    - MH 2.4 m deep → pitFloor = rim − 2.4 − 0 − 0.2 − 0.15 → depth 2.75 → `boxStack( 2.75 )` =
      [ 8, 4 ];
    - on ground 1.0 m higher at one corner (`groundHigh`), the stack is `boxStack( 3.75 )` =
      [ 8, 8 ];
    - 4 sides × 2 panels.
  - `test( 'slide rail pit: corner posts when it fits, linear when it doesn\'t' )`:
    - MH → corner;
    - vault (outside 2.846 × 4.066 + 1.2 + 0.5) → linear;
    - `railPosts: 'corner'` on the vault → `rail-corner-long`.
  - `test( 'sheet piles: a waler frame per level, corner braces only 6 m and over' )`.
  - `test( 'hydraulic brace: frames at the cylinder rows, flagged when too big' )`: vault → `brace-big`.
  - `test( 'openings: where the trench comes in, the pipe through a cut-out' )`:
    - a trench leaving due east from an MH box → side 2, `t0`/`t1` centred, cut-out width and
      height from the pipe;
    - a 36 in RCP → `cutout-big`;
    - the same into slide rail → an `opening` with `toePanel` = trench floor − pit floor.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement. **Step 4:** PASS.
- [ ] **Step 5:** Commit "Build: manholes: boxes, slide rail, sheet piles and hydraulic braces planned round the pit, openings where trenches come in".

### Task 9: The junction: trench shoring meets the manhole's

**Files:** `src/trenches.js`, `src/manholes.js`, `scripts/test-trench-shoring.mjs`,
`scripts/test-trench-ui.mjs`.

- **`trenches.js`.** Where it sets `design.geom.trim` from linked manholes, it also sets
  `design.links` for `trenchShoring`: `junctionFace( manhole, end )` for each linked end whose
  manhole is shored. An unshored manhole gives
  `{ face: structure reach + clearance, system: null }`, so the trench's shoring stops at the pit's
  floor edge. The pit's sloped sides past it are the trench's open end, flagged as now.
- **`manholes.js`.** Builds `connections` from the linked trenches it already finds
  (`connectionsOf`): `dir` from the trench's end leg, `width` = `trenchWidth`, `method`, `od` /
  `height`, `invert` and `floor` from the trench's levels at that end.
- **Gap flags on the trench** (`trenchShoring`'s `ends`):
  - `junction-gap-start` / `-end`, a note up to 0.3 m;
  - over 0.3 m and deeper than 1.2 m, a warn:
    > 0.8 m between the last trench box and MH1's box is bare: a short box, end plates, or sheet it.

    Source: [P20] 20.81(2).
- **Overlap counted once:** nothing changes in the terrain. The P panel's `overlap` note (manholes)
  gains: "the shoring of each is counted with its own: where the trench's box butts up to the
  manhole's, neither counts the other's panels".

- [ ] **Step 1: Failing tests:**
  - Node, `test( 'the face the trench stops at is the face the manhole plans' )`. For each manhole
    system × each trench system, on a straight trench from an MH at the origin:
    - the trench's first bay starts at `face`;
    - `face` = the pit's half width + its wall;
    - the manhole's opening is centred on the trench's centreline.
  - UI, `test( 'a shored trench into a shored manhole: they meet, the cut counted once' )`:
    - set an MH (box) and an MH (slide rail) 30 m apart, with a trench box trench between, linked;
    - the trench's first box's world bounding box touches (within 0.05 m) the MH box's outside face;
    - the slide rail pit's posts stand either side of the trench;
    - the terrain's total cut equals the trench's cut plus each pit's cut less the overlap, as Task
      10 of the trenches plan tested it, to the same tolerance;
    - `TEST_SCREENSHOTS`: `junction-box-box.png`, `junction-box-rail.png`.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement.
- [ ] **Step 4:** `test:trench-shoring`, `test:manhole`, `test:trench` → PASS; `test:trench-ui` → PASS.
- [ ] **Step 5:** Commit "Build: trench shoring meets the manhole's: butted, an opening or a cut-out for the pipe".

### Task 10: Drawing the manhole's shoring, its P panel, and the ground behind it

**Files:**
- `src/shoring-models.js`: `manholeBox( parts, { inside, height, y0, cutOuts } )`.
  - It reuses `trenchPanel` (exported) for each side; a panel with a cut-out is drawn in pieces
    round a rectangular notch with a half-round head.
  - `braceFrame( parts, { inside, y, offset } )`: four `PAINT.aluminium` walers and two
    `hydraulicCylinder`s.
- `src/shoring-runs.js`: `buildManholeShoring( parts, plan )`.
- `src/manholes.js`:
  - **Fields** (section *Pit*):
    - `method` (the longer `PIT_METHODS`);
    - `railPosts`, `when` slide rail;
    - `sheeting`, `when` hydraulic;
    - `clearance`, as now.
  - **Readouts:**
    - a `'shoring'` note row (summary and quantities, as the trench's);
    - `'pit (shored)'`: "3.29 × 3.29 m, 2.75 m deep; box 10 × 10 ft inside, 8 + 4 ft";
    - the checks join `manholeShoring(…).flags`.
  - **Drawing.** The shoring group is added beside the structure, rebuilt when the plan's key
    changes. The plan's key is `JSON.stringify` of the saved params, the levels to the cm and the
    connections. It's shown outside build mode too, as the trench's is.
  - **Mesh names:** `'manhole box'`, `'slide rail'`, `'sheet piles'`, `'walers'`,
    `'hydraulic brace'` and `'sheeting'`.
- `src/shoring.js`: `setUpShoring` returns `{ addGroundSource( fn ), reshape() }`.
  - `fn()` returns pits in `ground.set`'s shape (`{ east, north, heading, rim, sides: [ { line, back, from, to } ] }`);
    `shapeSides` appends them after the excavations' (within the shader's 32-pit limit, the
    excavations first).
  - Nothing else in it changes.
- `src/earthworks.js`: passes `shoreGround` (the returned object) to `setUpManholes`.
- `src/manholes.js`: registers a source giving each shored, visible manhole's pit.
  - Each side has `line` at half the pit's size, and `back` at the system's back face:
    - box 0;
    - slide rail −0.02;
    - sheet piles `SHEET.depth / 2 + 0.02`;
    - hydraulic 0.
  - Every side is shored all along: `from` = −half, `to` = +half.
  - It calls `reshape()` when a manhole changes.

- [ ] **Step 1: Failing UI tests:**
  - `test( 'a manhole\'s pit shored four ways' )`: for each system, set an MH, choose it in P, and
    check:
    - the pit is redug at the Task 7 size (the cut readout changes);
    - the meshes named for the system exist;
    - the shoring's bounding box matches the plan's outline (± 0.05) and stands 0.3 m out of the
      ground;
    - the ground's face at the foot of a wall is at the shoring's back. Sample the terrain shader's
      displaced height as `test-shoring-ui.mjs` does for a shored pit.
  - `test( 'old manholes look as they did' )`: a sloped MH from an old layout: no shoring group, and
    pit params identical.
  - `TEST_SCREENSHOTS`: `manhole-box.png`, `manhole-slide-rail.png`, `manhole-sheet-piles.png` and
    `manhole-brace.png`, from above at 45°.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement.
- [ ] **Step 4:** `test:trench-ui` → PASS; then `test:shoring-ui`, `test:bracing-ui`,
  `test:excavation-ui` → PASS unchanged (the ground source is additive).
- [ ] **Step 5:** Commit "Build: manholes: the pit's shoring drawn and listed, the ground straightened behind it".

### Task 11: The profile shows the shoring

**Files:** `src/trench-profile.js`, `src/trench-profile-card.js`, `scripts/test-trench.mjs`.

- `profileRun` and `profileDrawing` take each run's `shoring` (the `trenchShoring` plan) when there
  is one. They add:
  - `shoring: [ { s0, s1, top, bottom, kind } ]`: one per box or bay, in the run's chainage;
  - `lowest: [ polyline ]`: the lowest member's level along the run.
- The card draws them:
  - each box or bay as an outlined band (the system's colour, as `PAINT`'s hues);
  - the lowest member as a dashed line above the pipe's crown;
  - labelled once per run: "trench box, spreaders 1.20 m up".
  - A bay whose lowest member is under the pipe's need is drawn red.

- [ ] **Step 1: Failing tests:**
  - the bands' `s0`/`s1` are the plan's boxes' (reversed runs turned round);
  - `lowest` is `floor + lowest.height` at each box;
  - a run with no shoring has neither.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement.
- [ ] **Step 4:** `test:trench`, `test:trench-ui` (the profile card test) → PASS.
- [ ] **Step 5:** Commit "Build: the trench profile shows the shoring and the clear height over the pipe".

### Task 12 (optional, separate): shoring.js draws slide rail and hydraulic shores with the shared builders

Only if time allows, and only as its own commit. Switch `planSlideRail` and `planHydraulic`'s
`build` to `slideRailPost`, `slideRailPanel`, `rollerStrut` and `hydraulicShore`.
- [ ] **Step 1:** First add a `test:shoring` check that the merged position arrays of a
  4 × 12 × 3 m slide rail pit and a 2 × 12 × 3 m hydraulic pit are identical before and after (a
  hash of the Float32Arrays).
- [ ] **Step 2:** Switch. **Step 3:** `test:shoring`, `test:shoring-ui` → PASS. If any number
  moves, abandon the task (`git checkout -- src/shoring.js`).
- [ ] **Step 4:** Commit "Build: excavation slide rail and hydraulic shores drawn with the shared builders (no change)".

### Task 13: MCP: add_trench, add_manhole and get_project

**Files:** `worker/drive/mcp.js`, `scripts/test-build-mcp.mjs`.

- **Imports:** `trenchShoring` from `src/trench-shoring.js`, and `manholeShoring` from
  `src/manhole-shoring.js`. Both are pure; check the bundle (`npm run build:server` or wrangler's
  dry run) has no three.js.
- **`add_trench`:**
  - `TRENCH_SIDES` gains:
    - `hydraulic: { method: 'hydraulic' }`;
    - `'slide-rail': { method: 'slide-rail' }`;
    - `'sheet-piles': { method: 'sheet-piles' }`.
  - New `sheeting: none | plywood | finform`. It's refused unless `sides` is `hydraulic`.
  - The description lists the systems in one clause each, with their limits (hydraulic to 3.66 m
    wide and 6.1 m deep; slide rail to about 7.5 m; sheet piles an engineer's design).
  - `sidesText` gains them, and the reply adds the plan's `summary` on level ground. That's worked
    out as `dug` is, from `trenchShoring` with the ground flat at 0 and no links.
  - Any `stop` flags go in the reply as "Checks: …".
- **`add_manhole`:**
  - `PIT_SIDES` gains:
    - `box: { method: 'box' }`;
    - `'slide-rail': { method: 'slide-rail' }`;
    - `'sheet-piles': { method: 'sheet-piles' }`;
    - `hydraulic: { method: 'hydraulic' }`.
  - New `rail_posts: auto | corner | linear`, and `sheeting`. Each is refused with the wrong
    `sides`.
  - The reply gives the shored pit's size and the plan's summary, e.g. "…in a 3.29 × 3.29 m pit
    shored with a manhole box 10 × 10 ft inside, 8 + 4 ft high".
- **`get_project`:**
  - a trench lists `sides`: `'sloped'`, `'stepped'`, `'vertical'`, `'trench box'`,
    `'hydraulic shores'`, `'slide rail'` or `'sheet piles'`, plus `sheeting` when set;
  - a manhole lists `pit`: the same words, with `'manhole box'` and `'hydraulic brace'`.
  - Old items without the keys describe as before, plus the new `sides` / `pit` field.
  - The `describe` test's expected objects gain those fields; nothing else moves.

- [ ] **Step 1: Failing tests** in `scripts/test-build-mcp.mjs` (`TEST_BUILD_MCP_PORT` and
  `TEST_BUILD_MCP_SALES_PORT` in 7500-7599):
  - `add_trench` with `sides: 'hydraulic', sheeting: 'plywood'` → stored params exactly
    `saveTrench`'s, including `method: 'hydraulic', sheeting: 'plywood'`, with the reply naming
    the shores;
  - each of `slide-rail` and `sheet-piles` → stored, replies with the summary;
  - `sheeting` with `sides: 'box'` → refused;
  - `add_manhole` with each pit system → stored `method` and keys only when set; `rail_posts`
    with `sides: 'sloped'` → refused;
  - `get_project` lists `sides` and `pit`;
  - the tool list is unchanged (no new tools), but the descriptions change: update any snapshot of
    them.
- [ ] **Step 2:** `npm run test:build-mcp` → FAIL. **Step 3:** Implement.
- [ ] **Step 4:** `test:build-mcp` → PASS; then `test:build-worker`, if it exists, unchanged.
- [ ] **Step 5:** Commit "Build MCP: add_trench and add_manhole take shoring; get_project reports it".

### Task 14: Docs, a full run, and the branch

- [ ] **`docs/shoring.md`:** a new section **"## Trenches and manholes"** after "Shaped pits".
  - **Each trench system:** what it is, what's drawn and at what size, the spacing and span rules,
    bends, step-downs, ends and the clear height check, with a readout example taken from a test.
  - **Each pit system:** the same, plus the box sizes, corner versus linear posts, the waler frame
    and the brace's limits.
  - **The junction:** a table, as the shaped pits' is.
  - **A rules table** (Where / Rule / Source), every "tool default" marked.
  - **"WorkSafeBC":** gains [P20] 20.81(2) for the bends and junction gaps, and 20.86 for spoil
    beside shored trenches. The OSHA Appendix D tables are named as the comparison for hydraulic
    shores.
  - **"P panel readouts"** and **"For developers"** (the new modules, `addGroundSource`) gain their
    lines.
- [ ] **`docs/earthworks.md`:**
  - **Trenches / *Width and sides*:**
    - the systems, the width rule with each wall's room (the Decisions table);
    - the `sheeting` field;
    - a pointer to shoring.md.
  - **Manholes / *Rim, invert and pit*:** the shored pit methods, the pit size rule, and the stack
    from the rim and invert.
  - ***Joining trenches*:** how the shorings meet, and the overlap counted once.
  - ***Saving*:** the new keys saved only when set.
  - ***Limits*:**
    - trench shoring is laid per straight leg, with corner posts or piles at bends and open wedges
      flagged for boxes and shores;
    - no shoring design;
    - hydraulic braces are a layout aid only, outside makers' tables when cut for a trench.
- [ ] **`docs/build.md`:** the MCP bullets for `add_trench` and `add_manhole` gain the new
  `sides`, `sheeting` and `rail_posts`.
- [ ] **Run every suite this touched, one at a time, ports in 7500-7599:**
  - `test:trench`, `test:trench-shoring`, `test:manhole`, `test:excavation`, `test:shoring`
    (Node);
  - `test:trench-ui`, `test:shoring-ui`, `test:bracing-ui`, `test:excavation-ui`,
    `test:build-mcp`.

  Stop every server and browser afterwards (`pgrep -f vite`, `pgrep -f wrangler`,
  `pgrep -f chrom`: none left from this run).
- [ ] **Screenshots for review:** `TEST_SCREENSHOTS=<scratch>` on `test:trench-ui`. Check each by
  eye: members on the walls, nothing floating, cut-outs over the pipe, the profile bands.
- [ ] **Commit** "Docs: shoring for trenches and manholes". The branch is left for review; never
  pushed.

## Self-review

- **Coverage of the ask:**
  - trench box kept (Tasks 2-3);
  - hydraulic shores with or without sheeting, within their limits and flagged beyond (Tasks 1, 4,
    6);
  - slide rail bays (Task 4);
  - sheet piles with walers and struts (Task 4);
  - leg by leg with bends, step-downs, the pipe through the struts, and quantities (Tasks 3-6);
  - the width follows the wall (Task 2);
  - saved only when chosen, and old saves byte for byte (Tasks 2, 7);
  - manhole box, four-sided slide rail with corner or linear posts, sheet piles with a waler frame,
    and a hydraulic brace for small pits (Tasks 7, 8, 10);
  - the junction: butt, opening or cut-out, and the overlap once (Task 9);
  - rim and invert drive the stack (Task 8);
  - the readout lists the members (Tasks 6, 10);
  - MCP and get_project (Task 13);
  - docs (Task 14).
- **Each figure:** a real size from `shoring-models.js` / `shoring.js` / `box-run.js`, an
  [OSHA-D] table marked "verify", or "tool default". None is presented as a design.
- **No placeholders:** every function named here is defined in an earlier task or already exists.
  - `pileLength`, `suggestedLevels`, `STRUT_SPACING`, `WALER_DEPTH`, `SYSTEMS`, `boxStack`,
    `boxRun` and `cylinderRows`: already exist (exported in Task 1 where they weren't).
  - `bendsOf`, `trenchShoring`, `manholeShoring`, `junctionFace`, `pitReach`, `pitWall`,
    `boxInside`, `wallRoom` and `pipeNeed`: new here.
