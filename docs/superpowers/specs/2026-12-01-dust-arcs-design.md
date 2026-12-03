# Dust in arcs: design

Approved 2026-12-01. A small change.

## Why

The owner wants realism on the far worlds, and named this as the obvious first piece: the dust off
the wheels moving the way it does in the Apollo rover footage. Today's tyre dust (drive-fx.js,
`dusty`, 2026-11-30) is a soft puff that floats and fades like smoke, even on the Moon. With no air,
real dust doesn't hang: each grain flies in a clean arc and falls straight back.

## What

- **Moon, Vesta, Ceres (no air):** the floating puffs off the tyres are replaced by grains, thrown up
  and back from each rear wheel in a fan. Each flies at the world's gravity and is gone when it comes
  back down to where it started: no cloud behind the car. Faster and sliding harder, more of them and
  higher.
- **Mars (thin air):** the same grains, and today's puffs stay as a light haze.
- **Low gravity shows:** the same throw rises and hangs far longer on Vesta and Ceres than on the
  Moon. A grain lasts at most GRAIN_LONGEST s, fading over its last part, so the asteroids' long arcs
  don't pile up.
- Fewer on a phone (effects' `detail`), half as many for less motion (`calm`), as the puffs already
  scale. Grains are a pool of their own, the oldest reused for the newest.
- **Unchanged:** the Earth, scoring, tracks, landing dust, the body lean, others' cars.

## Approaches

- **A grains module of its own, `src/drive-grains.js` (picked):** small sprites flown under gravity,
  landing by time (back at their starting height after 2·vy/g), tested in node like the tracks.
- Reuse the smoke pool with `fall = 1`: rejected; it fades and grows every particle like smoke, and
  shares 64 sprites with burnouts and drifts.
- Ground-height checks per grain: rejected as costly; the ground under a wheel is close enough to
  flat over a grain's few metres.

## Builder's calls

Grain sizes, speeds, pool size and GRAIN_LONGEST, tuned by screenshots on the Moon and Vesta.
