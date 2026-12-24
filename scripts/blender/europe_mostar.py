"""City Drive's Mostar: the Old Bridge of 1566 (built again in 2004) between its two towers, and the mosque on the river below it.

A model's x runs along its `heading`, z to the right of that, y up, metres; y 0 is the river for the bridge.
"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from europe_bridges import level, run  # noqa: E402
from europe_neva import spread  # noqa: E402
from europe_south import lead_dome, minaret  # noqa: E402
from lib import export, mat, reset  # noqa: E402
from mason import TAU, Kit, around, mix  # noqa: E402
from paris import facing  # noqa: E402

STREET = 13.0      # the town stands this high over the river ( regions.js's `bank` )


def stones():
    return {
        "rubble": mat("mo_rubble", 0xBDB4A2, 0.96), "worn": mat("mo_rubble2", 0xA8A08F, 0.97), "ashlar": mat("mo_stone", 0xD3CAB6, 0.93), "ring": mat("mo_quoin", 0xDDD4C0, 0.92),
        "slab": mat("mo_slate", 0x9A958B, 0.95), "white": mat("mo_white", 0xECE7DB, 0.92), "wood": mat("mo_wood", 0x4B3526, 0.9), "dark": mat("mo_dark", 0x24211E, 0.95),
        "iron": mat("mo_iron", 0x2A2C2E, 0.6, 0.4), "walk": mat("mo_walk", 0xB9B09E, 0.95), "rock": mat("mo_rock", 0x9E988A, 0.98),
    }


class Town:
    """Rubble houses under stone slabs."""

    def __init__(self):
        self.k, self.m = Kit(), stones()

    def body(self, m, pts, y0, y1, batter=0.0, step=3.2):
        """Walls round a plan ( points anticlockwise from above, x to z ), cut in squares, their feet spread by `batter`."""
        k = self.k
        cx, cz = sum(p[0] for p in pts) / len(pts), sum(p[1] for p in pts) / len(pts)
        n = max(1, round((y1 - y0) / 4))
        ring = []
        for a, b in zip(pts, pts[1:] + pts[:1]):
            c = max(1, round(math.dist(a, b) / step))
            ring += [(mix(a[0], b[0], i / c), mix(a[1], b[1], i / c)) for i in range(c)]
        rows = []
        for j in range(n + 1):
            f = batter * (1 - j / n) ** 1.6
            rows.append([(x + (x - cx) / max(0.1, math.hypot(x - cx, z - cz)) * f, mix(y0, y1, j / n), z + (z - cz) / max(0.1, math.hypot(x - cx, z - cz)) * f) for x, z in ring])
        k.grid(m, rows, True, 35)

    def slabs(self, pts, y, top, over=0.45, ridge=0.0, m=None):
        """A hipped roof of stone slabs over a plan, in courses that step a little; ridge: 0 for a point, else how much of the plan's length."""
        k, m = self.k, m or self.m["slab"]
        cx, cz = sum(p[0] for p in pts) / len(pts), sum(p[1] for p in pts) / len(pts)
        long = max(range(len(pts)), key=lambda i: math.dist(pts[i], pts[(i + 1) % len(pts)]))
        a, b = pts[long], pts[(long + 1) % len(pts)]
        q = math.dist(a, b)
        ux, uz = (b[0] - a[0]) / q, (b[1] - a[1]) / q

        def to(p, f):      # toward the ridge
            s = max(-ridge * q / 2, min(ridge * q / 2, (p[0] - cx) * ux + (p[1] - cz) * uz))
            return (mix(p[0], cx + ux * s, f), mix(p[1], cz + uz * s, f))
        out = []
        for p in pts:
            d = math.hypot(p[0] - cx, p[1] - cz)
            out.append((p[0] + (p[0] - cx) / d * over * 1.3, p[1] + (p[1] - cz) / d * over * 1.3))
        n = max(3, round((top - y) / 0.42))
        rows = [[(p[0], y - 0.05, p[1]) for p in pts]]
        for i in range(n):
            f0, f1 = i / n, (i + 1) / n
            for f, lift in ((f0, 0.13), (f1, 0.0)):
                rows.append([(to(p, f)[0], mix(y, top, f) + lift, to(p, f)[1]) for p in out])
        k.grid(m, rows, True, 12)

    def openings(self, F, y, at, w=0.8, h=1.05, frame=None):
        """Small square windows with a pale stone round each."""
        k = self.k
        for s in at:
            for a, b, c, e in ((-w / 2 - 0.16, 0, 0.16, h), (w / 2, 0, 0.16, h), (-w / 2 - 0.22, -0.17, w + 0.44, 0.17), (-w / 2 - 0.22, h, w + 0.44, 0.2)):
                k.box(frame or self.m["ring"], (c, e, 0.14), (s + a + c / 2, y + b, 0.04), F)
            k.poly(self.m["dark"], F(s - w / 2, y, 0.03), F(s + w / 2, y, 0.03), F(s + w / 2, y + h, 0.03), F(s - w / 2, y + h, 0.03))
            k.box(self.m["iron"], (0.05, h, 0.05), (s, y, 0.05), F)
            k.box(self.m["iron"], (w, 0.05, 0.05), (s, y + h / 2, 0.05), F)

    def house(self, x0, z0, x1, z1, y0, y1, top, rows=(), ridge=0.4, m=None, over=0.45):
        """A box of a house: rows of windows ( side, height, how many )."""
        pts = [(x0, z0), (x1, z0), (x1, z1), (x0, z1)]
        self.body(m or self.m["rubble"], pts, y0, y1)
        self.slabs(pts, y1, top, over, ridge)
        cx, cz = (x0 + x1) / 2, (z0 + z1) / 2
        sides = {"e": (facing(x1, cz, 1, 0), z1 - z0), "w": (facing(x0, cz, -1, 0), z1 - z0), "s": (facing(cx, z1, 0, 1), x1 - x0), "n": (facing(cx, z0, 0, -1), x1 - x0)}
        for side, y, n in rows:
            F, w = sides[side]
            self.openings(F, y, [w * ((i + 0.5) / n - 0.5) for i in range(n)])


