"""Bolintin-Deal, Romania, for City Drive: its church with the parish house beside the walk, its town hall, and the house with
battlements by the roundabout.
  python europe_bolintin.py OUT id [preview]    ( x along the front's heading in icon-places.js, z to its right )
Outlines are the open map's, heights measured from photos looked at only; plaster, tin and cladding are painted ( painted.py ).
No shop's name or mark is on any of it."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401
import numpy as np  # noqa: E402
from hatley import Skin  # noqa: E402
from lib import export, mat, reset  # noqa: E402
from mason import TAU, Kit  # noqa: E402
from painted import look, noise, picture, rgb, together  # noqa: E402

V = np.array


# ---- what's painted

def plaster(name, colour, seed):
    N = 512
    rnd = np.random.default_rng(seed)
    c = np.ones((N, N, 3)) * rgb(colour)
    c = c * (1 + 0.025 * noise((N, N), 90, 70, rnd) + 0.02 * noise((N, N), 60, 9, rnd) + 0.02 * noise((N, N), 2, 2, rnd))[..., None]
    return picture(name, c, 0.92)


def seams(name, colour, seed, sheets=8):
    """Standing-seam tin: upright ribs, a cross joint here and there."""
    N = 512
    rnd = np.random.default_rng(seed)
    x, y = np.meshgrid(np.arange(N), np.arange(N))
    w = N // sheets
    col = x // w
    c = np.ones((N, N, 3)) * rgb(colour) * (1 + 0.07 * rnd.uniform(-1, 1, sheets)[col] + 0.05 * noise((N, N), 80, 30, rnd))[..., None]
    at = x % w
    c *= np.where(at < 3, 1.35, np.where(at < 8, 0.62, 1.0))[..., None]
    joint = (y - (rnd.uniform(0, N, sheets)[col]).astype(int)) % N
    c *= np.where(joint < 3, 0.75, 1.0)[..., None]
    return picture(name, c, 0.62)


def pantiles(name, colour, seed):
    N = 512
    rnd = np.random.default_rng(seed)
    x, y = np.meshgrid(np.arange(N), np.arange(N))
    row, col = y * 12 // N, x * 16 // N
    c = np.ones((N, N, 3)) * rgb(colour) * (1 + 0.10 * rnd.uniform(-1, 1, (12, 16))[row, col] + 0.05 * noise((N, N), 40, 60, rnd))[..., None]
    c *= (0.84 + 0.22 * np.sin(np.pi * ((x * 16 / N) % 1)))[..., None]
    c *= np.where((y * 12) % N > N * 0.86, 0.66, 1.0)[..., None]
    return picture(name, c, 0.75)


def cladding():
    """Split blocks in cream and buff, in low uneven rows."""
    N = 768
    rnd = np.random.default_rng(2)
    c = np.ones((N, N, 3)) * rgb(0xc8ba9e)
    y = 0
    grain = 0.09 * noise((N, N), 6, 7, rnd) + 0.07 * noise((N, N), 2, 2, rnd)
    while y < N:
        h = int(rnd.choice([30, 38, 48]))
        h = N - y if N - y - h < 26 else h
        x = first = int(rnd.uniform(0, 60))
        while x < N + first - 12:
            w = int(h * rnd.uniform(1.2, 4.0))
            w = N + first - x if N + first - x - w < 30 else w
            col = rgb([0xe9dcbb, 0xe0cfa8, 0xf0e6cd, 0xd9c29b, 0xe6d7b6][rnd.integers(5)]) * (1 + rnd.uniform(-0.07, 0.07))
            v, u = np.mgrid[0:h, 0:w]
            near = np.minimum(np.minimum(v, h - 1 - v), np.minimum(u, w - 1 - u))
            at = np.ix_(np.arange(y, y + h), np.arange(x, x + w) % N)
            c[at] = col * ((1 + 0.08 * np.cos(np.pi * v / h) + grain[at]) * (1 - 0.36 * np.clip(1 - near / 3.0, 0, 1)))[..., None]
            x += w
        y += h
    return picture("bol_cladding", c, 0.95)


def bricks(name, colour):
    N = 512
    rnd = np.random.default_rng(3)
    x, y = np.meshgrid(np.arange(N), np.arange(N))
    row = y * 24 // N
    at = (x + (row % 2) * N / 16) % N
    col = (at * 8 // N).astype(int)
    c = np.ones((N, N, 3)) * rgb(colour) * (1 + 0.16 * rnd.uniform(-1, 1, (24, 8))[row, col] + 0.05 * noise((N, N), 3, 3, rnd))[..., None]
    joint = ((y * 24) % N < N * 0.13) | ((at * 8) % N < N * 0.05)
    c[joint] = rgb(0xb3a690)
    return picture(name, c, 0.92)


def icon():
    """A saint in gold tesserae: halo, dark robe, a book, in a ring of blue."""
    N = 256
    rnd = np.random.default_rng(12)
    y, x = np.mgrid[0:N, 0:N]
    x, y = (x // 5 * 5 - N / 2) / (N / 2), (y // 5 * 5 - N / 2) / (N / 2)
    c = np.ones((N, N, 3)) * rgb(0xd2a23c)
    def put(where, colour):
        c[where] = rgb(colour)
    put(np.hypot(x, y) > 0.86, 0x2c4c86)
    put(np.hypot(x, y + 0.22) < 0.44, 0xf0cf6a)
    put((y > 0.12) & (np.abs(x) < 0.30 + 0.45 * (y - 0.10)) & (np.hypot(x, y) < 0.86), 0x7a2230)
    put((y > 0.14) & (np.abs(x) < 0.13 + 0.10 * y) & (np.hypot(x, y) < 0.86), 0x2f4f7c)
    put((np.abs(x - 0.02) < 0.15) & (np.abs(y - 0.50) < 0.13), 0xe9dcae)
    put(np.hypot(x / 0.23, (y + 0.22) / 0.30) < 1, 0x5a3820)
    put(np.hypot(x / 0.16, (y + 0.22) / 0.21) < 1, 0xd9a878)
    put((np.hypot(x / 0.17, (y + 0.02) / 0.15) < 1) & (y > -0.10), 0x6a4a30)
    for e in (-0.06, 0.06):
        put(np.hypot((x - e) / 0.03, (y + 0.25) / 0.025) < 1, 0x2a1a10)
    c *= (1 + 0.16 * rnd.uniform(-1, 1, (52, 52))[(np.mgrid[0:N, 0:N][0] // 5), (np.mgrid[0:N, 0:N][1] // 5)])[..., None]
    return picture("bol_mosaic", c, 0.5)


def lettering(words, w, h, ground, ink):
    from PIL import Image, ImageDraw, ImageFont
    im = Image.new("RGB", (w, h), ground)
    size = h
    while True:
        f = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", size)
        box = f.getbbox(words)
        if box[2] - box[0] < w * 0.92 and box[3] - box[1] < h * 0.66:
            break
        size -= 2
    ImageDraw.Draw(im).text(((w - box[2] - box[0]) / 2, (h - box[3] - box[1]) / 2), words, fill=ink, font=f)
    return picture("bol_board", np.asarray(im, float) / 255, 0.6)


# ---- what's built with

def edge(a, b):
    """A wall's own frame, outside on the left going a to b: s along it from its middle, y, d out of it."""
    a, b = V(a, float), V(b, float)
    t = (b - a) / np.linalg.norm(b - a)
    out = V((-t[1], t[0]))
    mid = (a + b) / 2
    return lambda s, y, d=0.0: (mid[0] + t[0] * s + out[0] * d, y, mid[1] + t[1] * s + out[1] * d)


