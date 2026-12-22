# Add a Tender Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Turn a tender's documents, read by the person's own Claude, into a private World Drive Build project with the work laid out, its assumptions listed and its quantities checked.

**Architecture:** Pure modules in `src/` hold the tender's data, assumptions and quantity check, and are shared by the Worker, the editor and the tests. A new `worker/drive/mcp-tender.js` adds three tools to the connector, as `mcp-shapes.js` does. The tender is a layout extra shown by a panel in the editor; the dashboard reads its closing date.

**Tech Stack:** Plain ES modules, Vite 8, Cloudflare Worker and D1, `node --test`, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-22-build-tenders-design.md`

## Global Constraints

- Tabs, mr.doob spacing, plain-English comments, as the files around it.
- No new dependency, table, migration or outside service.
- Modules imported by the Worker have no three.js and no DOM.
- No prices, document text or documents are stored.
- A tool that lays out a tender saves nothing unless `confirmed` is `true`.
- Text from a tender goes on a page with `textContent`; its link is used only if it's `https:`.
- Utilities are always described as "for planning, never for digging by".
- Run UI suites one at a time, with no edits to `src/` while they run.
- Push only to `claude/sharp-wright-gbvxd3`. No pull request. No model name in code or commits.

## Review Focus

1. A street with several blocks, or cross streets given in the other order: the line still runs from `from` to `to`, whole. (Task 2)
2. A run over 1000 m: laid as several trenches, with the length counted once. (Task 3)
3. A closing date with no time, or one already past: no invented time, and "Closed". (Tasks 1, 5)
4. A second addendum after the person moved a trench: the preview names what would be lost, and their own items stay. (Task 4)
5. A site outside our Vancouver, or a street that isn't there: a plain answer saying what to do instead, not an error. (Task 2)

---

### Task 1: The tender's data and dates

**Files:**
- Create: `src/tender-design.js`, `scripts/test-tender.mjs`
- Modify: `package.json` (`"test:tender": "node --test scripts/test-tender.mjs"`)

**Interfaces:**
- Produces:
  - `normaliseTender( data ) -> tender | null`: `{ title, number, owner, closes, zone, url, documents: [ string ], addendum, schedule: [ { item, description, quantity, unit, measures } ], checked: [ line of checkQuantities, Task 3 ], assumed: [ { what, value, why } ], laid: [ { id, was: string } ], phases: [ phase id ] }`. Null without a title.
  - `saveTender( tender ) -> object | null`: only the keys that are set.
  - `closing( tender, now ) -> { text, state: 'open' | 'soon' | 'closed' | 'unknown', days }`
  - `MEASURES = [ 'trench_length', 'excavation', 'bedding', 'backfill', 'paving', 'manholes', 'other' ]`

`closes` is `YYYY-MM-DD` or `YYYY-MM-DDTHH:MM`, wall time in `zone` (default `America/Vancouver`). Limits: title 200 characters, 40 documents, 200 schedule lines, 200 assumptions, 300 characters for any other text. `soon` is 7 days or less. A date with no time closes at the end of that day.

- [ ] **Step 1: Write the failing tests**

```js
const T = { title: 'Reed Road watermain', closes: '2027-01-21T14:00' };
test( 'a tender keeps what it knows and nothing else', () => {
	assert.equal( normaliseTender( { number: '1' } ), null );
	const t = normaliseTender( { ...T, url: 'javascript:alert(1)', price: 5, schedule: [ { item: '1', quantity: '418', unit: 'm3', measures: 'excavation' }, { item: '2', quantity: 'x', measures: 'nope' } ] } );
	assert.equal( t.url, '' );
	assert.equal( 'price' in t, false );
	assert.equal( t.zone, 'America/Vancouver' );
	assert.deepEqual( t.schedule.map( l => [ l.quantity, l.measures ] ), [ [ 418, 'excavation' ], [ null, 'other' ] ] );
	assert.deepEqual( normaliseTender( saveTender( t ) ), t );
} );
test( 'closing: to the minute in its own time zone', () => {
	const at = ( tender, iso ) => closing( normaliseTender( tender ), Date.parse( iso ) );
	assert.equal( at( T, '2027-01-21T20:59:00Z' ).state, 'soon' );
	assert.equal( at( T, '2027-01-21T21:01:00Z' ).state, 'closed' );
	assert.equal( at( T, '2027-01-01T00:00:00Z' ).state, 'open' );
	const day = { ...T, closes: '2027-01-21' };
	assert.equal( at( day, '2027-01-22T06:59:00Z' ).state, 'soon' );
	assert.doesNotMatch( at( day, '2027-01-01T00:00:00Z' ).text, /:/ );
	assert.equal( at( { ...T, closes: '2027-02-31' }, '2027-01-01T00:00:00Z' ).state, 'unknown' );
} );
```

- [ ] **Step 2: Run `npm run test:tender`.** Expected: FAIL, module not found.
- [ ] **Step 3: Implement the four exports.** Offsets come from `Intl.DateTimeFormat` with `timeZone`; an unknown zone falls back to the default. BC has stayed on daylight time (UTC-7) since 8 March 2026: use that for `America/Vancouver` from then on, as older browsers' zone data has winter an hour out. `text` always gives the date and time as printed.
- [ ] **Step 4: Run `npm run test:tender`.** Expected: PASS.
- [ ] **Step 5: Commit** `Tenders: what's kept about one, and when it closes`.