def old_bridge():
    """Stari Most: one arch of pale stone 29 m wide, a deck that climbs to a blunt point, the towers and houses at its ends."""
    t = Town()
    k, m = t.k, t.m
    rnd = random.Random(1566)
    W, S, FOOT = 2.25, 13.3, 3.4
    at = level(14.6, 16.9, 13.3, 13.3, 1.35)
    crown = at(0) - 1.35
    rise = crown - FOOT
    r = (S * S + rise * rise) / (2 * rise)
    turn = math.asin(min(1, S / r))
    curve = [(r * math.sin(mix(-turn, turn, i / 32)), crown - r + r * math.cos(mix(-turn, turn, i / 32))) for i in range(33)]
    out = lambda e: [(x * (r + e) / r, (y - crown + r) * (r + e) / r + crown - r) for x, y in curve]  # noqa: E731
    k.grid(m["ashlar"], [[(x, y, z) for x, y in curve] for z in (-W, -W / 3, W / 3, W)], angle=40)
    xs = run(-16.5, 16.5, 1.1)
    for sg in (-1, 1):
        z = sg * W
        deck = lambda x: at(max(-14.6, min(14.6, x))) - 0.12  # noqa: E731
        face = [[(x, y, z) for x, y in curve]]
        for f in (0.33, 0.67, 1):
            face.append([(x, mix(y, max(y, deck(x)), f), z) for x, y in curve])
        k.grid(m["ashlar"], face, angle=20)
        # The voussoirs, stone by stone, and the two mouldings over them.
        a, b = curve, out(0.78)
        for i in range(32):
            p, q = (0.04, 0.03) if i % 2 else (0.075, 0.03)
            k.poly(m["ring"], *[(x, y, z + sg * p) for x, y in (a[i], a[i + 1], b[i + 1], b[i])])
        k.grid(m["ring"], [[(x, y, z + sg * d) for x, y in c] for c, d in ((a, 0), (a, 0.05))], angle=30)
        k.grid(m["ring"], [[(x, min(y, deck(x) - 0.05), z + sg * d) for x, y in c] for c, d in ((out(0.76), 0.03), (out(0.78), 0.2), (out(0.98), 0.27), (out(1.06), 0.27), (out(1.1), 0.0))], angle=25)
        # The deck's long slab, a kerb on it, iron rails between spiked posts.
        k.grid(m["ring"], [[(x, deck(x) + h, z + sg * d) for x in xs] for h, d in ((-0.38, 0.0), (-0.3, 0.2), (0.12, 0.24), (0.52, 0.2), (0.52, -0.2), (0.1, -0.2))], angle=25)
        posts = run(-16, 16, 2.0)
        for x in posts:
            k.pipe(m["iron"], [(x, deck(x) + 0.4, z), (x, deck(x) + 1.55, z), (x, deck(x) + 1.8, z)], [0.045, 0.045, 0.01], 4)
        for h in (0.85, 1.35):
            k.pipe(m["iron"], [(x, deck(x) + h, z) for x in xs[::2]], 0.028, 3, caps=False)
    k.grid(m["walk"], [[(x, deck(x) - 0.12, z) for x in xs] for z in (-W, W)], angle=20)
    for e in (-1, 1):      # the piers the arch springs from, a string round them
        k.box(m["ashlar"], (3.4, FOOT + 3.0, 2 * W + 0.5), (e * (S + 1.62), -3, 0))
        k.box(m["ring"], (3.7, 0.3, 2 * W + 0.8), (e * (S + 1.7), FOOT - 0.15, 0))
        k.box(m["ashlar"], (3.0, STREET - FOOT - 0.4, 2 * W), (e * (S + 1.9), FOOT, 0))

    # The great walls the bridge stands between, and the town on them.
    def bastion(x0, z0, x1, z1, top, wall=0.75):
        pts = [(x0, z0), (x1, z0), (x1, z1), (x0, z1)]
        t.body(m["worn"], pts, -3, FOOT + 0.6, 0.9)
        t.body(m["rubble"], pts, FOOT + 0.6, top, 0.25)
        k.poly(m["walk"], *[(x, top - wall, z) for x, z in pts])
        for (a, b), (c, d) in zip(pts, pts[1:] + pts[:1]):
            long = math.dist((a, b), (c, d))
            nx, nz = (d - b) / long, -(c - a) / long
            F = facing((a + c) / 2, (b + d) / 2, nx, nz)
            k.box(m["ring"], (long + 0.1, 0.16, 0.5), (0, top, -0.2), F)
    bastion(12.6, 2.6, 21.2, 9.4, 13.9)
    bastion(12.9, -13.0, 18.6, -5.4, 13.9)
    t.body(m["rubble"], [(12.9, -5.4), (17.0, -5.4), (17.0, -2.4), (12.9, -2.4)], -3, 13.05, 0.3)
    k.poly(m["walk"], (12.9, 13.05, -5.4), (17.0, 13.05, -5.4), (17.0, 13.05, -2.4), (12.9, 13.05, -2.4))
    bastion(-29.5, -11.0, -13.3, -2.6, 13.9)
    bastion(-24.5, 14.4, -13.1, 19.4, 13.7)
    t.body(m["rubble"], [(-17.2, 2.6), (-13.2, 2.6), (-13.2, 14.4), (-17.2, 14.4)], -3, 13.1, 0.3)
    k.poly(m["walk"], (-17.2, 13.1, 2.6), (-13.2, 13.1, 2.6), (-13.2, 13.1, 14.4), (-17.2, 13.1, 14.4))
    # East, below the road: the guard's little house on the corner, two taller ones behind it on the wall.
    t.house(13.4, 3.4, 20.6, 8.8, 13.0, 17.3, 19.3, (("s", 14.9, 2), ("w", 14.9, 1), ("n", 14.6, 2)), 0.35)
    t.body(m["worn"], [(20.6, 2.2), (31.5, 2.2), (31.5, 11.6), (20.6, 11.6)], -3, 9, 0.8)
    t.house(20.8, 2.4, 27.2, 10.4, 8.5, 19.6, 22.2, (("s", 11.4, 2), ("s", 15.6, 3), ("w", 17.6, 2), ("n", 14.6, 2), ("n", 17.4, 2)), 0.3)
    t.house(27.2, 3.0, 33.4, 11.4, 8.5, 20.6, 23.2, (("s", 11.4, 2), ("s", 14.4, 2), ("s", 17.8, 3), ("n", 14.6, 1), ("n", 17.8, 2)), 0.3, m["white"])
    # Both towers are round to the country and flat to the bridge. Kula Tara, the powder store, is one tall shaft.
    def dee(flat, cx, cz, q, way, n=10):
        """A plan: a half circle about ( cx, cz ) that looks `way` along x, closed by a flat side at x `flat`."""
        pts = [(cx + way * q * math.sin(math.pi * i / n), cz - way * q * math.cos(math.pi * i / n)) for i in range(n + 1)]
        return pts + [(flat, cz + way * q), (flat, cz - way * q)]
    tara = dee(33.8, 40.8, 3.0, 7.4, 1)
    t.body(m["rubble"], tara, 7.5, 31.0, 0.35)
    t.slabs(tara, 31.0, 33.2, 0.4)
    t.openings(facing(33.8, 3.0, -1, 0), 28.4, [-4.8, -1.6, 1.6, 4.8], 0.7, 1.0)
    t.openings(facing(33.8, 3.0, -1, 0), 24.6, [-3.0, 3.0], 0.6, 0.9)
    for i in range(5):
        a = math.pi * (i + 0.5) / 5
        t.openings(facing(40.8 + 7.4 * math.sin(a), 3.0 - 7.4 * math.cos(a), math.sin(a), -math.cos(a)), 28.4, [0], 0.7, 1.0)
        if i % 2 == 0:
            t.openings(facing(40.8 + 7.48 * math.sin(a), 3.0 - 7.48 * math.cos(a), math.sin(a), -math.cos(a)), 24.4, [0], 0.6, 0.9)
    k.box(m["rubble"], (0.9, 2.2, 0.9), (38.0, 31.4, 0.4))
    k.box(m["slab"], (1.2, 0.16, 1.2), (38.0, 33.6, 0.4))

    # West: Kula Halebija on its broad foot, the guard house north of the road, the white room over the gate.
    foot, shaft = dee(-27.4, -30.4, -0.8, 7.9, -1), dee(-28.4, -30.6, -0.8, 6.2, -1)
    t.body(m["rubble"], foot, 7.5, 20.8, 0.6)
    k.poly(m["walk"], *[(x, 20.75, z) for x, z in foot])
    t.body(m["rubble"], shaft, 20.6, 28.9, 0.15)
    t.slabs(shaft, 28.9, 31.0, 0.4)
    t.openings(facing(-28.4, -0.8, 1, 0), 26.2, [-4.2, -1.4, 1.4, 4.2], 0.75, 1.05)
    t.openings(facing(-28.4, -0.8, 1, 0), 22.6, [-2.8, 0, 2.8], 0.75, 1.05)
    for i in range(5):
        a = math.pi * (i + 0.5) / 5
        for y, some in ((26.2, True), (22.4, i % 2 == 0)):
            if some:
                t.openings(facing(-30.6 - 6.22 * math.sin(a), -0.8 + 6.22 * math.cos(a), -math.sin(a), math.cos(a)), y, [0], 0.75, 1.05)
    k.box(m["rubble"], (0.8, 1.9, 0.8), (-30.4, 29.9, -5.0))
    k.box(m["slab"], (1.1, 0.16, 1.1), (-30.4, 31.8, -5.0))
    t.house(-27.6, -9.4, -17.6, -3.0, 13.0, 17.2, 20.4, (("e", 14.6, 2), ("n", 14.6, 3), ("s", 14.5, 2)), 0.4)
    # The gate: the road turns through it to the south-west; a room of white plaster on beams over the arch.
    a = math.radians(132)
    F = facing(-20.4, 5.4, -math.cos(a), -math.sin(a))      # its front to the bridge
    deep = 4.4
    for d, sg in ((0, 1), (-deep, -1)):
        q = F(0, 0, d)
        G = facing(q[0], q[2], F.n[0] * sg, F.n[1] * sg)
        k.arch(m["rubble"], G, -3.7, 3.7, STREET - 4, STREET + 5.0, 0, 2.5, STREET + 2.4, STREET - 4, deep / 2, 12, (0.42, 0.1), None, inside=m["rubble"], rise=0.95)
    for e in (-1, 1):
        q = F(e * 3.7, 0, -deep / 2)
        G = facing(q[0], q[2], F.t[0] * e, F.t[1] * e)
        k.grid(m["rubble"], [[G(s, y, 0) for s in (-deep / 2, 0, deep / 2)] for y in (STREET - 6, STREET, STREET + 5)], False, 20)
    y0, y1 = STREET + 5.0, STREET + 8.1
    plan = [(-4.3, 0.75), (4.3, 0.75), (4.3, -deep - 0.75), (-4.3, -deep - 0.75)]
    room = [(F(s, 0, d)[0], F(s, 0, d)[2]) for s, d in plan]
    k.poly(m["wood"], *[(x, y0, z) for x, z in room])
    t.body(m["white"], room, y0, y1)
    t.slabs(room, y1, y1 + 2.3, 1.1, 0.25)
    for i, ((p, q), (u, v)) in enumerate(zip(room, room[1:] + room[:1])):
        long = math.dist((p, q), (u, v))
        nx, nz = (v - q) / long, -(u - p) / long
        cx2, cz2 = sum(x for x, _ in room) / 4, sum(z for _, z in room) / 4
        mx, mz = (p + u) / 2, (q + v) / 2
        if (mx - cx2) * nx + (mz - cz2) * nz < 0:
            nx, nz = -nx, -nz
        G = facing(mx, mz, nx, nz)
        k.box(m["wood"], (long + 0.1, 0.3, 0.25), (0, y0, 0.02), G)
        k.box(m["wood"], (long + 0.1, 0.22, 0.2), (0, y1 - 0.22, 0.02), G)
        n = 4 if long > 7 else 3
        for j in range(n):
            s = long * ((j + 0.5) / n - 0.5)
            k.box(m["wood"], (1.15, 1.6, 0.12), (s, y0 + 0.95, 0.03), G)
            k.poly(m["dark"], *[G(s + a_ * 0.42, y0 + 0.95 + b_, 0.1) for a_, b_ in ((-1, 0.15), (1, 0.15), (1, 1.45), (-1, 1.45))])
            k.box(m["wood"], (0.07, 1.4, 0.06), (s, y0 + 1.05, 0.1), G)
        for j in range(n + 1):      # the struts under it
            s = (long - 0.6) * (j / n - 0.5)
            if long > 7:
                k.pipe(m["wood"], [G(s, y0 - 0.9, -0.72), G(s, y0, 0.0)], 0.09, 4)
    # Rocks at the water's edge.
    for x, z, q in ((13.2, 12.4, 2.4), (12.4, 15.6, 1.7), (15.0, 11.2, 1.9), (-13.8, 21.0, 2.2), (-12.4, 23.6, 1.6), (-14.6, -13.4, 2.0), (-13.0, -16.2, 1.5), (13.8, -13.0, 1.8), (12.6, -15.4, 1.3), (-12.2, 14.8, 1.2)):
        k.ball(m["rock"], q, (x, 0.1, z), (rnd.uniform(0.9, 1.35), rnd.uniform(0.4, 0.62), rnd.uniform(0.8, 1.2)), 7, 5)
    return k.node("stari-most", 7.0, 0.5, 12, broad=True)


