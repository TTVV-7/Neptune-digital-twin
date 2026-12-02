# World Drive keychain fidgets: design

## Why

Merch after the coasters. 3D-printed keychains that are fidget toys, made from World Drive's own
rides, so they read as ours rather than generic printables. Printed on a Snapmaker U1 (four-toolhead
toolchanger, 0.4 mm nozzle), so parts can be in up to four colours.

## What

Three keychains, about 50 mm long, each printed in one go with its moving parts already in place
(no assembly, no supports):

1. **Formula racer** (World Drive's level-40 car): four wheels that roll.
2. **Retro wedge** (level 30, "eighties"): rolls, plus a full-width pop-up light bar that flips up
   and clicks back down.
3. **Flying saucer** (a Supporter Pass ride, whose rim ring turns in the game): an outer ring that
   spins round the hull, with the key ring through the middle.

Plus a **clearance test coupon**: the same wheel mechanism at gaps from 0.25 to 0.45 mm, labelled,
to print first and choose the gap used for all three.

Goals: prints reliably on a 0.4 mm nozzle at 0.16–0.2 mm layers with no supports; moving parts are
free after printing (a flick at most); robust enough to live on keys; two to four colours.
Non-goals: exact replicas of the game's models; tiny scale; snap-together kits.
Anti-goals: anything needing supports, glue or cleanup with a knife; parts that fuse on a typical
printer; sharp points.

## Approaches considered

- **Code-built CAD (chosen):** Python with the manifold3d solid modelling library. Exact gaps and
  angles, parameters for clearance, repeatable, and the files can be checked automatically.
- **AI-generated meshes (hi3D):** nicer organic shapes, but cannot hold 0.3 mm working gaps, so no
  working axles or hinges.
- **OpenSCAD:** good fit too, but not installable here; manifold3d is the same engine OpenSCAD now
  uses.

## Key design decisions

**Print orientation: on the side.** A car can't print upright with rolling wheels: whatever touches
the bed under the body would also touch the table. Upside down breaks on the wedge's sloping bonnet.
So both cars print lying on their left side, and their outline is the profile seen from the side.
That gives a crisp silhouette (the view a keychain is seen in), vertical axles, and a vertical hinge
for the light bar.

**Wheels: axle sets.** Each axle is one moving part: left wheel, shaft and right wheel. The left
wheel sits on the bed. Each wheel's inner face is a 45° cone rising to the shaft, and the body
around it is a matching 45° funnel with the clearance gap between. No surface prints over a gap at
less than 45°, and the cones hold the axle in the body both ways along its length.

**Light bar (wedge):** a bar the full width of the car (so it touches the bed and the top face,
nothing above or below it), turning in a cylindrical socket in the body that wraps more than half
way round it, with a 45° ridge and groove to hold it along its length. A thin flexible finger in the
body rides over a cam on the bar, so it clicks at closed and open. Stops limit it to about 70°.

**Saucer:** printed flat. Hull and ring both on the bed, linked by a 45° V ridge and groove (the
usual print-in-place bearing). The key-ring hole goes through the hull's centre.

**Gap:** one parameter, `CLEARANCE`, default 0.35 mm measured square to the surfaces, set from the
coupon.

**Colours:** each colour is its own object in a 3MF file, so Snapmaker Orca maps them to toolheads:
body, tyres (black), accent (stripes and number inlaid 0.4 mm into both side faces), and for the
wedge, the light bar.

**Key ring:** a hole straight through the car side to side (vertical when printing), at the rear.

## Checks (automated)

For every model: each part is a closed, valid solid; moving parts don't touch the body; the
smallest gap is at least the clearance; each moving part is held in (moving it along its axis by
twice the gap hits the body); the light bar swings through its range without hitting anything but
its click finger; downward-facing overhangs steeper than 45° are reported (should be none apart from
tiny areas); everything fits within 270 mm and is at least 0.8 mm thick where it matters.

## Outputs

`merch/keychains/`: the generator scripts, `out/` with a 3MF and STLs per model, preview pictures,
and a README with print settings for the U1.

## Left to the builder

Exact silhouettes and proportions, the number and stripe artwork, the cam size of the click (kept
adjustable), and the coupon's layout.
