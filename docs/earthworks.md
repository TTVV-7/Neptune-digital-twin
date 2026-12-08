# Earthworks: excavations, trenches, manholes and stockpiles

For laydown planning you can cut into the ground and pile material on it, and read off how much
material that is. The tools are at the top of the library (**L**), under **Tools**, next to
**Flatten area**: **Excavation**, **Stockpile**, **Fill in**, **Trench** and **Manhole**.

## Excavations

**A planning aid with WorkSafeBC flags, not engineering design or a compliance check.** The slopes,
benches, walls and support levels here are rules of thumb for laying out a site and talking to
suppliers and engineers. Walls are a professional engineer's design (OHS Regulation 20.81(1)(d),
G20.81); trench boxes, slide rail and hydraulic shores are used to the maker's tabulated data or
certification (20.81(1)(f), G20.81); over 6 m deep, beside a structure, with water coming in or
the ground beyond sloping steeper than 3 : 1, a qualified registered professional's (QRP's) written
instructions, a professional engineer's (PE's) with support (20.78). Every pit's P panel says so
under *planning aid*.

1. Click **Excavation**, then drag a rectangle on the ground. The rectangle is the **floor of the
   pit**, lined up with the way you're looking: the space the work needs down there. While you
   drag, the top of the cut it makes is outlined dashed round it, with both sizes by the pointer. A
   click without a drag makes a 10 x 10 m floor.
2. The pit digs itself, 2 m deep to start with, its sides sloped out from the floor at the soil's
   usual slope: Neptune's fill and sand by the water are type C, so 1.5 : 1 (OSHA's figure, for
   comparison: WorkSafeBC gives none for type C), and the top of the cut is 3 m wider than the
   floor all round.
3. Press **P** to change it (the fields that don't apply are left out):
   - **width**, **length**: the rectangle, in metres. **depth**: from the rim down to the floor.
   - **the rectangle is**: *the floor of the pit* (new pits), or *the top of the cut*, as every
     pit was before sides had methods: then the floor shrinks as the sides come in, and if the
     rectangle is too small for them the floor shrinks to a line and the pit is shallower. Changing
     it keeps the numbers, so the pit grows or shrinks round the same rectangle.
   - **sides**: *sloped*, *stepped (benched)*, *shored*, or *per side*.
   - **each side** (per side): **side 1 (N)** to **side 4 (W)**, each *Sloped*, *Stepped* or held by
     a wall: *Sheet piles*, *Soldier piles + lagging*, *Secant pile wall* or *Contiguous pile
     wall*. Shore it along a road or a rail line and slope the open side, for example. The sides
     are numbered clockwise from the far side of the rectangle as you drew it (side 1 faces the way
     you were looking), and the letter is the compass point each faces, which follows the pit when
     it's turned. While a pit is selected (or its settings are open in the P panel) each side's
     number floats over the middle of its top edge in the scene, e.g. **1 · N**.
   - **system** (shored): the trench systems, *Trench box*, *Slide rail* and *Hydraulic shores*,
     span between opposite walls, so they shore the whole pit; the walls above can also line single
     sides. **ends** (trench box, hydraulic shores): *open (vertical)*, as before, or *sloped*.
   - **soil (WorkSafeBC)**: *A: hard and solid*, *B: likely to crack or crumble*, *C: soft, sandy,
     filled or loose* (the default) or *C, wet*. See the table below.
   - **slope** (sloped sides, its label saying the ratio in use, e.g. *slope (1.5 : 1)*): *usual
     for the soil* (the table below), or *a ratio of my own*, then **slope (h : v)**, horizontal to
     vertical, 0 (vertical) to 4. A 1 : 1 slope goes out 1 m for every 1 m down.
   - **bench height**, **bench width** (stepped sides): 0 for WorkSafeBC's figure (below); while
     it's 0 the label says what it works out to, e.g. *bench height (0 = 1.2 m)*.
   - **support levels**, **levels**, **no room for tiebacks**, **embedment** and the raker or
     tieback angles (walls): the shoring's, see [shoring.md](shoring.md).
   - **groundwater (m down)**: 2 m to start with, Neptune being on the water.
   - **dig stage**: a slider through the order the pit is dug in (below), counted from 1, its label
     saying how many there are or that the pit shown is *finished*. Pits dug in one go (sloped,
     stepped, a trench system) have just before and after, which the Show panel's **Before** /
     **After** shows, and no slider.
   - **Dig** plays the digging again, down to the dig stage shown.
   - **Spoil pile** pours what came out of the pit beside it, clear of the top of the cut: a pile
     of *Excavated soil* holding the loose volume: a ridge running along a trench (or any pit at
     least twice as long as it is wide, one a cone wouldn't fit beside, or one with more spoil than
     a cone can hold), otherwise a cone. It goes beside a long side that's sloped or stepped where
     there is one, as a pile beside shoring loads it (20.86).
   - The buttons (**Dig**, **Spoil pile**, **Section across**, **Section along**) come before the
     readouts, which can run long.

The rim is the lowest ground around the top of the cut as it was before anything was dug, so the
pit doesn't sink after itself, and whatever stands inside it in Google's mesh (rail cars, a shed) is
dug away with it rather than holding the floor up. Where a flatten area reaches the pit, its floor
counts as the ground there (for a graded area, the lowest of its shape over the pit; see
build.md, *Flatten areas: grading*). Where the ground beyond the top of a sloped side is higher, the slope
keeps climbing (up to 3 m out) until it meets it.

### Sloped, stepped or shored

| Soil | Usual slope (h : v) | Where the figure comes from |
| --- | --- | --- |
| A: hard and solid | 0.75 : 1 (3 : 4) | WorkSafeBC Figure 20-1, the law |
| B: likely to crack or crumble | 1 : 1 | OSHA's Table B-1, for comparison: WorkSafeBC gives none |
| C: soft, sandy, filled or loose | 1.5 : 1 | OSHA's Table B-1, for comparison |
| C, wet: water seeping or submerged | 3 : 1 | Ontario's type 4, for comparison; a QRP's instructions too |

- **Sloped**: each sloped side runs straight from the floor's edge up to the top of the cut. Two
  slopes meet on a straight hip at the corner.
- **Stepped**: equal risers no taller than the bench height (1.2 m, WorkSafeBC's most), and benches
  1.5 times as wide as a riser (Figure 20-2: with equal benches, narrower ones bring the steps
  inside its 3H:4V line). For example 4.8 m deep is four 1.2 m risers and 1.8 m benches, the top
  5.4 m out from the floor. The top riser starts at the top of the cut, the bottom one meets the
  floor. WorkSafeBC shows benching only for hard soil and trenches (not over 3.7 m wide, G20.81),
  and OSHA allows none in type C: the checks say so.
- **Shored**: the side is cut vertical and held by its wall or the trench system, drawn in the pit
  ([shoring.md](shoring.md)). Next to a slope or benches, the wall runs the whole length of its top
  edge, standing in the slope's wing. Deeper than 4 m the walls are held at levels: suggested, struts
  across a pit no more than 12 m wide between its walers, and **tiebacks** round a wider one with
  nothing inside it, at levels the first within 2 m and the rest no more than 4.5 m apart (an
  8.5 m pit: two rows, 2 and 5.25 m down). Sides with no room behind them for tiebacks (a
  neighbour's basement, a street's services) can be listed: they strut across or take rakers. See
  *Support levels* in [shoring.md](shoring.md).

The corners work themselves out where two sides meet, and the volumes and the top of the cut
follow. With the rectangle as the floor, changing how the sides are cut changes the top of the cut
(what the pit takes up at the surface), not the floor. Nothing here is engineering: over 6 m deep,
or with water coming in, or a structure beside it, WorkSafeBC wants a QRP's written instructions, a
PE's with support (20.78); walls are an engineer's design (20.81(1)(d)), and trench systems are
used to their maker's data (20.81(1)(f)).

### Dig stages

**dig stage** shows the pit part way dug, and is saved with the layout. A sloped, stepped or
trench-shored pit goes from *before digging* to *dug*. With walls, they go in first; then each
lift is dug to 0.6 m below the next support level, which goes in before the next lift, down to the
floor. With rakers, the middle is dug to the floor first, leaving a berm of soil against the walls
until the rakers and their kicker blocks are in. The stage readout says what's happening, e.g.
*4 of 8: Dig to 4.25 m*. **Dig** digs down to the stage shown.

### What the P panel shows

The excavation's own readouts come first:

| Readout | Meaning |
| --- | --- |
| cut (bank) | Volume taken out of the ground, in m³ as it was in the ground |
| loose (×1.25) | The same material dug up: it takes about a quarter more room |
| truck loads | Tandem dump truck loads of 10 m³ loose, rounded up |
| floor | Size of the flat floor, or how deep the sides meet if there isn't one |
| top of the cut | Size and area of the pit at the surface: what it takes up on the site |
| stage | The dig stage shown, unless it's the finished pit |
| planning aid | What these figures are, and aren't (always shown) |

Then the shoring's (*shoring*, *shored wall*, *weight*, *shoring notes*, *support levels*,
*checks*: [shoring.md](shoring.md)) and the section's (*compared*, *nearby*: below). Notes, written
out across the panel, each have their name over them as a small heading.

### Any shape, by its points

An excavation can be drawn by its points instead of as a rectangle. In the P panel, set **shape** to
*By points*; the flatten area's handles then appear on the pit. Drag a point to move it. The **+**
on an edge adds a point there. Click a point to pick it, then **Delete** removes it; a double-click
on a point removes it too.
A shape needs at least 3 points (at most 50), and its edges may not cross: a move that would cross
them is refused. **Rectangle** goes back to width and length.

- **What the points outline** is set by the pit's *outline* setting: the top of the cut, or the
  floor. Points are saved in metres from the middle of the pit, as if it faced north.
- **Cut methods.** A shaped pit can be *sloped* (a slope of 0 is a vertical cut), *stepped* or
  *shored* all the way round, or cut *per side*: each edge its own way (see *Shoring a shaped pit*
  below). Switching shape keeps the method: a shored rectangle is shored by points, and a rectangle
  cut per side gives its four edges its sides' ways (its back, right, front and left: the points
  start at the back left corner). Back to a rectangle, four edges give the four sides back; any
  other number gives every side the first edge's way. Slide rail or a trench box on an edge becomes
  sheet piles on a rectangle's side, which a trench system can't line on its own.
