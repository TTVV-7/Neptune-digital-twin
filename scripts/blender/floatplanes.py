"""The Vancouver Harbour Flight Centre for City Drive: three long floating docks with berths cut in them, the low glass terminal, two gangways up to the
seawall, and the float planes that fly to Victoria and Nanaimo tied up along the docks.
  python floatplanes.py OUT id [preview]    ( x 9.8 degrees from north; y 0 the water )
The docks' shapes are the open map's; the look is from photos looked at only. The planes' colours are near the real ones, with no names or badges."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
import mathutils.geometry  # noqa: E402
import numpy as np  # noqa: E402
from angkor import Painted  # noqa: E402
from glasstower import Skin, curtain, lid, plain, rect, right, wrap  # noqa: E402
from lib import export, join, mat, reset  # noqa: E402
from mason import shade  # noqa: E402
from mathutils import Vector  # noqa: E402
from painted import look, noise, picture, rgb  # noqa: E402

DECK = 0.75
DOCK = [(40.7, 82.5), (40.6, 67.2), (-44.3, 66.5), (-44.3, 50.0), (-32.2, 12.9), (41.1, 12.9), (41.4, -2.1), (-22.7, -3.0), (-22.7, -6.6), (-21.8, -6.6), (-20.4, -58.2),
        (40.0, -56.4), (40.6, -72.0), (-73.3, -75.4), (-73.5, -71.1), (-58.3, -70.8), (-58.7, -63.6), (-73.8, -64.2), (-73.8, -59.7), (-59.2, -59.3), (-59.7, -48.4),
        (-44.6, -47.9), (-44.7, -38.6), (-35.2, -38.7), (-34.9, -53.2), (-34.3, -53.2), (-34.1, -58.3), (-25.3, -58.0), (-26.5, -6.8), (-24.9, -6.7), (-24.9, -3.0),
        (-31.9, -3.2), (-51.0, 40.7), (-50.5, 78.8), (-62.6, 78.9), (-63.0, 82.0), (-47.3, 82.1)]
BERTHS = [((29.8, -68), (36.6, -61)), ((12, -68.2), (25.4, -61.8)), ((-4, -68.8), (7.8, -62.3)), ((-19.4, -69.1), (-8.2, -62.7)), ((-38, -69.7), (-24.2, -63.4)),
          ((-53.1, -70.2), (-42.2, -63.9)), ((24.6, 0.9), (38, 9.5)), ((8.1, 0.5), (21.4, 9.3)), ((-8.8, 0.5), (4.6, 9.2)), ((-29.5, 0.4), (-12.2, 9.1)),
          ((24.6, 70.3), (37.5, 79)), ((8.1, 70.2), (21.1, 79)), ((-8.4, 70.2), (4.6, 78.9)), ((-24.9, 70), (-11.8, 78.9)), ((-44, 70), (-28.4, 78.9))]


def boards():
    """Grey deck boards, 4 m of them, run lengthways, some newer."""
    rnd = np.random.default_rng(5)
    y, x = np.mgrid[0:512, 0:512]
    n = 24
    own = rnd.uniform(0.82, 1.12, (n, 2))[(y * n) // 512, ((x + (y * n) // 512 * 137) % 512) // 256]
    c = rgb(0xa89f90) * (own * (1 + 0.10 * noise((512, 512), 2, 40, rnd)))[..., None]
    c[((y * n) % 512) < 40] *= 0.55
    return picture("flt_boards", np.clip(c, 0, 1), 0.95)


def loft(k, m, at, rows, arc=None, angle=50):
    """A body through rounded-square sections ( u along, half its width, foot, top, squareness ); `arc` the part of each, in turns from its top."""
    a0, a1, n = arc or (0.0, 1.0, 14)
    g = []
    for u, w, y0, y1, e in rows:
        row = []
        for i in range(n + (1 if arc else 0)):
            t = math.tau * (a0 + (a1 - a0) * i / n)
            s, c = math.sin(t), math.cos(t)
            p = 2 / e
            row.append(at(u, w * math.copysign(abs(s) ** p, s), (y0 + y1) / 2 + (y1 - y0) / 2 * math.copysign(abs(c) ** p, c)))
        g.append(row)
    k.grid(m, g, closed=not arc, angle=angle)


def foil(k, m, at, sections, up=False):
    """A wing through sections ( v across, its front edge u, chord, height y, thickness )."""
    shape = [(0, 0.0), (0.04, 0.45), (0.25, 1.0), (0.6, 0.7), (1.0, 0.06), (0.6, -0.25), (0.25, -0.38), (0.04, -0.3)]
    g = []
    for v, u, chord, y, thick in sections:
        g.append([(at(u - f * chord, v, y + h * thick) if not up else at(u - f * chord, h * thick, y)) for f, h in shape])
    k.grid(m, g, closed=True, angle=50, caps=True)


def plane(k, p, x, z, turn, kind="otter", top="white", low="navy", stripe="gold"):
    """A float plane at ( x, z ) on the water, nosed `turn` degrees round from x+ toward z+."""
    a, size = math.radians(turn), 0.88 if kind == "beaver" else 1.0
    c, s = math.cos(a), math.sin(a)

    def at(u, v, y):
        u, v, y = u * size, v * size, y * size
        return (x + c * u - s * v, y, z + s * u + c * v)

    twin = kind == "twin"
    if twin:
        body = [(7.3, .10, 3.0, 3.2, 2), (6.6, .42, 2.7, 3.45, 2.3), (5.2, .72, 2.35, 3.75, 2.8), (4.4, .82, 2.25, 4.45, 3), (3.4, .85, 2.2, 4.6, 3.4),
                (-2.4, .85, 2.2, 4.6, 3.4), (-5.0, .62, 2.8, 4.55, 3), (-7.6, .22, 3.7, 4.5, 2.4), (-8.2, .06, 4.0, 4.45, 2)]
    else:
        body = [(4.85, .40, 2.45, 3.3, 2.2), (4.5, .52, 2.25, 3.45, 2.3), (3.2, .62, 2.12, 3.58, 2.5), (2.35, .74, 2.02, 3.72, 2.8), (1.5, .8, 1.95, 4.38, 3),
                (-1.8, .8, 1.95, 4.42, 3.2), (-3.8, .58, 2.35, 4.25, 3), (-6.2, .24, 3.05, 4.02, 2.4), (-6.9, .06, 3.35, 3.9, 2)]
    loft(k, p[top], at, body, (-0.27, 0.27, 9))
    loft(k, p[stripe], at, body, (0.27, 0.31, 1)), loft(k, p[stripe], at, body, (0.69, 0.73, 1))
    loft(k, p[low], at, body, (0.31, 0.69, 6))
    nose = body[0][0]
    k.poly(p[top], *[at(nose, body[0][1] * math.sin(t), (body[0][2] + body[0][3]) / 2 + (body[0][3] - body[0][2]) / 2 * math.cos(t)) for t in np.arange(8) * math.tau / 8])
    # windows: a windscreen of two panes, side ones, a door
    u0, u1, y0, y1 = (5.15, 4.42, 3.74, 4.36) if twin else (2.36, 1.62, 3.72, 4.26)
    for e in (-1, 1):
        q = [at(u0 + .05, e * .03, y0 + .02), at(u0 + .02, e * .56, y0 - .02), at(u1 + .05, e * .62, y1), at(u1 + .06, e * .03, y1 + .08)]
        k.poly(p["glass"], *(q if e > 0 else q[::-1]))
        for i in range(7 if twin else 5):
            u = (3.6 if twin else 1.25) - i * (0.92 if twin else 0.78)
            q = [at(u, e * .83, 3.42), at(u - .52, e * .83, 3.42), at(u - .52, e * .805, 3.98), at(u - (.12 if i else -.02), e * .805, 3.98)]
            q = [(at(w0, v0 * (1.035 if twin else 0.985), h0)) for w0, v0, h0 in ((u, e * .85, 3.4), (u - .52, e * .85, 3.4), (u - .52, e * .83, 3.98), (u - .1, e * .83, 3.98))]
            k.poly(p["glass"], *(q if e < 0 else q[::-1]))
    # the high wing with its tips and struts
    span, chord, lead, wy = (9.9, 1.98, 1.35, 4.62) if twin else (8.8, 1.95, 1.45, 4.42)
    foil(k, p[top], at, [(v, lead, chord, wy, .17) for v in (-span + 1.3, 0, span - 1.3)])
    for e in (-1, 1):
        foil(k, p[stripe], at, [(e * v, lead - d, chord - 1.6 * d, wy + .01, .17 - .05 * d) for v, d in ((span - 1.3, 0), (span - .4, .05), (span, .45))][::e])
        k.pipe(p["steel"], [at(.75, e * .8, 2.35 if not twin else 2.5), at(.55, e * 4.3, wy - .03)], .075, 5)
        if twin:
            loft(k, p[low], lambda u, v, y, e=e: at(u, v + e * 2.85, y), [(3.35, .2, 4.3, 4.7, 2), (3.0, .34, 4.12, 4.78, 2.4), (1.2, .36, 4.1, 4.85, 2.4), (-.9, .1, 4.5, 4.75, 2)])
        # the floats: a sharp keel, a step, a turned-up bow
        g = []
        for u, w, t, d in ((5.0, .05, .95, .85), (4.5, .3, .98, .45), (3.4, .42, .98, .05), (1.5, .45, .95, -.2), (-.4, .45, .92, -.22), (-.45, .44, .92, -.06), (-3.0, .34, .85, .05), (-5.0, .12, .75, .4)):
            q = e * 1.95
            g.append([at(u, q - w, t - .12), at(u, q - w * .7, t), at(u, q + w * .7, t), at(u, q + w, t - .12), at(u, q + w, (t + d) / 2), at(u, q, d), at(u, q - w, (t + d) / 2)])
        k.grid(p["float"], g, closed=True, angle=40, caps=True)
        k.poly(p["deck"], *[at(u, e * 1.95 + v, .985) for u, v in ((2.6, .25), (2.6, -.25), (-2.2, -.22), (-2.2, .22))])
        for u in (1.9, -1.3):
            k.pipe(p["steel"], [at(u, e * 1.95, .9), at(u - .1, e * .62, 2.25)], .06, 5)
            k.pipe(p["steel"], [at(u, e * 1.95, .95), at(u, 0, .98)], .05, 4)
        k.pipe(p["steel"], [at(1.9, e * 1.95, .9), at(-1.2, e * .62, 2.25)], .045, 4)
        k.poly(p[low], *[at(-5.0, e * 1.95, y) if j else at(-5.35, e * 1.95, y) for j, y in ((1, .2), (0, .15), (0, .75), (1, .75))])
    # the tail
    tu, ty = (-7.0, 6.35) if twin else (-5.55, 3.86)
    foil(k, p[top], at, [(-3.1, tu - .35, .95, ty, .07), (-2.4, tu - .1, 1.3, ty, .09), (0, tu, 1.5, ty, .1), (2.4, tu - .1, 1.3, ty, .09), (3.1, tu - .35, .95, ty, .07)])
    f0, fy = (-5.6, 4.3) if twin else (-4.7, 3.8)
    foil(k, p[low], at, [(0, f0, 2.55, fy, .10), (0, f0 - .75, 1.85, fy + 1.0, .09), (0, f0 - 1.2, 1.4, fy + 1.9, .07), (0, f0 - 1.45, .95, fy + 2.35, .05)], True)
    for v in (-.13, .13):
        q = [at(f0 - 1.05, v, fy + 1.15), at(f0 - 2.4, v, fy + 1.15), at(f0 - 2.45, v, fy + 1.45), at(f0 - 1.2, v, fy + 1.45)]
        k.poly(p[stripe], *(q if v > 0 else q[::-1]))
    # propellers
    for hub, v, y in (((3.5, -2.85, 4.5), (3.5, 2.85, 4.5)) if twin else ((5.0, 0, 2.88),)):
        k.pipe(p["steel"], [at(hub - .15, v, y), at(hub + .1, v, y), at(hub + .4, v, y)], [.2, .17, .03], 8)
        for i in range(3):
            t = math.tau * i / 3 + x
            q = [at(hub + d, v + r * math.cos(t) + w * math.sin(t), y + r * math.sin(t) - w * math.cos(t)) for r, w, d in ((.1, -.07, 0), (.9, -.12, .03), (1.3, -.08, .02), (1.3, .08, 0), (.9, .12, 0), (.1, .07, .04))]
            k.poly(p["dark"], *q), k.poly(p["dark"], *q[::-1])


def lattice(k, red, white, x, z, h, w=0.9):
    """A little radio mast in red and white."""
    n = 7
    for j in range(n):
        m, y0, y1 = (red, white)[j % 2], DECK + h * j / n, DECK + h * (j + 1) / n
        c = [(x + w * f / 2, z + w * g / 2) for f, g in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
        for i in range(4):
            a, b = c[i], c[(i + 1) % 4]
            k.pipe(m, [(a[0], y0, a[1]), (a[0], y1, a[1])], .05, 4)
            k.pipe(m, [(a[0], y0, a[1]), (b[0], y1, b[1])], .03, 3)
            k.pipe(m, [(a[0], y1, a[1]), (b[0], y1, b[1])], .03, 3)
    k.pipe(white, [(x, DECK + h, z), (x, DECK + h + 3, z)], .03, 4)


def gangway(k, p, a, b, y0, y1, w=2.2):
    """A sloping bridge with trussed sides under a clear roof."""
    a, b = np.array(a, float), np.array(b, float)
    t = (b - a) / np.linalg.norm(b - a)
    s = np.array((-t[1], t[0])) * w / 2
    P = lambda f, e, h: (*(a + (b - a) * f + s * e)[:1], y0 + (y1 - y0) * f + h, (a + (b - a) * f + s * e)[1])  # noqa: E731
    for h, turn in ((0.12, 0), (0.0, 1)):
        q = [P(0, -1, h), P(0, 1, h), P(1, 1, h), P(1, -1, h)]
        k.poly(p["deck"], *(q if turn else q[::-1])), k.poly(p["deck"], *(q[::-1] if turn else q))
    n = max(4, int(np.linalg.norm(b - a) / 2.4))
    for e in (-1, 1):
        for h in (0.0, 1.15, 2.6):
            k.pipe(p["white"], [P(0, e, h), P(1, e, h)], .07, 4)
        for i in range(n + 1):
            k.pipe(p["white"], [P(i / n, e, 0), P(i / n, e, 2.6)], .05, 4)
            if i < n:
                k.pipe(p["white"], [P(i / n, e, 0 if i % 2 else 1.15), P((i + 1) / n, e, 1.15 if i % 2 else 0)], .035, 3)
    q = [P(0, -1.15, 2.68), P(0, 1.15, 2.68), P(1, 1.15, 2.68), P(1, -1.15, 2.68)]
    k.poly(p["pane"], *q), k.poly(p["pane"], *q[::-1])


def build(name, lands=((-56.6, -13.6, 6.9), (-58.8, 59.4, 2.3))):
    k, rnd = Painted(), np.random.default_rng(14)
    wood, side = Skin(boards(), 4.0), Skin(plain("flt_side", 0x4a443d, 0.95, 0.1), 3.0)
    wall = Skin(curtain("flt_wall", 0xa9c0c6, 0x7f999f, 0xe6e8e6, 1, 5, 0xe6e8e6, 0.16, 0.05, 0.08, lamps=0.35, seed=91), 1.0)
    pale = Skin(plain("flt_pale", 0xe3e4e0, 0.6), 4.0)
    p = {n: mat("flt_" + n, c, r, m) for n, c, r, m in (("white", 0xf1f2f0, .35, .05), ("navy", 0x1f3565, .35, .05), ("gold", 0xe9b632, .4, .05), ("red", 0xb8322a, .4, .05), ("teal", 0x2b7f86, .4, .05),
                                                       ("float", 0xd3d7d9, .4, .2), ("steel", 0x9aa1a6, .45, .5), ("dark", 0x24272a, .5, 0), ("glass", 0x3a4a55, .15, .1), ("deck", 0x84878a, .9, 0),
                                                       ("pane", 0xbfd2d6, .2, 0), ("blue", 0x3f78b5, .5, 0), ("orange", 0xe2742a, .6, 0), ("lamp", 0xfff0cc, .4, 0))}
    # the docks, their berths open to the water
    rings = [DOCK] + [rect(a[0], b[0], a[1], b[1]) for a, b in BERTHS]
    flat = [q for r in rings for q in r]
    for tri in mathutils.geometry.tessellate_polygon([[Vector((x, z, 0)) for x, z in r] for r in rings]):
        q = [flat[i] for i in tri]
        turn = (q[1][0] - q[0][0]) * (q[2][1] - q[0][1]) - (q[2][0] - q[0][0]) * (q[1][1] - q[0][1])
        if abs(turn) > 1e-6:
            wood.poly(*[(x, DECK, z) for x, z in (q[::-1] if turn > 0 else q)])
    for i, r in enumerate(rings):
        r = right(r) if i == 0 else right(r)[::-1]
        wrap(side, r, r, -0.5, DECK, 3, 3)
        for a, b in zip(r, r[1:] + r[:1]):                     # a timber along the edge, striped where planes come in
            L = math.dist(a, b)
            if L < 6:
                continue
            n = int(L / 1.6) if i == 0 else 1
            for j in range(n):
                q0, q1 = [(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f) for f in (j / n, (j + 1) / n)]
                k.pipe(p["gold" if i == 0 and j % 2 else "dark"], [(q0[0], DECK + .1, q0[1]), (q1[0], DECK + .1, q1[1])], .13, 4)
    # the terminal
    house = right(rect(-56.0, -42.6, -58.0, -50.2))
    wrap(wall, house, house, DECK, 4.6, 6.7, 3.85)
    roof = right(rect(-57.2, -40.0, -59.0, -48.8))
    wrap(pale, roof, roof, 4.6, 5.1, 4, 4), lid(pale, roof, 5.1), lid(pale, roof, 4.6, False)
    k.box(p["steel"], (3, 1.1, 2), (-52, 5.1, -54)), k.box(p["steel"], (1.6, .8, 1.6), (-46.5, 5.1, -55.5))
    for x, z in ((-40.4, -49.2), (-40.4, -54), (-40.4, -58.6)):
        k.pipe(p["white"], [(x, DECK, z), (x, 4.6, z)], .09, 6)
    # small sheds, crates, carts and lamps along the docks
    for x, z, w, d, c in ((-36, 6, 7, 3.2, "white"), (-46, 62, 3.4, 8, "white"), (-29, -61, 5, 2.4, "white"), (22.9, 5, 1.8, 5, "white"), (-26.6, 74, 2, 5.6, "white"), (6.4, 74.5, 1.6, 5, "navy")):
        k.box(p[c], (w, 2.6, d), (x, DECK, z)), k.box(p["steel"], (w + .5, .16, d + .5), (x, DECK + 2.6, z))
        k.box(p["glass"], (w * .5, 1.0, d + .06), (x, DECK + 1.2, z)), k.box(p["glass"], (w + .06, 1.0, d * .4), (x, DECK + 1.2, z))
    lines = [(-59.2, 34), (10.9, 34), (-1.0, 36), (68.6, 36), (80.6, 34)]
    for z, end in lines:
        for x in np.arange(-26, end, 8.7):
            x += rnd.uniform(-1.6, 1.6)
            what = rnd.integers(5)
            c = ("blue", "gold", "red", "teal", "orange")[rnd.integers(5)]
            if what == 0:
                k.box(p[c], (1.5, .9, .8), (x, DECK, z)), k.box(p["dark"], (1.6, .1, .9), (x, DECK + .9, z))
            elif what == 1:                                    # a baggage cart
                k.box(p["steel"], (1.9, .12, 1.0), (x, DECK + .42, z))
                for e in (-.7, .7):
                    k.pipe(p["dark"], [(x + e, DECK + .2, z - .5), (x + e, DECK + .2, z + .5)], .2, 8)
                for e, g in ((-.5, .5), (.1, .7), (.6, .45)):
                    k.box(p[("navy", "red", "dark")[int(g * 10) % 3]], (.45, g, .7), (x + e, DECK + .54, z))
            elif what == 2:                                    # a fuel hose stand
                k.box(p["red"], (.7, 1.5, .6), (x, DECK, z)), k.box(p["white"], (.72, .4, .62), (x, DECK + .95, z))
            elif what == 3:
                for e in (0, .7, 1.4):
                    k.pipe(p[c], [(x + e, DECK, z), (x + e, DECK + .9, z)], .29, 9)
            else:
                k.box(p["white"], (.3, 1.1, .3), (x, DECK, z)), k.ball(p["orange"], .3, (x, DECK + 1.2, z), (1, 1, .4), 8, 5)
        for x in np.arange(-22, end, 17.0):
            k.pipe(p["steel"], [(x, DECK, z + .5), (x, DECK + 2.9, z + .5)], .05, 5)
            k.ball(p["lamp"], .16, (x, DECK + 3.0, z + .5), (1, 1, 1), 7, 5)
    lattice(k, p["red"], p["white"], 39.2, 4.5, 11.0)
    k.pipe(p["steel"], [(38.8, DECK, 81.0), (38.8, DECK + 6, 81.0)], .06, 5)
    for i in range(4):                                         # the windsock
        k.pipe(p[("orange", "white")[i % 2]], [(38.8 + .7 * i, DECK + 5.8 - .08 * i, 81.0 + .3 * i), (39.5 + .7 * i, DECK + 5.72 - .08 * i, 81.3 + .3 * i)], [.34 - .06 * i, .28 - .06 * i], 8)
    for x, z in ((40.9, -64), (41.3, 5.5), (40.8, 75), (-73.5, -62), (-62.8, 80.4), (-20.5, -30), (-27, -32), (-45, 58)):
        k.pipe(p["dark"], [(x + .5, -1, z), (x + .5, 5.4, z)], .3, 8), k.pipe(p["white"], [(x + .5, 5.4, z), (x + .5, 5.9, z)], [.32, .04], 8)
    starts = ((-41.3, -44.0), (-47.0, 37.6))
    for (x, z), (u, v, y) in zip(starts, lands):
        gangway(k, p, (x, z), (u, v), DECK, y)
    q = right([(-57.0, 57.2), (-66.5, 57.0), (-66.5, 66.5), (-56.4, 65.5)])      # the landing at the seawall's foot
    wrap(side, q, q, -3, 2.35, 3, 3), lid(pale, q, 2.35)
    q = right([(-54.2, -15.4), (-58.0, -17.0), (-60.4, -11.0), (-56.6, -9.6)])
    wrap(side, q, q, 0, 6.95, 3, 3), lid(pale, q, 6.95)
    # and the planes, along both sides of the docks
    J = 3.25
    for x, z, turn, kind, top, low, stripe in ((29, -72.3 - J, 178, "otter", "white", "navy", "gold"), (8, -73 - J, 2, "otter", "white", "navy", "gold"), (-14, -73.6 - J, 181, "beaver", "gold", "navy", "white"),
                                               (-38, -74.4 - J, -2, "twin", "white", "navy", "gold"), (30, -56.6 + J, 183, "otter", "white", "navy", "gold"), (8, -57.3 + J, 1, "beaver", "white", "teal", "teal"),
                                               (29, -2.2 - J, -1, "otter", "white", "navy", "gold"), (4, -2.6 - J, 180, "otter", "white", "red", "red"), (31, 12.9 + J, 181, "twin", "white", "navy", "gold"),
                                               (6, 12.9 + J, 2, "beaver", "white", "navy", "gold"), (-17, 12.9 + J, 179, "otter", "gold", "navy", "white"), (26, 67.1 - J, 0, "otter", "white", "navy", "gold"),
                                               (-4, 66.9 - J, 182, "otter", "white", "teal", "teal"), (22, 82.4 + J, 178, "beaver", "white", "red", "red"), (-10, 82.2 + J, 1, "otter", "white", "navy", "gold")):
        plane(k, p, x, z, turn, kind, top, low, stripe)
    o = join([s.solid("flt" + str(i)) for i, s in enumerate((wood, side, wall, pale))] + [k.node(name + "-kit", 0.01, 1.0, 1, ground=False)], name)
    shade(o, 3.0, 0.6, 10, False)
    return o


if __name__ == "__main__":
    folder, name = sys.argv[1], sys.argv[2]
    reset()
    export(os.path.join(folder, name + ".glb"), [build(name)])
    if len(sys.argv) > 3:
        look(sys.argv[3], (0, 0, 5), 190, ((60, 28), (200, 20)), 900)
        look(sys.argv[3] + "-low", (20, 2, -68), 38, ((140, 14), (215, 8)), 900)
        look(sys.argv[3] + "-top", (29, 2, 14), 20, ((25, 15), (120, 20)), 900)
