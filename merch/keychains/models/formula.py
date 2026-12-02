"""Formula racer keychain (v2): World Drive's level-40 open-wheel car. Four wheels roll, and the
rear wing's upper element is a drag-reduction flap that flips open 60 degrees and clicks at both
ends.

Prints lying on its left side: x along the car (nose at +x), y up in the car's frame (wheel
bottoms at y = 0), z across the car (z = 0 on the bed, z = W at the top face). The body is the
side outline extruded across the full width, cut by each axle's keepout (45 degree funnels round
the wheels, a bridge of body round each shaft in the middle), the flap's socket and the key-ring
hole through the airbox.

Outline rules
-------------
Every convex corner of the outline sits outside the wheel wells (more than WHEEL_R + clearance +
BED_CHAMFER from an axle, plus the rounding): a corner inside one would be a local maximum of
distance from the axle, and the funnel shrinking past it would start a body island in mid-air.

The flap
--------
The same mechanism as the retro wedge's light bar (models/wedge.py tells the whole story), turned
to suit a wing: the flap turns about the vertical line HINGE at the back of the wing. Its drum
(radius R_D) sits wholly under the wing's top line in a socket in the wing's endplate boss; a narrow
neck joins it to the blade, which lies in the top line, forward of the drum, as the wing's upper
element. Only the neck's and blade's swept path (a fan opening upwards) is cut from the body, so the
socket's mouth is the neck's width plus 60 degrees, well under the drum's diameter: the rigid body
holds the drum within about twice the clearance in every direction at every angle. A 45 degree V
ridge on the back of the drum runs in a groove at mid-width to hold the flap along z; it never
passes over the click beam, so the beam needs no groove.

Stops: closed, the blade's underside comes down on the main plane; open, the neck's top face meets
the radial face of the endplate fin at the back of the mouth. Each is a clearance's worth past the
end; nothing touches between.

Click: the front-bottom of the socket wall is a flexible finger (a curved beam, a slot behind it to
flex into and skin beyond), with a nub that pushes the drum straight back into the rigid back of
the socket. The drum has two detent pockets, at closed and open; between them the round drum
presses the nub `click` + clearance, so the flap snaps to either end.

Artwork
-------
Inlays 0.4 mm deep in both side faces, each a separate fixed part bonded into pockets in the body:
the racing number 40 and stripes (white), the driver's helmet (yellow), the sidepod louvres, the
endplate gills, the helmet's visor and the rain light (black, with the tyres). Each inlay is a
union of convex pieces with 45 degree hip roofs, so neither the inlay nor the body over it prints a
face shallower than 45 degrees over air or over the other colour. The visor is a window cut square
through the helmet. Inlay edges never lie on the outline's (the helmet stops 0.05 mm inside its
own bump) and the pockets are cut before anything else: either way the union would leave slivers.
Four colours in all: orange, white, black, yellow.
"""
import math

from manifold3d import CrossSection, JoinType, Manifold, OpType

from kc.axle import axle_set
from kc.model import Model, Part
from kc.params import BED_CHAMFER, CLEARANCE, SEGMENTS, TYRE
from kc.solid import _FONT, extrude, rotate_about

NAME = "formula"
BODY = "#e8562a"
ACCENT = "#ffffff"
YELLOW = "#f2c230"

W = 20.0            # across the car (print height)
WHEEL_R = 7.0
WHEEL_T = 3.0
SHAFT_R = 2.0
AXLE_Y = WHEEL_R    # wheel bottoms at y = 0
REAR_X = 10.0
FRONT_X = 40.0
FLOOR_Y = 1.6       # underside of the body: wheels stick out 1.6 mm below it
STEP_Y = 2.6        # the floor steps up to this behind the sidepods (and the diffuser starts)
WELL_Y = 2.4        # floor trimmed by the wheel well below this (no knife-thin floor crescents)
INLAY = 0.4         # inlay depth at the pocket's edge
ROUND = 0.6         # fillet / round radius on the outline

# Key ring through the airbox intake above the driver (off the rear wing: the flap needs it). The
# bore runs the full 20 mm width, and a 25 mm split ring's wire leaves it at a steep angle near the
# faces, so its footprint there is ~1.4 mm, not the wire's 0.75 radius: d 7.8 with 0.6 mm lead-ins
# is what lets a real two-coil ring (1.5 mm wire) through (tests/test_formula.py places one against
# the body). 2 mm of wall all round.
KEYRING = (21.4, 17.4, 7.8)
KEYRING_CHAMFER = 0.6
AIRBOX_R = KEYRING[2] / 2 + 2.1

# The sidepod's undercut, as a black inlay wedge under the inlet (a through-slot read as a hole).
UNDERCUT = [(27.8, 3.0), (31.3, 3.0), (31.3, 4.6), (30.4, 4.6)]
HELMET = (30.0, 12.7, 2.4)      # x, y, r
HELMET_CUT = 11.2               # the helmet inlay stops here, just under the cockpit rim

