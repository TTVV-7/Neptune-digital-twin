# Build: excavations of any shape — implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** an excavation can be a rectangle (unchanged) or any simple polygon. Its corners are added,
moved and removed with the handles flatten areas already have. Sloped, stepped and vertical cuts work
on any shape.

**Architecture:** the pure design module (`src/excavation-design.js`) gains a polygon path beside
the rectangle's, and the rectangle's code is left exactly as it is. For a polygon:
- the cut depth at a point comes from one profile (slope, bench or vertical), applied to the point's
  signed distance inside the top-of-cut outline;
- the top and floor outlines are offsets of each other by the profile's run.

The kind (`src/earthworks.js`) reuses flatten's point hooks (`handles.js`), and the terrain still
only needs `height()` and `bounds()`.

**Tech Stack:** vanilla JS modules, three.js, node:test, Playwright (`scripts/test-*.mjs`).

**Spec:** `docs/superpowers/specs/2026-11-29-build-excavations-trenches-manholes-design.md` (Project 1).

## Global Constraints

- **Old saves.** Every existing pit loads, digs and saves exactly as before. `scripts/test-excavation.mjs`'s
  checks against `test-excavation-old.json` must pass unchanged. A rectangle saves no `points`.
- **The points format** is flatten's: `params.points` = `[[e, n], ...]` (metres from the middle, as if the
  pit faced north), MIN_POINTS..MAX_POINTS (3..50, `src/polygon.js`), to the centimetre.
- **Methods on a polygon:** `slope` (slope 0 = vertical) and `bench` only.
  - `shore` and `sides` (per-side walls, struts, rakers, tiebacks, trench systems) stay rectangle-only.
  - Switching a pit with either of them to points sets `method: 'slope', slope: 0`, and a note says
    shoring is drawn for rectangles only.
- **One profile for the whole outline;** `side1..side4` are ignored for a polygon.
- **The outline setting:** `'top'` means the points are the top of the cut; `'floor'` means the floor,
  as for a rectangle.
- **Planning aid:** the existing note stays. Nothing here claims to be engineering.

## Review Focus

1. **A square drawn by points must dig exactly like the same rectangle with a slope or bench:**
   `depthAt` within 1e-9 at sample points, and the same volume to within 1%. Test in Task 1.
2. **An L-shaped pit** must dig its inside (reflex) corner with a rounded slope, not a gap or a spike.
   Test in Task 1: the depth along the corner's bisector is monotonic, with no `-Infinity` inside the
   top outline.
3. **Switching shape back and forth** (rect → points → rect) must keep the depth, method and slope,
   and must not leave stray `points`. Test in Task 2.
4. **Handles may not make edges cross** (`valid: isSimple`), and **the 3-point minimum** holds. Test in
   Task 2 (UI).
5. **Old projects with shored pits must still open shored.** Only a deliberate switch to points
   changes the method. Test in Task 2.

---

### Task 1: The design module's polygon path

**Files:**
- Modify: `src/polygon.js` — export `pointsOf(list)` and `rectPoints({width,length})`, moved from
  `src/flatten.js` (flatten then imports them; its behaviour is unchanged).
- Modify: `src/flatten.js` — import those instead of its own copies.
- Modify: `src/excavation-design.js`
- Test: `scripts/test-excavation.mjs`

**Interfaces (Produces):**
- `normaliseExcavation(p)` → adds `points: [[e,n],...] | null`. When `points` is set, a method of
  `shore` or `sides` becomes `slope` with `slope: 0`.
- `saveExcavation(params)` → includes `points` only when set.
- `excavationGeometry(params)` → for points, returns:
  - `{ polygon: true, depth, outline, points, top, floor, profile, hw, hl, sides: [], trench: false, system: null }`
  - `top` and `floor` are polygons. `profile` is a side-like object `{ profile, slope, rise, steps, benchWidth, run }`
    built as the rectangle's sides are (`runAt` works on it).
  - `hw` and `hl` are half the box round `top`.
- `depthAt(geom, u, v, cap)` → for a polygon:
  - `e = polygonDistance(geom.top, u, v)`, positive inside;
  - then the same per-profile rules as the rectangle's sides (slope rising past the rim up to
    SLOPE_REACH, bench via `benchDepth`, vertical eased).
- `cutBounds`, `outlines` (→ `{ top, floor }` polygons), `cutVolume` (slices `insetPolygon` at ≥ 24
  depths and sums the areas), `cross(geom, z)` (the outline at depth z), `exposedArea`, `profileAlong`:
  - each works for a polygon;
  - `bracingPlan` returns an empty plan;
  - `excavationQuantities` and `excavationFlags` don't throw. The trench rule uses the narrowest
    width, twice the largest `polygonDistance` inside the floor (sampled on a 0.5 m grid).