def rect(u0, u1, v0, v1):
    return [(u0, v1), (u1, v1), (u1, v0), (u0, v0)]


def sides(ring, closed=True):
    return [(edge(a, b), math.dist(a, b)) for a, b in zip(ring, ring[1:] + ring[:1] if closed else ring[1:])]


def arc(s, y, r, n=10):
    return [(s + r * math.cos(math.pi * i / n), y + r * math.sin(math.pi * i / n)) for i in range(n + 1)]


class Works(Kit):
    def band(self, m, ring, y, high, out, closed=True):
        for i, (F, long) in enumerate(sides(ring, closed)):                                                 # (a hair apart, so no two lie in one plane)
            self.box(m, (long + out, high, out * 2), (0, y + 0.006 * (i % 3), 0), F)

    def hood(self, m, F, s, y, r0, r1, d, n=10):
        a, b = arc(s, y, r0, n), arc(s, y, r1, n)
        for i in range(n):
            self.poly(m, *[F(p, h, d) for p, h in (a[i], b[i], b[i + 1], a[i + 1])])
            self.poly(m, *[F(p, h, e) for (p, h), e in ((b[i], d), (b[i], 0), (b[i + 1], 0), (b[i + 1], d))])
            self.poly(m, *[F(p, h, e) for (p, h), e in ((a[i], 0), (a[i], d), (a[i + 1], d), (a[i + 1], 0))])

    def cross(self, m, at, high, turn=0.0, t=0.09):
        """An Orthodox cross with a knob at each end, its face along +x."""
        x, y, z = at
        self.box(m, (t, high, t), (x, y, z))
        for h, w in ((0.66, 0.62), (0.84, 0.30)):
            self.box(m, (t, t, high * w), (x, y + high * h, z))
            for e in (-1, 1):
                self.ball(m, t * 1.05, (x, y + high * h + t / 2, z + e * high * w / 2), segs=6, rings=4)
        self.ball(m, t * 1.05, (x, y + high, z), segs=6, rings=4)

    def window(self, F, s, y, w, h, frame, pane, lights=2, wide=0.12, sill=None, transom=0.0):
        self.box(pane, (w, h, 0.05), (s, y, 0.05), F)
        for e in (-1, 1):
            self.box(frame, (wide, h + wide, 0.12), (s + e * (w / 2), y, 0.06), F)
        for q in (y - wide / 2, y + h - wide / 2):
            self.box(frame, (w, wide, 0.12), (s, q, 0.06), F)
        for i in range(1, lights):
            self.box(frame, (wide * 0.7, h, 0.10), (s - w / 2 + w * i / lights, y, 0.06), F)
        if transom:
            self.box(frame, (w, wide * 0.7, 0.10), (s, y + h * transom, 0.06), F)
        if sill:
            self.box(sill, (w + 0.35, 0.10, 0.36), (s, y - 0.18, 0.08), F)

    def picket(self, m, a, b, high=1.3, base=None, wall=0.0, step=0.16):
        """Iron railings on a low wall."""
        F, long = edge(a, b), math.dist(a, b)
        n = max(1, round(long / 3.0))
        if base:
            self.box(base, (long, wall + 0.4, 0.28), (0, -0.4, 0), F)
            for i in range(n + 1):
                self.box(base, (0.34, wall + high + 0.5, 0.34), (-long / 2 + long * i / n, -0.4, 0), F)
        for h in (0.12, high - 0.2):
            self.box(m, (long, 0.05, 0.04), (0, wall + h, 0), F)
        for i in range(int(long / step)):
            s = -long / 2 + (i + 0.5) * long / int(long / step)
            self.add(m, [F(s - 0.018, wall, 0.0), F(s + 0.018, wall, 0.0), F(s + 0.018, wall + high, 0.0), F(s - 0.018, wall + high, 0.0)], [(0, 1, 2, 3)])

    def thuja(self, m, x, z, high, r):
        self.turned(m, [(r * 0.75, 0.0), (r, high * 0.18), (r * 0.86, high * 0.45), (r * 0.5, high * 0.78), (0.03, high)], 9, at=(x, 0, z), angle=70)

    def bench(self, wood, iron, x, z, turn):
        c, s = math.cos(turn), math.sin(turn)
        F = lambda a, y, d=0.0: (x + a * c - d * s, y, z + a * s + d * c)
        for i in range(3):
            self.box(wood, (1.7, 0.05, 0.13), (0, 0.44, -0.16 + i * 0.16), F)
        for i in range(2):
            self.box(wood, (1.7, 0.13, 0.05), (0, 0.62 + i * 0.18, -0.26), F)
        for e in (-0.7, 0.7):
            self.box(iron, (0.07, 0.44, 0.42), (e, 0.0, 0.0), F)
            self.box(iron, (0.07, 0.5, 0.05), (e, 0.44, -0.24), F)

    def bed(self, soil, blooms, x, z, w, l, seed):
        """A low bed of flowers."""
        rnd = np.random.default_rng(seed)
        self.box(soil, (w, 0.16, l), (x, 0.0, z))
        for _ in range(int(w * l * 3.2)):
            m = blooms[rnd.integers(len(blooms))]
            r = rnd.uniform(0.13, 0.22)
            self.ball(m, r, (x + rnd.uniform(-0.45, 0.45) * w, 0.22, z + rnd.uniform(-0.45, 0.45) * l), segs=5, rings=3)