# ---------------------------------------------------------------- the flap's hinge
HINGE = (4.6, 21.0)              # the flap's axis
SLOPE = 14.0                     # the wing's top line falls this many degrees towards the nose
R_D = 2.8                        # drum radius: a full circle, wholly under the top line
DEPTH = 3.5                      # hinge axis to the top line, square to the line
RIDGE = 0.8                      # V ridge height (45 degree faces) at mid-width
OPEN = 60.0                      # flap travel, degrees
LID_R = 8.2                      # hinge to the blade's leading edge
LID_T0, LID_T1 = 1.4, 1.9        # blade thickness at the neck and at the leading edge
MAIN_T = 2.0                     # main plane's thickness under the blade
# The neck joining the blade to the drum lies between these angles about the hinge, in the top
# line's frame (0 = forward along the line, 90 = square up out of it).
NECK_BOT, NECK_TOP = 28.0, 50.0
# Click finger: a curved beam forming the socket wall at the front-bottom, rooted at the bottom
# (ROOT_AT) with its free end and nub at the front (NUB_AT) (angles about the hinge, degrees).
NUB_AT, ROOT_AT = -35.0, -122.0
NUB_W = 1.0
BEAM_T, ROOT_T = 1.2, 1.5        # beam thickness, and at its root
SLOT = 0.45                      # slot behind the beam: room to flex (body to body)
SLOT_FLARE = 0.25                # the slot's widening at the bed and top face (body to body)
END_GAP = 0.4                    # gap at the beam's free end
NUB_Z0 = 3.5                     # the nub runs full depth from here to W - NUB_Z0
CLICK = 0.3                      # how far the finger flexes at mid travel
BOSS_R = 6.1                     # the endplate boss round the socket


# ---------------------------------------------------------------- small 2D helpers

def poly(points):
    """A polygon from points in either winding order."""
    pts = list(points)
    a = sum(x0 * y1 - x1 * y0 for (x0, y0), (x1, y1) in zip(pts, pts[1:] + pts[:1]))
    return CrossSection([pts if a > 0 else pts[::-1]])


def circle(x, y, r, n=SEGMENTS):
    return CrossSection.circle(r, n).translate((x, y))


def box(x0, y0, x1, y1):
    return poly([(x0, y0), (x1, y0), (x1, y1), (x0, y1)])


def rot(cs, deg, c=HINGE):
    return cs.translate((-c[0], -c[1])).rotate(deg).translate(c)


def smooth(cs, r):
    """Round convex and concave corners by r."""
    cs = cs.offset(r, JoinType.Round, 2.0, SEGMENTS).offset(-r, JoinType.Round, 2.0, SEGMENTS)
    return cs.offset(-r, JoinType.Round, 2.0, SEGMENTS).offset(r, JoinType.Round, 2.0, SEGMENTS)


# Frame along the wing's top line: u forward down the line, v square to it (up), origin at the hinge.
_EU = (math.cos(math.radians(-SLOPE)), math.sin(math.radians(-SLOPE)))
_EV = (-_EU[1], _EU[0])


def lg(u, v):
    """Line frame to global (x, y)."""
    return (HINGE[0] + u * _EU[0] + v * _EV[0], HINGE[1] + u * _EU[1] + v * _EV[1])


def below_line(v=DEPTH, big=80.0):
    """Everything below the line parallel to the wing's top line at height v (line frame)."""
    return poly([lg(-big, v), lg(-big, -big), lg(big, -big), lg(big, v)])


def _ray(deg, r):
    return (r * math.cos(math.radians(deg)), r * math.sin(math.radians(deg)))


# ---------------------------------------------------------------- outline

def lid_pieces() -> list:
    """The flap's neck and blade, as convex outlines (closed). The neck runs out from the drum
    between the rays NECK_BOT and NECK_TOP; the blade lies under the top line from there forward,
    thickening to LID_T1, with a round leading edge."""
    D = DEPTH
    r_in = R_D - 0.5
    vb = D - LID_T0
    p_bot_in, p_top_in = _ray(NECK_BOT, r_in), _ray(NECK_TOP, r_in)
    p_bot = (vb / math.tan(math.radians(NECK_BOT)), vb)
    p_top = (D / math.tan(math.radians(NECK_TOP)), D)
    neck = [p_bot_in, p_bot, p_top, p_top_in]
    rr = LID_T1 / 2
    cu, cv = LID_R - rr, D - rr
    n = 16
    nose = [(cu + rr * math.cos(math.radians(-90 + 180 * i / n)), cv + rr * math.sin(math.radians(-90 + 180 * i / n)))
            for i in range(n + 1)]
    blade = [p_bot] + nose + [p_top]
    return [poly([lg(u, v) for u, v in pts]) for pts in (neck, blade)]


def lid_cs() -> CrossSection:
    a, b = lid_pieces()
    return a + b


def drum_cs() -> CrossSection:
    return circle(*HINGE, R_D) ^ below_line()


