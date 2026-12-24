"""Neptune Terminals, the coal and potash port on North Vancouver's waterfront, for City Drive at full size: the coal
yard with its two stacker-reclaimers, the potash sheds with their towers and conveyors, the berths with their five
shiploaders, and the ships loading at them (src/drive-app/city/icon-places.js stands each in its place).

    python3 scripts/blender/neptune.py OUT_DIR [id ...]
    node scripts/pack-ride-art.mjs --light --to drive/public/cities/kit/icons OUT_DIR/*.glb

Worked out from the ground: metres east and north of 49.3054, -123.0491 and heights over the sea, from Natural Resources
Canada's lidar (Open Government Licence - Canada) and the open map's outlines (neptune-terminal.json, OpenStreetMap
contributors), as the same terminal was for 3D printing; and from what it's known to look like. No firm's name or badge.
"""
import json
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(__file__))
from lib import export, mat, reset  # noqa: E402
from mason import TAU, Kit, clamp, ease, mix  # noqa: E402

MAP = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "neptune-terminal.json")))
LAND = 4.0
SHED = math.radians(36.8)


def paint():
    """What it's all made of."""
    return dict(
        teal=mat("np_steel", 0x1B8A96, 0.5, 0.15), clad=mat("np_clad", 0x1F8F9B, 0.55, 0.1), deep=mat("np_steelb", 0x125E68, 0.55, 0.2),
        yellow=mat("np_rails", 0xE0B21C, 0.55), grey=mat("np_steelg", 0x8C9396, 0.55, 0.25), pale=mat("np_cladb", 0xB9BDBA, 0.6, 0.1),
        rust=mat("np_rust", 0x7B4530, 0.8), dark=mat("np_black", 0x202224, 0.7), belt=mat("np_belt", 0x191A1B, 0.9),
        concrete=mat("np_wash", 0x9A988F, 0.85), kerb=mat("np_washb", 0xB0ADA3, 0.85), roof=mat("np_shingle", 0x4C5148, 0.92), roofb=mat("np_shingleb", 0x555A52, 0.92),
        white=mat("np_white", 0xE4E4DE, 0.6), red=mat("np_cab", 0xC63A25, 0.5), coal=mat("np_coal", 0x1B1C1F, 0.93), pane=mat("np_pane", 0x35505C, 0.15, 0.35),
        lamp=mat("np_lamp_beam_w", 0xFFF4DC, 0.4), timber=mat("np_timber", 0x3F342A, 0.9), galv=mat("np_galv", 0xA9AEB0, 0.45, 0.4), orange=mat("np_orange", 0xD9641E, 0.5),
        potash=mat("np_potash", 0xB9674F, 0.95), deck=mat("np_oxide", 0x74372C, 0.8), boot=mat("np_boot", 0xA8372B, 0.65), hull=mat("np_topsides", 0x1D2126, 0.45), cream=mat("np_cream", 0xE9E5D8, 0.6),
    )


def turn(ang, l, w):
    """The four corners of a box l by w about its middle, turned (radians, anticlockwise from east)."""
    c, s = math.cos(ang), math.sin(ang)
    return [(x * c - y * s, x * s + y * c) for x, y in ((-l / 2, -w / 2), (l / 2, -w / 2), (l / 2, w / 2), (-l / 2, w / 2))]


