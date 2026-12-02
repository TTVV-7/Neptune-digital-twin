"""Clearance test coupon: the cars' axle set at five gaps, side by side, each labelled.

Print it first. Roll each wheel on the table (or flick it): the smallest gap that turns freely
is the one to build with (python build.py --clearance 0.30, say).
"""
from manifold3d import CrossSection, Manifold

from kc.axle import axle_set
from kc.model import Model, Part
from kc.params import CLEARANCE, TYRE
from kc.solid import extrude, text

GAPS = [0.25, 0.30, 0.35, 0.40, 0.45]
PITCH = 16.0
DEPTH = 14.0
WIDTH = 17.0
WHEEL_R = 5.0
AXLE_Y = 3.5  # the wheels stick out 1.5 mm below the bar, to roll them on a table


def build(clearance=CLEARANCE):
    """The row's gaps are fixed (GAPS); clearance is accepted for a uniform interface."""
    length = PITCH * len(GAPS)
    body = Manifold.cube((length, DEPTH, WIDTH))
    parts = []
    label = CrossSection()
    for i, gap in enumerate(GAPS):
        x = PITCH * (i + 0.5)
        moving, keepout = axle_set(x, AXLE_Y, WIDTH, WHEEL_R, clearance=gap)
        body = body - keepout
        parts.append(Part(f"coupon-axle-{int(round(gap * 100))}", moving, TYRE, moving=True, axis=(x, AXLE_Y)))
        t = text(f"{int(round(gap * 100))}", 4.0)
        x0, y0, x1, y1 = t.bounds()
        label += t.translate((x - (x1 - x0) / 2, 9.4))
    accent = extrude(label, WIDTH, WIDTH + 0.6)
    silhouette = CrossSection.square((length, DEPTH))
    return Model("coupon", [Part("coupon-body", body, "#d8d8d8"), Part("coupon-labels", accent, "#e8562a")] + parts,
                 WIDTH, silhouette=silhouette)
