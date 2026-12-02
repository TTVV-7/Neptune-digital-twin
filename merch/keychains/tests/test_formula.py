import numpy as np
import pytest
from manifold3d import CrossSection, JoinType, Manifold, OpType

from car_checks import assert_model
from kc.checks import overhang_area
from kc.params import BED_CHAMFER, CLEARANCE, MIN_WALL, SEGMENTS, TYRE
from models.formula import AXLE_Y, FRONT_X, REAR_X, SHAFT_R, W, WHEEL_R, build


@pytest.fixture(scope="module")
def model():
    return build()


def test_car_checks(model):
    assert_model(model, CLEARANCE)


def test_parts(model):
    assert model.name == "formula"
    assert {p.name: p.colour for p in model.parts} == {
        "formula-body": "#e8562a", "formula-accent": "#ffffff",
        "formula-axle-front": TYRE, "formula-axle-rear": TYRE}
    assert {p.name for p in model.moving()} == {"formula-axle-front", "formula-axle-rear"}
    assert model.part("formula-axle-rear").axis == (REAR_X, AXLE_Y)
    assert model.part("formula-axle-front").axis == (FRONT_X, AXLE_Y)
    assert model.width == W == 20


def test_dimensions(model):
    bb = Manifold.batch_boolean([p.solid for p in model.parts], OpType.Add).bounding_box()
    assert 45 <= bb[3] - bb[0] <= 60
    assert abs(bb[5] - bb[2] - 20) < 1e-6
    assert WHEEL_R == 7


def test_fixed_one_piece(model):
    assert len(model.fixed().decompose()) == 1


def test_each_part_overhang_free(model):
    # The inlays have 45 degree roofs, so even part by part nothing prints over air.
    for p in model.parts:
        assert overhang_area(p.solid) < 0.1, p.name


def test_accent_inlaid_in_both_faces(model):
    acc = model.part("formula-accent").solid
    body = model.part("formula-body").solid
    for z in (0.1, 0.35, W - 0.35, W - 0.1):
        assert acc.slice(z).area() > 20
    assert acc.slice(W / 2).area() == 0
    assert (acc ^ body).volume() < 1e-3
    # The accent fills its pockets: no hollow left between it and the body at the faces.
    whole = model.fixed()
    for z in (0.2, W - 0.2):
        assert abs(whole.slice(z).area() - body.slice(z).area() - acc.slice(z).area()) < 0.5


def test_open_wheels(model):
    body = model.part("formula-body").solid
    mid = body.slice(W / 2)
    for x in (REAR_X, FRONT_X):
        # The body up to the wheel tops (the rear wing flies higher, clear of the wheel).
        strip = mid ^ CrossSection.square((1.0, 2 * WHEEL_R + 1)).translate((x - 0.5, -0.5))
        top = strip.bounds()[3]
        assert top <= 2 * WHEEL_R - 2.0, f"body line at x={x} is {top}, wheel top {2 * WHEEL_R}"


def test_body_bridges_each_shaft(model):
    body = model.part("formula-body").solid
    for x in (REAR_X, FRONT_X):
        r0 = SHAFT_R + CLEARANCE + 0.05
        ring = Manifold.cylinder(2.0, r0 + 1.5, r0 + 1.5, 64).translate((x, AXLE_Y, W / 2 - 1)) - \
            Manifold.cylinder(2.0, r0, r0, 64).translate((x, AXLE_Y, W / 2 - 1))
        assert (ring - body).volume() / ring.volume() < 0.01


def test_keyring_in_rear_wing(model):
    x, y, d = model.keyring
    # The bore runs the full 20 mm width: a 25 mm split ring (R 12.5, 1.5 mm wire) has a sagitta
    # of about 4.3 mm over 20 mm, so the hole needs d >= ~6 (the spec's 4.5 is too small here).
    R, wire = 12.5, 1.5
    sagitta = R - (R * R - (W / 2) ** 2) ** 0.5
    assert d >= 7.0 and d - wire >= sagitta + 0.5
    assert x < REAR_X and y > 2 * WHEEL_R


def _slices(solid, step=0.04):
    for z in np.arange(step / 2, W, step):
        yield z, solid.slice(z)


def test_no_floating_islands(model):
    """Every piece of every layer rests on the layer below (a 45 degree funnel shrinking past a
    convex corner of the outline would start an island in mid-air)."""
    solids = [("fixed", model.fixed()), ("body", model.part("formula-body").solid)] + \
        [(p.name, p.solid) for p in model.moving()]
    for name, solid in solids:
        prev = None
        for z, sl in _slices(solid):
            if prev is not None:
                for c in sl.decompose():
                    assert (c ^ prev).area() > 1e-6, f"{name}: island starts at z={z:.2f} {c.bounds()}"
            prev = sl


def test_thin_walls_only_at_funnel_tips(model):
    """Open each layer of the fixed parts by MIN_WALL / 2: what is lost (walls under 0.8 mm)
    must be only the 45 degree knife tips where a wheel funnel meets the outline."""
    r = MIN_WALL / 2
    zone = CrossSection()
    for x in (REAR_X, FRONT_X):
        zone += CrossSection.circle(WHEEL_R + CLEARANCE + BED_CHAMFER + 1.5, SEGMENTS).translate((x, AXLE_Y))
    fixed = model.fixed()
    for z, sl in _slices(fixed, 0.16):
        lost = sl - sl.offset(-r, JoinType.Round, 2.0, SEGMENTS).offset(r, JoinType.Round, 2.0, SEGMENTS)
        assert (lost - zone).area() < 0.01, f"thin wall away from the wheels at z={z:.2f}"
        assert lost.area() < 8.0, f"z={z:.2f}: {lost.area():.2f} mm2 of thin wall"
