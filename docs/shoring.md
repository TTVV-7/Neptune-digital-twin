# Shoring: trench boxes, slide rail, hydraulic shores, and walls with support levels

An excavation can be shored instead of sloped, as a whole or side by side. Pick the system in its P
panel and it's drawn in the pit to scale, with a count of what goes in, the wall area it holds, a
rough weight, its support levels and the checks that apply, so you can see what the job needs on
site and plan where it's staged. The library's **Shoring** category has the steel pieces to lay
down before they go in.

Pipe trenches and manholes' pits are shored with the same members: see [Pipe trenches](#pipe-trenches)
and [Manhole pits](#manhole-pits).

There are two kinds of system:

- **Trench systems** (trench box, slide rail, hydraulic shores) span between opposite walls, so they
  shore the whole excavation.
- **Walls** (sheet piles, soldier piles with lagging, secant pile walls, contiguous pile walls) stand
  on their own, so each can line any side: sheet piles along the road, a secant wall along the rail,
  the open sides sloped. Deep walls are held by **support levels**: walers with struts across, rakers
  down to kicker blocks, or tiebacks drilled back into the ground.

**This is a planning aid, not an engineered design.** The sizes, counts and weights are typical
figures for laying out a site and talking to suppliers. Real shoring is chosen from the
manufacturer's tabulated data for the soil, depth and loads (surcharge from spoil, cranes and
traffic, water), or designed by a professional engineer, and checked on site by a qualified
person.

## Using it

1. Draw an excavation (library **L** → *Tools* → **Excavation**) or select one, and press **P**.
2. Shore the whole pit with one system, or pick a method for each side: sloped, stepped or one of the
   walls (the excavation's fields are in [earthworks.md](earthworks.md)). Shored sides are cut
   vertical and the pit is redug; set them back to sloped and the slopes come back.
3. For walls, set the **support levels** (suggested from the depth, or none, struts, rakers or
   tiebacks), and if you like the **levels** themselves (metres down, e.g. *2, 5.5*), the
   **embedment**, the raker or anchor angle and the bond length. Empty or 0 means suggested. Where
   tiebacks can't go (a neighbour's basement, a street's services), list those sides under **no
   room for tiebacks**: they strut across or take rakers instead.
4. Move the **dig stage** slider to see the works part way: walls in, dug to the first level, level
   1 in, and so on down to the floor.
5. **Section across** or **Section along** cuts through the pit: the walls down to their toe, the
   levels with their depths and spacing, struts, rakers and kicker blocks, tiebacks with their free
   and bond lengths and no-dig reach, drawn to scale, with the scene cut away to match
   ([excavation-section.md](excavation-section.md)).

The shoring is rebuilt from the pit's params whenever they change (but not for the dig stage, which
only shows and hides what's in), and follows the pit when it's moved or turned. Unlike the pit's
orange outline it shows all the time, library open or closed: it's a real thing on site. It's saved
with the layout. Pits saved before walls and support levels could be chosen look exactly as they
did: their sheet piles keep the one waler 0.7 m down they were drawn with.

Supports that line only two sides (trench boxes and hydraulic shores) run along the longer side
of the rectangle, whichever way it was drawn. Their ends can be left open (vertical) or sloped back
at the pit's slope: then the boxes or shores stand on the floor between the sloped ends, and the
open-ends note goes.

## The options

### Trench box

Two steel side panels held apart by spreader pipes, dropped into a trench and dragged along as the
pipe goes in. For utility trenches, where people work between the panels.

- Drawn: safety-yellow panels 120 mm thick with ribs down the outside, a channel along the top and
  collar posts where the 150 mm (6 in) spreaders pin on: two per end in a box, near the top and
  1.2 m up, which leaves about 1.1 m (44 in) under them for the pipe (boxes are sold with anything
  from about 0.5 to 2 m); one per end in a stacker. Lifting eyes on top.
- Sizes as they're sold: panels 2.4 m (8 ft) tall, and 1.2 m (4 ft) stackers; lengths 2.4, 3.0,
  3.7, 4.9, 6.1 and 7.3 m (8, 10, 12, 16, 20 and 24 ft).
- Along the trench: of the runs that leave less than the shortest box (2.4 m) uncovered, the one
  with the fewest boxes, then the longest run, longest boxes first, centred. A box may be up to 5 cm
  longer than the trench. For example 6 m takes one 16 ft box, 13.4 m a 24 and a 20, 20 m two 24s
  and a 16, 25.5 m three 24s and a 10.
- Up: 2.4 m boxes, with a 1.2 m stacker on top where that's enough, until the top stands at least
  0.3 m out of the ground (WorkSafeBC 20.81(5), see below). 1.5 m deep takes one box, 2.4 and 3 m
  a box and a stacker, 5 m two boxes and a stacker. A pit no deeper than 1.2 m, which needs no
  support, gets a 1.2 m box.
- The panels stand against the long sides. Over about 4.5 m between the panels the spreaders don't
  reach: it's still drawn, with a warning to use slide rail or sheet piles.
- The ends are open, as on real boxes: the notes say to slope them or fit end plates, and how much
  of each end the boxes don't reach.
- On most jobs one or two boxes are dragged along as the pipe goes in, rather than lining the whole
  trench: with more than two, the notes say so. The count and weight are for lining all of it.

Readout, e.g. a 3 x 20 m trench 3 m deep: *3 boxes: 2 × 2.4 × 7.3 m (8 × 24 ft) + 1 × 2.4 × 4.9 m
(8 × 16 ft), with stackers 2 × 1.2 × 7.3 m (4 × 24 ft) + 1 × 1.2 × 4.9 m (4 × 16 ft); 2.8 m
between panels, top 0.7 m above the rim*, 117 m² of shored wall, about 17 t of steel. Sizes are
height by length, as boxes are sold.

### Slide rail

Steel posts set at the corners and along the sides, with panels sliding down between them as the
pit is dug. For manholes, pump stations and pits where a box won't do, with all four sides held.

- Drawn: yellow posts at the corners and every 4 m or less, grey panels between them on all four
  sides, stacked like trench boxes (2.4 m, with 1.2 m on top) to at least 0.3 m out of the ground.
  The posts stand at least 0.6 m out of the ground.
- In a trench up to 6 m wide, a strut across between each pair of facing posts.
- Most systems go to about 7.5 m deep; deeper gets a warning.

### Hydraulic shores

Pairs of aluminium rails pressed against the trench walls by hydraulic cylinders across the trench.
Light and quick to set from the top, for trenches in reasonably firm ground.

- Drawn: a shore every 2.4 m (8 ft) or less along the trench, starting 0.6 m in from the ends, its
  rails from 0.3 m off the floor to 0.3 m out of the ground; the top cylinder 0.45 m below the rim
  and the rest spread down to 0.75 m above the floor, no more than 1.2 m apart (one row up to
  1.65 m deep, 2 rows at 2.4 m, 3 at 3 m). The trench walls between the rails are bare earth.
- Cylinders reach about 4 m: wider gets a warning. Tabulated data generally stops at 6 m (20 ft)
  deep: deeper gets a warning too.
- The ends are open, and in loose or wet ground the rails need plywood sheeting behind them: the
  notes say so.

### Sheet piles

Interlocking steel sheets driven round the pit before it's dug, holding back soil and much of the
water. For deep pits, soft ground and anywhere near the water, as on the berths here.

- Drawn: Z-profile sheets about 0.6 m wide and 0.38 m deep, centred on the side's line, standing
  1 m out of the ground, down to their embedment below the floor.
- With support levels (below): a steel waler along the inside at each level: a W360 on its side
  where the supports are 4.5 m apart or closer (tiebacks), a W610 where they're further (struts and
  rakers, 6 m apart).