def _hray(deg, r):
    """Point at global angle deg and radius r from the hinge."""
    hx, hy = HINGE
    return (hx + r * math.cos(math.radians(deg)), hy + r * math.sin(math.radians(deg)))


# The fin's front face: a little into the open neck's path, so the neck's swept keepout cuts the
# open stop's face, a clearance's worth past the open angle.
FIN_AT = NECK_TOP - SLOPE + OPEN - 4.0


def wing_outline() -> CrossSection:
    """Rear wing, fixed parts: the endplate (a boss round the socket, rising behind the mouth to a
    fin), the main plane under the blade, and the pylon down to the gearbox."""
    hx, hy = HINGE
    D = DEPTH
    boss = circle(hx, hy, BOSS_R) ^ below_line()
    fin = poly([(hx - 1.0, hy - 1.0), _hray(FIN_AT - 20, 2.0), _hray(FIN_AT, 3.4), _hray(FIN_AT, 4.6),
                _hray(FIN_AT + 10, 6.0),
                (hx - 3.4, hy + 5.9), (hx - BOSS_R + 0.4, hy + 3.4), (hx - BOSS_R + 0.2, hy - 1.0)])
    # Main plane: its top is the blade's underside (the blade's swept keepout cuts it), running on
    # past the blade's leading edge to a round nose of its own, lower down.
    top_front = D - LID_T1 - 0.35
    main = poly([lg(0.0, -3.0), lg(5.0, top_front - MAIN_T - 0.5), lg(LID_R + 0.2, top_front - MAIN_T),
                 lg(LID_R + 1.3, top_front - MAIN_T + 0.6), lg(LID_R + 1.5, top_front - 0.6),
                 lg(LID_R + 0.9, top_front), lg(LID_R - 1.0, top_front), lg(2.0, D)])
    # Pylon from the boss down to the gearbox.
    pylon = poly([(-0.9, 8.0), (2.2, 9.8), (2.5, hy - 3.6), (-0.9, hy - 3.0)])
    # Swan-neck strut from under the main plane's root down onto the engine cover: the main plane
    # (and the closed stop on it) would otherwise hang from the thin skin outside the click slot.
    # (Behind the rear axle's line, so the wheel stays open from the side.)
    strut = poly([(10.7, 18.9), (13.2, 18.0), (13.6, 15.2), (14.6, 12.4), (11.4, 11.6), (11.6, 15.0)])
    return CrossSection.batch_boolean([boss, fin, main, pylon, strut], OpType.Add)


def car_outline() -> CrossSection:
    """The side outline of the body (no holes), flap space included."""
    kx, ky, kd = KEYRING
    R = AIRBOX_R
    # Crash structure, diffuser, stepped floor, nose, cockpit, engine cover, gearbox.
    lower = poly([
        (-1.4, 5.6), (-0.6, 4.6),                 # crash structure, diffuser exit
        (2.6, STEP_Y),                            # diffuser kick
        (19.4, STEP_Y), (20.2, FLOOR_Y),          # floor steps down
        # The floor runs on under the front wheel (the body bridges the shaft) to past the well
        # (a corner inside it would start a floating island in the funnel), then the bulkhead
        # rises to the nose.
        (47.4, FLOOR_Y), (47.4, 3.0),
        (48.8, 6.6), (54.6, 6.6),                 # nose underside
        (56.0, 7.4), (55.4, 8.6),                 # nose tip
        (35.4, 12.5),                             # nose rising to the cockpit
        (25.0, 11.4),                             # cockpit rim, under the helmet
        (kx - 4.6, ky - 1.0),                     # airbox
        (16.0, 13.2),                             # engine cover, behind the airbox
        (11.0, 11.6), (2.0, 10.4),                # engine cover over the rear wheel
        (-1.4, 8.0),                              # gearbox
    ])
    # Airbox: round the key ring, its front rising to the roll hoop, its back sloping into the
    # engine cover; a T-cam on top.
    airbox = circle(kx, ky, R) + poly([(kx + R, ky), (kx + R - 0.6, ky + R * 0.7), (kx + 1.6, ky + R + 0.5),
                                       (kx - 1.4, ky + R + 0.5), (kx - 6.4, ky - 2.6), (kx, ky - R)])
    tcam = poly([(kx - 1.4, ky + R), (kx + 1.4, ky + R), (kx + 1.7, ky + R + 1.5), (kx - 1.0, ky + R + 1.5)])
    # Halo: from the roll hoop over the helmet to a pillar in front of the cockpit.
    halo = poly([(kx + R - 1.2, ky + 1.0), (kx + R - 1.0, ky + 2.6), (33.0, 17.4), (35.4, 12.5), (34.0, 12.5),
                 (32.2, 16.0)])
    # Front wing: a plate on the floor line, its trailing edge kicked up, hung from a pylon.
    wing_f = poly([(47.0, FLOOR_Y), (56.4, FLOOR_Y), (57.0, 2.3), (56.6, 3.0), (51.4, 3.3), (49.6, 4.6),
                   (47.0, 3.4)])
    pylon_f = poly([(51.8, 2.8), (53.2, 2.8), (53.2, 7.0), (51.8, 7.0)])
    parts = [lower, airbox, tcam, halo, wing_f, pylon_f, wing_outline()]
    out = CrossSection.batch_boolean(parts, OpType.Add)
    return smooth(out, ROUND)


