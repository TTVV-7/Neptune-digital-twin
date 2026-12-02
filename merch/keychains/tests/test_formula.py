import math

import numpy as np
import pytest
from manifold3d import CrossSection, JoinType, Manifold, OpType

from car_checks import assert_model
from kc.checks import captured, min_gap, overhang_area, sweep_hits
from kc.params import BED_CHAMFER, CLEARANCE, MIN_WALL, SEGMENTS, TYRE
from kc.solid import rotate_about
from models import formula
from models.formula import AXLE_Y, FRONT_X, HINGE, OPEN, REAR_X, SHAFT_R, W, WHEEL_R, build

INLAYS = ("formula-accent", "formula-helmet", "formula-vents")


@pytest.fixture(scope="module")
def model():
    return build()


@pytest.fixture(scope="module")
def parts(model):
    flap = model.part("formula-flap").solid
    return flap, model.fixed(), model.sweep["ignore"]


# ---------------------------------------------------------------- the whole car

@pytest.mark.parametrize("clearance", [0.25, CLEARANCE, 0.45])
def test_car_checks(model, clearance):
    m = model if clearance == CLEARANCE else build(clearance)
    assert_model(m, clearance)


def test_parts(model):
    assert model.name == "formula"
    assert {p.name: p.colour for p in model.parts} == {
        "formula-body": "#e8562a", "formula-accent": "#ffffff", "formula-helmet": "#f2c230",
        "formula-vents": TYRE, "formula-axle-front": TYRE, "formula-axle-rear": TYRE,
        "formula-flap": "#f2c230"}
    assert {p.name for p in model.moving()} == {"formula-axle-front", "formula-axle-rear", "formula-flap"}
    assert model.part("formula-axle-rear").axis == (REAR_X, AXLE_Y)
    assert model.part("formula-axle-front").axis == (FRONT_X, AXLE_Y)
    assert model.part("formula-flap").axis == HINGE
    assert model.width == W == 20
    assert model.sweep["part"] == "formula-flap" and model.sweep["axis"] == HINGE
    assert model.sweep["angles"] == list(range(0, 61, 5))


def test_four_colours(model):
    """Four toolheads: orange body, white accent, black tyres and vents, yellow helmet and flap."""
    assert {p.colour for p in model.parts} == {"#e8562a", "#ffffff", TYRE, "#f2c230"}


def test_dimensions(model):
    bb = Manifold.batch_boolean([p.solid for p in model.parts], OpType.Add).bounding_box()
    assert 45 <= bb[3] - bb[0] <= 60
    assert abs(bb[5] - bb[2] - 20) < 1e-6
    assert WHEEL_R == 7 and (REAR_X, FRONT_X) == (10.0, 40.0)


def test_fixed_one_piece(model):
    assert len(model.fixed().decompose()) == 1


def test_each_part_overhang_free(model):
    # The inlays have 45 degree roofs, so even part by part nothing prints over air.
    for p in model.parts:
        assert overhang_area(p.solid) < 0.1, p.name
    assert overhang_area(model.fixed()) < 0.1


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


def _split_ring(od=25.0, wire=1.5, coils=2, grow=0.0):
    """A split ring as it really is: `coils` turns of round wire side by side."""
    rc = od / 2 - wire / 2
    prof = CrossSection()
    for k in range(coils):
        prof += CrossSection.circle(wire / 2 + grow, 32).translate((rc, -wire / 2 * (coils - 1) + wire * k))
    return Manifold.revolve(prof, 240), rc


def test_keyring_in_airbox(model):
    """Through the airbox above the driver, off the rear wing (the flap needs it), and clear of
    the flap at every angle of its travel."""
    x, y, d = model.keyring
    assert d >= 6.5
    assert REAR_X + WHEEL_R < x < formula.HELMET[0] and y > 2 * WHEEL_R
    hole = Manifold.cylinder(W, d / 2 + 2.0, d / 2 + 2.0, 64).translate((x, y, 0))
    flap = model.part("formula-flap").solid
    for a in range(0, int(OPEN) + 1, 10):
        assert min_gap(rotate_about(flap, *HINGE, a), hole, 3.0) > 0.5


