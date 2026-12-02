"""Flying saucer spinner keychain: the Supporter Pass ride, whose rim ring turns round the hull.

Printed flat: x, y on the bed, z up. Three parts:

- hull (fixed): the solid centre hub and the lower dome. Its outer face carries a 45 degree V ridge
  (with a short vertical tip) for the bearing.
- window (fixed): the glass bubble on top of the dome, a separate colour bonded to the hull's
  shoulder; hull + window are one solid.
- ring (moving): the wide rim disc round the hull, 16 grip notches on its outer edge and 16 raised
  lights on its sloping top. Its inner face is the hull's profile grown by the clearance, so the V
  groove wraps the ridge with the same gap everywhere; it holds the ring in z and in x / y.

Key ring: a tunnel runs through the dome from side to side above the ring (along x), curved down
in the middle like the bottom of a split ring, so a 25-32 mm split ring threads through it and
closes round fixed material only. It never touches the ring, so the keys don't brake the spin. (A
vertical hole down the centre would force the loop to wrap round the spinning rim.) The tunnel's
section is a teardrop with its point towards the loop's centre, so its roof is 45 degrees at
worst and needs no supports.

Both hull and ring sit on the bed. Where the gap meets the bed it is BED_CHAMFER wider for the
first 0.25 mm, then closes back at 45 degrees (elephant's foot). Every surface facing down is at
45 degrees or shallower: the ridge's lower flank (hull), the groove's upper flank and the bed
chamfer (ring). The dome only rises inward, so it faces up everywhere.

To spin it: hold the dome from the sides (it stands 6.8 mm above the ring's inner edge) and flick a
notch. The ring hangs 0.5 mm below the hull's base, so it rubs if you press the base or lay it on
a table.
"""
import math

from manifold3d import CrossSection, Manifold, OpType

from kc.model import Model, Part
from kc.params import BED_CHAMFER, CLEARANCE, SEGMENTS
from kc.solid import cylinder, offset_profile, poly, revolve

NAME = "saucer"
HULL = "#b7c2cc"
WINDOW = "#7fd6ff"
RING = "#ff9f1c"

R_OUT = 22.5        # ring outer radius (45 mm across)
R_HUB = 11.0        # hull radius in the bearing zone
RIDGE_Z = 1.5       # ridge's lower flank starts here
RIDGE_D = 1.5       # how far the ridge stands out (45 degree flanks, so also their height)
RIDGE_TIP = 0.8     # vertical flat on the ridge's tip
RING_IN_H = 7.0     # ring top at its inner edge
RING_OUT_H = 3.5    # ring top at its outer edge
SHOULDER = (8.6, 9.0, 8.4)   # hull shoulder: (z, outer r, inner r of the ledge the window sits on)
TOP_Z = 13.8        # top of the window
TOP_R = 4.8         # flat top of the window
# Key-ring tunnel: a torus section in the x-z plane (axis along y), its bore a teardrop.
TUNNEL_D = 4.5      # round part of the bore
TUNNEL_PATH_R = 14.0  # radius of the bore's centre line (between 25 and 32 mm split rings)
TUNNEL_FLOOR = 5.0  # z of the bore's floor at the centre (lowest point)
NOTCHES = 16
NOTCH_R = 1.5       # notch cutter radius
NOTCH_DEPTH = 0.9
LIGHTS = 16
LIGHT_RADIUS = 17.5  # radius the lights stand on
LIGHT_R = 1.2
LIGHT_H = 1.5       # above the ring's top surface on the light's inner (lower) side


def hull_profile():
    """(r, z) profile of the hull: hub with the V ridge, then the dome up to the shoulder."""
    z_shoulder, r_shoulder, r_ledge = SHOULDER
    a, d, t = RIDGE_Z, RIDGE_D, RIDGE_TIP
    return [
        (0.0, 0.0), (R_HUB, 0.0),
        (R_HUB, a), (R_HUB + d, a + d), (R_HUB + d, a + d + t), (R_HUB, a + 2 * d + t),  # V ridge
        (R_HUB, RING_IN_H),
        (r_shoulder, z_shoulder),                 # dome rising inward to the shoulder
        (r_ledge, z_shoulder), (0.0, z_shoulder),
    ]


def window_profile(n=12):
    """(r, z) profile of the bubble: a quarter ellipse from the shoulder ledge to a flat top."""
    z0, _, r0 = SHOULDER
    # Ellipse centred on the axis at z0, semi-axes r0 (across) and b (up), cut at r = TOP_R.
    c = TOP_R / r0
    s = math.sqrt(1 - c * c)
    b = (TOP_Z - z0) / s
    t_end = math.acos(c)
    pts = [(0.0, z0)]
    for i in range(n + 1):
        t = t_end * i / n
        pts.append((r0 * math.cos(t), z0 + b * math.sin(t)))
    pts.append((0.0, TOP_Z))
    return pts


