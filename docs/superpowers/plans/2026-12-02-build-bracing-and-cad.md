# Build: bracing as it's done, and CAD drawing tools: implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**The ask** (the owner, who draws in AutoCAD every day and wants World Drive Build to be "an
engineering-esque thing that you can plan out jobs with"):

> "the shoring that you had for the big excavations was huge overkill, what you suggest versus what
> like should happen. With like the tiebacks are good, but like the amount of struts and things, I
> feel like those are vast overkill. You do like 3 rows with the vertical supports. [...] if you
> could work on like just more CAD like features, because that's kind of what we're going for here."

Asked what an 8 to 9 m deep, ~20 m wide pit should get, the owner chose: **"Tiebacks by default:
over ~6 m deep and wide, suggest tiebacks (keep what you liked) and drop the internal struts
altogether."** For CAD they picked three things: **dimensions and measure** (with snaps),
**sections anywhere**, and **layers and print sheets**.

**Goal:** four parts, in this order. Each part ships on its own; B, C and D share the snap engine
from B.

- **A. Bracing as practice has it.** *Suggested* support for a pit's walls stops drawing a thicket.
  Wide pits get tiebacks and no internal struts or king posts; only narrow pits get cross-lot
  struts, at fewer levels and wider spacing on heavier walers; king posts only past a 15 m clear
  span. Tiebacks carry an encroachment note, and a side with no room for them falls back to rakers.
- **B. Measure and dimensions.** A Measure tool (distance, running length, area, offset), object
  snaps with AutoCAD's glyphs (F3), and dimensions that stay on the drawing: aligned and linear
  dimension lines and leaders, editable, undoable, in plan and 3D, reported to Claude.
- **C. Sections anywhere.** A section line (A-A) drawn across the site with two clicks, and a 2D
  section drawing of everything it cuts: ground before and after, pits and their shoring, trenches
  and pipes, manholes and items, with level datums and scales.
