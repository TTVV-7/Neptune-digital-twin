"""Formula racer keychain: World Drive's level-40 open-wheel car, four wheels that roll.

Prints lying on its left side: x along the car (nose at +x), y up in the car's frame (wheel
bottoms at y = 0), z across the car (z = 0 on the bed). The body is the side outline extruded
across the full width, cut by each axle's keepout (45 degree funnels round the wheels, a bridge of
body round each shaft in the middle) and by the key-ring hole through the rear wing endplate.

Every convex corner of the outline sits outside the wheel wells (more than WHEEL_R + clearance +
BED_CHAMFER from an axle): a corner inside one would be a local maximum of distance from the axle,
and the funnel shrinking past it would start a body island in mid-air. The floor under each wheel
is notched up to WELL_Y through the full width so the funnels leave no knife-thin floor crescents.

The accent (racing number 40 standing on a speed stripe) is inlaid into both side faces. The
pockets have 45 degree roofs rather than flat ones, so neither the body (over the bed-side inlay)
nor the accent (sitting in the top-side pocket) has a flat face printed over air or over the other
colour's top surface at less than 45 degrees.
"""
from manifold3d import CrossSection, JoinType, Manifold, OpType

from kc.axle import axle_set
from kc.model import Model, Part
from kc.params import BED_CHAMFER, CLEARANCE, SEGMENTS, TYRE
from kc.solid import _FONT, extrude, poly

NAME = "formula"
BODY = "#e8562a"
ACCENT = "#ffffff"

W = 20.0            # across the car (print height)
WHEEL_R = 7.0
WHEEL_T = 3.0
SHAFT_R = 2.0
AXLE_Y = WHEEL_R    # wheel bottoms at y = 0
REAR_X = 10.0
FRONT_X = 40.0
FLOOR_Y = 1.6       # underside of the body: wheels stick out 1.6 mm below it
KEYRING = (5.2, 20.0, 7.0)   # d 7: a 23-25 mm split ring threads the 20 mm bore
KEYRING_CHAMFER = 0.6       # 45 degree lead-in at both ends of the bore
ENDPLATE_R = KEYRING[2] / 2 + 2.1
WELL_Y = 2.4        # floor trimmed by the wheel well below this (no knife-thin floor crescents)
INLAY = 0.4         # inlay depth at the pocket's edge
ROUND = 0.8         # fillet / round radius on the outline


def _circle(x, y, r):
    return CrossSection.circle(r, SEGMENTS).translate((x, y))


def outline() -> CrossSection:
    """The side outline of the body, before any holes."""
    # Monocoque from the gearbox to the nose: floor, nose cone, cockpit, airbox, engine cover.
    tub = poly([
        (0.0, 3.4), (1.8, FLOOR_Y),            # diffuser kick
        # Floor runs on past the front wheel well (more than BED_R from the front axle) before the
        # nose rises: a corner inside the well would start a floating island in the funnel.
        (47.4, FLOOR_Y),
        (48.8, 5.4), (52.6, 5.4),               # nose underside (front wing slot below it)
        (54.0, 6.3), (53.3, 7.5),               # nose tip
        (42.0, 11.2),                           # nose cone rising to the cockpit
        (35.0, 12.2), (32.0, 12.2),             # cockpit front rim
        (31.0, 11.2), (23.5, 11.2),             # cockpit opening (helmet sits in it)
        (21.2, 17.6), (17.0, 17.6),             # airbox / roll hoop
        (13.0, 11.6),                           # engine cover sloping down
        (0.0, 11.6),
    ])
    helmet = _circle(27.2, 12.4, 2.8)
    # Front wing: a low plate on the floor line under the nose, hung on a pylon at its front.
    wing_f = poly([(46.0, FLOOR_Y), (55.6, FLOOR_Y), (56.2, 2.5), (55.6, 3.4), (46.0, 3.4)])
    pylon = poly([(50.6, 3.0), (52.2, 3.0), (52.2, 5.8), (50.6, 5.8)])
    # Rear wing: a round-topped endplate (key ring through it) and the main plane.
    kx, ky, _ = KEYRING
    endplate = _circle(kx, ky, ENDPLATE_R) + poly([(0.0, 10.0), (kx, 10.0), (kx, ky), (0.0, ky)])
    wing_r = poly([(0.6, 22.6), (14.4, 23.4), (15.2, 24.2), (14.6, 25.1), (0.6, 25.0)])
    out = CrossSection.batch_boolean([tub, helmet, wing_f, pylon, endplate, wing_r], OpType.Add)
    # Fillet the inside corners, round the outside ones: no sharp points on a keychain.
    out = out.offset(ROUND, JoinType.Round, 2.0, SEGMENTS).offset(-ROUND, JoinType.Round, 2.0, SEGMENTS)
    out = out.offset(-ROUND, JoinType.Round, 2.0, SEGMENTS).offset(ROUND, JoinType.Round, 2.0, SEGMENTS)
    return out


def wheel_wells(clearance=CLEARANCE) -> CrossSection:
    """The floor under each wheel, out to the wheel well's radius at the side faces, trimmed
    through the full width so the funnels leave no knife-thin floor crescents. The notch has
    straight sides down to the floor line, so its edges are square, not knife-edged."""
    r = WHEEL_R + clearance + BED_CHAMFER + 0.05
    half = (r * r - (AXLE_Y - WELL_Y) ** 2) ** 0.5
    band = CrossSection.square((100.0, WELL_Y + 5)).translate((-20.0, -5.0))
    cut = CrossSection()
    for x in (REAR_X, FRONT_X):
        cut += (_circle(x, AXLE_Y, r) ^ band) + \
            CrossSection.square((2 * half, WELL_Y + 5)).translate((x - half, -5.0))
    return cut


