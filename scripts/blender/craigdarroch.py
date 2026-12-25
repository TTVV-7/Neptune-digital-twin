"""Craigdarroch Castle, Victoria (1890) for City Drive: rock-faced sandstone in courses, steep red roofs, stepped-up gables,
tall chimneys with red caps, a verandah on pink columns round two sides, and the round lookout with its tall cone.
  python craigdarroch.py OUT id [preview]    ( x along the verandah front, heading 101 in icon-places.js; that front looks toward +z )
The outline is OpenStreetMap's, heights measured from photos looked at only; the stone and tiles are painted ( painted.py )."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
import numpy as np  # noqa: E402
from hatley import Skin, inside  # noqa: E402
from lib import export, mat, reset  # noqa: E402
from mason import TAU, Kit  # noqa: E402
from painted import look, noise, picture, rgb, together  # noqa: E402

V = np.array


def courses():
    """Blocks left rough, in level rows of uneven heights: each lit along its top and dark along its foot."""
    N = 768
    rnd = np.random.default_rng(1890)
    c = np.ones((N, N, 3))
    y = 0
    highs = []
    while y < N - 30:
        h = int(rnd.choice([44, 58, 72, 86]))
        h = N - y if N - y - h < 40 else h
        highs.append((y, h))
        y += h
    grain = 0.10 * noise((N, N), 7, 7, rnd) + 0.08 * noise((N, N), 2, 3, rnd)
    for y, h in highs:
        x = int(rnd.uniform(0, 80))
        first = x
        while x < N + first - 20:
            w = int(h * rnd.uniform(1.3, 3.0))
            w = N + first - x if N + first - x - w < 50 else w
            col = rgb(0x98937f) * (1 + rnd.uniform(-0.13, 0.11))
            kind = rnd.uniform()
            col = col + (rgb(0xa8987a) - col) * 0.55 if kind > 0.82 else col + (rgb(0x7d8176) - col) * 0.6 if kind < 0.20 else col
            v, u = np.mgrid[0:h, 0:w]
            lump = 0.13 * np.cos(np.pi * (v / h - 0.12)) + 0.05 * np.cos(np.pi * u / w + rnd.uniform(0, 3))
            near = np.minimum(np.minimum(v, h - 1 - v), np.minimum(u, w - 1 - u))
            joint = 1 - 0.34 * np.clip(1 - near / 4.0, 0, 1)
            at = np.ix_(np.arange(y, y + h), np.arange(x, x + w) % N)
            c[at] = col * ((1 + lump + grain[at]) * joint)[..., None]
            x += w
    return picture("crg_courses", c, 0.95)


def tiles():
    N = 512
    rnd = np.random.default_rng(7)
    x, y = np.meshgrid(np.arange(N), np.arange(N))
    row = y * 16 // N
    at = (x + (row % 2) * N / 28) % N
    col = (at * 14 // N).astype(int)
    c = rgb(0x82494a) * (1 + 0.10 * rnd.uniform(-1, 1, (16, 14))[row, col] + 0.06 * noise((N, N), 30, 40, rnd))[..., None]
    edge = np.maximum(((y * 16) % N) > N * 0.86, 0.6 * (((at * 14) % N) < N * 0.07))
    return picture("crg_tiles", c * (1 - 0.32 * edge)[..., None], 0.75)


def build(name):
    k = Kit()
    stone, roof = Skin(courses(), 4.6), Skin(tiles(), 3.4)
    trim, red, pane = mat("crg_dressed", 0xa59d88, 0.9), mat("crg_brick", 0x8a3430, 0.8), mat("crg_glass", 0x34424c, 0.12)
    curtain, sash, iron = mat("crg_curtain", 0xcfc8b4, 0.7), mat("crg_sash", 0x7d3127, 0.6), mat("crg_iron", 0x25272a, 0.6)
    pink, void, lead = mat("crg_column", 0xb9786a, 0.45), mat("crg_shade", 0x2b2620, 0.95), mat("crg_lead", 0x75736c, 0.8)
    step, wood = mat("crg_steps", 0xd6d2c8, 0.85), mat("crg_door", 0x6b3a20, 0.6)

    def edge(a, b):
        """A wall's own frame, outside on the left going a to b: s along it from its middle, y, d out of it."""
        a, b = V(a, float), V(b, float)
        t = (b - a) / np.linalg.norm(b - a)
        out = V((-t[1], t[0]))
        mid = (a + b) / 2
        return lambda s, y, d=0.0: (mid[0] + t[0] * s + out[0] * d, y, mid[1] + t[1] * s + out[1] * d)

    def faces(ring, closed=True):
        return [(edge(a, b), math.dist(a, b)) for a, b in zip(ring, ring[1:] + ring[:1] if closed else ring[1:])]

    def band(ring, y, high=0.25, out=0.12, closed=True):
        for F, long in faces(ring, closed):
            k.box(trim, (long + out, high, out * 2), (0, y, 0), F)

    def box(u0, u1, v0, v1):
        return [(u0, v1), (u1, v1), (u1, v0), (u0, v0)]                # the +z side first, then round by +x

    def block(ring, top, bottom=-0.8, bands=()):
        stone.walls(ring, bottom, top)
        k.poly(lead, *[(x, top - 0.02, z) for x, z in ring])
        band(ring, 1.25, 0.18, 0.10)
        for y in bands:
            band(ring, y)
        return ring

    def window(F, s, y, w, h, drawn=0.5):
        k.box(pane, (w, h, 0.06), (s, y, 0.0), F)
        if drawn:
            k.box(curtain, (w * 0.86, h * drawn, 0.03), (s, y + h * (0.96 - drawn), 0.03), F)
        for e in (-1, 1):
            k.box(trim, (0.24, h + 0.3, 0.24), (s + e * (w / 2 + 0.16), y - 0.05, 0.02), F)
            k.box(sash, (0.09, h, 0.10), (s + e * (w / 2 - 0.01), y, 0.04), F)
        k.box(sash, (w, 0.09, 0.10), (s, y + h * 0.52, 0.04), F)
        k.box(trim, (w + 0.75, 0.32, 0.26), (s, y + h, 0.03), F)
        k.box(trim, (w + 0.8, 0.2, 0.36), (s, y - 0.2, 0.05), F)

    def arc(s, y, r, n=12):
        return [(s + r * math.cos(math.pi * i / n), y + r * math.sin(math.pi * i / n)) for i in range(n + 1)]

    def hood(F, s, y, r0, r1, d, m=None, low=None):
        """A half ring of long stones standing proud by d."""
        a, b = arc(s, y, r0), arc(s, y, r1)
        for i in range(12):
            q = [a[i], b[i], b[i + 1], a[i + 1]]
            if m:
                k.poly(m, *[F(p, h, d) for p, h in q])
                k.poly(m, *[F(p, h, e) for (p, h), e in ((b[i], d), (b[i], 0), (b[i + 1], 0), (b[i + 1], d))])
                k.poly(m, *[F(p, h, e) for (p, h), e in ((a[i], 0), (a[i], d), (a[i + 1], d), (a[i + 1], 0))])
            else:
                stone.poly(*[F(p, h, d) for p, h in q])
                stone.poly(*[F(p, h, e) for (p, h), e in ((b[i], d), (b[i], 0), (b[i + 1], 0), (b[i + 1], d))])
                stone.poly(*[F(p, h, e) for (p, h), e in ((a[i], 0), (a[i], d), (a[i + 1], d), (a[i + 1], 0))])
        if low is not None:
            for e in (-1, 1):
                k.box(m or trim, (r1 - r0, y - low, d), (s + e * (r0 + r1) / 2, low, d / 2), F)

    def arched(F, s, y, w, h, d=0.02, door=False):
        """A round-headed window: h up to the top of its arch."""
        r = w / 2
        up = y + h - r
        k.poly(pane, *[F(p, q, d) for p, q in [(s - r, y), (s + r, y)] + arc(s, up, r)])
        k.box(sash if door else curtain, (w * 0.42 if door else w * 0.8, (up - y) * (1.0 if door else 0.8), 0.04), (s, y, d), F)
        for e in (-1, 1):
            k.box(sash, (0.08, up - y, 0.1), (s + e * (r - 0.03), y, d + 0.02), F)
        k.box(sash, (w, 0.09, 0.1), (s, up, d + 0.02), F)
        hood(F, s, up, r, r + 0.26, d + 0.12, trim, y)
        k.box(trim, (w + 0.7, 0.18, 0.32), (s, y - 0.18, 0.05), F)

    def rail(path, y, high=0.85, posts=()):
        """Wrought iron: two rails and scrolls between."""
        for a, b in zip(path, path[1:]):
            long = math.dist(a, b)
            F = edge(a, b)
            for h in (0.10, high):
                k.box(iron, (long, 0.05, 0.05), (0, y + h, 0), F)
            n = max(1, round(long / 0.32))
            for i in range(n + 1):
                k.box(iron, (0.03, high, 0.03), (-long / 2 + long * i / n, y, 0), F)
            for i in range(max(1, round(long / 0.95))):
                m = max(1, round(long / 0.95))
                s = -long / 2 + long * (i + 0.5) / m
                pts = [F(s + 0.25 * math.cos(TAU * j / 8), y + 0.48 + 0.25 * math.sin(TAU * j / 8), 0) for j in range(9)]
                k.pipe(iron, pts, 0.022, 3)

    def bowl(F, s, y, r):
        """A half-round balcony on a stone bowl."""
        n = 10
        rows = [[F(s + q * math.cos(math.pi * i / n), h, q * math.sin(math.pi * i / n)) for i in range(n + 1)] for q, h in ((0.12, y - 1.0), (r * 0.55, y - 0.82), (r * 0.9, y - 0.4), (r, y - 0.22), (r + 0.1, y - 0.2), (r + 0.1, y))]
        k.grid(trim, rows, angle=40)
        k.poly(trim, *[F(s + (r + 0.1) * math.cos(math.pi * i / n), y, (r + 0.1) * math.sin(math.pi * i / n)) for i in range(n + 1)])
        path = [F(s + r * math.cos(math.pi * i / 8), 0, r * math.sin(math.pi * i / 8)) for i in range(9)]
        rail([(p[0], p[2]) for p in path], y, 0.85)

    def vase(x, y, z, big=1.0):
        k.turned(trim, [(0.20 * big, y), (0.17 * big, y + 0.35), (0.30 * big, y + 1.0 * big), (0.33 * big, y + 1.2 * big), (0.22 * big, y + 1.38 * big), (0, y + 1.42 * big)], 8, at=(x, 0, z))

    def gable(F, half, foot, kneel, peak, thick=0.5, knobs=True, curl=0.0):
        """A wall up to a point above its roof, with a coping, a knob at each shoulder and a finial."""
        line = [(-half, kneel), (-half + curl, kneel + curl * 0.45), (0, peak), (half - curl, kneel + curl * 0.45), (half, kneel)] if curl else [(-half, kneel), (0, peak), (half, kneel)]
        for d, turn in ((0, 1), (-thick, -1)):
            pts = [F(half, foot, d)] + [F(s, y, d) for s, y in line[::-1]] + [F(-half, foot, d)]
            stone.poly(*pts[::turn])
        for (a, p), (b, q) in zip(line, line[1:]):
            n = V((-(q - p), b - a)) / math.hypot(q - p, b - a) * 0.24
            c = [(a, p), (b, q), (b + n[0], q + n[1]), (a + n[0], p + n[1])]
            for d in (0.14, -thick - 0.1):
                k.poly(trim, *[F(s, y, d) for s, y in c])
            k.poly(trim, *[F(s, y, d) for (s, y), d in ((c[3], 0.14), (c[2], 0.14), (c[2], -thick - 0.1), (c[3], -thick - 0.1))])
            k.poly(trim, *[F(s, y, d) for (s, y), d in ((c[0], 0.14), (c[1], 0.14), (c[1], 0), (c[0], 0))])
        k.box(trim, (0.55, 0.9, 0.55), (0, peak - 0.1, -thick / 2), F)
        k.box(trim, (0.8, 0.22, 0.75), (0, peak + 0.8, -thick / 2), F)
        if knobs:
            for e in (-1, 1):
                p = F(e * (half - 0.05), 0, -0.1)
                k.turned(trim, [(0.24, foot - 1.6), (0.36, foot - 1.2), (0.34, kneel + 0.2)], 8, at=(p[0], 0, p[2]))
                vase(p[0], kneel + 0.2, p[2])

    def chimney(u, v, w, l, base, top, pots=3, axis=0):
        for y0, y1, g in ((base, top - 6.0, 0.10), (top - 6.0, top - 1.3, 0.0)):
            stone.walls(box(u - w / 2 - g, u + w / 2 + g, v - l / 2 - g, v + l / 2 + g), y0, y1)
        k.box(trim, (w + 0.28, 0.16, l + 0.28), (u, top - 6.05, v))
        k.box(trim, (w + 0.16, 0.16, l + 0.16), (u, top - 2.2, v))
        for y, g, h in ((top - 1.3, 0.10, 0.5), (top - 0.8, 0.28, 0.2), (top - 0.6, 0.44, 0.22)):
            k.box(red, (w + g, h, l + g), (u, y, v))
        for i in range(pots):
            s = (i - (pots - 1) / 2) * 0.62
            k.turned(red, [(0.24, top - 0.4), (0.27, top - 0.1), (0.24, top + 0.35), (0.12, top + 0.42)], 8, at=(u + (0 if axis else s), 0, v + (s if axis else 0)))

    def crest(a, b, y):
        """The ridge tiles with their row of little rings."""
        k.pipe(red, [(a[0], y, a[1]), (b[0], y, b[1])], 0.13, 6)
        n = max(1, round(math.dist(a, b) / 0.45))
        for i in range(n + 1):
            k.ball(red, 0.12, (a[0] + (b[0] - a[0]) * i / n, y + 0.2, a[1] + (b[1] - a[1]) * i / n), segs=5, rings=3)

    def finial(x, y, z):
        k.turned(red, [(0.22, y - 0.1), (0.14, y + 0.3), (0.24, y + 0.55), (0.08, y + 0.8), (0.17, y + 1.05), (0, y + 1.25)], 8, at=(x, 0, z))

    def drum(u, v, r, y0, y1, n=20, a0=0.0, a1=TAU):
        """A round wall in the same courses."""
        ring = [(u + r * math.cos(a0 + (a1 - a0) * i / n), v + r * math.sin(a0 + (a1 - a0) * i / n)) for i in range(n + 1)]
        around = 0.0
        for a, b in zip(ring, ring[1:]):
            i, w = len(stone.pts), math.dist(a, b)
            stone.pts += [(a[0], y0, a[1]), (b[0], y0, b[1]), (b[0], y1, b[1]), (a[0], y1, a[1])]
            stone.at += [(around / stone.size, y0 / stone.size), ((around + w) / stone.size, y0 / stone.size), ((around + w) / stone.size, y1 / stone.size), (around / stone.size, y1 / stone.size)]
            stone.faces.append((i + 3, i + 2, i + 1, i))
            around += w

    def cone(u, v, r, y0, y1, n=20):
        """Red tiles up to a point, flared at the foot."""
        rows = [(r, y0), (r * 0.80, y0 + (y1 - y0) * 0.14), (0.07, y1)]
        for (r0, h0), (r1, h1) in zip(rows, rows[1:]):
            for i in range(n):
                a, b = TAU * i / n, TAU * (i + 1) / n
                roof.poly(*[(u + q * math.cos(t), h, v + q * math.sin(t)) for q, t, h in ((r0, b, h0), (r0, a, h0), (r1, a, h1), (r1, b, h1))])
        for f in (0.30, 0.52, 0.74):
            q = r * 0.80 * (1 - (f - 0.14) / 0.86)
            y = y0 + (y1 - y0) * f
            k.turned(red, [(q + 0.02, y - 0.06), (q + 0.07, y), (q - 0.02, y + 0.08)], n, at=(u, 0, v))
        finial(u, y1 - 0.3, v)

    def radial(u, v, r, a):
        """The frame of a flat piece of a round wall, at bearing a round from +x toward +z."""
        c, s = math.cos(a), math.sin(a)
        return lambda t, y, d=0.0: (u + c * (r + d) + s * t, y, v + s * (r + d) - c * t)

    DECK, FLOOR, EAVE = 5.75, 1.45, 10.6
    # ---- the west block, its gable end to the entrance front
    west = block(box(-14.4, -4.0, -1.8, 9.3), EAVE, bands=(9.0,))
    ridge, mid = 18.0, 3.75
    for z, e in ((9.75, 1), (-2.25, -1)):
        pts = [(-14.2, EAVE - 0.1, z), (-4.7, EAVE - 0.1, z), (-2.0, ridge, mid), (-14.2, ridge, mid)]
        roof.poly(*pts[::e])
    crest((-14.0, mid), (-3.0, mid), ridge)
    F = edge((-14.4, 9.3), (-4.0, 9.3))
    k.box(trim, (10.4, 0.3, 0.6), (0, EAVE - 0.35, 0.2), F)
    for i in range(17):
        k.box(trim, (0.26, 0.42, 0.42), (-5.0 + i * 0.62, EAVE - 0.75, 0.16), F)
    for s in (-2.95, 0.55):
        k.pipe(sash, [F(s, DECK, 0.14), F(s, EAVE - 0.7, 0.14)], 0.08, 6)
        k.box(sash, (0.34, 0.34, 0.3), (s, EAVE - 0.8, 0.16), F)
    W = edge((-14.4, -1.8), (-14.4, 9.3))                                   # along +z, so its outside is -x: s runs to the south
    gable(W, 5.55, EAVE + 0.01, 12.4, 20.0, 0.55, curl=0.6)
    stone.poly(W(5.55, EAVE - 1, 0.0), W(5.55, 12.4, 0), W(5.55, 12.4, -0.55), W(5.55, EAVE - 1, -0.55))
    hood(W, 0.15, 14.4, 1.75, 2.35, 0.22)                                     # the great arch high in the gable
    k.poly(void, *[W(p, q, 0.02) for p, q in arc(0.15, 14.4, 1.75)])
    arched(W, 0.15, 13.3, 2.5, 2.55, 0.05, True)
    for e in (-1, 1):
        k.box(sash, (0.12, 1.3, 0.1), (0.15 + e * 0.55, 13.3, 0.1), W)
    bowl(W, 0.15, 13.2, 1.7)
    arched(W, -3.2, 10.2, 1.1, 2.3, 0.02, True)                                 # its smaller balcony over the porch
    bowl(W, -3.2, 10.1, 1.45)
    for s in (0.55, 1.85, 3.15):
        arched(W, s, 10.75, 0.82, 1.65)
    oriel = [W(-0.55, 0, 0), W(-0.55, 0, 0.9), W(4.5, 0, 0.9), W(4.5, 0, 0)]
    ring = [(p[0], p[2]) for p in oriel]
    for a, b in zip(ring, ring[1:]):
        stone.poly((b[0], DECK, b[1]), (a[0], DECK, a[1]), (a[0], 9.7, a[1]), (b[0], 9.7, b[1]))
    O = lambda s, y, d=0.0: W(s + 1.97, y, d + 0.9)                              # noqa: E731
    k.box(trim, (5.4, 0.35, 1.3), (0, 9.7, -0.35), O)
    for i in range(11):
        k.box(trim, (0.34, 0.24, 0.3), (-2.5 + i * 0.5, 10.05, 0.1), O)
    for s, w in ((-1.82, 0.9), (0, 1.5), (1.82, 0.9)):
        window(O, s, 6.3, w, 2.7, 0.7)
    # the entrance: a porch with a deep arch, steps up to it, a low gable carved over
    P = lambda s, y, d=0.0: W(s - 3.1, y, d + 1.3)                                # noqa: E731
    half, r, spring = 2.55, 1.65, 3.95
    for e in (-1, 1):
        pts = [P(e * half, -0.6), P(e * r, -0.6), P(e * r, spring), P(e * half, spring)]
        stone.poly(*pts[::-e])
        side = [P(e * half, -0.6, 0), P(e * half, -0.6, -1.3), P(e * half, 8.2, -1.3), P(e * half, 8.2, 0)]
        stone.poly(*side[::e])
        q = P(e * (half - 0.08), 0, 0.02)
        k.turned(trim, [(0.30, 0.8), (0.24, 1.4), (0.24, 8.4), (0.36, 8.7), (0.22, 9.0), (0, 9.4)], 8, at=(q[0], 0, q[2]))
        for i in range(9):
            k.turned(trim, [(0.24, 1.7 + i * 0.75), (0.31, 1.9 + i * 0.75), (0.24, 2.1 + i * 0.75)], 8, at=(q[0], 0, q[2]))
    top = arc(0, spring, r)
    for (a, p), (b, q) in zip(top, top[1:]):
        stone.poly(P(b, q), P(a, p), P(a, 8.2), P(b, 8.2))
        k.poly(trim, P(a, p, 0), P(b, q, 0), P(b, q, -1.28), P(a, p, -1.28))
    for e in (-1, 1):
        stone.poly(P(e * r, spring), P(e * half, spring), P(e * half, 8.2), P(e * r, 8.2))
        k.poly(trim, P(e * r, FLOOR, 0), P(e * r, spring, 0), P(e * r, spring, -1.28), P(e * r, FLOOR, -1.28))
    hood(P, 0, spring, r, r + 0.75, 0.14)
    stone.poly(P(half, 8.2), P(0, 9.3), P(-half, 8.2))
    k.poly(lead, P(half, 8.2, 0), P(0, 9.3, 0), P(0, 9.3, -1.3), P(half, 8.2, -1.3))
    k.poly(lead, P(-half, 8.2, 0), P(0, 9.3, 0), P(0, 9.3, -1.3), P(-half, 8.2, -1.3))
    k.box(trim, (half * 2, 0.22, 0.24), (0, 6.75, 0.03), P)
    k.box(trim, (2.0, 0.8, 0.12), (0, 7.4, 0.03), P)
    k.poly(void, *[P(s, y, -1.24) for s, y in [(-r, FLOOR), (r, FLOOR)] + top])
    k.poly(wood, *[P(s, y, -1.18) for s, y in [(-1.05, FLOOR), (1.05, FLOOR)] + arc(0, 3.6, 1.05)])
    for s in (-0.52, 0.0, 0.52):
        k.box(void, (0.06, 2.2, 0.03), (s, FLOOR, -1.16), P)
    k.ball(mat("crg_lamp", 0xffdca0, 0.4), 0.2, P(0, 5.0, -0.6))
    for i in range(8):
        k.box(step, (3.1, FLOOR - i * 0.18, 0.36), (0, 0, -0.1 + i * 0.36), P)
    for e in (-1, 1):
        for d, h in ((0.5, 1.9), (1.4, 1.5), (2.3, 1.1)):
            stone.walls([(p[0], p[2]) for p in (P(e * 1.8 - 0.25, 0, d - 0.45), P(e * 1.8 + 0.25, 0, d - 0.45), P(e * 1.8 + 0.25, 0, d + 0.45), P(e * 1.8 - 0.25, 0, d + 0.45))], -0.5, h - 0.2)
            k.box(trim, (0.62, 0.22, 0.98), (e * 1.8, h - 0.2, d), P)
        k.box(trim, (0.6, 1.5, 0.6), (e * 1.8, 0, 3.0), P)
    # ---- the north west corner, with its round bay
    block(box(-13.4, -5.0, -7.9, -1.8), EAVE, bands=(9.0,))
    roof.poly((-13.3, EAVE, -8.3), (-13.3, EAVE, -1.0), (-8.0, 16.4, -1.0), (-8.0, 16.4, -3.0))
    roof.poly((-4.0, EAVE, -8.3), (-13.3, EAVE, -8.3), (-8.0, 16.4, -3.0), (-4.0, 16.4, -3.0))
    drum(-13.4, -4.7, 2.35, -0.8, 10.0, 16, TAU / 4, TAU * 3 / 4)
    for y, h, g in ((1.25, 0.2, 0.1), (5.35, 0.5, 0.18), (9.6, 0.55, 0.28)):
        k.turned(trim, [(2.35, y), (2.35 + g, y + h * 0.4), (2.35 + g, y + h), (0.1, y + h)], 24, at=(-13.4, 0, -4.7))
    for a in (TAU / 2, TAU / 2 - 0.95, TAU / 2 + 0.95):
        G = radial(-13.4, -4.7, 2.35 * math.cos(0.2), a)
        for y, h in ((2.0, 2.7), (6.3, 2.7)):
            window(G, 0, y, 1.45 if a == TAU / 2 else 1.0, h, 0.75)
    rail([(-13.4 + 2.45 * math.cos(TAU / 4 + TAU / 2 * i / 12), -4.7 + 2.45 * math.sin(TAU / 4 + TAU / 2 * i / 12)) for i in range(13)], 10.15)
    N = edge((-13.4, -7.0), (-13.4, -2.4))
    gable(N, 2.1, EAVE + 0.01, 12.4, 15.6, 0.45)
    for s in (-0.7, 0.7):
        arched(N, s, 10.4, 0.85, 1.7)
    arched(N, 0, 13.0, 0.35, 0.9)
    for e in (-1, 1):
        roof.poly((-13.2, 12.2, -4.7 + e * 2.1), (-9.6, 12.2, -4.7 + e * 2.1), (-8.2, 15.3, -4.7), (-13.2, 15.3, -4.7))
    for y in (2.2, 6.4):
        for x in (-11.0, -8.2):
            window(edge((-5.0, -7.9), (-13.4, -7.9)), -(x + 9.2), y, 1.2, 2.3)
    # ---- the middle, under the great hipped roof
    body = [(-6.0, 9.3), (5.6, 9.3), (10.1, 9.3), (10.1, -4.3), (5.2, -4.3), (5.0, -8.2), (2.7, -10.4), (-6.0, -10.4)]
    block(body, 11.4, bands=(9.0,))
    low, high = [(-9.0, 9.0), (10.4, 9.0), (10.4, -8.4), (-9.0, -8.4)], [(-1.4, 0.7), (1.2, 0.7), (1.2, -0.7), (-1.4, -0.7)]
    for i in range(4):
        j = (i + 1) % 4
        roof.poly((low[i][0], 11.1, low[i][1]), (low[j][0], 11.1, low[j][1]), (high[j][0], 21.6, high[j][1]), (high[i][0], 21.6, high[i][1]))
    k.box(red, (2.8, 0.2, 1.6), (-0.1, 21.5, 0))
    for x in (-1.4, 1.2):
        finial(x, 21.7, 0)
    # the south gable, with two deep arches side by side
    S = edge((-4.5, 9.3), (4.9, 9.3))
    gable(S, 4.7, 11.41, 12.4, 20.2, 0.6, curl=0.8)
    for e in (-1, 1):
        roof.poly(*[(0.2 + e * 5.0, 11.0, 9.0), (0.2, 18.9, 9.0), (0.2, 18.9, 2.5), (0.2 + e * 5.0, 11.0, 2.5)][::e])
    for s in (-2.15, 2.15):
        hood(S, s, 11.15, 1.45, 2.0, 0.24)
        k.poly(void, *[S(p, q, 0.02) for p, q in [(s - 1.45, 9.9), (s + 1.45, 9.9)] + arc(s, 11.15, 1.45)])
        for i in range(9):                                                 # the long stones round the back of the arch
            a = math.pi * (i + 0.5) / 9
            k.box(trim, (0.30, 0.30, 0.05), (s + 1.24 * math.cos(a), 11.0 + 1.24 * math.sin(a), 0.04), S)
        arched(S, s, 9.95, 1.9, 1.95, 0.06, True)
    window(S, 0, 13.7, 0.85, 1.75, 0.0)
    bowl(S, 0, 13.6, 1.25)
    canted = [(-4.1, 9.3), (-3.1, 11.0), (-0.9, 11.0), (0.1, 9.3)]                # the canted bay under the left one
    for F, long in faces(canted, False):
        stone.poly(F(-long / 2, -0.8), F(long / 2, -0.8), F(long / 2, 9.6), F(-long / 2, 9.6))
        k.box(trim, (long + 0.2, 0.35, 0.5), (0, 9.5, 0), F)
        window(F, 0, FLOOR + 0.1, long * 0.72, 3.2, 0.8)
        window(F, 0, 6.2, long * (0.76 if long > 2.1 else 0.45), 2.7, 0.6)
    k.poly(trim, *[(x, 9.85, z) for x, z in canted])
    rail(canted, 9.85, 0.8)
    k.box(trim, (4.6, 0.3, 1.5), (2.4, 9.55, 0.6), S)
    rail([(0.2, 10.7), (4.8, 10.7)], 9.85, 0.8)
    for s in (0.7, 2.4, 4.1):
        k.box(trim, (0.35, 1.0, 1.0), (s, 8.6, 0.4), S, taper=0.9)
    arched(S, 2.3, 6.4, 1.0, 1.9)
    window(S, 2.3, 2.0, 1.5, 2.8)
    # the slim round turret beside it
    drum(-6.7, 9.5, 1.45, -0.8, 12.9, 18)
    for y, h, g in ((9.05, 0.35, 0.16), (12.6, 0.35, 0.2)):
        k.turned(trim, [(1.45, y), (1.45 + g, y + h * 0.5), (1.45 + g, y + h), (1.2, y + h)], 24, at=(-6.7, 0, 9.5))
    cone(-6.7, 9.5, 1.75, 12.95, 17.3, 20)
    for a in (TAU / 4, TAU / 4 - 1.05, TAU / 4 + 1.05):
        G = radial(-6.7, 9.5, 1.40, a)
        window(G, 0, 6.3, 0.62, 2.2, 0.5)
        window(G, 0, 10.3, 0.62, 1.8, 0.5)
    arched(radial(-6.7, 9.5, 1.42, TAU / 4 + 0.35), 0, 2.2, 0.9, 2.2)
    # ---- the many-sided bay with the tallest chimney up its front
    bay = [(4.6, 9.0), (5.9, 11.3), (8.8, 11.2), (10.1, 9.0)]
    for i, (F, long) in enumerate(faces(bay, False)):
        stone.poly(F(-long / 2, -0.8), F(long / 2, -0.8), F(long / 2, 11.6), F(-long / 2, 11.6))
        k.box(trim, (long + 0.15, 0.28, 0.3), (0, 11.4, 0), F)
        k.box(trim, (long + 0.1, 0.25, 0.22), (0, 9.2, 0), F)
        if i != 1:
            window(F, 0, 6.2, 1.25, 2.8, 0.6)
            window(F, 0, 2.0, 1.1, 2.7, 0.6)
            gable(F, 1.05, 11.0, 11.8, 13.6, 0.4, False)
            k.poly(pane, F(-0.55, 10.0, 0.03), F(0.55, 10.0, 0.03), F(0.55, 11.6, 0.03), F(0, 12.6, 0.03), F(-0.55, 11.6, 0.03))
            for e in (-1, 1):
                k.box(trim, (0.2, 1.7, 0.2), (e * 0.65, 9.95, 0.04), F)
            k.box(sash, (1.1, 0.08, 0.1), (0, 11.0, 0.04), F)
            for e in (-1, 1):
                q = [F(e * 1.05, 11.6, -0.1), F(0, 13.4, -0.1), F(0, 13.4, -3.0), F(e * 1.05, 11.6, -3.0)]
                roof.poly(*q[::e])
    peak = (7.4, 16.2, 6.0)
    for a, b in zip(bay, bay[1:]):
        roof.poly((a[0], 11.6, a[1]), (b[0], 11.6, b[1]), peak)
    roof.poly((10.3, 11.6, 9.0), (10.3, 11.6, 0), (7.4, 16.2, 0), peak)
    finial(7.4, 16.1, 6.0)
    chimney(7.35, 11.35, 2.1, 1.2, -0.8, 19.9, 4)
    for s, d in ((-1.5, 0), (1.5, 0)):
        k.pipe(trim, [(7.35 + s, 1.5, 11.42), (7.35 + s, 11.2, 11.42)], 0.09, 6)
        k.box(trim, (0.36, 0.4, 0.3), (7.35 + s, 11.0, 11.42))
    chimney(-10.7, 9.55, 2.0, 1.1, -0.8, 19.6, 3)
    chimney(-1.9, 2.6, 1.3, 1.1, 17.0, 23.8, 2)
    chimney(3.0, -1.6, 1.2, 1.1, 17.0, 23.2, 2)
    # ---- the east wing, lower, its gable end with a chimney up it
    block(box(10.1, 17.4, -2.3, 9.4), 8.9, bands=())
    band(box(10.1, 17.4, -2.3, 9.4), 8.6, 0.32, 0.2)
    for z, e in ((9.8, 1), (-2.7, -1)):
        pts = [(8.0, 8.8, z), (17.2, 8.8, z), (17.2, 14.9, 3.55), (8.0, 14.9, 3.55)]
        roof.poly(*pts[::e])
    crest((9.0, 3.55), (16.8, 3.55), 14.9)
    E = edge((17.4, 9.4), (17.4, -2.3))
    gable(E, 5.85, 8.92, 9.2, 15.6, 0.5, False)
    chimney(17.5, 3.55, 1.3, 2.5, -0.8, 18.6, 3, 1)
    for s in (-3.6, 3.6):
        for y in (2.0, 5.9):
            window(E, s, y, 1.1, 2.1)
    for z, e in ((9.4, 1), (-2.3, -1)):                                      # a stone dormer to each side
        D = edge((12.8, z), (15.2, z)) if e > 0 else edge((15.2, z), (12.8, z))
        gable(D, 0.98, 8.8, 11.6, 13.2, 0.4, False)
        window(D, 0, 9.4, 0.95, 1.9)
        for t in (-1, 1):
            w = [D(t * 0.98, 8.8, 0), D(t * 0.98, 8.8, -2.2), D(t * 0.98, 11.6, -2.2), D(t * 0.98, 11.6, 0)]
            stone.poly(*w[::t])
            q = [D(t * 1.2, 11.35, -0.1), D(0, 13.0, -0.1), D(0, 13.0, -3.8), D(t * 1.2, 11.35, -3.8)]
            roof.poly(*q[::t])
        window(D, 0, 5.9, 1.1, 2.1)
        window(D, 0, 2.0, 1.1, 2.2)
        if e < 0:
            window(D, 2.6, 5.9, 0.8, 2.1)
    # ---- the north side: the lookout on its round tower, chimney beside it
    T = (-3.1, -7.6)
    drum(*T, 3.0, 10.0, 16.0, 24)
    k.turned(trim, [(3.0, 14.4), (3.2, 14.9), (3.9, 15.8), (4.15, 15.9), (4.15, 16.2), (2.0, 16.2)], 28, at=(T[0], 0, T[1]))
    rail([(T[0] + 4.0 * math.cos(TAU * i / 28), T[1] + 4.0 * math.sin(TAU * i / 28)) for i in range(29)], 16.2, 0.95)
    drum(*T, 2.55, 16.0, 19.6, 24)
    cone(*T, 2.75, 19.5, 27.4, 24)
    for i in range(8):
        G = radial(*T, 2.50, TAU * (i + 0.5) / 8)
        k.poly(void, *[G(p, q, 0.06) for p, q in [(-0.48, 16.3), (0.48, 16.3)] + arc(0, 18.0, 0.48)])
        hood(G, 0, 18.0, 0.48, 0.72, 0.16, trim, 16.3)
        if i % 2 == 0:
            gable(G, 0.95, 18.2, 19.4, 21.0, 0.35, True)
            for e in (-1, 1):
                q = [G(e * 0.95, 19.3, -0.1), G(0, 20.8, -0.1), G(0, 20.8, -1.4), G(e * 0.95, 19.3, -1.4)]
                roof.poly(*q[::e])
    chimney(-6.6, -9.3, 1.3, 1.9, -0.8, 21.4, 3, 1)
    B = edge((2.7, -10.4), (-6.0, -10.4))
    for s in (-2.6, 1.0):
        for y in (6.2,):
            window(B, s, y, 1.2, 2.5)
    for a, b in (((5.0, -8.2), (2.7, -10.4)), ((5.2, -4.3), (5.0, -8.2))):
        F = edge(a, b)
        for y in (2.0, 6.0):
            window(F, 0, y, 1.3, 2.6)
        gable(F, 1.15, 10.6, 11.9, 13.8, 0.4)
        arched(F, 0, 10.3, 0.95, 1.9)
        for e in (-1, 1):
            q = [F(e * 1.15, 11.8, -0.1), F(0, 13.6, -0.1), F(0, 13.6, -4.0), F(e * 1.15, 11.8, -4.0)]
            roof.poly(*q[::e])
    F = edge((10.1, -4.3), (5.2, -4.3))
    for y in (2.0, 5.9):
        window(F, 0, y, 1.2, 2.2)
    # the carriage porch: a gabled arch to each side
    for x, a, b in ((-6.3, (-6.3, -16.0), (-6.3, -11.4)), (0.6, (0.6, -11.4), (0.6, -16.0))):
        F = edge(a, b)
        rr, sp = 1.55, 2.3
        for e in (-1, 1):
            pts = [F(e * rr, -0.6), F(e * 2.3, -0.6), F(e * 2.3, 4.6), F(e * rr, 4.6)]
            stone.poly(*pts[::e])
        top = arc(0, sp, rr)
        for (s, p), (t, q) in zip(top, top[1:]):
            stone.poly(F(t, q), F(s, p), F(s, 4.6), F(t, 4.6))
            k.poly(trim, F(s, p, 0), F(t, q, 0), F(t, q, -0.8), F(s, p, -0.8))
            stone.poly(F(s, p, -0.8), F(t, q, -0.8), F(t, 4.6, -0.8), F(s, 4.6, -0.8))
        for e in (-1, 1):
            k.poly(trim, F(e * rr, -0.6, 0), F(e * rr, sp, 0), F(e * rr, sp, -0.8), F(e * rr, -0.6, -0.8))
        hood(F, 0, sp, rr, rr + 0.5, 0.12)
        gable(F, 2.3, 4.61, 4.7, 6.6, 0.5, False)
    for z in (-16.0, -11.4):
        F = edge((0.6, z), (-6.3, z))
        stone.poly(F(-3.45, -0.6), F(3.45, -0.6), F(3.45, 1.4), F(-3.45, 1.4))
        stone.poly(F(-3.45, 3.9), F(3.45, 3.9), F(3.45, 4.7), F(-3.45, 4.7))
        for s in (-3.0, -1.0, 1.0, 3.0):
            k.box(trim, (0.45, 2.6, 0.45), (s, 1.35, 0), F)
    slate = mat("crg_leads", 0x667077, 0.7)
    for e in (-1, 1):
        q = [(-6.2, 4.6, -13.7 + e * 2.6), (0.5, 4.6, -13.7 + e * 2.6), (0.5, 6.3, -13.7), (-6.2, 6.3, -13.7)]
        k.poly(slate, *q[::e])
    block(box(-4.4, -1.2, -11.6, -10.2), 4.6)
    # ---- the verandah round the south west
    def verandah(line, deck, floor, posts, parapet=True, base_top=1.35):
        """line: its outer edge, outside on the left; posts: ( x, z, stout )."""
        for F, long in faces(line, False):
            stone.poly(F(-long / 2, -0.8), F(long / 2, -0.8), F(long / 2, base_top - 0.1), F(-long / 2, base_top - 0.1))
            k.box(step, (long + 0.25, 0.22, 0.5), (0, base_top - 0.12, -0.1), F)
            k.box(trim, (long, 0.55, 0.5), (0, deck - 0.75, -0.25), F)
            k.box(trim, (long + 0.7, 0.2, 1.0), (0, deck - 0.2, -0.1), F)
        for x, z, stout in posts:
            if stout:
                k.box(trim, (0.85, deck - 0.22 - base_top, 0.85), (x, base_top, z))
            else:
                k.box(trim, (0.62, 1.1, 0.62), (x, base_top, z))
                k.turned(pink, [(0.33, base_top + 1.1), (0.28, base_top + 1.25), (0.25, deck - 1.25)], 10, at=(x, 0, z))
                k.turned(trim, [(0.26, deck - 1.25), (0.34, deck - 1.12), (0.52, deck - 0.86), (0.52, deck - 0.74)], 10, at=(x, 0, z))
            k.box(trim, (0.55, 0.95, 0.55), (x, deck, z))
            k.turned(trim, [(0.30, deck + 0.95), (0.24, deck + 1.12), (0, deck + 1.2)], 8, at=(x, 0, z))

    def lattice(a, b, y=1.35):
        """Its low wall of blocks with gaps between, like a chequerboard."""
        F, long = edge(a, b), math.dist(a, b)
        k.box(trim, (long, 0.18, 0.42), (0, y + 0.82, 0), F)
        n = max(2, round(long / 0.46))
        w = long / n
        for i in range(n):
            for j in range(2):
                if (i + j) % 2 == 0:
                    k.box(trim, (w, 0.42, 0.34), (-long / 2 + w * (i + 0.5), y + j * 0.41, 0), F)

    line = [(-18.2, 3.0), (-18.2, 15.0), (-5.5, 15.0), (-3.9, 16.6), (-0.1, 16.6), (1.5, 15.0), (7.6, 15.0), (7.6, 11.4)]
    deck = [(-14.4, 2.2)] + [(-18.2, 2.2)] + line[1:] + [(7.6, 9.3), (-14.4, 9.3)]
    south = [(-17.8, 14.6, 1), (-14.7, 14.6, 0), (-11.6, 14.6, 0), (-8.5, 14.6, 0), (-5.6, 14.6, 1), (-3.8, 16.2, 1), (-0.2, 16.2, 1), (1.6, 14.6, 1), (4.5, 14.6, 0), (7.2, 14.6, 1)]
    side = [(-17.8, 11.0, 0), (-17.8, 7.4, 0), (-17.8, 3.4, 0)]
    verandah(line, DECK, FLOOR, south + side)
    for y, m in ((DECK - 0.02, lead), (DECK - 0.70, trim), (FLOOR - 0.05, trim)):
        for part in ([(-18.2, 3.0), (-18.2, 15.0), (-14.4, 15.0), (-14.4, 3.0)], [(-14.4, 9.3), (-14.4, 15.0), (7.6, 15.0), (7.6, 9.3)], [(-5.5, 15.0), (-3.9, 16.6), (-0.1, 16.6), (1.5, 15.0)]):
            k.poly(m, *[(x, y, z) for x, z in part])
    chain = [(p[0], p[1]) for p in side[::-1]] + [(p[0], p[1]) for p in south]
    for a, b in zip(chain, chain[1:]):
        rail([a, b], DECK, 0.85)
        if (a, b) != ((-3.8, 16.2), (-0.2, 16.2)):
            lattice(a, b)
    rail([(7.2, 14.6), (7.2, 11.6)], DECK, 0.85)
    lattice((7.2, 14.6), (7.2, 11.6))
    V0 = edge((-3.9, 16.6), (-0.1, 16.6))
    for i in range(8):
        k.box(step, (3.2, FLOOR - i * 0.18, 0.36), (0, 0, 0.1 + i * 0.36), V0)
    for e in (-1, 1):
        for d, h in ((0.4, 2.0), (1.3, 1.5), (2.2, 1.0)):
            k.box(trim, (0.45, h, 0.95), (e * 1.85, 0, d), V0)
        k.box(trim, (0.6, 1.3, 0.6), (e * 1.85, 0, 2.9), V0)
        k.box(trim, (0.5, 0.35, 0.4), (e * 1.2, DECK - 1.1, -0.4), V0)          # brackets under its beam
    # what is seen through it
    F = edge((-14.4, 9.3), (-4.0, 9.3))
    window(F, -3.3, 2.0, 1.3, 2.6)
    for s in (1.0, 3.4):
        window(W, s, 2.0, 1.15, 2.7, 0.8)
    # ---- and the small one on the east wing
    line = [(10.0, 13.0), (18.2, 13.0), (18.2, 9.4)]
    verandah(line, 5.15, FLOOR, [(14.4, 12.6, 0), (17.8, 12.6, 1)], base_top=1.2)
    for y, m in ((5.13, lead), (4.45, trim), (1.15, trim)):
        k.poly(m, *[(x, y, z) for x, z in ((10.0, 9.4), (10.0, 13.0), (18.2, 13.0), (18.2, 9.4))])
    rail([(10.2, 12.6), (17.8, 12.6), (17.8, 9.6)], 5.15, 0.85)
    lattice((12.9, 12.6), (17.8, 12.6), 1.2)
    lattice((17.8, 12.6), (17.8, 9.6), 1.2)
    F = edge((10.2, 13.0), (12.6, 13.0))
    for i in range(7):
        k.box(step, (2.0, 1.2 - i * 0.17, 0.34), (0, 0, 0.1 + i * 0.34), F)
    for e in (-1, 1):
        k.box(trim, (0.35, 1.1, 1.6), (e * 1.15, 0, 0.9), F, taper=0.9)
    return together(name, [stone.solid("stone"), roof.solid("roof"), k.node("dressings", ground=False)], 5.0, 0.42)


if __name__ == "__main__":
    out, name = sys.argv[1], sys.argv[2]
    reset()
    node = build(name)
    if len(sys.argv) > 3:
        look("/tmp/sf/prev/crg", (0, 10, 0), 36, [(0, 2), (270, 2), (90, 4), (315, 5)], 800)
    export(os.path.join(out, name + ".glb"), [node])
