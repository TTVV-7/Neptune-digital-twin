"""Trier for City Drive, as europe.py: the Black Gate, the cathedral, Our Lady's beside it, Constantine's hall with the pink palace, the market.
  python europe_trier.py OUT id...    ( x along the map's heading, z to its right; metres; icon-places.js )"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from europe_flanders import wall  # noqa: E402
from europe_nuremberg_churches import Kirk  # noqa: E402
from lib import export, mat, reset  # noqa: E402
from mason import TAU, mix  # noqa: E402
from paris import facing  # noqa: E402


def paints():
    return {
        "soot": mat("tr_stone", 0x786D5B, 0.96), "soot2": mat("tr_old", 0x605747, 0.97), "soot3": mat("tr_base", 0x82755F, 0.96),
        "s1": mat("tr_sand", 0x4B453A, 0.97), "s2": mat("tr_sand2", 0x7A6D57, 0.96), "s3": mat("tr_sand3", 0x94805F, 0.95), "s4": mat("tr_sand4", 0x665C4C, 0.97), "s5": mat("tr_sand5", 0xA68E69, 0.95),
        "led": mat("tr_trim", 0x5C5345, 0.97), "led2": mat("tr_trim2", 0x6A614D, 0.96), "verd": mat("tr_copper", 0x6FA892, 0.65, 0.1),
        "apse": mat("tr_wall", 0x9E8B6B, 0.96), "apse2": mat("tr_trim3", 0xAC9875, 0.95), "hole": mat("tr_dark", 0x17140F, 0.98), "vault": mat("tr_inner", 0x8A7453, 0.97),
    }


class Trier(Kirk):
    def __init__(self, stone="soot", trim="led"):
        super().__init__()
        self.m = {**self.m, **paints()}
        self.W, self.Q = self.m[stone], self.m[trim]

    def bend(self, cx, cz, r, a0=0.0):
        """A wall's frame wrapped round an upright axis: s runs along the wall from the angle a0."""
        def F(s, y, d=0.0):
            a = a0 + s / r
            return (cx + (r + d) * math.cos(a), y, cz + (r + d) * math.sin(a))
        return F

    def drums(self, F, s, y0, y1, r, d, rnd, sides=7, m="soot", foot=True, high=1.0):
        """A half-column never finished: its drums, each a little other, a rough foot and head."""
        k = self.k
        if foot:
            k.box(self.m[m], (r * 2.9, 0.55, r * 1.9), (s, y0, d + r * 0.35), F)
            y0 += 0.55
        n = max(2, round((y1 - 0.75 - y0) / high))
        for i in range(n):
            a, c = mix(y0, y1 - 0.75, i / n), mix(y0, y1 - 0.75, (i + 1) / n)
            q = r * rnd.uniform(0.9, 1.08)
            e, o = rnd.uniform(-0.03, 0.03), rnd.uniform(-0.02, 0.05)
            ring = lambda y, g: [F(s + e + g * math.cos(math.pi * j / sides), y, d + o + g * math.sin(math.pi * j / sides)) for j in range(sides + 1)]  # noqa: E731
            k.grid(self.m[rnd.choice((m, m, "s4", "soot2", "s2"))], [ring(a + 0.03, q * 0.95), ring(a + 0.1, q), ring(c - 0.1, q), ring(c - 0.03, q * 0.95)], angle=45)
        k.box(self.m[m], (r * 2.3, 0.35, r * 1.5), (s, y1 - 0.75, d + r * 0.25), F)
        k.box(self.m[m], (r * 3.0, 0.4, r * 2.1), (s, y1 - 0.4, d + r * 0.4), F)

    def bosses(self, F, s0, s1, y0, y1, n, rnd, ms=("s1", "s2", "s3", "s4", "soot2", "s5"), h=0.56, d=0.0, out=0.07, skip=()):
        """Blocks of other shades, some standing out of the wall a little. skip: [ s0, s1, y0, y1 ] left clear."""
        laid = {}
        for _ in range(int(n * getattr(self, "few", 1.0))):
            w, row = rnd.uniform(0.3, 0.8), int(rnd.uniform(0, (y1 - y0) / h))
            s, y = rnd.uniform(s0 + w, s1 - w), y0 + h * row
            if y + h > y1 or any(abs(s - a) < w + b + 0.04 for a, b in laid.get(row, ())) or any(s + w > p and s - w < q and y + h > u and y < v for p, q, u, v in skip):
                continue
            laid.setdefault(row, []).append((s, w))
            e = d + rnd.uniform(0.015, out)
            a = [F(s + g * w, y + u, d - 0.02) for g, u in ((-1, 0.03), (1, 0.03), (1, h - 0.03), (-1, h - 0.03))]
            c = [F(s + g * (w - 0.03), y + u, e) for g, u in ((-1, 0.06), (1, 0.06), (1, h - 0.06), (-1, h - 0.06))]
            self.k.add(self.m[rnd.choice(ms)], a + c, [(4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], 15)

    def entab(self, F, s0, s1, y0, y1, d=0.0, out=0.75, step=3.0, m=None, ends=True):
        """The band between two storeys: a plain beam, rough blocks over it, a ledge weathered round."""
        k, h = self.k, y1 - y0
        n = max(1, round((s1 - s0) / step))
        prof = [(d, y0), (d + 0.32, y0 + 0.02), (d + 0.32, y0 + h * 0.36), (d + 0.42, y0 + h * 0.4), (d + 0.42, y0 + h * 0.66), (d + out * 0.85, y0 + h * 0.74), (d + out, y0 + h * 0.8), (d + out, y0 + h * 0.95), (d + out * 0.6, y1), (d - 0.5, y1 + 0.02)]
        k.grid(m or self.Q, [[F(mix(s0, s1, i / n), y, q) for q, y in prof] for i in range(n + 1)], angle=25)
        if ends:
            for s in (s0, s1):
                k.poly(m or self.Q, *[F(s, y, q) for q, y in prof])


# ------------------------------------------------------------------------ the Black Gate
def porta():
    # heading 33: x out of the Roman town, z to the east; 0 = 49.759645, 6.644023; y 0 the street under its arches.
    b = Trier()
    k, m = b.k, b.m
    rnd = random.Random(170)
    LOW, L1, L2, L3, TOP = 7.3, 9.0, 16.0, 22.9, 28.9
    FLOORS = ((L1, 14.7, L2), (L2, 21.5, L3), (L3, 27.6, TOP))                               # floor, the columns' tops, the next floor

    def gallery(F, s0, s1, n, floor, head, back="hole", deep=1.15, half=0.62, seen=False, cols=True, skip=(), edge=0.0, rough=True):
        """A storey of round-headed windows, a half-column between each and the next."""
        w = (s1 - s0 - 2 * edge) / n
        for i in range(n):
            a = s0 + edge + w * i
            c = a + w / 2
            if i in skip:
                wall(k, b.W, F, a, a + w, floor, head, 0, 3)
                b.rect("hole", F, c - 0.5, c + 0.5, floor + 1.7, floor + 2.7, 0.02)
            else:
                k.arch(b.W, F, a, a + w, floor, head, c, half, floor + 3.0, floor + 1.35, deep, 7, (0.24, 0.07), None if seen else m[back], seen)
        if edge:
            for a, c in ((s0, s0 + edge), (s1 - edge, s1)):
                wall(k, b.W, F, a, c, floor, head, 0, 3)
        holes = [(s0 + edge + w * i, s0 + edge + w * (i + 1), floor + 1.2, head - 0.7) for i in range(n)]
        if rough:
            b.bosses(F, s0, s1, floor, head, int((s1 - s0) * 5), rnd, skip=[(p + w / 2 - half - 0.3, q - w / 2 + half + 0.3, u, floor + 4.0) for p, q, u, _ in holes])
        for i in range(n + 1) if cols else ():
            b.drums(F, s0 + edge + w * i, floor, head, 0.36, 0.0, rnd)

    def blind(F, s0, s1, n, y0, y1, cols=True, skip=()):
        """The rough ground storey, no windows in it."""
        wall(k, b.W, F, s0, s1, y0, y1, 0, 2.6)
        b.bosses(F, s0, s1, 0, y1, int((s1 - s0) * 8), rnd, ms=("s2", "s3", "s4", "soot2", "soot3", "s5", "s1"), out=0.16, skip=skip)
        for i in range(n + 1) if cols else ():
            b.drums(F, mix(s0, s1, i / n), 0, y1, 0.42, 0.0, rnd)

    # ---- the two towers: flat to the town, round to the field. The western keeps its top storey
    for cz, half, floors, back in ((-15.3, 5.0, 3, -9.3), (10.8, 4.75, 2, -9.3)):
        fr = 6.4                                                                            # where the round part begins
        T = facing(back, cz, -1, 0)                                                         # (s runs to the west)
        blind(T, -half, half, 3, -2.5, LOW)
        b.entab(T, -half - 0.4, half + 0.4, LOW, L1)
        arc = math.pi * half
        R = b.bend(fr, cz, half, -math.pi / 2)
        wall(k, b.W, R, 0, arc, -2.5, LOW, 0, 1.3)
        b.bosses(R, 0.2, arc - 0.2, 0, LOW, 105, rnd, ms=("s2", "s3", "s4", "soot2", "soot3", "s5", "s1"), out=0.16)
        for i in range(1, 6):
            b.drums(R, arc * i / 6, 0, LOW, 0.42, 0.0, rnd)
        b.entab(R, 0, arc, LOW, L1, step=1.0, ends=False)
        for j, (floor, head, over) in enumerate(FLOORS[:floors]):
            gallery(T, -half, half, 3, floor, head, skip=(2,) if j == 1 and cz < 0 else (1,) if j == 1 else ())
            gallery(R, 0, arc, 6, floor, head)
            last = j == floors - 1
            for F, s0, s1, st in ((T, -half - 0.4, half + 0.4, 3.0), (R, 0, arc, 1.0)):
                if last and floors == 2:
                    k.box(b.Q, (s1 - s0, 0.5, 0.9), ((s0 + s1) / 2, head, -0.1), F) if F is T else k.grid(b.Q, [[F(arc * i / 14, y, d) for i in range(15)] for d, y in ((0, head), (0.35, head), (0.35, head + 0.5), (-0.6, head + 0.5))], angle=30)
                else:
                    b.entab(F, s0, s1, head, over, step=st, ends=F is T, out=0.95 if last else 0.75)
            for sg in (-1, 1):                                                               # its flanks, bare where the gate's middle meets them
                S = facing((back + fr) / 2, cz + sg * half, 0, sg)
                h = (fr - back) / 2
                open_ = (sg < 0 and cz < 0) or floor >= L3
                if open_:
                    gallery(S, -h, h, 4 if floor < L3 else 5, floor, head, edge=0.9 if floor >= L3 else 0.0)
                    b.entab(S, -h - 0.4, h, head, over if not (last and floors == 2) else head + 0.8, out=0.95 if last else 0.75)
                else:
                    wall(k, b.W, S, -h, h, floor, over, 0, 3)
                    b.bosses(S, -h, h, floor, over, 60, rnd)
        for sg in (-1, 1):
            S = facing((back + fr) / 2, cz + sg * half, 0, sg)
            h = (fr - back) / 2
            wall(k, b.W, S, -h, h, -2.5, L1, 0, 3)
            if sg * cz > 0 and cz < 0:
                b.bosses(S, -h, h, 0, LOW, 110, rnd, out=0.14)
                for i in range(5):
                    b.drums(S, mix(-h, h, i / 4), 0, LOW, 0.42, 0.0, rnd)
                b.entab(S, -h - 0.4, h, LOW, L1)
        # the roof: green copper, low
        y = TOP if floors == 3 else 22.0
        o = 0.75 if floors == 3 else 0.2
        run = [(back - o, cz + half + o), (back - o, cz - half - o)] + [(fr + (half + o) * math.cos(-math.pi / 2 + math.pi * i / 12), cz + (half + o) * math.sin(-math.pi / 2 + math.pi * i / 12)) for i in range(13)]
        for i, p in enumerate(run):
            q = run[(i + 1) % len(run)]
            k.poly(m["verd"], (p[0], y, p[1]), (q[0], y, q[1]), (mix(-1.0, 0.0, 0.5), y + 1.1, cz))
            k.poly(b.Q, (p[0], y - 0.02, p[1]), (q[0], y - 0.02, q[1]), (-0.5, y - 0.02, cz))

    # ---- the middle: two gates below, two galleries over them, a court open to the sky between
    s0, s1 = -10.3, 6.05
    mid, h = (s0 + s1) / 2, (s1 - s0) / 2
    gates = (-3.75, 3.75)
    CITY, FIELD = facing(-8.0, mid, -1, 0), facing(7.1, mid, 1, 0)
    for F, inner in ((CITY, 4.0), (FIELD, 4.0)):
        for i, g in enumerate(gates):
            a, c = (-h, 0) if i == 0 else (0, h)
            k.arch(b.W, F, a, c, -2.5, LOW, g, 2.3, 4.35, -2.5, inner, 12, (0.95, 0.12), None, True, m["vault"])
        b.bosses(F, -h, h, 0, LOW, 130, rnd, ms=("s2", "s3", "s4", "soot2", "soot3", "s5"), out=0.12, skip=[(g - 3.4, g + 3.4, 0, 7.7) for g in gates])
        for g in gates:                                                                      # wedge stones round each head, and the worn impost
            for i in range(13):
                a, c = math.pi * i / 13, math.pi * (i + 1) / 13
                k.poly(m[rnd.choice(("soot3", "s2", "soot", "s4"))], *[F(g + r * math.cos(t), 4.35 + r * math.sin(t), 0.135) for r, t in ((2.32, a + 0.012), (3.23, a + 0.012), (3.23, c - 0.012), (2.32, c - 0.012))])
            for e in (-1, 1):
                k.box(b.Q, (0.95, 0.4, 0.4), (g + e * 2.75, 4.0, 0.1), F)
        for s in (-h + 0.3, 0.0, h - 0.3):
            b.drums(F, s, 0, LOW, 0.42, 0.0, rnd)
        b.entab(F, -h, h, LOW, L1, ends=False)
        for floor, head, over in FLOORS[:2]:
            gallery(F, -h, h, 6, floor, head, seen=True, deep=1.1)
            b.entab(F, -h, h, head, over, ends=False)
            G = facing(F(0, 0, -inner)[0], mid, -F.n[0], 0)                                  # the gallery's other wall, on the court
            gallery(G, -h, h, 6, floor, head, seen=True, deep=0.9, cols=False, rough=False)
            wall(k, b.W, G, -h, h, head, over, 0, 4)
            for y in (floor + 0.02, over - 0.3):
                k.poly(m["soot3"], F(-h, y, -0.4), F(h, y, -0.4), F(h, y, -inner), F(-h, y, -inner))
        wall(k, b.W, facing(F(0, 0, -inner)[0], mid, -F.n[0], 0), -h, h, LOW, L1, 0, 4)
        k.box(b.Q, (2 * h, 0.35, inner + 0.5), (0, L3 - 0.02, -inner / 2 + 0.2), F)
        k.box(m["verd"], (2 * h, 0.1, inner + 0.2), (0, L3 + 0.33, -inner / 2 + 0.2), F)
    # ---- the choir a church left behind: five sides, broad strips at its corners, a small open gallery under the roof
    A, Q = m["apse"], m["apse2"]
    AM = ("s3", "s5", "s2", "soot3", "s4")
    c, r, z0 = (-0.45, 17.4), 6.05, 15.4
    pts = [(c[0] - r, z0), *[(c[0] - r * math.cos(math.pi * i / 5), c[1] + r * math.sin(math.pi * i / 5)) for i in range(6)], (c[0] + r, z0)]
    for i, (p, q) in enumerate(zip(pts, pts[1:])):
        F, hw = b.edge(p, q, (c[0], 14))
        lit = 0 < i < 6
        wall(k, A, F, -hw, hw, -2.5, 19.0, 0, 3)
        b.bosses(F, -hw, hw, 0, 18.6, int(hw * 62), rnd, AM, 0.5, 0.0, 0.05, [(-0.95, 0.95, 12.2, 16.8)] if lit else ())
        for y, e in ((11.0, 0.32), (18.7, 0.4)):
            k.grid(Q, [[F(s, a, d) for s in (-hw - 0.1, hw + 0.1)] for d, a in ((0, y), (e, y + 0.35), (e, y + 0.6), (0, y + 0.75))], angle=20)
            for j in range(max(1, round(2 * hw / 0.55))):
                k.box(m["led2"], (0.3, 0.32, 0.2), (mix(-hw, hw, (j + 0.5) / max(1, round(2 * hw / 0.55))), y - 0.3, 0.1), F)
        if lit:
            b.round(F, 0, 12.5, 0.6, 15.1, 0.02, 0.05, "pane", 0.0, 0.1, 8, fill=False, inside="led")
            for g, d, e in ((0.62, 0.06, 0.2), (0.86, 0.02, 0.28)):
                b.ring("apse2", F, 0, g, 15.1, 0.2, d, e, 10, 12.4)
            for s in (-0.78, 0.78):
                k.pipe(Q, [F(s, 12.4, 0.2), F(s, 15.0, 0.2)], 0.1, 6)
            for s in (-1.05, -0.45, 0.45, 1.05):                                              # the open gallery: little columns, in pairs
                k.pipe(Q, [F(s, 19.5, -0.25), F(s, 20.9, -0.25)], 0.13, 7)
                k.box(Q, (0.42, 0.28, 0.5), (s, 20.85, -0.25), F)
                k.box(Q, (0.36, 0.2, 0.4), (s, 19.45, -0.25), F)
        k.poly(m["hole"], F(-hw, 19.5, -1.3), F(hw, 19.5, -1.3), F(hw, 21.2, -1.3), F(-hw, 21.2, -1.3))
        k.poly(Q, F(-hw, 19.46, 0), F(hw, 19.46, 0), F(hw, 19.46, -1.4), F(-hw, 19.46, -1.4))
        k.box(b.Q, (2 * hw + 0.5, 0.35, 0.8), (0, 21.1, -0.1), F)
        k.poly(m["verd"], F(-hw - 0.3, 21.45, 0.35), F(hw + 0.3, 21.45, 0.35), (c[0], 22.9, 16.6))
    for i, p in enumerate(pts[1:-1]):
        a = math.pi - math.pi * i / 5
        F = facing(p[0], p[1], math.cos(a), math.sin(a))
        for y0, y1, w, d in ((-2.5, 11.0, 1.5, 0.55), (11.0, 18.7, 1.35, 0.42)):
            k.box(A, (w, y1 - y0, 0.9), (0, y0, d - 0.42), F)
            b.bosses(facing(p[0] + math.cos(a) * (d + 0.03), p[1] + math.sin(a) * (d + 0.03), math.cos(a), math.sin(a)), -w / 2, w / 2, max(0, y0), y1, 20, rnd, AM, 0.5, 0.0, 0.03)
            k.box(Q, (w + 0.35, 0.7, 1.1), (0, y1, d - 0.4), F)
        k.box(A, (0.95, 1.5, 0.5), (0, 19.4, 0.05), F)
    # a low doorway between the choir and the tower, and steps
    D = facing(7.0, 15.6, 1, 0)
    k.arch(A, D, -1.0, 2.4, -2.5, 5.4, 0.6, 1.3, 3.2, -0.2, 1.0, 8, (0.35, 0.1), m["hole"])
    k.poly(A, D(-1.0, 5.4, 0), D(2.4, 5.4, 0), D(2.4, 7.0, -2.4), D(-1.0, 7.0, -2.4))
    return b.node("porta-nigra", 6.0)


def church_paints():
    return {
        "dom": mat("td_stone", 0xB39D77, 0.95), "dom2": mat("td_old", 0x9C8764, 0.96), "dtr": mat("td_trim", 0xC4B18B, 0.94), "dsl": mat("td_slate", 0x4B4F57, 0.8), "dsl2": mat("td_slate2", 0x5B5F66, 0.82),
        "d1": mat("td_sand", 0xC9B690, 0.95), "d2": mat("td_sand2", 0x8E7A5A, 0.96), "d3": mat("td_sand3", 0xA7876A, 0.95), "d4": mat("td_sand4", 0xD3C5A4, 0.94), "d5": mat("td_sand5", 0x9F8F74, 0.96),
        "rd": mat("td_red", 0xA5614C, 0.93), "wh": mat("td_white", 0xDCD0B6, 0.93), "gilt": mat("td_gilt", 0xE3B94A, 0.3, 0.85), "gdoor": mat("td_door", 0x3E5A4B, 0.7),
        "lf": mat("tl_stone", 0xA99168, 0.95), "lf2": mat("tl_old", 0x8D7853, 0.96), "ltr": mat("tl_trim", 0xB9A27A, 0.94),
    }


DOM = ("d1", "d2", "d3", "d4", "d5", "dom2")


class Church(Trier):
    def __init__(self, stone="dom", trim="dtr"):
        super().__init__()
        self.m = {**self.m, **church_paints()}
        self.W, self.Q = self.m[stone], self.m[trim]

    def lit(self, F, s, y, h, half, d=0.0, back="pane", ring=0.3, stones=True, sill=True):
        """A round-headed window, its head of red and white stones by turns: h its glass, half its half width."""
        k = self.k
        self.arch(back, F, s, y, half, y + h - half, d + 0.03, 8)
        self.ring("dtr", F, s, half, y + h - half, 0.12, d, d + 0.14, 10, y)
        if stones:
            self.voussoirs(F, s, half + 0.12, y + h - half, ring, d + 0.05, max(7, 2 * int(half * 5) + 1), ("rd", "wh"))
        for i in range(1, 3):
            q = s - half + 2 * half * i / 3
            self.rect("iron", F, q - 0.03, q + 0.03, y, y + h - half * 0.5, d + 0.06)
        for i in range(1, max(2, int(h / 0.9))):
            v = y + (h - half) * i / max(2, int(h / 0.9))
            self.rect("iron", F, s - half, s + half, v - 0.03, v + 0.03, d + 0.055)
        if sill:
            k.box(self.Q, (2 * half + 0.5, 0.2, 0.3), (s, y - 0.2, d + 0.1), F)

    def holes(self, F, s0, s1, n, y0, h, d=0.0, deep=1.0, back="hole", post=0.17, wide=0.2, stones=True):
        """A row of round arches on little columns, open into the dark."""
        k = self.k
        w = (s1 - s0) / n
        half = w / 2 - wide / 2
        sp = y0 + h - half
        k.arch(self.W, F, s0 - 0.02, s1 + 0.02, y0, y0 + h + 0.05, (s0 + s1) / 2, 0.001, y0, y0, 0.01) if False else None
        for i in range(n):
            c = s0 + w * (i + 0.5)
            self.arch(back, F, c, y0, half, sp, d + 0.03, 8)
            self.ring("dtr", F, c, half, sp, wide * 0.9, d, d + 0.2, 8)
            if stones:
                self.voussoirs(F, c, half + wide * 0.7, sp, 0.28, d + 0.06, 7, ("rd", "wh"))
        for i in range(n + 1):
            s = s0 + w * i
            k.pipe(self.m["wh"], [F(s, y0, d + 0.16), F(s, sp - 0.1, d + 0.16)], post, 7)
            k.box(self.Q, (0.5, 0.26, 0.42), (s, sp - 0.24, d + 0.14), F)
        k.box(self.Q, (s1 - s0 + 0.7, 0.24, 0.5), ((s0 + s1) / 2, y0 - 0.24, d + 0.14), F)

    def frieze_(self, F, s0, s1, y, d=0.0, step=0.8, out=0.35, n=None):
        """A moulding on a run of small round arches."""
        k = self.k
        n = n or max(1, round((s1 - s0) / 3))
        k.grid(self.Q, [[F(mix(s0, s1, i / n), a, d + q) for i in range(n + 1)] for q, a in ((0.0, y), (out, y + 0.2), (out, y + 0.5), (0.0, y + 0.72))], angle=20)
        c = max(1, round((s1 - s0) / step))
        w = (s1 - s0) / c
        for i in range(c):
            self.ring("dtr", F, s0 + w * (i + 0.5), w * 0.34, y - w * 0.36, w * 0.16, d, d + 0.13, 5)

    def strips(self, F, ss, y0, y1, w=0.6, d=0.0, out=0.16):
        for s in ss:
            self.rect(self.Q, F, s - w / 2, s + w / 2, y0, y1, d + out)
            for e in (-1, 1):
                self.k.poly(self.Q, F(s + e * w / 2, y0, d), F(s + e * w / 2, y0, d + out), F(s + e * w / 2, y1, d + out), F(s + e * w / 2, y1, d))

    def course(self, F, s0, s1, y0, y1, step=3.0, rnd=None, n=None, skip=(), d=0.0):
        wall(self.k, self.W, F, s0, s1, y0, y1, d, step)
        if rnd:
            self.bosses(F, s0, s1, max(y0, 0), y1, int((s1 - s0) * (y1 - max(0, y0)) * 0.5) if n is None else n, rnd, DOM, 0.42, d, 0.035, skip)

    def cone(self, x, z, r, y, tall, n=18, m="dsl", cross=True):
        k = self.k
        k.turned(self.m[m], [(r + 0.35, y - 0.1), (r + 0.1, y + 0.5), (r * 0.55, y + tall * 0.5), (0.1, y + tall)], n, (x, 0, z), angle=28)
        if cross:
            k.ball(self.m["gilt"], 0.26, (x, y + tall + 0.15, z), segs=8, rings=6)
            k.pipe(self.m["iron"], [(x, y + tall, z), (x, y + tall + 1.7, z)], 0.06, 5)
            k.box(self.m["iron"], (0.1, 0.1, 0.8), (x, y + tall + 1.15, z))

    def hip(self, x0, x1, z0, z1, y0, y1, m="dsl", over=0.6, ridge=0.0):
        """A roof of four slopes over a block, coming to a point ( or a ridge that long, along x )."""
        k = self.k
        cx, cz = (x0 + x1) / 2, (z0 + z1) / 2
        a = [(x0 - over, z0 - over), (x1 + over, z0 - over), (x1 + over, z1 + over), (x0 - over, z1 + over)]
        top = [(cx - ridge / 2, cz), (cx + ridge / 2, cz)]
        T = [top[0], top[1], top[1], top[0]]
        for i in range(4):
            j = (i + 1) % 4
            n = 4
            rows = [[(mix(mix(a[i][0], T[i][0], t), mix(a[j][0], T[j][0], t), q / n), mix(y0, y1, t), mix(mix(a[i][1], T[i][1], t), mix(a[j][1], T[j][1], t), q / n)) for q in range(n + 1)] for t in (0, 0.4, 0.8, 1)]
            k.grid(self.m[m], rows, angle=15)
        k.poly(self.Q, *[(x, y0 - 0.02, z) for x, z in a])


# ------------------------------------------------------------------------ the cathedral
def dom():
    # heading 107.5: x from the square to the choir, z to the south; 0 = 49.756203, 6.64358; y 0 the square.
    b = Church()
    b.few = 0.12                                                                              # ( how many odd stones: the file's size )
    k, m = b.k, b.m
    rnd = random.Random(1037)
    BASE = -3.0
    # ---- the round west choir, in three storeys
    cx, cz, r = -40.3, 0.15, 9.6
    R = b.bend(cx, cz, r, math.pi / 2)
    L = math.pi * r
    b.course(R, 0, L, BASE, 10.0, 1.6, rnd, 210)
    b.strips(R, [L * i / 14 for i in range(1, 14)], 0, 9.4, 0.5)
    b.frieze_(R, 0, L, 9.9, step=0.75, n=26)
    win = [L * (i + 0.5) / 5 for i in range(5)]
    b.course(R, 0, L, 10.6, 20.4, 1.6, rnd, 200, [(s - 1.9, s + 1.9, 10, 19) for s in win])
    for s in win:
        b.lit(R, s, 11.6, 6.2, 1.25, 0, "pane", 0.55)
    b.frieze_(R, 0, L, 20.2, step=0.75, n=26)
    win = [L * (i + 0.5) / 7 for i in range(7)]
    b.course(R, 0, L, 20.9, 27.4, 1.6, rnd, 130, [(s - 1.3, s + 1.3, 21, 27) for s in win])
    for s in win:
        b.lit(R, s, 22.3, 3.4, 0.75, 0, "pane", 0.35)
    k.grid(b.Q, [[R(L * i / 26, y, d) for i in range(27)] for d, y in ((0, 26.9), (0.5, 27.3), (0.5, 27.8), (0, 27.9))], angle=20)
    n = 26
    k.grid(m["dsl"], [[(cx + q * math.cos(math.pi / 2 + math.pi * i / n), y, cz + q * math.sin(math.pi / 2 + math.pi * i / n)) for i in range(n + 1)] for q, y in ((r + 0.75, 27.75), (r * 0.5, 30.2), (0.4, 32.0))], angle=30)
    # ---- the front each side of it: a deep porch, two open galleries, a tower over them, a round stair beside
    for sg in (-1, 1):
        c = cz + sg * 14.4
        F = facing(-39.9, c, -1, 0)
        w = 5.0
        k.arch(b.W, F, -w, w, BASE, 14.3, 0, 3.75, 9.2, BASE, 2.4, 14, None, m["dom2"], False, m["dom2"])
        b.bosses(F, -w, w, 0, 14.2, 90, rnd, DOM, 0.42, 0, 0.035, [(-5.0, 5.0, 6.5, 14.6), (-3.9, 3.9, 0, 9)])
        for g, (a, wd, st) in enumerate(((3.75, 1.05, 19), (3.1, 0.62, 17))):
            G = F if g == 0 else facing(F(0, 0, -0.9)[0], c, -1, 0)
            b.voussoirs(G, 0, a, 9.2, wd, 0.05, st, ("wh", "rd"))
            if g:
                k.grid(b.Q, [[F(q * math.cos(math.pi * i / 14), 9.2 + q * math.sin(math.pi * i / 14), d) for i in range(15)] for q, d in ((3.1, -0.9), (3.1, -2.4))], angle=30)
            for e in (-1, 1):
                k.box(b.W, (3.75 - 3.1, 9.2 - BASE, 1.5), (e * 3.42, BASE, -1.65), F) if g else None
                k.pipe(m["wh"], [G(e * (a + 0.05), 0.4, 0.12), G(e * (a + 0.05), 8.7, 0.12)], 0.2, 8)
                k.box(b.Q, (0.9, 0.45, 0.6), (e * (a + 0.05), 8.75, 0.1), G)
        for i in range(9):                                                                  # the pattern of tiles in its head
            for j in range(7):
                s, y = -2.7 + 0.675 * i, 9.5 + 0.42 * j
                if math.hypot(s, y - 9.2) < 2.8:
                    k.poly(m["rd"], *[F(s + p * 0.3, y + q * 0.17, -2.36) for p, q in ((-1, 0), (0, -1), (1, 0), (0, 1))])
        k.box(b.Q, (6.4, 0.35, 0.3), (0, 9.0, -2.3), F)
        b.arch("gdoor" if sg < 0 else "hole", F, 0, 0, 1.15, 2.9, -2.33, 8)
        b.ring("dtr", F, 0, 1.15, 2.9, 0.4, -2.4, -2.2, 10, 0)
        b.course(F, -w, w, 14.3, 25.1, 2.6, rnd, 100, [(-4.0, 4.0, 14, 22.8)])
        b.holes(F, -3.5, 3.5, 4, 14.9, 3.0)
        b.holes(F, -2.7, 2.7, 3, 19.7, 2.5)
        b.frieze_(F, -w, w, 18.6, step=5.0, out=0.3)
        k.grid(m["dsl"], [[F(s, y, d) for s in (-w - 0.6, 0, w + 0.4)] for d, y in ((0.65, 25.0), (0.65, 25.25), (-1.4, 26.1))], angle=20)
        # the round stair
        X, Z, q = -40.7, cz + sg * 22.6, 3.65
        S = b.bend(X, Z, q, 0.0)
        C = TAU * q
        for y0, y1, st in ((BASE, 10.0, 9), (10.6, 19.6, 9), (20.2, 27.6, 9), (28.2, 33.0, 0)):
            b.course(S, 0, C, y0, y1 + 0.2, 1.5, rnd, int((y1 - max(0, y0)) * 8))
            if st:
                b.strips(S, [C * i / st for i in range(st)], max(0, y0), y1 - 0.4, 0.42, 0, 0.13)
        for y in (9.9, 19.5, 27.5):
            b.frieze_(S, 0, C, y, step=0.76, out=0.3, n=20)
        k.turned(b.Q, [(q, 32.8), (q + 0.45, 33.1), (q + 0.45, 33.5), (q, 33.6)], 24, (X, 0, Z), angle=25)
        for i in range(5):
            a = math.pi * (0.55 + 0.45 * i)
            G = facing(X + math.cos(a) * q, Z + math.sin(a) * q, math.cos(a), math.sin(a))
            b.holes(G, -0.85, 0.85, 2, 29.6, 1.9, 0.06, stones=False, post=0.11, wide=0.16)
        for i, y in enumerate((3.0, 6.6, 12.4, 16.0, 22.0, 25.0)):
            a = math.pi * (0.72 + 0.14 * i) if sg < 0 else math.pi * (1.28 - 0.14 * i)
            G = facing(X + math.cos(a) * q, Z + math.sin(a) * q, math.cos(a), math.sin(a))
            b.lit(G, 0, y, 1.2, 0.24, 0.05, "hole", 0.2, True, False)
        b.cone(X, Z, q, 33.5, 7.2)
    # the wall behind the round choir, its gable
    G = facing(-39.6, cz, -1, 0)
    wall(k, b.W, G, -9.4, 9.4, 25.1, 28.2, 0, 3)
    k.poly(b.W, G(-9.4, 28.2, 0), G(9.4, 28.2, 0), G(0, 34.0, 0))
    b.bosses(G, -6, 6, 28.2, 31.2, 26, rnd, DOM, 0.42, 0, 0.035)
    for e in (-1, 1):
        k.pipe(b.Q, [G(e * 9.6, 28.2, 0.1), G(0, 34.2, 0.1)], 0.32, 5)
        for i in range(9):
            t = (i + 0.7) / 10
            b.ring("dtr", G, e * mix(9.0, 0, t), 0.24, mix(28.2, 33.6, t) - 0.75, 0.12, 0, 0.14, 5)
    # ---- the two square towers
    for sg in (-1, 1):
        x0, x1, z0, z1 = -39.4, -26.8, *sorted((cz + sg * 8.6, cz + sg * 21.2))
        zc = (z0 + z1) / 2
        for nx, nz in ((-1, 0), (1, 0), (0, -1), (0, 1)):
            F = facing((x0 if nx < 0 else x1) if nx else (x0 + x1) / 2, (z0 if nz < 0 else z1) if nz else zc, nx, nz)
            h = 6.3
            low = BASE if nz == sg else 25.0
            front = nx < 0
            b.course(F, -h, h, low, 33.0, 3.2, rnd, 170 if front or nz == sg else 70)
            if nz == sg:                                                                    # its flank, to the lane
                for y, hh in ((4.0, 8.0), (16.5, 7.0)):
                    b.lit(F, 1.0 * sg, y, hh, 1.5, 0, "pane", 0.55)
                for y in (10.0 + 4, 25.0):
                    b.frieze_(F, -h, h, y, step=0.9)
            if sg > 0 and front:
                for s in (-2.0, 2.0):
                    b.arch("d5", F, s, 26.6, 1.3, 29.4, 0.05, 8)
                    b.ring("dtr", F, s, 1.3, 29.4, 0.25, 0, 0.15, 10, 26.6)
            else:
                for s in (-2.2, 2.2):
                    b.lit(F, s, 26.4, 4.0, 1.0, 0, "pane", 0.4)
            b.frieze_(F, -h, h, 32.8, step=20)
            b.course(F, -h, h, 33.4, 40.0, 3.2, rnd, 90, [(-4.4, 4.4, 34.6, 38.8)])
            for s in (-2.6, 2.6):
                b.holes(F, s - 1.35, s + 1.35, 2, 35.4, 2.6, 0, back="dark", wide=0.24, post=0.14)
            if sg < 0:
                k.box(b.Q, (2 * h + 0.9, 0.5, 0.7), (0, 39.7, 0.1), F)
            else:
                b.frieze_(F, -h, h, 39.8, step=20)
                b.course(F, -h, h, 40.4, 48.4, 3.2, rnd, 70, [(-4.2, 4.2, 41, 47)])
                for s in (-2.4, 2.4):
                    b.pointed(F, s, 42.0, 47.0, 1.15, 0.0, 1, 0.24, True, "dark")
                    for i in range(5):
                        b.rect("dsl2", F, s - 1.1, s + 1.1, 42.2 + 0.55 * i, 42.42 + 0.55 * i, 0.09)
                k.box(b.Q, (2 * h + 1.0, 0.5, 0.8), (0, 48.3, 0.1), F)
                b.rail(F, -h - 0.4, h + 0.4, 48.8, 0.35, 1.1, None, 1.0)
        if sg < 0:
            b.hip(x0, x1, z0, z1, 40.15, 50.0)
            X, Z, T = (x0 + x1) / 2, zc, 50.0
            for nx, nz in ((-1, 0), (0, 1)):
                b.shed(facing(X + nx * 4.3, Z + nz * 4.3, nx, nz), 0, 43.0, 0.2, 0.9, 1.0, 1.4, "dsl", "dtr")
        else:
            X, Z, T = (x0 + x1) / 2, zc, 66.0
            k.turned(m["dsl"], [(7.2, 48.9), (5.0, 50.6), (3.9, 52.6), (2.0, 59.4), (0.14, T)], 8, (X, 0, Z), turn=TAU / 16, angle=20)
            for nx, nz in ((-1, 0), (0, 1), (0, -1)):
                b.shed(facing(X + nx * 3.3, Z + nz * 3.3, nx, nz), 0, 53.6, 0.0, 0.8, 1.6, 1.5, "dsl", "dsl2")
            for i in range(4):
                a = TAU * (i + 0.5) / 4
                k.turned(m["dsl"], [(0.32, 48.9), (0.32, 51.0), (0.05, 53.6)], 6, (X + math.cos(a) * 6.6, 0, Z + math.sin(a) * 6.6), angle=25)
            # its clock: gilded figures and hands on the bare stone
            F = facing(x0, zc, -1, 0)
            k.poly(m["dom2"], *[F(2.15 * math.cos(TAU * i / 32), 31.3 + 2.15 * math.sin(TAU * i / 32), 0.45) for i in range(32)])
            k.grid(m["gilt"], [[F(q * math.cos(TAU * i / 32), 31.3 + q * math.sin(TAU * i / 32), 0.5) for i in range(32)] for q in (2.1, 2.28)], True)
            for i in range(12):
                a = TAU * i / 12
                k.poly(m["gilt"], *[F(math.cos(a) * q - math.sin(a) * e, 31.3 + math.sin(a) * q + math.cos(a) * e, 0.52) for q, e in ((1.5, -0.09), (2.0, -0.11), (2.0, 0.11), (1.5, 0.09))])
            for a, q, e in ((1.15, 1.75, 0.09), (-0.5, 1.2, 0.13)):
                k.poly(m["gilt"], *[F(math.cos(a) * u - math.sin(a) * v, 31.3 + math.sin(a) * u + math.cos(a) * v, 0.55) for u, v in ((-0.4, -e), (q, -0.03), (q, 0.03), (-0.4, e))])
        k.pipe(m["verd"], [(X, T - 0.4, Z), (X, T + 1.2, Z)], [0.22, 0.12], 6)
        k.ball(m["gilt"], 0.42, (X, T + 1.4, Z), segs=9, rings=6)
        k.pipe(m["iron"], [(X, T + 1.4, Z), (X, T + 4.0, Z)], 0.07, 5)
        k.box(m["iron"], (0.1, 0.12, 1.5), (X, T + 3.0, Z))
    # ---- the long body: aisles, the higher nave, the great square of the Roman hall
    E = 30.0
    for sg in (-1, 1):
        S = facing((-26.8 + E) / 2, cz + sg * 21.0, 0, sg)
        h = (E + 26.8) / 2
        wins = [mix(-h + 4, h - 4, i / 6) for i in range(7)]
        b.course(S, -h, h, BASE, 21.0, 3.6, rnd, 260, [(s - 2, s + 2, 5, 19) for s in wins])
        for i, s in enumerate(wins):
            b.lit(S, s, 6.0, 10.5, 1.55, 0, "pane", 0.55)
        b.strips(S, [mix(-h + 0.6, h - 0.6, i / 7) for i in range(8)], 0, 20.0, 1.1, 0, 0.5)
        b.frieze_(S, -h, h, 20.4, step=1.0, out=0.45)
        n = 12
        k.grid(m["dsl"], [[(mix(-26.8, E, i / n), y, cz + sg * z) for i in range(n + 1)] for z, y in ((21.7, 21.0), (15.5, 25.4), (8.6, 29.6))], angle=20)
        N = facing((-26.8 + E) / 2, cz + sg * 8.6, 0, sg)
        wall(k, b.W, N, -h, h, 28.5, 31.0, 0, 4)
        k.grid(m["dsl"], [[(mix(-39.6 if j else -39.6, E, i / n), y, cz + sg * z) for i in range(n + 1)] for j, (z, y) in enumerate(((9.2, 28.0 + 3.0), (4.6, 34.4), (0.0, 37.6)))], angle=20)
        for i in range(3):
            b.shed(facing(-16 + 16 * i, cz + sg * 15.5, 0, sg), 0, 25.4, 0.0, 1.5, 0.8, 2.2, "dsl", "dtr")
    for x, nx in ((E, 1), (-39.6, -1)):
        P = facing(x, cz, nx, 0)
        wall(k, b.W, P, -21.0 if nx > 0 else -8.6, 21.0 if nx > 0 else 8.6, BASE if nx > 0 else 28.0, 21.0 if nx > 0 else 31.0, 0, 4)
        if nx > 0:
            k.poly(b.W, P(-21, 21, 0), P(21, 21, 0), P(8.6, 29.6, 0), P(8.6, 31, 0), P(0, 37.6, 0), P(-8.6, 31, 0), P(-8.6, 29.6, 0))
        else:
            k.poly(m["dsl2"], P(-9.2, 31, 0), P(9.2, 31, 0), P(0, 37.6, 0))
    # ---- the east end: two towers, the choir, the round room for the robe with its curved roof
    for sg in (-1, 1):
        x0, x1, z0, z1 = 30.0, 39.4, *sorted((cz + sg * 8.0, cz + sg * 15.6))
        for nx, nz, h in ((1, 0, 3.8), (0, -1, 4.7), (0, 1, 4.7), (-1, 0, 3.8)):
            F = facing((x0 if nx < 0 else x1) if nx else (x0 + x1) / 2, (z0 if nz < 0 else z1) if nz else (z0 + z1) / 2, nx, nz)
            b.course(F, -h, h, BASE if nx >= 0 else 20, 35.0, 3.6, rnd, 90)
            for y in (18.0, 26.5):
                b.frieze_(F, -h, h, y, step=0.95)
            b.holes(F, -1.6, 1.6, 2, 30.0, 3.0, 0, back="dark")
            b.holes(F, -1.6, 1.6, 2, 21.5, 2.8, 0, back="dark")
            k.box(b.Q, (2 * h + 0.8, 0.5, 0.7), (0, 34.7, 0.1), F)
        b.hip(x0, x1, z0, z1, 35.15, 43.5)
        k.pipe(m["iron"], [((x0 + x1) / 2, 43, (z0 + z1) / 2), ((x0 + x1) / 2, 46, (z0 + z1) / 2)], 0.08, 5)
    pts = [(30.0, -9.4), (39.5, -9.4), (46.0, -5.6), (49.6, 0.15), (46.0, 5.9), (39.5, 9.7), (30.0, 9.7)]
    for p, q in zip(pts, pts[1:]):
        F, h = b.edge(p, q, (38, 0.15))
        b.course(F, -h, h, BASE, 24.0, 3.2, rnd, 70)
        b.lit(F, 0, 10.0, 9.0, 1.4, 0, "pane", 0.5)
        b.frieze_(F, -h, h, 23.2, step=0.9, out=0.45)
        k.grid(m["dsl"], [[F(-h - 0.4, 24.0, 0.6), F(h + 0.4, 24.0, 0.6)], [(39.0, 33.0, 0.15), (39.0, 33.0, 0.15)]] if False else [[F(-h - 0.4, 24.0, 0.6), F(h + 0.4, 24.0, 0.6)], [(38.99, 33.0, 0.15), (39.01, 33.0, 0.15)]], angle=20)
    k.turned(b.W, [(7.6, BASE), (7.6, 15.0)], 8, (56.0, 0, 0.15), turn=TAU / 16, angle=20)
    k.turned(b.Q, [(7.6, 14.6), (8.2, 15.0), (8.2, 15.6), (7.6, 15.8)], 8, (56.0, 0, 0.15), turn=TAU / 16, angle=20)
    k.turned(m["dsl"], [(8.3, 15.6), (6.8, 17.2), (6.4, 19.0), (5.4, 21.0), (3.2, 22.4), (1.7, 23.2)], 8, (56.0, 0, 0.15), turn=TAU / 16, angle=25)
    k.turned(b.Q, [(1.6, 23.0), (1.6, 26.0), (2.0, 26.2)], 8, (56.0, 0, 0.15), turn=TAU / 16, angle=25)
    k.turned(m["dsl"], [(2.1, 26.1), (1.7, 27.2), (0.7, 28.4), (0.1, 30.4)], 8, (56.0, 0, 0.15), turn=TAU / 16, angle=30)
    for i in range(8):
        a = TAU * i / 8
        F = facing(56.0 + math.cos(a) * 7.03, 0.15 + math.sin(a) * 7.03, math.cos(a), math.sin(a))
        b.lit(F, 0, 5.0, 6.0, 1.1, 0, "pane", 0.3, False)
        b.arch("dark", facing(56.0 + math.cos(a) * 1.5, 0.15 + math.sin(a) * 1.5, math.cos(a), math.sin(a)), 0, 23.6, 0.36, 25.1, 0.03, 6)
    return b.node("trierer-dom", 7.0)


# ------------------------------------------------------------------------ Our Lady's: a Gothic cross in a ring of chapels
def liebfrauen():
    # heading 107.5: x from its door to its choir, z to the south; 0 = 49.755821, 6.643125; y 0 the lane.
    b = Church("lf", "ltr")
    k, m = b.k, b.m
    b.m["dtr"] = m["ltr"]
    rnd = random.Random(1230)
    LM = ("lf2", "d2", "d3", "ltr", "d5")
    BASE = -3.0
    C = (-3.0, 1.9)                                                                         # the crossing's middle
    LOW, HIGH = 12.6, 24.6
    A = 5.6                                                                                 # half the width of the arms

    def bay(F, h, y0, y1, half, sill, top, bars=2, n=30, bt=()):
        """A stretch of wall with one great window; bt: where buttresses stand."""
        wall(k, b.W, F, -h, h, y0, y1, 0, 2.8)
        b.bosses(F, -h, h, max(y0, 0), y1, n, rnd, LM, 0.42, 0, 0.03, [(-half - 0.4, half + 0.4, sill - 0.3, top + 0.6)])
        b.pointed(F, 0, sill, top, half, 0.02, bars, 0.3)
        for i in range(1, 6):
            v = sill + (top - half * 1.5 - sill) * i / 6
            b.rect("iron", F, -half, half, v - 0.03, v + 0.03, 0.055)

    # ---- the low ring: chapels bulging out between the arms, three sides each
    ring = 19.2
    for q in range(4):
        a0 = math.pi / 4 + math.pi / 2 * q
        for j, da in enumerate((-0.42, 0.0, 0.42)):
            for e in (-1, 1) if j == 1 else (0,):
                pass
        spots = [a0 + d for d in (-0.74, -0.45, -0.17, 0.17, 0.45, 0.74)]
        rr = [ring - 3.4, ring - 0.5, ring + 0.3, ring + 0.3, ring - 0.5, ring - 3.4]
        pts = [(C[0] + r * math.cos(a), C[1] + r * math.sin(a)) for a, r in zip(spots, rr)]
        for i, (p, s) in enumerate(zip(pts, pts[1:])):
            F, h = b.edge(p, s, C)
            bay(F, h, BASE, LOW, min(1.55, h - 0.8), 2.6, 11.4, 1, 22)
            k.box(b.Q, (2 * h + 0.3, 0.45, 0.6), (0, LOW - 0.3, 0.1), F)
            k.poly(m["dsl"], F(-h - 0.2, LOW + 0.1, 0.35), F(h + 0.2, LOW + 0.1, 0.35), (mix(p[0], C[0], 0.44) * 0.5 + mix(s[0], C[0], 0.44) * 0.5, 18.2, mix(p[1], C[1], 0.44) * 0.5 + mix(s[1], C[1], 0.44) * 0.5))
        for p in pts:
            a = math.atan2(p[1] - C[1], p[0] - C[0])
            b.buttress(facing(p[0], p[1], math.cos(a), math.sin(a)), 0, BASE, 10.6, 0.95, 1.5, 0.3, 3.6, 3, True)
        # the upper wall stepping back over them
        inner = [(C[0] + 13.2 * math.cos(a0 + d), C[1] + 13.2 * math.sin(a0 + d)) for d in (-0.42, 0.0, 0.42)]
        for p, s in zip(inner, inner[1:]):
            F, h = b.edge(p, s, C)
            bay(F, h, LOW, HIGH - 5.2, 1.4, 14.6, 18.6, 1, 12)
            k.box(b.Q, (2 * h + 0.3, 0.4, 0.5), (0, HIGH - 5.4, 0.1), F)
            k.poly(m["dsl"], F(-h - 0.2, HIGH - 5.0, 0.35), F(h + 0.2, HIGH - 5.0, 0.35), (C[0] + 6.5 * math.cos(a0), 25.6, C[1] + 6.5 * math.sin(a0)))
    # ---- the four arms, a gable on each; the front one with the great door
    for (nx, nz), far, eave in (((-1, 0), 18.4, HIGH), ((0, -1), 18.0, HIGH), ((0, 1), 18.4, HIGH), ((1, 0), 21.5, HIGH)):
        F = facing(C[0] + nx * far, C[1] + nz * far, nx, nz)
        front = nx < 0
        if nx <= 0:
            if front:
                b.portal(F, -A, A, BASE, 12.6, 0, 8.4, 3.0, 1.75, 0.0, 2.2, 5, 3, 1, 5, b.W)
                b.bosses(F, -A, A, 0, 12.4, 40, rnd, LM, 0.42, 0, 0.03, [(-3.9, 3.9, 0, 10.6)])
                for e in (-1, 1):
                    b.figure("npale", F, e * 4.5, 9.2, 2.1, 0.5)
                    k.box(b.Q, (0.8, 0.5, 0.9), (e * 4.5, 8.7, 0.45), F)
            else:
                bay(F, A, BASE, 12.6, 2.2, 3.0, 11.4, 2, 50)
            G = F
            wall(k, b.W, G, -A, A, 12.6, eave, 0, 3)
            b.pointed(G, 0, 14.2, 23.8, 2.3, 0.02, 2, 0.36)
            for e in (-1, 1):
                b.figure("npale", G, e * 3.9, 15.6, 2.0, 0.45)
                k.box(b.Q, (0.7, 0.5, 0.8), (e * 3.9, 15.1, 0.4), G)
            k.box(b.Q, (2 * A, 0.4, 0.5), (0, 12.5, 0.1), G)
            top = eave + 8.6
            k.poly(b.W, G(-A, eave, 0), G(A, eave, 0), G(0, top, 0))
            k.box(b.Q, (2 * A + 0.4, 0.4, 0.5), (0, eave - 0.2, 0.1), G)
            for s, w, y in ((-2.0, 0.6, eave + 0.8), (0, 0.85, eave + 0.8), (2.0, 0.6, eave + 0.8)):
                b.pointed(G, s, y, y + (3.6 if s == 0 else 2.4), w, 0.02, 0, 0.16, False, "lf2" if s else "dark")
                b.figure("npale", G, s, y + 0.1, 1.6, 0.3) if s else None
            for e in (-1, 1):
                b.bar(G, (e * (A + 0.2), eave + 0.1), (0, top + 0.3), 0.42, 0.5, b.Q)
                for i in range(5):                                                           # the leaves up its edge
                    t = (i + 0.8) / 5.6
                    k.ball(b.Q, 0.26, G(e * mix(A + 0.3, 0.1, t), mix(eave + 0.3, top + 0.6, t), 0.1), segs=6, rings=4)
            k.box(b.Q, (0.24, 1.7, 0.24), (0, top + 0.2, -0.1), G)
            k.box(b.Q, (1.0, 0.24, 0.24), (0, top + 1.0, -0.1), G)
        for e in (-1, 1):                                                                    # its flanks, buttresses at the corners
            H = facing(C[0] + nx * (far + A) / 2 - nz * e * A, C[1] + nz * (far + A) / 2 + nx * e * A, -nz * e, nx * e)
            h = (far - A) / 2
            wall(k, b.W, H, -h, h, 11.0 if nx <= 0 else BASE, eave, 0, 3)
            q = 1 if (H.t[0] * nx + H.t[1] * nz) > 0 else -1
            b.pointed(H, q * (h - 2.6), 14.6, 23.2, 1.25, 0.02, 1, 0.26)
            k.box(b.Q, (2 * h, 0.4, 0.5), (0, eave - 0.2, 0.1), H)
            if nx <= 0:
                b.buttress(F, e * (A - 0.1), BASE, 21.5, 1.3, 2.0, 0.4, 5.0, 4, True)
                b.buttress(H, q * (h - 0.6), BASE, 21.5, 1.3, 1.8, 0.4, 5.0, 4, True)
        rows = [[(C[0] + nx * mix(far + 0.3, 4.0, i / 5) - nz * w, y, C[1] + nz * mix(far + 0.3, 4.0, i / 5) + nx * w) for i in range(6)] for w, y in ((-A - 0.5, eave), (-A / 2, eave + 4.5), (0, eave + 8.7), (A / 2, eave + 4.5), (A + 0.5, eave))]
        k.grid(m["dsl"], rows, angle=20)
    # ---- the choir's five-sided end, two rows of windows
    x0 = C[0] + 21.5
    pts = [(x0, C[1] - A), (x0 + 5.2, C[1] - A), (x0 + 9.4, C[1] - 2.4), (x0 + 9.4, C[1] + 2.4), (x0 + 5.2, C[1] + A), (x0, C[1] + A)]
    for i, (p, s) in enumerate(zip(pts, pts[1:])):
        F, h = b.edge(p, s, (x0 + 2, C[1]))
        bay(F, h, BASE, 13.0, min(1.5, h - 0.8), 3.0, 12.0, 1, 18)
        bay(F, h, 13.0, HIGH, min(1.5, h - 0.8), 14.4, 23.4, 1, 14)
        k.box(b.Q, (2 * h + 0.3, 0.45, 0.6), (0, HIGH - 0.3, 0.1), F)
        k.poly(m["dsl"], F(-h - 0.2, HIGH, 0.4), F(h + 0.2, HIGH, 0.4), (x0 + 0.5, HIGH + 8.7, C[1]))
    for p in pts[1:-1]:
        a = math.atan2(p[1] - C[1], p[0] - x0 - 2)
        b.buttress(facing(p[0], p[1], math.cos(a), math.sin(a)), 0, BASE, 21.5, 1.0, 1.7, 0.34, 4.4, 4, True)
    # ---- the square tower over the crossing, round-headed windows in pairs, a plain slate roof
    T = 6.1
    for nx, nz in ((-1, 0), (1, 0), (0, -1), (0, 1)):
        F = facing(C[0] + nx * T, C[1] + nz * T, nx, nz)
        wall(k, b.W, F, -T, T, 24.0, 40.2, 0, 3.0)
        b.bosses(F, -T, T, 30.0, 40.0, 60, rnd, LM, 0.42, 0, 0.03, [(-5, 5, 34, 39.4)])
        for s in (-2.9, 2.9):
            b.holes(F, s - 1.75, s + 1.75, 2, 34.6, 4.2, 0, back="dark", wide=0.4, post=0.18, stones=False)
            b.ring("ltr", F, s, 2.0, 37.5, 0.3, 0, 0.22, 12)
        k.box(b.Q, (2 * T + 0.4, 0.4, 0.4), (0, 33.4, 0.1), F)
        k.box(b.Q, (2 * T + 0.9, 0.55, 0.7), (0, 39.9, 0.1), F)
        for i in range(17):
            k.box(b.Q, (0.3, 0.35, 0.3), (mix(-T + 0.3, T - 0.3, i / 16), 39.5, 0.12), F)
        for e in (-1, 1):
            k.box(b.W, (1.1, 16.0, 0.4), (e * (T - 0.55), 24.0, 0.15), F)
    b.hip(C[0] - T, C[0] + T, C[1] - T, C[1] + T, 40.4, 47.4, "dsl", 0.7, 5.0)
    for e in (-1, 1):
        k.pipe(m["iron"], [(C[0] + e * 2.5, 47.2, C[1]), (C[0] + e * 2.5, 49.0, C[1])], 0.07, 5)
        k.ball(m["gilt"], 0.22, (C[0] + e * 2.5, 48.4, C[1]), segs=7, rings=5)
    # two slim round stair towers beside the front
    for e in (-1, 1):
        X, Z = C[0] - 15.4, C[1] + e * 9.6
        k.turned(b.W, [(1.7, BASE), (1.7, 17.4)], 10, (X, 0, Z), angle=30)
        for y in (6.2, 12.4, 17.0):
            k.turned(b.Q, [(1.7, y), (1.95, y + 0.15), (1.95, y + 0.4), (1.7, y + 0.5)], 10, (X, 0, Z), angle=30)
        b.cone(X, Z, 1.75, 17.5, 4.6, 10, "dsl", False)
    return b.node("liebfrauenkirche-trier", 7.0)


def town_paints():
    return {
        "br": mat("tb_brick", 0xA2664C, 0.96), "br2": mat("tb_brick2", 0x8E5943, 0.97), "br3": mat("tb_arch", 0xB8785A, 0.95), "br4": mat("tb_old", 0x96604E, 0.97), "br5": mat("tb_pale", 0xAE765C, 0.96),
        "rose": mat("tp_wall", 0xC9785F, 0.93), "cream": mat("tp_trim", 0xE6DCC8, 0.92), "white": mat("tp_statue", 0xF0EDE4, 0.85), "slate": mat("tp_slate", 0x454A53, 0.8), "gold": mat("tp_gilt", 0xD9B252, 0.35, 0.8),
        "swh": mat("ts_white", 0xE9E4D8, 0.93), "sred": mat("ts_red", 0xB0583F, 0.93), "rh": mat("ts_house", 0xC4775A, 0.93), "rht": mat("ts_housetrim", 0xD5906C, 0.93), "water": mat("tf_spray", 0xBFE3EE, 0.3),
    }


class Town(Trier):
    def __init__(self, stone="br", trim="br3"):
        super().__init__()
        self.m = {**self.m, **town_paints()}
        self.W, self.Q = self.m[stone], self.m[trim]

    def window(self, F, s, y0, y1, half, d=0.0, frame="cream", edge=0.18, head=True, bars=True):
        """A sash window laid on a wall: its stone frame, the glass, the white bars."""
        top = y1 - half if head else y1
        if head:
            self.arch(frame, F, s, y0 - edge, half + edge, top, d + 0.04, 6)
            self.arch("pane", F, s, y0, half, top, d + 0.08, 6)
        else:
            self.rect(frame, F, s - half - edge, s + half + edge, y0 - edge, y1 + edge, d + 0.04)
            self.rect("pane", F, s - half, s + half, y0, y1, d + 0.08)
        if bars:
            self.rect("cream", F, s - 0.04, s + 0.04, y0, y1 - 0.1, d + 0.11)
            self.rect("cream", F, s - half, s + half, y0 + (y1 - y0) * 0.55, y0 + (y1 - y0) * 0.55 + 0.07, d + 0.11)

    def statue(self, x, y, z, h, m="white"):
        k = self.k
        k.turned(self.m[m], [(h * 0.2, 0), (h * 0.12, h * 0.3), (h * 0.17, h * 0.62), (h * 0.07, h * 0.8)], 6, (x, y, z), angle=40)
        k.ball(self.m[m], h * 0.09, (x, y + h * 0.88, z), segs=6, rings=4)
        k.pipe(self.m[m], [(x, y + h * 0.66, z), (x + h * 0.22, y + h * 0.8, z + h * 0.12)], h * 0.035, 4)


# ------------------------------------------------------------------------ Constantine's hall: red Roman brick, tall blind arches, two rows of windows
def basilika():
    # heading 17: x to the apse ( north ), z to the east; 0 = 49.753514, 6.64343; y 0 the square.
    b = Town()
    k, m = b.k, b.m
    rnd = random.Random(310)
    X0, X1, Z, EAVE, RIDGE, BASE = -35.0, 27.4, 17.1, 29.5, 36.6, -3.0
    BR = ("br2", "br4", "br5", "br3")

    def bay(F, a, c, rows=((8.0, 14.6), (18.2, 25.4)), half=None, top=26.6, wh=None):
        mid, w = (a + c) / 2, c - a
        half = half or w * 0.37
        k.arch(b.W, F, a, c, BASE, EAVE, mid, half, top - half, 0.6, 1.0, 10, (0.45, 0.06), m["br2"])
        wh = wh or half * 0.68
        for y0, y1 in rows:
            b.arch("pane", F, mid, y0, wh, y1 - wh, -0.96, 8)
            b.ring("br3", F, mid, wh, y1 - wh, 0.42, -1.0, -0.86, 10, y0)
            for q in (-wh / 3, wh / 3):
                b.rect("iron", F, mid + q - 0.04, mid + q + 0.04, y0, y1 - wh * 0.4, -0.93)
            for i in range(1, 6):
                v = y0 + (y1 - wh - y0) * i / 5
                b.rect("iron", F, mid - wh, mid + wh, v - 0.04, v + 0.04, -0.93)

    for sg in (-1, 1):
        F = facing((X0 + X1) / 2, sg * Z, 0, sg)
        h = (X1 - X0) / 2
        for i in range(9):
            bay(F, -h + 2 * h * i / 9, -h + 2 * h * (i + 1) / 9)
        b.bosses(F, -h, h, 0, 5.5, 260, rnd, BR, 0.3, 0.0, 0.03)
        k.box(b.Q, (2 * h + 0.6, 0.6, 0.8), (0, EAVE, 0.1), F)
        for i in range(70):
            k.box(m["br4"], (0.35, 0.4, 0.45), (mix(-h, h, (i + 0.5) / 70), EAVE - 0.45, 0.15), F)
        k.poly(m["slate"], F(-h, EAVE + 0.55, 0.6), F(h, EAVE + 0.55, 0.6), F(h, RIDGE, -Z), F(-h, RIDGE, -Z))
    for x, nx in ((X0, -1), (X1, 1)):                                                        # the two gable ends
        F = facing(x, 0, nx, 0)
        wall(k, b.W, F, -Z, Z, BASE, EAVE, 0, 4.0)
        k.poly(b.W, F(-Z, EAVE, 0), F(Z, EAVE, 0), F(0, RIDGE + 0.4, 0))
        k.box(b.Q, (2 * Z + 0.4, 0.5, 0.6), (0, EAVE - 0.1, 0.1), F)
        for e in (-1, 1):
            b.bar(F, (e * (Z + 0.3), EAVE + 0.3), (0, RIDGE + 0.8), 0.55, 0.7, b.Q)
        if nx < 0:
            b.arch("br2", F, 0, 0.0, 8.6, 17.0, 0.04, 14)
            b.ring("br3", F, 0, 8.6, 17.0, 1.0, 0.0, 0.3, 16, 0.0)
            b.arch("pane", F, 0, 10.0, 2.2, 14.5, 0.09, 8)
    k.box(m["iron"], (0.12, 2.4, 0.12), (X0, RIDGE + 0.6, 0))
    k.box(m["iron"], (0.12, 0.14, 1.4), (X0, RIDGE + 2.2, 0))
    # the apse: seven faces round the north end, a lower roof
    cx, cz, r, n = X1, -0.5, 12.8, 7
    pts = [(cx + r * math.sin(math.pi * i / n), cz - r * math.cos(math.pi * i / n)) for i in range(n + 1)]
    for p, q in zip(pts, pts[1:]):
        F, h = b.edge(p, q, (cx, cz))
        k.arch(b.W, F, -h, h, BASE, 26.0, 0, h * 0.6, 21.4, 0.6, 0.8, 8, (0.4, 0.06), m["br2"])
        for y0, y1 in ((6.6, 12.0), (15.0, 20.8)):
            b.arch("pane", F, 0, y0, h * 0.4, y1 - h * 0.4, -0.76, 8)
            b.ring("br3", F, 0, h * 0.4, y1 - h * 0.4, 0.36, -0.8, -0.66, 8, y0)
            for i in range(1, 5):
                v = y0 + (y1 - y0 - h * 0.4) * i / 4
                b.rect("iron", F, -h * 0.4, h * 0.4, v - 0.04, v + 0.04, -0.73)
        k.box(b.Q, (2 * h + 0.4, 0.55, 0.7), (0, 26.0, 0.1), F)
        k.poly(m["slate"], F(-h - 0.2, 26.5, 0.5), F(h + 0.2, 26.5, 0.5), (cx, 31.0, cz))
    return b.node("konstantin-basilika", 8.0)


# ------------------------------------------------------------------------ the Electors' palace: rose walls, cream stone, mansard slate, the carved gable to the garden
def palais():
    # heading 17, as the hall: x north, z east; 0 = 49.753514, 6.64343. The garden front is the south one ( x = -47 ), facing -x.
    b = Town("rose", "cream")
    k, m = b.k, b.m
    start = k.mark()
    BASE, EAVE = -3.0, 15.6
    FLOORS = ((1.0, 4.4, False), (6.4, 10.2, True), (11.6, 14.4, True))

    def front(F, h, n, skip=None, roof=True, deep=5.0, dormers=True):
        """A wall of the palace, 2h long, n windows a floor, its mansard behind the top."""
        wall(k, b.W, F, -h, h, BASE, EAVE, 0, 6.0)
        g = 2 * h / n
        for i in range(n):
            s = -h + g * (i + 0.5)
            if skip and skip[0] < s < skip[1]:
                continue
            for y0, y1, head in FLOORS:
                b.window(F, s, y0, y1, min(0.82, g * 0.28), 0.0, "cream", 0.2, head)
            k.box(m["cream"], (0.5, 0.3, 0.2), (s, 10.45, 0.1), F)
        b.rect("cream", F, -h, h, -0.2, 0.7, 0.06)
        for y in (5.2, 10.9):
            k.box(m["cream"], (2 * h, 0.22, 0.25), (0, y, 0.08), F)
        k.box(m["cream"], (2 * h + 0.6, 0.55, 0.8), (0, EAVE, 0.15), F)
        for e in (-1, 1):
            b.rect("cream", F, e * h - 0.45, e * h + 0.45, 0, EAVE, 0.07)
        if roof:
            k.poly(m["slate"], F(-h - 0.2, EAVE + 0.5, 0.35), F(h + 0.2, EAVE + 0.5, 0.35), F(h, 20.2, -1.8), F(-h, 20.2, -1.8))
            k.poly(m["slate"], F(-h, 20.2, -1.8), F(h, 20.2, -1.8), F(h, 21.6, -deep), F(-h, 21.6, -deep))
            for i in range(n) if dormers else ():
                s = -h + g * (i + 0.5)
                if skip and skip[0] < s < skip[1]:
                    continue
                k.box(m["cream"], (1.15, 1.5, 1.2), (s, 16.8, -0.55), F)
                b.rect("pane", F, s - 0.38, s + 0.38, 17.05, 18.05, 0.09)
                k.poly(m["slate"], F(s - 0.75, 18.3, 0.2), F(s + 0.75, 18.3, 0.2), F(s, 18.95, 0.2))
                for e in (-1, 1):
                    k.poly(m["slate"], F(s + e * 0.75, 18.3, 0.2), F(s, 18.95, 0.2), F(s, 18.95, -1.4), F(s + e * 0.75, 18.3, -1.4))

    def slab(x0, x1, z0, z1, faces):
        for f in faces:
            if f == "-x":
                front(facing(x0, (z0 + z1) / 2, -1, 0), (z1 - z0) / 2, max(1, round((z1 - z0) / 3.3)), deep=(x1 - x0) / 2)
            if f == "+x":
                front(facing(x1, (z0 + z1) / 2, 1, 0), (z1 - z0) / 2, max(1, round((z1 - z0) / 3.3)), deep=(x1 - x0) / 2)
            if f == "-z":
                front(facing((x0 + x1) / 2, z0, 0, -1), (x1 - x0) / 2, max(1, round((x1 - x0) / 3.3)), deep=(z1 - z0) / 2)
            if f == "+z":
                front(facing((x0 + x1) / 2, z1, 0, 1), (x1 - x0) / 2, max(1, round((x1 - x0) / 3.3)), deep=(z1 - z0) / 2)

    # the south wing, its front to the garden either side of the middle
    for z0, z1, x in ((-3.2, 10.0, -47.0), (32.0, 64.0, -47.0), (64.0, 79.0, -48.0)):
        front(facing(x, (z0 + z1) / 2, -1, 0), (z1 - z0) / 2, max(1, round((z1 - z0) / 3.3)), deep=6.0)
    front(facing(-35.3, 40.0, 1, 0), 22.0, 13, deep=6.0)
    for z, nz in ((-3.3, -1), (79.0, 1)):
        F = facing(-41.3, z, 0, nz)
        front(F, 6.0 if nz < 0 else 6.7, 4, deep=0.4, roof=False)
        k.poly(m["slate"], F(-6.0, EAVE + 0.5, 0.3), F(6.0, EAVE + 0.5, 0.3), F(0, 21.6, -0.2))
    slab(-32.0, 27.0, 47.0, 66.0, ("-z", "+z"))                                             # the east wing
    slab(12.0, 29.0, 17.0, 66.0, ("-x", "+x"))                                              # the north wing
    front(facing(20.5, 66.0, 0, 1), 8.5, 5, roof=False)
    front(facing(21.5, 17.3, 0, -1), 6.5, 4, roof=False)
    front(facing(-33.0, 8.0, 1, 0), 9.0, 5, deep=6.0)

    # ---- the middle of the garden front: white stone, columns under a balcony, tall windows, the curved gable full of carving
    mid, h = 21.0, 11.0
    F = facing(-48.6, mid, -1, 0)
    wall(k, b.W, F, -h, h, BASE, 17.2, 0, 4.0)
    for e in (-1, 1):
        wall(k, m["cream"], facing(-47.8, mid + e * h, 0, e), -0.8, 0.8, BASE, 17.2, 0, 2.0)
    for i in range(5):
        s = -h + 2 * h * (i + 0.5) / 5
        b.window(F, s, 0.1, 4.6, 1.15, 0.0, "cream", 0.3, True)
        b.window(F, s, 6.3, 10.6, 1.0, 0.0, "cream", 0.35, True)
        b.window(F, s, 11.8, 15.0, 0.95, 0.0, "cream", 0.35, True)
        for y in (11.05, 15.45):
            k.ball(m["gold"], 0.34, F(s, y, 0.12), (1.6, 0.8, 0.5), segs=7, rings=5)
    for i in range(6):
        s = -h + 2 * h * i / 5
        s = max(-h + 0.45, min(h - 0.45, s))
        b.rect("cream", F, s - 0.42, s + 0.42, 5.4, 16.0, 0.12)
        for y in (10.7, 15.6):
            k.box(m["gold"], (0.95, 0.5, 0.25), (s, y, 0.18), F)
        for q in (-0.35, 0.35):
            k.pipe(m["cream"], [F(s + q, 0.1, 1.1), F(s + q, 4.7, 1.1)], 0.2, 8)
        k.box(m["cream"], (1.3, 0.35, 0.6), (s, 4.7, 1.1), F)
    k.box(m["cream"], (2 * h + 0.4, 0.5, 1.7), (0, 5.05, 0.7), F)
    for i in range(46):                                                                      # the balcony's gilded rail
        s = mix(-h + 0.2, h - 0.2, i / 45)
        k.pipe(m["gold"], [F(s, 5.5, 1.45), F(s, 6.45, 1.45)], 0.05, 4)
    k.box(m["gold"], (2 * h, 0.12, 0.14), (0, 6.45, 1.45), F)
    k.box(m["cream"], (2 * h + 0.8, 0.65, 0.9), (0, 16.3, 0.2), F)
    half, spring, rise = 8.6, 17.0, 4.6
    arc = [(half * math.cos(math.pi * i / 16), spring + rise * math.sin(math.pi * i / 16)) for i in range(17)]
    k.poly(m["cream"], *[F(s, y, 0.0) for s, y in arc])
    k.pipe(m["cream"], [F(s, y, 0.2) for s, y in arc], 0.42, 5)
    k.pipe(m["gold"], [F(s * 0.9, spring + (y - spring) * 0.86, 0.25) for s, y in arc], 0.12, 4)
    rnd = random.Random(1756)
    for i in range(90):                                                                      # the carving: figures and gilt clouds
        s = rnd.uniform(-half * 0.8, half * 0.8)
        y = spring + 0.3 + rnd.random() * (rise * math.sqrt(1 - (s / half) ** 2) - 1.1)
        k.ball(m[rnd.choice(("white", "white", "gold"))], rnd.uniform(0.22, 0.5), F(s, y, 0.05), (1.0, rnd.uniform(0.7, 1.5), 0.45), segs=6, rings=4)
    wall(k, m["cream"], F, -h, h, 16.0, 17.2, 0.02, 4.0)
    for s, y in ((-h + 0.5, 17.2), (-6.0, 20.3), (0, 21.8), (6.0, 20.3), (h - 0.5, 17.2)):
        p = F(s, y, 0.2)
        b.statue(p[0], p[1], p[2], 2.6 if s == 0 else 2.0, "gold" if s == 0 else "white")
    k.turned(m["slate"], [(9.0, 17.0), (8.0, 20.0), (5.0, 22.6), (1.2, 23.6), (0.2, 24.8)], 16, (-44.0, 0, mid), scale=(0.55, 1.0), angle=30)
    k.ball(m["gold"], 0.4, (-44.0, 25.0, mid), segs=8, rings=6)
    # ---- the steps, the balustrade and the white statues in front
    for i in range(5):
        k.box(m["cream"], (1.0 + 0.45 * (4 - i), 0.22, 9.0 + 0.9 * (4 - i)), (-52.6, -0.1 + 0.22 * i, mid))
    for z, hh in ((mid - 6.0, 2.7), (mid + 6.0, 2.7), (mid - 12.5, 1.9), (mid + 12.5, 1.9)):
        k.box(m["white"], (2.2, 2.0 + BASE * -0.3, 2.0), (-52.4, -0.9, z))
        k.box(m["white"], (2.5, 0.25, 2.3), (-52.4, 1.85, z))
        b.statue(-52.4, 2.1, z, hh)
    for z0, z1 in ((-2.0, mid - 14.0), (mid + 14.0, 58.0)):
        n = int((z1 - z0) / 0.8)
        for i in range(n):
            k.pipe(m["white"], [(-52.4, 0.0, z0 + (z1 - z0) * i / n), (-52.4, 1.05, z0 + (z1 - z0) * i / n)], 0.14, 5)
        k.box(m["white"], (0.45, 0.22, z1 - z0), (-52.4, 1.05, (z0 + z1) / 2))
    k.bent(start, lambda x, y, z: (x + 40.0, y, z - 36.0))                                   # ( its own middle, apart from the hall's )
    return b.node("kurfuerstliches-palais", 7.0)


# ------------------------------------------------------------------------ the market's two show houses: the white Steipe and the Red House
def steipe():
    # heading 30: the fronts face -x ( the market ), z to the right; 0 = 49.756814, 6.64091.
    b = Town("swh", "sred")
    k, m = b.k, b.m
    BASE = -3.0
    F = facing(-6.0, 0.4, -1, 0)
    h = 5.1
    for i in range(3):                                                                       # the arcade
        a = -h + 2 * h * i / 3
        k.arch(b.W, F, a, a + 2 * h / 3, BASE, 5.2, a + h / 3, 1.25, 2.9, BASE, 0.9, 8, (0.3, 0.1), m["hole"])
        for e in (-1, 1):
            b.bar(F, (a + h / 3 + e * 1.55, 3.4), (a + h / 3, 5.1), 0.22, 0.25, m["sred"])
    for i in range(4):
        s = -h + 2 * h * (i + 0.5) / 4
        for q in (-0.5, 0.5):
            b.pointed(F, s + q, 5.9, 8.9, 0.4, 0.02, 1, 0.14)
            b.pointed(F, s + q, 13.2, 15.4, 0.34, 0.02, 0, 0.12)
        b.window(F, s, 9.9, 12.2, 0.75, 0.0, "sred", 0.18, False)
    wall(k, b.W, F, -h, h, 5.2, 16.6, 0, 3.0)
    for y in (5.3, 9.2, 12.7, 16.2):
        k.box(b.Q, (2 * h + 0.2, 0.22, 0.3), (0, y, 0.1), F)
    for i in range(9):                                                                       # the battlements
        s = mix(-h + 0.4, h - 0.4, i / 8)
        k.box(b.W, (0.65, 1.0, 0.45), (s, 16.6, 0.05), F)
        k.box(b.Q, (0.75, 0.14, 0.55), (s, 17.6, 0.05), F)
    for e in (-1, 1):
        k.turned(b.W, [(0.3, 13.0), (0.75, 14.2), (0.75, 17.8)], 8, F(e * h, 0, 0.1), angle=30)
        k.turned(b.Q, [(0.9, 17.8), (0.75, 18.1), (0.75, 18.6)], 8, F(e * h, 0, 0.1), angle=30)
        p = F(e * (h - 0.3), 8.4, 0.5)
        b.statue(p[0], p[1], p[2], 1.7, "sred")
    for nz, z in ((-1, -4.7), (1, 5.5)):
        S = facing(0.25, z, 0, nz)
        wall(k, b.W, S, -6.25, 6.25, BASE, 16.6, 0, 3.0)
        for y in (9.9, 13.3):
            for s in (-3.2, 0.0, 3.2):
                b.window(S, s, y, y + 2.0, 0.55, 0.0, "sred", 0.15, False)
    wall(k, b.W, facing(6.5, 0.4, 1, 0), -h, h, BASE, 16.6, 0, 3.0)
    top = [(0.3, -0.9), (0.3, 1.7)]                                                         # the steep slate roof
    c = [(-5.5, -4.5), (6.0, -4.5), (6.0, 5.3), (-5.5, 5.3)]
    for i, (p, q) in enumerate(zip(c, c[1:] + c[:1])):
        t = [top[0], top[0], top[1], top[1]]
        k.poly(m["slate"], (p[0], 16.6, p[1]), (q[0], 16.6, q[1]), (t[(i + 1) % 4][0], 27.5, t[(i + 1) % 4][1]), (t[i][0], 27.5, t[i][1]))
    for s, y in ((-1.8, 19.0), (1.8, 19.0), (0.0, 22.2)):
        d = -0.5 - (y - 16.6) * 0.5
        b.shed(F, s, y, d, 0.8, 0.7, 1.4, "slate", "swh")
    # ---- the Red House beside it: three rows of windows close together, the gable all scrolls
    b.W, b.Q = m["rh"], m["rht"]
    R = facing(-7.0, -8.6, -1, 0)
    w = 4.0
    wall(k, b.W, R, -w, w, BASE, 14.0, 0, 3.0)
    b.arch("hole", R, 0, 0.0, 1.5, 2.6, 0.03, 8)
    for y in (4.6, 8.0, 11.3):
        for i in range(6):
            b.window(R, -w + 2 * w * (i + 0.5) / 6, y, y + 2.1, 0.44, 0.0, "rht", 0.14, False)
        k.box(b.Q, (2 * w, 0.3, 0.35), (0, y - 0.55, 0.1), R)
    k.box(b.Q, (2 * w + 0.4, 0.45, 0.6), (0, 14.0, 0.1), R)
    for half, y0, y1, n in ((3.0, 14.4, 17.3, 4), (1.9, 17.3, 20.0, 3)):
        wall(k, b.W, R, -half, half, y0, y1, 0, 2.0)
        for i in range(n):
            b.window(R, -half + 2 * half * (i + 0.5) / n, y0 + 0.6, y0 + 2.3, 0.4, 0.0, "rht", 0.12, False)
        k.box(b.Q, (2 * half + 0.4, 0.3, 0.45), (0, y1 - 0.15, 0.08), R)
        for e in (-1, 1):                                                                    # the scrolls
            curl = [R(e * (half + 0.25 + 0.75 * (1 - t / 14) * abs(math.cos(t * 0.42))), y0 + (y1 - y0) * t / 14, 0.05) for t in range(15)]
            k.pipe(b.Q, curl, 0.24, 5)
            k.ball(b.Q, 0.42, R(e * (half + 0.55), y0 + 0.55, 0.1), segs=8, rings=5)
    k.poly(b.W, R(-1.1, 20.0, 0), R(1.1, 20.0, 0), R(0, 22.0, 0))
    k.ball(b.Q, 0.35, R(0, 22.3, 0.05), segs=7, rings=5)
    p = R(0, 8.4, 0.35)
    b.statue(p[0], p[1], p[2], 1.5)
    for nz, z in ((-1, -12.6), (1, -4.6)):
        wall(k, b.W, facing(-1.5, z, 0, nz), -5.5, 5.5, BASE, 14.0, 0, 3.0)
    wall(k, b.W, facing(4.0, -8.6, 1, 0), -w, w, BASE, 14.0, 0, 3.0)
    for e in (-1, 1):
        k.poly(m["slate"], (-6.9, 14.0, -8.6 + e * w), (4.0, 14.0, -8.6 + e * w), (4.0, 20.5, -8.6), (-6.9, 20.5, -8.6))
    k.poly(b.W, (4.0, 14.0, -12.6), (4.0, 14.0, -4.6), (4.0, 20.5, -8.6))
    return b.node("steipe", 6.0)


# ------------------------------------------------------------------------ the market fountain: a red and white basin, a painted pillar, Saint Peter gilded on top
def brunnen():
    b = Town("swh", "sred")
    k, m = b.k, b.m
    turn = TAU / 16
    k.turned(b.W, [(3.6, -1.0), (3.6, 1.15)], 8, (0, 0, 0), turn=turn, angle=20)
    for y0, y1 in ((0.0, 0.3), (1.05, 1.35)):
        k.turned(b.Q, [(3.62, y0), (3.82, y0), (3.82, y1), (3.3, y1)], 8, (0, 0, 0), turn=turn, angle=20)
    for i in range(8):
        a = TAU * i / 8
        F = facing(math.cos(a) * 3.35, math.sin(a) * 3.35, math.cos(a), math.sin(a))
        k.poly(b.Q, F(-0.8, 0.68, 0.0), F(0, 0.36, 0.0), F(0.8, 0.68, 0.0), F(0, 1.0, 0.0))
    k.turned(m["water"], [(3.3, 1.2), (0.1, 1.22)], 8, (0, 0, 0), turn=turn)
    k.turned(b.W, [(1.0, 1.0), (0.85, 3.0), (1.15, 3.2), (0.7, 3.4), (0.55, 5.4), (1.35, 5.9), (1.3, 6.3), (0.5, 6.5), (0.32, 8.2), (0.55, 8.5), (0.25, 8.8), (0.2, 9.9)], 12, (0, 0, 0), angle=30)
    for y, r in ((3.2, 1.18), (6.15, 1.38), (8.5, 0.58)):
        k.turned(m["gold"], [(r, y - 0.1), (r + 0.08, y), (r, y + 0.1)], 12, (0, 0, 0), angle=30)
    for i in range(4):
        a = TAU * (i + 0.5) / 4
        b.statue(math.cos(a) * 1.0, 3.4, math.sin(a) * 1.0, 2.0)
        b.statue(math.cos(a) * 1.0, 6.3, math.sin(a) * 1.0, 0.9, "gold")
        k.pipe(m["iron"], [(math.cos(a) * 0.9, 2.7, math.sin(a) * 0.9), (math.cos(a) * 1.9, 2.5, math.sin(a) * 1.9)], 0.07, 5)
        k.pipe(m["water"], [(math.cos(a) * 1.9, 2.5, math.sin(a) * 1.9), (math.cos(a) * 2.3, 2.0, math.sin(a) * 2.3), (math.cos(a) * 2.45, 1.2, math.sin(a) * 2.45)], 0.05, 5)
    b.statue(0, 9.9, 0, 2.1, "gold")
    for i in range(32):
        a = TAU * i / 32
        k.pipe(m["iron"], [(math.cos(a) * 3.55, 1.3, math.sin(a) * 3.55), (math.cos(a) * 3.55, 2.3, math.sin(a) * 3.55)], 0.035, 4)
    return b.node("petrusbrunnen", 4.0)


BUILD = {"porta-nigra": porta, "trierer-dom": dom, "liebfrauenkirche-trier": liebfrauen, "konstantin-basilika": basilika, "kurfuerstliches-palais": palais, "steipe": steipe, "petrusbrunnen": brunnen}

if __name__ == "__main__":
    out = sys.argv[1]
    for name in sys.argv[2:] or BUILD:
        reset()
        export(os.path.join(out, f"{name}.glb"), [BUILD[name]()])