- **How the cut follows the outline.** The sides come in at the cut's slope measured from the drawn
  outline. Outside corners are rounded, so a square drawn by its floor digs about 2% less than the
  rectangle's mitred corners. Inside corners round too when the points are the top; drawn by the
  floor, the top's inside corners are mitred. Notches and short edges are handled. A floor
  can split into separate pieces, and a ring shape leaves its courtyard undug.
- **Readouts.** The volume is taken from the terrain grid. The P panel gives the area, the length
  round and the number of points.
- **Section.** *Section across* and *Section along* cut through the middle of the box round the pit.
  Where the cut crosses an L or U shape, each crossing has its own top and floor; a V has no floor.
- **Checks.** The WorkSafeBC trench rule (a cut under 3.7 m wide at the bottom, over 1.2 m deep)
  reads the floor by its width along most of its length, down the middle of the shape: an L of
  arms 3.2 m wide is a 3.2 m trench even though it is wider where the arms meet. Its ends and
  corners don't count, and a narrow run a tenth or more of the length makes it a trench (a dumbbell
  is read by its neck). A square or round pit is read by its full width. With no floor, the top is
  read the same way. A too-steep cut says to slope, bench or shore it.
- **Nearby.** What's placed in the cut, the spoil set-back and the adjacent band is found against
  the shape's own outlines, so an item in an L's notch is not in the cut. The note that the ground
  rises or falls steeply beside the pit is given for rectangles only, not for shaped pits.
- **Fence, marker, ramp, stairs.** The fence follows every outer loop of the top, 1 m out; a
  courtyard gets its own. The marker outlines the shape, holes included. The ramp crosses the middle
  of the floor's longest edge, rising outward; with no floor it starts from the top's longest edge,
  and then there are no stairs or hoist. Stairs and hoist stand at the floor corner nearest the first
  point.
- **While you drag.** The label shows points, length round, area and depth, but not the volume. The
  ground is dug when you let go.

#### Shoring a shaped pit

