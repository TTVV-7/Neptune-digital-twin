"""Retro wedge (World Drive's level-30 ride, "eighties"): rolls on two axle sets, and a full-width
pop-up light bar flips up 70 degrees and clicks shut.

Printed lying on its left side: x along the car (nose at +x), y up in the car's frame (wheel
bottoms at y = 0), z across it (z = 0 on the bed, z = W at the top face).

The light bar
-------------
The bar turns about the vertical line H (x, y) just behind the nose. Its knuckle is a full round
drum of radius R_D lying wholly under the bonnet line; a narrow neck (between the rays NECK_BOT and
NECK_TOP about H) joins it to the lid, which lies flush in the bonnet line, its front an arc about
H. Only the neck's and the lid's swept path (a fan opening upwards) is cut from the body, so the
socket's mouth is the neck's width plus 70 degrees, well under the drum's diameter: the rigid body
(round the back and bottom, plus a lip under the lid in front) holds the drum within about twice
the clearance in every direction at every angle of the travel. A 45 degree V ridge on the drum
runs in a groove in the socket at mid-width to hold the bar along z; it is left off the stretch of
drum that would pass over the click beam, so the beam needs no groove.

Stops: at 0 the lid's underside comes down on the nose in front of the socket; at 70 the neck's
top face meets the radial face at the back of the socket's mouth (about 1.1 mm by 19 mm). Each a
clearance's worth past the end (about -3 and +75 degrees at 0.35 mm); nothing touches between.

Click: the front-bottom of the socket wall is a flexible finger: a curved beam BEAM_T thick
(ROOT_T at its root, at the bottom), about 6.3 mm free, with a slot behind it to flex into and skin
beyond that, so the body stays one piece. A nub at its free end, in front, points at the hinge and
pushes the drum straight back (NUB_AT + 180) into the rigid back of the socket. The drum is round
but for two detent pockets: the nub clears them by the clearance at 0 and 70 degrees, and between
them (after a 12 degree ramp) the round drum presses the nub click + clearance: the drum is first
shoved back across its clearance and the finger then flexes `click`. So the bar snaps to either
end. The nub runs full depth between NUB_Z0 and W - NUB_Z0, sloping back at 45 degrees beyond, so
the drum stays fully round near the bed and the top face and bears there on the rigid front lip.

Gaps at the bed and the top face are widened by BED_CHAMFER over the first 0.25 mm and narrow back
at 45 degrees, as kc/axle.py does for the wheels (the finger's slot, body to body, by SLOT_FLARE).
"""
import math

from manifold3d import CrossSection, JoinType, Manifold, OpType

from kc.axle import axle_set
from kc.model import Model, Part
from kc.params import BED_CHAMFER, CLEARANCE, SEGMENTS, TYRE
from kc.solid import extrude, poly, rotate_about

NAME = "wedge"
W = 20.0
BODY = "#2fb3c0"
ACCENT = "#ff4f9a"
LIGHTBAR = "#f2c230"

SLOPE = 15.0                     # the wedge: bonnet line rises this many degrees to the roof
TAN = math.tan(math.radians(SLOPE))
FLOOR = 1.3                      # underside of the body
HINGE = (44.7, 7.6)              # the light bar's axis
R_D = 2.8                        # drum (knuckle) radius: a full circle, wholly under the bonnet line
DEPTH = 3.5                      # hinge axis to bonnet line, square to the line
RIDGE = 0.8                      # V ridge height (45 degree faces) at mid-width
OPEN = 70.0                      # light bar travel, degrees
LID_R = 7.7                      # lid's front face: an arc about the hinge
LID_T0, LID_T1 = 1.4, 2.4        # lid thickness at its rear and at its front
# The neck joining the lid to the drum lies between these angles about the hinge, in the bonnet
# line's frame (0 = forward along the line, 90 = square up out of it). Narrow, so the socket's
# mouth (the neck's 70 degree swept path) stays well under the drum's diameter.
NECK_BOT, NECK_TOP = 28.0, 50.0
# Click finger: a curved beam forming the socket wall at the front-bottom, rooted at the bottom
# (ROOT_AT) with its free end and nub at the front (NUB_AT) (angles about the hinge, degrees). The
# nub pushes the drum toward NUB_AT + 180, straight into the rigid back of the socket.
NUB_AT, ROOT_AT = -35.0, -122.0
NUB_W = 1.0
BEAM_T, ROOT_T = 1.2, 1.5        # beam thickness, and at its root
SLOT = 0.45                      # slot behind the beam: room to flex (body to body)
SLOT_FLARE = 0.25                # the slot's widening at the bed and top face (body to body)
END_GAP = 0.4                    # gap at the beam's free end
NUB_Z0 = 3.5                     # the nub runs full depth from here to W - NUB_Z0