def test_split_ring_threads(model):
    """A real 25 mm split ring (two coils of 1.5 mm wire) goes through the bore without touching
    the body: placed in a plane through the bore's axis, hanging straight up from it, at some
    offset across the bore. Its arc leaves the 20 mm bore steeply, so near the faces the wire's
    footprint is far wider than the wire. The wire is grown 0.08 mm all round for the bore printing
    undersize (vertical holes in PLA come out 0.1 to 0.2 mm small)."""
    x, y, d = model.keyring
    fixed = model.fixed()
    ring, rc = _split_ring(grow=0.08)
    ring = ring.rotate((90, 0, 0)).rotate((0, 0, 90))
    best = min((ring.translate((x, y + rc - d / 2 + 0.05 * i, W / 2)) ^ fixed).volume() for i in range(90))
    assert best < 1e-3, best


# ---------------------------------------------------------------- inlays

def test_inlays_in_both_faces(model):
    body = model.part("formula-body").solid
    whole = model.fixed()
    for name in INLAYS:
        m = model.part(name).solid
        for z in (0.1, 0.35, W - 0.35, W - 0.1):
            assert m.slice(z).area() > 1.0, (name, z)
        assert m.slice(W / 2).area() == 0, name
        assert (m ^ body).volume() < 1e-3, name
        for other in INLAYS:
            if other > name:
                assert (m ^ model.part(other).solid).volume() < 1e-3, (name, other)
    # The inlays fill their pockets: no hollow left between them and the body at the faces.
    for z in (0.2, W - 0.2):
        parts = body.slice(z).area() + sum(model.part(n).solid.slice(z).area() for n in INLAYS)
        assert abs(whole.slice(z).area() - parts) < 0.5


def test_inlay_features_printable():
    """Every inlay stroke is at least 0.65 mm wide; between inlays of different colours, and
    between an inlay and the outline, at least 0.8 mm of body (but for the helmet, which is its
    own outline, and its visor, a window in it)."""
    for kind in ("accent", "helmet", "vents"):
        for cs in formula.inlay_pieces(kind):       # convex pieces: a miter opening loses nothing
            opened = cs.offset(-0.32, JoinType.Miter, 4.0).offset(0.32, JoinType.Miter, 4.0)
            assert (cs - opened).area() < 0.01, (kind, cs.bounds())
    outline = formula.body_outline()
    inset = outline.offset(-0.8, JoinType.Round, 2.0, SEGMENTS)
    for kind in ("accent", "vents"):
        stray = formula.inlay_cs(kind) - formula.visor_cs() - inset
        assert stray.area() < 1e-3, (kind, [p.bounds() for p in stray.decompose()])
    a, v = formula.inlay_cs("accent"), formula.inlay_cs("vents")
    h = formula.inlay_cs("helmet")
    grown = a.offset(0.8 - 1e-3, JoinType.Round, 2.0, SEGMENTS)
    assert (grown ^ v).area() < 1e-3 and (grown ^ h).area() < 1e-3
    louvres = v - formula.visor_cs().offset(0.01)
    assert (louvres.offset(0.8 - 1e-3, JoinType.Round, 2.0, SEGMENTS) ^ h).area() < 1e-3
    # The visor is a window in the helmet, with helmet all round it.
    assert (formula.visor_cs() - h).area() < 1e-6


def test_number_reads_from_both_sides(model):
    """The bed-side 40 is mirrored, so it reads correctly from the car's left."""
    acc = model.part("formula-accent").solid
    x0, y0, cell = formula.NUMBER_AT
    width = 7 * cell
    box = CrossSection.square((width + 0.2, 5 * cell + 0.2)).translate((x0 - 0.1, y0 - 0.1))
    bed = acc.slice(0.1) ^ box
    top = acc.slice(W - 0.1) ^ box
    mirrored = top.mirror((1, 0)).translate((2 * x0 + width, 0))
    assert bed.area() > 5 and abs((bed ^ mirrored).area() - bed.area()) < 0.05


