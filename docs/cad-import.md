# Importing CAD drawings (DXF, vector PDF)

Lay an AutoCAD drawing over the site in World Drive Build (worlddrive.app/build): a site plan, a
survey, an excavation or services layout. It's drawn as lines on the map (and in plan view), each of
its layers is a drawing layer you can switch off, lock or recolour, and object snaps find its lines,
so pits, trenches, pours and dimensions can be traced straight over it. It's saved with the project
and printed on print sheets.

The code: `src/dxf.js` reads the file, `src/cad-underlay-design.js` stores and places it (both plain
data, no three.js: Node tests and the MCP server use them), `src/cad-underlays.js` draws it, its
import card and its P panel, and `src/cad-layers.js` / `src/layers.js` its layers.

A picture instead (a scanned or photographed drawing, a screenshot, an aerial photo: PNG, JPEG or
WebP) is imported as an image underlay, scaled by its width or calibrated by two points: see
[build.md, "Images"](build.md#images-png-jpeg-webp).

## Getting a DXF out of AutoCAD

The editor reads **DXF** (Drawing Exchange Format), AutoCAD's open format. A **DWG**, AutoCAD's own
closed format, is sent to the server and converted to DXF by CloudConvert (or, without its key, by
AutoCAD in Autodesk's cloud; [build.md, "DWG drawings"](build.md#dwg-drawings)), then
opened as that DXF; until the owner has set that up, a .dwg is refused with what to do (below).

- **In AutoCAD:** `SAVEAS` (or File > Save As), *Files of type*: **AutoCAD 2018 DXF** (any DXF from
  R12 on works), Save. Keep it **ASCII**, the default: a binary DXF is refused too (*Tools > Options*
  in the Save As dialog, *DXF Options*, untick *Select objects* and pick *ASCII*).
- **Without AutoCAD:** the free **ODA File Converter** (Open Design Alliance, Windows, macOS and
  Linux) converts DWG to DXF in bulk; so do LibreCAD, DraftSight and most other CAD programs (Save As
  DXF). BricsCAD, ZWCAD, Civil 3D, MicroStation (Save As DWG/DXF) and QGIS (Export > DXF) write DXF
  too.
- **Make it smaller first** if it's a big drawing: a project saves up to 1 MB, so the editor keeps
  a drawing to about 750 kB (below). Freeze or delete layers you don't need (hatching, title blocks,
  xrefs you don't want), `PURGE`, `OVERKILL` duplicate lines, and export only model space (or
  `WBLOCK` just the part you need to a new drawing, then save that as DXF).
- **Xrefs:** `BIND` (or `XREF` > Bind) them first, or they won't be in the DXF.
- **3D solids, surfaces and meshes** aren't drawn (the card says how many were left out): `FLATSHOT`
  or `EXPLODE` them to lines in AutoCAD if you need them.

## Vector PDFs (structural drawings)

A sheet plotted to PDF from CAD (a structural plan such as ST231) is vector linework, and can be
imported as an underlay too: `src/pdf.js` reads one page's content stream (paths `m l c v y h re`,
`S s f B b n`, `cm q Q`, colours, form XObjects, optional content, text) into the same model as a
DXF. Its own small reader (cross-reference by scanning `n g obj`, object streams, Flate through
`DecompressionStream`, LZW, ASCIIHex/85, RunLength, PNG predictors): no PDF library, about 14 kB
gzipped in the Worker.

- **Layers:** one per optional content group when it was plotted with layer information (AutoCAD:
  *Include layer information*), off as the PDF's default view has them; otherwise one per stroke
  colour: `PDF` for black (drawn white on the map), `PDF #rrggbb` for the others. Curves become short
  lines along the curve (smooth for snaps), closed paths and `re` closed polylines, circles of
  béziers circles too; fills are hatch (unless nothing is stroked); text in fonts with a ToUnicode map
  or single-byte fonts is read, invisible (OCR) text isn't.