FRONT = (32.5, 6.0)              # front axle (x, wheel_r)
REAR = (14.5, 6.25)
KEYRING = (4.6, 13.0, 6.2)
INLAY = 0.4


# ---------------------------------------------------------------- small 2D helpers

def circle(x, y, r, n=SEGMENTS):
    return CrossSection.circle(r, n).translate((x, y))


def rot(cs, deg, c=HINGE):
    return cs.translate((-c[0], -c[1])).rotate(deg).translate(c)


def box(x0, y0, x1, y1):
    return poly([(x0, y0), (x1, y0), (x1, y1), (x0, y1)])


def bonnet_y(x):
    """Height of the bonnet line (the wedge) at x."""
    hx, hy = HINGE
    return hy + DEPTH / math.cos(math.radians(SLOPE)) - (x - hx) * TAN


# Frame along the bonnet line: u forward down the line, v square to it (up), origin at the hinge.
_EU = (math.cos(math.radians(-SLOPE)), math.sin(math.radians(-SLOPE)))
_EV = (-_EU[1], _EU[0])


def lg(u, v):
    """Line frame to global (x, y)."""
    return (HINGE[0] + u * _EU[0] + v * _EV[0], HINGE[1] + u * _EU[1] + v * _EV[1])


def below_line(v=DEPTH, big=80.0):
    """Everything below the line parallel to the bonnet at height v (line frame)."""
    return poly([lg(-big, v), lg(-big, -big), lg(big, -big), lg(big, v)])


def smooth(cs, r):
    """Round convex and concave corners by r."""
    return cs.offset(r, JoinType.Round).offset(-2 * r, JoinType.Round).offset(r, JoinType.Round)


# ---------------------------------------------------------------- outline

def outline() -> CrossSection:
    """The side outline of the whole car (body and closed light bar)."""
    kx, ky, kd = KEYRING
    nose_x = HINGE[0] + 10.3
    roof_x = HINGE[0] - (16.0 - bonnet_y(HINGE[0])) / TAN
    pts = [
        (0.6, 4.2), (3.2, FLOOR),                     # rear valance
        (nose_x - 1.6, FLOOR),                        # underside
        (nose_x, 4.6),                                # chin
        (nose_x, bonnet_y(nose_x)),                   # nose tip
        (roof_x, bonnet_y(roof_x)),                   # the wedge, in one line
        (10.4, 16.0),                                 # flat rear deck
        (7.4, 17.3), (0.6, 17.9),                     # ducktail spoiler
    ]
    cs = poly(pts)
    # Ring of body round the key-ring hole.
    cs = cs + circle(kx, ky, kd / 2 + 2.4)
    cs = smooth(cs, 0.7)
    return cs


# ---------------------------------------------------------------- the light bar, in 2D

def _ray(deg, r):
    """Point at angle deg (line frame) and radius r from the hinge, in line-frame (u, v)."""
    return (r * math.cos(math.radians(deg)), r * math.sin(math.radians(deg)))