def church():
    k = Works()
    white, tin, brick = Skin(plaster("bol_white", 0xf1eee6, 1), 6.0), Skin(seams("bol_tin", 0x6f665e, 2), 4.4), Skin(bricks("bol_plinth", 0x8a5a44), 2.2)
    maroon, paving = Skin(seams("bol_maroon", 0x5b3029, 5), 4.0), Skin(pantiles("bol_setts", 0xb9b2a6, 9), 3.0)
    trim, dark, pane = mat("bol_trim", 0xe7e2d6, 0.9), mat("bol_eaves", 0x4a3022, 0.8), mat("bol_pane", 0x232b33, 0.15)
    dome, gilt, door = mat("bol_dome", 0x4b4a4b, 0.5, 0.12), mat("bol_gilt", 0xc79a3c, 0.4, 0.12), mat("bol_door", 0x5c3319, 0.6)
    green, soil, iron = mat("bol_leaf", 0x3f5f33, 0.95), mat("bol_soil", 0x4b3a2b, 0.98), mat("bol_iron", 0x1f3b2c, 0.6)
    blooms = [green, mat("bol_red", 0xc23a3a, 0.9), mat("bol_pink", 0xdf8fae, 0.9), mat("bol_yellow", 0xe4bc45, 0.9)]
    timber, louvre = mat("bol_timber", 0x5a3720, 0.8), mat("bol_louvre", 0x2d2723, 0.8)

    # ---- its walls: a long hall, a many-sided end to the east
    H = 6.4
    ring = [(-9.5, 5.2), (13.4, 5.2), (13.4, -5.2), (-9.5, -5.2), (-9.5, -3.9), (-11.6, -3.9), (-13.5, -1.7), (-13.5, 1.7), (-11.6, 3.9), (-9.5, 3.9)]
    white.walls(ring, 0.9, H)
    fat = [(x + math.copysign(0.12, x), z + math.copysign(0.12, z)) for x, z in ring]
    brick.walls(fat, -0.6, 0.9)
    k.band(trim, ring, 0.86, 0.14, 0.16)
    k.band(trim, ring, H - 0.42, 0.42, 0.16)

    def tall(F, s, y=1.9, w=0.62, h=2.9):
        r = w / 2
        k.poly(pane, *[F(p, q, 0.06) for p, q in [(s - r, y), (s + r, y)] + arc(s, y + h - r, r)])
        k.hood(trim, F, s, y + h - r, r, r + 0.17, 0.14)
        for e in (-1, 1):
            k.box(trim, (0.17, h - r, 0.14), (s + e * (r + 0.085), y, 0.07), F)
        k.box(trim, (w + 0.6, 0.13, 0.26), (s, y - 0.13, 0.08), F)
        k.box(dark, (0.05, h - r, 0.05), (s, y, 0.08), F)
        for i in range(1, 4):
            k.box(dark, (w, 0.04, 0.05), (s, y + (h - r) * i / 3.4, 0.08), F)

    def frieze(F, long, y=5.05, pitch=0.86):
        n = max(1, round(long / pitch))
        for i in range(n):
            s = -long / 2 + long * (i + 0.5) / n
            r = long / n / 2 - 0.09
            k.hood(trim, F, s, y + 0.42, r, r + 0.10, 0.09, 6)
            for e in (-1, 1):
                k.box(trim, (0.10, 0.42, 0.09), (s + e * (r + 0.05), y, 0.045), F)

    F0, Lf = edge(ring[0], ring[1]), 22.9
    for F in (F0, edge(ring[2], ring[3])):
        for i in range(5):
            tall(F, -8.6 + i * 4.3)
        for i in range(6):                                                                                  # flat piers between them
            k.box(trim, (0.34, 4.05, 0.16), (-10.75 + i * 4.3, 0.98, 0.08), F)
        frieze(F, Lf - 0.4)
    for a, b in ((5, 6), (6, 7), (7, 8)):
        F, long = edge(ring[a], ring[b]), math.dist(ring[a], ring[b])
        tall(F, 0, 2.1, 0.5, 2.5)
        frieze(F, long - 0.2)
    # ---- its front: a wide bay between round half columns
    F = edge((13.4, 5.2), (13.4, -5.2))
    for s in (-5.0, -2.75, 2.75, 5.0):
        p = F(s, 0, 0.12)
        k.turned(trim, [(0.44, 0.9), (0.44, 1.15), (0.34, 1.25), (0.32, 5.2), (0.42, 5.35), (0.46, 5.75), (0.46, 5.98)], 14, at=(p[0], 0, p[2]))
    for e in (-1, 1):
        tall(F, e * 3.88, 1.8, 0.72, 3.0)
        frieze(edge((13.4, e * 3.88 + 0.85), (13.4, e * 3.88 - 0.85)), 1.7)
        k.box(trim, (0.10, 0.5, 0.06), (e * 1.95, 3.9, 0.05), F)                                             # crosses in relief
        k.box(trim, (0.34, 0.10, 0.06), (e * 1.95, 4.14, 0.05), F)
    # the saint over the door, in a niche of his own
    r = 0.72
    disc = [(r * math.cos(TAU * i / 28), 4.85 + r * math.sin(TAU * i / 28)) for i in range(28)]
    k.hood(trim, F, 0, 4.85, r, r + 0.18, 0.2, 14)
    k.hood(trim, lambda s, y, d=0.0: F(-s, 9.7 - y, d), 0, 4.85, r, r + 0.18, 0.20, 14)
    from painted import solid
    P = [F(s, y, 0.10) for s, y in disc]
    saint = solid("saint", P, [tuple(range(28))], icon(), lambda _: V([(0.5 + s / (2 * r), 0.5 + (y - 4.85) / (2 * r)) for s, y in disc]))
    # ---- the porch, a gable on two posts before a carved door
    k.box(door, (1.9, 2.75, 0.10), (0, 0.45, 0.06), F)
    for e in (-1, 1):
        k.box(timber, (0.16, 2.95, 0.22), (e * 1.02, 0.45, 0.10), F)
        for y, h in ((0.65, 0.75), (1.55, 1.35)):
            k.box(timber, (0.66, h, 0.05), (e * 0.47, y, 0.13), F)
            k.box(door, (0.44, h - 0.2, 0.05), (e * 0.47, y + 0.1, 0.16), F)
        k.box(gilt, (0.05, 0.3, 0.07), (e * 0.09, 1.55, 0.18), F)
        k.box(timber, (0.24, 2.75, 0.24), (e * 1.55, 0.4, 2.15), F)
        k.box(trim, (0.42, 0.42, 0.42), (e * 1.55, 0.0, 2.15), F)
        k.box(timber, (0.18, 0.20, 2.3), (e * 1.55, 3.1, 1.1), F)
        k.pipe(timber, [F(e * 1.55, 2.4, 2.15), F(e * 0.95, 3.1, 2.15)], 0.07, 4)
        tin.poly(F(e * 1.95, 3.15, -0.05), F(e * 1.95, 3.15, 2.55), F(0, 4.05, 2.55), F(0, 4.05, -0.05))
        k.pipe(timber, [F(e * 1.95, 3.12, 2.55), F(0, 4.02, 2.55)], 0.10, 4)
    k.box(timber, (2.05, 0.18, 0.24), (0, 3.2, 0.10), F)
    k.box(timber, (3.3, 0.20, 0.2), (0, 3.1, 2.15), F)
    k.poly(timber, F(-1.5, 3.3, 2.2), F(1.5, 3.3, 2.2), F(0, 3.95, 2.2))
    for i in range(3):
        k.box(trim, (3.6 + i * 0.5, 0.15, 3.0 + i * 0.7), (0, 0.30 - i * 0.15, 1.3), F)
    # ---- the roof, far out over the walls on dark boards
    e8 = [(-10.7, 6.75), (14.9, 6.75), (14.9, -6.75), (-10.7, -6.75), (-12.7, -5.2), (-14.9, -2.3), (-14.9, 2.3), (-12.7, 5.2)]
    A, B, up = (8.6, 9.7, 0), (-8.0, 9.7, 0), H + 0.02
    q = [(x, up + 0.16, z) for x, z in e8]
    tin.poly(q[0], q[1], A, B)
    tin.poly(q[1], q[2], A)
    tin.poly(q[2], q[3], B, A)
    for i in range(3, 8):
        tin.poly(q[i], q[(i + 1) % 8], B)
    k.poly(dark, *[(x, up, z) for x, z in e8])
    k.band(dark, e8, up - 0.04, 0.24, 0.05)
    for F, long in ((F0, 25.0), (edge(ring[2], ring[3]), 25.0)):                                            # its brackets
        for i in range(17):
            k.box(dark, (0.12, 0.16, 1.4), (-long / 2 + 0.4 + i * 1.5, up - 0.17, 0.75), F)
    for a, b in ((A, B),):
        k.pipe(dome, [a, b], 0.10, 6)
    for c in (1, 2):
        k.pipe(dome, [q[c], A], 0.08, 5)
    # ---- the bell tower over the front
    u, h2, top = 10.7, 1.75, 13.6
    t = rect(u - h2, u + h2, -h2, h2)
    white.walls(t, 6.9, top)
    k.band(trim, t, 9.45, 0.22, 0.14)
    k.band(trim, t, top - 0.3, 0.32, 0.20)
    for x, z in t:
        k.box(trim, (0.42, top - 9.6, 0.42), (x - math.copysign(0.12, x - u), 9.6, z - math.copysign(0.12, z)))
    for F, _ in sides(t):
        w, y0, h = 1.25, 10.15, 2.75
        r = w / 2
        k.poly(louvre, *[F(p, y, 0.05) for p, y in [(-r, y0), (r, y0)] + arc(0, y0 + h - r, r)])
        for i in range(8):
            k.box(timber, (w * (1 if i < 7 else 0.8), 0.07, 0.10), (0, y0 + 0.12 + i * 0.3, 0.08), F)
        k.hood(trim, F, 0, y0 + h - r, r, r + 0.18, 0.18)
        for e in (-1, 1):
            k.box(trim, (0.18, h - r, 0.18), (e * (r + 0.09), y0, 0.09), F)
        k.box(trim, (w + 0.6, 0.14, 0.3), (0, y0 - 0.14, 0.1), F)
    k.turned(dome, [(0.2, top), (2.72, top + 0.02), (2.74, top + 0.14), (2.25, top + 0.42), (1.90, top + 0.85), (1.74, top + 1.5), (1.55, top + 2.15), (1.18, top + 2.75), (0.66, top + 3.2), (0.30, top + 3.55), (0.16, top + 4.0), (0.12, top + 4.3)], 20, at=(u, 0, 0), angle=50)
    k.ball(gilt, 0.27, (u, top + 4.45, 0))
    k.cross(gilt, (u, top + 4.65, 0), 2.0, t=0.10)
    for z in (-5.2, 5.2):                                                                                   # a small one at each front corner
        k.box(dome, (0.5, 0.35, 0.5), (13.3, 7.1, z), taper=0.4)
        k.cross(gilt, (13.3, 7.4, z), 1.05, t=0.06)

    # ---- the walk to the street, lawns either side with beds, benches, a summerhouse
    def flag(*ring):
        paving.poly(*[(x, 0.07, z) for x, z in ring])
        k.band(trim, list(ring), -0.1, 0.19, 0.07)
    flag((16.0, 1.9), (54.4, 1.9), (51.8, -1.9), (16.0, -1.9))
    for z, s in ((3.0, 1), (-3.0, 2)):
        for x in (20.0, 27.5, 35.0):
            k.bed(soil, blooms, x, z, 4.6, 0.9, s + int(x))
        for x in (24.0, 31.5):
            k.bench(timber, iron, x, z * 0.86, math.pi if z > 0 else 0.0)
    for x, z, h in ((18.0, 5.2, 3.4), (18.0, -5.2, 3.6), (40.5, -5.0, 3.0), (36.5, -9.0, 3.8), (8.0, -8.6, 3.0), (-3.0, -8.8, 3.2)):
        k.thuja(green, x, z, h, 0.62)
    gx, gz = 24.0, -11.5
    six = [(gx + 2.0 * math.cos(TAU * i / 6), gz + 2.0 * math.sin(TAU * i / 6)) for i in range(6)][::-1]
    k.turned(trim, [(0, 0.18), (2.4, 0.18), (2.4, -0.3)], 6, at=(gx, 0, gz))
    for i, (x, z) in enumerate(six):
        k.box(timber, (0.17, 2.5, 0.17), (x, 0.18, z))
        if i != 1:
            G, long = edge(six[i], six[(i + 1) % 6]), 2.0
            k.box(timber, (long, 0.09, 0.09), (0, 1.05, 0), G)
            for j in range(7):
                k.box(timber, (0.05, 0.85, 0.04), (-0.86 + j * 0.287, 0.2, 0), G)
        k.box(timber, (2.0, 0.16, 0.14), (0, 2.55, 0), edge(six[i], six[(i + 1) % 6]))
        a, b = [(gx + (p[0] - gx) * 1.32, 2.55, gz + (p[1] - gz) * 1.32) for p in (six[i], six[(i + 1) % 6])]
        maroon.poly(a, b, (gx, 4.1, gz))
    k.turned(timber, [(0.12, 4.0), (0.12, 4.4), (0.0, 4.7)], 6, at=(gx, 0, gz))
    at = lambda z: 49.6 + 0.68 * z                                                                          # the street runs aslant
    for a, b in ((-22.0, -2.6), (2.6, 18.0)):
        k.picket(iron, (at(b), b), (at(a), a), 1.25, trim, 0.45)
    for z, e in ((-2.6, -1), (2.6, 1)):                                                                     # its gate stands open
        k.box(trim, (0.62, 3.0, 0.62), (at(z), -0.4, z))
        k.box(dome, (0.86, 0.35, 0.86), (at(z), 2.6, z), taper=0.3)
        k.cross(gilt, (at(z), 2.9, z), 0.55, t=0.03)
        k.picket(iron, (at(z) - 0.3, z), (at(z) - 2.6, z + e * 0.3), 1.9, None, 0.1, 0.18)

    # ---- the parish house: white walls behind a dark timber verandah, a steep tin roof with eyebrows in it, its street end round
    ca, sa = math.cos(-0.0965), math.sin(-0.0965)
    P = lambda p: (35.4 + p[0] * ca - p[1] * sa, 13.5 + p[0] * sa + p[1] * ca)
    n = 5
    bow = [(9.6 + 3.0 * math.sin(math.pi * i / n), 0.6 + 2.8 * math.cos(math.pi * i / n)) for i in range(n + 1)]
    body = [(-12.4, 3.4)] + bow + [(-12.4, -2.2)]
    walls = [P(p) for p in body]
    white.walls(walls, 0.5, 3.1)
    brick.walls([P((x * 1.006, 0.6 + (z - 0.6) * 1.03)) for x, z in body], -0.5, 0.5)
    front = edge(walls[-2], walls[-1])
    for i in range(6):
        s = -9.2 + i * 3.5
        if i in (1, 4):
            k.box(door, (1.0, 2.1, 0.08), (s, 0.5, 0.05), front)
        else:
            k.window(front, s, 1.25, 1.2, 1.25, timber, pane, 2)
    for i in range(1, n + 1):
        k.window(edge(walls[i], walls[i + 1]), 0, 1.25, 0.85, 1.3, timber, pane, 2)
    back = edge(walls[0], walls[1])
    for i in range(5):
        k.window(back, -8.4 + i * 4.2, 1.25, 1.2, 1.25, timber, pane, 2)
    deck = [P((-12.4, -2.2)), P((9.6, -2.2)), P((9.6, -3.9)), P((-12.4, -3.9))]
    k.poly(timber, *[(x, 0.5, z) for x, z in deck])
    brick.walls(deck, -0.5, 0.49)
    rail = edge(P((9.6, -3.85)), P((-12.4, -3.85)))
    for i in range(10):
        s = -11.0 + i * 22.0 / 9
        k.box(timber, (0.18, 2.5, 0.18), (s, 0.5, 0), rail)
        for e in (-1, 1):
            if abs(s + e * 0.6) < 11:
                k.pipe(timber, [rail(s, 2.35, 0), rail(s + e * 0.62, 2.95, 0)], 0.06, 4)
        if i < 9 and i != 4:
            m = s + 11.0 / 9
            k.box(timber, (2.26, 0.09, 0.10), (m, 1.42, 0), rail)
            for j in range(9):
                k.box(timber, (0.12, 0.72, 0.03), (m - 0.98 + j * 0.245, 0.62, 0), rail)
        if i < 9:                                                                                           # baskets of flowers
            p = rail(s + 11.0 / 9, 2.35, 0.05)
            k.ball(green, 0.30, p, (1, 0.8, 1), 7, 5)
            k.ball(blooms[1 + i % 2], 0.24, (p[0], p[1] + 0.10, p[2]), (1.15, 0.7, 1.15), 7, 5)
            k.pipe(iron, [(p[0], p[1] + 0.2, p[2]), (p[0], 3.0, p[2])], 0.015, 3)
    k.box(timber, (22.2, 0.2, 0.2), (0, 2.98, 0), rail)
    for i in range(3):
        k.box(trim, (2.2, 0.17, 0.35), (0, 0.33 - i * 0.17, 0.15 + i * 0.33), rail)
    ev, ridge = 3.12, 7.0
    c = lambda x, y, z: (P((x, z))[0], y, P((x, z))[1])
    Rn = [(9.6 + 3.8 * math.sin(math.pi * i / 8), 0.6 + 3.6 * math.cos(math.pi * i / 8)) for i in range(9)]
    maroon.poly(c(-13.2, ev, 4.2), c(9.6, ev, 4.2), c(9.6, ridge, 0.0), c(-10.6, ridge, 0.0))
    maroon.poly(c(9.6, ev, -4.5), c(-13.2, ev, -4.5), c(-10.6, ridge, 0.0), c(9.6, ridge, 0.0))
    maroon.poly(c(-13.2, ev, -4.5), c(-13.2, ev, 4.2), c(-10.6, ridge, 0.0))
    rim = [(9.6, 4.2)] + Rn[1:-1] + [(9.6, -4.5)]
    for a, b in zip(rim, rim[1:]):
        maroon.poly(c(a[0], ev, a[1]), c(b[0], ev, b[1]), c(9.9, ridge + 0.7, 0.0))
    maroon.poly(c(9.6, ev, 4.2), c(9.6, ridge, 0), c(9.9, ridge + 0.7, 0))
    maroon.poly(c(9.6, ev, -4.5), c(9.6, ridge, 0), c(9.9, ridge + 0.7, 0))
    under = [(-13.2, 4.2)] + rim + [(-13.2, -4.5)]
    k.poly(dark, *[c(x, ev - 0.05, z) for x, z in under])
    k.band(dark, [P(p) for p in under], ev - 0.14, 0.18, 0.05)
    k.pipe(dome, [c(-10.6, ridge, 0), c(9.6, ridge, 0)], 0.09, 6)
    k.ball(dome, 0.16, c(9.9, ridge + 0.9, 0), segs=8, rings=6)
    k.pipe(dome, [c(9.9, ridge + 0.6, 0), c(9.9, ridge + 1.8, 0)], [0.07, 0.02], 5)
    slope = (ridge - ev) / 4.5
    for x in (-8.0, -1.5, 5.0):                                                                             # the eyebrows
        z0, y0, w, h = -3.0, ev + 1.5 * slope, 1.15, 0.85
        lip = [(x + w * math.cos(math.pi * i / 10), y0 + h * math.sin(math.pi * i / 10)) for i in range(11)]
        k.poly(pane, *[c(a, b, z0) for a, b in lip])
        for (a, b), (d, e) in zip(lip, lip[1:]):
            maroon.poly(c(a, b, z0 - 0.15), c(d, e, z0 - 0.15), c(d, e, z0 + (e - y0) / slope), c(a, b, z0 + (b - y0) / slope))
        k.pipe(dark, [c(a, b, z0 - 0.12) for a, b in lip], 0.07, 4)
        k.box(dark, (0.07, h, 0.07), c(x, y0, z0 - 0.04))
    k.box(brick.m, (0.01, 0.01, 0.01), (0, -0.5, 0))
    for x in (-4.6, 3.0):
        p = c(x, 5.6, 0.9)
        brick.walls(rect(p[0] - 0.4, p[0] + 0.4, p[2] - 0.4, p[2] + 0.4), 5.4, 8.0)
        k.box(trim, (1.0, 0.16, 1.0), (p[0], 8.0, p[2]))
    return [s.solid("s%d" % i) for i, s in enumerate((white, tin, brick, maroon, paving))] + [saint, k.node("parts", ground=False)]