- **Scale:** it's stored in millimetres on the site. In the editor the card asks **Scale** (`1:100`
  to start; `1:50`, or an imperial scale `1/4" = 1'-0"`) in place of units; the first page is read.
- **Refused:** a page with images and no linework ("this page has no vector linework: it's a scanned
  or raster drawing — export it from CAD as DXF or vector PDF"), an encrypted PDF (even one that
  opens without a password: save it again without security), a page it doesn't have.
- Images, shading, dash patterns and line weights aren't kept.

## Importing

**Import** at the foot of the library (L) takes a `.dxf` as well as a layout (`.json`), or drop the
`.dxf` anywhere on the page. A card opens on the right:

- **What it is:** the file, its DXF version (R12, 2000, 2018...) and its size in drawing units, and
  a **preview** of its linework in its layers' colours (layers that are off or frozen in the DXF
  faint), with its extents dashed.
- **Drawing units:** from the file's `$INSUNITS` when it says (millimetres, metres, feet, inches, US
  survey feet...), with its size in metres beside it to check by. A drawing that doesn't say
  (unitless, as R12 files are) is taken as millimetres if it's 5000 units or more across, else
  metres: pick the right one if that's wrong. They can be changed later in its P panel.
- **Where it goes:**
  - **Its middle in the middle of the view** (the default): where plan view looks, or in front of
    you in 3D. Then move and turn it into place.
  - **Its coordinates are east and north of the site point**: its 0, 0 on the site point, x east, y
    north, in its units. For a drawing surveyed from the site point (or one set up in site
    coordinates). In the drawing's units: a drawing in millimetres whose point is at 25000, 12000 is
    25 m east, 12 m north.
  - **This point of the drawing on the site point**: an x, y of the drawing (its middle to start
    with), e.g. a survey control point or a building corner whose place on the site you know.
- **Turn** (degrees clockwise, as headings are everywhere in the editor; 0 keeps the drawing's +y
  north).
- **Lies:** **draped on the ground** (it follows the ground, as read under it) or **flat at a
  level** (m above the site point, as the editor's "up"; with the project's datum set, typed as an
  EL, and its P panel shows and takes it as **level EL (m)**, as the concrete's levels are).
- **Size:** how big it'll be in the project, and the room the project has left for it.
- **Layers:** every DXF layer with something on it, with its colour and what's on it (lines, text,
  points, hatch), and whether it's off or frozen in the DXF (those come in switched off). Untick a
  layer to leave it out (All / None); the size it'll take in the project is under the list.
- **Import** places it as one step to undo, selected, and says how many layers came in.

## On the site

- **Drawn** over the map and under what's placed, as an underlay is: its lines one pixel wide in its
  layers' colours at any zoom, its text (TEXT, MTEXT, block attributes, dimension figures) flat on the
  ground at its true height and turn, in plan view and in 3D. Points are small crosses.
