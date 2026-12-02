# World Drive keychain fidgets Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Generate print-ready, multi-colour, print-in-place keychain fidgets (formula racer, retro wedge, flying saucer) and a clearance test coupon for a Snapmaker U1, with automated print checks.

**Architecture:** A small Python package `kc` (solid helpers, a shared axle-set mechanism, checks, export) under `merch/keychains/`; one module per model returning a `Model` of coloured parts plus motion metadata; `build.py` builds every model, runs every check, writes `out/` (3MF + STL + PNG previews). Cars print on their left side (lateral axis = print Z, bed at z = 0).

**Tech Stack:** Python 3.13, manifold3d (CSG), trimesh (mesh I/O, proximity, 3MF), numpy, pytest; previews rendered with three.js (repo dependency) in Playwright's headless Chromium.

**Spec:** `docs/superpowers/specs/2026-12-02-keychain-fidgets-design.md`

## Global Constraints

- Units are millimetres. Print bed is the plane z = 0; nothing below it; every part has a face on z = 0 or is joined to one.
- `CLEARANCE` default 0.35 mm, measured square to the surfaces; every model takes `clearance` as a parameter.
- Nozzle 0.4 mm: walls ≥ 0.8 mm (≥ 1.2 mm where a part takes load: key ring, axles, finger root).
- No surface facing down steeper than 45° from vertical except on the bed or bridges ≤ 2 mm.
- Cars about 50 mm long (45–60), saucer about 45 mm across; all within 270 × 270 × 270 mm.
- Key-ring hole ≥ 4.5 mm diameter, ≥ 2 mm of material round it, vertical in print.
- Colours: body, tyres `#1b1b1b`, accent, (wedge) light bar; each colour one object in the 3MF, named `<model>-<role>`.
- Accent inlays 0.4 mm deep on both side faces (z = 0 and z = W).
- No game assets copied: shapes are new, styled after the rides' names and blurbs.

## Review Focus

1. Elephant's foot at the bed fusing a wheel or ring to the body: the gap in the first 0.4 mm must be ≥ clearance + 0.3 (45° chamfer on both edges at z = 0). Test in Task 1 (`test_bed_gap_widened`) and checked per model in Task 6.
2. Thin silhouette features (wing tips, spoiler, finger) snapping on keys: every model's 2D silhouette opened by 0.6 mm (offset −0.6 then +0.6) loses < 2 % area except declared features. Test per model (`test_no_thin_features`).
3. Moving part fused anywhere, not just the obvious gap: `min_gap(moving, fixed) ≥ 0.95 × clearance` for every moving/fixed pair. Per model test.
4. Moving part falls out on the keychain: translating along its axis by 2 × clearance in either direction intersects (volume > 0.01 mm³). Per model test.
5. Light bar jams: sweeping it 0 → open in 5° steps intersects nothing but the click finger. Task 4 test.

---

### Task 1: Core package (solid helpers, axle set, checks, export)

**Files:**
- Create: `merch/keychains/requirements.txt` (manifold3d, trimesh, numpy, lxml, networkx, pytest)
- Create: `merch/keychains/kc/__init__.py`, `kc/params.py`, `kc/solid.py`, `kc/axle.py`, `kc/checks.py`, `kc/export.py`, `kc/model.py`
- Test: `merch/keychains/tests/test_core.py`

