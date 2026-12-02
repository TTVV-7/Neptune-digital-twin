import math

import pytest
from manifold3d import CrossSection, Manifold, OpType

from car_checks import assert_model, check_model
from kc.checks import bed_gap, captured, min_gap, overhang_area, overhang_regions, thin_area
from kc.params import CLEARANCE, MIN_WALL
from kc.solid import rotate_about
from models.saucer import (LIGHT_H, LIGHT_R, LIGHT_RADIUS, LIGHTS, R_HUB, R_OUT, RIDGE_D, RIDGE_TIP,
                           RIDGE_Z, TUNNEL_D, TUNNEL_FLOOR, TUNNEL_PATH_R, build, hull_section,
                           ring_section, ring_top_z, tunnel_bore, tunnel_centre_z, torus_xz)


@pytest.fixture(scope="module")
def model():
    return build()


def test_model_checks(model):
    assert_model(model, CLEARANCE, car=False, length=(40, 50))


def test_parts(model):
    assert model.name == "saucer"
    assert {p.name: p.colour for p in model.parts} == {
        "saucer-hull": "#b7c2cc", "saucer-window": "#7fd6ff", "saucer-ring": "#ff9f1c"}
    assert [p.name for p in model.moving()] == ["saucer-ring"]
    assert model.part("saucer-ring").axis == (0.0, 0.0)
    # The key ring goes through the tunnel, not a vertical hole (checked below).
    assert model.keyring is None


def test_dimensions(model):
    bb = Manifold.batch_boolean([p.solid for p in model.parts], OpType.Add).bounding_box()
    assert 44 <= bb[3] - bb[0] <= 46 and 44 <= bb[4] - bb[1] <= 46
    assert 12 <= bb[5] - bb[2] <= 14
    assert abs(model.width - (bb[5] - bb[2])) < 1e-6


def test_hull_and_window_one_solid(model):
    hull, window = model.part("saucer-hull").solid, model.part("saucer-window").solid
    assert len(model.fixed().decompose()) == 1
    # Touching (bonded), not overlapping.
    assert (hull ^ window).volume() < 0.01
    assert min_gap(hull, window) < 1e-3


def _box(x0, x1, y0, y1, z0, z1):
    return Manifold.cube((x1 - x0, y1 - y0, z1 - z0)).translate((x0, y0, z0))


def _inside(probe, solid):
    return (probe - solid).volume() / probe.volume() < 0.01


def test_keyring_tunnel_bore(model):
    # A 4.5 mm round bar bent along the tunnel's path passes through without touching.
    bar = torus_xz(TUNNEL_PATH_R, CrossSection.circle(TUNNEL_D / 2 - 0.02, 64), tunnel_centre_z())
    assert (bar ^ model.fixed()).volume() < 1e-3
    # ...and it really is a tunnel: the fixed parts have one through-hole.
    assert model.fixed().genus() == 1


def test_keyring_tunnel_walls(model):
    fixed = model.fixed()
    apex = TUNNEL_FLOOR + TUNNEL_D / 2 + TUNNEL_D / 2 * math.sqrt(2) + 0.05
    # >= 2 mm of roof over the bore's point (where the key ring pulls) and 2 mm walls each side.
    assert _inside(_box(-2, 2, -0.3, 0.3, apex, apex + 2.0), fixed)
    for s in (1, -1):
        y0 = s * (TUNNEL_D / 2 * 1.01 + 0.05)
        y1 = y0 + s * 2.0
        assert _inside(_box(-3, 3, min(y0, y1), max(y0, y1), TUNNEL_FLOOR, apex), fixed)
    # And under the floor the hub is solid to the bed.
    assert _inside(_box(-3, 3, -2, 2, 0, TUNNEL_FLOOR - 0.05), fixed)


