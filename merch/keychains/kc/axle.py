"""The axle set every car rolls on.

One moving part: left wheel, shaft, right wheel, turning about a vertical axis (the car prints
lying on its left side). Each wheel's inner face is a 45 degree cone rising to the shaft; the body
round it (the keepout cut from it) is the same shape grown by the clearance. So nothing prints over
a gap at less than 45 degrees, and the cones hold the axle in the body both ways along it.
"""
from manifold3d import CrossSection, JoinType

from .params import BED_CHAMFER, CLEARANCE, SEGMENTS
from .solid import offset_profile, revolve
from manifold3d import Manifold


def axle_profile(width, wheel_r, wheel_t, shaft_r):
    cone = wheel_r - shaft_r
    return [
        (0, 0), (wheel_r, 0), (wheel_r, wheel_t),
        (shaft_r, wheel_t + cone),
        (shaft_r, width - wheel_t - cone),
        (wheel_r, width - wheel_t), (wheel_r, width), (0, width),
    ]


def axle_set(x, y, width, wheel_r, wheel_t=3.0, shaft_r=2.0, clearance=CLEARANCE):
    """Returns (moving, keepout): the axle set, and the space to cut from the body for it."""
    if width < 2 * (wheel_t + wheel_r - shaft_r) + 2:
        raise ValueError(f"width {width} too narrow for wheel_r {wheel_r}: the shaft would be under 2 mm long")
    prof = axle_profile(width, wheel_r, wheel_t, shaft_r)
    moving = revolve(prof, x, y)
    grown = offset_profile(prof, clearance)
    # Wider still where the gap meets the bed (and the top face), against elephant's foot: the
    # first layers BED_CHAMFER wider, then back to the clearance at 45 degrees.
    r0, rb, h = wheel_r + clearance, wheel_r + clearance + BED_CHAMFER, 0.25
    flare = CrossSection([[(-rb, -1), (rb, -1), (rb, h), (r0, h + BED_CHAMFER),
                           (-r0, h + BED_CHAMFER), (-rb, h)]])
    top = CrossSection([[(-rb, width + 1), (-rb, width - h), (-r0, width - h - BED_CHAMFER),
                         (r0, width - h - BED_CHAMFER), (rb, width - h), (rb, width + 1)]])
    keepout = Manifold.revolve(grown + flare + top, SEGMENTS).translate((x, y, 0))
    return moving, keepout
