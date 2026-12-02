from car_checks import check_model
from kc.checks import min_gap
from models.coupon import GAPS, build


def test_coupon_five_axles():
    assert len(build().moving()) == 5


def test_coupon_gaps():
    m = build()
    fixed = m.fixed()
    for gap, p in zip(GAPS, m.moving()):
        assert min_gap(p.solid, fixed) >= 0.95 * gap, p.name


def test_coupon_checks():
    # The 0.25 gap is meant to be tight: check everything else at that gap.
    # Capture is checked at each axle's own gap in test_coupon_captured.
    res = check_model(build(), 0.25, length=(60, 120))
    bad = [r for r in res if not r[1] and not r[0].startswith("captured")]
    assert not bad, bad


def test_coupon_fits():
    x0, y0, z0, x1, y1, z1 = build().fixed().bounding_box()
    assert x1 - x0 <= 120 and y1 - y0 <= 30


def test_coupon_captured():
    from kc.checks import captured
    m = build()
    fixed = m.fixed()
    for gap, p in zip(GAPS, m.moving()):
        assert captured(p.solid, fixed, 2 * gap), p.name