def helmet_cs() -> CrossSection:
    """The helmet: added to the outline after any rounding, so the yellow inlay (cut from the very
    same circle) meets the outline exactly rather than nearly."""
    hx_, hy_, hr = HELMET
    return circle(hx_, hy_, hr, 64)


def outline() -> CrossSection:
    """The car's whole side outline: body and closed flap."""
    return car_outline() + helmet_cs() + lid_cs() + drum_cs()


def wheel_wells(clearance=CLEARANCE) -> CrossSection:
    """The floor under each wheel, out to the wheel well's radius at the side faces, trimmed
    through the full width so the funnels leave no knife-thin floor crescents."""
    r = WHEEL_R + clearance + BED_CHAMFER + 0.05
    half = (r * r - (AXLE_Y - WELL_Y) ** 2) ** 0.5
    band = CrossSection.square((100.0, WELL_Y + 5)).translate((-20.0, -5.0))
    cut = CrossSection()
    for x in (REAR_X, FRONT_X):
        cut += (circle(x, AXLE_Y, r) ^ band) + \
            CrossSection.square((2 * half, WELL_Y + 5)).translate((x - half, -5.0))
    return cut


def body_outline(clearance=CLEARANCE) -> CrossSection:
    out = car_outline() - wheel_wells(clearance)
    out = out.offset(-0.5, JoinType.Round, 2.0, SEGMENTS).offset(0.5, JoinType.Round, 2.0, SEGMENTS)
    return out + helmet_cs()


# ---------------------------------------------------------------- the flap's socket and click

def _sector(r_in, r_out, a0, a1, n=None):
    """Annular sector about the hinge, angles in degrees (a0 < a1), radii as functions of t in 0..1."""
    hx, hy = HINGE
    n = n or max(4, int(abs(a1 - a0) / 2))
    outer = [(hx + r_out(i / n) * math.cos(math.radians(a0 + (a1 - a0) * i / n)),
              hy + r_out(i / n) * math.sin(math.radians(a0 + (a1 - a0) * i / n))) for i in range(n + 1)]
    inner = [(hx + r_in(i / n) * math.cos(math.radians(a0 + (a1 - a0) * i / n)),
              hy + r_in(i / n) * math.sin(math.radians(a0 + (a1 - a0) * i / n))) for i in range(n, -1, -1)]
    return poly(outer + inner)


def _const(v):
    return lambda t: v


BORE = R_D + 0.35                 # the beam's inner face at the design clearance


def _free_end():
    """Angle of the beam's free end: just past the nub."""
    return NUB_AT + math.degrees(NUB_W / 2 / BORE) + 0.5


def _end_gap_deg():
    return math.degrees(END_GAP / BORE)


def _beam_r_out(t):
    """Outer radius of the beam, t = 0 at the root, 1 at the free end (thickening at the root)."""
    return BORE + BEAM_T + (ROOT_T - BEAM_T) * max(0.0, (0.3 - t) / 0.3)


def nub_cs(click=CLICK, clearance=CLEARANCE) -> CrossSection:
    """The nub, pointing at the hinge from the beam. Its tip reaches `click + clearance` inside the
    drum's radius: the nub first shoves the drum back across its clearance against the rigid back
    of the socket, and the remaining `click` is what the finger has to flex."""
    hx, hy = HINGE
    r = NUB_W / 2
    tip = R_D - click - clearance
    local = box(tip + r, -r, BORE + 0.5, r) + CrossSection.circle(r, 32).translate((tip + r, 0))
    return local.rotate(NUB_AT).translate((hx, hy))


def finger_cs(click=CLICK, clearance=CLEARANCE) -> CrossSection:
    """The click finger: a curved beam (part of the socket wall) and its nub."""
    beam = _sector(_const(R_D + 0.05), _beam_r_out, ROOT_AT, _free_end())
    return beam + nub_cs(click, clearance)


def _radial(cs: CrossSection, d, deg=NUB_AT) -> CrossSection:
    a = math.radians(deg)
    return cs.translate((d * math.cos(a), d * math.sin(a)))


def nub_solid(click=CLICK, clearance=CLEARANCE) -> Manifold:
    """The nub in 3D: full depth between NUB_Z0 and W - NUB_Z0, its ends sloping back into the beam
    at 45 degrees, so the drum stays fully round near the bed and the top face."""
    full = nub_cs(click, clearance)
    back = click + 2 * clearance + 0.05
    flat = _radial(full, back)
    hull = Manifold.batch_hull([extrude(full, NUB_Z0, W - NUB_Z0),
                                extrude(flat, NUB_Z0 - back, W - NUB_Z0 + back)])
    return hull ^ extrude(circle(*HINGE, BORE + BEAM_T / 2), 0, W)


