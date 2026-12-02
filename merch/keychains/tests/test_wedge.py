import math

import pytest
from manifold3d import CrossSection, JoinType, Manifold

from car_checks import assert_model
from kc.checks import captured, min_gap, sweep_hits, thin_area
from kc.params import CLEARANCE
from kc.solid import rotate_about
from models import wedge


@pytest.fixture(scope="module")
def model():
    return wedge.build()


@pytest.fixture(scope="module")
def parts(model):
    bar = model.part("wedge-lightbar").solid
    return bar, model.fixed(), model.sweep["ignore"]


def test_car_checks(model):
    assert_model(model, CLEARANCE)


def test_parts(model):
    names = {p.name: p for p in model.parts}
    assert set(names) == {"wedge-body", "wedge-accent", "wedge-axle-front", "wedge-axle-rear", "wedge-lightbar"}
    assert names["wedge-body"].colour == "#2fb3c0" and names["wedge-accent"].colour == "#ff4f9a"
    bar = names["wedge-lightbar"]
    assert bar.moving and bar.colour == "#f2c230" and bar.axis == wedge.HINGE
    assert model.sweep["part"] == "wedge-lightbar" and model.sweep["axis"] == wedge.HINGE
    assert model.sweep["angles"] == list(range(0, 71, 5))


def test_lightbar_full_width(parts):
    bar, _, _ = parts
    bb = bar.bounding_box()
    assert abs(bb[2]) < 1e-6 and abs(bb[5] - wedge.W) < 1e-6


def test_lightbar_flush_when_closed(parts):
    """Closed, the bar's top is the bonnet line: nothing above it, and it reaches it."""
    bar, _, _ = parts
    above = wedge.extrude(wedge.below_line(wedge.DEPTH + 40) - wedge.below_line(wedge.DEPTH + 0.01), 0, wedge.W)
    assert (bar ^ above).volume() < 1e-6
    just_below = wedge.extrude(wedge.below_line(wedge.DEPTH) - wedge.below_line(wedge.DEPTH - 0.05), 0, wedge.W)
    assert (bar ^ just_below).volume() > 0.05 * 3.5 * wedge.W


def test_lightbar_sweeps_finely(parts):
    bar, fixed, ignore = parts
    assert sweep_hits(bar, fixed, wedge.HINGE, list(range(0, 71)), ignore) == []


def test_lightbar_captured(parts):
    bar, fixed, _ = parts
    assert captured(bar, fixed, 2 * CLEARANCE, "z")


def test_finger_engages(parts):
    bar, fixed, ignore = parts
    finger = fixed ^ ignore
    at35 = rotate_about(bar, *wedge.HINGE, 35)
    assert (at35 ^ finger).volume() > 0.5
    for a in (0, 70):
        r = rotate_about(bar, *wedge.HINGE, a)
        assert (r ^ fixed).volume() < 1e-6
        assert min_gap(r, fixed) >= 0.95 * CLEARANCE


def test_stops(parts):
    """Just past either end (the clearance's worth of play) the bar runs into rigid body."""
    bar, fixed, ignore = parts
    rigid = fixed - ignore
    for a in (-4, 77):
        assert (rotate_about(bar, *wedge.HINGE, a) ^ rigid).volume() > 0.01


def test_click_profile():
    """Centred, the drum clears the nub by the clearance at either end, and presses it click +
    clearance at mid travel (the clearance is taken up shoving the drum back: see test_click_bites)."""
    c = CLEARANCE
    assert wedge.click_profile(0, 0.3, c) == pytest.approx(-c)
    assert wedge.click_profile(70, 0.3, c) == pytest.approx(-c)
    assert wedge.click_profile(35, 0.3, c) == pytest.approx(0.3 + c)


def test_finger_dimensions():
    assert 0.9 <= wedge.BEAM_T <= 1.2
    assert wedge.ROOT_T >= 1.2
    free = math.radians(wedge._free_end() - wedge.ROOT_AT) * (wedge.BORE + wedge.BEAM_T / 2)
    assert free >= 6.0
    assert wedge.R_D >= 2.5


def test_socket_wraps(model):
    """The body wraps the drum at least 220 degrees (sampled off the ridge, at z = 5). This counts
    the click finger, which is part of the body; that the rigid body alone holds the drum in the
    plane is test_retained_in_plane's job."""
    sl = model.fixed().slice(5.0)
    hx, hy = wedge.HINGE
    r = wedge.R_D + CLEARANCE + 0.15
    n, hit = 360, 0
    for i in range(n):
        a = 2 * math.pi * i / n
        sq = CrossSection.square((0.02, 0.02)).translate((hx + r * math.cos(a) - 0.01, hy + r * math.sin(a) - 0.01))
        hit += (sl ^ sq).area() > 2e-4
    assert hit >= 220


def _near_hinge(m):
    hx, hy = wedge.HINGE
    return m ^ Manifold.cube((20, 20, 30)).translate((hx - 10, hy - 10, -5))