def lid_pieces() -> list:
    """The lid and its neck, as convex outlines (closed position). The neck runs out from the drum
    between the rays NECK_BOT and NECK_TOP; the lid lies under the bonnet line from there forward,
    its front an arc about the hinge."""
    D = DEPTH
    r_in = R_D - 0.5
    vb = D - LID_T0                                  # lid's bottom at its rear
    p_bot_in, p_top_in = _ray(NECK_BOT, r_in), _ray(NECK_TOP, r_in)
    p_bot = (vb / math.tan(math.radians(NECK_BOT)), vb)       # neck's bottom ray meets the lid bottom
    p_top = (D / math.tan(math.radians(NECK_TOP)), D)         # neck's top ray meets the bonnet line
    neck = [p_bot_in, p_bot, p_top, p_top_in]
    n = 24
    u_end = math.sqrt(LID_R ** 2 - (D - LID_T1) ** 2)
    a0 = math.atan2(D - LID_T1, u_end)
    a1 = math.atan2(D, math.sqrt(LID_R ** 2 - D ** 2))
    lid = [p_bot, (u_end, D - LID_T1)]
    lid += [(LID_R * math.cos(a0 + (a1 - a0) * i / n), LID_R * math.sin(a0 + (a1 - a0) * i / n)) for i in range(1, n)]
    lid += [(math.sqrt(LID_R ** 2 - D ** 2), D), p_top]
    return [poly([lg(u, v) for u, v in pts]) for pts in (neck, lid)]


def lid_cs() -> CrossSection:
    a, b = lid_pieces()
    return a + b


def drum_cs() -> CrossSection:
    return circle(*HINGE, R_D) ^ below_line()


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
    half = math.degrees(NUB_W / 2 / BORE)
    return NUB_AT + half + 0.5


def _end_gap_deg():
    return math.degrees(END_GAP / BORE)


def _beam_r_out(t):
    """Outer radius of the beam, t = 0 at the root, 1 at the free end (thickening at the root)."""
    return BORE + BEAM_T + (ROOT_T - BEAM_T) * max(0.0, (0.3 - t) / 0.3)


def finger_cs(click=0.3, clearance=CLEARANCE) -> CrossSection:
    """The click finger: a curved beam (part of the socket wall) and its nub."""
    beam = _sector(_const(R_D + 0.05), _beam_r_out, ROOT_AT, _free_end())
    return beam + nub_cs(click, clearance)


def nub_cs(click=0.3, clearance=CLEARANCE, tip=None) -> CrossSection:
    """The nub, pointing at the hinge from the beam. Its tip reaches `click + clearance` inside the
    drum's radius: the nub first shoves the drum back across its clearance against the rigid back
    of the socket, and the remaining `click` is what the finger has to flex."""
    hx, hy = HINGE
    r = NUB_W / 2
    tip = R_D - click - clearance if tip is None else tip
    # Built pointing along +x from the hinge, then turned to NUB_AT.
    local = box(tip + r, -r, BORE + 0.5, r) + circle(tip + r, 0, r, 32)
    return local.rotate(NUB_AT).translate((hx, hy))


def _radial(cs: CrossSection, d, deg=NUB_AT) -> CrossSection:
    a = math.radians(deg)
    return cs.translate((d * math.cos(a), d * math.sin(a)))


def nub_solid(click=0.3, clearance=CLEARANCE) -> Manifold:
    """The nub in 3D: full depth between NUB_Z0 and W - NUB_Z0, its ends sloping back into the beam
    at 45 degrees. The drum stays fully round in the bands beyond, so it bears on the rigid front
    lip there whatever the cam is doing."""
    full = nub_cs(click, clearance)
    back = click + 2 * clearance + 0.05                 # retracted to just behind the bore
    flat = _radial(full, back)
    hull = Manifold.batch_hull([extrude(full, NUB_Z0, W - NUB_Z0),
                                extrude(flat, NUB_Z0 - back, W - NUB_Z0 + back)])
    # Its back stays inside the beam, clear of the slot behind it.
    return hull ^ extrude(circle(*HINGE, BORE + BEAM_T / 2), 0, W)


CAM_REST, CAM_RAMP = 2.0, 12.0    # degrees: clear at each end, then a ramp up to the full press


def click_profile(theta, click, clearance):
    """How far (mm) the drum, centred, presses into the nub at bar angle theta: -clearance (a gap)
    within CAM_REST of either end, rising on a CAM_RAMP degree ramp to click + clearance, held
    through mid travel. (Pushed back across its clearance, the drum then flexes the finger `click`.)
    The drum is cut only in two short detent notches and stays round elsewhere."""
    e = min(abs(theta), abs(OPEN - theta))
    t = max(0.0, e - CAM_REST) / CAM_RAMP
    return -clearance + (click + 2 * clearance) * min(1.0, t)