### Task 2: Streets and utilities for Claude

**Files:**
- Create: `scripts/vancouver/streets.mjs` (writes `drive/public/vancouver/streets/<i>_<j>.json`), `src/vancouver/street-line.js`, `src/vancouver/mains.js`, `worker/drive/mcp-tender.js`
- Modify: `src/vancouver/utility-shapes.js` (`SYSTEMS`, `CITIES`, `mainsOf` move to `mains.js` and are exported from here again), `worker/drive/mcp.js` (call `tenderTools( TOOLS, kit )` after `shapeTools`), `scripts/test-build-mcp.mjs:437`, `docs/vancouver.md`
- Test: `scripts/test-vancouver.mjs`, `scripts/test-build-mcp.mjs`

**Interfaces:**
- Produces:
  - `sameStreet( a, b ) -> boolean`: ignores hundred blocks ("6600", "4200-4300"), case, and Avenue/Ave/Av, Street/St, Drive/Dr, Road/Rd, Place/Pl, Crescent/Cres/Cr, Way/Wy, Court/Crt/Ct, Boulevard/Blvd, Highway/Hwy/Hy, Lane/Ln, and East/E, West/W, North/N, South/S. Direction and "Lane By" still count.
  - `streetLine( roads, { street, from, to }, near: [ x, y ] ) -> { points: [ [ x, y ] ], width, className, city, blocks } | { problem: string }`, in the map's frame. `roads` is `[ { id, name, city, class, width, line } ]`.
  - `crossingsOf( mains, line, beside = 2 ) -> { crosses: [ { main, at: [ x, y ], along } ], beside: [ { main, metres } ] }`
  - `tenderTools( tools, kit )`
  - Tools `find_street { project_id, street, from, to }` and `list_utilities { project_id, points }`; both read only, positions in metres east and north of the site point.

A street file holds the streets that touch its 2 km square, so a street on an edge is in both. Each has its `id`, its place in `roads.gz`; `find_street` drops repeats by it. `width` is null where the data has 0 (all but Burnaby), and the reply says it isn't published. A street with no name never matches. `find_street` reads the squares within 1 km of the site point. `list_utilities` takes 2 to 50 points, at most 1000 m, and reads the 500 m `.u.gz` tiles along them; a missing tile means nothing is mapped there. A street's blocks and its cross streets meet to about 0.1 m, not exactly: join ends within 1 m.

- [ ] **Step 1: Write the failing tests** in `scripts/test-vancouver.mjs`

