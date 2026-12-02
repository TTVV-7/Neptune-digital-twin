# World Drive Build: excavations of any shape, trenches, and manholes

Design agreed in conversation on 2026-11-29. Three projects, built in this order, each one releasable
on its own.

## Why

The owner wants the Build editor's tools to cover underground utility work: pipe and duct-bank
trenches, the manholes they run into, and pits that aren't rectangles. They asked for the
engineering level: inverts, grades and cover, so a trench drops correctly into a manhole, rather than
a drawn outline with one depth.

## What exists (from the code)

- **Excavations are always rectangles** (`src/earthworks.js` kind `excavation`; the pure design in
  `src/excavation-design.js`). All of the following assume four sides (front, right, back, left):
  - sides, slopes, benches and the cut surface (`depthAt`);
  - volumes, outlines and sections;
  - shoring (struts between opposite walls, corner braces, trench systems);
  - access (the ramp up side 1, stairs at a floor corner);
  - the fence and marker.
- **The terrain only needs a design's `height(x, z)` and `bounds()`**, so any shape can dig.
- **Flatten areas already have "any shape, by its points"** (`src/flatten.js`): `params.points`, and
  generic point handles (`src/handles.js`):
  - drag a dot to move it;
  - click the "+" on an edge to add a point;
  - Delete, or double-click, to remove one;
  - "Edges can't cross" is refused.
  - `src/polygon.js` holds the geometry (signed distance, offsets, simple-polygon check).
- **Rows already draw open polylines** point by point (`sidebar.startLine`).
- **Pipes, duct banks and manholes exist only as library models.** There's no trench or pipe object,
  no invert, and nothing links a pipe to a structure.
- **The MCP server has no excavation tool.**

## Project 1: excavations of any shape

**Goal:** an excavation can be a rectangle (as now) or any simple polygon. Points are added and
removed with the same handles as flatten areas.

Decided:
- **Saving.** `params.points` as flatten areas save them: `[[e, n], ...]`, metres from the middle as
  if the pit faced north, 3 to 50 points. A rectangle saves no points, so every existing pit loads
  and saves exactly as before (`scripts/test-excavation-old.json` stays byte for byte).
- **What the points mark.** They outline whatever the pit's `outline` setting says: the floor, or
  the top of the cut, as for rectangles.
- **The P panel's shape field.** It has the same "Rectangle / By points" switch as flatten areas.
  Switching to points starts from the rectangle's four corners.
- **Cut methods on a polygon:**
  - **Sloped and stepped** work on every edge: the cut rises from the floor outline by its distance
    to it.
    - At outside corners, the slopes meet round the corner.
    - At inside corners, the slopes from the two edges meet along the line halfway between them, as
      flatten areas' batters already do.
  - **Vertical sides** ("sides") work too.
  - **Struts, rakers, tiebacks and trench systems stay rectangle-only.** The P panel offers them
    only for rectangles. Switching a shored pit to points changes its method to vertical sides and
    shows a note that shoring is drawn for rectangles only.
- **One slope or step setting for the whole outline** in this version. The rectangle's per-side
  settings (side1 to side4) stay rectangle-only.
- **Volumes** come from the terrain's grid sum (`designVolume`), which already works for any shape.
  The rectangle keeps its exact figure.
- **Section drawing.** Across and along the shape's own frame (the box round the points), worked out
  from the cut surface rather than the rectangle's formulas.
- **Access.** The ramp comes up the longest edge. Stairs or a hoist go at the first floor point.
- **Fence and marker.** These follow the top of the cut's outline, offset outward as the rectangle's
  are.
- **The checks** (WorkSafeBC and the others) read a polygon by its narrowest width for the "trench"
  rules.

**Non-goals:** curved edges, holes in the middle, and per-edge methods (a later step).

## Project 2: trenches for pipes and duct banks (engineering level)

**Goal:** a trench drawn along a path, sized from what goes in it, with its floor on grade between
inverts.

Decided:
- **A new tool, Trench.** You click a path point by point, like a row, and drag or add bend points
  afterwards with the same handles. Saved as `params.points` (an open line, 2 to 50 points).