def cam_cut(click, clearance) -> Manifold:
    """What to take off the drum so the nub sees click_profile as the bar turns (bar frame): a
    pocket per degree, each the nub grown by -p, its ends sloping out at 45 degrees a little
    beyond the nub's own (so the gap square to the slopes is the gap in the plane too)."""
    nub = nub_cs(click, clearance)
    out = []
    steps = int(OPEN)
    for i in range(steps + 1):
        th = OPEN * i / steps
        p = click_profile(th, click, clearance)
        if p >= click + clearance - 1e-9:
            continue
        # Cutting the nub grown by g = -p leaves the drum pressing p into it (p < 0: a gap). A hair
        # extra, as offsets are faceted.
        g = -p + 0.03
        grown = nub.offset(g, JoinType.Round, 2.0, 48)
        if grown.area() < 1e-6:
            continue
        z0 = NUB_Z0 - 0.5 * g
        s = click + clearance + g + 1.0                  # out past the drum's surface
        piece = Manifold.batch_hull([extrude(grown, z0, W - z0),
                                     extrude(_radial(grown, s), z0 - s, W - z0 + s)])
        out.append(rotate_about(piece, *HINGE, -th))
    return Manifold.batch_boolean(out, OpType.Add)


# ---------------------------------------------------------------- 3D helpers

def mirror_z(m: Manifold) -> Manifold:
    return m.mirror((0, 0, 1)).translate((0, 0, W))


def flared(cs: CrossSection, clearance, z_top=W, chamfer=BED_CHAMFER) -> Manifold:
    """Keepout for a convex outline: grown by the clearance, and `chamfer` more over the first
    0.25 mm, narrowing back at 45 degrees. Mirrored at the top face if z_top is W."""
    h = 0.25
    c0 = cs.offset(clearance, JoinType.Miter, 4.0)
    c1 = cs.offset(clearance + chamfer, JoinType.Miter, 4.0)
    zb = h + chamfer
    bottom = Manifold.batch_hull([extrude(c1, -1, h), extrude(c0, zb, zb + 0.01)])
    if z_top < W:
        return bottom + extrude(c0, zb, z_top)
    return bottom + extrude(c0, zb, W - zb) + mirror_z(bottom)


def swept(cs: CrossSection, clearance, z_top=W, step=1.0) -> Manifold:
    """Keepout for a convex piece of the light bar over its whole travel."""
    n = int(round(OPEN / step))
    pieces = [flared(rot(cs, OPEN * i / n), clearance, z_top) for i in range(n + 1)]
    return Manifold.batch_boolean(pieces, OpType.Add)


def ridge_ring() -> Manifold:
    m, h = W / 2, RIDGE
    prof = [(0, m - h - R_D), (R_D + h, m), (0, m + h + R_D)]
    return Manifold.revolve(poly(prof), SEGMENTS).translate((*HINGE, 0))


# The drum carries its ridge only over bar-frame angles that never pass the click beam (body
# angles ROOT_AT .. free end) anywhere in the travel, stop play included, so the beam needs no
# groove and keeps its full thickness; nor the body just behind the socket's mouth, where the
# bonnet line runs close over the bore (RIDGE_CLEAR, body angles).
PLAY = (-3.0, OPEN + 7.0)        # the bar's travel including the play at the stops
RIDGE_CLEAR = (NECK_TOP - SLOPE + OPEN - 2.0, NECK_TOP - SLOPE + OPEN + 13.0)
GROOVE_PAD = 9.0                 # degrees the groove runs on past the ridge's ends (>= clearance)


def ridge_spans():
    """Bar-frame (body angles at 0 degrees) spans of the ridge."""
    lo = _free_end() + _end_gap_deg() + GROOVE_PAD - PLAY[0]     # past the beam's free end
    hi = ROOT_AT + 360.0 - GROOVE_PAD - PLAY[1]                  # short of the beam's root
    return [(lo, RIDGE_CLEAR[0] - GROOVE_PAD - PLAY[1]), (RIDGE_CLEAR[1] + GROOVE_PAD - PLAY[0], hi)]