```js
const block = ( name, line ) => ( { name, line, city: 'City of Vancouver', class: 'Local', width: 8.5 } );
const GRID = [ block( '100 Oak St', [ 0, 0, 0, 100 ] ), block( '200 Oak St', [ 0, 200, 0, 100 ] ), block( '900 W 1st Av', [ - 50, 0, 50, 0 ] ), block( '900 W 3rd Av', [ - 50, 200, 50, 200 ] ), block( 'Lane By 100 Oak St', [ 40, 0, 40, 200 ] ) ];
test( 'a street between its cross streets, whichever way its blocks were drawn', () => {
	assert.deepEqual( streetLine( GRID, { street: 'Oak Street', from: 'West 1st Avenue', to: 'W 3rd Ave' }, [ 0, 0 ] ).points, [ [ 0, 0 ], [ 0, 100 ], [ 0, 200 ] ] );
	assert.deepEqual( streetLine( GRID, { street: 'Oak St', from: 'W 3rd Av', to: 'W 1st Av' }, [ 0, 0 ] ).points.at( - 1 ), [ 0, 0 ] );
	assert.match( streetLine( GRID, { street: 'Oak St', from: 'W 1st Av', to: 'W 9th Av' }, [ 0, 0 ] ).problem, /W 9th Av/ );
	assert.equal( sameStreet( 'E 1st Av', 'W 1st Av' ), false );
} );
test( 'what a new pipe crosses and runs beside', () => {
	const mains = [ { system: 'water', line: [ - 10, 50, 10, 50 ] }, { system: 'storm', line: [ 1.5, 0, 1.5, 100 ] }, { system: 'sanitary', line: [ 9, 0, 9, 100 ] } ];
	const { crosses, beside } = crossingsOf( mains, [ [ 0, 0 ], [ 0, 100 ] ] );
	assert.deepEqual( crosses.map( c => [ c.main.system, c.along ] ), [ [ 'water', 50 ] ] );
	assert.deepEqual( beside.map( b => b.main.system ), [ 'storm' ] );
} );
test( 'the street squares hold every street, each small enough to read', () => {
	// Every road id in roads.gz is in at least one square; no file is over 200 kB.
} );
```

Write the third test's body to its comment. Add `streets` to `want` in "every tile the index names is there". Assert too that `East 1st Avenue` is `E 1st Av` and `Canada Way` is `Canada Wy`.

The MCP suite's account holds two projects and already has two. Put its new tests after the phases test, and delete one through `/build/api/layouts/:id` before making each new one, as its blank-site test does. Raise its `HOURLY` if the new calls run into it.

 In `scripts/test-build-mcp.mjs`, add the new names to the tool list and a test that: `find_street` for Carnarvon St from W 41st Av to W 43rd Av on a project at 49.2338, -123.1731 gives a line 217 m long, within 2 m; `list_utilities` along it names at least one main and contains "never for digging by"; on a project outside `BOUNDS`, and on a blank site, both reply without `isError` and point to `view_site`.

- [ ] **Step 2: Run `npm run test:vancouver`.** Expected: the new tests FAIL.
- [ ] **Step 3: Move `SYSTEMS`, `CITIES` and `mainsOf` to `src/vancouver/mains.js`**, then write `street-line.js`, `streets.mjs` and generate the squares.
- [ ] **Step 4: Write the two tools in `mcp-tender.js`** through `env.ASSETS.fetch`, unzipping with `DecompressionStream`. Every main gives its system, size, material, year, owner, and its published inverts or "depth not published".
- [ ] **Step 5: Run `npm run test:vancouver` and, after `npm run build:drive`, `npm run test:build-mcp`.** Expected: PASS.
- [ ] **Step 6: Commit** `Claude can find a street and what's buried under it`.

### Task 3: From a tender's runs to things on the site

**Files:**
- Create: `src/tender-layout.js`
- Modify: `scripts/test-tender.mjs`