@pytest.mark.parametrize("inner_d", [25, 32])
def test_split_ring_closes_round_fixed_only(model, inner_d):
    """A split ring through the tunnel encloses fixed material only: it never touches the ring,
    so the keys can't brake the spin. Checked from slack (lying on the floor) to taut (pulled up
    against the roof), with the ring pushed up by all its play."""
    fixed, ring = model.fixed(), model.part("saucer-ring").solid
    wire_r = 0.6
    rw = inner_d / 2 + wire_r
    wire = CrossSection.circle(wire_r, 24)
    free = []
    for i in range(50):
        bottom = TUNNEL_FLOOR + i * 0.1   # z of the wire's centre line at its lowest point
        loop = torus_xz(rw, wire, bottom + rw, 128)
        if (loop ^ fixed).volume() < 1e-4:
            free.append(bottom)
    assert free and free[-1] - free[0] >= 2.0, free
    raised = ring.translate((0, 0, CLEARANCE * math.sqrt(2)))
    for bottom in (free[0], free[-1]):
        loop = torus_xz(rw, wire, bottom + rw, 128)
        assert min_gap(loop, raised, 10.0) >= 1.0
        # The disc the loop spans cuts the fixed parts (the loop is round them) but not the ring.
        disc = Manifold.extrude(CrossSection.circle(rw, 128), 0.02).translate((0, 0, -0.01)) \
            .rotate((90, 0, 0)).translate((0, 0, bottom + rw))
        assert (disc ^ fixed).volume() > 0.01
        assert (disc ^ ring).volume() < 1e-6


def test_tunnel_teardrop_points_up():
    # The bore's point is 45 degrees: the section's top is a V of two 45 degree lines.
    pts = sorted(tunnel_bore().to_polygons()[0], key=lambda p: -p[0])
    (u0, v0), (u1, v1) = pts[0], pts[1]
    assert abs(abs(v1 - v0) - abs(u0 - u1)) < 1e-6


def test_sections_thick_enough():
    # The r-z sections show what the top view can't: the lips round the groove and the ridge.
    for cs in (ring_section(), hull_section()):
        assert thin_area(cs, MIN_WALL / 2) / cs.area() < 0.01


def test_ring_retained_by_overlap():
    # The ring's lips reach >= 1 mm inside the ridge's tip, above and below it.
    tip = R_HUB + RIDGE_D
    sec = ring_section()
    above = sec ^ CrossSection.square((40, 20)).translate((0, RIDGE_Z + 2 * RIDGE_D + RIDGE_TIP))
    below = sec ^ CrossSection.square((40, RIDGE_Z))
    assert tip - above.bounds()[0] >= 1.0
    assert tip - below.bounds()[0] >= 1.0


def test_lights_stand_proud(model):
    ring = model.part("saucer-ring").solid
    # Each light stands >= 1.4 mm above the ring top on its low (inner) side.
    a = math.radians(0.5 * 360 / LIGHTS)
    x, y = LIGHT_RADIUS * math.cos(a), LIGHT_RADIUS * math.sin(a)
    z = ring_top_z(LIGHT_RADIUS - LIGHT_R) + 1.4
    probe = _box(x - 0.3, x + 0.3, y - 0.3, y + 0.3, z, z + 0.05)
    assert _inside(probe, ring)
    assert LIGHT_H >= 1.5


def test_ring_gap_and_bed_gap(model):
    ring = model.part("saucer-ring").solid
    assert min_gap(ring, model.fixed()) >= 0.95 * CLEARANCE
    assert bed_gap(ring, model.fixed(), 0.2) >= CLEARANCE + 0.3


def test_ring_captured_every_way(model):
    ring, fixed = model.part("saucer-ring").solid, model.fixed()
    assert captured(ring, fixed, 2 * CLEARANCE, "xyz")
    d = 2 * CLEARANCE / math.sqrt(2)
    for v in [(d, d, 0), (-d, d, 0)]:
        assert (ring.translate(v) ^ fixed).volume() > 0.01


def test_ring_spins(model):
    ring, fixed = model.part("saucer-ring").solid, model.fixed()
    for a in (7, 11.25, 30):
        assert (rotate_about(ring, 0, 0, a) ^ fixed).volume() < 1e-3


def test_overhangs(model):
    assert overhang_area(model.fixed()) < 2.0, overhang_regions(model.fixed())[:10]
    ring = model.part("saucer-ring").solid
    assert overhang_area(ring) < 2.0, overhang_regions(ring)[:10]


def test_ring_details(model):
    ring = model.part("saucer-ring").solid
    # 16 notches: the outer edge at r = R_OUT slices into 16 arcs between them.
    s = ring.slice(1.0)
    outer = Manifold.extrude(s, 0.1) - Manifold.cylinder(0.1, R_OUT - 0.5, R_OUT - 0.5, 128)
    assert len(outer.decompose()) == 16
    # 16 lights standing above the sloping top.
    top = Manifold.cylinder(20, 19, 19, 128).translate((0, 0, 5.55)) - \
        Manifold.cylinder(20, 16, 16, 128).translate((0, 0, 5.55))
    assert len((ring ^ top).decompose()) == 16


def test_tighter_clearance_still_passes():
    m = build(0.25)
    assert_model(m, 0.25, car=False, length=(40, 50))