- [ ] **Step 1: Write the failing tests** in `scripts/test-excavation.mjs`:
  - `test('a pit drawn by points: a square digs exactly as the rectangle')`.
    - Rectangle `{width:10,length:6,depth:3,slope:1,outline:'top'}` against points `[[-5,-3],[5,-3],[5,3],[-5,3]]`.
    - `depthAt` agrees within 1e-9 at a 0.5 m grid over the cut bounds.
    - The same for `method:'bench'` and for `outline:'floor'`.
    - `cutVolume` within 1%.
  - `test('an L-shaped pit: the inside corner is a rounded slope')`:
    - points `[[0,0],[10,0],[10,4],[4,4],[4,10],[0,10]]`, depth 3, slope 1;
    - depth along the line from (4,4) toward (2,2) is non-decreasing up to the full depth;
    - no `-Infinity` anywhere inside `top`.
  - `test('points save and load; shoring becomes a vertical cut')`:
    - a round trip through `normaliseExcavation` and `saveExcavation` keeps the points;
    - `{method:'shore', support:<any wall>}` with points → `method 'slope'`, `slope 0`;
    - a rectangle's save has no `points` key.
- [ ] **Step 2:** `npm run test:excavation` → the new tests FAIL. The existing ones still pass.
- [ ] **Step 3: Implement.** Keep the rectangle's code paths untouched: branch on `geom.polygon` at the
  top of each function.
- [ ] **Step 4:** `npm run test:excavation`, and `node --test scripts/test-shoring.mjs` → all pass,
  the old-pit checks included.
- [ ] **Step 5:** Commit "Build: excavations of any shape: the design (polygon cut, volume, outlines)".

### Task 2: The tool: shape switch, point handles, digging

**Files:** `src/earthworks.js` (kind `excavation`: `resize`, `fields`, `normalize`, `pitDesign`, `pitSnapRect`, labels); test `scripts/test-excavation-ui.mjs`.

**Interfaces (Consumes):** Task 1's `points` param, `geom.polygon`, `outlines()` → `{ top, floor }`.

- **`resize`** gets flatten's hooks:
  - `shape: p => p.points ? 'points' : 'rect'`
  - `closed: true`
  - `points`
  - `withPoints` (MAX_POINTS)
  - `valid: p => !p.points || isSimple(p.points)`
  - The `label` shows points, perimeter and area for a polygon. `outlines` comes from Task 1.
- **`fields`** gets the `shape` field (Rectangle / By points). It's `undoable`:
  - switching to points patches `rectPoints(p)`;
  - switching back sets `points: null` and the width and length of the box round the points.
  - width and length only show for rectangles;
  - the method options for a polygon are slope and bench only;
  - shoring and side fields are hidden for a polygon.
- **`pitDesign`**'s `bounds()` and `rimUnder` use the polygon's top outline when `points` is set.

- [ ] **Step 1: Write the failing UI tests:**
  - Place an excavation, then switch shape to "By points": 4 point handles and 4 "+" handles.
  - Click a "+": 5 points. Delete one: 4. With 3 points, Delete does nothing.
  - Dig: the terrain under the middle is lowered by the depth.
  - Switch back to a rectangle: no points, the same depth and method.
  - A shored pit (`method:'shore'`) switched to points shows `slope 0` and the note.
  - An old saved shored pit loaded from JSON stays shored.
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** `npm run test:excavation-ui`, `npm run test:earthworks-slope-ui` and `npm run test:flatten-points-ui` (flatten unchanged) → PASS.
- [ ] **Step 5:** Commit.

### Task 3: Section, quantities and checks for a polygon

**Files:** `src/excavation-section-drawing.js`, `src/earthworks.js` (readouts: `floorText`, `topText`, section actions), `src/excavation-design.js` (`excavationQuantities`, `excavationFlags`); test `scripts/test-excavation-section-ui.mjs`.

- The section cuts across and along the box round the points, through its middle. Its profile comes
  from `profileAlong` (Task 1), not the rectangle's formulas.
- The readouts for a polygon:
  - floor and top: area, perimeter and points;
  - cut: the terrain's grid volume, as now.
- The WorkSafeBC trench rule uses the narrowest width.

- [ ] Steps:
  - Failing test: the section of an L-shaped pit has a floor at the depth and slopes on both sides.
  - Its readouts name the areas.
  - Implement, then run `npm run test:excavation-section-ui` → PASS, then commit.

### Task 4: Access, fence and marker on a polygon

**Files:** `src/earthworks.js` (`rampOf`, `topOf`, the fence and marker builders), `src/pit-access.js`; test `scripts/test-excavation-ui.mjs`.

- **Ramp:** comes up the longest edge of the floor (the middle of that edge, running outward).
- **Stairs and hoist:** stand at the first floor point.
- **Fence:** runs along the top outline offset outward by the existing set-back, with gates spaced as
  now.
- **Marker:** outlines the top polygon.

- [ ] Steps:
  - Failing UI test: an L-shaped pit with a fence has a fence post count matching its perimeter.
  - The ramp's foot is on the floor's longest edge.
  - Implement, test, commit.

### Task 5: Docs and the pull request

- [ ] `docs/earthworks.md`: a section "Any shape, by its points", covering what works on a polygon and
  what stays rectangle-only.
- [ ] Run every excavation, shoring and flatten suite once.
- [ ] Push and open the PR.