- Pits saved before support levels could be chosen (and *one waler 0.7 m down, as first drawn*):
  sheets all round with a waler 0.7 m down; deeper than 4 m, struts across the short way (up to 12 m
  across) every 4.5 m or less, and braces across the corners of pits 6 m and wider. Wider than 12 m
  it says to use rakers or tie-backs. The sheets are 1 m out of the ground, the depth, and a toe of
  about the depth again for a cantilever (4 m deep or less) or 0.6 of it when braced, at least 1.5 m,
  rounded up to 0.5 m.

Readout, e.g. a 12 x 12 m pit 5 m deep saved before: *80 sheets, 48 m of wall, 9.0 m long each
(Z-profile, 0.6 m wide); waler round the inside, 2 struts across, 4 corner braces*, 240 m², about
55 t of steel. A 12 x 20 m floor 8 m deep, sheets on sides 1 and 3 and the others sloped for soil C:
*120 sheets (Z-profile, 0.6 m wide) on sides 1 and 3, 13.0 m long each; walers at 2 levels with 44
tiebacks*, 384 m² (the two walls are 20 m apart: too wide to strut, so they're tied back).

### Soldier piles + lagging

Steel H-piles driven or drilled in round the pit, with timber boards (lagging) slotted in behind
their flanges as it's dug. Cheaper than sheet piles where water isn't a problem; not watertight.

- Drawn: HP310 piles about 2.4 m apart along the side's line (1.5 to 3 m is usual, FHWA GEC 4),
  standing 0.5 m out of the ground, with 75 x 300 mm lagging boards from the floor to 0.3 m out of
  the ground. The lagging in the readout includes that 0.3 m, and only the face that's dug: where
  the wall runs on into a slope's or benches' wing, the soil stands in front of the piles below the
  slope, so no boards go there. It goes in from the top down, 1.2 to 1.5 m at a time, as the face
  is dug: the dig stages show it so.
- Pits saved before: piles all round, a toe of 0.75 of the depth (at least 1.5 m), and deeper than
  4 m a note that they need walers with struts, rakers or tie-backs.
- Pervious: below the groundwater the checks say to dewater, grout, or use sheet or secant piles.

### Secant pile wall

Bored concrete piles that overlap: unreinforced primaries drilled first, then reinforced secondaries
cut into them. Close to watertight, stiff, and quiet to build: for deep pits by the water and next
to structures that can't take the vibration of driving.

- Drawn: 0.88 m piles at 0.73 m centres (150 mm overlap) just outside the side's line, their faces on
  it, the primaries a shade lighter; a capping beam over them standing 0.3 m out of the ground.
- Piles drift up to 1 in 200 each as they're drilled (Lindquist): when the overlap would be gone at
  the toe, the checks say to check the drilling tolerance or use bigger piles.

Readout, e.g. a 24 x 40 m floor 10 m deep with tiebacks: *182 secant piles (0.88 m, 150 mm overlap)
on all four sides, 15.5 m long each, under a capping beam; walers at 2 levels with 108 tiebacks*.

### Contiguous pile wall

Bored piles side by side with gaps of about 100 mm between them (50 to 150 mm is usual): cheaper
than secant piles, but not watertight, so for dry or cohesive ground.

- Drawn: 0.6 m piles at 0.7 m centres just outside the side's line, under a capping beam.
- Below the groundwater the checks say to dewater, grout the gaps, or use secant or sheet piles.

## Walls on some sides

With a method for each side, each wall lines only its own side; trench systems can't (they span
between opposite walls), so they're for the whole pit.

- **Beside a slope or benches** a wall runs the full length of its top edge: past the floor's
  corners and on into the slope's wing, until the slope's face meets it (the notes say how far).
  Otherwise the slope would undercut the ground behind the wall's end.
- **Where two walls meet** they close the corner: two of the same share a corner pile; of two
  different ones, the one standing less far out (sheets, soldier piles) runs on to the other's
  back, and the other stops at its face.
- The pile counts in the summary are what's drawn, corner piles counted once; the section card's
  quantities use the same counts.

## Shaped pits

A pit drawn by its points can be shored all round with one system, or edge by edge (see *Shoring a
shaped pit* in [earthworks.md](earthworks.md) for the P panel). Each edge is a side, built and
drawn as a rectangle's is; what changes is what happens at the corners, and where a system can't
follow the shape the checks say so plainly and nothing is drawn as if it could. The rules for that
are tool defaults, from suppliers' details and common practice, not a design:

| Where | Rule (tool default) | Based on |
| --- | --- | --- |
| Sheet pile corner | a standard 90° corner pile within ±5° of a right-angle turn (inside or outside), else fabricated to the angle; under 5° of turn, none | suppliers' corner and junction sections; interlocks swing about 5° |
| Soldier pile corner | one pile, shared by both walls' lagging | |
| Secant or contiguous corner | drilled round, any angle, one capping beam | |
| Slide rail corner | standard post 85° to 95°; adjustable 95° to 175°; a line post for a kink of 5° or less; sharper than 85°, or an inside corner, no post and flagged | common catalogues |
| Slide rail edge | at least about 2 m (the shortest panel), else no panels, flagged | common catalogues |
| Trench boxes | between edges facing within 10°, no more than 4.5 m between panels (spreaders), at least 2.4 m (8 ft) of overlap; an edge with none facing it is left unshored and flagged; corners, ends and bare stretches flagged | box-run.js; WorkSafeBC 20.81(2) |
| Sharpest corner | 45° inside: no corner pile, corner post or waler mitre sharper; flagged | |
| Shortest wall | two sheets (1.2 m) or a soldier pile bay (0.6 m): flagged | |
| Struts | between walls facing within 10°, overlapping 2 m or more, no more than 12 m apart between the walers when suggested (20 m when struts are asked for); a pair crossing struts already placed is left out | the owner (12 m); NAVFAC DM 7.02 Table 5 (20 m) |
| Tiebacks | suggested on every wall when no edges face each other within 12 m, and on the walls the struts leave; no corner braces | the owner |
| Corner braces | across corners under 150°, in pits at least 6 m across, legs a quarter of the shorter edge, 3.5 m at most | as a rectangle's |
| Rakers | on walls with no strut, clear of the corner braces and of the next wall's kicker blocks at the corner; where there's no room, or kicker blocks meet or land on a king post, flagged | |
| An inside corner | tied back (suggested): each wall's tiebacks as a straight wall's, less those that would come within 1.5 m of one off the other wall behind the corner, on plan; the corner is noted ("stagger their levels or splay them, the engineer's call"). Struts or rakers asked for round an inside corner: no members drawn, flagged for an engineer's bracing design | walers and struts round an inside corner push it off the wall; tiebacks hold each wall on its own |