- **D. Layers and print sheets.** Drawing layers (by kind and of the user's own) that can be turned
  off, locked and coloured, and a print sheet: plan view at a true scale in a title block, with
  sections, exported as a PDF at A3, A1, Arch D or Tabloid.

**Not in this plan:** formwork and rebar (another workflow is building them in its own worktree at
the same time: touch none of its files; if both add a P panel or kind, merge later).

**Architecture:** the split every Build feature uses.
- **Pure modules, no three.js, no DOM.** Node tests and the Worker import them.
  - `src/excavation-design.js`: the new bracing rule (A).
  - `src/snaps.js` (new, B): snap candidates and the nearest snap to a point.
  - `src/measure.js` (new, B): what the Measure tool reads out.
  - `src/markups.js`'s pure half moves to `src/markup-design.js` (new, B): the markup kind's
    params, saving and dimension text, so the Worker can import them without three.
  - `src/site-section.js` (new, C): a section along any line through the site, as drawing data.
  - `src/excavation-section-drawing.js`: gains `obliqueCut` (C) for a line at any angle to a pit.
  - `src/cad-layers.js` (new, D): layers, what's on them, what's shown and locked.
  - `src/print-sheet.js` (new, D): paper, scale, viewport and title block as drawing data, in mm.
  - `src/pdf-sheet.js` (new, D): that drawing data written as a PDF with `pdf-lib`.
- **Editor modules:**
  - `src/shoring.js`, `src/earthworks.js` (A): the readouts and the new field.
  - `src/snap-view.js` (+ `snap-view.css`, new, B): the snap glyphs over the scene and F3.
  - `src/measure-tool.js` (+ `measure.css`, new, B): the Measure tool and its readout card.
  - `src/markups.js` (B): linear dimensions, end styles, snaps, labels along the line in plan.
  - `src/section-lines.js` (+ `section-lines.css`, new, C): the `section` kind, its symbol and its
    drawing card (`src/site-section-card.js`, new, the SVG).
  - `src/layers.js` (D): the Show panel gains drawing layers.
  - `src/print-view.js` (+ `print-view.css`, new, D): the sheet set-up, preview and export.
- **Worker:** `worker/drive/mcp.js` (B, C, D): `get_project` reports dimensions, sections and
  layers; `add_markup` takes linear dimensions.

**Tech Stack:** vanilla JS modules, three.js 0.186, lil-gui, node:test, Playwright
(`scripts/test-*.mjs`), the Cloudflare Worker, `pdf-lib` 1.17 (already in `devDependencies`, used by
`scripts/b2d2-progress.mjs`; D moves it to `dependencies` and loads it with a dynamic `import()` so
it's only fetched when someone exports).

**Models:** `docs/superpowers/plans/2026-11-30-build-cad-features.md` (plan view, polygon
dimensions) and `2026-12-01-build-trench-manhole-shoring.md` (the step format, sources, tests).

## What's there already (read before starting)

| What | Where | What this plan does with it |
| --- | --- | --- |
| Suggested bracing: `BRACINGS` `'auto'`, `bracingPlan`, `polygonBracingPlan`, `levelsFor`, `suggestedLevels`, `addStruts`, `addTiebacks`, `addRakers`, `excavationFlags` | `src/excavation-design.js` | A changes the rule for pits only |
| `suggestedLevels` and `STRUT_SPACING`, `LEVEL_SPACING` imported by trenches and manholes | `src/trench-shoring.js` 21, 555, 587, 762; `src/manhole-shoring.js` 24, 561 | **left as they are**: trench and manhole shoring don't change (see A, Decisions) |
| `shoring.js` `planShoring` text ("walers at 3 levels with 9 struts across and 3 king posts") | `src/shoring.js` ~1746 | A updates the words for tiebacks and the encroachment note |
| Plan view (O), grid, scale bar, `screenToGround`, `groundToScreen` | `src/plan-view.js`, `src/plan-grid.js` | B's grid snap, D's sheet viewport |
| Rays from the screen, plan or 3D | `src/view-ray.js` `setFromView`, `worldPerPixel` | every pick in B, C, D goes through it |
| Edge lengths, angles, `edgeLabelPlacement` (a label along an edge, never upside down) | `src/polygon-edit.js` | B's dimension text in plan |
| Markups: `dimension` (aligned, offset, height), `arrow` (a leader), `note`; points pinned to items; undo; Show panel row; `add_markup` | `src/markups.js`, `worker/drive/mcp.js` 252, 1321-1380 | B extends them rather than adding a second dimension kind |
| Section through one pit (across or along), SVG card, `sectionDrawing` data format | `src/excavation-section-drawing.js`, `src/excavation-section.js` | C reuses the format and the pit's own drawing |
| Trench profile | `src/trench-profile.js`, `trench-profile-card.js` | C reuses its pipe and level labels |
| Ground before and after | `terrain.heightAt` (after), `models.originalHeight` (before; `main.js` 238), `terrain.groundAt` (a flatten area's floor counts) | C's two ground lines |
| Show panel: per-viewer eyes by kind and category, `addLayer`, Unlock all | `src/layers.js` | D adds drawing layers and per-layer lock |
| Item lock (`entry.locked`, selectable but not editable) | `src/sidebar.js`, `docs/build.md` "Locking things" | D's layer lock is different: not selectable at all |
| Layout extras (`registerExtra( name, { save, load, clear } )`) | `src/layout.js` | D's layer list and sheet settings |
| Keys in use in Build | B, H, L, O, P, R, U, C, F, G, T, K, X, Space, W A S D Q E, PageUp/Down, Delete, Ctrl+A C X V D L Z Y | B takes **M** (Measure) and **F3** (object snaps), **F9** (grid snap, plan view); none clash (checked with `grep -on "'Key[A-Z]'\|'F[0-9]\+'" src/*.js`) |

## Global Constraints

- **Old saves load and save byte for byte.** Every new key is saved only when it differs from what
  its absence means:
  - an excavation's `noTiebacks` (A) through `saveExcavation` and `DEFAULTS`;
  - a markup's `axis` and `ends` (B) through `saveMarkup`;
  - an item's `layer` (D) through `models.toConfig`, as `locked` is;
  - the layout's `cadLayers` and `sheet` extras (D), left out while empty.

  The proof, at every commit that touches these files:
  - `test:excavation`'s old-params tests and `test:excavation-ui`'s checks against
    `scripts/test-excavation-old.json` pass unchanged;
  - `test:markups-ui`'s "layouts from before" check passes unchanged;
  - a new check in each new UI suite: a layout saved before (load `scripts/test-excavation-old.json`)
    exports the same JSON after a reload with the new code.
- **Drawings that change on purpose (A only).** A pit saved with `bracing: 'auto'` (the P panel's
  *suggested*, what every new pit gets) is braced by the new rule. A pit with an explicit choice
  keeps that choice; its levels and spacing, where not typed, follow the new spacing rule too (one
  rule, so explicit *walers + struts* isn't still three rows). Typed `levels`, `levelCount` and
  `spacing` win, as now. `'classic'` (the first shoring's single waler) is untouched. Each commit
  in A says which test expectations moved and why.
- **Nothing else changes.** Trench shoring, manhole shoring, slopes, benches, quantities other than
  the bracing's, and every non-excavation drawing are unchanged: `test:trench`,
  `test:trench-shoring`, `test:manhole`, `test:trench-ui` pass unchanged after A.
- **Sources**, as `excavation-design.js` writes them: `[P20]`, `[G20]`, `[OSHA]`, `[GEC4]`, `[DM7]`,
  `[CN]`, `[USACE]`, `[CT7]`, and **tool default** for every value no source sets; "the owner" where
  the owner's own practice sets it. Every new constant gets one in its comment, and the docs' tables
  say which. "Verify" in this plan means: read the source's own table or clause before coding the
  constant, and use its figure (and section number) if it differs from the one here.
- **Planning aid:** every new P panel note, readout, section drawing, sheet title block and MCP reply
  about shoring says it's a layout to talk about, not a design ([P20] 20.78, [G20] G20.81).
- **Style:** tabs, spaces inside parentheses and brackets, plain-English comments that say what
  things are; read the neighbouring code first (`excavation-design.js` for pure modules,
  `markups.js` for kinds and tools, `excavation-section.js` for cards, `plan-view.js` for overlays).
  Units in names only where the codebase has them (`FT`).
- **Tests:**
  - Node suites (pure modules) run freely.
  - UI and Worker suites one at a time, never in parallel. Set `TEST_VITE_PORT`,
    `TEST_BUILD_MCP_PORT`, `TEST_BUILD_MCP_SALES_PORT`, `TEST_BUILD_WORKER_PORT`,
    `TEST_BUILD_WORKER_HIDDEN_PORT`, `TEST_BUILD_UI_PORT` and `TEST_BUILD_UI_HIDDEN_PORT` to free
    ports in **7800-7899** (another workflow uses 7900-7999; never touch its processes).
  - `test:build-mcp` needs `npm run build:drive` first.
  - Stop only the Vite, wrangler and Chromium you started, by PID (never `pkill -f vite`). Don't
    edit files while a Vite you started is serving them.
  - Chromium: `--use-gl=angle --use-angle=swiftshader --enable-unsafe-swiftshader`. The app runs
    without Google tiles on flat placeholder ground; drive it as `scripts/test-excavation-ui.mjs`
    and `scripts/test-plan-view-ui.mjs` do. `TEST_SCREENSHOTS=<folder>` saves pictures.
- **Repo hygiene:** `node_modules` is a symlink
  (`ln -s /home/user/Neptune-digital-twin/node_modules node_modules`), untracked, never committed.
- **Commits:** one per task (or per step where marked), each message ending with the session's two
  attribution lines. Never push. Commit before any long test run.

## Review Focus

- A: the numbers. Each constant has a source or "tool default"; the 8.5 m x 20 m pit the owner
  described gets **two rows of tiebacks and nothing inside the pit**.
- A: trench and manhole shoring don't move (they import `suggestedLevels`, `LEVEL_SPACING`,
  `STRUT_SPACING`: those stay; pits get their own).
- B: snaps never change what's saved for a markup that's already placed; a snap only decides where
  a new click lands.
- C: the section of a single pit, cut square to it through its middle, equals the pit's own section
  view (`sectionDrawing`) shifted along s: one test proves it.
- D: a locked layer can't be picked by click, box or Ctrl+A, can't be pasted onto, and Claude's
  `move_item`/`remove_items` refuse items on it (as they refuse locked items).
- D: the PDF's scale is true: a 10 m grid square on a 1:100 A3 sheet measures 100 mm in the PDF
  (checked from the PDF's own drawing operators, not by eye).

---

## A. Bracing: suggested support as practice has it

### What changes, in short

| | Today (`'auto'`) | After |
| --- | --- | --- |
| Up to 4 m deep (`BRACE_DEPTH`) | cantilever | cantilever (unchanged) |
| Deeper, opposite walls whose clear span (waler to waler) is up to **12 m** | walers + struts | walers + struts (fewer levels, wider spacing, heavier walers) |
| Deeper, wider than that | struts up to 20 m with king posts every 12 m, rakers past 20 m | **tiebacks** on every wall, no struts, no king posts, no corner braces |
| A wall with no wall opposite | rakers | tiebacks (rakers if asked for struts, as now) |
| A side with no room for tiebacks (`noTiebacks`) | n/a | rakers on that side (or struts, if it has a wall opposite within 12 m); if rakers don't fit, "to an engineer's design" as today |
| First level | min( 1.5 m, D/4 ) | min( **2 m**, D/4 ) |
| Levels | gaps and last-to-floor at most 3 m | gaps and last-to-floor at most **4.5 m** |
| Struts and rakers along the walls | at most 4.5 m apart, W360 walers | at most **6 m** apart, **W610** walers |
| Tiebacks along the walls | 2.4 m (one per soldier pile spacing) | 2.4 m (unchanged: "the tiebacks are good") |
| King posts | every 12 m of strut span | only past **15 m** clear span (so only on struts asked for explicitly) |
| Shaped pits (`polygonBracingPlan`) | struts where edges face each other, else rakers; braced round an inside corner = engineer's | struts only between facing edges at most 12 m apart, else tiebacks; tiebacks may go round an inside corner, flagged where they cross |

Levels the new rule gives (first = min( 2, D/4 ), then the rest split evenly into as few gaps as
keep each, and the last to the floor, at most 4.5 m):

| Depth (m) | Today | After |
| --- | --- | --- |
| 4.5 | 1.15, 2.8 | 1.15 |
| 6 | 1.5, 3.75 | 1.5 |
| 7 | 1.5, 4.25 | 1.75, 4.4 |
| 8 | 1.5, 3.65, 5.85 | 2, 5 |
| 8.5 | 1.5, 3.85, 6.15 | 2, 5.25 |
| 9 | 1.5, 4.0, 6.5 | 2, 5.5 |
| 10 | 1.5, 4.35, 7.15 | 2, 6 |
| 12 | 1.5, 4.15, 6.75, 9.4 | 2, 5.35, 8.65 |
| 15 | 1.5, 4.2, 6.9, 9.6, 12.3 | 2, 6.35, 10.65 |

(The "Today" column is the current `suggestedLevels`, run on this branch's base; the "After" column
is what the new tests assert.)

The owner's pit, 20 x 30 m on plan, 8.5 m deep, sheet piles all round, *suggested*: **tiebacks at
2 and 5.25 m on all four walls, about 2.4 m apart, nothing inside the pit**. Run through today's
`addTiebacks` with those levels (checked on this branch's base), the top row's bond centre is
5.32 m down (over the 4.5 m GEC 4 asks) and the tendons reach 12.8 m behind each wall: "about 13 m"
in the encroachment note.

### Decisions (constants)

| Constant (new unless noted) | Value | Source | Notes |
| --- | --- | --- | --- |
| `BRACE_DEPTH` (existing) | 4 m | [USACE] 2-4a(1), [CT7] 7-1 | unchanged |
| `PIT_FIRST_LEVEL` | 2 m | tool default (the owner's practice; GEC 4 example walls put the top anchor 1.5 to 2.5 m down: **verify** in [GEC4] ch. 5's worked example) | `FIRST_LEVEL` (1.5) stays for trenches and manholes |
| `PIT_LEVEL_SPACING` | 4.5 m | tool default (the owner's "3 rows is overkill" for 8-9 m; **verify** against [GEC4] 5.3 and [DM7] ch. 3 for typical vertical anchor and strut spacing, and note the range found in the comment) | `LEVEL_SPACING` (3) stays for trenches and manholes |
| `STRUT_PIT_SPAN` | 12 m clear | tool default (the owner: struts only for narrow pits; well inside [DM7] Table 5's ~20 m for cross-lot bracing) | the widest clear span *suggested* struts go across |
| `PIT_STRUT_SPACING` | 6 m | tool default (practice 5 to 8 m on heavy walers; **verify** a range in [DM7] or [GEC4] and cite it if found) | struts and rakers along a wall; `STRUT_SPACING` (4.5) stays for trenches and for `'classic'` |
| `WALERS` | `{ W360: 0.36, W610: 0.61 }`; W360 when supports are 4.5 m apart or closer, else W610 | tool default (a waler is sized by the span between its supports) | `WALER_DEPTH` (0.36) stays exported for trenches, manholes and old pits |
| `KING_POST_SPAN` (existing, changed) | 15 m | tool default (owner: only past ~15 m) | used by explicit struts and shaped pits; trench code doesn't import it |
| `MAX_STRUT` (existing) | 20 m | [DM7] Table 5 | unchanged: still flags struts asked for past 20 m |
| `CORNER_WIDTH`, `CORNER_LEG` (existing) | 6 m, 3.5 m | tool default | unchanged; corner braces only in strutted pits (tied-back walls are tied at the corner by their walers: no braces, tool default) |
| `ANCHOR_SPACING`, `ANCHOR_ANGLE`, `BOND_LENGTH`, `MIN_FREE`, `BOND_COVER`, `FRICTION_ANGLE` (existing) | as now | [GEC4] | unchanged: the tiebacks are what the owner liked |
| `INSIDE_CORNER_CLEAR` | 1.5 m | tool default | a shaped pit's inside corner: tiebacks from the two edges within this of where their tendons would cross are left out, and the corner flagged |

Two choices the builder makes as written, and the docs say so plainly so the owner can push back:
1. **Narrow and deep pits still get struts.** The owner's words were "deep *and* wide". A 10 m wide,
   9 m deep pit gets two levels of struts across, not tiebacks: no encroachment under the
   neighbours, and cheap. `STRUT_PIT_SPAN` is the one number to change if the owner wants tiebacks
   there too.
2. **The new spacing applies to explicit choices too** (where levels and spacing aren't typed).
   Otherwise choosing *walers + struts* by hand would still give the 3 m rows the owner called
   overkill.

### Data shapes

- Excavation params, addition only:
  - `noTiebacks`: the sides (a rectangle: `1` to `4`; a shaped pit: its edge numbers) where there's
    no room for tiebacks, as text like `levels` is kept (`'2, 4'`), or `'all'`. Default `''`
    (absent). In `DEFAULTS` as `''`, so `saveExcavation` leaves it out.
  - Normalised by a new `sidesText( text, count )`: numbers 1..count, sorted, unique, joined with
    `', '`; `'all'` kept; anything else dropped. Clamped to the pit's sides or edges.
- Plan (`bracingPlan` result), additions:
  - `waler: { size: 'W360' | 'W610', depth }`: the walers this plan draws. `'classic'` plans have
    W360.
  - `fallback: { [ side ]: 'rakers' | 'struts' }`: sides that would have had tiebacks but are in
    `noTiebacks`.
  - `anchors[ n ].reach` (existing) is now also given as `anchors[ n ].behind`: the furthest any
    tendon reaches behind the outline, on plan (the bond's far end), for the encroachment note.

### Task A0: Baseline

- [ ] `ln -s /home/user/Neptune-digital-twin/node_modules node_modules` (if missing; untracked).
- [ ] Node: `npm run test:excavation`, `test:shoring`, `test:trench`, `test:trench-shoring`,
  `test:manhole`, `test:plan-grid`, `test:polygon-edit`.
- [ ] One at a time, ports in 7800-7899: `test:bracing-ui`, `test:shoring-ui`,
  `test:excavation-ui`, `test:excavation-section-ui`, `test:markups-ui`, `test:plan-view-ui`,
  `test:dimensions-ui`, `test:lock-ui`; then `npm run build:drive` and `test:build-mcp`.
- [ ] Note any failing before the change, so they aren't blamed on it. No commit.

### Task A1: The walers' size goes through the plan (no behaviour change)

**Files:** `src/excavation-design.js`, `src/excavation-section-drawing.js`, `src/shoring.js`,
`scripts/test-excavation.mjs`.

Today `faceOf( side )`, `walerMember`, `cornerBrace`, `addStruts`, `addRakers`, `addTiebacks`,
`clearBetween`/`spanBetween`'s callers, the polygon path's `edgeFace` and the `direct` test
(`2 * WALER_DEPTH + NARROW_ROOM`) all read the constant `WALER_DEPTH`; `excavation-section-drawing.js`
imports it too, and `shoring.js` draws a W360.

- [ ] **Step 1: Failing test** `test( 'the walers\' size is the plan\'s' )`: every plan from the
  existing tests' params has `plan.waler` `{ size: 'W360', depth: 0.36 }`, and a hand-made plan with
  `waler: { size: 'W610', depth: 0.61 }` passed to the section drawing puts the walers' face 0.61 m
  in from the wall's (call the internal through `sectionDrawing( { ...design, plan } )`).
- [ ] **Step 2:** Implement: `plan.waler` set at the top of `bracingPlan`/`polygonBracingPlan`
  (always W360 in this task); `faceOf( side, plan )` and `edgeFace( edge, plan )` read
  `plan.waler.depth`; every caller passes the plan. `excavation-section-drawing.js` and
  `shoring.js` take the waler's depth from `design.plan.waler` (falling back to `WALER_DEPTH` when a
  plan has none, as old cached designs might). The member drawn in `shoring.js` for a W610 is the
  W360's profile scaled to 0.61 m deep and 0.23 m wide (tool default: a W610x125's flange is 229 mm;
  **verify** in the CISC handbook's W shapes).
- [ ] **Step 3:** `test:excavation`, `test:shoring` → PASS; then `test:shoring-ui`,
  `test:excavation-section-ui` → PASS unchanged.
- [ ] **Step 4:** Commit "Build: excavations: the walers' size is part of the bracing plan (no
  change yet)".

### Task A2: The pit's own levels and spacing

**Files:** `src/excavation-design.js`, `scripts/test-excavation.mjs`.

**Interfaces:**
- `PIT_FIRST_LEVEL = 2`, `PIT_LEVEL_SPACING = 4.5`, `PIT_STRUT_SPACING = 6`, `WALERS`, exported.
- `pitLevels( D, count = 0 )`: as `suggestedLevels`, but `first = Math.min( PIT_FIRST_LEVEL, D / 4 )`
  and `n = count > 0 ? Math.min( count, most ) : Math.max( 1, Math.ceil( ( D - first ) / PIT_LEVEL_SPACING - 1e-9 ) )`,
  rounded to 5 cm as now. `suggestedLevels` is left exactly as it is (trenches and manholes).
- `levelsFor` calls `pitLevels` (typed levels and `levelCount` as now).
- `supportSpacing( params, type )`: `params.spacing` if set, else `ANCHOR_SPACING` for tiebacks,
  else `PIT_STRUT_SPACING`.
- `walerFor( spacing )`: `spacing <= STRUT_SPACING + 1e-9 ? 'W360' : 'W610'`; `plan.waler` is
  `walerFor( supportSpacing( params, type ) )` for struts and rakers, `'W360'` for tiebacks
  (2.4 m apart), `'W360'` for `'classic'`.
- `excavationFlags`: the `first-level`, `level-gap` and `last-level` notes read the pit limits
  (2 m, 4.5 m); their words add "(by a railway, CN's criteria ask for 1.5 m and 3 m)" and their
  source becomes `'tool default; CN shoring criteria items 11 to 13 by a railway'`. The `spacing`
  note compares with the new usual spacing.

- [ ] **Step 1: Failing tests**, replacing the two existing tests named here (say so in the commit):
  - `test( 'levels: suggested about every 4.5 m, the first within 2 m, or as typed' )` (was "about
    every 3 m"): `pitLevels` gives the "After" column of the table above for 4.5, 6, 7, 8, 8.5, 9,
    10, 12 and 15 m; for D from 4.1 to 30 by 0.7, the first is at most 2 m and no gap, nor the last
    to the floor, is over 4.55 m; `suggestedLevels( 6 )` is still `[ 1.5, 3.75 ]` and
    `suggestedLevels( 10 )` still `[ 1.5, 4.35, 7.15 ]` (trenches and manholes unchanged); typed
    levels and `dropped` as now.
  - `test( 'how many supports...' )`: `plan( {} ).levels` equals `X.pitLevels( 9 )`;
    `pitLevels( 9, 2 )` is `[ 2, 5.5 ]`; `supportSpacing( { spacing: 0 }, 'rakers' )` is
    `X.PIT_STRUT_SPACING`; the raker count with `levelCount: 1` times the suggested level count
    equals the suggested count (9 m now gives two levels, so `* 2`, not `* 3`); rakers and struts
    6 m apart are on W610 walers, at `spacing: 4` on W360.
- [ ] **Step 2:** `npm run test:excavation` → FAIL on those.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** `test:excavation` → the old-params tests still PASS; fix only the expectations the
  new rule moves, each listed in the commit message: "bracing: struts across the short way..."
  (levels `[ 2, 5 ]` for 10 x 30 x 8, the span with 0.61 m walers, the strut gaps up to 6 m, the
  waler and corner counts per level), "stages: walls in..." (no change: its levels are typed),
  "quantities..." (secant 20 x 20 x 6 suggested: one level). `test:trench`, `test:manhole`,
  `test:trench-shoring` → PASS unchanged.
- [ ] **Step 5:** Commit "Build: excavations: support levels about 4.5 m apart and supports 6 m
  apart on heavier walers, as practice spaces them (trenches and manholes unchanged)".

### Task A3: Suggested is tiebacks for wide pits; struts only across narrow ones

**Files:** `src/excavation-design.js`, `scripts/test-excavation.mjs`.

**Rule** (rectangles, in `bracingPlan`, replacing line 1688's):
```js
if ( type === 'auto' ) type = D <= BRACE_DEPTH ? 'none' : strutPair && span <= STRUT_PIT_SPAN ? 'struts' : 'tiebacks';
```
- `span` here is with the walers the struts would have (W610 at the default spacing).
- A wall with no wall opposite: under `'auto'` it takes tiebacks; under explicit `'struts'`, rakers
  (as now).
- Under `'auto'` with `'struts'`: struts only between the strut pair; the other two walls are end
  walls held by the corner braces and walers (as now).
- `KING_POST_SPAN = 15`.
- Tiebacks: no corner braces (unchanged: `addTiebacks` adds none).

**Shaped pits** (`polygonBracingPlan`): `strutPairs` only keeps pairs whose clear span is at most
`STRUT_PIT_SPAN` when the bracing is `'auto'` (explicit `'struts'` keeps `MAX_STRUT`); `'auto'`
becomes `'struts'` when there's such a pair, else `'tiebacks'`. A non-convex pit with tiebacks is no
longer `'design'`: tiebacks go on every wall edge; at each inside corner, tendons from the two edges
whose plan lines come within `INSIDE_CORNER_CLEAR` of each other are left out, and the issue
`tieback-inside-corner` (note) says "Tiebacks from E2 and E3 would cross in the ground behind the
inside corner at point 3: n left out; stagger their levels or splay them (the engineer's call)".
Struts or rakers round an inside corner stay `'design'` as now.

- [ ] **Step 1: Failing tests**:
  - `test( 'suggested: cantilever to 4 m, struts across narrow pits, tiebacks for wide ones' )`
    (replaces "bracing: struts across the short way, corner braces, king posts past 12 m, rakers
    past 20 m"):
    - 10 x 20 x 4: `'none'`, toe 6 (as before).
    - 10 x 30 x 8: `'struts'` across `[ 2, 4 ]`, levels `[ 2, 5 ]`, `plan.waler.size` `'W610'`, span
      `10 - 2 * ( 0.19 + 0.61 )`, strut gaps at most 6 m, no king posts, corner braces 4 per level.
    - 16 x 30 x 8: `'tiebacks'` on all four walls (span 14.4 > 12), no member of type `strut`,
      `corner` or `kingpost`.
    - **The owner's pit**, 20 x 30 x 8.5, sheet piles all round: `'tiebacks'`, levels `[ 2, 5.25 ]`,
      tiebacks along each wall `Math.max( 1, Math.round( extent / 2.4 ) )` per level, no `strut`,
      `corner`, `kingpost`, `raker` or `kicker`; no `anchor-cover` flag (the top row's bond centre is
      about 5.3 m down: assert `> 4.5`).
    - 30 x 40 x 8: `'tiebacks'` (was rakers). With `bracing: 'struts'`: struts, the `strut-span`
      warning, and king posts (`Math.ceil( span / 15 ) - 1` of them).
    - 16 x 30 x 8 with `bracing: 'struts'`: struts, span 14.4, no king posts (under 15 m).
  - `test( 'a shaped pit: struts between facing edges 12 m apart or less, else tiebacks, round an
    inside corner too' )`: the existing L (`points: L`, sheet piles, 6 m, `'auto'`) gives
    `'tiebacks'` with the `tieback-inside-corner` issue and fewer tiebacks on the two edges at the
    inside corner than a straight edge their length would get; the pentagon gives `'tiebacks'`.
  - Existing polygon and mixed-wall tests that are about **rakers** (the pentagon's corner braces and
    raker room at 1399-1450, the end wall held by corner braces at 1451, mixed walls at 653) keep
    testing rakers by setting `bracing: 'rakers'` or `'struts'` explicitly in their params; their
    assertions don't move. Say so in the commit.
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** `test:excavation`, `test:shoring` → PASS,
  updating only the `planShoring` summaries the rule moves in `test-shoring.mjs` (416: 12 x 20 x 8,
  sheet piles on sides 1 and 3, now tiebacks: "...tiebacks at 2 levels..."; 417: the mixed 14 x 10 x 6
  pit, now 1 level). `test:trench`, `test:manhole` → PASS unchanged.
- [ ] **Step 5:** Commit "Build: excavations: suggested support is tiebacks for wide pits, struts
  only across narrow ones (12 m), king posts only past 15 m (the owner: 'struts are vast overkill')".

### Task A4: No room for tiebacks, and the encroachment note

**Files:** `src/excavation-design.js`, `src/earthworks.js`, `src/shoring.js`,
`scripts/test-excavation.mjs`.

- **Param** `noTiebacks` (see Data shapes). Under `'auto'` or `'tiebacks'`, a side in it takes
  struts if it's one of a strut pair within `STRUT_PIT_SPAN` (and then its partner does too), else
  rakers; recorded in `plan.fallback`. If rakers don't fit (the existing `raker-room` path), the side
  is to an engineer's design as now. `'all'` on a wide pit means rakers everywhere: today's wide-pit
  result.
- **P panel** (`earthworks.js`, next to *support levels*, shown only when some wall could take
  tiebacks): a text field **no room for tiebacks (sides)** with the placeholder `e.g. 2, 4 or all`,
  like the levels box; readout of what that turned into ("Sides 2 and 4: rakers; no room for
  tiebacks").
- **Flags** (`excavationFlags`):
  - `tieback-reach-<n>` (note), for each tied-back side: "Tiebacks on side 2 (east) reach about
    13 m behind the wall. Under a neighbour's property, a street or utilities they need the owner's
    permission first (an encroachment agreement or easement; many cities also want them de-tensioned
    or cut at the end), and every utility located. No room? List the side under *no room for
    tiebacks*: it's rakers then." Source: `'FHWA GEC 4 (anchors under adjacent property); WorkSafeBC
    20.79 (underground utilities)'`. **Verify** both clause numbers before writing them; if GEC 4
    has no clause on easements, cite `'tool default (common practice: an anchor easement)'` instead.
  - The reach is `plan.anchors[ n ].behind`: the far end of the longest tendon, on plan, from the
    outline (`total * cos θ - face`, as `addTiebacks` already works out for `reach`).
  - `findConflicts` (`excavation-section-drawing.js`) already reports items in the anchors' no-dig
    zone; unchanged.
- **shoring.js `planShoring`:** the summary names the fallback ("tiebacks at 2 levels on sides 1
  and 3; rakers on sides 2 and 4 (no room for tiebacks)").

- [ ] **Step 1: Failing tests** `test( 'no room for tiebacks: struts across if narrow, else rakers;
  and the reach note' )`:
  - 10 x 30 x 8.5, `bracing: 'tiebacks'`, `noTiebacks: '2, 4'`: sides 2 and 4 are 10 m apart (clear
    span 8.4 m with W610 walers, under 12 m), so they strut across; sides 1 and 3 tie back;
    `plan.fallback` is `{ 2: 'struts', 4: 'struts' }`. (Suggested, this pit would strut anyway: the
    narrow fallback matters for an explicit *tiebacks*.)
  - 20 x 30 x 8.5, suggested, `noTiebacks: '2, 4'`: sides 2 and 4 are 20 m apart (18.4 m clear), too
    wide to strut: rakers on 2 and 4, tiebacks on 1 and 3.
  - 20 x 30 x 8.5, `noTiebacks: 'all'`: rakers on all four, as the old wide-pit result.
  - `normaliseExcavation( { noTiebacks: ' 4;2, 2, 9, x ' } ).noTiebacks` is `'2, 4'`;
    `saveExcavation` leaves out `''` and keeps `'2, 4'`; a pit saved before has none.
  - Every tied-back side has a `tieback-reach-<n>` note whose metres equal
    `round( plan.anchors[ n ].behind, 0 )`.
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** `test:excavation`, `test:shoring` → PASS.
- [ ] **Step 5:** Commit "Build: excavations: no room for tiebacks falls back to struts or rakers;
  tiebacks say how far they reach under the neighbours".

### Task A5: The editor's tests and screenshots

**Files:** `scripts/test-bracing-ui.mjs`, `scripts/test-excavation-ui.mjs`,
`scripts/test-excavation-section-ui.mjs`, `scripts/test-shoring-ui.mjs`.

Expectations that move (re-derive each from the new rule; write the new numbers in):
- `test-bracing-ui.mjs` 185-221: the 4 m cantilever line is unchanged; the mixed 14 x 10 x 6 pit's
  `levels` readout becomes "Walers and struts, suggested for 6.0 m deep: 1 level, 1.5 m down"; the
  12 x 20 x 8 pit at 287 (sheet piles side 1, soldier piles side 3, 20 m apart) becomes tiebacks.
- `test-excavation-ui.mjs` 469 (10 x 16 x 8 sheet piles, suggested): struts at 2 and 5 m; the
  saved-params checks (920) are unchanged (saving doesn't change).
- `test-excavation-section-ui.mjs` 285, 551, 720 (12 x 20 x 8 sheet piles on sides 1 and 3): the
  section now shows tiebacks and their bond zones, no struts; 601's pile counts are unchanged (pile
  spacing doesn't depend on the bracing), its strut count moves.
- `test-shoring-ui.mjs` 581-582 (the L and the pentagon, suggested): tiebacks, the L's
  inside-corner note.
- [ ] **Step 1:** Update the expectations; add to `test-bracing-ui.mjs`
  `test( 'the owner\'s pit: tiebacks, nothing inside, and the encroachment note' )`: place 20 x 30 x
  8.5 sheet piles, suggested; the P panel says tiebacks at 2 and 5.25 m; the scene has no strut or
  king post meshes (count by the member names `shoring.js` gives them); the flags list has the
  reach notes; typing `2, 4` in *no room for tiebacks* puts rakers on those sides as one undo step;
  save, reload: the same. Screenshot `owner-pit-tiebacks.png`.
- [ ] **Step 2:** Run, one at a time: `test:bracing-ui`, `test:excavation-ui`,
  `test:excavation-section-ui`, `test:shoring-ui` → PASS. `test:trench-ui` → PASS unchanged.
- [ ] **Step 3:** Commit "Build: test-bracing-ui and friends: the new suggested support (tiebacks
  for wide pits, fewer levels)", the message listing each moved expectation.

### Task A6: Docs

- [ ] `docs/shoring.md` "Support levels": the new *Suggested* paragraph and table (the "What changes"
  table's right-hand column), the levels list (2 m first, 4.5 m gaps, the After column), *How many
  supports* (6 m and W610), *No room for tiebacks*, the encroachment note, and the two choices the
  owner can push back on. Keep the "layouts to talk about" paragraph.
- [ ] `docs/earthworks.md` "Sloped, stepped or shored" and "Shoring a shaped pit": the new rule in
  one paragraph each.
- [ ] Commit "Docs: suggested support as practice has it: tiebacks for wide pits, struts across
  narrow ones".

---

## B. Measure and dimensions

### What the owner gets

- **Measure (M, or the ruler button on the toolbar):** a temporary tool, nothing saved.
  - *Distance*: two clicks. Reads plan distance, slope distance, Δ east, Δ north, Δ up, bearing
    (degrees clockwise from north, and as N 35° E) and grade (%).
  - *Path*: clicks along a line; running total, each segment's length; Backspace takes the last
    point back, Enter or a double-click ends.
  - *Area*: clicks round a shape; area (m²), perimeter, closing as the pointer nears the first point
    (and Enter); refuses crossing edges as `polygon-edit.js` does (`ERRORS`).
  - *Offset*: click a line (an edge snap: an item's side, a pit's edge, a trench's path, a
    dimension), then a point: the perpendicular distance, with the foot of the perpendicular shown,
    and how far along the line it is.
  - The readout card (bottom left, like the section card) has **Copy** (the figures as text) and
    **Keep as dimension** (Distance and Offset become an aligned dimension markup; Path a chain of
    them; Area a note with the area at its middle). Esc clears; switching tool keeps nothing.
- **Object snaps**, for Measure, every markup tool, section lines and (plan view) moving a markup's
  dots:
  - endpoint / corner (□), midpoint (△), nearest on an edge (⧗), intersection (✕), centre of an item,
    pit, manhole or pile (○), perpendicular to an edge from the last point (⊥), grid in plan view
    (+, on the plan grid's minor step);
  - the glyph is drawn at the snapped point in yellow (AutoCAD's default marker colour) with a
    tooltip naming it ("Endpoint: Site office trailer", "Midpoint: Excavation E3");
  - **F3** turns object snaps on and off (AutoCAD's OSNAP key), **F9** grid snap in plan view
    (AutoCAD's SNAP key); both also on the toolbar as a magnet button with a menu of the snap
    kinds (each on or off), and remembered in this browser. **Shift** still squares to north or
    east. Holding **Ctrl/Cmd** while clicking ignores snaps for that click.
  - Snaps reach `SNAP_PX = 12` pixels (tool default; AutoCAD's aperture default is 10) on screen,
    whatever the zoom, using `worldPerPixel`.
- **Dimensions that stay on the drawing** (the existing `dimension` markup, extended):
  - *Aligned* (as now): along A→B.
  - *Linear* (AutoCAD's DIMLINEAR): measures only the east-west or north-south distance; picked by
    where the third click goes (above/below → east-west, left/right → north-south), or forced with
    the P panel's *measures* dropdown.
  - *Ends*: architectural ticks (as now) or closed arrows (`ends: 'arrows'`), per dimension.
  - Text: to the drawing's precision (0.1 m as now; the Layers panel's *drawing settings* can set
    0.01 or 0.001 m: D3). In plan view, the text sits along the dimension line and reads from the
    bottom or the right (`edgeLabelPlacement`); in 3D it faces the screen as now.
  - *Leaders*: the existing `arrow` markup is the leader; it gets snaps and, in plan, its text box
    lands on the side of the landing away from the arrowhead.
  - Editable (dots, P panel), deletable, undoable, lockable, on layers (D): all as markups are now.

### Decisions

| Constant | Value | Source |
| --- | --- | --- |
| `SNAP_PX` | 12 px | tool default (AutoCAD APERTURE default 10 px; a touch more for a browser) |
| Snap priority when two are in reach | endpoint, intersection, centre, midpoint, perpendicular, nearest, grid | tool default, AutoCAD's order of preference |
| Glyph size | 11 px square, 2 px line | tool default |
| `MAX_SNAP_ITEMS` | candidates from items whose box is within 4 × `SNAP_PX` of the pointer only | tool default, for speed on big sites |
| Keys | M, F3, F9 (preventDefault, never while typing: `isTyping`) | free in Build (see "What's there already"); F3 is the browser's find-next, which Build doesn't need while the editor has focus |
| Dimension precision | 0.1 m by default; 0.01 and 0.001 m by setting | tool default (old dimensions read as before) |

### Data shapes

- `snaps.js`:
  - A candidate set is `{ points: [ { kind, at: [ e, n, up ], of } ], segments: [ { a, b, of } ] }`
    where `kind` is `'end' | 'mid' | 'centre'`, `of` a short name for the tooltip, `up` may be null
    (ground).
  - `candidatesFor( sources )`: from plain data, no scene: `{ footprints: [ { name, corners:
    [ [ e, n ], ... ], up } ], polylines: [ { name, points, closed } ], circles: [ { name, centre,
    radius } ] }`. The editor builds `sources` from `models.entries` (boxes from
    `entry.box`/`kind` outlines: excavations' `outlines( geom )`, trenches' paths, manholes'
    structures, markups' points, section lines).
  - `nearestSnap( candidates, at, reach, { modes, from = null, grid = null } )` → `{ kind, at, of }`
    or null. `at` is the pointer's ground point `[ e, n ]`; `reach` metres; `from` the last point for
    perpendicular; `grid` the step for grid snap.
  - `segmentIntersection( a, b, c, d )` and `footOf( a, b, p )` exported (tested on their own).
- `measure.js`:
  - `distanceReading( a, b )` → `{ plan, slope, de, dn, dup, bearing, quadrant, grade }`;
  - `pathReading( points )` → `{ total, segments }`;
  - `areaReading( points )` → `{ area, perimeter, error }` (`error` from `polygon-edit.js`'s checks);
  - `offsetReading( a, b, p )` → `{ distance, side: 'left' | 'right', foot, along }`;
  - `readingText( reading, precision )` → lines for the card and Copy.
- Markup params, additions (`markup-design.js` `normalizeMarkup`, `saveMarkup`):
  - `axis: 'east' | 'north'` (a linear dimension), absent for aligned;
  - `ends: 'arrows'`, absent for ticks.
  - `saveMarkup` drops `axis` and `ends` when absent/default and for non-dimensions, so old markups
    save the same.
  - `measure( params )` gives the linear distance along `axis` when it's set.

### Task B1: markup-design.js: the pure half of markups (no behaviour change)

**Files:** create `src/markup-design.js`; modify `src/markups.js` to import and re-export from it
(`MARKUP`, `COLOURS`, `MAX_TEXT`, `pointCount`, `normalizeMarkup`, `saveMarkup`, `measure`,
`formatLength`, `markupName`, `squareTo`, `offsetFrom`); `worker/drive/mcp.js` imports
`normalizeMarkup` and `measure` from it instead of keeping its own copies (check 69 and 1321-1380 for
what it duplicates; keep behaviour identical). Create `scripts/test-markups.mjs` (Node) and
`"test:markups": "node --test scripts/test-markups.mjs"`.

- [ ] **Step 1:** Tests of the moved functions as they are (a note, an arrow, a dimension, a height,
  pins, save leaving out offset/vertical for non-dimensions).
- [ ] **Step 2:** Move. `test:markups` → PASS; `test:markups-ui`, then `build:drive` and
  `test:build-mcp` → PASS unchanged.
- [ ] **Step 3:** Commit "Build: markups: their params and wording in a pure module the Worker shares".

### Task B2: Linear dimensions, arrow ends and precision (pure)

- [ ] **Step 1: Failing tests** in `test-markups.mjs`:
  - `normalizeMarkup( { type: 'dimension', points: [ [ 0, 0, 0 ], [ 3, 4, 0 ] ], axis: 'east' } )`
    keeps `axis`; `measure` is 3 (5 aligned); `axis: 'north'` → 4; `axis: 'up'` dropped;
  - `ends: 'arrows'` kept for a dimension, dropped for a note; `ends: 'ticks'` dropped;
  - `saveMarkup` of an old dimension is byte for byte the old one (`JSON.stringify` compare);
  - `formatLength( 24.567, 0.01 )` is `'24.57 m'`, `formatLength( 24.567 )` still `'24.6 m'`.
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS. **Step 5:** Commit "Build: markups:
  linear dimensions (east-west or north-south), arrow ends and a precision".

### Task B3: snaps.js (pure)

**Files:** create `src/snaps.js`, `scripts/test-snaps.mjs`, `"test:snaps"`.

- [ ] **Step 1: Failing tests**:
  - a 10 x 4 footprint at the origin turned 30°: its four corners are `end` snaps and its edge
    middles `mid`; a pointer 0.2 m off a corner with reach 0.5 snaps to it; 0.6 m off, it doesn't;
  - between a corner 0.3 m away and an edge 0.1 m away, the corner wins (priority);
  - two crossing segments: the intersection snap at their crossing, to 1e-9;
  - perpendicular: with `from` set, the foot on the nearest edge; none when the foot is off the
    segment;
  - nearest: a point on the edge under the pointer;
  - grid: with `grid: 5` and nothing else in reach, `[ 12.3, 7.6 ]` → `[ 10, 10 ]`; grid loses to
    any object snap in reach;
  - modes: with `end` off, the corner isn't offered;
  - a circle's centre is a `centre` snap;
  - `ups`: a candidate's `up` comes back with the snap; a ground snap has `up: null`.
- [ ] **Step 2:** FAIL. **Step 3:** Implement (plain loops; candidates filtered by a bounding box of
  `at ± reach` first). **Step 4:** PASS. **Step 5:** Commit "Build: snaps: endpoints, midpoints,
  intersections, centres, perpendicular, nearest and grid, as pure functions".

### Task B4: measure.js (pure)

**Files:** create `src/measure.js`, `scripts/test-measure.mjs`, `"test:measure"`.

- [ ] **Step 1: Failing tests**: distance (3, 4, up 1) → plan 5, slope √26, bearing 36.87°,
  `N 36°52′ E`, grade 20 %; a path's total and segments; a 10 x 4 rectangle's area 40 and perimeter
  28, a bow-tie refused with `polygon-edit.js`'s crossing error; offset from the line (0,0)→(10,0)
  to (4, 3): 3 m left, foot (4, 0), 4 m along; `readingText` lines at 0.1 and 0.01 m.
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS. **Step 5:** Commit "Build: measure:
  distance, path, area and offset readings".

### Task B5: Snap glyphs and F3/F9 in the editor

**Files:** create `src/snap-view.js` (+ `snap-view.css`); modify `src/main.js` (set it up with the
camera, canvas, models, plan view and sidebar), `src/sidebar.js` (the toolbar's magnet button,
beside the plan view button), `src/markups.js` (its clicks and dot drags ask `snapView.snap( event,
{ from } )` for the point, falling back to today's ground/item raycast when there's no snap).

- `snapView.snap( event, { from } )` → `{ east, north, up, kind, of }` or null; draws the glyph and
  tooltip while a tool that uses snaps is active (`snapView.setActive( on )`).
- Candidates are rebuilt lazily: on `models` change events, at most once a frame.
- A markup point placed by a snap to an item is pinned to it as today's surface clicks are (the
  existing `attach`), so a dimension to a container's corner follows the container.
- [ ] **Step 1:** Implement.
- [ ] **Step 2: UI test** `scripts/test-snaps-ui.mjs` (`"test:snaps-ui"`): place a 20 ft container
  and an excavation; in plan view, start a Dimension, hover near the container's corner: the □ glyph
  shows with "Endpoint: Shipping container (20 ft)"; click, then near the middle of the pit's edge:
  △ "Midpoint"; place it: its measured length equals the distance between the true corner and the
  true midpoint (to 1 mm); F3 off: the same hover shows no glyph and the click lands on the ground;
  F9 in plan view: a click snaps to the grid; Ctrl+click ignores snaps; F3 while typing in a note
  does nothing; the setting survives a reload. Screenshot `snaps.png`.
- [ ] **Step 3:** Run `test:snaps-ui`, then `test:markups-ui` and `test:dimensions-ui` → PASS
  unchanged. Snaps are on by default, so a click in those suites that now lands within 12 px of a
  corner would move: turn snaps off for those suites (set the remembered setting in the page before
  the app loads, `localStorage` `twin.snaps` = `off`) rather than change what they measure, and say
  so in the commit.
- [ ] **Step 4:** Commit "Build: object snaps with AutoCAD's glyphs (F3) and grid snap in plan view
  (F9), for markups".

### Task B6: The Measure tool

**Files:** create `src/measure-tool.js` (+ `measure.css`); modify `src/main.js`, `src/sidebar.js`
(a **Measure** tool at the top of the library with the markup tools, its four modes as a segmented
control in the Controls panel while it's active; M opens it).

- [ ] **Step 1:** Implement: rubber-band line drawn as the markups' lines are (`Line2`, over
  everything); points through `snapView.snap`; the card; Keep as dimension creates markups through
  the same path the Dimension tool uses (one undo step for all of a path's).
- [ ] **Step 2: UI test** `scripts/test-measure-ui.mjs` (`"test:measure-ui"`): M opens it; distance
  between two snapped corners of a placed laydown area equals its width; path over three points, then
  Backspace, then Enter; area round a flatten area by its four corners equals its area to 0.01 m²;
  offset from a pit's edge to a container's corner; Copy puts the readout on the clipboard (grant
  `clipboard-read` in the context); Keep as dimension adds a dimension that one Ctrl+Z removes; Esc;
  nothing is saved when not kept (export JSON unchanged). Works in plan view and in 3D. Screenshot.
- [ ] **Step 3:** Run it → PASS. **Step 4:** Commit "Build: a Measure tool: distance, path, area and
  offset, with snaps".

### Task B7: Linear dimensions and arrow ends in the editor; text along the line in plan

**Files:** `src/markups.js`.

- Third click of a Dimension: within 30° of the A→B line's normal, aligned (as now); otherwise
  linear, east-west if the pointer moved more north/south of A→B's middle than east/west, else
  north-south (as AutoCAD's DIMLINEAR picks). P panel: *measures* (`along the line`, `east-west`,
  `north-south`), *ends* (`ticks`, `arrows`).
- Linear: extension lines go square to the axis from A and B to the dimension line; the dimension
  line runs along the axis.
- Plan view: labels rotated along the dimension line (CSS transform from `edgeLabelPlacement`),
  never upside down.
- [ ] **Step 1:** Implement.
- [ ] **Step 2: UI test** in `test-markups-ui.mjs`, new tests only: a linear dimension of a diagonal
  pair reads only the east-west distance; changing *measures* is one undo step; arrows draw
  arrowheads (count the cone meshes); in plan view the label's rotation matches the line's angle
  (read the element's transform) and its text is upright; an old layout's dimension still saves
  without `axis`/`ends`.
- [ ] **Step 3:** `test:markups-ui`, `test:dimensions-ui` → PASS. **Step 4:** Commit "Build:
  dimensions: linear (DIMLINEAR) as well as aligned, arrow ends, text along the line in plan view".

### Task B8: Claude (MCP)

**Files:** `worker/drive/mcp.js`, `scripts/test-build-mcp.mjs`.

- `add_markup` gains `measures: 'aligned' | 'east-west' | 'north-south'` (default aligned) and
  `ends: 'ticks' | 'arrows'`; refuses `measures` on anything but a dimension, and a height with a
  linear axis.
- `get_project` lists each dimension with `measures`, its value (`measured`, as now, linear when
  linear) and `ends` when arrows.
- No separate `add_dimension` tool: `add_markup` is already the dimension tool, and one tool is
  easier for Claude to choose (tool default; say so in the tool description: "dimension: aligned or
  linear (east-west or north-south)").
- [ ] **Step 1:** Failing tests in `test-build-mcp.mjs`: a linear dimension added, listed with its
  linear value; a bad combination refused with the reason; an old dimension listed exactly as before.
- [ ] **Step 2:** Implement. **Step 3:** `npm run build:drive`, then `test:build-mcp` → PASS.
- [ ] **Step 4:** Commit "Build MCP: add_markup draws linear dimensions; get_project says what they
  measure".

### Task B9: Docs

- [ ] `docs/build.md`: a new section **Measuring and snapping** (Measure's four modes, the readout,
  Keep as dimension; the snap glyphs in a table with AutoCAD's names; F3, F9, Ctrl to ignore,
  Shift to square); in **Markups**, linear dimensions, ends, precision, text along the line in plan,
  and the MCP's `measures`/`ends`; the new test commands.
- [ ] Commit "Docs: measuring, snaps and linear dimensions".

---

## C. Sections anywhere

### What the owner gets

- **Section** tool (top of the library, with the markup tools): click A, click B (both snap), then
  click which side it looks toward. A `section` item is placed: a chain-dotted line (AutoCAD's
  section line, long dash short dash) across the site with a bold arrow at each end pointing the
  way it looks and the label (A, then B, C ... each new one the next free letter) at both ends:
  "A" and "A" read as A-A.
- Selected: dots at its ends to drag (snaps), its label and *looks* (left or right of A→B) and the
  section's depth below the lowest thing it cuts (default 2 m) in the P panel; **Open section**
  (also double-click) opens the drawing.
- **The section drawing card** (as the pit's section card: a resizable card with the SVG, pan and
  zoom, and buttons):
  - title "Section A-A", the chainage along A→B from 0 at A, horizontal scale (1:50 ... 1:1000) and
    vertical exaggeration (1, 2, 5, 10: "V 2:1") picked in the card;
  - **ground before** (the map's ground, `models.originalHeight`): a thin dashed line;
  - **ground after** (the earthworks surface, `terrain.heightAt`): a solid line, cut hatched
    between the two where it's lower, fill stippled where it's higher;
  - **excavations** it crosses: their design surface, walls, walers, struts, rakers and kickers,
    tiebacks and their bond, king posts, as the pit's own section draws them (square cuts) or cut
    obliquely (any other angle): members the line cuts as sections, ones within 0.5 m of it drawn
    as seen;
  - **trenches**: the trench's cut (its sides, floor and bedding), the pipe as a circle (an ellipse
    when cut at an angle) at its invert and crown, its size label ("300 PVC SDR 35, IE 12.45");
    the trench's shoring where it has some (boxes, rails, sheet piles as bands);
  - **manholes**: the structure from rim to base as a box or barrel, its pit;
  - **items** it crosses (containers, trailers, equipment, stockpiles): their outline from the
    ground to their height, named;
  - **level datums**: a vertical scale with the level every 1 m (or 0.5 m at 1:50), a datum line
    ("Datum EL 0.00 = site point"), each element's top and bottom levels labelled (EL), and
    chainage ticks along the bottom;
  - **Export SVG** and **Add to sheet** (D).
- Sections are saved with the layout, moved, copied, deleted, undone and locked like any item, and
  listed by Claude.

### Decisions

| What | Value | Source |
| --- | --- | --- |
| Sampling step along the line | 0.25 m, or (length / 800) when longer | tool default (the terrain's grid is 0.5 m: `CELL`) |
| "Seen" corridor | 0.5 m either side (the pit section's `NEAR`) | tool default, as `excavation-section-drawing.js` |
| Square to a pit | within 0.5° of its u or v axis | tool default: such a cut uses `sectionDrawing` itself |
| Depth below the deepest thing cut | 2 m | tool default |
| Line style | long dash 12, gap 3, dot 1, gap 3 px; arrows 14 px | tool default (ISO 128 chain line) |
| Hatches | cut: 45° lines 3 mm apart at sheet scale; fill: dots; concrete: dots and triangles; steel: solid | tool default (ISO 128-50 conventions, simplified) |

### Data shapes

- Section kind config: `{ kind: 'section', name: 'Section A-A', east, north, up: null, heading: 0,
  params: { points: [ [ e, n ], [ e, n ] ] (from the origin, as markups'), label: 'A', looks: 1 |
  -1, below: 2 } }`; `below` and `looks` saved only when not `2` and `1` (`saveSection`).
- `site-section.js`:
  - `sectionLine( a, b, looks )` → `{ a, b, length, dir, normal }` (the normal is the side it looks
    toward);
  - `siteSection( line, sources, { step } )` → the drawing, in the format `sectionDrawing` uses
    (`{ from, to, top, bottom, fills, lines, dims, labels }`, s along A→B, y the level above the site
    point) plus `datums: { levels: [ ... ], chainages: [ ... ] }` and `parts: [ { kind, name, s0,
    s1 } ]` (what it cut, for the card's list and Claude);
  - `sources` is plain data the editor gathers: `{ groundBefore( e, n ), groundAfter( e, n ), pits:
    [ { design, frame, name } ], trenches: [ { geom, params, shoring, frame, name } ], manholes: [ {
    design, frame, name } ], items: [ { name, corners: [ [ e, n ] x 4 ], base, height } ], piles: [
    { name, heightAt( e, n ) } ] }`.
  - `pitPieces( line, pit )`: transforms the line into the pit's frame (`toPit`), and either calls
    `sectionDrawing( design, { along, at, groundAt } )` (square) and shifts its s, or `obliqueCut`.
  - `trenchPieces( line, trench )`: each crossing of the line with the trench's path
    (`segmentIntersection` from `snaps.js`), at path distance s: `invertAt`, `floorAt`, `crownAt`,
    the trench's width and side slope (`trenchWidth`, its design's run), pipe `outsideWidth`; widths
    divided by `|sin θ|` (θ the angle between the line and the path), capped at 5× (a line nearly
    along a trench is flagged "cut nearly along the trench: drawn 5:1 stretched").
  - `manholePieces`, `itemPieces`: rectangles where the line crosses their plan footprint.
- `excavation-section-drawing.js` gains `obliqueCut( design, { origin, dir, from, to, groundAt } )`
  (pit frame): the design surface by `depthAt` sampled along the line; each wall where the line
  crosses its side (its band `thickness / |sin θ|` wide, from its stick-up to its toe); each member
  as a section where it crosses the vertical plane, or as seen within `NEAR`; the anchors' no-dig
  zone and the wedge as lines where the line crosses them.

### Task C1: obliqueCut (pure)

**Files:** `src/excavation-section-drawing.js`, `scripts/test-site-section.mjs`,
`"test:site-section"`.

- [ ] **Step 1: Failing tests**:
  - a 10 x 20 x 4 sloped pit: `obliqueCut` along u through the middle equals `sectionDrawing`'s
    `surface` line across (to 1e-6 after sampling both at the same s);
  - at 45° through the middle of a 10 x 10 x 3 sheet-piled pit: the two wall bands are
    `0.38 / sin 45°` wide and at the distances the geometry gives; the floor between at -3;
  - a strutted pit cut at 30° across the struts: each strut it crosses appears once as a section
    (a filled circle of the strut's size) at its level; a line clear of all members has none;
  - tiebacks: a line along a tied-back wall 3 m behind it crosses the tendons; their bond zone
    shows where the line is inside it.
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS; `test:excavation-section-ui` →
  PASS unchanged. **Step 5:** Commit "Build: a pit cut at any angle, for site sections".

### Task C2: siteSection (pure)

**Files:** create `src/site-section.js`; `scripts/test-site-section.mjs`.

- [ ] **Step 1: Failing tests**:
  - **Equal to the pit's own section:** a single 10 x 20 x 4 sheet-piled pit on flat ground, a line
    square across its middle: every fill, line and label of `siteSection` equals `sectionDrawing`'s
    shifted by the line's chainage at the pit's middle (to 1e-6).
  - Ground before and after: a stockpile's cone over flat ground; `groundAfter` higher by the cone's
    height at its middle; the fill between is one `fill` piece.
  - A trench crossed square at chainage 12: the pipe circle at the trench's invert + od/2, its
    diameter `outsideWidth`; crossed at 30°, an ellipse twice as wide; a trench path the line runs
    along within 2° gives the "nearly along" label.
  - A manhole: a box from rim to base at its plan crossing.
  - An item: a 6.1 x 2.44 x 2.59 container crossed square: a 2.44 wide, 2.59 high rectangle sitting
    on the ground, named.
  - Datums: levels every metre from the bottom (deepest - `below`) to the top, rounded; chainage
    ticks every 5 m on a 40 m line.
  - Nothing crossed: ground lines only, and `parts` empty.
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS. **Step 5:** Commit "Build: a
  section along any line through the site: ground before and after, pits, trenches, manholes and
  items".

### Task C3: The section line kind, its symbol and the card

**Files:** create `src/section-lines.js` (+ `section-lines.css`), `src/site-section-card.js`;
modify `src/main.js` (set up after earthworks, trenches and manholes, which it reads designs from:
pass `earthworks.designs`, `trenches`, `manholes` getters as `excavation-section.js` gets its own),
`src/layers.js` (a **Sections** row comes from `registerKind`'s `layer`).

- Kind registered like `markup` (`buildOnly`, `solid: false`, drawn over everything,
  `resize.fixed` dots for its two points). The next free letter: A..Z, then AA, AB ...
- The card draws the `siteSection` data as SVG in the style of the pit's section card (reuse its CSS
  classes and hatch patterns from `excavation-section.css` rather than copy them); the scale and
  exaggeration picked in the card are per viewer (localStorage, try/catch); the drawing updates when
  anything it cuts changes (listen to the same update events the pit's section card does).
- [ ] **Step 1:** Implement.
- [ ] **Step 2: UI test** `scripts/test-site-section-ui.mjs` (`"test:site-section-ui"`): place a
  shored pit (the owner's 20 x 30 x 8.5), a trench with a 300 PVC beside it, a manhole and a
  container; draw a section across all four (snaps to the pit's edge midpoint); the label is A;
  Open section: the card lists the pit, trench, manhole and container in `parts` order along the
  line; the pit's tiebacks are drawn; the pipe's label reads its size and invert; switching to 1:200
  and V 2:1 changes the SVG's viewBox as expected; drag B: the drawing updates; Ctrl+Z puts B back;
  a second section is B; delete, undo; save and reload: both sections, same JSON; an old layout
  exports byte for byte. Screenshots `site-section-plan.png`, `site-section-card.png`.
- [ ] **Step 3:** Run → PASS; then `test:excavation-section-ui` → PASS unchanged. **Step 4:**
  Commit "Build: section lines anywhere on the site (A-A), with a section drawing of what they cut".

### Task C4: Claude (MCP) and docs

- [ ] `worker/drive/mcp.js`: `get_project` lists sections (`Section A-A from (e, n) to (e, n),
  looking north-east`); `view_site` draws them as a dashed line with their letter;
  `remove_items` takes them away. No tool to add one in this plan (follow-up). Test in
  `test-build-mcp.mjs`; `build:drive`, then `test:build-mcp` → PASS.
- [ ] `docs/build.md`: a new section **Sections anywhere** (drawing one, the card, what's drawn and
  how, the scales, saving, Claude, tests); `docs/earthworks.md` "Section, quantities and checks"
  links to it.
- [ ] Commit "Build MCP and docs: section lines".

---

## D. Layers and print sheets

### What the owner gets

- **Drawing layers** in the Show panel, above today's rows:
  - one row per **kind layer** (Excavations, Trenches, Manholes, Stockpiles, Flatten areas, Laydown
    areas, Markups, Dimensions, Sections, Shoring, each library category with something placed:
    today's rows, now with a lock and a colour swatch besides the eye);
  - **your own layers** below them: **+ Layer** adds one ("Layer 1"; rename by double-click),
    each with eye, lock, colour and a delete (its items go back to no layer, one undo step);
  - the **current layer**: new markups, dimensions, sections and items go on it (a radio beside
    each user layer; "none" by default).
- **Assigning:** the P panel's top folder gets a **layer** dropdown for anything placed; with
  several selected, *N items* sets them all (one undo step).
- **On/off:** a layer off hides everything on it, as the eye does now (not drawn, clicked or bumped
  into). An item shows only if its kind row and its own layer (if any) are both on.
- **Lock:** a locked layer's items can't be selected (click, Shift+click, box, Ctrl+A pass them by),
  moved, deleted, cut or pasted over; they're drawn greyed (60 % opacity on their outline and
  labels; models unchanged). This is a different thing from locking an item (that keeps it
  selectable): the docs say so side by side.
- **Colour:** markups, dimensions and section lines on a layer, and every item's selection outline
  and plan-view footprint outline, take the layer's colour when their own colour is *by layer*
  (the markup colour dropdown gains *By layer*, the default for new markups on a user layer;
  existing markups keep theirs).
- **Saved:** user layers (name, colour, on/off, locked, which is current) and kind layers' locks are
  part of the project (a layout extra), so a share link shows the drawing as its author set it up.
  Kind layers' eyes stay per viewer, as today (they're how each viewer looks at the site).
- **Drawing settings** (a small folder at the bottom of the Show panel): dimension precision (0.1,
  0.01, 0.001 m), saved in the layout extra.
- **Print sheet** (Print button on the toolbar, or Ctrl/Cmd+P while the editor has focus, which
  opens it instead of the browser's print):
  - set-up card: paper (A3, A1, Arch D, Tabloid; landscape or portrait), scale (1:50, 1:100, 1:200,
    1:500, 1:1000), title block fields (project, drawing title, drawing number, sheet *n* of *m*,
    drawn by, checked by, date (today by default), revision, notes), and what goes on it (plan; plan
    and sections; which sections);
  - the viewport: in plan view, the sheet's printable area shows as a frame on the plan at the chosen
    scale; drag it to move it, and turn it with the knob (north stays up by default; a turned sheet
    gets a north arrow pointing the true way);
  - preview: the sheet as it'll print, in the card;
  - **Export PDF** downloads `<project> - <drawing number>.pdf`: vector title block, frame, grid,
    scale bar, north arrow, markups, dimensions, section lines, item and pit outlines and section
    drawings, over the plan view rendered as an image at 200 dpi (capped by the GPU's largest
    texture: then tiled with `camera.setViewOffset`);
  - several sheets: **Add sheet** keeps the set-up as sheet 1 of 2 ... in the layout extra, and
    Export PDF writes them all as one PDF, one page each.

### Decisions

| What | Value | Source |
| --- | --- | --- |
| Paper sizes (mm) | A3 420 x 297, A1 841 x 594, Arch D 914.4 x 609.6 (36 x 24 in), Tabloid 431.8 x 279.4 (11 x 17 in) | ISO 216; ANSI/ASME Y14.1 (Arch D: the architectural series) |
| Margins | 10 mm all round (A3, Tabloid), 20 mm left binding edge and 10 mm others (A1, Arch D) | ISO 5457 (drawing sheet frame: 20 mm filing margin, 10 mm others); tool default for the small sheets' left |
| Title block | bottom right, 180 mm wide (ISO 7200's 180 mm maximum), rows for the fields above | ISO 7200 (fields), tool default (layout) |
| Raster | 200 dpi plan image, ≤ the GPU's `maxTextureSize` per tile | tool default |
| Line weights | frame 0.7 mm, title block 0.5 / 0.25 mm, dimensions 0.25 mm, section lines 0.5 mm, grid 0.13 mm | ISO 128-20 line widths, simplified |
| Fonts | Helvetica (a PDF standard font: no embedding needed) | tool default |
| PDF library | `pdf-lib` 1.17 (MIT), already in `devDependencies`; moved to `dependencies`, dynamically imported | tool default (pure JS, works in the browser and Node, so the PDF can be tested in Node) |

Why not the browser's print (print CSS): its scale depends on the browser's margins and "fit to
page", so 1:100 wouldn't be 1:100; a PDF made by the app is exact and the same on every machine.

### Data shapes

- Layout extra `cadLayers` (saved only when there's a user layer, a kind lock or a drawing
  setting):
  `{ layers: [ { id, name, colour, shown: true, locked: false } ], current: id | null, kindLocks:
  [ 'Excavations', ... ], precision: 0.1 }` with `shown`/`locked`/`precision` left out at their
  defaults.
- Item config: `layer: id`, saved only when set (`models.toConfig`, as `locked`); an id not in the
  list loads as no layer.
- Markup params: `colour: 'layer'` (by layer) added to `COLOURS`' names; saved as is.
- Layout extra `sheets`: `[ { paper, landscape, scale, centre: [ e, n ], turn, title: { project,
  drawing, number, drawnBy, checkedBy, date, revision, notes }, sections: [ label, ... ] } ]`, left
  out when empty.
- `cad-layers.js`: `normaliseLayers( data )`, `saveLayers( state )`, `itemShown( item, state,
  kindShown )`, `itemLocked( item, state, kindOf )`, `layerColour( item, state )`, `addLayer`,
  `removeLayer( state, id )` → `{ state, freed: [ item ids ] }`.
- `print-sheet.js`: `PAPERS`, `SCALES`, `sheetLayout( sheet )` → `{ width, height (mm), frame,
  viewport: { x, y, w, h (mm) }, ground: { width, height (m) }, titleBlock: [ { text, x, y, size,
  bold } ], lines: [ { points (mm), width, dash } ] }`; `groundToSheet( sheet, e, n )` → mm;
  `northArrow( sheet )`; `scaleBarMm( scale )` (a bar of whole metres about 50-100 mm long:
  `plan-grid.js` `scaleBar` reused with mm per metre).
- `pdf-sheet.js`: `sheetPdf( pages, { PDFDocument, StandardFonts, rgb } )` → bytes; the pdf-lib
  objects are passed in, so the module has no import of its own and Node tests pass the real ones.

### Task D1: cad-layers.js (pure)

**Files:** create `src/cad-layers.js`, `scripts/test-cad-layers.mjs`, `"test:cad-layers"`.

- [ ] **Step 1: Failing tests**: a state with two layers normalises and saves the same, leaving out
  defaults; an empty state saves `null` (no extra); an item on a hidden layer isn't shown even when
  its kind row is on; an item on a locked layer, or of a locked kind, is locked; an unknown layer id
  is no layer; removing a layer frees its items; `layerColour` for a `'layer'`-coloured markup is the
  layer's, else its own.
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS. **Step 5:** Commit "Build: drawing
  layers as pure state: shown, locked, colour, current".

### Task D2: Layers in the editor

**Files:** `src/layers.js`, `src/sidebar.js` (`selectable()` and every pick filter ask
`cadLayers.itemLocked( entry )`; paste and Ctrl+A skip locked layers), `src/models.js` (`layer` in
`toConfig`/load, as `locked`), `src/markups.js` and `src/section-lines.js` (by-layer colour),
`src/placement.js` (the *layer* dropdown), `src/layout.js` (register the `cadLayers` extra),
`worker/drive/mcp.js` (`get_project` gives each item's `layer` name; lists the layers;
`move_item`/`remove_items` refuse items on a locked layer, as they refuse locked items).

- [ ] **Step 1:** Implement.
- [ ] **Step 2: UI test** `scripts/test-cad-layers-ui.mjs` (`"test:cad-layers-ui"`): add a layer
  "Existing services", make it current, draw two dimensions and a section: they're on it; colour it
  green: the by-layer dimensions turn green, a red note doesn't; turn it off: they're hidden and
  can't be clicked; on, lock it: click, box and Ctrl+A don't select them, a paste over doesn't move
  them, they're greyed; the Locked items count (item lock) is unaffected; put a container on it
  from the P panel (one undo step); delete the layer: items back to no layer, one undo step brings it
  back; kind lock on Excavations: a pit can't be selected; save, reload, share link (read-only) shows
  the layer off as saved; an old layout exports byte for byte. Screenshot.
- [ ] **Step 3:** Run it; then `test:lock-ui`, `test:markups-ui`, `test:multiselect-ui` → PASS
  unchanged; `build:drive`, `test:build-mcp` with a new test for `layer` and the refusal → PASS.
- [ ] **Step 4:** Commit "Build: drawing layers: on/off, lock, colour and a current layer, saved with
  the project".

### Task D3: Drawing settings: dimension precision

- [ ] Wire `cadLayers.precision` into `formatLength` for markups and the Measure card; test in
  `test-cad-layers-ui.mjs` (0.01 m shows 24.57 m; old layouts still 24.6 m). Commit "Build: drawing
  settings: dimension precision".

### Task D4: print-sheet.js and pdf-sheet.js (pure)

**Files:** create `src/print-sheet.js`, `src/pdf-sheet.js`, `scripts/test-print-sheet.mjs`,
`"test:print-sheet"`; `package.json`: move `pdf-lib` to `dependencies` (same version; check
`package-lock.json` changes only by moving it).

- [ ] **Step 1: Failing tests**:
  - A3 landscape at 1:100: 420 x 297 mm; the viewport (inside the frame, above or left of the title
    block as laid out) covers `w / 10` m by `h / 10` m of ground; `groundToSheet` of the centre is the
    viewport's centre, and of a point 10 m east, 100 mm to the right.
  - A1 at 1:200: the 20 mm binding margin on the left.
  - Arch D 914.4 x 609.6 and Tabloid 431.8 x 279.4 exactly.
  - The scale bar at 1:100 is a whole number of metres between 50 and 100 mm.
  - A turned sheet (30°): the north arrow points 30° anticlockwise of up.
  - `sheetPdf` (with the real pdf-lib): a two-page PDF; reload it with `PDFDocument.load`: page 1
    is 1190.55 x 841.89 pt (A3 landscape, 1 mm = 72 / 25.4 pt, to 0.01); its content stream (read
    with pdf-lib's low-level API, or by inflating the stream with `node:zlib`) contains the title
    block's strings and a grid line pair 10 m apart on the ground drawn 283.46 pt apart (100 mm) at
    1:100.
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS. **Step 5:** Commit "Build: print
  sheets at a true scale with an ISO title block, written as a PDF".

### Task D5: The print view in the editor

**Files:** create `src/print-view.js` (+ `print-view.css`); modify `src/main.js`, `src/sidebar.js`
(the Print button), `src/plan-view.js` (draw the sheet's viewport frame on the plan, draggable, with
a turn knob; an `renderAt( frame, pixels )` that renders the plan view off screen at an exact
orthographic frame: `orthoFrame` with the sheet's ground size, tiled with `setViewOffset` when it's
bigger than `renderer.capabilities.maxTextureSize`), `src/layout.js` (the `sheets` extra).

- Vector layers for the PDF come from data, not the screen: markups and dimensions (their points
  and text), section lines, pit outlines (`outlines( geom )`), trench paths and widths, manhole and
  item footprints, the grid; drawn with their layer's colour and line weights; hidden layers left
  out. Sections on the sheet: `siteSection` data scaled to the sheet's scale (or the next one that
  fits beside the plan), titled "Section A-A 1:100".
- Ctrl/Cmd+P: preventDefault only while the editor (build mode) has focus and nothing is typed in.
- [ ] **Step 1:** Implement.
- [ ] **Step 2: UI test** `scripts/test-print-sheet-ui.mjs` (`"test:print-sheet-ui"`): open Print,
  pick A3 landscape 1:200, type the title fields; the frame on the plan is `(420 - margins) x ...`
  mm × 0.2 m/mm of ground (measure it with the Measure tool between its corners, snapped); drag it;
  add the section A-A from C's fixture; Export PDF: catch the download, load it with pdf-lib in Node:
  one page, A3 landscape, the title strings in it, an image XObject (the plan) and the section's
  title; Add sheet, A1 1:500: two pages; settings saved and reloaded; Ctrl+P opens the card instead
  of the browser's dialog; an old layout exports byte for byte. Screenshot of the preview.
- [ ] **Step 3:** Run it → PASS; `test:plan-view-ui` → PASS unchanged. **Step 4:** Commit "Build:
  print sheets: plan view at 1:50 to 1:1000 in a title block, with sections, as a PDF at A3, A1,
  Arch D or Tabloid".

### Task D6: Docs

- [ ] `docs/build.md`: **Drawing layers** (kind and your own layers; on/off, lock vs. item lock,
  colour by layer, current layer, what's saved and what's per viewer; Claude) and **Print sheets**
  (papers, scales, the title block, the viewport, sections on the sheet, the PDF and why it isn't
  the browser's print; tests).
- [ ] Commit "Docs: drawing layers and print sheets".

---

## Finishing

- [ ] Run once each, one at a time, ports in 7800-7899:
  - Node: `test:excavation`, `test:shoring`, `test:trench`, `test:trench-shoring`, `test:manhole`,
    `test:plan-grid`, `test:polygon-edit`, `test:markups`, `test:snaps`, `test:measure`,
    `test:site-section`, `test:cad-layers`, `test:print-sheet`;
  - UI: `test:bracing-ui`, `test:shoring-ui`, `test:excavation-ui`, `test:excavation-section-ui`,
    `test:trench-ui`, `test:markups-ui`, `test:dimensions-ui`, `test:plan-view-ui`, `test:lock-ui`,
    `test:multiselect-ui`, `test:snaps-ui`, `test:measure-ui`, `test:site-section-ui`,
    `test:cad-layers-ui`, `test:print-sheet-ui`, `test:build-ui`;
  - `npm run build:drive`, then `test:build-mcp`.

  Stop every server and browser you started, by PID.
- [ ] Screenshots for the owner: the owner's 20 x 30 x 8.5 pit before (from `main`) and after, a
  dimensioned plan with snap glyphs, the Measure card, a section A-A through a pit, a trench and a
  manhole, the Show panel with drawing layers, and an exported A3 sheet (rendered from the PDF's
  first page with Chromium's PDF viewer or `pdf-lib` + a canvas).
- [ ] No push. Hand over the branch.

## Follow-ups (not in this plan)

- The trench's and the manhole's sheet-pile levels to the pit rule (they keep 1.5 m / 3 m here),
  once the owner says whether narrow runs want it too.
- An `add_section` MCP tool, and `add_markup` for areas and chains of dimensions.
- Angular and radial dimensions; dimension styles (text height, arrow size) per layer.
- Typed polar input (`@12.5<30`) and ortho (F8) for drawing tools.
- DXF export of the plan (the vector data D5 already gathers is most of a DXF writer's input).
- A tieback easement drawn on the plan as a hatched band to the property line, once projects have
  property lines.

## Self-review

- Every part of the computed task is covered: A (tiebacks by default for wide pits, struts only
  across narrow pits at 12 m with lighter spacing, king posts past 15 m, corner braces only where
  strutted, tiebacks kept, encroachment note, no-room-for-tiebacks to rakers, explicit choices kept,
  `'auto'` pits change on purpose with the moved tests listed, every number sourced or "tool
  default"); B (Measure's four modes, snaps with glyphs and F3/F9 checked against keys in use,
  persistent aligned/linear dimensions and leaders, editable, undoable, plan and 3D, saved only when
  present, MCP); C (two-click section line with arrows and A-A, the 2D drawing with ground before and
  after, pits and shoring, trenches and pipes, manholes and items, datums and scales, reusing
  `sectionDrawing`, persistent and movable); D (kind and user layers with on/off, lock, colour, items
  and markups and dimensions assigned, print sheet at the five scales with a title block, north
  arrow, sections, PDF at A3/A1/Arch D/Tabloid with `pdf-lib` from `package.json`).
- Formwork and rebar: not touched.
- Old saves: every new key and extra is left out at its default; each part has a byte-for-byte check.