# The click's cam, in flap angles. Closed, the detent pocket is just the nub's own clearance (the
# flap prints there) and the drum starts climbing towards the nub at once. Open, the pocket's centre
# sits open_shift() past OPEN, towards the open stop, so the flap rests between the pocket's near
# flank (met just short of OPEN) and the stop, not rattling about a pocket centred on OPEN. The
# flank meets the nub some 22 degrees per mm of clearance from the pocket's centre, hence
# OPEN_SHIFT (measured, tests/test_formula.py). The nub meets the drum at radius ~2.7, so a pocket
# with the print clearance all round always lets the flap turn about clearance / 2.7 rad (~7.5
# degrees at 0.35) before its flank meets the nub; only the stops, out at the blade and the neck,
# can be tighter than that.
CAM_REST, CAM_RAMP = 0.0, 9.0     # degrees: clear at each end, then a ramp up to the full press
OPEN_SHIFT = (-0.15, 22.2)        # open pocket's centre past OPEN: degrees + degrees per mm clearance


def open_shift(clearance):
    return OPEN_SHIFT[0] + OPEN_SHIFT[1] * clearance


def click_profile(theta, click, clearance):
    """How far (mm) the drum, centred, presses into the nub at flap angle theta: -clearance (a gap)
    within CAM_REST of the closed position or of the open pocket's centre (OPEN +
    open_shift(clearance)), rising on a CAM_RAMP degree ramp to click + clearance."""
    e = min(abs(theta), abs(OPEN + open_shift(clearance) - theta))
    t = max(0.0, e - CAM_REST) / CAM_RAMP
    return -clearance + (click + 2 * clearance) * min(1.0, t)


def cam_cut(click, clearance, step=0.5) -> Manifold:
    """What to take off the drum so the nub sees click_profile as the flap turns (flap frame), over
    the whole travel and the stops' play."""
    nub = nub_cs(click, clearance)
    out = []
    a0, a1 = PLAY[0] - 1.0, max(PLAY[1], OPEN + open_shift(clearance)) + 1.0
    steps = int(round((a1 - a0) / step))
    for i in range(steps + 1):
        th = a0 + (a1 - a0) * i / steps
        p = click_profile(th, click, clearance)
        if p >= click + clearance - 1e-9:
            continue
        g = -p + 0.03
        grown = nub.offset(g, JoinType.Round, 2.0, 48)
        if grown.area() < 1e-6:
            continue
        z0 = NUB_Z0 - 0.5 * g
        s = click + clearance + g + 1.0
        piece = Manifold.batch_hull([extrude(grown, z0, W - z0),
                                     extrude(_radial(grown, s), z0 - s, W - z0 + s)])
        out.append(rotate_about(piece, *HINGE, -th))
    return Manifold.batch_boolean(out, OpType.Add)


def mirror_z(m: Manifold) -> Manifold:
    return m.mirror((0, 0, 1)).translate((0, 0, W))


def flared(cs: CrossSection, clearance, chamfer=BED_CHAMFER, join=JoinType.Miter) -> Manifold:
    """Keepout for a convex outline: grown by the clearance, and `chamfer` more over the first
    0.25 mm, narrowing back at 45 degrees; the same at the top face."""
    h = 0.25
    c0 = cs.offset(clearance, join, 4.0, 48)
    c1 = cs.offset(clearance + chamfer, join, 4.0, 48)
    zb = h + chamfer
    bottom = Manifold.batch_hull([extrude(c1, -1, h), extrude(c0, zb, zb + 0.01)])
    return bottom + extrude(c0, zb, W - zb) + mirror_z(bottom)


def swept(cs: CrossSection, clearance, step=1.0) -> Manifold:
    """Keepout for a convex piece of the flap over its whole travel. Grown with round corners: a
    mitred corner reaches out ~4 clearances at the neck's sharp outer corner, and at the open
    end that notched the endplate fin's stop face."""
    n = int(round(OPEN / step))
    return Manifold.batch_boolean([flared(rot(cs, OPEN * i / n), clearance, join=JoinType.Round)
                                   for i in range(n + 1)], OpType.Add)


def ridge_ring() -> Manifold:
    m, h = W / 2, RIDGE
    prof = [(0, m - h - R_D), (R_D + h, m), (0, m + h + R_D)]
    return Manifold.revolve(poly(prof), SEGMENTS).translate((*HINGE, 0))


# The drum carries its ridge on its back only (flap-frame angles, body angles when closed): from
# behind the neck round to short of the click beam's root at full travel, so the ridge never
# passes the beam, and over the whole travel some of it is always in the groove in rigid body.
PLAY = (-3.0, OPEN + 7.0)        # the flap's travel including the play at the stops
GROOVE_PAD = 9.0                 # degrees the groove runs on past the ridge's ends (>= clearance)
# It starts well behind the open stop's face, so closed none of it shows in the mouth.
RIDGE_SPAN = (NECK_TOP - SLOPE + OPEN + 18.0, ROOT_AT + 360.0 - GROOVE_PAD - PLAY[1])