- **Walers** follow each wall, mitred at a corner with another wall (each flange cut to its own
  line, so they meet on the corner's bisector) and cut square where a slope comes down beside them;
  their length is the long point's, along the wall's face, as a mitred waler is ordered.
- **Quantities** cover the whole outline, edge by edge, a pile two walls share counted once and
  corner piles on their own. An edge's sheets are its length over 0.6 m less half a sheet at each
  end with a corner pile, since the corner pile stands in for that much of the sheet there (a 20 m
  edge between two corner piles is 32 sheets and the two corner piles, not 33). A square drawn by
  its points has the rectangle's pile lengths, struts, corner braces and waler metres, and its
  sheets within one an edge (the rectangle's are counted without corner piles).
- **The ground** is straightened behind each shored edge as for a rectangle (below), from a texture
  of the shaped pits' points: up to 16 shaped pits and 256 points at once.
- **Dig stages** go as a rectangle's, except that with rakers a shaped pit is dug flat to each
  stage's depth: no berm is drawn in front of them.

## Pipe trenches

A pipe trench ([earthworks.md](earthworks.md#width-and-sides)) can be shored instead of sloped or
stepped: chosen in its P panel's *Sides & support*, or with `add_trench`'s `sides`. The members are
the excavations' own, at the same sizes; what's new is how they're laid along a path that bends and
whose depth changes, and how much room they leave the pipe. It's a layout from typical sizes and
tables, not a design: real boxes, shores and slide rail are used to their maker's tabulated data,
and sheet piles are designed by a professional engineer, which the notes say.

Every system is laid leg by leg. A straight run of boxes or bays stops short of a bend by its
setback, ( W / 2 ) × tan( θ / 2 ) for a trench W wide turning θ, so its inside corners just meet
(an L 1.05 m wide stops 0.525 m short each side); that leaves twice the setback of the outside wall
between them. A kink of 5° or less needs none. Each system is checked against the room the pipe
needs under its lowest spreader, cylinder or strut: its bedding, its outside height and **0.15 m**
over it, to lower it in and drag a box over it (tool default). And every end not joined to a
manhole is open (boxes, shores: flagged deeper than 1.2 m, [P20] 20.81(2)) or closed (slide rail,
sheet piles).

### Trench box

As before, with three changes. The boxes along each leg stop at the bend's setback, so boxes round
a bend no longer clash on its inside, and the bare outside of a bend deeper than 1.2 m and more than
0.3 m open is flagged (*a short box across the corner, end plates, or slope the corner back*,
[P20] 20.81(2)). **Each box** is stacked for the highest ground over it less the floor at its
middle, so the stack steps down where the ground rises (a note lists where). And the **lower
spreaders** go up from their 1.2 m (about 1.1 m clear under them) to clear a big pipe, up to a
high-clearance box's **2 m** (boxes are sold with 0.5 to 2 m under the spreaders, makers' data): a
36 in RCP needs 1.42 m and gets them at 1.50 m, noted; a pipe that needs more is a stop (*slide
rail, or sheet piles with the struts above it*). Pipe lengths longer than the room between a box's
spreader pairs (a 12 ft box has 2.46 m) are noted: 4.27 m (14 ft) PVC, 6.1 m (20 ft) HDPE and
2.44 m (8 ft) RCP, tool default.

### Aluminium hydraulic shores

Vertical shores, as an excavation's: two rails 60 × 90 mm against the walls from 0.3 m off the
floor to 0.3 m out of the ground, and a cylinder across at each row (the top 0.45 m under the rim,
the rest at most 1.2 m apart, the lowest 0.75 m off the floor). Along a leg they stand at the
spacing OSHA's tables give for the soil and depth, the first and last 0.6 m in:

| Soil | Depth | Apart at most |
| --- | --- | --- |
| A | to 15 ft (4.57 m) | 8 ft (2.44 m) |
| A | to 20 ft (6.1 m) | 7 ft (2.13 m) |
| B | to 10 ft (3.05 m) | 8 ft (2.44 m) |
| B | to 15 ft | 6.5 ft (1.98 m) |
| B | to 20 ft | 5.5 ft (1.68 m) |

[OSHA-D] Tables D-1.1 and D-1.2, for comparison: WorkSafeBC gives no figures. Its cylinders: 2 in
up to 8 ft (2.44 m) between the rails, 2 in with oversleeves to 12 ft (3.66 m), 3 in to 15 ft
(4.57 m); wider is a stop, as is deeper than 20 ft. In soil C or wet ground the tables have no
vertical shores (Tables D-1.3 and D-1.4 use hydraulic waler systems with sheeting): warned, and
drawn 2.44 m apart. A 30 m trench in soil B, its floor 3 m down, with plywood: *13 shores 2.40 m
apart, 39 × 2 in cylinders on 26 rails (3.0 m), 61 plywood sheets; about 860 kg of aluminium and
1.2 t of sheeting*.

- **Sheeting** behind the rails, both walls, floor to rim: plywood 1 1/8 in (28.6 mm) softwood or
  FinForm 3/4 in (19 mm) 14-ply birch, [OSHA-D]'s materials, counted in 4 × 8 ft sheets; it adds its
  thickness to the trench's width. In soil B without it, a note: the faces between the shores can
  ravel.
- **The pipe:** the lowest row is raised for it, up to **1.2 m** off the floor (no more than a row's
  spacing, tool default after [OSHA-D]'s 4 ft): an 18 in PVC gets it at 0.82 m, noted; a 36 in RCP
  needs 1.42 m and is a stop (*a trench box or slide rail*).
- **Bends:** the walls round a bend between the last shores aren't shored: warned deeper than
  1.2 m.

### Slide rail

Posts (0.3 × 0.25 m) and panels (0.12 m, with a lip) as an excavation's, in bays along each leg of
at most **4 m** and at least **2 m** (the shortest panel; a leg too short is flagged), facing pairs
of posts across the trench. Each bay's panels are stacked 2.4 m with 1.2 m on top for the highest
ground over it less its lowest floor, so the stacks step down along the run (noted); each post is as
tall as the deeper bay beside it, 0.2 m over its panels and at least 0.6 m out of the ground.
**Roller struts** run between the facing posts 0.9 m under the rim, and deeper than 4 m a second
set just over the pipe (its need plus the strut's 0.11 m radius); a trench too shallow for that is
a stop. Up to 4 m deep, where the one strut 0.9 m down doesn't clear a big pipe, its carriage is set
higher on the posts, up to **0.45 m** under the rim (tool default, noted); only if that still doesn't
clear it is it a stop. A bay closed at both ends (a single short bay) has no struts: nothing crosses
it, and the readout's *clear under the lowest strut* says *nothing across: clear to the top*. Wider than 6 m between the posts, the struts don't span it (stop), and deeper than about
7.5 m is past most systems (warned), makers' data. A trench's own ends are closed: a corner post
each side and an end panel stack across. 20 m, 3 m deep: *5 bays: 8 line posts, 4 corner posts,
10 panels 2.4 m + 10 × 1.2 m, 2 end panel stacks, 4 roller struts*.

At a bend, as a shaped pit's corners (tool default, common catalogues): a line post for a kink of
5° or less; a **standard corner post** on the outside of a turn within 5° of a right angle, an
**adjustable** one from 5° to 85° of turn, with filler panels from each leg's last post to it; on
the inside the two legs' panels stop against each other. Sharper is flagged and no post is drawn.
The outside of the bend is dug square to the corner post.

### Sheet piles, walers and struts

Z-sheets 0.6 m wide, centred on both cut edges as a pit's are, the outside of each bend dug square;
the trench's own ends closed with sheets across. Bends turn on **corner piles**: standard within 5°
of a right angle, fabricated otherwise, none under 5° of turn; sharper than 45° inside is flagged.
**Levels** as a pit's suggested ones for the deepest point (the first a quarter of the depth down,
1.5 m at most, the rest at most 3 m apart), at least one, and spread again so the last leaves the
pipe its room plus the waler's 0.36 m under it; more than 3 m of wall under the last level is the
engineer's call. At each level, **W360 walers** both walls (and across a closed end), mitred at the
bends with a strut on the bisector, and **324 mm pipe struts** across, at most 4.5 m apart, the
first and last 1 m in. A level's walers and struts go in only along the stretches deep enough for
them over the pipe: on a run that gets shallower, the lower level stops where the floor comes up to
it, rather than running on buried in the ground.

Where **no level clears the pipe** (a shallow trench with a big pipe) and the wall is no more than
**5.5 m** high, the sheets stand as a **cantilever**: no walers or struts, toed in 1.5 times the
depth (at least 1.5 m), as the excavation's cantilevers are; noted up to 4 m, warned past it (*usually
braced past about 4 m*, USACE EM 1110-2-2504 2-4a), a stop past 5.5 m. The same goes for a stretch of a
longer run where no level holds. A trench is otherwise strutted, whatever its depth: across a narrow
trench a strut is short and cheap, and a braced wall needs a third of a cantilever's toe.

The sheets are **sized stretch by stretch** along the run: every 0.6 m, long enough to stand 1 m out
of the highest ground there and go below its floor by its toe (half the depth for a braced stretch,
1.5 times for a cantilevered one, at least 1.5 m), rounded up to 0.5 m; next pieces within 1.5 m of
each other are ordered as one length, the longer. The readout gives the range (*5.5 to 11.5 m long*)
and the quantities the count of each length. The trench is wide enough for the pipe and 0.1 m between
the walers. Interlocks are noted to leak, and a professional engineer designs it ([P20] 20.78). 30 m,
6 m deep, 8 in PVC: *106 sheets 10.0 m long (50 a wall, 3 across each end), 4 corner piles, 2 levels:
124 m of W360 waler, 16 struts*; 30 m falling from 7 m deep to 2 m: *106 sheets 5.5 to 11.5 m long
(50 a wall, 3 across each end), 4 corner piles, 2 levels: 77 m of W360 waler, 10 struts*, the lower
level along the first 11 m only; 1.15 m deep with a 36 in RCP: *108 sheets 4.0 m long (50 a wall, 4
across each end), 4 corner piles, a cantilever: no walers or struts*.

### Where it's drawn

The ground's walls go straight up behind a shored trench's shoring and its floor runs flat between
them, leg by leg, as behind a shored pit's (`setLegs` below): the 0.5 m grid would otherwise draw a
trench under 1 m wide as a V, burying the rails and panels at their foot. Round the inside of a
bend and past the trench's ends the ground is left as dug. Sheet piles' pockets are filled with
earth at the ground's level, as a pit's.

### Rules

| Where | Rule | Source |
| --- | --- | --- |
| Room over the pipe | 0.15 m over its bedding and outside height | tool default |
| Box spreaders | 1.2 m up, raised to clear the pipe, at most 2.0 m | makers' data |
| Box run at a bend | set back ( W / 2 ) tan( θ / 2 ), none at 5° or less | tool default |
| Shore spacing | by soil and depth, table above; soil C or wet not tabulated | [OSHA-D] D-1.1, D-1.2 |
| Shore width | 2 in to 8 ft, 2 in sleeved to 12 ft, 3 in to 15 ft, wider a stop | [OSHA-D] |
| Shore depth | 20 ft (6.1 m), deeper a stop | [OSHA-D] |
| Lowest cylinder | raised for the pipe up to 1.2 m | tool default after [OSHA-D] |
| Sheeting | plywood 28.6 mm or FinForm 19 mm, 4 × 8 ft sheets | [OSHA-D] |
| Slide rail bays | 2 to 4 m | tool default (common catalogues) |
| Roller struts | 0.9 m under the rim, set up to 0.45 m under it to clear a big pipe; deeper than 4 m, a second over the pipe; 6 m span | tool default (as shoring.js) |
| Slide rail depth | about 7.5 m | makers' data |
| Slide rail at a bend | line post ≤ 5°, adjustable 5° to 85°, standard 85° to 95°, sharper flagged | tool default (common catalogues) |
| Sheet pile toe | half the depth braced, 1.5 times it as a cantilever, at least 1.5 m; sized stretch by stretch | as the excavation's |
| Sheet pile levels | the excavation's suggested levels, the last clear of the pipe; walers and struts only where they clear it; none (a cantilever, to 5.5 m) where no level does | as the excavation's; USACE EM 1110-2-2504 2-4a |
| Struts in a trench | 324 mm pipe, at most 4.5 m apart, 1 m in from the ends | as the excavation's; tool default |
| Corner piles | standard within 5° of 90°, fabricated otherwise, sharper than 45° inside flagged | tool default (suppliers' details) |
| Width between walers | the pipe plus 0.1 m | tool default |
| Pipe laying lengths | PVC 14 ft, HDPE 20 ft, RCP 8 ft | tool default |
| Weights | rails 5 kg/m, cylinders 12 kg, plywood 20 kg and FinForm 15 kg a sheet | tool default |

## Manhole pits

A manhole's, catch basin's, vault's or handhole's pit ([earthworks.md](earthworks.md#rim-invert-and-pit))
can be shored instead of sloped or stepped: chosen in its P panel's *Pit* (*sides*), or with
`add_manhole`'s `sides`. The pit is then dug straight down to the room the structure needs inside
the shoring (its outside and the clearance each side, a round one's the square round it) plus the
shoring's wall each side; the boxes or panels are stacked from the pit's floor (the bedding under
the base, under the sump, under the invert: the rim and invert set it) to stand 0.3 m out of the
ground at the pit's highest corner, or of the rim where that's higher ([P20] 20.81(5)). Members are
the trench's and the excavation's, at the same sizes. As for trenches, it's a layout from typical
sizes, not a design, and the notes say so.

### Manhole box

A four-sided steel shield: four **120 mm panels**, each the box's inside size and one panel more,
laid pinwheel fashion so each corner is one panel's end against the next one's face, pinned
through the stack at the corners (**0.15 m** pins), **2.4 m** boxes with a **1.2 m** stacker on top as
the depth needs. No spreaders across: the structure goes in from above. Boxes come **6 to 16 ft**
inside a side in **2 ft** steps (tool default, common rental fleets: check the supplier), so the room
is rounded up to the next size; bigger is flagged (*slide rail or sheet piles*). Where a trench
comes in, the bottom panel on that side has a **pipe cut-out** from its foot up over the pipe: the
pipe's outside width and 0.3 m wide, to 0.15 m over its crown, framed with a steel collar; over
**1.5 × 1.2 m** is flagged (tool default, makers' cut-out panels). A 1200 mm manhole, 2.4 m to its
invert, 0.6 m round it: *10 × 10 ft inside, 8 + 4 ft high: 8 panels (4 × 2.4 m, 4 × 1.2 m), 4 corner
pins; about 5.3 t of steel*, in a 3.29 m square pit.

### Slide rail

Four-sided, as the trench's: posts **0.3 × 0.25 m**, panels **0.12 m** in their guides, stacked 2.4 m
with 1.2 m on top. **Corner posts** (0.3 m square) where every side is one bay, **4 m or less**
between the posts; otherwise **linear posts** along the two long sides, at most 4 m apart, with end
panels across the short sides between the end posts and **roller struts** across between facing
posts (0.9 m under the top, and a second set 1.5 m off the floor deeper than 4 m). *slide rail
posts* can force either; corner posts with a side over 4 m are flagged. The structure goes down
between the struts: where it's longer than the widest gap between them (a vault, say) that's
flagged (*a longer bay over it, a strut-free frame, or sheet piles*). Where a trench comes in, the
wall has an **opening** the trench's cut wide, a line post either side, the panels stopping in them,
and a **toe panel** under it from the trench's floor down to the pit's (noted over 1.2 m); bays
shorter than the 2 m stock panel beside it are noted. A post that would stand within 0.3 m of the
side's corner or end post is left out and the opening run out to that post (no stub of panel with
nothing at its end; the gap beside the trench's shoring is timbered). The opening's posts are held:
on a long side of a linear pit by **roller struts** to line posts set opposite them; on a corner-post
pit's side, or a linear pit's end, by a **header waler** (W360) along that side from corner post to
corner post over the pipe, at the strut rows clear of its crown, which carries them, and the wall's
thrust past the gap, to the corners while leaving the middle clear for the structure (warned if it
can't clear the crown). Each opening is noted, to the maker's opening detail ([P20] 20.81(1)(f)); a
line post left with no strut across is warned. A 1200 mm manhole: *corner posts, 8 + 4 ft
high: 4 corner posts, 4 panels 2.4 m + 4 × 1.2 m; about 8.1 t of steel*; a vault: *linear posts and
end panels, 8 + 4 ft high: 4 end posts, 2 line posts, 6 panels 2.4 m + 6 × 1.2 m, 3 roller struts*,
flagged for the struts in the vault's way.

### Sheet piles and waler frame

Z-sheets round the pit's outline on four standard **corner piles**, standing 1 m out of the ground,
toed in half the depth (at least 1.5 m) as a braced pit's. A **waler frame** at each level (the
excavation's suggested levels, at least one): four **W360 walers** against the sheets, mitred and
joined at the corners, so the frame holds without struts across the pit, where the structure goes
in. Pits **6 m** and more across get **corner braces** (324 mm pipe, legs a quarter of the shorter side,
at most 3.5 m) at each frame, as the excavation's. Where a trench comes in, the sheets are burned
out for the pipe (its width and 0.3 m, up to 0.15 m over its crown); a sheet-piled trench meets the
pit's wall on **T-junction piles** (fabricated, noted). A waler frame across a cut-out is flagged: a
header over the opening, the engineer's detail. A professional engineer designs it ([P20] 20.78).
A 1200 mm manhole: *28 sheets 5.5 m long, 4 corner piles, 1 waler frame (14 m of W360); about 13 t
of steel*.

### Hydraulic manhole brace

For small pits: a square frame of **aluminium walers** (0.1 m deep) at each cylinder row (the trench's
rows: the top 0.45 m under the top, at most 1.2 m apart, the lowest 0.75 m off the floor), pressed
out against the sheeting by a **cylinder across each corner**, which leaves the middle open for the
structure to go down; four corner rails carry the frames. **Plywood** sheeting (28.6 mm) on all four
walls by default, or FinForm or none (*sheeting behind the walers*; none is warned: four walls of bare
soil). Only to **12 ft (3.66 m)** inside a side and **20 ft (6.1 m)** deep, past either a stop; soil C or
wet is warned, as hydraulic shores are; a waler cut for a trench coming in is outside makers' tables
and warned (tool default after makers' manhole braces and [OSHA-D]: check the maker's tabulated
data). A 1200 mm manhole in soil A: *3 frames of aluminium walers (34.5 m), 12 corner cylinders, 4
rails, 12 plywood sheets; about 470 kg of aluminium and 240 kg of sheeting*.

### Where a trench meets it

A trench joined to the manhole stops its shoring at the pit's shoring's outside face, along the
trench's line (the pit's outline: `pitReach`); for a sloped or stepped pit, where its side comes up
to the trench's floor: its floor's edge, and the slope's run over the height of the trench's floor
above the pit's (the base, bedding and any sump), or the benches' width for each riser under it. Boxes and bays are laid from that face outward, so the odd length is left at
the trench's other end, and the manhole's plan puts its cut-out or opening where the trench's
centreline crosses its wall. Both are worked out from the same face, so they meet.

| Trench | Into | What happens |
| --- | --- | --- |
| trench box, slide rail | manhole box | Butted against the box's panel; the panel has a pipe cut-out |
| any | slide rail pit | An opening between two posts the trench's cut wide (run out to the corner post where one would stand within 0.3 m of it), held by struts to posts opposite or a header waler over the pipe; the trench's shoring runs to it; a toe panel under it down to the pit's floor |
| sheet piles | sheet pile pit | T-junction piles where the trench's walls meet the pit's; the pit's sheets burned out for the pipe |
| any other | sheet pile pit | The pit's sheets cut out for the pipe |
| hydraulic shores | any | Open against the pit's face, the last shore 0.6 m from it (a note; further is warned) |
| any | hydraulic brace | The brace's waler on that side cut for the trench: warned, outside makers' tables |
| any | sloped or stepped pit | The trench's shoring stops where the pit's slope (or its benches) comes up to the trench's floor, so its last box or bay stands on the trench's floor, not out over the slope; a gap is said as to *the foot of MH1's pit (sloped)* |

A gap between the trench's last box or bay and the manhole's face is a note up to 0.3 m, and deeper
than 1.2 m more is a warning (*a short box, end plates, or sheet it*, [P20] 20.81(2)). A trench
meeting a side more than 30° off square gets an opening wider by 1 / cos of the angle, noted. The
overlap of the two cuts is still counted once (the terrain counts each node for the design placed
first), and the shoring of each is counted with its own: where the trench's box butts up to the
manhole's, neither counts the other's panels. Where the trench's last box leaves room at a joined
end, that's said once, as the junction's gap, not again as the boxes' open end.

A shored pit **deeper than 6 m** is warned, as a trench is: to a professional engineer's written
design ([P20] 20.78), and a manhole box also only as deep as its maker tabulates it for
([P20] 20.81(1)(f)).

### Rules for pits

| Where | Rule | Source |
| --- | --- | --- |
| Pit size | the structure's outside + 2 × clearance + 2 × the wall | tool default |
| Wall | box 0.12, slide rail 0.25, sheet piles 0.19 + 0.36 (the waler), brace 0.1 + the sheeting | makers' data; as the excavation's |
| Stack | from the pit's floor to the rim or the highest ground + 0.3 m | [P20] 20.81(5) |
| Manhole box sizes | 6 to 16 ft inside, 2 ft steps | tool default (common rental fleets) |
| Pipe cut-out | OD + 0.3 m wide, to 0.15 m over the crown; over 1.5 × 1.2 m flagged | tool default (makers' cut-out panels) |
| Slide rail posts | corner where each side is 4 m or less, else linear with end panels | makers' data; tool default for the choice |
| Roller struts in a pit | 0.9 m under the top; deeper than 4 m, a second 1.5 m off the floor | tool default |
| An opening's posts | struts to posts opposite (a linear pit's long side), else a W360 header waler along the side over the pipe; a post within 0.3 m of a corner post left out | tool default; the maker's opening detail, [P20] 20.81(1)(f) |
| Over 6 m deep | warned: an engineer's design, a box within its maker's tabulated depth | [P20] 20.78, 20.81(1)(f) |
| Toe panel | the trench's floor down to the pit's; noted over 1.2 m | tool default |
| Waler frame | suggested levels, at least one; corner braces 6 m and over across | as the excavation's |
| Brace | 12 ft a side, 20 ft deep; cylinders across the corners | tool default after makers' braces and [OSHA-D] |
| Junction gap | a note to 0.3 m (shores 0.6 m), more and deeper than 1.2 m a warning | [P20] 20.81(2); tool default |
| Skew | over 30° off square noted, the opening wider by 1 / cos | tool default |

## Support levels

Walls deeper than about 4 m are held up at levels down the wall. **Suggested** support is what a
shoring contractor would price first, not a thicket:

| Pit | Suggested |
| --- | --- |
| Up to 4 m deep | none: a cantilever |
| Deeper, with a pair of opposite walls no more than **12 m** apart between their walers | walers and struts across that pair, at fewer levels, 6 m apart, on W610 walers; corner braces; no king posts (they come only past 15 m) |
| Deeper and wider than that | **tiebacks** on every wall: nothing inside the pit, no struts, king posts or corner braces |
| A wall with no wall opposite | tiebacks (rakers if struts are asked for) |
| A side listed under *no room for tiebacks* | struts across if it's one of a pair 12 m apart or less (and its partner's strutted too), else rakers; where rakers don't fit, an engineer's design, as now |

The owner's pit, 20 x 30 m on plan, 8.5 m deep, sheet piles all round: **tiebacks at 2 and 5.25 m
on all four walls, about 2.4 m apart, nothing inside the pit**; the top row's bond is about 5.3 m
down (GEC 4 asks for 4.5 m) and the tendons reach about 13 m behind each wall.

Two choices made here that are easy to change if practice on your jobs differs:

1. **Narrow and deep pits still get struts.** A 10 m wide, 9 m deep pit gets two levels of struts
   across, not tiebacks: no anchors under the neighbours, and cheap. `STRUT_PIT_SPAN` (12 m) in
   `excavation-design.js` is the one number to change for tiebacks there too.
2. **The new spacing applies to explicit choices too** (where the levels and spacing aren't typed):
   choosing *walers + struts* by hand gives the same two rows, not the old 3 m ones.

Any can be chosen in the P panel's *support levels*.

| Support levels | Drawn | Notes |
| --- | --- | --- |
| None (cantilever) | the walls only | flagged past 4 m, stopped past 5.5 m (USACE, Caltrans) |
| Walers and struts | walers along every wall at each level; pipe struts square across between the pair of walls, at most 6 m apart (W610 walers); braces across the corners of pits 6 m and wider; king posts under struts longer than 15 m | struts past about 20 m flagged: rakers or tiebacks (NAVFAC DM 7.02). A wall with no wall opposite takes rakers. Walls too close for two walers and 0.3 m between them get no walers: the struts bear on their faces, with a warning that a trench system may suit better |
| Rakers to kicker blocks | inclined struts from each waler down at the raker angle (45° by default) to a concrete kicker block (1.2 x 1 x 0.6 m) half cast into the floor, 6 m apart (W610 walers) | flagged when rakers and kickers take more than half the floor; the berm left for them flagged when steeper than the soil's slope |
| Tiebacks | anchor heads on the walers (W360, 2.4 m apart); the strand out through the wall and down at the anchor angle (20° by default), its unbonded length past the active wedge (which rises from the foot of the wall's face, the waler's depth behind the heads) and max( 1.5 m, 0.2 H ) more, at least 4.5 m, then the grouted bond length (9 m by default) | the no-dig zone behind the wall is in the readout; flagged when the bond's centre is under less than 4.5 m of soil (FHWA GEC 4: the suggested levels never are, below); the tied-back sides have the reach note below; in soil C, or bonded below the groundwater, a note that the bond has to be in competent ground and every anchor proof- and creep-tested (FHWA GEC 4 ch. 4, PTI DC35.1) |
| One waler 0.7 m down | as pits saved before had it | |

- **Levels**: suggested with the first a quarter of the depth down, **2 m** at most, then the rest
  of the depth split evenly into as few gaps as keep each, and the last level to the floor, at most
  **4.5 m** (tool default: the owner's practice, who found three rows in an 8 to 9 m pit "vast
  overkill"). With tiebacks, the first goes lower where a quarter of the depth would leave the top
  row's bond zone under less than 4.5 m of soil (FHWA GEC 4 5.3.7), so the suggestion never fails
  its own check: a 4.5 m pit's single row 1.45 m down at 20°, not 1.15 m. Left blank, the levels box shows the suggested ones greyed. Typed levels are flagged
  if they don't keep to those limits, and come back the same each time they're read (to 5 cm, at
  least 0.3 m apart). By a railway, CN's shoring criteria still ask for the first within 1.5 m and
  no more than 3 m between levels or above the floor (items 11 to 13): the notes say so, and typed
  levels set them. Trenches and manholes keep 1.5 m and 3 m.

| Depth (m) | Before | Suggested now |
| --- | --- | --- |
| 4.5 | 1.15, 2.8 | 1.15 (1.45 with tiebacks) |
| 6 | 1.5, 3.75 | 1.5 |
| 7 | 1.5, 4.25 | 1.75, 4.4 |
| 8 | 1.5, 3.65, 5.85 | 2, 5 |
| 8.5 | 1.5, 3.85, 6.15 | 2, 5.25 |
| 9 | 1.5, 4.0, 6.5 | 2, 5.5 |
| 10 | 1.5, 4.35, 7.15 | 2, 6 |
| 12 | 1.5, 4.15, 6.75, 9.4 | 2, 5.35, 8.65 |
| 15 | 1.5, 4.2, 6.9, 9.6, 12.3 | 2, 6.35, 10.65 |

- **How many supports**: *number of levels* (0 for the suggested ones; otherwise the first level as
  above and the rest of the depth split evenly into that many, at least 0.5 m apart; levels typed in
  the box win) and *support spacing* along each wall (0 for **6 m** between struts and between
  rakers, 2.4 m between tiebacks; otherwise 1.2 to 20 m, for all three). The walers are sized by
  that spacing: a **W360** for supports 4.5 m apart or closer, a **W610** past that (tool default: a
  waler is sized by the span it carries between supports); the section's *Walers* row says which.
  Fewer levels bring the notes on gaps over 4.5 m and the last level's height over the floor; a
  spacing over the usual one notes that the walers span that far. Both are saved only when set, so
  pits saved before load the same.
- **No room for tiebacks** (the P panel's *no room for tiebacks (sides)*, shown while some wall is
  or would be tied back): the side numbers (a shaped pit's edge numbers), e.g. *2, 4*, or *all*.
  Those sides strut across if they're one of a pair 12 m apart or less, else take rakers; the
  summary and the support levels say so (*rakers on sides 2 and 4 (no room for tiebacks)*). *all* on
  a wide pit gives rakers all round, as wide pits had before. Saved only when set.
- **How far tiebacks reach**: one note for the tied-back sides whose tiebacks reach as far (to the
  metre; a shaped pit's edges can differ, a note for each distance), e.g. *Sides 1, 2, 3, 4:
  tiebacks reach about 13 m behind the walls. Under a neighbour's property, a street or utilities they need
  the owner's permission first (an encroachment agreement or easement; many cities also want them
  de-tensioned or cut at the end), and every utility located.* (common practice: an anchor easement;
  WorkSafeBC 20.79, underground utility services). No room? List any side under *no room for
  tiebacks*.
- **Tiebacks in soft ground**: in soil C (soft, sandy, filled or loose; the default) or with their
  bond below the groundwater, a note: *their bond zones have to be in competent ground, past any
  fill or soft clay (a geotechnical engineer says where), and every anchor proof-tested and
  creep-tested (PTI). Where there's no competent ground in reach, rakers or struts.* (FHWA GEC 4
  ch. 4; PTI DC35.1). Anchors grouted in soft clay or fill may not develop their load, or creep.
- **Embedment** below the floor: suggested, as a rule of thumb, as 1.5 times the depth for a
  cantilever in loose fill, half the depth when braced or anchored, at least 1.5 m; while it's 0 its
  label says what that comes to, e.g. *embedment (0 = 4 m)*. The walls, and king posts 3 m below
  the floor, are drawn down to it: it shows in a section.
- Pile and sheet lengths are the stick-up, the depth and the embedment, rounded up to 0.5 m.

These are layouts to talk about, from rules of thumb, not a design: every wall and its support is a
professional engineer's design (WorkSafeBC 20.81(1)(d), G20.81), and the notes say so.

## Dig stages

The **dig stage** slider steps through how the pit is dug (excavation-design.js gives the stages):

- walls first, before any digging;
- with struts or tiebacks: dig to 0.6 m below level 1, put level 1 in, dig to 0.6 m below level 2,
  and so on, then the last lift to the floor (FHWA GEC 4 9.5.3: no more than 0.6 m below a level
  before it's in; WorkSafeBC 20.83(1): top down);
- with rakers: dig to below level 1, then the middle to the floor leaving a berm against the walls,
  then the kicker blocks and rakers at level 1, the berm down to below level 2, and so on;
- trench systems: before digging, then dug and shored as it goes (no slider for just the two:
  the Show panel's Before / After shows them).

The slider counts from 1, as the stage readout does, and its label says how many stages there are,
or *finished* at the last.

The shoring shows what's in at the stage: the walls once they're in, the levels installed, soldier
pile lagging down to the depth dug. Nothing is rebuilt: each level is drawn after the one above it,
so a stage just draws less of each mesh.

## P panel readouts

| Readout | Meaning |
| --- | --- |
| shoring | What goes in and how many: boxes and their sizes, sheets and their length, piles and lagging |
| shored wall | Area of excavation wall the support holds, m² |
| weight (approx.) | Rough weight of the steel (aluminium for hydraulic shores), from typical weights: steel box panels 105 kg/m², slide rail panels 120 kg/m² and posts 200 kg/m, Z-sheets 65 kg/m, HP310 piles 79 kg/m |
| shoring (trench, manhole) | A pipe trench's or a manhole pit's shoring in one line: what it's made of, how many and a rough weight, as the examples above |
| its pit (manhole) | The pit's size and depth, and for a shored pit the system: *3.29 × 3.29 m, 2.75 m deep, shored: manhole box 10 × 10 ft inside, 8 + 4 ft* |
| shoring notes | Warnings: open ends, too wide or too deep for the system, needs bracing or an engineer, walls running into slopes, rakers' berm, tiebacks' no-dig zone, WorkSafeBC; for trench systems, that they're used to the maker's tabulated data or certification for the soil and depth, with a copy on site (20.81(1)(f), G20.81) |
| support levels | For walls: what holds them (and whether it's suggested), the levels, the struts and their span, corner braces and king posts, rakers and how much floor they take, tiebacks with their unbonded and bonded lengths and the no-dig zone behind each side, the embedment and the pile lengths |
| checks | The WorkSafeBC and practice checks for the pit, the gravest first, each with its source: groundwater, steeper than the soil allows, benches, pervious walls below water, cantilevers, levels, strut spans, anchor cover, rakers' floor, hydraulic shores in soft or wet ground, ladders in a trench. What the shoring notes already say isn't said again |

The shoring lines are left out for an unsupported pit. The weight for walls adds the walers,
struts, king posts, rakers and tiebacks (W360 walers 100 kg/m, W610 125 kg/m, strut pipe 97 to 200 kg/m by span),
and the concrete of pile walls, capping beams, kicker blocks and bond lengths, in m³.

## WorkSafeBC

In British Columbia, excavations are covered by Part 20 of WorkSafeBC's Occupational Health and
Safety Regulation (sections 20.78 to 20.95). The parts the notes and drawings follow:

- **20.81(1):** before anyone goes into an excavation over 1.2 m (4 ft) deep, its sides are
  sloped, benched or supported. Sloped sides follow Figure 20-1, whose steepest face, in hard and
  solid soil, is 3 horizontal to 4 vertical; softer ground needs flatter. So an unsupported pit
  over 1.2 m deep with sides steeper than that (*0.5 : 1* or *vertical*) gets *Over 1.2 m deep,
  with sides steeper than WorkSafeBC allows even in hard, solid soil (3 : 4): slope, bench or
  shore them before anyone goes in (OHS Regulation 20.81).* *1 : 1* gets no note, but it's only
  right where the ground holds it.
- **20.81(2):** the open end of a trench over 1.2 m deep is sloped, or shored. Trench boxes and
  hydraulic shores line only the long walls, so their notes say so; in a pipe trench, so do the bare
  outside of a bend between boxes or shores, and a gap between a trench's shoring and a manhole's.
- **20.81(5):** shoring extends from at least 0.3 m (1 ft) above the ground. The shoring is drawn
  that way, so that what's at the edge can't roll in: trench box and slide rail stacks get a
  stacker where the panels below would only reach the rim (a 2.4 m deep trench takes an 8 ft box
  and a 4 ft stacker), hydraulic shore rails and soldier pile lagging go 0.3 m up, and sheet piles
  stand 1 m out.
- **20.78:** an excavation over 6 m (20 ft) deep is dug to a qualified registered professional's
  written instructions, and one that uses support structures to a professional engineer's. The
  notes say which. So is one with water coming in (20.78(1)(c)), unless it's dewatered: the checks
  compare the floor with the groundwater depth (2 m down by default at Neptune, said to be assumed
  until it's set from site data). A structure in the adjacent band (20.78(1)(b)) and ground beyond a
  side sloping steeper than 3 : 1 (20.78(1)(d)) are the section's nearby check
  ([excavation-section.md](excavation-section.md)).
- **20.81(1)(d), (f):** walls are a professional engineer's design; trench boxes, slide rail and
  hydraulic shores are used to their maker's tabulated data or certification (G20.81). The notes
  say so.
- **20.86:** spoil over 0.6 m deep on average beside a supported excavation must be allowed for in
  choosing the shoring. The nearby check flags a stockpile in the band behind a wall or trench
  system, and **Spoil pile** puts the spoil beside a sloped or stepped side where there's one. A
  shored pipe trench's notes say so too.

For hydraulic shores, the figures where WorkSafeBC gives none are OSHA's: 29 CFR 1926 Subpart P
Appendix D ([OSHA-D]), its tables of aluminium hydraulic shoring by soil type, for comparison.

Walls aren't picked from a supplier's table: their notes say a professional engineer designs the
walls and their support, and that the lengths, sizes and levels here are rough. Where WorkSafeBC
gives no number, the checks use practice and say whose: FHWA GEC 4 (tiebacks, lagging, over-dig),
NAVFAC DM 7.02 (strut spans, pervious walls, berms), CN's shoring criteria (levels), USACE and
Caltrans (cantilevers), Lindquist (secant piles); the research behind them is summarised in
`src/excavation-design.js`.

These are reminders for planning, not a check against the regulation: read the current
regulation and its guidelines, and have a qualified person look at the actual ground.

## Library pieces

Under **Shoring** in the library, built in code at real size, placed, turned, saved and reloaded
like any other piece:

| Piece | Size | Weight |
| --- | --- | --- |
| Trench box 8 x 16 ft | 4.9 x 1.8 x 2.6 m, assembled, standing, 1.5 m inside | ~2.9 t |
| Trench box 8 x 20 ft | 6.1 x 1.8 x 2.6 m | ~3.5 t |
| Trench box 8 x 24 ft | 7.3 x 1.8 x 2.6 m | ~4.1 t |
| Trench box stacker 4 x 20 ft | 6.1 x 1.8 x 1.4 m | ~1.8 t |
| Trench box panel, lying flat | 8 x 20 ft on timbers | ~1.6 t |
| Sheet piles, bundle of 10 | 12 m Z-sheets nested five high in two rows | ~7.8 t |
| H-piles, bundle of 7 | 12 m HP310, four and three on timbers | ~6.6 t |
| Hydraulic shore | 2.4 m (8 ft) rails, two cylinders, lying flat | ~40 kg |

## How it's drawn

- The ground is a grid of heights 0.5 m apart, so a vertical side is a steep face about 1 m wide
  centred on the outline (see [earthworks.md](earthworks.md)), which keeps the volume right. Left
  like that, soil would stand in front of the shoring at the foot of the walls, up to half the
  depth. So where a wall is shored, the ground is drawn differently (`src/shoring-ground.js`): the
  face is moved onto the back of the shoring, the floor running flat up to it and the ground
  outside at rim level. A metre-wide strip of earth at rim level runs round the shoring, as the
  worked edge, and evens out the colour of ground that was dug and drawn back up. A trench box's
  run and a hydraulic shore's rails line only the long walls: the trench's ends, and its walls
  beyond the last box, stay as dug. Each side is shored on its own: sloped or stepped sides aren't
  moved, and a wall beside one is straightened only as far as that side's top edge, the face of the
  slope running on up to the wall. While a berm is left for rakers, the walls are straightened
  between the floor's corners. Up to 32 shored pits are drawn this way at once; more keep the steep
  face. A shaped pit's edges are given in a texture instead (up to 16 pits, 256 points): a node near
  a shored edge's line goes onto the back of its shoring, at a corner where the two edges' backs
  meet.
- Only the drawing changes: the volumes are the pit's (W x L x depth for a shored pit, whatever
  the shoring), and walking and clicking still use the steep face.
- Shoring isn't solid: you walk and drive through it, and clicking it selects the pit.
- Repeated parts are merged into one mesh per material, each level after the one above it so a dig
  stage draws a part of each mesh: a 60 x 40 m sheet-piled pit 12 m deep is five or six draw calls
  whatever holds it (struts, rakers or tiebacks), and a pit with a different wall on each side
  eight.

## For developers

`src/excavation-design.js` works out the pit's design from its params (which sides are walls, the
support levels and every member, in the shoring's frame, the stages and the flags);
`src/shoring.js` plans and draws the support from it; `src/shoring-models.js` builds the pieces, for
both the pits and the library (it has no DOM or app imports: World Drive bundles it);
`src/shoring-ground.js` chains onto the terrain's material, as `hideUnderEarthworks` does onto
Google's, to move the nodes of a shored side's face onto the back of the shoring (each side's line,
how far behind it the back is, and how far along it it's shored).
`window.twin.shoring.planShoring( params )` gives the plan (summary, wall area, weight, notes,
support levels, checks, and `design`, the design module's) for any excavation params, the first
`{ width, length, depth, slope, support }` included; `window.twin.shoring.shown` maps each pit to its
group. `boxRun( length )` / `boxStack( depth )` in `shoring.js` give the trench box choice (in feet).
Pipe trenches: `src/shoring-sizes.js` (pure) has the members' sizes and the tables behind their
limits (`shoreSpacing`, `cylinderRows`, `wallRoom`, `pipeNeed`, the weights); `src/trench-shoring.js`
(pure) gives `trenchShoring( geom, params, links )`, a trench's plan: every member in the trench's
frame, the bends, the ends, the lowest member and what the pipe needs, quantities, a summary and
flags; `src/shoring-runs.js` builds it with `shoring-models.js`'s members (`buildTrenchShoring`).
`shoreTheGround`'s `setLegs` takes a shored trench's legs (`trenches.js` gives them). Manhole pits:
`src/manhole-shoring.js` (pure) gives `manholeShoring( params, { levels, groundHigh, connections } )`,
a pit's plan in the structure's frame (its sides with their openings, the members, quantities, a
summary and flags), `trenchConnection` (a joined trench as the plan takes it) and `junctionFace`
(where a trench's shoring stops, the `links` entry `trenchShoring` takes); `shoring-runs.js` draws
it too (`MANHOLE_NAMES` names the meshes), and `setUpShoring` returns `addGroundSource( fn )` and
`reshape()`, so `manholes.js` hands its shored pits to the ground's shader after the excavations'.
`window.twin.manholes.shoringOf( entry )` gives a manhole's plan. `npm run test:trench-shoring`
checks the sizes, the trench's methods and each system's plan, the pits' and the junction in Node,
and `npm run test:trench-ui` draws them in a browser.
`npm run test:shoring` checks the plans and drawings in Node (old pits against the first shoring's,
the ground's shader as JavaScript), and `npm run test:shoring-ui` and `npm run test:bracing-ui` in a
browser without Google's tiles.
