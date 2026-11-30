# Build: CAD features: implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** four things the owner, who draws in AutoCAD, asked for:
1. **Plan view.** A true top-down orthographic view, north up, with a metre grid and a scale bar.
   Everything in the editor still works in it.
2. **Dimensions on shaped excavations.** Edge lengths on the drawing, typed lengths, angles and
   coordinates, and a points table in the P panel. Flatten areas drawn by points get the same.
3. **Shoring for shaped cuts.** A pit drawn by its points can be shored edge by edge, with the
   rectangle's systems and members, and with honest flags where a system can't do it.
4. **Poly sheeting.** 6 mil polyethylene over stockpiles and lining excavations, with its area and
   rolls.

The owner's words: "i want some things that are cad related like in autocad - ie could we have top
down view as an option - could we also have a way to adjust dimensions on excavations that are
beyond rectangles, could we also think of some way to have shoring for none rectangular
cuts/excavations, i also think the ability to show poly on in the hole and on stock piles would be
good".

**Architecture:** the split the excavations already use.
- **Pure modules, no three.js, no DOM.** Node tests and the Worker can import them:
  - `src/plan-grid.js`: the plan view's numbers: the grid step, the scale bar, the frustum, zooming
    about a point.
  - `src/polygon-edit.js`: CAD edits to a list of points: edge lengths, angles, coordinates,
    inserting and deleting points, and the checks.
  - `src/excavation-design.js`: gains a shaped pit's edges, its shoring plan and its flags.
  - `src/poly-sheet.js`: poly sheeting: rolls, laps, weights, areas and the draped mesh's numbers.
- **Editor modules:**
  - `src/plan-view.js` (+ `plan-view.css`): the camera, the grid overlay, panning and zooming.
  - `src/handles.js`: edge labels and typed values.
  - `src/placement.js`: a points-table field.
  - `src/shoring.js`: draws a shaped pit's shoring.
  - `src/poly.js`: draws the sheets and weights in the scene.
- **The camera stays one `PerspectiveCamera`.** Every module holds a reference to it: the sidebar,
  the handles, markups, the tiles, the player and the section view. While plan view is on:
  - its projection matrix is made orthographic;
  - `view-ray.js` `setFromView` casts straight down;
  - so every raycast that goes through `setFromView` keeps working unchanged. These are the
    sidebar's picking and drawing, the handles, markups, zoom, repair areas and model edits.

**Tech Stack:** vanilla JS modules, three.js 0.186 (its logarithmic depth buffer handles an
orthographic matrix through `isPerspectiveMatrix`), lil-gui, node:test, Playwright
(`scripts/test-*.mjs`), the Cloudflare Worker (`worker/drive/mcp.js`).

**Model:** `docs/superpowers/plans/2026-11-29-build-polygon-excavations.md`. Its polygon path is
in place: `geom.polygon`, `polygonGeometry`, `levelLoops`, `polygonDepth`, `outlineText`, the
`shape` field and the handles' point hooks.

## Global Constraints

- **Old saves load and save byte for byte.** Every new param is left out of the save at what its
  absence means, through the kinds' `save` hooks:
  - the excavation: `saveExcavation` with `DEFAULTS`, and `earthworks.js`'s `save`;
  - the stockpile: a new `save` hook, since today it has none.

  The proof:
  - `scripts/test-excavation.mjs`'s old-pit checks, and `scripts/test-excavation-ui.mjs`'s checks
    against `scripts/test-excavation-old.json`, pass unchanged;
  - a new check: a layout with old stockpiles saves its JSON unchanged.
- **Style:** match the neighbouring code exactly:
  - tabs, and spaces inside parentheses and brackets;
  - a blank line after a function's opening brace and before its closing one;
  - plain-English comments that say what a thing is (not "this function...");
  - constants with their source next to them, or "tool default".
- **Planning aid.** Nothing claims to be engineering:
  - shoring on a shaped pit keeps the rectangle's notes ("A professional engineer designs the
    wall...");
  - every rule this plan makes up is marked "tool default" in the code and in `docs/shoring.md`.
- **Tests:**
  - Pure modules get `node --test` files.
  - UI work gets Playwright suites driven as `scripts/test-excavation-ui.mjs` drives the app: the
    Vite dev server with no Google tiles, flat placeholder ground, `window.twin`.
  - Run UI suites one at a time, never in parallel. Set `TEST_VITE_PORT`, `TEST_BUILD_MCP_PORT`,
    `TEST_BUILD_UI_PORT` and the rest to free ports in 7400-7499.
  - Stop every Vite, wrangler and Chromium started.
  - Chromium is launched with `--use-gl=angle --use-angle=swiftshader --enable-unsafe-swiftshader`.
  - `node_modules` is a symlink to the main checkout's, never committed.
- **Commits:**
  - Small, one per task step marked *Commit*, with messages `Build: <what>`.
  - Each message ends with exactly the two lines the session gives:

    ```
    Co-Authored-By: ...
    Claude-Session: ...
    ```
  - Never push.

## Review Focus

1. **Plan view must not break 3D.** Toggling back puts the camera exactly where it was:
   - the same position, yaw, pitch, mode and projection;
   - `camera.updateProjectionMatrix` is restored;
   - fog is restored.

   Test in Task 1.3.
2. **Picking in plan view is exact.** In plan view:
   - a click at the screen position of an item's middle selects that item;
   - a handle drag moves the point to the ground under the cursor (within 2 cm);
   - drawing an excavation by dragging gives the rectangle between the two cursor points
     (within 5 cm).

   Test in Task 1.4.
3. **A typed length is exact and undoable:**
   - setting edge 2 of an L to 7.25 m makes it 7.25 m (to the centimetre);
   - every other point stays where it was;
   - one undo puts it back;
   - a length that would make the edges cross is refused with the reason, and the params don't
     change.

   Test in Task 2.1 (pure) and 2.4 (UI).
4. **A shaped pit cut one way all round digs exactly as it does today.** With
   `method: 'slope' | 'bench'` and no `edges`:
   - `depthAt`, the outlines and the volume are identical (the old path isn't touched);
   - with `edges` all the same method, `depthAt` agrees with the old path within 1e-12.

   Test in Task 3.1.
5. **A square drawn by points and shored like the rectangle has the rectangle's quantities:**
   - the same sheet count within one per wall;
   - the same pile length;
   - the same waler metres within 2%;
   - the same strut count, and four corner braces.

   Test in Task 3.2.
6. **Flags are plain, and nothing is faked.** An L-shaped pit 6 m deep, shored with sheet piles,
   gets "needs an engineer's bracing design" and no members. A 30° corner with slide rail gets a
   corner flag. Test in Task 3.2.
7. **Poly is saved only when it's on;** its area agrees with the analytic area of a cone on flat
   ground within 3%. Test in Task 4.1.

---

## Feature 1: Plan view

**The key is O.** `KeyO` is free in the editor:
- the walk controller uses W A S D Q E C F G T and Space;
- the sidebar uses L R P Z Y A C X V D and Delete;
- main.js uses H, the player C and K, layers B and underground U;
- driving uses V and its own keys while active;
- `drive-app` (M) is another app.

"O" is for orthographic, the view AutoCAD's PLAN command gives.

**What it is:**
- **The camera:** the one camera, looking straight down, north up (`+z` is north and `-x` is east
  in this scene, `shoring.js` `position.set( - east, rim, north )`). Its projection is orthographic.
  Its height is set so that the 3D tiles pick the right detail:
  - `H = halfHeight / tan( fov / 2 ) + 50`.
  - Their screen-space error still uses the perspective formula from the camera's distance, which
    at that height matches what the orthographic view shows.
- **The grid:** a 2D canvas over the WebGL canvas, `pointer-events: none`, under the handles
  (z-index). It shows:
  - minor and major lines in metres east and north of the site point, adapting to the zoom;
  - labels like `view_site`'s (`E+20` along the top, `N+20` down the left);
  - a scale bar at the bottom left (1-2-5 steps, 80 to 160 px);
  - a north arrow at the top right. The blank site's own north arrow (`setUpNorthArrow`) is hidden
    while plan view is on.
- **Moving about:**
  - left-drag on empty ground pans; so does right- or middle-drag anywhere;
  - W A S D and the arrows pan (Shift faster);
  - the wheel and a pinch zoom about the cursor (the ground point under it stays put);
  - Q and E zoom out and in;
  - there's no pointer lock, walking or flying.
- **Toggling:**
  - **Plan** (`#plan-toggle`, a button beside **Library L**), or the **O** key;
  - toggling back puts the camera, mode and projection back exactly;
  - the choice is remembered for the session: `sessionStorage['twin.planView'] = '1'`, read and
    written in try/catch. The camera centre and zoom are remembered too:
    `sessionStorage['twin.planView.at'] = JSON.stringify( { east, north, halfHeight } )`.
- **Leaving plan view by itself.** Getting into a vehicle (V) and opening a pit's section (it moves
  the camera) leave plan view first, with a toast.