def bore_keepout(clearance) -> Manifold:
    """The drum's plain bore in the body, flared at the bed and top face."""
    r0 = R_D + clearance
    rb, h = r0 + BED_CHAMFER, 0.25
    prof = CrossSection([[(0, -1), (rb, -1), (rb, h), (r0, h + BED_CHAMFER), (r0, W - h - BED_CHAMFER),
                          (rb, W - h), (rb, W + 1), (0, W + 1)]])
    return Manifold.revolve(prof, SEGMENTS).translate((*HINGE, 0))


def groove_keepout(clearance) -> Manifold:
    """The V groove for the drum's ridge, only where the ridge goes (so not in the click beam)."""
    m, h = W / 2, RIDGE
    tri = CrossSection([[(0, m - h - R_D), (R_D + h, m), (0, m + h + R_D)]])
    ring = Manifold.revolve(tri.offset(clearance, JoinType.Round, 2.0, SEGMENTS) ^
                            CrossSection.square((20, W)), SEGMENTS).translate((*HINGE, 0))
    a0, a1 = RIDGE_SPAN[0] + PLAY[0] - GROOVE_PAD, RIDGE_SPAN[1] + PLAY[1] + GROOVE_PAD
    zone = _sector(_const(R_D - 1.0), _const(R_D + 3.0), a0, a1)
    return ring ^ extrude(zone, -1, W + 1)


def slot_keepout() -> Manifold:
    """The finger's slot, widened a little at the bed and top face so the first layers can't fuse it."""
    a_free = _free_end()
    gap_deg = _end_gap_deg()
    pieces = []
    n = 12
    a0, a1 = ROOT_AT, a_free + gap_deg
    span = a_free - ROOT_AT
    for i in range(n):
        b0, b1 = a0 + (a1 - a0) * i / n, a0 + (a1 - a0) * (i + 1) / n
        t0, t1 = (b0 - ROOT_AT) / span, (b1 - ROOT_AT) / span
        seg = _sector(lambda t: _beam_r_out(min(1.0, t0 + (t1 - t0) * t)),
                      lambda t: _beam_r_out(min(1.0, t0 + (t1 - t0) * t)) + SLOT, b0, b1, n=3)
        pieces.append(flared(seg.hull(), 0.0, chamfer=SLOT_FLARE))
    across = _sector(_const(R_D), _const(BORE + BEAM_T + SLOT), a_free, a_free + gap_deg, n=3)
    pieces.append(flared(across.hull(), 0.0, chamfer=SLOT_FLARE))
    return Manifold.batch_boolean(pieces, OpType.Add)


def stop_face(clearance) -> Manifold:
    """One clean cut for the open stop: the open neck's radial top face, grown by the clearance, run
    on out through the endplate fin, so the fin's face is a single plane (where the neck's and the
    blade's swept cuts met, they left notches and a thin hook)."""
    a1 = NECK_TOP - SLOPE + OPEN
    return flared(_sector(_const(R_D - 0.5), _const(8.5), a1 - 15.0, a1, n=8), clearance)


def pivot_ring() -> Manifold:
    """A V ring on each end of the drum, as on the wheels' hubs, so the drum reads as the wing's
    pivot rather than a plain disc."""
    r, d, h = 1.5, 0.42, 0.38
    prof = CrossSection([[(r - h, -1.0), (r + h, -1.0), (r + h, 0.0), (r, d), (r - h, 0.0)]])
    one = Manifold.revolve(prof, SEGMENTS).translate((*HINGE, 0))
    return one + mirror_z(one)


def flap(click=CLICK, clearance=CLEARANCE) -> Manifold:
    f = extrude(drum_cs() + lid_cs(), 0, W) - pivot_ring()
    zone = _sector(_const(R_D - 0.3), _const(R_D + RIDGE + 1), *RIDGE_SPAN) ^ below_line()
    f += ridge_ring() ^ extrude(zone, -1, W + 1)
    return f - cam_cut(click, clearance)


def finger_region(click=CLICK, clearance=CLEARANCE) -> Manifold:
    """Space the finger and its nub occupy (the sweep check ignores hits here)."""
    return extrude(finger_cs(click, clearance).offset(0.05), -1, W + 1)


# ---------------------------------------------------------------- wheels

RIM_RINGS = (2.7, 5.0)            # radii of the V rings on each wheel face: the hub and the rim


def wheel_rings(x) -> Manifold:
    """V-grooves round each wheel's outer faces, at the hub and the rim's edge: 0.42 deep and 0.76
    wide, so their faces are a little steeper than 45 degrees and the bed face prints them."""
    d, h = 0.42, 0.38
    prof = CrossSection.batch_boolean(
        [CrossSection([[(r - h, -1.0), (r + h, -1.0), (r + h, 0.0), (r, d), (r - h, 0.0)]]) for r in RIM_RINGS],
        OpType.Add)
    one = Manifold.revolve(prof, SEGMENTS).translate((x, AXLE_Y, 0))
    return one + mirror_z(one)