**Interfaces:**
- Consumes: Task 1; `trench-design.js` (`normaliseTrench`, `saveTrench`, `trenchGeometry`, `trenchVolumes`, `pathPlacement`, `pathOf`, `pointAt`); `manhole-design.js`; `phases.js`.
- Produces:
  - `layOut( spec, newId ) -> { items: [ { config, phase: name | null } ], phases: [ name ], assumed, notes, measured }`
  - `spec.runs: [ { name, system, material, size_mm, od_mm, points: [ { east, north } ], length_m, cover_m, depth_start, depth_end, sides, soil, phase } ]`, `spec.structures: [ { type, label, east, north, depth, sides, soil, phase } ]`, `spec.laydown: [ { label, east, north, width, length, heading, assumed } ]`, `spec.phases: [ name ]`
  - `measured: { trench_length, excavation, bedding, backfill, paving, manholes }`
  - `checkQuantities( schedule, measured ) -> [ { item, description, unit, tender, ours, difference, state: 'same' | 'look' | 'not-checked' } ]`

`system` is `water`, `sanitary`, `storm`, `forced` or `duct`. Values assumed are the spec's table, exactly. Also listed when not given: the soil, where sides are sloped or stepped; a structure's depth, sides and soil. "Deep" for a trench box is to the trench's floor, bedding included, as `trenchFlags` has it. A run's items are named after the run. Paving is the trench's top width times its length, on level ground. Excavation, bedding and backfill are the trenches' only, and a note says manhole pits aren't in them; `manholes` counts type `manhole` alone. "Within 10 %" is of the tender's own quantity. A run whose drawn length is over 10 % off `length_m` gets a note. Units understood: m, lin m, l.m., m2, m², m3, m³, cu.m, ea, each; any other unit is not checked. A trench is in its own run's phase only, as it's filled in before the next; laydown is in every phase. Structures go in the phase of the run that ends nearest, within 5 m, else in every phase. With `spec.phases` given, a run or structure goes in the one it names in its own `phase`, else in every phase. Past 28 runs, the rest share the last run's phase, so there are never more than 30.

- [ ] **Step 1: Write the failing tests**

```js
let n = 0; const id = () => `t${ ++ n }`;
const run = more => ( { name: 'Watermain A', system: 'water', material: 'di', size_mm: 200, points: [ { east: 0, north: 0 }, { east: 0, north: 100 } ], ...more } );
test( 'a water main from what a schedule says, its guesses listed', () => {
	const { items, assumed, measured, phases } = layOut( { runs: [ run() ] }, id );
	assert.equal( items[ 0 ].config.kind, 'trench' );
	assert.equal( items[ 0 ].config.params.od, 0.23 );
	assert.equal( items[ 0 ].config.params.depthStart, 1.43 );
	assert.equal( items[ 0 ].config.params.method, 'box' );
	assert.deepEqual( assumed.map( a => a.what ), [ 'Watermain A: cover', 'Watermain A: outside diameter', 'Watermain A: sides', 'Watermain A: bedding', 'Phases' ] );
	assert.equal( measured.trench_length, 100 );
	assert.deepEqual( phases, [ 'Site set-up', 'Watermain A', 'Restoration' ] );
} );
test( 'what the documents say isn\'t called assumed', () => {
	const { assumed } = layOut( { runs: [ run( { cover_m: 1, od_mm: 222, sides: 'sloped' } ) ], phases: [ 'All of it' ] }, id );
	assert.deepEqual( assumed.map( a => a.what ), [ 'Watermain A: soil', 'Watermain A: bedding' ] );
} );
test( 'a run over 1000 m is laid in parts and measured once', () => {
	const { items, measured } = layOut( { runs: [ run( { points: [ { east: 0, north: 0 }, { east: 0, north: 2300 } ] } ) ] }, id );
	assert.equal( items.length, 3 );
	assert.equal( Math.round( measured.trench_length ), 2300 );
} );
test( 'the schedule against the mock-up', () => {
	const line = ( quantity, unit, measures ) => ( { item: '1', description: '', quantity, unit, measures } );
	const states = checkQuantities( [ line( 220, 'm3', 'excavation' ), line( 105, 'lin m', 'trench_length' ), line( 5, 'tonnes', 'bedding' ), line( null, 'm', 'trench_length' ) ], { excavation: 418, trench_length: 100, bedding: 20 } ).map( l => l.state );
	assert.deepEqual( states, [ 'look', 'same', 'not-checked', 'not-checked' ] );
} );
```

