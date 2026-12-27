# Neptune Terminals digital twin

A web app you can walk around in. It shows Neptune Terminals in North Vancouver using
Google's photorealistic 3D map, and you can drop your own detailed models on top of it.

- **Base layer:** [Google Photorealistic 3D Tiles](https://developers.google.com/maps/documentation/tile/3d-tiles),
  streamed with [3d-tiles-renderer](https://github.com/NASA-AMMOS/3DTilesRendererJS) and three.js.
  It covers the whole terminal, the berths, Burrard Inlet and the North Shore mountains.
- **Your models:** any `.glb` / `.gltf` file, placed by east/north metres from the terminal centre.
- **Controls:** first-person walking with gravity and collisions, or flying. Walls, buildings and
  models stop you either way, with a small bounce, and the view turns along a wall you hit head-on.
- **Site planning:** a library of vehicles, construction equipment and site pieces at real scale,
  laydown areas, excavations and stockpiles with volumes, and machines you can drive.
- **Accounts (optional):** sign in with Google to keep layouts in your account and share them by link,
  hosted on Cloudflare or Vercel.
- **Premium (work in progress, off until set up):** a Pro equipment pack bought once with Stripe.

The same repository also holds a second app, **[World Drive](#world-drive-worlddriveapp)**: it
opens on the Solar System, where you pick the Moon, Mars, the asteroids Vesta and Ceres (built from
real spacecraft maps, with real named places to discover) or the Earth, anywhere on it from a globe,
and drive it, with others on every one.

The step-by-step plan, with prompts you can paste to Claude, is in [docs/ROADMAP.md](docs/ROADMAP.md).

## Quick start

You need [Node.js](https://nodejs.org) 20.19+ or 22.12+ (the current LTS is fine).

```bash
npm install
```

```bash
npm run dev
```

Open the URL it prints, usually http://localhost:5173. Paste your Google API key when asked,
or click **Continue without Google tiles** to try the controls on flat ground.

To skip the prompt each time, give the app the key through an environment variable named
`GOOGLE_MAPS_API_KEY` (also accepted: `GOOGLE_API`, `VITE_GOOGLE_MAPS_API_KEY`; case doesn't
matter). Either put it in `.env.local` (copy `.env.example`), or set it in your shell or cloud
environment. `npm run dev` and `npm run build` read it when they start. `npm run build` embeds the
key in the built site, so only use a Maps key restricted to your site (see below).

A key pasted into the app is saved in that browser and wins over the environment key it replaced.
If the environment key changes later, the new environment key wins. **H → Change Google API key**
always brings the prompt back.

## Getting a Google API key

1. Go to the [Google Cloud console](https://console.cloud.google.com/) and create a project.
2. Turn on billing. The Map Tiles API has a monthly free allowance, but it still needs a billing account.
   Set a budget alert while you're there.
3. Open **APIs & Services → Library**, search for **Map Tiles API** and enable it.
4. Open **APIs & Services → Credentials → Create credentials → API key**.
5. Restrict the key: under *API restrictions* allow only **Map Tiles API**. Under *Website restrictions*
   add `http://localhost:5173/*` and, later, your hosting site's **origin** with `/*`, for example
   `https://yourname.github.io/*`. Browsers only send the origin to Google, so a restriction that
   includes a path (such as `https://yourname.github.io/neptune-twin/*`) will block the tiles.

The key ends up in the browser, so restricting it is what keeps it safe.

## Controls

The **Controls** panel in the bottom right shows the keys and mouse moves for what you're doing right
now (walking, flying, the library, placing, drawing an area, a selected item, driving, digging) and
changes as you do. Fold it away with its arrow; it stays as a small **Controls** button, and the app
remembers which you chose. On a phone it starts as the button. Above it, the **Show** panel hides
things and switches between before and after (see [Showing and hiding](#showing-and-hiding-the-show-panel)).
**H** (or **All controls** in the panel) shows the full list:

| Moving | |
| --- | --- |
| W A S D / arrows | Move |
| Shift | Run (walk) / faster (fly) |
| F | Switch between walking and flying |
| C | Walking: third person (behind the worker you walk as) or first person (through his eyes) |
| Space | Jump (walk) / up (fly) |
| E / Q | Up / down (fly); C also goes down |
| Wheel | Zoom toward the point under the cursor, or away from it; Shift for bigger steps. A trackpad's pinch zooms too |
| G | Ghost: walk and fly through walls and buildings, to look inside; G again to bump into them |
| U | See underground: Google's ground cut away over your own models, to look and walk down into them; U again to put it back (see [Models under the ground](#models-under-the-ground)) |
| T | Turn the view along walls you run into: on / off |

| Looking | |
| --- | --- |
| Click the map | Capture the mouse to look around (Esc frees it) |
| Right-drag | Look around without capturing the mouse |

| Building | |
| --- | --- |
| L | Library: place vehicles, equipment and site pieces |
| Click a card, then the ground | Place it; Shift+click places another |
| Drag a card onto the map | Place it there |
| R or the wheel | Turn the item you're placing |
| Tools (top of the library) | Laydown area, Excavation, Stockpile, Flatten area: drag a rectangle, or click for the usual size. Fill in: drag over an excavator's digging to put the ground back (**Fill in digging**, beside Clear, puts all of it back) |
| Row (on a card) | Row: draw a line to place many. Click points on the ground, double-click or Enter to finish, or click the first point to close a loop; drag for a straight row. Backspace takes a point back (see [Rows](#rows-many-of-an-item-along-a-line)) |
| Dots on a selected row | Drag one to move that point; drag or click a plus to add one; double-click a dot to take it out |
| Click a placed item | Select it; drag it to move it |
| Round handle | Drag to rotate the selected item; Shift snaps to 15° |
| Square handles | On an area, excavation or stockpile: drag to resize; Shift for any size |
| Arrow in a pit | Drag down to dig deeper, up for shallower |
| P on a pit | Its sides sloped, stepped or shored (the whole pit or each side), support levels, dig stage; **Section across** / **Section along** cuts through it (Esc closes the section) |
| Toolbar | The buttons over the selected item: rotate, size (type it in), drive, row (more of it along a line), break apart (a row), edit, lock, hide, delete |
| Ctrl/Cmd+L | Lock what's selected so it can't be moved, turned, resized, changed or deleted by accident (it's outlined red); again to unlock. Also Lock on the toolbar and the edit bar |
| R / Shift+R | Turn the selected item 15° |
| Delete | Remove the selected item (Undo for 5 seconds) |
| Esc | Cancel placing or drawing / deselect |
| P | Placement panel: exact position, heading and size |

| Driving | |
| --- | --- |
| V | Drive the selected or nearest (within 25 m) vehicle or machine, or a new pickup |
| W / S | Gas / brake (hold S to reverse) |
| A / D | Steer |
| Shift | Boost |
| Space | Hop |
| R | Stuck? Back on the ground a few metres ahead, upright |
| C | Chase or driver's-seat camera |
| Wheel | Chase camera nearer or farther |
| V or Esc | Get out |

| Excavator | |
| --- | --- |
| Space or hold the mouse button | Dig |
| Q / E | Swing |
| R / F or the wheel | Reach |
| X | Dump side |
| W A S D | Drive the tracks |
| C | Operator camera |
| V or Esc | Get out |

| Showing | |
| --- | --- |
| B | Before / after: the site as Google captured it (nothing flattened, dug, piled or placed), or with your changes |
| Show panel | Above the Controls (an eye when folded): hide flatten areas, excavations, stockpiles, laydown areas, shoring in pits, tieback no-dig zones, the cut & fill sides round flatten areas, labels, or a whole category such as Vehicles |
| Hide (toolbar) | Hide just the selected item; the Show panel lists it to show again |

| Other | |
| --- | --- |
| H | Help: all the controls |

The wheel zooms like Google Earth: each notch flies a quarter of the way to the point under the
cursor (half with Shift), or back by a third, gliding there in a moment; close to the ground a notch
still moves at least a metre. Zooming while walking switches to flying. Zooming out always climbs, at
least 20° (`minClimb`), tipping the view down to keep the point under the cursor, so from the ground
it rises instead of backing into what's behind you. It stops 1 m short of the
ground, buildings and your models, like flying does (unless ghost is on). Flying gets faster with
height above the ground: as before below 20 m, 16 times faster at 500 m and 30 times at 1 km, so from
up high you cross the terminal in seconds. `ZOOM` and `flyHeight` in [src/config.js](src/config.js)
tune both.

Walk or fly up to a vehicle or machine and a prompt near the bottom says **Press V to drive** it, with
a **Drive** button; the status readout top left always says what V will do.

You start flying over Burrard Inlet, looking north at the terminal. Fly in over the terminal with **W**,
then press **F** to drop to the ground and walk. If you press F over the water you'll stand on the water.

Flying keeps 1 m clear of Google's buildings, the ground and your models, and glides along them
when you meet them at a shallow angle. Fly or run into a wall square on and you bounce back off it,
harder the faster you were going, and the view turns to look along the wall (to whichever side is
nearer where you were looking) instead of into it. In a corner it turns toward the open side, and
it stays put where both ways are shut in or drop away, such as at a site trailer's door. Moving the
mouse during the turn takes the view back. **T** stops the turning (`autoTurn` in `PLAYER` in
[src/config.js](src/config.js) sets it for good, with `flyRadius` for the clearance and `bounce` for
how hard you bounce), and **G** (ghost) lets you through walls on purpose, e.g. to look inside a
building; the status top left says when it's on.

### Walking as a construction worker

Walking (**F**), you're a construction worker in a hard hat and hi-vis vest (hi3D models): **K**
changes who, between the *Foreman* (jeans, arms at his sides) and the *Labourer* (hoodie, cargo
pants, forearms held out in front), remembered in your browser. In
**third person** the camera follows behind him and over his right shoulder: he turns to face the way
he walks, his legs and arms swing in step (further when running with Shift), his knees come up when
he jumps, and the camera comes in closer when a wall or the ground is behind him, so it works down
C32 and the gallery. **C** switches to **first person**, from his eyes: look down and you see your
boots. The choice is remembered in your browser; flying and driving are as before.

The model is one mesh with no skeleton: `src/player.js` gives it one as it loads (hips, spine,
chest, head, thighs, shins, upper arms and forearms), weighting each part of the body to its bones
by where it is, and walks it. To add another person (standing, facing +z), make the model and
add a line to `CHARACTERS` at the top of `src/player.js`:

```bash
node scripts/add-player-model.mjs path/to/person.glb --height 1.88 --out public/models/player-worker-3.glb
```

A character holding its forearms out in front (as the Labourer does) says so with `forward` there,
and one whose body stands back of its feet with `z`.

That makes it about 40,000 triangles with 2048 px WebP textures (the hi3D export was 2 million and
48 MB; this is 1 MB), stands it on its feet at the height given, and writes
`public/models/player-worker.glb` (or `--out`), centred between its feet. If its joints aren't where a typical person's are, `JOINTS` at
the top of `src/player.js` moves them (shares of the height).

## Adding your own model

1. Export or convert the model to **.glb** (see below).
2. Drag the file onto the page. It appears 20 m in front of you, sitting on the ground. For a `.gltf`
   saved as separate files, drag it together with its `.bin` and texture files (and later copy them
   all into `public/models/`).
3. Press **P**. Line the model up with the Google mesh using *east*, *north*, *heading* and *scale*,
   or walk to where it belongs and click **Move to where I am**.
4. Click **Copy config**, copy the file into `public/models/`, and paste the entry into `MODELS` in
   [src/config.js](src/config.js). It will now load every time.

### Models under the ground

Part of a model can lie below Google's ground: a tunnel, a basement, a pit. Google's mesh is a
surface, so from inside the model it would show through the floor and walls and stop you walking.
While you're inside one of your own models (dropped in or in `MODELS`; not library items or
earthworks) and below Google's ground there, Google's mesh is cut away over the model's footprint:
not drawn, and you walk and fly through where it was. The status readout says so. Above the
ground again, it comes back.

To get in, fly (**F**) with ghost on (**G**) down through the ground into the model, then **F** to
walk inside it. **U** (see underground) cuts Google's ground away over all your models wherever you
are, to look down into them from above, or to walk in through an opening. It's cut away only over
a model's solid parts, each part on its own (for the B2D2 model: the gallery, the pit and C32), so
the asphalt and yards round them stay; see-through parts that you can walk through (a building
shell, conveyors) don't cut it. Snapping a model to the ground still uses Google's ground as it is,
so cutting it away doesn't move the model.

The **Show** panel has the same with a tap, plus two more, remembered in your browser:

- **Ground over your models**: eye off is the same as **U**.
- **Solid models**: eye off makes your models see-through, so a closed gallery or tunnel seen from
  above shows what's inside. Parts marked `xraySolid` in their glTF node extras stay solid: the
  B2D2 model's repair areas, chipped concrete and rebar.
- **Google 3D map**: eye off hides Google's tiles altogether, drawn and solid, so only your models
  and earthworks are left to see and fly into. Your models stay where they are.

Parts of a model marked `noCollide` in their node extras don't stop you walking or flying (the
B2D2 model's see-through building shell and conveyors). Concrete you can see through still does,
like a real wall: go through with ghost (**G**).

By default the model is recentred, so *east/north* is the middle of its footprint and *up* is its base.
That stops CAD files with real-world coordinates (UTM eastings in the hundreds of thousands) from
landing kilometres away. Add `recenter: false` to an entry to keep the file's own origin.

**Heading 0** assumes the model's +X axis points east and its +Y (Blender/SketchUp/CAD) points north.
If your model comes in back to front, try heading 180.

### B2D2 repair model (Dumper 2)

`public/models/b2d2-repair.glb` is Dumper 2's below-grade structure (C31 gallery, transfer pit,
C32 tunnel, the steel plates at grade) with the repair areas marked up in the **B2D2 Repair Model**
artifact, the dumper building as a see-through orange shell
to line the model up against Google's copy of it, and the conveyors, tent and temporary works,
also see-through. It's in `MODELS` with `recenter: false`: the model's origin is the middle of C31
at grade, so snapping puts grade on Google's ground and the structure goes underground. Ground
level is left out, since it would flicker against Google's ground. Heading 0 points C31's grid
numbers (0 to 69) east. It's compressed with meshopt (about 1 MB).

**On the drawings' grid.** The Shapr3D model had the transfer pit 0.5 to 0.9 m off the Hatch
drawings' grid with its two sides swapped, its B1 slab one thick plate with the wrong openings,
C32 0.64 m off with it, and the gallery's cross beams drifting along it. `scripts/b2d2-structure.mjs`
puts the structure where the drawings have it, in plan, as the model is built (the source file is
left as it came):

- the **transfer pit** (grid 0 to 8), redrawn: walls, floor and sump; the **B1 slab** with its
  central opening and two grated openings, and beams **B1 to B6** under it; at grade the lid with its
  three openings, the **cross beam**, the **shed support beam** and the train support beams over the pit;
- the **C31 gallery**: walls and floor kept, between the pit and the north end where
  the drawings have them; at grade the pony walls, **train support beams 1 and 2**, cross beams
  **G1 to G14** at 4.445 m, the steel plates between them, and the north end's two openings;
- **C32** moved over to the drawings' line and brought up to the pit's wall;
- the **beams** in a layer of their own, in concrete a shade darker than the slabs and walls:
  train support beams 1 and 2 over the pit and along the gallery, G1 to G14, the cross beam, the
  shed support beam and B1 to B6. At grade they're under Google's ground (**U** cuts it away over
  the structure), and from inside C31 they're overhead;
- past C32's tunnel mouth, **C32's take-up** (624-24070-DWG-ST231 and -ST232, -ME208 for levels, -ME217
  for the counterweight), on C32's centre line:
  - the new **sheave anchor pedestal** (1.5 × 1.49 m, up to EL 5.325, its top chamfered at the tunnel end
    for the belt), **P1** (450 × 450, two) and **P2** (450 × 550, two);
  - the **pad**, the new tower foundation extension (3.24 × 3.13 m, 1067 thick, top EL 3.825) with the
    take-up **hoist** on it;
  - the **counterweight tower** (its legs and top frame, up to EL 13.355) with the **counterweight**,
    CTWT-624-43, in it (1300 × 850 × 3575 concrete, its ten plates, two MC200s and sheave; drawn where
    -ME208 has it, though it rides up and down with the take-up);
  - the **embedded items**: the anchor rods with their nuts, 6 for the sheave assembly and 4 for the rope
    anchor (3/4", 350 in, 125 out), 2 for the conveyor's legs on each P1 and P2, 4 for the hoist frame on
    the pad, and the counterweight's four 1" rods.

  - what's **being demolished**, see-through so the new work shows through it: the asphalt (75 mm) and the
    concrete under it (200 mm) broken out over the two areas marked on ST231 (13.62 m² round the sheave
    anchor pedestal, P1 and P2; 10.5 m² over the pad), and in red the existing C32 rope and sheave anchor
    pedestal above the ground and the conveyor table pedestals where the new P2s go (their height isn't
    given: drawn 300 mm). Layers *To demolish: asphalt* and *To demolish: concrete*, which don't stop you
    walking.

  - the **existing structures round it** (-ME208 Section A, -ST231's plan): the C32 conveyor from the tunnel's
    mouth up past grid 1X (belt, stringers, idlers, its legs on the P2s), its secondary drive, primary
    drive, LT bend and take-up pulleys, the take-up carriage's 15° rails, the tower's columns at grids 3
    and 2 on rows A, A1 and B up to the take-up frame (EL 9.737), and at grids 1 and 1X up to the drive's
    top steel (EL 12.578) with its platform at EL 7.45. In detail: a troughed belt on three-roll idlers
    (35°) with return rolls and channel stringers, a walkway with handrails and toe board on the A side,
    the conveyor's legs and bents, pulleys on shafts in pillow blocks with gearboxes and motors on the two
    drive pulleys, the take-up carriage on its rails, wide-flange columns and beams with X-bracing, the
    drive platform's handrails, the counterweight tower's bracing, top sheaves and caged ladder, and the
    take-up rope reeved from the hoist over the tower's sheaves and round the counterweight to the take-up
    sheave on the new anchor pedestal. The belt's width (1.2 m) and the members' sizes aren't on these
    drawings and are drawn typical.

  - **how it's built, stage by stage:** a picker in the views bar (*C32 take-up*: 1 Demolition, 2 Excavation,
    3 Forms & rebar, 4 Built, All; remembered in your browser, `src/build-stages.js`). Demolition shows what
    comes out; Excavation the pits (the pad's with 300 mm to work in and 1:1 sides, cut straight where it
    meets the existing tower foundation; the pedestals' inside the broken-out slab) and lean concrete, with
    Google's ground cut away over them; Forms & rebar the formwork (19 mm plywood, studs, walers, braces and
    stakes; column forms with clamps), the reinforcing as ST232 calls it and the anchor rods set in the
    forms; Built the new concrete, the new counterweight tower with its ladder and the take-up rope, and the
    conveyor back on. The conveyor is taken out for the work, so it's only there when it's built. The
    methods are typical, not from the drawings. A model's scene extras `buildStages` and its nodes'
    `buildStage` drive this, for any model built in stages. The **Take-up close** view looks at the work.

  Concrete in pale new concrete, steel in its own layer (*C32 take-up steel & embedded items*). Where grid 4
  is along C32 the drawings don't say: `TAKE_UP.GRID_4` in `scripts/b2d2-structure.mjs` puts it 4 m past
  the tunnel's end, worked out from the belt's height there. Levels are on the C32 tunnel's datum (its floor
  where it comes out is the take-up's ground, EL 3.825); the model's grade over C31 is about 1.3 m higher
  (`GRADE` would lift the take-up to it). Concrete level with the ground shows 10 cm proud (`SHOW`). The **C32 take-up**
  view looks at them;
- along each of C31's walls under the slab, the **downstand** (0.66 m out from the wall, its underside
  at EL +1.22, where the walls' repair areas stop), as -ST011's beam elevations draw it;
- the gallery's **hoppers** (the two sloped plates under the slot between the rail beams) taken out:
  others broke them out with machines, bay by bay, by 10 November. They're kept in the model's data
  bay by bay (G1–G2 at the pit to G12–G13 at the north end) with the day each went, for the
  timeline: `scripts/data/b2d2-works.json` says from which end and between which days (4 to 10
  November from the north end, the bays spread over the days, until we know better), and a rebuild
  picks up a change.

Plan dimensions are read off the linework of 620-24070-DWG-ST005 (ground floor and B1 plans), to
the centimetre: they're the numbers at the top of the script. Heights are the Shapr3D model's
(the plans don't give them); the depths of beams the model didn't have are scaled off the beam
elevations of -ST010 and -ST011, to about 5 cm. The building, conveyors and tent are as they were,
so they may sit a little off the corrected concrete.

Areas marked **Chipped / hydro-demo** are drawn as they are on site: the area is cut out of the
wall, floor or soffit it was marked on, and in its place is a recess of rough, fresh concrete about
100 mm deep (a measured depth in the markup wins) with the rebar exposed in it: 15M bars both ways
at 300 mm and 50 mm cover, running on into the concrete past the edge. These are typical numbers,
not read from the drawings: `CHIP` at the top of the script sets them. The chipping is random but
the same on every rebuild. Other areas (marked on site, not yet chipped) are cyan patches with a
dark outline.

To line it up, click the orange shell and drag it onto Google's dumper building; turn it with the
round handle (or **R**), and fine-tune in the **P** panel. Then **Save position for everyone** in
the P panel: on the live site that keeps it there for every visitor, with no change to the code.
It asks once for the edit passcode, the Worker's `PLACEMENT_KEY` secret; viewers without it can
still move it, but only in their own browser. A saved position wins over the one in
`src/config.js` (`GET` / `PUT /api/placements`, [docs/accounts.md](docs/accounts.md)).
**Copy config** into `src/config.js` makes it the default for a new copy of the site too.
**Preset views**, as the artifact has them, are in a bar at the top: **Overview**, **C31**, **C32**,
**Pit** and **Ground** glide the camera there, wherever the model is placed (Overview also cuts
Google's ground away over it). Any model can carry views: `views: [ { name, from, at,
underground } ]` in its glTF scene's extras, in the model's own frame (`src/views.js`).

**Fixing areas in the twin.** Areas in the wrong spot, turned the wrong way, missing or not
there any more can be fixed right in the twin: **Edit areas** at the end of the views bar opens a
panel. Click an area to pick it (the click goes through walls, so it's easiest with **Solid
models** off in the Show panel), then:

- **drag** it to slide it along its wall, floor or soffit;
- **← → ↑ ↓** nudge it as you see it (1 cm to 1 m a press), **⟲ ⟳** turn it in its face (1° to 90°);
- **Move to another surface…**, then click the wall, floor or soffit it belongs on: it goes there,
  its middle where you clicked, facing you;
- resize it, as an excavation: its **Size** (width × height in metres, as it lies on its face)
  can be typed in, growing or shrinking it about its middle, or drag the yellow squares on its
  corners and sides (the other side stays put, to the centimetre). Its m² goes with it: a drawing's
  measured m² by as much as the outline grew. A shape that isn't a rectangle is stretched by the
  box round it;
- give it its **Panel no.**, which then floats on the panel for everyone (a **Panel numbers** row in
  the Show panel hides them);
- move it on to the next stage with **Status**, each with its own look and rim colour, and the day
  it got there (today, unless you change it; put back a stage, it loses the later stages' days):
  - *Marked, not chipped yet*: a flat cyan patch;
  - *Chipped / hydro-demo*: cut in, rough concrete and rusty bars, the rim coloured by the day (the
    drawings' colours for 2 to 8 November, others for later days);
  - *Sandblasted*: the recess blasted clean and light, bright steel bars, a white rim;
  - *Epoxy coated*: the bars coated green, in the recess as sandblasting left it, a dark green rim;
  - *Shotcreted*: filled flush with fresh shotcrete, a slate rim;
- set its **Defect** and **Notes**;
- **Delete area** takes it away (**Bring back** returns the drawing's ones), **Back to the drawing**
  puts one of the drawing's areas back as the markups have it, and **Undo** takes back the last change.

**Photos.** A picked area has a **Photos** strip in the panel. **Add photos** takes pictures from
your device (several at once; JPEG, PNG, WebP, or HEIC where the browser can open it, up to 40 MB
each) and keeps each on the site as it was taken, with a copy sized for the screen and a small one
for the strip. Each is filed under the stage the panel is at and the day it was taken. Click one to
see it large, step through them (← →), give it a caption, open it **Full size** or delete it. A
panel with photos shows a camera and how many on its number, and anyone can look at them in the
panel. Adding, captioning and deleting ask for the admin passcode and happen at once (they aren't
part of Save for everyone). The pictures live in the `neptune-twin-photos` R2 bucket and what
they show in the database (`/api/area-photos`, [docs/accounts.md](docs/accounts.md)). An area you
added and then delete takes its photos with it.

**Timeline.** **Timeline** in the views bar plays the repairs back. A bar along the bottom has a
slider of days, from the day before the first chipping to today: the areas are drawn as they were
by the end of the day it's on, from the day each reached each stage (the progress drawings' days
for chipping, then the days set with **Status**). An area isn't there before the day it was
chipped (the concrete is whole), then it's chipped, sandblasted, epoxy coated and shotcreted in
turn; one with no days is as it is now throughout. **▶** runs through the days (slow, normal or
fast), a timelapse of the work so far, and the bar counts the areas and m² at each stage that day.
On each day a worker with a chipping hammer stands at the panels our crew chipped that day (up to
six, spread out; over a span of days like 5 to 8 November each panel gets one of them): in front of
a wall, bent over a floor panel or under a soffit, on a scaffold tower where it's out of reach. The
hoppers stand until the day their bay went, with a demolition machine in each bay others broke out
that day, and the bar counts the bays left. **×**, or starting to edit, puts everything back as it
is now (`src/repair-crew.js` places them, `src/repair-crew-figures.js` draws them). Nothing is saved by it, and it's
there for everyone, so the days are worth keeping right as the work goes on.

**+ Add area** draws a new one on the wall, floor or soffit you start on: drag a box (square to the
face, level on a wall), or click its corners one by one and click the first again, double-click
or press Enter to finish (Backspace takes a corner back, Esc stops). It takes the status
and defect last set (chipped today, by default) and is named from where it is: zone, face, grid and
m². With nothing picked, the panel counts the areas and m² at each stage. While editing, every area
carries a tag with its size, *1.20 × 0.80 m* over its m² (under its panel number); the **Panel
sizes** row in the Show panel hides them.

Areas are rebuilt as you go with the build's own code (`src/repair-geometry.js`): the recess, rebar
and coloured rim go with them, and the concrete is cut again. Right-drag looks round and WASD
moves while editing; clicks are the editor's. **Save for everyone** sends every change to the site
with the admin passcode (the one for Save position for everyone), and everyone who opens it then
sees them (`/api/area-edits`, [docs/accounts.md](docs/accounts.md)); until then only you see them,
and closing the page asks first. Changes are kept by the area's id, so they outlast a rebuild from
a new progress drawing that keeps the id, and win over what that drawing has for the area: **Back
to the drawing** (and save) takes the drawing's. An area keeps its place along its face; if the
face itself is moved (the structure corrected, as above), the area follows it up to a metre. Areas added in the twin live on the site, not in
`scripts/data/b2d2-markups.json`. The script writes `public/models/b2d2-repair.json` beside the
model for this: the areas as drawn and the concrete they're cut out of.

**Changing the model in the twin.** **Edit model**, beside Edit areas in the views bar, adds to
the structure and recolours it:

- **+ Add beam**, then click where the beam meets a wall: it runs straight across to the wall facing
  it. With **Straight across** unticked, click each end instead (anywhere on the concrete: along a
  wall, floor to soffit for a post). A picked beam (click it) takes a **Name**, **Width**, **Depth**,
  **Length** (about its middle) and **Colour** (concrete, steel and other presets, or any colour),
  moves with **← → ↑ ↓** as you see it, goes **Up to the soffit** or **Down to the floor**, or is
  deleted. It starts 0.4 × 0.6 m, then as the last one was set. Beams are part of the model: solid
  to walk into, moved and hidden with it.
- **Paint**, then pick a colour and click a wall, floor or soffit: the whole face takes it, as the
  model has that face (a wall from end to end). Click another to paint it too, or the same again in
  another colour; **Original** gives a face its own colour back. Repair areas on a painted face
  stay as they are.

**Save for everyone** sends beams and paint to the site with the admin passcode (`/api/model-edits`,
[docs/accounts.md](docs/accounts.md)), and everyone then sees the model that way. They're kept in
the model's own frame, so they stay put when the model is moved, and they aren't written into
`b2d2-repair.glb`: a rebuild of the file keeps them.

To see inside, press **U** to cut Google's ground away over it, or press **G** (ghost) and fly down
through the ground into the gallery or tunnel, then **F** to walk; Google's ground stays cut away
while you're under it there ([Models under the ground](#models-under-the-ground)).

**From a progress drawing.** A Bluebeam progress markup of the Hatch drawings (ST005 to ST010,
filled polygons coloured by date as its legend says) is read straight into the model's areas:

```bash
node scripts/b2d2-progress.mjs "2026.11.17 - Progress.pdf" --match 2.5
node scripts/b2d2-repair-model.mjs
```

The first finds each page's sheet from its title block (with `pdftotext`, or `--sheets ST007,...`),
places each polygon on the wall, floor or soffit of the model it's drawn on, keeps the ids of areas
that are still there (within 0.6 m of where they were, closest pairs first; `--match 1.2` after the
structure has been moved, `--match 2.5` when outlines were moved on the drawing, as two C32 floor
panels were on 10 November), and lists what's new, what's gone and anything it couldn't place
(`--dry-run` only lists). Only an area chipped the same day keeps an old one's id (a day's colour
doesn't change from drawing to drawing), so `--match 2.5` can't hand an old panel's id to a new
day's beside it. Areas take the drawing's measured m². Each chipped area gets a rim in its date's
colour, the legend's for 2 to 17 November (blue 9 November, yellow 10 November, dark green 11,
purple 12, brown 13 (night), maroon 14, navy 15, pink 16 and black 17 November); a new day on the
legend goes in `COLOURS` at the top of the script. A callout
whose text is a panel number (C32's walls' AW0001 to AW0024, the gallery's east wall's BW0001 to
BW0017, the curb walls' CW0001 to CW0046) gives the area its leader ends on
that number, which the twin shows on the panel; numbers are written four digits wide (the drawing's
CW00010 is CW0010). A number changed in the twin wins over the drawing's.

To bring in markups from the artifact instead, save its `markups` collection (one JSON file per
markup, or a `{ markups: [...] }` file) and rebuild; a folder is also saved as `scripts/data/b2d2-markups.json`:

```bash
node scripts/b2d2-repair-model.mjs --markups path/to/markups
```

It's built from `source-models/b2d2-site-model.glb` (the artifact's model; `--site` takes another,
or the artifact's `site.json`), with the structure put on the drawings' grid by
`scripts/b2d2-structure.mjs`. Each area's node keeps its grid, face, area, defect, status and
notes in glTF `extras`.

### Converting to .glb

| You have | Route |
| --- | --- |
| Blender `.blend`, `.fbx`, `.obj` | Import into [Blender](https://www.blender.org/), then *File → Export → glTF 2.0 (.glb)*. Blender 5 dropped `.dae` (COLLADA); use Blender 4.5 LTS for those |
| SketchUp `.skp` | A glTF exporter extension from the SketchUp Extension Warehouse, or export `.fbx`/`.obj` (SketchUp Pro) and go through Blender |
| Revit `.rvt` / IFC | Export IFC or FBX, then Blender (the free Bonsai add-on reads IFC) |
| AutoCAD `.dwg` | Usually 2D. Ask for a 3D export, or rebuild the key parts in Blender |
| Drone or laser scan (`.las`, `.e57`, mesh) | Mesh it in RealityCapture, Metashape or CloudCompare, export `.obj` or `.ply`, then convert in Blender |

Large models load faster after compression with [gltf-transform](https://gltf-transform.dev/):

```bash
npx @gltf-transform/cli optimize input.glb public/models/output.glb --compress meshopt --texture-compress webp
```

## Library: vehicles and site pieces

Press **L** (or the **Library** button, bottom left) to open the library: vehicles, construction
equipment (excavators, loaders, a dozer, graders, rollers, mobile and tower cranes, lifts,
telehandlers, forklifts, dump trucks...), generators, compressors and fuel tanks, site trailers in
seven sizes, containers, fabric shelters and other temporary covers, dumpsters, barriers, fencing and
hoarding, traffic control, porta-potties, dewatering and water treatment, people for scale, pallets,
shoring and more, all at real scale and not tied to Neptune, so the same library works at any site.
What each machine is, its size and where it came from is in [docs/equipment.md](docs/equipment.md).

- **Place:** click an item, move the mouse over the ground and click. Or drag the item onto the scene.
  **R** or the mouse wheel rotates it, **Shift**+click places another, **Esc** cancels.
- **Row:** the **Row** button on a card places many along a line drawn on the ground: a run of
  barriers, cones every 3 m, light towers down a road. See [Rows](#rows-many-of-an-item-along-a-line).
- **Edit:** click (or tap) a placed item to select it and drag it to move it. A ring appears around it:
  drag its round knob to turn it (**Shift** snaps to 15°), or use **R** / **Shift+R**, or the wheel
  while you drag it. A toolbar over it turns it 15° (hold, or **Shift**+click, for 90°), drives it if
  it's a vehicle or machine, opens its settings (**P**: exact position and heading), hides it and
  deletes it, with **Undo** for 5 seconds. **Delete** removes it too.
- **Look around** while editing by holding the right mouse button.
- **Save:** what you place is saved in this browser. **Export layout** downloads it as a file and
  **Import** loads one, e.g. to share a layout or move it to another computer.
- **Save for everyone (admin):** on the live site, the P panel of anything you place (equipment,
  a flatten area, an excavation, a stockpile, a laydown area, a row) has **Save for everyone**. It
  asks once per browser for the admin passcode (the Worker's `PLACEMENT_KEY` secret), and from then
  on everyone who opens the site sees that item; it leaves your own layout so it isn't there
  twice. Move or change it and save again to update it, or **Remove for everyone**. What visitors
  place or move stays in their own browser. Excavator digging isn't saved for everyone.
- **Flatten area** (top of the list): drag a rectangle on the ground and everything in Google's 3D
  mesh inside it (rail cars, parked trucks, a shed) is pressed flat to the lowest ground around it,
  to clear space for a layout. Draw it a little bigger than what you want gone: Google's mesh is made
  of large triangles, and ones that cross the edge slope up to the uncleared side. Areas show as red
  boxes while the library is open (the Show panel hides them); select one to move, turn, resize or
  delete it, which brings the original back, and **B** shows the original everywhere for a moment.
  It only changes what this app draws; Google's data isn't touched. Its P panel's **shape: by points
  (any shape)** makes it a triangle, an L or any other outline: drag its corners, click the plus on
  an edge to add one, click a corner and press Delete to take it out (edges never cross); give the
  corners heights (or Alt-drag them up and down) and its ground **by points** slopes through them,
  batters and all (docs/build.md, *Flatten areas: any shape, by its points*).
  - **Surface:** a flattened area is laid with **gravel** to start, so it reads as a finished pad
    instead of Google's photo of what stood there, pressed flat. Its P panel (and the selection's
    Size editor) switches it to **asphalt**, **concrete** or **none (just flatten)**, and the next
    area you draw takes the surface you chose last. The surface stays in view when the library is
    closed; the red box doesn't. Areas saved before surfaces existed stay bare. A surfaced area
    sits at the ground's usual height round it (a bare one at the lowest, to clear everything) and
    has sides 2.5 m deep, so on a slope it's a pad built up where the ground falls away and cut in
    where it rises. The surface is drawn over Google's mesh near its edges (whose large triangles
    slope up over it there) and under what's placed on it.
- **Sets** (after the tools): a few items that go together, placed in one go and laid out as
  they'd usually stand: a site office compound (office, lunchroom, washroom, toilets, pickups,
  people), a small site office, a concrete pour (boom pump with mixers backed up to it), shotcrete,
  bulk excavation, mass haul, grading and paving, gravel trucks (tandem to tri-tri), semi
  trailers with their tractors, and a lane closure. A set
  follows the pointer like an item, **R** turns it about its middle, a click puts it down and
  Shift+click puts down another. Each piece is then its own item, to move, swap or delete. Sets are
  listed in `src/sets.js`; a piece whose item isn't in the library is left out.
- **Search** matches every word you type anywhere in an item's name or category (or a set's
  pieces), so `tridem dump` or `office people` find what you mean.

Three kinds of items:

- **Built in** (`src/procedural.js`): simple standard pieces generated in code at exact North American
  dimensions, e.g. a 10 ft New Jersey barrier, 20/40 ft ISO containers, site office trailers from 8 x 20
  to 24 x 60 ft, 20/40 yd roll-offs, fabric shelters, a frac tank, workers. Add more there. Plant with
  no clean download is built in code too, at the size of a common machine of its class: generators,
  compressors and a fuel tank (`src/power-models.js`), mobile cranes and telehandlers
  (`src/crane-models.js`), the tower crane (`src/tower-crane.js`), and gravel trucks and trailers
  (`src/truck-models.js`: a tridem dump truck, tandem and tridem pups, a transfer trailer, truck and
  pup, truck and transfer, tri-tri, and end dump, belly dump and lowboy trailers for a semi).
- **Downloaded** (`public/library/`): models from Sketchfab and Poly Haven, listed in `library.json` with
  their size, facing and licence. `CREDITS.md` credits the authors; the app shows the credits under **H**.
- **Our own** (`public/library/` too, marked `own` in `library.json`): 61 models we drew in CAD in the
  [Weave-Trial](https://github.com/TTVV-7/Weave-Trial) repository, at real size. They are the
  Construction Site sets that are on Cults3D as 1:50 prints (trucks, earthmoving machines, a
  concrete boom pump and line pump, a mixer, conveyors, a coal rail car and railcar mover, a wheel
  wash, pile and pipe stacks, barriers, pallets and site furniture), plus two rail footbridges, a
  rain hoarding, the Mammoet 1824 carry-deck crane and a telehandler in four boom positions.
  They're free, need no credit, and are listed in [docs/equipment.md](docs/equipment.md#our-own-models).

To add a downloaded model, put a Sketchfab API token (sketchfab.com → Settings → Password & API) in an
environment variable named `SKETCHFAB_API_TOKEN` (Poly Haven needs none) and run:

```bash
npm run add-asset -- https://sketchfab.com/3d-models/<model>-<uid> --id forklift --name "Forklift" --category "Heavy equipment" --length 3.6
```

```bash
npm run add-asset -- https://polyhaven.com/a/<asset> --id oil-drum --category Materials --length 0.6
```

- `--length` is the real item's length in metres along its front axis, used to scale the model.
  Rigged models (with a skeleton) need `--scale` instead, the factor from file units to metres:
  they're measured in their rest pose, which may not be how they're drawn.
- `--front` is the axis its front points along in the file: `+z` (the glTF default), `-z`, `+x` or `-x`.
  Write negative axes with an equals sign, e.g. `--front=-z`.
  If a placed item faces sideways or backwards, run the command again with another value.
- Only downloadable models under **CC0** or **CC Attribution** are accepted, so they can be stored in the
  repository and used commercially. The script refuses anything else.
- Models from SketchUp's 3D Warehouse can't go in the library: its terms forbid redistributing them.
  You can still drop one you've downloaded onto the page for your own use.
- Textures are shrunk to 1024 px and geometry compressed; `--max-texture 2048` keeps more detail.
- The script prints the model's description. Read it: if it names someone else to credit (a logo's
  designer, say), run again with `--credit "Logo by ..."` so they're listed too.

To add a model of our own (a GLB already in metres; a STEP file goes through
`python scripts/step-to-glb.py model.step model.glb` first, which needs `pip install cadquery-ocp vtk`):

```bash
npm run add-own-asset -- model.glb --id steel-stair --name "Industrial steel stair (12 ft)" --category "Access & scaffolding" --front=+x
```

- CAD exports come as one small mesh per face, in bare metal that draws black here. The script joins
  them into one mesh per colour, paints them, stands the model on the ground and compresses it.
- `--simplify 0.4` keeps that fraction of the triangles, for the heavy ones (chain-link, rounded bags).
- `--row-length 3.05` is how far apart a row places them when that isn't their full length (fence
  panels share a foot). `--from "Weave-Trial: path/to/file"` notes where the model came from.
- The card's picture is drawn from the model, which needs Playwright's Chromium (`npm i -D playwright`
  and `npx playwright install chromium`); `--thumb picture.png` uses a picture instead.

After adding or changing anything in the library, run `npm run make-build-catalog` (the sizes the
MCP server's `search_library` gives) and `npm run test:library-scale`. The test loads every item
as the editor places it and fails if one is drawn at another size than it's listed at, floats,
sinks or stands off its spot, or is boxed bigger than it's drawn. It also holds real-world sizes
for common items (ISO containers, cars, buses, excavators, people), so a model added with a wrong
`--length` or `--scale` fails too. A model whose parts are turned inside the file gets a box far
bigger than itself in the editor (a lumber pile 0.75 m high was boxed 2.65 m high and stood 1.3 m
up): `npm run bake-node-transforms -- <id>` bakes the parts in place, keeping its look and size.

## Rows: many of an item along a line

A run of jersey barriers, cones every 3 m along a lane, light towers down a haul road, trucks parked
side by side: **Row** on a library card (it shows where the pointer is, and always on a phone) places
many of one item along a line drawn on the ground. **Row** on a placed item's toolbar does the same
from that item, which becomes the first of the row. Any library item works.

- **Drawing:** click points on the ground, corners and all, then double-click (or press **Enter**)
  to finish, or click the first point again to close a loop (its dot grows as you come over it). A
  drag from where you start makes a straight row at once. **Backspace** takes the last point back
  and **Esc** cancels. On a phone, tap the points and then **Done**; the library sheet steps aside
  while you draw, and stays folded afterwards so the new row's points can be dragged (**Library**
  brings it back).
- **Spacing,** in the panel at the top while drawing:
  - *End to end*: each copy runs its real length along the line, and the next starts the gap after
    it (none for barriers, fencing and hoarding, which touch; a metre for plant and vehicles). Fence
    panels go 10 ft apart, sharing the foot at each joint as they do on site. Round a corner a copy
    cuts across it, so they meet end to end there too.
  - *Every X m*: no further apart than that centre to centre, measured along the line and on round
    its corners. Cones and drums start at 3 m, bollards at 1.5 m, light towers at 30 m and people at
    1.5 m.
  - *Line up*: *along* puts each copy's long side along the line (a wall of barriers, trucks nose to
    tail), *across* turns them square to it (trucks parked side by side).
  - *Ends*: *from the ends* starts the run at the start of the line; every X m it puts one on each
    point you clicked, the ends and every corner (the start and end of a cone taper), and spaces the
    rest evenly between them, a little closer than X where X doesn't go exactly. *Centred* keeps the
    spacing exact and splits what's over between the two ends.
  - A line that ends where it started is a loop (a fence round a laydown area): it has no copy
    twice where it closes.

  It remembers what you chose for each item. As you draw, the copies show along the line with how
  many there are, the line's length and, where the item's name gives its weight (a jersey barrier
  ~1.9 t, a lock block ~2.1 t, trench boxes), what they weigh in all.
- **One thing:** the row is selected (click any copy), moved, turned, hidden, deleted (with Undo)
  and saved as one item. The Show panel lists it under its item's category, counting its copies, as
  does the library's footer.
- **Editing:** a selected row has a dot on each point of its line: drag one to move that point, drag
  or click a plus between two to add a point there, double-click a dot to take it out. The P panel,
  or **Size** on its toolbar, changes the spacing, line-up and ends, turns every copy round, and
  swaps the item (a row of barriers becomes lock blocks). **Break apart** (toolbar or P panel) turns
  it into single items where its copies stood, with Undo.
- **On the ground:** each copy sits on the ground under it (Google's mesh, dug or piled earth) and
  follows it as sharper tiles load. Long, low copies (barriers, fence panels, trucks along the line)
  tilt along the line on a slope, up to 12°; anything else stands level on the highest ground under
  it, so nothing floats or digs in. With *snap to ground* off in the P panel they stand level at its
  *up*.
- **Light:** the copies are drawn as instances, so a row costs a draw call for each part of its item
  however many copies it has (300 cones are one), and walking and driving bump into each copy rather
  than the space between them.
- **Pro items** need the Pro pack for a new row, as for placing one; rows already placed open for
  everyone.

A saved or exported layout keeps a row as `kind: "row"` with its item, its points (metres from its
middle, as if it faced north), the spacing, and each copy's height and tilt as last found.

## Showing and hiding: the Show panel

The **Show** panel sits above the Controls panel, bottom right. Fold it away with its arrow and it
stays as a small eye button (the eye is crossed out while something is hidden); the app remembers
which you chose, and on a phone it starts folded.

- **Before / After** (or **B**): *Before* is the site as Google captured it. Flattening is off, so
  Google's mesh is back as it was; the ground is shown as it was instead of your cuts, piles and
  digging, and pits no longer hide any of Google's mesh; nothing you placed is drawn. *After* puts
  it all back, exactly as it was, at once. The status readout says when you're looking at Before.
  Placing something new switches back to After. It waits while you're driving.
- **Layers**, each with an eye and a count: *Flatten areas* (the red boxes; the ground stays
  flattened), *Excavations* and *Stockpiles* (their outlines and labels; the ground stays dug and
  piled), *Laydown areas*, *Shoring in pits*, *Labels* (every floating label), then one row per
  library category with something placed (*Vehicles*, *Heavy equipment*, *Site trailers &
  containers*, ...), which come and go by themselves. Placing something in a hidden layer shows
  that layer again.
- **Hidden items**: **Hide** on the selection toolbar hides just that item (with Undo). Hidden
  items are listed at the bottom of the panel with **Show** each and **Show all**.
- **Locked items**: how many are locked in the editor (Ctrl/Cmd+L, or Lock on the toolbar), with
  **Unlock all**.

Hidden things aren't drawn, can't be clicked or selected, and don't block walking or driving;
nothing is moved or deleted. Items hidden one by one are part of the plan: they're saved with the
layout, exported with it, and hidden on its share link too. The layers and Before / After are
yours alone, remembered in this browser.

## Planning a site: laydown areas, cuts and stockpiles

The tools at the top of the library (**L**, under *Tools*) mark out and shape the ground. Each one is
drawn by dragging a rectangle on the ground (lined up with the way you're looking) or clicking a spot,
and is then selected, moved, turned and deleted like any other item. To resize a selected area, drag
the squares on its corners and edges (the opposite side stays put; sizes snap to 0.5 m, **Shift** for
any size, and a label shows the size as you go), type it in with **Size** on its toolbar, or use the P
panel, which has the size at the top. A pit has an arrow in the middle: drag it down to dig deeper.

- **Laydown area:** a coloured rectangle laid on the ground with its name, size and area floating
  above it, e.g. *Laydown A · 40 × 25 m · 1,000 m²*. The P panel sets its name, colour and a note, and
  counts the items inside it. See [docs/laydown.md](docs/laydown.md).
- **Excavation:** the rectangle is the floor of the pit. It digs itself to its depth (2 m to start)
  with its sides sloped out for the soil (WorkSafeBC's soil types; Neptune's fill is type C,
  1.5 : 1). In the P panel the sides are *sloped*, *stepped* (benched) or *shored*, for the whole pit
  or side by side (numbered in the scene with the way each faces), and a slider steps through the
  dig stages; it shows the cut volume, the loose volume (a quarter more), how many dump-truck loads
  that is, the floor and the top of the cut, how the other methods compare for the same floor and
  what's placed where the pit reaches; **Spoil pile** pours the dug material beside it, and
  **Section across** / **along** draws the pit's profile to scale (see below).
- **Stockpile:** click for a cone of material (50 m³ to start), or drag for a ridge pile that fills
  the rectangle. It pours itself: material falls and builds up at the material's natural slope
  (gravel, sand, topsoil, excavated soil, road base, riprap, coal, potash). The P panel shows its
  volume, weight, height and truck loads. Resizing a ridge keeps its height limit, and the label says
  how much the new footprint holds; a cone has one handle on its edge, which sets its volume.
- **Flatten area:** see above; clears Google's mesh where you want clear ground.

Pits and piles are real ground: you can walk into a pit, drive over a pile, and things you place
sit on them. Volumes come out within about 1% of the textbook figure for the shape, measured from
Google's ground, so they are as good as the map. Details in [docs/earthworks.md](docs/earthworks.md).

### Tower crane and its reach

The **Tower crane** (library, *Cranes & lifts*) is set up after it's placed: in the P panel (or
**Size** on its toolbar), **height under hook** (10 to 90 m) and **jib**, its working radius (20 to
80 m), rebuild it, with a mast, counter-jib, counterweights and tower head to suit; **hook radius**
and **hook height** move the trolley and hook. Turn it to point the jib. Its **reach circle**, an
orange disc on the ground at the working radius with a fainter ring where the counter-jib's tail
swings, shows what it can reach and what it swings over; untick *reach circle* to hide it. The
circle drapes over the ground like a laydown area, is saved with the layout, and doesn't count in
the crane's size (selecting, turning and snapping go by the crane itself). It's a planning aid
without a load chart: check the real crane's chart for what it lifts at a radius. More in
[docs/equipment.md](docs/equipment.md).

### Shoring: trench boxes, sheet piles and more

An excavation can be shored instead of sloped (P panel): as a whole with a **trench box**, **slide
rail** or **hydraulic shores**, or with walls, which can line any side on their own: **sheet
piles**, **soldier piles + lagging**, **secant pile walls** or **contiguous pile walls** (say sheet
piles along the road and the open sides sloped). Shored sides are cut vertical and the shoring is
drawn in the pit to scale, from standard sizes (trench boxes 8 ft tall and 8 to 24 ft long, with
4 ft stackers; 0.6 m Z-sheets; 0.88 m secant piles at 0.73 m...), down to its embedment below the
floor, and rebuilt when the pit changes. Deep walls get **support levels**, suggested about every
3 m: walers with struts, corner braces and king posts, rakers to kicker blocks, or tiebacks with
their no-dig zone; a **dig stage** slider shows what's in as the pit goes down. It shows with the
library closed too. The P panel lists what goes in (e.g. *3 boxes: 2 × 2.4 × 7.3 m (8 × 24 ft) +
...*, *120 sheets (Z-profile, 0.6 m wide) on sides 1 and 3, 13.0 m long each; walers at 3 levels
with 9 struts across and 3 king posts*), the shored wall area, a rough weight, the support levels,
warnings, and planning checks drawn from WorkSafeBC Part 20 and practice (not a compliance check): water
above the floor, slopes steeper than the soil allows, cantilevers too tall, levels too far apart,
struts too long, tiebacks too shallow, pervious walls below the water. The library's **Shoring**
category has trench boxes, a stacker, a panel, bundles of sheet piles and H-piles and a hydraulic
shore to lay down.
It's a planning aid, not an engineered design: see [docs/shoring.md](docs/shoring.md).

### Excavation sections, quantities and what's nearby

**Section across** and **Section along** in a pit's P panel cut through it: a card draws the profile
to scale (the ground before digging, the slopes with their ratios, benches, the walls down to their
embedment, the support levels, struts, rakers and kicker blocks, tiebacks with their free and bond
lengths and no-dig reach, the groundwater), with a slider to move the cut, and the scene is cut away
in 3D to match. The card lists the quantities (cut, top of the cut, wall area, sheets or piles,
walers, struts, rakers, tiebacks), compares the methods for the same floor (*Shored instead: 912 m³
less cut*), and gives every planning check with its source (WorkSafeBC's, or practice's where it
gives no number). The P panel's **nearby** warns when the cut, a tieback no-dig zone, the spoil
set-back, the band behind shoring or the adjacent band reaches something placed on the map, and
where the ground beyond a side slopes steeper than 3 : 1. See
[docs/excavation-section.md](docs/excavation-section.md).

## Digging with an excavator

The library's **Excavator (20 t)** and **Mini excavator (3.5 t)** (under *Heavy equipment*) really
dig. Place one, press **V** to get in, and hold **Space** (or the left mouse button): it bites into the
ground in front, swings round and dumps the spoil beside the hole, where it piles up at its natural
slope, or into a dump truck, haul truck or roll-off parked on that side (the HUD counts the load).
**Q**/**E** swing the dig direction, **R**/**F** or the wheel set the reach, **X** switches the dump side,
**W**/**S** and **A**/**D** drive the tracks. The hole and the spoil are saved with the layout. See
[docs/excavator.md](docs/excavator.md).

## Race mode

Press **V** to get in and drive: the selected vehicle from the library's Vehicles, else the nearest
one within 25 m, else a pickup appears in front of you. **W**/**S** gas and brake (hold S to reverse), **A**/**D** steer, **Shift**
boosts, **Space** hops, **C** switches between the chase camera and the driver's seat, **R** puts it
back on the ground a few metres ahead (or where it last drove freely) if it's stuck, **V** or **Esc**
gets out and parks it where it stopped. The speedometer shows km/h, your top speed and longest jump.
Vehicles also include a go-kart (with its driver), built in code.

The construction machines drive too, at their own speeds: the dozer at 11 km/h, the wheel loader at
40, the crawler crane at walking pace (2 km/h), the spider crane at 2.5, the carry-deck crane at 27,
the rough-terrain crane at 40, the all-terrain crane at road speed (80) and the boom truck at 100, even
with their booms up. The cranes stand and turn on their carriers, and the cameras frame the carrier
and look out of the cab rather than from up the boom. The chase camera keeps outside the machine's own box,
boom and all (backed up to a wall, it looks on from above), and the driver's-seat camera is at the
operator's eyes: library.json gives each machine's `drive.cab` point. A cab whose windows are only
painted on is seen from just past its windscreen, and see-through glass is left out of that view. The pickup tops out at 160 km/h (about 210 with boost), the semi at 120 and the haul truck at 70. The **Race**
category has two jump ramps (1.2 m and 3 m); hit the big one at highway speed for about 1.7 s of air.
Hit a wall, a container, a barrier or one of Google's buildings and the vehicle just stops against
it; back up (**S**) to drive off again. Flatten a strip
first for a clear run. The chase camera stays in front of anything between it and the vehicle, so
it never ends up inside a building.

## Accounts: sign in and share layouts

When the app is hosted on its Cloudflare Worker (`worker/`, `wrangler.jsonc`) or on Vercel with a
database (below), the library footer has
**Sign in with Google**. Signed in, **Layouts** saves what you've placed to your account (it then
saves itself as you work), opens it on another computer, and makes a read-only **share link** for
people who should see the plan but not change it. Without the Worker (e.g. plain `npm run dev`) none of
this shows and layouts are saved in the browser as before.

The Worker also hands out the Google Maps key to signed-in people and share-link viewers, so the key
doesn't have to be built into the public site. Setting it up (a Google sign-in client, a D1 database,
`npm run deploy`), trying it locally and the security model are in [docs/accounts.md](docs/accounts.md).

## Hosting on Vercel

The same app and API run on Vercel: `vercel.json` builds the site without the Maps key and sends
`/api/*` to one Vercel Function (`api/index.js`), which runs the Worker's code with a Postgres
database (Neon, from the project's *Storage* tab) in place of D1. The tables are made by themselves;
there's no migration to run. Without a database or a sign-in client the site works like any static
host. Creating the project, the database, the environment variables (`GOOGLE_CLIENT_ID`,
`GOOGLE_MAPS_API_KEY`, `ALLOWED_EMAILS`) and the Google settings are in
[docs/deploy-vercel.md](docs/deploy-vercel.md).

## Premium equipment (work in progress)

Library items marked `"premium": true` (in `library.json`, or on a built-in item in
`src/crane-models.js`: for now the *Cranes & lifts* and *Material handling* categories) form a
**Pro equipment** pack, bought once through a Stripe Payment Link. While it's locked, those cards show a **Pro** badge and picking one explains how to
buy it; Stripe's webhook tells the server who has paid. Layouts and share links with premium items
always open for everyone. It's **off** until the Payment Link, its id and the webhook's signing secret
are set, and then only in the app: the models are still public files. Stripe setup (test mode first),
testing with test cards and the known gaps are in [docs/premium.md](docs/premium.md).

## World Drive (worlddrive.app)

A second app in this repository, on its own address. A plain load opens on the Solar System (the
orrery, below) to pick a world, so nobody is sent to the Earth first: closed without a pick, it's the
Moon, and picking the Earth turns the page to its globe, in place. On the Earth, pick anywhere from a
globe (our own, NASA's Blue Marble: search, a dozen start spots, recent places, or a tap on the
globe), start in the pickup
or pick the go-kart or the muscle car (more as your level climbs), press **Drive here** and drive the real world
arcade-style: drift (Space), boost (Shift), fly (F: a plane up to 3,500 km/h, which rolls with
**Q**/**E** and loops with **Z**/**X** for tricks that score like the car's; F again bails out into a
fast free fall, **W** to dive, then a slow parachute), and hit something to bounce off it into the
air, where **A**/**D** spin, **W**/**S** flip and **Q**/**E** roll for tricks that score (times a
combo multiplier) when you land on your wheels; a wipeout loses the combo and rolls you back onto
them. Boosting flat out hits **overdrive** (a sonic boom in your flame's colour with a collar of
vapour, the flame burning long and white-hot with shock diamonds, streaks of air, a wider view;
on the Moon, with no air, no vapour), and glowing
**boost pads** can turn up on open ground as you drive to top the booster up (they're off until a
switch in the pause menu turns them on). Lighting the booster, running it dry, a pad, each drift
charge level and its mini-turbo have bursts of their own, the view jolts and streams with speed
lines, and the body leans on its springs (**Camera effects** in the pause menu, or asking the
system for less motion, keeps the view still). Every ride drives on **water** as on the ground, off
a quay or down a beach and out across it, and out past where Google draws it by a coast (its tiles
are the sea bed there) onto a surface of the sea's own (`src/drive-app/sea.js`), laid as you get
there (not over a city's streets under the sea behind its levee) and there for whoever joins you,
even flying over it; the hovercraft throws up spray there. Google's mesh doesn't say what's water,
so `src/drive-app/water.js` tells it by how Google draws it (level, one even colour, the lowest
thing round about), for that spray and to keep boost pads off it. **M** goes back to the globe to drop in
somewhere else without reloading. Phones get a bottom sheet and touch buttons.

It shares `src/` with this app but has its own page (`drive/index.html`, `src/drive-app/`), build
(`npm run dev:drive`, `npm run build:drive` into `dist-drive/`) and Cloudflare Worker
(`worker/drive/`, `wrangler.drive.jsonc`, `npm run deploy:drive`). Google's tiles are a billed Google
Maps session a page, so the globe a place is picked on is our own Earth (NASA's Blue Marble,
`drive/public/earth/colour.webp`, `npm run make-earth`), which costs nothing, and a page asks for the
session only when it first drives on the Earth (**Drive here**, **Join** or **Go to** a friend there,
an Earth challenge's start), then keeps it for the rest of the page: about a quarter of pages never
drop in, and those on the other worlds needn't pay either. The built site holds no key: the page
gets a free visit as it loads (after a Cloudflare Turnstile check: the leaderboard, stats and
driving with others go by it), and at that first Earth drive the Worker hands the key out after
another check: one free try a player, ever, then the Supporter Pass (and under a day's cap for
everyone). City Drive, our own cities built from open map data, is free with no limit and is the
Earth's main button. The other worlds are never limited (their ground is our own, so it costs nothing to stream).
Teleporting moves the loaded world rather than loading a new one, so it costs nothing extra. Place search goes through the
Worker to OpenStreetMap's Nominatim, cached and at most once a second. A leaderboard keeps each
player's best stunt run today, this week and all time (a nickname, no sign-up) in a D1 database,
posted with the visit's signed token and checked against what the game can score. Each world has a
board of its own as well as the one for all of them (its world read from the place the game already
names, "Tycho crater (Moon)"), so an Earth run isn't up against an asteroid's endless spins; records
from before the boards by world are sorted into theirs (migration 0026, see
[The leaderboard](docs/world-drive.md#the-leaderboard)).

**World Drive Build** (`/build/`, [docs/build.md](docs/build.md)): this construction app offered to
anyone on World Drive's site and accounts, at any address, with a free plan (35 everyday items, 15
3D map views a month, one saved project) and **Build Pro** (everything, 300 views, 200 projects
and share links; US$5/month or US$50/year) sold through Stripe; World Drive's owner has everything.
A project can also be a **blank site**: no map at all, plain ground with a metre grid and a north
arrow, flat or on a gentle slope, which uses none of the month's 3D map views.

**City Drive** (`/city/`, `drive/city/index.html`, `src/drive-app/city/`): a standalone page
where you pick a city, a start spot and a ride and drive a whole city built from open data instead
of Google's tiles, so it costs nothing per visit and has no daily cap. The first is **Vancouver and
the North Shore** (9 × 7 km): downtown, Coal Harbour, Stanley Park, False Creek, and across the
harbour from the Lions Gate to Lonsdale Quay and Neptune Terminals. Buildings and streets come
from **OpenStreetMap** (ODbL); the ground from **Natural Resources Canada's 1 m lidar terrain
model** (HRDEM, Open Government Licence – Canada), both credited on the page. The ground is a
surface every 10 m coloured by what's there (land, parks and woods with trees, beaches, lakes, the
sea bed under the water); buildings stand on the lowest ground round their footprint at their
mapped heights (or floors × 3.2 m), with windows; streets are draped over the ground with their
widths and centre lines; bridges rise from the ground at their ends to decks over the water. The
driving is World Drive's own (`drive.js`): boost, drift, stunts, **R** back on the road, **T** to
fly, **Esc** to the menu, **?** for all the keys; rides locked in World Drive stay locked. A first
drive is taught by one small hint at a time (`coach.js`: `npm run test:city-coach` and
`test:city-coach-ui`). `?trees=0` leaves the trees out
on a slow computer. A city is made once, offline (the elevation is read over the internet for just
its box):

```bash
pip install osmium shapely rasterio
```

```bash
curl -o vancouver.osm.pbf https://download.bbbike.org/osm/bbbike/Vancouver/Vancouver.osm.pbf
```

```bash
python scripts/make-city.py vancouver.osm.pbf --id vancouver --name Vancouver --bbox 49.270,-123.160,49.335,-123.035 --dem canada --start "Robson Street:49.2846,-123.1225" --start "Stanley Park:49.2985,-123.1395" --start "Coal Harbour:49.2895,-123.1235" --start "False Creek:49.2730,-123.1150" --start "Lonsdale Quay:49.3115,-123.0830" --start "Neptune Terminals:49.3045,-123.0470"
```

That writes `drive/public/cities/vancouver.json` (4.4 MB, 1.5 MB compressed: 29,500 buildings and
15,500 streets) and `vancouver.ground.bin` (2 MB, 0.5 MB compressed); list the city in
`src/drive-app/city/cities.js`. Any city works the same way, from a BBBike or Geofabrik extract
that covers its box; outside southern BC and Alberta, `--dem` takes another elevation GeoTIFF's
file or URL (USGS 3DEP in the US, Copernicus GLO-30 anywhere), or leave it out for flat ground.
`npm run test:city-drive-ui` drives it in a browser.

**Vancouver as it really looks**: what each building's walls are, their colour, its height, its roof and the famous ones'
own shapes come from online photos (Wikimedia Commons; looked at and measured, never used as textures),
the City of Vancouver's open records (when it was built, its zoning, its heritage register) and the
government's laser survey from the air. `scripts/vancouver/` has it, on the photo tools of
`scripts/new-york/`: `hoods.mjs` says what 23 neighbourhoods are like, `kinds.mjs` what a kind of
building looks like, `looks/` single buildings, `shapes/` the 39 with a shape of their own, and `facts.py`
writes what the records and the laser say of 213,000 buildings to
`drive/public/cities/records/vancouver/`, a file to a square of the map, asked for as a place needs it.
After changing any of it:

```bash
CITY_LOOKS=vancouver node scripts/make-looks.mjs   # looks/vancouver.js, for a place built in the browser
CITY_LOOKS=vancouver node scripts/vancouver/listed.mjs   # the listed city's buildings, about 25 s
npm run test:city-vancouver
```

So `make-city.py` above gives the listed city its streets and ground, and `listed.mjs` then its buildings:
run it again after `make-city.py`.
(And `node scripts/make-under.mjs vancouver` after either: what's underground is worked out from the same file.)

**The North Shore** goes by the same tools. Its houses' ages come from the District of North Vancouver's open
records (`scripts/vancouver/shore.py`; Lonsdale and West Vancouver give out none, so theirs are told by size and
roof), and its trees are the real ones: every fir, cedar and maple the laser survey saw, 515,000 of them,
found by `trees.py`, packed by `trees.mjs` into `drive/public/cities/trees/vancouver/` and planted by
`real-trees.js`. Inside its ring no other tree is made up. `trees.mjs` also says what the laser takes for
trees and isn't: the port's cranes and trains, the two bridges, and what stands on a roof.

**The ground, the terminal and the big bridges.** The world's open elevation tiles have Vancouver's waterfront 3 to 6 m
too high, so the ground from the North Shore to Coquitlam is the laser survey's own: `delta-ground.py` and `metro-ground.py`
write `drive/public/cities/ground-heights/vancouver/`, which `real-ground.js` reads. Neptune Terminals stands at its
true size (`scripts/blender/neptune.py`; a landmark's `works` in `icon-places.js` is a yard that keeps its railway, and
`yard-cars.js` parks the coal cars), and `level-listed.mjs` levels the listed city's ground under it: run it again after
`make-city.py`. The bridges held by cables straight from their towers (Port Mann, Alex Fraser, SkyBridge, Golden Ears)
are in `stayed-spans.js`, with how high the survey has their roads every 50 m; `stayed-bridges.js` draws them.
`npm run test:city-stayed-bridges` and `npm run test:city-yards` check both.

What makes a real city's *streets* its own is `street-character.js`, a switch to each by the city's region:
canopies of glass or steel over the shops (`canopies.js`), lamp posts by quarter (`lamp-posts.js`),
trolleybus wires (`trolley-wires.js`; `scripts/vancouver/trolley.mjs` writes the lines), brick and stone
streets (`laid-streets.js`), and a listed city's shopping streets filled with shops side by side. A city
that isn't in it has the plain streets every place has. For another city, add an entry beside Vancouver's;
for a new lamp post, its parts under a name in `lamp-posts.js`'s KIT. `npm run test:city-streets-own` checks it.

What's under the ground is there to drive too, wherever the map has it: road tunnels with the ramps
down to them, ways under a street on foot, the subway's tunnels (its trains stop at each platform, and
short of you if you're on their track), its stations, each with a way down from the street, and
car parks, a second level under the bigger ones. The map only says which stretches are tunnels, so
`underground.js` works out how deep each runs and where its ramps go, `tunnels.js` builds them and
cuts the ground open for the ramps, `below.js` is the light, the camera and what the car can hit in
there, `metro.js` the trains and `parkade.js` the car parks. A place built in the browser works its
own out as it's built; a listed city has it in a file, made once from Overture's map (about 12 s):

```bash
node scripts/make-under.mjs vancouver
```

`?under=0` leaves it all out, `npm run test:city-underground` tests it, and
`node scripts/shots-under.mjs <folder> "city=vancouver" mouth,road,hall,train,park` takes pictures of it.

**Driving with others**: everyone else driving the same area (about 11 km across) shows up live as a
ghost car you pass straight through, with their nickname, ride and Garage look (underglow too);
**Invite friends** makes a party link (`/?party=CODE`) that brings friends to you anywhere, on any world,
and **H** honks (in the horn picked in the Garage, which the others hear as yours). No chat; the
others see your nickname (or a guest name), your ride and where your car is in the
game, including the spot you dropped in, and nothing else of you. On the globe, a glowing dot
wherever people are driving in an area right now shows how many (and the panel's **Driving now** the
busiest areas): tap one to fly there and **Drive here** into their room (or, for several drawn as
one, down over them till they part). Only those visible nearby count (never a party, or anyone with
**Show me to drivers nearby** off), as positions to about a kilometre and counts, no names; the
rooms add their dots to the reports they already make, and `/api/online` is kept 30 s by
Cloudflare's cache, each Worker instance and browsers. A page alone on the globe in its Cloudflare
location still costs about 90 of the day's budget an hour (about 120 an hour in a location however
many watch), so it stops asking once nobody has touched it for 10 minutes. Each room is a Durable
Object on the WebSocket Hibernation API (`worker/drive/live.js`, speaking
`src/drive-app/live-protocol.js`). It switches itself off for the rest of the UTC day once it has
used its daily budget of Durable Object requests (`LIVE_DAILY_BUDGET`), so it can't use up what the
visits need, and `LIVE` in `wrangler.drive.jsonc` switches it all off (see
[Driving with others](docs/world-drive.md#driving-with-others), with what it costs). The Moon, Mars,
Vesta and Ceres have it the same way, each in rooms of its own (areas about the Earth's 11 km on a
grid of each world's, `mars:BAND.COL` and the like; cars sent in the world's own frame and drawn on
its ground, so on Vesta and Ceres they never jump as the scene follows the car), with its own
**Driving now** and dots on its own globe, and parties span every world: **Go to** and **Join** turn
the globe to the friend's world and drop in beside them, and a friend elsewhere is "· on Mars". Each
world keeps a day's budget of its own (`LIVE_MOON_DAILY_BUDGET` 20,000, `LIVE_MARS_DAILY_BUDGET`
4,000, `LIVE_VESTA_DAILY_BUDGET` and `LIVE_CERES_DAILY_BUDGET` 3,000: with the Earth's 40,000,
70,000 a day, leaving 30,000 of Cloudflare's Free plan for the rest), so one world's being spent
never shuts another's (a page drives alone there and with others on the rest, a party carrying on
through another world), and Mars's, Vesta's and Ceres's pay only for their own rooms and drivers,
never for page loads or anyone watching their globes (those are the Earth's, else the Moon's). Free
worlds' visits (never limited) are held to 20 a day connecting from one address, and on each world
an address's connections (any but the owner's) may spend only an eighth of that world's day
(`LIVE_ADDRESS_SHARE`), but never less than 1,000 requests (`LIVE_ADDRESS_FLOOR`): 5,000 on the
Earth, 2,500 on the Moon, 1,000 on the others, past which they're closed and turned away on that
world alone until midnight UTC. Pages speak protocol v3, which knows the five worlds by name, so
older pages (v2, v1) carry on and see far drivers as on the globe (see [Driving with others on
every world](docs/world-drive.md#on-every-world) and [on the
Moon](docs/world-drive.md#driving-with-others-on-the-moon)).

**Levels**: driving earns XP (each km, air off jumps, drift boosts, boost pads, landed tricks, the
first drive in each area and at each start spot, minutes with others, and the day's first drive,
more for days in a row), climbing 50 levels: level 2 in the first few minutes, 50 a long goal. Levels
unlock six new cars (a golf cart at level 5, a tuk-tuk at 8, an ice-cream van at 15, a lawn tractor
at 22, a retro wedge at 30 and a formula racer at 40), about half the Supporter Pass's Garage looks
on the way to 49, and titles for your nametag, a level badge whose frame changes every ten levels
and four colours that only levels give. While driving a slim XP bar shows under the place's name,
with "+46 XP · 1.4 km" pop-ups and a burst at each level-up; the globe's panel has a profile card
with the whole track. XP is kept with the
leaderboard nickname in D1 (an account showing its best nickname's level), or in the browser until
you pick one, which claims it. The Worker caps each report by the time since the last
(`worker/drive/progress.js`, sharing its rules with the page in `src/drive-app/levels.js`), on a
rate limiter rather than a Durable Object (see [Levels](docs/world-drive.md#levels)).

**Challenges**: a daily, a weekly and a monthly challenge on each world, the Earth, the Moon, Mars,
Vesta and Ceres, fifteen live at once, each a place and a route the same for everyone and with its own board of
the best times (the leaderboard's nicknames and levels): a checkpoint sprint through gates in order,
a hunt for stars round a place in any order, or a drive to a landmark a few kilometres off, against
the clock; on the Moon, Mars, Vesta and Ceres, a **hoop run** instead (each world's own colours and
pace: Mars's tight and slow, Vesta's fast with its hoops far apart, Ceres's climbing), flown in the
plane through hoops set over its real ground, laid out in the style of the place (a crater weaves, a mountain spirals, a landing site loops
back round), with a boost tank, carve and trick boosts and orbs to refill it, a miss costing 3 s
([Hoop runs](docs/world-drive.md#hoop-runs-the-moons-since-2026-11-26-marss-vestas-and-ceress-since-2026-11-27)). Big rings, stars and beams of light mark them, on the ground the game has (the Earth's
tiles as they load, a few rays a frame, the other worlds' own heights, their routes kept off
crater and canyon walls, measured on Vesta and Ceres from their level, no more than three of theirs
laid out an ask so a Worker just started keeps within its CPU, the page asking again for the rest), with an arrow to the next on the HUD, a countdown, the timer and a finish card with
your place on the board (a time that can't be posted for want of a signal is kept and posted when
it's back). The rotation goes round the game's own places (and busy drop-in places the owner
approves) by the Worker's secret, so nobody can read next week's from the code, each period's clear
of the places fixed for the others live and the one before; each period's is fixed in D1 as it's
first asked for, and the owner can choose any period's by hand on the admin page. Times are posted
with the visit's token and checked against the route (each leg no quicker than the fastest the game
goes) and the visit (`worker/drive/challenges.js`, sharing its rules with the page in
`src/drive-app/challenge-rules.js`). The page loads them as a chunk of their own when they're
opened, so nothing of them is in its first load; a visit that has driven 40 s is told of today's
challenge on its world, with a button to them (see [Challenges](docs/world-drive.md#challenges)).

**Ghosts and "challenge a friend"**: every challenge run is recorded as it's driven (where the car
is and which way it faces, ten times a second, packed to about 3.6 KB a minute, 4.8 KB as posted
text) and posted with its time; the Worker takes the time only if its ghost agrees with it (through
each gate at its pass time, as long as the time, never faster between two samples than the game
goes) and keeps the best's ghost (16 MB of them a challenge at most, the slowest let go first to
make room). A run races a ghost car in its ride and Garage look, its model made light (the pickup's
219,000 triangles to 90,000 in 25 draws, simplified as it looks, in a worker of its own so the page
never stalls, and raced from a run's start only if it's ready by GO), its wheels turning: your own
best by default (with none yet, the board's quickest time with a ghost the game could plausibly be
driven in, however far down), a friend's from their link, or that one from the board, with splits at
each gate ("-1.2 s") and on the finish card, and a button to hide it. **Challenge a friend** (the
finish card, your own row of a board) shares `/c?challenge=<id>&vs=<handle>`, the handle an HMAC the
Worker makes once and keeps (never the player's id), through the browser's share sheet or copied;
the page opens on it with "Ann's time to beat: 0:21.40 on the daily checkpoint sprint at Furka Pass,
5 h left" and races their ghost (another world's challenge's on that world with the Earth closed,
spending no Earth drive), and the Worker gives the link a preview card of its own for chat apps at
`/c`, the one page it runs for, so the home page stays a file served free
(`src/drive-app/ghost-rules.js`, `challenge-ghost.js`, migration `0007_challenge_ghosts.sql`; see
[Ghosts and challenge a friend](docs/world-drive.md#ghosts-and-challenge-a-friend)).

**Achievements and construction rides**: 45 badges (first drive; 10, 100 and 1,000 km; drives on the
Moon, Mars, Vesta and Ceres; challenges finished and placed in, top 10, top 3 and first, on any
board and on a daily, weekly or monthly one; parties with others; Garage looks changed and rides tried; Discoveries collected, half and all of a world's and all 68; 3, 7 and 30
days in a row), in a grid from the profile card with how far toward each ("34 / 100 km") and when it
was earned, a toast as one comes ("Achievement: 100 km driven"), never during a challenge's run.
Eight construction rides from the library come with them, driven at their real size and slow and
heavy (the bulldozer and the skid steer turning on the spot): a skid steer for 10 km, a telehandler
for three days in a row, a concrete mixer for a first challenge, a road roller for a party, a wheel
loader for 100 km, a dump truck for ten challenges, a bulldozer for a top 10 and the vac truck for a
weekly podium ("Unlocked: Vac truck", with the Garage a tap away), locked in the pickers and the
Garage until then with what unlocks them. The Worker counts challenge results, placings (from the
boards' final ranks), parties and days in a row itself; how far you drive, drives on the other worlds,
looks and rides tried come with the progress reports, a day's worth each at most; it keeps what's
earned with the nickname (an account has what any of its nicknames earned) and checks a construction
ride wherever it shows to others (boards, challenge times and ghosts, rooms). The owner's page
counts how many players have each (`src/drive-app/achievement-rules.js`,
`worker/drive/achievements.js`, migration `0009_achievements.sql`; see [Achievements and
rewards](docs/world-drive.md#achievements-and-rewards)).

**The Moon, Mars, Vesta and Ceres**: a plain load opens on an orrery first (a free visit, none of the
day's Earth drives spent until someone drives on the Earth, `src/drive-app/orrery-first.js`), and
**Worlds**, at the top of the globe's panel (or **M** on the globe, or a link with `?worlds=1`),
opens it again: the Solar System, its planets going round (still
for those who ask for less motion), where the Earth, the Moon, Mars, Vesta and Ceres are picked, each
with a sheet of its spots, your party's friends there and how many are driving there now (Mercury,
Venus and the giants are there too, "not in the game yet" or with "no ground to drive on"). It's a
native modal dialog (the five a radio group for the arrow keys), drawn by the page's own renderer, a
chunk of its own with its pictures under `/orrery/` (`node scripts/make-orrery.mjs` makes them from
the game's own maps and NASA's Blue Marble), so none of it is in the page's first load, and the ad
waits while it's open (see [Picking a world](docs/world-drive.md#picking-a-world-the-orrery)). The worlds but the Earth are
made in the page rather than streamed, the same way (`src/drive-app/body.js`, its heights and made-up ground in
`body-height.js`), and what each is (its size, gravity, files, credit and made-up ground) is one
list, `src/drive-app/worlds.js`, which the page, the Worker, the site and the tests share; each is
free and never limited. Driving with others is on every world, each in rooms of its own (see
[Worlds](docs/world-drive.md#worlds), with how to add one).

**Discoveries and the data lens** show that those four are real data. 68 real named places (21 on
the Moon, 20 on Mars, 13 on Vesta, 14 on Ceres: the Apollo, Chang'e and Chandrayaan sites, the
rovers' landing sites, Olympus Mons, Hellas, Rheasilvia's central peak, Occator's bright spots...)
each have a glowing beacon; drive or fly to one and it's collected, with a card of facts each traced
to a source (the hand-checked site pages, the places' own lines, the IAU's gazetteer, NASA's NSSDCA)
and its height measured in the game's own height grid by `scripts/make-finds.mjs`, never typed, with
the dataset named. Each world has a collection book (**Discoveries** on the profile card), worth
100 XP a find and eleven achievements (`src/drive-app/finds*.js`; see
[Discoveries](docs/world-drive.md#discoveries)). **L** (or **Heights**) colours the ground by its
real measured height over the world's datum, with a scale bar naming the dataset (LOLA, MOLA,
Dawn's HAMO) and the height under the car (`src/drive-app/lens.js`; see
[Data lens](docs/world-drive.md#data-lens)).

The Moon's shapes are NASA's (LRO's laser altimeter, every quarter degree,
`drive/public/moon/height.bin`), its colours LRO's camera's mosaic (`drive/public/moon/colour.webp`;
`npm run make-moon` makes both from NASA's CGI Moon Kit), and the craters smaller than a few
kilometres are made up, the same on every visit, down to 3 m. Its ground is a quadtree of squares on
a cube blown up into a sphere, a point every 1.3 m by the vehicle. It has a dozen start spots (the
Apollo sites, Tycho, Copernicus, a pole, the far side) and its own search; you drive it in a sixth of
the Earth's gravity (jumps as high, two and a half times as long, scored as on the Earth), under
black sky with the Earth hanging in it, with no water; and driving with others is there too, in the
Moon's own rooms. It needs no Google tiles, so `npm run dev:drive` has the real Moon without a key
(see [The Moon](docs/world-drive.md#the-moon)).

Mars's shapes are NASA's too (Mars Global Surveyor's laser altimeter, MOLA, every eighth of a degree
over the areoid, `drive/public/mars/height.bin`, 8.3 MB), its colours the Viking orbiters' mosaic as
the USGS has it (`drive/public/mars/colour.webp`; `npm run make-mars` makes both, in about half an
hour), and its craters, fewer and more worn than the Moon's, are made up below that. It has a
dozen start spots (Olympus Mons's summit caldera, Valles Marineris, the rovers' and landers' sites,
Hellas, Noctis Labyrinthus, Arsia Mons, Korolev's ice) and its own search of 55 places; you drive it
in 38% of the Earth's gravity (jumps as high and about 1.6 times as long), under a dusty
butterscotch sky with Phobos in it, with no water; and driving with others is there too, in Mars's
own rooms (see [Mars](docs/world-drive.md#mars)).

Vesta's and Ceres's shapes are from NASA's Dawn mission (the DLR's shape models from its framing
camera, and its photographs, as the USGS has them; `npm run make-asteroids` makes
`drive/public/vesta/` and `drive/public/ceres/` from them, every eighth of a degree, Vesta's heights
in steps of 2 m as its 81 km of relief is more than 16-bit metres hold), and their craters under
about a kilometre are made up. Each has eleven start spots (Rheasilvia's central peak, the Snowman
craters and the troughs on Vesta; Occator's bright spots, Ahuna Mons and Kerwan on Ceres) and its own
search of every place the IAU has named; you drive them in 2.5% and 2.9% of the Earth's gravity
(jumps as high and about six times as long), under a black sky full of stars. They're small and far
from round, so up there is along a spheroid their gravity holds level, not out from their middle
(`src/drive-app/level.js`, which the page and the Worker share), and the scene follows the car,
moved to it every 1 km on Vesta and 1.5 km on Ceres with everything in it carried, a challenge's run
and its ghost too, and the others' cars driving with you there, in each world's own rooms (see
[Vesta and Ceres](docs/world-drive.md#vesta-and-ceres)).

World Drive's fourteen cars are models from Sketchfab (CC BY, credited in its About box and ride
picker): sports cars and supercars (a retro wedge, a formula racer, a hypercar, a cyber muscle car)
and fun and odd rides (a golf cart, a tuk-tuk, an ice-cream van, a lawn tractor) among them, each
with handling of its own. They're kept out of the construction app's library: `npm run
add-drive-car` imports one into `drive/public/cars/`, which only World Drive's build publishes,
finding its wheels so they spin and steer (a three-wheeler's too, and standing up a model saved
lying down, or painting over a real place's number plate), and `npm run drive-car-thumbs` draws its
picture for the picker (see [World Drive's cars](docs/world-drive.md#world-drives-cars)).

A **Supporter Pass** (CA$1.99/month, CA$19.99 once and kept for good, or CA$0.99 for 24 hours,
towards the running costs) unlocks twenty more rides: the six cars levels bring, at once;
seven cars of its own (a neon racer, a night cruiser, a dune buggy, a farm truck, a police cruiser
and two showpieces, a hypercar and a cyber muscle car); and seven built in code (a sports coupe, a
monster truck, a city bus, a hovercraft, a lunar rover, a flying saucer and a rocket dragster), each
handling its own way and each with moving parts of its own; every look in the Garage at
once (paint, finishes from satin to chrome and colour-shift, decals, rims, a neon underglow in eight
colours and a rainbow, horns, seventeen more boost styles, flame colours and trails, some of which
levels unlock over time), +50% XP, a ⭐ on the leaderboard and 30 Earth drives a day, even past the
day's cap for everyone (everyone else gets one free try, then City Drive, the Moon, Mars, Vesta and
Ceres, which are free). It's offered where it matters most, once the free try of the real Earth is had ("Get the Supporter
Pass"), and bought with a Stripe Payment Link (from any country) after signing in, so it's yours
in any browser; Stripe's signed webhook records it. Signing in is with
Google or with a **username and password** (PBKDF2-SHA-256 at the Workers runtime's most, 100,000
iterations, with a salt of its own; guessing slowed per address and per username without letting a
stranger elsewhere lock the owner out (Google's sign-in always works); an email only for receipts, if given, so a password can't be recovered unless Google is linked
too), and either can be linked to the other, with fresh proof
of each, never the session alone: one account, with its pass, level, times and Garage, whichever way
you signed in (see [Username and password
accounts](docs/world-drive.md#username-and-password-accounts)). Buying stays off ("Coming soon")
until `GOOGLE_CLIENT_ID` and the webhook's secret are set (see [Supporter Pass (buying
it)](docs/world-drive.md#supporter-pass-buying-it) for the owner's steps).

**Ads**: one Google AdSense banner on the globe only (never while driving, paused or on the places'
pages), off until `ADSENSE_CLIENT` is set, never shown (nor Google's script loaded) for a supporter,
loaded lazily once the globe is up, with `/ads.txt` from the Worker; consent is Google's own CMP (see
[Ads](docs/world-drive.md#ads)).

For search engines and links, the site has a page for each start spot and a few more famous places
(`/drive/<place>/`, built from `drive/site/`, each with a **Drive here** that opens the game with the
place pinned), a page about driving on each other world (`/moon/`, `/mars/`, `/vesta/`, `/ceres/`)
and one for each of their start spots (`/moon/<place>/` and so on, from `drive/site/moon.js`,
`mars.js`, `vesta.js` and `ceres.js`, whose **Drive here** turns the globe to that world with the
spot pinned), a sitemap, robots.txt, structured data and link cards (`npm run drive-site-images`
draws them, and `npm run drive-site-images -- moon mars` the Moon's and Mars's, from the game itself;
Vesta's and Ceres's aren't drawn yet, so their pages have World Drive's own card); see
[Search engines](docs/world-drive.md#search-engines).

For the owner, `/admin.html` (signed in with a Google account in `ADMIN_EMAILS`) shows the **play
stats**, counts a day with nothing of who (no cookie): visits, play time, how far visits get, devices,
the worlds, searches by kind, problems and the rest; and **where people drop in**, a heat map of
each world with the top places named and a link into the game at each, for today, the
week or the month; and the **challenges**: the fifteen live and the fifteen next, your picks however far
ahead, any period's chosen by hand, and busy places approved for the rotation. Each drop-in's place is only its cell of a grid about a kilometre each way, sent
with the play stats and counted once a day for each visitor and each visit, an Earth place only from
a visit the Earth's caps let through, and none from the owner's (`src/drive-app/dropin-cells.js`,
`worker/drive/dropins.js`; see [Where people drop in](docs/world-drive.md#where-people-drop-in)).

How to play, the leaderboard (how cheating is limited, and looking after it in the D1 console), the
settings and limits, deploying (`npm run deploy:drive` applies the database's migrations first), and
the owner's Google Cloud steps (a separate project and key, restricted to worlddrive.app and the Map
Tiles API, a daily quota and budget alerts) are in [docs/world-drive.md](docs/world-drive.md).
Tests: `npm run test:drive-worker`, `npm run test:drive-ui`, `npm run test:drive-pro-ui`,
`npm run test:drive-seo`, `npm run test:drive-live`, `npm run test:drive-live-ui`,
`npm run test:drive-levels`, `npm run test:drive-levels-ui`, `npm run test:drive-moon-ui`,
`npm run test:drive-mars-ui`, `npm run test:drive-asteroids-ui`, `npm run test:drive-orrery-ui`,
`npm run test:drive-orrery-first`, `npm run test:drive-plane`, `npm run test:drive-finds`,
`npm run test:drive-finds-ui`, `npm run test:drive-lens` and `npm run test:drive-lens-ui` (the
browser ones one at a time).

## About the Sketchfab model

The [Neptune Terminal (North Vancouver)](https://skfb.ly/oyAVS) model on Sketchfab belongs to
`plowright.andrew`. It is set to **not downloadable** and has no licence, so this project can't use it as is.
Contact the author for the file and permission to use it. If they agree, export it as `.glb` and add it
like any other model. It has about 760k vertices, which is probably about as detailed as Google's mesh.

## Project layout

```
index.html          page shell and overlays
src/config.js       site location, start position, player tuning, your models  <- edit this
src/main.js         sets everything up and runs the render loop
src/world.js        Google tiles, lights, the flat stand-in ground
src/walk.js         walk/fly controller with gravity, collisions, bounces, the view turn and the zoom's glide
src/zoom.js         the mouse wheel and trackpad pinch: zoom toward the cursor, chase camera distance
src/underground.js  under Google's ground in your own models: the mesh over them cut away (U, or by itself)
src/views.js        preset views carried by models (the bar at the top): glide the camera to each
src/repair-areas.js Edit areas: move, add, change and delete the B2D2 model's repair areas, saved for everyone
src/repair-geometry.js  the repair areas' geometry (cut-outs, recesses, rebar), shared with the build
src/repair-photos.js    photos of repair areas: the strip in the editor's panel, sending, the large view
src/repair-timeline.js  Timeline: the repair areas played back day by day, as each reached each stage
src/repair-crew.js      the timeline's crew: a worker with a chipping hammer at each panel chipped that day
src/repair-crew-figures.js  the worker and the demolition machine, drawn and animated
src/model-edits.js  Edit model: beams added to the B2D2 model and its walls painted, saved for everyone
src/placements.js   models' positions saved on the live site for everyone (Save position for everyone),
                    and the admin passcode for anything saved for everyone
src/shared-items.js items the admin saved for everyone: loaded for everyone, Save / Remove for everyone
src/legend.js       the Controls panel: the keys for what you're doing now
src/build-stages.js the stage picker for a model built in stages (C32's take-up: demolition to built)
src/player.js       the construction workers you walk as (K): their bones, their walk, third and first person (C)
src/layers.js       the Show panel: layers, hidden items and Before / After (B)
src/drive-prompt.js V: what it drives, the "Press V to drive" prompt and twin.startDriving()
src/models.js       loads and places your glTF models
src/placement.js    the P panel
src/raycast.js      fast raycasting (three-mesh-bvh) for walking and snapping
src/library.js      loads the library (downloaded models + built-in pieces)
src/procedural.js   built-in site pieces generated in code
src/parts.js        builds those pieces from parts merged into one mesh per material
src/trailers.js     site trailers: offices, double-wide, washroom, lunchroom; src/covers.js fabric
                    shelters, canopies, scaffold enclosure, fence runs, hoarding
src/water-treatment.js  frac and weir tanks, sand filter, dosing trailer, trash pump, dewatering bag
src/people.js       workers and a traffic control person, for scale
src/power-models.js generators, compressors and the fuel tank, built in code
src/crane-models.js mobile cranes and telehandlers, built in code; src/plant-parts.js their parts
src/tower-crane.js  the tower crane (a kind, set up in the P panel) and its reach circle
src/sidebar.js      the library sidebar: placing, selecting, moving, drawing flatten areas
src/handles.js      on-map handles for the selected item: turning, resizing areas, a pit's depth
src/toolbar.js      the toolbar over the selected item, its size editor and Undo after deleting
src/flatten.js      flatten areas: press Google's mesh flat inside a rectangle
src/drive.js        race mode: driving, jumps, cameras, speedometer; flying, booster, drifts, stunts
                    (crash: 'launch': bounce and launch, air tricks, score) and water (where a
                    hovercraft throws up spray) as options
src/drive-hud.js    a self-contained driving HUD with touch buttons, the DRIFT button, hit words,
                    trick pop-ups and the score, for other apps (World Drive)
src/drive-fx.js     booster flame, tyre smoke and drift sparks; a hit's sparks and bits, scrapes, dust;
                    a hovercraft's spray, and a splash's spray and foam (others' cars from older pages)
src/drive-boosts.js boost styles (plasma, lightning, bubbles, a galaxy...) and the supersonic boom,
                    streaks and shock diamonds, each a fixed batch of quads drawn in one go (two for dragon fire and
                    spooky), for drive-fx.js
src/kart.js         the go-kart model and its library item
src/layout.js       saves placed items in the browser; export/import
src/kinds.js        placed things that aren't models (areas, pits, piles): how features register them
src/terrain.js      the ground that can be dug and piled: heights, volumes, drawing, saving
src/earthworks.js   excavations and stockpiles, and their tools; src/pour.js animates pouring
src/excavation-design.js  an excavation worked out from its params, no scene or DOM: sides, the
                    design surface, support levels, stages, quantities, WorkSafeBC checks
src/excavation-section.js  the section card, 3D cut-away, quantities and nearby check;
                    src/excavation-section-drawing.js works the section out (no scene or DOM)
src/shoring.js      shoring in excavations: trench systems, walls side by side, support levels; readouts
src/shoring-models.js  the shoring pieces, for pits and the library's Shoring category
src/shoring-ground.js  draws a shored pit's walls straight up behind the shoring
src/laydown.js      laydown areas: coloured site areas draped on the ground, with labels
src/rows.js         rows: many of one library item along a line drawn on the ground (Row on a card)
src/markups.js      markups: dimensions, height dimensions, arrows and notes, pinned to items they're
                    drawn on (docs/build.md)
src/excavator.js    digging with an excavator; src/excavator-model.js builds the machines
src/cloud.js        sign in with Google, layouts in your account, share links (needs the Worker)
src/premium.js      the Pro equipment pack: locked cards and the buy dialog (needs the Worker)
worker/             the Cloudflare Worker: accounts, layouts and premium API (D1), serves the built site
worker/premium.js   premium settings and the Stripe webhook
worker/vercel.js    the Worker as a Vercel Function; worker/postgres.js gives it D1's API on Postgres
api/index.js        the Vercel Function (vercel.json sends /api/* to it)
scripts/add-asset.mjs   imports a model from Sketchfab or Poly Haven into public/library
scripts/add-own-asset.mjs  imports a model of our own (a CAD-built GLB) into public/library
scripts/step-to-glb.py  turns a STEP file into a GLB for add-own-asset
public/library/     downloaded models and our own, library.json catalog, thumbs/ and CREDITS.md
scripts/add-drive-car.mjs, drive-car-thumbs.mjs   import a car for World Drive into drive/public/cars
                    (its own cars.json, thumbs/ and CREDITS.md; World Drive's build only)
scripts/make-earth.mjs  World Drive's own globe of the Earth (drive/public/earth/): NASA's Blue Marble
scripts/make-moon.mjs   World Drive's Moon (drive/public/moon/): NASA's heights and picture of it
scripts/make-mars.mjs   World Drive's Mars (drive/public/mars/): MOLA's heights and the Viking mosaic
scripts/make-asteroids.mjs   World Drive's Vesta and Ceres (drive/public/vesta/, ceres/): Dawn's maps
scripts/make-orrery.mjs   World Drive's orrery pictures (drive/public/orrery/): the worlds' own, small
scripts/make-towns.mjs  the towns World Drive's admin page names drop-in places by (Natural Earth's)
src/geo.js          lat/lon <-> local metres
public/models/      put your .glb files here
drive/index.html    World Drive's page; its code is src/drive-app/ (docs/world-drive.md)
worker/drive/       World Drive's Worker: the Maps key per visit, caps, Turnstile, search, the leaderboard,
                    levels' XP, the Supporter Pass (Google's or a username's sign-in, Stripe's webhook), driving with
                    others' rooms, the owner's play stats, where people drop in and challenges
                    (with their ghosts, and a friend's link's page and preview card)
vite.drive.config.js, wrangler.drive.jsonc   World Drive's build and Worker settings
```

The scene uses metres with the origin at the terminal centre (`SITE` in `config.js`):
+Y is up, +Z is north and +X is west. Always go through `enuToLocal()` / `localToEnu()` in `geo.js`
rather than setting x/z by hand.

## Building and hosting

```bash
npm run build
```

`dist/` is a static site, so it can go on GitHub Pages, Netlify, Vercel or Cloudflare Pages.
Add the site's origin (for example `https://yourname.github.io/*`) to the API key's website restrictions.

For accounts and share links, host it on its Cloudflare Worker instead: `npm run deploy` builds the
site without the environment key and deploys the Worker (see [docs/accounts.md](docs/accounts.md)).
It runs as the `neptune-twin-app` Worker (address in its Cloudflare dashboard), deployed by Workers Builds on
every push to `claude/kind-ride-ovicsk`.
Or on Vercel, whose build (`npm run build:server`) also leaves the key out: see
[docs/deploy-vercel.md](docs/deploy-vercel.md).

## Google's terms, in short

- Stream the tiles; don't download them or bake them into Blender or Unreal files.
- Keep the attribution visible. The app shows the Google Maps logo and the data providers in the
  bottom-right corner, plus a note that models you add are your own data, not Google's.
- Your own models must not be traced or otherwise derived from Google's 3D mesh. Build them from your
  own drawings, photos or scans.
- Flattened areas change how the mesh is drawn in the browser only, and the attribution says so when
  any are in use. Hiding parts of the mesh to show proposed work is common practice (CesiumJS clips
  Google's tiles the same way), but check the terms if you publish screenshots of edited areas.
- Read the current [Map Tiles API policies](https://developers.google.com/maps/documentation/tile/policies)
  before you share the site widely.
