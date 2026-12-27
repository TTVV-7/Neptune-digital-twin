"""Fisherman's Wharf, Victoria, for City Drive: some thirty float homes along three docks, each its own shape and colours, and the food stands on the boardwalk before them.
  python fishwharf.py OUT victoria-float-homes [preview]
x along compass 34 ( out along the docks ), z to the right of that, from 48.4230, -123.3830 ( moved to its middle at the end ); y 0 the water. Metres.
Where each stands and how long and wide it is is the open map's; what they look like is off photos, looked at only: heights are judged from doors and
people. The homes in the outer two rows and the middle one's east side are after photos; the few no photo shows are made up in the same manner. No names."""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
import numpy as np  # noqa: E402
from brickwork import edge  # noqa: E402
from floatplanes import boards as planks  # noqa: E402
from hatley import Skin  # noqa: E402
from lib import export, join, reset  # noqa: E402
from lonsdaleold import Block, shingles  # noqa: E402
from mason import shade  # noqa: E402
from mathutils import Matrix  # noqa: E402
from painted import look, noise, picture, rgb  # noqa: E402
from sulphur import bar  # noqa: E402

DECK = 0.62
PAINTS = dict(navy=0x3f5f98, white=0xeceeed, teal=0x3f87a0, orange=0xf0a04c, sky=0xb4d0e0, lavender=0xcdb4e2, blue=0x5f98dc, green=0x34ad88, lime=0xd0de48, olive=0xb4be66, slate=0x9db4be, red=0xdc3d4c,
              aqua=0x3cb0cc, mist=0xccd4d8, cream=0xf6e6a4, gold=0xf8d63e, black=0x45484d, peri=0x7088d6, grey=0xa9afb2, brown=0x9a6b4a, pine=0x5c8a76, tin=0xa2a7ab, dark=0x5a5e64, snow=0xf2f3f3, crimson=0xd8433f, tan=0xd9c39c)
ORDER = list(PAINTS)


