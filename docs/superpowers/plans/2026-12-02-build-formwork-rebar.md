# Build: formwork and rebar: implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**The ask** (the site superintendent, who uses AutoCAD every day): "I kind of want to make this into
an engineering-esque thing that you can plan out jobs with. The manhole piping one was good, and the
shoring is good. I think formwork and rebar might be another good one." For a first version they
picked all four of:
1. **Footings & walls:** strip and pad footings and walls, in gang forms or job-built ply forms with
   walers, ties and kickers; concrete volume and form area.
2. **Slabs & shoring:** suspended slab forms on post shores or frames with beams and joists,
   reshoring; form area and shore count.
3. **Rebar & schedule:** bars in the pour at real sizes and spacing (top and bottom mats, dowels,
   stirrups and ties), cover checks, and a bar list with mass.
4. **Columns:** square and round column forms with clamps, and their cages.

**Goal:** a **Concrete** set of tools: a pour is placed, drawn at real size in 3D with the
formwork a crew would build for it and the bars a rodbuster would place in it, and its P panel
says what it takes: concrete to order, form contact area, studs, walers, ties, shores and clamps,
the pressure the forms are laid out for, rebar mass by size and a bar list, with honest flags
and sources where something won't work.

- **Four new kinds**, each with its tool card, P panel, readouts and flags:
  - **`footing`**: a strip footing along a path (open, or round a loop), or a pad footing. Formed
    with lumber side boards on stakes, ply forms with studs and walers, or cast against the earth.
  - **`concrete-wall`**: a wall along a path, standing on the ground, at a level, or on a strip
    footing it's drawn over (then dowelled into it). Job-built ply forms (studs, double walers,
    snap, coil or she-bolt ties, kickers and pipe braces), hand-set panels, or crane-set gang
    panels.
  - **`slab`**: a suspended slab: an outline at a soffit level, a thickness, optional drop panels,
    on post shores (steel or aluminium) or frame towers, with aluminium or timber beams and joists
    under a ply deck, edge forms, and reshores for the levels below. Or a slab on grade (edge forms
    only).
  - **`column`**: square, rectangular or round, in job-built ply with steel clamps, steel modular
    forms, a fibre tube or a round steel form; braced; standing on the ground, at a level or on a
    pad footing (then dowelled into it).
- **Stages.** Each pour shows one stage, picked in its P panel: **bars** (the cage or mats, no
  forms), **formed** (forms and bars: the default), **poured** (forms and concrete), **stripped**
  (concrete only, and a slab's reshores). And the Show panel gets **Formwork** and **Rebar** rows,
  to hide all of either at once.
- **MCP:** one new tool, `add_concrete`, and `get_project` and `view_site` report the pours.
- **Docs:** a new `docs/concrete.md`; `docs/build.md` gets the tools and the MCP tool.

**Architecture:** as the trench, manhole and shoring work did it: design in pure modules, drawing
in the editor's.
- **Pure: no three.js, no DOM.** The Worker and the Node tests import these.
  - `src/concrete-sizes.js` (new, a leaf): units, the concrete (f'c, exposure classes and their
    minimums, unit weight, waste), the lumber, plywood, ties, form panels, braces, shoring beams,
    shores, frames, clamps and tubes as sold, the three-span beam rules, and the steps sizes are
    rounded down to.
  - `src/form-pressure.js` (new): the fresh concrete's lateral pressure (ACI 347 / CSA S269.3),
    its coefficients, and the fastest pour a form takes (the inverse).
  - `src/rebar-sizes.js` (new, a leaf): bars in both systems (10M-55M, #3-#18), soft conversions,
    hooks and bends, stock lengths, cover by exposure, and development, lap, hook and compression
    lengths in both codes.
  - `src/concrete-design.js` (new): each kind's params (defaults, normalise, save), its shape
    (outline, levels, volume, form contact area), labels and the links (a wall or column on a
    footing), and its non-formwork flags.
  - `src/formwork-design.js` (new): the forms for footings, walls and columns: spacing from the
    pressure, members laid out, quantities, summary, flags.
  - `src/falsework-design.js` (new): a slab's deck, joists, stringers, shores or frames, edge forms
    and reshores.
  - `src/rebar-design.js` (new): the bars in each kind, marks, the bar list, mass, and the cover
    and detailing checks.
- **Editor (three.js):**
  - `src/concrete-models.js` (new): the members at real size (ply faces, studs, walers, ties with
    their cones, kickers, stakes, pipe braces, panels, aluminium and timber beams, post shores,
    frames, clamps, tubes, bars, chairs), merged per paint with `Parts` from `shoring-models.js`.
  - `src/formwork-runs.js` (new): a form or falsework plan's `members` into `Parts`.
  - `src/rebar-runs.js` (new): a rebar plan's bars and chairs into `Parts`.
  - `src/concrete.js` (new): `setUpConcrete`, the four kinds, their tools, P panels, readouts,
    levels and links, the stages, the Show panel rows, and `window.twin.concrete` for tests.
  - `src/bar-list-card.js` and `src/concrete.css` (new): the bar list card, with Copy as CSV.
  - `src/earthworks.js`: sets the concrete up after the manholes (a few lines), so it has the
    terrain (the ground under a footing, dug or not, and under each shore) and the layers.
- **Worker:** `worker/drive/mcp.js`.

**Tech Stack:** vanilla JS modules, three.js, node:test, Playwright (`scripts/test-*.mjs`), the
Cloudflare Worker (`worker/drive/mcp.js`).

**Out of scope:**
- **No structural design.** Nothing sizes a footing for bearing, a wall or slab for its loads, or a
  column for its axial load. The bars are what the person enters (or a typical default), checked
  only against detailing rules (cover, spacing, minimums, laps, embedment). Every P panel and MCP
  reply says so.
- **No formwork engineering sign-off.** The form and falsework layouts use the standard
  three-span checks and published capacities, marked "verify"; WorkSafeBC and CSA S269.1 want
  falsework (and formwork over set limits) designed by a professional engineer, and the flags say
  so.
- **No digging.** A footing sits on the ground under it, which is the floor of a pit or trench if
  one's been dug there (the Excavation and Trench tools); it doesn't dig its own. (A "Dig for it"
  action is a follow-up.)
- **No beams, stairs, slab-on-grade joints, post-tensioning, embeds, sleeves or blockouts.**
- **No CAD features.** Measuring, sections, layers and print sheets are being built at the same
  time by another workflow: nothing here builds or changes them. The concrete's outlines show in the
  existing plan view as anything placed does.
- **No changes to the excavation's shoring.** See Follow-ups for the owner's note about it.
- **No new library pieces** (`procedural.js` is untouched) and no changes to `sidebar.js` (the tools
  use `addTool` as the trench and manhole do).

## Global Constraints

- **Old saves.** Every project saved before this work loads and saves byte for byte: no existing
  kind's params, `save`, `normalize` or drawing changes.
  - The four kinds are new; each saves its points always and every other key only where it
    differs from what its absence means (`defaultsFor( kind, params )`). A pour placed by its tool
    saves only its points (or its size), its label and its shape where those aren't the defaults.
  - Section 1 writes a fixture of saved pours as literal JSON (`scripts/test-concrete.mjs`,
    `SAVED`). From then on it's the format's contract: Sections 2 and 3 add keys (slabs, columns,
    rebar) whose absence means what the fixture's pours already are, and the fixture must keep
    round-tripping at every commit.
  - These suites must pass unchanged at every commit that touches a file they cover: `npm run
    test:trench`, `test:manhole`, `test:trench-shoring`, `test:excavation`, `test:shoring`
    (Node); `test:trench-ui` and `test:excavation-ui` (against `scripts/test-excavation-old.json`)
    when `src/earthworks.js` changes; `test:build-mcp` when `worker/drive/mcp.js` changes, its old
    expectations unchanged.
- **Merging with the CAD workflow.** It's working at the same time in another worktree, on the
  plan view, measuring, sections, layers and print sheets. To merge cleanly:
  - Everything new goes in new files (listed under Architecture).
  - Shared files get small, self-contained blocks, each with its own comment and nothing
    reformatted round it:
    - `src/earthworks.js`: one import, one `setUpConcrete( … )` block after the manholes', one key
      added to the `window.twin` `Object.assign`.
    - `package.json`: three script lines, together, right after `"test:manhole"`.
    - `worker/drive/mcp.js`: its imports, one `TOOLS` entry after `add_manhole`, one branch each in
      `describe` and `shapeOf`, one `COLOURS` key, and the new function after `addManhole`.
    - `docs/build.md`: one paragraph in the tools section and one MCP bullet.
  - Not touched: `src/sidebar.js`, `src/procedural.js`, `src/plan-view.js`, `src/layers.js`,
    `src/handles.js`, `src/polygon-edit.js`, `src/kinds.js`, `src/main.js`.
  - If a merge does conflict in one of the blocks above, keep both sides' lines.
- **Frames, levels, points:** as the trenches plan has them.
  - A pour's frame is (u, v) from its origin as if it faced north: u to its right (east at heading
    0), v ahead (north). A path or outline is `points: [ [ u, v ], … ]` in it, as a trench's and a
    shaped flatten area's are.
  - Drawn in its group: `x = u`, `z = −v`, `y` up from the item's `state.up` (the editor moves the
    content to its levels, as `manholes.js`'s `design.place` does).
  - Levels are metres above the project's site point.
- **Sources.** Every new constant carries one in its comment, the docs' tables say which, and every
  flag carries one in `source`. Where the builder can't read the source's own table, the figure here
  stands with "(verify)" in its comment, and `docs/concrete.md` lists it under "To check".
  - `[A23.1]` CSA A23.1-19, Concrete materials and methods of concrete construction (exposure
    classes Table 1, durability Table 2, cover Table 17, hooks and bends Table 16, bar spacing
    6.6.5).
  - `[A23.3]` CSA A23.3-19, Design of concrete structures (development and splices clause 12,
    minimum reinforcement 7.8, 10.9 and 14.1.8, ties 7.6).
  - `[G30.18]` CSA G30.18, carbon-steel bars (sizes, areas, masses; grade 400R/400W).
  - `[S269.1]` CSA S269.1-16, Falsework and formwork. `[S269.3]` CSA S269.3-M92 (R2013),
    Concrete formwork.
  - `[P20]` WorkSafeBC OHS Regulation Part 20, the formwork and falsework sections, and `[P11]` its
    Part 11 (fall protection). **The builder reads the Regulation and quotes the section numbers;
    until then a flag says "WorkSafeBC Part 20 (formwork and falsework)", never a guessed
    number.**
  - `[ACI347]` ACI 347R-14, Guide to Formwork for Concrete (lateral pressure, loads, bracing).
    `[ACI347.2]` ACI 347.2R-17, shoring and reshoring of multistory buildings.
  - `[ACI318]` ACI 318-19 (cover 20.5.1.3, development 25.4, splices 25.5, hooks 25.3, ties 25.7,
    minimums 7.6, 8.6, 10.6, 11.6). `[SP66]` ACI SP-66 / ACI 315, the detailing manual.
    `[CRSI]` CRSI Manual of Standard Practice and Placing Reinforcing Bars. `[RSIC]` the RSIC
    Manual of Standard Practice (Canada).
  - `[APA]` APA Concrete Forming (V345): Plyform's design values and method. `[NDS]` the AWC NDS
    Supplement (lumber design values). `[SP4]` ACI SP-4, Formwork for Concrete (the three-span
    method).
  - `makers' data` for figures from suppliers' catalogues, and **tool default** for every value no
    source sets.
- **Planning aid:** every P panel's notes and every MCP reply say it, in the trench's words, plus:
  > Forms and shores laid out from typical capacities and the standard three-span checks; the
  > formwork and falsework actually built are to a professional engineer's design where WorkSafeBC
  > Part 20 and CSA S269.1 require one, and the reinforcement is the structural engineer's: this
  > only checks how it's detailed.
- **Units.** Metric stored and shown first, imperial beside it where a crew orders in it (yd³, ft²,
  lb, the bar's # size, inches for spacing). `code: 'aci'` shows the bars as #, but every length
  is still stored in metres.
- **Style:**
  - Tabs, spaces inside parentheses and brackets, and plain-English comments that say what things
    are.
  - Read the neighbouring code first: match `trench-design.js` and `shoring-sizes.js` for the pure
    modules, `manholes.js` and `trenches.js` for the editor, `trench-profile-card.js` for the card.
  - Units in names only where the codebase has them (`FT`, `INCH`).
- **Tests:**
  - Node suites run freely. Run the UI suites one at a time, never in parallel.
  - Set `TEST_VITE_PORT`, `TEST_BUILD_MCP_PORT`, `TEST_BUILD_MCP_SALES_PORT`,
    `TEST_BUILD_WORKER_PORT`, `TEST_BUILD_WORKER_HIDDEN_PORT`, `TEST_BUILD_UI_PORT` and
    `TEST_BUILD_UI_HIDDEN_PORT` (and any other port a suite reads) to free ports in the range the
    run is given (**7900-7999** for the run that wrote this plan; another workflow uses 7800-7899).
  - `test:build-mcp` needs `npm run build:drive` first.
  - Stop only the Vite, wrangler and Chromium this run started, by PID. Never `pkill -f vite`. Don't
    edit files while a Vite this run started is serving them.
  - Chromium: launch with `--use-gl=angle --use-angle=swiftshader --enable-unsafe-swiftshader`. The
    app runs without Google tiles, on flat placeholder ground (drive it as
    `scripts/test-trench-ui.mjs` and `scripts/test-excavation-ui.mjs` do).
  - `TEST_SCREENSHOTS=<folder>` saves pictures.
- **Repo hygiene:**
  - `node_modules` is a symlink to the main checkout's
    (`ln -s /home/user/Neptune-digital-twin/node_modules node_modules`), untracked, never committed.
- **Commits:**
  - One per task, or per step where marked.
  - Every message ends with the session's two attribution lines.
  - Never push.
  - Commit before any long test run: the container can restart.

## Decisions (left to the builder)

Real members at real sizes, and the tables behind the limits. "Verify" means: before coding the
constant, read the source's own table, and use its figure if it differs from the one here (note
it in the comment). The worked numbers in the tests below come from these figures; if a verified
figure changes one, change the test's number with it and say so in the commit.

### Concrete

| What | Value | Source | Where |
| --- | --- | --- | --- |
| Specified strength f'c | 20, 25, 30, 32, 35, 40, 45, 50 MPa (2900 to 7250 psi); default **25** (30 for a slab or column) | tool default | `FC` |
| Exposure classes | N, F-2, F-1, S-3, S-2, S-1, C-4, C-3, C-2, C-1, C-XL (A23.1 Table 1). Default: footing N, wall F-2, slab N, column N | [A23.1] Table 1; tool default | `EXPOSURES` |
| Least f'c for the class (verify) | C-XL 50 (56 d), C-1 35 (56 d), C-2 32, C-3 30, C-4 25, F-1 30, F-2 25, S-1 35 (56 d), S-2 32 (56 d), S-3 30 (56 d), N none | [A23.1] Table 2 | `EXPOSURES[ c ].fc`; flag `fc-low` |
| Unit weight | 2400 kg/m³ normal density (1800 to 2500); a slab's dead load 24 kN/m³ × density / 2400 (reinforced, rounded; ACI 347's 150 pcf is 23.6) | tool default; [ACI347] | `DENSITY`, `slabDeadLoad` |
| Waste over the neat volume | 5 %, cast against earth 10 % (a footing with `forms: 'earth'`); 0 to 25 | tool default | `WASTE` |
| Order rounding | the neat volume plus waste, up to the next 0.25 m³ (yd³ shown beside it, 1 yd³ = 0.764555 m³) | tool default (ready-mix batching) | `orderOf` |
| Max aggregate | 20 mm (3/4 in); 10 to 40 | tool default | `AGGREGATE` |