- **Draped:** the ground under it is read on a grid (a point every 2 m, up to 112 × 112: 4.5 m apart
  on a drawing 500 m across; a few milliseconds a frame, again as sharper map tiles load) and its
  lines follow it 5 cm above, so on a slope or a hill they lie on the ground. What's read is the top
  of the map, roofs and all, so what stands on it is taken away first (`src/bare-ground.js`, a
  progressive morphological filter): a window growing a cell at a time, up to 60 m across, lowers
  what's narrower than it, and a point it drops more than a slope's worth in one step (a building's,
  a conveyor's, a stack's, a tank's walls) is off the ground, its height taken from the ground round
  it. Hills, embankments, cuts and cliffs go down gradually or not at all and are kept as read, and
  on smooth ground (a blank site, plain terrain) nothing changes. Structures wider than 60 m (a big
  shed's roof) stay. Clicks and snaps use the same heights, so they land on the lines. At a level,
  it's flat.
- **Selecting it:** click one of its lines (within a few pixels). A click anywhere else on it goes
  through to what's under it, so the map and what's placed are as easy to pick as before. Drag it to
  move it, its round handle to turn it, as any item; arrow keys, Ctrl+L to lock it, Delete.
- **Its P panel** (P): **drawing units**, **scale** (× its units, for a drawing at the wrong scale),
  **base point x, y** (the drawing's point that sits at its east, north), its file, layers and size,
  what was left out to keep it small; and:
  - **Pick base point on the drawing:** click a point of it (snaps work: a corner, a centre); that
    becomes its base point, and its east and north that point's place on the site. The drawing
    doesn't move. Then **Base point to the site point** moves it so that point is on the site point,
    or type its east and north.
  - **Zoom to the drawing:** plan view round its extents.
  - **Replace drawing...:** a newer revision of the same drawing (a .dxf) in its place: the same base
    point (in drawing coordinates), turn, scale and level, so a revision drawn in the same
    coordinates lands exactly on the old one. Layers of the same name keep their colour and whether
    they're shown or locked; new layers come in; gone ones go. One step to undo.
  - **Remove**, as any item (its layers go with it; Undo brings both back as they were).
  - East, north, up, snap to ground (on: draped; off: flat at up) and heading, as for any item.

## Its layers

Each of its DXF layers is a drawing layer (`cad-layers.js`) in a group of its own, listed in the Show
panel under the drawing's name, after your own layers:

- the drawing's row: a fold (▾/▸), an **eye for all its layers**, its name and how many layers;
- a row a layer: an **eye** (off: not drawn, clicked or snapped to), its name as in the DXF, how many
  things are on it, its **colour** (starts as the DXF's: the layer's true colour, or its AutoCAD
  colour index, ACI 1 red, 2 yellow, 3 green, 4 cyan, 5 blue, 6 magenta, 7 white...; recolour it
  freely) and a **padlock** (locked: its lines are drawn darker and can't be clicked, so you can click
  through it to what's under it; snaps still find them, as AutoCAD's do).

They aren't yours: they can't be the current layer, renamed (Replace drawing matches them by name)
or deleted on their own, and the P panel's layer dropdown doesn't offer them. A drawing may bring up
to 2000 layers; the 100 a project can have are your own. Off and frozen layers in the DXF come in
switched off, as does Defpoints (dimensions' definition points, which AutoCAD never plots). The whole drawing's row in the Show panel's kinds, **CAD underlays**, has its eye and
padlock as any kind.

## Tracing and dimensioning over it

With a markup tool, Measure or anything else that snaps (F3 turns object snaps on and off), its
lines are snapped to as AutoCAD's OSNAP does, named "Endpoint: site-plan · C-PIT":

- **Endpoint** at its lines' and polylines' own vertices (not the short pieces an arc is drawn
  with), **Midpoint** of each straight piece and of each **arc** (a polyline's bulge, an ARC), the
  **Centre** of circles and arcs, and of POINTs;
- **Intersection** where its lines cross each other or something placed (not where one line's pieces
  meet);
- **Nearest** on any line or curve, and **Perpendicular** from the last point.

So a dimension from the middle of a pit's round end to the other measures the pit as drawn, a
trench's points can be put on the drawing's centreline, a flatten area's corners on the drawing's
pad. A markup snapped to it is pinned to it (moves with it).

## Print sheets

Print (Ctrl/Cmd+P) puts it on the sheet as **vector lines and text** in its layers' colours (white
and very pale colours black, others a third darker so they read on paper), 0.18 mm thick, its words
at their true size where they're at least 0.6 mm on paper; layers that are off aren't printed. It's
left out of the plan's picture underneath. The sheet's layer key lists your own layers, not the
drawing's.

## Size and what's kept

A project saves up to 1 MB (to your account; this browser keeps it too), so a drawing is stored
compactly in the project: its lines simplified (points within 2 mm of the line through their
neighbours go), to the millimetre, as steps from point to point packed into short strings, and
kept to the room the project has left: 1 MB less the project as it is (without the drawing it
replaces), less 32 kB for what's placed after it, and **750 kB** at the most. A bigger drawing loses,
in turn: its hatches' outlines, then its text, then detail (simplified to 1 cm, 2.5 cm, 5 cm, 10 cm
... 1 m) until it fits; the card and its P panel say what went. One too big even then is refused:
the card says how big it is and how much room there is, and Import stays off until enough layers
are unticked (or turned off in AutoCAD, or the project made smaller).

Read and drawn:

| DXF | As |
| --- | --- |
| LINE, LWPOLYLINE, POLYLINE (2D and 3D) | lines; bulges as arcs; closed ones closed |
| ARC, CIRCLE, ELLIPSE | lines round them (5° at most apart; up to 360 to a circle) |
| SPLINE | through its control points and knots (NURBS), or its fit points |
| TEXT, MTEXT, ATTRIB | text: its words (MTEXT's formatting taken out: fonts, colours, stacked fractions as 1/2, %%c Ø, %%d °, %%p ±), height, turn and alignment |
| INSERT (blocks) | the block's geometry scaled, turned, mirrored and arrayed (MINSERT), blocks in blocks; what's on layer 0 in a block takes the insert's layer, as AutoCAD draws it |
| DIMENSION | the geometry of its block (lines, arrows, figure), or its two points and figure |
| HATCH | the outlines of its boundaries only (no fill pattern) |
| POINT | a small cross |
| SOLID, TRACE, 3DFACE | outlines |
| 3DSOLID, REGION, BODY, MESH, polyface and polygon meshes, IMAGE, viewports | left out (the card counts them) |

Everything is flattened onto plan (x, y), with entities drawn in an object coordinate system (a
mirrored arc, its extrusion −Z) put the right way round first. Colours are by layer (an entity's own
colour isn't kept). Paper space layouts aren't read; model space is. An older file not in UTF-8 is
read as Windows-1252.

## Saved

As an item: `{ kind: 'cad-underlay', name, id, east, north, up (null: draped), heading, params }`,
`params` as `cad-underlay-design.js` says (its file, units, scale, base point, extents, and each
layer's colour, drawing layer id and packed lines, circles, points, texts and hatch outlines). Its
layers in the `cadLayers` extra with `group: <its id>`.

## Claude (MCP)

`import_underlay` imports a DXF server-side (`worker/drive/mcp-shapes.js`, with `src/dxf.js` and
`src/cad-underlay-design.js`, kept within the project's room as the editor does): `dxf` (the file's
text) or `url` (https at every redirect, up to 5 followed; streamed and stopped at 12 MB; 15 s; fetched only once the project is yours), `units` (else the DXF's own, else guessed), `placement`
(`site`: its coordinates are east and north of the site point; `centre`; or `{ base: [ x, y ], at:
[ east, north ] }`), `rotation` and `level` (or `level_el`; omitted, draped). `list_layers` gives each
underlay's layers with entity counts (polylines, closed ones, lines, circles, texts) and extents on
the site. Then `outline_from: { layer, near: [ east, north ] }` on `add_concrete` (extrude, slab, a
pad footing from a rectangle), `add_existing` and extrude `steps` takes the closed polyline (or loop
of lines end to end, or circle) round or nearest that point, simplified to 50 corners if need be;
`path_from` on `add_trench` and on strip footings and walls takes the nearest polyline.

A vector PDF: `pdf` (its bytes, base64, up to 12 MB) or a `url` that turns out to be a PDF (the same
fetch), `page` (1 on), and `scale`, needed: `'1:50'` (a point on the sheet is 25.4 / 72 × 50 mm on
the site), `'1/4" = 1\'-0"'`, or `{ ref: [ { page: [ x, y ], site: [ east, north ] }, { ... } ] }`:
two points on the sheet (PDF points, 1/72 in, from its bottom left corner as shown) where they are on
the site, which fix its scale, turn and place (so no `placement` or `rotation` with it). With a ratio,
`placement` is as a DXF's (`site`: the sheet's corner on the site point; `base` in points). `units`
is refused for a PDF. Its layers then work with `list_layers`, `outline_from` and `path_from` as a
DXF's do. `layers: [ names ]` (a DXF's or a PDF's) imports only those, as unticking them in the card
does: a dense sheet too big for the project says its layers and their line counts.

Claude also sees what was imported in the editor: `get_project` lists it (item `cad-underlay`) with `underlay`: its file, units, base point
(the drawing's x, y and where it is, east and north), rotation, whether it's on the ground or flat at
a level, its **extents** on the site (metres east and north) and its **layers** (name, colour, how
many lines, texts, points and hatch outlines, `shown: false`, `locked`), not its linework; the
project's `layers` are only your own. `view_site` draws its linework in its layers' colours (those
shown), labelled "3 site-plan (CAD)". `move_item` moves or turns it; `remove_items` takes it and its
layers away.

## Tests

- `npm run test:dxf` (Node, `scripts/fixtures/`): the colour index; units; an R12 drawing (POLYLINE
  and VERTEX with a bulge, a block of blocks turned and mirrored on the insert's layer, text, a point,
  a solid, layers off and frozen, unitless); an R2000 one in mm (LWPOLYLINE bulges, an ellipse, a
  spline, MTEXT formatting, a block scaled twice and turned, a dimension from its block, a hatch's
  polyline and edge boundaries, a true-colour layer, an arc mirrored by its extrusion, a 3DSOLID left
  out); one in feet; a binary DXF, a DWG and not a DXF refused.
- `npm run test:cad-underlay` (Node): numbers packed and back; simplifying; stored and read back in
  metres to the millimetre, its curves kept; feet and units changed; placed by its middle, as site
  coordinates or by a point, turned; kept under the size by dropping hatches, text, then detail; its
  layers in a group (unique names within it, off and frozen off, not current, more than 100); what
  `get_project` and `view_site` say.
- `npm run test:cad-underlay-ui` (a browser): Import's card (units, preview, layers, size, a 3DSOLID
  left out); imported as site coordinates, drawn in its colours with its text, its layers in the Show
  panel; off, recoloured, all off and on; snaps: a corner, an arc's centre, along an arc, an arc's
  middle, and a dimension traced over the pit measuring 10 m; a click on a line selects it, beside
  it doesn't, a locked layer passes it through; units changed and undone; a base point picked; saved
  and reloaded the same; deleted and undone; replaced by a revision and undone; a print sheet with its
  lines and words; feet at a level, turned; a DWG (where DWG import isn't set up) and a binary DXF refused. `TEST_SCREENSHOTS=<dir>`
  keeps pictures of each.
- `npm run test:pdf` (Node, PDFs made by `scripts/pdf-fixtures.mjs`): a page by hand (lines, `re`,
  a closed path, a bézier, a circle, `cm`, a clip, text turned and invisible), `/Rotate`; optional
  content on and off with a form drawn twice; the R2000 fixture plotted at 1:100 by pdf-lib
  (compressed, object streams) read back line for line; a scan, an encrypted file and not a PDF
  refused; LZW; scales and two reference points; stored as an underlay. `test:build-mcp-shapes`
  imports that PDF by MCP at 1:100 and by two points, traces it and refuses a scan;
  `test:cad-underlay-ui` imports it in the editor.
- `npm run test:bare-ground` (Node, made-up grids): flat ground as read; a 30 × 20 m building 15 m
  tall taken away; a conveyor, a stack and a tank on a 10 % slope taken away and the slope kept; a
  10 % slope, a gentle hill, a cliff, a cut slope and an embankment kept; gaps filled; quick enough.
- `npm run test:snaps` (curves: no ends along an arc, its middle and centre), `npm run
  test:build-mcp` (an underlay in `get_project` and `view_site`, removed with its layers).
