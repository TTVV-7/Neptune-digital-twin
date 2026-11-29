# World Drive: more drivable vehicles, and hi3D icons

Short design, agreed in conversation on 2026-11-29.

## Why

World Drive costs about $3 a day to run, and traffic has reached about 615 visitors a day. Free players get one
Earth drive a day, so the level track needs to feel worth climbing, and the Supporter Pass needs more
reasons to buy it. About 30 drivable models already sit in `public/library/`, and only 8 of them are rides
today (`works.js`, each unlocked by an achievement). The achievements, Discoveries and level rewards show
emoji, and hi3D pictures would make them feel finished.

Ads are a separate job, done afterwards in another session. `docs/drive-ads-handoff.md` has the notes for it.

## Goals

1. **More vehicles, split by purpose**
   - **Free with levels** (supporters get them at once, the same as the level cars): the everyday work
     vehicles, placed in the gaps between the level track's existing rides (5, 8, 15, 22, 30, 40), so a new
     vehicle comes every few levels.
   - **Supporter Pass only**: the showpieces (fire engine, ambulance, school bus, cranes, boom pump, boom
     lift). They show locked in the Garage with a "Pass" chip.
   - Each one gets its own handling in `works.js`.
2. **hi3D icons**
   - One for each achievement (about 46), replacing the emoji circle.
   - One for each Discovery kind (13).
   - One for each level title (25), each badge frame (6) and each upgrade (4 parts), where the level
     screens show them.
   - Garage looks keep their colour swatches. Rides keep their rendered thumbnails.

## Non-goals and anti-goals

- No real maker's name in the game, and no model with a visible logo. Each candidate gets a screenshot
  check, and any with a badge or decal is dropped. This loosens the earlier rule, which left out any model
  credited to a maker: a model credited to CAT, JCB or Genie is now allowed if its in-game name is generic
  and it shows no logo. The credit line stays, since the CC BY licence requires it. A model whose licence
  isn't CC BY or CC0 is left out.
- No AI pictures of individual real places. Discoveries are real, hand-sourced places, so an icon is drawn
  for each *kind* (crater, volcano and so on), never for a place.
- Free Earth drives don't change.

## Approaches considered

- **Vehicle unlocks:** (a) everything with achievements, as the 8 are now; (b) everything with levels;
  (c) split between levels and the pass. **Chose (c):** the free players' track gets fuller, and the pass gets
  the vehicles kids want most.
- **Icons:** (a) hand-drawn SVG; (b) hi3D renders, one style prompt, background cut out, saved as small WebP;
  (c) leave the emoji. **Chose (b):** it's what was asked for, and it's cheap (about 4 points an image,
  about 400 of the 1,512 available).

## Decided: the vehicle line-up

Final, after the licence and logo checks (all CC BY or the project's own CAD). Dropped for a visible maker's
mark: boom lift, grader, tandem roller, tandem dump truck, CAT excavator, cargo van, crane truck. Dropped
because they don't look drivable (boom raised, outriggers down): both big cranes and the boom pump.

| Level | Vehicle (free; the pass unlocks them at once) |
|---|---|
| 2 | Sedan (`car-sedan`) |
| 3 | Mini excavator (`mini-excavator-cad`) |
| 7 | Forklift (`forklift-5000lb`) |
| 10 | Water truck (`water-truck-4000gal`) |
| 12 | Box truck (`box-truck-16ft`) |
| 14 | Backhoe (`backhoe-loader-cad`) |
| 18 | Delivery van (`step-van`) |
| 20 | Flatbed truck (`flatbed-truck-loaded`) |
| 25 | Track loader (`compact-track-loader`) |
| 27 | Fuel truck (`fuel-lube-truck`) |
| 33 | Wheeled excavator (`excavator-wheeled-13t`) |
| 37 | Container handler (`container-handler-empty`) |
| 43 | Railcar mover (`railcar-mover`) |

**Pass only:** fire engine (`fire-engine-pumper`), ambulance (`ambulance-type-3`), school bus (`school-bus`),
semi truck (`semi-tractor-t800`), big excavator (`excavator-40t`).

## Left to the builder

- **How the new rides fit the code.** They extend the works-ride path (library model, `works.js` tuning, a
  `drive/public/works/<id>.webp` thumbnail from `scripts/drive-car-thumbs.mjs --works`). Each is unlocked
  by a level reward (`levels.js` `ride(...)`) or by the pass, not by an achievement. `rideLocked` and
  `rideUnlock` in `vehicles.js` need to handle a works ride with no feat. The Worker accepts the new ids
  (catalog lists → `RIDE_IDS`, live-protocol `VEHICLES`). The site build publishes the new models.
- **The icon style.** A glossy 3D game icon, the same lighting for every one, on a flat background that's
  cut out (or matched to the UI's dark panel) and cropped round. Saved at 128 px WebP, about 10 KB each,
  in `drive/public/icons/`, and loaded lazily. If an image fails to load, the emoji shows instead.
- **Picture quality.** Every icon gets looked at, and any off-style or wrong one is regenerated.