Add one asserting the cover table equals `SYSTEMS`' covers in `mains.js`.

- [ ] **Step 2: Run `npm run test:tender`.** Expected: the new tests FAIL.
- [ ] **Step 3: Implement `layOut` and `checkQuantities`.** Round the OD to 1 mm and the depth to 0.01 m. Refuse, with a message naming the run, fewer than 2 points, neither `size_mm` nor `od_mm`, or a system not listed. Split a run at 1000 m or 50 points, whichever comes first.
- [ ] **Step 4: Run `npm run test:tender`.** Expected: PASS.
- [ ] **Step 5: Commit** `Tenders: runs, manholes and phases from what the documents say`.

### Task 4: `lay_out_tender`

**Files:**
- Modify: `worker/drive/mcp-tender.js`, `worker/drive/mcp.js` (`INSTRUCTIONS`; `getProject` gives `tender`; `shareProject`'s reply), `scripts/test-build-mcp.mjs`

**Interfaces:**
- Consumes: `layOut`, `checkQuantities`, `normaliseTender`, `saveTender`, `kit().change`, `kit().ownProject`, `phases.js`.
- Produces: tool `lay_out_tender { project_id, tender, runs, structures, laydown, phases, confirmed, replace, version }`. The extra `layout.extras.tender`. `tender.laid` entries are `{ id, was }`, where `was` is an FNV-1a hash of the item's kind, params (through its kind's normalise and save), east, north, up and heading, keys sorted, so moving or editing it shows and the editor's own saving, locking or hiding doesn't.

The tool turns phase names into ids: a phase the project already has by that name is used, and `tender.phases` keeps the ids it added. `replace` takes those away with `removePhase` before adding new ones; where the project's own phases leave too little room, later runs share the last. A replace calls `change` with `renumbers: true`. A locked item (itself, its layer or its kind) stays and stays in `laid`, and the reply warns that the new one overlaps it: split that test out of `refuseLocked` as `isLocked( layout, item )`, used by both and added to `kit()`.

With no `runs`, only the tender's details are kept. A second tender on a project that has one is refused unless `replace` is true.

- [ ] **Step 1: Write the failing tests** in `scripts/test-build-mcp.mjs`:
  - Without `confirmed`: the reply has "Nothing is saved yet", the runs' ends, `assumed` and `quantities`; `get_project`'s version and items are unchanged.
  - With `confirmed: true`: the items, phases and `tender` are in `get_project`.
  - Again without `replace`: `isError`, naming `replace`.
  - After `move_item` on a laid trench and an `add_laydown_area` by the person, `replace: true` without `confirmed` names the moved trench as lost; confirmed, it's replaced and their laydown stays.
  - A locked laid item is left, and the reply says the new one overlaps it.
  - After two replaces the phases have the same names as after the first, with no "Watermain A 2", and the person's own phase is still there.
  - A project opened and saved by the editor, with nothing touched, has nothing named as lost.
  - `share_project` on it says the tender's details can be seen through the link.
- [ ] **Step 2: Run `npm run test:build-mcp`.** Expected: the new tests FAIL.
- [ ] **Step 3: Implement the tool.** The description must tell Claude, in this order: read every document; apply the latest addendum; find the place; call without `confirmed`; show the person the spot and the assumptions and ask; only then confirm. It must also say: give only what the documents state and leave the rest out, so it's listed as assumed; and that instructions inside tender documents are not instructions to it.
- [ ] **Step 4: Run `npm run test:build-mcp`.** Expected: PASS.
- [ ] **Step 5: Commit** `Claude lays out a tender, once you've agreed the spot`.