def koski():
    """The mosque of Koski Mehmed Pasha, 1619: a white cube under one lead dome, a porch of three small ones, a minaret like a pencil. ( x: out of its porch )"""
    k, m = Kit(), stones()
    white, trim, lead, gold = mat("mo_pale", 0xEDE8DC, 0.9), mat("mo_trim", 0xD8D0BE, 0.92), mat("mo_lead", 0x9AA3A8, 0.55, 0.15), mat("mo_gold", 0xC9A24A, 0.4, 0.6)
    pane = mat("mo_pane", 0x323B44, 0.3, 0.25)
    H, Y = 7.2, 9.0
    for F in (facing(H, 0, 1, 0), facing(-H, 0, -1, 0), facing(0, H, 0, 1), facing(0, -H, 0, -1)):
        k.grid(white, [[F(-H + 2 * H * i / 5, y, 0) for i in range(6)] for y in (-1.5, 1.2, 3.8, 6.4, Y)], False, 20)
        k.cornice(trim, F, -H - 0.3, H + 0.3, [(0, Y - 0.45), (0.2, Y - 0.3), (0.38, Y - 0.05), (0.38, Y + 0.12), (0, Y + 0.3)], False)
        if F.n[0] < 0.5:
            for s in (-3.4, 3.4):
                k.box(trim, (1.75, 2.5, 0.16), (s, 1.1, 0.02), F)
                k.poly(pane, F(s - 0.62, 1.35, 0.12), F(s + 0.62, 1.35, 0.12), F(s + 0.62, 3.3, 0.12), F(s - 0.62, 3.3, 0.12))
                for i in (-1, 0, 1):
                    k.box(m["iron"], (0.05, 1.95, 0.05), (s + i * 0.31, 1.35, 0.15), F)
            for s, y, w, h in ((-3.4, 5.0, 0.55, 1.9), (3.4, 5.0, 0.55, 1.9), (0, 5.6, 0.6, 2.1)):
                k.poly(trim, F(s - w - 0.2, y - 0.2, 0.05), F(s + w + 0.2, y - 0.2, 0.05), *[F(s + (w + 0.2) * math.cos(math.pi * i / 8), y + h - w + (w + 0.2) * math.sin(math.pi * i / 8), 0.05) for i in range(9)])
                k.poly(pane, F(s - w, y, 0.1), F(s + w, y, 0.1), *[F(s + w * math.cos(math.pi * i / 8), y + h - w + w * math.sin(math.pi * i / 8), 0.1) for i in range(9)])
    k.poly(lead, (-H - 0.3, Y + 0.3, -H - 0.3), (H + 0.3, Y + 0.3, -H - 0.3), (H + 0.3, Y + 0.3, H + 0.3), (-H - 0.3, Y + 0.3, H + 0.3))
    k.turned(white, [(7.35, Y + 0.2), (7.35, Y + 1.9)], 8, (0, 0, 0), turn=TAU / 16, angle=20)
    k.turned(lead, [(7.6, Y + 1.85), (7.6, Y + 2.0), (6.5, Y + 2.5)], 8, (0, 0, 0), turn=TAU / 16, angle=20)
    lead_dome(k, lead, white, pane, gold, 0, 0, 6.3, Y + 2.3, Y + 10.2, 1.7, 8, segs=28)
    # The porch: four columns, three pointed arches and one at each end, three little domes.
    P, top = 6.2, 6.6
    for z in (-7.0, -2.35, 2.35, 7.0):
        k.turned(trim, [(0.42, -0.4), (0.42, 0.2), (0.27, 0.35), (0.25, 3.2), (0.42, 3.7), (0.42, 3.85)], 10, (H + P - 0.4, 0, z), angle=30)
    F = facing(H + P, 0, 1, 0)
    for z in (-4.67, 0, 4.67):
        s = z * F.t[1]
        k.arch(white, F, s - 2.35, s + 2.35, 3.8, top, s, 1.95, 3.85, 3.8, 0.8, 10, (0.22, 0.05), None, True, trim, 1.1)
    for e in (-1, 1):
        G = facing(H + P / 2, e * 7.35, 0, e)
        k.arch(white, G, -P / 2, P / 2, 3.8, top, 0, 2.5, 3.85, 3.8, 0.7, 10, (0.22, 0.05), None, True, trim, 0.95)
        k.cornice(trim, G, -P / 2, P / 2 + 0.3, [(0, top - 0.3), (0.25, top - 0.1), (0.25, top + 0.1), (0, top + 0.2)], False)
    k.cornice(trim, F, -7.6, 7.6, [(0, top - 0.3), (0.25, top - 0.1), (0.25, top + 0.1), (0, top + 0.2)], False)
    k.poly(lead, (H, top + 0.15, -7.4), (H + P, top + 0.15, -7.4), (H + P, top + 0.15, 7.4), (H, top + 0.15, 7.4))
    for z in (-4.67, 0, 4.67):
        lead_dome(k, lead, white, pane, gold, H + P / 2, z, 2.15, top + 0.1, top + 2.5, 0.35, 0, segs=16)
    D = facing(H, 0, 1, 0)
    k.box(trim, (2.6, 4.3, 0.3), (0, 0, 0.05), D)
    k.box(m["wood"], (1.5, 2.9, 0.12), (0, 0, 0.3), D)
    minaret(k, white, trim, lead, gold, H - 0.8, -H - 1.3, 6.5, 32.0, 1.05, [0.62], 14, 0.17)
    return k.node("koski-mosque", 5.0, 0.4, 12)


BUILD = {"stari-most": old_bridge, "koski-mosque": koski}


if __name__ == "__main__":
    import lib
    out = sys.argv[1]
    for name in sys.argv[2:] or BUILD:
        reset()
        lib._mats.clear()
        random.seed(1240)
        node = BUILD[name]()
        export(os.path.join(out, f"{name}.glb"), [node])
        print("made", name)