def body_outline(clearance=CLEARANCE) -> CrossSection:
    """The outline with the wheel-well notches cut, their square corners rounded off."""
    out = outline() - wheel_wells(clearance)
    return out.offset(-0.5, JoinType.Round, 2.0, SEGMENTS).offset(0.5, JoinType.Round, 2.0, SEGMENTS)


def keyring_hole() -> Manifold:
    """The bore, with a 45 degree lead-in at both ends (no overhang: the bed end widens down)."""
    kx, ky, kd = KEYRING
    r, c = kd / 2, KEYRING_CHAMFER
    prof = CrossSection([[(0, -1), (r + c + 1, -1), (r, c), (r, W - c), (r + c + 1, W + 1), (0, W + 1)]])
    return Manifold.revolve(prof, SEGMENTS).translate((kx, ky, 0))


def _roofed(pts, depth=INLAY):
    """A convex (x, y) polygon as an inlay solid on the bed face: straight sides up to `depth`,
    then a 45 degree hip roof (each roof face rises 1 for 1 from the polygon's edge)."""
    cs = poly(pts)
    x0, y0, x1, y1 = cs.bounds()
    # Inset until it nearly vanishes; the roof's height equals the inset.
    lo, hi = 0.0, min(x1 - x0, y1 - y0) / 2
    for _ in range(30):
        mid = (lo + hi) / 2
        if cs.offset(-mid, JoinType.Miter).is_empty():
            hi = mid
        else:
            lo = mid
    d = lo * 0.9999
    top = cs.offset(-d, JoinType.Miter)
    p3 = [(x, y, 0.0) for x, y in pts] + [(x, y, depth) for x, y in pts]
    for contour in top.to_polygons():
        p3 += [(x, y, depth + d) for x, y in contour]
    return Manifold.hull_points(p3)


def _number_rects(s, x0, y0, cell, mirror=False):
    """Rectangles (x, y, w, h) for text in the kc pixel font, one per horizontal run of pixels.
    mirror=True reverses it left to right, so it reads correctly seen from the bed side."""
    rects = []
    width = 4 * cell * len(s) - cell
    for i, ch in enumerate(s):
        for row, line in enumerate(_FONT[ch]):
            col = 0
            while col < 3:
                if line[col] == "#":
                    start = col
                    while col < 3 and line[col] == "#":
                        col += 1
                    x = i * 4 * cell + start * cell
                    w = (col - start) * cell
                    if mirror:
                        x = width - x - w
                    rects.append((x0 + x - 0.01 * cell, y0 + (4 - row) * cell - 0.01 * cell,
                                  w + 0.02 * cell, 1.02 * cell))
                else:
                    col += 1
    return rects


STRIPE = [(18.0, 2.8), (30.2, 2.8), (31.2, 4.75), (19.5, 4.75)]
NUMBER_AT = (21.0, 4.65, 1.0)    # left edge, baseline, pixel size (5 mm tall digits)


def _artwork(mirror):
    x0, y0, cell = NUMBER_AT
    pieces = [_roofed(STRIPE)]
    for x, y, w, h in _number_rects("40", x0, y0, cell, mirror):
        pieces.append(_roofed([(x, y), (x + w, y), (x + w, y + h), (x, y + h)]))
    return Manifold.batch_boolean(pieces, OpType.Add)


def accent_solid():
    """Number and stripe inlaid in both side faces (one solid, two pieces)."""
    bed = _artwork(mirror=True)                     # car's left side, seen from below
    top = _artwork(mirror=False).mirror((0, 0, 1)).translate((0, 0, W))
    return bed + top


def build(clearance=CLEARANCE) -> Model:
    out = body_outline(clearance)
    kx, ky, kd = KEYRING
    accent = accent_solid()
    body = extrude(out, 0, W) - keyring_hole() - accent
    axles = []
    holes = CrossSection()
    for tag, x in (("rear", REAR_X), ("front", FRONT_X)):
        moving, keepout = axle_set(x, AXLE_Y, W, WHEEL_R, WHEEL_T, SHAFT_R, clearance)
        body = body - keepout
        axles.append(Part(f"{NAME}-axle-{tag}", moving, TYRE, moving=True, axis=(x, AXLE_Y)))
        holes += _circle(x, AXLE_Y, WHEEL_R + clearance + BED_CHAMFER)
    # The outline as it stands at the side faces (the thinnest section): wheel wells and the
    # key-ring hole cut out.
    silhouette = out - holes - _circle(kx, ky, kd / 2)
    parts = [Part(f"{NAME}-body", body, BODY),
             Part(f"{NAME}-accent", accent, ACCENT)] + axles
    return Model(NAME, parts, W, silhouette=silhouette, keyring=KEYRING)


if __name__ == "__main__":
    import sys
    from pathlib import Path
    sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "tests"))
    from car_checks import check_model
    for n, ok, d in check_model(build(), CLEARANCE):
        print(f"{'PASS' if ok else 'FAIL'}  {n:32s} {d}")