def laps(upright):
    """Every paint in one picture, a column each: lapped boards, 8 to the tile ( 1.5 m ); or upright: boards and battens, a row each, and standing-seam roofs."""
    rnd = np.random.default_rng(4)
    H, N, n = 128, 2048, len(ORDER)                                                          # ( few rows and wide columns: from far off the paints mustn't run together )
    long, col = np.mgrid[0:H, 0:N]
    c = np.array([rgb(PAINTS[q]) for q in ORDER])[np.minimum(col * n // N, n - 1)]
    t = (long % 16 + 0.5) / 16
    c = c * (1 + 0.035 * noise((H, N), 16, 16, rnd))[..., None]
    c = c * (np.where(t < 0.1, 0.72, 1.0) if upright else (1.04 - 0.1 * t) * np.where(t > 0.9, 0.7, 1.0))[..., None]
    if upright:
        c = np.transpose(c, (1, 0, 2))
    return picture("fw_battens" if upright else "fw_laps", np.clip(c, 0, 1), 0.8)


class Paint:
    """One paint of the picture, as a skin: Block's walls and reveals can use it."""

    def __init__(self, sheet, name, upright):
        self.s, self.i, self.up = sheet, ORDER.index(name), upright

    def poly(self, *pts):
        n = len(self.s.at)
        self.s.poly(*pts)
        for j in range(n, len(self.s.at)):
            u, v = self.s.at[j]
            mid = (self.i + 0.5 + 0.12 * math.sin(3 * (u if not self.up else v))) / len(ORDER)
            self.s.at[j] = (u, 1 - mid) if self.up else (mid, v)


def lerp(a, b, t):
    return (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)


class Wharf(Block):
    def __init__(self):
        super().__init__()
        m = self.m
        self.roll = random.Random(5)
        self.lap, self.batten = self.skin(laps(False), 1.5, "laps"), self.skin(laps(True), 3.0, "battens")
        self.shake, self.deck = self.skin(shingles(), 2.4, "shakes"), self.skin(planks(), 4.0, "planks")
        self.cedar = self.skin(self.cedars(), 2.4, "cedar")
        self.white, self.ink, self.post = m("trims", 0xf0f1f0, 0.7), m("ink", 0x36393c, 0.6), m("post", 0x8d7f6c, 0.95)
        self.hull, self.pile = m("hull", 0x3d3f3e, 0.95), m("pile", 0x575350, 0.95)
        self.clear, self.soil = m("clear", 0xb9ccd2, 0.15, 0.1), m("pots", 0xa86a4a, 0.9)
        self.blooms = [m("bloom%d" % i, c, 0.9) for i, c in enumerate((0xe0559a, 0x6aa04e, 0xf0c53a))]
        self.gay = [m("gay%d" % i, c, 0.7) for i, c in enumerate((0xd83a36, 0xf5cc33, 0x3f8fd6, 0xf08a2c))]

    def cedars(self):
        rnd = np.random.default_rng(12)
        y, x = np.mgrid[0:512, 0:512]
        row = y // 40
        along = (x + row * 27) % 512
        c = np.ones((512, 512, 3)) * rgb(0xb07c56) * (1 + rnd.normal(0, 0.12, (13, 16))[row, along // 32])[..., None]
        c *= np.where((y % 40 > 35) | (along % 32 < 2), 0.62, 1.0)[..., None]
        return picture("fw_cedar", np.clip(c, 0, 1), 0.95)

    def paint(self, name):
        """'navy' lapped boards, 'navy|' boards upright, 'cedar' shingles."""
        if name == "cedar":
            return self.cedar
        return Paint(self.batten, name[:-1], True) if name[-1] == "|" else Paint(self.lap, name, False)

    def rail(self, F, s0, s1, y, d, m, kind="bars", high=1.0):
        """A balcony's railing: bars, glass, 'rays' (a sunrise of sticks), or stripes of two paints."""
        k, long = self.k, s1 - s0
        if long < 0.4:
            return
        mid = (s0 + s1) / 2
        k.box(m, (long, 0.07, 0.09), (mid, y + high, d), F)
        n = max(1, round(long / 1.7))
        for i in range(n + 1):
            k.box(m, (0.08, high, 0.08), (s0 + 0.04 + (long - 0.08) * i / n, y, d), F)
        if kind == "glass":
            k.box(self.clear, (long - 0.1, high - 0.2, 0.025), (mid, y + 0.1, d), F)
        elif kind == "stripes":
            n = max(4, round(long / 0.32))
            for i in range(n):
                k.box(self.gay[i % 2], (long / n - 0.012, high - 0.1, 0.05), (s0 + long * (i + 0.5) / n, y + 0.05, d + 0.01), F)
        else:
            k.box(m, (long, 0.06, 0.06), (mid, y + 0.1, d), F)
            if kind == "rays":
                for i in range(n):
                    a = s0 + long * (i + 0.5) / n
                    for q in range(1, 8):
                        t = math.pi * q / 8
                        r = min(0.8 / abs(math.cos(t)) if abs(math.cos(t)) > 0.02 else 9, 0.86 / math.sin(t))
                        bar(k, m, F(a, y + 0.13, d), F(a + r * math.cos(t), y + 0.13 + r * math.sin(t), d), 0.05)
            else:
                n = max(2, round(long / 0.24))
                for i in range(1, n):
                    p = F(s0 + long * i / n, y + 0.12, d)
                    bar(k, m, p, (p[0], y + high, p[2]), 0.028)

    def openings(self, skin, F, y0, y1, trim, plan, d=0.0):
        """A wall with what's asked for in it: ( kind, how far along from -1 to 1 ). Returns nothing; wide trims go round each."""
        k, h, holes = self.k, F.long / 2, []
        for kind, at in plan:
            w, a, b = {"slide": (2.5, 0.05, 2.15), "door": (0.95, 0.05, 2.1), "win": (1.25, 0.95, 2.1), "wide": (2.1, 0.9, 2.1), "big": (2.6, 0.6, 2.2), "slot": (1.3, 1.6, 2.1), "tall": (0.75, 0.6, 2.15), "small": (0.7, 1.1, 1.95), "dormer": (0.72, 0.12, 1.5), "sash": (0.95, 0.5, 2.2)}[kind]
            w = min(w, F.long - 0.6)
            c = max(-h + w / 2 + 0.2, min(h - w / 2 - 0.2, at * h))
            if any(c - w / 2 < q[1] + 0.25 and c + w / 2 > q[0] - 0.25 for q, _ in holes):
                continue
            holes.append(((c - w / 2, c + w / 2, y0 + a, min(y0 + b, y1 - 0.2)), kind))
        h = F.long / 2
        skin.poly(F(h, y0, d), F(-h, y0, d), F(-h, y1, d), F(h, y1, d))
        for q, kind in holes:                                                                # ( the glass sits on the wall, its boards stand proud of it )
            a, b, y, z = q
            big = kind in ("slide", "big")
            if kind == "door":
                self.face(self.roll.choice(self.gay), F, a, b, y, z, d + 0.02)
                self.face(self.ink, F, a + 0.22, b - 0.22, y + 1.15, y + 1.8, d + 0.03)
            else:
                g = self.shop if big else self.pane
                n = len(g.pts)
                g.pts += [F(b, y, d + 0.02), F(a, y, d + 0.02), F(a, z, d + 0.02), F(b, z, d + 0.02)]
                u, w = (self.roll.random(), (b - a) / 6) if big else (self.roll.choice((0, 0, 0, 1, 2, 3)) / 4 + 0.012, 0.236)
                g.at += [(u + w, 0.04), (u, 0.04), (u, 0.94), (u + w, 0.94)]
                g.faces.append((n, n + 1, n + 2, n + 3))
                if kind in ("slide", "wide", "big"):
                    self.board(trim, F, (a + b) / 2, 0.08, y, z, d + 0.045)
                elif kind == "win":
                    self.board(trim, F, (a + b) / 2, b - a, (y + z) / 2 - 0.03, (y + z) / 2 + 0.03, d + 0.04)
            for s, w, t, u in ((a - 0.06, 0.13, y - 0.02, z + 0.1), (b + 0.06, 0.13, y - 0.02, z + 0.1), ((a + b) / 2, b - a, z - 0.01, z + 0.12)) + ((((a + b) / 2, b - a + 0.3, y - 0.12, y + 0.02),) if kind not in ("slide", "door") else ()):
                self.board(trim, F, s, w, t, u, d + 0.07)

    def face(self, m, F, a, b, y, z, d):
        self.k.poly(m, F(b, y, d), F(a, y, d), F(a, z, d), F(b, z, d))

    def board(self, m, F, s, w, y, z, d):
        """A board on a wall: its face and its four edges, no back."""
        a, b = s - w / 2, s + w / 2
        self.k.add(m, [F(b, y, d), F(a, y, d), F(a, z, d), F(b, z, d), F(b, y, d - 0.08), F(a, y, d - 0.08), F(a, z, d - 0.08), F(b, z, d - 0.08)], [(0, 1, 2, 3), (4, 5, 1, 0), (5, 6, 2, 1), (6, 7, 3, 2), (7, 4, 0, 3)])

    def pots(self, F, s0, s1, y, d, n):
        for i in range(n):
            s = s0 + (s1 - s0) * (i + 0.5) / n + self.roll.uniform(-0.15, 0.15)
            q = F(s, y, d)
            self.k.turned(self.soil, [(0.13, 0), (0.18, 0.3), (0.0, 0.3)], 7, at=q)
            self.k.ball(self.roll.choice(self.blooms), 0.24, (q[0], q[1] + 0.42, q[2]), (1, 0.85, 1), 7, 5)

    def pitch(self, ring, y, rise, axis, colour, over=0.45, skin=None, wall=None, trim=None, up=None):
        """A gable roof on a plan of four corners: axis 0, its ridge from the front to the back; 1, across. `wall` fills the gables."""
        r = ring if axis == 0 else ring[1:] + ring[:1]
        a, b, c, d = r
        L, W = math.dist(b, c), math.dist(a, b)
        roof = skin or self.paint(colour + "|")
        slope = rise / (W / 2)
        if wall:
            for p, q in ((a, b), (c, d)):
                m = lerp(p, q, 0.5)
                wall.poly((q[0], y, q[1]), (p[0], y, p[1]), (m[0], y + rise, m[1]))
        t, s = over / L, over / W
        P = lambda u, v, h: (*(lambda f, g: (lerp(f, g, v)[0], h, lerp(f, g, v)[1]))(lerp(a, d, u), lerp(b, c, u)),)  # noqa: E731
        e, top = y - slope * over, y + rise
        for lift, way in ((0.14, 1), (0.0, -1)):
            for v0, v1 in ((-s, 0.5), (0.5, 1 + s)):
                q = [P(-t, v0, (e if v0 < 0 else top) + lift), P(-t, v1, (top if v0 < 0 else e) + lift), P(1 + t, v1, (top if v0 < 0 else e) + lift), P(1 + t, v0, (e if v0 < 0 else top) + lift)]
                roof.poly(*(q[::-1] if way > 0 else q))
        for u in (-t, 1 + t):                                                                # the boards along its edges
            for v0 in (-s, 1 + s):
                bar(self.k, trim or self.white, P(u, v0, e + 0.03), P(u, 0.5, top + 0.03), 0.07, 0.26)
        for v in (-s, 1 + s):
            bar(self.k, trim or self.white, P(-t, v, e + 0.04), P(1 + t, v, e + 0.04), 0.09, 0.2)

    def slant(self, ring, y0, y1, colour, wall, over=0.4, trim=None):
        """A roof in one slope: up from the side `ring` starts with ( y0 ) to the far one ( y1 )."""
        a, b, c, d = ring
        L = math.dist(b, c)
        g = (y1 - y0) / L * over
        A, B, C, D = (lerp(p, q, -over / L) for p, q in ((a, d), (b, c), (c, b), (d, a)))
        w = over / math.dist(a, b)
        A, B, C, D = lerp(A, B, -w), lerp(B, A, -w), lerp(C, D, -w), lerp(D, C, -w)
        Q = [(A[0], y0 - g, A[1]), (B[0], y0 - g, B[1]), (C[0], y1 + g, C[1]), (D[0], y1 + g, D[1])]
        roof = self.paint(colour + "|")
        roof.poly(*[(p[0], p[1] + 0.16, p[2]) for p in Q][::-1])
        roof.poly(*Q)
        for p, q in zip(Q, Q[1:] + Q[:1]):
            bar(self.k, trim or self.white, (p[0], p[1] + 0.07, p[2]), (q[0], q[1] + 0.07, q[2]), 0.07, 0.24)
        if wall:
            low = min(y0, y1)
            H = [(a, y0), (b, y0), (c, y1), (d, y1)]
            for (p, h), (q, i) in zip(H, H[1:] + H[:1]):
                if max(h, i) > low + 0.01:
                    top = [(p[0], h, p[1])] if h > low else []
                    top += [(q[0], i, q[1])] if i > low else []
                    foot = [(q[0], low, q[1]), (p[0], low, p[1])]
                    wall.poly(*(foot + top))

    def home(self, ring, front=0, low="white", up=None, high=(2.65, 2.55), porch=0.0, roof=("flat", "tin"), trim=None, rail=("bars", None), plans=None, yard=0.0, over=True, pots=4, round_=None, stairs=False, lower_porch=True):
        """A float home: its float, one floor or two, a porch let into its front with a balcony over it, its roof."""
        k = self.k
        ring = ring[front:] + ring[:front]
        trim = trim or self.white
        up = up or low
        R = lambda name: self.paint(name)  # noqa: E731
        L = math.dist(ring[1], ring[2])
        # the float, a deck out over the water before the door
        t = 0.35
        big = [lerp(lerp(ring[0], ring[3], -(t + yard) / L), lerp(ring[1], ring[2], -(t + yard) / L), -0.03), lerp(lerp(ring[1], ring[2], -(t + yard) / L), lerp(ring[0], ring[3], -(t + yard) / L), -0.03),
               lerp(lerp(ring[2], ring[1], -t / L), lerp(ring[3], ring[0], -t / L), -0.03), lerp(lerp(ring[3], ring[0], -t / L), lerp(ring[2], ring[1], -t / L), -0.03)]
        self.slab(big, -0.5, DECK - 0.12, DECK)
        body = [lerp(ring[0], ring[3], porch / L), lerp(ring[1], ring[2], porch / L), ring[2], ring[3]]
        y0, y1 = DECK, DECK + high[0]
        y2 = y1 + (high[1] if len(high) > 1 else 0)
        S, O = [edge(a, b) for a, b in zip(body, body[1:] + body[:1])], [edge(a, b) for a, b in zip(ring, ring[1:] + ring[:1])]
        roll = self.roll
        plans = plans or {}
        for f, (a, b, paint) in enumerate([(y0, y1, low), (y1, y2, up)][: len(high)]):
            for i, F in enumerate(S):
                want = plans.get((f, i))
                if want is None:
                    if i == 0:
                        want = roll.choice(([("slide", 0.35), ("win", -0.6)], [("slide", -0.35), ("win", 0.6)], [("big", 0.4), ("door", -0.35)])) if f == 0 else roll.choice(([("slide", 0.0)], [("slide", -0.4), ("win", 0.6)], [("slide", 0.4), ("tall", -0.5)]))
                    else:
                        n = max(1, int(F.long / 3.1))
                        want = [(roll.choice(("win", "win", "wide", "slot", "small", "tall")), -1 + 2 * (j + 0.5) / n) for j in range(n) if roll.random() > 0.15]
                self.openings(R(paint), F, a, b, trim, want)
                for e in (-1, 1):                                                            # corner boards
                    k.box(trim, (0.13, b - a - 0.01, 0.05), (e * (F.long / 2 - 0.05), a, 0.02), F)
        for i, F in enumerate(S):
            if len(high) > 1:
                k.box(trim, (F.long + 0.08, 0.24, 0.07), (0, y1 - 0.12, 0.04), F)
            k.box(trim, (F.long + 0.08, 0.2, 0.07), (0, y2 - 0.2, 0.04), F)
        F = O[0]
        h = F.long / 2
        style, tone = rail
        tone = tone or trim
        if porch and len(high) > 1:                                                          # the balcony
            self.slab([ring[0], ring[1], body[1], body[0]], y1 - 0.16, y1 - 0.02, y1 + 0.03, trim)
            self.rail(F, -h, h, y1 + 0.03, -0.06, tone, style)
            self.rail(O[1], O[1].long / 2 - porch, O[1].long / 2, y1 + 0.03, -0.06, tone, style) if False else None
            for W, sign in ((O[1], 1), (O[3], -1)):
                q = W.long / 2
                near = [s for s in (-q, q) if math.dist(W(s, 0, 0)[::2], F(sign * 0 + (h if math.dist(W(s, 0, 0)[::2], F(h, 0, 0)[::2]) < 0.1 else -h), 0, 0)[::2]) < 0.1]
                s = near[0] if near else q
                self.rail(W, min(s, s - math.copysign(porch, s)), max(s, s - math.copysign(porch, s)), y1 + 0.03, -0.06, tone, style)
            self.pots(F, -h + 0.3, h - 0.3, y1 + 0.03, -0.35, pots)
        if porch:
            tops = y2 if over else y1 - 0.1
            for s in (-h + 0.08, h - 0.08) + ((0.12 * h,) if F.long > 7 else ()):
                k.box(trim, (0.14, tops - DECK, 0.14), (s, DECK, -0.08), F)
            if lower_porch and style != "none" and len(high) > 1 and yard < 0.5:
                self.rail(F, -h, -0.1 * h, DECK, -0.06, tone, "bars" if style == "stripes" else style)
        if yard > 0.8:
            self.pots(F, -h, h, DECK, yard - 0.1, 3)
        # its roof
        kind, tint, *more = roof
        cover = ring if porch and over else body
        if kind == "flat":
            self.flat(cover, y2 + 0.02, y2 + 0.3, trim)
            for W in [edge(a, b) for a, b in zip(cover, cover[1:] + cover[:1])]:
                k.box(trim, (W.long + 0.3, 0.32, 0.16), (0, y2, 0.06), W)
                if more:
                    self.rail(W, -W.long / 2 + 0.1, W.long / 2 - 0.1, y2 + 0.32, -0.05, more[0], more[1] if len(more) > 1 else "bars")
        elif kind == "gable":
            rise, axis = more[0], more[1]
            self.pitch(cover, y2, rise, axis, tint, wall=None if porch and over and axis == 0 else R(up), trim=trim)
            if porch and over and axis == 0:                                                 # its wall goes on up under the roof, behind the balcony
                for a, b in ((body[0], body[1]), (body[2], body[3])):
                    m = lerp(a, b, 0.5)
                    R(up).poly((b[0], y2, b[1]), (a[0], y2, a[1]), (m[0], y2 + rise, m[1]))
        elif kind == "slant":
            rise, side = more[0], more[1]
            r = cover[side:] + cover[:side]
            self.slant(r, y2 + 0.02, y2 + rise, tint, R(up), trim=trim)
        elif kind == "barrel":                                                               # a round roof, its ends glazed
            rise = more[0]
            a, b, c, d = cover
            n = 10
            arc = [(0.5 - 0.5 * math.cos(math.pi * i / n) * 1.04, math.sin(math.pi * i / n) * rise) for i in range(n + 1)]
            skin = self.paint(tint + "|")
            for (u, p), (v, q) in zip(arc, arc[1:]):
                f, g_, h_, i_ = lerp(lerp(a, b, u), lerp(d, c, u), -0.05), lerp(lerp(a, b, v), lerp(d, c, v), -0.05), lerp(lerp(d, c, v), lerp(a, b, v), -0.05), lerp(lerp(d, c, u), lerp(a, b, u), -0.05)
                skin.poly((i_[0], y2 + p, i_[1]), (h_[0], y2 + q, h_[1]), (g_[0], y2 + q, g_[1]), (f[0], y2 + p, f[1]))
            for p, q in ((a, b), (d, c)):
                fan = [(lerp(p, q, u)[0], y2 + v * 0.97, lerp(p, q, u)[1]) for u, v in arc]
                self.paint("grey").poly(*(fan[::-1] if p is a else fan))
                W = edge(p, q) if p is a else edge(q, p)
                for j in range(-2, 3):
                    w = 0.75
                    tall = rise * math.sqrt(max(0, 1 - (abs(j) * 0.95 / (W.long / 2)) ** 2)) - 0.55
                    if tall > 0.3:
                        k.box(self.ink, (w, tall, 0.06), (j * 0.95, y2 + 0.15, 0.03), W)
        if round_:                                                                           # a round window up in the gable: ( side, along, up )
            i, s, u = round_
            p = S[i](s * S[i].long / 2, y1 + u, 0.05)
            W = S[i]
            for r, m, d in ((0.62, trim, 0.05), (0.46, self.ink, 0.09)):
                pts = [W(s * W.long / 2 + r * math.cos(q * math.tau / 14), u, d) for q in range(14)]
                pts = [W(s * W.long / 2 + r * math.cos(q * math.tau / 14), u + r * math.sin(q * math.tau / 14), d) for q in range(14)]
                k.poly(m, *pts[::-1])
        return S, y1, y2

    def slab(self, ring, y0, y1, top, side=None):
        """A float or a deck: dark sides, boards on top."""
        k = self.k
        for a, b in zip(ring, ring[1:] + ring[:1]):
            k.poly(side or self.hull, (b[0], y0, b[1]), (a[0], y0, a[1]), (a[0], y1, a[1]), (b[0], y1, b[1]))
            k.poly(self.post if side is None else side, (b[0], y1, b[1]), (a[0], y1, a[1]), (a[0], top, a[1]), (b[0], top, b[1]))
        self.deck.poly(*[(p[0], top, p[1]) for p in ring[::-1]])
        if y0 > 1:
            k.poly(side or self.hull, *[(p[0], y0, p[1]) for p in ring])

    def dock(self, line, width, y=0.55):
        """A floating walk along a line."""
        for a, b in zip(line, line[1:]):
            F = edge(a, b)
            h, w = F.long / 2 + 0.2, width / 2
            self.slab([F(s, 0, d)[::2] for s, d in ((h, w), (-h, w), (-h, -w), (h, -w))][::-1] if True else [], -0.4, y - 0.15, y)

    def lamp(self, x, z, y):
        self.k.pipe(self.ink, [(x, y, z), (x, y + 3.2, z)], 0.05, 6)
        self.k.ball(self.white, 0.17, (x, y + 3.35, z), (1, 1, 1), 8, 6)

    def pole(self, x, z, high=4.2):
        self.k.turned(self.pile, [(0.19, -2.5), (0.19, high), (0.0, high + 0.12)], 8, at=(x, 0, z))


def box(x0, x1, z0, z1):
    return [(x0, z0), (x1, z0), (x1, z1), (x0, z1)]


def right(pts):
    """A plan's four corners, run the way `box` runs them."""
    s = sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(pts, pts[1:] + pts[:1]))
    return pts if s > 0 else pts[::-1]


def homes(w):
    H, ink, white = w.home, w.ink, w.white
    # ---- the west row, seen from across the boats: navy and cedar, white, teal, orange, pale blue
    S, _, y = H(box(-1.8, 7.6, 14, 21.2), 0, "navy", "navy", (2.65, 2.3), 1.8, ("gable", "tin", 2.0, 0), rail=("rays", None), plans={(1, 0): [("big", -0.4), ("win", 0.5)], (1, 3): [("win", 0.4), ("wide", -0.3)]})
    w.home_top(box(0.6, 5.2, 16.6, 20.4), y + 1.2, 1.5, "navy", "tin", 0.8, 1)
    H(box(11.2, 20.8, 13.4, 20), 0, "white", "white|", (2.65, 2.2), 0, ("slant", "tin", 2.0, 3), rail=("bars", ink), plans={(0, 0): [("win", 0.6), ("small", 0.0), ("win", -0.6)], (1, 0): [("wide", 0.55), ("slide", -0.3)]})
    F = edge((11.2, 13.4), (20.8, 13.4))
    w.slab([(14, 12.2), (17.6, 12.2), (17.6, 13.4), (14, 13.4)], 3.1, 3.2, 3.27, ink)
    for s0, s1, G in ((14, 17.6, None),):
        E = edge((s0, 12.2), (s1, 12.2))
        w.rail(E, -E.long / 2, E.long / 2, 3.27, -0.04, ink)
    bar(w.k, w.m("beam", 0x9a9fa3, 0.6, 0.2), (18.6, DECK, 13.05), (20.6, 7.2, 13.05), 0.6, 0.35)
    H(box(25.2, 34.8, 13.6, 20.8), 0, "teal", "teal", (2.65, 2.4), 1.2, ("gable", "dark", 1.9, 0), rail=("bars", ink), plans={(0, 0): [("slide", -0.5), ("slide", 0.35)]})
    H(box(38.2, 48.6, 14.6, 20.8), 0, "orange", "orange", (2.65, 2.0), 1.6, ("gable", "tin", 1.7, 1), rail=("bars", ink), plans={(0, 0): [("win", 0.6), ("door", 0), ("win", -0.6)]})
    for x in (40.8, 45.8):                                                                   # its two little gables
        w.home_top(box(x - 1.5, x + 1.5, 14.7, 17.8), DECK + 4.3, 0.7, "orange", "tin", 1.0, 0)
    H(box(54.2, 62.8, 13.4, 20.8), 0, "sky", "sky", (2.7, 2.7), 0, ("flat", "tin", ink, "glass"), plans={(0, 0): [("win", 0.6), ("win", -0.1), ("tall", -0.7)], (1, 0): [("wide", 0.4), ("wide", -0.5)]})
    # ---- across the walk from them ( behind the first row in every photo but for their roofs )
    H(box(3.2, 11.8, 25.2, 31), 2, "tan", "cedar", (2.6, 2.2), 1.4, ("gable", "pine", 1.6, 1), rail=("bars", white))
    H(box(16.2, 23.8, 25.2, 31.8), 2, "mist", "sky", (2.65, 2.4), 1.4, ("slant", "snow", 1.1, 0), rail=("glass", white))
    H(box(27.2, 37.8, 25.2, 31.8), 2, "aqua|", "aqua|", (2.65, 2.3), 1.6, ("gable", "snow", 1.5, 1), rail=("bars", white))
    H(box(41.2, 50.8, 25.2, 31), 2, "brown|", "cedar", (2.6, 2.4), 0, ("flat", "dark", ink), rail=("bars", ink))
    w.home_top(box(42.2, 45.4, 26.4, 29.8), DECK + 5.0, 3.0, "cedar", "dark", 0.7, 0)          # the shingled lookout over the roofs
    H(box(54.2, 63.8, 25.2, 31), 2, "grey|", "white", (2.65, 2.5), 1.4, ("gable", "dark", 1.5, 0), rail=("glass", ink))
    # ---- the middle row
    H(box(1.2, 10.8, 52.4, 59), 2, "peri", "orange|", (2.6, 2.5), 1.4, ("flat", "tin"), rail=("bars", w.m("fence", 0x7d92dc, 0.7)), over=False)
    H(box(15.2, 22.8, 52.4, 59.4), 2, "teal", "white|", (2.65, 2.4), 1.2, ("slant", "dark", 1.2, 2), rail=("glass", white))
    H(box(27.4, 39.6, 53.2, 58.8), 2, "sky", "sky", (2.65, 2.4), 0, ("slant", "snow", 0.9, 3), plans={(1, 2): [("win", 0.7), ("wide", 0.1), ("win", -0.6)]})
    H(box(43.4, 54.6, 53.2, 58.8), 2, "white", "navy", (2.6, 1.9), 1.6, ("slant", "dark", 2.6, 1), rail=("bars", white))
    H(box(59.2, 71.6, 54, 58.2), 2, "white|", "blue|", (2.6, 2.2), 0, ("slant", "snow", 0.8, 0))
    # ---- the east walk's near side: the gift shop, green, the one under the red round roof, black, white with its round window, the one with a roof terrace
    H(box(-3.4, 0.9, 66.8, 73), 3, "blue", None, (2.6,), 0, ("gable", "dark", 1.4, 0), plans={(0, 0): [("big", -0.4), ("door", 0.4)], (0, 1): [("big", 0.0)], (0, 3): [("big", 0.0)]})
    H(box(1.0, 6.8, 66.4, 73.2), 3, "blue", "lavender", (2.75, 2.5), 0, ("gable", "dark", 1.9, 0), plans={(0, 0): [], (1, 0): [("win", 0.75), ("win", -0.75)], (0, 3): [("big", 0.4), ("big", -0.4)], (0, 1): [("big", 0.4), ("big", -0.4)], (1, 1): [("win", 0.4), ("win", -0.4)]}, round_=(0, 0.0, DECK + 5.4))
    H(box(11.4, 19.6, 67.4, 74), 2, "green", "green", (2.75, 2.6), 0, ("flat", "tin", ink), plans={(0, 2): [], (1, 0): [("tall", 0.5), ("win", -0.4)]})
    H(box(24.2, 33, 68.2, 74), 1, "blue", "grey|", (2.7, 2.6), 0, ("barrel", "crimson", 2.2), plans={(0, 1): [], (1, 1): [("wide", 0.4), ("wide", -0.4)], (1, 3): [("wide", 0.4), ("wide", -0.4)]})
    H(box(38, 47, 71, 75.2), 2, "black|", None, (2.7,), 0, ("slant", "dark", 2.2, 1), trim=ink, plans={(0, 0): [("slot", 0.5)]})
    H(box(51.2, 59.8, 72.4, 76.6), 2, "mist", "mist|", (2.4, 1.0), 0, ("gable", "tin", 1.5, 0), plans={(0, 0): [("win", -0.6)], (1, 0): [], (1, 1): [], (1, 2): [], (1, 3): []}, round_=(0, 0.1, DECK + 3.7))
    H(box(63.4, 70.8, 70.4, 76.8), 2, "peri", "peri", (2.65, 2.4), 0, ("flat", "tin", white), plans={(1, 0): [("win", 0.5), ("win", -0.5)]})
    H(box(75.6, 84.4, 73, 78), 2, "cedar", None, (2.7,), 0, ("gable", "pine", 1.8, 1))
    # ---- its far side, as seen from the shore: the little wooden houseboat, lime, grey blue, red, turquoise, orange over blue, yellow, white
    H(box(10.4, 18.6, 79.4, 82), 3, "cedar", None, (2.2,), 1.2, ("gable", "crimson", 0.9, 0), trim=w.m("sea", 0x35a79c, 0.7), plans={(0, 1): [("win", 0.4), ("win", -0.3)], (0, 2): [("win", 0.4), ("win", -0.3)], (0, 3): [("win", 0.5), ("win", -0.3)]})
    H(box(24.2, 31.8, 79.6, 86), 2, "lime", "olive|", (2.6, 2.55), 1.3, ("flat", "tin", ink), trim=ink, rail=("glass", ink), yard=2.2, plans={(0, 0): [("wide", -0.4), ("small", 0.6)], (1, 0): [("slide", 0.4), ("slide", -0.4)], (1, 1): [("tall", 0.6), ("tall", -0.3)], (0, 1): [], (1, 3): [("tall", 0.6), ("tall", -0.3)]})
    H(box(35.2, 42.8, 80.2, 86), 2, "slate|", "slate|", (2.65, 2.6), 0, ("flat", "tin"), yard=0.5, plans={(0, 0): [("win", 0.6), ("wide", -0.05), ("slide", -0.72)], (1, 0): [("win", 0.6), ("wide", 0.0), ("big", -0.72)]})
    H(box(47.2, 54.8, 81.2, 86), 2, "red|", "red|", (2.6, 2.4), 1.2, ("flat", "tin"), yard=1.6, plans={(0, 0): [("small", 0.75), ("big", 0.2), ("door", -0.35), ("win", -0.8)], (1, 0): [("wide", 0.6), ("door", 0.12), ("door", -0.6)]}, pots=7)
    H(box(59, 64, 82.2, 92.6), 2, "aqua", "aqua", (2.6, 2.2), 1.9, ("gable", "snow", 1.3, 0), rail=("rays", None), yard=0.6, plans={(0, 0): [("door", 0.35), ("wide", -0.4)], (1, 0): [("slide", 0.0)]})
    H(box(66.8, 71, 82.6, 94), 2, "navy", "orange|", (2.6, 2.3), 1.7, ("gable", "black", 1.2, 0), trim=ink, rail=("bars", ink), yard=0.9, plans={(0, 0): [("slide", 0.0)], (1, 0): [("slide", 0.0)]})
    H(box(74.6, 79, 83.6, 96), 2, "cream", "cream|", (2.7, 2.5), 1.8, ("gable", "snow", 1.2, 0), rail=("glass", None), yard=0.5, plans={(0, 0): [("tall", 0.75), ("slide", 0.0), ("tall", -0.75)], (1, 0): [("tall", 0.75), ("slide", 0.0), ("tall", -0.75)]}, pots=8)
    # the last: a white slab leaning over a long terrace
    H([(83.4, 83.2), (90.4, 83.2), (87.6, 90), (83, 90)], 2, "white|", "grey|", (2.6, 2.2), 0, ("flat", "tin"), plans={(1, 0): [("big", 0.0)]})
    w.slab([(83, 90), (87.6, 90), (84.2, 96.6), (82.2, 96.6)], DECK + 2.45, DECK + 2.58, DECK + 2.65, w.white)
    w.slab([(82.8, 90), (88.4, 90), (84.6, 97.2), (82, 97.2)], -0.5, DECK - 0.1, DECK)
    w.paint("white|").walls_([(83.2, 90), (87.2, 90), (84.4, 95.4), (82.6, 95.4)], DECK, DECK + 2.45)
    for a, b in (((87.6, 90), (84.2, 96.6)), ((84.2, 96.6), (82.2, 96.6)), ((82.2, 96.6), (83, 90))):
        E = edge(a, b)
        w.rail(E, -E.long / 2, E.long / 2, DECK + 2.65, -0.05, white, "glass")
    for x0, x1 in ((82.9, 82.9), (87.9, 87.9)):
        bar(w.k, w.m("lean", 0xe6e8e8, 0.7), (x0, DECK, 92.2 if x0 < 85 else 91.0), (x1, DECK + 5.1, 89.2), 0.16, 1.1)


def stands(w):
    H, ink, white = w.home, w.ink, w.white
    # ---- the two eating houses at the west row's foot, red and yellow; the other's look is a guess
    H(box(-14.8, -6.2, 14.2, 20.8), 0, "gold", "gold", (2.75, 2.55), 1.5, ("flat", "tin"), trim=w.gay[0], rail=("stripes", None), plans={(0, 0): [("big", 0.45), ("door", -0.1), ("win", -0.7)], (1, 0): [("slide", 0.3), ("win", -0.5)]}, pots=3, lower_porch=False)
    H(box(-10.8, -0.4, 25.2, 31.4), 0, "black|", "red", (2.75, 2.3), 0, ("gable", "tin", 1.5, 1), plans={(0, 0): [("big", 0.5), ("door", 0), ("big", -0.5)]})
    # ---- on the boardwalk: fish and chips under its blue awning, sweets, fish, tacos, tours
    H(right([(-29, 34), (-36, 23.4), (-28, 19.4), (-22.4, 31)]), 1, "white", "sky", (2.7, 1.2), 0, ("slant", "navy", 1.1, 0), plans={(1, i): [] for i in range(4)} | {(0, 1): [("big", 0.6), ("big", 0), ("big", -0.6)]})
    H(right([(-28.6, 36), (-23.2, 33.6), (-21.2, 38.8), (-26, 41)]), 1, "tan|", None, (2.6,), 0, ("gable", "pine", 1.2, 1))
    H(right([(-25, 52.6), (-27, 47), (-22.2, 45.2), (-19.4, 51)]), 2, "aqua", None, (2.6,), 0, ("slant", "snow", 0.8, 0), plans={(0, 0): [("big", 0.3)]})
    H(right([(-7.2, 52.4), (-4.2, 57.8), (-10, 60.8), (-12.8, 55.2)]), 2, "white", "red", (2.75, 2.5), 0, ("flat", "tin"), plans={(0, 0): [("big", 0.5), ("win", -0.5)], (1, 0): [("wide", 0.5), ("small", -0.3)]})
    H(right([(-12.4, 65.8), (-16.8, 67.6), (-20.6, 58.4), (-17, 56.6)]), 1, "gold", None, (2.6,), 0, ("gable", "dark", 1.1, 1), plans={(0, 1): [("big", 0.5), ("big", -0.3)]})
    H(right([(-10.8, 70.2), (-13.8, 71), (-13, 74), (-10.2, 73.2)]), 0, "brown", None, (2.3,), 0, ("gable", "dark", 0.8, 0))
    H(right([(-39.4, -4.8), (-45.6, -1.8), (-42, 5.6), (-36.2, 3)]), 3, "red", "white", (2.75, 2.2), 0, ("gable", "tin", 1.4, 0), plans={(0, 0): [("big", 0.5), ("door", 0), ("big", -0.5)]})
    H(right([(-42.4, -14.6), (-46.8, -12.8), (-44, -7.4), (-40.2, -9.2)]), 3, "lavender", None, (2.6,), 0, ("gable", "snow", 1.2, 0), plans={(0, 0): [("big", 0.0)]})
    H(right([(-52.6, -24), (-51, -20.2), (-47.2, -22), (-48.2, -25.6)]), 1, "green", None, (2.5,), 0, ("gable", "dark", 1.1, 0))
    k = w.k                                                                                  # an open shelter over the picnic tables
    r = right([(-32.4, 9), (-39.8, 11.6), (-41.6, 6.2), (-35, 3.4)])
    for a, b in zip(r, r[1:] + r[:1]):
        k.box(w.post, (0.2, 2.6, 0.2), (a[0], DECK, a[1]))
    w.pitch(r, DECK + 2.6, 1.4, 1, "tin", wall=None)


def walks(w):
    """The boardwalk along the shore and the three docks off it, piles and lamps along them."""
    main = [(-52, -28), (-41, -2), (-22, 38), (-15.5, 47), (-14.2, 53), (-15, 58), (-7.5, 75.4)]
    for a, b in zip(main, main[1:]):
        w.dock([a, b], 5.2)
    w.dock([(-24, 25), (-10, 23.1), (64.4, 23.1)], 3.4)
    w.dock([(-15.5, 49.6), (3, 49.8), (73.6, 51.6)], 2.8)
    w.dock([(-7.5, 76.2), (90, 80.4)], 3.0)
    w.slab([(-46, -16), (-38, -16), (-22, 18), (-18, 32), (-24, 34), (-38, 24)], -0.4, 0.38, 0.53)
    for x, z in ((9.6, 23.1), (24.6, 23.1), (37.0, 22.2), (52.4, 23.2), (66.6, 23.0), (13, 50.6), (25, 51.4), (41.6, 52.0), (57, 52.4), (75, 52), (9.2, 75.4), (21.6, 78.4), (33.8, 78.8), (45.2, 79.4), (57, 81.8), (65.6, 83.2), (73, 84.6), (81, 84.2), (-26, 13), (-17, 41), (-10.6, 62)):
        w.pole(x, z)
    for x, z, y in ((-30, 18, 0.55), (-18.6, 43, 0.55), (-13, 62, 0.55), (0, 23.1, 0.55), (39.6, 23.1, 0.55), (52.6, 24.2, 0.55), (24, 50.4, 0.55), (56, 51.0, 0.55), (22, 77.4, 0.55), (48.6, 78.6, 0.55), (72.6, 79.6, 0.55)):
        w.lamp(x, z, y)
    for i, (x, z, t) in enumerate(((-33, 30, 0.6), (-31, 33, 0.7), (-20, 31, 0.3), (-9, 45, 0.2), (-24, 8, 0.6), (-27, 2, 0.6), (-34, -8, 0.6))):       # picnic tables under parasols
        c = w.gay[i % 4]
        w.k.turned(w.post, [(0.0, 0.55), (0.08, 0.55), (0.08, 1.25), (0.62, 1.25), (0.62, 1.32), (0.0, 1.32)], 10, at=(x, 0, z))
        w.k.pipe(w.white, [(x, 1.3, z), (x, 2.75, z)], 0.03, 5)
        w.k.turned(c, [(1.35, 2.35), (0.05, 2.85)], 8, at=(x, 0, z), angle=10)
    kayaks = [(w.gay[1], -4.5, 80.2, 0.08), (w.gay[1], -3.6, 81.4, 0.1), (w.gay[0], -8, 82.6, -0.1), (w.gay[1], 28, 88.4, 0.0), (w.gay[3], 85, 98.4, 0.2)]
    for m, x, z, turn in kayaks:
        c, s = math.cos(turn), math.sin(turn)
        rows = []
        for u, r in ((-2.4, 0.02), (-1.7, 0.2), (-0.7, 0.31), (0.7, 0.31), (1.7, 0.2), (2.4, 0.02)):
            rows.append([(x + u * c - r * math.cos(q * math.tau / 8) * s, 0.22 + r * 0.55 * math.sin(q * math.tau / 8) + 0.12 * (abs(u) / 2.4) ** 3, z + u * s + r * math.cos(q * math.tau / 8) * c) for q in range(8)])
        w.k.grid(m, rows, True, 60, True)


def home_top(self, ring, y, high, paint, roof, rise, axis):
    """A lookout or a little gable on a roof."""
    for a, b in zip(ring, ring[1:] + ring[:1]):
        F = edge(a, b)
        self.wall(self.paint(paint), F, y - 1.6, y + high)
        if high > 1.2:
            self.k.box(self.white, (min(1.5, F.long * 0.5) + 0.2, 0.95, 0.05), (0, y + high - 1.15, 0.03), F)
            self.k.box(self.ink, (min(1.5, F.long * 0.5), 0.75, 0.05), (0, y + high - 1.05, 0.05), F)
    self.pitch(ring, y + high, rise, axis, roof, 0.3, wall=self.paint(paint))


def walls_(self, ring, y0, y1):
    for a, b in zip(ring, ring[1:] + ring[:1]):
        self.poly((b[0], y0, b[1]), (a[0], y0, a[1]), (a[0], y1, a[1]), (b[0], y1, b[1]))


Wharf.home_top, Paint.walls_ = home_top, walls_


def wharf(name):
    w = Wharf()
    for part in (homes, stands, walks):
        part(w)
    o = join([s.solid(t) for s, t in w.skins if s.faces] + [w.k.node("kit", 0.01, 1.0, 1, ground=False)], name)
    o.data.transform(Matrix.Translation((-22, 45, 0)))                                       # its middle, 22 along and 45 to the right of where the map was read from
    shade(o, 4.0, 0.6, 8, True)
    return o


if __name__ == "__main__":
    out_, name = sys.argv[1], sys.argv[2]
    reset()
    export(os.path.join(out_, name + ".glb"), [wharf(name)])
    if len(sys.argv) > 3:
        at = [float(v) for v in os.environ.get("AT", "45,3,80,60").split(",")]
        look(sys.argv[3], tuple(at[:3]), at[3], [tuple(float(v) for v in q.split(",")) for q in os.environ["FROM"].split(";")] if "FROM" in os.environ else ((0, 12), (180, 12), (270, 20), (20, 45)), 1100)