# ---------------------------------------------------------------- printing

def _slices(solid, step=0.04):
    for z in np.arange(step / 2, W, step):
        yield z, solid.slice(z)


def test_no_floating_islands(model):
    """Every piece of every layer (every 0.04 mm) rests on the layer below or on the bed, for the
    fixed parts together and for each moving part (a 45 degree funnel shrinking past a convex
    corner of the outline, say, would start an island in mid-air): it overlaps the layer below by
    a real area, not a speck, and hardly any of it lies further out than 45 degrees from that layer
    (the 0.15 mm2 allowed is where the cones round each shaft close, a bridge a few tenths across)."""
    step = 0.04
    solids = [("fixed", model.fixed())] + [(p.name, p.solid) for p in model.moving()]
    for name, solid in solids:
        prev = None
        for z, sl in _slices(solid, step):
            if prev is not None:
                grown = prev.offset(step + 0.01, JoinType.Round, 2.0, 32)
                for c in sl.decompose():
                    where = f"{name}: z={z:.2f} {[round(v, 2) for v in c.bounds()]}"
                    assert (c ^ prev).area() > min(0.01, 0.5 * c.area()), "island starts at " + where
                    assert (c - grown).area() < 0.15, "unsupported at " + where
            prev = sl


def test_no_thin_walls_in_slices(model):
    """Open each layer of the fixed parts by MIN_WALL / 2 (the click finger left out): what is lost
    (walls under 0.8 mm) must be only the 45 degree knife tips where a wheel funnel meets the
    outline, and crumbs (as for the wedge: where the gaps round the flap's drum and neck widen at
    the bed and the top face, the lips between them are thinner for those first 0.65 mm)."""
    r = MIN_WALL / 2
    zone = CrossSection()
    for x in (REAR_X, FRONT_X):
        zone += CrossSection.circle(WHEEL_R + CLEARANCE + BED_CHAMFER + 1.5, SEGMENTS).translate((x, AXLE_Y))
    finger = formula.finger_cs().offset(0.05)
    fixed = model.fixed()
    for z, sl in _slices(fixed, 0.16):
        sl = sl - finger
        lost = sl - sl.offset(-r, JoinType.Round, 2.0, SEGMENTS).offset(r, JoinType.Round, 2.0, SEGMENTS)
        away = [p for p in (lost - zone).decompose()]
        detail = f"thin wall away from the wheels at z={z:.2f}: {[p.bounds() for p in away if p.area() > 0.01]}"
        assert max([p.area() for p in away] + [0]) < 0.4 and sum(p.area() for p in away) < 1.5, detail
        assert lost.area() < 8.0, f"z={z:.2f}: {lost.area():.2f} mm2 of thin wall"


# ---------------------------------------------------------------- the flap

def test_flap_full_width(parts):
    flap, _, _ = parts
    bb = flap.bounding_box()
    assert abs(bb[2]) < 1e-6 and abs(bb[5] - W) < 1e-6


def test_flap_is_the_wings_upper_element(parts):
    """Closed, the blade's top is the wing's top line (nothing of it above, and it reaches it),
    and its leading edge runs out ahead of the drum as the upper element."""
    flap, fixed, _ = parts
    D = formula.DEPTH
    above = formula.extrude(formula.below_line(D + 40) - formula.below_line(D + 0.01), 0, W)
    assert (flap ^ above).volume() < 1e-6
    just_below = formula.extrude(formula.below_line(D) - formula.below_line(D - 0.05), 0, W)
    assert (flap ^ just_below).volume() > 0.05 * 4.0 * W
    assert flap.bounding_box()[3] - HINGE[0] >= 7.5
    # The main plane lies under the blade.
    x_mid = HINGE[0] + 6.0
    under = fixed.slice(W / 2) ^ CrossSection.square((0.5, 10.0)).translate((x_mid - 0.25, HINGE[1] - 6.0))
    assert under.area() > 0.5