def bore_keepout(clearance) -> Manifold:
    """The drum's plain bore in the body, flared at the bed and top face."""
    r0 = R_D + clearance
    rb, h = r0 + BED_CHAMFER, 0.25
    prof = CrossSection([[(0, -1), (rb, -1), (rb, h), (r0, h + BED_CHAMFER), (r0, W - h - BED_CHAMFER),
                          (rb, W - h), (rb, W + 1), (0, W + 1)]])
    return Manifold.revolve(prof, SEGMENTS).translate((*HINGE, 0))


def groove_keepout(clearance) -> Manifold:
    """The V groove for the drum's ridge, only where the ridge goes (so not in the click beam).
    Between the socket's mouth and the rear ridge span the bonnet runs too close over the groove
    to leave a printable web, so there the groove opens right through the socket's rear lip, in a
    notch whose ends slope at 45 degrees."""
    m, h = W / 2, RIDGE
    tri = CrossSection([[(0, m - h - R_D), (R_D + h, m), (0, m + h + R_D)]])
    ring = Manifold.revolve(tri.offset(clearance, JoinType.Round, 2.0, SEGMENTS) ^
                            CrossSection.square((20, W)), SEGMENTS).translate((*HINGE, 0))
    spans = [(a0 + PLAY[0] - GROOVE_PAD, a1 + PLAY[1] + GROOVE_PAD) for a0, a1 in ridge_spans()]
    zone = CrossSection.batch_boolean([_sector(_const(R_D - 1.0), _const(R_D + 3.0), a0, a1)
                                       for a0, a1 in spans], OpType.Add)
    groove = ring ^ extrude(zone, -1, W + 1)
    mouth, end, r_out = RIDGE_CLEAR[0] - 10.0, spans[1][0] + 3.0, R_D + 2.7
    half = math.radians(end - RIDGE_CLEAR[0]) * r_out          # the notch's 45 degree slopes
    notch = Manifold.batch_hull([
        extrude(_sector(_const(0.0), _const(r_out), mouth, RIDGE_CLEAR[0]), m - half, m + half),
        extrude(_sector(_const(0.0), _const(r_out), mouth, end), m - 0.01, m + 0.01)])
    return groove + notch


# ---------------------------------------------------------------- artwork

# A wider pixel W and D than kc's 3 x 5 font, so 'WD' reads at 3 mm tall (rows top to bottom).
GLYPHS = {
    "W": ["#...#", "#...#", "#.#.#", "#.#.#", ".#.#."],
    "D": ["###.", "#..#", "#..#", "#..#", "###."],
}


def _cells(s, cell, x0, y0, mirror_about=None):
    """Pixel text as a list of square cells (x, y, size)."""
    out = []
    cx = x0
    for ch in s:
        rows = GLYPHS[ch]
        for row, line in enumerate(rows):
            for col, c in enumerate(line):
                if c == "#":
                    out.append((cx + col * cell, y0 + (len(rows) - 1 - row) * cell))
        cx += (len(rows[0]) + 1) * cell
    if mirror_about is not None:
        out = [(2 * mirror_about - x - cell, y) for x, y in out]
    return [(x, y, cell) for x, y in out]


def _text_width(s, cell):
    return (sum(len(GLYPHS[c][0]) + 1 for c in s) - 1) * cell


def _roofed_quad(pts, width, depth=INLAY):
    """A convex quad as an inlay solid on the bed face: straight sides to `depth`, then a 45 degree
    hip roof, so neither it nor the body over it has a flat face looking down."""
    cs = poly(pts)
    inset = width / 2 * 0.98
    top = cs.offset(-inset, JoinType.Miter, 4.0)
    return Manifold.batch_hull([extrude(cs, 0, depth), extrude(top, depth + inset, depth + inset + 0.001)])


def _bar(p0, p1, w):
    """A straight stripe from p0 to p1, w wide, as a quad."""
    dx, dy = p1[0] - p0[0], p1[1] - p0[1]
    n = math.hypot(dx, dy)
    ox, oy = -dy / n * w / 2, dx / n * w / 2
    return [(p0[0] - ox, p0[1] - oy), (p1[0] - ox, p1[1] - oy), (p1[0] + ox, p1[1] + oy), (p0[0] + ox, p0[1] + oy)]


