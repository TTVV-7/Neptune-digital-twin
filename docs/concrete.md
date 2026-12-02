# Concrete: footings, walls, slabs and columns with their forms

The **Footing**, **Wall**, **Slab** and **Column** tools place concrete pours drawn at real size
with the forms and falsework a crew would build for them: lumber side boards on stakes, job-built
ply forms with studs, double walers, ties, kickers and pipe braces, hand-set and gang panels; a
slab's ply deck on joists and stringers in the heads of post shores or on frame towers, each on a
mudsill on the ground under it, with reshores; a column's ply with stiffeners and clamps, steel
forms or a fibre tube. Each pour's P panel says what it takes: the concrete to order, the form
contact area, the members, shores and clamps, the pressure or load they're laid out for, and the
checks that apply, each with its source. The bars in all of them come next (see
[Coming next](#coming-next)).

**This is a planning aid, not a design.** Nothing here sizes a footing for bearing, a wall or slab
for its loads or a column for its axial load. The forms are laid out from typical capacities and the standard three-span checks; the
formwork and falsework actually built are to a professional engineer's design where WorkSafeBC
Part 20 and CSA S269.1 require one, and to the supplier's data for ties, panels and braces. Every
P panel says so under **Notes**.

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

The points are dragged, added (the plus between two) and taken out (double-click) with the same
handles as a trench's; a column's are a rectangle's corners, or a round one's radius. A pour sits on the lowest ground under it, so one drawn in a dug pit or
trench sits on its floor, and follows the ground when it's dug or filled.

### Stages and the Show panel

Each pour shows one stage, picked in **View → show**: **bars only** (no forms, no concrete: the
bars come in a later section), **formed, bars in** (the forms: the default), **poured, forms on**
(forms and concrete) and **stripped** (the concrete only, with the ties' patched holes in its
faces, and a slab's reshores under it). The Show panel's **Formwork** row hides every pour's forms at once. Forms and concrete show
outside build mode too; the pour's outline and see-through cap only in build mode.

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
- **reshores:** how many, at the shores' grid, when levels below are reshored

For the 400 mm square column 3 m tall: **pressure** 70.6 kPa (1,475 psf): the full liquid head,
3.00 m (ACI 347); **formwork** Job-built ply with column clamps: Plyform with 3 stiffeners a face
(2x4 on edge), 6 column clamps from 18 in apart at the foot (12.3 kN a side at most, of 22), 2
sheets, 2 pipe braces.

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
L / 360. The sheathing's span sets the studs; each stud carries the pressure over its spacing, and
its span sets the walers; each double waler carries the pressure over the waler spacing, and the
smaller of its span and a tie's safe load over that load sets the ties. Each spacing is rounded down
to the steps forms are laid out in (studs 8, 10, 12, 16, 24 in; walers 12, 18, 24, 30, 36 in; ties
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

- **Hand-set aluminium panels:** 0.61 m (2 ft) wide, 2.44 and 1.22 m tall, stacked to the height
  (2.44 + 1.22 for 3.6 m), the widest that fit with a filler at each end; ties at every joint
  between panels, every 0.61 m up. Rated **50 kPa**.
- **Crane-set gang panels:** steel-framed with a ply face, 2.4 m wide, 2.7 and 1.2 m tall; 15 mm
  tie rods every 0.9 m along and 1.2 m up. Rated **80 kPa**.
- Past its rating, a **Stop** with the fastest pour it takes: "63.7 kPa at 2.0 m/h is over the
  panels' 50 kPa: pour no faster than 1.5 m/h, or use gang forms."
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
once it's stripped (the levels below aren't drawn). **On grade:** 2x edge boards on stakes round the
outline, as a footing's side boards, no deck or shores.

### Column forms

- **Job-built ply** (square or rectangular): Plyform on four faces (two running past the others'
  edges), 2x4 stiffeners on edge on each face no further apart than the ply spans at the pressure,
  at least two a face (400 mm at 70.6 kPa: three, 0.2 m apart), and steel **column clamps** up it:
  the first 0.15 m up, each next at the smaller of the stiffeners' span and what keeps a clamp
  within 22 kN a side bar, both at the pressure where the one below is, rounded down to 6, 8, 12,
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

## The rules

| Where | Rule | Source |
| --- | --- | --- |
| Pressure | ACI 347's formulas, Cw, Cc, least and most, as above | ACI 347R-14 4.2.2 (CSA S269.3: verify it matches) |
| Sheathing | 3/4 in Plyform Class I: Fb 1930 psi, E 1,650,000 psi, rolling shear 72 psi; S 0.455 in³, I 0.199 in⁴, Ib/Q 7.187 in² per foot | APA V345 (verify) |
| 18.5 mm form ply | the same until checked | CSA O121, makers' data (verify) |
| Lumber | S-P-F No.1/No.2: Fb 875, Fv 135, E 1,400,000 psi; CD 1.25; CF 1.5 to 1.0 by size; Cr 1.15 for studs, not walers | NDS Supplement Table 4A (verify) |
| Three spans | M = w L² / 10, V = 0.6 w L on the clear span, L / 360 | ACI SP-4, APA |
| Spacing steps | studs, walers, ties as above | tool default (4 × 8 sheet modules) |
| Walers | bottom 0.15 m up, top within 0.3 m of the top | tool default |
| Ties | snap 10.0 kN, heavy snap 14.9, 1/2 in coil 26.7, 3/4 in she-bolt 40.0, 15 mm rod 90 | makers' data at ACI 347's factor of 2 (verify) |
| Hand-set panels | 0.61 m wide, 2.44 + 1.22 m, 50 kPa, ties 0.61 × 0.61 m | makers' data (verify), tool default |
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
| Reshores | at the shores' grid, levels below; how floors share the load is the engineer's | ACI 347.2R-17 |
| Column clamps | 22 kN a side bar, to 0.9 m; 6-24 in steps, at most 0.61 m | makers' data (verify); ACI SP-4 |
| Column steel forms | 100 kPa | makers' data (verify) |
| Fibre tubes | 6-48 in; check over 3.6 m tall or 1.2 m across | makers' data (verify) |
| Column braces | two at right angles, four over 4.5 m | ACI 347R-14 4.3; tool default |
| Slender columns | a note over 10 times the least side tall | tool default |

### WorkSafeBC and CSA

- **WorkSafeBC OHS Regulation Part 20**, its formwork and falsework sections: forms and falsework
  designed and built to carry the loads on them, and to a professional engineer's design where the
  Regulation calls for one. The checks say "WorkSafeBC Part 20 (formwork and falsework)" until the
  clause numbers have been read and quoted (see To check).
- **CSA S269.1** (falsework and formwork) and **CSA S269.3** (concrete formwork): the design of
  forms, their loads and pressure.
- **CSA A23.1** (concrete materials and methods): exposure classes (Table 1), the least strength
  for each (Table 2), cover (Table 17).
- **US equivalents:** ACI 347R (formwork, its pressure formulas used here), ACI SP-4 (Formwork for
  Concrete), APA V345 (Plyform), the NDS Supplement (lumber), ACI 318 (cover and bars, later).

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
- Rebar figures (`src/rebar-sizes.js`, used from Section 3): CSA A23.1 Table 16's hook and bend
  figures and Table 17's cover; ACI 318-19's hooked development (318-14's form is used).

## Coming next

The bars in every pour (mats, dowels, ties and stirrups) with cover checks and a bar list with
mass; and Claude's `add_concrete`. The saved format below takes their keys without changing what's
saved now.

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
  `designOf( entry )` (`{ shape, levels, plan, order, flags, footing }`), `fit`, `byId`, `isPour` and
  `formsShown`. Each pour's content has `userData.forms` (`{ system, counts, quantities, spacing,
  pressure }`) and its meshes are named `forms` and `concrete`.
- **Saved** as any kind is: its points always (or a pad's shape), every other key only where it
  differs from what its absence means (`defaultsFor`). A wall on a footing saves `levelBy:
  'footing'` and `on` (the footing's id, `models.idOf`), as a column on a pad does. A slab saves its
  outline's points (closed, its first not repeated) and its drops only where it has some
  (`[ u, v, width, length, depth ]`); a square or round column's length isn't saved (it's its width),
  nor a round one's `tube`. `SAVED` and `SAVED_2` in `scripts/test-concrete.mjs` pin the format byte
  for byte; `scripts/test-concrete-saved.json` is their copy the UI suite places in a page.
- **Tests:** `npm run test:concrete` and `npm run test:rebar` (Node), `npm run test:concrete-ui`
  (Playwright, `TEST_VITE_PORT`, `TEST_SCREENSHOTS=<folder>` for pictures).
