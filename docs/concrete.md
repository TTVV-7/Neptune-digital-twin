# Concrete: footings, walls, slabs and columns with their forms and bars

The **Footing**, **Wall**, **Slab** and **Column** tools place concrete pours drawn at real size
with the forms and falsework a crew would build for them: lumber side boards on stakes, job-built
ply forms with studs, double walers, ties, kickers and pipe braces, hand-set and gang panels; a
slab's ply deck on joists and stringers in the heads of post shores or on frame towers, each on a
mudsill on the ground under it, with reshores; a column's ply with stiffeners and clamps, steel
forms or a fibre tube. And the bars a rodbuster would place in each, at real size and spacing: a
footing's bars along it or its mats, a wall's curtains with dowels hooked into its footing, a
slab's mats on chairs, a column's cage with ties, hoops or a spiral, in CSA metric bars (10M to
55M) or ACI # bars (#3 to #18). Each pour's P panel says what it takes: the concrete to order, the
form contact area, the members, shores and clamps, the pressure or load they're laid out for, the
rebar by size with its laps and covers, and the checks that apply, each with its source; its bar
list (marks, counts, lengths, shapes, mass) opens in a card, with Copy and Download as CSV.

**This is a planning aid, not a design.** Nothing here sizes a footing for bearing, a wall or slab
for its loads or a column for its axial load. The forms are laid out from typical capacities and the standard three-span checks; the
formwork and falsework actually built are to a professional engineer's design where WorkSafeBC
Part 20 and CSA S269.1 require one, and to the supplier's data for ties, panels and braces. The
bars are what's entered (or a typical default), checked only for how they're detailed (cover,
spacing, least and most steel, laps, embedment and ties): the reinforcement is the structural
engineer's, and the bar list isn't a placing drawing. Every P panel says so under **Notes**.

## Using it

1. Library **L** → *Tools* → **Footing**: click along the strip footing's centreline, double-click
   to end. A click back on the first point closes it into a loop (a footing round a building). It's
   0.6 m wide and 0.3 m deep, in lumber side boards on stakes, labelled F1, F2...
2. Press **P** for its **Size** (a strip, or a **pad**: then its handles turn to a rectangle's
   corners), its **Level** (its bottom on the ground under it, dug or not, or at a level), its
   **Forms** (lumber side boards, ply forms, or none: cast against the earth), the **Concrete**
   (strength, exposure class, waste) and what's shown (**View**).
3. **Wall**: click along the wall's centreline, double-click to end (a loop as for a footing). It's
   0.2 m thick and 2.4 m tall, in job-built ply forms, labelled W1, W2... Drawn within a strip
   footing (every point within its width less 5 cm), it **stands on it**: its bottom is the
   footing's top, it follows the footing when that's raised or lowered, and the footing is shown
   poured and stripped (it's poured before the wall's formed on it; the toast says so). Moved off
   it, the wall says so in its checks and stands on the ground.
4. The wall's P panel has its **Forms** (job-built ply with the sheathing, stud, waler and tie
   picked; hand-set aluminium panels; crane-set gang panels; and which side the pipe braces go) and
   the **Pour** (rate, the concrete's temperature, its unit weight, the cement and how it's placed),
   which set the pressure the forms are laid out for.

5. **Slab**: click round a suspended slab's outline corner by corner and double-click the last (or
   click back on the first): it closes itself. It's 200 mm thick, its soffit (the underside, the
   deck's top) 3 m over the ground, on steel post shores under aluminium joists and stringers,
   labelled S1, S2... Its corners are dragged, added and taken out as a flatten area's, and each
   edge's length is written beside it: click one to type it in.
6. The slab's P panel has its **Level** (its soffit a height over the ground under its middle, as
   the ground was before any digging, or at a level), its **Shoring** (steel post shores, aluminium
   post shores, frame towers, or on grade with edge boards only; aluminium or H20 timber joists and
   stringers; motorized buggies on the deck; how many levels below are reshored), and under
   **Drops** a button that puts a drop panel under every column standing under it, and one that
   clears them.
7. **Column**: click where it stands. It's 400 mm square and 3 m tall, in job-built ply with column
   clamps, labelled C1, C2... Clicked on a pad footing, it stands on it (the pad shown poured and
   stripped first), follows it, and says so if it's moved off. Its P panel picks a **square,
   rectangular or round** section (round: a fibre tube, or a two-piece steel form; square or
   rectangular: job-built ply, or modular steel forms), its height, its level and the **Pour** (as a
   wall's; placed at the full liquid head unless set: columns are poured fast).
8. Every pour's P panel has a **Rebar** section: **bars by** (CSA, metric bars by A23.1 and A23.3;
   or ACI 318, # bars: switching converts every size in the pour, 15M to #5 and back, one step to
   undo), the **cover** (0: by the exposure and the face, A23.1 Table 17 or ACI 318 Table
   20.5.1.3.1), the largest aggregate (for the clear spacing), and the kind's bars: a strip's bars
   along its bottom (how many, what size), its bars along the top, its cross bars and their
   spacing; a pad's bottom mat and its top mat; a wall's verticals and horizontals (size and
   spacing), its curtains (by its thickness: two over 210 mm, or one or two) and its dowels into the
   footing it stands on; a slab's bottom and top mats; a column's verticals (how many, what size),
   its ties (size and spacing, 0 for the most the code allows), a round one's hoops or spiral, and
   whether its verticals run on a compression lap above it for the next lift (**auto**: unless grout
   or anchor rods are on its top; **yes** laps them even then, warned that they'd hit the plate,
   `lap-above-plate`; **no**). **Bar list** opens the pour's list in a card; **Bar list (all
   pours)** every pour's together.
9. A footing's, wall's or column's **Level** section has its **top level** (EL with a datum): typing
   one sets its depth or height, its bottom kept, as the MCP's `top` and `top_el` do.
10. A column or wall standing on a footing goes with it, as anchor rods go with their pour
   (`src/follow.js`, by the kinds' `follows`): the footing moved or turned (dragged, R, the MCP's
   `move_item`), they keep where they stood on it, their rods with them, and an undone move takes them
   back too. Resized (a side pushed out, which moves its middle), it leaves them where they stand.
   Deleting the footing deletes them too, one step Ctrl+Z takes back, the toast naming them
   ("Deleted F1, with C1 (standing on it), AR1 (set in C1)"); the MCP's `remove_items` says so in its
   reply. Copied, duplicated or pasted, a pour brings what follows it, linked to the copy (a footing
   its columns and walls and their rods, a pedestal its rods); one undo takes the lot away. A column,
   wall or rods copied without what they stand on stand on the ground, or are set in nothing.