def town_hall():
    k = Works()
    cream, tiles = Skin(plaster("bol_cream", 0xe6dcc2, 21), 6.0), Skin(pantiles("bol_brown", 0x7a4a36, 22), 3.2)
    checker = 256
    y, x = np.mgrid[0:checker, 0:checker]
    rnd = np.random.default_rng(4)
    ck = np.where((((x // 64) + (y // 64)) % 2)[..., None] == 0, rgb(0x9c6a5c), rgb(0xc3bcae)) * (1 + 0.06 * noise((checker, checker), 9, 9, rnd))[..., None]
    ck[(x % 32 < 2) | (y % 32 < 2)] *= 0.8
    paving = Skin(picture("bol_checker", ck, 0.9), 3.2)
    trim, blue, pane = mat("bol_frame", 0xcfc3a6, 0.9), mat("bol_blue", 0x2f5f96, 0.6), mat("bol_glass", 0x2a3944, 0.12)
    steel, grey, lead = mat("bol_steel", 0x7e868c, 0.5, 0.12), mat("bol_kerb", 0xb3afa6, 0.9), mat("bol_flat", 0x6d6863, 0.9)
    green, iron, water = mat("bol_leaf", 0x3d5c34, 0.95), mat("bol_iron", 0x1f4a34, 0.6), mat("bol_water", 0x4f8a99, 0.08)
    white = mat("bol_hut", 0xf0efeb, 0.7)
    soil, blooms = mat("bol_soil", 0x4b3a2b, 0.98), [green, mat("bol_red", 0xc23a3a, 0.9), mat("bol_yellow", 0xe4bc45, 0.9)]
    ring = rect(-18.1, 17.0, -10.1, 10.1)
    H = 7.4
    cream.walls(ring, -0.6, H)
    k.band(trim, ring, -0.05, 0.75, 0.10)
    k.band(trim, ring, 3.75, 0.26, 0.12)
    k.band(trim, ring, H - 0.2, 0.42, 0.42)
    # ---- a steep tiled roof with windows in it, flat on top
    lo, hi, y0, y1 = rect(-18.5, 17.4, -10.5, 10.5), rect(-16.9, 15.8, -8.9, 8.9), H + 0.22, H + 3.0
    for i in range(4):
        a, b, c, d = lo[i], lo[(i + 1) % 4], hi[(i + 1) % 4], hi[i]
        tiles.poly((a[0], y0, a[1]), (b[0], y0, b[1]), (c[0], y1, c[1]), (d[0], y1, d[1]))
    k.poly(lead, *[(x, y1, z) for x, z in hi])
    k.band(trim, hi, y1 - 0.08, 0.24, 0.16)
    for (F, long), n in zip(sides(lo), (6, 3, 6, 3)):
        for i in range(n):
            s = -long / 2 + long * (i + 0.5) / n
            if n == 3 and i == 1 and F(0, 0, 0)[0] > 0:
                continue
            k.box(trim, (1.7, 1.75, 1.5), (s, y0 + 0.45, -0.85), F)
            k.window(lambda a, y, d=0.0, F=F: F(a, y, d - 0.1), s, y0 + 0.65, 1.2, 1.25, blue, pane, 2, 0.10)
            for e in (-1, 1):
                tiles.poly(F(s + e * 1.1, y0 + 2.12, 0.1), F(s + e * 1.1, y0 + 2.12, -1.7), F(s, y0 + 2.62, -1.7), F(s, y0 + 2.62, 0.1))
            k.poly(trim, F(s - 1.0, y0 + 2.18, 0.0), F(s + 1.0, y0 + 2.18, 0.0), F(s, y0 + 2.6, 0.0))
    # ---- its windows, blue-framed, between piers
    for (F, long), n in zip(sides(ring), (9, 0, 9, 5)):
        for i in range(n):
            s = -long / 2 + long * (i + 0.5) / n
            for y in (1.35, 4.75):
                k.window(F, s, y, 1.9, 1.55, blue, pane, 3, 0.11, trim)
        for i in range(n + 1 if n else 0):
            k.box(trim, (0.42, H - 0.7, 0.22), (-long / 2 + 0.2 + (long - 0.4) * i / n, 0.65, 0.09), F)
    # ---- the front: a frame of piers and beams standing out before the glass, the board across it
    F = edge((17.0, 10.1), (17.0, -10.1))
    for i in range(6):
        s = -9.0 + i * 3.6
        k.box(trim, (0.62, H + 1.0, 1.15), (s, -0.4, 0.65), F)
        if i < 5:
            m = s + 1.8
            if i != 2:
                k.window(F, m, 1.0, 2.5, 2.2, blue, pane, 3, 0.12, trim, 0.7)
            k.window(F, m, 4.65, 2.5, 1.9, blue, pane, 3, 0.12, trim, 0.7)
    k.box(trim, (19.2, 0.95, 1.35), (0, H - 0.75, 0.70), F)
    k.box(trim, (19.2, 0.42, 1.3), (0, 3.65, 0.68), F)
    k.box(trim, (7.6, 0.95, 1.5), (0, H + 0.2, 0.70), F)                                                    # a raised middle, for the crest of the roof
    k.poly(trim, F(-3.8, H + 1.15, 1.40), F(3.8, H + 1.15, 1.40), F(0, H + 2.2, 1.40))
    k.poly(trim, F(-3.8, H + 1.15, 1.40), F(0, H + 2.2, 1.40), F(0, H + 2.2, -1.3), F(-3.8, H + 1.15, -1.3))
    k.poly(trim, F(3.8, H + 1.15, 1.40), F(0, H + 2.2, 1.40), F(0, H + 2.2, -1.3), F(3.8, H + 1.15, -1.3))
    k.box(blue, (2.7, 2.75, 0.1), (0, 0.55, 0.06), F)                                                       # the doors
    for e in (-1, 1):
        k.box(pane, (1.1, 2.35, 0.05), (e * 0.64, 0.75, 0.14), F)
        k.box(steel, (0.05, 0.9, 0.08), (e * 0.12, 1.3, 0.2), F)
    k.box(blue, (4.2, 0.18, 2.3), (0, 3.42, 2.2), F)
    for e in (-1, 1):
        k.box(steel, (0.12, 3.4, 0.12), (e * 1.9, 0.0, 3.15), F)
    for i in range(4):
        k.box(grey, (5.0 + i * 0.7, 0.14, 2.6 + i * 0.7), (0, 0.42 - i * 0.14, 2.2), F)
    from painted import solid
    bw, bh, by = 10.4, 0.86, 3.98
    k.box(blue, (bw + 0.16, bh + 0.16, 0.10), (0, by - 0.08, 1.33), F)
    board = solid("board", [F(-bw / 2, by, 1.42), F(bw / 2, by, 1.42), F(bw / 2, by + bh, 1.42), F(-bw / 2, by + bh, 1.42)], [(0, 1, 2, 3)], lettering("PRIMĂRIA BOLINTIN DEAL", 1024, 86, (38, 84, 148), (246, 246, 240)), lambda _: V([(0, 0), (1, 0), (1, 1), (0, 1)], float))
    # flags on the front
    for s, cols in ((-5.4, (0x1f3f98, 0xf2c61d, 0xc8202c)), (5.4, (0x24459c,) * 3)):
        p = F(s, 0.0, 3.6)
        k.pipe(steel, [p, (p[0], 9.2, p[2])], 0.05, 6)
        k.ball(steel, 0.09, (p[0], 9.25, p[2]), segs=6, rings=4)
        for i, col in enumerate(cols):
            m = mat("bol_flag%x" % col, col, 0.8)
            q = [F(s + 0.06 + 0.62 * i, 0, 3.6 + 0.12 * math.sin(i * 1.4)), F(s + 0.06 + 0.62 * (i + 1), 0, 3.6 + 0.12 * math.sin((i + 1) * 1.4))]
            k.poly(m, (q[0][0], 7.9, q[0][2]), (q[1][0], 7.86, q[1][2]), (q[1][0], 9.06, q[1][2]), (q[0][0], 9.1, q[0][2]))
        if cols[0] == cols[1]:
            star = mat("bol_stars", 0xf2cf2b, 0.7)
            for j in range(12):
                a = TAU * j / 12
                b = F(s + 0.99 + 0.36 * math.cos(a), 8.48 + 0.36 * math.sin(a), 3.6 + 0.12)
                for e in (0.05, -0.05):
                    k.box(star, (0.09, 0.09, 0.02), (s + 0.99 + 0.36 * math.cos(a), 8.44 + 0.36 * math.sin(a), 3.6 + 0.10 + e * 1.5), F)
    # ---- a one-storey wing by its side, and the steel stair up the other
    an = rect(-6.0, 11.0, -14.2, -10.1)
    cream.walls(an, -0.6, 3.3)
    k.poly(lead, *[(x, 3.3, z) for x, z in an])
    k.band(trim, an, 3.15, 0.35, 0.18)
    G = edge((11.0, -14.2), (-6.0, -14.2))
    for i in range(5):
        k.window(G, -6.8 + i * 3.4, 1.1, 1.8, 1.4, blue, pane, 3, 0.11, trim)
    k.box(blue, (1.2, 2.2, 0.1), (0, 0.1, 0.05), edge((11.0, -10.1), (11.0, -14.2)))
    S = edge((-18.1, 10.1), (17.0, 10.1))
    for i in range(20):
        k.box(steel, (0.30, 0.05, 1.1), (-9.0 + i * 0.3, 0.2 + i * 0.2, 1.0), S)
    for d in (0.45, 1.55):
        k.pipe(steel, [S(-9.2, 0, d), S(-3.0, 4.1, d)], 0.08, 4)
        k.pipe(steel, [S(-9.2, 1.0, d), S(-3.0, 5.1, d), S(-1.0, 5.1, d)], 0.04, 5)
        for i in range(0, 20, 4):
            s = -9.0 + i * 0.3
            k.pipe(steel, [S(s, 0.2 + i * 0.2, d), S(s, 1.2 + i * 0.2, d)], 0.03, 4)
        for s in (-3.0, -1.0):
            k.box(steel, (0.12, 4.1, 0.12), (s, 0.0, d), S)
            k.pipe(steel, [S(s, 4.1, d), S(s, 5.1, d)], 0.03, 4)
    k.box(steel, (2.2, 0.08, 1.4), (-2.0, 4.1, 1.0), S)
    k.box(blue, (1.0, 2.1, 0.1), (-2.0, 4.18, 0.17), S)
    # ---- the square before it: red and white paving, a long basin, thujas, a hut by the gate
    k.box(grey, (18.6, 0.18, 21.0), (27.6, -0.13, 0))
    sq = rect(18.4, 36.8, -10.3, 10.3)
    paving.poly(*[(x, 0.08, z) for x, z in sq])
    b = rect(24.6, 27.0, -5.6, 5.6)
    k.band(grey, b, 0.0, 0.55, 0.20)
    k.poly(water, *[(x, 0.40, z) for x, z in b])
    foam = mat("bol_foam", 0xe9f2f4, 0.5)
    for i in range(7):
        z = -4.5 + i * 1.5
        k.turned(foam, [(0.02, 1.35), (0.07, 1.1), (0.05, 0.7), (0.16, 0.41)], 6, at=(25.8, 0, z), angle=70)
    for x, z, h in ((21.2, -8.6, 4.2), (21.2, 8.6, 4.4), (30.5, -9.0, 3.6), (30.5, 9.0, 3.6), (34.6, 9.0, 3.4), (34.6, -6.2, 3.4)):
        k.box(grey, (1.6, 0.24, 1.6), (x, 0.08, z))
        k.thuja(green, x, z, h, 0.72)
    for z in (-7.6, 7.6):
        k.bed(soil, blooms, 26.0, z, 3.6, 1.2, int(z + 20))
    k.box(white, (1.7, 2.4, 1.7), (34.6, 0.08, -8.9))
    k.box(blue, (2.0, 0.14, 2.0), (34.6, 2.48, -8.9))
    for F2 in (edge((35.45, -8.05), (35.45, -9.75)), edge((33.75, -8.05), (35.45, -8.05))):
        k.box(pane, (1.1, 0.9, 0.04), (0, 1.2, 0.03), F2)
    for a, c in ((10.3, 3.4), (-3.4, -10.3)):
        k.picket(iron, (36.9, a), (36.9, c), 1.2, grey, 0.35)
    return [s.solid("s%d" % i) for i, s in enumerate((cream, tiles, paving))] + [board, k.node("parts", ground=False)]


def castle():
    k = Works()
    clad, brick, tin = Skin(cladding(), 3.6), Skin(bricks("bol_brick", 0x9b4f3b), 2.0), Skin(seams("bol_cone", 0x6a3a2e, 31), 3.2)
    trim, wood, pane = mat("bol_sill", 0xd8ccb0, 0.9), mat("bol_wood", 0x54301d, 0.7), mat("bol_glass", 0x26323a, 0.12)
    lead, white, steel = mat("bol_flat", 0x6f6a64, 0.9), mat("bol_canopy", 0xeceae4, 0.6), mat("bol_steel", 0x8b9196, 0.5, 0.12)
    red, green, iron = mat("bol_surround", 0x96493a, 0.9), mat("bol_leaf", 0x3d5c34, 0.95), mat("bol_iron", 0x26282a, 0.6)
    lamp = mat("bol_lamp", 0xf3e6bf, 0.4)

    def teeth(ring, y0, closed=True, high=0.7, tooth=0.8, low=0.5):
        k.band(trim, ring, y0 - 0.2, 0.22, 0.14, closed)
        for j, (F, long) in enumerate(sides(ring, closed)):
            if long < 0.3:
                continue
            y = y0 + 0.006 * (j % 3)
            n = max(1, round((long + tooth * 0.7) / (tooth * 1.7)))
            step = (long + tooth * 0.7) / n if n > 1 else 0
            clad.poly(F(-long / 2, y, 0), F(long / 2, y, 0), F(long / 2, y + low, 0), F(-long / 2, y + low, 0))
            clad.poly(F(long / 2, y, -0.35), F(-long / 2, y, -0.35), F(-long / 2, y + low, -0.35), F(long / 2, y + low, -0.35))
            k.box(trim, (long, 0.08, 0.42), (0, y + low, -0.175), F)
            for i in range(n):
                s = -long / 2 + tooth / 2 + i * step if n > 1 else 0
                w = tooth if n > 1 else min(tooth, long * 0.6)
                c = [F(s - w / 2, 0, 0), F(s + w / 2, 0, 0), F(s + w / 2, 0, -0.35), F(s - w / 2, 0, -0.35)]
                clad.walls([(p[0], p[2]) for p in c], y + low + 0.08, y + low + high)
                k.box(trim, (w + 0.1, 0.11, 0.46), (s, y + low + high, -0.175), F)

    def window(F, s, y, w, h, lights=2, arch=False):
        k.window(F, s, y, w, h, wood, pane, lights, 0.10, trim, 0.68)
        for e in (-1, 1):
            k.box(red, (0.24, h + 0.1, 0.14), (s + e * (w / 2 + 0.17), y - 0.05, 0.05), F)
        if arch:
            k.hood(red, F, s, y + h, w / 2 + 0.05, w / 2 + 0.29, 0.12, 8)
            k.poly(pane, *[F(p, q, 0.05) for p, q in arc(s, y + h, w / 2 + 0.05, 8)])
            k.box(wood, (0.07, w / 2, 0.08), (s, y + h, 0.05), F)
        else:
            k.box(red, (w + 0.58, 0.26, 0.14), (s, y + h + 0.05, 0.05), F)

    # ---- the long wing: brick below, cladding over it, a stepped gable at each third
    H = 9.6
    ring = rect(-4.5, 4.4, -12.5, 11.8)
    brick.walls(ring, -0.6, 3.3)
    clad.walls(ring, 3.3, H)
    k.poly(lead, *[(x, H - 0.05, z) for x, z in ring])
    k.band(trim, ring, 3.2, 0.26, 0.14)
    k.band(trim, ring, 6.4, 0.18, 0.10)
    teeth(ring, H)
    for F, face in ((edge(ring[1], ring[2]), 1), (edge(ring[3], ring[0]), 0)):
        for i in range(6):
            s = -9.6 + i * 3.84
            if face and i in (1, 4):
                k.box(wood, (1.9, 2.5, 0.08), (s, 0.1, 0.05), F)
                for e in (-1, 1):
                    k.box(pane, (0.72, 1.9, 0.05), (s + e * 0.44, 0.45, 0.10), F)
                k.hood(red, F, s, 2.6, 0.98, 1.22, 0.12, 8)
                for e in (-1, 1):
                    k.box(red, (0.24, 2.6, 0.14), (s + e * 1.1, 0.0, 0.05), F)
            else:
                window(F, s, 0.9, 2.2, 1.7, 3)
            window(F, s, 4.0, 1.35, 1.6, 2, True)
            window(F, s, 7.0, 1.35, 1.45, 2)
    F = edge(ring[1], ring[2])
    for m in (-5.8, 5.8):                                                                                    # its stepped gables, standing a little out
        G = lambda s, y, d=0.0, m=m: F(m + s, y, d + 0.18)
        for i, (w, y) in enumerate(((5.2, H), (3.7, H + 1.1), (2.2, H + 2.2))):
            c = [G(-w / 2, 0, 0), G(w / 2, 0, 0), G(w / 2, 0, -0.6), G(-w / 2, 0, -0.6)]
            clad.walls([(p[0], p[2]) for p in c], y - (0.1 if i else 0), y + 1.1)
            k.box(trim, (w + 0.16, 0.14, 0.76), (0, y + 1.1, -0.3), G)
        window(G, 0, H + 0.75, 0.9, 1.2, 1, True)
        for e in (-1, 1):
            k.box(trim, (0.3, 0.5, 0.3), (e * 0.8, H + 3.4, -0.3), G)
    # lamps on brackets between the doors and windows
    for i in range(5):
        p = F(-7.68 + i * 3.84, 2.7, 0.45)
        k.pipe(iron, [F(-7.68 + i * 3.84, 2.5, 0.05), F(-7.68 + i * 3.84, 3.0, 0.3), p], 0.03, 4)
        k.box(lamp, (0.2, 0.32, 0.2), (p[0], p[1] - 0.34, p[2]), taper=1.3)
        k.box(iron, (0.3, 0.08, 0.3), (p[0], p[1], p[2]), taper=0.4)

    # ---- the round towers at its ends, the south one with a turret and its cone
    def tower(x, z, r, top, n, seed):
        ring = [(x + r * math.cos(TAU * (i + 0.5) / n), z + r * math.sin(TAU * (i + 0.5) / n)) for i in range(n)][::-1]
        brick.walls(ring, -0.6, 3.3)
        clad.walls(ring, 3.3, top)
        k.poly(lead, *[(a, top - 0.05, b) for a, b in ring])
        for y, h in ((3.2, 0.26), (6.6, 0.18)):
            k.band(trim, ring, y, h, 0.12)
        out = [(x + (r + 0.35) * math.cos(TAU * (i + 0.5) / n), z + (r + 0.35) * math.sin(TAU * (i + 0.5) / n)) for i in range(n)][::-1]
        for (a, b), (c, d) in zip(zip(ring, ring[1:] + ring[:1]), zip(out, out[1:] + out[:1])):             # its head stands out on a slope
            clad.poly((a[0], top - 0.75, a[1]), (b[0], top - 0.75, b[1]), (d[0], top - 0.1, d[1]), (c[0], top - 0.1, c[1]))
        teeth(out, top, True, 0.75, 0.85, 0.5)
        for F, long in sides(ring):
            p = F(0, 0, 1.0)
            if -4.4 < p[0] < 4.2 and abs(p[2]) < abs(z) - 1:
                continue
            window(F, 0, 0.9, min(1.3, long - 0.8), 1.8, 2)
            window(F, 0, 4.0, min(1.1, long - 0.9), 1.7, 1, True)
            window(F, 0, 7.3, min(1.1, long - 0.9), 1.7, 1, True)
        return ring
    tower(1.4, 14.5, 3.3, 11.4, 8, 1)
    tower(-0.4, -15.6, 3.4, 11.0, 10, 2)
    x, z, r = 1.0, 14.9, 1.35
    turret = [(x + r * math.cos(TAU * (i + 0.5) / 8), z + r * math.sin(TAU * (i + 0.5) / 8)) for i in range(8)][::-1]
    clad.walls(turret, 11.3, 14.2)
    k.band(trim, turret, 14.05, 0.22, 0.12)
    for F, long in sides(turret):
        k.box(pane, (0.42, 1.1, 0.05), (0, 12.4, 0.05), F)
        k.box(red, (0.7, 0.16, 0.12), (0, 13.5, 0.05), F)
    for a, b in zip(turret, turret[1:] + turret[:1]):
        g = lambda p: (x + (p[0] - x) * 1.28, 14.2, z + (p[1] - z) * 1.28)
        tin.poly(g(a), g(b), (x, 17.4, z))
    k.poly(wood, *[(x + (p[0] - x) * 1.28, 14.18, z + (p[1] - z) * 1.28) for p in turret])
    k.pipe(steel, [(x, 17.2, z), (x, 18.6, z)], [0.06, 0.02], 5)
    k.ball(steel, 0.13, (x, 17.6, z), segs=8, rings=6)

    # ---- a plain white canopy over the pumps before it
    k.box(white, (5.4, 0.75, 11.0), (14.2, 4.6, 5.8))
    k.box(steel, (5.5, 0.12, 11.1), (14.2, 4.55, 5.8))
    for v in (2.6, 9.0):
        k.box(white, (0.45, 4.7, 0.45), (14.2, 0, v))
        k.box(trim, (1.3, 0.2, 3.4), (14.2, 0.0, v))
        for e in (-0.95, 0.95):
            k.box(white, (0.6, 1.65, 0.75), (14.2, 0.2, v + e))
            for d in (-1, 1):
                k.box(pane, (0.04, 0.35, 0.5), (14.2 + d * 0.31, 1.25, v + e))
                k.box(iron, (0.06, 0.4, 0.12), (14.2 + d * 0.33, 0.75, v + e - 0.2))
        for dx in (-1.6, 1.6):
            k.box(lamp, (0.7, 0.04, 0.7), (14.2 + dx, 4.52, v))
    for z in (-10.5, -7.5, -4.5, -1.5):                                                                     # tubs along the foot of it
        k.box(trim, (0.8, 0.55, 0.8), (5.9, 0, z), taper=1.15)
        k.thuja(green, 5.9, z, 1.9, 0.34)
    return [s.solid("s%d" % i) for i, s in enumerate((clad, brick, tin))] + [k.node("parts", ground=False)]


MADE = {"bolintin-biserica": church, "bolintin-primaria": town_hall, "bolintin-castel": castle}

if __name__ == "__main__":
    out, name = sys.argv[1], sys.argv[2]
    reset()
    node = together(name, MADE[name](), 5.0, 0.45)
    if len(sys.argv) > 3:
        look("/tmp/sf/prev/" + name, (10 if "castel" not in name else 3, 5, 0), 34, [(90, 6), (50, 12), (130, 25)], 800)
    export(os.path.join(out, name + ".glb"), [node])
