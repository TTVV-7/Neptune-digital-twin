"""Hatley Castle (1908, Samuel Maclure) for City Drive: grey rubble with sandstone dressings, a square battlemented tower
behind a pair of round turrets, half-timbered gables on its wings, slate roofs.
  python hatley.py OUT id [preview]    ( x along the front, heading 73 in icon-places.js; the entrance front looks toward -z )
The outline is OpenStreetMap's, heights measured from photos looked at only; the stone and slate are painted ( painted.py )."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
import numpy as np  # noqa: E402
from lib import export, mat, reset  # noqa: E402
from mason import TAU, Kit  # noqa: E402
from painted import blur, look, noise, picture, rgb, solid, together  # noqa: E402

V = np.array


def cells(N, across, rnd, flat=1.0):
    """Stones: how near each pixel is to a joint, and a number of its own for each stone. Meets itself at the edges."""
    pts = (np.stack(np.meshgrid(np.arange(across), np.arange(int(across * flat))), -1).reshape(-1, 2) + rnd.uniform(0.12, 0.88, (int(across * flat) * across, 2))) / V((across, int(across * flat)))
    x, y = np.meshgrid((np.arange(N) + 0.5) / N, (np.arange(N) + 0.5) / N)
    first, second, who = np.full((N, N), 9.0), np.full((N, N), 9.0), np.zeros((N, N), int)
    for i, (px, py) in enumerate(pts):
        dx, dy = np.abs(x - px), np.abs(y - py)
        d = np.hypot(np.minimum(dx, 1 - dx), np.minimum(dy, 1 - dy) * flat)
        near = d < first
        second = np.where(near, first, np.minimum(second, d))
        who = np.where(near, i, who)
        first = np.where(near, d, first)
    return (second - first) * across, rnd.uniform(0, 1, (len(pts), 3))[who]


def rubble():
    N = 768
    rnd = np.random.default_rng(1908)
    gap, own = cells(N, 11, rnd, 1.35)
    c = rgb(0x94948f) + (own[..., :1] - 0.5) * 0.13 + (own[..., 1:2] > 0.72) * (rgb(0xaba28f) - rgb(0x94948f)) * 0.7 + (own[..., 2:3] > 0.80) * (rgb(0x7a8085) - rgb(0x94948f))
    c = c * (1 + 0.10 * noise((N, N), 6, 6, rnd) + 0.07 * noise((N, N), 1.5, 1.5, rnd))[..., None]
    c *= (0.80 + 0.20 * np.clip(gap / 0.35, 0, 1))[..., None]
    c += (rgb(0xa9a497) - c) * (0.8 * np.clip(1 - gap / 0.10, 0, 1))[..., None]
    return picture("hat_fieldstone", c, 0.95)


def slates():
    N = 512
    rnd = np.random.default_rng(5)
    x, y = np.meshgrid(np.arange(N), np.arange(N))
    row = y * 16 // N
    at = (x + (row % 2) * N / 24) % N
    col = (at * 12 // N).astype(int)
    shade = rnd.uniform(-1, 1, (16, 12))[row, col]
    c = np.ones((N, N, 3)) * rgb(0x7c857f) + 0.055 * shade[..., None] + (rnd.uniform(0, 1, (16, 12))[row, col] > 0.8)[..., None] * (rgb(0x8a9080) - rgb(0x7c857f))
    edge = np.maximum(((y * 16) % N) > N * 0.88, ((at * 12) % N) < N * 0.06)
    c *= (1 - 0.35 * edge + 0.06 * noise((N, N), 2, 2, rnd))[..., None]
    return picture("hat_slates", c, 0.8)


class Skin:
    """Flat faces that wear a tiled picture, so many metres to the tile."""

    def __init__(self, material, metres):
        self.m, self.size, self.pts, self.at, self.faces = material, metres, [], [], []

    def poly(self, *pts):
        P = V(pts, float)
        n = np.cross(P[1] - P[0], P[2] - P[0])
        n = n / (np.linalg.norm(n) or 1)
        t = np.cross((0, 1, 0), n)
        t = t / np.linalg.norm(t) if np.linalg.norm(t) > 0.05 else V((1.0, 0, 0))
        b = np.cross(n, t)
        b = b if b[1] >= 0 else -b
        i = len(self.pts)
        self.pts += [tuple(p) for p in P]
        self.at += [(p @ t / self.size, p @ b / self.size) for p in P]
        self.faces.append(tuple(range(i, i + len(P))))

    def walls(self, ring, y0, y1, closed=True):
        for a, b in zip(ring, ring[1:] + ring[:1] if closed else ring[1:]):
            self.poly((a[0], y0, a[1]), (b[0], y0, b[1]), (b[0], y1, b[1]), (a[0], y1, a[1]))

    def solid(self, name):
        return solid(name, self.pts, self.faces, self.m, lambda _: V(self.at), 20)


def inside(ring):
    """1 if the ring runs so that its outside is on the right going along it (x, z), else -1."""
    return 1 if sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(ring, ring[1:] + ring[:1])) > 0 else -1


def build(name):
    k = Kit()
    stone, slate = Skin(rubble(), 5.2), Skin(slates(), 4.0)
    trim, dark, pane = mat("hat_dressed", 0xbdb39c, 0.9), mat("hat_timber", 0x47291f, 0.8), mat("hat_glass", 0x27323a, 0.12)
    plaster, lead, void = mat("hat_plaster", 0xb9b2a2, 0.95), mat("hat_lead", 0x70747a, 0.7), mat("hat_porch", 0x1c1a19, 0.95)

    def edge(a, b):
        """A wall's own frame: s along it from its middle, y, d out of it."""
        a, b = V(a, float), V(b, float)
        t = (b - a) / np.linalg.norm(b - a)
        out = V((t[1], -t[0]))
        mid = (a + b) / 2
        return lambda s, y, d: (mid[0] + t[0] * s + out[0] * d, y, mid[1] + t[1] * s + out[1] * d)

    def window(F, s, y, w, h, lights=2, bars=1):
        """Mullioned, in a sandstone surround with quoins."""
        k.box(pane, (w, h, 0.06), (s, y, 0.02), F)
        for e in (-1, 1):
            k.box(trim, (0.24, h + 0.5, 0.20), (s + e * (w / 2 + 0.12), y - 0.25, 0.05), F)
            for q in range(int(h / 0.7)):
                if q % 2 == 0:
                    k.box(trim, (0.20, 0.36, 0.14), (s + e * (w / 2 + 0.32), y + q * 0.7, 0.03), F)
        k.box(trim, (w, 0.25, 0.20), (s, y + h, 0.05), F)
        k.box(trim, (w + 0.7, 0.22, 0.34), (s, y - 0.25, 0.08), F)
        k.box(trim, (w + 0.9, 0.12, 0.34), (s, y + h + 0.25, 0.08), F)
        for i in range(1, lights):
            k.box(trim, (0.13, h, 0.12), (s - w / 2 + w * i / lights, y, 0.07), F)
        for i in range(bars):
            k.box(trim, (w, 0.12, 0.12), (s, y + h * (i + 1) / (bars + 1) + 0.1, 0.07), F)

    def band(ring, y, high=0.28, out=0.14, closed=True):
        for a, b in zip(ring, ring[1:] + ring[:1] if closed else ring[1:]):
            long = math.dist(a, b)
            if long > 0.15:
                k.box(trim, (long + out, high, out * 2), (0, y, 0), edge(a, b))

    def battlement(ring, y, closed=True, high=0.85, tooth=0.95, low=0.55):
        band(ring, y - 0.25, 0.25, 0.16, closed)
        for a, b in zip(ring, ring[1:] + ring[:1] if closed else ring[1:]):
            long, F = math.dist(a, b), edge(a, b)
            if long < 0.2:
                continue
            n = max(1, round((long + tooth * 0.8) / (tooth * 1.8)))
            step = (long + tooth * 0.8) / n if n > 1 else long
            stone.poly(F(-long / 2, y, 0), F(long / 2, y, 0), F(long / 2, y + low, 0), F(-long / 2, y + low, 0))
            stone.poly(F(long / 2, y, -0.4), F(-long / 2, y, -0.4), F(-long / 2, y + low, -0.4), F(long / 2, y + low, -0.4))
            k.box(trim, (long, 0.12, 0.5), (0, y + low, -0.2), F)
            for i in range(n):
                s = -long / 2 + tooth / 2 + i * step if n > 1 else 0
                w = tooth if n > 1 else min(tooth, long * 0.6)
                for d0, d1 in ((0, 0), ):
                    c = [F(s - w / 2, 0, d0), F(s + w / 2, 0, d0), F(s + w / 2, 0, -0.4), F(s - w / 2, 0, -0.4)]
                    stone.walls([(p[0], p[2]) for p in c], y + low, y + low + high)
                k.box(trim, (w + 0.12, 0.13, 0.54), (s, y + low + high, -0.2), F)

    def block(ring, top, bottom=-0.6, bands=()):
        if inside(ring) < 0:
            ring = ring[::-1]
        stone.walls(ring, bottom, top)
        k.box(lead, (0.01, 0.01, 0.01), (0, 0, 0))
        k.poly(lead, *[(x, top - 0.02, z) for x, z in ring][::-1])
        band(ring, -0.05, 0.55, 0.10)
        for y in bands:
            band(ring, y, 0.22, 0.10)
        return ring

    def box(u0, u1, v0, v1):
        return [(u0, v0), (u1, v0), (u1, v1), (u0, v1)]

    def roof(u0, u1, v0, v1, eave, ridge, axis="u", over=0.45):
        """Slates down both sides, their ends left for a gable."""
        if axis == "u":
            m = (v0 + v1) / 2
            slate.poly((u1, eave, v0 - over), (u0, eave, v0 - over), (u0, ridge, m), (u1, ridge, m))
            slate.poly((u0, eave, v1 + over), (u1, eave, v1 + over), (u1, ridge, m), (u0, ridge, m))
            k.pipe(lead, [(u0, ridge, m), (u1, ridge, m)], 0.13, 6)
            for v in (v0 - over, v1 + over):
                k.box(trim, (u1 - u0, 0.22, 0.22), ((u0 + u1) / 2, eave - 0.2, v))
        else:
            m = (u0 + u1) / 2
            slate.poly((u0 - over, eave, v0), (u0 - over, eave, v1), (m, ridge, v1), (m, ridge, v0))
            slate.poly((u1 + over, eave, v1), (u1 + over, eave, v0), (m, ridge, v0), (m, ridge, v1))
            k.pipe(lead, [(m, ridge, v0), (m, ridge, v1)], 0.13, 6)

    def timbered(F, half, eave, ridge, posts, out=0.35):
        """A gable end of plaster and posts, hung out over the wall, with its bargeboards."""
        k.poly(plaster, F(-half, eave, out), F(half, eave, out), F(0, ridge, out))
        k.box(dark, (half * 2 + 0.3, 0.42, 0.5), (0, eave - 0.2, out - 0.18), F)
        rise = (ridge - eave) / half
        for i in range(-posts, posts + 1):
            s = i * half * 0.92 / posts
            k.box(dark, (0.20, max(0.2, (half - abs(s)) * rise - 0.1), 0.10), (s, eave, out + 0.03), F)
        k.box(dark, (half * 1.05, 0.26, 0.12), (0, eave + (ridge - eave) * 0.46, out + 0.05), F)
        for e in (-1, 1):
            p, q = F(e * (half + 0.55), eave - 0.55 * rise + 0.12, out + 0.22), F(0, ridge + 0.12, out + 0.22)
            k.pipe(dark, [p, q], 0.24, 4)
        k.pipe(dark, [F(0, ridge - 0.5, out + 0.22), F(0, ridge + 1.1, out + 0.22)], 0.09, 6)
        k.box(pane, (half * 0.62, 1.35, 0.06), (0, eave + 0.55, out + 0.08), F)
        for i in range(5):
            k.box(dark, (0.11, 1.5, 0.12), (half * 0.31 * (i - 2) / 2, eave + 0.5, out + 0.09), F)

    def chimney(u, v, base, top, pots=2):
        r = box(u - 0.9, u + 0.9, v - 0.6, v + 0.6)
        stone.walls(r, base, top - 2.6)
        k.box(trim, (2.1, 0.3, 1.5), (u, top - 2.6, v))
        for i in range(pots):
            x = u + (i - (pots - 1) / 2) * 1.0
            k.turned(trim, [(0.50, top - 2.3), (0.40, top - 1.9), (0.40, top - 0.5), (0.56, top - 0.25), (0.56, top), (0.3, top)], 8, at=(x, 0, v), turn=TAU / 16, angle=30)

    def turret(u, v, r, top, n=8, a0=0.0):
        ring = [(u + math.cos(a0 + TAU * i / n) * r, v + math.sin(a0 + TAU * i / n) * r) for i in range(n)]
        block(ring, top, bands=(4.7, 8.6))
        battlement(ring, top, True, 0.75, 0.80, 0.5)
        return ring

    # ---- the long body, under one slate roof between the wings
    main = block(box(-18.5, 20.0, -0.7, 10.2), 9.2, bands=(4.7,))
    block(box(-28.4, -18.5, -0.7, 10.3), 7.4, bands=(4.7,))
    block(box(20.0, 27.0, -0.7, 11.0), 7.4, bands=(4.7,))
    roof(-24, 23, -0.7, 9.4, 10.0, 15.2)
    # ---- its wings, a gable at each end of each
    for u0, u1, front in ((12.8, 24.0, -10.9), (-26.6, -17.8, -10.75)):
        block(box(u0, u1, front, 4.0), 8.9, bands=(4.7,))
        half, mid = (u1 - u0) / 2, (u0 + u1) / 2
        roof(u0, u1, front - 0.5, 4.4, 8.9, 8.9 + half * 1.22, "v", 0.6)
        for a, b in (((u0, front), (u1, front)), ):
            F = edge(a, b)
            timbered(F, half, 8.9, 8.9 + half * 1.22, 5)
            window(F, -half * 0.56, 1.3, 1.5, 1.7, 2)
            window(F, half * 0.52, 1.3, 1.5, 1.7, 2)
            window(F, half * 0.66, 5.6, 0.9, 2.2, 1)
        # a canted oriel over the front of it
        F = edge((u0, front), (u1, front))
        o = [F(-3.1, 0, 0), F(-2.3, 0, 0.95), F(0.9, 0, 0.95), F(1.7, 0, 0)]
        ring = [(p[0], p[2]) for p in o]
        for y0, y1, m in ((5.0, 5.4, trim), (7.9, 8.3, trim)):
            for a, b in zip(ring, ring[1:]):
                k.box(m, (math.dist(a, b) + 0.1, y1 - y0, 0.3), (0, y0, 0), edge(a, b))
        stone.walls(ring, 5.2, 8.5, False)
        k.poly(trim, *[(x, 5.0, z) for x, z in ring])
        k.poly(lead, *[(x, 8.5, z) for x, z in ring][::-1])
        window(edge(ring[1], ring[2]), 0, 5.75, 2.5, 1.9, 3)
        for a, b in ((ring[0], ring[1]), (ring[2], ring[3])):
            window(edge(a, b), 0, 5.75, 0.62, 1.9, 1)
    # ---- battlemented bays in the corners between, two floors of big windows
    for ring in ([(6.1, -0.7), (6.2, -5.3), (12.8, -5.3), (12.8, -0.7)], [(-17.8, -0.7), (-17.8, -6.5), (-14.5, -6.5), (-12.8, -4.8), (-12.8, -0.7)]):
        pass
    bay = block([(-17.8, -6.5), (-14.5, -6.5), (-12.8, -4.8), (-12.8, 0), (-17.8, 0)], 9.6, bands=(4.7,))
    battlement([(-17.8, -6.5), (-14.5, -6.5), (-12.8, -4.8), (-12.8, 0)], 9.6, False)
    for a, b, w, n in (((-17.8, -6.5), (-14.5, -6.5), 1.9, 2), ((-14.5, -6.5), (-12.8, -4.8), 1.1, 1), ((-12.8, -4.8), (-12.8, 0), 1.6, 2)):
        for y in (1.2, 5.5):
            window(edge(a, b), 0, y, w, 2.4, n)
    block([(10.2, -5.5), (12.8, -5.5), (12.8, 0), (10.2, 0)], 9.6, bands=(4.7,))
    battlement([(10.2, 0), (10.2, -5.5), (12.8, -5.5)][::-1][::-1], 9.6, False)
    for y in (1.2, 5.5):
        window(edge((10.2, -5.5), (12.8, -5.5)), 0, y, 1.6, 2.4, 2)
        window(edge((10.2, 0), (10.2, -5.5)), 0, y, 1.6, 2.4, 2)
        for a, b in (((6.3, -0.7), (10.2, -0.7)), ((-12.8, -0.7), (-9.0, -0.7))):
            window(edge(a, b), 0, y, 1.5, 2.3, 2)
    for u in (8.6, -10.9):                                                                                 # little dormers on the roof behind
        k.box(dark, (1.7, 1.5, 0.2), (u, 10.8, -0.6))
        k.box(pane, (1.2, 1.1, 0.24), (u, 11.0, -0.62))
        k.poly(dark, (u - 1.1, 12.2, -0.75), (u + 1.1, 12.2, -0.75), (u, 13.5, -0.75))
        for e in (-1, 1):
            slate.poly((u + e * 1.3, 12.0, -0.9), (u + e * 1.3, 12.0, 2.4), (u, 13.6, 2.4), (u, 13.6, -0.9))
    # ---- the middle: the great square tower
    tower = box(-8.8, 5.9, -4.4, 13.5)
    tower = block(tower, 20.3, bands=(10.6, 15.4, 19.2))
    battlement(tower, 20.3, True, 1.0, 1.15, 0.6)
    F = edge((-8.8, -4.4), (5.9, -4.4))
    window(F, 0.2, 12.6, 3.6, 2.4, 4)
    for a, b in (((5.9, -4.4), (5.9, 13.5)), ((-8.8, 8.0), (-8.8, -4.4))):
        window(edge(a, b), 0, 16.2, 2.6, 2.0, 3)
    for s in (-6.6, 6.6):                                                                                  # rainwater pipes with their heads
        k.pipe(trim, [F(s, 11, 0.2), F(s, 17.6, 0.2)], 0.09, 6)
        k.box(trim, (0.45, 0.5, 0.35), (s, 17.6, 0.22), F)
    k.pipe(mat("hat_pole", 0xe9e9e6, 0.4), [(-1.6, 20.3, 1), (-1.6, 27.0, 1)], 0.07, 6)
    red, white = mat("hat_flag_red", 0xc8202c, 0.7), mat("hat_flag", 0xf1efe9, 0.7)
    for i, (m, w) in enumerate(((red, 0.55), (white, 1.1), (red, 0.55))):
        x = -1.6 - (0, 0.55, 1.65)[i]
        k.poly(m, (x, 25.7, 1), (x - w, 25.7, 1 + 0.12 * (i - 1)), (x - w, 26.9, 1 + 0.12 * (i - 1)), (x, 26.9, 1))
    k.box(red, (0.42, 0.5, 0.05), (-2.7, 26.05, 1.0))
    # the front block under it, between two turrets
    face = block(box(-5.0, 2.5, -10.4, -4.0), 11.2, bands=(4.7,))
    battlement([(-5.0, -10.4), (2.5, -10.4)], 11.2, False, 0.7, 0.85, 0.5)
    window(edge((-5.0, -10.4), (2.5, -10.4)), 0, 6.3, 5.4, 2.7, 6, 2)
    for u in (4.9, -7.9):
        ring = turret(u, -6.7, 2.75, 12.2, 8, TAU / 16)
        for a, b in zip(ring, ring[1:] + ring[:1]):
            mid = ((a[0] + b[0]) / 2 - u, (a[1] + b[1]) / 2 + 6.7)
            if mid[1] < -1.2 or abs(mid[0]) > 2.4 and mid[0] * (1 if u > 0 else -1) > 0:
                window(edge(a, b), 0, 1.3, 0.75, 1.3, 1, 0)
                window(edge(a, b), 0, 6.2, 0.75, 2.3, 1)
    # ---- the carriage porch, its wide low arches open on three sides
    u0, u1, v0, v1, high = -4.0, 1.4, -17.6, -10.4, 5.5
    def arch(F, half, wide, spring, rise):
        """A wall with a four-centred arch through it, and its moulding."""
        n = 12
        arc = [(-wide + 2 * wide * i / n, spring + rise * (1 - abs(2 * i / n - 1) ** 2.4)) for i in range(n + 1)]
        for d in (0, -0.8):
            for (a, p), (b, q) in zip(arc, arc[1:]):
                stone.poly(F(a, p, d), F(b, q, d), F(b, high, d), F(a, high, d))
            for e in (-1, 1):
                stone.poly(F(e * wide, -0.5, d), F(e * half, -0.5, d), F(e * half, high, d), F(e * wide, high, d))
        path = [(-wide, -0.5)] + arc + [(wide, -0.5)]
        for (a, p), (b, q) in zip(path, path[1:]):
            k.poly(trim, F(a, p, 0.02), F(b, q, 0.02), F(b, q, -0.82), F(a, p, -0.82))
        for grow, rad in ((0.10, 0.13), (0.42, 0.09)):
            k.pipe(trim, [F(a * (1 + grow / wide), p + grow * (p >= spring), 0.05) for a, p in path], rad, 5)
    arch(edge((u0, v0), (u1, v0)), 2.7, 2.15, 1.9, 1.5)
    arch(edge((u1, v0), (u1, v1)), 3.6, 2.5, 2.2, 1.5)
    arch(edge((u0, v1), (u0, v0)), 3.6, 2.5, 2.2, 1.5)
    k.poly(lead, (u0, high, v0), (u1, high, v0), (u1, high, v1), (u0, high, v1))
    k.box(void, (4.6, 0.1, 6.4), (-1.3, high - 0.3, -13.8))
    battlement([(u0, v1), (u0, v0), (u1, v0), (u1, v1)], high, False, 0.55, 0.75, 0.4)
    for u, e in ((u0, -1), (u1, 1)):                                                                         # stepped buttresses at its corners
        for w, y0, y1 in ((1.3, -0.5, 1.9), (0.9, 1.9, 3.7), (0.55, 3.7, 4.9)):
            stone.walls(box(*sorted((u, u + e * w)), v0, v0 + 0.8), y0, y1)
            k.box(trim, (w + 0.1, 0.16, 0.95), (u + e * w / 2, y1, v0 + 0.4))
    k.box(void, (2.4, 3.2, 0.1), (-1.3, 0, -10.48))
    # ---- the garden side: the same tower standing out to the terrace, taller at the corner where its stair is, a canted bay up its middle
    stair = block(box(-9.0, -4.4, 8.8, 13.75), 23.4, bands=(15.4, 19.2))
    battlement(stair, 23.4, True, 1.0, 0.95, 0.6)
    F = edge((-4.4, 13.75), (-9.0, 13.75))
    for y, w, h, n in ((13.2, 0.9, 1.7, 1), (17.0, 1.5, 1.4, 2), (20.8, 2.3, 1.3, 3)):
        window(F, 0, y, w, h, n, 0)
    middle = [(1.9, 13.5), (0.6, 15.4), (-3.5, 15.4), (-4.8, 13.5)]
    block(middle, 12.7, bands=(4.7, 8.7))
    battlement(middle, 12.7, False, 0.7, 0.8, 0.5)
    F = edge((5.9, 13.5), (-8.8, 13.5))
    for y in (1.2, 5.4, 9.4):
        window(edge(middle[1], middle[2]), 0, y, 3.1, 2.5, 4 if y > 9 else 3)
        for q, t in ((middle[0], middle[1]), (middle[2], middle[3])):
            window(edge(q, t), 0, y, 1.3, 2.5, 2)
        for at in (-5.4, 5.4):
            window(edge((5.9, 13.5), (-8.8, 13.5)) if at < 0 else edge((5.9, 13.76), (-8.8, 13.76)), at, y, 1.9, 2.3, 2)
    window(F, 0, 14.6, 4.0, 1.4, 4, 0)
    window(F, -5.2, 13.9, 1.0, 1.9, 1)
    for u0, u1, v in ((-28.4, -18.5, 10.3), (20.0, 27.0, 11.0)):                                           # a gable at each end of it
        mid, half = (u0 + u1) / 2, (u1 - u0) / 2
        top = 7.4 + half * 1.08
        roof(u0, u1, 3.5, v + 0.5, 7.4, top, "v", 0.5)
        F = edge((u1, v), (u0, v))
        stone.poly(F(-half, -0.6, 0), F(half, -0.6, 0), F(half, 7.4, 0), F(-half, 7.4, 0))
        timbered(F, half, 7.4, top, 4)
        if half > 4:
            ring = [(mid + 2.2, v), (mid + 1.3, v + 1.1), (mid - 1.3, v + 1.1), (mid - 2.2, v)]
            block(ring, 8.2, bands=(4.4,))
            for y in (1.0, 5.2):
                window(edge(ring[1], ring[2]), 0, y, 1.9, 2.3, 3)
                for q, t in ((ring[0], ring[1]), (ring[2], ring[3])):
                    window(edge(q, t), 0, y, 0.8, 2.3, 1)
        else:
            window(F, 0, 1.2, 2.2, 2.3, 3)
            window(F, 0, 4.7, 3.2, 1.9, 4)
    for u0, u1, dormers in ((-18.5, -8.8, (-17.0, -14.0, -10.6)), (5.9, 20.0, (8.4, 12.7, 17.0))):         # and a battlemented wall between, small gables over it
        battlement([(u1, 10.2), (u0, 10.2)], 9.2, False, 0.6, 0.8, 0.5)
        F = edge((u1, 10.2), (u0, 10.2))
        for at in ((0,) if u1 < 0 else (3.0, -3.2)):
            for y in (1.2, 5.4):
                window(F, at, y, 3.4 if at >= 0 else 1.7, 2.3, 4 if at >= 0 else 2)
        for u in dormers:
            G = edge((u + 1, 9.4), (u - 1, 9.4))
            k.box(dark, (2.2, 1.7, 0.2), (0, 10.2, 0), G)
            k.box(pane, (1.5, 1.1, 0.1), (0, 10.6, 0.1), G)
            k.box(dark, (0.12, 1.1, 0.14), (0, 10.6, 0.1), G)
            k.poly(plaster, G(-1.3, 11.8, 0.1), G(1.3, 11.8, 0.1), G(0, 13.6, 0.1))
            for e in (-1, 1):
                k.pipe(dark, [G(e * 1.75, 11.3, 0.25), G(0, 13.8, 0.25)], 0.17, 4)
                slate.poly(*[G(*q) for q in ((e * 1.75, 11.3, 0.25), (e * 1.75, 11.3, -3.2), (0, 13.75, -3.2), (0, 13.75, 0.25))])
    for q, t in (((24.0, -10.9), (24.0, -0.7)), ((27.0, -0.7), (27.0, 10.2)), ((-26.6, -0.7), (-26.6, -10.7)), ((-28.4, 10.2), (-28.4, -0.7))):
        for at in (-2.6, 2.6):
            for y in (1.2, 5.2):
                window(edge(q, t), at, y, 1.6, 2.1, 2)
    # ---- chimneys
    for u, v, top, pots in ((22.6, -3.0, 17.2, 2), (14.6, -1.0, 17.4, 1), (-15.6, -2.0, 17.6, 3), (-24.6, 2.0, 17.0, 2), (18.6, 7.2, 18.4, 1), (-18.6, 6.5, 18.8, 1), (-16.0, 7.4, 17.6, 1)):
        chimney(u, v, 8.0, top, pots)
    # ---- the terrace on the garden side, with its wall
    ring = box(-29.5, 28.0, 9.0, 18.2)
    stone.walls(ring if inside(ring) > 0 else ring[::-1], -6, -0.1)
    k.box(trim, (57.8, 0.22, 9.4), (-0.75, -0.14, 13.6))
    for lo, hi in ((-29.3, -3.6), (0.6, 27.8)):                                                              # its balustrade, open in the middle
        k.box(trim, (hi - lo, 0.16, 0.34), ((lo + hi) / 2, 0.92, 18.0))
        for i in range(int((hi - lo) / 0.62) + 1):
            post = i % 8 == 0
            k.box(trim, (0.42 if post else 0.17, 1.12 if post else 0.86, 0.42 if post else 0.17), (lo + 0.2 + i * 0.62, 0.06, 18.0))
    node = together(name, [stone.solid("stone"), slate.solid("slates"), k.node("dressings", ground=False)], 5.0, 0.42)
    for v in node.data.vertices:                                                                           # (Its floors are lower than they were drawn: by the photos the tower is 19 m.)
        v.co.z *= 0.86
    return node


if __name__ == "__main__":
    out, name = sys.argv[1], sys.argv[2]
    reset()
    node = build(name)
    if len(sys.argv) > 3:
        look("/tmp/sf/prev/hat", (-1, 8, -4), 34, [(180, 5), (215, 12), (0, 8), (30, 25)], 900)
    export(os.path.join(out, name + ".glb"), [node])