def _hits(m, target, d, deg):
    a = math.radians(deg)
    return (m.translate((d * math.cos(a), d * math.sin(a), 0)) ^ target).volume() > 1e-3


def test_retained_in_plane(parts):
    """At every angle of the travel (and the stops' play), pulled straight in any of 72 directions,
    the bar meets rigid body (the click finger doesn't count) within twice the clearance."""
    bar, fixed, ignore = parts
    rigid = _near_hinge(fixed - ignore)
    d = 2 * CLEARANCE + 0.02
    loose = [(th, 5 * k) for th in range(0, 76, 5) for k in range(72)
             if not _hits(rotate_about(bar, *wedge.HINGE, th), rigid, d, 5 * k)]
    assert loose == []


def test_click_bites(parts):
    """At mid travel the nub shoves the drum back toward NUB_AT + 180 into rigid body, within the
    clearance (+0.05), and there the drum still presses the finger at least 0.2 mm deep, so the
    finger has to flex: the click isn't lost in play."""
    bar, fixed, ignore = parts
    rigid = _near_hinge(fixed - ignore)
    finger = _near_hinge(fixed ^ ignore)
    push = wedge.NUB_AT + 180
    for th in (25, 35, 45):
        b = rotate_about(bar, *wedge.HINGE, th)
        assert _hits(b, rigid, CLEARANCE + 0.05, push)
        assert _hits(b, finger, CLEARANCE + 0.05 + 0.2, push)


def _beam_thickness(sl, deg, r0=2.0, r1=7.0, n=500):
    """Length of the first run of material along a ray from the hinge, past the bore."""
    hx, hy = wedge.HINGE
    a = math.radians(deg)
    run, best = 0.0, 0.0
    for i in range(n):
        r = r0 + (r1 - r0) * i / n
        x, y = hx + r * math.cos(a), hy + r * math.sin(a)
        sq = CrossSection.square((0.004, 0.004)).translate((x - 0.002, y - 0.002))
        if (sl ^ sq).area() > 8e-6:
            run += (r1 - r0) / n
            best = max(best, run)
        elif run:
            break
    return best


def test_beam_thickness(model):
    """The click beam keeps its thickness at mid-width (no groove through it), and the first and
    last layers keep at least 0.4 mm of it after the gap flares on both sides."""
    body = model.part("wedge-body").solid
    for z, least in ((0.08, 0.4), (5.0, 0.9 * wedge.BEAM_T), (10.0, 0.9 * wedge.BEAM_T), (19.92, 0.4)):
        sl = body.slice(z)
        for deg in (-110, -100, -80, -60):
            assert _beam_thickness(sl, deg) >= least, (z, deg)


def test_no_thin_walls_in_slices(model):
    """Opened by 0.4 mm, real slices of the fixed parts (body and inlays together, the finger
    left out) lose little: no wall under 0.8 mm bigger than a crumb. (The floor's feathered
    edges under the wheels, where kc's 45 degree wheel cones meet it, are left out.)"""
    fixed = model.fixed()
    finger = wedge.finger_cs().offset(0.05)

    def under_wheel(b):
        cx = (b[0] + b[2]) / 2
        return b[3] < 3.3 and any(abs(cx - x) < 8.0 for x, _ in (wedge.FRONT, wedge.REAR))

    for z in (0.08, 3.0, 10.0, 17.0, 19.92):
        sl = fixed.slice(z) - finger
        opened = sl.offset(-0.4, JoinType.Round).offset(0.4, JoinType.Round)
        lost = [p for p in (sl - opened).decompose() if not under_wheel(p.bounds())]
        assert max(p.area() for p in lost) < 0.4, z
        assert sum(p.area() for p in lost) < 1.5, z


def test_finger_free(model):
    """Nothing bridges the slot behind the beam or the gap at its free end, at any height."""
    body = model.part("wedge-body").solid
    hx, hy = wedge.HINGE
    a_free, gap = wedge._free_end(), wedge._end_gap_deg()
    slot = wedge._sector(lambda t: wedge._beam_r_out(t) + 0.05, lambda t: wedge._beam_r_out(t) + wedge.SLOT - 0.05,
                         wedge.ROOT_AT + 1.0, a_free)
    end = wedge._sector(wedge._const(wedge.BORE + 0.05), wedge._const(wedge.BORE + wedge.BEAM_T + 0.1),
                        a_free + 0.5, a_free + gap - 0.5)
    assert (body ^ wedge.extrude(slot + end, 0, wedge.W)).volume() < 1e-6


def test_dimensions(model):
    bb = model.parts[0].solid.bounding_box()
    assert 50 <= bb[3] - bb[0] <= 56
    assert wedge.FRONT[1] >= 6.0 and wedge.REAR[1] <= 6.5
    assert 12 <= wedge.SLOPE <= 15


def test_other_clearances():
    for c in (0.25, 0.45):
        assert_model(wedge.build(c), c)