### Formwork pressure (`src/form-pressure.js`)

| What | Value | Source |
| --- | --- | --- |
| Walls, R ≤ 2.1 m/h and placed ≤ 4.2 m deep | p = Cw Cc [ 7.2 + 785 R / ( T + 17.8 ) ] kPa | [ACI347] 4.2.2.1; [S269.3] (verify it matches) |
| Walls, R ≤ 2.1 m/h deeper than 4.2 m, and all walls with 2.1 < R ≤ 4.5 m/h | p = Cw Cc [ 7.2 + 1156 / ( T + 17.8 ) + 244 R / ( T + 17.8 ) ] kPa | [ACI347] |
| Columns (no plan dimension over 2 m) | the first formula, at any R | [ACI347] |
| Least | 30 Cw kPa | [ACI347] |
| Most, and always for walls with R > 4.5 m/h, self-consolidating concrete, a pump from the bottom, slump over 175 mm, or vibration deeper than 1.2 m | the full liquid head ρ g h | [ACI347] |
| Cw (unit weight) | ρ < 2240: 0.5 ( 1 + ρ / 2320 ), at least 0.80; 2240 to 2400: 1.0; over 2400: ρ / 2320 | [ACI347] Table 4.2.2.1b |
| Cc (chemistry) | GU, HE, MS, HS without retarder: 1.0; with a retarder, or a blend under 70 % slag or 40 % fly ash: 1.2; a blend with a retarder, or over 70 % slag or 40 % fly ash: 1.4 | [ACI347] Table 4.2.2.1c, with A23.1's cement names |
| Defaults | R 1.5 m/h, T 10 °C (a BC spring or fall pour), GU no retarder, placed from the top. Columns: full head (placed fast) | tool default |

### Sheathing and lumber

| What | Value | Source | Where |
| --- | --- | --- | --- |
| Plyform Class I, 3/4 in (19 mm), strength axis across the supports (verify) | Fb 1930 psi, E 1,650,000 psi, rolling shear 72 psi; per foot of width S 0.455 in³, I 0.199 in⁴, Ib/Q 7.187 in² | [APA] V345 | `PLY.plyform` |
| Douglas fir form ply 18.5 mm (CSA O121), the same figures until verified | as Plyform | [APA], CSA O121 (verify) | `PLY.formply` |
| Sheets | 1.22 × 2.44 m (4 × 8 ft) | | `SHEET_SIZE` |
| Lumber, S-P-F No.1/No.2 (verify) | Fb 875 psi, Fv 135 psi, E 1,400,000 psi; CD 1.25 (formwork's 7-day load); CF 2x4 1.5, 2x6 1.3, 2x8 1.2, 2x10 1.1, 2x12 1.0; Cr 1.15 for studs and joists (repetitive), not walers | [NDS] Table 4A | `LUMBER`, `lumberMember` |
| Dressed sizes | 2x4 38 × 89, 2x6 38 × 140, 2x8 38 × 184, 2x10 38 × 235, 2x12 38 × 286 mm | | `LUMBER` |
| Three or more equal spans, uniform load w | bending M = w L² / 10; shear V = 0.6 w L, on the clear span (ply: less the support's 38 mm; lumber: less 2d, the load within d of each support left out); deflection Δ = w L⁴ / ( 145 E I ) ≤ L / 360 | [SP4], [APA] | `spanLimit( w, member )` |
| Spacing steps (each rounded down to the largest step within its limit) | studs 8, 10, 12, 16, 24 in; walers 12, 18, 24, 30, 36 in; ties 12, 16, 24, 32, 36, 48 in; clamps 6, 8, 12, 16, 18, 24 in; joists 12, 16, 24 in; stringers 0.9, 1.2, 1.5, 1.8, 2.1, 2.4, 3.0 m; shores 0.9, 1.2, 1.5, 1.8, 2.1, 2.4 m | tool default (4 × 8 sheet modules) | `STEPS` |
| First and last waler | the bottom one 0.15 m up, the top one within 0.3 m of the top | tool default | `WALER_ENDS` |

### Ties (verify every one: makers' data at ACI 347's 2:1 factor)

| Tie | Safe working load | Where |
| --- | --- | --- |
| Standard snap tie | 10.0 kN (2,250 lb) | `TIES.snap` |
| Heavy snap tie | 14.9 kN (3,350 lb) | `TIES[ 'snap-heavy' ]` |
| 1/2 in coil tie (two-strut) | 26.7 kN (6,000 lb) | `TIES.coil` |
| 3/4 in she-bolt | 40.0 kN (9,000 lb) | `TIES[ 'she-bolt' ]` |
| 15 mm tie rod (gang panels) | 90 kN | `TIES.rod` |

Each tie's breakback or cone is drawn, and its form-face hole counted for patching.

### Wall form systems

| System | What's drawn | Spacing | Source |
| --- | --- | --- | --- |
| `job-built` | ply both faces; vertical studs (2x4 or 2x6) at the stud spacing; double horizontal walers (2x4 or 2x6) at the waler spacing; ties through at each waler row at the tie spacing; a 2x4 kicker cleat along the foot both sides; pipe braces one side | ply span → studs; stud span → walers; the smaller of waler span and tie capacity → ties | [SP4], [APA], [NDS]; makers' data for ties |
| `hand-set` | modular aluminium panels 0.61 m (2 ft) wide by 2.44 m (8 ft) and 1.22 m (4 ft) tall, fillers at the ends; panel ties at the joints | rated **50 kPa** (1,050 psf) with ties every 0.61 m along and up (about 18.6 kN each at the rating) | makers' data (verify), tool default |
| `gang` | crane-set steel-framed panels 2.4 m wide, 2.7 m and 1.2 m tall; tie rods through the panels | rated **80 kPa** with 15 mm rods every 0.9 m along and 1.2 m up (86 kN each at the rating) | makers' data (verify), tool default |
| Panel walls past their rating | flagged, with the fastest pour rate the panels take at that height and temperature (`maxRate`) | | [ACI347] |
| Pipe braces (push-pull props) | one side (the right of the path unless set), at 60° to the ground, fixed at 2/3 of the height; spacing from the larger of 1.46 kN/m at the top (100 lb/ft) and a 0.72 kPa (15 psf) wind, each taken to the brace's head by moments about the wall's foot; each brace carrying 10 kN along it (5 kN across at 60°); at most 3 m apart, rounded down to 0.3 m | [ACI347] 4.3 (lateral loads), makers' data for the prop (verify) |
| Walls 1.2 m tall or less | no braces: kickers and stakes at 1.2 m (4 ft) | tool default |

### Footing forms

| `forms` | What's drawn | Source |
| --- | --- | --- |
| `earth` | none: cast neat against the excavation; 75 mm cover all round; 10 % waste | [A23.1] Table 17; tool default |
| `lumber` (default) | side boards on edge, both sides (a pad all four): 2x8 to 184 mm deep, 2x10 to 235, 2x12 to 286, two boards stacked to 0.6 m; 2x4 stakes outside every 1.2 m (4 ft) driven 0.45 m; a 2x4 spreader cleat across the top every 1.2 m; a kicker at each stake where it's over 0.3 m deep. Deeper than 0.6 m: `ply`, flagged | tool default after [SP4] |
| `ply` | a short wall form (`job-built`, the full liquid head) with ties through and no braces | as walls |

### Slab falsework (`src/falsework-design.js`)

| What | Value | Source |
| --- | --- | --- |
| Vertical load | dead (24 kN/m³ × t, by density) + forms 0.5 kPa + live 2.4 kPa (3.6 with motorized buggies), at least 4.8 kPa (6.0 with buggies) | [ACI347] 4.2.1; [S269.1] (verify) |
| Deck | 3/4 in Plyform on the joists, face grain across them | [APA] |
| Joists and stringers, `aluminium` (verify) | joist 165 mm deep: M 7.0 kN·m, V 20 kN, EI 600 kN·m², 3.3 kg/m; stringer 225 mm deep: M 14 kN·m, V 35 kN, EI 1700 kN·m², 5.4 kg/m | makers' data (verify against the supplier's span charts) |
| `timber` (H20 engineered wood beams) | M 5.0 kN·m, V 11 kN, EI 450 kN·m², 5.2 kg/m, 200 mm deep; for both joists and stringers | makers' data |
| Steel post shores (`post-shores`) | 20 kN at any extension; three sizes 1.8-3.0, 2.2-3.5 and 2.6-4.0 m | makers' data (verify), tool default |
| Aluminium post shores (`alu-shores`) | 45 kN; 1.5 to 6.0 m with extensions | makers' data (verify) |
| Frame towers (`frames`) | frames 1.22 m (4 ft) wide, 1.83 m (6 ft) tall, cross-braced 2.13 m (7 ft) apart (1.52 m (5 ft) where needed); 22 kN a leg; screw jacks below and U-heads above, 0.05 to 0.45 m each | makers' data (verify) |
| Grid | joist spacing from the deck; stringer spacing from the joist's span; shore spacing the smaller of the stringer's span and the shore's capacity. Of the stringer steps, the one giving the most area per shore (on a tie, the wider) | [SP4]; tool default |
| Layout | stringers along the outline's longest edge; lines and shores 0.3 m in from the edges, spread evenly at no more than the spacing; joists 0.1 m in; only those inside the outline | tool default |
| Shore height | soffit − deck − joist − stringer − the ground under it (`terrain.groundAt`); past the size's range: the next size, or flagged | |
| Drops | each drop's own shores take its thickness: shores inside a drop are checked at t + drop | tool default |
| Mudsills | shores on the ground stand on 2x10 sills (one per two shores along a line), flagged: firm, level, compacted ground, checked for bearing | [S269.1], [P20] (verify) |
| Edge forms | ply the slab's thickness + 50 mm high, on brackets every 0.6 m | tool default |
| Reshores | 0 to 3 levels below, at the shore grid; noted that load sharing between floors is the engineer's (ACI 347.2R's method) | [ACI347.2] |
| Slab edge | a guardrail note when the soffit is 3 m or more above the ground | [P11] (fall protection from 3 m: verify the section) |
| Lateral | a note: shores braced both ways; the larger of 1.46 kN/m of edge and 2 % of the dead load | [ACI347] 4.3 |

### Column forms

| `forms` | What's drawn | Rule | Source |
| --- | --- | --- | --- |
| `job-built` (square, rectangular) | ply four faces; 2x4 stiffeners on each face, at most the ply's span apart (at least two a face); steel column clamps (bars with wedges) round it | full head unless set; clamp spacing from the stiffeners' span at the pressure where each clamp is (it grows up the column, as the head falls), at most 0.61 m; the bottom clamp 0.15 m up | [SP4], [ACI347]; clamp capacity makers' data |
| Column clamps (verify) | a clamp takes 22 kN a side bar; for columns to 0.9 m (36 in) | the load on a clamp is p × spacing × column width; over it: flagged | makers' data |
| `steel` (square, rectangular) | modular steel panels with yokes | rated **100 kPa**; past it flagged with the fastest pour | makers' data (verify) |
| `tube` (round) | a fibre tube (Sonotube-type), single use; diameters 6, 8, 10, 12, 14, 16, 18, 20, 24, 30, 36, 42, 48 in | over 3.6 m tall or 1.2 m across: a warn to check the maker's pour rate and bracing | makers' data (verify) |
| `steel-round` | a two-piece round steel form, bolted flanges | rated 100 kPa | makers' data (verify) |
| Braces | two pipe braces at 90° on plan (four over 4.5 m tall) | | [ACI347] 4.3, tool default |

### Rebar (`src/rebar-sizes.js`)