STRIPE_W = 0.8
# Kept 0.8 mm or more (body) clear of the deck and spoiler edge and of the text: the kick runs
# parallel to the spoiler's slope rather than converging on it.
STRIPE = [((26.2, 14.65), (10.9, 14.65)),        # under the roof and deck, over the rear wheel
          ((11.2, 14.5), (7.8, 15.75))]          # kicking up into the spoiler
TEXT = ("WD", 0.65, 20.5, 10.2)                  # text, pixel size, left, baseline


def artwork(mirror: bool):
    """The accent's (x, y) pieces as (quad points, width): 'WD' and a hockey-stick stripe."""
    s, cell, x0, y0 = TEXT
    text_w = _text_width(s, cell)
    pieces = []
    for x, y, c in _cells(s, cell, x0, y0, mirror_about=(x0 + text_w / 2) if mirror else None):
        pieces.append(([(x, y), (x + c, y), (x + c, y + c), (x, y + c)], c))
    pieces += [(_bar(a, b, STRIPE_W), STRIPE_W) for a, b in STRIPE]
    return pieces


def accent_solid() -> Manifold:
    # Bed side: read from the car's left, so the text is mirrored in x.
    bed = Manifold.batch_boolean([_roofed_quad(p, w) for p, w in artwork(mirror=True)], OpType.Add)
    top = Manifold.batch_boolean([_roofed_quad(p, w) for p, w in artwork(mirror=False)], OpType.Add)
    return bed + mirror_z(top)


# ---------------------------------------------------------------- build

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


def keyring_hole() -> Manifold:
    kx, ky, kd = KEYRING
    r, c = kd / 2, 0.5
    prof = CrossSection([[(0, -1), (r + c + 1, -1), (r, c), (r, W - c), (r + c + 1, W + 1), (0, W + 1)]])
    return Manifold.revolve(prof, SEGMENTS).translate((kx, ky, 0))


def lightbar(click=0.3, clearance=CLEARANCE) -> Manifold:
    bar = extrude(drum_cs() + lid_cs(), 0, W)
    zone = CrossSection.batch_boolean([_sector(_const(R_D - 0.3), _const(R_D + RIDGE + 1), a0, a1)
                                       for a0, a1 in ridge_spans()], OpType.Add) ^ below_line()
    bar += ridge_ring() ^ extrude(zone, -1, W + 1)
    bar -= cam_cut(click, clearance)
    return bar


def finger_region(click=0.3, clearance=CLEARANCE) -> Manifold:
    """Space the finger and its nub occupy (the sweep check ignores hits here)."""
    return extrude(finger_cs(click, clearance).offset(0.05), -1, W + 1)


def build(clearance=CLEARANCE, click=0.3) -> Model:
    out = outline()
    finger = finger_cs(click, clearance)
    body = extrude(out, 0, W) - slot_keepout()
    body -= bore_keepout(clearance)
    body -= groove_keepout(clearance)
    for piece in lid_pieces():
        body -= swept(piece, clearance)

    axles = []
    for name, (x, r) in (("front", FRONT), ("rear", REAR)):
        moving, keepout = axle_set(x, r, W, r, clearance=clearance)
        body -= keepout
        axles.append(Part(f"{NAME}-axle-{name}", moving, TYRE, moving=True, axis=(x, r)))

    body += nub_solid(click, clearance)
    body -= keyring_hole()

    accent = accent_solid()
    body -= accent

    bar = lightbar(click, clearance)
    parts = [
        Part(f"{NAME}-body", body, BODY),
        Part(f"{NAME}-accent", accent, ACCENT),
        *axles,
        Part(f"{NAME}-lightbar", bar, LIGHTBAR, moving=True, axis=HINGE),
    ]
    model = Model(NAME, parts, W, silhouette=out, thin_ok=[finger], keyring=KEYRING)
    model.sweep = {"part": f"{NAME}-lightbar", "axis": HINGE, "angles": list(range(0, 71, 5)),
                   "ignore": finger_region(click, clearance)}
    return model