# ---------------------------------------------------------------- key ring

def keyring_hole() -> Manifold:
    """The bore, with a 45 degree lead-in at both ends (no overhang: the bed end widens down)."""
    kx, ky, kd = KEYRING
    r, c = kd / 2, KEYRING_CHAMFER
    prof = CrossSection([[(0, -1), (r + c + 1, -1), (r, c), (r, W - c), (r + c + 1, W + 1), (0, W + 1)]])
    return Manifold.revolve(prof, SEGMENTS).translate((kx, ky, 0))


# ---------------------------------------------------------------- artwork

def _roofed(cs: CrossSection, top=False, depth=INLAY) -> Manifold:
    """A convex outline as an inlay solid on the bed face (or the top face): straight sides `depth`
    deep, then a 45 degree hip roof: every roof face rises exactly 1 for 1 from its edge of the
    outline (the prism trimmed by a 45 degree plane through each edge), so no face is shallower
    than 45 degrees. Built in place on either face (mirroring one leaves its faces a hair off the
    pocket's, and the union then leaves slivers)."""
    pts = cs.to_polygons()[0]
    x0, y0, x1, y1 = cs.bounds()
    big = depth + max(x1 - x0, y1 - y0)
    m = extrude(cs, W - big, W) if top else extrude(cs, 0, big)
    sz = 1.0 if top else -1.0
    n = len(pts)
    area = sum(pts[i][0] * pts[(i + 1) % n][1] - pts[(i + 1) % n][0] * pts[i][1] for i in range(n))
    sgn = 1.0 if area > 0 else -1.0
    for i in range(n):
        (ax, ay), (bx, by) = pts[i], pts[(i + 1) % n]
        ex, ey = bx - ax, by - ay
        L = math.hypot(ex, ey)
        if L < 1e-9:
            continue
        nx, ny = -ey / L * sgn, ex / L * sgn          # inward normal
        # Keep n.(p - a) >= (height above the face) - depth.
        off = nx * ax + ny * ay + (W - depth if top else -depth)
        m = m.trim_by_plane((nx, ny, sz), off / math.sqrt(2.0))
    return m


def _bar(p0, p1, w):
    """A straight stripe from p0 to p1, w wide."""
    dx, dy = p1[0] - p0[0], p1[1] - p0[1]
    n = math.hypot(dx, dy)
    ox, oy = -dy / n * w / 2, dx / n * w / 2
    return poly([(p0[0] - ox, p0[1] - oy), (p1[0] - ox, p1[1] - oy), (p1[0] + ox, p1[1] + oy), (p0[0] + ox, p0[1] + oy)])


def _number_cells(s, x0, y0, cell, mirror=False):
    """Text in the kc pixel font as strokes: each glyph's horizontal and vertical runs of pixels
    (and any lone pixel), overlapping by whole cells where they cross, so the roofed pieces fuse
    cleanly. mirror=True reverses it left to right, so it reads correctly seen from the bed side."""
    out = []
    width = 4 * cell * len(s) - cell
    for i, ch in enumerate(s):
        on = {(c, 4 - r) for r, line in enumerate(_FONT[ch]) for c in range(3) if line[c] == "#"}
        runs, covered = [], set()
        for r in range(5):                       # horizontal runs
            c = 0
            while c < 3:
                if (c, r) in on:
                    c0 = c
                    while (c, r) in on:
                        c += 1
                    if c - c0 >= 2:
                        runs.append((c0, r, c, r + 1))
                        covered |= {(k, r) for k in range(c0, c)}
                else:
                    c += 1
        for c in range(3):                       # vertical runs
            r = 0
            while r < 5:
                if (c, r) in on:
                    r0 = r
                    while (c, r) in on:
                        r += 1
                    if r - r0 >= 2 or (c, r0) not in covered:
                        runs.append((c, r0, c + 1, r))
                else:
                    r += 1
        for c0, r0, c1, r1 in runs:
            xa, xb = i * 4 * cell + c0 * cell, i * 4 * cell + c1 * cell
            if mirror:
                xa, xb = width - xb, width - xa
            out.append(box(x0 + xa, y0 + r0 * cell, x0 + xb, y0 + r1 * cell))
    return out


NUMBER_AT = (20.7, 3.9, 0.85)    # left edge, baseline, pixel size (4.25 mm tall digits)