def ring_blank_profile():
    """The ring before the hull's keepout is cut from it (its inner edge is inside the keepout)."""
    return [(R_HUB, 0.0), (R_OUT, 0.0), (R_OUT, RING_OUT_H), (R_HUB, RING_IN_H)]


def ring_top_z(r):
    return RING_IN_H + (r - R_HUB) * (RING_OUT_H - RING_IN_H) / (R_OUT - R_HUB)


def keepout_section(clearance):
    """(r, z) section of the keepout: the hull grown by the clearance, with the gap widened where
    it meets the bed (mirrored across r = 0)."""
    grown = offset_profile(hull_profile(), clearance)
    r0 = R_HUB + clearance
    rb, h = r0 + BED_CHAMFER, 0.25
    flare = CrossSection([[(-rb, -1), (rb, -1), (rb, h), (r0, h + BED_CHAMFER),
                           (-r0, h + BED_CHAMFER), (-rb, h)]])
    return grown + flare


def keepout(clearance):
    return Manifold.revolve(keepout_section(clearance), SEGMENTS)


def ring_section(clearance=CLEARANCE):
    """(r, z) section of the ring (without notches and lights), for wall and retention checks."""
    return poly(ring_blank_profile()) - keepout_section(clearance)


def hull_section():
    return poly(hull_profile())


def tunnel_centre_z():
    """z of the centre of the circle the tunnel follows (it lies in the plane y = 0)."""
    return TUNNEL_FLOOR + TUNNEL_PATH_R + TUNNEL_D / 2


def torus_xz(path_r, section, z_centre, segments=SEGMENTS):
    """A ring in the x-z plane round the line (y axis) through (0, 0, z_centre). section is a
    CrossSection in (u, v): u points towards the ring's centre from its centre line, v along y."""
    # u -> path_r - u mirrors the section, so reverse the points to keep it counter-clockwise.
    cs = CrossSection([[(path_r - u, v) for u, v in reversed(pts)]
                       for pts in section.to_polygons()])
    return Manifold.revolve(cs, segments).rotate((90, 0, 0)).translate((0, 0, z_centre))


def tunnel_bore(d=TUNNEL_D, n=48):
    """Teardrop (u, v) section: a circle of diameter d with a 45 degree point towards +u."""
    r = d / 2 / math.cos(math.pi / n)   # polygon's flats no smaller than d
    pts = [(r * math.sqrt(2), 0.0)]
    for i in range(n * 3 // 4 + 1):     # from 45 to 315 degrees round the bottom
        a = math.radians(45 + 270 * i / (n * 3 // 4))
        pts.append((r * math.cos(a), r * math.sin(a)))
    return poly(pts)


def tunnel():
    return torus_xz(TUNNEL_PATH_R, tunnel_bore(), tunnel_centre_z())


def _light():
    h = ring_top_z(LIGHT_RADIUS - LIGHT_R) + LIGHT_H
    ch = 0.5   # 45 degree chamfer on top
    return revolve([(0, 0), (LIGHT_R, 0), (LIGHT_R, h - ch), (LIGHT_R - ch, h), (0, h)], 0, 0, 32)


def build(clearance=CLEARANCE) -> Model:
    bore = tunnel()
    hull = revolve(hull_profile(), 0, 0) - bore
    window = revolve(window_profile(), 0, 0) - bore

    ring = revolve(ring_blank_profile(), 0, 0) - keepout(clearance)
    step = 360 / NOTCHES
    cutters = [cylinder(0, 0, NOTCH_R, -1, RING_IN_H + 1, 32).translate(
        ((R_OUT + NOTCH_R - NOTCH_DEPTH) * math.cos(math.radians(i * step)),
         (R_OUT + NOTCH_R - NOTCH_DEPTH) * math.sin(math.radians(i * step)), 0))
        for i in range(NOTCHES)]
    ring = ring - Manifold.batch_boolean(cutters, OpType.Add)
    light = _light()
    lstep = 360 / LIGHTS
    lights = [light.translate((LIGHT_RADIUS * math.cos(math.radians((i + 0.5) * lstep)),
                               LIGHT_RADIUS * math.sin(math.radians((i + 0.5) * lstep)), 0))
              for i in range(LIGHTS)]
    ring = Manifold.batch_boolean([ring] + lights, OpType.Add)

    parts = [
        Part(f"{NAME}-hull", hull, HULL),
        Part(f"{NAME}-window", window, WINDOW),
        Part(f"{NAME}-ring", ring, RING, moving=True, axis=(0.0, 0.0)),
    ]
    everything = Manifold.batch_boolean([p.solid for p in parts], OpType.Add)
    height = everything.bounding_box()[5]
    # Top view of the whole saucer: a notched disc. The hull's ridge hides the bearing gap from
    # above, so the outline checks the notches and the rim for thin bits; the lips and the ridge
    # are checked on the (r, z) section in the tests.
    silhouette = everything.project()
    # model.keyring describes a vertical hole; this key ring goes through the horizontal tunnel
    # instead (see the module docstring), which the tests check.
    return Model(NAME, parts, height, silhouette=silhouette, keyring=None)