def test_flap_sweeps_finely(parts):
    flap, fixed, ignore = parts
    assert sweep_hits(flap, fixed, HINGE, list(range(0, int(OPEN) + 1)), ignore) == []


def test_flap_captured(parts):
    flap, fixed, _ = parts
    assert captured(flap, fixed, 2 * CLEARANCE, "z")


def test_finger_engages(parts):
    """At mid travel the drum is deep in the finger; closed (as printed) it clears everything by
    the clearance; at OPEN it clears the rigid body by the clearance and touches nothing (the open
    pocket's flank is just short of OPEN)."""
    flap, fixed, ignore = parts
    finger = fixed ^ ignore
    mid = rotate_about(flap, *HINGE, OPEN / 2)
    assert (mid ^ finger).volume() > 0.5
    closed = flap
    assert (closed ^ fixed).volume() < 1e-6 and min_gap(closed, fixed) >= 0.95 * CLEARANCE
    opened = rotate_about(flap, *HINGE, OPEN)
    assert (opened ^ fixed).volume() < 1e-6 and min_gap(opened, fixed - ignore) >= 0.95 * CLEARANCE


def test_stops(parts):
    """Just past either end (the clearance's worth of play) the flap runs into rigid body: the
    blade onto the main plane, the neck onto the endplate fin."""
    flap, fixed, ignore = parts
    rigid = fixed - ignore
    for a in (-4, OPEN + 7):
        assert (rotate_about(flap, *HINGE, a) ^ rigid).volume() > 0.01, a


def test_click_profile():
    c = CLEARANCE
    assert formula.click_profile(0, 0.3, c) == pytest.approx(-c)
    assert formula.click_profile(OPEN + formula.open_shift(c), 0.3, c) == pytest.approx(-c)
    assert formula.click_profile(OPEN / 2, 0.3, c) == pytest.approx(0.3 + c)
    assert formula.click_profile(OPEN, 0.3, c) > formula.click_profile(OPEN + 2, 0.3, c)


def _touches(f, target):
    return (f ^ target).volume() > 1e-3


@pytest.mark.parametrize("clearance", [0.25, CLEARANCE, 0.45])
def test_detents_hold(clearance):
    """The flap doesn't rattle about loose at either end. Closed: from the closed stop it meets the
    finger within 3.5 + 18 x clearance degrees (the nub meets the drum at radius ~2.7, so with the
    print clearance round it the least possible is ~21 x clearance; the old pocket gave ~14 at
    0.35). Open: it meets the pocket's flank within 1.5 degrees short of OPEN and the open stop
    within 1.5 + 13 x clearance past it (the neck's face meets the fin at radius ~4.5), so it rests
    in a band ~6 degrees wide at 0.35 (it was ~17)."""
    m = build(clearance)
    flap, fixed, ignore = m.part("formula-flap").solid, m.fixed(), m.sweep["ignore"]
    rigid, finger = _near_hinge(fixed - ignore), _near_hinge(fixed ^ ignore)
    at = lambda a: rotate_about(flap, *HINGE, a)
    assert _touches(at(-4), rigid)
    assert _touches(at(3.5 + 18 * clearance), finger)
    assert _touches(at(OPEN - 1.5), finger) and not _touches(at(OPEN), finger)
    assert _touches(at(OPEN + 1.5 + 13 * clearance), rigid)


def test_finger_dimensions():
    assert 0.9 <= formula.BEAM_T <= 1.2
    assert formula.ROOT_T >= 1.2
    free = math.radians(formula._free_end() - formula.ROOT_AT) * (formula.BORE + formula.BEAM_T / 2)
    assert free >= 6.0
    assert formula.R_D >= 2.5
    assert 55 <= OPEN <= 65


def test_socket_wraps(model):
    """The body wraps the drum at least 220 degrees (sampled off the ridge, at z = 5)."""
    sl = model.fixed().slice(5.0)
    hx, hy = HINGE
    r = formula.R_D + CLEARANCE + 0.15
    n, hit = 360, 0
    for i in range(n):
        a = 2 * math.pi * i / n
        sq = CrossSection.square((0.02, 0.02)).translate((hx + r * math.cos(a) - 0.01, hy + r * math.sin(a) - 0.01))
        hit += (sl ^ sq).area() > 2e-4
    assert hit >= 220