Set **sides** to *shored* and pick a **system** (every one but hydraulic shores, which are a rail
pair across a trench; a saved shaped pit given them is drawn with trench boxes, keeps hydraulic
shores in what's saved, and the checks say *trench boxes are drawn instead*), or to *per side*: the points
table then has a row under each point choosing how the edge from it (E1 from point 1 to point 2...)
is cut: sloped, stepped, any wall, slide rail or a trench box. A point added mid-edge keeps the
edge's way for both halves; a point taken out joins its two edges, keeping the one before's way.
Edges are saved only for a pit cut per side.

- **Walls** line their edges whatever the shape, down to the embedment and up to their stick-up,
  as a rectangle's sides. Where two walls of a system meet there's a corner piece:
  - **sheet piles**: a corner pile, a standard section for a right-angle turn (within 5°, inside or
    outside the pit: the same section serves both), otherwise fabricated (welded) to the angle; a
    turn under 5° needs none, the interlocks take it;
  - **soldier piles**: one pile at the corner, shared by the two walls' lagging;
  - **secant and contiguous piles**: drilled round the corner, any angle, under one capping beam.
  - Two different systems meet as a rectangle's do: no corner piece.
- **Slide rail** turns corners at posts: a standard corner post for 85° to 95°, an adjustable one
  for 95° to 175°, a line post for a kink of 5° or less. A corner sharper than 85°, or an inside
  corner (over 185°), gets no post and is flagged; so is an edge under about 2 m, which gets no
  panels.
- **Trench boxes** are two panels spread apart, so they go between edges that face each other
  (within 10°) no more than the spreaders reach (4.5 m between panels), along where they overlap,
  stacked for the depth. An edge with nothing facing it is left unshored and flagged; the corners,
  and the ends across a run, are flagged open (end plates or sheet piles there); stretches past the
  boxes (an L's corner) are flagged bare.
- **Walers** run along every wall at each level, mitred where two walls meet (each flange cut to
  its own line, so they meet on the corner's bisector), cut square where a slope or benches come
  down beside them. Their length is the long point's, along the wall's face, as a mitred waler is
  ordered.
- **Bracing**, when the pit is over 4 m deep (or as chosen):
  - **Suggested**, struts only across walls facing each other no more than 12 m apart (between their
    walers); anything wider, and any shape with no such pair, is **tied back** on every wall, as a
    rectangle is. The rest of this list is for struts or rakers asked for.
  - **A convex shape** (no inside corner): struts across between walls that face each other (within
    10°), overlap by 2 m or more and are under 20 m apart, square off one of them, with king posts
    past 15 m; a pair whose struts would cross ones already placed is left out (a square's second
    pair, held by the corner braces). Corner braces across corners under 150°, in a pit at least
    6 m across. Rakers on the walls with nothing to strut against, kept clear of the corner braces
    and of the rakers off the wall beside them; where their kicker blocks meet across a small pit
    or land on a king post, it's flagged. A wall with no room for rakers at all gets none, and its
    bracing is said to be to an engineer's design (in the summary, the support levels and the
    checks), not rakers; when no wall has room, the whole pit is. Its walers and corner braces are
    still drawn. A wall with no wall opposite is held without rakers when both walls beside it are
    strutted and both its corners are braced, as a rectangle's end wall is. Tiebacks when chosen.
  - **A shape with an inside corner**, tied back (suggested): each wall's tiebacks as a straight
    wall's, less those that would come within 1.5 m of one off the other wall in the ground behind
    the corner (on plan), and the corner noted: *Tiebacks from E3 and E4 would cross in the ground
    behind the inside corner at point 4: 4 left out; stagger their levels or splay them (the
    engineer's call)*. With struts or rakers asked for, nothing is drawn, and it's flagged: *walers,
    struts or rakers for this shape need an engineer's bracing design*. Walers pushed round an
    inside corner push the corner off the wall; that's a design, not a rule of thumb.
  - A cantilever (4 m deep or less, or *none*) is fine for any shape.
- **Too sharp or too short.** A corner under 45° gets no corner piece (no corner pile or waler
  mitre is made that sharp), and an edge under two sheets (1.2 m) or a soldier pile bay (0.6 m) is
  flagged: the wall's still drawn, as its geometry is real, but the detail isn't faked.
- **Quantities** cover the whole outline: sheets and piles edge by edge, a pile two walls share at
  a corner counted once, corner piles on their own (standard and fabricated), walers, struts,
  braces, rakers and tiebacks, slide rail panels and posts, and trench boxes. The shoring readout
  names the edges: *98 sheets on every edge*, *E1 and E3: soldier piles*.
- **The cut** behind a wall or trench system is vertical. Cut per side, each edge's cut comes in
  from its own line: inside the points the cut is the shallowest any edge makes it, outside them
  the nearest edge's, and a wall beside a slope runs on along its line into the slope's wing, as a
  rectangle's does. The top and floor are traced from that. Cut per side, a pit isn't compared with
  the other ways to dig it (its floor isn't one offset from its points).
- **Dig stages** go as a rectangle's: walls in, each level after its lift. With rakers, a shaped pit
  is dug flat to each stage's depth: no berm is drawn in front of them (leave one on site).
- **Section.** Where the cut crosses a wall or trench system it's drawn there as a rectangle's side
  is: the wall from its toe to its stick-up, its walers, and the struts and rakers it cuts through,
  its thicknesses along the cut those of the edge over the cosine of the angle between them. A cut
  within 20° of running along an edge shows its face only, with a note. The quantity rows list the
  walls by edge (E1, E2...).
- **The ground behind it** is drawn straight up behind each shored edge, as for a rectangle
  (`src/shoring-ground.js`), for up to 16 shaped pits and 256 points at once.

#### Dimensions

A shaped pit (or flatten area, see [build.md](build.md#flatten-areas-any-shape-by-its-points)) can
be set out by the numbers, as in AutoCAD. Everything here is in metres, and east and north are
measured from the site point, as markups and Claude's `view_site` give them.

- **Edge lengths on the drawing.** While it's selected, each edge has its length written beside it,
  outside the outline and along the edge, never upside down: `E3 7.25 m`. Edge 1 runs from point 1
  to point 2, and so on round, the last edge back to point 1: the same numbers as the table. They
  keep their size on screen, in 3D and in [plan view](#in-plan-view) alike. A label is left out
  where its edge is under 40 px on screen or it would sit on another, and they hide while a handle
  is dragged (the label by the pointer says what the shape comes to).
- **Typing a length.** Click a label: it becomes a box with the length in it, selected. Type the
  length and press **Enter** (**Esc** leaves it). Edge *i*'s end point (point *i* + 1) moves along
  the edge, nearer or further from point *i*; every other point stays exactly where it is on the
  ground. That is how a dimension is changed on a drawing: the start of the edge and its direction
  are kept, only its end moves.
- **A corner's angle, east and north.** Click a point to pick it (as for Delete). A small box beside
  it gives the angle inside the outline there (90° at a square corner, 270° at an L's inside
  corner) and its exact east and north. Type a new angle and the next point turns about this one,
  keeping the length of the edge between them; only that next point moves. Type an east or north
  and the point moves there.
- **The points table.** The P panel's *Size* section has a **points** table, a row for each point:
  its number, east, north, the length of the edge from it to the next, and its angle. Each value
  can be typed over (**Enter**, or leaving the cell, sets it; **Esc** puts it back). **+** on a row
  adds a point halfway along that edge; **×** takes the point out (greyed out with only 3 left).
- **What's refused.** A value that would make the edges cross ("The edges would cross"), an edge
  under 1 cm ("Too short: at least 0.01 m"), fewer than 3 points or more than 50, an angle outside
  1° to 359° (or one that would turn a triangle inside out), or a point over 1 km from the site
  point is not taken. The box (or cell) is outlined red with the reason by it, and nothing changes.
- **Undo.** Each change is one step: **Ctrl+Z** puts the points back exactly.
- **Live figures.** The floor and top of the cut (area, length round), the cut, loose volume and
  truck loads all follow each change, as for a drag.
- The pit's middle stays the middle of the box round its points, so it still turns about its middle;
  the points are saved in metres from it as before (`src/polygon-edit.js`).

### Section, quantities and checks

- **Section across** and **Section along** (P panel) cut through the pit and draw it to scale on a
  card: the ground before digging, the slopes with their ratios, the benches with their height and
  width, the walls down to their embedment, each support level, struts, rakers and kicker blocks,
  tiebacks with their free and bond lengths and no-dig reach, and the groundwater. A slider moves
  the cut through the pit, and with **3D** ticked the scene is cut away too, so a deep pit's profile
  can be seen in place. See [excavation-section.md](excavation-section.md).
- A section along any line across the site, through several pits, trenches, manholes and items at
  once and at any angle, is a **Section** line (A-A): see "Sections anywhere" in
  [build.md](build.md#sections-anywhere).
- The section card has the full quantities: the design's volume from flat ground at the rim (*cut
  (bank)* is measured from the map's ground, so it differs on slopes), walls, sheets or piles,
  walers, struts, rakers, tiebacks.
- **compared**: the same floor dug the other ways. For a 30 × 20 m floor 8 m deep with sheet piles
  on side 1, benches on side 2 and the other two sloped for soil C: *Sloped (1.5 : 1, soil C)
  instead: 2,388 m³ more cut, top 54.0 × 44.0 m. Stepped (not for soil C: benching shown for hard
  soil only; over 3.7 m wide: a QRP's design) instead: 1,389 m³ more cut, top 50.6 × 40.6 m.
  Shored instead: 3,948 m³ less cut, top 30.0 × 20.0 m.* Stepped says when benching wouldn't be
  allowed there: in soil C or wet ground, or over 3.7 m wide.
- **nearby**: placed items that the cut, the spoil set-back (1.2 m, 0.6 m for a trench, a cut
  under 3.7 m wide at the bottom and over 1.2 m deep: WorkSafeBC 20.90) or the band WorkSafeBC calls
  adjacent (the depth out from the toe: 20.78(1)(b)) reaches, the first of those only; and besides,
  any over a tieback no-dig zone, and spoil beside a wall or trench system, whose shoring must allow
  for it if it's over 0.6 m deep (20.86). It also reads the ground beyond each side from the map
  and says where it rises or falls steeper than 1 in 3 (20.78(1)(d)). Rail lines, roads and
  buildings in Google's map aren't items, so place one there to have it checked.
- **checks** (the shoring's readout, and the section card's *Checks*): the flags below, the gravest
  first, each with its source. What the shoring notes already say isn't said twice.

| Check | When | Source |
| --- | --- | --- |
| Sides too steep (stop) | over 1.2 m deep, sloped sides steeper than 3 : 4 | WorkSafeBC 20.81(1), Figure 20-1 |
| Steeper than the soil | over 1.2 m, sloped steeper than the soil's ratio above | WorkSafeBC 20.81(1); OSHA, Ontario for comparison |
| Over 6 m deep | slopes: a QRP's written instructions; benches: a professional engineer's design; any pit: a QRP's or (shored) PE's written instructions | WorkSafeBC 20.78(1)(a), 20.81(1)(a), Figures 20-1 and 20-2 |
| Benches | risers over 1.2 m (stop: unsupported vertical faces); benches narrower than 1.5 × the riser (warn: inside Figure 20-2's 3H:4V line); benched in type C or wet; wider than 3.7 m (warn: Figure 20-2 doesn't apply) | WorkSafeBC 20.81(1), Figure 20-2, G20.81; OSHA App. B |
| Groundwater, wet | the floor below the groundwater depth (2 m down at Neptune, said to be assumed until it's set from site data); wet soil: a QRP's written instructions, a PE's with support | WorkSafeBC 20.78(1)(c), (2) |
| Engineered | any wall: a professional engineer designs it and its support | WorkSafeBC 20.81(1)(d), G20.81 |
| Pervious wall | soldier piles or a contiguous wall below the groundwater | NAVFAC DM 7.02, FHWA GEC 4 |
| Secant overlap | under 75 mm, or gone at the toe from drilling drift | Lindquist (DFI 2011) |
| Cantilever | walls with no support levels: over 4 m (warn), over 5.5 m (stop: a practice limit, not WorkSafeBC's) | USACE EM 1110-2-2504, Caltrans |
| Levels | typed levels: the first over 2 m down, gaps over 4.5 m, the last over 4.5 m above the floor (by a railway CN asks for 1.5 m and 3 m: the notes say so); levels at or below the floor | tool default; CN shoring criteria 11-13 by a railway |
| Struts | over 15 m long (king posts), over about 20 m (rakers or tiebacks); a wall with no wall opposite (rakers instead); walls too close for walers (the struts bear on their faces) | NAVFAC DM 7.02 Table 5; planning default |
| Tiebacks | the top row's bond under 4.5 m of soil; on every tied-back side, how far they reach behind the wall, and that under a neighbour's property, a street or utilities they need an encroachment agreement or easement and every utility located; a shaped pit's inside corner where tiebacks would cross (some left out) | FHWA GEC 4 5.3.7; common practice (anchor easements); WorkSafeBC 20.79 |
| Rakers | rakers and kicker blocks over half the floor; the berm left for them steeper than the soil's slope | NAVFAC DM 7.02 Table 6 |
| Hydraulic shores | in type C or wet ground, or below the water | NAXSA; OSHA App. D |
| Access | a trench over 1.2 m deep: a ladder or ramp within 8 m of anyone in it | WorkSafeBC 20.87(2) |

WorkSafeBC gives a slope only for hard soil (Figure 20-1, 3 : 4); the B, C and wet slopes are
OSHA's and Ontario's, used for comparison, and the checks say so. These are reminders for planning,
not a check against the regulation: read the current regulation and its guidelines, and have a
qualified person look at the actual ground. A check whose figure no source sets says *planning
default*.

With the library open, click anywhere over a pit to select it, drag it to move it, **R** to turn it,
**Delete** to remove it: the ground comes back exactly as it was (apart from any digging an
excavator has done there, see Saving). While you resize it with its handles, the top of the cut is
outlined at the rim and the floor at its depth, and the label gives both sizes and the cut.

## Stockpiles

1. Click **Stockpile**, then either
   - **click** the ground: a **cone** of 50 m³ is poured there, or
   - **drag** a rectangle: a **ridge** pile that fills it. Its sides are at the material's angle of
     repose and they meet in a ridge along the longer side (a hip roof).
2. A new pile pours itself: material falls onto it and it grows to its full size in about five
   seconds. **Pour** in the P panel plays it again.
3. Press **P** to change it:
   - **material** (below). New piles use the material you last chose.
   - **shape**: *cone* or *ridge*.
   - **volume**: for a cone, in m³ (loose).
   - **width**, **length**: for a ridge.
   - **max height**: for a ridge, gives it a flat top at that height (0 = no limit).

| Material | Angle of repose | Loose density |
| --- | --- | --- |
| Gravel 20 mm | 37° | 1.6 t/m³ |
| Sand | 33° | 1.55 t/m³ |
| Topsoil | 35° | 1.3 t/m³ |
| Excavated soil | 34° | 1.5 t/m³ |
| Road base / crushed rock | 38° | 1.7 t/m³ |
| Riprap | 40° | 1.6 t/m³ |
| Coal | 38° | 0.85 t/m³ |
| Potash | 32° | 1.1 t/m³ |

The P panel shows the pile's **volume** (m³ loose), **weight** (tonnes, from the density),
**height**, **base** size and **truck loads** (10 m³ each). For example 50 m³ of gravel is a cone
about 3.0 m high and 8 m across, weighing 80 t.

A pile sits on whatever is under it: uneven ground, the floor of a pit, or another pile. A cone
always holds the volume you gave it, so poured into a pit it rises less above the rim. Piles are
solid: you can walk and drive over them, and things you place snap onto them.

## Poly sheeting

6 mil (0.15 mm) polyethylene, the plastic sheeting used to keep rain off a pile or to line a hole.
It's a planning aid: how much to order and roughly how it's laid. Check the laps and the weights'
spacing against the supplier's install guide and the site's erosion and sediment control plan.

**On a stockpile**: tick **Poly cover (6 mil)** in the P panel's **Poly** section. The sheet is
draped over the pile as it was poured (on uneven ground, in a pit or on another pile it follows the
pile, not a perfect cone), with a 0.5 m skirt on the ground round its toe. Its seams, where one roll
laps the next, are drawn as darker strips: along a ridge's length, east-west across a cone. Sandbags
(or tires) sit along the skirt's edge and along the seams. Pour the pile again, move it or change its
size and the sheet follows; hide stockpiles in the Show panel and it hides with them (or hide just the
sheeting with its own **Poly sheeting** row).

**In an excavation**: choose **Poly lining (6 mil)**: *none*, *the floor*, *the walls* or *floor and
walls*.
- *the floor* lines the floor (where the pit is within 5 cm of its full depth);
- *the walls* lines the faces, sloped, stepped or vertical, and an anchor strip 1 m wide on the
  ground past the top of the cut, weighted along its outer edge;
- *floor and walls* lines all of it.
A shored face (sheet piles, a trench box, slide rails, soldier piles) isn't lined: the shoring holds
it. The readout says how much was left out. Shaped pits are lined the same way, edge by edge.

Both have the same choices:
- **poly colour**: *white* (the default), *clear* or *black*;
- **held down with**: *sandbags* (the default) every 1.5 m along the edges and every 3 m along the
  seams, or *tires* every 2 m along the edges and every 4 m along the seams (tool defaults);
- **rolls**: 10, 20 (the default), 24, 32 or 40 ft wide, 100 ft long.

How the numbers are worked out (`src/poly-sheet.js`):
- **The area**: on a pile, the draped sheet's own area (its triangles summed, so a steep pile has
  more than its footprint) plus the skirt. In a pit, the floor's area, each lined face's area times
  its slope (√(1 + s²) for a slope of s : 1, (rise + bench) / rise for steps, 1 for a vertical face),
  and the anchor strip (the top of the lined faces times 1 m).
- **The rolls**: counted from the strips laid, not the area alone. Rolls are laid side by side in
  strips, each lapping the last by 0.3 m (12 in, as in Washington State Department of Ecology BMP
  C123, Plastic Covering), along a ridge's length, east-west across a cone, along a pit's longer
  way. Each strip is as long as the sheet runs over the ground under it, up and down its slopes; a
  strip with a gap in it (a floor not lined between two lined walls) is cut in pieces. A piece
  longer than a roll (100 ft, 30.48 m) is joined end to end, lapped 0.3 m. The pieces are then cut
  from rolls, longest first, each from the first roll with that much left; what's left of a roll
  takes a shorter piece if one fits, or is waste. So two 22 m strips take two rolls (the 8.5 m
  left of each can't make the other), though their area would fit in one. A 50 m³ gravel cone is
  two strips about 11 m long: one roll. An 800 m³ cone (430 m²) is four strips about 20 m long:
  four rolls, where the area with its side laps says three. While a pit's lining isn't drawn
  (hidden), its strips aren't known, and the rolls come from its area: ⌈ area × width /
  (width − 0.3) × 1.15 / (width × length) ⌉, 15% for end laps and waste, said in the readout
  (*3 rolls (20 × 100 ft, with 15% for waste)*). A 20 × 100 ft roll is 6.096 × 30.48 m = 185.8 m².
- **The weights**: the edge's length and the seams' length over their spacing.

The P panel says, for example, *Poly: 75 m² of 6 mil poly, 1 roll (20 × 100 ft), 21 sandbags* for
a 50 m³ gravel cone, and for a 10 × 10 × 2 m pit by its floor, sloped 1 : 1 and lined floor and
walls, *floor 100 m², walls 136 m², anchor 56 m²: 292 m² of 6 mil poly, 3 rolls (20 × 100 ft), 48
sandbags*: three strips across it, each about 18 m long down one face, over the floor and up the
other, so each takes a roll (its area alone would say two), and the sandbags along the anchor strip
and the seams.

Saving: the poly settings are saved only while poly is on, and only those you've changed from the
defaults (a covered pile saves `poly: true`; a lined pit `poly: 'floor' | 'walls' | 'both'`; then
`polyColour`, `polyWeights`, `polyRoll` if not white, sandbags, 20 × 100). Piles and pits without
poly save exactly as before.

From Claude (`add_stockpile`): `poly: true`, with `poly_colour`, `poly_weights` and `poly_roll`; see
[build.md](build.md#connecting-claude). There's no excavation tool for Claude (trenches and manholes
dig their own pits), so pits are lined in the editor.

## Trenches

A trench for a pipe or a duct bank, drawn along a path and dug on grade between the inverts at its
ends (`src/trenches.js`, its design `src/trench-design.js`). **A planning aid, not engineering
design:** the levels and cover are shown and checked against the ground, not designed, and the sides
follow the same soil rules as an excavation's. Every trench's P panel says so under *planning aid*.

### Drawing one

1. Click **Trench**, then click along its path on the ground, point by point, as a row is drawn; a
   **double-click** (or Enter) ends it. Backspace takes the last point back and Esc cancels. While
   you draw, the line so far follows the pointer with its length and bends beside it. A path has 2
   to 50 points and is no longer than 1 km.
2. It digs itself: an **8 in PVC sewer** (213 mm OD) 1.8 m to its invert below the ground at each
   end, on 150 mm of bedding, in a trench 0.85 m wide at the floor with its sides sloped for the
   soil (1.5 : 1 in soft, sandy or filled ground, OSHA's, for comparison).
3. Selected, it has a dot on each point and a plus on each leg (the same handles as a flatten
   area's or a row's): drag a dot to move that point, click a plus to add one there, double-click a
   dot to take it out (never fewer than two). It's dug again when you let go. **R** and the turning
   handle turn the whole path; drag it to move it.
4. Press **P** for what goes in it, its levels, its sides and a trench box.

### What goes in it

- **A pipe**, by material and size: **PVC sewer** (SDR 35, ASTM D3034 / F679: 4 to 24 in), **HDPE**
  (dual-wall corrugated, AASHTO M294: 12 to 36 in), **concrete** (RCP, ASTM C76 B wall: 12 to 36 in,
  the wall ID / 12 + 1 in), each by the standard's outside diameter; or **another** pipe by an
  outside diameter you type in.
- **A duct bank**, by its width and height.

It's drawn in the trench: a **36 in RCP** from the library's bell-and-spigot pipe, laid end to end in
its 8 ft lengths, spigots downstream; a **0.5 × 0.4 m duct bank** from the library's six-way duct
bank on its spacers, in 10 ft runs; anything else as a plain pipe (PVC green, HDPE black, concrete
grey) or a block of lean concrete, on a sand bed the trench's width.

### Levels

- **Inverts by depth below the ground** (the default): the depth to the invert (the pipe's bottom)
  at the start and at the end, from the ground under each end. **By fixed levels:** the invert at
  each end, in metres above the site point (the same "up" the editor shows). Switching between them
  keeps the inverts where they are: the levels or depths they have then are written in.
- **Grade** (%, falling from the first point to the last): typed in, it moves the end's invert (or
  its depth). Levels are straight between the ends by length on plan; a negative grade rises.
- **Bedding** (default 150 mm) goes under the pipe; the trench's floor is the invert less the
  bedding, so the floor falls with the pipe.
- **Least cover** (default 0.9 m, the usual least for a gravity sewer outside the frost zone): the
  ground over the top of the pipe less than this is a warning in the P panel, with where
  (chainage from the first point, 0+020 for 20 m along). It's a warning, not a rule: local
  standards differ for frost and roads.
- **An end joined to a manhole** (see [Manholes](#manholes)) takes its invert from the manhole: the
  manhole's invert, plus a **drop into MH1** if the pipe comes in higher. At the end the pipe falls
  from (the start, falling first to last) it's **out of MH1 above its invert** instead: leave it at
  0, as a pipe leaving above the invert leaves the channel to pond (the manhole's checks say so).
  Its depth or level isn't offered while it's joined, and a grade typed in moves the other end;
  with both ends joined the grade is the manholes' and isn't offered.

### Width and sides

- **Width at the floor:** what goes in it plus the **clearance each side** (default 300 mm, the
  common North American standard drawing's), plus the shoring's wall each side when it's shored,
  rounded up to 5 cm: 0.85 m for an 8 in pipe. Or set your own (0 works it out again). The wall
  each side, by system:

  | Sides | Each side | 8 in PVC |
  | --- | --- | --- |
  | sloped, stepped | 0 | 0.85 m |
  | trench box | 0.12 m (the panel) | 1.10 m |
  | hydraulic shores | 0.06 m (the rail), plus 28.6 mm of plywood or 19 mm of FinForm | 0.95 m, 1.00 m sheeted |
  | slide rail | 0.25 m (the posts; the panels stand 0.02 to 0.14 m in) | 1.35 m |
  | sheet piles | 0.19 m (to the sheets' inner flanges: the cut runs down their middle); and at least room for the pipe plus 0.1 m between the W360 walers | 1.45 m |

- **Sides:** *sloped* for the soil (as an excavation's: soil A to C and wet, or a ratio of your own;
  0 is vertical), *stepped* (benched, the benches counted for the depth at each point along it), or
  shored: a **trench box**, **aluminium hydraulic shores** (with **sheeting behind the rails**:
  none, plywood or FinForm), **slide rail**, or **sheet piles, walers and struts**. A shored trench
  is dug vertical. Each system is laid leg by leg along the path, set back at the bends so straight
  runs don't clash, stacked or stepped down for the ground over each box or bay, with its lowest
  spreader, cylinder or strut checked against the room the pipe needs under it; slide rail and
  sheet piles close the trench's ends and turn its bends on corner posts or corner piles, so the
  outside of their bends is dug square. The shoring is drawn in the trench and shows outside build
  mode too: it's a real thing on site. [shoring.md](shoring.md#pipe-trenches) has each system, its
  sizes and limits and where they come from.
- The P panel's **Quantities** list the boxes leg by leg (and which boxes step down), or the other
  systems' members and weight (**shoring**), and **clear under the lowest strut**: how high the
  lowest spreader, cylinder or strut is over the floor, the clear height under it, and what the pipe
  needs (its bedding, its outside height and 0.15 m).
- The ends are square: sloped like the sides, or vertical when shored. Round a bend the outside of
  the cut rounds (square with slide rail or sheet piles) and the inside is dug once.
- The checks: deeper than 1.2 m with vertical sides and no shoring, sloped steeper than 3 : 4 or than
  the soil's slope, benches over 1.2 m high or in soft ground, over 6 m deep, a box too wide for its
  spreaders (4.5 m between the panels), a leg too short for a box, a width set by hand narrower
  than the pipe or duct bank (stop) or leaving less than the clearance each side of it between the
  shoring's walls (warn), and cover under the least; and the shoring's own (shoring.md).

### Quantities and the spoil pile

The P panel gives the length (and legs), grade, both inverts and where they come from, the width,
the depth to the floor (least and most), the least and the most cover and where, the **cut** (bank, the terrain's
own figure), loose (× 1.25) and truck loads, the **bedding**, the **pipe or duct bank** (both
where they're laid: to a joined manhole's wall, not its middle), the **backfill** (the cut less
those two) and the **surplus to haul** (the bedding and the pipe's room, swollen). **Spoil pile** makes a ridge of the loose cut beside the longest leg, on the side the
*spoil pile* setting says (right or left of the path, going first to last), 0.6 m (WorkSafeBC
20.90(1)) and 2 m more back from the top of the cut where it's deepest along the pile; a toast
says what one pile can't hold. Where a leg runs into the pit round a manhole one of its ends joins,
the pile stops 0.6 m short of the top of that pit, so it doesn't slump into it over the pipe and
the structure's base; it goes beside the leg with the most room left (the longest, whole, if none
has 2 m).

In build mode a trench has its centreline (dashed), its floor's edges (dashed) and the top of the
cut's edges (orange), a see-through cap to click, and a label: *Trench · 57 m · 8 in PVC · 1.05 % ·
585 m³ cut*.

### The profile

**Profile** in the trench's P panel opens a card with the profile along it, in the style of an
excavation's section card: the ground as it was (white), the trench dug down to its floor, the
bedding (sand), the pipe or duct bank (in its colour), the least cover wanted over it (dashed
orange), each end's invert (*INV 9.60*), the length and grade over the middle (*40.0 m @ 1.00 %*),
the least cover and where (red when it's under the minimum), the ground's level at an end that
isn't at a manhole (*GRD 11.80*) and the chainage along the bottom (*0+020*). It's to scale across
and stretched up, usually 5 : 1 (more for a long flat run, less for a short deep one), and says by
how much. A trench joined to manholes is drawn **from manhole to manhole**: on through each manhole
that joins exactly two trenches, chainage running on, each structure drawn from its rim to the
bottom of its base with *MH2 RIM 12.00 / INV 9.60* over it, and a pipe coming in higher labelled
*IN 9.90 (drop 0.30)*. It stops at a junction of three or more, or at an end with no manhole. The
card follows the trench (and its manholes) while it's open; Esc or ✕ closes it. There's no 3D
cut-away: the profile runs along a bent path. A shored trench's shoring is drawn on it too: each
box or slide rail bay outlined from its floor to the top of its stack, each hydraulic shore as its
rails, a sheet-piled leg's walls as one band standing 1 m out of the ground, and the lowest
spreader, cylinder or strut dashed over the pipe, labelled once a run (*trench boxes, spreaders 1.20
m up*), in red where the pipe doesn't fit under it (*hydraulic shores, cylinders 1.20 m up (too
low)*).

## Manholes

A manhole, catch basin, utility vault or handhole, set in its own pit, that trench ends join
(`src/manholes.js`, its design `src/manhole-design.js`). **A planning aid:** the rim and inverts are
shown and checked, not designed.

### Setting one

Click **Manhole**, then click the ground: a **1200 mm manhole**, 2.4 m from its rim to its invert,
stands in a pit dug round it with its sides sloped for the soil, labelled **MH1** (then MH2...).
Press **P** for the type and its levels. It's turned with **R** or the turning handle and moved by
dragging; it isn't resized (its size is its type's).

### The types

| Type | Inside | Walls, base | New one | Drawn from |
| --- | --- | --- | --- | --- |
| 1200 mm manhole (MH) | 48 in round | 127 mm, 0.20 m | 2.4 m to the invert | the library's assembled 48 in precast manhole: base, riser, eccentric cone, grade rings, frame and cover |
| Catch basin (CB) | 0.61 × 0.91 m | 152 mm, 0.15 m | 1.2 m, a 0.3 m sump | the library's 2 × 3 ft catch basin with its frame and grate |
| Utility vault (VLT) | 2.44 × 3.66 m | 203 mm, 0.25 m | 2.1 m | the library's 8 × 12 ft vault with its hatch |
| Handhole (HH) | 0.61 × 0.91 m | 76 mm, 0.10 m | 0.6 m | a plain concrete box with its lid |

A structure deeper than its model is carried on down in plain concrete; a shallower one has its
model's sections squeezed (to half), and a plain barrel or box with its lid below that. Another type
takes its own depth and sump unless you'd changed them, and its own label (CB1 for MH3) if it was
numbered. The structure shows outside build mode too; the outline of its pit's floor doesn't.

### Rim, invert and pit

- **Rim:** the ground at the structure (it follows the ground, as a pit's rim does), or **a fixed
  level** in metres above the site point.
- **Invert:** the depth below the rim (the channel, or the lowest pipe). Under it are the **sump**
  (a catch basin's 0.3 m), the base, and 150 mm of bedding: the pit's floor.
- **Its pit** is an excavation's, dug from the ground: its floor the structure's outside plus the
  **room round it** (default 0.6 m, what a crew needs to set and grout the sections) each side (a
  round one's the square round it), its sides sloped for the soil (or a ratio of your own, 0
  vertical) or stepped, or **shored** ([shoring.md](shoring.md#manhole-pits)): a **manhole box** (a
  four-sided steel shield, 6 to 16 ft inside in 2 ft steps, the room rounded up to the next size),
  **slide rail** (corner posts where every side is 4 m or less, else linear posts with end panels and
  roller struts; *slide rail posts* can force either), **sheet piles + waler frame**, or a **hydraulic
  manhole brace** for pits up to 12 ft (3.66 m) a side and 20 ft (6.1 m) deep (*sheeting behind the
  walers*: plywood unless set to FinForm or none). A shored pit is dug straight down to the room
  inside its shoring plus the shoring's wall each side: a box's 0.12 m panels, slide rail's 0.25 m
  posts, sheet piles' 0.19 m to their inner flange and the 0.36 m waler inside it, a brace's 0.1 m
  waler and its sheeting. A 1200 mm manhole with 0.6 m round it is in a 2.67 m pit sloped, 3.29 m in a
  10 × 10 ft box, 3.17 m in slide rail, 3.77 m in sheet piles and 2.93 m in a plywood-sheeted brace.
  The boxes or panels stack from the pit's floor, which the rim and invert set, to 0.3 m over the
  ground at the pit's highest corner or the rim, whichever is higher: 2.4 m to the invert puts the
  floor 2.75 m down, an 8 ft box and a 4 ft stacker. The P panel gives the rim, invert and bottom of the base, the structure's
  size, the pit's floor and depth, the cut (the terrain's), what the pit holds (the structure below
  the ground, the bedding under it, the backfill round it: the cut less those two, and the surplus
  they put out, swollen ×1.25), the pipes in and out, the checks and the planning aid. Its label:
  *MH1 · rim 12.00 · inv 9.60*.
- Which pipes come in and which go out follows each trench's grade: a trench joined at its start
  leaves the structure when it falls to its end (or is flat), and comes in when it rises; one joined
  at its end the other way round. So a trench drawn uphill, from the low structure to the high one,
  still comes in at the high one.
- The checks: a depth under what the type's cone or frame needs, a pipe with its crown at or above
  the rim or below the invert, a pipe out above the invert (a drop on it: what comes in ponds until
  it rises to it), and a pit over 1.2 m deep with vertical sides. And three notes: a pipe out with
  its crown above the lowest pipe in's (a bigger pipe out at the same invert: match crowns, with a
  drop on the pipe in), no fall across the structure (the pipe out at or within 30 mm of the lowest
  pipe in: give the pipe in a drop of about 30 mm), and a pipe coming in more than 0.6 m above the
  invert (it needs a drop pipe, inside or outside the structure). A shored pit isn't flagged for
  its vertical sides; its shoring's own checks join them (a box bigger than boxes come, a cut-out
  too big for a box panel, struts in the structure's way, a brace too big or too deep, soil C behind
  a brace), and the P panel's *shoring* row lists its members, how many and a rough weight.

### Joining trenches

- **A trench end dropped near a structure** (within its outside half-size and 1 m, on plan), as it's
  drawn, dragged or placed, goes to the structure's middle and is **joined** to it by the
  structure's id: the trench's length is then from centre to centre, its invert at that end is the
  structure's (plus its drop), and its pipe and bedding stop at the structure's wall. A structure
  set down near a trench's end joins it the same way. Both ends never join the same structure: on a
  short lead with both in reach, the end already joined (or else the nearer) joins it. The snap is
  part of the same step, so Undo takes it back with the move.
- **Moving or turning the structure** carries the joined ends with it, and its levels changing
  (another depth, a fixed rim) changes the trenches' inverts. Undo carries them back.
- **Dragging an end away** (out of reach) lets go. **Deleting the structure** leaves the trenches'
  ends where they were, taking their own depths or levels again; their links are kept, unused, so
  Undo brings everything back as it was. **A pasted trench** isn't joined to the manholes the one
  copied was (unless it's pasted onto one).
- **A hidden structure** (by hand, or with the Manholes & basins layer off) keeps the trenches
  joined to it, and gives them its levels; trench ends don't snap to it while it's hidden. Shown
  again, it joins the trench ends in its reach, and lets go of any dragged out of it meanwhile.
- The structure's P panel lists the pipes in and out (*Trench (8 in PVC (213 mm OD)) in at 9.60,
  drop 0.30*), and its **Profile** draws the run through it, along the first trench joined to it.
- **Where a trench meets a pit** both are dug (the terrain takes the lower cut), and the volume
  where they overlap is counted once, with whichever was placed first: the two panels' cuts add up
  to what's dug. So do their backfills, but how they're split follows the cut: with the trench
  placed first, its backfill takes in the ground round the structure inside its width (out to the
  structure's middle), and the structure's backfill has that much less.
- **Where a shored trench meets a shored pit,** the trench's boxes, bays, shores or sheets stop at the
  pit's shoring's outside face along the trench's line (at a sloped pit, at its floor's edge), laid
  from there outward; the pit's shoring opens for it where the trench's centreline crosses its wall:
  a pipe cut-out in a manhole box's panel, an opening between two posts in slide rail (with a toe
  panel under it down to the pit's floor), sheets burned out for the pipe (on T-junction piles where a
  sheet-piled trench comes in), or a brace's waler cut (flagged). A gap left between them is noted,
  and warned deeper than 1.2 m when it's over 0.3 m ([shoring.md](shoring.md#where-a-trench-meets-it)).
  The overlap of the cuts is still counted once, and each one's shoring is counted with its own.

## Labels and volumes

While the library is open (build mode) each excavation and stockpile has a label with its volume,
e.g. *Gravel 20 mm · 50 m³ · 80 t* or *Excavation · 291 m³ cut*. The outlines show in build mode
too; the pits and piles themselves always show.

Volumes are worked out on a 0.5 m grid and come out within about 1% of the textbook figure for
the shape; for example a 20 x 10 m pit (drawn by its top), 2 m deep with 1 : 1 sides, reads
290.5 m³ against 290.7 m³ by the prismoidal formula, and a 10 x 20 m floor 4 m down at 1.5 : 1
reads 1,711.7 m³ against 1,712 m³. They are measured from the ground as Google's map has it (inside a
flatten area, from the area's floor), so they're as good as the map: Google's mesh can be off by
a few tenths of a metre, which over a large area adds up. Use them for planning, not for quantities
you'll be paid on.

## In plan view

Plan view (**O**, see [Plan view](build.md#plan-view-top-down)) shows pits, trenches, manholes
and piles from straight above, north up, over a metre grid labelled as Claude's `view_site` labels
its own, with a scale bar. Everything here is drawn and edited there as in 3D: the tools, the
handles (a shaped pit's points and pluses, the depth arrow dragged up the screen for shallower),
the labels and the P panel. A shaped pit's edge lengths read along its edges there as on a drawing,
and are typed in the same way ([Dimensions](#dimensions)). A pit's section with its cut-away goes back to 3D for it.

## How a pit looks

A pit's or trench's walls show the soil as freshly dug: dark topsoil along the top edge, lighter,
browner subsoil below it and faint, uneven bands further down; on steep walls, the grooves of the
bucket's teeth; at the bottom, darker damp ground. Stockpiles and placed materials keep their own
colours. (How it's drawn: [build.md](build.md), *How a cut looks*.)

## With Google's 3D map

Pits and piles are drawn on top of Google's mesh: around them you still see Google's photo
texture. Inside a pit (and under a pile, and a 1 m lip of dug earth round a pit) whatever of
Google's mesh stands above the earthworks is hidden, rail cars and sheds included, and can't be
walked or driven on; the attribution in the corner says the map has been edited.

Google's ground loads in stages, coarse first, and is coarser far from where you are. Earthworks and
flatten areas take the ground from the sharpest tiles they've had: as the map sharpens they settle
(a pit by a few centimetres up close), and flying away doesn't move them. After a reload, or seen
from far off, they stand on the coarser ground shown there (the first tiles to load can be metres
out, briefly) and come back exactly where they were, heights and volumes, once you're close enough
for the tiles to be as sharp as when you placed them. The ground itself isn't saved: it's Google's.

## Saving

Excavations, trenches and stockpiles are saved with the layout like any other item, and come back when you
reload or open an exported layout (they don't dig or pour themselves again; a pit comes back at the
dig stage it was saved at). A pit saved before its sides had methods comes back exactly as it was,
its rectangle the top of the cut, and saves again just as it was saved. A shaped pit also saves its
`points` (`[[east, north], ...]`, metres from the middle as if facing north); a rectangle saves none, so
rectangles are saved exactly as before. A trench saves its `points` (`[[east, north], ...]`, metres
from the middle of the box round them as if facing north) and only the settings you've changed from
the defaults: a new one saves `{ points, slopeBy: 'soil' }`. One joined to a manhole saves the
manhole's id at that end (`startManhole`, `endManhole`) and any drop (`startDrop`, `endDrop`). A
shored one saves its `method` (`'box'`, `'hydraulic'`, `'slide-rail'` or `'sheet-piles'`), and
`sheeting` (`'plywood'` or `'finform'`) only once it's been set and only with hydraulic shores
(switched to other sides, the sheeting is kept while the trench is open, so switching back finds it,
but isn't saved): trenches saved before shoring came in load and save byte for byte. A
manhole saves its `type` and the settings that differ from its type's (a new one `{ type, label,
slopeBy: 'soil' }`), and its `id` once a trench has joined it. A shored pit saves its `method`
(`'box'`, `'slide-rail'`, `'sheet-piles'` or `'hydraulic'`), and `railPosts` (`'corner'` or
`'linear'`) and `sheeting` (`'none'` or `'finform'`) only once they've been set, and each only with
the pit it goes with (slide rail, a hydraulic brace): manholes saved before load and save byte for
byte. Ground dug or dumped
some other way (see below) is saved with the layout too, to the centimetre.

The layout is saved in this browser, which has room for about 5 MB. A site of placed items takes a
kilobyte or two, and digging with an excavator adds about 10 to 20 kB for every 32 m square it
works over. If the browser ever runs out of room, a message says so: the copy saved before is kept, but
what you've changed since would be lost on reloading, so use **Export layout** (or delete something)
and it saves again as soon as there's room.

An excavator's digging is kept as dips below the ground or pit it dug into: a bite out of a pit's
floor stays as just that dip if the pit is moved or deleted, and a pit drawn over earlier digging
is that much deeper there. A bite out of a stockpile comes off the pile's volume; when the pile is
moved, changed or deleted it is planned afresh, and the bites go with it rather than leaving holes
in the ground it stood on.

## Limits

- The ground is a grid of heights 0.5 m apart, so there are no overhangs or tunnels, and a
  *vertical* side or riser is drawn as a very steep face about 1 m wide (behind shoring, it's drawn
  straight: [shoring.md](shoring.md)). Benches narrower than about 1 m, or risers under 0.5 m, are
  too fine for the grid to show well; their volumes still come out right.
- One slope ratio and one bench size serve all of a pit's sloped and stepped sides.
- A pit's floor is one level, its depth below the lowest ground round it. Where the ground rises
  across the pit its uphill side is deeper than that: the cut and its volume include it, and the
  P panel says how deep that side is, but the shoring, support levels and checks are worked out
  for the depth set. Flatten the ground first, or plan the sides for the deeper side.
- A ramp comes up through the front (side 1), or a shaped pit's floor's longest side, so it isn't
  offered while the front is shored; the **Spoil pile** button keeps the pile off the ramp. A pit's fence, stair tower and hoist stand on
  the ground round it, and the tower and hoist go down to the dig stage shown.
- A hidden pit or pile (by hand, or with its layer off in the Show panel) leaves the ground as it
  was, and a hidden pit's shoring is hidden with it.
- A very large shaped pit can take up to about 0.2 s to plan, and up to about 0.7 s when its
  section card opens and compares the methods.
- Excavations and ridges can be up to 200 m long; cones up to 20,000 m³ (**Spoil pile** makes a
  ridge for more).
- A trench's vertical sides are dug averaged over one grid cell, so its floor is right on the
  centreline and its volume right, but a trench under about 1 m wide shows as a steep-sided groove
  rather than a square one. When it's shored, the ground's walls are drawn straight behind the
  shoring and its floor flat, leg by leg (up to 64 legs at once), as a shored pit's are; round the
  inside of a bend and past its ends the groove shows.
- A trench's levels are straight between its ends: no flow, capacity or pipe sizing yet, and nothing
  flags a pipe laid flat or uphill. Trench shoring is laid per straight leg: boxes and hydraulic
  shores leave the outside of a bend open, which the checks flag; slide rail and sheet piles turn it
  on a corner post or pile. The shoring is a layout from typical sizes and tables, not a design (no
  loads, no member checks, no dewatering). A trench's spoil pile is
  one ridge beside one leg (up to 200 m long), kept off joined manholes' pits but not off other
  cuts beside it.
- A trench's depth is read from the ground under its centreline every metre; across a slope its
  sides climb to the higher ground as a pit's do.
- No flow, capacity or sizing yet (a later step): a profile shows the levels, not whether the pipe
  carries its flow. A profile runs through manholes joining exactly two trenches.
- A manhole's pit is shored as a whole, all four sides with one system, square to the structure (a
  round one in a square pit). It's a layout from typical sizes, not a design: no loads, no member
  checks; a hydraulic brace is a layout aid only, and one cut for a trench coming in is outside
  makers' tables. Where a trench comes in, the opening or cut-out is drawn square in the wall; a
  manhole box's cut-out is drawn rectangular (makers' have an arched head). The profile shows a
  trench's shoring, not a manhole pit's.

## For developers: digging from code

The terrain is `window.twin.terrain` (and is passed around as `terrain`). An excavator, or anything
else, can dig and dump with it. Positions are in the scene's frame in metres (`x` is west, `z` is
north: use `enuToLocal()` in `src/geo.js`), headings are compass degrees, volumes are m³.

- `terrain.dig( { x, z, heading, width, length, volume, maxDepth } )` takes up to `volume` m³ (bank)
  from under a bucket `width` across and `length` along `heading`, no deeper than `maxDepth` (default
  6 m) below the original ground, and returns what it took. The bucket skims what's highest first;
  walls steeper than about 65° slump into the hole. It bites into stockpiles and dumped material too;
  `terrain.lastDig` then gives `{ bank, loose }`: how much was ground as it lay (it swells by `SWELL`
  when dumped) and how much was already loose (it doesn't swell again).
- `terrain.deposit( { x, z, volume, material, radius } )` dumps `volume` m³ (loose) of a material
  (`'soil'`, `'gravel'`... or its name) spread over `radius` metres; it settles at the material's
  angle of repose on whatever is there. Multiply bank volumes by `SWELL` (1.25) for loose.
- `terrain.heightAt( x, z )` is the ground height there, earthworks included.
- `terrain.resetFreeform()` undoes all such digging and dumping.

An excavation's design comes from its params alone: `src/excavation-design.js` (no scene or DOM)
works out each side, the design surface the terrain digs to (`depthAt`), the support levels and
their members, the dig stages, the quantities, the comparison of methods and the checks, once per
set of params (`planExcavation( params )`). The terrain, the shoring and the section all read it.
`npm run test:excavation` checks it in Node, old pits against the surface they had bit for bit;
`npm run test:excavation-ui` checks the pits, the P panel, the side labels, the tool and saving in a
browser without Google's tiles.
`npm run test:earthworks-slope-ui` checks pits on sloping ground, hidden earthworks, ramps and
spoil piles.

A trench's design is `src/trench-design.js` (no scene, DOM or three.js): its params
(`normaliseTrench`, `saveTrench`), pipe sizes (`PIPES`), the width (`trenchWidth`), the path
(`pathOf`, `nearestOnPath`, `pathPlacement`), the levels (`trenchLevels`, `gradePatch`), the
surface the terrain digs to (`trenchGeometry`, `trenchSurfaceAt`), cover, volumes, trench boxes
(`trenchBoxes`, from `src/box-run.js`'s `boxRun` and `boxStack`, which the shoring uses too) and
the checks. The terrain digs a trench in pieces of 50 m along its path, each a cut design of its own
(a design's `parts` in `earthworks.js`), so a long or bent trench makes chunks only along it.
`window.twin.trenches` has `spoil( entry )` and `quantities( entry )`; `window.twin.earthworks.designs`
has each trench's design (`geom`: its path, levels and depth along it). `npm run test:trench` checks
the design in Node, `npm run test:trench-ui` the tool, the handles, digging, saving, what's drawn,
the P panel and the spoil pile in a browser.
A manhole's design is `src/manhole-design.js` (no scene, DOM or three.js): the types (`TYPES`), its
params (`normaliseManhole`, `saveManhole`, `nextLabel`), levels (`manholeLevels`), size and reach to
its wall along a direction (`structureSize`, `structureReach`), its pit as an excavation's params
(`manholePit`, dug through earthworks.js's `pitDesign`), a pipe's invert with its drop
(`connectionInvert`), which structure an end snaps to (`snapEnd`), what its pit holds
(`manholeVolumes`) and its checks (`manholeFlags`); whether a joined trench's pipe leaves or comes
in is `leavesAt` in `src/trench-design.js`. A trench's profile
is `src/trench-profile.js` (`profileDrawing`, plain data; `profileRun`, the run from manhole to
manhole), drawn by `src/trench-profile-card.js`. An item's id, which trench ends link to, is
`models.idOf( entry )` (given once, then saved). `window.twin.manholes` has `connectionsOf( entry )`
and `runOf( trench )`, and `window.twin.trenches.profile` opens the card. `npm run test:manhole`
checks the manhole design in Node, `npm run test:trench` the profile, and `npm run test:trench-ui`
the Manhole tool, each type in its pit, joining, moving, Undo, deleting, pasting, the overlap, the
profile through manholes and saving.

Claude's connector (`worker/drive/mcp.js`) has `add_trench` (a path of 2 to 50 points; what goes in
it; depths, or levels, or a level and a grade; bedding, clearance, width, sides, soil and least
cover; `from_manhole` and `to_manhole` to join manholes by their `get_project` index, with the
project's `version`, and `drop_start`, `drop_end`) and `add_manhole` (a type at a point, its label,
depth, a fixed `rim`, sump, room round it and its pit's sides). A shored trench's or pit's reply gives
its shoring on level ground, then *Checks:* (what stops it) and *Warnings:* (what it warns of, such
as vertical shores in soil C or a pit over 6 m), each with its source. `get_project` lists a trench's path
on the site, its length and what it carries, and a manhole's type, label and id; `view_site` draws
a trench as an orange line along its path and a manhole grey. `npm run test:build-mcp` checks them.
