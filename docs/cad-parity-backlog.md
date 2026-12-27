# Build: CAD and Shapr3D parity backlog

The nightly polish run works from this list. Each night it picks **one** open item, builds it,
tests it, and opens a pull request against `claude/kind-ride-ovicsk`. It never merges: merging
deploys worlddrive.app, and Tom approves every merge.

Goal: get World Drive Build as close as it can to CAD (AutoCAD/Civil 3D/Revit for precision and
deliverables) and to Shapr3D (for how direct and easy editing feels), and make the World Drive MCP
able to do what the editor does. Polish over new features. Make a Blender model only when an item
truly needs one.

## How to pick tonight's item

1. Skip anything marked **in PR** or **done**, and anything an open PR already covers
   (check open PRs whose branch starts with `claude/` and whose title starts with `Nightly:`).
2. Take the highest open item in **Now**; when **Now** is empty, move the top of **Next** up.
3. If an item turns out bigger than one night, do the first useful slice, ship that, and split
   the rest into a new line below it.
4. If an item is blocked (needs Tom's call, a new npm dependency, live-site access), mark it
   **blocked: reason** and take the next one.

Each line: `[ ]` open, `[~] in PR #n`, `[x] done (#n)`, `[!] blocked: reason`.
Tags: **CAD**, **Shapr3D**, **MCP**, **Bug**. Reference model for checks: the C32 pedestals
(`scripts/fixtures/c32-pedestals.json`, drawings ST231/ST232).

## Now

- [x] done (#168) **Bug** Stepped extrude rebar: `drawnBars` in `src/extrude-design.js` drops a tier's whole top
      or bottom mat and its cover when any tier touches that face (C32 ANCHOR-BLK tier 2 verticals
      at 0 cover). Fix per tier, test with the C32 fixture.
- [x] done (#211) **CAD** Imperial units in the P-panel (precise) fields: they stay metric when the units
      toggle is ft-in. Read and write through `src/units.js`; bare number = feet.
- [ ] **CAD** Imperial in the P-panel's text fields with lengths in them (a solid's outline
      `u, v; ...`, the points table's E/N): still metres with ft-in on (split from #211).
- [x] done (#222) **CAD** Map-site elevations: level 0 on map sites is the WGS84 ellipsoid, so typed levels
      and ELs are 13-17 m off at Neptune (geoid about -17 m). Use the measured ground / a geoid
      model so ELs read true; fix the datum card wording on map sites. (Level 0 = measured ground
      was done in #168; #222 adds the map's EL estimate to the datum box and get_project.)
- [ ] **MCP** `set_datum` with `from_map: true` (and `create_project` the same) to take the map's
      estimate once the editor has measured level 0 (split from #222).
- [x] done (#231) **Bug** Face numbers shift when a corner is added or removed, so rods, `against`, bulkheads
      and dowel faces jump to the wrong face. Keep face identity stable across edits. (#231: in the
      editor, a corner added or taken out with the handles or the points table; src/face-renumber.js.)
- [ ] **MCP** Face numbers over MCP: `edit_item` with new `points` replaces the outline wholesale, so
      `against`, bulkheads, dowel faces and rods keep their old numbers. Match the old outline's edges
      to the new one's (face-renumber.js) when the points change (split from #231).
- [x] done (#233) **Bug** `print-sheet-ui` test 4 fails (it failed before PR 171). Find out why and fix it.
      (#233: saved items came back in download order after a reload, which renumbers items over MCP;
      src/load-order.js. Also fixes phases-ui 5 and cad-layers-ui 9.)
- [x] done (#261) **MCP** (also found in the bug bash) `export_ifc`: a download link that works for an hour
      (worker/drive/build-exports.js; only the link is stored, the file is written when it's opened).
- [ ] **MCP** `export_dxf` over the same link route: the plan's shapes come from the editor's scene
      (snaps.js), so they need working out from the saved items first (split from the item above).
- [ ] **MCP** `export_step`, and solids in `export_ifc`: solids' meshes need manifold-3d (WebAssembly)
      running in the Worker (split from the item above).
- [x] done (#304) **Bug** A rectangle markup can only be picked by its edges, not its inside. Make a click
      anywhere inside it select it. (Circles and closed polylines too; a locked one only by its edges.)
- [x] done (#341) **Bug** Library search doesn't filter the Tools cards (about 27). Make it match them too.
      (By name or by what else a tool is called: src/tool-keywords.js.)
- [x] done (#373) **Bug** The tool bar and J/K/M only work with the library open, but the Controls legend
      lists J/K when it's closed. Make the tools work with it closed, or the legend match.
      (Both: the bar comes with the selection, M measures any time.)
- [ ] **Bug** Plan view entered while walking: K still changes the walking character instead of
      picking Push/Pull (`isWalking` in `src/main.js`, `src/player.js`). In plan view K should be
      Push/Pull (split from the item above).
- [x] done (#408) **Bug** Precise > Array's default spacing is 2 m whatever the item's size. Default to the
      item's size along the array direction plus a small gap. (arrayPitch in src/precision.js.)
- [ ] **CAD** Precise > Offset's box says "m" with ft-in on, though a bare number is read as feet: label
      and default in the units shown, as Array's (split from #408).
- [!] blocked: needs Google's real map, which the nightly run can't reach **Bug** Map sites: items
      under Google tree canopy get hidden. A 1 m solid among trees shows patchy holes in plan view and
      disappears in 3D, because the canopy mesh draws over it. Keep placed items visible through the
      canopy (bug bash item 5). The mesh doesn't say what's a tree and what's ground, so a rule that
      shows items through trees has to be tried on real trees, or it also shows buried footings
      through solid ground. A way in: a depth pass of the placed items that the tiles' shader reads,
      to drop mesh in front of an item standing at or above the ground around it.
- [x] done (#452) **Bug** Export IFC leaves out library equipment (solids now export as faceted B-rep). Add
      equipment as IfcBuildingElementProxy or similar (bug bash item 6). (src/ifc-shapes.js: library
      items, your own models, tower cranes and rows, each model's triangles once.)
- [ ] **MCP** Equipment in `export_ifc`: the Worker has no models loaded, so it still leaves equipment
      out. Write each as a box of its library size, or read the .glb (split from the item above).
- [~] **Shapr3D** Redesign the P (precise) panel: lil-gui cuts off labels and long choices. In
      progress in the PR 199 thread (Figma mock-up first).
- [ ] **MCP** `view_site` label leaders: numbered labels overlap on busy sites; add leaders and
      label placement that avoids overlap.

## Next

- [ ] **Shapr3D** Push/Pull on revolve, sweep and joined solids. Only extruded outlines push now.
- [ ] **MCP** (also found in the bug bash) Solids over MCP: add/edit `solid` items (extrude, revolve, sweep, fillet/chamfer,
      Join/Cut/Overlap/Split) the way the editor does.
- [ ] **MCP** `add_dimension` / kept distances over MCP (lock a distance between two items).
- [ ] **MCP** Survey grid over MCP: set the project's UTM/MTM grid, give positions as
      northing/easting.
- [ ] **MCP** Scanned PDFs refused by `import_underlay`: render server side, or accept a PNG page
      plus scale, and say so in the error.
- [ ] **MCP** `view_section` on map sites draws ground at level 0; use measured terrain.
- [ ] **Shapr3D** Typing a number mid-drag (move / push-pull) applies that exact distance, with the
      live value shown next to the cursor.
- [ ] **Shapr3D** Inference lines: dotted guides when the pointer lines up with another item's
      edge, corner or centre, and snap to them.
- [ ] **Shapr3D** Undo/redo for every edit, including solids and transforms, with the step named.
- [ ] **Shapr3D** Selection feel: hover highlight of the face/edge under the pointer before the
      click; box select in plan view.
- [ ] **CAD** STEP export of non-solid items (pours, embeds), not only `solid` items.
- [ ] **CAD** Drawing sheets: title block fields (project, drawing no., rev, date, scale) and
      dimension styles that read like a CAD sheet.
- [ ] **CAD** Sketch on an elevation: today it uses the view plane through the item; allow a
      chosen grid line or face.
- [ ] **CAD** DXF export: real layers, linetypes and dimension entities rather than lines only.
- [ ] **CAD** Survey coordinates in DXF import: place a georeferenced DXF on the grid instead of
      recentring it.

## Later

- [ ] **CAD** Print Yours (STL/3MF/SVG) exports ported from TTVV-7/3D-print-sandbox.
- [ ] **CAD** Rebar schedule / bar bending sheet export from the takeoff.
- [ ] **Shapr3D** Touch and pen: two-finger orbit, pinch zoom, pen select on iPad.
- [ ] **MCP** `view_site` / `view_section` at a chosen scale, ready to print.

## Done

(Items move here with their PR number.)
