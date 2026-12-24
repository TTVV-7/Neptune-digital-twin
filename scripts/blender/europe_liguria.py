"""The Cinque Terre for City Drive, as europe.py: Manarola's houses heaped on their rock over the harbour, Vernazza's on their headland under the round tower, and its church by the water.
  python europe_liguria.py OUT id...    ( heading 0: x north, z east; y 0 is the sea; metres; icon-places.js )
The houses stand on their outlines from the open map ( europe_liguria.json, (c) OpenStreetMap contributors, ODbL ); heights, colours and roofs after photos."""
import json
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
from europe_bled import Bled  # noqa: E402
from lib import export, mat, reset  # noqa: E402
from mason import TAU, mix  # noqa: E402
from paris import facing  # noqa: E402

PLANS = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "europe_liguria.json")))
COLOURS = {
    "yellow": 0xE6BC63, "ochre": 0xDB9C45, "salmon": 0xE4A07C, "pink": 0xDD968B, "rose": 0xC97468, "red": 0xAC4C40, "cream": 0xECDCB6, "straw": 0xECD793, "white": 0xEEE8DC, "grey": 0xB0A99C, "mint": 0xBCD0B8, "beige": 0xD0BA98, "orange": 0xD98350,
}


def paints():
    return {
        **{"c_" + n: mat(f"lg{n}_plaster", c, 0.94) for n, c in COLOURS.items()},
        "frame": mat("lg_white", 0xF1EDE2, 0.9), "shut": mat("lg_shutter", 0x24523F, 0.75), "shutb": mat("lg_shutterb", 0x7A4526, 0.8), "glass": mat("lg_pane", 0x222B31, 0.25, 0.4), "iron": mat("lg_iron", 0x4A4C4A, 0.6, 0.3),
        "stone": mat("lg_rubble", 0x9C9182, 0.97), "stone2": mat("lg_rubble2", 0x857B6E, 0.98), "slab": mat("lg_slab", 0xBDB5A6, 0.95), "roofs": mat("lg_slate", 0xAFA595, 0.95), "roofs2": mat("lg_slate2", 0x8F897F, 0.95),
        "rooft": mat("lg_tile", 0xC4684A, 0.9), "rooft2": mat("lg_tile2", 0xB07E62, 0.92), "terr": mat("lg_deck", 0xB9A48C, 0.95),
        "rk": mat("lg_rock", 0xA79E8F, 0.98), "rk2": mat("lg_rock2", 0x857E73, 0.98), "rk3": mat("lg_rock3", 0x625C54, 0.98), "scrub": mat("lg_turf", 0x5E6D3B, 1.0), "scrub2": mat("lg_turf2", 0x8A7A4C, 1.0), "bush": mat("lg_bush", 0x4C6334, 1.0),
        "sheet": mat("lg_sheet", 0xF3F0E8, 0.95), "sheet2": mat("lg_sheet2", 0x7FA3C4, 0.95), "awn": mat("lg_awn", 0xD9573E, 0.9), "awny": mat("lg_awny", 0xE8B53C, 0.9), "awnb": mat("lg_awnb", 0x2F62A8, 0.9), "hullw": mat("lg_hull", 0xE9E6DC, 0.6), "hullb": mat("lg_hull2", 0x3C78A8, 0.6), "hullr": mat("lg_hull3", 0xB8443A, 0.6), "wood": mat("lg_wood", 0x8A6644, 0.85),
        "dark": mat("lg_dark", 0x241F1C, 1.0), "lead": mat("lg_lead", 0x8D8A80, 0.8),
    }


# ------------------------------------------------------------------------ outlines
def area(r):
    return sum(r[i - 1][0] * r[i][1] - r[i][0] * r[i - 1][1] for i in range(len(r))) / 2


def inside(r, x, z):
    hit = False
    for i in range(len(r)):
        (ax, az), (bx, bz) = r[i - 1], r[i]
        if (az > z) != (bz > z) and x < ax + (z - az) / (bz - az) * (bx - ax):
            hit = not hit
    return hit


def cut(r, a, b, c):
    """The part of an outline where a x + b z <= c."""
    out = []
    for i in range(len(r)):
        p, q = r[i - 1], r[i]
        u, v = a * p[0] + b * p[1] - c, a * q[0] + b * q[1] - c
        if (u <= 0) != (v <= 0):
            t = u / (u - v)
            out.append((p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t))
        if v <= 0:
            out.append(tuple(q))
    clean = []
    for p in out:
        if not clean or math.hypot(p[0] - clean[-1][0], p[1] - clean[-1][1]) > 0.05:
            clean.append(p)
    return clean


def axis(r):
    """The outline's long direction and what it spans along and across: ( ( ax, az ), ( lo, hi ), ( lo, hi ) )."""
    best = None
    for i in range(len(r)):
        (ax, az), (bx, bz) = r[i - 1], r[i]
        q = math.hypot(bx - ax, bz - az)
        if q < 1.5:
            continue
        a, b = (bx - ax) / q, (bz - az) / q
        u = [a * x + b * z for x, z in r]
        v = [-b * x + a * z for x, z in r]
        U, V = (min(u), max(u)), (min(v), max(v))
        s = (U[1] - U[0]) * (V[1] - V[0])
        if best is None or s < best[0]:
            best = (s, (a, b), U, V) if U[1] - U[0] >= V[1] - V[0] else (s, (-b, a), V, (-U[1], -U[0]))
    return best[1:]


def parts(r, most):
    """A long outline cut into houses."""
    (a, b), (lo, hi), _ = axis(r)
    n = max(1, round((hi - lo) / most))
    if n == 1:
        return [r]
    out = []
    for i in range(n):
        q = cut(cut(r, a, b, mix(lo, hi, (i + 1) / n)), -a, -b, -mix(lo, hi, i / n))
        if len(q) > 2 and abs(area(q)) > 8:
            out.append(q)
    return out


def swell(r, d):
    """An outline ( going so that its area is over 0 ) grown by d."""
    out = []
    n = len(r)
    for i in range(n):
        p, q, s = r[i - 1], r[i], r[(i + 1) % n]
        a, c = math.hypot(q[0] - p[0], q[1] - p[1]) or 1, math.hypot(s[0] - q[0], s[1] - q[1]) or 1
        n1, n2 = ((q[1] - p[1]) / a, -(q[0] - p[0]) / a), ((s[1] - q[1]) / c, -(s[0] - q[0]) / c)
        k = 1 + n1[0] * n2[0] + n1[1] * n2[1]
        t = d / max(0.4, k)
        out.append((q[0] + (n1[0] + n2[0]) * t, q[1] + (n1[1] + n2[1]) * t))
    return out


class House:
    def __init__(self, ring, foot, top, colour, roof, rnd):
        self.ring = [tuple(p) for p in ring]
        if area(self.ring) < 0:
            self.ring.reverse()
        self.foot, self.top, self.colour, self.roof = foot, top, colour, roof
        (a, b), self.along, (lo, hi) = axis(self.ring)
        self.n, self.mid, self.half = (-b, a), (lo + hi) / 2, (hi - lo) / 2
        self.steep = 0.0 if roof == "terrace" else 0.26
        self.seed = rnd.random()
        self.base = None                                                             # up to where its wall is bare stone

    def high(self, x, z):
        return self.top + max(0, self.half - abs(self.n[0] * x + self.n[1] * z - self.mid)) * self.steep