11. Labels are one item's alone: the MCP's `add_concrete`, `add_concrete_batch`, `add_embed` and
   `add_existing` refuse one already used by any pour, extruded pour, existing structure or anchor
   rods (case aside), naming it ("label: there's a C32 already (index 0): give another label, or
   leave it out for the next free one"); a batch places none. Left out, the next free one, past those
   of every kind.

The points are dragged, added (the plus between two) and taken out (double-click) with the same
handles as a trench's; a column's are a rectangle's corners, or a round one's radius. A pour sits on the lowest ground under it, so one drawn in a dug pit or
trench sits on its floor, and follows the ground when it's dug or filled.

### Stages and the Show panel

Each pour shows one stage, picked in **View → show**: **bars only** (the bars on their chairs, no
forms and no concrete; a suspended slab's mats on its deck, its falsework shown with them, as
they're tied there), **formed, bars in** (the forms and the bars in them), **poured, forms on**
(forms and concrete: a new pour's, from its tool or add_concrete; one saved before without a stage
shows formed, as it did) and **stripped** (the concrete only, with the ties' patched holes in its
faces, and a slab's reshores under it). The Show panel's **Formwork** row hides every pour's
forms at once, and its **Rebar** row every pour's bars. Forms, bars and concrete show outside build
mode too; the pour's outline and see-through cap only in build mode.

### What the P panel says

For the 10 m wall at 2.4 m, poured at 1.5 m/h at 10 °C (taken from `scripts/test-concrete-ui.mjs`):

- **concrete:** 4.80 m³ neat (6.28 yd³) + 5 % = 5.04 m³: order 5.25 m³
- **form contact:** 48.96 m² (527 ft²): both faces and the two ends
- **pressure:** 49.6 kPa (1,035 psf): 1.5 m/h at 10 °C, GU (ACI 347)
- **formwork:** Job-built ply forms: Plyform on 2x4 studs at 10 in, double 2x4 walers at 18 in,
  standard snap ties at 16 in (9.2 kN each): 82 studs, 120 m of double waler (240 m of 2x4), 150
  ties, 17 sheets, 6 pipe braces at 2.1 m
- **fastest pour** (panels): the fastest rate the panels' rating takes at that height and
  temperature
- **checks** (Notes): each flag with its source; **Stop:** before the ones that mean it won't work
  as drawn

For the 10 × 10 m slab 200 mm thick, 3 m up on steel post shores (`scripts/test-concrete.mjs`):

- **concrete:** 20.00 m³ neat (26.16 yd³) + 5 % = 21.00 m³: order 21.00 m³
- **form contact:** 108.00 m² (1,163 ft²): deck 100.00, edges 8.00
- **load:** 7.7 kPa: 4.8 dead, 0.5 forms, 2.4 live (ACI 347)
- **shoring:** Steel post shores: Aluminium joists at 16 in on aluminium stringers at 2.1 m, 54 steel
  post shores at 1.2 m (1.8-3.0 m), 19.4 kN each of 20; 34 sheets
- **reshores:** when levels below are reshored, up to how many (a reshore at every shore's place on
  each level: the most it takes; the engineer's layout is often wider)

For the 400 mm square column 3 m tall: **pressure** 70.6 kPa (1,475 psf): the full liquid head,
3.00 m (ACI 347); **formwork** Job-built ply with column clamps: Plyform with 3 stiffeners a face
(2x4 on edge), 6 column clamps from 18 in apart at the foot (6.1 kN a side at most, of 22), 2
sheets, 2 pipe braces.

Its **Rebar** section, for the 10 m wall standing on a 300 mm strip footing with 2-15M along it
(`scripts/test-rebar.mjs`):

- **rebar:** 248.8 kg (549 lb): 15M 248.8 kg; 52 kg/m³
- **laps:** 15M 600 mm, top bars 800 mm (CSA A23.3 class B at 25 MPa; a wall's horizontals all lap
  as top bars)
- **cover:** 40 mm all round (F-2)
- **checks:** The dowels' hooks need 224 mm in the footing and it gives 209 (its 300 less its cover
  and bottom bars): deepen it to 325 mm, or 10M dowels. (CSA A23.3-19 12.5)

and its bar list:

| Mark | Size | No. | Length | Shape | Legs (m) | kg | Where |
| --- | --- | --- | --- | --- | --- | --- | --- |
| W1-1 | 15M | 26 | 2.36 m (7'-9") | straight | A 2.360 | 96.3 | verticals, middle |
| W1-2 | 15M | 7 | 9.92 m (32'-7") | straight | A 9.920 | 109.0 | horizontals, middle |
| W1-3 | 15M | 26 | 1.06 m (3'-6") | L | A 0.809, B 0.256 | 43.5 | dowels into the footing |
| | 15M | 59 | 158.5 m | | | 248.8 | |

## Formwork

### The pressure (`src/form-pressure.js`)

Fresh concrete pushes on its forms. ACI 347R-14 4.2.2 gives the design pressure (CSA S269.3 points
to the same method):

| Case | Pressure (kPa) |
| --- | --- |
| Walls poured no faster than 2.1 m/h and no deeper than 4.2 m, and every column | Cw Cc [ 7.2 + 785 R / ( T + 17.8 ) ] |
| Walls deeper than 4.2 m, or poured 2.1 to 4.5 m/h | Cw Cc [ 7.2 + 1156 / ( T + 17.8 ) + 244 R / ( T + 17.8 ) ] |
| Walls poured faster than 4.5 m/h; self-consolidating concrete, pumped from the bottom, slump over 175 mm or vibrated deeper than 1.2 m (**placed: full liquid head**) | ρ g h, the full liquid head |
| Never less than | 30 Cw |
| Never more than | ρ g h |

R is the pour rate (m/h, the rise in the form), T the concrete's temperature (°C), h the form's
height. **Cw** is for the unit weight: under 2240 kg/m³ 0.5 ( 1 + ρ / 2320 ), at least 0.80; 2240 to
2400 kg/m³ 1.0; heavier ρ / 2320. **Cc** is for the chemistry: GU, HE, MS or HS without a retarder
1.0; with a retarder, or a blend under 70 % slag or 40 % fly ash, 1.2; a blend with a retarder, or
over 70 % slag or 40 % fly ash, 1.4. A faster pour, colder concrete, a retarder or a heavier mix all
raise it, and the studs, walers and ties close up with it. For panels, **the fastest pour** is the
fastest rate (to 0.05 m/h) whose pressure is within their rating.

### Job-built ply forms (`src/formwork-design.js`)

Each member is checked as a beam over three or more equal spans (ACI SP-4, APA V345): bending
M = w L² / 10, shear V = 0.6 w L on the clear span, deflection w L⁴ / ( 145 E I ) no more than
L / 360 for a class A or B surface (exposed: the default for walls and columns) or L / 270 for
class C (buried or covered: the default for footings), set by **surface left** in the Forms section
(ACI 347 surface classes, APA). At the default sizes bending and shear govern from about 20 kPa up,
so the class only changes the steps on low forms (a 0.8 m ply footing form at the full head: studs
12 in at L / 360, 16 in at L / 270). The lumber is S-P-F No.1/No.2 with CD 1.25 (a seven-day load)
and Cr 1.15 on studs; there's no wet service factor CM, on purpose (form lumber is re-used and kept
dry between pours, wet only at its face while the concrete's green). ACI SP-4's tables allow for
it (NDS Fb 0.85, Fv 0.97, E 0.9), which would take about 10 to 15 % off the studs' and walers'
spans: whoever checks the forms against SP-4 should know it's left out. The sheathing's span sets the studs; each stud carries the pressure over its spacing, and
its span sets the walers; each double waler carries the pressure over the waler spacing, and the
smaller of its span and a tie's safe load over that load sets the ties. Each spacing is rounded down
to the steps forms are laid out in (studs 8, 10, 12, 16, 24 in, the 10 in not a sheet module but
there so high pressures don't drop from 12 straight to 8; walers 12, 18, 24, 30, 36 in; ties
12, 16, 24, 32, 36, 48 in). Where no step works, a **Stop** says so (a heavier stud or a slower pour)
and it's laid out at the closest step.

Laid out leg by leg on both faces, as a crew builds it:

- **Sheathing** both faces, the sheets' joints marked; ordered as the contact area over a 4 × 8 ft
  sheet, rounded up.
- **Studs** on edge from one end at the spacing, the last at the other end.
- **Double walers** on edge with a 13 mm gap for the ties, the bottom row 0.15 m up and the top
  within 0.3 m of the top, evenly. At an outside corner each runs past the other leg's so they lock;
  at an inside corner each stops short.
- **Ties** in every waler row, evenly at no more than their spacing, through the ply between studs:
  one that would hit a stud on either face is moved to the side of it that keeps it within its
  spacing. Each tie's load is the pressure over the waler and tie spacing, given against its safe
  working load. Cone ties and she-bolts leave holes to patch (counted).
- **Kickers:** a 2x4 cleat along each foot, outside the studs.
- **Bulkheads** at an open wall's ends: ply across, held by two 2x4 cleats.
- **Pipe braces** (push-pull props) on one side, at 60° to the ground, their heads 2/3 up on a
  double 2x6 **strongback** standing over the walers, their feet on plates on the ground beside it
  (down to the ground beside a footing a wall stands on). Spaced for the larger of 1.46 kN/m at the
  top and a 0.72 kPa wind, each taken to the braces' heads by moments about the foot, each brace
  carrying 5 kN across (10 kN along it at 60°); no more than 3 m apart, rounded down to 0.3 m, from
  0.3 m in from each leg's ends.
- **Walls 1.2 m tall or less** have no pipe braces: stakes outside the kickers every 1.2 m (none
  where it stands on a footing), and on the brace side 2x4 kickers from the top waler down to
  stakes out on the ground.

### Panels

- **Hand-set aluminium panels:** 0.61 m (2 ft) wide, 2.44 m (8 ft) tall with 4, 3 and 2 ft
  panels to make up the height, stacked with the least over the top (2.44 + 1.22 for 3.6 m, 2.44 +
  0.61 for 3.0 m), the widest that fit with a filler at each end; ties at every joint
  between panels, every 0.61 m up. Rated **50 kPa**.
- **Crane-set gang panels:** steel-framed with a ply face, 2.4 m wide, 2.7 and 1.2 m tall (a 2.7
  at the foot, 1.2 m panels over it to the least over the top); 15 mm
  tie rods every 0.9 m along and 1.2 m up. Rated **80 kPa**.
- Past its rating, a **Stop** with the fastest pour it takes: "63.7 kPa at 2.0 m/h is over the
  panels' 50 kPa: pour no faster than 1.5 m/h, or use gang forms." Placed at the full liquid head
  the rate doesn't matter, so it says to place it from the top, vibrated, no faster than the
  fastest rate, or use forms rated for the full head.
- Braced as job-built forms, the braces on the panels' frames.

### Footing forms

- **Lumber side boards** (the default), on edge both sides (a pad all four), outside the concrete:
  the smallest board that reaches the depth (2x8 to 184 mm, 2x10 to 235, 2x12 to 286), deeper a 2x12
  under the least board that makes up the rest (0.3 m: a 2x12 under a 2x4), up to 0.6 m; boards
  run past each other at outside corners; end boards across an open strip's ends. 2x4 **stakes**
  outside every 1.2 m (4 ft), driven 0.45 m; a 2x4 **spreader** across the top every 1.2 m (clear of
  each other at bends); deeper than 0.3 m, a 2x4 **kicker** from each stake's top at 45° down to a
  short stake on the ground.
- Deeper than 0.6 m in lumber: laid out as **ply forms**, with a warning.
- **Ply forms:** a short job-built wall form at the full head, with ties through a strip (none
  through a pad), stakes and no braces.
- **Cast against the earth:** no forms, no contact area, 75 mm cover to the bars, 10 % waste.

### Slab falsework (`src/falsework-design.js`)

**The load** on the deck (ACI 347R-14 4.2.1): the slab's dead load (24 kN/m³ at 2400 kg/m³, in
step with the density), the forms' 0.5 kPa and a live load of 2.4 kPa (3.6 with motorized buggies),
at least 4.8 kPa (6.0 with buggies). 200 mm: 4.8 + 0.5 + 2.4 = 7.7 kPa.

**The grid**, each member over three or more spans as the forms are:

- The deck (3/4 in Plyform, face grain across the joists) spans the **joist** spacing: 12, 16 or
  24 in. 200 mm: 0.545 m (deflection) → 16 in.
- A joist carrying the deck's load over its spacing spans the **stringer** spacing (0.9 to 3.0 m).
- For each stringer spacing the joists span, a stringer carrying the load over it spans the
  **shore** spacing, no more than the shore's safe load over the load on that spacing (0.9 to
  2.4 m); of those, the grid with the most area per shore (on a tie, the wider stringer spacing).
  200 mm on steel post shores: 2.1 × 1.2 m, 19.4 kN a shore; 300 mm: 2.1 × 0.9; on H20 beams 1.5 ×
  1.5; on aluminium shores 2.4 × 2.4, 44.4 kN.
- **Frame towers**: rows of frames 1.22 m wide, a stringer on the U-heads of each leg line, the
  rows the widest gap apart (0.6 to 2.4 m) that the joists span and keeps a leg within 22 kN with
  the frames cross-braced 2.13 m apart (1.52 m only where 2.13 doesn't work). Each frame is stacked
  from 1.83, 1.22 and 0.91 m frames (the fewest that do it), on screw jacks and under U-heads each
  0.05 to 0.45 m out.

**Laid out** under the outline as a crew would: the stringers along its longest edge, their lines
0.3 m in from the edges and spread evenly at no more than the spacing, a line split where it
crosses a notch, and an extra line 0.3 m in from an inside corner's edge where the slab stops part
way across, so no joist runs on past its last stringer. Shores (or frames) 0.3 m in from where
each line meets the edge, evenly along it. Joists across, 0.1 m in from the edges, the stringers
out under the end joists. Each shore stands on a 2x10 **mudsill** laid flat under two shores at a
time (one each where the ground steps more than 0.15 m between them, at a pit's edge), from the
**ground under it, dug or not**: a slab over a pit has shores as much longer in it as the pit is
deep, and a shore past its sizes is a **Stop** (frames, or aluminium shores). Steel post shores come
1.8-3.0, 2.2-3.5 and 2.6-4.0 m (the smallest that takes the height is counted); aluminium 1.5 to
6.0 m. No shore or frame stands where a column does (within 0.3 m of it): the column carries the
slab there, a note says.

**Drops:** a drop panel at each column under the slab reaches a sixth of the span to the next
column each way (a third of the slab's shorter side across with one column), a quarter of the
slab's thickness deep and at least 0.1 m (ACI 318-19 8.2.4; CSA A23.3 13.2.5's equivalent). Its
deck is lowered to its bottom, its sides formed, the joists and stringers under it lowered with it,
and its shores shorter and checked at the slab and drop's thickness together: a **warn** where they
carry more than their safe load, with about how many more it needs.

**Edge forms** of ply round the outline, the slab's thickness and 50 mm more, on the deck run out
0.2 m past the edge, with a 2x4 bracket (a cleat up its back and a kicker to the deck) every 0.6 m.
**Reshores** (0 to 3 levels): a steel post shore at each shore's place per level, drawn under it
once it's stripped (the levels below aren't drawn). The count is an upper bound: the engineer sizes
the reshores for the share of the load each floor carries, often at a wider spacing than the
shores, and they're ordered to that layout. **On grade:** 2x edge boards on stakes round the
outline, as a footing's side boards, no deck or shores.

### Column forms

- **Job-built ply** (square or rectangular): Plyform on four faces (two running past the others'
  edges), 2x4 stiffeners on edge on each face no further apart than the ply spans at the pressure,
  at least two a face (400 mm at 70.6 kPa: three, 0.2 m apart), and steel **column clamps** up it:
  the first 0.15 m up, each next at the smaller of the stiffeners' span and what keeps a clamp
  within 22 kN a side bar (the pressure over the spacing and the face's width, shared by the
  clamp's two side bars, each in tension with half), both at the pressure where the one below is, rounded down to 6, 8, 12,
  16, 18 or 24 in; the last within 0.3 m of the top. The pressure eases off up the column as the head
  over it falls, so the clamps open out (18 in at the foot of the 3 m column, 24 in higher up).
  Over 0.9 m across: heavier clamps, or form it as a wall.
- **Modular steel forms**: rated 100 kPa (past it a **Stop** with the fastest pour), yoked every
  0.6 m.
- **Fibre tube** (round): the nearest tube at or over the diameter (6 to 48 in), noted where it's
  more than 6 mm over ("the nearest tube is 24 in (610 mm)"); taller than 3.6 m or wider than
  1.2 m, a **warn** to check the maker's pour rate and bracing. Wider than 48 in: a round steel form.
- **Two-piece round steel form**: rated 100 kPa, flanges bolted, ringed every 0.6 m.
- **Braces**: two pipe braces at right angles on plan (four over 4.5 m), to 2/3 of the height at
  60°, down to the ground beside a pad it stands on.

### Bulkheads (construction joints, December 2026)

An extruded pour's face can be marked a construction joint, where this pour stops and the next one
(or the next lift) carries on (`src/bulkhead-design.js`). Its usual forms come off that face and a
bulkhead forms it instead: 19 mm ply on 2x4 studs at 400, drawn yellow so it stands out from the
pour's other forms; a keyway (a 2x4, 38 x 89) on the ply's inside along the joint's long way, in the
middle of the face; and, where given, dowels through the ply at a spacing from 75 mm in, sticking out
for the next pour (as far into this one), counted in its bars as mark BH*n* by size.

- **P panel:** Forms, **bulkheads**: a face each, split by `;`, as `2` (a keyway, no dowels),
  `2 no keyway`, or `2 keyway 15M@300 x600` (dowels 15M at 300 mm, 600 mm out). Faces are numbered as
  for **cast against**.
- **Counted:** the form contact is the same (the bulkhead forms that face), its ply sheets, studs and
  keyway metres are added, the forms' line says `bulkheads face 2: 1.80 m² of bulkhead, keyway 1.46 m,
  20 15M dowels (37.7 kg)`, and a note gives the joint's preparation (CSA A23.1-19 6.3.9; ACI 347R-14).
- **Cast against wins:** a face that's also cast against has no bulkhead, and a warning says so; a
  face number the pour hasn't is warned too.
- **Claude:** `add_concrete` extrude takes `bulkheads` (a list of `{ face, keyway, size, spacing,
  projection }` or the P panel's words), `edit_item` sets them in place, and `get_project` reports
  each face's area, keyway and dowels.

## The concrete

- **Strength:** 20 to 50 MPa (2900 to 7250 psi), 25 by default.
- **Exposure classes** (CSA A23.1 Table 1): N, F-2, F-1, S-3, S-2, S-1, C-4, C-3, C-2, C-1 and C-XL,
  each in plain words in the dropdown; a footing's default is N, a wall's F-2 (an exterior wall). A
  strength under the class's least (A23.1 Table 2) is flagged: C-1 wants 35 MPa at 56 days.
- **Ordered:** the neat volume plus the waste (5 % formed, 10 % cast against the earth, or what's
  set), up to the next 0.25 m³, with cubic yards beside it.
- **Volumes and areas:** a strip's or wall's plan area is its width times its centreline's length
  (the mitres at bends add and take away the same); a loop has no ends. The form contact area is
  both faces and any open ends (a footing's sides and ends; none cast against the earth).

## Rebar

### Sizes, cover and laps (`src/rebar-sizes.js`)

- **Bars:** CSA G30.18 metric bars 10M, 15M, 20M, 25M, 30M, 35M, 45M and 55M (400R/400W), or ASTM
  A615 # bars #3 to #11, #14 and #18 (Grade 60), each with its diameter, area and mass a metre.
  Switching a pour's code converts its sizes the usual way: 10M ↔ #3, 15M ↔ #5, 20M ↔ #6, 25M ↔ #8,
  30M ↔ #9, 35M ↔ #11, 45M ↔ #14, 55M ↔ #18 (#4 → 10M, #7 → 20M, #10 → 30M). The bar list shows #
  sizes with their millimetres; every length is still stored in metres.
- **Stock lengths:** 12 m (CSA) or 40 ft (ACI); longer runs are cut into stock lengths and lapped,
  the laps of neighbouring lines staggered (one line's short bar first, the next's last).
- **Cover** (A23.1 Table 17; ACI 318 Table 20.5.1.3.1), unless one's set: 75 mm (3 in) on every face
  of a footing (cast against the earth, or formed and backfilled: in the earth for good) and on the
  bottom of a wall or column cast on the ground; slabs and walls N 20, F and S 40, C 60 mm; columns
  N 30, F and S 40, C 60 mm; and at least the bar (1.5 bars for F and S, 2 for C). ACI: not exposed
  0.75 in (slabs and walls) or 1.5 in (columns), exposed to weather or earth 1.5 in (#5 and smaller)
  or 2 in. A column's is to its ties.
- **Laps:** class B tension laps, 1.3 ld (A23.3 12.15; ACI 318 25.5.2), rounded up to 25 mm (CSA) or
  an inch (ACI): 15M 600 mm, 20M 750, 25M 1200 at 25 MPa (550 for 15M at a slab's 30 MPa). A bar
  is a **top bar** (k1 / ψt 1.3, A23.3 12.2.4, ACI 318 25.4.2.5) only where more than 300 mm (12
  in) of fresh concrete is cast under it: a slab's top mat in a slab deeper than about 350 mm (a
  200 mm slab's top bars lap as its bottom's, 550 mm for 15M), a strip footing's top bars in one
  deeper than about 400 mm (800 mm for 15M at 25 MPa). A wall's horizontals all lap as top bars,
  800 mm for 15M: right over its bottom 300 mm, conservative under it, and one lap length for the
  crew up the wall. A column's verticals lap in compression: 0.073 fy db, at
  least 300 mm (A23.3 12.16), 25M 750 mm.
- **Hooks:** 90° hooks 12 bars out (a dowel's foot), ties' 135° hooks 6 bars out (at least 75 mm),
  a crosstie's 90° end a tie hook, 6 bars out on 10M to 15M (#3 to #5), at least 75 mm (3 in) (ACI
  318 25.3.2; A23.1 Table 16);
  bend diameters for drawing.

### The bars in each pour (`src/rebar-design.js`)

- **Strip footing:** its bars along the bottom (2-15M by default) spread across its width between
  the side covers, on the cross bars where it has some (none by default; across its width less the
  covers, `cross bars apart` along it), lapped at stock lengths; at every bend an L corner bar laps
  each line a lap each way; a loop's bars close at its corners. Bars along the top where set. The
  bars stand on 75 mm concrete blocks every metre along each line.
- **Pad:** a bottom mat each way at its spacing (15M at 0.3 m), the bars along the longer side the
  lower layer, the first and last at the cover; a top mat where set; blocks every metre both ways.
- **Wall:** one curtain down the middle, or two at the faces' covers (two by default over 210 mm,
  10 in by ACI); verticals at their spacing along each curtain from the bottom (75 mm up on the
  ground, or on the footing's top lapping its dowels) to the top less the cover; horizontals outside
  them, the bottom and top at the covers, lapped at stock lengths, with L corner bars at the bends
  and, in a two-curtain wall, a hairpin (a U) round each free end. **Dowels** into the footing it
  stands on: an L by each vertical, its foot a 90° hook resting on the footing's bottom bars,
  standing a lap up past the footing's top; the hook points across the footing, or where the
  footing's too narrow for it, along it.
- **Slab:** the bottom mat both ways (15M at 0.3 m), each line across the outline clipped to it
  less the edge cover (bars split across an L's notch, a lapped joint where longer than stock), on
  wire chairs every metre both ways; the top mat where set, on high chairs standing on the bottom
  mat. On grade, the mat at mid-depth unless the top's set.
- **Column:** its verticals inside the ties: a rectangular cage's four corners, then the rest in
  pairs on opposite faces, to the faces where they're farthest apart; a round cage's evenly round
  it. They run from the bottom (or the pad's top, lapping its dowels) to a compression lap above the
  top for the next lift (or to the top less the cover). A pedestal with grout on its top, or anchor
  rods set in it, has nothing cast on it: its verticals stop at the top less the cover, not up
  through the base plate, with a note (`no-lap-above`). Set to lap above (`lapAbove: true`, saved
  only when set; `'auto'` the default) they lap anyway, with a warning that they'd hit the plate
  (`lap-above-plate`). **Ties** the first half a spacing up, then at
  the spacing (by default the most allowed: the least of 16 bars, 48 ties and the least side, A23.3
  7.6.5.2 and ACI 318 25.7.2.1, to 25 mm or an inch under), their 135° hooks at a corner;
  **crossties** where a bar between corners would be next to an unheld one or more than 150 mm (6
  in) clear of a held one (A23.3 7.6.5.5; ACI 318 25.7.2.3): 12-25M in a 600 mm column has one each
  way at every tie, 8-25M in a 400 one none. A round one's **hoops** (lapped, hooked) or a
  **spiral** at 75 mm clear (85 mm pitch for 10M), with 1.5 extra turns at each end. **Dowels** from
  a pad under it: an L by each vertical, hooked on the pad's mat, a compression lap up past its top.

Every bar's centreline is worked out once and used three times: drawn at its real diameter (at
least 6 mm; over 4000 bars in a pour each is drawn with three sides, the mats reading as hatched
sheets), counted in the bar list, and checked for cover and spacing. A section through a pour
(the Section tool, the MCP's `add_section` / `view_section`) draws them too (`barSources` in
`section-sources.js`): a dot at each bar it cuts, and a line for each bar along it, the nearest of
its mark within half the gap to the next (so a mat reads as one line, not every bar behind), its
label giving the size and cover ("F1 bars: 20M, cover 75 bottom, 75 sides"). Dowels and epoxied
bars are left out (they're drawn as dowels).

### The bar list

A row a **mark**: every bar of one size, shape and set of legs (to 5 mm) in the pour, marked with
its label and a number in turn (F1-1, W1-2, S1-1, C1-3), the largest bars first. In the list of
every pour, pours sharing a label (two left unlabelled, or a label typed twice) get a letter each,
W1a-1 and W1b-1, so no mark is there twice. Its **count**, its
**length** out to out as a detailer's list gives it (its legs, the hooks' extensions in them, no
deductions for the bends) in metres and feet and inches, its **shape** (straight, L, U, tie,
crosstie, hoop, spiral) and its **legs** (A to D, a spiral's pitch and turns), its **mass** (count ×
length × kg a metre) and **where** the bars go. Then the count, metres and mass of each size, and
the mass in all in kg and lb. **Copy as CSV** puts it on the clipboard to paste into a spreadsheet
or an order; **Download CSV** saves `<label>-bar-list.csv`, with the header
`Mark,Size,Count,Length (m),Length (ft-in),Shape,A,B,C,D,Mass (kg),Where` and the totals at the
foot. The shape's bending figure in the RSIC (CSA) or ACI SP-66 schedules isn't given yet: until
the codes are read off the manuals (see To check), the list gives the shape by name and its legs,
and there's no Code column rather than an empty one (a **Code** column after Shape appears once
any row has one).

### The checks

Each with its CSA or ACI source, in the pour's **checks**:

- **cover-low:** a cover set under the table's.
- **spacing-tight:** clear spacing under the least (1.4 bars, 1.4 × the aggregate, 30 mm; ACI 1 in,
  a bar, 4/3 × the aggregate; a column's verticals 1.5 in and 1.5 bars).
- **spacing-wide:** slabs, footings and walls over three times their thickness or 500 mm (18 in).
- **steel-low:** under the least: slabs and footings 0.2 % each way (ACI 0.18 %), a strip's bars
  along it 0.2 % of its section; walls 0.15 % vertical and 0.2 % horizontal (ACI 0.12 and 0.20 %
  for #5 and smaller, 0.15 and 0.25 % larger); columns 1 % (a stop).
- **steel-high:** a column over 8 % (a stop), or over 4 % with its bars lapped (a note).
- **curtains:** one curtain in a wall over 210 mm (10 in); **wall-fit:** two curtains, their covers
  and bars that don't fit the thickness (a stop).
- **dowel-hook:** a wall's dowels' hooks (A23.3 12.5, confined: 100 db / √f'c × 0.7) needing more
  than the footing gives (its depth less its cover and bottom bars), with the depth or size that
  would do; **dowel-compression:** a column's dowels not developed in compression in its pad (0.24
  fy db / √f'c, A23.3 12.3).
- **column-bars:** fewer than 4 bars (6 round); **tie-size:** CSA ties under 30 % of the largest
  vertical (A23.3 7.6.5.1: 10M up to 35M, 15M round 45M, 20M round 55M); ACI ties under #3, or #4
  round #11 and larger (ACI 318 25.7.2.2); **tie-spacing:** ties farther apart than the most;
  **spiral-pitch:** a clear pitch outside 25 to 75 mm (1 to 3 in).
- **lap-room:** a leg shorter than the lap its corner bars need: bend the bars round there instead.
- **no-bars:** a pour with none: plain concrete, the engineer's call.

## Building on existing concrete

New blocks formed on and against what's already there, dowelled in: the existing concrete drawn as
it is, the new pours standing on it, their faces against it left unformed, and their dowels drilled
and epoxied into it.

### Status: new, existing, demo

Every pour has a **status** (its P panel's Size section): **new** (to be poured: the default, and not
saved, so old layouts save byte for byte), **existing** (in place: drawn in flat grey concrete
hatched at 45°: a smooth anti-aliased line in a 64 px tile, mipmapped and filtered, so it stays a line
at any distance or angle rather than breaking into zigzags) or **demo** (to be demolished: drawn red and see-through). Existing and demo pours
have no forms, no bars, nothing to order and no form pressure: their P panel shows only their size,
level and status, and under **Notes** what they are (existing: check it on site, scan it before
drilling; demo: the volume to break out and haul, about 2.4 t/m³, and to check it for bars,
post-tensioning and services first). They're left out of the Formwork and Rebar rows and the bar list
of all pours.

### Existing structures

The **Existing structure** tool (after Column in the library) is clicked round an outline corner by
corner, as the Slab tool is: anything already on site (an old foundation, a wall, a pedestal, a slab),
an extrusion of its outline from its **bottom** (on the ground under it, or at a level) up its
**height**, or to its **top** (typing a top sets the height). Its P panel has its **label** (E1,
E2...), **status** (existing, or demo: red), **colour** (an existing one's hatch is drawn in it) and
its levels; its readouts its area, perimeter, height and volume, its levels and its notes. Its corners
drag, add and come out as a slab's, with each edge's length to type in. The Show panel lists them as
**Existing structures**. Saved compactly: its points always, `label`, and `status`, `colour`,
`levelBy`, `bottom`, `height` only where they aren't the defaults (existing, its grey, on the ground,
1 m).

### The datum

The project's **datum** is the site point's geodetic elevation: typed in the Show panel's header
("datum EL", beside + Layer and the precision), saved with the layout as the `datum` extra
(`{ el: 100.618 }`) and shown on its share link. While it's set the P panels show levels as EL to
the millimetre ("bottom EL 100.018 (set), top EL 101.218") and take them as EL (**bottom EL (m)**,
**soffit EL (m)**, **top EL (m)**); levels are still kept above the site point, so clearing the datum
changes nothing but how they're written. Section drawings put their level lines on round ELs and
write every level as one (the margin, rims, inverts, the concrete's tops), with the site point's EL
in the note under them.

### Faces cast against existing work or the earth

A pour's **cast against** (its Forms section; a slab's Shoring) names the faces cast against
existing work or the earth: by number, "1, 3", or "all". Its **faces** readout numbers them, each
with the way it faces and its length: round the outline as it's drawn, a pad's or a column's 1
front (the way its heading faces), 2 right, 3 back, 4 left, clockwise seen from above (facing north:
1 N, 2 E, 3 S, 4 W), a wall's or strip's right side leg by leg, its far end, its
left side back and its near end, a loop's outside ring then its inside, a slab's edges round it.
**Faces against existing work** finds the faces lying on an existing structure or existing pour (within
25 mm on plan, overlapping it in height) and sets them, as one step to undo. A round column has no
faces to name: it's cast against **all** round or not at all (face numbers typed for one are left
out, and its checks say so; the button says to type all).

Pads and columns saved before this numbering (1 S, 2 E, 3 N, 4 W) keep it: their params have no
`faceOrder`, so they load and save byte for byte, and their faces are read the old way. Setting
their faces (typed, the button, or Claude) saves them in the front-first order with
`faceOrder: 'front'`.

On those faces: no forms (sheathing, studs, walers, kickers, stakes, braces, side boards, panels, a
slab's edge forms and brackets, the spreaders and ties that cross to them), the **form contact**
less their area (said beside it), and the quantities and the forms' summary counted again from
what's left. A face lying on existing work only part of its height (the work lower, or not as tall
as the pour) is cast against only there: the form contact drops by that part (its length × the
height they share), the members wholly within it come out (the ties, walers and spreaders at its
height, a kicker at its foot), the sheathing, studs and panels running past it are cut back to the
part left, and the ties and braces above or below it stay.
A face given by number with nothing known behind it (the earth) is cast against all the way up. A
wall (or a ply-formed strip) left formed on one side only has no ties: it's a **single-sided form**,
flagged (warn) that the concrete's full pressure goes back through a single-sided bracing system
designed by a professional engineer; one cast against on both sides (its ends formed, or not) or on
every face isn't ("cast against on every face": no forms at all). A column cast against something on
a face loses its clamps where it is (they can't wrap it): flagged to tie the forms back to the
existing work, to an engineer's design. The form checks (clamps, ties, stiffeners, pressure, panel
rating, tubes, braces, kickers, stakes, strip time) aren't made of faces cast against, and none at
all where nothing is formed.

### Dowels drilled and epoxied into existing concrete

A pour can stand **on** existing work (its level "on the footing or existing work it's drawn over";
the Footing, Wall and Column tools set it when they're drawn on an existing structure or existing
pour): its bottom is the existing work's top, and it follows it. Its dowels into what it stands on,
and into the existing work its against faces lie on, are **post-installed**: holes drilled into the
existing concrete, cleaned, filled with adhesive, the bars set in them and lapped into the new pour
(`src/dowel-design.js`):

- **Where:** into the top of what it stands on, beside each of a wall's or column's verticals (a
  wall's only with its **dowels** on), or round a footing's edge at **epoxied dowels apart** (0.4 m),
  150 mm in from it (a 10 × 20 m pad: 150 dowels), or with **epoxied dowels as a grid over it** on
  (`dowelGrid`) a grid at that spacing over its whole plan (that pad: 1326); into each face cast
  against existing work, along it at that spacing in rows up the height the two share, 150 mm in
  from the ends. Worked out again only when the pour, its levels, its bars or the work it's on or
  against change.
- **Each group:** its **hole** (typical for the bar: 10M 14, 15M 20, 20M 25, 25M 32, 30M 38, 35M
  44 mm; #4 5/8, #5 3/4, #6 7/8, #8 1-1/8 in), its **embedment** (15 bar diameters, to 25 mm or an
  inch: 15M 250 mm, 25M 400 mm), its projection into the pour (a tension lap, or as far as it goes
  less 75 mm), all marked "typical adhesive-anchor values: verify against the adhesive maker's
  ESR / CCMC data".
- **Checks** (warn): the **edge distance** to the existing element's edges (on plan, and its top
  and bottom for a face), the **spacing** between dowels, both at least 6 bar diameters and 75 mm
  (ACI 318-19 17.9 for adhesive anchors, verify; the maker's data governs), and the **embedment**
  against the existing element's depth (its depth, or its thickness behind a face, less 50 mm).
- **In the bar list:** straight bars, marked in turn after the pour's own, "drilled & epoxied into E1,
  face 1", with the mass and counts; drawn at real size, down into the existing work.

Given (the Rebar section, or Claude's `dowels`): **dowels (count)** instead of a spacing (shared
evenly round the edge, or along each face in one row at mid-height), **embedded** and **out** (else
typical), the **adhesive** (Hilti HIT-RE 500 V3, 500 mL cartridges; HIT-HY 200, 330 mL; a generic
epoxy, 600 mL) and **dowels into** (`top`, or face numbers). Each group's adhesive: (hole area − bar
area) × embedment × 1.15 a hole, the total in whole cartridges, "verify with the maker's
calculator"; every drilled group says to GPR scan the existing concrete for bars first. Dowels into
a **new** footing it stands on with dowels into `top` (`dowelInto`, its id) are **cast in**: set
before it's poured, checked for their embedment against the footing's depth (compression
development, A23.3 12.3) and their lap into the pour. They're its only dowels into it: a column's
or wall's own L dowels beside its verticals (and their dowel-hook and dowel-compression checks) are
left out, not added to them.

A demo element is neither stood on nor dowelled into: it comes out.

### Grout, pours and the takeoff

**Grout on top** (the Level section, m; not a slab): non-shrink grout drawn as a thin pale layer on
its top, its volume and 25 kg bags (about 0.0125 m³ a bag, 10 % over: verify the yield on the bag)
in its notes. **Pour** (the Size section, "Pour 1") names the pour it goes in: saved only when set.
**Takeoff (CSV)** (its Quantities section) saves the project's takeoff by pour group
(`src/takeoff-design.js`, from each pour's design as drawn): concrete neat and to order (m³, yd³,
waste), mixer trucks per pour (7.65 m³, the library's 10 yd³ truck), form contact, rebar by size,
demo (m³, t at 2.4 t/m³), dowels and holes, adhesive cartridges, anchor rods by size and length,
grout and bags. Extruded pours are in it (new by their `pour`, demo as demo) with their form contact
less the faces cast against work, and so is the demo above a cut on existing work.

### Anchor rods

The **Anchor rods** tool (clicked on a pour or existing structure) sets rods in its top
(`src/embed.js`, `src/embed-design.js`, saved as kind `embed` following the pour's id): a bolt
circle (diameter, count; the first rod at its front, clockwise) or a grid (rows × columns at a
spacing), ASTM F1554 1/2" to 2" or M12 to M36, embedded and out, sleeves, a template, a base plate
and the grout under it (its area plus a 50 mm skirt). Drawn at real size. Its P panel's rod list:
the mark, size, count and length (embedment + projection + about two diameters for the nut and
washer), the nuts and washers (a heavy hex nut and plate washer on each cast-in end, a levelling
nut under a grouted plate), and checks against typical figures (embedment 12 d, edge distance 6 d,
spacing 4 d, 75 mm under the ends; ACI 318-19 Chapter 17 / CSA A23.3-19 Annex D, verify: the
anchors' design is the engineer's). Into existing concrete they're drilled and epoxied (holes,
adhesive, a GPR scan).

They go with what they're set in: moved or turned (dragged, R, the MCP's `move_item`), they keep
where they stood in it, and an undone move takes them back too; rods moved by themselves keep their
new place in it. Deleting the pour (or `remove_items`) deletes its rods with it, and Ctrl+Z brings
both back. Copying, duplicating or pasting the pour brings them, set in the copy.

Grout under the plate and grout on the pour's own top: the plate's is the grout there. The pour's
own isn't drawn, counted or taken off while rods with grouted plates are set in it, said in a note
on the rods (`grout-plate`) and on the pour (`grout-under-plate`): set the pour's grout to 0 to say
so.

**Installed** (`install`, P panel): left as it is, cast into new concrete and post-installed into
existing; `cast-in` (refused into existing work) or `post-installed`, for adhesive anchors drilled
into a new pedestal once it's hard ("HIT-RE500 V3, embedded 200"). Post-installed: no embedded nut
or template, rods threaded full length, holes (about 4 mm over the rod, as deep as the embedment),
adhesive a hole and in all ((hole − rod) × depth, 15 % over) in whole cartridges of the `adhesive`
(HIT-RE500 V3 500 mL, HIT-HY200 330 mL, `epoxy` generic 600 mL), its cure before loading (RE500 V3
about 7 h at 20 °C, HY200-A about 1 h, generic epoxy about 24 h; longer in the cold: verify with
the maker's data), and into new concrete a note that adhesive anchors want concrete 21 days old
unless the maker approves earlier (ACI 318-19 17.2.2, verify). The GPR note is for existing work
only. The takeoff counts their holes and cartridges. `install` and `adhesive` are saved only when
set (older layouts are unchanged).

**In a side face** (`face`, `along`, `below`, `turn`; `src/embed-face.js`): an embed plate on a
pour's vertical face, the rods level into it, normal to the face. Click the pour's side with the
Anchor rods tool (or its forms: the click slides along the view ray onto the face) and the plate's
middle goes where you clicked; the P panel's **Face** section has the face (numbered as the
extrude's `against` faces: round each tier's outline from its first point, the lowest tier first;
0 = its top), across the face (m, + to the right as seen from outside), below the pour's top (m)
and the pattern turned in the face (degrees, clockwise as seen from outside). In a face they don't
cap the pour's bars, take no grout and are left out of sections (for now). The MCP's `add_embed`
takes `face` (a number, or north / east / south / west: the outermost face that way at that
level), `below` or `level` / `level_el` for the plate's middle, `along` and `turn`; `get_project`
lists them with `face_words`.

**Bars at each rod** (`barsPerRod` 0 to 4, `barSize`, `barLength`; the MCP's
`bars: { per_rod, size, length }`): anchor reinforcement tied in beside each rod, within 50 mm of it
(rod and bar clear 25 mm), along the rod. Counted as `{label}-B` in the rod list and in the pour's
rebar in the takeoff; a note says to tie them to the cage before the pour.

### Extruded pours, steps and chamfers (`src/extrude-shape.js`, `src/extrude-design.js`)

An **extruded pour** (kind `extrude`, the **Extruded pour** tool, labelled X1, X2...) is any outline
(3 to 50 corners) between a bottom and a top. `steps` stacks tiers, each its own outline between its
own levels (an L-shaped notched block is the full L to the notch, then the notched L, one element);
tiers sharing height may not overlap on plan. Chamfers are 45°, up to 0.5 m: `chamferTop` (the
topmost tier's top edges), `chamferBottom` (the lowest's) and `chamferVertical` (convex corners).

- **Volume, exact:** a tier's section t in from its outline has area A - L t + K t² (A its area, L
  its perimeter, K = Σ tan(turn / 2)); a top or bottom chamfer c takes L c² / 2 - K c³ / 3 off, a
  corner chamfer cuts a c² / 2 triangle off each convex corner the whole height.
- **Forms (new):** the footing forms' design (job-built Plyform on 2x4 studs and doubled walers,
  stakes, no ties: `footingForms` with forms `ply`) round each tier's anticlockwise outline; faces
  are numbered round each tier from its first point, tier by tier (tier 1 faces 1-6, tier 2 7-12...),
  and `against` takes them (or `all`, or from Claude an index: the faces lying on that work within
  25 mm at its height) through the shared against machinery. Chamfers up to 50 mm are chamfer strip
  in the forms; bigger ones a sloped form face. `forms: 'earth'` casts it against the excavation
  (`job-built`, `lumber` read as `ply`, `none` as `earth`; old values load as they were). The
  editor draws them, each tier's up from its own bottom, while it's formed or poured (forms on) and
  the Show panel's Formwork row is on; its bars follow the Rebar row.
- **Bars:** none unless given; then a mat each way like a pad's (`barSize`, `barAt`, `topBarAt`),
  straight and clipped to each tier's outline, 75 mm up and 50 mm in. Or **as drawn** (`bars`, which
  replaces the mats): `cage { size, spacing, faceSize?, faceSpacing? }` (each face both ways, top and
  bottom mats, U-bars over the top and bottom edges), `faces: [ { face: n | 'all', size, spacing,
  vertical?, horizontal? } ]` (in order, each setting only the faces and directions it names: an
  `'all'` entry for the verticals and another for the horizontals both stand), `top`, `bottom`, `mid: [ { at (m over its bottom), size, spacing } ]`,
  `cover` (default 75 mm against earth, 50 mm formed; 50 mm under it set on concrete, else 75).
  Every bar is laid tier by tier inside each tier's outline (a face bar once at a corner) and drawn in
  3D at the **bars only** and **formed** stages (`stage`, as pours); the weight by size is in its
  readout, the reply and the takeoff (`rebar_by_size_kg`).
- **Set on** (`levelBy: 'footing'`, `on`: an id): its bottom is the top of that pour, existing
  structure or extrude under its footprint (its cut where cut), followed as that moves.
- **Dowels** (`dowels: [ { into, face, size, count | spacing, embed, projection, adhesive } ]`, up to
  12): `face: 'bottom'` down into what it's set on (or `into`), over the part of its footprint over
  it; a face number, or `'against'` (every face lying on `into` within 25 mm), along the part of the
  face and height they share. Into existing work they're drilled and epoxied (dowel-design.js: holes,
  edge distances, cartridges); into new concrete, cast in. One that finds nothing is flagged. In
  its P panel (Rebar) they're typed as one line, groups split by semicolons: **dowels**
  "15M@300 bottom; 6 20M face 2 into E1" (a count or `@` a spacing in m, the size, `bottom`,
  `against` or a face number, and `into` a label); each group keeps the embedment, projection and
  adhesive of the one it replaces. A part it can't read is toasted and nothing changes.
- **Pour and grout** as the other pours (`pour`, `grout`), in its P panel too.
- **Status** new, existing or demo, as other pours.

Existing structures take `steps` and the chamfers too, and, kept only where set (old layouts save
byte for byte), `condition` (sound, delaminated, unknown), `verify` (a yellow **VERIFY ON SITE** tag
over it in 3D, on view_site's label and in sections; get_project lists them under
`verify_on_site`) and `adjacent` (the ids of what it adjoins; Claude gives and reads indexes;
sections label "against X1").

Work is matched **tier by tier**: a face cast against stepped work counts only where a tier of it
stands at that height (from its bottom up to its top), dowels go into the tier under them, and
what stands on it stands on its topmost tier. Existing extruded pours are work like existing
structures (to stand on, cast against, dowel and set anchor rods into).

### Partial demo: a cut (`cutAt`)

Existing work (an existing structure, or an existing extruded pour) can be **cut** at a level
(`cutAt`, absolute, m above the site point): existing below, demo above, drawn hatched grey under
red in 3D and in sections. Its P panel's **Cut (partial demo)** starts one halfway up (its bottom is
fixed at the level it has: a cut is at a level) and **Clear the cut** takes it away. The demo: the
volume above (exact, chamfers and tiers included), tonnes at 2.4 t/m³, what's left, and the saw cut
round it at the cut (its length and its section's area); its notes say to scan it (GPR) for bars,
post-tensioning and services and to shore whatever it holds up before it's cut.

Once cut, the work **stands to its cut** for everything else: what's built on it sits at the cut,
faces cast against it count only below the cut, and dowels go into its cut face. A cut exactly at a
step takes the saw cut round the tier just below.

### Export IFC (`src/ifc-export.js`, December 2026)

**Export IFC**, in the library's footer beside Export layout, saves what's placed and shown as an
IFC4 file for the engineers' and BIM people's own software (Revit, Tekla, Navisworks, Solibri,
BIMcollab Zoom, Bonsai). Real elements, not a mesh:

- Each pour its IFC class: `IfcFooting` (strip or pad), `IfcWall`, `IfcSlab` (its drops too),
  `IfcColumn`; an extruded pour an `IfcFooting` of type *extruded pour*, a solid a tier. Existing
  structures `IfcBuildingElementProxy`. `Pset_*Common.Status` is NEW, EXISTING or DEMOLISH, and
  existing work cut for partial demo is two elements: what stays, and what's over the cut (DEMOLISH).
- Every bar as the editor places it (the bar list's runs, dowels included) is an `IfcReinforcingBar`
  along its centreline at its nominal diameter (MAIN, LIGATURE for ties and crossties, ANCHORING for
  dowels), each pour's an `IfcElementAssembly` (REINFORCEMENT_UNIT). Bends are sharp, as drawn.
- Anchor rods are `IfcMechanicalFastener` (ANCHORBOLT), with their `IfcPlate`, the grout under it and
  the bars beside each rod, as one `IfcElementAssembly`; in a side face they run level into it.
- Strength and exposure (`Pset_ConcreteElementGeneral`), volume (`Qto_*BaseQuantities`), and the pour
  group, stage, phases, levels in EL, rebar mass and checks (`WorldDrive_*` sets) on each.
- Coordinates in metres: x east and y north of the site point, z its EL with the datum set (else the
  level). `IfcSite.RefElevation` is the datum, and its lat and lon where it's on the map.
- GlobalIds come from each item's id, so exporting again gives the same ids and the engineer's
  software updates the model instead of doubling it.

Equipment goes in too (`src/ifc-shapes.js`, December 2026): each library item, model of your own,
tower crane and row of an item is an `IfcBuildingElementProxy` where it stands, with its category,
size, heading, EL and phases (`WorldDrive_Equipment`). Its shape is its model's own triangles, a face
set a colour (a texture's mean), thinned towards 8,000 by meshoptimizer without moving a surface more
than 1 % of its longest side (100 mm at most) or changing its size. A model placed ten times, or a
row's copies, is written once and placed ten times.

Not exported: earthworks, trenches, forms and shoring, sleeves, markups. A chamfer is
left off its tier. Opened in IfcOpenShell, the C32 take-up model validates clean (schema and rules)
and every shape builds (`npm run test:ifc-export`, with `IFC_PYTHON` set to a python that has
ifcopenshell; `npm run test:ifc-export-ui` clicks the button).

**Claude (MCP):** `export_ifc` (`worker/drive/build-exports.js`) answers with a download link and what's
in the file, all of it or one `phase`: the same file, but for solids drawn in the editor (their meshes
need its solid modeller), which the answer says. The link works for an hour for whoever has it
(`GET /build/api/exports/:token`, signed out too). Only the link is kept (`build_exports`, its token
hashed): the file is written from the project as it's saved when the link is opened, and a deleted
project's links stop working (`npm run test:build-mcp-shapes`).

## Claude (`add_concrete`)

Element `extrude` (`worker/drive/mcp-shapes.js`): `points` or `outline_from` (an underlay layer's
nearest closed polyline), `bottom`/`top`/`height` (or `_el`), `steps: [ { points, bottom, top } ]`,
`chamfer: { top, bottom, vertical }`, `against` (faces, `all` or an index), `bars { size, spacing,
top_spacing }` or as drawn (`{ cage: { size, spacing, face_size, face_spacing }, faces, top, bottom,
mid: [ { at | at_el | 'mid', size, spacing } ], cover }`), `on` (an index or "$n": its bottom the top
of that under it; not with `bottom`; with `steps`, the lowest step's bottom is that top), `dowels`
(one or a list: `{ into, face: 'bottom' | n | 'against', size, count | spacing, embed, projection,
adhesive }`; refused, saying why, where one places none), `status`, `pour`, `grout` (`{ thickness, type: 'non-shrink' }` on its top); `against_faces` and
`against_item` as the other pours take them (faces cast against each item within 25 mm and
sharing height, tier by tier). The reply gives the bars by size and each layer, and the dowels as a
pour's; get_project gives `on`, `bottom`/`top` where fixed, `rebar_by_size_kg` and `dowels`. Existing or demo also `condition`, `verify`, `adjacent` (indexes, with
`version`). `add_existing` takes `steps`, `chamfer`, `condition`, `verify`, `adjacent` and
`outline_from`. `cut_existing { index, cut_at | cut_at_el }` cuts existing work (an existing pour of
another element becomes an existing structure of the same outline and levels; one standing on the
ground gets its bottom at 0, the ground the server knows); `cut_at: null` clears it. The replies give
the volumes, forms, demo m³ and tonnes, the saw cut, and the GPR and shoring notes.

Claude places pours as the tools do, through the MCP server's `add_concrete` (`worker/drive/mcp.js`).
Besides what's below: `against_faces` (`[ 2, 4 ]`, `3`, `"2,4"`, `"[2,4]"` or `'all'`),
`against_item` (an index or indexes: the faces lying on each within 25 mm and sharing height,
refused naming the face numbering when none does; needs `version`) and `against` (either: a bare
number is an index with `version`, else a face); `top` / `top_el` instead of a height, depth or
thickness (refused when both disagree); `dowels: { size, count | spacing, embed, projection, into,
adhesive, face }`; `grout: { thickness, type: 'non-shrink' }`; `pour: 'Pour 1'`. The reply names
the faces cast against and formed with their compass directions ("faces 2 (east) and 4 (west) cast
against E1 and E2 (face 4 on E1; face 2 on E2); formed 1 (north) and 3 (south)"), the dowels with
their adhesive cartridges, the grout, the pour, and its levels with their EL where the project has
a datum. Across the elements: `top` with `height`/`depth`/`thickness` and no `bottom` puts its bottom
that far under the top; `forms` takes `job-built` or `ply` for either (a footing's ply, a wall's or
column's job-built) and `none` for `earth`; `dowels` may be a list of one. `add_embed` sets anchor
rods (into an index, or at `east`, `north` and `top`; `install` `cast-in` or `post-installed`,
`adhesive`: an adhesive named alone into new concrete makes them post-installed);
`add_concrete_batch` places up to 50 elements in one save, all or none, "$0", "$1" naming earlier
ones in `on`, `against_item` and `dowels.into`, and `element: 'embed'` with add_embed's arguments
(`into: "$0"` or an index) for rods in the same save, with their takeoff together (extrudes too, and
`outline_from` / `path_from` from an underlay); `takeoff` gives the
project's table (`group_by` status, label or pour; `truck_m3`) as JSON and CSV. Every tool's
arguments may come as strings ("3", "[2,4]", '{"thickness":0.025}'): they're read as the schema has
them.

- `element`: `strip-footing` or `wall` along `points` (2 to 50, `loop: true` to close it), `slab`
  round `points` (3 to 50, no edges crossing), `pad-footing` or `column` at `east`, `north` and
  `heading`. Their sizes (`width`, `length`, `depth`, `thickness`, `height`, `diameter`, `section`),
  level (`bottom`; a slab's `soffit` or `soffit_height`), `on` (the `get_project` index of the
  footing a wall or column stands on, with the project's `version`), forms (`forms`, `tie`, `stud`,
  `waler`, `surface` A-B or C; a slab's `support`, `beams`, `reshores`, `buggies`), the pour (`rate`, `temp`, `cement`,
  `placement`), the concrete (`fc`, `exposure`, `code`) and `bars`, by element:
  - strip footing `{ size, count, top_count, cross: { size, spacing } }`;
  - pad `{ size, spacing, top_spacing }`;
  - wall `{ vertical: { size, spacing }, horizontal: { size, spacing }, curtains, dowels }`;
  - slab `{ bottom: { size, spacing }, top: { size, spacing } }`;
  - column `{ size, count, ties: { size, spacing, type }, lap_above }`.
- Anything that doesn't go with the element is refused, naming what does; a size in the other
  code's system is refused (`15M` with `code: 'aci'`), as are forms that don't suit (a tube on a
  square column), a wall whose path isn't within the footing it's `on`, and a stale `version` (one from
  before a change that did more than append).
- Stored as the editor saves it, labelled in turn by kind. The reply says what was placed and its
  level, the concrete to order (m³ and yd³), the form contact, the forms or shoring on level ground
  (a slab's shores from flat ground at its level), the rebar by size, any stops and warnings with
  their sources, the planning-aid words, and that the bar list is in the editor.
- `get_project` lists each pour's `element`, `label`, `size`, `volume` (m³, neat), `forms` (a slab's
  support), `stage`, `rebar_kg`, `code` (where it's `aci`), its `id` (where something stands on it),
  its `points` on the site, and `on` (its footing's index). `view_site` draws each light grey:
  strips and walls by their outline, pads and square columns as boxes, round columns as circles,
  slabs by their outline, numbered with their index and label.
- `status`: `existing` or `demo` (no `forms`, `bars`, pour or `against` with them; listed with their
  `status`, without forms, stage or rebar; drawn darker grey or red).
- `against`: face numbers (`[ 1, 4 ]`), `'all'`, or the `get_project` index of an existing structure
  or pour (with `version`): the faces lying on it within 25 mm on plan and sharing at least 10 mm
  of height with it (as the editor's button; refused, saying both levels, where they don't), cast
  against only as far up as it goes. Faces by number are cast against all the way up. A round
  column takes `'all'` only. The reply gives the contact less, and a single-sided wall's warning.
  Listed as `against`.
- `on` also takes existing work (an `add_existing` structure, or a pour with status existing), for
  any element but a slab: it stands on its top. Its dowels into it, and into existing work it's
  cast `against` by index, are drilled and epoxied: the reply gives each group's count, size, hole,
  embedment, lap and least edge distance, and any edge, spacing or embedment warning.
- `add_existing`: an outline (`points`) or a rectangle (`east`, `north`, `width`, `length`,
  `heading`) between `bottom` and `top` (or either with `height`; with none, 1 m on the ground;
  100 m tall at the most, a taller one refused),
  `label` (E1...), `colour`, `status` existing or demo. Listed with its `points`, `area`, `height`,
  `volume`, `bottom`, `top`; drawn its colour, demo red.
- The datum: `set_datum` (`el`, null to clear) or `create_project`'s `datum`. With one set,
  `get_project` gives `datum: { site_point_el }` and each level's EL beside it (`bottom_el`,
  `top_el`, `soffit_el`), and every level argument X takes `X_el` instead (`bottom_el`, `top_el`,
  `soffit_el`, `rim_el`, `invert_start_el`, `invert_end_el`, `finished_height_el`, a markup point's
  `up_el`): X = X_el minus the datum. Without one, an `_el` is refused.
- `move_item` moves and turns what follows the item with it (anchor rods set in it; columns and
  walls standing on a footing, and their rods), keeping where each stood on it, and says so ("P50
  (standing on it), AR50 (set in P50) moved with it."); `remove_items` removes them with it ("...
  went with it."). An ACI pour's reply gives its sizes in inches and feet ("a 15-3/4 in × 15-3/4 in
  column"), its bars by # size.
- `add_section`: a section line from `a` to `b` looking `left` or `right`; the reply says which pours
  and existing structures it cuts, and `get_project` lists the sections.

## The rules

| Where | Rule | Source |
| --- | --- | --- |
| Pressure | ACI 347's formulas, Cw, Cc, least and most, as above | ACI 347R-14 4.2.2 (CSA S269.3: verify it matches) |
| Sheathing | 3/4 in Plyform Class I: Fb 1930 psi, E 1,650,000 psi, rolling shear 72 psi; S 0.455 in³, I 0.199 in⁴, Ib/Q 7.187 in² per foot | APA V345 (verify) |
| 18.5 mm form ply | the same until checked | CSA O121, makers' data (verify) |
| Lumber | S-P-F No.1/No.2: Fb 875, Fv 135, E 1,400,000 psi; CD 1.25; CF 1.5 to 1.0 by size; Cr 1.15 for studs, not walers; no wet service CM (on purpose) | NDS Supplement Table 4A (verify); tool default |
| Three spans | M = w L² / 10, V = 0.6 w L on the clear span, L / 360 (class A/B surface) or L / 270 (class C) | ACI SP-4, APA; ACI 347R-14 surface classes |
| Spacing steps | studs, walers, ties as above | tool default (4 × 8 sheet modules, and 10 in studs) |
| Walers | bottom 0.15 m up, top within 0.3 m of the top | tool default |
| Ties | snap 10.0 kN, heavy snap 14.9, 1/2 in coil 26.7, 3/4 in she-bolt 40.0, 15 mm rod 90 | makers' data at ACI 347's factor of 2 (verify) |
| Hand-set panels | 0.61 m wide, 2.44 m with 1.22, 0.91 and 0.61 m to make up the height, 50 kPa, ties 0.61 × 0.61 m | makers' data (verify), tool default |
| Gang panels | 2.4 m wide, 2.7 + 1.2 m, 80 kPa, rods 0.9 × 1.2 m | makers' data (verify), tool default |
| Pipe braces | 60°, 2/3 up, 10 kN along; 1.46 kN/m or 0.72 kPa wind; at most 3 m, 0.3 m steps | ACI 347R-14 4.3; makers' data for the prop (verify) |
| Strongbacks | a double 2x6 at each brace | tool default |
| Low walls | 1.2 m and under: stakes and 2x4 kickers, no pipe braces | tool default |
| Footing boards | 2x8 / 2x10 / 2x12 by depth, two stacked to 0.6 m; stakes 1.2 m driven 0.45 m; spreaders 1.2 m; kickers past 0.3 m | tool default after ACI SP-4 |
| Exposure minimums | C-XL 50, C-1 35, C-2 32, C-3 30, C-4 25, F-1 30, F-2 25, S-1 35, S-2 32, S-3 30 MPa | CSA A23.1-19 Table 2 (verify) |
| Waste | 5 %, 10 % cast against earth | tool default |
| Ordering | up to 0.25 m³ | tool default (ready-mix batching) |
| Engineered forms | walls over 3 m: a note that an engineered design may be required | WorkSafeBC Part 20 (formwork and falsework); CSA S269.1 |
| Stripping | forms stay on until the concrete can stand and carry what's on it | CSA A23.1; the engineer's specification |
| Slab load | dead 24 kN/m³ × t (by density), forms 0.5, live 2.4 (3.6 buggies), at least 4.8 (6.0) kPa | ACI 347R-14 4.2.1; CSA S269.1 (verify) |
| Aluminium beams | joist 165 mm: M 7.0 kN·m, V 20 kN, EI 600 kN·m²; stringer 225 mm: M 14, V 35, EI 1700 | makers' data (verify against the supplier's span charts) |
| H20 beams | M 5.0 kN·m, V 11 kN, EI 450 kN·m², 200 mm | makers' data (verify) |
| Post shores | steel 20 kN, 1.8-3.0, 2.2-3.5, 2.6-4.0 m; aluminium 45 kN, 1.5-6.0 m | makers' data (verify) |
| Frames | 1.22 m wide, 1.83 / 1.22 / 0.91 m tall, 22 kN a leg, braced 2.13 m (1.52), jacks 0.05-0.45 m | makers' data (verify) |
| Shore grid | joists 12/16/24 in; stringers 0.9-3.0 m; shores 0.9-2.4 m; the most area per shore | ACI SP-4; tool default |
| Layout | lines and shores 0.3 m in, joists 0.1 m in; a line along an inside corner's edge; 2x10 sills under two shores | tool default |
| Drops | L / 6 each way, t / 4 deep, at least 0.1 m | ACI 318-19 8.2.4 (verify); CSA A23.3 13.2.5 |
| Mudsills | firm, level, compacted ground, checked for bearing | CSA S269.1; WorkSafeBC Part 20 (verify) |
| Lateral | shores braced both ways for the larger of 1.46 kN/m of edge and 2 % of the dead load | ACI 347R-14 4.3 |
| Slab edge | guardrails or other fall protection from 3 m | WorkSafeBC Part 11 (verify the section) |
| Falsework | designed by a professional engineer | WorkSafeBC Part 20 (formwork and falsework); CSA S269.1 |
| Reshores | up to one at each shore's place, levels below; how floors share the load, and the reshores' layout, the engineer's | ACI 347.2R-17 |
| Column clamps | 22 kN a side bar, each carrying half the face's load over the spacing, to 0.9 m; 6-24 in steps, at most 0.61 m | makers' data (verify); ACI SP-4 |
| Column steel forms | 100 kPa | makers' data (verify) |
| Fibre tubes | 6-48 in; check over 3.6 m tall or 1.2 m across | makers' data (verify) |
| Column braces | two at right angles, four over 4.5 m | ACI 347R-14 4.3; tool default |
| Slender columns | a note over 10 times the least side tall | tool default |
| Bars | 10M to 55M, #3 to #18: diameters, areas, kg/m | CSA G30.18; ASTM A615 |
| Soft conversions | 15M ↔ #5 and the rest above | tool default (the usual) |
| Stock lengths | 12 m; 40 ft | tool default |
| Cover | footings 75 mm all round; slabs and walls N 20, F/S 40, C 60; columns N 30, F/S 40, C 60; at least the bar (1.5 F/S, 2 C) | CSA A23.1-19 Table 17 (verify); ACI 318-19 Table 20.5.1.3.1 |
| Tension laps | class B, 1.3 ld, ld 0.45 k1 k2 k3 k4 fy / √f'c db (√f'c to 8 MPa); ACI fy ψt db / ( 25 or 20 √f'c ); k1 / ψt 1.3 over more than 300 mm of fresh concrete (a wall's horizontals always) | CSA A23.3-19 12.2.3, 12.2.4, 12.15; ACI 318-19 25.4.2.3, 25.4.2.5, 25.5.2 |
| Compression laps | 0.073 fy db, 300 mm; ACI 0.0005 fy db, 12 in | CSA A23.3-19 12.16; ACI 318-19 25.5.5 |
| Hooked dowels | 100 db / √f'c × fy / 400, × 0.7 confined, 8 db and 150 mm | CSA A23.3-19 12.5; ACI 318-19 25.4.3 (318-14's form, verify) |
| Compression development | 0.24 fy db / √f'c, 0.044 fy db | CSA A23.3-19 12.3; ACI 318-19 25.4.9 |
| Clear spacing, least | 1.4 db, 1.4 × aggregate, 30 mm; ACI 1 in, db, 4/3 × aggregate (columns 1.5 in, 1.5 db) | CSA A23.1-19 6.6.5.2; ACI 318-19 25.2 |
| Spacing, most | 3 h or 500 mm; ACI 18 in | CSA A23.3-19 7.4.1.2, 14.1.8 (verify); ACI 318-19 7.7.2.3, 11.7.2.1 |
| Least steel | slabs and footings 0.002 (ACI 0.0018); walls 0.0015 vertical, 0.002 horizontal (ACI 0.0012 / 0.0020, 0.0015 / 0.0025 over #5); columns 1 % | CSA A23.3-19 7.8.1, 14.1.8, 10.9 (verify); ACI 318-19 7.6.1, 11.6.1, 10.6.1 |
| Most column steel | 8 %, 4 % lapped (a note) | CSA A23.3-19 10.9; ACI 318-19 10.6.1 |
| Two curtains | walls over 210 mm (10 in) | CSA A23.3-19 14.1.8 (verify); ACI 318-19 11.7.2.3 |
| Column bars | 4 at least, 6 round | CSA A23.3-19 10.9; ACI 318-19 10.7.3.1 |
| Ties | CSA at least 30 % of the largest bar (10M to 35M, 15M for 45M, 20M for 55M); ACI #3, #4 for #11 and up; 16 db, 48 tie db, least side; crossties within 150 mm (6 in), their 90° end a 6 db tie hook | CSA A23.3-19 7.6.5; ACI 318-19 25.7.2, 25.3.2 |
| Spirals | clear pitch 25-75 mm (1-3 in); 1.5 extra turns at each end | CSA A23.3-19 7.6.4; ACI 318-19 25.7.3 |
| Circular ties | lapped 150 mm (6 in), hooked | ACI 318-19 25.7.2.4 (CSA the same, verify) |
| Chairs | about 1 m apart both ways; footings on concrete blocks | tool default after CRSI Placing Reinforcing Bars |
| Hatched sheets | over 4000 bars in a pour | tool default |
| Against | a face lies on existing work within 25 mm (its quarter, middle and three-quarter points) | tool default |
| Single-sided forms | a wall formed one side only: no ties, braced back to an engineer's design | ACI 347R-14; WorkSafeBC Part 20; CSA S269.1 |
| Adhesive dowel holes | 10M 14, 15M 20, 20M 25, 25M 32, 30M 38, 35M 44, 45M 57, 55M 70 mm; #3 1/2 to #18 2-3/4 in | typical; verify against the adhesive maker's ESR / CCMC data |
| Adhesive dowel embedment | 15 db, to 25 mm (CSA) or 1 in (ACI) | typical; verify against the adhesive maker's ESR / CCMC data |
| Adhesive dowel edge and spacing | at least 6 db and 75 mm | ACI 318-19 17.9 (verify); the maker's data |
| Demo haul | 2.4 t/m³ | tool default |

### WorkSafeBC and CSA

- **WorkSafeBC OHS Regulation Part 20**, its formwork and falsework sections: forms and falsework
  designed and built to carry the loads on them, and to a professional engineer's design where the
  Regulation calls for one. The checks say "WorkSafeBC Part 20 (formwork and falsework)" until the
  clause numbers have been read and quoted (see To check).
- **CSA S269.1** (falsework and formwork) and **CSA S269.3** (concrete formwork): the design of
  forms, their loads and pressure.
- **CSA A23.1** (concrete materials and methods): exposure classes (Table 1), the least strength
  for each (Table 2), cover (Table 17).
- **CSA A23.3** (design of concrete structures): development, laps and hooks (clause 12), least
  steel (7.8, 10.9, 14.1.8), ties and spirals (7.6). **CSA G30.18**: the bars. The RSIC Manual of
  Standard Practice (Canada): detailing and bar lists.
- **US equivalents:** ACI 347R (formwork, its pressure formulas used here), ACI SP-4 (Formwork for
  Concrete), APA V345 (Plyform), the NDS Supplement (lumber), ACI 318-19 (cover, development, laps,
  hooks, least steel, ties), ASTM A615 (# bars), ACI SP-66 / ACI 315 (detailing) and the CRSI Manual
  of Standard Practice (placing, chairs).

### To check

Figures used as the plan gave them, to be checked against the source's own table:

- APA V345's Plyform Class I values and section properties; the 18.5 mm CSA O121 form ply's.
- NDS Supplement Table 4A's S-P-F values and size factors.
- Each tie's safe working load (the supplier's data sheet), and the hand-set panel tie's 22 kN.
- The hand-set and gang panels' ratings and tie patterns (the supplier's).
- The pipe brace's 10 kN along it (the supplier's prop data).
- CSA A23.1 Table 2's least strengths, and whether CSA S269.3's pressure matches ACI 347's.
- WorkSafeBC Part 20's formwork and falsework clause numbers, and when an engineered design is
  required.
- The aluminium joists' and stringers', H20 beams', post shores', frames' and jacks' figures (the
  supplier's span charts and load tables), the column clamp's 22 kN and the steel column forms'
  100 kPa; the fibre tubes' sizes and pour rate limits.
- CSA S269.1's construction loads (ACI 347's are used), ACI 318-19 8.2.4's drop panel size (and
  A23.3 13.2.5), WorkSafeBC Part 11's fall protection height and Part 20's mudsill clauses.
- Rebar figures (`src/rebar-sizes.js`): CSA A23.1 Table 16's hook and bend figures and Table 17's
  cover; ACI 318-19's hooked development (318-14's form is used).
- The bar list's shape codes (`SHAPE_CODES` in `src/rebar-design.js`): every one is blank until
  it's read off the RSIC Manual of Standard Practice's and ACI SP-66's bar bending figures (the
  list and CSV leave the Code column out meanwhile). Straight, L (90° hook), U (hairpin), closed tie,
  crosstie (135°/90°), hoop and spiral are the shapes to fill.
- CSA A23.1 Table 16's 90° tie hook on 10M and 15M (6 db, the 75 mm floor taken from ACI's 3 in).
- CSA A23.3-19 14.1.8's two-curtain thickness (210 mm) and its least wall steel, 7.4.1.2's most
  spacing and 7.8.1's least slab steel; the circular ties' 150 mm overlap in CSA's terms.
- The column dowels' hook direction (out from the column here) and the wall dowels' (across the
  footing, or along a narrow one): the engineer's drawings say which.
- The adhesive dowels' holes, 15 db embedment and 6 db edge distance and spacing against an
  adhesive maker's evaluation report (ICC-ES ESR, CCMC), and ACI 318-19 17.9's clause numbers; the
  CSA A23.3 Annex D equivalents.

## For developers

- **Pure modules** (no three.js, no DOM; the Worker and the Node tests import them):
  - `src/concrete-sizes.js`: units, f'c, exposure classes, Plyform and lumber from their published
    figures (`lumberMember`), ties, panels, braces, footing boards, slab beams, shores, frames,
    clamps, tubes, `STEPS`, `spanLimit` and `stepDown`.
  - `src/form-pressure.js`: `formPressure`, `maxRate`, `CEMENTS`, `PLACEMENTS`.
  - `src/rebar-sizes.js`: bars in both systems, `softConvert`, hooks and bends, `coverFor`,
    `developmentLength`, `lapLength`, `compressionLap`, `hookEmbedment`, `compressionDevelopment`,
    `clearSpacing` (Section 3 places the bars).
  - `src/concrete-design.js`: `FOOTING`, `WALL`, `SLAB`, `COLUMN`, params (`defaultsFor`,
    `normaliseFooting`, `saveFooting`, `normaliseWall`, `saveWall`, `normaliseSlab`, `saveSlab`,
    `normaliseColumn`, `saveColumn`, `nextLabel`), `stripOutline`, `columnOutline`, `dropOutline`,
    `pourShape`, `pourLevels`, `concreteOrder`, `standsOn`, `footingUnder`, `padUnder`,
    `columnsUnder`, `dropsAtColumns`, `pourFlags`.
  - `src/falsework-design.js`: `slabFalsework( params, shape, levels, groundAt, { columns } )`,
    `slabLoad`, `slabGrid`, `frameGrid`, `frameStack`, `shoresOf`. Its members: `deck`, `joist`,
    `stringer`, `shore`, `sill`, `frame`, `crossbrace`, `jack`, `edge`, `bracket`, `reshore` (y up
    from the soffit, so the shores reach down below zero).
  - `src/formwork-design.js`: `wallForms`, `footingForms`, `columnForms`, `clampRows`,
    `jobBuiltSpacing`, `braceSpacing`, `walerRows`, `boardStack`. A plan is `{ system, label, pressure, spacing, members, quantities,
    contact, summary, flags }`; `members` are in the pour's frame ([ u, v ] on plan, y up from its
    bottom): `ply`, `stud`, `waler`, `tie`, `kicker` (a foot cleat, or with `from` and `to` a
    diagonal), `stake`, `cleat`, `spreader`, `board`, `strongback`, `brace`, `panel`, and a
    column's `clamp` (a yoke with `yoke`), `tube` and `roundForm`.
- **Drawing:** `src/concrete-models.js` (each member at real size, merged per paint with
  `shoring-models.js`'s `Parts`; `FORM_PAINT`; the pour extruded from its outline; tie holes),
  `src/formwork-runs.js` (`buildForms`).
- **Editor:** `src/concrete.js` (`setUpConcrete`, set up by `src/earthworks.js` after the manholes):
  the kinds, tools, P panels, stages, the Formwork row and the links. A slab's shores read the
  ground under each from `terrain.surfaceAt` (dug or not), refreshed when the terrain changes or a
  column under it is placed, moved or taken away; its reshores are a mesh group of their own,
  `reshores`, shown once it's stripped, and its content has `userData.falsework` (`{ shores, frames,
  legs, reshores, grid, load }`). `window.twin.concrete` has
  `designOf( entry )` (`{ shape, levels, plan, order, flags, footing, rebar }`), `fit`, `byId`, `isPour` and
  `formsShown`. Each pour's content has `userData.forms` (`{ system, counts, quantities, spacing,
  pressure }`) and its meshes are named `forms` and `concrete`.
- **Saved** as any kind is: its points always (or a pad's shape), every other key only where it
  differs from what its absence means (`defaultsFor`). A wall on a footing saves `levelBy:
  'footing'` and `on` (the footing's id, `models.idOf`), as a column on a pad does. A slab saves its
  outline's points (closed, its first not repeated) and its drops only where it has some
  (`[ u, v, width, length, depth ]`); a square or round column's length isn't saved (it's its width),
  nor a round one's `tube`. A footing's, wall's or column's `surface` (`A-B`, a footing's `C`) saves
  only where it's changed, so pours saved before it load and save as they did. `SAVED` and `SAVED_2` in `scripts/test-concrete.mjs` pin the format byte
  for byte; `scripts/test-concrete-saved.json` is their copy the UI suite places in a page.
- **Rebar:** `src/rebar-design.js` (pure): `pourRebar( kind, params, shape, levels, { on } )` gives
  `{ bars: [ { mark, size, shape, legs, length, count, where, wheres, runs } ], chairs, covers, laps,
  topLaps, compression, mass, total, count, sheet, code, flags }`, each bar's `runs` its centrelines
  in the drawing's frame (x = u, y up from the pour's bottom, z = -v) and each chair `[ x, y0, z, y1
  ]`; `on` is the footing it stands on (`{ params }`). `rebarFlags`, `barList( plan, label )`,
  `barTotals`, `projectBarList`, `barListCsv`, `lengthText`, `feetInches`, `curtainsOf`,
  `tieSpacingMost`, `spiralPitch`, `cageBars`, `heldBars`, `clipLine`, `stockPieces`, `spread`,
  `SHAPE_CODES`. The bars' keys in each kind's params (`longSize`, `longCount`, `crossSize`,
  `crossAt`, `topCount`, `matSize`, `matAt`, `topMatAt`; `vertSize`, `vertAt`, `horizSize`,
  `horizAt`, `curtains`, `dowels`; `botSize`, `botAt`, `topSize`, `topAt`; `barCount`, `barSize`,
  `tieSize`, `tieAt`, `tieType`, `lapAbove`) save only where set, so `SAVED` and `SAVED_2` still
  round-trip; their default sizes are the code's (`softConvert`). Drawn by `src/rebar-runs.js`
  (`buildRebar`, with `concrete-models.js`'s `bar` and `chair` and `FORM_PAINT.rebar`) in a mesh
  group named `rebar`, its content's `userData.rebar` `{ marks, count, total, chairs, sheet }`.
  The card is `src/bar-list-card.js` (`setUpBarListCard`), styled in `src/concrete.css`.
  `window.twin.concrete` adds `barCard` (its `open`, `refresh`, `csv`) and `barsShown`, and
  `designOf( entry )` adds `rebar`.
- **Existing work:** `src/existing-design.js` (`EXISTING` = `existing-structure`, `normaliseExisting`,
  `saveExisting`, `existingShape`, `existingLevels`, `rectangleOutline`, `existingNotes`), drawn and
  edited by `src/existing.js` (`setUpExisting`: the kind, the tool, `structures`, `levelsOf`); a
  pour's `status` (`STATUSES`, `isExisting`, `existingPlan`, `existingFlags` in
  `concrete-design.js`); `src/against-design.js` (`pourFaces`, `againstFaces`, `applyAgainst`,
  `facesTouching`, `facesWords`; `againstOf` in `concrete-design.js`); `src/dowel-design.js`
  (`epoxyDowels`, `withDowels`, `holeOf`, `embedmentOf`, `leastEdge`, `leastSpacing`); the datum
  `src/datum.js` (`normaliseDatum`, `saveDatum`, `elevationText`) and `src/datum-setting.js` (the
  Show panel's input, the `datum` layout extra; `window.twin.datum`). New keys save only where set:
  `status`, `against`, `dowelSize`, `dowelAt`, a footing's `on` and `dowelGrid`. `designOf( entry )`'s `rebar` has
  `dowels` (the groups) where there are some, and its plan `against` and `oneSided`. Sections take
  `concrete` and `datum` in their sources (`site-section.js` `polygonSpans`, `levelText( y, datum )`).
- **Claude:** `worker/drive/mcp.js`'s `add_concrete` (`addConcrete`, `pourBars`, `pourSaid`) and
  `get_project`'s and `view_site`'s pours (`pourOut`, `pourShapeOn`), using the same pure modules;
  the Worker bundle has no three.js.
- **Tests:** `npm run test:concrete` and `npm run test:rebar` (Node: the bars where they go, every
  bar inside the concrete with its cover, the bar list and its CSV, the checks), `npm run
  test:concrete-ui` (Playwright, `TEST_VITE_PORT`, `TEST_SCREENSHOTS=<folder>` for pictures: the
  bars drawn where planned, the stages and the Rebar row, the bar list card and its CSV, switching
  to ACI, the checks in the P panel) and `npm run test:build-mcp` (`add_concrete`, `get_project`'s
  pours and `view_site`; building on existing concrete: status, `add_existing`, `set_datum` and the
  `_el` arguments, `against`, the epoxied dowels, `add_section`). `npm run test:existing` (Node: the
  status, existing structures, the datum, faces against, the dowels, a section through them) and
  `npm run test:existing-ui` (Playwright, `TEST_SCREENSHOTS`: the datum typed in, the Existing
  structure tool, a block cast against an existing L and dowelled in, a demo pedestal, an existing
  pour's P panel, a column on existing work, a section in EL, saved and reloaded).