- **What goes in it:**
  - a pipe, by its outside diameter (presets for the library's RCP, HDPE and PVC sizes); or
  - a duct bank, by width × height.
  - It's drawn in the trench from the library's models where they fit, otherwise as plain cylinders
    or boxes.
- **Levels:**
  - an invert (the pipe's bottom) at each end, or at the start plus a grade in %; either can be set
    and the other follows;
  - bedding under the pipe;
  - cover over it, shown and checked against the ground.
  - The trench floor follows the invert minus the bedding, so it slopes along the run.
- **Width:** the pipe's width plus side clearance each side (a setting, defaulting to a common
  standard), or set by hand.
- **Sides:** sloped, stepped or vertical from the same soil rules as excavations, plus a trench box
  laid run by run along the path (the existing `boxRun`).
- **Volumes:** the trench's cut, the bedding and backfill, and the spoil pile beside it.
- **A profile drawing along the trench:** ground, trench floor, pipe and cover, with the inverts and
  grade labelled.
- **An `add_trench` tool on the MCP server**, like `add_flatten_area`.

**Non-goals:** utility locates or conflicts with existing services. Flow and sizing come in
project 4.

## Project 3: manholes and connections

**Goal:** a manhole (or catch basin or vault) as a structure that trenches connect to.

Decided:
- **A new tool, Manhole.** It's placed at a point, with:
  - a type (from the library: 1200 mm manhole, catch basin, vault, handhole);
  - a rim level and a sump or base invert;
  - a pit round it (project 1's excavation, with the room around the structure set by a clearance).
- **Connections:**
  - A trench end dropped near a manhole snaps to it, and the two are linked by the manhole's id.
  - Each linked pipe's invert at the manhole is set from the manhole's side (the pipe enters at its
    invert). A drop is allowed when the pipe comes in higher.
  - Moving the manhole moves the trench ends with it.
- **Excavation.** Where a trench meets the manhole's pit, both are dug (the terrain already takes the
  lower of overlapping cuts). The volume counts the overlap once.
- **The profile drawing** runs from manhole to manhole, with each one's rim and invert labelled.

**Non-goals:** sewer design standards beyond showing the levels (the flow and sizing come in
project 4).

## Project 4: storm sewer flow and pipe sizing

**Goal:** check and size gravity storm pipes in the trench and manhole network. Asked for after the
first three were agreed: storm sewers, with the flow typed in to start.

Decided:
- **Flow direction.** It follows the inverts: each pipe flows from its higher end to its lower one.
  A pipe laid flat or uphill is flagged.
- **Flow in.** You type a flow in L/s where it enters: at a manhole or catch basin (an inlet), or at
  the top end of a pipe. The flows add up manhole by manhole downstream. Each pipe's design flow is
  everything upstream of it.
- **Capacity.** Each pipe's full-flow capacity and velocity come from Manning's equation, using its
  inside diameter, its grade from the inverts, and its material's n:
  - PVC and HDPE 0.013;
  - concrete (RCP) 0.013, editable.
- **Checks on each pipe:**
  - how full it runs (design flow over capacity, and the depth of flow from the part-full curve);
  - velocity at the design flow, at least 0.6 m/s (self-cleaning) and at most 4.5 m/s, both
    editable;
  - grade more than 0.
  - Shown on the pipe (green, amber or red), in its P panel and on the profile drawing.
- **Suggest size.** The smallest standard pipe, from the library's RCP, PVC and HDPE sizes, that
  carries the design flow at that grade within the fullness limit (default 85% of full flow, a
  setting). It shows the size and asks before changing it.
- **A table of the network** (pipe, from, to, length, grade, size, flow, capacity, % full,
  velocity), with a CSV export.

**Non-goals in this step:**
- rainfall and catchment runoff (the rational method; a later step);
- sanitary, watermain or pressure pipes;
- surcharge and hydraulic grade line;
- inlet capacity.

The numbers are a planning aid, not an engineer's design: the panel says so.

## Approaches considered

- **For shapes:** generalise the current excavation to N sides (chosen), or make a separate
  "polygon pit" kind. Generalising keeps one tool and its checks, at the cost of reworking the
  design module carefully, with old pits tested byte for byte.
- **For trenches:** a polyline kind of its own (chosen), or a chain of narrow rectangular
  excavations. Chained rectangles can't hold a grade along the run, nor bends cleanly.
- **For manholes:** a structure linked by id (chosen), or trenches merely snapped by position. Links
  keep the levels right when either is moved.

## Left to the builder

- **The maths of the cut surface for a polygon,** within the rules above. The flatten batters'
  nearest-point method is the model.
- **Defaults:**
  - side clearance (300 mm a side is common);
  - bedding (150 mm);
  - minimum cover (a warning, not a rule).
- **The test plan per project.**