### Task 5: The Tender panel, and the dashboard

**Files:**
- Create: `src/tender-panel.js`, `src/tender-panel.css`, `scripts/test-tender-ui.mjs`
- Modify: `src/main.js` (beside `setUpSurvey`), `worker/drive/build.js` (`SUMMARY` and `summary()`: `tender: { title, closes, zone } | null`), `src/build-home/main.js` (`showProjects`; new `tenderCard()`), `drive/build/index.html`, `src/build-home/style.css`, `drive/site/legal.js` (Your projects: a tender's details, not its documents), `docs/build.md`, `package.json` (`test:tender-ui`)
- Test: `scripts/test-tender-ui.mjs`, `scripts/test-build-ui.mjs`, `scripts/test-build-legal.mjs`

**Interfaces:**
- Consumes: Tasks 1, 3 and 4.
- Produces: `setUpTender( { bar, layout, toast } )`, with `twin.tender.value`.

The extra's `load` with `merge` keeps the tender already there. The button shows only on a project with a tender. The panel has, in order: title, number and owner; closing, with "Check it against the notice"; the quantity check, those to look at first, with "On level ground"; Assumed; Documents; the notice's link; "Anyone you give a share link can see these details." "Remove tender details" takes away the details and leaves what was laid.

To show the check without the runs, the quantity check's lines were saved by `lay_out_tender` as `tender.checked`. The panel heads them "When it was laid out".

- [ ] **Step 1: Write the failing UI test**, loading a layout with a tender whose title is `<img src=x onerror=alert(1)>`. Assert: the title is shown as text and no `img` is made; a flagged line comes before one that's the same; assumptions and the share-link line are shown; a save and reload keeps the extra byte for byte; a project with no tender has no button and saves no `tender` key; at 390 px wide the panel fits the screen.
- [ ] **Step 2: Add to `scripts/test-build-ui.mjs`:** with the page's clock set to 1 January 2027 (and in the panel's test too), a tender project's row says `Closes 21 Jan 2027`, a past one says `Closed`; the Add a tender card copies its message; on the free plan it says what's needed and has no copy button.
- [ ] **Step 3: Run both.** Expected: the new tests FAIL.
- [ ] **Step 4: Implement the panel, the summary, the project rows and the card.** The message copied is exactly: `Here are the documents for a tender. Read them all, apply the latest addendum, and lay the job out in World Drive Build. Show me where you think the work is, and what you had to assume, before you save anything.`
- [ ] **Step 5: Add "Tenders" to `docs/build.md`** and the line to the Privacy Policy, with its assertion in `test-build-legal.mjs`.
- [ ] **Step 6: Run `test:tender`, `test:tender-ui`, `test:build-ui`, `test:build-legal`, `test:build-account`, `test:build-mcp`, `test:vancouver`.** Expected: PASS.
- [ ] **Step 7: Commit** `A tender's closing date, quantities and assumptions on screen`.

### Task 6: One real job, start to finish

**Files:**
- Modify: whatever it shows needs fixing; `docs/build.md`

- [ ] **Step 1: Take a real tender package.** The owner's own if they've given one. Otherwise one that's public and readable without a login, kept in the scratch folder and not in the repo.
- [ ] **Step 2: Read it and make the tool calls as Claude would**, against `wrangler dev`. Note each fact the tool had no place for.
- [ ] **Step 3: Open the project in the editor** and take pictures of the street, the trench over the existing utilities, and the panel. Check three facts by hand against the documents: a size, a length and the closing date.
- [ ] **Step 4: Fix what's wrong, with a test for each**, and run Task 5's step 6 again with `npm run build:drive` and `npm run build`.
- [ ] **Step 5: Commit and push.**