class Site:
    """A part of the terminal, its model's middle at ( e, n ), its foot at `level` over the sea. Everything's put in by where
    it really is: ( east, north, height over the sea )."""

    def __init__(self, e=0.0, n=0.0, level=LAND):
        self.k, self.o, self.m = Kit(), (e, n, level), paint()

    def v(self, p):
        # (The game sinks a landmark half a metre into its ground.)
        return (p[0] - self.o[0], p[2] - self.o[2] + 0.5, self.o[1] - p[1])

    def add(self, m, pts, faces, angle=30):
        self.k.add(self.m[m], [self.v(p) for p in pts], faces, angle)

    def prism(self, m, ring, h0, h1, top=None, soffit=False):
        """A flat outline ( e, n ) stood from h0 to h1."""
        n = len(ring)
        self.add(m, [(*p, h) for h in (h0, h1) for p in ring], [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)] + ([tuple(range(n))] if soffit else []))
        self.add(top or m, [(*p, h1) for p in ring], [tuple(range(n))])

    def box(self, m, e, n, l, w, ang, h0, h1, top=None, soffit=True):
        self.prism(m, [(e + x, n + y) for x, y in turn(ang, l, w)], h0, h1, top, soffit)

    def bar(self, m, a, b, w, d, w1=None, d1=None):
        """A beam from a to b, w wide and d deep (its ends' own, if they differ), its middle on the line."""
        dx, dy, dz = b[0] - a[0], b[1] - a[1], b[2] - a[2]
        flat = math.hypot(dx, dy)
        L = math.hypot(flat, dz) or 1e-6
        side = (-dy / flat, dx / flat, 0) if flat > 1e-4 * L else (1, 0, 0)
        t = (dx / L, dy / L, dz / L)
        up = (t[1] * side[2] - t[2] * side[1], t[2] * side[0] - t[0] * side[2], t[0] * side[1] - t[1] * side[0])
        pts = []
        for p, ww, dd in ((a, w, d), (b, w1 or w, d1 or d)):
            pts += [tuple(p[i] + side[i] * s * ww / 2 + up[i] * u * dd / 2 for i in range(3)) for s, u in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
        self.add(m, pts, [(0, 1, 2, 3), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)])

    def rod(self, m, a, b, r, sides=4):
        self.k.pipe(self.m[m], [self.v(a), self.v(b)], r, sides, caps=False, angle=50)

    def drum(self, m, e, n, rows, sides=20, angle=35):
        """Something round standing at ( e, n ): [ ( radius, height ) ] from the bottom up."""
        at = self.v((e, n, 0))
        self.k.turned(self.m[m], [(r, h) for r, h in rows], sides, at, angle=angle)

    def wheel(self, m, c, axis, r, w, sides=16, hub=0.0):
        """A wheel at c, its axle along `axis` ( e, n )."""
        l = math.hypot(*axis)
        ax = (axis[0] / l, axis[1] / l)
        t = (-ax[1], ax[0])
        rows = []
        for off, rr in ((-w / 2, hub), (-w / 2, r), (w / 2, r), (w / 2, hub)):
            rows.append([self.v((c[0] + ax[0] * off + t[0] * math.cos(TAU * i / sides) * rr, c[1] + ax[1] * off + t[1] * math.cos(TAU * i / sides) * rr, c[2] + math.sin(TAU * i / sides) * rr)) for i in range(sides)])
        self.k.grid(self.m[m], rows, True, 40)

    def fence(self, m, pts, high=1.1, gap=3.0, r=0.045, mid=True):
        """A handrail along a line of points ( the floor's )."""
        for a, b in zip(pts, pts[1:]):
            L = math.dist(a, b)
            if L < 0.2:
                continue
            up = lambda p, h: (p[0], p[1], p[2] + h)  # noqa: E731
            self.rod(m, up(a, high), up(b, high), r, 3)
            if mid:
                self.rod(m, up(a, high * 0.52), up(b, high * 0.52), r * 0.8, 3)
            for i in range(max(1, round(L / gap)) + 1):
                p = tuple(mix(a[j], b[j], i / max(1, round(L / gap))) for j in range(3))
                self.rod(m, p, up(p, high), r, 3)

    def truss(self, m, a, b, w, d, bay=4.0, r=0.17, floor=True, lid=False):
        """A lattice box from a to b (its floor's middles), w wide and d high."""
        dx, dy = b[0] - a[0], b[1] - a[1]
        flat = math.hypot(dx, dy)
        s = (-dy / flat * w / 2, dx / flat * w / 2)
        n = max(1, round(math.dist(a, b) / bay))
        at = lambda t, side, up: (mix(a[0], b[0], t) + s[0] * side, mix(a[1], b[1], t) + s[1] * side, mix(a[2], b[2], t) + up)  # noqa: E731
        for side in (-1, 1):
            for up in (0, d):
                self.bar(m, at(0, side, up), at(1, side, up), r * 2, r * 2)
            for i in range(n):
                self.rod(m, at(i / n, side, 0), at(i / n, side, d), r * 0.75)
                self.rod(m, at(i / n, side, 0 if i % 2 else d), at((i + 1) / n, side, d if i % 2 else 0), r * 0.7)
            self.rod(m, at(1, side, 0), at(1, side, d), r * 0.75)
        for i in range(n + 1):
            self.rod(m, at(i / n, -1, d), at(i / n, 1, d), r * 0.6)
            self.rod(m, at(i / n, -1, 0), at(i / n, 1, 0), r * 0.8)
        return at

    def gallery(self, a, b, m="grey", w=3.4, d=2.6, hood="pale", rails="yellow", bay=5.0, legs=None, ground=LAND, frame="grey", span=22.0, walk=True):
        """A conveyor from a to b (its floor's middles): a lattice bridge with a round hood over the belt, a walkway down one side
        with its rail, on steel bents."""
        at = self.truss(m, a, b, w, d, bay)
        dx, dy = b[0] - a[0], b[1] - a[1]
        flat = math.hypot(dx, dy)
        t, s = (dx / flat, dy / flat), (-dy / flat, dx / flat)
        belt = [at(q, side * 0.62, 0.55) for q in (0, 1) for side in (-1, 1)]
        self.add("belt", belt, [(0, 1, 3, 2)])
        if hood:
            rows = []
            for q in (0, 1):
                p = at(q, 0, d - 0.9)
                rows.append([self.v((p[0] + s[0] * math.cos(math.pi * i / 8) * w * 0.46, p[1] + s[1] * math.cos(math.pi * i / 8) * w * 0.46, p[2] + math.sin(math.pi * i / 8) * w * 0.46)) for i in range(9)])
            self.k.grid(self.m[hood], rows, angle=50)
        if walk:
            e = w / 2 + 0.55
            p, q = [tuple([v[0] + s[0] * e, v[1] + s[1] * e, v[2] + 0.12]) for v in (a, b)]
            self.bar(m, p, q, 1.1, 0.12)
            o = 0.5
            self.fence(rails, [(p[0] + s[0] * o, p[1] + s[1] * o, p[2]), (q[0] + s[0] * o, q[1] + s[1] * o, q[2])], gap=3.4)
        n = max(1, round(flat / span)) if legs is None else legs
        for i in range(n):
            f = (i + 0.5) / n
            p = at(f, 0, 0)
            self.bent(frame, p, s, w, ground)

    def bent(self, m, p, s, w, ground, spread=0.16):
        """An A of two legs under p, across `s`, braced."""
        h = p[2] - ground
        if h < 1.2:
            return
        foot = w / 2 + h * spread
        top = [(p[0] + s[0] * q * w / 2, p[1] + s[1] * q * w / 2, p[2]) for q in (-1, 1)]
        low = [(p[0] + s[0] * q * foot, p[1] + s[1] * q * foot, ground - 0.4) for q in (-1, 1)]
        for a, b in zip(low, top):
            self.bar(m, a, b, 0.42, 0.42)
        n = max(1, round(h / 6))
        along = lambda q, f: tuple(mix(low[q][j], top[q][j], f) for j in range(3))  # noqa: E731
        for i in range(n):
            self.rod(m, along(0, i / n), along(1, (i + 1) / n), 0.11, 3)
            self.rod(m, along(1, i / n), along(0, (i + 1) / n), 0.11, 3)
            self.rod(m, along(0, (i + 1) / n), along(1, (i + 1) / n), 0.13, 3)
        for q in low:
            self.box("concrete", q[0], q[1], 1.5, 1.5, math.atan2(s[1], s[0]), ground - 0.6, ground + 0.45)

    def tower(self, e, n, l, w, ang, top, steel="teal", clad="clad", house=0.42, rails="yellow", duct=False, ground=LAND):
        """A transfer tower: a braced steel frame with floors, its top storeys clad."""
        corners = [(e + x, n + y) for x, y in turn(ang, l, w)]
        for c in corners:
            self.bar(steel, (*c, ground - 0.4), (*c, top), 0.55, 0.55)
        split = mix(top, ground, house)
        n_ = max(1, round((split - ground) / 6.5))
        for i in range(n_ + 1):
            h = mix(ground, split, i / n_)
            if i:
                self.box(steel, e, n, l + 1.5, w + 1.5, ang, h - 0.3, h, "grey")
                ring = [(e + x, n + y, h) for x, y in turn(ang, l + 1.4, w + 1.4)]
                self.fence(rails, ring + ring[:1], gap=3.5)
            if i < n_:
                h1 = mix(ground, split, (i + 1) / n_)
                for j in range(4):
                    a, b = corners[j], corners[(j + 1) % 4]
                    self.rod(steel, (*a, h), (*b, h1), 0.16)
                    self.rod(steel, (*b, h), (*a, h1), 0.16)
        # The stairs up one side, a flight to a floor.
        c, s = math.cos(ang), math.sin(ang)
        for i in range(n_):
            h, h1 = mix(ground, split, i / n_), mix(ground, split, (i + 1) / n_)
            x0, x1 = (-l * 0.36, l * 0.36) if i % 2 == 0 else (l * 0.36, -l * 0.36)
            y = -w / 2 - 1.3
            a, b = [(e + x * c - y * s, n + x * s + y * c, hh) for x, hh in ((x0, h), (x1, h1))]
            self.bar(rails, a, b, 0.9, 0.22)
            self.fence(rails, [a, b], gap=2.5)
        if clad:
            self.box(clad, e, n, l + 0.5, w + 0.5, ang, split, top, "pale")
            self.windows(e, n, l + 0.5, w + 0.5, ang, split + (top - split) * 0.55, 1.5)
        else:
            for j in range(4):
                a, b = corners[j], corners[(j + 1) % 4]
                self.bar(steel, (*a, top), (*b, top), 0.4, 0.5)
                self.rod(steel, (*a, split), (*b, top), 0.16)
        ring = [(e + x, n + y, top) for x, y in turn(ang, l + 0.3, w + 0.3)]
        self.fence(rails, ring + ring[:1], gap=3.5)
        if duct:
            x, y = l / 2 + 1.6, w * 0.2
            p = (e + x * c - y * s, n + x * s + y * c)
            self.k.pipe(self.m["galv"], [self.v(q) for q in ((*p, ground), (*p, top - 2), (e + (x - 2.5) * c, n + (x - 2.5) * s, top + 1.5), (e, n, top + 1.8))], 0.9, 8, angle=60)

    def windows(self, e, n, l, w, ang, h, high=1.3, gap=3.2, sides=(0, 1, 2, 3), skip=0):
        """A row of windows round a box, standing a little out of its walls."""
        q = turn(ang, l + 0.08, w + 0.08)
        for j in sides:
            a, b = q[j], q[(j + 1) % 4]
            L = math.dist(a, b)
            c = int(L // gap)
            for i in range(c):
                f0, f1 = (i + 0.5 - 0.32) / c, (i + 0.5 + 0.32) / c
                p, r = [(e + mix(a[0], b[0], f), n + mix(a[1], b[1], f)) for f in (f0, f1)]
                self.add("pane", [(*p, h), (*r, h), (*r, h + high), (*p, h + high)], [(0, 1, 2, 3)])

    def cabin(self, e, n, l, w, ang, h, m="pale", foot=LAND, roof=None):
        """A site building: a clad box with its windows and a door."""
        self.box(m, e, n, l, w, ang, foot - 0.4, h, roof or "white", False)
        self.box("kerb", e, n, l + 0.25, w + 0.25, ang, h, h + 0.3)
        for i in range(max(1, int((h - foot) // 3.6))):
            self.windows(e, n, l, w, ang, foot + 1.1 + 3.6 * i)

    def gable(self, p0, p1, width, eave, ridge, wall="concrete", roof="roof", ends=None, hip=0.0, foot=LAND, over=0.6):
        """A long shed: its middle line, its eaves' and ridge's heights."""
        dx, dy = p1[0] - p0[0], p1[1] - p0[1]
        L = math.hypot(dx, dy)
        t, s = (dx / L, dy / L), (-dy / L, dx / L)
        at = lambda along, across, h: (p0[0] + t[0] * along + s[0] * across, p0[1] + t[1] * along + s[1] * across, h)  # noqa: E731
        w = width / 2
        for q in (-1, 1):
            self.add(wall, [at(0, q * w, foot - 0.4), at(L, q * w, foot - 0.4), at(L, q * w, eave), at(0, q * w, eave)], [(0, 1, 2, 3)])
            drop = (ridge - eave) / w * over
            self.add(roof, [at(-over, q * (w + over), eave - drop), at(L + over, q * (w + over), eave - drop), at(L - hip, 0, ridge), at(hip, 0, ridge)], [(0, 1, 2, 3)])
        for x in (0, L):
            self.add(ends or roof, [at(x, -w, foot - 0.4), at(x, w, foot - 0.4), at(x, w, eave), at(hip if x == 0 else L - hip, 0, ridge - 0.05), at(x, -w, eave)], [(0, 1, 2, 3, 4)])
        return at, L


def flat_h(H, step, x0, y1, e, n):
    j, i = (e - x0) / step, (y1 - n) / step
    a, b = int(clamp(i, 0, len(H) - 2)), int(clamp(j, 0, len(H[0]) - 2))
    f, g = clamp(i - a), clamp(j - b)
    return mix(mix(H[a][b], H[a][b + 1], g), mix(H[a + 1][b], H[a + 1][b + 1], g), f)


def inside(p, ring):
    c = False
    for i in range(len(ring)):
        a, b = ring[i], ring[i - 1]
        if (a[1] > p[1]) != (b[1] > p[1]) and p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]:
            c = not c
    return c


def off(p, ring):
    """How far a spot is from an outline."""
    best = 1e9
    for i in range(len(ring)):
        a, b = ring[i], ring[i - 1]
        dx, dy = b[0] - a[0], b[1] - a[1]
        t = clamp(((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy or 1))
        best = min(best, math.hypot(p[0] - a[0] - dx * t, p[1] - a[1] - dy * t))
    return best


# The berm the reclaimers run on, from its north-east end.
BERM = ((31.0, 156.0), (-304.0, -40.0))
BU = ((BERM[0][0] - BERM[1][0]) / 388.12, (BERM[0][1] - BERM[1][1]) / 388.12)
BS = (-BU[1], BU[0])


def coal_heights(step=3.0):
    """The coal's piles, each at the slope coal lies at (36 degrees), with the marks the machines leave."""
    x0, y1, cols, rows = -345.0, 181.0, int(393 / step), int(303 / step)
    rnd = random.Random(7)
    lumps = [[rnd.uniform(-1, 1) for _ in range(cols // 3 + 3)] for _ in range(rows // 3 + 3)]
    H = [[0.0] * cols for _ in range(rows)]
    for ring, top in MAP["piles"]:
        long = max(((math.dist(a, b), a, b) for a in ring for b in ring), key=lambda q: q[0])
        ux, uy = (long[2][0] - long[1][0]) / long[0], (long[2][1] - long[1][1]) / long[0]
        for i in range(rows):
            for j in range(cols):
                e, n = x0 + j * step, y1 - i * step
                if not inside((e, n), ring):
                    continue
                h = off((e, n), ring) * math.tan(math.radians(36))
                q = min(h, top * (1 - math.exp(-((h / top) ** 1.6))) * 1.05)
                s, t = e * ux + n * uy, -e * uy + n * ux
                q += clamp(h / 5) * (0.8 * math.sin(t / 7 + 1.7 * math.sin(s / 17)) + 0.5 * math.sin(s / 5.5 + 2 * math.sin(t / 9)))
                H[i][j] = max(H[i][j], q + clamp(h / 3) * 0.5 * lumps[i // 3][j // 3])
    # (What's spilt between them.)
    for i in range(rows):
        for j in range(cols):
            e, n = x0 + j * step, y1 - i * step
            if H[i][j] < 0.4 and inside((e, n), MAP["yard"]):
                H[i][j] = max(H[i][j], clamp(off((e, n), MAP["yard"]) / 6) * (0.28 + 0.16 * lumps[i // 3][j // 3]))
    return H, step, x0, y1


def machine(S, x, wheel, back, coal):
    """A stacker-reclaimer on the berm where x east of the middle, its bucket wheel in the coal, its counterweight `back` m out."""
    c = (x, BERM[0][1] + (x - BERM[0][0]) * BU[1] / BU[0])
    tip = (wheel[0], wheel[1])
    Lb = math.dist(c, tip)
    d = ((tip[0] - c[0]) / Lb, (tip[1] - c[1]) / Lb)
    s = (-d[1], d[0])
    along, face = math.atan2(BU[1], BU[0]), math.atan2(d[1], d[0])
    run = lambda a, b, h: (c[0] + BU[0] * a + BS[0] * b, c[1] + BU[1] * a + BS[1] * b, h)  # noqa: E731  (along the berm)
    arm = lambda a, b, h: (c[0] + d[0] * a + s[0] * b, c[1] + d[1] * a + s[1] * b, h)  # noqa: E731  (along the boom)
    # Its bogies on their rails, the portal over them.
    for a in (-7, 7):
        for b in (-5, 5):
            S.box("yellow", *run(a, b, 0)[:2], 6.4, 1.1, along, 6.6, 7.6)
            for q in (-2.4, -0.8, 0.8, 2.4):
                S.wheel("dark", run(a + q, b, 6.35), BS, 0.55, 0.5, 10)
            S.bar("teal", run(a, b, 7.5), run(a * 0.86, b, 9.6), 1.6, 1.8)
    S.box("teal", *c, 17, 13, along, 9.2, 11.0)
    S.box("deep", *c, 14.5, 10.5, along, 11.0, 11.35)
    ring = [(*run(a, b, 11.0)[:2], 11.05) for a, b in ((-8.4, -6.4), (8.4, -6.4), (8.4, 6.4), (-8.4, 6.4))]
    S.fence("yellow", ring + ring[:1])
    S.drum("dark", *c, [(5.0, 11.2), (5.0, 12.6)], 24)
    S.drum("teal", *c, [(5.6, 12.6), (5.6, 13.6), (0.1, 13.6)], 24)
    # The deck that turns, with its electrical house.
    S.box("teal", *arm(-2.5, 0, 0)[:2], 15, 11, face, 13.5, 14.3, "grey")
    ring = [arm(a, b, 14.3) for a, b in ((-10, -5.5), (5, -5.5), (5, 5.5), (-10, 5.5))]
    S.fence("yellow", ring + ring[:1])
    S.box("clad", *arm(-6.6, 3.0, 0)[:2], 5.5, 3.6, face, 14.3, 17.4, "pale")
    S.box("galv", *arm(-6.6, -3.2, 0)[:2], 4.2, 2.8, face, 14.3, 16.4)
    # The pylon: two box columns that lean back as they rise, the arm for the counterweight, the mast's two legs over them.
    top = arm(-1.5, 0, 45)
    for b in (-2.7, 2.7):
        S.bar("teal", arm(2.4, b, 14.2), arm(-0.4, b, 25.5), 1.1, 2.6, 1.1, 3.4)
        S.bar("teal", arm(1.2, b, 25.6), arm(-back, b * 0.9, 29.0), 0.9, 2.4, 0.9, 1.3)
        S.bar("teal", arm(1.6, b, 25.5), arm(-0.9, b * 0.35, 44.4), 0.75, 1.0, 0.6, 0.7)
        S.bar("teal", arm(-9.5, b, 27.6), arm(-2.1, b * 0.35, 44.4), 0.75, 0.9, 0.6, 0.7)
        S.rod("teal", arm(-back + 2, b * 0.9, 29.4), arm(-1.5, b * 0.4, 45.0), 0.24, 5)
        S.fence("yellow", [arm(-back, b * 1.12, 30), arm(-1, b * 1.12, 27.2)], gap=3.0)
        S.rod("teal", arm(-4.9, b * 0.72, 35.2), arm(0.45, b * 0.72, 34.2), 0.2)
    for h, a0 in ((31.5, 0.8), (37.5, 0.0)):
        S.rod("teal", arm(a0, -1.9, h), arm(a0, 1.9, h), 0.24)
    for a in range(-int(back) + 3, 0, 4):
        S.rod("teal", arm(a, -2.5, 27.6 - a * 0.1), arm(a, 2.5, 27.6 - a * 0.1), 0.2)
    S.box("teal", *top[:2], 3.2, 3.4, face, 44.2, 45.0)
    ring = [(*arm(-1.5 + a, b, 0)[:2], 45.0) for a, b in ((-2.1, -2.2), (2.1, -2.2), (2.1, 2.2), (-2.1, 2.2))]
    S.fence("yellow", ring + ring[:1], gap=1.5)
    S.box("concrete", *arm(-back + 3.6, 0, 0)[:2], 6.8, 4.6, face, 24.6, 28.2)
    S.box("teal", *arm(-back + 3.6, 0, 0)[:2], 7.4, 5.6, face, 28.2, 28.9)
    # The boom: two plate girders with the belt between, down to the wheel's head.
    h0, h1 = 17.2, 15.2
    end = Lb - 5.5
    hb = lambda a: mix(h0, h1, a / end)  # noqa: E731
    for b in (-1.75, 1.75):
        S.bar("teal", arm(2.0, b, h0), arm(end, b, h1), 0.35, 1.9, 0.35, 1.4)
        S.fence("yellow", [arm(4, b * 1.75, h0 + 0.4), arm(end, b * 1.75, h1 + 0.4)], gap=3.0)
        S.bar("grey", arm(4, b * 1.5, h0 + 0.35), arm(end, b * 1.5, h1 + 0.35), 0.95, 0.1)
        # Its own small mast, and the stays over it.
        a1 = Lb * 0.3
        S.bar("teal", arm(a1 - 1.6, b, hb(a1) + 0.8), arm(a1, b * 0.7, hb(a1) + 8.4), 0.4, 0.5)
        S.bar("teal", arm(a1 + 1.6, b, hb(a1) + 0.8), arm(a1, b * 0.7, hb(a1) + 8.4), 0.4, 0.5)
        S.rod("teal", top, arm(a1, b * 0.7, hb(a1) + 8.4), 0.26, 5)
        S.rod("teal", arm(a1, b * 0.7, hb(a1) + 8.4), arm(end * 0.93, b, hb(end * 0.93) + 0.9), 0.24, 5)
        for f in (0.45, 0.62, 0.78):
            S.rod("teal", arm(end * f, b, hb(end * f) + 0.7), arm(end * f + 1.0, b * 0.85, mix(hb(a1) + 8.4, h1 + 0.9, (end * f + 1 - a1) / (end * 0.93 - a1))), 0.12)
    for i in range(int(end / 4)):
        a = 4 + i * 4
        if a < end:
            S.bar("deep", arm(a, -1.7, hb(a) - 0.4), arm(a, 1.7, hb(a) - 0.4), 0.3, 0.35)
    S.add("belt", [arm(1, -0.95, h0 + 0.55), arm(1, 0.95, h0 + 0.55), arm(end, 0.95, h1 + 0.55), arm(end, -0.95, h1 + 0.55)], [(0, 1, 2, 3)])
    # The head: the wheel beside the boom's end, its buckets, its drive, the red cab over it.
    w = arm(Lb + 0.6, -0.4, 0)
    low = LAND + flat_h(*coal, *w[:2])
    hw = max(low + 1.2, 9.4)
    for b in (-1.6, 1.6):
        S.bar("teal", arm(end - 0.5, b, h1), arm(Lb + 0.6, b, hw), 0.45, 1.7, 0.5, 1.1)
        S.bar("teal", arm(end - 0.5, b, h1 + 0.6), arm(end + 4.4, b, h1 + 3.4), 0.35, 0.6)
    S.wheel("deep", (*w[:2], hw), s, 3.7, 1.5, 24, 0.7)
    S.wheel("dark", (*w[:2], hw), s, 1.0, 4.6, 12)
    S.drum("yellow", *arm(Lb + 0.6, 3.4, 0)[:2], [(0.1, hw - 1.0), (1.05, hw - 1.0), (1.05, hw + 1.0), (0.1, hw + 1.0)], 12)
    for i in range(9):
        a = TAU * i / 9
        q0, q1 = (math.cos(a), math.sin(a)), (math.cos(a + 0.42), math.sin(a + 0.42))
        p = [(*arm(Lb + 0.6 + r * q[0], b, 0)[:2], hw + r * q[1]) for b in (-1.7, 0.9) for r, q in ((3.5, q0), (5.0, q0), (4.6, q1), (3.5, q1))]
        S.add("dark", p, [(0, 1, 2, 3), (4, 5, 6, 7), (0, 3, 7, 4), (1, 2, 6, 5), (2, 3, 7, 6)])
    S.box("teal", *arm(end + 2.6, 0, 0)[:2], 5.4, 5.2, face, h1 + 3.2, h1 + 3.6)
    ring = [(*arm(end + 2.6 + a, b, 0)[:2], h1 + 3.6) for a, b in ((-2.7, -2.6), (2.7, -2.6), (2.7, 2.6), (-2.7, 2.6))]
    S.fence("yellow", ring + ring[:1], gap=1.8)
    S.box("red", *arm(end + 3.0, 0.8, 0)[:2], 3.4, 2.8, face, h1 + 3.6, h1 + 6.4)
    S.windows(*arm(end + 3.0, 0.8, 0)[:2], 3.4, 2.8, face, h1 + 4.7, 1.2, 1.3)
    for b in (-2.2, 2.4):
        S.box("lamp", *arm(end + 5.4, b, 0)[:2], 0.3, 0.7, face, h1 + 4.8, h1 + 5.2)
    # The belt that climbs on to it from the berm, on its own trailer.
    a, b = run(47, 0, 7.4), run(4.5, 0, 21.0)
    S.bar("teal", (a[0], a[1], a[2] - 0.4), (b[0], b[1], b[2] - 0.4), 0.3, 0.3)
    for q in (-1.3, 1.3):
        S.bar("teal", (a[0] + BS[0] * q, a[1] + BS[1] * q, a[2]), (b[0] + BS[0] * q, b[1] + BS[1] * q, b[2]), 0.3, 1.1)
        S.fence("yellow", [(a[0] + BS[0] * q * 1.5, a[1] + BS[1] * q * 1.5, a[2] + 0.4), (b[0] + BS[0] * q * 1.5, b[1] + BS[1] * q * 1.5, b[2] + 0.4)], gap=2.8)
    S.add("belt", [(p[0] + BS[0] * q, p[1] + BS[1] * q, p[2] + 0.6) for p in (a, b) for q in (-1.0, 1.0)], [(0, 1, 3, 2)])
    for along_, h in ((30, 12.6), (18, 16.6)):
        for q in (-3.6, 3.6):
            S.bar("teal", run(along_ - 1.5, q * 1.35, 7.4), run(along_, q * 0.4, h), 0.5, 0.5)
            S.bar("teal", run(along_ + 1.5, q * 1.35, 7.4), run(along_, q * 0.4, h), 0.5, 0.5)
            S.box("yellow", *run(along_, q * 1.38, 0)[:2], 5.6, 0.9, along, 6.5, 7.4)
            for z in (-1.8, 0, 1.8):
                S.wheel("dark", run(along_ + z, q * 1.38, 6.3), BS, 0.5, 0.45, 10)
    S.bar("teal", run(36, 0, 6.8), run(8, 0, 6.8), 1.0, 0.5)
    S.box("clad", *run(38, -4.9, 0)[:2], 6.5, 3.0, along, 6.6, 9.8, "pale")


def dozer(S, e, n, h, ang):
    c, s = math.cos(ang), math.sin(ang)
    at = lambda x, y: (e + x * c - y * s, n + x * s + y * c)  # noqa: E731
    for y in (-1.35, 1.35):
        S.box("dark", *at(0, y), 5.0, 0.7, ang, h, h + 1.25)
    S.box("yellow", *at(0.5, 0), 4.2, 2.0, ang, h + 0.7, h + 2.3)
    S.box("yellow", *at(-1.3, 0), 1.9, 2.0, ang, h + 2.3, h + 3.7)
    S.windows(*at(-1.3, 0), 1.9, 2.0, ang, h + 2.55, 0.95, 0.9)
    S.box("grey", *at(3.6, 0), 0.4, 4.6, ang, h + 0.1, h + 1.9)
    for y in (-1.5, 1.5):
        S.bar("yellow", (*at(0.6, y), h + 0.8), (*at(3.5, y), h + 0.8), 0.25, 0.3)


def mast(S, e, n, high=30, foot=LAND, arms=((1, 0), (0, 1))):
    """One of the tall floodlight masts."""
    S.k.pipe(S.m["galv"], [S.v((e, n, foot - 0.4)), S.v((e, n, foot + high))], 0.34, 7, 0.16, False)
    S.box("concrete", e, n, 1.4, 1.4, 0, foot - 0.4, foot + 0.9)
    for ax, ay in arms:
        S.bar("galv", (e - ax * 1.6, n - ay * 1.6, foot + high), (e + ax * 1.6, n + ay * 1.6, foot + high), 0.18, 0.18)
        for q in (-1.5, -0.6, 0.6, 1.5):
            S.box("lamp", e + ax * q, n + ay * q, 0.55, 0.55, math.atan2(ay, ax), foot + high - 0.42, foot + high - 0.12)


def neptune_coal():
    S = Site(-150, 20)
    coal = coal_heights()
    H, step, x0, y1 = coal
    # The coal itself, down to the ground it lies on.
    ids, pts, faces = {}, [], []
    hide = lambda e, n: abs((e - BERM[0][0]) * BS[0] + (n - BERM[0][1]) * BS[1]) < 5.5 and -390 < (e - BERM[0][0]) * BU[0] + (n - BERM[0][1]) * BU[1] < 2  # noqa: E731
    for i in range(len(H) - 1):
        for j in range(len(H[0]) - 1):
            q = ((i, j), (i, j + 1), (i + 1, j + 1), (i + 1, j))
            if max(H[a][b] for a, b in q) < 0.05 or all(hide(x0 + b * step, y1 - a * step) for a, b in q):
                continue
            for a, b in q:
                if (a, b) not in ids:
                    ids[a, b] = len(pts)
                    pts.append((x0 + b * step, y1 - a * step, LAND - 0.06 + H[a][b]))
            faces.append(tuple(ids[p] for p in q))
    S.add("coal", pts, faces, 75)
    # The berm, its rails, the belt down the middle and the walk beside it.
    a, b = BERM
    angle = math.atan2(BU[1], BU[0])
    m = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
    S.box("concrete", *m, 388, 13.4, angle, LAND - 0.4, 5.5, "kerb", False)
    for q in (-5, 5):
        S.box("dark", m[0] + BS[0] * q, m[1] + BS[1] * q, 388, 0.22, angle, 5.5, 5.8)
    for i in range(98):
        p = mix(-192, 192, i / 97)
        e, n = m[0] + BU[0] * p, m[1] + BU[1] * p
        for q in (-1.1, 1.1):
            S.rod("teal", (e + BS[0] * q, n + BS[1] * q, 5.4), (e + BS[0] * q, n + BS[1] * q, 6.7), 0.09, 3)
    for q in (-1.15, 1.15):
        S.box("teal", m[0] + BS[0] * q, m[1] + BS[1] * q, 388, 0.18, angle, 6.5, 6.85)
    S.box("belt", *m, 386, 1.9, angle, 6.72, 6.8)
    for q in (-6.4, 6.4):
        S.fence("yellow", [(m[0] + BU[0] * p + BS[0] * q, m[1] + BU[1] * p + BS[1] * q, 5.5) for p in (-193, 193)], gap=5.0)
    machine(S, -195, (-252, 10), 36, coal)
    machine(S, -55, (-84, 62), 30, coal)
    # The wall round the yard, with its galvanised rail, open where the machines (and you) drive in.
    yard = MAP["yard"]
    gates = [(-352, 10, 13), (112, 128, 13), (-62, 178, 11)]
    for i, p in enumerate(yard):
        q = yard[(i + 1) % len(yard)]
        L = math.dist(p, q)
        n = max(1, round(L / 6))
        ang = math.atan2(q[1] - p[1], q[0] - p[0])
        for j in range(n):
            c0, c1 = [(mix(p[0], q[0], f), mix(p[1], q[1], f)) for f in (j / n, (j + 1) / n)]
            c = ((c0[0] + c1[0]) / 2, (c0[1] + c1[1]) / 2)
            if any(math.hypot(c[0] - g[0], c[1] - g[1]) < g[2] for g in gates) or abs((c[0] - a[0]) * BS[0] + (c[1] - a[1]) * BS[1]) < 9 or inside(c, SHED_RING):
                continue
            S.box("concrete", *c, L / n + 0.05, 0.45, ang, LAND - 0.4, LAND + 1.5, "kerb", False)
            S.fence("galv", [(*c0, LAND + 1.5), (*c1, LAND + 1.5)], 1.0, 3.0)
    # The belts out to the first berth, in and under their hoods.
    G = dict(m="grey", frame="grey")
    S.gallery((-304, -40, 9.5), (-384, -89, 33), **G, w=4.0, d=2.9)
    S.gallery((-394, -94, 27), (-430, -84, 14), **G)
    S.tower(-389, -91, 13, 12, math.radians(34), 41, house=0.3, duct=True)
    S.cabin(-432, -84, 17, 13, math.radians(-30), 15, "clad")
    # The belts in from the trains' dumpers.
    S.gallery((312, 122, 9), (203, 177, 27), **G, w=4.0, d=2.9)
    S.gallery((191, 179, 27), (31, 156, 7.4), **G, w=4.0, d=2.9)
    S.tower(197, 180, 11, 11, math.radians(-20), 34, house=0.25, duct=True)
    dumper(S, 342, 106, 60, 19, 19.7, 17.5)
    dumper(S, 131, 204, 33, 19, -13, 14.6)
    S.tower(116, 186, 9, 9, math.radians(-13), 27, clad=None, duct=True)
    for e, n, l, w, d_, h, kind in ((75, 172, 28, 9, 25, 13, "clad"), (134, 151, 15, 9, 37, 9, "clad"), (272, 149, 20, 14, -25, 11, "clad"), (291, 134, 13, 24, -25, 11, "pale"), (256, 99, 9, 20, -37, 8, "pale")):
        S.cabin(e, n, l, w, math.radians(d_), h, kind)
    # The offices, shops and stores at the west gate.
    for ring, h in MAP["offices"]:
        S.prism("pale", ring, LAND - 0.4, h, "white")
        S.prism("kerb", [(p[0] * 1.0, p[1] * 1.0) for p in ring], h, h + 0.5)
        storeys(S, ring, h)
    for ring, h in MAP["small"]:
        S.prism("pale", ring, LAND - 0.4, h, "white")
        storeys(S, ring, h)
    for e, n, l, w, d_, h in ((-440, -16, 12, 8, 4, 8), (-420, -15, 10, 8, 4, 8), (-470, -15, 9, 6, 0, 7.5), (-396, 12, 5, 16, 0, 8), (95, 140, 14, 7, 37, 8), (48, 185, 18, 5, 20, 8), (-10, 196, 14, 5, 20, 7.5)):
        S.cabin(e, n, l, w, math.radians(d_), h)
    for e, n, d_ in ((98, 157, 37), (104, 161, 37), (-345, -118, 20)):
        S.box("clad", e, n, 12.2, 2.5, math.radians(d_), LAND, LAND + 2.7)
    for e, n in ((-340, 40), (-262, 118), (-150, 166), (-20, 190), (-250, -78), (-300, 60), (-90, 178), (60, 120), (-346, -30)):
        mast(S, e, n, 30)
    for e, n, d_ in ((-150, 95, 0.6), (-210, -50, 2.4), (-20, 95, 4.0)):
        dozer(S, e, n, LAND - 0.3 + flat_h(*coal, e, n), d_)
    return S.k.node("neptune-coal", 7.0, 0.5, 12, True)


def storeys(S, ring, h):
    """Windows round a building of any outline, a row to a storey."""
    n = len(ring)
    area = sum(ring[i][0] * ring[(i + 1) % n][1] - ring[(i + 1) % n][0] * ring[i][1] for i in range(n))
    for i in range(n):
        a, b = ring[i], ring[(i + 1) % n]
        L = math.dist(a, b)
        if L < 4:
            continue
        o = (0.05 if area > 0 else -0.05) / L
        ox, oy = (b[1] - a[1]) * o, -(b[0] - a[0]) * o
        c = int(L // 3.4)
        for k in range(max(1, int((h - LAND) // 3.7))):
            y = LAND + 1.2 + 3.7 * k
            for j in range(c):
                p, q = [(mix(a[0], b[0], (j + f) / c) + ox, mix(a[1], b[1], (j + f) / c) + oy) for f in (0.2, 0.8)]
                S.add("pane", [(*p, y), (*q, y), (*q, y + 1.35), (*p, y + 1.35)], [(0, 1, 2, 3)])


def dumper(S, e, n, l, w, deg, h):
    """The shed a train runs through to be tipped, a car at a time: teal walls, a low roof, a black mouth each end."""
    ang = math.radians(deg)
    c, s = math.cos(ang), math.sin(ang)
    at = lambda x, y, z: (e + x * c - y * s, n + x * s + y * c, z)  # noqa: E731
    eave, door, hd = h - 2.4, 3.4, 8.2 + LAND - 1.4
    y0 = -w * 0.16
    for y in (-w / 2, w / 2):
        S.add("clad", [at(-l / 2, y, LAND - 0.4), at(l / 2, y, LAND - 0.4), at(l / 2, y, eave), at(-l / 2, y, eave)], [(0, 1, 2, 3)])
        S.add("pale", [at(-l / 2 - 0.5, y * 1.05, eave - 0.1), at(l / 2 + 0.5, y * 1.05, eave - 0.1), at(l / 2 + 0.5, 0, h), at(-l / 2 - 0.5, 0, h)], [(0, 1, 2, 3)])
    for x in (-l / 2, l / 2):
        S.add("clad", [at(x, -w / 2, LAND - 0.4), at(x, y0 - door, LAND - 0.4), at(x, y0 - door, hd), at(x, -w / 2, hd)], [(0, 1, 2, 3)])
        S.add("clad", [at(x, y0 + door, LAND - 0.4), at(x, w / 2, LAND - 0.4), at(x, w / 2, hd), at(x, y0 + door, hd)], [(0, 1, 2, 3)])
        S.add("clad", [at(x, -w / 2, hd), at(x, w / 2, hd), at(x, w / 2, eave), at(x, 0, h), at(x, -w / 2, eave)], [(0, 1, 2, 3, 4)])
        for y in (y0 - door, y0 + door):
            S.bar("yellow", at(x * 1.002, y, LAND), at(x * 1.002, y, hd), 0.4, 0.4)
    for y in (y0 - door - 0.4, y0 + door + 0.4):
        S.add("dark", [at(-l / 2 + 0.3, y, LAND - 0.4), at(l / 2 - 0.3, y, LAND - 0.4), at(l / 2 - 0.3, y, hd), at(-l / 2 + 0.3, y, hd)], [(0, 1, 2, 3)])
    S.add("dark", [at(-l / 2 + 0.3, y0 - door - 0.4, hd), at(l / 2 - 0.3, y0 - door - 0.4, hd), at(l / 2 - 0.3, y0 + door + 0.4, hd), at(-l / 2 + 0.3, y0 + door + 0.4, hd)], [(0, 1, 2, 3)])


# The first shed's outline, for what stops at it.
def _shed_ring(q, grow=0.0):
    x0, y0, x1, y1, w = q
    L = math.hypot(x1 - x0, y1 - y0)
    t = ((x1 - x0) / L, (y1 - y0) / L)
    s = (-t[1] * (w / 2 + grow), t[0] * (w / 2 + grow))
    return [(x0 + s[0], y0 + s[1]), (x1 + s[0], y1 + s[1]), (x1 - s[0], y1 - s[1]), (x0 - s[0], y0 - s[1])]


SHED_RING = _shed_ring(MAP["sheds"]["5721"], 1.0)


def neptune_potash():
    S = Site(70, 0)
    for i, (eave, ridge, roof, wall) in {"5721": (8, 30.4, "roof", "concrete"), "5710": (11, 37, "roofb", "concrete"), "5443": (12, 35.4, "clad", "clad")}.items():
        x0, y0, x1, y1, w = MAP["sheds"][i]
        at, L = S.gable((x0, y0), (x1, y1), w, eave, ridge, wall, roof, roof, 5.0 if roof != "clad" else 1.5)
        hip = 5.0 if roof != "clad" else 1.5
        # The white line along its ridge and down its corners, the belt's gallery along the top, and the vents.
        S.bar("white", at(hip, 0, ridge + 0.05), at(L - hip, 0, ridge + 0.05), 0.9, 0.35)
        for q in (-1, 1):
            S.bar("white", at(-0.5, q * (w / 2 + 0.6), eave - 0.45), at(L + 0.5, q * (w / 2 + 0.6), eave - 0.45), 0.4, 0.35)
            if roof == "clad":
                for k in range(int(L // 6)):
                    S.bar("deep", at(3 + k * 6, q * w / 2, eave), at(3 + k * 6, 0, ridge), 0.18, 0.2)
        S.fence("galv", [at(hip, 0.6, ridge + 0.1), at(L - hip, 0.6, ridge + 0.1)], 1.1, 6.0)
        for k in range(int(L // 24)):
            p = at(14 + k * 24, 0, ridge)
            S.box("galv", p[0], p[1], 2.2, 1.5, SHED, ridge, ridge + 1.6)
    # The loading bays down the first one's south side, a red loader's nose in the doors between.
    x0, y0, x1, y1, w = MAP["sheds"]["5721"]
    L = math.hypot(x1 - x0, y1 - y0)
    d = ((x1 - x0) / L, (y1 - y0) / L)
    s = (d[1], -d[0])
    for k in range(11):
        p = (x0 + d[0] * (41 + 28.3 * k) + s[0] * (w / 2 - 4), y0 + d[1] * (41 + 28.3 * k) + s[1] * (w / 2 - 4))
        if (41 + 28.3 * k) < L - 6:
            S.box("concrete", *p, 10, 15, SHED, LAND - 0.4, 12.6, "roofb", False)
            q = (p[0] + s[0] * 7.55, p[1] + s[1] * 7.55)
            S.box("dark", *q, 5.4, 0.12, SHED, LAND, LAND + 5)
    # What carries it: from the dumpers by the sheds' ends to the two outer berths.
    G = dict(m="rust", frame="grey", hood="pale")
    P = dict(m="grey", frame="grey", hood="pale")
    for a, b in (((-170, -146, 23.5), (-229, -176, 21.5)), ((-170, -146, 22.5), (-146, -213, 16.5)), ((-63, -119, 8.5), (-165, -144, 23.5)), ((-97, -74, 24.5), (-48, -134, 34)), ((-85, -255, 11), (-38, -219, 8.4))):
        S.gallery(a, b, **G)
    for a, b in (((-170, -146, 22.5), (-141, -112, 15.5)), ((-141, -112, 15.5), (-97, -75, 24.5)), ((-46, -133, 26.5), (-24, -156, 20.5)), ((-24, -156, 20.5), (-10, -174, 10.8)), ((135, 3, 34), (170, -64, 11.6)), ((135, 3, 26.5), (152, 17, 26.5)), ((156, -6, 9), (203, -26, 16.8)), ((203, -26, 13.8), (236, 2, 11.6))):
        S.gallery(a, b, **P)
    line = [(-136, -104, 12.6), (-118, -134, 12.6), (-108, -162, 13.6), (-98, -190, 15), (-92, -215, 17.6), (-85, -255, 24.6)]
    for a, b in zip(line, line[1:]):
        S.gallery(a, b, **P, legs=1)
    for e, n, l, w, dg, top, steel, clad, hs in ((-170, -146, 15, 15, 37, 29, "teal", "clad", 0.4), (-97, -74, 10, 11, 37, 32, "teal", "clad", 0.4), (-47, -134, 10, 15, 37, 40, "teal", "pale", 0.35), (-24, -156, 8, 8, 37, 28, "grey", "pale", 0.4), (-85, -255, 11, 11, -20, 31, "teal", "clad", 0.3), (135, 3, 11, 12, 37, 40, "teal", None, 0.3), (203, -26, 9, 9, 30, 22, "teal", "clad", 0.45), (170, -66, 8, 8, 37, 17, "grey", "pale", 0.5)):
        S.tower(e, n, l, w, math.radians(dg), top, steel, clad, hs, duct=top > 28)
    # The dumper for potash at the first shed's end, and its lift.
    S.box("clad", 256, 19, 48, 11, SHED, LAND - 0.4, 14.5, "pale", False)
    S.box("clad", 247, 11, 11, 12, SHED, LAND - 0.4, 23, "pale", False)
    S.windows(247, 11, 11, 12, SHED, 18.5, 1.4)
    # The belt along the edge of the third berth.
    for a, b in (((168, -68, LAND + 0.4), (110, -117, LAND + 0.4)), ((110, -117, LAND + 0.4), (-30, -217, LAND + 0.4))):
        S.gallery(a, b, m="grey", hood="pale", w=2.8, d=2.4, legs=0, walk=False)
    # The dust plant and its silos.
    for (x, y), (u, v) in zip([(139, -122), (149, -115), (160, -107)], [(124, -108), (135, -100), (146, -92)]):
        S.drum("concrete", x, y, [(5.6, LAND - 0.4), (5.6, 11), (5.0, 11.4)], 24)
        S.drum("teal", x, y, [(5.0, 11.4), (1.4, 13.4), (1.4, 14.2), (0.05, 14.3)], 24)
        S.box("clad", u, v, 9, 8, math.radians(-38), LAND - 0.4, 14, "pale", False)
        S.k.pipe(S.m["galv"], [S.v(p) for p in ((x, y, 14), (x, y, 16.2), (u, v, 16.2), (u, v, 14))], 0.6, 8)
    for x, y in ((163, -3), (169, -9), (161, -13)):
        S.drum("pale", x, y, [(3.4, LAND - 0.4), (3.4, 15), (1.2, 17), (0.05, 17.1)], 18)
    for x, y in ((-120, -220), (-112, -224), (-104, -228), (-117, -227), (-109, -231)):
        S.drum("pale", x, y, [(2.3, LAND - 0.4), (2.3, 9.4), (0.05, 10)], 14)
    # The round-roofed store.
    rows = [[S.v((-84 + 12 * math.cos(math.pi * i / 14), n, LAND - 0.2 + 11 * math.sin(math.pi * i / 14))) for i in range(15)] for n in (-187, -151)]
    S.k.grid(S.m["pale"], rows, angle=60)
    for n in (-187, -151):
        S.add("pale", [(-84 + 12 * math.cos(math.pi * i / 14), n, LAND - 0.2 + 11 * math.sin(math.pi * i / 14)) for i in range(15)], [tuple(range(15))])
    S.box("dark", -84, -187.1, 7, 0.1, 0, LAND, LAND + 6)
    # Shops, stores, sub-stations.
    for e, n, l, w, dg, h, m in ((-155, -96, 17, 17, -30, 14.3, "pale"), (9, -150, 67, 13, 36.8, 12, "pale"), (-122, -228, 45, 13, -25, 7.6, "pale"), (-104, -180, 9, 12, 0, 9, "pale"), (202, -116, 20, 17, -20, 9, "pale"), (212, -136, 20, 14, -25, 10, "pale"), (-70, -172, 12, 10, 20, 10, "pale"), (142, -60, 20, 12, 36.8, 14, "clad"), (-190, -186, 14, 6, -25, 8, "pale"), (-238, -190, 9, 5, -35, 7.5, "pale"), (232, -52, 12, 5, 60, 7.5, "pale"), (225, -90, 13, 5, 65, 7.5, "pale"), (240, -20, 12, 5, 55, 7.5, "pale"), (191, -74, 33, 18, 64.4, 15, "pale")):
        S.cabin(e, n, l, w, math.radians(dg), h, m)
    for e, n, dg in ((238, -35, 55), (218, -80, 65), (-300, -172, -25), (-310, -168, -25)):
        S.box("clad", e, n, 12.2, 2.5, math.radians(dg), LAND, LAND + 2.7)
    for e, n in ((-210, -170), (-120, -200), (30, -130), (180, -140), (240, -60), (-20, -200)):
        mast(S, e, n, 28)
    return S.k.node("neptune-potash", 7.0, 0.5, 12, True)


def loader(S, tail, stand, tip, zt, zb, high, spout, steel="teal", lattice=False, wide=3.6):
    """A shiploader: its belt up from the pivot to a gantry that rides a curved beam out over the water, the boom over the ship
    from there, hung from its mast, and the chute down into the hold."""
    t, g, p = tail, stand, tip
    L = math.dist(g, p)
    d = ((p[0] - g[0]) / L, (p[1] - g[1]) / L)
    s = (-d[1], d[0])
    Lt = math.dist(t, g)
    b = ((g[0] - t[0]) / Lt, (g[1] - t[1]) / Lt)
    bs = (-b[1], b[0])
    ang = math.atan2(d[1], d[0])
    at = lambda a, q, h: (g[0] + d[0] * a + s[0] * q, g[1] + d[1] * a + s[1] * q, h)  # noqa: E731
    bt = lambda a, q, h: (t[0] + b[0] * a + bs[0] * q, t[1] + b[1] * a + bs[1] * q, h)  # noqa: E731
    Q = 5.6
    # The pivot's house, and the bridge from it.
    S.tower(*t, 6.5, 6.5, math.atan2(b[1], b[0]), zt + 5, steel, "clad" if steel == "teal" else "pale", 0.45)
    if lattice:
        S.truss(steel, (*t, zt - 1), (*g, zb - 1), wide, 3.4, 4.5, 0.2)
    for q in (-1, 1):
        if not lattice:
            S.bar(steel, bt(0, q * wide / 2, zt), bt(Lt, q * wide / 2, zb), 0.3, 2.7)
            for k in range(int(Lt // 5)):
                S.bar(steel, bt(2.5 + k * 5, q * (wide / 2 + 0.16), mix(zt, zb, (2.5 + k * 5) / Lt) - 1.3), bt(2.5 + k * 5, q * (wide / 2 + 0.16), mix(zt, zb, (2.5 + k * 5) / Lt) + 1.3), 0.24, 0.24)
        S.fence("yellow", [bt(0, q * (wide / 2 + 0.7), zt + 0.6), bt(Lt, q * (wide / 2 + 0.7), zb + 0.6)], gap=3.0)
    S.add("grey", [bt(a, q * (wide / 2 + 0.75), mix(zt, zb, a / Lt) + 0.55) for a in (0, Lt) for q in (-1, 1)], [(0, 1, 3, 2)])
    S.add("belt", [bt(a, q, mix(zt, zb, a / Lt) + 1.1) for a in (0, Lt) for q in (-0.8, 0.8)], [(0, 1, 3, 2)])
    # The gantry: four raked legs on two bogies.
    for q in (-1, 1):
        foot = at(0, q * 7.2, Q)
        S.box("deep" if steel == "teal" else "dark", *foot[:2], 2.4, 5.6, ang, Q - 1.0, Q + 0.3)
        for z in (-1.8, -0.6, 0.6, 1.8):
            c = (foot[0] + s[0] * z, foot[1] + s[1] * z, Q - 0.95)
            S.wheel("dark", c, d, 0.5, 0.6, 10)
        for a in (-1.8, 1.8):
            S.bar(steel, at(a, q * 7.2, Q + 0.2), at(a * 0.8, q * 2.7, zb - 1.0), 0.75, 0.75)
        n = max(2, round((zb - Q) / 6))
        for i in range(n):
            f0, f1 = i / n, (i + 1) / n
            leg = lambda a, f: at(mix(a, a * 0.8, f), q * mix(7.2, 2.7, f), mix(Q, zb - 1, f))  # noqa: E731,B023
            S.rod(steel, leg(-1.8, f0), leg(1.8, f1), 0.13)
            S.rod(steel, leg(1.8, f0), leg(-1.8, f1), 0.13)
            S.rod(steel, leg(-1.8, f1), leg(1.8, f1), 0.16)
    for h in (mix(Q, zb, 0.5), zb - 1.2):
        r = mix(7.2, 2.7, (h - Q) / (zb - 1 - Q))
        for a in (-1.6, 1.6):
            S.bar(steel, at(a, -r, h), at(a, r, h), 0.6, 0.9)
    S.drum("dark", *g, [(3.0, zb - 1.0), (3.0, zb - 0.2)], 20)
    # The boom.
    far = L + 3.5
    if lattice:
        S.truss(steel, at(-6, 0, zb - 0.2), at(far, 0, zb + 0.6), wide, 2.6, 4.0, 0.2)
    else:
        for q in (-1, 1):
            S.bar(steel, at(-6, q * wide / 2, zb + 0.8), at(far, q * wide / 2, zb + 1.2), 0.3, 2.6, 0.3, 1.9)
            for k in range(int(far // 4.5)):
                S.bar(steel, at(2 + k * 4.5, q * (wide / 2 + 0.16), zb - 0.3), at(2 + k * 4.5, q * (wide / 2 + 0.16), zb + 2.0), 0.22, 0.22)
        S.add("rust", [at(a, q * wide / 2, zb - 0.35) for a in (-6, far) for q in (-1, 1)], [(0, 1, 3, 2)])
    for q in (-1, 1):
        S.fence("yellow", [at(-6, q * (wide / 2 + 0.6), zb + 1.7), at(far, q * (wide / 2 + 0.6), zb + 1.8)], gap=3.0)
        S.bar("grey", at(-6, q * (wide / 2 + 0.4), zb + 1.6), at(far, q * (wide / 2 + 0.4), zb + 1.7), 0.8, 0.1)
    S.add("belt", [at(a, q, zb + 2.3) for a in (-6, far) for q in (-0.8, 0.8)], [(0, 1, 3, 2)])
    # The mast, and what it holds up.
    top = at(-1.5, 0, high)
    for q in (-1, 1):
        S.bar(steel, at(1.2, q * wide / 2, zb + 1.5), at(-1.0, q * 0.7, high - 0.4), 0.6, 0.7, 0.45, 0.5)
        S.bar(steel, at(-5.4, q * wide / 2, zb + 1.5), at(-2.0, q * 0.7, high - 0.4), 0.5, 0.6, 0.4, 0.45)
        for f in (0.35, 0.68):
            S.rod(steel, at(mix(1.2, -1.0, f), q * mix(wide / 2, 0.7, f), mix(zb + 1.5, high - 0.4, f)), at(mix(-5.4, -2.0, f), q * mix(wide / 2, 0.7, f), mix(zb + 1.5, high - 0.4, f)), 0.16)
        for a in (far * 0.55, far * 0.94):
            S.rod("dark" if lattice else steel, (*top[:2], high), at(a, q * wide / 2, zb + 2.2), 0.11 if lattice else 0.18, 4)
        k = min(Lt * 0.75, 16)
        S.rod("dark" if lattice else steel, (*top[:2], high), bt(Lt - k, q * wide / 2, mix(zb, zt, k / Lt) + 1.4), 0.13 if lattice else 0.2, 4)
    for f in (0.5, 0.8):
        S.rod(steel, at(mix(1.2, -1.0, f), -mix(wide / 2, 0.7, f), mix(zb + 1.5, high, f)), at(mix(1.2, -1.0, f), mix(wide / 2, 0.7, f), mix(zb + 1.5, high, f)), 0.15)
    S.box(steel, *top[:2], 2.4, 2.6, ang, high - 0.6, high)
    ring = [(*at(-1.5 + a, q, 0)[:2], high) for a, q in ((-1.6, -1.6), (1.6, -1.6), (1.6, 1.6), (-1.6, 1.6))]
    S.fence("yellow", ring + ring[:1], gap=1.6)
    # The operator's cab under the boom, the machinery house over the gantry.
    S.box("pale", *at(L - 7, -wide / 2 - 1.5, 0)[:2], 2.8, 2.4, ang, zb - 2.8, zb - 0.2)
    S.windows(*at(L - 7, -wide / 2 - 1.5, 0)[:2], 2.8, 2.4, ang, zb - 1.9, 1.1, 1.2)
    S.box("clad" if steel == "teal" else "pale", *at(-3.2, 0, 0)[:2], 5.4, wide + 3.2, ang, zb + 2.6, zb + 5.6, "pale")
    # The chute, one length inside the next.
    n = 4
    rows = []
    for i in range(n):
        h0, h1 = mix(spout, zb + 0.6, i / n), mix(spout, zb + 0.6, (i + 1) / n)
        r = 0.95 + 0.16 * i
        rows += [(r, h0), (r, h1)]
    S.drum("rust", *p, [(0.9, spout - 1.2), (1.5, spout)] + rows, 14)
    S.box(steel, *p, 4.4, 4.8, ang, zb + 0.2, zb + 3.4)
    for q in (-1.9, 1.9):
        S.box("lamp", *at(L + 3.6, q, 0)[:2], 0.3, 0.7, ang, zb - 0.2, zb + 0.2)


SPOUT = 10.5
LOADERS = [
    ((-460, -42), (-459, -117), (-457, -162), 11.4, 28, 50, "teal", False),
    ((-352, -124), (-377, -159), (-413, -183), 16.6, 26, 44, "grey", True),
    ((-229, -176), (-252, -214), (-282, -232), 20, 26, 41, "teal", False),
    ((-146, -213), (-170, -250), (-202, -268), 16, 26, 41, "teal", False),
    ((-45, -187), (-29, -215), (12, -240), 17, 26, 42, "teal", False),
]


def piles(S, pts, h, r=0.45, m="timber"):
    for e, n in pts:
        S.k.pipe(S.m[m], [S.v((e, n, -4)), S.v((e, n, h))], r, 7, None, True)


def neptune_berths():
    S = Site(-250, -225, 0.0)
    # The wharf's deck and the dolphins, in concrete on their piles.
    for ring in MAP["quays"]:
        n = len(ring)
        area = abs(sum(ring[i][0] * ring[(i + 1) % n][1] - ring[(i + 1) % n][0] * ring[i][1] for i in range(n))) / 2
        c = (sum(p[0] for p in ring) / n, sum(p[1] for p in ring) / n)
        S.prism("concrete", ring, 1.6 if area > 100 else 0.4, 4.2, "kerb", True)
        edge = []
        for i in range(n):
            a, b = ring[i], ring[(i + 1) % n]
            L = math.dist(a, b)
            for j in range(max(1, round(L / (7 if area > 100 else 5)))):
                edge.append((mix(mix(a[0], b[0], j / max(1, round(L / 7))), c[0], 0.03), mix(mix(a[1], b[1], j / max(1, round(L / 7))), c[1], 0.03)))
        piles(S, edge, 1.8 if area > 100 else 0.6)
        S.fence("yellow", [(*mix2(p, c, 0.04), 4.2) for p in ring + ring[:1]], gap=3.2, r=0.06)
        if area < 100:
            S.drum("yellow", *c, [(0.45, 4.2), (0.35, 4.7), (0.6, 5.0), (0.05, 5.1)], 10)
    # The curved beams the loaders' gantries ride on, rust brown on their pads.
    for arc in MAP["arcs"]:
        fine = [arc[0]]
        for a, b in zip(arc, arc[1:]):
            fine += [(mix(a[0], b[0], f / 3), mix(a[1], b[1], f / 3)) for f in (1, 2, 3)]
        ribbon(S, "rust", fine, 3.2, 1.7, 4.2)
        ribbon(S, "dark", fine, 0.28, 4.2, 4.45)
        for q in (-1, 1):
            S.fence("rust", [(*p, 4.2) for p in beside(fine, q * 1.5)], gap=2.4, r=0.055)
        for p in arc:
            S.box("concrete", *p, 4.6, 4.6, 0.4, -1, 1.7)
            piles(S, [(p[0] + x, p[1] + y) for x in (-1.6, 1.6) for y in (-1.6, 1.6)], 0)
    walks = [[(-560, 2), (-503, -19)], [(-560, 2), (-566, -20)], [(-344, -183), (-333, -165)], [(-286, -206), (-277, -188)], [(-179, -257), (-172, -247)], [(-138, -276), (-128, -254)], [(8, -221), (133, -129)], [(-246, -225), (-243, -219)], [(-519, -59), (-504, -59)], [(-464, -103), (-459, -112)]]
    for w in walks:
        ribbon(S, "grey", w, 1.7, 3.75, 4.1)
        for q in (-1, 1):
            S.fence("yellow", [(*p, 4.1) for p in beside(w, q * 0.8)], gap=2.6, r=0.05)
        L = math.dist(*w)
        piles(S, [mix2(w[0], w[1], (i + 0.5) / max(1, round(L / 11))) for i in range(max(1, round(L / 11)))], 3.8, 0.35)
    S.box("concrete", -560, 2, 8, 8, 0, 0.6, 4.2)
    # (Two of the five stand on the land, whose ground is 4 m up.)
    for tail, stand, tip, zt, zb, high, steel, lattice in LOADERS:
        loader(S, tail, stand, tip, zt, zb, high, SPOUT, steel, lattice)
    return S.k.node("neptune-berths", 6.0, 0.5, 12, False)


def mix2(a, b, t):
    return (mix(a[0], b[0], t), mix(a[1], b[1], t))


def beside(line, d):
    """A line moved over to its left by d."""
    out = []
    for i, p in enumerate(line):
        a, b = line[max(0, i - 1)], line[min(len(line) - 1, i + 1)]
        L = math.dist(a, b) or 1
        out.append((p[0] - (b[1] - a[1]) / L * d, p[1] + (b[0] - a[0]) / L * d))
    return out


def ribbon(S, m, line, wide, h0, h1):
    l, r = beside(line, wide / 2), beside(line, -wide / 2)
    n = len(line)
    pts = [(*p, h) for h in (h0, h1) for side in (l, r) for p in side]
    f = []
    for i in range(n - 1):
        f += [(2 * n + i, 2 * n + i + 1, 3 * n + i + 1, 3 * n + i), (i, i + 1, n + i + 1, n + i), (i, i + 1, 2 * n + i + 1, 2 * n + i), (n + i, n + i + 1, 3 * n + i + 1, 3 * n + i)]
    for i in (0, n - 1):
        f.append((i, n + i, 3 * n + i, 2 * n + i))
    S.add(m, pts, f)


class Ship(Site):
    """A bulk carrier, its bow along +x, its middle over the origin, the sea at 0."""

    def __init__(self, long, beam, deck=11.5):
        super().__init__(0, 0, 0.0)
        self.L, self.B, self.D = long, beam, deck

    def half(self, x, h):
        """Half its breadth at x (0 the stern to 1 the bow), h up from the sea."""
        full = self.B / 2
        up = clamp((h + 3) / (self.D + 3))
        # Aft: a wide transom at the deck, a fine run below it. Forward: a full bow, flared at the top.
        aft = mix(0.30, 0.80, up ** 0.8)
        if x < 0.16:
            full *= mix(aft, 1, ease(x / 0.16))
        fore = 0.90 + 0.085 * up
        if x > 0.84:
            t = clamp((x - 0.84) / (fore + 0.015 - 0.84))
            full *= math.sqrt(max(0.0, 1 - t ** 2.3))
        return full


def bulk(name, long, beam, holds, opened, cargo, geared):
    S = Ship(long, beam)
    D, L, B = S.D, long, beam
    X = lambda f: (f - 0.5) * L  # noqa: E731
    xs = [0, 0.015, 0.04, 0.08, 0.12, 0.16, 0.3, 0.5, 0.7, 0.84, 0.87, 0.9, 0.925, 0.945, 0.96, 0.972, 0.981, 0.988, 0.994, 1.0]
    hs = [(-3, "boot"), (0, "boot"), (3.4, "boot"), (3.4001, "hull"), (7.5, "hull"), (D, "hull")]
    # The bow rakes forward as it rises.
    rake = lambda x, h: X(x) - (1 - clamp((h + 3) / (D + 3))) * 6.5 * clamp((x - 0.9) / 0.1)  # noqa: E731
    for q in (-1, 1):
        for (h0, m), (h1, _) in zip(hs, hs[1:]):
            if h1 - h0 < 0.01:
                continue
            S.k.grid(S.m[m], [[S.v((rake(x, h), q * S.half(x, h), h)) for x in xs] for h in (h0, h1)], angle=40)
        # The bulwark, higher round the bow.
        S.k.grid(S.m["hull"], [[S.v((rake(x, D), q * S.half(x, D), D + e_ * (1.1 + 2.5 * clamp((x - 0.915) / 0.012))) ) for x in xs if x >= 0.9] for e_ in (0, 1)], angle=40)
        S.fence("white", [(X(x), q * (S.half(x, D) - 0.3), D) for x in xs if x <= 0.9], 1.1, 6.0, 0.05)
    S.k.grid(S.m["boot"], [[S.v((X(0), y * S.half(0, h), h)) for y in (-1, 1)] for h in (-3, 0, 3.4)])
    S.k.grid(S.m["hull"], [[S.v((X(0), y * S.half(0, h), h)) for y in (-1, 1)] for h in (3.4, 7.5, D)])
    n = len(xs)
    S.add("deck", [(X(x), q * S.half(x, D), D) for x in xs for q in (-1, 1)], [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(n - 1)])
    fo = [x for x in xs if x >= 0.925]
    S.add("deck", [(X(x), q * S.half(x, D) * 0.985, D + 2.5) for x in fo for q in (-1, 1)], [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(len(fo) - 1)])
    w = S.half(0.925, D) * 0.985
    S.add("cream", [(X(0.925), -w, D), (X(0.925), w, D), (X(0.925), w, D + 2.5), (X(0.925), -w, D + 2.5)], [(0, 1, 2, 3)])
    # (The bulb under the bow, just showing.)
    S.k.ball(S.m["boot"], 2.6, S.v((X(0.978), 0, -2.2)), (2.2, 1, 1), 14, 10)
    # The hatches: covers shut, or rolled out to the sides over the cargo.
    h0, h1 = 0.185, 0.905
    s = (h1 - h0) / holds
    for i in range(holds):
        c, l, hw = X(h0 + s * (i + 0.5)), s * L * 0.7, B * 0.29
        for y in (-1, 1):
            S.box("deck", c, y * hw, l, 0.5, 0, D, D + 2.1)
        for x in (-1, 1):
            S.box("deck", c + x * l / 2, 0, 0.5, hw * 2, 0, D, D + 2.1)
        if i in opened:
            m = l / 2 - 0.3
            ring = [(c + a * m, b * (hw - 0.3)) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
            rise = 0.6 if i % 2 else 1.7
            pts = [(*p, D - 0.6) for p in ring] + [(c + 1.2 * math.cos(a), 1.2 * math.sin(a), D + rise) for a in (-2.36, -0.79, 0.79, 2.36)]
            S.add(cargo, pts, [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (4, 5, 6, 7)], 60)
            for y in (-1, 1):
                S.box("deck", c, y * (hw + B * 0.105), l * 0.97, B * 0.2, 0, D + 1.4, D + 2.5)
        else:
            for y in (-1, 1):
                S.box("deck", c, y * hw / 2, l + 0.7, hw - 0.12, 0, D + 2.1, D + 2.9)
                for k in range(5):
                    S.box("boot", c + (k - 2) * l / 5, y * hw / 2, 0.25, hw - 0.4, 0, D + 2.9, D + 3.05)
        if i < holds - 1:
            x = X(h0 + s * (i + 1))
            if geared:
                crane(S, x, D, s * L * 0.92, 0.55 if i in opened or i + 1 in opened else 0.04, i)
            else:
                S.box("cream", x, 0, s * L * 0.16, B * 0.2, 0, D, D + 3.2)
        for y in (-1, 1):
            S.drum("cream", X(h0 + s * (i + 1)), y * B * 0.33, [(0.5, D), (0.5, D + 1.5), (0.95, D + 1.7), (0.95, D + 2.2), (0.05, D + 2.3)], 10)
    # The house: six storeys, the bridge across the top with its wings, the funnel behind.
    x0, x1 = X(0.075), X(0.15)
    c, l = (x0 + x1) / 2, x1 - x0
    for k in range(5):
        wide = B * (0.78 if k < 2 else 0.62)
        h = D + k * 2.9
        S.box("cream", c, 0, l, wide, 0, h, h + 2.75)
        S.box("cream", c + 0.3, 0, l + 1.8, wide + 1.6, 0, h + 2.75, h + 2.9)
        S.windows(c, 0, l, wide, 0, h + 1.2, 0.85, 2.6)
        S.fence("white", [(c + 0.3 + a * (l / 2 + 0.8), b * (wide / 2 + 0.7), h + 2.9) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1), (-1, -1))], 1.0, 3.5, 0.04)
    h = D + 14.5
    S.box("cream", c + 1.2, 0, l * 0.72, B * 0.62, 0, h, h + 2.9, "white")
    q = turn(0, l * 0.72 + 0.1, B * 0.62 + 0.1)
    for a, b in ((q[1], q[2]), (q[0], q[1]), (q[2], q[3])):
        S.add("pane", [(c + 1.2 + a[0], a[1], h + 1.15), (c + 1.2 + b[0], b[1], h + 1.15), (c + 1.2 + b[0], b[1], h + 2.35), (c + 1.2 + a[0], a[1], h + 2.35)], [(0, 1, 2, 3)])
    S.box("cream", c + 2.4, 0, 3.4, B * 0.98, 0, h - 0.3, h)
    for y in (-1, 1):
        S.fence("white", [(c + 0.7, y * B * 0.31, h), (c + 0.7, y * B * 0.488, h), (c + 4.1, y * B * 0.488, h), (c + 4.1, y * B * 0.31, h)], 1.1, 2.0, 0.05)
        S.bar("cream", (c + 2.4, y * B * 0.31, h - 2.9), (c + 2.4, y * B * 0.46, h - 0.3), 1.2, 0.4)
    S.k.pipe(S.m["cream"], [S.v((c + 1, 0, h + 2.9)), S.v((c + 1, 0, h + 11))], 0.45, 8, 0.2)
    for z, w_ in ((5.2, 4.4), (7.4, 3.0)):
        S.bar("cream", (c + 1, -w_ / 2, h + z), (c + 1, w_ / 2, h + z), 0.3, 0.3)
    S.bar("white", (c + 1.6, -1.6, h + 6.2), (c + 1.6, 1.6, h + 6.2), 0.25, 0.5)
    fx = x0 - 5.2
    S.box("cream", fx, 0, 9, B * 0.44, 0, D, D + 9.5)
    S.box("teal" if geared else "orange", fx, 0, 6.4, 5.4, 0, D + 9.5, D + 16.5)
    S.box("white", fx, 0, 6.5, 5.5, 0, D + 12, D + 14.2)
    S.box("dark", fx, 0, 6.6, 5.6, 0, D + 16.2, D + 17.2)
    for y in (-1.2, 1.2):
        S.drum("dark", fx, y, [(0.55, D + 17), (0.55, D + 18.6)], 8)
    # The lifeboat on its ramp over the stern, the winches, the anchors, the foremast.
    S.bar("cream", (x0 - 10, B * 0.2, D + 7), (X(0.004), B * 0.2, D + 2.2), 1.6, 0.4)
    S.k.pipe(S.m["orange"], [S.v((x0 - 9.5, B * 0.2, D + 8.6)), S.v((x0 - 8.5, B * 0.2, D + 8.4)), S.v((X(0.012), B * 0.2, D + 4.4)), S.v((X(0.006), B * 0.2, D + 4.1))], [0.6, 1.4, 1.4, 0.6], 10)
    for x, y in ((0.945, 3.5), (0.945, -3.5), (0.028, -5.5), (0.028, 0)):
        S.wheel("galv", (X(x), y, D + (3.9 if x > 0.5 else 1.4)), (0, 1), 1.0, 2.4, 12)
    S.k.pipe(S.m["cream"], [S.v((X(0.95), 0, D + 2.5)), S.v((X(0.95), 0, D + 15))], 0.4, 7, 0.16)
    for y in (-1, 1):
        w = S.half(0.955, 6.5)
        S.box("dark", rake(0.955, 6.5), y * (w + 0.1), 2.2, 0.8, 0, 5.4, 7.6)
    return S.k.node(name, 6.0, 0.5, 12, False)


def crane(S, x, D, reach, up, i):
    """A ship's own deck crane: a post, the house that turns on it, the jib up out of the way or lying along the hatches."""
    S.drum("grey", x, 0, [(1.7, D), (1.5, D + 9.5), (2.1, D + 10.2), (2.1, D + 10.8)], 14)
    S.box("grey", x, 0, 4.4, 3.8, 0, D + 10.8, D + 16.4)
    S.windows(x, 0, 4.4, 3.8, 0, D + 12.2, 1.4, 2.0)
    S.box("grey", x + 0.8, 0, 1.4, 2.6, 0, D + 16.4, D + 19.4)
    ex, eh = x - math.cos(up) * reach, D + 11.6 + math.sin(up) * reach - (0 if up > 0.2 else 4.5)
    for y in (-1, 1):
        S.bar("grey", (x - 2.2, y * 1.6, D + 11.6), (ex, y * 0.45, eh), 0.5, 1.1, 0.35, 0.6)
        S.rod("dark", (x + 0.8, y * 0.8, D + 19.3), (ex, y * 0.4, eh + 0.3), 0.06, 3)
    for f in (0.2, 0.4, 0.6, 0.8):
        S.bar("grey", (mix(x - 2.2, ex, f), -1.6 + f * 1.1, mix(D + 11.6, eh, f)), (mix(x - 2.2, ex, f), 1.6 - f * 1.1, mix(D + 11.6, eh, f)), 0.3, 0.3)
    if up > 0.2:
        S.rod("dark", (ex, 0, eh), (ex, 0, eh - 6), 0.06, 3)
        S.box("yellow", ex, 0, 0.8, 0.8, 0, eh - 7.2, eh - 6)


def bulk_carrier():
    return bulk("bulk-carrier", 228, 32, 7, (0, 2, 3, 4, 6), "coal", False)


def bulk_carrier_geared():
    return bulk("bulk-carrier-geared", 197.5, 31, 5, (1, 3), "potash", True)


BUILD = {f.__name__.replace("_", "-"): f for f in (neptune_coal, neptune_potash, neptune_berths, bulk_carrier, bulk_carrier_geared)}

if __name__ == "__main__":
    out, *ids = sys.argv[1:]
    for i in ids or BUILD:
        reset()
        import lib
        lib._mats.clear()
        export(os.path.join(out, i + ".glb"), [BUILD[i]()])