### Task 1.1: The plan view's numbers

**Files:**
- Create: `src/plan-grid.js`
- Test: `scripts/test-plan-grid.mjs`, and `"test:plan-grid": "node --test scripts/test-plan-grid.mjs"`
  in `package.json`.

**Interfaces (Produces), all pure:**
- `PLAN_ZOOM = { min: 2, max: 5000 }`: half the view's height in metres (tool default).
- `niceStep( metres )`: the 1-2-5 step at least this big (0.1, 0.2, 0.5, 1, 2, 5, 10...).
- `gridSteps( metresPerPixel )` → `{ minor, major }`.
  - `minor` is the smallest 1-2-5 step at least 12 px apart on screen.
  - `major` is the next step up that is 5x or 2x minor, at least 60 px apart.
  - Labels go on major lines.
- `gridLines( view, steps )`, where `view = { east0, east1, north0, north1 }` (the ground in view):
  - returns `{ east: [ { at, major } ], north: [ ... ] }`;
  - lines fall on multiples of the step from the site point (0, 0);
  - at most 400 lines.
- `gridLabel( metres, axis )`:
  - `'E+20'`, `'E−15'`, `'N+0'`, as `worker/drive/site-view.js` labels them (read it and match);
  - decimals only for steps under 1 m (`'E+2.5'`).
- `scaleBar( metresPerPixel, { min = 80, max = 160 } )` → `{ metres, pixels, label }`:
  - `metres` is a 1-2-5 step whose length on screen is in `[ min, max ]` (or the nearest);
  - the label is `'20 m'`, `'500 m'`, `'1 km'`, `'50 cm'`.
- `orthoFrame( { east, north, halfHeight, aspect } )` → `{ left, right, top, bottom }` in metres.
- `zoomAbout( { east, north, halfHeight }, { east: pe, north: pn }, factor )`:
  - returns the new `{ east, north, halfHeight }`, so the point `(pe, pn)` stays under the cursor;
  - `halfHeight` is clamped to `PLAN_ZOOM`, and the factor applied is what the clamp allowed.
- `screenToGround( view, aspect, ndcX, ndcY )` and `groundToScreen( view, aspect, east, north )`:
  the orthographic mapping, north up and east right.