| What | Value | Source |
| --- | --- | --- |
| Metric bars: size, diameter mm, area mm², kg/m | 10M 11.3 100 0.785; 15M 16.0 200 1.570; 20M 19.5 300 2.355; 25M 25.2 500 3.925; 30M 29.9 700 5.495; 35M 35.7 1000 7.850; 45M 43.7 1500 11.775; 55M 56.4 2500 19.625 | [G30.18] |
| US bars: size, diameter mm, area mm², kg/m | #3 9.5 71 0.560; #4 12.7 129 0.994; #5 15.9 199 1.552; #6 19.1 284 2.235; #7 22.2 387 3.042; #8 25.4 510 3.973; #9 28.7 645 5.060; #10 32.3 819 6.404; #11 35.8 1006 7.907; #14 43.0 1452 11.38; #18 57.3 2581 20.24 | ASTM A615 |
| Grade | 400R / 400W (fy 400 MPa); US Grade 60 (fy 420 MPa, 60,000 psi) | [G30.18], ASTM A615 |
| Soft conversions (switching `code`) | 10M ↔ #3, 15M ↔ #5, 20M ↔ #6, 25M ↔ #8, 30M ↔ #9, 35M ↔ #11, 45M ↔ #14, 55M ↔ #18; #4 → 10M, #7 → 20M, #10 → 30M | tool default (the usual) |
| Stock lengths | 12 m (metric), 40 ft (12.19 m) (US); longer runs lapped | tool default |
| Standard hooks | 90°: 12 db extension; 180°: 4 db, at least 60 mm (2.5 in); ties and stirrups 135°: 6 db, at least 75 mm (3 in) | [A23.1] Table 16 (verify); [ACI318] 25.3 |
| Least bend diameters (drawing only) | ACI: #3-#8 6 db, #9-#11 8 db, #14 and #18 10 db, ties #3-#5 4 db; CSA Table 16's mm figures where read, else the same multiples | [ACI318] 25.3; [A23.1] Table 16 (verify) |
| Cover, CSA (mm; verify) | cast against and permanently exposed to earth 75; beams, columns: N 30, F-1/F-2/S-1/S-2 40, C-XL/C-1/C-3/A-x 60; slabs, walls: N 20, F/S 40, C/A 60; and at least the bar's diameter (1.5 db F/S, 2.0 db C) | [A23.1] Table 17 |
| Cover, ACI (in) | cast against earth 3; exposed to weather or earth #6-#18 2, #5 and smaller 1.5; not exposed, slabs and walls 0.75 (#11 and smaller), 1.5 (#14, #18), beams and columns 1.5 | [ACI318] Table 20.5.1.3.1 |
| Which faces | footings: 75 on every face (cast against the earth, or formed and backfilled: in the earth for good); walls, slabs and columns by exposure | [A23.1] Table 17; tool default for a footing's formed faces |
| Tension development, CSA | ld = 0.45 k1 k2 k3 k4 ( fy / √f'c ) db, √f'c at most 8 MPa; k1 1.3 for top bars (over 300 mm of fresh concrete below: a wall's horizontals and a slab's top mat over 300 mm thick), k2 1.0 (uncoated), k3 1.0 (normal density), k4 0.8 for 20M and smaller, 1.0 larger | [A23.3] 12.2.3 |
| Tension development, ACI | ld = fy ψt ψe ψs db / ( 25 λ √f'c ) for #6 and smaller (ψs 0.8), / 20 for #7 and larger; at least 12 in | [ACI318] 25.4.2.3 |
| Lap | class B, 1.3 ld; rounded up to 25 mm (CSA) or 1 in (ACI) | [A23.3] 12.15; [ACI318] 25.5.2 |
| Compression lap (column verticals) | CSA 0.073 fy db, at least 300 mm; ACI 0.0005 fy db (psi), at least 12 in | [A23.3] 12.16; [ACI318] 25.5.5 |
| Hooked bar embedment | CSA lhb = 100 db / √f'c (× fy / 400), × 0.7 where the side cover is 60 mm and the cover past the hook 50 mm (in a footing it is); at least 8 db and 150 mm. ACI ldh = 0.02 ψe fy db / ( λ √f'c ), × 0.7 likewise, at least 8 db and 6 in | [A23.3] 12.5; [ACI318] 25.4.3 (the 318-14 form; verify against 318-19's) |
| Compression development (column dowels) | CSA 0.24 fy db / √f'c, at least 0.044 fy db; ACI 0.02 fy db / √f'c, at least 0.0003 fy db | [A23.3] 12.3; [ACI318] 25.4.9 |
| Clear spacing, least | CSA 1.4 db, 1.4 × max aggregate, 30 mm; ACI 1 in, db, 4/3 × aggregate (columns 1.5 in, 1.5 db) | [A23.1] 6.6.5.2; [ACI318] 25.2 |
| Spacing, most | slabs and footings 3 h or 500 mm; walls 3 t or 500 mm (ACI 18 in) | [A23.3] 7.4.1.2, 14.1.8 (verify); [ACI318] 7.7.2.3, 11.7.2.1 |
| Least steel | slabs and footings 0.002 Ag each way (ACI 0.0018); walls vertical 0.0015, horizontal 0.002 (ACI 0.0012 and 0.0020 for #5 and smaller); columns 1 % to 8 % of the gross area (4 % where they're lapped, a note) | [A23.3] 7.8.1, 14.1.8, 10.9 (verify); [ACI318] 7.6.1, 11.6.1, 10.6.1 |
| Two curtains | walls thicker than 210 mm (ACI 10 in) | [A23.3] 14.1.8 (verify); [ACI318] 11.7.2.3 |
| Column bars | at least 4 in ties, 6 in a spiral or circular ties | [A23.3] 10.9; [ACI318] 10.7.3.1 |
| Ties | at least 30 % of the largest bar's diameter (10M to 30M, 15M for 35M and up); ACI #3 to #10, #4 for #11 and up. Spacing at most the least of 16 db (bars), 48 db (ties) and the column's least dimension; the first half a spacing up. Every corner bar and every other bar held by a tie's corner; none more than 150 mm (6 in) clear from a held one: crossties | [A23.3] 7.6.5; [ACI318] 25.7.2 |
| Spirals | 10M (#3) at least; clear pitch 25 to 75 mm (1 to 3 in) | [A23.3] 7.6.4; [ACI318] 25.7.3 |
| Chairs | bottom mats on chairs or bolsters about 1.0 m apart both ways; top mats on high chairs on the bottom mat the same | tool default after [CRSI] Placing Reinforcing Bars |
| Bars drawn | each its own rod at its real diameter (at least 6 mm drawn); over 4000 bars in one pour, each mat drawn as a hatched sheet instead, and said so | tool default |

### Shapes and the bar list

| Shape | Legs (out to out) | Used for |
| --- | --- | --- |
| `straight` | A | mats, footing bars, verticals, horizontals |
| `L` | A, B (one 90° hook or a corner bar) | dowels, corner bars, bars hooked one end |
| `U` | A, B, B (two 90° hooks) | footing bars hooked both ends, a wall's end hairpins |
| `tie` | A, B (a closed tie or stirrup with 135° hooks) | column ties, a cage's stirrups |
| `crosstie` | A (one 135° hook, one 90°) | column crossties |
| `hoop` | D (a circular tie, lapped) | round columns |
| `spiral` | D, pitch, turns | round columns |

- A bar's length is the sum of its legs out to out, as a detailer's bar list gives it, with the
  hooks' extensions in its legs; no bend deductions.
- **Codes.** `SHAPE_CODES` maps each shape to the RSIC and ACI SP-66 type for the list's code
  column. Task 3.2 Step 0 fills it from the manuals; a code the builder can't confirm stays blank
  (the list still shows the shape and its legs).
- **Marks:** the pour's label, a dash, a number in turn: `F1-1`, `W1-3`, `S2-1`, `C1-2`. One mark
  is every bar of one size, shape and set of legs in that pour.
- **The list:** mark, size, count, length (m, and ft-in), shape, code, legs, mass (kg), where
  ("bottom, along", "dowels"); then mass by size and the total, in kg and lb. Copy as CSV.

## Data shapes

### Shared keys (every kind)

```js
{
	label: '',              // F1, W1, S1, C1... (nextLabel by the kind's prefix)
	fc: 25,                 // MPa
	exposure: 'N',          // EXPOSURES' keys; the default is the kind's
	code: 'csa',            // 'csa' (metric bars, A23.1 / A23.3) | 'aci' (# bars, ACI 318)
	cover: 0,               // mm; 0 = by exposure and face (Table 17 / 20.5.1.3.1)
	aggregate: 20,          // mm
	waste: null,            // %; null = the kind's (5, or 10 cast against earth)
	stage: 'formed',        // 'bars' | 'formed' | 'poured' | 'stripped'
}
```

### Pour keys (walls, columns, `ply` footings)

```js
{
	rate: 1.5,              // m/h, the rise of the concrete in the form
	temp: 10,               // °C, the concrete's temperature placed
	density: 2400,          // kg/m³
	cement: 'gu',           // 'gu' | 'gu-retarded' | 'blend' | 'blend-retarded' | 'high-scm'
	placement: 'top',       // 'top' | 'full-head' (SCC, pumped from the bottom, slump over 175 mm,
	                        // vibration deeper than 1.2 m); a column's default is 'full-head'
}
```

### `footing`

```js
{
	shape: 'strip',         // 'strip' | 'pad'
	points: [ [ u, v ] ],   // strip: its centreline, 2 to 50 points, the first repeated last for a loop;
	                        // pad: none
	width: 0.6,             // m across (a pad: across its u)
	length: 1.5,            // m along its v; a pad's only
	depth: 0.3,             // m, its top to its bottom
	levelBy: 'ground',      // 'ground' (its bottom on the ground under it, dug or not) | 'level'
	bottom: null,           // m above the site point, with levelBy 'level'
	forms: 'lumber',        // 'earth' | 'lumber' | 'ply'
	// Section 3: rebar
	longSize: '15M', longCount: 2,   // strip: bottom bars along it
	crossSize: '10M', crossAt: 0,    // strip: across, m apart; 0 = none
	topCount: 0,                     // strip: top bars along it
	matSize: '15M', matAt: 0.3,      // pad: the bottom mat, each way
	topMatAt: 0,                     // pad: a top mat at that spacing; 0 = none
}
```

A new strip from the tool saves `{ label, points }`; a pad `{ label, shape: 'pad' }` (with
`width`, `length` only when set).

### `concrete-wall`

```js
{
	points: [ [ u, v ] ],   // its centreline, 2 to 50, the first repeated last for a loop
	thickness: 0.2, height: 2.4,
	levelBy: 'ground',      // 'ground' | 'level' | 'footing'
	bottom: null,           // with 'level'
	on: '',                 // the footing's id (models.js idOf) with 'footing'
	forms: 'job-built',     // 'job-built' | 'hand-set' | 'gang'
	ply: 'plyform',         // 'plyform' | 'formply'
	stud: '2x4', waler: '2x4',      // a job-built form's (walers doubled)
	tie: 'snap',            // 'snap' | 'snap-heavy' | 'coil' | 'she-bolt'; panels have their own
	braces: 'right',        // 'right' | 'left' | 'none'
	...pour keys,
	// Section 3
	vertSize: '15M', vertAt: 0.4, horizSize: '15M', horizAt: 0.4,
	curtains: 0,            // 0 = by thickness, 1 or 2
	dowels: true,           // into the footing it's on, the verticals' size and spacing
}
```

### `slab`

```js
{
	points: [ [ u, v ] ],   // its outline, 3 to 50, closed (the last joins the first)
	thickness: 0.2,
	levelBy: 'height',      // 'height' (the soffit this high over the ground at its origin) | 'level'
	height: 3,              // m
	soffit: null,           // m above the site point, with 'level'
	support: 'post-shores', // 'post-shores' | 'alu-shores' | 'frames' | 'on-grade'
	beams: 'aluminium',     // 'aluminium' | 'timber'
	buggies: false,         // motorized buggies on the deck: the heavier live load
	reshores: 0,            // levels below to reshore
	drops: [],              // [ [ u, v, width, length, depth ] ], m, under the soffit
	// Section 3
	botSize: '15M', botAt: 0.3, topSize: '15M', topAt: 0,
}
```

### `column`

```js
{
	section: 'square',      // 'square' | 'rect' | 'round'
	width: 0.4,             // m (a round one's diameter)
	length: 0.4,            // m, a rectangle's other side
	height: 3,
	levelBy: 'ground',      // 'ground' | 'level' | 'footing'
	bottom: null, on: '',
	forms: 'job-built',     // square / rect: 'job-built' | 'steel'; round: 'tube' | 'steel-round'
	...pour keys,           // placement 'full-head'
	// Section 3
	barCount: 8, barSize: '25M',     // round: at least 6
	tieSize: '10M', tieAt: 0,        // m; 0 = the most the code allows
	tieType: 'ties',                 // round: 'ties' (hoops) | 'spiral'
	lapAbove: true,                  // the verticals run up a compression lap for the next lift
}
```

Every key's default comes from `defaultsFor( kind, params )` (some depend on another key: a round
column's forms, a column's placement, a footing's waste). Switching `section` to `round` picks
`tube` if the forms were a square one's (and back), as `manholes.js` switches a type's depth.

### Plans

```js
// formwork-design.js (footings, walls, columns) and falsework-design.js (slabs)
{
	system: 'job-built', label: 'job-built ply forms',
	pressure: {              // walls, columns, ply footings
		design, head, formula: 'rate' | 'tall' | 'column' | 'head' | 'least', Cw, Cc,
		maxRate,             // panels and steel forms: the fastest pour their rating takes, m/h
	},
	spacing: { studs, walers, ties, clamps, braces, joists, stringers, shores },   // m, what applies
	members: [ … ],          // in the pour's frame; types below
	quantities: { … },       // by system, below
	contact,                 // m², the form face against the concrete
	summary: '…',            // one line for the readout and the MCP reply
	flags: [ { id, level, text, source } ],   // level 'stop' | 'warn' | 'note'
}

// rebar-design.js
{
	bars: [ {
		mark: 'W1-1', size: '15M', shape: 'straight', legs: { A: 9.6 }, length: 9.6, count: 12,
		where: 'verticals, near face',
		runs: [ [ [ x, y, z ], … ], … ],   // each bar's centreline in the drawing frame, for drawing
	} ],
	chairs: [ [ x, y, z ] ],
	covers: { bottom, sides, top },        // mm, as used
	laps: { '15M': 0.6 },                  // m
	mass: { '15M': 412.3 },                // kg by size
	total,                                 // kg
	flags: [ … ],
}
```

**Form members** (drawn by `formwork-runs.js`; positions in the pour's frame, `y` up from its
bottom):

| type | fields |
| --- | --- |
| `ply` | a, b (the face line), side, y0, y1, thick |
| `stud` | at, side, y0, y1, size |
| `waler` | a, b, side, y, size (doubled) |
| `tie` | at, y, through (the wall's thickness plus both forms), kind |
| `kicker` | a, b, side |
| `stake` | at, side, top, bottom |
| `spreader` | at, across |
| `brace` | foot, head (a pipe brace from its ground plate to its form bracket) |
| `panel` | a, b, side, y0, y1, kind ('hand-set' / 'gang') |
| `board` | a, b, side, y0, y1, size (a footing's side boards) |
| `deck` | outline, y (the ply's top, at the soffit) |
| `joist`, `stringer` | a, b, y, kind ('aluminium' / 'timber') |
| `shore` | at, y0 (the ground), y1, kind ('steel' / 'aluminium'), size |
| `frame` | a, b, y0, y1 (one frame; its cross braces are `brace`) |
| `sill` | a, b, y |
| `edge` | a, b, y0, y1 (an edge form) |
| `clamp` | y, width, length |
| `tube` | y0, y1, diameter |
| `reshore` | at, y0, y1 |

## Review Focus

1. **Old saves untouched, and the new format kept.** No existing kind changes. The `SAVED`
   fixture round-trips at every commit from Task 1.4 on, and the UI suite loads
   `scripts/test-excavation-old.json` and saves it back the same.
2. **The numbers a super would check by hand.** Volumes, form contact areas and counts are
   tested against arithmetic written out in the tests: a 10 × 2.4 × 0.2 m wall is 4.80 m³
   (6.28 yd³) and 48.96 m² of form; a 20 m strip 0.6 × 0.3 is 3.60 m³.
3. **The pressure drives the forms.** Faster or colder pours, retarders and full-head placement
   all raise the design pressure, and the stud, waler, tie and clamp spacing tighten with it; a
   panel system past its rating says how fast it can be poured instead.
4. **Shores carry what they're rated for.** Every shore's tributary load (drops included) is at
   or under its capacity, or flagged; heights come from the ground under each.
5. **Bars where they'd be on site.** Every bar is inside the concrete with at least its cover, the
   checks use the same positions that are drawn, laps and hooks follow the code picked, and the
   bar list's counts and masses are the drawn bars'.
6. **Honest limits.** Every flag names its source or says "tool default"; nothing is presented as a
   design, and every verified-later figure is listed in the docs' "To check".
7. **Merges cleanly.** New files, and only the small blocks listed under Global Constraints in
   shared files.

---

## Section 1: shared pure modules, and footings and walls with their forms

### Task 0: Baseline

- [ ] `ln -s /home/user/Neptune-digital-twin/node_modules node_modules` (if missing; untracked).
- [ ] Run `npm run test:trench`, `test:manhole`, `test:trench-shoring`, `test:excavation` and
  `test:shoring` (Node).
- [ ] Then, one at a time, on free ports: `test:trench-ui`, `test:excavation-ui`, and
  `npm run build:drive` then `test:build-mcp`.
- [ ] Note any that fail before the change, so they aren't blamed on it. No commit.

### Task 1.1: concrete-sizes.js, and the three-span rules

**Files:**
- Create `src/concrete-sizes.js`, pure, importing nothing (a leaf, as `shoring-sizes.js` is).
- `package.json`, after `"test:manhole"`:
  - `"test:concrete": "node --test scripts/test-concrete.mjs"`
  - `"test:rebar": "node --test scripts/test-rebar.mjs"`
  - `"test:concrete-ui": "node --test scripts/test-concrete-ui.mjs"`
- Create `scripts/test-concrete.mjs`, with its header comment in the style of `test-manhole.mjs`'s.

**Interfaces (Produces):**
- **Units:** `INCH = 0.0254`, `FT = 0.3048`, `PSI = 6894.757` (Pa), `LBF = 4.448222` (N),
  `YD3 = 0.764555` (m³), `FT2 = 0.09290304` (m²), `LB = 0.45359237` (kg); `G = 9.81`.
- **Concrete:** `FC` (the dropdown, MPa → label with psi: `'25 MPa (3600 psi)'`), `EXPOSURES`
  (`{ N: { label, fc: 0, group: 'N' }, 'F-2': { fc: 25, group: 'F' }, … }` with each class's
  plain words: "F-2: freezing and thawing, not salts (exterior walls)"), `DENSITY = 2400`,
  `WASTE = { formed: 5, earth: 10 }`, `AGGREGATE = 20`, `orderOf( m3 )` → the volume rounded up
  to 0.25 m³, `slabDeadLoad( t, density )` → kPa.
- **Plywood:** `PLY = { plyform: { label: '3/4 in Plyform Class I', thick: 0.019, M, EI, V }, formply: { label: '18.5 mm form ply (CSA O121)', thick: 0.0185, M, EI, V } }`.
  `M` (N·m per m of width), `EI` (N·m² per m), `V` (N per m) are worked out in the module from the
  table's psi and per-foot figures, so the source's numbers are what's written down.
- **Lumber:** `LUMBER = { '2x4': { b: 0.038, d: 0.089, CF: 1.5 }, '2x6': …, '2x8': …, '2x10': …, '2x12': … }`,
  `SPF = { Fb: 875, Fv: 135, E: 1.4e6, CD: 1.25, Cr: 1.15 }` (psi), and
  `lumberMember( size, { plies = 1, repetitive = false } )` → `{ M, EI, V, d }` in N, m.
- **Ties:** `TIES` (`{ snap: { label: 'standard snap tie', swl: 10.0 }, … }`, kN), `TIE_OPTIONS`.
- **Panels:** `PANELS = { 'hand-set': { rating: 50, width: 0.61, heights: [ 2.44, 1.22 ], ties: [ 0.61, 0.61 ] }, gang: { rating: 80, width: 2.4, heights: [ 2.7, 1.2 ], ties: [ 0.9, 1.2 ] } }`.
- **Braces:** `BRACE = { angle: 60, at: 2 / 3, swl: 10, most: 3, step: 0.3, top: 1.46, wind: 0.72, least: 1.2 }`.
- **Footing boards:** `BOARDS = [ [ 0.184, '2x8' ], [ 0.235, '2x10' ], [ 0.286, '2x12' ] ]`,
  `STAKE = { at: 1.2, driven: 0.45 }`, `SPREADER_AT = 1.2`, `BOARD_MOST = 0.6`.
- **Slab members:** `BEAMS = { aluminium: { joist: { d: 0.165, M: 7000, V: 20000, EI: 600e3, kg: 3.3 }, stringer: { d: 0.225, M: 14000, V: 35000, EI: 1700e3, kg: 5.4 } }, timber: { joist: H20, stringer: H20 } }`
  with `H20 = { d: 0.2, M: 5000, V: 11000, EI: 450e3, kg: 5.2 }`; `FORM_LOAD = 0.5`,
  `LIVE = { normal: 2.4, buggies: 3.6 }`, `LEAST_LOAD = { normal: 4.8, buggies: 6.0 }` (kPa).
- **Shores and frames:** `SHORES = { steel: { swl: 20, sizes: [ [ 1.8, 3.0 ], [ 2.2, 3.5 ], [ 2.6, 4.0 ] ] }, aluminium: { swl: 45, sizes: [ [ 1.5, 6.0 ] ] } }`,
  `FRAMES = { width: 1.22, height: 1.83, braces: [ 2.13, 1.52 ], leg: 22, jack: [ 0.05, 0.45 ] }`,
  `EDGE_IN = 0.3`, `JOIST_IN = 0.1`, `SILL = '2x10'`.
- **Columns:** `CLAMP = { side: 22, most: 0.9, first: 0.15, widest: 0.61 }`,
  `COLUMN_FORMS = { steel: { rating: 100 }, 'steel-round': { rating: 100 } }`,
  `TUBES` (the diameters in inches), `TUBE_CHECK = { height: 3.6, across: 1.2 }`.
- **Steps:** `STEPS = { studs, walers, ties, clamps, joists, stringers, shores }` as the Decisions
  table, in metres (inches × `INCH`).
- **Three spans:** `spanLimit( w, member, { support = 0 } )` → the longest span (m) that passes
  bending, shear and deflection, with `{ bending, shear, deflection }` on it to say which governs.
  `member` is `{ M, V, EI }`, and `support` is the clear-span allowance (ply: the stud's 0.038;
  lumber: `2 × d`). `stepDown( length, steps )` → the largest step ≤ length, or `null`.

- [ ] **Step 1: Failing tests** in `scripts/test-concrete.mjs`:
  - `test( 'sizes: plywood and lumber from their published figures' )`:
    - Plyform per metre of width: M 325.5 N·m, EI 3092 N·m², V 7552 N (±0.5 %);
    - a 2x4 stud (repetitive): M 652.8 N·m, EI 21,533 N·m², V 2627 N; double 2x4 waler M 1135 N·m;
      double 2x6 M 2430 N·m, EI 167,113 N·m².
  - `test( 'three spans: what governs, and the steps' )`:
    - Plyform at 49.56 kPa with 0.038 supports: bending 0.256, deflection 0.293, shear 0.292 →
      0.256 (bending); `stepDown( 0.256, STEPS.studs )` → 10 in (0.254);
    - at 30 kPa → 0.329 → 12 in;
    - `stepDown( 0.1, STEPS.studs )` → null.
  - `test( 'concrete: order rounding, yd³, exposure minimums' )`:
    - `orderOf( 5.04 )` → 5.25, `orderOf( 5.0 )` → 5.0;
    - 4.8 m³ is 6.28 yd³;
    - `EXPOSURES[ 'C-1' ].fc === 35`, `EXPOSURES.N.fc === 0`;
    - `slabDeadLoad( 0.2, 2400 )` → 4.8 kPa.
- [ ] **Step 2:** `npm run test:concrete` → FAIL. **Step 3:** Implement; every constant gets its
  source comment (and "(verify)" where the Decisions say so).
- [ ] **Step 4:** `test:concrete` → PASS.
- [ ] **Step 5:** Commit "Build: concrete sizes, form lumber, ply, ties and shores in one pure module".

### Task 1.2: form-pressure.js

**Files:** create `src/form-pressure.js` (imports `concrete-sizes.js`); `scripts/test-concrete.mjs`.

**Interfaces:**
- `CEMENTS = { 'GU, HE, MS or HS, no retarder': 'gu', 'with a retarder': 'gu-retarded', 'blend under 70 % slag / 40 % fly ash': 'blend', 'blend with a retarder': 'blend-retarded', 'over 70 % slag or 40 % fly ash': 'high-scm' }`,
  `PLACEMENTS = { 'from the top, vibrated': 'top', 'full liquid head (SCC, pumped from below, high slump)': 'full-head' }`.
- `unitWeightCoefficient( density )`, `chemistryCoefficient( cement )`.
- `formPressure( { element: 'wall' | 'column', height, rate, temp, density, cement, placement } )`
  → `{ design, head, formula, Cw, Cc }`, kPa. `formula` is the one that set it: `'rate'`,
  `'tall'`, `'column'`, `'least'` (30 Cw) or `'head'` (capped at, or set to, ρ g h).
- `maxRate( rating, { element, height, temp, density, cement } )` → the fastest rate (m/h, rounded
  down to 0.05) whose pressure is at or under `rating`, by bisection on `formPressure` from 0 to
  10 m/h. `Infinity` when even the full head is under it; 0 when even the least is over.

- [ ] **Step 1: Failing tests:** `test( 'pressure: ACI 347 by rate, temperature and chemistry' )`:
  - a 2.4 m wall at 1.5 m/h, 10 °C → 49.56 kPa (`'rate'`); a 3.0 m wall → 49.56 too;
  - 3.6 m at 2 m/h: 63.67 at 10 °C, 43.88 at 25 °C;
  - 5 m at 1 m/h → 57.56 (`'tall'`: over 4.2 m);
  - 2.4 m at 0.5 m/h → 30.00 (`'least'`);
  - 1.2 m at 3 m/h → 28.25 (`'head'`: the formula's 7.2 + 1156/27.8 + 244 × 3/27.8 = 75.1 is
    capped at ρ g h);
  - a 3 m column at 10 m/h → 70.63 (`'head'`); a 4 m column at 2 m/h → 63.67 (`'column'`);
  - a retarder (Cc 1.2) on the 2.4 m wall → 1.2 × 49.56 = 59.47, capped at the head 56.51;
  - `placement: 'full-head'` → the head whatever the rate; a wall at 5 m/h → the head;
  - `unitWeightCoefficient`: 1900 → 0.909, 2000 → 0.931, 2300 → 1.0, 2500 → 1.078;
    `chemistryCoefficient`: gu 1.0, gu-retarded 1.2, blend 1.2, blend-retarded 1.4, high-scm 1.4.
  - `test( 'pressure: the fastest pour a rating takes' )`:
    - `maxRate( 60, { element: 'wall', height: 3.6, temp: 10 } )` → 1.85 (1.85 gives 59.44, 1.9
      gives 60.85);
    - `maxRate( 80, { element: 'wall', height: 2.4, temp: 10 } )` → `Infinity` (the head is 56.51);
    - `maxRate( 20, … )` → 0.
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS.
- [ ] **Step 5:** Commit "Build: fresh concrete's pressure on forms, by ACI 347, and the fastest pour a form takes".

### Task 1.3: rebar-sizes.js

**Files:** create `src/rebar-sizes.js` (imports `concrete-sizes.js`); create
`scripts/test-rebar.mjs`, with its header.

**Interfaces:**
- `BARS = { '10M': { db: 0.0113, area: 100, kg: 0.785, code: 'csa' }, … , '#3': { db: 0.0095, area: 71, kg: 0.560, code: 'aci' }, … }`,
  `BAR_OPTIONS( code )` (dropdown), `barOf( size )`, `softConvert( size, code )`.
- `FY = { csa: 400, aci: 420 }` (MPa), `STOCK = { csa: 12, aci: 40 * FT }`.
- `HOOKS`: `hookLeg( size, 90 | 180 | 135 )` → the extension (m), `bendDiameter( size, { tie } )`.
- `coverFor( { code, exposure, member: 'slab-wall' | 'beam-column', face: 'earth' | 'formed', size } )`
  → mm (A23.1 Table 17 or ACI 20.5.1.3.1 as the Decisions).
- `developmentLength( size, { code, fc, top = false } )` → m;
  `lapLength( size, opts )` → class B, rounded up as the Decisions (m);
  `compressionLap( size, { code } )`; `hookEmbedment( size, { code, fc, confined = true } )`;
  `compressionDevelopment( size, { code, fc } )` — all m, each with `source` on a returned
  `{ length, source }` where the readouts say where a number came from.
- `clearSpacing( size, { code, aggregate, column = false } )` → the least clear spacing (m).

- [ ] **Step 1: Failing tests** in `scripts/test-rebar.mjs`:
  - `test( 'bars: sizes, masses and soft conversions' )`: 15M 1.570 kg/m and 200 mm²; #5 1.552
    kg/m; mass of 12 × 15M × 6 m = 113.04 kg; `softConvert( '15M', 'aci' )` → `'#5'`,
    `softConvert( '#4', 'csa' )` → `'10M'`; every bar's kg/m is its area × 7850 / 10⁶ within 1 %.
  - `test( 'laps: CSA A23.3 class B at 25 MPa, rounded up to 25 mm' )`: 10M 425, 15M 600, 20M 750,
    25M 1200, 30M 1400 mm; 15M as a top bar 800; at 64 MPa or more √f'c stops at 8.
  - `test( 'laps: ACI 318 at 4000 psi, Grade 60' )`: #4 20 in, #5 25 in, #6 30 in, #8 62 in (in
    metres: 0.508, 0.635, 0.762, 1.575).
  - `test( 'hooks, compression and embedment' )`: CSA at 25 MPa: 15M hook 320 mm basic, 224 mm
    confined; 25M compression development 484 mm (0.24 × 400 × 25.2 / 5 = 483.8, over
    0.044 × 400 × 25.2 = 443.5); 25M compression lap 750 (0.073 × 400 × 25.2 = 735.8); #8 compression
    lap 30 in; ACI #5 hook embedment 11.86 in.
  - `test( 'cover by exposure and face' )`: CSA earth 75; wall N 20, F-2 40, C-1 60; column N 30,
    F-2 40; a 55M bar in a wall N → at least its diameter (57 mm); ACI earth 3 in, exposed #5
    1.5 in, #6 2 in, an interior slab 0.75 in.
  - `test( 'clear spacing' )`: 25M with 20 mm aggregate → 35.3 mm (1.4 × 25.2); 10M → 30 mm.
- [ ] **Step 2:** `npm run test:rebar` → FAIL. **Step 3:** Implement. **Step 4:** PASS.
- [ ] **Step 5:** Commit "Build: rebar sizes in both systems, cover, laps, hooks and development by CSA and ACI".

### Task 1.4: concrete-design.js: footings and walls, their shapes, volumes and saving

**Files:** create `src/concrete-design.js` (imports `concrete-sizes.js`, `form-pressure.js`,
`polygon.js`, and `pathOf` from `trench-design.js`); `scripts/test-concrete.mjs`.

**Interfaces:**
- **Kinds:** `FOOTING = 'footing'`, `WALL = 'concrete-wall'`, (Section 2: `SLAB`, `COLUMN`).
  `PREFIX = { footing: 'F', 'concrete-wall': 'W', slab: 'S', column: 'C' }`.
  `nextLabel( kind, labels )` as `manhole-design.js`'s.
- **Params:** `defaultsFor( kind, params )`, `newFootingParams( points, label )` /
  `newPadParams( label )` / `newWallParams( points, label )`, `normaliseFooting`, `saveFooting`,
  `normaliseWall`, `saveWall`. Never throw; clamp as `normaliseTrench` does (points to the
  centimetre, repeats dropped, at most 50). A path whose last point equals its first is a loop
  (`isLoop( points )`), kept that way.
  - Dropdowns: `FOOTING_SHAPES`, `FOOTING_FORMS`, `WALL_FORMS`, `LEVEL_BY`, `STAGES`
    (`{ 'bars only (no forms)': 'bars', 'formed, bars in': 'formed', 'poured, forms on': 'poured', 'stripped': 'stripped' }`).
- **Shape:**
  - `stripOutline( points, width )` → the strip's outline polygon(s), mitred at the bends (a loop:
    its outer and inner rings). Mitres sharper than 150° of turn are flagged and drawn bevelled.
  - `pourShape( kind, params )` → `{ length, area, volume, contact, ends, outline, legs }`:
    - a strip or a wall: `area = width × centreline length` (mitred joints add and take away
      the same), `volume = area × depth` (a wall: `thickness × length × height`);
    - `contact`: a footing's sides (0 when `earth`), a wall's two faces (`2 × length × height`)
      plus its ends unless it's a loop (`2 × thickness × height`);
    - a pad: `width × length × depth`, its contact the perimeter × depth.
  - `pourLevels( kind, params, ground, { footingTop } )` → `{ bottom, top }`: the ground (or the
    level, or the footing's top for a wall on one).
  - `concreteOrder( kind, params, volume )` → `{ neat, waste, order, yd3 }`.
- **Links:** `footingUnder( path, footings )` → the footing a wall's path runs within (every
  point within the footing's half width less 0.05 of its centreline, or inside a pad), for the
  tool to link it to; `standsOn( wall, footing )` → whether it still does (else the link is
  flagged, and the wall stands on the ground).
- **Flags** (non-form): `pourFlags( kind, params, shape, levels )`: `fc-low` (under the class's
  least, [A23.1] Table 2), `wall-off-footing` (its path no longer within the footing it's on),
  `wall-thin` (under 150 mm: no room for a curtain and two covers, tool default), `under-ground`
  (a note when its top is below the ground beside it and nothing's dug: it's hidden; dig first or
  set its level).

- [ ] **Step 1: Failing tests:**
  - `test( 'footings and walls: volumes and form areas a super would check' )`:
    - a 20 m straight strip 0.6 × 0.3 → 3.60 m³, lumber contact 2 × 20 × 0.3 + 2 × 0.6 × 0.3 =
      12.36 m², earth 0;
    - an L of 10 + 10 m → area 12.0 m² (and `polygonArea( stripOutline( … ) )` is 12.0 too);
    - a 10 m wall 0.2 × 2.4 → 4.80 m³ (6.28 yd³), contact 48.96 m², 5 % waste → 5.04, ordered
      5.25 m³;
    - a 10 × 10 m loop wall → 19.20 m³ (centreline 40 m), contact 192 m² (no ends);
    - a 1.5 × 1.5 × 0.4 pad → 0.90 m³, contact 2.4 m²; earth-formed → 10 % waste.
  - `test( 'new pours save only what\'s set' )`:
    - a strip from the tool saves `{ label: 'F1', points }`; a pad `{ label: 'F1', shape: 'pad' }`;
      a wall `{ label: 'W1', points }`;
    - `normalise( save( p ) )` deep-equals `p` for each, and with every key changed;
    - junk values normalise to defaults (`forms: 'x'` → `'lumber'`, `depth: -1` → the least).
  - `test( 'the saved format: SAVED round-trips byte for byte' )`: the fixture `SAVED`, literal
    JSON, of eight saved pours (a strip, a loop strip earth-formed, a pad at a level, a ply
    footing, a wall on a footing by id, a hand-set wall, a gang wall with every pour key, a wall
    with a label and stage). `JSON.stringify( save( normalise( saved ) ) ) === JSON.stringify( saved )`
    for each. **This fixture stays as it is for the rest of the plan.**
  - `test( 'a wall drawn over a strip footing stands on it' )`: `footingUnder` finds it; moved
    0.5 m off, `standsOn` is false and `wall-off-footing` is raised.
  - `test( 'flags: f\'c under the exposure\'s least' )`: a wall at C-1 with 25 MPa → `fc-low`.
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS, and `test:trench` unchanged.
- [ ] **Step 5:** Commit "Build: footings and walls as pours: their shapes, volumes, form areas and saving".

### Task 1.5: formwork-design.js: wall and footing forms

**Files:** create `src/formwork-design.js`; `scripts/test-concrete.mjs`.

**Interfaces:** `wallForms( params, shape, levels )`, `footingForms( params, shape, levels )`,
both returning a plan as in Data shapes.
- **Job-built:**
  - pressure from `formPressure`; then the ply's span → studs; the stud span (load p × studs) →
    walers; the smaller of the waler span (load p × walers) and `swl / ( p × walers )` → ties; each
    rounded down to its steps. No step fits: a `stop` flag ("no stud spacing works at X kPa: a
    heavier stud, slower pour").
  - Laid out leg by leg on both faces: studs from one end at the spacing (the last at the end),
    waler rows from 0.15 m up to within 0.3 m of the top, ties in each row evenly at no more than
    the spacing, set midway between studs. At a bend the outside face's walers run past the corner
    and lap the next leg's (a corner lock of the two); the inside face's stop at the corner.
  - Kickers along both feet; braces as the Decisions (none at 1.2 m and under).
  - `quantities`: `{ plySheets, studs: { count, metres, size }, walers: { metres, size }, ties: { count, kind, load }, kickers, braces, contact }`.
    Ply sheets are the contact area over a sheet, rounded up.
- **Panels:** panels along each face (the widest that fit, fillers at the ends), stacked to the
  height (2.44 + 1.22, or 2.7 + 1.2); ties at the system's pattern; braces as job-built.
  `pressure.maxRate` from `maxRate( rating, … )`. Over the rating: a `stop`, "X kPa at 2 m/h is
  over the panels' 50 kPa: pour no faster than 1.5 m/h, or use gang forms" ([ACI347], makers'
  data).
- **Footings:** boards, stakes, spreaders and kickers as the Decisions, or `ply` as a short wall
  form at the full head, or nothing (`earth`). Too deep for boards: a `warn` that picks ply.
- **Flags** (all with sources): `pressure-high` (job-built over 75 kPa, a note to check the
  details), `no-spacing` (above), `panel-rating`, `tie-load` (the tie's load at its spacing, a
  note), `braces` (a note: braced against 1.46 kN/m or the wind, [ACI347]), `engineer` (a note for
  walls over 3 m tall: WorkSafeBC Part 20 and S269.1 may require an engineered design; the builder
  quotes the clause), `strip-time` (a note: forms stay on until the concrete's strong enough,
  [A23.1] / the engineer).

- [ ] **Step 1: Failing tests:**
  - `test( 'job-built wall: spacing from the pressure' )`, the 2.4 m wall at 1.5 m/h, 10 °C
    (49.56 kPa), Plyform, 2x4 studs, double 2x4 walers, standard snap ties:
    - studs 10 in (0.254), walers 18 in (0.457), ties 16 in (0.406), each tie 9.21 kN;
    - a 10 m wall: 41 studs a face, 6 waler rows, 150 ties; 17 sheets of ply (48.96 / 2.973);
    - at 30 kPa (0.5 m/h): studs 12 in, walers 24 in, ties 16 in (the tie limits it: 30 × 0.61 ×
      0.61 = 11.2 kN is over 10.0);
    - 2x6 studs, double 2x6 walers and coil ties at 49.56: 10 in, 30 in, 24 in, 23.02 kN a tie;
    - at 63.67 (3.6 m, 2 m/h): 8 in, 18 in, 12 in, 8.87 kN.
  - `test( 'panels: rated, and the fastest pour they take' )`: hand-set, 3.6 m at 2 m/h, 10 °C →
    63.67 > 50: `panel-rating` stop with `maxRate` 1.5 (1.5 gives 49.56, 1.55 gives 50.97: the
    first formula, as 3.6 m is under 4.2 m); gang at the same → under 80, no flag.
  - `test( 'braces and kickers' )`: the 10 m × 2.4 m wall → braces every 2.1 m (1.46 kN/m at the
    top is 2.19 kN/m at the brace's head, 1.6 m up; the wind's 1.73 kN/m at 1.2 m is 1.30 there;
    5 kN across a brace / 2.19 = 2.28 → 2.1), 6 braces (`ceil( 10 / 2.1 ) + 1`), one side; a 1.2 m wall →
    none, kickers only.
  - `test( 'footing forms' )`: a 20 m strip 0.28 deep → 2x12 boards both sides (40 m), 36 stakes
    (`2 × ( ceil( 20 / 1.2 ) + 1 )`), 18 spreaders; 0.25 deep → 2x12 still (over 235); 0.2 → 2x10;
    0.18 → 2x8; 0.3 → two boards a side, a 2x12 under a 2x4 (the least pair that reaches it);
    0.7 deep lumber → the `warn`; earth → no members, contact 0.
  - `test( 'members are what the quantities count' )`: for each system, the count of each member
    type in `members` equals the quantities'.
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS.
- [ ] **Step 5:** Commit "Build: wall and footing forms laid out from the pressure: studs, walers, ties, panels, braces and boards".

### Task 1.6: Drawing the forms

**Files:**
- Create `src/concrete-models.js` (three.js; imports `Parts`, `PAINT` from `shoring-models.js`):
  builders at real size, each a function of `( parts, member )`:
  - `plyFace` (`PAINT.form`: a new paint, the warm orange of oiled form ply, added here, not in
    `shoring-models.js`), `stud` and `waler` (`PAINT.timber`), `tie` (a 6 mm rod through, with a
    cone each side, `PAINT.rod`), `kicker`, `stake`, `spreader`, `pipeBrace` (a 48 mm pipe with its
    foot plate and head bracket, `PAINT.strut`), `formPanel` (an aluminium or steel-framed panel:
    frame and face, `PAINT.aluminium` / a new `PAINT.gang` blue-grey), `board`.
  - `PAINT.concrete` (already in `shoring-models.js`) for the pour itself.
- Create `src/formwork-runs.js`: `buildForms( parts, plan, frame )`, each `members` entry with its
  builder, `frame( u, v, y )` mapping to the pour's group (`x = u`, `z = −v`).
- Node test (three works in Node, as `test-shoring.mjs` imports `shoring.js`): in
  `scripts/test-concrete.mjs`, `test( 'forms drawn within the pour\'s footprint plus the forms' )`
  — the 10 m wall's merged meshes' bounding box is the wall's length plus 2 × (ply + stud + waler +
  tie end) across, ±0.05, and the braces reach out no further than `height × 2/3 / tan 60°` + its
  foot plate.

- [ ] **Step 1:** Failing test. **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS.
- [ ] **Step 5:** Commit "Build: form members drawn at real size: ply, studs, walers, ties, panels, braces and boards".

### Task 1.7: The Footing and Wall tools, their P panels, stages and the Show panel

**Files:**
- Create `src/concrete.js`: `setUpConcrete( { scene, camera, canvas, models, sidebar, panel, terrain, layers, toast } )`.
- `src/earthworks.js`: import it; after the manholes' block:
  ```js
	// Footings, walls, slabs and columns with their forms and bars (concrete.js), on the ground as
	// it's dug.
	const concrete = setUpConcrete( { scene, camera, canvas, models, sidebar, panel, terrain, layers, toast } );
  ```
  and `concrete` in `window.twin`'s `Object.assign`. Nothing else in the file changes.
- Create `scripts/test-concrete-ui.mjs`, with its header in the style of `test-trench-ui.mjs`'s.

**What it does:**
- **Kinds** (`registerKind`), as `manholes.js` does it:
  - `footing`: label 'Footing', layer 'Footings'; `snap: 'lowest'` (the ground with digging, so a
    footing in a dug pit sits on its floor); `buildOnly: true` with `shownOutsideBuild: () => true`
    (forms and concrete are real things); `resize`: `shape: p => p.shape === 'pad' ? 'rect' : 'points'`,
    points with loops allowed (as fences), `label` the length and size; `contains` near its path.
  - `concrete-wall`: label 'Concrete wall', layer 'Concrete walls'; the same, points.
  - The content is rebuilt on change from the design (its shape, levels, form plan), placed at its
    levels as `manholes.js`'s `design.place` does: `content.position.y = levels.bottom − state.up`.
    The ground under it comes from `terrain.groundAt` (the lowest under the footprint for a
    footing, as `snap: 'lowest'`) and is refreshed when the terrain changes (listen as
    `trenches.js` does for its ground key).
- **Stages:** `stage` sets what's shown: `bars` hides the forms and the concrete, `formed` shows
  forms (and bars, Section 3), `poured` forms and the concrete, `stripped` the concrete only.
  Mesh names: `'forms'`, `'concrete'`, `'rebar'` (Section 3), and `group.userData.forms` with the
  quantities, for tests.
- **Show panel:** `layers.addLayer( 'formwork', { name: 'Formwork', … } )` hides every pour's
  forms; `'rebar'` (Section 3) likewise.
- **Links:** the Wall tool's path, finished within a strip footing, sets `levelBy: 'footing'` and
  `on: <its id>`; a footing moved or deleted refreshes the walls on it (as a manhole refreshes its
  trenches); a wall no longer on it says so and stands on the ground.
- **Tools** (`sidebar.addTool`, after the Manhole's):
  - **Footing**, `mode: 'line'`, `closes: true` (a click on the first point makes a loop): "Click
    its path, double-click to end; P for a pad footing, its size and forms".
  - **Wall**, `mode: 'line'`, `closes: true`: "Click along its centreline; drawn over a footing it
    stands on it".
  - Their icons: a footing's section with its side boards and stakes; a wall's form with walers
    and a brace (64 × 64 SVG, the colours the trench icon uses).
- **P panel fields** (sections in this order):
  - **Size:** footing `shape`, `width`, `length` (pad), `depth`; wall `thickness`, `height`.
  - **Level:** `levelBy`, `bottom` (with 'level'; until typed, what the ground gives).
  - **Forms:** `forms`; job-built `ply`, `stud`, `waler`, `tie`; `braces`.
  - **Pour:** `rate`, `temp`, `density`, `cement`, `placement` (walls and ply footings).
  - **Concrete:** `fc`, `exposure`, `waste`.
  - **View:** `stage`.
- **Readouts** (`readoutsSection: 'Quantities'`):
  - `concrete`: "4.80 m³ neat (6.28 yd³) + 5 % = 5.04 m³: order 5.25 m³";
  - `form contact`: "48.96 m² (527 ft²)";
  - `pressure`: "49.6 kPa (1,035 psf): 1.5 m/h at 10 °C, GU (ACI 347)", or "the full liquid head";
  - `forms`: the plan's summary: "Plyform on 2x4 studs at 10 in, double 2x4 walers at 18 in,
    standard snap ties at 16 in (9.2 kN each): 82 studs, 120 m of double waler (240 m of 2x4), 150 ties, 17 sheets, 6
    pipe braces at 2.1 m";
  - `fastest pour` (panels): "1.5 m/h at 10 °C for 50 kPa";
  - `checks` (Notes): the flags, each with its source;
  - `planning aid` (Notes): the trench's words plus the forms' (Global Constraints).

- [ ] **Step 1: Failing UI tests** (`scripts/test-concrete-ui.mjs`, one suite, free ports):
  - `test( 'the Footing tool: a strip along its path, formed, its quantities' )`: click three
    points and double-click → a `footing` placed, `group.userData.forms` counts as
    `footingForms(…)` gives (import `/src/formwork-design.js` in the page), the P panel's concrete
    readout as worked out in Node.
  - `test( 'a pad, and earth-formed' )`: P → pad: the handles turn to a rectangle; earth: no
    forms, 10 % waste.
  - `test( 'the Wall tool over a footing stands on it, and follows it' )`: the wall's bottom is
    the footing's top; the footing moved → the wall follows; moved off → the flag, and it stands on
    the ground.
  - `test( 'a wall\'s forms tighten with the pour rate' )`: rate 0.5 → 2.0 m/h → the studs'
    and ties' counts go up; hand-set at 2 m/h on a 3.6 m wall → the panel stop and the fastest pour
    in the readout.
  - `test( 'stages and the Show panel' )`: `formed` → the 'forms' mesh visible, no 'concrete';
    `poured` → both; `stripped` → 'concrete' only; the Formwork row hides every pour's forms.
  - `test( 'saved and reloaded the same, and old layouts unchanged' )`: a footing, a loop wall on
    it, a hand-set wall: save, reload, the same params and drawing; then
    `scripts/test-excavation-old.json` loads and saves back byte for byte.
  - With `TEST_SCREENSHOTS`: `footing-strip.png`, `wall-job-built.png`, `wall-gang.png`,
    `wall-poured.png`.
- [ ] **Step 2:** FAIL. **Step 3:** Implement.
- [ ] **Step 4:** `test:concrete-ui` → PASS. Look at the pictures: studs on the ply, walers on the
  studs, ties through both, the braces landing on the ground on the right side, the stakes outside
  the boards. Then `test:trench-ui` and `test:excavation-ui` → PASS unchanged (earthworks.js
  changed).
- [ ] **Step 5:** Commit "Build: Footing and Wall tools: strip and pad footings and walls drawn with their forms, quantities and stages".

---

## Section 2: slabs on shores, and columns

### Task 2.1: concrete-design.js: slabs and columns

**Files:** `src/concrete-design.js`; `scripts/test-concrete.mjs`.

**Interfaces:**
- `SLAB = 'slab'`, `COLUMN = 'column'`; `newSlabParams( points, label )`,
  `newColumnParams( label )`, `normaliseSlab` / `saveSlab`, `normaliseColumn` / `saveColumn`;
  `SLAB_SUPPORTS`, `BEAM_OPTIONS`, `COLUMN_SECTIONS`, `COLUMN_FORMS( section )`.
  - A slab's outline: 3 to 50 points, `isSimple` (polygon.js) or the last good one stands.
  - `drops`: at most 50; each clamped (0.3 to 10 m a side, 0.05 to 1 m deep) and kept inside the
    outline (a drop outside it is dropped on normalise).
  - A column's `forms` follows its `section` (Data shapes).
- `pourShape` for both:
  - slab: `area = polygonArea( points )`, `volume = area × t + Σ drop areas × depths`,
    `contact = area` (the deck) `+ perimeter × t` (edges) `+ Σ drop sides`, `deckArea`,
    `perimeter`; on grade: the edges only;
  - column: square / rect `w × l × h`, round `π w² / 4 × h`; contact the perimeter × h.
- `pourLevels`: a slab's soffit (`height` over the ground at its origin, or the level), its top;
  a column's bottom as a wall's (a pad footing under it by `on`).
- `columnsUnder( slab, columns )` and `dropsAtColumns( slab, columns )` → a drop under each column
  inside the outline, `L / 6` each way from the column's centre (L the larger of the spans to the
  next columns, or 1/3 of the slab's shorter side with one column), `t / 4` deep (at least
  0.1 m): [ACI318] 8.2.4 (verify; A23.3 13.2.5's equivalent).
- Flags: `slab-thin` (under 100 mm suspended, tool default), `drop-small` (smaller than
  [ACI318] 8.2.4's), `column-slender` (a note over 10 × its least side tall: the engineer's,
  tool default), `fc-low`.

- [ ] **Step 1: Failing tests:**
  - a 10 × 10 × 0.2 m slab → 20.00 m³ (26.16 yd³), deck 100 m², edges 8 m², contact 108 m²; with a
    2 × 2 × 0.15 drop → 20.60 m³ and 1.2 m² more contact; on grade → contact 8 m²;
  - a 0.4 × 0.4 × 3 m column → 0.48 m³, contact 4.8 m²; round 0.6 × 3 → 0.848 m³, 5.655 m²;
  - saves: a slab from the tool `{ label: 'S1', points }`, a column `{ label: 'C1' }`; round
    → `{ section: 'round', label }` (its `forms` 'tube' is the default for round, not saved);
  - **`SAVED` still round-trips**, and a second fixture `SAVED_2` (six slabs and columns, literal
    JSON) joins it as part of the contract;
  - `dropsAtColumns` for four columns on a 6 m grid under a 12 × 12 slab → four drops 2 × 2 m,
    0.1 m deep (t / 4 = 0.05 → the least 0.1).
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS.
- [ ] **Step 5:** Commit "Build: slabs and columns as pours: outlines, drops, volumes, form areas and saving".

### Task 2.2: falsework-design.js: deck, joists, stringers, shores, frames, reshores

**Files:** create `src/falsework-design.js`; `scripts/test-concrete.mjs`.

**Interfaces:** `slabFalsework( params, shape, levels, groundAt )`, `groundAt( u, v )` giving the
ground's level under a point (the tests pass a flat or sloped function; the editor the terrain's).
- **Loads:** `w = max( slabDeadLoad( t ) + FORM_LOAD + live, least )`.
- **Grid (`slabGrid( w, params )`):** joists from the deck's span; the joists' span limits the
  stringer spacing; for each stringer step within it, the shore spacing is
  `stepDown( min( stringer span at w × s, swl / ( w × s ) ), STEPS.shores )`; the pick is the most
  area per shore (on a tie, the wider stringer spacing).
- **Layout:** stringers along the outline's longest edge (its direction is the grid's v), lines
  0.3 m in from the edges and spread evenly at no more than the spacing; along each line, shores
  0.3 m in from where it meets the outline, evenly; joists across, 0.1 m in, evenly; everything
  clipped to the outline (`insidePolygon`; a line crossing a notch is split in two).
- **Frames:** towers of two frames 1.22 m apart, braced at 2.13 m (1.52 m where a leg's load or
  the stringer's span needs it); towers spaced with a gap the joists span; each leg's load
  `w × ( 1.22 + gap ) / 2 × brace`; frames stacked to the height with jacks taking up the rest
  (0.05 to 0.45 m each); too tall for jacks: one more frame high.
- **Heights:** each shore from `groundAt` to the stringer's underside; the size that takes it; none
  does: `shore-long` stop ("4.6 m from the ground to the stringer at E+12.0 N+3.4: frames, or
  aluminium shores"). A shore under 1.5 m (aluminium) or the least size: `shore-short`.
- **Drops:** shores inside a drop stand to the drop's soffit, and their load uses t + depth; any
  over the swl: `drop-load` warn, with how many more it needs there.
- **Edges:** an edge form round the outline (and round the drops' sides).
- **Reshores:** `reshores` levels × the shore count; members drawn at the `stripped` stage only, on
  the ground under (the levels below aren't modelled: a note).
- **On grade:** edge forms only (2x boards as a footing's, staked), no deck; the slab on the
  ground under it.
- `quantities`: `{ deckSheets, deckArea, joists: { count, metres }, stringers: { count, metres }, shores: { count, bySize }, frames, legs, jacks, sills, edges, reshores, load }`.
- **Flags:** `shore-load` (any over its swl: a stop), `shore-long`, `shore-short`, `drop-load`,
  `mudsills` (a note on the ground: sills, and the ground checked for bearing, [S269.1] /
  [P20]), `lateral` (a note: shores braced both ways for 1.46 kN/m or 2 % of the dead load,
  [ACI347]), `edge-guardrail` (a note from 3 m: [P11]), `falsework-engineer` (a note: WorkSafeBC
  Part 20 and S269.1 want falsework designed by a professional engineer; the builder quotes the
  clause), `reshore` (a note when `reshores` > 0: how the floors share the load is the engineer's,
  [ACI347.2]).

- [ ] **Step 1: Failing tests:**
  - `test( 'grid: the most area per shore within each member\'s span' )`:
    - 200 mm, aluminium, steel post shores (20 kN): joists 16 in (0.406), stringers 2.1 m, shores
      1.2 m, 19.40 kN a shore;
    - 300 mm: 2.1 × 0.9, 19.09 kN;
    - 200 mm timber (H20): 1.5 × 1.5, 17.33 kN;
    - 200 mm aluminium on aluminium shores (45 kN): 2.4 × 2.4, 44.35 kN;
    - buggies on 200 mm: the live load 3.6 → `w` 8.9 kPa, and a tighter grid.
  - `test( 'a 10 × 10 m slab 3 m up: 54 shores' )`: 6 stringer lines (`( 10 − 0.6 ) / 2.1` → 5
    spaces), 9 shores each (`( 10 − 0.6 ) / 1.2` → 8 spaces), 26 joists, 34 sheets of ply; every
    shore's height `3 − 0.019 − 0.165 − 0.225 = 2.591` → the 1.8-3.0 m size (the smallest whose
    range holds it).
  - `test( 'an L-shaped slab: only what\'s under it' )`: every shore and joist end is inside the
    outline; a line across the notch is two.
  - `test( 'sloping ground: heights by the ground under each shore' )`: ground falling 10 % → the
    shores' heights differ by the fall between them; 5 m up → `shore-long`, frames take it.
  - `test( 'frames: legs within 22 kN, jacks within their travel' )`.
  - `test( 'drops: the shores under them carry the thicker slab' )`: a 0.3 m drop under a 200 mm
    slab: shores inside it checked at 0.5 m (24 × 0.5 + 0.5 + 2.4 = 14.9 kPa × 2.52 m² = 37.5 kN →
    `drop-load`).
  - `test( 'reshores and on grade' )`: `reshores: 2` → 108 reshores counted; on grade → no shores,
    contact 8 m².
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS.
- [ ] **Step 5:** Commit "Build: slab falsework laid out: deck, joists, stringers, post shores or frames by the ground under each, drops and reshores".

### Task 2.3: column forms

**Files:** `src/formwork-design.js`; `scripts/test-concrete.mjs`.

**Interfaces:** `columnForms( params, shape, levels )`, a plan as in Data shapes.
- **Job-built:** pressure (full head by default); stiffeners per face
  `max( 2, ceil( width / ply span ) + 1 )`, evenly; clamps from the bottom: the first at 0.15 m,
  each next at `stepDown( stiffener span at p( y ) × stiffener spacing, STEPS.clamps )`, where
  `p( y ) = min( design, ρ g ( h − y ) )`, at most 0.61 m, the last within 0.3 m of the top. Each
  clamp's load `p × spacing × width` against `CLAMP.side`; over: `clamp-load` stop. Over 0.9 m a
  side: `clamp-size` (heavier clamps or a wall form's walers and ties, makers' data).
- **Steel:** rating 100 kPa and `maxRate`; yokes every 0.6 m (drawing only).
- **Tube:** the nearest tube at or over the diameter (flag when it's more than 6 mm over:
  `tube-size`, "the nearest tube is 24 in (610 mm)"); `tube-check` over 3.6 m or 1.2 m.
- **Braces:** two at 90° on plan, four over 4.5 m; to 2/3 of the height at 60°.
- `quantities`: `{ ply, stiffeners, clamps, yokes, tube, braces, contact }`.

- [ ] **Step 1: Failing tests:**
  - a 0.4 m square column 3 m tall, full head (70.63 kPa): 3 stiffeners a face 0.2 m apart; the
    clamps' spacing is 18 in at the bottom (the stiffeners span 0.488 at 70.63 kPa × 0.2 m) and
    never less up the column; 6 to 9 clamps in all; each clamp's load ≤ 22 kN;
  - the same column at a 2 m/h rate (`placement: 'top'`): 63.67 kPa → fewer clamps;
  - steel forms on a 4 m column at full head (94.2 kPa) → under 100, none; 4.5 m (105.9) →
    `panel-rating` and its fastest pour;
  - a 600 mm round in a tube → the 24 in tube (610 mm), `tube-size` note; 4 m tall → `tube-check`.
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS.
- [ ] **Step 5:** Commit "Build: column forms: job-built ply with clamps up the column, steel forms, fibre tubes, and their braces".

### Task 2.4: Drawing slabs and columns; the Slab and Column tools

**Files:** `src/concrete-models.js`, `src/formwork-runs.js`, `src/concrete.js`,
`scripts/test-concrete-ui.mjs`.

- **Builders:** `deck` (ply over the outline at the soffit), `aluBeam` (an aluminium joist or
  stringer: the extrusion's top nailer, web and flanges, `PAINT.aluminium`), `h20` (timber flanges
  and web, `PAINT.timber`, its ends yellow), `postShore` (steel: an outer tube, inner tube, pin,
  base plate and head plate, `PAINT.strut`; aluminium: `PAINT.aluminium`), `frame` (two legs,
  rungs and its cross braces), `jack`, `sill`, `edgeForm`, `clamp` (a pair of steel bars with
  wedges round the column), `tube` (fibre tube, its brown-grey and a spiral seam line), `roundForm`,
  `reshore`.
- **Kinds:**
  - `slab`: label 'Slab', layer 'Slabs'; `snap: 'median'` of the ground under it (its soffit's
    height is over that); `resize`: `shape: 'points'`, `closed: true`, `dimensions: true` (each
    edge's length typed in, as a flatten area's: the shared `polygon-edit.js`, untouched),
    `valid: isSimple`.
  - `column`: label 'Column', layer 'Columns'; `snap: 'lowest'`; `resize`:
    `shape: p => p.section === 'round' ? 'circle' : 'rect'` (radius → width / 2).
- **Tools:**
  - **Slab**, `mode: 'line'`, `closes: true` (the loop must close: an open line finishes as
    nothing, with a toast): "Click round its outline; P for its level, thickness and shoring".
  - **Column**, `mode: 'point'`: "Click where it stands; dropped on a pad footing it stands on it".
- **P panel:**
  - slab: **Size** `thickness`; **Level** `levelBy`, `height` / `soffit`; **Shoring** `support`,
    `beams`, `buggies`, `reshores`; **Drops** an action "Drops at the columns under it"
    (`dropsAtColumns`) and "Clear drops"; **Concrete**; **View** `stage`.
  - column: **Size** `section`, `width`, `length`; **Level**; **Forms**; **Pour**; **Concrete**;
    **View**.
- **Readouts:**
  - slab: concrete, form contact ("108 m²: deck 100, edges 8"), `load` ("7.7 kPa: 4.8 dead, 0.5
    forms, 2.4 live (ACI 347)"), `shoring` (the summary: "aluminium joists at 16 in on aluminium
    stringers at 2.1 m, 54 steel post shores at 1.2 m (1.8-3.0 m), 19.4 kN each of 20; 34 sheets"),
    `reshores`, `checks`, `planning aid`.
  - column: concrete, form contact, pressure, `forms` ("Plyform with 3 stiffeners a face, 7
    column clamps from 18 in apart at the foot, 2 pipe braces"), `fastest pour`, `checks`,
    `planning aid`.
- **Shores on the ground:** `groundAt( u, v )` from `terrain.groundAt` through the slab's frame, so
  a slab over a dug pit gets longer shores in it; refreshed when the terrain changes there.

- [ ] **Step 1: Failing UI tests:**
  - `test( 'the Slab tool: an outline, shored to the ground' )`: click a 10 × 10 square → 54
    shores drawn (`group.userData.falsework.shores`), the deck at the soffit, every shore's foot
    within 0.02 of the ground under it.
  - `test( 'a slab over a pit: longer shores in it' )`: an excavation under half of it → those
    shores are as much longer as the pit is deep, flagged once past the size.
  - `test( 'frames and on grade' )`.
  - `test( 'edges typed in' )`: the edge dimension typed to 12 m → the outline changes and the
    counts follow.
  - `test( 'the Column tool: forms by section, on a pad footing' )`: a column clicked on a pad
    stands on it; round → a tube; the clamps' count as `columnForms(…)`.
  - `test( 'drops at the columns' )`: four columns under a slab → four drops, the shores in them
    shorter.
  - `test( 'stripped: the slab and its reshores' )`.
  - `SAVED` / `SAVED_2` pours, placed in a page through `models.load`, save back the same.
  - Screenshots: `slab-shores.png`, `slab-frames.png`, `slab-from-below.png`,
    `column-job-built.png`, `column-tube.png`.
- [ ] **Step 2:** FAIL. **Step 3:** Implement.
- [ ] **Step 4:** `test:concrete-ui` → PASS. Look: joists on stringers, stringers in the shores'
  heads, shores on the ground (none floating, none through it), clamps round the forms. Then
  `test:trench-ui` and `test:excavation-ui` unchanged.
- [ ] **Step 5:** Commit "Build: Slab and Column tools: slabs on post shores or frames with reshores, columns in clamped ply, steel or tubes".

---

## Section 3: rebar in every pour, the bar list, and the cover checks

### Task 3.1: rebar-design.js: bars where they go

**Files:** create `src/rebar-design.js` (imports `rebar-sizes.js`, `concrete-design.js`,
`polygon.js`); `scripts/test-rebar.mjs`; the rebar keys in `concrete-design.js`'s
`defaultsFor`, `normalise*` and `save*` (Data shapes), whose absence means the defaults, so
`SAVED` and `SAVED_2` still round-trip unchanged.

**Interfaces:** `pourRebar( kind, params, shape, levels, { on } )` → a rebar plan (Data shapes);
`on` is the footing a wall or column stands on (its params and shape), for the dowels.

- **Covers:** each face's from `coverFor` (or `params.cover` where set): a footing's bottom (and
  its sides when `earth`) against the earth; the rest by exposure, as a slab-wall or a
  beam-column member.
- **Strip footing:** `longCount` bars along the bottom, spread evenly across the width between the
  covers, on top of the cross bars where there are any; laps at the stock length, staggered;
  at each bend, the outer bars run on and corner bars (an `L` with a lap each way) lap the inner;
  a loop's bars lap where they close. `crossAt` bars across (straight, the width less the covers).
  `topCount` bars along the top.
- **Pad:** a bottom mat both ways at `matAt` (the long way below), the first and last at the
  cover plus half a spacing at most; `topMatAt` likewise at the top.
- **Wall:** curtains (one centred, two at each face's cover); verticals at `vertAt` per curtain,
  from the bottom cover (or the footing's top, lapping the dowels) to the top less its cover;
  horizontals at `horizAt` outside the verticals, continuous with laps (top-bar laps, `k1` 1.3),
  corner bars at the bends both faces, a loop lapped where it closes, `U` bars at a two-curtain
  wall's free ends. **Dowels** with `dowels` on a footing: an `L` per vertical, its foot a 90°
  hook resting on the footing's bottom bars, standing up a class B lap past the footing's top.
- **Slab:** the bottom mat both ways at `botAt` (each line across the outline clipped to it less
  the edge cover: `clipLine`), the top mat at `topAt` where set; chairs every 1 m both ways under
  the bottom mat (high chairs under the top); bars longer than stock lapped. On grade: the mat at
  mid-depth unless the top is set (a note: a slab on grade's steel is usually one mat).
- **Column:** verticals round the cage (rect: the four corners, then evenly along the faces; round:
  evenly on the circle), inside the ties, from the bottom (or the pad's top, lapping its dowels)
  to the top plus a compression lap when `lapAbove`. **Ties:** `tie` shapes at `tieAt` or the
  most allowed, the first half a spacing up, with crossties where a bar would be more than
  150 mm clear of a held one; round: `hoop`s, or a `spiral` at the pitch. **Dowels** from a pad
  under it: an `L` per vertical, hooked on the pad's bottom mat, a compression lap above its top.
- Each bar's `runs` are its centrelines in the drawing frame, so drawing, counting and checking
  use the same bars.

- [ ] **Step 1: Failing tests** (`test-rebar.mjs`):
  - `test( 'a strip footing: bars along, laps at stock length, corner bars at a bend' )`: 20 m
    straight, 2 × 15M → each line 20 − 2 × 0.075 = 19.85 m in two bars lapped 0.6: 4 bars; an L
    10 + 10 → corner bars `L` 0.6 + 0.6 for each line.
  - `test( 'a pad: the mat each way inside the cover' )`: 1.5 m, 15M at 0.3 → 6 bars each way (`( 1.5 − 2 × 0.075 ) / 0.3` → 5 spaces), 1.35
    m each, the long way below.
  - `test( 'a wall: curtains, verticals and horizontals, dowels into its footing' )`: 10 m × 2.4 ×
    0.2 (one curtain at 200 mm; two at 250), 15M at 0.4: 26 verticals (`ceil( ( 10 − 2 × 0.04 ) /
    0.4 ) + 1`), 7 horizontals (`( 2.4 − 2 × 0.04 ) / 0.4` → 6 spaces), each 10 m line in one bar (under stock); on a
    300 footing: 26 `L` dowels, 0.6 lap above.
  - `test( 'a slab: mats clipped to the outline' )`: 10 × 10, 15M at 0.3 → 35 bars each way (`( 10 − 0.04 ) / 0.3` → 34 spaces), each
    9.96 m (10 − 2 × 0.02 cover at N); an L-shaped slab: bars split across the notch; chairs about
    100.
  - `test( 'a column: cage, ties at the code\'s spacing, crossties' )`: 0.4 square, 8-25M, 10M ties:
    the most spacing min( 16 × 25.2, 48 × 11.3, 400 ) = 400 mm → ties at 0.4, the first at 0.2:
    8 ties in 3 m (0.2 to 2.6 m every 0.4, and one 0.2 under the top); no crossties (each face's
    middle bar is 121 mm clear of its corner bars: the bars' centres 0.4 − 2 × ( 0.030 + 0.0113 +
    0.0126 ) = 0.292 apart corner to corner); 12-25M in a 0.6 m square: a crosstie on each face
    (two bars side by side between the corners, neither held).
  - `test( 'every bar is inside the concrete with its cover' )`: for every kind, every point of
    every run is at least `cover + db / 2` from each face (against the shape).
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS; `test:concrete` (with `SAVED`,
  `SAVED_2`) unchanged.
- [ ] **Step 5:** Commit "Build: rebar placed in footings, walls, slabs and columns: mats, curtains, cages, laps and dowels".

### Task 3.2: The bar list

**Files:** `src/rebar-design.js`; `scripts/test-rebar.mjs`.

- [ ] **Step 0: Shape codes.** Read the RSIC Manual of Standard Practice's and ACI SP-66's bar
  bending figures and fill `SHAPE_CODES = { straight: { rsic, aci }, … }`. A code that can't be
  confirmed stays `''`, and `docs/concrete.md`'s "To check" lists it. Commit with Task 3.2.

**Interfaces:**
- `barList( plan, label )` → rows `{ mark, size, count, length, shape, code, legs, mass, where }`,
  marked in turn (`F1-1`, …), one row per size, shape and set of legs (legs to 5 mm), sorted by
  size (largest first) then mark; `mass = count × length × kg/m`.
- `barTotals( rows )` → `{ bySize: { '15M': { count, metres, kg } }, kg, lb }`.
- `barListCsv( rows, { code } )` → CSV with a header: `Mark,Size,Count,Length (m),Length (ft-in),Shape,Code,A,B,C,D,Mass (kg),Where`.
- `projectBarList( pours )` → every pour's rows together, with totals by size: for the "all pours"
  card.
- `lengthText( m, code )`: "9.85 m (32'-4")".

- [ ] **Step 1: Failing tests:**
  - the 10 m wall's list: `W1-1` 15M × 26 verticals, `W1-2` 15M × 7 horizontals, `W1-3` 15M × 26
    dowels `L`; the mass by size and the total as count × length × 1.570 summed;
  - the column's: verticals, ties (`tie` with legs A, B and the 135° hooks in its length),
    crossties;
  - the CSV's header and a row exactly; ft-in for 9.85 m is `32'-4"` (rounded to the inch);
  - `projectBarList` of a footing and a wall sums their 15M.
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS.
- [ ] **Step 5:** Commit "Build: bar lists: marks, counts, lengths, shapes and mass by size, and CSV".

### Task 3.3: Cover and detailing checks

**Files:** `src/rebar-design.js`; `scripts/test-rebar.mjs`.

`rebarFlags( kind, params, shape, plan, { on } )`, each with its source:
- `cover-low`: a set `cover` under the table's ([A23.1] Table 17 / [ACI318] 20.5.1.3.1);
- `spacing-tight`: clear spacing under the least ([A23.1] 6.6.5.2 / [ACI318] 25.2);
- `spacing-wide`: over the most ([A23.3] / [ACI318]);
- `steel-low`: under the least ratio, each direction (slabs and footings), vertical and
  horizontal (walls), or 1 % (columns): stop for a column, warn otherwise;
- `steel-high`: a column over 8 %, or 4 % where it laps (a note);
- `curtains`: one curtain in a wall over 210 mm (10 in): a warn;
- `wall-fit`: two curtains, two covers and the bars don't fit the thickness: a stop;
- `dowel-hook`: a wall's dowel hook needs more than the footing gives
  (`depth − bottom cover − the bottom bars`): a warn with what would do ("deepen it to 330 mm,
  or 10M dowels");
- `dowel-compression`: a column's dowels' compression development more than the pad gives;
- `column-bars`: under 4 (6 in a spiral);
- `tie-size`, `tie-spacing` (over the most), `spiral-pitch`;
- `lap-room`: a lap longer than the leg it's in (a short wall leg: bend the bars round);
- `no-bars`: a note when a pour has none (`longCount: 0` …): plain concrete, the engineer's call.

- [ ] **Step 1: Failing tests:**
  - a 300 mm strip footing with 15M bars and 15M dowels: 300 − 75 − 16 = 209 mm under the 224 mm
    15M hook (confined) → `dowel-hook`; 10M dowels (158 mm) → none;
  - a 25M column on a 400 mm pad with a 15M mat both ways: 400 − 75 − 32 = 293 mm under 484 →
    `dowel-compression`; a 600 pad (493) → none;
  - a 250 mm wall with one curtain → `curtains`; 15M in a 200 wall: the most is the lesser of 3 × 200 = 600 and 500, so 0.5 passes and 0.55 is
    `spacing-wide`;
  - a 200 mm slab with 10M at 0.5 → 200 mm²/m under 400 → `steel-low`;
  - 0.4 square with 4-15M → 800 / 160,000 = 0.5 % → `steel-low` stop; 8-25M → 2.5 %, none;
  - cover set to 25 mm at F-2 in a wall → `cover-low`;
  - 25M at 25 mm clear → `spacing-tight`.
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS.
- [ ] **Step 5:** Commit "Build: rebar checks: cover, spacing, least and most steel, curtains, dowel embedment, ties and laps".

### Task 3.4: Drawing the bars, the stages, the bar list card

**Files:** create `src/rebar-runs.js`, `src/bar-list-card.js`, `src/concrete.css`;
`src/concrete-models.js` (a `bar` builder: a rod at the bar's diameter, 6 segments, merged per
size; `chair`); `src/concrete.js`; `scripts/test-concrete-ui.mjs`.

- **Drawing:** every bar's runs with `PAINT.rebar` (a new paint: rusty steel); over 4000 bars, the
  mats as hatched sheets (and the readout says so). Mesh name `'rebar'`; `group.userData.rebar`
  with the counts by mark.
- **Stages:** `bars` shows the bars (and chairs) only; `formed` the forms and bars; `poured` and
  `stripped` no bars. The **Rebar** Show panel row hides every pour's bars.
- **P panel:** a **Rebar** section in every kind with its keys (sizes from `BAR_OPTIONS( code )`;
  switching `code` soft-converts every size in the pour, one undo step); readouts:
  `rebar` ("412 kg (908 lb): 15M 412 kg; 78 kg/m³"), `laps` ("15M 600 mm, top bars 800 (CSA
  A23.3 class B at 25 MPa)"), `cover` ("75 bottom, 40 sides and top (F-2)"), and the rebar flags
  in `checks`.
- **Actions:** `Bar list` opens the card for the pour; `Bar list (all pours)` for every pour in the
  project.
- **The card** (`bar-list-card.js`, styled in `concrete.css` after the profile card): a table of
  the rows, the totals by size, a **Copy as CSV** button (`navigator.clipboard.writeText`, with a
  toast) and **Download CSV** (a Blob link, `<label>-bar-list.csv`), and Esc closes it (as the
  profile card's).

- [ ] **Step 1: Failing UI tests:**
  - `test( 'bars drawn where planned, inside the concrete' )`: a wall on a footing, a slab, a
    column: `userData.rebar` counts equal `pourRebar(…)`'s; the rebar meshes' bounding box is
    inside the pour's less the cover (± the bar's radius).
  - `test( 'stages: bars only, formed, poured' )`.
  - `test( 'the bar list card, and its CSV' )`: open it, the rows' marks and masses as
    `barList(…)` gives; Copy writes the CSV (grant clipboard permissions in the context).
  - `test( 'switching to ACI converts the sizes' )`: 15M → #5, the laps and covers in the readouts
    in inches.
  - `test( 'checks in the P panel' )`: a 25M column on a 400 pad → `dowel-compression` in the
    checks.
  - `SAVED` and `SAVED_2` still save back the same in the page.
  - Screenshots: `wall-bars.png`, `slab-mats.png`, `column-cage.png`, `footing-dowels.png`,
    `bar-list.png`.
- [ ] **Step 2:** FAIL. **Step 3:** Implement.
- [ ] **Step 4:** `test:concrete-ui` → PASS. Look: bars inside the forms, mats on chairs, dowels
  hooked on the footing's bars and lapping the verticals, ties round the column's bars.
- [ ] **Step 5:** Commit "Build: rebar drawn in every pour, the bars-only stage, and the bar list card with CSV".

---

## Section 4: MCP and docs

### Task 4.1: MCP: add_concrete, get_project and view_site

**Files:** `worker/drive/mcp.js`, `scripts/test-build-mcp.mjs`.

- **Imports:** the pure modules (`concrete-design.js`, `formwork-design.js`,
  `falsework-design.js`, `rebar-design.js`, `rebar-sizes.js`, `concrete-sizes.js`). Check the
  Worker bundle has no three.js (`npm run build:drive`, then search the bundle).
- **`add_concrete`** (after `add_manhole`):
  - `element`: `strip-footing` | `pad-footing` | `wall` | `slab` | `column`.
  - **Where:** `points` (strip footing, wall: 2 to 50, `loop: true` to close; slab: 3 to 50, no
    edges crossing) or `east`, `north`, `heading` (pad, column).
  - **Size:** `width`, `length`, `depth`, `thickness`, `height`, `diameter` (a round column),
    `section`.
  - **Level:** `bottom` (m above the site point) or `soffit` / `soffit_height` (a slab); `on`
    (the get_project index of the footing a wall or column stands on; needs `version`).
  - **Forms:** `forms` (by element), `tie`, `stud`, `waler`; a slab's `support`, `beams`,
    `reshores`, `buggies`; **pour:** `rate`, `temp`, `cement`, `placement`.
  - **Concrete:** `fc`, `exposure`, `code` (`csa` | `aci`).
  - **Rebar:** `bars`: an object by element (`{ size, count }` along a strip; `{ size, spacing }`
    for mats, `{ vertical: { size, spacing }, horizontal: { size, spacing }, curtains }` for a wall,
    `{ size, count, ties: { size, spacing } }` for a column), sizes refused unless in the code's
    table.
  - Anything that doesn't go with the element is refused, naming what does (as `add_manhole`'s
    `rail_posts`).
  - Stored as the editor saves it (`save*`), labelled in turn by kind.
  - **The reply:** what was placed and its level; the concrete to order (m³ and yd³); form contact;
    the forms' summary (on level ground: the slab's shores from flat ground at its level); the rebar
    mass by size and total; "Checks: …" for any stop or warn; the planning aid; and that the bar
    list is in the editor.
  - The description says, in one clause each, what each element takes, the form systems with their
    limits, the default bars, and that it's a planning aid (Global Constraints' words).
- **`get_project`:** a pour lists `element`, `label`, its size, `volume` (m³), `forms`, `stage`,
  `rebar_kg`, and its `points` on the site (as a trench's); a wall or column on a footing its
  `on` (that footing's index). Old items describe exactly as before.
- **`view_site`:** `COLOURS.concrete = [ 190, 190, 184 ]`; footings and walls their outline
  polygon (`stripOutline`), pads and square columns boxes, round columns circles, slabs their
  outline, light fill; labelled with the index and label.

- [ ] **Step 1: Failing tests** (`scripts/test-build-mcp.mjs`, after `npm run build:drive`, free
  ports):
  - each element added with defaults → stored params exactly `save*`'s; the reply's volume and
    forms summary as the pure modules give them;
  - a wall with `on` a strip footing's index → `levelBy: 'footing'`, `on: <its id>`; a stale
    `version` → refused, as the trenches' links are;
  - `forms: 'tube'` on a square column → refused; `bars.size: '#5'` with `code: 'csa'` → refused;
  - a hand-set wall 3.6 m at 2 m/h → the reply has "Checks:" and the fastest pour;
  - a slab → its shore count in the reply;
  - `get_project` lists each pour's fields; the old expectations unchanged;
  - `view_site` draws them (the shapes list has their types);
  - the tool list gains `add_concrete` (update any snapshot of the list).
- [ ] **Step 2:** FAIL. **Step 3:** Implement.
- [ ] **Step 4:** `test:build-mcp` → PASS; `test:build-worker` (its ports set) unchanged.
- [ ] **Step 5:** Commit "Build MCP: add_concrete places footings, walls, slabs and columns with forms and bars; get_project and view_site report them".

### Task 4.2: Docs, a full run, and the branch

- [ ] **`docs/concrete.md`** (new), in the voice of `docs/shoring.md`:
  - **What it's for**, and the planning-aid paragraph.
  - **The tools:** Footing, Wall, Slab, Column: how each is drawn, its handles, links (a wall or
    column on a footing), stages and the Show panel rows.
  - **Formwork:** pressure (the formulas, Cw and Cc, what raises it, the fastest pour), the
    three-span checks and the spacing steps, each wall system, footing forms, column forms, with a
    readout example taken from a test.
  - **Slab falsework:** loads, the grid search, the layout, shores by the ground, frames, drops,
    reshores, edges and guardrails.
  - **Rebar:** sizes in both systems, cover by exposure, laps and hooks in both codes, each
    element's bars, the bar list and its CSV, the checks.
  - **A rules table** (Where / Rule / Source), every "tool default" marked.
  - **WorkSafeBC and CSA:** what Part 20, Part 11, S269.1, S269.3, A23.1 and A23.3 say that the tool
    uses, with section numbers the builder has read, and the US equivalents named.
  - **To check:** every "(verify)" figure and every blank shape code.
  - **For developers:** the modules, the plans' shapes, `window.twin.concrete`, the tests.
- [ ] **`docs/build.md`:**
  - in the tools section, one paragraph: the four concrete tools, a pointer to concrete.md;
  - in "Connecting Claude", an `add_concrete` bullet and the `get_project` fields.
- [ ] **Run every suite this touched, one at a time, free ports:**
  - `test:concrete`, `test:rebar`, `test:trench`, `test:manhole`, `test:trench-shoring`,
    `test:excavation`, `test:shoring` (Node);
  - `test:concrete-ui`, `test:trench-ui`, `test:excavation-ui`, then `npm run build:drive` and
    `test:build-mcp`.

  Stop every server and browser this run started, by PID, and check none is left.
- [ ] **Screenshots for review:** `TEST_SCREENSHOTS=<scratch>` on `test:concrete-ui`. Check each by
  eye: members on their supports, nothing floating, bars inside the concrete, shores on the ground.
- [ ] **Commit** "Docs: concrete: formwork, falsework and rebar". The branch is left for review;
  never pushed.

## Self-review

- **Coverage of the ask:**
  - strip and pad footings (Tasks 1.4, 1.5, 1.7), walls in job-built ply with walers, ties and
    kickers or in gang and hand-set panels (1.5, 1.7), volume and form area (1.4);
  - suspended slabs on post shores or frames with beams and joists, reshoring, form area and shore
    count (2.1, 2.2, 2.4);
  - bars at real sizes and spacing: mats, dowels, ties and stirrups (3.1), cover checks (3.3), a bar
    list with mass (3.2, 3.4);
  - square and round column forms with clamps, and cages (2.3, 2.4, 3.1);
  - pressure from pour rate, temperature and unit weight driving the tie and stud spacing (1.2,
    1.5, 2.3);
  - both bar systems and both codes (1.3, 3.4);
  - readouts, flags with sources, saved only when set (every task), MCP and get_project (4.1),
    docs (4.2).
- **Each figure:** a published value marked "verify", a makers' figure marked so, or "tool
  default". None is presented as a design.
- **No placeholders:** every function named is defined in an earlier task or already exists:
  `pathOf` (trench-design.js), `polygonArea`, `isSimple`, `insidePolygon`, `perimeter`
  (polygon.js), `Parts`, `PAINT` (shoring-models.js), `registerKind`, `sidebar.addTool`,
  `layers.addLayer`, `terrain.groundAt`. New here: the modules under Architecture and everything in
  their Interfaces.
- **Worked numbers:** every expected number in a test was worked out from the Decisions'
  figures before writing this plan; a verified figure that differs moves them, and the commit says
  which.

## Follow-ups (not in this plan)

- **The owner's note on excavation shoring:** "the shoring for the big excavations was huge
  overkill... the tiebacks are good, but the amount of struts and things, I feel like those are
  vast overkill. You do like 3 rows with the vertical supports." A separate plan should review
  `excavation-design.js`'s support levels (`suggestedLevels`, `LEVEL_SPACING`), strut spacing
  (`STRUT_SPACING`), king posts and corner braces against how such pits are really braced (fewer
  levels with heavier walers, rakers, or tiebacks where they fit), with the same sources.
- "Dig for it": a footing's action that places the excavation or trench it needs (its size plus
  working room, sides for the soil).
- Beams and beam forms; stairs; slab-on-grade joints; embeds, sleeves and blockouts.
- Column clamps and wall walers spaced by the pressure up the height for walls too (walls keep one
  spacing in this plan).
- Pour sequencing and cure/strip dates; a concrete schedule across pours.
- The bar list in the CAD workflow's print sheets, once both have landed.