**Interfaces:**
- Produces:
  - `kc.params`: `CLEARANCE = 0.35`, `TYRE = "#1b1b1b"`, `BED_CHAMFER = 0.4`, `MIN_WALL = 0.8`
  - `kc.model`: `@dataclass Part(name: str, solid: Manifold, colour: str, moving: bool = False, axis: tuple[float,float] | None = None)` (axis = the vertical axis's (x, y) for a moving part); `@dataclass Model(name: str, parts: list[Part], width: float, silhouette: CrossSection | None = None, thin_ok: list[CrossSection] = [], sweep: dict | None = None)`; `sweep = {"part": name, "axis": (x, y), "angles": list[float], "ignore": Manifold}`.
  - `kc.solid`: `extrude(cs: CrossSection, z0: float, z1: float) -> Manifold`; `revolve(profile: list[tuple[float,float]], x: float, y: float) -> Manifold` (profile in (r, z), revolved about the vertical line through (x, y)); `offset_profile(profile, d) -> list[tuple]`; `text(s: str, height: float) -> CrossSection` (block segment font: digits 0–9, A–Z needed: `W D N`, `.`).
  - `kc.axle`: `axle_set(x: float, y: float, width: float, wheel_r: float, wheel_t: float = 3.0, shaft_r: float = 2.0, clearance: float = CLEARANCE) -> tuple[Manifold, Manifold]` returning `(moving, keepout)`: moving = left wheel (z 0..wheel_t, rim radius wheel_r), 45° cone to the shaft, shaft, mirrored right wheel ending at z = width; keepout = moving's profile offset by clearance, plus a 45° chamfer widening the gap by `BED_CHAMFER` at z = 0 and z = width. Raises `ValueError` if `width < 2*(wheel_t + wheel_r - shaft_r) + 2`.
  - `kc.checks`: `is_solid(m) -> bool`; `min_gap(a: Manifold, b: Manifold, samples=20000) -> float`; `captured(moving: Manifold, fixed: Manifold, d: float) -> bool` (±z translations both intersect); `sweep_hits(moving, fixed, axis, angles, ignore=None) -> list[float]` (angles whose rotated moving intersects fixed − ignore by > 0.01 mm³); `overhang_area(m, max_deg=45, bed_tol=0.05) -> float` (mm² of faces facing down steeper than max_deg, not on the bed); `thin_area(cs: CrossSection, r=0.6) -> float`; `bed_gap(moving, fixed, z=0.2) -> float` (min gap measured in the slice at height z).
  - `kc.export`: `write_model(model: Model, out_dir: Path) -> list[Path]` (one STL per part + `<name>.3mf` with a named, coloured object per part, and the parts' placement preserved).

- [ ] **Step 1: Write failing tests** in `tests/test_core.py`:
  `test_axle_set_is_solid` (both outputs `is_solid`), `test_axle_gap` (`min_gap(moving, box − keepout) >= 0.95*0.35` for a 40×20×20 box), `test_axle_captured` (`captured(..., 0.7)`), `test_axle_no_overhang` (`overhang_area(box − keepout) < 1.0` and `overhang_area(moving) < 1.0`), `test_bed_gap_widened` (`bed_gap(moving, fixed, 0.2) >= 0.35 + 0.3`), `test_axle_too_narrow_raises` (width 10 → `ValueError`), `test_text_digits` (`text("40", 5)` area > 0, bounds height ≈ 5), `test_export_3mf_roundtrip` (write a two-part model, reload the 3MF with trimesh: 2 geometries, names match).
- [ ] **Step 2:** `cd merch/keychains && python -m pytest tests/test_core.py -q` → fails on import.
- [ ] **Step 3:** Implement the modules above. Use `CrossSection.offset` for profile offsets and `Manifold.revolve` for bodies of revolution; for `min_gap` sample surface points of `a` with trimesh and query `trimesh.proximity.signed_distance` against `b`.
- [ ] **Step 4:** Tests pass.
- [ ] **Step 5:** Commit `Merch: keychain core: axle set, checks, 3MF export`.

### Task 2: Clearance coupon

**Files:** Create `merch/keychains/models/coupon.py`; test `tests/test_coupon.py`.

**Interfaces:** Consumes Task 1. Produces `build(clearance: float = CLEARANCE) -> Model` (name `coupon`), ignoring the argument's value for the row: five axle sets at gaps `[0.25, 0.30, 0.35, 0.40, 0.45]` in one bar (each in its own block, wheel_r 5, width 17), each gap's value embossed as raised 0.6 mm text on the top face; body colour `#d8d8d8`, accent text `#e8562a`.

- [ ] Tests `test_coupon_five_axles`, `test_coupon_gaps` (each pair's `min_gap ≥ 0.95 × its gap`), `test_coupon_fits` (footprint ≤ 120 × 30). Implement, pass, commit `Merch: keychain clearance coupon`.

### Task 3: Formula racer

**Files:** `merch/keychains/models/formula.py`; `tests/test_formula.py`.

**Interfaces:** Produces `build(clearance=CLEARANCE) -> Model` (name `formula`): side silhouette (x along length, nose at +x, y up, wheels' bottoms at y = 0) extruded to width 20; front wing, nose, cockpit with helmet bump, airbox, sidepod, rear wing on endplate; large exposed wheels (wheel_r ≈ 7, protruding ≥ 1.0 below the body's lowest point and visibly above the body line); key-ring hole through the rear wing endplate. Body colour `#e8562a`, accent `#ffffff` (inlaid racing number `40` and a stripe on both sides), tyres `TYRE`.

- [ ] Tests (same set for every car, write them as a shared helper `tests/car_checks.py: assert_car(model, clearance)`): solids valid; gaps; captured; `overhang_area(body) < 2.0`; `thin_area(silhouette) / area < 0.02` excluding `thin_ok`; key-ring hole ≥ 4.5 mm; length 45–60; wheels lowest (min y of moving parts < min y of body − 1.0); bed gap ≥ clearance + 0.3. Implement, pass, commit `Merch: formula racer keychain`.

### Task 4: Retro wedge with pop-up light bar

**Files:** `merch/keychains/models/wedge.py`; `tests/test_wedge.py`.

**Interfaces:** Produces `build(clearance=CLEARANCE, click=0.3) -> Model` (name `wedge`): low wedge silhouette (sharp nose rising in one line to a flat-ish rear deck, small rear spoiler), width 20, two axle sets; a light bar part (moving, full width z 0..20, colour `#f2c230`) hinged about a vertical axis just behind the nose: knuckle radius ≥ 2.5 in a socket wrapping ≥ 220°, 45° V ridge/groove at mid-width for retention, stops at 0° (closed, flush with the bonnet line) and 70° (open); a flexible finger in the body (thickness 0.9–1.2, free length ≥ 6) pressing a cam on the knuckle with `click` mm interference at 35°, clearance at 0° and 70°. `sweep = {"part": "wedge-lightbar", "axis": hinge, "angles": range(0, 71, 5), "ignore": finger region}`. Body `#2fb3c0`, accent `#ff4f9a` (inlaid `WD` and a stripe), tyres `TYRE`.

- [ ] Tests: `assert_car`; `test_lightbar_sweeps` (`sweep_hits` == []), `test_lightbar_captured`, `test_finger_engages` (at 35° the bar intersects the finger region, at 0° and 70° it doesn't). Implement, pass, commit `Merch: retro wedge keychain with pop-up light bar`.

### Task 5: Flying saucer spinner

**Files:** `merch/keychains/models/saucer.py`; `tests/test_saucer.py`.

**Interfaces:** Produces `build(clearance=CLEARANCE) -> Model` (name `saucer`): printed flat, about 45 mm across, 12–14 mm tall. Hull (fixed, `#b7c2cc`): lower disc + dome (45° max slopes, dome may be a stepped/faceted cone) with a 5 mm key-ring hole down the centre; dome cap colour `#7fd6ff` as a separate part (window) bonded to the hull. Ring (moving, `#ff9f1c`): outer rim with 16 shallow grip notches and 16 raised "lights", joined to the hull by a 45° V ridge/groove bearing, both on the bed, bed gap chamfered. 

- [ ] Tests: solids; gap; captured (ring translated ±z and ±x by 2 × clearance intersects); `overhang_area(hull) < 2.0`, `overhang_area(ring) < 2.0`; diameter 40–50; bed gap. Implement, pass, commit `Merch: flying saucer spinner keychain`.

### Task 6: Build, previews, README

**Files:** `merch/keychains/build.py`, `merch/keychains/render/render.mjs` (+ `render/index.html`), `merch/keychains/README.md`, `merch/keychains/out/**`.

**Interfaces:** `python build.py [--clearance 0.35] [--only NAME]` builds all four models, runs the checks from `tests/car_checks.py` (prints a pass/fail table; exits non-zero on any failure), writes `out/<name>/`; `node render/render.mjs` writes `out/<name>/<name>.png` (3/4 view, 1600×1200, parts in their colours, moving parts drawn as printed) and `out/<name>/<name>-printbed.png` (as on the bed).

- [ ] Run `python -m pytest -q` (all pass) and `python build.py` (all PASS). Render; look at every PNG. README: what each is, print the coupon first and how to read it (pick the smallest gap whose wheels turn freely after a flick, then `python build.py --clearance X`), U1 settings (Snapmaker Orca, 0.4 nozzle, PLA, 0.16 mm layers, 3 walls, 15 % gyroid, no supports, brim off, first-layer flow 95 %, load the 3MF as one object with parts, map parts to toolheads), how to free the parts (flick the wheels/ring; light bar flip a few times). Commit `Merch: keychain build script, previews and print guide` and push.