class Riviera(Bled):
    def __init__(self, ground, seed=1):
        super().__init__()
        self.m = {**self.m, **paints()}
        self.rnd = random.Random(seed)
        self.ground = ground
        self.houses = []
        beat = random.Random(seed + 50)
        self.beat = [beat.uniform(-1, 1) for _ in range(61)]

    def rib(self, q):
        j = math.floor(q)
        f = q - j
        return mix(self.beat[j % 61], self.beat[(j + 1) % 61], f * f * (3 - 2 * f))

    def quad(self, m, F, s0, s1, y0, y1, d):
        self.k.poly(self.m[m], F(s0, y0, d), F(s1, y0, d), F(s1, y1, d), F(s0, y1, d))

    # ---- a house
    def rail(self, F, s0, s1, y, d0, d1, sheets=0):
        """A balcony's or a terrace's rail: a bar, thin uprights, sometimes the washing."""
        k, m, rnd = self.k, self.m, self.rnd
        k.box(m["iron"], (s1 - s0, 0.06, 0.05), ((s0 + s1) / 2, y + 0.95, d1), F)
        k.box(m["iron"], (s1 - s0, 0.04, 0.04), ((s0 + s1) / 2, y + 0.12, d1), F)
        n = max(2, round((s1 - s0) / 0.56))
        for i in range(n + 1):
            s = mix(s0, s1, i / n)
            k.poly(m["iron"], F(s - 0.022, y, d1), F(s + 0.022, y, d1), F(s + 0.022, y + 0.96, d1), F(s - 0.022, y + 0.96, d1))
        for s in (s0, s1):
            if d1 - d0 > 0.3:
                k.poly(m["iron"], F(s, y + 0.9, d0), F(s, y + 0.9, d1), F(s, y + 0.97, d1), F(s, y + 0.97, d0))
                for t in (0.33, 0.66):
                    d = mix(d0, d1, t)
                    k.poly(m["iron"], F(s, y, d - 0.022), F(s, y, d + 0.022), F(s, y + 0.93, d + 0.022), F(s, y + 0.93, d - 0.022))
        if sheets:
            s = rnd.uniform(s0, s1 - 0.8)
            while s < s1 - 0.5:
                w = min(rnd.uniform(0.4, 1.3), s1 - s)
                h = rnd.uniform(0.5, 1.0)
                k.poly(m[rnd.choice(("sheet", "sheet", "sheet2", "awn"))], *[F(q, yy, d1 + 0.07) for q, yy in ((s, y + 0.98 - h), (s + w, y + 0.98 - h), (s + w, y + 0.98), (s, y + 0.98))])
                s += w + rnd.uniform(0.1, 0.9)

    def window(self, F, s, y, w, h, shut, how):
        if how != "shut" or h > 2 or self.rnd.random() < 0.5:
            self.quad("frame", F, s - w / 2 - 0.12, s + w / 2 + 0.12, y - 0.1, y + h + 0.12, 0.025)
        if how == "open":
            self.quad("glass", F, s - w / 2, s + w / 2, y, y + h, 0.045)
            for q in (-1, 1):
                a, c = sorted((s + q * (w / 2 + 0.02), s + q * (w + 0.0)))
                self.quad(shut, F, a, c, y - 0.04, y + h + 0.04, 0.07)
        elif how == "half":                                                         # the shutters' lower halves propped out
            self.quad("glass", F, s - w / 2, s + w / 2, y, y + h, 0.045)
            for q in (-1, 1):
                a, c = sorted((s + q * 0.02, s + q * w / 2))
                self.quad(shut, F, a, c, y + h * 0.5, y + h, 0.07)
                self.k.poly(self.m[shut], F(a, y + 0.12, 0.42), F(c, y + 0.12, 0.42), F(c, y + h * 0.5, 0.07), F(a, y + h * 0.5, 0.07))
        else:
            for q in (-1, 1):
                a, c = sorted((s + q * 0.02, s + q * w / 2))
                self.quad(shut, F, a, c, y, y + h, 0.07)

    def house(self, H, plain=False):
        k, m = self.k, self.m
        rnd = self.rnd
        wallm = m["c_" + H.colour if H.colour in COLOURS else H.colour]
        shut = "shutb" if H.seed > 0.86 else "shut"
        near = [o for o in self.houses if o is not H and min(math.hypot(a[0] - c[0], a[1] - c[1]) for a in o.ring for c in H.ring) < 26]
        n = len(H.ring)
        floors = 3.05
        for i in range(n):
            p, q = H.ring[i], H.ring[(i + 1) % n]
            L = math.hypot(q[0] - p[0], q[1] - p[1])
            if L < 0.25:
                continue
            t = ((q[0] - p[0]) / L, (q[1] - p[1]) / L)
            nx, nz = t[1], -t[0]
            F = facing((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, nx, nz)               # s runs along ( -nz, nx ) = t
            at = lambda s, d=0.0: (F.o[0] + F.t[0] * s + nx * d, F.o[2] + F.t[1] * s + nz * d)  # noqa: E731

            def low(s, d=0.5):
                """What hides the wall here: the ground, or a house that leans on it."""
                x, z = at(s, d)
                return max([H.foot - 5] + [o.high(x, z) - 0.05 for o in near if inside(o.ring, x, z)])
            stops = {-L / 2, L / 2}
            u, v = (H.n[0] * a[0] + H.n[1] * a[1] - H.mid for a in (at(-L / 2), at(L / 2)))
            if H.steep and u * v < 0:
                stops.add(-L / 2 + L * u / (u - v))
            stops |= {mix(-L / 2, L / 2, j / max(1, round(L / 4.2))) for j in range(max(1, round(L / 4.2)))}
            stops = sorted(stops)
            stops = [s for j, s in enumerate(stops) if j == 0 or s - stops[j - 1] > 0.02]
            for s0, s1 in zip(stops, stops[1:]):
                y0 = min(low(mix(s0, s1, f)) for f in (0.1, 0.5, 0.9))
                t0, t1 = H.high(*at(s0)), H.high(*at(s1))
                if y0 >= max(t0, t1):
                    continue
                for mm, lo, hi in ((m["stone"], -99, H.base), (wallm, H.base, 999)) if H.base else ((wallm, -99, 999),):
                    a0, a1, e0, e1 = max(min(y0, t0), lo), max(min(y0, t1), lo), min(t0, hi), min(t1, hi)
                    if e0 - a0 > 0.01 or e1 - a1 > 0.01:
                        r = max(1, round((max(e0, e1) - max(y0, lo)) / 4.6))
                        k.grid(mm, [[F(s0, mix(a0, e0, j / r)), F(s1, mix(a1, e1, j / r))] for j in range(r + 1)], angle=20)
            if plain or L < 2.0:
                continue
            c = max(1, int((L - 0.7) / 2.45))
            pitch = L / c
            g = min(self.ground(*at(s, 0.6)) for s in (-L / 2, 0, L / 2))
            head = H.top - 0.75
            f = 0
            while head - 1.5 > g + 0.7:
                deck = L > 3 and f < 4 and rnd.random() < (0.34 if nx - nz > 0.2 else 0.14) and all(low(s, 1.2) < head - 2.6 for s in (-L / 2 + 0.3, 0, L / 2 - 0.3))
                tall = 2.15 if deck else 1.45
                for j in range(c):
                    s = -L / 2 + pitch * (j + 0.5)
                    if low(s) > head - tall - 0.3 or rnd.random() < 0.08 or (H.seed * 7 + j * 0.37 + i) % 1 < 0.07:
                        continue
                    self.window(F, s, head - tall, 0.92, tall, shut, rnd.choices(("open", "shut", "half"), (5, 4, 1.4 if not deck else 0))[0])
                if deck:
                    a, e = (-L / 2 + 0.25, L / 2 - 0.25) if rnd.random() < 0.55 or c == 1 else (-L / 2 + 0.25, -L / 2 + pitch * max(1, c // 2))
                    y = head - tall - 0.1
                    k.box(m["slab"], (e - a, 0.16, 0.95), ((a + e) / 2, y - 0.12, 0.475), F)
                    self.rail(F, a, e, y, 0.05, 0.92, rnd.random() < 0.45)
                head -= floors
                f += 1
        self.lid(H)

    def lid(self, H):
        k, m, rnd = self.k, self.m, self.rnd
        x, z = sum(p[0] for p in H.ring) / len(H.ring), sum(p[1] for p in H.ring) / len(H.ring)
        if H.roof == "terrace":
            k.poly(m["terr"], *[(a, H.top - 0.02, c) for a, c in H.ring])
            for i in range(len(H.ring)):
                p, q = H.ring[i], H.ring[(i + 1) % len(H.ring)]
                L = math.hypot(q[0] - p[0], q[1] - p[1])
                if L < 1.2:
                    continue
                F = facing((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (q[1] - p[1]) / L, -(q[0] - p[0]) / L)
                k.box(m["frame"], (L + 0.3, 0.22, 0.42), (0, H.top - 0.02, -0.02), F)
                if not any(o.high(*[(p[w] + q[w]) / 2 + (0.6 * v) for w, v in ((0, F.n[0]), (1, F.n[1]))]) > H.top + 0.6 for o in self.houses if o is not H and inside(o.ring, (p[0] + q[0]) / 2 + 0.6 * F.n[0], (p[1] + q[1]) / 2 + 0.6 * F.n[1])):
                    self.rail(F, -L / 2 + 0.1, L / 2 - 0.1, H.top + 0.16, 0, -0.1, rnd.random() < 0.3)
            if inside(H.ring, x, z) and abs(area(H.ring)) > 45:                      # the stairs' little house, or an arbour
                t = math.atan2(H.n[1], H.n[0])
                F = facing(x, z, math.cos(t), math.sin(t))
                if H.seed < 0.6:
                    k.box(m["c_" + H.colour if H.colour in COLOURS else H.colour], (3.4, 2.5, 2.8), (0, H.top, -0.6), F)
                    k.box(m["roofs"], (4.0, 0.2, 3.4), (0, H.top + 2.5, -0.6), F)
                    self.quad("glass", F, -0.5, 0.5, H.top + 0.1, H.top + 2.1, 0.85)
                    self.quad("shut", F, 0.55, 1.0, H.top + 0.1, H.top + 2.1, 0.87)
                else:
                    for a in (-1.6, 1.6):
                        for d in (-1.3, 1.3):
                            k.box(m["wood"], (0.1, 2.2, 0.1), (a, H.top, d), F)
                    k.box(m[("sheet", "awn", "bush")[int(H.seed * 97) % 3]], (3.8, 0.12, 3.2), (0, H.top + 2.2, 0), F)
            return
        look = {"slate": ("roofs", "roofs2"), "tile": ("rooft", "rooft2")}[H.roof][H.seed > 0.7]
        big = swell(H.ring, 0.34)
        for s in (-1, 1):
            half = cut(big, s * H.n[0], s * H.n[1], s * H.mid)
            if len(half) > 2:
                k.poly(m[look], *[(a, H.top + (H.half - abs(H.n[0] * a + H.n[1] * c - H.mid)) * H.steep + 0.1, c) for a, c in half])
        for i in range(len(big)):
            p, q = big[i], big[(i + 1) % len(big)]
            hi = lambda w: H.top + (H.half - abs(H.n[0] * w[0] + H.n[1] * w[1] - H.mid)) * H.steep + 0.1  # noqa: E731
            u, v = (H.n[0] * w[0] + H.n[1] * w[1] - H.mid for w in (p, q))
            run = [p, q]
            if u * v < 0:
                t = u / (u - v)
                run = [p, (mix(p[0], q[0], t), mix(p[1], q[1], t)), q]
            for a, c in zip(run, run[1:]):
                k.poly(m["roofs2"], (a[0], hi(a) - 0.2, a[1]), (c[0], hi(c) - 0.2, c[1]), (c[0], hi(c), c[1]), (a[0], hi(a), a[1]))
        for _ in range(1 + (H.seed > 0.4)):
            a, c = rnd.choice(H.ring)
            a, c = mix(x, a, 0.6), mix(z, c, 0.6)
            y = H.high(a, c)
            k.box(m["c_beige"], (0.6, 1.3, 0.5), (a, y - 0.2, c))
            k.box(m["roofs2"], (0.8, 0.12, 0.7), (a, y + 1.1, c))

    def raise_(self, piece, up, colour, roof, base=0):
        """One more house, so many storeys over the ground its map outline stands on."""
        rnd = self.rnd
        feet = [self.ground(*p) for p in piece]
        level = (min(feet) + max(feet)) / 2
        H = House(piece, min(feet), level + up * 3.05 + 0.4 + rnd.uniform(-0.5, 0.5), colour, roof, rnd)
        H.base = level + base if base else level + 1.2 + H.seed * 2 if H.seed > 0.62 else None
        self.houses.append(H)

    def mound(self, x, z, rx, rz, tall, turn=0.0, mm=("rk2", "rk3", "rk"), n=22, rows=6):
        """A rock in the water: slabs on edge, all leaning the one way."""
        k, rnd = self.k, self.rnd
        c, s, seed = math.cos(turn), math.sin(turn), rnd.uniform(0, 50)
        P = []
        for j in range(rows + 1):
            v = j / rows
            row = []
            for i in range(n):
                a = TAU * i / n
                r = (1 - 0.72 * v ** 1.7) * (1 + 0.2 * self.rib(seed + i * 3.1 / n * 4) + 0.1 * self.rib(seed + i * 1.7 + j))
                u, w = math.cos(a) * r * rx, math.sin(a) * r * rz
                up = -1.2 + (tall + 1.2) * v + 0.24 * tall * self.rib(seed + w / 1.3 + 0.35 * u) * (0.3 + v) * (v > 0)
                row.append((x + c * u - s * w, up, z + s * u + c * w))
            P.append(row)
        P.append([(mix(p[0], x, 0.9), p[1] * 0.2 + 0.8 * tall * rnd.uniform(0.85, 1.1), mix(p[2], z, 0.9)) for p in P[-1]])
        for j in range(rows + 1):
            for i in range(n):
                a, e = P[j][i], P[j][(i + 1) % n]
                g, h = P[j + 1][(i + 1) % n], P[j + 1][i]
                t = self.rib(seed + i * 0.9 + j * 0.6)
                q = self.m[mm[0 if abs(t) < 0.35 else 1 if t < 0 else 2]]
                k.add(q, [a, e, g, h], [(0, 1, 2), (0, 2, 3)], 20)

    def shrub(self, x, y, z, r):
        """A bush on a ledge."""
        rnd = self.rnd
        for _ in range(2):
            a, c = x + rnd.uniform(-r, r) * 0.7, z + rnd.uniform(-r, r) * 0.7
            self.boulder(a, y + r * 0.25, c, r * rnd.uniform(0.6, 0.95), 0.9, rnd.choice(("bush", "scrub")), 6)

    # ---- rock
    def cliff(self, line, nu, prof, green=0.0, lean=0.0, deep=1.0, dark=0.0, lip=7.0):
        """A rock face: line of ( x, z, top, out x, out z, how far out, foot ), folded and cleft, scrub on its ledges; its lip runs back under the houses."""
        k, m, rnd = self.k, self.m, self.rnd
        seed = rnd.uniform(0, 40)
        long = sum(math.hypot(a[0] - c[0], a[1] - c[1]) for a, c in zip(line, line[1:]))
        grid, hue = [], []
        for r, (v, o) in enumerate([(-1, 0)] + list(prof)):
            row, tone = [], []
            for i in range(nu + 1):
                t = i / nu * (len(line) - 1)
                j = min(len(line) - 2, int(t))
                x, z, y, ax, az, out, foot = (mix(p, q, t - j) for p, q in zip(line[j], line[j + 1]))
                q = math.hypot(ax, az) or 1
                w = i / nu * long
                if v < 0:
                    row.append((x - ax / q * lip, y + 0.4, z - az / q * lip))
                    tone.append(0)
                    continue
                w += lean * (y - foot) * v
                fold = deep * (1.9 * self.rib(w / 9 + seed) + 1.1 * self.rib(w / 3.7 + seed * 3 + v) + 0.7 * self.rib(w / 1.7 + v * 9))
                d = out * o + fold * min(1, v * 6) * (1 - 0.3 * v)
                row.append((x + ax / q * d, mix(y, foot, v) + (rnd.uniform(-0.5, 0.5) if 0 < v < 1 else 0), z + az / q * d))
                tone.append(fold)
            grid.append(row)
            hue.append(tone)
        faces = {}
        for r in range(len(grid) - 1):
            for i in range(nu):
                a, c, d, e = grid[r][i], grid[r][i + 1], grid[r + 1][i + 1], grid[r + 1][i]
                w, v = i / nu * long, max(0, r - 1) / (len(grid) - 2)
                g = self.rib(w / 7 + 11 + r * 0.8) + green - 2.6 * v
                s = self.rib((w + lean * 20 * v) / 3.1 + 3 + r * 0.25) * 0.6 + hue[r][i] * 0.16 - dark
                mm = "scrub" if g > 0.25 else "scrub2" if g > 0 else "rk3" if s < -0.42 else "rk2" if s < -0.05 else "rk"
                if r == 0:
                    mm = "scrub" if self.rib(w / 4) > 0 else "rk2"
                faces.setdefault(mm, []).append(((a, c, d, e), [(0, 1, 2), (0, 2, 3)] if (i + r) % 2 else [(0, 1, 3), (1, 2, 3)]))
        for mm, cells in faces.items():
            seen, verts, tris = {}, [], []
            for quad, pick in cells:
                ids = []
                for p in quad:
                    if p not in seen:
                        seen[p] = len(verts)
                        verts.append(p)
                    ids.append(seen[p])
                tris += [tuple(ids[v] for v in t) for t in pick]
            k.add(m[mm], verts, tris, 34)

    def boulder(self, x, y, z, r, tall=0.8, mm=None, n=7):
        k, rnd = self.k, self.rnd
        rows = []
        for v, w in ((-0.6, 0.75), (0.05, 1.0), (0.6, 0.78)):
            a0 = rnd.uniform(0, 1)
            rows.append([(x + math.cos(TAU * (i + a0) / n) * r * w * rnd.uniform(0.75, 1.2), y + r * tall * v * rnd.uniform(0.8, 1.2), z + math.sin(TAU * (i + a0) / n) * r * w * rnd.uniform(0.75, 1.2)) for i in range(n)])
        m = self.m[mm or rnd.choice(("rk", "rk", "rk2", "slab"))]
        k.grid(m, rows, True, 20)
        k.poly(m, *[(p[0] * 0.55 + x * 0.45, y + r * tall * rnd.uniform(0.85, 1.0), p[2] * 0.55 + z * 0.45) for p in rows[-1]])
        top = [(p[0] * 0.55 + x * 0.45, y + r * tall * 0.92, p[2] * 0.55 + z * 0.45) for p in rows[-1]]
        k.grid(m, [rows[-1], top], True, 20)

    def boat(self, x, z, y, turn, long=4.6, mm="hullw"):
        """A gozzo, the little wooden boat of this coast."""
        k, m = self.k, self.m
        c, s = math.cos(turn), math.sin(turn)
        P = lambda u, h, w: (x + c * u - s * w, y + h, z + s * u + c * w)  # noqa: E731
        us = (-1, -0.8, -0.35, 0.2, 0.7, 1)
        ws = (0.05, 0.55, 0.86, 0.84, 0.5, 0.03)
        hs = (0.92, 0.8, 0.68, 0.68, 0.82, 1.05)
        for q in (-1, 1):
            k.grid(m[mm], [[P(u * long / 2, 0.0, q * w * 0.45) for u, w in zip(us, ws)], [P(u * long / 2, h * 0.55, q * w * 0.92) for u, w, h in zip(us, ws, hs)], [P(u * long / 2, h, q * w) for u, w, h in zip(us, ws, hs)]], angle=40)
        k.grid(m["wood"], [[P(u * long / 2, h - 0.22, q * w * 0.95) for u, w, h in zip(us, ws, hs)] for q in (-1, 1)], angle=40)

    def shade(self, x, y, z, mm, r=1.5):
        k, m = self.k, self.m
        k.box(m["iron"], (0.07, 2.3, 0.07), (x, y, z))
        rim = [(x + math.cos(TAU * i / 8) * r, y + 2.1, z + math.sin(TAU * i / 8) * r) for i in range(8)]
        for i in range(8):
            k.poly(m[mm], rim[i], rim[(i + 1) % 8], (x, y + 2.65, z))


def slope(marks):
    """The ground as a few heights give it: marks ( x, z, y )."""
    def at(x, z):
        up = down = 0
        for a, c, y in marks:
            w = 1 / (((x - a) ** 2 + (z - c) ** 2) + 9) ** 1.6
            up += w * y
            down += w
        return up / down
    return at


# ------------------------------------------------------------------------ Manarola
MX, MZ = -40, 95                                                                      # the middle of the model in the plan's metres
MANAROLA = [(-95, 55, 29), (-80, 58, 30), (-65, 53, 26), (-70, 70, 32), (-45, 50, 22), (-50, 63, 28), (-55, 78, 32), (-68, 82, 32), (-50, 95, 32), (-64, 100, 32), (-30, 47, 15), (-33, 58, 19), (-35, 75, 24), (-30, 95, 27), (-14, 50, 10), (-13, 66, 11), (-12, 82, 14), (-8, 95, 18), (0, 70, 10), (12, 85, 13), (22, 76, 13), (18, 105, 19), (28, 120, 24), (5, 110, 21), (-8, 112, 24), (-20, 110, 26), (-35, 112, 29), (-45, 125, 32), (-15, 130, 29), (5, 130, 27), (15, 145, 32), (-25, 145, 33), (-50, 145, 35), (0, 150, 31), (0, 54, 9), (-91, 44, 21.5), (-86, 43, 21.5)]


def manarola():
    g = slope(MANAROLA)
    b = Riviera(lambda x, z: g(x + MX, z + MZ), 5)
    k, m, rnd = b.k, b.m, b.rnd
    # by hand, what the photos show: ( colour, storeys, roof, most metres for one house )
    known = {
        76: ("pink", 4, "terrace", 9), 0: ("pink", 4, "terrace", 9), 34: ("salmon", 4, "slate", 12), 5: ("stone", 4, "slate", 14), 16: ("grey", 4, "slate", 9), 12: ("salmon", 4, "terrace", 9), 11: ("ochre", 4, "terrace", 9), 58: ("grey", 3, "slate", 9), 39: ("white", 4, "terrace", 9),
        59: ("white", 2, "terrace", 9), 15: ("pink", 4, "slate", 8), 26: ("mint", 4, "terrace", 8), 55: ("orange", 5, "slate", 9), 28: ("ochre", 5, "terrace", 9), 17: ("straw", 4, "slate", 9), 72: ("salmon", 5, "terrace", 9), 3: ("straw", 4, "tile", 12), 44: ("ochre", 4, "terrace", 12), 33: ("cream", 3, "slate", 12),
        18: ("rose", 4, "slate", 12), 31: ("yellow", 5, "terrace", 9), 24: ("cream", 3, "slate", 12), 4: ("beige", 2, "slate", 12), 71: ("ochre", 3, "slate", 12), 40: ("straw", 3, "tile", 12),
    }
    names = ["yellow", "ochre", "salmon", "pink", "cream", "straw", "beige", "salmon", "yellow", "rose", "cream", "white", "orange", "pink", "red", "mint", "grey"]
    last = None
    for i, ring in PLANS["manarola"]:
        ring = [(x - MX, z - MZ) for x, z in ring]
        look = known.get(i)
        for j, piece in enumerate(parts(ring, look[3] if look else 8.5)):
            x, z = sum(p[0] for p in piece) / len(piece), sum(p[1] for p in piece) / len(piece)
            if look and j == 0:
                colour, up, roof = look[:3]
            else:
                colour = rnd.choice([c for c in names if c != last])
                up, roof = rnd.choice((3, 4, 4, 4, 5)), rnd.choices(("slate", "terrace", "tile"), (5, 4, 1.4))[0]
            last = colour
            b.raise_(piece, up, colour, roof, {5: 5.0, 59: 0.3, 16: 2.5, 58: 1.5, 76: 1.2}.get(i, 0))
    for H in b.houses:
        b.house(H)
    # ---- the rock under them: slabs of it standing on edge over the harbour, scrub above
    L = lambda pts: [(x - MX, z - MZ, y, ax, az, out, foot) for x, z, y, ax, az, out, foot in pts]  # noqa: E731
    steep = ((0, 0), (0.05, 0.06), (0.14, 0.13), (0.25, 0.22), (0.38, 0.34), (0.52, 0.47), (0.66, 0.62), (0.8, 0.78), (0.91, 0.91), (1, 1.0))
    b.cliff(L([(-10, 47, 9.5, 0.1, -1, 3, -2), (-20, 42, 11, 0, -1, 4, -2), (-29, 41, 16, 0, -1, 5, -2), (-40, 43.5, 20.5, 0, -1, 7, -2), (-52, 46, 22, 0, -1, 8, -2), (-64, 46, 22.5, -0.05, -1, 8, -2), (-78, 45, 22, -0.1, -1, 8, -2), (-90, 45, 21, -0.3, -1, 8, -2), (-100, 48, 20, -0.8, -0.8, 7, -2), (-106, 56, 19, -1, -0.2, 7, -2)]), 74, steep, -0.55, 0.42, 1.0)
    b.cliff(L([(-41, 50, 22, 0, -1, 5, 20), (-53, 53, 27, 0, -1, 7, 21.5), (-64, 51.5, 28, 0, -1, 6, 22), (-78, 49, 29, -0.1, -1, 5, 21.5), (-90, 49.5, 29, -0.3, -1, 6, 20.5), (-98, 53, 29, -0.8, -0.7, 8, 19.5), (-101, 60, 29, -1, -0.1, 8, 18.5)]), 40, ((0, 0), (0.2, 0.25), (0.45, 0.45), (0.75, 0.75), (1, 1.05)), 1.3, 0, 0.55, lip=5)
    b.cliff(L([(-100, 57, 29, -1, -0.1, 13, -2), (-92, 68, 30, -1, 0.1, 21, -2), (-80, 78, 31, -1, 0, 26, -2), (-78, 92, 31, -1, 0, 24, -2), (-76, 105, 31, -1, 0, 24, 0), (-74, 122, 32, -1, 0.1, 22, 4), (-64, 138, 33, -1, 0.2, 24, 8), (-62, 156, 35, -1, 0.1, 22, 14)]), 36, steep, 0.5, 0.1, 1.2)
    # ---- the terrace over the harbour: its arch, the café's shades; the slip and its boats
    F = facing(3 - MX, 44 - MZ, 0, -1)                                               # s runs to -x... out over the water
    b.quad("stone", F, -14, 14, -2, 9.2, 0)
    for s, half, sp in ((-3.5, 3.4, 2.6), (6.5, 1.5, 4.4)):
        b.arch("dark", F, s, -2, half, sp, 0.05, 12)
        b.ring("stone2", F, s, half, sp, 0.5, 0.06, 0.3, 12, -2)
    k.box(m["slab"], (28.4, 0.35, 0.7), (0, 9.2, 0.1), F)
    b.rail(F, -14, 14, 9.5, 0, 0.3)
    for sg in (-1, 1):
        E_ = facing(3 - MX + sg * 14, 52 - MZ, sg, 0)
        b.quad("stone", E_, -8, 8, -2, 9.2, 0)
    k.poly(m["terr"], *[(x - MX, 9.35, z - MZ) for x, z in ((-11, 44), (17, 44), (17, 64), (-11, 64))])
    for i in range(7):
        b.shade(-7 + i * 3.4 - MX, 9.35, 50 + (i % 2) * 3.2 - MZ, ("awn", "sheet", "awny", "awnb")[i % 4])
    for x, z, rx, rz, h, t in ((14, 25, 9, 6, 6.5, 0.3), (2, 34, 7, 5, 6, 0.1), (24, 13, 11, 4.5, 5, 0.9), (-9, 37, 6, 4, 4.5, 0), (31, -2, 10, 4, 3.4, 1.1), (37, -16, 6, 3, 2.2, 1.0), (8, 8, 3.5, 2, 1.8, 0.5), (22, 32, 7, 7, 7.5, 0)):
        b.mound(x - MX, z - MZ, rx * 1.15, rz * 1.25, h * 0.62, t)
    k.box(m["slab"], (84, 2.4, 2.6), (-57 - MX, -1.2, 36.2 - MZ))                     # the quay along the rock's foot
    for i in range(64):                                                             # the mole's boulders
        t = rnd.random()
        b.boulder(mix(-92, -14, t) - MX + rnd.uniform(-4, 4), rnd.uniform(-0.6, 1.5), mix(18, -44, t) - MZ + rnd.uniform(-4, 4), rnd.uniform(1.1, 2.1), rnd.uniform(0.6, 0.9), None, 6)
    for i in range(9):
        b.boat(-24 - i * 6.4 - MX, 32.4 - MZ + rnd.uniform(-1, 1), 0.0, math.pi / 2 + rnd.uniform(-0.3, 0.3), 4.4, ("hullw", "hullb", "hullw", "hullr")[i % 4])
    for _ in range(26):
        t = rnd.random()
        b.shrub(mix(-98, -36, t) - MX, mix(21.5, 21, t) + rnd.uniform(0, 4), mix(49, 47.5, t) - MZ + rnd.uniform(-1, 3), rnd.uniform(0.7, 1.7))
    return b.node("manarola", 0.0)


# ------------------------------------------------------------------------ Vernazza
VX, VZ = -25, -20
VERNAZZA = [(0, -50, 2.5), (-2, -30, 3), (-8, -10, 4), (-14, 10, 6), (-20, 30, 9), (-25, 50, 12), (-4, -90, 3.5), (-10, -86, 5), (-20, -70, 13), (-10, -70, 8), (-30, -68, 21), (-35, -55, 26), (-25, -45, 16), (-15, -45, 8), (-30, -35, 20), (-22, -28, 12), (-44, -30, 29), (-55, -50, 36), (-60, -65, 36), (-42, -75, 33), (-46, -20, 27), (-35, -10, 17), (-28, -15, 9), (-55, 0, 26), (-45, 8, 21), (-35, 10, 14), (-55, 25, 24), (-40, 28, 15), (-62, 45, 23), (-45, 45, 18), (-35, 45, 14), (10, 30, 8), (0, 40, 9), (25, 10, 6), (30, 20, 9), (20, 45, 13), (40, 30, 14)]


def vernazza():
    g = slope(VERNAZZA)
    b = Riviera(lambda x, z: g(x + VX, z + VZ), 11)
    k, m, rnd = b.k, b.m, b.rnd
    known = {
        19: ("pink", 5, "slate", 40), 23: ("salmon", 6, "slate", 40), 16: (("straw", "yellow", "rose", "mint"), 5, "slate", 5.6), 30: ("cream", 5, "slate", 12), 6: (("yellow", "cream", "ochre", "salmon"), 5, "slate", 6), 32: (("rose", "straw"), 4, "slate", 9), 29: ("red", 3, "slate", 11), 7: ("rose", 3, "terrace", 9),
        5: (("salmon", "pink", "cream"), 3, "slate", 9), 26: (("salmon", "yellow", "pink", "ochre", "straw"), 5, "slate", 8), 50: ("salmon", 2, "slate", 40), 58: ("stone", 1, "terrace", 20), 42: ("stone", 1, "terrace", 20), 15: ("stone", 2, "terrace", 20), 31: ("stone", 2, "terrace", 20), 24: ("straw", 3, "terrace", 20), 41: ("rose", 2, "slate", 20),
        25: (("cream", "salmon", "yellow"), 4, "slate", 8), 37: (("rose", "cream", "straw", "salmon"), 5, "slate", 7),
    }
    names = ["yellow", "ochre", "salmon", "pink", "cream", "straw", "beige", "salmon", "rose", "cream", "white", "pink", "red", "grey"]
    last = None
    for i, ring in PLANS["vernazza"]:
        if i in (53, 36):
            continue
        ring = [(x - VX, z - VZ) for x, z in ring]
        look = known.get(i)
        for j, piece in enumerate(parts(ring, look[3] if look else 9.0)):
            colour, up, roof = look[:3] if look else (rnd.choice([c for c in names if c != last]), rnd.choice((3, 4, 4, 5)), rnd.choices(("slate", "terrace", "tile"), (7, 2, 1.2))[0])
            if isinstance(colour, tuple):
                colour = colour[j % len(colour)]
            last = colour
            b.raise_(piece, up, colour, roof)
    for H in b.houses:
        b.house(H)
    at = lambda x, z: (x - VX, z - VZ)  # noqa: E731
    # ---- the castle: a stone terrace on the crest, the round tower on its square foot
    ring = [at(*p) for i, r in PLANS["vernazza"] if i == 53 for p in r]
    if sum(ring[i - 1][0] * ring[i][1] - ring[i][0] * ring[i - 1][1] for i in range(len(ring))) < 0:
        ring.reverse()
    foot = swell(ring, 1.6)
    n = len(ring)
    for i in range(n):
        p, q, u, v = ring[i], ring[(i + 1) % n], foot[i], foot[(i + 1) % n]
        c = max(1, round(math.hypot(q[0] - p[0], q[1] - p[1]) / 3.5))
        k.grid(m["stone"], [[(mix(mix(u[0], v[0], e / c), mix(p[0], q[0], e / c), t), mix(24, 38.1, t), mix(mix(u[1], v[1], e / c), mix(p[1], q[1], e / c), t)) for e in range(c + 1)] for t in (0, 0.25, 0.5, 0.75, 1)], angle=25)
        L = math.hypot(q[0] - p[0], q[1] - p[1])
        F = facing((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (q[1] - p[1]) / L, -(q[0] - p[0]) / L)
        k.box(m["stone2"], (L + 0.5, 0.25, 0.7), (0, 38.0, -0.25), F)
        b.quad("stone2", F, -L / 2, L / 2, 36.9, 38.1, -0.5)
    k.poly(m["terr"], *[(x, 37.0, z) for x, z in ring])
    tx, tz = at(-56.5, -48)
    k.box(m["stone2"], (8.4, 3.4, 7.8), (tx, 36.6, tz), None, 0.95)
    k.turned(m["stone"], [(2.75, 39.8), (2.68, 43), (2.6, 46), (2.5, 49), (2.48, 51.2), (2.1, 51.2), (2.1, 50.4), (0, 50.4)], 20, (tx, 0, tz), angle=30)
    for i in range(8):
        a = TAU * (i + 0.5) / 8
        F = facing(tx + math.cos(a) * 2.5, tz + math.sin(a) * 2.5, math.cos(a), math.sin(a))
        b.arch("dark", F, 0, 48.0, 0.42, 49.4, 0.07, 6)
    F = facing(tx + 2.72, tz, 1, 0)
    b.quad("dark", F, -0.5, 0.5, 40, 42, 0.06)
    for x, z, r in ((-47, -62, 2.2), (-44, -68, 1.8), (-50, -56, 1.6), (-60, -40, 1.7), (-42, -74, 1.5), (-63, -58, 1.4)):
        b.shrub(*[c for c in (at(x, z)[0], 37.2, at(x, z)[1])], r)
    for x, z in ((-47, -47), (-40, -50)):                                           # two palms by the wall
        px, pz = at(x, z)
        y = b.ground(px, pz) + 1
        k.pipe(m["wood"], [(px, y, pz), (px + 0.3, y + 4, pz), (px + 0.2, y + 7.5, pz)], 0.28, 6)
        for i in range(13):
            a = TAU * i / 13
            c, s = math.cos(a), math.sin(a)
            arc = [(0.1, 7.5), (1.3, 8.4), (2.5, 8.1), (3.3, 6.9)]
            k.grid(m["bush"], [[(px + 0.2 + c * r - s * w * t, y + h, pz + s * r + c * w * t) for w, (r, h) in zip((0.12, 0.42, 0.36, 0.05), arc)] for t in (-1, 1)], angle=40)
    # ---- the bastion at the harbour's mouth, an arbour on top of it
    ring = [at(*p) for i, r in PLANS["vernazza"] if i == 36 for p in r]
    ring = [at(-4.2, -79.6), at(-13.8, -80.5), at(-14.4, -90), at(-9, -94), at(-3.8, -89)]
    if sum(ring[i - 1][0] * ring[i][1] - ring[i][0] * ring[i - 1][1] for i in range(5)) < 0:
        ring.reverse()
    foot = swell(ring, 1.4)
    for i in range(5):
        p, q, u, v = ring[i], ring[(i + 1) % 5], foot[i], foot[(i + 1) % 5]
        k.grid(m["stone"], [[(mix(mix(u[0], v[0], e / 3), mix(p[0], q[0], e / 3), t), mix(1, 16, t), mix(mix(u[1], v[1], e / 3), mix(p[1], q[1], e / 3), t)) for e in range(4)] for t in (0, 0.25, 0.5, 0.75, 1)], angle=25)
        L = math.hypot(q[0] - p[0], q[1] - p[1])
        F = facing((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (q[1] - p[1]) / L, -(q[0] - p[0]) / L)
        k.box(m["stone2"], (L, 1.0, 0.5), (0, 16, -0.25), F)
        b.quad("dark", F, -0.35, 0.35, 11.6, 12.4, 0.22)
    k.poly(m["terr"], *[(x, 16.05, z) for x, z in ring])
    cx, cz = at(-9, -86.5)
    for a in (-3.6, 0, 3.6):
        for c in (-4.4, 0, 4.4):
            k.box(m["iron"], (0.1, 2.5, 0.1), (cx + a, 16, cz + c))
    for i in range(9):
        k.box(m["wood"], (8.2, 0.1, 0.12), (cx, 18.5, cz - 4.8 + i * 1.2))
    # ---- the rock: grey layers down to the sea, green on top
    L = lambda pts: [(x - VX, z - VZ, y, ax, az, out, foot) for x, z, y, ax, az, out, foot in pts]  # noqa: E731
    steep = ((0, 0), (0.05, 0.05), (0.13, 0.12), (0.22, 0.2), (0.32, 0.3), (0.43, 0.41), (0.54, 0.52), (0.66, 0.64), (0.78, 0.77), (0.9, 0.9), (1, 1.0))
    b.cliff(L([(-2, -94, 3, 0.4, -1, 4, -2), (-12, -95, 5, -0.1, -1, 5, -2), (-20, -86, 13, -0.2, -1, 12, -2), (-30, -80, 24, -0.2, -1, 16, -2), (-41, -80, 29, -0.3, -1, 14, -2), (-54, -77, 30, -0.5, -0.9, 11, -2), (-68, -68, 30, -1, -0.4, 7, -2), (-71, -54, 30, -1, 0, 6, -2), (-70, -42, 29, -1, 0, 7, -2), (-63, -32, 27, -1, 0.1, 13, -2), (-61, -18, 26, -1, 0, 14, -2), (-69, -2, 25, -1, 0, 7, -2), (-65, 14, 24, -1, 0, 11, -2), (-66, 30, 23.5, -1, 0, 11, -2), (-70, 44, 23, -1, 0, 9, -2), (-64, 62, 22, -1, 0, 14, -2), (-60, 84, 21, -1, 0, 16, 0)]), 120, steep, 0.15, 0.0, 1.15, 0.34, lip=8)
    b.cliff(L([(-24, -78, 14, 0.3, -1, 6, 3), (-33, -77, 25, 0.1, -1, 5, 14), (-46, -76, 29, -0.2, -1, 4, 22)]), 14, ((0, 0), (0.3, 0.3), (0.65, 0.65), (1, 1.05)), 0.9, 0, 0.6, lip=4)
    # ---- the mole: a walk, a wall behind it, boulders round its end; boats
    p, q = at(10, -84), at(64, -106)
    t = math.atan2(q[1] - p[1], q[0] - p[0])
    F = facing((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, -math.sin(t), math.cos(t))
    long = math.hypot(q[0] - p[0], q[1] - p[1])
    k.box(m["slab"], (long, 3.4, 6), (0, -2, 0), F)
    k.box(m["slab"], (long, 1.35, 0.5), (0, 1.0, -2.75), F)
    for i in range(80):
        u = rnd.random()
        e = facing(q[0], q[1], 1, 0)
        if i < 52:
            a = rnd.uniform(0, TAU)
            r = rnd.uniform(0, 9)
            x, z = q[0] + 6 + math.cos(a) * r * 1.3, q[1] - 2 + math.sin(a) * r * 0.8
        else:
            x, z = mix(p[0], q[0], u) - math.sin(t) * -4.6, mix(p[1], q[1], u) - math.cos(t) * 4.6
        b.boulder(x, rnd.uniform(-0.5, 1.4), z, rnd.uniform(1.0, 1.9), rnd.uniform(0.6, 0.9), None, 6)
    for i in range(18):
        if i < 9:
            u = 0.12 + i * 0.09
            b.boat(mix(p[0], q[0], u) - math.sin(t) * 6.2, mix(p[1], q[1], u) + math.cos(t) * 6.2, -0.05, t + math.pi / 2 + rnd.uniform(-0.1, 0.1), 4.4, ("hullw", "hullb", "hullr", "hullw")[i % 4])
        else:
            x, z = at(rnd.uniform(22, 78), rnd.uniform(-76, -36))
            b.boat(x, z, -0.05, rnd.uniform(0, TAU), rnd.uniform(4.2, 5.4), ("hullw", "hullb", "hullw", "hullr")[i % 4])
    # ---- shades on the square by the beach
    for i in range(9):
        x, z = at(4 + (i % 3) * 3.6, -2 + (i // 3) * 3.6)
        b.shade(x, 3.4, z, ("awny", "awnb", "awn")[i // 3])
    return b.node("vernazza", 0.0)


def margherita():
    """St Margaret of Antioch: two old stone halls end to end over the harbour, the eight-sided bell tower under its ribbed dome. x north ( the front ), z east; y 0 the sea."""
    b = Riviera(lambda x, z: 0, 3)
    k, m = b.k, b.m
    OX, OZ = 56, -4
    Y, C, T = "stone", m["c_straw"], m["frame"]
    # the long hall, its foot in the harbour
    x0, x1, zw, ze = 41 - OX, 72 - OX, -13 - OZ, 0 - OZ
    EV, RD = 14.5, 18.6
    mid = (zw + ze) / 2 - 0.6
    F = facing(x1, (zw + ze) / 2, 1, 0)                                              # the front: s runs to +z
    half = (ze - zw) / 2
    peak = lambda s: RD - abs(s + 0.6) * (RD - EV) / (half + 0.3)  # noqa: E731
    stops = [-half, -4.4, -2.2, -0.6, 1.6, 3.8, half]
    for s0, s1 in zip(stops, stops[1:]):
        k.grid(m["stone"], [[F(s, mix(-2, peak(s), j / 6)) for s in (s0, s1)] for j in range(7)], angle=20)
    B = facing(x0, (zw + ze) / 2, -1, 0)
    for s0, s1 in zip(stops, stops[1:]):
        k.grid(m["stone"], [[B(-s, mix(-2, peak(s), j / 6)) for s in (s0, s1)] for j in range(7)], angle=20)
    long = x1 - x0
    for F_, sg in ((facing((x0 + x1) / 2, zw, 0, -1), -1), (facing((x0 + x1) / 2, ze, 0, 1), 1)):
        k.grid(m["stone"], [[F_(mix(-long / 2, long / 2, i / 9), mix(-2, EV, j / 5)) for i in range(10)] for j in range(6)], angle=20)
        for i in range(5):
            s = mix(-long / 2 + 4, long / 2 - 4, i / 4)
            b.arch("dark", F_, s, 10.2, 0.45, 12.0, 0.05, 8)
            b.ring("slab", F_, s, 0.45, 12.0, 0.18, 0.02, 0.12, 8, 10.2)
        if sg < 0:                                                                   # vaults over the rocks, on the water's side
            for i in range(4):
                s = mix(-long / 2 + 5, long / 2 - 6, i / 3)
                b.arch("dark", F_, s, -2, 1.5, 1.6, 0.05, 10)
                b.ring("stone2", F_, s, 1.5, 1.6, 0.4, 0.03, 0.2, 10, -2)
            k.box(m["slab"], (long, 0.3, 0.4), (0, 5.0, 0.1), F_)
    ridge = (zw + ze) / 2 - 0.6
    for a, c in ((zw - 0.5, ridge), (ze + 0.5, ridge)):
        k.grid(m["roofs"], [[(mix(x0 - 0.4, x1 + 0.4, i / 6), y, z) for i in range(7)] for y, z in ((EV - 0.1, a), (RD + 0.2, c))], angle=20)
        k.grid(m["roofs2"], [[(x, y - e, z) for y, z in ((EV - 0.1, a), (RD + 0.2, c))] for x in (x1 + 0.4,) for e in (0.28, 0)], angle=20)
    b.arch("dark", F, -0.6, 13.0, 1.6, 13.0, 0.06, 14)                                # the half-moon window over the door
    b.ring("slab", F, -0.6, 1.6, 13.0, 0.28, 0.02, 0.18, 14)
    for q in (-0.55, 0.55):
        k.box(m["slab"], (0.16, 1.45, 0.14), (-0.6 + q, 13.0, 0.1), F)
    b.arch("dark", F, 4.3, 11.4, 0.8, 11.4, 0.06, 10)
    b.ring("slab", F, 4.3, 0.8, 11.4, 0.2, 0.02, 0.14, 10)
    b.quad("dark", F, -1.6, 0.4, 5.2, 8.6, 0.06)
    for q in (-1.85, 0.65):
        k.box(m["slab"], (0.42, 3.6, 0.3), (q, 5.1, 0.1), F)
    k.box(m["slab"], (3.4, 0.4, 0.4), (-0.6, 8.7, 0.12), F)
    k.box(m["stone2"], (8.0, 7.0, 3.6), (-0.6, -2, 1.8), F)
    k.box(m["slab"], (8.2, 0.25, 3.8), (-0.6, 5.0, 1.8), F)
    for i in range(12):
        k.box(m["slab"], (3.0, 0.4, 0.5), (-0.6 + 4.2 + i * 0.36, 4.7 - i * 0.4, 2.6), F)
    # the little bell gable at the far end
    G_ = facing(x0 + 0.6, zw + 1.6, 0, -1)
    k.box(m["stone"], (0.8, 5.4, 2.4), (x0 + 0.8, EV - 1, zw + 1.6))
    b.arch("glass", facing(x0 + 1.21, zw + 1.6, 1, 0), 0, EV + 1.4, 0.55, EV + 2.8, 0.03, 8)
    b.arch("glass", facing(x0 + 0.39, zw + 1.6, -1, 0), 0, EV + 1.4, 0.55, EV + 2.8, 0.03, 8)
    k.box(m["slab"], (1.2, 0.3, 2.9), (x0 + 0.8, EV + 4.4, zw + 1.6))
    # ---- the striped chapel beside the front
    cx, cz, w, d, top = 73.5 - OX, 1.6 - OZ, 14, 10, 12.4
    for ax, az, hw, dd in ((1, 0, d / 2, w / 2), (-1, 0, d / 2, w / 2), (0, 1, w / 2, d / 2), (0, -1, w / 2, d / 2)):
        E_ = facing(cx + ax * dd, cz + az * dd, ax, az)
        for j in range(16):
            y = 0.6 + j * 0.74
            k.grid(m["frame" if j % 2 else "rk3"], [[E_(s, yy) for s in (-hw, 0, hw)] for yy in (y, y + 0.74)], angle=20)
        k.box(m["slab"], (2 * hw + 0.6, 0.4, 0.6), (0, top, 0.1), E_)
    E_ = facing(cx + w / 2, cz, 1, 0)
    for q, mm in ((0, "frame"), ):
        k.poly(m[mm], E_(-d / 2, top + 0.3, 0), E_(d / 2, top + 0.3, 0), E_(0, top + 2.7, 0))
        k.poly(m[mm], (cx - w / 2, top + 0.3, cz - d / 2), (cx - w / 2, top + 0.3, cz + d / 2), (cx - w / 2, top + 2.7, cz))
    for sg in (-1, 1):
        k.poly(m["roofs"], (cx - w / 2 - 0.3, top + 0.25, cz + sg * (d / 2 + 0.4)), (cx + w / 2 + 0.3, top + 0.25, cz + sg * (d / 2 + 0.4)), (cx + w / 2 + 0.3, top + 2.85, cz), (cx - w / 2 - 0.3, top + 2.85, cz))
    b.arch("dark", E_, 0, 9.0, 1.1, 9.0, 0.06, 12)
    b.ring("slab", E_, 0, 1.1, 9.0, 0.22, 0.02, 0.14, 12)
    b.quad("dark", E_, -0.75, 0.75, 3.4, 6.4, 0.06)
    k.box(m["slab"], (2.4, 0.3, 0.3), (0, 6.5, 0.1), E_)
    # ---- the tower
    tx, tz = 49.5 - OX, 1.5 - OZ
    k.box(m["c_straw"], (7.0, 15.5, 7.0), (tx, 4, tz))
    k.box(m["slab"], (7.5, 0.4, 7.5), (tx, 19.4, tz))
    a0 = TAU / 16
    def drum(mm, pts):
        k.turned(mm, pts, 8, (tx, 0, tz), angle=20, turn=a0)
    R8 = 3.55
    drum(C, [(R8, 19.7), (R8, 24), (R8, 28.2)])
    drum(m["c_white"], [(R8 + 0.05, 20.2), (R8 + 0.25, 20.4), (R8 + 0.05, 20.6)])
    drum(T, [(R8, 28.0), (R8 + 0.3, 28.3), (R8 + 0.75, 28.9), (R8 + 0.8, 29.2), (R8 - 0.3, 29.25)])
    drum(C, [(R8 - 0.25, 29.2), (R8 - 0.25, 34.4)])
    drum(T, [(R8 - 0.25, 34.1), (R8 + 0.05, 34.4), (R8 + 0.4, 34.8), (R8 + 0.4, 35.0), (R8 - 0.4, 35.1)])
    ap = math.cos(math.pi / 8)
    for i in range(8):
        a = TAU * i / 8
        E_ = facing(tx + math.cos(a) * R8 * ap, tz + math.sin(a) * R8 * ap, math.cos(a), math.sin(a))
        b.arch("dark" if i % 2 == 0 else "c_white", E_, 0, 22.2, 0.6, 25.2, 0.04, 8)
        b.ring("frame", E_, 0, 0.6, 25.2, 0.18, 0.02, 0.12, 8, 22.2)
        for j in range(5):                                                           # little arches under the walk
            s = (j - 2) * 0.56
            b.arch("c_beige", E_, s, 26.9, 0.2, 27.6, 0.05, 5)
        E_ = facing(tx + math.cos(a) * (R8 - 0.25) * ap, tz + math.sin(a) * (R8 - 0.25) * ap, math.cos(a), math.sin(a))
        b.arch("dark", E_, 0, 29.6, 0.68, 32.6, 0.04, 8)
        b.ring("frame", E_, 0, 0.68, 32.6, 0.2, 0.02, 0.14, 8, 29.6)
        E_ = facing(tx + math.cos(a) * (R8 + 0.66) * ap, tz + math.sin(a) * (R8 + 0.66) * ap, math.cos(a), math.sin(a))
        b.rail(E_, -1.6, 1.6, 29.2, 0, 0)
    n, rows = 24, 8
    P = []
    for j in range(rows + 1):
        t = j / rows * 0.95
        r = 3.35 * math.cos(t * math.pi / 2) ** 0.86
        P.append([(tx + math.cos(TAU * i / n) * r, 35 + 5.0 * math.sin(t * math.pi / 2), tz + math.sin(TAU * i / n) * r) for i in range(n)])
    k.grid(m["lead"], P, True, 40)
    for i in range(8):
        a = TAU * i / 8 + a0
        k.pipe(m["roofs2"], [(tx + math.cos(a) * 3.4 * math.cos(j / 7 * 1.45) ** 0.86, 35.02 + 5.0 * math.sin(j / 7 * 1.45), tz + math.sin(a) * 3.4 * math.cos(j / 7 * 1.45) ** 0.86) for j in range(8)], 0.09, 4)
    k.turned(m["roofs"], [(0.6, 39.6), (0.55, 40.6), (0.75, 40.7), (0.3, 41.3), (0.12, 41.5), (0.22, 41.8), (0.0, 42.1)], 10, (tx, 0, tz), angle=30)
    k.box(m["iron"], (0.07, 1.5, 0.07), (tx, 42, tz))
    k.box(m["iron"], (0.07, 0.07, 0.8), (tx, 42.9, tz))
    return b.node("santa-margherita-vernazza", 0.0)


BUILD = {"manarola": manarola, "vernazza": vernazza, "santa-margherita-vernazza": margherita}

if __name__ == "__main__":
    OUT = sys.argv[1]
    os.makedirs(OUT, exist_ok=True)
    for name in sys.argv[2:] or BUILD:
        reset()
        export(os.path.join(OUT, name + ".glb"), [BUILD[name]()])