def _near_hinge(m):
    hx, hy = HINGE
    return m ^ Manifold.cube((20, 20, 30)).translate((hx - 10, hy - 10, -5))


def _hits(m, target, d, deg):
    a = math.radians(deg)
    return (m.translate((d * math.cos(a), d * math.sin(a), 0)) ^ target).volume() > 1e-3


def test_retained_in_plane(parts):
    """At every angle of the travel (and the stops' play), pulled straight in any of 72 directions,
    the flap meets rigid body (the click finger doesn't count) within twice the clearance."""
    flap, fixed, ignore = parts
    rigid = _near_hinge(fixed - ignore)
    d = 2 * CLEARANCE + 0.02
    loose = [(th, 5 * k) for th in range(0, int(OPEN) + 6, 5) for k in range(72)
             if not _hits(rotate_about(flap, *HINGE, th), rigid, d, 5 * k)]
    assert loose == []


def test_click_bites(parts):
    """At mid travel the nub shoves the drum back toward NUB_AT + 180 into rigid body, within the
    clearance (+0.05), and there the drum still presses the finger at least 0.2 mm deep, so the
    finger has to flex: the click isn't lost in play."""
    flap, fixed, ignore = parts
    rigid = _near_hinge(fixed - ignore)
    finger = _near_hinge(fixed ^ ignore)
    push = formula.NUB_AT + 180
    for th in (20, OPEN / 2, 40):
        f = rotate_about(flap, *HINGE, th)
        assert _hits(f, rigid, CLEARANCE + 0.05, push)
        assert _hits(f, finger, CLEARANCE + 0.05 + 0.2, push)


def _beam_thickness(sl, deg, r0=2.0, r1=7.0, n=500):
    """Length of the first run of material along a ray from the hinge, past the bore."""
    hx, hy = HINGE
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
    body = model.part("formula-body").solid
    for z, least in ((0.08, 0.4), (5.0, 0.9 * formula.BEAM_T), (10.0, 0.9 * formula.BEAM_T), (19.92, 0.4)):
        sl = body.slice(z)
        for deg in (-110, -100, -80, -60):
            assert _beam_thickness(sl, deg) >= least, (z, deg)


def test_finger_free(model):
    """Nothing bridges the slot behind the beam or the gap at its free end, at any height."""
    body = model.part("formula-body").solid
    a_free, gap = formula._free_end(), formula._end_gap_deg()
    slot = formula._sector(lambda t: formula._beam_r_out(t) + 0.05,
                           lambda t: formula._beam_r_out(t) + formula.SLOT - 0.05, formula.ROOT_AT + 1.0, a_free)
    end = formula._sector(formula._const(formula.BORE + 0.05), formula._const(formula.BORE + formula.BEAM_T + 0.1),
                          a_free + 0.5, a_free + gap - 0.5)
    assert (body ^ formula.extrude(slot + end, 0, W)).volume() < 1e-6


def test_flap_retained_at_other_clearances():
    for c in (0.25, 0.45):
        m = build(c)
        flap, fixed, ignore = m.part("formula-flap").solid, m.fixed(), m.sweep["ignore"]
        rigid = _near_hinge(fixed - ignore)
        d = 2 * c + 0.02
        loose = [(th, 10 * k) for th in range(0, int(OPEN) + 6, 10) for k in range(36)
                 if not _hits(rotate_about(flap, *HINGE, th), rigid, d, 10 * k)]
        assert loose == [], c
        finger = _near_hinge(fixed ^ ignore)
        mid = rotate_about(flap, *HINGE, OPEN / 2)
        assert _hits(mid, rigid, c + 0.05, formula.NUB_AT + 180)
        assert _hits(mid, finger, c + 0.05 + 0.2, formula.NUB_AT + 180)