- [ ] **Step 1: Write the failing tests:**
  - `niceStep`: 0.13 → 0.2, 3 → 5, 7 → 10, 1000 → 1000.
  - `gridSteps` at 0.05 m/px → minor 1 m, major 5 m; at 2 m/px → minor 50, major 100 (or 250, as
    the rule decides; assert the rule's minimums, not exact numbers).
  - `gridLines` covers a view from E−13.2 to E+41 with 1 m steps (55 east lines, ends included),
    and flags multiples of 5 as major.
  - `scaleBar` at 0.1 m/px → 10 m, 100 px; at 7.3 m/px → 1 km.
  - `zoomAbout`, a round trip:
    - zooming in by 2 then out by 2 about the same point gives the start back within 1e-9;
    - the point under the cursor maps to the same NDC before and after.
  - Clamping: zooming in past `PLAN_ZOOM.min` stops there, and the point still stays.
- [ ] **Step 2:** `npm run test:plan-grid` → FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** `npm run test:plan-grid` → PASS.
- [ ] **Step 5: Commit** "Build: plan view: the grid, scale bar and zoom, worked out".

### Task 1.2: Rays and pixels in an orthographic view

**Files:**
- Modify: `src/view-ray.js` — `setFromView` and a new `worldPerPixel`.
- Modify: `src/handles.js` and `src/markups.js` — their `worldPerPixel` calls it.
- Test: `scripts/test-plan-grid.mjs` (three.js imports fine in Node).

**Interfaces:**
- `camera.userData.plan`: `null`, or `{ halfHeight }` while plan view is on. Only `plan-view.js`
  sets it.
- `setFromView( raycaster, ndc, camera )`, while `camera.userData.plan` is set:
  - `origin` is `ndc` unprojected at the near plane (`z = -1`);
  - `direction` is `( 0, -1, 0 )`;
  - `camera` is set on the raycaster, as `setFromCamera` does;
  - otherwise it is unchanged.
- `worldPerPixel( camera, point, canvasHeight )`:
  - in plan view, `2 * halfHeight / canvasHeight`;
  - otherwise the perspective formula `handles.js` and `markups.js` each have today, moved here
    and used by both.

- [ ] **Step 1: Failing test.** A `PerspectiveCamera` given an orthographic matrix by hand, with
  `userData.plan`. Rays at four NDC corners:
  - all point straight down;
  - they start at the corners of `orthoFrame`;
  - `worldPerPixel` is `2 * halfHeight / height`.

  Without `userData.plan` the ray equals `setFromCamera`'s exactly.
- [ ] **Step 2:** Implement.
- [ ] **Step 3:** Run it, and `npm run test:markups-ui` once (markups' sizes go through the moved
  formula) → PASS.
- [ ] **Step 4: Commit** "Build: picking straight down in an orthographic view".

### Task 1.3: Plan view in the editor

**Files:**
- Create: `src/plan-view.js`, `src/plan-view.css`
- Modify:
  - `src/main.js`: set it up after `setUpZoom`. Pass `{ scene, camera, renderer, canvas, controls,
    driver, player, getSidebar, northArrow, toast }`, and add `planView.update( dt )` to the frame
    loop instead of `controls.update( dt )` while it's on.
  - `src/walk.js`: `this.plan = null`. When set:
    - `update( dt )` calls `this.plan.update( dt, this.keys )` and returns, before any physics or
      `applyRotation`;
    - the F, G and T keys are ignored;
    - Space doesn't jump.
  - `src/zoom.js`: in `zoomAt`, `if ( controls.plan ) return controls.plan.zoomAt( x, y, notches,
    bigger )`; the Safari gesture handler likewise.
  - `src/sidebar.js`: a hook for pressing on empty ground: `sidebar.onGroundPress = null`.
    - In the canvas `pointerdown` handler, where a press reaches the ground with nothing hit and
      no tool, box or placing, call `onGroundPress?.( e )` before the deselect. If it returns
      true, the press is a pan and `suppressClick` is set.
    - The deselect still happens on a click that didn't move: `plan-view.js` calls
      `sidebar.select( null )` on release under the click slop.
  - `src/player.js`: `beforeRender` leaves `viewOffset` at zero and hides the walker while
    `controls.plan` is set.
  - `src/drive.js` (entering a vehicle) and `src/excavation-section.js` (opening a section): call
    `window.twin.planView?.exit( 'reason' )` first.
  - `index.html`: the button beside `#library-toggle`, and a help row:
    `<kbd>O</kbd>: Plan view: straight down, north up, with a metre grid...`.
  - `src/legend.js`: a "Plan view" mode, with its rows: drag to pan, wheel to zoom, O for 3D. Also
    an **O** row in the Walking and Flying rows: "Plan view (top down)".

**Interfaces (Produces):**
- `setUpPlanView( ... )` → `{ on, enter(), exit( reason ), toggle(), zoomAt( x, y, notches,
  bigger ), view: { east, north, halfHeight }, update( dt, keys ) }`.
- Also on `window.twin.planView`, for tests.

**Behaviour:**
- **`enter()`:**
  - saves `{ position, yaw, pitch, mode, fog: scene.fog, updateProjectionMatrix }`;
  - centres the view on the ground point under the middle of the screen (or the camera's own
    east and north if the ray hits nothing), with `halfHeight` from the camera's height above it
    (clamped);
  - sets `camera.userData.plan`;
  - replaces `camera.updateProjectionMatrix` on the instance with one that writes
    `makeOrthographic( left, right, top, bottom, 1, H + 3000 )` and its inverse, so `main.js`'s
    resize handler keeps it orthographic;
  - turns the camera straight down (`rotation.set( - Math.PI / 2, Math.PI, 0, 'YXZ' )`, so up on
    screen is +z, north);
  - sets `scene.fog = null`;
  - exits pointer lock, sets `controls.plan` and `canLockPointer` to false, shows the grid, and
    adds `body.plan-view`.
- **`exit()`:** restores everything saved, in reverse.
- **`update( dt, keys )`:** pans at `0.8 * halfHeight` per second (2.5x with Shift), zooms with
  Q / E (about the middle), places the camera at its centre and `H` above the ground there (the
  ground found once per change by a ray from far above), and redraws the grid only when the view
  or the canvas size changed.
- **Pan by dragging** (left-drag on empty ground through `onGroundPress`, or right or middle
  anywhere): the ground point under the press stays under the cursor (`screenToGround`), with
  pointer capture on the canvas.
- **Session memory:** on load, if `sessionStorage['twin.planView'] === '1'`, enter once the
  sidebar exists (the `libraryLoaded` promise), at the remembered view.

- [ ] **Step 1: Write the failing UI test** `scripts/test-plan-view-ui.mjs`, with
  `"test:plan-view-ui"` in `package.json`. Set up as `scripts/test-excavation-ui.mjs` is:
  - Press O:
    - `twin.planView.on`;
    - the camera's forward is `(0, -1, 0)` within 1e-6;
    - its up on screen is +z;
    - `camera.projectionMatrix.elements[ 15 ] === 1` (orthographic);
    - the grid canvas is shown, and the scale bar's text matches `/^\d+(\.\d+)? (m|km|cm)$/`.
  - Wheel at a cursor point over the ground:
    - the ground point under the cursor before is under it after (within 2 cm);
    - `halfHeight` shrank by the zoom step.
  - Right-drag 100 px: the view's centre moved by `100 * worldPerPixel`.
  - Resize the window: still orthographic.
  - Press O again: the camera position, `yaw`, `pitch` and `controls.mode` equal what they were
    before the first O; the projection is perspective again (`elements[ 15 ] === 0`); `scene.fog`
    is back.
  - Reload the page: plan view is on again (sessionStorage), at the same centre and zoom.
  - Get into a vehicle: plan view is off.
- [ ] **Step 2:** Run with `TEST_VITE_PORT=74xx npm run test:plan-view-ui` → FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run it, then `npm run test:build-ui` and `npm run test:moving-ui` one at a time,
  to check that nothing in 3D changed → PASS.
- [ ] **Step 5:** A screenshot of plan view over a pit and a stockpile
  (`TEST_SCREENSHOTS=1`); look at it.
- [ ] **Step 6: Commit** "Build: plan view: top down, north up, with a metre grid (O)".

### Task 1.4: Editing in plan view

**Files:**
- Modify: as needed (`src/handles.js`, `src/sidebar.js`, `src/markups.js`) to fix what the tests
  find.
- Test: `scripts/test-plan-view-ui.mjs`

In plan view, every one of these does what it does in 3D, through `setFromView`:
- selecting;
- dragging an item;
- the turn knob;
- corner and edge handles;
- point handles and pluses;
- the depth arrow, dragged up the screen. `measureDepthDrag` measures the screen axis of a plumb
  line, which is zero length straight down, so in plan view it uses a fixed screen axis (up) and
  `worldPerPixel`. Fix it there.
- Shift+drag box select;
- every drawing tool:
  - the excavation, flatten area, trench and manhole tools;
  - rows (line mode);
  - markups.

- [ ] **Step 1: Failing tests.** In plan view:
  - Click an excavation's middle (`toScreen` of its pivot): it's selected.
  - Drag it 50 px right: its east grew by `50 * worldPerPixel` (within 2 cm), north unchanged.
  - Draw an excavation by dragging between two screen points: its floor is the rectangle between
    the two ground points under them (within 5 cm).
  - Draw a flatten area by points, a trench by its path, a manhole by a click, and a row by two
    clicks: each exists, at the ground under the clicks.
  - Drag a point handle of a shaped pit to a screen point: the point is the ground there (2 cm).
  - The depth arrow dragged 40 px up the screen makes the pit shallower.
  - Shift+drag a box over two items: both selected.
- [ ] **Step 2:** Run → see what fails. Fix it, test, then run `npm run test:excavation-ui`,
  `npm run test:flatten-points-ui`, `npm run test:trench-ui`, `npm run test:rows-ui` and
  `npm run test:multiselect-ui` one at a time → PASS.
- [ ] **Step 3: Commit** "Build: plan view: selecting, moving, handles and drawing tools".

### Task 1.5: Docs

- [ ] `docs/build.md`: a section "Plan view (top down)", after "Finding your way round the
  library and the P panel". It covers:
  - the O key and the button;
  - the grid (what the labels mean, and that they match Claude's `view_site`);
  - the scale bar;
  - panning and zooming;
  - what still works;
  - remembered for the session;
  - what leaves it.

  Under "How it's put together", one paragraph on the shared camera and `setFromView`.
- [ ] `index.html` help and the Controls panel rows (Task 1.3) are checked against the docs.
- [ ] **Commit** "Build: the docs: plan view".

---

## Feature 2: Dimensions on shaped excavations (and flatten areas)

**What it is.** While a pit or flatten area drawn by its points is selected:
- **On the drawing:**
  - every edge has a CAD-style length label at its middle, set just outside the outline, reading
    along the edge (never upside down): `E3 7.25 m`;
  - the edge numbers (`E1` from point 1 to point 2...) are the table's;
  - at most one label per 40 px of screen, so tiny edges far off show none.
- **Typing a length.** Click a label (or a length in the P panel's table):
  - it becomes an input with the length selected;
  - Enter applies it and Esc cancels;
  - point `i + 1` moves along the edge from point `i` to make edge `i` that long, and every other
    point stays.
- **Typing an angle or coordinates.** Click a point to pick it (as today, for Delete). A small box
  by it then shows its interior angle and its exact east and north (metres from the site point,
  as markups and `view_site` give them), each editable:
  - **Angle:** turns edge `i` (from this point to the next) about this point, keeping its length.
    Only point `i + 1` moves.
  - **East / north:** moves this point there.
- **The P panel** has a **points** table (`placement.js` field `type: 'points'`). Each row is a
  point:
  - `#`;
  - east and north (site metres);
  - the length of the edge from it;
  - its interior angle;
  - an insert button (+, a point mid-edge);
  - a delete button (×).

  Each value can be edited, and each change is one undo step. For a pit cut edge by edge (Feature
  3), a "sides" column chooses each edge's method.
- **Live figures.** The perimeter, area and volumes update as now: on each change of the params,
  the readouts refresh.
- **Refused edits.** One that makes a non-simple outline (`isSimple`) is refused with a reason by
  the input or table cell, and nothing changes:
  - "The edges would cross";
  - "Too short: at least 0.01 m";
  - "An outline keeps at least 3 points";
  - "At most 50 points".
- **Opt-in:** the resize hook `dimensions: true` in `earthworks.js` (the excavation) and
  `flatten.js` (the flatten area by points). Trenches (open paths) stay as they are.

### Task 2.1: The CAD edits, pure

**Files:**
- Create: `src/polygon-edit.js`
- Test: `scripts/test-polygon-edit.mjs`, with `"test:polygon-edit"` in `package.json`.

**Interfaces (Produces).** Points are `[ [ u, v, ...rest ], ... ]` in the item's own frame (as
saved). Anything after `u` and `v` (a flatten point's height) is carried along. Every function
returns `{ points }` or `{ error: '<plain words>' }`, and the points are rounded to the centimetre
as `pointsOf` rounds them.
- `edgeLength( points, i )`: point `i` to point `(i + 1) % n`.
- `interiorAngle( points, i )`: degrees inside the outline at point `i`, by its winding (0-360;
  over 180 is a reflex, inside corner).
- `setEdgeLength( points, i, length )`: moves point `i + 1` along the ray from point `i` through
  it. Errors:
  - under 0.01 m: "Too short: at least 0.01 m";
  - not simple: "The edges would cross".
- `setInteriorAngle( points, i, degrees )`: turns point `i + 1` about point `i` so the angle
  between edge `i - 1` and edge `i` is `degrees`, measured inside, keeping the length of edge
  `i`. Errors:
  - outside 1 to 359;
  - not simple.
- `movePoint( points, i, [ u, v ] )`: error if not simple.
- `insertPoint( points, i, t = 0.5 )`: a point `t` along edge `i`. Error over MAX_POINTS.
- `removePoint( points, i )`: errors under MIN_POINTS, or if not simple.
- `siteToOwn( { east, north, heading }, [ e, n ] )` and `ownToSite( ... )`: between site east and
  north and the item's frame, as `handles.js` `withPoints` turns them (read it and match its
  signs).
- `spliceEdges( edges, change )`: keeps a per-edge list (Feature 3's `edges`) in step with the
  points:
  - after `insertPoint( i )`: edge `i` is split, and both halves take its value;
  - after `removePoint( i )`: edges `i - 1` and `i` are merged, keeping edge `i - 1`'s value
    (edge `n - 1` for `i = 0`).
  - `change = { inserted: i }` or `{ removed: i }`.
- `edgeLabelPlacement( a, b, inward )` → `{ at: [ u, v ], angle }`: the middle of the edge moved
  0.6 m outwards, and the angle of the text along it, turned by 180° when it would read upside
  down. Screen-independent; the handles project it.

- [ ] **Step 1: Write the failing tests:**
  - The L `[[0,0],[10,0],[10,4],[4,4],[4,10],[0,10]]`:
    - `edgeLength( 1 ) === 4`;
    - `interiorAngle( 3 ) === 270` and `interiorAngle( 0 ) === 90`, both ways round.
  - `setEdgeLength( L, 1, 7.25 )`: point 2 is `[10, 7.25]`, every other point identical, and
    `edgeLength( 1 ) === 7.25`.
  - `setEdgeLength( L, 2, 11 )` crosses → `{ error: 'The edges would cross' }`.
  - `setInteriorAngle( square, 1, 60 )`:
    - the angle is 60 within 1e-6 (to the cm rounding: within 0.1°);
    - the edge's length is kept (to the cm);
    - only point 2 moved.
  - `insertPoint` then `removePoint` round-trips.
  - `removePoint` on a triangle → "An outline keeps at least 3 points".
  - `spliceEdges` on inserts and removes, at 0, in the middle and at `n - 1`.
  - A flatten point's height `[u, v, h]` survives `setEdgeLength` and `movePoint`.
  - `siteToOwn( ownToSite( p ) )` equals `p` for headings 0, 30, 117.5 and 245.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement. **Step 4:** Run → PASS.
- [ ] **Step 5: Commit** "Build: typed lengths, angles and points for outlines, worked out".

### Task 2.2: Edge labels on the drawing, and typing into them

**Files:**
- Modify: `src/handles.js`:
  - new `edges` handles, made as `points` and `inserts` are, `className: 'dimension'`;
  - an inline `<input>` editor;
  - the point box (angle, east, north);
  - `kinds.js` documents `resize.dimensions`.
- Modify: `src/handles.css`: the labels (white text on a dark halo, as `.handle-label`, 11 px,
  turned with `rotate()`), and the input and point box.
- Modify: `src/earthworks.js` (excavation `resize`) and `src/flatten.js` (`resize`): add
  `dimensions: true`.
- Test: `scripts/test-dimensions-ui.mjs`, with `"test:dimensions-ui"` in `package.json`.

**Interfaces:**
- `placePoints` puts edge labels (when `kind.resize.dimensions`) at `edgeLabelPlacement`.
  - They're hidden while a handle is dragged; the label beside the handle says it then.
  - The label text is `E${ i + 1 } ${ length.toFixed( 2 ) } m`.
- A click on a label (pointerdown + up within the click slop) opens the input over it.
  - Enter runs `setEdgeLength`. On `{ points }` it does `onPress( entry )`, then
    `place( entry, withPoints( points, ... ) )`, then `onEnd( entry )`: one undo step, as
    `clickPoint` does.
  - On `{ error }` it shows the error in the input's title and a red outline for `NOTICE_TIME`,
    and keeps the input open.
- The picked point (`picked`) gets a box with three inputs: angle (°), E and N (m, site).
  - Enter in one applies it the same way.
  - Delete still deletes the picked point while no input has focus.
- **Plan view and 3D alike:** labels are screen elements, so they keep their size; in plan view
  they read along the edge.
- `positions()` (for tests) includes the edge labels: `{ type: 'edge', index, screen, text }`.

- [ ] **Step 1: Write the failing UI tests:**
  - A pit by points (the L), selected:
    - six `edge` labels with the right lengths;
    - in 3D and in plan view (O), none upside down: the text angle is in -90..90.
  - Click label E2, type `7.25`, Enter:
    - `params.points` has edge 2 at 7.25 m, and the others are unchanged in site coordinates;
    - the readouts' "top of the cut" area changed;
    - Ctrl+Z restores the points exactly.
  - Type `11` in E3: refused, the input shows "The edges would cross", and the params are
    unchanged.
  - Click point 4: the box shows 270°. Type E and N for it: it's there (site metres, within 1 cm).
  - The same on a flatten area by points, with a point height kept.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement.
- [ ] **Step 4:** Run this suite, then `npm run test:flatten-points-ui` and
  `npm run test:excavation-ui` → PASS.
- [ ] **Step 5: Commit** "Build: edge lengths on shaped pits and areas, typed in on the drawing".

### Task 2.3: The points table in the P panel

**Files:**
- Modify: `src/placement.js`: a field `type: 'points'`, `{ key: 'points', label: 'points', type:
  'points', when, columns( params, entry ) }`.
  - It's rendered as a `<table>` inside a lil-gui folder (`folder.$children`).
  - Its rows are the points, its cells inputs.
  - Each change calls `changeParams( entry, patch, label )` (undoable): "point 3 east",
    "edge 2 length", "insert point", "delete point 4".
  - It's rebuilt by `showFields` when the number of points changes, and its values are refreshed
    in `refresh( entry )` (not while a cell has focus).
  - `kinds.js`'s comment documents the field type.
- Modify: `src/earthworks.js` (`PIT_FIELDS`, section 'Size', `when: isPolygon`) and `src/flatten.js`
  (its fields, `when: p => !! p.points`): add the field.
  - Its patch goes through `polygon-edit.js`, and then the kind's `resize.withPoints`, recentred
    as `handles.js` `withPoints` does. Move that recentring into `polygon-edit.js` as
    `recentre( points, { east, north, heading } )` → `{ points, east, north }`, used by both.
  - The patch is applied with `models.moveTo`, or with the state change `changeParams` already
    supports. Read `history.js`; if params and state can't change in one step, add
    `changeEntry( entry, { params, state }, label )` there.
- Test: `scripts/test-dimensions-ui.mjs`

- [ ] **Step 1: Failing tests:**
  - P on the L pit: the table has 6 rows, row 2's length is 4.00, and row 4's angle is 270.
  - Set row 2's length to 7.25: the same result as Task 2.2's label (one step; undo restores it).
  - Row 3's east set: that point moved, and the others stayed in site coordinates.
  - Row 2's +: 7 rows, the new point mid-edge.
  - Row 5's ×: 6 rows. With 3 points × is disabled, with the title "An outline keeps at least 3
    points".
  - An east that would cross: the cell is marked, with the reason as its title, and the params
    are unchanged.
  - Perimeter, area and cut volume readouts change after a table edit.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement. **Step 4:** Run → PASS, then
  `npm run test:flatten-points-ui` and `npm run test:sets-flatten-ui`.
- [ ] **Step 5: Commit** "Build: a table of points in the P panel, every value editable".

### Task 2.4: Docs

- [ ] `docs/earthworks.md`, "Any shape, by its points": a subsection "Dimensions". It covers:
  - the labels;
  - clicking one to type a length (which point moves, and why);
  - the angle and coordinates box;
  - the table;
  - insert and delete;
  - what's refused.

  `docs/build.md` "Flatten areas: any shape, by its points": a short paragraph and a link to it.
- [ ] `index.html` help: the dimensions row next to "Square handles".
- [ ] **Commit** "Build: the docs: dimensions on shaped pits and areas".

---

## Feature 3: Shoring for shaped cuts

**What changes.** A pit drawn by its points can now be shored. Each edge is a wall, a run of
panels, or cut sloped or stepped:
- `method: 'shore'` with `support` lines every edge with that system;
- `method: 'sides'` with `edges` chooses per edge, as `side1..side4` do for a rectangle.

**Which systems.** All but hydraulic shores:
- **Sheet, soldier, secant and contiguous piles:** wall systems. Any edge can have one.
- **Slide rail:** lines edges between posts, and turns corners at posts.
- **Trench box:** panels per edge; their spreaders need an opposite panel.
- **Hydraulic shores:** a rail pair across a trench. They're not offered for a shaped pit. A
  polygon given `support: 'hydraulic'` (only possible by hand-edited JSON) is normalised to
  `'trench-box'`.

**Saved params:**
- `points` (as now).
- `method: 'shore'` (not saved: `support` implies it, as for a rectangle) with `support` = a
  system id;
- or `method: 'sides'` with `edges: [ 'sheet-piles', 'slope', 'bench', ... ]`, one per edge (edge
  `i` from point `i` to point `i + 1`), values from `SIDE_METHODS` plus `'slide-rail'` and
  `'trench-box'`.
  - Saved only for a polygon cut by sides (`DEFAULTS.edges = null`).
  - Normalised to the points' length: padded with `'slope'`, cut short.
- Old saves are untouched:
  - a polygon saved so far never has `support` (the old normalise cleared it) or `edges`;
  - a rectangle never has `edges`.

**Switching shape** (`shape` field `patch`, `earthworks.js`):
- rect → points keeps the method:
  - `shore` stays `shore`;
  - `sides` maps `side1..4` onto the four edges of `rectPoints`.
- `rectPoints` goes back-left, back-right, front-right, front-left (in the pit's frame `v` is to
  its front), so the edges are `[ side3, side2, side1, side4 ]`. Check this with a test (Task 3.4):
  a pit whose side 1 (front) is sheet piles, switched to points, has sheet piles on the edge whose
  middle has `v = +length / 2`.
- points → rect maps them back only if there are four edges; otherwise it takes `edges[0]` for all
  four sides and says so in a toast.

**Geometry** (`excavation-design.js`). For a shored or per-edge polygon, `polygonGeometry` adds
`geom.edges`. One per edge:

```
{ n,            // 1-based, the table's and labels' E1, E2...
  a, b,         // [ u, v ] ends (the points)
  length,
  dir,          // [ du, dv ] unit, a to b
  inward,       // [ nu, nv ] unit, into the pit
  angleA,       // interior angle at a (deg)
  angleB,       // interior angle at b (deg)
  method,       // 'slope' | 'bench' | 'wall' | 'trench'
  system,       // a SYSTEMS id, 'slide-rail' or 'trench-box', or null
  profile, slope, rise, steps, benchWidth, run,   // as a rectangle's side
  offset }      // run when the outline is the floor, else 0
```

A pit cut one way all round with no `edges` has no `geom.edges`, and keeps today's code path
exactly.

**Depth with edges differing.** Let `d_i` be the distance to edge `i`'s segment (unsigned), signed
by `insidePolygon`. Then:
- `depth = min over non-vertical edges of profileDepth( edge_i, d_i + offset_i )`;
- `vertical = min over vertical edges of ( d_i + offset_i )`;
- `depth * ease( vertical )` if there's a vertical edge, as the rectangle's `depthAt` combines
  them.

Each profile depth is non-decreasing in its distance, so with every edge alike this is exactly
`profileDepth( min_i d_i + offset )`, today's value (Review Focus 4).

**The top of the cut and the floor** are level sets of one field: `F( u, v ) = min_i ( d_i +
offset_i + c_i )`:
- the top: `F > 0` with `c_i = 0`;
- the floor: `F >= 0` with `c_i = - run_i`.

So `levelLoops` takes a field function instead of `( points, offset )`, and `quickDistance` gets a
per-edge twin.

**Shoring plan** (`bracingPlan` → `polygonBracingPlan( params, geom )`, the same plan shape, plus
`corners` and `flags`). Members are in the shoring frame (`x = u, z = -v`), through
`onEdge( edge, t, d, z )`: `t` along the edge from `a`, and `d` in from its line.
- **Walls.** The wall edges are `plan.walls` (edge numbers).
  - Pile length: `pileLength( stickUp, D, toe )` as now, `toe` as now.
- **Walers mitred at corners.** For each level, a waler along each wall edge, at `d = inner +
  WALER_DEPTH / 2`.
  - Its ends are where that line meets the neighbouring edge's waler line: `insetPolygon` of the
    points by that `d`, at the shared corner.
  - Where the neighbour isn't a wall, its end is where the neighbour's cut face comes down to `z`
    (`runAt`), as `walerExtent` does for a rectangle.
  - Members are `{ type: 'waler', side: n, level, a, b, length, mitre: [ angleA, angleB ] }`.
- **Corner pieces** (`plan.corners`), at every corner where two wall edges meet. Each is `{ at,
  angle, system, kind }`, where `kind` is one of:
  - `'corner-pile'`: sheet piles. A standard 90° corner pile within ±5° of 90°, otherwise
    fabricated (welded) to the angle.
  - `'corner-post'`: slide rail. Its standard corner post turns 90° ±5; an adjustable post turns
    from 95° up to 175°.
  - `'corner-soldier'`: one soldier pile at the corner.
  - `'corner-bored'`: secant and contiguous piles. The ring is drilled round, any angle.
- **Bracing, while `D > BRACE_DEPTH`** (or as the `bracing` field says):
  - **A convex polygon** (no interior angle over 180°):
    - **Struts:** across pairs of opposite wall edges that are near-parallel (directions within
      10° of anti-parallel), overlap along their length by at least 2 m, and are under
      `MAX_STRUT` apart between waler faces. They're placed as `addStruts` places them, at
      `positions()` along the overlap, with king posts past `KING_POST_SPAN`.
    - **Corner braces** (`cornerBrace`), at corners with interior angle under 150° (tool
      default), legs `min( CORNER_LEG, shorter edge / 4 )`, where the pit is at least
      `CORNER_WIDTH` across.
    - **Rakers** (`addRakers`, along `edge.inward`) on wall edges with no strut pair.
    - **Tiebacks** (`addTiebacks` along `-edge.inward`) per edge when chosen.
  - **Not convex** (any reflex corner):
    - no members;
    - `plan.type = 'design'`;
    - flag `needs-bracing-design`: "Over 4 m deep with an inside corner: walers, struts or rakers
      for this shape need an engineer's bracing design; none are drawn."
    - Cantilevers (`D <= BRACE_DEPTH`, or bracing 'none') are fine for any shape.
- **Trench systems on a polygon:**
  - **Slide rail:**
    - corner posts at every corner (`corner-post`);
    - intermediate posts at most `SLIDE_RAIL_BAY` apart along each edge;
    - panels stacked to `boxStack( D )` in each bay.
    - Flags:
      - an edge shorter than `SLIDE_RAIL_MIN = 2` m (tool default: the shortest panel in common
        catalogues is about 2 m; check `shoring.js` first and use its number if it has one):
        `edge-too-short`;
      - a corner the posts can't turn (interior under 85° or over 175°, a reflex corner
        included): `corner-too-sharp` or `corner-inside`.
  - **Trench box:**
    - panels per edge from `boxRun( clear length )`, the length between the neighbours' panel
      faces;
    - stacked with `boxStack`.
    - Spreaders only between a panel and an opposite anti-parallel one within `MAX_SPREAD` between
      panels.
    - Flags:
      - a panel with none opposite: `no-opposite-panel`, "Edge E3's box has nothing to spread
        against: sheet piles there, or an engineer's design";
      - every corner: `open-corner`, "Trench boxes leave the corners open: end plates or sheet
        piles there";
      - an edge shorter than 8 ft: `edge-too-short`.
- **Edges too short or corners too sharp for walls:**
  - sheet piles on an edge under 2 sheets (1.2 m): `edge-too-short`;
  - soldier piles on an edge under 0.6 m: `edge-too-short`;
  - any wall system at a corner under 45° (tool default; no corner pile or waler mitre is made
    that sharp): `corner-too-sharp`.

  The wall is still drawn, since its geometry is real; only the corner detail is flagged. Nothing
  is faked: a flagged corner gets no corner piece.
- **Stages:** `excavationStages` works from `plan.levels` and `D` as now. `geometryAtStage` digs a
  polygon flat to the stage's depth: no berms in front of rakers on a shaped pit, which is
  documented.

**Quantities** (`polygonQuantities`) gain:
- `walls`: one per wall edge, `{ side: 'E3', system, length, area: length * D, sheets | bays,
  pileLength }`;
- `piles`: per system around the whole ring. Shared corners are counted once; corner piles are
  counted separately as `cornerPiles: { standard, fabricated }`;
- `walers` (metres, mitred);
- `struts`, `corners`, `kingPosts`, `rakers`, `kickers` and `tiebacks`, as the rectangle's;
- `slideRail: { panels, posts, cornerPosts }` and `boxes`, where used;
- `zones.shored`: the band behind each wall edge, as polygons, as the rectangle's `anchorZone`
  gives them (use the edge's own frame).

**Drawing** (`shoring.js`):
- `planShoring` takes a new path, `planPolygonShoring( design )`, when `design.geom.edges` has a
  wall or trench edge.
- Each edge becomes a `wall` object with the interface `wallsOf` gives: `{ length, dir, inward,
  at( s, d ) }`, in the group's frame. Then:
  - sheet piles use the corrugated line code of `planSheetPiles` per edge (one `sheetWall` for the
    whole ring when every edge is sheet piles, so the corners join);
  - soldier piles use `hPile` with `yaw = Math.atan2( - inward.z, inward.x )`, as
    `planSoldierPiles` does, with lagging per bay;
  - secant and contiguous piles use `buildWall`'s bored-pile branch;
  - slide rail is drawn as in `planSlideRail`;
  - trench box panels use `trenchPanel` (exported from `shoring-models.js`);
  - members are drawn as now with `buildMembers` (it already works from member end points).
- A new `edgeBox( parts, material, wall, s, d, along, thick, height, y0 )` turns a box to any
  edge, with `yaw = Math.atan2( wall.dir.x, wall.dir.z )`. `wallBox` and the rectangle's drawing
  aren't touched.
- The rim strip goes along each wall edge.

**The ground behind it** (`shoring-ground.js`): the terrain's eased vertical face would stand
half a cell in front of the panels. The fix:
- add an edge list: `twinShoreEdge[ MAX_EDGES ]` with `MAX_EDGES = 64`, each `vec4( ax, az, bx,
  bz )` in world space, and `twinShoreEdgeInfo[ MAX_EDGES ]` `vec4( back, rim, pitIndex, 0 )`;
- a node within `BAND` of a shored edge's line, and between its ends, is moved onto the line at
  `back`:
  - inside the pit it goes down to the dug depth, divided by that edge's easing, as the
    rectangle's sides do;
  - outside it goes up to the rim.

That keeps under the 256 uniform vectors: 192 now + 128 = 320 is too many. So drop `MAX_PITS` to
16 (96 vectors) when edges are used, or pack the edges into a `DataTexture`. Decide in the task:
measure with `renderer.capabilities.maxVertexUniforms`, and prefer the texture. If it can't be
done cleanly, ship the shoring without it: in the shoring docs, "on a shaped pit the ground's face
shows just in front of the shoring", and a `TODO` issue in the plan's follow-ups. Don't fake it.

**The P panel** (`earthworks.js`):
- `POLYGON_METHODS` becomes all of `METHODS`.
- The system field shows for polygons with `SYSTEM_OPTIONS` minus hydraulic.
- `SHORING_NOTE` and `unshoredPolygon` go.
- With `method: 'sides'`, the points table (Task 2.3) gets the "sides" column (a `<select>` of
  `SIDE_METHODS` plus slide rail and trench box), patching `edges`.
- The bracing fields' `when` uses `anyWall` as now; it works off `plan.walls`.
- The dimension labels (Task 2.2) add the edge's method's short name when cut by sides:
  `E3 7.25 m · sheet piles`.
- Handles: `resize.withPoints( params, points, { inserted, removed } )` keeps `edges` in step
  (`spliceEdges`). `handles.js` passes `{ inserted: i }` from a plus and `{ removed: i }` from
  Delete or a double-click.

**The section** (`excavation-section-drawing.js` `polygonSection`): where the cut line crosses a
wall or trench edge, draw what `wallOf` draws for a rectangle's side at that crossing:
- the wall's rectangles;
- `toe` and `stickUp`;
- the waler at each level;
- members in the cut plane within `NEAR`, and dashed beyond, through the existing member code
  (`toCut` and the `where` / `place` helpers).

Thicknesses along the cut are the edge's, divided by `|cos|` of the angle between the cut and the
edge's normal. A crossing within 20° of running along the edge is drawn as the face only, with a
note. `quantityRows` lists the walls by edge (`E3`), and the comparison card is unchanged.

### Task 3.1: Per-edge geometry and depth

**Files:**
- Modify: `src/excavation-design.js`:
  - `DEFAULTS.edges`, `normaliseExcavation` (keep `shore` and `sides` for polygons; `edges`;
    hydraulic → trench-box), `saveExcavation` (`edges` only for sides);
  - `polygonGeometry` (`geom.edges`), `polygonDepth` (edges path), `levelLoops` (field function),
    `polygonVolume`, `cutBounds`, `outlines`, `exposedArea` (per edge), `profileAlong` and
    `outlineText`.
- Test: `scripts/test-excavation.mjs`

- [ ] **Step 1: Failing tests:**
  - Old paths unchanged: the L with `method: 'slope'` and no `edges` → `depthAt` and
    `cutVolume` identical to values captured before the change.
  - **Edges all alike:** the L with `method: 'sides', edges: Array( 6 ).fill( 'slope' )` →
    `depthAt` within 1e-12 of the uniform L at a 0.5 m grid; volume within 1e-9.
  - **Mixed:** the L with edge 1 sheet piles and the rest sloped 1:1:
    - `depthAt` just inside edge 1 is the full depth (eased, as a rectangle's wall);
    - 1 m outside edge 1 it's `-Infinity`;
    - the floor outline touches edge 1;
    - the top outline is the points along edge 1 and the run out elsewhere.
  - **Save:**
    - `edges` round-trips for sides and isn't saved for `shore`;
    - a polygon with `support: 'sheet-piles'` stays shored;
    - with `support: 'hydraulic'` it becomes `'trench-box'`;
    - every old-pit check passes.
- [ ] **Step 2:** `npm run test:excavation` → FAIL. **Step 3:** Implement. **Step 4:** PASS, plus
  `npm run test:shoring` and `npm run test:trench` (`cutProfile` is shared).
- [ ] **Step 5: Commit** "Build: shaped pits: each edge cut its own way (the design)".

### Task 3.2: The shoring plan for a shaped pit

**Files:**
- Modify: `src/excavation-design.js`:
  - `polygonBracingPlan`;
  - `onEdge`;
  - corner pieces;
  - `polygonQuantities`;
  - flags in `excavationFlags` for polygons: `edge-too-short`, `corner-too-sharp`,
    `corner-inside`, `needs-bracing-design`, `no-opposite-panel`, `open-corner`, with plain words
    and a `source` ("tool default" where it is one);
  - `excavationStages` and `geometryAtStage` for polygons.
- Test: `scripts/test-excavation.mjs` and `scripts/test-shoring.mjs`

- [ ] **Step 1: Failing tests:**
  - **The square as the rectangle** (Review Focus 5): a 12 × 12 × 6 m pit by points, sheet piles,
    bracing auto, against the rectangle with the same params:
    - sheets per wall within one;
    - `pileLength` equal;
    - waler metres within 2%;
    - strut count equal;
    - four corner braces;
    - four standard corner piles.
  - **A convex pentagon** 6 m deep, soldier piles:
    - rakers on the edges with no parallel partner;
    - corner braces at corners under 150°;
    - five corner soldier piles;
    - walers mitred: each waler's end meets the next waler's start within 1 mm.
  - **The L, sheet piles, 6 m deep:**
    - no members;
    - `plan.type === 'design'`;
    - the flag `needs-bracing-design`;
    - six corner piles, one fabricated (the 270° corner).
  - **The L at 3 m deep** (cantilever): no flag, and no members needed.
  - **Slide rail:**
    - on a triangle with a 30° corner: `corner-too-sharp` at that corner and no corner post there;
    - on the L: `corner-inside` at the reflex corner;
    - on an edge of 1.5 m: `edge-too-short`.
  - **Trench box** on a 3 × 20 m rectangle drawn by points:
    - spreaders between the two long edges;
    - `open-corner` flags;
    - on the L, `no-opposite-panel` for edges with no partner.
  - **Quantities** cover the whole outline: the total sheets over all edges equals the sum per
    edge, and corner piles are counted once.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement. **Step 4:** `npm run test:excavation`,
  `npm run test:shoring` → PASS.
- [ ] **Step 5: Commit** "Build: shoring for shaped pits: walls edge by edge, corners, walers and bracing (the plan)".

### Task 3.3: Drawing it

**Files:**
- Modify: `src/shoring.js`: `planPolygonShoring`, `edgeWalls( geom )` (the `wallsOf` interface
  per edge), `edgeBox`, the readouts' text for polygons ("E1, E3: sheet piles").
- Modify: `src/shoring-models.js`: export `trenchPanel`.
- Modify: `src/shoring-ground.js` (as decided above).
- Test: `scripts/test-shoring-ui.mjs`, or a new `scripts/test-polygon-shoring-ui.mjs` with an npm
  script.

- [ ] **Step 1: Failing UI tests:**
  - Load an L pit with sheet piles and a convex pentagon with soldier piles:
    - `twin.shoring.shown` has a group for each;
    - its meshes' bounding boxes reach the toe below the floor and `stickUp` above the rim;
    - the shoring readout names the edges, the sheet and pile counts, and the flags.
  - The pentagon's walers: one mesh per level, with no gap at corners. Assert the member end
    points from `planShoring( params ).design.plan`.
  - The dig stage slider shows walls, then levels, as for a rectangle.
  - Screenshots (plan view and 3D) for a look.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement. **Step 4:** Run it, then
  `npm run test:shoring-ui` and `npm run test:bracing-ui` (rectangles unchanged) → PASS.
- [ ] **Step 5: Commit** "Build: shoring for shaped pits, drawn".

### Task 3.4: P panel, handles and section

**Files:**
- Modify: `src/earthworks.js`: the fields, the shape switch mapping, `frontShored` (a polygon has
  no front: `false`), `resize.withPoints` with `spliceEdges`.
- Modify: `src/handles.js`: pass `{ inserted }` and `{ removed }`.
- Modify: `src/placement.js`: the table's sides column.
- Modify: `src/excavation-section-drawing.js`: `polygonSection` walls and members.
- Test: `scripts/test-excavation-ui.mjs` and `scripts/test-excavation-section-ui.mjs`

- [ ] **Step 1: Failing tests:**
  - A rectangle with side 1 sheet piles (`method: 'sides'`) switched to points: the edge whose
    middle has `v = +length / 2` is `'sheet-piles'`, and the others are sloped.
  - A shaped pit: choose "shored", sheet piles → `support: 'sheet-piles'`; its shoring shows.
  - Choose "per side": the table has a sides column; set E2 to soldier piles → `edges[ 1 ]`.
  - Insert a point on E2 (the + handle): `edges` has 7 entries, and both halves are soldier piles.
    Delete it: back to 6.
  - Undo each.
  - The section across the L, sheet-piled: two steel walls at the crossings, from the toe to the
    stick-up, with walers if braced. Its quantity rows list `E1`, `E2`...
  - An old saved layout (`test-excavation-old.json`) still loads and saves byte for byte.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement. **Step 4:** Run those two suites, then
  `npm run test:sides-ui` → PASS.
- [ ] **Step 5: Commit** "Build: shaped pits shored or cut edge by edge in the P panel and section".

### Task 3.5: Docs

- [ ] `docs/earthworks.md`:
  - replace "Shoring is drawn for rectangles only" and the note about switching a shored pit to
    points;
  - a subsection "Shoring a shaped pit": per-edge choice, what each system does at corners, the
    flags, what's drawn and what's left to an engineer;
  - the limitations: no berms in front of rakers on a shaped pit, and the ground behind the
    shoring if Task 3.3 couldn't straighten it.
- [ ] `docs/shoring.md`: the corner rules and tool defaults (corner pile ±5°, corner post 85-175°,
  corner brace under 150°, strut pairs within 10°, 45° sharpest corner) with what they're based on.
- [ ] **Commit** "Build: the docs: shoring shaped pits".

---

## Feature 4: Poly sheeting (6 mil polyethylene)

**The material:**
- 6 mil (0.15 mm) poly, white (default), clear or black;
- rolls of 10 × 100, 20 × 100 (default), 24 × 100, 32 × 100 or 40 × 100 ft;
- laps of 0.3 m (12 in) at seams (tool default; check against a supplier's install guide and cite
  it);
- weights:
  - sandbags (default), 0.6 × 0.4 m, every 1.5 m along edges and every 3 m along seams (tool
    default);
  - or tires, every 2 m along edges and every 4 m along seams.

**Saved params, only when on.** Old piles and pits save byte for byte.
- **Stockpile:**
  - `poly: true`, absent when off;
  - `polyColour: 'clear' | 'black'`, absent for white;
  - `polyWeights: 'tires'`, absent for sandbags;
  - `polyRoll: '10x100' | '24x100' | '32x100' | '40x100'`, absent for 20 × 100.
  - The stockpile kind gets a `save` hook. It leaves these out at their defaults and otherwise
    returns params exactly as today: `normalizePile`'s keys in their order.
- **Excavation:**
  - `poly: 'floor' | 'walls' | 'both'`, absent for none;
  - `polyColour`, `polyWeights` and `polyRoll` as above (the weights go along the rim's anchor
    strip and the seams);
  - in `excavation-design.js`: `DEFAULTS.poly = 'none'` and the others, normalised there so the
    design can give the lining's area.

**What's drawn** (`src/poly.js`, a scene group like the shoring's, kept in step on add, change,
remove, hide and the terrain's `zones` event):
- **Stockpile:** a sheet draped over the pile's surface plus a 0.5 m skirt on the ground round its
  toe (tool default). It's a mesh sampled from `terrain.surfaceAt` on the pile's covered nodes,
  0.03 m above the surface, with `polygonOffset`.
  - `MeshStandardMaterial`: white `#eef3f6` (opacity 0.82), clear `#e6f2f8` (opacity 0.45) or
    black `#1d1f21` (opacity 0.95); `roughness 0.35`; `transparent`; `depthWrite` true for white
    and black.
  - Seams: lines across the roll direction every `rollWidth - lap` metres (ridges: along the
    length; cones: east-west), drawn as slightly darker strips.
  - Weights: an `InstancedMesh` of sandbags (a rounded box, tan) or tires (a torus, black) along
    the skirt's edge and the seams, sitting on the surface.
- **Excavation:** the same drape over the dug surface:
  - `floor` covers where the depth is within 0.05 m of the full depth;
  - `walls` covers the faces (sloped, stepped, or vertical unsupported) plus an anchor strip 1 m
    beyond the top of the cut (tool default), weighted along the strip's outer edge;
  - `both` covers all of it.
  - Shored faces aren't lined (the shoring is there); the readout says so.
- **The pile's covered nodes:** `pileDesign` and `pitDesign` keep the nodes they last solved
  (`design.cover = { x, z, inside }`: the node positions and whether each is covered), so the drape
  follows the ground the terrain dug or piled. Read how `terrain.js` calls `solve( nodes )` and
  keep only what's needed.

**Readouts:**
- **Stockpile:**
  - `poly`: `'412 m² of 6 mil poly, 3 rolls (20 × 100 ft), 186 sandbags'`;
  - `poly area` is the draped surface's real area (triangles summed) plus the skirt; laps are
    added for the roll count.
- **Excavation:**
  - `poly lining`: `'floor 120 m², walls 96 m², anchor 44 m²: 260 m², 2 rolls (20 × 100 ft), 30
    sandbags'`;
  - a note when shored faces are skipped.
- **The roll count:** `ceil( area * rollWidth / ( rollWidth - lap ) / rollArea )`, with
  `rollArea = width * length` in m² (20 × 100 ft = 6.096 × 30.48 = 185.8 m²).

### Task 4.1: The numbers

**Files:**
- Create: `src/poly-sheet.js`
- Test: `scripts/test-poly-sheet.mjs`, with `"test:poly-sheet"` in `package.json`.

**Interfaces (Produces):**
- `POLY = { mil: 6, thickness: 0.000152, lap: 0.3, skirt: 0.5, anchor: 1 }`;
- `ROLLS = { '10x100': [ 3.048, 30.48 ], '20x100': [ 6.096, 30.48 ], ... }`;
- `DEFAULT_ROLL = '20x100'`;
- `WEIGHTS = { sandbags: { edge: 1.5, seam: 3, label: 'sandbags' }, tires: { edge: 2, seam: 4,
  label: 'tires' } }`;
- `COLOURS = { white, clear, black }`;
- `normalisePoly( p, kind )` → `{ poly, polyColour, polyWeights, polyRoll }`;
- `savePoly( params, kind )`: leaves out the defaults;
- `rollsFor( area, roll )` → `{ rolls, withLaps }`;
- `seamCount( span, roll )`: seams across a span (m) covered by rolls laid side by side;
- `weightsFor( { edge, seams }, weights )` → the count;
- `coneSurface( volume, tan )` and `ridgeSurface( width, length, tan, cap )`: the analytic areas
  on flat ground (for tests and the MCP's text);
- `liningAreas( design, which )` → `{ floor, walls, anchor, skipped }` from an excavation design:
  - floor: `outlines().floorArea`, or the floor size;
  - walls: each face's `exposedArea`, times its slope factor: `sqrt( 1 + s² )` for slopes, 1 for
    vertical, `( rise + benchWidth ) / rise` for benches;
  - anchor: the top's perimeter (`outlineText`'s length, or `2 * ( w + l )`) times
    `POLY.anchor`;
  - `skipped`: the shored faces' area;
- `drapeTriangles( nodes, covered, heightAt )` → `{ positions: Float32Array, area }`:
  - from a grid of nodes `{ x, z, ni, count }` (as the terrain gives them);
  - the cells with all four corners covered make two triangles; three make one;
  - `area` is the sum of the true triangle areas.

- [ ] **Step 1: Failing tests:**
  - A 50 m³ gravel cone sampled on a 0.5 m grid (`heightAt` from the cone formula):
    `drapeTriangles( ... ).area` is within 3% of `coneSurface`.
  - `rollsFor( 412, '20x100' )` → 3 rolls (412 × 6.096 / 5.796 = 433 m² over 185.8).
  - `liningAreas` for a 10 × 10 × 2 m pit by its floor, sloped 1:1: floor 100; walls
    `4 * ( trapezoid ) * sqrt( 2 )` within 1e-6; anchor `perimeter of the top * 1`.
  - A sheet-piled side's area is `skipped`, not in walls.
  - `savePoly` leaves nothing for defaults and keeps exactly the changed keys.
  - `normalisePoly( {} )` is off.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement. **Step 4:** Run → PASS.
- [ ] **Step 5: Commit** "Build: 6 mil poly: rolls, laps, weights and areas, worked out".

### Task 4.2: Poly on stockpiles

**Files:**
- Modify: `src/earthworks.js`:
  - the stockpile's `normalize` (`normalizePile` plus `normalisePoly`), a new `save`, and its
    fields: **Poly cover** (`type: 'boolean'`, check how `placement.js` makes a checkbox), colour,
    weights and roll, the last three `when: p => p.poly`, section 'Poly';
  - the readout;
  - `pileDesign` keeps `cover`.
- Create: `src/poly.js`: `setUpPoly( { scene, terrain, models, layers, designs } )`. Called from
  `setUpEarthworks` as `setUpShoring` is, with a Show panel row "Poly sheeting".
- Test: `scripts/test-poly-ui.mjs`, with `"test:poly-ui"` in `package.json`.

- [ ] **Step 1: Failing UI tests:**
  - A layout with old stockpiles (cone and ridge) loads and saves its JSON unchanged.
  - Tick Poly cover on a cone:
    - `params.poly === true`;
    - a poly mesh exists over the pile: its highest vertex is within 0.1 m of the pile's top plus
      0.03;
    - the readout matches `/m² of 6 mil poly, \d+ rolls? \(20 × 100 ft\), \d+ sandbags/`;
    - the saved JSON has `"poly":true` and none of the other poly keys.
  - Tires: the readout says tires, and the weights mesh is tires.
  - Untick: no mesh; the saved JSON is back to the old bytes.
  - Pour again, or move the pile: the drape follows.
  - Hide stockpiles in the Show panel: the drape hides.
  - Screenshots in 3D and plan view.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement. **Step 4:** Run, then
  `npm run test:build-ui` → PASS.
- [ ] **Step 5: Commit** "Build: poly cover on stockpiles, with seams, sandbags or tires".

### Task 4.3: Poly in excavations

**Files:**
- Modify: `src/excavation-design.js`: `DEFAULTS` and `normaliseExcavation` for the poly keys,
  through `normalisePoly`.
- Modify: `src/earthworks.js`:
  - a field **poly** (none / floor / walls / floor and walls) with colour, weights and roll, in a
    'Poly' section;
  - `pitDesign` keeps `cover`;
  - the readout.
- Modify: `src/poly.js`: pits.
- Test: `scripts/test-poly-ui.mjs`

- [ ] **Step 1: Failing tests:**
  - The old pits fixture still saves byte for byte.
  - A 10 × 10 × 2 m pit, poly `both`:
    - the mesh covers the floor and faces and reaches 1 m past the top of the cut;
    - sandbags along the anchor strip's outer edge;
    - the readout's floor, walls and anchor agree with `liningAreas` within 2%.
  - `floor`: no vertex above the floor plus 0.1 m.
  - `walls`: none on the floor's middle.
  - A pit with one side sheet-piled: that face is unlined, and the readout notes it.
  - A shaped pit (the L) lined `both`: the mesh is there, and its areas are in the readout.
  - Undo of the poly change restores the params.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement. **Step 4:** Run, then
  `npm run test:excavation-ui` → PASS.
- [ ] **Step 5: Commit** "Build: poly lining in excavations: floor, walls or both".

### Task 4.4: MCP and docs

**Files:**
- Modify: `worker/drive/mcp.js`:
  - `add_stockpile` gets `poly` (boolean, default false), `poly_colour` (`white`, `clear`,
    `black`), `poly_weights` (`sandbags`, `tires`) and `poly_roll` (`10x100`... `40x100`);
  - the params are set as `savePoly` gives them (import `src/poly-sheet.js`, which is pure);
  - the reply adds ", covered in 6 mil poly (about N m², M rolls)" from `coneSurface` or
    `ridgeSurface`.
  - There's no excavation tool in the MCP (`add_trench` and `add_manhole` dig their own pits), so
    there's nothing to add for pits. Say so in the docs.
- Test: `scripts/test-build-mcp.mjs`:
  - `add_stockpile` with `poly: true, poly_weights: 'tires'` stores `poly: true, polyWeights:
    'tires'`;
  - without `poly` it stores no poly keys (and the old assertions pass);
  - the tool list is unchanged.
- Docs:
  - `docs/earthworks.md`: a section "Poly sheeting": what it is (6 mil), the choices, how the area
    and rolls are worked out, laps and weights (tool defaults), what's lined in a shored pit;
  - `docs/build.md` "Connecting Claude": `add_stockpile`'s poly options;
  - `index.html` help: none needed (P panel).
- [ ] Run `TEST_BUILD_MCP_PORT=74xx npm run test:build-mcp` → PASS.
- [ ] **Commit** "Build: poly on stockpiles from Claude (add_stockpile), and the docs".

---

## Finishing

- [ ] Run once each, one at a time, with ports in 7400-7499:
  - the pure suites: `test:plan-grid`, `test:polygon-edit`, `test:poly-sheet`, `test:excavation`,
    `test:shoring`, `test:trench`, `test:manhole`;
  - the UI suites: `test:plan-view-ui`, `test:dimensions-ui`, `test:poly-ui`,
    `test:excavation-ui`, `test:excavation-section-ui`, `test:shoring-ui`, `test:bracing-ui`,
    `test:sides-ui`, `test:flatten-points-ui`, `test:trench-ui`, `test:markups-ui`,
    `test:build-ui`, `test:build-mcp`.

  Stop every server and browser.
- [ ] Screenshots of each feature, for the owner: plan view with the grid over a site, a shaped
  pit with its dimensions, an L-shaped sheet-piled pit with its flags, a poly-covered pile with
  sandbags and a lined pit.
- [ ] No push. Hand over the branch.

## Follow-ups (not in this plan)

- Typed polar input (`@12.5<30`) and snapping to endpoints and midpoints in plan view.
- Berms in front of rakers on shaped pits.
- Poly on flatten areas and laydown areas.
- An `add_excavation` MCP tool (it would take `poly` and shoring then).