def inlay_pieces(kind, mirror=False) -> list:
    """Convex (x, y) outlines of one inlay colour, as seen on the car's side."""
    hx_, hy_, hr = HELMET
    if kind == "accent":
        x0, y0, cell = NUMBER_AT
        pieces = _number_cells("40", x0, y0, cell, mirror)
        pieces += [
            _bar((31.0, 10.0), (20.4, 10.0), 0.8),           # along the sidepod's top
            _bar((20.8, 10.0), (19.0, 8.3), 0.8),            # kicking down at its back
            _bar((48.6, 8.3), (52.9, 7.7), 0.8),             # nose
            _bar((1.6, 25.4), (0.4, 24.1), 0.8),             # endplate
        ]
        return pieces
    if kind == "helmet":
        # A hair (0.05 mm) inside the outline's helmet rather than on it: where an inlay's edge lies
        # on the outline's, the union leaves slivers. Clipped at the cockpit's side.
        return [circle(hx_, hy_, hr - 0.05, 64) ^ box(hx_ - 5, HELMET_CUT, hx_ + 5, hy_ + 5)]
    if kind == "vents":
        louvres = [_bar((27.95 + 1.56 * i, 5.9), (28.35 + 1.56 * i, 8.3), 0.7) for i in range(3)]
        gills = [_bar((0.2, 11.6 + 1.5 * i), (1.3, 11.9 + 1.5 * i), 0.7) for i in range(3)]   # endplate
        rain = box(-0.6, 5.9, 0.3, 7.5)                    # the rain light, upright
        return [visor_cs()] + louvres + gills + [rain, poly(UNDERCUT)]
    raise KeyError(kind)


def visor_cs() -> CrossSection:
    """The helmet's visor: a slot across the front of the helmet (black, with the vents), with
    0.65 mm of helmet left all round it."""
    hx_, hy_, hr = HELMET
    return box(hx_ - 0.9, hy_ - 0.3, hx_ + 1.45, hy_ + 0.8)


def inlay_cs(kind, mirror=False) -> CrossSection:
    return CrossSection.batch_boolean(inlay_pieces(kind, mirror), OpType.Add)


def inlay_solid(kind) -> Manifold:
    """The inlay in both side faces (one solid, two pieces)."""
    bed = [_roofed(p) for p in inlay_pieces(kind, mirror=True)]
    top = [_roofed(p, top=True) for p in inlay_pieces(kind, mirror=False)]
    m = Manifold.batch_boolean(bed + top, OpType.Add)
    if kind == "helmet":
        # The visor's window, cut square through the helmet's roof: the visor's walls and the
        # helmet's meet exactly, and the body fills the window over the visor's own roof.
        m -= extrude(visor_cs(), -1, W + 1)
    return m


# ---------------------------------------------------------------- build


def build(clearance=CLEARANCE, click=CLICK) -> Model:
    out = body_outline(clearance)
    kx, ky, kd = KEYRING
    # The inlay pockets go in first, while the side faces are still plain: cut later, after the
    # hinge and wheel keepouts have re-meshed those faces, the inlays and their pockets no longer
    # meet exactly, and the union leaves slivers. (The inlays are clear of every other cut.)
    inlays = {k: inlay_solid(k) for k in ("accent", "helmet", "vents")}
    body = extrude(out, 0, W) - Manifold.batch_boolean(list(inlays.values()), OpType.Add)
    body -= keyring_hole()
    body -= slot_keepout()
    body -= bore_keepout(clearance)
    body -= groove_keepout(clearance)
    for piece in lid_pieces():
        body -= swept(piece, clearance)
    body -= stop_face(clearance)
    axles = []
    holes = CrossSection()
    for tag, x in (("rear", REAR_X), ("front", FRONT_X)):
        moving, keepout = axle_set(x, AXLE_Y, W, WHEEL_R, WHEEL_T, SHAFT_R, clearance)
        moving -= wheel_rings(x)
        body -= keepout
        axles.append(Part(f"{NAME}-axle-{tag}", moving, TYRE, moving=True, axis=(x, AXLE_Y)))
        holes += circle(x, AXLE_Y, WHEEL_R + clearance + BED_CHAMFER)
    body += nub_solid(click, clearance)
    finger = finger_cs(click, clearance)
    silhouette = outline() - holes - circle(kx, ky, kd / 2)
    parts = [Part(f"{NAME}-body", body, BODY),
             Part(f"{NAME}-accent", inlays["accent"], ACCENT),
             Part(f"{NAME}-helmet", inlays["helmet"], YELLOW),
             Part(f"{NAME}-vents", inlays["vents"], TYRE),
             *axles,
             Part(f"{NAME}-flap", flap(click, clearance), YELLOW, moving=True, axis=HINGE)]
    model = Model(NAME, parts, W, silhouette=silhouette, thin_ok=[finger], keyring=KEYRING)
    model.sweep = {"part": f"{NAME}-flap", "axis": HINGE, "angles": list(range(0, int(OPEN) + 1, 5)),
                   "ignore": finger_region(click, clearance)}
    return model


if __name__ == "__main__":
    import sys
    from pathlib import Path
    sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "tests"))
    from car_checks import check_model
    for n, ok, d in check_model(build(), CLEARANCE):
        print(f"{'PASS' if ok else 'FAIL'}  {n:32s} {d}")
